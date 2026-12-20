// logodemocracy-api/src/services/rf/insignias.js
//
// Insignias que se calculan desde la evidencia de aprendizaje guardada en el
// servidor (Academia, Rey Filósofo, Principia Matemática, ¿En qué se parece?).
// Función pura y determinista: misma evidencia → mismas insignias.
// Las insignias de módulos que aún no guardan evidencia (Logos, Sophia, Clío,
// Ágora) y las de cada capítulo de Principia se otorgan en el navegador
// (assets/js/platform/insignias.js), con el mismo catálogo.

'use strict';

function uniq(a) { return a.filter(function (x, i) { return x != null && a.indexOf(x) === i; }); }
function t(ev) { var d = new Date(ev.createdAt || ev.t || 0).getTime(); return isNaN(d) ? 0 : d; }
function fecha(ms) { return ms ? new Date(ms).toISOString().slice(0, 10) : null; }

// Cada regla devuelve el momento (ms) en que se ganó, o 0 si todavía no.
// «n-ésimo» elemento que cumple: la insignia se gana al llegar a esa cuenta.
function enesimo(lista, n) { return lista.length >= n ? t(lista[n - 1]) : 0; }
function enesimoDistinto(lista, n, clave) {
  var vistos = [];
  for (var i = 0; i < lista.length; i++) {
    var k = clave(lista[i]);
    if (k == null || vistos.indexOf(k) >= 0) continue;
    vistos.push(k);
    if (vistos.length >= n) return t(lista[i]);
  }
  return 0;
}

var REGLAS = {
  // Rey Filósofo · punto de partida
  'perfil-intuicion': function (e) { return enesimoDistinto(e.of('microtest_resultado'), 5, function (ev) { return ev.observation.testId; }); },
  'perfil-discute': function (e) { return enesimo(e.of('cuestionamiento'), 1); },

  // Academia
  'academia-primera-idea': function (e) { return enesimo(e.logradas, 1); },
  'academia-por-tu-cuenta': function (e) { return enesimo(e.sinAyuda, 1); },
  'academia-cinco-lecturas': function (e) { return enesimoDistinto(e.logradas, 5, function (ev) { return ev.context.documentId || ev.context.documentTitle; }); },
  'academia-curiosa': function (e) { return enesimo(e.of('tutor_interaccion'), 10); },
  'academia-largo-aliento': function (e) {
    var acum = 0, lista = e.of('lectura_sesion').filter(function (ev) { return ev.observation.formato !== 'ilustrado'; });
    for (var i = 0; i < lista.length; i++) { acum += parseInt(lista[i].observation.minutos, 10) || 0; if (acum >= 60) return t(lista[i]); }
    return 0;
  },
  'academia-libro-terminado': function (e) { return enesimo(e.of('lectura_sesion').filter(function (ev) { return ev.observation.terminado === true; }), 1); },
  'academia-lo-que-me-quedo': function (e) { return enesimo(e.of('lectura_reflexion'), 3); },
  'academia-en-familia': function (e) {
    return enesimoDistinto(e.of('lectura_sesion').filter(function (ev) { return ev.observation.formato === 'ilustrado'; }), 3, function (ev) { return ev.observation.obraId; });
  },

  // Principia Matemática
  'principia-punto-de-partida': function (e) { return enesimo(e.of('matematica_diagnostico'), 1); },
  'principia-diez': function (e) { return enesimo(e.of('matematica_ejercicio').filter(function (ev) { return ev.observation.ok; }), 10); },
  'principia-sin-pistas': function (e) {
    return enesimo(e.of('matematica_ejercicio').filter(function (ev) {
      var o = ev.observation; return o.ok && !(parseInt(o.pistas, 10) > 0) && !o.repaso;
    }), 5);
  },
  'principia-en-voz-alta': function (e) { return enesimo(e.of('matematica_autoexplicacion'), 3); },

  // ¿En qué se parece?
  'parecido-primera': function (e) { return enesimo(e.of('parecido_comparacion'), 1); },
  'parecido-pauta': function (e) { return enesimo(e.of('parecido_formulacion').filter(function (ev) { return parseInt(ev.observation.nivel, 10) >= 3; }), 1); },
  'parecido-cinco': function (e) { return enesimo(e.of('parecido_comparacion'), 5); }
};

function preparar(evidence) {
  var evs = (Array.isArray(evidence) ? evidence : [])
    .filter(function (ev) { return ev && ev.kind; })
    .map(function (ev) { return { kind: ev.kind, createdAt: ev.createdAt, context: ev.context || {}, observation: ev.observation || {}, help_level: ev.help_level, episodeId: (ev.context || {}).episodeId || null }; })
    .sort(function (a, b) { return t(a) - t(b); });
  function of(k) { return evs.filter(function (ev) { return ev.kind === k; }); }
  var logradas = of('tutor_reformulacion').filter(function (ev) { return ev.observation.verdict === 'logrado'; });
  // «Por tu cuenta»: lo explicaste bien en un episodio sin pistas ni apoyos del tutor.
  var conAyuda = uniq(of('tutor_interaccion').filter(function (ev) {
    return ev.observation.mode && ev.observation.mode !== 'pregunta' && ev.observation.mode !== 'seguimiento';
  }).map(function (ev) { return ev.episodeId; }));
  var sinAyuda = logradas.filter(function (ev) { return ev.episodeId && conAyuda.indexOf(ev.episodeId) < 0; });
  return { of: of, logradas: logradas, sinAyuda: sinAyuda };
}

/** → { 'academia-primera-idea': '2026-12-19', … } solo las ganadas. */
function calcular(evidence) {
  var e = preparar(evidence), out = {};
  Object.keys(REGLAS).forEach(function (id) {
    var ms = REGLAS[id](e);
    if (ms) out[id] = fecha(ms);
  });
  return out;
}

module.exports = { calcular: calcular, IDS: Object.keys(REGLAS) };

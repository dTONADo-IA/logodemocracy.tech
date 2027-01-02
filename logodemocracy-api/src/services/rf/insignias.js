// logodemocracy-api/src/services/rf/insignias.js
//
// Insignias que se calculan desde la evidencia de aprendizaje guardada en el
// servidor (Academia, Rey Filósofo, Principia Matemática, ¿En qué se parece?).
// Función pura y determinista: misma evidencia → mismas insignias.
// Las insignias de módulos que aún no guardan evidencia (Logos, Sophia, Ágora),
// las dos primeras de Clío y las de cada capítulo de Principia se otorgan en el navegador
// (assets/js/platform/insignias.js), con el mismo catálogo.

'use strict';
var motor = require('./hypothesisEngine'), viajes = require('./viaje/todo');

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

function esRepaso(ev) { return /^repaso_/.test(String(ev.observation.testId)); }
function dia(ev) { return fecha(t(ev)); }

// Logros de conversación. Se suman solo cuando la función «rf-crecimiento» está activa.
var CONVERSACION = {
  'conversa-tres-textos': function (e) { return enesimoDistinto(e.of('tutor_interaccion'), 3, function (ev) { return ev.context.documentId; }); },
  // Explicó una idea, no le resultó, y en la misma conversación volvió a intentarlo y lo logró.
  'conversa-insistir': function (e) {
    var fallo = {}, l = e.of('tutor_reformulacion');
    for (var i = 0; i < l.length; i++) {
      var id = l[i].episodeId; if (!id) continue;
      if (l[i].observation.verdict !== 'logrado') fallo[id] = true; else if (fallo[id]) return t(l[i]);
    }
    return 0;
  },
  // Logró explicar una idea con menos ayuda que en alguna conversación anterior.
  'conversa-menos-ayuda': function (e) {
    var max = 0, l = e.episodios;
    for (var i = 0; i < l.length; i++) { if (l[i].level < max) return l[i].t; max = Math.max(max, l[i].level); }
    return 0;
  },
  'conversa-volver': function (e) {
    var primero = {}, l = e.of('tutor_interaccion');
    for (var i = 0; i < l.length; i++) {
      var d = l[i].context.documentId; if (!d) continue;
      if (!primero[d]) primero[d] = dia(l[i]); else if (primero[d] !== dia(l[i])) return t(l[i]);
    }
    return 0;
  },
  'conversa-segunda-vuelta': function (e) { return enesimo(e.of('microtest_resultado').filter(esRepaso), 1); }
};

var REGLAS = {
  // Rey Filósofo · punto de partida
  'perfil-intuicion': function (e) { return enesimoDistinto(e.of('microtest_resultado'), 5, function (ev) { return esRepaso(ev) ? null : ev.observation.testId; }); },
  'perfil-discute': function (e) { return enesimo(e.of('cuestionamiento'), 1); },

  // Juega a conocerte: se premia pensar, tropezar y volver, nunca el tiempo ni la cantidad de visitas.
  'juego-historia': function (e) { return enesimo(e.historias, 1); },
  'juego-sin-ayuda': function (e) { return enesimo(e.limpios, 10); },
  'juego-tropezar': function (e) { return enesimo(e.tropiezos, 3); },
  'juego-ya-no-cuesta': function (e) { return e.yaNoCuesta; },
  'juego-dos-historias': function (e) { return enesimo(e.historias, 2); },

  // Pensar los resultados: el ciclo de aprendizaje (ciclo.js).
  'dialogo-razon': function (e) { return enesimo(e.of('ciclo_gesto').filter(function (ev) { return ev.observation.gesto === 'evalua'; }), 1); },
  'dialogo-supuesto': function (e) { return enesimo(e.of('ciclo_gesto').filter(function (ev) { return ev.observation.gesto === 'problematiza'; }), 1); },
  'dialogo-vuelta': function (e) { return enesimo(e.of('ciclo_retoma').filter(function (ev) { return ev.observation.gesto; }), 1); },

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

  // Céfiro: se premia mirar los dos lados, no cuántas guerras se investigan.
  'cefiro-dos-lados': function (e) { return enesimo(e.of('cefiro_lados').filter(function (ev) { return ev.observation.dos === true; }), 1); },

  // Clío: se premia cómo se investiga, no cuánto. Cada revisión guarda solo cuentas, nunca lo escrito (services/clio/logros.js).
  'clio-fuente-dura': function (e) { return enesimo(e.of('clio_revision').filter(function (ev) { return ev.observation.oficiales >= 2; }), 1); },
  'clio-otra-version': function (e) { return enesimo(e.of('clio_revision').filter(function (ev) { return ev.observation.version === true; }), 1); },
  'clio-no-se': function (e) { return enesimo(e.of('clio_revision').filter(function (ev) { return ev.observation.duda === true; }), 1); },
  'clio-completa': function (e) { return enesimo(e.of('clio_revision').filter(function (ev) { var o = ev.observation; return o.revisado && o.avisos === 0 && o.huecos === 0 && o.piezas >= 4; }), 1); },
  // Tenía un aviso, reescribió la conclusión del mismo tema y ya calza, sin quitar piezas para lograrlo.
  'clio-cambie': function (e) {
    var antes = {}, l = e.of('clio_revision');
    for (var i = 0; i < l.length; i++) { var o = l[i].observation, a = antes[o.tema]; if (o.avisos > 0) antes[o.tema] = o; else if (a && o.revisado && o.veo !== a.veo && o.piezas >= a.piezas) return t(l[i]); }
    return 0;
  },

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
  var episodios = motor._buildEpisodes(evidence).map(function (ep) { return ep.outcome; })
    .filter(function (o) { return o && o.verdict === 'logrado'; }).sort(function (a, b) { return a.t - b.t; });
  // Una respuesta por problema, como en el perfil.
  var vistos = {}, juego = of('viaje_problema').filter(function (ev) {
    var v = viajes.viaje(ev.observation.viaje || 1), k = v && v.num + ':' + ev.observation.id;
    if (!v || ev.observation.salto || vistos[k] || !viajes.problema(v, ev.observation.id)) return false;
    ev.hab = viajes.habDe(v, viajes.problema(v, ev.observation.id)); ev.ultimo = v.P[v.P.length - 1].id === ev.observation.id;
    return (vistos[k] = true);
  });
  var limpio = function (ev) { return ev.observation.ok === true && !(ev.observation.pistas > 0); }, caidas = {}, yaNoCuesta = 0;
  juego.forEach(function (ev) {
    var k = ev.hab + ev.observation.n;
    if (!limpio(ev)) caidas[k] = caidas[k] || 1; else if (caidas[k] && ++caidas[k] === 3 && !yaNoCuesta) yaNoCuesta = t(ev);
  });
  return { historias: juego.filter(function (ev) { return ev.ultimo; }), limpios: juego.filter(limpio), yaNoCuesta: yaNoCuesta,
    tropiezos: juego.filter(function (ev) { return ev.observation.ok === false && ev.observation.okFinal === true; }),
    of: of, logradas: logradas, sinAyuda: sinAyuda, episodios: episodios };
}

/** → { 'academia-primera-idea': '2026-12-19', … } solo las ganadas. */
function calcular(evidence, conConversacion) {
  var e = preparar(evidence), out = {}, reglas = conConversacion ? Object.assign({}, REGLAS, CONVERSACION) : REGLAS;
  Object.keys(reglas).forEach(function (id) {
    var ms = reglas[id](e);
    if (ms) out[id] = fecha(ms);
  });
  return out;
}

function distintos(lista, clave) { return uniq(lista.map(clave)).length; }
// Cuánto lleva la persona en las que se ganan juntando: [lo que lleva, la meta].
var CUENTAS = {
  'juego-sin-ayuda': function (e) { return [e.limpios.length, 10]; },
  'juego-tropezar': function (e) { return [e.tropiezos.length, 3]; },
  'juego-dos-historias': function (e) { return [e.historias.length, 2]; },
  'academia-cinco-lecturas': function (e) { return [distintos(e.logradas, function (ev) { return ev.context.documentId || ev.context.documentTitle; }), 5]; },
  'academia-curiosa': function (e) { return [e.of('tutor_interaccion').length, 10]; },
  'academia-largo-aliento': function (e) { return [e.of('lectura_sesion').reduce(function (a, ev) { return a + (ev.observation.formato === 'ilustrado' ? 0 : parseInt(ev.observation.minutos, 10) || 0); }, 0), 60]; },
  'academia-lo-que-me-quedo': function (e) { return [e.of('lectura_reflexion').length, 3]; },
  'academia-en-familia': function (e) { return [distintos(e.of('lectura_sesion').filter(function (ev) { return ev.observation.formato === 'ilustrado'; }), function (ev) { return ev.observation.obraId; }), 3]; },
  'principia-diez': function (e) { return [e.of('matematica_ejercicio').filter(function (ev) { return ev.observation.ok; }).length, 10]; },
  'principia-sin-pistas': function (e) { return [e.of('matematica_ejercicio').filter(function (ev) { var o = ev.observation; return o.ok && !(parseInt(o.pistas, 10) > 0) && !o.repaso; }).length, 5]; },
  'principia-en-voz-alta': function (e) { return [e.of('matematica_autoexplicacion').length, 3]; },
  'parecido-cinco': function (e) { return [e.of('parecido_comparacion').length, 5]; },
  'conversa-tres-textos': function (e) { return [distintos(e.of('tutor_interaccion'), function (ev) { return ev.context.documentId; }), 3]; }
};
/** → { 'principia-diez': { van: 4, meta: 10 }, … } solo las empezadas y sin terminar. */
function avances(evidence) {
  var e = preparar(evidence), out = {};
  Object.keys(CUENTAS).forEach(function (id) { var c = CUENTAS[id](e); if (c[0] > 0 && c[0] < c[1]) out[id] = { van: c[0], meta: c[1] }; });
  return out;
}

module.exports = { calcular: calcular, avances: avances, IDS: Object.keys(REGLAS), IDS_CONVERSACION: Object.keys(CONVERSACION) };

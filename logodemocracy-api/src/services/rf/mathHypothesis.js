// logodemocracy-api/src/services/rf/mathHypothesis.js
//
// Hipótesis de aprendizaje matemático (Principia Matemática).
// Extiende el contrato hipotesis-aprendizaje v1 con las mismas reglas:
//   - Función pura y determinista (misma evidencia ⇒ mismo resultado).
//   - Estados en palabras, cada uno con su "porqué".
//   - El diagnóstico solo ABRE la hipótesis (estado "inicial");
//     la práctica la sostiene o la pone en revisión.
//
// Evidencia que usa:
//   matematica_diagnostico  observation: { intentos:[{cap, ok}], base, objetivos }
//   matematica_ejercicio    observation: { cap, ok, intentos, pistas, repaso }
//                           help_level se calcula en el servidor (ver helpLevel).

'use strict';

// Ruta de Principia, en orden. Debe coincidir con assets/js/principia.js.
var CAPS = [
  { id: 'numeros', titulo: 'Números con signo y fracciones' },
  { id: 'potencias', titulo: 'Potencias y orden de las operaciones' },
  { id: 'lenguaje', titulo: 'El lenguaje (ecuaciones)' },
  { id: 'funciones', titulo: 'Funciones' },
  { id: 'pendiente', titulo: 'Razón de cambio' },
  { id: 'limites', titulo: 'Límites' },
  { id: 'derivada', titulo: 'La derivada' },
  { id: 'reglas', titulo: 'Reglas para derivar' },
  { id: 'optimizar', titulo: 'Optimizar' },
  { id: 'integral', titulo: 'La integral' },
  { id: 'fundamental', titulo: 'El teorema fundamental' }
];
var INDEX = {};
CAPS.forEach(function (c, i) { INDEX[c.id] = i; });

var WINDOW = 3;

var PASOS = {
  0: 'sin ayuda',
  1: 'con una pista o un segundo intento',
  2: 'con varias pistas o intentos',
  3: 'solo después de ver la solución completa'
};

/** Nivel de ayuda (0-3) de un ejercicio, calculado desde lo observado. */
function helpLevel(o) {
  var intentos = Math.max(1, Math.min(3, parseInt(o.intentos, 10) || 1));
  var pistas = Math.max(0, Math.min(5, parseInt(o.pistas, 10) || 0));
  if (!o.ok) return 3;
  var apoyo = pistas + (intentos - 1);
  if (apoyo === 0) return 0;
  if (apoyo === 1) return 1;
  if (apoyo <= 3) return 2;
  return 3;
}

function zoneOf(o) {
  if (!o.ok) return 'fuera_de_alcance';
  var h = helpLevel(o);
  return h === 0 ? 'autonomia' : (h <= 2 ? 'zdp' : 'apoyo_alto');
}

function titulo(capId) {
  var i = INDEX[capId];
  return i === undefined ? capId : CAPS[i].titulo;
}

/** Punto de partida del diagnóstico: el nivel más alto resuelto sin fallar uno más fácil. */
function baseFromAttempts(intentos) {
  // Cuenta el intento MÁS RECIENTE de cada nivel: si alguien falló y después acertó, vale el acierto.
  var ultimo = {};
  (Array.isArray(intentos) ? intentos : []).forEach(function (a) {
    if (a && INDEX[a.cap] !== undefined) ultimo[INDEX[a.cap]] = !!a.ok;
  });
  var base = -1;
  Object.keys(ultimo).forEach(function (k) {
    var i = +k;
    if (!ultimo[i]) return;
    var fallaAbajo = Object.keys(ultimo).some(function (j) { return !ultimo[j] && +j <= i; });
    if (!fallaAbajo && i > base) base = i;
  });
  return base;
}

function build(evs, util) {
  var fecha = util.fecha, zoneByMajority = util.zoneByMajority, ZONES = util.ZONES, uniq = util.uniq;
  var result = [];

  // ── Último diagnóstico
  var diag = null;
  evs.forEach(function (ev) { if (ev.kind === 'matematica_diagnostico') diag = ev; });

  // ── Ejercicios por capítulo
  var porCap = {};
  evs.forEach(function (ev) {
    if (ev.kind !== 'matematica_ejercicio') return;
    var o = ev.observation || {};
    if (INDEX[o.cap] === undefined) return;
    (porCap[o.cap] = porCap[o.cap] || []).push({
      zone: zoneOf(o), level: helpLevel(o), ok: !!o.ok, t: ev.t, ids: [ev.id]
    });
  });

  var zonaCap = {};
  CAPS.forEach(function (c) {
    var list = porCap[c.id];
    if (!list || !list.length) return;
    var win = list.slice(-WINDOW);
    var maj = zoneByMajority(win);
    zonaCap[c.id] = maj.zone;
    result.push({
      key: 'zdp:mat:' + c.id,
      tipo: 'zdp',
      ambito: 'matematica',
      documentId: null,
      titulo: 'Matemática · ' + c.titulo,
      zona: maj.zone,
      zona_nombre: ZONES[maj.zone].nombre,
      afirmacion: ZONES[maj.zone].texto,
      estado: win.length === 1 ? 'inicial' : (maj.count >= 2 ? 'sostenida' : 'en_revision'),
      porque: win.map(function (o) {
        return 'El ' + fecha(o.t) + ', en Principia, ' +
          (o.ok ? 'resolviste un ejercicio ' + PASOS[o.level] + '.' : 'un ejercicio no salió y viste la solución completa.');
      }),
      evidencia_ids: uniq([].concat.apply([], win.map(function (o) { return o.ids; }))),
      _t: win.reduce(function (m, o) { return o.t > m ? o.t : m; }, 0)
    });
  });

  if (!diag && !Object.keys(zonaCap).length) return result;

  // ── Frontera según la práctica: primer capítulo practicado que todavía
  //    no se resuelve sin ayuda. Si todo lo practicado está en autonomía,
  //    el siguiente al último practicado.
  var base = diag ? baseFromAttempts(diag.observation.intentos) : -1;
  var fronteraPractica = null;
  var ultimoAutonomo = -1;
  for (var i = 0; i < CAPS.length; i++) {
    var z = zonaCap[CAPS[i].id];
    if (!z) continue;
    if (z !== 'autonomia') { fronteraPractica = i; break; }
    ultimoAutonomo = i;
  }
  if (fronteraPractica === null && ultimoAutonomo >= 0) {
    fronteraPractica = Math.max(ultimoAutonomo, base) + 1;
  }

  var fronteraDiag = diag ? base + 1 : null;
  var frontera, estado, porque = [], ids = [], t = 0;

  if (diag) {
    var o = diag.observation || {};
    var hechos = (o.intentos || []).filter(function (a) { return INDEX[a.cap] !== undefined; });
    porque.push(
      'En el diagnóstico del ' + fecha(diag.t) + ' resolviste ' +
      hechos.filter(function (a) { return a.ok; }).length + ' de ' + hechos.length + ' ejercicios. ' +
      (base >= 0
        ? 'El más difícil que resolviste sin fallar uno más fácil fue de «' + CAPS[base].titulo + '».'
        : 'Ninguno salió todavía, así que conviene partir desde el principio.')
    );
    ids.push(diag.id);
    t = diag.t;
  }

  if (fronteraPractica === null) {
    frontera = fronteraDiag;
    estado = 'inicial';
  } else {
    frontera = fronteraPractica;
    var practicados = Object.keys(zonaCap).length;
    porque.push('Después practicaste ' + practicados + ' ' + (practicados === 1 ? 'capítulo' : 'capítulos') + ' en Principia.');
    Object.keys(porCap).forEach(function (k) {
      porCap[k].slice(-WINDOW).forEach(function (x) { ids = ids.concat(x.ids); if (x.t > t) t = x.t; });
    });
    if (fronteraDiag === null) estado = 'inicial';
    else if (fronteraDiag === fronteraPractica) estado = 'sostenida';
    else {
      estado = 'en_revision';
      porque.push(
        'El diagnóstico apuntaba a «' + (CAPS[fronteraDiag] ? CAPS[fronteraDiag].titulo : 'la meta') +
        '», pero la práctica muestra otra cosa; seguimos lo que muestra la práctica.'
      );
    }
  }

  var meta = frontera >= CAPS.length;
  result.unshift({
    key: 'zdp:matematica',
    tipo: 'zdp',
    ambito: 'matematica',
    documentId: null,
    titulo: 'Razonamiento matemático (Principia)',
    zona: meta ? 'autonomia' : 'zdp',
    zona_nombre: meta ? ZONES.autonomia.nombre : ZONES.zdp.nombre,
    afirmacion: meta
      ? 'Resuelves sin ayuda toda la ruta hasta el teorema fundamental del cálculo.'
      : 'Tu zona de desarrollo próximo en matemática está en «' + CAPS[frontera].titulo +
        '»: lo anterior ya lo resuelves; esto lo logras con un poco de ayuda.',
    capitulo: meta ? null : CAPS[frontera].id,
    capitulo_titulo: meta ? null : CAPS[frontera].titulo,
    estado: estado,
    porque: porque,
    evidencia_ids: uniq(ids),
    _t: t
  });

  return result;
}

module.exports = {
  CAPS: CAPS,
  helpLevel: helpLevel,
  zoneOf: zoneOf,
  baseFromAttempts: baseFromAttempts,
  titulo: titulo,
  build: build
};

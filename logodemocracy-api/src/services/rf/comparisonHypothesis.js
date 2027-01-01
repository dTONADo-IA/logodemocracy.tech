// logodemocracy-api/src/services/rf/comparisonHypothesis.js
//
// Hipótesis de aprendizaje: razonamiento por comparación («¿En qué se parece?»).
// Mismas reglas del contrato hipotesis-aprendizaje v1:
//   - Función pura y determinista (misma evidencia ⇒ mismo resultado).
//   - Estados en palabras, cada uno con su «porqué».
//
// Idea (Vygotsky + Bateson): se compara el nivel al que la persona llega
// SOLA (su intuición, antes de ver el análisis) con el nivel al que llega
// CON APOYO (su formulación final, después del análisis y del chat).
// Niveles: 1 superficie · 2 estructura · 3 pauta que conecta.
//
// Evidencia que usa:
//   parecido_comparacion   observation: { a, b, nivel_intuicion }
//   parecido_formulacion   observation: { a, b, nivel, preguntas }

'use strict';

var NIVELES = { 0: 'sin nivel claro', 1: 'la superficie', 2: 'la estructura', 3: 'la pauta que conecta' };
var WINDOW = 3;

function nivelOk(n) { n = parseInt(n, 10); return [0, 1, 2, 3].indexOf(n) >= 0 ? n : 0; }
function mediana(list) {
  var l = list.slice().sort(function (a, b) { return a - b; });
  return l.length ? l[Math.floor((l.length - 1) / 2)] : null;
}
function par(o) { return '«' + (o.a || 'A') + '» con «' + (o.b || 'B') + '»'; }

function build(evs, util) {
  var fecha = util.fecha, ZONES = util.ZONES, uniq = util.uniq;
  var comps = evs.filter(function (ev) { return ev.kind === 'parecido_comparacion'; });
  var forms = evs.filter(function (ev) { return ev.kind === 'parecido_formulacion'; });
  if (!comps.length && !forms.length) return [];

  var winC = comps.slice(-WINDOW), winF = forms.slice(-WINDOW);
  var nivelesC = winC.map(function (ev) { return nivelOk(ev.observation.nivel_intuicion); }).filter(function (n) { return n > 0; });
  var nivelesF = winF.map(function (ev) { return nivelOk(ev.observation.nivel); }).filter(function (n) { return n > 0; });
  var solo = nivelesC.length ? mediana(nivelesC) : null;
  var ayuda = nivelesF.length ? mediana(nivelesF) : null;

  var zona, afirmacion;
  if (solo === null && ayuda === null) {
    zona = 'zdp';
    afirmacion = 'Todavía no hay suficiente información para ubicar cómo comparas.';
  } else if ((solo || 0) >= 3) {
    zona = 'autonomia';
    afirmacion = 'Por tu cuenta ya llegas a la pauta que conecta: buscas el principio general detrás de dos cosas.';
  } else if (ayuda === null) {
    zona = 'zdp';
    afirmacion = 'Por tu cuenta comparas sobre todo en ' + NIVELES[solo] + ' (nivel ' + solo + '). Falta ver hasta dónde llegas con apoyo: escribe tu formulación al final de una comparación.';
  } else if (ayuda > (solo || 0)) {
    zona = 'zdp';
    afirmacion = (solo ? 'Por tu cuenta llegas a ' + NIVELES[solo] + ' (nivel ' + solo + '); ' : '') +
      'con el análisis y la conversación llegas a ' + NIVELES[ayuda] + ' (nivel ' + ayuda + '). Ahí está tu zona de desarrollo próximo.';
  } else if ((solo || ayuda) >= 2 && ayuda >= 2) {
    zona = 'apoyo_alto';
    afirmacion = 'Llegas a ' + NIVELES[Math.max(solo || 0, ayuda)] + ', pero el nivel siguiente todavía no aparece ni con apoyo. Conviene más ayuda: ejemplos y conversación.';
  } else {
    zona = 'apoyo_alto';
    afirmacion = 'Por ahora comparas sobre todo en la superficie, incluso con apoyo. Pedirle al chat ejemplos de estructura puede ayudarte a dar el paso.';
  }

  var todos = nivelesC.concat(nivelesF);
  var total = winC.length + winF.length;
  // Comparar dos cosas una vez deja dos registros, pero es una sola evidencia: no confirma nada.
  var estado = (Math.max(winC.length, winF.length) <= 1 || !todos.length) ? 'inicial'
    : (todos.length && Math.max.apply(null, todos) - Math.min.apply(null, todos) <= 1 ? 'sostenida' : 'en_revision');

  var porque = [];
  winC.forEach(function (ev) {
    var n = nivelOk(ev.observation.nivel_intuicion);
    porque.push('El ' + fecha(ev.t) + ' comparaste ' + par(ev.observation) + ': tu intuición inicial ' +
      (n ? 'estaba en ' + NIVELES[n] + ' (nivel ' + n + ')' : 'no se pudo ubicar en un nivel') + ', según la IA del módulo.');
  });
  winF.forEach(function (ev) {
    var n = nivelOk(ev.observation.nivel), q = parseInt(ev.observation.preguntas, 10) || 0;
    porque.push('El ' + fecha(ev.t) + ', después del análisis' + (q ? ' y ' + q + ' ' + (q === 1 ? 'pregunta' : 'preguntas') + ' al chat' : '') +
      ', tu formulación sobre ' + par(ev.observation) + ' llegó a ' + (n ? NIVELES[n] + ' (nivel ' + n + ')' : 'un nivel no clasificable') + '.');
  });
  if (solo !== null && ayuda !== null) porque.push('Se compara lo que logras por tu cuenta con lo que logras con apoyo: esa distancia es la zona de desarrollo próximo.');

  var lista = winC.concat(winF);
  return [{
    key: 'zdp:comparacion',
    tipo: 'zdp',
    ambito: 'comparacion',
    documentId: null,
    titulo: 'Razonamiento por comparación (¿En qué se parece?)',
    zona: zona,
    zona_nombre: ZONES[zona].nombre,
    afirmacion: afirmacion,
    nivel_solo: solo,
    nivel_con_apoyo: ayuda,
    estado: estado,
    porque: porque,
    evidencia_ids: uniq(lista.map(function (ev) { return ev.id; })),
    _t: lista.reduce(function (m, ev) { return ev.t > m ? ev.t : m; }, 0)
  }];
}

function helpLevel(preguntas) {
  var q = parseInt(preguntas, 10) || 0;
  return q === 0 ? 0 : (q <= 2 ? 1 : 2);
}

module.exports = { NIVELES: NIVELES, build: build, helpLevel: helpLevel, nivelOk: nivelOk };

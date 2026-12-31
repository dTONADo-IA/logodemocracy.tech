// logodemocracy-api/src/services/rf/curiosityHypothesis.js
//
// Hipótesis de aprendizaje: curiosidad por el origen de las ideas
// (Historia de los números, en Principia Matemática).
// Mismas reglas del contrato hipotesis-aprendizaje v1: función pura y
// determinista, afirmaciones en palabras y cada una con su «porqué».
//
// Es un signo de interés, NUNCA de dominio: no tiene zona, no toca la
// hipótesis matemática y su texto lo dice. Completar un recorrido opcional
// muestra qué atrae a la persona, no qué sabe resolver.
//
// Evidencia que usa:
//   curiosidad_historia   observation: { etapa }   (una por etapa; ver ETAPAS)

'use strict';

// En orden. Debe coincidir con ETAPAS en assets/js/principia-historia.js.
var ETAPAS = ['contar', 'significar', 'crisis', 'aureo', 'cero', 'puente'];
var MINIMO_SOSTENIDA = 3; // con menos, puede ser solo una mirada de paso

function build(evs, util) {
  var fecha = util.fecha, uniq = util.uniq, vistas = {}, lista = [];
  evs.forEach(function (ev) {
    if (ev.kind !== 'curiosidad_historia') return;
    var etapa = (ev.observation || {}).etapa;
    if (ETAPAS.indexOf(etapa) === -1 || vistas[etapa]) return;
    vistas[etapa] = true;
    lista.push(ev);
  });
  if (!lista.length) return [];

  var sostenida = lista.length >= MINIMO_SOSTENIDA, dias = [], porDia = {};
  lista.forEach(function (ev) {
    var d = fecha(ev.t);
    if (!porDia[d]) { porDia[d] = 0; dias.push(d); }
    porDia[d]++;
  });
  var porque = dias.map(function (d) {
    return 'El ' + d + ' completaste ' + porDia[d] + ' de las ' + ETAPAS.length + ' etapas de la Historia de los números.';
  });
  porque.push('Es un recorrido opcional: lo hiciste porque quisiste.');
  if (sostenida) porque.push('Por eso el Rey Filósofo puede partir por el origen de una idea cuando te explica.');

  return [{
    key: 'curiosidad:origen',
    tipo: 'curiosidad',
    ambito: 'curiosidad',
    documentId: null,
    titulo: 'Tu curiosidad por el origen de las ideas',
    afirmacion: (sostenida
      ? 'Te interesa de dónde vienen las ideas, no solo cómo se usan.'
      : 'Parece que te interesa de dónde vienen las ideas, no solo cómo se usan.') +
      ' Es una señal de curiosidad: no mide cuánto sabes de matemática.',
    estado: sostenida ? 'sostenida' : 'inicial',
    porque: porque,
    evidencia_ids: uniq(lista.map(function (ev) { return ev.id; })),
    _t: lista.reduce(function (m, ev) { return ev.t > m ? ev.t : m; }, 0)
  }];
}

module.exports = { ETAPAS: ETAPAS, build: build };

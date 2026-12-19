// logodemocracy-api/src/services/rf/readingHypothesis.js
//
// Hipótesis de aprendizaje: lectura por cuenta propia (libros completos de
// Project Gutenberg e historias ilustradas de StoryWeaver).
// Mismas reglas del contrato hipotesis-aprendizaje v1: función pura y
// determinista, afirmaciones en palabras y cada una con su «porqué».
//
// No pone nota. Describe el hábito: cuánto y cómo lees, en qué formato, y si
// escribes lo que te quedó (el paso que convierte leer en comprender).
//
// Evidencia que usa:
//   lectura_sesion     observation: { fuente, obraId, titulo, formato, minutos, avance, terminado }
//   lectura_reflexion  observation: { fuente, obraId, titulo, seccion, texto }

'use strict';

var VENTANA = 12;

function mediana(list) {
  var l = list.slice().sort(function (a, b) { return a - b; });
  return l.length ? l[Math.floor((l.length - 1) / 2)] : null;
}
function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }

function build(evs, util) {
  var fecha = util.fecha, uniq = util.uniq;
  var sesiones = evs.filter(function (ev) { return ev.kind === 'lectura_sesion'; });
  var reflex = evs.filter(function (ev) { return ev.kind === 'lectura_reflexion'; });
  if (!sesiones.length && !reflex.length) return [];

  var obras = {}, terminadas = {};
  sesiones.concat(reflex).forEach(function (ev) {
    var o = ev.observation || {};
    var k = (o.fuente || '?') + ':' + (o.obraId || '?');
    obras[k] = o.formato === 'ilustrado' ? 'ilustrado' : 'texto';
    if (o.terminado === true) terminadas[k] = true;
  });
  var claves = Object.keys(obras);
  var nLibros = claves.filter(function (k) { return obras[k] === 'texto'; }).length;
  var nIlus = claves.length - nLibros;

  var texto = sesiones.filter(function (ev) { return ev.observation.formato !== 'ilustrado'; });
  var ilus = sesiones.length - texto.length;
  var minutosTotal = texto.reduce(function (n, ev) { return n + (parseInt(ev.observation.minutos, 10) || 0); }, 0);
  var recientes = texto.slice(-VENTANA).map(function (ev) { return parseInt(ev.observation.minutos, 10) || 0; }).filter(function (m) { return m > 0; });
  var tipica = recientes.length >= 2 ? mediana(recientes) : null;

  var frases = [];
  frases.push('Por tu cuenta has abierto ' + plural(claves.length, 'obra', 'obras') +
    (nLibros && nIlus ? ': ' + plural(nLibros, 'libro completo', 'libros completos') + ' y ' + plural(nIlus, 'historia ilustrada', 'historias ilustradas') + '.'
      : nLibros ? ' (' + plural(nLibros, 'libro completo', 'libros completos') + ').' : ' (' + plural(nIlus, 'historia ilustrada', 'historias ilustradas') + ').'));
  if (Object.keys(terminadas).length) frases.push('Terminaste ' + plural(Object.keys(terminadas).length, 'libro', 'libros') + '.');
  if (tipica !== null) {
    frases.push(tipica <= 7
      ? 'Sueles leer en sesiones cortas, de unos ' + tipica + ' minutos: el ritmo de las lecturas de 5 minutos de la Academia.'
      : tipica >= 20
        ? 'Sueles leer en sesiones largas, de unos ' + tipica + ' minutos: sostienes la atención por bastante rato.'
        : 'Sueles leer en sesiones de unos ' + tipica + ' minutos.');
  }

  var totalSes = texto.length + ilus;
  var preferencia = null;
  if (totalSes >= 3) {
    if (texto.length / totalSes >= 0.75) preferencia = 'texto';
    else if (ilus / totalSes >= 0.75) preferencia = 'ilustrado';
  }
  if (preferencia === 'texto') frases.push('Por ahora eliges sobre todo textos completos.');
  if (preferencia === 'ilustrado') frases.push('Por ahora eliges sobre todo historias ilustradas: la imagen te abre la puerta a leer.');

  frases.push(reflex.length
    ? 'Has escrito ' + plural(reflex.length, 'vez', 'veces') + ' qué te quedó de lo que leíste: ese es el paso que convierte leer en comprender.'
    : 'Siguiente paso: al terminar un capítulo, escribe en una frase qué te quedó. Eso convierte leer en comprender.');

  var estado = totalSes + reflex.length < 3 ? 'inicial'
    : (totalSes >= 3 && !preferencia && texto.length && ilus ? 'en_revision' : 'sostenida');

  var porque = [];
  sesiones.slice(-5).forEach(function (ev) {
    var o = ev.observation;
    porque.push(o.formato === 'ilustrado'
      ? 'El ' + fecha(ev.t) + ' abriste la historia ilustrada «' + o.titulo + '».'
      : 'El ' + fecha(ev.t) + ' leíste ' + (o.minutos ? o.minutos + ' minutos de ' : '') + '«' + o.titulo + '»' +
        (o.terminado ? ' y lo terminaste.' : (typeof o.avance === 'number' ? ' (llegaste al ' + o.avance + '%).' : '.')));
  });
  reflex.slice(-3).forEach(function (ev) {
    porque.push('El ' + fecha(ev.t) + ' escribiste qué te quedó de «' + ev.observation.titulo + '».');
  });
  if (minutosTotal) porque.push('En total llevas ' + plural(minutosTotal, 'minuto', 'minutos') + ' de lectura de libros completos.');
  if (preferencia === null && texto.length && ilus) porque.push('Lees en los dos formatos, sin uno que predomine: seguimos observando.');

  var lista = sesiones.concat(reflex);
  return [{
    key: 'lectura:libre',
    tipo: 'lectura',
    ambito: 'lectura_libre',
    documentId: null,
    titulo: 'Tu lectura por cuenta propia',
    afirmacion: frases.join(' '),
    minutos_total: minutosTotal,
    sesion_tipica: tipica,
    preferencia: preferencia,
    estado: estado,
    porque: porque,
    evidencia_ids: uniq(lista.map(function (ev) { return ev.id; })),
    _t: lista.reduce(function (m, ev) { return ev.t > m ? ev.t : m; }, 0)
  }];
}

module.exports = { build: build };

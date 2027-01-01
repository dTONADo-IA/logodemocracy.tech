// logodemocracy-api/src/services/rf/viajeHypothesis.js
//
// Hipótesis de aprendizaje desde «El rey sin reino» (pages/viaje.html): cómo examina la persona
// lo que otros dan por hecho. Mismas reglas del contrato hipotesis-aprendizaje v1: función pura
// y determinista, afirmaciones en palabras y cada una con su «porqué».
//
// La lectura es la misma que ve la persona al terminar el juego (viaje/lectura.js). Aquí solo se
// reconstruye el viaje desde la evidencia y se traduce al formato del perfil.
//
// Evidencia que usa:
//   viaje_problema   observation: { viaje, id, n, primera, ok, okFinal, pistas, pistasTot, apuesta, intentos, seg, min, salto }
//   viaje_palabra    observation: { viaje, eco }   («me representa», «puedo más», «me queda grande»)

'use strict';

var M = require('./viaje/motor');
var V = require('./viaje/problemas');
var L = require('./viaje/lectura');
var ACTUAL = 1;
// Con un solo viaje, esto es apenas una señal.
var PENDIENTE = ['cambio', 'ritmo'];

// Rehace el viaje paso a paso con el mismo motor del juego. Cada problema cuenta una sola vez.
function rehacer(evs) {
  var est = M.crear(4), vistos = {}, lista = [], eco = null;
  evs.forEach(function (ev) {
    var o = ev.observation || {};
    if ((o.viaje || 1) !== ACTUAL) return;
    if (ev.kind === 'viaje_palabra') { eco = ev; return; }
    if (ev.kind !== 'viaje_problema' || vistos[o.id]) return;
    var p = V.P.filter(function (x) { return x.id === o.id; })[0];
    if (!p) return;
    vistos[o.id] = true;
    lista.push(ev);
    est = o.salto ? M.saltar(est, p) : M.registrar(est, { id: p.id, n: p.n, ok: o.ok === true, pri: o.primera === undefined ? null : o.primera, pistas: o.pistas || 0, tot: o.pistasTot || 0, apuesta: o.apuesta || 0, okFinal: o.okFinal === true, intentos: o.intentos || 1, seg: o.seg || 0, min: o.min || 0 });
  });
  if (eco && eco.observation.eco) est = M.ajustar(est, eco.observation.eco === 1 ? 1 : -1);
  return { est: est, lista: lista, eco: eco };
}

function build(evs, util) {
  var v = rehacer(evs);
  if (!v.lista.length) return [];
  var l = L.leer(v.est), t = v.lista.reduce(function (m, ev) { return ev.t > m ? ev.t : m; }, 0);
  var ids = util.uniq(v.lista.concat(v.eco ? [v.eco] : []).map(function (ev) { return ev.id; }));
  // Con pocos problemas no se afirma nada todavía.
  if (!l.listo) return [];
  return l.cartas.map(function (c) {
    return {
      key: 'examinar:' + c.id, tipo: 'examen', ambito: 'examen', documentId: null, grupo: c.grupo,
      titulo: c.titulo, afirmacion: c.texto, estado: l.firme && PENDIENTE.indexOf(c.id) === -1 ? 'sostenida' : 'inicial',
      porque: c.porque.concat(c.id === 'nivel' ? ['Viene de ' + l.n + ' de los ' + V.P.length + ' problemas de «El rey sin reino», hasta el ' + util.fecha(t) + '.'] : []),
      nivel: c.id === 'nivel' ? l.resumen.nivel : undefined, calibra: c.id === 'confianza' ? l.calibra : undefined,
      evidencia_ids: ids, _t: t
    };
  });
}

// Lo que el tutor aprovecha: solo si está sostenido y la persona no lo cuestionó.
function paraTutor(hipotesis) {
  var de = function (id) { return hipotesis.filter(function (h) { return h.key === 'examinar:' + id && h.estado === 'sostenida'; })[0]; };
  var n = de('nivel'), c = de('confianza');
  return { examen_nivel: n ? n.nivel : null, examen_confianza: c ? c.calibra : null };
}

module.exports = { build: build, rehacer: rehacer, paraTutor: paraTutor, ACTUAL: ACTUAL };

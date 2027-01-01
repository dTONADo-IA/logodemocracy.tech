// logodemocracy-api/src/services/rf/cambios.js
//
// Cómo ha ido cambiando la hipótesis. No se guarda un historial aparte: se vuelve a calcular con la evidencia que había
// cada día, así que si la persona borra algo, su historia también cambia. Función pura: misma evidencia, misma historia.
'use strict';
var motor = require('./hypothesisEngine'), zona = require('./zona');

var DIAS = 15;   // los días con evidencia más recientes que se comparan
function t(ev) { var d = new Date(ev.createdAt || 0).getTime(); return isNaN(d) ? 0 : d; }
function dia(ev) { return new Date(t(ev)).toISOString().slice(0, 10); }
function foto(evs) { var o = {}; zona.retrato(motor.build(evs, {}), null).habilidades.forEach(function (h) { o[h.id] = h; }); return o; }

/** → [{ fecha, id, nombre, tipo: 'nueva' | 'cambia' | 'confirma' | 'revisa', de, a }], lo más reciente primero. */
function calcular(evidence, max) {
  var evs = (evidence || []).filter(function (e) { return e && e.kind && t(e); }).sort(function (a, b) { return t(a) - t(b); });
  var dias = evs.map(dia).filter(function (d, i, l) { return l.indexOf(d) === i; }), out = [], antes = {};
  if (dias.length > DIAS) { var corte = dias[dias.length - DIAS - 1]; antes = foto(evs.filter(function (e) { return dia(e) <= corte; })); dias = dias.slice(-DIAS); }
  dias.forEach(function (d) {
    var hoy = foto(evs.filter(function (e) { return dia(e) <= d; }));
    Object.keys(hoy).forEach(function (id) {
      var a = antes[id] || {}, b = hoy[id], tipo = !b.estado ? null : !a.estado ? 'nueva' : a.estado !== b.estado ? 'cambia'
        : a.firmeza !== b.firmeza ? (b.firmeza === 'sostenida' ? 'confirma' : b.firmeza === 'en_revision' ? 'revisa' : null) : null;
      if (tipo) out.push({ fecha: d, id: id, nombre: b.nombre, tipo: tipo, de: a.estado || null, a: b.estado });
    });
    antes = hoy;
  });
  return out.reverse().slice(0, max || 4);
}
module.exports = { calcular: calcular };

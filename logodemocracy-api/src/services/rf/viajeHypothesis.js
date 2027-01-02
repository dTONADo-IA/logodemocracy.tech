// logodemocracy-api/src/services/rf/viajeHypothesis.js
//
// Hipótesis de aprendizaje desde los viajes del Rey Filósofo (pages/viaje.html). Cada viaje entrena una habilidad.
// Mismas reglas del contrato hipotesis-aprendizaje v1: función pura y determinista, afirmaciones en palabras y cada una con su «porqué».
//
// La lectura es la misma que ve la persona al terminar (viaje/lectura.js). Aquí solo se reconstruye cada viaje
// desde la evidencia y se traduce al formato del perfil. No sabe de historias: sirve para cualquier viaje nuevo.
//
// Evidencia que usa:
//   viaje_problema   observation: { viaje, id, n, primera, ok, okFinal, pistas, pistasTot, forma, apuesta, intentos, seg, min, salto }
//   viaje_palabra    observation: { viaje, eco }   («me representa», «puedo más», «me queda grande»)

'use strict';

var M = require('./viaje/motor');
var C = require('./viaje/todo');
var L = require('./viaje/lectura');
var PALABRA = ['que esto te representa', 'que puedes más', 'que esto te queda grande'];

// Rehace un viaje paso a paso con el mismo motor del juego. Cada problema cuenta una sola vez.
// Lo que la persona dice de sí misma se guarda aparte: no mueve lo que se midió.
function rehacer(evs, num) {
  var v = C.viaje(num || 1), est = M.crear(4), vistos = {}, lista = [], eco = null;
  evs.forEach(function (ev) {
    var o = ev.observation || {};
    if ((o.viaje || 1) !== v.num) return;
    if (ev.kind === 'viaje_palabra') { eco = ev; return; }
    if (ev.kind !== 'viaje_problema' || vistos[o.id]) return;
    var p = C.problema(v, o.id);
    if (!p) return;
    vistos[o.id] = true;
    lista.push(ev);
    est = o.salto ? M.saltar(est, p) : M.registrar(est, { id: p.id, n: p.n, ok: o.ok === true, pri: o.primera === undefined ? null : o.primera, pistas: o.pistas || 0, tot: o.pistasTot || 0, forma: o.forma || null, aparte: C.habDe(v, p) !== v.habilidad,
      apuesta: o.apuesta || 0, okFinal: o.okFinal === true, intentos: o.intentos || 1, seg: o.seg || 0, min: o.min || 0 });
  });
  // Terminó si llegó al último problema: antes no se afirma nada, ni aquí ni en el juego, para que saberlo no cambie lo que falta por medir.
  var ultimo = v.P[v.P.length - 1].id;
  return { viaje: v, est: est, lista: lista, eco: eco, termino: !!eco || !!vistos[ultimo] };
}

function build(evs, util) {
  // Los viajes se juegan en cualquier orden: manda la fecha, no el número.
  var porClave = {}, orden = [], leidos = [];
  var hechos = C.lista().map(function (v) {
    var x = rehacer(evs, v.num), ts = x.lista.map(function (ev) { return ev.t; });
    return { v: v, x: x, ini: Math.min.apply(null, ts), fin: Math.max.apply(null, ts) };
  }).filter(function (q) { return q.x.lista.length && q.x.termino; }).sort(function (a, b) { return a.fin - b.fin; });
  hechos.forEach(function (q) {
    var v = q.v, x = q.x, hab0 = (v.vuelven || []).length ? v.vuelven[0].hab : null;
    var previo = leidos.filter(function (r) { return r.hab === hab0 && r.fin <= q.ini; }).pop();
    var l = L.leer(x.est, v, previo ? previo.l : null);
    if (!l.listo) return;
    leidos.push({ hab: v.habilidad, fin: q.fin, l: l });
    var t = x.lista.reduce(function (m, ev) { return ev.t > m ? ev.t : m; }, 0);
    var ids = util.uniq(x.lista.concat(x.eco ? [x.eco] : []).map(function (ev) { return ev.id; }));
    l.cartas.forEach(function (c) {
      // Las trampas que vuelven hablan de la habilidad del viaje anterior.
      var hab = c.id === 'vuelta' ? C.habilidades[v.vuelven[0].hab] : l.habilidad, key = hab.id === 'examinar' ? 'examinar:' + c.id : hab.id + ':' + c.id;
      if (!porClave[key]) orden.push(key);
      porClave[key] = {   // si dos viajes entrenan lo mismo, manda el más reciente
        key: key, tipo: 'examen', ambito: 'examen', documentId: null, grupo: c.grupo, habilidad: hab.id, habilidad_nombre: hab.nombre,
        titulo: c.titulo, afirmacion: c.texto, estado: c.firme ? 'sostenida' : 'inicial',
        porque: c.porque.concat(c.id === 'nivel' ? ['Viene de ' + l.n + ' de los ' + v.P.length + ' problemas de «' + v.titulo + '», hasta el ' + util.fecha(t) + '.'].concat(x.eco ? ['Tú dijiste ' + PALABRA[x.eco.observation.eco] + '. Lo guardamos aparte: no cambia lo que se midió.'] : []) : []),
        nivel: c.id === 'nivel' ? l.nivel : undefined, puede: c.id === 'nivel' ? l.habilidad.nivel[l.nivel] : undefined, sigue: c.id === 'nivel' ? l.habilidad.nivel[l.nivel + 1] || null : undefined, calibra: c.id === 'confianza' ? l.calibra : undefined,
        evidencia_ids: ids, _t: t
      };
    });
  });
  return orden.map(function (k) { return porClave[k]; });
}

// Con qué forma de explicación resolvió algo que no le salía: lo que hizo, no lo que dijo preferir. Alimenta «Cómo abordas un contenido».
function formas(evs) {
  var counts = {}, ids = [];
  evs.forEach(function (ev) {
    var o = ev.observation || {};
    if (ev.kind !== 'viaje_problema' || !o.forma || !o.okFinal) return;
    counts[o.forma] = (counts[o.forma] || 0) + 1; ids.push(ev.id);
  });
  return { counts: counts, ids: ids };
}

// Lo que el tutor aprovecha: solo si está sostenido y la persona no lo cuestionó.
function paraTutor(hipotesis) {
  var de = function (key) { return hipotesis.filter(function (h) { return h.key === key && h.estado === 'sostenida'; })[0]; };
  var n = de('examinar:nivel'), c = de('examinar:confianza'), e = de('estructurar:nivel'), k = de('causas:nivel'), p = de('perspectiva:nivel');
  return { examen_nivel: n ? n.nivel : null, examen_confianza: c ? c.calibra : null, estructura_nivel: e ? e.nivel : null, causas_nivel: k ? k.nivel : null, perspectiva_nivel: p ? p.nivel : null };
}

module.exports = { build: build, rehacer: rehacer, formas: formas, paraTutor: paraTutor };

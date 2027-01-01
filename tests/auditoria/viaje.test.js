// «El rey sin reino»: el juego, su lectura y su paso al perfil y al tutor.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { inyectar, cargar } = require('./_dobles');
const R = path.join(__dirname, '../..'), S = 'logodemocracy-api/src/services/rf/';
const V = require(path.join(R, S, 'viaje/problemas')), M = require(path.join(R, S, 'viaje/motor')), L = require(path.join(R, S, 'viaje/lectura'));
const H = require(path.join(R, S, 'viajeHypothesis')), motor = require(path.join(R, S, 'hypothesisEngine'));

// Una solución de cada problema, encontrada por fuerza bruta: nada se da por bueno a mano.
function salidas(p) {
  const n = p.o.length, out = [];
  if (p.tipo === 'uno') return p.o.map((_, i) => i).filter(i => V.revisar(p, i).ok);
  if (p.tipo === 'ordena') { (function f(a) { if (a.length === n) { if (V.revisar(p, a).ok) out.push(a); return; } for (let i = 0; i < n; i++) if (!a.includes(i)) f(a.concat(i)); })([]); return out; }
  for (let m = 0; m < 1 << n; m++) { const r = p.o.map((_, i) => m >> i & 1), k = r.reduce((a, b) => a + b);
    if (p.tipo === 'grupos' && !p.g.every(g => r.slice(g[1], g[2]).reduce((a, b) => a + b) === 1)) continue;
    if (p.tipo === 'elige' && k !== p.k) continue;
    if (V.revisar(p, r).ok) out.push(r); }
  return out;
}
const mala = p => p.tipo === 'uno' ? p.o.findIndex((_, i) => i !== p.ok) : p.tipo === 'separa' ? p.ok.map((v, i) => i < 2 ? 1 - v : v) : null;
function evidencia(fn) {
  return V.P.map((p, i) => ({ _id: 'e' + i, kind: 'viaje_problema', source: 'viaje', judge: 'regla', createdAt: new Date(Date.UTC(2027, 0, 1, 0, i)),
    observation: Object.assign({ viaje: 1, id: p.id, n: p.n, primera: null, ok: true, okFinal: true, pistas: 0, pistasTot: 0, apuesta: 1, intentos: 1, seg: 40, min: 1 }, fn(p)) }));
}

test('hay 25 problemas, cinco por nivel, y cada uno tiene una única salida', () => {
  assert.equal(V.P.length, 25);
  for (let n = 1; n <= 5; n++) assert.equal(V.P.filter(p => p.n === n).length, 5);
  V.P.forEach(p => assert.equal(salidas(p).length, 1, p.id));
});
test('el navegador y el servidor usan los mismos problemas, motor y lectura', () => {
  ['problemas', 'motor', 'lectura'].forEach(f => assert.equal(fs.readFileSync(path.join(R, 'assets/js/viaje', f + '.js'), 'utf8'), fs.readFileSync(path.join(R, S, 'viaje', f + '.js'), 'utf8'), f));
});
test('cada error de los niveles 3 y 4 dice qué revela', () => {
  V.P.filter(p => p.n === 3 || p.n === 4).forEach(p => { assert.equal(p.err.length, p.o.length, p.id); p.err.forEach((e, i) => assert.equal(e === 0, i === p.ok, p.id + ' ' + i)); });
});
test('con pocos problemas el Rey no afirma nada', () => {
  let e = M.crear(4); V.P.slice(0, 7).forEach(p => { e = M.registrar(e, { id: p.id, n: p.n, ok: true, okFinal: true, intentos: 1, apuesta: 1, seg: 30, min: 1 }); });
  assert.equal(L.leer(e).listo, false);
  assert.deepEqual(L.leer(M.crear(4)).cartas, []);
});
test('personas distintas reciben lecturas distintas, siempre con su porqué', () => {
  const leer = fn => motor.build(evidencia(fn), {}).hipotesis.filter(h => h.ambito === 'examen');
  const de = (hs, k) => hs.find(h => h.key === 'examinar:' + k);
  const a = leer(p => p.n <= 2 ? {} : { ok: false, okFinal: p.n === 3, primera: mala(p), apuesta: 2, intentos: 2 });
  const b = leer(() => ({ apuesta: 0 }));
  const c = leer(p => p.n === 2 ? { ok: false, primera: p.ok.map(() => 1), pistasTot: 1, intentos: 2 } : {});
  assert.ok(de(a, 'nivel').nivel < de(b, 'nivel').nivel);
  assert.equal(de(a, 'confianza').calibra, 'confiado'); assert.equal(de(b, 'confianza').calibra, 'modesto');
  assert.match(de(a, 'zona').afirmacion, /pregunta que distingue/);
  assert.match(de(c, 'suposiciones').afirmacion, /solo suponías/);
  assert.match(de(c, 'suposiciones').porque[0], /Por ejemplo, «/);
  [a, b, c].forEach(hs => { assert.ok(hs.length >= 4); hs.forEach(h => { assert.ok(h.porque.length, h.key); assert.ok(h.evidencia_ids.length); assert.ok(h.titulo); }); });
});
test('la misma evidencia da siempre la misma lectura, y un problema repetido no cuenta dos veces', () => {
  const e = evidencia(p => p.n > 3 ? { ok: false, primera: mala(p) } : {});
  assert.deepEqual(motor.build(e, {}).hipotesis, motor.build(e, {}).hipotesis);
  const dos = e.concat(e.map((x, i) => Object.assign({}, x, { _id: 'r' + i, observation: Object.assign({}, x.observation, { ok: true }) })));
  assert.equal(H.rehacer(dos.map(x => x)).est.hechos.length, 25);
  assert.equal(H.rehacer(dos).est.hechos.filter(h => !h.ok).length, 10);
});
test('la lectura del perfil es la misma que ve la persona al terminar el juego', () => {
  const e = evidencia(p => p.n === 4 ? { ok: false, okFinal: true, pistasTot: 1, primera: mala(p), intentos: 2 } : {});
  const juego = L.leer(H.rehacer(e).est).cartas.map(c => c.texto);
  assert.deepEqual(motor.build(e, {}).hipotesis.filter(h => h.ambito === 'examen').map(h => h.afirmacion).sort(), juego.sort());
});
test('si jura y falla, no se le dice que va parejo aunque el promedio lo parezca', () => {
  let j = 0;
  const hs = motor.build(evidencia(p => p.n === 3 && j++ < 4 ? { ok: false, primera: mala(p), apuesta: 2 } : { apuesta: 0 }), {}).hipotesis;
  const c = hs.find(h => h.key === 'examinar:confianza');
  assert.equal(c.calibra, 'confiado'); assert.match(c.afirmacion, /juraste y no era/); assert.doesNotMatch(c.afirmacion, /parejos/);
});
test('el tutor lo usa, y deja de usarlo si la persona lo cuestiona', () => {
  const hs = motor.build(evidencia(p => p.n <= 2 ? {} : { ok: false, primera: mala(p), okFinal: false, apuesta: 2 }), {}).hipotesis.filter(h => h.ambito === 'examen');
  const t = H.paraTutor(hs);
  assert.ok(t.examen_nivel >= 1 && t.examen_nivel <= 3); assert.equal(t.examen_confianza, 'confiado');
  const no = H.paraTutor(hs.map(h => Object.assign({}, h, { estado: 'cuestionada' })));
  assert.deepEqual(no, { examen_nivel: null, examen_confianza: null });
});

// ── El servidor corrige: no confía en lo que diga el navegador ──
function conControlador(fn) {
  const base = [], doble = {
    ownerQuery: o => o, adoptGuestEvidence: async () => {}, resolveOwner: () => ({ userId: 'u1' }), load: async () => base.slice().reverse(),
    record: async (o, d) => { const x = Object.assign({ _id: 'x' + base.length, createdAt: new Date() }, d); base.push(x); return x; }
  };
  inyectar('logodemocracy-api/src/models/LearningEvidence.js', { findOne: q => ({ select: () => ({ lean: async () => base.find(d => d.kind === q.kind && d.observation.id === q['observation.id']) || null }) }) });
  inyectar('logodemocracy-api/src/services/rf/evidenceRecorder.js', doble);
  const c = cargar('logodemocracy-api/src/controllers/learningController.js');
  const pide = async (m, body) => { const r = { code: 200, set() { return r; }, status(k) { r.code = k; return r; }, json(j) { r.body = j; return r; } }; await c[m]({ body, query: {}, headers: {} }, r, e => { throw e; }); return r; };
  return fn(pide, base);
}
test('el servidor corrige por su cuenta, guarda una vez y devuelve el viaje en orden', () => conControlador(async (pide, base) => {
  const p = V.P.find(x => x.tipo === 'uno'), q = V.P.find(x => x.tipo === 'ordena');
  let r = await pide('recordViaje', { tipo: 'problema', id: p.id, primera: mala(p), final: p.ok, ok: true, apuesta: 9, seg: -4, pistas: 7 });
  assert.equal(r.code, 200); const o = base[0].observation;
  assert.deepEqual([o.ok, o.okFinal, o.apuesta, o.seg, o.pistas], [false, true, 2, 0, 2]);
  r = await pide('recordViaje', { tipo: 'problema', id: p.id, primera: p.ok, final: p.ok });
  assert.equal(r.body.repetida, true); assert.equal(base.length, 1);
  assert.equal((await pide('recordViaje', { tipo: 'problema', id: q.id, primera: [0, 0, 0, 0] })).code, 400);
  assert.equal((await pide('recordViaje', { tipo: 'problema', id: 'zz', primera: 1 })).code, 400);
  assert.equal((await pide('recordViaje', { tipo: 'problema', id: p.id, primera: { $gt: 0 } })).code, 400);
  assert.equal((await pide('recordViaje', { tipo: 'palabra', eco: '1' })).code, 400);
  await pide('recordViaje', { tipo: 'problema', id: q.id, salto: true });
  await pide('recordViaje', { tipo: 'palabra', eco: 1 });
  r = await pide('getViaje');
  assert.deepEqual(r.body.hechos.map(x => x.id), [p.id, q.id]); assert.equal(r.body.eco, 1);
}));

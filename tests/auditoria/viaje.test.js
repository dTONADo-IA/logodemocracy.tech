// «El rey sin reino»: el juego, su lectura y su paso al perfil y al tutor.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { inyectar, cargar } = require('./_dobles');
const R = path.join(__dirname, '../..'), S = 'logodemocracy-api/src/services/rf/';
const C = require(path.join(R, S, 'viaje/todo')), V = C.viaje(1), M = require(path.join(R, S, 'viaje/motor')), L = require(path.join(R, S, 'viaje/lectura'));
const H = require(path.join(R, S, 'viajeHypothesis')), motor = require(path.join(R, S, 'hypothesisEngine'));

const mala = p => p.tipo === 'uno' ? p.o.findIndex((_, i) => i !== p.ok) : p.tipo === 'separa' ? p.ok.map((v, i) => i < 2 ? 1 - v : v) : null;
function evidencia(fn) {
  return V.P.map((p, i) => ({ _id: 'e' + i, kind: 'viaje_problema', source: 'viaje', judge: 'regla', createdAt: new Date(Date.UTC(2027, 0, 1, 0, i)),
    observation: Object.assign({ viaje: 1, id: p.id, n: p.n, primera: null, ok: true, okFinal: true, pistas: 0, pistasTot: 0, apuesta: 1, intentos: 1, seg: 40, min: 1 }, fn(p)) }));
}

test('todos los viajes pasan la revisión: una sola salida, cinco niveles por capítulo y cada error explicado', () => {
  assert.ok(C.lista().length >= 2);
  C.lista().forEach(v => assert.deepEqual(C.validar(v), [], v.id));
  assert.equal(V.P.length, 25);
});
test('la revisión rechaza un viaje mal hecho', () => {
  const malo = Object.assign({}, V, { id: 'malo', P: V.P.map(p => p.id === '1a' ? Object.assign({}, p, { ok: 1 }) : p.id === '1e' ? Object.assign({}, p, { r: p.r.slice(0, 1) }) : p) });
  const x = C.validar(malo); assert.ok(x.some(t => /1a no explica cada error/.test(t))); assert.ok(x.some(t => /1e tiene \d+ salidas/.test(t)));
});
test('la pantalla y el motor no saben de ninguna historia', () => {
  const js = fs.readFileSync(path.join(R, 'assets/js/viaje/viaje.js'), 'utf8') + ['motor', 'contenido', 'lectura'].map(f => fs.readFileSync(path.join(R, S, 'viaje', f + '.js'), 'utf8')).join('');
  C.lista().flatMap(v => v.capitulos).filter(c => c.t !== 'Ítaca').forEach(c => assert.ok(!js.includes(c.t), c.t));   // Ítaca es el mundo de todos los viajes
  Object.keys(C.habilidades).forEach(h => assert.ok(!js.includes("'" + h + "'"), h));
});
test('el navegador y el servidor usan los mismos archivos', () => {
  const O = path.join(R, S, 'viaje'), lista = ['contenido.js', 'motor.js', 'lectura.js'].concat(...['habilidades', 'viajes'].map(d => fs.readdirSync(path.join(O, d)).map(f => d + '/' + f)));
  lista.forEach(f => ['assets', 'public/assets'].forEach(d => assert.equal(fs.readFileSync(path.join(R, d, 'js/viaje', f), 'utf8'), fs.readFileSync(path.join(O, f), 'utf8'), d + ' ' + f)));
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
  assert.match(de(a, 'zona').afirmacion, /pregunta que aclara/);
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
  assert.equal(c.calibra, 'confiado'); assert.match(c.afirmacion, /total seguridad y no era/); assert.doesNotMatch(c.afirmacion, /parejos/);
});
test('no se adelanta nada antes de terminar el viaje', () => {
  const todo = evidencia(p => p.n === 4 ? { ok: false, primera: mala(p) } : {});
  const ver = e => motor.build(e, {}).hipotesis.filter(h => h.ambito === 'examen').length;
  assert.equal(ver(todo.slice(0, 24)), 0); assert.ok(ver(todo) > 3);
  assert.ok(ver(todo.slice(1)) > 3, 'borrar una evidencia recalcula, no borra el perfil');
  const js = fs.readFileSync(path.join(R, 'assets/js/viaje/viaje.js'), 'utf8');
  assert.match(js, /dice\(K\.entre/); assert.match(js, /!S\.fin\?/);
});
test('la palabra de la persona queda a la vista, pero no mueve lo medido', () => {
  const e = evidencia(p => p.n > 3 ? { ok: false, primera: mala(p) } : {});
  const con = eco => motor.build(e.concat([{ _id: 'eco', kind: 'viaje_palabra', source: 'viaje', createdAt: new Date(Date.UTC(2027, 0, 2)), observation: { viaje: 1, eco } }]), {}).hipotesis.find(h => h.key === 'examinar:nivel');
  const [a, b, c] = [0, 1, 2].map(con);
  assert.equal(a.nivel, b.nivel); assert.equal(b.nivel, c.nivel); assert.equal(a.afirmacion, c.afirmacion);
  assert.match(b.porque.join(' '), /que puedes más/); assert.match(c.porque.join(' '), /te queda grande/);
});
test('solo lo que usa el viaje entero queda sostenido', () => {
  const hs = motor.build(evidencia(p => p.n >= 3 ? { ok: false, primera: mala(p) } : {}), {}).hipotesis.filter(h => h.ambito === 'examen');
  hs.forEach(h => assert.equal(h.estado, ['examinar:nivel', 'examinar:confianza'].includes(h.key) ? 'sostenida' : 'inicial', h.key));
});
test('el tutor lo usa, y deja de usarlo si la persona lo cuestiona', () => {
  const hs = motor.build(evidencia(p => p.n <= 2 ? {} : { ok: false, primera: mala(p), okFinal: false, apuesta: 2 }), {}).hipotesis.filter(h => h.ambito === 'examen');
  const t = H.paraTutor(hs);
  assert.ok(t.examen_nivel >= 1 && t.examen_nivel <= 3); assert.equal(t.examen_confianza, 'confiado');
  const no = H.paraTutor(hs.map(h => Object.assign({}, h, { estado: 'cuestionada' })));
  assert.deepEqual(no, { examen_nivel: null, examen_confianza: null, estructura_nivel: null, causas_nivel: null, perspectiva_nivel: null });
});

// ── El segundo viaje: otra historia, otra habilidad, el mismo motor ──
const T2 = C.viaje(2);
function segundo(fn, previo) {
  return C.secuencia(T2, previo || { nivel: 3 }).map((p, i) => ({ _id: 's' + i, kind: 'viaje_problema', source: 'viaje', judge: 'regla', createdAt: new Date(Date.UTC(2027, 1, 1, 0, i)),
    observation: Object.assign({ viaje: 2, id: p.id, n: p.n, primera: null, ok: true, okFinal: true, pistas: 0, pistasTot: 0, apuesta: 1, intentos: 1, seg: 40, min: 1 }, fn ? fn(p) : {}) }));
}
test('dos trampas vuelven, en el borde de la persona, y no se anuncian', () => {
  const de = n => C.secuencia(T2, { nivel: n }).filter(p => p.hab).map(p => p.n).sort();
  assert.deepEqual([1, 2, 3, 4, 5].map(de), [[1, 2], [2, 3], [3, 4], [4, 5], [4, 5]]);
  assert.equal(C.secuencia(T2, null).length, 25, 'quien empieza por este viaje no tiene trampas que vuelvan'); assert.equal(C.secuencia(V, null).length, 25);
});
test('el perfil separa las habilidades y dice si lo que costaba ya no cuesta', () => {
  const uno = evidencia(p => p.n >= 3 ? { ok: false, primera: mala(p), pistasTot: 1 } : {}), hs = motor.build(uno.concat(segundo()), {}).hipotesis.filter(h => h.ambito === 'examen');
  const de = k => hs.find(h => h.key === k);
  assert.equal(de('examinar:nivel').nivel, motor.build(uno, {}).hipotesis.find(h => h.key === 'examinar:nivel').nivel, 'el segundo viaje no cambia la medida del primero');
  assert.ok(de('estructurar:nivel').nivel >= 4); assert.equal(de('estructurar:nivel').estado, 'sostenida', 'con 25 problemas alcanza para confirmar');
  assert.match(de('examinar:vuelta').afirmacion, /Los resolviste sin ayuda/); assert.equal(de('examinar:vuelta').habilidad, 'examinar');
  assert.equal(new Set(hs.map(h => h.key)).size, hs.length);
});
test('los viajes se juegan en cualquier orden', () => {
  const tel = segundo(null, null).filter(e => !C.problema(T2, e.observation.id).hab).map(e => ({ ...e, createdAt: new Date(Date.UTC(2026, 0, 1, 0, +e._id.slice(1))) }));
  const solo = motor.build(tel, {}).hipotesis, de = (l, k) => l.find(h => h.key === k);
  assert.equal(tel.length, 25); assert.ok(de(solo, 'estructurar:nivel')); assert.ok(!de(solo, 'examinar:nivel')); assert.ok(!de(solo, 'examinar:vuelta'));
  const ambos = motor.build(tel.concat(evidencia(() => ({}))), {}).hipotesis;
  assert.ok(de(ambos, 'examinar:nivel')); assert.ok(!de(ambos, 'examinar:vuelta'), 'lo jugado antes no puede ser una vuelta');
  const Z = require(path.join(R, S, 'zona')), r = Z.retrato({ hipotesis: ambos });
  assert.equal(r.habilidades.filter(h => h.estado).length, 2); assert.match(r.frases[0], /^Ya puedes /); assert.ok(r.frases.length <= 4);
  for (const v of C.lista()) { assert.ok(C.habilidades[v.habilidad].entrena); v.prologo.forEach(p => assert.ok(!/recuerdo/.test(p.dice || '') || p.nuevo)); }
});
test('el perfil no inventa: sin evidencia no dice nada y ofrece por dónde empezar', () => {
  const Z = require(path.join(R, S, 'zona')), vacio = Z.retrato(motor.build([], {}), {});
  assert.deepEqual(vacio.frases, []); assert.equal(vacio.habilidades.length, 8);
  for (const h of vacio.habilidades) { assert.ok(!h.estado && !h.texto); assert.match(h.enlace, /^\/pages\//); assert.ok(h.boton); }
  const una = Z.retrato(motor.build([{ _id: 'a', kind: 'parecido_comparacion', createdAt: new Date(Date.UTC(2027, 0, 1)), observation: { a: 'x', b: 'y', nivel_intuicion: 2 }, context: {} }], {}), {});
  assert.match(una.frases.join(' '), /primera señal/); assert.equal(una.habilidades.find(h => h.id === 'comparar').firmeza, 'inicial');
});
test('la historia de la hipótesis se recalcula: si se borra evidencia, también cambia', () => {
  const X = require(path.join(R, S, 'cambios')), c = (d, n) => ({ _id: 'c' + d, kind: 'parecido_comparacion', createdAt: new Date(Date.UTC(2026, 11, d)), observation: { a: 'x', b: 'y', nivel_intuicion: n }, context: {} });
  const e = [c(1, 1), c(2, 1), c(9, 2)];
  assert.deepEqual(X.calcular(e).map(x => x.tipo), ['cambia', 'confirma', 'nueva'].slice(3 - X.calcular(e).length)); assert.equal(X.calcular(e).at(-1).tipo, 'nueva');
  assert.ok(X.calcular(e.slice(0, 1)).length < X.calcular(e).length); assert.deepEqual(X.calcular([]), []);
  assert.deepEqual(X.calcular(e), X.calcular(e.slice().reverse()), 'misma evidencia, misma historia');
});
test('las insignias del juego salen de cómo se pensó', () => {
  const I = require(path.join(R, S, 'insignias'));
  const limpio = I.calcular(evidencia(() => ({}))); assert.ok(limpio['juego-historia'] && limpio['juego-sin-ayuda']); assert.ok(!limpio['juego-tropezar'] && !limpio['juego-ya-no-cuesta'] && !limpio['juego-dos-historias']);
  const cae = I.calcular(evidencia(p => p.c === 0 ? { ok: false, primera: mala(p), pistasTot: 1 } : {})); assert.ok(cae['juego-tropezar'] && cae['juego-ya-no-cuesta']);
  assert.ok(I.calcular(evidencia(() => ({})).concat(segundo()))['juego-dos-historias']);
  assert.deepEqual(I.avances(evidencia(() => ({})).slice(0, 4))['juego-sin-ayuda'], { van: 4, meta: 10 });
});
test('las trampas que vuelven no mueven el nivel de la habilidad nueva', () => {
  const nivel = e => JSON.stringify(H.rehacer(e, 2).est.solo);
  assert.equal(nivel(segundo()), nivel(segundo(p => p.hab ? { ok: false } : {})));
});
test('la zona se mueve cuando la misma trampa deja de necesitar ayuda', () => {
  const l = L.leer(H.rehacer(evidencia(p => p.n === 3 && p.c === 0 ? { ok: false, okFinal: true, primera: mala(p) } : {})).est, V);
  assert.match(l.cartas.find(c => c.id === 'movio').porque[0], /Una sola pregunta.*4 problemas parecidos/);
});
test('la forma de ayuda que sirve se aprende de lo que hizo, y llega a «Cómo abordas un contenido»', () => {
  const e = evidencia(p => p.n === 4 ? { ok: false, okFinal: true, primera: mala(p), pistasTot: 2, forma: 'analogia' } : {}), r = motor.build(e, {});
  assert.match(r.hipotesis.find(h => h.key === 'examinar:ayuda').afirmacion, /una comparación/);
  const f = r.hipotesis.find(h => h.key === 'forma:entrada_al_contenido'); assert.match(f.porque.join(' '), /En las historias del juego, de 5 veces/); assert.match(f.afirmacion, /compar/);
});
test('el Rey recuerda algo que de verdad pasó', () => {
  const e = H.rehacer(evidencia(p => p.id === '4c' ? { ok: false, okFinal: true, primera: mala(p) } : {})).est;
  assert.match(L.recuerdo(e, V), /«Por qué se quedan».*no te fuiste/); assert.doesNotMatch(L.recuerdo(null, null), /undefined/);
});

// ── El sistema vivo (Gobernar Ítaca): preparado, todavía sin pantalla ──
const SV = require(path.join(R, S, 'viaje/sistema')), I = require(path.join(R, S, 'viaje/sistemas/itaca'));
test('Ítaca tiene vueltas, nadie la sostiene repitiendo una decisión, y existe un camino', () => {
  assert.deepEqual(SV.validar(I), []); assert.equal(SV.vueltas(I).length, 5);
  assert.ok(SV.validar(Object.assign({}, I, { lazos: [] })).some(t => /no tiene vueltas/.test(t)));
});
test('se mide cómo pensó: qué previó donde no buscaba y si corrigió', () => {
  let e = SV.crear(I); e = SV.avanzar(I, e, 'pozo', { agua: 'sube', energia: 'sube' }); e = SV.avanzar(I, e, 'telar', { energia: 'sube', trabajo: 'baja' });
  const r = SV.leer(e); assert.deepEqual([r.previo, r.previoBien, r.otros, r.otrosBien, r.sorpresas, r.corrigio], [4, 3, 2, 1, 1, 1]);
  assert.deepEqual(SV.avanzar(I, SV.crear(I), 'pozo'), SV.avanzar(I, SV.crear(I), 'pozo'));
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
  let r = await pide('recordViaje', { tipo: 'problema', id: p.id, primera: mala(p), final: p.ok, ok: true, apuesta: 9, seg: -4, pistas: 7, forma: 'inventada' });
  assert.equal(r.code, 200); const o = base[0].observation;
  assert.deepEqual([o.ok, o.okFinal, o.apuesta, o.seg, o.pistas, o.forma], [false, true, 2, 0, 3, null]);
  r = await pide('recordViaje', { tipo: 'problema', id: p.id, primera: p.ok, final: p.ok });
  assert.equal(r.body.repetida, true); assert.equal(base.length, 1);
  assert.equal((await pide('recordViaje', { tipo: 'problema', id: q.id, primera: [0, 0, 0, 0] })).code, 400);
  assert.equal((await pide('recordViaje', { tipo: 'problema', id: 'zz', primera: 1 })).code, 400);
  assert.equal((await pide('recordViaje', { tipo: 'problema', id: p.id, primera: { $gt: 0 } })).code, 400);
  assert.equal((await pide('recordViaje', { tipo: 'palabra', eco: '1' })).code, 400);
  await pide('recordViaje', { tipo: 'problema', id: q.id, salto: true });
  await pide('recordViaje', { tipo: 'palabra', eco: 1 });
  assert.equal((await pide('recordViaje', { viaje: 9, tipo: 'problema', id: p.id, primera: 0 })).code, 400);
  assert.equal((await pide('recordViaje', { viaje: 2, tipo: 'problema', id: p.id, primera: 0 })).code, 400);
  await pide('recordViaje', { viaje: 2, tipo: 'problema', id: 'v1', primera: 1, final: 1, forma: 'ejemplo' });
  assert.equal(base[3].observation.viaje, 2); assert.equal(base[3].observation.ok, true); assert.equal(base[3].observation.forma, 'ejemplo');
  r = await pide('getViaje');
  assert.deepEqual(r.body.hechos.map(x => x.id), [p.id, q.id]); assert.equal(r.body.eco, 1);
  assert.deepEqual(r.body.viajes.map(x => [x.viaje, x.hechos.length]), [[1, 2], [2, 1]]);
}));
test('las cuatro historias miden con la misma vara: 5 capítulos por 5 niveles, y alcanzan para confirmar', () => {
  for (const v of C.lista()) { assert.equal(v.P.length, 25, v.id); assert.equal(v.capitulos.length, 5, v.id); assert.ok(v.P.length >= L.FIRME, v.id);
    assert.ok(v.capitulos.slice(0, -1).every(c => c.huella && c.entre), v.id); }
});
test('la respuesta correcta no se adivina por su largo ni por su lugar', () => {
  for (const v of C.lista().filter(v => v.num > 1)) { const u = v.P.filter(p => p.tipo === 'uno'), n = f => u.filter(f).length;
    assert.ok(n(p => p.o[p.ok].length === Math.max(...p.o.map(x => x.length))) <= u.length * 0.6, v.id + ': la correcta suele ser la más larga');
    for (const i of [0, 1, 2, 3]) assert.ok(n(p => p.ok === i) <= u.length * 0.6, v.id + ': la correcta suele estar en el lugar ' + (i + 1)); }
});
test('quien ya había terminado una historia corta conserva lo suyo', () => {
  const VH = H;
  for (const id of ['telar', 'segundos', 'frecuencia']) { const v = C.viaje(id), viejos = v.P.filter(p => [0, 1, 4].includes(p.c));
    const evs = viejos.map((p, i) => ({ id: 'e' + i, t: 1e12 + i * 1e5, kind: 'viaje_problema', observation: { viaje: v.num, id: p.id, n: p.n, primera: null, ok: true, okFinal: true, pistas: 0, pistasTot: 0, apuesta: 1, intentos: 1, seg: 20, min: 1 } }));
    const r = VH.rehacer(evs, v.num); assert.equal(r.lista.length, 15, id); assert.equal(r.termino, true, id); }
});

test('cada capítulo de las historias en primera persona trae su escena, su encuadre y su descripción', () => {
  const con = C.lista().filter(v => v.escena.cuadros); assert.deepEqual(con.map(v => v.id), ['telar', 'segundos', 'frecuencia']);
  const usadas = con.flatMap(v => v.capitulos.map(c => {
    assert.ok(fs.existsSync(path.join(R, 'assets/images/viaje', c.img[0] + '.webp')), c.img[0]);
    assert.ok(c.img[1] > 0 && c.img[1] < 1120 && c.img[2] > 0 && c.img[2] < 1120, c.id); assert.ok(c.ve.length > 20, c.id + ' sin descripción');
    return c.img[0];
  }));
  assert.equal(new Set(usadas).size, 15, 'ninguna escena se repite entre capítulos ni entre historias');
});

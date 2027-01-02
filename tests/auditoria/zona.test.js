// La regla común: la menor ayuda que sirve, y retirarla cuando deja de hacer falta (services/rf/zona.js).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { inyectar, inyectarPaquete, cargar } = require('./_dobles');
const RF = '../../logodemocracy-api/src/services/rf/';
const Z = require(RF + 'zona'), H = require(RF + 'hypothesisEngine');
const DIA = 864e5, T0 = Date.UTC(2027, 0, 1);

let n = 0;
// Una lectura completa: cuánta ayuda recibió y si al final lo explicó.
function lectura(doc, nivel, ok, dias = 0) {
  const c = { episodeId: 'ep' + (++n), documentId: doc, documentTitle: 'Título ' + doc }, t = i => new Date(T0 + dias * DIA + n * 1000 + i);
  return (nivel ? [{ _id: 'a' + n, kind: 'tutor_interaccion', context: c, help_level: nivel, observation: {}, createdAt: t(0) }] : [])
    .concat([{ _id: 'b' + n, kind: 'tutor_reformulacion', context: c, observation: { verdict: ok ? 'logrado' : 'no_logrado' }, createdAt: t(1) }]);
}
const con = (...l) => H.build([].concat(...l));
const parte = (r, doc) => H.pedagogyFor(r, doc).partida.peldano;

test('la ayuda baja un peldaño cada vez que la persona lo logra, hasta retirarse', () => {
  const pasos = []; let evs = [], p = parte(H.build([]), 'a.md');
  for (let i = 0; i < 6; i++) { pasos.push(p); evs = evs.concat(lectura('a.md', i === 0 ? 3 : p, true, i)); p = parte(H.build(evs), 'a.md'); }
  assert.deepEqual(pasos, [1, 2, 1, 1, 0, 0]);
});
test('si no lo logra, la ayuda vuelve a subir', () => {
  assert.equal(parte(con(lectura('a.md', 1, true), lectura('a.md', 1, true, 1), lectura('a.md', 0, false, 2)), 'a.md'), 1);
  assert.equal(parte(con(lectura('a.md', 1, false)), 'a.md'), 2);
});
test('lo aprendido se traspasa a un texto nuevo, pero manda lo que pasó con ese texto', () => {
  const r = con(lectura('a.md', 1, true), lectura('b.md', 1, true, 1), lectura('c.md', 3, true, -1));
  assert.equal(parte(r, 'nuevo.md'), 0);
  assert.equal(parte(r, 'c.md'), 2);
  assert.equal(parte(con(lectura('a.md', 3, true)), 'nuevo.md'), 2);
});
test('lo que la persona cuestiona no se usa', () => {
  const evs = [].concat(lectura('a.md', 1, true), lectura('a.md', 1, true, 1));
  const no = k => ({ _id: 'q' + k, kind: 'cuestionamiento', observation: { hypothesisKey: k }, createdAt: new Date(T0 + 9 * DIA) });
  assert.equal(parte(H.build(evs), 'a.md'), 0);
  assert.equal(parte(H.build(evs.concat([no('zdp:doc:a.md'), no('zdp:lectura')])), 'a.md'), 1);
});
test('el próximo desafío: primero, sin ayuda, lo que hace días se logró con ella', () => {
  const r = con(lectura('a.md', 2, true), lectura('b.md', 0, true), lectura('lib://aaaaaaaaaaaaaaaaaaaaaaaa/2', 1, true, 5));
  assert.equal(Z.desafio(r, T0 + 1 * DIA), null, 'antes de dos días no se insiste');
  const d = Z.desafio(r, T0 + 3 * DIA);
  assert.equal(d.tipo, 'sin_ayuda'); assert.equal(d.enlace, '/pages/archive-template.html#doc=a.md'); assert.match(d.texto, /Título a\.md/);
  const ya = con(lectura('a.md', 2, true), lectura('a.md', 0, true, 3));
  assert.equal(Z.desafio(ya, T0 + 9 * DIA), null, 'si ya lo hizo solo, no se repite');
  assert.equal(Z.enlaceLectura('../secreto.md'), null); assert.equal(Z.enlaceLectura('x"><b>.md'), null);
});
test('si no hay lectura pendiente, propone lo que sigue en matemática o al comparar', () => {
  const ev = (kind, observation, i) => ({ _id: kind + i, kind, observation, context: {}, createdAt: new Date(T0 + i * DIA) });
  const mat = ev('matematica_diagnostico', { intentos: [{ cap: 'numeros', ok: true }, { cap: 'lenguaje', ok: false }] }, 1), comp = ev('parecido_comparacion', { a: 'x', b: 'y', nivel_intuicion: 1 }, 4);
  const d = Z.desafio(H.build([mat, comp]), T0 + 9 * DIA);
  assert.equal(d.habilidad, 'matematica'); assert.doesNotMatch(d.texto, /undefined|null/);
  assert.match(Z.desafio(H.build([comp]), T0 + 9 * DIA).texto, /a simple vista\. Prueba a encontrar en qué se parece el funcionamiento/);
  assert.equal(Z.desafio(H.build([]), T0), null);
});

// ── El tutor, en todos los módulos ──
let pedido = '', respuesta = 'ok', guardado = [], evs = [];
inyectarPaquete('mongoose', require('../../logodemocracy-api/tests/agora/fakeMongoose'));
inyectar('modules/vertexClient.js', { askVertex: async p => { pedido = p; return respuesta; } });
const kernel = () => {
  const rec = cargar('logodemocracy-api/src/services/rf/evidenceRecorder.js');
  rec.load = async () => evs; rec.record = async (o, d) => { guardado.push(d); return d; }; rec.adoptGuestEvidence = async () => 0;
  return cargar('logodemocracy-api/src/services/rf/RFKernel.js');
};
const pedir = (modulo, rf, asset) => { guardado = []; return kernel().process({ sessionId: 's', identitySessionId: 'yo', provider_module: modulo, content: '¿Por qué?', metadata: rf ? { rf } : {},
  externalContext: { source: modulo, asset: asset || { title: 'T', file: 'a.md' }, metadata: { originModule: modulo === 'Academia' ? 'Academia' : 'plataforma', modulo: modulo.toLowerCase() } } }); };

test('Academia: quien ya puede recibe menos, se le dice, y queda anotado sin ayuda', async () => {
  evs = [].concat(lectura('a.md', 1, true), lectura('a.md', 1, true, 1));
  let r = await pedir('Academia', { mode: 'pregunta', episode_id: 'z1' });
  assert.match(pedido, /LO INTENTA POR SU CUENTA/); assert.match(r.rf.aviso, /creo que ya puedes\. Si la necesitas, pídela/);
  assert.equal(guardado[0].help_level, 0);
  r = await pedir('Academia', { mode: 'pista', episode_id: 'z1' });
  assert.match(pedido, /PISTA/); assert.equal(r.rf.aviso, null); assert.equal(guardado[0].help_level, 1);
});
test('Academia: quien necesitó más recibe apoyo desde el comienzo, y no se anota como elección suya', async () => {
  evs = lectura('a.md', 3, true);
  const r = await pedir('Academia', { mode: 'pregunta', episode_id: 'z2' });
  assert.match(pedido, /APOYO GUIADO DESDE EL COMIENZO/); assert.equal(r.rf.help_level, 2); assert.equal(guardado[0].help_level, 2); assert.equal(guardado[0].help_type, null);
});
test('el principio de autonomía llega al tutor en todos los módulos', async () => {
  evs = [{ _id: 'm', kind: 'matematica_diagnostico', observation: { intentos: [{ cap: 'numeros', ok: true }] }, context: {}, createdAt: new Date(T0) }];
  for (const m of ['Academia', 'Principia', 'Clio', 'Agora', 'Sophia', 'Logos']) { await pedir(m); assert.match(pedido, /que la persona te necesite menos/, m); if (m === 'Principia') assert.match(pedido, /Su zona en matemática está en «/); }
});
test('comparar: el chat propone el paso que sigue', () => {
  assert.match(Z.indicacionComparar({ solo: 1, apoyo: 2 }), /la estructura \(nivel 2\): con apoyo ya lo logró/);
  assert.match(Z.indicacionComparar({ solo: 2, apoyo: 2 }), /todavía no lo logra ni con apoyo/);
  assert.match(Z.indicacionComparar({ solo: 3 }), /ponga a prueba/); assert.equal(Z.indicacionComparar(null), '');
});

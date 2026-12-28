// Clío, investigaciones parecidas: solo muestra lo publicado, dice qué hay en común y no confunde temas. Sin red ni base de datos.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { inyectar, inyectarPaquete, cargar } = require('./_dobles');
const { parecidas } = cargar('logodemocracy-api/src/services/clio/parecidas.js');

const pub = (id, inquietud, x) => ({ _id: id, titulo: inquietud, pregunta: inquietud, boletin: null, guia: { inquietud }, autorNombre: 'Ana', ...x });
const P = [
  pub('mapocho', 'La basura que llega al río Mapocho'), pub('biobio', 'Las crecidas del río Biobío'), pub('luz', '¿Por qué suben las tarifas eléctricas?'),
  pub('salud', 'Las listas de espera en salud'), pub('ley', 'Once años en el Congreso', { boletin: '1234-07', guia: null })
];
const de = (inquietud, x) => parecidas({ guia: { inquietud }, boletin: null, ...x }, P);
const ids = r => r.map(x => x.id);

test('encuentra el mismo tema y dice qué palabras comparten', () => {
  const r = de('Me inquieta la contaminación del río Mapocho');
  assert.deepEqual(ids(r), ['mapocho']);
  assert.deepEqual(r[0].comun, ['río', 'mapocho', 'contaminación (basura)']);
});
test('una sola palabra común no basta cuando el tema tiene más', () => {
  assert.deepEqual(ids(de('El río Maipo y la minería')), []);
  assert.deepEqual(ids(de('Los hospitales de mi comuna y la seguridad')), []);
});
test('reconoce sinónimos: la cuenta de la luz y las tarifas eléctricas', () => assert.deepEqual(ids(de('la cuenta de la luz')), ['luz']));
test('la misma ley va primero, aunque no compartan palabras', () => {
  const r = parecidas({ boletin: '1234-07', titulo: 'La basura del río Mapocho', pregunta: '' }, P);
  assert.deepEqual(ids(r), ['ley', 'mapocho']); assert.equal(r[0].misma_ley, true); assert.equal(r[1].misma_ley, false);
});
test('incluye el caso del agua, con su propia página', () => {
  const r = parecidas({ boletin: '7543-12', titulo: '', pregunta: '', tituloProyecto: 'Reforma al Código de Aguas' }, []);
  assert.deepEqual([r.length, r[0].id, r[0].url, r[0].misma_ley], [1, null, '/pages/clio-caso.html', true]);
});
test('sin tema reconocible no inventa parecidos', () => { assert.deepEqual(de('quiero saber qué pasa'), []); assert.deepEqual(parecidas({}, P), []); });

const rutas = {}, router = new Proxy({}, { get: (_, m) => (p, ...h) => { if (typeof p === 'string') rutas[m + ' ' + p] = h; } });
const express = () => ({}); express.Router = () => router; inyectarPaquete('express', express); inyectarPaquete('mongoose', { connection: { readyState: 1 } });
const filtros = []; let campos = '';
const consulta = v => ({ sort() { return this; }, limit() { return this; }, select(s) { campos = s; return this; }, lean: async () => v });
inyectar('logodemocracy-api/src/models/ClioInvestigacion.js', {
  findOne: f => { filtros.push(f); return consulta(f.userId === 'u' ? { boletin: null, guia: { inquietud: 'el río Mapocho' } } : null); }, find: f => { filtros.push(f); return consulta(P); }
});
const auth = () => {};
inyectar('logodemocracy-api/src/models/ClioUsoIA.js', { ClioUsoIA: {}, ClioPedido: {} });
inyectar('logodemocracy-api/src/models/ClioCache.js', {});
inyectar('logodemocracy-api/src/config/mongooseServerless.js', { mongooseServerless: () => {} });
inyectar('logodemocracy-api/src/middlewares/auth.js', { requireAuth: auth });
inyectar('logodemocracy-api/src/middlewares/rateLimit.js', { limitar: () => () => {}, clientIp: () => 'x', num: (v, d) => d });
inyectar('logodemocracy-api/src/services/clio/asistente.js', {});
inyectar('logodemocracy-api/src/services/clio/guia.js', {});
cargar('logodemocracy-api/src/routes/clioRoutes.js');

test('la ruta exige sesión, solo mira lo publicado por otras personas y no entrega datos de más', async () => {
  const h = rutas['get /parecidas/:id']; assert.ok(h.flat().includes(auth));
  const pedir = async u => { const r = { codigo: 200, status(c) { this.codigo = c; return this; }, json(o) { this.cuerpo = o; return this; }, set() {} }; await h[h.length - 1]({ params: { id: '1' }, user: { _id: u } }, r); return r; };
  assert.equal((await pedir('otra')).codigo, 404); assert.equal(filtros.length, 1, 'no consulta lo publicado si la investigación no es suya');
  const r = await pedir('u');
  assert.deepEqual(filtros[2], { estado: 'publicada', userId: { $ne: 'u' }, pais: { $in: ['CL', null] } });   // las guardadas antes de elegir país son de Chile
  assert.ok(!/userId|chat|notas|revision/.test(campos), campos);
  assert.deepEqual(Object.keys(r.cuerpo.parecidas[0]).sort(), ['autorNombre', 'boletin', 'comun', 'id', 'misma_ley', 'publicadaAt', 'titulo', 'url']);
});

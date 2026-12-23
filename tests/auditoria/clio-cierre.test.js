// Clío: cerrar y reabrir una investigación, respaldo de la BCN y borradores de contenido. Sin red ni base de datos.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const { RAIZ, inyectar, inyectarPaquete, cargar } = require('./_dobles');

const rutas = {};
const router = new Proxy({}, { get: (_, m) => (p, ...h) => { if (typeof p === 'string') rutas[m + ' ' + p] = h[h.length - 1]; } });
const express = () => ({}); express.Router = () => router;
inyectarPaquete('express', express);
const filtros = [], bd = { actual: null };
const Inv = { findOneAndUpdate: async (f, c) => { filtros.push(f); const i = bd.actual; const ok = i && i._id === f._id && i.userId === f.userId && (f.estado.$in || [f.estado]).includes(i.estado); return ok ? Object.assign(i, c) : null; } };
const copias = {};
inyectarPaquete('mongoose', { connection: { readyState: 1 } });
inyectar('logodemocracy-api/src/models/ClioInvestigacion.js', Inv);
inyectar('logodemocracy-api/src/models/ClioUsoIA.js', { ClioUsoIA: {}, ClioPedido: {} });
inyectar('logodemocracy-api/src/models/ClioCache.js', { findOne: f => ({ lean: async () => copias[f.clave] || null }), updateOne: async () => ({}) });
inyectar('logodemocracy-api/src/config/mongooseServerless.js', { mongooseServerless: () => {} });
inyectar('logodemocracy-api/src/middlewares/auth.js', { requireAuth: () => {} });
inyectar('logodemocracy-api/src/middlewares/rateLimit.js', { limitar: () => () => {}, clientIp: () => 'x', num: (v, d) => d });
inyectar('logodemocracy-api/src/services/clio/asistente.js', {});
inyectar('logodemocracy-api/src/services/clio/guia.js', {});
cargar('logodemocracy-api/src/routes/clioRoutes.js');

async function llamar(ruta, id, userId) {
  const res = { codigo: 200, status(c) { this.codigo = c; return this; }, json(o) { this.cuerpo = o; return this; }, set() {} };
  await rutas[ruta]({ params: { id }, user: { _id: userId }, query: {}, body: {} }, res); return res;
}
test('cerrar: solo la autora o el autor, y solo si la está editando; se puede reabrir', async () => {
  bd.actual = { _id: '1', userId: 'u', estado: 'borrador', pistas: [], notas: [] };
  assert.equal((await llamar('post /investigaciones/:id/cerrar', '1', 'otra')).codigo, 409);
  assert.equal((await llamar('post /investigaciones/:id/cerrar', '1', 'u')).cuerpo.estado, 'cerrada');
  assert.equal((await llamar('post /investigaciones/:id/cerrar', '1', 'u')).codigo, 409);
  assert.equal((await llamar('post /investigaciones/:id/reabrir', '1', 'u')).cuerpo.estado, 'borrador');
  for (const e of ['en_revision', 'publicada']) { bd.actual.estado = e; assert.equal((await llamar('post /investigaciones/:id/cerrar', '1', 'u')).codigo, 409); assert.equal((await llamar('post /investigaciones/:id/reabrir', '1', 'u')).codigo, 409); }
});
test('BCN caída: usa la última copia guardada y declara su fecha', async () => {
  const bcn = cargar('logodemocracy-api/src/services/clio/bcn.js'), original = global.fetch;
  global.fetch = async () => ({ ok: false, status: 404, headers: { get: () => null }, text: async () => '' });
  try {
    const t = Date.parse('2026-12-01T12:00:00Z');
    copias['bcn3:1-01'] = { valor: { t, v: { tramites: [{ fecha: '2019-01-01' }] } } };
    const v = await bcn.proyectoBCN('1-01');
    assert.deepEqual([v.tramites.length, v.guardado], [1, new Date(t).toISOString()]);
    await assert.rejects(bcn.proyectoBCN('2-02'));
  } finally { global.fetch = original; }
});
test('contenido: cada hecho lleva su enlace, la hipótesis se anuncia y se dice si pasó por revisión', () => {
  const js = fs.readFileSync(path.join(RAIZ, 'assets/js/clio-app.js'), 'utf8');
  const cod = js.slice(js.indexOf('  function recorta(s, n)'), js.indexOf('  function vContenido('));
  const ctx = { fecha: f => f, fechaEs: f => f, location: { origin: 'https://sitio' } }; vm.createContext(ctx); vm.runInContext(cod + ';this.redactar = redactar', ctx);
  const inv = { id: '1', boletin: '1-01', estado: 'borrador', titulo: 'T', pregunta: '¿P?', conclusion: 'C',
    pistas: [{ capa: 'HECHO', titulo: 'Se votó', fecha: '2019-01-01', url: 'https://fuente/1' }],
    notas: [{ capa: 'HECHO', texto: 'Sin respaldo', url: '' }, { capa: 'HIPOTESIS', texto: 'Quizás', contraste: 'Mirar' }] };
  for (const f of ['breve', 'hilo', 'video', 'articulo']) {
    const t = ctx.redactar(inv, f);
    assert.ok(!t.includes('Sin respaldo'), f); assert.ok(t.includes('No ha pasado por revisión'), f);
    if (f !== 'breve') assert.ok(t.includes('https://fuente/1'), f);
    if (t.includes('Quizás')) assert.match(t, /hipótesis/i);
  }
  assert.ok(ctx.redactar({ ...inv, estado: 'publicada' }, 'articulo').includes('revisada y publicada'));
});

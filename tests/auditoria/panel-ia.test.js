// Gasto y proveedores en el panel: suma bien, no muestra claves y el límite nuevo rige de inmediato.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { inyectar, cargar } = require('./_dobles');

let ajuste = null, caida = false, gastado = 0, filas = [];
const cols = {
  ai_ajustes: { findOne: async () => ajuste, updateOne: async (f, c) => { ajuste = Object.assign({}, ajuste, c.$set); } },
  ai_usage: { aggregate: () => ({ toArray: async () => filas }) },
  ai_budget_daily: { findOne: async () => ({ reservedUsd: 0, releases: 0 }), updateOne: async () => ({ modifiedCount: 1 }) }
};
inyectar('modules/database.js', { connect: async () => { if (caida) throw new Error('sin base'); return { collection: n => cols[n] }; }, getDailyAIUsage: async () => ({ date: 'hoy', totalCostUsd: gastado }), saveAIUsage: async () => {} });
process.env.AI_DAILY_LIMIT_USD = '8';
process.env.GROQ_API_KEY = 'gsk-secreta-de-prueba'; delete process.env.GEMINI_API_KEY; delete process.env.MISTRAL_API_KEY; delete process.env.CEREBRAS_API_KEY;
const guard = cargar('modules/aiUsageGuard.js'), P = cargar('modules/panelIA.js');
const pedir = (fn, body) => new Promise((ok, no) => {
  const res = { codigo: 200, set() {}, status(c) { this.codigo = c; return this; }, json(b) { ok({ codigo: this.codigo, cuerpo: b }); } };
  fn({ body: body || {}, user: { name: 'Ana' } }, res, no);
});

test('suma por día, módulo y proveedor, sin mostrar claves', async () => {
  const hoy = new Date(), dia = hoy.toISOString().slice(0, 10), ayer = new Date(+hoy - 864e5).toISOString().slice(0, 10);
  const f = (d, modulo, etapa, proveedor, modelo, usd, fallas = 0) => ({ _id: { dia: d, modulo, etapa, proveedor, modelo }, usd, llamadas: 2, fallas, ultima: hoy });
  filas = [f(dia, 'LogoDemocracy', 'semantic_review', undefined, 'gemini-x', 0.5), f(dia, 'LogoDemocracy', 'synthesis', undefined, 'gemini-x', 0.25, 1), f(dia, 'clio', 'clio_guia', 'groq', 'gpt', 0), f(ayer, 'LogoDemocracy', 'reyfilosofo_chat', undefined, 'gemini-x', 1)];
  const r = (await pedir(P.ver)).cuerpo;
  assert.equal(r.hoyUsd, 0.75); assert.equal(r.limiteUsd, 8); assert.equal(r.dias.length, 7);
  assert.deepEqual(r.dias.slice(-2).map(x => x.usd), [1, 0.75]);
  assert.deepEqual(r.modulos.map(m => m.id), ['sophia', 'logos', 'clio']);
  const g = r.proveedores.find(p => p.id === 'gemini'), q = r.proveedores.find(p => p.id === 'groq');
  assert.deepEqual([g.configurado, g.llamadas, g.fallas, q.configurado, q.llamadas], [false, 6, 1, true, 2]);
  assert.ok(!JSON.stringify(r).includes('secreta'));
});

test('el límite del panel rige al instante y rechaza valores inválidos', async () => {
  gastado = 3;
  assert.equal((await guard.canUseAI()).allowed, true);
  assert.equal((await pedir(P.cambiarLimite, { limiteUsd: 2.5 })).cuerpo.limiteUsd, 2.5);
  assert.equal(ajuste.por, 'Ana');
  assert.equal((await guard.canUseAI()).allowed, false);
  await assert.rejects(guard.reserveAIBudget({ stage: 'x', estimateUsd: 0.01 }), e => e.code === 'AI_DAILY_LIMIT_REACHED' && e.limitUsd === 2.5);
  for (const malo of [-1, 51, '9', NaN, null, undefined, { $gt: 0 }]) assert.equal((await pedir(P.cambiarLimite, { limiteUsd: malo })).codigo, 400);
  assert.equal(ajuste.usd, 2.5);
});

test('sin base de datos vale el límite de siempre', async () => {
  caida = true; delete require.cache[require.resolve('../../modules/aiUsageGuard.js')];
  assert.equal(await cargar('modules/aiUsageGuard.js').limiteDiario(), 8);
  caida = false;
});

// Segunda lectura de Sophia: otra familia de modelo, mismas señales y sin tocar el conteo.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { inyectar, cargar, silenciar } = require('./_dobles');
const col = { async updateOne() { return { matchedCount: 1, modifiedCount: 1 }; }, async findOne() { return { reservedUsd: 0, releases: 0 }; } };
const gastos = [];
inyectar('modules/database.js', { async connect() { return { collection: () => col }; }, async saveAIUsage(d) { gastos.push(d); }, async getDailyAIUsage() { return { totalCostUsd: 0, calls: 0, totalTokens: 0 }; } });
inyectar('modules/vertexClient.js', { askVertex: async () => { throw new Error('no se usa'); } });
['CEREBRAS_API_KEY', 'MISTRAL_API_KEY', 'GEMINI_API_KEY', 'CLOUDFLARE_API_TOKEN', 'PARECIDO_GROQ_MODEL'].forEach(k => delete process.env[k]);
process.env.GROQ_API_KEY = 'x';
const A = cargar('modules/auditorSophia.js');
const TEXTO = 'Propongo cerrar el consultorio. Es evidente que el alcalde es corrupto y todos los vecinos siempre están de acuerdo. Por lo tanto, nadie debe creerle.';
const { total, lista } = A._senalesDe(TEXTO);

async function conGroq(ids, responder, fn) {
  const original = global.fetch, pedidos = [], restaurar = silenciar();
  global.fetch = async (url, o) => {
    if (/\/models$/.test(url)) return { status: 200, json: async () => ({ data: ids.map(id => ({ id })) }) };
    const c = JSON.parse(o.body); pedidos.push(c);
    return { status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(responder(c)) } }], usage: { prompt_tokens: 10, completion_tokens: 10, total_tokens: 20 } }) };
  };
  try { return { r: await fn(), pedidos }; } finally { global.fetch = original; restaurar(); }
}
const todas = () => ({ senales: lista.map((e, i) => ({ n: i + 1, categoria: 'uso_legitimo', razon: 'Se apoya en el fragmento.' })) });

test('las señales salen del motor y el auditor no recibe la primera lectura', () => {
  assert.ok(lista.length > 0 && total >= lista.length);
  const p = A._instrucciones(lista);
  assert.ok(p.includes(lista[0].indicador_activado));
  assert.ok(!/revision_semantica|primera lectura/i.test(p));
});
test('no usa la familia del modelo que ya revisó', async () => {
  const { r, pedidos } = await conGroq(['openai/gpt-oss-120b', 'openai/gpt-oss-safeguard-20b', 'meta-llama/llama-prompt-guard-2-86m', 'qwen/qwen3.8-27b'], todas, () => A.auditar(TEXTO, ['openai/gpt-oss-120b']));
  assert.equal(pedidos.length, 1);
  assert.equal(pedidos[0].model, 'qwen/qwen3.8-27b');
  assert.equal(r.modelo, 'qwen/qwen3.8-27b');
  assert.equal(r.senales.length, lista.length);
  assert.ok(r.senales.every(s => s.falso_positivo === true && s.id_senal));
  assert.equal(gastos.at(-1).etapa || gastos.at(-1).stage, 'semantic_review_auditor');
});
test('si no hay otra familia, lo dice y no gasta', async () => {
  const { r, pedidos } = await conGroq([], todas, () => A.auditar(TEXTO, ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b']).catch(e => e));
  assert.equal(r.status, 503); assert.match(r.message, /otro modelo/); assert.equal(pedidos.length, 0);
});
test('descarta lo inventado o mal formado en vez de contarlo como acuerdo', () => {
  const r = A._comprobar({ senales: [{ n: 1, categoria: 'constructor', razon: 'x' }, { n: 99, categoria: 'ambiguo', razon: 'x' }, { n: 1, categoria: 'uso_cita', razon: '' }] }, lista);
  assert.ok(r.every(s => s.categoria === null)); assert.equal(r.length, lista.length);
});
test('un texto sin señales no gasta, y uno muy largo no se acepta', async () => {
  const { r, pedidos } = await conGroq(['openai/gpt-oss-120b'], todas, () => A.auditar('La biblioteca abre a las nueve.', []));
  assert.deepEqual([r.total, pedidos.length], [0, 0]);
  assert.equal(A.valida({ body: { text: 'a'.repeat(5001) } }), false);
  assert.equal(A.valida({ body: { text: 'hola' } }), true);
});

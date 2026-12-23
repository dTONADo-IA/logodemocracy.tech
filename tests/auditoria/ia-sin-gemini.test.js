// La plataforma puede funcionar sin Gemini (sin clave o con IA_SIN_GEMINI=1): ninguna solicitud llega a Google.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { inyectar, inyectarPaquete, cargar, silenciar } = require('./_dobles');
let n = 0;
const col = { async updateOne() { return { matchedCount: 1, modifiedCount: 1 }; }, async findOne() { return { reservedUsd: 0, releases: 0 }; }, async findOneAndUpdate() { return { n: ++n }; } };
inyectar('modules/database.js', { async connect() { return { collection: () => col }; }, async saveAIUsage() {}, async getDailyAIUsage() { return { totalCostUsd: 0, calls: 0, totalTokens: 0 }; } });
inyectarPaquete('@google/genai', { GoogleGenAI: class { constructor() { throw new Error('no se debe crear el cliente de Gemini'); } } });
Object.assign(process.env, { GEMINI_API_KEY: 'x', IA_SIN_GEMINI: '1', GROQ_API_KEY: 'x', TAVILY_API_KEY: 'x' });
['CEREBRAS_API_KEY', 'MISTRAL_API_KEY', 'SOPHIA_TAVILY_DIA'].forEach(k => delete process.env[k]);
const { askVertex, askVertexWithSearch } = cargar('modules/vertexClient.js');
async function conRed(fn, hallazgos = [{ url: 'https://ejemplo.cl/a', title: 'A', content: 'dato' }]) {
  const original = global.fetch, pedidos = []; const restaurar = silenciar();
  global.fetch = async (url, o) => {
    pedidos.push({ url: String(url), cuerpo: o && o.body });
    if (/tavily/.test(url)) return { ok: true, status: 200, json: async () => ({ results: hallazgos }) };
    if (/models$/.test(url)) return { status: 200, json: async () => ({ data: [{ id: 'openai/gpt-oss-120b' }] }) };
    return { status: 200, json: async () => ({ choices: [{ message: { content: '{"estado":"verificado"}' } }], usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } }) };
  };
  try { return { r: await fn().catch(e => e), pedidos }; } finally { global.fetch = original; restaurar(); }
}
test('sin Gemini responde el respaldo y nada llega a Google', async () => {
  const { r, pedidos } = await conRed(() => askVertex('hola', undefined, 20000));
  assert.equal(r, '{"estado":"verificado"}');
  assert.ok(pedidos.every(p => /api\.groq\.com/.test(p.url)));
});
test('la verificación de hechos queda apagada mientras no se le asigne un tope de búsquedas', async () => {
  const { r, pedidos } = await conRed(() => askVertexWithSearch('p', undefined, 20000, 'factual_verification', 'c'));
  assert.equal(r.motivo, 'busqueda'); assert.equal(pedidos.length, 0);
});
test('con tope, busca solo la afirmación, y las fuentes son las del buscador', async () => {
  process.env.SOPHIA_TAVILY_DIA = '1'; n = 0;
  const una = await conRed(() => askVertexWithSearch('instrucciones largas', undefined, 20000, 'factual_verification', 'la afirmación'));
  assert.deepEqual(una.r.sources, [{ uri: 'https://ejemplo.cl/a', title: 'A' }]);
  assert.equal(JSON.parse(una.pedidos[0].cuerpo).query, 'la afirmación');
  const dos = await conRed(() => askVertexWithSearch('p', undefined, 20000, 'factual_verification', 'c'));
  assert.equal(dos.r.motivo, 'busqueda');
});
test('sin resultados no se consulta a la IA: la evidencia es insuficiente', async () => {
  n = 0; const { r, pedidos } = await conRed(() => askVertexWithSearch('p', undefined, 20000, 'factual_verification', 'c'), []);
  assert.match(r.text, /evidencia_insuficiente/); assert.equal(pedidos.length, 1);
});

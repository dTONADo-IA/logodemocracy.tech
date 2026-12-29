// La IA real mostró (22-12-2026) que Sophia y Logos fallaban en producción: se rendían ante
// la primera falla y la suma de etapas pasaba los 60 segundos de Vercel.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { inyectar, inyectarPaquete, cargar, silenciar } = require('./_dobles');

const col = { async updateOne() { return { matchedCount: 1, modifiedCount: 1 }; }, async findOne() { return { reservedUsd: 0, releases: 0 }; } };
inyectar('modules/database.js', {
  async connect() { return { collection: () => col }; },
  async saveAIUsage() {}, async getDailyAIUsage() { return { totalCostUsd: 0, calls: 0, totalTokens: 0 }; }
});
let pedidos = [], responder;
inyectarPaquete('@google/genai', { GoogleGenAI: class { constructor() { this.models = { generateContent: async p => { pedidos.push(p); return responder(p); } }; } } });
process.env.GEMINI_API_KEY = 'prueba';
['GROQ_API_KEY', 'CEREBRAS_API_KEY', 'MISTRAL_API_KEY'].forEach(k => delete process.env[k]);
const { askVertex, motivoFalla } = cargar('modules/vertexClient.js');
const { conModelos } = require('../../modules/modelosIA');
const bien = { candidates: [{}], text: '{}', usageMetadata: {} };
const falla = (status, message = 'x') => Object.assign(new Error(message), { status });
async function pedir(fn, ms = 30000) {
  pedidos = []; responder = fn; const r = silenciar();
  try { return await askVertex('hola', 'gemini-3.6-flash', ms, { temperature: 0.2 }, 'prueba').catch(e => e); } finally { r(); }
}

for (const [codigo, nombre] of [[429, 'cuota agotada'], [404, 'modelo retirado'], [503, 'saturación']]) {
  test(`${nombre}: prueba con el siguiente modelo`, async () => {
    const r = await pedir(p => { if (p.model === 'gemini-3.6-flash') throw falla(codigo); return bien; });
    assert.strictEqual(r, '{}');
    assert.strictEqual(pedidos.length, 2);
    assert.notStrictEqual(pedidos[1].model, pedidos[0].model);
  });
}
test('una clave rechazada no se reintenta, y la falla dice su motivo', async () => {
  const e = await pedir(() => { throw falla(403); });
  assert.strictEqual(pedidos.length, 1);
  assert.strictEqual(e.motivo, 'clave');
});
test('pide razonamiento bajo y conserva la configuración de la etapa', async () => {
  await pedir(() => bien);
  assert.strictEqual(pedidos[0].config.thinkingConfig.thinkingLevel, 'LOW');
  assert.strictEqual(pedidos[0].config.temperature, 0.2);
});
test('no empieza un intento que ya no alcanza a responder', async () => {
  const e = await pedir(() => { throw falla(503); }, 4900);
  assert.strictEqual(pedidos.length, 1);
  assert.strictEqual(e.motivo, 'saturada');
});
test('reconoce el motivo aunque venga solo en el texto del error', () => {
  assert.strictEqual(motivoFalla(new Error('{"error":{"code":429,"status":"RESOURCE_EXHAUSTED"}}')), 'cuota');
  assert.strictEqual(motivoFalla({ code: 'AI_TIMEOUT' }), 'tiempo');
});
test('Sophia revisa varias señales a la vez, en orden, y declara las que no alcanzan', async () => {
  const { procesarPenalizaciones } = cargar('modules/semanticReview.js');
  let activas = 0, maximo = 0;
  responder = async () => { maximo = Math.max(maximo, ++activas); await new Promise(r => setTimeout(r, 15)); activas--;
    return { ...bien, text: JSON.stringify({ senales: Array.from({ length: 12 }, (_, i) => ({ n: i + 1, categoria: 'infraccion_confirmada', confianza: 0.9, explicacion: 'ok' })) }) }; };
  const senales = Array.from({ length: 30 }, (_, i) => ({ id_senal: 's' + i, criterio: '1.4', fragmento: 'x' }));
  const r = silenciar();
  const a = await procesarPenalizaciones(senales, 'texto'), b = await procesarPenalizaciones(senales, 'texto', Date.now());
  r();
  assert.deepStrictEqual(a.map(x => x.id_senal), senales.map(x => x.id_senal));
  assert.ok(maximo > 1 && maximo <= 2);
  assert.ok(a.every(x => !x.revision_semantica.error_tecnico));
  assert.ok(b.every(x => x.revision_semantica.error_tecnico && x.revision_semantica.motivo === 'tiempo'));
});

test('si Gemini falla atiende Groq, las etapas siguientes parten por Groq y el informe dice qué modelo respondió', async () => {
  process.env.GROQ_API_KEY = 'prueba';
  const original = global.fetch; let aGroq = 0;
  global.fetch = async url => {
    assert.ok(String(url).startsWith('https://api.groq.com/'));
    if (String(url).endsWith('/models')) return { status: 200, json: async () => ({ data: [{ id: 'openai/gpt-oss-120b' }] }) };
    aGroq++;
    return { status: 200, json: async () => ({ choices: [{ message: { content: '{"de":"groq"}' } }], usage: { prompt_tokens: 5, completion_tokens: 5, total_tokens: 10 } }) };
  };
  try {
    // Cliente nuevo: en el anterior, Gemini ya descansa por las fallas de las otras pruebas.
    delete require.cache[require.resolve('../../modules/vertexClient.js')];
    const { askVertex } = cargar('modules/vertexClient.js');
    pedidos = []; responder = () => { throw falla(429); };
    const callar = silenciar();
    const primera = await askVertex('hola', undefined, 30000, null, 'prueba').finally(callar);
    assert.strictEqual(primera, '{"de":"groq"}');
    assert.strictEqual(pedidos.length, 1);
    pedidos = [];
    const r = silenciar();
    const informe = await conModelos(async () => { await askVertex('hola', undefined, 30000, null, 'prueba'); return { metadata: {} }; });
    r();
    assert.strictEqual(pedidos.length, 0, 'Gemini descansa');
    assert.deepStrictEqual(informe.metadata.modelos_ia, ['openai/gpt-oss-120b']);
    assert.strictEqual(aGroq, 2);
  } finally { global.fetch = original; delete process.env.GROQ_API_KEY; }
});

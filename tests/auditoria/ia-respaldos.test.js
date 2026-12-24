// Cerebras, Mistral y Cloudflare solo atienden si tienen clave, y ninguno alarga el tiempo total de una llamada.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { inyectar, cargar, silenciar } = require('./_dobles');
const col = { async updateOne() { return { matchedCount: 1, modifiedCount: 1 }; }, async findOne() { return { reservedUsd: 0, releases: 0 }; } };
const guardados = [];
inyectar('modules/database.js', { async connect() { return { collection: () => col }; }, async saveAIUsage(d) { guardados.push(d); }, async getDailyAIUsage() { return { totalCostUsd: 0, calls: 0, totalTokens: 0 }; } });
['GROQ_API_KEY', 'CEREBRAS_API_KEY', 'MISTRAL_API_KEY', 'GEMINI_API_KEY', 'CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_MODEL'].forEach(k => delete process.env[k]);
const P = cargar('logodemocracy-api/src/services/parecido/proveedores.js');

test('los respaldos son los que tienen clave, en orden', () => {
  assert.deepEqual(P.respaldos(), []);
  process.env.GROQ_API_KEY = 'x'; process.env.MISTRAL_API_KEY = 'x'; process.env.GEMINI_API_KEY = 'x';
  assert.deepEqual(P.respaldos(), ['groq', 'mistral']);
});
test('si Groq agota su cuota atiende Mistral, y su gasto se registra con costo', async () => {
  const original = global.fetch, urls = []; const restaurar = silenciar();
  global.fetch = async url => {
    urls.push(String(url));
    if (/groq/.test(url)) return { status: /models/.test(url) ? 200 : 429, json: async () => ({ data: [{ id: 'openai/gpt-oss-120b' }] }) };
    if (/models/.test(url)) return { status: 200, json: async () => ({ data: [{ id: 'mistral-small-latest' }] }) };
    return { status: 200, json: async () => ({ choices: [{ message: { content: 'hola' } }], usage: { prompt_tokens: 100, completion_tokens: 100, total_tokens: 200 } }) };
  };
  try {
    const r = await P.pedirTexto([{ role: 'user', content: 'x' }], { solo: P.respaldos(), idioma: false, max_tokens: 50, esperaMs: 9000 });
    assert.deepEqual([r.texto, r.proveedor, r.modelo], ['hola', 'mistral', 'mistral-small-latest']);
    assert.ok(!urls.some(u => /googleapis/.test(u)));
    assert.ok(guardados.at(-1).estimatedCostUsd > 0);
  } finally { global.fetch = original; restaurar(); }
});

test('Cloudflare necesita el token y un número de cuenta con su formato', () => {
  process.env.CLOUDFLARE_API_TOKEN = 'token-secreto';
  assert.ok(!P.respaldos().includes('cloudflare'));
  process.env.CLOUDFLARE_ACCOUNT_ID = '../otra-ruta';
  assert.ok(!P.respaldos().includes('cloudflare'));
  process.env.CLOUDFLARE_ACCOUNT_ID = 'a'.repeat(32);
  assert.deepEqual(P.respaldos(), ['groq', 'mistral', 'cloudflare']);
});
test('Cloudflare atiende con su modelo fijo, sin pedir el listado, y entrega el JSON', async () => {
  const original = global.fetch, pedidos = [];
  global.fetch = async (url, o) => {
    pedidos.push({ url: String(url), cuerpo: JSON.parse(o.body), auth: o.headers.Authorization });
    return { status: 200, json: async () => ({ choices: [{ message: { content: 'Aquí va: {"ok":true}' } }], usage: { prompt_tokens: 100, completion_tokens: 100, total_tokens: 200 } }) };
  };
  try {
    const r = await P.pedirJSON([{ role: 'user', content: 'x' }], { solo: ['cloudflare'], idioma: false, max_tokens: 50 });
    assert.deepEqual([r.datos, r.proveedor], [{ ok: true }, 'cloudflare']);
    assert.equal(pedidos.length, 1);
    assert.equal(pedidos[0].url, 'https://api.cloudflare.com/client/v4/accounts/' + 'a'.repeat(32) + '/ai/v1/chat/completions');
    assert.equal(pedidos[0].cuerpo.model, '@cf/openai/gpt-oss-120b');
    assert.equal(pedidos[0].cuerpo.response_format, undefined);
    assert.equal(pedidos[0].auth, 'Bearer token-secreto');
    assert.ok(guardados.at(-1).estimatedCostUsd > 0);
    assert.ok(!JSON.stringify(guardados).includes('token-secreto'));
  } finally { global.fetch = original; }
});

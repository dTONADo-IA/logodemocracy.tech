// Clave personal de Groq: cifrada, solo al agotar el cupo, y sin usar las claves de la plataforma.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { inyectar, inyectarPaquete, cargar, silenciar } = require('./_dobles');
const CLAVE = 'gsk_' + 'a1B2'.repeat(8);
const guardados = [], usuarios = { ana: {}, beto: {} };
const col = { async createIndex() {}, async findOneAndUpdate(f) { cuentas[f._id] = (cuentas[f._id] || 0) + 1; return { n: cuentas[f._id] }; } }, cuentas = {};
inyectar('modules/database.js', { async connect() { return { collection: () => col }; }, async saveAIUsage(d) { guardados.push(d); }, async getDailyAIUsage() { return { totalCostUsd: 0, calls: 0, totalTokens: 0 }; } });
inyectarPaquete('mongoose', { connection: { db: { collection: () => col } } });
inyectarPaquete('jsonwebtoken', { verify: t => ({ id: t }) });
inyectarPaquete('@google/genai', { GoogleGenAI: class { constructor() { throw new Error('no debe usarse Gemini'); } } });
inyectar('logodemocracy-api/src/models/User.js', {
  findById: id => ({ select(c) { return /^-passwordHash/.test(c) ? Promise.resolve({ _id: id }) : { lean: () => ({ maxTimeMS: async () => usuarios[id] }) }; } }),
  findByIdAndUpdate: async (id, u) => { if (u.$set) Object.assign(usuarios[id], u.$set); else delete usuarios[id].personalGroqKey; return usuarios[id]; }
});
inyectar('logodemocracy-api/src/config/mongooseServerless.js', { connectMongoServerless: async () => {} });
Object.assign(process.env, { SOPHIA_IA_DIA_CUENTA: '1', GEMINI_API_KEY: 'plataforma', GROQ_API_KEY: 'plataforma', USER_KEYS_SECRET: 'ab'.repeat(32) });
const servicio = cargar('logodemocracy-api/src/services/userGroqKey.js');
const { cupoIA, MENSAJE_CLAVE, MENSAJE_CUENTA } = cargar('logodemocracy-api/src/middlewares/cupoIA.js');
const { askVertex, askVertexWithSearch } = cargar('modules/vertexClient.js');
async function conRed(fn, estadoModelos = 200) {
  const original = global.fetch, claves = new Set(); const restaurar = silenciar();
  global.fetch = async (url, o) => {
    assert.match(String(url), /^https:\/\/api\.groq\.com\//); claves.add(o.headers.Authorization);
    if (/models$/.test(url)) return { ok: estadoModelos === 200, status: estadoModelos, json: async () => ({ data: [{ id: 'openai/gpt-oss-120b' }] }) };
    return { status: 200, json: async () => ({ choices: [{ message: { content: 'ok' } }], usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } }) };
  };
  try { return { r: await fn().catch(e => e), claves: [...claves] }; } finally { global.fetch = original; restaurar(); }
}
const mw = cupoIA('sophia', () => true);
const pedir = (token, ruta) => new Promise(ok => {
  const req = { headers: { authorization: 'Bearer ' + token }, body: {} };
  const res = { setHeader() {}, status(c) { this.codigo = c; return this; }, json(b) { ok({ codigo: this.codigo, cuerpo: b }); } };
  mw(req, res, async () => ok({ codigo: 200, dato: await ruta() }));
});

test('se guarda cifrada y nunca se devuelve completa', async () => {
  const { r } = await conRed(() => servicio.saveForUser('ana', CLAVE));
  assert.deepEqual(r, { saved: true, lastFour: CLAVE.slice(-4) });
  assert.ok(!JSON.stringify(usuarios.ana).includes(CLAVE));
  assert.equal(await servicio.getForUser('ana'), CLAVE);
  assert.ok(!JSON.stringify(await servicio.statusForUser('ana')).includes(CLAVE));
});
test('una clave mal escrita no sale del servidor, y una rechazada no se guarda', async () => {
  const mala = await conRed(() => servicio.saveForUser('beto', 'hola'));
  assert.equal(mala.r.code, 'GROQ_KEY_INVALID'); assert.equal(mala.claves.length, 0);
  assert.equal((await conRed(() => servicio.saveForUser('beto', CLAVE), 401)).r.code, 'GROQ_KEY_INVALID');
  assert.equal(await servicio.getForUser('beto'), null);
});
test('con el cupo agotado sigue solo con su clave, sin costo para la plataforma', async () => {
  await pedir('ana', async () => 'plataforma'); guardados.length = 0;
  const { r, claves } = await conRed(() => pedir('ana', () => askVertex('hola', undefined, 20000)));
  assert.deepEqual(r, { codigo: 200, dato: 'ok' });
  assert.deepEqual(claves, ['Bearer ' + CLAVE]);
  assert.deepEqual(guardados.map(g => [g.provider, g.estimatedCostUsd]), [['groq_personal', 0]]);
  const b = await conRed(() => pedir('ana', () => askVertexWithSearch('p').catch(e => e.motivo)));
  assert.equal(b.r.dato, 'busqueda'); assert.equal(b.claves.length, 0);
});
test('sin clave guardada, o con la función apagada, se responde el aviso de siempre', async () => {
  await pedir('beto', async () => 1);
  assert.equal((await pedir('beto')).cuerpo.error, MENSAJE_CLAVE);
  const secreto = process.env.USER_KEYS_SECRET; delete process.env.USER_KEYS_SECRET;
  assert.equal((await pedir('ana')).cuerpo.error, MENSAJE_CUENTA);
  process.env.USER_KEYS_SECRET = secreto;
});
test('al borrarla deja de usarse', async () => {
  await servicio.deleteForUser('ana');
  assert.equal(await servicio.getForUser('ana'), null);
});

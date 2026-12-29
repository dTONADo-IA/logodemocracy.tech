// Clave personal de Groq: cifrada, se usa siempre, y si no puede sigue el crédito común sin dejar a nadie peor.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { inyectar, inyectarPaquete, cargar, silenciar } = require('./_dobles');
const CLAVE = 'gsk_' + 'a1B2'.repeat(8);
const guardados = [], usuarios = { ana: {}, beto: {} };
const col = { async createIndex() {}, async updateOne(f, u) { const d = usos[f._id] = usos[f._id] || { h: {} }; Object.assign(d, u.$set); for (const [k, v] of Object.entries(u.$inc || {})) d.h[k.slice(2)] = (d.h[k.slice(2)] || 0) + v; }, async findOne(f) { return usos[f._id] || null; }, async findOneAndUpdate(f) { cuentas[f._id] = (cuentas[f._id] || 0) + 1; return { n: cuentas[f._id] }; } }, cuentas = {}, usos = {};
inyectar('modules/database.js', { async connect() { return { collection: () => col }; }, async saveAIUsage(d) { guardados.push(d); }, async getDailyAIUsage() { return { totalCostUsd: 0, calls: 0, totalTokens: 0 }; } });
inyectarPaquete('mongoose', { connection: { db: { collection: () => col } } });
inyectarPaquete('jsonwebtoken', { verify: t => ({ id: t }) });
inyectarPaquete('@google/genai', { GoogleGenAI: class { constructor() { throw new Error('no debe usarse Gemini'); } } });
inyectar('logodemocracy-api/src/models/User.js', {
  findById: id => ({ select(c) { return /^-passwordHash/.test(c) ? Promise.resolve({ _id: id }) : { lean: () => ({ maxTimeMS: async () => usuarios[id] }) }; } }),
  findByIdAndUpdate: async (id, u) => { if (u.$set) Object.assign(usuarios[id], u.$set); else delete usuarios[id].personalGroqKey; return usuarios[id]; }
});
inyectar('logodemocracy-api/src/config/mongooseServerless.js', { connectMongoServerless: async () => {} });
delete process.env.USER_KEYS_SECRET; delete process.env.TAVILY_API_KEY;
Object.assign(process.env, { JWT_SECRET: 'sesion', IA_SIN_GEMINI: '1', SOPHIA_IA_DIA_CUENTA: '1', GEMINI_API_KEY: 'plataforma', GROQ_API_KEY: 'plataforma' });
const servicio = cargar('logodemocracy-api/src/services/userGroqKey.js');
const { cupoIA, MENSAJE_CLAVE, MENSAJE_CUENTA } = cargar('logodemocracy-api/src/middlewares/cupoIA.js');
const { askVertex, askVertexWithSearch } = cargar('modules/vertexClient.js');
const propia = cargar('modules/clavePropia.js');
let dice = 'ok';
const ok = { choices: [{ message: { get content() { return dice; } } }], usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } };
// estadoPropia: con qué responde Groq a la clave de la persona.
async function conRed(fn, estadoModelos = 200, estadoPropia = 200) {
  const original = global.fetch, claves = []; const restaurar = silenciar();
  global.fetch = async (url, o) => {
    if (/tavily/.test(url)) { claves.push('tavily'); return { ok: true, status: 200, json: async () => ({ results: [{ url: 'https://a.cl', title: 'A', content: 'x' }] }) }; }
    assert.match(String(url), /^https:\/\/api\.groq\.com\//);
    if (/models$/.test(url)) return { ok: estadoModelos === 200, status: estadoModelos, json: async () => ({ data: [{ id: 'openai/gpt-oss-120b' }] }) };
    const suya = o.headers.Authorization === 'Bearer ' + CLAVE; claves.push(suya ? 'suya' : 'plataforma'); const status = suya ? estadoPropia : 200;
    return { status, ok: status === 200, headers: new Headers(suya ? { 'x-ratelimit-limit-requests': '100', 'x-ratelimit-remaining-requests': '70', 'x-ratelimit-reset-requests': '7h12m0s' } : {}), json: async () => (status === 200 ? ok : {}) };
  };
  try { return { r: await fn().catch(e => e), claves }; } finally { global.fetch = original; restaurar(); }
}
const mw = cupoIA('sophia', () => true);
const pedir = (token, ruta) => new Promise(listo => {
  const cab = {}, req = { path: '/api/sophia/evaluate', headers: token ? { authorization: 'Bearer ' + token } : {}, body: {}, socket: {} };
  const res = { statusCode: 200, setHeader(k, v) { cab[k] = v; }, status(c) { this.statusCode = c; return this; }, json(b) { listo({ codigo: this.statusCode, cuerpo: b, ia: cab['X-LD-IA'] }); } };
  propia.middleware(req, res, () => mw(req, res, async () => { try { res.json({ dato: await ruta() }); } catch (e) { res.status(e.status || 500).json({ error: e.message, code: e.code }); } }));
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
  assert.match((await conRed(() => servicio.saveForUser('beto', 'xai-' + 'a'.repeat(30)))).r.message, /Grok, con k/);
  assert.equal((await conRed(() => servicio.saveForUser('beto', CLAVE), 401)).r.code, 'GROQ_KEY_INVALID');
  assert.equal(await servicio.getForUser('beto'), null);
});
test('con clave guardada se usa siempre, desde la primera vez, sin descontar del cupo ni costar a la plataforma', async () => {
  guardados.length = 0;
  for (let i = 0; i < 3; i++) {
    const { r, claves } = await conRed(() => pedir('ana', () => askVertex('hola', undefined, 20000)));
    assert.deepEqual([r.codigo, r.cuerpo, r.ia], [200, { dato: 'ok' }, 'propia']); assert.deepEqual(claves, ['suya']);
  }
  assert.deepEqual([...new Set(guardados.map(g => g.provider + g.estimatedCostUsd))], ['groq_personal0']);
  assert.equal(Object.keys(cuentas).filter(k => /sophia_ia_cuenta/.test(k)).length, 0, 'el tope de Sophia aquí es 1 y no se tocó');
});
test('si su cuenta de Groq llega al límite, la misma solicitud sigue con el crédito común y ahí sí descuenta', async () => {
  let x = await conRed(() => pedir('ana', async () => [await askVertex('uno', undefined, 20000), await askVertex('dos', undefined, 20000)]), 200, 429);
  assert.deepEqual([x.r.codigo, x.r.ia], [200, 'comun;falla=limite']); assert.deepEqual(x.claves, ['suya', 'plataforma', 'plataforma'], 'no insiste con la clave agotada');
  x = await conRed(() => pedir('ana', () => askVertex('tres', undefined, 20000)), 200, 429);
  assert.deepEqual([x.r.codigo, x.r.cuerpo.code, x.claves], [429, 'AI_PERSON_LIMIT_REACHED', ['suya']], 'una clave agotada no da uso ilimitado de la plataforma');
  x = await conRed(() => pedir('ana', () => askVertex('cuatro', undefined, 20000)), 200, 401); assert.equal(x.r.cuerpo.clave.falla, 'clave');
});
test('Sophia verifica hechos igual: Tavily busca y la cuenta de la persona lee', async () => {
  process.env.TAVILY_API_KEY = 't'; dice = '{"estado":"verificado","fuentes":[1]}';
  const { r, claves } = await conRed(() => pedir('ana', () => askVertexWithSearch('p', undefined, 20000)));
  delete process.env.TAVILY_API_KEY; dice = 'ok'; assert.match(r.cuerpo.dato.text, /verificado/); assert.equal(r.cuerpo.dato.sources.length, 1); assert.deepEqual(claves, ['tavily', 'suya']);
});
test('el límite dice qué pasó y si se puede seguir con una clave', async () => {
  await pedir('beto', async () => 1);
  let r = await pedir('beto', async () => 1); assert.equal(r.cuerpo.error, MENSAJE_CLAVE); assert.deepEqual(r.cuerpo.clave, { caso: 'persona', puedeUsar: true, requiereSesion: false, falla: undefined });
  const j = process.env.JWT_SECRET; delete process.env.JWT_SECRET; r = await pedir('beto', async () => 1); process.env.JWT_SECRET = j;
  assert.equal(r.cuerpo.error, MENSAJE_CUENTA); assert.equal(r.cuerpo.clave.puedeUsar, false);
  const caso = (path, status, cuerpo) => new Promise(listo => { const res = { statusCode: status, setHeader() {}, json: listo }; propia.middleware({ path }, res, () => res.json(cuerpo)); });
  assert.equal((await caso('/api/clio/x', 502, { motivo: 'cuota' })).clave.caso, 'llena'); assert.equal((await caso('/api/x', 429, { code: 'AI_DAILY_LIMIT_REACHED' })).clave.caso, 'plataforma');
  assert.equal((await caso('/api/agora/x', 429, { code: 'AI_DAILY_LIMIT_REACHED' })).clave.puedeUsar, false, 'Ágora no usa claves personales');
  assert.equal((await caso('/api/clio/lobby', 429, { error: 'Demasiadas búsquedas seguidas', limite: true })).clave, undefined, 'otros límites no son de IA');
});
test('agregar después una llave de cifrado propia no pierde las claves guardadas', async () => {
  process.env.USER_KEYS_SECRET = 'ab'.repeat(32); assert.equal(await servicio.getForUser('ana'), CLAVE); delete process.env.USER_KEYS_SECRET;
});
test('solo se llama más simple a un modelo que lo es', () => {
  assert.deepEqual(['openai/gpt-oss-120b', 'gemini-3.6-flash', 'mistral-large-latest'].filter(propia.esSimple), []);
  assert.deepEqual(['openai/gpt-oss-20b', 'gemini-3.5-flash-lite', 'mistral-small-latest', 'llama-3.1-8b-instant'].filter(m => !propia.esSimple(m)), []);
});
test('dos personas a la vez nunca comparten clave', async () => {
  const [a, b] = await Promise.all([propia.usar('A', null, async () => { await new Promise(r => setTimeout(r, 5)); return propia.actual(); }), propia.usar('B', null, async () => propia.actual())]); assert.deepEqual([a, b, propia.actual()], ['A', 'B', null]);
});
test('Clío usa la clave de la persona y avisa si respondió un modelo más simple por falta de cupo', async () => {
  const { pedirJSON } = cargar('logodemocracy-api/src/services/clio/iaClio.js'), original = global.fetch, visto = [], restaurar = silenciar();
  global.fetch = async (u, o) => { const m = JSON.parse(o.body).model, suya = o.headers.Authorization === 'Bearer ' + CLAVE; visto.push((suya ? 'suya ' : '') + m); const st = suya ? 429 : /120b/.test(m) ? 429 : 200; return { ok: st === 200, status: st, json: async () => (st === 200 ? { choices: [{ message: { content: '{"a":1}' } }], usage: {} } : {}) }; };
  const cab = {}, res = { statusCode: 200, setHeader(k, v) { cab[k] = v; }, json() {} };
  try { await new Promise(listo => propia.middleware({ path: '/api/clio/x' }, res, () => propia.usar(CLAVE, async () => true, async () => { await pedirJSON({ etapa: 'x', mensajes: [], leer: j => j }); res.json({}); listo(); }))); } finally { global.fetch = original; restaurar(); }
  assert.deepEqual(visto, ['suya openai/gpt-oss-120b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b']); assert.equal(cab['X-LD-IA'], 'comun;simple=cupo;falla=limite');
});
test('al borrarla deja de usarse', async () => {
  await servicio.deleteForUser('ana');
  assert.equal(await servicio.getForUser('ana'), null);
});

test('la guía está en cada página con IA, y es la misma pieza', () => {
  const fs = require('fs'), path = require('path'), leer = p => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');
  for (const p of ['sophia', 'logos', 'clio', 'en-que-se-parece', 'archive-template', 'lector-libros', 'principia', 'rey-filosofo', 'agora']) assert.match(leer(`pages/${p}.html`), /ClavePropia\.js\?v=6/, p);
  assert.equal(leer('assets/js/platform/ui/ClavePropia.js'), leer('public/assets/js/platform/ui/ClavePropia.js')); assert.match(leer('pages/rey-filosofo.html'), /data-view="mi-clave"/);
  for (const n of [1, 2, 3, 4, 5, 6, 7]) assert.ok(fs.statSync(path.join(__dirname, '..', '..', `public/assets/clave/groq-${n}.webp`)).size > 1000);
});

const uso = cargar('modules/usoClave.js');
test('la barra muestra lo que esté más cerca de acabarse, y no promete de más', () => {
  const A = Date.UTC(2026, 11, 28, 12), h = n => String(Math.floor(A / 36e5) - n), base = { at: A, limite: 100, quedan: 70, reinicia: A + 7 * 36e5 };
  assert.equal(uso.calcular({ ...base, h: { [h(0)]: 20000 } }, A).queda, 70, 'mandan las consultas');
  assert.equal(uso.calcular({ ...base, h: { [h(0)]: 100000, [h(3)]: 60000, [h(30)]: 90000 } }, A).queda, 20, 'mandan los tokens, y los de ayer ya no cuentan');
  assert.equal(uso.calcular({ ...base, h: { [h(0)]: 900000 } }, A).queda, 0); assert.equal(uso.calcular(base, A + 8 * 36e5).queda, 100, 'pasado el plazo que dio Groq, está completo');
  assert.equal(uso.calcular({ ...base, limite: 1000, quedan: 900, h: { [h(0)]: 199000 } }, A).queda, 90, 'en otro plan no se inventa un tope de tokens');
  assert.equal(uso.calcular({ ...base, tope: 200000, topeUsado: 199500, topeAt: A }, A).queda, 0, 'si Groq dice que se acabó, se acabó'); assert.equal(uso.calcular(null), null);
  assert.deepEqual(['2m59.5s', '120ms', '1h2m3s', ''].map(uso._duracion), [179500, 120, 3723000, 0]);
});
test('cada módulo anota el gasto de la clave propia; solo su dueño lo ve y no se guarda la clave', async () => {
  const restaurar = silenciar(); await conRed(() => servicio.saveForUser('ana', CLAVE)); restaurar(); for (const k of Object.keys(usos)) delete usos[k];
  await conRed(() => pedir('ana', () => askVertex('hola', undefined, 20000)));
  assert.equal((await servicio.statusForUser('ana')).uso.queda, 70); assert.equal(Object.keys(usos).length, 1);
  const { pedirJSON } = cargar('logodemocracy-api/src/services/clio/iaClio.js'), f = global.fetch, r2 = silenciar();
  global.fetch = async () => ({ ok: true, status: 200, headers: new Headers({ 'x-ratelimit-limit-requests': '100', 'x-ratelimit-remaining-requests': '41' }), json: async () => ({ choices: [{ message: { content: '{"a":1}' } }], usage: { total_tokens: 5000 } }) });
  try { await propia.usar(CLAVE, null, () => pedirJSON({ etapa: 'x', mensajes: [], leer: j => j }), 'ana'); } finally { global.fetch = f; r2(); }
  assert.equal((await servicio.statusForUser('ana')).uso.queda, 41); assert.ok(!JSON.stringify(usos).includes(CLAVE.slice(-8)) && !JSON.stringify(usos).includes('ana'));
});
test('si no se puede anotar el gasto, la respuesta llega igual', async () => {
  const u = col.updateOne; col.updateOne = async () => { throw new Error('sin base'); };
  const { r } = await conRed(() => pedir('ana', () => askVertex('hola', undefined, 20000))); col.updateOne = u; assert.equal(r.codigo, 200);
});

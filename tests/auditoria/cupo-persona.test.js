// Cupo diario de IA por persona en Sophia, Logos y el tutor.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { RAIZ, inyectar, inyectarPaquete, cargar, silenciar } = require('./_dobles');

process.env.SOPHIA_IA_DIA_CUENTA = '3';
process.env.SOPHIA_IA_DIA_INVITADO = '2';
process.env.LOGOS_IA_DIA_INVITADO = '1';

const docs = new Map();
let dbCaida = false;
const col = {
  async createIndex() {},
  async findOneAndUpdate(f, u) { const d = docs.get(f._id) || { n: 0 }; d.n += u.$inc.n; docs.set(f._id, d); return { ...d }; }
};
inyectarPaquete('mongoose', { connection: { db: { collection: () => col } } });
inyectarPaquete('jsonwebtoken', { verify: t => { if (!/^ok-/.test(t)) throw new Error('inválido'); return { id: t.slice(3) }; } });
inyectar('logodemocracy-api/src/models/User.js', { findById: id => ({ select: async () => ({ _id: id }) }) });
inyectar('logodemocracy-api/src/config/mongooseServerless.js', { connectMongoServerless: async () => { if (dbCaida) throw new Error('sin base'); } });
const { cupoIA, texto, MENSAJE_CUENTA, MENSAJE_INVITADO } = cargar('logodemocracy-api/src/middlewares/cupoIA.js');

const sophia = cupoIA('sophia', r => texto(r.body.text));
const logos = cupoIA('logos', r => texto(r.body.text));
const pedir = (mw, { ip = '1.1.1.1', token, text = 'hola' } = {}) => new Promise(ok => {
  const req = { headers: Object.assign({ 'x-forwarded-for': ip }, token ? { authorization: 'Bearer ' + token } : {}), body: { text } };
  const res = { codigo: 200, setHeader() {}, status(c) { this.codigo = c; return this; }, json(b) { this.cuerpo = b; ok(this); } };
  mw(req, res, () => ok(res));
});
async function veces(n, mw, o) { const r = []; for (let i = 0; i < n; i++) r.push(await pedir(mw, o)); return r; }

test('sin cuenta: se cuenta por conexión y el aviso invita a iniciar sesión', async () => {
  const r = await veces(3, sophia, { ip: '2.2.2.2' });
  assert.deepEqual(r.map(x => x.codigo), [200, 200, 429]);
  assert.equal(r[2].cuerpo.code, 'AI_PERSON_LIMIT_REACHED');
  assert.equal(r[2].cuerpo.error, MENSAJE_INVITADO);
  assert.equal((await pedir(sophia, { ip: '2.2.2.3' })).codigo, 200, 'otra conexión no se afecta');
});

test('con cuenta: cupo propio, aunque cambie de conexión o la suya esté agotada', async () => {
  const r = [];
  for (let i = 0; i < 4; i++) r.push(await pedir(sophia, { ip: i ? '3.3.3.' + i : '2.2.2.2', token: 'ok-ana' }));
  assert.deepEqual(r.map(x => x.codigo), [200, 200, 200, 429]);
  assert.equal(r[3].cuerpo.error, MENSAJE_CUENTA);
  assert.equal((await pedir(sophia, { ip: '3.3.3.1', token: 'ok-beto' })).codigo, 200, 'otra persona no se afecta');
});

test('un token inválido cuenta como invitado', async () => {
  const r = await veces(3, sophia, { ip: '4.4.4.4', token: 'falso' });
  assert.deepEqual(r.map(x => x.codigo), [200, 200, 429]);
});

test('cada módulo tiene su propio cupo', async () => {
  await veces(2, sophia, { ip: '5.5.5.5' });
  assert.deepEqual((await veces(2, logos, { ip: '5.5.5.5' })).map(x => x.codigo), [200, 429]);
});

test('una petición vacía no descuenta', async () => {
  await veces(5, sophia, { ip: '6.6.6.6', text: '  ' });
  assert.equal((await pedir(sophia, { ip: '6.6.6.6' })).codigo, 200);
});

test('sin base de datos deja pasar (el presupuesto total sigue bloqueando)', async () => {
  dbCaida = true; const r = silenciar();
  try { assert.equal((await pedir(sophia, { ip: '2.2.2.2' })).codigo, 200); } finally { r(); dbCaida = false; }
});

test('las rutas que gastan IA tienen el cupo, y evaluate-cached es solo de administración', () => {
  const app = fs.readFileSync(path.join(RAIZ, 'app.js'), 'utf8');
  assert.match(app, /"\/api\/sophia\/evaluate",\s*cupoIA\("sophia"/);
  assert.match(fs.readFileSync(path.join(RAIZ, 'modules/logosRutas.js'), 'utf8'), /'\/reconstruir', cupoIA\('logos'/);
  assert.match(app, /"\/api\/sophia\/evaluate-cached",\s*authenticate,\s*soloAdmin,/);
  const rf = fs.readFileSync(path.join(RAIZ, 'logodemocracy-api/src/routes/rfRoutes.js'), 'utf8');
  assert.match(rf, /'\/process', cupoTutor/); assert.match(rf, /'\/message', cupoTutor/);
});

test('los avisos están en los 12 idiomas', () => {
  for (const l of ['en', 'pt', 'fr', 'de', 'it', 'ru', 'zh', 'ja', 'ar', 'hi', 'sw', 'zu']) {
    const d = JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/i18n', l, 'common.json'), 'utf8'));
    assert.ok(d[MENSAJE_CUENTA] && d[MENSAJE_INVITADO], l);
  }
});

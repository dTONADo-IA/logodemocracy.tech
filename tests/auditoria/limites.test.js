// Hallazgo 5 y autenticación: los límites se cuentan en el servidor
// (MongoDB), son atómicos y no se eluden borrando el historial.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { inyectarPaquete, cargar } = require('./_dobles');

const docs = new Map();
let dbCaida = false;
const col = {
  async createIndex() {},
  async findOneAndUpdate(f, u) {
    if (dbCaida) throw new Error('sin conexión');
    await new Promise(r => setImmediate(r));
    const d = docs.get(f._id) || { _id: f._id, ...u.$setOnInsert, n: 0 };
    d.n += u.$inc.n; docs.set(f._id, d);
    return { ...d };
  }
};
inyectarPaquete('mongoose', { connection: { db: { collection: () => col } } });
const { limitar } = cargar('logodemocracy-api/src/middlewares/rateLimit.js');

function llamar(mw, req) {
  return new Promise(ok => {
    const res = { codigo: 200, cuerpo: null, setHeader() {}, status(c) { this.codigo = c; return this; }, json(b) { this.cuerpo = b; ok(res); } };
    mw(req, res, () => ok(res));
  });
}
const req = (ip, email) => ({ headers: { 'x-forwarded-for': ip }, body: { email } });

test('login: bloquea al superar el máximo por correo, aunque cambie la IP', async () => {
  const mw = limitar([{ nombre: 'login_correo', max: 3, ventanaSeg: 900, clave: r => r.body.email }], 'Demasiados intentos');
  const r = [];
  for (let i = 0; i < 5; i++) r.push(await llamar(mw, req('1.1.1.' + i, 'ana@x.cl')));
  assert.deepStrictEqual(r.map(x => x.codigo), [200, 200, 200, 429, 429]);
  assert.strictEqual(r[3].cuerpo.limite, true);
});

test('peticiones simultáneas se cuentan sin perder ninguna', async () => {
  const mw = limitar([{ nombre: 'sim', max: 5, ventanaSeg: 60, clave: () => 'misma' }], 'x');
  const r = await Promise.all(Array.from({ length: 12 }, () => llamar(mw, req('2.2.2.2'))));
  assert.strictEqual(r.filter(x => x.codigo === 200).length, 5);
});

test('respuesta incluye datos extra (conCuenta) para el frontend', async () => {
  const mw = limitar([{ nombre: 'extra', max: 0, ventanaSeg: 60, clave: () => 'k' }], r => 'msg', () => ({ conCuenta: true }));
  const r = await llamar(mw, req('3.3.3.3'));
  assert.strictEqual(r.codigo, 429);
  assert.strictEqual(r.cuerpo.conCuenta, true);
});

test('las claves se guardan resumidas (sin correo ni IP en claro)', () => {
  for (const id of docs.keys()) assert.ok(!id.includes('ana@x.cl') && !id.includes('2.2.2.2'));
});

test('si MongoDB falla, deja pasar (no bloquea a personas reales)', async () => {
  dbCaida = true;
  const mw = limitar([{ nombre: 'caida', max: 1, ventanaSeg: 60, clave: () => 'k' }], 'x');
  const r = await llamar(mw, req('4.4.4.4'));
  dbCaida = false;
  assert.strictEqual(r.codigo, 200);
});

// Confirmar el correo: enlace de un solo uso, atado a la sesión de la misma cuenta, y requisito de los permisos por correo.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { RAIZ, inyectar, inyectarPaquete, cargar, silenciar } = require('./_dobles');

const usuarios = [], enviados = [];
let correoCaido = false;
inyectarPaquete('bcryptjs', { genSalt: async () => 's', hash: async () => 'hash' });
inyectarPaquete('jsonwebtoken', { sign: () => 'sesion' });
const cumple = (u, f) => Object.entries(f).every(([k, v]) => (v && v.$gt ? u[k] > v.$gt : u[k] === v));
function aplicar(u, c) { Object.assign(u, c.$set); for (const k of Object.keys(c.$unset || {})) delete u[k]; return u; }
inyectar('logodemocracy-api/src/models/User.js', {
  findOne: async f => usuarios.find(u => cumple(u, f)) || null,
  create: async d => { const u = { _id: 'u' + (usuarios.length + 1), role: 'citizen', ...d }; usuarios.push(u); return u; },
  updateOne: async (f, c) => { const u = usuarios.find(x => cumple(x, f)); if (u) aplicar(u, c); },
  findOneAndUpdate: async (f, c) => { const u = usuarios.find(x => cumple(x, f)); return u ? aplicar(u, c) : null; }
});
for (const m of ['PedagogicalProfile', 'LearningMap']) inyectar(`logodemocracy-api/src/models/${m}.js`, { create: async d => d, findOneAndUpdate: async () => null });
inyectar('logodemocracy-api/src/services/emailService.js', {
  sendVerificationEmail: async c => { if (correoCaido) throw new Error('caído'); enviados.push(c); },
  sendPasswordResetEmail: async () => {}
});
let activa = true;
inyectar('modules/modulosSitio.js', { activa: async () => activa, rige: () => activa });
const auth = cargar('logodemocracy-api/src/controllers/authController.js');
const { enLista } = cargar('logodemocracy-api/src/utils/correoConfirmado.js');

const llamar = (fn, req) => new Promise((ok, no) => {
  const res = { codigo: 200, status(c) { this.codigo = c; return this; }, json(b) { ok({ codigo: this.codigo, cuerpo: b }); } };
  fn({ body: {}, ...req }, res, no);
});
const registrar = email => llamar(auth.register, { body: { email, password: '12345678', name: 'Ana <a href="x">' } });
const codigo = () => enviados.at(-1).verifyUrl.split('#t=')[1];

test('al registrarse se envía un enlace, sin el nombre que escribió la persona, y se guarda solo su resumen', async () => {
  const r = await registrar('Ana@x.cl');
  assert.equal(r.codigo, 201); assert.equal(r.cuerpo.correoEnviado, true);
  assert.deepEqual(Object.keys(enviados[0]).sort(), ['toEmail', 'verifyUrl']);
  assert.match(enviados[0].verifyUrl, /^https:\/\/www\.logodemocracy\.tech\/pages\/confirmar-correo\.html#t=[a-f0-9]{64}$/);
  assert.notEqual(usuarios[0].emailVerifyTokenHash, codigo());
  assert.ok(!usuarios[0].emailVerifiedAt);
});

test('el enlace solo sirve con la sesión de su cuenta, una vez y antes de vencer', async () => {
  const ana = usuarios[0], t = codigo();
  await registrar('beto@x.cl'); const beto = usuarios[1];
  const con = (user, token) => llamar(auth.verifyEmail, { user, body: { token } });
  assert.equal((await con(beto, t)).codigo, 400);
  for (const malo of [undefined, { $ne: null }, 'x', 'a'.repeat(64)]) assert.equal((await con(ana, malo)).codigo, 400);
  const vence = ana.emailVerifyExpires; ana.emailVerifyExpires = new Date(Date.now() - 1);
  assert.equal((await con(ana, t)).codigo, 400); ana.emailVerifyExpires = vence;
  assert.deepEqual((await con(ana, t)).cuerpo, { confirmado: true });
  assert.ok(ana.emailVerifiedAt && !ana.emailVerifyTokenHash);
  assert.ok(!beto.emailVerifiedAt);
});

test('si el correo falla, la cuenta se crea igual y se puede pedir otro enlace', async () => {
  correoCaido = true; const r = silenciar();
  try {
    const x = await registrar('caro@x.cl');
    assert.equal(x.codigo, 201); assert.equal(x.cuerpo.correoEnviado, false);
    assert.equal((await llamar(auth.resendVerification, { user: usuarios[2] })).codigo, 503);
  } finally { r(); correoCaido = false; }
  const n = enviados.length;
  assert.deepEqual((await llamar(auth.resendVerification, { user: usuarios[2] })).cuerpo, { enviado: true });
  assert.deepEqual((await llamar(auth.resendVerification, { user: usuarios[0] })).cuerpo, { confirmado: true });
  assert.equal(enviados.length, n + 1);
});

test('los permisos por correo exigen haberlo confirmado', () => {
  process.env.LISTA_PRUEBA = 'Ana@x.cl; otra@x.cl';
  assert.equal(enLista('LISTA_PRUEBA', { email: 'ana@x.cl' }), false);
  assert.equal(enLista('LISTA_PRUEBA', { email: 'ana@x.cl', emailVerifiedAt: new Date() }), true);
  assert.equal(enLista('LISTA_PRUEBA', { email: 'no@x.cl', emailVerifiedAt: new Date() }), false);
  assert.equal(enLista('LISTA_PRUEBA', null), false);
  const leer = p => fs.readFileSync(path.join(RAIZ, 'logodemocracy-api/src', p), 'utf8');
  assert.match(leer('controllers/agora/comun.js'), /enLista\('AGORA_MODERADORES', user\)/);
  assert.match(leer('routes/clioRoutes.js'), /enLista\('CLIO_REVISORES', user\)/);
  assert.match(leer('routes/authRoutes.js'), /'\/verify-email', requireAuth, limiteConfirmar/);
  assert.match(leer('routes/authRoutes.js'), /'\/resend-verification', requireAuth, limiteReenvio/);
});

test('con la función apagada en el panel no se envía el enlace ni se exige para los permisos', async () => {
  activa = false; const antes = enviados.length;
  try {
    const r = await registrar('apagada@x.cl');
    assert.deepEqual([r.codigo, !!r.cuerpo.correoEnviado, enviados.length], [201, false, antes]);
    process.env.PRUEBA_LISTA = 'apagada@x.cl';
    assert.equal(enLista('PRUEBA_LISTA', { email: 'apagada@x.cl' }), true);
    activa = true; assert.equal(enLista('PRUEBA_LISTA', { email: 'apagada@x.cl' }), false);
  } finally { activa = true; delete process.env.PRUEBA_LISTA; }
});

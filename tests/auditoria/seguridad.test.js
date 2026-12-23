// Entrada, sesiones, rutas de administración y cabeceras.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { RAIZ, inyectar, inyectarPaquete, cargar, silenciar } = require('./_dobles');
const leer = p => fs.readFileSync(path.join(RAIZ, p), 'utf8');

let decodificado = {}, opciones = null, usuario = null;
inyectarPaquete('jsonwebtoken', { verify: (t, s, o) => { opciones = o; if (t === 'malo') throw new Error('x'); return decodificado; }, sign: () => 't' });
inyectarPaquete('mongoose', { connection: {}, isValidObjectId: () => true });
inyectar('logodemocracy-api/src/models/User.js', { findById: id => ({ select: async () => (usuario && usuario._id === id ? usuario : null) }) });
const consultas = [];
const modelo = { findOne: q => { consultas.push(q); return Object.assign(Promise.resolve(null), { select: async () => null }); }, create: async d => { consultas.push({ crear: d }); return d; } };
inyectar('logodemocracy-api/src/models/PedagogicalProfile.js', modelo);
inyectar('logodemocracy-api/src/models/LearningMap.js', modelo);

const { entradaSegura, sesionInvitado } = cargar('logodemocracy-api/src/middlewares/entradaSegura.js');
const { requireAuth, optionalAuth } = cargar('logodemocracy-api/src/middlewares/auth.js');
const errorHandler = cargar('logodemocracy-api/src/middlewares/errorHandler.js');
const perfil = cargar('logodemocracy-api/src/controllers/profileController.js');

function llamar(mw, req) {
  return new Promise(ok => {
    const res = { codigo: 200, cuerpo: null, status(c) { this.codigo = c; return this; }, json(b) { this.cuerpo = b; ok(res); } };
    mw(Object.assign({ headers: {}, query: {}, body: {} }, req), res, e => { res.siguio = true; res.error = e; ok(res); });
  });
}
const con = t => ({ headers: { authorization: 'Bearer ' + t } });

test('se rechazan operadores de base de datos en el cuerpo y en la dirección, a cualquier profundidad', async () => {
  for (const body of [{ sessionId: { $ne: null } }, { a: [{ b: { $gt: '' } }] }, JSON.parse('{"a":{"__proto__":{"x":1}}}')])
    assert.equal((await llamar(entradaSegura, { body })).codigo, 400);
  assert.equal((await llamar(entradaSegura, { query: { x: { $regex: '.' } } })).codigo, 400);
  assert.ok((await llamar(entradaSegura, { body: { texto: 'cuesta $5 y {"$ne":1}', lista: ['$a'], n: null } })).siguio);
  let hondo = {}; const raiz = hondo; for (let i = 0; i < 50000; i++) { hondo.a = {}; hondo = hondo.a; }
  assert.ok((await llamar(entradaSegura, { body: raiz })).siguio);
});

test('la sesión de invitado solo puede ser texto, y nunca abre el perfil de una cuenta', async () => {
  for (const v of [undefined, null, {}, ['a'], 5, '  ', 'x'.repeat(201)]) assert.equal(sesionInvitado(v), null);
  assert.equal(sesionInvitado(' session-1 '), 'session-1');
  consultas.length = 0;
  assert.deepEqual((await llamar(perfil.getProfile, {})).cuerpo.profile, { completed_tests: [], raw_variables: {} });
  assert.equal(consultas.length, 0);
  await llamar(perfil.getProfile, { query: { sessionId: 's1' } });
  assert.deepEqual(consultas[0], { sessionId: 's1', userId: null });
  await llamar(perfil.getLearningMap, { query: { sessionId: 's1' } });
  assert.deepEqual(consultas[2], { crear: { sessionId: 's1' } });
});

test('solo un token de sesión abre una cuenta: los enlaces de avatar y los formatos antiguos no', async () => {
  usuario = { _id: 'u1', role: 'citizen' };
  decodificado = { id: 'u1', iat: 1000 };
  const bien = await llamar(requireAuth, con('t')); assert.ok(bien.siguio);
  assert.deepEqual(opciones.algorithms, ['HS256']);
  for (const d of [{ id: 'u1', purpose: 'avatar-read' }, { userId: 'u1' }, { id: { a: 1 } }, { id: 'otro' }]) {
    decodificado = d; assert.equal((await llamar(requireAuth, con('t'))).codigo, 401);
    const r = con('t'); await llamar(optionalAuth, r); assert.ok(!r.user);
  }
  assert.equal((await llamar(requireAuth, con('malo'))).codigo, 401);
  assert.equal((await llamar(requireAuth, {})).codigo, 401);
});

test('cambiar la contraseña cierra las sesiones anteriores', async () => {
  usuario = { _id: 'u1', passwordChangedAt: new Date(2000500) };
  decodificado = { id: 'u1', iat: 1999 }; assert.equal((await llamar(requireAuth, con('t'))).codigo, 401);
  decodificado = { id: 'u1', iat: 2000 }; assert.ok((await llamar(requireAuth, con('t'))).siguio);
  assert.match(leer('logodemocracy-api/src/controllers/authController.js'), /\$set: \{ passwordHash, passwordChangedAt: new Date\(\), emailVerifiedAt: new Date\(\) \}/);
});

test('un error interno no muestra su detalle', async () => {
  const r = silenciar();
  const pedir = e => llamar((q, s, n) => errorHandler(e, q, s, n), { method: 'GET', path: '/x' });
  try {
    const a = await pedir(new Error('mongodb://interno'));
    assert.equal(a.codigo, 500); assert.doesNotMatch(a.cuerpo.error, /mongodb/);
    assert.equal((await pedir(Object.assign(new SyntaxError('x'), { status: 400 }))).codigo, 400);
    assert.equal((await pedir(Object.assign(new Error('x'), { name: 'CastError' }))).codigo, 400);
  } finally { r(); }
});

test('la administración lee el rol de la base de datos y no quedan cuentas paralelas', () => {
  const app = leer('app.js');
  assert.match(app, /const authenticate = \[mongooseServerless, requireAuth\];/);
  assert.doesNotMatch(app, /"\/api\/(login|register)"|jwt\.|bcrypt|collection\("users"\)/);
  assert.match(app, /app\.use\(entradaSegura\)/);
  assert.match(app, /app\.set\("query parser", "simple"\)/);
  for (const r of ['sophia', 'logos']) assert.match(app, new RegExp(`"/api/${r}/feedback",\\s*cupoComentarios`));
});

test('el código, las librerías y los archivos internos no se sirven; el sitio sí', () => {
  const m = leer('app.js').match(/const BLOQUEADOS_RE = \/(.+)\/i;/);
  const re = new RegExp(m[1], 'i');
  for (const p of ['/app.js', '/node_modules/express/index.js', '/CLAUDE.md', '/x.csv', '/tools/a.json', '/documentos/a.html', '/.env.local', '/.github/a', '/middlewares/x.py']) assert.ok(re.test(p), p);
  for (const p of ['/', '/index.html', '/pages/clio.html', '/pages/academy/content/a.md', '/assets/js/clio-app.js', '/.well-known/security.txt', '/public/index.html']) assert.ok(!re.test(p), p);
});

test('las páginas estáticas y el servidor envían las mismas cabeceras', () => {
  const app = leer('app.js'), cab = JSON.parse(leer('vercel.json')).headers[0].headers;
  assert.equal(cab.length, 5);
  for (const { key, value } of cab) assert.ok(app.includes(`res.setHeader("${key}", "${value}")`), key);
});

test('las librerías externas tienen versión fija y huella', () => {
  for (const p of ['pages/archive-template.html', 'pages/sophia.html'])
    for (const [et] of leer(p).matchAll(/<script[^>]+src="https:[^>]+>/g)) assert.match(et, /integrity="sha384-[^"]+" crossorigin="anonymous"/);
  assert.match(leer('assets/js/sophia.js'), /isEvalSupported: false/);
});

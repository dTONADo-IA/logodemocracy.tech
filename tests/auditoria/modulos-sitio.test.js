// Interruptor de módulos: cierra los servicios de lo pausado, deja pasar a administración y no apaga el sitio si falla la base.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { RAIZ, inyectar, cargar } = require('./_dobles');

let doc = null, caida = false, usuario = null;
inyectar('logodemocracy-api/src/config/mongooseServerless.js', { connectMongoServerless: async () => { if (caida) throw new Error('sin base'); } });
inyectar('logodemocracy-api/src/middlewares/auth.js', { personaDelToken: async () => usuario });
inyectar('logodemocracy-api/src/models/User.js', { find: f => ({ select: () => ({ lean: async () => (f.role === 'admin' ? [{ name: 'Ana', email: 'a@x.cl' }] : []) }) }) });
inyectar('logodemocracy-api/src/models/SitioAjuste.js', {
  findById: () => ({ lean: async () => doc }),
  updateOne: async (f, c) => {
    doc = doc || { pausados: [], historial: [] };
    if (c.$addToSet && !doc.pausados.includes(c.$addToSet.pausados)) doc.pausados.push(c.$addToSet.pausados);
    if (c.$pull) doc.pausados = doc.pausados.filter(x => x !== c.$pull.pausados);
    doc.historial.push(...c.$push.historial.$each);
  }
});
const M = cargar('modules/modulosSitio.js');
const pasar = (fn, req) => new Promise((ok, no) => {
  const res = { codigo: 200, set() {}, status(c) { this.codigo = c; return this; }, json(b) { ok({ codigo: this.codigo, cuerpo: b }); } };
  fn({ headers: {}, body: {}, ...req }, res, e => (e ? no(e) : ok('sigue')));
});
const pedir = p => pasar(M.compuerta, { path: p });

test('cada ruta pertenece a su módulo; la cuenta y la sesión nunca se cierran', () => {
  const casos = { '/api/clio/lobby': 'clio', '/API/Clio/lobby': 'clio', '/api/cliox': null, '/api/sophia/evaluate': 'sophia', '/api/sophia/academy/analysis/a': 'academia',
    '/api/reyfilosofo/library/list': 'academia', '/api/reyfilosofo/process': 'tutor', '/api/reyfilosofo/microtests/save': 'rey-filosofo', '/api/reyfilosofo/aprendizaje/lectura': null,
    '/auth/login': null, '/api/profile/profile': null, '/api/admin/modulos': null, '/api/modulos': null };
  for (const [r, id] of Object.entries(casos)) assert.equal(M.moduloDeRuta(r), id, r);
});

test('pausar cierra solo ese módulo, deja pasar a administración y se puede reactivar', async () => {
  assert.equal(await pedir('/api/agora/perfil'), 'sigue');
  const r = await pasar(M.cambiar, { user: { name: 'Ana' }, body: { modulo: 'agora', activo: false } });
  assert.equal(r.cuerpo.modulos.find(m => m.id === 'agora').activo, false);
  assert.deepEqual([r.cuerpo.historial[0].modulo, r.cuerpo.historial[0].por, r.cuerpo.administradores.length], ['agora', 'Ana', 1]);
  const x = await pedir('/api/agora/perfil');
  assert.deepEqual([x.codigo, x.cuerpo.codigo], [503, 'modulo_en_pausa']);
  assert.equal(await pedir('/api/clio/guia'), 'sigue');
  usuario = { role: 'citizen' }; assert.equal((await pedir('/api/agora/perfil')).codigo, 503);
  usuario = { role: 'admin' }; assert.equal(await pedir('/api/agora/perfil'), 'sigue'); usuario = null;
  await pasar(M.cambiar, { user: { name: 'Ana' }, body: { modulo: 'agora', activo: true } });
  assert.equal(await pedir('/api/agora/perfil'), 'sigue');
});

test('rechaza módulos desconocidos y valores que no sean sí o no', async () => {
  for (const body of [{ modulo: 'x', activo: false }, { modulo: 'clio', activo: 'no' }, { modulo: { $ne: 1 }, activo: true }, null]) {
    assert.equal((await pasar(M.cambiar, { user: { name: 'A' }, body })).codigo, 400);
  }
});

test('si la base no responde, el sitio sigue abierto', async () => {
  caida = true; M._olvidar();
  assert.equal(await pedir('/api/clio/guia'), 'sigue'); caida = false; M._olvidar();
});

test('cada módulo está marcado en la portada y todas sus páginas cargan el interruptor', () => {
  const leer = p => fs.readFileSync(path.join(RAIZ, p), 'utf8'), inicio = leer('index.html');
  for (const m of M.MODULOS) {
    assert.ok(inicio.includes(`<section class="ix-sec" id="${m.id}" data-modulo="${m.id}">`) || inicio.includes(`<section class="ix-sec alt" id="${m.id}" data-modulo="${m.id}">`), m.id);
    for (const p of m.paginas) if (p !== 'academy-intro') assert.match(leer(`pages/${p}.html`), /platform\/modulos\.js/, p);
  }
  const app = leer('app.js');
  assert.match(app, /app\.put\("\/api\/admin\/modulos", authenticate, soloAdmin/);
  assert.ok(app.indexOf('app.use(modulosSitio.compuerta)') < app.indexOf('app.use("/api/reyfilosofo/microtests"'));
});

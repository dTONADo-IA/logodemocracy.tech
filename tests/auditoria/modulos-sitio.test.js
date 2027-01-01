// Interruptor de módulos: cierra los servicios de lo pausado, deja pasar a administración y no apaga el sitio si falla la base.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { RAIZ, inyectar, cargar } = require('./_dobles');

let doc = null, caida = false, usuario = null, demora = null;
inyectar('logodemocracy-api/src/config/mongooseServerless.js', { connectMongoServerless: async () => { if (demora) await demora; if (caida) throw new Error('sin base'); } });
inyectar('logodemocracy-api/src/middlewares/auth.js', { personaDelToken: async () => usuario });
inyectar('logodemocracy-api/src/models/User.js', { find: f => ({ select: () => ({ lean: async () => (f.role === 'admin' ? [{ name: 'Ana', email: 'a@x.cl' }] : []) }) }) });
inyectar('logodemocracy-api/src/models/SitioAjuste.js', {
  findById: () => ({ lean: async () => doc }),
  updateOne: async (f, c) => {
    doc = doc || { pausados: [], activados: [], historial: [] };
    for (const [k, v] of Object.entries(c.$addToSet)) if (!doc[k].includes(v)) doc[k].push(v);
    for (const [k, v] of Object.entries(c.$pull)) doc[k] = doc[k].filter(x => x !== v);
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

test('una función nueva nace apagada, la ve administración y se abre desde el panel', async () => {
  M._olvidar();
  assert.equal(M.rige('correo-confirmado'), true, 'sin haber leído el panel, vale lo más estricto');
  assert.equal(M.moduloDeRuta('/api/clio/votaciones-senado'), 'clio-votaciones');
  assert.equal((await pedir('/api/clio/votaciones-senado')).codigo, 503);
  assert.equal(await pedir('/api/clio/lobby'), 'sigue');
  assert.equal(M.rige('correo-confirmado'), false);
  usuario = { role: 'admin' }; assert.equal(await pedir('/api/clio/votaciones-senado'), 'sigue'); usuario = null;
  const r = await pasar(M.cambiar, { user: { name: 'Ana' }, body: { modulo: 'clio-votaciones', activo: true } });
  assert.deepEqual(r.cuerpo.modulos.filter(m => m.nueva).map(m => [m.id, m.activo]), [['clio-rapida', false], ['clio-votaciones', true], ['clio-analisis', false], ['clio-material', false], ['clio-parecidas', false], ['clio-historia', false], ['clio-paises', false], ['agora-revisar', false], ['agora-grupos', false], ['encuentros', false], ['argos', false], ['cefiro', false], ['talento', false], ['municipal', false], ['apoya', false], ['sophia-auditor', false], ['correo-confirmado', false], ['rf-crecimiento', false]]);
  assert.equal(await pedir('/api/clio/votaciones-senado'), 'sigue');
  caida = true; M._olvidar(); assert.equal((await pedir('/api/clio/votaciones-senado')).codigo, 503, 'si falla la base, lo nuevo sigue apagado');
  caida = false; M._olvidar();
});

test('si la base no responde, el sitio sigue abierto', async () => {
  caida = true; M._olvidar();
  assert.equal(await pedir('/api/clio/guia'), 'sigue'); caida = false; M._olvidar();
});

test('al arrancar no se informa un estado sin haberlo leído, y una lectura lenta queda anotada', async () => {
  const antes = doc; doc = { pausados: [], activados: ['clio-votaciones'], historial: [] };
  caida = true; M._olvidar();
  assert.equal((await pasar(M.estadoPublico, {})).codigo, 503, 'no se guarda ni se muestra algo que no se sabe');
  caida = false; M._olvidar();
  let soltar; demora = new Promise(ok => { soltar = ok; });
  const r = pasar(M.estadoPublico, {}); soltar(); demora = null;
  const x = await r; assert.equal(x.codigo, 200);
  assert.equal(x.cuerpo.modulos.find(m => m.id === 'clio-votaciones').activo, true);
  // Con un estado conocido, una caída posterior no lo cambia.
  caida = true; assert.equal((await pasar(M.estadoPublico, {})).cuerpo.modulos.find(m => m.id === 'clio-votaciones').activo, true);
  caida = false; doc = antes; M._olvidar();
});

test('cada módulo está marcado en la portada y todas sus páginas cargan el interruptor', () => {
  const leer = p => fs.readFileSync(path.join(RAIZ, p), 'utf8'), inicio = leer('index.html');
  for (const m of M.MODULOS.filter(x => !x.nueva && !['clio-sanciones', 'viaje', 'autores'].includes(x.id))) {   // viven dentro de Clío, de Rey Filósofo y de la Academia
    assert.ok(inicio.includes(`<section class="ix-sec" id="${m.id}" data-modulo="${m.id}">`) || inicio.includes(`<section class="ix-sec alt" id="${m.id}" data-modulo="${m.id}">`), m.id);
    for (const p of m.paginas) if (p !== 'academy-intro') assert.match(leer(`pages/${p}.html`), /platform\/modulos\.js/, p);
  }
  const app = leer('app.js');
  assert.match(app, /app\.put\("\/api\/admin\/modulos", authenticate, soloAdmin/);
  assert.ok(app.indexOf('app.use(modulosSitio.compuerta)') < app.indexOf('app.use("/api/reyfilosofo/microtests"'));
});
test('el panel pone al día el rol guardado y la investigación rápida junta las palabras sueltas', () => {
  const fs = require('fs'), path = require('path'), leer = p => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');
  assert.match(leer('assets/js/control.js'), /datos = j; anotarRol\(\)/);
  const js = leer('assets/js/clio-rapida.js'), cuerpo = js.match(/function temaDisc\(\) \{(.*)\}\n/)[1];
  const tema = palabras => new Function('R', 'palabras', cuerpo)({ palabras }, () => palabras.split(/\s*,\s*/));
  assert.equal(tema('listas, espera, hospitales'), 'listas espera hospitales');
  assert.equal(tema('listas de espera, hospital'), 'listas de espera, hospital');
});

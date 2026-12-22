// Cupo de IA al crear cursos, y el tutor con el texto del lector de libros.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { RAIZ, inyectar, inyectarPaquete, cargar } = require('./_dobles');
const leer = p => fs.readFileSync(path.join(RAIZ, p), 'utf8');

process.env.CURSOS_IA_DIA_CUENTA = '2';
const docs = new Map();
const col = { async createIndex() {}, async findOneAndUpdate(f, u) { const d = docs.get(f._id) || { n: 0 }; d.n += u.$inc.n; docs.set(f._id, d); return { ...d }; } };
inyectarPaquete('mongoose', { connection: { db: { collection: () => col } } });
inyectarPaquete('jsonwebtoken', { verify: t => ({ id: t }) });
inyectar('logodemocracy-api/src/models/User.js', { findById: id => ({ select: async () => ({ _id: id }) }) });
inyectar('logodemocracy-api/src/config/mongooseServerless.js', { connectMongoServerless: async () => {} });
const { cupoIA } = cargar('logodemocracy-api/src/middlewares/cupoIA.js');
const pedir = (mw, token, body) => new Promise(ok => {
  const res = { codigo: 200, setHeader() {}, status(c) { this.codigo = c; return this; }, json(b) { this.cuerpo = b; ok(this); } };
  mw({ headers: { authorization: 'Bearer ' + token, 'x-forwarded-for': '1.1.1.1' }, body }, res, () => ok(res));
});

test('cursos: cada persona tiene su cupo, y los documentos se cuentan aparte', async () => {
  const curso = cupoIA('curso', () => true), doc = cupoIA('curso_doc', () => true), r = [];
  for (let i = 0; i < 3; i++) r.push((await pedir(curso, 'ana', {})).codigo);
  assert.deepEqual(r, [200, 200, 429]);
  assert.equal((await pedir(curso, 'beto', {})).codigo, 200);
  assert.equal((await pedir(doc, 'ana', {})).codigo, 200);
});

test('las tres rutas que crean cursos exigen cuenta y descuentan del cupo', () => {
  const r = leer('logodemocracy-api/src/routes/libraryRoutes.js');
  assert.match(r, /'\/generate', requireAuth, cupoCurso,/);
  assert.match(r, /'\/generate-outline', requireAuth, cupoCurso,/);
  assert.match(r, /'\/generate-document', requireAuth, cupoDocumento,/);
});

test('si se acaba el cupo a mitad de un curso, no se cierra incompleto', () => {
  assert.match(leer('assets/js/rey-filosofo-libreria.js'), /e\.status === 429\) \{ delete state\.docs\[key\]; saveDraft\(\); throw e; \}/);
  assert.match(leer('assets/js/platform/api/ApiClient.js'), /fallo\.status = response\.status/);
});

test('el lector entrega al tutor la parte que se está leyendo', () => {
  const { separar } = require(path.join(RAIZ, 'logodemocracy-api/src/services/rf/documentText'));
  const codigo = leer('assets/js/lector-libros.js');
  const ini = codigo.indexOf('  var TEXTO_MAX'), fin = codigo.indexOf('  aplicarAjustes();\n  if (document.fonts');
  const p = Array.from({ length: 400 }, (_, i) => `Párrafo ${i}: ` + 'x'.repeat(200));
  const LDLector = new Function('window', 'location', 'libro', 'sec', 'pag', 'pags', codigo.slice(ini, fin) + ';return window.LDLector;')(
    {}, { pathname: '/pages/lector-libros.html' }, { meta: { title: 'Libro', authors: ['Autora'] }, secciones: [{ t: 'I', p }] }, 0, 50, 100);
  const enviado = JSON.parse(JSON.stringify({ metadata: { modulo: 'lectura' }, asset: LDLector.activo() }));
  assert.equal(enviado.asset.section, 'I');
  assert.match(enviado.asset.content, /Párrafo 200:/);
  assert.ok(enviado.asset.content.length < 16000);
  const s = separar(enviado);
  assert.equal(s.texto, enviado.asset.content);
  assert.equal(s.asset.content, undefined);
  assert.match(leer('logodemocracy-api/src/services/rf/RFKernel.js'), /metadata\.modulo === 'lectura'/);
});

test('Logos muestra la mejor versión de cada posición, con su título traducido', () => {
  const js = leer('assets/js/logos.js'), k = 'La mejor versión de cada posición';
  assert.match(js, /mutualUnderstanding,\s+steelman,/);
  assert.ok(js.includes(k));
  // Lo que ve la persona es el recorrido paso a paso.
  assert.match(leer('assets/js/logos-recorrido.js'), /cardComprension\(ctx\), cardMejorVersion\(ctx\)/);
  for (const l of ['en', 'pt', 'fr', 'de', 'it', 'ru', 'zh', 'ja', 'ar', 'hi', 'sw', 'zu']) {
    assert.ok(JSON.parse(leer(`assets/i18n/${l}/logos.json`))[k], l);
  }
});

test('cursos: si se acaba el presupuesto de IA, el servidor responde 429 con un aviso claro', async () => {
  inyectar('logodemocracy-api/src/models/UserLibrary.js', { UserFolder: {}, UserLibrary: {
    findOne: async () => ({ params: {}, outline: { documents: [{}] }, documents: [] }) } });
  inyectar('modules/reyFilosofo/libreriaGenerator.js', { _getSingleDocument: async () => {
    throw Object.assign(new Error('límite'), { code: 'AI_DAILY_LIMIT_REACHED' }); } });
  const c = cargar('logodemocracy-api/src/controllers/libraryController.js');
  const callar = require('./_dobles').silenciar();
  const res = { status(n) { this.n = n; return this; }, json(b) { this.b = b; } };
  let siguio = false;
  await c.generateDocument({ user: { _id: 'u' }, body: { libraryId: 'l', index: 0 } }, res, () => { siguio = true; });
  callar();
  assert.equal(res.n, 429);
  assert.match(res.b.error, /límite de uso/);
  assert.equal(siguio, false);
});

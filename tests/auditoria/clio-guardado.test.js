'use strict';
// Autoguardado de Clío y los errores groseros del examen del 29 de diciembre de 2026.
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path'), fs = require('fs'), vm = require('vm');
const raiz = path.join(__dirname, '../..'), leer = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const G = require(path.join(raiz, 'logodemocracy-api/src/services/clio/guardado.js')), PE = require(path.join(raiz, 'logodemocracy-api/src/services/clio/periodista.js')), H = require(path.join(raiz, 'logodemocracy-api/src/services/clio/hallazgo.js'));
function equipo(cupo) {
  const datos = {}, oyentes = {}, servidor = {}; let quien = '';
  const localStorage = { getItem: k => (k in datos ? datos[k] : null), setItem: (k, v) => { const t = Object.entries(datos).reduce((n, [a, b]) => n + (a === k ? 0 : b.length), 0); if (t + v.length > cupo) throw new Error('lleno'); datos[k] = String(v); }, removeItem: k => { delete datos[k]; } };
  const w = { EventBus: { on: (n, f) => { oyentes[n] = f; } }, addEventListener() {} }, cx = { window: w, EventBus: w.EventBus, localStorage, LDIdentityProvider: { getUserId: () => quien }, document: { addEventListener: (n, f) => { oyentes[n] = f; }, visibilityState: 'hidden' }, setTimeout: () => 0, encodeURIComponent, clearTimeout() {}, Promise, JSON, Date, Math, Object, Array };
  vm.runInNewContext(leer('assets/js/clio-guardado.js'), cx);
  const api = async (r, o = {}) => { const k = r.split('/')[2]; if (!k) return Object.values(servidor[quien] || {}).map(x => ({ ...x, datos: undefined })); const s = servidor[quien] = servidor[quien] || {}; if (o.method === 'PUT') { s[k] = { ...o.body, k }; return {}; } if (o.method === 'DELETE') { delete s[k]; return {}; } if (!s[k]) throw new Error('404'); return s[k]; };
  return { g: w.ClioGuardado({ api, token: () => quien && 't', texto: JSON.stringify }), datos, servidor, entra: async u => { quien = u; oyentes['auth:changed'](); await new Promise(r => setTimeout(r, 20)); }, oculta: async () => { oyentes.visibilitychange(); await new Promise(r => setTimeout(r, 20)); } };
}
const R = (q, x) => ({ q, hilo: [], ...x }), res = { titulo: 't', tipo: 'control', ya: 1, de: 6, n: 1, p: 'p2' };
test('lo que se hace sin sesión queda en el equipo, pasa a la cuenta al entrar y no lo ve otra persona', async () => {
  const e = equipo(1e6); e.g.guardar(R('el río Mapocho', { veo: 'a' }), res); assert.equal(e.g.leer('el río Mapocho').veo, 'a'); assert.equal(e.g.lista().length, 1);
  await e.entra('ana'); assert.equal(e.g.lista().length, 1); assert.equal(Object.keys(e.servidor.ana).length, 1);
  await e.entra(''); assert.equal(e.g.lista().length, 0); assert.equal(e.g.leer('el río Mapocho'), null); assert.ok(e.g.ajena('el río Mapocho'));
  await e.entra('beto'); assert.equal(e.g.lista().length, 0); assert.equal(e.g.leer('el río Mapocho'), null); assert.equal(e.servidor.beto, undefined);
});
test('con sesión, un cambio sube al salir de la pestaña, y borrar lo quita también de la cuenta', async () => {
  const e = equipo(1e6); await e.entra('ana'); const r = R('las pensiones'); e.g.guardar(r, res); assert.equal(e.servidor.ana && Object.keys(e.servidor.ana).length || 0, 0); await e.oculta(); assert.equal(Object.keys(e.servidor.ana).length, 1);
  r.veo = 'nuevo'; e.g.guardar(r, res); await e.oculta(); assert.match(Object.values(e.servidor.ana)[0].datos, /nuevo/);
  e.g.borrar(e.g.lista()[0].k); await e.oculta(); assert.equal(Object.keys(e.servidor.ana).length, 0); assert.equal(e.g.lista().length, 0);
});
test('si el equipo se llena, primero se suelta lo que ya está en la cuenta', async () => {
  const e = equipo(9000); await e.entra('ana'); const lleno = 'x'.repeat(2500);
  for (let i = 0; i < 5; i++) { e.g.guardar(R('pregunta número ' + i, { veo: lleno }), res); await e.oculta(); }
  assert.equal(e.g.lista().length, 5); assert.ok(e.g.leer('pregunta número 4')); assert.equal(e.g.leer('pregunta número 0'), null); assert.equal((await e.g.traer('pregunta número 0')).veo, lleno);
});
test('el servidor revisa lo que guarda y cada consulta lleva al usuario', () => {
  const b = { q: 'el río Mapocho', ts: Date.now(), titulo: 'x'.repeat(300), ya: '3', datos: JSON.stringify({ q: 'el río Mapocho' }) }, v = G.validar('qabc1234', b);
  assert.equal(v.titulo.length, 160); assert.equal(v.ya, 3); assert.ok(Buffer.isBuffer(v.datos));
  for (const [k, x] of [['../x', b], ['qabc1234', { ...b, datos: '{' }], ['qabc1234', { ...b, q: 'otra pregunta' }], ['qabc1234', { ...b, datos: { $gt: '' } }], ['qabc1234', { ...b, datos: 'x'.repeat(3e6 + 1) }]]) assert.throws(() => G.validar(k, x));
  const s = leer('logodemocracy-api/src/services/clio/guardado.js'); for (const l of s.match(/(Puzzle|modelo\(\))\.(find|findOne|updateOne|deleteOne|deleteMany)\(\{[^}]*/g)) assert.match(l, /userId/);
  assert.equal((leer('logodemocracy-api/src/routes/clioRoutes.js').match(/router\.\w+\('\/puzzles[^\n]*, db,/g) || []).length, 4);
});
test('el caso no reemplaza la pregunta: «abastecimiento» no sirve para «la compra de medicamentos de Cenabast»', () => {
  const nt = [['Cenabast adjudica compra de medicamentos', 'a.cl'], ['Aguas Andinas asegura abastecimiento de agua potable', 'b.cl'], ['Abastecimiento de agua: el plan de Aguas Andinas', 'c.cl']].map(([titulo, medio], i) => ({ titulo, medio, fecha: '2026-12-0' + (i + 1), url: 'https://' + medio + '/' + i }));
  const l = (H._leerCasos({ casos: [{ nombre: 'abastecimiento', titulares: ['N2', 'N3'] }, { nombre: 'Abastecimiento de Aguas Andinas', titulares: ['N2', 'N3'] }] }, nt.map((n, i) => ({ ...n, id: 'N' + (i + 1) })), 'la compra de medicamentos de Cenabast') || { casos: [] }).casos;
  assert.deepEqual(l.map(c => c.nombre), []); assert.deepEqual(PE._claveDe('la compra de medicamentos de Cenabast'), ['medicamento', 'cenabast']);
});
test('un estudio cuyo título es una dirección o un encabezado recibe un título que se entiende', () => {
  const c = PE._claveDe('las listas de espera en los hospitales'), t = 'Este informe analiza las listas de espera quirúrgicas en los hospitales públicos de Chile entre 2018 y 2024. Otra frase.';
  assert.equal(PE._tituloDe('https://x.cl/a.pdf', 'https://x.cl/doc/tp-12-listas-de-espera-en-chile-final.pdf', t, c, 'CEP'), 'Listas de espera en chile');
  assert.match(PE._tituloDe('Dios guarde a US.', 'https://x.cl/9911.pdf', t, c, 'Minsal'), /^Documento de Minsal: .*listas de espera/);
  assert.equal(PE._tituloDe('Listas de espera: diagnóstico y propuestas', 'https://x.cl/1', t, c, 'CEP'), 'Listas de espera: diagnóstico y propuestas');
  assert.equal(PE._tituloDe('RES. EX. N°1', 'https://x.cl/9911.pdf', 'Texto de otra cosa por completo.', c, 'x'), '');
});
test('la pantalla enlaza la fuente en cada pieza, da un color a cada pregunta y explica lo que hace', () => {
  const f = leer('assets/js/clio-fichas.js'); assert.equal((f.match(/original\(e\)/g) || []).length, 3); assert.match(f, /'pq-' \+ i % 7/); assert.doesNotMatch(f, /Los bordes|sessionStorage/);
  const h = leer('pages/clio.html'); assert.match(h, /clio-guardado\.js[^]*clio-fichas\.js/); assert.match(leer('assets/js/clio-app.js'), /<a class="clio-btn" href="#como">/);
  for (const a of ['js/clio-guardado.js', 'js/clio-fichas.js', 'css/clio-app.css']) assert.equal(leer('public/assets/' + a), leer('assets/' + a));
});

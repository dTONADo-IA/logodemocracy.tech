// La investigación a fondo: mismas fuentes automáticas que la rápida, y lo que se trae de ella. Sin red ni IA.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { inyectar, inyectarPaquete, cargar } = require('./_dobles');
const rutas = {}, creadas = [], router = new Proxy({}, { get: (_, m) => (p, ...h) => { if (typeof p === 'string') rutas[m + ' ' + p] = h[h.length - 1]; } });
const express = () => ({}); express.Router = () => router; inyectarPaquete('express', express); inyectarPaquete('mongoose', { connection: { readyState: 1 } });
inyectar('logodemocracy-api/src/models/ClioInvestigacion.js', { countDocuments: async () => 0, create: async o => { creadas.push(o); return { _id: '1', estado: 'borrador', pistas: [], notas: [], ...o, toObject() { return { _id: '1', estado: 'borrador', pistas: [], notas: [], ...o }; } }; } });
inyectar('logodemocracy-api/src/models/ClioUsoIA.js', { ClioUsoIA: { findOneAndUpdate: async () => null }, ClioPedido: {} }); inyectar('logodemocracy-api/src/models/ClioCache.js', {});
inyectar('logodemocracy-api/src/config/mongooseServerless.js', { mongooseServerless: () => {} }); inyectar('logodemocracy-api/src/middlewares/auth.js', { requireAuth: () => {} });
inyectar('logodemocracy-api/src/middlewares/rateLimit.js', { limitar: () => () => {}, clientIp: () => 'x', num: (v, d) => d }); inyectar('modules/presupuestoIA.js', { conPresupuesto: (o, fn) => fn() });
cargar('logodemocracy-api/src/routes/clioRoutes.js');
const guia = cargar('logodemocracy-api/src/services/clio/guia.js'), P = cargar('logodemocracy-api/src/services/clio/periodista.js'), leer = p => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');

test('cada fuente automática de la investigación a fondo tiene por dónde consultarse', () => {
  const propias = ['prensa', 'leyes', 'lobby', 'snifa', 'oficiales', 'estudios', 'pagos', 'cifras'], tema = leer('assets/js/clio-tema.js'), sitios = tema.match(/SITIO = \[([^\]]+)\]/)[1].match(/\w+/g);
  assert.deepEqual(guia.FUENTES.filter(f => f.auto && !propias.includes(f.id)).map(f => f.id).sort(), Object.keys(P.SITIOS).sort()); assert.deepEqual(sitios.slice().sort(), Object.keys(P.SITIOS).sort());
  for (const l of Object.values(P.SITIOS)) for (const d of l) assert.ok(P.OFICIALES[d], d);
  assert.deepEqual(guia.FUENTES.filter(f => !f.auto).map(f => f.id), ['datos', 'transparencia', 'justicia']); for (const f of guia.FUENTES.filter(f => !f.auto)) assert.match(f.url, /^https/);
});
test('las piezas, las sospechas y la conclusión de la rápida entran al cuaderno', async () => {
  const res = { codigo: 200, status(c) { this.codigo = c; return this; }, json(o) { this.cuerpo = o; return this; }, set() {} };
  await rutas['post /investigaciones']({ params: {}, user: { _id: 'u', name: 'Ana' }, query: {}, body: { guia: { inquietud: 'la contaminación del río', preguntas: [{ id: 'q1', texto: '¿Quién lo advirtió antes?', fuentes: ['prensa'] }] }, conclusion: 'La autoridad ya lo sabía.', notas: [{ id: 'nE1', capa: 'HECHO', texto: 'Un informe lo advirtió', url: 'https://a.cl/1', fuente: 'Medio', fecha_fuente: '2025-09-26', pregunta_id: 'q1' }, { id: 'sE1', capa: 'PREGUNTA', texto: 'Me huele raro' }, { capa: 'HECHO', texto: '' }] } }, res);
  const o = creadas[0]; assert.equal(res.codigo, 201); assert.equal(o.conclusion, 'La autoridad ya lo sabía.'); assert.deepEqual(o.notas.map(n => [n.capa, n.fecha_fuente, n.pregunta_id]), [['HECHO', '2025-09-26', 'q1'], ['PREGUNTA', null, null]]);
});
test('la portada ofrece las dos maneras de investigar y la invitación no pregunta si sobra el tiempo', () => {
  assert.match(leer('assets/js/clio-app.js'), /Investigación rápida[\s\S]{0,400}Investigación a fondo/);
  for (const f of ['clio-fichas', 'clio-rapida']) { const t = leer('assets/js/' + f + '.js'); assert.doesNotMatch(t, /una hora o más/); assert.match(t, /te apasiona/); }
});
test('los pagos se cuentan igual en las dos investigaciones', () => {
  const F = require('../../assets/js/clio-periodista.js'), l = F.piezasPagos({ url: 'https://presupuestoabierto.gob.cl/', copiado: '2026-12-29', meses: ['enero', 'febrero'], empresas: [], organismo: { nombre: 'CENTRAL NACIONAL DE ABASTECIMIENTO', anio: 2026, hasta: 2, total: 5e9, url: 'https://x.cl', proveedores: [{ nombre: 'FARMA UNO SPA', total: 3e9 }] } });
  assert.equal(l.length, 1); assert.match(l[0].que, /Farma Uno SPA \(\$3\.000 millones\)/); assert.equal(l[0].f, '2026-02-28');
});
test('el balance no puede contar mal las piezas ni llamar oficial a una noticia', () => {
  const I = P._inventario([{ clase: 'prensa', medio: 'ciperchile.cl' }, { clase: 'prensa', medio: 'df.cl' }, { clase: 'oficial', medio: 'SMA' }]);
  assert.deepEqual([I.oficial, I.noticia, I.medios], [1, 2, ['SMA']]);
});

// El 1 de enero de 2027 esta dirección se cayó en el sitio publicado: las pruebas miraban la lista de fuentes, pero no la ruta que la entrega.
const pedir = async (ruta, req) => { const res = { codigo: 200, status(c) { this.codigo = c; return this; }, json(o) { this.cuerpo = JSON.parse(JSON.stringify(o)); return this; }, set() {} }; await rutas[ruta]({ params: {}, query: {}, headers: {}, socket: {}, get: () => '', ...req }, res); return res; };
test('la ruta de la guía responde de verdad, con Chile y los demás países', async () => {
  const r = await pedir('get /guia'); assert.equal(r.codigo, 200); assert.deepEqual(r.cuerpo.fuentes, guia.FUENTES); assert.equal(Object.keys(r.cuerpo.paises).length, 14);
  for (const [p, x] of Object.entries(r.cuerpo.paises)) { assert.ok(x.fuentes.filter(f => f.auto).length >= 7, p); assert.ok(x.preguntas.length >= 5, p); }
});
test('la ruta de la prensa responde de verdad en cada país, con sus palabras', async () => {
  const Pr = require('../../logodemocracy-api/src/services/clio/prensa'), Pais = require('../../logodemocracy-api/src/services/clio/pais'), antes = Pr.buscarPrensa, vistos = {};
  try { for (const p of ['', ...Object.keys((await pedir('get /guia')).cuerpo.paises)]) { Pr.buscarPrensa = async b => { vistos[p] = b.terminos; return { articulos: [] }; };
    const r = await new Promise((ok, mal) => Pais.medio({ get: h => (h === 'x-clio-pais' ? p : ''), method: 'GET' }, { set() {} }, () => pedir('get /prensa', { query: { q: 'agua, río', fecha: '2026-10-01', dias: '45' } }).then(ok, mal))); assert.equal(r.codigo, 200, p + JSON.stringify(r.cuerpo)); assert.ok(vistos[p].length, p); } } finally { Pr.buscarPrensa = antes; }
  assert.equal(vistos[''].length, 2); assert.match(vistos.BR.join(' '), /rio|água/i);
});

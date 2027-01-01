// Clío en Perú, Ecuador, Colombia, Uruguay, Paraguay y Venezuela. Sin red: las respuestas copian la forma de las reales, con empresas inventadas.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '../..'), S = R + '/logodemocracy-api/src/services/clio/'; require('./_dobles');
require('../../logodemocracy-api/src/services/clio/enlace').leer = async () => { throw new Error('sin red'); };   // sin red: ninguna prueba abre páginas de verdad
const Pq = require(R + '/assets/js/clio-paquetes'), Pais = require(S + 'pais'), Pe = require(S + 'periodista'), Da = require(S + 'datosTema'), Su = require(S + 'sudamerica'), { _tokens } = require(S + 'buscador'), leer = f => fs.readFileSync(path.join(R, f), 'utf8');
const conRed = async (f, hacer) => { const antes = global.fetch; global.fetch = f; try { return await hacer(); } finally { global.fetch = antes; } }, hoy = '2027-01-01', clave = q => [...new Set(_tokens(q))], ok = d => ({ ok: true, status: 200, json: async () => d, text: async () => JSON.stringify(d) });

test('los seis países están, con su nombre y su aviso de lo que falta', () => {
  for (const [id, n] of Object.entries({ PE: 'Perú', EC: 'Ecuador', CO: 'Colombia', UY: 'Uruguay', PY: 'Paraguay', VE: 'Venezuela' })) { const x = Pq.de(id); assert.equal(x.nombre, n); assert.equal(Pq.enTexto(`el agua (${n})`), id); }
  // Lo que no se pudo comprobar no se promete.
  const Al = require('../../assets/js/clio-alcance'); for (const id of ['PE', 'EC', 'UY']) assert.doesNotMatch(Al.de(id).si.join(' '), /registro|proyectos de ley/); for (const id of ['CO', 'PY']) assert.match(Al.de(id).si.join(' '), /registro nacional de contratos/);
  const h = leer('pages/clio.html'); assert.ok(h.indexOf('clio-paquetes-sur.js') > 0 && h.indexOf('clio-paquetes-sur.js') < h.indexOf('clio-paquetes.js')); assert.equal(leer('assets/js/clio-paquetes-sur.js'), leer('public/assets/js/clio-paquetes-sur.js'));
});
test('en el navegador se suman igual que en el servidor', () => {
  const vm = require('vm'), w = {}; w.window = w; vm.createContext(w); vm.runInContext(leer('assets/js/clio-paquetes-sur.js'), w); vm.runInContext(leer('assets/js/clio-paquetes-en.js'), w); vm.runInContext(leer('assets/js/clio-paquetes.js'), w); assert.deepEqual([...w.ClioPaquetes.IDS], Pq.IDS); assert.equal(Pq.IDS.length, 14);
});
test('infobae y los diarios regionales cuentan solo su país', () => {
  const c = (p, u) => { const x = Pq.de(p); return !x.fuera.test(u); }; assert.ok(c('PE', 'https://www.infobae.com/peru/2026/a')); assert.ok(!c('PE', 'https://www.infobae.com/colombia/2026/a')); assert.ok(!c('CO', 'https://www.infobae.com/peru/2026/a')); assert.ok(c('VE', 'https://www.infobae.com/venezuela/2026/a')); assert.ok(!c('PE', 'https://elcomercio.pe/mundo/actualidad/a')); assert.ok(c('EC', 'https://www.elcomercio.com/actualidad/ecuador/a'));
});
const SECOP = (o = {}) => ({ nombre_entidad: 'DEPARTAMENTO DEL META', ciudad: 'Villavicencio', proveedor_adjudicado: 'ALIMENTOS DEL LLANO SAS', valor_del_contrato: '118289241370', fecha_de_firma: '2025-05-14T17:05:52.844', estado_contrato: 'terminado', objeto_del_contrato: 'PRESTACION DEL SERVICIO PARA EL PROGRAMA DE ALIMENTACION ESCOLAR EN ESTABLECIMIENTOS OFICIALES', urlproceso: { url: 'https://community.secop.gov.co/Public/Tendering/OpportunityDetail/Index?noticeUID=CO1.NTC.1' }, ...o });
test('Colombia: el contrato dice quién, a quién y cuánto, y una persona no se nombra', async () => {
  const urls = [], d = await conRed(async u => { urls.push(decodeURIComponent(String(u))); return ok([SECOP(), SECOP({ proveedor_adjudicado: 'ROSA INES PRUEBA SA PINTO', valor_del_contrato: '9390882' }), SECOP({ proveedor_adjudicado: 'OTRA SAS', estado_contrato: 'Cancelado' }), SECOP({ proveedor_adjudicado: 'VIAS SAS', objeto_del_contrato: 'PAVIMENTACION DE LA VIA' })]); }, () => Su.registros('CO', { q: 'la alimentación escolar', puzzle: 'dinero', clave: clave('la alimentación escolar'), hoy }));
  assert.deepEqual(d.map(x => x.titulo), ['Departamento del Meta (Villavicencio) contrató a Alimentos del Llano SAS por 118.289 millones de pesos colombianos', 'Departamento del Meta (Villavicencio) firmó un contrato por 9,4 millones de pesos colombianos']);
  assert.equal(d[0].clase, 'registro'); assert.match(d[0].porque, /no cuánto se pagó/); assert.ok(!JSON.stringify(d).includes('ROSA')); assert.equal(urls.length, 2); assert.ok(urls.every(u => !/representante|documento_proveedor/.test(u)));
});
test('Paraguay: el monto y la página salen de la ficha de la adjudicación', async () => {
  const d = await conRed(async u => ok(/search\/processes/.test(u) ? { records: [{ compiledRelease: { buyer: { name: 'Gobierno Departamental de Caazapá (CAAZAPÁ)' }, tender: { title: 'LPN 11/2024 CONTRATACION DE ALIMENTACION ESCOLAR' }, awards: [{ id: '1efe86ce-06c7' }] } }, { compiledRelease: { tender: { title: 'COMPRA DE SILLAS' }, awards: [{ id: '2aaaaa' }] } }, { compiledRelease: { tender: { title: 'ALIMENTACION ESCOLAR SIN ADJUDICAR' } } }] } : { awards: [{ status: 'active', date: '2025-01-29T00:00:00-04:00', value: { amount: 150082392660, currency: 'PYG' }, suppliers: [{ name: 'COMIDAS DE PRUEBA S.A.' }], documents: [{ url: 'https://www.contrataciones.gov.py/api/x/download' }, { format: 'text/html', url: 'https://www.contrataciones.gov.py/licitaciones/adjudicacion/1/resumen-adjudicacion.html' }] }] }), () => Su.registros('PY', { q: 'la alimentación escolar', puzzle: 'dinero', clave: clave('la alimentación escolar'), hoy }));
  assert.equal(d.length, 1); assert.equal(d[0].titulo, 'Gobierno Departamental de Caazapá contrató a Comidas de Prueba S.A. por 150.082 millones de guaraníes'); assert.match(d[0].url, /resumen-adjudicacion\.html$/); assert.equal(d[0].fecha, '2025-01-29');
});
test('si un registro cambia de forma, no responde o no corresponde, no aparece nada inventado', async () => {
  const p = { q: 'la compra de medicinas', clave: clave('la compra de medicinas'), hoy };
  for (const id of ['CO', 'PY', 'EC', 'PE']) { for (const r of [async () => { throw new Error('caída'); }, async () => ok({}), async () => ok([{}]), async () => ok({ data: [{}], records: [{}] }), async () => ok({ data: { proyectos: [{}] } }), async () => ({ ok: false, status: 403, json: async () => ({}) })]) assert.deepEqual(await conRed(r, () => Su.registros(id, { ...p, puzzle: 'dinero' })), [], id); }
  assert.deepEqual(await conRed(async () => { throw new Error('no debe preguntar'); }, () => Su.registros('VE', { ...p, puzzle: 'dinero' })), []); assert.deepEqual(await Su.registros('CO', { ...p, puzzle: 'control' }), []);
});
test('la búsqueda en Colombia junta su registro con sus sitios', async () => {
  process.env.TAVILY_API_KEY = 'x'; const r = await conRed(async u => { if (/datos\.gov\.co/.test(u)) return ok([SECOP()]); if (/tavily/.test(u)) return ok({ results: [] }); throw new Error('sin red'); }, () => Pais.en('CO', () => Pe.buscar({ tipo: 'base', puzzle: 'dinero', pregunta: 'la alimentación escolar', caso: 'la alimentación escolar' }, { hoy })));
  assert.equal(r.docs.length, 1); assert.equal(r.docs[0].medio, 'SECOP II, registro nacional de contratos');
});
test('el desempleo de cada país, y nada si la cifra es vieja', async () => {
  const pide = (p, d) => conRed(async () => ok(d), () => Pais.en(p, () => Da.datos({ datos: ['desempleo'] }, { hoy }))), bm = l => [{}, l.map(([date, value]) => ({ date, value }))];
  assert.equal((await pide('PE', { periods: [{ name: 'Nov.2025', values: ['5.92567917868739'] }, { name: 'Set.2026', values: ['4.37'] }, { name: 'Nov.2026', values: ['3.92543689320388'] }] })).datos[0].que, 'El desempleo en Lima Metropolitana era de 3,9 % en los tres meses terminados en noviembre de 2026, y de 5,9 % un año antes');
  assert.equal((await pide('CO', bm([['2025', 8.428], ['2024', 9.619]]))).datos[0].que, 'El desempleo en Colombia fue de 8,4 % en 2025, y de 9,6 % en 2024');
  const v = await pide('VE', bm([['2020', 7.526], ['2017', 5.045]])); assert.deepEqual([v.datos.length, v.vencidos], [0, ['desempleo']]);
});
test('un instituto de investigación dentro de un sitio del gobierno cuenta como estudio', async () => {
  process.env.TAVILY_API_KEY = 'x'; const t = 'El mercurio en los peces de la Amazonía peruana. Este estudio midió el mercurio en los peces de la Amazonía entre 2022 y 2024. Las muestras de mercurio en peces superaron el límite en la mitad de los puntos de la Amazonía. Metodología: muestreo. Resultados: 120 peces.';
  const r = await conRed(async u => { if (!/tavily/.test(u)) throw new Error('sin red'); return ok({ results: [{ url: 'https://repositorio.iiap.gob.pe/estudio-mercurio', title: 'Estudio del mercurio en los peces de la Amazonía peruana', published_date: '2025-05-02', content: t, raw_content: t }] }); }, () => Pais.en('PE', () => Pe.buscar({ tipo: 'estudio', puzzle: 'control', pregunta: 'el mercurio en los peces de la Amazonía', caso: 'el mercurio en los peces de la Amazonía' }, { hoy })));
  assert.equal(r.docs[0].medio, 'Instituto de Investigaciones de la Amazonía Peruana'); assert.equal(r.docs[0].clase, 'estudio');
});

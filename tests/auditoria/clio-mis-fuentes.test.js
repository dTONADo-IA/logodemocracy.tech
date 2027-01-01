// Clío: las fuentes de cada persona, las propuestas y la clave propia de búsqueda. Y las piezas ajenas que ya no pasan. Sin red: todo inventado.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '../..'), S = R + '/logodemocracy-api/src/services/clio/'; require('./_dobles');
require('../../logodemocracy-api/src/services/clio/enlace').leer = async () => { throw new Error('sin red'); };   // sin red: ninguna prueba abre páginas de verdad
const Mias = require(S + 'mias'), Lugar = require(S + 'lugar'), Pais = require(S + 'pais'), Pe = require(S + 'periodista'), Su = require(S + 'sudamerica'), { _tokens } = require(S + 'buscador'), leer = f => fs.readFileSync(path.join(R, f), 'utf8'), hoy = '2027-01-01';
const conRed = async (f, hacer) => { const antes = global.fetch; global.fetch = f; try { return await hacer(); } finally { global.fetch = antes; } }, ok = d => ({ ok: true, status: 200, json: async () => d, text: async () => JSON.stringify(d) });
const tavily = l => async u => { if (/tavily/.test(u)) return ok({ results: l }); throw new Error('sin red'); }, res = (url, title, content, f) => ({ url, title, content, raw_content: content, published_date: f });
const buscar = (pais, b, l) => { process.env.TAVILY_API_KEY = 'x'; return conRed(tavily(l), () => (pais ? Pais.en(pais, () => Pe.buscar(b, { hoy })) : Pe.buscar(b, { hoy }))); };
const LARGO = ' Se tomaron muestras durante el año y se compararon con la norma vigente para saber si se cumple.';

test('una pieza de otro país no pasa, aunque venga de un sitio compartido', async () => {
  const T = 'la alimentación escolar'.replace('la ', ''), r = await buscar('PY', { tipo: 'estudio', puzzle: 'dinero', pregunta: 'la alimentación escolar', caso: 'la alimentación escolar' }, [
    res('https://www.scielo.org/a', 'Consumo de alimentos en la alimentación escolar de niños ecuatorianos', 'Este estudio midió la alimentación escolar de niños ecuatorianos en Ecuador. Metodología: muestreo.' + LARGO, '2024-02-02'),
    res('https://www.scielo.org/b', 'Menús de la alimentación escolar en escuelas públicas', 'Este estudio midió la alimentación escolar en escuelas públicas de Paraguay, en Asunción. Metodología: muestreo.' + LARGO, '2023-02-02')]);
  assert.deepEqual(r.docs.map(d => d.url), ['https://www.scielo.org/b'], T);
  assert.equal(Lugar.ajena({ titulo: 'Repsol, empresa española, y el derrame', texto: 'En Perú, la costa peruana sigue con petróleo. El Estado de Perú multó a la empresa española.', pregunta: 'el derrame', pais: 'PE' }), false);
  assert.equal(Lugar.ajena({ titulo: 'Migración de Venezuela', texto: 'Venezuela', pregunta: 'los migrantes de Venezuela', pais: 'PE' }), false);   // preguntó por ese país
});
test('el río Bogotá no es el aire de Bogotá', async () => {
  const r = await buscar('CO', { tipo: 'estudio', puzzle: 'control', pregunta: 'la contaminación del río Bogotá', caso: 'la contaminación del río Bogotá' }, [
    res('https://repositorio.unal.edu.co/aire', 'Contaminación por material particulado en Bogotá', 'Este estudio midió la contaminación por material particulado en el aire de Bogotá, Colombia. Metodología: estaciones.' + LARGO, '2016-02-02'),
    res('https://repositorio.unal.edu.co/rio', 'Metales pesados en la cuenca alta', 'Este estudio midió la contaminación por metales en el río Bogotá, en Colombia. Metodología: muestras.' + LARGO, '2019-02-02')]);
  assert.deepEqual(r.docs.map(d => d.url), ['https://repositorio.unal.edu.co/rio']);
  const a = Lugar.accidente('la contaminación del río Coca'); assert.ok(Lugar.nombraAccidente('en los ríos Napo y Coca', a)); assert.ok(!Lugar.nombraAccidente('en la ciudad de El Coca', a)); assert.equal(Lugar.accidente('la compra de medicamentos'), null);
});
test('el año que viene no es la fecha de un documento', async () => {
  const doc = (t, f) => buscar('DO', { tipo: 'base', puzzle: 'dinero', pregunta: 'la compra de medicamentos para hospitales', caso: 'la compra de medicamentos para hospitales' }, [res('https://presidencia.gob.do/noticias/promese', 'Promese inicia la licitación de medicamentos para hospitales', t, f)]);
  let r = await doc('1 de enero de 2027. La compra de medicamentos para hospitales de República Dominicana comenzó en 2026 y abastecerá a los hospitales durante 2027, según Promese.' + LARGO, hoy); assert.equal(r.docs[0].fecha, '2026-01-01'); assert.equal(r.docs[0].anio, true);
  r = await doc('El 17 de noviembre de 2026 comenzó la compra de medicamentos para hospitales de República Dominicana, que abastecerá a los hospitales durante 2027.' + LARGO); assert.equal(r.docs[0].fecha, '2026-11-17');
});
test('mi fuente se busca, lleva su marca y nunca pasa por oficial', async () => {
  const pedidos = [], b = { tipo: 'base', puzzle: 'control', pregunta: 'la contaminación del río Claro', caso: 'la contaminación del río Claro' }, P = res('https://www.archivoprueba.org/rio', 'La contaminación del río Claro en documentos', 'La contaminación del río Claro aparece en tres documentos de 2025. El 3 de marzo de 2025 se tomaron muestras del río Claro.' + LARGO, '2025-03-03');
  process.env.TAVILY_API_KEY = 'x'; const red = async (u, o) => { if (!/tavily/.test(u)) throw new Error('sin red'); const d = JSON.parse(o.body).include_domains; pedidos.push(d); return ok({ results: d.includes('archivoprueba.org') ? [P] : [] }); };
  const ir = x => conRed(red, () => new Promise((si, no) => Mias.con(x, () => Pe.buscar(b, { hoy }).then(si, no))));
  let r = await ir({ suyas: [{ dominio: 'archivoprueba.org', nombre: 'Archivo de Prueba', clase: 'oficial' }] }); assert.equal(r.docs.length, 1); assert.equal(r.docs[0].clase, 'ong'); assert.equal(r.docs[0].medio, 'Archivo de Prueba (fuente agregada por la persona)'); assert.ok(r.docs[0].tuya); assert.ok(pedidos.some(d => d.length === 1 && d[0] === 'archivoprueba.org'));
  r = await ir({ comunes: [{ dominio: 'archivoprueba.org', nombre: 'Archivo de Prueba', clase: 'oficial' }] }); assert.equal(r.docs[0].clase, 'oficial'); assert.equal(r.docs[0].medio, 'Archivo de Prueba'); assert.match(r.docs[0].porque, /revisada/);
  // Terminada la solicitud, la fuente de una persona no existe para nadie más.
  pedidos.length = 0; r = await conRed(red, () => Pe.buscar(b, { hoy })); assert.equal(r.docs.length, 0); assert.ok(!pedidos.flat().includes('archivoprueba.org')); assert.equal(Mias.fuente('archivoprueba.org'), null);
});
test('qué sitio se puede agregar', () => {
  assert.equal(Mias.dominioDe('https://www.Ejemplo-Real.org/algo?x=1'), 'ejemplo-real.org'); for (const s of ['facebook.com/pagina', 'x.com', 'https://algo.blogspot.com', 'youtu.be/abc', 'docs.google.com']) assert.throws(() => Mias.dominioDe(s), /cualquiera/, s);
  for (const s of ['', 'hola', 'localhost', 'http://192.168.0.1', 'interno.local', 'a@b']) assert.throws(() => Mias.dominioDe(s), undefined, s);
  assert.match(Mias.yaEsta('bcn.cl', 'CL'), /Biblioteca/); assert.ok(Mias.yaEsta('repositorio.uchile.cl', 'CL')); assert.equal(Mias.yaEsta('nuevo.gob.pe', 'PE'), ''); assert.throws(() => Mias.revisar({ sitio: 'nuevositio.org', clase: 'otra' }, 'CL'), /tipo/); assert.deepEqual(Mias.PROPONE, ['oficial', 'estudio', 'ong']);
});
test('mi clave de búsqueda: si falla, sigue la de la plataforma, y nunca queda a la vista', async () => {
  process.env.TAVILY_API_KEY = 'plataforma'; const usadas = []; let contada = 0;
  const red = async (u, o) => { const k = o.headers.Authorization; usadas.push(k); return k === 'Bearer tvly-mia' ? { ok: false, status: 432, json: async () => ({}) } : ok({ results: [] }); };
  const ir = (x, f) => conRed(red, () => new Promise((si, no) => Mias.con(x, () => f().then(si, no))));
  const r = await ir({ clave: 'tvly-mia', comun: async () => { contada++; return true; } }, () => Mias.pedirTavily('https://api.tavily.com/search', {})); assert.ok(r.ok); assert.deepEqual(usadas, ['Bearer tvly-mia', 'Bearer plataforma']); assert.equal(contada, 1);
  const t = leer('logodemocracy-api/src/services/userTavilyKey.js'), rutas = leer('logodemocracy-api/src/routes/clavePropiaRoutes.js'); assert.match(t, /encrypt\(k\)/); assert.ok(!/console/.test(t + leer('logodemocracy-api/src/services/clio/mias.js'))); assert.match(rutas, /router\.use\(requireAuth\)[^]*\/tavily/); assert.ok(!/getForUser/.test(rutas)); assert.match(leer('logodemocracy-api/src/models/User.js'), /personalTavilyKey: \{\s+ciphertext: \{ type: String, select: false \},\s+iv: \{ type: String, select: false \},\s+authTag: \{ type: String, select: false \}/);
});
test('las rutas: cada quien ve lo suyo, la prensa no se propone y decide quien revisa', () => {
  const t = leer('logodemocracy-api/src/routes/clioRoutes.js'); for (const x of [".get('/fuentes', db,", ".post('/fuentes', db,", ".delete('/fuentes/:id', db,", ".post('/fuentes/:id/proponer', db,"]) assert.ok(t.includes(x), x);
  assert.ok(!t.includes("'/propuestas"), 'lo propuesto se decide solo en el Taller, donde queda el rastro'); for (const x of ["get('/taller/bandeja'", "get('/taller/bandeja/:n'", "post('/taller/bandeja/:n/preparar'", "post('/taller/bandeja/:n/decidir'", "post('/taller/bandeja/:n/hecha'"]) assert.ok(t.includes(x + ', db, soloRevisor'), x); assert.equal((t.match(/_id: req\.params\.id, userId: req\.user\._id \}\)/g) || []).length >= 2, true); assert.match(t, /La prensa|medios de prensa quedan en tu lista/);
  const f = leer('pages/clio-fuentes.html'); assert.match(f, /No se decide por cantidad de votos/); assert.match(f, /Corrige sus errores/); assert.ok(leer('pages/clio.html').indexOf('clio-mias.js') < leer('pages/clio.html').indexOf('clio-app.js')); assert.equal(leer('assets/js/clio-mias.js'), leer('public/assets/js/clio-mias.js'));
});
test('proyectos de ley de Perú y Paraguay: solo los del tema, con su enlace', async () => {
  const clave = q => [...new Set(_tokens(q))], p = q => ({ q, clave: clave(q), hoy, puzzle: 'control' }); Su._olvidar();
  let d = await conRed(async (u, o) => { assert.match(u, /^https:\/\/api\.congreso\.gob\.pe\//); const b = JSON.parse(o.body); assert.equal(b.pageSize, 50); if (b.perParId !== 2026) return ok({ data: { proyectos: b.rowStart || b.palabras ? [{ proyectoLey: '14000/2025-CR', pleyNum: 14000, fecPresentacion: '2026-06-01', titulo: 'LEY SOBRE LOS PEAJES' }] : [] } }); return ok({ data: { proyectos: [{ proyectoLey: '00471-2026-2031-CD', pleyNum: 471, fecPresentacion: '2026-09-15T00:00:00', titulo: 'LEY QUE ABASTECE DE MEDICAMENTOS A LOS HOSPITALES' }, { proyectoLey: '00472-2026-2031-CD', pleyNum: 472, fecPresentacion: '2026-09-16', titulo: 'Ley que declara el día del café' }] } }); }, () => Su.registros('PE', p('medicamentos en hospitales')));
  assert.equal(d.length, 1); assert.match(d[0].url, /#\/diputados\/expediente\/2026\/471$/); assert.match(d[0].porque, /no lo que se aprobó/);
  const item = (o = {}) => ({ idProyecto: 140001, acapite: '"QUE ESTABLECE LA ALIMENTACIÓN ESCOLAR SALUDABLE"', tipoProyecto: 'PROYECTO DE LEY', expedienteCamara: 'S-2690001', fechaIngresoExpediente: '03/11/2026', ...o });
  d = await conRed(async u => ok(/offset=1&/.test(u) ? [item(), item({ idProyecto: 140002, tipoProyecto: 'PEDIDO DE INFORME' }), item({ idProyecto: 140003, acapite: 'QUE MODIFICA EL CÓDIGO PENAL' })] : []), () => Su.registros('PY', p('la alimentación escolar')));
  assert.equal(d.length, 1); assert.equal(d[0].fecha, '2026-11-03'); assert.match(d[0].url, /expediente\/140001$/);
  Su._olvidar(); for (const id of ['PE', 'PY']) assert.deepEqual(await conRed(async () => { throw new Error('caída'); }, () => Su.registros(id, p('la alimentación escolar'))), []);
});

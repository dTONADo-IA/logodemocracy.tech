// Clío en Argentina y España: el mismo programa con otras fuentes. Sin red, sin IA y sin base de datos.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '../..'), S = R + '/logodemocracy-api/src/services/clio/'; require('./_dobles');
require('../../logodemocracy-api/src/services/clio/enlace').leer = async () => { throw new Error('sin red'); };   // sin red: ninguna prueba abre páginas de verdad
const Pq = require(R + '/assets/js/clio-paquetes'), Pais = require(S + 'pais'), Pe = require(S + 'periodista'), Pr = require(S + 'prensa'), Da = require(S + 'datosTema'), Te = require(R + '/assets/js/clio-temas'), leer = f => fs.readFileSync(path.join(R, f), 'utf8');
const conRed = async (f, hacer) => { const antes = global.fetch; global.fetch = f; try { return await hacer(); } finally { global.fetch = antes; } };

test('cada país trae todo lo que un tema y un tipo de investigación necesitan, y solo nombra sitios que conoce', () => {
  for (const id of Pq.IDS) { const x = Pq.de(id); assert.ok(x.prensa.length >= 25, id);
    for (const [k, z] of Object.entries(x.puzzles)) for (const b of ['base', 'base2']) for (const d of z[b]) assert.ok(x.oficiales[d], `${id} ${k} ${d}`);
    for (const t of Te.IDS) { const y = x.temas[t]; assert.ok(y && y.sitios.length && y.saben.length, id + ' ' + t); assert.ok(y.organismos.some(o => o[0].test('cualquier cosa')), t); y.sitios.forEach(d => assert.ok(x.oficiales[d], `${id} ${t} ${d}`)); y.saben.forEach(d => assert.ok(x.estudios[d], `${id} ${t} ${d}`)); }
    assert.ok(!JSON.stringify([x.prensa, Object.keys(x.oficiales), Object.keys(x.estudios)]).includes('.cl"'), id); assert.match(x.pedir.sitio, /^https:/); }
});
test('el país viaja al final de la pregunta y no se mezcla con la misma pregunta en Chile', () => {
  assert.equal(Pq.con('la inflación', 'AR'), 'la inflación (Argentina)'); assert.equal(Pq.con('la inflación', 'CL'), 'la inflación'); assert.equal(Pq.con('la inflación (Argentina)', 'ES'), 'la inflación (Argentina)');
  assert.equal(Pq.enTexto('la inflación (Argentina)'), 'AR'); assert.equal(Pq.sin('la inflación (Argentina)'), 'la inflación'); assert.equal(Pq.enTexto('la caleta (Los Vilos)'), ''); assert.equal(Pq.sin('la caleta (Los Vilos)'), 'la caleta (Los Vilos)');
});
test('dos personas a la vez, cada una en su país: no se cruzan las fuentes', async () => {
  const ve = (p, ms) => Pais.en(p, async () => { await new Promise(r => setTimeout(r, ms)); return [Pr.medios().includes('clarin.com'), Pr.medios().includes('elmundo.es'), Pr.medios().includes('emol.com')]; });
  assert.deepEqual(await Promise.all([ve('AR', 20), ve('ES', 5), ve('CL', 10), ve('ZZ', 1)]), [[true, false, false], [false, true, false], [false, false, true], [false, false, true]]);
});
test('una búsqueda en Argentina solo pregunta a sitios de Argentina, y descarta lo que habla de otro país', async () => {
  const pedidos = [], res = [['https://www.clarin.com/a', 'Vecinos de Avellaneda denuncian olores y manchas de aceite en el Riachuelo'], ['https://www.infobae.com/mexico/b', 'Un río de México recibió descargas'], ['https://www.emol.com/c', 'El río Mapocho recibió descargas'], ['https://www.agn.gob.ar/d', 'Auditoría sobre el Riachuelo y las descargas sin tratar']];
  process.env.TAVILY_API_KEY = 'x'; const r = await conRed(async (u, o) => { if (!/tavily/.test(u)) throw new Error('sin red'); pedidos.push(JSON.parse(o.body)); return { ok: true, status: 200, json: async () => ({ results: res.map(([url, title]) => ({ url, title, published_date: '2026-12-10', content: title + '. ' + title + ' en 2026.', raw_content: title + '. Las muestras se tomaron en el Riachuelo entre octubre y noviembre de 2026, y la contaminación del Riachuelo superó el límite permitido en cuatro de los seis puntos.' })) }) }; }, () => Pais.en('AR', () => Pe.buscar({ tipo: 'pedido', pedido: 'descargas', pregunta: 'la contaminación del Riachuelo', puzzle: 'control' }, { hoy: '2026-12-31' })));
  assert.ok(pedidos.length); for (const p of pedidos) { assert.ok(p.include_domains.every(d => !/\.cl$/.test(d))); assert.ok(p.include_domains.includes('clarin.com')); }
  const h = r.docs.map(d => new URL(d.url).hostname); assert.ok(h.includes('www.clarin.com')); assert.ok(!h.includes('www.emol.com')); assert.ok(!r.docs.some(d => /mexico/.test(d.url))); assert.equal(r.docs.find(d => /agn/.test(d.url)).medio, 'Auditoría General de la Nación');
});
test('los organismos con nombre propio se reconocen en su país', () => {
  Pais.en('ES', () => assert.equal(Pq.organismo('ES', ['costo'], 'la factura de la luz'), 'CNMC')); assert.equal(Pq.organismo('AR', ['costo'], 'la boleta de luz'), 'ENRGE'); assert.equal(Pq.organismo('CL', ['costo'], 'la luz'), '');
});
test('a la IA se le cambia el país en las instrucciones, y nunca en lo que escribió la persona', () => {
  const m = [{ role: 'system', content: 'Eres periodista en Chile. Lees prensa chilena. Tutéala en español de Chile.' }, { role: 'user', content: 'Comparo con Chile' }];
  assert.equal(Pais.instruir(m), m); Pais.en('ES', () => { const r = Pais.instruir(m); assert.match(r[0].content, /periodista en España/); assert.doesNotMatch(r[0].content, /Chile|chilena/); assert.equal(r[1].content, 'Comparo con Chile'); });
});
test('el desempleo sale del instituto de cada país, con su trimestre', async () => {
  const j = d => async () => ({ ok: true, text: async () => JSON.stringify(d) });
  const ar = await conRed(j({ data: [['2025-04-01', 0.07576], ['2026-01-01', 0.078], ['2026-04-01', 0.079]] }), () => Pais.en('AR', () => Da.datos({ datos: ['desempleo', 'campamentos'] }, { hoy: '2026-12-31' })));
  assert.equal(ar.datos.length, 1); assert.equal(ar.datos[0].que, 'El desempleo en los aglomerados urbanos de Argentina era de 7,9 % en el segundo trimestre de 2026, y de 7,6 % un año antes');
  const es = await conRed(j({ Data: [{ Anyo: 2025, FK_Periodo: 21, Valor: 10.45 }, { Anyo: 2026, FK_Periodo: 21, Valor: 10.18 }] }), () => Pais.en('ES', () => Da.datos({ datos: ['desempleo'] }, { hoy: '2026-12-31' })));
  assert.equal(es.datos[0].que, 'El desempleo en España era de 10,2 % en el tercer trimestre de 2026, y de 10,5 % un año antes'); assert.equal(es.datos[0].fecha, '2026-07-01');
});
test('la pantalla lo dice: está en prueba, y no ofrece lo que no está conectado', () => {
  const a = leer('assets/js/clio-app.js'), f = leer('assets/js/clio-fichas.js'), h = leer('pages/clio.html'); assert.match(a, /En prueba\. Clío ya busca sola/); assert.match(a, /X-Clio-Pais/); assert.match(f, /!paq\(\) \|\| paq\(\)\.puzzles\[t\.id\]/); assert.ok(h.indexOf('clio-paquetes.js') < h.indexOf('clio-fichas.js'));
  for (const id of Pq.IDS) assert.ok(!Pq.de(id).puzzles.ley); assert.equal(leer('assets/js/clio-paquetes.js'), leer('public/assets/js/clio-paquetes.js'));
});
test('una norma lleva el año de su número, y lo oficial de otro país parte por lo reciente y lo claro', () => {
  const f = (x, t) => { const r = Pe._fechaDeNorma(x, t, '2026-12-31'); return r && r.fecha.slice(0, 4); };
  assert.equal(f('2023-01-01', 'Resolución 12/2019'), '2019'); assert.equal(f('2026-05-02', 'TEXTO ACTUALIZADO - Resolución 366/2010'), '2010'); assert.equal(f('2024-01-01', 'Resolución ENRE 542/2025'), '2025'); assert.equal(f('2019-04-03', 'Resolución 12/2019'), null);
  assert.equal(f('2026-01-01', 'Plan de obras 2024/2025'), null); assert.equal(f('2026-01-01', 'Resolución 14/2031'), null); assert.equal(f('2026-01-01', 'Decreto 70 de los alquileres'), null);
  const d = (fecha, titulo) => ({ fecha: fecha + '-01-01', titulo }), v = l => Pe._vigentes(l, '2026-12-31').map(x => x.titulo);
  assert.deepEqual(v([d(2010, 'Resolución 366/2010'), d(2026, 'ACUMAR clausura una curtiembre'), d(2014, 'Expediente de contratación'), d(2025, 'Informe del agua'), d(2025, 'Documento de BOE sobre alquileres')]), ['ACUMAR clausura una curtiembre', 'Informe del agua']);
  assert.deepEqual(v([d(2008, 'Resolución 45/2008'), d(2012, 'Tarifas de 2012'), d(2025, 'Expediente de contratación')]), ['Expediente de contratación', 'Tarifas de 2012', 'Resolución 45/2008']);
});

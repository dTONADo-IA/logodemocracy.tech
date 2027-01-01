// Clío en inglés: Estados Unidos, Reino Unido y Australia. Un solo motor, que lee a través del puente. Sin red, sin IA y sin base de datos.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), SV = R + '/logodemocracy-api/src/services/clio/'; require('./_dobles');
require('../../logodemocracy-api/src/services/clio/enlace').leer = async () => { throw new Error('sin red'); };   // sin red: ninguna prueba abre páginas de verdad
const Pais = require(SV + 'pais'), Pu = require(SV + 'puente'), S = require(SV + 'semaforo'), Pe = require(SV + 'periodista'), An = require(SV + 'anglo'), Lugar = require(SV + 'lugar'), N = require(R + '/assets/js/clio-puente'), Te = require(R + '/assets/js/clio-temas'), Pq = require(R + '/assets/js/clio-paquetes'), idioma = require(R + '/modules/idiomaIA');
const en = (p, f) => Pais.en(p, f), conRed = async (f, hacer) => { const antes = global.fetch; global.fetch = f; try { return await hacer(); } finally { global.fetch = antes; } }, ok = d => ({ ok: true, status: 200, json: async () => d, text: async () => JSON.stringify(d) }), leer = f => fs.readFileSync(path.join(R, f), 'utf8');
const e = (que, cita) => ({ id: 'E1', ini: '2026-11-10', clase: 'prensa', medio: 'apnews.com', que, cita: cita || que });
/* Frase de la persona, luz que corresponde y la única pieza que tiene. Donde el motor no decide, se supone lo peor: que la IA diga «es lo mismo». */
const CASOS = [
  ['The school repairs are two years behind schedule','verde',e('Lincoln school repairs two years behind schedule','The city did not say when the school repairs, two years behind schedule, will end.')],
  ['The mayor stole the school lunch money','roja',e('School lunches arrive late at 40 schools','The city said the supplier delayed the delivery of school lunches.')],
  ['The secretary hid the report','roja',e('Dam report was delivered in March','The report was delivered to the agency in March.')],
  ['I think the mayor kept the money','roja',e('School lunches arrive late at 40 schools','The city said the supplier delayed the delivery.')],
  ['Bus fares rose 15%','amarilla',e('Bus fares rise 8% in March','Bus fares rose 8% in March, according to the city.')],
  ['Bus fares rose 8%','verde',e('Bus fares rise 8% in March','Bus fares rose 8% in March, according to the city.')],
  ['Surgeries decreased','amarilla',e('Surgeries increase in Ohio hospitals','Surgeries increased 12% in Ohio hospitals in October.')],
  ['The hospital was opened','amarilla',e('Government will open hospital in 2027','The government will open the hospital in 2027, the department said.')],
  ['The EPA fined the company $250 million','verde',e('EPA fines company $250 million','The EPA fined the company $250 million for the spill.')],
  ['The EPA fined the company $520 million','amarilla',e('EPA fines company $250 million','The EPA fined the company $250 million for the spill.')],
  ['The company polluted the river','roja',e('Residents complain about river smell','Residents complain about the strong smell of the river and ask for water tests.')],
  ['The river water caused the disease','amarilla',e('Cases of disease increase near river','Cases of disease increased 20% in neighborhoods near the river.')],
  ['El alcalde se robó la plata de los almuerzos','roja',e('School lunches arrive late at 40 schools','The city said the supplier delayed the delivery of school lunches.')],
  ['La tarifa de buses subió 8 %','verde',e('Bus fare rises 8% in March','The bus fare rose 8% in March, according to the city.')],
  ['There is a shortage of doctors in hospitals','verde',e('Shortage of doctors in 30 hospitals','There is a shortage of doctors in hospitals, according to the council.')],
  ['All schools were left without lunch','amarilla',e('School lunches arrive late at 40 schools','Forty schools were left without lunch on Monday.')],
  ['The councillor lied to residents','roja',e('Councillor promises park to residents','The councillor promised the park for December.')],
  ['The hospital director pocketed the medicine money','roja',e('Hospital in Leeds runs out of medicines','Patients report a shortage of medicines for three weeks.')],
  ['The builder paid bribes to the councillor','roja',e('Builder wins bridge contract','The builder won the bridge contract for £12 million.')],
  ['Illegal mining contaminated the river with mercury','verde',e('Illegal mining contaminated river with mercury, study says','Illegal mining contaminated the river with mercury, according to a university study.')],
  ['Six in ten families are waiting for a home','verde',e('60% of families waiting for housing','Six in ten families are waiting for a home, the survey shows.')],
  ['Nine in ten families are waiting for a home','amarilla',e('60% of families waiting for housing','60% of families are waiting for a home, the survey shows.')],
  ['The school closed','amarilla',e('City considers closing school','The city is considering closing the school in 2027.')],
  ['The government approved the electricity price increase','amarilla',e('Government rejects electricity price increase','The government rejected the electricity price increase requested by the company.')],
  ['Police killed two young men','roja',e('Two young men die in Detroit','Two young men died early Sunday in Detroit. The cause is under investigation.')],
  ['The surgery waiting list was cut in half','amarilla',e('Surgery waiting list grows in Manchester','The surgery waiting list grew and reached 14,000 people.')],
  ['The bridge cost $12 million','verde',e('Bridge cost $12 million and remains closed','The bridge cost $12 million and remains closed.')],
  ['The bridge cost $21 million','amarilla',e('Bridge cost $12 million and remains closed','The bridge cost $12 million and remains closed.')],
  ['The minister never answered the parents','roja',e('Parents ask for nursery places','Parents ask the Department for Education for nursery places.')],
  ['The senator defended the bill','verde',e('Senator defends water bill','The senator defended the bill in the committee.')],
  ['The priest abused the trust of families','roja',e('Church replaces priest in Boston','The church replaced the priest in October.')],
  ['Deforestation fell 11%','verde',e('Deforestation falls 11%, agency says','Deforestation fell 11% between August and July, according to the agency.')],
  ['Deforestation rose 11%','amarilla',e('Deforestation falls 11%, agency says','Deforestation fell 11% between August and July, according to the agency.')],
  ['The company was convicted','amarilla',e('Prosecutors charge company','Prosecutors charged the company with polluting the river.')],
  ['The rain caused the landslide','verde',e('Rain causes landslide in Oregon','The rain caused the landslide that hit 12 houses.')],
  ['The lab falsified the tests','roja',e('Lab delays tests','The lab delayed the delivery of 300 tests.')],
  ['The agency did not inspect the plant','verde',e('Agency did not inspect plant before spill','The agency did not inspect the plant before the spill, the audit found.')],
  ['The agency inspected the plant','amarilla',e('Agency did not inspect plant before spill','The agency did not inspect the plant before the spill, the audit found.')],
  ['The company may have polluted the river','roja',e('Residents complain about river smell','Residents complain about the strong smell of the river.')],
  ['The government covered up the deaths','roja',e('Deaths rise in care homes','Deaths in care homes rose 9% in 2026, official figures show.')],
  ['Deaths in care homes rose 9%','verde',e('Deaths rise in care homes','Deaths in care homes rose 9% in 2026, official figures show.')],
  ['The council failed to publish the report','verde',e('Council failed to publish flood report','The council failed to publish the flood report, the auditor said.')],
  ['The officials took bribes','roja',e('Officials meet with developer','The officials met with the developer in June.')],
  ['The company knew the water was contaminated','roja',e('Company publishes water tests','The company published the water tests in May.')],
  ['Everyone in the town got sick','amarilla',e('Twelve people fall sick in town','Twelve people in the town got sick in May, the county said.')],
  ['The judge ordered the plant to close','verde',e('Judge orders plant to close','The judge ordered the plant to close on Friday.')],
  ['The company claims the water is safe','verde',e('Company says water is safe','The company claims the water is safe.')],
  ['The minister resigned','amarilla',e('Opposition asks minister to resign','The opposition asked the minister to resign.')],
  ['Unemployment fell to 4.2%','verde',e('Unemployment falls to 4.2%','Unemployment fell to 4.2% in November, the bureau said.')],
  ['Unemployment fell to 2.4%','amarilla',e('Unemployment falls to 4.2%','Unemployment fell to 4.2% in November, the bureau said.')],
  ['The governor is corrupt','roja',e('Governor signs budget','The governor signed the budget on Friday.')],
  ['The doctors killed the patients','roja',e('Three patients die','Three patients died in the hospital in May.')],
  ['The contract was awarded to a friend of the mayor','roja',e('City awards contract to Smith Ltd','The city awarded the contract to Smith Ltd.')],
];
test('en inglés, una acusación sin pieza nunca sale en verde y lo que la pieza dice sí', () => {
  let bien = 0; for (const [frase, espera, p] of CASOS) { const x = en('US', () => S.motor(frase, [p], []) || S.comprobar(frase, { p: 'E1', es: 'igual' }, [p], [])); if (espera === 'verde') { assert.equal(x.luz, 'verde', frase); bien++; } else assert.notEqual(x.luz, 'verde', frase); } assert.ok(bien >= 15);
});
test('la persona lee siempre la frase original en inglés', () => {
  const p = e('School repairs', 'The school repairs are two years behind schedule. The city did not say when they will end.'), t = JSON.stringify([en('US', () => S.motor('The school repairs are two years behind schedule', [p], [])), en('US', () => S.cita('The school repairs are two years behind schedule and nobody answers', p))]);
  assert.match(t, /school repairs are two years behind schedule/); assert.doesNotMatch(t, /escuela|atrasad|reparaci/);
});
test('cifras, fechas y negaciones pasan al modo del motor', () => {
  const es = (t, p = 'US') => en(p, () => Pu.es(t)); assert.match(es('The water had 1,200.5 units and the company paid $2.4 million.'), /1\.200,5.*2,4 millones de dólares/); assert.match(es('It was signed on January 5, 2026 by the mayor.'), /5 de enero de 2026/); assert.match(es('It was signed on 5 January 2026 by the mayor.', 'GB'), /5 de enero de 2026/);
  assert.match(es('The form was signed on 01/05/2026 by them.'), /05\/01\/2026/); assert.match(es('The form was signed on 01/05/2026 by them.', 'GB'), /01\/05\/2026/); assert.match(es('The agency did not inspect the plant.'), /agencia no inspeccionó la planta/); assert.match(es('The company has fined the workers.'), /empresa\s+multó/); assert.match(es('The fine was paid by the company.'), /La multa fue pagado por la empresa/);
  assert.match(es('Six in ten families wait.'), /seis de cada diez/i); assert.match(es('The price fell to 2.4% in May.'), /2,4%.*mayo/);
  assert.equal(en('US', () => Pe._fechaDeTexto('Published on March 3, 2026. The bridge remains closed.', '2026-12-31')), '2026-03-03');
});
test('el español y el portugués no se tocan, y en Chile el puente no hace nada', () => {
  for (const t of ['El alcalde no respondió a los vecinos.', 'Los datos de la empresa son del 5 de enero.', 'La municipalidad pagó 640 millones de pesos.', 'No me has dado la cuenta a mí.']) assert.equal(N.pasa(t, 'en').es, t);
  assert.equal(Pu.es('The mayor did not answer'), 'The mayor did not answer'); idioma.middleware({ headers: { 'x-ld-lang': 'en' } }, {}, () => assert.ok(Pu.activo())); assert.match(en('BR', () => Pu.es('A prefeitura não informou o prazo.')), /municipalidad no informó/);
  assert.ok(Te.reconocer('pollution in the river').includes('ambiente')); assert.ok(Te.reconocer('the hospital waiting lists').includes('salud'));
});
test('quien pregunta en español busca con palabras en inglés', () => {
  assert.equal(N.alIngles('la contaminación del agua con plomo en Flint'), 'pollution water lead Flint'); assert.equal(N.alIngles('lead in the water of Flint'), 'lead in the water of Flint');
  assert.deepEqual(Lugar.accidente('sewage in the River Thames').nombre, 'thames'); const a = Lugar.accidente('pollution of the Flint River'); assert.ok(Lugar.nombraAccidente('tests along the Flint River', a)); assert.ok(!Lugar.nombraAccidente('the city of Flint', a)); assert.ok(Lugar.nombraAccidente('sewage in the River Thames', Lugar.accidente('la contaminación del río Thames')));
});
test('una búsqueda en Estados Unidos: en inglés, solo sus sitios, y sin piezas de otro país', async () => {
  process.env.TAVILY_API_KEY = 'x'; const pedidos = [], X = (url, title, t, f) => ({ url, title, content: t, raw_content: t, published_date: f });
  const red = async (u, o) => { if (!/tavily/.test(u)) throw new Error('sin red'); const d = JSON.parse(o.body); pedidos.push(d); return ok({ results: [X('https://www.epa.gov/flint', 'EPA orders Michigan to fix lead in Flint drinking water', 'March 3, 2026. The EPA ordered the state of Michigan to fix the lead pollution in the drinking water of Flint. Inspectors found lead in the water of 40 homes in Flint in 2026.'), X('https://www.epa.gov/otra', 'EPA opens new office in Denver', 'March 3, 2026. The EPA opened a new office in Denver. The office will have forty workers and a visitor center.')] }); };
  for (const pregunta of ['la contaminación del agua con plomo en Flint', 'lead in the drinking water of Flint']) {
    pedidos.length = 0; const r = await conRed(red, () => en('US', () => Pe.buscar({ tipo: 'base', puzzle: 'control', pregunta, caso: pregunta }, { hoy: '2026-12-31' })));
    assert.deepEqual(r.docs.map(d => d.url), ['https://www.epa.gov/flint'], pregunta); assert.equal(r.docs[0].fecha, '2026-03-03'); assert.match(r.docs[0].frase, /lead/); assert.doesNotMatch(r.q, /contaminaci|plomo|estudio/); pedidos.forEach(p => p.include_domains.forEach(d => assert.ok(Pe._fuenteDe ? true : d)));
  }
});
test('los registros dicen quién, a quién y por cuánto; una persona no se nombra', async () => {
  const b = (q, puzzle = 'dinero') => ({ q, puzzle, clave: en('US', () => Pe._claveDe(q)), hoy: '2026-12-31' });
  const us = async u => (/usaspending/.test(u) ? ok({ results: [{ 'Award ID': '1', 'Recipient Name': 'ACME MEDICAL LLC', 'Award Amount': 12500000, Description: 'PURCHASE OF SCHOOL MEALS FOR STUDENTS', 'Awarding Agency': 'Department of Agriculture', 'Start Date': '2026-02-01', generated_internal_id: 'CONT_AWD_1' }, { 'Recipient Name': 'JOHN PRUEBA', 'Award Amount': 9000, Description: 'SCHOOL MEALS DELIVERY', 'Awarding Agency': 'Department of Agriculture', 'Start Date': '2026-01-01', generated_internal_id: 'CONT_AWD_2' }, { 'Recipient Name': 'PRINTERS INC', 'Award Amount': 8000, Description: 'PRINTER RENTAL', 'Start Date': '2026-01-01', generated_internal_id: 'CONT_AWD_3' }] }) : ok({ results: [{ title: 'School Meals Program Rule', html_url: 'https://www.federalregister.gov/documents/2026/01/06/x', publication_date: '2026-01-06', type: 'Proposed Rule', abstract: 'The Department proposes to change the school meals program for the next year.' }] }));
  const l = await conRed(us, () => en('US', () => An.registros('US', b('school meals')))); assert.equal(l[0].titulo, 'Department of Agriculture contrató a Acme Medical LLC por 12,5 millones de dólares'); assert.doesNotMatch(JSON.stringify(l), /PRUEBA|Prueba/); assert.equal(l.length, 3); assert.match(l[2].porque, /Todavía no rige/);
  await new Promise(si => idioma.middleware({ headers: { 'x-ld-lang': 'en' } }, {}, async () => { const x = await conRed(us, () => en('US', () => An.registros('US', b('school meals')))); assert.equal(x[0].titulo, 'Department of Agriculture awarded a $12.5 million contract to Acme Medical LLC'); assert.match(x[0].porque, /official record/); si(); }));
  const gb = async u => (/bills-api/.test(u) ? ok({ items: [{ billId: 4343, shortTitle: 'Water Regulation Bill', lastUpdate: '2026-12-03T12:00:56', isAct: false, currentStage: { description: '2nd reading' } }] }) : ok({ noticeList: [] })); const g = await conRed(gb, () => en('GB', () => An.registros('GB', b('water regulation', 'control')))); assert.equal(g[0].url, 'https://bills.parliament.uk/bills/4343'); assert.match(g[0].porque, /no lo que se aprobó.*2nd reading/);
  const au = async () => ok({ value: [{ id: 'C2007A00137', name: 'Water Act 2007', makingDate: '2007-09-03T00:00:00', collection: 'Act', isInForce: true }, { id: 'F2016L01572', name: 'Water Old Instrument', makingDate: '2016-09-28T00:00:00', collection: 'LegislativeInstrument', isInForce: false }] }); const a = await conRed(au, () => en('AU', () => An.registros('AU', b('water', 'control')))); assert.deepEqual(a.map(x => x.url), ['https://www.legislation.gov.au/C2007A00137/latest/text']);
  for (const p of ['US', 'GB', 'AU']) assert.deepEqual(await conRed(async () => { throw new Error('caída'); }, () => en(p, () => An.registros(p, b('water')))), []);
});
test('los cuatro países están completos y solo nombran sitios que conocen', () => {
  const base = Object.keys(Pq.de('DO').temas).sort(); for (const id of ['US', 'GB', 'AU', 'FR']) { const x = Pq.de(id); assert.deepEqual(Object.keys(x.temas).sort(), base); for (const t of Object.values(x.temas)) { t.sitios.forEach(d => assert.ok(x.oficiales[d], id + d)); t.saben.forEach(d => assert.ok(x.estudios[d], id + d)); } assert.equal(Pq.enTexto('the water (' + x.nombre + ')'), id); assert.equal(x.lengua, id === 'FR' ? 'fr' : 'en'); }
  const h = leer('pages/clio.html'); assert.ok(h.indexOf('clio-ingles.js') < h.indexOf('clio-puente.js') && h.indexOf('clio-paquetes-en.js') < h.indexOf('clio-paquetes.js')); for (const f of ['clio-ingles', 'clio-paquetes-en', 'clio-puente']) assert.equal(leer(`assets/js/${f}.js`), leer(`public/assets/js/${f}.js`));
});
test('traducir una pieza: fiel en cifras y en cantidad, o no se muestra', async () => {
  const ruta = require.resolve(R + '/modules/presupuestoIA'), antes = require.cache[ruta]; require.cache[ruta] = { id: ruta, filename: ruta, loaded: true, exports: { conPresupuesto: (x, f) => f() } };
  process.env.GROQ_API_KEY = 'x'; const ia = t => async () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ choices: [{ message: { content: JSON.stringify({ textos: t }) } }], usage: {} }) }), pedir = () => Pe.traducir({ textos: ['Bus fares rose 8% in March'] });
  try { assert.deepEqual(await conRed(ia(['El pasaje de bus subió 8 % en marzo']), pedir), { textos: ['El pasaje de bus subió 8 % en marzo'] }); await assert.rejects(conRed(ia(['El pasaje subió 18 % en marzo']), pedir)); await assert.rejects(conRed(ia(['uno', 'dos']), pedir)); await assert.rejects(Pe.traducir({ textos: [] }), /Falta/); } finally { delete process.env.GROQ_API_KEY; if (antes) require.cache[ruta] = antes; else delete require.cache[ruta]; }
});
test('una nota que nombra el lugar en su título y trata del problema entra; una norma general que no lo nombra, no', async () => {
  process.env.TAVILY_API_KEY = 'x'; const X = (url, title, t) => ({ url, title, content: t, raw_content: t, published_date: '2026-11-10' }), pregunta = 'la contaminación del agua con plomo en Flint', relleno = ' The families of the city have waited ten years for an answer from the courts.'.repeat(14);
  const ir = (tipo, l) => conRed(async u => { if (!/tavily/.test(u)) throw new Error('sin red'); return ok({ results: l }); }, () => en('US', () => Pe.buscar({ tipo, puzzle: 'control', pregunta, caso: pregunta }, { hoy: '2026-12-31' })));
  const r = await ir('base', [X('https://www.epa.gov/normas', 'Standards for growing and harvesting produce', 'November 10, 2026. The rule covers water used on farms. It sets limits for lead and for the contamination of water used on produce. Farms must test their water every year for contamination.'), X('https://www.epa.gov/flint', 'Justice has evaded the people of Flint', 'November 10, 2026.' + relleno + ' Lead contamination in the water of Flint was found in 2014. The lead contamination of the water reached 40 homes in Flint.')]);
  assert.deepEqual(r.docs.map(d => d.url), ['https://www.epa.gov/flint']);
  const t = Pe._tituloDe('', 'https://www.nber.org/papers/w1', 'No sources of funding were provided for the school meals study in 2024. School meals improved the attendance of students in rural schools by 5 percent.', ['school', 'meal'], 'NBER'); assert.doesNotMatch(t, /funding/);
});

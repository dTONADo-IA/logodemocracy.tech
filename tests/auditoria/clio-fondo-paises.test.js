// La investigación a fondo busca sola en todos los países conectados, con fuentes de ese país y sin mezclar las de Chile. Sin red ni IA.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), leer = f => fs.readFileSync(path.join(R, f), 'utf8');
const guia = require('../../logodemocracy-api/src/services/clio/guia'), Pq = require('../../assets/js/clio-paquetes'), Per = require('../../logodemocracy-api/src/services/clio/periodista'), Pais = require('../../logodemocracy-api/src/services/clio/pais');
const { pantalla, TEMA } = require('../../tools/clio/fondo'), T = pantalla();
const enPais = (p, f) => new Promise((ok, mal) => Pais.medio({ get: h => (h === 'x-clio-pais' ? p : ''), method: 'GET' }, { set() {} }, () => Promise.resolve().then(f).then(ok, mal)));
test('cada país tiene dónde buscar solo: leyes, control, plata, cifras, estudios y prensa', () => {
  for (const p of Pq.IDS) { const F = guia.fuentesDelPais(p), ids = F.map(f => f.id);
    for (const x of ['x_cifras', 'x_normas', 'x_control', 'x_gasto', 'oficiales', 'estudios', 'prensa', 'pedir']) assert.ok(ids.includes(x), p + ' ' + x);
    assert.equal(ids.includes('cifras'), p !== 'VE', p); assert.match(F.find(f => f.id === 'pedir').url, /^https?:/, p); assert.equal(ids.indexOf('prensa') > ids.indexOf('x_normas'), true);
    for (const x of ['x_cifras', 'x_normas', 'x_control', 'x_gasto']) { const l = guia.sitiosDe(p, x); assert.ok(l.length, p + x); for (const d of l) { assert.ok(Pq.de(p).oficiales[d], p + ' ' + d); assert.doesNotMatch(d, /\.cl$/); } } }
});
test('la guía manda lo duro primero y nunca deja la prensa sola', () => {
  for (const p of Pq.IDS) for (const q of guia.baseDe(TEMA[p], p)) { assert.ok(q.fuentes.length && q.fuentes.every(id => guia.fuentesPara(p).some(f => f.id === id)), p); assert.notDeepEqual(q.fuentes, ['prensa']); assert.ok(!q.fuentes.some(x => /^w_/.test(x)), p); assert.equal(q.fuentes.includes('cifras'), false); }
  assert.ok(guia.baseDe('el desempleo juvenil', 'PE').some(q => q.fuentes.includes('cifras')));
  for (const p of Pq.IDS) { const s = guia._sistema(p); assert.doesNotMatch(s, /InfoLobby|LeyChile|prensa chilena|w_noticias/); assert.match(s, /x_normas/); }
});
test('lo que guardó una investigación antigua sigue valiendo, y un país sin conectar sigue a mano', () => {
  const g = guia.validarGuia({ inquietud: 'el agua', preguntas: [{ texto: '¿Qué ocurre?', fuentes: ['w_datos', 'w_oficial'] }] }, 'AR'); assert.deepEqual(g.preguntas[0].fuentes, ['w_datos', 'w_oficial']);
  assert.ok(guia.fuentesPara('JP').every(f => !f.auto)); assert.equal(guia.fuentesPara('CL').some(f => /^x_/.test(f.id)), false);
});
test('la pantalla pide cada fuente con su país, y el buscador recibe solo sitios de ese país', async () => {
  for (const p of Pq.IDS) for (const f of guia.fuentesDelPais(p).filter(x => x.auto)) {
    const q = T.consulta(f.id, 'agua, río', 'el agua del río', '2026-10-01', 45, p); assert.equal(q.op.pais, p, f.id);
    if (f.id === 'prensa') { assert.match(q.ruta, new RegExp('^/prensa\\?.*&pais=' + p + '$')); continue; } if (f.id === 'cifras') { assert.ok(!q.op.body.datos.includes('campamentos')); continue; }
    assert.equal(q.ruta, '/periodista/buscar'); if (!/^x_/.test(f.id)) continue;
    const plan = await enPais(p, () => Per._planDe(q.op.body)); assert.deepEqual(plan.sitios, guia.sitiosDe(p, f.id), p + f.id);
  }
  assert.equal(T.consulta('prensa', 'agua', 'agua', '2026-10-01', 45, 'CL').op, undefined); assert.equal(Per._planDe({ tipo: 'sitio', sitio: 'x_normas' }), null);
});
test('los registros públicos responden sin buscador, y si uno falla no se cae la búsqueda', async () => {
  const antes = global.fetch, vistos = []; global.fetch = async u => { vistos.push(String(u)); throw new Error('sin red'); };
  try { for (const p of Pq.IDS) { const r = await enPais(p, () => Per.buscar({ tipo: 'registros', pregunta: TEMA[p], caso: TEMA[p] }, { hoy: '2027-01-01', permitir: async () => { throw new Error('no debe usar el buscador'); } })); assert.deepEqual(r.docs, [], p); } } finally { global.fetch = antes; }
  for (const d of ['usaspending', 'congreso.gob.pe', 'contractsfinder']) assert.ok(vistos.some(u => u.includes(d)), d);
  await assert.rejects(Per.buscar({ tipo: 'registros', pregunta: 'el agua del río' }, { hoy: '2027-01-01' }), /no existe/);
});
test('ya no se dice que fuera de Chile no busca sola', () => { assert.doesNotMatch(leer('assets/js/clio-alcance.js'), /investigación a fondo todavía no busca/); assert.match(leer('assets/js/clio-tema.js'), /Clío busca sola en las fuentes de este país/); });
// Lo que mostró la prueba en el sitio real la tarde del 1 de enero de 2027.
const peru = async (titulos, q) => { const S = require('../../logodemocracy-api/src/services/clio/sudamerica'), antes = global.fetch; S._olvidar(); global.fetch = async (u, o) => { const b = JSON.parse(o.body); return { ok: true, json: async () => ({ data: { proyectos: b.palabras ? titulos.map((t, i) => ({ proyectoLey: (12000 + i) + '/2025-CR', pleyNum: 12000 + i, fecPresentacion: '2025-10-' + (10 + i), titulo: t })) : [] } }) }; };
  try { return await enPais('PE', () => Per.buscar({ tipo: 'registros', pregunta: q, caso: q }, { hoy: '2027-01-01' })); } finally { global.fetch = antes; S._olvidar(); } };
test('«transportistas» encuentra las leyes que dicen «transporte»', async () => {
  const r = await peru(['PROYECTO DE LEY QUE MODIFICA EL IMPUESTO A LA RENTA POR EXTORSIÓN', 'PROYECTO DE LEY CONTRA LA EXTORSIÓN Y EL SICARIATO EN EL TRANSPORTE PÚBLICO URBANO', 'LEY QUE CONDENA LA EXTORSIÓN EN PARADEROS DE TRANSPORTE'], TEMA.PE); assert.equal(r.docs.length, 2); assert.ok(r.docs.every(d => /transporte/i.test(d.titulo)));
  assert.equal((await peru(['LEY QUE GARANTIZA EL ABASTECIMIENTO DE MEDICAMENTOS', 'LEY QUE CREA EL DISTRITO DE TACA'], 'la falta de medicamentos')).docs.length, 1);
  const { _familia: f } = require('../../logodemocracy-api/src/services/clio/brasil'); for (const [a, b] of [['hospital', 'hospitalario'], ['contaminacion', 'contaminante'], ['electricidad', 'electrico']]) assert.ok(f(a, b), a); for (const [a, b] of [['internacional', 'internado'], ['electrico', 'electronico'], ['universal', 'universidad'], ['agua', 'aguacate'], ['constitucion', 'construccion']]) assert.ok(!f(a, b), a);
});
test('si el registro no respondió, se dice: no es lo mismo que no haya nada', async () => {
  const antes = global.fetch; require('../../logodemocracy-api/src/services/clio/sudamerica')._olvidar(); global.fetch = async () => { throw new Error('caído'); }; let r; try { r = await enPais('PE', () => Per.buscar({ tipo: 'registros', pregunta: TEMA.PE }, { hoy: '2027-01-01' })); } finally { global.fetch = antes; }
  assert.equal(r.estado, 'no_respondio'); assert.equal((await peru(['LEY QUE CREA EL DISTRITO DE TACA'], TEMA.PE)).estado, undefined);
});
test('las capturas de la policía no son plata pública ni leyes, y el parlamento no es un organismo de control', () => {
  const d = (titulo, url, frase = '') => ({ titulo, url, frase }), pol = d('PNP captura a integrantes de Los Malditos por extorsión a transportistas', 'https://elperuano.pe/noticia/1'), ley = d('Ley contra la extorsión y sicariato en el transporte público', 'https://congreso.gob.pe/1'), plata = d('Destinan S/ 20 millones para patrullaje', 'https://www.gob.pe/2');
  assert.deepEqual(Per._deSuGrupo('x_normas', [pol, ley]), [ley]); assert.deepEqual(Per._deSuGrupo('x_gasto', [pol, plata]), [plata]); assert.equal(Per._deSuGrupo('x_control', [pol]).length, 1);
  assert.equal(Per._deSuGrupo('x_normas', [d('Autoridad de Cuenca Matanza Riachuelo', 'https://www.infoleg.gob.ar/x')]).length, 1);
  for (const p of Pq.IDS) assert.ok(!guia.sitiosDe(p, 'x_control').some(x => guia.sitiosDe(p, 'x_normas').includes(x)), p);
});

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

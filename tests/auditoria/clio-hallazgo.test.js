// Clío, el hallazgo: los hechos se copian de las noticias, los cruces los calcula el código y la IA solo los cuenta. Sin red.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { inyectar, cargar } = require('./_dobles');
inyectar('modules/presupuestoIA.js', { conPresupuesto: (o, f) => f() });
const H = cargar('logodemocracy-api/src/services/clio/hallazgo.js');
const Q = 'la contaminación de un río', HIP = 'Los organismos de control dejaron pasar los vertidos sin inspeccionar';
// Textos de ejemplo, escritos para la prueba con nombres inventados.
const NOTAS = [
  { titulo: 'Minera Quebrada suma denuncias por el río Claro', texto: 'En 2025, un informe de la DGA ya advertía de metales en el río Claro. El 2 de diciembre, la SMA ordenó frenar las descargas de Minera Quebrada.', medio: 'medio.cl', fecha: '2026-12-13' },
  { titulo: 'La empresa responde', texto: 'Minera Quebrada aseguró que las descargas al río Claro terminaron.', medio: 'otro.cl', fecha: '2026-12-04' }];
const N = H._noticiasDe(NOTAS), hecho = (noticia, cita, cuando, quien) => ({ noticia, cita, cuando, quien });
const REU = (fecha, con, materia, k) => ({ id: 'a' + k, fecha, con, materia });
const SMA = 'Luis Soto: Jefe: SUPERINTENDENCIA DEL MEDIO AMBIENTE', SEA = 'Ana Rojas: Jefa: SERVICIO DE EVALUACION AMBIENTAL';
const LOBBY = [{ empresa: 'Minera Quebrada', desde: '2026-01-02', hasta: '2026-12-28', hay_mas: false, reuniones: [REU('2026-03-01', SEA, 'Proyecto nuevo en otra región', 1), REU('2026-05-01', SEA, 'Descargas al río Claro', 2), REU('2026-11-16', SMA, 'Descargas al río Claro', 4), REU('2026-11-25', SMA, 'Contrato con un tercero', 5), REU('2026-12-20', SMA, 'Otra cosa distinta', 6)] }];
const LECTURA = H._leerLectura({ hechos: [hecho('N1', 'El 2 de diciembre, la SMA ordenó frenar las descargas de Minera Quebrada', '2026-12-02', 'SMA'), hecho('N1', 'En 2025, un informe de la DGA ya advertía de metales en el río Claro', '2025', 'DGA'), hecho('N2', 'Minera Quebrada aseguró que las descargas al río Claro terminaron', '', 'Minera Quebrada'), hecho('N2', 'La empresa sabía del problema y lo calló por años', '', '')] }, N);
const ev = (id, cita, ini, tipo, quien = '', mas) => ({ id, cita, ini, fin: ini, tipo, quien, n: 0, publicada: true, ...mas });
const RIO = [ev('E1', LECTURA.eventos[1].cita, '2025-01-01', 'aviso', 'DGA', { fin: '2025-12-31', anio: true, publicada: false }), ev('E2', LECTURA.eventos[0].cita, '2026-12-02', 'accion', 'SMA', { publicada: false }), ev('E3', LECTURA.eventos[2].cita, '2026-12-04', 'dicho', 'Minera Quebrada')];
const LUZ = [ev('E1', 'Desde julio los hogares tendrán un alza promedio del 5,2% en su cuenta de la luz', '2026-05-20', 'hecho', 'CNE'), ev('E2', 'Desde enero la cuenta de la luz baja un 4,7% promedio en el país', '2026-12-10', 'hecho', 'CNE'), ev('E3', 'En la ciudad de Puerto Lejano la cuenta sube un 9,1%', '2026-12-11', 'hecho')];
const ESPERA = [ev('E1', 'La ministra dijo que no espera una reducción de las listas de espera este año', '2026-09-20', 'dicho', 'La ministra'), ev('E2', 'Un informe del ministerio mostró que las listas de espera crecieron 12,5% en un año', '2026-09-27', 'hecho', 'ministerio')];
const conIA = async (cola, fn) => {
  const f = global.fetch, antes = [process.env.GROQ_API_KEY, process.env.GEMINI_API_KEY], pedidos = []; process.env.GROQ_API_KEY = 'x'; delete process.env.GEMINI_API_KEY;
  global.fetch = async (u, o) => { pedidos.push(JSON.parse(o.body)); const j = cola.shift(); if (j && j._429) return { ok: false, status: 429, headers: { get: h => (h === 'retry-after' ? String(j._429) : null) }, json: async () => ({}) }; return j ? { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(j) } }], usage: {} }) } : { ok: false, status: 500, json: async () => ({}) }; };
  const w = console.warn; console.warn = () => {};
  try { return { r: await fn(), pedidos }; } finally { console.warn = w; global.fetch = f; antes[0] === undefined ? delete process.env.GROQ_API_KEY : process.env.GROQ_API_KEY = antes[0]; if (antes[1] !== undefined) process.env.GEMINI_API_KEY = antes[1]; }
};
const cuerpo = (paso, mas) => ({ paso, pregunta: Q, hipotesis: HIP, caso: 'descargas al río Claro', eventos: RIO, lobby: LOBBY, tratan: ['a2', 'a4'], ...mas });
const callado = async fn => { const w = console.warn; console.warn = () => {}; try { return await fn(); } finally { console.warn = w; } };

test('solo quedan hechos copiados tal cual de su noticia, con la fecha que dice la frase', () => {
  assert.deepEqual(LECTURA.eventos.map(e => [e.quien, e.ini, !!e.anio, !!e.publicada]), [['SMA', '2026-12-02', false, false], ['DGA', '2025-01-01', true, false], ['Minera Quebrada', '2026-12-04', false, true]]);
  assert.equal(H._leerLectura({ hechos: [1, 2, 3].map(() => hecho('N1', 'Una frase que no está escrita en ninguna parte', '', '')) }, N), null, 'si no copió nada, se intenta con otro modelo');
});
test('el caso y las empresas salen de los titulares; un organismo público no es una empresa', () => {
  const t = [{ titulo: 'Minera Quebrada suma denuncias por el río Claro', medio: 'medio.cl', fecha: '2026-12-13' }, { titulo: 'La Superintendencia multa las descargas al río Claro', medio: 'otro.cl', fecha: '2026-12-01' }];
  assert.deepEqual(H._leerCaso({ caso: 'descargas al río Claro', empresas: ['Minera Quebrada', 'Superintendencia', 'Minera Inventada'] }, t), { caso: 'descargas al río Claro', empresas: ['Minera Quebrada'] });
  assert.equal(H._leerCaso({ caso: 'el escándalo del puerto', empresas: [] }, t).caso, '');
});
test('una fecha que no está escrita en la frase no se inventa', () => {
  const c = (cuando, cita, pub = '2026-01-10') => { const r = H._cuandoDe(cuando, cita, pub); return r.publicada ? 'publicada' : r.ini + '/' + r.fin; };
  assert.equal(c('2025-12-20', 'El 20 de diciembre se cerró la planta'), '2025-12-20/2025-12-20', 'diciembre, contado en enero, es del año anterior');
  assert.equal(c('2024-12-20', 'El 20 de diciembre se cerró la planta'), 'publicada'); assert.equal(c('2025-12-20', 'La planta se cerró la semana pasada'), 'publicada');
  assert.equal(c('2027-01-01', 'Será el 1 de enero de 2027'), 'publicada'); assert.equal(c('2025-02', 'En febrero de 2025 hubo un derrame'), '2025-02-01/2025-02-28'); assert.equal(c('2025-02-31', 'El 31 de febrero de 2025 pasó algo'), 'publicada');
});
test('reconoce al mismo organismo por su sigla o su cargo, y no confunde a dos parecidos', () => {
  assert.ok(H._mismo('SMA', 'SUPERINTENDENCIA DEL MEDIO AMBIENTE')); assert.ok(H._mismo('Superintendencia del Medio Ambiente (SMA)', 'Superintendencia del Medio Ambiente'));
  for (const [a, b] of [['Superintendencia del Medio Ambiente', 'Subsecretaría del Medio Ambiente'], ['SMA', 'Superintendencia de Salud'], ['Gobierno', 'Gobierno Regional Metropolitano'], ['Ministerio de Salud', 'Ministerio de Minería'], ['Superintendencia', 'Superintendencia de Salud']]) assert.ok(!H._mismo(a, b), a + ' / ' + b);
  assert.deepEqual(H._organismosDe('Rodrigo Román: Otro: SERVICIO DE EVALUACION AMBIENTAL'), ['SERVICIO DE EVALUACION AMBIENTAL']);
});
test('cifras: la IA dice qué se compara y el código saca la cuenta', () => {
  const par = { a: 'E2', b: 'E1', cifra_a: '4,7%', cifra_b: '5,2%', va_a: 'baja', va_b: 'sube', mide: 'cuenta de la luz' }, { cifras } = H._leerCifras({ pares: [par] }, LUZ);
  assert.deepEqual([cifras[0].a, cifras[0].b], ['E1', 'E2'], 'se ordenan por fecha');
  const [c] = H._cruces({ eventos: LUZ, cifras }); assert.equal(c.tipo, 'cifras'); assert.match(c.corto, /primero un alza de 5,2 % y después una baja de 4,7 %.*queda casi igual/); assert.match(c.texto, /\+0,3 %.*promedios/);
  for (const malo of [{ ...par, cifra_a: '7,7%' }, { ...par, cifra_a: '4,7' }, { ...par, b: 'E9' }, { ...par, b: 'E2' }, { ...par, cifra_a: '' }]) assert.deepEqual(H._leerCifras({ pares: [malo] }, LUZ).cifras, [], JSON.stringify(malo));
  const q = (x, y) => H._cuenta({ e: { cita: x[0], ini: '2025-01-01' }, cifra: x[1] }, { e: { cita: y[0], ini: '2026-01-01' }, cifra: y[1] });
  assert.match(q(['Había 1.200 personas esperando', '1.200'], ['Hay 1.500 personas esperando', '1.500']).corto, /Pasó de 1\.200 a 1\.500: un 25 % más/);
  assert.equal(q(['Había más de 2.000 personas', '2.000'], ['Hay 2.500 personas', '2.500']), null, '«más de» no es una cifra exacta'); assert.equal(q(['Había 2 millones de personas', '2'], ['Hay 3 millones de personas', '3']), null);
});
test('lo dicho se compara con lo que se supo después, nunca al revés', () => {
  const { dichos } = H._leerDichos({ pares: [{ dicho: 'E1', despues: 'E2' }, { dicho: 'E2', despues: 'E1' }, { dicho: 'E1', despues: 'E1' }] }, ESPERA); assert.deepEqual(dichos, [{ a: 'E1', b: 'E2' }]);
  const [c] = H._cruces({ eventos: ESPERA, dichos }); assert.equal(c.corto, 'Lo que dijo La ministra y lo que se supo 7 días después.'); assert.match(c.texto, /no espera una reducción.*crecieron 12,5%/);
});
test('aviso y acción, y una reunión solo si su motivo trata del caso', () => {
  const l = H._cruces({ eventos: RIO, lobby: LOBBY, tratan: ['a2', 'a4'] }), de = t => l.find(x => x.tipo === t);
  assert.deepEqual(l.map(x => x.tipo), ['demora', 'reunion']); assert.match(de('demora').texto, /Aviso en 2025.*2 de diciembre de 2026.*2 reuniones de lobby sobre este tema/); assert.doesNotMatch(de('demora').texto, /pasaron/, 'con solo el año no se cuentan días');
  assert.match(de('reunion').texto, /16 de noviembre de 2026, 16 días antes.*Descargas al río Claro/); assert.deepEqual(de('reunion').reuniones, ['a4'], 'la del 25 de noviembre era por otro asunto');
  assert.deepEqual(H._cruces({ eventos: RIO, lobby: LOBBY, tratan: [] }).map(x => x.tipo), ['demora'], 'si ninguna trata del caso, el lobby no aparece');
  assert.doesNotMatch(JSON.stringify(l), /influy|porque|culpa|no nombra|ninguna reunión/);
});
test('ninguna frase insinúa: omisiones, influencias, sospechas ni «casualidades»', () => {
  for (const t of ['La empresa tuvo 86 reuniones sin mencionar el río', 'Un dato que alimenta la duda sobre el control', '¿Por qué los documentos omiten el río?', '¿Podría el lobby haber afectado la decisión?', 'La reunión pudo influir en la tarifa', 'Se reunieron justo cuando subía la cuenta', 'El caso muestra falta de fiscalización']) assert.ok(!H._limpia(t), t);
  for (const t of ['La baja anunciada apenas devuelve lo que subió en julio', '¿Qué crees que pasó entre el aviso y la acción?', 'El informe es de 2025 y los cargos llegaron en diciembre de 2026']) assert.ok(H._limpia(t), t);
});
test('cada petición a la IA tiene una sola tarea y cabe en el límite por minuto', async () => {
  const largas = Array.from({ length: 20 }, (_, k) => ({ titulo: 'Titular ' + k + ' ' + 'palabra '.repeat(30), texto: 'texto largo '.repeat(300), medio: 'medio.cl', fecha: '2026-12-01' })), muchos = Array.from({ length: 40 }, (_, k) => ev('E' + (k + 1), 'Un hecho largo del 5% ' + 'palabra '.repeat(40), '2026-12-01', 'dicho', 'Quien')), lob = [{ ...LOBBY[0], reuniones: Array.from({ length: 200 }, (_, k) => REU('2026-10-01', SMA, 'Motivo ' + 'largo '.repeat(80), k)) }];
  const casos = { caso: [{ caso: '', empresas: [] }, { noticias: largas }], leer: [{ hechos: [] }, { noticias: largas }], tipos: [{ tipos: { E1: 'dicho' } }, { eventos: muchos }], cifras: [{ pares: [] }, { eventos: muchos }], dichos: [{ pares: [] }, { eventos: muchos }], lobby: [{ tratan: [] }, { eventos: muchos, lobby: lob }], cruzar: [{ revision: [{ n: 1, mismo: true, del_tema: true }, { n: 2, mismo: true, del_tema: true }] }, {}] };
  for (const [paso, [resp, mas]] of Object.entries(casos)) {
    const { pedidos } = await conIA([resp], () => H.mesa(cuerpo(paso, mas))); assert.equal(pedidos.length, 1, paso);
    const letras = pedidos[0].messages.reduce((n, m) => n + m.content.length, 0); assert.ok(letras / 3.4 + pedidos[0].max_tokens < 5500, paso + ': ' + letras + ' letras');
  }
  assert.throws(() => H.mesa(cuerpo('constructor')), e => e.status === 400); assert.throws(() => H.mesa({ paso: 'leer' }), e => e.status === 400);
});
test('un cruce que no compara lo mismo no se cuenta, aunque el navegador lo pida', async () => {
  const { r } = await conIA([{ revision: [{ n: 1, mismo: true, del_tema: true }, { n: 2, mismo: false, del_tema: true }] }], () => H.mesa(cuerpo('cruzar'))); assert.deepEqual(r.cruces.map(c => c.tipo), ['demora']);
  const x = await conIA([], () => H.mesa(cuerpo('contar', { pasan: ['C9'] }))); assert.deepEqual([x.r.hallazgo, x.r.pista, x.pedidos.length], [null, 'E2', 0]);
  const m = await conIA([], () => H.mesa(cuerpo('contar', { lobby: [{ empresa: 'X', reuniones: 'no' }, null], eventos: [{ cita: { a: 1 } }, null, { ...RIO[0], n: 99 }], pasan: 'C1', cifras: [null], dichos: 'x' }))); assert.deepEqual(m.r, { hallazgo: null, pista: null, otros: [] });
});
test('la IA elige y cuenta; si exagera, insinúa o agrega cifras, va la frase calculada', async () => {
  const si = { revision: [1, 2, 3].map(n => ({ n, fiel: true, neutra: true })) }, bien = { cruce: 'C1', titular: 'Un informe de la DGA avisó en 2025 y la SMA ordenó frenar las descargas en diciembre de 2026', importa: 'Ayuda a preguntarse qué pasó con ese informe.', pregunta: '¿Qué crees que pasó entre medio?' }, b = cuerpo('contar', { pasan: ['C1', 'C2'] });
  let x = await conIA([bien, si], () => H.mesa(b)); assert.deepEqual([x.r.hallazgo.titular, x.r.hallazgo.ia, x.r.otros.length, x.pedidos.length], [bien.titular, true, 1, 2]);
  for (const titular of ['La SMA ignoró durante meses el informe de la DGA', 'La DGA avisó y pasaron 40 meses hasta que la SMA actuó', 'Nadie hizo nada con el informe de la DGA de 2025', 'Minera Quebrada sobornó a la SMA para seguir con las descargas']) { x = await conIA([{ ...bien, titular }, si], () => H.mesa(b)); assert.match(x.r.hallazgo.titular, /^Hubo un aviso en 2025/, titular); assert.equal(x.r.hallazgo.ia, false); }
  x = await conIA([bien, { revision: [{ n: 1, fiel: false, neutra: true }, { n: 2, fiel: true, neutra: false }, { n: 3, fiel: true, neutra: true }] }], () => H.mesa(b)); assert.deepEqual([x.r.hallazgo.ia, x.r.hallazgo.importa, x.r.hallazgo.pregunta], [false, '', bien.pregunta]);
  x = await conIA([], () => H.mesa(b)); assert.equal(x.r.hallazgo.tipo, 'demora', 'sin IA se muestra el cruce más fuerte');
});
test('si Groq pide esperar un poco, se espera al modelo principal', async () => {
  const { r, pedidos } = await conIA([{ _429: 1 }, { pares: [] }], () => H.mesa(cuerpo('cifras', { eventos: LUZ }))); assert.deepEqual(r.cifras, []); assert.equal(pedidos.length, 2); assert.equal(pedidos[0].model, pedidos[1].model);
  const y = await conIA([{ _429: 900 }, { pares: [] }], () => H.mesa(cuerpo('cifras', { eventos: LUZ }))); assert.notEqual(y.pedidos[0].model, y.pedidos[1].model, 'si la espera es larga, sigue con el modelo simple');
});

/* ---------- El orden de la investigación ---------- */
const Mesa = require('../../assets/js/clio-mesa.js'), hoy = n => new Date(Date.parse('2026-12-28T12:00:00Z') - (n || 0) * 864e5).toISOString().slice(0, 10);
const nota = (k, fecha, titulo, texto = '') => ({ titulo, texto, medio: 'm' + k + '.cl', fecha, url: 'https://m' + k + '.cl', orden: k });
test('se leen las noticias más pertinentes y también las del comienzo', () => {
  const l = [...Array(20)].map((_, k) => nota(k, hoy(k), ['Río Claro', 'Vecinos', 'Minera', 'Alcalde', 'Pesca', 'Lluvia', 'Escuela', 'Feria', 'Camino', 'Puente'][k % 10] + ' asunto' + k + ' tema' + k * 7)), e = Mesa.elegir(l, 'río claro', 9);
  assert.equal(e.length, 9); assert.equal(e[0].fecha, hoy(19)); assert.deepEqual(e.map(x => x.fecha), e.map(x => x.fecha).sort());
  assert.equal(Mesa.elegir([nota(1, hoy(1), 'La minera frena sus descargas al río'), nota(2, hoy(2), 'La minera frena sus descargas al río Claro')], 'río', 5).length, 1, 'la misma nota no se lee dos veces');
});
const investigar = async (mas, resp) => { const pedidos = [], avisos = []; const E = await Mesa.trabajar({ pregunta: Q, hipotesis: HIP, noticias: [nota(1, '2026-12-13', NOTAS[0].titulo, 'El 2 de diciembre, la SMA ordenó frenar las descargas de Minera Quebrada.'), nota(2, '2026-12-04', 'La empresa responde', NOTAS[1].texto)], hoy, aviso: p => avisos.push(p.map(x => x.s[0]).join('')), ...mas,
  api: async (ruta, o) => { const paso = o ? o.body.paso : ruta.split('?')[0]; pedidos.push(paso); const x = resp && resp[paso]; if (x instanceof Error) throw x; if (x !== undefined) return typeof x === 'function' ? x(o ? o.body : ruta) : x;
    if (paso === 'caso') return { caso: 'descargas al río Claro', empresas: ['Minera Quebrada'] }; if (paso === '/lobby/empresa') return { ...LOBBY[0], total: 5 }; if (paso === '/prensa') return { articulos: [{ titulo: 'Informe advierte metales en el río Claro', extracto: 'Un informe de la DGA advirtió de metales en el río Claro por las descargas.', medio: 'viejo.cl', fecha: '2025-06-03', url: 'https://viejo.cl', orden: 0 }] };
    if (paso === 'leer') return { eventos: H._noticiasDe(o.body.noticias).map(n => ({ cita: n.texto.replace(/\.$/, ''), quien: /DGA/.test(n.texto) ? 'DGA' : /SMA/.test(n.texto) ? 'SMA' : '', ini: /SMA/.test(n.texto) ? '2026-12-02' : n.fecha, fin: /SMA/.test(n.texto) ? '2026-12-02' : n.fecha, publicada: !/SMA/.test(n.texto), n: n.ref })) };
    if (paso === 'tipos') return { tipos: Object.fromEntries(o.body.eventos.map(e => [e.id, /advirtió/.test(e.cita) ? 'aviso' : /ordenó/.test(e.cita) ? 'accion' : 'hecho'])) }; if (paso === 'lobby') return { tratan: ['a4'], miradas: 5 };
    if (paso === 'cifras') return { cifras: [] }; return callado(() => conIA(paso === 'cruzar' ? [{ revision: [1, 2, 3].map(n => ({ n, mismo: true, del_tema: true })) }] : [], () => H.mesa(o.body)).then(z => z.r)); } }); return { E, pedidos, avisos }; };
test('la investigación completa encuentra el aviso antiguo y lo une con la acción', async () => {
  const { E, pedidos, avisos } = await investigar(); assert.equal(E.h.tipo, 'demora'); assert.match(E.h.texto, /3 de junio de 2025.*2 de diciembre de 2026/); assert.equal(E.antes, 1); assert.deepEqual(E.reu.map(r => r.id), ['a4']); assert.equal(E.noticias[E.eventos.find(e => e.tipo === 'aviso').n].medio, 'viejo.cl', 'cada hecho apunta a su noticia');
  assert.deepEqual(pedidos.filter(p => p !== '/lobby/empresa'), ['caso', 'leer', '/prensa', 'leer', 'tipos', 'cifras', 'lobby', 'cruzar', 'contar']); assert.equal(avisos[avisos.length - 1], 'lllllll', 'todos los pasos terminan'); assert.ok(E.llamadas <= 13);
});
test('si un paso falla se sigue; si se acaba el uso se dice; cancelar conserva lo encontrado', async () => {
  let x = await investigar({}, { cifras: new Error('x'), lobby: new Error('x'), '/prensa': new Error('x'), '/lobby/empresa': new Error('x') }); assert.equal(x.E.h, null); assert.ok(x.E.pista); assert.equal(x.E.sinLobby, true);
  await assert.rejects(investigar({}, { caso: Object.assign(new Error('Llegaste al máximo'), { status: 429 }) }), /máximo/); await assert.rejects(investigar({}, { leer: new Error('La IA no pudo responder ahora.') }), /no pudo responder/);
  let n = 0; x = await investigar({ sigue: () => n++ < 6 }); assert.ok(x.E.cortado); assert.ok(x.E.eventos.length && x.E.pista); assert.ok(!x.pedidos.includes('contar'));
});

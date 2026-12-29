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
test('los casos salen de los titulares; un organismo, un hospital o el tema en general no son un caso', () => {
  const t = H._noticiasDe([{ titulo: 'Minera Quebrada suma denuncias por el río Claro', medio: 'medio.cl', fecha: '2026-12-13' }, { titulo: 'La Superintendencia multa las descargas al río Claro', medio: 'otro.cl', fecha: '2026-12-01' }, { titulo: 'Vecinos esperan 73 horas en el Hospital del Valle', medio: 'otro.cl', fecha: '2026-11-01' }]);
  const { casos } = H._leerCasos({ casos: [{ nombre: 'Descargas al río Claro', titulares: ['N1', 'N2', 'N9'], empresas: ['Minera Quebrada', 'Superintendencia', 'Minera Inventada'] }, { nombre: 'Esperas de 73 horas en el Hospital del Valle', titulares: ['N3'], empresas: ['Hospital del Valle'] }, { nombre: 'El escándalo del puerto', titulares: ['N1'] }] }, t);
  assert.deepEqual(casos, [{ nombre: 'Descargas al río Claro', noticias: [0, 1], empresas: ['Minera Quebrada'] }, { nombre: 'Esperas de 73 horas en el Hospital del Valle', noticias: [2], empresas: [] }]);
  assert.deepEqual(H._leerCasos({ casos: [] }, t), { casos: [] }); assert.equal(H._leerCasos({ casos: [{ nombre: 'Otra cosa del todo distinta', titulares: ['N1'] }] }, t), null);
});
test('una hipótesis es concreta: nace de un hecho y nombra algo que está en él', () => {
  const tema = 'la contaminación de un río. Caso: descargas al río Claro', p = (texto, base = ['E1', 'E2']) => (H._leerHipotesis({ hipotesis: [{ texto, base }] }, RIO, tema) || { hipotesis: [] }).hipotesis.length;
  for (const t of ['El informe de la DGA de 2025 no llevó a exigirle cambios a Minera Quebrada', 'La SMA actuó a tiempo y Minera Quebrada cumplió la orden de diciembre']) assert.equal(p(t), 1, t);
  // La primera la escribió la versión anterior, con la IA real, el 29 de diciembre de 2026.
  for (const t of ['Los organismos de control dejaron pasar los desechos sin inspeccionar', 'Las autoridades prometieron estabilizar el río y no lo hicieron', 'Minera Quebrada ocultó el informe de la DGA', 'Minera Quebrada sobornó a la SMA para seguir', 'La DGA recibió 40 reclamos contra Minera Quebrada', 'Minera Inventada también botó residuos al río Claro', '¿La DGA avisó a tiempo a Minera Quebrada?', 'La SMA ordenó frenar las descargas de Minera Quebrada']) assert.equal(p(t), 0, t);
  assert.equal(p('El informe de la DGA de 2025 no llevó a exigirle cambios a Minera Quebrada', ['E9']), 0, 'sin un hecho que la respalde no va');
  const [, ej] = H._EJEMPLO, e = [ev('E1', 'La Superintendencia del Medio Ambiente pidió a la planta de Puerto Lejano tapar sus piscinas antes de fin de año', '2024-03-01', 'accion', 'Superintendencia del Medio Ambiente'), ev('E2', 'Vecinos de Puerto Lejano cuentan 40 noches de malos olores desde julio', '2026-10-03', 'aviso'), ev('E3', 'La empresa asegura que las piscinas están tapadas desde 2025', '2026-10-09', 'dicho')];
  assert.equal(H._leerHipotesis(ej, e, 'los malos olores en Puerto Lejano').hipotesis.length, 3, 'el ejemplo que recibe la IA cumple las reglas');
});
test('las hipótesis pasan una segunda lectura, y una de las tres mira al revés', async () => {
  const h = (texto, otra) => ({ texto, base: ['E1', 'E2'], otra }), l = [h('El informe de la DGA de 2025 no llevó a exigirle cambios a Minera Quebrada', false), h('Entre 2025 y diciembre, la SMA no recibió el informe de la DGA', false), h('Los metales del río Claro venían de antes de Minera Quebrada', false), h('La SMA ordenó frenar apenas tuvo pruebas nuevas contra Minera Quebrada', true)];
  const x = await conIA([{ hipotesis: l }, { revision: [1, 2, 3, 4].map(n => ({ n, concreta: n !== 2, comprobable: true, calza: true })) }], () => H.mesa({ paso: 'hipotesis', pregunta: Q, eventos: RIO, camino: 'control' }));
  assert.deepEqual(x.r.hipotesis.map(y => y.texto), [l[0], l[2], l[3]].map(y => y.texto)); assert.match(x.pedidos[0].messages.at(-1).content, /Camino elegido: Quién debía controlarlo/);
  const y = await conIA([{ hipotesis: l }], () => H.mesa({ paso: 'hipotesis', pregunta: Q, eventos: RIO })); assert.equal(y.r.hipotesis.length, 3, 'si la revisión no responde, quedan las que pasaron los filtros');
  assert.deepEqual((await conIA([], () => H.mesa({ paso: 'hipotesis', pregunta: Q, eventos: [] }))).r, { hipotesis: [] });
});
test('solo una autoridad «actúa»: lo que hacen la empresa o los vecinos es un hecho', () => {
  const l = [ev('E1', 'Minera Quebrada refuerza su plan de emergencia', '2024-10-22', 'x', 'Minera Quebrada'), ev('E2', 'La faena fue clausurada temporalmente tras los vertidos', '2026-12-25', 'x'), ev('E3', 'El Congreso Nacional aprobó una norma', '2024-07-02', 'x', 'Congreso Nacional'), ev('E4', 'Organizaciones sociales convocan a manifestarse', '2026-12-26', 'x', 'Organizaciones sociales')];
  assert.deepEqual(H._leerTipos({ tipos: { E1: 'accion', E2: 'accion', E3: 'accion', E4: 'accion' } }, l).tipos, { E1: 'hecho', E2: 'accion', E3: 'accion', E4: 'hecho' });
  assert.equal(H._cierra('El superintendente dijo que "entregaron datos incorrectos.'), 'El superintendente dijo que "entregaron datos incorrectos"');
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
  const pt = (id, cifra, va) => ({ id, cifra, va }), leer = (l, ...puntos) => H._leerCifras({ series: [{ mide: 'cuenta de la luz', puntos }] }, l).cifras, sube = pt('E1', '5,2%', 'sube'), baja = pt('E2', '4,7%', 'baja');
  let [c] = H._cruces({ eventos: LUZ, cifras: leer(LUZ, baja, sube) }); assert.deepEqual([c.tipo, c.eventos], ['cifras', ['E1', 'E2']]); assert.match(c.corto, /primero un alza de 5,2 % y después una baja de 4,7 %.*queda casi igual/); assert.match(c.texto, /\+0,3 %.*promedios/);
  for (const malo of [pt('E2', '7,7%', 'baja'), pt('E2', '4,7', 'baja'), pt('E9', '4,7%', 'baja'), pt('E1', '4,7%', 'baja'), pt('E2', '', 'baja')]) assert.deepEqual(leer(LUZ, sube, malo), [], JSON.stringify(malo));
  // Tres años seguidos, contados por cuatro noticias: la repetida no se cuenta dos veces y «hasta» no entra en la suma.
  const anios = [ev('E1', 'Las cuentas de la luz subirán hasta un 30% desde julio', '2024-06-19', 'hecho'), ev('E2', 'Se espera un aumento del 7,1% en las cuentas de la luz', '2025-06-30', 'hecho'), ev('E3', 'Las cuentas de la luz tendrán un alza promedio del 4,9%', '2026-05-22', 'hecho'), ev('E4', 'Confirman alza de 4,9% en las cuentas de la luz', '2026-06-20', 'hecho')];
  [c] = H._cruces({ eventos: anios, cifras: leer(anios, pt('E1', '30%', 'sube'), pt('E2', '7,1%', 'sube'), pt('E3', '4,9%', 'sube'), pt('E4', '4,9%', 'sube')) });
  assert.equal(c.corto, 'Cuenta de la luz, tres alzas: hasta 30 % (junio de 2024), 7,1 % (junio de 2025) y 4,9 % (mayo de 2026). Cada una es menor que la anterior, pero se suman.'); assert.match(c.texto, /solo las que tienen cifra exacta, 7,1 % y 4,9 %, una sobre otra, suben un 12,3 %/);
  const q = (x, y) => H._serie([{ e: ev('E1', x[0], '2025-01-01'), cifra: x[1] }, { e: ev('E2', y[0], '2026-01-01'), cifra: y[1] }]);
  assert.match(q(['Había 1.200 personas esperando', '1.200'], ['Hay 1.500 personas esperando', '1.500']).corto, /Pasó de 1\.200 a 1\.500: un 25 % más/);
  assert.equal(q(['Había más de 2.000 personas', '2.000'], ['Hay 2.500 personas', '2.500']), null, '«más de» no es una cifra exacta'); assert.equal(q(['Había 2 millones de personas', '2'], ['Hay 3 millones de personas', '3']), null);
});
test('lo dicho se compara con lo que se supo después, nunca al revés', () => {
  const { dichos } = H._leerDichos({ pares: [{ dicho: 'E1', despues: 'E2' }, { dicho: 'E2', despues: 'E1' }, { dicho: 'E1', despues: 'E1' }] }, ESPERA); assert.deepEqual(dichos, [{ a: 'E1', b: 'E2' }]);
  const [c] = H._cruces({ eventos: ESPERA, dichos }); assert.equal(c.corto, 'Lo que dijo La ministra y lo que se supo 7 días después.'); assert.match(c.texto, /no espera una reducción.*crecieron 12,5%/);
  // La comparación sin sentido que hizo la IA real: dos frases que no comparten el asunto.
  const suelto = [ev('E1', 'El superintendente confirmó que la empresa entregó información incorrecta', '2026-12-22', 'dicho', 'El superintendente'), ev('E2', 'Constataron valores de pH fuera del rango para aguas de riego', '2026-12-24', 'hecho')]; assert.deepEqual(H._leerDichos({ pares: [{ dicho: 'E1', despues: 'E2' }] }, suelto).dichos, []);
});
test('aviso y acción, y una reunión solo si su motivo trata del caso', () => {
  const l = H._cruces({ eventos: RIO, lobby: LOBBY, tratan: ['a2', 'a4'] }), de = t => l.find(x => x.tipo === t);
  assert.deepEqual(l.map(x => x.tipo), ['demora', 'reunion']); assert.match(de('demora').texto, /Aviso en 2025.*2 de diciembre de 2026.*2 reuniones de lobby sobre este tema/); assert.doesNotMatch(de('demora').texto, /pasaron/, 'con solo el año no se cuentan días');
  assert.match(de('reunion').texto, /16 de noviembre de 2026, 16 días antes.*Descargas al río Claro/); assert.deepEqual(de('reunion').reuniones, ['a4'], 'la del 25 de noviembre era por otro asunto');
  assert.deepEqual(H._cruces({ eventos: RIO, lobby: LOBBY, tratan: [] }).map(x => x.tipo), ['demora'], 'si ninguna trata del caso, el lobby no aparece');
  assert.doesNotMatch(JSON.stringify(l), /influy|porque|culpa|no nombra|ninguna reunión/);
});
test('ninguna frase insinúa: omisiones, influencias, sospechas ni «casualidades»', () => {
  for (const t of ['La empresa tuvo 86 reuniones sin mencionar el río', 'Un dato que alimenta la duda sobre el control', '¿Por qué los documentos omiten el río?', '¿Podría el lobby haber afectado la decisión?', 'La reunión pudo influir en la tarifa', 'Se reunieron justo cuando subía la cuenta', 'El caso muestra falta de fiscalización', 'La autoridad tardó dos años en actuar']) assert.ok(!H._limpia(t), t);
  for (const t of ['La baja anunciada apenas devuelve lo que subió en julio', '¿Qué crees que pasó entre el aviso y la acción?', 'El informe es de 2025 y los cargos llegaron en diciembre de 2026']) assert.ok(H._limpia(t), t);
});
test('cada petición a la IA tiene una sola tarea y cabe en el límite por minuto', async () => {
  const largas = Array.from({ length: 20 }, (_, k) => ({ titulo: 'Titular ' + k + ' ' + 'palabra '.repeat(30), texto: 'texto largo '.repeat(300), medio: 'medio.cl', fecha: '2026-12-01' })), muchos = Array.from({ length: 40 }, (_, k) => ev('E' + (k + 1), 'Un hecho largo del 5% ' + 'palabra '.repeat(40), '2026-12-01', 'dicho', 'Quien')), lob = [{ ...LOBBY[0], reuniones: Array.from({ length: 200 }, (_, k) => REU('2026-10-01', SMA, 'Motivo ' + 'largo '.repeat(80), k)) }];
  const casos = { casos: [{ casos: [] }, { noticias: largas }], leer: [{ hechos: [] }, { noticias: largas }], tipos: [{ tipos: { E1: 'dicho' } }, { eventos: muchos }], cifras: [{ series: [] }, { eventos: muchos }], dichos: [{ pares: [] }, { eventos: muchos }], lobby: [{ tratan: [] }, { eventos: muchos, lobby: lob }], cruzar: [{ revision: [{ n: 1, mismo: true, del_tema: true }, { n: 2, mismo: true, del_tema: true }] }, {}] };
  for (const [paso, [resp, mas]] of Object.entries(casos)) {
    const { pedidos } = await conIA([resp], () => H.mesa(cuerpo(paso, mas))); assert.equal(pedidos.length, 1, paso);
    const letras = pedidos[0].messages.reduce((n, m) => n + m.content.length, 0); assert.ok(letras / 3.4 + pedidos[0].max_tokens < 5500, paso + ': ' + letras + ' letras');
  }
  assert.throws(() => H.mesa(cuerpo('constructor')), e => e.status === 400); assert.throws(() => H.mesa({ paso: 'cifras', pregunta: Q }), e => e.status === 400, 'comparar sí exige la hipótesis'); assert.throws(() => H.mesa({ paso: 'leer' }), e => e.status === 400);
});
test('un cruce que no compara lo mismo no se cuenta, aunque el navegador lo pida', async () => {
  const { r } = await conIA([{ revision: [{ n: 1, mismo: true, del_tema: true }, { n: 2, mismo: false, del_tema: true }] }], () => H.mesa(cuerpo('cruzar'))); assert.deepEqual(r.cruces.map(c => c.tipo), ['demora']);
  const x = await conIA([], () => H.mesa(cuerpo('contar', { pasan: ['C9'] }))); assert.deepEqual([x.r.hallazgo, x.r.pista, x.pedidos.length], [null, 'E2', 0]);
  const m = await conIA([], () => H.mesa(cuerpo('contar', { lobby: [{ empresa: 'X', reuniones: 'no' }, null], eventos: [{ cita: { a: 1 } }, null, { ...RIO[0], n: 99 }], pasan: 'C1', cifras: [null], dichos: 'x' }))); assert.deepEqual(m.r, { hallazgo: null, pista: null, otros: [] });
});
test('la IA elige y cuenta; si exagera, insinúa o agrega cifras, va la frase calculada', async () => {
  const si = { revision: [1, 2, 3].map(n => ({ n, fiel: true, neutra: true })) }, bien = { cruce: 'C1', titular: 'Un informe de la DGA avisó en 2025 y la SMA ordenó frenar las descargas en diciembre de 2026', importa: 'Ayuda a preguntarse qué pasó con ese informe.', pregunta: '¿Qué crees que pasó entre medio?' }, b = cuerpo('contar', { pasan: ['C1', 'C2'] });
  let x = await conIA([bien, si], () => H.mesa(b)); assert.deepEqual([x.r.hallazgo.titular, x.r.hallazgo.ia, x.r.otros.length, x.pedidos.length], [bien.titular, true, 1, 2]);
  for (const titular of ['La SMA ignoró durante meses el informe de la DGA', 'La DGA avisó y pasaron 40 meses hasta que la SMA actuó', 'Nadie hizo nada con el informe de la DGA de 2025', 'Minera Quebrada sobornó a la SMA para seguir con las descargas']) { x = await conIA([{ ...bien, titular }, si], () => H.mesa(b)); assert.match(x.r.hallazgo.titular, /^Ya había un aviso en 2025/, titular); assert.equal(x.r.hallazgo.ia, false); }
  x = await conIA([bien, { revision: [{ n: 1, fiel: false, neutra: true }, { n: 2, fiel: true, neutra: false }, { n: 3, fiel: true, neutra: true }] }], () => H.mesa(b)); assert.deepEqual([x.r.hallazgo.ia, x.r.hallazgo.importa, x.r.hallazgo.pregunta], [false, '', bien.pregunta]);
  x = await conIA([], () => H.mesa(b)); assert.equal(x.r.hallazgo.tipo, 'demora', 'sin IA se muestra el cruce más fuerte');
});
test('si Groq pide esperar un poco, se espera al modelo principal', async () => {
  const { r, pedidos } = await conIA([{ _429: 1 }, { series: [] }], () => H.mesa(cuerpo('cifras', { eventos: LUZ }))); assert.deepEqual(r.cifras, []); assert.equal(pedidos.length, 2); assert.equal(pedidos[0].model, pedidos[1].model);
  const y = await conIA([{ _429: 900 }, { series: [] }], () => H.mesa(cuerpo('cifras', { eventos: LUZ }))); assert.notEqual(y.pedidos[0].model, y.pedidos[1].model, 'si la espera es larga, sigue con el modelo simple');
});

/* ---------- El orden de la investigación ---------- */
const Mesa = require('../../assets/js/clio-mesa.js'), hoy = n => new Date(Date.parse('2026-12-28T12:00:00Z') - (n || 0) * 864e5).toISOString().slice(0, 10);
const nota = (k, fecha, titulo, texto = '') => ({ titulo, texto, medio: 'm' + k + '.cl', fecha, url: 'https://m' + k + '.cl', orden: k });
test('se leen las noticias más pertinentes y también las del comienzo', () => {
  const l = [...Array(20)].map((_, k) => nota(k, hoy(k), ['Río Claro', 'Vecinos', 'Minera', 'Alcalde', 'Pesca', 'Lluvia', 'Escuela', 'Feria', 'Camino', 'Puente'][k % 10] + ' asunto' + k + ' tema' + k * 7)), e = Mesa.elegir(l, 'río claro', 9);
  assert.equal(e.length, 9); assert.equal(e[0].fecha, hoy(19)); assert.ok(Mesa.elegir(l.map((x, k) => ({ ...x, titulo: k === 0 ? 'Baja la tarifa en enero del río claro' : x.titulo, orden: 19 - k })), 'río claro', 9).some(x => x.fecha === hoy(0)), 'la más nueva se lee siempre'); assert.deepEqual(e.map(x => x.fecha), e.map(x => x.fecha).sort());
  assert.equal(Mesa.elegir([nota(1, hoy(1), 'La minera frena sus descargas al río'), nota(2, hoy(2), 'La minera frena sus descargas al río Claro')], 'río', 5).length, 1, 'la misma nota no se lee dos veces');
});
const doble = resp => { const pedidos = []; return { pedidos, api: async (ruta, o) => {
  const paso = o ? o.body.paso : ruta.split('?')[0]; pedidos.push(paso); const x = resp && resp[paso]; if (x instanceof Error) throw x; if (x !== undefined) return typeof x === 'function' ? x(o ? o.body : ruta) : x;
  if (paso === 'casos') return { casos: [{ nombre: 'descargas al río Claro', noticias: [0, 1], empresas: ['Minera Quebrada'] }] }; if (paso === '/lobby/empresa') return { ...LOBBY[0], total: 5 }; if (paso === '/prensa' && !/dias=360/.test(ruta)) return { articulos: [] }; if (paso === '/prensa') return { articulos: [{ titulo: 'Informe advierte metales en el río Claro', extracto: 'Un informe de la DGA advirtió de metales en el río Claro por las descargas.', medio: 'viejo.cl', fecha: '2025-06-03', url: 'https://viejo.cl', orden: 0 }] };
  if (paso === 'leer') return { eventos: H._noticiasDe(o.body.noticias).map(n => ({ cita: n.texto.replace(/\.$/, ''), quien: /DGA/.test(n.texto) ? 'DGA' : /SMA/.test(n.texto) ? 'SMA' : '', ini: /SMA/.test(n.texto) ? '2026-12-02' : n.fecha, fin: /SMA/.test(n.texto) ? '2026-12-02' : n.fecha, publicada: !/SMA/.test(n.texto), n: n.ref })) };
  if (paso === 'tipos') return { tipos: Object.fromEntries(o.body.eventos.map(e => [e.id, /advirtió/.test(e.cita) ? 'aviso' : /ordenó/.test(e.cita) ? 'accion' : 'hecho'])) }; if (paso === 'lobby') return { tratan: ['a4'], miradas: 5 };
  if (paso === 'cifras') return { cifras: [] }; if (paso === 'hipotesis') return { hipotesis: [{ texto: 'x', base: [o.body.eventos[0].id], otra: false }] }; return callado(() => conIA(paso === 'cruzar' ? [{ revision: [1, 2, 3].map(n => ({ n, mismo: true, del_tema: true })) }] : [], () => H.mesa(o.body)).then(z => z.r)); } }; };
const DOS = [nota(1, '2026-12-13', NOTAS[0].titulo, 'El 2 de diciembre, la SMA ordenó frenar las descargas de Minera Quebrada.'), nota(2, '2026-12-04', 'La empresa responde', NOTAS[1].texto)];
test('caso, lectura, hipótesis y hallazgo: las noticias se leen una sola vez', async () => {
  const { api, pedidos } = doble(), avisos = [], o = { api, pregunta: Q, hoy, noticias: DOS, aviso: p => avisos.push(p.map(x => x.s[0]).join('')) };
  const [caso] = await Mesa.casos(o); assert.deepEqual([caso.nombre, caso.n, caso.nueva.fecha], ['descargas al río Claro', 2, '2026-12-13']);
  const E = await Mesa.leer({ ...o, caso }); assert.equal(E.antes, 1); assert.equal(E.noticias[E.eventos.find(e => e.tipo === 'aviso').n].medio, 'viejo.cl', 'cada hecho apunta a su noticia'); assert.equal(avisos.at(-1), 'lll');
  assert.equal((await Mesa.hipotesis({ ...o, camino: 'control' }, E)).length, 1);
  const Z = await Mesa.juntar({ ...o, hipotesis: HIP }, E); assert.equal(Z.h.tipo, 'demora'); assert.match(Z.h.texto, /3 de junio de 2025.*2 de diciembre de 2026.*Puede haber habido otras acciones/); assert.deepEqual(Z.reu.map(r => r.id), ['a4']); assert.equal(avisos.at(-1), 'llll'); assert.equal(E.h, undefined, 'lo leído sirve para otra hipótesis');
  assert.deepEqual(pedidos.filter(p => p[0] !== '/'), ['casos', 'leer', 'leer', 'tipos', 'hipotesis', 'cifras', 'lobby', 'cruzar', 'contar']);
});
test('un caso escrito por la persona tiene su propia búsqueda', async () => {
  const { api, pedidos } = doble(); await Mesa.leer({ api, pregunta: Q, hoy, noticias: DOS, caso: { nombre: 'Metales en el río Claro', urls: [], empresas: [], escrito: true } }); assert.equal(pedidos[0], '/prensa');
});
test('si un paso falla se sigue; si se acaba el uso se dice; cancelar conserva lo encontrado', async () => {
  const o = d => ({ api: d.api, pregunta: Q, hipotesis: HIP, hoy, noticias: DOS, caso: { nombre: '', urls: [], empresas: ['Minera Quebrada'] } });
  let d = doble({ cifras: new Error('x'), lobby: new Error('x'), '/prensa': new Error('x'), '/lobby/empresa': new Error('x') }), Z = await Mesa.juntar(o(d), await Mesa.leer(o(d))); assert.equal(Z.h, null); assert.ok(Z.pista); assert.equal(Z.sinLobby, true);
  await assert.rejects(Mesa.leer(o(doble({ leer: Object.assign(new Error('Llegaste al máximo'), { status: 429 }) }))), /máximo/); await assert.rejects(Mesa.leer(o(doble({ leer: new Error('La IA no pudo responder ahora.') }))), /no pudo responder/);
  d = doble({ cruzar: Object.assign(new Error('Llegaste al máximo'), { status: 429 }) }); const E = await Mesa.leer(o(d)); await assert.rejects(Mesa.juntar(o(d), E), /máximo/); assert.ok(E.eventos.length);
  let n = 0; const C = await Mesa.leer({ ...o(doble()), sigue: () => n++ < 4 }); assert.ok(C.cortado && C.eventos.length);
});

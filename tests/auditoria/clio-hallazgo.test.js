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
const N = H._noticiasDe(NOTAS), hecho = (noticia, cita, cuando, tipo, quien) => ({ noticia, cita, cuando, tipo, quien });
const AVISO = hecho('N1', 'En 2025, un informe de la DGA ya advertía de metales en el río Claro', '2025', 'aviso', 'DGA'), ACCION = hecho('N1', 'El 2 de diciembre, la SMA ordenó frenar las descargas de Minera Quebrada', '2026-12-02', 'accion', 'SMA'), DICHO = hecho('N2', 'Minera Quebrada aseguró que las descargas al río Claro terminaron', '', 'dicho', 'Minera Quebrada');
const LECTURA = H._leerLectura({ caso: 'descargas al río Claro', empresas: ['Minera Quebrada', 'Superintendencia', 'Minera Inventada'], hechos: [ACCION, AVISO, DICHO, hecho('N2', 'La empresa sabía del problema y lo calló por años', '', 'aviso', '')] }, N);
const REU = (fecha, con, materia, k) => ({ id: 'a' + k, fecha, con, materia });
const LOBBY = [{ empresa: 'Minera Quebrada', desde: '2026-01-02', hasta: '2026-12-28', hay_mas: false, reuniones: [
  REU('2026-03-01', 'Ana Rojas: Jefa: SERVICIO DE EVALUACION AMBIENTAL', 'Proyecto nuevo', 1), REU('2026-05-01', 'Ana Rojas: Jefa: SERVICIO DE EVALUACION AMBIENTAL', 'Proyecto nuevo', 2), REU('2026-06-01', 'Ana Rojas: Jefa: SERVICIO DE EVALUACION AMBIENTAL', 'Proyecto nuevo', 3),
  REU('2026-11-16', 'Luis Soto: Jefe: SUPERINTENDENCIA DEL MEDIO AMBIENTE', 'Manejo de aguas', 4), REU('2026-12-20', 'Luis Soto: Jefe: SUPERINTENDENCIA DEL MEDIO AMBIENTE', 'Otra', 5)] }];
const conIA = async (cola, fn) => {
  const f = global.fetch, antes = [process.env.GROQ_API_KEY, process.env.GEMINI_API_KEY], pedidos = []; process.env.GROQ_API_KEY = 'x'; delete process.env.GEMINI_API_KEY;
  global.fetch = async (u, o) => { pedidos.push(JSON.parse(o.body)); const j = cola.shift(); return j ? { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(j) } }], usage: {} }) } : { ok: false, status: 500, json: async () => ({}) }; };
  const w = console.warn; console.warn = () => {};
  try { return { r: await fn(), pedidos }; } finally { console.warn = w; global.fetch = f; antes[0] === undefined ? delete process.env.GROQ_API_KEY : process.env.GROQ_API_KEY = antes[0]; if (antes[1] !== undefined) process.env.GEMINI_API_KEY = antes[1]; }
};
const cuerpo = mas => ({ pregunta: Q, hipotesis: HIP, caso: LECTURA.caso, eventos: LECTURA.eventos, lobby: LOBBY, ...mas });

test('solo quedan hechos copiados tal cual de su noticia, con la fecha que dice la frase', () => {
  assert.deepEqual(LECTURA.eventos.map(e => [e.tipo, e.ini, !!e.anio, !!e.publicada]), [['aviso', '2025-01-01', true, false], ['accion', '2026-12-02', false, false], ['dicho', '2026-12-04', false, true]]);
  assert.deepEqual(LECTURA.empresas, ['Minera Quebrada']); assert.equal(LECTURA.caso, 'descargas al río Claro');
  assert.equal(H._leerLectura({ caso: 'el escándalo del puerto', hechos: [], empresas: [] }, N).caso, '');
  assert.equal(H._leerLectura({ hechos: [1, 2, 3].map(() => hecho('N1', 'Una frase que no está escrita en ninguna parte', '', 'hecho', '')) }, N), null, 'si no copió nada, se intenta con otro modelo');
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
test('los cruces: cuánto pasó entre el aviso y la acción, y quién se reunió antes de actuar', () => {
  const l = H._cruces(LECTURA.eventos, LOBBY, Q + ' ' + LECTURA.caso), de = t => l.find(x => x.tipo === t);
  assert.deepEqual(l.map(x => x.tipo), ['demora', 'reunion', 'lobby']);
  assert.match(de('demora').texto, /Aviso en 2025.*2 de diciembre de 2026.*registró 4 reuniones de lobby/); assert.doesNotMatch(de('demora').texto, /pasaron/, 'con solo el año no se cuentan días');
  assert.match(de('reunion').texto, /2 reuniones con Minera Quebrada.*16 de noviembre de 2026, 16 días antes/); assert.deepEqual(de('reunion').reuniones, ['a4']);
  assert.match(de('lobby').texto, /5 reuniones.*Servicio de Evaluacion Ambiental: 3 veces.*«claro»/i);
  assert.deepEqual(H._cruces(LECTURA.eventos.filter(e => e.tipo === 'dicho'), [], Q), []); assert.doesNotMatch(JSON.stringify(l), /influy|porque|culpa/);
});
test('la IA elige y cuenta; si exagera, acusa o agrega cifras, va la frase calculada', async () => {
  const bien = { cruce: 'C2', choque: [], titular: 'La SMA se reunió con Minera Quebrada 16 días antes de ordenar que frenara las descargas', importa: 'Muestra que la autoridad y la empresa ya conversaban en esas fechas.', pregunta: '¿Qué te gustaría saber de esa reunión?' };
  let x = await conIA([bien], () => H.hallar(cuerpo())); assert.equal(x.r.hallazgo.titular, bien.titular); assert.deepEqual([x.r.hallazgo.tipo, x.r.hallazgo.reuniones, x.r.otros.length], ['reunion', ['a4'], 2]);
  assert.match(x.pedidos[0].messages[0].content, /Una reunión de lobby es legal/);
  for (const titular of ['La SMA ignoró durante meses lo que hacía Minera Quebrada en el río', 'La SMA se reunió con Minera Quebrada 40 días antes de actuar contra ella', 'Nadie hizo nada mientras Minera Quebrada seguía con las descargas', 'Minera Quebrada sobornó a la SMA para seguir con las descargas']) {
    x = await conIA([{ ...bien, titular }], () => H.hallar(cuerpo())); assert.match(x.r.hallazgo.titular, /^SMA y Minera Quebrada se reunieron 16 días antes/, titular);
  }
  x = await conIA([], () => H.hallar(cuerpo())); assert.equal(x.r.hallazgo.tipo, 'demora', 'sin IA se muestra el cruce más fuerte'); assert.equal(x.r.hallazgo.ia, false);
});
test('dos versiones que no calzan se muestran con sus dos frases', async () => {
  const { r } = await conIA([{ cruce: '', choque: ['E3', 'E2'], titular: 'x', importa: '', pregunta: '' }], () => H.hallar(cuerpo()));
  assert.equal(r.hallazgo.tipo, 'choque'); assert.match(r.hallazgo.texto, /la SMA ordenó frenar.*aseguró que las descargas/); assert.deepEqual(r.hallazgo.eventos, ['E2', 'E3']);
});
test('sin cruce se dice y se entrega la mejor pista; lo que llega del navegador se revisa', async () => {
  const { r, pedidos } = await conIA([], () => H.hallar(cuerpo({ lobby: [], eventos: LECTURA.eventos.filter(e => e.tipo === 'accion') }))); assert.deepEqual([r.hallazgo, r.pista, pedidos.length], [null, 'E1', 0]);
  const m = await conIA([], () => H.hallar(cuerpo({ lobby: [{ empresa: 'X', reuniones: 'no' }, null], eventos: [{ cita: { a: 1 } }, null, { ...LECTURA.eventos[0], n: 99 }] }))); assert.deepEqual(m.r, { hallazgo: null, pista: null, otros: [] });
  await assert.rejects(H.hallar({}), e => e.status === 400);
});
test('leer las noticias cabe en el límite por minuto de una cuenta gratuita', async () => {
  const largas = Array.from({ length: 20 }, (_, k) => ({ titulo: 'Titular ' + k + ' ' + 'palabra '.repeat(30), texto: 'texto largo '.repeat(300), medio: 'medio.cl', fecha: '2026-12-01' }));
  const { pedidos } = await conIA([{ caso: '', empresas: [], hechos: [] }], () => H.leer({ pregunta: Q, hipotesis: HIP, noticias: largas }));
  const letras = pedidos[0].messages.reduce((n, m) => n + m.content.length, 0); assert.ok(letras / 3.4 + pedidos[0].max_tokens < 8000, letras + ' letras');
});

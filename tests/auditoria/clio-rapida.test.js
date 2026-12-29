// Clío, investigación rápida: nace apagada, su opinión no guarda quién es la persona y solo el equipo lee las respuestas. Sin red ni base de datos.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { inyectar, inyectarPaquete, cargar } = require('./_dobles');
const leer = p => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');

const rutas = {}, router = new Proxy({}, { get: (_, m) => (p, ...h) => { if (typeof p === 'string') rutas[m + ' ' + p] = h; } });
const express = () => ({}); express.Router = () => router; inyectarPaquete('express', express); inyectarPaquete('mongoose', { connection: { readyState: 1 } });
const auth = () => {}, creadas = [];
let guardadas = [];
inyectar('logodemocracy-api/src/models/ClioOpinion.js', { create: async o => { creadas.push(o); }, find: () => ({ sort() { return this; }, limit() { return this; }, lean: async () => guardadas }) });
const reportes = []; inyectar('logodemocracy-api/src/models/ClioReporte.js', { create: async o => { reportes.push(o); }, find: () => ({ sort() { return this; }, limit() { return this; }, lean: async () => reportes }) });
inyectar('logodemocracy-api/src/models/ClioInvestigacion.js', {});
inyectar('logodemocracy-api/src/models/ClioUsoIA.js', { ClioUsoIA: {}, ClioPedido: {} });
inyectar('logodemocracy-api/src/models/ClioCache.js', {});
inyectar('logodemocracy-api/src/config/mongooseServerless.js', { mongooseServerless: () => {} });
inyectar('logodemocracy-api/src/middlewares/auth.js', { requireAuth: auth, optionalAuth: auth });
inyectar('logodemocracy-api/src/middlewares/rateLimit.js', { limitar: () => () => {}, clientIp: () => 'x', num: (v, d) => d });
inyectar('logodemocracy-api/src/services/clio/asistente.js', {});
inyectar('modules/presupuestoIA.js', { conPresupuesto: (o, f) => f() });
cargar('logodemocracy-api/src/routes/clioRoutes.js');
const llamar = async (h, req) => { const r = { codigo: 200, status(c) { this.codigo = c; return this; }, json(o) { this.cuerpo = o; return this; }, set() {} }; await h(req, r); return r; };

test('la encuesta guarda respuestas y el día, nunca quién fue; el tema, solo con permiso', async () => {
  const h = rutas['post /opiniones'].at(-1), envia = body => llamar(h, { body, user: { _id: 'u' }, headers: { 'x-forwarded-for': '1.1.1.1' } });
  assert.equal((await envia({ modo: 'fondo', encontro: 'si', sirvio: ['balance', 'invento'], confia: 'parte', cambio: 'rapida', textos: { cambio: '  Menos  pasos. Escríbeme a ana@ejemplo.cl o al +56 9 1234 5678, RUT 12.345.678-5 ' }, userId: 'u' })).codigo, 201);
  assert.deepEqual(Object.keys(creadas[0]).sort(), ['cambio', 'confia', 'dia', 'encontro', 'modo', 'sirvio', 'textos']); assert.deepEqual(creadas[0].sirvio, ['balance']);
  assert.equal(creadas[0].textos.cambio, 'Menos pasos. Escríbeme a [correo] o al [teléfono], RUT [RUT]'); assert.match(creadas[0].dia, /^\d{4}-\d\d-\d\d$/);
  await envia({ encontro: 'no', tema: 'el río Mapocho' }); assert.equal(creadas.at(-1).tema, 'el río Mapocho');
  await envia({ encontro: 'si', confia: 'no', costo: 'a'.repeat(900) }); assert.equal(creadas.at(-1).costo.length, 500, 'la pantalla anterior todavía sirve');
});
test('una encuesta vacía o con respuestas inventadas no se guarda', async () => {
  const h = rutas['post /opiniones'].at(-1), antes = creadas.length;
  for (const body of [{}, null, { encontro: { $ne: 1 } }, { sirvio: 'balance' }, { textos: { otra: 'x' } }]) assert.equal((await llamar(h, { body })).codigo, 400);
  assert.equal(creadas.length, antes);
});
test('«Esto está mal» guarda la frase y su fuente, sin saber de quién', async () => {
  const h = rutas['post /reportes'].at(-1), r = await llamar(h, { body: { lugar: 'balance', frase: 'Falta una medición del agua', fuente: 'Radio, 15-12-2026', motivo: 'yaestaba', texto: 'Está en la quinta pieza', userId: 'u' }, user: { _id: 'u' } });
  assert.equal(r.codigo, 201); assert.deepEqual(Object.keys(reportes[0]).sort(), ['dia', 'frase', 'fuente', 'lugar', 'motivo', 'texto']);
  assert.equal((await llamar(h, { body: { frase: '' } })).codigo, 400); await llamar(h, { body: { frase: 'Una frase mala', motivo: { $gt: '' }, lugar: '<b>' } }); assert.deepEqual([reportes[1].motivo, reportes[1].lugar], ['otro', 'otro']);
});
test('solo el equipo de revisión lee las respuestas', async () => {
  const h = rutas['get /opiniones'].flat(); assert.ok(h.includes(auth));
  let paso = false; const r = { status(c) { this.codigo = c; return this; }, json() { return this; } };
  h.at(-2)({ user: { role: 'user', email: 'a@ejemplo.cl' } }, r, () => { paso = true; });
  assert.equal(r.codigo, 403); assert.equal(paso, false);
  guardadas = [{ encontro: 'si', confia: 'no', costo: 'Nada', dia: '2026-12-26' }, { modo: 'fondo', encontro: 'si', molesto: ['demora', 'confuso'], textos: { molesto: 'Tardó' }, dia: '2026-12-29' }];
  const o = (await llamar(h.at(-1), {})).cuerpo; assert.deepEqual([o.total, o.fondo, o.preguntas.encontro.si, o.preguntas.molesto.demora, o.comentarios.length, o.reportes.length], [2, 1, 2, 1, 2, 2]);
});
const js = leer('assets/js/clio-rapida.js');
test('la pantalla no guarda sola, no llama prueba a una coincidencia y respeta su interruptor', () => {
  assert.ok(!/corroborad|\bcomprobado\b/i.test(js));
  assert.match(js, /if \(!LDModulos\.activo\('clio-rapida'\)\)/);
  assert.equal(js, leer('public/assets/js/clio-rapida.js'));
});
test('a la IA no van las personas que asistieron a una reunión', () => {
  const X = require('../../assets/js/clio-cruces.js'), c = js.slice(js.indexOf('  function paraIA('), js.indexOf('  function reunir('));
  const k = js.match(/  function clase[\s\S]*?congreso' };/)[0], paraIA = new Function('X', 'plano', k + c + 'return paraIA;')(X, X.plano);
  const x = { titulo: 'Subsecretario de Energía', sub: 'Juana Pérez Soto', rep: 'Juana Pérez Soto', resumen: 'Tarifas', fecha: '2026-05-01', nota: { texto: 'Asistió: Juana Pérez Soto', fuente: 'InfoLobby' } };
  assert.doesNotMatch(JSON.stringify(paraIA('lobby', x)), /Juana/);
  assert.match(paraIA('lobby', { ...x, rep: 'Eléctrica Ejemplo S.A.' }).texto, /En representación de: Eléctrica Ejemplo S\.A\./);
});
test('las palabras de búsqueda conservan las cortas y las siglas, y dejan fuera las que no dicen el tema', () => {
  const t = leer('assets/js/clio-tema.js'), V = new Function('return ' + t.match(/var VACIAS = ('[^']*')/)[1])();
  const claves = new Function('VACIAS', t.slice(t.indexOf('  function claves('), t.indexOf('  function editable(')) + 'return claves;')(V);
  assert.deepEqual(claves('la cuenta de la luz'), ['cuenta', 'luz']);
  assert.deepEqual(claves('las AFP me están robando mi jubilación'), ['afp', 'jubilación']);
  assert.deepEqual(claves('¿Quién se lleva la plata del litio?'), ['plata', 'litio']);
});

test('las leyes del piloto nombran la frase tal cual, van de la más nueva a la más antigua y dicen si tienen votaciones', () => {
  const { buscarFrases, _tokens } = require('../../logodemocracy-api/src/services/clio/buscador.js');
  const TEMAS = new Function('return ' + leer('assets/js/clio-rapida.js').match(/var TEMAS = (\[\[[\s\S]*?\]\]);/)[1])();
  for (const [nombre, palabras] of TEMAS) {
    const frases = palabras.split(','), l = buscarFrases(frases);
    assert.ok(frases.length <= 5, nombre); assert.equal(new Set(l.map(x => x.boletin)).size, l.length, nombre);
    for (const x of l) assert.ok(frases.some(f => _tokens(f).every(t => _tokens(x.titulo).includes(t))), nombre + ': ' + x.titulo);
    // Las cuatro primeras son las más nuevas; la quinta puede ser la que tiene votaciones.
    for (let i = 1; i < Math.min(4, l.length); i++) assert.ok(l[i - 1].fecha_ingreso >= l[i].fecha_ingreso, nombre);
    if (l.some(x => x.votado)) assert.ok(l.slice(0, 5).some(x => x.votado), nombre);
  }
  assert.ok(buscarFrases(['crimen organizado']).length > 5);
  assert.deepEqual(buscarFrases(['listas de espera salud']), [], 'la ley de pesca no nombra la salud');
  assert.deepEqual(buscarFrases([]), []); assert.deepEqual(buscarFrases(['de la', '']), []);
});
test('la copia de proyectos votados lleva fecha y no promete más de lo que publica la BCN', () => {
  const v = JSON.parse(leer('logodemocracy-api/src/services/clio/data/votados.json')), { COBERTURA } = require('../../logodemocracy-api/src/services/clio/votaciones.js');
  assert.match(v.generado, /^\d{4}-\d\d-\d\d$/); assert.ok(Object.keys(v.votados).length > 500);
  for (const [b, f] of Object.entries(v.votados)) { assert.match(b, /^\d{1,6}-\d{2}$/); assert.ok(f <= COBERTURA.hasta, b); }
});

/* ---------- El tutor con IA ---------- */
const G = cargar('logodemocracy-api/src/services/clio/rapida.js');
const Q = '¿Por qué sube la cuenta de la luz?', HIP = 'Las distribuidoras ganan más con cada alza';
const H = G._hechosDe([{ texto: 'Noticia: «Tarifas eléctricas suben 20 %». Resumen: el alza regirá en enero', fecha: '2026-06-01', fuente: 'medio.cl' }, { texto: 'Audiencia de lobby con Ana Rojas, Ministra de Energía. En representación de: Eléctrica Ejemplo S.A.', fecha: '2026-05-20', fuente: 'InfoLobby' }, { texto: 'Proyecto de ley sobre la cuenta pública presidencial', fecha: '2026-12-01', fuente: 'Cámara' }]);
const resp = (c, mas) => ({ pertinentes: ['H1', 'H2'], conclusiones: c, falta: 'Falta saber cuánto ganó la empresa', pregunta: '¿Quién aprobó el alza?', siguiente: 'responsables', ...mas });
test('las hipótesis suenan a conversación: sin jerga, acusaciones, nombres nuevos ni cifras', () => {
  const gana = 'Las empresas eléctricas ganan más cada vez que sube la cuenta', control = 'Nadie revisa si lo que cobran es justo', frases = ['tarifas eléctricas', 'de la'];
  const p = (o, f = frases) => G._leerPartida({ sospechas: o, frases: f }, Q);
  assert.deepEqual(p({ gana, control }).hipotesis.slice(0, 2), [gana, control]); assert.deepEqual(p({ gana }).frases, ['tarifas eléctricas']);
  // Las tres que escribió la IA real el 28 de diciembre de 2026
  const reales = { gana: 'Las tarifas eléctricas se incrementaron por cambios regulatorios que permiten mayores costos a los generadores.', control: 'Los costos de producción de energía aumentaron por la escasez de combustibles y recursos renovables.', ley: 'Las empresas distribuidoras trasladan a los usuarios los gastos de inversión en infraestructura.' };
  const r = p(reales); assert.equal(r.hipotesis.length, 3); assert.ok(r.hipotesis.every(h => !Object.values(reales).includes(h)));
  const malas = { gana: 'Las empresas roban a sus clientes cada mes', control: 'La empresa Enel sube el precio a su gusto', ley: 'La cuenta subió 60 pesos sin aviso', decidio: '¿Será culpa de la ley vigente en el país?' };
  assert.ok(p(malas).hipotesis.every(h => !Object.values(malas).includes(h)));
  assert.equal(p({ gana, control }, []), null);
  for (const m of [Q, 'las AFP']) assert.equal(new Set(G._leerPartida({ sospechas: {}, frases }, m).hipotesis).size, 3);
});
test('ni jerga ni tareas en el tutor, y ninguna conclusión habla de las fuentes', () => {
  const con = pregunta => G._leerEnfoque(resp([], { pregunta }), H, Q, HIP).pregunta;
  for (const x of ['¿Qué decisión regulatoria específica desencadenó la descongelación de la tarifa eléctrica?', '¿Qué indicios hay de que la empresa haya cambiado algo?', '¿Qué documentos muestran el alza?']) assert.equal(con(x), '', x);
  assert.equal(con('Si sabían que venía el alza, ¿por qué nadie la frenó?'), 'Si sabían que venía el alza, ¿por qué nadie la frenó?');
  assert.equal(G._leerEnfoque(resp([{ texto: 'Todas las fuentes citan el alza de tarifas, sin mencionar a otro organismo', hechos: ['H1'], sentido: 'favor' }]), H, Q, HIP), null);
  for (const e of require('../../assets/js/clio-cruces.js').ENFOQUES) assert.match(e.tutor, /\?$/);
});
test('un enfoque deja fuera lo ajeno al tema y descarta conclusiones con cifras o nombres que no citan', () => {
  const r = G._leerEnfoque(resp([{ texto: 'La ministra Ana Rojas recibió a Eléctrica Ejemplo S.A. antes del alza de tarifas', hechos: ['H1', 'H2'], sentido: 'favor' }, { texto: 'Las tarifas subieron 45 % en un mes', hechos: ['H1'], sentido: 'favor' }, { texto: 'La empresa Enel pidió el alza de tarifas', hechos: ['H1'], sentido: 'favor' }, { texto: 'Hay corrupción detrás de las tarifas', hechos: ['H1'], sentido: 'favor' }, { texto: 'Algo sobre las tarifas del próximo enero', hechos: ['H9'], sentido: 'contra' }]), H, Q, HIP);
  assert.equal(r.conclusiones.length, 1); assert.deepEqual(r.conclusiones[0].hechos, [0, 1]); assert.deepEqual(r.pertinentes, [0, 1]);
  assert.equal(r.siguiente, 'responsables'); assert.equal(r.pregunta, '¿Quién aprobó el alza?');
  assert.equal(G._leerEnfoque(resp([{ texto: 'Las tarifas subieron 45 % en un mes', hechos: ['H1'], sentido: 'favor' }]), H, Q, HIP), null, 'si nada tiene respaldo, se prueba con otro modelo');
  assert.deepEqual(G._leerEnfoque(resp([], { pertinentes: [] }), H, Q, HIP).conclusiones, [], 'que nada trate del tema es una respuesta válida');
});
test('un enfoque completo: dos lecturas de la IA, y la balanza sale de lo que quedó en pie', async () => {
  const fetchReal = global.fetch, claves = [process.env.GROQ_API_KEY, process.env.GEMINI_API_KEY]; process.env.GROQ_API_KEY = 'x'; delete process.env.GEMINI_API_KEY;
  const cola = [resp([{ texto: 'Las tarifas eléctricas suben y el alza regirá en enero', hechos: ['H1'], sentido: 'contra' }, { texto: 'La ministra Ana Rojas recibió a Eléctrica Ejemplo S.A. antes del alza', hechos: ['H1', 'H2'], sentido: 'favor' }]), { revision: [{ n: 1, respaldado: true, mismo_tema: true, inclina: 'contra' }, { n: 2, respaldado: false, mismo_tema: true, inclina: 'favor' }] }], pedidos = [];
  global.fetch = async (u, o) => { pedidos.push(JSON.parse(o.body)); return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(cola.shift()) } }], usage: {} }) }; };
  try {
    const r = await G.enfoque({ enfoque: 'dinero', pregunta: Q, hipotesis: HIP, hechos: H, hechos_enfoques: ['ley', 'x'] });
    assert.equal(r.conclusiones.length, 1); assert.equal(r.lectura, 'debilita'); assert.equal(pedidos.length, 2);
    const s = pedidos[0].messages[0].content; assert.match(s, /Sigue el dinero/); assert.match(s, /No nombres a particulares/); assert.doesNotMatch(s.split('"siguiente"')[1], /Qué dice la ley/);
    await assert.rejects(G.enfoque({ enfoque: 'x', pregunta: Q, hipotesis: HIP, hechos: H }), e => e.status === 400);
    await assert.rejects(G.enfoque({ enfoque: 'ley', pregunta: Q, hipotesis: HIP, hechos: [] }), e => e.status === 400);
  } finally { global.fetch = fetchReal; claves[0] === undefined ? delete process.env.GROQ_API_KEY : process.env.GROQ_API_KEY = claves[0]; if (claves[1] !== undefined) process.env.GEMINI_API_KEY = claves[1]; }
});
test('si ninguna conclusión queda en pie, lo pide una vez más; el tutor no da tareas', async () => {
  assert.equal(G._leerEnfoque(resp([], { pregunta: '¿Qué documentos muestran el alza de las tarifas?' }), H, Q, HIP).pregunta, '');
  const fetchReal = global.fetch, antes = [process.env.GROQ_API_KEY, process.env.GEMINI_API_KEY]; process.env.GROQ_API_KEY = 'x'; delete process.env.GEMINI_API_KEY;
  const c = [{ texto: 'Las tarifas eléctricas suben y el alza regirá en enero', hechos: ['H1'], sentido: 'contexto' }], pedidos = [];
  let cola = [resp([]), resp(c), { revision: [{ n: 1, respaldado: true, mismo_tema: true }] }];
  global.fetch = async (u, o) => { pedidos.push(o.body); const j = cola.shift(); return j ? { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(j) } }], usage: {} }) } : { ok: false, status: 500, json: async () => ({}) }; };
  try {
    const b = { enfoque: 'dinero', pregunta: Q, hipotesis: HIP, hechos: H };
    let r = await G.enfoque(b); assert.equal(r.conclusiones.length, 1); assert.equal(r.lectura, 'no_alcanza'); assert.match(pedidos[1], /intento anterior/);
    cola = [resp([{ ...c[0], sentido: 'favor' }]), { revision: [{ n: 1, respaldado: true, mismo_tema: true, inclina: 'nada' }] }]; r = await G.enfoque(b); assert.deepEqual([r.conclusiones[0].sentido, r.lectura], ['contexto', 'no_alcanza'], 'si las dos lecturas no coinciden, no inclina la balanza');
    cola = [resp([])]; r = await G.enfoque(b); assert.deepEqual([r.conclusiones, r.pertinentes], [[], [0, 1]], 'si la segunda vuelta falla, sirve la primera');
  } finally { global.fetch = fetchReal; antes[0] === undefined ? delete process.env.GROQ_API_KEY : process.env.GROQ_API_KEY = antes[0]; if (antes[1] !== undefined) process.env.GEMINI_API_KEY = antes[1]; }
});
test('sin cuenta hay un tope por conexión, y las rutas se cierran con el interruptor', () => {
  const h = rutas['post /rapida/enfoque']; assert.equal(h.length, 5, 'base, sesión, clave propia, tope sin cuenta y respuesta'); assert.ok(!h.includes(undefined));
  assert.equal(require('../../modules/modulosSitio').moduloDeRuta('/api/clio/rapida/partir'), 'clio-rapida');
});

/* ---------- Seguir el hilo ---------- */
const conIA = async (cola, fn) => {
  const f = global.fetch, antes = [process.env.GROQ_API_KEY, process.env.GEMINI_API_KEY], pedidos = []; process.env.GROQ_API_KEY = 'x'; delete process.env.GEMINI_API_KEY;
  global.fetch = async (u, o) => { pedidos.push(JSON.parse(o.body).messages); const j = cola.shift(); return j ? { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(j) } }], usage: {} }) } : { ok: false, status: 500, json: async () => ({}) }; };
  try { return { r: await fn(), pedidos }; } finally { global.fetch = f; antes[0] === undefined ? delete process.env.GROQ_API_KEY : process.env.GROQ_API_KEY = antes[0]; if (antes[1] !== undefined) process.env.GEMINI_API_KEY = antes[1]; }
};
test('el plan son comprobaciones que se pueden buscar, y su propio ejemplo pasa los filtros', () => {
  const [q, r] = G._EJEMPLO_PLAN, [preg, hip] = q.split('\n').map(x => x.replace(/^[^:]+: /, ''));
  assert.deepEqual(G._leerPlan(r, preg, hip).comprobaciones.map(c => c.id), ['c1', 'c2', 'c3']);
  const c = (texto, mas) => ({ texto, frase: 'alza luz', fuentes: ['lobby', 'contratos'], ...mas });
  const p = G._leerPlan({ comprobaciones: [c('Las empresas eléctricas se reunieron con las autoridades antes del alza'), c('La empresa Enel pidió subir los precios'), c('La luz subió 25 veces más que los sueldos'), c('El Congreso habló del alza y no hizo nada', { fuentes: [] }), c(HIP)] }, Q, HIP).comprobaciones;
  assert.deepEqual(p.map(x => x.fuentes), [['lobby'], ['lobby', 'leyes']]); assert.equal(G._leerPlan({ comprobaciones: [] }, Q, HIP), null);
});
test('las pistas salen de las noticias tal cual: nada que la IA agregue, ni medios ni organismos', () => {
  const n = G._hechosDe([{ texto: 'Noticia: «Enel y CGE defienden el alza». Resumen: la Comisión Nacional de Energía anunció el alza de julio', fecha: '2026-06-10', fuente: 'latercera.com' }]);
  const p = G._leerPistas({ empresas: ['Enel', 'CGE', 'Saesa', 'Comisión Nacional de Energía', 'La Tercera', 'En'], leyes: ['Ley inventada'], fecha: '2026-07-01', hecho: 'anunció el alza de julio' }, n);
  assert.deepEqual(p, { empresas: ['Enel', 'CGE'], leyes: [], fecha: null, hecho: 'anunció el alza de julio' });
  assert.equal(G._leerPistas({ empresas: [], fecha: '2026-06-10' }, n).fecha, '2026-06-10');
});
test('una cifra en palabras se revisa igual que en números', () => {
  const b = 'El alza llega a 24,9 % y el promedio es de 10 % en 3 regiones';
  for (const x of ['sube casi veinticinco por ciento', 'afecta a la mitad de los hogares', 'pagarán el doble', 'cinco millones de pesos', 'cuarenta y dos comunas', 'ciento veinte días']) assert.equal(G._cifraAjena(x, b), true, x);
  for (const x of ['sube diez por ciento', 'en tres regiones', 'dos reuniones en cuatro noticias', 'uno de los cambios', 'veinticuatro por ciento']) assert.equal(G._cifraAjena(x, b), false, x);
});
test('una deducción se corta o no inclina la balanza', () => {
  // Las dos que escribió la IA real el 28 de diciembre de 2026
  assert.equal(G._sinDeduccion('El proyecto busca ordenar la deuda del sector eléctrico y financiarla, lo que sugiere que las distribuidoras recibirán recursos adicionales.'), 'El proyecto busca ordenar la deuda del sector eléctrico y financiarla.');
  assert.equal(G._sinDeduccion('La Comisión Nacional de Energía anunció el aumento de la cuenta, por lo que es la autoridad que decide.'), 'La Comisión Nacional de Energía anunció el aumento de la cuenta.');
  assert.equal(G._leerEnfoque(resp([{ texto: 'Eléctrica Ejemplo S.A. parece haber pedido el alza de tarifas', hechos: ['H1', 'H2'], sentido: 'favor' }]), H, Q, HIP).conclusiones[0].sentido, 'contexto');
});
test('para que algo se cumpla hacen falta dos tipos de fuente', () => {
  const c = (sentido, ...tipos) => ({ sentido, tipos });
  assert.equal(G._estado([c('favor', 'prensa', 'lobby')]), 'cumple'); assert.equal(G._estado([c('favor', 'prensa'), c('contexto', 'lobby')]), 'cumple_una');
  assert.equal(G._estado([c('contra', 'prensa'), c('contra', 'congreso')]), 'no_cumple'); assert.equal(G._estado([c('favor', 'prensa'), c('contra', 'lobby')]), 'dividido'); assert.equal(G._estado([c('contexto', 'prensa', 'lobby')]), 'sin_info'); assert.equal(G._estado([]), 'sin_info');
});
test('una comprobación busca el cruce entre fuentes: si nadie lo hizo, lo pide otra vez y conserva lo anterior', async () => {
  const h = [{ ...H[0], tipo: 'prensa' }, { ...H[1], tipo: 'lobby' }], si = { revision: [{ n: 1, respaldado: true, mismo_tema: true, inclina: 'favor' }] };
  const solo = { texto: 'Las tarifas eléctricas suben y el alza regirá en enero', hechos: ['H1'], sentido: 'favor' }, cruza = { texto: 'Eléctrica Ejemplo S.A. tuvo una audiencia con Ana Rojas el 2026-05-20, antes de la noticia del alza', hechos: ['H1', 'H2'], sentido: 'favor' };
  const b = { comprobacion: 'Las empresas se reunieron con las autoridades antes del alza', pregunta: Q, hipotesis: HIP, hechos: h };
  let x = await conIA([resp([solo]), si, resp([cruza]), si], () => G.enfoque(b));
  assert.deepEqual([x.r.conclusiones.map(c => c.tipos.length), x.r.estado, x.r.cruce], [[2, 1], 'cumple', true]);
  assert.match(x.pedidos[0][0].content, /¿pasó esto\?/); assert.match(x.pedidos[2][1].content, /DISTINTO tipo/); assert.match(x.pedidos[1][1].content, /se pone a prueba: Las empresas se reunieron/);
  x = await conIA([resp([solo]), si, resp([])], () => G.enfoque(b)); assert.deepEqual([x.r.conclusiones.length, x.r.estado, x.r.cruce], [1, 'cumple_una', false], 'si no hay relación, no se inventa');
});
test('lobby por empresa: si el registro no la encuentra entre las representadas, mira a quienes asistieron', async () => {
  const L = require('../../logodemocracy-api/src/services/clio/lobby.js'), f = global.fetch, q = [];
  const fila = (id, d) => ({ r: { value: 'x/' + id }, f: { value: d }, p: { value: 'Subsecretaría' }, e: { value: 'ENEL' } });
  global.fetch = async u => { q.push(decodeURIComponent(u)); const l = /c:datosRepresentados \?x/.test(q.at(-1)) ? [] : [fila('a1', '2026-01-05'), fila('a2', '2026-03-05')]; return { ok: true, text: async () => JSON.stringify({ results: { bindings: l } }) }; };
  try { const r = await L.buscarLobbyEmpresa({ nombre: "Enel' }", fecha: '2026-03-01', dias: 105 }); assert.equal(q.length, 2); assert.deepEqual(r.audiencias.map(a => a.id), ['a2', 'a1']); assert.equal(r.total, 2); assert.doesNotMatch(q[0], /Enel' \}/); } finally { global.fetch = f; }
});

/* Lo que pasó con la IA real el 28 de diciembre de 2026: encontró todo y dijo que nada servía. */
const LUZ = [
  { texto: 'Audiencia de lobby con Subsecretario de Energía. Figura: Enel. Materia: Proyecto de protección tarifaria eléctrica', fecha: '2026-06-10', fuente: 'InfoLobby', tipo: 'lobby' },
  { texto: 'Audiencia de lobby con Director de Obras. Figura: Enel. Materia: Permiso de uso de un estacionamiento', fecha: '2026-06-20', fuente: 'InfoLobby', tipo: 'lobby' },
  { texto: 'Noticia: «Gobierno ingresa proyecto para evitar alza de cuentas de la luz». Resumen: Enel y Saesa pidieron conocer el detalle de las tarifas eléctricas', fecha: '2026-06-22', fuente: 'medio.cl', tipo: 'prensa' },
  { texto: 'Proyecto de ley «Establece protección tarifaria eléctrica» (boletín 1-08)', fecha: '2026-06-22', fuente: 'Cámara', tipo: 'congreso' },
  { texto: 'Proyecto de ley que cambia la fecha de la cuenta pública presidencial', fecha: '2026-06-21', fuente: 'Cámara', tipo: 'congreso' }];
const BL = { comprobacion: 'Se presentó un proyecto de ley para limitar aumentos y aún está en trámite', pregunta: Q, hipotesis: HIP, hechos: LUZ, empresas: ['Enel', 'Saesa'], temas: ['tarifas eléctricas', 'cuentas de luz'] };
test('las coincidencias salen por regla: misma empresa y mismo tema, con sus días de diferencia y sin hablar de causas', () => {
  const l = G._coincidencias(G._hechosDe(LUZ), BL.empresas, Q + ' ' + BL.temas.join(' '));
  assert.deepEqual(l.map(x => x.hechos), [[0, 2], [3, 2]]); assert.match(l[0].texto, /^Enel tuvo una audiencia de lobby con Subsecretario de Energía el 10 de junio de 2026, 12 días antes de la noticia «Gobierno ingresa/); assert.match(l[1].texto, /el mismo día de la noticia/);
  assert.ok(l.every(x => x.sentido === 'contexto' && x.regla)); assert.doesNotMatch(JSON.stringify(l), /estacionamiento|pública presidencial|porque|causó/);
  assert.deepEqual(G._coincidencias(G._hechosDe(LUZ), [], 'la contaminación de un río'), []);
});
test('si la IA dice que nada sirve, se le muestran los hechos del tema; y si insiste, quedan las coincidencias', async () => {
  const nada = resp([], { pertinentes: [] }), si = { revision: [{ n: 1, respaldado: true, mismo_tema: true, inclina: 'favor' }] };
  let x = await conIA([nada, resp([{ texto: 'El Gobierno ingresó un proyecto para evitar el alza de las cuentas de la luz', hechos: ['H3', 'H4'], sentido: 'favor' }]), si], () => G.enfoque(BL));
  assert.match(x.pedidos[1][1].content, /Estos hechos sí tratan del tema: H1, H3, H4\./); assert.equal(x.r.estado, 'cumple'); assert.equal(x.r.conclusiones.length, 1);
  x = await conIA([nada, nada], () => G.enfoque(BL));
  assert.deepEqual([x.r.conclusiones.length, x.r.estado, x.r.cruce, x.r.pertinentes.includes(4)], [2, 'sin_info', true, false]);
});
test('siempre hay una comprobación que une a quien gana con quien decide', () => {
  const l = G._leerPlan({ comprobaciones: [{ texto: 'Se presentó una ley para limitar las alzas y quedó detenida', frase: 'ley alza luz', fuentes: ['leyes'] }, { texto: 'El Congreso habló del alza y no hizo nada', frase: 'congreso alza luz', fuentes: ['disc'] }] }, Q, HIP, ['tarifas eléctricas']).comprobaciones;
  assert.equal(l.length, 3); assert.match(l[0].texto, /se reunieron con las autoridades/); assert.deepEqual([l[0].id, l[0].frase], ['c1', 'tarifas eléctricas']);
});

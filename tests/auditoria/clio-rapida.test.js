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

test('la opinión guarda solo tres respuestas y el día', async () => {
  const h = rutas['post /opiniones'].at(-1);
  const r = await llamar(h, { body: { encontro: 'si', confia: 'parte', costo: '  Elegir palabras ', tema: 'el río', userId: 'u' }, user: { _id: 'u' }, headers: { 'x-forwarded-for': '1.1.1.1' } });
  assert.equal(r.codigo, 201);
  assert.deepEqual(Object.keys(creadas[0]).sort(), ['confia', 'costo', 'dia', 'encontro']);
  assert.equal(creadas[0].costo, 'Elegir palabras'); assert.match(creadas[0].dia, /^\d{4}-\d\d-\d\d$/);
});
test('rechaza respuestas fuera de la lista y recorta el comentario', async () => {
  const h = rutas['post /opiniones'].at(-1), antes = creadas.length;
  for (const body of [{}, { encontro: 'si' }, { encontro: { $ne: 1 }, confia: 'si' }]) assert.equal((await llamar(h, { body })).codigo, 400);
  assert.equal(creadas.length, antes);
  await llamar(h, { body: { encontro: 'no', confia: 'no', costo: 'a'.repeat(900) } }); assert.equal(creadas.at(-1).costo.length, 500);
  await llamar(h, { body: { encontro: 'no', confia: 'no', costo: { a: 1 } } }); assert.equal(creadas.at(-1).costo, '');
});
test('solo el equipo de revisión lee las respuestas', async () => {
  const h = rutas['get /opiniones'].flat(); assert.ok(h.includes(auth));
  let paso = false; const r = { status(c) { this.codigo = c; return this; }, json() { return this; } };
  h.at(-2)({ user: { role: 'user', email: 'a@ejemplo.cl' } }, r, () => { paso = true; });
  assert.equal(r.codigo, 403); assert.equal(paso, false);
  guardadas = [{ encontro: 'si', confia: 'no', costo: 'Nada', dia: '2026-12-26' }, { encontro: 'si', confia: 'si', costo: '', dia: '2026-12-26' }];
  const o = (await llamar(h.at(-1), {})).cuerpo;
  assert.deepEqual([o.total, o.encontro, o.confia, o.comentarios.length], [2, { si: 2, parte: 0, no: 0 }, { si: 1, parte: 0, no: 1 }, 1]);
});
const js = leer('assets/js/clio-rapida.js');
test('la pantalla no guarda sola, no llama prueba a una coincidencia y respeta su interruptor', () => {
  assert.ok(!/corroborad|\bcomprobado\b/i.test(js));
  assert.match(js, /if \(!LDModulos\.activo\('clio-rapida'\)\)/);
  assert.equal(js, leer('public/assets/js/clio-rapida.js'));
});
test('a la IA no van las personas que asistieron a una reunión', () => {
  const X = require('../../assets/js/clio-cruces.js'), c = js.slice(js.indexOf('  function paraIA('), js.indexOf('  function reunir('));
  const paraIA = new Function('X', 'plano', c + 'return paraIA;')(X, X.plano);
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
  const h = rutas['post /rapida/enfoque']; assert.equal(h.length, 4); assert.ok(!h.includes(undefined));
  assert.equal(require('../../modules/modulosSitio').moduloDeRuta('/api/clio/rapida/partir'), 'clio-rapida');
});

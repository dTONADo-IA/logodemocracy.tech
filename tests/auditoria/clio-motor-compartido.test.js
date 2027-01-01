// El motor de Clío al servicio de otro módulo del servidor (Céfiro): su plan, sus fuentes, el mismo tope de búsquedas y su propio nombre en el gasto de IA. Sin red.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), { inyectar, inyectarPaquete, cargar } = require('./_dobles');
const cuentas = []; let n = 0, gastos = []; const mongo = { connection: { readyState: 1 } }; inyectarPaquete('mongoose', mongo); inyectar('logodemocracy-api/src/models/ClioUsoIA.js', { ClioUsoIA: { findOneAndUpdate: async q => { cuentas.push(q.dia); return { n: ++n }; } }, ClioPedido: {} });
inyectar('modules/presupuestoIA.js', { conPresupuesto: async o => { gastos.push(o.modulo); return { status: 200, j: { choices: [{ message: { content: '{"a":1}' } }] } }; } }); inyectar('logodemocracy-api/src/services/clio/enlace.js', { leer: async () => { throw new Error('sin red'); } });
const Pe = cargar('logodemocracy-api/src/services/clio/periodista.js'), Pais = cargar('logodemocracy-api/src/services/clio/pais.js'), Tope = cargar('logodemocracy-api/src/services/clio/topeBusquedas.js'), IA = cargar('logodemocracy-api/src/services/clio/iaClio.js');
const t = 'Las cancillerías de Chile y Argentina acordaron retomar las patrullas conjuntas en la frontera desde el 3 de diciembre de 2026, según informaron ambas partes tras la reunión.', pedidos = [];
const red = res => { global.fetch = async (u, o) => { pedidos.push(JSON.parse(o.body)); const d = JSON.parse(o.body).include_domains || []; await new Promise(r => setTimeout(r, 5)); return { ok: true, status: 200, json: async () => ({ results: res.filter(([url]) => d.some(x => new URL(url).hostname.endsWith(x))).map(([url, title]) => ({ url, title, published_date: '2026-12-10', content: t, raw_content: t })) }) }; }; };
const F = { AR: [{ dominio: 'mindef-prueba.gob.ar', nombre: 'Defensa de Argentina', clase: 'oficial', porque: 'Informa qué hace el ministerio.' }], CL: [{ dominio: 'defensa-prueba.cl', nombre: 'Defensa de Chile', clase: 'oficial', porque: 'Informa qué hace el ministerio.' }] };
const P = { pregunta: 'las patrullas conjuntas en la frontera de Chile y Argentina' }, op = f => ({ hoy: '2027-01-01', fuentes: f, plan: { palabras: 'acuerdo', clases: ['oficial'] } }), RES = [['https://www.mindef-prueba.gob.ar/a', 'Argentina y Chile retoman las patrullas conjuntas en la frontera'], ['https://defensa-prueba.cl/b', 'Chile y Argentina retoman las patrullas conjuntas en la frontera']];
test('otro módulo busca en sus propias fuentes, y en dos países a la vez sin mezclarlas', async () => {
  process.env.TAVILY_API_KEY = 'x'; red(RES); const [ar, cl] = await Promise.all([Pais.en('AR', () => Pe.buscar(P, op(F.AR))), Pe.buscar(P, op(F.CL))]);
  assert.deepEqual(ar.docs.map(d => [d.url.slice(-1), d.medio, d.clase]), [['a', 'Defensa de Argentina', 'oficial']]); assert.deepEqual(cl.docs.map(d => [d.url.slice(-1), d.medio]), [['b', 'Defensa de Chile']]); assert.deepEqual(ar.sitios, ['Defensa de Argentina']); assert.ok(pedidos.every(x => x.include_domains.length === 1)); assert.ok(pedidos[0].query.includes('acuerdo'));
});
test('un plan o unas fuentes que vienen del navegador no sirven de nada', async () => {
  red(RES); await assert.rejects(Pe.buscar({ ...P, tipo: 'modulo', plan: op(F.CL).plan, fuentes: F.CL }, { hoy: '2027-01-01' }), /no existe/);
  const r = await Pe.buscar({ ...P, tipo: 'pedido', pedido: 'patrullas', fuentes: F.CL }, { hoy: '2027-01-01' }); assert.ok(!r.docs.some(d => /prueba/.test(d.url)), 'las fuentes ajenas no quedan para Clío');
});
test('un plan mal escrito avisa al programador en vez de buscar en cualquier parte', async () => {
  for (const x of [{ plan: {}, fuentes: [] }, { plan: { medios: 'todos' }, fuentes: F.CL }, { plan: {}, fuentes: [{ ...F.CL[0], clase: 'amiga' }] }, { plan: {}, fuentes: [{ ...F.CL[0], dominio: 'localhost' }] }]) await assert.rejects(Pe.buscar(P, x));
});
test('el tope mensual es uno solo para toda la plataforma', async () => {
  n = 0; assert.equal(await Tope.permitir(), true); assert.match(cuentas.at(-1), /^tavily:\d{4}-\d\d$/); n = Tope.LIMITE; assert.equal(await Tope.permitir(), false); mongo.connection.readyState = 0; assert.equal(await Tope.permitir(), true); mongo.connection.readyState = 1;
  const s = require('fs').readFileSync(require('path').join(__dirname, '../../logodemocracy-api/src/routes/clioRoutes.js'), 'utf8'); assert.ok(s.includes("require('../services/clio/topeBusquedas').permitir") && !s.includes("'tavily:'"));
});
test('el gasto de IA queda a nombre del módulo que la usó', async () => { process.env.GROQ_API_KEY = 'x'; const q = { etapa: 'x', mensajes: [{ role: 'user', content: 'x' }], leer: j => j }; await IA.pedirJSON({ ...q, modulo: 'cefiro' }); await IA.pedirJSON(q); assert.deepEqual(gastos, ['cefiro', 'clio']); });

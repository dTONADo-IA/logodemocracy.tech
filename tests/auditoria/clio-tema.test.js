// Clío desde una pregunta: investigaciones sin ley, propuesta de la IA y sus límites. Sin red, base de datos ni IA real.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { inyectar, inyectarPaquete, cargar } = require('./_dobles');

const rutas = {}, creadas = [], usos = { n: 0 };
const router = new Proxy({}, { get: (_, m) => (p, ...h) => { if (typeof p === 'string') rutas[m + ' ' + p] = h[h.length - 1]; } });
const express = () => ({}); express.Router = () => router;
inyectarPaquete('express', express);
inyectarPaquete('mongoose', { connection: { readyState: 1 } });
const doc = o => Object.assign(o, { save: async () => o, markModified() {}, toObject() { const { save, markModified, toObject, ...x } = o; return x; } });
let actual = null;
inyectar('logodemocracy-api/src/models/ClioInvestigacion.js', {
  countDocuments: async () => 0, create: async o => { creadas.push(o); return doc({ _id: '1', estado: 'borrador', pistas: [], notas: [], ...o }); }, findOne: async () => actual
});
inyectar('logodemocracy-api/src/models/ClioUsoIA.js', { ClioUsoIA: { findOneAndUpdate: async () => ({ _id: 'u', n: ++usos.n }), updateOne: async (f, c) => { usos.n += c.$inc.n; } }, ClioPedido: {} });
inyectar('logodemocracy-api/src/models/ClioCache.js', {});
inyectar('logodemocracy-api/src/config/mongooseServerless.js', { mongooseServerless: () => {} });
inyectar('logodemocracy-api/src/middlewares/auth.js', { requireAuth: () => {} });
inyectar('logodemocracy-api/src/middlewares/rateLimit.js', { limitar: () => () => {}, clientIp: () => 'x', num: (v, d) => d });
inyectar('modules/presupuestoIA.js', { conPresupuesto: (o, fn) => fn() });
cargar('logodemocracy-api/src/routes/clioRoutes.js');
const guia = cargar('logodemocracy-api/src/services/clio/guia.js');
const idioma = cargar('modules/idiomaIA.js');

async function llamar(ruta, body = {}) {
  const res = { codigo: 200, status(c) { this.codigo = c; return this; }, json(o) { this.cuerpo = o; return this; }, set() {} };
  await rutas[ruta]({ params: { id: '1' }, user: { _id: 'u', name: 'Ana' }, query: {}, body }, res); return res;
}
const INQ = 'Me inquieta la contaminación del río Mapocho';
const p = (texto, fuentes = ['prensa']) => ({ texto, fuentes });
const BUENAS = [p('¿Qué está pasando con el agua del río Mapocho?'), p('¿Desde cuándo ocurre?', ['prensa', 'inventada']), p('¿Quién debe controlarlo?', ['transparencia'])];
const G = { inquietud: INQ, terminos: ['río Mapocho'], preguntas: BUENAS };

const GD = require('../../logodemocracy-api/src/services/clio/guia.js');
test('la IA no puede nombrar a nadie nuevo, dar cifras ni imputar conductas', () => {
  const r = guia._leerPropuesta(JSON.stringify({ terminos: ['Mapocho, río'], preguntas: [...BUENAS, p('¿Por qué Aguas Ficticias bota residuos?'), p('¿Por qué hay 340 denuncias?'), p('¿Quién sobornó al organismo a cargo?')] }), INQ);
  assert.deepEqual(r.preguntas.map(x => x.texto), BUENAS.map(x => x.texto));
  assert.ok(r.preguntas[1].fuentes.every(f => GD.DUREZA.includes(f)), 'solo fuentes de la lista'); assert.ok(GD.esDura(r.preguntas[1].fuentes[0]), 'parte por una fuente dura'); assert.equal(r.preguntas[1].fuentes.at(-1), 'prensa');
  assert.deepEqual(r.terminos, ['Mapocho río']);
  assert.equal(guia._leerPropuesta('no es json', INQ), null);
});
test('en alemán, los sustantivos con mayúscula no se confunden con nombres', () => {
  const de = { terminos: [], preguntas: ['Was geschieht mit dem Wasser?', 'Seit wann gibt es das Problem?', 'Wer muss die Einhaltung kontrollieren?'].map(t => p(t)) };
  idioma.middleware({ headers: { 'x-ld-lang': 'de' } }, {}, () => assert.equal(guia._leerPropuesta(JSON.stringify(de), INQ).preguntas.length, 3));
});
test('sin IA o sin cupo se entregan las preguntas de siempre, y la falla no descuenta cupo', async () => {
  const original = global.fetch, clave = process.env.GROQ_API_KEY; process.env.GROQ_API_KEY = 'x'; usos.n = 0;
  try {
    global.fetch = async () => ({ ok: false, status: 500 });
    const mala = (await llamar('post /guia', { inquietud: INQ })).cuerpo;
    assert.deepEqual([mala.origen, mala.motivo, mala.preguntas.length, usos.n], ['base', 'ia', 6, 0]);
    global.fetch = async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(G) } }] }) });
    assert.equal((await llamar('post /guia', { inquietud: INQ })).cuerpo.origen, 'ia');
    usos.n = 1000; assert.equal((await llamar('post /guia', { inquietud: INQ })).cuerpo.motivo, 'limite');
    assert.equal((await llamar('post /guia', { inquietud: 'corto' })).codigo, 400);
  } finally { global.fetch = original; if (clave === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = clave; }
});
test('se crea sin boletín si trae preguntas; con ley sigue exigiendo el boletín', async () => {
  const r = await llamar('post /investigaciones', { guia: G });
  assert.deepEqual([r.codigo, creadas[0].boletin, creadas[0].pregunta, creadas[0].guia.preguntas.length], [201, null, INQ, 3]);
  assert.equal((await llamar('post /investigaciones', { guia: { inquietud: INQ, preguntas: [] } })).codigo, 400);
  assert.equal((await llamar('post /investigaciones', {})).codigo, 400);
  assert.equal((await llamar('post /investigaciones', { boletin: '7543-12', guia: G })).cuerpo.guia, undefined);
  assert.equal(creadas.at(-1).boletin, '7543-12');
});
test('guardar, revisar y enviar una investigación sin ley', async () => {
  const hecho = (n, url) => ({ id: 'n' + n, capa: 'HECHO', texto: 'Dato ' + n, url, fuente: 'Medio', fecha_fuente: '2026-12-1' + n, pregunta_id: 'q1' });
  actual = doc({ _id: '1', userId: 'u', boletin: null, estado: 'borrador', guia: guia.validarGuia(G), titulo: '', pregunta: INQ, conclusion: '', pistas: [], notas: [] });
  const cuerpo = { titulo: 'Qué se sabe del río Mapocho', conclusion: 'Reuní tres fuentes públicas; falta saber desde cuándo ocurre.', notas: [hecho(1, 'https://a.cl/1'), hecho(2, 'https://a.cl/2'), hecho(3, '')] };
  let r = await llamar('put /investigaciones/:id', cuerpo);
  assert.equal(r.cuerpo.notas[0].pregunta_id, 'q1');
  assert.equal(r.cuerpo.checklist.listo, false);
  assert.equal((await llamar('post /investigaciones/:id/enviar')).codigo, 400);
  cuerpo.notas[2].url = 'https://a.cl/3';
  r = await llamar('put /investigaciones/:id', cuerpo);
  assert.equal(r.cuerpo.checklist.listo, true);
  assert.equal((await llamar('post /investigaciones/:id/asistente', { mensaje: 'hola' })).codigo, 400);
  r = await llamar('post /investigaciones/:id/enviar');
  assert.deepEqual([r.cuerpo.estado, actual.snapshot.meta.sin_ley, actual.snapshot.guia.preguntas.length], ['en_revision', true, 3]);
});
test('la investigación de una ley conserva su regla: tres pistas del expediente', () => {
  const { revisar } = cargar('logodemocracy-api/src/services/clio/rigor.js');
  assert.match(revisar({ boletin: '7543-12', pistas: [], notas: [] }).reglas.find(x => x.id === 'pistas').texto, /pistas guardadas del expediente/);
});

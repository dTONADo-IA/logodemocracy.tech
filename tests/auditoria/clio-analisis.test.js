// Clío, hipótesis, análisis y titulares: la IA solo relaciona hechos guardados. Sin red, base de datos ni IA real.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { RAIZ, inyectar, inyectarPaquete, cargar } = require('./_dobles');
const leer = p => fs.readFileSync(path.join(RAIZ, p), 'utf8');

const rutas = {}, usos = { n: 0 }, creadas = [], guardados = [];
const router = new Proxy({}, { get: (_, m) => (p, ...h) => { if (typeof p === 'string') rutas[m + ' ' + p] = h[h.length - 1]; } });
const express = () => ({}); express.Router = () => router;
inyectarPaquete('express', express); inyectarPaquete('mongoose', { connection: { readyState: 1 } });
const doc = o => Object.assign(o, { save: async () => o, markModified() {}, toObject() { const { save, markModified, toObject, ...x } = o; return x; } });
let actual = null;
inyectar('logodemocracy-api/src/models/ClioInvestigacion.js', { countDocuments: async () => 0, create: async o => { creadas.push(o); return doc({ _id: '1', estado: 'borrador', pistas: [], notas: [], ...o }); }, findOne: async () => actual, updateOne: async (f, c) => { guardados.push(c.$set); } });
inyectar('logodemocracy-api/src/models/ClioUsoIA.js', { ClioUsoIA: { findOneAndUpdate: async () => ({ _id: 'u', n: ++usos.n }), updateOne: async (f, c) => { usos.n += c.$inc.n; } }, ClioPedido: {} });
inyectar('logodemocracy-api/src/models/ClioCache.js', {});
inyectar('logodemocracy-api/src/config/mongooseServerless.js', { mongooseServerless: () => {} });
inyectar('logodemocracy-api/src/middlewares/auth.js', { requireAuth: () => {} });
inyectar('logodemocracy-api/src/middlewares/rateLimit.js', { limitar: () => () => {}, clientIp: () => 'x', num: (v, d) => d });
inyectar('modules/presupuestoIA.js', { conPresupuesto: (o, fn) => fn() });
cargar('logodemocracy-api/src/routes/clioRoutes.js');
const A = cargar('logodemocracy-api/src/services/clio/analisis.js');

const nota = (id, texto, x) => ({ id, capa: 'HECHO', texto, url: 'https://medio.cl/' + id, fuente: 'Medio', fecha_fuente: '2026-03-04', ...x });
const inv = x => ({ _id: '1', userId: 'u', boletin: null, estado: 'borrador', titulo: '', pregunta: '', conclusion: '', pistas: [], guia: { inquietud: 'la contaminación del río Mapocho', terminos: [], preguntas: [{ id: 'q1', texto: '¿Qué pasa?', fuentes: ['prensa'] }] },
  notas: [nota('a', 'Vecinos denuncian residuos en el río Mapocho'), nota('b', 'Un informe registró 12 descargas al río'), nota('c', 'La autoridad anunció más controles'), { id: 'h', capa: 'HIPOTESIS', texto: 'Faltan controles en verano', contraste: '' }], ...x });
const BUENO = { coincidencias: [{ texto: 'Las denuncias y el informe hablan de residuos en el río.', hechos: ['H1', 'H2'] }], contradicciones: [], vacios: [{ texto: 'No se sabe quién hizo las descargas.' }], pasos: [{ texto: 'Buscar sanciones por descargas.' }], hipotesis: { lectura: 'no_alcanza', texto: 'Los hechos no dicen en qué meses hubo controles.', hechos: ['H3'] } };
const analizar = x => { const i = inv(); return A._leerAnalisis({ ...BUENO, ...x }, A._hechosDe(i), 'Faltan controles en verano', i.guia.inquietud); };

test('cada punto queda unido a los hechos reales del cuaderno', () => {
  const r = analizar();
  assert.deepEqual(r.coincidencias[0].hechos, ['a', 'b']);
  assert.deepEqual([r.hipotesis.lectura, r.hipotesis.hechos], ['no_alcanza', ['c']]);
});
test('se descarta lo que cita hechos inexistentes, uno solo, cifras o nombres nuevos, o culpa a alguien', () => {
  const malos = [['Hay residuos en el río.', ['H1', 'H9']], ['Hay residuos en el río.', ['H1']], ['Hubo 340 denuncias en el río.', ['H1', 'H2']], ['Las descargas son de Aguas Ficticias.', ['H1', 'H2']], ['Alguien sobornó a quien controla el río.', ['H1', 'H2']], ['Hubo 12 descargas al río.', ['H1', 'H3']]];
  assert.deepEqual(analizar({ coincidencias: malos.map(([texto, hechos]) => ({ texto, hechos })) }).coincidencias, []);
  assert.equal(analizar({ coincidencias: [{ texto: 'El informe registró 12 descargas y hay denuncias.', hechos: ['H1', 'H2'] }] }).coincidencias.length, 1, 'una cifra citada sí vale');
  assert.equal(analizar({ hipotesis: { lectura: 'probada', texto: 'Está probada.', hechos: ['H1'] } }).hipotesis, null);
});
test('un hecho sin enlace no se analiza y el cuaderno que cambia deja atrás el análisis', () => {
  assert.equal(A._hechosDe(inv({ notas: [nota('a', 'Con enlace'), nota('b', 'Sin enlace', { url: '' })] })).length, 1);
  assert.equal(A.huella(inv()), A.huella(inv({ titulo: 'Otro' })));
  assert.notEqual(A.huella(inv()), A.huella(inv({ notas: inv().notas.slice(1) })));
});
test('los titulares no se repiten y también citan sus hechos', () => {
  const i = inv(), h = A._hechosDe(i), t = (texto, hechos = ['H1']) => ({ texto, hechos });
  const r = A._leerTitulares({ titulares: [t('Vecinos denuncian residuos en el Mapocho'), t('vecinos denuncian residuos en el mapocho'), t('¿Quién controla las descargas al río?', ['H2', 'H3']), t('Un informe registró 12 descargas', ['H2']), t('Hay 99 descargas', ['H2']), t('Ya visto')] }, h, i.guia.inquietud, ['ya visto']);
  assert.deepEqual(r.map(x => x.texto), ['Vecinos denuncian residuos en el Mapocho', '¿Quién controla las descargas al río?', 'Un informe registró 12 descargas']);
});
async function llamar(ruta, body = {}) {
  const res = { codigo: 200, status(c) { this.codigo = c; return this; }, json(o) { this.cuerpo = o; return this; }, set() {} };
  await rutas[ruta]({ params: { id: '1' }, user: { _id: 'u', name: 'Ana' }, query: {}, body }, res); return res;
}
const conIA = async (respuesta, fn) => {
  const f = global.fetch, k = process.env.GROQ_API_KEY; process.env.GROQ_API_KEY = 'x'; const pedidos = [];
  // La segunda lectura se reconoce por sus instrucciones; aprueba todo salvo que la prueba diga otra cosa.
  global.fetch = async (u, o) => { const c = JSON.parse(o.body); pedidos.push(c); if (respuesta && /Revisas afirmaciones/.test(c.messages[0].content)) return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(respuesta.revision || { revision: [1, 2, 3, 4].map(n => ({ n, respaldado: true, atribucion: true, mismo_asunto: true })) }) } }] }) }; return respuesta ? { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(respuesta) } }] }) } : { ok: false, status: 500 }; };
  try { return await fn(pedidos); } finally { global.fetch = f; if (k === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = k; }
};
test('el análisis se guarda aparte, solo lo ve su autor, y una falla no gasta cupo', async () => {
  actual = doc(inv()); usos.n = 0;
  await conIA(BUENO, async () => { const r = await llamar('post /ia/analisis/:id'); assert.deepEqual([r.codigo, r.cuerpo.analisis.al_dia, Object.keys(guardados[0]).join(), usos.n], [200, true, 'analisis', 1]); });
  await conIA(null, async () => { const r = await llamar('post /ia/analisis/:id'); assert.deepEqual([r.codigo, usos.n], [502, 1]); });
  await conIA({ ...BUENO, coincidencias: [], vacios: [], pasos: [] }, async () => assert.equal((await llamar('post /ia/analisis/:id')).codigo, 502, 'sin respaldo no se muestra nada'));
  actual = doc(inv({ notas: inv().notas.slice(0, 2) })); await conIA(BUENO, async p => { assert.equal((await llamar('post /ia/analisis/:id')).codigo, 400); assert.equal(p.length, 0); });
  actual = doc(inv({ estado: 'en_revision' })); await conIA(BUENO, async () => assert.equal((await llamar('post /ia/analisis/:id')).codigo, 409));
  actual = doc(inv({ estado: 'publicada', analisis: { huella: 'x' } })); assert.equal((await llamar('get /publicadas/:id')).cuerpo.analisis, undefined);
  usos.n = 1000; actual = doc(inv()); await conIA(BUENO, async () => { assert.equal((await llamar('post /ia/analisis/:id')).codigo, 429); assert.equal(usos.n, 1000); }); usos.n = 0;
});
test('una relación con hechos reales pero de asuntos distintos no se muestra', async () => {
  actual = doc(inv()); usos.n = 0;
  await conIA({ ...BUENO, revision: { revision: [{ n: 1, respaldado: true, mismo_asunto: false }, { n: 2, respaldado: true, mismo_asunto: true }] } }, async () => { const a = (await llamar('post /ia/analisis/:id')).cuerpo.analisis; assert.deepEqual([a.coincidencias.length, a.hipotesis.lectura, a.pasos.length], [0, 'no_alcanza', 1]); });
  await conIA({ ...BUENO, revision: { revision: [{ n: 1, respaldado: true, mismo_asunto: true }] } }, async () => assert.equal((await llamar('post /ia/analisis/:id')).codigo, 502, 'una revisión incompleta no vale'));
});
test('la lectura de la hipótesis no puede ser la misma hipótesis', () => {
  assert.equal(analizar({ hipotesis: { lectura: 'no_alcanza', texto: 'Faltan controles en verano', hechos: ['H3'] } }).hipotesis, null);
});
test('al decir dónde buscar se puede nombrar a un organismo público, no a una empresa', () => {
  const l = d => A._leerContraste({ comprobar: 'Buscar fiscalizaciones de la Dirección General de Aguas o la DGA.', descartar: d, fuentes: [] }, 'Faltan controles');
  assert.equal(l('Registros de la Superintendencia del Medio Ambiente con controles frecuentes.').fuentes.length, 0);
  assert.throws(() => l('Un informe de Aguas Ficticias que lo niegue.'), /nombre nuevo/);
});
test('los titulares se revisan, se piden otra vez si faltan y no se rellenan', async () => {
  const f = global.fetch, k = process.env.GROQ_API_KEY; process.env.GROQ_API_KEY = 'x';
  const tandas = [['Vecinos denuncian residuos', 'Denuncian residuos en el Mapocho', '¿Qué residuos hay en el río?'], ['Vecinos denuncian residuos', 'Residuos en el Mapocho preocupan a vecinos', '¿Quién responde por los residuos?', 'El río Mapocho, con denuncias de residuos']];
  const pedir = async falla => {
    actual = doc(inv()); let v = 0, rev = 0;
    global.fetch = async (u, o) => { const c = JSON.parse(o.body), r = /Revisas afirmaciones/.test(c.messages[0].content);
      const x = r ? { revision: [1, 2, 3, 4].map(n => ({ n, respaldado: true, mismo_asunto: true, atribucion: !falla(rev, n) })) } : { titulares: tandas[v++ % 2].map(texto => ({ texto, hechos: ['H1'] })) };
      if (r) rev++; return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(x) } }] }) }; };
    const x = await llamar('post /ia/titulares/:id'); return { ...x, t: (x.cuerpo.titulares || []).map(y => y.texto), v };
  };
  try {
    const a = await pedir(() => false); assert.deepEqual([a.t.length, new Set(a.t).size, a.v], [5, 5, 2]);
    const b = await pedir((r, n) => n === 1); assert.deepEqual([b.t.length, b.t.includes('Vecinos denuncian residuos')], [4, false], 'lo rechazado no se muestra ni vuelve a entrar');
    const c = await pedir(() => true); assert.equal(c.codigo, 502);
  } finally { global.fetch = f; if (k === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = k; }
});
test('si un modelo rechaza la respuesta sigue otro vigente, y el registro no guarda textos', async () => {
  actual = doc(inv()); const f = global.fetch, k = process.env.GROQ_API_KEY, w = console.warn, vistos = [], reg = []; process.env.GROQ_API_KEY = 'x'; console.warn = (...a) => reg.push(a.join(' '));
  global.fetch = async (u, o) => { const c = JSON.parse(o.body); vistos.push(c); return vistos.length === 1 ? { ok: false, status: 400, json: async () => ({ error: { code: 'json_validate_failed', failed_generation: 'texto privado' } }) }
    : { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ comprobar: 'Buscar registros de los controles.', descartar: 'Un registro con controles frecuentes.' }) } }] }) }; };
  try { await A.contraste({ pregunta: 'El río Mapocho' }, 'Faltan controles en el río'); } finally { global.fetch = f; console.warn = w; if (k === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = k; }
  assert.deepEqual(vistos.slice(0, 2).map(c => [c.model, c.reasoning_effort]), [['openai/gpt-oss-120b', 'low'], ['openai/gpt-oss-20b', 'low']]);
  assert.match(reg[0], /400 json_validate_failed/); assert.doesNotMatch(reg.join(), /texto privado/);
});
test('un titular no pone el tema ni un lugar en un hecho que no los nombra', () => {
  const h = [{ id: 'H1', ref: 'a', texto: 'Audiencia sobre plásticos en el mar y contaminación marina', fuente: 'InfoLobby' }, { id: 'H2', ref: 'b', texto: 'Residuos farmacéuticos en el río Mapocho', fuente: 'Radio' }];
  const l = (texto, hechos) => A._leerTitulares({ titulares: [{ texto, hechos }] }, h, 'la contaminación del río Mapocho', []).length;
  assert.deepEqual([l('La audiencia trató sobre plásticos en ríos', ['H1']), l('¿Qué dijo la audiencia sobre el Mapocho?', ['H1']), l('Audiencia sobre plásticos en la costa', ['H1'])], [0, 0, 0]);
  assert.deepEqual([l('La audiencia trató sobre plásticos en el mar', ['H1']), l('Residuos farmacéuticos en el río Mapocho, informa una radio', ['H2'])], [1, 1]);
});
test('un titular no exagera lo que dice su hecho', () => {
  const h = [{ id: 'H1', ref: 'a', texto: 'Proyecto de ley que establece normas de eficiencia hídrica', fuente: 'Cámara' }, { id: 'H2', ref: 'b', texto: 'La Cámara aprobó el proyecto y avanza al Senado', fuente: 'Radio' }];
  const l = (texto, hechos) => A._leerTitulares({ titulares: [{ texto, hechos }] }, h, 'el agua', []).length;
  assert.deepEqual([l('Proyecto de eficiencia hídrica avanza en la Cámara', ['H1']), l('Cámara impulsa normas de eficiencia hídrica', ['H1']), l('Cámara, involucrada en proyecto de eficiencia', ['H1'])], [0, 0, 0]);
  assert.deepEqual([l('Un proyecto propone normas de eficiencia hídrica', ['H1']), l('Cámara aprueba proyecto, que avanza al Senado', ['H2'])], [1, 0]);
  assert.equal(l('Proyecto avanza al Senado tras aprobarse en la Cámara', ['H2']), 1);
});
test('ninguna llamada de Clío usa el modelo que Groq retiró', () => {
  for (const f of ['asistente', 'iaClio']) assert.doesNotMatch(leer(`logodemocracy-api/src/services/clio/${f}.js`), /llama-3\.3/);
});
test('los titulares no conocen la hipótesis', async () => {
  actual = doc(inv());
  await conIA({ titulares: [{ texto: 'Vecinos denuncian residuos', hechos: ['H1'] }, { texto: '¿Qué controles anunció la autoridad?', hechos: ['H3'] }, { texto: 'Un informe registró 12 descargas', hechos: ['H2'] }] }, async p => { assert.equal((await llamar('post /ia/titulares/:id')).cuerpo.titulares.length, 3); assert.doesNotMatch(JSON.stringify(p[0].messages), /Faltan controles en verano/); });
});
test('comprobar una hipótesis incluye siempre cómo descartarla', async () => {
  actual = doc(inv());
  const b = { comprobar: 'Encontrar los meses en que hubo controles.', descartar: 'Un registro que muestre controles en verano.', fuentes: ['contraloria', 'inventada'] };
  await conIA(b, async () => { const r = (await llamar('post /ia/contraste/:id', { hipotesis: 'Faltan controles en verano' })).cuerpo; assert.deepEqual([r.descartar, r.fuentes], [b.descartar, ['Contraloría']]); });
  await conIA({ ...b, descartar: '' }, async () => assert.equal((await llamar('post /ia/contraste/:id', { hipotesis: 'Faltan controles en verano' })).codigo, 502));
});
test('la hipótesis inicial queda como hipótesis, y a favor o en contra se guarda en cada hecho', async () => {
  await llamar('post /investigaciones', { guia: inv().guia, hipotesis: ' Faltan controles ' });
  assert.deepEqual([creadas[0].notas[0].capa, creadas[0].notas[0].texto], ['HIPOTESIS', 'Faltan controles']);
  await llamar('post /investigaciones', { guia: inv().guia }); assert.equal(creadas[1].notas, undefined);
  actual = doc(inv()); const r = await llamar('put /investigaciones/:id', { notas: [nota('a', 'x', { postura: 'contra' }), nota('b', 'y', { postura: 'otra' })] });
  assert.deepEqual(r.cuerpo.notas.map(n => n.postura), ['contra', null]);
});
test('apagada no dibuja nada, y sus textos están en los 12 idiomas', () => {
  const s = leer('assets/js/clio-ia.js'), claves = new Set();
  assert.match(s, /if \(!i \|\| !activa\(\)\) return ''/);
  for (const m of s.matchAll(/>([A-ZÁÉÍÓÚ¿][^<>'{}]{3,}?)(?=[<'])/g)) claves.add(m[1].trim());
  for (const m of s.matchAll(/(?:[:?,(] ?|\[)'([A-ZÁÉÍÓÚ¿][^'<>]{5,})'/g)) if (!/^HIPOTESIS|^HECHO/.test(m[1])) claves.add(m[1]);
  for (const m of (leer('logodemocracy-api/src/services/clio/analisis.js') + leer('logodemocracy-api/src/services/clio/iaClio.js')).matchAll(/new Error\('([^']+\.)'\), \{ status/g)) claves.add(m[1]);
  assert.ok(claves.size > 40, 'textos: ' + claves.size);
  // Lo nuevo entra a la lista del traductor; mientras tanto se ve en español.
  const faltan = [], cola = JSON.parse(leer('tools/i18n/fuentes/clio.json'));
  for (const l of ['en', 'pt', 'fr', 'de', 'it', 'ru', 'zh', 'ja', 'ar', 'hi', 'sw', 'zu']) {
    const d = { ...JSON.parse(leer(`assets/i18n/${l}/common.json`)), ...JSON.parse(leer(`assets/i18n/${l}/clio.json`)) };
    for (const k of claves) if (!d[k] && !d[k + ' {0}'] && !cola.includes(k)) faltan.push(l + ': ' + k);
  }
  assert.deepEqual(faltan.filter(f => f.startsWith('en')), []); assert.deepEqual(faltan, []);
});
test('un titular no presenta al medio como autor del estudio', () => {
  const hs = [{ id: 'H1', ref: 'n1', texto: 'Noticia: «Estudio advierte residuos farmacéuticos en el río Mapocho»', fecha: '2026-11-25', fuente: 'adnradio.cl' }];
  const pasa = t => A._leerTitulares({ titulares: [{ texto: t, hechos: ['H1'] }] }, hs, 'río Mapocho', []).length === 1;
  assert.equal(pasa('Estudio de adnradio.cl detecta residuos farmacéuticos en el río Mapocho'), false);
  assert.equal(pasa('Estudio advierte residuos farmacéuticos en el río Mapocho, informa adnradio.cl'), true);
  assert.equal(pasa('Estudio advierte residuos farmacéuticos en el río Mapocho'), true);
});
test('una pregunta tampoco da por hecho que un proyecto avanzó', () => {
  const hs = [{ id: 'H1', ref: 'n1', texto: 'Proyecto de ley «Normas de eficiencia hídrica» (boletín 13179-09)', fecha: '2020-01-08', fuente: 'Cámara de Diputadas y Diputados' }];
  const pasa = t => A._leerTitulares({ titulares: [{ texto: t, hechos: ['H1'] }] }, hs, 'agua', []).length === 1;
  assert.equal(pasa('¿Qué avances tiene el proyecto de ley de eficiencia hídrica?'), false);
  assert.equal(pasa('¿Qué propone el proyecto de ley de eficiencia hídrica?'), true);
});

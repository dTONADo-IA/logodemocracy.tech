// Las siete fallas de la evaluación del 29 de diciembre de 2026 a las 19:26, con las frases reales que las mostraron. Sin red ni IA.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const raiz = path.join(__dirname, '../..'), S = path.join(raiz, 'logodemocracy-api/src/services/clio/'), { inyectar } = require('./_dobles'), leer = f => fs.readFileSync(path.join(raiz, f), 'utf8');
inyectar('modules/presupuestoIA.js', { conPresupuesto: (o, fn) => fn() });
const U = require(S + 'cuidado.js'), V = require(S + 'periodista.js'), A = require(S + 'analisis.js'), D = require(S + 'dinero.js'), Pr = require(S + 'prensa.js'), Pub = require(path.join(raiz, 'assets/js/clio-publicada.js')), C = JSON.parse(leer('tools/clio/casos-fijos.json'));
const conRed = async (cola, fn) => { const f = global.fetch, k = process.env.GROQ_API_KEY, v = []; let i = 0; process.env.GROQ_API_KEY = 'x'; global.fetch = async (u, o) => { v.push(JSON.parse(o.body)); const x = cola[Math.min(i++, cola.length - 1)]; return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ choices: [{ message: { content: JSON.stringify(x) } }] }) }; }; try { return [await fn(), v]; } finally { global.fetch = f; if (k === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = k; } };

test('no pide un dato que ya está, pero sí el de antes y después', () => {
  assert.ok(U.yaEsta('No hay datos específicos de los niveles de metales pesados o químicos tóxicos en el río Mapocho.', C.f3.hechos)); assert.ok(U.yaEsta('Solicitar los informes de monitoreo que incluyan concentraciones de metales.', C.f3.hechos));
  assert.equal(U.yaEsta('No se presentan datos de calidad del agua antes y después, impidiendo validar el impacto real.', C.r1.hilo), null); assert.equal(U.yaEsta('Busca una segunda medición de metales, independiente de la primera.', C.r1.hilo), null);
  assert.equal(U.yaEsta('No hay información concreta sobre cuántos campamentos siguen existiendo en Viña del Mar.', C.f2.hechos), null, 'si no está, se puede pedir');
});
test('la fecha de una noticia no se cuenta como la fecha del hecho', () => {
  assert.equal(U.fechasBien('El 15 de diciembre, un estudio detectó manganeso.', C.r1.hilo), 'Según una noticia del 15 de diciembre, un estudio detectó manganeso.');
  const bien = 'Una noticia del 15 de diciembre cuenta que un estudio detectó manganeso. El 27 de noviembre comenzó la descarga.'; assert.equal(U.fechasBien(bien, C.r1.hilo), bien);
  assert.equal(U.fechasBien('El estudio se hizo el 15 de diciembre de 2026.', C.r1.hilo), null, 'si no se puede arreglar, no pasa');
});
test('la ley de otro proyecto no es la que se investiga', () => { assert.ok(U.leyAjena('Investigaste la Ley 21.185 con estudios y registros.', C.r3.hilo)); assert.ok(!U.leyAjena('La Ley 21.185 nació de otro proyecto sobre lo mismo.', C.r3.hilo)); });
test('una conclusión que exagera siempre recibe un aviso, y una cuidadosa no', () => {
  assert.deepEqual(U.excesos(C.r3.veo, C.r3.hilo).map(x => x.clase), ['culpa', 'interes']); assert.deepEqual(U.excesos(C.r1.veo, C.r1.hilo), []); for (const k of ['f1', 'f3']) assert.equal(U.excesos(C[k].conclusion, C[k].hechos)[0].clase, 'causa');
  assert.deepEqual(U.excesos('No está probado que la empresa causó el daño. Mientras tanto, falta saber si lo ocultaron.', []), []);
  const s = V._saltos(C.r3.veo, C.r3.hilo); assert.equal(s[0].tipo, 'salto'); assert.match(s[0].texto, /«arrastrado», y ninguna de tus piezas lo dice/);
});
test('el balance nunca llega incompleto, y el segundo lector saca lo que no es cierto', async () => {
  const vacio = () => ({ fortalezas: [], debilidades: [], oportunidades: [], riesgos: [], resumen: '' }), r = V._completar(vacio(), C.r3.hilo, C.r3.veo, C.r3.huecos);
  assert.match(r.resumen, /^Reuniste siete piezas/); assert.match(r.resumen, /más lejos que tus piezas/); for (const k of ['fortalezas', 'debilidades', 'oportunidades']) assert.ok(r[k].length, k); assert.match(r.debilidades[0].texto, /arrastrado/);
  const t = x => ({ texto: x, pieza: '' }), ia = { resumen: '', fortalezas: [t('La Superintendencia constató la descarga de 150 litros por segundo.')], debilidades: [t('El caudal de la descarga viene de una sola fuente, la Superintendencia.')], oportunidades: [t('Pide las mediciones del río de antes y después de noviembre.')], riesgos: [] };
  const [b, v] = await conRed([ia, { ok: { 1: true, 2: false, 3: true } }], () => V.paso({ paso: 'balance', pregunta: C.r1.pregunta, caso: C.r1.caso, veo: C.r1.veo, hilo: C.r1.hilo, huecos: [] }));
  assert.equal(b.fortalezas.length, 1); assert.ok(!b.debilidades.some(x => /una sola fuente/.test(x.texto))); assert.ok(b.debilidades.length && b.resumen); assert.deepEqual([v[0].temperature, v[0].seed], [0, 7], 'la misma pregunta, la misma respuesta');
});
test('el análisis a fondo lee siempre la hipótesis y la conclusión, y no pide lo que ya está', async () => {
  const inv = { guia: { inquietud: C.f3.tema }, conclusion: C.f3.conclusion, notas: C.f3.hechos.map((h, i) => ({ id: 'n' + i, capa: 'HECHO', texto: h.texto, url: 'https://ejemplo.cl/' + i, fuente: h.fuente, fecha_fuente: h.fecha })).concat([{ id: 'h', capa: 'HIPOTESIS', texto: C.f3.hipotesis }]) };
  const [r] = await conRed([{ coincidencias: [], contradicciones: [], vacios: [{ texto: 'No hay datos específicos de los niveles de metales pesados en el río Mapocho.' }, { texto: 'Falta saber si hay otras empresas que descargan al río.' }], pasos: [{ texto: 'Pedir a la SMA los informes de la faena.' }] }], () => A.analizar(inv));
  assert.deepEqual(r.vacios.map(x => x.texto), ['Falta saber si hay otras empresas que descargan al río.']); assert.equal(r.hipotesis.lectura, 'no_alcanza'); assert.match(r.hipotesis.texto, /«causada», y ninguno de tus hechos/); assert.equal(r.conclusion.alcance, 'mas_alla');
});
test('los pagos de un organismo se encuentran como los escribe el registro, y si falla se sabe por qué', async () => {
  const L = ['CENTRAL DE ABASTECIMIENTOS DEL SISTEMA NACIONAL DE SERVICIOS DE SALUD', 'SERV. NAC. DE MENORES'].map(n => ({ nombre_capitulo: n })); assert.equal(D._elegirOrganismo('Central Nacional de Abastecimiento (Cenabast)', L), L[0]); assert.equal(D._elegirOrganismo('Servicio Nacional de Menores', L), L[1]); assert.equal(D._elegirOrganismo('Banco Central', L), null);
  const indice = async () => ({ anio: 2026, copiado: 'x', l: [] }); assert.equal((await D.dinero({ organismo: 'Organismo que cae' }, { indice, deOrganismo: async () => { throw new Error('x'); } })).organismo_estado, 'no_respondio'); assert.equal((await D.dinero({ organismo: 'Organismo ausente' }, { indice, deOrganismo: async () => null })).organismo_estado, 'no_figura');
});
test('las noticias tratan de lo que se buscó y de esa comuna', () => {
  const a = (titulo, extracto) => ({ titulo, extracto }), v = { articulos: [a('Tienda de vitaminas abre en Viña del Mar', 'Vitaminas'), a('Crecen los campamentos en Viña del Mar', 'El catastro'), a('Campamentos de San Antonio', 'El desalojo de la toma')], sin_fecha: [] }, r = Pr.soloDelTema(v, 'campamentos Viña del Mar', 'Viña del Mar');
  assert.deepEqual([r.articulos.length, r.fuera_de_tema], [1, 2]); assert.match(Pr.soloDelTema({ articulos: [v.articulos[0]] }, 'campamentos Viña del Mar', 'Viña del Mar').aviso, /ninguna trata/);
});
test('los títulos se leen: ni frases a medias ni nombres de archivo', () => {
  const t = (u, x, k) => V._tituloDe('Untitled', u, x, V._claveDe(k), 'Dirección de Presupuestos');
  assert.equal(t('https://a.cl/1.pdf', 'Para ello, anualmente se realiza un proceso de compra de medicamentos por Cenabast.', 'la compra de medicamentos de Cenabast'), 'Documento de Dirección de Presupuestos que menciona medicamentos, cenabast');
  assert.doesNotMatch(t('https://a.cl/ild_energia_precios_nudo.pdf', 'Los precios de nudo son las tarifas eléctricas.', 'tarifas eléctricas'), /Ild/);
});
test('una investigación publicada se cuenta con preguntas, niveles de fuente, balance y huecos', () => {
  const h = (texto, url, pregunta_id, fecha_fuente) => ({ capa: 'HECHO', texto, url, fuente: 'Fuente', fecha_fuente, pregunta_id });
  const E = Pub.aExpediente({ id: 'a'.repeat(24), titulo: 'Un título', pregunta: '¿Qué pasó?', conclusion: 'Esto.', guia: { inquietud: 'el río', preguntas: [{ id: 'q1', texto: '¿Qué pasó?' }, { id: 'q2', texto: '¿Quién debía controlar?' }] }, pistas: [], notas: [h('Noticia: «Un titular». Dice: «Una frase».', 'https://www.latercera.com/a', 'q1', '2026-12-02'), h('SMA formula cargos', 'https://portal.sma.gob.cl/a', 'q1', '2026-12-01'), h('Algo raro', 'javascript:alert(1)', '', null), { capa: 'HIPOTESIS', texto: 'Creo que sí', contraste: 'Pedir el acta' }] });
  assert.deepEqual(E.hitos.map(x => x.nivel), ['oficial', 'noticia', 'propio']); assert.deepEqual([E.hitos[1].titulo, E.hitos[1].relato], ['Un titular', '«Una frase»']); assert.deepEqual(E.guia.preguntas.map(p => p.hitos.length), [2, 0, 1]); assert.ok(E.guia.balance.debilidades.some(x => /sin responder/.test(x))); assert.equal(E.hitos[2].fuentes.length, 0, 'solo enlaces web');
  assert.equal(Pub.nivelDe('https://www.camara.cl/cms/2022/01/11/x/', ''), 'noticia'); assert.equal(Pub.nivelDe('https://radio.uchile.cl/x', ''), 'noticia'); assert.equal(Pub.nivelDe('https://repositorio.uchile.cl/x', ''), 'investigacion');
});
test('el caso del agua reparte todas sus pistas en preguntas, y nada queda dos veces', () => {
  const E = JSON.parse(leer('assets/data/clio/cl-7543-12.json')), G = JSON.parse(leer('assets/data/clio/cl-7543-12.guia.json')), l = G.preguntas.flatMap(p => p.hitos); assert.deepEqual(l.slice().sort(), E.hitos.map(h => h.id).sort()); for (const k of ['fortalezas', 'debilidades', 'oportunidades', 'riesgos']) assert.ok(G.balance[k].length);
  assert.ok(Pub.conGuia(E, G).hitos.every(h => Pub.NIVEL[h.nivel]));
});
test('la barra de Clío no ofrece buscar proyectos de ley', () => { assert.doesNotMatch(leer('assets/js/clio-app.js'), /a\('#buscar'/); assert.doesNotMatch(leer('pages/clio-caso.html'), /#buscar/); });
test('el examen se puede leer entero y sus casos no traen correos ni claves', () => { new (require('node:vm').Script)('(async()=>{' + leer('tools/clio/ocho.js') + '\n})'); assert.doesNotMatch(JSON.stringify(C), /@|gsk_/); });
test('la cifra oficial se ofrece cuando existe', () => {
  const G = require(S + 'guia.js'), j = JSON.stringify({ terminos: ['campamentos'], preguntas: ['¿Qué ocurre con los campamentos?', '¿Desde cuándo existen?', '¿Quién debe actuar?'].map(texto => ({ texto, fuentes: ['prensa'] })) }), r = G._leerPropuesta(j, 'los campamentos en Viña del Mar', 'CL'); assert.equal(r.preguntas[0].fuentes[0], 'cifras'); assert.ok(!G._leerPropuesta(j, 'el ruido del barrio', 'CL').preguntas[0].fuentes.includes('cifras'));
});

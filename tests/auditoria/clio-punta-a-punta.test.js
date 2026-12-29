// Lo que falló en el examen del 29 de diciembre de 2026 a las 18:40, y la prueba de punta a punta. Sin red ni IA real.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const raiz = path.join(__dirname, '../..'), S = path.join(raiz, 'logodemocracy-api/src/services/clio/'), { inyectar } = require('./_dobles'), leer = f => fs.readFileSync(path.join(raiz, f), 'utf8');
inyectar('modules/presupuestoIA.js', { conPresupuesto: (o, fn) => fn() });
const F = require(S + 'fuentesVivas.js'), V = require(S + 'periodista.js'), IA = require(S + 'iaClio.js'), N = require(S + 'ensayo.js'), P = require(path.join(raiz, 'assets/js/clio-periodista.js'));
const conRed = async (falso, fn) => { const f = global.fetch, k = process.env.GROQ_API_KEY; global.fetch = falso; process.env.GROQ_API_KEY = 'x'; try { return await fn(); } finally { global.fetch = f; if (k === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = k; } };
const groq = l => { const v = []; let i = 0; return [v, async (u, o) => { v.push(JSON.parse(o.body)); const x = l[Math.min(i++, l.length - 1)]; return x.status ? { ok: false, status: x.status, headers: { get: k => (k === 'retry-after' ? x.espera : null) }, json: async () => ({ error: { code: x.code } }) } : { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ choices: [{ message: { content: JSON.stringify(x) } }] }) }; }]; };

test('si la Cámara no responde, la ley se encuentra igual y se dice que es una copia', async () => conRed(async () => { throw new Error('caída'); }, async () => {
  const r = await F.buscar('13055-08'); assert.equal(r.resultados[0].boletin, '13055-08'); assert.match(r.avisos[0], /no respondió ahora.*copia/);
  const e = await F.armarExpediente('13055-08'); assert.equal(e.meta.estado_fuentes.camara, 'copia_parcial'); assert.equal(e.hitos[0].fecha, '2019-10-28');
  await assert.rejects(F.armarExpediente('13055-08', null, { estricto: true }), /no respondió/, 'lo que se publica exige la respuesta en vivo');
  await assert.rejects(F.armarExpediente('99999-99'), /no respondió/);
}));
test('con la copia, la pantalla no dice que el proyecto no se votó', async () => {
  const api = async r => { if (/expediente/.test(r)) return { meta: { estado_fuentes: { camara: 'copia_parcial', bcn: 'consultada' } }, ficha: { titulo: 'x', fecha_ingreso: '2019-10-28' }, votaciones: [], hitos: [{ id: 'a', fecha: '2019-10-28', titulo: 'Ingreso del proyecto', fuente: {}, origen: 'Cámara' }] }; if (/votaciones/.test(r)) return { url: 'x', votaciones: [] }; if (/periodista\/ley/.test(r)) return { hermanas: [], tema: [] }; return { docs: [], temas: { audiencias: [] }, datos: [] }; };
  const E = await P.investigar({ api, pregunta: 'la cuenta de la luz', caso: { nombre: 'x', empresas: [] }, hoy: () => '2026-12-29', puzzle: 'ley', ley: { boletin: '13055-08', titulo: 'Modifica la ley de servicios eléctricos' } }).listo;
  assert.match(E.sinVotos, /no incluye votaciones/); assert.ok(E.noPude.includes('camara')); assert.ok(!E.rumbo.quieto);
});
test('la IA tiene una segunda oportunidad, y si falla se sabe por qué', async () => {
  let [v, f] = groq([{ nada: 1 }, { ok: 1 }]); const pide = tarea => IA.pedirJSON({ tarea, etapa: 't', mensajes: [], leer: j => (j.ok ? j : null) });
  await conRed(f, async () => { assert.deepEqual(await pide('principal'), { ok: 1 }); }); assert.equal(v.length, 2); assert.equal(v[0].model, v[1].model); assert.ok(v[1].max_tokens > v[0].max_tokens);
  [v, f] = groq([{ status: 429, espera: '40' }]); await conRed(f, () => assert.rejects(pide('principal'), e => e.motivo === 'minuto' && e.segundos === 41));
  [v, f] = groq([{ nada: 1 }]); await conRed(f, () => assert.rejects(pide('principal'), e => e.motivo === 'revision'));
  const esperas = []; let n = 0; const r = await P.conPaciencia(async () => { if (n++) return 'listo'; throw { status: 502, data: { motivo: 'minuto', segundos: 20 } }; }, '/x', {}, async ms => esperas.push(ms)); assert.equal(r, 'listo'); assert.deepEqual(esperas, [20000]);
  await assert.rejects(P.conPaciencia(async () => { throw { status: 429, data: {} }; }, '/x', {}, async () => assert.fail('un tope diario no se espera')));
});
test('la fecha de un documento no es la de la ley que cita ni anterior a lo que cuenta', () => {
  const h = '2026-12-29'; assert.equal(V._fechaDeTexto('Conforme a la ley N° 18.575, de 24 de junio de 1988, el hospital informó. El 3 de marzo de 2025 se tomó la muestra. El 10 de abril de 2025 se entregó.', h), '2025-04-10');
  assert.equal(V._fechaDeTexto('SANTIAGO, 17 de diciembre de 2026. Visto lo ocurrido el 25 de noviembre de 2026.', h), '2026-12-17'); assert.equal(V._fechaDeTexto('Solicitud de Resolución N° 320 Sesión: Fecha: 22:17 Hora:,22-12-2026 El 3 de diciembre de 2026 hubo una inspección.', h), '2026-12-22');
  assert.deepEqual(V._ajustarFecha('2024-08-31', 'Informe final de auditoría N° 132, de 2025', 'https://x.cl'), { fecha: '2025-01-01', anio: true }); assert.deepEqual(V._ajustarFecha('1988-06-24', 'Documento', 'https://x.cl/wp-content/uploads/2021/09/a.pdf'), { fecha: '2021-01-01', anio: true }); assert.equal(V._ajustarFecha('2026-12-17', 'SMA formula cargos', 'https://x.cl'), null);
});
test('los títulos se entienden: sin campos vacíos, notas al pie ni índices', () => {
  assert.equal(V._pulir('AUDITORIA - Número: undefined - INFORME FINAL DE AUDITORÍA N° 132, DE 2025'), 'Informe final de auditoría N° 132, de 2025');
  assert.match(V._deLaCamara('https://www.camara.cl/verdoc.aspx?prmTIPO=OFICIO&prmID=1', 'ha requerido que se oficie a Ud. para que informe a esta Cámara sobre el sumario sanitario contra Anglo American Sur S.A., los muestreos de agua. Lo que comunico.'), /pide informar sobre el sumario sanitario contra Anglo American Sur S\.A\., los muestreos de agua$/);
  assert.match(V._tituloDe('Tabla de Contenidos', 'https://www.dii.uchile.cl/a.pdf', 'JUAN SOTO Setiembre 2021 Resumen El centro de esquí fue investigado por la contaminación del río durante varios meses.', V._claveDe('la contaminación del río'), 'Universidad de Chile'), /^Documento de Universidad de Chile: El centro de esquí/);
});
test('«más atrás» no trae otro caso porque su página nombre el tuyo en un costado', async () => {
  const a = (titulo, extracto) => ({ titulo, extracto, url: 'https://radio.uchile.cl/2026/03/16/x' + titulo.length, fecha: '2026-03-16', medio: 'x' }), r = await V.noticias({ pregunta: 'la contaminación del río Mapocho', caso: 'Contaminación del río Mapocho', claves: { empresa: 'Anglo American', lugar: 'río Mapocho' }, desde: '2025-11-25', hasta: '2026-11-24' }, { hoy: '2026-12-29', fuente: async () => ({ articulos: [a('Organizaciones de Aysén acusan responsabilidad en contaminación de tranque de relaves', 'La denuncia es por El Toqui. Lee también: Mapocho contaminado.'), a('Vecinos alertan por la contaminación del río Mapocho', 'El agua cambió de color.')] }) });
  assert.deepEqual(r.docs.map(d => /Mapocho/.test(d.titulo)), [true]); assert.equal(r.docs[0].clase, 'prensa', 'una noticia de una universidad no es un estudio');
});
test('un comentario que acusa al texto de algo que no dice no se muestra', async () => {
  const t = 'La empresa comenzó a descargar solución tratada al río desde su planta.', o = x => ({ tipo: 'error', ficha: 'E1', texto: x }); assert.ok(!V._dichoDeVerdad(o('¿Dice la fuente que la empresa descargó solución tratada, pero el texto menciona solución ácida?'), t)); assert.ok(V._dichoDeVerdad(o('El texto dice que la empresa descargó solución tratada.'.replace('descargó', 'comenzó a descargar')), t));
  const h = [{ id: 'E1', que: 'x', cita: 'y', medio: 'm', quien: '', ini: '2026-12-01', fin: '2026-12-01' }], l = [{ tipo: 'error', ficha: 'E1', texto: 'Revisa la fecha de esta pieza.' }, { tipo: 'salto', ficha: 'E1', texto: '¿Qué pieza lo prueba?' }];
  let [, f] = groq([{ ok: { 1: false, 2: true } }]); await conRed(f, async () => assert.deepEqual((await V._ciertas(l, h, [], t)).map(x => x.tipo), ['salto']));
  await conRed(async () => ({ ok: false, status: 500, json: async () => ({}) }), async () => assert.deepEqual((await V._ciertas(l, h, [], t)).map(x => x.tipo), ['salto'], 'sin comprobar, no se acusa'));
});
test('la persona simulada solo elige lo que se le ofrece, y el juez usa un modelo que no escribe en Clío', async () => {
  const q = [{ id: 'paso', texto: '¿Qué pasó?', alternativas: [{ id: 'E1', texto: 'uno' }, { id: 'E2', texto: 'dos' }] }], c = 'Creo que esto pasó porque nadie lo revisó a tiempo.';
  let [, f] = groq([{ elige: { paso: ['E1', 'E2', 'E9'] }, sospecha: { id: 'E9', texto: 'no existe esta pieza' }, conclusion: c }]); await conRed(f, async () => assert.deepEqual(await N.tarea({ tarea: 'persona', perfil: 'apurado', tema: 'x', preguntas: q }), { elige: { paso: ['E1', 'E2'] }, sospecha: null, conclusion: c }));
  assert.throws(() => N.tarea({ tarea: 'persona', perfil: 'otro', preguntas: q }), /perfil/); assert.throws(() => N.tarea({ tarea: 'libre' }), /no existe/); assert.ok(!N.JUECES.includes('openai/gpt-oss-120b'));
  const x = { nota: 7, motivo: 'bien' }; let v; [v, f] = groq([{ coherencia: x, consistencia: x, pertinencia: x, valor: x, inventos: [], ciertas: { 1: true } }]); await conRed(f, async () => { const r = await N.tarea({ tarea: 'juez', tema: 'x', material: 'm'.repeat(60), salidas: [{ nombre: 'Texto', texto: 'algo' }], observaciones: ['a', 'b'] }); assert.deepEqual(r.ciertas, [true, false]); assert.equal(v[0].model, N.JUECES[0]); });
  new (require('node:vm').Script)('(async()=>{' + leer('tools/clio/punta-a-punta.js').replace(/^#!.*/, '') + '\n})'); assert.match(leer('logodemocracy-api/src/routes/clioRoutes.js'), /\/ensayo'[^\n]*guardada\(\)/, 'la paga quien la usa');
});

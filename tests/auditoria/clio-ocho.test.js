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

/* ---------- v15: lo que mostró el examen de las 20:17 ---------- */
test('lo que falta no se pide si un hecho ya trae el número', () => {
  assert.ok(U.yaEsta('No se menciona el número exacto de campamentos que están siendo titulados.', C.f2.hechos)); assert.equal(U.yaEsta('No hay información sobre el número actual de campamentos en Viña del Mar.', C.f2.hechos), null, 'cuatro son los que se titulan, no todos');
});
test('el segundo lector del análisis tiene que copiar la frase, y se comprueba que exista', async () => {
  const inv = { guia: { inquietud: C.f2.tema, preguntas: [{ id: 'q1', texto: '¿Qué pasa?' }, { id: 'q2', texto: '¿Quién debe actuar?' }] }, conclusion: C.f2.conclusion, notas: C.f2.hechos.map((h, i) => ({ id: 'n' + i, capa: 'HECHO', texto: h.texto, url: 'https://ejemplo.cl/' + i, fuente: h.fuente, fecha_fuente: h.fecha, pregunta_id: 'q1' })).concat([{ id: 'h', capa: 'HIPOTESIS', texto: C.f2.hipotesis }]) };
  const f = global.fetch, k = process.env.GROQ_API_KEY; process.env.GROQ_API_KEY = 'x';
  global.fetch = async (u, o) => { const S0 = JSON.parse(o.body).messages[0].content, j = /entender lo que reunió/.test(S0) ? { coincidencias: [], contradicciones: [], vacios: [{ texto: 'No se indica si los campamentos siguen existiendo en la fecha actual.' }, { texto: 'Falta saber qué riesgo tiene cada campamento.' }], pasos: [{ texto: 'Pedir al ministerio el mapa de riesgo.' }] } : { copia: { 1: 'en la regularización de campamentos con estas primeras 255 firmas', 2: 'una frase que nadie escribió nunca', 3: '' } }; return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ choices: [{ message: { content: JSON.stringify(j) } }] }) }; };
  try { const r = await A.analizar(inv), v = r.vacios.map(x => x.texto); assert.ok(!v.some(x => /siguen existiendo/.test(x))); assert.ok(v.includes('Falta saber qué riesgo tiene cada campamento.')); assert.ok(v.some(x => /«¿Quién debe actuar\?»/.test(x)), 'una pregunta sin hechos es un vacío seguro'); assert.ok(r.conclusion && r.hipotesis); assert.doesNotMatch(r.hipotesis.texto, /todavía no se puede decir/); }
  finally { global.fetch = f; if (k === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = k; }
});
test('ningún párrafo sale cortado, y lo que se copia se cuenta como lo diría una persona', async () => {
  const l = V._leerRedactar({ parrafos: C.r2.hilo.map(e => ({ texto: 'corto', piezas: [e.id] })) }, C.r2.hilo.map(e => ({ ...e })), 't').parrafos.map(p => p.texto); assert.ok(l.every(t => !/…/.test(t))); assert.equal(l[1], 'En 2015, Libertad y Desarrollo publicó un documento sobre la diferencia de precios de Cenabast vs clientes de compra directa a laboratorios.'); assert.match(l[2], /publicó un informe de la comisión especial/);
  const bueno = 'En 2012, un documento de la Dirección de Presupuestos indica que anualmente se consolida la demanda de los establecimientos de salud.', [r, v] = await conRed([{ parrafos: C.r2.hilo.map((e, i) => (i ? { texto: 'Una noticia del 3 de enero de 1999 dice algo que nadie dijo en ninguna parte.', piezas: [e.id] } : { texto: bueno, piezas: [e.id] })) }], () => V.paso({ paso: 'redactar', pregunta: C.r2.pregunta, caso: C.r2.caso, veo: C.r2.veo, hilo: C.r2.hilo }));
  assert.equal(r.parrafos[0].texto, bueno); assert.ok(v.length > 1 && !v.at(-1).messages[1].content.includes(C.r2.hilo[0].id + ' ['), 'se vuelve a pedir solo lo que falló');
});
test('redacción: ni «del junio» ni dudas que la fuente no tiene', () => {
  assert.equal(U.redaccion('Según una noticia del junio de 2025'), 'Según una noticia de junio de 2025'); assert.ok(U.dudaDeMas('un proyecto que presuntamente estabilizaría la tarifa', 'Ingreso del proyecto')); assert.ok(!U.dudaDeMas('presuntos incumplimientos', 'formuló cargos por presuntos incumplimientos'));
  assert.match(V._completar({ fortalezas: [], debilidades: [], oportunidades: [], riesgos: [], resumen: '' }, C.r1.hilo, C.r1.veo, []).resumen, /una del Registro de lobby y dos de la Superintendencia/);
});
test('el lobby trae primero lo más reciente, guarda copia por tema y busca por organismo', async () => {
  const B = require(S + 'lobby.js'), f = global.fetch, q = []; assert.match(B._consulta('observaciones', 'x', 'a', 'b'), /ORDER BY DESC/);
  const fila = i => ({ r: { value: 'x/id' + i }, f: { value: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10) }, p: { value: 'Ana: Directora: CENTRAL DE ABASTECIMIENTO' }, e: { value: 'LABORATORIO EJEMPLO' }, o: { value: 'Medicamentos' } });
  global.fetch = async u => { q.push(decodeURIComponent(u)); const n = +q.at(-1).match(/LIMIT (\d+)/)[1]; return { ok: true, text: async () => JSON.stringify({ results: { bindings: [...Array(n)].map((_, i) => fila(n - i)) } }) }; };
  try { const r = await B.buscarLobby({ temas: ['medicamentos'], fecha: '2026-07-01', dias: 180 }), a = r.temas.audiencias; assert.equal(a.length, 40); assert.ok(a[0].fecha > a[39].fecha); assert.ok(r.temas.hay_mas && r.temas.muestra_desde);
    q.length = 0; const o = await B.buscarLobbyOrganismo({ nombre: 'Cenabast', temas: ['medicamentos'], fecha: '2026-07-01', dias: 180 }); assert.match(q[0], /datosPasivos \?x/); assert.match(q[0], /abastecimiento/); assert.match(q[0], /observaciones \?z/); assert.ok(o.audiencias.length); } finally { global.fetch = f; }
});
test('en Cenabast, sin empresa, la rápida pregunta quién fue a hablar con el organismo', async () => {
  const P = require(path.join(raiz, 'assets/js/clio-periodista.js')), rutas = [], api = async (r, o) => { rutas.push(r); if (/buscar/.test(r)) return { docs: o.body.tipo === 'prensa' ? [{ titulo: 'Cenabast suma hospitales a la compra de medicamentos', url: 'https://x.cl/1', medio: 'x.cl', clase: 'prensa', fecha: '2026-11-06', confirmada: true, texto: 'Cenabast suma hospitales a la compra de medicamentos.', frase: 'Cenabast suma hospitales.', orden: 0 }] : [] }; if (/paso/.test(r)) return o.body.paso === 'entender' ? { ficha: { temas: ['salud'], empresa: '', organismo: 'Cenabast', faena: '', lugar: '', materias: ['medicamentos'], otros: [] } } : { grupos: {} }; if (/organismo=1/.test(r)) return { copia: '2026-12-20', audiencias: [{ id: 'a1', fecha: '2026-10-02', autoridad: 'Ana Paz: Directora: CENTRAL DE ABASTECIMIENTO', representados: 'Laboratorio Ejemplo', asistentes: 'x', materia: 'Compra de medicamentos' }] }; return { empresas: [], sin: [], meses: [], datos: [] }; };
  const E = await P.investigar({ api, pregunta: 'la compra de medicamentos de Cenabast', caso: { nombre: 'Compra de medicamentos', empresas: [] }, hoy: n => new Date(Date.UTC(2026, 11, 29) - (n || 0) * 864e5).toISOString().slice(0, 10), puzzle: 'dinero' }).listo;
  assert.ok(rutas.some(r => /organismo=1&nombre=Cenabast/.test(r))); assert.ok(E.eventos.some(e => /Laboratorio Ejemplo se reunió con Ana Paz/.test(e.que))); assert.equal(E.copiaLobby, '2026-12-20');
});
test('las fuentes duras van primero en cada pregunta', () => {
  const G = require(S + 'guia.js'), p = ['¿Qué ocurre?', '¿Quién debe controlarlo?', '¿Qué dicen las leyes?'].map(texto => ({ texto, fuentes: ['prensa', 'estudios'] })); for (const t of ['la contaminación del río Mapocho', 'la cesantía de los jóvenes', 'el maltrato animal']) for (const x of G._ordenarFuentes(p, t, 'CL')) { assert.ok(G.esDura(x.fuentes[0]), t); assert.equal(x.fuentes.at(-1), 'prensa'); }
  assert.equal(G._ordenarFuentes(p, 'la cesantía de los jóvenes', 'CL')[1].fuentes.includes('estadisticas'), true); for (const x of G.preguntasBase('CL')) assert.ok(x.fuentes[0] !== 'prensa'); assert.ok(G.FUENTES.every(x => G.DUREZA.includes(x.id)));
});
test('si no hay pagos de un organismo, se dice por qué', async () => {
  const f = global.fetch, L = [{ partida: 16, capitulo: 5, nombre_capitulo: 'CENTRAL DE ABASTECIMIENTO DEL SISTEMA NACIONAL DE SERVICIOS DE SALUD', sum: 1e10 }]; global.fetch = async u => ({ ok: true, text: async () => JSON.stringify(/%22beneficiario%22/.test(u) ? [] : L) });
  try { const r = await D.dinero({ organismo: 'Cenabast' }, { indice: async () => ({ anio: 2026, copiado: 'x', l: [] }) }); assert.equal(r.organismo_estado, 'sin_proveedores'); assert.match(r.organismo_detalle.url, /16\/5$/); } finally { global.fetch = f; }
});

// Las siete fallas de la evaluación del 29 de diciembre de 2026 a las 19:26, con las frases reales que las mostraron. Sin red ni IA.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const raiz = path.join(__dirname, '../..'), S = path.join(raiz, 'logodemocracy-api/src/services/clio/'), { inyectar } = require('./_dobles'), leer = f => fs.readFileSync(path.join(raiz, f), 'utf8');
inyectar('modules/presupuestoIA.js', { conPresupuesto: (o, fn) => fn() });
const U = require(S + 'cuidado.js'), V = require(S + 'periodista.js'), A = require(S + 'analisis.js'), D = require(S + 'dinero.js'), Pr = require(S + 'prensa.js'), Pub = require(path.join(raiz, 'assets/js/clio-publicada.js')), C = JSON.parse(leer('tools/clio/casos-fijos.json'));
const conRed = async (cola, fn, calce = { afirmaciones: [] }) => { const f = global.fetch, k = process.env.GROQ_API_KEY, v = []; let i = 0; process.env.GROQ_API_KEY = 'x'; global.fetch = async (u, o) => { const c0 = JSON.parse(o.body); if (/^Comparas lo que CONCLUYE/.test(c0.messages[0].content)) return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(calce) } }] }) }; v.push(c0); const x = cola[Math.min(i++, cola.length - 1)]; return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ choices: [{ message: { content: JSON.stringify(x) } }] }) }; }; try { return [await fn(), v]; } finally { global.fetch = f; if (k === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = k; } };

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
  const s = V._saltos(C.r3.veo, C.r3.hilo); assert.equal(s[0].tipo, 'salto'); assert.match(s[0].texto, /«manipulados» y «arrastrado», y ninguna de tus piezas lo dice/);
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
  assert.equal(t('https://a.cl/1.pdf', 'Para ello, anualmente se realiza un proceso de compra de medicamentos por Cenabast.', 'la compra de medicamentos de Cenabast'), 'Documento de Dirección de Presupuestos sobre medicamentos y cenabast');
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
/* ---------- v16: lo que mostró el examen del 29 de diciembre a las 21:00 ---------- */
test('INE: entiende su manera de hablar, su boletín y su fecha', async () => {
  const T = 'BOLETÍN ESTADÍSTICO: EMPLEO TRIMESTRAL1 Edición n◦336 / 29 octubre 2026 ■En el trimestre julio-septiembre 2026, la estimación de la tasa de desocupación nacional fue 9,8%, incrementándose 1,3 puntos porcentuales en doce meses. Según tramo etario, la variación de la población ocupada (-1,1%) fue incidida principalmente por los segmentos 25-34 años (-5,2%) y 15-24 años (-6,2%).';
  assert.deepEqual(V._boletinINE(T), { titulo: 'Boletín del INE: empleo trimestral, edición 336', fecha: '2026-10-29' }); assert.match(V._alINE('la cesantía de los jóvenes'), /desocupación.*15-24/); assert.match(V._delINE(T), /cesantía.*jóvenes/); assert.match(V._fraseINE(T, 'la cesantía de los jóvenes'), /15-24 años/); assert.match(V._fraseINE(T, 'el desempleo'), /nacional fue 9,8%/);
  const E = require(S + 'enlace.js'), f = global.fetch, l = E.leer, k = process.env.TAVILY_API_KEY, q = []; process.env.TAVILY_API_KEY = 'x'; E.leer = async () => { throw new Error('pdf'); };
  global.fetch = async (u, o) => { q.push(JSON.parse(o.body)); return { ok: true, json: async () => ({ results: [335, 336].map(n => ({ title: 'BOLETÍN ESTADÍSTICO: EMPLEO TRIMESTRAL1', url: `https://www.ine.gob.cl/docs/ene-nacional-${n}.pdf`, content: T.slice(0, 200), raw_content: T.replace('n◦336 / 29 octubre', n === 336 ? 'n◦336 / 29 octubre' : 'n◦335 / 30 septiembre') })) }) }; };
  try { for (const pregunta of ['la cesantía de los jóvenes en Chile', 'el desempleo juvenil']) { const r = await V.buscar({ tipo: 'sitio', sitio: 'estadisticas', puzzle: 'control', aFondo: true, pregunta, caso: 'cesantía juvenil desde' }, { hoy: '2026-12-29' }); assert.deepEqual(r.docs.map(d => d.fecha), ['2026-10-29', '2026-09-30'], pregunta); assert.match(q[0].query, /desocupación/); assert.match(r.docs[0].frase, /15-24/); } } finally { global.fetch = f; E.leer = l; if (k === undefined) delete process.env.TAVILY_API_KEY; else process.env.TAVILY_API_KEY = k; }
});
test('la cifra es de lo que se investiga, y la de los jóvenes trae su año', async () => {
  const f = global.fetch; global.fetch = async () => ({ ok: true, text: async () => JSON.stringify([{ page: 1 }, [{ date: '2025', value: null }, { date: '2024', value: 22.3 }, { date: '2023', value: 21.973 }]]) });
  try { const r = await require(S + 'datosTema.js').datos({ datos: ['desempleo_juvenil'] }, { hoy: '2026-12-29' }); assert.match(r.datos[0].que, /22,3 % en 2024, y de 22,0 % en 2023/); assert.equal(r.datos[0].anio, true); } finally { global.fetch = f; }
  const G = require(S + 'guia.js'); assert.ok(!G.baseDe('la falta de agua potable en las zonas rurales', 'CL').some(p => p.fuentes.includes('cifras'))); assert.ok(G.baseDe('la cesantía de los jóvenes', 'CL').some(p => p.fuentes.includes('cifras')));
  assert.ok(V._otroPais('Determinantes del desempleo juvenil en la ciudad de México', 'la cesantía en Chile')); assert.ok(!V._otroPais('Desempleo en Chile y México', 'la cesantía'));
});
test('fechas, cortes y nombres: ni un día inventado, ni una conclusión a medias, ni «noticia» de un organismo', () => {
  const e = { id: 'E1', ini: '2026-01-01', fin: '2026-12-31', anio: true, clase: 'estudio', medio: 'Universidad de Chile' }; assert.equal(U.soloAnio('En un estudio del 1 de enero de 2026, la universidad informó.', [e]), 'En un estudio de 2026, la universidad informó.');
  assert.equal(V._cuando({ publicada: true, clase: 'oficial', ini: '2023-06-29' }), 'en una publicación oficial del 29 de junio de 2023'); assert.equal(V._dia({ publicada: true, clase: 'oficial', ini: '2023-06-29' }), '29 de junio de 2023'); assert.equal(U.noticiaBien('Según una noticia del 29 de junio, la SMA formuló cargos.', [{ clase: 'oficial' }]), 'Según una publicación del 29 de junio, la SMA formuló cargos.');
  assert.equal(U.cabal('Esto está completo y se entiende bien. Esto otro queda a la mit', 50), 'Esto está completo y se entiende bien.'); assert.equal(U.cabal('una frase larguísima sin ningún punto que la cierre', 20), '');
  assert.equal(V._limpiaCita('3- Oficiar a la Gobernación por los proyectos de la zona de Quintero y Puchuncaví. general de la ENAP desde el 6'), 'Oficiar a la Gobernación por los proyectos de la zona de Quintero y Puchuncaví.');
  const L = C.f3.hechos; assert.ok(U.niegaLoNombrado('No se indica si la descarga provenía de la mina Los Bronces.', L)); assert.ok(!U.niegaLoNombrado('No se indica el origen de los metales en Lo Barnechea.', L));
  assert.equal(V._dichoDeVerdad({ texto: '¿No ves que esto contradice la idea de que no había respuesta institucional?' }, 'La Superintendencia formuló cargos.'), false);
});
test('un titular viejo o de otro lugar lo dice, y una pieza descartada se le recuerda', async () => {
  assert.equal(A._conContexto('Casi la mitad de los desempleados en la región son jóvenes', [{ texto: 'Prácticamente la mitad (2006)', fuente: 'CEPAL' }]), 'Casi la mitad de los desempleados en América Latina son jóvenes (dato de 2006)');
  const h = C.r1.hilo, x = { ...C.r1.fuera[0], id: 'E99' }, ia = { resumen: '', fortalezas: [], debilidades: [{ texto: 'No hay fuentes que documenten la fecha exacta del aplazamiento.', pieza: '' }], oportunidades: [], riesgos: [] };
  const [b] = await conRed([ia, { ok: { 1: 'E99' } }], () => V.paso({ paso: 'balance', pregunta: C.r1.pregunta, caso: C.r1.caso, veo: C.r1.veo, hilo: h, fuera: [x], huecos: [] })); assert.match(b.debilidades[0].texto, /^Dejaste fuera una pieza/); assert.equal(b.debilidades[0].ficha, 'E99');
});
test('«para descartar» no puede confirmar la hipótesis', async () => {
  const mal = { comprobar: 'La inversión bajó', descartar: 'Una disminución de la inversión' }, bien = { comprobar: 'La inversión bajó', descartar: 'La inversión subió' }; let n = 0;
  assert.deepEqual(await A._derecho('x', async () => (n++ ? bien : mal), Date.now() + 40000, async (h, c) => ({ comprobar: 'favor', descartar: c === mal ? 'favor' : 'contra' })), bien);
  assert.match((await A._derecho('x', async () => mal, Date.now() + 1000, async () => ({ comprobar: 'favor', descartar: 'favor' }))).descartar, /lo contrario/); assert.deepEqual(await A._derecho('x', async () => mal, Date.now() + 1000, async () => ({ comprobar: 'contra', descartar: 'favor' })), { comprobar: mal.descartar, descartar: mal.comprobar });
});
test('las uniones del puzzle: el texto las respeta y ninguna se vuelve causa', () => {
  const h = [{ id: 'E1', ini: '2026-01-05', une: '' }, { id: 'E2', ini: '2026-01-10', une: 'pero' }, { id: 'E3', ini: '2026-01-12', une: 'al mismo tiempo' }, { id: 'E4', ini: '2026-09-12', une: 'al mismo tiempo' }], p = (i, texto) => ({ piezas: [i], texto });
  const t = U.unir([p('E3', 'La empresa respondió.'), p('E1', 'El ministro lo negó.'), p('E2', 'Según la SMA, hubo cargos.'), p('E4', 'El plan partió.')], h).map(x => x.texto); assert.deepEqual(t, ['El ministro lo negó.', 'Sin embargo, según la SMA, hubo cargos.', 'Al mismo tiempo, la empresa respondió.', 'El plan partió.']);
  assert.equal(U.unir([p('E1', 'Uno.'), p('E2', 'En cambio, dos.')], h)[1].texto, 'En cambio, dos.'); assert.ok(U.CAUSA.test('lo que provocó el cierre')); const f = leer('assets/js/clio-fichas.js'); assert.match(f, /function acomodar\(\)/); assert.match(f, /poreso: 'Creo que por eso: '/);
});
test('todas las investigaciones se pueden borrar desde la portada y desde «Mis investigaciones»', () => {
  const a = leer('assets/js/clio-app.js'), f = leer('assets/js/clio-fichas.js'), r = leer('logodemocracy-api/src/routes/clioRoutes.js'); assert.match(f, /data-inv-borra/); assert.match(a, /id="caCortas"/); assert.match(a, /function misPublicadas/); assert.match(r, /deleteOne\(\{ _id: req\.params\.id, userId: req\.user\._id \}\)/, 'solo las propias');
  assert.match(f, /cf--celeste pe-sigue/); assert.match(a, /cf--amarillo ca-pub/);
});
test('el hecho más firme se cita entero y legible', () => {
  for (const k of ['f1', 'f2', 'f3']) for (const h of C[k].hechos) { const t = A._comoFrase(h.texto); assert.ok(t.length > 20 && !/…|«|»|\p{Ll}-(dio|zando)/u.test(t), t); } assert.match(A._comoFrase(C.f2.hechos.find(h => /MINVU inicia/.test(h.texto)).texto), /campamentos históricos de Viña del Mar$/);
});
/* ---------- v17: lo que mostró el examen del 29 de diciembre a las 21:40 ---------- */
test('los conectores: ni marcas a la vista, ni coincidencias con meses de distancia', async () => {
  assert.equal(U.sinMarcas('desde 2026. (por eso) En una publicación (al mismo tiempo), y (Los Bronces) sigue.'), 'desde 2026. En una publicación, y (Los Bronces) sigue.');
  const lejos = [{ id: 'E1', ini: '2022-05-16', une: '' }, { id: 'E2', ini: '2022-10-18', une: 'al mismo tiempo' }]; assert.equal(U.unir([{ piezas: ['E1'], texto: 'Hubo olor a gas.' }, { piezas: ['E2'], texto: 'Al mismo tiempo, la comunidad conoció los detalles.' }], lejos)[1].texto, 'La comunidad conoció los detalles.');
  const H = C.r1.hilo, h = [H[2], H[3], H[0]].map((e, i) => ({ ...e, une: ['', 'poreso', 'ala'][i] })), t = h.map(e => ({ texto: '(por eso) ' + (e.que || e.cita), piezas: [e.id] })), [r, v] = await conRed([{ parrafos: t }], () => V.paso({ paso: 'redactar', pregunta: C.r1.pregunta, caso: C.r1.caso, veo: C.r1.veo, publico: 'familia', hilo: h }));
  assert.ok(!/\(por eso\)|al mismo tiempo/i.test(r.parrafos.map(p => p.texto).join(' '))); const pide = v[0].messages[1].content; assert.match(pide, new RegExp(`${H[3].id} viene después de ${H[2].id}: «por eso»`)); assert.match(pide, new RegExp(`${H[0].id} viene después de ${H[3].id}: «después»`)); assert.ok(!/\n\((por eso|al mismo tiempo)\)/.test(pide));
});
test('las frases falsas que el juez encontró ya no pasan', () => {
  assert.ok(U.yaEsta('No se especifica el número total de familias que recibirán títulos de dominio.', C.f2.hechos)); assert.equal(U.yaEsta('No se indica la magnitud de las listas de espera ni la cantidad exacta de recortes presupuestarios.', C.f1.hechos), null);
  assert.ok(U.niegaLoNombrado('La SMA ha tomado medidas, pero no se especifica la relación directa con la mina Los Bronces.', C.f3.hechos));
  assert.equal(U.compartido('Ambos hechos se refieren a listas de espera en hospitales públicos y a los recortes presupuestarios.', C.f1.hechos.slice(0, 2).map(h => h.texto)), false); assert.ok(U.compartido('Ambos hechos hablan de la contaminación del río Mapocho.', [C.f3.hechos[8].texto, C.f3.hechos[6].texto]));
  assert.deepEqual(U.sinRespaldo(C.r1.veo, C.r1.hilo.concat(C.r1.fuera)), []); const b = V._completar({ fortalezas: [], debilidades: [], oportunidades: [], riesgos: [], resumen: '' }, C.r1.hilo, C.r1.veo, [], C.r1.fuera); assert.match(b.debilidades[0].texto, /«cargos».*una que dejaste fuera/);
});
test('menos jóvenes con trabajo no es menos cesantía', () => {
  const t = 'La población ocupada de jóvenes ha caído entre -0,4% y -3,1%, sugiriendo una reducción de la cesantía juvenil.'; assert.match(U.alReves(t), /menos personas con trabajo/); assert.equal(U.alReves('El desempleo subió y bajó la población ocupada.'), ''); assert.equal(U.alReves('El desempleo bajó a 8 %.', [{ texto: 'La tasa de desocupación disminuyó a 8 %' }]), '');
  assert.equal(A.MIN_HECHOS, 2);
});
test('Rey Filósofo: se entera de la sesión abierta en la barra de arriba, y no borra lo que se está escribiendo', () => {
  const f = leer('assets/js/rey-filosofo.v1.1.0.js'); assert.match(f, /EventBus\.on\('auth:changed'/); assert.match(f, /if \(!aMedioResponder\(\)\) navigateTo\(currentView\)/); assert.equal(f, leer('public/assets/js/rey-filosofo.v1.1.0.js'));
});
/* ---------- v18: lo que se vio al leer los textos del examen de las 22:30, donde el juez puso puros 10 ---------- */
const K = require(S + 'calce.js');
test('lo que concluye la persona se compara con sus piezas, y el aviso muestra dos citas verdaderas', async () => {
  const H = C.r1.hilo, r = K._leer({ afirmaciones: [{ dice: 'inició descargas de solución ácida', juicio: 'choca', pieza: 'E52', copia: 'descargar al mismo río solución tratada' }, { dice: 'esto no lo escribió', juicio: 'choca', pieza: 'E52', copia: 'solución tratada' }, { dice: 'solución ácida', juicio: 'choca', pieza: 'E52', copia: 'algo que la pieza no dice' }, { dice: 'los datos de monitoreo de calidad', juicio: 'falta', pieza: '', copia: '' }] }, C.r1.veo, H).l;
  assert.equal(r.length, 1); assert.match(r[0].texto, /«inició descargas de solución ácida», pero tu pieza de Superintendencia.*«descargar al mismo río solución tratada»/);
  const af = { afirmaciones: [{ dice: 'la decisión la tomó la cámara de diputados', juicio: 'choca', pieza: C.r2.hilo[2].id, copia: 'INFORME DE LA COMISIÓN ESPECIAL INVESTIGADORA' }] }, base = { pregunta: C.r2.pregunta, caso: C.r2.caso, veo: C.r2.veo, hilo: C.r2.hilo, fuera: [] };
  const [m] = await conRed([{ observaciones: [] }], () => V.paso({ paso: 'evaluar', ...base, texto: 'Texto de prueba suficientemente largo para evaluar.\n\nLo que concluye: ' + C.r2.veo }), af); assert.match(m.observaciones[0].texto, /la decisión la tomó la cámara/); assert.equal(m.observaciones[0].fija, true);
  const [b] = await conRed([{ resumen: '', fortalezas: [], debilidades: [], oportunidades: [], riesgos: [], x: 1 }, { ok: {} }], () => V.paso({ paso: 'balance', ...base, huecos: [] }), af).catch(() => [null]); if (b) assert.match(b.debilidades[0].texto, /cámara/);
});
test('subió o bajó, cifras sueltas y dos proyectos de ley: sin IA', () => {
  const P = [{ id: 'H1', fuente: 'Banco Mundial', texto: 'El desempleo de los jóvenes en Chile fue de 21,6 % en 2025, y de 21,0 % en 2024' }], v = 'La cesantía juvenil ha permanecido alta (≈21 %), con una ligera mejora en la tasa general del 9,98 % en 2026.';
  assert.match(K.tendencia(v, P).texto, /subió: de 21,0 % a 21,6 %/); assert.match(K.cifraSuelta(v, P).texto, /9,98 %/); assert.equal(K.tendencia('El desempleo de los jóvenes subió.', P), null); assert.equal(K.cifraSuelta('Llegó a 21,6 %.', P), null);
  assert.match(K.dosProyectos(C.r3.hilo).texto, /moción.*mensaje/); assert.equal(K.dosProyectos(C.r1.hilo), null);
});
test('nadie recibe un cargo que la pieza no dice', () => {
  const b = 'Anglo American se reunió con Santiago Claude (Subsecretaría de Evaluación Social)'; assert.equal(U.cargosBien('Se reunió con Santiago Claude, subsecretario de Evaluación Social, y presentó un plan.', b), 'Se reunió con Santiago Claude, de la Subsecretaría de Evaluación Social, y presentó un plan.');
  assert.ok(U.cargoAjeno('el subsecretario Santiago Claude recibió', b)); assert.ok(!U.cargoAjeno('la ministra de Salud, May Chomali, anunció', 'junto a la ministra de Salud, May Chomali')); assert.ok(!U.cargoAjeno('Se reunió con Ana Paz, directora de Cenabast', 'Ana Paz: Directora: CENTRAL DE ABASTECIMIENTO'));
});
test('fechas de documentos, «Después» repetido y avisos injustos', () => {
  assert.equal(U.documentoBien('Según un documento oficial de la SMA del 27 de noviembre de 2026, la empresa comenzó a descargar.', C.r1.hilo), 'Según un documento oficial de la SMA, el 27 de noviembre de 2026 la empresa comenzó a descargar.'); const ok = 'Según una publicación oficial del 2 de diciembre de 2026 de la SMA, se dictaron medidas.'; assert.equal(U.documentoBien(ok, C.r1.hilo), ok);
  const h = [{ id: 'E1', ini: '2012-01-01', une: '' }, { id: 'E2', ini: '2015-01-01', une: 'después' }]; assert.equal(U.unir([{ piezas: ['E1'], texto: 'Uno.' }, { piezas: ['E2'], texto: 'Después, un estudio de 2015 analiza los precios.' }], h)[1].texto, 'Un estudio de 2015 analiza los precios.');
  assert.deepEqual(U.excesos('La empresa respondió negando culpa.', []), []); assert.equal(U.excesos('La empresa tiene la culpa.', []).length, 1); assert.deepEqual(U.sinRespaldo('La persistencia de la cesantía juvenil', [{ texto: 'El desempleo de los jóvenes' }]), []); assert.ok(U.yaEsta('No hay datos posteriores a 2024 que evalúen las medidas.', [{ ini: '2026-05-04', que: 'ENAP admite inconsistencias' }]));
  assert.equal(U.compartido('La conclusión está respaldada, ya que ambos mencionan recortes y listas de espera.', C.f1.hechos.slice(0, 2).map(x => x.texto)), false);
});

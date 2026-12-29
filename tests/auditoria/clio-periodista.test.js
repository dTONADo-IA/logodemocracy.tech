'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const raiz = path.join(__dirname, '../..'), S = path.join(raiz, 'logodemocracy-api/src/services/clio/'), leer = a => fs.readFileSync(path.join(raiz, a), 'utf8');
const P = require(path.join(raiz, 'assets/js/clio-periodista.js')), V = require(S + 'periodista.js'), enlace = require(S + 'enlace.js');
const hoy = n => new Date(Date.parse('2026-12-29T12:00:00Z') - (n || 0) * 864e5).toISOString().slice(0, 10);

test('cada fuente se reconoce por su dirección, y una imitación no pasa por oficial', () => {
  assert.equal(V._fuenteDe('https://portal.sma.gob.cl/x').clase, 'oficial'); assert.equal(V._fuenteDe('https://repositorio.uchile.cl/x').clase, 'estudio'); assert.match(V._fuenteDe('https://www.cepal.org/es/x').medio, /CEPAL/);
  const f = V._fuenteDe('https://sma.gob.cl.ejemplo.com/x'); assert.ok(!f || f.clase !== 'oficial');
});
test('la fecha sale de la página y no del buscador, que puede equivocarse en un año', async () => {
  const k = process.env.TAVILY_API_KEY, f0 = global.fetch, l0 = enlace.leer; process.env.TAVILY_API_KEY = 'x'; let envio;
  const t = 'Un informe de la DGA del 26 de septiembre de 2025 advirtió metales en niveles récord en el río Claro, cerca de la faena minera.';
  global.fetch = async (u, o) => { envio = JSON.parse(o.body); return { ok: true, status: 200, json: async () => ({ results: [{ title: 'Informe por el río Claro', url: 'https://interferencia.cl/a', content: t, published_date: '2024-10-11' }, { title: 'Río Claro sin abrir', url: 'https://interferencia.cl/b', content: t, published_date: '2025-11-11' }, { title: 'Copia', url: 'https://cualquiera.com/a', content: t, published_date: '2025-11-11' }] }) }; };
  enlace.leer = async u => { if (/b$/.test(u)) throw new Error('cerrada'); return { titulo: 'Informe por el río Claro', fecha: '2025-11-10', parrafos: [t] }; };
  try {
    const r = await V.buscar({ tipo: 'antes', pregunta: 'la contaminación de un río', caso: 'Contaminación del río Claro', hasta: '2026-11-25' }, { hoy: '2026-12-29' });
    assert.equal(envio.end_date, '2026-11-25'); assert.equal(r.docs.length, 2, 'solo entran las fuentes de la lista');
    assert.deepEqual(r.docs.map(d => [d.fecha, d.confirmada, d.abierta]), [['2025-11-10', true, true], ['2025-11-11', false, false]]); assert.ok(r.docs.every(d => d.porque.length > 20));
    await assert.rejects(V.buscar({ tipo: 'prensa', pregunta: 'la contaminación de un río' }, { permitir: async () => false }), e => e.status === 429);
    await assert.rejects(V.buscar({ tipo: 'toString', pregunta: 'la contaminación de un río' }), e => e.status === 400);
  } finally { global.fetch = f0; enlace.leer = l0; if (k === undefined) delete process.env.TAVILY_API_KEY; else process.env.TAVILY_API_KEY = k; }
});
const H = [
  { id: 'E1', n: 0, cita: 'Un informe de la DGA advirtió metales en niveles récord en el río Claro.', quien: 'DGA', tipo: 'aviso', ini: '2025-09-26', fin: '2025-09-26', clase: 'prensa', medio: 'interferencia.cl' },
  { id: 'E2', n: 1, cita: 'Minera Quebrada atribuye las descargas a un deshielo fuera de lo común.', quien: 'Minera Quebrada', tipo: 'version', ini: '2026-12-17', fin: '2026-12-17', clase: 'prensa', medio: 'biobiochile.cl' },
  { id: 'E3', n: 2, cita: 'La Superintendencia del Medio Ambiente formuló tres cargos contra Minera Quebrada.', quien: 'Superintendencia del Medio Ambiente', tipo: 'accion', ini: '2026-12-17', fin: '2026-12-17', clase: 'oficial', medio: 'SMA' }], T = 'la contaminación de un río. Caso: río Claro';
test('la IA solo copia: ni un nombre que no esté en los textos, y ya no dice cuándo empezó', () => {
  const docs = [{ titulo: 'Minera Quebrada y el río Claro', texto: 'Las descargas al río Claro comenzaron el 25 de noviembre de 2026.', medio: 'biobiochile.cl', fecha: '2026-12-17' }].map((d, n) => ({ ...d, id: 'N' + (n + 1), n })), l = j => V._leerEntender(j, docs, T, 'control');
  const f = l({ temas: ['ambiente', 'inventado'], empresa: 'Minera Quebrada', lugar: 'río Claro', organismo: 'Superintendencia del Medio Ambiente', materias: [], inicio: { cuando: '2026-12-03' } });
  assert.deepEqual(f.temas, ['ambiente']); assert.equal(f.empresa, 'Minera Quebrada'); assert.equal(f.inicio, undefined);
  const g = l({ temas: [], empresa: 'Codelco', lugar: 'río Loa' }); assert.ok(!g.empresa); assert.ok(!g.lugar);
});
test('la IA solo dice a qué pregunta responde cada noticia: no ordena, no descarta y no inventa', () => {
  const l = V._eventosDe(H), G = [{ id: 'control', pregunta: 'x' }, { id: 'responde', pregunta: 'y' }], e = j => V._leerClasificar(j, l, G, ['Minera Quebrada']);
  assert.deepEqual(e({ grupos: { E3: 'control', E99: 'control', E1: 'responde', E2: 'responde' } }).grupos, { E3: 'control', E2: 'responde' }); assert.deepEqual(e({ grupos: { E3: 'inventada' } }).grupos, {}); assert.equal(e({}), null);
  assert.ok(!V.PASOS.includes('elegir'));
});
test('al redactar, un párrafo con algo de más se cambia por la fuente, y ninguna pieza se pierde', () => {
  const l = V._eventosDe(H), r = V._leerRedactar({ parrafos: [{ texto: 'Un informe de la DGA advirtió metales en niveles récord en el río Claro.', piezas: ['E1'] }, { texto: 'Minera Quebrada pagó 900 millones para esconder las descargas, según biobiochile.cl.', piezas: ['E2'] }] }, l, T).parrafos;
  assert.ok(!r[0].literal); assert.equal(r[1].literal, true); assert.match(r[1].texto, /deshielo/); assert.doesNotMatch(r[1].texto, /900/); assert.deepEqual(r[2].piezas, ['E3']);
  const bien = t => !V._leerRedactar({ parrafos: [{ texto: t, piezas: ['E1'] }] }, l, T).parrafos[0].literal; assert.ok(bien('En septiembre de 2025, un informe de la Dirección General de Aguas (DGA) advirtió metales en el río Claro.')); assert.ok(!bien('Un informe de la Contraloría advirtió metales en niveles récord en el río Claro.')); assert.ok(!bien('La DGA ocultó un informe sobre metales en niveles récord en el río Claro.'));
});
test('la mirada de afuera distingue lo usado de lo que quedó fuera, y no acusa', () => {
  const l = V._eventosDe(H), o = (tipo, pieza, texto) => ({ tipo, pieza, texto }), t = 'La autoridad no hizo nada con el informe de la DGA sobre el río Claro';
  const r = V._leerEvaluar({ observaciones: [o('salto', 'E1', '¿Qué documento muestra que no se hizo nada con ese informe? Revisa ese paso.'), o('sesgo', 'E3', '¿Cambia tu conclusión si miras esta pieza? Muestra que la autoridad formuló cargos.'), o('falta', 'E1', 'Esta pieza ya está en el puzzle y no puede faltar.'), o('error', 'E9', 'Esta pieza no existe y no debería mostrarse nunca.'), o('sesgo', 'E2', 'La empresa es culpable de todo y lo sabía perfectamente.')] }, l.slice(0, 1), l.slice(1), t, T).observaciones;
  assert.deepEqual(r.map(x => x.tipo + x.ficha), ['saltoE1', 'sesgoE3']);
  for (const k of ['redactar', 'evaluar']) assert.throws(() => V.paso({ paso: k, pregunta: 'la contaminación de un río', hilo: H.slice(0, 1), veo: 'esto es lo que veo yo', texto: t }), /dos piezas/);
  assert.throws(() => V.paso({ paso: 'constructor', pregunta: 'x' }), /no existe/);
});

// La investigación completa, con el servidor simulado.
const D0 = {
  prensa: [['Crisis en el río Claro: vecinos exigen agua potable', 'biobiochile.cl', '2026-12-17', 'prensa', 'Las descargas al río Claro comenzaron el 25 de noviembre de 2026.'], ['Riego en alerta por el río Claro en toda la provincia', 'elpais.com', '2026-12-20', 'prensa', 'Unos 300 agricultores que riegan con el río Claro temen perder sus cultivos por el agua contaminada.']].concat(['Pescadores protestan por la crisis en el estero', 'Alcaldesa anuncia mediciones propias', 'Colegios reparten bidones a sus alumnos', 'Diputados citan a una sesión especial', 'Agricultores calculan sus pérdidas', 'Turismo cae en la zona cordillerana', 'Científicos toman muestras en la cuenca'].map((t, k) => [t + ' del río Claro', 'cooperativa.cl', '2026-12-' + (10 + k), 'prensa', ''])),
  antes: [['Informe de la DGA detectó metales en niveles récord en el río Claro', 'interferencia.cl', '2025-09-26', 'prensa', 'El 26 de septiembre de 2025, un informe de la DGA advirtió metales en niveles récord en el río Claro.']],
  base: [['SMA formula cargos a Minera Quebrada por las descargas al río Claro', 'SMA', '2026-12-17', 'oficial', 'Se formularon tres cargos.']], base2: [['Contraloría investiga la fiscalización del río Claro', 'Contraloría', '2026-12-09', 'oficial', '']],
  responde: [['Minera Quebrada atribuye las descargas a un deshielo fuera de lo común', 'df.cl', '2026-12-18', 'prensa', 'La minera sostiene que fue un deshielo.']], estudio: [['Metales en ríos de montaña de la zona central', 'Universidad de Chile', '2019-01-01', 'estudio', '']], pedido: [['Municipio anuncia fiscalización del río Claro', 'cooperativa.cl', '2026-12-20', 'prensa', '']] };
function falso(o) {
  o = o || {}; const pedidos = [], D = { ...D0, ...o.docs }; let n = 0;
  const api = async (ruta, x) => {
    const b = x && x.body || {}; pedidos.push({ r: ruta.split('?')[0] + ' ' + (b.tipo || b.paso || ''), b }); if (o.cae && o.cae.test(b.paso || b.tipo || ruta)) throw Object.assign(new Error('sin cupo'), { status: 429 });
    if (/buscar/.test(ruta)) return { docs: o.vacio ? [] : (D[b.tipo] || []).map(d => ({ titulo: d[0], url: 'https://x.cl/' + (++n), medio: d[1], fecha: d[2], clase: d[3], frase: d[4], porque: 'Porque sí', nombra: true, confirmada: true, abierta: true, texto: d[4] || 'río Claro', orden: 0 })) };
    if (/noticias/.test(ruta)) return { desde: b.desde, hasta: b.hasta, docs: (o.noticias || (() => []))(b) };
    if (/registros/.test(ruta)) return { sanciones: [] }; if (/\/datos/.test(ruta)) return { datos: [], fallas: [], vencidos: [] };
    if (/lobby\/empresa/.test(ruta)) return { reuniones: o.lobby || [] }; if (/lobby/.test(ruta)) return { temas: { audiencias: [{ id: 'z', fecha: '2024-08-14', autoridad: 'Luis Vera - Diputado', representados: 'Asociación del Agua', materia: 'Boletín 15000-12' }] } };
    if (/expediente/.test(ruta)) return { hitos: [['2022-04-01', 'Ingreso del proyecto', 'Cámara'], ['2022-06-10', 'Primer informe de comisión', 'BCN'], ['2024-08-20', 'Hace presente la urgencia suma', 'BCN'], ['2025-01-15', 'Oficio de ley', 'BCN']].map(x => ({ fecha: x[0], titulo: x[1], origen: x[2], fuente: { humano: 'https://camara.cl/x' } })), votaciones: [{ fecha: '2024-09-03', camara: 'Cámara', tema: 'General', si: 78, no: 70, abst: 1, pct_favor: 52, resultado: 'Aprobado', fuente: { humano: 'https://camara.cl/v' } }] };
    if (/votaciones-senado/.test(ruta)) return { votaciones: [] };
if (b.paso === 'entender') return { ficha: { temas: ['ambiente'], empresa: 'Minera Quebrada', faena: '', lugar: 'río Claro', organismo: 'Superintendencia del Medio Ambiente', materias: [], otros: [] } };
    if (b.paso === 'clasificar') return { grupos: o.clasifica ? o.clasifica(b.candidatas) : {} };
    throw new Error('paso que no existe: ' + b.paso + ' ' + ruta);
  };
  return { api, pedidos };
}
const N = require(path.join(raiz, 'assets/js/clio-entrevista.js')), mesaDe = E => P.gruposDe(E).flatMap(k => E.grupos[k].fichas);
const investigar = (o, puzzle) => { const f = falso(o), v = P.investigar({ api: f.api, pregunta: 'la contaminación de un río', caso: { nombre: 'Contaminación del río Claro', empresas: o && o.sinEmpresa ? [] : ['Minera Quebrada'] }, hoy, puzzle, ficha: o && o.ficha, ley: puzzle === 'ley' ? { boletin: '15000-12', titulo: 'Protege los ríos' } : null }); return v.listo.then(E => ({ E, v, f })); };
test('cada pregunta ofrece hasta cuatro alternativas ordenadas, y lo demás no se pierde', async () => {
  const { E, v, f } = await investigar(), de = k => E.grupos[k].fichas.map(i => E.eventos.find(e => e.id === i)); assert.deepEqual(N.preguntas(E), ['paso', 'aviso', 'control', 'responde', 'raro', 'afecta', 'estudio']);
  for (const k of N.preguntas(E)) { const l = de(k); assert.ok(l.length <= 4, k); const o = l.map(e => (k === 'paso' ? '' : ['oficial', 'investigacion', 'noticia'].indexOf(N.categoria(e.clase))) + e.ini); assert.deepEqual(o, o.slice().sort(), k); }
  assert.ok(de('paso').some(e => e.tipo === 'inicio' && e.ini === '2026-11-25')); assert.ok(de('paso').some(e => e.ini === '2025-09-26'), 'también se puede partir desde el aviso'); assert.ok(de('control').some(e => /SMA formula cargos/.test(e.que))); assert.equal(de('responde')[0].tipo, 'version'); assert.equal(de('estudio')[0].clase, 'estudio'); assert.ok(de('afecta').some(e => e.rotulo === 'Agricultores y regantes'));
  assert.ok(E.eventos.filter(e => !e.hecho && e.clase === 'prensa').every(e => Object.values(D0).flat().some(d => d[0] === e.que)), 'los titulares van tal como se publicaron'); assert.ok(E.eventos.filter(e => e.hecho).every(e => E.docs[e.n].texto.includes(e.cita.replace(/^… |…$/g, ''))), 'las frases son copias');
  assert.ok(E.bandeja.length > 6); assert.deepEqual([...new Set(f.pedidos.map(x => x.b.paso).filter(Boolean))], ['entender', 'clasificar'], 'nada decide ni concluye por la persona');
  const p = await v.pedido('¿Qué hizo la municipalidad?'); assert.equal(p.estado, 'listo'); assert.equal(p.fichas.length, 1);
});
test('dónde parte la historia lo decide la persona, y cambia lo que se le ofrece después', async () => {
  const { E } = await investigar(), a = E.eventos.find(e => e.tema === 'aviso'), q = (k, H) => N.alternativas(E, k, H).ids.map(i => E.eventos.find(e => e.id === i)); assert.equal(a.ini, '2025-09-26');
  assert.ok(q('aviso', {}).includes(a)); assert.ok(!q('aviso', { desde: a.ini, inicio: a.id }).includes(a), 'no se pregunta dos veces lo mismo');
  assert.deepEqual(N.hueco(E, 'control', { desde: '2025-09-26', inicio: a.id }), { desde: '2025-09-26', hasta: '2026-11-25' }, 'se dice que no se encontró qué hizo la autoridad entre medio'); assert.equal(N.hueco(E, 'control', { desde: '2026-11-25' }), null);
});
test('el comienzo es el que dan las fuentes, con su fecha: ni una medición, ni una inspección, ni un trámite', () => {
  const E = { caso: 'Contaminación del río Claro', empresas: ['Minera Quebrada'], claves: { lugar: 'río Claro' }, puzzle: 'control', docs: [['El 3 de diciembre, en el río Claro, el laboratorio de la minera midió 15 miligramos de manganeso por litro.', 'prensa'], ['Durante la inspección del 26 de noviembre, la minera situó el inicio del período de mayor deshielo en el río Claro tres semanas antes.', 'prensa'], ['La situación, que comenzó en la madrugada del 25 de noviembre, se debe a las descargas al río Claro.', 'prensa'], ['Los cargos nacen de la contingencia operacional iniciada el pasado 25 de noviembre en el río Claro, según el organismo.', 'oficial'], ['La Contraloría inició una investigación el 21 de diciembre por la contaminación del río Claro y sus causas.', 'prensa'], ['El 30 de noviembre, cinco días después del primer derrame, la ministra recibió a la empresa por el río Claro.', 'prensa']].map((d, n) => ({ n, titulo: 'Río Claro', texto: d[0], clase: d[1], medio: 'm' + n, fecha: '2026-12-22' })) };
  const l = N.comienzos(E); assert.deepEqual(l.map(g => g.x.f), ['2026-11-25']); assert.equal(l[0].medios.length, 2);
  assert.deepEqual(N.fechas('los incidentes del 25 y 27 de noviembre, y la denuncia de mayo de 2025', '2026-12-21').map(x => [x.f, x.mes]), [['2026-11-25', false], ['2025-05-01', true]]);
});
test('los menús de una página no pasan por noticia, y una frase tiene que hablar de lo mismo que su titular', () => {
  assert.deepEqual(N.oraciones('Orrego alerta por el racionamiento de agua en la capital Sábado 05 Diciembre, 2026 19:57 Otra. Los vecinos del río Claro pidieron una medición independiente del agua.'), ['Los vecinos del río Claro pidieron una medición independiente del agua.']);
  assert.equal(V._fraseDe('El presidente del gremio calificó lo ocurrido como una falta de respeto con el país y pidió medidas.', ['contaminacion', 'claro'], [], 'Minera Quebrada lamenta huelga tras fracaso en negociación colectiva'), '');
});
// El caso que preguntó Rodrigo el 29 de diciembre de 2026: la reunión de la ministra con la minera cuya acta no nombra el río. Si esto falla, la versión no sale.
test('la reunión de lobby que no menciona el problema se ofrece siempre, diga lo que diga la IA', async () => {
  const lobby = [{ id: 'v', fecha: '2026-04-30', con: 'Seremi', materia: 'Otra cosa' }, { id: 'q', fecha: '2026-11-26', con: 'Ministra - Medio Ambiente', materia: 'Calidad del aire en la fundición' }];
  for (const o of [{ lobby }, { lobby, clasifica: c => Object.fromEntries(c.map(e => [e.id, 'paso'])) }, { lobby, cae: /clasificar/ }, { lobby, cae: /entender/ }]) {
    const { E, f } = await investigar(o), r = E.eventos.find(e => e.reunion && !e.lobby); assert.ok(r, 'hay reunión'); assert.ok(E.grupos.raro.fichas.includes(r.id)); assert.equal(r.silencio, true); assert.equal(P.dias(E.comienzo, r.ini), 1);
    const c = f.pedidos.find(x => x.b.paso === 'clasificar'); assert.ok(!c || !c.b.candidatas.some(e => /fundición/.test(e.cita)), 'la IA ni siquiera la recibe: no puede sacarla');
  }
});
test('si el registro de lobby está atrasado, se ofrece la reunión que contó la prensa, con la fecha en que ocurrió', async () => {
  const cerca = [['Ministra Toledo defiende reunión con Minera Quebrada y afirma que no abordó el derrame', 'cnnchile.com', '2026-12-22', 'prensa', 'La ministra se reunió con representantes de Minera Quebrada el 30 de noviembre, según el registro.'], ['Minera Quebrada presenta su balance anual', 'df.cl', '2026-12-21', 'prensa', '']], lobby = [{ id: 'v', fecha: '2026-11-17', con: 'Seremi', materia: 'Otra' }];
  for (const o of [{}, { cae: /clasificar/ }]) { const { E } = await investigar({ ...o, lobby, docs: { cerca } }), l = E.grupos.raro.fichas.map(i => E.eventos.find(e => e.id === i)), e = l.find(x => x.contada); assert.ok(E.lobbyAtrasado); assert.equal(e.ini, '2026-11-30'); assert.equal(l.filter(x => /Toledo|30 de noviembre/.test(x.que + x.cita)).length, 1, 'una sola vez'); }
  const b = await investigar({ lobby: [{ id: 'q', fecha: '2026-11-30', con: 'Ministra', materia: 'Aire' }] }); assert.ok(!b.f.pedidos.some(x => x.b.tipo === 'cerca'), 'si el registro está al día no se gasta una búsqueda');
});
test('si la IA no responde, las reglas alcanzan para hacer la entrevista, y se dice', async () => {
  const { E } = await investigar({ cae: /clasificar/ }); assert.equal(E.sinIA, true); for (const k of ['paso', 'aviso', 'control', 'responde', 'estudio']) assert.ok(E.grupos[k].fichas.length, k);
});
test('lo que corrige la persona manda sobre lo que entendió la IA', async () => {
  const { E, f } = await investigar({ ficha: { temas: ['salud', 'corrupcion'], empresa: 'Otra Empresa', organismo: 'Ministerio de Salud', lugar: 'Quilpué' } }); assert.deepEqual(E.temas, ['salud', 'corrupcion']); assert.deepEqual(E.empresas, ['Otra Empresa']);
  const b = f.pedidos.find(x => x.r.endsWith('buscar base')).b; assert.deepEqual(b.temas, ['salud', 'corrupcion']); assert.equal(b.claves.lugar, 'Quilpué');
});
test('la persona viaja en el tiempo: hay un tope, no se repite nada y el sello cuenta lo que revisó', async () => {
  let k = 0; const { E, v } = await investigar({ noticias: b => [0, 1].map(() => ({ titulo: ['Vecinos marchan', 'Juez recibe demanda', 'Estudiantes limpian basura', 'Bomberos rescatan caballos', 'Regantes suspenden turnos', 'Obispo visita campamento', 'Ciclistas cruzan puente', 'Minería anuncia inversión'][k % 8] + ' junto al río Claro ' + ++k, url: 'https://n.cl/' + k, medio: 'latercera.com', fecha: b.desde, clase: 'prensa', frase: '', porque: '', confirmada: true })) });
  const antes = E.tramos[E.tramo].desde, z = await v.mas('atras'); assert.ok(z.n >= 1); assert.ok(z.hasta <= antes); assert.ok(z.ids.every(i => E.bandeja.includes(i)));
  const q = await v.mas('2024-03'); assert.equal(q.desde, '2024-03-01'); assert.equal(q.hasta, '2024-03-31'); assert.equal((await v.mas('adelante')).desde > '2024-03-30', true);
  for (let i = 0; i < 12; i++) await v.mas('atras'); assert.equal((await v.mas('atras')).tope, true);
  const s = P.sello(E, [E.bandeja[0]], { [E.bandeja[1]]: 'no', [E.bandeja[2]]: 'duda' }); assert.equal(s.revisadas, 3); assert.equal(s.usadas, 1); assert.ok(s.desde <= s.hasta);
});
test('la segunda ronda busca con los nombres de la primera', async () => {
  const { E, f } = await investigar({ sinEmpresa: true }), r = f.pedidos.map(x => x.r); assert.deepEqual(E.empresas, ['Minera Quebrada']); assert.ok(r.some(p => /registros/.test(p))); assert.ok(r.findIndex(p => p.endsWith('buscar base')) > r.findIndex(p => /entender/.test(p)));
});
test('sin noticias o sin cupo ninguna pregunta queda esperando, y si no se leyó no se dice «no encontré»', async () => {
  for (const o of [{ vacio: true }, { cae: /clasificar/ }, { cae: /antes|estudio/ }]) { const { E } = await investigar(o); for (const k of P.gruposDe(E)) assert.ok(!['espera', 'va'].includes(E.grupos[k].estado), k); }
  assert.equal((await investigar({ cae: /antes/ })).E.grupos.aviso.estado, 'falla');
});
const revisa = async (elige, veo, publico) => { const { E } = await investigar(), id = r => (E.eventos.find(e => e.hecho && r.test(e.cita)) || E.eventos.find(e => r.test(e.cita))).id; return P.revisar(E, { hilo: elige.map(([r, une]) => ({ id: id(r), une })), veo, publico: publico || 'periodista' }); };
test('el código revisa las fechas, los lados y la causa del hilo de la persona', async () => {
  let o = await revisa([[/25 de noviembre/], [/informe de la DGA/, 'despues']], 'El informe salió 14 meses antes de las descargas'); assert.ok(o.some(x => x.tipo === 'fecha' && /pasó antes/.test(x.t)));
  assert.ok(o.some(x => x.tipo === 'lados' && /parte señalada, y está entre las opciones/.test(x.t) && x.ficha));
  o = await revisa([[/informe de la DGA/], [/25 de noviembre/, 'poreso'], [/deshielo/]], 'El informe salió 14 meses antes de las descargas'); assert.ok(o.some(x => x.tipo === 'logica')); assert.ok(!o.some(x => x.tipo === 'fecha')); assert.ok(!o.some(x => /parte señalada, y/.test(x.t)));
  o = await revisa([[/informe de la DGA/], [/25 de noviembre/]], 'Primero hubo un informe y después las descargas'); assert.equal(o.find(x => x.tipo === 'tiempo').v, 'casi 14 meses');
});
test('el código cuida las palabras, las cifras y a quien escucha', async () => {
  const l = [[/informe de la DGA/], [/25 de noviembre/], [/deshielo/]], v = async (t, p) => (await revisa(l, t, p)).map(x => x.tipo + ':' + x.v);
  assert.ok((await v('La minera es culpable de todo esto en 2026')).includes('palabra:culpable')); assert.ok((await v('Murieron 3500 peces en 2026')).includes('cifra:3500')); assert.ok(!(await v('Pasaron 14 meses hasta noviembre de 2026')).some(x => /^cifra/.test(x)));
  assert.ok((await v('La DGA avisó 14 meses antes', 'familia')).includes('publico:DGA')); assert.ok(!(await v('La DGA avisó 14 meses antes', 'periodista')).includes('publico:DGA'));
  assert.deepEqual((await v('Un informe avisó 14 meses antes, y la empresa responde que fue el deshielo')).filter(x => !/^lados/.test(x)), [], 'un hilo bien contado no recibe reparos');
});
test('los periodos se leen como los diría una persona', () => {
  assert.equal(P.lapso('2025-09-26', '2026-11-25'), 'casi 14 meses'); assert.equal(P.lapso('2015-05-05', '2026-11-25'), 'más de 11 años');
});
test('un puzzle es una manera de investigar: cada tipo tiene sus fuentes, y las dos listas calzan', () => {
  const Z = require(path.join(raiz, 'assets/js/clio-puzzles.js')), comunes = ['antes', 'responde', 'estudio']; assert.deepEqual(Z.LISTA.map(t => t.id).sort(), Object.keys(V.PUZZLES).sort());
  for (const t of Z.LISTA) {
    const g = t.grupos.map(x => x[0]); assert.ok(t.busca.includes('estudio') && g.includes('estudio'), t.id + ': siempre una fuente de estudios'); assert.ok(t.grupos.every(x => x.length === 5 && x.every(Boolean)), t.id);
    for (const b of t.busca.filter(x => !comunes.includes(x))) { assert.ok(V.PUZZLES[t.id][b], t.id + ' ' + b); assert.ok(g.includes(t.va[b]), t.id + ' ' + b); for (const d of V.PUZZLES[t.id][b].sitios) assert.ok(V.OFICIALES[d], d); }
    assert.doesNotMatch(t.nombre + t.frase, /luz|agua|r[ií]o|salud|hospital|pensi/i, 'no es un tema');
  }
  assert.notDeepEqual(V.PUZZLES.dinero.base.sitios, V.PUZZLES.control.base.sitios); assert.deepEqual(Z.sugerir('contaminación de un río').map(t => t.id), ['control', 'dinero', 'ley']); assert.equal(Z.sugerir('una ley de glaciares')[0].id, 'ley');
});
test('la historia de una ley sale del Congreso y del lobby, sin buscador', async () => {
  const { E } = await investigar({}, 'ley'), q = k => E.grupos[k].fichas.map(i => E.eventos.find(e => e.id === i)); assert.ok(q('camino').some(e => /más de 2 años/.test(e.pausa))); assert.ok(q('camino').every(e => e.dice)); assert.match(q('votos')[0].que, /78 a favor, 70 en contra y 1 abstención/); assert.match(q('reuniones')[0].que, /6 días antes de un trámite/);
});
test('una sospecha no se confirma ni se descarta: se dice cómo comprobarla', async () => {
  const { E } = await investigar({ lobby: [{ id: 'q', fecha: '2026-11-30', con: 'Ministra', materia: 'Calidad del aire' }] }), id = E.eventos.find(e => e.reunion).id, o = P.revisar(E, { hilo: [{ id: E.eventos[0].id }, { id, sospecha: 'No me creo que no lo hablaran' }], veo: 'Se juntaron 5 días después', publico: 'periodista' })[0];
  assert.equal(o.tipo, 'sospecha'); assert.equal(o.v, 'No me creo que no lo hablaran'); assert.match(o.t, /antes o después/); assert.match(o.t, /ni que no lo hablaran/);
});
test('la idea no nombra a nadie que la cita no nombre, y las noticias son de Chile', () => {
  assert.ok(V._ajenos('La Superintendencia del Medio Ambiente habría impedido la fiscalización', 'llegó tarde, con lo que se habría impedido deliberadamente la fiscalización')); assert.ok(!V._ajenos('La Superintendencia del Medio Ambiente multó a la minera', 'La SMA multó a la minera'));
  assert.equal(V._fuenteDe('https://elpais.com/economia/2026/a'), null); assert.equal(V._fuenteDe('https://elpais.com/chile/2026/a').clase, 'prensa');
});
test('la portada ya no ofrece temas preparados ni el buscador de leyes, y los colores salen de la paleta', () => {
  const a = leer('assets/js/clio-app.js'), css = leer('assets/css/clio-app.css').split('el periodista y sus fichas')[1]; assert.doesNotMatch(a, /Ver los temas preparados|Buscar solo proyectos de ley|Tú decides qué preguntas seguir/); assert.match(a, /Clío te pasa las piezas\. El rompecabezas lo armas tú/);
  assert.doesNotMatch(css.replace(/--kt: #(fff|15161b)/g, ''), /#[0-9a-f]{3,6}\b/i); for (const k of ['oficial', 'registro', 'estudio', 'prensa', 'version']) assert.match(css, new RegExp('pe-f--' + k + ' '));
});


// Lo que mostró el examen de los cinco puzzles, el mismo día.
test('las reuniones de una ley son de esa ley, y se dice quién votó distinto', async () => {
  const api = async r => /expediente/.test(r) ? { ficha: { materias: ['GLACIARES'] }, hitos: [['2018-07-04', 'Ingreso del proyecto'], ['2019-06-04', 'Discusión general'], ['2023-08-22', 'Informe comisión legislativa']].map(x => ({ fecha: x[0], titulo: x[1], origen: 'BCN', camara: 'Senado' })), votaciones: [] }
    : /votaciones-senado/.test(r) ? { url: 'https://datos.bcn.cl/x', votaciones: [{ fecha: '2019-06-04', camara: 'Senado', tema: 'Glaciares', si: 33, no: 0, abst: 1, pct_favor: 97, nominal: [{ nombre: 'Ana', voto: 'Si' }, { nombre: 'Luis', voto: 'Abstención' }] }] }
    : /lobby/.test(r) ? { temas: { audiencias: [['a', '2023-08-10', 'PROYECTO DE LEY DE PROTECCIÓN DE GLACIARES', 'Consejo Minero'], ['b', '2023-06-30', 'Presentar la campaña y los glaciares del parque', 'QueremosParque'], ['c', '2024-02-09', 'Paseos en barco con destino glaciares', 'Austro']].map(x => ({ id: x[0], fecha: x[1], materia: x[2], representados: x[3], autoridad: 'Ministra' })) } } : { docs: [] };
  const E = await P.investigar({ api, pregunta: 'ley de glaciares', hoy, puzzle: 'ley', ley: { boletin: '11876-12', titulo: 'Sobre protección de glaciares' } }).listo, q = k => E.grupos[k].fichas.map(i => E.eventos.find(e => e.id === i));
  assert.equal(q('reuniones').length, 1); assert.match(q('reuniones')[0].que, /Consejo Minero.*12 días antes de un trámite/); assert.deepEqual(q('votos')[0].distintos, ['Luis (abstención)']); assert.equal(E.grupos.lados.estado, 'nada');
});
test('una reunión anterior al problema no «calla» el problema, y un registro atrasado se avisa', async () => {
  const f = l => investigar({ lobby: l }).then(r => r.E), antes = await f([{ id: 'q', fecha: '2026-11-17', con: 'Subsecretario', materia: 'Plan minero' }]), despues = await f([{ id: 'q', fecha: '2026-11-30', con: 'Ministra', materia: 'Calidad del aire' }]);
  assert.equal(antes.eventos.find(e => e.reunion).silencio, false); assert.equal(antes.lobbyAtrasado, true); assert.equal(despues.eventos.find(e => e.reunion).silencio, true); assert.ok(!despues.lobbyAtrasado);
});
test('dos cifras de fechas lejanas no se contradicen, y el cupo es de la persona cuando tiene cuenta', () => {
  const o = f => V._leerEvaluar({ observaciones: [{ tipo: 'contradiccion', pieza: 'E1', con: 'E2', texto: '¿Cuál de estas dos piezas es la correcta? Dicen cosas distintas sobre lo mismo.' }] }, [{ ...V._eventosDe(H)[0], ini: f }, { ...V._eventosDe(H)[1], ini: '2026-12-29' }], [], 'algo que concluye la persona', T).observaciones.length;
  assert.equal(o('2026-07-01'), 0); assert.equal(o('2026-12-20'), 1);
  for (const r of ['buscar', 'noticias']) assert.match(leer('logodemocracy-api/src/routes/clioRoutes.js'), new RegExp("periodista\\/" + r + "', dbOpcional, optionalAuth, cupoPeriodista"));
});
test('cada tema tiene fuentes que existen, dice qué dato falta y se reconoce por palabras completas', () => {
  const Z = require(path.join(raiz, 'assets/js/clio-temas.js')); assert.equal(Z.LISTA.length, 13);
  for (const t of Z.LISTA) { assert.ok(t.sitios.length && t.saben.length, t.id); t.sitios.forEach(d => assert.ok(V.OFICIALES[d], t.id + ' ' + d)); t.saben.forEach(d => assert.ok(V.ESTUDIOS[d], t.id + ' ' + d)); assert.match(t.falta[1], /^https:\/\//); }
  assert.equal(Z.reconocer('listas de espera en el hospital')[0], 'salud'); assert.equal(Z.reconocer('la contaminación de un río')[0], 'ambiente'); assert.notEqual(Z.reconocer('la delincuencia en mi barrio')[0], 'ambiente'); assert.ok(Z.reconocer('una coima en la municipalidad').includes('corrupcion'));
  assert.match(leer('pages/clio.html'), /clio-temas\.js[^]*clio-entrevista\.js[^]*clio-periodista\.js/);
});
test('más noticias: solo medios de la lista, dentro de las fechas y con su titular intacto', async () => {
  const a = (titulo, url, fecha) => ({ titulo, extracto: '', medio: 'x', url, fecha }), fuente = async () => ({ articulos: [a('Vecinos del río Claro piden agua', 'https://www.biobiochile.cl/a', '2025-05-02'), a('Otra del río Claro', 'https://www.biobiochile.cl/b', '2026-05-02'), a('El río Claro en un blog', 'https://blog.ejemplo.com/b', '2025-05-02'), a('Receta de cocina', 'https://www.biobiochile.cl/c', '2025-05-02')] });
  const b = { pregunta: 'la contaminación de un río', caso: 'Contaminación del río Claro', claves: { lugar: 'río Claro' }, desde: '2025-05-01', hasta: '2025-05-31' }, r = await V.noticias(b, { hoy: '2026-12-29', fuente });
  assert.deepEqual(r.docs.map(d => d.titulo), ['Vecinos del río Claro piden agua']); await assert.rejects(V.noticias({ ...b, desde: '2025-06-01' }, { fuente }), e => e.status === 400);
});
// Pedido de Rodrigo, 29 de diciembre de 2026: fuentes oficiales, investigación y noticias; cada preconfiguración usa al menos una de cada clase, y las oficiales van primero.
test('cada tipo de puzzle, en cada uno de los 13 temas, consulta las tres clases de fuente por separado', async () => {
  const Z = require(path.join(raiz, 'assets/js/clio-puzzles.js')), G = require(path.join(raiz, 'assets/js/clio-temas.js')), M = require(S + 'prensa.js').MEDIOS_CL, k = process.env.TAVILY_API_KEY, f0 = global.fetch; process.env.TAVILY_API_KEY = 'x'; let v = [];
  global.fetch = async (u, o) => { v.push(JSON.parse(o.body).include_domains); return { ok: true, status: 200, json: async () => ({ results: [] }) }; }; const es = (l, t) => l.length > 0 && l.every(d => t.includes(d)), OF = Object.keys(V.OFICIALES), ES = Object.keys(V.ESTUDIOS);
  try {
    for (const t of Z.LISTA.filter(x => !x.pronto)) for (const g of G.LISTA) {
      v = []; for (const tipo of ['prensa', ...t.busca]) await V.buscar({ tipo, puzzle: t.id, temas: [g.id], pregunta: 'la contaminación de un río', caso: 'Río Claro', claves: {} }, { hoy: '2026-12-29' });
      const n = t.id + ' ' + g.id; assert.ok(v.some(l => es(l, OF)), n + ': oficiales sin mezclar'); assert.ok(v.some(l => es(l, M)), n + ': noticias'); assert.ok(v.some(l => es(l, ES)), n + ': investigación'); assert.ok(!v.some(l => l.some(d => OF.includes(d) && !M.includes(d)) && l.some(d => M.includes(d) && !OF.includes(d))), n + ': la prensa no tapa a lo oficial');
      if (t.id === 'control') assert.ok(v.some(l => es(l, g.sitios)), n + ': los organismos son los del tema');
    }
  } finally { global.fetch = f0; if (k === undefined) delete process.env.TAVILY_API_KEY; else process.env.TAVILY_API_KEY = k; }
});
test('si nadie estudió este caso, se busca investigación sobre el problema', async () => {
  const k = process.env.TAVILY_API_KEY, f0 = global.fetch, l0 = enlace.leer; process.env.TAVILY_API_KEY = 'x'; let n = 0; enlace.leer = async () => { throw new Error('cerrada'); };
  const t = 'Metodología: se tomaron muestras para medir la contaminación de un río por la minería, en la cordillera de la zona central, durante los años 2018 y 2019.';
  global.fetch = async () => ({ ok: true, status: 200, json: async () => ({ results: n++ ? [{ title: 'Contaminación de río por metales en la zona central', url: 'https://repositorio.uchile.cl/tesis/1', content: t, published_date: '2020-03-01' }] : [] }) });
  try { const r = await V.buscar({ tipo: 'estudio', puzzle: 'control', temas: ['ambiente'], pregunta: 'la contaminación de un río', caso: 'Crisis del Mapocho', claves: { lugar: 'Mapocho' } }, { hoy: '2026-12-29' }); assert.equal(n, 2); assert.equal(r.docs[0].clase, 'estudio'); } finally { global.fetch = f0; enlace.leer = l0; if (k === undefined) delete process.env.TAVILY_API_KEY; else process.env.TAVILY_API_KEY = k; }
});
test('las fuentes oficiales se muestran primero, y si hay de varias clases se ve al menos una de cada una', () => {
  const D = ['prensa', 'prensa', 'prensa', 'prensa', 'prensa', 'oficial', 'estudio'], E = { puzzle: 'dinero', caso: 'x', empresas: [], claves: {}, comienzo: '', docs: D.map((clase, n) => ({ n, clase, medio: 'm' + n })), eventos: D.map((clase, n) => ({ id: 'E' + n, n, clase, casa: 'decide', tipo: 'hecho', que: ['Ministro anuncia plan', 'Alcalde critica demora', 'Gremio pide plazo', 'Vecinos marchan hoy', 'Diputada exige datos', 'Decreto fija montos', 'Tesis mide efectos'][n], cita: '', ini: '2026-0' + (n + 1) + '-01', peso: 9 - n })) };
  const c = N.alternativas(E, 'decide', {}).ids.map(i => N.categoria(E.eventos.find(e => e.id === i).clase)); assert.equal(c.length, 4); assert.deepEqual(c, ['oficial', 'investigacion', 'noticia', 'noticia']);
});
test('una cifra vencida se descarta, y sin respuesta se avisa', async () => {
  const T1 = require(S + 'datosTema.js'), f0 = global.fetch, da = (fecha, valor) => ({ fecha: fecha + 'T03:00:00.000Z', valor });
  global.fetch = async u => { if (/minvu/.test(u)) throw new Error('caída'); return { ok: true, text: async () => JSON.stringify({ serie: [da('2026-10-01', 9.98), da('2025-10-01', 8.4)] }) }; };
  try {
    const r = await T1.datos({ datos: ['desempleo', 'campamentos', 'toString'] }, { hoy: '2026-12-29' }); assert.match(r.datos[0].que, /9,98 % en octubre de 2026, y de 8,4 % un año antes/); assert.deepEqual(r.fallas, ['campamentos']);
    assert.deepEqual((await T1.datos({ datos: ['desempleo'] }, { hoy: '2027-12-29' })).vencidos, ['desempleo']); assert.equal(T1._comunaDe("x' OR 1=1 --"), '');
  } finally { global.fetch = f0; }
});

// Sigue el dinero. Las respuestas imitan las de Presupuesto Abierto (consultadas el 29 de diciembre de 2026).
const D = require(S + 'dinero.js'), LISTA = [['96800570-7', 'ENEL DISTRIBUCION CHILE S.A.', 9e9], ['76411321-7', 'COMPANIA GENERAL DE ELECTRICIDAD S.A.', 5e10], ['76105050-8', 'SALUD Y VIDA S.A.', 17e10], ['65000000-1', 'FUNDACION DEMOCRACIA EJEMPLO', 4e8]];
test('el nombre de la calle encuentra a la empresa, no a otra parecida, y ninguna persona queda en la copia', () => {
  const n = x => D._buscarNombre(x, LISTA).map(y => y[0]); assert.deepEqual(n('CGE'), ['76411321-7']); assert.deepEqual(n('Enel'), ['96800570-7']); assert.deepEqual(n('Democracia Ejemplo'), ['65000000-1']); assert.deepEqual(n('Salud'), []); assert.deepEqual(n('Vida'), []); assert.deepEqual(n('Anglo American'), []);
  assert.deepEqual(D._resumir([{ beneficiario: '12345678-9', nombre_beneficiario: 'PERSONA', sum: 1 }, { beneficiario: '55555555-5', nombre_beneficiario: 'EXTRANJEROS SIN RUT', sum: 1 }, { beneficiario: '96800570-7', nombre_beneficiario: 'ENEL', sum: 2.4 }]), [['96800570-7', 'ENEL', 2]]);
});
test('la plata del Estado: total, organismos, años y pago mayor; sin ticket no se consulta ChileCompra', async () => {
  const antes = global.fetch, urls = []; delete process.env.MERCADO_PUBLICO_TICKET;
  global.fetch = async u => { u = decodeURIComponent(u); urls.push(u); const j = /"mes"/.test(u) ? [{ mes: 9, sum: 1e11 }, { mes: 10, sum: 7.8e10 }] : /"periodo":2025/.test(u) ? [{ periodo: 2025, sum: 1.6e11 }] : /"periodo":2024/.test(u) ? [{ periodo: 2024, sum: 1.45e11 }] : /"partida"/.test(u) ? [{ nombre_partida: 'MINISTERIO DE EDUCACION', nombre_capitulo: 'JUNTA NACIONAL DE AUXILIO ESCOLAR Y BECAS', partida: '09', capitulo: '09', sum: 1.7e11 }] : [{ devengo: 8445635344, fecha_documento: '2026-10-20', nombre_area: 'JUNAEB', nombre_asignacion: 'ALIMENTACIÓN', orden_de_compra: '85-44-SE25' }]; return { ok: true, text: async () => JSON.stringify(j) }; };
  try {
    const r = await D.dinero({ empresas: ['Salud y Vida', 'Anglo American'] }, { indice: async () => ({ anio: 2026, copiado: '2026-12-29', l: LISTA }) }), h = r.empresas[0];
    assert.equal(h.total, 178e9); assert.equal(h.hasta, 10); assert.deepEqual(h.antes.map(x => x.total), [1.6e11, 1.45e11]); assert.equal(h.mayores[0].compra.codigo, '85-44-SE25'); assert.deepEqual(r.sin, ['Anglo American']); assert.ok(urls.every(u => u.startsWith('https://api.presupuestoabierto.gob.cl/')));
    const api = async (ruta, x) => /dinero/.test(ruta) ? r : /lobby/.test(ruta) ? { reuniones: [] } : /datos/.test(ruta) ? { datos: [] } : x.body.paso === 'entender' ? { ficha: { temas: ['educacion'], empresa: 'Salud y Vida', organismo: 'Junaeb', materias: [], otros: [] } } : x.body.paso === 'clasificar' ? { grupos: Object.fromEntries(x.body.candidatas.map(e => [e.id, 'decide'])) } : { docs: x.body.tipo === 'prensa' ? [{ titulo: 'Junaeb adjudicó la alimentación escolar en una licitación', url: 'https://a.cl/1', medio: 'df.cl', clase: 'prensa', fecha: '2026-12-01', frase: '', confirmada: true, texto: 'x', orden: 0 }] : [] };
    const E = await P.investigar({ api, pregunta: 'la alimentación escolar', caso: { nombre: 'Alimentación escolar', empresas: [] }, hoy, puzzle: 'dinero' }).listo, q = k => E.grupos[k].fichas.concat(E.grupos[k].mas).map(i => E.eventos.find(e => e.id === i));
    assert.ok(q('recibe').some(e => /\$178\.000 millones a favor de Salud y Vida S\.A\. en 2026, hasta octubre/.test(e.que)), q('recibe').map(e => e.que).join(' | ')); assert.ok(q('paso').some(e => /pasó de \$145\.000 millones en 2024 a \$178\.000 millones en 2026, hasta octubre/.test(e.que))); assert.ok(q('decide').some(e => /adjudicó/.test(e.que))); assert.ok(P.gruposDe(E).every(k => E.grupos[k].fichas.length <= 4));
  } finally { global.fetch = antes; }
});
// Las fallas del examen de los dos puzzles, con las frases reales.
test('la fecha es la del hecho: ni la del origen, ni la de lo que se explica, ni el primer año de un estudio', async () => {
  assert.ok(V._origen({ ini: '2019-03-01', cita: 'Este nuevo sancionatorio tiene como origen una actividad de inspección ambiental asociada al proyecto en marzo de 2019' })); assert.ok(!V._origen({ ini: '2024-12-23', cita: 'El 23 de diciembre de 2024 la SMA formuló cuatro cargos' }));
  assert.equal(V._anioDeTexto('Conflictividad y acción colectiva en el valle del Huasco (1990-2019)', '2026-12-29'), '2019'); assert.equal(P.lapso('2019-03-01', '2026-12-25', true), 'cerca de 8 años');
});
test('tres titulares iguales son uno, y otra autoridad no habla por la parte señalada', async () => {
  const t = (x, f) => [x, 't13.cl', f, 'prensa', ''], { E } = await investigar({ docs: { responde: [t('Minera Quebrada admite que no logra contener la descarga: «Es grave»', '2026-12-19'), t('Minera Quebrada admite que no logra contener la descarga y ofrece disculpas', '2026-12-19'), t('Contaminación del río: Codina acude al CDE y SMA cita a ejecutivos de Minera Quebrada', '2026-12-19')] } });
  const r = E.grupos.responde.fichas.map(i => E.eventos.find(e => e.id === i)); assert.equal(r.length, 1); assert.match(r[0].que, /admite/); assert.ok(E.eventos.filter(e => /Codina/.test(e.que)).every(e => e.tipo !== 'version'));
});
test('de una ley solo entran textos que hablen de ella, con su cámara correcta y nombres legibles', async () => {
  const api = async (r, x) => { const b = x && x.body || {}; if (/expediente/.test(r)) return { ficha: { camara_origen: 'Senado', materias: ['GLACIARES'] }, hitos: [['2018-07-04', 'Ingreso del proyecto', 'Ingreso', 'Senado'], ['2023-08-22', 'Informe comisión legislativa', 'Primer trámite constitucional', 'Cámara']].map(y => ({ fecha: y[0], titulo: y[1], etapa: y[2], camara: y[3], origen: 'BCN' })), votaciones: [] };
    if (/votaciones/.test(r)) return { votaciones: [] }; if (/lobby/.test(r)) return { temas: { audiencias: [{ id: 'a', fecha: '2023-08-10', materia: 'PROYECTO DE LEY DE GLACIARES', representados: 'CONSEJO MINERO DE CHILE A.G.', autoridad: 'Marcela Hernando: Ministro: SUBSECRETARÍA DE MINERÍA' }, { id: 'b', fecha: '2023-08-12', materia: 'ley de glaciares', representados: 'https://www.genealog.cl/x', asistentes: 'Ana Paz - Luis Vera', autoridad: 'Pedro Soto: Otro: SENADO' }] } };
    const T = [['Comunidades valoran la suspensión del proyecto de Barrick Gold cerca de los glaciares', 'Comunidades celebran fallo'], ['El gremio minero rechazó el proyecto de ley de glaciares en el Senado', 'La minería y los glaciares de Chile']];
    if (/buscar/.test(r)) return { docs: b.tipo === 'prensa' ? T.map((t, n) => ({ titulo: t[1], frase: t[0], url: 'https://a.cl/' + n, medio: 'a' + n + '.cl', clase: 'prensa', fecha: '2022-05-0' + (n + 1), confirmada: true, texto: 'x', orden: n })) : b.tipo === 'estudio' ? [{ titulo: 'Conflictividad y acción colectiva en el valle del Huasco', nombra: true, url: 'https://s.cl/1', medio: 'SciELO', clase: 'estudio', fecha: '2019-01-01', anio: true, confirmada: true, texto: 'x', orden: 0 }] : [] };
    if (b.paso === 'entender') return { ficha: { temas: ['ambiente'], empresa: 'Barrick Gold', materias: [] } }; if (b.paso === 'clasificar') return { grupos: Object.fromEntries(b.candidatas.map(e => [e.id, 'lados'])) }; throw new Error('en una ley no se buscan empresas: ' + r); };
  const E = await P.investigar({ api, pregunta: 'glaciares', caso: { nombre: 'Barrick', empresas: ['Barrick Gold'] }, hoy, puzzle: 'ley', ley: { boletin: '11876-12', titulo: 'Sobre protección de glaciares.' } }).listo, q = k => E.grupos[k].fichas.map(i => E.eventos.find(e => e.id === i));
  assert.deepEqual(q('lados').map(e => /gremio/.test(e.cita)), [true]); assert.equal(E.grupos.estudio.estado, 'nada'); assert.match(q('camino')[1].que, /\(Senado\)/); assert.equal(E.ultimoPaso, '2023-08-22');
  const n = q('reuniones').map(e => e.que).join(' | '); assert.match(n, /Consejo Minero de Chile A\.G\. se reunió con Marcela Hernando \(ministra o ministro, Subsecretaría de Minería\)/); assert.match(n, /Ana Paz y Luis Vera se reunieron con Pedro Soto \(Senado\)/); assert.doesNotMatch(n, /https?:/i);
});

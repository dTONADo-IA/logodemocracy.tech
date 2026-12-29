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
test('la idea fuerza se queda en la cita si agrega, pierde o invierte algo', () => {
  const l = V._eventosDe([{ id: 'E1', n: 0, cita: 'La formulación de cargos de la SMA por presuntos incumplimientos en el río Claro', quien: 'SMA', ini: '2026-12-17', fin: '2026-12-17' }, { id: 'E2', n: 1, cita: 'La Contraloría solicita a la SMA informar la fecha en que supo de los hechos', quien: 'Contraloría', ini: '2026-12-15', fin: '2026-12-15' }]);
  const i = (a, b) => V._leerIdeas({ ideas: { E1: a, E2: b } }, l, T).ideas; assert.equal(i('La SMA formuló cargos por incumplimientos en el río Claro', 'La SMA pidió a la Contraloría informar la fecha').E1, ''); assert.equal(i('x', 'La SMA pidió a la Contraloría informar la fecha de los hechos').E2, '');
  assert.match(i('La SMA formuló cargos por presuntos incumplimientos en el río Claro', 'La Contraloría pidió a la SMA informar cuándo supo de los hechos').E1, /presuntos/); assert.match(i('x', 'La Contraloría pidió a la SMA informar la fecha en que supo').E2, /^La Contraloría/);
});
test('la revisión de la IA solo apunta a fichas reales, no acusa y no entrega la conclusión de otro', () => {
  const l = V._eventosDe(H), o = (tipo, ficha, texto) => ({ tipo, ficha, texto }), r = V._leerObservar({ observaciones: [o('logica', 'E1', 'Dices que nadie hizo nada, pero esta ficha no habla de lo que pasó después. Revisa ese paso.'), o('falta', 'E3', 'Esta ficha quedó en la mesa y muestra que la autoridad formuló cargos.'), o('falta', 'E1', 'Esta ficha ya está en el hilo y no puede faltar.'), o('logica', 'E9', 'Una observación sobre una ficha que no existe en ninguna parte.'), o('contradiccion', 'E2', 'La minera es culpable y ocultó la contaminación del río a las autoridades.'), o('fuerte', 'E1', 'Partir por el informe ayuda a entender la historia desde el comienzo.')] }, l.slice(0, 2), l.slice(2), 'nadie hizo nada en ese tiempo', T).observaciones;
  assert.deepEqual(r.map(x => x.tipo + x.ficha), ['logicaE1', 'faltaE3']); assert.throws(() => V.paso({ paso: 'observar', pregunta: 'la contaminación de un río', hilo: H.slice(0, 1), veo: 'esto es lo que veo' }), /dos piezas/);
});
test('una autoridad no entrega «versiones» cuando actúa, y una empresa no toma decisiones públicas', () => {
  const l = V._eventosDe(H), r = V._leerTipos({ tipos: { E1: 'aviso', E2: 'accion', E3: 'version' } }, l).tipos; assert.equal(r.E1, 'aviso'); assert.equal(r.E2, 'hecho'); assert.equal(r.E3, 'accion');
});

// La investigación completa, con el servidor simulado.
function falso(o) {
  o = o || {}; const D = { prensa: ['biobiochile.cl', '2026-12-17', 'prensa'], antes: ['interferencia.cl', '2025-11-10', 'prensa'], base: ['SMA', '2026-12-17', 'oficial'], cerca: ['ex-ante.cl', '2026-12-23', 'prensa'], base2: ['Contraloría', '2026-12-09', 'oficial'], responde: ['df.cl', '2026-12-17', 'prensa'], entre: ['cooperativa.cl', '2026-03-10', 'prensa'], estudio: ['Universidad de Chile', '2019-01-01', 'estudio'], pedido: ['latercera.com', '2026-12-20', 'prensa'] }, pedidos = [];
  const F = { 'ex-ante.cl': [['La ministra firmó la resolución sobre el santuario un día después', '2026-11-26', 'ministra', 'ajeno']], 'biobiochile.cl': [['Las descargas al río Claro comenzaron el 25 de noviembre de 2026', '2026-11-25', '', 'inicio'], ['La autoridad paralizó la faena minera por diez días', '2026-12-17', 'Superintendencia', 'accion']], 'df.cl': [['Minera Quebrada atribuye las descargas a un deshielo fuera de lo común', '2026-12-17', 'Minera Quebrada', 'version']], 'cooperativa.cl': o.entre ? [['La Superintendencia ordenó a la minera un plan de control', '2026-03-10', 'Superintendencia', 'accion']] : [], 'Contraloría': [['La Contraloría investiga cómo se fiscalizó la faena minera', '2026-12-09', 'Contraloría', 'accion']], 'interferencia.cl': [['Un informe de la DGA advirtió metales en niveles récord en septiembre', '2025-09-26', 'DGA', 'aviso']], SMA: [['La Superintendencia formuló tres cargos contra la minera por el río', '2026-12-17', 'Superintendencia del Medio Ambiente', 'accion']], 'Universidad de Chile': [['El estudio midió que el estero vecino es ácido por causas naturales', '2019-01-01', '', 'estudio']], 'latercera.com': [['La municipalidad anunció mediciones propias del agua desde enero', '2026-12-20', 'Municipalidad', 'hecho']] };
  const api = async (ruta, x) => {
    const b = x && x.body || {}; pedidos.push(ruta.split('?')[0] + ' ' + (b.tipo || b.paso || '')); if (o.cae && o.cae.test(b.paso || b.tipo || ruta)) throw Object.assign(new Error('sin cupo'), { status: 429 });
    if (/buscar/.test(ruta)) { const d = D[b.tipo]; return { docs: o.vacio ? [] : [{ titulo: d[0] === 'SMA' ? 'SMA formula cargos por las descargas al río Claro' : 'Noticia de ' + d[0] + ' por el río Claro', nombra: d[0] === 'SMA', url: 'https://' + b.tipo + '.cl/a', medio: d[0], fecha: d[1], clase: d[2], porque: 'Porque sí', confirmada: o.dudosa ? b.tipo !== 'antes' : true, abierta: true, texto: 'río Claro', anio: d[2] === 'estudio' }] }; }
    if (/lobby\/empresa/.test(ruta)) return { reuniones: o.lobby || [] }; if (/lobby/.test(ruta)) return { temas: { audiencias: [{ id: 'z', fecha: '2024-08-14', autoridad: 'Luis Vera - Diputado', representados: 'Asociación del Agua', materia: 'Boletín 15000-12' }] } };
    if (/expediente/.test(ruta)) return { hitos: [['2022-04-01', 'Ingreso del proyecto', 'Cámara'], ['2022-06-10', 'Primer informe de comisión', 'BCN'], ['2024-08-20', 'Hace presente la urgencia suma', 'BCN'], ['2025-01-15', 'Oficio de ley', 'BCN']].map(x => ({ fecha: x[0], titulo: x[1], origen: x[2], fuente: { humano: 'https://camara.cl/x' } })), votaciones: [{ fecha: '2024-09-03', camara: 'Cámara', tema: 'General', si: 78, no: 70, abst: 1, pct_favor: 52, resultado: 'Aprobado' }] }; if (/registros/.test(ruta)) return { docs: [], eventos: [] };
    if (b.paso === 'claves') return { claves: { empresa: 'Minera Quebrada', faena: 'Faena Alta', lugar: 'río Claro', organismo: 'Superintendencia del Medio Ambiente', materias: ['cobre'] } };
    if (b.paso === 'leer') return { eventos: b.docs.flatMap((d, n) => (o.mudo === d.medio ? [] : F[d.medio]).map(f => ({ n, cita: f[0], que: f[0] + ', dicho simple', quien: f[2], ini: f[1], fin: f[1], publicada: !!o.dudosa && d.medio === 'interferencia.cl' }))) };
    if (b.paso === 'tipos') return { tipos: Object.fromEntries(b.eventos.map(e => [e.id, Object.values(F).flat().find(f => f[0] === e.cita)[3]])) };
    if (b.paso === 'ideas') return { ideas: Object.fromEntries(b.eventos.map(e => [e.id, o.infiel ? '' : e.cita + ', dicho simple'])) };
    throw new Error('paso que no existe: ' + b.paso);
  };
  return { api, pedidos };
}
const investigar = (o, puzzle) => { const f = falso(o), v = P.investigar({ api: f.api, pregunta: 'la contaminación de un río', caso: { nombre: 'Contaminación del río Claro', empresas: o && o.sinEmpresa ? [] : ['Minera Quebrada'] }, hoy, puzzle, ley: puzzle === 'ley' ? { boletin: '15000-12', titulo: 'Protege los ríos' } : null }); return v.listo.then(E => ({ E, v, f })); };
test('la mesa queda agrupada por preguntas, y la IA no arma ningún hilo', async () => {
  const { E, v, f } = await investigar(), de = k => E.grupos[k].fichas.map(i => E.eventos.find(e => e.id === i));
  assert.deepEqual(P.gruposDe(E), ['paso', 'aviso', 'control', 'responde', 'raro', 'estudio']); assert.equal(de('aviso')[0].ini, '2025-09-26'); assert.ok(de('control').some(e => e.quien === 'Contraloría')); assert.equal(de('responde')[0].tipo, 'version'); assert.equal(de('estudio')[0].clase, 'estudio');
  assert.ok(P.gruposDe(E).every(k => E.grupos[k].estado === 'listo')); assert.ok(!f.pedidos.some(p => /explicar|contraste|observar/.test(p)), 'nada concluye por la persona'); assert.equal(E.turno, undefined);
  const p = await v.pedido('¿Qué hizo la municipalidad?'); assert.equal(p.estado, 'listo'); assert.equal(p.fichas.length, 1);
});
test('la segunda ronda busca con los nombres de la primera', async () => {
  const { E, f } = await investigar({ sinEmpresa: true }); assert.deepEqual(E.empresas, ['Minera Quebrada']); assert.ok(f.pedidos.some(p => /registros/.test(p))); assert.ok(f.pedidos.findIndex(p => p.endsWith('buscar base')) > f.pedidos.findIndex(p => /claves/.test(p)));
});
test('una idea que no pasa la revisión no se muestra, y un texto sin frases deja su titular', async () => {
  const { E } = await investigar({ infiel: true }); assert.ok(E.eventos.length); assert.ok(E.eventos.every(e => !e.que));
  const b = await investigar({ mudo: 'SMA' }), t = b.E.eventos.find(e => e.titular); assert.match(t.cita, /SMA formula cargos/); assert.ok(b.E.grupos.control.fichas.includes(t.id));
});
test('sin noticias o sin cupo ninguna pregunta queda esperando, y si no se leyó no se dice «no encontré»', async () => {
  for (const o of [{ vacio: true }, { cae: /ideas/ }, { cae: /antes|estudio/ }]) { const { E } = await investigar(o); for (const k of P.gruposDe(E)) assert.ok(!['espera', 'va'].includes(E.grupos[k].estado), k); }
  assert.equal((await investigar({ cae: /antes/ })).E.grupos.aviso.estado, 'falla');
});
const revisa = async (elige, veo, publico) => { const { E } = await investigar(), id = r => E.eventos.find(e => r.test(e.cita)).id; return P.revisar(E, { hilo: elige.map(([r, une]) => ({ id: id(r), une })), veo, publico: publico || 'periodista' }); };
test('el código revisa las fechas, los lados y la causa del hilo de la persona', async () => {
  let o = await revisa([[/25 de noviembre/], [/informe de la DGA/, 'despues']], 'El informe salió 14 meses antes de las descargas'); assert.ok(o.some(x => x.tipo === 'fecha' && /pasó antes/.test(x.t)));
  assert.ok(o.some(x => x.tipo === 'lados' && /parte señalada, y está en la mesa/.test(x.t) && x.ficha));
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
  const Z = require(path.join(raiz, 'assets/js/clio-puzzles.js')), comunes = ['antes', 'responde', 'cerca', 'estudio']; assert.deepEqual(Z.LISTA.map(t => t.id).sort(), Object.keys(V.PUZZLES).sort());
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
test('lo que pasó cerca se muestra aunque no hable del tema', async () => {
  const { E } = await investigar(); assert.ok(E.grupos.raro.fichas.map(i => E.eventos.find(e => e.id === i)).some(e => /santuario/.test(e.cita)));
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

// Lo que falló en la primera investigación real (29 de diciembre de 2026). Los hechos vienen de la prensa; las etiquetas malas son las que puso la IA.
test('con las etiquetas equivocadas de la primera investigación real, las fichas quedan en su lugar', async () => {
  const O = 'Superintendencia del Medio Ambiente', D = {
    prensa: [['biobiochile.cl', '2026-12-17', 'prensa', [['Las descargas al estero San Francisco comenzaron el 25 de noviembre', '2026-11-25', '', 'inicio'], ['La SMA formuló tres cargos contra la dueña de Los Bronces por la contingencia', '2026-12-17', 'SMA', 'accion']]], ['interferencia.cl', '2026-12-13', 'prensa', [['La empresa aumentó la descarga del río el 5 de diciembre, según los vecinos', '2026-12-13', 'Anglo American', 'version']]]],
    antes: [['ciperchile.cl', '2026-01-05', 'prensa', [['El informe de la DGA de septiembre detectó niveles altos de manganeso y arsénico', '2025-09-26', 'DGA', 'accion']]]],
    cerca: [], base: [['Ministerio del Medio Ambiente', '2026-12-24', 'oficial', [['El Ministerio del Medio Ambiente se reúne con Naciones Unidas para coordinar asistencia', '2026-12-24', 'Ministerio del Medio Ambiente', 'accion']]], [O, '2026-12-23', 'oficial', [['La SMA extendió la paralización de Los Bronces y ordenó nuevas medidas', '2026-12-23', 'SMA', 'accion']]]],
    base2: [['Contraloría', '2026-12-09', 'oficial', [['La Contraloría investiga cómo se fiscalizó la faena Los Bronces', '2026-12-09', 'Contraloría', 'accion']]]],
    responde: [['df.cl', '2026-12-17', 'prensa', [['Anglo American señaló que informó a tiempo y que responderá los cargos', '2026-12-17', 'Anglo American', 'hecho']]]],
    estudio: [['Universidad de Valparaíso', '2026-03-12', 'estudio', [['Doctora y médica pediatra, docente de la Escuela de Medicina de la Universidad', '2026-03-12', '', 'estudio']]], ['Radio Universidad de Chile', '2026-12-20', 'prensa', [['El Gobierno decretó alerta sanitaria por el agua del río Mapocho', '2026-12-20', 'Gobierno', 'estudio']]]], entre: [] };
  let n = 0; const H3 = require(S + 'hallazgo.js');
  const api = async (r, x) => { const b = x && x.body || {}; if (/lobby/.test(r)) return { reuniones: [{ id: 'q', fecha: '2026-11-30', con: 'Ministra - Medio Ambiente', materia: 'Calidad del aire en la fundición Chagres' }, { id: 'v', fecha: '2026-04-30', con: 'Seremi', materia: 'Otra cosa' }] }; if (/registros/.test(r)) return V.registros(b);
    if (/buscar/.test(r)) return { docs: D[b.tipo].map(d => ({ titulo: 'Texto ' + (++n) + ' ' + d[0], url: 'https://x.cl/' + n, medio: d[0], fecha: d[1], clase: d[2], confirmada: true, abierta: true, texto: 'Los Bronces', porque: 'x', orden: 0 })) };
    if (b.paso === 'claves') return { claves: { empresa: 'Anglo American', faena: 'Los Bronces', lugar: 'río Mapocho', organismo: O, materias: [] } };
    const todos = Object.values(D).flat(); if (b.paso === 'leer') return { eventos: b.docs.flatMap((d, k) => todos.find(t => t[0] === d.medio && t[1] === d.fecha)[3].map(f => ({ n: k, cita: f[0], que: '', quien: f[2], ini: f[1], fin: f[1], ...(f[1] === d.fecha ? { publicada: true } : {}) }))) };
    if (b.paso === 'tipos') return V._leerTipos({ tipos: Object.fromEntries(b.eventos.map(e => [e.id, todos.flatMap(t => t[3]).find(f => f[0] === e.cita)[3]])) }, V._eventosDe(b.eventos), b.empresas);
    if (b.paso === 'ideas') return { ideas: {} }; };
  const E = await P.investigar({ api, pregunta: 'la contaminación de un río', caso: { nombre: 'Crisis ambiental del río Mapocho', empresas: [] }, hoy }).listo, de = k => E.grupos[k].fichas.map(i => E.eventos.find(e => e.id === i)), citas = k => de(k).map(e => e.cita + ' ' + e.que).join(' | ');
  assert.match(citas('paso'), /25 de noviembre/); assert.doesNotMatch(citas('paso'), /informe de la DGA/); assert.match(citas('aviso'), /informe de la DGA/);
  assert.match(citas('control'), /paralización/); assert.match(citas('control'), /7\.361 UTA/); assert.match(citas('control'), /Contraloría/); assert.doesNotMatch(citas('control'), /Naciones Unidas/);
  assert.match(citas('responde'), /informó a tiempo/); assert.doesNotMatch(citas('responde'), /aumentó|pediatra|alerta/); assert.equal(E.grupos.estudio.estado, 'nada');
  // La reunión cuya acta no menciona el problema es justo la que hay que mostrar.
  const m = de('raro').find(e => e.reunion); assert.equal(m.silencio, true); assert.match(m.que, /5 días después de que empezó el problema/);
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
  const o = con => V._leerObservar({ observaciones: [{ tipo: 'contradiccion', ficha: 'E1', con, texto: 'Estas dos piezas dicen cosas distintas sobre lo mismo. Revisa cuál es la correcta.' }] }, [{ ...V._eventosDe(H)[0], ini: '2026-07-01' }, { ...V._eventosDe(H)[1], ini: '2026-12-29' }], [], 'algo', 'tema');
  assert.equal((o('E2').observaciones || o('E2')).length, 0);
  assert.match(leer('logodemocracy-api/src/routes/clioRoutes.js'), /periodista\/buscar', dbOpcional, optionalAuth, cupoPeriodista/);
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
    const api = async (ruta, x) => /dinero/.test(ruta) ? r : /lobby/.test(ruta) ? { reuniones: [] } : x.body.paso === 'leer' ? { eventos: [{ n: 0, cita: 'La Junaeb adjudicó la alimentación escolar en una licitación', que: '', quien: 'Junaeb', ini: '2026-12-01', fin: '2026-12-01' }] } : x.body.paso === 'tipos' ? { tipos: Object.fromEntries(x.body.eventos.map(e => [e.id, 'accion'])) } : x.body.paso === 'claves' ? { claves: { empresa: 'Salud y Vida', organismo: 'Junaeb' } } : x.body.paso === 'ideas' ? { ideas: {} } : { docs: x.body.tipo === 'prensa' ? [{ titulo: 'Junaeb y la alimentación escolar', url: 'https://a.cl/1', medio: 'a.cl', clase: 'prensa', fecha: '2026-12-01', confirmada: true, texto: 'alimentación', orden: 0 }] : [] };
    const E = await P.investigar({ api, pregunta: 'la alimentación escolar', caso: { nombre: 'Alimentación escolar', empresas: [] }, hoy, puzzle: 'dinero' }).listo, q = k => E.grupos[k].fichas.map(i => E.eventos.find(e => e.id === i));
    assert.ok(q('recibe').some(e => /\$178\.000 millones a favor de Salud y Vida S\.A\. en 2026, hasta octubre/.test(e.que)), q('recibe').map(e => e.que).join(' | ')); assert.ok(q('paso').some(e => /pasó de \$145\.000 millones en 2024 a \$178\.000 millones en 2026, hasta octubre/.test(e.que))); assert.ok(q('decide').some(e => /adjudicó/.test(e.cita))); assert.equal(E.sitios['Presupuesto Abierto'], 3);
  } finally { global.fetch = antes; }
});
// Las fallas del examen de los dos puzzles, con las frases reales.
test('la fecha es la del hecho: ni la del origen, ni la de lo que se explica, ni el primer año de un estudio', async () => {
  assert.ok(V._origen({ ini: '2019-03-01', cita: 'Este nuevo sancionatorio tiene como origen una actividad de inspección ambiental asociada al proyecto en marzo de 2019' })); assert.ok(!V._origen({ ini: '2024-12-23', cita: 'El 23 de diciembre de 2024 la SMA formuló cuatro cargos' }));
  assert.equal(V._anioDeTexto('Conflictividad y acción colectiva en el valle del Huasco (1990-2019)', '2026-12-29'), '2019'); assert.equal(P.lapso('2019-03-01', '2026-12-25', true), 'cerca de 8 años');
});
test('los cargos nuevos entran aunque la pregunta esté llena, tres titulares iguales son uno, y la autoridad nombrada tiene su respuesta', async () => {
  const N = [['biobiochile.cl', '2026-12-16', [['Las descargas comenzaron el 25 de noviembre', '2026-11-25', '', 'inicio']]]], B = [1, 2, 3, 4, 5, 6].map(k => ['SMA' + k, '2026-0' + k + '-10', [['La Superintendencia ordenó una inspección número ' + k + ' en la planta ' + 'abcdef'[k - 1].repeat(6), '2026-0' + k + '-10', 'SMA', 'accion']]]).concat([['SMA', '2026-12-17', [['La SMA formuló tres cargos a Anglo American por las descargas', '2026-12-17', 'SMA', 'accion']]]]);
  const R0 = ['Anglo American admite que no logra contener la descarga: «Es grave»', 'Anglo American reconoce que no ha logrado contener el derrame y ofrece disculpas', 'Contaminación del río: Codina acude al CDE y SMA cita a ejecutivos de Anglo American'], C = ['Ministra Toledo defiende reunión con Anglo American y afirma que no abordó derrame'];
  const doc = (m, f, t) => ({ titulo: t || 'Texto de ' + m, nombra: !!t, url: 'https://x.cl/' + (t || m + f), medio: m, fecha: f, clase: /SMA/.test(m) ? 'oficial' : 'prensa', confirmada: true, abierta: true, texto: 'x', orden: 0 }), todos = N.concat(B);
  const api = async (r, x) => { const b = x && x.body || {}; if (/lobby/.test(r)) return { reuniones: [] }; if (/registros/.test(r)) return { sanciones: [] };
    if (/buscar/.test(r)) return { docs: b.tipo === 'prensa' ? N.map(y => doc(y[0], y[1])) : b.tipo === 'base' ? B.slice(0, 4).map(y => doc(y[0], y[1])) : b.tipo === 'base2' ? B.slice(4).map(y => doc(y[0], y[1])) : b.tipo === 'responde' ? R0.map(t => doc('t13.cl', '2026-12-19', t)) : b.tipo === 'cerca' ? C.map(t => doc('cnnchile.com', '2026-12-22', t)) : [] };
    if (b.paso === 'claves') return { claves: { empresa: 'Anglo American' } }; if (b.paso === 'ideas') return { ideas: {} };
    if (b.paso === 'leer') return { eventos: b.docs.flatMap((d, n) => ((todos.find(y => y[0] === d.medio && y[1] === d.fecha) || [0, 0, []])[2]).map(f => ({ n, cita: f[0], que: '', quien: f[2], ini: f[1], fin: f[1] }))) };
    return { tipos: Object.fromEntries(b.eventos.map(e => [e.id, todos.flatMap(y => y[2]).find(f => f[0] === e.cita)[3]])) }; };
  const E = await P.investigar({ api, pregunta: 'la contaminación de un río', caso: { nombre: 'Crisis del río', empresas: ['Anglo American'] }, hoy, puzzle: 'control' }).listo, q = k => E.grupos[k].fichas.map(i => E.eventos.find(e => e.id === i));
  assert.ok(q('control').some(e => /tres cargos/.test(e.cita))); assert.equal(q('responde').length, 1); assert.ok(!q('responde').some(e => /Codina/.test(e.cita))); assert.ok(q('raro').some(e => e.respuesta && /Ministra Toledo/.test(e.cita)));
});
test('de una ley solo entran textos que hablen de ella, con su cámara correcta y nombres legibles', async () => {
  const api = async (r, x) => { const b = x && x.body || {}; if (/expediente/.test(r)) return { ficha: { camara_origen: 'Senado', materias: ['GLACIARES'] }, hitos: [['2018-07-04', 'Ingreso del proyecto', 'Ingreso', 'Senado'], ['2023-08-22', 'Informe comisión legislativa', 'Primer trámite constitucional', 'Cámara']].map(y => ({ fecha: y[0], titulo: y[1], etapa: y[2], camara: y[3], origen: 'BCN' })), votaciones: [] };
    if (/votaciones/.test(r)) return { votaciones: [] }; if (/lobby/.test(r)) return { temas: { audiencias: [{ id: 'a', fecha: '2023-08-10', materia: 'PROYECTO DE LEY DE GLACIARES', representados: 'CONSEJO MINERO DE CHILE A.G.', autoridad: 'Marcela Hernando: Ministro: SUBSECRETARÍA DE MINERÍA' }, { id: 'b', fecha: '2023-08-12', materia: 'ley de glaciares', representados: 'https://www.genealog.cl/x', asistentes: 'Ana Paz - Luis Vera', autoridad: 'Pedro Soto: Otro: SENADO' }] } };
    const T = [['Comunidades valoran la suspensión del proyecto de Barrick Gold cerca de los glaciares', 'Comunidades celebran fallo'], ['El gremio minero rechazó el proyecto de ley de glaciares en el Senado', 'Minería y glaciares']];
    if (/buscar/.test(r)) return { docs: b.tipo === 'prensa' ? T.map((t, n) => ({ titulo: t[1], url: 'https://a.cl/' + n, medio: 'a' + n + '.cl', clase: 'prensa', fecha: '2022-05-0' + (n + 1), confirmada: true, texto: 'x', orden: n })) : b.tipo === 'estudio' ? [{ titulo: 'Conflictividad y acción colectiva en el valle del Huasco', nombra: true, url: 'https://s.cl/1', medio: 'SciELO', clase: 'estudio', fecha: '2019-01-01', anio: true, confirmada: true, texto: 'x', orden: 0 }] : [] };
    if (b.paso === 'leer') return { eventos: b.docs.flatMap((d, n) => T.filter(t => t[1] === d.titulo).map(t => ({ n, cita: t[0], que: '', quien: '', ini: d.fecha, fin: d.fecha }))) }; if (b.paso === 'tipos') return { tipos: Object.fromEntries(b.eventos.map(e => [e.id, 'hecho'])) }; if (b.paso === 'ideas') return { ideas: {} }; throw new Error('en una ley no se buscan empresas: ' + b.paso); };
  const E = await P.investigar({ api, pregunta: 'glaciares', caso: { nombre: 'Barrick', empresas: ['Barrick Gold'] }, hoy, puzzle: 'ley', ley: { boletin: '11876-12', titulo: 'Sobre protección de glaciares.' } }).listo, q = k => E.grupos[k].fichas.map(i => E.eventos.find(e => e.id === i));
  assert.deepEqual(q('lados').map(e => /gremio/.test(e.cita)), [true]); assert.equal(E.grupos.estudio.estado, 'nada'); assert.match(q('camino')[1].que, /\(Senado\)/); assert.equal(E.ultimoPaso, '2023-08-22');
  const n = q('reuniones').map(e => e.que).join(' | '); assert.match(n, /Consejo Minero de Chile A\.G\. se reunió con Marcela Hernando \(ministra o ministro, Subsecretaría de Minería\)/); assert.match(n, /Ana Paz y Luis Vera se reunieron con Pedro Soto \(Senado\)/); assert.doesNotMatch(n, /https?:/i);
});

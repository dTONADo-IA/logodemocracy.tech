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
test('una versión no se comprueba con la misma fuente ni con cifras o culpas agregadas', () => {
  const l = V._eventosDe(H), v = l[1], o = l.filter(e => e.id !== 'E2'), c = (texto, base) => V._leerContraste({ comprueba: { respuesta: 'parte', texto, base }, contrario: 'E3' }, v, o, T);
  assert.equal(c('El informe mostró metales en niveles récord en el río Claro', ['E1']).comprueba.respuesta, 'parte');
  assert.equal(c('El informe mostró metales en niveles récord en el río Claro', ['E2']).comprueba.respuesta, 'no', 'no vale citarse a sí misma');
  assert.equal(c('El informe mostró 87 veces más metales en el río Claro', ['E1']).comprueba.respuesta, 'no', 'cifra que no está');
  assert.equal(c('El informe prueba que la minera es culpable y ocultó el daño', ['E1']).comprueba.respuesta, 'no', 'acusa');
  assert.equal(c('x', []).contrario, 'E3');
});
test('las explicaciones compiten, tienen respaldo y no acusan', () => {
  const l = V._eventosDe(H), bien = [{ nombre: 'La naturaleza', texto: 'Un deshielo fuera de lo común pudo arrastrar más agua de lo que se esperaba en la cordillera.', base: ['E2'] }, { nombre: 'El control del Estado', texto: 'Las autoridades tenían un informe con metales en niveles récord y pudieron revisar antes la faena.', base: ['E1'] }];
  const r = V._leerExplicar({ tension: '', explicaciones: bien.concat([{ nombre: 'La empresa', texto: 'La minera es culpable y ocultó la contaminación del río a las autoridades del país.', base: ['E3'] }, { nombre: 'Sin apoyo', texto: 'Una explicación cualquiera que no se apoya en ningún hecho de la lista entregada.', base: ['E9'] }]), falta: 'Cuándo recibió el informe la Superintendencia.' }, l, T);
  assert.deepEqual(r.explicaciones.map(x => x.nombre), ['La naturaleza', 'El control del Estado']); assert.equal(V._leerExplicar({ explicaciones: bien.slice(0, 1) }, l, T), null, 'una sola no compite');
});
test('una autoridad no entrega «versiones» cuando actúa, y una empresa no toma decisiones públicas', () => {
  const l = V._eventosDe(H), r = V._leerTipos({ tipos: { E1: 'aviso', E2: 'accion', E3: 'version' } }, l).tipos; assert.equal(r.E1, 'aviso'); assert.equal(r.E2, 'hecho'); assert.equal(r.E3, 'accion');
});

// La investigación completa, con el servidor simulado.
function falso(o) {
  o = o || {}; const D = { prensa: ['biobiochile.cl', '2026-12-17', 'prensa'], antes: ['interferencia.cl', '2025-11-10', 'prensa'], control: ['SMA', '2026-12-17', 'oficial'], vigila: ['Contraloría', '2026-12-09', 'oficial'], responde: ['df.cl', '2026-12-17', 'prensa'], entre: ['cooperativa.cl', '2026-03-10', 'prensa'], estudio: ['Universidad de Chile', '2019-01-01', 'estudio'], pedido: ['latercera.com', '2026-12-20', 'prensa'] }, pedidos = [];
  const F = { 'biobiochile.cl': [['Las descargas al río Claro comenzaron el 25 de noviembre de 2026', '2026-11-25', '', 'inicio'], ['La autoridad paralizó la faena minera por diez días', '2026-12-17', 'Superintendencia', 'accion']], 'df.cl': [['Minera Quebrada atribuye las descargas a un deshielo fuera de lo común', '2026-12-17', 'Minera Quebrada', 'version']], 'cooperativa.cl': o.entre ? [['La Superintendencia ordenó a la minera un plan de control', '2026-03-10', 'Superintendencia', 'accion']] : [], 'Contraloría': [['La Contraloría investiga cómo se fiscalizó la faena minera', '2026-12-09', 'Contraloría', 'accion']], 'interferencia.cl': [['Un informe de la DGA advirtió metales en niveles récord en septiembre', '2025-09-26', 'DGA', 'aviso']], SMA: [['La Superintendencia formuló tres cargos contra la minera por el río', '2026-12-17', 'Superintendencia del Medio Ambiente', 'accion']], 'Universidad de Chile': [['El estudio midió que el estero vecino es ácido por causas naturales', '2019-01-01', '', 'estudio']], 'latercera.com': [['La municipalidad anunció mediciones propias del agua desde enero', '2026-12-20', 'Municipalidad', 'hecho']] };
  const api = async (ruta, x) => {
    const b = x && x.body || {}; pedidos.push(ruta.split('?')[0] + ' ' + (b.tipo || b.paso || '')); if (o.cae && o.cae.test(b.paso || b.tipo || ruta)) throw Object.assign(new Error('sin cupo'), { status: 429 });
    if (/buscar/.test(ruta)) { const d = D[b.tipo]; return { docs: o.vacio ? [] : [{ titulo: 'Noticia de ' + d[0] + ' por el río Claro', url: 'https://' + b.tipo + '.cl/a', medio: d[0], fecha: d[1], clase: d[2], porque: 'Porque sí', confirmada: o.dudosa ? b.tipo !== 'antes' : true, abierta: true, texto: 'río Claro', anio: d[2] === 'estudio' }] }; }
    if (/lobby/.test(ruta)) return { items: [], total: 0 }; if (/registros/.test(ruta)) return { docs: [], eventos: [] };
    if (b.paso === 'claves') return { claves: { empresa: 'Minera Quebrada', faena: 'Faena Alta', lugar: 'río Claro', organismo: 'Superintendencia del Medio Ambiente', materias: ['cobre'] } };
    if (b.paso === 'leer') return { eventos: b.docs.flatMap((d, n) => F[d.medio].map(f => ({ n, cita: f[0], que: f[0] + ', dicho simple', quien: f[2], ini: f[1], fin: f[1], publicada: !!o.dudosa && d.medio === 'interferencia.cl' }))) };
    if (b.paso === 'tipos') return { tipos: Object.fromEntries(b.eventos.map(e => [e.id, Object.values(F).flat().find(f => f[0] === e.cita)[3]])) };
    if (b.paso === 'revisar') return { bien: o.infiel ? [] : b.eventos.map(e => e.id) };
    if (b.paso === 'contraste') return { comprueba: { respuesta: 'parte', texto: 'El informe muestra metales', base: [b.eventos.find(e => e.tipo === 'aviso').id] }, contrario: '' };
    return { tension: '', explicaciones: [{ nombre: 'A', texto: 'a', base: [b.eventos[0].id] }, { nombre: 'B', texto: 'b', base: [b.eventos[b.eventos.length - 1].id] }], falta: '' };
  };
  return { api, pedidos };
}
const investigar = o => { const f = falso(o), v = P.investigar({ api: f.api, pregunta: 'la contaminación de un río', caso: { nombre: 'Contaminación del río Claro', empresas: o && o.sinEmpresa ? [] : ['Minera Quebrada'] }, hoy }); return v.listo.then(E => ({ E, v, f })); };
test('el recorrido junta el aviso con lo que vino después y prepara los botones solo', async () => {
  const { E, v } = await investigar(), de = k => E.grupos[k].fichas.map(i => E.eventos.find(e => e.id === i));
  assert.equal(de('aviso')[0].ini, '2025-09-26'); assert.ok(de('control').some(e => e.clase === 'oficial')); assert.ok(de('control').some(e => e.quien === 'Contraloría'), 'también quién vigila al que vigila'); assert.ok(de('version').some(e => e.clase === 'estudio'), 'siempre se busca un estudio');
  assert.equal(E.turno.tipo, 'tiempo'); assert.equal(E.turno.lapso, 'casi 14 meses'); assert.equal(E.expl.explicaciones.length, 2); assert.ok(Object.values(E.botones).some(b => b.estado === 'listo'));
  assert.ok(P.mapa(E).some(r => r.tipo === 'antes')); const p = await v.pedido('¿Qué hizo la municipalidad?'); assert.equal(p.estado, 'listo'); assert.equal(p.fichas.length, 1);
});
test('con una fecha sin confirmar no se dice que el aviso vino antes', async () => {
  const { E } = await investigar({ dudosa: true }); if (E.turno) assert.notEqual(E.turno.tipo, 'tiempo');
});
test('la frase simple que no pasa la segunda lectura no se muestra: queda la cita', async () => {
  const { E } = await investigar({ infiel: true }); assert.ok(E.grupos.aviso.fichas.length); assert.ok(E.grupos.aviso.fichas.every(i => !E.eventos.find(e => e.id === i).que));
});
test('sin noticias o sin cupo ningún grupo queda esperando', async () => {
  for (const o of [{ vacio: true }, { cae: /explicar|contraste/ }, { cae: /antes|estudio/ }]) { const { E } = await investigar(o); for (const k of P.GRUPOS) assert.notEqual(E.grupos[k].estado, 'espera', k); }
});
test('si no se pudo leer, no se dice «no encontré»', async () => {
  const { E } = await investigar({ cae: /antes/ }); assert.equal(E.grupos.aviso.estado, 'falla');
});
test('la segunda ronda busca con los nombres de la primera, y el cierre no depende de la IA', async () => {
  const { E, f } = await investigar({ cae: /explicar/, sinEmpresa: true }); assert.deepEqual(E.empresas, ['Minera Quebrada']); assert.ok(f.pedidos.some(p => /registros/.test(p)), 'con el nombre se consultan los registros');
  const i = t => f.pedidos.findIndex(p => p.endsWith('buscar ' + t)); assert.ok(i('control') > f.pedidos.findIndex(p => /claves/.test(p))); assert.ok(i('responde') > 0);
  assert.equal(E.grupos.explica.estado, 'falla'); assert.equal(E.cierre.org, 'Superintendencia del Medio Ambiente'); assert.equal(E.cierre.lapso, 'casi 14 meses'); assert.deepEqual(E.cierre.medio, []);
  const y = (await investigar({ entre: true })).E; assert.match(y.eventos.find(e => e.id === y.cierre.medio[0]).cita, /plan de control/);
});
test('lo que dudaba la fuente no se vuelve un hecho, y no se invierte quién le pide a quién', () => {
  const c = V._cambia; assert.ok(c('La SMA presentó cargos por incumplimientos ambientales', 'La formulación de cargos por presuntos incumplimientos ambientales')); assert.ok(!c('La SMA presentó cargos por presuntos incumplimientos', 'La formulación de cargos por presuntos incumplimientos ambientales'));
  assert.ok(c('El Presidente pidió revocar el permiso de la faena', 'La Cámara aprobó solicitar al Presidente que revoque el permiso de la faena')); assert.ok(c('La fundación denunció a la SMA en 2024', 'La fundación presentó una denuncia ante la SMA en 2024')); assert.ok(!c('La SMA formuló tres cargos contra la minera', 'La SMA formuló tres cargos contra la empresa minera'));
});
test('solo es versión lo que dice la propia parte, y solo es estudio lo que midió algo', () => {
  const l = V._eventosDe([{ id: 'E1', n: 0, cita: 'Según vecinos, la empresa aumentó la descarga al río el 5 de diciembre', quien: 'vecinos', tipo: 'hecho', ini: '2026-12-13', fin: '2026-12-13', clase: 'prensa' }, { id: 'E2', n: 1, cita: 'Minera Quebrada señaló que el deshielo superó lo previsto en sus planes', quien: 'Minera Quebrada', tipo: 'hecho', ini: '2026-12-17', fin: '2026-12-17', clase: 'prensa' }, { id: 'E3', n: 2, cita: 'Doctora Ana Pérez, médica pediatra y docente de la Escuela de Medicina de la Universidad', quien: '', tipo: 'hecho', ini: '2026-03-12', fin: '2026-03-12', clase: 'estudio' }, { id: 'E4', n: 3, cita: 'El Gobierno decretó alerta sanitaria por el agua del río Claro en seis comunas', quien: 'Gobierno', tipo: 'hecho', ini: '2026-12-20', fin: '2026-12-20', clase: 'prensa' }]);
  assert.deepEqual(V._leerTipos({ tipos: { E1: 'version', E2: 'version', E3: 'estudio', E4: 'estudio' } }, l, ['Minera Quebrada']).tipos, { E1: 'hecho', E2: 'version', E3: 'ajeno', E4: 'hecho' });
  assert.ok(!V._esEstudio('https://radio.uchile.cl/2026/12/a', 'Un estudio publicado mostró metales')); assert.ok(V._esEstudio('https://repositorio.uchile.cl/a', 'x')); assert.ok(!V._esEstudio('https://www.uv.cl/noticia', 'La académica calificó la situación de grave'));
});
test('el nombre del caso dice qué pasó y dónde, no quién acusa', () => {
  const H2 = require(S + 'hallazgo.js'), t = [{ id: 'N1', ref: 0, titulo: 'Fundación denuncia ecocidio por contaminación en río Claro', medio: 'a.cl' }], r = H2._leerCasos({ casos: [{ nombre: 'Fundación denuncia ecocidio en río Claro', problema: 'Contaminación', lugar: 'río Claro', titulares: ['N1'], empresas: [] }] }, t, 'la contaminación de un río');
  assert.equal(r.casos[0].nombre, 'Contaminación en río Claro');
});
test('los nombres del periodo se leen como los diría una persona', () => {
  assert.equal(P.lapso('2025-09-26', '2026-11-25'), 'casi 14 meses'); assert.equal(P.lapso('2015-05-05', '2026-11-25'), 'más de 11 años');
});
test('la portada ya no ofrece temas preparados ni el buscador de leyes, y los colores salen de la paleta', () => {
  const a = leer('assets/js/clio-app.js'), css = leer('assets/css/clio-app.css').split('el periodista y sus fichas')[1]; assert.doesNotMatch(a, /Ver los temas preparados|Buscar solo proyectos de ley|Tú decides qué preguntas seguir/); assert.match(a, /Clío investiga contigo lo que te afecta/);
  assert.doesNotMatch(css.replace(/--kt: #(fff|15161b)/g, ''), /#[0-9a-f]{3,6}\b/i); for (const k of ['oficial', 'registro', 'estudio', 'prensa', 'version']) assert.match(css, new RegExp('pe-f--' + k + ' '));
});

// Lo que falló en la primera investigación real (29 de diciembre de 2026). Los hechos vienen de la prensa; las etiquetas malas son las que puso la IA.
test('con las etiquetas equivocadas de la primera investigación real, las fichas quedan en su lugar', async () => {
  const O = 'Superintendencia del Medio Ambiente', D = {
    prensa: [['biobiochile.cl', '2026-12-17', 'prensa', [['Las descargas al estero San Francisco comenzaron el 25 de noviembre', '2026-11-25', '', 'inicio'], ['La SMA formuló tres cargos contra la dueña de Los Bronces por la contingencia', '2026-12-17', 'SMA', 'accion']]], ['interferencia.cl', '2026-12-13', 'prensa', [['La empresa aumentó la descarga del río el 5 de diciembre, según los vecinos', '2026-12-13', 'Anglo American', 'version']]]],
    antes: [['ciperchile.cl', '2026-01-05', 'prensa', [['El informe de la DGA de septiembre detectó niveles altos de manganeso y arsénico', '2025-09-26', 'DGA', 'accion']]]],
    control: [['Ministerio del Medio Ambiente', '2026-12-24', 'oficial', [['El Ministerio del Medio Ambiente se reúne con Naciones Unidas para coordinar asistencia', '2026-12-24', 'Ministerio del Medio Ambiente', 'accion']]], [O, '2026-12-23', 'oficial', [['La SMA extendió la paralización de Los Bronces y ordenó nuevas medidas', '2026-12-23', 'SMA', 'accion']]]],
    vigila: [['Contraloría', '2026-12-09', 'oficial', [['La Contraloría investiga cómo se fiscalizó la faena Los Bronces', '2026-12-09', 'Contraloría', 'accion']]]],
    responde: [['df.cl', '2026-12-17', 'prensa', [['Anglo American señaló que informó a tiempo y que responderá los cargos', '2026-12-17', 'Anglo American', 'hecho']]]],
    estudio: [['Universidad de Valparaíso', '2026-03-12', 'estudio', [['Doctora y médica pediatra, docente de la Escuela de Medicina de la Universidad', '2026-03-12', '', 'estudio']]], ['Radio Universidad de Chile', '2026-12-20', 'prensa', [['El Gobierno decretó alerta sanitaria por el agua del río Mapocho', '2026-12-20', 'Gobierno', 'estudio']]]], entre: [] };
  let n = 0; const H3 = require(S + 'hallazgo.js');
  const api = async (r, x) => { const b = x && x.body || {}; if (/lobby/.test(r)) return { reuniones: [] }; if (/registros/.test(r)) return V.registros(b);
    if (/buscar/.test(r)) return { docs: D[b.tipo].map(d => ({ titulo: 'Texto ' + (++n) + ' ' + d[0], url: 'https://x.cl/' + n, medio: d[0], fecha: d[1], clase: d[2], confirmada: true, abierta: true, texto: 'Los Bronces', porque: 'x', orden: 0 })) };
    if (b.paso === 'claves') return { claves: { empresa: 'Anglo American', faena: 'Los Bronces', lugar: 'río Mapocho', organismo: O, materias: [] } };
    const todos = Object.values(D).flat(); if (b.paso === 'leer') return { eventos: b.docs.flatMap((d, k) => todos.find(t => t[0] === d.medio && t[1] === d.fecha)[3].map(f => ({ n: k, cita: f[0], que: '', quien: f[2], ini: f[1], fin: f[1], ...(f[1] === d.fecha ? { publicada: true } : {}) }))) };
    if (b.paso === 'tipos') return V._leerTipos({ tipos: Object.fromEntries(b.eventos.map(e => [e.id, todos.flatMap(t => t[3]).find(f => f[0] === e.cita)[3]])) }, V._eventosDe(b.eventos), b.empresas);
    if (b.paso === 'contraste') return { comprueba: { respuesta: 'no', texto: '', base: [] }, contrario: '' }; if (b.paso === 'revisar') return { bien: [] }; return { explicaciones: [], tension: '', falta: '' }; };
  const E = await P.investigar({ api, pregunta: 'la contaminación de un río', caso: { nombre: 'Crisis ambiental del río Mapocho', empresas: [] }, hoy }).listo, de = k => E.grupos[k].fichas.map(i => E.eventos.find(e => e.id === i)), citas = k => de(k).map(e => e.cita + ' ' + e.que).join(' | ');
  assert.match(citas('ahora'), /25 de noviembre/); assert.doesNotMatch(citas('ahora'), /informe de la DGA/); assert.match(citas('aviso'), /informe de la DGA/);
  assert.match(citas('control'), /paralización/); assert.match(citas('control'), /7\.361 UTA/); assert.match(citas('control'), /Contraloría/); assert.doesNotMatch(citas('control'), /Naciones Unidas/);
  assert.match(citas('version'), /informó a tiempo/); assert.doesNotMatch(citas('version'), /aumentó|pediatra|alerta/); assert.equal(E.sinEstudio, true);
  assert.equal(E.cierre.lapso, 'casi 14 meses'); assert.equal(E.cierre.org, O);
});

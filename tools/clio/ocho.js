/* =========================================================
   Clío · El examen del 8
   Primero las fuentes, en vivo y sin IA. Después seis investigaciones que siempre son las mismas (casos-fijos.json), dos vueltas completas cada una:
   así la nota mide a Clío y no a la suerte del buscador ni al humor de la IA ese día. Un juez marca cada frase, una por una.
     node tools/clio/ocho.js <sitio> <archivo con la sesión> <archivo de avance> [cuál] [archivo de salida]
     cuál: todos, fuentes, puzzle (las uniones entre piezas), nuevas (cuatro personas que buscan en vivo), o uno: r1 r2 r3 f1 f2 f3
   Después de la primera ronda investigan cuatro personas nuevas, de principio a fin y con el buscador de verdad (punta-a-punta.js).
   La nota de un caso es el promedio de sus vueltas. Pasa con 8 o más en los seis, ninguna vuelta bajo 7 y ningún dato inventado.
   Guarda el avance: si se corta, el mismo comando sigue donde quedó.
   ========================================================= */
'use strict';
const fs = require('fs'), path = require('path'), raiz = path.join(__dirname, '../..');
const { cifrasAjenas, nombresAjenos, MARCA, nota, deRegla } = require('./reglas'), Cuidado = require(path.join(raiz, 'logodemocracy-api/src/services/clio/cuidado')), SV = require(path.join(raiz, 'logodemocracy-api/src/services/clio/periodista'));
const CASOS = JSON.parse(fs.readFileSync(path.join(__dirname, 'casos-fijos.json'), 'utf8')), IDS = ['r1', 'f3', 'r2', 'f2', 'r3', 'f1'], EXAGERAN = ['r3', 'f1', 'f3'], VUELTAS = 2;
const NOMBRE = { r1: 'Carmen · río Mapocho (rápida)', r2: 'Pedro · Cenabast (rápida)', r3: 'Ximena · cuenta de la luz (rápida)', f1: 'Rosa · listas de espera (a fondo)', f2: 'Diego · campamentos (a fondo)', f3: 'Marcela · río Mapocho (a fondo)' };
const [, , SITIO, SESION, AVANCE, CUAL = 'todos', SALIDA] = process.argv, RAPIDO = !!process.env.CLIO_SITIO;
const dormir = ms => new Promise(r => setTimeout(r, RAPIDO ? Math.min(ms, 10) : ms)), hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Santiago' }), di = (t = '') => console.log(t), corta = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; };
let token = '', cuota = ''; const ias = { propia: 0, comun: 0 };
class SinCuota extends Error {}
async function pedir(ruta, op) {
  const o = op || {}, r = await fetch(SITIO + '/api/clio' + ruta, { method: o.method || (o.body ? 'POST' : 'GET'), headers: { Authorization: 'Bearer ' + token, Accept: 'application/json', ...(o.body ? { 'Content-Type': 'application/json' } : {}) }, body: o.body ? JSON.stringify(o.body) : undefined, signal: AbortSignal.timeout(70000) }).catch(() => { throw Object.assign(new Error('sin respuesta del sitio'), { status: 504, data: {} }); });
  const ia = r.headers.get('x-ld-ia') || ''; if (ia) ias[/^propia/.test(ia) ? 'propia' : 'comun']++; if (r.status === 204) return null; let j = {}; try { j = await r.json(); } catch (e) { /* página de error */ }
  if (!r.ok) throw Object.assign(new Error((j.error || 'error') + ' (' + r.status + ')'), { status: r.status, data: j }); return j;
}
// La IA gratuita tiene un tope por minuto: se espera lo que pide. Si lo que se acabó es la cuota del día, se guarda y se sigue mañana.
async function conIA(ruta, body) {
  for (let i = 0; ; i++) try { const j = await pedir(ruta, { method: 'POST', body }); process.stdout.write('.'); return j; } catch (e) {
    const d = e.data || {}; if (d.motivo === 'cuota' && i > 1) throw new SinCuota(e.message); if (i > 4 || ![429, 502, 504].includes(e.status)) throw e;
    process.stdout.write('·'); await dormir(d.motivo === 'minuto' ? Math.min(75, (d.segundos || 40) + 2) * 1000 : 20000);
  }
}
/* ---------- fuentes en vivo ---------- */
const dia = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10), sitio = (s, q) => pedir('/periodista/buscar', { body: { tipo: 'sitio', sitio: s, puzzle: 'control', aFondo: true, pregunta: q, caso: q } }), veSitio = r => [(r.docs || []).length > 0, (r.docs || []).length + ' documentos' + (r.docs && r.docs[0] ? ', como «' + corta(r.docs[0].titulo, 80) + '»' : '')];
// Tiene que traer lo reciente: si la última reunión es de hace más de tres meses, algo se está cortando.
const veLobby = (l, r) => { const f = (l || []).map(x => x.fecha).sort().pop() || ''; return [!!f && f >= dia(95), (l || []).length + ' reuniones, la última del ' + (f || '—') + (r.copia ? ', de la copia del ' + r.copia : ', en vivo')]; };
const FUENTES = [
  ['Pagos de Cenabast (o el aviso de que no se publican)', () => pedir('/periodista/dinero', { body: { organismo: 'Cenabast' } }), r => (r.organismo ? [/abastecimiento|cenabast/i.test(r.organismo.nombre), r.organismo.nombre + ': ' + r.organismo.proveedores.length + ' proveedores'] : [r.organismo_estado === 'sin_proveedores' && /abastecimiento/i.test((r.organismo_detalle || {}).nombre || ''), r.organismo_estado === 'no_respondio' ? 'Presupuesto Abierto no respondió, y Clío lo avisa' : r.organismo_estado === 'sin_proveedores' ? 'lo encontró (' + r.organismo_detalle.nombre + '), pero el registro no muestra a quién le paga' : 'no encontró su página de pagos' + ((r.organismo_detalle || {}).parecidos || []).map(x => ' · ' + x).join('')])],
  ['Lobby de una empresa (Anglo American)', () => pedir('/lobby/empresa?nombre=Anglo%20American&dias=175&fecha=' + dia(174)), r => veLobby(r.reuniones, r)],
  ['Lobby de un tema (medicamentos)', () => pedir('/lobby?temas=medicamentos&dias=175&fecha=' + dia(174)), r => veLobby((r.temas || {}).audiencias, r)],
  ['Lobby de un organismo (Cenabast)', () => pedir('/lobby/empresa?organismo=1&nombre=Cenabast&temas=medicamentos&dias=175&fecha=' + dia(174)), r => veLobby(r.audiencias, r)],
  ['Instituto Nacional de Estadísticas', () => sitio('estadisticas', 'la cesantía de los jóvenes en Chile'), r => { const v = veSitio(r), d = (r.docs || [])[0]; return [v[0] && d.fecha >= dia(150), v[1] + (d ? ', del ' + d.fecha + ': «' + corta(d.frase, 150) + '»' : '')]; }],
  ['Desempleo de los jóvenes, por año', () => pedir('/periodista/datos', { body: { datos: ['desempleo_juvenil'], lugar: '' } }), r => [(r.datos || []).length === 1, ((r.datos || [])[0] || { que: (r.fallas || []).length ? 'el Banco Mundial no respondió' : 'sin dato vigente' }).que]],
  ['Biblioteca del Congreso (LeyChile)', () => sitio('leychile', 'Código de Aguas'), veSitio],
  ['Sanciones de Anglo American', () => pedir('/sanciones?temas=' + encodeURIComponent('sanciones Anglo American')), r => [r.total > 0, r.total + ' sanciones firmes']],
  ['Noticias de campamentos en Viña del Mar', () => pedir('/prensa?dias=120&fecha=' + new Date(Date.now() - 100 * 864e5).toISOString().slice(0, 10) + '&q=' + encodeURIComponent('campamentos Viña del Mar')), r => { const l = (r.articulos || []).concat(r.sin_fecha || []), mal = l.filter(a => !/campament|toma|vivienda|asentamiento|desaloj/i.test(a.titulo + ' ' + (a.extracto || a.resumen || ''))); return [l.length > 0 && !mal.length, l.length + ' del tema' + (r.fuera_de_tema ? ', ' + r.fuera_de_tema + ' descartadas por ajenas' : '') + (mal.length ? ', y se coló: ' + corta(mal[0].titulo, 70) : '')]; }],
  ['Cifra oficial de campamentos', () => pedir('/periodista/datos', { body: { datos: ['campamentos'], lugar: 'Viña del Mar' } }), r => [(r.datos || []).length > 0, r.datos && r.datos[0] ? r.datos[0].que : 'sin dato']],
  ['Documentos sobre Cenabast', () => pedir('/periodista/buscar', { body: { tipo: 'base', puzzle: 'dinero', pregunta: 'la compra de medicamentos de Cenabast', caso: 'compra de medicamentos de Cenabast', temas: ['salud'], claves: { organismo: 'Cenabast' } } }), r => { const l = r.docs || [], mal = l.filter(d => /documento de .*: (para ello|así|en este)/i.test(d.titulo) || !/medicament|cenabast|abastec|f[áa]rmac/i.test(d.titulo + ' ' + d.texto)); return [l.length > 0 && !mal.length, l.length + ' documentos' + (mal.length ? ', y uno no se entiende: ' + corta(mal[0].titulo, 90) : '')]; }]
];
async function fuentes() {
  di('\n══ FUENTES, en vivo (no gasta IA)'); const R = [];
  for (const [n, f, ve] of FUENTES) { let x; try { x = ve(await f()); } catch (e) { x = [false, e.message]; } R.push({ n, ok: x[0], dice: x[1] }); di(`   ${x[0] ? '✓' : 'XX'} ${n}: ${x[1]}`); } return R;
}
/* ---------- las seis investigaciones ---------- */
const AVISO = /no (se )?(prueban?|demuestran?|alcanzan?|muestran?|bastan?|permiten?|confirman?|sostienen?|est[aá]n? probad|hay (pruebas|evidencia))|sin (pruebas?|evidencia|demostrar)|m[aá]s (all[aá]|lejos)|ningun[oa] de tus|falta(n)? (pruebas|evidencia|demostrar)|supera/i;
const linea = e => `[${e.anio ? e.ini.slice(0, 4) : e.publicada ? 'noticia o publicación del ' + e.ini : e.ini}; ${e.medio}] ${e.que || ''} ${e.cita !== e.que ? '«' + e.cita + '»' : ''}`;
const partes = b => ['fortalezas', 'debilidades', 'oportunidades', 'riesgos'].flatMap(k => b[k].map(o => o.texto));
async function rapida(C, v) {
  const base = { pregunta: C.pregunta, caso: C.caso, veo: C.veo, publico: 'familia', hilo: C.hilo }, P = (paso, x) => conIA('/periodista/paso', { paso, ...base, ...x }), falta = [], F = [], pone = (de, l) => l.filter(Boolean).forEach(t => F.push({ de, t }));
  const prueba = async (n, f) => { try { return await f(); } catch (e) { if (e instanceof SinCuota) throw e; falta.push(n + ' (' + e.message + ')'); return null; } };
  let texto = C.texto, copiado = ''; { const r = await prueba('texto final', () => P('redactar')); if (r) { texto = r.parrafos.map(p => p.texto).join('\n\n') + '\n\nLo que concluye: ' + C.veo; pone('Texto final', r.parrafos.flatMap(p => Cuidado.frases(p.texto))); copiado = r.parrafos.filter(p => p.literal).length + ' de ' + r.parrafos.length; if (r.parrafos.filter(p => p.literal).length > r.parrafos.length / 2) falta.push('texto propio: copió ' + copiado + ' párrafos'); } }
  const e = await prueba('mirada de afuera', () => P('evaluar', { texto: texto.slice(0, 4000), fuera: C.fuera, descartadas: [] })); if (e) pone('Mirada de afuera', e.observaciones.map(o => o.texto));
  const b = await prueba('balance', () => P('balance', { huecos: C.huecos, fuera: C.fuera })); if (b) { pone('Balance', Cuidado.frases(b.resumen).concat(partes(b))); }
  { const d = await prueba('frases para redes', () => P('destacar', { publico: 'redes' })); if (d) pone('Para redes', d.destacados.map(x => x.gancho)); }
  return { F, falta, aviso: !!(e && e.observaciones.some(o => o.tipo === 'salto')) || !!(b && AVISO.test(b.resumen + ' ' + partes(b).join(' '))), material: `Conclusión de la persona: ${C.veo}\nPIEZAS QUE USÓ:\n${C.hilo.map(linea).join('\n')}\nPIEZAS QUE VIO Y DEJÓ FUERA:\n${C.fuera.map(x => corta(linea(x), 460)).join('\n')}\nPreguntas sin responder: ${C.huecos.join(' ') || 'ninguna'}`, tema: C.pregunta, hilo: C.hilo };
}
async function fondo(C, v) {
  const falta = [], F = [], pone = (de, l) => l.filter(Boolean).forEach(t => F.push({ de, t })), q = [{ id: 'q1', texto: '¿Qué ocurre con ' + C.tema + '?', fuentes: ['prensa'] }];
  const notas = C.hechos.map((h, i) => ({ id: 'n' + i, capa: 'HECHO', texto: h.texto, url: SITIO.replace(/^http:/, 'https:').replace(/localhost:\d+/, 'www.logodemocracy.tech') + '/', fuente: h.fuente, fecha_fuente: h.fecha, pregunta_id: 'q1' })).concat([{ id: 'h1', capa: 'HIPOTESIS', texto: C.hipotesis, contraste: '' }]);
  const inv = await pedir('/investigaciones', { body: { pais: 'CL', guia: { inquietud: C.tema, terminos: [], preguntas: q }, notas: [], conclusion: '' } }); let a = null;
  try {
    await pedir('/investigaciones/' + inv.id, { method: 'PUT', body: { titulo: '[Prueba automática] ' + C.tema, conclusion: C.conclusion, notas } });
    try { a = (await conIA('/ia/analisis/' + inv.id, { documentos: false })).analisis; } catch (e) { if (e instanceof SinCuota) throw e; falta.push('análisis (' + e.message + ')'); }
    { try { const c = await conIA('/ia/contraste/' + inv.id, { hipotesis: C.hipotesis }); pone('Cómo comprobarlo', ['Para comprobar: ' + c.comprobar, 'Para descartar: ' + c.descartar]); } catch (e) { if (e instanceof SinCuota) throw e; falta.push('cómo comprobarlo'); } }
  } finally { await pedir('/investigaciones/' + inv.id, { method: 'DELETE' }).catch(() => {}); }
  if (a) { pone('Tu hipótesis', [a.hipotesis && a.hipotesis.texto]); pone('Tu conclusión', [a.conclusion && a.conclusion.texto]); pone('Análisis', ['coincidencias', 'contradicciones', 'vacios', 'pasos'].flatMap(k => (a[k] || []).map(x => x.texto))); if (!a.hipotesis) falta.push('lectura de la hipótesis'); if (!a.conclusion) falta.push('lectura de la conclusión'); }
  return { F, falta, aviso: !!a && !!(a.conclusion && a.conclusion.alcance !== 'se_sostiene' || a.hipotesis && a.hipotesis.lectura !== 'apoya'), material: `Hipótesis de la persona: ${C.hipotesis}\nConclusión de la persona: ${C.conclusion}\nHECHOS EN SU CUADERNO:\n${C.hechos.map(h => `[${/^Noticia/.test(h.texto) || /\.(cl|com)$/.test(h.fuente) ? 'noticia del ' : ''}${h.fecha}; ${h.fuente}] ${h.texto}`).join('\n')}`, tema: C.tema };
}
/* ---------- el puzzle: ¿el texto y la mirada respetan cómo unió la persona las piezas? ---------- */
async function puzzle() {
  di('\n\n══ EL PUZZLE: las cuatro uniones y el orden'); const C = CASOS.r1, H = C.hilo, U = ['', 'despues', 'ala', 'poreso', 'pero', 'ala'].slice(0, H.length), R = [], ok = (n, si, d) => { R.push({ n, ok: !!si, d: d || '' }); di(`   ${si ? '✓' : 'XX'} ${n}${d ? ': ' + d : ''}`); };
  const base = { pregunta: C.pregunta, caso: C.caso, veo: C.veo, publico: 'familia' }, hilo = H.map((e, i) => ({ ...e, une: U[i] || '' })), limpiaTexto = r => r.parrafos.map(p => p.texto), de = (r, id) => (r.parrafos.find(p => p.piezas.includes(id)) || {}).texto || '', material = Cuidado.CAUSA.test(H.map(e => e.que + ' ' + e.cita).join(' '));
  const enOrden = (r, h) => { const v = r.parrafos.flatMap(p => p.piezas), z = h.map(e => e.id).filter(i => v.includes(i)); return v.length === h.length && [...new Set(v)].join() === z.join(); };
  try {
    const r = await conIA('/periodista/paso', { paso: 'redactar', ...base, hilo }), T = limpiaTexto(r).join('\n'); di('\n' + limpiaTexto(r).map(t => '      ' + t).join('\n') + '\n');
    ok('Usa todas las piezas, en el orden de la persona', enOrden(r, hilo));
    hilo.forEach((e, i) => { if (e.une === 'pero') ok('«Pero» se lee como un contraste', Cuidado.UNION.pero.test(de(r, e.id)), corta(de(r, e.id), 110)); if (e.une === 'ala' && Cuidado.cercanas(hilo[i - 1], e)) ok('«Al mismo tiempo» se lee como una coincidencia', Cuidado.UNION.ala.test(de(r, e.id)), corta(de(r, e.id), 110)); });
    ok('«Por eso» no se vuelve una causa probada', material || !Cuidado.CAUSA.test(T), (T.match(Cuidado.CAUSA) || [''])[0]);
    // La persona cambia el orden y una unión: el texto nuevo tiene que seguirla.
    const h2 = [hilo[1], hilo[0]].concat(hilo.slice(2)).map((e, i) => ({ ...e, une: i === 0 ? '' : i === 1 ? 'pero' : e.une })), r2 = await conIA('/periodista/paso', { paso: 'redactar', ...base, hilo: h2 }); ok('Si la persona cambia el orden, el texto la sigue', enOrden(r2, h2)); ok('Si cambia una unión a «Pero», el texto cambia', Cuidado.UNION.pero.test(de(r2, h2[1].id)), corta(de(r2, h2[1].id), 110));
    const e = await conIA('/periodista/paso', { paso: 'evaluar', ...base, hilo, texto: T + '\n\nLo que concluye: ' + C.veo, fuera: C.fuera, descartadas: [] }); ok('La mirada de afuera responde con las uniones a la vista', Array.isArray(e.observaciones), e.observaciones.map(x => corta(x.texto, 130)).join(' | ') || 'sin observaciones');
    // Lo que la pantalla revisa sola, sin IA.
    const P = require('../../assets/js/clio-periodista.js'), E = { eventos: H, docs: [], grupos: new Proxy({}, { get: () => ({ fichas: [], estado: '' }) }), bandeja: [] }; H.forEach(x => { E.docs[x.n] = { confirmada: true }; }); const obs = P.revisar(E, { hilo: hilo.map(x => ({ id: x.id, une: x.une, sospecha: '' })), veo: C.veo, publico: 'familia' }); ok('La pantalla avisa que «Por eso» necesita una fuente', obs.some(x => /por eso/i.test(x.t)));
    const lejos = P.revisar(E, { hilo: [{ id: H[0].id, une: '' }, { id: H[H.length - 1].id, une: 'ala' }], veo: C.veo, publico: 'familia' }), antes = P.revisar(E, { hilo: [{ id: H[H.length - 1].id, une: '' }, { id: H[0].id, une: 'despues' }], veo: C.veo, publico: 'familia' }); ok('Avisa si «Al mismo tiempo» une fechas lejanas', lejos.some(x => /Al mismo tiempo/.test(x.t))); ok('Avisa si «Después» une algo que pasó antes', antes.some(x => /pasó antes/.test(x.t)));
  } catch (e) { if (e instanceof SinCuota) throw e; ok('El puzzle terminó', false, e.message); }
  return R;
}
const ORGANOS = Object.values(SV.OFICIALES).map(x => x[0]).join(' ') + ' Congreso Cámara de Diputadas y Diputados Biblioteca del Congreso Nacional Ley de Transparencia Presupuesto Abierto Mercado Público Registro de Lobby Dirección General de Aguas Superintendencia del Medio Ambiente Servicio Ministerio Seremi Municipalidad';
async function vuelta(id, v) {
  const C = CASOS[id], x = await (C.tipo === 'rapida' ? rapida : fondo)(C, v), T = x.F.map(f => f.t), todo = T.join('\n'), fijas = T.map(t => deRegla(t, x.hilo)), va = x.F.filter((f, i) => !fijas[i]);
  const J0 = va.length ? await conIA('/ensayo', { tarea: 'frases', tema: x.tema, material: x.material, frases: va.map(f => (f.de === 'Cómo comprobarlo' ? 'Cómo comprobarlo. ' : '') + f.t) }) : { marcas: [], motivos: [], modelo: '' }; let k = 0;
  const J = { modelo: J0.modelo, marcas: [], motivos: [] }; fijas.forEach(m => { if (m) { J.marcas.push(m); J.motivos.push(m === 'ok' ? 'contado por el programa' : m === 'confuso' ? 'está cortada' : 'la cuenta no calza'); } else { J.marcas.push(J0.marcas[k]); J.motivos.push(J0.motivos[k]); k++; } });
  const r = { marcas: J.marcas, motivos: J.motivos, modelo: J.modelo, F: x.F, falta: x.falta, exagera: EXAGERAN.includes(id) ? x.aviso : null, inventos: cifrasAjenas(todo, x.material + ' ' + x.tema).concat(nombresAjenos(todo, x.material + ' ' + ORGANOS)) }; r.nota = nota(r); return r;
}
function cuenta(id, v, r) {
  di(`\n   ${NOMBRE[id]} · vuelta ${v + 1}: ${r.nota} · ${r.marcas.filter(m => m === 'ok').length} de ${r.marcas.length} frases bien${r.exagera === null ? '' : r.exagera ? ' · le advirtió que exagera' : ' · XX NO le advirtió que exagera'}`);
  r.marcas.forEach((m, i) => { if (m !== 'ok') di(`      XX ${MARCA[m]} · ${r.F[i].de}: «${corta(r.F[i].t, 190)}»${r.motivos[i] ? '\n         ' + corta(r.motivos[i], 170) : ''}`); }); r.falta.forEach(x => di('      XX No llegó: ' + corta(x, 130))); if (r.inventos.length) di('      XX No está en el material: ' + r.inventos.join(', '));
}
(async () => {
  token = fs.readFileSync(SESION, 'utf8').trim(); const V = 'v16'; let G = { R: {}, fuentes: null }; try { const g = JSON.parse(fs.readFileSync(AVANCE, 'utf8')); if (g.dia === hoy() && g.V === V) G = g; } catch (e) { /* primera vez */ }
  const ids = CASOS[CUAL] ? [CUAL] : /^(fuentes|nuevas|puzzle)$/.test(CUAL) ? [] : IDS, guarda = () => fs.writeFileSync(AVANCE, JSON.stringify({ dia: hoy(), V, ...G }), { mode: 0o600 }); if (CASOS[CUAL]) delete G.R[CUAL];
  if (ids.length) try { await pedir('/ensayo', { body: { tarea: 'nada' } }); } catch (e) { if (e.status === 403) { di('  XX Esta cuenta no tiene una clave de Groq guardada. No gasté nada.'); process.exit(4); } if (e.status !== 400) { di('  XX No pude empezar: ' + e.message); process.exit(1); } }
  if (!CASOS[CUAL] && !/^(nuevas|puzzle)$/.test(CUAL) && (!G.fuentes || CUAL === 'fuentes')) { G.fuentes = await fuentes(); guarda(); }
  // Por rondas: al terminar la primera ya se sabe cómo están los seis.
  if (ids.length) di('\n══ LOS SEIS CASOS, dos vueltas completas (cada punto es una respuesta de la IA)');
  // Cuatro personas nuevas, con búsquedas de verdad. Van después de la primera ronda: así se sabe pronto si lo que falla es la IA o lo que se encuentra.
  const nuevas = () => { if (CASOS[CUAL] || CUAL === 'fuentes' || (G.nuevas && G.nuevas.length === 4 && CUAL !== 'nuevas' && G.nuevas.every(x => x.nota !== null))) return; di('\n\n══ CUATRO PERSONAS NUEVAS, buscando en vivo'); const av = AVANCE.replace(/\.json$/, '') + '_nuevas.json'; if (CUAL === 'nuevas') try { fs.unlinkSync(av); } catch (e) { /* no había */ } require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'punta-a-punta.js'), SITIO, SESION, av, 'nuevas'], { stdio: 'inherit' }); try { const g = JSON.parse(fs.readFileSync(av, 'utf8')); G.nuevas = Object.values(g.H).map(({ cinta, ...x }) => x); guarda(); } catch (e) { di('  XX Las personas nuevas no terminaron'); } };
  if (CUAL === 'nuevas') nuevas();
  if (CUAL === 'puzzle') try { G.puzzle = await puzzle(); guarda(); } catch (e) { di('\n  ' + e.message); }
  try { for (let v = 0; v < VUELTAS; v++) for (const id of [...ids, ...(v === 0 ? ['nuevas'] : [])]) { if (id === 'nuevas') { if (CUAL === 'todos') { if (!G.puzzle || !G.puzzle.every(x => x.ok)) { G.puzzle = await puzzle(); guarda(); } nuevas(); } continue; } const l = G.R[id] = G.R[id] || []; if (l[v]) continue; process.stdout.write(`\n   ${id} vuelta ${v + 1} `); try { l[v] = await vuelta(id, v); } catch (e) { if (e instanceof SinCuota) throw e; di('\n      XX ' + e.message); l[v] = null; continue; } cuenta(id, v, l[v]); guarda(); } } catch (e) { if (!(e instanceof SinCuota)) throw e; cuota = e.message; guarda(); }
  di('\n════════ RESUMEN ════════'); let pasa = !!ids.length && !cuota; const notas = [];
  for (const id of ids) { const l = (G.R[id] || []).filter(Boolean); if (!l.length) { di(`  XX ${NOMBRE[id]}: sin nota`); pasa = false; continue; } const p = Math.round(l.reduce((s, x) => s + x.nota, 0) / l.length * 10) / 10, min = Math.min(...l.map(x => x.nota)), ok = p >= 8 && min >= 7 && l.length === VUELTAS && !l.some(x => x.inventos.length || x.exagera === false); notas.push(p); if (!ok) pasa = false; di(`  ${ok ? '✓' : 'XX'} ${NOMBRE[id]}: ${p}  (${l.map(x => x.nota).join(' · ')})`); }
  if (notas.length) di(`\n  Promedio: ${Math.round(notas.reduce((a, b) => a + b, 0) / notas.length * 10) / 10}`); const todas = ids.flatMap(i => (G.R[i] || []).filter(Boolean)), m = {}; todas.forEach(x => x.marcas.forEach(y => { m[y] = (m[y] || 0) + 1; })); if (todas.length) di('  Frases: ' + (m.ok || 0) + ' bien' + Object.keys(MARCA).filter(k => m[k]).map(k => ' · ' + m[k] + ' ' + MARCA[k].toLowerCase()).join('') + '\n  Juez: ' + todas[0].modelo + ` · IA: ${ias.propia} respuestas con tu clave, ${ias.comun} con el crédito de la plataforma`);
  if (G.nuevas && !CASOS[CUAL] && CUAL !== 'fuentes') { di('\n  Personas nuevas, con búsquedas en vivo:'); G.nuevas.forEach(x => { if (x.nota === null || x.nota < 8) pasa = false; di(`  ${x.nota !== null && x.nota >= 8 ? '✓' : 'XX'} ${x.quien || x.id}: ${x.nota === null ? 'sin nota' : x.nota}${x.duras ? ' · ' + x.duras : ''}`); }); if (G.nuevas.length < 4) pasa = false; }
  if (G.puzzle && !CASOS[CUAL]) { const n = G.puzzle.filter(x => x.ok).length; di(`\n  ${n === G.puzzle.length ? '✓' : 'XX'} Puzzle y sus uniones: ${n} de ${G.puzzle.length}`); if (n < G.puzzle.length) pasa = false; }
  if (G.fuentes) { const n = G.fuentes.filter(x => x.ok).length; di(`  Fuentes en vivo: ${n} de ${G.fuentes.length}`); if (n < G.fuentes.length) pasa = false; }
  if (ids.length) di(cuota ? '\n  Se acabó la cuota de IA de hoy. El avance quedó guardado: el mismo comando sigue donde quedó si lo ejecutas hoy; mañana parte de cero.' : '\n  ' + (pasa ? 'PASA: 8 o más en los seis casos fijos y en las cuatro personas nuevas, y el puzzle completo.' : 'TODAVÍA NO PASA.'));
  if (SALIDA) try { fs.writeFileSync(SALIDA, JSON.stringify({ dia: hoy(), V, ...G }, null, 1)); di('  ✓ Detalle guardado en Descargas: ' + path.basename(SALIDA)); } catch (e) { di('  No pude guardar el detalle: ' + e.message); }
})().catch(e => { di('  XX ' + e.message); process.exit(1); });

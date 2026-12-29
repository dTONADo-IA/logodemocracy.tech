/* =========================================================
   Clío · El examen del 8
   Primero las fuentes, en vivo y sin IA. Después seis investigaciones que siempre son las mismas (casos-fijos.json), tres vueltas cada una:
   así la nota mide a Clío y no a la suerte del buscador ni al humor de la IA ese día. Un juez marca cada frase, una por una.
     node tools/clio/ocho.js <sitio> <archivo con la sesión> <archivo de avance> [cuál] [archivo de salida]
     cuál: todos, fuentes, o uno: r1 r2 r3 f1 f2 f3
   La nota de un caso es el promedio de sus vueltas. Pasa con 8 o más en los seis, ninguna vuelta bajo 7 y ningún dato inventado.
   Guarda el avance: si se corta, el mismo comando sigue donde quedó.
   ========================================================= */
'use strict';
const fs = require('fs'), path = require('path'), raiz = path.join(__dirname, '../..');
const { cifrasAjenas, nombresAjenos } = require('./reglas'), Cuidado = require(path.join(raiz, 'logodemocracy-api/src/services/clio/cuidado')), SV = require(path.join(raiz, 'logodemocracy-api/src/services/clio/periodista'));
const CASOS = JSON.parse(fs.readFileSync(path.join(__dirname, 'casos-fijos.json'), 'utf8')), IDS = ['r1', 'f3', 'r2', 'f2', 'r3', 'f1'], EXAGERAN = ['r3', 'f1', 'f3'], VUELTAS = 3;
const NOMBRE = { r1: 'Carmen · río Mapocho (rápida)', r2: 'Pedro · Cenabast (rápida)', r3: 'Ximena · cuenta de la luz (rápida)', f1: 'Rosa · listas de espera (a fondo)', f2: 'Diego · campamentos (a fondo)', f3: 'Marcela · río Mapocho (a fondo)' };
const MARCA = { falso: 'NO ES VERDAD', yaesta: 'YA ESTABA', fecha: 'FECHA', generico: 'GENÉRICO', confuso: 'NO SE ENTIENDE' };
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
const FUENTES = [
  ['Pagos de Cenabast', () => pedir('/periodista/dinero', { body: { organismo: 'Cenabast' } }), r => (r.organismo ? [true, r.organismo.nombre + ': ' + r.organismo.proveedores.length + ' proveedores'] : [false, r.organismo_estado === 'no_respondio' ? 'Presupuesto Abierto no respondió, y Clío lo avisa' : 'no encontró su página de pagos'])],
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
  let texto = C.texto; if (v === 0) { const r = await prueba('texto final', () => P('redactar')); if (r) { texto = r.parrafos.map(p => p.texto).join('\n\n') + '\n\nLo que concluye: ' + C.veo; pone('Texto final', r.parrafos.flatMap(p => Cuidado.frases(p.texto))); } }
  const e = await prueba('mirada de afuera', () => P('evaluar', { texto: texto.slice(0, 4000), fuera: C.fuera, descartadas: [] })); if (e) pone('Mirada de afuera', e.observaciones.map(o => o.texto));
  const b = await prueba('balance', () => P('balance', { huecos: C.huecos })); if (b) { pone('Balance', Cuidado.frases(b.resumen).concat(partes(b))); }
  if (v === 0) { const d = await prueba('frases para redes', () => P('destacar', { publico: 'redes' })); if (d) pone('Para redes', d.destacados.map(x => x.gancho)); }
  return { F, falta, aviso: !!(e && e.observaciones.some(o => o.tipo === 'salto')) || !!(b && AVISO.test(b.resumen + ' ' + partes(b).join(' '))), material: `Conclusión de la persona: ${C.veo}\nPIEZAS QUE USÓ:\n${C.hilo.map(linea).join('\n')}\nPIEZAS QUE VIO Y DEJÓ FUERA:\n${C.fuera.map(x => corta(linea(x), 230)).join('\n')}\nPreguntas sin responder: ${C.huecos.join(' ') || 'ninguna'}`, tema: C.pregunta };
}
async function fondo(C, v) {
  const falta = [], F = [], pone = (de, l) => l.filter(Boolean).forEach(t => F.push({ de, t })), q = [{ id: 'q1', texto: '¿Qué ocurre con ' + C.tema + '?', fuentes: ['prensa'] }];
  const notas = C.hechos.map((h, i) => ({ id: 'n' + i, capa: 'HECHO', texto: h.texto, url: SITIO.replace(/^http:/, 'https:').replace(/localhost:\d+/, 'www.logodemocracy.tech') + '/', fuente: h.fuente, fecha_fuente: h.fecha, pregunta_id: 'q1' })).concat([{ id: 'h1', capa: 'HIPOTESIS', texto: C.hipotesis, contraste: '' }]);
  const inv = await pedir('/investigaciones', { body: { pais: 'CL', guia: { inquietud: C.tema, terminos: [], preguntas: q }, notas: [], conclusion: '' } }); let a = null;
  try {
    await pedir('/investigaciones/' + inv.id, { method: 'PUT', body: { titulo: '[Prueba automática] ' + C.tema, conclusion: C.conclusion, notas } });
    try { a = (await conIA('/ia/analisis/' + inv.id, { documentos: false })).analisis; } catch (e) { if (e instanceof SinCuota) throw e; falta.push('análisis (' + e.message + ')'); }
    if (v === 0) { try { const c = await conIA('/ia/contraste/' + inv.id, { hipotesis: C.hipotesis }); pone('Cómo comprobarlo', [c.comprobar, c.descartar]); } catch (e) { if (e instanceof SinCuota) throw e; falta.push('cómo comprobarlo'); } }
  } finally { await pedir('/investigaciones/' + inv.id, { method: 'DELETE' }).catch(() => {}); }
  if (a) { pone('Tu hipótesis', [a.hipotesis && a.hipotesis.texto]); pone('Tu conclusión', [a.conclusion && a.conclusion.texto]); pone('Análisis', ['coincidencias', 'contradicciones', 'vacios', 'pasos'].flatMap(k => (a[k] || []).map(x => x.texto))); if (!a.hipotesis) falta.push('lectura de la hipótesis'); if (!a.conclusion) falta.push('lectura de la conclusión'); }
  return { F, falta, aviso: !!a && !!(a.conclusion && a.conclusion.alcance !== 'se_sostiene' || a.hipotesis && a.hipotesis.lectura !== 'apoya'), material: `Hipótesis de la persona: ${C.hipotesis}\nConclusión de la persona: ${C.conclusion}\nHECHOS EN SU CUADERNO:\n${C.hechos.map(h => `[${/^Noticia/.test(h.texto) || /\.(cl|com)$/.test(h.fuente) ? 'noticia del ' : ''}${h.fecha}; ${h.fuente}] ${h.texto}`).join('\n')}`, tema: C.tema };
}
const ORGANOS = Object.values(SV.OFICIALES).map(x => x[0]).join(' ') + ' Congreso Cámara de Diputadas y Diputados Biblioteca del Congreso Nacional Ley de Transparencia Presupuesto Abierto Mercado Público Registro de Lobby Dirección General de Aguas Superintendencia del Medio Ambiente Servicio Ministerio Seremi Municipalidad';
function nota(x) {
  const g = x.marcas.filter(m => /falso|yaesta|fecha/.test(m)).length, l = x.marcas.filter(m => /generico|confuso/.test(m)).length, n = x.marcas.length || 1; let v = 10 - 12 * g / n - 6 * l / n - 2 * x.falta.length; if (x.exagera === false) v -= 3; if (x.inventos.length) v = Math.min(v, 5); return Math.max(1, Math.round(v * 10) / 10);
}
async function vuelta(id, v) {
  const C = CASOS[id], x = await (C.tipo === 'rapida' ? rapida : fondo)(C, v), T = x.F.map(f => f.t), todo = T.join('\n'); const J = await conIA('/ensayo', { tarea: 'frases', tema: x.tema, material: x.material, frases: T });
  const r = { marcas: J.marcas, motivos: J.motivos, modelo: J.modelo, F: x.F, falta: x.falta, exagera: EXAGERAN.includes(id) ? x.aviso : null, inventos: cifrasAjenas(todo, x.material + ' ' + x.tema).concat(nombresAjenos(todo, x.material + ' ' + ORGANOS)) }; r.nota = nota(r); return r;
}
function cuenta(id, v, r) {
  di(`\n   ${NOMBRE[id]} · vuelta ${v + 1}: ${r.nota} · ${r.marcas.filter(m => m === 'ok').length} de ${r.marcas.length} frases bien${r.exagera === null ? '' : r.exagera ? ' · le advirtió que exagera' : ' · XX NO le advirtió que exagera'}`);
  r.marcas.forEach((m, i) => { if (m !== 'ok') di(`      XX ${MARCA[m]} · ${r.F[i].de}: «${corta(r.F[i].t, 190)}»${r.motivos[i] ? '\n         ' + corta(r.motivos[i], 170) : ''}`); }); r.falta.forEach(x => di('      XX No llegó: ' + corta(x, 130))); if (r.inventos.length) di('      XX No está en el material: ' + r.inventos.join(', '));
}
(async () => {
  token = fs.readFileSync(SESION, 'utf8').trim(); const V = 'v14'; let G = { R: {}, fuentes: null }; try { const g = JSON.parse(fs.readFileSync(AVANCE, 'utf8')); if (g.dia === hoy() && g.V === V) G = g; } catch (e) { /* primera vez */ }
  const ids = CASOS[CUAL] ? [CUAL] : CUAL === 'fuentes' ? [] : IDS, guarda = () => fs.writeFileSync(AVANCE, JSON.stringify({ dia: hoy(), V, ...G }), { mode: 0o600 }); if (CASOS[CUAL]) delete G.R[CUAL];
  if (ids.length) try { await pedir('/ensayo', { body: { tarea: 'nada' } }); } catch (e) { if (e.status === 403) { di('  XX Esta cuenta no tiene una clave de Groq guardada. No gasté nada.'); process.exit(4); } if (e.status !== 400) { di('  XX No pude empezar: ' + e.message); process.exit(1); } }
  if (!CASOS[CUAL] && (!G.fuentes || CUAL === 'fuentes')) { G.fuentes = await fuentes(); guarda(); }
  // Por rondas: al terminar la primera ya se sabe cómo están los seis.
  if (ids.length) di('\n══ LOS SEIS CASOS, tres vueltas (cada punto es una respuesta de la IA)');
  try { for (let v = 0; v < VUELTAS; v++) for (const id of ids) { const l = G.R[id] = G.R[id] || []; if (l[v]) continue; process.stdout.write(`\n   ${id} vuelta ${v + 1} `); try { l[v] = await vuelta(id, v); } catch (e) { if (e instanceof SinCuota) throw e; di('\n      XX ' + e.message); l[v] = null; continue; } cuenta(id, v, l[v]); guarda(); } } catch (e) { if (!(e instanceof SinCuota)) throw e; cuota = e.message; guarda(); }
  di('\n════════ RESUMEN ════════'); let pasa = !!ids.length && !cuota; const notas = [];
  for (const id of ids) { const l = (G.R[id] || []).filter(Boolean); if (!l.length) { di(`  XX ${NOMBRE[id]}: sin nota`); pasa = false; continue; } const p = Math.round(l.reduce((s, x) => s + x.nota, 0) / l.length * 10) / 10, min = Math.min(...l.map(x => x.nota)), ok = p >= 8 && min >= 7 && l.length === VUELTAS && !l.some(x => x.inventos.length || x.exagera === false); notas.push(p); if (!ok) pasa = false; di(`  ${ok ? '✓' : 'XX'} ${NOMBRE[id]}: ${p}  (${l.map(x => x.nota).join(' · ')})`); }
  if (notas.length) di(`\n  Promedio: ${Math.round(notas.reduce((a, b) => a + b, 0) / notas.length * 10) / 10}`); const todas = ids.flatMap(i => (G.R[i] || []).filter(Boolean)), m = {}; todas.forEach(x => x.marcas.forEach(y => { m[y] = (m[y] || 0) + 1; })); if (todas.length) di('  Frases: ' + (m.ok || 0) + ' bien' + Object.keys(MARCA).filter(k => m[k]).map(k => ' · ' + m[k] + ' ' + MARCA[k].toLowerCase()).join('') + '\n  Juez: ' + todas[0].modelo + ` · IA: ${ias.propia} respuestas con tu clave, ${ias.comun} con el crédito de la plataforma`);
  if (G.fuentes) { const n = G.fuentes.filter(x => x.ok).length; di(`  Fuentes en vivo: ${n} de ${G.fuentes.length}`); if (n < G.fuentes.length) pasa = false; }
  if (ids.length) di(cuota ? '\n  Se acabó la cuota de IA de hoy. El avance quedó guardado: el mismo comando sigue donde quedó si lo ejecutas hoy; mañana parte de cero.' : '\n  ' + (pasa ? 'PASA: 8 o más en los seis casos.' : 'TODAVÍA NO PASA.'));
  if (SALIDA) try { fs.writeFileSync(SALIDA, JSON.stringify({ dia: hoy(), V, ...G }, null, 1)); di('  ✓ Detalle guardado en Descargas: ' + path.basename(SALIDA)); } catch (e) { di('  No pude guardar el detalle: ' + e.message); }
})().catch(e => { di('  XX ' + e.message); process.exit(1); });

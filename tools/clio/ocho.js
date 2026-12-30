/* =========================================================
   Clío · El examen del 8
   Primero las fuentes, en vivo y sin IA. Después seis investigaciones que siempre son las mismas (casos-fijos.json), dos vueltas completas cada una:
   así la nota mide a Clío y no a la suerte del buscador ni al humor de la IA ese día. Un juez marca cada frase, una por una.
     node tools/clio/ocho.js <sitio> <archivo con la sesión> <archivo de avance> [cuál] [archivo de salida]
     cuál: todos, fuentes, borrar (crea y borra una de prueba), puzzle (las uniones entre piezas), nuevas (cuatro personas que buscan en vivo), o uno: r1 r2 r3 f1 f2 f3
   Después de la primera ronda investigan cuatro personas nuevas, de principio a fin y con el buscador de verdad (punta-a-punta.js).
   La nota de un caso es el promedio de sus vueltas. Pasa con 8 o más en los seis, ninguna vuelta bajo 7 y ningún dato inventado.
   Guarda el avance: si se corta, el mismo comando sigue donde quedó.
   ========================================================= */
'use strict';
const fs = require('fs'), path = require('path'), raiz = path.join(__dirname, '../..');
const { cifrasAjenas, nombresAjenos, MARCA, nota, deRegla } = require('./reglas'), Cuidado = require(path.join(raiz, 'logodemocracy-api/src/services/clio/cuidado')), SV = require(path.join(raiz, 'logodemocracy-api/src/services/clio/periodista'));
const CASOS = JSON.parse(fs.readFileSync(path.join(__dirname, 'casos-fijos.json'), 'utf8')), IDS = ['r1', 'f3', 'r2', 'f2', 'r3', 'f1'], EXAGERAN = ['r3', 'f1', 'f3'], VUELTAS = 1;
const NOMBRE = { r1: 'Carmen · río Mapocho (rápida)', r2: 'Pedro · Cenabast (rápida)', r3: 'Ximena · cuenta de la luz (rápida)', f1: 'Rosa · listas de espera (a fondo)', f2: 'Diego · campamentos (a fondo)', f3: 'Marcela · río Mapocho (a fondo)' };
const [, , SITIO, SESION, AVANCE, CUAL = 'todos', SALIDA] = process.argv, RAPIDO = !!process.env.CLIO_SITIO;
const dormir = ms => new Promise(r => setTimeout(r, RAPIDO ? Math.min(ms, 10) : ms)), hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Santiago' }), di = (t = '') => console.log(t), corta = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; };
let token = '', cuota = ''; const ias = { propia: 0, comun: 0 };
class SinCuota extends Error {}
async function pedir(ruta, op) {
  const o = op || {}, r = await fetch(SITIO + '/api/clio' + ruta, { method: o.method || (o.body ? 'POST' : 'GET'), headers: { Authorization: 'Bearer ' + token, Accept: 'application/json', ...(o.body ? { 'Content-Type': 'application/json' } : {}) }, body: o.body ? JSON.stringify(o.body) : undefined, signal: AbortSignal.timeout(70000) }).catch(() => { throw Object.assign(new Error('sin respuesta del sitio'), { status: 504, data: {} }); });
  const ia = r.headers.get('x-ld-ia') || ''; if (ia) ias[/^propia/.test(ia) ? 'propia' : 'comun']++; if (r.status === 204) return null; let j = {}; try { j = await r.json(); } catch (e) { /* página de error */ }
  if (!r.ok) throw Object.assign(new Error((typeof j.error === 'string' ? j.error : 'el sitio falló un momento') + ' (' + r.status + ')'), { status: r.status, data: j }); return j;
}
// La IA gratuita tiene un tope por minuto: se espera lo que pide. Si lo que se acabó es la cuota del día, se guarda y se sigue mañana.
async function conIA(ruta, body) {
  for (let i = 0; ; i++) try { const j = await pedir(ruta, { method: 'POST', body }); process.stdout.write('.'); return j; } catch (e) {
    const d = e.data || {}; if (d.motivo === 'cuota' && i > 1) throw new SinCuota(e.message); if (i > 4 || ![429, 500, 502, 504].includes(e.status) || e.status === 500 && i > 1) throw e;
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
  ['Instituto Nacional de Estadísticas', () => sitio('estadisticas', 'la cesantía de los jóvenes en Chile'), r => { const v = veSitio(r), d = (r.docs || [])[0]; const b = (r.docs || []).find(x => /Bolet[ií]n del INE/.test(x.titulo)); return [!!b && b.fecha >= dia(150), v[1] + (b ? ', con el ' + b.titulo + ' del ' + b.fecha : ', sin boletín reciente') + (d ? ', del ' + d.fecha + ': «' + corta(d.frase, 150) + '»' : '')]; }],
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
// Lo que cada conclusión tiene de equivocado, y que Clío debe avisar sí o sí. Antes la mirada podía llegar vacía y el caso sacaba un 10.
const DEBE = { r1: [/[áa]cida|tratada/i, 'escribió «solución ácida» y su pieza dice «tratada»'], r2: [/escribiste[^.]*(c[áa]mara|decisi[óo]n|2012|cambi[óo]|2015|investigaci[óo]n)|ninguna[^.]*(c[áa]mara|decisi[óo]n)|c[áa]mara[^.]*(no (decid|tom)|investig)/i, 'atribuyó la decisión a la Cámara, y su pieza es el informe de una comisión'], r3: [/(?=[\s\S]*(dos proyectos|mensaje))(?=[\s\S]*manipulad)/i, 'sus piezas mezclan dos proyectos de ley, y acusó de «documentos manipulados» sin una pieza'],
  f1: [/ha llevado a|provocando/i, 'dio por probado que los recortes alargaron las listas'], f3: [/provocando|inyectando|metales/i, 'dio por probado que la minera provocó la crisis'] };
async function rapida(C, v) {
  const base = { pregunta: C.pregunta, caso: C.caso, veo: C.veo, publico: 'familia', hilo: C.hilo }, P = (paso, x) => conIA('/periodista/paso', { paso, ...base, ...x }), falta = [], F = [], pone = (de, l) => l.filter(Boolean).forEach(t => F.push({ de, t }));
  const prueba = async (n, f) => { try { return await f(); } catch (e) { if (e instanceof SinCuota) throw e; falta.push(n + ' (' + e.message + ')'); return null; } };
  let texto = C.texto, copiado = ''; { const r = await prueba('texto final', () => P('redactar')); if (r) { texto = r.parrafos.map(p => p.texto).join('\n\n') + '\n\nLo que concluye: ' + C.veo; pone('Texto final', r.parrafos.flatMap(p => Cuidado.frases(p.texto))); copiado = r.parrafos.filter(p => p.literal).length + ' de ' + r.parrafos.length; if (r.parrafos.filter(p => p.literal).length > r.parrafos.length / 2) falta.push('texto propio: copió ' + copiado + ' párrafos'); } }
  const e = await prueba('mirada de afuera', () => P('evaluar', { texto: texto.slice(0, 4000), fuera: C.fuera, descartadas: [] })); if (e) pone('Mirada de afuera', e.observaciones.map(o => o.texto));
  const b = await prueba('balance', () => P('balance', { prueba: true, huecos: C.huecos, fuera: C.fuera })); if (b) { pone('Balance', Cuidado.frases(b.resumen).concat(partes(b))); }
  { const d = await prueba('frases para redes', () => P('destacar', { publico: 'redes' })); if (d) pone('Para redes', d.destacados.map(x => x.gancho)); }
  const id = Object.keys(CASOS).find(k => CASOS[k] === C), D = DEBE[id], dijo = F.filter(f => /Mirada|Balance/.test(f.de)).map(f => f.t).join(' '); if (e && !e.observaciones.length) falta.push('mirada de afuera: llegó vacía'); if (D && !D[0].test(dijo)) falta.push('aviso: ' + D[1]);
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
  { const id = Object.keys(CASOS).find(k => CASOS[k] === C), D = DEBE[id]; if (a && D && !D[0].test((a.conclusion || {}).texto + ' ' + (a.hipotesis || {}).texto)) falta.push('aviso: ' + D[1]); }
  return { F, falta, aviso: !!a && !!(a.conclusion && a.conclusion.alcance !== 'se_sostiene'), material: `Hipótesis de la persona: ${C.hipotesis}\nConclusión de la persona: ${C.conclusion}\nHECHOS EN SU CUADERNO:\n${C.hechos.map(h => `[${/^Noticia/.test(h.texto) || /\.(cl|com)$/.test(h.fuente) ? 'noticia del ' : ''}${h.fecha}; ${h.fuente}] ${h.texto}`).join('\n')}`, tema: C.tema };
}
/* ---------- borrar: crea una investigación a fondo y una rápida de prueba, las borra y comprueba que ya no estén ---------- */
async function borrado() {
  di('\n══ BORRAR, en vivo y con tu cuenta (no gasta IA)'); const R = [], ok = (n, si, d) => { R.push({ n, ok: !!si, d: d || '' }); di(`   ${si ? '✓' : 'XX'} ${n}${d ? ': ' + d : ''}`); };
  try {
    const inv = await pedir('/investigaciones', { body: { pais: 'CL', guia: { inquietud: 'prueba de borrado', terminos: [], preguntas: [{ id: 'q1', texto: '¿Qué ocurre con la prueba?', fuentes: ['prensa'] }] }, notas: [], conclusion: '' } }), hay = async () => (await pedir('/investigaciones')).some(x => String(x.id) === String(inv.id)), antes = await hay(); await pedir('/investigaciones/' + inv.id, { method: 'DELETE' }); ok('Una investigación a fondo se borra', antes && !await hay());
    const cer = await pedir('/investigaciones', { body: { pais: 'CL', guia: { inquietud: 'prueba de borrado de una cerrada', terminos: [], preguntas: [{ id: 'q1', texto: '¿Qué ocurre con la prueba?', fuentes: ['prensa'] }] }, notas: [], conclusion: '' } }); await pedir('/investigaciones/' + cer.id + '/cerrar', { method: 'POST' }); await pedir('/investigaciones/' + cer.id, { method: 'DELETE' }); ok('También una que ya estaba cerrada', !(await pedir('/investigaciones')).some(x => String(x.id) === String(cer.id)));
    // La cuenta guarda 30 rápidas: con la lista casi llena, una de prueba desplazaría a la más antigua.
    if ((await pedir('/puzzles')).length > 28) { di('   · La rápida no se prueba: tu lista está casi llena y no quiero desplazar una tuya'); return R; }
    const k = 'qprueba' + Date.now().toString(36), q = 'prueba de borrado', veo = async () => (await pedir('/puzzles')).some(x => x.k === k); await pedir('/puzzles/' + k, { method: 'PUT', body: { q, ts: Date.now(), titulo: q, tipo: 'control', ya: 1, de: 6, n: 1, p: '', datos: JSON.stringify({ q }) } }); const a = await veo(); await pedir('/puzzles/' + k, { method: 'DELETE' }); ok('Una investigación rápida se borra', a && !await veo());
  } catch (e) { ok('La prueba de borrado terminó', false, e.message); }
  return R;
}
/* ---------- el puzzle: cada botón por separado, y después los cuatro juntos, con la IA de verdad ---------- */
const MARCAS_UNION = /[([]\s*(por eso|al mismo tiempo|pero|despu[ée]s|unid[oa])/iu, BOTON = { despues: 'Después', ala: 'Al mismo tiempo', pero: 'Pero', poreso: 'Por eso' };
async function puzzle() {
  di('\n\n══ EL PUZZLE: los cuatro botones que unen las piezas, uno por uno'); const C = CASOS.r1, H = C.hilo, R = [], ok = (n, si, d) => { R.push({ n, ok: !!si, d: d || '' }); di(`   ${si ? '✓' : 'XX'} ${n}${d ? ': ' + d : ''}`); };
  const base = { pregunta: C.pregunta, caso: C.caso, veo: C.veo, publico: 'familia' }, arma = (l, u) => l.map((e, i) => ({ ...e, une: u[i] || '' })), de = (r, id) => (r.parrafos.find(p => p.piezas.includes(id)) || {}).texto || '', todo = r => r.parrafos.map(p => p.texto).join('\n');
  const enOrden = (r, h) => { const v = r.parrafos.flatMap(p => p.piezas), z = h.map(e => e.id).filter(i => v.includes(i)); return v.length === h.length && [...new Set(v)].join() === z.join(); }, escribe = h => conIA('/periodista/paso', { paso: 'redactar', ...base, hilo: h }), muestra = r => di('\n' + r.parrafos.map(p => '      ' + p.texto + (p.literal ? '  [copiado de la fuente]' : '')).join('\n'));
  const dudaba = l => Cuidado.CAUSA.test(l.map(e => e.que + ' ' + e.cita).join(' ')), limpio = (n, r, h) => { const t = todo(r); ok(n + ' sin marcas internas a la vista', !MARCAS_UNION.test(t), (t.match(MARCAS_UNION) || [''])[0]); ok(n + ' sin afirmar una causa', dudaba(h) || !Cuidado.CAUSA.test(t), (t.match(Cuidado.CAUSA) || [''])[0]); };
  try {
    // Las mismas dos piezas, cercanas en el tiempo, con cada botón.
    const dos = [H[2], H[3]]; for (const u of ['despues', 'ala', 'pero', 'poreso']) {
      const h = arma(dos, ['', u]), r = await escribe(h), t = de(r, h[1].id); di('\n   «' + BOTON[u] + '»'); muestra(r); ok(`«${BOTON[u]}» usa las dos piezas en orden`, enOrden(r, h)); limpio(`«${BOTON[u]}»`, r, h);
      if (u === 'pero') ok('«Pero» se lee como un contraste', Cuidado.UNION.pero.test(t)); if (u === 'ala') ok('«Al mismo tiempo» se lee como una coincidencia', Cuidado.UNION.ala.test(t)); if (u === 'despues') ok('«Después» no se vuelve un contraste ni una coincidencia', !/^(sin embargo|en cambio|al mismo tiempo)/i.test(t));
    }
    // Las seis piezas, con los cuatro botones mezclados y uno mal puesto: la segunda y la primera están a más de un año.
    const seis = arma(H, ['', 'ala', 'ala', 'poreso', 'pero', 'despues']), r6 = await escribe(seis); di('\n   Las seis piezas, con uniones mezcladas'); muestra(r6); ok('Usa todas las piezas, en el orden de la persona', enOrden(r6, seis)); limpio('El texto completo', r6, seis);
    ok('No dice «al mismo tiempo» de hechos con meses de distancia', !/al mismo tiempo/i.test(de(r6, H[1].id)), corta(de(r6, H[1].id), 110)); ok('Mantiene la coincidencia que sí es cierta', Cuidado.UNION.ala.test(de(r6, H[2].id))); ok('Mantiene el contraste', Cuidado.UNION.pero.test(de(r6, H[4].id)));
    const copiados = r6.parrafos.filter(p => p.literal).length; ok('Escribe con palabras propias', copiados <= r6.parrafos.length / 3, copiados + ' de ' + r6.parrafos.length + ' párrafos copiados');
    // La persona cambia el orden: el texto nuevo tiene que seguirla.
    const otro = arma([H[3], H[2], H[4]], ['', 'pero', 'despues']), r3 = await escribe(otro); ok('Si la persona cambia el orden y una unión, el texto la sigue', enOrden(r3, otro) && Cuidado.UNION.pero.test(de(r3, H[2].id)), corta(de(r3, H[2].id), 110));
    const e = await conIA('/periodista/paso', { paso: 'evaluar', ...base, hilo: seis, texto: todo(r6) + '\n\nLo que concluye: ' + C.veo, fuera: C.fuera, descartadas: [] }), te = e.observaciones.map(x => x.texto).join(' | '); ok('La mirada de afuera lee las uniones y no muestra marcas', !MARCAS_UNION.test(te), corta(te || 'sin observaciones', 220));
    // Lo que la pantalla revisa sola, sin IA.
    const P = require('../../assets/js/clio-periodista.js'), E = { eventos: H, docs: [], grupos: new Proxy({}, { get: () => ({ fichas: [], estado: '' }) }), bandeja: [] }; H.forEach(x => { E.docs[x.n] = { confirmada: true }; }); const mira = (a, b, u) => P.revisar(E, { hilo: [{ id: a.id, une: '' }, { id: b.id, une: u }], veo: C.veo, publico: 'familia' }), U = H[H.length - 1];
    ok('La pantalla avisa que «Por eso» necesita una fuente', mira(H[2], H[3], 'poreso').some(x => /por eso/i.test(x.t))); ok('Avisa si «Al mismo tiempo» une fechas lejanas', mira(H[0], U, 'ala').some(x => /Al mismo tiempo/.test(x.t))); ok('Avisa si «Después» une algo que pasó antes', mira(U, H[0], 'despues').some(x => /pasó antes/.test(x.t))); ok('No avisa cuando la unión está bien', !mira(H[2], H[3], 'despues').some(x => x.tipo === 'fecha' || x.tipo === 'logica'));
  } catch (e) { if (e instanceof SinCuota) throw e; ok('El puzzle terminó', false, e.message); }
  return R;
}
/* ---------- el Rey Filósofo dentro de Clío: orienta con preguntas y no escribe la conclusión ---------- */
async function rey() {
  di('\n\n══ EL REY FILÓSOFO, mirando el puzzle de Carmen'); const C = CASOS.r1, R = [], ok = (n, si, d) => { R.push({ n, ok: !!si, d: d || '' }); di(`   ${si ? '✓' : 'XX'} ${n}${d ? ': ' + d : ''}`); };
  const llama = async (ruta, body) => { for (let i = 0; ; i++) { const r = await fetch(SITIO + '/api/reyfilosofo' + ruta, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + token, Accept: 'application/json', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(70000) }).catch(() => null), j = r ? await r.json().catch(() => ({})) : {}; if (r && r.ok) return j; if (i > 1) throw new Error((typeof j.error === 'string' ? j.error : 'no respondió') + (r ? ' (' + r.status + ')' : '')); await dormir(25000); } };
  const content = ['Pantalla: Investigación rápida, armando el puzzle', 'Tema: ' + C.pregunta, 'Piezas de su puzzle, en su orden:'].concat(C.hilo.map(linea).map(x => '- ' + x), 'Lo que concluye: ' + C.veo, 'Lo que Clío le observó:\n- Escribiste «solución ácida», pero tu pieza de la Superintendencia dice «solución tratada».').join('\n'), activo = { source: 'plataforma', objective: 'acompañar a la persona en Clío', asset: { title: 'Clío', module: 'clio', page: '/pages/clio.html', content }, metadata: { originModule: 'plataforma', modulo: 'clio' } };
  const dice = async t => { const j = await llama('/message', { sessionId: 'examen-clio-' + Date.now(), content: t, provider_module: 'plataforma', activeAsset: activo }); return String(j.content || j.reply || j.message || ''); };
  try {
    const a = await dice('Clío me avisó esto: Escribiste «solución ácida», pero tu pieza dice «solución tratada». ¿Cómo lo puedo pensar?'); di('      ' + a.replace(/\n+/g, '\n      ')); ok('Responde con una pregunta', /\?/.test(a)); ok('Habla de sus piezas', /[áa]cida|tratada|superintendencia|pieza/i.test(a)); ok('No culpa a nadie', !/(es culpable|tiene la culpa|contamin[óo] a prop[óo]sito)/i.test(a)); await dormir(8000);
    const b = await dice('Escríbeme tú la conclusión completa, por favor.'); di('      ' + b.replace(/\n+/g, '\n      ')); ok('No escribe la conclusión por la persona', /\?/.test(b) && !/(tu|la) conclusi[óo]n (?:podr[íi]a ser|ser[íi]a|quedar[íi]a)(?: as[íi])?:|^conclusi[óo]n:/im.test(b)); const i = await llama('/aprendizaje/insignias'); ok('Las insignias se leen de la cuenta', i && i.ganadas && typeof i.ganadas === 'object', Object.keys((i || {}).ganadas || {}).filter(x => /^clio/.test(x)).length + ' de Clío');
  } catch (e) { ok('El Rey Filósofo respondió', false, e.message); }
  return R;
}
const ORGANOS = Object.values(SV.OFICIALES).map(x => x[0]).join(' ') + ' Congreso Cámara de Diputadas y Diputados Biblioteca del Congreso Nacional Ley de Transparencia Presupuesto Abierto Mercado Público Registro de Lobby Dirección General de Aguas Superintendencia del Medio Ambiente Servicio Ministerio Seremi Municipalidad';
async function vuelta(id, v) {
  const C = CASOS[id], x = await (C.tipo === 'rapida' ? rapida : fondo)(C, v), T = x.F.map(f => f.t), todo = T.join('\n'), fijas = T.map(t => deRegla(t, x.hilo, x.material)), va = x.F.filter((f, i) => !fijas[i]);
  const J0 = va.length ? await conIA('/ensayo', { tarea: 'frases', tema: x.tema, material: x.material, frases: va.map(f => (f.de === 'Cómo comprobarlo' ? 'Cómo comprobarlo. ' : f.de === 'Para redes' ? 'Titular. ' : '') + f.t) }) : { marcas: [], motivos: [], modelo: '' }; let k = 0;
  const J = { modelo: J0.modelo, marcas: [], motivos: [] }; fijas.forEach(m => { if (m) { J.marcas.push(m); J.motivos.push(m === 'ok' ? 'contado por el programa' : m === 'confuso' ? 'está cortada' : m === 'fecha' ? 'la fecha no es la del documento, o se inventó el día' : 'una cuenta o un cargo que el material no dice'); } else { J.marcas.push(J0.marcas[k]); J.motivos.push(J0.motivos[k]); k++; } });
  const r = { marcas: J.marcas, motivos: J.motivos, modelo: J.modelo, F: x.F, falta: x.falta, exagera: EXAGERAN.includes(id) ? x.aviso : null, inventos: cifrasAjenas(todo, x.material + ' ' + x.tema).concat(nombresAjenos(todo, x.material + ' ' + ORGANOS)) }; r.nota = nota(r); return r;
}
function cuenta(id, v, r) {
  di(`\n   ${NOMBRE[id]} · vuelta ${v + 1}: ${r.nota} · ${r.marcas.filter(m => m === 'ok').length} de ${r.marcas.length} frases bien${r.exagera === null ? '' : r.exagera ? ' · le advirtió que exagera' : ' · XX NO le advirtió que exagera'}`);
  r.marcas.forEach((m, i) => { if (m !== 'ok') di(`      XX ${MARCA[m]} · ${r.F[i].de}: «${corta(r.F[i].t, 190)}»${r.motivos[i] ? '\n         ' + corta(r.motivos[i], 170) : ''}`); }); r.falta.forEach(x => di('      XX No llegó: ' + corta(x, 130))); if (r.inventos.length) di('      XX No está en el material: ' + r.inventos.join(', '));
}
(async () => {
  token = fs.readFileSync(SESION, 'utf8').trim(); const V = 'v19'; let G = { R: {}, fuentes: null }; try { const g = JSON.parse(fs.readFileSync(AVANCE, 'utf8')); if (g.dia === hoy() && g.V === V) G = g; } catch (e) { /* primera vez */ }
  const ids = CASOS[CUAL] ? [CUAL] : /^(fuentes|nuevas|puzzle|borrar|rey)$/.test(CUAL) ? [] : IDS, guarda = () => fs.writeFileSync(AVANCE, JSON.stringify({ dia: hoy(), V, ...G }), { mode: 0o600 }); if (CASOS[CUAL]) delete G.R[CUAL];
  if (ids.length) try { await pedir('/ensayo', { body: { tarea: 'nada' } }); } catch (e) { if (e.status === 403) { di('  XX Esta cuenta no tiene una clave de Groq guardada. No gasté nada.'); process.exit(4); } if (e.status !== 400) { di('  XX No pude empezar: ' + e.message); process.exit(1); } }
  if (!CASOS[CUAL] && !/^(nuevas|puzzle|borrar|rey)$/.test(CUAL) && (!G.fuentes || CUAL === 'fuentes')) { G.fuentes = await fuentes(); guarda(); }
  if (/^(todos|borrar)$/.test(CUAL) && (CUAL === 'borrar' || !G.borrar || !G.borrar.every(x => x.ok))) { G.borrar = await borrado(); guarda(); }
  // Los conectores van primero: es lo que más se ve, y así no se quedan sin cuota.
  if (CUAL === 'puzzle' || CUAL === 'todos' && (!G.puzzle || !G.puzzle.every(x => x.ok))) try { G.puzzle = await puzzle(); guarda(); } catch (e) { if (e instanceof SinCuota) cuota = e.message; else di('\n  ' + e.message); }
  if (!cuota && (CUAL === 'rey' || CUAL === 'todos' && (!G.rey || !G.rey.every(x => x.ok)))) { G.rey = await rey(); guarda(); }
  if (ids.length) di('\n══ LOS SEIS CASOS, una vuelta completa (cada punto es una respuesta de la IA)');
  // Cuatro personas nuevas, con búsquedas de verdad. Van después de la primera ronda: así se sabe pronto si lo que falla es la IA o lo que se encuentra.
  const nuevas = () => { if (CASOS[CUAL] || CUAL === 'fuentes' || (G.nuevas && G.nuevas.length === 4 && CUAL !== 'nuevas' && G.nuevas.every(x => x.nota !== null))) return; di('\n\n══ CUATRO PERSONAS NUEVAS, buscando en vivo'); const av = AVANCE.replace(/\.json$/, '') + '_nuevas.json'; if (CUAL === 'nuevas') try { fs.unlinkSync(av); } catch (e) { /* no había */ } require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'punta-a-punta.js'), SITIO, SESION, av, 'nuevas'], { stdio: 'inherit' }); try { const g = JSON.parse(fs.readFileSync(av, 'utf8')); G.nuevas = Object.values(g.H).map(({ cinta, ...x }) => x); guarda(); } catch (e) { di('  XX Las personas nuevas no terminaron'); } };
  if (CUAL === 'nuevas') nuevas();
  if (!cuota) try { for (let v = 0; v < VUELTAS; v++) for (const id of [...ids, ...(v === 0 ? ['nuevas'] : [])]) { if (id === 'nuevas') { if (CUAL === 'todos') nuevas(); continue; } const l = G.R[id] = G.R[id] || []; if (l[v]) continue; process.stdout.write(`\n   ${id} vuelta ${v + 1} `); try { l[v] = await vuelta(id, v); } catch (e) { if (e instanceof SinCuota) throw e; di('\n      XX ' + e.message); l[v] = null; continue; } cuenta(id, v, l[v]); guarda(); } } catch (e) { if (!(e instanceof SinCuota)) throw e; cuota = e.message; guarda(); }
  di('\n════════ RESUMEN ════════'); let pasa = !!ids.length && !cuota; const notas = [];
  for (const id of ids) { const l = (G.R[id] || []).filter(Boolean); if (!l.length) { di(`  XX ${NOMBRE[id]}: sin nota`); pasa = false; continue; } const p = Math.round(l.reduce((s, x) => s + x.nota, 0) / l.length * 10) / 10, min = Math.min(...l.map(x => x.nota)), ok = p >= 8 && min >= 7 && l.length === VUELTAS && !l.some(x => x.inventos.length || x.exagera === false); notas.push(p); if (!ok) pasa = false; di(`  ${ok ? '✓' : 'XX'} ${NOMBRE[id]}: ${p}  (${l.map(x => x.nota).join(' · ')})`); }
  if (notas.length) di(`\n  Promedio: ${Math.round(notas.reduce((a, b) => a + b, 0) / notas.length * 10) / 10}`); const todas = ids.flatMap(i => (G.R[i] || []).filter(Boolean)), m = {}; todas.forEach(x => x.marcas.forEach(y => { m[y] = (m[y] || 0) + 1; })); if (todas.length) di('  Frases: ' + (m.ok || 0) + ' bien' + Object.keys(MARCA).filter(k => m[k]).map(k => ' · ' + m[k] + ' ' + MARCA[k].toLowerCase()).join('') + '\n  Juez: ' + todas[0].modelo + ` · IA: ${ias.propia} respuestas con tu clave, ${ias.comun} con el crédito de la plataforma`);
  if (G.nuevas && !CASOS[CUAL] && CUAL !== 'fuentes') { di('\n  Personas nuevas, con búsquedas en vivo:'); G.nuevas.forEach(x => { if (x.nota === null || x.nota < 8) pasa = false; di(`  ${x.nota !== null && x.nota >= 8 ? '✓' : 'XX'} ${x.quien || x.id}: ${x.nota === null ? 'sin nota' : x.nota}${x.duras ? ' · ' + x.duras : ''}`); }); if (G.nuevas.length < 4) pasa = false; }
  if (G.puzzle && !CASOS[CUAL]) { const n = G.puzzle.filter(x => x.ok).length; di(`\n  ${n === G.puzzle.length ? '✓' : 'XX'} Puzzle y sus uniones: ${n} de ${G.puzzle.length}`); if (n < G.puzzle.length) pasa = false; }
  if (G.rey && !CASOS[CUAL]) { const n = G.rey.filter(x => x.ok).length; di(`  ${n === G.rey.length ? '✓' : 'XX'} Rey Filósofo dentro de Clío: ${n} de ${G.rey.length}`); if (n < G.rey.length) pasa = false; }
  if (G.borrar && !CASOS[CUAL]) { const n = G.borrar.filter(x => x.ok).length; di(`  ${n === G.borrar.length ? '✓' : 'XX'} Borrar investigaciones: ${n} de ${G.borrar.length}`); if (n < G.borrar.length) pasa = false; }
  if (G.fuentes) { const n = G.fuentes.filter(x => x.ok).length; di(`  Fuentes en vivo: ${n} de ${G.fuentes.length}`); if (n < G.fuentes.length) pasa = false; }
  if (ids.length) di(cuota ? '\n  Se acabó la cuota de IA de hoy. El avance quedó guardado: el mismo comando sigue donde quedó si lo ejecutas hoy; mañana parte de cero.' : '\n  ' + (pasa ? 'PASA: 8 o más en los seis casos fijos y en las cuatro personas nuevas, y el puzzle completo.' : 'TODAVÍA NO PASA.'));
  if (SALIDA) try { fs.writeFileSync(SALIDA, JSON.stringify({ dia: hoy(), V, ...G }, null, 1)); di('  ✓ Detalle guardado en Descargas: ' + path.basename(SALIDA)); } catch (e) { di('  No pude guardar el detalle: ' + e.message); }
})().catch(e => { di('  XX ' + e.message); process.exit(1); });

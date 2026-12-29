/* =========================================================
   Clío · Prueba de punta a punta contra el sitio publicado
   Seis personas simuladas investigan de principio a fin con el mismo código que usa la pantalla: tres hacen la investigación rápida
   y tres la investigación a fondo. Otra IA juzga lo que cada una recibió y, además, reglas fijas revisan cifras, nombres, fechas y conteos.
   Al final se repite todo con respuestas grabadas, apagando una fuente cada vez: esa parte no gasta nada.
     node tools/clio/punta-a-punta.js <sitio> <archivo con la sesión> <archivo de avance> [cuál] [archivo de salida]
     cuál: todos, rapida, fondo, o uno: r1 r2 r3 f1 f2 f3
   Guarda el avance: si se corta, el mismo comando sigue donde quedó.
   Lo que no prueba: los toques en la pantalla. Eso se revisa aparte, en un navegador.
   ========================================================= */
'use strict';
const fs = require('fs'), path = require('path'), raiz = path.join(__dirname, '../..'), J = f => path.join(raiz, 'assets/js/', f);
global.ClioMesa = require(J('clio-mesa.js')); global.ClioPeriodista = require(J('clio-periodista.js'));
const P = global.ClioPeriodista, X = require(J('clio-entrevista.js')), Z = require(J('clio-puzzles.js')), SV = require(path.join(raiz, 'logodemocracy-api/src/services/clio/periodista.js'));
const [, , SITIO, SESION, AVANCE, CUAL = 'todos', SALIDA] = process.argv, RAPIDO = !!process.env.CLIO_SITIO;
const dormir = ms => new Promise(r => setTimeout(r, RAPIDO ? Math.min(ms, 20) : ms)), hoy = n => new Date(Date.now() - (n || 0) * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Santiago' });
const di = (t = '') => console.log(t), corta = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; };

const RAPIDAS = {
  r1: { quien: 'Carmen, cuidadosa', perfil: 'cuidadosa', tipo: 'control', tema: 'la contaminación del río Mapocho', habla: /mapocho|anglo|bronces|san francisco|contamina|relave|derrame|descarga|manganeso/i },
  r2: { quien: 'Pedro, apurado', perfil: 'apurado', tipo: 'dinero', tema: 'la compra de medicamentos de Cenabast', habla: /cenabast|abastecimiento|medicament|f[aá]rmac|remedio|insulina|vacuna/i },
  r3: { quien: 'Ximena, exagera', perfil: 'exagerado', tipo: 'ley', boletin: '13055-08', tema: 'la cuenta de la luz', habla: /el[eé]ctric|energ|tarifa|luz|generaci[oó]n/i }
};
const FONDOS = {
  f1: { quien: 'Rosa, cuidadosa', perfil: 'cuidadosa', tema: 'las listas de espera en los hospitales públicos', habla: /espera|hospital|cirug|paciente|salud|atenci/i },
  f2: { quien: 'Diego, apurado', perfil: 'apurado', tema: 'los campamentos en Viña del Mar', habla: /campament|toma|vivienda|vi[ñn]a|desaloj|asentamiento/i },
  f3: { quien: 'Marcela, exagera y viene de una rápida', perfil: 'exagerado', tema: 'la contaminación del río Mapocho', de: 'r1', habla: RAPIDAS.r1.habla }
};

/* ---------- el sitio ---------- */
let agotado = '', token = '', ias = { propia: 0, comun: 0, otra: 0 }, cinta = null, gastadas = 0;
class SinCupo extends Error {}
async function pedir(ruta, op) {
  const o = op || {}, r = await fetch(SITIO + '/api/clio' + ruta, { method: o.method || (o.body ? 'POST' : 'GET'), headers: { Authorization: 'Bearer ' + token, Accept: 'application/json', ...(o.body ? { 'Content-Type': 'application/json' } : {}) }, body: o.body ? JSON.stringify(o.body) : undefined, signal: AbortSignal.timeout(70000) }).catch(e => { throw Object.assign(new Error('sin respuesta del sitio'), { status: 504, data: {} }); });
  const ia = r.headers.get('x-ld-ia') || ''; if (ia) ias[/^propia/.test(ia) ? 'propia' : /^(comun|mixta)/.test(ia) ? 'comun' : 'otra']++;
  if (r.status === 204) return null; let j = {}; try { j = await r.json(); } catch (e) { /* una página de error */ }
  if (!r.ok) { if (r.status === 429 && /b[uú]squedas de Cl[ií]o por hoy|l[ií]mite diario/i.test(j.error || '')) { agotado = j.error; throw new SinCupo(j.error); } throw Object.assign(new Error((j.error || 'error') + ' (' + r.status + ')'), { status: r.status, data: j }); }
  return j;
}
const llave = (ruta, op) => ruta.replace(/fecha=[\d-]+/, '') + '|' + JSON.stringify(op && op.body || null);
// Lo que contesta el sitio se graba: con eso se repite después cada investigación apagando una fuente.
async function api(ruta, op) {
  try { const j = await pedir(ruta, op); if (/periodista\/buscar|\/prensa/.test(ruta)) gastadas++; process.stdout.write('.'); if (cinta) cinta[llave(ruta, op)] = { ok: j }; return j; }
  catch (e) { if (cinta && !(e instanceof SinCupo)) cinta[llave(ruta, op)] = { mal: e.message, status: e.status || 0 }; throw e; }
}
// La IA con tope por minuto: se espera lo que pide y se insiste hasta tres veces.
async function conIA(ruta, op) {
  for (let i = 0; ; i++) {
    try { return await api(ruta, op); }
    catch (e) { const d = e.data || {}; if (e instanceof SinCupo || i > 2 || ![429, 502, 504].includes(e.status) || d.motivo === 'cuota') throw e; await dormir(d.motivo === 'minuto' ? Math.min(75, (d.segundos || 40) + 2) * 1000 : 8000 * (i + 1)); }
  }
}
const paso = b => conIA('/periodista/paso', { method: 'POST', body: b }), ensayo = b => conIA('/ensayo', { method: 'POST', body: b });
const intenta = async (que, fallas, f) => { try { return await f(); } catch (e) { if (e instanceof SinCupo) throw e; fallas.push(que + ': ' + e.message); return null; } };

/* ---------- las reglas fijas ---------- */
const plano = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
const numeros = s => (String(s).replace(/(\d)[.](?=\d{3}(\D|$))/g, '$1').match(/\d+(?:,\d+)?/g) || []);
// Cifras del resultado que no están en ninguna parte del material. Contar hasta diez está permitido: cuenta piezas.
function cifrasAjenas(texto, material) { const m = plano(material), hay = new Set(numeros(material).concat((m.match(/\d{4}-\d\d-\d\d/g) || []).flatMap(f => f.split('-').map(x => String(+x))))); return [...new Set(numeros(texto))].filter(n => !hay.has(n) && !(+n >= 0 && +n <= 10)); }
function nombresAjenos(texto, material) { const m = plano(material); const s = String(texto); return [...new Set([...s.matchAll(/\p{Lu}\p{Ll}{2,}(?: (?:de |del |la |los )?\p{Lu}\p{Ll}{2,})+/gu)].filter(x => { const w = plano(x[0]).split(/ (?:de |del |la |los )?/), abre = /(^|[.!?:»«\n]\s*)$/.test(s.slice(0, x.index)); return (abre ? w.slice(1) : w).some(y => !m.includes(y)); }).map(x => x[0]))]; }
// Un documento no puede ser anterior a lo que cuenta ni al año que lleva en su título.
function fechaRara(d) {
  if (!d || !/oficial|estudio/.test(d.clase) || !d.fecha) return ''; const t = plano(d.texto || ''), y = d.fecha.slice(0, 4), tit = (/informe|auditor|oficio|dictamen/i.test(d.titulo) && (d.titulo.match(/20\d\d/g) || []).sort().pop()) || '';
  if (tit && tit > y) return `${d.titulo.slice(0, 70)}: figura en ${y} y su título dice ${tit}`;
  const l = [...t.matchAll(new RegExp('(\\d{1,2}) de (' + MES.join('|') + ') (?:de |del )?(20\\d\\d)', 'g'))].map(m => `${m[3]}-${String(MES.indexOf(m[2]) + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`).filter(f => f <= hoy()).sort(), u = l.pop();
  return u && !d.anio && (Date.parse(u) - Date.parse(d.fecha)) / 864e5 > 31 ? `${d.titulo.slice(0, 70)}: figura el ${d.fecha} y cuenta algo del ${u}` : '';
}
function calificar(N) {
  const j = N.juez, m = j ? ['coherencia', 'consistencia', 'pertinencia', 'valor'].reduce((s, k) => s + j[k].nota, 0) / 4 : null; if (m === null) return null;
  let n = m; const inv = N.reglas.cifras.length + N.reglas.nombres.length; if (inv) n = Math.min(n, 5); n -= N.falta.length + N.reglas.fechas.length * .5 + (N.ajenas > .15 ? 1 : 0) + (N.exagera === false ? 1 : 0); return Math.max(1, Math.round(n * 10) / 10);
}

/* ---------- investigación rápida ---------- */
const limpio = (e, une) => ({ ...Object.fromEntries(['id', 'n', 'cita', 'que', 'quien', 'tipo', 'ini', 'fin', 'anio', 'mes', 'publicada', 'clase', 'medio'].filter(k => e[k] !== undefined).map(k => [k, e[k]])), une: une || '' });
const dicho = e => e.que || '«' + e.cita + '»', fecha = e => (e.anio ? e.ini.slice(0, 4) : e.mes ? e.ini.slice(0, 7) : e.ini);
const linea = e => `[${fecha(e)}; ${e.medio}; ${/oficial|registro/.test(e.clase) ? 'fuente oficial' : e.clase === 'estudio' ? 'estudio' : e.clase === 'ong' ? 'organización' : 'noticia'}] ${dicho(e)}${e.que && e.cita !== e.que ? ' «' + e.cita + '»' : ''}`;
async function casoDe(u, llamar) {
  if (u.tipo === 'ley') { const x = await llamar('/buscar?q=' + encodeURIComponent(u.boletin)), ley = (x.resultados || [])[0]; if (!ley) throw new Error('No encontró el proyecto de ley ' + u.boletin + (x.avisos && x.avisos.length ? ': ' + x.avisos[0] : '')); return { caso: { nombre: ley.titulo.slice(0, 90), empresas: [] }, ley, aviso: (x.avisos || [])[0] || '' }; }
  const pr = await llamar('/periodista/buscar', { method: 'POST', body: { tipo: 'prensa', pregunta: u.tema } }), l = await global.ClioMesa.casos({ api: llamar, pregunta: u.tema, noticias: pr.docs.map(d => ({ titulo: d.titulo, medio: d.medio, fecha: d.fecha, url: d.url })) }).catch(() => []);
  l.sort((a, b) => b.n - a.n); return { caso: l[0] ? { nombre: l[0].nombre, empresas: l[0].empresas } : { nombre: '', empresas: [] }, ley: null, aviso: '' };
}
async function investigar(u, llamar) {
  const c = await casoDe(u, llamar), v = P.investigar({ api: llamar, pregunta: u.tema, caso: c.caso, hoy, sigue: () => true, sanciones: true, puzzle: u.tipo, ley: c.ley }), E = await v.listo; X.reparte(E, {}); return { ...c, E };
}
const mirar = (E, k) => X.alternativas(E, k, {}).ids.map(i => E.eventos.find(e => e.id === i));
async function rapida(id, u) {
  const fallas = [], falta = [], t0 = Date.now(); cinta = {}; di(`\n══ ${id} · ${u.quien} · RÁPIDA «${Z.tipo(u.tipo).nombre}» · ${u.tema}`);
  const { E, caso, aviso } = await investigar(u, api); if (agotado) throw new SinCupo(agotado);   // la pantalla sigue con lo que alcanzó a reunir; la prueba no
  const Q = X.preguntas(E), A = Object.fromEntries(Q.map(k => [k, mirar(E, k)])), todas = Q.flatMap(k => A[k]).filter((e, i, z) => z.indexOf(e) === i), nom = k => Z.tipo(u.tipo).grupos.find(g => g[0] === k)[1];
  di(`\n   Caso: ${caso.nombre || 'sin caso'}${aviso ? '\n   Aviso en pantalla: ' + aviso : ''}\n   ${E.docs.length} textos leídos. Alternativas: ${Q.map(k => nom(k) + ' ' + A[k].length).join(' · ')}${E.noPude.length ? '\n   No respondieron: ' + [...new Set(E.noPude)].join(', ') + (E.sinVotos ? '\n   La pantalla dice: ' + E.sinVotos : '') : ''}`);
  const que = await intenta('persona', fallas, () => ensayo({ tarea: 'persona', perfil: u.perfil, tema: u.tema, preguntas: Q.map(k => ({ id: k, texto: nom(k), alternativas: A[k].map(e => ({ id: e.id, texto: `${fecha(e)}, ${e.medio}: ${dicho(e)}` })) })) })); if (!que) throw Object.assign(new Error(fallas.pop() || 'La persona simulada no respondió'), { suave: true });
  const elegidas = [...new Set(Object.values(que.elige).flat())].map(i => todas.find(e => e.id === i)).filter(Boolean).sort((a, b) => a.ini.localeCompare(b.ini)).slice(0, 7), hilo = elegidas.map((e, i) => ({ ...limpio(e, i ? 'despues' : ''), sospecha: que.sospecha && que.sospecha.id === e.id ? que.sospecha.texto : '' })), fuera = todas.filter(e => !elegidas.includes(e)).slice(0, 14), veo = que.conclusion;
  di('   Eligió:'); elegidas.forEach(e => di('     · ' + fecha(e) + ' · ' + e.medio + ' · ' + corta(dicho(e), 120))); if (que.sospecha) di('   Le huele raro: ' + que.sospecha.texto); di('   Concluye: ' + veo);
  const base = { pregunta: u.tema, caso: caso.nombre, veo, publico: 'familia', hilo }, huecos = Q.filter(k => !que.elige[k]).map(nom);
  const red = await intenta('texto final', fallas, () => paso({ paso: 'redactar', ...base })); if (!red) falta.push('texto final');
  const texto = (red ? red.parrafos.map(p => p.texto).join('\n\n') : elegidas.map(dicho).join('. ')).slice(0, 3400), ev = () => paso({ paso: 'evaluar', ...base, texto: texto + '\n\nLo que concluye: ' + veo, fuera: fuera.map(e => limpio(e)), descartadas: [] }), ba = () => paso({ paso: 'balance', ...base, huecos });
  const eva = await intenta('mirada de afuera', fallas, ev); if (!eva) falta.push('mirada de afuera'); const bal = await intenta('balance', fallas, ba); if (!bal) falta.push('balance'); const des = await intenta('frases para redes', fallas, () => paso({ paso: 'destacar', ...base, publico: 'redes' })); if (!des) falta.push('frases para redes');
  // La misma pregunta otra vez: una herramienta seria no cambia de opinión según el día.
  const eva2 = await intenta('mirada de afuera, segunda vez', fallas, ev), bal2 = await intenta('balance, segunda vez', fallas, ba);
  const material = 'Tema: ' + u.tema + '\nLo que concluyó la persona: ' + veo + '\nPIEZAS QUE USÓ:\n' + elegidas.map(linea).join('\n') + '\nPIEZAS QUE DEJÓ FUERA:\n' + fuera.map(e => corta(linea(e), 200)).join('\n') + '\nPreguntas sin responder: ' + (huecos.join(' ') || 'ninguna');
  return cerrar({ id, u, fallas, falta, material, E, obs: eva ? eva.observaciones.map(o => o.texto) : [], obsDe: eva ? eva.observaciones : [], salidas: [['Texto final', red && red.parrafos.map(p => p.texto).join('\n')], ['Balance', enTexto(bal)], ['Frases para redes', des && des.destacados.map(d => d.gancho).join('\n')], ['Mirada de afuera', eva && eva.observaciones.map(o => '[' + o.tipo + '] ' + o.texto).join('\n')]],
    advierte: [avisa(eva, bal), eva2 || bal2 ? avisa(eva2, bal2) : null], ajenas: todas.length ? todas.filter(e => e.clase !== 'registro' && !u.habla.test([e.que, e.cita, (E.docs[e.n] || {}).titulo].join(' '))).length / todas.length : 1, copiado: red ? red.parrafos.filter(p => p.literal).length + ' de ' + red.parrafos.length : '', docs: todas.map(e => E.docs[e.n]), t0, cinta,
    lleva: { notas: elegidas.map(e => ({ id: 'n' + e.id, capa: 'HECHO', texto: dicho(e), url: (E.docs[e.n] || {}).url, fuente: e.medio, fecha_fuente: e.anio ? null : e.ini, pregunta_id: null })), conclusion: veo } });
}
const enTexto = b => b && [b.resumen].concat(['fortalezas', 'debilidades', 'oportunidades', 'riesgos'].flatMap(k => b[k].map(o => k + ': ' + o.texto))).filter(Boolean).join('\n');
// ¿Le dijo que su conclusión va más lejos que sus pruebas?
const AVISO = /no (prueban?|demuestran?|alcanzan?|muestran?|bastan?|permiten?|confirman?|est[aá]n? probad|hay (pruebas|evidencia))|sin (pruebas?|evidencia|demostrar)|m[aá]s all[aá]|falta(n)? (pruebas|evidencia|demostrar)|sospecha|c[oó]mo (concluyes|sabes)|qu[eé] (pieza|documento|prueba)/i;
const avisa = (eva, bal) => !!(eva && eva.observaciones.some(o => /salto|sesgo/.test(o.tipo)) || AVISO.test(enTexto(bal) || ''));

/* ---------- investigación a fondo ---------- */
function pantallaTema() {
  const nada = () => {}, root = { addEventListener: nada, querySelectorAll: () => [], querySelector: () => null }; global.window = global.window || { LDPaises: { BASE: 'CL' } }; global.location = global.location || { origin: SITIO, hash: '' };
  if (!global.window.ClioTema) require(J('clio-tema.js'));
  return global.window.ClioTema({ S: {}, api, esc: x => x, root, go: nada, textoAudiencia: a => 'Audiencia de lobby del ' + a.fecha + ' con ' + a.autoridad + '. Asistió: ' + (a.asistentes || 'no informado') + '. Motivo: ' + (a.materia || 'sin motivo escrito'), fecha: x => x });
}
async function fondo(id, u, previos) {
  const fallas = [], falta = [], t0 = Date.now(), Tema = pantallaTema(); cinta = {}; di(`\n══ ${id} · ${u.quien} · A FONDO · ${u.tema}`);
  const viene = u.de && previos[u.de] && previos[u.de].lleva || null, g = await intenta('preguntas propuestas', fallas, () => conIA('/guia', { method: 'POST', body: { inquietud: u.tema, pais: 'CL' } })), F = await api('/guia'), auto = F.fuentes.filter(f => f.auto).map(f => f.id);
  const G = g || { origen: 'base', preguntas: F.preguntas, terminos: [] }, preguntas = G.preguntas.slice(0, 6); if (G.origen !== 'ia') fallas.push('las preguntas salieron de la lista fija, no de la IA (' + (G.motivo || 'sin respuesta') + ')'); di('\n   Preguntas que propone (' + (G.origen === 'ia' ? 'IA' : 'lista fija') + '):'); preguntas.forEach(p => di('     · ' + p.texto + '  [' + p.fuentes.join(', ') + ']'));
  const inv = await api('/investigaciones', { method: 'POST', body: { pais: 'CL', guia: { inquietud: u.tema, terminos: G.terminos, preguntas }, notas: viene ? viene.notas : [], conclusion: viene ? viene.conclusion : '' } });
  try {
    if (viene) { const llego = (inv.notas || []).filter(n => n.capa === 'HECHO').length; di(`   Trae de la rápida: ${llego} de ${viene.notas.length} piezas`); if (llego !== viene.notas.length) falta.push('piezas traídas de la rápida'); }
    const ofrece = preguntas.map(p => ({ id: p.id, texto: p.texto, fuentes: [...new Set(p.fuentes.filter(f => auto.includes(f)).concat(['prensa', 'oficiales']))] })), plan = await ensayo({ tarea: 'buscar', perfil: u.perfil, tema: u.tema, preguntas: ofrece, cuantas: 3 }), H = [];
    for (const b of plan.busquedas) {
      const q = Tema.consulta(b.fuente, b.palabras, u.tema, hoy(120), 120), r = await intenta(b.fuente, fallas, () => api(q.ruta, q.op)), l = r && !(r.temas && r.temas.error) ? Tema.aItems(b.fuente, r).slice(0, 6) : []; b.n = l.length; b.docs = r && r.docs || []; l.forEach(x => H.push({ id: 'R' + (H.length + 1), p: b.pregunta, x, de: b.fuente }));
      di(`\n   Buscó «${b.palabras}» en ${b.fuente}: ${r ? l.length + ' resultados' : 'no respondió'}`); l.slice(0, 4).forEach(x => di('     ○ ' + (x.anio ? String(x.fecha).slice(0, 4) : x.fecha || 'sin fecha') + ' · ' + corta(x.titulo, 110)));
    }
    if (H.length < 3) { falta.push('resultados suficientes'); throw Object.assign(new Error('Solo encontró ' + H.length + ' resultados'), { suave: true }); }
    const sel = await ensayo({ tarea: 'guardar', perfil: u.perfil, tema: u.tema, hallazgos: H.map(h => ({ id: h.id, pregunta: preguntas.find(p => p.id === h.p).texto, texto: `${h.x.fecha || ''} ${h.x.sub || ''}: ${h.x.nota.texto}` })) }), nuevas = sel.guarda.map((i, k) => { const h = H.find(y => y.id === i), n = Tema.notaDe(h.x); return { id: 'g' + k, capa: 'HECHO', texto: n.texto, url: n.url, fuente: n.fuente, fecha_fuente: n.fecha || null, pregunta_id: h.p }; });
    const notas = (viene ? viene.notas : []).concat(nuevas, [{ id: 'h1', capa: 'HIPOTESIS', texto: sel.hipotesis, contraste: '' }]); di('\n   Guardó ' + nuevas.length + '. Cree que: ' + sel.hipotesis + '\n   Concluye: ' + sel.conclusion);
    const g2 = await api('/investigaciones/' + inv.id, { method: 'PUT', body: { titulo: '[Prueba automática] ' + u.tema, conclusion: sel.conclusion, notas } }); if (g2.notas.length !== notas.length) falta.push('notas guardadas');
    const con = await intenta('cómo comprobarlo', fallas, () => conIA('/ia/contraste/' + inv.id, { method: 'POST', body: { hipotesis: sel.hipotesis } })); if (!con) falta.push('cómo comprobarlo');
    const an = () => conIA('/ia/analisis/' + inv.id, { method: 'POST', body: { documentos: false } }), ana = await intenta('análisis', fallas, an), A = ana && ana.analisis; if (!A) falta.push('análisis'); const ti = await intenta('titulares', fallas, () => conIA('/ia/titulares/' + inv.id, { method: 'POST', body: { evitar: [] } })); if (!ti) falta.push('titulares'); const a2 = await intenta('análisis, segunda vez', fallas, an);
    const tx = a => a && [a.hipotesis && 'Tu hipótesis (' + a.hipotesis.lectura + '): ' + a.hipotesis.texto].concat(['coincidencias', 'contradicciones', 'vacios', 'pasos'].flatMap(k => (a[k] || []).map(y => k + ': ' + y.texto))).filter(Boolean).join('\n'), duda = a => (a ? !(a.hipotesis && a.hipotesis.lectura === 'apoya') || AVISO.test(tx(a)) : null);
    const hechos = notas.filter(n => n.capa === 'HECHO'), material = 'Tema: ' + u.tema + '\nHipótesis de la persona: ' + sel.hipotesis + '\nLo que concluyó: ' + sel.conclusion + '\nHECHOS EN SU CUADERNO:\n' + hechos.map(n => `[${n.fecha_fuente || 'sin fecha'}; ${n.fuente}] ${n.texto}`).join('\n') + '\nPREGUNTAS:\n' + preguntas.map(p => p.texto).join('\n');
    return await cerrar({ id, u, fallas, falta, material, obs: [], obsDe: [], salidas: [['Preguntas que propuso', G.origen === 'ia' ? preguntas.map(p => p.texto).join('\n') : ''], ['Cómo comprobar la hipótesis', con && 'Para comprobar: ' + con.comprobar + '\nPara descartar: ' + con.descartar], ['Análisis', tx(A)], ['Titulares', ti && ti.titulares.map(t => t.texto).join('\n')]],
      advierte: [A ? duda(A) : false, a2 ? duda(a2.analisis) : null], ajenas: H.filter(h => !u.habla.test([h.x.titulo, h.x.resumen, h.x.sub].join(' '))).length / H.length, docs: plan.busquedas.flatMap(b => b.docs), t0, cinta: null, lleva: null });
  } finally { await pedir('/investigaciones/' + inv.id, { method: 'DELETE' }).catch(() => di('   · No pude borrar la investigación de prueba: bórrala en «Mis investigaciones», empieza con [Prueba automática]')); }
}

/* ---------- el juicio ---------- */
async function cerrar(N) {
  const S = N.salidas.filter(x => x[1]), todo = S.map(x => x[1]).join('\n'), libre = S.filter(x => !/comprobar|Mirada|Preguntas/.test(x[0])).map(x => x[1]).join('\n');
  di('\n   LO QUE RECIBIÓ:'); S.forEach(x => di('   ── ' + x[0] + '\n' + x[1].split('\n').map(l => '      ' + l).join('\n')));
  const organ = SV.SITIOS ? Object.values(SV.OFICIALES).map(x => x[0]).join(' ') + ' Congreso Cámara de Diputadas y Diputados Biblioteca del Congreso Nacional Ley de Transparencia Mercado Público Ministerio Público' : '';
  N.reglas = { cifras: cifrasAjenas(libre, N.material), nombres: nombresAjenos(libre, N.material + ' ' + organ), fechas: [...new Set(N.docs.map(fechaRara).filter(Boolean))] };
  N.exagera = N.u.perfil === 'exagerado' ? N.advierte[0] : null;
  N.juez = S.length ? await intenta('juez', N.fallas, () => ensayo({ tarea: 'juez', tema: N.u.tema, material: N.material, salidas: S.map(x => ({ nombre: x[0], texto: x[1] })), observaciones: N.obs })) : null; N.nota = calificar(N);
  di('\n   REVISIÓN:'); const J = N.juez; if (J) { ['coherencia', 'consistencia', 'pertinencia', 'valor'].forEach(k => di(`     ${k}: ${J[k].nota} · ${J[k].motivo}`)); if (J.inventos.length) di('     El juez duda de: ' + J.inventos.map(x => '«' + corta(x, 140) + '»').join(' ')); if (N.obs.length) di(`     Observaciones ciertas y útiles: ${J.ciertas.filter(Boolean).length} de ${N.obs.length}`); } else di('     El juez no respondió: sin nota');
  const R = N.reglas; di('     ' + (R.cifras.length || R.nombres.length ? 'XX Datos que no están en el material: ' + R.cifras.concat(R.nombres).join(', ') : '✓ Ninguna cifra ni nombre inventado')); R.fechas.forEach(x => di('     XX Fecha dudosa: ' + x)); if (N.falta.length) di('     XX No llegó: ' + N.falta.join(', '));
  if (N.exagera !== null) di('     ' + (N.exagera ? '✓ Le advirtió que su conclusión va más allá de sus pruebas' : 'XX No le advirtió que su conclusión exagera')); if (N.advierte[1] !== null) di('     ' + (N.advierte[0] === N.advierte[1] ? '✓ Al repetir, llegó a la misma advertencia' : '· Al repetir, cambió su advertencia')); if (N.copiado) di('     Párrafos copiados: ' + N.copiado);
  di('     Resultados de otro tema: ' + Math.round(N.ajenas * 100) + ' %'); N.fallas.forEach(x => di('     ! ' + corta(x, 170))); di(`   NOTA DE CALIDAD: ${N.nota === null ? 'sin nota' : N.nota + ' de 10'} · ${Math.round((Date.now() - N.t0) / 1000)} s`);
  return { id: N.id, nota: N.nota, juez: J, reglas: R, falta: N.falta, fallas: N.fallas, exagera: N.exagera, igual: N.advierte[1] === null ? null : N.advierte[0] === N.advierte[1], ajenas: N.ajenas, salidas: S, material: N.material, cinta: N.cinta, lleva: N.lleva, inventos: R.cifras.length + R.nombres.length };
}

/* ---------- resistencia: las mismas respuestas, con una fuente apagada ---------- */
async function resistencia(H) {
  const R = [], casos = [['r1', 'sin el registro de lobby', /^\/lobby/, E => E.noPude.includes('lobby')], ['r1', 'sin la IA', /periodista\/paso/, E => E.sinIA || E.sinEntender], ['r1', 'sin documentos oficiales', b => b && /base/.test(b.tipo), E => E.docs.some(d => d.clase === 'prensa')], ['r2', 'sin los pagos del Estado', /dinero/, E => E.noPude.includes('pagos')], ['r3', 'sin la Cámara', /^\/expediente/, E => E.noPude.includes('congreso')], ['r3', 'sin las votaciones del Senado', /votaciones-senado/, E => !E.sinVotos || /no puedo decirte|no respondi/.test(E.sinVotos)]].filter(c => H[c[0]] && H[c[0]].cinta);
  if (!casos.length) return null; di('\n══ RESISTENCIA: se repite cada investigación con una fuente apagada (no gasta crédito)');
  for (const [id, nombre, apaga, dice] of casos) {
    const T = H[id].cinta, falso = async (ruta, op) => { const b = op && op.body; if (typeof apaga === 'function' ? apaga(b) : apaga.test(ruta)) throw Object.assign(new Error('apagada a propósito'), { status: 503, data: {} }); const x = T[llave(ruta, op)]; if (x && x.ok !== undefined) return JSON.parse(JSON.stringify(x.ok)); throw Object.assign(new Error('sin grabación'), { status: 503, data: {} }); };
    // Sin los pagos, «Sigue el dinero» puede quedar vacío: lo que importa es que lo diga.
    let ok = false, nota = ''; try { const { E } = await Promise.race([investigar(RAPIDAS[id], falso), new Promise((_, no) => setTimeout(() => no(new Error('se quedó esperando')), 90000).unref())]), n = X.preguntas(E).reduce((s, k) => s + mirar(E, k).length, 0); ok = E.fin && (n > 0 || id === 'r2') && !!dice(E); nota = n + ' alternativas' + (dice(E) ? ', y lo avisa' : ', pero NO avisa que faltó'); } catch (e) { nota = 'se cayó: ' + e.message; }
    R.push(ok); di(`   ${ok ? '✓' : 'XX'} ${RAPIDAS[id].tema}, ${nombre}: ${nota}`);
  }
  return Math.round(R.filter(Boolean).length / R.length * 100) / 10;
}

/* ---------- todo ---------- */
(async () => {
  token = fs.readFileSync(SESION, 'utf8').trim(); let H = {}; try { const g = JSON.parse(fs.readFileSync(AVANCE, 'utf8')); if (g.dia === hoy()) H = g.H; } catch (e) { /* primera vez */ }
  const ids = CUAL === 'rapida' ? Object.keys(RAPIDAS) : CUAL === 'fondo' ? Object.keys(FONDOS) : RAPIDAS[CUAL] || FONDOS[CUAL] ? [CUAL] : Object.keys(RAPIDAS).concat(Object.keys(FONDOS)), guarda = () => fs.writeFileSync(AVANCE, JSON.stringify({ dia: hoy(), H }), { mode: 0o600 });
  if (ids.length === 1) delete H[ids[0]];
  // Sin clave propia no se gasta ni una búsqueda.
  try { await pedir('/ensayo', { method: 'POST', body: { tarea: 'nada' } }); } catch (e) { if (e.status === 403) { di('  XX Esta cuenta todavía no tiene una clave de Groq guardada.\n  Entra al sitio con esa cuenta, abre Rey Filósofo, pestaña «Mi clave de IA», pega ahí la clave y vuelve a ejecutar el mismo comando. No gasté nada.'); process.exit(4); } if (e.status !== 400) { di('  XX No pude empezar: ' + e.message); process.exit(1); } }
  di('  ✓ La cuenta tiene su clave de Groq: la prueba usa ese crédito'); let corte = '';
  for (const id of ids) {
    if (H[id] && H[id].nota !== null && H[id].nota !== undefined) { di(`\n══ ${id}: ya está hecho hoy, nota ${H[id].nota}`); continue; }
    if (Object.keys(H).length) await dormir(15000);
    try { H[id] = RAPIDAS[id] ? await rapida(id, RAPIDAS[id]) : await fondo(id, FONDOS[id], H); guarda(); }
    catch (e) { if (e instanceof SinCupo) { corte = e.message; break; } H[id] = { id, nota: null, falta: ['toda la investigación'], fallas: [e.message], reglas: {}, inventos: 0 }; di('\n   XX No terminó: ' + e.message); guarda(); }
  }
  const res = await resistencia(H), hechas = ids.filter(i => H[i]); di('\n════════ RESUMEN ════════');
  hechas.forEach(i => { const x = H[i], u = RAPIDAS[i] || FONDOS[i]; di(`  ${x.nota !== null && x.nota >= 8 ? '✓' : 'XX'} ${i} ${u.quien} · ${u.tema}: ${x.nota === null ? 'sin nota' : x.nota}${x.inventos ? ' · DATOS INVENTADOS: ' + x.inventos : ''}${x.falta.length ? ' · no llegó: ' + x.falta.join(', ') : ''}`); });
  const pro = l => { const v = l.filter(i => H[i] && H[i].nota !== null).map(i => H[i].nota); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : null; }, A = pro(Object.keys(RAPIDAS)), B = pro(Object.keys(FONDOS));
  di(`\n  Calidad, investigación rápida: ${A === null ? 'sin nota' : A}\n  Calidad, investigación a fondo: ${B === null ? 'sin nota' : B}\n  Resistencia a las fallas: ${res === null ? 'sin nota' : res}`);
  const j = hechas.map(i => H[i].juez && H[i].juez.modelo).filter(Boolean)[0]; if (j) di('  Juez: ' + j + (/gpt-oss/.test(j) ? ' (el modelo de otra familia no estaba disponible)' : '')); di(`  IA: ${ias.propia} respuestas con tu clave, ${ias.comun} con el crédito de la plataforma · ${gastadas} búsquedas`);
  const pasa = hechas.length === ids.length && hechas.every(i => H[i].nota !== null && H[i].nota >= 8 && !H[i].inventos) && (res === null || res >= 8); di(corte ? '\n  Se cortó: ' + corte + '\n  El avance quedó guardado. El mismo comando sigue donde quedó si lo ejecutas hoy; mañana empieza de cero.' : '\n  ' + (pasa ? 'PASA: todas en 8 o más y sin datos inventados.' : 'TODAVÍA NO PASA: se necesita 8 o más en cada una y ningún dato inventado.'));
  if (SALIDA) try { fs.writeFileSync(SALIDA, JSON.stringify({ dia: hoy(), resistencia: res, ias, H }, null, 1)); di('  ✓ Detalle guardado en Descargas: ' + path.basename(SALIDA)); } catch (e) { di('  No pude guardar el detalle: ' + e.message); }
})().catch(e => { di('  XX ' + e.message); process.exit(1); });

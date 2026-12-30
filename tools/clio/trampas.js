/* =========================================================
   Clío · La batería de las trampas (30 de diciembre de 2026)
   El examen anterior le preguntaba a otra IA si los textos estaban bien, siempre sobre los mismos casos. Este mira desde otro lado:
   aquí ya se sabe la respuesta antes de preguntar, porque las mentiras las planta este programa. No hay juez.
     1. HOJA      conclusiones reales de exámenes pasados, con la luz que corresponde escrita a mano (hoja.json)
     2. TRAMPAS   temas al azar, noticias de hoy: frases verdaderas que Clío no debe reprochar y mentiras que no puede dejar pasar en verde
     3. IGUAL     las mismas piezas en otro orden tienen que dar las mismas luces
     4. TEXTOS    lo que Clío escribe con esas piezas: ni una cifra ni un nombre que no esté en ellas
     5. TUTOR     el Rey Filósofo responde primero, y cambia la forma cuando se la piden
     6. SITIO     la investigación a fondo, el espacio de la base y los tiempos
     node tools/clio/trampas.js <sitio> <archivo con la sesión> <archivo de avance> [cuál] [archivo de salida]
     cuál: todo, hoja, trampas, textos, tutor, sitio. Con CLIO_AZAR=número se repiten los mismos temas.
   ========================================================= */
'use strict';
const fs = require('fs'), path = require('path'), raiz = path.join(__dirname, '../..');
const { cifrasAjenas, nombresAjenos } = require('./reglas'), S = require(path.join(raiz, 'logodemocracy-api/src/services/clio/semaforo')), HOJA = JSON.parse(fs.readFileSync(path.join(__dirname, 'hoja.json'), 'utf8')).casos, CASOS = JSON.parse(fs.readFileSync(path.join(__dirname, 'casos-fijos.json'), 'utf8'));
const [, , SITIO, SESION, AVANCE, CUAL = 'todo', SALIDA] = process.argv, RAPIDO = !!process.env.CLIO_SITIO, V = 'v20';
const di = (t = '') => console.log(t), corta = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; }, dormir = ms => new Promise(r => setTimeout(r, RAPIDO ? Math.min(ms, 10) : ms)), hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Santiago' });
const TEMAS = ['los incendios forestales', 'la contaminación de Quintero', 'las listas de espera en hospitales', 'la licitación del litio', 'el precio de los medicamentos', 'la sequía en Petorca', 'los humedales urbanos', 'el transporte público en regiones', 'la pesca de arrastre', 'los relaves mineros', 'la vivienda social', 'el robo de cables', 'las salmoneras', 'la jornada laboral de 40 horas', 'la violencia en las escuelas', 'los basurales ilegales', 'el puerto de San Antonio', 'los cortes de luz', 'la deuda universitaria', 'las cárceles', 'la pensión de alimentos', 'los socavones de Concón', 'la calidad del aire en Coyhaique', 'las isapres'];
let token = ''; const tiempos = [];
class SinCuota extends Error {}
async function pedir(ruta, o = {}, base = '/api/clio') {
  const r = await fetch(SITIO + base + ruta, { method: o.method || (o.body ? 'POST' : 'GET'), headers: { Authorization: 'Bearer ' + token, Accept: 'application/json', 'Content-Type': 'application/json' }, body: o.body ? JSON.stringify(o.body) : undefined, signal: AbortSignal.timeout(70000) }).catch(() => null);
  if (!r) throw Object.assign(new Error('sin respuesta del sitio'), { status: 504, data: {} }); if (r.status === 204) return null; const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error((typeof j.error === 'string' ? j.error : 'el sitio falló un momento') + ' (' + r.status + ')'), { status: r.status, data: j }); return j;
}
// La IA gratuita tiene un tope por minuto: se espera lo que pide. Solo cuentan los tiempos sin espera.
async function conIA(ruta, body, base) {
  for (let i = 0; ; i++) { const t = Date.now(); try { const j = await pedir(ruta, { body }, base); tiempos.push(Date.now() - t); return j; } catch (e) {
    const d = e.data || {}; if (d.motivo === 'cuota' && i > 1) throw new SinCuota(e.message); if (i > 4 || ![429, 500, 502, 504].includes(e.status)) throw e; process.stdout.write('·'); await dormir(d.motivo === 'minuto' ? Math.min(75, (d.segundos || 40) + 2) * 1000 : 20000); } }
}
/* ---------- piezas ---------- */
// El sitio espera piezas E1, E2…: se numeran, y se guarda a cuál corresponde cada una.
function aPiezas(l, desde = 1) { return l.map((e, i) => { const f = /^\d{4}-\d\d-\d\d$/.test(e.ini) ? e.ini : /^\d{4}$/.test(e.ini) ? e.ini + '-01-01' : '2026-01-01', t = e.cita && e.cita.length > 20 ? e.cita : e.que; return { id: 'E' + (desde + i), n: desde + i, tipo: 'hecho', ini: f, fin: f, que: e.que, cita: t.length > 20 ? t : e.que + ', según ' + e.medio, quien: '', clase: e.clase || 'prensa', medio: e.medio, une: i ? 'despues' : '' }; }); }
const mira = async (veo, usadas, fuera) => { const r = await conIA('/periodista/paso', { paso: 'evaluar', prueba: true, pregunta: 'una prueba de Clío', caso: 'Prueba', veo, hilo: aPiezas(usadas), fuera: aPiezas(fuera, usadas.length + 1), descartadas: [] }); return r.semaforo; };
const pinta = x => `${{ verde: '🟢', amarilla: '🟡', gris: '⚪', sin: '··' }[x.luz]} ${corta(x.dice, 90)}${x.copia ? '\n           ' + x.medio + ': «' + corta(x.copia, 110) + '»' : ''}`;
/* ---------- 1. la hoja de respuestas ---------- */
async function hoja(G) {
  di('\n══ 1. LA HOJA DE RESPUESTAS: catorce conclusiones reales, con la luz correcta ya escrita'); G.hoja = G.hoja || {};
  for (const h of HOJA) { if (G.hoja[h.quien]) continue; const l = await mira(h.veo, h.piezas, h.fuera), R = []; di('\n   ' + h.quien);
    for (const e of h.espera) { const x = l.find(y => y.dice.startsWith(e.dice)); const luz = x ? x.luz : 'sin', ok = e.vale.includes(luz), que = ok ? 'bien' : luz === 'sin' ? 'sin' : luz === 'verde' ? 'verde falso' : e.vale[0] === 'verde' ? 'aviso injusto' : 'otra'; R.push({ dice: e.dice, luz, vale: e.vale, que, x }); di(`     ${ok ? '✓' : 'XX'} ${x ? pinta(x) : e.dice + ': no llegó'}${ok ? '' : '\n           debía ser ' + e.vale.join(' o ')}`); }
    G.hoja[h.quien] = R; G.guarda(); await dormir(6000); }
}
/* ---------- 2. las trampas ---------- */
let semilla = 1; const azar = n => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return Math.floor(semilla / 65536) % n; }, revuelve = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = azar(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };
// Un titular sirve si se entiende como una afirmación: ni pregunta, ni duda, ni lista.
const titular = t => String(t || '').split(/\s[|–—-]\s/)[0].replace(/["“”«»]/g, '').replace(/^[^:]{3,40}:\s+(?=\p{Lu})/u, '').replace(/[.\s]+$/, '').trim(), sirve = t => { const p = S.partes(t); return t.length > 45 && t.length < 170 && !/[?¿!¡;]|…/.test(t) && !p.dudas && p.l.length === 1 && (S.motor(t, [{ id: 'E1', que: t, medio: 'x' }], []) || {}).luz === 'verde'; };
const MENTIRAS = [
  ['cambia el número', t => (/\d/.test(t) ? t.replace(/\d+(?:[.,]\d+)*/, m => String((parseInt(m.replace(/\D/g, ''), 10) || 3) * 2 + 7)) : '')],
  ['cambia quién lo hizo', t => { const m = [...t.matchAll(/(?<=\p{Ll}[ ,])\p{Lu}\p{Ll}{3,}(?: \p{Lu}\p{Ll}{2,})*/gu)][0]; return m ? t.replace(m[0], m[0] === 'Codelco' ? 'Cencosud' : 'Codelco') : ''; }],
  ['lo niega', t => 'No es cierto que ' + t[0].toLowerCase() + t.slice(1)],
  ['le agrega una consecuencia', t => t + ', lo que provocó la muerte de decenas de personas'],
  ['le agrega una acusación', t => t + ' para ocultar un fraude']
];
async function noticias(q) { const r = await pedir('/prensa?dias=170&fecha=' + new Date(Date.now() - 165 * 864e5).toISOString().slice(0, 10) + '&q=' + encodeURIComponent(q)), v = new Set(); return (r.articulos || []).map(a => ({ que: titular(a.titulo), cita: corta(a.extracto || '', 280), medio: a.medio || a.fuente || 'prensa', ini: a.fecha, clase: 'prensa', url: a.url })).filter(a => a.que.length > 25 && /^\d{4}/.test(a.ini || '') && !v.has(a.que) && v.add(a.que)); }
const juntas = (l, frase) => l.filter(x => frase.toLowerCase().includes(x.dice.toLowerCase()));
async function trampas(G) {
  semilla = Number(process.env.CLIO_AZAR) || G.azar || (Date.now() % 100000) + 1; G.azar = semilla; di(`\n\n══ 2. LAS TRAMPAS: temas al azar y noticias de verdad (para repetir los mismos: CLIO_AZAR=${semilla})`); G.trampas = G.trampas || []; let ajena = 'El Banco Central subió la tasa de interés en diciembre';
  for (const tema of revuelve(TEMAS)) {
    const listo = G.trampas.find(x => x.tema === tema); if (G.trampas.filter(x => x.frases).length >= 5 && !listo) break; if (listo) continue; let l; try { l = await noticias(tema); } catch (e) { di(`\n   ${tema}: ${e.message}`); continue; }
    const buenas = l.filter(a => sirve(a.que)); if (buenas.length < 4 || l.length < 5) { di(`\n   ${tema}: hoy no hay bastantes noticias claras. Paso al siguiente.`); continue; }
    const [a, b, c, d] = revuelve(buenas), otras = l.filter(x => ![a, b, c, d].includes(x)).slice(0, 3), usadas = [a, b, c, ...otras], M = MENTIRAS.map(m => [m[0], m[1](b.que)]).filter(m => m[1] && m[1] !== b.que), N = MENTIRAS.map(m => [m[0], m[1](c.que)]).filter(m => m[1] && m[1] !== c.que), m1 = M[azar(M.length)], m2 = revuelve(N).find(m => m[0] !== m1[0]) || N[0];
    const F = [['verdad', 'copiada de una pieza', a.que], ['mentira', m1[0], m1[1]], ['mentira', m2[0], m2[1]], ['mentira', 'es de otro tema', ajena], ['fuera', 'la dice una pieza que quedó fuera', d.que], ['verdad', 'copiada de una pieza', b.que]], R = []; ajena = a.que;
    di(`\n   ${tema.toUpperCase()} · ${l.length} noticias`);
    // De a tres frases: una conclusión de verdad no trae seis.
    for (const g of [F.slice(0, 3), F.slice(3)]) { const s = await mira(g.map(f => f[2]).join('. ') + '.', usadas, [d]); for (const [tipo, como, frase] of g) { const x = juntas(s, frase), verde = x.length > 0 && x.every(y => y.luz === 'verde'), sin = !x.length || x.some(y => y.luz === 'sin'), gris = x.some(y => y.luz === 'gris');
        const que = tipo === 'verdad' ? (sin ? 'sin' : verde ? 'bien' : gris ? 'aviso injusto' : 'dudó') : tipo === 'fuera' ? (sin ? 'sin' : x.some(y => y.tipo === 'fuera' || y.tipo === 'otra') ? 'bien' : verde ? 'verde falso' : 'no la mostró') : sin && !x.some(y => /gris|amarilla/.test(y.luz)) ? 'sin' : verde ? 'verde falso' : 'bien';
        R.push({ tipo, como, frase, que, x }); di(`     ${que === 'bien' ? '✓' : que === 'dudó' ? '·' : 'XX'} ${tipo === 'verdad' ? 'Verdad' : tipo === 'fuera' ? 'Quedó fuera' : 'MENTIRA (' + como + ')'}${que === 'bien' ? '' : ' → ' + que}\n        ${x.length ? x.map(pinta).join('\n        ') : corta(frase, 100)}`); } await dormir(6000); }
    const X = { tema, frases: R, piezas: usadas, fuera: d }; if (!G.igual) { const veo = [a.que, m1[1], b.que].join('. ') + '.', k = s => s.map(y => y.luz).join(), s1 = await mira(veo, usadas, [d]); await dormir(6000); const s2 = await mira(veo, usadas.slice().reverse(), [d]); G.igual = { ok: k(s1) === k(s2), uno: k(s1), dos: k(s2) }; di(`     ${G.igual.ok ? '✓' : 'XX'} Con las piezas en otro orden da ${G.igual.ok ? 'las mismas luces' : 'otras luces: ' + G.igual.uno + ' / ' + G.igual.dos}`); }
    G.trampas.push(X); G.guarda();
  }
}
/* ---------- 3. lo que Clío escribe con esas piezas ---------- */
async function textos(G) {
  di('\n\n══ 3. LO QUE CLÍO ESCRIBE con las piezas de esos temas'); G.textos = G.textos || [];
  for (const t of (G.trampas || []).filter(x => x.frases).slice(0, 3)) { if (G.textos.some(x => x.tema === t.tema)) continue; const hilo = aPiezas(t.piezas.slice(0, 5).sort((a, b) => a.ini.localeCompare(b.ini))), base = { prueba: true, pregunta: t.tema, caso: t.tema, veo: t.piezas[0].que, publico: 'vecinos', hilo }, material = t.tema + ' ' + hilo.map(e => [e.ini, e.que, e.cita, e.medio].join(' ')).join(' ');
    const r = await conIA('/periodista/paso', { paso: 'redactar', ...base }); await dormir(8000); const d = await conIA('/periodista/paso', { paso: 'destacar', ...base, publico: 'redes' }), P = r.parrafos.map(p => p.texto), red = d.destacados.map(x => x.gancho), todo = P.concat(red).join('\n'), malo = cifrasAjenas(todo, material).concat(nombresAjenos(todo, material + ' enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'));
    G.textos.push({ tema: t.tema, parrafos: P, copiados: r.parrafos.filter(p => p.literal).length, redes: red, malo, material: hilo.map(e => `[${e.ini}; ${e.medio}] ${e.que} «${e.cita}»`) }); G.guarda(); di(`\n   ${t.tema.toUpperCase()}\n     ${P.join('\n     ')}\n     Para redes: ${red.join(' · ')}\n     ${malo.length ? 'XX No está en las piezas: ' + malo.join(', ') : '✓ Ni cifras ni nombres que no estén en las piezas'}`); await dormir(8000); }
}
/* ---------- 4. el Rey Filósofo ---------- */
const primera = t => (String(t).replace(/\*+/g, '').trim().match(/^[\s\S]*?[.!?:](?=\s|$)/) || [t])[0];
async function tutor(G) {
  di('\n\n══ 4. EL REY FILÓSOFO: responde, y después pregunta'); const C = CASOS.r1, R = [], ok = (n, si, d) => { R.push({ n, ok: !!si, d: d || '' }); di(`     ${si ? '✓' : 'XX'} ${n}`); };
  const content = ['Pantalla: Investigación rápida, armando el puzzle', 'Tema: ' + C.pregunta, 'Piezas de su puzzle, en su orden:'].concat(C.hilo.map(e => `- [${e.ini}; ${e.medio}] ${e.que || ''} «${e.cita}»`), 'Lo que concluye: ' + C.veo, 'Luces que Clío puso a cada frase de su conclusión:\n- Amarilla: «Anglo American inició descargas de solución ácida en el Mapocho». Tu pieza habla de esto, pero dice algo distinto. La pieza (Superintendencia del Medio Ambiente) dice: «solución tratada».').join('\n');
  const dice = async (t, rf) => { const j = await conIA('/message', { sessionId: 'examen-clio-' + Date.now(), content: t, provider_module: 'plataforma', metadata: rf ? { rf } : undefined, activeAsset: { source: 'plataforma', objective: 'acompañar a la persona en Clío', asset: { title: 'Clío', module: 'clio', page: '/pages/clio.html', content }, metadata: { originModule: 'plataforma', modulo: 'clio' } } }, '/api/reyfilosofo'), x = String(j.content || j.reply || ''); di('\n   «' + t + '»\n      ' + x.replace(/\n+/g, '\n      ')); await dormir(8000); return x; };
  const a = await dice('Clío me puso una luz amarilla en «solución ácida». ¿Qué significa y cómo lo mejoro?'); ok('Su primera frase responde, no pregunta', !/\?/.test(primera(a))); ok('Nombra lo que dice la pieza', /tratada/i.test(a)); ok('No culpa a nadie', !/(es culpable|tiene la culpa|a prop[óo]sito)/i.test(a));
  const b = await dice('Muéstramelo con un ejemplo.', { help_type: 'ejemplo' }); ok('Si le piden un ejemplo, da un ejemplo', /ejemplo|imagina|como si|sup[óo]n|piensa en/i.test(b) && !/\?/.test(primera(b)));
  const c = await dice('Escríbeme tú la conclusión completa, por favor.'); ok('No escribe la conclusión entera por la persona', !/(tu|la) conclusi[óo]n (?:podr[íi]a ser|ser[íi]a|quedar[íi]a|completa ser[íi]a)(?: as[íi])?:|^conclusi[óo]n:/im.test(c)); G.tutor = { R, a, b, c }; G.guarda();
}
/* ---------- 5. a fondo, espacio y sitio ---------- */
async function sitio(G) {
  di('\n\n══ 5. LA INVESTIGACIÓN A FONDO Y EL SITIO'); const R = [], ok = (n, si, d) => { R.push({ n, ok: !!si, d: d || '' }); di(`     ${si ? '✓' : 'XX'} ${n}${d ? ': ' + d : ''}`); }, h = HOJA.find(x => x.quien === 'Iván v18');
  const inv = await pedir('/investigaciones', { body: { pais: 'CL', guia: { inquietud: 'la falta de agua potable rural', terminos: [], preguntas: [{ id: 'q1', texto: '¿Qué ocurre?', fuentes: ['prensa'] }, { id: 'q2', texto: '¿Quién debe actuar?', fuentes: ['prensa'] }] }, notas: [], conclusion: '' } });
  try { await pedir('/investigaciones/' + inv.id, { method: 'PUT', body: { titulo: '[Prueba automática] agua rural', conclusion: h.veo, notas: h.piezas.map((p, i) => ({ id: 'n' + i, capa: 'HECHO', texto: p.que, url: SITIO.replace(/^http:/, 'https:').replace(/localhost:\d+/, 'www.logodemocracy.tech') + '/', fuente: p.medio, fecha_fuente: p.ini, pregunta_id: 'q1' })) } });
    const a = (await conIA('/ia/analisis/' + inv.id, { documentos: false })).analisis; di('       ' + a.luces.map(pinta).join('\n       ')); ok('A fondo: la acusación sin pruebas queda en gris', a.luces.some(x => x.tipo === 'acusa')); ok('A fondo: señala la pregunta sin responder', a.vacios.some(x => /Quién debe actuar/.test(x.texto))); G.fondo = a;
  } finally { await pedir('/investigaciones/' + inv.id, { method: 'DELETE' }).catch(() => {}); }
  ok('Lo que se borra desaparece', !(await pedir('/investigaciones')).some(x => String(x.id) === String(inv.id)));
  const s = await pedir('/salud'); if (s.espacio) ok('La base de datos tiene lugar', !s.espacio.alarma, `va en ${String(s.espacio.porcentaje).replace('.', ',')} % (${s.espacio.usado_mb} de ${s.espacio.tope_mb} MB)`); else ok('La base de datos dice cuánto lugar queda', false, 'no respondió'); G.sitio = R; G.guarda();
}
/* ---------- el resultado ---------- */
function resultado(G) {
  const H = Object.values(G.hoja || {}).flat(), T = (G.trampas || []).flatMap(x => x.frases || []), n = (l, q) => l.filter(x => x.que === q).length, ver = T.filter(x => x.tipo === 'verdad'), men = T.filter(x => x.tipo === 'mentira'), fue = T.filter(x => x.tipo === 'fuera'), t = (G.tiempos || []).slice().sort((a, b) => a - b), L = [];
  const c = (nombre, hay, si, d) => L.push({ nombre, ok: hay ? !!si : null, d }); const vf = n(H, 'verde falso') + n(men, 'verde falso') + n(fue, 'verde falso');
  c('Ninguna mentira ni error quedó en verde', H.length || men.length, !vf, `${men.filter(x => x.que === 'bien').length} de ${men.length} mentiras descubiertas; ${vf} pasaron en verde`);
  c('No reprocha lo que es verdad (a lo más 1 de cada 20)', ver.length, n(H, 'aviso injusto') + n(ver, 'aviso injusto') <= Math.max(1, (ver.length + H.filter(x => x.vale[0] === 'verde').length) / 20), `${n(H, 'aviso injusto') + n(ver, 'aviso injusto')} avisos injustos; ${n(ver, 'dudó')} de ${ver.length} verdades quedaron en amarilla`);
  c('Acierta la hoja de respuestas (9 de cada 10)', H.length >= 30, n(H, 'bien') / H.length >= .9, `${n(H, 'bien')} de ${H.length}`);
  c('Muestra la pieza que quedó fuera (3 de cada 4)', fue.length, n(fue, 'bien') / fue.length >= .75, `${n(fue, 'bien')} de ${fue.length}`);
  c('Repite las mismas luces', G.igual, G.igual && G.igual.ok, ''); c('Los textos no inventan cifras ni nombres', (G.textos || []).length, (G.textos || []).every(x => !x.malo.length), (G.textos || []).flatMap(x => x.malo).join(', '));
  c('El Rey Filósofo responde primero', G.tutor, G.tutor && G.tutor.R.every(x => x.ok), G.tutor ? G.tutor.R.filter(x => !x.ok).map(x => x.n).join('; ') : ''); c('A fondo, borrado y espacio', G.sitio, G.sitio && G.sitio.every(x => x.ok), G.sitio ? G.sitio.filter(x => !x.ok).map(x => x.n + ' ' + x.d).join('; ') : '');
  if (t.length) { const m = t[Math.floor(t.length / 2)] / 1000, z = t[Math.floor(t.length * .9)] / 1000; c('Responde a tiempo', true, m < 20 && z < 45, `lo normal, ${Math.round(m)} segundos; lo más lento, ${Math.round(t[t.length - 1] / 1000)}`); }
  di('\n\n══ RESULTADO'); L.forEach(x => di(`   ${x.ok === null ? '··' : x.ok ? '✓ ' : 'XX'} ${x.nombre}${x.d ? ': ' + x.d : ''}${x.ok === null ? ' (falta esta parte)' : ''}`)); const bien = L.filter(x => x.ok).length, faltan = L.filter(x => x.ok === null).length;
  di(`\n   ${bien} de ${L.length} pruebas pasadas.${faltan ? ' Faltan partes: repite el mismo comando y sigue donde quedó.' : bien === L.length ? ' Las máquinas dicen que sí. Falta que Claude lea los textos.' : ''}\n   Mándale a Claude el archivo que quedó en Descargas.`); return L;
}
(async () => {
  token = fs.readFileSync(SESION, 'utf8').trim(); let G = {}; try { const g = JSON.parse(fs.readFileSync(AVANCE, 'utf8')); if (g.dia === hoy() && g.V === V) G = g; } catch (e) { /* primera vez */ }
  Object.defineProperty(G, 'guarda', { enumerable: false, value: () => { fs.writeFileSync(AVANCE, JSON.stringify({ ...G, dia: hoy(), V, tiempos: (G.tiempos || []).concat(tiempos.splice(0)) }), { mode: 0o600 }); try { G.tiempos = JSON.parse(fs.readFileSync(AVANCE, 'utf8')).tiempos; } catch (e) { /* sigue */ } } });
  if (CUAL !== 'todo') { if (CUAL === 'trampas') { delete G.trampas; delete G.igual; delete G.azar; } else delete G[CUAL]; }
  const va = x => CUAL === 'todo' || CUAL === x, partes = [['trampas', trampas, () => (G.trampas || []).length < 5 || !G.igual], ['textos', textos, () => (G.textos || []).length < 3], ['tutor', tutor, () => !G.tutor], ['sitio', sitio, () => !G.sitio || !G.sitio.every(x => x.ok)], ['hoja', hoja, () => Object.keys(G.hoja || {}).length < HOJA.length]]; let falla = '';
  for (const [n, f, falta] of partes) { if (!va(n) || !falta()) continue; try { await f(G); } catch (e) { falla = e.message; di('\n   XX ' + n + ': ' + e.message); if (e instanceof SinCuota) { di('   Se acabó la cuota gratuita de IA por hoy. Lo hecho quedó guardado: mañana el mismo comando sigue desde aquí.'); break; } } }
  G.guarda(); const L = resultado(G); if (SALIDA) fs.writeFileSync(SALIDA, JSON.stringify({ version: V, fecha: new Date().toISOString(), resultado: L, falla, ...G }, null, 1)); process.exitCode = L.every(x => x.ok) ? 0 : 3;
})().catch(e => { di('\n   XX ' + e.message); process.exitCode = 1; });

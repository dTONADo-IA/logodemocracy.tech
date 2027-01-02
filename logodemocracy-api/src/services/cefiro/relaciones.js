/* Céfiro · Cómo se relacionan las piezas. Como en Clío: toda investigación mira tres clases de fuente, y una noticia vale más junto a un documento o a una investigación. Sin IA.
     categoria(p)     primaria, investigacion, noticia o cifra
     trozo(...)       las frases de un texto que hablan de lo que se pregunta
     frase(...)       la frase entera donde está lo que citó la IA
     parejas(...)     piezas de medios distintos que nombran lo mismo, para que la IA las compare
     titulo(...)      un titular sin el nombre del medio ni la sección */
'use strict';
const { plano, corta } = require('./texto'), categoria = p => (p.clase === 'dato' ? 'cifra' : p.clase === 'oficial' ? 'primaria' : p.clase === 'estudio' ? 'investigacion' : 'noticia'), ORDEN = ['primaria', 'investigacion', 'noticia', 'cifra'];
const MENU = /cookies|suscr[ií]b|newsletter|subscribe|reservad[ao]a? a suscriptores|actualizado \d|updated: ?\d|pie de foto|image caption|v[ií]deo que acompa|end of list|leer m[aá]s|ver m[aá]s|sigue leyendo|haz clic|derechos reservados|all rights reserved|comparte|share this|sign up|lee tambi[eé]n|read more|getty images|foto:|©/i;
const oraciones = t => String(t || '').replace(/Foreign Relations of the United States, \d{4}.{0,140}?(?=(?:\d{1,3}\. )?(?:Telegram|Memorandum|Letter|Paper|Minutes|Editorial|Summary|Special|Message|Airgram|Report) )/g, ' ').replace(/\blist[a]? \d+ (?:of|de) \d+\s*/gi, '').replace(/\s*\b(leer m[aá]s|read more|ver m[aá]s)\b/gi, ' $1. ').split(/\n+/).flatMap(partir);
const partir = t => t.replace(/\s+/g, ' ').split(/(?<=[.!?…»”"])\s+(?=[\p{Lu}¿¡«“"'‘(])/u).map(x => x.trim()).filter(x => x.length > 30 && !MENU.test(x));
const raiz = w => w.slice(0, w.length > 6 ? 6 : w.length), raices = t => [...new Set(plano(t).split(' ').filter(w => w.length > 3).map(raiz))];
const puntos = (o, rs) => { const ws = new Set(plano(o).split(' ').map(raiz)); return rs.filter(r => ws.has(r)).length; };
function trozo(texto, palabras, tope, conflicto = '') {
  const l = [...new Set(oraciones(texto))], cs = raices(conflicto), rs = raices(palabras).filter(r => !cs.includes(r)); if (!l.length) return corta(texto, tope); let n = 0; const van = new Set();
  for (const x of l.map((t, i) => ({ t, i, v: puntos(t, rs) + Math.min(0.5, puntos(t, cs) * 0.25) + (i < 2 ? 0.6 : 0) + (/\b(1[89]|20)\d\d\b/.test(t) ? 0.3 : 0) })).sort((a, b) => b.v - a.v || a.i - b.i)) { if (n + x.t.length > tope) continue; n += x.t.length + 1; van.add(x.i); } return van.size ? l.filter((_, i) => van.has(i)).join(' ') : corta(l[0], tope);
}
function frase(texto, citada) { const c = plano(citada); if (c.length < 12) return ''; const o = oraciones(texto).find(x => plano(x).includes(c)); return o || (plano(texto).includes(c) ? String(citada).trim() : ''); }
function titulo(t, medio) {
  let x = String(t || '').replace(/\s+/g, ' ').trim(); const partes = x.split(/\s+[|·]\s+/); if (partes.length > 1 && partes[0].length > 18) x = partes[0];
  const m = x.match(/^(.{18,})\s+[-–—:]\s+([^-–—:]{2,45})$/u); if (m && (plano(m[2]).includes(plano(medio)) || plano(medio).includes(plano(m[2])) || /^(bbc|dw|cnn|amnesty|human rights|what.?s in blue|news|noticias|mundo|world)/i.test(m[2]))) x = m[1]; return x;
}
// Muchos documentos no traen fecha, y el buscador propone un año de los que nombra el texto. Aquí se toma la del enlace o la del encabezado; si no hay, se dice que no hay fecha clara.
const MESES = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'], vale = (a, m, d) => +a > 1500 && +a < 2100 && +m > 0 && +m < 13 && +d > 0 && +d < 32;
function fechaDe(d, hoy) {
  const dos = n => String(n).padStart(2, '0'), e = String(d.url).match(/(?<!\d)(1[6-9]\d\d|20\d\d)\/?(0\d|1[0-2])\/?([0-2]\d|3[01])(?!\d)/); if (e && vale(e[1], e[2], e[3])) { const f = `${e[1]}-${e[2]}-${e[3]}`; if (f <= hoy) return { fecha: f, anio: false }; }
  if (!d.anio || d.clase !== 'oficial') return { fecha: d.fecha, anio: !!d.anio }; const t = /history\.state\.gov/.test(d.url) && String(d.texto).slice(0, 900).match(new RegExp('(' + MESES.join('|') + ') (\\d{1,2}), (1[6-9]\\d\\d|20\\d\\d)', 'i')); if (t) return { fecha: `${t[3]}-${dos(MESES.indexOf(t[1].toLowerCase()) + 1)}-${dos(t[2])}`, anio: false };
  return { fecha: d.fecha, anio: true, dudosa: true };
}
// Los archivos diplomáticos titulan todo igual: el nombre del documento está en el texto.
function tituloDe(d) { const m = /Office of the Historian|Historical Documents/i.test(d.titulo) && String(d.texto).match(/(?:^|[\s.])\d{1,3}\. ((?:Telegram|Memorandum|Letter|Paper|Minutes|Editorial|Summary|Intelligence|National|Special|Message|Airgram|Despatch|Action|Briefing|Report)[^.]{8,150})/); return m ? m[1].replace(/\s*\d+$/, '').trim() : titulo(d.titulo, d.medio); }
// Nombres propios, años y cifras. Los del conflicto mismo no cuentan: los nombra todo el mundo.
const COMUN = /^(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|january|february|march|april|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday|lunes|martes|miercoles|jueves|viernes|sabado|domingo|this|that|these|those|they|their|there|with|when|while|after|before|since|from|have|para|pero|como|cuando|desde|segun|tras|entre|sobre|esta|este|estos|estas|aunque|ademas|president|presidente|minister|ministro|gobierno|government|state|states|united|estados|unidos|north|south|east|west|norte|oeste|nations|naciones|unidas|security|council|consejo|seguridad|international|internacional|guerra|world|mundo|peace|agreement|acuerdo|treaty|tratado|ceasefire|tregua|army|ejercito|forces|fuerzas|human|rights|derechos|humanos|according|agency|ministry|amnesty|watch|crisis|group|amnistia|cruz|roja|york|times|reuters|associated|press|foreign|department|general|secretary|secretario|naciones|onu|usa|eeuu|islands|islas|sea|mar|channel|canal|strait|estrecho|river|republic|republica|january)$/;
// Un nombre de varias palabras cuenta una vez: «Juan Pablo II», «Buenos Aires».
function senas(p, propios) {
  const t = p.titulo + '. ' + (p.texto || p.cita), out = [];
  for (const m of t.matchAll(/(?<=[\p{Ll}\d,;:)»”"'’]\s+[«“"'‘(]?)\p{Lu}[\p{L}'’-]{2,}(?:\s+(?:de |del |la |al )?\p{Lu}[\p{L}'’-]*)*|(?<![\p{L}])\p{Lu}{3,}(?![\p{L}])/gu)) { const ws = plano(m[0]).split(' ').filter(w => w.length > 2 && !COMUN.test(w) && !propios.has(raiz(w))).map(w => w.slice(0, 5)); if (ws.length) out.push({ n: m[0], ws }); }
  return out;
}
const enComun = (a, b) => { const de = new Set(), out = []; for (const x of a) { const i = b.findIndex((y, k) => !de.has(k) && y.ws.some(w => x.ws.includes(w))); if (i >= 0 && !out.some(o => o.ws.some(w => x.ws.includes(w)))) { de.add(i); out.push(x); } } return out.map(x => x.n); };
// Piezas que podrían tocarse: comparten al menos dos nombres que no son los del conflicto, o uno si responden lo mismo. El motor solo las propone. Si coinciden o se contradicen lo lee la IA, y qué pensar lo decide la persona.
function parejas(elegidas, otras, conflicto, max = 6) {
  const propios = new Set(raices([conflicto.nombre, conflicto.busca.es, conflicto.busca.en, ...(conflicto.nombres || []), ...(conflicto.anclas || [])].join(' '))), S = new Map([...elegidas, ...otras].map(p => [p, senas(p, propios)])), out = [], ya = new Set();
  for (const p of elegidas) for (const q of [...elegidas, ...otras]) { if (p === q || p.doc === q.doc || p.medio === q.medio) continue; const k = [p.doc, q.doc].sort().join(); if (ya.has(k)) continue; const en = enComun(S.get(p), S.get(q)), igual = p.pregunta === q.pregunta; if (en.length < (igual ? 1 : 2)) continue; ya.add(k); out.push({ a: p, b: q, en: en.slice(0, 3), v: en.length + (igual ? 1 : 0) + (categoria(p) !== categoria(q) ? 0.6 : 0) + (elegidas.includes(q) ? 0.8 : 0) + (p.lado && q.lado && p.lado !== q.lado ? 1 : 0) }); }
  const cuenta = {}; return out.sort((x, y) => y.v - x.v).filter(x => { const k = x.a.doc; return (cuenta[k] = (cuenta[k] || 0) + 1) <= 2; }).slice(0, max);
}
module.exports = { categoria, ORDEN, oraciones, trozo, frase, titulo, tituloDe, fechaDe, parejas };

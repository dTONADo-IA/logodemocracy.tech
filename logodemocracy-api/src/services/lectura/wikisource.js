// Clásicos en español que Project Gutenberg no tiene, desde Wikisource (textos de dominio público
// transcritos por personas voluntarias, con licencia CC BY-SA 4.0: se da crédito y enlace en el lector).
//   - OBRAS: lista revisada a mano. Cada obra dice su traducción y, si está incompleta, hasta dónde llega.
//   - libro(): pide el texto a la API de Wikisource y lo entrega con la misma forma que gutenberg.js.
// Wikisource limita las consultas seguidas: las partes se piden de a una y todo se guarda en la CDN.
'use strict';

const gutenberg = require('./gutenberg');
const API = 'https://es.wikisource.org/w/api.php';
const UA = 'LogoDemocracy-Lector/1.0 (https://logodemocracy.tech; contacto@logodemocracy.tech)';

const OBRAS = [
  { id: 'ws-apologia', title: 'Apología de Sócrates', authors: ['Platón'], traductor: 'Patricio de Azcárate', anio: 1871,
    paginas: [{ p: 'Apología de Sócrates (de Azcárate tr.)' }] },
  { id: 'ws-banquete', title: 'El banquete', authors: ['Platón'], traductor: 'Patricio de Azcárate', anio: 1871,
    alias: 'simposio', paginas: [{ p: 'El banquete (de Azcárate tr.)' }] },
  { id: 'ws-republica', title: 'La República', authors: ['Platón'], traductor: 'José Tomás y García', anio: 1805,
    nota: 'Libros I a IV, de diez',
    sinNotas: true, // Wikisource solo transcribió las notas del libro I: las demás llamadas no llevarían a nada.
    sigue: { libro: 150, parte: 'BOOK V', texto: 'Seguir en inglés desde el libro V' },
    paginas: [
      { p: 'La República (Tomás y García tr.)/Coloquio Primero', t: 'Libro I' },
      { p: 'La República (Tomás y García tr.)/Coloquio Segundo', t: 'Libro II' },
      { p: 'La República (Tomás y García tr.)/Coloquio Tercero', t: 'Libro III' },
      { p: 'La República (Tomás y García tr.)/Coloquio Quarto', t: 'Libro IV' }
    ] }
];

function ficha(o) {
  return { id: o.id, title: o.title, authors: o.authors, lang: 'es', cover: null, descargas: null, traductor: o.traductor, nota: o.nota || null };
}

function plano(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

// Sin búsqueda, todas; con búsqueda, las que tienen todas las palabras en el título, el autor o la traducción.
function buscar(q, lang) {
  if (lang !== 'es') return [];
  const ps = plano(q).split(' ').filter(Boolean);
  return OBRAS.filter(function (o) {
    const en = plano([o.title, o.authors.join(' '), o.traductor, o.alias || ''].join(' '));
    return ps.every(function (w) { return en.indexOf(w) >= 0; });
  }).map(ficha);
}

// ───────── De la página de Wikisource a párrafos ─────────
const VACIAS = /^(img|br|hr|link|meta|input|wbr|area|col|source)$/;
const BLOQUES = /^(p|div|dd|dt|li|blockquote|h[1-6]|tr|center|ol|ul|dl)$/;
const FUERA = /(^|[\s"])(noprint|ws-noexport|pagenum|ws-pagenum|prp-page-qualityheader|interwiki-extra|mw-editsection|mw-cite-backlink|catlinks|toc)([\s"]|$)/;

function entidades(s) {
  const n = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', laquo: '«', raquo: '»', mdash: '—', ndash: '–', hellip: '…' };
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, function (todo, e) {
    if (e[0] === '#') {
      const c = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return c > 0 && c <= 0x10ffff ? String.fromCodePoint(c) : '';
    }
    return n[e.toLowerCase()] || todo;
  }).replace(/[\u200b\u00ad\ufeff]/g, '').replace(/\u00a0/g, ' ');
}

// Los espacios van fuera de la cursiva: «_ Sóc._» → « _Sóc._».
function cursiva(todo, t) {
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(t);
  return m[2] ? m[1] + '_' + m[2] + '_' + m[3] : m[1] || m[3];
}

// Función pura: HTML → { bloques: [{ h, t }], notas: [texto] }. `h` marca los títulos.
function leerHtml(html, sinNotas) {
  const partes = String(html || '').replace(/<!--[\s\S]*?-->/g, '').match(/<[^>]+>|[^<]+/g) || [];
  const bloques = [], notas = [];
  const pila = [];
  let txt = '', titulo = false, salta = 0, enNotas = 0;
  function corta() {
    const t = txt.replace(/[ \t\r\n]+/g, ' ').replace(/ ?\u2028 ?/g, '\n').replace(/_([^_]*)_/g, cursiva).replace(/ +([,.;:])(?= |$)/g, '$1').replace(/ {2,}/g, ' ').trim();
    txt = '';
    if (!t || /^[\s\-–—_.*·]+$/.test(t)) return;
    if (enNotas) notas.push(t.replace(/^↑\s*/, '')); else bloques.push({ h: titulo, t: t });
  }
  partes.forEach(function (x) {
    if (x[0] !== '<') { if (!salta) txt += entidades(x).replace(/([a-záéíóúüñ])-\n([a-záéíóúüñ])/g, '$1$2'); return; }
    const m = /^<(\/?)([a-z0-9]+)/i.exec(x);
    if (!m) return;
    const tag = m[2].toLowerCase();
    if (!m[1]) {
      if (tag === 'br') { if (!salta) txt += '\u2028'; return; }
      if (VACIAS.test(tag) || /\/>$/.test(x)) return;
      const clase = (/class="([^"]*)"/.exec(x) || [])[1] || '';
      const fuera = tag === 'style' || tag === 'script' || FUERA.test(clase) || (sinNotas && tag === 'sup' && /anclaje/.test(clase)) || /display:\s*none/.test(x);
      const nota = /(^|\s)references(\s|$)/.test(clase);
      // Un título puede traer varias piezas dentro: se lee entero, hasta que se cierra.
      if (!salta && !fuera && BLOQUES.test(tag)) { if (titulo) txt += ' '; else { corta(); titulo = /^h[1-6]$/.test(tag); } }
      if (!salta && !fuera && (tag === 'i' || tag === 'em')) txt += '_';
      if (nota && !salta) { corta(); enNotas++; }
      pila.push({ tag: tag, fuera: fuera, nota: nota && !salta });
      if (fuera) salta++;
      return;
    }
    // Cierra hasta la etiqueta que corresponde; si no estaba abierta, se ignora.
    let k = pila.length - 1;
    while (k >= 0 && pila[k].tag !== tag) k--;
    if (k < 0) return;
    while (pila.length > k) {
      const e = pila.pop();
      if (e.fuera) { salta--; continue; }
      if (salta) continue;
      if (e.tag === 'i' || e.tag === 'em') txt += '_';
      if (/^h[1-6]$/.test(e.tag)) { corta(); titulo = false; } else if (BLOQUES.test(e.tag)) { if (titulo) txt += ' '; else corta(); }
      if (e.nota) { corta(); enNotas--; }
    }
  });
  corta();
  return { bloques: bloques, notas: notas };
}

// «SÓCRATES.» en una línea y su parlamento en la siguiente: se leen juntos.
function conVoces(bloques) {
  const out = [];
  for (let i = 0; i < bloques.length; i++) {
    const b = bloques[i], s = bloques[i + 1];
    if (!b.h && s && !s.h && /^[A-ZÁÉÍÓÚÑÜ][A-ZÁÉÍÓÚÑÜ ]{1,28}\.$/.test(b.t)) { out.push({ h: false, t: b.t + '— ' + s.t }); i++; }
    else out.push(b);
  }
  return out;
}

// Función pura: junta las páginas de una obra. `htmls` va en el orden de o.paginas.
function armar(o, htmls) {
  let secciones = [], notas = [];
  htmls.forEach(function (html, i) {
    const r = leerHtml(html, o.sinNotas), propio = o.paginas[i].t;
    if (o.sinNotas) {
      const fin = r.bloques.findIndex(function (b) { return b.t === 'NOTAS'; });
      if (fin > 0) r.bloques = r.bloques.slice(0, fin);
    }
    let actual = { t: propio || null, p: [] };
    conVoces(r.bloques).forEach(function (b) {
      if (!b.h) { actual.p.push(b.t); return; }
      if (propio) { if (actual.p.length) actual.p.push(b.t); return; }
      if (actual.p.length) secciones.push(actual);
      actual = { t: b.t.replace(/_/g, '').replace(/\s+/g, ' ').replace(/\.$/, ''), p: [] };
    });
    if (actual.p.length) secciones.push(actual);
    r.notas.forEach(function (n, k) { notas.push('[' + (k + 1) + '] ' + n + (propio ? ' (' + propio + ')' : '')); });
  });
  if (secciones.length && !secciones[0].t) secciones[0].t = 'Inicio';
  if (notas.length) secciones.push({ t: 'Notas', p: notas });
  secciones = gutenberg.partir(secciones);
  return {
    ok: true,
    meta: {
      id: o.id, title: o.title, authors: o.authors, lang: 'es', cover: null,
      fuente: 'https://es.wikisource.org/wiki/' + encodeURIComponent(o.paginas[0].p.split('/')[0].replace(/ /g, '_')),
      biblioteca: 'Wikisource', traductor: o.traductor, anio: o.anio, nota: o.nota || null, sigue: o.sigue || null,
      palabras: gutenberg.contar(secciones)
    },
    secciones: secciones
  };
}

const esperar = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

async function pagina(titulo) {
  const url = API + '?action=parse&format=json&formatversion=2&prop=text&redirects=1&disablelimitreport=1&disableeditsection=1&page=' + encodeURIComponent(titulo);
  let ultimo = null;
  for (let v = 0; v < 3; v++) {
    const ctrl = new AbortController(), t = setTimeout(function () { ctrl.abort(); }, 12000);
    try {
      const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': UA, 'Api-User-Agent': UA, Accept: 'application/json' } });
      if (r.status === 429 || r.status >= 500) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      if (!d.parse || !d.parse.text) throw new Error(d.error && d.error.code || 'sin texto');
      return d.parse.text;
    } catch (e) { ultimo = e; } finally { clearTimeout(t); }
    if (v < 2) await esperar(1500 * (v + 1));
  }
  throw ultimo;
}

const cache = new Map();
async function libro(id) {
  const o = OBRAS.find(function (x) { return x.id === id; });
  if (!o) { const e = new Error('Ese libro no está en la biblioteca.'); e.status = 404; throw e; }
  if (cache.has(id)) return cache.get(id);
  const htmls = [];
  try {
    for (const p of o.paginas) htmls.push(await pagina(p.p));
  } catch (err) {
    console.error('[LECTURA] Wikisource no entregó ' + id + ':', err && err.message);
    const e = new Error('Wikisource no respondió. Intenta de nuevo en un momento.'); e.status = 503; throw e;
  }
  const d = armar(o, htmls);
  // Si la página cambió y llega casi vacía, es mejor decirlo que mostrar un libro a medias.
  if (d.meta.palabras < 3000) { const e = new Error('No se pudo leer el libro completo. Intenta más tarde.'); e.status = 503; throw e; }
  cache.set(id, d);
  return d;
}

module.exports = { OBRAS: OBRAS, buscar: buscar, libro: libro, leerHtml: leerHtml, armar: armar };

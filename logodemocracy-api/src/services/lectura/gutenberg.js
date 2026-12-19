// logodemocracy-api/src/services/lectura/gutenberg.js
//
// Libros completos de dominio público desde Project Gutenberg.
//   - buscar(): catálogo vía Gutendex (API abierta sobre el catálogo de Gutenberg).
//   - libro(): descarga el texto plano UTF-8, quita la portada/licencia de
//     Gutenberg y lo divide en secciones (capítulos) para el lector.
// Todo se guarda en memoria unos minutos y además se cachea en la CDN de Vercel
// (encabezados en la ruta), así no repetimos descargas a Gutenberg.

'use strict';

const GUTENDEX = 'https://gutendex.com/books/';
const UA = 'LogoDemocracy-Lector/1.0 (+https://logodemocracy.tech)';
const IDIOMAS = ['es', 'en', 'fr', 'pt', 'it', 'de'];

// Respaldo si Gutendex no responde: clásicos en español verificados en gutenberg.org.
const CLASICOS_ES = [
  { id: 2000, title: 'Don Quijote', authors: ['Miguel de Cervantes Saavedra'] },
  { id: 61202, title: 'Novelas ejemplares', authors: ['Miguel de Cervantes Saavedra'] },
  { id: 320, title: 'Vida de Lazarillo de Tormes y de sus fortunas y adversidades', authors: ['Anónimo'] },
  { id: 29506, title: 'El sombrero de tres picos', authors: ['Pedro Antonio de Alarcón'] },
  { id: 17073, title: 'La Regenta', authors: ['Leopoldo Alas «Clarín»'] }
].map(function (b) { return Object.assign({ lang: 'es', cover: portada(b.id), descargas: null }, b); });

const cache = new Map();
function guardar(k, v, ms) {
  cache.set(k, { v: v, hasta: Date.now() + ms });
  if (cache.size > 40) cache.delete(cache.keys().next().value);
  return v;
}
function leerCache(k) {
  const e = cache.get(k);
  if (!e) return null;
  if (e.hasta < Date.now()) { cache.delete(k); return null; }
  return e.v;
}

function portada(id) {
  return 'https://www.gutenberg.org/cache/epub/' + id + '/pg' + id + '.cover.medium.jpg';
}

// «Cervantes Saavedra, Miguel de» → «Miguel de Cervantes Saavedra»
function nombre(n) {
  const s = String(n || '').trim();
  const i = s.indexOf(', ');
  if (i < 0) return s;
  return (s.slice(i + 2) + ' ' + s.slice(0, i)).replace(/\s+/g, ' ').trim();
}

async function traer(url, ms, tipo) {
  const ctrl = new AbortController();
  const t = setTimeout(function () { ctrl.abort(); }, ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': UA, 'Accept': tipo || '*/*' }, redirect: 'follow' });
    if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
    return tipo === 'application/json' ? r.json() : r.text();
  } finally {
    clearTimeout(t);
  }
}

function idioma(l) {
  l = String(l || 'es').toLowerCase().slice(0, 2);
  return IDIOMAS.indexOf(l) >= 0 ? l : 'es';
}

async function buscar(opts) {
  const q = String(opts && opts.q || '').trim().slice(0, 80);
  const lang = idioma(opts && opts.lang);
  const page = Math.max(1, Math.min(50, parseInt(opts && opts.page, 10) || 1));
  const key = 'b|' + lang + '|' + q.toLowerCase() + '|' + page;
  const ya = leerCache(key);
  if (ya) return ya;

  const url = GUTENDEX + '?languages=' + lang + '&page=' + page + (q ? '&search=' + encodeURIComponent(q) : '');
  try {
    const d = await traer(url, 9000, 'application/json');
    const libros = (d.results || [])
      .filter(function (b) {
        return Object.keys(b.formats || {}).some(function (k) { return k.indexOf('text/plain') === 0; });
      })
      .map(function (b) {
        return {
          id: b.id,
          title: String(b.title || '').replace(/\s+/g, ' ').trim(),
          authors: (b.authors || []).map(function (a) { return nombre(a.name); }),
          lang: (b.languages || [])[0] || lang,
          cover: (b.formats && b.formats['image/jpeg']) || portada(b.id),
          descargas: b.download_count || null
        };
      });
    return guardar(key, { ok: true, total: d.count || libros.length, page: page, hayMas: !!d.next, libros: libros }, 6 * 3600 * 1000);
  } catch (e) {
    console.error('[LECTURA] Gutendex no respondió:', e.message);
    if (!q && lang === 'es' && page === 1) {
      return { ok: true, total: CLASICOS_ES.length, page: 1, hayMas: false, libros: CLASICOS_ES, respaldo: true };
    }
    const err = new Error('El catálogo de Project Gutenberg no respondió. Intenta de nuevo en un momento.');
    err.status = 503;
    throw err;
  }
}

// ───────────── Texto del libro ─────────────

const RE_INICIO = /\*{3}\s*START OF (THE|THIS) PROJECT GUTENBERG E-?BOOK[^*]*\*{3}/i;
const RE_FIN = /\*{3}\s*END OF (THE|THIS) PROJECT GUTENBERG E-?BOOK/i;
const RE_TITULO = /^(cap[ií]tulo|chapter|parte|part|libro|book|acto|act|escena|canto|jornada|tratado|pr[oó]logo|prologue|introducci[oó]n|introduction|ep[ií]logo|epilogue|pre[aá]mbulo|preface|prefacio|dedicatoria|novela|cuento)\b/i;
const RE_ROMANO = /^[IVXLCDM]+\.?$|^[IVXLCDM]+\.\s+\S/;
const PALABRAS_SECCION = 7000;

function campo(cabecera, nombreCampo) {
  const m = cabecera.match(new RegExp('^' + nombreCampo + ':\\s*(.+)$', 'mi'));
  return m ? m[1].trim() : null;
}

function palabras(s) {
  const m = s.match(/\S+/g);
  return m ? m.length : 0;
}

function esTitulo(p) {
  if (p.indexOf('\n') >= 0) return false;
  // «Capítulo primero. Que trata de la condición y ejercicio del famoso hidalgo…» puede ser largo.
  if (RE_TITULO.test(p)) return p.length <= 170;
  return p.length <= 90 && RE_ROMANO.test(p);
}

/**
 * Convierte el texto plano de Gutenberg en { meta, secciones }.
 * Función pura: se prueba sin red.
 */
function procesar(txt, id) {
  txt = String(txt || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const ini = txt.search(RE_INICIO);
  const cabecera = ini >= 0 ? txt.slice(0, ini) : txt.slice(0, 3000);
  let cuerpo = ini >= 0 ? txt.slice(ini).replace(RE_INICIO, '') : txt;
  const fin = cuerpo.search(RE_FIN);
  if (fin >= 0) cuerpo = cuerpo.slice(0, fin);

  const meta = {
    id: id,
    title: campo(cabecera, 'Title') || 'Libro ' + id,
    authors: (campo(cabecera, 'Author') || '').split(/\s+and\s+|;\s*/).filter(Boolean),
    lang: ({ spanish: 'es', english: 'en', french: 'fr', portuguese: 'pt', italian: 'it', german: 'de' })[(campo(cabecera, 'Language') || '').toLowerCase().split(/[\s,;]/)[0]] || null,
    fuente: 'https://www.gutenberg.org/ebooks/' + id
  };

  // Párrafos: bloques separados por líneas en blanco. La prosa se une en una
  // sola línea; si casi todas las líneas son cortas (verso, teatro), se respetan.
  const parrafos = cuerpo.split(/\n\s*\n/).map(function (b) {
    const lineas = b.split('\n').map(function (l) { return l.replace(/\s+$/, ''); }).filter(function (l) { return l.trim(); });
    if (!lineas.length) return null;
    const cortas = lineas.filter(function (l) { return l.trim().length < 55; }).length;
    const maxLargo = lineas.reduce(function (m, l) { return Math.max(m, l.trim().length); }, 0);
    const verso = lineas.length >= 2 && cortas / lineas.length >= 0.8 && maxLargo < 62;
    return verso
      ? lineas.map(function (l) { return l.trim(); }).join('\n')
      : lineas.map(function (l) { return l.trim(); }).join(' ').replace(/\s{2,}/g, ' ');
  }).filter(Boolean);

  // Secciones por títulos de capítulo.
  let secciones = [];
  let actual = { t: null, p: [] };
  for (let i = 0; i < parrafos.length; i++) {
    const p = parrafos[i];
    if (esTitulo(p)) {
      if (actual.p.length || actual.t) secciones.push(actual);
      let titulo = p;
      const sig = parrafos[i + 1];
      if (sig && sig.length < 70 && sig.indexOf('\n') < 0 && !esTitulo(sig) && !/[.;:]$/.test(sig)) {
        titulo += ' · ' + sig;
        i++;
      }
      actual = { t: titulo, p: [] };
    } else {
      actual.p.push(p);
    }
  }
  if (actual.p.length || actual.t) secciones.push(actual);
  secciones = secciones.filter(function (s) { return s.p.length; });
  if (secciones.length && !secciones[0].t) secciones[0].t = 'Inicio';

  // Sin capítulos reconocibles: se corta por largo.
  if (secciones.length < 2) {
    const todos = secciones.length ? secciones[0].p : parrafos;
    secciones = [{ t: null, p: todos }];
  }

  // Ninguna sección demasiado larga: en el teléfono pesaría.
  const final = [];
  secciones.forEach(function (s) {
    const total = s.p.reduce(function (n, p) { return n + palabras(p); }, 0);
    if (total <= PALABRAS_SECCION * 1.3) { final.push(s); return; }
    const partes = Math.ceil(total / PALABRAS_SECCION);
    let cuenta = 0, trozo = [], n = 1;
    s.p.forEach(function (p) {
      trozo.push(p); cuenta += palabras(p);
      if (cuenta >= PALABRAS_SECCION && n < partes) {
        final.push({ t: (s.t || 'Parte') + ' (' + n + '/' + partes + ')', p: trozo });
        trozo = []; cuenta = 0; n++;
      }
    });
    if (trozo.length) final.push({ t: (s.t || 'Parte') + ' (' + n + '/' + partes + ')', p: trozo });
  });
  final.forEach(function (s, i) { if (!s.t) s.t = 'Parte ' + (i + 1); });

  meta.palabras = final.reduce(function (n, s) { return n + s.p.reduce(function (m, p) { return m + palabras(p); }, 0); }, 0);
  return { meta: meta, secciones: final };
}

async function libro(idRaw) {
  const id = parseInt(idRaw, 10);
  if (!id || id < 1 || id > 999999) { const e = new Error('Libro no válido.'); e.status = 400; throw e; }
  const key = 'l|' + id;
  const ya = leerCache(key);
  if (ya) return ya;

  const urls = [
    'https://www.gutenberg.org/cache/epub/' + id + '/pg' + id + '.txt',
    'https://www.gutenberg.org/ebooks/' + id + '.txt.utf-8'
  ];
  let txt = null, ultimo = null;
  for (const u of urls) {
    try { txt = await traer(u, 20000, 'text/plain'); break; } catch (e) { ultimo = e; }
  }
  if (!txt) {
    console.error('[LECTURA] No se pudo bajar el libro ' + id + ':', ultimo && ultimo.message);
    const e = new Error(ultimo && ultimo.status === 404 ? 'Ese libro no tiene versión de texto en Gutenberg.' : 'Project Gutenberg no respondió. Intenta de nuevo en un momento.');
    e.status = ultimo && ultimo.status === 404 ? 404 : 503;
    throw e;
  }
  const out = procesar(txt, id);
  out.meta.cover = portada(id);
  out.ok = true;
  return guardar(key, out, 30 * 60 * 1000);
}

module.exports = { buscar: buscar, libro: libro, procesar: procesar, nombre: nombre, CLASICOS_ES: CLASICOS_ES };

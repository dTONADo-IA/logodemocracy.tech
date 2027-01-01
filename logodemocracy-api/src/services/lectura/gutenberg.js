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

const CATALOGO_URL = 'https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv';
const { EQUIVALENTES } = require('./equivalentes');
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

// ───────── Catálogo propio (búsqueda rápida sin depender de Gutendex) ─────────
// Gutenberg publica su catálogo completo como CSV. Se baja una vez por
// instancia del servidor y se busca en memoria: una búsqueda tarda milisegundos.

function sinTildes(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

// CSV con comillas, comas y saltos de línea dentro de los campos.
function filasCSV(txt, alFila) {
  let campo = '', fila = [], comillas = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (comillas) {
      if (c === '"') { if (txt[i + 1] === '"') { campo += '"'; i++; } else comillas = false; }
      else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === ',') { fila.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && txt[i + 1] === '\n') i++;
      fila.push(campo); campo = '';
      alFila(fila); fila = [];
    } else campo += c;
  }
  if (campo || fila.length) { fila.push(campo); alFila(fila); }
}

// «Dickens, Charles, 1812-1870; Browne, Hablot K. [Illustrator]» → ['Charles Dickens']
function autoresCSV(s) {
  return String(s || '').split(';').filter(function (a) {
    // Solo autores: fuera editores, traductores, ilustradores, prologuistas…
    const rol = /\[([^\]]+)\]/.exec(a);
    return !rol || /author/i.test(rol[1]);
  }).map(function (a) {
    a = a.replace(/\[[^\]]*\]/g, '').replace(/,?\s*-?\d{3,4}\??\s*-\s*\d{0,4}\??/g, '').replace(/,?\s*(BCE|CE|active|fl\.).*$/i, '').trim().replace(/,$/, '');
    return nombre(a);
  }).filter(Boolean).slice(0, 3);
}

function indexar(txt) {
  const porLengua = {};
  let cab = null;
  filasCSV(txt, function (f) {
    if (!cab) { cab = f.map(function (x) { return x.trim().toLowerCase(); }); return; }
    const o = {}; cab.forEach(function (k, i) { o[k] = f[i]; });
    if (!o['text#'] || (o.type && o.type !== 'Text')) return;
    const libro = { id: parseInt(o['text#'], 10), title: String(o.title || '').replace(/\s+/g, ' ').trim(), authors: autoresCSV(o.authors) };
    if (!libro.id || !libro.title) return;
    libro.n = sinTildes(libro.title + ' ' + libro.authors.join(' '));
    libro.nt = sinTildes(libro.title);
    String(o.language || '').split(/[;,]\s*/).forEach(function (l) {
      l = l.trim().toLowerCase();
      if (IDIOMAS.indexOf(l) < 0) return;
      (porLengua[l] = porLengua[l] || []).push(libro);
    });
  });
  return porLengua;
}

let catalogo = null, catalogoPromesa = null;
function cargarCatalogo() {
  if (catalogo) return Promise.resolve(catalogo);
  if (!catalogoPromesa) {
    catalogoPromesa = traer(CATALOGO_URL, 30000, 'text/csv')
      .then(function (txt) { catalogo = indexar(txt); return catalogo; })
      .catch(function (e) { catalogoPromesa = null; throw e; });
  }
  return catalogoPromesa;
}

function buscarEnCatalogo(cat, q, lang, page) {
  const palabras = sinTildes(q).split(' ').filter(function (w) { return w.length > 1 || /\d/.test(w); });
  if (!palabras.length) return [];
  const lista = (cat[lang] || []).filter(function (b) {
    return palabras.every(function (w) { return b.n.indexOf(w) >= 0; });
  });
  lista.sort(function (a, b) {
    const pa = palabras.every(function (w) { return a.nt.indexOf(w) >= 0; }) ? 0 : 1;
    const pb = palabras.every(function (w) { return b.nt.indexOf(w) >= 0; }) ? 0 : 1;
    return pa - pb || a.id - b.id;
  });
  return lista;
}

// Si no está en el idioma pedido, ¿está en otro? También reconoce los clásicos por su nombre en español:
// «crítica de la razón pura» encuentra «The Critique of Pure Reason».
function enOtrosIdiomas(cat, q, lang) {
  const pide = sinTildes(q).split(' ').filter(function (w) { return w.length > 1; });
  if (!pide.length) return [];
  const calza = function (e) {
    const ps = sinTildes(e.es).split(' ');
    return pide.every(function (w) { return ps.indexOf(w) >= 0; });
  };
  const eq = EQUIVALENTES.find(calza);
  return IDIOMAS.filter(function (l) { return l !== lang; }).map(function (l) {
    let busca = q, n = buscarEnCatalogo(cat, q, l, 1).length;
    if (!n && eq && eq[l]) { busca = eq[l]; n = buscarEnCatalogo(cat, busca, l, 1).length; }
    return { lang: l, total: n, q: busca };
  }).filter(function (o) { return o.total; });
}

async function buscar(opts) {
  const q = String(opts && opts.q || '').trim().slice(0, 80);
  const lang = idioma(opts && opts.lang);
  const page = Math.max(1, Math.min(50, parseInt(opts && opts.page, 10) || 1));
  const key = 'b|' + lang + '|' + q.toLowerCase() + '|' + page;
  const ya = leerCache(key);
  if (ya) return ya;

  if (q) {
    try {
      const cat = await cargarCatalogo();
      const todos = buscarEnCatalogo(cat, q, lang, page);
      const POR_PAGINA = 32;
      const libros = todos.slice((page - 1) * POR_PAGINA, page * POR_PAGINA).map(function (b) {
        return { id: b.id, title: b.title, authors: b.authors, lang: lang, cover: portada(b.id), descargas: null };
      });
      const d = { ok: true, total: todos.length, page: page, hayMas: todos.length > page * POR_PAGINA, libros: libros };
      if (!todos.length) d.otros = enOtrosIdiomas(cat, q, lang);
      return guardar(key, d, 6 * 3600 * 1000);
    } catch (e) {
      console.error('[LECTURA] Catálogo de Gutenberg no disponible, uso Gutendex:', e.message);
    }
  }

  const url = GUTENDEX + '?languages=' + lang + '&page=' + page + (q ? '&search=' + encodeURIComponent(q) : '');
  try {
    const d = await traer(url, q ? 25000 : 12000, 'application/json');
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
  if (RE_TITULO.test(p)) return p.length <= 260;
  return p.length <= 90 && RE_ROMANO.test(p);
}

// Ninguna sección demasiado larga: en el teléfono pesaría.
function partir(secciones) {
  const final = [];
  secciones.forEach(function (s) {
    const total = s.p.reduce(function (n, p) { return n + palabras(p); }, 0);
    if (total <= PALABRAS_SECCION * 1.3) { final.push(s); return; }
    const partes = Math.ceil(total / PALABRAS_SECCION);
    let cuenta = 0, trozo = [], n = 1;
    const trozos = [];
    s.p.forEach(function (p) {
      trozo.push(p); cuenta += palabras(p);
      if (cuenta >= PALABRAS_SECCION && n < partes) {
        trozos.push(trozo);
        trozo = []; cuenta = 0; n++;
      }
    });
    if (trozo.length) trozos.push(trozo);
    // El total se cuenta al final: con párrafos muy largos salen menos partes que las previstas.
    trozos.forEach(function (p, i) { final.push({ t: (s.t || 'Parte') + (trozos.length > 1 ? ' (' + (i + 1) + '/' + trozos.length + ')' : ''), p: p }); });
  });
  final.forEach(function (s, i) { if (!s.t) s.t = 'Parte ' + (i + 1); });
  return final;
}

function contar(secciones) {
  return secciones.reduce(function (n, s) { return n + s.p.reduce(function (m, p) { return m + palabras(p); }, 0); }, 0);
}

// Muchos libros traen su tabla de contenidos al principio, y cada línea parecía un capítulo: el índice salía
// dos veces y las primeras entradas no llevaban a ningún texto. Si al comienzo hay tres o más secciones
// hechas solo de líneas cortas y su título se repite más adelante, son esa tabla: se juntan en una.
function sinTablaRepetida(secciones) {
  const clave = function (t) { return sinTildes(t); };
  const gemelos = function (a, b) { return a === b || (Math.min(a.length, b.length) >= 20 && a.slice(0, 20) === b.slice(0, 20)); };
  const esLista = function (s) {
    const n = s.p.reduce(function (m, p) { return m + palabras(p); }, 0);
    return n <= 250 && n / Math.max(1, s.p.length) <= 30;
  };
  const claves = secciones.map(function (s) { return clave(s.t || ''); });
  let fin = 0;
  while (fin < secciones.length && esLista(secciones[fin])) fin++;
  let ultimo = -1, cuantas = 0;
  for (let i = 0; i < fin; i++) {
    if (!claves[i] || !claves.slice(fin).some(function (c) { return gemelos(claves[i], c); })) continue;
    ultimo = i; cuantas++;
  }
  if (cuantas < 3) return secciones;
  const junta = { t: null, p: [] };
  secciones.slice(0, ultimo + 1).forEach(function (s, i) {
    if (s.t && !(i === 0 && s.t === 'Inicio')) junta.p.push(s.t);
    junta.p.push.apply(junta.p, s.p);
  });
  junta.t = 'Inicio';
  return [junta].concat(secciones.slice(ultimo + 1));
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

  // Algunas ediciones ponen los títulos en cursiva («_CANTO PRIMERO_»), y los cantos se repiten en cada parte de la obra.
  let parteDeObra = '';
  for (let i = parrafos.length - 1; i >= 0; i--) if (/^\[(ilustraci[oó]n|illustration)\]$/i.test(parrafos[i])) parrafos.splice(i, 1);
  for (let i = 0; i < parrafos.length; i++) {
    const m = /^_([^_\n]{3,60})_$/.exec(parrafos[i]);
    if (!m || m[1] !== m[1].toUpperCase()) continue;
    if (/^(INFIERNO|PURGATORIO|PARA[IÍ]SO)\.?$/.test(m[1])) { parteDeObra = m[1][0] + m[1].slice(1).toLowerCase().replace('.', ''); parrafos.splice(i, 1); i--; }
    else if (RE_TITULO.test(m[1])) parrafos[i] = m[1][0] + m[1].slice(1).toLowerCase() + (parteDeObra ? ' · ' + parteDeObra : '');
  }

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

  // Antes de quitar las secciones vacías: en la tabla de contenidos, la mayoría lo está.
  secciones = sinTablaRepetida(secciones).filter(function (s) { return s.p.length; });
  if (secciones.length && !secciones[0].t) secciones[0].t = 'Inicio';

  // Sin capítulos reconocibles: se corta por largo.
  if (secciones.length < 2) {
    const todos = secciones.length ? secciones[0].p : parrafos;
    secciones = [{ t: null, p: todos }];
  }

  const final = partir(secciones);
  meta.palabras = contar(final);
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

module.exports = { partir: partir, contar: contar, buscar: buscar, libro: libro, procesar: procesar, nombre: nombre, CLASICOS_ES: CLASICOS_ES, indexar: indexar, buscarEnCatalogo: buscarEnCatalogo, enOtrosIdiomas: enOtrosIdiomas, autoresCSV: autoresCSV };

// logodemocracy-api/src/services/lectura/storyweaver.js
//
// Historias ilustradas de StoryWeaver (Pratham Books). Todo su contenido está
// bajo licencia Creative Commons CC BY 4.0: se puede leer y compartir dando
// crédito a autores, ilustradores, traductores y editorial. Aquí solo usamos
// su catálogo abierto; la lectura ocurre en el lector de StoryWeaver.

'use strict';

const API = 'https://storyweaver.org.in/api/v1/books-search';
const UA = 'LogoDemocracy-Lector/1.0 (+https://logodemocracy.tech)';
const LENGUAS = { es: 'Spanish', en: 'English', fr: 'French', pt: 'Portuguese' };
// Niveles de StoryWeaver: el «5» es el más fácil («Emergent», menos de 50 palabras).
const NIVELES = { facil: ['5', '1'], medio: ['2', '3'], avanzado: ['4'] };
const NIVEL_TXT = { '5': 'Primeras lecturas', '1': 'Nivel 1', '2': 'Nivel 2', '3': 'Nivel 3', '4': 'Nivel 4' };

const cache = new Map();

function personas(lista) {
  return (Array.isArray(lista) ? lista : []).map(function (p) { return p && p.name; }).filter(Boolean);
}

function portada(c) {
  const sizes = c && c.sizes;
  if (Array.isArray(sizes) && sizes.length) {
    const s = sizes[Math.min(2, sizes.length - 1)];
    return s && s.url || null;
  }
  return null;
}

function mapear(b) {
  return {
    id: b.id,
    slug: b.slug,
    title: b.title,
    description: b.description || '',
    lang: b.language,
    level: String(b.level || ''),
    levelText: NIVEL_TXT[String(b.level)] || ('Nivel ' + b.level),
    cover: portada(b.coverImage),
    authors: personas(b.authors),
    illustrators: personas(b.illustrators),
    originalAuthors: Array.isArray(b.original_authors) ? b.original_authors : [],
    publisher: b.publisher && b.publisher.name || null,
    url: 'https://storyweaver.org.in/en/stories/' + encodeURIComponent(b.slug),
    license: 'CC BY 4.0'
  };
}

async function buscar(opts) {
  const q = String(opts && opts.q || '').trim().slice(0, 80);
  const lang = LENGUAS[String(opts && opts.lang || 'es').slice(0, 2)] || 'Spanish';
  const nivel = NIVELES[opts && opts.nivel] || null;
  const page = Math.max(1, Math.min(100, parseInt(opts && opts.page, 10) || 1));
  let url = API + '?page=' + page + '&per_page=12&languages[]=' + encodeURIComponent(lang);
  if (q) url += '&query=' + encodeURIComponent(q);
  if (nivel) url += nivel.map(function (n) { return '&levels[]=' + n; }).join('');

  const e0 = cache.get(url);
  if (e0 && e0.hasta > Date.now()) return e0.v;

  const ctrl = new AbortController();
  const t = setTimeout(function () { ctrl.abort(); }, 9000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': UA, 'Accept': 'application/json' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    const meta = d.metadata || {};
    const out = {
      ok: true,
      total: meta.hits || 0,
      page: page,
      hayMas: page < (meta.totalPages || 0),
      historias: (d.data || []).filter(function (b) { return b && b.slug; }).map(mapear)
    };
    cache.set(url, { v: out, hasta: Date.now() + 6 * 3600 * 1000 });
    if (cache.size > 60) cache.delete(cache.keys().next().value);
    return out;
  } catch (e) {
    console.error('[LECTURA] StoryWeaver no respondió:', e.message);
    const err = new Error('La biblioteca de StoryWeaver no respondió. Intenta de nuevo en un momento.');
    err.status = 503;
    throw err;
  } finally {
    clearTimeout(t);
  }
}

module.exports = { buscar: buscar, mapear: mapear, NIVELES: NIVELES };

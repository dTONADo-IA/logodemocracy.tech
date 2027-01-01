// /api/lectura — bibliotecas abiertas: libros completos (Project Gutenberg y clásicos de Wikisource)
// e historias ilustradas (StoryWeaver). Solo lectura de catálogos públicos;
// la evidencia de lectura se registra en /api/reyfilosofo/aprendizaje/lectura.

'use strict';

const express = require('express');
const router = express.Router();
const gutenberg = require('../services/lectura/gutenberg');
const wikisource = require('../services/lectura/wikisource');
const storyweaver = require('../services/lectura/storyweaver');

function cachear(res, segundos) {
  res.set('Cache-Control', 'public, max-age=300, s-maxage=' + segundos + ', stale-while-revalidate=86400');
}

function fallo(res, e) {
  res.status(e.status || 500).json({ ok: false, error: e.status ? e.message : 'No se pudo completar la búsqueda.' });
}

router.get('/libros', async function (req, res) {
  try {
    const q = String(req.query.q || '').trim().slice(0, 80);
    const primera = !(parseInt(req.query.page, 10) > 1);
    const clasicos = primera ? wikisource.buscar(q, String(req.query.lang || 'es').toLowerCase().slice(0, 2)) : [];
    let d;
    try {
      d = Object.assign({}, await gutenberg.buscar({ q: q, lang: req.query.lang, page: req.query.page }));
    } catch (e) {
      if (!clasicos.length) throw e;
      d = { ok: true, total: 0, page: 1, hayMas: false, libros: [], respaldo: true };
    }
    // Sin búsqueda van en su propio estante; con búsqueda, primero entre los resultados.
    if (clasicos.length && !q) d.clasicos = wikisource.estantes();
    if (clasicos.length && q) {
      d.libros = clasicos.concat(d.libros); d.total += clasicos.length; delete d.otros;
    }
    cachear(res, d.respaldo ? 300 : 86400);
    res.json(d);
  } catch (e) { fallo(res, e); }
});

router.get('/libros/:id', async function (req, res) {
  try {
    const d = /^ws-/.test(req.params.id) ? await wikisource.libro(req.params.id) : await gutenberg.libro(req.params.id);
    // ?resumen=1: partes, palabras y final, para comprobar que un libro llegó entero sin bajarlo.
    if (req.query.resumen) {
      return res.json({ ok: true, title: d.meta.title, palabras: d.meta.palabras, partes: d.secciones.map(function (s) { return s.t; }),
        final: d.secciones.filter(function (s) { return s.t !== 'Notas'; }).slice(-1)[0].p.slice(-1)[0].slice(-160) });
    }
    cachear(res, 30 * 86400);
    res.json(d);
  } catch (e) { fallo(res, e); }
});

router.get('/historias', async function (req, res) {
  try {
    const d = await storyweaver.buscar({ q: req.query.q, lang: req.query.lang, nivel: req.query.nivel, page: req.query.page });
    cachear(res, 86400);
    res.json(d);
  } catch (e) { fallo(res, e); }
});

module.exports = router;

// /api/lectura — bibliotecas abiertas: libros completos (Project Gutenberg)
// e historias ilustradas (StoryWeaver). Solo lectura de catálogos públicos;
// la evidencia de lectura se registra en /api/reyfilosofo/aprendizaje/lectura.

'use strict';

const express = require('express');
const router = express.Router();
const gutenberg = require('../services/lectura/gutenberg');
const storyweaver = require('../services/lectura/storyweaver');

function cachear(res, segundos) {
  res.set('Cache-Control', 'public, max-age=300, s-maxage=' + segundos + ', stale-while-revalidate=86400');
}

function fallo(res, e) {
  res.status(e.status || 500).json({ ok: false, error: e.status ? e.message : 'No se pudo completar la búsqueda.' });
}

router.get('/libros', async function (req, res) {
  try {
    const d = await gutenberg.buscar({ q: req.query.q, lang: req.query.lang, page: req.query.page });
    cachear(res, d.respaldo ? 300 : 86400);
    res.json(d);
  } catch (e) { fallo(res, e); }
});

router.get('/libros/:id', async function (req, res) {
  try {
    const d = await gutenberg.libro(req.params.id);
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

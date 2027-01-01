// Clave personal de Groq: guardar, consultar y borrar. Nunca se devuelve la clave, solo sus 4 últimos caracteres.
'use strict';
const express = require('express');
const { requireAuth } = require('../middlewares/auth');
const { limitar, num } = require('../middlewares/rateLimit');
const servicio = require('../services/userGroqKey');
const { disponible } = require('../../../modules/clavePropia');

const router = express.Router();
const id = req => String(req.user._id || req.user.id);
const limite = limitar([{ nombre: 'user_groq_save', max: num(process.env.RL_USER_GROQ_SAVE, 10), ventanaSeg: 3600, clave: id }],
  'Demasiados cambios de clave. Intenta de nuevo más tarde.');
const h = fn => async (req, res) => {
  try { res.json(await fn(req)); }
  catch (e) {
    if (e.code === 'GROQ_KEY_INVALID') return res.status(400).json({ error: e.message });
    console.error('[CLAVE-PROPIA]', e.message);
    res.status(500).json({ error: 'No se pudo completar. Intenta de nuevo.' });
  }
};

router.use((req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
router.use(requireAuth);
router.get('/groq', h(async req => disponible() ? Object.assign({ disponible: true }, await servicio.statusForUser(id(req))) : { disponible: false }));
router.put('/groq', (req, res, next) => disponible() ? next() : res.status(404).json({ error: 'Función no disponible.' }), limite,
  h(req => servicio.saveForUser(id(req), req.body && req.body.clave)));
router.delete('/groq', h(req => servicio.deleteForUser(id(req))));
// La clave de Tavily, para las búsquedas de Clío. Mismas reglas.
const tavily = require('../services/userTavilyKey'), siHay = (req, res, next) => disponible() ? next() : res.status(404).json({ error: 'Función no disponible.' });
router.get('/tavily', h(async req => disponible() ? Object.assign({ disponible: true }, await tavily.statusForUser(id(req))) : { disponible: false }));
router.put('/tavily', siHay, limite, h(req => tavily.saveForUser(id(req), req.body && req.body.clave)));
router.delete('/tavily', h(req => tavily.deleteForUser(id(req))));
module.exports = router;

// ¿En qué se parece? · análisis y conversación (mirada de Bateson).
'use strict';
const express = require('express');
const router = express.Router();
const { optionalAuth } = require('../middlewares/auth');
const { mongooseServerless } = require('../config/mongooseServerless');
const motor = require('../services/parecido/bateson');

// Preguntas al chat por comparación: sin sesión, pocas; con sesión, más.
const MAX_INVITADO = parseInt(process.env.PARECIDO_CHAT_INVITADO || '6', 10);
const MAX_CUENTA = parseInt(process.env.PARECIDO_CHAT_CUENTA || '30', 10);
const err = (res, e) => res.status(e.status || 500).json({ error: e.message || 'Error interno' });

router.get('/estado', (req, res) => {
  res.json({ version: motor.VERSION, ia: !!process.env.GROQ_API_KEY, chat: { invitado: MAX_INVITADO, cuenta: MAX_CUENTA } });
});

router.post('/analizar', async (req, res) => {
  try { res.json(await motor.analizar(req.body)); } catch (e) { err(res, e); }
});

router.post('/conversar', mongooseServerless, optionalAuth, async (req, res) => {
  try {
    const b = req.body || {};
    const historial = Array.isArray(b.historial) ? b.historial : [];
    const usadas = historial.filter(m => m && m.rol !== 'ia').length;
    const max = req.user ? MAX_CUENTA : MAX_INVITADO;
    if (usadas >= max) {
      return res.status(429).json({ error: req.user
        ? 'Llegaste al máximo de preguntas para esta comparación. Puedes empezar una comparación nueva.'
        : 'Llegaste al máximo de preguntas sin cuenta. Inicia sesión para seguir conversando.', limite: true, conCuenta: !!req.user });
    }
    const r = await motor.conversar({ mensaje: b.mensaje, historial, comparacion: b.comparacion });
    res.json(Object.assign(r, { quedan: Math.max(0, max - usadas - 1), conCuenta: !!req.user }));
  } catch (e) { err(res, e); }
});

module.exports = router;

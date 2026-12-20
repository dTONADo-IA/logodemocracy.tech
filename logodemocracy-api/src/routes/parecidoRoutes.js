// ¿En qué se parece? · análisis, conversación, formulación propia y evidencia
// de aprendizaje (se suma a la hipótesis de Rey Filósofo).
'use strict';
const express = require('express');
const router = express.Router();
const { optionalAuth } = require('../middlewares/auth');
const userGroqKey = require('../services/userGroqKey');
const { sendCapacityExhausted } = require('../middlewares/aiCapacity');
const { mongooseServerless } = require('../config/mongooseServerless');
const motor = require('../services/parecido/bateson');
const ia = require('../services/parecido/proveedores');
const recorder = require('../services/rf/evidenceRecorder');
const comparacion = require('../services/rf/comparisonHypothesis');
const { limitar, clientIp, num } = require('../middlewares/rateLimit');

// Preguntas al chat por comparación: sin sesión, pocas; con sesión, más.
const MAX_INVITADO = parseInt(process.env.PARECIDO_CHAT_INVITADO || '6', 10);
const MAX_CUENTA = parseInt(process.env.PARECIDO_CHAT_CUENTA || '30', 10);
const err = (res, e) => {
  if (sendCapacityExhausted(res, res.locals.aiRequest, e)) return;
  return res.status(e.status || 500).json({ error: e.message || 'Error interno' });
};
async function obtenerClavePersonal(req) {
  if (!req.user) return undefined;
  try {
    return (await userGroqKey.getForUser(req.user._id || req.user.id)) || undefined;
  } catch (_) {
    return undefined;
  }
}

// Cupo DIARIO de uso de IA, contado en el servidor (MongoDB).
// El tope por comparación (MAX_INVITADO / MAX_CUENTA) se sigue calculando
// con el historial del navegador, porque es solo una guía de la
// conversación: empezar una comparación nueva es legítimo. Lo que no se
// puede eludir borrando el historial es este cupo diario:
//   - con cuenta: por usuario,
//   - sin cuenta: por conexión (IP); es más generoso que el tope por
//     comparación porque un curso entero puede compartir la misma IP.
const UN_DIA = 24 * 60 * 60;
const cupoDiarioIA = limitar([
  {
    nombre: 'parecido_ia_cuenta', ventanaSeg: UN_DIA,
    max: num(process.env.PARECIDO_IA_DIA_CUENTA, 300),
    clave: req => (req.user ? String(req.user._id || req.user.id) : null)
  },
  {
    nombre: 'parecido_ia_invitado', ventanaSeg: UN_DIA,
    max: num(process.env.PARECIDO_IA_DIA_INVITADO, 80),
    clave: req => (req.user ? null : clientIp(req))
  }
], req => (req.user
  ? 'Llegaste al uso diario de IA de «¿En qué se parece?». Vuelve mañana.'
  : 'Se alcanzó el uso diario sin cuenta desde esta conexión. Inicia sesión para seguir.'),
req => ({ conCuenta: !!req.user }));

const conIdentidad = [mongooseServerless, optionalAuth, (req, res, next) => {
  res.locals.aiRequest = req;
  next();
}, cupoDiarioIA];

// Registrar evidencia nunca rompe la experiencia: si falla, la respuesta sigue.
async function registrar(req, data) {
  if (req.body && req.body.ejemplo) return false;   // los ejemplos guiados no cuentan como evidencia
  try {
    const sid = req.body && req.body.sessionId;
    await recorder.adoptGuestEvidence(req, sid);
    const owner = recorder.resolveOwner(req, sid);
    if (!owner) return false;
    const doc = await recorder.record(owner, Object.assign({ source: 'parecido', judge: 'ia', context: { module: 'parecido' } }, data));
    return !!doc;
  } catch (e) {
    console.error('[PARECIDO] No se pudo registrar evidencia:', e.message);
    return false;
  }
}

router.get('/estado', async (req, res) => {
  const out = { version: motor.VERSION, ia: Object.values(ia.configurados()).some(Boolean), proveedores: ia.configurados(), chat: { invitado: MAX_INVITADO, cuenta: MAX_CUENTA } };
  if (req.query.probar === '1') out.prueba = await ia.probar();
  res.json(out);
});

router.post('/analizar', conIdentidad, async (req, res) => {
  try {
    const personalGroqKey = await obtenerClavePersonal(req);
    const r = await motor.analizar(req.body, { personalGroqKey });
    r.registrado = await registrar(req, {
      kind: 'parecido_comparacion',
      observation: { a: r.entrada.a, b: r.entrada.b, nivel_intuicion: r.tu_intuicion.nivel, profundidad: r.motor.profundidad, huella: r.traza.huella }
    });
    res.json(r);
  } catch (e) { err(res, e); }
});

router.post('/formulacion', conIdentidad, async (req, res) => {
  try {
    const b = req.body || {};
    const c = b.comparacion || {};
    const preguntas = Math.max(0, Math.min(99, parseInt(b.preguntas, 10) || 0));
    const personalGroqKey = await obtenerClavePersonal(req);
    const r = await motor.evaluarFormulacion({
      texto: b.texto, comparacion: c, personalGroqKey
    });
    const e = c.entrada || {};
    r.registrado = await registrar(req, {
      kind: 'parecido_formulacion',
      observation: { a: String(e.a || '').slice(0, 120), b: String(e.b || '').slice(0, 120), nivel: r.nivel, preguntas, texto: r.texto },
      help_level: comparacion.helpLevel(preguntas)
    });
    res.json(r);
  } catch (e) { err(res, e); }
});

router.post('/conversar', conIdentidad, async (req, res) => {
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
    const personalGroqKey = await obtenerClavePersonal(req);
    const r = await motor.conversar({
      mensaje: b.mensaje, historial, comparacion: b.comparacion, personalGroqKey
    });
    res.json(Object.assign(r, { quedan: Math.max(0, max - usadas - 1), conCuenta: !!req.user }));
  } catch (e) { err(res, e); }
});

module.exports = router;

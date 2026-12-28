// Argos · piloto apagado (la compuerta de modulosSitio.js cierra /api/argos). Solo lee datos oficiales de la Cámara.
'use strict';
const router = require('express').Router();
const { limitar, clientIp, num } = require('../middlewares/rateLimit');
const camara = require('../services/argos/camara');
const conBase = (req, res, next) => { require('../config/mongooseServerless').connectMongoServerless().then(() => next(), () => next()); };
const cupo = limitar([{ nombre: 'argos_ip', ventanaSeg: 3600, max: num(process.env.ARGOS_IP_HORA, 60), clave: req => clientIp(req) }], 'Demasiadas consultas seguidas. Espera unos minutos.');
const responder = fn => async (req, res) => {
  res.set('Cache-Control', 'no-store');   // apagado, nada debe quedar en la CDN
  try { res.json(await fn(req)); } catch (e) { res.status(e.status || 500).json({ error: e.status ? e.message : 'Error interno' }); }
};
router.get('/personas', conBase, cupo, responder(async () => { const g = await camara.personas(); return { personas: g.l, consultado: new Date(g.t).toISOString() }; }));
router.get('/ficha/:id', conBase, cupo, responder(req => camara.ficha(req.params.id)));
module.exports = router;

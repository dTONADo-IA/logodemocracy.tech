// Montado en /api/municipal. Función nueva con su interruptor («municipal»). Todo exige una cuenta.
'use strict';
const express = require('express');
const { requireAuth } = require('../middlewares/auth');
const { limitar } = require('../services/agora/limites');
const M = require('../controllers/municipalController');
const r = express.Router();
r.use(requireAuth);
r.get('/comuna', M.comuna);
r.get('/casos', M.casos);
r.post('/casos', limitar('aporte'), M.crear);
r.post('/casos/:numero/evaluar', limitar('perfil'), M.evaluar);
r.delete('/casos/:numero/nombre', M.quitarNombre);
r.get('/panel', M.soloAutoridad, M.panel);
r.post('/panel/:numero/responder', M.soloAutoridad, limitar('admin'), M.responder);
r.post('/panel/:numero/revisar', M.soloAutoridad, limitar('admin'), M.revisar);
r.post('/equipo/ejemplo', M.soloEquipo, limitar('admin'), M.ejemplo);
r.post('/equipo/:numero/retirar', M.soloEquipo, limitar('admin'), M.retirar);
module.exports = r;

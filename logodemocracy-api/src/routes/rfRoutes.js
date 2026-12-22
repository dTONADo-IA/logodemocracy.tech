const express = require('express');
const router = express.Router();
const rfController = require('../controllers/rfController');
const { cupoIA, texto } = require('../middlewares/cupoIA');

// Identifica a la persona (si inició sesión) y descuenta de su cupo diario de IA.
const cupoTutor = cupoIA('tutor', req => !!(req.body && req.body.sessionId && (texto(req.body.content) || texto(req.body.message))));

// Paso 2: Endpoint maestro del proceso cognitivo extremo a extremo
router.post('/process', cupoTutor, rfController.process);
router.post('/message', cupoTutor, rfController.process);

module.exports = router;

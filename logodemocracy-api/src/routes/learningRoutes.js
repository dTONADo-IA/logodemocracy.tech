// /api/reyfilosofo/aprendizaje — hipótesis y evidencia de aprendizaje.

const express = require('express');
const router = express.Router();
const c = require('../controllers/learningController');
const { optionalAuth } = require('../middlewares/auth');

router.get('/hipotesis', optionalAuth, c.getHypothesis);
router.get('/ejemplo', c.getEjemplo);
router.post('/ciclo', optionalAuth, c.recordCiclo);
router.post('/cefiro', optionalAuth, c.recordCefiro);
router.get('/insignias', optionalAuth, c.getInsignias);
router.get('/crecimiento', optionalAuth, c.getCrecimiento);
router.post('/crecimiento', optionalAuth, c.recordSegundaVuelta);
router.get('/evidencia', optionalAuth, c.listEvidence);
router.post('/cuestionar', optionalAuth, c.contest);
router.post('/principia', optionalAuth, c.recordPrincipia);
router.post('/lectura', optionalAuth, c.recordLectura);
router.get('/viaje', optionalAuth, c.getViaje);
router.post('/viaje', optionalAuth, c.recordViaje);
router.post('/retirar-cuestionamiento', optionalAuth, c.withdrawContest);
router.delete('/evidencia/:id', optionalAuth, c.deleteOne);
// Borrado total por POST para poder exigir confirmación en el cuerpo.
router.post('/evidencia/borrar-todo', optionalAuth, c.deleteAll);

module.exports = router;

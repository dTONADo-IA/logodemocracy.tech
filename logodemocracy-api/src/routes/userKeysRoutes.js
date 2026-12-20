'use strict';

const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middlewares/auth');
const { limitar, num } = require('../middlewares/rateLimit');
const controller = require('../controllers/userKeysController');

const porUsuario = req => String(req.user && (req.user._id || req.user.id || req.user.userId) || '');

const limiteValidar = limitar([
  {
    nombre: 'user_groq_validate',
    max: num(process.env.RL_USER_GROQ_VALIDATE, 10),
    ventanaSeg: 60 * 60,
    clave: porUsuario
  }
], 'Demasiadas validaciones de clave Groq. Intenta nuevamente más tarde.');

const limiteGuardar = limitar([
  {
    nombre: 'user_groq_save',
    max: num(process.env.RL_USER_GROQ_SAVE, 10),
    ventanaSeg: 60 * 60,
    clave: porUsuario
  }
], 'Demasiados cambios de clave Groq. Intenta nuevamente más tarde.');

router.use(requireAuth);
router.post('/groq/validate', limiteValidar, controller.validate);
router.put('/groq', limiteGuardar, controller.save);
router.get('/groq', controller.status);
router.delete('/groq', controller.remove);

module.exports = router;

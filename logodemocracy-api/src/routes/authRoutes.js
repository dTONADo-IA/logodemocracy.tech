const express = require('express');
const router = express.Router();

const {
  register,
  login,
  me,
  forgotPassword,
  resetPassword,
  resendVerification,
  verifyEmail
} = require('../controllers/authController');

const { requireAuth } = require('../middlewares/auth');
const { limitar, clientIp, num } = require('../middlewares/rateLimit');

// Límites contra fuerza bruta y abuso (configurables por variable de entorno).
const correo = req => String((req.body && req.body.email) || '').trim().toLowerCase();
const QUINCE_MIN = 15 * 60, UNA_HORA = 60 * 60;

const limiteLogin = limitar([
  { nombre: 'login_ip', max: num(process.env.RL_LOGIN_IP, 20), ventanaSeg: QUINCE_MIN, clave: clientIp },
  { nombre: 'login_correo', max: num(process.env.RL_LOGIN_CORREO, 8), ventanaSeg: QUINCE_MIN, clave: correo }
], 'Demasiados intentos de inicio de sesión. Espera unos minutos e intenta de nuevo.');

const limiteRegistro = limitar([
  { nombre: 'registro_ip', max: num(process.env.RL_REGISTRO_IP, 10), ventanaSeg: UNA_HORA, clave: clientIp }
], 'Demasiados registros desde esta conexión. Intenta más tarde.');

const limiteRecuperar = limitar([
  { nombre: 'recuperar_ip', max: num(process.env.RL_RECUPERAR_IP, 10), ventanaSeg: UNA_HORA, clave: clientIp },
  { nombre: 'recuperar_correo', max: num(process.env.RL_RECUPERAR_CORREO, 3), ventanaSeg: UNA_HORA, clave: correo }
], 'Demasiadas solicitudes de recuperación. Intenta más tarde.');

const limiteRestablecer = limitar([
  { nombre: 'restablecer_ip', max: num(process.env.RL_RESTABLECER_IP, 15), ventanaSeg: UNA_HORA, clave: clientIp }
], 'Demasiados intentos. Intenta más tarde.');

const cuenta = req => String(req.user._id);
const limiteReenvio = limitar([
  { nombre: 'confirmar_envio', max: num(process.env.RL_CONFIRMAR_ENVIO, 3), ventanaSeg: UNA_HORA, clave: cuenta }
], 'Ya te enviamos varios enlaces. Revisa tu correo, también en spam, o espera una hora.');
const limiteConfirmar = limitar([
  { nombre: 'confirmar_cuenta', max: num(process.env.RL_CONFIRMAR, 15), ventanaSeg: UNA_HORA, clave: cuenta }
], 'Demasiados intentos. Intenta más tarde.');

router.post('/register', limiteRegistro, register);
router.post('/login', limiteLogin, login);
router.get('/me', requireAuth, me);

router.post('/forgot-password', limiteRecuperar, forgotPassword);
router.post('/reset-password', limiteRestablecer, resetPassword);

router.post('/resend-verification', requireAuth, limiteReenvio, resendVerification);
router.post('/verify-email', requireAuth, limiteConfirmar, verifyEmail);

module.exports = router;

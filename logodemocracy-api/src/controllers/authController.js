const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const PedagogicalProfile = require('../models/PedagogicalProfile');
const LearningMap = require('../models/LearningMap');
const { sendPasswordResetEmail, sendVerificationEmail } = require('../services/emailService');
const { sesionInvitado } = require('../middlewares/entradaSegura');

const CORREO_RE = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;
const CLAVE_MAX = 200;

const PASSWORD_RESET_EXPIRES_MS = 60 * 60 * 1000;
const EMAIL_VERIFY_EXPIRES_MS = 48 * 60 * 60 * 1000;
const EMAIL_ESPERA_MS = 8000;

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

const normalizeEmail = (email) => {
  return typeof email === 'string' ? email.trim().toLowerCase().slice(0, 254) : '';
};

const hashResetToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

/**
 * Envía el enlace para confirmar el correo. Devuelve true si salió.
 * El código va después de "#": así no queda en registros ni en la cabecera Referer.
 */
async function enviarConfirmacion(user) {
  const token = crypto.randomBytes(32).toString('hex');
  await User.updateOne({ _id: user._id }, { $set: {
    emailVerifyTokenHash: hashResetToken(token),
    emailVerifyExpires: new Date(Date.now() + EMAIL_VERIFY_EXPIRES_MS)
  } });
  const base = (process.env.SITE_URL || 'https://www.logodemocracy.tech').replace(/\/+$/, '');
  let reloj;
  try {
    await Promise.race([
      sendVerificationEmail({ toEmail: user.email, verifyUrl: `${base}/pages/confirmar-correo.html#t=${token}` }),
      new Promise((_, no) => { reloj = setTimeout(() => no(new Error('tiempo agotado')), EMAIL_ESPERA_MS); })
    ]);
    return true;
  } catch (e) {
    console.error('[Auth] No se pudo enviar la confirmación de correo:', e.message);
    return false;
  } finally { clearTimeout(reloj); }
}

exports.resendVerification = async (req, res, next) => {
  try {
    if (req.user.emailVerifiedAt) return res.json({ confirmado: true });
    if (!await enviarConfirmacion(req.user)) {
      return res.status(503).json({ error: 'No pudimos enviar el correo. Intenta de nuevo en unos minutos.' });
    }
    res.json({ enviado: true });
  } catch (error) {
    next(error);
  }
};

/*
 * Exige la sesión de la misma cuenta. Así, si alguien se registra con un correo ajeno,
 * que su dueño abra el enlace por error no confirma la cuenta de esa otra persona.
 */
exports.verifyEmail = async (req, res, next) => {
  try {
    if (req.user.emailVerifiedAt) return res.json({ confirmado: true });
    const token = typeof req.body.token === 'string' ? req.body.token : '';
    const user = /^[a-f0-9]{64}$/.test(token) ? await User.findOneAndUpdate(
      { _id: req.user._id, emailVerifyTokenHash: hashResetToken(token), emailVerifyExpires: { $gt: new Date() } },
      { $set: { emailVerifiedAt: new Date() }, $unset: { emailVerifyTokenHash: 1, emailVerifyExpires: 1 } },
      { new: true }
    ) : null;
    if (!user) {
      return res.status(400).json({ error: 'El enlace no corresponde a esta cuenta o ya venció. Pide uno nuevo en «Mi cuenta».' });
    }
    res.json({ confirmado: true });
  } catch (error) {
    next(error);
  }
};

exports.register = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const name = typeof req.body.name === 'string' ? req.body.name.trim().slice(0, 80) : '';
    const sessionId = sesionInvitado(req.body.sessionId);

    if (!email || typeof password !== 'string' || !password || !name) {
      return res.status(400).json({ error: 'Email, contraseña y nombre son obligatorios.' });
    }

    // Misma regla que el restablecimiento de contraseña.
    if (password.length < 8 || password.length > CLAVE_MAX) {
      return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres.' });
    }
    if (!CORREO_RE.test(normalizeEmail(email))) {
      return res.status(400).json({ error: 'Escribe un correo electrónico válido.' });
    }

    const normalizedEmail = normalizeEmail(email);

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ error: 'El correo electrónico ya está registrado.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      email: normalizedEmail,
      passwordHash,
      name
    });

    /* MIGRACIÓN O CREACIÓN ATÓMICA DE MEMORIAS 1 y 2 */
    let profile = null;
    let learningMap = null;

    if (sessionId) {
      // Si el usuario era invitado y tenía progreso local, vinculamos su cuenta real
      profile = await PedagogicalProfile.findOneAndUpdate(
        { sessionId, userId: { $exists: false } },
        { $set: { userId: user._id } },
        { new: true }
      );

      learningMap = await LearningMap.findOneAndUpdate(
        { sessionId, userId: { $exists: false } },
        { $set: { userId: user._id } },
        { new: true }
      );
    }

    if (!profile) {
      profile = await PedagogicalProfile.create({ userId: user._id });
    }

    if (!learningMap) {
      learningMap = await LearningMap.create({ userId: user._id });
    }

    const correoEnviado = await require('../../../modules/modulosSitio').activa('correo-confirmado') && await enviarConfirmacion(user);
    const token = generateToken(user._id);

    res.status(201).json({
      token,
      correoEnviado,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const { password } = req.body;

    const user = await User.findOne({ email });

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Credenciales inválidas.' });
    }

    const token = generateToken(user._id);

    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.me = async (req, res) => {
  res.json({ user: req.user });
};

/*
 * Solicitud de recuperación.
 *
 * La respuesta pública es siempre la misma para evitar revelar
 * si un correo está registrado.
 */
exports.forgotPassword = async (req, res, next) => {
  const genericResponse = {
    message: 'Si existe una cuenta asociada a ese correo, recibirás un enlace para restablecer la contraseña.'
  };

  try {
    const email = normalizeEmail(req.body.email);

    if (!email) {
      return res.status(200).json(genericResponse);
    }

    const user = await User.findOne({ email })
      .select('+passwordResetTokenHash +passwordResetExpires');

    if (!user) {
      return res.status(200).json(genericResponse);
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenHash = hashResetToken(resetToken);
    const resetExpires = new Date(Date.now() + PASSWORD_RESET_EXPIRES_MS);

    user.passwordResetTokenHash = resetTokenHash;
    user.passwordResetExpires = resetExpires;
    await user.save();

    const resetBaseUrl =
      process.env.PASSWORD_RESET_URL || 'https://www.logodemocracy.tech/';

    const separator = resetBaseUrl.includes('?') ? '&' : '?';
    const resetUrl =
      `${resetBaseUrl}${separator}reset_token=${encodeURIComponent(resetToken)}`;

    try {
      await sendPasswordResetEmail({
        toEmail: user.email,
        toName: user.name,
        resetUrl
      });
    } catch (emailError) {
      /*
       * No devolvemos el error al usuario porque eso podría revelar
       * que el correo existe. Invalidamos el token si el envío falló.
       */
      console.error(
        '[Auth] Error enviando correo de recuperación:',
        emailError.message
      );

      user.passwordResetTokenHash = null;
      user.passwordResetExpires = null;
      await user.save();
    }

    return res.status(200).json(genericResponse);
  } catch (error) {
    next(error);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const resetToken = String(req.body.token || '');
    const newPassword = String(req.body.password || '');

    if (!resetToken || !newPassword) {
      return res.status(400).json({
        error: 'El enlace de recuperación y la nueva contraseña son obligatorios.'
      });
    }

    if (newPassword.length < 8 || newPassword.length > CLAVE_MAX) {
      return res.status(400).json({
        error: 'La contraseña debe tener al menos 8 caracteres.'
      });
    }

    const resetTokenHash = hashResetToken(resetToken);

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    const user = await User.findOneAndUpdate(
      {
        passwordResetTokenHash: resetTokenHash,
        passwordResetExpires: { $gt: new Date() }
      },
      {
        // El enlace llegó a ese correo: también queda confirmado.
        $set: { passwordHash, passwordChangedAt: new Date(), emailVerifiedAt: new Date() },
        $unset: {
          passwordResetTokenHash: 1,
          passwordResetExpires: 1
        }
      },
      { new: true }
    );

    if (!user) {
      return res.status(400).json({
        error: 'El enlace de recuperación no es válido o ha expirado.'
      });
    }

    // Igual que en el login normal:
    // el cambio de contraseña también deja la sesión iniciada.
    const token = generateToken(user._id);

    return res.json({
      message: 'Contraseña actualizada correctamente.',
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
};

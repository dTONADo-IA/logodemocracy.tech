const jwt = require('jsonwebtoken');
const User = require('../models/User');

const OCULTOS = '-passwordHash -password';

/**
 * Persona dueña del token de sesión, o null.
 * Con el mismo secreto se firman otros tokens (por ejemplo, los enlaces de avatar):
 * llevan "purpose" y nunca sirven como sesión.
 */
async function personaDelToken(req) {
  const cabecera = String(req.headers.authorization || '');
  if (!cabecera.startsWith('Bearer ')) return null;
  const d = jwt.verify(cabecera.slice(7).trim(), process.env.JWT_SECRET, { algorithms: ['HS256'] });
  if (d.purpose || typeof d.id !== 'string') return null;
  const user = await User.findById(d.id).select(OCULTOS);
  if (!user) return null;
  // Cambiar la contraseña cierra las sesiones anteriores ("iat" viene en segundos).
  if (user.passwordChangedAt && d.iat < Math.floor(new Date(user.passwordChangedAt).getTime() / 1000)) return null;
  return user;
}

const requireAuth = async (req, res, next) => {
  if (!String(req.headers.authorization || '').startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Acceso denegado. Token no proporcionado.' });
  }
  try {
    const user = await personaDelToken(req);
    if (!user) return res.status(401).json({ error: 'Usuario no encontrado o sesión inválida.' });
    req.user = user;
  } catch (error) {
    return res.status(401).json({ error: 'Token expirado o inválido.' });
  }
  next();
};

/* Middleware opcional para capturar identidad en rutas híbridas (Sincronizado / Invitado) */
const optionalAuth = async (req, res, next) => {
  // Si el token falla en ruta opcional, simplemente procedemos como anónimo
  try { req.user = await personaDelToken(req); } catch (e) { req.user = null; }
  next();
};

module.exports = { requireAuth, optionalAuth, personaDelToken };

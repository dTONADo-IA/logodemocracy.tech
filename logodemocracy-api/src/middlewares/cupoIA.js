// Cupo diario de IA por persona en Sophia, Logos y el tutor.
//
// El presupuesto diario (modules/aiUsageGuard.js) protege el gasto total; este cupo evita que
// una sola persona lo agote para todas las demás.
//   - con cuenta: se cuenta por usuario,
//   - sin cuenta: por conexión (IP). Un curso o una biblioteca comparten la misma, por eso el
//     aviso invita a iniciar sesión, que da un cupo propio.
// Se renueva a medianoche UTC, igual que el presupuesto. Solo cuentan las peticiones válidas.
// Si la base de datos falla, deja pasar: el presupuesto total sigue bloqueando el gasto.
'use strict';
const { optionalAuth } = require('./auth');
const { connectMongoServerless } = require('../config/mongooseServerless');
const { limitar, clientIp, num } = require('./rateLimit');
const clavePropia = require('../../../modules/clavePropia');

const UN_DIA = 24 * 60 * 60;
const CUPOS = {
  sophia: { cuenta: ['SOPHIA_IA_DIA_CUENTA', 30], invitado: ['SOPHIA_IA_DIA_INVITADO', 20] },
  logos: { cuenta: ['LOGOS_IA_DIA_CUENTA', 20], invitado: ['LOGOS_IA_DIA_INVITADO', 15] },
  tutor: { cuenta: ['TUTOR_IA_DIA_CUENTA', 120], invitado: ['TUTOR_IA_DIA_INVITADO', 60] },
  // Crear un curso exige cuenta: un plan y cinco documentos, más los reintentos.
  curso: { cuenta: ['CURSOS_IA_DIA_CUENTA', 5] },
  curso_doc: { cuenta: ['CURSOS_DOC_IA_DIA_CUENTA', 40] }
};
const MENSAJE_CUENTA = 'Llegaste a tu uso diario de IA en este módulo. Vuelve mañana.';
const MENSAJE_CLAVE = 'Llegaste a tu uso diario de IA en este módulo. Vuelve mañana o agrega tu propia clave de Groq en «Mi cuenta».';
const MENSAJE_INVITADO = 'Se alcanzó el uso diario sin cuenta desde esta conexión. Inicia sesión para seguir.';

const maximo = ([variable, porDefecto]) => num(process.env[variable], porDefecto);

// Con el cupo agotado, quien guardó su propia clave de Groq sigue con ella.
async function seguirConClavePropia(req, next) {
  if (!req.user || !clavePropia.disponible()) return false;
  let clave = null;
  try { clave = await require('../services/userGroqKey').getForUser(req.user._id || req.user.id); }
  catch (e) { console.error('[CUPO-IA] No se pudo leer la clave personal:', e.message); }
  if (!clave) return false;
  clavePropia.con(clave, next);
  return true;
}

/** Middlewares para una ruta. valida(req): si es false, la petición no gasta IA y no cuenta. */
function cupoIA(modulo, valida) {
  const c = CUPOS[modulo];
  const contar = limitar([
    { nombre: modulo + '_ia_cuenta', ventanaSeg: UN_DIA, max: maximo(c.cuenta),
      clave: req => (valida(req) && req.user ? String(req.user._id || req.user.id) : null) },
    { nombre: modulo + '_ia_invitado', ventanaSeg: UN_DIA, max: maximo(c.invitado || c.cuenta),
      clave: req => (valida(req) && !req.user ? clientIp(req) : null) }
  ], req => (!req.user ? MENSAJE_INVITADO : clavePropia.disponible() ? MENSAJE_CLAVE : MENSAJE_CUENTA),
  req => ({ ok: false, code: 'AI_PERSON_LIMIT_REACHED', conCuenta: !!req.user }), seguirConClavePropia);

  return async function cupo(req, res, next) {
    try { await connectMongoServerless(); }
    catch (e) { console.error('[CUPO-IA] Sin base de datos, se deja pasar:', e.message); return next(); }
    return optionalAuth(req, res, () => contar(req, res, next));
  };
}

const texto = v => typeof v === 'string' && v.trim().length > 0;

module.exports = { cupoIA, seguirConClavePropia, texto, CUPOS, MENSAJE_CUENTA, MENSAJE_CLAVE, MENSAJE_INVITADO };

// Cupo diario de IA por persona en Sophia, Logos y el tutor.
//
// El presupuesto diario (modules/aiUsageGuard.js) protege el gasto total; este cupo evita que
// una sola persona lo agote para todas las demás.
//   - con cuenta: se cuenta por usuario,
//   - sin cuenta: por conexión (IP). Un curso o una biblioteca comparten la misma, por eso el
//     aviso invita a iniciar sesión, que da un cupo propio.
// Se renueva a medianoche UTC, igual que el presupuesto. Solo cuentan las peticiones válidas.
// Quien guardó su clave de Groq usa siempre sus créditos: no descuenta del cupo, salvo que su cuenta no pueda y
// la solicitud siga con el crédito común (modules/clavePropia.js).
// Si la base de datos falla, deja pasar: el presupuesto total sigue bloqueando el gasto.
'use strict';
const { optionalAuth } = require('./auth');
const { connectMongoServerless } = require('../config/mongooseServerless');
const { limitar, consumir, clientIp, num } = require('./rateLimit');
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
const MENSAJE_CLAVE = 'Llegaste a tu uso diario de IA en este módulo. Vuelve mañana o sigue con tu propia clave gratuita de Groq.';
const MENSAJE_INVITADO = 'Se alcanzó el uso diario sin cuenta desde esta conexión. Inicia sesión para seguir.';

const maximo = ([variable, porDefecto]) => num(process.env[variable], porDefecto);

// La clave guardada de quien pide, o null.
async function claveDe(req) {
  if (!req.user || !clavePropia.disponible()) return null;
  try { return await require('../services/userGroqKey').getForUser(req.user._id || req.user.id) || null; }
  catch (e) { console.error('[CUPO-IA] No se pudo leer la clave personal:', e.message); return null; }
}
// Sigue con la clave de la persona, si la tiene. contar(): ver clavePropia.usar.
async function seguirConClavePropia(req, next, contar) {
  const clave = await claveDe(req);
  if (!clave) return false;
  clavePropia.usar(clave, contar || null, next, String(req.user._id || req.user.id));
  return true;
}
/** Para las rutas con su propio contador: con clave guardada la usa; sin ella, sigue el contador. */
const conClaveO = (contador, contar) => async (req, res, next) => {
  if (await seguirConClavePropia(req, next, contar && (() => contar(req)))) return;
  return contador ? contador(req, res, next) : next();
};

/** Middlewares para una ruta. valida(req): si es false, la petición no gasta IA y no cuenta. */
function cupoIA(modulo, valida) {
  const c = CUPOS[modulo];
  const contar = limitar([
    { nombre: modulo + '_ia_cuenta', ventanaSeg: UN_DIA, max: maximo(c.cuenta),
      clave: req => (valida(req) && req.user ? String(req.user._id || req.user.id) : null) },
    { nombre: modulo + '_ia_invitado', ventanaSeg: UN_DIA, max: maximo(c.invitado || c.cuenta),
      clave: req => (valida(req) && !req.user ? clientIp(req) : null) }
  ], req => (!req.user ? MENSAJE_INVITADO : clavePropia.disponible() ? MENSAJE_CLAVE : MENSAJE_CUENTA),
  req => ({ ok: false, code: 'AI_PERSON_LIMIT_REACHED', conCuenta: !!req.user }));
  const contarPersona = async req => (await consumir({ nombre: modulo + '_ia_cuenta', clave: String(req.user._id || req.user.id), max: maximo(c.cuenta), ventanaSeg: UN_DIA })).permitido;

  return async function cupo(req, res, next) {
    try { await connectMongoServerless(); }
    catch (e) { console.error('[CUPO-IA] Sin base de datos, se deja pasar:', e.message); return next(); }
    return optionalAuth(req, res, async () => {
      if (valida(req) && await seguirConClavePropia(req, next, () => contarPersona(req))) return;
      return contar(req, res, next);
    });
  };
}

const texto = v => typeof v === 'string' && v.trim().length > 0;

module.exports = { cupoIA, seguirConClavePropia, conClaveO, texto, CUPOS, MENSAJE_CUENTA, MENSAJE_CLAVE, MENSAJE_INVITADO };

// Quién puede hacer qué en Ágora. Reglas puras: reciben el contexto ya cargado.
//
// Tres tipos de poder que no se mezclan:
//   1. Operador de la plataforma (rol global admin): mantiene el sistema, crea
//      espacios, verifica organizaciones y nombra a la primera coordinación.
//      NO gobierna los debates ni cambia etapas.
//   2. Gobierno comunitario (membresía con rol moderador o coordinador).
//   3. Actor institucional (credencial de una organización verificada): publica,
//      responde y se compromete en nombre de su organización. NUNCA modera.
//
// ctx = { user, membresia, credenciales:[{ organizacionId, permisos, revocada, vigenteHasta, organizacion:{verificada, espacios} }], ahora }
'use strict';

const idStr = x => (x == null ? '' : String(x));
const ahoraDe = ctx => (ctx && ctx.ahora) || new Date();

function esOperador(user) { return !!user && user.role === 'admin'; }
function esMenor(user) { return !!user && user.age_range === 'menos_18'; }

function membresiaActiva(ctx) {
  const m = ctx && ctx.membresia;
  if (!m || m.estado === 'retirada') return false;
  if (m.estado === 'suspendida') {
    const hasta = m.suspension && m.suspension.hasta;
    if (!hasta || new Date(hasta) > ahoraDe(ctx)) return false;
  }
  return true;
}

// Participar (escribir, proponer, apoyar): miembro activo y mayor de edad.
function puedeParticipar(ctx) {
  if (!ctx || !ctx.user) return { ok: false, codigo: 401, error: 'Inicia sesión para participar.' };
  if (esMenor(ctx.user)) return { ok: false, codigo: 403, error: 'Durante el piloto, Ágora permite leer a menores de 18 años, pero no escribir ni votar.' };
  if (!ctx.membresia) return { ok: false, codigo: 403, error: 'Únete a este espacio para participar.' };
  if (!membresiaActiva(ctx)) return { ok: false, codigo: 403, error: 'Tu participación en este espacio está suspendida o retirada.' };
  return { ok: true };
}

const rol = ctx => (membresiaActiva(ctx) && ctx.membresia.rol) || null;
function puedeModerar(ctx) { return ['moderador', 'coordinador'].includes(rol(ctx)); }
function puedeCoordinar(ctx) { return rol(ctx) === 'coordinador'; }

// Nombrar roles comunitarios: la coordinación del espacio o, para arrancar, el operador.
function puedeAsignarRoles(ctx) { return puedeCoordinar(ctx) || esOperador(ctx && ctx.user); }

function credencialVigente(c, ctx) {
  if (!c || c.revocada) return false;
  if (c.vigenteHasta && new Date(c.vigenteHasta) <= ahoraDe(ctx)) return false;
  return true;
}

/**
 * ¿Puede esta persona actuar en nombre de la organización en este espacio?
 * Exige organización verificada, habilitada en el espacio, credencial vigente y el permiso pedido.
 */
function puedeActuarComo(ctx, organizacionId, permiso, espacioId) {
  if (!ctx || !ctx.user) return false;
  const c = (ctx.credenciales || []).find(x => idStr(x.organizacionId) === idStr(organizacionId));
  if (!credencialVigente(c, ctx)) return false;
  if (!(c.permisos || []).includes(permiso)) return false;
  const org = c.organizacion;
  if (!org || !org.verificada) return false;
  if (espacioId && !(org.espacios || []).map(idStr).includes(idStr(espacioId))) return false;
  return true;
}

function esAutor(ctx, obj) {
  return !!(ctx && ctx.user && obj && obj.autor && idStr(obj.autor.userId) === idStr(ctx.user._id));
}

function puedeEditarPropuesta(ctx, propuesta) {
  if (!puedeParticipar(ctx).ok) return false;
  const uid = idStr(ctx.user._id);
  return esAutor(ctx, propuesta) || (propuesta.coautores || []).some(c => idStr(c.userId) === uid);
}

// Votar: participar + (si la votación lo exige) ser miembro desde antes de que abriera.
function puedeVotar(ctx, votacion) {
  const p = puedeParticipar(ctx);
  if (!p.ok) return p;
  if (votacion.requiereMembresiaPrevia && ctx.membresia.createdAt && new Date(ctx.membresia.createdAt) > new Date(votacion.abre)) {
    return { ok: false, codigo: 403, error: 'Esta votación es para quienes ya eran parte del espacio cuando abrió.' };
  }
  return { ok: true };
}

// Datos cognitivos individuales: ninguna regla de Ágora da acceso. Se deja explícito
// para que una prueba automática lo vigile.
function puedeVerDatosCognitivos() { return false; }

module.exports = {
  esOperador, esMenor, membresiaActiva, puedeParticipar, puedeModerar, puedeCoordinar,
  puedeAsignarRoles, puedeActuarComo, esAutor, puedeEditarPropuesta, puedeVotar,
  puedeVerDatosCognitivos, credencialVigente
};

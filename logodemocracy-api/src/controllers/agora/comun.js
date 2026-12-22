// Utilidades compartidas por los controladores de Ágora.
'use strict';
const { Persona } = require('../../models/comunidad/conversa');

function fallo(mensaje, status, codigo) { return Object.assign(new Error(mensaje), { status: status || 400, codigo }); }

// Envuelve un controlador: los errores esperados se responden con su mensaje;
// los inesperados se registran y se responden sin detalles internos.
function h(fn) {
  return async (req, res) => {
    try {
      await fn(req, res);
    } catch (e) {
      if (e && e.status && e.status < 500) return res.status(e.status).json({ error: e.message, codigo: e.codigo });
      if (e && e.code === 11000) return res.status(409).json({ error: 'Eso ya estaba registrado.' });
      console.error('[Ágora]', req.method, req.originalUrl, e && e.message);
      res.status(e && e.status ? e.status : 500).json({ error: e && e.status ? e.message : 'Ocurrió un error en Ágora. Intenta de nuevo.', codigo: e && e.codigo });
    }
  };
}

const idDe = req => String(req.user._id);

function listaEnv(nombre) {
  return String(process.env[nombre] || '').split(/[,\s]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
}
// Equipo de moderación: administradores y correos en AGORA_MODERADORES.
function esModerador(user) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return listaEnv('AGORA_MODERADORES').includes(String(user.email || '').toLowerCase());
}
// Personas autorizadas a usar el modo de prueba (sin verificación real).
function esProbador(user) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return listaEnv('AGORA_PRUEBA_EMAILS').includes(String(user.email || '').toLowerCase());
}

async function personaDe(req) {
  const uid = idDe(req);
  let p = await Persona.findOne({ userId: uid }).lean();
  if (!p) { await Persona.updateOne({ userId: uid }, { $setOnInsert: { userId: uid } }, { upsert: true }); p = await Persona.findOne({ userId: uid }).lean(); }
  return p;
}

// La persona puede conversar si está verificada, vigente, no suspendida y tiene perfil de valores.
function habilitada(p, ahora = new Date()) {
  if (!p) return { ok: false, paso: 'verificar' };
  if (p.suspendida) return { ok: false, paso: 'suspendida', error: 'Tu participación en Ágora está en pausa mientras el equipo revisa un reporte.' };
  const v = p.verif || {};
  if (v.estado !== 'aprobada' || !v.grupo) return { ok: false, paso: 'verificar', error: 'Primero verifica tu edad.' };
  if (v.vence && new Date(v.vence) < ahora) return { ok: false, paso: 'verificar', error: 'Tu verificación venció. Renuévala para seguir conversando.' };
  if (!p.perfil) return { ok: false, paso: 'valores', error: 'Primero completa tu perfil de valores.' };
  return { ok: true };
}
// Vuelve a comprobar a la persona durante la conversación: pudo quedar suspendida o perder
// su acceso después de entrar, y nadie sigue conversando en un grupo que ya no es el suyo.
async function exigirEnGrupo(req, grupo) {
  const p = await personaDe(req);
  const e = habilitada(p);
  if (!e.ok) throw fallo(e.error || 'Aún no puedes conversar.', 403, e.paso);
  if (p.verif.grupo !== grupo) throw fallo('Esta conversación es de otro espacio.', 403);
  return p;
}
async function exigirHabilitada(req) {
  const p = await personaDe(req);
  const h = habilitada(p);
  if (!h.ok) throw fallo(h.error || 'Aún no puedes conversar.', 403, h.paso);
  return p;
}

module.exports = { h, fallo, idDe, esModerador, esProbador, personaDe, habilitada, exigirHabilitada, exigirEnGrupo, listaEnv };

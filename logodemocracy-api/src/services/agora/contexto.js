// Carga el contexto de permisos de una persona en un espacio (membresía y credenciales).
// Ningún dato cognitivo entra aquí: Ágora no importa modelos de los módulos cognitivos.
'use strict';
const { Espacio, Membresia, Organizacion, Credencial } = require('../../models/comunidad/estructura');
const v = require('./validacion');

const nombreDe = u => (u && (u.display_name || u.name)) || 'Participante';

async function cargarEspacio(espacioId) {
  const e = await Espacio.findById(v.id(espacioId, 'El espacio')).lean();
  if (!e) throw v.error('Ese espacio no existe.', 404);
  return e;
}

async function cargarContexto(req, espacioId) {
  const espacio = await cargarEspacio(espacioId);
  const ctx = { user: req.user || null, espacio, membresia: null, credenciales: [], ahora: new Date() };
  if (!req.user) return ctx;
  const [membresia, creds] = await Promise.all([
    Membresia.findOne({ espacioId: espacio._id, userId: req.user._id }).lean(),
    Credencial.find({ userId: req.user._id, revocada: false }).lean()
  ]);
  ctx.membresia = membresia;
  if (creds.length) {
    const orgs = await Organizacion.find({ _id: { $in: creds.map(c => c.organizacionId) } }).lean();
    const porId = new Map(orgs.map(o => [String(o._id), o]));
    ctx.credenciales = creds.map(c => Object.assign({}, c, { organizacion: porId.get(String(c.organizacionId)) || null }));
  }
  return ctx;
}

// Firma de una acción. Si actúa como organización, queda también la persona real.
function autorDe(user, organizacion) {
  const a = { userId: user._id, nombre: nombreDe(user) };
  if (organizacion) a.organizacion = { id: organizacion._id, nombre: organizacion.nombre, tipo: organizacion.tipo };
  return a;
}

// Lo que se muestra de un autor: nunca correo ni identificador interno.
function autorPublico(a, user) {
  if (!a) return null;
  return {
    nombre: a.nombre || 'Participante',
    organizacion: a.organizacion && a.organizacion.id ? { id: String(a.organizacion.id), nombre: a.organizacion.nombre, tipo: a.organizacion.tipo } : null,
    esMio: !!(user && a.userId && String(a.userId) === String(user._id))
  };
}

module.exports = { cargarEspacio, cargarContexto, autorDe, autorPublico, nombreDe };

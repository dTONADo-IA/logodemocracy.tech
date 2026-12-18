// Espacios, membresías, roles comunitarios, organizaciones y credenciales.
'use strict';
const User = require('../../models/User');
const { Espacio, Membresia, Organizacion, Credencial } = require('../../models/comunidad/estructura');
const { Registro } = require('../../models/comunidad/registro');
const P = require('../../services/agora/permisos');
const v = require('../../services/agora/validacion');
const { cargarContexto, cargarEspacio, nombreDe } = require('../../services/agora/contexto');
const { registrar, verificarCadena } = require('../../services/agora/auditoria');
const { h, exigir, resumenPermisos } = require('./comun');

const TIPOS_ORG = ['municipalidad', 'comunitaria', 'fundacion', 'empresa', 'publica', 'otra'];
const PERMISOS_CRED = ['publicar', 'responder', 'comprometer'];

function vistaEspacio(e) {
  return { id: String(e._id), nombre: e.nombre, slug: e.slug, territorio: e.territorio, descripcion: e.descripcion, reglas: e.reglas, estado: e.estado };
}

async function usuarioPorCorreo(email) {
  const correo = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) throw v.error('Escribe un correo válido.');
  const u = await User.findOne({ email: correo }).select('_id name display_name email age_range').lean();
  if (!u) throw v.error('No hay una cuenta de LogoDemocracy con ese correo.', 404);
  return u;
}

exports.listar = h(async (req, res) => {
  const espacios = await Espacio.find({ estado: 'activo' }).sort({ nombre: 1 }).lean();
  let mias = new Map();
  if (req.user) {
    const ms = await Membresia.find({ userId: req.user._id, estado: { $ne: 'retirada' } }).lean();
    mias = new Map(ms.map(m => [String(m.espacioId), m.rol]));
  }
  res.json({ operador: P.esOperador(req.user), espacios: espacios.map(e => Object.assign(vistaEspacio(e), { miRol: mias.get(String(e._id)) || null })) });
});

exports.ver = h(async (req, res) => {
  const ctx = await cargarContexto(req, req.params.id);
  const coordinacion = await Membresia.find({ espacioId: ctx.espacio._id, rol: { $in: ['moderador', 'coordinador'] }, estado: 'activa' })
    .select('nombre rol origenRol').lean();
  const orgs = await Organizacion.find({ espacios: ctx.espacio._id, verificada: true }).select('nombre tipo').lean();
  res.json({
    espacio: vistaEspacio(ctx.espacio),
    permisos: resumenPermisos(ctx),
    // Transparencia: quién tiene poder en este espacio y por qué.
    coordinacion: coordinacion.map(m => ({ nombre: m.nombre, rol: m.rol, origen: m.origenRol })),
    organizaciones: orgs.map(o => ({ id: String(o._id), nombre: o.nombre, tipo: o.tipo }))
  });
});

exports.crear = h(async (req, res) => {
  exigir(P.esOperador(req.user), 'Solo el equipo que opera la plataforma puede crear espacios.');
  const datos = {
    nombre: v.texto(req.body.nombre, { campo: 'El nombre', min: 3, max: 120 }),
    slug: v.slug(req.body.slug || req.body.nombre),
    territorio: v.texto(req.body.territorio, { campo: 'El territorio', max: 160, requerido: false }),
    descripcion: v.texto(req.body.descripcion, { campo: 'La descripción', max: 1200, requerido: false }),
    reglas: v.texto(req.body.reglas, { campo: 'Las reglas', max: 6000, requerido: false }),
    creadoPor: req.user._id
  };
  const e = await Espacio.create(datos);
  await registrar({ tipo: 'espacio_creado', espacioId: e._id, actor: req.user._id, objeto: e._id, datos: { nombre: e.nombre } });
  res.status(201).json({ espacio: vistaEspacio(e) });
});

exports.editar = h(async (req, res) => {
  const ctx = await cargarContexto(req, req.params.id);
  exigir(P.puedeCoordinar(ctx) || P.esOperador(req.user), 'Solo la coordinación del espacio puede editar sus reglas.');
  const cambios = {};
  if (req.body.descripcion !== undefined) cambios.descripcion = v.texto(req.body.descripcion, { campo: 'La descripción', max: 1200, requerido: false });
  if (req.body.reglas !== undefined) cambios.reglas = v.texto(req.body.reglas, { campo: 'Las reglas', max: 6000, requerido: false });
  if (req.body.territorio !== undefined) cambios.territorio = v.texto(req.body.territorio, { campo: 'El territorio', max: 160, requerido: false });
  const e = await Espacio.findByIdAndUpdate(ctx.espacio._id, { $set: cambios }, { new: true }).lean();
  await registrar({ tipo: 'espacio_editado', espacioId: e._id, actor: req.user._id, objeto: e._id, datos: { campos: Object.keys(cambios) } });
  res.json({ espacio: vistaEspacio(e) });
});

exports.unirse = h(async (req, res) => {
  const espacio = await cargarEspacio(req.params.id);
  if (espacio.estado !== 'activo') throw v.error('Este espacio está archivado.', 409);
  if (req.body.aceptoReglas !== true) throw v.error('Para unirte debes leer y aceptar las reglas de convivencia del espacio.');
  const previa = await Membresia.findOne({ espacioId: espacio._id, userId: req.user._id });
  if (previa) {
    if (previa.estado === 'suspendida') throw v.error('Tu participación en este espacio está suspendida.', 403);
    if (previa.estado === 'activa') return res.json({ ok: true, rol: previa.rol });
    previa.estado = 'activa'; previa.rol = 'miembro'; previa.origenRol = 'volvió al espacio'; previa.nombre = nombreDe(req.user);
    await previa.save();
  } else {
    await Membresia.create({ espacioId: espacio._id, userId: req.user._id, nombre: nombreDe(req.user) });
  }
  res.json({ ok: true, rol: 'miembro' });
});

exports.salir = h(async (req, res) => {
  const espacio = await cargarEspacio(req.params.id);
  await Membresia.updateOne({ espacioId: espacio._id, userId: req.user._id, estado: 'activa' }, { $set: { estado: 'retirada', rol: 'miembro' } });
  res.json({ ok: true });
});

// Nombrar o quitar moderación/coordinación. Siempre con motivo público.
exports.asignarRol = h(async (req, res) => {
  const ctx = await cargarContexto(req, req.params.id);
  exigir(P.puedeAsignarRoles(ctx), 'Solo la coordinación del espacio puede nombrar roles.');
  const rol = v.opcion(req.body.rol, ['miembro', 'moderador', 'coordinador'], 'El rol');
  const motivo = v.texto(req.body.motivo, { campo: 'El motivo (por ejemplo, «elegida en asamblea del 3 de marzo»)', min: 5, max: 200 });
  const u = await usuarioPorCorreo(req.body.email);
  if (P.esMenor(u) && rol !== 'miembro') throw v.error('Durante el piloto, los roles de moderación y coordinación son para mayores de 18 años.');
  const m = await Membresia.findOneAndUpdate(
    { espacioId: ctx.espacio._id, userId: u._id },
    { $set: { rol, origenRol: motivo, estado: 'activa', nombre: nombreDe(u) } },
    { upsert: true, new: true }
  );
  await registrar({ tipo: 'rol_asignado', espacioId: ctx.espacio._id, actor: req.user._id, objeto: m._id, datos: { rol, motivo, persona: nombreDe(u) } });
  res.json({ ok: true, nombre: nombreDe(u), rol });
});

// Suspensión temporal, proporcional y con motivo. La moderación no borra cuentas.
exports.suspender = h(async (req, res) => {
  const ctx = await cargarContexto(req, req.params.id);
  exigir(P.puedeModerar(ctx), 'Solo la moderación del espacio puede suspender participación.');
  const u = await usuarioPorCorreo(req.body.email);
  if (String(u._id) === String(req.user._id)) throw v.error('No puedes suspenderte a ti mismo.');
  const dias = Math.min(30, Math.max(1, parseInt(req.body.dias, 10) || 1));
  const motivo = v.texto(req.body.motivo, { campo: 'El motivo', min: 10, max: 600 });
  const objetivo = await Membresia.findOne({ espacioId: ctx.espacio._id, userId: u._id });
  if (!objetivo) throw v.error('Esa persona no es parte del espacio.', 404);
  if (objetivo.rol !== 'miembro' && !P.puedeCoordinar(ctx)) throw v.error('Suspender a alguien de la moderación le corresponde a la coordinación.', 403);
  objetivo.estado = 'suspendida';
  objetivo.suspension = { motivo, hasta: new Date(Date.now() + dias * 86400000), por: req.user._id };
  await objetivo.save();
  await registrar({ tipo: 'suspension', espacioId: ctx.espacio._id, actor: req.user._id, objeto: objetivo._id, datos: { dias, motivo } });
  res.json({ ok: true, hasta: objetivo.suspension.hasta });
});

/* ---------- organizaciones y credenciales (operación de la plataforma) ---------- */

exports.listarOrganizaciones = h(async (req, res) => {
  const filtro = P.esOperador(req.user) ? {} : { verificada: true };
  const orgs = await Organizacion.find(filtro).sort({ nombre: 1 }).lean();
  res.json({ organizaciones: orgs.map(o => ({ id: String(o._id), nombre: o.nombre, tipo: o.tipo, verificada: o.verificada, espacios: (o.espacios || []).map(String) })) });
});

exports.crearOrganizacion = h(async (req, res) => {
  exigir(P.esOperador(req.user), 'Solo el equipo que opera la plataforma verifica organizaciones.');
  const espacios = (Array.isArray(req.body.espacios) ? req.body.espacios : []).map(x => v.id(x, 'Un espacio'));
  const existentes = await Espacio.countDocuments({ _id: { $in: espacios } });
  if (existentes !== espacios.length) throw v.error('Uno de los espacios no existe.');
  const o = await Organizacion.create({
    nombre: v.texto(req.body.nombre, { campo: 'El nombre', min: 3, max: 160 }),
    tipo: v.opcion(req.body.tipo, TIPOS_ORG, 'El tipo de organización'),
    espacios, verificada: true,
    verificacion: { por: req.user._id, fecha: new Date(), nota: v.texto(req.body.nota, { campo: 'La nota de verificación', max: 600, requerido: false }) }
  });
  await registrar({ tipo: 'organizacion_verificada', actor: req.user._id, objeto: o._id, datos: { nombre: o.nombre, tipo: o.tipo, espacios } });
  res.status(201).json({ organizacion: { id: String(o._id), nombre: o.nombre, tipo: o.tipo } });
});

exports.listarCredenciales = h(async (req, res) => {
  exigir(P.esOperador(req.user), 'Solo el equipo que opera la plataforma ve las credenciales.');
  const cs = await Credencial.find({ organizacionId: v.id(req.params.id, 'La organización') }).lean();
  const users = await User.find({ _id: { $in: cs.map(c => c.userId) } }).select('name display_name email').lean();
  const porId = new Map(users.map(u => [String(u._id), u]));
  res.json({ credenciales: cs.map(c => {
    const u = porId.get(String(c.userId)) || {};
    return { id: String(c._id), nombre: nombreDe(u), email: u.email, cargo: c.cargo, permisos: c.permisos, revocada: c.revocada, vigenteHasta: c.vigenteHasta };
  }) });
});

exports.otorgarCredencial = h(async (req, res) => {
  exigir(P.esOperador(req.user), 'Solo el equipo que opera la plataforma otorga credenciales institucionales.');
  const org = await Organizacion.findById(v.id(req.params.id, 'La organización')).lean();
  if (!org) throw v.error('Esa organización no existe.', 404);
  const u = await usuarioPorCorreo(req.body.email);
  const permisos = [...new Set((Array.isArray(req.body.permisos) ? req.body.permisos : []).map(p => v.opcion(p, PERMISOS_CRED, 'Un permiso')))];
  if (!permisos.length) throw v.error('Elige al menos un permiso.');
  const vigenteHasta = req.body.vigenteHasta ? v.fecha(req.body.vigenteHasta, 'La vigencia') : null;
  const c = await Credencial.findOneAndUpdate(
    { organizacionId: org._id, userId: u._id },
    { $set: { cargo: v.texto(req.body.cargo, { campo: 'El cargo', max: 120, requerido: false }), permisos, otorgadaPor: req.user._id, vigenteHasta, revocada: false } },
    { upsert: true, new: true }
  );
  await registrar({ tipo: 'credencial_otorgada', actor: req.user._id, objeto: c._id, datos: { organizacion: org.nombre, persona: nombreDe(u), permisos } });
  res.json({ ok: true, id: String(c._id) });
});

// Revocar surte efecto en la siguiente petición (los permisos se leen de la base, no del token).
exports.revocarCredencial = h(async (req, res) => {
  exigir(P.esOperador(req.user), 'Solo el equipo que opera la plataforma revoca credenciales.');
  const c = await Credencial.findByIdAndUpdate(v.id(req.params.id, 'La credencial'), {
    $set: { revocada: true, revocacion: { por: req.user._id, fecha: new Date(), motivo: v.texto(req.body.motivo, { campo: 'El motivo', min: 3, max: 400 }) } }
  }, { new: true });
  if (!c) throw v.error('Esa credencial no existe.', 404);
  await registrar({ tipo: 'credencial_revocada', actor: req.user._id, objeto: c._id, datos: { motivo: c.revocacion.motivo } });
  res.json({ ok: true });
});

/* ---------- auditoría pública ---------- */

// Cualquiera puede revisar la cadena de un espacio y comprobar que no fue alterada.
exports.auditoria = h(async (req, res) => {
  const espacio = await cargarEspacio(req.params.id);
  const entradas = await Registro.find({ espacioId: String(espacio._id) }).sort({ seq: -1 }).limit(200).lean();
  res.json({ entradas: entradas.map(e => ({ seq: e.seq, tipo: e.tipo, fecha: e.fecha, datos: e.datos, hash: e.hash })) });
});

exports.verificarCadena = h(async (req, res) => {
  const desde = Math.max(1, parseInt(req.query.desde, 10) || 1);
  const lista = await Registro.find({ seq: { $gte: desde } }).sort({ seq: 1 }).limit(5000).lean();
  const ancla = desde > 1 ? await Registro.findOne({ seq: desde - 1 }).lean() : null;
  const r = verificarCadena(lista, ancla);
  res.json(Object.assign({ revisadas: lista.length, ultima: lista.length ? lista[lista.length - 1].hash : null }, r));
});

// Propuestas: elaboración colectiva con historial completo de versiones.
'use strict';
const User = require('../../models/User');
const { Asunto, Propuesta, VersionPropuesta, ApoyoPropuesta } = require('../../models/comunidad/agora');
const { Membresia } = require('../../models/comunidad/estructura');
const P = require('../../services/agora/permisos');
const E = require('../../services/agora/estados');
const v = require('../../services/agora/validacion');
const { cargarContexto, autorDe, autorPublico, nombreDe } = require('../../services/agora/contexto');
const { registrar } = require('../../services/agora/auditoria');
const { h, exigir, actuarComo, vistaPropuesta } = require('./comun');

async function cargarAsunto(req, id) {
  const asunto = await Asunto.findById(v.id(id, 'El asunto')).lean();
  if (!asunto) throw v.error('Ese asunto no existe.', 404);
  return { asunto, ctx: await cargarContexto(req, asunto.espacioId) };
}

async function cargarPropuesta(req, id) {
  const propuesta = await Propuesta.findById(v.id(id, 'La propuesta'));
  if (!propuesta) throw v.error('Esa propuesta no existe.', 404);
  const { asunto, ctx } = await cargarAsunto(req, propuesta.asuntoId);
  return { propuesta, asunto, ctx };
}

exports.listar = h(async (req, res) => {
  const { asunto, ctx } = await cargarAsunto(req, req.params.asuntoId);
  const puedeVer = P.puedeModerar(ctx);
  const filtro = { asuntoId: asunto._id };
  // Los borradores solo los ven sus autores.
  const lista = await Propuesta.find(filtro).sort({ apoyos: -1, createdAt: 1 }).lean();
  const uid = req.user ? String(req.user._id) : '';
  const visibles = lista.filter(p => p.estado !== 'borrador' || String(p.autor.userId) === uid || (p.coautores || []).some(c => String(c.userId) === uid));
  const apoyadas = req.user ? new Set((await ApoyoPropuesta.find({ userId: req.user._id, propuestaId: { $in: visibles.map(p => p._id) } }).select('propuestaId').lean()).map(a => String(a.propuestaId))) : new Set();
  res.json({ propuestas: visibles.map(p => Object.assign(vistaPropuesta(p, req.user, puedeVer), { apoyada: apoyadas.has(String(p._id)) })) });
});

exports.crear = h(async (req, res) => {
  const { asunto, ctx } = await cargarAsunto(req, req.params.asuntoId);
  if (!E.permiteEnEtapa(asunto.etapa, 'proponer')) throw v.error('Las propuestas se reciben durante el debate y la etapa de propuestas.', 409);
  const org = actuarComo(ctx, req.body.comoOrganizacion, 'publicar');
  const titulo = v.texto(req.body.titulo, { campo: 'El título', min: 8, max: 160 });
  const texto = v.texto(req.body.texto, { campo: 'El texto de la propuesta', min: 40, max: 8000 });
  const estado = req.body.estado === 'borrador' ? 'borrador' : 'abierta';
  const autor = autorDe(req.user, org);
  const p = await Propuesta.create({ asuntoId: asunto._id, espacioId: asunto.espacioId, titulo, texto, estado, autor, coautores: [{ userId: req.user._id, nombre: nombreDe(req.user) }] });
  await VersionPropuesta.create({ propuestaId: p._id, numero: 1, titulo, texto, resumenCambio: 'Versión inicial', autor });
  await Asunto.updateOne({ _id: asunto._id }, { $inc: { 'contadores.propuestas': 1 }, $set: { actividadAt: new Date() } });
  await registrar({ tipo: 'propuesta_creada', espacioId: asunto.espacioId, actor: req.user._id, objeto: p._id, datos: { asunto: String(asunto._id), titulo, organizacion: org ? org.nombre : null } });
  res.status(201).json({ propuesta: vistaPropuesta(p.toObject(), req.user, false) });
});

exports.ver = h(async (req, res) => {
  const { propuesta, asunto, ctx } = await cargarPropuesta(req, req.params.propuestaId);
  const uid = req.user ? String(req.user._id) : '';
  const soyAutor = !!uid && (String(propuesta.autor.userId) === uid || propuesta.coautores.some(c => String(c.userId) === uid));
  if (propuesta.estado === 'borrador' && !soyAutor) throw v.error('Esa propuesta no existe.', 404);
  const [versiones, apoyada] = await Promise.all([
    VersionPropuesta.find({ propuestaId: propuesta._id }).sort({ numero: -1 }).select('numero titulo resumenCambio autor createdAt').lean(),
    req.user ? ApoyoPropuesta.exists({ propuestaId: propuesta._id, userId: req.user._id }) : null
  ]);
  res.json({
    propuesta: Object.assign(vistaPropuesta(propuesta.toObject(), req.user, P.puedeModerar(ctx)), { apoyada: !!apoyada }),
    versiones: versiones.map(x => ({ numero: x.numero, titulo: x.titulo, resumenCambio: x.resumenCambio, autor: autorPublico(x.autor, req.user), fecha: x.createdAt })),
    permisos: {
      editar: P.puedeEditarPropuesta(ctx, propuesta) && E.propuestaEditable(propuesta.estado) && E.permiteEnEtapa(asunto.etapa, 'editarPropuesta'),
      apoyar: P.puedeParticipar(ctx).ok && propuesta.estado !== 'borrador' && propuesta.estado !== 'retirada',
      gestionar: soyAutor, coordinar: P.puedeCoordinar(ctx)
    }
  });
});

exports.verVersion = h(async (req, res) => {
  const { propuesta } = await cargarPropuesta(req, req.params.propuestaId);
  const n = parseInt(req.params.numero, 10);
  const x = await VersionPropuesta.findOne({ propuestaId: propuesta._id, numero: n }).lean();
  if (!x) throw v.error('Esa versión no existe.', 404);
  res.json({ version: { numero: x.numero, titulo: x.titulo, texto: x.texto, resumenCambio: x.resumenCambio, autor: autorPublico(x.autor, req.user), fecha: x.createdAt } });
});

// Editar crea una versión nueva. versionBase evita pisar el trabajo de otra persona.
exports.editar = h(async (req, res) => {
  const { propuesta, asunto, ctx } = await cargarPropuesta(req, req.params.propuestaId);
  exigir(P.puedeEditarPropuesta(ctx, propuesta), 'Solo sus autores pueden editar esta propuesta.');
  if (!E.propuestaEditable(propuesta.estado)) throw v.error('La propuesta está ' + propuesta.estado + ' y su texto no se puede modificar.', 409);
  if (!E.permiteEnEtapa(asunto.etapa, 'editarPropuesta')) throw v.error('En esta etapa del asunto ya no se editan propuestas.', 409);
  const base = parseInt(req.body.versionBase, 10);
  if (base !== propuesta.version) throw v.error('Alguien guardó una versión más nueva mientras editabas. Recarga para ver sus cambios.', 409);
  const titulo = v.texto(req.body.titulo, { campo: 'El título', min: 8, max: 160 });
  const texto = v.texto(req.body.texto, { campo: 'El texto de la propuesta', min: 40, max: 8000 });
  if (titulo === propuesta.titulo && texto === propuesta.texto) throw v.error('No hay cambios que guardar.');
  const resumenCambio = v.texto(req.body.resumenCambio, { campo: 'El resumen del cambio', min: 5, max: 400 });
  const numero = propuesta.version + 1;
  const autor = autorDe(req.user);
  // Primero la versión (índice único propuesta+número): si dos guardan a la vez, una falla.
  try {
    await VersionPropuesta.create({ propuestaId: propuesta._id, numero, titulo, texto, resumenCambio, autor });
  } catch (e) {
    if (e.code === 11000) throw v.error('Alguien guardó una versión al mismo tiempo. Recarga para ver sus cambios.', 409);
    throw e;
  }
  await Propuesta.updateOne({ _id: propuesta._id, version: propuesta.version }, { $set: { titulo, texto, version: numero } });
  await Asunto.updateOne({ _id: asunto._id }, { $set: { actividadAt: new Date() } });
  await registrar({ tipo: 'propuesta_version', espacioId: asunto.espacioId, actor: req.user._id, objeto: propuesta._id, datos: { numero, resumenCambio } });
  res.json({ ok: true, version: numero });
});

exports.agregarCoautor = h(async (req, res) => {
  const { propuesta, ctx } = await cargarPropuesta(req, req.params.propuestaId);
  exigir(P.esAutor(ctx, propuesta), 'Solo quien creó la propuesta puede sumar coautores.');
  if (propuesta.coautores.length >= 20) throw v.error('La propuesta ya tiene 20 coautores.');
  const correo = String(req.body.email || '').trim().toLowerCase();
  const u = await User.findOne({ email: correo }).select('_id name display_name age_range').lean();
  if (!u) throw v.error('No hay una cuenta con ese correo.', 404);
  const m = await Membresia.findOne({ espacioId: propuesta.espacioId, userId: u._id, estado: 'activa' }).lean();
  if (!m) throw v.error('Esa persona todavía no es parte de este espacio.');
  if (P.esMenor(u)) throw v.error('Durante el piloto, la coautoría es para mayores de 18 años.');
  if (propuesta.coautores.some(c => String(c.userId) === String(u._id))) return res.json({ ok: true });
  propuesta.coautores.push({ userId: u._id, nombre: nombreDe(u) });
  await propuesta.save();
  res.json({ ok: true, nombre: nombreDe(u) });
});

exports.cambiarEstado = h(async (req, res) => {
  const { propuesta, asunto, ctx } = await cargarPropuesta(req, req.params.propuestaId);
  const a = v.opcion(req.body.estado, ['abierta', 'congelada', 'presentada', 'retirada'], 'El estado');
  const autorOCo = P.puedeEditarPropuesta(ctx, propuesta);
  // Congelar (fijar el texto para votarlo) y descongelar es de la coordinación;
  // abrir, presentar a una institución o retirar, de sus autores.
  if (a === 'congelada' || (propuesta.estado === 'congelada' && a === 'abierta')) exigir(P.puedeCoordinar(ctx), 'Fijar el texto para votar le corresponde a la coordinación.');
  else exigir(autorOCo, 'Solo sus autores pueden cambiar el estado de la propuesta.');
  exigir(E.transicionPropuesta(propuesta.estado, a), null, 409);
  const de = propuesta.estado;
  propuesta.estado = a;
  if (a === 'presentada') propuesta.presentadaA = v.texto(req.body.presentadaA, { campo: 'A quién se presenta', min: 3, max: 200 });
  await propuesta.save();
  await registrar({ tipo: 'propuesta_estado', espacioId: asunto.espacioId, actor: req.user._id, objeto: propuesta._id, datos: { de, a, presentadaA: propuesta.presentadaA || null } });
  res.json({ ok: true, estado: a });
});

// Apoyo: la forma más ligera de participar.
exports.apoyar = h(async (req, res) => {
  const { propuesta, ctx } = await cargarPropuesta(req, req.params.propuestaId);
  exigir(P.puedeParticipar(ctx));
  if (['borrador', 'retirada'].includes(propuesta.estado)) throw v.error('Esta propuesta no está abierta a apoyos.', 409);
  const r = await ApoyoPropuesta.updateOne({ propuestaId: propuesta._id, userId: req.user._id }, { $setOnInsert: { propuestaId: propuesta._id, userId: req.user._id } }, { upsert: true });
  if (r.upsertedCount) await Propuesta.updateOne({ _id: propuesta._id }, { $inc: { apoyos: 1 } });
  const p = await Propuesta.findById(propuesta._id).select('apoyos').lean();
  res.json({ apoyada: true, apoyos: p.apoyos });
});

exports.quitarApoyo = h(async (req, res) => {
  const { propuesta } = await cargarPropuesta(req, req.params.propuestaId);
  const r = await ApoyoPropuesta.deleteOne({ propuestaId: propuesta._id, userId: req.user._id });
  if (r.deletedCount) await Propuesta.updateOne({ _id: propuesta._id }, { $inc: { apoyos: -1 } });
  const p = await Propuesta.findById(propuesta._id).select('apoyos').lean();
  res.json({ apoyada: false, apoyos: p.apoyos });
});

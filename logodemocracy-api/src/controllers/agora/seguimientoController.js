// Seguimiento: compromisos institucionales y su avance, con observaciones de la comunidad.
'use strict';
const { Asunto, Propuesta, Compromiso, ESTADOS_COMPROMISO } = require('../../models/comunidad/agora');
const P = require('../../services/agora/permisos');
const E = require('../../services/agora/estados');
const v = require('../../services/agora/validacion');
const { cargarContexto, autorDe, autorPublico } = require('../../services/agora/contexto');
const { registrar } = require('../../services/agora/auditoria');
const { h, exigir, actuarComo } = require('./comun');

function vistaCompromiso(c, user) {
  return {
    id: String(c._id), asuntoId: String(c.asuntoId), propuestaId: c.propuestaId ? String(c.propuestaId) : null,
    organizacion: { id: String(c.organizacion.id), nombre: c.organizacion.nombre, tipo: c.organizacion.tipo },
    descripcion: c.descripcion, responsable: c.responsable, fechaComprometida: c.fechaComprometida,
    estado: c.estado, autor: autorPublico(c.autor, user), creado: c.createdAt,
    vencido: !!(c.fechaComprometida && new Date(c.fechaComprometida) < new Date() && !['cumplido', 'reformulado'].includes(c.estado)),
    actualizaciones: (c.actualizaciones || []).map(a => ({ texto: a.texto, estado: a.estado || null, evidencias: a.evidencias || [], origen: a.origen, autor: autorPublico(a.autor, user), fecha: a.fecha }))
  };
}

async function cargarAsunto(req, id) {
  const asunto = await Asunto.findById(v.id(id, 'El asunto')).lean();
  if (!asunto) throw v.error('Ese asunto no existe.', 404);
  return { asunto, ctx: await cargarContexto(req, asunto.espacioId) };
}

exports.listar = h(async (req, res) => {
  const { asunto } = await cargarAsunto(req, req.params.asuntoId);
  const lista = await Compromiso.find({ asuntoId: asunto._id }).sort({ createdAt: -1 }).lean();
  res.json({ compromisos: lista.map(c => vistaCompromiso(c, req.user)), estados: ESTADOS_COMPROMISO });
});

// Solo una organización, con credencial «comprometer», registra un compromiso propio.
exports.crear = h(async (req, res) => {
  const { asunto, ctx } = await cargarAsunto(req, req.params.asuntoId);
  if (!req.body.comoOrganizacion) throw v.error('Un compromiso se registra en nombre de una organización.');
  const org = actuarComo(ctx, req.body.comoOrganizacion, 'comprometer');
  if (!E.permiteEnEtapa(asunto.etapa, 'comprometer')) throw v.error('Los compromisos se registran desde la etapa de propuestas en adelante.', 409);
  let propuestaId = null;
  if (req.body.propuestaId) {
    const p = await Propuesta.findById(v.id(req.body.propuestaId, 'La propuesta')).select('asuntoId').lean();
    if (!p || String(p.asuntoId) !== String(asunto._id)) throw v.error('Esa propuesta no es de este asunto.');
    propuestaId = p._id;
  }
  const c = await Compromiso.create({
    asuntoId: asunto._id, espacioId: asunto.espacioId, propuestaId,
    organizacion: { id: org._id, nombre: org.nombre, tipo: org.tipo },
    descripcion: v.texto(req.body.descripcion, { campo: 'El compromiso', min: 15, max: 2000 }),
    responsable: v.texto(req.body.responsable, { campo: 'El responsable', max: 160, requerido: false }),
    fechaComprometida: req.body.fechaComprometida ? v.fecha(req.body.fechaComprometida, 'La fecha comprometida') : null,
    autor: autorDe(req.user, org)
  });
  await Asunto.updateOne({ _id: asunto._id }, { $set: { actividadAt: new Date() } });
  await registrar({ tipo: 'compromiso_registrado', espacioId: asunto.espacioId, actor: req.user._id, objeto: c._id, datos: { organizacion: org.nombre, descripcion: c.descripcion, fecha: c.fechaComprometida } });
  res.status(201).json({ compromiso: vistaCompromiso(c.toObject(), req.user) });
});

// Actualizar avance:
//   - la organización (credencial «comprometer») informa y puede cambiar el estado;
//   - cualquier participante agrega observaciones o evidencias, sin cambiar el estado oficial.
exports.actualizar = h(async (req, res) => {
  const c = await Compromiso.findById(v.id(req.params.compromisoId, 'El compromiso'));
  if (!c) throw v.error('Ese compromiso no existe.', 404);
  const { asunto, ctx } = await cargarAsunto(req, c.asuntoId);
  if (c.actualizaciones.length >= 300) throw v.error('Este compromiso tiene demasiadas actualizaciones.', 409);
  const texto = v.texto(req.body.texto, { campo: 'La actualización', min: 10, max: 2000 });
  const evidencias = v.fuentes(req.body.evidencias);
  let origen, estado = '', org = null;
  if (req.body.comoOrganizacion) {
    if (String(req.body.comoOrganizacion) !== String(c.organizacion.id)) throw v.error('Solo la organización que asumió el compromiso informa su avance oficial.', 403);
    org = actuarComo(ctx, req.body.comoOrganizacion, 'comprometer');
    origen = 'institucional';
    if (req.body.estado) estado = v.opcion(req.body.estado, ESTADOS_COMPROMISO, 'El estado');
    if (estado === 'cumplido' && !evidencias.length) throw v.error('Para marcar un compromiso como cumplido, adjunta al menos una evidencia.');
  } else {
    exigir(P.puedeParticipar(ctx));
    origen = 'comunitaria';
  }
  c.actualizaciones.push({ texto, estado, evidencias, origen, autor: autorDe(req.user, org) });
  if (estado) c.estado = estado;
  await c.save();
  await Asunto.updateOne({ _id: asunto._id }, { $set: { actividadAt: new Date() } });
  if (origen === 'institucional') await registrar({ tipo: 'compromiso_actualizado', espacioId: asunto.espacioId, actor: req.user._id, objeto: c._id, datos: { estado: estado || null, organizacion: c.organizacion.nombre } });
  res.json({ compromiso: vistaCompromiso(c.toObject(), req.user) });
});

// Moderación comunitaria: reportes, decisiones con motivo y apelación.
// Ocultar no es borrar: el contenido queda guardado y la decisión es apelable.
// Las cuentas institucionales no moderan; ese poder es de la comunidad.
'use strict';
const { Asunto, Intervencion, Propuesta, Reporte } = require('../../models/comunidad/agora');
const P = require('../../services/agora/permisos');
const v = require('../../services/agora/validacion');
const { cargarContexto, nombreDe } = require('../../services/agora/contexto');
const { registrar } = require('../../services/agora/auditoria');
const { h, exigir } = require('./comun');

const MODELOS = { asunto: Asunto, intervencion: Intervencion, propuesta: Propuesta };
const MOTIVOS = ['acoso', 'amenaza', 'suplantacion', 'spam', 'datos_personales', 'discriminacion', 'ilegal', 'otro'];

async function cargarObjeto(tipo, id) {
  const M = MODELOS[v.opcion(tipo, Object.keys(MODELOS), 'El tipo de contenido')];
  const obj = await M.findById(v.id(id, 'El contenido'));
  if (!obj) throw v.error('Ese contenido no existe.', 404);
  return { M, obj };
}

function resumen(obj) { return String(obj.titulo || obj.texto || '').slice(0, 280); }

exports.reportar = h(async (req, res) => {
  const { obj } = await cargarObjeto(req.body.objetoTipo, req.body.objetoId);
  const ctx = await cargarContexto(req, obj.espacioId);
  if (!ctx.user) throw v.error('Inicia sesión para reportar.', 401);
  if (obj.autor && String(obj.autor.userId) === String(req.user._id)) throw v.error('No puedes reportar tu propio contenido.');
  try {
    await Reporte.create({
      espacioId: obj.espacioId, objetoTipo: req.body.objetoTipo, objetoId: obj._id,
      motivo: v.opcion(req.body.motivo, MOTIVOS, 'El motivo'),
      detalle: v.texto(req.body.detalle, { campo: 'El detalle', max: 1000, requerido: false }),
      reportante: req.user._id
    });
  } catch (e) {
    if (e.code === 11000) return res.json({ ok: true, yaReportado: true });
    throw e;
  }
  res.status(201).json({ ok: true, mensaje: 'Gracias. La moderación del espacio revisará el reporte según las reglas publicadas.' });
});

exports.pendientes = h(async (req, res) => {
  const ctx = await cargarContexto(req, req.params.id);
  exigir(P.puedeModerar(ctx), 'Solo la moderación del espacio ve los reportes.');
  const reportes = await Reporte.find({ espacioId: ctx.espacio._id, $or: [{ estado: 'pendiente' }, { 'apelacion.fecha': { $ne: null }, 'apelacion.resultado': '' }] })
    .sort({ createdAt: 1 }).limit(100).lean();
  const items = await Promise.all(reportes.map(async r => {
    const M = MODELOS[r.objetoTipo];
    const obj = await M.findById(r.objetoId).select('titulo texto autor visibilidad').lean();
    return {
      id: String(r._id), objetoTipo: r.objetoTipo, objetoId: String(r.objetoId), motivo: r.motivo, detalle: r.detalle,
      estado: r.estado, fecha: r.createdAt, contenido: obj ? resumen(obj) : '(eliminado)',
      autorContenido: obj && obj.autor ? obj.autor.nombre : '', oculto: !!(obj && obj.visibilidad && obj.visibilidad.estado === 'oculta'),
      decision: r.decision && r.decision.accion ? { accion: r.decision.accion, motivo: r.decision.motivo, regla: r.decision.regla, por: r.decision.porNombre } : null,
      apelacion: r.apelacion && r.apelacion.fecha ? { texto: r.apelacion.texto, fecha: r.apelacion.fecha } : null
    };
  }));
  res.json({ reportes: items });
});

exports.decidir = h(async (req, res) => {
  const r = await Reporte.findById(v.id(req.params.reporteId, 'El reporte'));
  if (!r) throw v.error('Ese reporte no existe.', 404);
  const ctx = await cargarContexto(req, r.espacioId);
  exigir(P.puedeModerar(ctx), 'Solo la moderación del espacio decide reportes.');
  if (r.estado === 'resuelto') throw v.error('Ese reporte ya fue resuelto.', 409);
  const { obj } = await cargarObjeto(r.objetoTipo, r.objetoId);
  if (obj.autor && String(obj.autor.userId) === String(req.user._id)) throw v.error('No puedes moderar tu propio contenido: debe decidir otra persona.', 403);
  const accion = v.opcion(req.body.accion, ['ninguna', 'ocultar', 'advertir'], 'La acción');
  const motivo = v.texto(req.body.motivo, { campo: 'El motivo de la decisión', min: 10, max: 600 });
  const regla = v.texto(req.body.regla, { campo: 'La regla aplicada', max: 200, requerido: accion === 'ocultar' });
  r.estado = 'resuelto';
  r.decision = { accion, motivo, regla, por: req.user._id, porNombre: nombreDe(req.user), fecha: new Date() };
  await r.save();
  if (accion === 'ocultar') {
    obj.visibilidad = { estado: 'oculta', motivo, regla, por: req.user._id, fecha: new Date() };
    await obj.save();
  }
  // Los demás reportes pendientes sobre el mismo contenido quedan resueltos con la misma decisión.
  await Reporte.updateMany({ objetoId: r.objetoId, estado: 'pendiente', _id: { $ne: r._id } }, { $set: { estado: 'resuelto', decision: r.decision } });
  await registrar({ tipo: 'moderacion', espacioId: r.espacioId, actor: req.user._id, objeto: r.objetoId, datos: { objetoTipo: r.objetoTipo, accion, motivo, regla } });
  res.json({ ok: true });
});

// Quien escribió el contenido oculto puede apelar una vez.
exports.apelar = h(async (req, res) => {
  const { obj } = await cargarObjeto(req.body.objetoTipo, req.body.objetoId);
  if (!req.user || !obj.autor || String(obj.autor.userId) !== String(req.user._id)) throw v.error('Solo quien escribió el contenido puede apelar.', 403);
  if (!obj.visibilidad || obj.visibilidad.estado !== 'oculta') throw v.error('Ese contenido no está oculto.', 409);
  const r = await Reporte.findOne({ objetoId: obj._id, 'decision.accion': 'ocultar' }).sort({ 'decision.fecha': -1 });
  if (!r) throw v.error('No se encontró la decisión a apelar.', 404);
  if (r.apelacion && r.apelacion.fecha) throw v.error('Ya apelaste esta decisión.', 409);
  r.apelacion = { texto: v.texto(req.body.texto, { campo: 'Tu apelación', min: 20, max: 1000 }), fecha: new Date(), resultado: '' };
  await r.save();
  res.json({ ok: true, mensaje: 'Tu apelación quedó registrada. La revisará una persona distinta de quien tomó la decisión.' });
});

// La apelación la resuelve alguien distinto de quien decidió.
exports.resolverApelacion = h(async (req, res) => {
  const r = await Reporte.findById(v.id(req.params.reporteId, 'El reporte'));
  if (!r || !r.apelacion || !r.apelacion.fecha) throw v.error('No hay una apelación pendiente en ese reporte.', 404);
  if (r.apelacion.resultado) throw v.error('Esa apelación ya fue resuelta.', 409);
  const ctx = await cargarContexto(req, r.espacioId);
  exigir(P.puedeModerar(ctx), 'Solo la moderación del espacio resuelve apelaciones.');
  if (r.decision && String(r.decision.por) === String(req.user._id)) throw v.error('Una apelación la revisa una persona distinta de quien tomó la decisión.', 403);
  const resultado = v.opcion(req.body.resultado, ['mantenida', 'revertida'], 'El resultado');
  const motivo = v.texto(req.body.motivo, { campo: 'El motivo', min: 10, max: 600 });
  Object.assign(r.apelacion, { resultado, motivo, por: req.user._id, porNombre: nombreDe(req.user), resueltaAt: new Date() });
  r.markModified('apelacion');
  await r.save();
  if (resultado === 'revertida') {
    const { obj } = await cargarObjeto(r.objetoTipo, r.objetoId);
    obj.visibilidad = { estado: 'visible' };
    await obj.save();
  }
  await registrar({ tipo: 'apelacion_resuelta', espacioId: r.espacioId, actor: req.user._id, objeto: r.objetoId, datos: { resultado, motivo } });
  res.json({ ok: true });
});

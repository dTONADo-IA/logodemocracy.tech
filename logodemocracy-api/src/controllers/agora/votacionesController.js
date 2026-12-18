// Votaciones: simple y cuadrática, con voto secreto, comprobante y resultado auditable.
'use strict';
const { Asunto, Propuesta } = require('../../models/comunidad/agora');
const { Votacion, Participacion, Papeleta } = require('../../models/comunidad/votacion');
const P = require('../../services/agora/permisos');
const E = require('../../services/agora/estados');
const v = require('../../services/agora/validacion');
const Q = require('../../services/agora/cuadratica');
const { cargarContexto, nombreDe } = require('../../services/agora/contexto');
const { registrar } = require('../../services/agora/auditoria');
const { h, exigir } = require('./comun');

const ALCANCE = 'Esta votación expresa una preferencia de la comunidad. No reemplaza las decisiones ni las competencias legales de la municipalidad, el concejo u otros órganos públicos.';

function vistaVotacion(x, extra) {
  const estado = E.estadoVotacion(x);
  return Object.assign({
    id: String(x._id), espacioId: String(x.espacioId), asuntoId: x.asuntoId ? String(x.asuntoId) : null,
    titulo: x.titulo, pregunta: x.pregunta, metodo: x.metodo,
    opciones: x.opciones.map(o => ({ id: o.id, texto: o.texto, propuestaId: o.propuestaId ? String(o.propuestaId) : null })),
    creditos: x.creditos, maxVotosPorOpcion: x.maxVotosPorOpcion, permiteEnContra: x.permiteEnContra,
    requiereMembresiaPrevia: x.requiereMembresiaPrevia, abre: x.abre, cierra: x.cierra,
    estado, alcance: x.alcance || ALCANCE, reglasTexto: x.reglasTexto, creadaPor: x.creadaPor && x.creadaPor.nombre,
    participantes: x.participantes || 0,
    anulacion: x.estado === 'anulada' ? { motivo: x.anulacion && x.anulacion.motivo, por: x.anulacion && x.anulacion.porNombre, fecha: x.anulacion && x.anulacion.fecha } : null,
    resultado: estado === 'cerrada' ? x.resultado : null
  }, extra || {});
}

// Cuando vence el plazo, la primera consulta hace el conteo (no hace falta un proceso programado).
async function cerrarSiCorresponde(x) {
  if (E.estadoVotacion(x) !== 'por_cerrar') return x;
  const papeletas = await Papeleta.find({ votacionId: x._id }).lean();
  const resultado = Q.calcularResultados(x, papeletas);
  const cerrada = await Votacion.findOneAndUpdate(
    { _id: x._id, estado: 'programada' },
    { $set: { estado: 'cerrada', resultado, participantes: papeletas.length } },
    { new: true }
  ).lean();
  if (cerrada) {
    await registrar({ tipo: 'votacion_cerrada', espacioId: x.espacioId, objeto: x._id, datos: { participantes: resultado.participantes, huella: resultado.huella } });
    return cerrada;
  }
  return Votacion.findById(x._id).lean(); // otra petición la cerró primero
}

async function cargarVotacion(req, id) {
  let x = await Votacion.findById(v.id(id, 'La votación')).lean();
  if (!x) throw v.error('Esa votación no existe.', 404);
  x = await cerrarSiCorresponde(x);
  const ctx = await cargarContexto(req, x.espacioId);
  return { x, ctx };
}

exports.listarEspacio = h(async (req, res) => {
  const ctx = await cargarContexto(req, req.params.id);
  const filtro = { espacioId: ctx.espacio._id };
  if (req.query.asunto) filtro.asuntoId = v.id(req.query.asunto, 'El asunto');
  let lista = await Votacion.find(filtro).sort({ abre: -1 }).limit(50).lean();
  lista = await Promise.all(lista.map(cerrarSiCorresponde));
  res.json({ votaciones: lista.map(x => vistaVotacion(x)) });
});

exports.listarAsunto = h(async (req, res) => {
  const asunto = await Asunto.findById(v.id(req.params.asuntoId, 'El asunto')).select('espacioId').lean();
  if (!asunto) throw v.error('Ese asunto no existe.', 404);
  let lista = await Votacion.find({ asuntoId: asunto._id }).sort({ abre: -1 }).lean();
  lista = await Promise.all(lista.map(cerrarSiCorresponde));
  res.json({ votaciones: lista.map(x => vistaVotacion(x)) });
});

exports.crear = h(async (req, res) => {
  const ctx = await cargarContexto(req, req.params.id);
  exigir(P.puedeCoordinar(ctx), 'Las votaciones las convoca la coordinación del espacio, según sus reglas.');
  const b = req.body || {};
  const metodo = v.opcion(b.metodo, ['simple', 'cuadratica'], 'El método');
  let asunto = null;
  if (b.asuntoId) {
    asunto = await Asunto.findById(v.id(b.asuntoId, 'El asunto')).lean();
    if (!asunto || String(asunto.espacioId) !== String(ctx.espacio._id)) throw v.error('Ese asunto no es de este espacio.');
  }
  // Opciones: propuestas del asunto (se congelan) y/o textos libres.
  const opciones = [];
  const propuestaIds = (Array.isArray(b.propuestaIds) ? b.propuestaIds : []).map(x => v.id(x, 'Una propuesta'));
  if (propuestaIds.length) {
    if (!asunto) throw v.error('Para votar propuestas, la votación debe pertenecer a su asunto.');
    const props = await Propuesta.find({ _id: { $in: propuestaIds }, asuntoId: asunto._id, estado: { $in: ['abierta', 'congelada'] } }).lean();
    if (props.length !== propuestaIds.length) throw v.error('Alguna propuesta no existe, no es de este asunto o no está abierta.');
    props.forEach(p => opciones.push({ id: 'p' + String(p._id).slice(-8), texto: p.titulo + ' (versión ' + p.version + ')', propuestaId: p._id }));
  }
  (Array.isArray(b.opciones) ? b.opciones : []).forEach((t, i) => {
    const texto = v.texto(t && typeof t === 'object' ? t.texto : t, { campo: 'Cada opción', min: 2, max: 240 });
    opciones.push({ id: 'o' + (i + 1), texto });
  });
  if (opciones.length < 2) throw v.error('Una votación necesita al menos dos opciones.');
  if (opciones.length > 12) throw v.error('Una votación puede tener hasta 12 opciones.');
  if (new Set(opciones.map(o => o.texto.toLowerCase())).size !== opciones.length) throw v.error('Hay opciones repetidas.');

  const abre = b.abre ? v.fecha(b.abre, 'La apertura') : new Date();
  const cierra = v.fecha(b.cierra, 'El cierre');
  if (cierra.getTime() - abre.getTime() < 3600000) throw v.error('La votación debe durar al menos una hora.');
  if (cierra.getTime() - abre.getTime() > 60 * 86400000) throw v.error('La votación puede durar hasta 60 días.');
  if (abre.getTime() < Date.now() - 5 * 60000) throw v.error('La apertura no puede quedar en el pasado.');

  const creditos = metodo === 'cuadratica' ? Math.min(10000, Math.max(4, parseInt(b.creditos, 10) || 100)) : 1;
  const maxV = metodo === 'cuadratica' ? Math.min(100, Math.max(1, parseInt(b.maxVotosPorOpcion, 10) || Math.floor(Math.sqrt(creditos)))) : 1;

  const x = await Votacion.create({
    espacioId: ctx.espacio._id, asuntoId: asunto ? asunto._id : null,
    titulo: v.texto(b.titulo, { campo: 'El título', min: 5, max: 160 }),
    pregunta: v.texto(b.pregunta, { campo: 'La pregunta', min: 10, max: 600 }),
    metodo, opciones, creditos, maxVotosPorOpcion: maxV,
    permiteEnContra: metodo === 'cuadratica' && b.permiteEnContra === true,
    requiereMembresiaPrevia: b.requiereMembresiaPrevia !== false,
    abre, cierra, alcance: ALCANCE,
    reglasTexto: v.texto(b.reglasTexto, { campo: 'Las reglas', max: 3000, requerido: false }),
    creadaPor: { userId: req.user._id, nombre: nombreDe(req.user) }
  });
  if (propuestaIds.length) await Propuesta.updateMany({ _id: { $in: propuestaIds }, estado: 'abierta' }, { $set: { estado: 'congelada' } });
  await registrar({ tipo: 'votacion_creada', espacioId: ctx.espacio._id, actor: req.user._id, objeto: x._id, datos: {
    titulo: x.titulo, metodo, opciones: opciones.map(o => o.texto), creditos, maxVotosPorOpcion: maxV, abre: abre.toISOString(), cierra: cierra.toISOString()
  } });
  res.status(201).json({ votacion: vistaVotacion(x.toObject()) });
});

exports.ver = h(async (req, res) => {
  const { x, ctx } = await cargarVotacion(req, req.params.votacionId);
  const yaVote = req.user ? !!(await Participacion.exists({ votacionId: x._id, userId: req.user._id })) : false;
  const puede = P.puedeVotar(ctx, x);
  res.json({ votacion: vistaVotacion(x, {
    yaVote,
    puedoVotar: E.estadoVotacion(x) === 'abierta' && !yaVote && puede.ok,
    motivoNoVotar: yaVote ? 'Ya votaste en esta votación.' : (puede.ok ? null : puede.error),
    puedoAnular: P.puedeCoordinar(ctx) && ['programada', 'abierta'].includes(E.estadoVotacion(x))
  }) });
});

exports.votar = h(async (req, res) => {
  const { x, ctx } = await cargarVotacion(req, req.params.votacionId);
  if (E.estadoVotacion(x) !== 'abierta') throw v.error('Esta votación no está abierta.', 409);
  exigir(P.puedeVotar(ctx, x));
  if (req.body.entiendo !== true) throw v.error('Antes de votar, confirma que leíste cómo funciona esta votación.');
  const r = Q.validarAsignacion(x, req.body.asignacion);
  if (!r.ok) throw v.error(r.error);

  // 1) Quién votó (índice único: impide votar dos veces, incluso con dos pestañas a la vez).
  let participacion;
  try {
    participacion = await Participacion.create({ votacionId: x._id, userId: req.user._id });
  } catch (e) {
    if (e.code === 11000) throw v.error('Ya votaste en esta votación.', 409);
    throw e;
  }
  // 2) Qué se votó, sin nombre. Si falla, se deshace el paso 1.
  const { recibo, reciboHash } = Q.generarRecibo(x._id);
  try {
    await Papeleta.create({ votacionId: x._id, asignacion: r.asignacion, costo: r.costo, reciboHash });
  } catch (e) {
    await Participacion.deleteOne({ _id: participacion._id });
    throw e;
  }
  // Si justo en este instante se cerró el conteo, el voto llegó tarde: se deshace.
  const sigue = await Votacion.findOneAndUpdate({ _id: x._id, estado: 'programada', cierra: { $gt: new Date() } }, { $inc: { participantes: 1 } });
  if (!sigue) {
    await Papeleta.deleteOne({ reciboHash });
    await Participacion.deleteOne({ _id: participacion._id });
    throw v.error('La votación cerró justo antes de que llegara tu voto.', 409);
  }
  // En la auditoría el voto queda sin actor y con fecha solo del día.
  await registrar({ tipo: 'voto', espacioId: x.espacioId, objeto: x._id, datos: { reciboHash }, fecha: new Date().toISOString().slice(0, 10) });
  res.status(201).json({
    recibo,
    costo: r.costo,
    mensaje: 'Tu voto quedó registrado. Guarda este comprobante: cuando cierre la votación podrás verificar que tu voto está en el conteo. El comprobante no lleva tu nombre.'
  });
});

exports.verificarRecibo = h(async (req, res) => {
  const { x } = await cargarVotacion(req, req.params.votacionId);
  const recibo = String(req.body.recibo || '').trim();
  if (!/^[A-F0-9-]{10,40}$/i.test(recibo)) throw v.error('El comprobante no tiene el formato correcto.');
  const incluido = !!(await Papeleta.exists({ votacionId: x._id, reciboHash: Q.hashRecibo(x._id, recibo) }));
  res.json({ incluido, cerrada: E.estadoVotacion(x) === 'cerrada' });
});

// Al cerrar se publican todas las papeletas anónimas: cualquiera puede recontar.
exports.papeletas = h(async (req, res) => {
  const { x } = await cargarVotacion(req, req.params.votacionId);
  if (E.estadoVotacion(x) !== 'cerrada') throw v.error('Las papeletas se publican cuando cierra la votación.', 409);
  const papeletas = await Papeleta.find({ votacionId: x._id }).lean();
  const recuento = Q.calcularResultados(x, papeletas);
  res.json({
    votacion: { id: String(x._id), metodo: x.metodo, opciones: x.opciones.map(o => ({ id: o.id, texto: o.texto })) },
    papeletas: Q.papeletasPublicas(papeletas),
    huellaPublicada: x.resultado && x.resultado.huella,
    huellaRecalculada: recuento.huella,
    coincide: !!(x.resultado && x.resultado.huella === recuento.huella)
  });
});

exports.anular = h(async (req, res) => {
  const { x, ctx } = await cargarVotacion(req, req.params.votacionId);
  exigir(P.puedeCoordinar(ctx), 'Solo la coordinación puede anular una votación.');
  if (!['programada', 'abierta'].includes(E.estadoVotacion(x))) throw v.error('Una votación cerrada no se puede anular: su resultado queda publicado.', 409);
  const motivo = v.texto(req.body.motivo, { campo: 'El motivo de la anulación', min: 15, max: 600 });
  const r = await Votacion.updateOne({ _id: x._id, estado: 'programada' }, { $set: { estado: 'anulada', anulacion: { motivo, por: req.user._id, porNombre: nombreDe(req.user), fecha: new Date() } } });
  if (!r.modifiedCount) throw v.error('La votación cambió de estado. Recarga.', 409);
  await registrar({ tipo: 'votacion_anulada', espacioId: x.espacioId, actor: req.user._id, objeto: x._id, datos: { motivo, participantesAlAnular: x.participantes || 0 } });
  res.json({ ok: true });
});

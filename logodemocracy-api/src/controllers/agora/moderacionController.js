// Panel del equipo de cuidado: alertas de filtros, IA y reportes.
// El equipo solo puede leer conversaciones que tienen una alerta.
'use strict';
const { Persona, Espera, Conversacion, Circulo, Mensaje, Alerta } = require('../../models/comunidad/conversa');
const V = require('../../services/agora/validacion');
const { registrar } = require('../../services/agora/auditoria');
const { h, fallo, idDe, esModerador } = require('./comun');

const { PREVENTIVA } = require('./conversacionController');

// Orden de atención: primero adolescentes y, dentro de cada grupo, lo más grave.
const URGENTES = ['autolesion', 'grooming', 'sexual', 'menor', 'acoso'];
const urgencia = a => (a.grupo === 'adolescente' ? 0 : 2) + (URGENTES.includes(a.categoria) ? 0 : 1);

function exigirEquipo(req) { if (!esModerador(req.user)) throw fallo('Solo para el equipo de cuidado.', 403); }

// Una alerta puede venir de una conversación de a dos o de un grupo: ambas tienen la misma forma.
async function hallar(id) {
  const c = await Conversacion.findById(id).lean();
  return c ? { c, Modelo: Conversacion } : { c: await Circulo.findById(id).lean(), Modelo: Circulo };
}

const alertas = h(async (req, res) => {
  exigirEquipo(req);
  const estado = req.query.estado === 'resuelta' ? 'resuelta' : 'abierta';
  // Se piden por separado para que un exceso de alertas de adultos no esconda las de adolescentes.
  const lista = (await Alerta.find({ estado, grupo: 'adolescente' }).sort({ fecha: -1 }).limit(100).lean())
    .concat(await Alerta.find({ estado, grupo: { $ne: 'adolescente' } }).sort({ fecha: -1 }).limit(100).lean());
  if (estado === 'abierta') lista.sort((a, b) => urgencia(a) - urgencia(b)); // conserva la fecha dentro de cada nivel
  const out = [];
  for (const a of lista) {
    const { c } = await hallar(a.conversacionId);
    out.push({
      id: String(a._id), tipo: a.tipo, categoria: a.categoria, explicacion: a.explicacion, grupo: a.grupo, fecha: a.fecha, urgente: a.grupo === 'adolescente' && URGENTES.includes(a.categoria),
      estado: a.estado, resolucion: a.resolucion, conversacionId: a.conversacionId,
      conversacion: c ? { tema: c.tema, estado: c.estado, alias: c.participantes.map(p => p.alias), prueba: !!c.prueba } : null,
      señalado: a.quien == null || !c ? null : c.participantes[a.quien].alias
    });
  }
  res.json({ alertas: out, abiertas: await Alerta.countDocuments({ estado: 'abierta' }) });
});

const conversacion = h(async (req, res) => {
  exigirEquipo(req);
  const id = V.id(req.params.id, 'La conversación');
  if (!await Alerta.exists({ conversacionId: id })) throw fallo('Solo se pueden revisar conversaciones con una alerta.', 403);
  const { c } = await hallar(id);
  if (!c) throw fallo('La conversación ya no existe.', 404);
  const mensajes = await Mensaje.find({ conversacionId: id }).sort({ seq: 1 }).limit(800).lean();
  await registrar({ tipo: 'moderacion_lectura', actor: idDe(req), objeto: id, datos: {} });
  res.json({
    id, tema: c.tema, estado: c.estado, grupo: c.grupo, relacion: c.relacion || null,
    participantes: c.participantes.map(p => ({ alias: p.alias, pais: p.pais })),
    mensajes: mensajes.map(m => ({ seq: m.seq, de: m.de === -1 ? 'sistema' : c.participantes[m.de].alias, tipo: m.tipo, texto: (m.entiendo ? '[Entendió: ' + m.entiendo + '] ' : '') + m.texto, fecha: m.fecha }))
  });
});

// Acciones: reanudar la conversación, cerrarla, suspender a quien fue señalado, o descartar la alerta.
const resolver = h(async (req, res) => {
  exigirEquipo(req);
  const a = await Alerta.findById(V.id(req.params.id, 'La alerta')).lean();
  if (!a) throw fallo('No encontramos esa alerta.', 404);
  const accion = V.opcion(req.body && req.body.accion, ['descartar', 'reanudar', 'cerrar', 'suspender', 'reactivar'], 'La acción');
  const nota = V.texto(req.body && req.body.nota, { campo: 'La nota', max: 500, requerido: false });
  const { c, Modelo } = await hallar(a.conversacionId);
  if (accion === 'reanudar' && c && c.estado === 'pausada') {
    await Modelo.updateOne({ _id: c._id }, { $set: { estado: 'activa', pausa: null, termina: new Date(Date.now() + 10 * 60000) } });
  }
  if ((accion === 'cerrar' || accion === 'suspender') && c && !['terminada', 'cancelada'].includes(c.estado)) {
    await Modelo.updateOne({ _id: c._id }, { $set: { estado: 'terminada', cerrada: new Date() } });
  }
  if (accion === 'suspender' && a.usuario) {
    await Persona.updateOne({ userId: a.usuario }, { $set: { suspendida: true, motivoSuspension: nota || 'Decisión del equipo de cuidado' } });
    await Espera.deleteOne({ userId: a.usuario, estado: 'esperando' });
  }
  if (accion === 'reactivar' && a.usuario) await Persona.updateOne({ userId: a.usuario }, { $set: { suspendida: false, motivoSuspension: null } });
  await Alerta.updateOne({ _id: a._id }, { $set: { estado: 'resuelta', resolucion: accion + (nota ? ': ' + nota : ''), resueltaPor: idDe(req) } });
  // Si no hubo falta y no queda otra alerta abierta, se levanta la suspensión preventiva.
  if ((accion === 'descartar' || accion === 'reanudar') && a.usuario && !await Alerta.exists({ usuario: a.usuario, estado: 'abierta' })) {
    await Persona.updateOne({ userId: a.usuario, motivoSuspension: PREVENTIVA }, { $set: { suspendida: false, motivoSuspension: null } });
  }
  await registrar({ tipo: 'moderacion', actor: idDe(req), objeto: String(a._id), datos: { accion, categoria: a.categoria } });
  res.json({ ok: true });
});

module.exports = { alertas, conversacion, resolver };

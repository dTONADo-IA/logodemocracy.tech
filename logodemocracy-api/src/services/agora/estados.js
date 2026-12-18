// Estados y transiciones de Ágora. Reglas puras: sin base de datos.
'use strict';

const ETAPAS = ['conversacion', 'debate', 'propuestas', 'participacion', 'seguimiento', 'cerrado'];

const NOMBRE_ETAPA = {
  conversacion: 'En conversación',
  debate: 'En debate',
  propuestas: 'En propuestas',
  participacion: 'En participación',
  seguimiento: 'En seguimiento',
  cerrado: 'Cerrado'
};

/**
 * ¿Se puede pasar un asunto de una etapa a otra?
 * Se permite avanzar a cualquier etapa posterior, retroceder una (la discusión
 * continúa), cerrar desde cualquier etapa y reabrir un asunto cerrado en conversación.
 * No todas las conversaciones terminan en votación: se puede ir de debate a seguimiento.
 */
function transicionAsunto(de, a) {
  const i = ETAPAS.indexOf(de), j = ETAPAS.indexOf(a);
  if (i < 0 || j < 0) return { ok: false, error: 'Etapa desconocida.' };
  if (i === j) return { ok: false, error: 'El asunto ya está en esa etapa.' };
  if (a === 'cerrado') return { ok: true };
  if (de === 'cerrado') return a === 'conversacion' ? { ok: true } : { ok: false, error: 'Un asunto cerrado solo se reabre en conversación.' };
  if (j > i || j === i - 1) return { ok: true };
  return { ok: false, error: 'Solo se puede retroceder una etapa.' };
}

// Qué se puede hacer en cada etapa.
function permiteEnEtapa(etapa, accion) {
  const tabla = {
    conversar: ['conversacion', 'debate', 'propuestas', 'participacion', 'seguimiento'],
    debatir: ['debate', 'propuestas'],
    proponer: ['debate', 'propuestas'],
    editarPropuesta: ['debate', 'propuestas', 'participacion'],
    votar: ['participacion'],
    comprometer: ['propuestas', 'participacion', 'seguimiento'],
    actualizarSeguimiento: ['participacion', 'seguimiento', 'cerrado']
  };
  return (tabla[accion] || []).includes(etapa);
}

const TRANSICIONES_PROPUESTA = {
  borrador: ['abierta', 'retirada'],
  abierta: ['congelada', 'presentada', 'retirada'],
  congelada: ['abierta', 'presentada'],
  presentada: ['abierta'],
  retirada: ['abierta']
};
function transicionPropuesta(de, a) {
  return (TRANSICIONES_PROPUESTA[de] || []).includes(a)
    ? { ok: true }
    : { ok: false, error: 'No se puede pasar la propuesta de «' + de + '» a «' + a + '».' };
}
const propuestaEditable = estado => estado === 'borrador' || estado === 'abierta';

// Estado efectivo de una votación según el reloj.
function estadoVotacion(v, ahora) {
  const t = (ahora || new Date()).getTime();
  if (v.estado === 'anulada') return 'anulada';
  if (v.estado === 'cerrada') return 'cerrada';
  if (t < new Date(v.abre).getTime()) return 'programada';
  if (t < new Date(v.cierra).getTime()) return 'abierta';
  return 'por_cerrar'; // terminó el plazo; el conteo se hace en la siguiente consulta
}

// Las reglas no se tocan una vez abierta la votación.
function reglasEditables(v, ahora) { return estadoVotacion(v, ahora) === 'programada' && !(v.participantes > 0); }

module.exports = { ETAPAS, NOMBRE_ETAPA, transicionAsunto, permiteEnEtapa, transicionPropuesta, propuestaEditable, estadoVotacion, reglasEditables };

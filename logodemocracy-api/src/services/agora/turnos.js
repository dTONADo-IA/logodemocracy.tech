// La regla central de una conversación en Ágora (función pura):
// antes de responder a un mensaje de la otra persona, reformulas lo que dijo
// ("Lo que entiendo es que…") y ella confirma o precisa. Recién entonces respondes.
// Si la otra persona no confirma en 90 segundos, puedes seguir igual (nadie queda bloqueado).
'use strict';

const ESPERA_CONFIRMACION_MS = 90 * 1000;

/**
 * @param mensajes lista ordenada por seq: { seq, de (0|1|-1), tipo, refSeq, estado, fecha }
 * @param yo       índice de quien pregunta (0 o 1)
 * @returns { puedeResponder, debeReformular, refSeq, esperandoConfirmacion }
 */
function estadoTurno(mensajes, yo, ahora = Date.now()) {
  const otro = yo === 0 ? 1 : 0;
  let ultimoOtro = null;
  for (const m of mensajes) if (m.de === otro && m.tipo === 'mensaje') ultimoOtro = m;
  if (!ultimoOtro) return { puedeResponder: true, debeReformular: false, refSeq: null, esperandoConfirmacion: false };

  // Mi reformulación más reciente sobre ese mensaje (o uno posterior del otro).
  let mia = null;
  for (const m of mensajes) if (m.de === yo && m.tipo === 'reformulacion' && m.refSeq === ultimoOtro.seq) mia = m;
  if (!mia) return { puedeResponder: false, debeReformular: true, refSeq: ultimoOtro.seq, esperandoConfirmacion: false };
  if (mia.estado === 'confirmada') return { puedeResponder: true, debeReformular: false, refSeq: null, esperandoConfirmacion: false };
  if (mia.estado === 'precisada') return { puedeResponder: false, debeReformular: true, refSeq: ultimoOtro.seq, esperandoConfirmacion: false };
  // Pendiente: se espera un rato a que la otra persona confirme.
  const vencida = ahora - new Date(mia.fecha).getTime() > ESPERA_CONFIRMACION_MS;
  return { puedeResponder: vencida, debeReformular: false, refSeq: null, esperandoConfirmacion: !vencida };
}

// Reformulaciones que la otra persona hizo de mis mensajes y que yo debo confirmar.
function porConfirmar(mensajes, yo) {
  return mensajes.filter(m => m.tipo === 'reformulacion' && m.de !== yo && m.de !== -1 && m.estado === 'pendiente').map(m => m.seq);
}

module.exports = { estadoTurno, porConfirmar, ESPERA_CONFIRMACION_MS };

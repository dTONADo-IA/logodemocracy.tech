// Las reglas de palabra en un grupo de Ágora (función pura):
//   1. Primera ronda: cada persona da su mirada una vez, sin responder a nadie.
//   2. Después, para hablar hay que elegir un mensaje de otra persona y contar qué se entendió.
//   3. Nadie habla dos veces seguidas. Si el resto calla 90 segundos, puede seguir: nadie queda bloqueado.
'use strict';
const PRIMERA_RONDA_MS = 5 * 60 * 1000;
const SILENCIO_MS = 90 * 1000;

/**
 * @param mensajes ordenados por seq: { seq, de, tipo, fecha } (de = -1 es el sistema)
 * @param yo       índice de quien pregunta
 * @param activos  índices de quienes siguen en el grupo
 */
function palabra(mensajes, yo, activos, inicio, ahora = Date.now()) {
  const dichos = mensajes.filter(m => m.de >= 0 && m.tipo === 'mensaje');
  const hablo = new Set(dichos.map(m => m.de));
  const faltan = activos.filter(i => !hablo.has(i));
  const primera = faltan.length > 0 && ahora - new Date(inicio).getTime() < PRIMERA_RONDA_MS;
  if (primera) return { ronda: 'primera', puede: !hablo.has(yo), motivo: hablo.has(yo) ? 'primera' : null, faltan: faltan.length, responde: false };
  // Quien llega al final de la primera ronda sin haber hablado puede dar su mirada sin responder a nadie.
  if (!hablo.has(yo)) return { ronda: 'abierta', puede: true, motivo: null, faltan: 0, responde: false };
  if (!dichos.some(m => m.de !== yo)) return { ronda: 'abierta', puede: false, motivo: 'silencio', faltan: 0, responde: true };
  const ultimo = dichos[dichos.length - 1];
  const espera = ultimo.de === yo && ahora - new Date(ultimo.fecha).getTime() < SILENCIO_MS;
  return { ronda: 'abierta', puede: !espera, motivo: espera ? 'seguidas' : null, faltan: 0, responde: true };
}
module.exports = { palabra, PRIMERA_RONDA_MS, SILENCIO_MS };

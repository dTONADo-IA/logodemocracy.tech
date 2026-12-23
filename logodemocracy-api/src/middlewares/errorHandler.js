// Último recurso para errores no atendidos. El detalle queda en los registros;
// a la persona solo le llega un mensaje general, sin datos internos.
'use strict';

module.exports = function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const pedido = Number(err && (err.status || err.statusCode));
  const status = pedido >= 400 && pedido < 500 ? pedido : (err && err.name === 'CastError' ? 400 : 500);
  if (status >= 500) console.error('[Error]', req.method, req.path, err && err.message);
  const mensaje = status === 413 ? 'El contenido enviado es demasiado grande.'
    : status < 500 ? 'La solicitud no es válida.'
    : 'Ocurrió un error interno. Intenta de nuevo.';
  res.status(status).json({ error: mensaje });
};

// Límites de frecuencia contra spam y automatización abusiva.
// El contador vive en MongoDB (no en memoria), porque en Vercel cada petición
// puede caer en una instancia distinta. Los contadores viejos se borran solos.
'use strict';

const LIMITES = {
  mensaje: { max: 60, ventana: 600 },          // 60 mensajes cada 10 minutos
  ia: { max: 40, ventana: 3600 },              // ayudas de LOGOS por hora
  reporte: { max: 10, ventana: 3600 },
  voto: { max: 10, ventana: 3600 },
  espera: { max: 60, ventana: 3600 },          // entrar a la sala de espera
  perfil: { max: 30, ventana: 3600 },
  verificacion: { max: 10, ventana: 86400 },   // declaraciones por día
  codigo: { max: 10, ventana: 3600 },          // intentos de código de colegio por hora (evita adivinar códigos)
  aporte: { max: 10, ventana: 3600 },          // problemas y preguntas al municipio
  admin: { max: 120, ventana: 3600 }
};

function quien(req) {
  if (req.user && req.user._id) return 'u:' + String(req.user._id);
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || (req.socket && req.socket.remoteAddress) || 'x';
  return 'ip:' + ip;
}

function limitar(accion) {
  const regla = LIMITES[accion];
  if (!regla) throw new Error('Límite desconocido: ' + accion);
  return async function (req, res, next) {
    try {
      const { LimiteUso } = require('../../models/comunidad/registro');
      const ventana = Math.floor(Date.now() / (regla.ventana * 1000));
      const clave = `${accion}|${quien(req)}|${ventana}`;
      const doc = await LimiteUso.findOneAndUpdate(
        { clave },
        { $inc: { n: 1 }, $setOnInsert: { expira: new Date((ventana + 1) * regla.ventana * 1000 + 60000) } },
        { upsert: true, new: true, lean: true }
      );
      if (doc.n > regla.max) {
        return res.status(429).json({ error: 'Has hecho muchas acciones de este tipo en poco tiempo. Espera un rato y vuelve a intentarlo.', codigo: 'limite' });
      }
      next();
    } catch (e) {
      // Si el contador falla, no se bloquea a la persona: se registra y se sigue.
      console.error('[Ágora] límite de uso no disponible:', e.message);
      next();
    }
  };
}

module.exports = { limitar, LIMITES };

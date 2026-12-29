// Limitador de frecuencia guardado en MongoDB.
//
// Por qué en MongoDB y no en memoria: en Vercel cada petición puede caer
// en una instancia distinta, así que un contador en memoria se reinicia
// solo. MongoDB es compartido por todas las instancias, y el $inc es
// atómico: dos peticiones simultáneas nunca leen el mismo valor.
//
// Colección: rate_limits  { _id: "nombre:clave:ventana", n, expira }
// Un índice TTL sobre "expira" borra solo los contadores viejos.
//
// Si la base de datos falla, el limitador DEJA PASAR (fail-open) y lo
// registra: es preferible no bloquear a personas reales por un error
// de infraestructura. El presupuesto de IA tiene su propio control
// estricto aparte (modules/aiUsageGuard.js).
'use strict';
const crypto = require('crypto');
const mongoose = require('mongoose');

let indiceListo = null;

function base() {
  const db = mongoose.connection && mongoose.connection.db;
  if (!db) throw new Error('MongoDB no conectado');
  return db;
}
function coleccion() {
  const db = base();
  const col = db.collection('rate_limits');
  if (!indiceListo) {
    indiceListo = col.createIndex({ expira: 1 }, { expireAfterSeconds: 0 }).catch(e => {
      indiceListo = null;
      console.error('[RATE-LIMIT] No se pudo crear el índice TTL:', e.message);
    });
  }
  return col;
}

function clientIp(req) {
  const xff = String(req.headers['x-forwarded-for'] || '');
  return (xff.split(',')[0] || '').trim() || (req.socket && req.socket.remoteAddress) || 'desconocida';
}

// Las claves se guardan resumidas: no se almacenan correos ni IPs en claro.
function resumen(v) {
  return crypto.createHash('sha256').update(String(v)).digest('hex').slice(0, 24);
}

/**
 * Suma 1 al contador y devuelve { n, max, permitido, reintentarEnSeg }.
 */
async function consumir({ nombre, clave, max, ventanaSeg }) {
  const ventana = Math.floor(Date.now() / (ventanaSeg * 1000));
  const finVentana = (ventana + 1) * ventanaSeg * 1000;
  const id = `${nombre}:${resumen(clave)}:${ventana}`;
  const r = await coleccion().findOneAndUpdate(
    { _id: id },
    { $inc: { n: 1 }, $setOnInsert: { expira: new Date(finVentana + 60000) } },
    { upsert: true, returnDocument: 'after' }
  );
  const doc = r && (r.value !== undefined ? r.value : r);
  const n = (doc && doc.n) || 1;
  return { n, max, permitido: n <= max, reintentarEnSeg: Math.ceil((finVentana - Date.now()) / 1000) };
}

/**
 * Middleware. `reglas` es una lista de { nombre, max, ventanaSeg, clave(req) }.
 * Si cualquiera se excede, responde 429 con `mensaje` (texto o función req→texto).
 * `extra(req)` permite sumar campos a la respuesta (p. ej. conCuenta).
 * `alExceder(req, next)` puede atender el exceso de otra forma: si devuelve true, no se responde 429.
 */
function limitar(reglas, mensaje, extra, alExceder) {
  return async function rateLimit(req, res, next) {
    try {
      for (const regla of reglas) {
        const clave = regla.clave(req);
        if (clave == null || clave === '') continue;
        const r = await consumir({ nombre: regla.nombre, clave, max: regla.max, ventanaSeg: regla.ventanaSeg });
        if (!r.permitido) {
          if (alExceder && await alExceder(req, next)) return;
          res.setHeader('Retry-After', String(r.reintentarEnSeg));
          const texto = typeof mensaje === 'function' ? mensaje(req) : mensaje;
          return res.status(429).json(Object.assign(
            { error: texto, limite: true, reintentarEnSeg: r.reintentarEnSeg },
            extra ? extra(req) : {}
          ));
        }
      }
    } catch (e) {
      console.error('[RATE-LIMIT] Error, se deja pasar la petición:', e.message);
    }
    next();
  };
}

const num = (v, d) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : d;
};

module.exports = { base, limitar, consumir, clientIp, num };

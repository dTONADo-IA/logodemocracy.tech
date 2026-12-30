/* Cuánto lugar queda en la base de datos.
   Nada de lo que investiga una persona se borra solo, así que hay que saber con tiempo cuándo falta espacio.
   El plan gratuito de MongoDB Atlas trae 512 MB; si algún día cambia, se pone el número nuevo en CLIO_BD_TOPE_MB. */
'use strict';
const TOPE = () => Math.max(1, Number(process.env.CLIO_BD_TOPE_MB) || 512), ALARMA = 60, VIGE = 36e5;
let guardado = null;
const cuenta = (s, tope = TOPE()) => { const mb = ((Number(s.dataSize) || 0) + (Number(s.indexSize) || 0)) / 1048576, p = Math.round(mb / tope * 1000) / 10; return { porcentaje: p, usado_mb: Math.round(mb * 10) / 10, tope_mb: tope, alarma: p >= ALARMA }; };
async function espacio(ahora = Date.now(), leer = async () => (await require('../../config/mongooseServerless').connectMongoServerless()).db.stats()) {
  if (guardado && ahora - guardado.t < VIGE) return guardado.r;
  try { const r = cuenta(await Promise.race([leer(), new Promise((_, no) => setTimeout(() => no(new Error('sin respuesta')), 6000).unref())])); guardado = { t: ahora, r }; if (r.alarma) console.warn(`[CLIO] La base de datos va en ${r.porcentaje} % de su espacio.`); return r; }
  catch (e) { return null; }   // no se pudo medir: se dice, no se inventa
}
module.exports = { espacio, _cuenta: cuenta, ALARMA };

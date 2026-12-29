// Cuánto le queda hoy a la cuenta de Groq de cada persona.
//
// Groq limita dos cosas al día: consultas y tokens. Las consultas que quedan vienen en cada respuesta y son exactas.
// Los tokens del día no los informa, así que se suman aquí por hora: lo que la persona gaste en otros sitios no se ve,
// salvo cuando Groq rechaza por ese límite, porque ahí dice cuánto va. Se muestra siempre lo que esté más cerca de acabarse.
// Solo números: ni la clave, ni textos. El registro se identifica con un resumen y se borra solo a los dos días.
'use strict';
const crypto = require('crypto');
const MODELO = /gpt-oss-120b/, TOKENS_DIA = 200000, CONSULTAS_GRATIS = 100, HORA = 36e5, DIA = 24 * HORA;
const id = (persona, clave) => crypto.createHash('sha256').update(persona + ':' + String(clave).slice(-4)).digest('hex').slice(0, 32);
let indice = null;
function col() {
  const m = require('../logodemocracy-api/src/middlewares/rateLimit').base(), c = m.collection('uso_clave_groq');
  if (!indice) indice = c.createIndex({ expira: 1 }, { expireAfterSeconds: 0 }).catch(() => { indice = null; });
  return c;
}
// «2m59.5s», «7.6s», «1h2m3s» o «120ms» en milisegundos.
function duracion(v) {
  let t = 0; String(v || '').replace(/([\d.]+)(ms|d|h|m|s)/g, (_, n, u) => { t += Number(n) * { ms: 1, s: 1e3, m: 6e4, h: HORA, d: DIA }[u]; }); return Number.isFinite(t) ? t : 0;
}
const num = v => { const n = Number(v); return v != null && v !== '' && Number.isFinite(n) && n >= 0 ? n : null; };

/** Anota una respuesta de Groq. cabeceras: Headers; uso: «usage»; error: mensaje del rechazo (solo se leen sus cifras). Nunca lanza. */
async function anotar({ persona, clave, modelo, cabeceras, uso, error }, ahora = Date.now()) {
  if (!persona || !clave || !MODELO.test(modelo || '')) return;
  const h = n => (cabeceras && cabeceras.get ? num(cabeceras.get('x-ratelimit-' + n)) : null), limite = h('limit-requests'), quedan = h('remaining-requests');
  const set = { expira: new Date(ahora + 2 * DIA) }, inc = {}, tokens = num(uso && uso.total_tokens);
  if (limite && quedan !== null) Object.assign(set, { limite, quedan, reinicia: ahora + (duracion(cabeceras.get('x-ratelimit-reset-requests')) || DIA) });
  if (tokens) inc['h.' + Math.floor(ahora / HORA)] = tokens;
  const t = String(error || '').match(/tokens per day[^]{0,40}?Limit\s*(\d+),\s*Used\s*(\d+)/i);
  if (t) Object.assign(set, { tope: Number(t[1]), topeUsado: Number(t[2]), topeAt: ahora });
  if (Object.keys(set).length === 1 && !tokens) return;
  set.at = ahora; let reloj;
  try { await Promise.race([col().updateOne({ _id: id(persona, clave) }, { $set: set, ...(tokens ? { $inc: inc } : {}) }, { upsert: true }), new Promise((_, no) => { reloj = setTimeout(() => no(new Error('tardó demasiado')), 1500); })]); }
  catch (e) { console.warn('[USO-CLAVE] No se pudo anotar:', e.message); } finally { clearTimeout(reloj); }
}

/** Porcentaje que queda (entero, 0 a 100) y cuándo se supo. null si no hay datos. */
function calcular(d, ahora = Date.now()) {
  if (!d || !d.at) return null;
  const partes = [];
  if (d.limite) partes.push(ahora >= d.reinicia ? 1 : d.quedan / d.limite);
  // Con otro plan el tope de tokens es distinto: solo se usa si lo dijo Groq o si la cuenta es gratuita.
  const tope = d.tope || (!d.limite || d.limite <= CONSULTAS_GRATIS ? TOKENS_DIA : 0);
  if (tope) {
    const desde = Math.floor((ahora - DIA) / HORA), suma = Object.entries(d.h || {}).reduce((n, [h, v]) => n + (Number(h) > desde ? v : 0), 0);
    partes.push(1 - Math.max(suma, d.topeAt && ahora - d.topeAt < DIA ? d.topeUsado * (1 - (ahora - d.topeAt) / DIA) : 0) / tope);
  }
  if (!partes.length) return null;
  return { queda: Math.max(0, Math.min(100, Math.floor(Math.min(...partes) * 100 + 1e-6))), at: d.at };
}
async function leer(persona, ultimos) { try { return calcular(await col().findOne({ _id: id(persona, ultimos) }, { maxTimeMS: 2000 })); } catch (e) { console.warn('[USO-CLAVE] No se pudo leer:', e.message); return null; } }
module.exports = { anotar, calcular, leer, _duracion: duracion };

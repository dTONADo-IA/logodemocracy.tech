// Clío · Guarda en la cuenta las investigaciones en marcha. Cada consulta lleva el usuario: nadie lee ni borra las de otra persona.
'use strict';
const zlib = require('zlib');
const modelo = () => require('../../models/ClioPuzzle');
// Nada se borra solo: hasta el 30 de diciembre de 2026 la investigación 31 eliminaba la más antigua sin avisar.
const TOPE = 300, LARGO = 3e6;
const mal = (t, status = 400) => Object.assign(new Error(t), { status });
const corto = (s, n) => String(s == null ? '' : s).slice(0, n), num = v => Math.max(0, Math.min(99, Math.round(+v) || 0));
function validar(k, b) {
  if (!/^q[a-z0-9]{6,20}$/.test(String(k))) throw mal('Investigación no válida.');
  const q = corto(b && b.q, 300), datos = b && b.datos, ts = Math.round(+(b && b.ts)); if (q.length < 5 || typeof datos !== 'string' || !(ts > 0)) throw mal('Faltan datos.');
  if (datos.length > LARGO) throw mal('Esta investigación es demasiado grande para guardarla.', 413);
  let o; try { o = JSON.parse(datos); } catch (e) { throw mal('Los datos llegaron cortados.'); } if (!o || o.q !== q) throw mal('Los datos no corresponden a esta investigación.');
  // Un reloj adelantado no puede dejar bloqueada la investigación para siempre.
  return { q, ts: Math.min(ts, Date.now() + 864e5), titulo: corto(b.titulo, 160), tipo: corto(b.tipo, 20), ya: num(b.ya), de: num(b.de), n: num(b.n), p: corto(b.p, 20).replace(/[^a-z0-9]/g, ''), datos: zlib.gzipSync(datos) };
}
async function guardar(userId, k, b) {
  const x = validar(k, b), Puzzle = modelo();
  if (await Puzzle.countDocuments({ userId, k: { $ne: String(k) } }) >= TOPE) throw mal(`Ya tienes ${TOPE} investigaciones guardadas en tu cuenta. Borra alguna que no uses para guardar esta.`, 409);
  try { await Puzzle.updateOne({ userId, k: String(k), ts: { $lte: x.ts } }, { $set: x }, { upsert: true }); }
  catch (e) { if (e.code === 11000) return { guardada: false }; throw e; }   // en la cuenta hay una versión más nueva: esa manda
  return { guardada: true };
}
const lista = async userId => modelo().find({ userId }).sort({ ts: -1 }).limit(TOPE).select('-datos -_id -userId').lean();
async function una(userId, k) { const x = await modelo().findOne({ userId, k: String(k) }).lean(); if (!x) throw mal('No encontrada', 404); return { q: x.q, ts: x.ts, datos: zlib.gunzipSync(Buffer.isBuffer(x.datos) ? x.datos : Buffer.from(x.datos.buffer)).toString('utf8') }; }
const borrar = async (userId, k) => { await modelo().deleteOne({ userId, k: String(k) }); return { ok: true }; };
module.exports = { validar, guardar, lista, una, borrar, TOPE };

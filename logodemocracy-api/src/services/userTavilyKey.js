// Clave personal de Tavily, para las búsquedas de Clío. Se cifra igual que la de Groq. Nunca se devuelve: solo sus 4 últimos caracteres.
'use strict';
const User = require('../models/User'), { encrypt, decrypt } = require('./personalKeyCrypto'), USO = 'https://api.tavily.com/usage';
const falla = t => Object.assign(new Error(t), { code: 'GROQ_KEY_INVALID' });
async function preguntar(k) { let r; try { r = await fetch(USO, { headers: { Authorization: 'Bearer ' + k }, signal: AbortSignal.timeout(10000) }); } catch (e) { throw falla('No fue posible conectar con Tavily para comprobar la clave. Intenta de nuevo en un rato.'); } return r; }
async function saveForUser(userId, clave) {
  const k = typeof clave === 'string' ? clave.trim() : ''; if (!/^tvly-[A-Za-z0-9_-]{16,200}$/.test(k)) throw falla('Eso no parece una clave de Tavily. Empieza con tvly-.');
  const r = await preguntar(k); if (r.status === 401 || r.status === 403) throw falla('Tavily dice que esa clave no es válida.'); if (!r.ok && r.status !== 429) throw falla('Tavily no pudo comprobar la clave en este momento.');
  const u = await User.findByIdAndUpdate(userId, { $set: { personalTavilyKey: { ...encrypt(k), lastFour: k.slice(-4), updatedAt: new Date() } } }, { new: true }); if (!u) throw new Error('Usuario no encontrado.'); return { saved: true, lastFour: k.slice(-4) };
}
async function getForUser(userId) {
  const u = await User.findById(userId).select('+personalTavilyKey.ciphertext +personalTavilyKey.iv +personalTavilyKey.authTag').lean().maxTimeMS(2000), c = u && u.personalTavilyKey;
  return c && c.ciphertext && c.iv && c.authTag ? decrypt({ ciphertext: c.ciphertext, iv: c.iv, authTag: c.authTag }) : null;
}
async function statusForUser(userId) { const u = await User.findById(userId).select('personalTavilyKey.lastFour').lean().maxTimeMS(2000), c = u && u.personalTavilyKey; return c && c.lastFour ? { configured: true, lastFour: c.lastFour } : { configured: false }; }
async function deleteForUser(userId) { const u = await User.findByIdAndUpdate(userId, { $unset: { personalTavilyKey: 1 } }, { new: true }); if (!u) throw new Error('Usuario no encontrado.'); return { deleted: true }; }
module.exports = { saveForUser, getForUser, statusForUser, deleteForUser };

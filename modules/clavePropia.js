// Clave personal de Groq durante una solicitud. Solo se activa cuando la persona agotó su cupo diario
// y guardó su clave: desde ahí esa solicitud usa únicamente su clave, nunca las de la plataforma.
'use strict';
const { AsyncLocalStorage } = require('async_hooks');
const als = new AsyncLocalStorage();
module.exports = {
  con: (clave, fn) => als.run({ clave }, fn),
  actual: () => { const s = als.getStore(); return s ? s.clave : null; },
  // Sin la clave de cifrado del servidor, la función completa queda apagada.
  disponible: () => /^[a-fA-F0-9]{64}$/.test(process.env.USER_KEYS_SECRET || '')
};

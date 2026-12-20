// Códigos de curso para el espacio de adolescentes (funciones puras).
// Formato: AGORA-XXXX-XXXX, sin letras que se confunden (0/O, 1/I/L).
// En la base solo se guarda una huella del código, nunca el código.
'use strict';
const crypto = require('crypto');

const ALFABETO = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // 31 símbolos → 31^8 ≈ 850 mil millones de combinaciones

function generar(azar = crypto.randomBytes) {
  const b = azar(8);
  let s = '';
  for (let i = 0; i < 8; i++) s += ALFABETO[b[i] % ALFABETO.length];
  return 'AGORA-' + s.slice(0, 4) + '-' + s.slice(4);
}

// Acepta lo que escribe un estudiante: minúsculas, espacios o sin guiones.
function normalizar(texto) {
  let s = String(texto || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (s.startsWith('AGORA')) s = s.slice(5);
  // El alfabeto no usa 0, 1, O, I ni L, así que no hay confusiones posibles.
  if (s.length !== 8 || [...s].some(c => !ALFABETO.includes(c))) return null;
  return 'AGORA-' + s.slice(0, 4) + '-' + s.slice(4);
}

function huella(codigo, sal = '') {
  return crypto.createHmac('sha256', 'agora-codigo:' + sal).update(codigo).digest('hex');
}

// ¿Sirve este código ahora? Devuelve el motivo si no.
function vigente(c, ahora = new Date()) {
  if (!c) return 'El código no existe. Revísalo con tu profesor o profesora.';
  if (!c.activo) return 'Este código fue desactivado por el colegio.';
  if (new Date(c.vence) < ahora) return 'Este código venció. Pide uno nuevo a tu colegio.';
  if (c.usos >= c.maxUsos) return 'Este código ya se usó todas las veces permitidas. Pide uno nuevo a tu colegio.';
  return null;
}

module.exports = { ALFABETO, generar, normalizar, huella, vigente };

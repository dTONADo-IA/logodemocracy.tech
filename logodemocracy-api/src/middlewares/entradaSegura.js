// Limpieza de lo que llega desde fuera, antes de que toque la base de datos.
//
// MongoDB interpreta como operadores las claves que empiezan con "$". Ninguna
// función del sitio las necesita, así que una petición que las trae se rechaza.
'use strict';

const PROHIBIDAS = new Set(['__proto__', 'constructor', 'prototype']);

// Recorre sin recursión: un cuerpo muy anidado no puede agotar la pila.
function tieneClavesPeligrosas(valor) {
  const pendientes = [valor];
  while (pendientes.length) {
    const v = pendientes.pop();
    if (!v || typeof v !== 'object') continue;
    for (const k of Object.keys(v)) {
      if (!Array.isArray(v) && (k[0] === '$' || PROHIBIDAS.has(k))) return true;
      if (v[k] && typeof v[k] === 'object') pendientes.push(v[k]);
    }
  }
  return false;
}

function entradaSegura(req, res, next) {
  if (tieneClavesPeligrosas(req.body) || tieneClavesPeligrosas(req.query)) {
    return res.status(400).json({ error: 'La solicitud tiene un formato no válido.' });
  }
  next();
}

/** Identificador de invitado: solo texto. Cualquier otra cosa es "sin sesión". */
function sesionInvitado(v) {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return s && s.length <= 200 ? s : null;
}

module.exports = { entradaSegura, sesionInvitado, tieneClavesPeligrosas };

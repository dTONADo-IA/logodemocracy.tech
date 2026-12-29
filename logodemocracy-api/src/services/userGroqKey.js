'use strict';

const User = require('../models/User');
const { encrypt, decrypt } = require('./personalKeyCrypto');

const GROQ_MODELS_URL = 'https://api.groq.com/openai/v1/models';

async function validateGroqKey(apiKey) {
  if (typeof apiKey === 'string' && /^\s*xai-/i.test(apiKey)) {
    return { valid: false, message: 'Esa clave es de Grok, con k. Necesitas una de Groq, con q: empieza con gsk_.' };
  }
  if (typeof apiKey !== 'string' || !/^gsk_[A-Za-z0-9]{20,200}$/.test(apiKey.trim())) {
    return { valid: false, message: 'Eso no parece una clave de Groq. Empieza con gsk_.' };
  }

  try {
    const response = await fetch(GROQ_MODELS_URL, {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiKey.trim()}` },
      signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
      return {
        valid: false,
        message: response.status === 401 || response.status === 403
          ? 'La clave de Groq no es válida.'
          : 'Groq no pudo validar la clave en este momento.'
      };
    }

    return { valid: true, message: '' };
  } catch (_) {
    return {
      valid: false,
      message: 'No fue posible conectar con Groq para validar la clave.'
    };
  }
}

async function saveForUser(userId, apiKey) {
  const validation = await validateGroqKey(apiKey);
  if (!validation.valid) {
    const error = new Error(validation.message);
    error.code = 'GROQ_KEY_INVALID';
    throw error;
  }

  const encrypted = encrypt(apiKey.trim());
  const personalGroqKey = {
    ...encrypted,
    lastFour: apiKey.trim().slice(-4),
    updatedAt: new Date()
  };

  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { personalGroqKey } },
    { new: true, runValidators: true }
  );

  if (!user) throw new Error('Usuario no encontrado.');
  return { saved: true, lastFour: personalGroqKey.lastFour };
}

async function getForUser(userId) {
  const user = await User.findById(userId)
    .select('+personalGroqKey.ciphertext +personalGroqKey.iv +personalGroqKey.authTag')
    .lean()
    .maxTimeMS(2000);

  const stored = user && user.personalGroqKey;
  if (!stored || !stored.ciphertext || !stored.iv || !stored.authTag) {
    return null;
  }

  return decrypt({
    ciphertext: stored.ciphertext,
    iv: stored.iv,
    authTag: stored.authTag
  });
}

async function statusForUser(userId) {
  const user = await User.findById(userId)
    .select('personalGroqKey.lastFour personalGroqKey.updatedAt')
    .lean()
    .maxTimeMS(2000);

  const stored = user && user.personalGroqKey;
  if (!stored || !stored.lastFour) {
    return { configured: false };
  }

  return {
    configured: true,
    lastFour: stored.lastFour,
    updatedAt: stored.updatedAt || null,
    uso: await require('../../../modules/usoClave').leer(String(userId), stored.lastFour)
  };
}

async function deleteForUser(userId) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $unset: { personalGroqKey: 1 } },
    { new: true }
  );
  if (!user) throw new Error('Usuario no encontrado.');
  return { deleted: true };
}

module.exports = {
  encrypt,
  decrypt,
  validateGroqKey,
  saveForUser,
  getForUser,
  statusForUser,
  deleteForUser
};

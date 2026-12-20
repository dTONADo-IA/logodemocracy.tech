'use strict';

const userGroqKey = require('../services/userGroqKey');

function getUserId(req) {
  const user = req.user;
  if (!user) return null;

  const id = user._id || user.id || user.userId;
  return id ? String(id) : null;
}

function requireUserId(req, res) {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ error: 'Autenticación requerida.' });
    return null;
  }
  return userId;
}

function getSubmittedKey(req) {
  const body = req.body || {};
  return body.groqKey || body.apiKey || body.key || '';
}

async function validate(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  try {
    const result = await userGroqKey.validateGroqKey(getSubmittedKey(req));
    if (!result.valid) {
      return res.status(400).json({
        valid: false,
        message: result.message || 'La clave de Groq no es válida.'
      });
    }
    return res.status(200).json(result);
  } catch (_) {
    return res.status(500).json({ error: 'No fue posible validar la clave.' });
  }
}

async function save(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  try {
    const result = await userGroqKey.saveForUser(userId, getSubmittedKey(req));
    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    if (error && error.code === 'GROQ_KEY_INVALID') {
      return res.status(400).json({
        error: error.message,
        message: error.message
      });
    }
    return res.status(500).json({ error: 'No fue posible guardar la clave.' });
  }
}

async function status(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  try {
    const result = await userGroqKey.statusForUser(userId);
    return res.status(200).json(result);
  } catch (_) {
    return res.status(500).json({ error: 'No fue posible consultar el estado de la clave.' });
  }
}

async function remove(req, res) {
  const userId = requireUserId(req, res);
  if (!userId) return;

  try {
    const result = await userGroqKey.deleteForUser(userId);
    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (_) {
    return res.status(500).json({ error: 'No fue posible eliminar la clave.' });
  }
}

module.exports = { validate, save, status, remove };

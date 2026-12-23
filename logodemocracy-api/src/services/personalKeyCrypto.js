'use strict';

const crypto = require('crypto');

function getSecret() {
  const secret = process.env.USER_KEYS_SECRET;
  if (!secret || !/^[a-fA-F0-9]{64}$/.test(secret)) {
    throw new Error('USER_KEYS_SECRET debe contener exactamente 64 caracteres hexadecimales.');
  }
  return Buffer.from(secret, 'hex');
}

function encrypt(plainText) {
  if (typeof plainText !== 'string' || !plainText) {
    throw new TypeError('El texto que se cifrará debe ser una cadena no vacía.');
  }
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getSecret(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(plainText, 'utf8'),
    cipher.final()
  ]);
  return {
    ciphertext: ciphertext.toString('base64'),
    iv: iv.toString('base64'),
    authTag: cipher.getAuthTag().toString('base64')
  };
}

function decrypt(payload) {
  if (!payload || !payload.ciphertext || !payload.iv || !payload.authTag) {
    throw new TypeError('Formato de clave cifrada inválido.');
  }
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    getSecret(),
    Buffer.from(payload.iv, 'base64')
  );
  decipher.setAuthTag(Buffer.from(payload.authTag, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(payload.ciphertext, 'base64')),
    decipher.final()
  ]).toString('utf8');
}

module.exports = { encrypt, decrypt };

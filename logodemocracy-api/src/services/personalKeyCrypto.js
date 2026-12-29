'use strict';

const crypto = require('crypto');

const { secretos } = require('../../../modules/clavePropia');

function getSecret() {
  const [secreto] = secretos();
  if (!secreto) throw new Error('Falta USER_KEYS_SECRET o JWT_SECRET para cifrar las claves personales.');
  return secreto;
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
  // Prueba con cada llave vigente: así agregar USER_KEYS_SECRET después no invalida las claves ya guardadas.
  let error = new Error('Falta la llave para leer la clave personal.');
  for (const secreto of secretos()) {
    try {
      const decipher = crypto.createDecipheriv('aes-256-gcm', secreto, Buffer.from(payload.iv, 'base64'));
      decipher.setAuthTag(Buffer.from(payload.authTag, 'base64'));
      return Buffer.concat([decipher.update(Buffer.from(payload.ciphertext, 'base64')), decipher.final()]).toString('utf8');
    } catch (e) { error = e; }
  }
  throw error;
}

module.exports = { encrypt, decrypt };

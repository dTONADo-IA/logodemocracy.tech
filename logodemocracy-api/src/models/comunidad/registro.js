// Registro de auditoría (solo se agrega, nunca se edita) y contador de límites de uso.
'use strict';
const mongoose = require('mongoose');
const { modelo } = require('../../config/comunidadDb');
const { Schema } = mongoose;

// Cada entrada guarda el hash de la anterior: si alguien altera una entrada vieja,
// la cadena deja de cuadrar y cualquiera puede detectarlo.
const registroSchema = new Schema({
  seq: { type: Number, required: true, unique: true },
  tipo: { type: String, required: true, maxlength: 60 },
  espacioId: { type: String, default: null, index: true },
  // Para los votos el actor es null: el registro no revela quién votó qué.
  actor: { type: String, default: null },
  objeto: { type: String, default: null },
  datos: { type: Schema.Types.Mixed, default: {} },
  fecha: { type: String, required: true },
  hashPrevio: { type: String, required: true },
  hash: { type: String, required: true }
}, { versionKey: false, minimize: false });

const limiteSchema = new Schema({
  clave: { type: String, required: true, unique: true },
  n: { type: Number, default: 0 },
  expira: { type: Date, required: true }
}, { versionKey: false });
limiteSchema.index({ expira: 1 }, { expireAfterSeconds: 0 });

module.exports = {
  Registro: modelo('RegistroAuditoria', registroSchema),
  LimiteUso: modelo('LimiteUso', limiteSchema)
};

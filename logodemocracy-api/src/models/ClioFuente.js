// Clío · Las fuentes que agrega cada persona, y su propuesta para sumarla para todos. Solo guarda el sitio: nunca claves ni personas.
'use strict';
const mongoose = require('mongoose');
const s = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, pais: { type: String, required: true, maxlength: 2 },
  dominio: { type: String, required: true, maxlength: 90 }, nombre: { type: String, maxlength: 80 }, clase: { type: String, enum: ['oficial', 'estudio', 'ong', 'prensa'], required: true },
  lee: { type: String, enum: ['si', 'no', ''], default: '' },   // si Clío pudo abrir su portada al agregarla
  propuesta: { estado: { type: String, enum: ['no', 'pendiente', 'aprobada', 'rechazada'], default: 'no' }, porque: { type: String, maxlength: 400 }, respuesta: { type: String, maxlength: 400 }, fecha: Date, revisadaAt: Date }
}, { timestamps: true });
s.index({ userId: 1, pais: 1, dominio: 1 }, { unique: true }); s.index({ pais: 1, 'propuesta.estado': 1 });
module.exports = mongoose.models.ClioFuente || mongoose.model('ClioFuente', s);

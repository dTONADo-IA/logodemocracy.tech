// Clío · El Taller: lo que una persona propone mejorar, lo que se comprobó y quién decidió. Los pasos solo se agregan: nunca se cambian ni se borran.
'use strict';
const mongoose = require('mongoose'), { Mixed } = mongoose.Schema.Types;
const s = new mongoose.Schema({
  n: { type: Number, required: true, unique: true }, userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },   // nunca sale en público
  pais: { type: String, required: true, maxlength: 2 }, tipo: { type: String, enum: ['pieza', 'pagina', 'sitio', 'frase'], required: true }, motivo: { type: String, maxlength: 20 },
  texto: { type: String, maxlength: 600, default: '' }, pieza: { type: Mixed, default: null }, sitio: { type: Mixed, default: null }, frase: { type: Mixed, default: null },
  contexto: { type: Mixed, default: null },   // la pregunta, lo mostrado y lo descartado, solo si la persona lo incluyó
  version: Number, dia: String,
  estado: { type: String, enum: ['pendiente', 'falta_saber', 'pertinente', 'no_pertinente'], default: 'pendiente' },
  comprobado: { type: Mixed, default: null }, ia: { type: Mixed, default: null },
  publico: { type: Mixed, default: null },   // { retenido, porque }
  tarea: { type: String, enum: ['', 'por_hacer', 'hecha'], default: '' }, resultado: { type: Mixed, default: null },
  pasos: { type: [Mixed], default: [] }, nueva: { type: Boolean, default: false }, rev: { type: Number, default: 0 }
}, { timestamps: true, minimize: false });
s.index({ estado: 1, pais: 1 }); s.index({ userId: 1, n: -1 });
module.exports = mongoose.models.ClioSugerencia || mongoose.model('ClioSugerencia', s);

// Céfiro · Un tablero por semana y por par de países: «CL-AR:2026-W53». Solo guarda enlaces, titulares y una cita breve, nunca la noticia completa ni datos de quien lee.
'use strict';
const mongoose = require('mongoose'), { Mixed } = mongoose.Schema.Types;
const s = new mongoose.Schema({
  _id: String, par: { type: String, required: true }, semana: { type: String, required: true },
  estado: { type: String, enum: ['preparando', 'por_aprobar', 'publicado'], default: 'preparando' },
  senales: { type: Mixed, default: {} }, datos: { type: [Mixed], default: [] }, datosFaltan: { type: [String], default: [] },
  busquedas: { type: Number, default: 0 }, rev: { type: Number, default: 0 },
  aprobaciones: { type: [Mixed], default: [] }, cambios: { type: [Mixed], default: [] }, correcciones: { type: [Mixed], default: [] },
  creado: Date, preparado: Date, publicado: Date
}, { versionKey: false, minimize: false });
s.index({ par: 1, estado: 1, publicado: -1 });
module.exports = mongoose.models.CefiroTablero || mongoose.model('CefiroTablero', s);

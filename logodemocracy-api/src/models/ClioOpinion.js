// Clío · cómo le fue a quien la usó. No guarda la cuenta ni la conexión; el tema, solo si la persona lo autorizó. Lo que se acepta lo decide services/clio/opiniones.js.
'use strict';
const mongoose = require('mongoose');
const s = new mongoose.Schema({
  modo: { type: String, enum: ['rapida', 'fondo'], default: 'rapida' },
  encontro: String, sirvio: { type: [String], default: undefined }, molesto: { type: [String], default: undefined }, confia: String, cambio: String,
  textos: { type: mongoose.Schema.Types.Mixed, default: {} },   // lo que escribió en cada pregunta
  tema: { type: String, maxlength: 160 },
  costo: { type: String, maxlength: 500, default: '' },          // de la encuesta anterior
  dia: { type: String, required: true }   // solo el día, no la hora
}, { minimize: false });
module.exports = mongoose.models.ClioOpinion || mongoose.model('ClioOpinion', s);

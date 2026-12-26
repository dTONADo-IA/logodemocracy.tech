// Clío · opinión sobre la investigación rápida. No guarda la cuenta, la conexión ni el tema buscado.
'use strict';
const mongoose = require('mongoose');
const VALORES = ['si', 'parte', 'no'];
const s = new mongoose.Schema({
  encontro: { type: String, enum: VALORES, required: true },
  confia: { type: String, enum: VALORES, required: true },
  costo: { type: String, maxlength: 500, default: '' },
  dia: { type: String, required: true }   // solo el día, no la hora
});
module.exports = mongoose.models.ClioOpinion || mongoose.model('ClioOpinion', s);

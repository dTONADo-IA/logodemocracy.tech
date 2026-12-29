// Clío · «Esto está mal»: una frase que escribió la IA y su fuente. No guarda la cuenta, la conexión ni la investigación.
'use strict';
const mongoose = require('mongoose');
const s = new mongoose.Schema({
  lugar: { type: String, maxlength: 20 }, frase: { type: String, maxlength: 900, required: true }, fuente: { type: String, maxlength: 300 },
  motivo: { type: String, maxlength: 20 }, texto: { type: String, maxlength: 500 }, dia: { type: String, required: true }
});
module.exports = mongoose.models.ClioReporte || mongoose.model('ClioReporte', s);

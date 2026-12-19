// Clío · uso del asistente (límite diario por persona) y herramientas que la gente pide y no existen.
'use strict';
const mongoose = require('mongoose');
const uso = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },   // null: contadores anónimos (prensa por IP cifrada, tope mensual de Tavily)
  dia: { type: String, required: true },   // AAAA-MM-DD (hora de Chile) o una clave de contador
  n: { type: Number, default: 0 }
});
uso.index({ userId: 1, dia: 1 }, { unique: true });
const pedido = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  boletin: String,
  texto: { type: String, maxlength: 200 }
}, { timestamps: true });
module.exports = {
  ClioUsoIA: mongoose.models.ClioUsoIA || mongoose.model('ClioUsoIA', uso),
  ClioPedido: mongoose.models.ClioPedido || mongoose.model('ClioPedido', pedido)
};

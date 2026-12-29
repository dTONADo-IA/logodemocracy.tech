// Clío · Autoguardado de una investigación en marcha (assets/js/clio-guardado.js). Es privada: solo la lee su dueño.
// «datos» es el estado de la pantalla tal como lo guarda el navegador, comprimido. El servidor no lo interpreta.
'use strict';
const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  k: { type: String, required: true, maxlength: 24 },
  q: { type: String, required: true, maxlength: 300 },
  titulo: { type: String, maxlength: 160, default: '' },
  tipo: { type: String, maxlength: 20, default: '' },
  ya: { type: Number, default: 0 }, de: { type: Number, default: 0 }, n: { type: Number, default: 0 },
  p: { type: String, maxlength: 20, default: '' },
  ts: { type: Number, required: true },          // hora del equipo en que se cambió: manda la más nueva
  datos: { type: Buffer, required: true }
}, { versionKey: false });
schema.index({ userId: 1, k: 1 }, { unique: true });
module.exports = mongoose.models.ClioPuzzle || mongoose.model('ClioPuzzle', schema);

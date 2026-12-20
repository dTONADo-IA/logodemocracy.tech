/* Clío · caché compartida entre las instancias del servidor (las consultas a la BCN son lentas
   y la BCN limita cuántas se le hacen: así no se repiten). Solo guarda respuestas completas. */
'use strict';
const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  clave: { type: String, required: true, unique: true },
  valor: { type: mongoose.Schema.Types.Mixed, required: true },
  hasta: { type: Date, required: true }
}, { versionKey: false });
schema.index({ hasta: 1 }, { expireAfterSeconds: 0 });
module.exports = mongoose.models.ClioCache || mongoose.model('ClioCache', schema);

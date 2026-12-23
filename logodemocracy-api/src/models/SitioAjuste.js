// Ajustes del sitio que cambia el panel de control. Un solo documento: { _id: 'modulos' }.
'use strict';
const mongoose = require('mongoose');
const esquema = new mongoose.Schema({
  _id: String,
  pausados: { type: [String], default: [] },
  activados: { type: [String], default: [] },   // funciones nuevas ya abiertas a todas las personas
  historial: { type: [{ _id: false, modulo: String, activo: Boolean, por: String, fecha: Date }], default: [] }
}, { versionKey: false });
module.exports = mongoose.models.SitioAjuste || mongoose.model('SitioAjuste', esquema);

// Céfiro · Cuándo se pidió cada permiso y qué respondieron. El _id es el número del correo.
'use strict';
const mongoose = require('mongoose');
const s = new mongoose.Schema({ _id: Number, enviado: { type: String, default: '' }, respuesta: { type: String, default: '', maxlength: 300 }, quien: String, actualizado: Date }, { versionKey: false });
module.exports = mongoose.models.CefiroPermiso || mongoose.model('CefiroPermiso', s);

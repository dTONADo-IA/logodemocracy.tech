// Autores independientes · Un libro que publicó su propio autor. Se guarda el texto ya convertido y comprimido, no el archivo original.
'use strict';
const mongoose = require('mongoose');
const s = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  titulo: { type: String, required: true, maxlength: 160 },
  autor: { type: String, required: true, maxlength: 100 },       // nombre o seudónimo con que firma
  resena: { type: String, default: '', maxlength: 900 },
  genero: { type: String, default: 'otro', maxlength: 20 },
  lang: { type: String, default: 'es', maxlength: 2 },
  palabras: { type: Number, default: 0 }, partes: { type: Number, default: 0 },
  buscar: { type: String, default: '' },                          // título y autor sin tildes
  texto: { type: Buffer, default: null },                         // JSON de las partes, con gzip
  huella: { type: String, index: true }, firmas: { type: [String], default: [], index: true },
  portada: { type: Buffer, default: null }, portadaTipo: { type: String, default: '' },
  portadaEstado: { type: String, enum: ['ninguna', 'espera', 'aprobada', 'rechazada'], default: 'ninguna' },
  estado: { type: String, enum: ['revisando', 'publicado', 'espera', 'rechazado', 'oculto', 'retirado'], default: 'revisando', index: true },
  motivo: { type: String, default: '', maxlength: 30 }, nota: { type: String, default: '', maxlength: 400 },
  hallazgos: { type: [mongoose.Schema.Types.Mixed], default: [] },
  fuerte: { type: Boolean, default: false },                      // temas fuertes: se avisa antes de leer
  tutor: { type: Boolean, default: true },                        // el autor permite que el tutor use el texto
  declaro: { version: String, fecha: Date },
  porPersona: { type: Boolean, default: false },                  // una persona del equipo ya lo miró
  denuncias: { type: [mongoose.Schema.Types.Mixed], default: [] }, porMirar: { type: Number, default: 0 },
  creado: { type: Date, default: Date.now }, revisado: { type: Date, default: null }, publicado: { type: Date, default: null }
}, { versionKey: false });
module.exports = mongoose.models.LibroAutor || mongoose.model('LibroAutor', s);

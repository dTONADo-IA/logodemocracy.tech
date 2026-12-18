// Votaciones de Ágora (simple y cuadrática).
//
// Voto secreto con comprobante:
//   Participacion → QUIÉN votó (solo para impedir que alguien vote dos veces).
//   Papeleta      → QUÉ se votó, sin nombre, con un identificador aleatorio y sin
//                   marcas de tiempo, para que no se pueda cruzar con la participación.
//   Cada papeleta guarda el hash del comprobante que recibe la persona: con él puede
//   verificar después que su voto está en el conteo publicado.
'use strict';
const crypto = require('crypto');
const mongoose = require('mongoose');
const { modelo } = require('../../config/comunidadDb');
const { Schema } = mongoose;
const Id = Schema.Types.ObjectId;

const opcionSchema = new Schema({
  id: { type: String, required: true },
  texto: { type: String, required: true, trim: true, maxlength: 240 },
  propuestaId: { type: Id, default: null }
}, { _id: false });

const votacionSchema = new Schema({
  espacioId: { type: Id, required: true, index: true },
  asuntoId: { type: Id, default: null, index: true },
  titulo: { type: String, required: true, trim: true, maxlength: 160 },
  pregunta: { type: String, required: true, trim: true, maxlength: 600 },
  metodo: { type: String, enum: ['simple', 'cuadratica'], required: true },
  opciones: { type: [opcionSchema], validate: v => Array.isArray(v) && v.length >= 2 && v.length <= 12 },
  creditos: { type: Number, default: 100, min: 1, max: 10000 },
  maxVotosPorOpcion: { type: Number, default: 10, min: 1, max: 100 },
  permiteEnContra: { type: Boolean, default: false },
  requiereMembresiaPrevia: { type: Boolean, default: true },
  abre: { type: Date, required: true },
  cierra: { type: Date, required: true },
  estado: { type: String, enum: ['programada', 'cerrada', 'anulada'], default: 'programada' },
  anulacion: { motivo: { type: String, maxlength: 600 }, por: { type: Id }, porNombre: String, fecha: Date },
  // Siempre visible: una votación comunitaria expresa preferencias, no reemplaza
  // las competencias legales de autoridades u órganos públicos.
  alcance: { type: String, trim: true, maxlength: 600 },
  reglasTexto: { type: String, trim: true, maxlength: 3000, default: '' },
  creadaPor: { userId: { type: Id, required: true }, nombre: String },
  participantes: { type: Number, default: 0 },
  resultado: { type: Schema.Types.Mixed, default: null }
}, { timestamps: true });

// _id aleatorio (no ObjectId): un ObjectId lleva la hora de creación y permitiría
// cruzar la participación con el momento en que entró una papeleta.
const participacionSchema = new Schema({
  _id: { type: String, default: () => crypto.randomBytes(12).toString('hex') },
  votacionId: { type: Id, required: true },
  userId: { type: Id, required: true }
}, { timestamps: false, versionKey: false });
participacionSchema.index({ votacionId: 1, userId: 1 }, { unique: true });

const papeletaSchema = new Schema({
  _id: { type: String, default: () => crypto.randomBytes(12).toString('hex') },
  votacionId: { type: Id, required: true, index: true },
  asignacion: [{ opcionId: { type: String, required: true }, votos: { type: Number, required: true }, _id: false }],
  costo: { type: Number, required: true },
  reciboHash: { type: String, required: true, unique: true }
}, { timestamps: false, versionKey: false });

module.exports = {
  Votacion: modelo('Votacion', votacionSchema),
  Participacion: modelo('Participacion', participacionSchema),
  Papeleta: modelo('Papeleta', papeletaSchema)
};

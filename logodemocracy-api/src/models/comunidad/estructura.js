// Estructura comunitaria compartida por Ágora y la futura red social.
//   Espacio     → una comunidad territorial (comuna, barrio, villa…)
//   Membresia   → una persona en un espacio, con su rol comunitario
//   Organizacion→ municipalidad, organización comunitaria, fundación, empresa…
//   Credencial  → permiso de una persona para actuar en nombre de una organización
//
// Regla de diseño: una credencial institucional NUNCA da poder de moderación ni
// de coordinación. Ese poder solo viene de la membresía comunitaria.
'use strict';
const mongoose = require('mongoose');
const { modelo } = require('../../config/comunidadDb');
const { Schema } = mongoose;
const Id = Schema.Types.ObjectId;

const espacioSchema = new Schema({
  nombre: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 80 },
  territorio: { type: String, trim: true, maxlength: 160, default: '' },
  descripcion: { type: String, trim: true, maxlength: 1200, default: '' },
  // Reglas de convivencia públicas: se muestran antes de participar.
  reglas: { type: String, trim: true, maxlength: 6000, default: '' },
  estado: { type: String, enum: ['activo', 'archivado'], default: 'activo', index: true },
  creadoPor: { type: Id, required: true }
}, { timestamps: true });

const membresiaSchema = new Schema({
  espacioId: { type: Id, required: true, index: true },
  userId: { type: Id, required: true, index: true },
  nombre: { type: String, trim: true, maxlength: 80 },
  rol: { type: String, enum: ['miembro', 'moderador', 'coordinador'], default: 'miembro' },
  // Cómo obtuvo el rol: queda a la vista para que la comunidad lo sepa.
  origenRol: { type: String, trim: true, maxlength: 200, default: 'se unió al espacio' },
  estado: { type: String, enum: ['activa', 'suspendida', 'retirada'], default: 'activa' },
  suspension: {
    motivo: { type: String, maxlength: 600 },
    hasta: { type: Date },
    por: { type: Id }
  }
}, { timestamps: true });
membresiaSchema.index({ espacioId: 1, userId: 1 }, { unique: true });

const organizacionSchema = new Schema({
  nombre: { type: String, required: true, trim: true, maxlength: 160 },
  tipo: { type: String, enum: ['municipalidad', 'comunitaria', 'fundacion', 'empresa', 'publica', 'otra'], required: true },
  // Espacios en los que puede actuar (vacío = ninguno todavía).
  espacios: [{ type: Id }],
  verificada: { type: Boolean, default: false },
  verificacion: {
    por: { type: Id },
    fecha: { type: Date },
    nota: { type: String, maxlength: 600 }
  }
}, { timestamps: true });

const credencialSchema = new Schema({
  organizacionId: { type: Id, required: true, index: true },
  userId: { type: Id, required: true, index: true },
  cargo: { type: String, trim: true, maxlength: 120, default: '' },
  // publicar: informar · responder: respuestas oficiales · comprometer: registrar compromisos
  permisos: [{ type: String, enum: ['publicar', 'responder', 'comprometer'] }],
  otorgadaPor: { type: Id, required: true },
  vigenteHasta: { type: Date, default: null },
  revocada: { type: Boolean, default: false },
  revocacion: { por: { type: Id }, fecha: { type: Date }, motivo: { type: String, maxlength: 400 } }
}, { timestamps: true });
credencialSchema.index({ organizacionId: 1, userId: 1 }, { unique: true });

module.exports = {
  Espacio: modelo('Espacio', espacioSchema),
  Membresia: modelo('Membresia', membresiaSchema),
  Organizacion: modelo('Organizacion', organizacionSchema),
  Credencial: modelo('Credencial', credencialSchema)
};

// Municipal: problemas del barrio y preguntas al municipio. Viven en la base "ld_comunidad".
'use strict';
const mongoose = require('mongoose');
const { modelo } = require('../../config/comunidadDb');
const { Schema } = mongoose;
const M = Schema.Types.Mixed;

const comunaSchema = new Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
  autoridades: { type: [String], default: [] }        // cuentas que responden por el municipio
}, { versionKey: false });

const casoSchema = new Schema({
  comuna: { type: String, required: true },
  numero: { type: Number, required: true },
  clase: { type: String, enum: ['problema', 'pregunta'], required: true },
  tema: { type: String, default: null },
  sector: { type: String, default: null },
  texto: { type: String, required: true, maxlength: 1000 },
  canal: { type: String, enum: ['app', 'telefono', 'presencial'], default: 'app' },
  autor: { type: String, default: null },             // cuenta que lo envió: nunca sale del servidor
  nombre: { type: String, default: null },            // solo si la persona autorizó mostrarlo al municipio
  estado: { type: String, enum: ['recibido', 'revision', 'respondido', 'resuelto', 'reabierto'], default: 'recibido' },
  respuestas: { type: [M], default: [] },             // { texto, fecha }: solo se agregan
  retiro: { type: M, default: null },                 // { motivo, fecha }: lo hace el equipo de LogoDemocracy
  ejemplo: { type: Boolean, default: false },
  fecha: { type: Date, default: () => new Date() },
  desde: { type: Date, default: () => new Date() }    // desde cuándo espera respuesta
}, { versionKey: false, minimize: false });
casoSchema.index({ comuna: 1, numero: 1 }, { unique: true });

module.exports = { Comuna: modelo('MuniComuna', comunaSchema), Caso: modelo('MuniCaso', casoSchema) };

// Ágora: el ciclo PROBLEMA → CONVERSACIÓN → DEBATE → PROPUESTAS → PARTICIPACIÓN → SEGUIMIENTO.
'use strict';
const mongoose = require('mongoose');
const { modelo } = require('../../config/comunidadDb');
const { Schema } = mongoose;
const Id = Schema.Types.ObjectId;

// Quién escribió algo. Si actúa en nombre de una organización, se guarda también
// la persona real detrás (trazabilidad institucional).
const autorSchema = new Schema({
  userId: { type: Id, required: true },
  nombre: { type: String, trim: true, maxlength: 80 },
  organizacion: {
    id: { type: Id },
    nombre: { type: String, maxlength: 160 },
    tipo: { type: String, maxlength: 40 }
  }
}, { _id: false });

const fuenteSchema = new Schema({
  titulo: { type: String, trim: true, maxlength: 200 },
  url: { type: String, trim: true, maxlength: 600 }
}, { _id: false });

// Estado de moderación: ocultar no es borrar. Siempre con motivo y regla.
const visibilidadSchema = new Schema({
  estado: { type: String, enum: ['visible', 'oculta'], default: 'visible' },
  motivo: { type: String, maxlength: 600 },
  regla: { type: String, maxlength: 200 },
  por: { type: Id },
  fecha: { type: Date }
}, { _id: false });

const ETAPAS = ['conversacion', 'debate', 'propuestas', 'participacion', 'seguimiento', 'cerrado'];

const asuntoSchema = new Schema({
  espacioId: { type: Id, required: true, index: true },
  titulo: { type: String, required: true, trim: true, maxlength: 160 },
  descripcion: { type: String, required: true, trim: true, maxlength: 4000 },
  contexto: { type: String, trim: true, maxlength: 4000, default: '' },
  categoria: { type: String, trim: true, maxlength: 60, default: 'otro' },
  autor: { type: autorSchema, required: true },
  etapa: { type: String, enum: ETAPAS, default: 'conversacion', index: true },
  historialEtapas: [{
    de: String, a: String, motivo: { type: String, maxlength: 400 },
    por: { type: Id }, porNombre: String, fecha: { type: Date, default: Date.now }
  }],
  fuentes: [fuenteSchema],
  contadores: {
    intervenciones: { type: Number, default: 0 },
    propuestas: { type: Number, default: 0 },
    seguidores: { type: Number, default: 0 }
  },
  visibilidad: { type: visibilidadSchema, default: () => ({}) },
  actividadAt: { type: Date, default: Date.now, index: true }
}, { timestamps: true });
asuntoSchema.index({ espacioId: 1, actividadAt: -1 });

const seguidorSchema = new Schema({
  asuntoId: { type: Id, required: true },
  userId: { type: Id, required: true, index: true }
}, { timestamps: true });
seguidorSchema.index({ asuntoId: 1, userId: 1 }, { unique: true });

// Una intervención es una pieza tipada: el sistema no trata igual una opinión que
// una evidencia. La respuesta institucional es también un tipo, firmado por la
// organización y por la persona que la escribe.
const TIPOS_INTERVENCION = ['opinion', 'pregunta', 'experiencia', 'argumento_favor', 'argumento_contra', 'evidencia', 'respuesta', 'respuesta_institucional'];
const intervencionSchema = new Schema({
  asuntoId: { type: Id, required: true, index: true },
  espacioId: { type: Id, required: true },
  espacio: { type: String, enum: ['conversacion', 'debate'], required: true },
  tipo: { type: String, enum: TIPOS_INTERVENCION, required: true },
  // Para argumentos: a qué posición o propuesta apuntan (opcional).
  posicion: { type: String, trim: true, maxlength: 160, default: '' },
  texto: { type: String, required: true, trim: true, maxlength: 3000 },
  fuentes: [fuenteSchema],
  respondeA: { type: Id, default: null },
  autor: { type: autorSchema, required: true },
  editada: { type: Boolean, default: false },
  visibilidad: { type: visibilidadSchema, default: () => ({}) }
}, { timestamps: true });
intervencionSchema.index({ asuntoId: 1, espacio: 1, createdAt: 1 });

const ESTADOS_PROPUESTA = ['borrador', 'abierta', 'congelada', 'presentada', 'retirada'];
const propuestaSchema = new Schema({
  asuntoId: { type: Id, required: true, index: true },
  espacioId: { type: Id, required: true },
  titulo: { type: String, required: true, trim: true, maxlength: 160 },
  texto: { type: String, required: true, trim: true, maxlength: 8000 },
  version: { type: Number, default: 1 },
  estado: { type: String, enum: ESTADOS_PROPUESTA, default: 'abierta' },
  autor: { type: autorSchema, required: true },
  // Quienes pueden editarla (elaboración colectiva). Incluye al autor.
  coautores: [{ userId: { type: Id }, nombre: String, _id: false }],
  apoyos: { type: Number, default: 0 },
  presentadaA: { type: String, trim: true, maxlength: 200, default: '' },
  visibilidad: { type: visibilidadSchema, default: () => ({}) }
}, { timestamps: true });

// Historial completo: cada cambio guarda el texto entero, quién y por qué.
const versionSchema = new Schema({
  propuestaId: { type: Id, required: true, index: true },
  numero: { type: Number, required: true },
  titulo: { type: String, maxlength: 160 },
  texto: { type: String, required: true, maxlength: 8000 },
  resumenCambio: { type: String, trim: true, maxlength: 400, default: '' },
  autor: { type: autorSchema, required: true }
}, { timestamps: true });
versionSchema.index({ propuestaId: 1, numero: 1 }, { unique: true });

const apoyoSchema = new Schema({
  propuestaId: { type: Id, required: true },
  userId: { type: Id, required: true }
}, { timestamps: true });
apoyoSchema.index({ propuestaId: 1, userId: 1 }, { unique: true });

// Síntesis del debate: la escribe la coordinación. Si nace de un borrador de IA,
// queda marcado y solo se publica cuando una persona lo revisa.
const sintesisSchema = new Schema({
  asuntoId: { type: Id, required: true, index: true },
  numero: { type: Number, required: true },
  acuerdos: [{ type: String, maxlength: 600 }],
  desacuerdos: [{ type: String, maxlength: 600 }],
  preguntasAbiertas: [{ type: String, maxlength: 600 }],
  texto: { type: String, trim: true, maxlength: 4000, default: '' },
  origen: { type: String, enum: ['humana', 'ia_revisada'], default: 'humana' },
  modeloIA: { type: String, maxlength: 80 },
  estado: { type: String, enum: ['borrador', 'publicada'], default: 'borrador' },
  autor: { type: autorSchema, required: true },
  correcciones: [{ texto: { type: String, maxlength: 1000 }, autor: autorSchema, fecha: { type: Date, default: Date.now } }]
}, { timestamps: true });
sintesisSchema.index({ asuntoId: 1, numero: 1 }, { unique: true });

const ESTADOS_COMPROMISO = ['anunciado', 'en_curso', 'cumplido', 'parcial', 'incumplido', 'reformulado'];
const compromisoSchema = new Schema({
  asuntoId: { type: Id, required: true, index: true },
  espacioId: { type: Id, required: true },
  propuestaId: { type: Id, default: null },
  organizacion: { id: { type: Id, required: true }, nombre: String, tipo: String },
  descripcion: { type: String, required: true, trim: true, maxlength: 2000 },
  responsable: { type: String, trim: true, maxlength: 160, default: '' },
  fechaComprometida: { type: Date, default: null },
  estado: { type: String, enum: ESTADOS_COMPROMISO, default: 'anunciado' },
  autor: { type: autorSchema, required: true },
  actualizaciones: [{
    texto: { type: String, maxlength: 2000 },
    estado: { type: String, enum: ESTADOS_COMPROMISO.concat(['']), default: '' },
    evidencias: [fuenteSchema],
    // institucional: la organización informa · comunitaria: la comunidad observa
    origen: { type: String, enum: ['institucional', 'comunitaria'], required: true },
    autor: autorSchema,
    fecha: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

const reporteSchema = new Schema({
  espacioId: { type: Id, required: true, index: true },
  objetoTipo: { type: String, enum: ['asunto', 'intervencion', 'propuesta'], required: true },
  objetoId: { type: Id, required: true },
  motivo: { type: String, enum: ['acoso', 'amenaza', 'suplantacion', 'spam', 'datos_personales', 'discriminacion', 'ilegal', 'otro'], required: true },
  detalle: { type: String, trim: true, maxlength: 1000, default: '' },
  reportante: { type: Id, required: true },
  estado: { type: String, enum: ['pendiente', 'resuelto'], default: 'pendiente', index: true },
  decision: {
    accion: { type: String, enum: ['ninguna', 'ocultar', 'advertir'] },
    motivo: { type: String, maxlength: 600 },
    regla: { type: String, maxlength: 200 },
    por: { type: Id }, porNombre: String, fecha: Date
  },
  apelacion: {
    texto: { type: String, maxlength: 1000 },
    fecha: Date,
    resultado: { type: String, enum: ['', 'mantenida', 'revertida'], default: '' },
    motivo: { type: String, maxlength: 600 },
    por: { type: Id }, porNombre: String, resueltaAt: Date
  }
}, { timestamps: true });
reporteSchema.index({ objetoId: 1, reportante: 1 }, { unique: true });

module.exports = {
  ETAPAS, TIPOS_INTERVENCION, ESTADOS_PROPUESTA, ESTADOS_COMPROMISO,
  Asunto: modelo('Asunto', asuntoSchema),
  SeguidorAsunto: modelo('SeguidorAsunto', seguidorSchema),
  Intervencion: modelo('Intervencion', intervencionSchema),
  Propuesta: modelo('Propuesta', propuestaSchema),
  VersionPropuesta: modelo('VersionPropuesta', versionSchema),
  ApoyoPropuesta: modelo('ApoyoPropuesta', apoyoSchema),
  Sintesis: modelo('Sintesis', sintesisSchema),
  Compromiso: modelo('Compromiso', compromisoSchema),
  Reporte: modelo('Reporte', reporteSchema)
};

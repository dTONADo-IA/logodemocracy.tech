// logodemocracy-api/src/models/LearningEvidence.js
//
// Unidad de evidencia de aprendizaje (contrato hipotesis-aprendizaje v1).
//
// Cada cosa observable que hace una persona y que puede informar su
// hipótesis de aprendizaje se guarda como UNA evidencia. Todos los
// módulos (Microtests, tutor en la Academia y, más adelante, historietas,
// "En qué se parece" o matemáticas) escriben en este mismo formato.
//
// La hipótesis NO se guarda: se recalcula siempre desde la evidencia con
// una regla determinista (hypothesisEngine.js). Por eso, si la persona
// borra una evidencia, su hipótesis cambia en consecuencia.

'use strict';

const mongoose = require('mongoose');

const learningEvidenceSchema = new mongoose.Schema({
  // Dueño: usuario autenticado o sesión de invitado.
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true,
    default: null
  },
  sessionId: {
    type: String,
    index: true,
    default: null
  },

  // Quién produjo la evidencia.
  source: {
    type: String,
    enum: ['microtest', 'tutor', 'persona', 'principia', 'parecido', 'lectura', 'clio', 'viaje', 'ciclo', 'agora', 'cefiro'],
    required: true
  },

  // Qué tipo de observación es.
  kind: {
    type: String,
    enum: [
      'microtest_resultado',
      'tutor_interaccion',
      'tutor_reformulacion',
      'cuestionamiento',
      'cuestionamiento_retirado',
      'matematica_diagnostico',
      'matematica_ejercicio',
      'matematica_autoexplicacion',
      'curiosidad_historia',
      'parecido_comparacion',
      'parecido_formulacion',
      'lectura_sesion',
      'lectura_reflexion',
      'clio_revision',
      'cefiro_lados',
      'clio_forma',
      'viaje_problema',
      'viaje_palabra',
      'ciclo_anticipa',
      'ciclo_cotejo',
      'ciclo_gesto',
      'ciclo_retoma',
      'agora_reformulacion'
    ],
    required: true
  },

  // Dónde ocurrió: módulo, documento, fragmento.
  context: {
    module: { type: String, default: null },        // 'academia', 'microtests', ...
    documentId: { type: String, default: null },    // archivo del documento
    documentTitle: { type: String, default: null },
    libraryId: { type: String, default: null },     // curso personal, si aplica
    fragment: { type: String, default: null },      // fragmento seleccionado (recortado)
    episodeId: { type: String, default: null }      // episodio de comprensión
  },

  // Qué se observó. Su forma depende de "kind" (ver contrato).
  observation: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },

  // Nivel de ayuda recibido en esta interacción (0-3) o null.
  help_level: {
    type: Number,
    min: 0,
    max: 3,
    default: null
  },

  // Tipo de ayuda pedida (coincide con los indicadores de la Brújula).
  help_type: {
    type: String,
    enum: ['ejemplo', 'principio', 'analogia', 'secuencia', null],
    default: null
  },

  // Quién interpretó la observación y con qué versión de regla.
  judge: {
    type: String,
    enum: ['regla', 'ia', 'persona'],
    default: 'regla'
  },
  rule_version: {
    type: String,
    default: null
  },

  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
});

learningEvidenceSchema.index({ userId: 1, createdAt: -1 });
learningEvidenceSchema.index({ sessionId: 1, createdAt: -1 });

module.exports =
  mongoose.models.LearningEvidence ||
  mongoose.model('LearningEvidence', learningEvidenceSchema);

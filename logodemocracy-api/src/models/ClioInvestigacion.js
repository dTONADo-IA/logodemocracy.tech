// Clío · Investigación de una persona sobre un proyecto de ley (con boletín) o sobre un tema (sin boletín, con guía).
// Estados: borrador → en_revision → publicada | devuelta (→ borrador al editar).
// borrador | devuelta → cerrada: la persona la da por terminada sin publicarla; puede reabrirla (→ borrador).
'use strict';
const mongoose = require('mongoose');

const pistaSchema = new mongoose.Schema({
  ref: { type: String, required: true },          // id del hito, votación, patrón u opacidad
  tipo: { type: String, enum: ['hito', 'votacion', 'patron', 'opacidad'], required: true },
  capa: { type: String, enum: ['HECHO', 'PATRON', 'OPACIDAD'], required: true },
  titulo: { type: String, maxlength: 400 },
  detalle: { type: String, maxlength: 800 },
  fecha: { type: String, default: null },
  url: { type: String, maxlength: 600, default: null },
  comentario: { type: String, maxlength: 1500, default: '' }
}, { _id: false });

const notaSchema = new mongoose.Schema({
  id: { type: String, required: true },
  capa: { type: String, enum: ['HECHO', 'HIPOTESIS', 'PREGUNTA'], required: true },
  texto: { type: String, maxlength: 2000, required: true },
  url: { type: String, maxlength: 600, default: null },        // obligatoria en HECHO
  fuente: { type: String, maxlength: 200, default: null },     // medio o institución
  fecha_fuente: { type: String, maxlength: 10, default: null }, // AAAA-MM-DD: fecha del documento citado (p. ej. publicación de la noticia)
  tipo_fecha: { type: String, maxlength: 30, default: null },    // 'publicacion' o 'registro_gdelt'
  contraste: { type: String, maxlength: 1000, default: null }, // obligatoria en HIPOTESIS
  pregunta_id: { type: String, maxlength: 20, default: null },  // pregunta de la guía a la que responde
  postura: { type: String, enum: ['favor', 'contra', null], default: null },   // respecto de la hipótesis, según la persona
  origen: { type: String, enum: ['documento', null], default: null },   // cita de un documento propio: no va a la IA sin permiso ni cuenta como fuente pública
  creada: { type: Date, default: Date.now }
}, { _id: false });

const clioInvestigacionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  autorNombre: { type: String, maxlength: 120 },
  boletin: { type: String, default: null, index: true },       // null: la investigación parte de una pregunta, no de una ley
  guia: { type: mongoose.Schema.Types.Mixed, default: null },  // inquietud, palabras para buscar y preguntas con sus fuentes (ver services/clio/guia.js)
  pais: { type: String, maxlength: 2, default: 'CL', index: true },   // país que se investiga (assets/js/clio-paises.js); una ley es siempre de Chile
  tituloProyecto: { type: String, maxlength: 600 },
  titulo: { type: String, maxlength: 160, default: '' },       // titular de la investigación
  pregunta: { type: String, maxlength: 400, default: '' },     // pregunta gancho
  conclusion: { type: String, maxlength: 4000, default: '' },
  pistas: { type: [pistaSchema], default: [] },
  notas: { type: [notaSchema], default: [] },
  estado: { type: String, enum: ['borrador', 'en_revision', 'publicada', 'devuelta', 'cerrada'], default: 'borrador', index: true },
  revision: {
    revisorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    comentario: { type: String, maxlength: 2000, default: '' },
    fecha: { type: Date, default: null }
  },
  senado: { type: mongoose.Schema.Types.Mixed, default: null },   // lo que la persona copió desde senado.cl
  config: { type: mongoose.Schema.Types.Mixed, default: null },   // banco de trabajo: receta, herramientas y preguntas guía
  chat: { type: [{ rol: { type: String, enum: ['persona', 'ia'] }, texto: { type: String, maxlength: 1500 }, propuesta: mongoose.Schema.Types.Mixed, fecha: { type: Date, default: Date.now } }], default: [] },   // conversación con el asistente (últimos 30)
  snapshot: { type: mongoose.Schema.Types.Mixed, default: null }, // expediente al enviar (reproducibilidad)
  analisis: { type: mongoose.Schema.Types.Mixed, default: null }, // último análisis de la IA sobre lo reunido (ver services/clio/analisis.js); solo lo ve su autor
  hash: { type: String, default: null },
  enviadaAt: { type: Date, default: null },
  cerradaAt: { type: Date, default: null },
  publicadaAt: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.models.ClioInvestigacion || mongoose.model('ClioInvestigacion', clioInvestigacionSchema);

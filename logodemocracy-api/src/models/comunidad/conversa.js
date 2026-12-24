// Modelos de Ágora (conversaciones por valores). Viven en la base "ld_comunidad".
'use strict';
const crypto = require('crypto');
const mongoose = require('mongoose');
const { modelo } = require('../../config/comunidadDb');
const { Schema } = mongoose;
const M = Schema.Types.Mixed;
const idAzar = () => crypto.randomBytes(12).toString('hex');
const DIAS = 86400000;

// Persona en Ágora. No se lee ningún documento de identidad.
//   Adultos: declaran tener 18 años o más (queda registrada la fecha y el texto aceptado).
//   Adolescentes: entran solo con un código entregado por un colegio inscrito y aprobado.
const personaSchema = new Schema({
  userId: { type: String, required: true, unique: true },
  verif: {
    estado: { type: String, enum: ['ninguna', 'aprobada', 'revocada'], default: 'ninguna' },
    grupo: { type: String, enum: ['adulto', 'adolescente', null], default: null },
    pais: { type: String, default: null },          // código de 3 letras (declarado o el del colegio)
    modo: { type: String, enum: ['declaracion', 'colegio', 'prueba', null], default: null },
    colegioId: { type: String, default: null },
    codigoId: { type: String, default: null },
    textoDeclaracion: { type: String, default: null },
    fecha: { type: Date, default: null },
    vence: { type: Date, default: null },            // los adolescentes renuevan con un código nuevo cada año
    motivo: { type: String, default: null },
    adultoDesde: { type: Date, default: null },     // ya se declaró adulta alguna vez: nunca entra al espacio de adolescentes
    mayorDesde: { type: Date, default: null }       // adolescentes: desde cuándo puede usar el espacio de adultos
  },
  respuestas: { type: [Number], default: [] },
  perfil: { type: M, default: null },
  suspendida: { type: Boolean, default: false },
  motivoSuspension: { type: String, default: null }
}, { timestamps: true, versionKey: false, minimize: false });

// Colegios inscritos. Un adulto responsable pide la inscripción; el equipo la aprueba.
const colegioSchema = new Schema({
  nombre: { type: String, required: true },
  rbd: { type: String, default: null },               // Rol Base de Datos del Mineduc (o el código oficial del país)
  pais: { type: String, required: true },
  ciudad: { type: String, default: null },
  responsableUserId: { type: String, required: true, index: true },
  responsable: { type: M, default: null },           // { nombre, cargo, correo }
  estudiantesEstimados: { type: Number, default: null },
  estado: { type: String, enum: ['pendiente', 'aprobado', 'rechazado', 'suspendido'], default: 'pendiente' },
  nota: { type: String, default: null },
  aceptoCompromisos: { type: Date, default: null },
  revisadoPor: { type: String, default: null }
}, { timestamps: true, versionKey: false, minimize: false });

// Códigos de curso que el colegio entrega a sus estudiantes. Solo se guarda su huella.
const codigoSchema = new Schema({
  colegioId: { type: String, required: true, index: true },
  huella: { type: String, required: true, unique: true },
  pista: { type: String, required: true },           // últimos 4 caracteres, para reconocerlo en el panel
  etiqueta: { type: String, default: '' },           // ej. "3° medio B"
  maxUsos: { type: Number, default: 40 },
  usos: { type: Number, default: 0 },
  vence: { type: Date, required: true },
  activo: { type: Boolean, default: true },
  creadoPor: { type: String, default: null },
  creado: { type: Date, default: () => new Date() }
}, { versionKey: false });

// Persona esperando pareja (una fila por persona como máximo).
const esperaSchema = new Schema({
  userId: { type: String, required: true, unique: true },
  grupo: { type: String, required: true },
  prueba: { type: Boolean, default: false },
  pais: { type: String, default: null },
  paisPref: { type: String, default: null },
  modo: { type: String, enum: ['afin', 'distinto', 'sorpresa'], required: true },
  temaClave: { type: String, required: true },
  temaTexto: { type: String, required: true },
  propio: { type: Boolean, default: false },       // tema propio (mesa abierta), solo adultos
  postura: { type: String, default: '' },
  reconstruccion: { type: M, default: null },
  perfil: { type: M, default: null },
  termAntes: { type: Number, default: null },
  encuentroId: { type: String, default: null },
  ronda: { type: Number, default: null },
  desde: { type: Date, default: () => new Date() },
  visto: { type: Date, default: () => new Date() },
  estado: { type: String, enum: ['esperando', 'emparejada'], default: 'esperando' },
  conversacionId: { type: String, default: null }
}, { versionKey: false, minimize: false });

// Una conversación única y anónima entre dos personas.
const participanteSchema = new Schema({
  userId: { type: String, required: true },
  alias: { type: String, required: true },
  pais: { type: String, default: null },
  postura: { type: String, default: '' },
  reconstruccion: { type: M, default: null },
  valoresTop: { type: [String], default: [] },
  acepto: { type: Boolean, default: false },
  visto: { type: Date, default: null },
  termAntes: { type: Number, default: null },
  cierre: { type: M, default: null },               // { steelman, termDespues, meHizoPensar, fecha }
  fidelidad: { type: Number, default: null },       // cuán fiel le pareció a ESTA persona el resumen que hizo la otra
  salio: { type: Boolean, default: false }
}, { _id: false, minimize: false });

const conversacionSchema = new Schema({
  usuarios: { type: [String], default: [] },
  participantes: { type: [participanteSchema], default: [] },
  grupo: { type: String, required: true },
  prueba: { type: Boolean, default: false },
  tema: { type: String, required: true },
  relacion: { type: String, enum: ['afin', 'distinto'], required: true },
  cercania: { type: Number, default: null },
  encuentroId: { type: String, default: null },
  ronda: { type: Number, default: null },
  estado: { type: String, enum: ['acuerdos', 'activa', 'pausada', 'cierre', 'terminada', 'cancelada'], default: 'acuerdos' },
  seq: { type: Number, default: 0 },
  revisadaHasta: { type: Number, default: 0 },
  avisosFiltro: { type: [Number], default: [0, 0] },
  pausa: { type: M, default: null },
  creada: { type: Date, default: () => new Date() },
  inicio: { type: Date, default: null },
  termina: { type: Date, default: null },
  limiteRonda: { type: Date, default: null },
  cerrada: { type: Date, default: null }
}, { versionKey: false, minimize: false });

// Grupo de 3 a 5 personas adultas (función «agora-grupos»). Sus mensajes viven en AgoraMensaje.
// participantes[i] corresponde a usuarios[i]; nadie se quita de la lista, se marca salio.
const circuloSchema = new Schema({
  usuarios: { type: [String], default: [], index: true },
  participantes: { type: [M], default: [] },        // { userId, alias, pais, visto, salio, expulsado, avisos, cierre }
  activos: { type: Number, default: 0 },
  grupo: { type: String, enum: ['adulto'], default: 'adulto' },
  prueba: { type: Boolean, default: false },
  tema: { type: String, required: true },
  temaClave: { type: String, required: true },
  estado: { type: String, enum: ['reuniendo', 'activa', 'pausada', 'cierre', 'terminada', 'cancelada'], default: 'reuniendo' },
  seq: { type: Number, default: 0 },
  revisadaHasta: { type: Number, default: 0 },
  mapa: { type: M, default: null },
  mapas: { type: Number, default: 0 },
  pausa: { type: M, default: null },
  listoDesde: { type: Date, default: null },
  creada: { type: Date, default: () => new Date() },
  inicio: { type: Date, default: null },
  termina: { type: Date, default: null },
  cerrada: { type: Date, default: null }
}, { versionKey: false, minimize: false });
circuloSchema.index({ estado: 1, temaClave: 1 });
// Mensajes: se borran solos a los 30 días, salvo los de conversaciones con alerta (180 días).
const mensajeSchema = new Schema({
  conversacionId: { type: String, required: true, index: true },
  seq: { type: Number, required: true },
  de: { type: Number, required: true },              // 0, 1 o -1 (sistema)
  tipo: { type: String, enum: ['mensaje', 'reformulacion', 'precision', 'sistema'], required: true },
  texto: { type: String, required: true, maxlength: 2000 },
  refSeq: { type: Number, default: null },
  entiendo: { type: String, maxlength: 1000 },       // en grupos: qué entendió de refSeq antes de responder
  estado: { type: String, enum: ['pendiente', 'confirmada', 'precisada', null], default: null },
  fecha: { type: Date, default: () => new Date() },
  expira: { type: Date, default: () => new Date(Date.now() + 30 * DIAS) }
}, { versionKey: false });
mensajeSchema.index({ conversacionId: 1, seq: 1 }, { unique: true });
mensajeSchema.index({ expira: 1 }, { expireAfterSeconds: 0 });

// Recuerda qué pares ya conversaron, para que nunca vuelvan a coincidir.
const parSchema = new Schema({
  clave: { type: String, required: true, unique: true },
  a: { type: String, required: true, index: true },
  b: { type: String, required: true, index: true },
  fecha: { type: Date, default: () => new Date() }
}, { versionKey: false });

// Alertas para el equipo humano de moderación (IA, filtros y reportes).
const alertaSchema = new Schema({
  conversacionId: { type: String, required: true, index: true },
  grupo: { type: String, default: null },
  tipo: { type: String, enum: ['ia', 'filtro', 'reporte'], required: true },
  categoria: { type: String, default: 'otro' },
  explicacion: { type: String, default: '' },
  quien: { type: Number, default: null },            // índice del participante señalado
  usuario: { type: String, default: null, index: true }, // cuenta señalada (solo la ve el equipo)
  reporta: { type: Number, default: null },
  estado: { type: String, enum: ['abierta', 'resuelta'], default: 'abierta' },
  resolucion: { type: String, default: null },
  resueltaPor: { type: String, default: null },
  fecha: { type: Date, default: () => new Date() }
}, { versionKey: false, minimize: false });

// Inscripción a un encuentro diario.
const inscripcionSchema = new Schema({
  encuentroId: { type: String, required: true },
  userId: { type: String, required: true },
  modo: { type: String, enum: ['afin', 'distinto', 'sorpresa'], default: 'sorpresa' },
  fecha: { type: Date, default: () => new Date() }
}, { versionKey: false });
inscripcionSchema.index({ encuentroId: 1, userId: 1 }, { unique: true });

// Tema de la semana: candidatos que se votan con votación cuadrática.
// Lo que se vota en la semana S es el tema de la semana S+1.
const temaSchema = new Schema({
  semana: { type: String, required: true },
  grupo: { type: String, enum: ['adulto', 'adolescente'], required: true },
  candidatos: { type: [M], default: [] },           // [{ id, texto }]
  creditos: { type: Number, default: 9 },
  maxVotosPorOpcion: { type: Number, default: 3 },
  estado: { type: String, enum: ['abierta', 'cerrada'], default: 'abierta' },
  cierra: { type: Date, required: true },
  resultado: { type: M, default: null },
  ganador: { type: M, default: null },
  creadoPor: { type: String, default: null }
}, { timestamps: true, versionKey: false, minimize: false });
temaSchema.index({ semana: 1, grupo: 1 }, { unique: true });

// Papeleta anónima (sin usuario ni fecha) y constancia de participación (sin el voto).
const papeletaSchema = new Schema({
  _id: { type: String, default: idAzar },
  temaId: { type: String, required: true, index: true },
  reciboHash: { type: String, required: true, unique: true },
  asignacion: { type: [M], default: [] },
  costo: { type: Number, default: 0 }
}, { versionKey: false });
const participacionSchema = new Schema({
  _id: { type: String, default: idAzar },
  temaId: { type: String, required: true },
  userId: { type: String, required: true }
}, { versionKey: false });
participacionSchema.index({ temaId: 1, userId: 1 }, { unique: true });

module.exports = {
  Persona: modelo('AgoraPersona', personaSchema),
  Colegio: modelo('AgoraColegio', colegioSchema),
  CodigoColegio: modelo('AgoraCodigoColegio', codigoSchema),
  Espera: modelo('AgoraEspera', esperaSchema),
  Conversacion: modelo('AgoraConversacion', conversacionSchema),
  Circulo: modelo('AgoraCirculo', circuloSchema),
  Mensaje: modelo('AgoraMensaje', mensajeSchema),
  Par: modelo('AgoraPar', parSchema),
  Alerta: modelo('AgoraAlerta', alertaSchema),
  Inscripcion: modelo('AgoraInscripcion', inscripcionSchema),
  TemaSemana: modelo('AgoraTemaSemana', temaSchema),
  PapeletaTema: modelo('AgoraPapeletaTema', papeletaSchema),
  ParticipacionTema: modelo('AgoraParticipacionTema', participacionSchema)
};

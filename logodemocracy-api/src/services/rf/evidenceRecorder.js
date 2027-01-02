// logodemocracy-api/src/services/rf/evidenceRecorder.js
//
// Escritura y lectura de evidencia de aprendizaje (contrato hipotesis-aprendizaje v1).
//
// - Registrar evidencia nunca debe romper la experiencia: si falla, se
//   anota en el log (sin contenido de la persona) y la respuesta sigue.
// - El dueño de la evidencia es el usuario autenticado (token) o, si es
//   invitado, su sessionId de plataforma. Nunca un userId que venga en el body.

'use strict';

const mongoose = require('mongoose');
const LearningEvidence = require('../../models/LearningEvidence');
const hypothesisEngine = require('./hypothesisEngine');

const MAX_TEXT = 600;
const MAX_LOAD = 1000;

function clip(value, max) {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  if (!s) return null;
  return s.length > (max || MAX_TEXT) ? s.slice(0, (max || MAX_TEXT) - 1) + '…' : s;
}

function isConnected() {
  return mongoose.connection && mongoose.connection.readyState === 1;
}

/**
 * Resuelve el dueño de la evidencia.
 * @param {object} req - request de Express (usa req.user si existe)
 * @param {string} [sessionId] - sessionId de plataforma del invitado
 * @returns {{userId: *, sessionId: string|null}|null}
 */
function resolveOwner(req, sessionId) {
  if (req && req.user && req.user._id) {
    return { userId: req.user._id, sessionId: null };
  }
  const sid = clip(sessionId, 200);
  if (sid) return { userId: null, sessionId: sid };
  return null;
}

/**
 * Si una persona autenticada todavía trae su sessionId de invitado,
 * su evidencia de invitado pasa a su cuenta. Idempotente.
 */
async function adoptGuestEvidence(req, sessionId) {
  if (!req || !req.user || !req.user._id || !isConnected()) return 0;
  const sid = clip(sessionId, 200);
  if (!sid) return 0;
  try {
    const out = await LearningEvidence.updateMany(
      { sessionId: sid, userId: null },
      { $set: { userId: req.user._id, sessionId: null } }
    );
    return out.modifiedCount || 0;
  } catch (error) {
    console.error('[EVIDENCIA] No se pudo adoptar evidencia de invitado:', error.message);
    return 0;
  }
}

function ownerQuery(owner) {
  if (!owner) return null;
  return owner.userId ? { userId: owner.userId } : { sessionId: owner.sessionId, userId: null };
}

async function record(owner, data) {
  if (!owner || !isConnected()) return null;
  try {
    const doc = await LearningEvidence.create({
      userId: owner.userId || null,
      sessionId: owner.userId ? null : owner.sessionId,
      source: data.source,
      kind: data.kind,
      context: {
        module: data.context && data.context.module || null,
        documentId: clip(data.context && data.context.documentId, 300),
        documentTitle: clip(data.context && data.context.documentTitle, 200),
        libraryId: clip(data.context && data.context.libraryId, 100),
        fragment: clip(data.context && data.context.fragment, 400),
        episodeId: clip(data.context && data.context.episodeId, 100)
      },
      observation: data.observation || {},
      help_level: typeof data.help_level === 'number' ? data.help_level : null,
      help_type: data.help_type || null,
      judge: data.judge || 'regla',
      rule_version: data.rule_version || hypothesisEngine.RULE_VERSION
    });
    return doc;
  } catch (error) {
    console.error('[EVIDENCIA] No se pudo registrar evidencia (' + data.kind + '):', error.message);
    return null;
  }
}

async function load(owner) {
  const query = ownerQuery(owner);
  if (!query || !isConnected()) return [];
  return LearningEvidence.find(query)
    .sort({ createdAt: -1 })
    .limit(MAX_LOAD)
    .lean();
}

async function hypothesisFor(owner) {
  const evidence = await load(owner);
  return hypothesisEngine.build(evidence);
}

/**
 * Descripción en lenguaje simple de una evidencia, para el "expediente"
 * que la persona puede revisar y borrar.
 */
function describe(ev) {
  const o = ev.observation || {};
  const ctx = ev.context || {};
  const doc = ctx.documentTitle ? ' sobre «' + ctx.documentTitle + '»' : '';
  const en = m => require('./ciclo').MODULOS[m] || 'un módulo';
  const TESTS = hypothesisEngine.TESTS;
  const TYPES = hypothesisEngine.DIMENSIONS.entrada_al_contenido.indicadores;

  switch (ev.kind) {
    case 'microtest_resultado':
      return 'Respondiste el microtest «' + ((TESTS[o.testId] && TESTS[o.testId].nombre) || o.testId) + '».';
    case 'tutor_interaccion': {
      const modo = {
        pregunta: 'Preguntaste al tutor',
        pista: 'Pediste una pista',
        apoyo: ev.help_type ? 'Pediste ayuda ' + TYPES[ev.help_type] : 'Pediste ayuda guiada',
        seguimiento: 'Seguiste conversando con el tutor',
        explicacion: 'Pediste una explicación completa'
      }[o.mode] || 'Conversaste con el tutor';
      return modo + doc + '.';
    }
    case 'tutor_reformulacion': {
      const v = { logrado: 'lo lograste', parcial: 'lo lograste en parte', no_logrado: 'todavía no' }[o.verdict] || 'sin veredicto';
      return 'Explicaste una idea con tus palabras' + doc + ': ' + v + ' (según el tutor).';
    }
    case 'matematica_diagnostico': {
      const math = require('./mathHypothesis');
      const base = math.baseFromAttempts(o.intentos);
      const sig = math.CAPS[base + 1];
      return 'Hiciste el diagnóstico de Principia Matemática' +
        (sig ? ': tu punto de partida quedó en «' + sig.titulo + '».' : ': resolviste toda la ruta.');
    }
    case 'matematica_ejercicio': {
      const math = require('./mathHypothesis');
      const como = ['sin ayuda', 'con una pista o un segundo intento', 'con varias pistas o intentos', 'después de ver la solución'][math.helpLevel(o)];
      return (o.ok ? 'Resolviste un ejercicio de «' + math.titulo(o.cap) + '» ' + como
        : 'Un ejercicio de «' + math.titulo(o.cap) + '» no salió; viste la solución') + ' (Principia).';
    }
    case 'matematica_autoexplicacion':
      return 'Explicaste con tus palabras una idea matemática en Principia.';
    case 'curiosidad_historia':
      return 'Completaste la etapa ' + (require('./curiosityHypothesis').ETAPAS.indexOf(o.etapa) + 1) + ' de la Historia de los números (Principia).';
    case 'parecido_comparacion': {
      const N = { 1: 'superficie', 2: 'estructura', 3: 'pauta que conecta' };
      return 'Comparaste «' + (o.a || '') + '» con «' + (o.b || '') + '» en ¿En qué se parece?' +
        (N[o.nivel_intuicion] ? ' Tu intuición inicial estaba en el nivel ' + o.nivel_intuicion + ' (' + N[o.nivel_intuicion] + ').' : '');
    }
    case 'parecido_formulacion': {
      const N = { 1: 'superficie', 2: 'estructura', 3: 'pauta que conecta' };
      return 'Formulaste con tus palabras qué conecta a «' + (o.a || '') + '» y «' + (o.b || '') + '»' +
        (N[o.nivel] ? ': nivel ' + o.nivel + ' (' + N[o.nivel] + ')' : '') + (o.preguntas ? ', después de ' + o.preguntas + ' pregunta(s) al chat.' : '.');
    }
    case 'lectura_sesion': {
      const min = parseInt(o.minutos, 10) || 0;
      if (o.formato === 'ilustrado') return 'Abriste la historia ilustrada «' + (o.titulo || '') + '» (StoryWeaver).';
      return 'Leíste ' + (min ? min + ' min del libro' : 'el libro') + ' «' + (o.titulo || '') + '»' +
        (o.terminado ? ' y lo terminaste.' : (typeof o.avance === 'number' ? ' (vas en ' + o.avance + '%).' : '.'));
    }
    case 'lectura_reflexion':
      return 'Escribiste qué te quedó de «' + (o.titulo || '') + '»' + (o.seccion ? ' (' + o.seccion + ')' : '') + '.';
    case 'clio_revision':
      return 'Revisaste una investigación en Clío: ' + (o.piezas || 0) + ' piezas, ' + (o.oficiales || 0) + ' de fuentes oficiales' + (o.avisos ? ', con avisos por corregir.' : '.');
    case 'clio_forma':
      return 'En Clío le pediste al Rey Filósofo que te lo explicara ' + (TYPES[ev.help_type] || 'de otra forma') + '.';
    case 'viaje_problema': {
      const C = require('./viaje/todo'), v = C.viaje(o.viaje || 1), p = v && C.problema(v, o.id);
      return 'En «' + (v ? v.titulo : 'una historia') + '», el problema «' + (p ? p.t : o.id) + '»: ' +
        (o.salto ? 'lo pasaste.' : o.ok && !o.pistas ? 'lo resolviste sin ayuda.' : o.okFinal ? 'lo resolviste con una pista o en otro intento.' : 'viste la salida.');
    }
    case 'viaje_palabra':
      return 'Al terminar «' + (require('./viaje/todo').viaje(o.viaje || 1) || { titulo: 'una historia' }).titulo + '» dijiste: «' + ['me representa', 'puedo más', 'me queda grande'][o.eco] + '».';
    case 'ciclo_anticipa':
      return 'Antes de ver un resultado de ' + en(ctx.module) + ', dijiste lo que pensabas.';
    case 'ciclo_cotejo':
      return 'Tu idea previa en ' + en(ctx.module) + ' estuvo ' + (o.anticipo === 'lejos' ? 'lejos' : 'cerca') + ' del resultado (según el tutor).';
    case 'ciclo_gesto':
      return 'Conversando un resultado de ' + en(ctx.module) + ', lograste ' + require('./ciclo').GESTOS[o.gesto].hace + (ev.help_level ? ', con ayuda' : ', por tu cuenta') + '.';
    case 'ciclo_retoma':
      return 'Días después volviste a una idea de ' + en(ctx.module) + (o.gesto ? ' y la pensaste por tu cuenta.' : '. Costó retomarla sin apoyo.');
    case 'cefiro_lados':
      return 'En Céfiro apoyaste tu idea ' + (o.dos ? 'en lo que trae una guerra y también en lo que la ha frenado.' : 'en un solo lado: lo que trae una guerra o lo que la ha frenado.');
    case 'agora_reformulacion':
      return 'En Ágora dijiste con tus palabras lo que pensaba otra persona, y ella ' + (o.confirmada ? 'confirmó que la entendiste.' : 'te precisó algo.');
    case 'cuestionamiento':
      return 'Marcaste una hipótesis como «esto no me representa».';
    case 'cuestionamiento_retirado':
      return 'Retiraste tu cuestionamiento a una hipótesis.';
    default:
      return 'Evidencia registrada.';
  }
}

module.exports = {
  resolveOwner,
  adoptGuestEvidence,
  ownerQuery,
  record,
  load,
  hypothesisFor,
  describe,
  clip
};

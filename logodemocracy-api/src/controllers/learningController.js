// logodemocracy-api/src/controllers/learningController.js
//
// La persona ve, cuestiona y borra su propia hipótesis y su evidencia.
// "No queremos que te sientas como un dato": todo lo que se infiere
// sobre ti se puede leer, discutir y eliminar.

'use strict';

const LearningEvidence = require('../models/LearningEvidence');
const recorder = require('../services/rf/evidenceRecorder');
const hypothesisEngine = require('../services/rf/hypothesisEngine');

function ownerFrom(req) {
  const sid = (req.query && req.query.sessionId) || (req.body && req.body.sessionId) || null;
  return recorder.resolveOwner(req, sid);
}

async function requireOwner(req, res) {
  const sid = (req.query && req.query.sessionId) || (req.body && req.body.sessionId) || null;
  await recorder.adoptGuestEvidence(req, sid);
  const owner = ownerFrom(req);
  if (!owner) {
    res.status(400).json({ error: 'Se requiere sesión o identificación de invitado.' });
    return null;
  }
  return owner;
}

exports.getHypothesis = async (req, res, next) => {
  try {
    const owner = await requireOwner(req, res);
    if (!owner) return;
    const result = await recorder.hypothesisFor(owner);
    res.json(Object.assign({ ok: true, zonas: hypothesisEngine.ZONES }, result));
  } catch (error) {
    next(error);
  }
};

exports.listEvidence = async (req, res, next) => {
  try {
    const owner = await requireOwner(req, res);
    if (!owner) return;
    const list = await recorder.load(owner);
    res.json({
      ok: true,
      evidencia: list.slice(0, 300).map(function (ev) {
        return {
          id: String(ev._id),
          kind: ev.kind,
          fecha: ev.createdAt,
          descripcion: recorder.describe(ev),
          documento: ev.context && ev.context.documentTitle || null,
          fragmento: ev.context && ev.context.fragment || null,
          texto: ev.observation && ev.observation.texto || null,
          juez: ev.judge
        };
      })
    });
  } catch (error) {
    next(error);
  }
};

exports.contest = async (req, res, next) => {
  try {
    const owner = await requireOwner(req, res);
    if (!owner) return;
    const key = recorder.clip(req.body && req.body.key, 200);
    if (!key) return res.status(400).json({ error: 'Falta la hipótesis a cuestionar.' });

    await recorder.record(owner, {
      source: 'persona',
      kind: 'cuestionamiento',
      judge: 'persona',
      context: { module: 'reyfilosofo' },
      observation: {
        hypothesisKey: key,
        motivo: recorder.clip(req.body && req.body.motivo, 300)
      }
    });

    const result = await recorder.hypothesisFor(owner);
    res.json(Object.assign({ ok: true, zonas: hypothesisEngine.ZONES }, result));
  } catch (error) {
    next(error);
  }
};

exports.withdrawContest = async (req, res, next) => {
  try {
    const owner = await requireOwner(req, res);
    if (!owner) return;
    const key = recorder.clip(req.body && req.body.key, 200);
    if (!key) return res.status(400).json({ error: 'Falta la hipótesis.' });

    await recorder.record(owner, {
      source: 'persona',
      kind: 'cuestionamiento_retirado',
      judge: 'persona',
      context: { module: 'reyfilosofo' },
      observation: { hypothesisKey: key }
    });

    const result = await recorder.hypothesisFor(owner);
    res.json(Object.assign({ ok: true, zonas: hypothesisEngine.ZONES }, result));
  } catch (error) {
    next(error);
  }
};

exports.deleteOne = async (req, res, next) => {
  try {
    const owner = await requireOwner(req, res);
    if (!owner) return;
    const query = Object.assign({ _id: req.params.id }, recorder.ownerQuery(owner));
    const out = await LearningEvidence.deleteOne(query);
    res.json({ ok: true, deleted: out.deletedCount || 0 });
  } catch (error) {
    if (error && error.name === 'CastError') {
      return res.status(400).json({ error: 'Identificador inválido.' });
    }
    next(error);
  }
};

exports.deleteAll = async (req, res, next) => {
  try {
    const owner = await requireOwner(req, res);
    if (!owner) return;
    if (!req.body || req.body.confirmar !== true) {
      return res.status(400).json({ error: 'Falta la confirmación explícita.' });
    }
    const out = await LearningEvidence.deleteMany(recorder.ownerQuery(owner));
    res.json({ ok: true, deleted: out.deletedCount || 0 });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────
// Principia Matemática: el módulo informa diagnóstico, ejercicios y
// autoexplicaciones. El servidor valida, calcula el nivel de ayuda y
// guarda; la hipótesis se recalcula siempre desde la evidencia.
// ─────────────────────────────────────────────────────────────
const mathHypothesis = require('../services/rf/mathHypothesis');
const ETAPAS_HISTORIA = require('../services/rf/curiosityHypothesis').ETAPAS;
const MATH_IDS = mathHypothesis.CAPS.map(function (c) { return c.id; });
const OBJETIVOS = ['entender', 'universidad', 'recuperar', 'acompanar', 'disfrutar'];

function entero(v, min, max) {
  const n = parseInt(v, 10);
  if (isNaN(n)) return min;
  return Math.max(min, Math.min(max, n));
}

exports.recordPrincipia = async (req, res, next) => {
  try {
    const owner = await requireOwner(req, res);
    if (!owner) return;
    const b = req.body || {};
    let data = null;

    if (b.tipo === 'diagnostico') {
      const intentos = (Array.isArray(b.intentos) ? b.intentos : []).slice(0, 12)
        .filter(function (a) { return a && MATH_IDS.indexOf(a.cap) !== -1; })
        .map(function (a) { return { cap: a.cap, ok: a.ok === true }; });
      if (!intentos.length) return res.status(400).json({ error: 'Diagnóstico vacío.' });
      const objetivos = (Array.isArray(b.objetivos) ? b.objetivos : [])
        .filter(function (o) { return OBJETIVOS.indexOf(o) !== -1; });
      data = {
        kind: 'matematica_diagnostico',
        observation: { intentos: intentos, base: mathHypothesis.baseFromAttempts(intentos), objetivos: objetivos }
      };
    } else if (b.tipo === 'ejercicio') {
      if (MATH_IDS.indexOf(b.cap) === -1) return res.status(400).json({ error: 'Capítulo desconocido.' });
      const obs = {
        cap: b.cap,
        ok: b.ok === true,
        intentos: entero(b.intentos, 1, 3),
        pistas: entero(b.pistas, 0, 5),
        repaso: b.repaso === true
      };
      data = { kind: 'matematica_ejercicio', observation: obs, help_level: mathHypothesis.helpLevel(obs) };
    } else if (b.tipo === 'autoexplicacion') {
      if (MATH_IDS.indexOf(b.cap) === -1) return res.status(400).json({ error: 'Capítulo desconocido.' });
      const texto = recorder.clip(b.texto, 600);
      if (!texto) return res.status(400).json({ error: 'Texto vacío.' });
      data = { kind: 'matematica_autoexplicacion', observation: { cap: b.cap, texto: texto } };
    } else if (b.tipo === 'historia') {
      // Signo de curiosidad, no de dominio. Cada etapa se anota una sola vez por persona.
      if (ETAPAS_HISTORIA.indexOf(b.etapa) === -1) return res.status(400).json({ error: 'Etapa desconocida.' });
      const antes = await LearningEvidence.findOne(Object.assign({ kind: 'curiosidad_historia', 'observation.etapa': b.etapa }, recorder.ownerQuery(owner))).select('_id').lean();
      if (antes) return res.json({ ok: true, id: String(antes._id), repetida: true });
      data = { kind: 'curiosidad_historia', observation: { etapa: b.etapa } };
    } else {
      return res.status(400).json({ error: 'Tipo de evidencia desconocido.' });
    }

    // Evita duplicados si el navegador reintenta el mismo envío.
    const cid = recorder.clip(b.cid, 60);
    if (cid) {
      data.observation.cid = cid;
      const ya = await LearningEvidence.findOne(Object.assign({ 'observation.cid': cid }, recorder.ownerQuery(owner))).select('_id').lean();
      if (ya) return res.json({ ok: true, id: String(ya._id), repetida: true });
    }

    const doc = await recorder.record(owner, Object.assign({
      source: 'principia',
      judge: 'regla',
      context: { module: 'principia' }
    }, data));
    res.json({ ok: !!doc, id: doc ? String(doc._id) : null });
  } catch (error) {
    next(error);
  }
};


// Lectura libre (Project Gutenberg / StoryWeaver). La persona no recibe nota:
// solo se registra qué leyó, cuánto tiempo y, si quiere, qué le quedó.
exports.recordLectura = async (req, res, next) => {
  try {
    const owner = await requireOwner(req, res);
    if (!owner) return;
    const b = req.body || {};
    const fuente = b.fuente === 'storyweaver' ? 'storyweaver' : (b.fuente === 'gutenberg' || b.fuente === 'wikisource' ? b.fuente : null);
    const obraId = recorder.clip(b.obraId, 80);
    const titulo = recorder.clip(b.titulo, 200);
    if (!fuente || !obraId || !titulo) return res.status(400).json({ error: 'Faltan datos de la lectura.' });
    const formato = fuente === 'storyweaver' ? 'ilustrado' : 'texto';
    let data;
    if (b.tipo === 'sesion') {
      const minutos = Math.max(0, Math.min(600, Math.round(Number(b.minutos) || 0)));
      if (formato === 'texto' && minutos < 1) return res.status(400).json({ error: 'Sesión demasiado corta.' });
      const obs = { fuente: fuente, obraId: obraId, titulo: titulo, formato: formato, minutos: minutos };
      if (formato === 'texto') {
        obs.avance = Math.max(0, Math.min(100, Math.round(Number(b.avance) || 0)));
        obs.terminado = b.terminado === true;
        obs.secciones = Math.max(0, Math.min(500, parseInt(b.secciones, 10) || 0));
      }
      data = { kind: 'lectura_sesion', observation: obs };
    } else if (b.tipo === 'reflexion') {
      const texto = recorder.clip(b.texto, 600);
      if (!texto) return res.status(400).json({ error: 'Texto vacío.' });
      data = {
        kind: 'lectura_reflexion',
        judge: 'persona',
        observation: { fuente: fuente, obraId: obraId, titulo: titulo, formato: formato, seccion: recorder.clip(b.seccion, 120), texto: texto }
      };
    } else {
      return res.status(400).json({ error: 'Tipo de evidencia desconocido.' });
    }
    const cid = recorder.clip(b.cid, 60);
    if (cid) {
      data.observation.cid = cid;
      const ya = await LearningEvidence.findOne(Object.assign({ 'observation.cid': cid }, recorder.ownerQuery(owner))).select('_id').lean();
      if (ya) return res.json({ ok: true, id: String(ya._id), repetida: true });
    }
    const doc = await recorder.record(owner, Object.assign({
      source: 'lectura',
      judge: 'regla',
      context: { module: 'lectura', documentId: fuente + ':' + obraId, documentTitle: titulo }
    }, data));
    res.json({ ok: !!doc, id: doc ? String(doc._id) : null });
  } catch (error) {
    next(error);
  }
};


// Función nueva «rf-crecimiento»: la ven todas las personas si está activa; si no, solo administración.
const conCrecimiento = async req => !!(req.user && req.user.role === 'admin') || require('../../../modules/modulosSitio').activa('rf-crecimiento');

exports.getCrecimiento = async (req, res, next) => {
  try {
    const owner = await requireOwner(req, res);
    if (!owner) return;
    const crecimiento = require('../services/rf/crecimiento');
    const evidence = await recorder.load(owner);
    res.json({ ok: true, siguiente: crecimiento.siguiente(evidence), recorrido: crecimiento.antesYAhora(evidence) });
  } catch (error) {
    next(error);
  }
};

exports.recordSegundaVuelta = async (req, res, next) => {
  try {
    const owner = await requireOwner(req, res);
    if (!owner) return;
    const data = require('../services/rf/crecimiento').evaluar(await recorder.load(owner), req.body && req.body.respuestas);
    if (!data) return res.status(409).json({ error: 'Estas preguntas ya no están vigentes. Recarga la página.' });
    const doc = await recorder.record(owner, data);
    if (!doc) return res.status(503).json({ error: 'No se pudo guardar. Intenta de nuevo.' });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
};

// Insignias calculadas desde la evidencia (las de módulos sin evidencia se dan en el navegador).
exports.getInsignias = async (req, res, next) => {
  try {
    const owner = await requireOwner(req, res);
    if (!owner) return;
    const insignias = require('../services/rf/insignias');
    const evidence = await recorder.load(owner);
    res.json({ ok: true, ganadas: insignias.calcular(evidence, await conCrecimiento(req)) });
  } catch (error) {
    next(error);
  }
};

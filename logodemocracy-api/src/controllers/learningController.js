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

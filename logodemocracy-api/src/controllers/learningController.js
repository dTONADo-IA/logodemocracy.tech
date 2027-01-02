// logodemocracy-api/src/controllers/learningController.js
//
// La persona ve, cuestiona y borra su propia hipótesis y su evidencia.
// "No queremos que te sientas como un dato": todo lo que se infiere
// sobre ti se puede leer, discutir y eliminar.

'use strict';

const LearningEvidence = require('../models/LearningEvidence');
const recorder = require('../services/rf/evidenceRecorder');
const hypothesisEngine = require('../services/rf/hypothesisEngine');
const zona = require('../services/rf/zona');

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
    res.json(Object.assign({ ok: true, zonas: hypothesisEngine.ZONES, desafio: zona.desafio(result, Date.now()), retrato: zona.retrato(result, hypothesisEngine.DIMENSIONS.entrada_al_contenido.indicadores) },
      req.query.cambios ? { cambios: require('../services/rf/cambios').calcular(await recorder.load(owner)) } : {}, result));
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
    res.json(Object.assign({ ok: true, zonas: hypothesisEngine.ZONES, desafio: zona.desafio(result, Date.now()), retrato: zona.retrato(result, hypothesisEngine.DIMENSIONS.entrada_al_contenido.indicadores) }, result));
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
    res.json(Object.assign({ ok: true, zonas: hypothesisEngine.ZONES, desafio: zona.desafio(result, Date.now()), retrato: zona.retrato(result, hypothesisEngine.DIMENSIONS.entrada_al_contenido.indicadores) }, result));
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
      if ([0, 1, 2].indexOf(b.confianza) !== -1) obs.confianza = b.confianza;   // qué tan segura estaba antes de responder (opcional)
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
    const fuente = b.fuente === 'storyweaver' ? 'storyweaver' : (['gutenberg', 'wikisource', 'autores'].includes(b.fuente) ? b.fuente : null);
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


// «El rey sin reino» (pages/viaje.html). El navegador manda lo que la persona respondió, no si acertó:
// el servidor lo corrige con los mismos problemas. Cada problema se anota una sola vez por viaje.
const VIAJES = require('../services/rf/viaje/todo');
const viajeHypothesis = require('../services/rf/viajeHypothesis');

function respuestaViaje(p, r) {
  if (p.tipo === 'uno') return Number.isInteger(r) && r >= 0 && r < p.o.length ? r : null;
  if (!Array.isArray(r) || r.length !== p.o.length) return null;
  if (p.tipo === 'ordena') return r.every(Number.isInteger) && r.slice().sort(function (a, b) { return a - b; }).every(function (v, i) { return v === i; }) ? r.slice() : null;
  return r.every(function (v) { return v === 0 || v === 1; }) ? r.slice() : null;
}

exports.recordViaje = async (req, res, next) => {
  try {
    const owner = await requireOwner(req, res);
    if (!owner) return;
    const b = req.body || {}, V = VIAJES.viaje(b.viaje === undefined ? 1 : b.viaje);
    if (!V || (b.viaje !== undefined && !Number.isInteger(b.viaje))) return res.status(400).json({ error: 'Viaje desconocido.' });
    const base = { viaje: V.num };
    let data = null, unico = null;
    if (b.tipo === 'problema') {
      const p = VIAJES.problema(V, b.id);
      if (!p) return res.status(400).json({ error: 'Problema desconocido.' });
      let obs = Object.assign(base, { id: p.id, n: p.n, c: p.c });
      if (b.salto === true) obs.salto = true;
      else {
        const primera = respuestaViaje(p, b.primera), final = respuestaViaje(p, b.final);
        if (primera === null) return res.status(400).json({ error: 'Falta la respuesta.' });
        const pistas = entero(b.pistas, 0, 3);
        obs = Object.assign(obs, {
          primera: primera, ok: VIAJES.revisar(p, primera).ok, okFinal: final !== null && VIAJES.revisar(p, final).ok,
          pistas: pistas, pistasTot: Math.max(pistas, entero(b.pistasTot, 0, 3)), forma: VIAJES.FORMAS.some(function (f) { return f[0] === b.forma; }) ? b.forma : null, apuesta: entero(b.apuesta, 0, 2),
          intentos: entero(b.intentos, 1, 50), seg: entero(b.seg, 0, 36000), min: entero(b.min, 0, 1440)
        });
      }
      unico = { kind: 'viaje_problema', 'observation.viaje': base.viaje, 'observation.id': p.id };
      data = { kind: 'viaje_problema', observation: obs };
    } else if (b.tipo === 'palabra') {
      if ([0, 1, 2].indexOf(b.eco) === -1) return res.status(400).json({ error: 'Respuesta desconocida.' });
      unico = { kind: 'viaje_palabra', 'observation.viaje': base.viaje };
      data = { kind: 'viaje_palabra', judge: 'persona', observation: Object.assign(base, { eco: b.eco }) };
    } else {
      return res.status(400).json({ error: 'Tipo de evidencia desconocido.' });
    }
    const ya = await LearningEvidence.findOne(Object.assign(unico, recorder.ownerQuery(owner))).select('_id').lean();
    if (ya) return res.json({ ok: true, id: String(ya._id), repetida: true });
    const doc = await recorder.record(owner, Object.assign({ source: 'viaje', judge: 'regla', context: { module: 'viaje' } }, data));
    if (!doc) return res.status(503).json({ error: 'No se pudo guardar. Intenta de nuevo.' });
    res.json({ ok: true, id: String(doc._id) });
  } catch (error) {
    next(error);
  }
};

// Para seguir el viaje en otro equipo: lo ya respondido, en orden.
exports.getViaje = async (req, res, next) => {
  try {
    const owner = await requireOwner(req, res);
    if (!owner) return;
    const evs = (await recorder.load(owner)).slice().reverse();
    const suyos = evs.filter(function (e) { return e.kind === 'viaje_problema' || e.kind === 'viaje_palabra'; });
    const de = function (num) {
      const v = viajeHypothesis.rehacer(suyos, num);
      return { viaje: num, hechos: v.lista.map(function (e) { return e.observation; }), eco: v.eco ? v.eco.observation.eco : null,
        inicio: v.lista.length ? v.lista[0].createdAt : null, ultimo: v.lista.length ? v.lista[v.lista.length - 1].createdAt : null };
    };
    res.set('Cache-Control', 'no-store');
    const catalogo = VIAJES.lista().map(function (v) {
      const r = viajeHypothesis.rehacer(suyos, v.num), P = VIAJES.secuencia(v, null).map(function (p) { return p.id; });
      return { id: v.id, titulo: v.titulo, habilidad: v.habilidad, total: P.length, hechos: r.lista.filter(function (e) { return P.indexOf(e.observation.id) >= 0; }).length, terminado: !!r.termino };
    });
    res.json(Object.assign({ ok: true, catalogo: catalogo, viajes: VIAJES.lista().map(function (v) { return de(v.num); }).filter(function (x) { return x.hechos.length; }) }, de(1)));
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
// Lo que la persona pensaba antes de ver un resultado: lo que logra por su cuenta (ciclo.js).
exports.recordCiclo = async (req, res, next) => {
  try {
    const owner = await requireOwner(req, res);
    if (!owner) return;
    const ciclo = require('../services/rf/ciclo'), b = req.body || {}, c = ciclo.normalizar(b), texto = ciclo.clip(b.texto, 240);
    if (!c || !texto || texto.length < 3) return res.status(400).json({ error: 'Falta lo que pensabas.' });
    const ya = (await recorder.load(owner)).some(e => e.kind === 'ciclo_anticipa' && (e.context || {}).episodeId === c.id);
    if (!ya) await recorder.record(owner, { source: 'ciclo', kind: 'ciclo_anticipa', judge: 'persona', help_level: 0, context: { module: c.modulo, documentTitle: c.tema, episodeId: c.id }, observation: { texto: ciclo.SIN_FRASE.indexOf(c.modulo) >= 0 ? null : texto } });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
};

// Céfiro: si la idea se apoya en los dos lados. No llega ni se guarda qué países, qué causa ni qué escribió.
exports.recordCefiro = async (req, res, next) => {
  try {
    const owner = await requireOwner(req, res);
    if (!owner) return;
    const b = req.body || {}, id = require('../services/rf/ciclo').clip(b.id, 40);
    if (!id || typeof b.dos !== 'boolean') return res.status(400).json({ error: 'Falta la investigación.' });
    const de = (await recorder.load(owner)).filter(e => e.kind === 'cefiro_lados' && (e.context || {}).episodeId === id);
    if (!de.some(e => e.observation.dos === b.dos)) await recorder.record(owner, { source: 'cefiro', kind: 'cefiro_lados', judge: 'regla', context: { module: 'cefiro', episodeId: id }, observation: { dos: b.dos } });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
};

// Personas ficticias: su actividad es inventada, y todo lo demás lo calculan las mismas funciones que usa el perfil real. No toca la base de datos.
exports.getEjemplo = (req, res) => {
  const ejemplos = require('../services/rf/ejemplos'), x = ejemplos.ver(req.query.persona, Date.now(), req.query.cefiro === '1');
  if (!x) return res.status(404).json({ error: 'Ese ejemplo no existe.' });
  res.set('Cache-Control', 'public, max-age=600');
  res.json(Object.assign({ ok: true, zonas: hypothesisEngine.ZONES }, x));
};

exports.getInsignias = async (req, res, next) => {
  try {
    const owner = await requireOwner(req, res);
    if (!owner) return;
    const insignias = require('../services/rf/insignias');
    const evidence = await recorder.load(owner);
    res.json({ ok: true, ganadas: insignias.calcular(evidence, await conCrecimiento(req)), avances: insignias.avances(evidence) });
  } catch (error) {
    next(error);
  }
};

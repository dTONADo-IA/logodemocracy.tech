// RFKernel — núcleo del tutor cognitivo Rey Filósofo.
//
// Flujo (contrato hipotesis-aprendizaje v1):
//
//   mensaje → hipótesis vigente → modo de la escalera de ayuda
//           → respuesta del tutor adaptada → evidencia → persistencia
//
// Cambios respecto de la versión anterior:
//   - La hipótesis de aprendizaje llega de verdad a la IA (antes se
//     calculaba una estrategia y se descartaba).
//   - Se eliminó la "transferencia" inventada (mensaje largo sin "?").
//   - Cada interacción sobre un documento de la Academia queda como
//     evidencia, con el nivel de ayuda decidido por el servidor.

'use strict';

const ContextAssembler = require('./ContextAssembler');
const EventDetector = require('./EventDetector');
const FSMManager = require('./FSMManager');
const RFResponseGenerator = require('./RFResponseGenerator');
const documentText = require('./documentText');
const hypothesisEngine = require('./hypothesisEngine');
const evidenceRecorder = require('./evidenceRecorder');
const cicloRF = require('./ciclo');

const MODES = ['pregunta', 'pista', 'apoyo', 'seguimiento', 'explicacion', 'reformulacion'];
const HELP_TYPES = ['ejemplo', 'principio', 'analogia', 'secuencia'];

// Nivel de ayuda que entrega cada modo (contrato §3).
const LEVEL_BY_MODE = {
  pregunta: 1,
  pista: 1,
  apoyo: 2,
  seguimiento: 2,
  explicacion: 3,
  reformulacion: null
};

const VERDICT_RE = /^\s*\**\s*VEREDICTO\s*:\s*\**\s*(logrado|parcial|no_logrado|no logrado)\s*\**\s*$/im;

function isAcademia(externalContext) {
  if (!externalContext) return false;
  const candidates = [
    externalContext.source,
    externalContext.metadata && externalContext.metadata.originModule
  ].filter(Boolean).map(function (x) { return String(x).toLowerCase(); });
  return candidates.some(function (s) {
    return s.indexOf('academia') !== -1 || s.indexOf('academy') !== -1;
  });
}

function documentInfo(externalContext) {
  const asset = (externalContext && externalContext.asset) || {};
  const meta = (externalContext && externalContext.metadata) || {};
  const lib = meta.personalLibrary || null;
  return {
    documentId: asset.file || asset.title || null,
    documentTitle: asset.title || null,
    libraryId: lib && lib.id ? String(lib.id) : null,
    fragment: asset.selectedFragment || null,
    question: asset.userQuestion || null
  };
}

function normalizeRf(rawRf, academia, clio) {
  const rf = rawRf && typeof rawRf === 'object' ? rawRf : {};
  let mode = MODES.indexOf(rf.mode) !== -1 ? rf.mode : null;
  const episodeId = rf.episode_id ? String(rf.episode_id).slice(0, 100) : null;

  // En Clío no hay escalera: el tutor responde siempre. La persona solo puede pedir la forma (un ejemplo, una comparación…).
  if (clio) return { mode: 'clio', help_type: HELP_TYPES.indexOf(rf.help_type) !== -1 ? rf.help_type : null, episode_id: null };

  if (!academia) return { mode: null, help_type: null, episode_id: null };

  if (!mode) mode = episodeId ? 'seguimiento' : 'pregunta';

  return {
    mode: mode,
    help_type: mode === 'apoyo' && HELP_TYPES.indexOf(rf.help_type) !== -1 ? rf.help_type : null,
    episode_id: episodeId
  };
}

function extractVerdict(text) {
  if (typeof text !== 'string') return { text: text, verdict: null };
  const match = text.match(VERDICT_RE);
  if (!match) return { text: text, verdict: null };
  const verdict = match[1].toLowerCase().replace(' ', '_');
  return { text: text.replace(VERDICT_RE, '').trim(), verdict: verdict };
}

const PARTIDA = {
  0: 'Te dejé intentarlo sin pistas, porque las últimas veces te bastó con muy poca ayuda.',
  1: 'Te di una orientación y una pista, no la respuesta completa, para que puedas intentarlo tú primero.',
  2: 'Partí con más apoyo, porque la última vez una pista no bastó.'
};

// "Por qué te respondí así" — explicación determinista para la persona.
function explainAdaptation(rf, pedagogy) {
  if (!rf.mode) return null;
  const partes = [];
  const modoTexto = {
    pregunta: PARTIDA[rf.peldano] || PARTIDA[1],
    pista: 'Te di solo una pista, como pediste.',
    apoyo: 'Te di el tipo de apoyo que pediste, sin resolverlo todo.',
    seguimiento: 'Respondí tu duda concreta sin resolver por ti la idea completa.',
    explicacion: 'Te di la explicación completa que pediste.',
    reformulacion: 'Comparé tu explicación con lo que dice el texto.'
  }[rf.mode];
  if (modoTexto) partes.push(modoTexto);

  if (pedagogy.entrada_frase && rf.mode !== 'apoyo' && rf.mode !== 'reformulacion') {
    partes.push(
      'Intenté entrar ' + pedagogy.entrada_frase +
      ', porque tu hipótesis de aprendizaje (estado: ' + pedagogy.entrada_estado.replace('_', ' ') +
      ') dice que así entras mejor. Si no te representa, puedes cuestionarla en tu perfil.'
    );
  }
  if (pedagogy.curiosidad_origen && RFResponseGenerator.MODOS_ORIGEN.indexOf(rf.mode) !== -1) {
    partes.push('Tuve en cuenta que te interesa de dónde vienen las ideas.');
  }
  if (rf.mode !== 'reformulacion' && rf.mode !== 'clio' && (pedagogy.examen_nivel || (pedagogy.examen_confianza && pedagogy.examen_confianza !== 'justo'))) {
    partes.push('Tuve en cuenta cómo examinas las ideas, según tu perfil. Si no te representa, puedes cuestionarlo ahí.');
  }
  return partes.join(' ');
}

const RFKernel = {
  async process({
    req,
    userId,
    sessionId,
    identitySessionId,
    provider_module,
    content,
    user_response,
    metadata,
    externalContext
  }) {
    // 1. Memorias de sesión (estado de conversación).
    const ctx = await ContextAssembler.assemble(userId, sessionId, provider_module);

    if (externalContext) {
      ctx.sophiaAudit = externalContext.metadata?.sophiaAudit || externalContext.metadata || externalContext;
      const lector = externalContext.metadata && externalContext.metadata.modulo === 'lectura';
      const clio = externalContext.metadata && externalContext.metadata.modulo === 'clio';
      ctx.enPrincipia = !!(externalContext.metadata && externalContext.metadata.modulo === 'principia');
      const conTexto = cicloRF.MODULOS[externalContext.metadata && externalContext.metadata.modulo];
      if ((isAcademia(externalContext) || lector || clio || conTexto) && externalContext.asset) {
        const separado = documentText.separar(externalContext);
        ctx.cognitiveAsset = separado.asset;
        ctx.documentText = separado.texto;
        ctx.enClio = !!clio;
      } else {
        ctx.cognitiveAsset = externalContext.asset || externalContext;
      }
    }

    // 2. Dueño de la evidencia y modo de la escalera de ayuda.
    const academia = isAcademia(externalContext);
    const rf = normalizeRf(metadata && metadata.rf, academia, ctx.enClio);
    const doc = documentInfo(externalContext);
    // El ciclo de aprendizaje: pensar el resultado de una prótesis cognitiva (ciclo.js).
    const ciclo = academia ? null : cicloRF.normalizar(metadata && metadata.rf && metadata.rf.ciclo);
    if (ciclo && !rf.mode) { rf.mode = 'ciclo'; rf.help_type = HELP_TYPES.indexOf(metadata.rf.help_type) !== -1 ? metadata.rf.help_type : null; }

    const owner = evidenceRecorder.resolveOwner(req, identitySessionId || sessionId);
    if (req && req.user && identitySessionId) {
      await evidenceRecorder.adoptGuestEvidence(req, identitySessionId);
    }

    // 3. Hipótesis vigente → pedagogía para esta respuesta.
    // En todos los módulos: la ayuda sale de la zona de la persona.
    let pedagogy = hypothesisEngine.pedagogyFor(null, null);
    let previas = [];
    if (owner) {
      try {
        const evidence = await evidenceRecorder.load(owner);
        previas = evidence;
        pedagogy = hypothesisEngine.pedagogyFor(hypothesisEngine.build(evidence), doc.documentId);
      } catch (error) {
        console.error('[RF KERNEL] No se pudo calcular la hipótesis:', error.message);
      }
    }

    // Una pregunta nueva parte con la menor ayuda que le sirve (zona.js). Las demás las pide la persona.
    if (rf.mode === 'pregunta') rf.peldano = pedagogy.partida.peldano;
    const nivelAyuda = rf.mode === 'pregunta' ? rf.peldano : LEVEL_BY_MODE[rf.mode];

    // 4. Estado de la conversación (solo eventos declarados).
    const detectedEvents = EventDetector.detect({
      user_response: user_response || content,
      fsm_state: ctx.session.fsm_state
    });
    detectedEvents.forEach(function (event) { FSMManager.transition(ctx.session, event); });

    // 5. Respuesta del tutor.
    const raw = await RFResponseGenerator.generate({
      content,
      context: ctx,
      pedagogy,
      rf,
      ciclo: ciclo && { modulo: ciclo.modulo, inicio: cicloRF.bloque(ciclo, pedagogy.dialogo_sigue, cicloRF.frasesDe(previas, ciclo.id)), cierre: cicloRF.cierre(ciclo) }
    });

    let reply = raw;
    let verdict = null;
    if (rf.mode === 'reformulacion') {
      const parsed = extractVerdict(raw);
      reply = parsed.text;
      verdict = parsed.verdict;
    }

    // Qué hizo la persona con el resultado. La frase se comprueba contra lo que escribió; si no está, no se anota nada.
    let gesto = null;
    if (ciclo) {
      const r = cicloRF.leer(raw, content, ciclo);
      reply = r.texto || raw;
      const nuevas = cicloRF.evidencia(ciclo, r, previas);
      if (owner) for (const e of nuevas) await evidenceRecorder.record(owner, e);
      if (owner && nuevas.some(e => e.observation.gesto)) gesto = r.gesto;
    }

    // 6. Evidencia (solo Academia, solo con dueño identificable).
    if (academia && owner && rf.episode_id) {
      const evContext = {
        module: 'academia',
        documentId: doc.documentId,
        documentTitle: doc.documentTitle,
        libraryId: doc.libraryId,
        fragment: doc.fragment,
        episodeId: rf.episode_id
      };

      if (rf.mode === 'reformulacion') {
        if (verdict) {
          await evidenceRecorder.record(owner, {
            source: 'tutor',
            kind: 'tutor_reformulacion',
            judge: 'ia',
            context: evContext,
            observation: {
              verdict: verdict,
              texto: evidenceRecorder.clip(content, 600)
            }
          });
        }
      } else {
        await evidenceRecorder.record(owner, {
          source: 'tutor',
          kind: 'tutor_interaccion',
          judge: 'regla',
          context: evContext,
          help_level: nivelAyuda,
          help_type: rf.help_type,
          observation: {
            mode: rf.mode,
            texto: evidenceRecorder.clip(rf.mode === 'pregunta' && doc.question ? doc.question : content, 300)
          }
        });
      }
    }

    // En Clío se anota solo la forma que pidió: si después su conclusión mejora, esa forma le sirvió (hypothesisEngine).
    if (ctx.enClio && owner && rf.help_type) {
      await evidenceRecorder.record(owner, { source: 'clio', kind: 'clio_forma', judge: 'regla', context: { module: 'clio' }, help_type: rf.help_type, observation: {} });
    }

    // 7. Persistencia de la sesión.
    await ContextAssembler.persist(ctx);

    return {
      content: reply,
      reply: reply,
      adapted_content: reply,
      fsm_state: ctx.session.fsm_state,
      rf: rf.mode === 'clio' || rf.mode === 'ciclo' ? { mode: rf.mode, gesto: gesto, ayuda: ciclo ? ciclo.ayuda : null, adaptacion: explainAdaptation(rf, pedagogy) } : rf.mode ? {
        mode: rf.mode,
        episode_id: rf.episode_id,
        help_level: nivelAyuda,
        verdict: verdict,
        aviso: rf.peldano === 0 ? 'Esta vez te doy menos ayuda, porque creo que ya puedes. Si la necesitas, pídela.' : null,
        adaptacion: explainAdaptation(rf, pedagogy),
        rule_version: hypothesisEngine.RULE_VERSION
      } : null
    };
  }
};

RFKernel._extractVerdict = extractVerdict;

module.exports = RFKernel;

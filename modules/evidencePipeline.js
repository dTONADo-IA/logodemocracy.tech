'use strict';

const AI = require('./AIProviderManager');

const FACTUAL_CONCURRENCY = Math.max(
  1,
  Number(process.env.FACTUAL_CONCURRENCY || '3')
);

function insufficient(reason, sources = []) {
  return {
    estado: 'evidencia_insuficiente',
    justificacion: reason,
    fuentes_relevantes: sources,
    verificacion_no_disponible: true
  };
}

function parseEvaluation(result) {
  const raw = result && typeof result.text === 'string'
    ? result.text
    : '';

  const cleaned = raw
    .replace(/```(?:json)?\s*/gi, '')
    .replace(/```/g, '')
    .trim();

  // Recorta desde la primera llave hasta la última llave antes de parsear.
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');

  if (start < 0 || end <= start) {
    const error = new Error('evidencePipeline: la respuesta no contiene un objeto JSON');
    error.code = 'EVIDENCE_INVALID_JSON';
    throw error;
  }

  let parsed;
  try {
    parsed = JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    const error = new Error('evidencePipeline: JSON inválido');
    error.code = 'EVIDENCE_INVALID_JSON';
    throw error;
  }

  return parsed;
}

async function evaluateClaim(claim, timeoutMs = 50000) {
  if (!claim || typeof claim.canonical_text !== 'string') {
    throw new TypeError('evaluateClaim requiere claim.canonical_text');
  }

  const messages = [{
    role: 'user',
    content: `
Verifica esta afirmación usando exclusivamente resultados reales obtenidos mediante
Google Search en esta consulta. No uses conocimiento entrenado como evidencia.

AFIRMACIÓN: ${JSON.stringify(claim.canonical_text)}
TIPO: ${claim.tipo || 'no especificado'}

REGLAS:
- Basa la evaluación únicamente en resultados de búsqueda actuales.
- No inventes fuentes, enlaces, citas ni resultados.
- Si no hay resultados concretos suficientes, usa "evidencia_insuficiente".
- Usa "verificado" solo si fuentes concretas respaldan la afirmación.
- Usa "refutado" solo si fuentes concretas la contradicen.
- Usa "evidencia_en_conflicto" si fuentes concretas se contradicen.
- La ausencia de resultados no refuta la afirmación.

Devuelve exclusivamente este objeto JSON:
{
  "estado": "verificado|refutado|evidencia_en_conflicto|evidencia_insuficiente",
  "justificacion": "explicación breve basada en los resultados encontrados"
}`
  }];

  // public-claims no recibe documento original ni clave personal.
  const result = await AI.complete({
    policy: 'public-claims',
    messages,
    temperature: 0,
    maxTokens: 1500,
    timeoutMs,
    json: true
  });

  const sources = result && Array.isArray(result.sources)
    ? result.sources
    : [];

  if (
    !result ||
    result.status === 'verificacion_no_disponible' ||
    sources.length === 0
  ) {
    return insufficient(
      'No se obtuvieron fuentes reales mediante Google Search; la afirmación no pudo verificarse.',
      sources
    );
  }

  const evaluation = parseEvaluation(result);
  const allowed = new Set([
    'verificado',
    'refutado',
    'evidencia_en_conflicto',
    'evidencia_insuficiente'
  ]);

  if (!allowed.has(evaluation.estado)) {
    return insufficient(
      'La respuesta del proveedor no contiene un estado de verificación válido.',
      sources
    );
  }

  evaluation.fuentes_relevantes = sources;
  evaluation.verificacion_no_disponible = false;

  if (typeof evaluation.justificacion !== 'string') {
    evaluation.justificacion = 'La respuesta no incluyó una justificación válida.';
  }

  return evaluation;
}

async function mapConLimite(items, limite, fn) {
  const results = new Array(items.length);
  let next = 0;

  async function worker() {
    while (true) {
      const index = next++;
      if (index >= items.length) return;
      results[index] = await fn(items[index], index);
    }
  }

  await Promise.all(
    Array.from(
      { length: Math.min(limite, items.length) },
      () => worker()
    )
  );

  return results;
}

async function verifyClaims(claims, timeoutMs = 50000) {
  if (!Array.isArray(claims)) {
    throw new TypeError('verifyClaims requiere un array');
  }

  const results = {
    claims_verificados: [],
    claims_refutados: [],
    claims_en_conflicto: [],
    claims_evidencia_insuficiente: []
  };

  const evaluations = await mapConLimite(
    claims,
    FACTUAL_CONCURRENCY,
    async claim => {
      try {
        return {
          claim,
          evaluation: await evaluateClaim(claim, timeoutMs)
        };
      } catch (error) {
        console.error(
          `[SOPHIA-EVIDENCE] Error al verificar ${claim.claim_id || 'claim'}:`,
          error.message
        );

        return {
          claim,
          evaluation: {
            ...insufficient('Error técnico durante la verificación.'),
            error_tecnico: true,
            error_mensaje: error.message
          }
        };
      }
    }
  );

  for (const { claim, evaluation } of evaluations) {
    const entry = {
      claim_id: claim.claim_id,
      canonical_text: claim.canonical_text,
      original_texts: claim.original_texts,
      estado: evaluation.estado,
      fuentes: evaluation.fuentes_relevantes || [],
      ...(evaluation.verificacion_no_disponible
        ? { verificacion_no_disponible: true }
        : {}),
      ...(evaluation.error_tecnico
        ? {
            error_tecnico: true,
            error_mensaje: evaluation.error_mensaje
          }
        : {})
    };

    switch (evaluation.estado) {
      case 'verificado':
        results.claims_verificados.push(entry);
        break;
      case 'refutado':
        results.claims_refutados.push(entry);
        break;
      case 'evidencia_en_conflicto':
        results.claims_en_conflicto.push(entry);
        break;
      default:
        results.claims_evidencia_insuficiente.push(entry);
    }
  }

  return results;
}

module.exports = {
  evaluateClaim,
  verifyClaims,
  FACTUAL_CONCURRENCY
};

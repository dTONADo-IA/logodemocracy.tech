const { GoogleGenAI } = require("@google/genai");

/* ============================================================
   FALLBACK CHAIN · modelos alternativos por saturación.
   Cuando el modelo principal falla con 503, probamos el siguiente.
============================================================ */
const FALLBACK_MODELS = [
  'gemini-3.6-flash',
  'gemini-3-flash-preview',
  'gemini-3.5-flash'
];

const db = require("./database");
const {
  estimateCallCostUsd,
  reserveAIBudget,
  releaseAIBudget
} = require("./aiUsageGuard");

let vertex = null;


/* ============================================================
   CONFIGURACIÓN DE COSTOS
============================================================ */

function getCostRates() {
  const inputRate =
    Number(
      process.env.GEMINI_INPUT_USD_PER_1M_TOKENS || "0.30"
    );

  const outputRate =
    Number(
      process.env.GEMINI_OUTPUT_USD_PER_1M_TOKENS || "2.50"
    );

  return {
    inputRate:
      Number.isFinite(inputRate) && inputRate >= 0
        ? inputRate
        : 0,

    outputRate:
      Number.isFinite(outputRate) && outputRate >= 0
        ? outputRate
        : 0
  };
}


function calculateEstimatedCostUsd(
  inputTokens,
  outputTokens,
  thoughtsTokens = 0
) {
  const {
    inputRate,
    outputRate
  } = getCostRates();

  const input =
    Number(inputTokens) || 0;

  // Gemini factura los tokens de "pensamiento" como salida.
  const output =
    (Number(outputTokens) || 0) +
    (Number(thoughtsTokens) || 0);

  return (
    (input / 1000000) * inputRate +
    (output / 1000000) * outputRate
  );
}


/* ============================================================
   TELEMETRÍA
============================================================ */

async function logAIUsage({
  stage,
  model,
  modelVersion,
  inputTokens,
  outputTokens,
  thoughtsTokens,
  totalTokens,
  durationMs,
  searchEnabled = false,
  success = true,
  costEstimatedOnly = false,
  overrideCostUsd = null
}) {
  try {
    const normalizedInputTokens =
      Number(inputTokens) || 0;

    const normalizedOutputTokens =
      Number(outputTokens) || 0;

    const normalizedThoughtsTokens =
      Number(thoughtsTokens) || 0;

    const normalizedTotalTokens =
      Number(totalTokens) || 0;

    const estimatedCostUsd =
      overrideCostUsd !== null
        ? Number(overrideCostUsd) || 0
        : calculateEstimatedCostUsd(
            normalizedInputTokens,
            normalizedOutputTokens,
            normalizedThoughtsTokens
          );

    const record = {
      timestamp:
        new Date(),

      module:
        "LogoDemocracy",

      stage:
        stage || "unknown",

      model:
        model || "unknown",

      modelVersion:
        modelVersion || model || "unknown",

      inputTokens:
        normalizedInputTokens,

      outputTokens:
        normalizedOutputTokens,

      thoughtsTokens:
        normalizedThoughtsTokens,

      totalTokens:
        normalizedTotalTokens,

      estimatedCostUsd,

      durationMs:
        Number(durationMs) || 0,

      searchEnabled:
        Boolean(searchEnabled),

      success:
        Boolean(success),

      // true = no hubo respuesta (timeout/cancelación) y se cobra la
      // estimación pesimista, porque Google pudo haber facturado igual.
      costEstimatedOnly:
        Boolean(costEstimatedOnly),

      metadata: {
        recordedAt:
          new Date(),

        telemetryVersion:
          "1.0"
      }
    };

    await db.saveAIUsage(record);

    console.log(
      `[AI-USAGE] SAVED` +
      ` stage=${record.stage}` +
      ` model=${record.modelVersion}` +
      ` input=${record.inputTokens}` +
      ` output=${record.outputTokens}` +
      ` thoughts=${record.thoughtsTokens}` +
      ` total=${record.totalTokens}` +
      ` cost_usd=${record.estimatedCostUsd}`
    );

  } catch (error) {
    console.error(
      `[AI-USAGE] ERROR guardando consumo:` +
      ` ${error.message}`
    );
  }
}


/* ============================================================
   CLIENTE VERTEX
============================================================ */

function getVertex() {
  if (vertex)
    return vertex;

  const apiKey =
    process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.error(
      "[SOPHIA-GENAI] Falta GEMINI_API_KEY en el entorno. " +
      "Configurá la API key de Google AI Studio."
    );

    throw new Error(
      "GEMINI_API_KEY no está configurada. " +
      "Agregá la variable en el .env o en el panel del hosting."
    );
  }

  console.log(
    "[SOPHIA-GENAI] Inicializando cliente Gemini (Google AI Studio) con API key"
  );

  vertex =
    new GoogleGenAI({ apiKey });

  return vertex;
}


/* ============================================================
   CONTROL GLOBAL DE PRESUPUESTO
============================================================ */

/**
 * Cada INTENTO de llamada a Gemini:
 *   1. reserva su costo estimado (atómico, ver aiUsageGuard),
 *   2. sale con un AbortSignal que cancela la petición si vence el
 *      tiempo (Promise.race no cancelaba nada: la petición seguía
 *      corriendo y facturando mientras empezaba otro intento),
 *   3. registra el costo real (o la estimación si se canceló),
 *   4. libera la reserva.
 */

const SEARCH_COST_USD = Number(
  process.env.AI_SEARCH_COST_USD || "0"
);

function isAbortError(err) {
  const msg = (err && err.message) || "";
  return (
    (err && (err.name === "AbortError" || err.code === "ABORT_ERR")) ||
    msg.indexOf("aborted") !== -1 ||
    msg.indexOf("abort") !== -1
  );
}

async function guardedGenerate({
  client,
  model,
  prompt,
  config,
  timeoutMs,
  stage,
  searchEnabled = false
}) {
  const promptChars =
    typeof prompt === "string"
      ? prompt.length
      : JSON.stringify(prompt || "").length;

  const estimateUsd =
    estimateCallCostUsd({
      promptChars,
      maxOutputTokens: config && config.maxOutputTokens
    }) + (searchEnabled ? SEARCH_COST_USD : 0);

  const reservation =
    await reserveAIBudget({ stage, estimateUsd });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const startTime = Date.now();

  try {
    const response = await client.models.generateContent({
      model,
      contents: prompt,
      config: {
        ...(config || {}),
        httpOptions: {
          ...((config && config.httpOptions) || {}),
          timeout: timeoutMs
        },
        abortSignal: controller.signal
      }
    });

    const usage = response?.usageMetadata || {};

    await logAIUsage({
      stage,
      model,
      modelVersion: response?.modelVersion || model,
      inputTokens: usage.promptTokenCount ?? 0,
      outputTokens: usage.candidatesTokenCount ?? 0,
      thoughtsTokens: usage.thoughtsTokenCount ?? 0,
      totalTokens: usage.totalTokenCount ?? 0,
      durationMs: Date.now() - startTime,
      searchEnabled,
      overrideCostUsd: searchEnabled && SEARCH_COST_USD > 0
        ? calculateEstimatedCostUsd(
            usage.promptTokenCount ?? 0,
            usage.candidatesTokenCount ?? 0,
            usage.thoughtsTokenCount ?? 0
          ) + SEARCH_COST_USD
        : null
    });

    return response;

  } catch (err) {
    const timedOut = controller.signal.aborted || isAbortError(err);

    if (timedOut) {
      // Sin respuesta no sabemos cuánto facturó Google: se cobra la
      // estimación pesimista para que el límite siga siendo estricto.
      await logAIUsage({
        stage,
        model,
        modelVersion: model,
        durationMs: Date.now() - startTime,
        searchEnabled,
        success: false,
        costEstimatedOnly: true,
        overrideCostUsd: estimateUsd
      });

      const e = new Error(
        `Google AI Studio Timeout por intento (${timeoutMs}ms)`
      );
      e.code = "AI_TIMEOUT";
      throw e;
    }

    throw err;

  } finally {
    clearTimeout(timer);
    // Siempre después de registrar el costo (ver aiUsageGuard).
    await releaseAIBudget(reservation);
  }
}


/* ============================================================
   ASK VERTEX
============================================================ */

async function askVertex(
  prompt,
  model = "gemini-3.6-flash",
  timeoutMs = 50000,
  generationConfig = null,
  stage = "unknown"
) {
  prompt = require("./idiomaIA").paraEtapa(stage, prompt); // idioma de la persona (solo tutor y Libreria)

  // El límite diario se controla por intento dentro de guardedGenerate.
  console.log(
    `[SOPHIA-GENAI] CALL stage=${stage} model=${model}`
  );

  const client =
    getVertex();

  const requestConfig =
    generationConfig
      ? { ...generationConfig }
      : undefined;

  // Timeout POR INTENTO (no global).
  // Cada intento tiene su propio presupuesto. Si un intento se cuelga,
  // se cancela y se pasa al siguiente. El timeout global se reserva
  // solo como red de seguridad externa.
  const PER_ATTEMPT_TIMEOUT = Math.max(8000, Math.floor(timeoutMs / 3));
  const MAX_ATTEMPTS = 3;
  const DELAYS_MS = [800, 2000];

  const _attemptGeminiWithModel = (attemptNum, currentModel) =>
    guardedGenerate({
      client,
      model: currentModel,
      prompt,
      config: requestConfig,
      timeoutMs: PER_ATTEMPT_TIMEOUT,
      stage
    });

  // Cadena de modelos: empezamos con el solicitado, después los fallback.
  const modelChain = [model].concat(
    FALLBACK_MODELS.filter(m => m !== model)
  );

  const _callGemini = async () => {
    let lastError = null;

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const currentModel = modelChain[attempt] || modelChain[0];

      try {
        console.log(
          '[SOPHIA-GENAI] Intento ' + (attempt + 1) + '/' + MAX_ATTEMPTS +
          ' model=' + currentModel +
          ' (timeout por intento: ' + PER_ATTEMPT_TIMEOUT + 'ms)'
        );
        return await _attemptGeminiWithModel(attempt, currentModel);
      } catch (err) {
        lastError = err;
        const msg = (err && err.message) || '';

        const isTimeout = msg.indexOf('Timeout por intento') !== -1;
        const isTransient =
          isTimeout ||
          (err && err.status === 503) ||
          msg.indexOf('503') !== -1 ||
          msg.indexOf('UNAVAILABLE') !== -1 ||
          msg.indexOf('high demand') !== -1 ||
          msg.indexOf('overloaded') !== -1;

        // El límite diario nunca se reintenta.
        if (err && err.code === 'AI_DAILY_LIMIT_REACHED') {
          throw err;
        }

        if (!isTransient || attempt === MAX_ATTEMPTS - 1) {
          throw err;
        }

        const wait = DELAYS_MS[attempt] || 2000;
        console.warn(
          '[SOPHIA-GENAI] Retry ' + (attempt + 1) + '/' + MAX_ATTEMPTS +
          ' tras ' + (isTimeout ? 'timeout' : 'error transitorio') +
          '. Siguiente modelo: ' + (modelChain[attempt + 1] || 'ninguno') +
          '. Esperando ' + wait + 'ms.'
        );
        await new Promise(r => setTimeout(r, wait));
      }
    }

    throw lastError || new Error('Error desconocido en llamadas a Gemini');
  };

  // Ya no hace falta un timeout global con Promise.race: cada intento
  // se cancela solo con su AbortSignal, así que _callGemini termina
  // como máximo en MAX_ATTEMPTS × PER_ATTEMPT_TIMEOUT + esperas.
  const startTime =
    Date.now();

  try {

    const response =
      await _callGemini();

    const candidates =
      response?.candidates;

    if (
      !candidates ||
      !candidates.length
    ) {
      throw new Error(
        "[SOPHIA-GENAI] No hay candidates en la respuesta"
      );
    }

    const textResponse =
      response?.text;

    if (!textResponse) {
      throw new Error(
        "[SOPHIA-GENAI] No se encontró texto en la respuesta"
      );
    }

    const usage =
      response?.usageMetadata || {};

    const inTokens =
      usage.promptTokenCount ?? 0;

    const outTokens =
      usage.candidatesTokenCount ?? 0;

    const thoughtsTokens =
      usage.thoughtsTokenCount ?? 0;

    const totalTokens =
      usage.totalTokenCount ?? 0;

    const responseModel =
      response?.modelVersion || model;

    const duration =
      Date.now() - startTime;

    console.log(
      `[SOPHIA-GENAI] Texto extraído OK stage=${stage}`
    );

    console.log(
      `[SOPHIA-GENAI] OK stage=${stage} duration=${duration}ms`
    );

    console.log(
      `[SOPHIA-GENAI] METRICS stage=${stage}` +
      ` input=${inTokens}` +
      ` output=${outTokens}` +
      ` thoughts=${thoughtsTokens}` +
      ` total=${totalTokens}` +
      ` model=${responseModel}`
    );

    // El consumo ya quedó registrado en guardedGenerate.

    return textResponse;

  } catch (err) {

    const duration =
      Date.now() - startTime;

    console.error(
      `[SOPHIA-GENAI] ERROR stage=${stage}` +
      ` duration=${duration}ms` +
      ` message=${err.message}`
    );

    throw err;
  }
}


/* ============================================================
   ASK VERTEX WITH GOOGLE SEARCH
============================================================ */

async function askVertexWithSearch(
  prompt,
  model = "gemini-3.6-flash",
  timeoutMs = 50000,
  stage = "unknown"
) {

  console.log(
    `[SOPHIA-GENAI] CALL stage=${stage} model=${model} search=true`
  );

  const client =
    getVertex();

  const googleSearchTool = {
    googleSearch: {}
  };

  const startTime =
    Date.now();

  try {

    // Presupuesto, timeout con cancelación real y registro de consumo.
    const response =
      await guardedGenerate({
        client,
        model,
        prompt,
        config: { tools: [googleSearchTool] },
        timeoutMs,
        stage,
        searchEnabled: true
      });

    const candidates =
      response?.candidates;

    if (
      !candidates ||
      !candidates.length
    ) {
      throw new Error(
        "[SOPHIA-GENAI] No hay candidates en la respuesta (búsqueda)"
      );
    }

    const candidate =
      candidates[0];

    const textResponse =
      response?.text;

    if (!textResponse) {
      throw new Error(
        "[SOPHIA-GENAI] No se encontró texto en la respuesta (búsqueda)"
      );
    }

    const groundingMetadata =
      candidate?.groundingMetadata;

    const sources = [];

    if (
      groundingMetadata?.groundingChunks
    ) {

      groundingMetadata
        .groundingChunks
        .forEach(
          chunk => {

            if (
              chunk?.web?.uri
            ) {

              sources.push({
                uri:
                  chunk.web.uri,

                title:
                  chunk.web.title ||
                  chunk.web.uri
              });

            }
          }
        );
    }

    const usage =
      response?.usageMetadata || {};

    const inTokens =
      usage.promptTokenCount ?? 0;

    const outTokens =
      usage.candidatesTokenCount ?? 0;

    const thoughtsTokens =
      usage.thoughtsTokenCount ?? 0;

    const totalTokens =
      usage.totalTokenCount ?? 0;

    const responseModel =
      response?.modelVersion || model;

    const duration =
      Date.now() - startTime;

    console.log(
      `[SOPHIA-GENAI] Texto extraído OK` +
      ` stage=${stage}` +
      ` fuentes_encontradas=${sources.length}`
    );

    console.log(
      `[SOPHIA-GENAI] OK stage=${stage}` +
      ` duration=${duration}ms` +
      ` sources_found=${sources.length}`
    );

    console.log(
      `[SOPHIA-GENAI] METRICS stage=${stage}` +
      ` input=${inTokens}` +
      ` output=${outTokens}` +
      ` thoughts=${thoughtsTokens}` +
      ` total=${totalTokens}` +
      ` model=${responseModel}`
    );

    // El consumo ya quedó registrado en guardedGenerate.

    return {
      text:
        textResponse,

      sources
    };

  } catch (err) {

    const duration =
      Date.now() - startTime;

    console.error(
      `[SOPHIA-GENAI] ERROR stage=${stage}` +
      ` duration=${duration}ms` +
      ` message=${err.message}`
    );

    throw err;
  }
}


/* ============================================================
   EXPORTS
============================================================ */

module.exports = {
  getVertex,
  askVertex,
  askVertexWithSearch
};

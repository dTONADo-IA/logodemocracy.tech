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
   VELOCIDAD Y MOTIVO DE LAS FALLAS
============================================================ */

// Los modelos Gemini 3 «piensan» antes de responder, y eso tarda. Con el nivel
// bajo alcanzan a responder dentro del minuto que da Vercel.
// GEMINI_THINKING_LEVEL cambia el nivel; «defecto» deja el del modelo.
function configRapida() {
  const nivel = String(process.env.GEMINI_THINKING_LEVEL || 'low').toLowerCase();
  return nivel === 'defecto' ? {} : { thinkingConfig: { thinkingLevel: nivel.toUpperCase() } };
}

// Motivo de una falla, sin detalles internos: se puede mostrar en la respuesta.
function motivoFalla(err) {
  if (!err) return 'otro';
  if (err.code === 'AI_DAILY_LIMIT_REACHED') return 'limite';
  if (err.code === 'AI_TIMEOUT') return 'tiempo';
  const msg = String(err.message || '');
  const codigo = Number(err.status) || Number((msg.match(/"code"\s*:\s*(\d{3})/) || [])[1]) || 0;
  if (codigo === 429 || /RESOURCE_EXHAUSTED/.test(msg)) return 'cuota';
  if (codigo === 401 || codigo === 403) return 'clave';
  if (codigo === 404) return 'modelo';
  if (codigo === 400) return 'solicitud';
  if (codigo >= 500 || /UNAVAILABLE|overloaded|high demand/.test(msg)) return 'saturada';
  return 'otro';
}


/* ============================================================
   RESPALDO CON OTROS PROVEEDORES Y MODELOS USADOS
============================================================ */

const RESPALDO = 'respaldo'; // Groq y, si tienen clave, Cerebras, Mistral y Cloudflare
const respaldos = () => require("../logodemocracy-api/src/services/parecido/proveedores").respaldos();
let geminiDescansaHasta = 0;

// Devuelve la misma forma que una respuesta de Gemini. El gasto lo registra presupuestoIA.
// json: pide la respuesta en modo JSON. Sin él, una cita entre comillas dentro de un texto rompe el formato.
async function pedirAlRespaldo({ prompt, stage, timeoutMs, temperature = 0.3, json = false }) {
  const { pedirTexto, pedirJSON } = require("../logodemocracy-api/src/services/parecido/proveedores");
  const r = await (json ? pedirJSON : pedirTexto)(
    [{ role: "user", content: typeof prompt === "string" ? prompt : JSON.stringify(prompt) }],
    { solo: respaldos(), idioma: false, max_tokens: 3500, temperature, modulo: "respaldo", etapa: stage, esperaMs: timeoutMs }
  );
  return { candidates: [{}], text: json ? JSON.stringify(r.datos) : r.texto, modelVersion: r.modelo, usageMetadata: {} };
}

const { anotarModelo } = require("./modelosIA");
const geminiActivo = require("./geminiActivo");
const clavePropia = require("./clavePropia");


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

  // Sin Gemini (sin clave o apagado) atiende solo el respaldo.
  const personal = clavePropia.actual();
  const hayRespaldo = !!personal || respaldos().length > 0;
  // Con clave personal atiende primero esa cuenta; Gemini queda detrás, por si ella no puede.
  let client = !personal && (geminiActivo() || !hayRespaldo) ? getVertex() : null;
  const detras = !!personal && geminiActivo();

  const requestConfig = { ...configRapida(), ...(generationConfig || {}) };

  // timeoutMs es el tiempo TOTAL de la llamada, con todos sus intentos.
  // Cada intento se corta solo; no se empieza otro si ya no alcanza a responder.
  const PER_ATTEMPT_TIMEOUT = Math.max(12000, Math.floor(timeoutMs / 3));
  const MIN_ATTEMPT_MS = 5000;
  const DELAYS_MS = [800, 2000];
  const limite = Date.now() + timeoutMs;

  // Si Gemini falla, atiende el respaldo; si tampoco puede, los otros modelos de Gemini.
  // Tras una falla, Gemini descansa un minuto y las etapas siguientes parten por el respaldo.
  const [principal, ...otros] = [model].concat(FALLBACK_MODELS.filter(m => m !== model));
  const cadena = detras ? [RESPALDO, principal, ...otros]
    : !client ? [RESPALDO]
    : !hayRespaldo ? [principal, ...otros]
    : geminiDescansaHasta > Date.now() ? [RESPALDO, principal, ...otros]
    : [principal, RESPALDO, ...otros];

  const _callGemini = async () => {
    let lastError = null;
    let claveRechazada = false;

    for (let attempt = 0; attempt < cadena.length; attempt++) {
      const actual = cadena[attempt];
      const restante = limite - Date.now();
      if (attempt > 0 && restante < MIN_ATTEMPT_MS) break;
      if (claveRechazada && actual !== RESPALDO) continue;
      const tiempo = detras && actual === RESPALDO ? Math.max(12000, Math.round(restante * 0.65)) : client || detras ? Math.min(PER_ATTEMPT_TIMEOUT, restante) : restante;
      if (actual !== RESPALDO && !client) client = getVertex();

      try {
        console.log(
          '[SOPHIA-GENAI] Intento ' + (attempt + 1) + '/' + cadena.length +
          ' model=' + actual
        );
        const response = actual === RESPALDO
          ? await pedirAlRespaldo({ prompt, stage, timeoutMs: tiempo, temperature: requestConfig.temperature, json: requestConfig.responseMimeType === 'application/json' })
          : await guardedGenerate({ client, model: actual, prompt, config: requestConfig, timeoutMs: tiempo, stage });
        anotarModelo(response?.modelVersion || actual);
        if (actual !== RESPALDO) clavePropia.anotar('comun');   // el respaldo anota el suyo
        return response;
      } catch (err) {
        const motivo = motivoFalla(err);
        // El límite diario de la plataforma vale para todos los proveedores.
        if (motivo === 'limite' || err.code === 'AI_PERSON_LIMIT_REACHED') throw err;
        // Se informa la falla de Gemini, que es el principal.
        if (actual !== RESPALDO || !lastError) lastError = err;
        if (actual !== RESPALDO) geminiDescansaHasta = Date.now() + 60000;
        claveRechazada = claveRechazada || (motivo === 'clave' && actual !== RESPALDO);

        console.warn(
          '[SOPHIA-GENAI] Falló ' + actual + ' stage=' + stage + ' motivo=' + motivo
        );
        const wait = DELAYS_MS[attempt] || 0;
        if (!hayRespaldo && !claveRechazada && attempt < cadena.length - 1 && limite - Date.now() - wait >= MIN_ATTEMPT_MS) {
          await new Promise(r => setTimeout(r, wait));
        }
      }
    }

    throw lastError || new Error('Error desconocido en llamadas a Gemini');
  };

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

    if (err && typeof err === 'object') err.motivo = motivoFalla(err);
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
  stage = "unknown",
  consulta = prompt
) {

  console.log(
    `[SOPHIA-GENAI] CALL stage=${stage} model=${model} search=true`
  );

  // Con clave personal: la plataforma pone la búsqueda (Tavily) y la cuenta de la persona, la lectura. Si Tavily no puede,
  // se verifica igual que para cualquiera: usar la propia clave no baja la calidad.
  if (clavePropia.actual()) {
    try {
      return await require("./busquedaRespaldo").verificar({
        prompt, consulta, timeoutMs: Math.round(timeoutMs * 0.6), conClave: true,
        pedir: async (p, ms) => { const r = await pedirAlRespaldo({ prompt: p, stage, timeoutMs: ms, temperature: 0.1, json: true }); anotarModelo(r.modelVersion); return r.text; }
      });
    } catch (e) {
      if (!geminiActivo() || !await clavePropia.permitirComun()) throw e;
      console.warn("[SOPHIA-GENAI] Verificación con Tavily no disponible, sigue Google:", e.message); timeoutMs = Math.round(timeoutMs * 0.4);
    }
  }

  if (!geminiActivo() && respaldos().length) {
    return require("./busquedaRespaldo").verificar({
      prompt, consulta, timeoutMs,
      pedir: async (p, ms) => {
        const r = await pedirAlRespaldo({ prompt: p, stage, timeoutMs: ms, temperature: 0.1, json: true });
        anotarModelo(r.modelVersion);
        return r.text;
      }
    });
  }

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
        config: { ...configRapida(), tools: [googleSearchTool] },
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

    if (err && typeof err === 'object') err.motivo = motivoFalla(err);
    throw err;
  }
}


/* ============================================================
   EXPORTS
============================================================ */

module.exports = {
  getVertex,
  askVertex,
  askVertexWithSearch,
  motivoFalla
};

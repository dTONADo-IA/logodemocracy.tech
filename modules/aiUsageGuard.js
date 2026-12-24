const db = require("./database");

/*
 * ============================================================
 * LOGODEMOCRACY — AI USAGE GUARD
 * ============================================================
 *
 * LÍMITE DIARIO GLOBAL:
 *
 *   US$8 por día
 *
 * Compartido por:
 *   - SOPHIA
 *   - LOGOS
 *   - Rey Filósofo
 *
 * El guard:
 *
 *   1. Consulta el consumo acumulado del día.
 *   2. Autoriza o bloquea ANTES de llamar a Gemini.
 *   3. Registra el consumo REAL después de la respuesta.
 *
 * ============================================================
 */

const DAILY_LIMIT_USD = Number(
  process.env.AI_DAILY_LIMIT_USD || "8"
);

const COST_PER_MILLION_INPUT_USD = Number(
  process.env.AI_COST_INPUT_PER_MILLION_USD || "0.30"
);

const COST_PER_MILLION_OUTPUT_USD = Number(
  process.env.AI_COST_OUTPUT_PER_MILLION_USD || "2.50"
);

/* ============================================================
   LÍMITE VIGENTE
   Se puede cambiar desde el panel de control (colección ai_ajustes).
   Sin ajuste, o si la base nunca respondió, rige AI_DAILY_LIMIT_USD.
============================================================ */

const TOPE_LIMITE_USD = Number(process.env.AI_DAILY_LIMIT_MAX_USD || "50");
let limite = { usd: null, hasta: 0 };

async function limiteDiario() {
  if (Date.now() >= limite.hasta) {
    try {
      const d = await (await db.connect()).collection("ai_ajustes").findOne({ _id: "limite" });
      const usd = d && typeof d.usd === "number" && d.usd >= 0 ? Math.min(d.usd, TOPE_LIMITE_USD) : null;
      limite = { usd, hasta: Date.now() + 30000 };
    } catch (e) {
      limite.hasta = Date.now() + 5000;
    }
  }
  return limite.usd === null ? DAILY_LIMIT_USD : limite.usd;
}

async function fijarLimite(usd, por) {
  await (await db.connect()).collection("ai_ajustes").updateOne(
    { _id: "limite" }, { $set: { usd, por, fecha: new Date() } }, { upsert: true });
  limite = { usd, hasta: Date.now() + 30000 };
}

/* ============================================================
   COSTO
============================================================ */

function calculateEstimatedCost({
  promptTokens = 0,
  outputTokens = 0,
  thoughtsTokens = 0
}) {
  // Gemini cobra los tokens de "pensamiento" como salida.
  outputTokens = (Number(outputTokens) || 0) + (Number(thoughtsTokens) || 0);

  const inputCost =
    (Number(promptTokens) / 1_000_000) *
    COST_PER_MILLION_INPUT_USD;

  const outputCost =
    (Number(outputTokens) / 1_000_000) *
    COST_PER_MILLION_OUTPUT_USD;

  return inputCost + outputCost;
}

/* ============================================================
   PRÓXIMO REINICIO
============================================================ */

function getNextResetAt() {
  const now = new Date();

  const reset = new Date(now);

  // El consumo se agrupa por día UTC (database.getDailyAIUsage),
  // así que el reinicio también es a medianoche UTC.
  reset.setUTCHours(24, 0, 0, 0);

  return reset.toISOString();
}

/* ============================================================
   AUTORIZACIÓN
============================================================ */

/**
 * Comprueba si existe presupuesto diario disponible.
 *
 * IMPORTANTE:
 * Esta función se ejecuta ANTES de realizar la llamada
 * real a Gemini.
 *
 * No registra consumo.
 */

async function canUseAI() {
  const usage =
    await db.getDailyAIUsage();

  const tope = await limiteDiario();

  const currentCost =
    Number(usage.totalCostUsd || 0);

  const remaining =
    Math.max(
      0,
      tope - currentCost
    );

  const allowed =
    currentCost < tope;

  return {
    allowed,

    limitUsd:
      tope,

    usedUsd:
      currentCost,

    remainingUsd:
      remaining,

    date:
      usage.date,

    calls:
      Number(usage.calls || 0),

    totalTokens:
      Number(usage.totalTokens || 0)
  };
}

/* ============================================================
   ENFORCEMENT
============================================================ */

/**
 * Bloquea la llamada a Gemini cuando el límite diario
 * ya fue alcanzado.
 *
 * Este error es intencional y controlado.
 * Los endpoints lo transforman en HTTP 429.
 */

async function enforceAILimit(stage = "unknown") {
  const status =
    await canUseAI();

  if (status.allowed) {
    return status;
  }

  const error =
    new Error(
      "El límite diario de procesamiento de IA ha sido alcanzado."
    );

  error.code =
    "AI_DAILY_LIMIT_REACHED";

  error.stage =
    stage;

  error.limitUsd =
    status.limitUsd;

  error.usedUsd =
    status.usedUsd;

  error.remainingUsd =
    status.remainingUsd;

  error.resetAt =
    getNextResetAt();

  throw error;
}


/* ============================================================
   RESERVA ATÓMICA DE PRESUPUESTO
   ============================================================
 *
 * Problema que resuelve: antes se consultaba el gasto y se
 * registraba el costo DESPUÉS de la respuesta. Diez llamadas
 * simultáneas veían "queda presupuesto" y pasaban las diez.
 *
 * Ahora cada llamada RESERVA su costo estimado (pesimista) antes
 * de salir hacia Gemini. La reserva se hace con una actualización
 * condicional en MongoDB, que es atómica aunque haya varias
 * instancias serverless a la vez:
 *
 *   gasto_registrado + reservas_en_curso + esta_estimación <= límite
 *
 * Al terminar, la reserva se libera y el costo real queda en
 * ai_usage. El orden (primero registrar, después liberar) hace
 * que el gasto nunca quede contado cero veces; a lo sumo, un
 * instante contado dos veces, lo que solo vuelve el control más
 * estricto.
 *
 * Colección: ai_budget_daily  { _id: "AAAA-MM-DD", reservedUsd, releases }
 *
 * Si una función serverless muere a mitad de una llamada, su
 * reserva queda "pegada" hasta el cambio de día: el sistema queda
 * un poco más conservador, nunca más permisivo.
 */

const RESERVE_OUTPUT_TOKENS = Number(
  process.env.AI_RESERVE_OUTPUT_TOKENS || "8192"
);

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Estimación pesimista del costo de UNA llamada, antes de hacerla.
 * Entrada: ~1 token cada 3 caracteres (el español rinde ~4).
 * Salida: el máximo configurado (incluye tokens de "pensamiento").
 */
function estimateCallCostUsd({ promptChars = 0, maxOutputTokens = null } = {}) {
  const promptTokens = Math.ceil((Number(promptChars) || 0) / 3);
  const outputTokens = Number(maxOutputTokens) > 0
    ? Number(maxOutputTokens)
    : RESERVE_OUTPUT_TOKENS;
  return calculateEstimatedCost({ promptTokens, outputTokens });
}

function limitError(stage, usedUsd, reservedUsd, tope) {
  const error = new Error(
    "El límite diario de procesamiento de IA ha sido alcanzado."
  );
  error.code = "AI_DAILY_LIMIT_REACHED";
  error.stage = stage;
  error.limitUsd = tope;
  error.usedUsd = usedUsd;
  error.reservedUsd = reservedUsd;
  error.remainingUsd = Math.max(0, tope - usedUsd - reservedUsd);
  error.resetAt = getNextResetAt();
  return error;
}

async function budgetCollection() {
  const database = await db.connect();
  return database.collection("ai_budget_daily");
}

/**
 * Reserva presupuesto para una llamada. Lanza AI_DAILY_LIMIT_REACHED
 * si no cabe. Devuelve un objeto que luego se entrega a settle/release.
 */
async function reserveAIBudget({ stage = "unknown", estimateUsd }) {
  const estimate = Math.max(0, Number(estimateUsd) || 0);
  const key = todayKey();
  const col = await budgetCollection();
  const tope = await limiteDiario();

  // Crear el documento del día si no existe (carrera segura).
  try {
    await col.updateOne(
      { _id: key },
      { $setOnInsert: { reservedUsd: 0, releases: 0, createdAt: new Date() } },
      { upsert: true }
    );
  } catch (e) {
    if (e && e.code !== 11000) throw e;
  }

  // Sophia reserva hasta 5 llamadas a la vez: con pocos intentos, chocar entre
  // ellas se confundía con haber llegado al límite.
  for (let intento = 0; intento < 15; intento++) {
    const doc = await col.findOne({ _id: key });
    const reservedUsd = Number(doc && doc.reservedUsd) || 0;
    const releases = Number(doc && doc.releases) || 0;

    const usage = await db.getDailyAIUsage();
    const usedUsd = Number(usage.totalCostUsd || 0);

    if (usedUsd + reservedUsd + estimate > tope) {
      console.warn(
        `[AI-GUARD] BLOQUEADO stage=${stage} used_usd=${usedUsd.toFixed(4)}` +
        ` reserved_usd=${reservedUsd.toFixed(4)} estimate_usd=${estimate.toFixed(4)}` +
        ` limit_usd=${tope}`
      );
      throw limitError(stage, usedUsd, reservedUsd, tope);
    }

    // Condición: nadie reservó ni liberó entre la lectura y ahora.
    const r = await col.updateOne(
      { _id: key, reservedUsd: doc.reservedUsd, releases },
      { $inc: { reservedUsd: estimate } }
    );

    if (r.modifiedCount === 1) {
      return { key, stage, estimateUsd: estimate, settled: false };
    }
    // Otro proceso tocó el contador: volver a leer y reintentar.
    await new Promise(res => setTimeout(res, 20 + Math.random() * 60));
  }

  // Mucha contención: por prudencia, no se autoriza.
  throw limitError(stage, NaN, NaN, tope);
}

/**
 * Libera una reserva. Llamar SIEMPRE después de haber registrado
 * el costo real en ai_usage (o cuando no hubo costo).
 */
async function releaseAIBudget(reservation) {
  if (!reservation || reservation.settled) return;
  reservation.settled = true;
  try {
    const col = await budgetCollection();
    await col.updateOne(
      { _id: reservation.key },
      { $inc: { reservedUsd: -reservation.estimateUsd, releases: 1 } }
    );
  } catch (e) {
    // Si falla, la reserva queda pegada: más estricto, nunca más permisivo.
    console.error("[AI-GUARD] No se pudo liberar la reserva:", e.message);
  }
}

/* ============================================================
   REGISTRO
============================================================ */

/**
 * Registra una llamada REAL a Gemini.
 */

async function registerAIUsage({
  module = "unknown",
  stage = "unknown",
  model = "unknown",
  userId = null,
  sessionId = null,

  promptTokens = 0,
  outputTokens = 0,
  thoughtsTokens = 0,
  totalTokens = 0,

  durationMs = null,
  success = true,
  error = null
}) {
  const costUsd =
    calculateEstimatedCost({
      promptTokens,
      outputTokens,
      thoughtsTokens
    });

  const record = {
    module,
    stage,
    model,

    userId,
    sessionId,

    promptTokens:
      Number(promptTokens) || 0,

    outputTokens:
      Number(outputTokens) || 0,

    thoughtsTokens:
      Number(thoughtsTokens) || 0,

    totalTokens:
      Number(totalTokens) || 0,

    estimatedCostUsd:
      costUsd,

    durationMs:
      durationMs === null
        ? null
        : Number(durationMs),

    success:
      Boolean(success),

    error:
      error || null,

    timestamp:
      new Date()
  };

  await db.saveAIUsage(record);

  return record;
}

/* ============================================================
   ESTADO PÚBLICO
============================================================ */

async function getAIUsageStatus() {
  const usage =
    await db.getDailyAIUsage();

  const usedUsd =
    Number(usage.totalCostUsd || 0);

  const tope = await limiteDiario();

  return {
    date:
      usage.date,

    limitUsd:
      tope,

    usedUsd,

    remainingUsd:
      Math.max(
        0,
        tope - usedUsd
      ),

    blocked:
      usedUsd >= tope,

    calls:
      Number(usage.calls || 0),

    totalTokens:
      Number(usage.totalTokens || 0),

    resetAt:
      getNextResetAt()
  };
}

/* ============================================================
   EXPORTS
============================================================ */

module.exports = {
  DAILY_LIMIT_USD,
  TOPE_LIMITE_USD,
  limiteDiario,
  fijarLimite,

  calculateEstimatedCost,

  canUseAI,

  enforceAILimit,

  registerAIUsage,

  getAIUsageStatus,

  estimateCallCostUsd,

  reserveAIBudget,

  releaseAIBudget,

  getNextResetAt
};

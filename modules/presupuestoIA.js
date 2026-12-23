// Presupuesto diario para las llamadas de IA que no pasan por vertexClient:
// Clío, Ágora y ¿En qué se parece? Usa el mismo límite y el mismo registro que Sophia, Logos y el tutor.
//
//  - Gemini: reserva su costo antes de salir y registra el real al terminar.
//  - Groq: se usa dentro de su cuota gratuita, así que cuesta 0 y no descuenta presupuesto; el consumo
//    se registra igual. Si algún día se paga, basta definir AI_GROQ_INPUT_USD_PER_1M y AI_GROQ_OUTPUT_USD_PER_1M.
//  - prioritario: registra el gasto, pero no se bloquea. Solo para el cuidado de las personas en Ágora:
//    que otros módulos agoten el presupuesto no puede apagar esa revisión.
'use strict';
const guard = require('./aiUsageGuard');
const db = require('./database');

const tarifa = nombre => { const n = Number(process.env[nombre] || '0'); return Number.isFinite(n) && n > 0 ? n : 0; };

function costo(proveedor, entrada, salida) {
  if (proveedor === 'groq_personal') return 0; // la paga la persona
  if (proveedor === 'groq') return (entrada * tarifa('AI_GROQ_INPUT_USD_PER_1M') + salida * tarifa('AI_GROQ_OUTPUT_USD_PER_1M')) / 1e6;
  return guard.calculateEstimatedCost({ promptTokens: entrada, outputTokens: salida });
}

// uso: el objeto «usage» de una respuesta compatible con OpenAI.
function tokens(uso) {
  const n = v => Math.max(0, Number(v) || 0);
  const entrada = n(uso && uso.prompt_tokens), total = n(uso && uso.total_tokens);
  // El «pensamiento» puede venir solo en el total, y se cobra como salida.
  return { entrada, salida: Math.max(n(uso && uso.completion_tokens), total - entrada), total };
}

async function registrar(dato) {
  let reloj;
  const limite = new Promise((_, no) => { reloj = setTimeout(() => no(new Error('la base de datos tardó demasiado')), 3000); });
  try { await Promise.race([db.saveAIUsage(Object.assign({ timestamp: new Date() }, dato)), limite]); return true; }
  catch (e) { console.error('[PRESUPUESTO-IA] No se pudo registrar el consumo:', e.message); return false; }
  finally { clearTimeout(reloj); }
}

/**
 * Hace una llamada de IA dentro del presupuesto.
 * llamar() debe devolver { status, uso, vencida }: status HTTP (0 si no hubo respuesta),
 * uso (usage del proveedor) y vencida (true si se canceló por tiempo). Lo devuelto pasa intacto.
 * Lanza AI_DAILY_LIMIT_REACHED (status 429) si no queda presupuesto.
 */
async function conPresupuesto({ modulo, etapa, proveedor, modelo, mensajes, maxTokens, prioritario = false }, llamar) {
  const caracteres = (mensajes || []).reduce((n, m) => n + String((m && m.content) || '').length, 0);
  const estimado = costo(proveedor, Math.ceil(caracteres / 3), Number(maxTokens) || 8192);
  let reserva = null;
  if (estimado > 0) {
    try { reserva = await guard.reserveAIBudget({ stage: etapa, estimateUsd: estimado }); }
    catch (e) {
      if (!prioritario) {
        if (e.code === 'AI_DAILY_LIMIT_REACHED') { e.status = 429; e.message = 'La plataforma llegó a su límite de IA por hoy. Intenta de nuevo más tarde.'; }
        throw e;
      }
    }
  }
  const inicio = Date.now();
  let registrado = true;
  try {
    const r = await llamar();
    // Un error del proveedor no se cobra; una espera vencida sí, con la estimación, porque pudo facturarse.
    if (r.status === 200 || r.vencida) {
      const t = tokens(r.uso);
      const sinDato = !!r.vencida || (!t.total && !t.entrada);
      const usd = sinDato ? estimado : costo(proveedor, t.entrada, t.salida);
      registrado = await registrar({
        module: modulo, stage: etapa, model: modelo, modelVersion: modelo, provider: proveedor,
        inputTokens: t.entrada, outputTokens: t.salida, thoughtsTokens: 0, totalTokens: t.total,
        estimatedCostUsd: usd, costEstimatedOnly: sinDato, durationMs: Date.now() - inicio, success: r.status === 200
      });
    }
    return r;
  } finally {
    // Si el costo no quedó registrado, la reserva se conserva: así el gasto no se pierde de vista.
    if (reserva && registrado) await guard.releaseAIBudget(reserva);
  }
}

module.exports = { conPresupuesto, costo, tokens };

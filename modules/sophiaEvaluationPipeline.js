// modules/sophiaEvaluationPipeline.js
// Pipeline de evaluación SOPHIA v4.0
// Coordina la secuencia cognitiva: Sophia Engine → Semantic Review → Fact Checker → Gemini Review

const SophiaEngineV4 = require("../assets/js/sophiaEngineV4");
const { extractClaims, extractionCoverage } = require("./claimExtractor");
const { normalizeClaims } = require("./claimNormalizer");
const { verifyClaims } = require("./evidencePipeline");
const { procesarPenalizaciones } = require("./semanticReview");
const { conModelos } = require("./modelosIA");
const { generateGeminiReview } = require("./sophiaGeminiReview");

// ─── Registro de Versiones Cognitivas ─────────────────────
const VERSIONS = {
  protocol: "4.0",
  engine: SophiaEngineV4.version || "4.0",
  semantic_review: "3.0",
  fact_checker: "1.1",
  gemini_review: "1.2"
};

const evaluateText = SophiaEngineV4.evaluate.bind(SophiaEngineV4);

// Máximo de afirmaciones que se verifican con búsqueda por documento.
// Academia usa 5; aquí algo más, porque es el análisis principal.
// Las que excedan el límite se informan, no se ocultan.
const MAX_FACTUAL_CHECKS = Number(process.env.SOPHIA_MAX_FACTUAL_CHECKS || "8");

/*
 * Estados de la verificación factual (el informe siempre dice cuál):
 *   sin_afirmaciones  → se analizó y no hay afirmaciones empíricas verificables
 *   verificada        → había afirmaciones y todas se verificaron
 *   incompleta        → se verificó solo una parte (texto truncado, límite
 *                       de afirmaciones o errores técnicos en algunas)
 *   no_realizada      → la extracción o verificación falló por completo
 */
// Vercel corta la solicitud a los 60 segundos y entonces no llega nada. Las
// etapas con IA terminan antes: es mejor un informe parcial y declarado.
const TIEMPO_ETAPAS_MS = 34000;
const TIEMPO_TOTAL_MS = 54000;

console.log(`🧠 Sophia Engine cargado (v${VERSIONS.engine})`);

/**
 * Evalúa un documento siguiendo el pipeline cognitivo completo de SOPHIA.
 *
 * @param {Object} params - Parámetros de evaluación
 * @param {string} params.text - Texto completo del documento
 * @returns {Object} Informe final de evaluación estructurado por capas
 */
async function evaluate({ text }) {
  const inicio = Date.now();
  const hastaEtapas = inicio + TIEMPO_ETAPAS_MS;
  console.log("📊 Iniciando Pipeline Cognitivo");
  console.log(`📝 Texto recibido (${text?.length || 0} caracteres)`);

  if (!text || text.trim().length === 0) {
    console.log("❌ Texto vacío");
    throw new Error("Texto requerido");
  }

  // ─── PIPELINE STEP 1: Sophia Engine (Determinista) ──────
  console.log("🔍 PIPELINE STEP 1: Ejecutando evaluación local (Sophia Engine)...");
  const localResult = evaluateText(text);
  if (!localResult) {
    console.log("❌ Error en evaluación local");
    throw new Error("Error al evaluar el texto");
  }
  console.log(`✅ Evaluación local completada. Evidencias: ${localResult.evidencias?.length || 0}`);

  // ─── PIPELINE STEPS 2 & 3: Ejecución en Paralelo ────────
  console.log("🔍 PIPELINE STEPS 2 & 3: Iniciando Revisión Semántica y Auditoría Factual en paralelo...");
  
  // Etapas que no terminaron bien: el informe lo declara en "completitud".
  const etapasFallidas = [];
  // Por qué falló la IA (cuota, tiempo, saturada…), sin detalles internos.
  const motivosIA = new Set();

  const semanticTask = (async () => {
    let evidenciasOriginales = localResult.evidencias || [];
    const activacionesRutaInf = [];

    // Extraer activaciones RUTA-INF para Semantic Review sin modificar localResult
    if (localResult.fases && Array.isArray(localResult.fases)) {
      localResult.fases.forEach(fase => {
        if (fase.infracciones && Array.isArray(fase.infracciones)) {
          fase.infracciones.forEach(inf => {
            if (inf.saltos && Array.isArray(inf.saltos) && inf.saltos.length > 0) {
              inf.saltos.forEach(salto => {
                activacionesRutaInf.push({
                  id_senal: `RUTA-INF:${salto && salto.tipo ? salto.tipo : activacionesRutaInf.length}`,
                  atomo: null,
                  criterio: "RUTA-INF - Ruta Inferencial (Dato→Interpretación→Causalidad→Generalización→Propuesta)",
                  fragmento: text ? text.substring(0, 1500) : "Fragmento no disponible",
                  perfil: localResult.naturaleza_documental || "No especificado",
                  fase: "fase2",
                  indicador_activado: typeof salto === 'string' ? salto : JSON.stringify(salto),
                  severidad_base: inf.penalizacion || inf.puntaje || inf.severidad_base || 0
                });
              });
            }
          });
        }
      });
    }

    const totalActivaciones = [...evidenciasOriginales, ...activacionesRutaInf];

    console.log(`🔍 Semantic Review: evidencias originales: ${evidenciasOriginales.length}`);
    console.log(`🔍 Semantic Review: activaciones RUTA-INF agregadas: ${activacionesRutaInf.length}`);
    console.log(`🔍 Semantic Review: total de activaciones: ${totalActivaciones.length}`);

    if (totalActivaciones.length > 0) {
      try {
        const review = await procesarPenalizaciones(totalActivaciones, text, hastaEtapas);
        const fallosRevision = review.filter(e => e.revision_semantica?.error_tecnico === true);
        if (fallosRevision.length > 0) {
          fallosRevision.forEach(e => motivosIA.add(e.revision_semantica.motivo || "otro"));
          etapasFallidas.push(`semantic_review:${fallosRevision.length}_de_${review.length}`);
        }
        const falsosPositivos = review.filter(e => e.revision_semantica?.falso_positivo === true);
        console.log(`✅ Revisión Semántica completada. ${falsosPositivos.length} falsos positivos detectados.`);
        return review;
      } catch (semanticError) {
        console.error("❌ Error en Revisión Semántica:", semanticError);
        etapasFallidas.push("semantic_review");
        return [];
      }
    } else {
      console.log("⏩ No hay penalizaciones para revisar.");
      return [];
    }
  })();

  const factualTask = (async () => {
    const cobertura = extractionCoverage(text);
    try {
      const rawClaims = await extractClaims(text, 20000);
      const normalizedClaims = await normalizeClaims(rawClaims);
      const verificablesTodos = normalizedClaims.filter(c => c.verificable);
      const noAplicables = normalizedClaims.filter(c => !c.verificable);

      const verificables = verificablesTodos.slice(0, MAX_FACTUAL_CHECKS);
      const omitidas = verificablesTodos.slice(MAX_FACTUAL_CHECKS);

      const confiabilidad = await verifyClaims(verificables, 50000, hastaEtapas);
      confiabilidad.claims_no_aplicables = noAplicables;
      confiabilidad.claims_no_verificados_por_limite = omitidas.map(c => ({
        claim_id: c.claim_id,
        canonical_text: c.canonical_text
      }));

      const conErrorTecnico = [
        ...(confiabilidad.claims_verificados || []),
        ...(confiabilidad.claims_refutados || []),
        ...(confiabilidad.claims_en_conflicto || []),
        ...(confiabilidad.claims_evidencia_insuficiente || []),
        ...(confiabilidad.claims_no_comprobados || [])
      ].filter(c => c.error_tecnico === true && motivosIA.add(c.motivo || "otro")).length;

      let estado;
      if (verificablesTodos.length === 0 && !cobertura.truncado) {
        estado = "sin_afirmaciones";
      } else if (conErrorTecnico > 0 && conErrorTecnico === verificables.length) {
        estado = "no_realizada";
      } else if (conErrorTecnico > 0 || omitidas.length > 0 || cobertura.truncado) {
        estado = "incompleta";
      } else {
        estado = "verificada";
      }

      if (estado === "no_realizada" || conErrorTecnico > 0) {
        etapasFallidas.push(`factual_verification:${conErrorTecnico}_de_${verificables.length}`);
      }

      confiabilidad.estado_verificacion = estado;
      confiabilidad.cobertura = {
        ...cobertura,
        afirmaciones_detectadas: verificablesTodos.length,
        afirmaciones_verificadas: verificables.length - conErrorTecnico,
        afirmaciones_con_error_tecnico: conErrorTecnico,
        afirmaciones_omitidas_por_limite: omitidas.length
      };

      console.log(`✅ Verificación factual: estado=${estado}. Verificados: ${confiabilidad.claims_verificados?.length || 0}`);
      return confiabilidad;
    } catch (factualError) {
      console.error("❌ Error en verificación factual:", factualError);
      etapasFallidas.push("claim_extraction");
      motivosIA.add(factualError.motivo || "otro");
      return {
        error: "La verificación factual no está disponible en este momento.",
        estado_verificacion: "no_realizada",
        cobertura,
        claims_verificados: [],
        claims_refutados: [],
        claims_en_conflicto: [],
        claims_evidencia_insuficiente: [],
        claims_no_comprobados: [],
        claims_no_aplicables: []
      };
    }
  })();

  // Esperamos que ambas tareas concurrentes terminen
  const [semanticReview, confiabilidadFactual] = await Promise.all([semanticTask, factualTask]);

  // ─── PIPELINE STEP 4: Gemini Review (Interpretación) ────
  console.log("🤖 PIPELINE STEP 4: Revisión de Gemini...");
  let geminiReview = null;
  try {
    geminiReview = await generateGeminiReview(text, localResult, confiabilidadFactual, semanticReview, Math.max(12000, inicio + TIEMPO_TOTAL_MS - Date.now()));
    if (geminiReview && geminiReview.error_tecnico) {
      etapasFallidas.push("gemini_review");
      motivosIA.add(geminiReview.motivo);
    } else console.log("✅ Revisión de Gemini completada");
  } catch (llmError) {
    console.error("❌ Error en Gemini review:", llmError);
    etapasFallidas.push("gemini_review");
    geminiReview = { error: "Revisión global no disponible" };
  }

  // ─── PIPELINE STEP 5: Ensamblar informe final ───────────
  console.log("📊 PIPELINE STEP 5: Ensamblando informe final...");
  const finalReport = {
    protocol_version: VERSIONS.protocol,
    evaluated_at: new Date().toISOString(),
    
    local: localResult,
    semantic_review: semanticReview,
    confiabilidad_factual: confiabilidadFactual,
    gemini_review: geminiReview,

    // El informe declara si está completo o si alguna etapa falló.
    // "partial" no es un error del documento: es una limitación técnica
    // de esta evaluación, y debe mostrarse como tal.
    completitud: {
      status: etapasFallidas.length === 0 ? "complete" : "partial",
      etapas_fallidas: etapasFallidas,
      motivos_ia: [...motivosIA],
      verificacion_factual: confiabilidadFactual && confiabilidadFactual.estado_verificacion
    },
    
    metadata: {
      module_versions: VERSIONS,
      evidence_density: localResult.evidencias
        ? localResult.evidencias.length / (text.split(/\s+/).length || 1)
        : 0
    }
  };
  
  console.log("🏁 PIPELINE COMPLETE");
  return finalReport;
}

module.exports = { evaluate: datos => conModelos(() => evaluate(datos)) };

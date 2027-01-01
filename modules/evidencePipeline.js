// modules/evidencePipeline.js
// Pipeline de verificación de afirmaciones.
// Gemini nunca verifica hechos de memoria. Gemini interpreta evidencia
// recuperada por búsqueda real de Google (grounding de Vertex AI).
//
// V1 (anterior): búsqueda simulada — searchWeb() siempre devolvía [].
// V2 (esta versión): askVertexWithSearch() activa la búsqueda real de
// Google directamente en la misma llamada — ya no hace falta un paso
// de búsqueda separado.

const { askVertexWithSearch } = require("./vertexClient");

const ESTADOS = ["verificado", "refutado", "evidencia_en_conflicto", "evidencia_insuficiente"];

const idiomaIA = require("./idiomaIA"), lugarComun = require("./lugarComun");

const plano = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

// Explicaciones que escribe el código, no la IA: la pantalla las traduce.
const FIJAS = {
  sinLugar: "No quedó claro de qué lugar habla la afirmación.",
  otroLugar: "Las fuentes encontradas no hablan del mismo lugar.",
  supuesto: "Hay fuentes de Chile sobre el tema, pero no alcanzan para confirmar ni desmentir este dato.",
  noContradicen: "Las fuentes encontradas no contradicen directamente la afirmación.",
  sinResultados: "La búsqueda no entregó resultados."
};

/*
 * Regla fija, sin IA: lo que pasa en un país no confirma ni desmiente lo que se dice de otro.
 * Devuelve por qué no se puede concluir, o null. Al 29-12-2026 la IA refutó un dato de Chile con cifras de México.
 */
function motivoLugar(claim, evaluation) {
  const suyo = lugarComun(claim.lugar), hallado = lugarComun(evaluation.lugar_fuentes), insuficiente = evaluation.estado === "evidencia_insuficiente";
  if (suyo === "no aplica") return null;
  if (suyo === "no dicho") return insuficiente ? null : FIJAS.sinLugar;
  if (!suyo) return evaluation.estado === "refutado" ? FIJAS.sinLugar : null;
  // También si ya era insuficiente: una explicación con cifras de otro país solo confunde.
  if (insuficiente && !hallado) return null;
  if (!hallado || !(hallado.includes(suyo) || suyo.includes(hallado))) return FIJAS.otroLugar;
  return claim.lugar_supuesto && evaluation.estado === "refutado" ? FIJAS.supuesto : null;
}

// Si el texto no dice el país, se busca en este y la pantalla lo avisa. Solo para quien usa el sitio en español:
// a quien escribe desde Australia no se le comprueba su dato con cifras de Chile. Ahí se dice que falta el lugar.
const PAIS_SUPUESTO = "Chile";
const conLugar = claim => plano(claim.lugar) === "no dicho" && idiomaIA.idioma() === "es" ? { ...claim, lugar: PAIS_SUPUESTO, lugar_supuesto: true } : claim;

/**
 * Evalúa un claim usando búsqueda real de Google (vía Vertex grounding).
 * Gemini solo interpreta lo que la búsqueda real encontró — nunca decide
 * el estado a partir de su conocimiento entrenado.
 */
async function evaluateClaim(claim, timeoutMs = 50000) {
  const prompt = `
Eres un evaluador de evidencia del sistema SOPHIA. Verifica la siguiente afirmación
usando búsqueda de información actual y real, no tu conocimiento entrenado.

Claim: "${claim.canonical_text}"
Tipo: ${claim.tipo}
Lugar del que habla: ${claim.lugar || "no dicho"}

REGLAS ABSOLUTAS:
- Basate únicamente en los resultados de búsqueda reales que obtengas en este momento.
- Si la búsqueda no arroja información concluyente, el estado es OBLIGATORIAMENTE "evidencia_insuficiente".
- NUNCA inventes fuentes ni verificaciones sin datos reales de búsqueda.
- Solo asigna "verificado" si encontraste fuentes concretas que respaldan el claim.
- Solo asigna "refutado" si encontraste fuentes concretas que contradicen el claim.
- Para verificar o refutar, la fuente debe hablar de lo mismo: el mismo lugar, el mismo período y la misma medida. Si habla de otro país, de otro período o de una parte del período, el estado es "evidencia_insuficiente" y lo explicas.
- No encontrar la cifra NO la contradice: en ese caso el estado es "evidencia_insuficiente".
- Asigna "evidencia_en_conflicto" si las fuentes encontradas se contradicen entre sí.

Devuelve EXCLUSIVAMENTE un JSON, sin texto adicional, sin comillas de markdown:
{
  "estado": "verificado|refutado|evidencia_en_conflicto|evidencia_insuficiente",
  "justificacion": "breve explicación de por qué, basada en lo que encontraste en la búsqueda",
  "lugar_fuentes": "país del que hablan las fuentes, y la ciudad o región si corresponde"
}${idiomaIA.idioma() === "es" ? "" : `

IDIOMA: escribe el valor de "justificacion" en ${idiomaIA.IDIOMAS[idiomaIA.idioma()]}. Los valores de "estado" y "lugar_fuentes" van siempre en español.`}`;

  const { text, sources } = await askVertexWithSearch(
    prompt,
    undefined,
    timeoutMs,
    "factual_verification",
    // La búsqueda lleva el lugar: «desempleo 2025» a secas trae noticias de cualquier país.
    claim.lugar && !/^no (dicho|aplica)$/.test(plano(claim.lugar)) && !plano(claim.canonical_text).includes(plano(claim.lugar)) ? `${claim.canonical_text} ${claim.lugar}` : claim.canonical_text
  );

  // Tolera texto alrededor del JSON. Si no se entiende, es una falla técnica: nunca «evidencia insuficiente».
  const crudo = String(text || ""), ini = crudo.indexOf("{"), fin = crudo.lastIndexOf("}");
  let evaluation = null;
  try { evaluation = JSON.parse(crudo.slice(ini, fin + 1)); } catch (err) { /* se declara abajo */ }
  if (!evaluation || !ESTADOS.includes(evaluation.estado)) throw Object.assign(new Error("No se entendió la respuesta del evaluador"), { motivo: "formato" });
  const porLugar = motivoLugar(claim, evaluation);
  if (porLugar) return { estado: "evidencia_insuficiente", justificacion: porLugar, fuentes_relevantes: porLugar === FIJAS.supuesto ? sources || [] : [] };
  // Sin fuentes a la vista no se puede decir que algo está verificado o refutado.
  if (evaluation.estado !== "evidencia_insuficiente" && !(sources && sources.length)) throw Object.assign(new Error("La búsqueda no entregó fuentes"), { motivo: "sin_fuentes" });

  // Las fuentes son las reales que devolvió la búsqueda de Google — nunca
  // las inventa Gemini, y solo se adjuntan si efectivamente hubo búsqueda.
  evaluation.fuentes_relevantes = sources;
  return evaluation;
}

// Cuántas verificaciones con búsqueda corren a la vez. Antes eran todas
// juntas (Promise.all sin tope): un documento con muchas afirmaciones
// disparaba decenas de llamadas simultáneas al proveedor.
const FACTUAL_CONCURRENCY = Math.max(1, Number(process.env.FACTUAL_CONCURRENCY || "3"));

async function mapConLimite(items, limite, fn) {
  const resultados = new Array(items.length);
  let siguiente = 0;
  async function trabajador() {
    while (siguiente < items.length) {
      const i = siguiente++;
      resultados[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limite, items.length) }, trabajador));
  return resultados;
}

// hasta: momento (ms) en que debe terminar. Lo que no alcanza a verificarse
// queda como error técnico, nunca como "sin evidencia".
async function verifyClaims(claims, timeoutMs = 50000, hasta = Infinity) {
  const results = {
    claims_verificados: [],
    claims_refutados: [],
    claims_en_conflicto: [],
    claims_evidencia_insuficiente: [],
    claims_no_comprobados: [] // la comprobación falló: no dice nada sobre el hecho
  };

  // En paralelo, pero con tope (FACTUAL_CONCURRENCY) y conservando el orden.
  const evaluaciones = await mapConLimite(
    claims.map(conLugar),
    FACTUAL_CONCURRENCY,
    async (claim) => {
      console.log(`   🔎 Verificando con búsqueda real (Vertex grounding): "${claim.canonical_text.substring(0, 80)}..."`);
      try {
        const restante = hasta - Date.now();
        if (restante < 5000) throw Object.assign(new Error("No alcanzó el tiempo para verificar esta afirmación"), { motivo: "tiempo" });
        const evaluation = await evaluateClaim(claim, Math.min(timeoutMs, restante));
        return { claim, evaluation };
      } catch (err) {
        console.error(`   ❌ Error al verificar claim ${claim.claim_id}:`, err.message);

        return {
          claim,
          evaluation: {
            estado: "no_comprobado",
            fuentes_relevantes: [],
            error_tecnico: true,
            motivo: err.motivo || "otro"
          }
        };
      }
    }
  );

  for (const { claim, evaluation } of evaluaciones) {
    const entry = {
      claim_id: claim.claim_id,
      canonical_text: claim.canonical_text,
      original_texts: claim.original_texts,
      estado: evaluation.estado,
      fuentes: evaluation.fuentes_relevantes || [],
      ...(evaluation.justificacion ? { justificacion: String(evaluation.justificacion).slice(0, 600) } : {}),
      ...(Object.values(FIJAS).includes(evaluation.justificacion) ? { justificacion_fija: true } : {}),
      ...(claim.lugar_supuesto ? { lugar_supuesto: claim.lugar } : {}),
      ...(evaluation.error_tecnico === true
        ? {
            error_tecnico: true,
            motivo: evaluation.motivo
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
      case 'no_comprobado':
        results.claims_no_comprobados.push(entry);
        break;
      default:
        results.claims_evidencia_insuficiente.push(entry);
    }
  }

  return results;
}

module.exports = { verifyClaims };

// modules/claimExtractor.js
// Extrae ÚNICAMENTE afirmaciones empíricas y estadísticas verificables del texto.
// No verifica hechos, no opina, actúa como un filtro estricto de datos duros.

const { askVertex } = require("./vertexClient");

// Caracteres del documento que se envían al extractor.
// Lo que quede fuera NO se verifica: los pipelines lo informan
// en estado_verificacion / cobertura para no dar una falsa sensación
// de verificación completa.
const EXTRACTION_CHAR_LIMIT = Number(process.env.CLAIM_EXTRACTION_CHAR_LIMIT || "8000");

/**
 * Cobertura del extractor para un texto: cuánto se analizó realmente.
 */
function extractionCoverage(text) {
  const total = (text || "").length;
  const analizados = Math.min(total, EXTRACTION_CHAR_LIMIT);
  return {
    caracteres_totales: total,
    caracteres_analizados: analizados,
    truncado: total > EXTRACTION_CHAR_LIMIT
  };
}

const plano = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const PAISES_EN_SIGLA = ["eeuu", "ee.uu.", "ee. uu.", "ee.uu", "usa", "u.s.", "us", "uk", "ue", "urss", "onu"];
// El lugar vale solo si está escrito en el texto. La IA llegó a suponer que «INE» era el de España.
function lugarEscrito(item, text) {
  if (/^no (aplica|dicho)$/.test(plano(item.lugar))) return true;
  const cita = String(item.lugar_en_texto || "").trim() || item.lugar.trim(), c = plano(cita);
  if (c.length < 2 || (/^[A-ZÁÉÍÓÚÑ.\s]{2,7}$/.test(cita) && !PAISES_EN_SIGLA.includes(c))) return false;
  const t = plano(text), i = t.indexOf(c), letra = /[a-z0-9]/;
  return i !== -1 && !letra.test(t[i - 1] || "") && !letra.test(t[i + c.length] || "");
}

async function extractClaims(text, timeoutMs) {
  const prompt = `
Eres un extractor de datos empíricos y evidencia del sistema SOPHIA. Tu única función es identificar en el texto enunciados con pretensión de verdad empírica o estadística QUE PUEDAN SER CONTRASTADOS con fuentes externas.

REGLAS ABSOLUTAS:
- Extrae ÚNICAMENTE afirmaciones que contengan:
  * Datos estadísticos, porcentajes, cifras numéricas o métricas.
  * Menciones explícitas a estudios, investigaciones, informes o autores específicos.
  * Hechos históricos, científicos o eventos empíricos concretos y precisos.
- IGNORA Y OMITE por completo:
  * Opiniones, juicios de valor, posturas éticas o políticas.
  * Proposiciones normativas ("debemos...", "se debería...", "es necesario...").
  * Predicciones a futuro o reflexiones abstractas.
- Extrae el texto LITERAL de la afirmación, sin parafrasear.
- En "lugar" escribe el país o lugar al que se refiere la afirmación, según el texto COMPLETO. Si depende de un lugar y el texto no lo dice, escribe "no dicho": nunca lo supongas. Una sigla no dice el país: «INE» existe en Chile, en España y en otros. En "lugar_en_texto" copia las palabras del texto que nombran ese lugar. Si no depende de un lugar (una ley física, una fecha mundial), escribe "no aplica".
- Si el texto NO contiene ninguna afirmación empírica o estadística verificable, devuelve EXCLUSIVAMENTE un array vacío [].

Texto del documento:
"""
${text.substring(0, EXTRACTION_CHAR_LIMIT)}
"""

Devuelve EXCLUSIVAMENTE un array JSON con este formato, sin texto adicional ni explicaciones:
[
  {
    "claim_text": "texto literal de la afirmación",
    "tipo": "estadístico|factual|histórico|científico",
    "lugar": "Chile",
    "lugar_en_texto": "Chile",
    "verificable": true
  }
]`;

  // IMPORTANTE: si la IA falla o responde algo ilegible, se LANZA el
  // error. Antes se devolvía [], y eso era indistinguible de "el
  // documento no tiene afirmaciones verificables". En SOPHIA la
  // ausencia de evidencia encontrada no es evidencia de ausencia.
  const response = await askVertex(prompt, undefined, timeoutMs, undefined, "claim_extraction");

  let cleaned = String(response || "").replace(/```json\s?/g, '').replace(/```\s?/g, '').trim();
  // Tolerar texto alrededor del array.
  const ini = cleaned.indexOf("[");
  const fin = cleaned.lastIndexOf("]");
  if (ini !== -1 && fin > ini) cleaned = cleaned.slice(ini, fin + 1);

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (e) {
    const err = new Error("claimExtractor: la respuesta de la IA no es JSON válido");
    err.code = "CLAIM_EXTRACTION_INVALID";
    throw err;
  }

  if (!Array.isArray(parsed)) {
    const err = new Error("claimExtractor: la respuesta de la IA no es un array");
    err.code = "CLAIM_EXTRACTION_INVALID";
    throw err;
  }

  // Filtro defensivo: conservar únicamente los marcados como verificables y con tipo empírico
  return parsed.filter(item =>
    item && typeof item.claim_text === "string" &&
    item.verificable === true &&
    ["estadístico", "factual", "histórico", "científico"].includes(item.tipo)
  ).map(item => typeof item.lugar === "string" && !lugarEscrito(item, text) ? { ...item, lugar: "no dicho" } : item);
}

module.exports = { extractClaims, extractionCoverage, EXTRACTION_CHAR_LIMIT };

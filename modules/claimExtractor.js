'use strict';

const AI = require('./AIProviderManager');

const EXTRACTION_CHAR_LIMIT = Number(
  process.env.CLAIM_EXTRACTION_CHAR_LIMIT || '8000'
);

function extractionCoverage(text) {
  const total = typeof text === 'string' ? text.length : 0;
  const analyzed = Math.min(total, EXTRACTION_CHAR_LIMIT);

  return {
    caracteres_totales: total,
    caracteres_analizados: analyzed,
    truncado: total > EXTRACTION_CHAR_LIMIT
  };
}

function parseClaims(result) {
  const raw = result && typeof result.text === 'string'
    ? result.text
    : '';

  const cleaned = raw
    .replace(/```(?:json)?\s*/gi, '')
    .replace(/```/g, '')
    .trim();

  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');

  if (start < 0 || end <= start) {
    const error = new Error('claimExtractor: la respuesta no contiene un array JSON');
    error.code = 'CLAIM_EXTRACTION_INVALID';
    throw error;
  }

  let parsed;
  try {
    parsed = JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    const error = new Error('claimExtractor: la respuesta no es JSON válido');
    error.code = 'CLAIM_EXTRACTION_INVALID';
    throw error;
  }

  if (!Array.isArray(parsed)) {
    const error = new Error('claimExtractor: la respuesta no es un array');
    error.code = 'CLAIM_EXTRACTION_INVALID';
    throw error;
  }

  return parsed.filter(item =>
    item &&
    typeof item.claim_text === 'string' &&
    item.claim_text.trim() &&
    item.verificable === true &&
    ['estadístico', 'factual', 'histórico', 'científico'].includes(item.tipo)
  );
}

async function extractClaims(text, { personalGroqKey } = {}) {
  if (typeof text !== 'string') {
    throw new TypeError('extractClaims requiere el texto del documento');
  }

  const messages = [{
    role: 'user',
    content: `
Eres un extractor de afirmaciones empíricas verificables para SOPHIA.

Extrae únicamente:
- Datos estadísticos, cifras, porcentajes y métricas.
- Referencias explícitas a estudios, investigaciones, informes o autores.
- Hechos históricos, científicos y eventos empíricos concretos.

REGLAS DE EXCLUSIÓN OBLIGATORIAS:
- Omite afirmaciones sobre personas privadas.
- Omite nombres particulares referidos a personas privadas.
- Omite RUT, domicilios, direcciones, teléfonos, correos electrónicos y cualquier
  otro dato personal o información que permita identificar a una persona privada.
- No extraigas acusaciones ni antecedentes personales de individuos privados.
- Solo admite hechos de interés público: cifras agregadas, estudios, hechos históricos
  o científicos y actuaciones de figuras públicas en el ejercicio de su rol público.
- Ignora opiniones, juicios de valor, posturas éticas o políticas, normas y predicciones.
- Conserva literalmente el texto de cada afirmación.
- Si no hay afirmaciones admisibles, devuelve [].

TEXTO:
"""
${text.slice(0, EXTRACTION_CHAR_LIMIT)}
"""

Devuelve exclusivamente un array JSON:
[
  {
    "claim_text": "texto literal",
    "tipo": "estadístico|factual|histórico|científico",
    "verificable": true
  }
]`
  }];

  const result = await AI.complete({
    policy: 'sensitive',
    messages,
    personalGroqKey,
    temperature: 0,
    maxTokens: 3000,
    timeoutMs: 30000,
    json: true
  });

  return parseClaims(result);
}

module.exports = {
  extractClaims,
  extractionCoverage,
  EXTRACTION_CHAR_LIMIT
};

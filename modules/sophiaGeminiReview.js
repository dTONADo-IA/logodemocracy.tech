'use strict';

const AI = require('./AIProviderManager');

function computeVPA(fases) {
  const puntos = [];

  (Array.isArray(fases) ? fases : []).forEach(fase => {
    (Array.isArray(fase.infracciones) ? fase.infracciones : []).forEach(inf => {
      puntos.push({
        fase: fase.nombre || fase.id || null,
        criterio: inf.criterio ?? null,
        constructo: inf.constructo ?? null,
        atomos: Array.isArray(inf.atomos_activados) ? inf.atomos_activados : [],
        mitigado: Boolean(inf.mitigado_parcialmente),
        severidad: inf.penalizacion ?? null
      });
    });
  });

  let categoria = 'Sin puntos de atención';
  if (puntos.length >= 1 && puntos.length <= 2) categoria = 'Pocos puntos de atención';
  else if (puntos.length >= 3 && puntos.length <= 5) categoria = 'Varios puntos de atención';
  else if (puntos.length > 5) categoria = 'Múltiples puntos de atención';

  return { conteo: puntos.length, categoria, puntos };
}

function compactPhases(fases) {
  return (Array.isArray(fases) ? fases : []).map(fase => ({
    nombre: fase.nombre || fase.id || null,
    infracciones: (Array.isArray(fase.infracciones) ? fase.infracciones : []).map(inf => ({
      criterio: inf.criterio ?? null,
      constructo: inf.constructo ?? null,
      atomos_activados: Array.isArray(inf.atomos_activados) ? inf.atomos_activados : [],
      mitigado_parcialmente: Boolean(inf.mitigado_parcialmente),
      penalizacion: inf.penalizacion ?? null
    }))
  }));
}

function parseJson(text) {
  const cleaned = String(text || '')
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim();

  const first = cleaned.indexOf('{');
  const last = cleaned.lastIndexOf('}');
  if (first < 0 || last <= first) throw new Error('La respuesta no contiene un objeto JSON.');
  return JSON.parse(cleaned.slice(first, last + 1));
}

function buildConfiabilidadSection(data) {
  if (!data || data.error) return '';

  if (data.estado === 'verificacion_no_realizada' ||
      data.verificacion_no_disponible === true) {
    return [
      'VERIFICACIÓN FACTUAL: no se pudo realizar.',
      `Afirmaciones detectadas: ${data.claims_extraidos || 0}.`,
      'No afirmes que las afirmaciones fueron verificadas ni refutadas.',
      'Limita la interpretación a la estructura argumentativa y sus puntos de atención.'
    ].join('\n');
  }

  return [
    'RESULTADO DE LA VERIFICACIÓN FACTUAL:',
    `Verificadas: ${(data.claims_verificados || []).length}.`,
    `Refutadas: ${(data.claims_refutados || []).length}.`,
    `En conflicto: ${(data.claims_en_conflicto || []).length}.`,
    `Evidencia insuficiente: ${(data.claims_evidencia_insuficiente || []).length}.`,
    'Relaciona con cautela la verificación factual y los puntos de atención estructurales.'
  ].join('\n');
}

async function generateGeminiReview(
  documentText,
  localResult,
  confiabilidadFactual = null,
  { personalGroqKey } = {}
) {
  const phases = compactPhases(localResult && localResult.fases);
  const vpa = computeVPA(localResult && localResult.fases);

  const context = {
    vpa,
    fases: phases,
    confiabilidad: buildConfiabilidadSection(confiabilidadFactual)
  };

  const systemMessage = [
    'Eres SOPHIA, la capa de interpretación semántica del instrumento de pensamiento crítico LogoDemocracia.',
    'SOPHIA examina cómo está construido un argumento y señala qué partes vale la pena revisar.',
    'No determina si el autor tiene razón, no certifica la verdad y no califica el texto.',
    'No recalcules, agregues, elimines ni alteres los puntos de atención calculados por el motor determinista.',
    'Puedes explicar contexto, ironía, uso crítico de un átomo, mitigación o posibles falsos positivos.',
    'No uses las expresiones IRD, Índice de Robustez Deliberativa, puntaje, puntuación, nota ni califica.',
    'Si no hay puntos de atención, indica que SOPHIA no los encontró en la estructura; eso no certifica la verdad del contenido.',
    'Devuelve únicamente JSON válido, sin markdown ni texto adicional, con esta estructura:',
    '{"interpretacion":"...","contexto":"...","observaciones":"...","preguntas_reflexivas":["Pregunta 1","Pregunta 2"]}'
  ].join('\n');

  const userMessage = [
    'DOCUMENTO ORIGINAL:',
    String(documentText || ''),
    '',
    'RESULTADO LOCAL COMPACTO:',
    JSON.stringify(context),
    '',
    'Interpreta los resultados sin modificar el análisis determinista.'
  ].join('\n');

  try {
    const result = await AI.complete({
      policy: 'sensitive',
      messages: [
        { role: 'system', content: systemMessage },
        { role: 'user', content: userMessage }
      ],
      personalGroqKey: typeof personalGroqKey === 'string' && personalGroqKey.trim() ? personalGroqKey.trim() : undefined,
      temperature: 0.2,
      maxTokens: 1800,
      timeoutMs: 30000,
      json: true
    });

    if (!result || !result.text) {
      throw new Error('El proveedor no devolvió contenido.');
    }

    const parsed = parseJson(result.text);
    return {
      interpretacion: String(parsed.interpretacion || ''),
      contexto: String(parsed.contexto || ''),
      observaciones: String(parsed.observaciones || ''),
      preguntas_reflexivas: Array.isArray(parsed.preguntas_reflexivas)
        ? parsed.preguntas_reflexivas.map(String)
        : []
    };
  } catch (error) {
    console.error('[SOPHIA-GEMINI-REVIEW] Error:', error.message);
    return {
      interpretacion: 'No se pudo generar la interpretación semántica.',
      contexto: 'La capa semántica no estuvo disponible o no devolvió un JSON válido.',
      observaciones: 'El resultado determinista local se conserva sin modificaciones.',
      preguntas_reflexivas: []
    };
  }
}

module.exports = {
  generateGeminiReview,
  computeVPA,
  compactPhases
};

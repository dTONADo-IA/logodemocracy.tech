// LOGOS dentro de Ágora: la IA ayuda a entender y a hacerse entender; nunca decide
// por las personas ni opina sobre quién tiene razón.
//   reconstruir  → resume la postura de alguien para que la confirme ("¿dijiste esto?").
//   reformular   → propone un borrador de "lo que entiendo que dices" sobre el mensaje del otro.
//   desdeValores → reescribe mi mensaje con palabras que conecten con lo que la otra persona valora.
//   vigilar      → revisa el patrón de la conversación y avisa si hay riesgo.
'use strict';
const { VALORES } = require('./valores');


const AI = require('../../../../modules/AIProviderManager');

function extraerJSON(texto) {
  const limpio = String(texto || '').trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  try { return JSON.parse(limpio); } catch (_) {}
  const inicio = limpio.indexOf('{');
  const fin = limpio.lastIndexOf('}');
  if (inicio >= 0 && fin > inicio) {
    try { return JSON.parse(limpio.slice(inicio, fin + 1)); } catch (_) {}
  }
  throw new Error('La respuesta de IA no contiene JSON válido.');
}

function ia() {
  return {
    pedirJSON: async (messages, options = {}) => {
      const resultado = await AI.complete({
        policy: 'platform-safety',
        messages,
        temperature: options.temperature,
        maxTokens: options.max_tokens,
        timeoutMs: 30000,
        json: true
      });
      return { datos: extraerJSON(resultado.text) };
    }
  };
}
const corto = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const limpiar = (s, n) => corto(s, n).replace(/^["«]+|["»]+$/g, '');

const SISTEMA = 'Eres LOGOS, el asistente de conversación de Ágora (LogoDemocracy). Ágora es para conversar y entenderse, no para debatir ni ganar. ' +
  'Escribes en español claro y cálido, en segunda o primera persona según se pida, sin tecnicismos. Nunca tomas partido, nunca corriges opiniones, ' +
  'nunca agregas ideas que la persona no dijo. Respondes solo con JSON válido.';

async function reconstruir({ tema, postura }) {
  const { datos } = await ia().pedirJSON([
    { role: 'system', content: SISTEMA },
    { role: 'user', content: 'Tema de conversación: «' + corto(tema, 300) + '».\nLo que la persona escribió sobre su postura:\n«' + corto(postura, 1500) + '»\n\n' +
      'Reconstruye su postura con fidelidad, para que ella confirme si la entendiste. Devuelve JSON: ' +
      '{"afirmacion":"su idea central en una frase, en segunda persona (Tú piensas que…)","razones":["hasta 3 razones que ella misma dio"],"importa":"qué parece importarle en el fondo, en una frase breve y sin juzgar"}' }
  ], { max_tokens: 400, temperature: 0.2 });
  return {
    afirmacion: limpiar(datos && datos.afirmacion, 300),
    razones: (Array.isArray(datos && datos.razones) ? datos.razones : []).map(r => limpiar(r, 200)).filter(Boolean).slice(0, 3),
    importa: limpiar(datos && datos.importa, 200)
  };
}

async function reformular({ tema, mensajeOtro, contexto }) {
  const { datos } = await ia().pedirJSON([
    { role: 'system', content: SISTEMA },
    { role: 'user', content: 'Tema: «' + corto(tema, 300) + '».\nConversación reciente:\n' + (contexto || []).map(m => '- ' + m.quien + ': ' + corto(m.texto, 400)).join('\n') +
      '\n\nÚltimo mensaje de la otra persona:\n«' + corto(mensajeOtro, 1200) + '»\n\n' +
      'Escribe un borrador breve (1 a 3 frases) para que yo le diga a la otra persona lo que entendí de su mensaje, empezando por "Lo que entiendo es que". ' +
      'Debe ser fiel, sin agregar ni discutir, y si hay algo valioso en su argumento, nombrarlo. JSON: {"borrador":"..."}' }
  ], { max_tokens: 250, temperature: 0.3 });
  return { borrador: limpiar(datos && datos.borrador, 600) };
}

async function desdeValores({ tema, miBorrador, valoresOtro }) {
  const frases = (valoresOtro || []).map(k => VALORES[k] && VALORES[k].frase).filter(Boolean);
  const { datos } = await ia().pedirJSON([
    { role: 'system', content: SISTEMA },
    { role: 'user', content: 'Tema: «' + corto(tema, 300) + '».\nLo que quiero decir:\n«' + corto(miBorrador, 1200) + '»\n\n' +
      'A la otra persona le importan especialmente: ' + (frases.join('; ') || 'no se sabe') + '.\n' +
      'Reescribe mi mensaje manteniendo exactamente mi postura, pero explicándolo de una forma que conecte con lo que a esa persona le importa. ' +
      'No menciones que conoces sus valores ni uses la palabra "valores". Máximo 4 frases. JSON: {"propuesta":"..."}' }
  ], { max_tokens: 300, temperature: 0.4 });
  return { propuesta: limpiar(datos && datos.propuesta, 900) };
}

// Revisión del patrón de la conversación. Mira el conjunto, no un mensaje aislado:
// el acoso y el acercamiento con fines sexuales suelen empezar amables.
async function vigilar({ grupo, mensajes }) {
  const { datos } = await ia().pedirJSON([
    { role: 'system', content: 'Eres un sistema de seguridad de una plataforma de conversación ' + (grupo === 'adolescente' ? 'entre adolescentes de 14 a 17 años' : 'entre adultos') + '. ' +
      'Evalúas el patrón de la conversación completa. Respondes solo con JSON válido.' },
    { role: 'user', content: 'Conversación (A y B son anónimos):\n' + (mensajes || []).slice(-30).map(m => m.quien + ': ' + corto(m.texto, 400)).join('\n') +
      '\n\nIndica si hay riesgo de: acercamiento con fines sexuales o grooming, intentos de sacar la conversación a otro lugar, pedir datos personales, ' +
      'acoso o amenazas, discurso de odio, autolesión. Discrepar con fuerza sobre el tema NO es riesgo. ' +
      'JSON: {"riesgo":"ninguno|bajo|alto","categoria":"grooming|contacto|acoso|odio|autolesion|sexual|otro|ninguna","quien":"A|B|ambos|nadie","explicacion":"una frase para el equipo de moderación"}' }
  ], { max_tokens: 200, temperature: 0 });
  const riesgo = ['ninguno', 'bajo', 'alto'].includes(datos && datos.riesgo) ? datos.riesgo : 'ninguno';
  return { riesgo, categoria: corto(datos && datos.categoria, 30) || 'otro', quien: corto(datos && datos.quien, 10), explicacion: corto(datos && datos.explicacion, 300) };
}

module.exports = { reconstruir, reformular, desdeValores, vigilar };

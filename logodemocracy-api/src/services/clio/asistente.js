/* =========================================================
   Clío · Asistente configurador (Groq)
   Conversa con la persona y propone cómo armar su banco de trabajo.
   Su salida se valida contra el estante: solo puede elegir, ordenar
   u ocultar herramientas que existen y sugerir preguntas guía.
   ========================================================= */
'use strict';
const { HERRAMIENTAS, RECETAS, validarConfig } = require('./estante');

const AI = require('../../../../modules/AIProviderManager');
const { PROHIBIDAS } = require('./rigor');

function sistema(contexto, config) {
  const estante = HERRAMIENTAS.map(h => `- ${h.id}: ${h.nombre}. ${h.para}${h.proximamente ? ' (PRÓXIMAMENTE: se puede incluir, pero aún no funciona)' : ''}`).join('\n');
  const recetas = RECETAS.map(r => `- ${r.id}: ${r.nombre}. ${r.para} Herramientas: ${r.herramientas.join(', ')}.`).join('\n');
  return `Eres el asistente de Clío, una herramienta pública para investigar cómo se tramitan las leyes en Chile, usada por periodistas y ciudadanía.
Tu ÚNICA tarea es ayudar a la persona a configurar su banco de trabajo: qué herramientas ve, en qué orden y qué preguntas guía la acompañan. Hablas en español de Chile, claro y breve (máximo 90 palabras por respuesta), sin tecnicismos.

Reglas que no puedes romper:
1. Solo puedes usar herramientas de este estante, por su id exacto:
${estante}
2. Recetas disponibles (puntos de partida):
${recetas}
3. No afirmas hechos sobre el proyecto, los parlamentarios ni las empresas. No acusas a nadie. Si la persona te pide datos o conclusiones, le explicas qué herramienta le ayuda a encontrarlos.
4. Si la persona pide algo que ninguna herramienta hace, lo dices con honestidad y lo registras en "herramienta_faltante" con una frase corta.
5. Las preguntas guía deben ser preguntas abiertas y verificables, nunca acusaciones.

Proyecto actual: ${contexto}
Configuración actual: receta=${config.receta}; herramientas=${config.herramientas.join(', ')}; preguntas guía=${(config.preguntas || []).join(' | ') || 'ninguna'}.

Responde SOLO con un objeto JSON con esta forma:
{"respuesta": "texto para la persona",
 "propuesta": null o {"receta": "id de receta o personal", "herramientas": ["ids en orden"], "preguntas": ["hasta 5 preguntas guía"], "motivo": "por qué esta configuración, en una frase"},
 "herramienta_faltante": null o "frase corta"}
Incluye "propuesta" solo cuando sugieras cambiar la configuración.`;
}

function extraerJSON(txt) {
  try { return JSON.parse(txt); } catch (e) {}
  const m = String(txt || '').match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch (e) {} }
  return { respuesta: String(txt || '').slice(0, 800), propuesta: null, herramienta_faltante: null };
}

async function conversar({ mensaje, historial, contexto, config, personalGroqKey }) {
  const msgs = [
    {
      role: 'system',
      content: require('../../../../modules/idiomaIA').agregarAlSistema(sistema(contexto, config))
    }
  ]
    .concat((historial || []).slice(-10).map(m => ({
      role: m.rol === 'ia' ? 'assistant' : 'user',
      content: String(m.texto || '').slice(0, 1200)
    })))
    .concat([{
      role: 'user',
      content: String(mensaje).slice(0, 1200)
    }]);

  let resultado;
  try {
    resultado = await AI.complete({
      policy: 'standard',
      messages: msgs,
      temperature: 0.3,
      maxTokens: 700,
      timeoutMs: 25000,
      json: true,
      personalGroqKey
    });
  } catch (e) {
    throw Object.assign(
      new Error(
        'El asistente no respondió (' +
        (e && e.message ? e.message : 'sin detalle') +
        '). Intenta de nuevo en un momento.'
      ),
      {
        status: Number(e && e.status) || 502,
        code: e && e.code,
        canUsePersonalKey: e && e.canUsePersonalKey
      }
    );
  }

  const out = extraerJSON(resultado.text);
  let respuesta = String((out && out.respuesta) || '').slice(0, 1200) ||
    'No entendí bien. ¿Me cuentas qué quieres investigar?';

  // El asistente no afirma conductas: si su texto usa palabras que las imputan, se advierte a la persona.
  if (PROHIBIDAS.test(respuesta)) {
    respuesta += '\n\n(Ojo: esto no es un hecho comprobado. Clío no afirma conductas como influir, presionar o sobornar; necesitas una fuente que lo documente.)';
  }

  return {
    respuesta,
    propuesta: out && out.propuesta ? validarConfig(out.propuesta) : null,
    herramienta_faltante: out && out.herramienta_faltante
      ? String(out.herramienta_faltante).slice(0, 200)
      : null,
    modelo: resultado.model
  };
}

module.exports = { conversar, _sistema: sistema, _extraerJSON: extraerJSON };

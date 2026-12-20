/* ¿En qué se parece? · Proveedores de IA con relevo automático.
   Orden: Groq (rápido) → Google AI Studio (Gemini, misma clave GEMINI_API_KEY
   que ya usan Sophia y Logos). Si un proveedor responde «demasiadas
   peticiones» (429) o falla, se descansa 60 s y atiende el otro.
   Los modelos no se escriben a mano: se eligen entre los que el proveedor
   declara disponibles, así un modelo retirado no vuelve a dar 404. */
'use strict';

const ESPERA_MS = parseInt(process.env.PARECIDO_TIMEOUT_MS || '25000', 10);
const AI = require('../../../../modules/AIProviderManager');

function configurados() {
  const s = AI.getStatus();
  return {
    groq: !!s.groq.configured,
    cloudflare: !!s.cloudflare.configured,
    gemini: !!s.gemini.configured
  };
}

function elegirGemini(ids) {
  const lista = Array.isArray(ids)
    ? ids.map(i => String(i).replace(/^models\//, ''))
    : [];
  const flash = lista.filter(i => /^gemini-\d+(\.\d+)?-flash(-latest)?$/.test(i));
  flash.sort((a, b) => parseFloat(b.split('-')[1]) - parseFloat(a.split('-')[1]));
  return flash[0] || lista.find(i =>
    /^gemini-.*flash/i.test(i) && !/lite|image|tts|audio|live|embed/i.test(i)
  );
}

function extraerJSON(txt) {
  try { return JSON.parse(txt); } catch (e) {}
  const s = String(txt || '').replace(/^```(?:json)?\s*|\s*```$/g, '');
  try { return JSON.parse(s); } catch (e) {}
  const m = s.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch (e) {} }
  return null;
}

async function llamar(msgs, { json, max_tokens, temperature, idioma, personalGroqKey } = {}) {
  if (idioma !== false) {
    msgs = require('../../../../modules/idiomaIA').aplicarAMensajes(msgs);
  }

  const resultado = await AI.complete({
    policy: 'standard',
    messages: msgs,
    temperature,
    maxTokens: max_tokens,
    timeoutMs: ESPERA_MS,
    json: !!json,
    personalGroqKey
  });

  if (!json) {
    return {
      texto: resultado.text,
      modelo: resultado.model,
      proveedor: resultado.provider
    };
  }

  return {
    datos: extraerJSON(resultado.text),
    modelo: resultado.model,
    proveedor: resultado.provider
  };
}

async function probar() {
  const s = AI.getStatus();
  const c = AI._config && AI._config.providers
    ? AI._config.providers
    : {};

  function estadoProveedor(nombre, modelo) {
    const p = s[nombre] || {};
    const configured = !!p.configured;
    const coolingDown = !!p.coolingDown;

    return {
      configurado: configured,
      modelo: modelo == null ? null : modelo,
      funciona: configured && !coolingDown,
      codigo: coolingDown ? 429 : (configured ? null : 'SIN_CLAVE')
    };
  }

  return {
    groq: estadoProveedor(
      'groq',
      c.groq && c.groq.models ? c.groq.models.fast : null
    ),
    cloudflare: estadoProveedor(
      'cloudflare',
      c.cloudflare ? c.cloudflare.model : null
    ),
    gemini: estadoProveedor(
      'gemini',
      c.gemini && c.gemini.models ? c.gemini.models.fast : null
    )
  };
}

module.exports = {
  pedirJSON: (msgs, o) => llamar(msgs, Object.assign({ json: true }, o)),
  pedirTexto: (msgs, o) => llamar(msgs, Object.assign({ json: false }, o)),
  configurados,
  probar,
  _extraerJSON: extraerJSON,
  _elegirGemini: elegirGemini
};

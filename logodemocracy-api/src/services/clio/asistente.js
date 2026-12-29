/* =========================================================
   Clío · Asistente configurador (Groq)
   Conversa con la persona y propone cómo armar su banco de trabajo.
   Su salida se valida contra el estante: solo puede elegir, ordenar
   u ocultar herramientas que existen y sugerir preguntas guía.
   ========================================================= */
'use strict';
const { conPresupuesto } = require('../../../../modules/presupuestoIA');
const { HERRAMIENTAS, RECETAS, validarConfig } = require('./estante');

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODELOS = [process.env.CLIO_GROQ_MODEL, 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'].filter(Boolean);
// Reserva: si Groq no responde o se queda sin cupo, contesta Gemini (Google AI Studio, misma clave GEMINI_API_KEY del sitio).
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
const GEMINI_MODELO = process.env.CLIO_GEMINI_MODEL || 'gemini-flash-latest';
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

async function conversar({ mensaje, historial, contexto, config }) {
  const clave = process.env.GROQ_API_KEY, claveG = require('../../../../modules/geminiActivo')() ? process.env.GEMINI_API_KEY : null;
  if (!clave && !claveG && !require('../../../../modules/clavePropia').actual()) throw Object.assign(new Error('El asistente aún no está activado en el servidor (faltan las claves de IA).'), { status: 503 });
  const msgs = [{ role: 'system', content: require('../../../../modules/idiomaIA').agregarAlSistema(sistema(contexto, config)) }]
    .concat((historial || []).slice(-10).map(m => ({ role: m.rol === 'ia' ? 'assistant' : 'user', content: String(m.texto || '').slice(0, 1200) })))
    .concat([{ role: 'user', content: String(mensaje).slice(0, 1200) }]);
  let ultimoError = null, sinPresupuesto = null;
  const intentos = (clave ? MODELOS.map(m => ({ url: GROQ_URL, key: clave, modelo: m, prov: 'Groq' })) : [])
    .concat(claveG ? [{ url: GEMINI_URL, key: claveG, modelo: GEMINI_MODELO, prov: 'Gemini' }] : []);
  const clavePropia = require('../../../../modules/clavePropia'), personal = clavePropia.actual();
  if (personal) intentos.unshift({ url: GROQ_URL, key: personal, modelo: 'openai/gpt-oss-120b', prov: 'groq_personal' });
  let saltarGroq = false, sinCupo = false;
  for (const { url, key, modelo, prov } of intentos) {
    if (saltarGroq && prov === 'Groq') continue;
    if (personal && prov !== 'groq_personal' && !await clavePropia.permitirComun()) throw clavePropia.limitePersona();
    const maxTokens = prov === 'Gemini' ? 2000 : 700;
    try {
      const r = await conPresupuesto({ modulo: 'clio', etapa: 'clio_asistente', proveedor: prov.toLowerCase(), modelo, mensajes: msgs, maxTokens }, async () => {
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), prov === 'Gemini' ? 15000 : 8500);
        try {
          const x = await fetch(url, {
            method: 'POST', signal: ctl.signal,
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
            body: JSON.stringify({ model: modelo, messages: msgs, temperature: 0.3, max_tokens: maxTokens, response_format: { type: 'json_object' } })
          });
          const j = x.ok ? await x.json() : null;
          if (prov === 'groq_personal') await clavePropia.medir(modelo, x.headers, j && j.usage);
          return { status: x.ok ? 200 : x.status, j, uso: j && j.usage };
        } catch (e) { return { status: 0, vencida: e.name === 'AbortError', error: e }; }
        finally { clearTimeout(t); }
      });
      if (r.status !== 200 && prov === 'groq_personal') clavePropia.fallo(clavePropia.motivoDe(r.status));
      if (r.status === 429) sinCupo = true;
      if (r.error) { ultimoError = r.error; continue; }
      if (r.status !== 200) { ultimoError = new Error(prov + ' ' + r.status); if (r.status === 429 && prov === 'Groq') saltarGroq = true; continue; }
      const j = r.j;
      clavePropia.anotar(prov === 'groq_personal' ? 'propia' : 'comun');
      if (prov !== 'groq_personal' && clavePropia.esSimple(modelo)) clavePropia.simple(sinCupo ? 'cupo' : 'otro');
      const out = extraerJSON(j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content);
      let respuesta = String((out && out.respuesta) || '').slice(0, 1200) || 'No entendí bien. ¿Me cuentas qué quieres investigar?';
      // El asistente no afirma conductas: si su texto usa palabras que las imputan, se advierte a la persona.
      if (PROHIBIDAS.test(respuesta)) respuesta += '\n\n(Ojo: esto no es un hecho comprobado. Clío no afirma conductas como influir, presionar o sobornar; necesitas una fuente que lo documente.)';
      return {
        respuesta,
        propuesta: out && out.propuesta ? validarConfig(out.propuesta) : null,
        herramienta_faltante: out && out.herramienta_faltante ? String(out.herramienta_faltante).slice(0, 200) : null,
        modelo
      };
    } catch (e) { ultimoError = e; if (e.code === 'AI_DAILY_LIMIT_REACHED') sinPresupuesto = e; }
  }
  if (sinPresupuesto) throw sinPresupuesto;
  throw Object.assign(new Error('El asistente no respondió (' + (ultimoError ? ultimoError.message : 'sin detalle') + '). Intenta de nuevo en un momento.'), { status: 502, ...(sinCupo ? { motivo: 'cuota' } : {}) });
}

module.exports = { conversar, _sistema: sistema, _extraerJSON: extraerJSON };

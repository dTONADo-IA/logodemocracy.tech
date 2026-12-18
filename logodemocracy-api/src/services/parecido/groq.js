/* ¿En qué se parece? · Cliente Groq con modelos de respaldo.
   Usa la misma clave que Clío (GROQ_API_KEY). PARECIDO_GROQ_MODEL permite
   elegir otro modelo sin tocar código. */
'use strict';

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODELOS = [process.env.PARECIDO_GROQ_MODEL, 'openai/gpt-oss-120b', 'llama-3.3-70b-versatile'].filter(Boolean);
const ESPERA_MS = parseInt(process.env.PARECIDO_TIMEOUT_MS || '25000', 10);

function extraerJSON(txt) {
  try { return JSON.parse(txt); } catch (e) {}
  const m = String(txt || '').match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch (e) {} }
  return null;
}

async function llamar(msgs, { json, max_tokens, temperature }) {
  const clave = process.env.GROQ_API_KEY;
  if (!clave) throw Object.assign(new Error('La IA de este módulo aún no está activada en el servidor (falta la clave de Groq).'), { status: 503 });
  let ultimo = null;
  for (const modelo of [...new Set(MODELOS)]) {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ESPERA_MS);
    try {
      const cuerpo = { model: modelo, messages: msgs, temperature, max_tokens };
      if (json) cuerpo.response_format = { type: 'json_object' };
      if (/gpt-oss/.test(modelo)) cuerpo.reasoning_effort = 'medium';
      const r = await fetch(GROQ_URL, {
        method: 'POST', signal: ctl.signal,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + clave },
        body: JSON.stringify(cuerpo)
      });
      if (!r.ok) { ultimo = new Error('Groq ' + r.status); continue; }
      const j = await r.json();
      const txt = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
      if (!txt) { ultimo = new Error('respuesta vacía'); continue; }
      if (json) {
        const datos = extraerJSON(txt);
        if (!datos) { ultimo = new Error('JSON inválido'); continue; }
        return { datos, modelo };
      }
      return { texto: txt, modelo };
    } catch (e) { ultimo = e.name === 'AbortError' ? new Error('tardó demasiado') : e; } finally { clearTimeout(t); }
  }
  throw Object.assign(new Error('La IA no respondió (' + (ultimo ? ultimo.message : 'sin detalle') + '). Intenta de nuevo en un momento.'), { status: 502 });
}

module.exports = {
  pedirJSON: (msgs, o) => llamar(msgs, Object.assign({ json: true }, o)),
  pedirTexto: (msgs, o) => llamar(msgs, Object.assign({ json: false }, o)),
  _extraerJSON: extraerJSON
};

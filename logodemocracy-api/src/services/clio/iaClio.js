// Clío · Pide un JSON a la IA (la cuenta de Groq de la persona si guardó su clave; después Groq y, si falla, Gemini) dentro del presupuesto diario.
// `leer` valida la respuesta: si devuelve null o lanza un error, se intenta con el modelo siguiente.
// tarea: 'simple' (leer, ordenar) usa primero el modelo chico, que tiene su propio cupo; 'principal' (pensar, escribir) solo el grande:
// si no está disponible, es mejor decirlo que mostrar algo flojo.
// `pareja`: la misma pregunta debe recibir la misma respuesta (evaluar, balance, comprobar). La segunda oportunidad sí cambia, o repetiría el error.
// El registro anota la etapa, el modelo y el tipo de rechazo, nunca los textos.
'use strict';
async function pedirJSON({ etapa, mensajes, leer, maxTokens = 1500, ms = 12000, hasta = Date.now() + 50000, esfuerzo = 'low', espera = 0, tarea = '', modelosFijos = null, pareja = false, suIdioma = null, modulo = 'clio' }) {
  mensajes = require('./pais').instruir(mensajes);
  // suIdioma: lo que escribe la IA lo lee la persona, así que va en su idioma. Trae los campos que se quedan en español porque son palabras para buscar.
  // Los ejemplos están en español y la IA los imita: si contesta en español, se le pide una vez más. Si insiste, vale lo que escribió.
  const I = require('../../../../modules/idiomaIA'), lengua = suIdioma && I.idioma() !== 'es' ? I.idioma() : '', n = I.IDIOMAS[lengua];
  const sinEsos = j => JSON.parse(JSON.stringify(j, (k, v) => (suIdioma.includes(k) ? undefined : v))), enEspanol = j => require('../../../../modules/lengua').quedoEnEspanol(sinEsos(j), lengua);
  const salvo = lengua && suIdioma.length ? ' Only ' + suIdioma.map(k => '"' + k + '"').join(' and ') + ' stays in Spanish: it holds search terms, not text for the person.' : '';
  if (lengua) { mensajes = I.aplicarAMensajes(mensajes).map(m => ({ ...m })); const u = mensajes.map(m => m.role).lastIndexOf('user'); mensajes[u].content += salvo; }
  let guardada = null;
  const { conPresupuesto } = require('../../../../modules/presupuestoIA');
  const groq = process.env.GROQ_API_KEY, gemini = require('../../../../modules/geminiActivo')() ? process.env.GEMINI_API_KEY : null, intentos = [];
  const G = 'openai/gpt-oss-120b', C = 'openai/gpt-oss-20b', modelos = modelosFijos || (tarea === 'simple' ? [C, G] : tarea === 'escribir' ? [G, C] : tarea === 'principal' ? [G] : [process.env.CLIO_GROQ_MODEL, G, C].filter(Boolean));
  if (groq) for (const m of modelos) intentos.push({ prov: 'groq', url: 'https://api.groq.com/openai/v1/chat/completions', clave: groq, modelo: m, maxTokens, ms });
  if (gemini && !modelosFijos) intentos.push({ prov: 'gemini', url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', clave: gemini, modelo: process.env.CLIO_GEMINI_MODEL || 'gemini-flash-latest', maxTokens: maxTokens + 1500, ms: 15000 });
  // Con clave personal, primero la cuenta de la persona, con el modelo principal.
  const clavePropia = require('../../../../modules/clavePropia'), personal = clavePropia.actual();
  if (personal) intentos.unshift(...(modelosFijos || (tarea === 'simple' ? [C, G] : tarea === 'escribir' ? [G, C] : [G])).map(modelo => ({ prov: 'groq_personal', url: 'https://api.groq.com/openai/v1/chat/completions', clave: personal, modelo, maxTokens, ms })));
  let sinCupo = false, minuto = 0, flojo = false, ultimo = new Error('La IA no está configurada.');
  for (const x of intentos) {
    const queda = hasta - Date.now()   /* Vercel corta a los 60 s */; if (queda < 3000) break;
    if (personal && x.prov !== 'groq_personal' && !await clavePropia.permitirComun()) throw clavePropia.limitePersona();
    try {
      const r = await conPresupuesto({ modulo, etapa, proveedor: x.prov, modelo: x.modelo, mensajes, maxTokens: x.maxTokens }, async () => {
        const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), Math.min(x.ms, queda));
        try {
          const resp = await fetch(x.url, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + x.clave },
            body: JSON.stringify({ model: x.modelo, messages: mensajes, temperature: pareja ? (x.segunda ? 0.4 : 0) : 0.3, ...(pareja && x.prov !== 'gemini' ? { seed: x.segunda ? 11 : 7 } : {}), max_tokens: x.maxTokens, response_format: { type: 'json_object' }, ...(/gpt-oss|gemini/.test(x.modelo) ? { reasoning_effort: esfuerzo } : /qwen/.test(x.modelo) ? { reasoning_effort: 'none' } : {}) }) });
          const j = resp.ok ? await resp.json() : null;
          // Solo el código del error: el mensaje del proveedor puede traer parte de lo escrito.
          const e = resp.ok ? null : await Promise.resolve().then(() => resp.json()).catch(() => null), cod = e && e.error && e.error.code;
          if (x.prov === 'groq_personal') await clavePropia.medir(x.modelo, resp.headers, j && j.usage, e && e.error && e.error.message);
          return { status: resp.ok ? 200 : resp.status, pausa: resp.status === 429 && resp.headers && resp.headers.get ? Number(resp.headers.get('retry-after')) * 1000 || 0 : 0, j, uso: j && j.usage, codigo: /^[\w-]{1,40}$/.test(String(cod || '')) ? String(cod) : '' };
        } catch (e) { return { status: 0, vencida: e.name === 'AbortError', error: e }; }
        finally { clearTimeout(t); }
      });
      const txt = r.j && r.j.choices && r.j.choices[0] && r.j.choices[0].message && r.j.choices[0].message.content;
      let j = null; if (txt) try { j = JSON.parse(txt); } catch (e) { const m = String(txt).match(/\{[\s\S]*\}/); try { j = m && JSON.parse(m[0]); } catch (e2) { j = null; } }
      if (j && lengua && !guardada && hasta - Date.now() > 8000 && enEspanol(j) && leer(j, x.modelo)) {
        guardada = leer(j, x.modelo); mensajes = mensajes.concat({ role: 'assistant', content: txt }, { role: 'user', content: `Your answer is in Spanish, but the person reads ${n}. Write the same JSON again with the text in ${n}.${salvo}` });
        intentos.splice(intentos.indexOf(x) + 1, 0, { ...x }); continue;
      }
      const bueno = j && leer(j, x.modelo);
      if (bueno) {
        clavePropia.anotar(x.prov === 'groq_personal' ? 'propia' : 'comun');
        if (x.prov !== 'groq_personal' && tarea !== 'simple' && clavePropia.esSimple(x.modelo)) clavePropia.simple(sinCupo ? 'cupo' : 'otro');
        return bueno;
      }
      // Si el límite es por minuto, vale más esperar unos segundos al modelo principal que pasar a uno más simple.
      if (r.pausa && r.pausa <= espera && !x.otra && hasta - Date.now() > r.pausa + 6000) { await new Promise(ok => setTimeout(ok, r.pausa + 300)); intentos.splice(intentos.indexOf(x) + 1, 0, { ...x, otra: true }); continue; }
      // Contestó, pero la respuesta no pasó la revisión o llegó cortada: una segunda oportunidad con el mismo modelo y más espacio.
      const mala = r.status === 200 || (r.status === 400 && /json/i.test(r.codigo)); if (mala) flojo = true;
      if (mala && /^(principal|escribir)$/.test(tarea) && !x.segunda && hasta - Date.now() > 12000) { ultimo = new Error('respuesta sin respaldo suficiente'); console.warn('[CLIO-IA]', etapa, x.modelo, 'se intenta otra vez'); intentos.splice(intentos.indexOf(x) + 1, 0, { ...x, segunda: true, maxTokens: x.maxTokens + 700 }); continue; }
      if (r.status === 429 || r.status === 413) sinCupo = true;
      if (r.status === 429 && r.pausa > 0 && r.pausa <= 120000) minuto = Math.max(minuto, r.pausa);
      if (x.prov === 'groq_personal' && r.status !== 200 && !mala) clavePropia.fallo(r.status === 429 && r.pausa > 0 && r.pausa <= 120000 ? 'minuto' : clavePropia.motivoDe(r.status));
      ultimo = r.error || new Error(r.status === 200 ? 'respuesta sin respaldo suficiente' : x.prov + ' ' + r.status + (r.codigo ? ' ' + r.codigo : ''));
    } catch (e) { ultimo = e; }
    console.warn('[CLIO-IA]', etapa, x.modelo, ultimo.message);
  }
  if (guardada) return guardada;
  if (ultimo.code === 'AI_DAILY_LIMIT_REACHED') throw ultimo;
  throw Object.assign(new Error('La IA no pudo responder ahora. Tu investigación está guardada: intenta de nuevo en un momento.'), { status: 502, causa: ultimo.message, ...(minuto ? { motivo: 'minuto', segundos: Math.ceil(minuto / 1000) + 1 } : sinCupo ? { motivo: 'cuota' } : flojo ? { motivo: 'revision' } : {}) });
}
module.exports = { pedirJSON };

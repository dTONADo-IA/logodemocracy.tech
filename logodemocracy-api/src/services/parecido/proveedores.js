/* ¿En qué se parece? · Proveedores de IA con relevo automático.
   Orden: Groq (rápido) → Google AI Studio (Gemini, misma clave GEMINI_API_KEY
   que ya usan Sophia y Logos). Si un proveedor responde «demasiadas
   peticiones» (429) o falla, se descansa 60 s y atiende el otro.
   Los modelos no se escriben a mano: se eligen entre los que el proveedor
   declara disponibles, así un modelo retirado no vuelve a dar 404. */
'use strict';
const { conPresupuesto } = require('../../../../modules/presupuestoIA');

const DESCANSO_MS = 60 * 1000;
const ESPERA_MS = parseInt(process.env.PARECIDO_TIMEOUT_MS || '25000', 10);
const UA = 'LogoDemocracy-parecido/2';

const PROVEEDORES = [
  {
    id: 'groq',
    nombre: 'Groq',
    clave: () => process.env.GROQ_API_KEY,
    base: 'https://api.groq.com/openai/v1',
    fijo: () => process.env.PARECIDO_GROQ_MODEL,
    preferidos: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'llama-3.3-70b-versatile', 'qwen/qwen3-32b'],
    elegir: ids => ids.find(i => /gpt-oss|llama|qwen|kimi/i.test(i) && !/guard|whisper|tts|prompt/i.test(i)),
    extra: (modelo, json) => Object.assign(json ? { response_format: { type: 'json_object' } } : {}, /gpt-oss/.test(modelo) ? { reasoning_effort: 'medium' } : {})
  },
  {
    id: 'gemini',
    nombre: 'Google AI Studio',
    clave: () => process.env.GEMINI_API_KEY,
    base: 'https://generativelanguage.googleapis.com/v1beta/openai',
    fijo: () => process.env.PARECIDO_GEMINI_MODEL,
    preferidos: [],
    // El Flash de versión más alta (sin «lite», imagen, audio ni vista previa si hay estable).
    elegir: ids => {
      const lim = ids.map(i => i.replace(/^models\//, ''))
        .filter(i => /^gemini-\d+(\.\d+)?-flash(-latest)?$/.test(i));
      lim.sort((a, b) => parseFloat(b.split('-')[1]) - parseFloat(a.split('-')[1]));
      return lim[0] || ids.map(i => i.replace(/^models\//, '')).find(i => /^gemini-.*flash/.test(i) && !/lite|image|tts|audio|live|embed/.test(i));
    },
    respaldo: 'gemini-flash-latest',
    extra: () => ({ reasoning_effort: 'low' })
  }
];

const estado = {}; // id -> { hasta: ms de descanso, modelo, modeloAt }

function activos() { return PROVEEDORES.filter(p => p.clave()); }

async function pedir(url, clave, cuerpo, metodo, esperaMs) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), Math.min(ESPERA_MS, esperaMs || ESPERA_MS));
  try {
    const r = await fetch(url, {
      method: metodo || 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + clave, 'User-Agent': UA },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined
    });
    let j = null; try { j = await r.json(); } catch (e) {}
    return { status: r.status, j };
  } catch (e) {
    const vencida = e.name === 'AbortError';
    return { status: 0, j: null, vencida, error: vencida ? 'tardó demasiado' : e.message };
  } finally { clearTimeout(t); }
}

// Toda conversación con un modelo pasa por aquí, dentro del presupuesto diario de la plataforma.
function chatear(p, cuerpo, { modulo = 'parecido', etapa = 'parecido', prioritario = false, esperaMs } = {}) {
  return conPresupuesto({ modulo, etapa, proveedor: p.id, modelo: cuerpo.model, mensajes: cuerpo.messages, maxTokens: cuerpo.max_tokens, prioritario }, async () => {
    const r = await pedir(p.base + '/chat/completions', p.clave(), cuerpo, 'POST', esperaMs);
    return Object.assign(r, { uso: r.j && r.j.usage });
  });
}

async function modeloDe(p) {
  if (p.fijo()) return p.fijo();
  const e = estado[p.id] || (estado[p.id] = {});
  if (e.modelo && Date.now() - e.modeloAt < 6 * 3600e3) return e.modelo;
  const r = await pedir(p.base + '/models', p.clave(), null, 'GET');
  const ids = r.status === 200 && r.j && Array.isArray(r.j.data) ? r.j.data.map(m => String(m.id)) : [];
  const elegido = p.preferidos.find(m => ids.includes(m)) || (ids.length ? p.elegir(ids) : null) || p.preferidos[0] || p.respaldo;
  if (ids.length) { e.modelo = elegido; e.modeloAt = Date.now(); }
  return elegido;
}

function extraerJSON(txt) {
  try { return JSON.parse(txt); } catch (e) {}
  const s = String(txt || '').replace(/^```(?:json)?\s*|\s*```$/g, '');
  try { return JSON.parse(s); } catch (e) {}
  const m = s.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch (e) {} }
  return null;
}

async function llamar(msgs, { json, max_tokens, temperature, idioma, modulo, etapa, prioritario, solo, esperaMs }) {
  if (idioma !== false) msgs = require('../../../../modules/idiomaIA').aplicarAMensajes(msgs);
  const lista = activos().filter(p => !solo || p.id === solo);
  if (!lista.length) throw Object.assign(new Error('La IA de este módulo aún no está activada en el servidor.'), { status: 503 });
  // Primero los que no están descansando; si todos descansan, se intenta igual.
  const ahora = Date.now();
  const orden = lista.filter(p => !(estado[p.id] && estado[p.id].hasta > ahora))
    .concat(lista.filter(p => estado[p.id] && estado[p.id].hasta > ahora));
  const fallos = [], gasto = { modulo, etapa, prioritario, esperaMs };
  let sinPresupuesto = null;
  for (const p of orden) {
    const modelo = await modeloDe(p);
    let r;
    try {
      r = await chatear(p, Object.assign({ model: modelo, messages: msgs, temperature, max_tokens }, p.extra(modelo, json)), gasto);
      // A veces el modo JSON estricto rechaza una respuesta válida (400): se repite sin ese modo
      // y el JSON se extrae del texto.
      if (r.status === 400 && json) {
        const sinModo = p.extra(modelo, json); delete sinModo.response_format;
        r = await chatear(p, Object.assign({ model: modelo, messages: msgs, temperature, max_tokens: Math.round(max_tokens * 1.5) }, sinModo), gasto);
      }
    } catch (e) {
      // Sin presupuesto (o sin poder comprobarlo) no se usa este proveedor; el otro puede atender.
      if (e.code === 'AI_DAILY_LIMIT_REACHED') sinPresupuesto = e;
      else console.error('[IA] No se pudo comprobar el presupuesto:', e.message);
      fallos.push(p.nombre + ': no disponible'); continue;
    }
    if (r.status === 200) {
      const txt = r.j && r.j.choices && r.j.choices[0] && r.j.choices[0].message && r.j.choices[0].message.content;
      if (txt) {
        if (!json) return { texto: txt, modelo, proveedor: p.id };
        const datos = extraerJSON(txt);
        if (datos) return { datos, modelo, proveedor: p.id };
        fallos.push(p.nombre + ': respuesta mal formada'); continue;
      }
      fallos.push(p.nombre + ': respuesta vacía'); continue;
    }
    const e = estado[p.id] || (estado[p.id] = {});
    if (r.status === 404) e.modelo = null;          // modelo retirado: volver a elegir
    if (r.status === 429 || r.status >= 500 || r.status === 0) e.hasta = Date.now() + DESCANSO_MS;
    fallos.push(p.nombre + ': ' + (r.status === 429 ? 'muchas peticiones' : (r.error || ('código ' + r.status))));
  }
  if (sinPresupuesto) throw sinPresupuesto;
  throw Object.assign(new Error('La IA está muy ocupada en este momento (' + fallos.join('; ') + '). Intenta de nuevo en un minuto.'), { status: 503 });
}

// La prueba gasta IA: su resultado se guarda 10 minutos.
let ultimaPrueba = null;
async function probar() {
  if (ultimaPrueba && Date.now() - ultimaPrueba.t < 10 * 60e3) return ultimaPrueba.out;
  const out = {};
  for (const p of PROVEEDORES) {
    if (!p.clave()) { out[p.id] = { configurado: false }; continue; }
    const modelo = await modeloDe(p);
    let r;
    try { r = await chatear(p, Object.assign({ model: modelo, messages: [{ role: 'user', content: 'Responde solo: ok' }], max_tokens: 400 }, p.extra(modelo, false)), { etapa: 'prueba' }); }
    catch (e) { r = { status: e.status || 503 }; }
    out[p.id] = { configurado: true, modelo, funciona: r.status === 200, codigo: r.status };
  }
  ultimaPrueba = { t: Date.now(), out };
  return out;
}

module.exports = {
  pedirJSON: (msgs, o) => llamar(msgs, Object.assign({ json: true }, o)),
  pedirTexto: (msgs, o) => llamar(msgs, Object.assign({ json: false }, o)),
  configurados: () => PROVEEDORES.reduce((a, p) => (a[p.id] = !!p.clave(), a), {}),
  probar,
  _extraerJSON: extraerJSON,
  _elegirGemini: ids => PROVEEDORES[1].elegir(ids)
};

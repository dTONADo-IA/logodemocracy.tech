/* ¿En qué se parece? · Proveedores de IA con relevo automático.
   Orden: Groq (rápido) → Cerebras, Mistral y Cloudflare (si tienen clave) → Google AI Studio (Gemini, misma clave GEMINI_API_KEY
   que ya usan Sophia y Logos). Si un proveedor responde «demasiadas
   peticiones» (429) o falla, se descansa 60 s y atiende el otro.
   Los modelos no se escriben a mano: se eligen entre los que el proveedor
   declara disponibles, así un modelo retirado no vuelve a dar 404. */
'use strict';
const { conPresupuesto } = require('../../../../modules/presupuestoIA');

const DESCANSO_MS = 60 * 1000;
const ESPERA_MS = parseInt(process.env.PARECIDO_TIMEOUT_MS || '25000', 10);
const UA = 'LogoDemocracy-parecido/2';

// El número de cuenta va en la dirección: solo se acepta con su formato.
const cuentaCloudflare = () => { const c = String(process.env.CLOUDFLARE_ACCOUNT_ID || '').trim(); return /^[a-f0-9]{32}$/i.test(c) ? c : null; };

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
  // Opcionales: solo atienden si su clave está configurada en el servidor.
  {
    id: 'cerebras',
    nombre: 'Cerebras',
    clave: () => process.env.CEREBRAS_API_KEY,
    base: 'https://api.cerebras.ai/v1',
    fijo: () => process.env.CEREBRAS_MODEL,
    preferidos: ['gpt-oss-120b'],
    elegir: ids => ids.find(i => /gpt-oss|llama|qwen/i.test(i)),
    extra: (modelo, json) => json ? { response_format: { type: 'json_object' } } : {}
  },
  {
    id: 'mistral',
    nombre: 'Mistral',
    clave: () => process.env.MISTRAL_API_KEY,
    base: 'https://api.mistral.ai/v1',
    fijo: () => process.env.MISTRAL_MODEL,
    preferidos: ['mistral-medium-latest', 'mistral-small-latest'],
    elegir: ids => ids.find(i => /^mistral-(medium|small|large)/.test(i)),
    extra: (modelo, json) => json ? { response_format: { type: 'json_object' } } : {}
  },
  // Cloudflare Workers AI: necesita el token y el número de cuenta. Su documentación no confirma un listado de
  // modelos ni el modo JSON para gpt-oss, así que el modelo va fijo y el JSON se extrae del texto.
  {
    id: 'cloudflare',
    nombre: 'Cloudflare',
    clave: () => cuentaCloudflare() ? process.env.CLOUDFLARE_API_TOKEN : null,
    get base() { return 'https://api.cloudflare.com/client/v4/accounts/' + cuentaCloudflare() + '/ai/v1'; },
    fijo: () => process.env.CLOUDFLARE_MODEL || '@cf/openai/gpt-oss-120b',
    preferidos: [],
    elegir: () => null,
    extra: () => ({})
  },
  {
    id: 'gemini',
    nombre: 'Google AI Studio',
    clave: () => require('../../../../modules/geminiActivo')() ? process.env.GEMINI_API_KEY : null,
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

// Con la clave personal de alguien atiende solo Groq, con esa clave (modules/clavePropia.js).
const propia = clave => Object.assign({}, PROVEEDORES[0], { id: 'groq_personal', nombre: 'Tu clave de Groq', clave: () => clave });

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
    return { status: r.status, j, cabeceras: r.headers };
  } catch (e) {
    const vencida = e.name === 'AbortError';
    return { status: 0, j: null, vencida, error: vencida ? 'tardó demasiado' : e.message };
  } finally { clearTimeout(t); }
}

// Toda conversación con un modelo pasa por aquí, dentro del presupuesto diario de la plataforma.
function chatear(p, cuerpo, { modulo = 'parecido', etapa = 'parecido', prioritario = false, esperaMs } = {}) {
  return conPresupuesto({ modulo, etapa, proveedor: p.id, modelo: cuerpo.model, mensajes: cuerpo.messages, maxTokens: cuerpo.max_tokens, prioritario }, async () => {
    const r = await pedir(p.base + '/chat/completions', p.clave(), cuerpo, 'POST', esperaMs);
    if (p.id === 'groq_personal') await require('../../../../modules/clavePropia').medir(cuerpo.model, r.cabeceras, r.j && r.j.usage, r.j && r.j.error && r.j.error.message);
    return Object.assign(r, { uso: r.j && r.j.usage });
  });
}

// Dos empresas pueden ofrecer el mismo modelo: para una segunda lectura importa la familia, no quién lo sirve.
const FAMILIAS = ['gpt-oss', 'gemini', 'mistral', 'llama', 'qwen', 'kimi'];
const familia = modelo => FAMILIAS.find(f => String(modelo || '').toLowerCase().includes(f)) || null;
// Un modelo del proveedor que no sea de las familias por evitar, o null si no tiene.
async function modeloPara(p, evitar) {
  const modelo = await modeloDe(p);
  if (!evitar || !evitar.length || !evitar.includes(familia(modelo))) return modelo;
  const ids = (estado[p.id] && estado[p.id].ids) || [];
  return ids.find(i => familia(i) && !evitar.includes(familia(i)) && !/guard|whisper|tts|prompt|embed|image|audio|live/i.test(i)) || null;
}

async function modeloDe(p) {
  if (p.fijo()) return p.fijo();
  const e = estado[p.id] || (estado[p.id] = {});
  if (e.modelo && Date.now() - e.modeloAt < 6 * 3600e3) return e.modelo;
  const r = await pedir(p.base + '/models', p.clave(), null, 'GET');
  const ids = r.status === 200 && r.j && Array.isArray(r.j.data) ? r.j.data.map(m => String(m.id)) : [];
  const elegido = p.preferidos.find(m => ids.includes(m)) || (ids.length ? p.elegir(ids) : null) || p.preferidos[0] || p.respaldo;
  if (ids.length) { e.ids = ids; e.modelo = elegido; e.modeloAt = Date.now(); }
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

// Si se pidió otro idioma y la respuesta quedó en español, se pide una vez más. Si vuelve a pasar, vale la primera.
async function llamar(msgs, o) {
  const t = Date.now(), r = await llamarPersona(msgs, o), I = require('../../../../modules/idiomaIA'), l = I.idioma();
  if (l === 'es' || o.idioma === false || !require('../../../../modules/lengua').quedoEnEspanol(r.datos || r.texto, l)) return r;
  const queda = (o.esperaMs || 40000) - (Date.now() - t); if (queda < 6000) return r;
  const n = I.IDIOMAS[l], otra = msgs.concat({ role: 'assistant', content: r.texto || JSON.stringify(r.datos) }, { role: 'user', content: 'Your answer is in Spanish. Write the same answer again with every natural-language text in ' + n + '. Same structure, same JSON keys, same allowed values.' });
  try { const s = await llamarPersona(otra, Object.assign({}, o, { esperaMs: queda })); return require('../../../../modules/lengua').quedoEnEspanol(s.datos || s.texto, l) ? r : s; } catch (e) { return r; }
}
// Con clave personal atiende primero la persona; si no puede, sigue el crédito común con el tiempo que quede.
async function llamarPersona(msgs, o) {
  const clavePropia = require('../../../../modules/clavePropia'), personal = o.modulo === 'agora' ? null : clavePropia.actual();
  if (!personal) { const r = await llamarCon(msgs, o); clavePropia.anotar('comun'); return r; }
  const fin = o.esperaMs ? Date.now() + o.esperaMs : 0;
  try { const r = await llamarCon(msgs, Object.assign({}, o, o.esperaMs ? { esperaMs: Math.max(8000, Math.round(o.esperaMs * 0.6)) } : {}), personal); clavePropia.anotar('propia'); return r; }
  catch (e) { if (!e.sinModelo) clavePropia.fallo(e.falla || 'otro'); }
  if (!await clavePropia.permitirComun()) throw clavePropia.limitePersona();
  const r = await llamarCon(msgs, Object.assign({}, o, fin ? { esperaMs: Math.max(3000, fin - Date.now()) } : {})); clavePropia.anotar('comun'); return r;
}
async function llamarCon(msgs, { json, max_tokens, temperature, idioma, modulo, etapa, prioritario, solo, esperaMs, evitar }, personal) {
  if (idioma !== false) msgs = require('../../../../modules/idiomaIA').aplicarAMensajes(msgs);
  const clavePropia = require('../../../../modules/clavePropia');
  const lista = personal ? [propia(personal)] : activos().filter(p => !solo || solo.includes(p.id));
  const fin = esperaMs ? Date.now() + esperaMs : 0;   // esperaMs es el tiempo total, aunque atiendan varios
  if (!lista.length) throw Object.assign(new Error('La IA de este módulo aún no está activada en el servidor.'), { status: 503 });
  // Primero los que no están descansando; si todos descansan, se intenta igual.
  const ahora = Date.now();
  const orden = lista.filter(p => !(estado[p.id] && estado[p.id].hasta > ahora))
    .concat(lista.filter(p => estado[p.id] && estado[p.id].hasta > ahora));
  const fallos = [], gasto = { modulo, etapa, prioritario, esperaMs };
  let sinPresupuesto = null, sinCupo = false, falla = '';
  for (const p of orden) {
    if (fin) { gasto.esperaMs = fin - Date.now(); if (fallos.length && gasto.esperaMs < 3000) break; }
    const modelo = await modeloPara(p, evitar);
    if (!modelo) continue;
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
        if (!personal && clavePropia.esSimple(modelo)) clavePropia.simple(sinCupo || sinPresupuesto ? 'cupo' : 'otro');
        if (!json) return { texto: txt, modelo, proveedor: p.id };
        const datos = extraerJSON(txt);
        if (datos) return { datos, modelo, proveedor: p.id };
        fallos.push(p.nombre + ': respuesta mal formada'); continue;
      }
      fallos.push(p.nombre + ': respuesta vacía'); continue;
    }
    if (r.status === 429) sinCupo = true;
    falla = clavePropia.motivoDe(r.status);
    const e = estado[p.id] || (estado[p.id] = {});
    if (r.status === 404) e.modelo = null;          // modelo retirado: volver a elegir
    if (!personal && (r.status === 429 || r.status >= 500 || r.status === 0)) e.hasta = Date.now() + DESCANSO_MS;
    fallos.push(p.nombre + ': ' + (r.status === 429 ? 'muchas peticiones' : (r.error || ('código ' + r.status))));
  }
  if (sinPresupuesto) throw sinPresupuesto;
  if (evitar && evitar.length && !fallos.length) throw Object.assign(new Error('Ahora no hay otro modelo de IA disponible para una segunda lectura.'), { status: 503, sinModelo: true });
  if (personal) throw Object.assign(new Error('Tu clave de Groq no respondió.'), { status: 503, falla });
  throw Object.assign(new Error('La IA está muy ocupada en este momento (' + fallos.join('; ') + '). Intenta de nuevo en un minuto.'), { status: 503, ...(sinCupo ? { motivo: 'cuota' } : {}) });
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
  familia,
  _extraerJSON: extraerJSON,
  // Proveedores de respaldo de Gemini que tienen clave, en orden.
  respaldos: () => activos().map(p => p.id).filter(id => id !== 'gemini'),
  _elegirGemini: ids => PROVEEDORES.find(p => p.id === 'gemini').elegir(ids)
};

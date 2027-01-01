// Clío, Ágora y ¿En qué se parece? gastan dentro del mismo presupuesto diario que el resto.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { RAIZ, inyectar, cargar, silenciar } = require('./_dobles');

process.env.AI_DAILY_LIMIT_USD = '0.05';
const usos = [];
let doc = null, gastado = 0;
const col = {
  async updateOne(f, u, o = {}) {
    if (!doc) { if (o.upsert) doc = Object.assign({ _id: f._id }, u.$setOnInsert); return { modifiedCount: 0 }; }
    for (const k of Object.keys(f)) if (doc[k] !== f[k]) return { modifiedCount: 0 };
    if (!u.$inc) return { modifiedCount: 0 };
    for (const [k, v] of Object.entries(u.$inc)) doc[k] = (doc[k] || 0) + v;
    return { modifiedCount: 1 };
  },
  async findOne() { return Object.assign({}, doc); }
};
inyectar('modules/database.js', {
  connect: async () => ({ collection: () => col }),
  saveAIUsage: async r => { usos.push(r); gastado += r.estimatedCostUsd; },
  getDailyAIUsage: async () => ({ totalCostUsd: gastado })
});

const pedidos = [];
let responde;
global.fetch = async (url, o) => {
  if (/\/models$/.test(url)) return { status: 200, ok: true, json: async () => ({ data: [] }) };
  const prov = url.includes('groq') ? 'groq' : 'gemini';
  pedidos.push(prov);
  return responde(prov, o);
};
const bien = datos => ({ status: 200, ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(datos) } }], usage: { prompt_tokens: 1000, completion_tokens: 200, total_tokens: 3000 } }) });
const mal = n => ({ status: n, ok: false, json: async () => ({}) });

function preparar({ groq = false, gasto = 0 } = {}) {
  usos.length = pedidos.length = 0; doc = null; gastado = gasto;
  process.env.GEMINI_API_KEY = 'prueba';
  if (groq) process.env.GROQ_API_KEY = 'prueba'; else delete process.env.GROQ_API_KEY;
  responde = () => bien({ respuesta: 'hola', borrador: 'x', riesgo: 'alto', categoria: 'acoso' });
}
async function callado(fn) { const r = silenciar(); try { return await fn(); } finally { r(); } }

const SRC = 'logodemocracy-api/src/services/';
const parecido = cargar(SRC + 'parecido/proveedores.js');
const agora = cargar(SRC + 'agora/logosIA.js');
const clio = cargar(SRC + 'clio/asistente.js');
const { configPorDefecto } = cargar(SRC + 'clio/estante.js');
const LLAMADAS = {
  parecido: () => parecido.pedirJSON([{ role: 'user', content: 'hola' }], { max_tokens: 500 }),
  agora: () => agora.reformular({ tema: 't', mensajeOtro: 'm', contexto: [] }),
  clio: () => clio.conversar({ mensaje: 'hola', historial: [], contexto: 'c', config: configPorDefecto() })
};

for (const [modulo, llamar] of Object.entries(LLAMADAS)) {
  test(modulo + ': registra el gasto de Gemini y libera la reserva', async () => {
    preparar(); await callado(llamar);
    assert.equal(usos.length, 1);
    assert.equal(usos[0].module, modulo);
    // 1000 de entrada × 0.30/M + 2000 de salida (con pensamiento) × 2.50/M
    assert.ok(Math.abs(usos[0].estimatedCostUsd - 0.0053) < 1e-9, String(usos[0].estimatedCostUsd));
    assert.ok(Math.abs(doc.reservedUsd) < 1e-9);
  });
  test(modulo + ': sin presupuesto no llama a Gemini y lo dice', async () => {
    preparar({ gasto: 0.05 });
    const e = await callado(() => llamar().catch(x => x));
    assert.equal(e.code, 'AI_DAILY_LIMIT_REACHED');
    assert.equal(e.status, 429);
    assert.deepEqual(pedidos, []);
  });
  test(modulo + ': sin presupuesto, Groq (cuota gratuita) sigue atendiendo', async () => {
    preparar({ groq: true, gasto: 0.05 }); await callado(llamar);
    assert.deepEqual(pedidos, ['groq']);
    assert.equal(usos[0].estimatedCostUsd, 0);
    assert.equal(usos[0].totalTokens, 3000);
  });
}

test('el cuidado de Ágora no se apaga aunque se agote el presupuesto', async () => {
  preparar({ gasto: 0.05 });
  const v = await callado(() => agora.vigilar({ grupo: 'adolescente', mensajes: [{ quien: 'A', texto: 'hola' }] }));
  assert.equal(v.riesgo, 'alto');
  assert.ok(usos[0].estimatedCostUsd > 0, 'el gasto queda registrado');
});

test('un error del proveedor no se cobra y una espera vencida sí', async () => {
  const { conPresupuesto } = cargar('modules/presupuestoIA.js');
  const o = { modulo: 'x', etapa: 'x', proveedor: 'gemini', modelo: 'm', mensajes: [{ content: 'hola' }], maxTokens: 1000 };
  preparar(); await callado(() => conPresupuesto(o, async () => ({ status: 500 })));
  assert.equal(usos.length, 0);
  await callado(() => conPresupuesto(o, async () => ({ status: 0, vencida: true })));
  assert.equal(usos.length, 1);
  assert.ok(usos[0].costEstimatedOnly && usos[0].estimatedCostUsd >= 0.0025);
  assert.ok(Math.abs(doc.reservedUsd) < 1e-9);
});

test('ningún archivo del servidor llama a Gemini o Groq fuera del control', () => {
  // userGroqKey solo valida la clave personal pidiendo la lista de modelos, que no gasta IA.
  const valida = SRC + 'userGroqKey.js';
  assert.deepEqual(fs.readFileSync(path.join(RAIZ, valida), 'utf8').match(/api\.groq\.com[^'"`]*/g), ['api.groq.com/openai/v1/models']);
  const permitidos = ['modules/vertexClient.js', SRC + 'parecido/proveedores.js', SRC + 'clio/asistente.js', SRC + 'clio/iaClio.js', SRC + 'autores/revisorIA.js', valida];
  assert.match(fs.readFileSync(path.join(RAIZ, SRC + 'autores/revisorIA.js'), 'utf8'), /conPresupuesto\(\{ modulo: 'autores'/);
  const hallados = [];
  const ver = dir => {
    for (const f of fs.readdirSync(path.join(RAIZ, dir), { withFileTypes: true })) {
      const r = dir + '/' + f.name;
      if (f.isDirectory()) ver(r);
      else if (/\.js$/.test(f.name) && /generativelanguage|api\.groq\.com|@google\/genai|groq-sdk/.test(fs.readFileSync(path.join(RAIZ, r), 'utf8'))) hallados.push(r);
    }
  };
  ver('modules'); ver('logodemocracy-api/src');
  assert.deepEqual(hallados.sort(), permitidos.sort());
});

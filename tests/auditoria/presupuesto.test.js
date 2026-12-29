// Hallazgo 1: el límite diario de IA no debe sobrepasarse con llamadas
// simultáneas, y un timeout debe cancelar de verdad la petición.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { inyectar, inyectarPaquete, cargar, silenciar } = require('./_dobles');

const usos = [];
const budget = new Map();
const turno = () => new Promise(r => setImmediate(r));
const colBudget = {
  async updateOne(f, u, o = {}) {
    await turno();
    let d = budget.get(f._id);
    if (!d) { if (o.upsert) budget.set(f._id, { _id: f._id, ...(u.$setOnInsert || {}) }); return { modifiedCount: 0 }; }
    for (const k of Object.keys(f)) if (k !== '_id' && d[k] !== f[k]) return { modifiedCount: 0 };
    if (u.$inc) { for (const [k, v] of Object.entries(u.$inc)) d[k] = (d[k] || 0) + v; return { modifiedCount: 1 }; }
    return { modifiedCount: 0 };
  },
  async findOne(f) { await turno(); const d = budget.get(f._id); return d ? { ...d } : null; }
};
inyectar('modules/database.js', {
  async connect() { return { collection: () => colBudget }; },
  async saveAIUsage(r) { await turno(); usos.push(r); },
  async getDailyAIUsage() { await turno(); return { date: 'hoy', totalCostUsd: usos.reduce((a, r) => a + (r.estimatedCostUsd || 0), 0), calls: usos.length, totalTokens: 0 }; }
});

let lento = false, enviadas = 0, canceladas = 0;
inyectarPaquete('@google/genai', {
  GoogleGenAI: class {
    constructor() {
      this.models = {
        generateContent: ({ config }) => new Promise((ok, mal) => {
          enviadas++;
          const t = setTimeout(() => ok({ candidates: [{}], text: '{}', modelVersion: 'falso',
            usageMetadata: { promptTokenCount: 1000, candidatesTokenCount: 4000, thoughtsTokenCount: 4000, totalTokenCount: 9000 } }), lento ? 60000 : 20);
          config.abortSignal.addEventListener('abort', () => { clearTimeout(t); canceladas++; const e = new Error('aborted'); e.name = 'AbortError'; mal(e); });
        })
      };
    }
  }
});

// Sin claves reales del equipo donde se corre: con una, el respaldo contestaba de verdad y no había timeout que probar.
for (const k of ['GROQ_API_KEY', 'CEREBRAS_API_KEY', 'MISTRAL_API_KEY', 'CLOUDFLARE_API_TOKEN', 'IA_SIN_GEMINI']) delete process.env[k];
process.env.GEMINI_API_KEY = 'prueba';
process.env.AI_DAILY_LIMIT_USD = '0.10';
const { askVertex } = cargar('modules/vertexClient.js');

test('10 llamadas simultáneas no sobrepasan el límite diario', async () => {
  const restaurar = silenciar();
  const r = await Promise.allSettled(Array.from({ length: 10 }, () => askVertex('hola '.repeat(200), 'gemini-3.6-flash', 30000, null, 'prueba')));
  restaurar();
  const gasto = usos.reduce((a, u) => a + u.estimatedCostUsd, 0);
  const bloqueadas = r.filter(x => x.status === 'rejected' && x.reason.code === 'AI_DAILY_LIMIT_REACHED').length;
  assert.ok(gasto <= 0.10 + 1e-9, `gasto ${gasto} supera el límite`);
  assert.ok(bloqueadas > 0, 'debería haber bloqueado alguna');
  assert.ok(Math.abs([...budget.values()][0].reservedUsd) < 1e-9, 'no deben quedar reservas pegadas');
});

test('los tokens de "pensamiento" se cobran como salida', () => {
  const conPensamiento = usos.find(u => u.success !== false);
  // 1000 entrada × 0.30/M + (4000 + 4000) salida × 2.50/M
  assert.ok(Math.abs(conPensamiento.estimatedCostUsd - (0.0003 + 0.02)) < 1e-9);
});

test('un timeout cancela la petición real y no reintenta en paralelo', async () => {
  usos.length = 0; lento = true; enviadas = 0; canceladas = 0;
  const restaurar = silenciar();
  const e = await askVertex('hola', 'gemini-3.6-flash', 24000, null, 'prueba_timeout').catch(x => x);
  restaurar();
  assert.strictEqual(e.code, 'AI_TIMEOUT');
  assert.strictEqual(canceladas, enviadas, 'toda petición vencida debe cancelarse');
  assert.ok(usos.every(u => u.costEstimatedOnly === true), 'el intento cancelado se cobra con la estimación');
});

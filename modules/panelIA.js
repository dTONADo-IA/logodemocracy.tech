// Gasto y proveedores de IA en el panel de control. Solo lo ven las cuentas administradoras.
// Nunca entrega claves: solo dice si cada una está configurada.
'use strict';
const db = require('./database');
const guard = require('./aiUsageGuard');
const ia = () => require('../logodemocracy-api/src/services/parecido/proveedores');
const NOMBRES = { groq: 'Groq', cerebras: 'Cerebras', mistral: 'Mistral', cloudflare: 'Cloudflare', gemini: 'Google Gemini' };
const DIAS = 7;

// Sophia, Logos, el tutor y los cursos se registran juntos: el módulo se reconoce por la etapa.
function moduloDe(modulo, etapa) {
  const m = String(modulo || ''), e = String(etapa || '');
  if (['clio', 'agora', 'parecido', 'autores'].includes(m)) return m;
  if (/^reyfilosofo_libreria_/.test(e)) return 'cursos';
  if (/^reyfilosofo/.test(e)) return 'tutor';
  if (/^(reconstruction_|relational_analysis|synthesis)/.test(e)) return 'logos';
  if (/^(semantic_review|gemini_review|academy_|claim|evidence|fact|verif|grounded)/.test(e)) return 'sophia';
  return 'otros';
}
const proveedorDe = (p, modelo) => (p ? String(p) : /gemini/i.test(modelo || '') ? 'gemini' : 'otro');

async function resumen(ahora = new Date()) {
  const hoy = ahora.toISOString().slice(0, 10);
  const desde = new Date(Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth(), ahora.getUTCDate() - (DIAS - 1)));
  const col = (await db.connect()).collection('ai_usage');
  const [filas, limiteUsd] = await Promise.all([col.aggregate([
    { $match: { timestamp: { $gte: desde } } },
    { $group: {
      _id: { dia: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } }, modulo: '$module', etapa: '$stage', proveedor: '$provider', modelo: '$model' },
      usd: { $sum: '$estimatedCostUsd' }, llamadas: { $sum: 1 }, fallas: { $sum: { $cond: [{ $eq: ['$success', false] }, 1, 0] } }, ultima: { $max: '$timestamp' } } }
  ]).toArray(), guard.limiteDiario()]);
  const dias = {}, modulos = {}, uso = {};
  for (let i = 0; i < DIAS; i++) dias[new Date(+desde + i * 864e5).toISOString().slice(0, 10)] = 0;
  for (const f of filas) {
    const k = f._id, usd = Number(f.usd) || 0;
    dias[k.dia] = (dias[k.dia] || 0) + usd;
    if (k.dia === hoy) { const m = modulos[moduloDe(k.modulo, k.etapa)] || (modulos[moduloDe(k.modulo, k.etapa)] = { usd: 0, llamadas: 0 }); m.usd += usd; m.llamadas += f.llamadas; }
    const p = uso[proveedorDe(k.proveedor, k.modelo)] || (uso[proveedorDe(k.proveedor, k.modelo)] = { llamadas: 0, fallas: 0, ultima: null });
    p.llamadas += f.llamadas; p.fallas += f.fallas; if (!p.ultima || f.ultima > p.ultima) p.ultima = f.ultima;
  }
  const claves = ia().configurados();
  return {
    limiteUsd, topeUsd: guard.TOPE_LIMITE_USD, hoyUsd: dias[hoy] || 0, reinicia: guard.getNextResetAt(),
    dias: Object.entries(dias).map(([dia, usd]) => ({ dia, usd })),
    modulos: Object.entries(modulos).map(([id, x]) => Object.assign({ id }, x)).sort((a, b) => b.usd - a.usd || b.llamadas - a.llamadas),
    proveedores: Object.keys(claves).map(id => Object.assign({ id, nombre: NOMBRES[id] || id, configurado: claves[id], llamadas: 0, fallas: 0, ultima: null }, uso[id])),
    prensa: !!process.env.TAVILY_API_KEY, correo: !!(process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL)
  };
}

const responder = fn => async (req, res, next) => { try { res.set('Cache-Control', 'no-store'); await fn(req, res); } catch (e) { next(e); } };
const ver = responder(async (req, res) => res.json(await resumen()));
const cambiarLimite = responder(async (req, res) => {
  const usd = req.body && req.body.limiteUsd;
  if (typeof usd !== 'number' || !Number.isFinite(usd) || usd < 0 || usd > guard.TOPE_LIMITE_USD) return res.status(400).json({ error: 'El límite no es válido.' });
  await guard.fijarLimite(Math.round(usd * 100) / 100, String((req.user && req.user.name) || '').slice(0, 80));
  res.json(await resumen());
});
const probar = responder(async (req, res) => res.json({ prueba: await ia().probar() }));

module.exports = { ver, cambiarLimite, probar, resumen, moduloDe };

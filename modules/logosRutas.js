// Rutas de Logos. El recorrido tiene tres solicitudes y descuenta un solo uso del cupo diario:
//   POST /reconstruir  dos textos → dos reconstrucciones firmadas. Descuenta el cupo.
//   POST /corregir     un lado y sus aclaraciones → solo ese lado, otra vez sin confirmar.
//   POST /analizar     dos reconstrucciones confirmadas y firmadas → acuerdos, desacuerdos y síntesis.
// Las dos últimas tienen su propio tope por recorrido, para que un uso no se vuelva ilimitado.
'use strict';
const crypto = require('crypto');
const express = require('express');
const logos = require('./logosEvaluationPipeline');
const firma = require('./logosFirma');
const clavePropia = require('./clavePropia');
const { cupoIA, seguirConClavePropia } = require('../logodemocracy-api/src/middlewares/cupoIA');
const { optionalAuth } = require('../logodemocracy-api/src/middlewares/auth');
const { consumir, num } = require('../logodemocracy-api/src/middlewares/rateLimit');
const { connectMongoServerless } = require('../logodemocracy-api/src/config/mongooseServerless');

const LARGO = 5000, LARGO_ACLARACION = 1500, UN_DIA = 24 * 60 * 60;
const CORRECCIONES = num(process.env.LOGOS_CORRECCIONES, 3);   // por posición
const INTENTOS = 1 + num(process.env.LOGOS_REINTENTOS, 2);     // análisis de las mismas dos reconstrucciones
const ANALISIS = 9;                                            // de todo el recorrido

const textoValido = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max;
const falla = (res, estado, code, error, extra) => res.status(estado).json({ ok: false, code, error, ...extra });

function responderError(res, error, donde) {
  console.error(`❌ Error en /api/logos/${donde}:`, error);
  if (error?.code === 'AI_DAILY_LIMIT_REACHED') return res.status(429).json({ ok: false, code: error.code, resetAt: error.resetAt });
  if (error?.motivo) {
    const largo = error.motivo === 'tiempo' ? 'La IA tardó demasiado en responder. Intenta de nuevo; si el texto es largo, prueba con uno más corto.'
      : error.motivo === 'cuota' ? 'La IA llegó a su límite de uso por ahora. Intenta de nuevo más tarde.'
      : 'La IA no pudo responder en este momento. Intenta de nuevo en unos minutos.';
    return falla(res, 503, 'AI_UNAVAILABLE', largo, { motivo: error.motivo });
  }
  if (error?.code === 'LOGOS_INVALID_AI_RESPONSE') return falla(res, 502, error.code, 'La IA respondió con un formato que no se pudo leer. Intenta de nuevo.');
  return falla(res, 500, 'LOGOS_ERROR', 'Logos no pudo terminar. Intenta de nuevo en unos minutos.');
}

/* Tope por recorrido. Si la base de datos falla se deja pasar, igual que el cupo diario: el presupuesto total sigue vigente. */
async function dentroDelTope(reglas) {
  try {
    await connectMongoServerless();
    for (const [nombre, clave, max] of reglas) if (!(await consumir({ nombre, clave, max, ventanaSeg: UN_DIA })).permitido) return false;
  } catch (e) { console.error('[LOGOS] Sin contador, se deja pasar:', e.message); }
  return true;
}
/* Con clave de Groq guardada, todo el recorrido la usa. Quien empezó con ella no descontó cupo: si la borró o cerró su sesión, no puede seguir gratis. */
async function conSuClave(datos, req, res, seguir) {
  if (await seguirConClavePropia(req, seguir)) return;
  if (!datos.propia) return seguir();
  falla(res, 429, 'AI_PERSON_LIMIT_REACHED', 'Este recorrido usaba tu clave de Groq. Inicia sesión con la misma cuenta para seguir.');
}

const router = express.Router();
const dosTextos = req => textoValido(req.body?.posicionA, LARGO) && textoValido(req.body?.posicionB, LARGO);

router.post('/reconstruir', cupoIA('logos', dosTextos), async (req, res) => {
  const { posicionA, posicionB } = req.body || {};
  if (typeof posicionA !== 'string' || typeof posicionB !== 'string' || !posicionA.trim() || !posicionB.trim()) return falla(res, 400, 'LOGOS_FALTA_TEXTO', 'Escribe las dos posiciones antes de comparar.');
  if (!dosTextos(req)) return falla(res, 400, 'LOGOS_INPUT_TOO_LONG', 'Cada posición puede tener hasta 5.000 caracteres.');
  try {
    const r = await logos.reconstruir({ posicionA: posicionA.trim(), posicionB: posicionB.trim() });
    const base = { recorrido: crypto.randomUUID(), version: 1, propia: !!clavePropia.actual() };
    res.json({
      a: { reconstruccion: r.a, firma: firma.firmar({ ...base, lado: 'a' }, posicionA.trim(), r.a) },
      b: { reconstruccion: r.b, firma: firma.firmar({ ...base, lado: 'b' }, posicionB.trim(), r.b) },
      correcciones: CORRECCIONES, metadata: r.metadata
    });
  } catch (e) { responderError(res, e, 'reconstruir'); }
});

router.post('/corregir', optionalAuth, async (req, res) => {
  const { lado, texto, aclaraciones } = req.body || {};
  if (lado !== 'a' && lado !== 'b') return falla(res, 400, 'LOGOS_LADO', 'Falta decir qué posición se corrige.');
  const datos = firma.leer(req.body.firma, lado);
  if (!datos || !textoValido(texto, LARGO) || datos.texto !== firma.huella(texto.trim())) return falla(res, 409, 'LOGOS_FIRMA', 'Este recorrido venció o cambió. Vuelve a comparar las posiciones.');
  if (!Array.isArray(aclaraciones) || !aclaraciones.length || aclaraciones.length > CORRECCIONES || !aclaraciones.every(a => textoValido(a, LARGO_ACLARACION))) {
    return falla(res, 400, 'LOGOS_ACLARACION', 'Escribe qué hay que corregir, en 1.500 caracteres como máximo.');
  }
  const agotadas = () => falla(res, 429, 'LOGOS_TOPE', 'Ya corregiste esta posición el máximo de veces. Puedes confirmarla o empezar de nuevo.');
  if (datos.version > CORRECCIONES) return agotadas();
  if (!(await dentroDelTope([['logos_corr', datos.recorrido + lado, CORRECCIONES + 2]]))) return agotadas(); // dos de margen, por si la IA falla
  await conSuClave(datos, req, res, async () => {
    try {
      const r = await logos.corregir({ lado, texto: texto.trim(), aclaraciones: aclaraciones.map(a => a.trim()) });
      res.json({ reconstruccion: r.reconstruccion, firma: firma.firmar({ ...datos, version: datos.version + 1 }, texto.trim(), r.reconstruccion), metadata: r.metadata });
    } catch (e) { responderError(res, e, 'corregir'); }
  });
});

router.post('/analizar', optionalAuth, async (req, res) => {
  const lados = ['a', 'b'].map(l => ({ l, ...(req.body?.[l] || {}) }));
  if (!lados.every(x => x.confirmada === true)) return falla(res, 409, 'LOGOS_SIN_CONFIRMAR', 'Confirma las dos posiciones antes de analizar.');
  const datos = lados.map(x => firma.leer(x.firma, x.l));
  const iguales = lados.every((x, i) => datos[i] && x.reconstruccion && datos[i].reconstruccion === firma.huella(x.reconstruccion));
  if (!iguales || datos[0].recorrido !== datos[1].recorrido) return falla(res, 409, 'LOGOS_FIRMA', 'Este recorrido venció o cambió. Vuelve a comparar las posiciones.');
  const id = datos[0].recorrido, par = `${id}:${datos[0].reconstruccion}:${datos[1].reconstruccion}`;
  if (!(await dentroDelTope([['logos_ana', par, INTENTOS], ['logos_ana_total', id, ANALISIS]]))) {
    return falla(res, 429, 'LOGOS_TOPE', 'Este análisis ya se intentó el máximo de veces. Vuelve a comparar las posiciones más tarde.');
  }
  await conSuClave(datos[0], req, res, async () => {
    try { res.json(await logos.analizar({ a: lados[0].reconstruccion, b: lados[1].reconstruccion })); }
    catch (e) { responderError(res, e, 'analizar'); }
  });
});

// La página anterior, si quedó abierta en un teléfono, sigue llamando aquí.
router.post('/compare', (req, res) => falla(res, 410, 'LOGOS_RECARGAR', 'Logos cambió. Recarga la página para seguir.'));

module.exports = router;

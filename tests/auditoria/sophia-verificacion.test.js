// Hallazgos 4 y 6: SOPHIA no debe confundir una falla de verificación
// con "no hay afirmaciones", y debe declarar si el informe está completo.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { inyectar, cargar, silenciar } = require('./_dobles');

let modoExtraccion = 'ok';
let busquedasEnCurso = 0, maxSimultaneas = 0;
inyectar('modules/vertexClient.js', {
  async askVertex(prompt, _m, _t, _c, etapa) {
    if (etapa === 'claim_extraction') {
      if (modoExtraccion === 'falla') throw new Error('Gemini caído');
      if (modoExtraccion === 'basura') return 'lo siento, no puedo';
      if (modoExtraccion === 'vacio') return '[]';
      const n = modoExtraccion === 'muchas' ? 20 : 2;
      return JSON.stringify(Array.from({ length: n }, (_, i) => ({ claim_text: `El ${i + 10}% de los chilenos lee`, tipo: 'estadístico', verificable: true })));
    }
    if (etapa === 'semantic_review') return '{"categoria":"valido","confianza":0.9,"explicacion":"ok"}';
    return '{"resumen":"ok"}';
  },
  async askVertexWithSearch() {
    busquedasEnCurso++; maxSimultaneas = Math.max(maxSimultaneas, busquedasEnCurso);
    await new Promise(r => setTimeout(r, 10));
    busquedasEnCurso--;
    return { text: '{"estado":"verificado","justificacion":"x"}', sources: [{ uri: 'https://ejemplo.cl/dato', title: 'Fuente' }] };
  }
});

const { extractClaims } = cargar('modules/claimExtractor.js');
const { evaluate } = cargar('modules/sophiaEvaluationPipeline.js');
const TEXTO = 'Según el INE, el 40% de los hogares tiene internet. Por lo tanto debemos invertir más. ' +
  'Esto demuestra que la educación es clave y siempre lo será.';

test('extractClaims lanza error si la IA falla (antes devolvía [])', async () => {
  modoExtraccion = 'falla';
  const r = silenciar();
  await assert.rejects(() => extractClaims(TEXTO));
  r();
});

test('extractClaims lanza error si la IA devuelve algo ilegible', async () => {
  modoExtraccion = 'basura';
  await assert.rejects(() => extractClaims(TEXTO), e => e.code === 'CLAIM_EXTRACTION_INVALID');
});

test('falla de extracción → informe "no_realizada" y "partial"', async () => {
  modoExtraccion = 'falla';
  const r = silenciar();
  const inf = await evaluate({ text: TEXTO });
  r();
  assert.strictEqual(inf.confiabilidad_factual.estado_verificacion, 'no_realizada');
  assert.strictEqual(inf.completitud.status, 'partial');
  assert.ok(inf.completitud.etapas_fallidas.includes('claim_extraction'));
});

test('sin afirmaciones de verdad → "sin_afirmaciones"', async () => {
  modoExtraccion = 'vacio';
  const r = silenciar();
  const inf = await evaluate({ text: TEXTO });
  r();
  assert.strictEqual(inf.confiabilidad_factual.estado_verificacion, 'sin_afirmaciones');
});

test('afirmaciones verificadas → "verificada"', async () => {
  modoExtraccion = 'ok';
  const r = silenciar();
  const inf = await evaluate({ text: TEXTO });
  r();
  assert.strictEqual(inf.confiabilidad_factual.estado_verificacion, 'verificada');
  assert.strictEqual(inf.confiabilidad_factual.claims_verificados.length, 2);
});

test('documento largo se declara truncado → "incompleta"', async () => {
  modoExtraccion = 'ok';
  const r = silenciar();
  const inf = await evaluate({ text: TEXTO + ' relleno.'.repeat(1500) });
  r();
  assert.strictEqual(inf.confiabilidad_factual.cobertura.truncado, true);
  assert.strictEqual(inf.confiabilidad_factual.estado_verificacion, 'incompleta');
});

test('muchas afirmaciones: tope por documento y concurrencia acotada', async () => {
  modoExtraccion = 'muchas'; maxSimultaneas = 0;
  const r = silenciar();
  const inf = await evaluate({ text: TEXTO });
  r();
  const cf = inf.confiabilidad_factual;
  assert.ok(cf.cobertura.afirmaciones_verificadas <= 8);
  assert.ok(cf.claims_no_verificados_por_limite.length > 0, 'las omitidas se informan');
  assert.strictEqual(cf.estado_verificacion, 'incompleta');
  assert.ok(maxSimultaneas <= 3, `hubo ${maxSimultaneas} búsquedas simultáneas`);
});

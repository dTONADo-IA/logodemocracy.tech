// SOPHIA: correcciones de la auditoría A (diciembre de 2026). Sin red ni créditos.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { inyectar, cargar } = require('./_dobles');

let prompts = [];
inyectar('modules/vertexClient.js', {
  async askVertex(prompt) { prompts.push(prompt); return '{"interpretacion":"i","contexto":"c","observaciones":"o","preguntas_reflexivas":[]}'; },
  async askVertexWithSearch() { throw new Error('no debe buscar'); }
});

const motor = cargar('assets/js/sophiaEngineV4.js');
const { normalizeClaims } = cargar('modules/claimNormalizer.js');
const { generateGeminiReview } = cargar('modules/sophiaGeminiReview.js');

const canon = async t => (await normalizeClaims([{ claim_text: t, tipo: 'estadístico', verificable: true }]))[0].canonical_text;
const saltos = t => motor.evaluate(t).rutas_evaluadas.saltos_detectados.map(s => s.tipo);
const contradicciones = t => JSON.stringify(motor.evaluate(t).fases).match(/CONTRADICCION/g) || [];

test('una pregunta con o sin signo de apertura no activa Contradicción', () => {
  for (const t of ['¿Pero hace falta cambiar el horario?', 'Pero hace falta cambiar el horario?']) {
    assert.deepStrictEqual(contradicciones(t), [], t);
  }
});

test('un dato sobre otro tema no sustenta una propuesta', () => {
  assert.ok(saltos('Propongo cerrar el consultorio.').includes('propuesta_sin_fundamento'));
  assert.ok(saltos('Propongo cerrar el consultorio. Según cifras, el lunes llovió en Arica.').includes('propuesta_sin_fundamento'));
});

test('un dato sobre el mismo tema sí la sustenta, y el salto dice qué segmento falla', () => {
  assert.ok(!saltos('Propongo cerrar el consultorio. Según cifras, los consultorios del sector atienden 3 personas al día.').includes('propuesta_sin_fundamento'));
  assert.ok(!saltos('Propongo cerrar el consultorio porque atiende muy pocas personas.').includes('propuesta_sin_fundamento'));
  const s = motor.evaluate('Según cifras, llovió en Arica. Propongo cerrar el consultorio.').rutas_evaluadas.saltos_detectados[0];
  assert.deepStrictEqual(s.segmentos, [1]);
});

test('una propuesta negada no exige sustento', () => {
  assert.ok(!saltos('No es necesario cerrar el consultorio.').includes('propuesta_sin_fundamento'));
  assert.ok(saltos('No es necesario esperar: hay que cerrar el consultorio.').includes('propuesta_sin_fundamento'));
});

test('el normalizador no une números distintos, pero sí los miles', async () => {
  assert.strictEqual(await canon('las rutas 4 5'), 'las rutas 4 5');
  assert.strictEqual(await canon('costó 3 500 pesos'), 'costó 3500 pesos');
  assert.strictEqual(await canon('1 200 000 personas'), '1200000 personas');
});

test('la lectura final recibe el estado que entrega el coordinador', async () => {
  const local = motor.evaluate('La participación subió según informe del Servel.');
  prompts = [];
  await generateGeminiReview('texto', local, { estado_verificacion: 'no_realizada', cobertura: { afirmaciones_detectadas: 2 } }, []);
  assert.match(prompts[0], /VERIFICACIÓN NO REALIZADA/);
  assert.match(prompts[0], /NO verificadas: 2/);
  prompts = [];
  await generateGeminiReview('texto', local, { estado_verificacion: 'incompleta', claims_verificados: [] }, []);
  assert.match(prompts[0], /Estado de la verificación: incompleta/);
});

test('busca palabras completas: «general» no es «genera»', () => {
  const S = require('../../assets/js/sophiaEngineV4.js');
  const palabras = t => { const r = S.evaluate(t); return r.evidencias.concat(r.fortalezas).map(e => e.indicador_activado).concat(r.senales_descartadas.map(e => e.indicador)); };
  assert.ok(!palabras('La asamblea general revisó la causalidad del proceso.').some(p => p === 'genera' || p === 'causa'));
  const t = 'El estudio usa un método con hipótesis y muestra. Los datos generan un efecto en la muestra. La asamblea general es de control.';
  for (const e of S.evaluate(t).evidencias) assert.equal(t.slice(e.posicion_indicador.inicio, e.posicion_indicador.fin).toLowerCase(), e.indicador_activado);
  assert.ok(palabras(t).some(p => p === 'genera' || p === 'causa'), 'el plural del verbo sigue contando');
});

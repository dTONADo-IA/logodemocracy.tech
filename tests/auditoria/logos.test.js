// LOGOS: respuestas incompletas o mal formadas de la IA no deben romper
// el contrato que espera el frontend.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { inyectar, cargar, silenciar } = require('./_dobles');

let respuestas = {};
inyectar('modules/vertexClient.js', {
  async askVertex(_p, _m, _t, _c, etapa) { return respuestas[etapa]; }
});
const { compare } = cargar('modules/logosEvaluationPipeline.js');

test('campos faltantes o con tipos raros se normalizan sin inventar', async () => {
  respuestas = {
    reconstruction_A: 'Aquí va:\n```json\n{"afirmacion_central":"A sostiene X","argumentos":["porque sí"]}\n```',
    reconstruction_B: '{"afirmacion_central":"B sostiene Y","argumentos":[{"texto":"dato","origen":"inventado"}],"evidencia":null}',
    relational_analysis: '{"acuerdos":"no es lista","desacuerdos":[{"texto":"d1","tipo":"causal"}]}',
    synthesis: '{"sintesis_generativa":[{"tipo":"rara","texto":"s1"},{}]}'
  };
  const r = silenciar();
  const out = await compare({ posicionA: 'texto A', posicionB: 'texto B' });
  r();
  assert.strictEqual(out.sintesis_descriptiva.a, 'A sostiene X');
  assert.deepStrictEqual(out.reconstruccion_completa.a.argumentos, [{ texto: 'porque sí', origen: 'inferido' }]);
  assert.strictEqual(out.reconstruccion_completa.b.argumentos[0].origen, 'inferido');
  assert.deepStrictEqual(out.reconstruccion_completa.b.evidencia, []);
  assert.deepStrictEqual(out.acuerdos, []);
  assert.deepStrictEqual(out.desacuerdos, [{ texto: 'd1', tipo: ['causal'] }]);
  assert.strictEqual(out.comprension_cruzada.a_sobre_b, '');
  assert.deepStrictEqual(out.sintesis_generativa, [{ tipo: 'solucion', texto: 's1' }]);
});

test('JSON ilegible → error claro y controlado', async () => {
  respuestas = { reconstruction_A: 'no es json', reconstruction_B: '{"afirmacion_central":"B"}' };
  const r = silenciar();
  await assert.rejects(() => compare({ posicionA: 'a', posicionB: 'b' }), e => e.code === 'LOGOS_INVALID_AI_RESPONSE' && e.status === 502);
  r();
});

test('sin afirmación central → error claro', async () => {
  respuestas = { reconstruction_A: '{"argumentos":[]}', reconstruction_B: '{"afirmacion_central":"B"}' };
  const r = silenciar();
  await assert.rejects(() => compare({ posicionA: 'a', posicionB: 'b' }), /afirmación central de la Posición A/);
  r();
});

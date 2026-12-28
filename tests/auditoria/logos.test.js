// LOGOS: la IA incompleta no rompe el contrato, y no hay análisis sin dos reconstrucciones confirmadas y firmadas.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { inyectar, inyectarPaquete, cargar, silenciar } = require('./_dobles');

let respuestas = {}, llamadas = [], cuenta = {}, cupos = 0, falla = null;
inyectar('modules/vertexClient.js', {
  async askVertex(prompt, _m, ms, _c, etapa) {
    llamadas.push({ etapa, prompt, ms });
    if (falla === etapa) throw Object.assign(new Error('sin respuesta'), { motivo: 'saturada' });
    return respuestas[etapa];
  }
});
// Rutas sin red, sin base de datos y sin paquetes instalados.
const rutas = {};
inyectarPaquete('express', { Router: () => ({ post: (ruta, ...fns) => { rutas[ruta] = fns; } }) });
const pasa = (req, res, next) => next();
inyectar('logodemocracy-api/src/middlewares/cupoIA.js', { cupoIA: () => (req, res, next) => { cupos++; return next(); }, seguirConClavePropia: async () => false });
inyectar('logodemocracy-api/src/middlewares/auth.js', { optionalAuth: pasa });
inyectar('logodemocracy-api/src/config/mongooseServerless.js', { connectMongoServerless: async () => {} });
inyectar('logodemocracy-api/src/middlewares/rateLimit.js', {
  num: (v, d) => Number(v) || d,
  consumir: async ({ nombre, clave, max }) => { const k = nombre + clave; cuenta[k] = (cuenta[k] || 0) + 1; return { permitido: cuenta[k] <= max }; }
});
const logos = cargar('modules/logosEvaluationPipeline.js');
cargar('modules/logosRutas.js');

async function pedir(ruta, body) {
  const res = { codigo: 200, status(c) { this.codigo = c; return this; }, json(d) { this.cuerpo = JSON.parse(JSON.stringify(d)); return this; } };
  const fns = rutas[ruta], callar = silenciar();
  const paso = async i => { if (fns[i]) await fns[i]({ body, headers: {} }, res, () => paso(i + 1)); };
  try { await paso(0); } finally { callar(); }
  return res;
}
const rec = t => JSON.stringify({ afirmacion_central: t, argumentos: [{ texto: t + ' porque sí', origen: 'explicito' }] });
const bien = () => {
  falla = null; llamadas = [];
  respuestas = { reconstruction_A: rec('A sostiene X'), reconstruction_B: rec('B sostiene Y'), relational_analysis: '{"acuerdos":["ambas"],"desacuerdos":[]}', synthesis: '{"sintesis_relacional":"r","preguntas_deliberativas":["p"]}' };
};
const empezar = async (a = 'texto A', b = 'texto B') => { bien(); return (await pedir('/reconstruir', { posicionA: a, posicionB: b })).cuerpo; };
const conf = x => ({ ...x, confirmada: true });

test('campos faltantes o con tipos raros se normalizan sin inventar', async () => {
  respuestas = {
    reconstruction_A: 'Aquí va:\n```json\n{"afirmacion_central":"A sostiene X","argumentos":["porque sí"]}\n```',
    reconstruction_B: '{"afirmacion_central":"B sostiene Y","argumentos":[{"texto":"dato","origen":"inventado"}],"evidencia":null}',
    relational_analysis: '{"acuerdos":"no es lista","desacuerdos":[{"texto":"d1","tipo":"causal"}]}',
    synthesis: '{"sintesis_generativa":[{"tipo":"rara","texto":"s1"},{}]}'
  };
  const callar = silenciar();
  const r = await logos.reconstruir({ posicionA: 'texto A', posicionB: 'texto B' }), out = await logos.analizar({ a: r.a, b: r.b });
  callar();
  assert.equal(r.a.afirmacion_central, 'A sostiene X');
  assert.deepEqual(r.a.argumentos, [{ texto: 'porque sí', origen: 'inferido' }]);
  assert.equal(r.b.argumentos[0].origen, 'inferido');
  assert.deepEqual(r.b.evidencia, []);
  assert.deepEqual(out.acuerdos, []);
  assert.deepEqual(out.desacuerdos, [{ texto: 'd1', tipo: ['causal'] }]);
  assert.equal(out.comprension_cruzada, undefined);
  assert.deepEqual(out.sintesis_generativa, [{ tipo: 'solucion', texto: 's1' }]);
});

test('JSON ilegible o sin afirmación central → error claro, no un resultado', async () => {
  bien(); respuestas.reconstruction_A = 'no es json';
  const r = await pedir('/reconstruir', { posicionA: 'a', posicionB: 'b' });
  assert.deepEqual([r.codigo, r.cuerpo.code], [502, 'LOGOS_INVALID_AI_RESPONSE']);
  bien(); respuestas.reconstruction_A = '{"argumentos":[]}';
  const callar = silenciar();
  await assert.rejects(() => logos.reconstruir({ posicionA: 'a', posicionB: 'b' }), /afirmación central de la Posición A/);
  callar();
});

test('reconstruir no analiza, y el respaldo dispone de al menos 12 segundos', async () => {
  await empezar();
  assert.deepEqual(llamadas.map(x => x.etapa).sort(), ['reconstruction_A', 'reconstruction_B']);
  // askVertex da a cada intento un tercio del total (mínimo 12 s): lo que queda tras un intento perdido es para el respaldo.
  for (const l of llamadas) { const intento = Math.max(12000, l.ms / 3); assert.ok(Math.min(intento, l.ms - intento) >= 12000); assert.ok(l.ms < 60000); }
});

test('sin las dos confirmaciones, el servidor no analiza', async () => {
  const j = await empezar(); llamadas = [];
  for (const [a, b] of [[j.a, j.b], [conf(j.a), j.b], [j.a, conf(j.b)], [{ ...j.a, confirmada: 'true' }, conf(j.b)]]) {
    const r = await pedir('/analizar', { a, b }); assert.deepEqual([r.codigo, r.cuerpo.code], [409, 'LOGOS_SIN_CONFIRMAR']);
  }
  assert.equal(llamadas.length, 0);
});

test('rechaza una reconstrucción cambiada, de otro lado, de otro recorrido o sin firma', async () => {
  const j = await empezar(), otro = await empezar(); llamadas = [];
  const cambiada = { ...conf(j.a), reconstruccion: { ...j.a.reconstruccion, afirmacion_central: 'otra cosa' } };
  for (const [a, b] of [[cambiada, conf(j.b)], [conf(j.b), conf(j.a)], [conf(j.a), conf(otro.b)], [{ ...conf(j.a), firma: '' }, conf(j.b)], [{ ...conf(j.a), firma: j.a.firma + 'x' }, conf(j.b)]]) {
    const r = await pedir('/analizar', { a, b }); assert.deepEqual([r.codigo, r.cuerpo.code], [409, 'LOGOS_FIRMA']);
  }
  assert.equal(llamadas.length, 0);
});

test('el análisis recibe exactamente lo confirmado, y no los textos originales', async () => {
  const j = await empezar('ORIGINAL-A', 'ORIGINAL-B'); llamadas = [];
  const r = await pedir('/analizar', { a: conf(j.a), b: conf(j.b) });
  assert.equal(r.codigo, 200); assert.deepEqual(r.cuerpo.acuerdos, ['ambas']);
  assert.deepEqual(llamadas.map(x => x.etapa), ['relational_analysis', 'synthesis']);
  assert.ok(llamadas[0].prompt.includes(j.a.reconstruccion.afirmacion_central) && llamadas[0].prompt.includes(j.b.reconstruccion.afirmacion_central));
  assert.doesNotMatch(llamadas.map(x => x.prompt).join(), /ORIGINAL-|comprension_cruzada/);
});

test('corregir A solo rehace A; la versión anterior de B sigue sirviendo', async () => {
  const j = await empezar(); llamadas = []; respuestas.reconstruction_A = rec('A matizada');
  const c = await pedir('/corregir', { lado: 'a', texto: 'texto A', firma: j.a.firma, aclaraciones: ['quise decir otra cosa'] });
  assert.equal(c.codigo, 200); assert.deepEqual(llamadas.map(x => x.etapa), ['reconstruction_A']);
  assert.match(llamadas[0].prompt, /quise decir otra cosa/); assert.equal(c.cuerpo.b, undefined);
  assert.equal((await pedir('/analizar', { a: conf(c.cuerpo), b: conf(j.b) })).codigo, 200);
  const ajena = await pedir('/corregir', { lado: 'a', texto: 'otro texto', firma: j.a.firma, aclaraciones: ['x'] });
  assert.equal(ajena.cuerpo.code, 'LOGOS_FIRMA');
});

test('un texto de 4.900 caracteres se puede corregir', async () => {
  const largo = 'a'.repeat(4900), j = await empezar(largo);
  assert.equal((await pedir('/corregir', { lado: 'a', texto: largo, firma: j.a.firma, aclaraciones: ['b'.repeat(1500)] })).codigo, 200);
  assert.equal((await pedir('/reconstruir', { posicionA: 'a'.repeat(5001), posicionB: 'b' })).cuerpo.code, 'LOGOS_INPUT_TOO_LONG');
});

test('todo el recorrido descuenta un solo uso, con tope de correcciones y de análisis', async () => {
  cupos = 0; const j = await empezar(); let a = j.a; const notas = [];
  for (let i = 0; i < 3; i++) {
    notas.push('nota ' + i); respuestas.reconstruction_A = rec('versión ' + i);
    const c = await pedir('/corregir', { lado: 'a', texto: 'texto A', firma: a.firma, aclaraciones: notas }); assert.equal(c.codigo, 200); a = c.cuerpo;
  }
  assert.equal((await pedir('/corregir', { lado: 'a', texto: 'texto A', firma: a.firma, aclaraciones: ['otra'] })).cuerpo.code, 'LOGOS_TOPE');
  const codigos = [];
  for (let i = 0; i < 4; i++) codigos.push((await pedir('/analizar', { a: conf(a), b: conf(j.b) })).codigo);
  assert.deepEqual(codigos, [200, 200, 200, 429]); assert.equal(cupos, 1);
});

test('si la IA falla al analizar, dice el motivo y se puede reintentar sin confirmar de nuevo', async () => {
  const j = await empezar(), cuerpo = { a: conf(j.a), b: conf(j.b) }; falla = 'relational_analysis';
  const r = await pedir('/analizar', cuerpo);
  assert.deepEqual([r.codigo, r.cuerpo.code, r.cuerpo.motivo], [503, 'AI_UNAVAILABLE', 'saturada']);
  assert.match(r.cuerpo.error, /^La IA no pudo responder/);
  falla = null; assert.equal((await pedir('/analizar', cuerpo)).codigo, 200);
});

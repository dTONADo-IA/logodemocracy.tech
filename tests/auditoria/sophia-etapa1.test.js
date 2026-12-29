// Sophia 4.3: una falla nunca se presenta como resultado, y las buenas prácticas no suman puntos. Sin red ni créditos.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { inyectar, cargar, silenciar } = require('./_dobles');
let buscar, revisar, pedidos, lugar, enTexto, consulta;
inyectar('modules/vertexClient.js', {
  async askVertex(prompt, _m, _t, config, etapa) {
    pedidos.push({ etapa, prompt, config });
    if (etapa === 'claim_extraction') return JSON.stringify([{ claim_text: 'El 10% de los hogares lee', tipo: 'estadístico', verificable: true, ...(lugar ? { lugar, lugar_en_texto: enTexto } : {}) }]);
    if (etapa === 'semantic_review') return revisar(prompt);
    return 'Aquí va: {"interpretacion":"i","contexto":"c","observaciones":"o","preguntas_reflexivas":[]} Listo.';
  },
  async askVertexWithSearch(_p, _m, _t, _e, c) { consulta = c; return buscar(); }
});
const S = cargar('assets/js/sophiaEngineV4.js'), { evaluate } = cargar('modules/sophiaEvaluationPipeline.js');
const F = [{ uri: 'https://ejemplo.cl/a', title: 'A' }];
const bien = () => JSON.stringify({ senales: Array.from({ length: 12 }, (_, i) => ({ n: i + 1, categoria: 'uso_legitimo', confianza: 0.9, explicacion: 'ok' })) });
async function correr(texto, b, r) { buscar = b; revisar = r || bien; pedidos = []; const s = silenciar(); try { return await evaluate({ text: texto }); } finally { s(); } }
const T = 'Nuestro gobierno siempre cumple. La ley causa pobreza. El 10% de los hogares lee.';

test('si la búsqueda falla, el hecho queda «no comprobado» y no como evidencia insuficiente', async () => {
  for (const b of [() => { throw Object.assign(new Error('caída'), { motivo: 'cuota' }); }, () => ({ text: 'no sé', sources: F }), () => ({ text: '{"estado":"verificado"}', sources: [] })]) {
    const r = await correr(T, b), c = r.confiabilidad_factual;
    assert.equal(c.claims_no_comprobados.length, 1); assert.equal(c.claims_evidencia_insuficiente.length + c.claims_verificados.length, 0);
    assert.equal(r.completitud.status, 'partial'); assert.equal(c.estado_verificacion, 'no_realizada');
    const p = pedidos.find(x => x.etapa === 'gemini_review').prompt;
    assert.match(p, /VERIFICACIÓN NO REALIZADA/, 'la lectura final se entera de la falla');
  }
});
test('la respuesta con texto alrededor se entiende y conserva fuentes y justificación', async () => {
  lugar = 'no aplica';
  const c = (await correr(T, () => ({ text: 'Claro:\n{"estado":"refutado","justificacion":"Dice otra cosa."}\nFin', sources: F }))).confiabilidad_factual; lugar = undefined;
  assert.equal(c.claims_refutados[0].justificacion, 'Dice otra cosa.'); assert.deepEqual(c.claims_refutados[0].fuentes, F);
});
test('todas las señales van en una consulta a temperatura cero, y solo se repite por las que faltan', async () => {
  const uno = await correr(T, () => ({ text: '{"estado":"evidencia_insuficiente"}', sources: [] }));
  const s = pedidos.filter(x => x.etapa === 'semantic_review'); assert.equal(s.length, 1); assert.equal(s[0].config.temperature, 0);
  assert.equal(uno.completitud.status, 'complete');
  let v = 0;
  const r = await correr(T, () => ({ text: '{"estado":"evidencia_insuficiente"}', sources: [] }), () => v++ ? bien() : '{"senales":[{"n":1,"categoria":"uso_critico","confianza":0.9,"explicacion":"ok"},{"n":2,"categoria":"inventada","confianza":0.9,"explicacion":"x"}]}');
  assert.equal(v, 2); assert.equal(r.semantic_review[0].revision_semantica.categoria, 'uso_critico');
  assert.ok(r.semantic_review.every(x => !x.revision_semantica.error_tecnico));
});
test('citar una fuente, dar razones o proponer son fortalezas: no suman puntos', () => {
  const r = S.evaluate('La participación en nuestro gobierno subió según informe del Servel. Propongo mantener el voto porque la participación ayuda.');
  assert.deepEqual(r.fortalezas.map(x => x.criterio).sort(), ['1.4', '3.1', '5.2']);
  assert.equal(r.evidencias.length, 0); assert.equal(r.fases.reduce((n, f) => n + f.infracciones.length, 0), 0);
  for (const x of r.fortalezas) assert.ok(r.definiciones_aplicadas[x.atomo]);
});
test('la frase contraria a una buena práctica es un punto por revisar, aunque lleve su propio «no»', () => {
  const r = S.evaluate('Es seguro que nuestro gobierno ganará. No tienen argumentos. Como era de esperar de esa gente.');
  assert.deepEqual(r.evidencias.map(x => x.criterio), ['3.2', '4.1', '4.3']); assert.ok(r.evidencias.every(x => x.contraria));
  assert.equal(S.evaluate('No es seguro que nuestro gobierno gane.').evidencias.length, 0);
});
test('«ellos» solo no es un ataque, y «pero» o «es» ya no marcan nada', () => {
  const r = S.evaluate('Ellos quieren otra ley para nuestro gobierno. El presupuesto es del Estado, sin embargo falta.');
  assert.equal(r.evidencias.length, 0);
  for (const c of ['1.1', '3.3']) assert.equal(r.atomos_no_evaluados.find(x => x.criterio === c).motivo, 'criterio_en_rediseno');
});
test('una causa solo se marca si ningún dato trata su mismo tema', () => {
  assert.ok(S.evaluate('La ley causa pobreza en nuestro gobierno.').evidencias.some(x => x.criterio === '2.2'));
  const r = S.evaluate('La ley causa pobreza en nuestro gobierno. La pobreza subió 4%.');
  assert.ok(!r.evidencias.some(x => x.criterio === '2.2')); assert.ok(r.senales_descartadas.some(x => x.motivo === 'con_dato'));
});
test('una señal mal escrita no arrastra a las demás, y el reintento no repite la misma consulta', async () => {
  let n = 0;
  const r = await correr(T, () => ({ text: '{"estado":"verificado"}', sources: F }), () => (++n === 1
    ? '{"senales":[{"n":1,"categoria":"uso_legitimo","confianza":0.9,"explicacion":"bien"},{"n":2,"categoria":"uso_legitimo","confianza":0.9,"explicacion":"dice "siempre" aquí"}]}' : bien()));
  const p = pedidos.filter(x => x.etapa === 'semantic_review');
  assert.equal(p.length, 2); assert.notEqual(p[0].config.temperature, p[1].config.temperature);
  assert.equal(p[0].config.responseMimeType, 'application/json');
  assert.ok(r.semantic_review.every(x => !x.revision_semantica.error_tecnico)); assert.equal(r.completitud.status, 'complete');
  assert.equal(r.semantic_review[0].revision_semantica.razon, 'bien', 'la que llegó bien se conserva');
});
test('el mensaje interno del proveedor no sale en la respuesta', async () => {
  const r = await correr(T, () => { throw new Error('detalle interno'); });
  assert.doesNotMatch(JSON.stringify(r), /detalle interno/);
});
test('lo que pasa en otro país no confirma ni desmiente: caso real de Chile y México', async () => {
  const con = async (l, estado, fuentes) => { lugar = l; const r = await correr(T + ' Es un dato de Chile.', () => ({ text: JSON.stringify({ estado, lugar_fuentes: fuentes }), sources: F })); lugar = undefined; return r.confiabilidad_factual; };
  let c = await con('Chile', 'refutado', 'México');
  assert.equal(c.claims_refutados.length, 0); assert.equal(c.claims_evidencia_insuficiente.length, 1); assert.deepEqual(c.claims_evidencia_insuficiente[0].fuentes, []);
  assert.match(consulta, /Chile$/, 'la búsqueda lleva el lugar');
  c = await con('Chile', 'refutado', 'Región Metropolitana, Chile'); assert.equal(c.claims_refutados.length, 1);
  c = await con('Chile', 'evidencia_insuficiente', 'México'); assert.equal(c.claims_evidencia_insuficiente[0].justificacion, 'Las fuentes encontradas no hablan del mismo lugar.');
  c = await con('no aplica', 'verificado', ''); assert.equal(c.claims_verificados.length, 1);
});
test('si el texto no dice el país se busca en Chile, se avisa y nunca alcanza para refutar', async () => {
  const con = async (l, cita, estado, fuentes, texto = T) => { lugar = l; enTexto = cita; const r = await correr(texto, () => ({ text: JSON.stringify({ estado, justificacion: 'x', lugar_fuentes: fuentes }), sources: F })); lugar = enTexto = undefined; return r.confiabilidad_factual; };
  let c = await con('no dicho', '', 'verificado', 'Chile'); assert.equal(c.claims_verificados[0].lugar_supuesto, 'Chile'); assert.match(consulta, /Chile$/);
  c = await con('no dicho', '', 'refutado', 'Chile'); assert.equal(c.claims_refutados.length, 0);
  assert.deepEqual(c.claims_evidencia_insuficiente[0].fuentes, F); assert.equal(c.claims_evidencia_insuficiente[0].justificacion_fija, true);
  // Caso real: la IA supuso España por la sigla «INE».
  for (const cita of ['', 'INE', 'España']) { c = await con('España', cita, 'verificado', 'España', T + ' Lo dice el INE.'); assert.equal(c.claims_verificados.length, 0, cita); assert.equal(c.claims_evidencia_insuficiente[0].lugar_supuesto, 'Chile'); }
  c = await con('Francia', 'París', 'verificado', 'Francia', T + ' Pasó en París.'); assert.equal(c.claims_verificados.length, 1); assert.equal(c.claims_verificados[0].lugar_supuesto, undefined); assert.match(consulta, /Francia$/);
  c = await con('no aplica', '', 'verificado', ''); assert.equal(c.claims_verificados[0].lugar_supuesto, undefined);
});
test('una lectura que se contradice no se muestra: se pide otra vez', async () => {
  let n = 0; const s = x => JSON.stringify({ senales: Array.from({ length: 12 }, (_, i) => ({ n: i + 1, categoria: 'uso_legitimo', incumple: x, confianza: 0.9, explicacion: 'e' })) });
  const r = await correr(T, () => ({ text: '{"estado":"verificado"}', sources: F }), () => s(++n === 1));
  assert.equal(n, 2); assert.equal(r.completitud.status, 'complete');
  const mal = await correr(T, () => ({ text: '{"estado":"verificado"}', sources: F }), () => s(true));
  assert.ok(mal.semantic_review.every(x => x.revision_semantica.error_tecnico && x.revision_semantica.falso_positivo === false));
});

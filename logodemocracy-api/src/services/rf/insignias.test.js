// Pruebas de las insignias calculadas desde la evidencia. Ejecutar: node insignias.test.js
'use strict';
const assert = require('assert');
const ins = require('./insignias');
let m = 0;
const ev = (kind, obs, ctx) => ({ kind, observation: obs || {}, context: ctx || {}, createdAt: new Date(Date.UTC(2026, 11, 19, 10, m++)) });
assert.deepStrictEqual(ins.calcular([]), {}, 'sin evidencia, sin insignias');
// Academia: lograda sin ayuda en el episodio e1; con pista en e2
let evs = [
  ev('tutor_interaccion', { mode: 'pregunta' }, { episodeId: 'e1', documentId: 'd1' }),
  ev('tutor_reformulacion', { verdict: 'logrado' }, { episodeId: 'e1', documentId: 'd1' }),
  ev('tutor_interaccion', { mode: 'pista' }, { episodeId: 'e2', documentId: 'd2' }),
  ev('tutor_reformulacion', { verdict: 'logrado' }, { episodeId: 'e2', documentId: 'd2' })
];
let g = ins.calcular(evs);
assert.ok(g['academia-primera-idea'] && g['academia-por-tu-cuenta'], 'primera idea y por tu cuenta');
assert.ok(!g['academia-cinco-lecturas']);
const solo = ins.calcular([evs[2], evs[3]]);
assert.ok(solo['academia-primera-idea'] && !solo['academia-por-tu-cuenta'], 'con pista no cuenta como por tu cuenta');
for (let i = 3; i <= 5; i++) evs.push(ev('tutor_reformulacion', { verdict: 'logrado' }, { episodeId: 'x' + i, documentId: 'd' + i }));
evs.push(ev('tutor_reformulacion', { verdict: 'logrado' }, { episodeId: 'y', documentId: 'd5' }));
assert.ok(ins.calcular(evs)['academia-cinco-lecturas'], 'cinco documentos distintos');
assert.ok(!ins.calcular(evs.slice(0, 6))['academia-cinco-lecturas'], 'cuatro no bastan');
// Lectura
g = ins.calcular([ev('lectura_sesion', { formato: 'texto', minutos: 40 }), ev('lectura_sesion', { formato: 'texto', minutos: 25, terminado: true })]);
assert.ok(g['academia-largo-aliento'] && g['academia-libro-terminado']);
g = ins.calcular([1, 2, 2, 3].map(i => ev('lectura_sesion', { formato: 'ilustrado', obraId: String(i) })));
assert.ok(g['academia-en-familia'], 'tres historias distintas');
assert.ok(!ins.calcular([1, 2, 2].map(i => ev('lectura_sesion', { formato: 'ilustrado', obraId: String(i) })))['academia-en-familia']);
// Principia y ¿En qué se parece?
g = ins.calcular([ev('matematica_diagnostico', {})].concat(Array.from({ length: 10 }, () => ev('matematica_ejercicio', { ok: true, pistas: 0 }))));
assert.ok(g['principia-punto-de-partida'] && g['principia-diez'] && g['principia-sin-pistas']);
g = ins.calcular([ev('parecido_comparacion', {}), ev('parecido_formulacion', { nivel: 3 })]);
assert.ok(g['parecido-primera'] && g['parecido-pauta'] && !g['parecido-cinco']);
// Perfil
g = ins.calcular(['a', 'b', 'c', 'd', 'd', 'e'].map(x => ev('microtest_resultado', { testId: x })).concat([ev('cuestionamiento', {})]));
assert.ok(g['perfil-intuicion'] && g['perfil-discute']);
assert.strictEqual(g['perfil-intuicion'], '2026-12-19');
console.log('insignias: todas las pruebas pasan');

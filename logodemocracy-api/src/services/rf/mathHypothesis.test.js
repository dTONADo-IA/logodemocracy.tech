// Pruebas de la hipótesis matemática (Principia Matemática).
// Ejecutar: node logodemocracy-api/src/services/rf/mathHypothesis.test.js

'use strict';

const assert = require('assert');
const engine = require('./hypothesisEngine');
const math = require('./mathHypothesis');

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('  ✓ ' + name); }

let seq = 0;
function ev(kind, minutes, observation, extra) {
  seq++;
  return Object.assign({
    _id: 'm' + String(seq).padStart(3, '0'),
    kind: kind,
    createdAt: new Date(Date.UTC(2026, 11, 1, 10, minutes)).toISOString(),
    context: { module: 'principia' },
    observation: observation || {}
  }, extra || {});
}
function diag(min, intentos) { return ev('matematica_diagnostico', min, { intentos: intentos }); }
function ej(min, cap, ok, intentos, pistas) { return ev('matematica_ejercicio', min, { cap: cap, ok: ok, intentos: intentos || 1, pistas: pistas || 0 }); }
function global(r) { return r.hipotesis.filter(function (h) { return h.key === 'zdp:matematica'; })[0]; }

test('nivel de ayuda: sin ayuda, una pista, varias, solución', function () {
  assert.strictEqual(math.helpLevel({ ok: true, intentos: 1, pistas: 0 }), 0);
  assert.strictEqual(math.helpLevel({ ok: true, intentos: 2, pistas: 0 }), 1);
  assert.strictEqual(math.helpLevel({ ok: true, intentos: 2, pistas: 2 }), 2);
  assert.strictEqual(math.helpLevel({ ok: false, intentos: 3, pistas: 0 }), 3);
});

test('punto de partida: el más alto resuelto sin fallar uno más fácil', function () {
  assert.strictEqual(math.baseFromAttempts([{ cap: 'numeros', ok: true }, { cap: 'funciones', ok: true }, { cap: 'derivada', ok: false }]), 3);
  assert.strictEqual(math.baseFromAttempts([{ cap: 'potencias', ok: false }, { cap: 'funciones', ok: true }, { cap: 'numeros', ok: true }]), 0);
  assert.strictEqual(math.baseFromAttempts([{ cap: 'numeros', ok: false }]), -1);
});

test('si falló un nivel y después lo acertó, vale el acierto', function () {
  assert.strictEqual(math.baseFromAttempts([{ cap: 'lenguaje', ok: true }, { cap: 'funciones', ok: false }, { cap: 'funciones', ok: true }, { cap: 'pendiente', ok: true }]), 4);
  assert.strictEqual(math.baseFromAttempts([{ cap: 'funciones', ok: true }, { cap: 'funciones', ok: false }]), -1);
});

test('sin evidencia matemática no hay hipótesis matemática', function () {
  const r = engine.build([]);
  assert.strictEqual(r.hipotesis.filter(function (h) { return h.ambito === 'matematica'; }).length, 0);
});

test('el diagnóstico abre la hipótesis en estado inicial', function () {
  const r = engine.build([diag(1, [{ cap: 'numeros', ok: true }, { cap: 'lenguaje', ok: true }, { cap: 'limites', ok: false }])]);
  const g = global(r);
  assert.strictEqual(g.estado, 'inicial');
  assert.strictEqual(g.capitulo, 'funciones');
  assert.ok(/Funciones/.test(g.afirmacion));
});

test('la práctica que coincide sostiene la hipótesis', function () {
  const r = engine.build([
    diag(1, [{ cap: 'numeros', ok: true }, { cap: 'lenguaje', ok: true }, { cap: 'limites', ok: false }]),
    ej(2, 'funciones', true, 2, 1), ej(3, 'funciones', true, 1, 1), ej(4, 'funciones', false, 3, 2)
  ]);
  const g = global(r);
  assert.strictEqual(g.capitulo, 'funciones');
  assert.strictEqual(g.estado, 'sostenida');
  const cap = r.hipotesis.filter(function (h) { return h.key === 'zdp:mat:funciones'; })[0];
  assert.strictEqual(cap.zona, 'zdp');
});

test('si la práctica contradice el diagnóstico, queda en revisión y manda la práctica', function () {
  const r = engine.build([
    diag(1, [{ cap: 'numeros', ok: true }, { cap: 'lenguaje', ok: true }]),
    ej(2, 'funciones', true), ej(3, 'funciones', true), ej(4, 'funciones', true),
    ej(5, 'pendiente', true), ej(6, 'pendiente', true), ej(7, 'pendiente', true)
  ]);
  const g = global(r);
  assert.strictEqual(g.capitulo, 'limites');
  assert.strictEqual(g.estado, 'en_revision');
});

test('cuestionar la hipótesis matemática funciona como las demás', function () {
  const evs = [diag(1, [{ cap: 'numeros', ok: true }]), ev('cuestionamiento', 2, { hypothesisKey: 'zdp:matematica' })];
  assert.strictEqual(global(engine.build(evs)).estado, 'cuestionada');
});

test('determinismo: el orden de entrada no cambia el resultado', function () {
  const evs = [diag(1, [{ cap: 'numeros', ok: true }]), ej(2, 'potencias', true, 2), ej(3, 'potencias', false, 3)];
  assert.deepStrictEqual(engine.build(evs), engine.build(evs.slice().reverse()));
});

console.log('\n' + passed + ' pruebas OK');

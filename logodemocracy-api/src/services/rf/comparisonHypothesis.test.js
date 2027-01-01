// Pruebas de la hipótesis «razonamiento por comparación». Ejecutar: node comparisonHypothesis.test.js
'use strict';
const assert = require('assert');
const engine = require('./hypothesisEngine');
let n = 0;
function ev(kind, min, obs) { n++; return { _id: 'e' + n, kind, createdAt: new Date(Date.UTC(2026, 11, 18, 12, min)), observation: obs }; }
function hip(evs) { return engine.build(evs).hipotesis.filter(h => h.key === 'zdp:comparacion')[0]; }

assert.strictEqual(hip([]), undefined, 'sin evidencia no hay hipótesis');
let h = hip([ev('parecido_comparacion', 1, { a: 'A', b: 'B', nivel_intuicion: 1 })]);
assert.strictEqual(h.estado, 'inicial'); assert.strictEqual(h.zona, 'zdp'); assert.strictEqual(h.nivel_solo, 1);
h = hip([ev('parecido_comparacion', 1, { a: 'A', b: 'B', nivel_intuicion: 1 }), ev('parecido_formulacion', 2, { a: 'A', b: 'B', nivel: 2, preguntas: 2 })]);
assert.strictEqual(h.zona, 'zdp'); assert.strictEqual(h.nivel_con_apoyo, 2); assert.strictEqual(h.estado, 'inicial', 'una sola comparación no confirma nada');
assert.strictEqual(hip([1, 2].map(m => ev('parecido_comparacion', m, { nivel_intuicion: 2 }))).estado, 'sostenida');
assert.ok(/zona de desarrollo próximo/.test(h.afirmacion));
h = hip([ev('parecido_comparacion', 1, { nivel_intuicion: 3 }), ev('parecido_comparacion', 2, { nivel_intuicion: 3 })]);
assert.strictEqual(h.zona, 'autonomia');
h = hip([ev('parecido_comparacion', 1, { nivel_intuicion: 1 }), ev('parecido_formulacion', 2, { nivel: 1 })]);
assert.strictEqual(h.zona, 'apoyo_alto');
h = hip([ev('parecido_comparacion', 1, { nivel_intuicion: 1 }), ev('parecido_comparacion', 2, { nivel_intuicion: 3 })]);
assert.strictEqual(h.estado, 'en_revision');
const a = engine.build([ev('parecido_comparacion', 1, { nivel_intuicion: 2 })]), b = engine.build([ev('parecido_comparacion', 1, { nivel_intuicion: 2 })]);
assert.deepStrictEqual(a.hipotesis.map(x => x.afirmacion), b.hipotesis.map(x => x.afirmacion), 'determinista');
h = hip([ev('parecido_comparacion', 1, { nivel_intuicion: 0 }), ev('parecido_formulacion', 2, { nivel: 0 })]);
assert.strictEqual(h.estado, 'inicial', 'sin niveles válidos no puede quedar en revisión');
console.log('comparisonHypothesis: todas las pruebas pasan');

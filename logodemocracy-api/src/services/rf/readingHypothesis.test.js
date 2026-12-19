// Pruebas de la hipótesis «lectura por cuenta propia». Ejecutar: node readingHypothesis.test.js
'use strict';
const assert = require('assert');
const engine = require('./hypothesisEngine');
let n = 0;
function ev(kind, min, obs) { n++; return { _id: 'l' + n, kind, createdAt: new Date(Date.UTC(2026, 11, 19, 12, min)), observation: obs }; }
function hip(evs) { return engine.build(evs).hipotesis.filter(h => h.key === 'lectura:libre')[0]; }
const Q = (min, extra) => ev('lectura_sesion', min, Object.assign({ fuente: 'gutenberg', obraId: '2000', titulo: 'Don Quijote', formato: 'texto', minutos: 5, avance: 3 }, extra));
const S = (min, id) => ev('lectura_sesion', min, { fuente: 'storyweaver', obraId: id || '1', titulo: 'La Gata y El Violín', formato: 'ilustrado', minutos: 0 });

assert.strictEqual(hip([]), undefined, 'sin evidencia no hay hipótesis');
let h = hip([Q(1)]);
assert.strictEqual(h.estado, 'inicial'); assert.ok(/1 obra/.test(h.afirmacion)); assert.ok(/Siguiente paso/.test(h.afirmacion));
h = hip([Q(1, { minutos: 5 }), Q(2, { minutos: 6 }), Q(3, { minutos: 4, terminado: true, avance: 100 })]);
assert.strictEqual(h.estado, 'sostenida'); assert.strictEqual(h.preferencia, 'texto'); assert.strictEqual(h.sesion_tipica, 5);
assert.ok(/sesiones cortas/.test(h.afirmacion)); assert.ok(/Terminaste 1 libro/.test(h.afirmacion)); assert.strictEqual(h.minutos_total, 15);
h = hip([S(1, 'a'), S(2, 'b'), S(3, 'c'), S(4, 'd')]);
assert.strictEqual(h.preferencia, 'ilustrado'); assert.ok(/4 historias ilustradas/.test(h.afirmacion));
h = hip([Q(1), S(2), Q(3), S(4)]);
assert.strictEqual(h.estado, 'en_revision'); assert.strictEqual(h.preferencia, null);
h = hip([Q(1, { minutos: 30 }), Q(2, { minutos: 25 }), ev('lectura_reflexion', 3, { fuente: 'gutenberg', obraId: '2000', titulo: 'Don Quijote', texto: 'x' })]);
assert.ok(/sesiones largas/.test(h.afirmacion)); assert.ok(/1 vez/.test(h.afirmacion));
const a = engine.build([Q(1), S(2)]), b = engine.build([Q(1), S(2)]);
assert.deepStrictEqual(a.hipotesis.map(x => x.afirmacion), b.hipotesis.map(x => x.afirmacion), 'determinista');
assert.ok(!engine.build([Q(1)]).hipotesis.some(x => x.tipo === 'zdp' && x.ambito === 'lectura_libre'), 'no se mezcla con la ZDP');
console.log('readingHypothesis: todas las pruebas pasan');

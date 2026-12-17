// Pruebas del motor de hipótesis de aprendizaje (contrato hipotesis-aprendizaje v1).
// Ejecutar: node logodemocracy-api/src/services/rf/hypothesisEngine.test.js

'use strict';

const assert = require('assert');
const engine = require('./hypothesisEngine');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('  ✓ ' + name);
}

let seq = 0;
function ev(kind, minutes, extra) {
  seq++;
  return Object.assign({
    _id: 'e' + String(seq).padStart(3, '0'),
    kind: kind,
    createdAt: new Date(Date.UTC(2026, 11, 1, 10, minutes)).toISOString(),
    context: {},
    observation: {},
    help_level: null,
    help_type: null
  }, extra || {});
}

function microtest(minutes, testId, counts) {
  return ev('microtest_resultado', minutes, {
    context: { module: 'microtests' },
    observation: { testId: testId, counts: counts }
  });
}

function interaccion(minutes, episodeId, doc, level, type) {
  return ev('tutor_interaccion', minutes, {
    context: { module: 'academia', documentId: doc, documentTitle: 'Doc ' + doc, episodeId: episodeId },
    help_level: level,
    help_type: type || null
  });
}

function reformulacion(minutes, episodeId, doc, verdict) {
  return ev('tutor_reformulacion', minutes, {
    context: { module: 'academia', documentId: doc, documentTitle: 'Doc ' + doc, episodeId: episodeId },
    observation: { verdict: verdict }
  });
}

function find(result, key) {
  return result.hipotesis.filter(function (h) { return h.key === key; })[0];
}

console.log('Motor de hipótesis ' + engine.RULE_VERSION);

test('sin evidencia no hay hipótesis', function () {
  const r = engine.build([]);
  assert.strictEqual(r.hipotesis.length, 0);
  assert.strictEqual(r.total_evidencia, 0);
});

test('un microtest abre una hipótesis en estado inicial', function () {
  const r = engine.build([microtest(0, 'brujula', { ejemplo: 3, principio: 1, analogia: 1, secuencia: 0 })]);
  const h = find(r, 'forma:entrada_al_contenido');
  assert.ok(h);
  assert.strictEqual(h.estado, 'inicial');
  assert.deepStrictEqual(h.indicadores, ['ejemplo']);
  assert.ok(/ejemplos concretos/.test(h.afirmacion));
  assert.ok(/3 de 5/.test(h.porque[0]));
});

test('empate en el microtest produce una afirmación combinada', function () {
  const r = engine.build([microtest(0, 'brujula', { ejemplo: 2, principio: 0, analogia: 2, secuencia: 1 })]);
  const h = find(r, 'forma:entrada_al_contenido');
  assert.deepStrictEqual(h.indicadores, ['analogia', 'ejemplo']);
  assert.ok(/en la misma medida/.test(h.afirmacion));
});

test('solo cuenta el último intento de cada microtest', function () {
  const r = engine.build([
    microtest(0, 'brujula', { ejemplo: 5 }),
    microtest(5, 'brujula', { secuencia: 4, ejemplo: 1 })
  ]);
  assert.deepStrictEqual(find(r, 'forma:entrada_al_contenido').indicadores, ['secuencia']);
});

test('episodio: el nivel es la ayuda máxima antes del logro', function () {
  const eps = engine._buildEpisodes([
    interaccion(0, 'ep1', 'a.md', 1),
    interaccion(1, 'ep1', 'a.md', 2, 'ejemplo'),
    reformulacion(2, 'ep1', 'a.md', 'logrado'),
    interaccion(3, 'ep1', 'a.md', 3) // después del logro: no cuenta
  ]);
  assert.strictEqual(eps[0].outcome.level, 2);
  assert.strictEqual(eps[0].outcome.zone, 'zdp');
});

test('logro sin ayuda = autonomía; con explicación completa = apoyo alto', function () {
  const eps = engine._buildEpisodes([
    reformulacion(0, 'ep1', 'a.md', 'logrado'),
    interaccion(1, 'ep2', 'a.md', 3),
    reformulacion(2, 'ep2', 'a.md', 'logrado')
  ]);
  assert.strictEqual(eps[0].outcome.zone, 'autonomia');
  assert.strictEqual(eps[1].outcome.zone, 'apoyo_alto');
});

test('fallar después de una explicación completa = todavía fuera de alcance', function () {
  const eps = engine._buildEpisodes([
    interaccion(0, 'ep1', 'a.md', 3),
    reformulacion(1, 'ep1', 'a.md', 'no_logrado')
  ]);
  assert.strictEqual(eps[0].outcome.zone, 'fuera_de_alcance');
});

test('un episodio sin reformulación no produce evidencia de ZDP', function () {
  const r = engine.build([interaccion(0, 'ep1', 'a.md', 2, 'ejemplo')]);
  assert.strictEqual(find(r, 'zdp:doc:a.md'), undefined);
  assert.strictEqual(r.episodios.abiertos, 1);
});

test('ZDP por documento: una sola observación es inicial, dos coincidentes la sostienen', function () {
  const one = engine.build([
    interaccion(0, 'ep1', 'a.md', 1),
    reformulacion(1, 'ep1', 'a.md', 'logrado')
  ]);
  assert.strictEqual(find(one, 'zdp:doc:a.md').estado, 'inicial');

  const two = engine.build([
    interaccion(0, 'ep1', 'a.md', 1),
    reformulacion(1, 'ep1', 'a.md', 'logrado'),
    interaccion(2, 'ep2', 'a.md', 2, 'analogia'),
    reformulacion(3, 'ep2', 'a.md', 'logrado')
  ]);
  const h = find(two, 'zdp:doc:a.md');
  assert.strictEqual(h.zona, 'zdp');
  assert.strictEqual(h.estado, 'sostenida');
  assert.strictEqual(h.porque.length, 2);
});

test('ZDP: tres zonas distintas quedan en revisión y gana la más reciente', function () {
  const r = engine.build([
    reformulacion(0, 'ep1', 'a.md', 'logrado'),
    interaccion(1, 'ep2', 'a.md', 1),
    reformulacion(2, 'ep2', 'a.md', 'logrado'),
    interaccion(3, 'ep3', 'a.md', 3),
    reformulacion(4, 'ep3', 'a.md', 'logrado')
  ]);
  const h = find(r, 'zdp:doc:a.md');
  assert.strictEqual(h.estado, 'en_revision');
  assert.strictEqual(h.zona, 'apoyo_alto');
});

test('la práctica coincidente sostiene la hipótesis del microtest', function () {
  const list = [microtest(0, 'brujula', { ejemplo: 3, principio: 1, analogia: 1 })];
  for (let i = 0; i < 3; i++) {
    list.push(interaccion(10 + i * 3, 'p' + i, 'a.md', 2, 'ejemplo'));
    list.push(reformulacion(11 + i * 3, 'p' + i, 'a.md', 'logrado'));
  }
  const h = find(engine.build(list), 'forma:entrada_al_contenido');
  assert.strictEqual(h.estado, 'sostenida');
});

test('la práctica contradictoria pone la hipótesis en revisión y propone alternativa', function () {
  const list = [microtest(0, 'brujula', { principio: 4, ejemplo: 1 })];
  for (let i = 0; i < 3; i++) {
    list.push(interaccion(10 + i * 3, 'p' + i, 'a.md', 2, 'analogia'));
    list.push(reformulacion(11 + i * 3, 'p' + i, 'a.md', 'logrado'));
  }
  const r = engine.build(list);
  const h = find(r, 'forma:entrada_al_contenido');
  assert.strictEqual(h.estado, 'en_revision');
  assert.deepStrictEqual(h.alternativa, ['analogia']);
  // El tutor sigue la práctica, no el microtest.
  assert.strictEqual(engine.pedagogyFor(r, 'a.md').entrada, 'analogia');
});

test('poca práctica no cambia el estado inicial', function () {
  const r = engine.build([
    microtest(0, 'brujula', { principio: 4, ejemplo: 1 }),
    interaccion(1, 'p1', 'a.md', 2, 'analogia'),
    reformulacion(2, 'p1', 'a.md', 'logrado')
  ]);
  const h = find(r, 'forma:entrada_al_contenido');
  assert.strictEqual(h.estado, 'inicial');
  assert.ok(/poca práctica/.test(h.porque.join(' ')));
});

test('cuestionar una hipótesis la saca de la adaptación del tutor', function () {
  const list = [
    microtest(0, 'brujula', { ejemplo: 4, principio: 1 }),
    ev('cuestionamiento', 5, { observation: { hypothesisKey: 'forma:entrada_al_contenido', motivo: 'prefiero la teoría' } })
  ];
  const r = engine.build(list);
  const h = find(r, 'forma:entrada_al_contenido');
  assert.strictEqual(h.estado, 'cuestionada');
  assert.ok(/prefiero la teoría/.test(h.porque.join(' ')));
  assert.strictEqual(engine.pedagogyFor(r, null).entrada, null);
});

test('evidencia nueva después de cuestionar pasa a revisión', function () {
  const list = [
    microtest(0, 'brujula', { ejemplo: 4, principio: 1 }),
    ev('cuestionamiento', 5, { observation: { hypothesisKey: 'forma:entrada_al_contenido' } }),
    microtest(9, 'brujula', { ejemplo: 3, secuencia: 2 })
  ];
  assert.strictEqual(find(engine.build(list), 'forma:entrada_al_contenido').estado, 'en_revision');
});

test('retirar el cuestionamiento devuelve el estado original', function () {
  const list = [
    microtest(0, 'brujula', { ejemplo: 4, principio: 1 }),
    ev('cuestionamiento', 5, { observation: { hypothesisKey: 'forma:entrada_al_contenido' } }),
    ev('cuestionamiento_retirado', 6, { observation: { hypothesisKey: 'forma:entrada_al_contenido' } })
  ];
  assert.strictEqual(find(engine.build(list), 'forma:entrada_al_contenido').estado, 'inicial');
});

test('determinismo: el orden de entrada no cambia el resultado', function () {
  const list = [
    microtest(0, 'brujula', { ejemplo: 3, analogia: 2 }),
    interaccion(1, 'ep1', 'a.md', 1),
    reformulacion(2, 'ep1', 'a.md', 'logrado'),
    interaccion(3, 'ep2', 'b.md', 3),
    reformulacion(4, 'ep2', 'b.md', 'parcial')
  ];
  const a = JSON.stringify(engine.build(list));
  const b = JSON.stringify(engine.build(list.slice().reverse()));
  assert.strictEqual(a, b);
});

test('pedagogyFor entrega la zona del documento activo', function () {
  const r = engine.build([
    interaccion(0, 'ep1', 'a.md', 2, 'ejemplo'),
    reformulacion(1, 'ep1', 'a.md', 'logrado')
  ]);
  const p = engine.pedagogyFor(r, 'a.md');
  assert.strictEqual(p.zona_documento, 'zdp');
  assert.strictEqual(engine.pedagogyFor(r, 'otro.md').zona_documento, null);
});

console.log('\n' + passed + ' pruebas OK');

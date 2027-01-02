// El ciclo de aprendizaje entre prótesis cognitivas: qué cuenta, qué no cuenta y qué concluye (docs/contracts/rey-filosofo/ciclo-v1.md).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { inyectar, inyectarPaquete, RAIZ } = require('./_dobles');
inyectarPaquete('mongoose', {}); inyectar('logodemocracy-api/src/models/LearningEvidence', {});
const S = p => require(path.join(RAIZ, 'logodemocracy-api/src/services/rf', p)), leer = p => fs.readFileSync(path.join(RAIZ, p), 'utf8');
const K = S('ciclo'), H = S('hypothesisEngine'), Z = S('zona'), E = S('ejemplos'), I = S('insignias');
const c0 = x => K.normalizar({ id: 'a1', modulo: 'sophia', tema: 'Los jóvenes', turno: 0, ayuda: 0, ...x });
const DIA = 864e5, T0 = Date.UTC(2027, 0, 1);
const ev = (dia, kind, observation, x) => ({ _id: kind + dia + Math.random(), kind, observation, context: { module: 'sophia', episodeId: 'a1' }, help_level: 0, createdAt: new Date(T0 + dia * DIA), ...x });

test('la frase que cita la IA tiene que existir en lo que la persona escribió', () => {
  const dice = 'No me convence, porque solo mira a mi sobrino y no a los demás.';
  const r = K.leer('Buen punto.\n\nGESTO: evalua\nFRASE: «no me convence porque solo mira a mi sobrino»', dice, c0());
  assert.equal(r.gesto, 'evalua'); assert.equal(r.texto, 'Buen punto.'); assert.match(r.frase, /sobrino/);
  for (const malo of ['GESTO: evalua\nFRASE: no me convence por falta de datos oficiales', 'GESTO: evalua\nFRASE: no me convence', 'GESTO: inventado\nFRASE: porque solo mira a mi sobrino', 'GESTO: ninguno\nFRASE: ', 'Sin etiquetas'])
    assert.equal(K.leer(malo, dice, c0()).gesto, null, malo);
});
test('«de acuerdo» y «gracias» no cuentan, aunque la IA se equivoque', () => {
  for (const t of ['Gracias', 'De acuerdo', 'ok, me gustó']) assert.equal(K.leer('GESTO: evalua\nFRASE: ' + t, t, c0()).gesto, null, t);
});
test('un gesto cuenta una vez por ciclo, y guarda con cuánta ayuda salió', () => {
  const r = { gesto: 'evalua', frase: 'porque solo mira a mi sobrino', anticipo: null };
  const uno = K.evidencia(c0({ turno: 1, ayuda: 0 }), r, []);
  assert.equal(uno.length, 1); assert.equal(uno[0].help_level, 1, 'después de una pregunta del tutor ya no es «por su cuenta»');
  assert.equal(K.evidencia(c0({ turno: 3 }), r, uno).length, 0);
});
test('lo que llega del navegador se acota, y de Clío no se guarda el tema', () => {
  assert.equal(K.normalizar({ id: 'x', modulo: 'otro' }), null); assert.equal(K.normalizar(null), null);
  const c = K.normalizar({ id: 'x'.repeat(200), modulo: 'clio', tema: 'las pensiones', ayuda: 99, turno: -4, paso: 'zzz' });
  assert.equal(c.id.length, 60); assert.equal(c.tema, null); assert.equal(c.ayuda, 2); assert.equal(c.turno, 0); assert.equal(c.paso, 'contrasta');
});
test('la zona: con ayuda hoy, por su cuenta otro día, y entonces se movió', () => {
  const g = (d, ayuda, id) => ev(d, 'ciclo_gesto', { gesto: 'problematiza', texto: 'falta saber quién lo midió' }, { help_level: ayuda, context: { module: 'sophia', episodeId: id } });
  const de = (l, k) => H.build(l, {}).hipotesis.find(h => h.key === k), uno = de([g(1, 1, 'a')], 'dialogar:zona');
  assert.equal(uno.estado, 'inicial'); assert.deepEqual(uno.gestos_con, ['problematiza']); assert.ok(!de([g(1, 1, 'a')], 'dialogar:movio'));
  assert.ok(!de([g(1, 1, 'a'), g(1, 0, 'b')], 'dialogar:movio'), 'el mismo día no es haber aprendido');
  assert.ok(de([g(1, 1, 'a'), g(6, 0, 'b')], 'dialogar:movio'));
});
test('si hay una sola señal, no se dice que no hay información', () => {
  const r = Z.retrato(H.build([ev(1, 'ciclo_gesto', { gesto: 'evalua', texto: 'x' }, { help_level: 1 })], {}), {});
  assert.equal(r.frases[0], 'Con una pregunta logras decir si un resultado te convence, y por qué.'); assert.match(r.frases[1], /primera señal/);
});
test('Céfiro: ni tema ni frase, y los dos lados cuentan una vez por investigación', () => {
  const c = K.normalizar({ id: 'f', modulo: 'cefiro', tema: 'Chile y Argentina', turno: 0 }); assert.equal(c.tema, null);
  const e = K.evidencia(c, { gesto: 'problematiza', frase: 'falta la versión del otro país', anticipo: null }, []); assert.equal(e.length, 1); assert.equal(e[0].observation.texto, null);
  assert.match(K.bloque(c, 'evalua', []), /No digas quién tiene la culpa/); assert.doesNotMatch(K.bloque(c0(), 'evalua', []), /guerra/);
  const l = (d, dos, id) => ev(d, 'cefiro_lados', { dos }, { context: { module: 'cefiro', episodeId: id } }), de = x => H.build(x, {}).hipotesis.find(h => h.key === 'causas:cefiro');
  const h = de([l(1, false, 'a'), l(2, true, 'a')]); assert.equal(h.de, 1); assert.equal(h.dos, 1); assert.equal(h.estado, 'inicial');
  assert.ok(I.calcular([l(1, true, 'a')], true)['cefiro-dos-lados']); assert.ok(!I.calcular([l(1, false, 'a')], true)['cefiro-dos-lados']);
});
test('mientras Céfiro esté en pausa, nada público lo nombra', () => {
  assert.doesNotMatch(JSON.stringify(E.ver('elena', T0)), /Céfiro/); assert.match(JSON.stringify(E.ver('elena', T0, true)), /Céfiro/);
  assert.match(leer('assets/js/rf-como-funciona.js'), /'cefiro'\]/); assert.match(leer('assets/js/platform/insignias.js'), /activo\('cefiro'\)/); assert.match(leer('assets/js/rey-filosofo-hipotesis.js'), /data-modulo=/);
});
test('retomar: se propone días después y no se repite', () => {
  const g = ev(0, 'ciclo_gesto', { gesto: 'evalua', texto: 'porque solo mira a uno' }, { help_level: 1 });
  const d = (l, dia) => Z.desafio(H.build(l, {}), T0 + dia * DIA);
  assert.notEqual((d([g], 0.2) || {}).tipo, 'retoma'); assert.equal(d([g], 6).tipo, 'retoma'); assert.equal(d([g], 6).ciclo.id, 'a1');
  assert.notEqual((d([g, ev(6, 'ciclo_retoma', { gesto: 'evalua' })], 7) || {}).tipo, 'retoma');
});
test('las insignias nuevas premian lo que la persona hizo', () => {
  const g = k => ev(1, 'ciclo_gesto', { gesto: k, texto: 'x' });
  assert.ok(I.calcular([g('evalua')], true)['dialogo-razon']); assert.ok(!I.calcular([g('evalua')], true)['dialogo-supuesto']); assert.ok(I.calcular([g('problematiza')], true)['dialogo-supuesto']);
  assert.ok(!I.calcular([ev(2, 'ciclo_retoma', { gesto: null })], true)['dialogo-vuelta']);
});
test('las personas de ejemplo son inventadas, estables y usan el mismo cálculo', () => {
  for (const p of ['ana', 'martin', 'elena']) {
    const a = E.ver(p, T0), b = E.ver(p, T0);
    assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), p); assert.equal(a.retrato.habilidades.length, 8); assert.ok(a.hipotesis.length && a.evidencia.length);
  }
  assert.equal(E.ver('nadie', T0), null);
  assert.ok(E.ver('elena', T0).retrato.habilidades.every(h => h.estado), 'Elena usó todo'); assert.ok(E.ver('ana', T0).retrato.habilidades.some(h => !h.estado), 'Ana recién empieza');
  const js = leer('assets/js/rey-filosofo-hipotesis.js'); assert.match(js, /no existe: su actividad es inventada/); assert.match(js, /if \(state\.ejemplo\) root\.insertAdjacentHTML/);
});
test('Ágora: solo lo que confirma la otra persona, sin texto y nunca entre adolescentes', () => {
  const s = leer('logodemocracy-api/src/controllers/agora/conversacionController.js'), f = s.slice(s.indexOf('async function anotarEntendimiento'), s.indexOf('// La otra persona confirma'));
  assert.match(f, /grupo === 'adolescente'\) return/); assert.match(f, /observation: \{ confirmada: confirmada \}/);
});
test('«Cómo funciona» da crédito a quienes pensaron cada idea', () => {
  const t = leer('assets/js/rf-como-funciona.js');
  for (const n of ['Vygotsky', 'Jerome Bruner', 'David Wood', 'Gail Ross', 'Michelene Chi', 'Dunlosky', 'Mislevy', 'Judy Kay', 'Abrami', 'Bastani', 'Yizhou Fan', 'Bateson', 'Rapoport', 'Deci']) assert.ok(t.includes(n), n);
});
test('el navegador y el servidor hablan de los mismos módulos', () => {
  const t = leer('assets/js/platform/ciclo.js'); for (const m of Object.keys(K.MODULOS)) assert.ok(t.includes(m), m);
  for (const g of Object.keys(K.GESTOS)) assert.ok(leer('ReyFilosofoChat.js').includes(g + ": 'Quedó"), g);
});
test('cada frase de la hipótesis se entiende sola, sin conocer el juego', () => {
  // «Ya puedes proponer algo que sirva a los dos»: ¿a los dos quiénes? Estas palabras solo tienen sentido dentro de una historia.
  const jerga = /\bsirva a los dos\b|trampa|disfraz|juras|nivel \d de 5, (ver|separar|dudar|conectar|crear)|en este viaje|la superficie\.|llevarla a otro caso|\b0 (veces|de \d+ (por|con))|tomaste 0|resolviste 0 por/i, V = S('viaje/todo');
  for (const h of Object.values(V.habilidades)) for (const n of h.nivel) assert.doesNotMatch(n, jerga);
  for (const p of ['ana', 'martin', 'elena']) { const d = E.ver(p, T0, true);
    for (const x of [...d.retrato.frases, ...d.retrato.habilidades.flatMap(h => [h.nombre, h.estado || '', h.texto || '']), ...d.hipotesis.flatMap(h => [h.titulo, h.afirmacion, ...h.porque])]) assert.doesNotMatch(x, jerga, x);
    assert.ok(d.retrato.frases.length <= 4); }
});

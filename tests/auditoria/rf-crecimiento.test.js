// Rey Filósofo: logros de conversación, segunda vuelta de microtests y «Antes y ahora». Reglas puras, sin IA ni base de datos.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const RAIZ = path.join(__dirname, '../..');
const RF = path.join(RAIZ, 'logodemocracy-api/src/services/rf');
const C = require(path.join(RF, 'crecimiento')), I = require(path.join(RF, 'insignias')), H = require(path.join(RF, 'hypothesisEngine'));

let n = 0;
const ev = (kind, observation, context, extra) => ({ _id: 'x' + (++n), kind, observation: observation || {}, context: context || {}, createdAt: new Date(Date.UTC(2026, 11, 1, 10, n)), ...extra });
const micro = (testId, counts) => ev('microtest_resultado', { testId, counts });
const pide = (ep, help_type, help_level = 2, doc = ep) => ev('tutor_interaccion', { mode: 'apoyo' }, { episodeId: ep, documentId: doc }, { help_level, help_type });
const explica = (ep, verdict, texto = 'idea ' + ep, doc = ep) => ev('tutor_reformulacion', { verdict, texto }, { episodeId: ep, documentId: doc, documentTitle: 'Texto ' + doc });
const responder = s => Object.fromEntries(s.preguntas.map(p => [p.id, p.opciones[0].id]));

test('sin microtest inicial no propone nada; con él, solo cuando hay una razón', () => {
  assert.equal(C.siguiente([]).estado, 'sin_inicio');
  const base = [micro('brujula', { ejemplo: 4, principio: 1 })];
  assert.deepEqual(C.siguiente(base), { estado: 'todavia_no', faltan: C.INTERACCIONES_PARA_REVISAR });
  const muchas = base.concat(Array.from({ length: C.INTERACCIONES_PARA_REVISAR }, (_, i) => ev('lectura_reflexion', { texto: 'a' + i })));
  assert.equal(C.siguiente(muchas).razon, 'interaccion');
});

test('si la práctica contradice el perfil, propone preguntas de esa parte y no las repite al responder', () => {
  const evs = [micro('brujula', { ejemplo: 4, principio: 1 })];
  for (const e of ['a', 'b', 'c']) evs.push(pide(e, 'secuencia'), explica(e, 'logrado'));
  const s = C.siguiente(evs);
  assert.deepEqual([s.estado, s.razon, s.dimension, s.preguntas.length], ['lista', 'practica', 'entrada_al_contenido', 3]);
  assert.ok(!/secuencia|analogia|indicador/.test(JSON.stringify(s.preguntas.map(p => p.opciones.map(o => o.id)))));
  const d = C.evaluar(evs, responder(s));
  assert.equal(d.observation.testId, 'repaso_entrada');
  assert.equal(Object.values(d.observation.counts).reduce((a, b) => a + b, 0), 3);
  const despues = evs.concat(ev(d.kind, d.observation));
  assert.equal(C.siguiente(despues).estado, 'todavia_no');
  assert.ok(H.build(despues).hipotesis.find(h => h.key === 'forma:entrada_al_contenido').porque.some(p => /segunda vuelta/.test(p)));
});

test('lo que la persona cuestiona va primero, y responder lo deja en revisión', () => {
  const evs = [micro('premisa_oculta_1', { vinculo: 5 }), ev('cuestionamiento', { hypothesisKey: 'forma:deteccion_de_premisas_ocultas' })];
  const s = C.siguiente(evs);
  assert.deepEqual([s.razon, s.dimension], ['cuestionada', 'deteccion_de_premisas_ocultas']);
  const d = C.evaluar(evs, responder(s));
  assert.equal(H.build(evs.concat(ev(d.kind, d.observation))).hipotesis[0].estado, 'en_revision');
});

test('rechaza respuestas incompletas, inventadas o fuera de lugar', () => {
  const evs = [micro('brujula', { ejemplo: 5 }), ev('cuestionamiento', { hypothesisKey: 'forma:entrada_al_contenido' })];
  const buena = responder(C.siguiente(evs)), [k] = Object.keys(buena);
  for (const r of [null, 'x', {}, { ...buena, [k]: '9' }, { ...buena, [k]: 'ejemplo' }, { ...buena, [k]: { $ne: 1 } }]) assert.equal(C.evaluar(evs, r), null);
  assert.equal(C.evaluar([], buena), null);
});

test('cada vuelta cambia las preguntas y el orden de las opciones', () => {
  const evs = [micro('brujula', { ejemplo: 5 }), ev('cuestionamiento', { hypothesisKey: 'forma:entrada_al_contenido' })];
  const uno = C.siguiente(evs), d = C.evaluar(evs, responder(uno));
  evs.push(ev(d.kind, d.observation), ev('cuestionamiento', { hypothesisKey: 'forma:entrada_al_contenido' }));
  const dos = C.siguiente(evs);
  assert.equal(dos.vuelta, 2);
  assert.notEqual(dos.preguntas[0].id, uno.preguntas[0].id);
  assert.equal(new Set(uno.preguntas.map(p => p.opciones[0].id)).size, 3);
});

test('logros de conversación: insistir, menos ayuda y volver; apagados no aparecen', () => {
  const evs = [pide('a', 'ejemplo', 3), explica('a', 'no_logrado'), explica('a', 'logrado'), pide('b', 'ejemplo', 1), explica('b', 'logrado'), pide('c', 'ejemplo', 1)];
  assert.equal(I.calcular(evs)['conversa-insistir'], undefined);
  const g = I.calcular(evs, true);
  assert.ok(g['conversa-insistir'] && g['conversa-menos-ayuda'] && g['conversa-tres-textos']);
  assert.ok(!g['conversa-volver'] && !g['conversa-segunda-vuelta']);
  evs.push({ ...pide('d', 'ejemplo', 1, 'a'), createdAt: new Date(Date.UTC(2026, 11, 5)) });
  assert.ok(I.calcular(evs, true)['conversa-volver']);
  const sube = [pide('a', 'ejemplo', 1), explica('a', 'logrado'), pide('b', 'ejemplo', 3), explica('b', 'logrado')];
  assert.ok(!I.calcular(sube, true)['conversa-menos-ayuda']);
});

test('una segunda vuelta no cuenta como uno de los cinco microtests iniciales', () => {
  const evs = ['brujula', 'premisa_oculta_1', 'premisa_oculta_2', 'reconstruccion_function_1', 'repaso_entrada'].map(t => micro(t, { ejemplo: 1 }));
  assert.ok(!I.calcular(evs, true)['perfil-intuicion']);
});

test('«Antes y ahora» compara la primera y la última idea lograda, con sus palabras', () => {
  assert.equal(C.antesYAhora([explica('a', 'logrado')]), null);
  const r = C.antesYAhora([pide('a', 'ejemplo', 3), explica('a', 'logrado', 'primera'), explica('b', 'parcial', 'no cuenta'), explica('c', 'logrado', 'última')]);
  assert.deepEqual([r.antes.texto, r.antes.ayuda, r.ahora.texto, r.ahora.ayuda, r.total], ['primera', 3, 'última', 0, 2]);
});

test('las preguntas y los logros están en los 12 idiomas, y el catálogo coincide con el servidor', () => {
  const textos = [];
  for (const b of Object.values(C.BANCO)) for (const p of b.preguntas) textos.push(p.texto, ...(p.opciones || b.opciones).map(o => o[1]));
  const cliente = fs.readFileSync(path.join(RAIZ, 'assets/js/platform/insignias.js'), 'utf8');
  for (const id of I.IDS_CONVERSACION) assert.ok(cliente.includes(`ins('${id}'`), id);
  for (const l of ["en", "pt", "fr", "de", "it", "ru", "ar", "hi", "ja", "zh", "sw", "zu"]) {
    const d = JSON.parse(fs.readFileSync(path.join(RAIZ, `assets/i18n/${l}/rey-filosofo.json`), 'utf8'));
    for (const t of textos) assert.ok(d[t], l + ': ' + t);
  }
});

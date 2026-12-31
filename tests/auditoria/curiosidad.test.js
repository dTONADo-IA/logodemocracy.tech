// La Historia de los números entra a la hipótesis como signo de curiosidad, nunca de dominio.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { inyectar, inyectarPaquete, cargar, RAIZ } = require('./_dobles');
const leer = p => fs.readFileSync(path.join(RAIZ, p), 'utf8');

const guardadas = [];
inyectarPaquete('mongoose', { connection: { readyState: 1 } });
const cadena = v => ({ select: () => cadena(v), sort: () => cadena(v), limit: () => cadena(v), lean: async () => v });
inyectar('logodemocracy-api/src/models/LearningEvidence', {
  create: async d => { const x = { ...d, _id: 'g' + (guardadas.length + 1), createdAt: new Date().toISOString() }; guardadas.push(x); return x; },
  findOne: q => cadena(guardadas.find(g => (!q.kind || g.kind === q.kind) && (!q['observation.etapa'] || g.observation.etapa === q['observation.etapa']) && (!q['observation.cid'] || g.observation.cid === q['observation.cid'])) || null),
  find: () => cadena(guardadas), updateMany: async () => ({})
});
let prompt = '';
inyectar('modules/vertexClient', { askVertex: async p => { prompt = p; return 'respuesta'; } });
inyectar('logodemocracy-api/src/services/rf/ContextAssembler', { assemble: async () => ({ session: {} }), persist: async () => {} });
const H = cargar('logodemocracy-api/src/services/rf/hypothesisEngine');
const { ETAPAS } = cargar('logodemocracy-api/src/services/rf/curiosityHypothesis');

let n = 0;
const ev = (kind, observation) => ({ id: 'e' + (++n), kind, observation, context: {}, createdAt: new Date(Date.UTC(2026, 11, 1 + n)) });
const etapa = e => ev('curiosidad_historia', { etapa: e });
const curiosidad = evs => H.build(evs).hipotesis.find(h => h.key === 'curiosidad:origen');

test('una o dos etapas abren la señal; tres o más la sostienen, y repetir la misma no suma', () => {
  assert.equal(curiosidad([]), undefined);
  assert.equal(curiosidad([etapa('contar'), etapa('contar'), etapa('contar')]).estado, 'inicial');
  assert.equal(curiosidad(ETAPAS.slice(0, 3).map(etapa)).estado, 'sostenida');
  assert.equal(curiosidad([etapa('otra')]), undefined);
});

test('nunca cuenta como dominio: no tiene zona y no mueve la hipótesis matemática', () => {
  const mat = [ev('matematica_diagnostico', { intentos: [{ cap: 'numeros', ok: true }] }), ev('matematica_ejercicio', { cap: 'potencias', ok: true, intentos: 2, pistas: 0 })];
  const deMat = evs => H.build(evs).hipotesis.filter(h => h.ambito === 'matematica');
  const con = mat.concat(ETAPAS.map(etapa));
  assert.deepEqual(deMat(con), deMat(mat));
  assert.equal(curiosidad(con).zona, undefined);
  assert.notEqual(curiosidad(con).tipo, 'zdp');
  assert.deepEqual(deMat(ETAPAS.map(etapa)), []);
});

test('el tutor la usa solo si está sostenida, y deja de usarla si la persona la cuestiona', () => {
  const usa = evs => H.pedagogyFor(H.build(evs), null).curiosidad_origen;
  const seis = ETAPAS.map(etapa);
  assert.equal(usa([etapa('contar')]), false);
  assert.equal(usa(seis), true);
  assert.equal(usa(seis.concat(ev('cuestionamiento', { hypothesisKey: 'curiosidad:origen' }))), false);
});

test('las etapas del servidor son las de la página', () => {
  const ids = [...leer('assets/js/principia-historia.js').matchAll(/id: '(\w+)', corto:/g)].map(m => m[1]);
  assert.deepEqual(ids, ETAPAS);
  assert.match(leer('logodemocracy-api/src/models/LearningEvidence.js'), /'curiosidad_historia'/);
});

test('el servidor anota cada etapa una vez y rechaza etapas desconocidas', async () => {
  const { recordPrincipia } = cargar('logodemocracy-api/src/controllers/learningController');
  const enviar = async body => { const r = { code: 200, status(c) { this.code = c; return this; }, json(b) { this.body = b; } }; await recordPrincipia({ body: { sessionId: 's1', ...body }, query: {} }, r, e => { throw e; }); return r; };
  assert.equal((await enviar({ tipo: 'historia', etapa: 'nada' })).code, 400);
  for (const e of ['contar', 'significar', 'crisis']) assert.equal((await enviar({ tipo: 'historia', etapa: e, cid: 'c-' + e })).body.ok, true);
  assert.equal((await enviar({ tipo: 'historia', etapa: 'contar', cid: 'otro' })).body.repetida, true);
  assert.equal(guardadas.length, 3);
});

test('en Principia y en la Academia, el tutor recibe la indicación de partir por el origen', async () => {
  const K = cargar('logodemocracy-api/src/services/rf/RFKernel');
  const pedir = (modulo, rf) => K.process({ sessionId: 's1', identitySessionId: 's1', content: '¿Qué es una derivada?', metadata: { rf },
    externalContext: modulo === 'academia' ? { source: 'Academia', asset: { title: 'x', file: 'x.md' }, metadata: {} } : { source: 'plataforma', asset: { title: 'x' }, metadata: { modulo, originModule: 'plataforma' } } });
  await pedir('principia'); assert.match(prompt, /le interesa de dónde vienen las ideas/); assert.match(prompt, /no inventes fechas/);
  await pedir('academia', { mode: 'explicacion', episode_id: 'a' }); assert.match(prompt, /le interesa de dónde vienen las ideas/);
  await pedir('academia', { mode: 'pista', episode_id: 'a' }); assert.doesNotMatch(prompt, /le interesa de dónde vienen las ideas/);
  await pedir('agora'); assert.doesNotMatch(prompt, /le interesa de dónde vienen las ideas/);
});

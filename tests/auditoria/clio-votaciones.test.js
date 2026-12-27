// Clío, votaciones del Senado según la BCN: nace apagada, no atribuye votos dudosos y dice qué puede faltar. Sin red ni base de datos.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..', '..'), leer = p => fs.readFileSync(path.join(raiz, p), 'utf8');
const V = require(path.join(raiz, 'logodemocracy-api/src/services/clio/votaciones.js'));
const O = 'http://datos.bcn.cl/ontologies/bcn-resources#';
const fila = (v, per, w, mas = {}) => ({ v: 'http://datos.bcn.cl/recurso/cl/proyecto-de-ley/1234-07/votacion/' + v, f: '2023-06-19', l: 'Votación  en general', si: '2', no: '1', ab: '0', tv: 'x/tipo-votacion/14', per: 'http://datos.bcn.cl/recurso/persona/' + per, w: O + w, nom: 'Persona ' + per, ...mas });

test('arma cada votación con el voto de cada persona, sin repetir filas', () => {
  const r = V._armar('1234-07', [fila(9, 1, 'aFavor'), fila(9, 1, 'aFavor', { f: '2023-06-20' }), fila(9, 2, 'aFavor'), fila(9, 3, 'enContra'), fila(9, 4, 'pareo'), fila('x', 1, 'aFavor')]);
  assert.equal(r.votaciones.length, 1);
  const v = r.votaciones[0];
  assert.deepEqual([v.id, v.camara, v.fecha, v.tema, v.etapa, v.si, v.no, v.abst, v.pct_favor, v.calza], ['VB9', 'Senado', '2023-06-19', 'Votación en general', 'Discusión general', 2, 1, 0, 67, true]);
  assert.deepEqual(v.nominal.map(n => n.voto), ['Si', 'Si', 'No', 'Pareo']);
});
test('no atribuye un voto sin nombre, sin sentido o contradictorio', () => {
  const v = V._armar('1234-07', [fila(9, 1, 'aFavor', { nom: undefined }), fila(9, 2, 'aFavor'), fila(9, 2, 'enContra'), { ...fila(9, 3, ''), w: 'null' }, fila(9, 4, 'aFavor')]).votaciones[0];
  assert.deepEqual(v.nominal.map(n => n.nombre), ['Persona 4']);
  assert.equal(v.sin_atribuir, 3); assert.equal(v.calza, false);
});
test('informa la cobertura también cuando no hay ninguna votación', () => {
  const r = V._armar('1234-07', []);
  assert.deepEqual([r.votaciones.length, r.cobertura.desde, r.cobertura.hasta], [0, 2004, '2025-09-02']);
  assert.equal(V._armar('1234-07', [fila(9, 1, 'aFavor', { f: '2026-11-02' })]).cobertura.hasta, '2026-11-02');
});
test('consulta una sola vez, con un boletín válido, y avisa si la BCN no responde', async () => {
  const antes = global.fetch; let n = 0;
  try {
    global.fetch = async () => { n++; return { ok: true, status: 200, headers: { get: () => null }, text: async () => '{"results":{"bindings":[]}}' }; };
    await assert.rejects(V.votacionesSenado('1234-07> ?x'), e => e.status === 400); assert.equal(n, 0);
    await V.votacionesSenado('1234-07'); await V.votacionesSenado('1234-07'); assert.equal(n, 1);
    global.fetch = async () => ({ ok: false, status: 404, headers: { get: () => null }, text: async () => '' });
    await assert.rejects(V.votacionesSenado('4321-07'), e => e.status === 502);
  } finally { global.fetch = antes; }
});
test('la pantalla la muestra solo si está activa, con su vacío y traducida', () => {
  const s = leer('assets/js/clio-app.js'); assert.equal(s, leer('public/assets/js/clio-app.js'));
  assert.match(s, /!LDModulos\.activo\('clio-votaciones'\)/);
  const claves = ['Votaciones del Senado', 'Lo que puede faltar.', 'La BCN tiene votaciones del Senado desde {0} hasta el {1}, y no todas.', 'Este proyecto tuvo trámites después de esa fecha.', 'La BCN no tiene votaciones del Senado para este proyecto. Eso no significa que no se haya votado.'];
  const tipos = leer('logodemocracy-api/src/services/clio/votaciones.js').match(/const TIPOS = \{(.*)\}/)[1];
  for (const m of tipos.matchAll(/'([^']+)'/g)) claves.push(m[1]);
  const faltan = [];
  for (const l of ['en', 'pt', 'fr', 'de', 'it', 'ru', 'zh', 'ja', 'ar', 'hi', 'sw', 'zu']) { const d = JSON.parse(leer(`assets/i18n/${l}/clio.json`)); for (const k of claves) if (!d[k]) faltan.push(l + ': ' + k); }
  assert.deepEqual(faltan, []);
});

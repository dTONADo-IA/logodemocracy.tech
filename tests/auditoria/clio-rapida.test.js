// Clío, investigación rápida: nace apagada, su opinión no guarda quién es la persona y solo el equipo lee las respuestas. Sin red ni base de datos.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { inyectar, inyectarPaquete, cargar } = require('./_dobles');
const leer = p => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');

const rutas = {}, router = new Proxy({}, { get: (_, m) => (p, ...h) => { if (typeof p === 'string') rutas[m + ' ' + p] = h; } });
const express = () => ({}); express.Router = () => router; inyectarPaquete('express', express); inyectarPaquete('mongoose', { connection: { readyState: 1 } });
const auth = () => {}, creadas = [];
let guardadas = [];
inyectar('logodemocracy-api/src/models/ClioOpinion.js', { create: async o => { creadas.push(o); }, find: () => ({ sort() { return this; }, limit() { return this; }, lean: async () => guardadas }) });
inyectar('logodemocracy-api/src/models/ClioInvestigacion.js', {});
inyectar('logodemocracy-api/src/models/ClioUsoIA.js', { ClioUsoIA: {}, ClioPedido: {} });
inyectar('logodemocracy-api/src/models/ClioCache.js', {});
inyectar('logodemocracy-api/src/config/mongooseServerless.js', { mongooseServerless: () => {} });
inyectar('logodemocracy-api/src/middlewares/auth.js', { requireAuth: auth });
inyectar('logodemocracy-api/src/middlewares/rateLimit.js', { limitar: () => () => {}, clientIp: () => 'x', num: (v, d) => d });
inyectar('logodemocracy-api/src/services/clio/asistente.js', {});
inyectar('logodemocracy-api/src/services/clio/guia.js', {});
cargar('logodemocracy-api/src/routes/clioRoutes.js');
const llamar = async (h, req) => { const r = { codigo: 200, status(c) { this.codigo = c; return this; }, json(o) { this.cuerpo = o; return this; }, set() {} }; await h(req, r); return r; };

test('la opinión guarda solo tres respuestas y el día', async () => {
  const h = rutas['post /opiniones'].at(-1);
  const r = await llamar(h, { body: { encontro: 'si', confia: 'parte', costo: '  Elegir palabras ', tema: 'el río', userId: 'u' }, user: { _id: 'u' }, headers: { 'x-forwarded-for': '1.1.1.1' } });
  assert.equal(r.codigo, 201);
  assert.deepEqual(Object.keys(creadas[0]).sort(), ['confia', 'costo', 'dia', 'encontro']);
  assert.equal(creadas[0].costo, 'Elegir palabras'); assert.match(creadas[0].dia, /^\d{4}-\d\d-\d\d$/);
});
test('rechaza respuestas fuera de la lista y recorta el comentario', async () => {
  const h = rutas['post /opiniones'].at(-1), antes = creadas.length;
  for (const body of [{}, { encontro: 'si' }, { encontro: { $ne: 1 }, confia: 'si' }]) assert.equal((await llamar(h, { body })).codigo, 400);
  assert.equal(creadas.length, antes);
  await llamar(h, { body: { encontro: 'no', confia: 'no', costo: 'a'.repeat(900) } }); assert.equal(creadas.at(-1).costo.length, 500);
  await llamar(h, { body: { encontro: 'no', confia: 'no', costo: { a: 1 } } }); assert.equal(creadas.at(-1).costo, '');
});
test('solo el equipo de revisión lee las respuestas', async () => {
  const h = rutas['get /opiniones'].flat(); assert.ok(h.includes(auth));
  let paso = false; const r = { status(c) { this.codigo = c; return this; }, json() { return this; } };
  h.at(-2)({ user: { role: 'user', email: 'a@ejemplo.cl' } }, r, () => { paso = true; });
  assert.equal(r.codigo, 403); assert.equal(paso, false);
  guardadas = [{ encontro: 'si', confia: 'no', costo: 'Nada', dia: '2026-12-26' }, { encontro: 'si', confia: 'si', costo: '', dia: '2026-12-26' }];
  const o = (await llamar(h.at(-1), {})).cuerpo;
  assert.deepEqual([o.total, o.encontro, o.confia, o.comentarios.length], [2, { si: 2, parte: 0, no: 0 }, { si: 1, parte: 0, no: 1 }, 1]);
});
test('la pantalla no guarda sola, no usa IA y no llama prueba a una coincidencia', () => {
  const s = leer('assets/js/clio-rapida.js');
  assert.ok(!/corroborad|comprobado|asistente|\/guia'/i.test(s));
  assert.match(s, /if \(!LDModulos\.activo\('clio-rapida'\)\)/);
  assert.equal(s, leer('public/assets/js/clio-rapida.js'));
});
test('piloto automático: propone lo que coincide, nunca marca lobby y el resultado lleva sus fuentes', () => {
  const s = leer('assets/js/clio-rapida.js');
  const reglas = s.slice(s.indexOf('  function calza('), s.indexOf('  function votos()')), plano = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const correr = (f, items) => { const R = { res: { [f]: { items } }, marcas: {} }; new Function('f', 'R', 'palabras', 'plano', 'VISTOS', reglas + 'proponer(f);')(f, R, () => ['listas de espera salud'], plano, 5); return Object.keys(R.marcas); };
  assert.deepEqual(correr('leyes', [{ titulo: 'Listas de espera en salud', falta: ['espera'] }, { titulo: 'Antigua', exacta: true, fecha: '2013-01-01' }, { titulo: 'Nueva', exacta: true, fecha: '2026-01-01' }, { titulo: 'Media', exacta: true, fecha: '2020-01-01' }]).sort(), ['leyes:2', 'leyes:3']);
  assert.deepEqual(correr('prensa', [{ titulo: 'Listas de Espera en salud crecen', fecha: '2026-05-01' }, { titulo: 'Otra cosa', fecha: '2026-05-01' }, { titulo: 'Listas de espera sin fecha' }, { titulo: 'Un superalimento', resumen: 'Listas de espera en salud', fecha: '2026-05-01' }]), ['prensa:0']);
  assert.deepEqual(correr('lobby', [{ titulo: 'listas de espera', fecha: '2026-05-01' }]), []);
  assert.deepEqual(correr('disc', [{ titulo: 'listas de espera', fecha: '2026-05-01' }]), []);
  assert.match(s, /Fuentes:/); assert.match(s, /No ha pasado por revisión/);
});
test('las leyes del piloto nombran la frase tal cual, van de la más nueva a la más antigua y dicen si tienen votaciones', () => {
  const { buscarFrases, _tokens } = require('../../logodemocracy-api/src/services/clio/buscador.js');
  const TEMAS = new Function('return ' + leer('assets/js/clio-rapida.js').match(/var TEMAS = (\[\[[\s\S]*?\]\]);/)[1])();
  for (const [nombre, palabras] of TEMAS) {
    const frases = palabras.split(','), l = buscarFrases(frases);
    assert.ok(frases.length <= 5, nombre); assert.equal(new Set(l.map(x => x.boletin)).size, l.length, nombre);
    for (const x of l) assert.ok(frases.some(f => _tokens(f).every(t => _tokens(x.titulo).includes(t))), nombre + ': ' + x.titulo);
    // Las cuatro primeras son las más nuevas; la quinta puede ser la que tiene votaciones.
    for (let i = 1; i < Math.min(4, l.length); i++) assert.ok(l[i - 1].fecha_ingreso >= l[i].fecha_ingreso, nombre);
    if (l.some(x => x.votado)) assert.ok(l.slice(0, 5).some(x => x.votado), nombre);
  }
  assert.ok(buscarFrases(['crimen organizado']).length > 5);
  assert.deepEqual(buscarFrases(['listas de espera salud']), [], 'la ley de pesca no nombra la salud');
  assert.deepEqual(buscarFrases([]), []); assert.deepEqual(buscarFrases(['de la', '']), []);
});
test('la copia de proyectos votados lleva fecha y no promete más de lo que publica la BCN', () => {
  const v = JSON.parse(leer('logodemocracy-api/src/services/clio/data/votados.json')), { COBERTURA } = require('../../logodemocracy-api/src/services/clio/votaciones.js');
  assert.match(v.generado, /^\d{4}-\d\d-\d\d$/); assert.ok(Object.keys(v.votados).length > 500);
  for (const [b, f] of Object.entries(v.votados)) { assert.match(b, /^\d{1,6}-\d{2}$/); assert.ok(f <= COBERTURA.hasta, b); }
});

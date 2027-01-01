// Clío: país que se investiga, filtro de las publicadas e historia animada. Sin red, IA ni base de datos.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..', '..'), leer = f => fs.readFileSync(path.join(raiz, f), 'utf8');
require('./_dobles');
const P = require('../../assets/js/clio-paises'), guia = require('../../logodemocracy-api/src/services/clio/guia'), { parecidas } = require('../../logodemocracy-api/src/services/clio/parecidas');

test('están los 197 países, sin repetir, todos con nombre y con Chile por defecto', () => {
  assert.equal(P.CODIGOS.length, 197); assert.equal(new Set(P.CODIGOS).size, 197);
  for (const p of P.CODIGOS) assert.notEqual(P.nombre(p), p);
  for (const malo of [undefined, null, '', 'ZZ', 'cl', { $ne: 1 }, ['AR']]) assert.equal(P.de(malo), 'CL');
  assert.equal(P.de('AR'), 'AR');
});
test('fuera de Chile no aparece ninguna fuente chilena, ni en la guía ni en lo que se pide a la IA', () => {
  const comunes = guia.DE_PAIS.map(f => f.id), chilenas = guia.FUENTES.map(f => f.id).filter(id => !comunes.includes(id)), Pq = require('../../assets/js/clio-paquetes');
  for (const p of P.CODIGOS.filter(x => x !== 'CL')) {
    const ids = guia.fuentesPara(p).map(f => f.id);
    assert.ok(ids.length >= 3 && ids.every(id => !chilenas.includes(id)), p);
    assert.ok(guia.fuentesPara(p).every(f => (f.auto ? !!Pq.de(p) : /^https?:/.test(f.url))), p);
    assert.ok(guia.preguntasBase(p).every(q => q.fuentes.length && q.fuentes.every(id => ids.includes(id))), p);
  }
  const g = guia.validarGuia({ inquietud: 'el agua', preguntas: [{ texto: '¿Qué ocurre?', fuentes: ['prensa', 'lobby', 'w_datos'] }, { texto: '¿Desde cuándo?', fuentes: ['leyes'] }] }, 'AR');
  assert.deepEqual(g.preguntas.map(q => q.fuentes), [['prensa', 'w_datos'], ['oficiales', 'prensa']]);
  const s = guia._sistema('AR'); assert.match(s, /Argentina/); assert.doesNotMatch(s, /InfoLobby|prensa chilena|LeyChile/);
});
test('en Chile todo sigue igual', () => {
  assert.deepEqual(guia.fuentesPara('CL'), guia.FUENTES); assert.deepEqual(guia.fuentesPara(), guia.FUENTES);
  assert.match(guia._sistema(), /una persona en Chile/); assert.match(guia._sistema(), /prensa chilena/);
  assert.deepEqual(guia.validarGuia({ inquietud: 'el agua', preguntas: [{ texto: '¿Qué ocurre?', fuentes: ['w_datos', 'prensa'] }] }).preguntas[0].fuentes, ['prensa']);
});
test('el caso chileno del agua no se ofrece como parecido a otro país', () => {
  const inv = { guia: { inquietud: 'código de aguas', terminos: ['código de aguas'] } };
  assert.ok(parecidas(inv, []).length); assert.equal(parecidas({ ...inv, pais: 'AR' }, []).length, 0);
});
test('la historia dura entre 10 y 20 segundos con cualquier contenido, y dice siempre si se revisó', () => {
  const w = { LDModulos: { activo: () => true }, LDCruces: { corta: (s, n) => (s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s) } };
  new Function('window', 'LDModulos', 'LDCruces', leer('assets/js/clio-historia.js'))(w, w.LDModulos, w.LDCruces);
  const largo = 'palabra '.repeat(80);
  for (const n of [0, 1, 2, 4, 9]) for (const t of ['Un hecho corto', largo]) for (const cruce of ['', largo]) for (const falta of ['', largo]) {
    const h = w.LDHistoria.escenas({ titulo: t, sub: 'Cuánto tarda', puntos: Array.from({ length: n }, () => ({ t, f: 'Cámara' })), cruce, falta, pie: 'No ha pasado por revisión' });
    assert.ok(h.total >= 9.999 && h.total <= 20.001, `${n} ${h.total}`);
    assert.equal(h.lista.at(-1).pie, 'No ha pasado por revisión'); if (n) assert.ok(h.lista.some(e => e.tipo === 'hecho' || e.tipo === 'cruce'));
    for (const e of h.lista.filter(x => x.tipo === 'hecho')) assert.match(e.sobre, /^Fuente: /);
  }
  assert.doesNotMatch(leer('assets/js/clio-historia.js'), /fetch\(|XMLHttp|sendBeacon|FormData/);
});
test('los textos están en los 12 idiomas', () => {
  const his = leer('assets/js/clio-historia.js'), t = guia.FUENTES_MUNDO.flatMap(f => [f.nombre, f.para]).concat([...his.matchAll(/di\((?:mp4 \? )?'([^']+)'/g)].map(m => m[1]), ['País que quieres investigar', 'Todos los países', 'Filtrar por país', 'Historia animada', 'Crear el video']);
  assert.ok(t.length > 20);
  for (const l of ['en', 'pt', 'fr', 'de', 'it', 'ru', 'zh', 'ja', 'ar', 'hi', 'sw', 'zu']) { const d = JSON.parse(leer(`assets/i18n/${l}/clio.json`)); for (const x of t) assert.ok(d[x], l + ': ' + x); }
});
test('un botón oculto no se ve aunque tenga estilo de botón', () => { assert.match(leer('assets/css/clio-app.css'), /\.clio-btn\[hidden\] \{ display: none; \}/); });

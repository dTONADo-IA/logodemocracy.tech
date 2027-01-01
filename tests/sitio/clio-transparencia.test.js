// La comparación entre países: cada respuesta con fuente, la misma vara para todos y ninguna nota.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '../..'), T = require(R + '/tools/clio/transparencia'), leer = f => fs.readFileSync(path.join(R, f), 'utf8'), { D } = T;
test('la página es la que sale de las respuestas guardadas', () => { assert.equal(leer('pages/clio-transparencia.html'), T.pagina()); for (const f of ['pages/clio-transparencia.html', 'assets/css/clio-transparencia.css']) assert.equal(leer(f), leer('public/' + f), f); });
test('ocho preguntas, y cada respuesta con su estado y su fuente', () => {
  assert.equal(D.preguntas.length, 8); for (const p of D.preguntas) { assert.deepEqual(Object.keys(p.r).filter(c => !D.paises.some(x => x[0] === c)), [], p.id); assert.ok(['cl', 'ar', 'es', 'br'].every(c => p.r[c]), p.id); for (const [e, si, , f] of Object.values(p.r)) { assert.ok(D.estados[e], e); assert.ok(si.length > 5); assert.ok(f.length); f.forEach(x => assert.match(x[1], /^https:\/\//)); } }
});
test('lo que no se comprobó lo dice, y nunca afirma que un país oculta algo', () => {
  const t = JSON.stringify(D).replace(/https:[^"]+/g, ''); assert.doesNotMatch(t, /ocult|esconde|corrupt[oa]|\bpeor|\bmejor|ranking/i); D.preguntas.forEach(p => Object.values(p.r).filter(x => x[0] === 'nose').forEach(x => assert.match(x[2], /no la vimos|no pudimos|no comprobamos/i)));
  const h = leer('pages/clio-transparencia.html'); assert.match(h, /No hay nota ni ranking/); assert.match(h, /contacto@logodemocracy\.tech/); assert.doesNotMatch(h, /gmail/);
});
test('se recorre hacia el lado: una pantalla a la vez, con atrás y siguiente que existen', () => {
  const h = leer('pages/clio-transparencia.html'), ids = [...h.matchAll(/<section class="ct-l[^"]*" id="([a-z-]+)" data-l/g)].map(m => m[1]); assert.equal(ids.length, D.preguntas.length + 3 + D.paises.length + D.lugares.flatMap(l => l[2]).filter(r => r[2].length > 1).length);
  for (const [, a] of h.matchAll(/href="#([a-z-]+)(?:\/[a-z]+)?"/g)) assert.ok(ids.includes(a), a); assert.equal((h.match(/class="cp-c"/g) || []).length, D.paises.length + D.lugares.flatMap(l => l[2]).filter(r => r[2].length > 1).length); assert.match(h, /clio-pasos\.js[\s\S]+clio-lado\.js/); assert.equal(leer('assets/js/clio-lado.js'), leer('public/assets/js/clio-lado.js'));
});
test('la portada de Clío invita a entrar, al final', () => { const a = leer('assets/js/clio-app.js'), i = a.indexOf('/pages/clio-transparencia.html'); assert.ok(i > a.indexOf('Cada investigación pasa por revisión')); assert.match(leer('public/sitemap.xml'), /clio-transparencia/); });

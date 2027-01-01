// Los números de Clío en la portada salen del sistema. Si cambia una fuente, esta prueba avisa que hay que corregir la portada.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '../..'), S = R + '/logodemocracy-api/src/services/clio/', html = fs.readFileSync(R + '/index.html', 'utf8');
test('la portada dice los números verdaderos de Clío', () => {
  const A = require(R + '/assets/js/clio-alcance'), dice = [...html.matchAll(/<li><b data-no-i18n>([\d.]+)<\/b>/g)].map(m => Number(m[1].replace(/\./g, '')));
  assert.deepEqual(dice, [
    require(R + '/tools/clio/fuentes').UNICAS,
    A.IDS.length,
    A.IDS.filter(p => A.de(p).claves.some(k => /^(pagos|contratos|federales|publicos)$/.test(k))).length,
    require(S + 'data/indice-proyectos.json').proyectos.length,
    require(S + 'data/sanciones.json').sanciones.length
  ]);
});
// Lo pidió Rodrigo el 31 de diciembre de 2026: Logos y Clío quedaban juntos, los dos en blanco, y no se veía dónde terminaba uno.
test('cada herramienta tiene un color propio, y ninguna sección repite el de su vecina', () => {
  const css = fs.readFileSync(R + '/assets/css/inicio.css', 'utf8'), de = {}; for (const m of css.matchAll(/^([^{}\n]*#[^{}\n]*) \{ --np: var\(([^)]+)\); \}/gm)) for (const s of m[1].split(',')) de[s.trim()] = m[2];
  const orden = [...html.matchAll(/<section class="ix-sec[^"]*" id="([\w-]+)" data-modulo="(?!academia" *>)/g)].map(m => m[1]).filter(x => x !== 'cinco-minutos'), c = orden.map(x => de['#' + x]); assert.ok(orden.length > 7); assert.ok(c.every(Boolean), orden.join()); assert.equal(new Set(c).size, c.length, c.join());
  assert.doesNotMatch(html, /Perfil de aprendizaje/); assert.match(css, /#logos, #rey-filosofo\) \.ix-m,/);
});

'use strict';
// Paso a paso, hacia el lado (v29): etapas, láminas con dirección propia, la conclusión como paso y las piezas que calzan.
const test = require('node:test'), assert = require('node:assert'), path = require('path'), fs = require('fs'), vm = require('vm');
const R = path.join(__dirname, '../..'), lee = f => fs.readFileSync(R + '/' + f, 'utf8'), F = lee('assets/js/clio-fichas.js');
const g = { window: {}, document: {}, WeakSet }; vm.runInNewContext(lee('assets/js/clio-pasos.js'), g); const P = g.window.ClioPasos;
test('siempre se sabe en qué parte va: cinco etapas y una sola marcada', () => { for (let n = 1; n < 6; n++) { const h = P.etapas(n); assert.equal((h.match(/<li/g) || []).length, 5); assert.equal((h.match(/aria-current="step"/g) || []).length, 1); } });
test('dos piezas vecinas calzan: la lengüeta de una es el hueco de la otra', () => {
  // La misma curva, recorrida al revés: los mismos dos puntos, y el arco con el giro contrario.
  const a = P._camino(100, 80, { r: [{ s: 40, sale: true }] }, 10), b = P._camino(100, 80, { l: [{ s: 40, sale: false }] }, 10), arco = /L([\d.]+) ([\d.]+)A10 10 0 1 ([01]) ([\d.]+) ([\d.]+)/, x = a.match(arco), y = b.match(arco);
  assert.equal(+x[1], 100); assert.equal(+y[1], 0); assert.equal(x[2], y[5]); assert.equal(x[5], y[2]); assert.notEqual(x[3], y[3]);
  assert.equal((P._camino(100, 80, {}, 10).match(/A/g) || []).length, 0);
});
test('con una sola pieza no hay flechas, y con varias dice cuántas quedan', () => { assert.ok(!/cp-f/.test(P.carril('a', ['<li>1</li>'], 'Pieza'))); assert.match(P.carril('a', ['<li>1</li>', '<li>2</li>'], 'Pieza'), /<b data-no-i18n>1<\/b> <span>de<\/span> <span data-no-i18n>2/); assert.equal(P.carril('a', [], 'Pieza'), ''); });
test('la conclusión es un paso propio y es la pieza que falta en el puzzle', () => { assert.match(F, /Ahora te toca a ti: escribe tu conclusión/); assert.match(F, /Esta pieza la pones tú/); assert.match(F, /Falta tu conclusión\. Escribe qué ves/); assert.match(F, /lam === 4 && !listo \? location\.replace\(ruta\('armar3'\)\)/); });
test('cada lámina tiene su dirección, y para llegar a compartir hay que haber revisado', () => { assert.match(F, /CON_LAMINAS = \/\^\(armar\|balance\|revisar\|compartir\)/); assert.match(F, /if \(!lista_\(\)\) return location\.replace\(ruta\('revisar'\)\)/); });
test('cuenta como revisado lo que se vio, no todo lo que se cargó', () => { assert.match(F, /'cp-ver'/); assert.doesNotMatch(F, /l\.forEach\(function \(i\) \{ R\.miradas\[i\] = 1; \}\)/); });
test('la página carga el paso a paso antes que las fichas, y la copia publicada coincide', () => { assert.match(lee('pages/clio.html'), /clio-pasos\.js[^]*clio-fichas\.js/); for (const a of ['js/clio-pasos.js', 'js/clio-opinion.js', 'js/clio-luces.js', 'css/clio-app.css']) assert.equal(lee('public/assets/' + a), lee('assets/' + a)); });

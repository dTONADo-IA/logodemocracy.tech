// Historia de los números (Principia): contenido completo, conectada al módulo y publicada igual que su fuente.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const leer = p => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');
const js = leer('assets/js/principia-historia.js');

function cargar() {
  const w = { Principia: { _kit: { S: {}, tx: s => s, T: s => s, esc: s => s } } };
  new Function('window', 'document', js)(w, {});
  return w.PrincipiaHistoria;
}
test('seis etapas y diez números, cada uno con su contenido', () => {
  const h = cargar();
  assert.equal(h.total, 6);
  h._etapas.forEach(e => ['id', 'corto', 'epoca', 'titulo', 'nota', 'idea'].forEach(k => assert.ok(e[k], e.id + ': ' + k)));
  assert.equal(h._numeros.length, 10);
  h._numeros.forEach((n, i) => assert.equal(n.f.reduce((a, b) => a + b), i + 1, 'el dibujo del ' + (i + 1) + ' tiene esa cantidad de puntos'));
  assert.equal(h.completas(), 0);
});
test('está conectada a la barra lateral, a la página y a las insignias', () => {
  assert.match(leer('assets/js/principia.js'), /data-historia/);
  assert.match(leer('pages/principia.html'), /principia-historia\.js/);
  assert.match(leer('assets/js/platform/insignias.js'), /principia-historia-numeros/);
});
test('la copia publicada es idéntica', () => {
  ['assets/js/principia-historia.js', 'assets/js/principia.js', 'assets/css/principia.css', 'pages/principia.html'].forEach(p => assert.equal(leer('public/' + p), leer(p), p));
});
test('cada afirmación importante dice qué tan firme es y de qué fuente sale', () => {
  const h = cargar(), usadas = new Set();
  const revisar = (nivel, refs, donde) => { assert.ok(h._nivel[nivel], donde + ': nivel'); assert.ok(refs.length, donde + ': sin fuente'); refs.forEach(k => { assert.ok(h._ref[k], donde + ': ' + k); usadas.add(k); }); };
  h._etapas.forEach(e => { assert.ok(e.sab.length >= 2, e.id); e.sab.forEach(x => revisar(x[0], x.slice(2), e.id)); });
  h._numeros.forEach((n, i) => revisar(n.o[0], n.o.slice(2), 'número ' + (i + 1)));
  assert.deepEqual(Object.keys(h._ref).filter(k => !usadas.has(k)), [], 'no hay fuentes de adorno');
  assert.ok(!Object.values(h._ref).some(r => /wikipedia/i.test(r.join(' '))), 'Wikipedia no es la fuente');
});

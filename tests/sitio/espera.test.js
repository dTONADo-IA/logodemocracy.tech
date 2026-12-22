// Espera y errores comunes: mensajes comprensibles, traducidos y sin esperas antiguas.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const raiz = path.join(__dirname, '..', '..');
const leer = p => fs.readFileSync(path.join(raiz, p), 'utf8');

function cargar(onLine = true) {
  const datos = {};
  const ctx = { window: {}, navigator: { onLine }, setInterval: () => 1, clearInterval() {}, console,
    document: { addEventListener() {}, querySelectorAll: () => [] },
    localStorage: { getItem: k => datos[k] || null, setItem: (k, v) => { datos[k] = v; } } };
  vm.runInNewContext(leer('assets/js/platform/ui/Espera.js'), ctx);
  return { E: ctx.window.LDEspera, TypeError: vm.runInNewContext('TypeError', ctx) };
}

test('los errores técnicos se explican y los del servidor se respetan', () => {
  const { E, TypeError: TE } = cargar();
  assert.match(E._explicar(new TE('Failed to fetch')), /No se pudo conectar/);
  assert.match(E._explicar({ message: 'Error 504' }), /tardó demasiado/);
  assert.match(E._explicar({ message: 'El servidor respondió 500' }), /no respondió/);
  assert.match(E._explicar({ message: 'Error 429' }), /límite de uso/);
  assert.equal(E._explicar({ message: 'Ese boletín no existe.' }), 'Ese boletín no existe.');
  assert.match(cargar(false).E._explicar({ message: 'Error 500' }), /No hay conexión/);
});
test('el tiempo habitual sale de esperas reales y no aparece sin datos', () => {
  const { E } = cargar();
  assert.equal(E._habitual('sophia'), null);
  [31, 33, 90].forEach(s => E._anotar('sophia', s));
  assert.equal(E._habitual('sophia'), 35);
  assert.equal(E._reloj(75), '1:15');
});
test('el texto se escapa', () => {
  const h = cargar().E.html('buscar', '<img src=x>');
  assert.ok(!h.includes('<img') && h.includes('&lt;img'));
});
test('las páginas que usan LDEspera cargan el script y el estilo', () => {
  for (const f of fs.readdirSync(path.join(raiz, 'pages')).filter(x => x.endsWith('.html'))) {
    const h = leer('pages/' + f);
    const usa = [...h.matchAll(/src="(\/assets\/js\/[^"?]+)/g)].some(m => { const p = path.join(raiz, m[1]); return !m[1].endsWith('Espera.js') && fs.existsSync(p) && /LDEspera\./.test(fs.readFileSync(p, 'utf8')); });
    if (usa) assert.ok(h.includes('platform/ui/Espera.js') && h.includes('css/espera.css'), f);
  }
});
test('las copias publicadas son idénticas', () => {
  for (const f of ['assets/js/platform/ui/Espera.js', 'assets/css/espera.css', 'assets/js/sophia.js', 'assets/js/logos.js', 'assets/js/clio-app.js', 'assets/js/archive.js', 'pages/sophia.html', 'pages/logos.html', 'pages/clio.html'])
    assert.equal(leer(f), leer('public/' + f), f);
});

// Comprueba lo que Google necesita: direcciones oficiales, mapa del sitio y nada que bloquee.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '../..');
const lee = f => fs.readFileSync(path.join(root, f), 'utf8');
const SITIO = 'https://www.logodemocracy.tech/';
const archivo = p => 'public/' + (p || 'index.html');

test('robots.txt permite el sitio y anuncia el mapa', () => {
  const r = lee('public/robots.txt');
  assert.doesNotMatch(r, /^Disallow: \/\s*$/m);
  assert.ok(r.includes('Sitemap: ' + SITIO + 'sitemap.xml'));
});
test('cada página del mapa existe, declara su dirección oficial, tiene descripción y no está oculta', () => {
  const urls = [...lee('public/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.ok(urls.includes(SITIO));
  for (const u of urls) {
    const h = lee(archivo(u.slice(SITIO.length)));
    assert.ok(h.includes('<link rel="canonical" href="' + u + '">'), u);
    assert.strictEqual((h.match(/rel="canonical"/g) || []).length, 1, u);
    assert.match(h, /name="description"/, u);
    assert.doesNotMatch(h, /content="noindex/, u);
  }
});
test('los datos para buscadores de la portada son JSON válido', () => {
  JSON.parse(lee(archivo('')).match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
});

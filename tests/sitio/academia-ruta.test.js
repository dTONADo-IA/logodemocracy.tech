// La ruta sobre el título debe cambiar con cada documento, también en otros idiomas.
// Si el enlace y el título quedan en un solo bloque, el traductor lo reemplaza entero
// y academia-v2.js sigue escribiendo en un elemento que ya no está en la página.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const RAIZ = path.join(__dirname, '..', '..');

for (const base of ['pages', 'public/pages']) {
  test(`${base}: el traductor no puede reemplazar el título de la ruta`, () => {
    const html = fs.readFileSync(path.join(RAIZ, base, 'archive-template.html'), 'utf8');
    const ruta = html.match(/<div class="ac-crumb"[^>]*>(.*?)<\/div>/s);
    assert.ok(ruta, 'falta la ruta sobre el título');
    assert.match(ruta[1], /<\/a><span data-no-i18n>[^<]*<\/span><span id="acCrumbDoc">/);
  });
}

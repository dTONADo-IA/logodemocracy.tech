// El pie es uno solo para toda la plataforma: cada página carga Pie.js y ninguna trae el suyo.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '../..'), leer = f => fs.readFileSync(path.join(R, f), 'utf8');
// Pantallas completas, sin pie: la animación de entrada y el lector de libros, que tiene su propia barra de páginas.
const SIN = ['academy-intro.html', 'lector-libros.html'];
test('todas las páginas llevan el mismo pie', () => {
  for (const f of ['index.html', ...fs.readdirSync(path.join(R, 'pages')).filter(x => x.endsWith('.html') && !SIN.includes(x)).map(x => 'pages/' + x)]) {
    const h = leer(f); assert.equal((h.match(/<footer\b/g) || []).length, 1, f); assert.ok(h.includes('<footer id="ldPie" class="ld-pie"></footer>'), f); assert.match(h, /platform\/ui\/Pie\.js\?v=\d+/, f); assert.equal(h, leer('public/' + f), f);
  }
});
test('dice quién lo desarrolló, en cada idioma', () => {
  const js = leer('assets/js/platform/ui/Pie.js'); assert.match(js, /Desarrollado por<\/span> <a href="https:\/\/detonado\.cl"/);
  for (const l of fs.readdirSync(path.join(R, 'assets/i18n')).filter(x => !x.includes('.'))) { const d = JSON.parse(leer(`assets/i18n/${l}/common.json`)); for (const k of ['Desarrollado por', 'Ecosistema', 'Contacto', 'Una plataforma en construcción abierta.', 'Democracia aumentada · Pensamiento colectivo asistido']) assert.ok(d[k], l + ': ' + k); }
});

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
test('el pie lleva el logo sobre su mismo azul, y enlaza a quiénes somos y a los datos', () => {
  const js = leer('assets/js/platform/ui/Pie.js'), css = leer('assets/css/pie.css'), i = leer('index.html'); assert.match(js, /colectivo asistido<\/p><img class="ld-pie-img" src="\/assets\/marca\/logo-pie\.webp"/); assert.match(css, /--ld-bg: #19203b/); for (const f of ['assets/marca/logo-pie.webp', 'assets/css/pie.css', 'assets/js/platform/ui/Pie.js']) assert.ok(fs.readFileSync(path.join(R, f)).equals(fs.readFileSync(path.join(R, 'public', f))), f);
  for (const id of ['beta', 'tus-datos', 'quienes-somos']) assert.ok(i.includes('id="' + id + '"'), id); assert.match(i, /No vendemos tus datos ni ponemos publicidad/); assert.doesNotMatch(i, /gmail/);
});

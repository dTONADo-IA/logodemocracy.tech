// El resultado de la comparación de Logos existe en los 12 idiomas, y lo que escribe la IA no se traduce.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const leer = p => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');
const IDIOMAS = ['en', 'pt', 'fr', 'de', 'it', 'ru', 'zh', 'ja', 'ar', 'hi', 'sw', 'zu'];
const claves = JSON.parse(leer('tools/i18n/fuentes/logos-recorrido.json')), codigo = leer('assets/js/logos-recorrido.js');
test('cada texto del resultado está traducido y conserva sus variables y negritas', () => {
  const marcas = t => [(t.match(/\{\d+\}/g) || []).sort().join(), (t.match(/<\/?b>/g) || []).length].join('|'), malas = [];
  for (const l of IDIOMAS) { const d = JSON.parse(leer(`assets/i18n/${l}/logos.json`)); for (const k of claves) if (!d[k] || marcas(k) !== marcas(d[k])) malas.push(l + ': ' + k); }
  assert.deepEqual(malas, []);
});
test('los títulos y preguntas del código están en la lista de textos por traducir', () => {
  const todas = new Set([...claves, ...Object.keys(JSON.parse(leer('assets/i18n/en/logos.json'))), ...Object.keys(JSON.parse(leer('assets/i18n/en/common.json')))]), faltan = [];
  for (const m of codigo.matchAll(/<(h2|h3|summary|small|dt|label|button)\b[^>]*>([^<'{}]{4,})<\/\1>/g)) if (/[a-záéíóúñ]/i.test(m[2]) && !todas.has(m[2].trim())) faltan.push(m[2]);
  for (const m of codigo.matchAll(/(?:que|preg|nombre): '([^']+)'/g)) if (!todas.has(m[1])) faltan.push(m[1]);
  assert.deepEqual(faltan, []);
});
test('el contenido de la IA queda fuera del traductor', () => {
  assert.match(codigo, /function ia\(v\) \{ return '<span data-no-i18n>'/);
  assert.doesNotMatch(codigo, /esc\((?:c\.text|d\.text|s\.text|rel|m\.a|m\.b)\b/);
});

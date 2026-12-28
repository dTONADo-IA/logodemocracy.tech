// El recorrido de Logos existe en los 12 idiomas, lo que escribe la IA no se traduce y siempre son 4 etapas.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const leer = p => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');
const IDIOMAS = ['en', 'pt', 'fr', 'de', 'it', 'ru', 'zh', 'ja', 'ar', 'hi', 'sw', 'zu'];
const claves = JSON.parse(leer('tools/i18n/fuentes/logos-recorrido.json')), codigo = leer('assets/js/logos-recorrido.js');
const todas = new Set(claves.concat(Object.keys(JSON.parse(leer('assets/i18n/en/logos.json'))), Object.keys(JSON.parse(leer('assets/i18n/en/common.json')))));
test('cada texto está traducido y conserva sus variables', () => {
  const marcas = t => (t.match(/\{\d+\}|<\/?b>/g) || []).sort().join(), malas = [];
  for (const l of IDIOMAS) { const d = JSON.parse(leer(`assets/i18n/${l}/logos.json`)); for (const k of claves) if (!d[k] || marcas(k) !== marcas(d[k])) malas.push(l + ': ' + k); }
  assert.deepEqual(malas, []);
});
test('los textos del código, del menú y de los errores del servidor están en la lista', () => {
  const faltan = [], ver = t => { t = t.trim(); if (/[a-záéíóúñ]{3}/i.test(t) && !todas.has(t)) faltan.push(t); };
  for (const m of codigo.matchAll(/<(h2|h3|h4|p|summary|small|dt|label|button|span)\b[^>]*>([^<'{}]{4,})<\/\1>/g)) ver(m[2]);
  for (const m of codigo.matchAll(/(?:que|preg|nombre|titulo): '([^']+[^' ])'/g)) ver(m[1]);
  for (const m of codigo.matchAll(/mas\('([^']+)'/g)) ver(m[1]);
  for (const m of codigo.match(/ETAPAS = \[(.*?)\]/)[1].matchAll(/'([^']+)'/g)) ver(m[1]);
  for (const m of leer('pages/logos.html').matchAll(/data-view="fase\d">([^<]+)</g)) ver(m[1]);
  for (const m of leer('modules/logosRutas.js').matchAll(/'([A-ZÁÉÍÓÚ][^']{25,}\.)'/g)) if (!/Falta decir qué/.test(m[1])) ver(m[1]);
  assert.deepEqual(faltan, []);
});
test('lo que escriben la IA y la persona queda fuera del traductor', () => {
  assert.match(codigo, /function ia\(v\) \{ return '<span data-no-i18n>'/);
  assert.doesNotMatch(codigo, /[^a]\(?esc\((?:x|c|g|d|m)\.(?:texto|a|b|rec|sintesis_relacional)\b/);
});
test('son cuatro etapas con el mismo nombre en el menú, la explicación y el recorrido', () => {
  const etapas = [...codigo.match(/ETAPAS = \[(.*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.equal(etapas.length, 4);
  assert.deepEqual([...leer('pages/logos.html').matchAll(/data-view="fase\d">([^<]+)</g)].map(m => m[1]), etapas);
  assert.deepEqual([...leer('assets/js/logos.js').matchAll(/id: 'fase\d', nombre: '([^']+)'/g)].map(m => m[1]), etapas);
  assert.doesNotMatch(codigo + leer('assets/js/logos.js'), /provisional=1|\/api\/logos\/compare|[Cc]onfirmá|[Hh]acé |Contanos/);
  assert.match(leer('assets/js/platform/insignias.js'), /\/api\\\/logos\\\/analizar/);
});

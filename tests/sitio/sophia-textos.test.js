// El resultado de Sophia existe en los 12 idiomas, y lo que escriben la persona y la IA no se traduce.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..', '..'), leer = p => fs.readFileSync(path.join(RAIZ, p), 'utf8');
const IDIOMAS = ['en', 'pt', 'fr', 'de', 'it', 'ru', 'zh', 'ja', 'ar', 'hi', 'sw', 'zu'];
const claves = JSON.parse(leer('tools/i18n/fuentes/sophia-recorrido.json')), codigo = leer('assets/js/sophia-recorrido.js');
test('cada texto del resultado está traducido y conserva sus variables y negritas', () => {
  const marcas = t => [(t.match(/\{\d+\}/g) || []).sort().join(), (t.match(/<\/?b>/g) || []).length].join('|'), malas = [];
  for (const l of IDIOMAS) { const d = { ...JSON.parse(leer(`assets/i18n/${l}/common.json`)), ...JSON.parse(leer(`assets/i18n/${l}/sophia.json`)) };
    for (const k of claves) if (!d[k] || marcas(k) !== marcas(d[k])) malas.push(l + ': ' + k); }
  assert.deepEqual(malas, []);
});
test('los textos del código, del motor y del glosario están en la lista', () => {
  const todas = new Set(claves), faltan = [], ver = t => { if (!todas.has(t.trim())) faltan.push(t); };
  for (const m of codigo.matchAll(/<(h2|h3|summary|small|dt|label|button)\b[^>]*>([^<'{}]{4,})<\/\1>/g)) ver(m[2]);
  for (const n of ['PREGUNTA', 'CATEGORIA_IA', 'MOTIVO_DESCARTE', 'NATURALEZA']) { const i = codigo.indexOf('var ' + n + ' = {'); for (const m of codigo.slice(i, codigo.indexOf('};', i)).matchAll(/: '([^']+)'/g)) ver(m[1]); }
  const motor = leer('assets/js/sophiaEngineV4.js');
  for (const m of motor.matchAll(/definicion_(?:base|contextual): '((?:[^'\\]|\\.)+)'/g)) ver(m[1].replace(/\\'/g, "'"));
  for (const m of motor.matchAll(/(?:descripcion:|\?|:) '((?:Se |Hay )[^']+\.)'/g)) ver(m[1]);
  const hechos = leer('modules/evidencePipeline.js'), f = hechos.slice(hechos.indexOf('const FIJAS = {'), hechos.indexOf('};', hechos.indexOf('const FIJAS = {')));
  for (const m of f.matchAll(/: "([^"]+)"/g)) ver(m[1]);
  assert.deepEqual(faltan, []);
});
test('lo que escriben la persona y la IA queda fuera del traductor', () => {
  assert.match(codigo, /function ia\(v\) \{ return '<span data-no-i18n>'/);
  assert.match(codigo, /class="sr-text" data-no-i18n/); assert.match(codigo, /class="sr-quote" data-no-i18n/);
  assert.doesNotMatch(codigo, /'<p>' \+ esc\((?:claimText|l\.overall_comment|it)\b/);
});

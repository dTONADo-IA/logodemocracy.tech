// Biblioteca digital: idioma del tutor, búsqueda en otros idiomas e índice sin repetir. Sin red ni IA.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..', '..');
const leer = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const I = require('../../modules/idiomaIA');

test('reconoce en qué idioma escribe la persona', () => {
  const casos = [
    ['En esta parte, ¿por qué dice Kant que 7 + 5 = 12 no es un juicio analítico?', 'es'],
    ['que quiere decir esto', 'es'], ['explicame el segundo parrafo por favor', 'es'],
    ['¿Qué significa "the predicate B lies completely out of the conception A"?', 'es'],
    ['What does Kant mean by a priori?', 'en'], ['Why is this important for the argument?', 'en'],
    ['Pourquoi dit-il que le jugement est synthétique ?', 'fr'], ['O que isto quer dizer?', 'pt'],
    ['Was bedeutet das und warum ist es wichtig?', 'de'], ['Che cosa significa questo?', 'it'],
    ['これはどういう意味ですか', 'ja'], ['这是什么意思', 'zh'], ['ماذا يعني هذا', 'ar'], ['Что это значит?', 'ru'],
    ['What is this? Respóndeme en español', 'es'], ['¿Qué es esto? Explícamelo en inglés', 'en'],
    ['ok', null], ['Segner', null], ['', null]
  ];
  for (const [t, l] of casos) assert.strictEqual(I.detectar(t), l, t);
});

test('con la página en inglés, una pregunta en español no lleva la instrucción de responder en inglés', () => {
  I.middleware({ headers: { 'x-ld-lang': 'en' } }, {}, () => {
    assert.strictEqual(I.idioma(), 'en');
    I.enIdiomaDe('¿Qué quiere decir esto?', () => assert.strictEqual(I.paraEtapa('reyfilosofo_chat', 'P'), 'P'));
    I.enIdiomaDe('ok', () => assert.match(I.paraEtapa('reyfilosofo_chat', 'P'), /English/));
    assert.strictEqual(I.idioma(), 'en', 'no cambia el idioma del resto de la solicitud');
  });
  I.middleware({ headers: {} }, {}, () => I.enIdiomaDe('What does this mean and why?', () => assert.match(I.paraEtapa('reyfilosofo_chat', 'P'), /English/)));
});

test('catálogo e índice de los libros', () => { require('../../logodemocracy-api/src/services/lectura/gutenberg.test.js'); });
test('clásicos en español de Wikisource', () => { require('../../logodemocracy-api/src/services/lectura/wikisource.test.js'); });

test('se llama Biblioteca digital y agradece a las bibliotecas, en los 12 idiomas', () => {
  const js = leer('public/assets/js/rey-filosofo-lecturas.js');
  assert.match(js, /BIBLIOTECAS = \[/);
  const claves = ['Biblioteca digital', 'Gracias a las bibliotecas que hacen esto posible', 'Al abrir un libro, el índice dice de qué biblioteca viene.',
    'No lo encontramos en ese idioma, pero sí en otro:', 'Puedes leerlo en ese idioma y preguntarle al Rey Filósofo en el tuyo.', 'Filosofía en español', 'Literatura en español', 'En inglés, por ahora', 'Partes 1, 4, 5 y 6, de seis', 'Libros I a IV, de diez'];
  for (const l of ['en', 'fr', 'pt', 'de', 'it', 'ru', 'zh', 'ja', 'hi', 'ar', 'sw', 'zu']) {
    const d = JSON.parse(leer(`public/assets/i18n/${l}/academia.json`));
    for (const c of claves) assert.ok(d[c], l + ': ' + c);
    for (const m of js.matchAll(/'(<a href="https:\/\/[^']+ voluntarias\.)'/g)) assert.ok(d[m[1]], l + ': agradecimiento');
  }
  for (const c of claves) assert.ok(js.includes(c) || leer('public/assets/js/academia-espacios.js').includes(c) || leer('logodemocracy-api/src/services/lectura/wikisource.js').includes(c), c);
  assert.doesNotMatch(leer('public/index.html'), /<h3>Libros completos/);
});

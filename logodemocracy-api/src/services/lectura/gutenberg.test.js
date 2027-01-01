// Pruebas del procesador de textos de Gutenberg (sin red). Ejecutar: node gutenberg.test.js
'use strict';
const assert = require('assert');
const g = require('./gutenberg');
const larga = Array.from({ length: 1500 }, (_, i) => 'palabra' + i).join(' ');
const txt = '\uFEFFThe Project Gutenberg eBook of Don Quijote\r\n\r\nTitle: Don Quijote\r\nAuthor: Miguel de Cervantes Saavedra\r\nLanguage: Spanish\r\n\r\n' +
  '*** START OF THE PROJECT GUTENBERG EBOOK DON QUIJOTE ***\n\nEl ingenioso hidalgo\n\nPRÓLOGO\n\nDesocupado lector,\nsin juramento me podrás creer.\n\n' +
  'Capítulo primero\n\nQue trata de la condición del famoso hidalgo\n\nEn un lugar de la Mancha, de cuyo nombre no quiero acordarme, no ha\nmucho tiempo que vivía un hidalgo.\n\n' +
  'Capítulo II\n\nQue trata de la primera salida\n\nHechas, pues, estas prevenciones.\n\n' + 'CAPÍTULO III\n\n' + (larga + '\n\n').repeat(8) +
  'Soneto\n\nYo soy Merlín, aquel que las historias\ndicen que tuve por mi padre al diablo,\nmentira autorizada de los tiempos\n\n' +
  '*** END OF THE PROJECT GUTENBERG EBOOK DON QUIJOTE ***\n\nLicencia larga que no debe aparecer.';
const r = g.procesar(txt, 2000);
assert.strictEqual(r.meta.title, 'Don Quijote');
assert.deepStrictEqual(r.meta.authors, ['Miguel de Cervantes Saavedra']);
assert.strictEqual(r.meta.lang, 'es');
const titulos = r.secciones.map(s => s.t);
assert.strictEqual(titulos[0], 'Inicio');
assert.ok(titulos.includes('PRÓLOGO'));
assert.ok(titulos.includes('Capítulo primero · Que trata de la condición del famoso hidalgo'), titulos.join('|'));
assert.ok(titulos.some(t => /^CAPÍTULO III \(1\/\d\)$/.test(t)), 'capítulo largo partido');
const cap1 = r.secciones.find(s => s.t.startsWith('Capítulo primero'));
assert.strictEqual(cap1.p[0], 'En un lugar de la Mancha, de cuyo nombre no quiero acordarme, no ha mucho tiempo que vivía un hidalgo.', 'prosa unida');
const todo = JSON.stringify(r);
assert.ok(!/Licencia larga|START OF|Title:/.test(todo), 'sin licencia ni cabecera');
assert.ok(/Yo soy Merlín, aquel que las historias\\ndicen/.test(todo), 'verso conserva saltos');
assert.ok(g.procesar('*** START OF THE PROJECT GUTENBERG EBOOK X ***\n\nCapítulo primero. Que trata de la condición y ejercicio del famoso hidalgo don Quijote de la Mancha\n\nTexto uno.\n\nCapítulo II. Que trata de la primera salida\n\nTexto dos.', 1).secciones.some(s => /^Capítulo primero\. Que trata/.test(s.t)), 'título largo reconocido');
assert.strictEqual(g.nombre('Cervantes Saavedra, Miguel de'), 'Miguel de Cervantes Saavedra');
const sin = g.procesar('*** START OF THE PROJECT GUTENBERG EBOOK X ***\n\nUno.\n\nDos.\n\n*** END OF THE PROJECT GUTENBERG EBOOK X ***', 9);
assert.strictEqual(sin.secciones.length, 1); assert.strictEqual(sin.secciones[0].t, 'Parte 1'); assert.strictEqual(sin.meta.title, 'Libro 9');
const csv = 'Text#,Type,Issued,Title,Language,Authors,Subjects,LoCC,Bookshelves\n' +
  '1400,Text,1998-07-01,Great Expectations,en,"Dickens, Charles, 1812-1870",x,PR,y\n' +
  '98,Text,1994-01-01,"A Tale of Two Cities\nA Story of the French Revolution",en,"Dickens, Charles, 1812-1870; Browne, Hablot K. [Illustrator]",x,PR,y\n' +
  '17013,Text,2005-01-01,Marianela,es,"Pérez Galdós, Benito, 1843-1920",x,PQ,y\n' +
  '20000,Sound,2006-01-01,Audio,en,"Dickens, Charles",x,PR,y\n';
const cat = g.indexar(csv);
assert.strictEqual(cat.en.length, 2, 'solo textos'); assert.strictEqual(cat.es.length, 1);
assert.deepStrictEqual(cat.en[1].authors, ['Charles Dickens'], 'sin ilustradores ni editores');
assert.strictEqual(g.buscarEnCatalogo(cat, 'dickens', 'en', 1)[0].id, 98, 'orden por número');
assert.strictEqual(g.buscarEnCatalogo(cat, 'great dickens', 'en', 1).length, 1);
assert.strictEqual(g.buscarEnCatalogo(cat, 'GALDOS', 'es', 1)[0].title, 'Marianela', 'sin tildes ni mayúsculas');
assert.strictEqual(g.buscarEnCatalogo(cat, 'galdos', 'en', 1).length, 0, 'respeta el idioma');

// Tabla de contenidos repetida al principio (como en la Crítica de la razón pura)
const cuerpoDe = t => t + '\n\n' + (larga + '\n\n');
const caps = ['I. Of the difference between Pure and Empirical Knowledge', 'Chapter I. Of the Paralogisms of Pure Reason', 'Chapter II. The Antinomy of Pure Reason', 'Chapter III. The Ideal of Pure Reason'];
const conTabla = g.procesar('*** START OF THE PROJECT GUTENBERG EBOOK X ***\n\nThe Critique\n\nContents\n\nPreface to the First Edition (1781)\n\nIntroduction\n\n' +
  caps.map(c => c + '.\n\nSection I. Of something short.\n\nSection II. Of another thing.').join('\n\n') + '\n\nPREFACE TO THE FIRST EDITION 1781\n\n' + larga + '\n\n' + caps.map(cuerpoDe).join(''), 4280);
const tt = conTabla.secciones.map(s => s.t);
assert.strictEqual(tt.length, 6, tt.join('|'));
assert.strictEqual(tt[0], 'Inicio'); assert.ok(/^PREFACE TO THE FIRST/.test(tt[1]));
assert.ok(caps.every(c => tt.filter(t => t.startsWith(c)).length === 1), 'cada capítulo, una sola vez');
assert.ok(conTabla.secciones[0].p.includes(caps[1] + '.'), 'la tabla no se pierde: queda en Inicio');
// Solo títulos, sin nada debajo
const solo = g.procesar('*** START OF THE PROJECT GUTENBERG EBOOK X ***\n\nTitulo\n\nCHAPTER I.\n\nCHAPTER II.\n\nCHAPTER III.\n\n' + ['CHAPTER I.', 'CHAPTER II.', 'CHAPTER III.'].map(cuerpoDe).join(''), 5);
assert.deepStrictEqual(solo.secciones.map(s => s.t), ['Inicio', 'CHAPTER I.', 'CHAPTER II.', 'CHAPTER III.']);
// Un libro sin tabla queda igual: el Quijote de arriba conserva su prólogo y sus capítulos
assert.ok(titulos.length >= 5);

// Si no está en un idioma, se dice en cuál sí
const cat2 = g.indexar('Text#,Type,Issued,Title,Language,Authors,Subjects,LoCC,Bookshelves\n4280,Text,x,The Critique of Pure Reason,en,"Kant, Immanuel, 1724-1804",x,B,y\n6342,Text,x,Kritik der reinen Vernunft,de,"Kant, Immanuel, 1724-1804",x,B,y\n1497,Text,x,The Republic,en,"Plato, 428? BCE-348? BCE",x,B,y\n');
assert.deepStrictEqual(g.enOtrosIdiomas(cat2, 'Kant', 'es').map(o => [o.lang, o.total, o.q]), [['en', 1, 'Kant'], ['de', 1, 'Kant']]);
const crp = g.enOtrosIdiomas(cat2, 'Crítica de la razón pura', 'es');
assert.deepStrictEqual(crp.map(o => o.lang), ['en', 'de'], 'reconoce el título en español');
assert.strictEqual(g.buscarEnCatalogo(cat2, crp[0].q, 'en', 1)[0].id, 4280);
assert.strictEqual(g.enOtrosIdiomas(cat2, 'la república platon', 'es')[0].lang, 'en');
assert.strictEqual(g.enOtrosIdiomas(cat2, 'zzzz', 'es').length, 0);
// Títulos en cursiva, y cantos que se repiten en cada parte.
assert.deepStrictEqual(g.procesar('_INFIERNO_\n\n[Ilustración]\n\n_CANTO PRIMERO_\n\nA la mitad del viaje.\n\n_PURGATORIO_\n\n_CANTO PRIMERO_\n\nAhora la navecilla.', 1).secciones.map(x => x.t), ['Canto primero · Infierno', 'Canto primero · Purgatorio']);
console.log('gutenberg: todas las pruebas pasan');

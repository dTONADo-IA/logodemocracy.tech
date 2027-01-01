// Pruebas de los clásicos de Wikisource (sin red). Ejecutar: node wikisource.test.js
'use strict';
const assert = require('assert');
const w = require('./wikisource');
const html = '<div class="mw-content-ltr mw-parser-output"><style data-x="1">.a{b:c}</style><div class="noprint ws-noexport" id="headertemplate"><div class="wsbox-main">de <a href="/x">Platón</a><img src="a.png" /><br /></div></div>' +
  '<div id="ws-data" class="ws-noexport" style="display:none"><span>Platón</span></div><p><span class="interwiki-extra" style="display:none;"><a>Ελληνικά</a></span>\n</p>' +
  '<div class="prp-pages-output"><p><span><span class="pagenum ws-pagenum" id="43">&#8203;</span></span></p><h2 id="ARGUMENTO."><span class="mw-headline">ARGUMENTO.</span></h2><hr /><p>La apología\npuede dividirse &amp; leerse.</p>' +
  '<h2>APOLOGÍA DE SÓCRATES.</h2><p>Cuando emplee tér<span><span class="pagenum ws-pagenum">&#8203;</span></span>minos y <i>maneras</i> comunes.<sup class="reference"><a href="#n"><span class="cite-bracket">[</span>1<span class="cite-bracket">]</span></a></sup></p>' +
  '<div class="centrar">MELITO.</div><p>Las leyes.</p><dl><dd>«¿A dónde vais?»</dd></dl><p>Verso uno<br />verso dos</p></div>' +
  '<div class="mw-references-wrap"><ol class="references"><li id="n"><span class="mw-cite-backlink"><a>↑</a></span> <span class="reference-text">Anito era curtidor.</span></li></ol></div></div>';
const r = w.armar(w.OBRAS[0], [html]);
assert.deepStrictEqual(r.secciones.map(s => s.t), ['ARGUMENTO', 'APOLOGÍA DE SÓCRATES', 'Notas']);
assert.deepStrictEqual(r.secciones[0].p, ['La apología puede dividirse & leerse.']);
assert.deepStrictEqual(r.secciones[1].p, ['Cuando emplee términos y _maneras_ comunes.[1]', 'MELITO.— Las leyes.', '«¿A dónde vais?»', 'Verso uno\nverso dos']);
assert.deepStrictEqual(r.secciones[2].p, ['[1] Anito era curtidor.']);
assert.strictEqual(r.meta.biblioteca, 'Wikisource');
const rep = w.OBRAS.find(o => o.id === 'ws-republica');
assert.deepStrictEqual(w.armar(rep, ['a', 'b', 'c', 'd'].map(x => '<h2>COLOQUIO</h2><p>' + x + '</p>')).secciones.map(s => s.t), ['Libro I', 'Libro II', 'Libro III', 'Libro IV']);
// La República: trozo real, con llamadas a notas que Wikisource no transcribió, cursivas con espacios y las notas al final.
const real = '<div class="ws-div">COLOQUIO PRIMERO</div><p><i>Sóc.</i> <style>.x{}</style><span class="wst-largeinitial">B</span>axé ayer al Pireo <sup id="ref&#95;2" class="plainlinks anclaje"><a href="#nota_2">(2)</a></sup>, á orar.&#32;<span><span class="pagenum" id="2"></span></span>Quedaros pues aquí.<i> Soc.</i> Todavia hay un medio.</p>' +
  '<div class="ws-div"><span>NOTAS</span></div><p><cite id="nota_1"><b>(1)</b></cite> <i><b>Justicia</b></i>. Se ha de entender</p>';
assert.deepStrictEqual(w.armar(rep, [real]).secciones, [{ t: 'Libro I', p: ['COLOQUIO PRIMERO', '_Sóc._ Baxé ayer al Pireo, á orar. Quedaros pues aquí. _Soc._ Todavia hay un medio.'] }]);
// El banquete: el título trae un bloque, un párrafo y saltos dentro; hay palabras cortadas al final de la línea.
const ban = '<h2 class="ws-h2"><div class="ws-div">\nARGUMENTO.</div></h2><p><br />\nAga-\nton quiere, sub-<br />x</p><h2><span id="x"></span><div><p>EL BANQUETE<br />\n<span>ó</span><br />\n</p>\n<span>DEL AMOR.</span></div></h2><p><br />\n</p><div class="ws-div dialogo">\nAPOLODORO.</div>\n<p>Me considero.</p>';
const b = w.armar(w.OBRAS[1], [ban]).secciones;
assert.deepStrictEqual(b.map(s => s.t), ['ARGUMENTO', 'EL BANQUETE ó DEL AMOR']);
assert.ok(b[0].p[0].startsWith('Agaton quiere')); assert.deepStrictEqual(b[1].p, ['APOLODORO.— Me considero.']);
assert.deepStrictEqual(w.armar(w.OBRAS.find(o => o.id === 'ws-helvia'), ['<p>I - II - III - IV</p><h3>I</h3><p>Muchas veces, madre.</p>']).secciones.map(x => x.t), ['I']);
// Partes: los rótulos cuentan las que de verdad salieron, y un texto sin títulos lleva el de la obra.
const largo = '<p>' + 'palabra '.repeat(6900) + '</p>';
assert.deepStrictEqual(w.armar(w.OBRAS.find(o => o.id === 'ws-fedro'), [largo + largo]).secciones.map(x => x.t), ['Fedro']);
assert.deepStrictEqual(w.armar(w.OBRAS.find(o => o.id === 'ws-fedro'), [largo + largo + largo]).secciones.map(x => x.t), ['Fedro (1/2)', 'Fedro (2/2)']);
assert.strictEqual(w.buscar('', 'es').length, w.OBRAS.length);
assert.strictEqual(w.buscar('platon', 'es').length, 14);
assert.strictEqual(new Set(w.OBRAS.map(o => o.id)).size, w.OBRAS.length);
// Capítulos pedidos juntos: cada uno queda en su sección, las notas se numeran por capítulo y el índice al pie no entra.
const pri = w.OBRAS.find(o => o.id === 'ws-principe');
const cap = (t, n) => '<div class="mw-heading"><h2 id="x">§§ ' + t + '</h2></div><div>CAPITULO PRIMERO.</div><h3>De algo</h3><p>Texto de ' + t + '.<sup><a>[1]</a></sup></p><ol class="references"><li><span class="mw-cite-backlink">↑</span> ' + n + '</li></ol><div style="margin: auto; text-align: center; clear: both; margin-top: 5em; padding: 1em;"><table><tr><td>I</td></tr></table></div>';
const g = w.armar(pri, [cap('Dedicatoria', 'Nota A') + cap('Capítulo I', 'Nota B'), '', '']).secciones;
assert.deepStrictEqual(g.map(x => x.t), ['Dedicatoria', 'Capítulo I', 'Notas']);
assert.deepStrictEqual(g[1].p, ['CAPITULO PRIMERO.', 'De algo', 'Texto de Capítulo I.[1]']);
assert.deepStrictEqual(g[2].p, ['[1] Nota A (Dedicatoria)', '[1] Nota B (Capítulo I)']);
const con = w.OBRAS.find(o => o.id === 'ws-contrato'); assert.strictEqual(con.paginas.reduce((n, x) => n + x.grupo.length, 0), 48); assert.strictEqual(w.buscar('REPÚBLICA Platón', 'es')[0].nota, 'Libros I a IV, de diez');
assert.strictEqual(w.buscar('spinoza', 'es').length, 0); assert.strictEqual(w.buscar('', 'en').length, 0);
// Los números de verso de Homero no entran en el texto.
assert.deepStrictEqual(w.armar(w.OBRAS.find(o => o.id === 'ws-iliada'), ['<p><span title="VII:443" style="vertical-align:super;color:#2E8B57">443</span> Los dioses, sentados.</p>']).secciones, [{ t: 'Canto I', p: ['Los dioses, sentados.'] }]);
// Estantes: sin repetidos, y cada uno con obras.
const est = w.estantes(); assert.strictEqual(new Set(est.map(b => b.id)).size, est.length);
assert.strictEqual(est[0].id, 'ws-apologia'); assert.ok(est.filter(b => b.estante === 'literatura').length > 20 && est.filter(b => b.estante === 'filosofia').length > 25);
assert.ok(w.OBRAS.every(o => o.original || o.traductor || o.anio), 'cada obra dice de dónde viene');
// Teatro: los actos hacen el índice, y el nombre va con lo que dice aunque lleve acotación.
assert.deepStrictEqual(w.armar(w.OBRAS.find(o => o.id === 'ws-mercader'), ['<p>PERSONAS DEL DRAMA.</p><p>EL DUX.</p><p>ACTO I.</p><p>ESCENA PRIMERA.</p><p>Una calle.</p><p>ANTONIO. <i>(Aparte.)</i></p><p>Calla.</p><p>ACTO II.</p><p>CRIADO 1.º</p><p>Voy.</p>']).secciones,
  [{ t: 'Inicio', p: ['PERSONAS DEL DRAMA.', 'EL DUX.'] }, { t: 'Acto I', p: ['ESCENA PRIMERA.', 'Una calle.', 'ANTONIO. _(Aparte.)_— Calla.'] }, { t: 'Acto II', p: ['CRIADO 1.º— Voy.'] }]);
console.log('wikisource: todas las pruebas pasan');

// Clásicos en español que Project Gutenberg no tiene, desde Wikisource (textos de dominio público
// transcritos por personas voluntarias, con licencia CC BY-SA 4.0: se da crédito y enlace en el lector).
//   - OBRAS: lista revisada a mano. Cada obra dice su traducción y, si está incompleta, hasta dónde llega.
//   - libro(): pide el texto a la API de Wikisource y lo entrega con la misma forma que gutenberg.js.
// Wikisource limita las consultas seguidas: las partes se piden de a una y todo se guarda en la CDN.
'use strict';

const gutenberg = require('./gutenberg');
const API = 'https://es.wikisource.org/w/api.php';
const UA = 'LogoDemocracy-Lector/1.0 (https://logodemocracy.tech; contacto@logodemocracy.tech)';

const ROMANOS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX',
  'XXI', 'XXII', 'XXIII', 'XXIV', 'XXV', 'XXVI', 'XXVII', 'XXVIII', 'XXIX', 'XXX'];
const AZCARATE = 'Patricio de Azcárate';
// Un diálogo de Platón en una sola página.
function platon(id, title, p) { return { id: id, title: title, authors: ['Platón'], traductor: AZCARATE, anio: 1871, dialogo: true, paginas: [{ p: p || title }] }; }
// Obra en libros: «Metafísica/Libro I»…
function libros(base, nombres) { return nombres.map(function (n, i) { return { p: base + '/' + n, t: 'Libro ' + ROMANOS[i + 1] }; }); }
// Obra en muchos capítulos cortos: se piden juntos, en grupos, para no saturar a Wikisource.
function capitulos(base, desde, hasta, pref, nombre) {
  const g = [];
  for (let i = desde; i <= hasta; i++) g.push({ p: base + '/' + pref + ROMANOS[i], t: nombre + ROMANOS[i] });
  return { grupo: g };
}

const MYP = 'Marcelino Menéndez y Pelayo';
function cantos(base, n, nombre) { const r = []; for (let i = 1; i <= n; i++) r.push({ p: base + ROMANOS[i], t: nombre + ROMANOS[i] }); return r; }
function ciudad(desde, hasta) { return cantos('La ciudad de Dios/', hasta, 'Libro ').slice(desde - 1); }
function aforismos(desde, hasta) {
  const r = [];
  for (let i = desde; i <= hasta; i++) { const x = (i * 25 - 24) + '-' + i * 25; r.push({ p: 'Oráculo manual y arte de prudencia/Aforismos (' + x + ')', t: 'Aforismos ' + x }); }
  return r;
}

const OBRAS = [
  { id: 'ws-apologia', title: 'Apología de Sócrates', authors: ['Platón'], traductor: AZCARATE, anio: 1871, antigua: true, dialogo: true,
    paginas: [{ p: 'Apología de Sócrates (de Azcárate tr.)' }] },
  { id: 'ws-banquete', title: 'El banquete', authors: ['Platón'], traductor: AZCARATE, anio: 1871, antigua: true, dialogo: true,
    alias: 'simposio', paginas: [{ p: 'El banquete (de Azcárate tr.)' }] },
  { id: 'ws-kant-fundamentacion', title: 'Fundamentación para la metafísica de las costumbres', authors: ['Immanuel Kant'], traductor: 'Manuel García Morente', anio: 1921,
    alias: 'metafisica moral etica', sigue: { completa: true, libro: 4280, parte: '', texto: 'Seguir con la Crítica de la razón pura, en inglés' }, paginas: [
      { p: 'Fundamentación para la metafísica de las costumbres/Prólogo', t: 'Prólogo' },
      { p: 'Fundamentación para la metafísica de las costumbres/Tránsito del conocimiento ético común de la razón, al filosófico', t: '1. Del conocimiento ético común al filosófico' },
      { p: 'Fundamentación para la metafísica de las costumbres/Tránsito del saber ético popular a la metafísica de las costumbres', t: '2. Del saber ético popular a la metafísica de las costumbres' },
      { p: 'Fundamentación para la metafísica de las costumbres/Tránsito de la metafísica de las costumbres a la crítica de la razón pura práctica', t: '3. De la metafísica de las costumbres a la crítica de la razón pura práctica' }
    ] },
  { id: 'ws-principe', title: 'El príncipe', authors: ['Nicolás Maquiavelo'], traductor: null, anio: 1854, antigua: true, paginas: [
    { grupo: [{ p: 'El príncipe (1854)/Dedicatoria', t: 'Dedicatoria' }].concat(capitulos('El príncipe (1854)', 1, 8, 'Capítulo ', 'Capítulo ').grupo) },
    capitulos('El príncipe (1854)', 9, 17, 'Capítulo ', 'Capítulo '), capitulos('El príncipe (1854)', 18, 26, 'Capítulo ', 'Capítulo ')] },
  { id: 'ws-contrato', title: 'El contrato social', authors: ['Jean-Jacques Rousseau'], traductor: null, anio: 1819, antigua: true, paginas: [
    capitulos('El contrato social (1819)', 1, 9, 'Libro I - Capítulo ', 'Libro I, capítulo '), capitulos('El contrato social (1819)', 1, 12, 'Libro II - Capítulo ', 'Libro II, capítulo '),
    capitulos('El contrato social (1819)', 1, 9, 'Libro III - Capítulo ', 'Libro III, capítulo '), capitulos('El contrato social (1819)', 10, 18, 'Libro III - Capítulo ', 'Libro III, capítulo '),
    capitulos('El contrato social (1819)', 1, 9, 'Libro IV - Capítulo ', 'Libro IV, capítulo ')] },
  { id: 'ws-republica', title: 'La República', authors: ['Platón'], traductor: 'José Tomás y García', anio: 1805, antigua: true,
    nota: 'Libros I a IV, de diez',
    sinNotas: true, // Wikisource solo transcribió las notas del libro I: las demás llamadas no llevarían a nada.
    sigue: { libro: 150, parte: 'BOOK V', texto: 'Seguir en inglés desde el libro V' },
    paginas: [
      { p: 'La República (Tomás y García tr.)/Coloquio Primero', t: 'Libro I' },
      { p: 'La República (Tomás y García tr.)/Coloquio Segundo', t: 'Libro II' },
      { p: 'La República (Tomás y García tr.)/Coloquio Tercero', t: 'Libro III' },
      { p: 'La República (Tomás y García tr.)/Coloquio Quarto', t: 'Libro IV' }
    ] },
  platon('ws-criton', 'Critón'),
  platon('ws-fedro', 'Fedro', 'Fedro (de Azcárate tr.)'),
  platon('ws-eutifron', 'Eutifrón'),
  { id: 'ws-metafisica', title: 'Metafísica', authors: ['Aristóteles'], traductor: AZCARATE, anio: 1875, paginas: libros('Metafísica', ROMANOS.slice(1, 15).map(function (n) { return 'Libro ' + n; })) },
  { id: 'ws-candido', title: 'Cándido, o el optimismo', authors: ['Voltaire'], traductor: 'José Marchena', anio: 1819, antigua: true, estante: 'literatura', paginas: [
    capitulos('Cándido, o el optimismo', 1, 10, 'Capítulo ', 'Capítulo '), capitulos('Cándido, o el optimismo', 11, 20, 'Capítulo ', 'Capítulo '), capitulos('Cándido, o el optimismo', 21, 30, 'Capítulo ', 'Capítulo ')] },
  { id: 'ws-ira', title: 'De la ira', authors: ['Séneca'], traductor: 'Francisco Navarro y Calvo', anio: 1884, paginas: libros('De la ira', ['Libro primero', 'Libro segundo', 'Libro tercero']) },
  { id: 'ws-clemencia', title: 'De la clemencia', authors: ['Séneca'], traductor: 'Francisco Navarro y Calvo', anio: 1884, paginas: libros('De la clemencia', ['Libro primero', 'Libro segundo']) },
  { id: 'ws-helvia', title: 'Consolación a Helvia', authors: ['Séneca'], traductor: 'Francisco Navarro y Calvo', anio: 1884, paginas: [{ p: 'Consolación a Helvia' }] },
  { id: 'ws-marcia', title: 'Consolación a Marcia', authors: ['Séneca'], traductor: 'Francisco Navarro y Calvo', anio: 1884, paginas: [{ p: 'Consolación a Marcia' }] },
  // ── Filosofía y ensayo ──
  { id: 'ws-etica', title: 'Ética a Nicómaco', authors: ['Aristóteles'], traductor: 'Pedro Simón Abril', anio: 1918, alias: 'moral nicomaco',
    paginas: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return { p: 'Ética a Nicómaco (Pedro Simón Abril tr.)/Libro ' + n, t: 'Libro ' + ROMANOS[n] }; }) },
  { id: 'ws-ciudad-1', title: 'La ciudad de Dios (libros I a XI)', authors: ['San Agustín'], traductor: 'José Cayetano Díaz de Beyral', anio: 1793, alias: 'agustin de hipona', paginas: ciudad(1, 11) },
  { id: 'ws-ciudad-2', title: 'La ciudad de Dios (libros XII a XXII)', authors: ['San Agustín'], traductor: 'José Cayetano Díaz de Beyral', anio: 1793, alias: 'agustin de hipona', paginas: ciudad(12, 22) },
  { id: 'ws-metodo', title: 'Discurso del método', authors: ['René Descartes'], traductor: 'personas voluntarias de Wikisource', anio: null,
    nota: 'Partes 1, 4, 5 y 6, de seis', sigue: { libro: 59, parte: 'PART II', texto: 'Leer las partes que faltan, en inglés' },
    paginas: ['Primera', 'Cuarta', 'Quinta', 'Sexta'].map(function (n) { return { p: 'Discurso del método (Wikisource tr.)/' + n + ' parte', t: n + ' parte' }; }) },
  { id: 'ws-oraculo', title: 'Oráculo manual y arte de prudencia', authors: ['Baltasar Gracián'], original: true, anio: 1647, alias: 'aforismos', paginas: [
    { grupo: [{ p: 'Oráculo manual y arte de prudencia/Al lector', t: 'Al lector' }].concat(aforismos(1, 6)) }, { grupo: aforismos(7, 12) }] },
  { id: 'ws-criterio', title: 'El criterio', authors: ['Jaime Balmes'], original: true, anio: 1845, paginas: [[1, 11], [12, 21], [22, 22]].map(function (r) {
    const g = [];
    for (let i = r[0]; i <= r[1]; i++) g.push({ p: 'El criterio/' + (i < 10 ? '0' : '') + i, t: 'Capítulo ' + (ROMANOS[i]) });
    return { grupo: g };
  }) },
  { id: 'ws-ariel', title: 'Ariel', authors: ['José Enrique Rodó'], original: true, anio: 1900, paginas: [capitulos('Ariel', 1, 8, 'Capítulo ', 'Capítulo ')] },
  { id: 'ws-mediocre', title: 'El hombre mediocre', authors: ['José Ingenieros'], original: true, anio: 1913, paginas:
    [{ p: 'El hombre mediocre (1926)/Introducción', t: 'Introducción' }].concat([1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return { p: 'El hombre mediocre (1926)/Capítulo ' + ROMANOS[n], t: 'Capítulo ' + ROMANOS[n] }; })) },
  // ── Literatura ──
  { id: 'ws-iliada', title: 'La Ilíada', authors: ['Homero'], traductor: 'Luis Segalá y Estalella', anio: 1908, antigua: true, estante: 'literatura', paginas: cantos('La Ilíada (Luis Segalá y Estalella)/Canto ', 24, 'Canto ') },
  { id: 'ws-odisea', title: 'La Odisea', authors: ['Homero'], traductor: 'Luis Segalá y Estalella', anio: 1910, antigua: true, estante: 'literatura', paginas: cantos('La Odisea (Luis Segalá y Estalella)/Canto ', 24, 'Canto ') },
  { id: 'ws-eneida', title: 'La Eneida', authors: ['Virgilio'], traductor: 'Eugenio de Ochoa', anio: 1869, estante: 'literatura', paginas: cantos('La Eneida (Ochoa)/Libro ', 12, 'Libro ') },
  { id: 'ws-romeo', title: 'Romeo y Julieta', authors: ['William Shakespeare'], traductor: MYP, anio: 1881, dialogo: true, estante: 'literatura', paginas: cantos('Romeo y Julieta (Menéndez y Pelayo tr.)/Acto ', 5, 'Acto ') },
  { id: 'ws-macbeth', title: 'Macbeth', authors: ['William Shakespeare'], traductor: MYP, anio: 1881, dialogo: true, estante: 'literatura', paginas: cantos('Macbeth (Menéndez y Pelayo tr.)/Acto ', 5, 'Acto ') },
  { id: 'ws-otelo', title: 'Otelo', authors: ['William Shakespeare'], traductor: MYP, anio: 1881, dialogo: true, estante: 'literatura', paginas: cantos('Otelo (Menéndez y Pelayo tr.)/Acto ', 5, 'Acto ') },
  { id: 'ws-mercader', title: 'El mercader de Venecia', authors: ['William Shakespeare'], traductor: MYP, anio: 1881, dialogo: true, estante: 'literatura', paginas: [{ p: 'El mercader de Venecia (Menéndez y Pelayo tr.)' }] },
  platon('ws-alcibiades', 'Primer Alcibíades'), platon('ws-laques', 'Laques'), platon('ws-lisis', 'Lisis'), platon('ws-carmides', 'Cármides'),
  platon('ws-ion', 'Ion'), platon('ws-eutidemo', 'Eutidemo'), platon('ws-sofista', 'Sofista'), platon('ws-filebo', 'Filebo')
];

function ficha(o) {
  return { id: o.id, title: o.title, authors: o.authors, lang: 'es', cover: null, descargas: null, traductor: o.traductor || null, nota: o.nota || null, estante: o.estante || 'filosofia' };
}

function plano(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

// Obras completas en español que ya están en Gutenberg, para que el estante las muestre juntas. Mismo orden que se ve.
function guten(id, title, autor, estante, nota) {
  return { id: id, title: title, authors: [autor], lang: 'es', cover: 'https://www.gutenberg.org/cache/epub/' + id + '/pg' + id + '.cover.medium.jpg', descargas: null, nota: nota || null, estante: estante };
}
const EN_GUTENBERG = [
  guten(4280, 'Crítica de la razón pura', 'Immanuel Kant', 'filosofia', 'En inglés, por ahora'),
  guten(59852, 'Del sentimiento trágico de la vida', 'Miguel de Unamuno', 'filosofia'),
  guten(62711, 'Naturaleza de las cosas', 'Lucrecio', 'filosofia'),
  guten(44173, 'Filosofía americana', 'Enrique Molina', 'filosofia'),
  guten(2000, 'Don Quijote', 'Miguel de Cervantes', 'literatura'), guten(57303, 'La Divina Comedia', 'Dante Alighieri', 'literatura'),
  guten(56454, 'Hamlet', 'William Shakespeare', 'literatura'), guten(61851, 'El crimen y el castigo', 'Fiódor Dostoyevski', 'literatura'),
  guten(68566, 'Fausto: primera parte', 'J. W. von Goethe', 'literatura'), guten(1619, 'La Celestina', 'Fernando de Rojas', 'literatura'),
  guten(320, 'Lazarillo de Tormes', 'Anónimo', 'literatura'), guten(32315, 'Historia de la vida del Buscón', 'Francisco de Quevedo', 'literatura'),
  guten(54436, 'Teatro selecto, tomo 1', 'Pedro Calderón de la Barca', 'literatura'), guten(74087, 'Obras selectas', 'Sor Juana Inés de la Cruz', 'literatura'),
  guten(17073, 'La Regenta', 'Leopoldo Alas «Clarín»', 'literatura'), guten(17013, 'Fortunata y Jacinta', 'Benito Pérez Galdós', 'literatura'),
  guten(49836, 'Niebla', 'Miguel de Unamuno', 'literatura'), guten(33267, 'Facundo', 'Domingo Faustino Sarmiento', 'literatura'),
  guten(50341, 'Cantos de vida y esperanza', 'Rubén Darío', 'literatura'), guten(68525, 'Poesías completas', 'Antonio Machado', 'literatura'),
  guten(53552, 'Obras escogidas', 'Gustavo Adolfo Bécquer', 'literatura'), guten(46196, 'Cuentos clásicos del Norte', 'Edgar Allan Poe', 'literatura')
];
// Las que van primero en cada estante; el resto sigue en el orden de las listas.
const PRIMERO = ['ws-apologia', 4280, 'ws-kant-fundamentacion', 'ws-etica', 'ws-metodo', 'ws-principe', 2000, 'ws-iliada', 'ws-odisea', 57303, 'ws-romeo', 56454];
function estantes() {
  const todo = OBRAS.map(ficha).concat(EN_GUTENBERG);
  const peso = function (b) { const i = PRIMERO.indexOf(b.id); return i < 0 ? 99 : i; };
  return todo.map(function (b, i) { return [b, i]; }).sort(function (a, b) { return peso(a[0]) - peso(b[0]) || a[1] - b[1]; }).map(function (x) { return x[0]; });
}

// Sin búsqueda, todas; con búsqueda, las que tienen todas las palabras en el título, el autor o la traducción.
function buscar(q, lang) {
  if (lang !== 'es') return [];
  const ps = plano(q).split(' ').filter(Boolean);
  return OBRAS.filter(function (o) {
    const en = plano([o.title, o.authors.join(' '), o.traductor || '', o.alias || ''].join(' '));
    return ps.every(function (w) { return en.indexOf(w) >= 0; });
  }).map(ficha);
}

// ───────── De la página de Wikisource a párrafos ─────────
const VACIAS = /^(img|br|hr|link|meta|input|wbr|area|col|source)$/;
const BLOQUES = /^(p|div|dd|dt|li|blockquote|h[1-6]|tr|center|ol|ul|dl)$/;
const FUERA = /(^|[\s"])(noprint|ws-noexport|pagenum|ws-pagenum|prp-page-qualityheader|interwiki-extra|mw-editsection|mw-cite-backlink|catlinks|toc)([\s"]|$)/;

function entidades(s) {
  const n = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', laquo: '«', raquo: '»', mdash: '—', ndash: '–', hellip: '…' };
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, function (todo, e) {
    if (e[0] === '#') {
      const c = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return c > 0 && c <= 0x10ffff ? String.fromCodePoint(c) : '';
    }
    return n[e.toLowerCase()] || todo;
  }).replace(/[\u200b\u00ad\ufeff]/g, '').replace(/\u00a0/g, ' ');
}

// Los espacios van fuera de la cursiva: «_ Sóc._» → « _Sóc._».
function cursiva(todo, t) {
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(t);
  return m[2] ? m[1] + '_' + m[2] + '_' + m[3] : m[1] || m[3];
}

// Función pura: HTML → { bloques: [{ h, t }], notas: [texto] }. `h` marca los títulos.
function leerHtml(html, sinNotas) {
  const partes = String(html || '').replace(/<!--[\s\S]*?-->/g, '').match(/<[^>]+>|[^<]+/g) || [];
  const bloques = [], notas = [];
  const pila = [];
  let txt = '', titulo = false, salta = 0, enNotas = 0, num = 0;
  function corta() {
    const t = txt.replace(/[ \t\r\n]+/g, ' ').replace(/ ?\u2028 ?/g, '\n').replace(/_([^_]*)_/g, cursiva).replace(/ +([,.;:])(?= |$)/g, '$1').replace(/ {2,}/g, ' ').trim();
    txt = '';
    if (!t || /^[\s\-–—_.*·]+$/.test(t)) return;
    if (/^(?:[IVXLC]+\s*[-–—·|]\s*){2,}[IVXLC]*$/.test(t)) return; // índice de capítulos: «I - II - III»
    if (enNotas) notas.push({ n: ++num, t: t.replace(/^↑\s*/, ''), en: bloques.length }); else bloques.push({ h: titulo, t: t });
  }
  partes.forEach(function (x) {
    if (x[0] !== '<') { if (!salta) txt += entidades(x).replace(/([a-záéíóúüñ])-\n([a-záéíóúüñ])/g, '$1$2'); return; }
    const m = /^<(\/?)([a-z0-9]+)/i.exec(x);
    if (!m) return;
    const tag = m[2].toLowerCase();
    if (!m[1]) {
      if (tag === 'br') { if (!salta) txt += '\u2028'; return; }
      if (VACIAS.test(tag) || /\/>$/.test(x)) return;
      const clase = (/class="([^"]*)"/.exec(x) || [])[1] || '';
      const fuera = tag === 'style' || tag === 'script' || FUERA.test(clase) || (sinNotas && tag === 'sup' && /anclaje/.test(clase)) || /display:\s*none|vertical-align:\s*super|clear:\s*both;\s*margin-top:\s*5em/.test(x); // también los números de verso y el índice al pie de «El príncipe»
      const nota = /(^|\s)references(\s|$)/.test(clase);
      // Un título puede traer varias piezas dentro: se lee entero, hasta que se cierra.
      if (!salta && !fuera && BLOQUES.test(tag)) { if (titulo) txt += ' '; else { corta(); titulo = /^h[1-6]$/.test(tag); } }
      if (!salta && !fuera && (tag === 'i' || tag === 'em')) txt += '_';
      if (nota && !salta) { corta(); enNotas++; num = 0; }
      pila.push({ tag: tag, fuera: fuera, nota: nota && !salta });
      if (fuera) salta++;
      return;
    }
    // Cierra hasta la etiqueta que corresponde; si no estaba abierta, se ignora.
    let k = pila.length - 1;
    while (k >= 0 && pila[k].tag !== tag) k--;
    if (k < 0) return;
    while (pila.length > k) {
      const e = pila.pop();
      if (e.fuera) { salta--; continue; }
      if (salta) continue;
      if (e.tag === 'i' || e.tag === 'em') txt += '_';
      if (/^h[1-6]$/.test(e.tag)) { corta(); titulo = false; } else if (BLOQUES.test(e.tag)) { if (titulo) txt += ' '; else corta(); }
      if (e.nota) { corta(); enNotas--; }
    }
  });
  corta();
  return { bloques: bloques, notas: notas };
}

// «SÓCRATES.» en una línea y su parlamento en la siguiente: se leen juntos.
function conVoces(bloques) {
  // Los actos primero: así ningún nombre se lleva pegado el título que le sigue.
  bloques = bloques.map(function (b) { return /^ACTO [IVX]+\.?$/.test(b.t) ? { h: true, t: 'Acto' + b.t.slice(4) } : b; });
  const out = [];
  for (let i = 0; i < bloques.length; i++) {
    const b = bloques[i], s = bloques[i + 1];
    const rotulo = /^(ESCENA|PERSONAS)\b/.test(b.t);
    // En el teatro, el nombre puede llevar una acotación, «GREGORIO. (A Sansón.)», o un número, «CRIADO 1.º».
    if (!b.h && s && !s.h && !rotulo && /^[A-ZÁÉÍÓÚÑÜ][A-ZÁÉÍÓÚÑÜ ]{1,28}(\. _\([^_]{1,90}\)_| \d\.º)$/.test(b.t)) { out.push({ h: false, t: b.t + '— ' + s.t }); i++; }
    else if (!b.h && s && !s.h && !rotulo && /^[A-ZÁÉÍÓÚÑÜ][A-ZÁÉÍÓÚÑÜ ]{1,28}\.$/.test(b.t)) { out.push({ h: false, t: b.t + '— ' + s.t }); i++; }
    else out.push(b);
  }
  return out;
}

const MARCA = '§§ ';
// Función pura: junta las páginas de una obra. `htmls` va en el orden de o.paginas.
function armar(o, htmls) {
  let secciones = [], notas = [];
  htmls.forEach(function (html, i) {
    const r = leerHtml(html, o.sinNotas), grupo = !!o.paginas[i].grupo, propio = o.paginas[i].t;
    if (o.sinNotas) {
      const fin = r.bloques.findIndex(function (b) { return b.t === 'NOTAS'; });
      if (fin > 0) r.bloques = r.bloques.slice(0, fin);
    }
    // Cada nota se numera dentro de su capítulo y dice a cuál pertenece.
    r.notas.forEach(function (n) {
      let de = propio;
      if (grupo) r.bloques.slice(0, n.en).forEach(function (b) { if (b.h && b.t.indexOf(MARCA) === 0) de = b.t.slice(MARCA.length); });
      notas.push('[' + n.n + '] ' + n.t + (de ? ' (' + de + ')' : ''));
    });
    let actual = { t: propio || null, p: [] };
    (o.dialogo ? conVoces(r.bloques) : r.bloques).forEach(function (b) {
      if (grupo ? !(b.h && b.t.indexOf(MARCA) === 0) : propio || !b.h) { if (!b.h || actual.p.length) actual.p.push(b.t); return; }
      if (actual.p.length) secciones.push(actual);
      actual = { t: grupo ? b.t.slice(MARCA.length) : b.t.replace(/_/g, '').replace(/\s+/g, ' ').replace(/\.$/, ''), p: [] };
    });
    if (actual.p.length) secciones.push(actual);
  });
  if (secciones.length && !secciones[0].t) secciones[0].t = secciones.length > 1 ? 'Inicio' : o.title;
  if (notas.length) secciones.push({ t: 'Notas', p: notas });
  secciones = gutenberg.partir(secciones);
  return {
    ok: true,
    meta: {
      id: o.id, title: o.title, authors: o.authors, lang: 'es', cover: null,
      fuente: 'https://es.wikisource.org/wiki/' + encodeURIComponent((o.paginas[0].p || o.paginas[0].grupo[0].p).split('/')[0].replace(/ /g, '_')),
      biblioteca: 'Wikisource', traductor: o.traductor || null, original: !!o.original, anio: o.anio, antigua: !!o.antigua, nota: o.nota || null, sigue: o.sigue || null,
      palabras: gutenberg.contar(secciones)
    },
    secciones: secciones
  };
}

const esperar = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

async function pagina(x) {
  const que = x.grupo
    ? '&title=API&contentmodel=wikitext&text=' + encodeURIComponent(x.grupo.map(function (c) { return '== ' + MARCA + c.t + ' ==\n{{:' + c.p + '}}\n'; }).join(''))
    : '&redirects=1&page=' + encodeURIComponent(x.p);
  const url = API + '?action=parse&format=json&formatversion=2&prop=text&disablelimitreport=1&disableeditsection=1' + que;
  let ultimo = null;
  for (let v = 0; v < 3; v++) {
    const ctrl = new AbortController(), t = setTimeout(function () { ctrl.abort(); }, 20000);
    try {
      const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': UA, 'Api-User-Agent': UA, Accept: 'application/json' } });
      if (r.status === 429 || r.status >= 500) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      if (!d.parse || !d.parse.text) throw new Error(d.error && d.error.code || 'sin texto');
      return d.parse.text;
    } catch (e) { ultimo = e; } finally { clearTimeout(t); }
    if (v < 2) await esperar(1500 * (v + 1));
  }
  throw ultimo;
}

const cache = new Map();
async function libro(id) {
  const o = OBRAS.find(function (x) { return x.id === id; });
  if (!o) { const e = new Error('Ese libro no está en la biblioteca.'); e.status = 404; throw e; }
  if (cache.has(id)) return cache.get(id);
  const htmls = [];
  try {
    for (const p of o.paginas) htmls.push(await pagina(p));
  } catch (err) {
    console.error('[LECTURA] Wikisource no entregó ' + id + ':', err && err.message);
    const e = new Error('Wikisource no respondió. Intenta de nuevo en un momento.'); e.status = 503; throw e;
  }
  const d = armar(o, htmls);
  // Si la página cambió y llega casi vacía, es mejor decirlo que mostrar un libro a medias.
  if (d.meta.palabras < 3000) { const e = new Error('No se pudo leer el libro completo. Intenta más tarde.'); e.status = 503; throw e; }
  cache.set(id, d);
  return d;
}

module.exports = { OBRAS: OBRAS, estantes: estantes, buscar: buscar, libro: libro, leerHtml: leerHtml, armar: armar };

// Lo que el sitio dice de Clío tiene que calzar con lo que Clío hace: países, fuentes, registros y beta en todos.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), leer = f => fs.readFileSync(path.join(R, f), 'utf8');
const A = require('../../assets/js/clio-alcance'), L = require('../../assets/js/clio-paises'), F = require('../../tools/clio/fuentes'), Pq = require('../../assets/js/clio-paquetes');
const PAISES = L.LUGARES.flatMap(c => c[2]).flatMap(r => r[2]);
test('cada país conectado dice qué alcanza y qué no, sin contradecirse', () => {
  assert.deepEqual([...A.IDS].sort(), [...PAISES].sort());
  for (const p of PAISES) { const x = A.de(p); assert.ok(x.si.length && x.no.length, p); assert.ok([...x.si, ...x.no, ...x.ojo].every(Boolean), p); x.si.forEach(t => assert.ok(!x.no.includes(t), p + ': ' + t)); assert.doesNotMatch(x.ojo.join(' '), /todavía no busca sola/); const g = p !== 'CL' && Pq.de(p).lengua; assert.equal(/traducción de cada pieza/.test(x.ojo.join(' ')), !!g, p); }
  assert.equal(A.de('JP'), null); assert.match(A.html('JP'), /todavía no busca sola/);
});
test('lo que se promete es lo mismo que figura en vivo en la lista de fuentes', () => {
  for (const p of PAISES) { const v = F.F[p].vivo.map(x => x[0]).join(' | '), c = A.de(p).claves, hay = k => k.some(x => c.includes(x));
    if (p !== 'CL') { assert.equal(hay(['contratos', 'federales', 'publicos']), /Contratos:/.test(v), p); assert.equal(hay(['proyectos']), /Proyectos de ley:/.test(v), p); assert.equal(hay(['desempleo']), /Desempleo:/.test(v), p); } }
});
test('las portadas dicen los números verdaderos y que la beta es en todos los países', () => {
  const h = leer('index.html'), n = PAISES.length, contratos = PAISES.filter(p => A.de(p).claves.some(k => /^(pagos|contratos|federales|publicos)$/.test(k))).length;
  assert.ok(h.includes('<b data-no-i18n>' + F.UNICAS.toLocaleString('es-CL') + '</b><span>sitios:'), 'cambió la cantidad de fuentes: actualiza la portada'); assert.ok(h.includes(`<b data-no-i18n>${n}</b><span>países de América, Europa y Oceanía`)); assert.ok(h.includes(`<b data-no-i18n>${contratos}</b><span>países donde también`));
  assert.ok(F.UNICAS >= 1500); assert.match(h, new RegExp(`más de 1\\.500 fuentes de ${n} países`)); assert.match(h, /En prueba en todo el mundo/); assert.match(h, /también en Chile/);
  const f = leer('pages/clio-fuentes.html'); assert.equal((f.match(/En beta\. Estamos revisando/g) || []).length, n); assert.equal(f, F.pagina());
  for (const x of ['assets/js/clio-fichas.js', 'assets/js/clio-por-pais.js', 'assets/js/clio-app.js', 'index.html']) assert.doesNotMatch(leer(x), /Los demás están en prueba|En Chile busca en más de 100|registros oficiales de Chile/);
  assert.equal(leer('assets/js/clio-alcance.js'), leer('public/assets/js/clio-alcance.js')); const c = leer('pages/clio.html'); assert.ok(c.indexOf('clio-alcance.js') > 0 && c.indexOf('clio-alcance.js') < c.indexOf('clio-app.js'));
});

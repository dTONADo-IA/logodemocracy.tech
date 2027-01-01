// Clío: una página por país, República Dominicana, y Venezuela solo desde fuera.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '../..'), S = R + '/logodemocracy-api/src/services/clio/'; require('./_dobles');
const Pq = require(R + '/assets/js/clio-paquetes'), Pais = require(S + 'pais'), leer = f => fs.readFileSync(path.join(R, f), 'utf8');
const req = (ip, pais, method = 'POST') => ({ method, get: h => ({ 'x-vercel-ip-country': ip, 'x-clio-pais': pais })[h.toLowerCase()] });
const pasa = r => { const s = { code: 200, status(c) { s.code = c; return s; }, json(j) { s.j = j; } }; let n = 0; Pais.medio(r, s, () => { n++; s.pais = (Pais.actual() || {}).id; }); return { ...s, n }; };

test('Venezuela se investiga desde fuera; desde adentro no se busca nada', () => {
  for (const ip of ['CL', 'CO', 'ES', 'US', undefined]) assert.deepEqual([pasa(req(ip, 'VE')).n, pasa(req(ip, 'VE')).pais], [1, 'VE'], String(ip));
  const r = pasa(req('VE', 'VE')); assert.equal(r.n, 0); assert.equal(r.code, 403); assert.equal(r.j.adentro, true); assert.match(r.j.error, /desde fuera/);
  // Desde Venezuela se puede investigar cualquier otro país, y leer.
  for (const p of ['CO', 'DO', 'PE', undefined]) assert.equal(pasa(req('VE', p)).n, 1); assert.equal(pasa(req('VE', 'VE', 'GET')).n, 1);
  assert.equal(pasa(req('CO', 'CO')).n, 1); assert.deepEqual(Pq.IDS.filter(x => Pq.de(x).desdeFuera), ['VE']);
});
test('lo publicado sobre Venezuela nunca lleva el nombre de quien investigó', () => {
  assert.equal(Pais.firma('VE', 'Ana Prueba'), 'una persona que investiga desde fuera de Venezuela'); for (const p of ['CL', 'CO', 'DO', null, undefined]) assert.equal(Pais.firma(p, 'Ana Prueba'), 'Ana Prueba');
  // Cada salida del nombre pasa por la firma: al crear, al leer una, en la lista y en las parecidas.
  const t = leer('logodemocracy-api/src/routes/clioRoutes.js'); assert.equal((t.match(/Pais\.firma\(/g) || []).length, 4); assert.equal((t.match(/autorNombre publicadaAt/g) || []).length, 2); assert.ok(!/autorNombre: req\.user/.test(t));
  assert.ok(!/x-vercel-ip-country/.test(t));   // el país de la conexión se mira en un solo lugar
  assert.ok(!/console|log\(|save\(|create\(/.test(leer('logodemocracy-api/src/services/clio/pais.js')));
});
test('República Dominicana: fuentes completas y su ley', () => {
  const x = Pq.de('DO'), v = Pq.de('PY'); assert.equal(Pq.enTexto('el agua (República Dominicana)'), 'DO'); assert.equal(Pq.sin(Pq.con('el agua', 'DO')), 'el agua'); assert.deepEqual(Object.keys(x.temas).sort(), Object.keys(v.temas).sort());
  const host = [...Object.keys(x.oficiales), ...Object.keys(x.estudios)]; for (const t of Object.values(x.temas)) { t.sitios.forEach(h => assert.ok(x.oficiales[h], h)); t.saben.forEach(h => assert.ok(x.estudios[h], h)); } for (const z of Object.values(x.puzzles)) [...z.base, ...z.base2].forEach(h => assert.ok(x.oficiales[h], h)); assert.equal(new Set(host).size, host.length);
  for (const t of Object.values(x.temas)) t.organismos.forEach(o => assert.ok(Object.values(x.oficiales).some(y => y[0] === o[1]), o[1]));
  assert.match(x.pedir.plazo, /15 días hábiles.*10 más/); assert.ok(!x.fuera.test('https://www.infobae.com/republica-dominicana/2026/a')); assert.ok(x.fuera.test('https://www.infobae.com/colombia/2026/a')); assert.ok(!x.fuera.test('https://listindiario.com/la-republica/a'));
});
test('la página de cada país está conectada y sus textos están en la cola de traducción', () => {
  const h = leer('pages/clio.html'); assert.ok(h.indexOf('clio-por-pais.js') > 0 && h.indexOf('clio-por-pais.js') < h.indexOf('clio-app.js')); assert.equal(leer('assets/js/clio-por-pais.js'), leer('public/assets/js/clio-por-pais.js'));
  const q = new Set(JSON.parse(leer('tools/i18n/fuentes/clio.json'))); [Pais.AVISO, ...Pq.de('VE').cuidado, ...require('../../assets/js/clio-alcance').textos(), Pq.de('DO').pedir.plazo].forEach(t => assert.ok(q.has(t), t));
});
test('el selector ofrece solo los países conectados, y una elección antigua vuelve a Chile', () => {
  const t = leer('assets/js/clio-app.js'); assert.match(t, /r\[2\]\.filter\(Pais\.conectado\)/); assert.match(t, /innerHTML = '<label for=\"caPaisS\">[^\n]+Pais\.porRegion\(p\)/); assert.match(t, /return Pais\.conectado\(p\) \? p : LDPaises\.BASE/); assert.ok(!t.includes('Tú buscas, Clío te guía'));
});
test('la comparación: cada país tiene su región, toda respuesta su fuente, y lo que falta se dice', () => {
  const { D, pagina, textos } = require(R + '/tools/clio/transparencia'), h = pagina(), ps = D.paises.map(p => p[0]), rs = D.lugares.flatMap(l => l[2]);
  assert.deepEqual(rs.flatMap(r => r[2]).sort(), [...ps].sort()); assert.deepEqual(ps.map(p => p.toUpperCase()).sort(), ['CL', ...Pq.IDS].sort());   // los mismos países que el selector
  for (const p of D.preguntas) for (const c of ps) { const x = p.r[c]; if (!x) continue; assert.ok(D.estados[x[0]] && x[0] !== 'falta' && x[1].length > 7, p.id + c); assert.ok(x[3].length && x[3].every(f => /^https?:\/\//.test(f[1])), p.id + c); }
  ps.forEach(c => { assert.ok(h.includes(`id="p-${c}"`), c); assert.ok(D.preguntas.some(p => p.r[c]), c); }); for (const m of h.matchAll(/href="#([^"]+)"/g)) assert.ok(h.includes(`id="${m[1].replace('/', '-')}"`), m[1]);
  assert.ok(h.includes('Por revisar') && !/undefined|cuatro países/.test(h)); assert.equal(leer('pages/clio-transparencia.html'), h); assert.equal(leer('public/pages/clio-transparencia.html'), h);
  const q = new Set(JSON.parse(leer('tools/i18n/fuentes/clio.json'))); assert.deepEqual(textos().filter(t => !q.has(t)), []);
});
test('las fuentes: la página sale de las listas que usa Clío, y los totales también', () => {
  const Fu = require(R + '/tools/clio/fuentes'), L = require(R + '/assets/js/clio-paises'), h = Fu.pagina(), Pe = require(S + 'periodista');
  assert.deepEqual([...Fu.IDS].sort(), ['CL', ...Pq.IDS].sort()); for (const f of ['', 'public/']) { assert.equal(leer(f + 'pages/clio-fuentes.html'), h); assert.equal(leer(f + 'assets/js/clio-cuantas.js'), Fu.cuantas()); }
  for (const i of Fu.IDS) { const x = i === 'CL' ? { oficiales: Pe.OFICIALES, estudios: Pe.ESTUDIOS } : Pq.de(i); for (const d of [...Object.keys(x.oficiales), ...Object.keys(x.estudios), ...(x.prensa || [])]) assert.ok([...Fu.F[i].oficiales, ...Fu.F[i].estudios, ...Fu.F[i].ong, ...Fu.F[i].prensa].some(y => y[1] === d), i + d); assert.ok(h.includes(`id="f-${i.toLowerCase()}"`)); }
  // Solo figura «en vivo» lo que respondió desde el sitio: Ecuador y los proyectos de Perú siguen sin comprobar.
  assert.doesNotMatch(JSON.stringify([Fu.F.EC.vivo, Fu.F.PE.vivo, Fu.F.DO.vivo, Fu.F.VE.vivo]), /Contratos|Proyectos/); assert.match(h, /Más fuentes no es mejor país/); assert.doesNotMatch(h, /undefined|gmail/);
  const q = new Set(JSON.parse(leer('tools/i18n/fuentes/clio.json'))); assert.deepEqual(Fu.textos().filter(t => !q.has(t)), []); assert.match(leer('public/sitemap.xml'), /clio-fuentes/); assert.equal(L.LUGARES.length, 3);
});

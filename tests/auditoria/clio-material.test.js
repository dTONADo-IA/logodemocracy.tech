// Clío: leer un enlace, documentos propios y mapa de ideas. Sin red, IA ni base de datos.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..', '..'), leer = p => fs.readFileSync(path.join(RAIZ, p), 'utf8');
const E = require('../../logodemocracy-api/src/services/clio/enlace');

test('solo se abren direcciones públicas de internet', () => {
  for (const u of ['', 'ftp://a.cl/x', 'http://localhost/x', 'http://127.0.0.1/', 'http://2130706433/', 'http://0x7f.1/', 'https://[::1]/', 'https://[::ffff:10.0.0.1]/', 'http://169.254.169.254/latest', 'https://u:p@diario.cl/', 'https://diario.cl:8080/', 'https://servidor.internal/', 'https://nas.local/', 'http://intranet/', 'file:///etc/passwd'])
    assert.throws(() => E._direccion(u), { codigo: 'url' }, u);
  assert.equal(E._direccion(' https://www.diario.cl/nota?a=1#x ').href, 'https://www.diario.cl/nota?a=1');
  for (const ip of ['10.1.2.3', '127.0.0.1', '169.254.169.254', '172.20.0.1', '192.168.1.1', '100.64.0.1', '0.0.0.0', '::1', '::ffff:127.0.0.1', 'fd00::1', 'fe80::1', '64:ff9b::a00:1', '2002:7f00:1::', 'no']) assert.equal(E._ipPublica(ip), false, ip);
  for (const ip of ['200.1.2.3', '8.8.8.8', '2606:4700::1111']) assert.equal(E._ipPublica(ip), true, ip);
});
test('un nombre que apunta a una red interna no se conecta', async () => {
  const dns = require('dns'), real = dns.lookup;
  try {
    dns.lookup = (h, o, f) => f(null, [{ address: '200.1.2.3', family: 4 }, { address: '10.0.0.5', family: 4 }]);
    await new Promise(ok => E._resolver('x.cl', { all: true }, e => { assert.equal(e.codigo, 'url'); ok(); }));
    dns.lookup = (h, o, f) => f(null, [{ address: '200.1.2.3', family: 4 }]);
    await new Promise(ok => E._resolver('x.cl', {}, (e, ip, v) => { assert.deepEqual([e, ip, v], [null, '200.1.2.3', 4]); ok(); }));
  } finally { dns.lookup = real; }
});
test('respeta robots.txt', () => {
  const r = 'User-agent: *\nDisallow: /api/\nDisallow: /*.php$\nAllow: /api/publico\n\nUser-agent: OtroBot\nDisallow: /';
  assert.deepEqual(['/nota', '/api/x', '/api/publico/1', '/a/b.php', '/a/b.php?x=1'].map(p => E._permite(r, p)), [true, false, true, false, true]);
  assert.equal(E._permite('User-agent: LogoDemocracy-Clio\nDisallow: /', '/nota'), false);
  assert.equal(E._permite('', '/nota'), true);
  assert.equal(E._permite('User-agent: *\nDisallow:', '/nota'), true);
});
test('de la página salen título, fecha y párrafos literales, sin menús ni programas', () => {
  const p = E._leerHtml(`<html><head><title>Diario | x</title><meta property="og:title" content="Aguas &amp; ríos"><meta property="og:site_name" content="Diario"><meta property="article:published_time" content="2026-03-05T10:00:00-03:00"></head><body><nav><p>Un menú largo que no debe aparecer en el texto.</p></nav><script>var a="<p>Un texto dentro de un programa que no va</p>"</script>
    <article><h1>Otro</h1><p>El informe midi&oacute; residuos en <b>doce</b> puntos del r&iacute;o durante el verano.</p><!-- <p>Un comentario que tampoco debe aparecer aquí.</p> --><p>${'La autoridad no ha publicado los controles. '.repeat(12)}</p></article><footer><p>Un pie de página que tampoco debe aparecer aquí.</p></footer></body>`);
  assert.deepEqual([p.titulo, p.sitio, p.fecha], ['Aguas & ríos', 'Diario', '2026-03-05']);
  assert.equal(p.parrafos[0], 'El informe midió residuos en doce puntos del río durante el verano.'); assert.equal(p.parrafos.length, 2);
});
test('una página hecha para trabar al lector no lo traba', () => {
  // Un teléfono ocupado puede tardar más sin que nada esté mal: si pasa de 3 segundos, se mira si el tiempo crece en proporción al tamaño (4 veces más página, no 16 veces más tiempo).
  const mide = (s, n) => { const x = s.repeat(Math.floor(n / s.length)); let m = Infinity; for (let i = 0; i < 3 && m >= 50; i++) { const t = Date.now(); E._leerHtml(x); m = Math.min(m, Date.now() - t); } return m; };
  for (const s of ['<', '<script>', '<p ', '<!--', '<meta content="', '<nav>', '&#']) { const t = Date.now(); E._leerHtml(s.repeat(Math.floor(1500000 / s.length))); if (Date.now() - t >= 3000) assert.ok(mide(s, 1500000) < 10 * Math.max(50, mide(s, 375000)), s); }
});
test('lo de un documento propio no va a la IA sin permiso ni a los titulares', () => {
  const fuente = leer('logodemocracy-api/src/services/clio/analisis.js');
  assert.match(fuente, /n\.origen === 'documento' \? conDocs === true : esUrl/);
  assert.match(fuente, /async function titulares\(inv, evitar\) \{\n  const hechos = hechosDe\(inv\)/);
  assert.match(leer('logodemocracy-api/src/routes/clioRoutes.js'), /b\.documentos === true/);
});
test('los textos están en los 12 idiomas y nada del documento se sube', () => {
  const js = leer('assets/js/clio-material.js'), srv = leer('logodemocracy-api/src/services/clio/enlace.js');
  const avisos = [...js.matchAll(/aviso\('([^']+)'\)/g)].map(m => m[1]).concat([...srv.matchAll(/falla\('\w+', '([^']+)'\)/g)].map(m => m[1]), ['Agregar un enlace o un documento', 'Mapa', 'Falta otra fuente', 'Guardar las citas elegidas: {0}', 'Incluir también las citas de mis documentos: se enviarán a la IA']);
  assert.ok(avisos.length > 14);
  for (const l of ['en', 'pt', 'fr', 'de', 'it', 'ru', 'zh', 'ja', 'ar', 'hi', 'sw', 'zu']) { const d = JSON.parse(leer(`assets/i18n/${l}/clio.json`)); for (const t of avisos) assert.ok(d[t], l + ': ' + t); }
  assert.equal((js.match(/api\(/g) || []).length, 1, 'la única llamada es la del enlace'); assert.doesNotMatch(js, /fetch\(|FormData|sendBeacon/);
});

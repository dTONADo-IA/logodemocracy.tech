/* Clío · «¿Cuánto te deja saber tu país?» (31 de diciembre de 2026)
   Las respuestas viven en transparencia.json. Para corregir una, se cambia ahí, con su fuente, y se corre:
     node tools/clio/transparencia.js            escribe pages/clio-transparencia.html
     node tools/clio/transparencia.js enlaces    abre cada fuente y dice cuáles no responden
   Reglas: sin nota ni ranking, la misma vara para los cuatro países, y «sin comprobar» no es «lo ocultan». */
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), D = JSON.parse(fs.readFileSync(path.join(__dirname, 'transparencia.json'), 'utf8'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const E = D.estados, MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' '), [y, m, d] = D.revisado.split('-').map(Number), dia = `${d} de ${MES[m - 1]} de ${y}`;
const marca = (e, corta) => `<span class="ct-m ct-m--${e}"><span aria-hidden="true">${E[e][0]}</span><span class="${corta ? 'ct-larga' : ''}">${E[e][1]}</span></span>`;
function pagina() {
  const tabla = `<table class="ct-tabla"><caption>Resumen. Toca una pregunta para leer el detalle.</caption><thead><tr><th scope="col">¿Puedo saber…</th>${D.paises.map(p => `<th scope="col"><abbr title="${p[1]}">${p[0].toUpperCase()}</abbr><span class="ct-larga">${p[1]}</span></th>`).join('')}</tr></thead><tbody>${D.preguntas.map(p => `
      <tr><th scope="row"><a href="#${p.id}">${esc(p.q)}</a></th>${D.paises.map(([c]) => `<td>${marca(p.r[c][0], true)}</td>`).join('')}</tr>`).join('')}
    </tbody></table>`;
  const secciones = D.preguntas.map(p => `
  <section class="ap-w ct-p" id="${p.id}" tabindex="-1">
    <h2>${esc(p.q)}</h2>${p.nota ? `<p>${esc(p.nota)}</p>` : ''}
    <div class="ct-paises">${D.paises.map(([c, n]) => { const [e, si, pero, f] = p.r[c]; return `
      <article><h3>${n}</h3>${marca(e)}<p>${esc(si)}</p>${pero ? `<p class="ct-pero">${esc(pero)}</p>` : ''}<ul>${f.map(x => `<li><a href="${esc(x[1])}" target="_blank" rel="noopener" data-no-i18n>${esc(x[0])}</a></li>`).join('')}</ul></article>`; }).join('')}
    </div>
  </section>`).join('');
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>¿Cuánto te deja saber tu país? | Clío</title>
  <meta name="description" content="Qué información pública puede revisar cualquier persona en Chile, Argentina, España y Brasil. Ocho preguntas, con su fuente oficial.">
  <link rel="canonical" href="https://www.logodemocracy.tech/pages/clio-transparencia.html">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700..800&family=Instrument+Sans:ital,wght@0,400..700;1,400..700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/css/themes.css?v=20261226">
  <link rel="stylesheet" href="/assets/css/apoya.css?v=1">
  <link rel="stylesheet" href="/assets/css/clio-transparencia.css?v=2">
  <script src="/assets/js/platform/datosCuenta.js?v=1"></script>
  <script src="/assets/js/theme.js?v=20261216_231207"></script>
  <meta name="ld-i18n" content="common,clio">
  <script src="/assets/js/i18n.js?v=20261223" defer></script>
  <script src="/assets/js/platform/modulos.js?v=20261226"></script>
  <script src="/assets/js/platform/ui/Pie.js?v=2" defer></script>
</head>
<body class="ct">
<!-- Se escribe con tools/clio/transparencia.js. Las respuestas se cambian en transparencia.json, no aquí. -->
<header class="ap-top"><a href="/pages/clio.html" data-no-i18n>← Clío</a><div class="lg-menu" data-lang-switch></div></header>
<main data-i18n-partes>
  <div class="ap-hero"><div class="ap-w">
    <h1>¿Cuánto te deja saber tu país?</h1>
    <p>Para opinar y decidir hay que poder mirar. Buscamos la respuesta a ocho preguntas en Chile, Argentina, España y Brasil, como lo haría cualquier persona.</p>
  </div></div>

  <section class="ap-w" id="resumen">
    ${tabla}
    <dl class="ct-clave">${Object.keys(E).map(e => `<div><dt>${marca(e)}</dt><dd>${E[e][2]}</dd></div>`).join('')}</dl>
    <p>No hay nota ni ranking. Cada país se organiza distinto y ocho preguntas no alcanzan para decir cuál es más transparente. Revisado el ${dia}. Miramos solo el nivel nacional.</p>
  </section>
${secciones}

  <section class="ap-w" id="como">
    <h2>Cómo lo revisamos</h2>
    <p>Buscamos cada respuesta en sitios oficiales y leyes. Abrimos los que pudimos. Cuando un sitio no nos dejó entrar, lo decimos y no sacamos conclusiones: a ti puede funcionarte.</p>
    <p>Usamos la misma vara con los cuatro países, Chile incluido.</p>
  </section>

  <section class="ap-regla" id="corregir"><div class="ap-w">
    <h2>¿Algo está mal o cambió?</h2>
    <p>Cualquier persona o institución puede pedir una corrección. Escríbenos con el enlace a la fuente. Si tienes razón, lo cambiamos y ponemos la nueva fecha de revisión.</p>
    <p><a class="ap-btn" href="mailto:contacto@logodemocracy.tech?subject=Correcci%C3%B3n%3A%20cu%C3%A1nto%20te%20deja%20saber%20tu%20pa%C3%ADs">Pedir una corrección</a></p>
  </div></section>

  <section class="ap-w" id="usar">
    <h2>Ahora úsalo</h2>
    <p>Clío busca en varias de estas fuentes por ti y te ayuda a revisar si las piezas calzan. En Chile es donde más alcanza. Argentina, España y Brasil están en prueba.</p>
    <p><a class="ap-btn pri" href="/pages/clio.html">Investigar con Clío</a></p>
  </section>
</main>
<footer id="ldPie" class="ld-pie"></footer>
</body>
</html>
`;
}
async function enlaces() {
  const l = new Map(); D.preguntas.forEach(p => D.paises.forEach(([c, n]) => p.r[c][3].forEach(([t, u]) => l.set(u, n + ' · ' + t)))); let mal = 0;
  await Promise.all([...l].map(async ([u, t]) => { let r; try { const x = await fetch(u, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'Mozilla/5.0 (Android) LogoDemocracy-Clio' } }); r = x.status; if (x.body) await x.body.cancel(); } catch (e) { r = 'sin respuesta'; } if (r !== 200) { mal++; console.log(`  ✗ ${t}: ${r} · ${u}`); } }));
  console.log(`Fuentes que respondieron: ${l.size - mal} de ${l.size}. Una que falla puede estar rechazando consultas automáticas: ábrela en el navegador antes de cambiarla.`);
}
// Los textos de la página, para la lista de traducción (tools/i18n/fuentes/clio.json).
function textos() { const h = pagina(), l = new Set(); for (const m of h.slice(h.indexOf('<main'), h.indexOf('</main>')).matchAll(/<(h1|h2|h3|p|dd|caption|th|a|span)\b[^>]*>([^<]{2,})<\/\1>/g)) if (!/data-no-i18n|aria-hidden/.test(m[0]) && /\p{L}{2}/u.test(m[2]) && !/^(CL|AR|ES|BR)$/.test(m[2])) l.add(m[2].replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim()); return [...l]; }
module.exports = { D, pagina, textos };
if (require.main === module) { if (process.argv[2] === 'enlaces') enlaces(); else fs.writeFileSync(path.join(R, 'pages/clio-transparencia.html'), pagina()); }

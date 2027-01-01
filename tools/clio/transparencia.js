/* Clío · «¿Cuánto te deja saber tu país?» (31 de diciembre de 2026)
   Las respuestas viven en transparencia.json. Para corregir una, se cambia ahí, con su fuente, y se corre:
     node tools/clio/transparencia.js            escribe pages/clio-transparencia.html
     node tools/clio/transparencia.js enlaces    abre cada fuente y dice cuáles no responden
   Reglas: sin nota ni ranking, la misma vara para todos, y «sin comprobar» no es «lo ocultan». */
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), D = JSON.parse(fs.readFileSync(path.join(__dirname, 'transparencia.json'), 'utf8'));
D.lugares = require('../../assets/js/clio-paises').LUGARES.map(c => [c[0], c[1], c[2].map(r => [r[0], r[1], r[2].map(x => x.toLowerCase())])]);   // los mismos de toda Clío
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const E = D.estados, MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' '), [y, m, d] = D.revisado.split('-').map(Number), dia = `${d} de ${MES[m - 1]} de ${y}`;
const marca = (e, corta) => `<span class="ct-m ct-m--${e}"><span aria-hidden="true">${E[e][0]}</span><span class="${corta ? 'ct-larga' : ''}">${E[e][1]}</span></span>`;
/* Una pantalla a la vez, hacia el lado, como el resto de Clío (assets/js/clio-lado.js y clio-pasos.js). Sin JavaScript se ven todas, una bajo la otra. */
// Lo que falta investigar de un país no se escribe: aparece como «Por revisar».
const nombre = Object.fromEntries(D.paises), resp = (p, c) => p.r[c] || ['falta'], ORDEN = ['facil', 'cuesta', 'plazo', 'no', 'nose', 'falta'], regionDe = c => { for (const [, , rs] of D.lugares) for (const r of rs) if (r[2].includes(c)) return r; };
const P = c => `<a href="#p-${c}">${nombre[c]}</a>`;
function pagina() {
  const N = D.preguntas.length, barra = (atras, sigue) => `<div class="pe-barra cp-barra" role="region" aria-label="Avanzar o volver">${atras ? `<a class="clio-btn cp-atras" href="#${atras}" aria-label="Atrás">←</a>` : ''}${sigue}</div>`;
  const sig = (id, t) => `<a class="clio-btn clio-btn--primary" href="#${id}"><span>${esc(t)}</span><span aria-hidden="true">→</span></a>`;
  const donde = i => `<p class="ct-va"><span>Pregunta</span> <b data-no-i18n>${i + 1}</b> <span>de</span> <span data-no-i18n>${N}</span></p><ol class="ct-pasos" aria-hidden="true">${D.preguntas.map((x, k) => `<li${k < i ? ' class="ya"' : k === i ? ' class="aqui"' : ''}></li>`).join('')}</ol>`;
  // Continente, región y países. Una región con varios países se puede comparar.
  const lugares = D.lugares.map(([id, n, rs]) => `
    <section class="ct-cont"><h3>${n}</h3>${rs.map(([r, rn, cs]) => `<div class="ct-reg"><h4>${rn}</h4><ul class="ct-paises">${cs.map(c => `<li>${P(c)}</li>`).join('')}</ul>${cs.length > 1 ? `<p><a class="clio-btn" href="#r-${r}"><span>Comparar esta región</span><span aria-hidden="true">→</span></a></p>` : ''}</div>`).join('')}</section>`).join('');
  // El cuadro de una región: por cada pregunta, los países juntos según su marca. Cabe en un teléfono con cualquier cantidad de países.
  const regiones = D.lugares.flatMap(([, , rs]) => rs).filter(r => r[2].length > 1).map(([r, rn, cs]) => `
  <section class="ct-l" id="r-${r}" data-l><div class="ct-w">
    <h2 tabindex="-1">${rn}</h2>
    <div class="cp-c" data-cp="r-${r}"><div class="cp-cab"><button type="button" class="cp-f" data-cp-va="-1" aria-label="Ver la anterior">←</button><p><span>Pregunta</span> <b data-no-i18n>1</b> <span>de</span> <span data-no-i18n>${N}</span></p><button type="button" class="cp-f" data-cp-va="1" aria-label="Ver la siguiente">→</button></div>
      <div class="cp-v" tabindex="0" role="group" aria-label="Desliza hacia el lado para ver las demás preguntas"><ol class="cp-l">${D.preguntas.map(p => `
        <li id="r-${r}-${p.id}"><article><h3>${esc(p.q)}</h3><dl class="ct-cuadro">${ORDEN.map(e => [e, cs.filter(c => resp(p, c)[0] === e)]).filter(x => x[1].length).map(([e, l]) => `<div><dt>${marca(e)}</dt><dd>${l.map(c => (e === 'falta' ? `<span>${nombre[c]}</span>` : `<a href="#p-${c}/${p.id}">${nombre[c]}</a>`)).join(' ')}</dd></div>`).join('')}</dl></article></li>`).join('')}
      </ol></div></div>
    ${barra('lugares', sig(D.preguntas[0].id, 'Ver por pregunta'))}
  </div></section>`).join('');
  const paises = D.paises.map(([c, n]) => { const hay = D.preguntas.filter(p => p.r[c]), no = D.preguntas.filter(p => !p.r[c]), R = regionDe(c); return `
  <section class="ct-l" id="p-${c}" data-l><div class="ct-w">
    <p class="ct-va">${R[1]}</p>
    <h2 tabindex="-1">${n}</h2>
    <div class="cp-c" data-cp="p-${c}"><div class="cp-cab"><button type="button" class="cp-f" data-cp-va="-1" aria-label="Ver la anterior">←</button><p><span>Respuesta</span> <b data-no-i18n>1</b> <span>de</span> <span data-no-i18n>${hay.length}</span></p><button type="button" class="cp-f" data-cp-va="1" aria-label="Ver la siguiente">→</button></div>
      <div class="cp-v" tabindex="0" role="group" aria-label="Desliza hacia el lado para ver las demás respuestas"><ol class="cp-l">${hay.map(p => { const [e, si, pero, f] = p.r[c]; return `
        <li id="p-${c}-${p.id}"><article><h3>${esc(p.q)}</h3>${marca(e)}<p>${esc(si)}</p>${pero ? `<p class="ct-pero">${esc(pero)}</p>` : ''}<ul>${f.map(x => `<li><a href="${esc(x[1])}" target="_blank" rel="noopener" data-no-i18n>${esc(x[0])}</a></li>`).join('')}</ul></article></li>`; }).join('')}
      </ol></div></div>${no.length ? `
    <details class="ct-clave"><summary>Lo que falta revisar de este país</summary><ul class="ct-faltan">${no.map(p => `<li>${esc(p.q)}</li>`).join('')}</ul></details>` : ''}
    <p><a class="clio-btn" href="/pages/clio-fuentes.html#f-${c}">Dónde busca Clío en este país</a></p>
    ${barra(R[2].length > 1 ? 'r-' + R[0] : 'lugares', sig('lugares', 'Ver otro país'))}
  </div></section>`; }).join('');
  const preguntas = D.preguntas.map((p, i) => `
  <section class="ct-l" id="${p.id}" data-l><div class="ct-w">
    ${donde(i)}
    <h2 tabindex="-1">${esc(p.q)}</h2>${p.nota ? `<p class="ct-nota">${esc(p.nota)}</p>` : ''}
    <div class="ct-porreg">${D.lugares.map(([, n, rs]) => `<section class="ct-cont"><h3>${n}</h3>${rs.map(([, rn, cs]) => `<div class="ct-reg"><h4>${rn}</h4><ul class="ct-filas">${cs.map(c => { const e = resp(p, c)[0]; return `<li class="ct-g--${e}">${e === 'falta' ? `<span>${nombre[c]}</span>` : `<a href="#p-${c}/${p.id}">${nombre[c]}</a>`}${marca(e)}</li>`; }).join('')}</ul></div>`).join('')}</section>`).join('')}</div>
    ${barra(i ? D.preguntas[i - 1].id : 'lugares', i < N - 1 ? sig(D.preguntas[i + 1].id, D.preguntas[i + 1].q) : sig('cierre', 'Cómo lo revisamos'))}
  </div></section>`).join('');
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>¿Cuánto te deja saber tu país? | Clío</title>
  <meta name="description" content="Qué información pública puede revisar cualquier persona por continente, región y país. Ocho preguntas, con su fuente.">
  <link rel="canonical" href="https://www.logodemocracy.tech/pages/clio-transparencia.html">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700..800&family=Instrument+Sans:ital,wght@0,400..700;1,400..700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/css/themes.css?v=20261226">
  <link rel="stylesheet" href="/assets/css/clio.css?v=20261226">
  <link rel="stylesheet" href="/assets/css/clio-app.css?v=20270208">
  <link rel="stylesheet" href="/assets/css/clio-transparencia.css?v=5">
  <script src="/assets/js/platform/datosCuenta.js?v=3"></script>
  <script src="/assets/js/theme.js?v=20261216_231207"></script>
  <meta name="ld-i18n" content="common,clio">
  <script src="/assets/js/i18n.js?v=20261223" defer></script>
  <script src="/assets/js/platform/modulos.js?v=20261226"></script>
  <script src="/assets/js/platform/ui/Pie.js?v=2" defer></script>
</head>
<body class="ct">
<!-- Se escribe con tools/clio/transparencia.js. Las respuestas se cambian en transparencia.json, no aquí. -->
<header class="ct-top"><a href="/pages/clio.html" data-no-i18n>← Clío</a><div class="lg-menu" data-lang-switch></div></header>
<main class="ca" data-i18n-partes>
  <section class="ct-l ct-portada" id="portada" data-l><div class="ct-w">
    <h1 tabindex="-1">¿Cuánto te deja saber tu país?</h1>
    <p>Para opinar y decidir hay que poder mirar. Buscamos la respuesta a ocho preguntas en cada país, como lo haría cualquier persona.</p>
    <p>No hay nota ni ranking. Cada país se organiza distinto y ocho preguntas no alcanzan para decir cuál es más transparente.</p>
    <p class="ct-dos"><a class="clio-btn clio-btn--primary" href="#lugares">Ver por continente</a><a class="clio-btn" href="#${D.preguntas[0].id}">Ver por pregunta</a></p>
  </div></section>

  <section class="ct-l" id="lugares" data-l><div class="ct-w">
    <h2 tabindex="-1">Elige un lugar</h2>
    <p>Toca un país para ver sus respuestas, o compara una región completa.</p>${lugares}
    <details class="ct-clave"><summary>Qué significa cada marca</summary><dl>${Object.keys(E).map(e => `<div><dt>${marca(e)}</dt><dd>${E[e][2]}</dd></div>`).join('')}</dl></details>
    ${barra('portada', sig(D.preguntas[0].id, 'Ver por pregunta'))}
  </div></section>
${regiones}
${paises}
${preguntas}

  <section class="ct-l" id="cierre" data-l><div class="ct-w">
    <h2 tabindex="-1">Cómo lo revisamos</h2>
    <p>Buscamos cada respuesta en sitios oficiales y leyes, solo a nivel nacional y con la misma vara para todos los países. Última revisión: ${dia}.</p>
    <p>«Por revisar» quiere decir que todavía no buscamos esa respuesta. Vamos sumando países y respuestas de a poco, cada una con su fuente.</p>
    <p>Cuando un sitio no nos dejó entrar, lo decimos y no sacamos conclusiones: a ti puede funcionarte.</p>
    <h3>¿Algo está mal o cambió?</h3>
    <p>Cualquier persona o institución puede pedir una corrección, con el enlace a su fuente. Si tiene razón, lo cambiamos y ponemos la nueva fecha.</p>
    <p><a class="clio-btn" href="mailto:contacto@logodemocracy.tech?subject=Correcci%C3%B3n%3A%20cu%C3%A1nto%20te%20deja%20saber%20tu%20pa%C3%ADs">Pedir una corrección</a></p>
    ${barra(D.preguntas[N - 1].id, '<a class="clio-btn clio-btn--primary" href="/pages/clio.html">Investigar con Clío</a>')}
  </div></section>
</main>
<footer id="ldPie" class="ld-pie"></footer>
<script src="/assets/js/clio-pasos.js?v=1"></script>
<script src="/assets/js/clio-lado.js?v=3"></script>
</body>
</html>
`;
}
async function enlaces() {
  const l = new Map(); D.preguntas.forEach(p => D.paises.filter(([c]) => p.r[c]).forEach(([c, n]) => p.r[c][3].forEach(([t, u]) => l.set(u, n + ' · ' + t)))); let mal = 0;
  await Promise.all([...l].map(async ([u, t]) => { let r; try { const x = await fetch(u, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'Mozilla/5.0 (Android) LogoDemocracy-Clio' } }); r = x.status; if (x.body) await x.body.cancel(); } catch (e) { r = 'sin respuesta'; } if (r !== 200) { mal++; console.log(`  ✗ ${t}: ${r} · ${u}`); } }));
  console.log(`Fuentes que respondieron: ${l.size - mal} de ${l.size}. Una que falla puede estar rechazando consultas automáticas: ábrela en el navegador antes de cambiarla.`);
}
// Los textos de la página, para la lista de traducción (tools/i18n/fuentes/clio.json).
function textos() { const h = pagina(), l = new Set(); for (const m of h.slice(h.indexOf('<main'), h.indexOf('</main>')).matchAll(/<(h1|h2|h3|h4|p|dd|summary|th|a|span|li)\b[^>]*>([^<]{2,})<\/\1>/g)) if (!/data-no-i18n|aria-hidden/.test(m[0]) && /\p{L}{2}/u.test(m[2]) && !/^[←→…]$/.test(m[2])) l.add(m[2].replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim()); return [...l]; }
module.exports = { D, pagina, textos };
if (require.main === module) { if (process.argv[2] === 'enlaces') enlaces(); else fs.writeFileSync(path.join(R, 'pages/clio-transparencia.html'), pagina()); }

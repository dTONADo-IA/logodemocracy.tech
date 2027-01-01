/* Clío · «Las fuentes de Clío, país por país» (1 de enero de 2027)
   Las listas son las mismas que usa Clío al buscar: aquí no se escribe ninguna a mano. Al cambiar una fuente, se corre:
     node tools/clio/fuentes.js            escribe pages/clio-fuentes.html y los totales de assets/js/clio-cuantas.js
   Reglas: una fuente es un sitio donde Clío busca. Se cuenta una vez por país, y una sola vez en el total. */
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), P = require('../../assets/js/clio-paquetes'), L = require('../../assets/js/clio-paises'), S = '../../logodemocracy-api/src/services/clio/', A = require('../../assets/js/clio-alcance');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), REVISADO = '1 de enero de 2027';
// Registros que Clío consulta en vivo. Solo los que ya respondieron desde el sitio publicado.
const VIVO = {
  CL: [['Registro de lobby (InfoLobby)', 'https://www.infolobby.cl'], ['Presupuesto Abierto', 'https://presupuestoabierto.gob.cl'], ['Cámara, Senado y Biblioteca del Congreso', 'https://www.bcn.cl'], ['Catastro de Campamentos', 'https://www.minvu.gob.cl'], ['mindicador.cl, con datos del Banco Central', 'https://mindicador.cl'], ['Instituto Nacional de Estadísticas', 'https://www.ine.gob.cl'], ['Sanciones ambientales (SNIFA)', 'https://snifa.sma.gob.cl']],
  AR: [['Desempleo: INDEC, a través de Datos Argentina', 'https://datos.gob.ar']], ES: [['Desempleo: Instituto Nacional de Estadística', 'https://www.ine.es']],
  BR: [['Contratos: Portal Nacional de Contratações Públicas', 'https://pncp.gov.br'], ['Desempleo: Banco Central do Brasil', 'https://www.bcb.gov.br']],
  CO: [['Contratos: SECOP II', 'https://www.datos.gov.co'], ['Desempleo: Banco Mundial', 'https://datos.bancomundial.org']], PY: [['Contratos: Dirección Nacional de Contrataciones Públicas', 'https://www.contrataciones.gov.py'], ['Proyectos de ley: Congreso Nacional', 'https://datos.congreso.gov.py'], ['Desempleo: Banco Mundial', 'https://datos.bancomundial.org']],
  PE: [['Desempleo: Banco Central de Reserva del Perú', 'https://estadisticas.bcrp.gob.pe']], EC: [['Desempleo: Banco Mundial', 'https://datos.bancomundial.org']], UY: [['Desempleo: Banco Mundial', 'https://datos.bancomundial.org']], DO: [['Desempleo: Banco Mundial', 'https://datos.bancomundial.org']],
  FR: [['Contratos: Boletín de contratos públicos (BOAMP)', 'https://www.boamp.fr'], ['Desempleo: Banco Mundial', 'https://datos.bancomundial.org']],
  US: [['Contratos: USAspending', 'https://www.usaspending.gov'], ['Normas y avisos: Federal Register', 'https://www.federalregister.gov'], ['Desempleo: Banco Mundial', 'https://datos.bancomundial.org']], GB: [['Contratos: Contracts Finder', 'https://www.contractsfinder.service.gov.uk'], ['Proyectos de ley: Parlamento del Reino Unido', 'https://bills.parliament.uk'], ['Desempleo: Banco Mundial', 'https://datos.bancomundial.org']], AU: [['Leyes: Registro Federal de Legislación', 'https://www.legislation.gov.au'], ['Desempleo: Banco Mundial', 'https://datos.bancomundial.org']]
};
function de(id) {
  const pe = require(S + 'periodista'), x = id === 'CL' ? { nombre: 'Chile', oficiales: pe.OFICIALES, estudios: pe.ESTUDIOS, prensa: require(S + 'prensa').MEDIOS_CL } : P.de(id), e = Object.entries(x.estudios);
  const o = Object.entries(x.oficiales).map(([d, y]) => [y[0], d]), es = e.filter(y => y[1][2] !== 'ong').map(([d, y]) => [y[0], d]), ong = e.filter(y => y[1][2] === 'ong').map(([d, y]) => [y[0], d]), ya = new Set([...o, ...es, ...ong].map(y => y[1])), prensa = x.prensa.filter(d => !ya.has(d)).map(d => ['', d]);
  return { id, nombre: x.nombre, vivo: VIVO[id] || [], oficiales: o, estudios: es, ong, prensa, total: o.length + es.length + ong.length + prensa.length };
}
const REGLAS = (() => { const w = {}; new Function('window', fs.readFileSync(path.join(R, 'assets/js/clio-mias.js'), 'utf8'))(w); return w.ClioMias.REGLAS; })();   // las mismas que se ven en «Mis fuentes»
const IDS = L.LUGARES.flatMap(c => c[2]).flatMap(r => r[2]), F = Object.fromEntries(IDS.map(i => [i, de(i)])), UNICAS = new Set(IDS.flatMap(i => [...F[i].oficiales, ...F[i].estudios, ...F[i].ong, ...F[i].prensa].map(y => y[1]))).size;
const CLASES = [['oficiales', 'Sitios oficiales', 'Gobierno, Congreso, tribunales y organismos que controlan.'], ['estudios', 'Universidades y centros de estudio', 'Quienes investigan el tema con método.'], ['ong', 'Organizaciones sociales', 'Estudian y a veces también defienden una causa. Clío lo avisa.'], ['prensa', 'Medios de comunicación', 'Nacionales, regionales y de investigación.']];
function pagina() {
  const barra = (atras, h, t) => `<div class="pe-barra cp-barra" role="region" aria-label="Avanzar o volver"><a class="clio-btn cp-atras" href="#${atras}" aria-label="Atrás">←</a><a class="clio-btn clio-btn--primary" href="${h}"><span>${t}</span><span aria-hidden="true">→</span></a></div>`, n = x => `<b data-no-i18n>${x}</b>`;
  const lugares = L.LUGARES.map(([, c, rs]) => `
    <section class="ct-cont"><h3>${c}</h3>${rs.map(([, rn, cs]) => `<div class="ct-reg"><h4>${rn}</h4><ul class="ct-filas">${cs.map(i => `<li><a href="#f-${i.toLowerCase()}">${F[i].nombre}</a><span class="cf-n">${n(F[i].total)} <span>fuentes</span></span></li>`).join('')}</ul></div>`).join('')}</section>`).join('');
  const lista = (l, t, d) => (l.length ? `
    <details class="cm-lista"><summary>${n(l.length)} <span>${t}</span></summary><p>${d}</p><ul class="cf-l" data-no-i18n>${l.map(([a, b]) => `<li>${a ? esc(a) + ' <small>' + esc(b) + '</small>' : esc(b)}</li>`).join('')}</ul></details>` : '');
  const paises = IDS.map(i => { const f = F[i]; return `
  <section class="ct-l" id="f-${i.toLowerCase()}" data-l><div class="ct-w">
    <p class="ct-va">Fuentes de Clío</p>
    <h2 tabindex="-1">${f.nombre}</h2>
    <p class="cf-total">${n(f.total)} <span>fuentes donde Clío busca</span></p>
    <p>En beta. Estamos revisando que cada sitio responda bien desde Clío.</p>
    ${A.html(i)}${f.vivo.length ? `
    <h3>Registros que consulta en vivo</h3><ul class="cf-v">${f.vivo.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener" data-no-i18n>${esc(t)}</a></li>`).join('')}</ul>` : ''}
    <div class="cf-com" data-com="${i}"></div>
    <h3>Sitios donde busca</h3>${CLASES.map(([k, t, d]) => lista(f[k], t, d)).join('')}
    ${barra('paises', '/pages/clio-transparencia.html#p-' + i.toLowerCase(), 'Cuánto te deja saber este país')}
  </div></section>`; }).join('');
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Las fuentes de Clío, país por país | LogoDemocracy</title>
  <meta name="description" content="Dónde busca Clío en cada país: sitios oficiales, universidades, organizaciones y medios. La lista completa, a la vista.">
  <link rel="canonical" href="https://www.logodemocracy.tech/pages/clio-fuentes.html">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700..800&family=Instrument+Sans:ital,wght@0,400..700;1,400..700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/css/themes.css?v=20261226">
  <link rel="stylesheet" href="/assets/css/clio.css?v=20261226">
  <link rel="stylesheet" href="/assets/css/clio-app.css?v=20270218">
  <link rel="stylesheet" href="/assets/css/clio-transparencia.css?v=5">
  <script src="/assets/js/platform/datosCuenta.js?v=3"></script>
  <script src="/assets/js/theme.js?v=20261216_231207"></script>
  <meta name="ld-i18n" content="common,clio">
  <script src="/assets/js/i18n.js?v=20261223" defer></script>
  <script src="/assets/js/platform/modulos.js?v=20261226"></script>
  <script src="/assets/js/platform/ui/Pie.js?v=2" defer></script>
</head>
<body class="ct">
<!-- Se escribe con tools/clio/fuentes.js, desde las mismas listas que usa Clío. No se edita a mano. -->
<header class="ct-top"><a href="/pages/clio.html" data-no-i18n>← Clío</a><div class="lg-menu" data-lang-switch></div></header>
<main class="ca" data-i18n-partes>
  <section class="ct-l ct-portada" id="portada" data-l><div class="ct-w">
    <h1 tabindex="-1">¿Dónde busca Clío?</h1>
    <p class="cf-gran">${n(UNICAS.toLocaleString('es-CL'))} <span>fuentes en</span> ${n(IDS.length)} <span>países</span></p>
    <p>Aquí está la lista completa y lo que Clío alcanza en cada país. Son las mismas fuentes que usa cuando investigas.</p>
    <p>Clío está en beta en todos los países, también en Chile.</p>
    <p class="ct-dos"><a class="clio-btn clio-btn--primary" href="#paises">Ver país por país</a><a class="clio-btn" href="#cierre">Cómo las usa Clío</a></p>
  </div></section>

  <section class="ct-l" id="paises" data-l><div class="ct-w">
    <h2 tabindex="-1">Elige un país</h2>${lugares}
    ${barra('portada', '#cierre', 'Cómo las usa Clío')}
  </div></section>
${paises}

  <section class="ct-l" id="cierre" data-l><div class="ct-w">
    <h2 tabindex="-1">Cómo usa Clío estas fuentes</h2>
    <ul class="cm-reglas">
      <li><b>Cada tema mira las suyas.</b> <span>En una investigación, Clío no abre todas: elige las que tratan tu tema.</span></li>
      <li><b>Hay un orden.</b> <span>Primero lo oficial, después los estudios y al final las noticias.</span></li>
      <li><b>Distintas miradas.</b> <span>Hay medios y centros de estudio de posiciones distintas. Estar en la lista no significa que siempre tengan razón.</span></li>
      <li><b>No es todo lo que existe.</b> <span>Si Clío no encuentra algo, no significa que no pasó.</span></li>
      <li><b>Más fuentes no es mejor país.</b> <span>El número dice dónde busca Clío, no cuánta información entrega el Estado.</span></li>
    </ul>
    <h3>Cómo se suma una fuente para todos</h3>
    <p>Cualquier persona con cuenta puede agregar las suyas y proponer las oficiales y de investigación. Una persona del equipo las revisa con estas reglas:</p>
    <ul>${REGLAS.map(r => `<li>${r}</li>`).join('')}</ul>
    <p>No se decide por cantidad de votos, para que un grupo organizado no pueda sumar propaganda. La prensa queda en la lista de cada persona.</p>
    <p><a class="clio-btn" href="/pages/clio.html#mis-fuentes">Agregar mis fuentes</a></p>
    <p class="cf-pie">Una fuente es un sitio donde Clío busca. Los que sirven para varios países se cuentan una sola vez en el total. Lista del ${REVISADO}.</p>
    <p><a class="clio-btn" href="mailto:contacto@logodemocracy.tech?subject=Una%20fuente%20para%20Cl%C3%ADo">Proponer o corregir una fuente</a></p>
    ${barra('paises', '/pages/clio.html', 'Investigar con Clío')}
  </div></section>
</main>
<footer id="ldPie" class="ld-pie"></footer>
<script src="/assets/js/clio-pasos.js?v=1"></script>
<script src="/assets/js/clio-lado.js?v=3"></script>
<script>
// Lo que propuso la comunidad y fue aprobado, al momento.
(function () { var ya = {}; function ve() { var m = location.hash.match(/^#f-([a-z]{2})$/), p = m && m[1].toUpperCase(), d = p && document.querySelector('[data-com="' + p + '"]'); if (!d || ya[p]) return; ya[p] = 1; fetch('/api/clio/fuentes/comunidad/' + p).then(function (r) { return r.ok ? r.json() : []; }).then(function (l) { if (!l.length) return; var h = document.createElement('h3'), u = document.createElement('ul'); h.textContent = 'Sumadas por la comunidad'; u.className = 'cf-l'; u.setAttribute('data-no-i18n', ''); l.forEach(function (x) { var i = document.createElement('li'); i.textContent = x.nombre + ' (' + x.dominio + ')'; u.appendChild(i); }); d.appendChild(h); d.appendChild(u); }).catch(function () {}); } window.addEventListener('hashchange', ve); ve(); })();
</script>
</body>
</html>
`;
}
const cuantas = () => `/* Clío · Cuántas fuentes tiene cada país. Lo escribe tools/clio/fuentes.js: no se edita a mano. */\nwindow.ClioCuantas = ${JSON.stringify({ total: UNICAS, paises: Object.fromEntries(IDS.map(i => [i, F[i].total])) })};\n`;
function textos() { const h = pagina(), l = new Set(); for (const m of h.slice(h.indexOf('<main'), h.indexOf('</main>')).matchAll(/<(h1|h2|h3|h4|p|b|a|span)\b([^>]*)>([^<]{2,})<\/\1>/g)) if (!/data-no-i18n|aria-hidden/.test(m[2]) && /\p{L}{2}/u.test(m[3])) l.add(m[3].replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim()); return [...l]; }
module.exports = { F, IDS, UNICAS, pagina, cuantas, textos };
if (require.main === module) { fs.writeFileSync(path.join(R, 'pages/clio-fuentes.html'), pagina()); fs.writeFileSync(path.join(R, 'assets/js/clio-cuantas.js'), cuantas()); console.log(UNICAS, IDS.map(i => i + ' ' + F[i].total).join(' · ')); }

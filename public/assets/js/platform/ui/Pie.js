/* El pie de página de toda la plataforma, en un solo lugar. Cada página pone <footer id="ldPie" class="ld-pie"></footer>
   donde va y carga este archivo; nada más. Los textos se traducen con assets/i18n/<idioma>/common.json. */
(function () {
  'use strict';
  var PAGINAS = [['archive-template', 'Academia'], ['sophia', 'Sophia'], ['logos', 'Logos'], ['clio', 'Clío'], ['principia', 'Principia Matemática'], ['en-que-se-parece', '¿En qué se parece?'], ['agora', 'Ágora'], ['rey-filosofo', 'Rey Filósofo']];
  if (!document.querySelector('link[href^="/assets/css/pie.css"]')) { var h = document.createElement('link'); h.rel = 'stylesheet'; h.href = '/assets/css/pie.css?v=2'; document.head.appendChild(h); }
  function poner() {
    var f = document.getElementById('ldPie'); if (!f || f.firstElementChild) return;
    f.innerHTML = '<div class="ld-pie-w"><div><span class="ld-pie-l" data-no-i18n>LOGODEMOCRACY</span><p>Democracia aumentada · Pensamiento colectivo asistido</p><img class="ld-pie-img" src="/assets/marca/logo-pie.webp" width="480" height="500" alt="Logo de LogoDemocracy" loading="lazy" decoding="async"></div>' +
      '<nav aria-label="Ecosistema"><b>Ecosistema</b>' + PAGINAS.map(function (p) { return '<a href="/pages/' + p[0] + '.html">' + p[1] + '</a>'; }).join('') + '</nav>' +
      '<div><b>Contacto</b><a href="mailto:contacto@logodemocracy.tech" data-no-i18n>contacto@logodemocracy.tech</a><a href="/#quienes-somos">Quiénes somos</a><a href="/#tus-datos">Qué pasa con tus datos</a><p>Una plataforma en construcción abierta.</p></div>' +
      '<div class="ld-pie-c"><span data-no-i18n>© 2026 LogoDemocracy</span><span><span>Desarrollado por</span> <a href="https://detonado.cl" target="_blank" rel="noopener" data-no-i18n>detonado.cl</a></span></div></div>';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', poner); else poner();
})();

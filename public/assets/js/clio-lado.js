/* Clío · Una página fija, pantalla por pantalla, hacia el lado (31 de diciembre de 2026)
   Para páginas escritas en HTML, sin servidor: cada <section data-l id="…"> es una pantalla y la dirección dice cuál se ve (#reuniones).
   Los botones son enlaces comunes: funcionan con el botón de volver del teléfono, y sin este archivo la página se lee completa hacia abajo. */
(function () {
  'use strict';
  var main = document.querySelector('main'), L = [].slice.call(document.querySelectorAll('[data-l]')), va = -1;
  if (!main || !L.length) return;
  function busca() { var h = location.hash.slice(1).split('/')[0]; for (var i = 0; i < L.length; i++) if (L[i].id === h) return i; return 0; }
  // «#p-cl/votos»: abre la pantalla de un país en una respuesta.
  function abre() { var h = location.hash.slice(1).split('/'), li = h[1] && document.getElementById(h[0] + '-' + h[1]); if (li) window.ClioPasos.ir(li.id); }
  function ver(primera) {
    var i = busca(), S = L[i], antes = va; if (i === va) return abre(); va = i;
    L.forEach(function (x, k) { x.hidden = k !== i; }); document.body.setAttribute('data-lam', i === 0 ? 'primera' : i === L.length - 1 ? 'ultima' : 'medio');
    abre();
    if (primera) return window.scrollTo(0, 0); window.scrollTo(0, 0); window.ClioPasos.entra(S, i < antes ? -1 : 1); var t = S.querySelector('h1, h2'); if (t) t.focus({ preventScroll: true });
  }
  window.ClioPasos.vigila(main); ver(true); window.addEventListener('load', function () { setTimeout(function () { window.scrollTo(0, 0); }, 0); }); window.addEventListener('hashchange', function () { ver(false); });
  // La primera medida no espera un cambio en la página.
  main.appendChild(document.createComment('listo'));
})();

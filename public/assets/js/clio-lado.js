/* Clío · Una página fija, pantalla por pantalla, hacia el lado (31 de diciembre de 2026)
   Para páginas escritas en HTML, sin servidor: cada <section data-l id="…"> es una pantalla y la dirección dice cuál se ve (#reuniones).
   Los botones son enlaces comunes: funcionan con el botón de volver del teléfono, y sin este archivo la página se lee completa hacia abajo. */
(function () {
  'use strict';
  var main = document.querySelector('main'), L = [].slice.call(document.querySelectorAll('[data-l]')), va = -1, cual = 0;
  if (!main || !L.length) return;
  function busca() { var h = location.hash.slice(1); for (var i = 0; i < L.length; i++) if (L[i].id === h) return i; return 0; }
  // Quien mira un país lo sigue viendo al pasar a la pregunta siguiente.
  function pais(S) { var b = S && S.querySelector('.cp-cab b'), n = b ? parseInt(b.textContent, 10) : 0; return n > 0 ? n - 1 : -1; }
  function ver(primera) {
    var i = busca(), S = L[i], antes = va; if (i === va) return; var p = pais(L[va]); if (p >= 0) cual = p; va = i;
    L.forEach(function (x, k) { x.hidden = k !== i; }); document.body.setAttribute('data-lam', i === 0 ? 'primera' : i === L.length - 1 ? 'ultima' : 'medio');
    var li = S.querySelectorAll('.cp-l > li')[cual]; if (li && cual) window.ClioPasos.ir(li.id);
    if (primera) return; window.scrollTo(0, 0); window.ClioPasos.entra(S, i < antes ? -1 : 1); var t = S.querySelector('h1, h2'); if (t) t.focus({ preventScroll: true });
  }
  window.ClioPasos.vigila(main); ver(true); window.addEventListener('hashchange', function () { ver(false); });
  // La primera medida no espera un cambio en la página.
  main.appendChild(document.createComment('listo'));
})();

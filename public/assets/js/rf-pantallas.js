/* Rey Filósofo: una pantalla con poca información y se avanza hacia el lado.
   RFPantallas.montar(raiz, [html, …], clave): muestra una a la vez. «clave» recuerda en cuál iba mientras la página está abierta. */
(function () {
  'use strict';
  var donde = {};
  function montar(raiz, lista, clave) {
    var n = lista.length, i = Math.min(donde[clave] || 0, n - 1);
    raiz.innerHTML = '<div class="rf-pan"><div class="rf-pan-c" aria-live="polite"></div>' + (n > 1 ?
      '<nav class="rf-pan-nav" aria-label="Pantallas"><button type="button" class="rf2-btn" data-pan="-1">Anterior</button>' +
      '<button type="button" class="rf2-btn" data-pan="1">Siguiente</button>' +
      '<span class="rf-pan-p" aria-hidden="true">' + (n > 8 ? '' : lista.map(function () { return '<i></i>'; }).join('')) + '</span></nav>' : '') + '</div>';
    var caja = raiz.querySelector('.rf-pan'), c = caja.querySelector('.rf-pan-c');
    function ir(k, mover) {
      if (k < 0 || k >= n) return;
      var atras = k < i; i = donde[clave] = k;
      c.innerHTML = '<section class="rf-pan-s' + (mover ? atras ? ' de-izq' : ' de-der' : '') + '">' + lista[k] + '</section>';
      if (n > 8) caja.querySelector('.rf-pan-p').textContent = (k + 1) + ' / ' + n;
      caja.querySelectorAll('.rf-pan-p i').forEach(function (p, j) { p.className = j === k ? 'on' : ''; });
      caja.querySelectorAll('[data-pan]').forEach(function (b) { b.disabled = b.dataset.pan < 0 ? k === 0 : k === n - 1; });
      if (!mover) return;
      var h = c.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
      if (caja.getBoundingClientRect().top < 0) caja.scrollIntoView({ block: 'start' });
    }
    caja.addEventListener('click', function (e) { var b = e.target.closest('[data-pan]'); if (b) ir(i + Number(b.dataset.pan), true); });
    var x0 = null, y0 = 0;
    caja.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    caja.addEventListener('touchend', function (e) {
      if (x0 == null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) ir(i + (dx < 0 ? 1 : -1), true);
    }, { passive: true });
    ir(i, false);
    return ir;
  }
  window.RFPantallas = { montar: montar, ir: function (clave, i) { donde[clave] = i; }, olvidar: function (clave) { delete donde[clave]; } };
})();

/* LogoDemocracy · Inicio: juntar dos piezas, como en Clío.
 * Es un ejemplo inventado y escrito a mano: no llama a la IA. Sin JavaScript se ve todo abierto. */
(function () {
  'use strict';
  var caja = document.getElementById('ixCruce'), btn = document.getElementById('ixCruceBtn'), sale = document.getElementById('ixCruceSale'), fin = document.getElementById('ixCruceFin');
  if (!caja || !btn || !sale || !fin) return;
  sale.hidden = true; btn.hidden = false;
  var filas = [].slice.call(sale.querySelectorAll('.ix-kx-q li')), botones = filas.map(function (li) {
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
    while (li.firstChild) b.appendChild(li.firstChild);
    li.appendChild(b); return b;
  });
  btn.addEventListener('click', function () {
    caja.classList.add('junta'); sale.hidden = false; btn.hidden = true;
    botones[0].focus({ preventScroll: true });
  });
  botones.forEach(function (b) {
    b.addEventListener('click', function () { botones.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); fin.hidden = false; });
  });
})();

/* Clío · Cómo mejora Clío: las sugerencias ya decididas, a la vista de cualquiera. Solo lee; no pide cuenta ni muestra quién sugirió. */
(function () {
  'use strict';
  var L = document.getElementById('mjLista'), P = document.getElementById('mjPais'), C = document.getElementById('mjCuenta'), todas = [];
  function lengua() { return document.documentElement.lang || 'es'; }
  function nombre(p) { try { return new Intl.DisplayNames([lengua()], { type: 'region' }).of(p); } catch (e) { return p; } }
  function fecha(d) { var x = new Date(String(d).slice(0, 10) + 'T12:00:00'); return isNaN(x) ? '' : '<span data-no-i18n>' + x.toLocaleDateString(lengua(), { day: 'numeric', month: 'short', year: 'numeric' }) + '</span>'; }
  function pinta(r) {
    var k = { pendientes: 0, pertinente: 0, no_pertinente: 0 }; Object.keys(r.cuentas).forEach(function (p) { if (!P.value || P.value === p) Object.keys(k).forEach(function (x) { k[x] += r.cuentas[p][x]; }); });
    C.innerHTML = '<b data-no-i18n>' + k.pertinente + '</b> <span>pertinentes</span> · <b data-no-i18n>' + k.no_pertinente + '</b> <span>no pertinentes</span> · <b data-no-i18n>' + k.pendientes + '</b> <span>esperando revisión</span>';
    if (P.options.length === 1) Object.keys(r.cuentas).sort().forEach(function (p) { var o = document.createElement('option'); o.value = p; o.textContent = nombre(p); o.setAttribute('data-no-i18n', ''); P.appendChild(o); });
    L.innerHTML = todas.length ? ClioPasos.carril('mejoras-' + P.value, todas.map(function (s) { return '<li>' + ClioTaller.tarjeta(s, { nombre: nombre, fecha: fecha }) + '</li>'; }), 'Sugerencia') + (r.mas ? '<button type="button" class="clio-btn" id="mjMas">Ver más antiguas</button>' : '') : '<p>Todavía no hay sugerencias decididas. La primera puede ser la tuya.</p>';
  }
  function trae(sigue) {
    if (!sigue) { todas = []; L.innerHTML = '<p>Cargando…</p>'; }
    fetch('/api/clio/taller/publicas?pais=' + P.value + (sigue ? '&antes=' + todas[todas.length - 1].n : '')).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (r) { todas = todas.concat(r.l); pinta(r); }).catch(function () { L.innerHTML = '<p class="pe-nota">Ahora no puedo leer las mejoras. Intenta de nuevo en un rato.</p><button type="button" class="clio-btn" id="mjOtra">Reintentar</button>'; });
  }
  P.addEventListener('change', function () { trae(); }); L.addEventListener('click', function (e) { if (e.target.closest('#mjMas')) trae(true); else if (e.target.closest('#mjOtra')) trae(); });
  ClioPasos.vigila(document.getElementById('caRaiz')); trae();
})();

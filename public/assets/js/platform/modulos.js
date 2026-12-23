/* Aplica en cada página qué módulos están en pausa (panel de control). El cierre real lo hace el servidor:
   aquí se esconden sus entradas y se avisa. La lista de módulos está en modules/modulosSitio.js. */
(function () {
  'use strict';
  var CLAVE = 'ld-modulos', aqui = (location.pathname.match(/\/pages\/([a-z0-9-]+)(?:\.html)?$/) || [])[1] || '';
  function leer(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  var usuario = leer('platform_user'), admin = !!(usuario && usuario.role === 'admin' && localStorage.getItem('platform_token'));
  var hoja = document.createElement('style'); document.head.appendChild(hoja);
  function listo(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }

  function aviso(texto, clase) {
    var d = document.getElementById('ldPausa'); if (d) d.remove();
    var main = document.querySelector('main'); if (!main) return;
    // En línea: algunas páginas fijan el display de main con !important.
    if (clase === 'ld-pausa') main.style.setProperty('display', 'none', 'important'); else main.style.removeProperty('display');
    if (!texto) return;
    d = document.createElement('div'); d.id = 'ldPausa'; d.className = clase; d.setAttribute('role', 'status'); d.setAttribute('data-i18n-partes', ''); d.innerHTML = texto;
    main.parentNode.insertBefore(d, main);
  }
  function aplicar(modulos) {
    var pausados = modulos.filter(function (m) { return !m.activo; }), css = '', propio = null;
    pausados.forEach(function (m) {
      if (m.paginas.indexOf(aqui) >= 0) propio = m;
      if (admin) return;
      css += '[data-modulo~="' + m.id + '"]{display:none!important}';
      if (m.id === 'tutor') css += '.rf-fab{display:none!important}';
      if (!m.cuenta) m.paginas.forEach(function (p) { css += '.pc-list a[href="/pages/' + p + '.html"],.module-nav a[href="/pages/' + p + '.html"],footer a[href="/pages/' + p + '.html"]{display:none!important}'; });
    });
    if (propio && !admin && !propio.cuenta) css += 'main,.sidebar,#mdToggleNav{display:none!important}';
    if (propio && !admin && propio.cuenta) css += '.pnav-item:not([data-view="usuario"]),[data-rf-nav]:not([data-rf-nav="usuario"]){display:none!important}';
    css += '#ldPausa{font:400 17px/1.6 Inter,"IBM Plex Sans",system-ui,sans-serif;color:var(--ld-text,#e6edf3)}#ldPausa.ld-pausa{flex:1;max-width:36rem;margin:12vh auto;padding:0 24px}' +
      '#ldPausa h1{font-family:Fraunces,Georgia,serif;font-size:2rem;line-height:1.2;margin:0 0 .6em}#ldPausa a{color:var(--ld-accent,#3fb950)}' +
      '#ldPausa.ld-pausa-admin{position:fixed;left:16px;bottom:16px;z-index:60;max-width:20rem;padding:12px 16px;border-radius:10px;border:1px solid var(--ld-border,#30363d);background:var(--ld-card,#1c2128);font-size:14px}';
    hoja.textContent = css;
    // Si Rey Filósofo todavía no arranca, el # le dice que abra «Mi cuenta».
    if (propio && !admin && propio.cuenta && !window.ReyFilosofo) { try { history.replaceState(null, '', location.pathname + location.search + '#usuario'); } catch (e) {} }
    listo(function () {
      if (!propio) return aviso('');
      if (admin) return aviso('<span>En pausa: solo lo ven las cuentas administradoras.</span> <a href="/pages/control.html">Panel de control</a>', 'ld-pausa-admin');
      if (propio.cuenta) { if (window.ReyFilosofo) ReyFilosofo.navigateTo('usuario'); return; }
      aviso('<h1>Este módulo está en pausa</h1><p>Vuelve más adelante. Lo que guardaste en tu cuenta no se borra.</p><p><a href="/">Ir al inicio</a></p>', 'ld-pausa');
    });
  }
  // Lo último que se supo se aplica de inmediato, para que nada aparezca y desaparezca.
  var ultimo = null, antes = leer(CLAVE); if (Array.isArray(antes)) { ultimo = antes; aplicar(antes); }
  var listoP = fetch('/api/modulos').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j || !Array.isArray(j.modulos)) return;
    ultimo = j.modulos;
    try { localStorage.setItem(CLAVE, JSON.stringify(j.modulos)); } catch (e) {}
    if (JSON.stringify(antes) !== JSON.stringify(j.modulos)) aplicar(j.modulos);
  }).catch(function () {});
  // Para las funciones nuevas: LDModulos.listo.then(function () { if (LDModulos.activo('id')) … })
  window.LDModulos = { listo: listoP, activo: function (id) { return admin || (ultimo || []).some(function (m) { return m.id === id && m.activo; }); } };

  // Entrada al panel, solo para cuentas administradoras. El servidor vuelve a comprobar el permiso.
  if (admin) listo(function () {
    var l = document.getElementById('pcList'); if (!l) return;
    l.insertAdjacentHTML('beforeend', '<div class="pc-sep" aria-hidden="true"></div><a role="menuitem" href="/pages/control.html">Panel de control</a>');
  });
})();

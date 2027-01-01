/* LogoDemocracy · Academia: la casa de la lectura
 * Cinco espacios:
 *   1. Lecturas de 5 minutos  (la biblioteca de siempre: árbol a la izquierda + documento)
 *   2. Crear mis documentos   (cursos de cinco documentos hechos a tu medida)
 *   3. Biblioteca digital     (libros completos de bibliotecas abiertas, con lector propio)
 *   4. Libros independientes  (los que publicaron sus propios autores; aquí también se sube uno)
 *   5. Leer con tus hijos     (cuentos ilustrados con licencia abierta)
 * El espacio se recuerda en la dirección: #espacio=crear | libros | independientes | ninos
 */
(function () {
  'use strict';

  var ESPACIOS = [
    { id: 'lecturas', titulo: 'Lecturas de 5 minutos', corto: '5 minutos' },
    { id: 'crear', titulo: 'Crear mis documentos', corto: 'Crear' },
    { id: 'libros', titulo: 'Biblioteca digital', corto: 'Biblioteca' },
    { id: 'independientes', titulo: 'Libros independientes', corto: 'Independientes', modulo: 'autores' },
    { id: 'ninos', titulo: 'Leer con tus hijos', corto: 'Con tus hijos' }
  ];
  var main, nav, caja, actual = null, sub = 'cursos';

  function q(sel) { return document.querySelector(sel); }

  function desdeHash() {
    var m = /espacio=([a-z]+)/.exec(location.hash || '');
    return m && ESPACIOS.some(function (e) { return e.id === m[1]; }) ? m[1] : 'lecturas';
  }

  function marcar() {
    nav.querySelectorAll('[data-espacio]').forEach(function (b) {
      var on = b.getAttribute('data-espacio') === actual;
      b.classList.toggle('is-on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }

  function encabezado(t, lead) {
    return '<header class="rf2-head ac-space-head"><div class="view-eyebrow">Academia</div><h1 class="view-title">' + t + '</h1>' +
      (lead ? '<p class="rf2-lead">' + lead + '</p>' : '') + '</header>';
  }

  function pintarCrear() {
    if (sub === 'nuevo') {
      caja.innerHTML = encabezado('Crear un curso nuevo', 'Cuéntale al Rey Filósofo qué quieres aprender. En unos minutos tendrás cinco lecturas breves, escritas a tu medida, para leer aquí en la Academia.') +
        '<p><button type="button" class="ac-space-back" data-sub="cursos">← Volver a mis cursos</button></p>' +
        '<div id="rf-libreria-root"></div>';
      if (window.ReyFilosofoLibreria) window.ReyFilosofoLibreria.mount();
    } else {
      caja.innerHTML = encabezado('Crear mis documentos', 'Arma cursos de cinco documentos breves sobre lo que quieras aprender. Quedan guardados en tu cuenta y los lees aquí, con el Rey Filósofo a mano.') +
        '<div class="rf2-actions rf2-actions--top"><button type="button" class="rf2-btn rf2-btn--primary" data-sub="nuevo">+ Crear un curso nuevo</button></div>' +
        '<div id="rf-biblioteca-root"></div>';
      if (window.ReyFilosofoBiblioteca) window.ReyFilosofoBiblioteca.mount();
    }
  }

  function mostrar(id, desdeUsuario) {
    if (id === actual && !desdeUsuario) return;
    var previo = actual;
    actual = id;
    marcar();
    var lecturas = id === 'lecturas';
    document.body.classList.toggle('ac-en-espacio', !lecturas);
    var welcome = q('#acWelcome'), contenido = q('main.document > .document-content');
    if (welcome) welcome.hidden = !lecturas;
    if (contenido) contenido.hidden = !lecturas;
    caja.parentNode.parentNode.hidden = lecturas;
    if (previo === 'crear' && window.ReyFilosofoLibreria && window.ReyFilosofoLibreria.unmount) window.ReyFilosofoLibreria.unmount();
    if (!lecturas) {
      if (id === 'crear') pintarCrear();
      if (id === 'libros') {
        caja.innerHTML = encabezado('Biblioteca digital', '') + '<div id="ac-libros"></div>';
        if (window.ReyFilosofoLecturas) window.ReyFilosofoLecturas.mount(q('#ac-libros'), { estantes: ['seguir', 'libros'] });
      }
      if (id === 'independientes') {
        caja.innerHTML = encabezado('Libros independientes', 'Libros que sus propios autores comparten gratis.') +
          '<div class="rf2-actions rf2-actions--top"><a class="rf2-btn rf2-btn--primary" href="/pages/autores.html">Publica tu libro</a></div><div id="ac-independientes"></div>';
        if (window.ReyFilosofoLecturas) window.ReyFilosofoLecturas.mount(q('#ac-independientes'), { estantes: ['autores'] });
      }
      if (id === 'ninos') {
        caja.innerHTML = encabezado('Leer con tus hijos', 'Una biblioteca para leerles a los niños desde que son muy chiquititos, incluso antes de que aprendan a leer. Cuentos cortos, con dibujos, para compartir en voz alta.') + '<div id="ac-ninos"></div>';
        if (window.ReyFilosofoLecturas) window.ReyFilosofoLecturas.mount(q('#ac-ninos'), { estantes: ['historias'], ninos: true });
      }
    }
    if (desdeUsuario) {
      var h = lecturas ? '' : '#espacio=' + id;
      if (location.hash !== h) history.replaceState(null, '', location.pathname + location.search + h);
      window.scrollTo(0, 0);
    }
  }

  // Los módulos del Rey Filósofo que ahora viven aquí piden navegar con este nombre.
  if (!window.ReyFilosofo || !window.ReyFilosofo.navigateTo) {
    window.ReyFilosofo = {
      navigateTo: function (v) {
        if (v === 'aprende') { sub = 'nuevo'; mostrar('crear', true); return; }
        if (v === 'biblioteca') { sub = 'cursos'; mostrar('crear', true); return; }
        if (v === 'usuario') {
          if (window.HeaderAuth && typeof HeaderAuth.openLogin === 'function') HeaderAuth.openLogin();
          else location.href = '/pages/rey-filosofo.html#usuario';
        }
      }
    };
  }

  function init() {
    main = q('main.document');
    if (!main) return;
    nav = document.createElement('nav');
    nav.className = 'ac-spaces';
    nav.setAttribute('aria-label', 'Espacios de la Academia');
    nav.innerHTML = ESPACIOS.map(function (e) {
      return '<button type="button" data-espacio="' + e.id + '"' + (e.modulo ? ' data-modulo="' + e.modulo + '"' : '') + '><span class="acs-long">' + e.titulo + '</span><span class="acs-short">' + e.corto + '</span></button>';
    }).join('');
    var wrap = document.createElement('section');
    wrap.className = 'md-main ac-space';
    wrap.hidden = true;
    wrap.innerHTML = '<div class="document-content"><div class="rf2" id="acSpaceBody"></div></div>';
    var cab = q('#acCab') || main; // las pestañas van en la franja del título
    cab.insertBefore(nav, cab.firstChild);
    main.insertBefore(wrap, cab === main ? nav.nextSibling : main.firstChild);
    caja = wrap.querySelector('#acSpaceBody');

    nav.addEventListener('click', function (e) {
      var b = e.target.closest('[data-espacio]');
      if (b) { sub = 'cursos'; mostrar(b.getAttribute('data-espacio'), true); }
    });
    caja.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sub]');
      if (b) { sub = b.getAttribute('data-sub'); pintarCrear(); window.scrollTo(0, 0); }
    });
    // Al abrir un documento de la biblioteca se vuelve a «Lecturas de 5 minutos».
    var arbol = q('#tree');
    if (arbol) arbol.addEventListener('click', function () { if (actual !== 'lecturas') mostrar('lecturas', true); }, true);
    window.addEventListener('hashchange', function () {
      if (/lib=|doc=|file=/.test(location.hash)) mostrar('lecturas', false);
      else mostrar(desdeHash(), false);
    });
    mostrar(/lib=|doc=|file=/.test(location.hash) ? 'lecturas' : desdeHash(), false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

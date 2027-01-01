/* LogoDemocracy · Botón global del Rey Filósofo
 * Un botón redondo, abajo a la derecha, presente en todos los módulos:
 *   - con sesión iniciada muestra la foto de perfil de la persona y un «?»;
 *   - sin sesión muestra solo el «?».
 * Al tocarlo abre al Rey Filósofo (tutor, alter ego de la persona) como un
 * panel lateral a la derecha. En la Academia, con un documento abierto,
 * abre primero el panel para preguntar sobre el texto (fragmento opcional).
 * Una sola línea por página:  <script src="/assets/js/platform/ui/RFTutorDock.js" defer></script>
 */
(function () {
  'use strict';
  if (window.RFTutorDock) return;

  var V = '20270102';
  var MODULOS = {
    'archive-template': { id: 'academia', nombre: 'la Academia', vacio: 'Pregúntame qué leer, cómo funciona la Academia o cualquier idea que te ronde. Si abres un documento, conversamos sobre ese texto.' },
    'lector-libros': { id: 'lectura', nombre: 'el lector de libros', vacio: 'Pregúntame por el libro que estás leyendo: una palabra, un personaje, una idea o el contexto de la época.' },
    'logos': { id: 'logos', nombre: 'Logos', vacio: 'Pregúntame cómo entender mejor un desacuerdo, o por qué Logos te pide reconstruir el argumento del otro.' },
    'sophia': { id: 'sophia', nombre: 'Sophia', vacio: 'Pregúntame cómo leer el análisis de Sophia o cómo mejorar tu razonamiento.' },
    'principia': { id: 'principia', nombre: 'Principia Matemática', vacio: 'Pregúntame por un ejercicio, un concepto o para qué sirve lo que estás calculando.' },
    'en-que-se-parece': { id: 'parecido', nombre: '¿En qué se parece?', vacio: 'Pregúntame cómo encontrar lo que conecta dos ideas distintas.' },
    'clio': { id: 'clio', nombre: 'Clío', vacio: 'Pregúntame cómo empezar una investigación o qué significa un término legislativo.' },
    'clio-caso': { id: 'clio', nombre: 'Clío', vacio: 'Pregúntame por esta investigación: un término, un trámite o qué mirar después.' },
    'agora': { id: 'agora', nombre: 'Ágora', vacio: 'Pregúntame cómo prepararte para conversar con alguien que piensa distinto.' },
    'rey-filosofo': { id: 'rey-filosofo', nombre: 'tu perfil', vacio: 'Pregúntame por tu perfil de aprendizaje: qué significa una observación o cómo seguir avanzando.' }
  };
  var pagina = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
  var modulo = MODULOS[pagina] || { id: 'plataforma', nombre: 'LogoDemocracy', vacio: 'Pregúntame lo que quieras entender mejor.' };

  var fab = null, avatar = { logged: false, src: null, fallback: null, inicial: '' };

  function cargar(src) {
    return new Promise(function (ok, mal) {
      var s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = mal;
      document.head.appendChild(s);
    });
  }
  function estilos() {
    if (document.getElementById('rf-tutor-css')) return;
    var l = document.createElement('link');
    l.id = 'rf-tutor-css'; l.rel = 'stylesheet'; l.href = '/assets/css/rf-tutor.css?v=' + V;
    document.head.appendChild(l);
  }

  function imagenHTML() {
    if (avatar.logged && avatar.src) {
      return '<img class="rf-fab-img" alt="" src="' + avatar.src + '"' + (avatar.fallback ? ' data-fb="' + avatar.fallback + '"' : '') + '>';
    }
    if (avatar.logged && avatar.inicial) return '<span class="rf-fab-ini">' + avatar.inicial.replace(/[<>&"]/g, '') + '</span>';
    return '';
  }

  function pintar() {
    if (!fab) return;
    var conFoto = avatar.logged && (avatar.src || avatar.inicial);
    fab.classList.toggle('rf-fab--foto', !!conFoto);
    fab.innerHTML = '<span class="rf-fab-face">' + imagenHTML() + '</span><span class="rf-fab-q" aria-hidden="true">?</span>';
    var img = fab.querySelector('img');
    if (img) img.onerror = function () {
      var fb = img.getAttribute('data-fb');
      if (fb) { img.removeAttribute('data-fb'); img.src = fb; return; }
      avatar.src = null; pintar();
    };
    // El encabezado del panel usa la misma cara.
    document.querySelectorAll('.rf-dock-avatar').forEach(function (el) {
      el.innerHTML = conFoto ? imagenHTML() : '<span class="rf-fab-ini">?</span>';
    });
  }

  function chat() {
    if (window.ReyFilosofoChat) return Promise.resolve(window.ReyFilosofoChat);
    return cargar('/ReyFilosofoChat.js?v=' + V).then(function () { return window.ReyFilosofoChat; });
  }

  function cartero() { return window.AcademyCartero && document.getElementById('content') ? window.AcademyCartero : null; }
  function docAcademia() {
    try { var a = window.Academy && window.Academy.getCurrentCognitiveAsset && window.Academy.getCurrentCognitiveAsset(); return a && a.asset ? a : null; }
    catch (e) { return null; }
  }

  function abierto() {
    var c = cartero();
    return (window.ReyFilosofoChat && window.ReyFilosofoChat.isOpen && window.ReyFilosofoChat.isOpen()) ||
      !!(c && c.getState && c.getState().open);
  }

  function cerrar() {
    var c = cartero();
    if (c && c.getState && c.getState().open) c.close();
    if (window.ReyFilosofoChat && window.ReyFilosofoChat.isOpen && window.ReyFilosofoChat.isOpen()) window.ReyFilosofoChat.close();
    estado(false);
  }

  // Desde un aviso de Clío: se abre el tutor con esa pregunta ya hecha. La persona la ve escrita, como si la hubiera mandado ella.
  function preguntar(aviso) {
    aviso = String(aviso || '').replace(/\s+/g, ' ').trim(); var texto = aviso ? tr('Clío me avisó esto:') + ' ' + aviso.slice(0, 420).replace(/([^.!?])$/, '$1.') + ' ' + tr('¿Qué significa y cómo lo mejoro?') : tr('Este es el balance de mi investigación. ¿Por dónde me conviene seguir?');
    return chat().then(function (rf) {
      if (!rf) return; var st = rf._getState ? rf._getState() : {}, mio = st.activeAsset && st.activeAsset.metadata && st.activeAsset.metadata.modulo === modulo.id; if (st.isSending) { rf.show(); return; }
      if (!(mio && rf.show())) rf.open(activo()); estado(true); return rf.sendMessage(texto);
    }).catch(function () { alert(tr('El Rey Filósofo no está disponible en este momento. Intenta de nuevo.')); });
  }
  function activo() {
    var clio = window.LDClio && window.LDClio.activo();
    return {
      source: 'plataforma',
      objective: 'acompañar a la persona en ' + modulo.nombre,
      asset: (window.LDLector && window.LDLector.activo()) || clio || { title: document.title, module: modulo.id, page: location.pathname },
      metadata: { originModule: 'plataforma', modulo: modulo.id, emptyText: clio ? 'Pregúntame por lo que tienes en pantalla. Recibo tus piezas, tu conclusión y lo que Clío te avisó, pero no tus documentos.' : modulo.vacio }
    };
  }

  function abrir() {
    // Academia con un documento abierto: primero la pregunta sobre el texto.
    var c = cartero();
    if (c && docAcademia() && !(window.ReyFilosofoChat && window.ReyFilosofoChat._getState && window.ReyFilosofoChat._getState().conversation.length)) {
      c.open(); estado(true); return;
    }
    chat().then(function (rf) {
      if (!rf) return;
      if (rf.show && rf.show()) return;
      rf.open(activo());
    }).catch(function () { alert('El Rey Filósofo no está disponible en este momento. Intenta de nuevo.'); });
  }

  /* el botón lleva data-no-i18n (su avatar no se traduce): sus etiquetas se piden al catálogo común */
  function tr(es) { return window.LDI18N && window.LDI18N.t ? window.LDI18N.t(es) : es; }
  function etiquetar(on) {
    if (!fab) return;
    fab.setAttribute('aria-label', on ? tr('Cerrar') + ': ' + tr('Rey Filósofo') : tr('Preguntarle al Rey Filósofo, tu tutor'));
    fab.title = tr('Rey Filósofo, tu tutor');
  }

  function estado(on) {
    document.body.classList.toggle('rf-dock-abierto', !!on);
    if (fab) {
      fab.setAttribute('aria-expanded', String(!!on));
      etiquetar(!!on);
    }
    if (on) setTimeout(pintar, 0);
  }

  /* mientras el tutor responde: el mismo indicador de espera del resto de la plataforma */
  var desde = null;
  function esperaTutor() {
    var rf = window.ReyFilosofoChat, st = rf && rf._getState ? rf._getState() : null;
    if (!st || !st.isSending) { desde = null; return; }
    desde = desde || Date.now();
    var burbujas = document.querySelectorAll('#rf-messages > div'), b = burbujas.length && burbujas[burbujas.length - 1];
    if (!window.LDEspera || !b || b.querySelector('.ld-espera')) return;
    b.style.animation = 'none';
    var caja = b.firstElementChild; if (!caja) return;
    caja.style.fontStyle = 'normal';
    caja.innerHTML = window.LDEspera.mini('conversar', 'Leyendo tu pregunta y pensando una respuesta…', desde);
  }

  function crear() {
    estilos();
    fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'rf-fab';
    fab.setAttribute('aria-expanded', 'false');
    etiquetar(false);
    document.addEventListener('ld:langchange', function () { etiquetar(abierto()); });
    fab.setAttribute('data-no-i18n', '');
    fab.onclick = function () { if (abierto()) cerrar(); else abrir(); };
    document.body.appendChild(fab);
    if (document.body.classList.contains('lb')) document.body.classList.add('rf-fab-alto');
    pintar();

    window.addEventListener('ld:avatar', function (e) { avatar = e.detail || avatar; pintar(); });
    window.addEventListener('rf:panel', function (e) { estado(e.detail && e.detail.open); setTimeout(esperaTutor, 0); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && abierto()) cerrar(); });
    // El panel de preguntas de la Academia se cierra con sus propios botones.
    var c0 = document.getElementById('academy-cartero');
    var obs = new MutationObserver(function () {
      var c = cartero();
      if (c && c.getState) estado(c.getState().open || (window.ReyFilosofoChat && window.ReyFilosofoChat.isOpen && window.ReyFilosofoChat.isOpen()));
    });
    function observar() {
      var el = document.getElementById('academy-cartero');
      if (el) obs.observe(el, { attributes: true, attributeFilter: ['style'] });
    }
    if (c0) observar(); else window.addEventListener('load', function () { setTimeout(observar, 300); });

    if (!window.LDInsignias) cargar('/assets/js/platform/insignias.js?v=20261231h').catch(function () { /* sin insignias */ });
    if (window.LDAvatar) { avatar = window.LDAvatar.actual(); pintar(); window.LDAvatar.refrescar(); }
    else cargar('/assets/js/platform/identity/SidebarAvatar.js?v=' + V).catch(function () { /* sin foto */ });
  }

  window.RFTutorDock = { abrir: abrir, cerrar: cerrar, preguntar: preguntar };
  document.addEventListener('click', function (ev) { var b = ev.target.closest && ev.target.closest('[data-rf-pide]'); if (b) { ev.preventDefault(); preguntar(b.getAttribute('data-rf-pide')); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', crear);
  else crear();
})();

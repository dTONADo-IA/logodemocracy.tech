/* Avatar único de identidad para todos los sidebars de LogoDemocracy. */
(function () {
  'use strict';

  function loadScript(src) {
    window.__ldAvatarScriptPromises = window.__ldAvatarScriptPromises || {};
    if (window.__ldAvatarScriptPromises[src]) return window.__ldAvatarScriptPromises[src];

    window.__ldAvatarScriptPromises[src] = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.onload = function () {
        resolve();
      };
      script.onerror = function () {
        delete window.__ldAvatarScriptPromises[src];
        reject(new Error('No se pudo cargar ' + src));
      };
      script.src = src;
      document.head.appendChild(script);
    });
    return window.__ldAvatarScriptPromises[src];
  }

  function badge() { return document.querySelector('.module-badge'); }

  function restoreLetter(node) {
    if (!node) return;
    node.classList.remove('module-badge--avatar');
    node.textContent = node.dataset.originalLetter || '';
    node.removeAttribute('data-avatar-key');
  }

  var PHOTO_IDS = {"bosque":10, "montana":29, "rio":28, "valle":62, "colinas":46, "costa":16, "nube":38, "gotas":41, "cactus":35, "pinas":80, "flores":82, "uvas":75, "libro":24, "faro":58, "puerta":78, "cafe":63};
  var LEGACY_GALLERY = ['fox','owl','cat','dog','wolf','bear','rabbit','turtle','octopus','whale','butterfly','leaf'];

  // Calcula la imagen del avatar sin tocar el DOM (la usa también el botón del Rey Filósofo).
  function fuente(info) {
    var avatar = info && info.avatar;
    var legacyId = info && info.avatar_id;
    var src = null, fallback = null;
    if (avatar && avatar.kind === 'upload' && info.avatar_url) src = info.avatar_url;
    else if (avatar && avatar.kind === 'preset' && avatar.value) {
      src = LEGACY_GALLERY.indexOf(avatar.value) !== -1
        ? '/assets/avatares/gallery/' + encodeURIComponent(avatar.value) + '.svg'
        : '/assets/avatares/fotos/' + encodeURIComponent(avatar.value) + '.jpg';
      if (PHOTO_IDS[avatar.value]) fallback = 'https://picsum.photos/id/' + PHOTO_IDS[avatar.value] + '/256/256.jpg';
    } else if (legacyId) src = '/assets/avatares/' + encodeURIComponent(legacyId) + '.svg';
    var nombre = info && (info.display_name || info.name);
    return { src: src, fallback: fallback, inicial: nombre ? String(nombre).trim().charAt(0).toUpperCase() : '' };
  }

  var ultimo = { logged: false, src: null, fallback: null, inicial: '' };
  function avisar(logged, info) {
    var f = logged ? fuente(info || {}) : { src: null, fallback: null, inicial: '' };
    ultimo = { logged: !!logged, src: f.src, fallback: f.fallback, inicial: f.inicial };
    try { window.dispatchEvent(new CustomEvent('ld:avatar', { detail: ultimo })); } catch (e) { /* sin CustomEvent */ }
  }
  window.LDAvatar = { actual: function () { return ultimo; }, refrescar: function () { return refresh(); } };

  function renderAvatar(info) {
    avisar(true, info);
    var node = badge();
    if (!node) return;
    if (!node.dataset.originalLetter) node.dataset.originalLetter = (node.textContent || '').trim();
    var avatar = info && info.avatar;
    var legacyId = info && info.avatar_id;
    var src = null;
    var key = 'initial';

    if (avatar && avatar.kind === 'upload' && info.avatar_url) {
      src = info.avatar_url;
      key = 'upload:' + avatar.value;
    } else if (avatar && avatar.kind === 'preset' && avatar.value) {
      // Galería anterior (ilustraciones SVG) o galería actual de fotos (JPG).
      src = LEGACY_GALLERY.indexOf(avatar.value) !== -1
        ? '/assets/avatares/gallery/' + encodeURIComponent(avatar.value) + '.svg'
        : '/assets/avatares/fotos/' + encodeURIComponent(avatar.value) + '.jpg';
      key = 'preset:' + avatar.value;
    } else if (legacyId) {
      // Compatibilidad con perfiles guardados antes del avatar global.
      src = '/assets/avatares/' + encodeURIComponent(legacyId) + '.svg';
      key = 'legacy:' + legacyId;
    }

    if (!src) {
      var displayName = info && (info.display_name || info.name);
      node.textContent = displayName ? displayName.trim().charAt(0).toUpperCase() : (node.dataset.originalLetter || '');
      node.classList.remove('module-badge--avatar');
      node.removeAttribute('data-avatar-key');
      return;
    }
    if (node.dataset.avatarKey === key) return;

    var img = document.createElement('img');
    img.className = 'module-badge-img';
    img.alt = '';
    img.decoding = 'async';
    img.src = src;
    var fallback = null;
    var m = /\/assets\/avatares\/fotos\/([a-z]+)\.jpg$/.exec(src);
    if (m && PHOTO_IDS[m[1]]) fallback = 'https://picsum.photos/id/' + PHOTO_IDS[m[1]] + '/256/256.jpg';
    img.onerror = function () {
      if (fallback) { var f = fallback; fallback = null; img.src = f; return; }
      restoreLetter(node);
    };
    node.textContent = '';
    node.appendChild(img);
    node.classList.add('module-badge--avatar');
    node.dataset.avatarKey = key;
  }

  async function ensurePlatformDependencies() {
    if (typeof CoreConfig === 'undefined') {
      await loadScript('/assets/js/config.js');
      await loadScript('/assets/js/platform/core/CoreConfig.js');
    }
    if (typeof EventBus === 'undefined') {
      await loadScript('/assets/js/platform/events/EventBus.js');
    }
    if (typeof IdentityStorage === 'undefined') {
      await loadScript('/assets/js/platform/identity/IdentityStorage.js');
    }
    if (typeof CurrentUser === 'undefined') {
      await loadScript('/assets/js/platform/identity/CurrentUser.js');
    }
    if (typeof LDIdentityProvider === 'undefined') {
      await loadScript('/assets/js/platform/identity/IdentityProvider.js');
    }
    if (typeof ApiClient === 'undefined') {
      await loadScript('/assets/js/platform/api/ApiClient.js');
    }
    if (typeof ProfileService === 'undefined') {
      await loadScript('/assets/js/platform/services/ProfileService.js?v=26');
    }
    // Se registra antes de comprobar autenticación: el usuario puede iniciar
    // sesión después de que el sidebar ya se haya inicializado.
    if (window.EventBus && typeof EventBus.on === 'function' && !window.__ldSidebarAvatarEventsBound) {
      window.__ldSidebarAvatarEventsBound = true;
      EventBus.on('identity:changed', function () { setTimeout(refresh, 150); });
      EventBus.on('profile:avatar-updated', function (detail) {
        if (detail) renderAvatar(detail);
        else refresh();
      });
    }
  }

  var refreshing = false;
  async function refresh() {
    var node = badge();
    if (node && !node.dataset.originalLetter) node.dataset.originalLetter = (node.textContent || '').trim();
    if (refreshing) return;
    refreshing = true;
    try {
      await ensurePlatformDependencies();
      if (typeof CurrentUser === 'undefined' || !CurrentUser.exists || !CurrentUser.exists()) {
        avisar(false);
        if (node) restoreLetter(node);
        return;
      }
      var info = await ProfileService.getUserInfo();
      renderAvatar(info || {});
    } catch (error) {
      if (node) restoreLetter(node);
    } finally {
      refreshing = false;
    }
  }

  function init() {
    refresh();
    window.addEventListener('load', function () { setTimeout(refresh, 400); });
    window.addEventListener('identity:changed', function () { setTimeout(refresh, 150); });
    window.addEventListener('profile:avatar-updated', function (event) {
      if (event.detail) renderAvatar(event.detail);
      else refresh();
    });
    // El sidebar puede inyectarse después del DOM inicial.
    var observer = new MutationObserver(function (records) {
      var sidebarAdded = records.some(function (record) {
        return Array.prototype.some.call(record.addedNodes, function (node) {
          if (!node || node.nodeType !== 1) return false;
          return (node.matches && node.matches('.module-badge')) ||
            (node.querySelector && !!node.querySelector('.module-badge'));
        });
      });
      if (sidebarAdded) refresh();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

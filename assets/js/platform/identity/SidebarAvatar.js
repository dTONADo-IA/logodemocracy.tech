/* Avatar único de identidad para todos los sidebars de LogoDemocracy. */
(function () {
  'use strict';

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      if (window.ProfileService) return resolve();
      var existing = document.querySelector('script[data-profile-service]');
      if (existing) {
        existing.addEventListener('load', resolve, { once: true });
        existing.addEventListener('error', reject, { once: true });
        return;
      }
      var script = document.createElement('script');
      script.src = src;
      script.dataset.profileService = 'true';
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  function badge() { return document.querySelector('.module-badge'); }

  function restoreLetter(node) {
    if (!node) return;
    node.classList.remove('module-badge--avatar');
    node.textContent = node.dataset.originalLetter || '';
    node.removeAttribute('data-avatar-key');
  }

  function renderAvatar(info) {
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
      src = '/assets/avatares/gallery/' + encodeURIComponent(avatar.value) + '.svg';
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
    img.onerror = function () { restoreLetter(node); };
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
  }

  var refreshing = false;
  async function refresh() {
    var node = badge();
    if (!node) return;
    if (!node.dataset.originalLetter) node.dataset.originalLetter = (node.textContent || '').trim();
    if (refreshing) return;
    refreshing = true;
    try {
      await ensurePlatformDependencies();
      if (typeof CurrentUser === 'undefined' || !CurrentUser.exists || !CurrentUser.exists()) {
        restoreLetter(node);
        return;
      }
      var info = await ProfileService.getUserInfo();
      renderAvatar(info || {});
      if (window.EventBus && typeof EventBus.on === 'function' && !window.__ldSidebarAvatarEventsBound) {
        window.__ldSidebarAvatarEventsBound = true;
        EventBus.on('identity:changed', function () { setTimeout(refresh, 150); });
        EventBus.on('profile:avatar-updated', function (detail) {
          if (detail) renderAvatar(detail);
          else refresh();
        });
      }
    } catch (error) {
      restoreLetter(node);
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
    if (window.EventBus && typeof EventBus.on === 'function') {
      EventBus.on('identity:changed', function () { setTimeout(refresh, 150); });
      EventBus.on('profile:avatar-updated', function () { refresh(); });
    }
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

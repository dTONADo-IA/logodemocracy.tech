/*
 * i18n.js - Idioma de la interfaz de LogoDemocracy.
 *
 * COMO FUNCIONA (simple a proposito):
 *  - El texto en espanol que ya esta en las paginas ES la clave. No hay que marcar nada en el HTML ni tocar los modulos.
 *  - Para cada idioma hay un catalogo por seccion: /assets/i18n/<idioma>/<seccion>.json  ->  { "texto en espanol": "translation" }
 *  - Cada pagina declara sus secciones con <meta name="ld-i18n" content="common,sophia">  (common = menu, pie, acceso).
 *  - Si falta una traduccion se ve el espanol: nunca se rompe nada.
 *  - Lo que los modulos dibujan despues (JavaScript) tambien se traduce: un observador aplica el catalogo a lo nuevo.
 *
 * AGREGAR UN IDIOMA: una linea en LANGS (abajo) + la carpeta /assets/i18n/<codigo>/ con sus .json (marca ready:true).
 * AGREGAR UN MODULO:  crear <seccion>.json en cada idioma y declarar la seccion en el <meta> de su pagina.
 */
(function () {
  'use strict';

  var BASE = '/assets/i18n/';
  var LS_KEY = 'ld-lang';
  var SOURCE = 'es';
  var AUTO_DETECT = true; // primera visita: usa el idioma del navegador si esta disponible

  var LANGS = [
    { code: 'es', name: 'Espa\u00f1ol', ready: true },
    { code: 'en', name: 'English', ready: true },
    { code: 'pt', name: 'Portugu\u00eas' },
    { code: 'fr', name: 'Fran\u00e7ais' },
    { code: 'de', name: 'Deutsch' },
    { code: 'ar', name: '\u0627\u0644\u0639\u0631\u0628\u064a\u0629', rtl: true },
    { code: 'zh', name: '\u4e2d\u6587\uff08\u7b80\u4f53\uff09', htmlLang: 'zh-Hans' },
    { code: 'hi', name: '\u0939\u093f\u0928\u094d\u0926\u0940' },
    { code: 'ru', name: '\u0420\u0443\u0441\u0441\u043a\u0438\u0439' },
    { code: 'sw', name: 'Kiswahili' },
    { code: 'zu', name: 'isiZulu' },
    { code: 'ja', name: '\u65e5\u672c\u8a9e' },
    { code: 'it', name: 'Italiano' }
  ];

  var SKIP_ALL = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, SVG: 1, CANVAS: 1, IFRAME: 1 };
  var SKIP_CONTENT = { TEXTAREA: 1, INPUT: 1, CODE: 1, PRE: 1, KBD: 1 };
  var INLINE = { A: 1, ABBR: 1, B: 1, BDI: 1, BR: 1, CITE: 1, EM: 1, I: 1, MARK: 1, Q: 1, S: 1, SMALL: 1, SPAN: 1,
    STRONG: 1, SUB: 1, SUP: 1, U: 1, TIME: 1, WBR: 1, CODE: 1, KBD: 1 };
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  var SAFE_TAGS = { A: 1, B: 1, BR: 1, CODE: 1, EM: 1, I: 1, KBD: 1, MARK: 1, SMALL: 1, SPAN: 1, STRONG: 1, SUB: 1, SUP: 1, U: 1 };

  var current = SOURCE;
  var dict = {};
  var patterns = [];
  var cache = {};
  var states = new WeakMap();      // elementos/nodos de texto -> { srcKey, srcRaw, appliedKey }
  var attrStates = new WeakMap();  // elementos -> { atributo: { src, applied } }
  var titleState = null;
  var applying = false;
  var observer = null;
  var listeners = [];

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function hasLetters(s) { return /[A-Za-z\u00c0-\u024f\u0370-\u1fff\u3040-\u9fff]/.test(s); }
  function langInfo(code) { for (var i = 0; i < LANGS.length; i++) { if (LANGS[i].code === code) return LANGS[i]; } return null; }
  function isReady(code) { var l = langInfo(code); return !!(l && l.ready); }

  /* ---------- catalogo ---------- */
  function lookup(key, sinMarcado) {
    if (!key) return null;
    if (Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
    for (var i = 0; i < patterns.length; i++) {
      var m = patterns[i].re.exec(key);
      if (m && !(sinMarcado && m.slice(1).some(function (v) { return /</.test(v || ''); }))) {
        return patterns[i].value.replace(/\{(\d+)\}/g, function (_, n) {
          var v = m[+n + 1]; if (v == null) return '';
          /* lo variable (por ejemplo, un titulo) tambien puede tener traduccion */
          if (Object.prototype.hasOwnProperty.call(dict, v)) return dict[v];
          if (/^\d{2}-\d{2}-\d{4}$/.test(v)) return fecha(v);
          var w = lista(v, sinMarcado); if (w == null) w = lookup(v, sinMarcado);
          return w != null ? w : v;
        });
      }
    }
    return null;
  }

  /* 05-03-2026 se lee distinto segun el pais: dentro de una frase traducida va con el mes escrito */
  function fecha(v) {
    var p = v.split('-');
    try { return new Date(Date.UTC(+p[2], p[1] - 1, +p[0])).toLocaleDateString(langInfo(current).htmlLang || current, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return v; }
  }

  /* «A, B y C»: se traduce solo si cada parte tiene traduccion; una parte puede llevar comas */
  function lista(v, sinMarcado) {
    var cortes = /, | y /g, m, uno, resto;
    while ((m = cortes.exec(v))) {
      uno = lookup(v.slice(0, m.index), sinMarcado); if (uno == null) continue;
      resto = v.slice(m.index + m[0].length);
      var fin = lookup(resto, sinMarcado), cola = fin != null ? [fin] : lista(resto, sinMarcado, true);
      if (cola == null) continue;
      cola = [uno].concat(cola);
      if (arguments[2]) return cola;
      try { return new Intl.ListFormat(langInfo(current).htmlLang || current, { type: 'conjunction' }).format(cola); } catch (e) { return cola.join(', '); }
    }
    return null;
  }

  function buildPatterns() {
    patterns = [];
    Object.keys(dict).forEach(function (k) {
      if (/\{\d+\}/.test(k)) {
        var esc = k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\d+)\}/g, '(.+?)');
        patterns.push({ re: new RegExp('^' + esc + '$'), value: dict[k] });
      }
    });
  }

  function namespaces() {
    var m = document.querySelector('meta[name="ld-i18n"]');
    var list = m ? (m.getAttribute('content') || '').split(',') : ['common'];
    return list.map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function loadDict(code) {
    if (code === SOURCE) { dict = {}; patterns = []; return Promise.resolve(); }
    var ns = namespaces();
    return Promise.all(ns.map(function (n) {
      var url = BASE + code + '/' + n + '.json';
      if (!cache[url]) {
        cache[url] = fetch(url, { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : {}; })
          .catch(function () { return {}; });
      }
      return cache[url];
    })).then(function (parts) {
      var merged = {};
      parts.forEach(function (p) { Object.keys(p || {}).forEach(function (k) { merged[k] = p[k]; }); });
      dict = merged;
      buildPatterns();
    });
  }

  /* ---------- seguridad: las traducciones con marcado se limpian ---------- */
  function sanitize(html) {
    var t = document.createElement('template');
    t.innerHTML = String(html);
    (function clean(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 1) {
          if (!SAFE_TAGS[n.tagName]) { n.parentNode.removeChild(n); return; }
          Array.prototype.slice.call(n.attributes).forEach(function (a) {
            var name = a.name.toLowerCase();
            var ok = name === 'class' || name === 'id' || name === 'title' || name === 'lang' || name === 'dir' ||
              name.indexOf('aria-') === 0 || name.indexOf('data-') === 0 ||
              (name === 'href' && /^(\/|#|https?:|mailto:)/i.test(a.value)) || name === 'target' || name === 'rel';
            if (!ok || name.indexOf('on') === 0) n.removeAttribute(a.name);
          });
          clean(n);
        } else if (n.nodeType !== 3) {
          n.parentNode.removeChild(n);
        }
      });
    })(t.content);
    return t.innerHTML;
  }

  /* ---------- unidades traducibles ---------- */
  function skipped(el) {
    return !!(SKIP_ALL[el.tagName] || SKIP_ALL[String(el.tagName).toUpperCase()] || (el.closest && el.closest('[data-no-i18n],[translate="no"],[contenteditable="true"]')));
  }

  function inlineOnly(el) {
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 1) {
        if (!INLINE[n.tagName] || n.hasAttribute('data-no-i18n') || n.getAttribute('translate') === 'no') return false;
        if (!inlineOnly(n)) return false;
      }
    }
    return true;
  }

  function visit(el, units) {
    if (el.nodeType !== 1 || skipped(el)) return;
    ATTRS.forEach(function (a) {
      var v = el.getAttribute(a);
      if (v && hasLetters(v)) units.push({ kind: 'attr', el: el, name: a });
    });
    if (SKIP_CONTENT[el.tagName]) return;
    if (el.childNodes.length && hasLetters(el.textContent) && inlineOnly(el)) { units.push({ kind: 'block', el: el }); return; }
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 1) visit(n, units);
      else if (n.nodeType === 3 && hasLetters(n.nodeValue)) units.push({ kind: 'text', node: n });
    }
  }

  function applyBlock(el) {
    var hasEl = el.children.length > 0;
    var now = hasEl ? el.innerHTML : el.textContent;
    var nowKey = norm(now);
    var st = states.get(el);
    var srcKey, srcRaw, srcHasEl;
    /* Bloques que mezclan rótulos y datos (dentro de [data-i18n-partes]): sin clave propia, se traduce cada pieza */
    if (hasEl && el.closest('[data-i18n-partes]') && lookup(st && nowKey === st.appliedKey ? st.srcKey : nowKey, true) == null && !(st && !st.partes && st.srcKey !== st.appliedKey)) {
      var tw = document.createTreeWalker(el, 4), n, nodos = [];
      while ((n = tw.nextNode())) if (hasLetters(n.nodeValue)) nodos.push(n);
      nodos.forEach(applyText);
      states.set(el, { srcKey: st && st.partes ? st.srcKey : nowKey, srcRaw: st && st.partes ? st.srcRaw : now, srcHasEl: true, appliedKey: norm(el.innerHTML), partes: true });
      return;
    }
    if (st && nowKey === st.appliedKey) { srcKey = st.srcKey; srcRaw = st.srcRaw; srcHasEl = st.srcHasEl; }
    else { srcKey = nowKey; srcRaw = now; srcHasEl = hasEl; }
    var target = current === SOURCE ? null : lookup(srcKey);
    var wantRaw, wantHtml;
    if (target == null) { wantRaw = srcRaw; wantHtml = srcHasEl; }
    else { wantHtml = srcHasEl || /<[a-z!\/]/i.test(target); wantRaw = wantHtml ? sanitize(target) : target; }
    if (norm(wantRaw) !== nowKey || (target == null && wantRaw !== now)) {
      if (wantHtml) el.innerHTML = wantRaw; else el.textContent = wantRaw;
    }
    var after = el.children.length > 0 ? el.innerHTML : el.textContent;
    states.set(el, { srcKey: srcKey, srcRaw: srcRaw, srcHasEl: srcHasEl, appliedKey: norm(after) });
  }

  function applyText(node) {
    var now = node.nodeValue;
    var nowKey = norm(now);
    var st = states.get(node);
    var srcKey, srcRaw;
    if (st && nowKey === st.appliedKey) { srcKey = st.srcKey; srcRaw = st.srcRaw; } else { srcKey = nowKey; srcRaw = now; }
    var target = current === SOURCE ? null : lookup(srcKey);
    var want = srcRaw;
    if (target != null) {
      var lead = (srcRaw.match(/^\s*/) || [''])[0];
      var trail = (srcRaw.match(/\s*$/) || [''])[0];
      want = lead + target + trail;
    }
    if (want !== now) node.nodeValue = want;
    states.set(node, { srcKey: srcKey, srcRaw: srcRaw, appliedKey: norm(node.nodeValue) });
  }

  function applyAttr(el, name) {
    var all = attrStates.get(el) || {};
    var now = el.getAttribute(name) || '';
    var st = all[name];
    var src = (st && now === st.applied) ? st.src : now;
    var target = current === SOURCE ? null : lookup(norm(src));
    var want = target != null ? target : src;
    if (want !== now) el.setAttribute(name, want);
    all[name] = { src: src, applied: want };
    attrStates.set(el, all);
  }

  function applyUnits(units) {
    units.forEach(function (u) {
      if (u.kind === 'block') applyBlock(u.el);
      else if (u.kind === 'text') applyText(u.node);
      else applyAttr(u.el, u.name);
    });
  }

  function applyTo(root) {
    if (!root) return;
    var units = [];
    if (root.nodeType === 3) { if (hasLetters(root.nodeValue)) units.push({ kind: 'text', node: root }); }
    else visit(root, units);
    applying = true;
    try { applyUnits(units); } finally { applying = false; }
  }

  function applyTitle() {
    var now = document.title;
    var src = (titleState && now === titleState.applied) ? titleState.src : now;
    var target = current === SOURCE ? null : lookup(norm(src));
    var want = target != null ? target : src;
    if (want !== now) document.title = want;
    titleState = { src: src, applied: want };
  }

  function applyAll() {
    applyTo(document.body);
    applyTitle();
    if (observer) observer.takeRecords();
  }

  /* ---------- observador: traduce lo que los modulos dibujan despues ---------- */
  var queue = [];
  var scheduled = false;
  function flush() {
    scheduled = false;
    var items = queue; queue = [];
    var seen = [];
    items.forEach(function (n) {
      var el = n.nodeType === 3 ? n.parentElement : n;
      if (!el || !document.body.contains(el)) return;
      var t = el;
      while (t.parentElement && t.parentElement !== document.body && hasLetters(t.parentElement.textContent) && inlineOnly(t.parentElement)) t = t.parentElement;
      if (seen.indexOf(t) >= 0) return;
      seen.push(t);
      applyTo(t);
    });
    if (observer) observer.takeRecords();
  }
  function startObserver() {
    if (observer || !window.MutationObserver) return;
    observer = new MutationObserver(function (records) {
      if (applying || current === SOURCE) return;
      records.forEach(function (r) {
        if (r.type === 'characterData') queue.push(r.target);
        else Array.prototype.forEach.call(r.addedNodes, function (n) { if (n.nodeType === 1 || n.nodeType === 3) queue.push(n); });
      });
      if (queue.length && !scheduled) { scheduled = true; (window.requestAnimationFrame || setTimeout)(flush); }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  /* ---------- idioma ---------- */
  function detect() {
    var stored = null;
    try { stored = localStorage.getItem(LS_KEY); } catch (e) { /* ignore */ }
    try {
      var q = new URLSearchParams(location.search).get('lang');
      if (q && isReady(q)) { try { localStorage.setItem(LS_KEY, q); } catch (e2) { /* ignore */ } return q; }
    } catch (e3) { /* ignore */ }
    if (stored && isReady(stored)) return stored;
    if (AUTO_DETECT && !stored) {
      var prefs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || SOURCE];
      for (var i = 0; i < prefs.length; i++) {
        var base = String(prefs[i]).toLowerCase().split('-')[0];
        if (isReady(base)) return base;
      }
    }
    return SOURCE;
  }

  function setLang(code, persist) {
    if (!isReady(code)) return Promise.resolve(false);
    if (persist !== false) { try { localStorage.setItem(LS_KEY, code); } catch (e) { /* ignore */ } }
    return loadDict(code).then(function () {
      current = code;
      var info = langInfo(code);
      document.documentElement.lang = info.htmlLang || code;
      document.documentElement.dir = info.rtl ? 'rtl' : 'ltr';
      applyAll();
      updateSwitch();
      if (window.HeaderAuth && typeof window.HeaderAuth.render === 'function') { try { window.HeaderAuth.render(); } catch (e) { /* ignore */ } }
      listeners.forEach(function (fn) { try { fn(code); } catch (e) { /* ignore */ } });
      try { document.dispatchEvent(new CustomEvent('ld:langchange', { detail: { lang: code } })); } catch (e2) { /* ignore */ }
      return true;
    });
  }

  /* ---------- selector de idioma ---------- */
  var GLOBE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>';

  function buildSwitch(host) {
    host.className = (host.className ? host.className + ' ' : '') + 'lg-menu';
    var items = LANGS.map(function (l) {
      var off = !l.ready;
      return '<button type="button" role="menuitemradio" class="lg-item" data-code="' + l.code + '" aria-checked="false"' + (off ? ' disabled' : '') + '>' +
        '<span class="lg-name" data-no-i18n lang="' + (l.htmlLang || l.code) + '"' + (l.rtl ? ' dir="rtl"' : '') + '>' + l.name + '</span>' +
        (off ? '<small class="lg-soon">Pr\u00f3ximamente</small>' : '') + '</button>';
    }).join('');
    host.innerHTML = '<button type="button" class="lg-btn" aria-haspopup="true" aria-expanded="false" aria-controls="lgList" aria-label="Idioma">' +
      GLOBE + '<span class="lg-code" data-no-i18n></span></button>' +
      '<div class="lg-list" id="lgList" role="menu" hidden>' + items + '</div>';
    var btn = host.querySelector('.lg-btn');
    var list = host.querySelector('.lg-list');
    function close(focus) { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (focus) btn.focus(); }
    function open() { list.hidden = false; btn.setAttribute('aria-expanded', 'true'); var on = list.querySelector('[aria-checked="true"]') || list.querySelector('.lg-item:not([disabled])'); if (on) on.focus(); }
    btn.addEventListener('click', function () { list.hidden ? open() : close(false); });
    list.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.lg-item') : null;
      if (!b || b.disabled) return;
      setLang(b.getAttribute('data-code')).then(function () { close(true); });
    });
    host.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); close(true); return; }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !list.hidden) {
        e.preventDefault();
        var its = Array.prototype.slice.call(list.querySelectorAll('.lg-item:not([disabled])'));
        var i = its.indexOf(document.activeElement);
        i = e.key === 'ArrowDown' ? (i + 1) % its.length : (i - 1 + its.length) % its.length;
        its[i].focus();
      }
    });
    document.addEventListener('click', function (e) { if (!host.contains(e.target) && !list.hidden) close(false); });
  }

  function updateSwitch() {
    Array.prototype.forEach.call(document.querySelectorAll('.lg-menu'), function (host) {
      var code = host.querySelector('.lg-code');
      if (code) code.textContent = current.toUpperCase();
      Array.prototype.forEach.call(host.querySelectorAll('.lg-item'), function (b) {
        b.setAttribute('aria-checked', b.getAttribute('data-code') === current ? 'true' : 'false');
      });
    });
  }

  /* ---------- API publica ---------- */
  window.LDI18N = {
    languages: function () { return LANGS.slice(); },
    current: function () { return current; },
    setLang: setLang,
    /* para textos que un modulo arma en JavaScript: LDI18N.t('Texto en espanol') */
    t: function (key, fallback) { var v = current === SOURCE ? null : lookup(norm(key)); return v != null ? v : (fallback != null ? fallback : key); },
    /* hay traduccion exacta de este texto (las plantillas del tipo «{0} y {1}.» no cuentan) */
    tiene: function (key) { return Object.prototype.hasOwnProperty.call(dict, norm(key)); },
    onChange: function (fn) { listeners.push(fn); },
    /* lista de textos traducibles actuales (la usa la herramienta de extraccion) */
    collect: function (root) {
      var units = [], out = {};
      visit(root || document.body, units);
      units.forEach(function (u) {
        var k;
        if (u.kind === 'block') { var st = states.get(u.el); k = st ? st.srcKey : norm(u.el.children.length ? u.el.innerHTML : u.el.textContent); }
        else if (u.kind === 'text') { var s2 = states.get(u.node); k = s2 ? s2.srcKey : norm(u.node.nodeValue); }
        else { k = norm(u.el.getAttribute(u.name)); }
        if (k && hasLetters(k)) out[k] = (u.kind === 'attr' ? 'attr' : u.kind);
      });
      return Object.keys(out);
    }
  };

  /* idioma de la IA: toda llamada a /api/ lleva el idioma elegido y la IA responde en ese idioma */
  try {
    var __f = window.fetch;
    if (__f && !window.__ldFetchLang) {
      window.__ldFetchLang = true;
      window.fetch = function (input, init) {
        try {
          var url = typeof input === 'string' ? input : ((input && input.url) || '');
          if (current !== SOURCE && (url.charAt(0) === '/' || url.indexOf(location.origin) === 0) && url.indexOf('/api/') !== -1) {
            init = init || {};
            var h = new Headers(init.headers || (typeof input !== 'string' && input && input.headers) || {});
            h.set('X-LD-Lang', current);
            init.headers = h;
          }
        } catch (e) { /* sigue sin la cabecera */ }
        return __f.call(this, input, init);
      };
    }
  } catch (e) { /* ignore */ }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-lang-switch]'), buildSwitch);
    /* el boton de color reescribe sus etiquetas (atributos) al cambiar de tema: se vuelven a traducir */
    document.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-theme-cycle]') : null;
      if (b && current !== SOURCE) setTimeout(function () { applyTo(b); }, 0);
    });
    updateSwitch();
    startObserver();
    var want = detect();
    if (want !== SOURCE) setLang(want, false); else applyTitle();
  }

  function start() { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init(); }
  /* idiomas activados por la traduccion automatica: /assets/i18n/ready.json */
  try {
    fetch(BASE + 'ready.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (j) { (j.ready || []).forEach(function (c) { var l = langInfo(c); if (l) l.ready = true; }); })
      .catch(function () { /* sin ready.json: solo es y en */ }).then(start);
  } catch (e) { start(); }
})();

/*
 * academy-math.js - Formulas matematicas en los documentos de la Academia.
 *  - Escribe $formula$ (en linea) o $$formula$$ (bloque) en el markdown. Ejemplo: $$C(v) = v^2$$
 *  - LDMath.parse(md) hace lo mismo que marked.parse(md), pero protege las formulas para que el markdown no las rompa.
 *  - KaTeX (autoalojado en /assets/vendor/katex/) se carga SOLO cuando una pagina tiene formulas.
 *  - Sin JavaScript o si KaTeX no carga, la formula se ve como texto TeX (nunca desaparece).
 *  - Los signos de pesos normales ("$5 y $10") no se confunden con formulas.
 */
(function () {
  'use strict';
  var VENDOR = '/assets/vendor/katex/';
  var VERSION = '0.16.47';
  var loading = null;

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* separa el markdown en trozos "codigo" (no se toca) y "texto" (se buscan formulas) */
  function splitCode(md) {
    var parts = [], re = /(^|\n)(```|~~~)[^\n]*\n[\s\S]*?(\n\2[^\n]*(?=\n|$)|$)|`[^`\n]+`/g, last = 0, m;
    while ((m = re.exec(md))) {
      if (m.index > last) parts.push({ t: md.slice(last, m.index), code: false });
      parts.push({ t: m[0], code: true });
      last = m.index + m[0].length;
    }
    if (last < md.length) parts.push({ t: md.slice(last), code: false });
    return parts;
  }

  function parse(md) {
    var items = [];
    function stash(tex, display) { items.push({ tex: tex.trim(), display: display }); return 'LDMATHPH' + (items.length - 1) + 'X'; }
    var src = splitCode(String(md)).map(function (p) {
      if (p.code) return p.t;
      return p.t
        .replace(/\$\$([\s\S]+?)\$\$/g, function (_, t) { return stash(t, true); })
        .replace(/\\\[([\s\S]+?)\\\]/g, function (_, t) { return stash(t, true); })
        .replace(/\\\(([\s\S]+?)\\\)/g, function (_, t) { return stash(t, false); })
        .replace(/(^|[^\\$\w])\$(?![\s$])((?:[^$\n\\]|\\.)+?)\$(?!\d)/g, function (all, pre, t) { return /\s$/.test(t) ? all : pre + stash(t, false); });
    }).join('');
    var html = (window.marked && typeof window.marked.parse === 'function') ? window.marked.parse(src) : esc(src);
    html = html.replace(/<p>\s*LDMATHPH(\d+)X\s*<\/p>/g, function (_, i) { var it = items[+i]; return it ? node(it, true) : _; });
    html = html.replace(/LDMATHPH(\d+)X/g, function (_, i) { var it = items[+i]; return it ? node(it, it.display) : _; });
    return html;
  }

  function node(it, block) {
    var tag = block ? 'div' : 'span';
    var disp = it.display ? '1' : '0';
    return '<' + tag + ' class="ld-math' + (block && it.display ? ' ld-math-block' : '') + '" data-display="' + disp + '" data-tex="' + esc(it.tex) + '">' +
      esc((it.display ? '$$' : '$') + it.tex + (it.display ? '$$' : '$')) + '</' + tag + '>';
  }

  function ensureKatex() {
    if (window.katex) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise(function (resolve, reject) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = VENDOR + 'katex.min.css?v=' + VERSION; document.head.appendChild(l);
      var s = document.createElement('script'); s.src = VENDOR + 'katex.min.js?v=' + VERSION; s.onload = function () { resolve(); }; s.onerror = function () { loading = null; reject(new Error('katex')); };
      document.head.appendChild(s);
    });
    return loading;
  }

  function renderAll(root) {
    var els = (root || document).querySelectorAll('.ld-math:not([data-done])');
    if (!els.length) return;
    ensureKatex().then(function () {
      Array.prototype.forEach.call((root || document).querySelectorAll('.ld-math:not([data-done])'), function (el) {
        try {
          window.katex.render(el.getAttribute('data-tex') || '', el, { displayMode: el.getAttribute('data-display') === '1', throwOnError: false, output: 'htmlAndMathml' });
          el.setAttribute('data-done', '1');
        } catch (e) { el.setAttribute('data-done', 'err'); }
      });
    }).catch(function () { /* se queda el texto TeX */ });
  }

  var css = document.createElement('style');
  css.textContent = '.ld-math-block{display:block;margin:1.1em 0;padding:2px 0;overflow-x:auto;overflow-y:hidden;text-align:center;max-width:100%}' +
    '.ld-math:not([data-done]){font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.92em;opacity:.8}' +
    '.ld-math .katex-display{margin:0}' +
    '.content table{display:block;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}';
  (document.head || document.documentElement).appendChild(css);

  var pending = false;
  var obs = new MutationObserver(function () {
    if (pending) return; pending = true;
    (window.requestAnimationFrame || setTimeout)(function () { pending = false; renderAll(); });
  });
  function start() { obs.observe(document.body, { childList: true, subtree: true }); renderAll(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  window.LDMath = { parse: parse, render: renderAll };
})();

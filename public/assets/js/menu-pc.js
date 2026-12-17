/* LogoDemocracia - menu desplegable "Protesis cognitiva" */
(function () {
  function init() {
    document.querySelectorAll('[data-pc]').forEach(function (m) {
      var b = m.querySelector('.pc-btn'), l = m.querySelector('.pc-list');
      if (!b || !l) return;
      var items = function () { return [].slice.call(l.querySelectorAll('a')); };
      function set(open, focus) {
        l.hidden = !open; b.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open && focus) { var a = l.querySelector('a[aria-current]') || items()[0]; if (a) a.focus(); }
      }
      b.addEventListener('click', function (e) { e.stopPropagation(); set(l.hidden); });
      b.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown') { e.preventDefault(); set(true, true); } });
      l.addEventListener('keydown', function (e) {
        var it = items(), i = it.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); it[(i + 1) % it.length].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); it[(i - 1 + it.length) % it.length].focus(); }
        else if (e.key === 'Escape') { set(false); b.focus(); }
        else if (e.key === 'Tab') { set(false); }
      });
      document.addEventListener('click', function (e) { if (!m.contains(e.target)) set(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !l.hidden) { set(false); b.focus(); } });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

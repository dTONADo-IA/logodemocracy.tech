(function () {
  var KEY = 'ld-theme', TEMAS = ['papel', 'oscuro', 'verde'];
  function guardado() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function inicial() {
    var g = guardado();
    if (TEMAS.indexOf(g) > -1) return g;
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'papel';
  }
  function marcar(t) {
    document.querySelectorAll('[data-theme-set]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-set') === t));
    });
  }
  function aplicar(t, guardar) {
    document.documentElement.setAttribute('data-theme', t);
    if (guardar) { try { localStorage.setItem(KEY, t); } catch (e) {} }
    marcar(t);
  }
  aplicar(inicial(), false);
  document.addEventListener('DOMContentLoaded', function () {
    marcar(document.documentElement.getAttribute('data-theme'));
    document.querySelectorAll('[data-theme-set]').forEach(function (b) {
      b.addEventListener('click', function () { aplicar(b.getAttribute('data-theme-set'), true); });
    });
  });
})();

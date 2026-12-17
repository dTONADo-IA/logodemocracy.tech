/* LogoDemocracia - selector unico de color: un boton "Color" que recorre 5 estilos. */
(function () {
  var KEY = 'ld-theme';
  var TEMAS = [
    { id: 'papel', nombre: 'Papel' },
    { id: 'oscuro', nombre: 'Oscuro' },
    { id: 'verde', nombre: 'Verde' },
    { id: 'oceano', nombre: 'Océano' },
    { id: 'medianoche', nombre: 'Medianoche' }
  ];
  function idx(id) { for (var i = 0; i < TEMAS.length; i++) if (TEMAS[i].id === id) return i; return -1; }
  function guardado() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function inicial() {
    var g = guardado();
    if (idx(g) > -1) return g;
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'papel';
  }
  function marcar(t) {
    var i = idx(t), t0 = TEMAS[i < 0 ? 0 : i];
    document.querySelectorAll('[data-theme-cycle]').forEach(function (b) {
      var txt = 'Cambiar color. Ahora: ' + t0.nombre + ' (' + (idx(t0.id) + 1) + ' de ' + TEMAS.length + ')';
      b.setAttribute('aria-label', txt); b.setAttribute('title', txt);
      var live = b.querySelector('.ts-live'); if (live) live.textContent = 'Color: ' + t0.nombre;
    });
    document.querySelectorAll('[data-theme-set]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-set') === t));
    });
  }
  function aplicar(t, guardar) {
    document.documentElement.setAttribute('data-theme', t);
    if (guardar) { try { localStorage.setItem(KEY, t); } catch (e) {} }
    marcar(t);
  }
  function siguiente() {
    var actual = document.documentElement.getAttribute('data-theme');
    aplicar(TEMAS[(idx(actual) + 1) % TEMAS.length].id, true);
  }
  aplicar(inicial(), false);
  document.addEventListener('DOMContentLoaded', function () {
    marcar(document.documentElement.getAttribute('data-theme'));
    document.querySelectorAll('[data-theme-cycle]').forEach(function (b) { b.addEventListener('click', siguiente); });
    document.querySelectorAll('[data-theme-set]').forEach(function (b) {
      b.addEventListener('click', function () { aplicar(b.getAttribute('data-theme-set'), true); });
    });
  });
})();

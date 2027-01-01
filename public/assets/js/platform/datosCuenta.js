/* LogoDemocracy · Lo que cada cuenta guarda en este navegador.
 * Los módulos leen y escriben siempre las mismas casillas. Este archivo, que se carga antes que ellos,
 * guarda aparte lo de la cuenta anterior y trae lo de la actual. Vuelve cuando esa cuenta entra.
 *   - Quien empezó sin cuenta y luego entra se lleva lo suyo.
 *   - Al cerrar la sesión o cambiar de cuenta la página se recarga, para que nada quede a la vista ni en memoria.
 * No es un cifrado: separa cuentas, no protege de quien revise el almacenamiento del navegador.
 * Al sumar un módulo que guarde algo personal en el navegador, agrega su casilla aquí (tests/sitio/datos-cuenta.test.js).
 */
(function () {
  'use strict';
  if (window.LDDatosCuenta) return;
  var DUENO = 'ld-dueno', APARTE = 'ld-de:';
  /* Terminan en «:», «.» o «-» las que llevan algo más detrás. */
  var LOCAL = ['ld-insignias', 'ld-insignias-vistas', 'ld-insignias-cuentas', 'ld_principia_v1', 'ld_ulises_v1', 'ld-viaje:', 'ld-lector-libros', 'ld-lectura-pendientes',
    'ld-pq-ultima', 'ld-pq-turno:', 'ld-sr-turno:', 'ld-ac-r:', 'clio.cuaderno.', 'rey-filosofo-session-id', 'platform_session_id',
    'ld-cefiro', 'ld-clave', 'ld-clave-sugerida']; /* solo marcas: la clave de IA nunca se guarda en el navegador */
  var PESTANA = ['clio-puzzle-', 'clio-hilo', 'clio-guia', 'clio-traspaso', 'clio-inquietud', 'ld_texto_sophia'];
  /* Estas páginas tienen el avance en memoria: si cambia por debajo, hay que volver a leerlo. */
  var EN_MEMORIA = /\/(principia|lector-libros|viaje)(\.html)?$/;

  function caja(n) { try { return window[n]; } catch (e) { return null; } }
  function es(lista, k) { return lista.some(function (p) { return /[:.\-]$/.test(p) ? k.indexOf(p) === 0 : k === p; }); }
  function claves(c) { var r = []; for (var i = 0; i < c.length; i++) r.push(c.key(i)); return r; }
  function poner(c, k, v) { try { c.setItem(k, v); return true; } catch (e) { return false; } }
  function mover(c, de, a) {
    var v = c.getItem(de); if (v === null) return;
    if (poner(c, a, v)) c.removeItem(de);
    else { c.removeItem(de); if (!poner(c, a, v)) poner(c, de, v); }
  }
  function cuenta() {
    try {
      var u = JSON.parse(localStorage.getItem('platform_user')) || {};
      return localStorage.getItem('platform_token') ? encodeURIComponent(String(u.id || u._id || u.email || '')) : '';
    } catch (e) { return ''; }
  }
  /* Lo ganado o pendiente sin cuenta se suma a lo que la cuenta ya tenía. */
  function juntar(k, suyo, previo) {
    try {
      var a = JSON.parse(suyo), b = JSON.parse(previo);
      if (k === 'ld-lectura-pendientes') return JSON.stringify(a.concat(b).slice(-100));
      if (k === 'ld-insignias' || k === 'ld-insignias-vistas') return JSON.stringify(Object.assign({}, b, a));
    } catch (e) { /* no se entiende: queda lo de la cuenta */ }
    return null;
  }
  function pasar(c, lista, ahora, gana) {
    if (!c) return;
    var antes = c.getItem(DUENO);
    if (antes === ahora) return;
    /* La primera vez no se sabe de quién es lo que hay: queda en la cuenta abierta. */
    if (antes !== null) {
      var mias = APARTE + ahora + ':', suyas = APARTE + antes + ':', reclama = antes === '';
      claves(c).forEach(function (k) {
        if (!es(lista, k)) return;
        var guardado = reclama ? c.getItem(mias + k) : null;
        if (reclama && guardado === null) return;
        var junto = reclama ? juntar(k, guardado, c.getItem(k)) : null;
        if (junto !== null && poner(c, k, junto)) return c.removeItem(mias + k);
        if (reclama && gana === 'reciente') return c.removeItem(mias + k);
        mover(c, k, suyas + k);
      });
      claves(c).forEach(function (k) { if (k.indexOf(mias) === 0 && c.getItem(k.slice(mias.length)) === null) mover(c, k, k.slice(mias.length)); });
    }
    poner(c, DUENO, ahora);
  }
  function ordenar() {
    var a = cuenta();
    try { pasar(caja('localStorage'), LOCAL, a); } catch (e) { /* sin almacenamiento */ }
    try { pasar(caja('sessionStorage'), PESTANA, a, 'reciente'); } catch (e) { /* sin almacenamiento */ }
    return a;
  }
  var mia = ordenar(), recargando = false;
  function recargar() { if (!recargando) { recargando = true; setTimeout(function () { location.reload(); }, 0); } }
  /* La cuenta cambió con la página abierta. */
  function cambio() {
    var a = cuenta(); if (a === mia || recargando) return;
    if (mia !== '' || EN_MEMORIA.test(location.pathname)) return recargar();
    mia = ordenar();
  }
  /* El cambio ocurrió en otra pestaña; se espera un momento porque la sesión se guarda en dos pasos. */
  var espera = null;
  window.addEventListener('storage', function (e) {
    if (e.key !== null && e.key !== 'platform_token' && e.key !== 'platform_user') return;
    clearTimeout(espera); espera = setTimeout(cambio, 300);
  });
  window.LDDatosCuenta = { cambio: cambio, LOCAL: LOCAL, PESTANA: PESTANA };
})();

/* ============================================================
   LDEspera · espera y errores iguales en toda la plataforma.

   Regla: no se inventa el avance. El servidor no informa en qué
   paso va, así que se muestra qué se hace, cuánto tiempo lleva y
   cuánto tardó las últimas veces en este equipo.

   LDEspera.html(tipo, texto, nota)  → bloque para insertar en una vista
   LDEspera.mini(tipo, texto)        → una línea, para mensajes breves
   LDEspera.en(el, tipo, texto)      → escribe la línea dentro de un elemento
   LDEspera.abrir({...})             → pantalla de espera; devuelve { cerrar, pasos }. pasos([{ t, s, d }]) actualiza la lista
                                       cuando sí se sabe en qué va: s es listo, va o luego; d, lo que se encontró
   LDEspera.texto(error)             → qué pasó y qué hacer, sin tecnicismos
   LDEspera.error(error, reintentar) → bloque de error con «Reintentar»

   Tipos: examinar, comparar, buscar, conversar, leer, encontrar, cargar
   ============================================================ */
(function () {
  'use strict';
  if (window.LDEspera) return;

  var CLAVE = 'ld-espera-v1';
  var AVISO_1 = 20, AVISO_2 = 60;
  var LARGA = 'Sigue en marcha. A veces toma un poco más.';
  var MUY_LARGA = 'Está tardando más de lo habitual. Puedes seguir esperando o intentarlo más tarde.';

  /* t: trazo en color del texto · a: trazo en color de acento (lo que se mueve) */
  var ICONOS = {
    examinar: '<path class="t" d="M16 26h64M16 48h64M16 70h40"/><path class="a l1" pathLength="1" d="M16 26h64"/><path class="a l2" pathLength="1" d="M16 48h64"/><path class="a l3" pathLength="1" d="M16 70h40"/>',
    comparar: '<g class="izq"><circle class="t f" cx="36" cy="48" r="22"/></g><g class="der"><circle class="a f" cx="60" cy="48" r="22"/></g>',
    buscar: '<path class="t" d="M22 14h34l14 14v54H22zM56 14v14h14M32 42h28M32 54h28M32 66h16"/><g class="lupa"><circle class="a s" cx="56" cy="50" r="13"/><path class="a" d="M66 60l12 12"/></g>',
    conversar: '<path class="t" d="M14 18h68v46H44L28 80V64H14z"/><path class="a l1" pathLength="1" d="M28 34h40"/><path class="a l2" pathLength="1" d="M28 48h26"/>',
    leer: '<path class="t" d="M48 26C40 18 26 17 12 20v52c14-3 28-2 36 6 8-8 22-9 36-6V20c-14-3-28-2-36 6zM48 26v52"/><path class="a hoja" d="M48 26c8-8 22-9 36-6v52c-14-3-28-2-36 6"/>',
    encontrar: '<g class="izq"><circle class="t" cx="26" cy="36" r="10"/><path class="t" d="M10 70c0-10 7-16 16-16s16 6 16 16"/></g><g class="der"><circle class="a" cx="70" cy="36" r="10"/><path class="a" d="M54 70c0-10 7-16 16-16s16 6 16 16"/></g>',
    cargar: '<rect class="t b1" x="14" y="60" width="32" height="18" rx="3"/><rect class="t b2" x="50" y="60" width="32" height="18" rx="3"/><rect class="a b3" x="32" y="36" width="32" height="18" rx="3"/>'
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function t(es) { return window.LDI18N && LDI18N.t ? (LDI18N.t(es) || es) : es; }
  function icono(tipo) {
    tipo = ICONOS[tipo] ? tipo : 'cargar';
    return '<svg class="ld-esp-ic ld-esp-ic--' + tipo + '" viewBox="0 0 96 96" aria-hidden="true" focusable="false">' + ICONOS[tipo] + '</svg>';
  }
  function reloj(s) { return Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2); }

  /* ---------- reloj común: un solo temporizador para todas las esperas ---------- */
  var timer = null;
  function poner(el, texto) { if (el && el.getAttribute('data-es') !== texto) { el.setAttribute('data-es', texto); el.textContent = texto; } }
  function paso() {
    var vivas = document.querySelectorAll('.ld-espera[data-t0]');
    if (!vivas.length) { clearInterval(timer); timer = null; return; }
    Array.prototype.forEach.call(vivas, function (el) {
      var s = (Date.now() - +el.getAttribute('data-t0')) / 1000;
      var r = el.querySelector('.ld-esp-s'); if (r) { r.textContent = reloj(s); r.hidden = s < 5 && !el.classList.contains('ld-espera--panel'); }
      if (s >= AVISO_1 && !el.hasAttribute('data-larga')) poner(el.querySelector('.ld-esp-n'), s >= AVISO_2 ? MUY_LARGA : LARGA);
    });
  }
  /* el bloque se inserta después de crear su HTML: la primera revisión espera un segundo */
  function andar() { if (!timer) timer = setInterval(paso, 1000); }

  function html(tipo, texto, nota, desde) {
    andar();
    return '<div class="ld-espera" role="status" data-t0="' + (desde || Date.now()) + '">' + icono(tipo) +
      '<div class="ld-esp-c"><p class="ld-esp-t">' + esc(texto || 'Cargando…') + '</p><p class="ld-esp-n">' + esc(nota || '') + '</p></div>' +
      '<span class="ld-esp-s" aria-hidden="true" data-no-i18n hidden></span></div>';
  }
  function mini(tipo, texto, desde) {
    andar();
    return '<span class="ld-espera ld-espera--mini" role="status" data-t0="' + (desde || Date.now()) + '">' + icono(tipo) +
      '<span class="ld-esp-t">' + esc(texto || 'Cargando…') + '</span><span class="ld-esp-s" aria-hidden="true" data-no-i18n hidden></span></span>';
  }
  function en(el, tipo, texto) { if (el) el.innerHTML = mini(tipo, texto); }

  /* ---------- cuánto tardó antes, en este equipo ---------- */
  function leerTiempos() { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch (e) { return {}; } }
  function habitual(id) {
    var l = leerTiempos()[id]; if (!Array.isArray(l) || !l.length) return null;
    l = l.slice().sort(function (a, b) { return a - b; });
    return Math.max(5, Math.round(l[Math.floor(l.length / 2)] / 5) * 5);
  }
  function anotar(id, s) {
    try { var d = leerTiempos(); d[id] = (Array.isArray(d[id]) ? d[id] : []).concat([Math.round(s)]).slice(-5); localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) { /* sin almacenamiento */ }
  }

  /* ---------- pantalla de espera ----------
     o: { id, tipo, titulo, pasos: [], datos: [], cancelar: fn, demora: cuánto puede tardar, si no es un minuto } */
  function abrir(o) {
    var t0 = Date.now(), antes = document.activeElement, h = habitual(o.id), rota = null, abierta = true;
    var datos = (o.datos || []).slice().sort(function () { return Math.random() - .5; });
    var el = document.createElement('div');
    el.className = 'ld-esp-fondo';
    el.innerHTML = '<div class="ld-espera ld-espera--panel" role="dialog" aria-modal="true" aria-labelledby="ldEspT" tabindex="-1" data-t0="' + t0 + '"' + (o.demora ? ' data-larga="1"' : '') + '>' +
      '<div class="ld-esp-cab">' + icono(o.tipo) + '<div><h2 class="ld-esp-t" id="ldEspT">' + esc(o.titulo) + '</h2>' +
      '<p class="ld-esp-tiempo"><span class="ld-esp-s" data-no-i18n aria-hidden="true">0:00</span>' +
      '<span class="ld-esp-h">' + (h && !o.demora ? 'Suele tardar unos ' + h + ' segundos en este equipo.' : esc(o.demora || 'Puede tardar hasta un minuto.')) + '</span></p></div></div>' +
      (o.pasos && o.pasos.length ? '<p class="ld-esp-sub">Qué está haciendo</p><ul class="ld-esp-pasos">' + o.pasos.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' : '') +
      '<p class="ld-esp-n" role="status"></p>' +
      (o.cancelar ? '<button type="button" class="ld-esp-btn">Cancelar</button>' : '') +
      (datos.length ? '<p class="ld-esp-dato"></p>' : '') + '</div>';
    document.body.appendChild(el);
    var panel = el.firstChild, btn = el.querySelector('.ld-esp-btn'), dato = el.querySelector('.ld-esp-dato');
    if (dato) {
      var i = 0; dato.textContent = datos[0];
      if (datos.length > 1) rota = setInterval(function () { i = (i + 1) % datos.length; dato.textContent = datos[i]; }, 14000);
    }
    function cancelar() { if (!o.cancelar || !abierta) return; cerrar(false); o.cancelar(); }
    function tecla(e) {
      if (e.key === 'Escape') { e.stopPropagation(); cancelar(); }
      else if (e.key === 'Tab') { e.preventDefault(); var f = [].slice.call(panel.querySelectorAll('textarea,button')); (f[(f.indexOf(document.activeElement) + (e.shiftKey ? f.length - 1 : 1)) % (f.length || 1)] || panel).focus(); }
    }
    /* ok: solo las esperas que terminaron bien cuentan para el tiempo habitual */
    function cerrar(ok) {
      if (!abierta) return; abierta = false;
      clearInterval(rota); document.removeEventListener('keydown', tecla, true);
      if (ok && o.id) anotar(o.id, (Date.now() - t0) / 1000);
      if (el.parentNode) el.parentNode.removeChild(el);
      /* el botón de origen suele seguir desactivado en este instante */
      setTimeout(function () {
        var act = document.activeElement;
        if (antes && antes.focus && document.contains(antes) && (!act || act === document.body)) antes.focus({ preventScroll: true });
      }, 0);
    }
    if (btn) btn.addEventListener('click', cancelar);
    document.addEventListener('keydown', tecla, true);
    panel.focus({ preventScroll: true });
    andar();
    // Solo para quien conoce su avance real: marca lo que ya terminó y muestra lo que trajo.
    function pasos(l) {
      var ul = el.querySelector('.ld-esp-pasos'); if (!ul) return;
      if (ul.children.length !== l.length || !ul.querySelector('.ld-esp-pd')) ul.innerHTML = l.map(function (p) { return '<li><span class="ld-esp-pt">' + esc(p.t) + '</span> <b class="ld-esp-pd" data-no-i18n></b></li>'; }).join('');
      ul.classList.add('ld-esp-pasos--vivos');
      l.forEach(function (p, k) { var li = ul.children[k], d = li.querySelector('.ld-esp-pd'); if (li.getAttribute('data-s') !== p.s) { li.setAttribute('data-s', p.s); if (p.s === 'va') li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); } if (d && d.textContent !== (p.d || '')) d.textContent = p.d || ''; });
    }
    return { cerrar: cerrar, pasos: pasos };
  }

  /* ---------- errores ---------- */
  function explicar(e) {
    var msg = String(e && e.message || (typeof e === 'string' ? e : '') || '');
    var m = msg.match(/^(?:Error|El servidor respondió) (\d{3})\.?$/);
    var st = m ? +m[1] : (e && e.status) || 0;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'No hay conexión a internet. Revísala y vuelve a intentarlo.';
    if (e && e.name === 'AbortError') return 'El servicio tardó demasiado en responder. Vuelve a intentarlo; si el texto es largo, prueba con uno más corto.';
    if (e instanceof TypeError) return /fetch|network|load failed/i.test(msg) ? 'No se pudo conectar con LogoDemocracy. Espera un momento y vuelve a intentarlo.' : 'Algo falló en la página. Recárgala y vuelve a intentarlo.';
    if (msg && !m) return msg; /* el servidor ya explicó qué pasó */
    if (st === 429) return 'Se alcanzó el límite de uso por ahora. Vuelve a intentarlo más tarde.';
    if (st === 408 || st === 504) return 'El servicio tardó demasiado en responder. Vuelve a intentarlo; si el texto es largo, prueba con uno más corto.';
    if (st === 401 || st === 403) return 'Necesitas iniciar sesión para continuar.';
    if (st === 404) return 'No encontramos lo que buscabas.';
    return 'El servicio no respondió. Espera un minuto y vuelve a intentarlo.';
  }
  var acciones = {}, n = 0;
  function error(e, reintentar) {
    var id = '';
    if (reintentar) { id = 'r' + (++n); acciones[id] = reintentar; }
    return '<div class="ld-esp-error" role="alert"><p class="ld-esp-t">No se pudo completar</p><p>' + esc(explicar(e)) + '</p>' +
      (id ? '<button type="button" class="ld-esp-btn" data-ld-reintentar="' + id + '">Reintentar</button>' : '') + '</div>';
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-ld-reintentar]'); if (!b) return;
    var id = b.getAttribute('data-ld-reintentar'), f = acciones[id]; delete acciones[id];
    if (f) { b.disabled = true; f(); }
  });

  window.LDEspera = { html: html, mini: mini, en: en, abrir: abrir, icono: icono, error: error,
    texto: function (e) { return t(explicar(e)); }, _explicar: explicar, _habitual: habitual, _anotar: anotar, _reloj: reloj, _iconos: Object.keys(ICONOS) };
})();

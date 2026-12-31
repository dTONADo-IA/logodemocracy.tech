/* Clío · Paso a paso, hacia el lado (30 de diciembre de 2026)
   Rodrigo probó Clío como usuario y se perdió bajando: cada pantalla era una columna larguísima. Ahora, como en Sophia y Logos, se ve una lámina a la vez.
     etapas    en qué parte del camino va la persona, siempre arriba
     barra     atrás y siguiente, siempre abajo y diciendo qué viene
     carril    las piezas se miran hacia el lado, con el dedo o con las flechas
     dibujar   piezas con forma de puzzle: el borde de una entra en el de su vecina, y lo que falta se ve como un hueco
   No hay IA ni llamadas al servidor. Sin este dibujo todo sigue siendo una lista de botones, que es lo que leen los lectores de pantalla. */
window.ClioPasos = (function () {
  'use strict';
  var ETAPAS = ['Tu caso', 'Las piezas', 'El puzzle', 'Tu conclusión', 'Tu contenido'], pos = {}, visto = typeof WeakSet === 'function' ? new WeakSet() : null;
  function etapas(n) {
    return '<nav class="cp-etapas" aria-label="En qué parte vas"><ol>' + ETAPAS.map(function (t, i) { return '<li class="' + (i + 1 < n ? 'ya' : i + 1 === n ? 'aqui' : '') + '"' + (i + 1 === n ? ' aria-current="step"' : '') + '><i aria-hidden="true"></i><span>' + t + '</span></li>'; }).join('') + '</ol></nav>';
  }
  function barra(atras, medio, sigue) { return '<div class="pe-barra cp-barra" role="region" aria-label="Avanzar o volver">' + (atras ? '<a class="clio-btn cp-atras" href="' + atras + '" aria-label="Atrás">←</a>' : '') + (medio || '') + (sigue || '') + '</div>'; }
  /* ---------- el carril ---------- */
  // clave: recuerda en qué pieza iba, aunque la pantalla se vuelva a escribir. laminas: HTML de cada <li>.
  function carril(clave, laminas, nombre, clase) {
    if (!laminas.length) return '';
    return '<div class="cp-c ' + (clase || '') + '" data-cp="' + clave + '">' + (laminas.length > 1 ? '<div class="cp-cab"><button type="button" class="cp-f" data-cp-va="-1" aria-label="Ver la anterior">←</button><p><span>' + nombre + '</span> <b data-no-i18n>1</b> <span>de</span> <span data-no-i18n>' + laminas.length + '</span></p><button type="button" class="cp-f" data-cp-va="1" aria-label="Ver la siguiente">→</button></div>' : '') +
      '<div class="cp-v" tabindex="0" role="group" aria-label="Desliza hacia el lado para ver las demás"><ol class="cp-l">' + laminas.join('') + '</ol></div></div>';
  }
  function hijos(C) { return [].slice.call(C.querySelector('.cp-l').children).filter(function (x) { return x.tagName === 'LI'; }); }
  function cual(C) { var v = C.querySelector('.cp-v').getBoundingClientRect(), l = hijos(C), rtl = getComputedStyle(C).direction === 'rtl', m = 0, d = 1e9; l.forEach(function (x, i) { var r = x.getBoundingClientRect(), q = Math.abs(rtl ? r.right - v.right : r.left - v.left); if (q < d - 1) { d = q; m = i; } }); var V = C.querySelector('.cp-v'); return Math.abs(V.scrollLeft) + V.clientWidth >= V.scrollWidth - 2 && l.length > 1 && V.scrollWidth > V.clientWidth + 4 && Math.abs(V.scrollLeft) > 4 ? l.length - 1 : m; }
  function lleva(C, i, suave) { var V = C.querySelector('.cp-v'), l = hijos(C), x = l[Math.max(0, Math.min(l.length - 1, i))]; if (!x) return; var a = V.getBoundingClientRect(), b = x.getBoundingClientRect(), rtl = getComputedStyle(C).direction === 'rtl', q = quieto(); V.scrollBy({ left: rtl ? b.right - a.right : b.left - a.left, behavior: suave && !q ? 'smooth' : 'instant' }); }
  function quieto() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  // Lo que de verdad quedó a la vista cuenta como mirado. La altura es la de la pieza que se mira: sin eso, la más larga alarga todas.
  function mide(C) {
    var V = C.querySelector('.cp-v'); if (!V || !V.clientWidth) return; var i = cual(C), l = hijos(C), a = V.getBoundingClientRect(), alto = 0, k = C.getAttribute('data-cp'); pos[k] = i;
    l.forEach(function (x) { var r = x.getBoundingClientRect(), ve = Math.min(r.right, a.right) - Math.max(r.left, a.left); if (ve < r.width * .6) return; alto = Math.max(alto, x.firstElementChild && !C.classList.contains('cp-parejo') ? x.scrollHeight : 0); var id = x.getAttribute('data-id'); if (id && !(visto && visto.has(x))) { if (visto) visto.add(x); x.dispatchEvent(new CustomEvent('cp-ver', { bubbles: true, detail: id })); } });
    V.style.height = alto ? Math.ceil(alto) + 2 + 'px' : ''; var b = C.querySelector('.cp-cab b'); if (b) b.textContent = String(i + 1);
    [].forEach.call(C.querySelectorAll('.cp-f'), function (f) { var va = +f.getAttribute('data-cp-va'); f.disabled = va < 0 ? i === 0 : i === l.length - 1; });
  }
  // Para ir directo a una pieza: abre su lugar en el carril.
  function ir(id) { var x = document.getElementById(id), li = x && x.closest('.cp-l > li'), C = li && li.closest('.cp-c'); if (!C) return; pos[C.getAttribute('data-cp')] = hijos(C).indexOf(li); lleva(C, pos[C.getAttribute('data-cp')]); }
  function avanza(clave) { pos[clave] = (pos[clave] || 0) + 1; }
  function olvida(clave) { delete pos[clave]; }

  /* ---------- las piezas ---------- */
  // Cada borde compartido sale una sola vez: la pieza de un lado tiene la lengüeta y la del otro, el hueco. Por eso calzan.
  function camino(w, h, L, r) {
    var g = r * .7, d = 'M' + p(0, 0), lados = [['t', w, function (s) { return [s, 0]; }], ['r', h, function (s) { return [w, s]; }], ['b', w, function (s) { return [w - s, h]; }], ['l', h, function (s) { return [0, h - s]; }]];
    function p(a, b) { return a.toFixed(1) + ' ' + b.toFixed(1); }
    lados.forEach(function (q) {
      var largo = q[1], en = q[2]; (L[q[0]] || []).map(function (o) { return { s: q[0] === 'b' || q[0] === 'l' ? largo - o.s : o.s, sale: o.sale }; }).sort(function (a, b) { return a.s - b.s; }).forEach(function (o) { var a = en(o.s - g), b = en(o.s + g); d += 'L' + p(a[0], a[1]) + 'A' + r + ' ' + r + ' 0 1 ' + (o.sale ? 1 : 0) + ' ' + p(b[0], b[1]); });
      var z = en(largo); d += 'L' + p(z[0], z[1]);
    });
    return d + 'Z';
  }
  function dibujar(U) {
    var l = [].slice.call(U.children).filter(function (x) { return x.tagName === 'LI'; }), r = +U.getAttribute('data-pz') || 11, ult = l[l.length - 1]; if (!l.length || !U.clientWidth) return;
    // La última pieza, la conclusión, ocupa lo que quede de la fila: el puzzle siempre cierra.
    if (U.classList.contains('pe-tablero') && ult) { var cols = getComputedStyle(U).gridTemplateColumns.split(' ').length, n = (l.length - 1) % cols; ult.style.gridColumn = 'span ' + (cols - n); }
    var B = U.getBoundingClientRect(), R = l.map(function (x) { var b = x.getBoundingClientRect(); return { x: b.left - B.left, y: b.top - B.top, w: b.width, h: b.height, L: { t: [], r: [], b: [], l: [] } }; });
    R.forEach(function (a, i) { R.forEach(function (b, j) { if (i === j) return;
      var y0 = Math.max(a.y, b.y), y1 = Math.min(a.y + a.h, b.y + b.h), x0 = Math.max(a.x, b.x), x1 = Math.min(a.x + a.w, b.x + b.w), s = (i + j) % 4 < 2;
      if (Math.abs(a.x + a.w - b.x) < 2.5 && y1 - y0 > r * 3) { a.L.r.push({ s: (y0 + y1) / 2 - a.y, sale: s }); b.L.l.push({ s: (y0 + y1) / 2 - b.y, sale: !s }); }
      if (Math.abs(a.y + a.h - b.y) < 2.5 && x1 - x0 > r * 3) { a.L.b.push({ s: (x0 + x1) / 2 - a.x, sale: s }); b.L.t.push({ s: (x0 + x1) / 2 - b.x, sale: !s }); }
    }); });
    // Donde entra la lengüeta de la vecina, el texto se corre: nunca queda debajo.
    l.forEach(function (x, i) { Object.keys(R[i].L).forEach(function (k) { x.style.setProperty('--h' + k, R[i].L[k].some(function (o) { return !o.sale; }) ? Math.round(r * .95) + 'px' : '0px'); }); });
    var S = U.querySelector(':scope > svg'); if (!S) { S = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); S.setAttribute('class', 'pz'); S.setAttribute('aria-hidden', 'true'); U.insertBefore(S, U.firstChild); }
    var W = U.scrollWidth, H = U.clientHeight; S.setAttribute('width', W); S.setAttribute('height', H); S.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    // Los huecos van primero: así la lengüeta de una pieza puesta se ve encima.
    var h = l.map(function (x, i) { return { no: /(^| )no( |$)/.test(x.className), t: '<path class="' + x.className.replace(/[^\w -]/g, '') + '" transform="translate(' + R[i].x.toFixed(1) + ' ' + R[i].y.toFixed(1) + ')" d="' + camino(R[i].w, R[i].h, R[i].L, r) + '"/>' }; }); S.innerHTML = h.filter(function (y) { return y.no; }).concat(h.filter(function (y) { return !y.no; })).map(function (y) { return y.t; }).join('');
  }

  /* ---------- se pone al día solo cuando la pantalla cambia ---------- */
  var RO = typeof ResizeObserver === 'function' ? new ResizeObserver(function (l) { var C = [], U = []; l.forEach(function (x) { var t = x.target, u = t.closest('[data-pz]'), c = t.closest('.cp-c'); if (u && U.indexOf(u) < 0) U.push(u); if (c && C.indexOf(c) < 0) C.push(c); }); requestAnimationFrame(function () { C.forEach(function (c) { if (c.isConnected) mide(c); }); U.forEach(function (u) { if (u.isConnected) dibujar(u); }); }); }) : null;
  function arregla(root) {
    [].forEach.call(root.querySelectorAll('.cp-c:not([data-listo])'), function (C) {
      C.setAttribute('data-listo', '1'); var V = C.querySelector('.cp-v'), k = C.getAttribute('data-cp'), t = 0; if (pos[k]) lleva(C, pos[k]); mide(C);
      V.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(function () { if (C.isConnected) mide(C); }, 90); }, { passive: true }); if (RO) hijos(C).forEach(function (x) { RO.observe(x.firstElementChild || x); });
    });
    [].forEach.call(root.querySelectorAll('[data-pz]:not([data-pzl])'), function (U) { U.setAttribute('data-pzl', '1'); dibujar(U); if (RO) [].forEach.call(U.children, function (x) { if (x.tagName === 'LI') RO.observe(x); }); });
  }
  function vigila(root) {
    var pide = 0; new MutationObserver(function () { if (pide) return; pide = 1; requestAnimationFrame(function () { pide = 0; arregla(root); }); }).observe(root, { childList: true, subtree: true });
    root.addEventListener('click', function (x) { var f = x.target.closest('[data-cp-va]'); if (!f) return; var C = f.closest('.cp-c'); lleva(C, cual(C) + +f.getAttribute('data-cp-va'), true); });
    root.addEventListener('keydown', function (x) { if (!x.target.classList || !x.target.classList.contains('cp-v') || !/^Arrow(Left|Right)$/.test(x.key)) return; x.preventDefault(); var C = x.target.closest('.cp-c'), rtl = getComputedStyle(C).direction === 'rtl'; lleva(C, cual(C) + ((x.key === 'ArrowRight') !== rtl ? 1 : -1), true); });
  }
  // La lámina entra desde el lado hacia donde va la persona.
  function entra(root, d) { var x = root.firstElementChild; if (x && !quieto()) { x.classList.remove('cp-va', 'cp-vuelve'); void x.offsetWidth; x.classList.add(d < 0 ? 'cp-vuelve' : 'cp-va'); setTimeout(function () { x.classList.remove('cp-va', 'cp-vuelve'); }, 420); } }
  return { etapas: etapas, barra: barra, carril: carril, ir: ir, avanza: avanza, olvida: olvida, vigila: vigila, entra: entra, _camino: camino };
})();

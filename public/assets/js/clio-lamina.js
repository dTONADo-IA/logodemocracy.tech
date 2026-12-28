/* =========================================================
   Clío · Imagen lista para compartir, vertical o cuadrada
   Se dibuja en el equipo de la persona. Si el texto no cabe, primero se achica y después se quitan puntos: nunca se corta a la mitad.
     LDLamina.html(id)                 controles y vista previa
     LDLamina.montar(raíz, id, datos)  datos: { titulo, sub, puntos: [{ t, f }], cruce, falta, pie }
   ========================================================= */
window.LDLamina = (function () {
  'use strict';
  var W = 1080, M = 76, FORMATOS = [['vertical', 'Vertical', 1920], ['cuadrado', 'Cuadrada', 1080]];
  // Parte un texto en renglones que caben en el ancho. También la usa la historia animada.
  function lineas(g, t, tam, peso, fam, ancho) {
    g.font = peso + ' ' + tam + 'px ' + fam; var ls = [], ln = '';
    String(t).split(/\s+/).forEach(function (w) {
      while (g.measureText(w).width > ancho && w.length > 1) { var k = w.length; while (k > 1 && g.measureText(w.slice(0, k)).width > ancho) k--; if (ln) { ls.push(ln); ln = ''; } ls.push(w.slice(0, k)); w = w.slice(k); }
      if (ln && g.measureText(ln + ' ' + w).width > ancho) { ls.push(ln); ln = w; } else ln = ln ? ln + ' ' + w : w;
    });
    if (ln) ls.push(ln); return ls;
  }
  function dibujar(d, formato) {
    var H = FORMATOS.filter(function (f) { return f[0] === formato; })[0][2], cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = W; cv.height = H;
    var est = getComputedStyle(document.documentElement), ui = est.getPropertyValue('--ld-ui') || 'sans-serif', tit = est.getPropertyValue('--ld-ti') || ui;
    // Una sola rutina mide y pinta, para que lo medido sea lo pintado.
    function armar(e, n, pinta) {
      var y, a = W - 2 * M, t = function (x, tam, peso, fam, alto, m, ancho) { lineas(g, x, tam, peso, fam, ancho || a).forEach(function (l) { y += tam * alto; if (pinta) g.fillText(l, m || M, y - tam * (alto - 1) - tam * 0.08); }); };
      var cab = function () { y = 64; t(d.sub, 32 * e, 600, ui, 1.3); y += 10; t(d.titulo, 78 * e, 800, tit, 1.06); y += 44; };
      var p = pinta; pinta = false; cab(); var h = y; pinta = p;
      if (pinta) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#bfe3f5'; g.fillRect(0, 0, W, h); g.fillStyle = '#15161b'; }
      cab(); y += 34;
      d.puntos.slice(0, n).forEach(function (x) { t(x.t, 38 * e, 600, ui, 1.3); y += 4; if (x.f) t('Fuente: ' + x.f, 26 * e, 400, ui, 1.35); y += 30 * e; });
      if (d.cruce) {
        var y0 = y; pinta = false; y += 26; t(d.cruce, 36 * e, 700, ui, 1.3, M + 28, a - 56); y += 30; var y1 = y; pinta = p;
        if (pinta) { g.fillStyle = '#ffcb2b'; g.fillRect(M, y0, a, y1 - y0); g.fillStyle = '#15161b'; }
        y = y0 + 26; t(d.cruce, 36 * e, 700, ui, 1.3, M + 28, a - 56); y = y1 + 30 * e;
      }
      if (d.falta) t(d.falta, 28 * e, 400, ui, 1.35);
      var fin = y; y = H - 104; if (pinta) { g.fillRect(M, H - 122, a, 3); } t(d.pie, 28, 600, ui, 1.3);
      return fin;
    }
    var n = Math.min(d.puntos.length, 4), e = 1.15;
    while (armar(e, n, false) > H - 150) { e -= 0.05; if (e < 0.72) { if (n > 1) { n--; e = 1.15; } else if (d.falta) { d = Object.assign({}, d, { falta: '' }); e = 1.15; } else if (e < 0.4) break; } }
    armar(e, n, true); return cv;
  }
  function html(id) {
    return '<section class="cm" id="' + id + '"><h2>Imagen para compartir</h2><div class="ca-ex" role="group" aria-label="Forma de la imagen">' + FORMATOS.map(function (f, k) { return '<button class="ca-chip" type="button" data-cm="' + f[0] + '" aria-pressed="' + !k + '">' + f[1] + '</button>'; }).join('') +
      '</div><img class="cm-img" alt="Vista previa de la imagen, con los mismos datos del borrador"><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-cm-a="compartir" hidden>Compartir la imagen</button><button class="clio-btn" type="button" data-cm-a="bajar">Descargar la imagen</button></div><p class="ca-save" data-cm-m aria-live="polite" style="text-align:left"></p></section>';
  }
  function montar(raiz, id, d) {
    var s = raiz.querySelector('#' + id), forma = 'vertical', cv; if (!s) return;
    var img = s.querySelector('img'), m = s.querySelector('[data-cm-m]'), nombre = function () { return 'clio-' + forma + '.png'; };
    function pintar() { cv = dibujar(d, forma); img.width = cv.width; img.height = cv.height; img.src = cv.toDataURL('image/png'); img.classList.toggle('cm-img--v', forma === 'vertical'); }
    try { if (navigator.canShare && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] })) s.querySelector('[data-cm-a=compartir]').hidden = false; } catch (e) {}
    s.addEventListener('click', function (ev) {
      var t = ev.target.closest('button'); if (!t || !cv) return; var f = t.getAttribute('data-cm'), a = t.getAttribute('data-cm-a');
      if (f) { forma = f; s.querySelectorAll('[data-cm]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); }); pintar(); }
      else if (a === 'bajar') { var x = document.createElement('a'); x.href = cv.toDataURL('image/png'); x.download = nombre(); x.click(); m.textContent = 'Imagen descargada.'; }
      else if (a === 'compartir') cv.toBlob(function (b) { navigator.share({ files: [new File([b], nombre(), { type: 'image/png' })] }).catch(function (e) { if (e.name !== 'AbortError') m.textContent = 'No se pudo abrir el menú para compartir. Descarga la imagen y compártela desde tu galería.'; }); });
    });
    (document.fonts && document.fonts.ready || Promise.resolve()).then(function () { if (document.body.contains(s)) pintar(); });
  }
  return { html: html, montar: montar, dibujar: dibujar, lineas: lineas };
})();

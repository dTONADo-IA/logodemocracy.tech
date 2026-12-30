/* =========================================================
   Clío · Imagen lista para compartir, vertical o cuadrada
   Se dibuja en el equipo de la persona. Si el texto no cabe, primero se achica y después se quitan puntos: nunca se corta a la mitad.
     LDLamina.html(id)                 controles y vista previa
     LDLamina.montar(raíz, id, datos)  datos: { titulo, sub, puntos: [{ t, f }], cruce, falta, pie, ganchos: [{ t, f }], elegido, veo }. Con ganchos, la imagen muestra uno solo, en grande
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
  // La identidad de LogoDemocracy en redes: el azul, el crema y el rojo del logo, y el logo siempre a la vista.
  var MARCA = { fondo: '#19203b', papel: '#fffde7', rojo: '#d95337', gris: '#afc0c4', acero: '#668ba3', web: 'www.logodemocracy.tech' }, logo = null, espera = null;
  function cargar() { return espera || (espera = new Promise(function (r) { var i = new Image(); i.onload = function () { logo = i; r(); }; i.onerror = function () { r(); }; i.src = '/assets/marca/logo-recorte.webp'; })); }
  function ponLogo(g, x, y, alto) { if (logo) g.drawImage(logo, x, y, alto * logo.width / logo.height, alto); else { g.fillStyle = MARCA.papel; g.font = '800 ' + Math.round(alto * .2) + 'px sans-serif'; g.fillText('LogoDemocracy', x, y + alto * .6); } }
  function dibujar(d, formato, n0) {
    var H = FORMATOS.filter(function (f) { return f[0] === formato; })[0][2], cv = document.createElement('canvas'), g = cv.getContext('2d'), alta = H > W; cv.width = W; cv.height = H;
    var est = getComputedStyle(document.documentElement), ui = est.getPropertyValue('--ld-ui') || 'sans-serif', tit = est.getPropertyValue('--ld-ti') || ui, a = W - 2 * M, G = d.ganchos && d.ganchos[n0 || 0], pieY = H - (alta ? 150 : 96), arriba = alta ? 500 : 292;
    // Una sola rutina mide y pinta, para que lo medido sea lo pintado.
    function armar(e, n, pinta) {
      var y = arriba, t = function (x, tam, peso, fam, alto, color, m, ancho) { g.fillStyle = color || MARCA.papel; lineas(g, x, tam, peso, fam, ancho || a).forEach(function (l) { y += tam * alto; if (pinta) g.fillText(l, m || M, y - tam * (alto - 1) - tam * 0.08); }); };
      if (G && G.cruce) {
        // Tres pasos que se leen de arriba abajo: la noticia, la base de datos y la pregunta, que es lo más grande.
        var X = G.cruce, rot = function (x) { t(x, alta ? 30 : 24, 800, ui, 1.4, '#e98a6f'); y += alta ? 6 : 2; }, mitad = function (r, p) { rot(r); t(p.t, (alta ? 46 : 33) * e, 700, ui, 1.22); y += alta ? 8 : 4; t(p.f, alta ? 29 : 23, 400, ui, 1.3, MARCA.gris); y += (alta ? 40 : 18) * e; };
        mitad('LA NOTICIA', X.noticia); mitad('LA BASE DE DATOS', X.base); if (n) { rot('LO QUE VEO AL JUNTARLAS'); t(X.junta, (alta ? 38 : 28) * e, 600, ui, 1.26); y += (alta ? 40 : 18) * e; }
        var pb = function () { t(X.pregunta, (alta ? 70 : 46) * Math.max(e, .7), 800, tit, 1.1, MARCA.fondo, M + 34, a - 68); }, c0 = y, pp = pinta; pinta = false; y += alta ? 34 : 20; pb(); y += alta ? 38 : 24; var c1 = y; pinta = pp; if (pinta) { g.fillStyle = MARCA.papel; g.fillRect(M, c0, a, c1 - c0); g.fillStyle = MARCA.rojo; g.fillRect(M, c0, 12, c1 - c0); y = c0 + (alta ? 34 : 20); pb(); } y = c1;
        if (alta) { y += 22; t('Que estén cerca no prueba que uno causó el otro.', 28, 400, ui, 1.3, MARCA.gris); } return y;
      }
      if (G) {
        t(G.t, (alta ? 112 : 74) * (G.t.length > 150 ? .8 : 1) * e, 800, tit, 1.1); y += 26; if (pinta) { g.fillStyle = MARCA.rojo; g.fillRect(M, y, 150, 10); } y += 34; t((G.f.indexOf(' · ') > 0 ? 'Fuentes: ' : 'Fuente: ') + G.f, alta ? 38 : 32, 600, ui, 1.3, MARCA.gris); if (G.dos) { y += 8; t('Que estén cerca no prueba que uno causó el otro.', alta ? 32 : 26, 400, ui, 1.3, MARCA.gris); }
        if (d.veo && n) { y += alta ? 60 : 34; var y0 = y, p = pinta; pinta = false; y += 28; t('Lo que veo yo', alta ? 34 : 28, 700, ui, 1.3, MARCA.rojo, M + 32, a - 64); t(d.veo, (alta ? 46 : 36) * Math.max(e, .85), 600, ui, 1.32, MARCA.fondo, M + 32, a - 64); y += 30; var y1 = y; pinta = p; if (pinta) { g.fillStyle = MARCA.papel; g.fillRect(M, y0, a, y1 - y0); } y = y0 + 28; t('Lo que veo yo', alta ? 34 : 28, 700, ui, 1.3, '#b53a20', M + 32, a - 64); t(d.veo, (alta ? 46 : 36) * Math.max(e, .85), 600, ui, 1.32, MARCA.fondo, M + 32, a - 64); y = y1; }
        return y;
      }
      if (d.sub) { t(d.sub, 32 * e, 600, ui, 1.3, MARCA.gris); y += 10; } t(d.titulo, 74 * e, 800, tit, 1.08); y += 20; if (pinta) { g.fillStyle = MARCA.rojo; g.fillRect(M, y, 150, 10); } y += 34;
      d.puntos.slice(0, n).forEach(function (x) { t(x.t, 38 * e, 600, ui, 1.3); y += 4; if (x.f) t('Fuente: ' + x.f, 26 * e, 400, ui, 1.35, MARCA.gris); y += 26 * e; });
      if (d.cruce) { var z0 = y, q = pinta; pinta = false; y += 26; t(d.cruce, 36 * e, 700, ui, 1.3, '', M + 28, a - 56); y += 30; var z1 = y; pinta = q; if (pinta) { g.fillStyle = MARCA.papel; g.fillRect(M, z0, a, z1 - z0); } y = z0 + 26; t(d.cruce, 36 * e, 700, ui, 1.3, MARCA.fondo, M + 28, a - 56); y = z1 + 30 * e; }
      if (d.falta) t(d.falta, 28 * e, 400, ui, 1.35, MARCA.gris); return y;
    }
    var n = G ? 1 : Math.min(d.puntos.length, 4), e = 1.15;
    while (armar(e, n, false) > pieY - 40) { e -= 0.05; if (e < 0.66) { if (n > (G ? 0 : 1)) { n--; e = 1.15; } else if (d.falta && !G) { d = Object.assign({}, d, { falta: '' }); e = 1.15; } else if (e < 0.4) break; } }
    // Si sobra espacio, el texto baja un poco: queda centrado entre el logo y el pie.
    if (alta) arriba += Math.max(0, (pieY - 60 - armar(e, n, false)) * .42);
    g.fillStyle = MARCA.fondo; g.fillRect(0, 0, W, H); ponLogo(g, M - 12, alta ? 90 : 40, alta ? 370 : 226);
    // El lomo del libro del logo, como línea al pie.
    armar(e, n, true); g.fillStyle = MARCA.rojo; g.fillRect(0, H - 14, W, 14); g.fillStyle = MARCA.papel; g.font = '700 34px ' + ui; g.fillText(MARCA.web, M, pieY + 30); g.fillStyle = MARCA.gris; var py = pieY + 66; lineas(g, d.pie, 22, 400, ui, a).slice(0, alta ? 2 : 1).forEach(function (l) { g.font = '400 22px ' + ui; g.fillText(l, M, py); py += 30; }); return cv;
  }
  function html(id) {
    return '<section class="cm" id="' + id + '"><h2>Imagen para compartir</h2><div class="ca-ex" role="group" aria-label="Forma de la imagen">' + FORMATOS.map(function (f, k) { return '<button class="ca-chip" type="button" data-cm="' + f[0] + '" aria-pressed="' + !k + '">' + f[1] + '</button>'; }).join('') +
      '</div><div class="ca-ex" role="group" aria-label="Qué hallazgo mostrar" data-cm-g hidden></div><img class="cm-img" alt="Vista previa de la imagen, con los mismos datos del borrador"><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-cm-a="compartir" hidden>Compartir la imagen</button><button class="clio-btn" type="button" data-cm-a="bajar">Descargar la imagen</button></div><p class="ca-save" data-cm-m aria-live="polite" style="text-align:left"></p></section>';
  }
  function montar(raiz, id, d) {
    var s = raiz.querySelector('#' + id), forma = 'vertical', cual = d.elegido || 0, cv; if (!s) return;
    var img = s.querySelector('img'), m = s.querySelector('[data-cm-m]'), nombre = function () { return 'logodemocracy-clio-' + forma + '.png'; };
    function pintar() { cv = dibujar(d, forma, cual); img.width = cv.width; img.height = cv.height; img.src = cv.toDataURL('image/png'); img.classList.toggle('cm-img--v', forma === 'vertical'); }
    try { if (navigator.canShare && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] })) s.querySelector('[data-cm-a=compartir]').hidden = false; } catch (e) {}
    s.addEventListener('click', function (ev) {
      var t = ev.target.closest('button'); if (!t || !cv) return; var gg = t.getAttribute('data-cm-h'); if (gg !== null) { cual = +gg; s.querySelectorAll('[data-cm-h]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); }); return pintar(); }
      var f = t.getAttribute('data-cm'), a = t.getAttribute('data-cm-a');
      if (f) { forma = f; s.querySelectorAll('[data-cm]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); }); pintar(); }
      else if (a === 'bajar') { var x = document.createElement('a'); x.href = cv.toDataURL('image/png'); x.download = nombre(); x.click(); m.textContent = 'Imagen descargada.'; }
      else if (a === 'compartir') cv.toBlob(function (b) { navigator.share({ files: [new File([b], nombre(), { type: 'image/png' })] }).catch(function (e) { if (e.name !== 'AbortError') m.textContent = 'No se pudo abrir el menú para compartir. Descarga la imagen y compártela desde tu galería.'; }); });
    });
    if (d.ganchos && d.ganchos.length > 1) { var z = s.querySelector('[data-cm-g]'); z.hidden = false; z.innerHTML = d.ganchos.map(function (x, k) { return '<button class="ca-chip" type="button" data-cm-h="' + k + '" aria-pressed="' + (k === cual) + '"><span>Hallazgo</span> <span data-no-i18n>' + (k + 1) + '</span></button>'; }).join(''); }
    Promise.all([cargar(), document.fonts && document.fonts.ready]).then(function () { if (document.body.contains(s)) pintar(); });
  }
  return { html: html, montar: montar, dibujar: dibujar, lineas: lineas, cargar: cargar, ponLogo: ponLogo, MARCA: MARCA };
})();

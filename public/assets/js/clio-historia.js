/* =========================================================
   Clío · Historia animada para redes (función «clio-historia», nace apagada)
   Video vertical de 10 a 20 segundos, sin sonido, con los mismos datos de la imagen. Se dibuja y se graba en el equipo
   de la persona: no sube nada y no usa IA. Si el navegador no puede crear video, lo dice y queda la imagen.
     LDHistoria.html(id)                 vista previa y controles
     LDHistoria.montar(raíz, id, datos)  datos: los de LDLamina
   ========================================================= */
window.LDHistoria = (function () {
  'use strict';
  var W = 1080, H = 1920, M = 90, MIN = 10, MAX = 20, MAXC = 28, ENTRA = 0.4;
  var TIPOS = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  var COLOR = { titulo: '#19203b', titulo2: '#19203b', hecho: '#fffde7', cruce: '#d95337', fin: '#19203b' }, CLARO = { hecho: 1 };   // los colores del logo
  function activa() { return !!(window.LDModulos && LDModulos.activo('clio-historia')); }
  function formato() {
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return '';
    return TIPOS.filter(function (t) { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } })[0] || '';
  }
  // Cada texto queda en pantalla lo que toma leerlo. Los hechos que no caben en 20 segundos no entran.
  function escenas(d) {
    var corta = function (t, n) { return LDCruces.corta(String(t || ''), n); }, leer = function (t) { return Math.max(2.8, t.length / 22 + 0.8); };
    var ini = { tipo: 'titulo', sobre: d.sub || '', texto: corta(d.titulo, 110), seg: 3 }, fin = { tipo: 'fin', texto: corta(d.falta, 120), pie: d.pie, seg: 3.4 }, queda = MAX - ini.seg - fin.seg, medio = [], cruce = null;
    if (d.cruce) { cruce = { tipo: 'cruce', texto: corta(d.cruce, 130) }; cruce.seg = leer(cruce.texto); queda -= cruce.seg; }
    // Con un cruce, la historia es una sola: la noticia, la base de datos, lo que aparece al juntarlas y la pregunta, que cierra.
    var K = (d.ganchos || [])[d.elegido || 0]; K = K && K.cruce;
    if (K) {
      var es = function (tipo, rot, x, f, n) { var o = { tipo: tipo, arriba: rot, texto: corta(x, n), sobre: f || '' }; o.seg = leer(o.texto); return o; }, pr = es('cruce', 'La pregunta', K.pregunta, '', 210), no = es('hecho', 'La noticia', K.noticia.t, K.noticia.f, 170), ba = es('titulo2', 'La base de datos', K.base.t, K.base.f, 170), ju = es('hecho', 'Al juntarlas', K.junta, 'Que estén cerca no prueba que uno causó el otro.', 230), lk = [no, ba, ju, pr], sm = lk.reduce(function (a, e) { return a + e.seg; }, 0), q = sm > MAXC ? MAXC / sm : sm < MIN ? MIN / sm : 1, tk = 0;
      lk.forEach(function (e) { e.seg *= q; e.de = tk; tk += e.seg; }); return { lista: lk, total: tk };
    }
    // El hallazgo elegido va primero: es lo que decide si alguien sigue mirando.
    var gs = (d.ganchos || []).slice(), pri = gs.splice(d.elegido || 0, 1); gs = pri.concat(gs);
    (gs.length ? gs : d.puntos).forEach(function (x) { var e = { tipo: 'hecho', texto: corta(x.t, x.dos ? 240 : 170), sobre: x.f ? 'Fuente: ' + x.f : '' }; e.seg = leer(e.texto); if (e.seg <= queda + 0.001) { medio.push(e); queda -= e.seg; } });
    var l = [ini].concat(medio, cruce || [], fin), total = l.reduce(function (a, e) { return a + e.seg; }, 0), k = total < MIN ? MIN / total : 1, t = 0;
    l.forEach(function (e) { e.seg *= k; e.de = t; t += e.seg; });
    return { lista: l, total: t };
  }
  function fuentes() { var e = getComputedStyle(document.documentElement), ui = e.getPropertyValue('--ld-ui') || 'sans-serif'; return { ui: ui, ti: e.getPropertyValue('--ld-ti') || ui }; }
  // Renglones con su lugar y tamaño. Si el texto no cabe o hay que partir una palabra, se achica.
  function componer(g, e, f) {
    var k = 1, r, y, parte, a = W - 2 * M, techo = e.tipo === 'fin' ? 1180 : 1440, mayus = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };
    var pon = function (t, tam, peso, fam, alto) { g.font = peso + ' ' + tam + 'px ' + fam; if (String(t).split(/\s+/).some(function (w) { return g.measureText(w).width > a; })) parte = true; LDLamina.lineas(g, t, tam, peso, fam, a).forEach(function (l) { y += tam * alto; r.push({ t: l, y: y, tam: tam, font: peso + ' ' + tam + 'px ' + fam }); }); };
    do {
      r = []; parte = false; y = e.tipo === 'titulo' ? 480 : 380;
      if (e.tipo === 'titulo') { if (e.sobre) { pon(e.sobre, 44, 600, f.ui, 1.3); y += 24; } pon(mayus(e.texto), 156 * k, 800, f.ti, 1.04); }
      else { if (e.arriba) { pon(e.arriba, 50, 800, f.ui, 1.3); y += 22; } pon(e.texto, (e.tipo === 'fin' ? 84 : 116) * k, 700, f.ti, 1.14); if (e.sobre) { y += 36; pon(e.sobre, 46, 600, f.ui, 1.35); } }
      k -= 0.06;
    } while ((y > techo || parte) && k > 0.4);
    if (e.pie) { y = e.texto ? 1290 : 700; pon(e.pie, e.texto ? 48 : 76, 600, f.ui, 1.3); }
    return r;
  }
  var suave = function (x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); };
  function cuadro(g, h, f, t, quieto) {
    var l = h.lista, k = l.length - 1; while (k > 0 && l[k].de > t) k--;
    var e = l[k], s = quieto ? 9 : t - e.de, tinta = CLARO[e.tipo] ? '#19203b' : '#fffde7';
    if (!e.renglones) e.renglones = componer(g, e, f);
    // La escena nueva entra como una puerta que se abre sobre la anterior.
    var abre = k ? suave(s / ENTRA) : 1;
    g.fillStyle = COLOR[l[Math.max(0, k - 1)].tipo]; g.fillRect(0, 0, W, H);
    g.fillStyle = COLOR[e.tipo]; g.fillRect(0, 0, W * abre, H);
    e.renglones.forEach(function (r, n) {
      var p = suave((s - (k ? 0.2 : 0) - n * 0.07) / 0.5); if (p <= 0) return;
      g.save(); g.beginPath(); g.rect(0, r.y - r.tam * 1.02, W, r.tam * 1.34); g.clip();
      g.font = r.font; g.fillStyle = tinta; g.fillText(r.t, M, r.y + (1 - p) * r.tam * 1.3); g.restore();
    });
    // El logo va en todas las escenas: el video se corta y se comparte por partes.
    g.fillStyle = '#19203b'; g.fillRect(M - 20, 1500, 270, 284); LDLamina.ponLogo(g, M - 12, 1510, 264); g.fillStyle = tinta; g.font = '700 38px ' + f.ui; g.fillText(LDLamina.MARCA.web, M + 276, 1662);
    var ancho = (W - 2 * M - (l.length - 1) * 12) / l.length;
    l.forEach(function (x, n) {
      var px = M + n * (ancho + 12), lleno = n < k ? 1 : n > k ? 0 : quieto ? 0 : Math.min(1, s / x.seg);
      g.globalAlpha = 0.25; g.fillStyle = tinta; g.fillRect(px, 230, ancho, 8); g.globalAlpha = 1; g.fillRect(px, 230, ancho * lleno, 8);
    });
  }
  function html(id) {
    if (!activa()) return '';
    return '<section class="cm" id="' + id + '"><h2>Historia animada</h2><p>Un video vertical de menos de 30 segundos, sin sonido, para historias y estados. Se crea en tu equipo y no se sube a ninguna parte.</p>' +
      '<canvas class="cm-img cm-img--v" width="720" height="1280" role="img" aria-label="Vista previa de la historia animada, con los mismos datos de la imagen"></canvas>' +
      '<div class="ca-actions"><button class="clio-btn" type="button" data-ch="ver">Ver la historia</button><button class="clio-btn clio-btn--primary" type="button" data-ch="crear" hidden>Crear el video</button><button class="clio-btn clio-btn--primary" type="button" data-ch="compartir" hidden>Compartir el video</button><button class="clio-btn" type="button" data-ch="bajar" hidden>Descargar el video</button></div>' +
      '<p class="ca-save" data-ch-m role="status" style="text-align:left"></p><p class="ca-help">Los textos largos se acortan. El detalle queda en la imagen y en el borrador.</p></section>';
  }
  function montar(raiz, id, d) {
    var s = raiz.querySelector('#' + id); if (!s) return;
    var cv = s.querySelector('canvas'), g = cv.getContext('2d'), m = s.querySelector('[data-ch-m]'), h = escenas(d), f = fuentes(), tipo = formato(), turno = 0, rec = null, archivo = null;
    var b = function (k) { return s.querySelector('[data-ch=' + k + ']'); }, di = function (t) { m.textContent = t; };
    g.scale(cv.width / W, cv.height / H);
    function mover(fin) {
      var yo = ++turno, t0 = null;
      (function paso(ahora) {
        if (yo !== turno) return; if (!document.body.contains(s)) { parar(); return; }
        if (t0 === null && ahora) t0 = ahora;
        var t = t0 === null ? 0 : (ahora - t0) / 1000; cuadro(g, h, f, Math.min(t, h.total - 0.001));
        if (t >= h.total) { if (fin) fin(); return; }
        requestAnimationFrame(paso);
      })();
    }
    function quieta() { turno++; cuadro(g, h, f, 0, true); }
    function parar() { turno++; if (rec) { rec.cancelada = true; try { rec.stop(); } catch (e) {} rec = null; } }
    function ocupado(si) { b('ver').disabled = b('crear').disabled = si; }
    function crear() {
      var partes = [], yo;
      try { yo = rec = new MediaRecorder(cv.captureStream(30), { mimeType: tipo, videoBitsPerSecond: 6000000 }); } catch (e) { rec = null; return sinVideo(); }
      yo.ondataavailable = function (ev) { if (ev.data && ev.data.size) partes.push(ev.data); };
      yo.onerror = function () { yo.cancelada = true; rec = null; ocupado(false); quieta(); di('No se pudo crear el video. Usa la imagen de arriba.'); };
      yo.onstop = function () {
        if (yo.cancelada) return; rec = null; ocupado(false);
        var mp4 = /mp4/.test(yo.mimeType || tipo), clase = mp4 ? 'video/mp4' : 'video/webm'; archivo = new File(partes, 'logodemocracy-clio-historia.' + (mp4 ? 'mp4' : 'webm'), { type: clase });
        if (!archivo.size) { archivo = null; return di('No se pudo crear el video. Usa la imagen de arriba.'); }
        b('crear').hidden = true; b('bajar').hidden = false; try { b('compartir').hidden = !(navigator.canShare && navigator.canShare({ files: [archivo] })); } catch (e) {}
        di(mp4 ? 'El video está listo.' : 'El video está listo en formato WebM. Algunas redes no lo aceptan: si te pasa, comparte la imagen.'); (b('compartir').hidden ? b('bajar') : b('compartir')).focus();
      };
      ocupado(true); di('Creando el video. Tarda lo mismo que dura, hasta 20 segundos. Deja esta página a la vista.');
      yo.start(); mover(function () { setTimeout(function () { if (rec === yo) yo.stop(); }, 200); });
    }
    function sinVideo() { b('crear').hidden = true; ocupado(false); di('Tu navegador no puede crear videos. Usa la imagen de arriba o prueba con otro navegador.'); }
    s.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-ch]'); if (!t) return; var a = t.getAttribute('data-ch');
      if (a === 'ver') mover(quieta);
      else if (a === 'crear') crear();
      else if (a === 'bajar') { var x = document.createElement('a'), u = URL.createObjectURL(archivo); x.href = u; x.download = archivo.name; x.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); di('Video descargado.'); }
      else if (a === 'compartir') navigator.share({ files: [archivo] }).catch(function (e) { if (e.name !== 'AbortError') di('No se pudo abrir el menú para compartir. Descarga el video y compártelo desde tu galería.'); });
    });
    // Con la página oculta el navegador deja de dibujar y el video saldría trabado.
    document.addEventListener('visibilitychange', function oculta() {
      if (!document.body.contains(s)) return document.removeEventListener('visibilitychange', oculta);
      if (document.hidden && rec) { parar(); ocupado(false); quieta(); di('Se interrumpió porque saliste de la página. Vuelve a crear el video.'); }
    });
    if (tipo) b('crear').hidden = false; else sinVideo();
    Promise.all([LDLamina.cargar(), document.fonts && document.fonts.ready]).then(function () { if (document.body.contains(s)) quieta(); });
  }
  return { html: html, montar: montar, activa: activa, escenas: escenas };
})();

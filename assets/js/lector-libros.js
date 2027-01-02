/* LogoDemocracy · Lector de libros completos (Project Gutenberg)
 * Lectura paginada como un lector electrónico: el capítulo se reparte en
 * columnas del ancho de la pantalla y se pasa de página moviendo el scroll.
 * Guarda dónde quedaste, mide el tiempo de lectura activa y, al terminar cada
 * capítulo, invita (sin obligar) a escribir en una frase qué te quedó.
 */
(function () {
  'use strict';

  var LS = 'ld-lector-libros';
  var MIN_FONT = 15, MAX_FONT = 28;
  var $ = function (id) { return document.getElementById(id); };
  var flow = $('lbFlow'), stage = $('lbStage');

  var datos = leerLS();
  var aj = Object.assign({ size: 19, font: 'serif', lh: 'normal' }, datos.ajustes || {});
  var libro = null, pal = [], acum = [], total = 0;
  var sec = 0, pag = 0, pags = 1, W = 1;
  var activoHasta = 0, segundos = 0, seccionesVistas = {}, terminadoEnviado = false;

  function leerLS() { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { return {}; } }
  function guardarLS() { try { localStorage.setItem(LS, JSON.stringify(datos)); } catch (e) { /* sin espacio */ } }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function palabras(s) { var m = String(s).match(/\S+/g); return m ? m.length : 0; }
  function fuente() { return libro.meta.independiente ? 'autores' : libro.meta.biblioteca === 'Wikisource' ? 'wikisource' : 'gutenberg'; }
  function registrar(b) { if (window.LDLectura) window.LDLectura.registrar(b); }

  // ───────── Ajustes ─────────
  function aplicarAjustes() {
    var r = document.documentElement.style;
    r.setProperty('--lb-size', aj.size + 'px');
    r.setProperty('--lb-lh', aj.lh === 'amplio' ? '1.85' : (aj.lh === 'junto' ? '1.45' : '1.65'));
    document.body.classList.toggle('lb-sans', aj.font === 'sans');
    document.querySelectorAll('[data-aj="serif"],[data-aj="sans"]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-aj') === aj.font));
    });
    datos.ajustes = aj; guardarLS();
  }

  // ───────── Carga ─────────
  function idLibro() {
    var p = new URLSearchParams(location.search);
    var v = p.get('libro') || '', id = parseInt(v, 10);
    return /^(ws-[a-z0-9-]{1,40}|au-[a-f0-9]{24})$/.test(v) ? v : id > 0 ? id : null;
  }

  function estado(html, conBoton) {
    var el = $('lbEstado');
    el.hidden = false;
    el.innerHTML = html + (conBoton ? '<p><button type="button" class="lb-btn" id="lbReintentar">Reintentar</button> <a class="lb-btn lb-btn--sec" href="/pages/archive-template.html#espacio=libros">Volver a la Academia</a></p>' : '');
    var b = $('lbReintentar'); if (b) b.onclick = cargar;
  }

  function cargar() {
    var id = idLibro();
    if (!id) { estado('<p>No se indicó qué libro abrir.</p>', true); return; }
    estado(LDEspera.html('leer', 'Trayendo el libro desde la biblioteca digital…', 'Los libros largos pueden tardar unos segundos la primera vez.'), false);
    // Un libro de autor independiente sin publicar solo lo abren quien lo escribió y el equipo: por eso va la sesión.
    var propio = /^au-/.test(id), h = { Accept: 'application/json' }, tk = null; try { tk = localStorage.getItem('platform_token'); } catch (e) { /* sin sesión */ }
    if (propio && tk) h.Authorization = 'Bearer ' + tk;
    fetch(propio ? '/api/autores/libros/' + id.slice(3) : '/api/lectura/libros/' + id + '?v=6', { headers: h })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok || !d.ok) throw new Error(d.error || 'No se pudo abrir el libro.'); return d; }); })
      .then(abrir)
      .catch(function (e) { estado('<p>' + esc(LDEspera.texto(e)) + '</p>', true); });
  }

  function abrir(d) {
    libro = d;
    pal = d.secciones.map(function (s) { return s.p.reduce(function (n, p) { return n + palabras(p); }, 0); });
    acum = []; total = 0;
    pal.forEach(function (n, i) { acum[i] = total; total += n; });
    var m = d.meta;
    document.title = m.title + ' — Lector · LogoDemocracy';
    $('lbTitulo').textContent = m.title;
    if (m.lang) flow.setAttribute('lang', m.lang);
    var horas = (total < 20000 ? 'Unos ' + Math.max(5, Math.round(total / 230 / 5) * 5) + ' minutos' : 'Unas ' + Math.round(total / 230 / 60) + ' horas') + ' de lectura.';
    if (m.independiente) document.querySelector('a.lb-iconbtn').href = '/pages/archive-template.html#espacio=independientes';
    if (m.independiente) $('lbCredito').innerHTML = '<span data-no-i18n>' + esc(m.authors.join(', ')) + '</span>. <span>Publicado gratis por su autor, que conserva todos sus derechos.</span> ' + horas + ' <a href="/pages/autores.html#denunciar=' + esc(m.id) + '">Denunciar este libro</a>';
    else $('lbCredito').innerHTML = 'Texto de dominio público, cortesía de <a href="' + esc(m.fuente) + '" target="_blank" rel="noopener">' + esc(m.biblioteca || 'Project Gutenberg') + '</a>' +
      (m.biblioteca === 'Wikisource' ? ' (transcripción con licencia <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noopener">CC BY-SA 4.0</a>)' : '') +
      (m.authors.length ? ' · ' + esc(m.authors.join(', ')) : '') + (m.original ? '. Escrito en español, ' + Number(m.anio) : m.traductor && !m.anio ? '. Traducción de ' + esc(m.traductor) : m.anio ? '. Traducción ' + (m.traductor ? 'de ' + esc(m.traductor) : 'anónima') + ', ' + Number(m.anio) : '') + (m.nota ? '. ' + esc(m.nota) : '') + '. ' + horas;
    $('lbToc').innerHTML = d.secciones.map(function (s, i) {
      return '<li><button type="button" data-sec="' + i + '"><span>' + esc(s.t) + '</span><small>' + Math.round(acum[i] / Math.max(1, total) * 100) + '%</small></button></li>';
    }).join('');
    $('lbEstado').hidden = true;

    var g = (datos.libros || {})[m.id];
    var donde = retomar(g), parte = new URLSearchParams(location.search).get('parte');
    // Un enlace puede pedir una parte («BOOK V»): se abre ahí, salvo que la persona ya tenga este libro empezado.
    if (parte && !g) d.secciones.some(function (s, i) {
      if (s.t !== parte && s.t.indexOf(parte + '.') !== 0 && s.t.indexOf(parte + ' ') !== 0) return false;
      donde = { s: i, r: 0 }; return true;
    });
    mostrarSeccion(donde.s, donde.r);
    actividad();
  }

  // Dónde quedó la persona. Si el índice del libro cambió desde entonces, se busca por el título de la parte o por el avance.
  function retomar(g) {
    if (!g) return { s: 0, r: 0 };
    var ss = libro.secciones, x = (g.pct || 0) / 100 * total;
    if (ss[g.s] && (g.t ? ss[g.s].t === g.t : x >= acum[g.s] - 1 && x <= acum[g.s] + pal[g.s] + 1)) return { s: g.s, r: g.r };
    if (g.t) for (var i = 0; i < ss.length; i++) if (ss[i].t === g.t) return { s: i, r: g.r };
    for (var k = ss.length - 1; k > 0; k--) if (x > acum[k]) break;
    return { s: k, r: Math.max(0, Math.min(1, (x - acum[k]) / Math.max(1, pal[k]))) };
  }

  // ───────── Paginación ─────────
  function parrafo(p) {
    var h = esc(p).replace(/_([^_\n]{1,300})_/g, '<em>$1</em>');
    return p.indexOf('\n') >= 0
      ? '<p class="lb-verso">' + h.split('\n').join('<br>') + '</p>'
      : '<p>' + h + '</p>';
  }

  function finDeSeccion(i) {
    var ultimo = i === libro.secciones.length - 1;
    return '<section class="lb-fin">' +
      '<p class="lb-fin-k">' + (ultimo ? (libro.meta.sigue && !libro.meta.sigue.completa ? 'Hasta aquí llega esta traducción' : 'Terminaste el libro') : 'Fin de esta parte') + '</p>' +
      '<h3>' + esc(libro.secciones[i].t) + '</h3>' +
      '<label for="lbRefl">¿Qué te quedó? Escríbelo en una frase, con tus palabras. Es opcional, pero es lo que convierte leer en comprender.</label>' +
      '<textarea id="lbRefl" maxlength="600" rows="3" placeholder="Ej: el protagonista confunde lo que imagina con lo que ve."></textarea>' +
      '<div class="lb-fin-acc"><button type="button" class="lb-btn lb-btn--sec" id="lbGuardarRefl">Guardar en mi perfil</button>' +
      (ultimo && libro.meta.sigue ? '<a class="lb-btn" href="/pages/lector-libros.html?libro=' + encodeURIComponent(libro.meta.sigue.libro) + '&parte=' + encodeURIComponent(libro.meta.sigue.parte) + '">' + esc(libro.meta.sigue.texto) + ' →</a>' : '') +
      (ultimo ? '<a class="lb-btn" href="/pages/archive-template.html#espacio=' + (libro.meta.independiente ? 'independientes' : 'libros') + '">Volver a la Academia</a>'
              : '<button type="button" class="lb-btn" data-ir="sig">Siguiente: ' + esc(libro.secciones[i + 1].t) + ' →</button>') +
      '</div><p class="lb-small" id="lbReflMsg" role="status"></p>' +
      (ultimo && libro.meta.sigue ? '<p class="lb-small">Puedes leer en inglés y preguntarle al Rey Filósofo en español.</p>' : '') +
    '</section>';
  }

  function mostrarSeccion(i, ratio) {
    sec = Math.max(0, Math.min(libro.secciones.length - 1, i));
    var s = libro.secciones[sec];
    var m = libro.meta, aviso = sec === 0 && m.biblioteca && !m.original ? '<p class="lb-small">Traducción ' + (m.traductor ? 'de ' + esc(m.traductor) : 'anónima') + (m.anio ? ' (' + Number(m.anio) + ')' : '') + '.' + (m.antigua ? ' Conserva la ortografía de su época.' : '') + (m.nota ? ' ' + esc(m.nota) + '.' : '') + '</p>' : '';
    if (m.independiente && sec === 0) aviso = (m.estado !== 'publicado' ? '<p class="lb-small">Este libro todavía no está publicado. Solo lo ven su autor y el equipo.</p>' : '') + (m.fuerte ? '<p class="lb-small">Este libro trata temas fuertes.</p>' : '');
    flow.innerHTML = '<h2 class="lb-h">' + esc(s.t) + '</h2>' + aviso + s.p.map(parrafo).join('') + finDeSeccion(sec);
    $('lbSeccion').textContent = s.t;
    seccionesVistas[sec] = true;
    document.querySelectorAll('#lbToc [data-sec]').forEach(function (b) { b.classList.toggle('is-actual', +b.getAttribute('data-sec') === sec); });
    medir();
    irPagina(Math.round((ratio || 0) * pags), true);
  }

  function medir() {
    W = flow.clientWidth || 1;
    flow.style.setProperty('--lb-col', W + 'px');
    pags = Math.max(1, Math.ceil((flow.scrollWidth - 2) / W));
  }

  function irPagina(n, sinAnimar) {
    pag = Math.max(0, Math.min(pags - 1, n));
    flow.scrollTo({ left: pag * W, behavior: sinAnimar ? 'auto' : 'auto' });
    actualizar();
  }

  function siguiente() {
    actividad();
    if (pag < pags - 1) return irPagina(pag + 1);
    if (sec < libro.secciones.length - 1) mostrarSeccion(sec + 1, 0);
  }
  function anterior() {
    actividad();
    if (pag > 0) return irPagina(pag - 1);
    if (sec > 0) { mostrarSeccion(sec - 1, 1); }
  }

  function porcentaje() {
    return total ? Math.min(100, (acum[sec] + pal[sec] * ((pag + 1) / pags)) / total * 100) : 0;
  }

  var tGuardar = null;
  function actualizar() {
    var pct = porcentaje();
    $('lbPagina').textContent = 'Página ' + (pag + 1) + ' de ' + pags + ' en esta parte';
    $('lbPct').textContent = Math.floor(pct) + '% del libro';
    $('lbBarra').style.width = pct.toFixed(1) + '%';
    clearTimeout(tGuardar);
    tGuardar = setTimeout(function () {
      var m = libro.meta;
      datos.libros = datos.libros || {};
      datos.libros[m.id] = { id: m.id, titulo: m.title, autores: m.authors, cover: m.cover, s: sec, t: libro.secciones[sec].t, r: pags > 1 ? pag / pags : 0, pct: pct, ts: Date.now() };
      guardarLS();
    }, 300);
    var fin = sec === libro.secciones.length - 1 && pag === pags - 1;
    if (fin && !terminadoEnviado) { terminadoEnviado = true; enviarSesion(true); }
  }

  // ───────── Tiempo de lectura activa ─────────
  function actividad() { activoHasta = Date.now() + 3 * 60 * 1000; }
  setInterval(function () {
    if (libro && document.visibilityState === 'visible' && Date.now() < activoHasta) segundos += 15;
  }, 15000);

  function enviarSesion(terminado) {
    if (!libro) return;
    var min = Math.floor(segundos / 60);
    if (min < 1 && !terminado) return;
    segundos -= min * 60;
    registrar({
      tipo: 'sesion', fuente: fuente(), obraId: String(libro.meta.id), titulo: libro.meta.title,
      minutos: Math.max(1, min), avance: Math.round(porcentaje()), terminado: !!terminado,
      secciones: Object.keys(seccionesVistas).length
    });
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') enviarSesion(false); });
  window.addEventListener('pagehide', function () { enviarSesion(false); });

  // ───────── Paneles ─────────
  function panel(id, abrirlo) {
    ['lbIndice', 'lbAjustes'].forEach(function (p) {
      var abre = p === id && abrirlo;
      $(p).hidden = !abre;
      var btn = $(p === 'lbIndice' ? 'lbIndiceBtn' : 'lbAjustesBtn');
      btn.setAttribute('aria-expanded', String(abre));
    });
    document.body.classList.toggle('lb-panel-abierto', !!abrirlo);
  }

  // ───────── Eventos ─────────
  $('lbIndiceBtn').onclick = function () { panel('lbIndice', $('lbIndice').hidden); };
  $('lbAjustesBtn').onclick = function () { panel('lbAjustes', $('lbAjustes').hidden); };
  document.querySelectorAll('[data-cerrar]').forEach(function (b) { b.onclick = function () { panel(null, false); }; });
  $('lbPrev').onclick = anterior;
  $('lbNext').onclick = siguiente;

  $('lbToc').addEventListener('click', function (e) {
    var b = e.target.closest('[data-sec]');
    if (!b || !libro) return;
    panel(null, false);
    mostrarSeccion(parseInt(b.getAttribute('data-sec'), 10), 0);
  });

  $('lbAjustes').addEventListener('click', function (e) {
    var b = e.target.closest('[data-aj]');
    if (!b) return;
    var a = b.getAttribute('data-aj');
    var ratio = pags > 1 ? pag / pags : 0;
    if (a === 'mas') aj.size = Math.min(MAX_FONT, aj.size + 1);
    if (a === 'menos') aj.size = Math.max(MIN_FONT, aj.size - 1);
    if (a === 'serif' || a === 'sans') aj.font = a;
    if (a === 'junto' || a === 'amplio') aj.lh = aj.lh === a ? 'normal' : a;
    aplicarAjustes();
    if (libro) { medir(); irPagina(Math.round(ratio * pags), true); }
  });

  var INTERACTIVO = 'a,button,textarea,input,label,select,summary';
  var swipe = null, ignorarClick = false;
  stage.addEventListener('touchstart', function (e) {
    if (e.target.closest(INTERACTIVO)) { swipe = null; return; }
    var t = e.touches[0]; swipe = { x: t.clientX, y: t.clientY };
  }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (!swipe || !libro) return;
    var t = e.changedTouches[0], dx = t.clientX - swipe.x, dy = t.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      ignorarClick = true; setTimeout(function () { ignorarClick = false; }, 400);
      if (dx < 0) siguiente(); else anterior();
    }
  });
  stage.addEventListener('click', function (e) {
    if (ignorarClick || !libro || e.target.closest(INTERACTIVO)) return;
    if (!$('lbIndice').hidden || !$('lbAjustes').hidden) { panel(null, false); return; }
    var rect = stage.getBoundingClientRect();
    var x = (e.clientX - rect.left) / Math.max(1, rect.width);
    if (x < 0.3) anterior();
    else if (x > 0.7) siguiente();
    else document.body.classList.toggle('lb-inmersivo');
  });
  flow.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ir="sig"]');
    if (b) { e.stopPropagation(); mostrarSeccion(sec + 1, 0); return; }
    if (e.target.id === 'lbGuardarRefl') {
      e.stopPropagation();
      var txt = ($('lbRefl').value || '').trim();
      var msg = $('lbReflMsg');
      if (txt.length < 5) { msg.textContent = 'Escribe al menos una frase corta.'; return; }
      registrar({ tipo: 'reflexion', fuente: fuente(), obraId: String(libro.meta.id), titulo: libro.meta.title, seccion: libro.secciones[sec].t, texto: txt });
      $('lbRefl').value = '';
      msg.textContent = 'Guardado. Lo verás en tu hipótesis de aprendizaje.';
    }
  });
  flow.addEventListener('input', actividad);
  document.addEventListener('keydown', function (e) {
    if (!libro || e.target.closest && e.target.closest('textarea,input')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); siguiente(); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); anterior(); }
    if (e.key === 'Escape') panel(null, false);
  });
  // Evita que el scroll nativo (rueda, foco) desalinee la página.
  flow.addEventListener('scroll', function () {
    if (!libro) return;
    var esperado = pag * W;
    if (Math.abs(flow.scrollLeft - esperado) > 2) {
      var n = Math.round(flow.scrollLeft / W);
      if (n !== pag) { pag = Math.max(0, Math.min(pags - 1, n)); actualizar(); }
      flow.scrollLeft = pag * W;
    }
  });
  var tRes = null;
  window.addEventListener('resize', function () {
    if (!libro) return;
    clearTimeout(tRes);
    var ratio = pags > 1 ? pag / pags : 0;
    tRes = setTimeout(function () { medir(); irPagina(Math.round(ratio * pags), true); }, 150);
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-theme-cycle]')) setTimeout(function () { if (libro) actualizar(); }, 50);
  });

  // Lo que el tutor necesita para responder sobre el libro abierto. Son funciones «get»: el chat las lee
  // al enviar cada pregunta, así siempre recibe la parte que se está leyendo. Los libros son de dominio público.
  var TEXTO_MAX = 14000;
  function textoCercano() {
    var p = libro.secciones[sec].p, i = Math.min(p.length - 1, Math.floor((pags > 1 ? pag / pags : 0) * p.length));
    if (i < 0) return '';
    var a = i, b = i, n = p[i].length;
    for (;;) {
      var mas = false;
      if (b + 1 < p.length && n + p[b + 1].length < TEXTO_MAX) { n += p[++b].length; mas = true; }
      if (a > 0 && n + p[a - 1].length < TEXTO_MAX) { n += p[--a].length; mas = true; }
      if (!mas) break;
    }
    return p.slice(a, b + 1).join('\n\n');
  }
  window.LDLector = {
    activo: function () {
      // Si su autor no lo permite, el tutor no recibe el texto.
      if (!libro || (libro.meta.independiente && !libro.meta.tutor)) return null;
      return {
        title: libro.meta.title, authors: (libro.meta.authors || []).join(', '), module: 'lectura', page: location.pathname,
        get section() { return libro.secciones[sec].t; },
        get content() { return textoCercano(); }
      };
    }
  };

  aplicarAjustes();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (libro) { var r = pags > 1 ? pag / pags : 0; medir(); irPagina(Math.round(r * pags), true); } });
  cargar();
})();

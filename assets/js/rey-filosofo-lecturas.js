/* LogoDemocracy · Rey Filósofo · Estantes de lectura libre
 * - Biblioteca digital: libros completos de dominio público (BIBLIOTECAS), que se leen en /pages/lector-libros.html
 * - Historias ilustradas con licencia CC BY 4.0 (StoryWeaver, Pratham Books), que se leen en StoryWeaver
 * Todo lo que se lee se registra como evidencia (sin nota) en la hipótesis de aprendizaje.
 */
(function () {
  'use strict';

  var LS_LIBROS = 'ld-lector-libros';
  var LS_PEND = 'ld-lectura-pendientes';
  var LENGUAS = [['es', 'Español'], ['en', 'English'], ['fr', 'Français'], ['pt', 'Português']];
  var LENGUAS_LIBROS = LENGUAS.concat([['it', 'Italiano'], ['de', 'Deutsch']]);
  // Las bibliotecas de donde salen los libros. Al sumar una, va aquí su agradecimiento (y su clave en academia.json).
  var BIBLIOTECAS = [
    '<a href="https://www.gutenberg.org" target="_blank" rel="noopener">Project Gutenberg</a>: más de 70.000 libros, preparados por personas voluntarias.',
    '<a href="https://es.wikisource.org" target="_blank" rel="noopener">Wikisource</a>: clásicos en español, transcritos por personas voluntarias.'
  ];
  var NIVELES = [['', 'Todas'], ['facil', 'Primeras lecturas'], ['medio', 'Intermedias'], ['avanzado', 'Más largas']];
  var root = null;
  var st = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function leer(k, def) { try { return JSON.parse(localStorage.getItem(k) || 'null') || def; } catch (e) { return def; } }
  function escribir(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin espacio */ } }
  function lenguaInicial(lenguas) {
    var l = '';
    try { l = (window.LDI18N && LDI18N.current && LDI18N.current()) || ''; } catch (e) { /* sin i18n */ }
    l = String(l || document.documentElement.lang || 'es').slice(0, 2);
    return (lenguas || LENGUAS).some(function (x) { return x[0] === l; }) ? l : 'es';
  }

  // ───────── Evidencia (cola con reintento, igual que Principia) ─────────
  function identidad() {
    var out = { sid: null, token: null };
    try { if (window.LDIdentityProvider) { out.sid = LDIdentityProvider.getSessionId && LDIdentityProvider.getSessionId(); out.token = LDIdentityProvider.getToken && LDIdentityProvider.getToken(); } } catch (e) { /* invitado */ }
    return out;
  }
  var enviando = null;
  function registrar(body) {
    body.cid = 'lc-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    var cola = leer(LS_PEND, []);
    cola.push(body);
    escribir(LS_PEND, cola.slice(-100));
    return vaciar();
  }
  function vaciar() {
    if (enviando || typeof fetch !== 'function') return enviando || Promise.resolve();
    var cola = leer(LS_PEND, []);
    if (!cola.length) return Promise.resolve();
    var id = identidad();
    var headers = { 'Content-Type': 'application/json', 'Accept': 'application/json' };
    if (id.token) headers.Authorization = 'Bearer ' + id.token;
    var cuerpo = Object.assign({}, cola[0]);
    if (id.sid) cuerpo.sessionId = id.sid;
    enviando = fetch('/api/reyfilosofo/aprendizaje/lectura', { method: 'POST', headers: headers, body: JSON.stringify(cuerpo), keepalive: true })
      .then(function (r) {
        if (!(r.ok || r.status === 400)) throw new Error('HTTP ' + r.status);
        var c = leer(LS_PEND, []);
        if (c.length && c[0].cid === cuerpo.cid) c.shift();
        escribir(LS_PEND, c);
        enviando = null;
        return vaciar();
      })
      .catch(function () { enviando = null; });
    return enviando;
  }
  window.LDLectura = { registrar: registrar, vaciar: vaciar };

  // ───────── Datos ─────────
  function api(ruta) {
    return fetch(ruta, { headers: { 'Accept': 'application/json' } }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok || d.ok === false) throw new Error(d.error || 'No se pudo cargar.');
        return d;
      });
    });
  }

  // ───────── Vista ─────────
  function render() {
    var quiere = function (k) { return st.estantes.indexOf(k) >= 0; };
    root.innerHTML =
      (quiere('seguir') ? '<div id="rf-seguir"></div>' : '') +
      (!quiere('libros') ? '' : '<section class="rf-shelf" aria-labelledby="rf-estante-libros">' +
        '<h2 class="rf-shelf-title" id="rf-estante-libros">Biblioteca digital</h2>' +
        '<p class="rf-shelf-lead">Libros completos de dominio público, para leer enteros aquí, como en un lector electrónico: pasas las páginas tocando los bordes y el libro recuerda dónde quedaste.</p>' +
        '<form class="rf-shelf-search" data-f="libros" role="search">' +
          '<input type="search" name="q" placeholder="Título o autor (ej: Cervantes, Quijote)" aria-label="Buscar libros" maxlength="80">' +
          '<select name="lang" aria-label="Idioma">' + LENGUAS_LIBROS.map(function (l) { return '<option value="' + l[0] + '"' + (l[0] === st.libros.lang ? ' selected' : '') + '>' + l[1] + '</option>'; }).join('') + '</select>' +
          '<button type="submit" class="rf2-btn">Buscar</button>' +
        '</form>' +
        '<div id="rf-clasicos"></div>' +
        '<div class="rf-shelf-grid" id="rf-libros-grid" aria-live="polite"></div>' +
        '<div class="rf-shelf-more" id="rf-libros-mas"></div>' +
        '<h3 class="rf-book-t">Gracias a las bibliotecas que hacen esto posible</h3>' +
        BIBLIOTECAS.map(function (b) { return '<p class="rf-hip-small">' + b + '</p>'; }).join('') +
        '<p class="rf-hip-small">Al abrir un libro, el índice dice de qué biblioteca viene.</p>' +
      '</section>') +
      (!quiere('autores') ? '' : '<section class="rf-shelf" aria-label="Libros independientes">' +
        '<form class="rf-shelf-search" data-f="autores" role="search">' +
          '<input type="search" name="q" placeholder="Título o autor" aria-label="Buscar libros" maxlength="80">' +
          '<select name="lang" aria-label="Idioma"><option value="">Todos los idiomas</option>' + LENGUAS_LIBROS.map(function (l) { return '<option value="' + l[0] + '">' + l[1] + '</option>'; }).join('') + '</select>' +
          '<button type="submit" class="rf2-btn">Buscar</button>' +
        '</form>' +
        '<div class="rf-shelf-grid" id="rf-autores-grid" aria-live="polite"></div><div class="rf-shelf-more" id="rf-autores-mas"></div>' +
      '</section>') +
      (!quiere('historias') ? '' : '<section class="rf-shelf" aria-labelledby="rf-estante-historias">' +
        (st.ninos
          ? '<div class="rf-ninos-tips"><strong>Leerle a un niño, incluso antes de que hable, es de lo mejor que podemos hacer por su lenguaje y su curiosidad.</strong>' +
            '<ul><li>Lean juntos unos minutos al día, en el mismo momento (antes de dormir funciona bien).</li>' +
            '<li>Señala los dibujos y pregúntale qué ve, qué cree que pasará, cómo se siente el personaje.</li>' +
            '<li>Repetir el mismo cuento está bien: así aprende a anticipar y a contarlo.</li></ul></div>' +
            '<p class="rf-shelf-lead">Cuentos ilustrados de <a href="https://storyweaver.org.in" target="_blank" rel="noopener">StoryWeaver</a> (Pratham Books), escritos e ilustrados por autores de todo el mundo, con licencia abierta. Están pensados para leerlos en voz alta, con el dibujo grande y el texto grande.</p>'
          : '<h2 class="rf-shelf-title" id="rf-estante-historias">Historias ilustradas</h2>' +
            '<p class="rf-shelf-lead">Historias con dibujos de <a href="https://storyweaver.org.in" target="_blank" rel="noopener">StoryWeaver</a> (Pratham Books), escritas e ilustradas por autores de todo el mundo y publicadas con licencia abierta. Se abren en el lector de StoryWeaver.</p>') +
        '<form class="rf-shelf-search" data-f="historias" role="search">' +
          '<input type="search" name="q" placeholder="Tema (ej: gato, mar, amistad)" aria-label="Buscar historias" maxlength="80">' +
          '<select name="lang" aria-label="Idioma">' + LENGUAS.map(function (l) { return '<option value="' + l[0] + '"' + (l[0] === st.historias.lang ? ' selected' : '') + '>' + l[1] + '</option>'; }).join('') + '</select>' +
          '<button type="submit" class="rf2-btn">Buscar</button>' +
        '</form>' +
        '<div class="rf-chips" role="group" aria-label="Nivel de lectura">' + NIVELES.map(function (n) {
          return '<button type="button" class="rf-chip" data-nivel="' + n[0] + '" aria-pressed="' + (n[0] === st.historias.nivel) + '">' + n[1] + '</button>';
        }).join('') + '</div>' +
        '<div class="rf-shelf-grid rf-shelf-grid--ilus" id="rf-historias-grid" aria-live="polite"></div>' +
        '<div class="rf-shelf-more" id="rf-historias-mas"></div>' +
        '<p class="rf-hip-small">Todas las historias de StoryWeaver usan la licencia <a href="https://creativecommons.org/licenses/by/4.0/deed.es" target="_blank" rel="noopener">CC BY 4.0</a>. En cada una mostramos a quienes la escribieron, la ilustraron y la publicaron.</p>' +
      '</section>');
    if (quiere('seguir')) renderSeguir();
  }

  function renderSeguir() {
    var el = root.querySelector('#rf-seguir');
    var libros = (leer(LS_LIBROS, {}).libros) || {};
    var lista = Object.keys(libros).map(function (k) { return libros[k]; })
      .filter(function (b) { return b && b.id && b.titulo; })
      .sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }).slice(0, 6);
    if (!lista.length) { el.innerHTML = ''; return; }
    el.innerHTML = '<section class="rf-shelf"><h2 class="rf-shelf-title">Sigue leyendo</h2><div class="rf-shelf-row">' +
      lista.map(function (b) {
        var pct = Math.max(0, Math.min(100, Math.round(b.pct || 0)));
        return '<a class="rf-cont" href="/pages/lector-libros.html?libro=' + encodeURIComponent(b.id) + '">' +
          portadaHTML(b.cover, b.titulo, (b.autores || [])[0] || '') +
          '<span class="rf-cont-txt"><strong>' + esc(b.titulo) + '</strong><small>' + esc((b.autores || []).join(', ')) + '</small>' +
          '<span class="rf-progress" aria-label="Avance ' + pct + '%"><span style="width:' + pct + '%"></span></span><small>' + (pct >= 100 ? 'Terminado' : pct + '% leído') + '</small></span>' +
        '</a>';
      }).join('') + '</div></section>';
  }

  // ───── Portadas propias, para los libros que no traen una ─────
  // Un dibujo simple por autor (columnas, olas, estrellas…) con el título y el autor. Sin autor conocido, lo decide el título.
  var COLORES = [['#1f3a5f', '#f2c14e'], ['#7a2e2e', '#f4d9a8'], ['#22574a', '#f0e2b6'], ['#4a2f6b', '#f5c6a5'], ['#8a4b14', '#fbe3b5'], ['#15405a', '#9fd8cb'], ['#5b1f3d', '#f3b8b0'], ['#37402a', '#e6d58a']];
  var POR_AUTOR = [
    [/plat[oó]n/i, 0, 0], [/arist[oó]teles/i, 1, 4], [/s[eé]neca/i, 2, 1], [/kant/i, 3, 5], [/maquiavelo/i, 4, 7], [/rousseau/i, 5, 2], [/voltaire/i, 6, 4],
    [/agust[ií]n/i, 2, 3], [/descartes/i, 4, 5], [/graci[aá]n/i, 7, 6], [/balmes/i, 2, 7], [/rod[oó]/i, 6, 5], [/ingenieros/i, 4, 1], [/homero/i, 8, 0], [/virgilio/i, 8, 1], [/shakespeare/i, 7, 6]
  ];
  var DIBUJOS = [
    function () { var s = '<path d="M30 92 100 62 170 92Z"/><path d="M30 98h140v8H30zM24 178h152v8H24z"/>'; for (var i = 0; i < 5; i++) s += '<path d="M' + (38 + i * 28) + ' 110h12v64h-12z"/>'; return s; },
    function () { var s = ''; for (var i = 0; i < 4; i++) s += '<path fill="none" stroke="currentColor" stroke-width="5" d="M' + (24 + i * 40) + ' 176V80h32v72h-18v-44"/>'; return s; },
    function () { var s = ''; for (var i = 0; i < 4; i++) s += '<path fill="none" stroke="currentColor" stroke-width="7" d="M' + (32 + i * 17) + ' 186V' + 130 + 'a' + (68 - i * 17) + ' ' + (68 - i * 17) + ' 0 0 1 ' + (136 - i * 34) + ' 0v56"/>'; return s; },
    function () { var p = [[36, 86], [70, 66], [104, 92], [146, 70], [168, 112], [126, 138], [84, 128], [48, 160], [110, 178], [158, 170]], s = '<path fill="none" stroke="currentColor" stroke-width="1.5" d="M' + p.map(function (q) { return q.join(' '); }).join('L') + '"/>'; p.forEach(function (q, i) { s += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + (i % 3 ? 4 : 7) + '"/>'; }); return s; },
    function () { var s = ''; for (var y = 0; y < 5; y++) for (var x = 0; x < 6; x++) if ((x + y) % 2) s += '<path d="M' + (28 + x * 24) + ' ' + (64 + y * 24) + 'h24v24h-24z"/>'; return s; },
    function () { var s = ''; [[74, 104], [126, 104], [100, 146]].forEach(function (c) { s += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="38" fill="none" stroke="currentColor" stroke-width="6"/>'; }); return s; },
    function () { var s = '<path d="M98 76h4v112h-4z"/>'; for (var i = 0; i < 4; i++) s += '<path d="M100 ' + (98 + i * 26) + 'c-10-26-36-28-52-26 4 18 24 32 52 26zM100 ' + (98 + i * 26) + 'c10-26 36-28 52-26-4 18-24 32-52 26z"/>'; return s; },
    function () { var s = '<path d="M20 58h160v9H20z"/>'; for (var i = 0; i < 4; i++) s += '<path d="M' + (20 + i * 16) + ' 70h12c0 50-4 80-' + (8 + i * 6) + ' 116h-' + Math.max(4, 12 - i * 4) + 'zM' + (180 - i * 16) + ' 70h-12c0 50 4 80 ' + (8 + i * 6) + ' 116h' + Math.max(4, 12 - i * 4) + 'z"/>'; return s; },
    function () { var s = '<path d="M98 62h4v66h-4zM106 66l40 54h-40zM94 78 66 120h28z"/><path d="M52 128h96l-16 20H68z"/>'; for (var i = 0; i < 3; i++) s += '<path fill="none" stroke="currentColor" stroke-width="5" d="M16 ' + (160 + i * 13) + 'q14-12 28 0t28 0 28 0 28 0 28 0 28 0"/>'; return s; }
  ];
  function renglones(t, ancho, max) {
    var r = [''];
    String(t).split(/\s+/).forEach(function (w) {
      var u = r[r.length - 1];
      if (!u) r[r.length - 1] = w; else if ((u + ' ' + w).length <= ancho) r[r.length - 1] = u + ' ' + w; else r.push(w);
    });
    if (r.length > max) { r = r.slice(0, max); r[max - 1] = r[max - 1].replace(/[\s,.;:]+$/, '') + '…'; }
    return r;
  }
  function portadaPropia(titulo, autor) {
    var h = 0, clave = autor || titulo;
    for (var i = 0; i < clave.length; i++) h = (h * 31 + clave.charCodeAt(i)) >>> 0;
    var fijo = POR_AUTOR.filter(function (x) { return x[0].test(autor); })[0];
    var c = COLORES[fijo ? fijo[2] : h % COLORES.length], dibujo = DIBUJOS[fijo ? fijo[1] : (h >>> 5) % DIBUJOS.length]();
    var larga = Math.max.apply(null, titulo.split(/\s+/).map(function (w) { return w.length; }));
    var cuerpo = titulo.length > 42 || larga > 12 ? 15 : titulo.length > 22 || larga > 9 ? 19 : 24;
    var r = renglones(titulo, Math.floor(300 / cuerpo), 5), y = 222;
    var t = r.map(function (x, n) { return '<tspan style="fill:' + c[1] + '" x="16" y="' + (y + n * cuerpo * 1.12) + '">' + esc(x) + '</tspan>'; }).join('');
    return '<svg viewBox="0 0 200 300" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" color="' + c[1] + '" fill="currentColor" font-family="Literata, Georgia, serif">' +
      '<path fill="' + c[0] + '" d="M0 0h200v300H0z"/><text style="fill:' + c[1] + '" x="16" y="34" font-size="12">' + esc(renglones(autor, 27, 1)[0]) + '</text>' + dibujo +
      '<text style="fill:' + c[1] + '" font-size="' + cuerpo + '" font-weight="600">' + t + '</text></svg>';
  }

  function portadaHTML(src, titulo, autor) {
    if (autor !== undefined) {
      return '<span class="rf-cover">' + (src ? '<img src="' + esc(src) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '') +
        '<span class="rf-cover-ph" aria-hidden="true" data-no-i18n>' + portadaPropia(String(titulo || ''), String(autor || '')) + '</span></span>';
    }
    var ini = esc(String(titulo || '?').trim().charAt(0).toUpperCase());
    return '<span class="rf-cover">' +
      (src ? '<img src="' + esc(src) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '') +
      '<span class="rf-cover-ph" aria-hidden="true">' + ini + '</span></span>';
  }

  function tarjetaLibro(b) {
    return '<a class="rf-book" href="/pages/lector-libros.html?libro=' + encodeURIComponent(b.id) + '">' +
      portadaHTML(b.cover, b.title, (b.authors || [])[0] || '') +
      '<span class="rf-book-t">' + esc(b.title) + '</span>' +
      '<span class="rf-book-a">' + esc((b.authors || []).join(', ') || 'Autor desconocido') + '</span>' +
      (b.nota ? '<span class="rf-book-a">' + esc(b.nota) + '</span>' : '') +
    '</a>';
  }

  function creditos(h) {
    var partes = [];
    if (h.authors.length) partes.push('Texto: ' + h.authors.join(', '));
    if (h.illustrators.length) partes.push('Ilustración: ' + h.illustrators.join(', '));
    if (h.originalAuthors.length && h.originalAuthors.join() !== h.authors.join()) partes.push('Historia original: ' + h.originalAuthors.join(', '));
    if (h.publisher) partes.push('Editorial: ' + h.publisher);
    return partes.join(' · ');
  }

  function tarjetaHistoria(h, i) {
    return '<article class="rf-story">' +
      portadaHTML(h.cover, h.title) +
      '<div class="rf-story-body">' +
        '<h3 class="rf-book-t">' + esc(h.title) + '</h3>' +
        '<span class="rf-tag">' + esc(h.levelText) + '</span>' +
        (h.description ? '<p class="rf-story-d">' + esc(h.description) + '</p>' : '') +
        '<p class="rf-story-c">' + esc(creditos(h)) + ' · ' + esc(h.license) + '</p>' +
        (st.ninos && window.LD_CUENTOS_EMBED
          ? '<a class="rf2-btn rf2-btn--primary" href="/pages/cuento.html?sw=' + encodeURIComponent(h.slug) + '&t=' + encodeURIComponent(h.title) + '&l=' + (st.historias.lang === 'en' ? 'en' : 'es') + '">Leer juntos</a>'
          : '<a class="rf2-btn rf2-btn--primary" href="' + esc(h.url) + '" target="_blank" rel="noopener" data-historia="' + i + '">Leer en StoryWeaver ↗</a>') +
      '</div>' +
    '</article>';
  }

  function cargando(el) { el.innerHTML = '<p class="rf-hip-small rf-shelf-wait">Cargando…</p>'; }
  function error(el, msg, reintento) {
    el.innerHTML = '<div class="rf-shelf-err"><p>' + esc(msg) + '</p><button type="button" class="rf2-btn">Reintentar</button></div>';
    el.querySelector('button').onclick = reintento;
  }

  function nombreLengua(l) { var x = LENGUAS_LIBROS.filter(function (y) { return y[0] === l; })[0]; return x ? x[1] : ''; }

  // Libros independientes: los que publicaron sus propios autores (se suben en pages/autores.html). Tienen su propio espacio en la Academia.
  function cargarAutores(mas) {
    var s = st.autores, grid = root.querySelector('#rf-autores-grid'), masEl = root.querySelector('#rf-autores-mas'), token = ++s.token;
    if (!mas) { s.page = 1; s.items = []; cargando(grid); }
    masEl.innerHTML = '';
    api('/api/autores/libros?page=' + s.page + (s.lang ? '&lang=' + s.lang : '') + (s.q ? '&q=' + encodeURIComponent(s.q) : '')).then(function (d) {
      if (token !== s.token || !root) return;
      s.items = s.items.concat(d.libros || []);
      grid.innerHTML = s.items.length ? s.items.map(tarjetaLibro).join('')
        : '<p style="grid-column:1/-1">' + (s.q ? 'No encontramos libros con esa búsqueda en ese idioma. Prueba con el apellido del autor o con otra palabra del título.' : 'Todavía no hay libros aquí. El primero puede ser el tuyo.') + '</p>';
      if (d.hayMas) {
        masEl.innerHTML = '<button type="button" class="rf2-btn">Ver más libros</button>';
        masEl.querySelector('button').onclick = function () { s.page++; cargarAutores(true); };
      }
    }).catch(function (e) { if (token === s.token && root) error(grid, e.message, function () { cargarAutores(false); }); });
  }

  function cargarLibros(mas) {
    var s = st.libros, grid = root.querySelector('#rf-libros-grid'), masEl = root.querySelector('#rf-libros-mas');
    var clasEl = root.querySelector('#rf-clasicos');
    if (!mas) { s.page = 1; s.items = []; clasEl.innerHTML = ''; clasEl.style.marginBottom = ''; cargando(grid); }
    masEl.innerHTML = '';
    var token = ++s.token;
    api('/api/lectura/libros?v=5&lang=' + s.lang + '&page=' + s.page + (s.q ? '&q=' + encodeURIComponent(s.q) : ''))
      .then(function (d) {
        if (token !== s.token || !root) return;
        if (!mas && d.clasicos && d.clasicos.length) {
          clasEl.style.marginBottom = '24px';
          [['filosofia', 'Filosofía en español'], ['literatura', 'Literatura en español']].forEach(function (e) {
            var de = d.clasicos.filter(function (b) { return b.estante === e[0]; });
            if (!de.length) return;
            var caja = document.createElement('div');
            caja.innerHTML = '<h3 class="rf-book-t">' + e[1] + '</h3><div class="rf-shelf-grid">' + de.slice(0, 6).map(tarjetaLibro).join('') + '</div>' +
              (de.length > 6 ? '<div class="rf-shelf-more"><button type="button" class="rf2-btn">Ver más libros</button></div>' : '');
            var todos = caja.querySelector('.rf-shelf-more button');
            if (todos) todos.addEventListener('click', function () {
              caja.querySelector('.rf-shelf-grid').insertAdjacentHTML('beforeend', de.slice(6).map(tarjetaLibro).join(''));
              todos.parentNode.remove();
            });
            clasEl.appendChild(caja);
          });
        }
        s.items = s.items.concat(d.libros || []);
        var otros = (d.otros || []).filter(function (o) { return nombreLengua(o.lang); });
        grid.innerHTML = s.items.length ? s.items.map(tarjetaLibro).join('')
          : otros.length ? '<div style="grid-column:1/-1"><p>No lo encontramos en ese idioma, pero sí en otro:</p><p>' + otros.map(function (o) {
              return '<button type="button" class="rf2-btn" data-no-i18n data-otra="' + esc(o.lang) + '" data-q="' + esc(o.q) + '">' + esc(nombreLengua(o.lang)) + ' (' + Number(o.total) + ')</button>';
            }).join(' ') + '</p><p class="rf-hip-small">Puedes leerlo en ese idioma y preguntarle al Rey Filósofo en el tuyo.</p></div>'
          : '<p class="rf-hip-small" style="grid-column:1/-1">No encontramos libros con esa búsqueda en ese idioma. Prueba con el apellido del autor o con otra palabra del título.</p>';
        if (d.hayMas) {
          masEl.innerHTML = '<button type="button" class="rf2-btn">Ver más libros</button>';
          masEl.querySelector('button').onclick = function () { s.page++; cargarLibros(true); };
        }
      })
      .catch(function (e) { if (token === s.token && root) error(grid, e.message, function () { cargarLibros(false); }); });
  }

  // Cuentos guardados en la plataforma (los trae el instalador de StoryWeaver): se leen aquí mismo.
  var indices = {};
  function indicePropio(lang) {
    if (!indices[lang]) {
      indices[lang] = fetch('/datos/cuentos/indice-' + lang + '.json', { headers: { Accept: 'application/json' } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { return d && d.cuentos && d.cuentos.length ? d.cuentos : null; })
        .catch(function () { return null; });
    }
    return indices[lang];
  }
  var NIVEL_LOCAL = { facil: ['5', '1'], medio: ['2', '3'], avanzado: ['4'] };
  function sinTildes(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

  function tarjetaCuento(c) {
    var h = { authors: c.autores || [], illustrators: c.ilustradores || [], originalAuthors: c.historiaOriginal || [], publisher: c.editorial };
    return '<article class="rf-story">' +
      portadaHTML(c.portada, c.titulo) +
      '<div class="rf-story-body">' +
        '<h3 class="rf-book-t">' + esc(c.titulo) + '</h3>' +
        '<span class="rf-tag">' + esc(c.nivel === '5' ? 'Primeras lecturas' : 'Nivel ' + c.nivel) + ' · ' + c.paginas + ' páginas</span>' +
        (c.descripcion ? '<p class="rf-story-d">' + esc(c.descripcion) + '</p>' : '') +
        '<p class="rf-story-c">' + esc(creditos(h)) + ' · ' + esc(c.licencia || 'CC BY 4.0') + '</p>' +
        '<a class="rf2-btn rf2-btn--primary" href="/pages/cuento.html?id=' + encodeURIComponent(c.id) + '">Leer juntos</a>' +
      '</div>' +
    '</article>';
  }

  function cargarHistorias(mas) {
    var s = st.historias, grid = root.querySelector('#rf-historias-grid'), masEl = root.querySelector('#rf-historias-mas');
    if (st.ninos && !s.externo) {
      if (!mas) { s.page = 1; cargando(grid); }
      masEl.innerHTML = '';
      var tk = ++s.token;
      indicePropio(s.lang).then(function (lista) {
        if (tk !== s.token || !root) return;
        if (!lista) { s.externo = true; return cargarHistorias(false); }
        var q = sinTildes(s.q), niv = NIVEL_LOCAL[s.nivel];
        var filtrados = lista.filter(function (c) {
          if (niv && niv.indexOf(String(c.nivel)) < 0) return false;
          return !q || sinTildes(c.titulo + ' ' + c.descripcion + ' ' + (c.autores || []).join(' ')).indexOf(q) >= 0;
        });
        var mostrar = filtrados.slice(0, s.page * 12);
        grid.innerHTML = mostrar.length ? mostrar.map(tarjetaCuento).join('')
          : '<p class="rf-hip-small">No hay cuentos con esa búsqueda. Prueba con otra palabra o quita el filtro de nivel.</p>';
        if (filtrados.length > mostrar.length) {
          masEl.innerHTML = '<button type="button" class="rf2-btn">Ver más cuentos</button>';
          masEl.querySelector('button').onclick = function () { s.page++; cargarHistorias(true); };
        }
      });
      return;
    }
    if (!mas) { s.page = 1; s.items = []; cargando(grid); }
    masEl.innerHTML = '';
    var token = ++s.token;
    api('/api/lectura/historias?lang=' + s.lang + '&page=' + s.page + (s.nivel ? '&nivel=' + s.nivel : '') + (s.q ? '&q=' + encodeURIComponent(s.q) : ''))
      .then(function (d) {
        if (token !== s.token || !root) return;
        s.items = s.items.concat(d.historias || []);
        grid.innerHTML = s.items.length ? s.items.map(tarjetaHistoria).join('')
          : '<p class="rf-hip-small">No hay historias con esa búsqueda. Prueba con otra palabra o quita el filtro de nivel.</p>';
        if (d.hayMas) {
          masEl.innerHTML = '<button type="button" class="rf2-btn">Ver más historias</button>';
          masEl.querySelector('button').onclick = function () { s.page++; cargarHistorias(true); };
        }
      })
      .catch(function (e) { if (token === s.token && root) error(grid, e.message, function () { cargarHistorias(false); }); });
  }

  function bind() {
    root.addEventListener('submit', function (e) {
      var f = e.target.closest('form[data-f]');
      if (!f) return;
      e.preventDefault();
      var s = st[f.getAttribute('data-f')];
      s.q = f.q.value.trim();
      if (s.lang !== f.lang.value) { s.elegido = true; s.externo = false; }
      s.lang = f.lang.value;
      if (f.getAttribute('data-f') === 'libros') cargarLibros(false); else if (f.getAttribute('data-f') === 'autores') cargarAutores(false); else cargarHistorias(false);
    });
    root.addEventListener('change', function (e) {
      var f = e.target.closest('form[data-f]');
      if (f && e.target.name === 'lang') f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    });
    root.addEventListener('click', function (e) {
      var otra = e.target.closest('[data-otra]');
      if (otra) {
        var fl = root.querySelector('form[data-f="libros"]');
        st.libros.elegido = true;
        st.libros.lang = fl.lang.value = otra.getAttribute('data-otra');
        st.libros.q = fl.q.value = otra.getAttribute('data-q');
        cargarLibros(false);
        return;
      }
      var chip = e.target.closest('[data-nivel]');
      if (chip) {
        st.historias.nivel = chip.getAttribute('data-nivel');
        root.querySelectorAll('[data-nivel]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === chip)); });
        cargarHistorias(false);
        return;
      }
      var a = e.target.closest('[data-historia]');
      if (a) {
        var h = st.historias.items[parseInt(a.getAttribute('data-historia'), 10)];
        if (h) registrar({ tipo: 'sesion', fuente: 'storyweaver', obraId: String(h.id), titulo: h.title, minutos: 0 });
      }
    });
  }

  function mount(el, opts) {
    if (!el) return;
    opts = opts || {};
    root = el;
    st = {
      estantes: opts.estantes || ['seguir', 'libros', 'historias'],
      ninos: !!opts.ninos,
      autores: { q: '', lang: '', page: 1, items: [], token: 0 },
      libros: { q: '', lang: lenguaInicial(LENGUAS_LIBROS), page: 1, items: [], token: 0 },
      historias: { q: '', lang: lenguaInicial(), nivel: opts.ninos ? 'facil' : '', page: 1, items: [], token: 0 }
    };
    render();
    bind();
    if (st.estantes.indexOf('libros') >= 0) cargarLibros(false);
    if (st.estantes.indexOf('autores') >= 0) cargarAutores(false);
    if (st.estantes.indexOf('historias') >= 0) cargarHistorias(false);
    vaciar();
  }

  // Si la página cambia de idioma, los estantes siguen ese idioma (salvo que la persona haya elegido otro).
  document.addEventListener('ld:langchange', function () {
    if (!root || !document.body.contains(root) || !st) return;
    ['libros', 'historias'].forEach(function (k) {
      var l = lenguaInicial(k === 'libros' ? LENGUAS_LIBROS : LENGUAS);
      if (st[k].elegido || st[k].lang === l) return;
      st[k].lang = l;
      var sel = root.querySelector('form[data-f="' + k + '"] select[name="lang"]');
      if (sel) sel.value = l;
      if (st.estantes.indexOf(k) >= 0) { if (k === 'libros') cargarLibros(false); else cargarHistorias(false); }
    });
  });

  window.ReyFilosofoLecturas = { mount: mount };
})();

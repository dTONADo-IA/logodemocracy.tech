/* =========================================================
   Clío · aplicación (portada, investigar, cuaderno, revisión, lectura)
   Rutas por #hash:
     (vacío)          portada: dos puertas
     #buscar/<texto>  resultados de búsqueda
     #tema/<inquietud> elegir preguntas para investigar un tema (clio-tema.js)
     #exp/<boletín>   mesa de trabajo sin investigación abierta
     #inv/<id>        mesa de trabajo con tu investigación
     #mis             mis investigaciones
     #revision        cola de revisión (solo revisores)
     #rev/<id>        revisar una investigación
     #leer/<id>       leer una investigación publicada
     #contenido/<inv|pub>/<id>  crear contenido desde una investigación
   Contrato: docs/clio/CONTRATO_CLIO_v0.md
   ========================================================= */
(function () {
  'use strict';
  var API = '/api/clio';
  var CASO_AGUA = { titulo: 'El agua en Chile: once años para cambiar una ley', pregunta: 'En 2016 la reforma pasó la Cámara 63 a 32. En 2022, casi nadie votó en contra: 128 a 2. ¿Qué cambió?', boletin: '7543-12', url: '/pages/clio-caso.html', autor: 'Equipo LogoDemocracy' };
  var ETQ = { HECHO: 'Hecho', PATRON: 'Patrón', HIPOTESIS: 'Hipótesis', OPACIDAD: 'Zona oscura', PREGUNTA: 'Pregunta' };
  var ESTADOS = { borrador: 'Borrador', en_revision: 'En revisión', publicada: 'Publicada', devuelta: 'Devuelta', cerrada: 'Cerrada' };
  var root = document.getElementById('clioApp');
  var S = { notaAb: {}, yo: null, inv: null, exp: null, tab: 'exp', abiertas: {}, guardando: null, timer: null, senadoLocal: {}, nominal: {} };

  /* ---------- utilidades ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function token() { try { return window.LDIdentityProvider && LDIdentityProvider.getToken ? LDIdentityProvider.getToken() : null; } catch (e) { return null; } }
  // La investigación rápida de otro país lo lleva al final de su pregunta. Al servidor va aparte, y la pregunta va limpia.
  function apiDe(ruta, op) {
    var q = ''; try { q = decodeURIComponent(location.hash).replace(/^#investigar\//, '').replace(/\/~[a-z]+\d*$/, ''); } catch (e) { /* dirección cortada */ }
    var p = /^#investigar\//.test(location.hash) ? ClioPaquetes.enTexto(q) : ''; op = Object.assign({}, op, p ? { pais: p } : {}); if (p && op.body && op.body.pregunta) op.body = Object.assign({}, op.body, { pregunta: ClioPaquetes.sin(op.body.pregunta) }); return api(ruta, op);
  }
  function api(ruta, op) {
    op = op || {};
    var h = { 'Accept': 'application/json' }; if (op.pais) h['X-Clio-Pais'] = op.pais;
    if (op.body) h['Content-Type'] = 'application/json';
    var t = token(); if (t) h.Authorization = 'Bearer ' + t;
    return fetch(API + ruta, { method: op.method || 'GET', headers: h, body: op.body ? JSON.stringify(op.body) : undefined })
      .then(function (r) {
        if (r.status === 204) return null;
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (!r.ok) { var e = new Error((d && d.error) || ('Error ' + r.status)); e.status = r.status; e.data = d; throw e; }
          return d;
        });
      });
  }
  function region() { var l = window.LDI18N ? LDI18N.current() : 'es'; return l === 'es' ? 'es-CL' : l; }
  // En pantalla, según el idioma elegido. fechaEs: lo que se guarda en el cuaderno o se redacta, siempre en español.
  function fechaEs(iso) { return fecha(iso, 'es-CL'); }
  function fecha(iso, en) {
    if (!iso) return '';
    var d = new Date(String(iso).length === 10 ? iso + 'T12:00:00' : iso);
    return isNaN(d) ? esc(iso) : d.toLocaleDateString(typeof en === 'string' ? en : region(), { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function capa(c) { return '<span class="capa capa--' + c + '">' + ETQ[c] + '</span>'; }
  function go(h) { if (location.hash === h) render(); else location.hash = h; }
  function cargando(t) { root.innerHTML = '<div class="ca">' + LDEspera.html(t ? 'buscar' : 'cargar', t) + '</div>'; }
  function fallo(e, volver) {
    root.innerHTML = '<div class="ca">' + (volver ? '<a class="ca-back" href="' + volver + '">← Volver</a>' : '') +
      LDEspera.error(e, render) + '</div>';
  }
  function pedirSesion() {
    var b = document.querySelector('#ld-header-auth button, #ld-header-auth a');
    if (b) b.click(); else alert('Inicia sesión desde el botón de arriba a la derecha.');
  }
  function yo() {
    if (!token()) { S.yo = null; return Promise.resolve(null); }
    if (S.yo) return Promise.resolve(S.yo);
    return api('/yo').then(function (d) { S.yo = d; pintarLateral(); return d; }).catch(function () { S.yo = null; return null; });
  }

  /* ---------- campo de texto que crece ----------
     Muestra completo lo que se escribe, para poder releerlo y corregirlo. Enter envía; Mayús + Enter agrega una línea. */
  function campoLibre(id, valor, pista, nombre, max, tecla) {
    return '<textarea class="ca-libre" id="' + id + '" rows="1" maxlength="' + max + '" enterkeyhint="' + tecla + '" placeholder="' + pista + '" aria-label="' + nombre + '">' + esc(valor || '') + '</textarea>';
  }
  function crecer(t) { if (!t) return; t.style.height = 'auto'; t.style.height = (t.scrollHeight + t.offsetHeight - t.clientHeight) + 'px'; }
  root.addEventListener('input', function (ev) { if (ev.target.classList.contains('ca-libre')) crecer(ev.target); });
  root.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' || ev.shiftKey || ev.isComposing || !ev.target.classList.contains('ca-libre')) return;
    ev.preventDefault(); ev.target.form.requestSubmit();
  });

  function tr(s) { return window.LDI18N ? LDI18N.t(s) : s; }
  // En qué idiomas pueden venir los textos: el de la pantalla y el de las fuentes del país. El motor lee a través del puente.
  ClioPuente.ambiente = function () {
    var h = '', l = [window.LDI18N ? LDI18N.current() : 'es'], p; try { h = decodeURIComponent(location.hash); } catch (e) {} p = ClioPaquetes.de(ClioPaquetes.enTexto(h.replace(/\/~.*$/, '')) || Pais.actual()); l.push(p && p.lengua);
    return ['pt', 'en', 'fr'].filter(function (x) { return l.indexOf(x) >= 0; }).join(' ');
  };
  ClioPuente.mesPrimero = function () { return Pais.actual() === 'US'; };

  /* ---------- lateral ---------- */
  ClioOpinion.montar(root, api);
  function pintarLateral() {
    var n = document.getElementById('clioSideNav'); if (!n) return;
    var h = location.hash.split('/')[0];
    function a(href, txt, extra) { var cur = (href === '#' ? (h === '' || h === '#') : h === href) ? ' aria-current="page"' : ''; return '<a href="' + href + '"' + cur + '>' + txt + (extra || '') + '</a>'; }
    n.innerHTML = a('#', 'Inicio de Clío') + (token() ? a('#mis', 'Mis investigaciones') : '') + a('#mis-fuentes', 'Mis fuentes') + a('#taller', 'Mis sugerencias', globo(S.yo && S.yo.novedades)) + (S.yo && S.yo.revisor ? a('#revision', 'Revisión', globo(S.yo.porDecidir)) : '');
    pintarNovedad();
  }

  function globo(n) { return n ? ' <b class="tl-globo" data-no-i18n>' + n + '</b>' : ''; }
  // Si decidimos algo sobre una sugerencia suya, se dice en la portada.
  function pintarNovedad() { var e = document.getElementById('caNov'); if (e) e.innerHTML = S.yo && S.yo.novedades ? '<a class="tl-nov" href="#taller">Respondimos a una sugerencia tuya. Mira qué decidimos →</a>' : ''; }

  function origen(x) { return (x.boletin ? '<span>Boletín ' + esc(x.boletin) + '</span>' : '<span>Investigación desde una pregunta</span>') + (x.pais && x.pais !== LDPaises.BASE ? ' · <span data-no-i18n>' + esc(Pais.nombre(x.pais)) + '</span>' : ''); }

  /* ---------- país que se investiga ----------
     Parte en Chile y se recuerda solo en esta pestaña. Es aparte del filtro de las publicadas. */
  var Pais = {
    activa: function () { return !!(window.LDModulos && LDModulos.activo('clio-paises')); },
    nombre: function (p) { return LDPaises.nombre(LDPaises.de(p), idioma()); },
    actual: function () { if (!Pais.activa()) return LDPaises.BASE; var p; try { p = sessionStorage.getItem('clio-pais'); } catch (e) { p = S.pais; } return Pais.conectado(p) ? p : LDPaises.BASE; },
    // Solo se ofrecen los países que Clío sabe consultar. Lo que ya se investigó de otro país se sigue viendo.
    conectado: function (p) { return p === LDPaises.BASE || !!ClioPaquetes.de(p); },
    elegir: function (p) { S.pais = LDPaises.de(p); try { sessionStorage.setItem('clio-pais', S.pais); } catch (e) {} },
    // El selector, ordenado por región: así se encuentra un país aunque sean muchos.
    porRegion: function (sel) { var n = function (x) { return { id: x, nombre: Pais.nombre(x) }; }; return LDPaises.LUGARES.map(function (c) { return c[2].map(function (r) { return '<optgroup label="' + esc(tr(r[1])) + '">' + Pais.opciones(r[2].filter(Pais.conectado).map(n).sort(function (a, b) { return a.nombre.localeCompare(b.nombre, idioma()); }), sel) + '</optgroup>'; }).join(''); }).join(''); },
    opciones: function (l, sel) { return l.map(function (p) { return '<option data-no-i18n value="' + p.id + '"' + (p.id === sel ? ' selected' : '') + '>' + esc(p.nombre) + '</option>'; }).join(''); }
  };
  function idioma() { return window.LDI18N ? LDI18N.current() : 'es'; }
  function pintarPais() {
    var d = document.getElementById('caPais'); if (!d || !Pais.activa()) return;
    var p = Pais.actual(), chile = p === LDPaises.BASE, sola = !!ClioPaquetes.de(p), r = document.getElementById('caRapida'), foco = document.activeElement && document.activeElement.id === 'caPaisS';
    d.innerHTML = '<label for="caPaisS">País que quieres investigar</label><select id="caPaisS">' + Pais.porRegion(p) + '</select>' +
      '<p class="cp-cuantas"><a href="/pages/clio-fuentes.html#f-' + p.toLowerCase() + '"><b data-no-i18n>' + (ClioCuantas.paises[p] || '') + '</b> <span>fuentes en este país</span></a> <a href="#mis-fuentes">Agregar las mías</a></p>' + '<details class="cp-det"><summary>Qué alcanza Clío en este país</summary><div class="cp-alc" role="status">' + ClioAlcance.html(p) + '</div></details>' + PorPais.cuidado(p);
    if (r) r.hidden = !chile && !sola || !LDModulos.activo('clio-rapida');
    // Un país que solo se investiga desde fuera: si la conexión es de adentro, las puertas se cierran con su explicación.
    var ps = document.querySelector('#caBuscarF .cl-puertas'); if (ps) ps.hidden = false;
    PorPais.puede(p).then(function (x) { if (x.puede || Pais.actual() !== p || !document.getElementById('caPais')) return; if (ps) ps.hidden = true; d.querySelector('.cp-det').open = true; var al = d.querySelector('.cp-alc'), av = document.createElement('p'); av.textContent = tr(x.aviso); al.textContent = ''; al.appendChild(av); var cu = d.querySelector('.pp-cuida'); if (cu) cu.remove(); });
    var s = document.getElementById('caPaisS'); s.addEventListener('change', function () { Pais.elegir(s.value); pintarPais(); }); if (foco) s.focus();
  }
  // Filtro de las publicadas: solo ofrece países que tienen alguna.
  function filtrarPub() {
    var d = document.getElementById('caPubF'), ul = document.getElementById('caPub'); if (!d || !ul || !Pais.activa()) return;
    var hay = {}, sel = S.pubPais || ''; ul.querySelectorAll('li').forEach(function (li) { hay[li.getAttribute('data-pais') || LDPaises.BASE] = 1; });
    if (sel && !hay[sel]) sel = S.pubPais = '';
    d.innerHTML = '<label for="caPubS">Filtrar por país</label><select id="caPubS"><option value="">Todos los países</option>' + Pais.opciones(LDPaises.lista(idioma()).filter(function (p) { return hay[p.id]; }), sel) + '</select>';
    ul.querySelectorAll('li').forEach(function (li) { li.hidden = !!sel && (li.getAttribute('data-pais') || LDPaises.BASE) !== sel; });
    var s = document.getElementById('caPubS'); s.addEventListener('change', function () { S.pubPais = s.value; filtrarPub(); document.getElementById('caPubS').focus(); });
  }

  // Con el camino rápido activo, primero se elige entre rápido y completo.
  function camino(q) { return (Pais.actual() === LDPaises.BASE || !!ClioPaquetes.de(Pais.actual())) && window.LDModulos && LDModulos.activo('clio-rapida') && q.length >= 5 ? '#investigar/' : '#tema/'; }
  /* ---------- portada ---------- */
  function vPortada() {
    root.innerHTML = '<header class="cl-cab"><div class="cl-w"><div id="caNov"></div>' +
        '<h1>¿Qué hay detrás de lo que te inquieta?</h1>' +
        '<p class="ca-lead"><strong>Clío te pasa las piezas. El rompecabezas lo armas tú.</strong> <span>Busca noticias, documentos oficiales y estudios del país que elijas.</span> <span>Cuando lo armas, mira contigo si las piezas calzan.</span></p>' +
        '<div id="caPais" class="cp-pais"></div><form class="ca-search cl-inicio" id="caBuscarF" role="search">' + campoLibre('caQ', '', '¿Qué te inquieta?', '¿Qué te inquieta?', 400, 'search') +
          '<div class="cl-puertas" role="group" aria-label="Cómo quieres investigar"><button class="cl-puerta" type="submit" id="caRapida" value="rapida"><b>Investigación rápida</b><span>Unos 5 minutos. Clío busca y te hace unas seis preguntas.</span></button><button class="cl-puerta" type="submit" value="fondo"><b>Investigación a fondo</b><span>A tu ritmo. Tú eliges las preguntas, buscas en cada fuente y llevas tu cuaderno.</span></button></div></form>' +
        '<div class="ca-ex" role="group" aria-label="Ideas para empezar">' + ['las pensiones', 'la cuenta de la luz', 'las listas de espera en salud', 'las crisis ambientales'].map(function (q) { return '<button class="ca-chip" data-q="' + q + '">' + q + '</button>'; }).join('') + '</div><p class="cl-como"><a class="clio-btn" href="#como">Cómo funciona</a> <a class="clio-btn" href="/pages/clio-fuentes.html">Dónde busca Clío</a></p>' +
      '</div></header><div class="cl-portada"><div id="caSigue"></div>' +
        '<section class="cf cf--amarillo ca-pub"><div class="cl-w"><h2>Investigaciones publicadas</h2>' +
          '<p>Casos cerrados y revisados. Se leen en unos cinco minutos, pista por pista.</p>' +
          '<div id="caPubF" class="cp-pais cp-pais--pub"></div><ul class="ca-list" id="caPub"><li><a class="ca-item" href="' + CASO_AGUA.url + '"><span class="ca-item-t">' + esc(CASO_AGUA.titulo) + '</span><span class="ca-item-m">Boletín ' + CASO_AGUA.boletin + ' · ' + esc(CASO_AGUA.autor) + '</span></a></li></ul>' +
        '<p><a class="clio-btn" href="#paises">Ver por país</a></p></div></section>' +
      '<div class="ca ca--portada">' + ClioEquipo.intro() + ClioOpinion.aviso() + '<p class="ca-muted">Cada investigación pasa por revisión antes de publicarse. Así se cuida que cada afirmación tenga su fuente.</p><p><a href="/pages/clio-mejoras.html">Cómo mejora Clío con lo que propone la gente</a></p></div>' +
      '<section class="cf cf--celeste ca-saber"><div class="cl-w"><h2>¿Cuánto te deja saber tu país?</h2><p>Comparamos qué información pública puede revisar cualquier persona, por continente, región y país.</p><a class="clio-btn" href="/pages/clio-transparencia.html">Ver la comparación</a></div></section>' +
    '</div>';
    document.getElementById('caBuscarF').addEventListener('submit', function (e) { e.preventDefault(); var q = document.getElementById('caQ').value.trim(); var modo = e.submitter && e.submitter.value; if (!q) return void document.getElementById('caQ').focus(); go((Pais.actual() === LDPaises.BASE && /^[\d.]+(-\d+)?$/.test(q) ? '#buscar/' : modo === 'fondo' ? '#tema/' : camino(q)) + encodeURIComponent(modo !== 'fondo' && camino(q) === '#investigar/' ? ClioPaquetes.con(q, Pais.actual()) : q)); });
    LDModulos.listo.then(function () { var ra = document.getElementById('caRapida'); if (ra) ra.hidden = camino('una idea') !== '#investigar/'; pintarPais(); filtrarPub(); Fichas.sigue(); });
    root.querySelectorAll('[data-q]').forEach(function (b) { b.addEventListener('click', function () { var i = document.getElementById('caQ'); i.value = window.LDI18N ? LDI18N.t(b.getAttribute('data-q')) : b.getAttribute('data-q'); crecer(i); root.querySelectorAll('[data-q]').forEach(function (z) { z.setAttribute('aria-pressed', z === b); }); }); });
    api('/publicadas').then(function (l) {
      var ul = document.getElementById('caPub'); if (!ul || !l || !l.length) return;
      ul.insertAdjacentHTML('beforeend', l.map(function (x) {
        return '<li data-pais="' + LDPaises.de(x.pais) + '"><a class="ca-item" href="/pages/clio-caso.html?id=' + esc(x.id) + '"><span class="ca-item-t">' + esc(x.titulo) + '</span><span class="ca-item-m">' + origen(x) + ' · ' + esc(x.autorNombre || '') + ' · ' + fecha(x.publicadaAt) + '</span></a></li>';
      }).join('')); filtrarPub(); misPublicadas();
    }).catch(function () {});
  }

  /* ---------- búsqueda ---------- */
  function vBuscar(q) {
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Buscar proyectos de ley</h1>' +
      '<p class="ca-lead">Cuéntale a Clío qué te inquieta, con tus palabras, o escribe un número de boletín. Clío busca los proyectos de ley que tratan ese tema y te muestra qué palabras usó para buscar.</p>' +
      '<form class="ca-search" id="caBuscarF" role="search">' + campoLibre('caQ', q, '¿Qué te inquieta?', '¿Qué te inquieta?', 400, 'search') + '<button class="clio-btn clio-btn--primary" type="submit">Buscar</button></form>' +
      '<div id="caRes">' + (q ? LDEspera.html('buscar', 'Consultando al Congreso…', 'Los datos vienen de los sitios oficiales, que a veces responden lento.') : '') + '</div></div>';
    document.getElementById('caBuscarF').addEventListener('submit', function (e) { e.preventDefault(); var v = document.getElementById('caQ').value.trim(); if (v) go('#buscar/' + encodeURIComponent(v)); });
    crecer(document.getElementById('caQ'));
    if (!q) { document.getElementById('caQ').focus(); return; }
    try { sessionStorage.setItem('clio-inquietud', q); } catch (e) {}
    api('/buscar?q=' + encodeURIComponent(q)).then(function (d) {
      var box = document.getElementById('caRes'); if (!box) return;
      var h = (d.avisos || []).map(function (a) { return '<div class="ca-note ca-note--warn">' + esc(a) + '</div>'; }).join('');
      if (d.terminos && d.terminos.length) h += '<div class="ca-ficha" style="margin:10px 0"><span class="ca-kicker">Cómo buscó Clío</span><div class="ca-ex">' + d.terminos.map(function (t) { return '<span class="ca-chip" title="' + esc(t.variantes.join(', ')) + '">' + esc(t.palabra) + (t.variantes.length > 1 ? ' <span class="ca-muted">+ ' + esc(t.variantes.slice(1, 4).join(', ')) + (t.variantes.length > 4 ? '…' : '') + '</span>' : '') + '</span>'; }).join('') + '</div>' +
        (d.total ? '<p class="ca-help">' + d.total + ' proyectos mencionan alguna de estas palabras' + (d.total_todas != null ? ' (' + d.total_todas + ' con todas)' : '') + '. Primero van los que coinciden con todo. Elige uno para abrir su expediente.</p>' : '') + '</div>';
      if (!d.resultados.length && !(d.avisos || []).length) h += '<div class="ca-note">No encontré proyectos para «' + esc(q) + '». Prueba describiéndolo de otra forma.</div>';
      else h += '<ul class="ca-list">' + d.resultados.map(function (r) {
        return '<li><a class="ca-item" href="#exp/' + encodeURIComponent(r.boletin) + '"><span class="ca-item-t">' + esc(r.titulo) + '</span><span class="ca-item-m">Boletín ' + esc(r.boletin) +
          (r.ley ? ' · Ley ' + esc(r.ley) : '') + (r.estado ? ' · ' + esc(r.estado) : '') + (r.iniciativa ? ' · ' + esc(r.iniciativa) : '') + (r.fecha_ingreso ? ' · ingresó ' + fecha(r.fecha_ingreso) : '') + '</span>' + (r.coincidencias && r.coincidencias.length ? (r.cobertura === 'parte' ? '<span class="ca-item-m"><strong>Coincide con una parte</strong>' + (r.faltan && r.faltan.length ? ': no menciona «' + r.faltan.map(esc).join('», «') + '»' : '') + '</span>' : '') + '<span class="ca-item-m">Apareció por: ' + r.coincidencias.map(function (c) { return c.variante === c.palabra ? '«' + esc(c.palabra) + '»' : '«' + esc(c.variante) + '» (por ' + esc(c.palabra) + ')'; }).join(', ') + '</span>' : '') + '</a></li>';
      }).join('') + '</ul>';
      if (d.tipo === 'tema') h += '<section id="caDisc"><h2>En lo que se discutió en el Congreso</h2><p class="ca-help">La búsqueda anterior solo revisa títulos. Esta busca dentro de las sesiones e informes de cada proyecto y puede tardar hasta un minuto.</p><button class="clio-btn" type="button">Buscar en las discusiones</button><div aria-live="polite"></div></section>';
      if (d.tipo === 'tema') h += '<div class="ca-note"><span>¿Ninguno responde a tu inquietud? Puedes investigar el tema sin partir de una ley.</span><div class="ca-actions"><a class="clio-btn" href="#tema/' + encodeURIComponent(q) + '">Investigar el tema</a></div></div>';
      box.innerHTML = h;
      var disc = document.querySelector('#caDisc button'); if (disc) disc.addEventListener('click', function () { buscarDiscusiones(palabrasTema(q, d.terminos), disc); });
    }).catch(function (e) { var box = document.getElementById('caRes'); if (box) box.innerHTML = LDEspera.error(e, function () { vBuscar(q); }); });
  }
  // Las palabras del tema tal como se escribieron: esta búsqueda distingue tildes y no necesita «me preocupa».
  function palabrasTema(q, terminos) {
    var plano = function (t) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
    return q.split(/[^0-9A-Za-zÀ-ÿ]+/).filter(function (w) { return w && (terminos || []).some(function (t) { return plano(w).indexOf(plano(t.palabra)) === 0; }); }).join(' ') || q;
  }
  function buscarDiscusiones(q, boton) {
    var sal = boton.nextElementSibling; boton.disabled = true;
    LDEspera.en(sal, 'buscar', 'Buscando en las discusiones del Congreso (puede tardar hasta un minuto)…');
    api('/discusiones?q=' + encodeURIComponent(q)).then(function (r) {
      boton.remove();
      sal.innerHTML = '<p class="ca-help">Busqué: <b data-no-i18n>' + esc(r.buscado) + '</b></p>' + (!r.resultados.length ? '<p>No encontré menciones. Escribe las palabras con sus tildes o prueba con otras.</p>' :
        '<p class="ca-help">Que se haya mencionado al tratar un proyecto no significa que el proyecto trate de eso. Abre el documento para leer el contexto.</p><ul class="ca-list">' + r.resultados.map(function (x) {
          return '<li><div class="ca-item"><a class="ca-item-t" href="' + esc(/^https?:/.test(x.url) ? x.url : '#') + '" target="_blank" rel="noopener" data-no-i18n lang="es">' + esc(x.titulo) + ' ↗</a><span class="ca-item-m">' + (x.fecha ? fecha(x.fecha) : 'sin fecha') + '</span>' +
            (x.boletin ? '<span class="ca-item-m"><a href="#exp/' + encodeURIComponent(x.boletin) + '">Abrir su expediente en Clío</a></span>' : '') + '</div></li>';
        }).join('') + '</ul>');
    }).catch(function (e) { boton.disabled = false; sal.innerHTML = '<div class="ca-note ca-note--warn">' + esc(LDEspera.texto(e)) + '</div>'; });
  }

  /* ---------- mesa de trabajo ---------- */
  var LISTO = {};   // la investigación sin boletín ya se dibujó: no hay expediente que cargar
  function vMesa(boletin, invId) {
    cargando('Armando el expediente con datos oficiales…');
    S.tab = S.tab || 'exp';
    var pInv = invId ? api('/investigaciones/' + encodeURIComponent(invId)) : Promise.resolve(null);
    pInv.then(function (inv) {
      S.inv = inv;
      if (inv && !inv.boletin) return Promise.all([Tema.preparar(), yo()]).then(function () { S.exp = null; if (S.tab === 'ia') S.tab = 'exp'; pintarMesa(); return Promise.reject(LISTO); });
      var bol = inv ? inv.boletin : boletin;
      return Promise.all([cargarExpediente(bol), yo(), S.estante ? null : api('/estante').then(function (x) { S.estante = x; }).catch(function () {}), window.LDModulos && LDModulos.listo]);
    }).then(function (r) {
      S.exp = r[0];
      if (!S.inv && token()) {
        // ¿Ya tienes una investigación abierta sobre este boletín?
        return api('/investigaciones').then(function (l) {
          var x = (l || []).filter(function (i) { return i.boletin === S.exp.meta.boletin && i.estado !== 'publicada'; })[0];
          if (x) { location.replace('#inv/' + x.id); return 'redirigido'; }
        }).catch(function () {});
      }
    }).then(function (r) { if (r !== 'redirigido') pintarMesa(); })
      .catch(function (e) { if (e !== LISTO) fallo(e, invId ? '#mis' : '#buscar'); });
  }
  function cargarExpediente(bol, denuevo) {
    var sen = (S.inv && S.inv.senado) || S.senadoLocal[bol];
    return sen ? api('/expediente/' + encodeURIComponent(bol), { method: 'POST', body: { senado: sen } }) : api('/expediente/' + encodeURIComponent(bol) + (denuevo ? '?r=' + Date.now() : ''));
  }
  function inquietud() { try { return sessionStorage.getItem('clio-inquietud') || ''; } catch (e) { return ''; } }
  function editable() { return S.inv && (S.inv.estado === 'borrador' || S.inv.estado === 'devuelta'); }
  function pinned(ref) { return !!(S.inv && S.inv.pistas.some(function (p) { return p.ref === ref; })); }
  function pinBtn(ref) {
    if (!S.inv) return '<button class="ca-pin" data-pin="' + esc(ref) + '" aria-label="Guardar como pista" title="Guardar como pista">☆</button>';
    var on = pinned(ref);
    return '<button class="ca-pin" data-pin="' + esc(ref) + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Quitar de las pistas' : 'Guardar como pista') + '"' + (editable() ? '' : ' disabled') + '>' + (on ? '★' : '☆') + '</button>';
  }
  function itemPorRef(ref) {
    var e = S.exp, x;
    if ((x = e.hitos.filter(function (h) { return h.id === ref; })[0])) return { tipo: 'hito', capa: 'HECHO', titulo: x.titulo, detalle: [x.etapa, x.camara].filter(Boolean).join(' · '), fecha: x.fecha, url: x.fuente.humano };
    if ((x = e.votaciones.filter(function (v) { return v.id === ref; })[0])) return { tipo: 'votacion', capa: 'HECHO', titulo: 'Votación en ' + x.camara + ': ' + (x.tema || x.tipo || ''), detalle: x.si + ' a favor, ' + x.no + ' en contra, ' + (x.abst || 0) + ' abstenciones', fecha: x.fecha, url: x.fuente.humano };
    if ((x = e.patrones.filter(function (p) { return p.id === ref; })[0])) return { tipo: 'patron', capa: 'PATRON', titulo: x.titulo + (x.valor ? ': ' + x.valor : ''), detalle: x.detalle || x.formula, fecha: null, url: null };
    if ((x = e.opacidades.filter(function (o) { return o.id === ref; })[0])) return { tipo: 'opacidad', capa: 'OPACIDAD', titulo: x.titulo, detalle: x.texto, fecha: x.desde || null, url: null };
    if (ref.indexOf('CV:') === 0 && S.cv && S.cv.res) {
      var va = S.exp.votaciones.filter(function (v) { return v.id === S.cv.a; })[0], vb = S.exp.votaciones.filter(function (v) { return v.id === S.cv.b; })[0];
      return { tipo: 'patron', capa: 'PATRON', titulo: 'Cambio de voto: ' + S.cv.res.cambiaron.length + ' parlamentarios entre dos votaciones',
        detalle: (va ? etiquetaVot(va) : '') + ' → ' + (vb ? etiquetaVot(vb) : '') + '. ' + S.cv.res.cambiaron.slice(0, 25).map(function (x) { return x.nombre + ' (' + x.de + '→' + x.a + ')'; }).join('; '), fecha: vb ? vb.fecha : null, url: null };
    }
    return null;
  }

  function secFicha() {
    var e = S.exp, f = e.ficha, h = '';
    h += '<div class="ca-ficha">' + capa('HECHO') + ' <span class="ca-date">consultado ' + fecha(e.meta.consultado) + '</span>' +
      '<dl><dt>Ingresó</dt><dd>' + fecha(f.fecha_ingreso) + ' · ' + esc(f.iniciativa || '') + (f.camara_origen ? ' en ' + esc(f.camara_origen) : '') + '</dd>' +
      (f.estado || f.etapa ? '<dt>Estado</dt><dd>' + esc(f.estado || f.etapa) + (f.subetapa ? ' · ' + esc(f.subetapa) : '') + '</dd>' : '') +
      (f.ley ? '<dt>Ley</dt><dd>N° ' + esc(f.ley) + (f.fecha_publicacion ? ', publicada ' + fecha(f.fecha_publicacion) : '') + (f.fuente_ley ? ' <span class="ca-date">(' + esc(f.fuente_ley) + ')</span>' : '') + '</dd>' : '<dt>Ley</dt><dd class="ca-muted">No informada por las fuentes consultadas</dd>') +
      (f.autores && f.autores.length ? '<dt>Autores</dt><dd>' + f.autores.map(esc).join('; ') + '</dd>' : '') +
      (f.materias && f.materias.length ? '<dt>Materias</dt><dd>' + f.materias.map(esc).join('; ') + '</dd>' : '') +
      '</dl><div class="ca-src">Fuentes: ' + e.meta.fuentes.map(function (s) { return '<a href="' + esc(s.humano) + '" target="_blank" rel="noopener">' + esc(s.nombre) + ' ↗</a>'; }).join('') +
      (f.link_mocion ? '<a href="' + esc(f.link_mocion) + '" target="_blank" rel="noopener">Texto original ↗</a>' : '') +
      (f.link_ley ? '<a href="' + esc(f.link_ley) + '" target="_blank" rel="noopener">La ley en LeyChile ↗</a>' : '') + '</div>' + estadoFuentes() + '</div>';

    return h;
  }
  var NOMBRE_ESTADO = { consultada: 'consultada', sin_registros: 'consultada, sin registros', error: 'no respondió', pendiente: 'falta tu copia', copia_incorporada: 'copia incorporada', copia_guardada: 'no respondió: uso la última copia guardada', copia_incompleta: 'copia incompleta' };
  function estadoFuentes() {
    var ef = S.exp.meta.estado_fuentes; if (!ef) return '';
    var li = [['Cámara', ef.camara], ['BCN', ef.bcn], ['Senado', ef.senado]];
    if (S.prensa && S.prensa.res) li.push(['Prensa', S.prensa.res.articulos && S.prensa.res.articulos.length ? 'consultada' : 'sin_registros']);
    var h = '<p class="ca-help" style="margin-top:8px">Estado de las fuentes: ' + li.map(function (x) { return esc(x[0]) + ' <strong>' + esc(NOMBRE_ESTADO[x[1]] || x[1]) + '</strong>'; }).join(' · ') + '.</p>';
    if (ef.bcn === 'error') h += '<div class="ca-note ca-note--warn"><span>La Biblioteca del Congreso no respondió, así que faltan trámites. Puedes volver a pedirlos, o traer los datos del Senado: también incluyen la tramitación de ambas cámaras.</span><div class="ca-actions"><button class="clio-btn" data-act="bcn-reintentar">Volver a pedirlos</button></div><p class="ca-save" id="caBcnMsg" aria-live="polite"></p></div>';
    if (ef.bcn === 'copia_guardada') h += '<div class="ca-note ca-note--warn"><span>La Biblioteca del Congreso no respondió. Los trámites vienen de una copia del ' + fecha((S.exp.meta.bcn || {}).guardado) + ': puede faltar lo ocurrido después.</span><div class="ca-actions"><button class="clio-btn" data-act="bcn-reintentar">Volver a pedirlos</button></div><p class="ca-save" id="caBcnMsg" aria-live="polite"></p></div>';
    if (ef.senado === 'copia_incompleta') h += '<div class="ca-note ca-note--warn">La copia del Senado parece cortada: puede faltar parte de la tramitación. Vuelve a copiarla completa cuando puedas.</div>';
    return h;
  }
  function citas(ids) {
    if (!ids || !ids.length) return '';
    var e = S.exp, todos = e.hitos.concat(e.votaciones);
    var t = ids.slice(0, 8).map(function (id) { var x = todos.filter(function (y) { return y.id === id; })[0]; return x ? '<a href="#" class="ca-cita" data-cita="' + esc(id) + '">' + esc(id) + '</a> (' + fecha(x.fecha) + ')' : esc(id); });
    return '<p class="ca-date">Hechos usados: ' + t.join(', ') + (ids.length > 8 ? ' y ' + (ids.length - 8) + ' más' : '') + '</p>';
  }
  function secCalculos() {
    var e = S.exp, f = e.ficha, h = '';
    if (e.patrones.length) {
      h += '<h2>Lo que Clío calculó</h2><p class="ca-muted">Cálculos repetibles con los hechos de abajo. No explican por qué pasó algo: te dicen dónde mirar.</p>';
      e.patrones.forEach(function (p) {
        h += '<div class="ca-row ca-row--PATRON"><div class="ca-row-main"><div class="ca-row-head">' + capa('PATRON') + '<span class="ca-row-t">' + esc(p.titulo) + (p.valor ? ': ' + esc(p.valor) : '') + '</span></div>' +
          (p.detalle ? '<p>' + esc(p.detalle) + '</p>' : '') +
          (p.etapas ? '<div class="ca-stages">' + p.etapas.map(function (s) { var max = Math.max.apply(null, p.etapas.map(function (x) { return x.dias; })) || 1; return '<div class="ca-stage"><span>' + esc(s.etapa) + '</span><span class="ca-date">' + s.dias + ' días</span><i style="width:' + Math.max(2, Math.round(100 * s.dias / max)) + '%"></i></div>'; }).join('') + '</div>' : '') +
          (p.pregunta ? '<p class="ca-q">' + esc(p.pregunta) + '</p>' : '') + '<p class="ca-date">Cálculo: ' + esc(p.formula) + '</p>' + citas(p.entradas) + '</div>' + pinBtn(p.id) + '</div>';
      });
    }
    return h;
  }
  function secZonas() {
    var e = S.exp, f = e.ficha, h = '';
    if (e.opacidades.length) {
      h += '<h2>Zonas oscuras</h2><p class="ca-muted">Lo que no se puede saber con datos públicos. También es un hallazgo.</p>';
      e.opacidades.forEach(function (o) {
        h += '<div class="ca-row ca-row--OPACIDAD"><div class="ca-row-main"><div class="ca-row-head">' + capa('OPACIDAD') + '<span class="ca-row-t">' + esc(o.titulo) + '</span>' + (o.desde ? '<span class="ca-date">' + fecha(o.desde) + ' → ' + fecha(o.hasta) + '</span>' : '') + '</div><p>' + esc(o.texto) + '</p></div>' + (o.temporal ? '' : pinBtn(o.id)) + '</div>';
      });
    }
    return h;
  }
  function secVotaciones() {
    var e = S.exp, f = e.ficha, h = '';
    if (e.votaciones.length) {
      h += '<h2>Votaciones (' + e.votaciones.length + ')</h2><p class="ca-muted">Agrupadas por etapa. Toca ☆ en las que quieras usar como pista.</p>';
      var gv = [];
      e.votaciones.forEach(function (v) { var k = v.camara + ' · ' + (v.etapa || 'Sin etapa'); var g = gv.filter(function (x) { return x.k === k; })[0]; if (!g) gv.push(g = { k: k, items: [] }); g.items.push(v); });
      gv.forEach(function (g) {
        var key = 'v:' + g.k, ab = S.abiertas[key], vis = ab ? g.items : g.items.slice(0, 4);
        h += '<div class="ca-etapa"><span>' + g.k.split(' · ').map(function (x) { return '<b>' + esc(x) + '</b>'; }).join(' · ') + '</span><span>' + g.items.length + '</span></div>';
        vis.forEach(function (v) {
          var t = (v.si || 0) + (v.no || 0) + (v.abst || 0) || 1, nom = v.nominal && v.nominal.length ? v.nominal : S.nominal[v.idCamara];
          h += '<div class="ca-row" id="h-' + esc(v.id) + '"><div class="ca-row-main"><div class="ca-row-head">' + capa('HECHO') + '<span class="ca-date">' + esc(v.id) + ' · ' + fecha(v.fecha) + ' · ' + esc(v.camara) + (v.resultado ? ' · ' + esc(v.resultado) : '') + '</span></div>' +
            '<div>' + esc(String(v.tema || v.tipo || 'Votación').slice(0, 220)) + (String(v.tema || '').length > 220 ? '…' : '') + '</div>' +
            '<div class="ca-bar" aria-hidden="true"><span class="f" style="width:' + (100 * (v.si || 0) / t) + '%"></span><span class="c" style="width:' + (100 * (v.no || 0) / t) + '%"></span><span class="a" style="width:' + (100 * (v.abst || 0) / t) + '%"></span></div>' +
            '<p>' + v.si + ' a favor · ' + v.no + ' en contra · ' + (v.abst || 0) + ' abstenciones' + (v.pct_favor != null ? ' · ' + v.pct_favor + '% a favor' : '') + (v.quorum ? ' · quórum ' + esc(v.quorum) : '') + '</p>' +
            (nom && nom.length ? '<details open><summary class="ca-more">Cómo votó cada uno (' + nom.length + ')</summary><ul class="ca-nominal">' + nom.map(function (n) { return '<li><span class="ca-v-' + esc(n.voto) + '">' + esc(n.voto) + '</span> · ' + esc(n.nombre) + '</li>'; }).join('') + '</ul></details>'
              : nom ? '<p class="ca-muted">La Cámara no entregó el detalle de esta votación.</p>'
              : v.idCamara ? '<button class="ca-more" data-nom="' + esc(v.idCamara) + '">Ver cómo votó cada diputado</button>' : '') +
            '</div>' + pinBtn(v.id) + '</div>';
        });
        if (g.items.length > 4) h += '<button class="ca-more" data-ab="' + esc(key) + '">' + (ab ? 'Mostrar menos' : 'Ver las ' + (g.items.length - 4) + ' votaciones restantes') + '</button>';
      });
    }
    return h + htmlVotSenado();
  }
  /* Votaciones del Senado según la BCN (función nueva: solo si está activa en el panel de control). Se piden con un botón y nunca reemplazan las que copió una persona. */
  function sumarVotSenado() {
    var e = S.exp, r = S.votSen && S.votSen[e.meta.boletin]; if (!r || !r.votaciones || e.votaciones.some(function (v) { return /^V[SB]/.test(v.id); })) return;
    var fu = { nombre: 'BCN · datos abiertos', url: r.url, humano: r.url, consultado: r.consultado, oficial: true };
    r.votaciones.forEach(function (v) { v.fuente = fu; });
    e.votaciones = e.votaciones.concat(r.votaciones).sort(function (a, b) { return a.fecha.localeCompare(b.fecha); });
  }
  function htmlVotSenado() {
    var e = S.exp, r = S.votSen && S.votSen[e.meta.boletin];
    if (!window.LDModulos || !LDModulos.activo('clio-votaciones') || (e.meta.senado && e.meta.senado.votaciones)) return '';
    if (!r) return '<section class="ca-vs"><h3>Votaciones del Senado</h3><p class="ca-help">La Biblioteca del Congreso (BCN) publica parte de ellas, con el voto de cada senador. Puede tardar hasta un minuto.</p><div class="ca-actions"><button class="clio-btn" data-act="votsen">Buscar en la BCN</button></div><p class="ca-save" id="caVsMsg" aria-live="polite" style="text-align:left"></p></section>';
    var n = r.votaciones.length, c = r.cobertura, ult = e.hitos.length ? e.hitos[e.hitos.length - 1].fecha : '', sin = r.votaciones.filter(function (v) { return v.sin_atribuir; }).length;
    return '<section class="ca-vs"><h3>Votaciones del Senado</h3><p>' + (n ? 'Encontradas en la BCN: ' + n + '. Están en la lista, con el voto de cada senador.' : 'La BCN no tiene votaciones del Senado para este proyecto. Eso no significa que no se haya votado.') + '</p>' +
      (r.cortada ? '<p>Son tantas que la lista puede estar incompleta.</p>' : '') +
      (sin ? '<p>Votaciones en que la BCN no dice el nombre o el voto de alguien: ' + sin + '. Clío no atribuye esos votos.</p>' : '') +
      '<div class="ca-note' + (ult > c.hasta ? ' ca-note--warn' : '') + '"><strong>Lo que puede faltar.</strong> <span>La BCN tiene votaciones del Senado desde ' + c.desde + ' hasta el ' + fecha(c.hasta) + ', y no todas.</span>' +
      (ult > c.hasta ? ' <span>Este proyecto tuvo trámites después de esa fecha.</span>' : '') + ' <span>Para completarlas, usa el paso del Senado.</span></div>' +
      (n ? '<p class="ca-help">Los cálculos del expediente no incluyen estas votaciones.</p>' : '') +
      '<p class="ca-date"><a href="' + esc(r.url) + '" target="_blank" rel="noopener">Ver el proyecto en la BCN ↗</a></p></section>';
  }
  function secLinea() {
    var e = S.exp, f = e.ficha, h = '';
    h += '<h2>Línea de tiempo (' + e.hitos.length + ' trámites)</h2><p class="ca-muted">Cada paso oficial del proyecto, ordenado por fecha. Guarda como pista los que te llamen la atención.</p>';
    var grupos = [];
    e.hitos.forEach(function (x) { var g = grupos[grupos.length - 1]; if (!g || g.etapa !== (x.etapa || 'Sin etapa')) grupos.push(g = { etapa: x.etapa || 'Sin etapa', items: [] }); g.items.push(x); });
    grupos.forEach(function (g, gi) {
      var abierta = S.abiertas[gi], vis = abierta ? g.items : g.items.slice(0, 6);
      h += '<div class="ca-etapa"><span>' + esc(g.etapa) + '</span><span>' + g.items.length + '</span></div>';
      vis.forEach(function (x) {
        h += '<div class="ca-row" id="h-' + esc(x.id) + '"><div class="ca-row-main"><div class="ca-row-head">' + capa('HECHO') + '<span class="ca-date">' + fecha(x.fecha) + (x.camara ? ' · ' + esc(x.camara) : x.recibe ? ' · se dio cuenta en ' + (x.recibe === 'Senado' ? 'el Senado' : 'la Cámara') : '') + '</span></div><div>' + esc(x.titulo) + '</div>' +
          '<p class="ca-date">' + esc(x.id) + (x.origen ? ' · fuente: ' + (x.fuente && x.fuente.humano ? '<a href="' + esc(x.fuente.humano) + '" target="_blank" rel="noopener">' + esc(x.origen) + ' ↗</a>' : esc(x.origen)) : '') + '</p></div>' + pinBtn(x.id) + '</div>';
      });
      if (g.items.length > 6) h += '<button class="ca-more" data-etapa="' + gi + '">' + (abierta ? 'Mostrar menos' : 'Ver los ' + (g.items.length - 6) + ' trámites restantes') + '</button>';
    });
    return h;
  }
  function nominalDe(v) { return v.nominal && v.nominal.length ? v.nominal : (v.idCamara ? S.nominal[v.idCamara] : null); }
  function normNombre(n) { return String(n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]/g, ' ').split(/\s+/).filter(Boolean).sort().join(' '); }
  function votoCorto(v) { v = String(v || ''); return /^s[ií]$|afirm/i.test(v) ? 'Sí' : /^no$|contra|negat/i.test(v) ? 'No' : /absten/i.test(v) ? 'Abstención' : /pareo/i.test(v) ? 'Pareo' : /dispens/i.test(v) ? 'Dispensado' : v || '—'; }
  // Clave estable: el identificador del diputado si la Cámara lo entrega; si no, el nombre normalizado.
  function clavePar(x) { return x.id ? 'id:' + x.id : 'n:' + normNombre(x.nombre); }
  var CATEG = [['si_no', 'De Sí a No'], ['no_si', 'De No a Sí'], ['a_abst', 'Votó y luego se abstuvo'], ['desde_abst', 'Se abstuvo y luego votó'], ['pareo', 'Pareo o dispensa en una de las dos'], ['otro', 'Otro cambio'], ['entro', 'Solo registrado en la segunda votación'], ['salio', 'Solo registrado en la primera votación']];
  function compararVotos(a, b) {
    var ma = {}, mb = {}, res = { cambiaron: [], iguales: 0, soloA: [], soloB: [], por: {}, porId: 0, repetidos: [] };
    CATEG.forEach(function (c) { res.por[c[0]] = []; });
    // Si dos registros comparten la misma clave (por ejemplo, dos nombres iguales al normalizarlos) no se pisan:
    // esa clave se excluye de la comparación y se avisa.
    function cargar(lista, m) { var dup = {}; lista.forEach(function (x) { var k = clavePar(x); if (m[k]) dup[k] = 1; else m[k] = x; }); Object.keys(dup).forEach(function (k) { res.repetidos.push(m[k].nombre); delete m[k]; }); return dup; }
    var d1 = cargar(nominalDe(a), ma), d2 = cargar(nominalDe(b), mb);
    Object.keys(d1).concat(Object.keys(d2)).forEach(function (k) { delete ma[k]; delete mb[k]; });
    Object.keys(ma).forEach(function (k) {
      if (!mb[k]) { res.soloA.push(ma[k].nombre); res.por.salio.push({ nombre: ma[k].nombre }); return; }
      if (k.indexOf('id:') === 0) res.porId++;
      var va = votoCorto(ma[k].voto), vb = votoCorto(mb[k].voto);
      if (va === vb) { res.iguales++; return; }
      var c = va === 'Sí' && vb === 'No' ? 'si_no' : va === 'No' && vb === 'Sí' ? 'no_si' : (va === 'Sí' || va === 'No') && vb === 'Abstención' ? 'a_abst' : va === 'Abstención' && (vb === 'Sí' || vb === 'No') ? 'desde_abst' : /Pareo|Dispensado/.test(va + vb) ? 'pareo' : 'otro';
      var item = { nombre: ma[k].nombre, de: va, a: vb, cat: c }; res.cambiaron.push(item); res.por[c].push(item);
    });
    Object.keys(mb).forEach(function (k) { if (!ma[k]) { res.soloB.push(mb[k].nombre); res.por.entro.push({ nombre: mb[k].nombre }); } });
    res.cambiaron.sort(function (x, y) { return x.cat.localeCompare(y.cat) || x.nombre.localeCompare(y.nombre); });
    return res;
  }
  function etiquetaVot(v) { return fecha(v.fecha) + ' · ' + v.camara + ' · ' + String(v.tema || v.tipo || 'Votación').slice(0, 70) + ' (' + v.si + '–' + v.no + ')'; }
  function secCambioVoto() {
    var e = S.exp, vs = e.votaciones.filter(function (v) { return v.idCamara || (v.nominal && v.nominal.length); });
    var h = '<h2>Quién cambió su voto</h2><p class="ca-muted">Elige dos votaciones de la misma cámara. Clío compara, parlamentario por parlamentario, cómo votó en cada una.</p>';
    if (vs.length < 2) return h + '<p class="ca-muted">Hacen falta al menos dos votaciones con detalle por parlamentario.</p>';
    var cv = S.cv || {}, opts = function (sel) { return vs.map(function (v) { return '<option value="' + esc(v.id) + '"' + (sel === v.id ? ' selected' : '') + '>' + esc(etiquetaVot(v)) + '</option>'; }).join(''); };
    var defA = cv.a || vs[0].id, defB = cv.b || vs[vs.length - 1].id;
    h += '<div class="ca-nb-block"><label class="ca-lab" for="caCvA">Primera votación</label><select id="caCvA">' + opts(defA) + '</select>' +
      '<label class="ca-lab" for="caCvB">Segunda votación</label><select id="caCvB">' + opts(defB) + '</select>' +
      '<div class="ca-actions"><button class="clio-btn clio-btn--primary" data-act="cv-comparar">Comparar</button></div><p class="ca-save" id="caCvMsg" aria-live="polite"></p>';
    if (cv.res) {
      var r = cv.res, ref = 'CV:' + cv.a + ':' + cv.b, cls = function (v) { return v === 'Sí' ? 'Si' : v === 'No' ? 'No' : ''; };
      h += '<div class="ca-row ca-row--PATRON"><div class="ca-row-main"><div class="ca-row-head">' + capa('PATRON') + '<span class="ca-row-t">' + r.cambiaron.length + ' cambiaron su voto · ' + r.iguales + ' votaron igual</span></div>';
      // Con las votaciones de la BCN es fácil comparar artículos distintos: el aviso va antes de los nombres.
      var ojo = '<div class="ca-note ca-note--warn">Ojo: estas dos votaciones parecen de distinto alcance (por ejemplo, en general y un artículo). Una diferencia puede deberse a que votaron cosas distintas.</div>', antes = /^VB/.test(cv.a);
      if (cv.alcanceDistinto && antes) h += ojo;
      CATEG.forEach(function (c) {
        var xs = r.por[c[0]]; if (!xs.length) return;
        h += '<details' + (c[0] === 'si_no' || c[0] === 'no_si' ? ' open' : '') + '><summary class="ca-more">' + esc(c[1]) + ' (' + xs.length + ')</summary><ul class="ca-nominal">' +
          xs.map(function (x) { return '<li>' + esc(x.nombre) + (x.de ? ': <span class="ca-v-' + cls(x.de) + '">' + esc(x.de) + '</span> → <span class="ca-v-' + cls(x.a) + '">' + esc(x.a) + '</span>' : '') + '</li>'; }).join('') + '</ul></details>';
      });
      if (r.repetidos && r.repetidos.length) h += '<div class="ca-note ca-note--warn">No comparé a ' + r.repetidos.map(esc).join(', ') + ': aparece' + (r.repetidos.length > 1 ? 'n' : '') + ' más de una vez con el mismo nombre y no puedo saber cuál voto es de quién.</div>';
      if (cv.alcanceDistinto && !antes) h += ojo;
      h += '<p class="ca-help">Aparecer en una sola votación no significa que la persona se incorporó o dejó el Congreso: puede no haber votado o no estar registrada.</p>';
      h += '<p class="ca-q">Un cambio de voto no prueba nada por sí solo. ¿Qué cambió en el texto o en el contexto entre ambas votaciones?</p><p class="ca-date">Cálculo: misma persona en ambas votaciones (' + (r.porId ? 'por identificador de la Cámara' : 'por nombre') + '), voto distinto. Hechos usados: ' + esc(cv.a) + ', ' + esc(cv.b) + '</p></div>' + pinBtn(ref) + '</div>';
    }
    return h + '</div>';
  }
  function preguntasDisponibles() {
    var e = S.exp, c = configActual(), out = [];
    (c.preguntas || []).forEach(function (p) { out.push({ texto: p, de: 'Tu receta' }); });
    e.patrones.forEach(function (p) { if (p.pregunta) out.push({ texto: p.pregunta, de: p.titulo }); });
    e.opacidades.forEach(function (o) { if (o.pregunta) out.push({ texto: o.pregunta, de: o.titulo }); });
    return out;
  }
  function secPreguntas() {
    var ps = preguntasDisponibles(), mias = S.inv ? S.inv.notas.filter(function (n) { return n.capa === 'PREGUNTA'; }).map(function (n) { return n.texto; }) : [];
    var h = '<h2>Preguntas abiertas</h2><p class="ca-muted">Las preguntas que deja el expediente. Llévate a tu cuaderno las que quieras responder.</p>';
    ps.forEach(function (p, k) {
      var ya = mias.indexOf(p.texto) >= 0;
      h += '<div class="ca-row"><div class="ca-row-main"><div class="ca-row-head"><span class="capa capa--PREGUNTA">Pregunta</span><span class="ca-date">' + esc(p.de) + '</span></div><div>' + esc(p.texto) + '</div></div>' +
        (S.inv ? '<button class="ca-pin" data-preg="' + k + '" aria-pressed="' + ya + '" aria-label="Llevar al cuaderno"' + (editable() && !ya ? '' : ' disabled') + '>' + (ya ? '✓' : '+') + '</button>' : '') + '</div>';
    });
    mias.filter(function (m) { return !ps.some(function (p) { return p.texto === m; }); }).forEach(function (m) {
      h += '<div class="ca-row"><div class="ca-row-main"><div class="ca-row-head"><span class="capa capa--PREGUNTA">Pregunta</span><span class="ca-date">Tuya</span></div><div>' + esc(m) + '</div></div></div>';
    });
    return h;
  }
  function palabrasDe(titulo) {
    var V = ' de la el los las del en y a que por para con sobre se su sus al un una ley proyecto reforma crea regula sistema general nacional modifica modifican establece establecen normas materia cuerpos legales diversos indica orden fin efecto ';
    var vistos = {};
    return String(titulo || '').toLowerCase().replace(/[^a-záéíóúñü\s]/g, ' ').split(/\s+/)
      .filter(function (w) { return w.length > 3 && V.indexOf(' ' + w + ' ') < 0 && !vistos[w] && (vistos[w] = 1); }).slice(0, 3);
  }
  // Tema del proyecto: sus materias oficiales dicen mejor de qué trata que las primeras palabras del título.
  function temaDe(f) {
    var t = (f.materias || []).map(function (m) { return palabrasDe(m).join(' '); }).filter(Boolean).slice(0, 2);
    return t.length ? t.join(', ') : palabrasDe(f.titulo).join(', ');
  }
  function momentosDe(e) {
    var momentos = [], vistos = {};
    e.hitos.concat(e.votaciones).forEach(function (x) {
      var f = x.fecha, d = x.titulo || ('Votación en ' + x.camara + ': ' + String(x.tema || '').slice(0, 60));
      if (!f || vistos[f]) return; vistos[f] = 1; momentos.push({ f: f, d: d });
    });
    return momentos.sort(function (a, b) { return a.f.localeCompare(b.f); });
  }
  function opcionesMomento(sel) { return momentosDe(S.exp).map(function (m) { return '<option value="' + m.f + '"' + (sel === m.f ? ' selected' : '') + '>' + fecha(m.f) + ' · ' + esc(String(m.d).slice(0, 70)) + '</option>'; }).join(''); }
  var PERIODOS = [[15, '15 días antes y después'], [45, 'Un mes y medio antes y después'], [90, 'Tres meses antes y después']];
  function opcionesPeriodo(sel) { return PERIODOS.map(function (o) { return '<option value="' + o[0] + '"' + ((sel || 45) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join(''); }
  function secPrensa() {
    var e = S.exp, P = S.prensa || {};
    var palabras = P.palabras != null ? P.palabras : temaDe(e.ficha);
    var h = '<h2>Prensa de la época</h2><p class="ca-muted">Busca noticias de medios chilenos publicadas cerca de un momento del proyecto. Una noticia prueba que un medio publicó algo, no que lo publicado sea cierto.</p>';
    h += '<div class="ca-nb-block"><label class="ca-lab" for="caPrM">Momento</label><select id="caPrM">' + opcionesMomento(P.fecha) + '</select>' +
      '<label class="ca-lab" for="caPrQ">Palabras para buscar (separadas por comas)</label><input type="text" id="caPrQ" value="' + esc(palabras) + '">' +
      '<label class="ca-lab" for="caPrD">Período</label><select id="caPrD">' + opcionesPeriodo(P.dias) + '</select>' +
      '<div class="ca-actions"><button class="clio-btn clio-btn--primary" data-act="prensa-buscar">Buscar noticias</button></div><p class="ca-save" id="caPrMsg" aria-live="polite" style="text-align:left"></p>';
    var r = P.res;
    if (r) {
      if (r.desde) h += '<p class="ca-help">Buscado entre el ' + fecha(r.desde) + ' y el ' + fecha(r.hasta) + (r.motor ? ' · con ' + esc(r.motor) : '') + '.</p>';
      if (r.aviso) h += '<div class="ca-note ' + (r.cobertura ? '' : 'ca-note--warn') + '">' + esc(r.aviso) + '</div>';
      if (r.fuera_de_periodo) h += '<p class="ca-help">' + (r.fuera_de_periodo === 1 ? 'Dejé fuera 1 noticia porque se publicó en otra fecha.' : 'Dejé fuera ' + r.fuera_de_periodo + ' noticias porque se publicaron en otras fechas.') + '</p>';
      (r.articulos || []).forEach(function (a, k) {
        var ya = S.inv && S.inv.notas.some(function (n) { return n.url === a.url; });
        h += '<div class="ca-row"><div class="ca-row-main"><div class="ca-row-head">' + capa('HECHO') + '<span class="ca-date">' + (a.fecha ? (a.tipo_fecha === 'registro_gdelt' ? 'registrada por GDELT el ' : 'publicada el ') + fecha(a.fecha) + ' · ' : 'sin fecha de publicación · ') + esc(a.medio) + '</span></div><a href="' + esc(a.url) + '" target="_blank" rel="noopener">' + esc(a.titulo) + ' ↗</a>' + (a.resumen ? '<p>' + esc(a.resumen) + '…</p>' : '') + '</div>' +
          (S.inv ? '<button class="ca-pin" data-prensa="' + k + '" aria-pressed="' + !!ya + '" aria-label="Guardar como hecho en el cuaderno"' + (editable() && !ya ? '' : ' disabled') + '>' + (ya ? '✓' : '+') + '</button>' : '') + '</div>';
      });
      if (r.sin_fecha && r.sin_fecha.length) h += '<details style="margin-top:10px"><summary class="ca-more">Sin fecha de publicación verificable (' + r.sin_fecha.length + ')</summary><p class="ca-help">No se puede saber si son de la época. Revísalas antes de usarlas.</p><ul class="ca-nominal">' + r.sin_fecha.map(function (a) { return '<li><a href="' + esc(a.url) + '" target="_blank" rel="noopener">' + esc(a.titulo) + ' ↗</a> · ' + esc(a.medio) + '</li>'; }).join('') + '</ul></details>';
      if (r.guiadas) h += '<p class="ca-kicker" style="margin-top:12px">Búsquedas guiadas (las haces tú)</p><div class="ca-ex">' + r.guiadas.map(function (g) { return '<a class="ca-chip" href="' + esc(g.url) + '" target="_blank" rel="noopener">' + esc(g.nombre) + ' ↗</a>'; }).join('') + '</div><p class="ca-help">Si encuentras algo útil, agrégalo en tu cuaderno como hecho, con su enlace.</p>';
    }
    return h + '</div>';
  }
  function personasDe(f) { return (f.autores || []).slice(0, 10).map(function (a) { return String(a).split(',').reverse().join(' ').replace(/\s+/g, ' ').trim().toLowerCase().replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); }); }); }
  function textoAudiencia(a) {
    return 'Audiencia de lobby del ' + fechaEs(a.fecha) + ' con ' + a.autoridad + '. Asistió: ' + (a.asistentes || 'no informado') + '.' + (a.representados ? ' En representación de: ' + a.representados + '.' : '') + (a.materia ? ' Materia registrada: «' + a.materia.replace(/\.$/, '') + '».' : '');
  }
  function htmlAudiencias(tipo, titulo, b, ref) {
    if (!b) return '';
    var h = '<h3 style="margin-top:18px">' + titulo + '</h3>';
    if (b.error) return h + '<div class="ca-note ca-note--warn">InfoLobby no respondió a esta parte de la búsqueda. Intenta de nuevo en un rato.</div>';
    if (!b.audiencias.length) return h + '<p class="ca-muted">No encontré audiencias registradas en ese período. Puede que estén escritas con otras palabras: esto no prueba que no hubo reuniones.</p>';
    if (b.hay_mas) h += '<div class="ca-note ca-note--warn">Hay más audiencias de las que muestro. Acorta el período o usa palabras más precisas.</div>';
    b.audiencias.forEach(function (a, k) {
      var ya = S.inv && S.inv.notas.some(function (n) { return n.url === a.url; }), d = Math.round((new Date(a.fecha + 'T12:00:00Z') - new Date(ref + 'T12:00:00Z')) / 864e5);
      h += '<div class="ca-row"><div class="ca-row-main ca-lob"><div class="ca-row-head">' + capa('HECHO') + '<span class="ca-date">' + fecha(a.fecha) + '</span><span class="ca-date">' + (d === 0 ? 'el mismo día' : Math.abs(d) + (Math.abs(d) === 1 ? ' día' : ' días') + (d < 0 ? ' antes' : ' después')) + '</span></div>' +
        '<div class="ca-row-t">' + esc(a.autoridad) + '</div><p><span>Asistió:</span> <span>' + (a.asistentes ? esc(a.asistentes) : 'no informado') + '</span></p>' +
        (a.representados ? '<p><span>En representación de:</span> <span>' + esc(a.representados) + '</span></p>' : '') +
        (a.materia ? '<p><span>Materia registrada:</span> <span>' + esc(a.materia) + '</span></p>' : '') +
        '<p class="ca-src"><a href="' + esc(a.url) + '" target="_blank" rel="noopener">Ver la ficha oficial ↗</a></p></div>' +
        (S.inv ? '<button class="ca-pin" data-lobby="' + tipo + ':' + k + '" aria-pressed="' + !!ya + '" aria-label="Guardar como hecho en el cuaderno"' + (editable() && !ya ? '' : ' disabled') + '>' + (ya ? '✓' : '+') + '</button>' : '') + '</div>';
    });
    return h;
  }
  function secLobby() {
    var f = S.exp.ficha, Q = S.lobby || {}, r = Q.res;
    var pers = Q.personas != null ? Q.personas : personasDe(f).join(', '), tema = Q.temas != null ? Q.temas : temaDe(f);
    var g = function (q) { return 'https://www.google.com/search?q=' + encodeURIComponent('site:infolobby.cl ' + q); };
    var h = '<h2>Cruce con lobby</h2><p class="ca-muted">InfoLobby es el registro público de reuniones de lobby con autoridades, obligatorio desde el 28 de noviembre de 2014. Una reunión cerca de una votación es una coincidencia que vale la pena mirar, no una prueba de influencia.</p>';
    h += '<div class="ca-nb-block"><label class="ca-lab" for="caLoM">Momento</label><select id="caLoM">' + opcionesMomento(Q.fecha) + '</select>' +
      '<label class="ca-lab" for="caLoP">Autoridades (separadas por comas)</label><input type="text" id="caLoP" value="' + esc(pers) + '" placeholder="Nombre y apellidos">' +
      (pers ? '' : '<p class="ca-help">Este proyecto no informa autores. Puedes escribir el nombre de una autoridad o buscar solo por tema.</p>') +
      '<label class="ca-lab" for="caLoT">Temas (separados por comas)</label><input type="text" id="caLoT" value="' + esc(tema) + '">' +
      '<label class="ca-lab" for="caLoD">Período</label><select id="caLoD">' + opcionesPeriodo(Q.dias) + '</select>' +
      '<div class="ca-actions"><button class="clio-btn clio-btn--primary" data-act="lobby-buscar">Buscar audiencias</button></div><p class="ca-save" id="caLoMsg" aria-live="polite" style="text-align:left"></p>';
    if (Q.error) h += '<div class="ca-note ca-note--warn">' + esc(Q.error) + '</div>';
    if (r) {
      h += '<p class="ca-help">Buscado entre el ' + fecha(r.desde) + ' y el ' + fecha(r.hasta) + '.</p>';
      if (r.sin_registro) h += '<div class="ca-note ca-note--warn">En esas fechas todavía no existía el registro de lobby. Es una zona oscura: no se puede saber quién se reunió con quién.</div>';
      else h += htmlAudiencias('temas', 'Sobre el tema, con cualquier autoridad', r.temas, Q.fecha) + htmlAudiencias('personas', 'Con esas autoridades, sobre cualquier tema', r.personas, Q.fecha);
    }
    h += '<details style="margin-top:12px"><summary class="ca-more">Buscar a mano en InfoLobby</summary><div class="ca-ex">' +
      personasDe(f).slice(0, 8).map(function (n) { return '<a class="ca-chip" href="' + esc(g('"' + n + '"')) + '" target="_blank" rel="noopener">' + esc(n) + ' ↗</a>'; }).join('') +
      '<a class="ca-chip" href="https://www.infolobby.cl/" target="_blank" rel="noopener">Buscador de InfoLobby ↗</a></div>' +
      (S.inv && editable() ? '<div class="ca-actions"><button class="clio-btn" data-act="lobby-nota">+ Agregar una audiencia a mi cuaderno</button></div>' : '') + '</details>';
    return h + '</div>';
  }
  /* Texto inicial y final: comparación párrafo a párrafo, calculada sin IA en el servidor. */
  function textoNota(tipo, k) {
    var r = S.textos.res, m = tipo === 'modificados' ? r.modificados[k] : null;
    var tx = m ? (m.dif ? m.dif.filter(function (d) { return d[0] !== '-'; }).map(function (d) { return d[1]; }).join(' ') : m.despues) : r[tipo][k];
    var pre = { modificados: 'Texto modificado durante la tramitación. Quedó así: «', nuevos: 'Texto que no estaba en el proyecto original y sí en el final: «', quitados: 'Texto del proyecto original que no está en el final: «' }[tipo];
    var o = tipo === 'quitados' ? r.inicial : r.final;
    return { texto: pre + (tx.length > 400 ? tx.slice(0, 400).replace(/\s+\S*$/, '') + '…' : tx) + '»', url: o.url, fecha: o.fecha };
  }
  function htmlCambios(tipo, titulo) {
    var r = S.textos.res, l = r[tipo], n = r.totales[tipo]; if (!n) return '';
    var ver = S.textos.ver[tipo] || 5, h = '<details class="ca-tx"' + (S.textos.abierto[tipo] ? ' open' : '') + ' data-tx="' + tipo + '"><summary class="ca-more"><span>' + titulo + '</span> <span>(' + n + ')</span></summary>';
    l.slice(0, ver).forEach(function (x, k) {
      var cuerpo = tipo !== 'modificados' ? esc(x) : x.dif ? x.dif.map(function (d) { return d[0] === '=' ? esc(d[1]) : d[0] === '-' ? '<del>' + esc(d[1]) + '</del>' : '<ins>' + esc(d[1]) + '</ins>'; }).join(' ') : '<del>' + esc(x.antes) + '</del> <ins>' + esc(x.despues) + '</ins>';
      var nt = textoNota(tipo, k), ya = S.inv && S.inv.notas.some(function (q) { return q.texto === nt.texto; });
      h += '<div class="ca-row"><div class="ca-row-main"><p class="ca-tx-p" data-no-i18n lang="es">' + cuerpo + '</p></div>' +
        (S.inv ? '<button class="ca-pin" data-txn="' + tipo + ':' + k + '" aria-pressed="' + !!ya + '" aria-label="Guardar como hecho en el cuaderno"' + (editable() && !ya ? '' : ' disabled') + '>' + (ya ? '✓' : '+') + '</button>' : '') + '</div>';
    });
    if (l.length > ver) h += '<button class="ca-more" data-txmas="' + tipo + '">Ver más</button>';
    else if (n > l.length) h += '<p class="ca-help">La lista está recortada. El resto está en los documentos oficiales.</p>';
    return h + '</details>';
  }
  function secTexto() {
    var T = S.textos && S.textos.boletin === S.exp.meta.boletin ? S.textos : null, r = T && T.res;
    var h = '<h2>Texto inicial y final</h2><p class="ca-muted">Compara el texto con que entró el proyecto con el último que aprobó el Congreso. Muestra qué cambió, no por qué cambió ni quién lo propuso.</p><div class="ca-nb-block">';
    if (!r) return h + '<div class="ca-actions"><button class="clio-btn clio-btn--primary" data-act="texto-comparar">Comparar los textos</button></div><p class="ca-save" id="caTxMsg" aria-live="polite" style="text-align:left"></p>' +
      (T && T.error ? '<div class="ca-note ca-note--warn">' + esc(T.error) + '</div>' : '') + '</div>';
    var w = r.palabras, pc = function (n) { var x = w.final ? 100 * n / w.final : 0; return x.toLocaleString(region(), { maximumFractionDigits: (x > 0 && x < 1) || (x > 99 && x < 100) ? 1 : 0 }) + ' %'; }, li = function (t, v) { return '<li><span>' + t + '</span> <strong>' + v + '</strong></li>'; };
    h += '<div class="ca-row-head">' + capa('PATRON') + '<span class="ca-row-t">Cómo se reparten las palabras del texto final</span></div>' +
      '<ul class="ca-tx-r">' + li('En párrafos nuevos:', pc(w.nuevas)) + li('En párrafos modificados:', pc(w.modificadas)) + li('En párrafos que no cambiaron:', pc(w.iguales)) +
      li('Palabras del texto inicial:', w.inicial.toLocaleString(region())) + li('Palabras del texto final:', w.final.toLocaleString(region())) + '</ul>' +
      '<p class="ca-help">Tachado: se quitó. Subrayado: se agregó.</p>' +
      htmlCambios('modificados', 'Párrafos modificados') + htmlCambios('nuevos', 'Párrafos nuevos') + htmlCambios('quitados', 'Párrafos que se quitaron') +
      '<p class="ca-help">Cómo se calcula: cada párrafo del texto final se empareja con el más parecido del inicial. Si comparten menos del 60 % de las palabras, cuenta como nuevo. Un cambio de numeración no cuenta como cambio. Un párrafo muy reescrito puede aparecer como quitado y como nuevo a la vez.</p>' +
      (r.final.es_ley ? '' : '<div class="ca-note ca-note--warn">Este proyecto todavía no es ley: se compara con el último texto aprobado que tiene la Biblioteca.</div>') +
      '<p class="ca-src"><a href="' + esc(r.inicial.url) + '" target="_blank" rel="noopener">Texto inicial ↗</a><span>' + fecha(r.inicial.fecha) + '</span></p><p class="ca-src"><a href="' + esc(r.final.url) + '" target="_blank" rel="noopener">Texto final ↗</a><span>' + fecha(r.final.fecha) + '</span></p>';
    return h + '</div>';
  }
  function secProximamente(t) {
    return '<div class="ca-row ca-row--OPACIDAD"><div class="ca-row-main"><div class="ca-row-head"><span class="ca-badge">Próximamente</span><span class="ca-row-t">' + esc(t.nombre) + '</span></div><p>' + esc(t.para) + ' Mientras tanto, puedes agregar lo que encuentres en tu cuaderno como hechos con su enlace.</p></div></div>';
  }
  function configActual() {
    if (S.inv && S.inv.config) return S.inv.config;
    var r = S.estante && S.estante.recetas[0];
    return S.configLocal || (r ? { receta: r.id, herramientas: r.herramientas.slice(), preguntas: [] } : { receta: 'completo', herramientas: ['ficha', 'senado', 'calculos', 'zonas', 'votaciones', 'cambio_voto', 'linea', 'preguntas'], preguntas: [] });
  }
  function herramienta(id) { return S.estante ? S.estante.herramientas.filter(function (x) { return x.id === id; })[0] : null; }
  function receta(id) { return S.estante ? S.estante.recetas.filter(function (x) { return x.id === id; })[0] : null; }
  function htmlExpediente() {
    var c = configActual(), h = '', r = receta(c.receta);
    h += '<div class="ca-cfg"><span>Banco de trabajo: <strong>' + esc(r ? r.nombre : 'Personalizado') + '</strong></span><button class="ca-more" data-tab="ia">Ajustar con el asistente</button></div>';
    if (c.preguntas && c.preguntas.length) h += '<div class="ca-guia"><p class="ca-kicker">Preguntas que guían tu investigación</p><ul>' + c.preguntas.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div>';
    var SEC = { ficha: secFicha, senado: htmlSenado, calculos: secCalculos, zonas: secZonas, votaciones: secVotaciones, cambio_voto: secCambioVoto, prensa: secPrensa, lobby: secLobby, texto: secTexto, linea: secLinea, preguntas: secPreguntas };
    c.herramientas.forEach(function (id) {
      if (SEC[id]) h += SEC[id]();
      else { var t = herramienta(id); if (t) h += '<h2>' + esc(t.nombre) + '</h2>' + secProximamente(t); }
    });
    return h;
  }

  /* Paso manual del Senado. Tres formas de traer la página: pegar con el teclado (no pide
     permiso), pegar con el botón (el navegador puede negarlo) o elegir el archivo guardado. */
  var TACTIL = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  var TECLA = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘' : 'Ctrl';
  function avisoSenado(txt) {
    var m = document.getElementById('caSenMsg'); if (!m) return;
    m.innerHTML = txt ? '<p class="ca-note ca-note--warn">' + esc(txt) + '</p>' : '';
    if (txt) m.scrollIntoView({ block: 'nearest' });
  }
  function repintarSenado(aviso) {
    var y = window.scrollY; pintarMesa(); window.scrollTo(0, y);
    if (aviso) avisoSenado(aviso);
  }
  function leerSenado(txt, btn) {
    var msg = document.getElementById('caSenMsg'), t = String(txt || '').trim();
    var fin = t.search(/<\/proyectos\s*>(?![\s\S]*<\/proyectos\s*>)/i); if (fin > 0) t = t.slice(0, t.indexOf('>', fin) + 1);   // lo que el navegador agregue después no es parte de los datos
    if (t.length < 20) { avisoSenado('No hay nada copiado todavía. Vuelve al paso 2.'); return; }
    if (t.length < 3000 && /verificaci[oó]n de seguridad|cloudflare|just a moment|eres (un )?humano|not a (ro)?bot/i.test(t)) {
      avisoSenado('Copiaste la página de verificación, no los datos. Espera a que aparezca el texto técnico del Senado y vuelve a copiar.'); return;
    }
    if (btn) btn.disabled = true; if (msg) LDEspera.en(msg, 'leer', 'Leyendo lo que copiaste…');
    api('/senado/leer', { method: 'POST', body: { texto: t, boletin: S.exp.meta.boletin } })
      .then(function (r) { S.senadoPrev = r; repintarSenado(); var pr = document.getElementById('caSenRes'); if (pr) { pr.scrollIntoView({ block: 'center' }); pr.focus({ preventScroll: true }); } })
      .catch(function (e) { S.senadoPrev = null; if (btn) btn.disabled = false; avisoSenado(LDEspera.texto(e)); });
  }
  function leerArchivoSenado(f) {
    if (!f) return;
    if (f.size > 4e6) { avisoSenado('Ese archivo es demasiado grande para ser la página del Senado. Revisa que sea el que guardaste.'); return; }
    f.arrayBuffer().then(function (b) {
      var ini = new TextDecoder('latin1').decode(b.slice(0, 200)), txt;
      try { txt = new TextDecoder((ini.match(/encoding=["']([\w-]+)/i) || [])[1] || 'utf-8', { fatal: true }).decode(b); }
      catch (e) { txt = new TextDecoder('windows-1252').decode(b); }
      leerSenado(txt);
    }).catch(function () { avisoSenado('No pude abrir ese archivo. Guárdalo de nuevo o copia la página.'); });
  }
  function htmlSenado() {
    var e = S.exp, m = e.meta.senado, fs = e.meta.fuentes.filter(function (f) { return f.manual; })[0] || {};
    var puede = !S.inv || editable();
    if (m) return '<div class="ca-note ca-note--ok"><strong>Incluye datos del Senado:</strong> ' + m.tramites + ' trámites y ' + m.votaciones + ' votaciones, copiados por una persona desde senado.cl el ' + fecha(m.pegadoAt) + '.' +
      (puede ? ' <button class="ca-more" data-act="senado-abrir">Volver a copiarlos</button>' : '') + '</div>' + (S.senadoForm ? htmlSenadoForm(fs) : '');
    var conBCN = !!e.meta.bcn, conVot = conBCN && !!window.LDModulos && LDModulos.activo('clio-votaciones');
    return '<div class="ca-row ca-row--OPACIDAD" style="display:block"><div class="ca-row-head">' + capa('OPACIDAD') + '<span class="ca-row-t">' + (conVot ? 'El registro completo del Senado necesita una persona' : conBCN ? 'El voto de cada senador necesita una persona' : 'Falta el Senado: necesita una persona') + '</span></div>' +
      (conVot ? '<p>La BCN trae la tramitación de ambas cámaras y parte de las votaciones del Senado, que puedes buscar en «Votaciones». Para tenerlas todas hay que pasar por el sitio del Senado, que pide demostrar que eres humano.</p>'
        : conBCN ? '<p>La tramitación de ambas cámaras ya viene de la Biblioteca del Congreso (BCN). Lo que todavía exige pasar por el sitio del Senado, que pide demostrar que eres humano, son sus votaciones con el voto de cada senador.</p>'
              : '<p>El Senado pide demostrar que eres humano antes de mostrar sus datos, así que Clío no puede traerlos sola. Con tu ayuda se suman la tramitación completa y las votaciones del Senado, con el voto de cada senador.</p>') +
      (puede ? (S.senadoForm ? htmlSenadoForm(fs) : '<div class="ca-actions"><button class="clio-btn clio-btn--primary ca-bigbtn" data-act="senado-abrir">' + (conBCN ? 'Traer las votaciones del Senado' : 'Traer los datos del Senado') + ': toca aquí y te guío paso a paso</button></div>') : '') + '</div>';
  }
  function htmlSenadoForm(fs) {
    var paso = S.senadoPrev ? (S.senadoPrev.incompleto ? 2 : 4) : S.senadoPaso || 1;
    function abre(n) { return '<li class="ca-step' + (n === paso || (n === 3 && paso === 2) ? ' is-ahora' : n < paso ? ' is-hecho' : '') + '"' + (n === paso ? ' aria-current="step"' : '') + '><span class="ca-step-n" aria-hidden="true">' + (n < paso ? '✓' : n) + '</span><div>'; }
    var h = '<ol class="ca-steps">';
    h += abre(1) + '<strong>Abre los datos del Senado</strong>' +
      '<p>Se abrirá otra pestaña con texto técnico, lleno de códigos y fechas. Es normal. Si te pide verificar que eres humano, hazlo y espera a que aparezca ese texto.</p>' +
      '<a class="clio-btn ' + (paso === 1 ? 'clio-btn--primary ' : '') + 'ca-bigbtn" id="caSenLink" href="' + esc(fs.url) + '" target="_blank" rel="noopener">Abrir los datos del Senado ↗</a></div></li>';
    h += abre(2) + '<strong>Copia todo, hasta el final</strong>' +
      (TACTIL ? '<p>En esa página, mantén el dedo apretado sobre el texto, toca «Seleccionar todo» y luego «Copiar».</p>'
              : '<p>En esa página, haz clic sobre el texto. Presiona ' + TECLA + ' + A para seleccionar todo y ' + TECLA + ' + C para copiar.</p>') +
      '<details class="ca-sen-alt"><summary class="ca-more">¿No te deja seleccionar todo?</summary>' +
      (TACTIL ? '<p>Desde el menú de compartir del navegador, guarda la página en tus archivos y elígela aquí.</p>'
              : '<p>Guarda la página con ' + TECLA + ' + S y elige aquí el archivo guardado. Así no hace falta copiar nada.</p>') +
      '<label class="clio-btn ca-archivo">Elegir el archivo guardado<input type="file" id="caSenArchivo" accept=".xml,.txt,.html,.htm,.php,text/xml,application/xml,text/plain,text/html"></label></details></div></li>';
    h += abre(3) + '<strong>Vuelve aquí y pega</strong>' +
      (TACTIL ? '<p>Toca el botón. Si el navegador te pide permiso para leer lo que copiaste, acéptalo.</p>'
              : '<p>Vuelve a esta pestaña y presiona ' + TECLA + ' + V. Clío lo lee de inmediato.</p>') +
      '<button class="clio-btn ' + (paso === 2 && TACTIL ? 'clio-btn--primary ' : '') + 'ca-bigbtn" data-act="senado-pegar">Pegar lo que copié</button>' +
      (S.senadoManual ? '<label class="ca-sen-man">Pega aquí lo que copiaste<textarea id="caSenTxt" placeholder="' + (TACTIL ? 'Mantén el dedo apretado aquí y elige «Pegar»' : 'Haz clic aquí y pega') + '"></textarea></label>' : '') + '</div></li></ol>';
    h += '<div id="caSenMsg" aria-live="polite"></div>' + (S.senadoPrev ? htmlSenadoLeido(S.senadoPrev) : '');
    return h + '<div class="ca-actions"><button class="clio-btn clio-btn--ghost" data-act="senado-cerrar">Cancelar</button></div>';
  }
  // Lo que se leyó, punto por punto, antes de sumarlo al expediente.
  function htmlSenadoLeido(pv) {
    var tr = pv.tramites || [], vo = pv.votaciones || [], fechas = tr.map(function (x) { return x.fecha; }).sort();
    var nominal = vo.filter(function (v) { return (v.nominal || []).length; }).length, texto = pv.formato === 'texto';
    function fila(estado, txt) { return '<li class="es-' + estado + '"><span aria-hidden="true" data-no-i18n>' + (estado === 'ok' ? '✓' : estado === 'no' ? '✕' : '?') + '</span><span>' + txt + '</span></li>'; }
    var h = '<div class="ca-prop" id="caSenRes" tabindex="-1"><strong>' + (pv.incompleto ? 'La copia está cortada' : 'Esto es lo que Clío leyó') + '</strong><ul class="ca-sen-rev">';
    h += fila('ok', 'Corresponde al boletín ' + esc(pv.boletin));
    h += pv.incompleto ? fila('no', 'Falta el final de la página') : texto ? fila('duda', 'No se puede comprobar si está completa') : fila('ok', 'Está completa, hasta el final');
    h += tr.length ? fila(pv.incompleto ? 'duda' : 'ok', 'Trámites leídos: ' + tr.length + ', del ' + fecha(fechas[0]) + ' al ' + fecha(fechas[fechas.length - 1])) : fila('no', 'No trae trámites');
    h += vo.length ? fila(nominal ? 'ok' : 'duda', 'Votaciones leídas: ' + vo.length + '. Con el voto de cada senador: ' + nominal) : fila('no', 'No trae votaciones');
    h += '</ul>';
    if (pv.incompleto) h += '<p>Vuelve al paso 2 y copia la página completa. Si la sumas así, el expediente avisará que puede faltar información.</p>';
    else if (texto) h += '<p>Tu navegador copió el texto sin sus etiquetas, y por eso no aparecen las votaciones. Para tenerlas, guarda la página como archivo y elígelo en el paso 2.</p>';
    var otra = 'data-act="senado-otra">Volver a copiar</button>', usar = 'data-act="senado-usar">' + (pv.incompleto ? 'Sumar lo que se leyó' : 'Sumar al expediente') + '</button>';
    return h + '<div class="ca-actions">' + (pv.incompleto ? '<button class="clio-btn clio-btn--primary" ' + otra + '<button class="clio-btn clio-btn--ghost" ' + usar
      : '<button class="clio-btn clio-btn--primary" ' + usar + '<button class="clio-btn clio-btn--ghost" ' + otra) + '</div></div>';
  }
  function htmlAsistente() {
    var i = S.inv;
    if (!i) return htmlCuaderno();
    var c = configActual(), ed = editable(), h = '';
    h += '<p class="ca-lead" style="font-size:16px">Arma tu banco de trabajo: elige una receta, ordena las herramientas a tu gusto o conversa con el asistente para que te proponga una configuración. El asistente no agrega hechos ni cambia las reglas de rigor: solo ordena tus herramientas.</p>';
    h += '<h2>Conversar con el asistente</h2><div class="ca-chat" id="caChat">';
    if (!(i.chat || []).length) h += '<p class="ca-muted">Cuéntale qué quieres averiguar. Por ejemplo: «Quiero saber si algún diputado cambió su voto después de que el Gobierno puso urgencia».</p>';
    (i.chat || []).forEach(function (m, k) {
      h += '<div class="ca-msg ca-msg--' + m.rol + '">' + esc(m.texto) + '</div>';
      if (m.rol === 'ia' && m.propuesta && m.propuesta.herramientas) {
        var r = receta(m.propuesta.receta);
        h += '<div class="ca-prop"><p class="ca-kicker">Propuesta</p><p><strong>' + esc(r ? r.nombre : 'Configuración personalizada') + '</strong>' + (m.propuesta.motivo ? ': ' + esc(m.propuesta.motivo) : '') + '</p>' +
          '<ol>' + m.propuesta.herramientas.map(function (id) { var t = herramienta(id); return '<li>' + esc(t ? t.nombre : id) + '</li>'; }).join('') + '</ol>' +
          (m.propuesta.preguntas && m.propuesta.preguntas.length ? '<p class="ca-muted">Preguntas guía: ' + m.propuesta.preguntas.map(esc).join(' · ') + '</p>' : '') +
          (ed ? '<div class="ca-actions"><button class="clio-btn clio-btn--primary" data-aplicar="' + k + '">Aplicar</button></div>' : '') + '</div>';
      }
    });
    h += '</div><form class="ca-search" id="caChatF">' + campoLibre('caChatIn', '', 'Escribe aquí…', 'Mensaje para el asistente', 1200, 'send') + '<button class="clio-btn clio-btn--primary" type="submit">Enviar</button></form><p class="ca-save" id="caChatMsg" aria-live="polite">' + (S.restantes != null ? S.restantes + ' mensajes disponibles hoy' : '') + '</p>';
    h += '<h2>Recetas</h2><ul class="ca-list">' + (S.estante ? S.estante.recetas : []).map(function (r) {
      var act = c.receta === r.id;
      return '<li><button class="ca-item" data-receta="' + esc(r.id) + '"' + (ed ? '' : ' disabled') + '><span class="ca-item-t">' + esc(r.nombre) + (act ? '<span class="ca-estado ca-estado--publicada">En uso</span>' : '') + '</span><span class="ca-item-m">' + esc(r.para) + '</span></button></li>';
    }).join('') + '</ul>';
    h += '<h2>Tu banco de trabajo</h2><div class="ca-nb-block">';
    c.herramientas.forEach(function (id, k) {
      var t = herramienta(id) || { nombre: id, para: '' };
      h += '<div class="ca-tool"><div><strong>' + esc(t.nombre) + '</strong>' + (t.proximamente ? ' <span class="ca-badge">Próximamente</span>' : '') + '<br><span class="ca-muted">' + esc(t.para) + '</span></div>' +
        (ed ? '<div class="ca-tool-btns"><button class="ca-pin" data-mv="' + k + ':-1" aria-label="Subir"' + (k <= 1 ? ' disabled' : '') + '>↑</button><button class="ca-pin" data-mv="' + k + ':1" aria-label="Bajar"' + (k === 0 || k === c.herramientas.length - 1 ? ' disabled' : '') + '>↓</button>' + (t.fija ? '' : '<button class="ca-pin" data-quitar="' + esc(id) + '" aria-label="Quitar">✕</button>') + '</div>' : '') + '</div>';
    });
    var fuera = (S.estante ? S.estante.herramientas : []).filter(function (t) { return c.herramientas.indexOf(t.id) < 0; });
    if (ed && fuera.length) h += '<p class="ca-kicker" style="margin-top:14px">Agregar</p><div class="ca-ex">' + fuera.map(function (t) { return '<button class="ca-chip" data-agregar="' + esc(t.id) + '">+ ' + esc(t.nombre) + '</button>'; }).join('') + '</div>';
    h += '</div>';
    return h;
  }
  function guardarConfig(c) {
    S.inv.config = c; var y = window.scrollY; pintarMesa(); window.scrollTo(0, y);
    api('/investigaciones/' + S.inv.id, { method: 'PUT', body: { config: c } }).then(function (d) { S.inv.config = d.config; })
      .catch(function (e) { alert('No se pudo guardar la configuración: ' + LDEspera.texto(e)); });
  }
  function enviarChat(txt) {
    S.inv.chat = (S.inv.chat || []).concat([{ rol: 'persona', texto: txt }]); pintarMesa();
    var m2 = document.getElementById('caChatMsg'); if (m2) LDEspera.en(m2, 'conversar', 'El asistente está pensando…');
    api('/investigaciones/' + S.inv.id + '/asistente', { method: 'POST', body: { mensaje: txt } }).then(function (d) {
      S.inv.chat.push({ rol: 'ia', texto: d.respuesta, propuesta: d.propuesta }); S.restantes = d.restantes; pintarMesa();
      var c = document.getElementById('caChat'); if (c && c.lastElementChild) c.lastElementChild.scrollIntoView({ block: 'end' });
    }).catch(function (e) {
      S.inv.chat.pop(); pintarMesa(); var m3 = document.getElementById('caChatMsg'); if (m3) m3.textContent = LDEspera.texto(e);
      var inp = document.getElementById('caChatIn'); if (inp) { inp.value = txt; crecer(inp); }
    });
  }

  function htmlCuaderno() {
    var i = S.inv;
    if (!i) {
      if (!token()) return '<div class="ca-nb-block"><h3>Tu cuaderno de investigación</h3><p>Para guardar pistas, notas e hipótesis en tu cuenta necesitas iniciar sesión.</p><div class="ca-actions"><button class="clio-btn clio-btn--primary" data-act="login">Iniciar sesión</button></div></div>';
      return '<div class="ca-nb-block"><h3>Empieza tu investigación</h3><p>Se guardará en tu cuenta. Puedes volver a ella desde cualquier teléfono o computador.</p><div class="ca-actions"><button class="clio-btn clio-btn--primary" data-act="crear">Abrir investigación sobre este proyecto</button></div></div>';
    }
    var ed = editable(), dis = ed ? '' : ' disabled', h = '';
    if (i.estado === 'en_revision') h += '<div class="ca-note ca-note--warn"><strong>En revisión.</strong> Enviada el ' + fecha(i.enviadaAt) + '. Mientras se revisa no se puede editar.' + (IA.activa() ? ' <span>La lee una persona del equipo de Clío. Si falta algo, vuelve a ti con un comentario. Mientras tanto puedes crear contenido o empezar otra investigación.</span>' : '') + '<div class="ca-actions"><button class="clio-btn" data-act="retirar">Retirar de revisión para editar</button></div></div>';
    if (i.estado === 'devuelta') h += '<div class="ca-note ca-note--err"><strong>Devuelta por revisión.</strong> ' + esc(i.revision && i.revision.comentario) + '</div>';
    if (i.estado === 'cerrada') h += '<div class="ca-note"><strong>Cerrada.</strong> <span>La diste por terminada sin publicarla. Solo tú puedes verla.</span></div>';
    if (i.estado === 'publicada') h += '<div class="ca-note ca-note--ok"><strong>Publicada.</strong> <a href="#leer/' + esc(i.id) + '">Ver cómo la leen los demás</a></div>';
    h += '<div class="ca-ir" role="group" aria-label="Ir a una parte del cuaderno"><button class="ca-more" data-ir="caNotas">Notas</button><button class="ca-more" data-ir="caConcT">Conclusión</button><button class="ca-more" data-ir="caReq">Requisitos</button></div>';
    h += '<div class="ca-nb-block"><label class="ca-lab" for="caTit">Titular</label><input type="text" id="caTit" data-f="titulo" maxlength="160" value="' + esc(i.titulo) + '" placeholder="Ej.: El agua en Chile: once años para cambiar una ley"' + dis + '>' +
      '<label class="ca-lab" for="caPreg">Tu pregunta de investigación</label><textarea id="caPreg" data-f="pregunta" maxlength="400" placeholder="Parte por un contraste o algo que no calza. Ej.: ¿Por qué el proyecto estuvo detenido cinco años?"' + dis + '>' + esc(i.pregunta) + '</textarea></div>';
    var deTema = !i.boletin;
    if (!deTema) h += '<h2>Pistas guardadas (' + i.pistas.length + ')</h2>';
    if (!deTema && !i.pistas.length) h += '<p class="ca-muted">Ve a la pestaña «Expediente» y toca ☆ en los trámites, votaciones o cálculos que te parezcan importantes.</p>';
    i.pistas.forEach(function (p, k) {
      h += '<div class="ca-row ca-row--' + p.capa + '"><div class="ca-row-main"><div class="ca-row-head">' + capa(p.capa) + (p.fecha ? '<span class="ca-date">' + fecha(p.fecha) + '</span>' : '') + '</div><div class="ca-row-t">' + esc(p.titulo) + '</div>' + (p.detalle ? '<p>' + esc(p.detalle) + '</p>' : '') +
        '<textarea data-pc="' + k + '" placeholder="¿Por qué importa esta pista? (opcional)" style="margin-top:8px;min-height:56px"' + dis + '>' + esc(p.comentario) + '</textarea></div>' + (ed ? '<button class="ca-pin" aria-pressed="true" data-pin="' + esc(p.ref) + '" aria-label="Quitar pista">★</button>' : '') + '</div>';
    });
    h += '<h2 id="caNotas" tabindex="-1">Tus notas (' + i.notas.length + ')</h2><p class="ca-muted">' + (deTema ? 'Un hecho necesita enlace; una hipótesis necesita una forma de comprobarla.' : 'Lo que encontraste fuera del expediente. Un hecho necesita enlace; una hipótesis necesita una forma de comprobarla.') + '</p>';
    // Primero las hipótesis: son el hilo de la investigación. Cada nota va plegada y conserva su lugar en la lista guardada.
    var orden = { HIPOTESIS: 0, PREGUNTA: 1, HECHO: 2 };
    i.notas.map(function (n, k) { return { n: n, k: k }; }).sort(function (a, b) { return orden[a.n.capa] - orden[b.n.capa] || a.k - b.k; }).forEach(function (x) {
      var n = x.n, k = x.k, meta = n.capa === 'HECHO' ? [n.fecha_fuente ? '<span>' + fecha(n.fecha_fuente) + '</span>' : '', n.fuente ? '<span data-no-i18n>' + esc(n.fuente) + '</span>' : '', n.url ? '' : n.origen === 'documento' ? '<strong>De un documento tuyo</strong>' : '<strong>Falta el enlace</strong>'].filter(Boolean).join(' · ')
        : n.capa === 'HIPOTESIS' && !String(n.contraste || '').trim() ? '<strong>Falta decir cómo comprobarla</strong>' : '';
      h += '<details class="ca-nota ca-nota--' + n.capa + '" data-nota="' + esc(n.id) + '"' + (!n.texto || S.notaAb[n.id] ? ' open' : '') + '><summary>' + capa(n.capa) + '<span class="ca-nota-t"' + (n.texto ? ' data-no-i18n>' + esc(recorta(n.texto, 130)) : '>Sin texto todavía') + '</span>' + (meta ? '<span class="ca-nota-m">' + meta + '</span>' : '') + '</summary>' +
        '<textarea data-nf="texto" data-n="' + k + '" aria-label="Texto de la nota" placeholder="' + (n.capa === 'HECHO' ? 'Qué dice la fuente, con tus palabras' : n.capa === 'HIPOTESIS' ? 'Una explicación posible, no probada' : 'Una pregunta que queda abierta') + '"' + dis + '>' + esc(n.texto) + '</textarea>' +
        (n.capa === 'HECHO' ? '<input type="url" data-nf="url" data-n="' + k + '" value="' + esc(n.url || '') + '" placeholder="Enlace a la fuente (https://…)" style="margin-top:6px"' + dis + '><input type="text" data-nf="fuente" data-n="' + k + '" value="' + esc(n.fuente || '') + '" placeholder="Medio o institución" style="margin-top:6px"' + dis + '>' : '') +
        (deTema ? Tema.camposNota(n, k, dis) : '') +
        (n.capa === 'HIPOTESIS' ? '<textarea data-nf="contraste" data-n="' + k + '" placeholder="¿Cómo se podría comprobar o descartar?" style="margin-top:6px;min-height:' + (n.contraste ? '150' : '56') + 'px"' + dis + '>' + esc(n.contraste || '') + '</textarea>' : '') + IA.ayuda(n, k) + IA.postura(n, k, dis) +
        (ed ? '<div class="ca-nota-act"><button class="clio-btn clio-btn--ghost" data-del="' + k + '">Borrar</button></div>' : '') + '</details>';
    });
    if (ed) h += '<div class="ca-add"><button class="clio-btn" data-add="HECHO">+ Hecho</button><button class="clio-btn" data-add="HIPOTESIS">+ Hipótesis</button><button class="clio-btn" data-add="PREGUNTA">+ Pregunta</button></div>';
    h += '<h2 id="caConcT" tabindex="-1">Conclusión</h2><div class="ca-nb-block"><textarea id="caConc" data-f="conclusion" maxlength="4000" placeholder="Qué encontraste, qué no se puede saber y qué queda abierto para seguir investigando."' + dis + '>' + esc(i.conclusion) + '</textarea></div>'; if (window.LDModulos && LDModulos.activo('clio-analisis')) h += '<p class="ca-help">Cuando la tengas, pide «Analizar lo reunido»: Clío te dice si tus hechos alcanzan para concluirlo.</p>';
    h += '<h2 id="caReq" tabindex="-1">' + (IA.activa() ? 'Antes de pedir la publicación' : 'Antes de enviar a revisión') + '</h2>' + (IA.activa() ? '<p class="ca-muted">Una persona del equipo de Clío la lee antes de publicarla. El análisis de la IA no reemplaza esa revisión.</p>' : '') + '<ul class="ca-check" id="caCheck">' + htmlChecklist() + '</ul>';
    if (ed) h += '<div class="ca-actions"><button class="clio-btn' + (IA.activa() ? '' : ' clio-btn--primary') + '" data-act="enviar" id="caEnviar"' + (i.checklist && i.checklist.listo ? '' : ' disabled') + '>' + (IA.activa() ? 'Pedir la publicación' : 'Enviar a revisión') + '</button>' + (i.estado === 'borrador' ? '<button class="clio-btn clio-btn--ghost" data-act="borrar">Borrar investigación</button>' : '') + '</div>';
    h += ed ? '<div class="ca-barra"><p class="ca-save" id="caSave" aria-live="polite">' + avisoGuardado() + '</p><button class="clio-btn clio-btn--primary" data-act="guardar">Guardar</button></div>' : '<p class="ca-save" id="caSave" aria-live="polite"></p>';
    if (String(i.conclusion || '').trim().length > 39) h += '<section class="ct-p" id="caOp"></section>';
    return h;
  }
  // Cuándo se guardó por última vez esta investigación en esta visita.
  function avisoGuardado() { return S.guardado && S.inv && S.guardado.id === S.inv.id ? 'Guardado en tu cuenta a las ' + S.guardado.hora : 'Tus cambios se guardan solos.'; }
  function enfocarNota(k, marcar) { var t = root.querySelector('[data-nf=texto][data-n="' + k + '"]'); if (!t) return; t.focus(); if (marcar) t.select(); }
  function htmlChecklist() {
    var c = S.inv && S.inv.checklist; if (!c) return '';
    return c.reglas.map(function (r) { return '<li><span class="' + (r.ok ? 'ok' : 'no') + '">' + (r.ok ? '✓' : '○') + '</span><span>' + esc(r.texto) + (r.detalle && !r.ok ? ' <span class="ca-muted">(' + esc(r.detalle) + ')</span>' : '') + '</span></li>'; }).join('');
  }

  // Al final del cuaderno, cuando ya hay una conclusión: cómo le fue. No interrumpe nada.
  function verEncuesta() { ClioOpinion.encuesta(document.getElementById('caOp'), 'fondo', S.inv && (S.inv.pregunta || S.inv.titulo) || ''); }
  function pintarMesa() {
    if (S.inv && !S.inv.boletin) { Tema.mesa(); pintarLateral(); verParecidas(); verEncuesta(); return; }
    sumarVotSenado();
    var e = S.exp, i = S.inv;
    var n = i ? i.pistas.length + i.notas.length : 0;
    root.innerHTML = '<div class="ca"><a class="ca-back" href="' + (i ? '#mis' : '#buscar/' + encodeURIComponent(inquietud() || '')) + '">← ' + (i ? 'Mis investigaciones' : 'Volver a los resultados') + '</a>' +
      '<p class="ca-kicker">Boletín ' + esc(e.meta.boletin) + (i ? ' · <span class="ca-estado ca-estado--' + i.estado + '">' + ESTADOS[i.estado] + '</span>' : '') + '</p>' +
      '<h1>' + esc(e.ficha.titulo) + '</h1>' +
      (i ? '<div class="ca-fin"><a class="clio-btn" href="#contenido/inv/' + esc(i.id) + '">Crear contenido para redes</a>' + (editable() ? '<button class="clio-btn clio-btn--ghost" data-act="cerrar">Cerrar investigación</button>' : i.estado === 'cerrada' ? '<button class="clio-btn" data-act="reabrir">Reabrir para editar</button>' : '') + '</div>' + htmlParecidas() : '') +
      '<div class="ca-tabs" role="tablist"><button role="tab" data-tab="exp" aria-selected="' + (S.tab === 'exp') + '">Expediente</button><button role="tab" data-tab="nb" aria-selected="' + (S.tab === 'nb') + '">Cuaderno' + (n ? '<small>' + n + '</small>' : '') + '</button><button role="tab" data-tab="ia" aria-selected="' + (S.tab === 'ia') + '">Asistente</button></div>' + (i ? IA.banda() + (S.tab === 'ia' ? '' : Material.traer()) : '') +
      '<div id="caPanel">' + (S.tab === 'exp' ? htmlExpediente() : S.tab === 'nb' ? htmlCuaderno() : htmlAsistente()) + '</div></div>';
    pintarLateral(); verParecidas(); verEncuesta();
  }

  /* ---------- investigaciones parecidas (función nueva: solo si está activa en el panel de control) ---------- */
  function htmlParecidas() { return '<section class="ca-par" id="caPar" aria-label="Investigaciones parecidas" hidden></section>'; }
  function verParecidas() {
    var i = S.inv; if (!i || !window.LDModulos) return;
    LDModulos.listo.then(function () {
      if (!LDModulos.activo('clio-parecidas')) return;
      if (!S.par || S.par.id !== i.id) S.par = { id: i.id, p: api('/parecidas/' + encodeURIComponent(i.id)) };
      return S.par.p.then(function (r) {
        var d = document.getElementById('caPar'); if (!d || !S.inv || S.inv.id !== i.id) return;
        d.innerHTML = '<details><summary class="ca-more"><span>Investigaciones parecidas</span> <span data-no-i18n>(' + r.parecidas.length + ')</span></summary>' + (r.parecidas.length ?
          '<p class="ca-muted">Ya están publicadas y revisadas. Sus autores no ven tu investigación.</p><ul class="ca-list">' + r.parecidas.map(function (x) {
            return '<li><a class="ca-item" href="' + (x.url ? esc(x.url) : '#leer/' + esc(x.id)) + '"><span class="ca-item-t"' + (x.url ? '' : ' data-no-i18n') + '>' + esc(x.titulo) + '</span>' +
              '<span class="ca-item-m">' + origen(x) + (x.autorNombre ? ' · <span data-no-i18n>' + esc(x.autorNombre) + '</span>' : '') + (x.publicadaAt ? ' · ' + fecha(x.publicadaAt) : '') + '</span>' +
              '<span class="ca-item-m">' + (x.misma_ley ? '<span>Misma ley</span>' : '<span>En común:</span> <span data-no-i18n>' + esc(x.comun.join(', ')) + '</span>') + '</span></a></li>';
          }).join('') + '</ul>' : '<p class="ca-muted">Todavía no hay investigaciones publicadas sobre un tema parecido.</p>') + '</details>';
        d.hidden = false;
      });
    }).catch(function () { S.par = null; });   // es un complemento: si falla, la mesa sigue igual
  }

  /* ---------- acciones de la mesa ---------- */
  function guardar(inmediato) {
    if (!editable()) return;
    clearTimeout(S.timer);
    var s = document.getElementById('caSave'); if (s) s.textContent = 'Guardando…';
    S.timer = setTimeout(function () {
      var i = S.inv;
      api('/investigaciones/' + i.id, { method: 'PUT', body: { titulo: i.titulo, pregunta: i.pregunta, conclusion: i.conclusion, pistas: i.pistas, notas: i.notas } })
        .then(function (d) {
          i.checklist = d.checklist; i.estado = d.estado; if (i.analisis && d.analisis) i.analisis.al_dia = d.analisis.al_dia;
          var c = document.getElementById('caCheck'); if (c) c.innerHTML = htmlChecklist();
          var b = document.getElementById('caEnviar'); if (b) b.disabled = !d.checklist.listo;
          var s2 = document.getElementById('caSave'); S.guardado = { id: i.id, hora: new Date().toLocaleTimeString(region(), { hour: '2-digit', minute: '2-digit' }) }; if (s2) s2.textContent = avisoGuardado();
        }).catch(function (e) { var s3 = document.getElementById('caSave'); if (s3) s3.textContent = 'No se pudo guardar: ' + LDEspera.texto(e); });
    }, inmediato ? 0 : 900);
  }
  function guardarYa() {
    clearTimeout(S.timer); var i = S.inv;
    return api('/investigaciones/' + i.id, { method: 'PUT', body: { titulo: i.titulo, pregunta: i.pregunta, conclusion: i.conclusion, pistas: i.pistas, notas: i.notas } });
  }
  function togglePin(ref) {
    if (!S.inv) { S.tab = 'nb'; pintarMesa(); return; }
    if (!editable()) return;
    var k = S.inv.pistas.map(function (p) { return p.ref; }).indexOf(ref);
    if (k >= 0) S.inv.pistas.splice(k, 1);
    else { var it = itemPorRef(ref); if (!it) return; it.ref = ref; it.comentario = ''; S.inv.pistas.push(it); }
    var y = window.scrollY; pintarMesa(); window.scrollTo(0, y); guardar(true);
  }
  root.addEventListener('toggle', function (ev) { var d = ev.target; if (d.matches && d.matches('details[data-nota]')) S.notaAb[d.getAttribute('data-nota')] = d.open; if (d.matches && d.matches('details[data-tx]') && S.textos) S.textos.abierto[d.getAttribute('data-tx')] = d.open; }, true);
  root.addEventListener('click', function (ev) {
    var ci = ev.target.closest('[data-cita]');
    if (ci && root.contains(ci)) { ev.preventDefault(); var dest = document.getElementById('h-' + ci.getAttribute('data-cita')); if (dest) { dest.scrollIntoView({ behavior: 'smooth', block: 'center' }); dest.classList.add('ca-row--marca'); setTimeout(function () { dest.classList.remove('ca-row--marca'); }, 1800); } else { ci.title = 'Ese hecho está en una sección oculta o colapsada.'; } return; }
    var t = ev.target.closest('button'); if (!t || !root.contains(t)) return;
    if (t.hasAttribute('data-ir')) { var di = document.getElementById(t.getAttribute('data-ir')); if (di) { di.scrollIntoView({ block: 'start' }); di.focus({ preventScroll: true }); } return; }
    if (t.hasAttribute('data-tab')) { S.tab = t.getAttribute('data-tab'); pintarMesa(); return; }
    if (t.hasAttribute('data-pin')) { togglePin(t.getAttribute('data-pin')); return; }
    if (t.hasAttribute('data-receta')) { var rc = receta(t.getAttribute('data-receta')); if (rc && editable()) guardarConfig({ receta: rc.id, herramientas: rc.herramientas.slice(), preguntas: rc.preguntas.slice(), motivo: '' }); return; }
    if (t.hasAttribute('data-mv')) { var mv = t.getAttribute('data-mv').split(':'), c0 = JSON.parse(JSON.stringify(configActual())), a0 = +mv[0], b0 = a0 + (+mv[1]); if (b0 < 1 || b0 >= c0.herramientas.length) return; var tmp = c0.herramientas[a0]; c0.herramientas[a0] = c0.herramientas[b0]; c0.herramientas[b0] = tmp; c0.receta = 'personal'; guardarConfig(c0); return; }
    if (t.hasAttribute('data-quitar')) { var c1 = JSON.parse(JSON.stringify(configActual())); c1.herramientas = c1.herramientas.filter(function (x) { return x !== t.getAttribute('data-quitar'); }); c1.receta = 'personal'; guardarConfig(c1); return; }
    if (t.hasAttribute('data-agregar')) { var c2 = JSON.parse(JSON.stringify(configActual())); c2.herramientas.push(t.getAttribute('data-agregar')); c2.receta = 'personal'; guardarConfig(c2); return; }
    if (t.hasAttribute('data-aplicar')) { var pr = S.inv.chat[+t.getAttribute('data-aplicar')].propuesta; if (pr && editable()) { S.tab = 'exp'; guardarConfig(JSON.parse(JSON.stringify(pr))); window.scrollTo(0, 0); } return; }
    if (t.hasAttribute('data-prensa')) {
      var ar = S.prensa.res.articulos[+t.getAttribute('data-prensa')]; if (!ar || !editable()) return;
      S.inv.notas.push({ id: 'n' + Date.now().toString(36), capa: 'HECHO', texto: 'Noticia' + (ar.fecha ? (ar.tipo_fecha === 'registro_gdelt' ? ' registrada por GDELT el ' : ' del ') + fechaEs(ar.fecha) : '') + ': «' + ar.titulo + '»', url: ar.url, fuente: ar.medio, fecha_fuente: ar.fecha || null, tipo_fecha: ar.tipo_fecha || (ar.fecha ? 'publicacion' : null), contraste: '' });
      var y7 = window.scrollY; pintarMesa(); window.scrollTo(0, y7); guardar(true); return;
    }
    if (t.hasAttribute('data-lobby')) {
      var lp = t.getAttribute('data-lobby').split(':'), au = S.lobby.res[lp[0]].audiencias[+lp[1]]; if (!au || !editable()) return;
      S.inv.notas.push({ id: 'n' + Date.now().toString(36), capa: 'HECHO', texto: textoAudiencia(au), url: au.url, fuente: 'InfoLobby', fecha_fuente: au.fecha, contraste: '' });
      var y10 = window.scrollY; pintarMesa(); window.scrollTo(0, y10); guardar(true); return;
    }
    if (t.hasAttribute('data-txmas')) { var tm = t.getAttribute('data-txmas'); S.textos.ver[tm] = (S.textos.ver[tm] || 5) + 10; S.textos.abierto[tm] = true; var y12 = window.scrollY; pintarMesa(); window.scrollTo(0, y12); return; }
    if (t.hasAttribute('data-txn')) {
      var tp = t.getAttribute('data-txn').split(':'), nt = textoNota(tp[0], +tp[1]); if (!editable()) return;
      S.inv.notas.push({ id: 'n' + Date.now().toString(36), capa: 'HECHO', texto: nt.texto, url: nt.url, fuente: 'BCN', fecha_fuente: nt.fecha, contraste: '' });
      var y13 = window.scrollY; pintarMesa(); window.scrollTo(0, y13); guardar(true); return;
    }
    if (t.hasAttribute('data-formato')) { S.formato = t.getAttribute('data-formato'); pintarContenido(); return; }
    if (t.hasAttribute('data-preg')) {
      var pq = preguntasDisponibles()[+t.getAttribute('data-preg')]; if (!pq || !editable()) return;
      S.inv.notas.push({ id: 'n' + Date.now().toString(36), capa: 'PREGUNTA', texto: pq.texto, url: '', fuente: '', contraste: '' });
      var y3 = window.scrollY; pintarMesa(); window.scrollTo(0, y3); guardar(true); return;
    }
    if (t.hasAttribute('data-ab')) { var kk = t.getAttribute('data-ab'); S.abiertas[kk] = !S.abiertas[kk]; var y0 = window.scrollY; pintarMesa(); window.scrollTo(0, y0); return; }
    if (t.hasAttribute('data-nom')) {
      var idv = t.getAttribute('data-nom'); t.disabled = true; LDEspera.en(t, 'buscar', 'Consultando a la Cámara…');
      api('/votacion/' + encodeURIComponent(idv)).then(function (d) { S.nominal[idv] = d.votos || []; var y1 = window.scrollY; pintarMesa(); window.scrollTo(0, y1); })
        .catch(function (e) { t.disabled = false; t.textContent = 'No se pudo: ' + LDEspera.texto(e); });
      return;
    }
    if (t.hasAttribute('data-etapa')) { var g = t.getAttribute('data-etapa'); S.abiertas[g] = !S.abiertas[g]; var y = window.scrollY; pintarMesa(); window.scrollTo(0, y); return; }
    if (t.hasAttribute('data-add')) { S.inv.notas.push({ id: 'n' + Date.now().toString(36), capa: t.getAttribute('data-add'), texto: '', url: '', fuente: '', contraste: '' }); pintarMesa(); enfocarNota(S.inv.notas.length - 1); return; }
    if (t.hasAttribute('data-del')) { if (confirm('¿Borrar esta nota?')) { S.inv.notas.splice(+t.getAttribute('data-del'), 1); pintarMesa(); guardar(true); } return; }
    if (t.hasAttribute('data-decision')) { decidir(t.getAttribute('data-decision')); return; }
    var act = t.getAttribute('data-act');
    if (act === 'lobby-nota') {
      S.inv.notas.push({ id: 'n' + Date.now().toString(36), capa: 'HECHO', texto: 'Audiencia de lobby: [quién] se reunió con [autoridad] el [fecha] sobre [materia]', url: '', fuente: 'InfoLobby', contraste: '' });
      S.notaAb[S.inv.notas[S.inv.notas.length - 1].id] = true; S.tab = 'nb'; pintarMesa(); enfocarNota(S.inv.notas.length - 1, true); guardar(true); return;
    }
    if (act === 'prensa-buscar') {
      var pf = document.getElementById('caPrM').value, pq = document.getElementById('caPrQ').value, pd = +document.getElementById('caPrD').value, pm = document.getElementById('caPrMsg');
      S.prensa = { fecha: pf, palabras: pq, dias: pd, res: null }; t.disabled = true; LDEspera.en(pm, 'buscar', 'Buscando en el archivo de noticias (puede tardar hasta un minuto)…');
      api('/prensa?fecha=' + encodeURIComponent(pf) + '&dias=' + pd + '&q=' + encodeURIComponent(pq)).then(function (r) { S.prensa.res = r; var y5 = window.scrollY; pintarMesa(); window.scrollTo(0, y5); })
        .catch(function (e) { S.prensa.res = { cobertura: true, articulos: [], aviso: LDEspera.texto(e), guiadas: e.data && e.data.guiadas }; var y6 = window.scrollY; pintarMesa(); window.scrollTo(0, y6); });
      return;
    }
    if (act === 'texto-comparar') {
      var tz = S.textos = { boletin: S.exp.meta.boletin, res: null, error: null, ver: {}, abierto: { modificados: true } };
      t.disabled = true; LDEspera.en(document.getElementById('caTxMsg'), 'comparar', 'Comparando los dos textos (puede tardar hasta un minuto)…');
      api('/textos/' + encodeURIComponent(tz.boletin)).then(function (r) { tz.res = r; }).catch(function (e) { tz.error = LDEspera.texto(e); })
        .then(function () { if (!S.exp || S.textos !== tz) return; var y11 = window.scrollY; pintarMesa(); window.scrollTo(0, y11); });
      return;
    }
    if (act === 'lobby-buscar') {
      var lb = S.lobby = { fecha: document.getElementById('caLoM').value, personas: document.getElementById('caLoP').value, temas: document.getElementById('caLoT').value, dias: +document.getElementById('caLoD').value, res: null, error: null };
      t.disabled = true; LDEspera.en(document.getElementById('caLoMsg'), 'buscar', 'Consultando el registro de lobby…');
      api('/lobby?fecha=' + encodeURIComponent(lb.fecha) + '&dias=' + lb.dias + '&personas=' + encodeURIComponent(lb.personas) + '&temas=' + encodeURIComponent(lb.temas)).then(function (r) { lb.res = r; }).catch(function (e) { lb.error = LDEspera.texto(e); })
        .then(function () { if (!S.exp || S.lobby !== lb) return; var y8 = window.scrollY; pintarMesa(); window.scrollTo(0, y8); });
      return;
    }
    if (act === 'votsen') {
      var bv = S.exp.meta.boletin; t.disabled = true; LDEspera.en(document.getElementById('caVsMsg'), 'buscar', 'Consultando a la Biblioteca del Congreso…');
      api('/votaciones-senado/' + encodeURIComponent(bv)).then(function (r) { (S.votSen = S.votSen || {})[bv] = r; if (!S.exp || S.exp.meta.boletin !== bv) return; var yv = window.scrollY; pintarMesa(); window.scrollTo(0, yv); })
        .catch(function (e) { t.disabled = false; var vm = document.getElementById('caVsMsg'); if (vm) vm.textContent = LDEspera.texto(e); });
      return;
    }
    if (act === 'bcn-reintentar') {
      t.disabled = true; LDEspera.en(document.getElementById('caBcnMsg'), 'buscar', 'Consultando a la Biblioteca del Congreso…');
      cargarExpediente(S.exp.meta.boletin, true).then(function (exp) { S.exp = exp; var y9 = window.scrollY; pintarMesa(); window.scrollTo(0, y9); if (/^(error|copia_guardada)$/.test(exp.meta.estado_fuentes.bcn)) { var bm = document.getElementById('caBcnMsg'); if (bm) bm.textContent = 'Todavía no responde. Intenta de nuevo en unos minutos.'; } })
        .catch(function (e) { t.disabled = false; var bm = document.getElementById('caBcnMsg'); if (bm) bm.textContent = LDEspera.texto(e); });
      return;
    }
    if (act === 'cv-comparar') {
      var ia = document.getElementById('caCvA').value, ib = document.getElementById('caCvB').value, cm = document.getElementById('caCvMsg');
      if (ia === ib) { cm.textContent = 'Elige dos votaciones distintas.'; return; }
      var va = S.exp.votaciones.filter(function (v) { return v.id === ia; })[0], vb = S.exp.votaciones.filter(function (v) { return v.id === ib; })[0];
      if (va.camara !== vb.camara) { cm.textContent = 'Esas votaciones son de cámaras distintas (' + va.camara + ' y ' + vb.camara + '). Compara dos de la misma cámara: son personas distintas.'; return; }
      var alc = function (v) { var t = ((v.tipo || '') + ' ' + (v.tema || '')).toLowerCase(); return /en general/.test(t) ? 'g' : /en particular/.test(t) && !/art[ií]culo|inciso|n[uú]mero|letra/.test(t) ? 'p' : 'x:' + t.slice(0, 40); };
      S.cvAlcance = alc(va) !== alc(vb);
      t.disabled = true; LDEspera.en(cm, 'buscar', 'Consultando el voto de cada parlamentario…');
      var traer = function (v) { return nominalDe(v) ? Promise.resolve() : api('/votacion/' + encodeURIComponent(v.idCamara)).then(function (d) { S.nominal[v.idCamara] = d.votos || []; }); };
      Promise.all([traer(va), traer(vb)]).then(function () {
        if (!nominalDe(va).length || !nominalDe(vb).length) throw new Error('Una de las votaciones no trae el detalle por parlamentario.');
        S.cv = { a: ia, b: ib, res: compararVotos(va, vb), alcanceDistinto: S.cvAlcance }; var y4 = window.scrollY; pintarMesa(); window.scrollTo(0, y4);
      }).catch(function (e) { t.disabled = false; cm.textContent = LDEspera.texto(e); });
      return;
    }
    if (act === 'senado-abrir') { S.senadoForm = true; S.senadoPaso = 1; S.senadoPrev = null; repintarSenado(); return; }
    if (act === 'senado-cerrar') { S.senadoForm = false; S.senadoPrev = null; S.senadoManual = false; S.senadoPaso = 1; repintarSenado(); return; }
    if (act === 'senado-pegar') {
      var aMano = function (txt) { S.senadoManual = true; repintarSenado(txt); var c = document.getElementById('caSenTxt'); if (c) c.focus(); };
      if (!navigator.clipboard || !navigator.clipboard.readText) { aMano('Este navegador no deja pegar con un botón. Pégalo en el cuadro del paso 3.'); return; }
      LDEspera.en(document.getElementById('caSenMsg'), 'leer', 'Leyendo lo que copiaste…');
      navigator.clipboard.readText().then(function (txt) { leerSenado(txt, t); })
        .catch(function () { aMano('El navegador no dio permiso para leer lo que copiaste. Pégalo en el cuadro del paso 3.'); });
      return;
    }
    if (act === 'senado-otra') { S.senadoPrev = null; S.senadoPaso = 2; repintarSenado(); return; }
    if (act === 'senado-usar') {
      var sen = S.senadoPrev, bol = S.exp.meta.boletin; if (!sen) return; t.disabled = true;
      var p = (S.inv && editable()) ? (S.inv.senado = sen, api('/investigaciones/' + S.inv.id, { method: 'PUT', body: { senado: sen } })) : (S.senadoLocal[bol] = sen, Promise.resolve());
      p.then(function () { return cargarExpediente(bol); }).then(function (exp) { S.senadoForm = false; S.senadoPrev = null; S.senadoManual = false; S.senadoPaso = 1; S.exp = exp; pintarMesa(); })
        .catch(function (e) { t.disabled = false; alert(LDEspera.texto(e)); });
      return;
    }
    if (act === 'guardar') { guardar(true); return; }
    if (act === 'login') pedirSesion();
    else if (act === 'crear') {
      t.disabled = true;
      api('/investigaciones', { method: 'POST', body: { boletin: S.exp.meta.boletin, tituloProyecto: S.exp.ficha.titulo } })
        .then(function (inv) { var sl = S.senadoLocal[S.exp.meta.boletin], q = inquietud(), body = {}; if (sl) body.senado = sl; if (q && !/^\d/.test(q)) body.pregunta = q.charAt(0).toUpperCase() + q.slice(1); return Object.keys(body).length ? api('/investigaciones/' + inv.id, { method: 'PUT', body: body }).then(function () { return inv; }) : inv; })
        .then(function (inv) { S.tab = 'exp'; location.replace('#inv/' + inv.id); })
        .catch(function (e) { t.disabled = false; alert(LDEspera.texto(e)); });
    } else if (act === 'enviar') {
      if (!confirm(!S.inv.boletin ? tr('La investigación pasa a revisión. Mientras se revisa no podrás editarla. ¿Enviar?') : 'Al enviarla, Clío fija una copia del expediente oficial de hoy y la investigación pasa a revisión. Mientras se revisa no podrás editarla. ¿Enviar?')) return;
      t.disabled = true;
      api('/investigaciones/' + S.inv.id + '/enviar', { method: 'POST' }).then(function (d) { S.inv = d; pintarMesa(); window.scrollTo(0, 0); })
        .catch(function (e) { t.disabled = false; if (e.data && e.data.checklist) { S.inv.checklist = e.data.checklist; pintarMesa(); } alert(LDEspera.texto(e)); });
    } else if (act === 'cerrar' || act === 'reabrir') {
      if (act === 'cerrar' && !confirm('Al cerrarla queda guardada y solo de lectura, sin publicarse. Puedes reabrirla cuando quieras. ¿Cerrar la investigación?')) return;
      t.disabled = true;
      // Primero se guarda lo que estuviera a medio escribir: después de cerrarla ya no se puede.
      (act === 'cerrar' ? guardarYa() : Promise.resolve()).then(function () { return api('/investigaciones/' + S.inv.id + '/' + act, { method: 'POST' }); })
        .then(function (d) { S.inv = d; if (act === 'cerrar') S.tab = 'nb'; pintarMesa(); window.scrollTo(0, 0); }).catch(function (e) { t.disabled = false; alert(LDEspera.texto(e)); });
    } else if (act === 'copiar-cont') {
      var ct = document.getElementById('caContTxt'), cm2 = document.getElementById('caContMsg');
      var bien = function () { cm2.textContent = 'Copiado. Ya puedes pegarlo donde quieras.'; }, mal = function () { ct.focus(); ct.select(); cm2.textContent = 'El navegador no dejó copiar. El texto quedó seleccionado: cópialo con el teclado.'; };
      repasaCont(ct.value, function () { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ct.value).then(bien, mal); else mal(); });
    } else if (act === 'bajar-cont') return void repasaCont(document.getElementById('caContTxt').value, function () {
      var url = URL.createObjectURL(new Blob([document.getElementById('caContTxt').value], { type: 'text/plain;charset=utf-8' })), an = document.createElement('a');
      an.href = url; an.download = 'clio-' + (S.cont.boletin || 'tema') + '-' + S.formato + '.txt'; document.body.appendChild(an); an.click(); an.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }); else if (act === 'retirar') {
      api('/investigaciones/' + S.inv.id + '/retirar', { method: 'POST' }).then(function (d) { S.inv = d; pintarMesa(); }).catch(function (e) { alert(LDEspera.texto(e)); });
    } else if (act === 'borrar') {
      if (!confirm('¿Borrar esta investigación? No se puede deshacer.')) return;
      api('/investigaciones/' + S.inv.id, { method: 'DELETE' }).then(function () { S.inv = null; go('#mis'); }).catch(function (e) { alert(LDEspera.texto(e)); });
    }
  });
  root.addEventListener('click', function (ev) {
    if (!ev.target.closest('#caSenLink')) return;
    S.senadoPaso = 2; setTimeout(function () { if (S.senadoForm) repintarSenado(); }, 0);   // después de abrir la pestaña
  });
  root.addEventListener('change', function (ev) { if (ev.target.id === 'caSenArchivo') leerArchivoSenado(ev.target.files[0]); });
  // Pegar con el teclado en cualquier parte de la página: no necesita permiso del navegador.
  document.addEventListener('paste', function (ev) {
    if (!S.senadoForm || !S.exp || !document.getElementById('caSenMsg')) return;
    var en = ev.target && ev.target.closest && ev.target.closest('input, textarea');
    if (en && en.id !== 'caSenTxt') return;
    var txt = ev.clipboardData && ev.clipboardData.getData('text/plain');
    if (!txt) return;
    ev.preventDefault(); leerSenado(txt);
  });
  root.addEventListener('submit', function (ev) {
    if (ev.target.id !== 'caChatF') return;
    ev.preventDefault(); var inp = document.getElementById('caChatIn'), v = inp.value.trim(); if (v.length < 2) return; enviarChat(v);
  });
  root.addEventListener('input', function (ev) {
    var t = ev.target; if (!S.inv || !editable()) return;
    if (t.hasAttribute('data-f')) S.inv[t.getAttribute('data-f')] = t.value;
    else if (t.hasAttribute('data-pc')) S.inv.pistas[+t.getAttribute('data-pc')].comentario = t.value;
    else if (t.hasAttribute('data-nf')) S.inv.notas[+t.getAttribute('data-n')][t.getAttribute('data-nf')] = t.value;
    else return;
    guardar(false);
  });

  // En las publicadas, cada persona ve «Borrar» solo en las suyas.
  function misPublicadas() {
    if (!token()) return; api('/investigaciones').then(function (l) {
      l.filter(function (i) { return i.estado === 'publicada'; }).forEach(function (i) { document.querySelectorAll('#caPub > li').forEach(function (li) { var a = li.querySelector('a.ca-item'); if (a && a.getAttribute('href') === '/pages/clio-caso.html?id=' + i.id && !li.querySelector('button')) { li.classList.add('ca-mia'); li.insertAdjacentHTML('beforeend', botonBorrar(i)); } }); });
    }).catch(function () {});
  }
  function botonBorrar(i) { return '<button type="button" class="ca-more" data-inv-borra="' + esc(i.id) + '"' + (i.estado === 'publicada' ? ' data-publicada="1"' : '') + '>Borrar</button>'; }
  // Dos toques, como en las rápidas: el segundo confirma. Una publicada avisa que deja de verse para todos.
  root.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-inv-borra]'), id, di = function (x) { t.textContent = window.LDI18N ? LDI18N.t(x) : x; }; if (!t) return; ev.preventDefault();
    if (!t.hasAttribute('data-seguro')) { t.setAttribute('data-seguro', '1'); di(t.hasAttribute('data-publicada') ? '¿Borrar para todos?' : '¿Borrar para siempre?'); return; }
    id = t.getAttribute('data-inv-borra'); t.disabled = true; di('Borrando…');
    api('/investigaciones/' + id, { method: 'DELETE' }).then(function () { document.querySelectorAll('[data-inv-borra="' + id + '"]').forEach(function (b) { var li = b.closest('li'); if (li) li.remove(); }); Fichas.olvidaLarga(id); }).catch(function (e) { t.disabled = false; t.removeAttribute('data-seguro'); di('Borrar'); alert(LDEspera.texto(e)); });
  });
  /* ---------- mis investigaciones ---------- */
  function vMis() {
    if (!token()) { root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Mis investigaciones</h1><div class="ca-note">Inicia sesión para ver tus investigaciones.<div class="ca-actions"><button class="clio-btn clio-btn--primary" data-act="login">Iniciar sesión</button></div></div></div>'; return; }
    cargando();
    api('/investigaciones').then(function (l) {
      root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Mis investigaciones</h1><div id="caCortas"></div><h2>Investigaciones a fondo</h2>' +
        (l.length ? '<ul class="ca-list ca-list--mias">' + l.map(function (i) {
          return '<li class="ca-mia"><a class="ca-item" href="#inv/' + esc(i.id) + '"><span class="ca-item-t">' + esc(i.titulo || i.tituloProyecto || i.pregunta || 'Sin titular') + '<span class="ca-estado ca-estado--' + i.estado + '">' + ESTADOS[i.estado] + '</span></span><span class="ca-item-m">' + origen(i) + ' · ' + (i.boletin ? i.pistas.length + ' pistas · ' : '') + i.notas.length + ' notas · editada ' + fecha(i.updatedAt) + '</span></a>' + botonBorrar(i) + '</li>';
        }).join('') + '</ul>' : '<p class="ca-muted">Todavía no tienes investigaciones a fondo.</p>') +
        '<div class="ca-actions"><a class="clio-btn clio-btn--primary" href="#">Empezar una investigación</a></div></div>'; Fichas.sigue();
    }).catch(function (e) { fallo(e, '#'); });
  }

  /* ---------- lectura (publicada o en revisión) ---------- */
  function htmlLectura(i, modo) {
    var s = i.snapshot || {}, f = s.ficha || {}, h = '';
    h += '<p class="ca-kicker">' + origen(i) + (f.ley ? ' · Ley ' + esc(f.ley) : '') + '</p><h1>' + esc(i.titulo) + '</h1>' +
      '<p class="ca-muted">Por ' + esc(i.autorNombre || '—') + (i.publicadaAt ? ' · publicada ' + fecha(i.publicadaAt) : i.enviadaAt ? ' · enviada ' + fecha(i.enviadaAt) : '') + '</p>' +
      '<div class="ca-read-q">' + esc(i.pregunta) + '</div>';
    if (f.titulo) h += '<div class="ca-ficha"><span class="ca-kicker">El proyecto</span><div>' + esc(f.titulo) + '</div><div class="ca-src">' + (s.meta && s.meta.fuentes || []).map(function (x) { return '<a href="' + esc(x.humano) + '" target="_blank" rel="noopener">' + esc(x.nombre) + ' ↗</a>'; }).join('') + '</div></div>';
    if (!i.boletin) h += Tema.lectura(i);
    else h += '<h2>Las pistas</h2>';
    i.pistas.slice().sort(function (a, b) { return String(a.fecha || '9').localeCompare(String(b.fecha || '9')); }).forEach(function (p) {
      h += '<div class="ca-row ca-row--' + p.capa + '"><div class="ca-row-main"><div class="ca-row-head">' + capa(p.capa) + (p.fecha ? '<span class="ca-date">' + fecha(p.fecha) + '</span>' : '') + '</div><div class="ca-row-t">' + esc(p.titulo) + '</div>' + (p.detalle ? '<p>' + esc(p.detalle) + '</p>' : '') + (p.comentario ? '<p class="ca-q">' + esc(p.comentario) + '</p>' : '') + (p.url ? '<p><a href="' + esc(p.url) + '" target="_blank" rel="noopener">Fuente ↗</a></p>' : '') + '</div></div>';
    });
    (i.boletin ? ['HECHO', 'HIPOTESIS', 'PREGUNTA'] : ['HIPOTESIS', 'PREGUNTA']).forEach(function (c) {
      var ns = i.notas.filter(function (n) { return n.capa === c; }); if (!ns.length) return;
      h += '<h2>' + { HECHO: 'Otros hechos encontrados', HIPOTESIS: 'Hipótesis (no probadas)', PREGUNTA: 'Preguntas abiertas' }[c] + '</h2>';
      ns.forEach(function (n) {
        h += '<div class="ca-nota ca-nota--' + c + '"><div class="ca-row-head">' + capa(c) + '</div><div>' + esc(n.texto) + '</div>' +
          (n.url ? '<p class="ca-src"><a href="' + esc(n.url) + '" target="_blank" rel="noopener">' + esc(n.fuente || 'Fuente') + ' ↗</a></p>' : '') +
          (n.contraste ? '<p class="ca-muted"><strong>Cómo comprobarla:</strong> ' + esc(n.contraste) + '</p>' : '') + '</div>';
      });
    });
    h += '<h2>Conclusión</h2><div class="ca-nb-block">' + esc(i.conclusion).replace(/\n/g, '<br>') + '</div>';
    if (i.hash) h += '<p class="ca-hash">Huella de verificación (SHA-256): ' + esc(i.hash) + (s.meta ? ' · datos oficiales consultados el ' + fecha(s.meta.consultado) : '') + '</p>';
    if (modo === 'rev') {
      h += '<h2>Decisión de revisión</h2><div class="ca-nb-block"><label class="ca-lab" for="caRevCom">Comentario para la autora o el autor</label><textarea id="caRevCom" placeholder="Obligatorio si la devuelves: qué falta o qué hay que corregir."></textarea>' +
        '<div class="ca-actions"><button class="clio-btn clio-btn--primary" data-decision="publicar">Publicar</button><button class="clio-btn" data-decision="devolver">Devolver con comentarios</button></div></div>';
    }
    return h;
  }
  function vLeer(id) {
    cargando();
    api('/publicadas/' + encodeURIComponent(id)).then(function (i) { root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a>' + htmlLectura(i, 'leer') + '<div class="ca-actions"><a class="clio-btn clio-btn--primary" href="#contenido/pub/' + esc(i.id) + '">Crear contenido con esta investigación</a></div></div>'; })
      .catch(function (e) { fallo(e, '#'); });
  }
  /* ---------- crear contenido ----------
     Se arma solo con lo que la investigación ya tiene, sin IA: cada hecho lleva su enlace,
     las hipótesis se anuncian como tales y siempre se dice si pasó por revisión. */
  var FORMATOS = [['breve', 'Publicación breve'], ['hilo', 'Hilo'], ['video', 'Guion de video'], ['articulo', 'Artículo']];
  function recorta(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; }
  function punto(s) { s = String(s || '').trim(); return !s || /[.!?…]$/.test(s) ? s : s + '.'; }
  function lamina(i) {
    var X = LDCruces, p = i.pistas.filter(function (x) { return x.capa === 'HECHO'; }).map(function (x) { return { t: (x.fecha ? fechaEs(x.fecha) + ': ' : '') + x.titulo, f: 'expediente oficial', d: x.fecha }; })
      .concat(i.notas.filter(function (n) { return n.capa === 'HECHO' && n.url; }).map(function (n) { return { t: n.texto, f: n.fuente, d: n.fecha_fuente }; })).sort(function (a, b) { return String(a.d || '9').localeCompare(String(b.d || '9')); });
    var hip = i.notas.filter(function (n) { return n.capa === 'HIPOTESIS' && n.texto; })[0], publicada = i.estado === 'publicada';
    return { titulo: X.corta(i.titulo || i.tituloProyecto || i.pregunta || 'Investigación', 160), sub: 'Investigación con datos públicos', puntos: p.map(function (x) { return { t: X.corta(x.t, 420), f: x.f }; }), cruce: i.conclusion ? X.corta(i.conclusion, 420) : '',
      falta: !i.conclusion && hip ? 'Hipótesis, todavía no probada: ' + X.corta(hip.texto, 200) : '', pie: publicada ? 'Revisada y publicada en Clío, LogoDemocracy.' : X.FIRMA };
  }
  function redactar(i, formato) {
    var hechos = i.pistas.filter(function (p) { return p.capa === 'HECHO'; }).sort(function (a, b) { return String(a.fecha || '9').localeCompare(String(b.fecha || '9')); })
      .map(function (p) { return { t: (p.fecha ? fechaEs(p.fecha) + ': ' : '') + p.titulo + (p.tipo === 'votacion' && p.detalle ? ' (' + p.detalle + ')' : ''), c: p.comentario, u: p.url }; })
      .concat(i.notas.filter(function (n) { return n.capa === 'HECHO' && n.url; }).sort(function (a, b) { return i.boletin ? 0 : String(a.fecha_fuente || '9').localeCompare(String(b.fecha_fuente || '9')); }).map(function (n) { return { t: (!i.boletin && n.fecha_fuente && n.texto.indexOf(fechaEs(n.fecha_fuente)) < 0 ? fechaEs(n.fecha_fuente) + ': ' : '') + n.texto, u: n.url, f: n.fuente }; }));
    var de = function (c) { return i.pistas.filter(function (p) { return p.capa === c; }).map(function (p) { return p.titulo + (p.detalle ? '. ' + p.detalle : ''); }); };
    var notas = function (c) { return i.notas.filter(function (n) { return n.capa === c && n.texto; }); };
    var calc = de('PATRON'), zonas = de('OPACIDAD'), hip = notas('HIPOTESIS'), preg = notas('PREGUNTA').map(function (n) { return n.texto; });
    var titulo = i.titulo || i.tituloProyecto || (i.boletin ? 'Boletín ' + i.boletin : i.pregunta), publicada = i.estado === 'publicada';
    var enlace = location.origin + '/pages/clio.html' + (publicada ? '#leer/' + i.id : '#exp/' + encodeURIComponent(i.boletin));
    var firma = (i.pais && i.pais !== LDPaises.BASE ? 'País investigado: ' + LDPaises.nombre(i.pais) + '. ' : '') + (publicada ? 'Investigación de ' + (i.autorNombre || 'Clío') + ', revisada y publicada en Clío, LogoDemocracy: ' + enlace
      : 'Investigación personal hecha con Clío, LogoDemocracy. No ha pasado por revisión.' + (i.boletin ? ' Expediente del boletín ' + i.boletin + ': ' + enlace : ''));
    var fuente = function (h) { return h.u ? ' ' + h.u : ''; }, L = [];
    if (formato === 'breve') {
      L.push(titulo, '');
      if (i.pregunta && i.pregunta !== titulo) L.push(i.pregunta, '');
      hechos.slice(0, 3).forEach(function (h) { L.push('• ' + punto(recorta(h.t, 220))); });
      if (hechos.length) L.push('');
      if (i.conclusion) L.push(recorta(i.conclusion, 400), '');
      if (preg[0]) L.push('Queda abierto: ' + preg[0], '');
      L.push(firma);
    } else if (formato === 'hilo') {
      var ps = [recorta(titulo + (i.pregunta && i.pregunta !== titulo ? '. ' + i.pregunta : ''), 250)];
      hechos.slice(0, 7).forEach(function (h) { ps.push(punto(recorta(h.t, h.u ? 190 : 250)) + fuente(h)); });
      calc.slice(0, 2).forEach(function (x) { ps.push('Un cálculo con esos datos: ' + punto(recorta(x, 210))); });
      if (zonas[0]) ps.push('Lo que no se puede saber: ' + punto(recorta(zonas[0], 210)));
      if (hip[0]) ps.push('Hipótesis, no probada: ' + punto(recorta(hip[0].texto, 210)));
      if (i.conclusion) ps.push(recorta(i.conclusion, 250));
      ps.push(firma);
      ps.forEach(function (x, k) { L.push((k + 1) + '/' + ps.length + ' ' + x, ''); });
    } else if (formato === 'video') {
      L.push('GUION: ' + titulo, 'Duración aproximada: 1 minuto', '', '[0:00] Gancho', i.pregunta || titulo, '', '[0:10] Lo que consta');
      hechos.slice(0, 3).forEach(function (h) { L.push('- ' + punto(recorta(h.t, 160))); });
      if (calc[0]) L.push('', '[0:30] El dato que llama la atención', punto(recorta(calc[0], 200)));
      if (zonas[0] || hip[0]) L.push('', '[0:40] Lo que no sabemos', zonas[0] ? punto(recorta(zonas[0], 180)) : 'Hay una hipótesis, todavía sin probar: ' + punto(recorta(hip[0].texto, 160)));
      L.push('', '[0:50] Cierre', i.conclusion ? recorta(i.conclusion, 260) : (preg[0] || 'La pregunta sigue abierta.'), '', 'En pantalla o en la descripción:', firma);
      hechos.slice(0, 3).forEach(function (h) { if (h.u) L.push(h.u); });
    } else {
      L.push(titulo, '');
      if (i.pregunta && i.pregunta !== titulo) L.push(i.pregunta, '');
  if (i.boletin && i.tituloProyecto) L.push('El proyecto: ' + i.tituloProyecto + ' (boletín ' + i.boletin + ').', '');
      if (hechos.length) { L.push('LO QUE CONSTA', ''); hechos.forEach(function (h, k) { L.push('- ' + punto(h.t) + (h.c ? ' ' + punto(h.c) : '') + (h.u ? ' [' + (k + 1) + ']' : '')); }); L.push(''); }
      if (calc.length) { L.push('LO QUE MUESTRAN LOS CÁLCULOS', ''); calc.forEach(function (x) { L.push('- ' + punto(x)); }); L.push(''); }
      if (zonas.length) { L.push('LO QUE NO SE PUEDE SABER', ''); zonas.forEach(function (x) { L.push('- ' + punto(x)); }); L.push(''); }
      if (hip.length) { L.push('HIPÓTESIS (NO PROBADAS)', ''); hip.forEach(function (n) { L.push('- ' + punto(n.texto) + (n.contraste ? ' Cómo comprobarla: ' + punto(n.contraste) : '')); }); L.push(''); }
      if (i.conclusion) L.push('CONCLUSIÓN', '', i.conclusion, '');
      if (preg.length) { L.push('PREGUNTAS ABIERTAS', ''); preg.forEach(function (x) { L.push('- ' + x); }); L.push(''); }
      if (hechos.some(function (h) { return h.u; })) { L.push('FUENTES', ''); hechos.forEach(function (h, k) { if (h.u) L.push('[' + (k + 1) + '] ' + (h.f ? h.f + ': ' : '') + h.u); }); L.push(''); }
      L.push(firma);
    }
    return L.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }
  function vContenido(tipo, id) {
    cargando();
    Promise.all([api((tipo === 'pub' ? '/publicadas/' : '/investigaciones/') + encodeURIComponent(id || '')), window.LDModulos && LDModulos.listo]).then(function (r) { var i = r[0]; S.cont = i; S.contTipo = tipo; S.formato = 'breve'; pintarContenido(); })
      .catch(function (e) { fallo(e, tipo === 'pub' ? '#' : '#mis'); });
  }
  // Una sola raya que no se cruza, aquí igual que en la investigación rápida: acusar a alguien sin una pieza que lo diga. La mira el motor, sin IA.
  function acusaCont(texto) {
    var i = S.cont, h = i.pistas.map(function (p) { return { f: p.fecha, q: p.titulo, c: p.detalle, m: 'expediente oficial', k: 'oficial' }; }).concat(i.notas.filter(function (n) { return n.capa === 'HECHO'; }).map(function (n) { return { f: n.fecha_fuente, q: n.texto, c: '', m: n.fuente, k: 'prensa' }; })).slice(0, 60)
      .map(function (x, k) { var f = /^\d{4}-\d\d-\d\d/.test(x.f || '') ? String(x.f).slice(0, 10) : '2026-01-01'; return { id: 'E' + (k + 1), tipo: 'hecho', ini: f, fin: f, que: String(x.q || '').slice(0, 240), cita: String(x.c || x.q || '').slice(0, 400), clase: x.k, medio: x.m || 'Fuente' }; });
    return api('/periodista/repaso', { method: 'POST', body: { hilo: h.slice(0, 12), fuera: h, texto: texto } }).then(function (r) { return r.acusa || []; });
  }
  function repasaCont(texto, sigue) {
    var m = document.getElementById('caContMsg'); m.textContent = 'El motor revisa tu texto…';
    acusaCont(texto).then(function (l) { m.textContent = ''; if (!l.length) return sigue(); m.innerHTML = 'Esto acusa a alguien, y ninguna de tus fuentes lo dice. Cámbialo para poder copiarlo. <b data-no-i18n>«' + esc(l[0].frase) + '»</b>'; }).catch(function () { m.textContent = 'Clío no pudo revisar tu texto ahora. Inténtalo de nuevo en un momento.'; });
  }
  function pintarContenido() {
    var i = S.cont, pub = S.contTipo === 'pub', h = '<div class="ca"><a class="ca-back" href="' + (pub ? '#leer/' : '#inv/') + esc(i.id) + '">← Volver a la investigación</a><h1>Crear contenido para redes</h1>';
    h += '<p class="ca-lead">' + (IA.activa() && !pub ? 'Clío arma un borrador con lo que hay en la investigación: cada hecho con su fuente y cada hipótesis señalada como tal. La IA solo propone titulares. Edítalo a tu gusto antes de compartirlo.' : 'Clío arma un borrador con lo que hay en la investigación: cada hecho con su fuente y cada hipótesis señalada como tal. No usa IA ni agrega nada. Edítalo a tu gusto antes de compartirlo.') + '</p>';
    if (!i.pistas.length && !i.notas.length) return void (root.innerHTML = h + '<div class="ca-note">Todavía no hay material. Guarda al menos una pista o una nota en tu cuaderno y vuelve aquí.</div></div>');
    var mal = !pub && i.checklist ? i.checklist.reglas.filter(function (r) { return !r.ok && ['fuentes', 'contraste', 'lenguaje'].indexOf(r.id) >= 0; }) : [];
    if (mal.length) h += '<div class="ca-note ca-note--warn"><strong>Revisa esto antes de compartir</strong><ul class="ca-check">' + mal.map(function (r) { return '<li><span class="no">○</span><span>' + esc(r.texto) + '</span></li>'; }).join('') + '</ul></div>';
    if (i.notas.some(function (n) { return n.capa === 'HECHO' && !n.url; })) h += '<p class="ca-help">Los hechos sin enlace no se incluyen.</p>';
    h += IA.titulares();
    h += '<div class="ca-ex" role="group" aria-label="Formato">' + FORMATOS.map(function (f) { return '<button class="ca-chip" data-formato="' + f[0] + '" aria-pressed="' + (S.formato === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      (/^es/.test(document.documentElement.lang || 'es') ? '' : '<p class="ca-help">El borrador se escribe en español, como los datos oficiales.</p>') +
      '<label class="ca-lab" for="caContTxt">Tu borrador</label><textarea id="caContTxt" class="ca-cont-txt">' + esc(redactar(i, S.formato)) + '</textarea>' +
      '<div class="ca-actions"><button class="clio-btn clio-btn--primary" data-act="copiar-cont">Copiar el texto</button><button class="clio-btn" data-act="bajar-cont">Descargar como archivo</button></div><p class="ca-save" id="caContMsg" aria-live="polite" style="text-align:left"></p>' + (window.LDModulos && LDModulos.activo('clio-rapida') ? '<div id="caVer">' + LDLamina.html('caLam') + LDHistoria.html('caHis') + '</div>' : '') + '</div>';
    root.innerHTML = h;
    LDLamina.montar(root, 'caLam', lamina(i)); LDHistoria.montar(root, 'caHis', lamina(i));
    var la = lamina(i), ver = document.getElementById('caVer'); if (ver && (la.cruce || la.falta)) acusaCont(la.cruce + '\n' + la.falta).then(function (l) { if (l.length && document.body.contains(ver)) ver.innerHTML = '<div class="ca-note ca-note--warn"><strong>La imagen y el video están en pausa.</strong> Tu conclusión acusa a alguien, y ninguna de tus fuentes lo dice. Cámbiala en tu cuaderno.</div>'; }).catch(function () {});
  }

  function vRevision() {
    cargando();
    yo().then(function (u) {
      if (!u || !u.revisor) { root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Revisión</h1><div class="ca-note">Esta sección es solo para revisores de Clío.</div></div>'; return; }
      return api('/revision').then(function (l) {
        root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Revisión</h1><p class="ca-lead">Investigaciones esperando tu decisión, de la más antigua a la más nueva.</p>' + (LDModulos.activo('clio-rapida') ? '<p><a href="#opiniones">Ver opiniones sobre la investigación rápida</a></p>' : '') + '<p><a href="#bandeja">Ver las sugerencias para mejorar Clío</a>' + globo(u.porDecidir) + '</p>' +
          (l.length ? '<ul class="ca-list">' + l.map(function (i) { return '<li><a class="ca-item" href="#rev/' + esc(i.id) + '"><span class="ca-item-t">' + esc(i.titulo) + '</span><span class="ca-item-m">' + esc(i.autorNombre || '') + ' · ' + origen(i) + ' · enviada ' + fecha(i.enviadaAt) + '</span></a></li>'; }).join('') + '</ul>' : '<p class="ca-muted">No hay investigaciones pendientes.</p>') + '</div>';
      });
    }).catch(function (e) { fallo(e, '#'); });
  }
  function vRev(id) {
    cargando();
    api('/revision/' + encodeURIComponent(id)).then(function (i) { S.rev = i; root.innerHTML = '<div class="ca"><a class="ca-back" href="#revision">← Revisión</a>' + htmlLectura(i, 'rev') + '</div>'; })
      .catch(function (e) { fallo(e, '#revision'); });
  }
  function decidir(d) {
    var c = (document.getElementById('caRevCom') || {}).value || '';
    if (d === 'publicar' && !confirm('¿Publicar esta investigación? Quedará visible para todos en «Investigaciones publicadas».')) return;
    api('/revision/' + S.rev.id, { method: 'POST', body: { decision: d, comentario: c } })
      .then(function () { go('#revision'); }).catch(function (e) { alert(LDEspera.texto(e)); });
  }

  var IA = window.ClioIA({ S: S, api: api, esc: esc, fecha: fecha, root: root, guardar: guardar, guardarYa: guardarYa, enfocarNota: enfocarNota, pintarMesa: pintarMesa, pintarContenido: pintarContenido });
  var Tema = window.ClioTema({ pais: Pais, S: S, api: api, esc: esc, fecha: fecha, root: root, go: go, token: token, cargando: cargando, fallo: fallo, guardar: guardar, crecer: crecer, material: function () { return Material; }, banda: function () { return IA.banda(); }, conIA: function () { return IA.activa(); }, htmlCuaderno: htmlCuaderno, htmlParecidas: htmlParecidas, verParecidas: verParecidas, textoAudiencia: textoAudiencia, ESTADOS: ESTADOS });
  var Material = window.ClioMaterial({ S: S, api: api, esc: esc, fecha: fecha, root: root, guardar: guardar, pintarMesa: pintarMesa, fuente: function (id) { return Tema.fuente(id); }, conIA: function () { return IA.activa(); } });
  var Rapida = window.ClioRapida({ pais: Pais, redactar: redactar, fechaEs: fechaEs, api: api, esc: esc, fecha: fecha, root: root, go: go, token: token, cargando: cargando, fallo: fallo, claves: Tema.claves, hoy: Tema.hoy, aItems: Tema.aItems, discItems: Tema.discItems, LIMITE: Tema.LIMITE });

  var Fichas = window.ClioFichas({ pais: Pais, api: apiDe, esc: esc, fecha: fecha, fechaEs: fechaEs, root: root, go: go, token: token, cargando: cargando, hoy: Tema.hoy, claves: Tema.claves, recibir: Tema.recibir, opinion: Rapida.opinion });

  var PorPais = window.ClioPorPais({ api: api, esc: esc, fecha: fecha, root: root, go: go, cargando: cargando, fallo: fallo, nombre: Pais.nombre, elegir: Pais.elegir, caso: CASO_AGUA, lista: function () { return LDPaises.lista(idioma()); } });

  var Mias = window.ClioMias({ api: api, esc: esc, root: root, tr: tr, token: token, pedirSesion: pedirSesion, cargando: cargando, fallo: fallo, pais: Pais.actual, porRegion: Pais.porRegion, nombre: Pais.nombre });
  // Lo que acompaña a una sugerencia sale de donde está la persona: la rápida o la de a fondo.
  ClioTaller.montar({ root: root, api: api, token: token, pedirSesion: pedirSesion, tr: tr, cargando: cargando, fallo: fallo, go: go, fecha: fecha, nombre: Pais.nombre, pais: Pais.actual, leidas: function () { if (S.yo) { S.yo.novedades = 0; pintarLateral(); } },
    contexto: function () { var x = Fichas.contexto(); if (x || !S.inv || S.inv.boletin) return x; return Tema.contexto(); } });

  /* ---------- enrutador ---------- */
  function render() {
    var h = decodeURIComponent(location.hash.replace(/^#/, ''));
    var aqui = location.hash, parts = h.split('/'), r = parts[0], arg = parts.slice(1).join('/');
    if (r !== 'exp' && r !== 'inv') { Material.limpiar(); S.inv = null; S.exp = null; S.tab = 'exp'; S.abiertas = {}; S.senadoForm = false; S.senadoPrev = null; S.senadoManual = false; S.senadoPaso = 1; S.cv = null; S.prensa = null; S.lobby = null; S.textos = null; S.par = null; }
    if (r === 'buscar') vBuscar(arg);
    else if (r === 'paises') PorPais.lista();
    else if (r === 'mis-fuentes') Mias.ver();
    else if (r === 'taller') ClioTaller.mias();
    else if (r === 'bandeja' || r === 'propuestas') ClioTaller.bandeja(r === 'bandeja' ? arg : '');
    else if (r === 'pais') PorPais.ver(arg);
    else if (r === 'tema') PorPais.paso(Pais.actual(), function () { Tema.vTema(arg); });
    else if (r === 'investigar' || r === 'rapida' || r === 'caminos' || r === 'opiniones') { cargando(); LDModulos.listo.then(function () { if (location.hash === aqui) r === 'investigar' ? PorPais.paso(ClioPaquetes.enTexto(arg.replace(/\/~[a-z]+\d*$/, '')), function () { Fichas.ver(arg); }) : r === 'opiniones' ? Rapida.opiniones() : location.replace(arg ? '#investigar/' + encodeURIComponent(arg.replace(/\/~[a-z]+$/, '')) : '#'); }); }
    else if (r === 'como') Fichas.como();
    else if (r === 'exp') vMesa(arg, null);
    else if (r === 'inv') vMesa(null, arg);
    else if (r === 'mis') vMis();
    else if (r === 'revision') vRevision();
    else if (r === 'rev') vRev(arg);
    else if (r === 'leer') { if (/^[a-f0-9]{24}$/.test(arg)) location.replace('/pages/clio-caso.html?id=' + arg); else vLeer(arg); }
    else if (r === 'contenido') vContenido(parts[1], parts[2]);
    else vPortada();
    pintarLateral();
    if (!S.yo) yo();
  }
  // Al cambiar de idioma, las fechas y los números se vuelven a escribir. No se toca una vista donde la persona pueda estar escribiendo algo sin guardar.
  document.addEventListener('ld:langchange', function () {
    if (S.inv && !S.inv.boletin || S.exp) { if (document.getElementById('caPanel') && !root.contains(document.activeElement)) { var y = window.scrollY; pintarMesa(); window.scrollTo(0, y); } }
    else if (/^#tema/.test(location.hash)) Tema.idioma();
    else if (/^#(mis|leer)/.test(location.hash)) render();
    else if (document.getElementById('caPais')) { pintarPais(); filtrarPub(); }
  });
  window.addEventListener('hashchange', function () { window.scrollTo(0, 0); render(); });
  window.addEventListener('storage', function (e) { if (e.key && e.key.indexOf('clio-') === 0) return;   // otra pestaña guardó una investigación: no se vuelve a pintar esta
    S.yo = null; Mias.olvida(); render(); });
  if (root) render();
})();

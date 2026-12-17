/* =========================================================
   Clío · aplicación (portada, investigar, cuaderno, revisión, lectura)
   Rutas por #hash:
     (vacío)          portada: dos puertas
     #buscar/<texto>  resultados de búsqueda
     #exp/<boletín>   mesa de trabajo sin investigación abierta
     #inv/<id>        mesa de trabajo con tu investigación
     #mis             mis investigaciones
     #revision        cola de revisión (solo revisores)
     #rev/<id>        revisar una investigación
     #leer/<id>       leer una investigación publicada
   Contrato: docs/clio/CONTRATO_CLIO_v0.md
   ========================================================= */
(function () {
  'use strict';
  var API = '/api/clio';
  var CASO_AGUA = { titulo: 'El agua en Chile: once años para cambiar una ley', pregunta: 'En 2016 la reforma pasó la Cámara 63 a 32. En 2022, casi nadie votó en contra: 128 a 2. ¿Qué cambió?', boletin: '7543-12', url: '/pages/clio-caso.html', autor: 'Equipo LogoDemocracy' };
  var ETQ = { HECHO: 'Hecho', PATRON: 'Patrón', HIPOTESIS: 'Hipótesis', OPACIDAD: 'Zona oscura', PREGUNTA: 'Pregunta' };
  var ESTADOS = { borrador: 'Borrador', en_revision: 'En revisión', publicada: 'Publicada', devuelta: 'Devuelta' };
  var root = document.getElementById('clioApp');
  var S = { yo: null, inv: null, exp: null, tab: 'exp', abiertas: {}, guardando: null, timer: null, senadoLocal: {}, nominal: {} };

  /* ---------- utilidades ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function token() { try { return window.LDIdentityProvider && LDIdentityProvider.getToken ? LDIdentityProvider.getToken() : null; } catch (e) { return null; } }
  function api(ruta, op) {
    op = op || {};
    var h = { 'Accept': 'application/json' };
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
  function fecha(iso) {
    if (!iso) return '';
    var d = new Date(String(iso).length === 10 ? iso + 'T12:00:00' : iso);
    return isNaN(d) ? esc(iso) : d.toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function capa(c) { return '<span class="capa capa--' + c + '">' + ETQ[c] + '</span>'; }
  function go(h) { if (location.hash === h) render(); else location.hash = h; }
  function cargando(t) { root.innerHTML = '<div class="ca"><p class="ca-spinner">' + esc(t || 'Cargando…') + '</p></div>'; }
  function fallo(e, volver) {
    root.innerHTML = '<div class="ca">' + (volver ? '<a class="ca-back" href="' + volver + '">← Volver</a>' : '') +
      '<div class="ca-note ca-note--err"><strong>No se pudo completar.</strong><br>' + esc(e && e.message || e) + '</div></div>';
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

  /* ---------- lateral ---------- */
  function pintarLateral() {
    var n = document.getElementById('clioSideNav'); if (!n) return;
    var h = location.hash.split('/')[0];
    function a(href, txt, extra) { var cur = (href === '#' ? (h === '' || h === '#') : h === href) ? ' aria-current="page"' : ''; return '<a href="' + href + '"' + cur + '>' + txt + (extra || '') + '</a>'; }
    n.innerHTML = a('#', 'Inicio de Clío') + a('#buscar', 'Investigar') + (token() ? a('#mis', 'Mis investigaciones') : '') + (S.yo && S.yo.revisor ? a('#revision', 'Revisión') : '');
  }

  /* ---------- portada ---------- */
  function vPortada() {
    root.innerHTML = '<div class="ca">' +
      '<p class="ca-kicker">Clío · investigación pública de las leyes</p>' +
      '<h1>¿Cómo nació esa ley, quién la cambió y quién la votó?</h1>' +
      '<p class="ca-lead">Clío separa lo que consta en una fuente de lo que se sospecha. Puedes leer investigaciones ya cerradas o abrir la tuya con datos oficiales del Congreso.</p>' +
      '<div class="ca-doors">' +
        '<section class="ca-door ca-door--main"><span class="ca-badge">Beta</span><h2 style="margin:0">Investigar</h2>' +
          '<p>Elige un proyecto de ley. Clío arma su expediente con datos oficiales y tú construyes la investigación.</p>' +
          '<form class="ca-search" id="caBuscarF" role="search"><input type="search" id="caQ" placeholder="Boletín completo, ej. 7543-12" aria-label="Boletín o tema"><button class="clio-btn clio-btn--primary" type="submit">Buscar</button></form>' +
          '<div class="ca-ex"><button class="ca-chip" data-q="7543-12">7543-12 · Código de Aguas</button></div><p class="ca-help">El boletín está en la ficha de cada proyecto en camara.cl o senado.cl.</p>' +
        '</section>' +
        '<section class="ca-door"><h2 style="margin:0">Investigaciones publicadas</h2>' +
          '<p>Casos cerrados y revisados. Se leen en unos cinco minutos, pista por pista.</p>' +
          '<ul class="ca-list" id="caPub"><li><a class="ca-item" href="' + CASO_AGUA.url + '"><span class="ca-item-t">' + esc(CASO_AGUA.titulo) + '</span><span class="ca-item-m">Boletín ' + CASO_AGUA.boletin + ' · ' + esc(CASO_AGUA.autor) + '</span></a></li></ul>' +
        '</section>' +
      '</div>' +
      '<p class="ca-muted">Cada investigación pasa por revisión antes de publicarse. Así se cuida que cada afirmación tenga su fuente.</p>' +
    '</div>';
    document.getElementById('caBuscarF').addEventListener('submit', function (e) { e.preventDefault(); var q = document.getElementById('caQ').value.trim(); if (q) go('#buscar/' + encodeURIComponent(q)); });
    root.querySelectorAll('[data-q]').forEach(function (b) { b.addEventListener('click', function () { go('#buscar/' + encodeURIComponent(b.getAttribute('data-q'))); }); });
    api('/publicadas').then(function (l) {
      var ul = document.getElementById('caPub'); if (!ul || !l || !l.length) return;
      ul.insertAdjacentHTML('beforeend', l.map(function (x) {
        return '<li><a class="ca-item" href="#leer/' + esc(x.id) + '"><span class="ca-item-t">' + esc(x.titulo) + '</span><span class="ca-item-m">Boletín ' + esc(x.boletin) + ' · ' + esc(x.autorNombre || '') + ' · ' + fecha(x.publicadaAt) + '</span></a></li>';
      }).join(''));
    }).catch(function () {});
  }

  /* ---------- búsqueda ---------- */
  function vBuscar(q) {
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Investigar</h1>' +
      '<p class="ca-lead">Escribe el número de boletín completo del proyecto, como «7543-12». Es el número que el Congreso le da a cada proyecto; lo encuentras en camara.cl o senado.cl.</p>' +
      '<form class="ca-search" id="caBuscarF" role="search"><input type="search" id="caQ" value="' + esc(q || '') + '" placeholder="Boletín completo, ej. 7543-12" aria-label="Boletín o tema"><button class="clio-btn clio-btn--primary" type="submit">Buscar</button></form>' +
      '<div id="caRes">' + (q ? '<p class="ca-spinner">Consultando al Congreso…</p>' : '') + '</div></div>';
    document.getElementById('caBuscarF').addEventListener('submit', function (e) { e.preventDefault(); var v = document.getElementById('caQ').value.trim(); if (v) go('#buscar/' + encodeURIComponent(v)); });
    if (!q) { document.getElementById('caQ').focus(); return; }
    api('/buscar?q=' + encodeURIComponent(q)).then(function (d) {
      var box = document.getElementById('caRes'); if (!box) return;
      var h = (d.avisos || []).map(function (a) { return '<div class="ca-note ca-note--warn">' + esc(a) + '</div>'; }).join('');
      if (!d.resultados.length) h += '<div class="ca-note">No encontré proyectos para «' + esc(q) + '». Prueba con el número de boletín, que aparece en senado.cl o camara.cl.</div>';
      else h += '<ul class="ca-list">' + d.resultados.map(function (r) {
        return '<li><a class="ca-item" href="#exp/' + encodeURIComponent(r.boletin) + '"><span class="ca-item-t">' + esc(r.titulo) + '</span><span class="ca-item-m">Boletín ' + esc(r.boletin) +
          (r.ley ? ' · Ley ' + esc(r.ley) : '') + (r.estado ? ' · ' + esc(r.estado) : '') + (r.fecha_ingreso ? ' · ingresó ' + fecha(r.fecha_ingreso) : '') + '</span></a></li>';
      }).join('') + '</ul>';
      box.innerHTML = h;
    }).catch(function (e) { var box = document.getElementById('caRes'); if (box) box.innerHTML = '<div class="ca-note ca-note--err">' + esc(e.message) + '</div>'; });
  }

  /* ---------- mesa de trabajo ---------- */
  function vMesa(boletin, invId) {
    cargando('Armando el expediente con datos oficiales…');
    S.tab = S.tab || 'exp';
    var pInv = invId ? api('/investigaciones/' + encodeURIComponent(invId)) : Promise.resolve(null);
    pInv.then(function (inv) {
      S.inv = inv;
      var bol = inv ? inv.boletin : boletin;
      return Promise.all([cargarExpediente(bol), yo()]);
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
      .catch(function (e) { fallo(e, '#buscar'); });
  }
  function cargarExpediente(bol) {
    var sen = (S.inv && S.inv.senado) || S.senadoLocal[bol];
    return sen ? api('/expediente/' + encodeURIComponent(bol), { method: 'POST', body: { senado: sen } }) : api('/expediente/' + encodeURIComponent(bol));
  }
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
    return null;
  }

  function htmlExpediente() {
    var e = S.exp, f = e.ficha, h = '';
    h += '<div class="ca-ficha">' + capa('HECHO') + ' <span class="ca-date">consultado ' + fecha(e.meta.consultado) + '</span>' +
      '<dl><dt>Ingresó</dt><dd>' + fecha(f.fecha_ingreso) + ' · ' + esc(f.iniciativa || '') + (f.camara_origen ? ' en ' + esc(f.camara_origen) : '') + '</dd>' +
      (f.estado || f.etapa ? '<dt>Estado</dt><dd>' + esc(f.estado || f.etapa) + (f.subetapa ? ' · ' + esc(f.subetapa) : '') + '</dd>' : '') +
      (f.ley ? '<dt>Ley</dt><dd>N° ' + esc(f.ley) + (f.fecha_publicacion ? ', publicada ' + fecha(f.fecha_publicacion) : '') + '</dd>' : '') +
      (f.autores && f.autores.length ? '<dt>Autores</dt><dd>' + f.autores.map(esc).join('; ') + '</dd>' : '') +
      (f.materias && f.materias.length ? '<dt>Materias</dt><dd>' + f.materias.map(esc).join('; ') + '</dd>' : '') +
      '</dl><div class="ca-src">Fuentes: ' + e.meta.fuentes.map(function (s) { return '<a href="' + esc(s.humano) + '" target="_blank" rel="noopener">' + esc(s.nombre) + ' ↗</a>'; }).join('') +
      (f.link_mocion ? '<a href="' + esc(f.link_mocion) + '" target="_blank" rel="noopener">Texto original ↗</a>' : '') + '</div></div>';

    h += htmlSenado();
    if (e.patrones.length) {
      h += '<h2>Lo que Clío calculó</h2><p class="ca-muted">Cálculos repetibles con los hechos de abajo. No explican por qué pasó algo: te dicen dónde mirar.</p>';
      e.patrones.forEach(function (p) {
        h += '<div class="ca-row ca-row--PATRON"><div class="ca-row-main"><div class="ca-row-head">' + capa('PATRON') + '<span class="ca-row-t">' + esc(p.titulo) + (p.valor ? ': ' + esc(p.valor) : '') + '</span></div>' +
          (p.detalle ? '<p>' + esc(p.detalle) + '</p>' : '') +
          (p.etapas ? '<div class="ca-stages">' + p.etapas.map(function (s) { var max = Math.max.apply(null, p.etapas.map(function (x) { return x.dias; })) || 1; return '<div class="ca-stage"><span>' + esc(s.etapa) + '</span><span class="ca-date">' + s.dias + ' días</span><i style="width:' + Math.max(2, Math.round(100 * s.dias / max)) + '%"></i></div>'; }).join('') + '</div>' : '') +
          (p.pregunta ? '<p class="ca-q">' + esc(p.pregunta) + '</p>' : '') + '<p class="ca-date">Cálculo: ' + esc(p.formula) + '</p></div>' + pinBtn(p.id) + '</div>';
      });
    }
    if (e.opacidades.length) {
      h += '<h2>Zonas oscuras</h2><p class="ca-muted">Lo que no se puede saber con datos públicos. También es un hallazgo.</p>';
      e.opacidades.forEach(function (o) {
        h += '<div class="ca-row ca-row--OPACIDAD"><div class="ca-row-main"><div class="ca-row-head">' + capa('OPACIDAD') + '<span class="ca-row-t">' + esc(o.titulo) + '</span>' + (o.desde ? '<span class="ca-date">' + fecha(o.desde) + ' → ' + fecha(o.hasta) + '</span>' : '') + '</div><p>' + esc(o.texto) + '</p></div>' + (o.temporal ? '' : pinBtn(o.id)) + '</div>';
      });
    }
    if (e.votaciones.length) {
      h += '<h2>Votaciones (' + e.votaciones.length + ')</h2><p class="ca-muted">Agrupadas por etapa. Toca ☆ en las que quieras usar como pista.</p>';
      var gv = [];
      e.votaciones.forEach(function (v) { var k = v.camara + ' · ' + (v.etapa || 'Sin etapa'); var g = gv.filter(function (x) { return x.k === k; })[0]; if (!g) gv.push(g = { k: k, items: [] }); g.items.push(v); });
      gv.forEach(function (g) {
        var key = 'v:' + g.k, ab = S.abiertas[key], vis = ab ? g.items : g.items.slice(0, 4);
        h += '<div class="ca-etapa"><span>' + esc(g.k) + '</span><span>' + g.items.length + '</span></div>';
        vis.forEach(function (v) {
          var t = (v.si || 0) + (v.no || 0) + (v.abst || 0) || 1, nom = v.nominal && v.nominal.length ? v.nominal : S.nominal[v.idCamara];
          h += '<div class="ca-row"><div class="ca-row-main"><div class="ca-row-head">' + capa('HECHO') + '<span class="ca-date">' + fecha(v.fecha) + ' · ' + esc(v.camara) + (v.resultado ? ' · ' + esc(v.resultado) : '') + '</span></div>' +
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
    h += '<h2>Línea de tiempo (' + e.hitos.length + ' trámites)</h2><p class="ca-muted">Cada paso oficial del proyecto, ordenado por fecha. Guarda como pista los que te llamen la atención.</p>';
    var grupos = [];
    e.hitos.forEach(function (x) { var g = grupos[grupos.length - 1]; if (!g || g.etapa !== (x.etapa || 'Sin etapa')) grupos.push(g = { etapa: x.etapa || 'Sin etapa', items: [] }); g.items.push(x); });
    grupos.forEach(function (g, gi) {
      var abierta = S.abiertas[gi], vis = abierta ? g.items : g.items.slice(0, 6);
      h += '<div class="ca-etapa"><span>' + esc(g.etapa) + '</span><span>' + g.items.length + '</span></div>';
      vis.forEach(function (x) {
        h += '<div class="ca-row"><div class="ca-row-main"><div class="ca-row-head"><span class="ca-date">' + fecha(x.fecha) + (x.camara ? ' · ' + esc(x.camara) : '') + '</span></div><div>' + esc(x.titulo) + '</div></div>' + pinBtn(x.id) + '</div>';
      });
      if (g.items.length > 6) h += '<button class="ca-more" data-etapa="' + gi + '">' + (abierta ? 'Mostrar menos' : 'Ver los ' + (g.items.length - 6) + ' trámites restantes') + '</button>';
    });
    h += '<h2>Aún no conectado</h2><p class="ca-muted">Estas fuentes vienen en la próxima etapa de Clío: ' + e.pendientes.map(esc).join(' · ') + '. Mientras tanto, puedes agregarlas tú en el cuaderno como hechos con su enlace.</p>';
    return h;
  }

  function htmlSenado() {
    var e = S.exp, m = e.meta.senado, fs = e.meta.fuentes.filter(function (f) { return f.manual; })[0] || {};
    var puede = !S.inv || editable();
    if (m) return '<div class="ca-note ca-note--ok"><strong>Incluye datos del Senado:</strong> ' + m.tramites + ' trámites y ' + m.votaciones + ' votaciones, copiados por una persona desde senado.cl el ' + fecha(m.pegadoAt) + '.' +
      (puede ? ' <button class="ca-more" data-act="senado-abrir">Volver a copiarlos</button>' : '') + '</div>' + (S.senadoForm ? htmlSenadoForm(fs) : '');
    return '<div class="ca-row ca-row--OPACIDAD" style="display:block"><div class="ca-row-head">' + capa('OPACIDAD') + '<span class="ca-row-t">Falta el Senado: necesita una persona</span></div>' +
      '<p>El Senado pide demostrar que eres humano antes de mostrar sus datos, así que Clío no puede traerlos sola. Con tu ayuda se suman la tramitación completa y las votaciones del Senado, con el voto de cada senador.</p>' +
      (puede ? (S.senadoForm ? htmlSenadoForm(fs) : '<div class="ca-actions"><button class="clio-btn clio-btn--primary" data-act="senado-abrir">Traer los datos del Senado</button></div>') : '') + '</div>';
  }
  function htmlSenadoForm(fs) {
    return '<ol style="margin:10px 0 0;padding-left:20px;font-size:15px">' +
      '<li>Abre <a href="' + esc(fs.url) + '" target="_blank" rel="noopener">los datos del Senado ↗</a>. Si te pide verificar que eres humano, hazlo.</li>' +
      '<li>Cuando veas el texto, mantén el dedo apretado sobre él, elige «Seleccionar todo» y luego «Copiar».</li>' +
      '<li>Vuelve aquí y pégalo abajo.</li></ol>' +
      '<p class="ca-help">Si ese enlace no muestra nada útil, abre <a href="' + esc(fs.humano) + '" target="_blank" rel="noopener">la ficha del proyecto en senado.cl ↗</a>, entra a «Tramitación» y copia esa página completa.</p>' +
      '<textarea id="caSenTxt" placeholder="Pega aquí lo que copiaste del Senado" style="margin-top:10px;min-height:120px"></textarea>' +
      '<div class="ca-actions"><button class="clio-btn clio-btn--primary" data-act="senado-leer">Leer lo que pegué</button><button class="clio-btn clio-btn--ghost" data-act="senado-cerrar">Cancelar</button></div><p class="ca-save" id="caSenMsg" aria-live="polite"></p>';
  }

  function htmlCuaderno() {
    var i = S.inv;
    if (!i) {
      if (!token()) return '<div class="ca-nb-block"><h3>Tu cuaderno de investigación</h3><p>Para guardar pistas, notas e hipótesis en tu cuenta necesitas iniciar sesión.</p><div class="ca-actions"><button class="clio-btn clio-btn--primary" data-act="login">Iniciar sesión</button></div></div>';
      return '<div class="ca-nb-block"><h3>Empieza tu investigación</h3><p>Se guardará en tu cuenta. Puedes volver a ella desde cualquier teléfono o computador.</p><div class="ca-actions"><button class="clio-btn clio-btn--primary" data-act="crear">Abrir investigación sobre este proyecto</button></div></div>';
    }
    var ed = editable(), dis = ed ? '' : ' disabled', h = '';
    if (i.estado === 'en_revision') h += '<div class="ca-note ca-note--warn"><strong>En revisión.</strong> Enviada el ' + fecha(i.enviadaAt) + '. Mientras se revisa no se puede editar.<div class="ca-actions"><button class="clio-btn" data-act="retirar">Retirar de revisión para editar</button></div></div>';
    if (i.estado === 'devuelta') h += '<div class="ca-note ca-note--err"><strong>Devuelta por revisión.</strong> ' + esc(i.revision && i.revision.comentario) + '</div>';
    if (i.estado === 'publicada') h += '<div class="ca-note ca-note--ok"><strong>Publicada.</strong> <a href="#leer/' + esc(i.id) + '">Ver cómo la leen los demás</a></div>';
    h += '<div class="ca-nb-block"><label class="ca-lab" for="caTit">Titular</label><input type="text" id="caTit" data-f="titulo" maxlength="160" value="' + esc(i.titulo) + '" placeholder="Ej.: El agua en Chile: once años para cambiar una ley"' + dis + '>' +
      '<label class="ca-lab" for="caPreg">Tu pregunta de investigación</label><textarea id="caPreg" data-f="pregunta" maxlength="400" placeholder="Parte por un contraste o algo que no calza. Ej.: ¿Por qué el proyecto estuvo detenido cinco años?"' + dis + '>' + esc(i.pregunta) + '</textarea></div>';
    h += '<h2>Pistas guardadas (' + i.pistas.length + ')</h2>';
    if (!i.pistas.length) h += '<p class="ca-muted">Ve a la pestaña «Expediente» y toca ☆ en los trámites, votaciones o cálculos que te parezcan importantes.</p>';
    i.pistas.forEach(function (p, k) {
      h += '<div class="ca-row ca-row--' + p.capa + '"><div class="ca-row-main"><div class="ca-row-head">' + capa(p.capa) + (p.fecha ? '<span class="ca-date">' + fecha(p.fecha) + '</span>' : '') + '</div><div class="ca-row-t">' + esc(p.titulo) + '</div>' + (p.detalle ? '<p>' + esc(p.detalle) + '</p>' : '') +
        '<textarea data-pc="' + k + '" placeholder="¿Por qué importa esta pista? (opcional)" style="margin-top:8px;min-height:56px"' + dis + '>' + esc(p.comentario) + '</textarea></div>' + (ed ? '<button class="ca-pin" aria-pressed="true" data-pin="' + esc(p.ref) + '" aria-label="Quitar pista">★</button>' : '') + '</div>';
    });
    h += '<h2>Tus notas (' + i.notas.length + ')</h2><p class="ca-muted">Lo que encontraste fuera del expediente. Un hecho necesita enlace; una hipótesis necesita una forma de comprobarla.</p>';
    i.notas.forEach(function (n, k) {
      h += '<div class="ca-nota ca-nota--' + n.capa + '"><div class="ca-row-head">' + capa(n.capa) + '</div>' +
        '<textarea data-nf="texto" data-n="' + k + '" placeholder="' + (n.capa === 'HECHO' ? 'Qué dice la fuente, con tus palabras' : n.capa === 'HIPOTESIS' ? 'Una explicación posible, no probada' : 'Una pregunta que queda abierta') + '"' + dis + '>' + esc(n.texto) + '</textarea>' +
        (n.capa === 'HECHO' ? '<input type="url" data-nf="url" data-n="' + k + '" value="' + esc(n.url || '') + '" placeholder="Enlace a la fuente (https://…)" style="margin-top:6px"' + dis + '><input type="text" data-nf="fuente" data-n="' + k + '" value="' + esc(n.fuente || '') + '" placeholder="Medio o institución" style="margin-top:6px"' + dis + '>' : '') +
        (n.capa === 'HIPOTESIS' ? '<textarea data-nf="contraste" data-n="' + k + '" placeholder="¿Cómo se podría comprobar o descartar?" style="margin-top:6px;min-height:56px"' + dis + '>' + esc(n.contraste || '') + '</textarea>' : '') +
        (ed ? '<div class="ca-nota-act"><button class="clio-btn clio-btn--ghost" data-del="' + k + '">Borrar</button></div>' : '') + '</div>';
    });
    if (ed) h += '<div class="ca-add"><button class="clio-btn" data-add="HECHO">+ Hecho</button><button class="clio-btn" data-add="HIPOTESIS">+ Hipótesis</button><button class="clio-btn" data-add="PREGUNTA">+ Pregunta</button></div>';
    h += '<h2>Conclusión</h2><div class="ca-nb-block"><textarea id="caConc" data-f="conclusion" maxlength="4000" placeholder="Qué encontraste, qué no se puede saber y qué queda abierto para seguir investigando."' + dis + '>' + esc(i.conclusion) + '</textarea></div>';
    h += '<h2>Antes de enviar a revisión</h2><ul class="ca-check" id="caCheck">' + htmlChecklist() + '</ul>';
    if (ed) h += '<div class="ca-actions"><button class="clio-btn clio-btn--primary" data-act="enviar" id="caEnviar"' + (i.checklist && i.checklist.listo ? '' : ' disabled') + '>Enviar a revisión</button>' + (i.estado === 'borrador' ? '<button class="clio-btn clio-btn--ghost" data-act="borrar">Borrar investigación</button>' : '') + '</div>';
    h += '<p class="ca-save" id="caSave" aria-live="polite"></p>';
    return h;
  }
  function htmlChecklist() {
    var c = S.inv && S.inv.checklist; if (!c) return '';
    return c.reglas.map(function (r) { return '<li><span class="' + (r.ok ? 'ok' : 'no') + '">' + (r.ok ? '✓' : '○') + '</span><span>' + esc(r.texto) + (r.detalle && !r.ok ? ' <span class="ca-muted">(' + esc(r.detalle) + ')</span>' : '') + '</span></li>'; }).join('');
  }

  function pintarMesa() {
    var e = S.exp, i = S.inv;
    var n = i ? i.pistas.length + i.notas.length : 0;
    root.innerHTML = '<div class="ca"><a class="ca-back" href="' + (i ? '#mis' : '#buscar') + '">← ' + (i ? 'Mis investigaciones' : 'Buscar otro proyecto') + '</a>' +
      '<p class="ca-kicker">Boletín ' + esc(e.meta.boletin) + (i ? ' · <span class="ca-estado ca-estado--' + i.estado + '">' + ESTADOS[i.estado] + '</span>' : '') + '</p>' +
      '<h1>' + esc(e.ficha.titulo) + '</h1>' +
      '<div class="ca-tabs" role="tablist"><button role="tab" data-tab="exp" aria-selected="' + (S.tab === 'exp') + '">Expediente</button><button role="tab" data-tab="nb" aria-selected="' + (S.tab === 'nb') + '">Cuaderno' + (n ? '<small>' + n + '</small>' : '') + '</button></div>' +
      '<div id="caPanel">' + (S.tab === 'exp' ? htmlExpediente() : htmlCuaderno()) + '</div></div>';
    pintarLateral();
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
          i.checklist = d.checklist; i.estado = d.estado;
          var c = document.getElementById('caCheck'); if (c) c.innerHTML = htmlChecklist();
          var b = document.getElementById('caEnviar'); if (b) b.disabled = !d.checklist.listo;
          var s2 = document.getElementById('caSave'); if (s2) s2.textContent = 'Guardado en tu cuenta';
        }).catch(function (e) { var s3 = document.getElementById('caSave'); if (s3) s3.textContent = 'No se pudo guardar: ' + e.message; });
    }, inmediato ? 0 : 900);
  }
  function togglePin(ref) {
    if (!S.inv) { S.tab = 'nb'; pintarMesa(); return; }
    if (!editable()) return;
    var k = S.inv.pistas.map(function (p) { return p.ref; }).indexOf(ref);
    if (k >= 0) S.inv.pistas.splice(k, 1);
    else { var it = itemPorRef(ref); if (!it) return; it.ref = ref; it.comentario = ''; S.inv.pistas.push(it); }
    var y = window.scrollY; pintarMesa(); window.scrollTo(0, y); guardar(true);
  }
  root.addEventListener('click', function (ev) {
    var t = ev.target.closest('button'); if (!t || !root.contains(t)) return;
    if (t.hasAttribute('data-tab')) { S.tab = t.getAttribute('data-tab'); pintarMesa(); return; }
    if (t.hasAttribute('data-pin')) { togglePin(t.getAttribute('data-pin')); return; }
    if (t.hasAttribute('data-ab')) { var kk = t.getAttribute('data-ab'); S.abiertas[kk] = !S.abiertas[kk]; var y0 = window.scrollY; pintarMesa(); window.scrollTo(0, y0); return; }
    if (t.hasAttribute('data-nom')) {
      var idv = t.getAttribute('data-nom'); t.disabled = true; t.textContent = 'Consultando a la Cámara…';
      api('/votacion/' + encodeURIComponent(idv)).then(function (d) { S.nominal[idv] = d.votos || []; var y1 = window.scrollY; pintarMesa(); window.scrollTo(0, y1); })
        .catch(function (e) { t.disabled = false; t.textContent = 'No se pudo: ' + e.message; });
      return;
    }
    if (t.hasAttribute('data-etapa')) { var g = t.getAttribute('data-etapa'); S.abiertas[g] = !S.abiertas[g]; var y = window.scrollY; pintarMesa(); window.scrollTo(0, y); return; }
    if (t.hasAttribute('data-add')) { S.inv.notas.push({ id: 'n' + Date.now().toString(36), capa: t.getAttribute('data-add'), texto: '', url: '', fuente: '', contraste: '' }); pintarMesa(); var ta = root.querySelectorAll('[data-nf=texto]'); if (ta.length) ta[ta.length - 1].focus(); return; }
    if (t.hasAttribute('data-del')) { if (confirm('¿Borrar esta nota?')) { S.inv.notas.splice(+t.getAttribute('data-del'), 1); pintarMesa(); guardar(true); } return; }
    if (t.hasAttribute('data-decision')) { decidir(t.getAttribute('data-decision')); return; }
    var act = t.getAttribute('data-act');
    if (act === 'senado-abrir') { S.senadoForm = true; var y2 = window.scrollY; pintarMesa(); window.scrollTo(0, y2); return; }
    if (act === 'senado-cerrar') { S.senadoForm = false; pintarMesa(); return; }
    if (act === 'senado-leer') {
      var txt = (document.getElementById('caSenTxt') || {}).value || '', msg = document.getElementById('caSenMsg');
      t.disabled = true; if (msg) msg.textContent = 'Leyendo…';
      var bol = S.exp.meta.boletin;
      api('/senado/leer', { method: 'POST', body: { texto: txt, boletin: bol } }).then(function (sen) {
        S.senadoForm = false;
        if (S.inv && editable()) {
          S.inv.senado = sen;
          return api('/investigaciones/' + S.inv.id, { method: 'PUT', body: { senado: sen } }).then(function () { return cargarExpediente(bol); });
        }
        S.senadoLocal[bol] = sen; return cargarExpediente(bol);
      }).then(function (exp) { if (exp) { S.exp = exp; pintarMesa(); } })
        .catch(function (e) { t.disabled = false; if (msg) msg.textContent = e.message; });
      return;
    }
    if (act === 'login') pedirSesion();
    else if (act === 'crear') {
      t.disabled = true;
      api('/investigaciones', { method: 'POST', body: { boletin: S.exp.meta.boletin, tituloProyecto: S.exp.ficha.titulo } })
        .then(function (inv) { var sl = S.senadoLocal[S.exp.meta.boletin]; return sl ? api('/investigaciones/' + inv.id, { method: 'PUT', body: { senado: sl } }).then(function () { return inv; }) : inv; })
        .then(function (inv) { S.tab = 'exp'; location.replace('#inv/' + inv.id); })
        .catch(function (e) { t.disabled = false; alert(e.message); });
    } else if (act === 'enviar') {
      if (!confirm('Al enviarla, Clío fija una copia del expediente oficial de hoy y la investigación pasa a revisión. Mientras se revisa no podrás editarla. ¿Enviar?')) return;
      t.disabled = true;
      api('/investigaciones/' + S.inv.id + '/enviar', { method: 'POST' }).then(function (d) { S.inv = d; pintarMesa(); window.scrollTo(0, 0); })
        .catch(function (e) { t.disabled = false; if (e.data && e.data.checklist) { S.inv.checklist = e.data.checklist; pintarMesa(); } alert(e.message); });
    } else if (act === 'retirar') {
      api('/investigaciones/' + S.inv.id + '/retirar', { method: 'POST' }).then(function (d) { S.inv = d; pintarMesa(); }).catch(function (e) { alert(e.message); });
    } else if (act === 'borrar') {
      if (!confirm('¿Borrar esta investigación? No se puede deshacer.')) return;
      api('/investigaciones/' + S.inv.id, { method: 'DELETE' }).then(function () { S.inv = null; go('#mis'); }).catch(function (e) { alert(e.message); });
    }
  });
  root.addEventListener('input', function (ev) {
    var t = ev.target; if (!S.inv || !editable()) return;
    if (t.hasAttribute('data-f')) S.inv[t.getAttribute('data-f')] = t.value;
    else if (t.hasAttribute('data-pc')) S.inv.pistas[+t.getAttribute('data-pc')].comentario = t.value;
    else if (t.hasAttribute('data-nf')) S.inv.notas[+t.getAttribute('data-n')][t.getAttribute('data-nf')] = t.value;
    else return;
    guardar(false);
  });

  /* ---------- mis investigaciones ---------- */
  function vMis() {
    if (!token()) { root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Mis investigaciones</h1><div class="ca-note">Inicia sesión para ver tus investigaciones.<div class="ca-actions"><button class="clio-btn clio-btn--primary" data-act="login">Iniciar sesión</button></div></div></div>'; return; }
    cargando();
    api('/investigaciones').then(function (l) {
      root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Mis investigaciones</h1>' +
        (l.length ? '<ul class="ca-list">' + l.map(function (i) {
          return '<li><a class="ca-item" href="#inv/' + esc(i.id) + '"><span class="ca-item-t">' + esc(i.titulo || i.tituloProyecto || 'Sin titular') + '<span class="ca-estado ca-estado--' + i.estado + '">' + ESTADOS[i.estado] + '</span></span><span class="ca-item-m">Boletín ' + esc(i.boletin) + ' · ' + i.pistas.length + ' pistas · ' + i.notas.length + ' notas · editada ' + fecha(i.updatedAt) + '</span></a></li>';
        }).join('') + '</ul>' : '<p class="ca-muted">Todavía no tienes investigaciones.</p>') +
        '<div class="ca-actions"><a class="clio-btn clio-btn--primary" href="#buscar">Investigar un proyecto</a></div></div>';
    }).catch(function (e) { fallo(e, '#'); });
  }

  /* ---------- lectura (publicada o en revisión) ---------- */
  function htmlLectura(i, modo) {
    var s = i.snapshot || {}, f = s.ficha || {}, h = '';
    h += '<p class="ca-kicker">Boletín ' + esc(i.boletin) + (f.ley ? ' · Ley ' + esc(f.ley) : '') + '</p><h1>' + esc(i.titulo) + '</h1>' +
      '<p class="ca-muted">Por ' + esc(i.autorNombre || '—') + (i.publicadaAt ? ' · publicada ' + fecha(i.publicadaAt) : i.enviadaAt ? ' · enviada ' + fecha(i.enviadaAt) : '') + '</p>' +
      '<div class="ca-read-q">' + esc(i.pregunta) + '</div>';
    if (f.titulo) h += '<div class="ca-ficha"><span class="ca-kicker">El proyecto</span><div>' + esc(f.titulo) + '</div><div class="ca-src">' + (s.meta && s.meta.fuentes || []).map(function (x) { return '<a href="' + esc(x.humano) + '" target="_blank" rel="noopener">' + esc(x.nombre) + ' ↗</a>'; }).join('') + '</div></div>';
    h += '<h2>Las pistas</h2>';
    i.pistas.slice().sort(function (a, b) { return String(a.fecha || '9').localeCompare(String(b.fecha || '9')); }).forEach(function (p) {
      h += '<div class="ca-row ca-row--' + p.capa + '"><div class="ca-row-main"><div class="ca-row-head">' + capa(p.capa) + (p.fecha ? '<span class="ca-date">' + fecha(p.fecha) + '</span>' : '') + '</div><div class="ca-row-t">' + esc(p.titulo) + '</div>' + (p.detalle ? '<p>' + esc(p.detalle) + '</p>' : '') + (p.comentario ? '<p class="ca-q">' + esc(p.comentario) + '</p>' : '') + (p.url ? '<p><a href="' + esc(p.url) + '" target="_blank" rel="noopener">Fuente ↗</a></p>' : '') + '</div></div>';
    });
    ['HECHO', 'HIPOTESIS', 'PREGUNTA'].forEach(function (c) {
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
    api('/publicadas/' + encodeURIComponent(id)).then(function (i) { root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a>' + htmlLectura(i, 'leer') + '</div>'; })
      .catch(function (e) { fallo(e, '#'); });
  }
  function vRevision() {
    cargando();
    yo().then(function (u) {
      if (!u || !u.revisor) { root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Revisión</h1><div class="ca-note">Esta sección es solo para revisores de Clío.</div></div>'; return; }
      return api('/revision').then(function (l) {
        root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Revisión</h1><p class="ca-lead">Investigaciones esperando tu decisión, de la más antigua a la más nueva.</p>' +
          (l.length ? '<ul class="ca-list">' + l.map(function (i) { return '<li><a class="ca-item" href="#rev/' + esc(i.id) + '"><span class="ca-item-t">' + esc(i.titulo) + '</span><span class="ca-item-m">' + esc(i.autorNombre || '') + ' · boletín ' + esc(i.boletin) + ' · enviada ' + fecha(i.enviadaAt) + '</span></a></li>'; }).join('') + '</ul>' : '<p class="ca-muted">No hay investigaciones pendientes.</p>') + '</div>';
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
      .then(function () { go('#revision'); }).catch(function (e) { alert(e.message); });
  }

  /* ---------- enrutador ---------- */
  function render() {
    var h = decodeURIComponent(location.hash.replace(/^#/, ''));
    var parts = h.split('/'), r = parts[0], arg = parts.slice(1).join('/');
    if (r !== 'exp' && r !== 'inv') { S.inv = null; S.exp = null; S.tab = 'exp'; S.abiertas = {}; S.senadoForm = false; }
    if (r === 'buscar') vBuscar(arg);
    else if (r === 'exp') vMesa(arg, null);
    else if (r === 'inv') vMesa(null, arg);
    else if (r === 'mis') vMis();
    else if (r === 'revision') vRevision();
    else if (r === 'rev') vRev(arg);
    else if (r === 'leer') vLeer(arg);
    else vPortada();
    pintarLateral();
    if (!S.yo) yo();
  }
  window.addEventListener('hashchange', function () { window.scrollTo(0, 0); render(); });
  window.addEventListener('storage', function () { S.yo = null; render(); });
  if (root) render();
})();

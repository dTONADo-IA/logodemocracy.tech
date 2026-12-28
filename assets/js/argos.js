/* Argos (piloto): asistencia y votos en Sala, tal como los registra la Cámara. Sin notas, porcentajes ni comparaciones. */
(function () {
  'use strict';
  var raiz = document.getElementById('argos'), todas = null, consulta = '';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var plano = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  var fecha = function (f) { return f ? new Date(f.slice(0, 10) + 'T12:00:00').toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' }) : ''; };
  var n = function (x, uno, varios) { return x + ' ' + (x === 1 ? uno : varios); };
  function api(u) {
    var t = null; try { t = localStorage.getItem('platform_token'); } catch (e) {}
    return fetch('/api/argos' + u, { headers: t ? { Authorization: 'Bearer ' + t } : {} }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || 'No se pudo consultar.'); return d; }); });
  }
  function lista() {
    var q = plano(consulta).trim(), num = (q.match(/^(?:distrito\s*)?(\d+)$/) || [])[1],
      l = q ? todas.filter(function (p) { return num ? p.distrito === +num : plano([p.nombre, p.partido, 'distrito ' + p.distrito].join(' ')).indexOf(q) >= 0; }) : [];
    document.getElementById('arL').innerHTML = !q ? '' : l.length ? l.slice(0, 40).map(function (p) { return '<li><a href="#' + p.id + '">' + esc(p.nombre) + '</a><span>' + esc([p.partido, p.distrito ? 'Distrito ' + p.distrito : ''].filter(Boolean).join(', ')) + '</span></li>'; }).join('') : '';
    document.getElementById('arN').textContent = !q ? '' : l.length ? n(l.length, 'persona encontrada', 'personas encontradas') + (l.length > 40 ? '. Se muestran 40: escribe algo más preciso.' : '') : 'Nadie coincide. Prueba con un apellido o con el número del distrito.';
  }
  function inicio() {
    raiz.innerHTML = '<h1>Argos</h1><p>Mira la asistencia y los votos de cada integrante de la Cámara, según su propio registro.</p><label for="arQ"><b>Nombre, partido o número de distrito</b></label><input id="arQ" type="search" autocomplete="off" value="' + esc(consulta) + '"><p id="arN" class="ar-nota" role="status"></p><ul id="arL" class="ar-lista"></ul>' + limites();
    document.getElementById('arQ').addEventListener('input', function () { consulta = this.value; lista(); });
    lista();
  }
  function limites() {
    return '<section class="ar-falta"><h2>Lo que Argos no dice</h2><ul><li>No evalúa si alguien trabaja bien o mal.</li><li>No incluye el trabajo en comisiones, en el distrito ni los proyectos presentados.</li><li>Falta el Senado: su registro no se puede consultar de la misma forma.</li><li>Si hay un error, manda el registro de la Cámara.</li></ul></section>';
  }
  function verFicha(f) {
    var p = f.persona, a = f.asistencia, v = f.votos, h = '<p><a href="#">← Buscar a otra persona</a></p><h1>' + esc(p.nombre) + '</h1><p>' + esc([p.partido, p.distrito ? 'Distrito ' + p.distrito : ''].filter(Boolean).join(', ')) + '</p>';
    h += '<h2>Asistencia a la Sala</h2>';
    if (!a) h += '<p class="ar-aviso">La Cámara no respondió con la asistencia. Intenta de nuevo en un rato.</p>';
    else if (!a.sesiones) h += '<p>No figura en ninguna sesión desde el ' + fecha(f.desde) + '.</p>';
    else {
      h += '<p>Figura en ' + n(a.sesiones, 'sesión', 'sesiones') + ' entre el ' + fecha(a.primera) + ' y el ' + fecha(a.ultima) + '.</p><dl class="ar-datos"><div><dt>Asistió</dt><dd>' + a.asistio + '</dd></div><div><dt>Faltó, con justificación registrada</dt><dd>' + a.justificadas + '</dd></div><div><dt>Faltó, sin justificación registrada</dt><dd>' + a.sin_justificacion + '</dd></div></dl>' +
        '<p class="ar-nota">Argos no muestra los motivos, porque pueden incluir datos de salud. Que no haya una justificación registrada no prueba que no exista.</p>';
      if (a.ausencias.length) h += '<details><summary>Ver las fechas sin justificación registrada</summary><ul>' + a.ausencias.map(function (s) { return '<li>' + fecha(s.fecha) + ', sesión ' + esc(s.numero) + '</li>'; }).join('') + '</ul></details>';
      if (a.sin_publicar) h += '<p class="ar-nota">La Cámara todavía no publica la asistencia de ' + n(a.sin_publicar, 'sesión', 'sesiones') + '.</p>';
      if (a.sin_leer) h += '<p class="ar-aviso">Faltan ' + n(a.sin_leer, 'sesión', 'sesiones') + ' por leer: estos números están incompletos. Vuelve a cargar la página en un momento.</p>';
    }
    h += '<h2>Últimas votaciones de la Sala</h2>';
    if (!v || !v.lista.length) h += '<p class="ar-aviso">La Cámara no respondió con las votaciones. Intenta de nuevo en un rato.</p>';
    else {
      h += '<p>Son las ' + v.lista.length + ' más recientes, no una selección. «No votó» no dice por qué.</p><ul class="ar-votos">' + v.lista.map(function (x) {
        return '<li><div><b>' + (x.boletin ? '<a href="/pages/clio.html#exp/' + esc(x.boletin) + '">' + esc(x.tema) + '</a>' : esc(x.tema || x.tipo)) + '</b><span>' + fecha(x.fecha) + '. ' + esc(x.resultado) + ': ' + x.si + ' a favor, ' + x.no + ' en contra, ' + n(x.abst || 0, 'abstención', 'abstenciones') + '.</span></div><strong>' + esc(x.voto || 'No figura') + '</strong></li>';
      }).join('') + '</ul>' + (v.sin_leer ? '<p class="ar-aviso">No se pudieron leer ' + n(v.sin_leer, 'votación', 'votaciones') + '.</p>' : '');
    }
    var c = (a || v).consultado;
    raiz.innerHTML = h + '<p class="ar-nota">Fuente: <a href="' + esc(f.fuente) + '" target="_blank" rel="noopener">datos abiertos de la Cámara</a>, consultada el ' + fecha(new Date(new Date(c) - 3 * 3600e3).toISOString()) + '.</p>' + limites();
  }
  function pintar() {
    var id = location.hash.slice(1), aqui = location.hash;
    window.scrollTo(0, 0);
    raiz.innerHTML = '<p role="status">' + (id ? 'Leyendo el registro de la Cámara. La primera vez puede tardar hasta un minuto…' : 'Cargando la lista de la Cámara…') + '</p>';
    (/^\d+$/.test(id) ? api('/ficha/' + id).then(function (f) { if (location.hash === aqui) verFicha(f); })
      : (todas ? Promise.resolve() : api('/personas').then(function (d) { todas = d.personas; })).then(function () { if (location.hash === aqui) inicio(); }))
      .catch(function (e) { if (location.hash === aqui) raiz.innerHTML = '<h1>Argos</h1><p class="ar-aviso">' + esc(e.message) + '</p><p><button class="ar-b" type="button" id="arR">Intentar de nuevo</button></p>'; var b = document.getElementById('arR'); if (b) b.addEventListener('click', pintar); });
  }
  window.addEventListener('hashchange', pintar); pintar();
})();

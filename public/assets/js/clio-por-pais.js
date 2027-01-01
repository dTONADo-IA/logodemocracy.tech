/* Clío · Cada país en su página (1 de enero de 2027)
   #paises: la lista. #pais/DO: lo que se ha investigado de ese país, lo que Clío puede buscar ahí y cómo pedir información.
   Tres pantallas hacia el lado. También cuida los países que se investigan solo desde fuera (campo «desdeFuera» de su paquete). */
(function () {
  'use strict';
  var PEDIR_CL = { ley: 'Ley de Transparencia', plazo: 'los organismos tienen 20 días hábiles para responder, y pueden pedir 10 más', sitio: 'https://www.portaltransparencia.cl', nombre: 'Portal de Transparencia' };
  window.ClioPorPais = function (c) {
    var esc = c.esc, root = c.root, P = window.ClioPaquetes, visto = {}, va = 0, donde = '';
    function paquete(p) { return P.de(p); }
    // Una sola consulta por visita. Si falla, el servidor igual lo revisa antes de buscar.
    function puede(p) { var x = paquete(p); if (!x || !x.desdeFuera) return Promise.resolve({ puede: true }); return visto[p] || (visto[p] = c.api('/desde/' + p).catch(function () { visto[p] = null; return { puede: true }; })); }
    function cuidado(p) { var x = paquete(p); return x && x.cuidado ? '<div class="pp-cuida"><p><strong>Antes de empezar, cuida a los tuyos</strong></p><ul>' + x.cuidado.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul><p class="ca-muted">Clío mira desde qué país te conectas solo para esto, y no lo guarda.</p></div>' : ''; }
    function parar(aviso) { root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Desde aquí no se puede investigar este país</h1><p class="ca-lead">' + esc(aviso) + '</p><div class="ca-actions"><a class="clio-btn clio-btn--primary" href="#paises">Ver los países</a></div></div>'; }
    // Antes de abrir una investigación de un país cuidado, se pregunta. Sin respuesta, sigue.
    function paso(p, seguir) { var x = paquete(p), aqui = location.hash; if (!x || !x.desdeFuera) return seguir(); c.cargando(); puede(p).then(function (r) { if (location.hash !== aqui) return; r.puede ? seguir() : parar(r.aviso); }); }

    function lista() {
      c.cargando(); var aqui = location.hash;
      c.api('/paises').catch(function () { return {}; }).then(function (n) {
        if (location.hash !== aqui) return; n = n || {}; n.CL = (n.CL || 0) + 1;   // el caso del agua
        var nombres = {}; c.lista().forEach(function (x) { nombres[x.id] = x.nombre; });
        function fila(p) { return '<li><a href="#pais/' + p + '"><b data-no-i18n>' + esc(nombres[p]) + '</b><span><span data-no-i18n>' + ((window.ClioCuantas || { paises: {} }).paises[p] || 0) + '</span> <span>fuentes</span>' + (n[p] ? ' · <span data-no-i18n>' + n[p] + '</span> ' + (n[p] === 1 ? '<span>publicada</span>' : '<span>publicadas</span>') : '') + '</span></a></li>'; }
        function orden(a, b) { return nombres[a].localeCompare(nombres[b]); }
        var puestos = [], h = LDPaises.LUGARES.map(function (z) { return '<section class="pp-cont"><h2>' + z[1] + '</h2>' + z[2].map(function (r) { puestos = puestos.concat(r[2]); return '<h3>' + r[1] + '</h3><ul class="pp-lista">' + r[2].slice().sort(orden).map(fila).join('') + '</ul>'; }).join('') + '</section>'; }).join(''), otros = Object.keys(n).filter(function (p) { return puestos.indexOf(p) < 0 && nombres[p]; });
        root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Países</h1><p class="ca-lead">Mira qué se ha investigado en cada país y cómo pedir información ahí.</p>' + h + (otros.length ? '<section class="pp-cont"><h2>Otros países</h2><ul class="pp-lista">' + otros.sort(orden).map(fila).join('') + '</ul></section>' : '') + '<p class="ca-actions"><a class="clio-btn" href="/pages/clio-fuentes.html">Dónde busca Clío</a><a class="clio-btn" href="/pages/clio-transparencia.html">¿Cuánto te deja saber tu país?</a></p></div>';
      });
    }
    function item(x) { return '<li><a class="ca-item" href="/pages/clio-caso.html?id=' + esc(x.id) + '"><span class="ca-item-t">' + esc(x.titulo) + '</span><span class="ca-item-m"><span data-no-i18n>' + esc(x.autorNombre || '') + '</span> · ' + c.fecha(x.publicadaAt) + '</span></a></li>'; }
    function ver(arg) {
      var m = String(arg).match(/^([A-Z]{2})(?:\/([123]))?$/), p = m && m[1], k = m && +m[2] || 1, x = p && paquete(p), chile = p === 'CL'; if (!p || !window.LDPaises.valido(p)) return c.go('#paises');
      var aqui = location.hash, nombre = '<h1 data-no-i18n>' + esc(c.nombre(p)) + '</h1>', ped = chile ? PEDIR_CL : x && x.pedir, hay = ped ? 3 : 2, cab = '<a class="ca-back" href="#paises">← Países</a>' + nombre, cuerpo; if (k > hay) k = hay;
      function pinta(h) {
        if (location.hash !== aqui) return; var dir = donde === p ? k - va : 0; donde = p; va = k;
        root.innerHTML = '<div class="ca pp">' + cab + h + '<nav class="pp-nav" aria-label="Pantallas de este país">' + (k > 1 ? '<a class="clio-btn" href="#pais/' + p + '/' + (k - 1) + '">← Anterior</a>' : '') + (k < hay ? '<a class="clio-btn" href="#pais/' + p + '/' + (k + 1) + '">' + (k === 1 ? 'Qué puedes saber ahí →' : 'Cómo pedir un dato →') + '</a>' : '') + '</nav></div>';
        if (dir && window.ClioPasos && ClioPasos.entra) ClioPasos.entra(root, dir);
        var b = root.querySelector('[data-pp]'); if (b) b.addEventListener('click', function () { c.elegir(p); c.go('#'); var q = document.getElementById('caQ'); if (q) q.focus(); });
      }
      if (k === 1) {
        c.cargando(); return void Promise.all([c.api('/publicadas?pais=' + p), puede(p)]).then(function (r) {
          var l = (r[0] || []).map(item); if (chile) l.push('<li><a class="ca-item" href="' + c.caso.url + '"><span class="ca-item-t">' + esc(c.caso.titulo) + '</span><span class="ca-item-m">' + esc(c.caso.autor) + '</span></a></li>');
          pinta('<h2>Investigaciones publicadas</h2>' + (l.length ? '<ul class="ca-list">' + l.join('') + '</ul>' : '<p>Todavía no hay ninguna. La primera puede ser tuya.</p>') + (r[1].puede ? cuidado(p) + '<p><button class="clio-btn clio-btn--primary" type="button" data-pp>Investigar este país</button></p>' : '<p class="pp-cuida">' + esc(r[1].aviso) + '</p>'));
        }).catch(function (e) { if (location.hash === aqui) c.fallo(e, '#paises'); });
      }
      if (k === 2) cuerpo = '<h2>Qué puedes saber ahí</h2><p>' + (chile ? 'Clío busca sola en la prensa, los sitios oficiales, los proyectos de ley, las votaciones, las reuniones de lobby y las sanciones ambientales de Chile.' : x && x.todavia ? x.todavia : p === 'BR' ? 'En prueba. Clío ya busca sola en la prensa, en los sitios oficiales y en el registro nacional de contratos de Brasil. Las fuentes vienen en portugués y así te las muestra. Todavía no consulta reuniones con autoridades ni sanciones.' : x ? 'En prueba. Clío ya busca sola en la prensa y en los sitios oficiales de este país. Todavía no consulta sus reuniones con autoridades, sus sanciones ni la historia de sus leyes.' : 'Clío todavía no busca sola en este país. Te lleva a sitios internacionales y tú guardas lo que encuentres. No verás datos de Chile.') + '</p>' +
        (chile || x ? '<p class="cp-cuantas"><a href="/pages/clio-fuentes.html#f-' + p.toLowerCase() + '"><b data-no-i18n>' + ((window.ClioCuantas || { paises: {} }).paises[p] || 0) + '</b> <span>fuentes en este país</span></a></p>' : '') +
        (chile || x ? '<p>Este país está en la comparación: ocho preguntas sobre lo que cualquier persona puede revisar.</p><p><a class="clio-btn clio-btn--primary" href="/pages/clio-transparencia.html#p-' + p.toLowerCase() + '">Ver la comparación</a></p>' : '<p class="ca-muted">Todavía no está en la comparación entre países. Lo sumaremos cuando cada respuesta tenga su fuente.</p>');
      else cuerpo = '<h2>Cómo pedir un dato</h2><p>Cualquier persona puede pedir información al Estado. La ley que lo permite es esta:</p><p class="pp-ley"><strong>' + ped.ley + '</strong><span><i>Plazo:</i> <i>' + ped.plazo + '</i>.</span></p>' + (x && x.desdeFuera ? '<p class="pp-cuida">La solicitud lleva tu nombre. Antes de enviarla, piensa si eso te expone a ti o a tu familia.</p>' : '') + '<p><a class="clio-btn clio-btn--primary" href="' + ped.sitio + '" target="_blank" rel="noopener"><span>' + ped.nombre + '</span> <span aria-hidden="true">↗</span></a></p>';
      pinta(cuerpo);
    }
    return { ver: ver, lista: lista, puede: puede, cuidado: cuidado, paso: paso };
  };
})();

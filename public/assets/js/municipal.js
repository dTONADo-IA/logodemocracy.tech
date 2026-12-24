/* Municipal: vecinos y municipio. Las reglas se cumplen en el servidor (controllers/municipalController.js).
   Vistas: #rapida, #paso/<n> y #panel. La autoridad no tiene ninguna acción para ocultar, editar ni borrar. */
(function () {
  'use strict';
  var caja = document.getElementById('municipal'), K = null, casos = [], panel = null, b = nuevo(), ver = 'mios', resp = null, dibujo = 0;
  var ESTADO = { recibido: 'Recibido, sin respuesta', revision: 'En revisión, sin respuesta', respondido: 'Respondido', resuelto: 'Resuelto, según quien lo contó', reabierto: 'Sigue igual, sin nueva respuesta' };
  function nuevo() { return { clase: 'problema', tema: '', sector: '', texto: '', autoriza: false, nombre: '' }; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function $(s) { return caja.querySelector(s); }
  function dias(f) { return Math.max(0, Math.floor((Date.now() - new Date(f)) / 864e5)); }
  function n(x, uno, varios) { return x + ' ' + (x === 1 ? uno : varios); }
  function cuando(f) { return new Date(f).toLocaleDateString('es-CL', { day: 'numeric', month: 'long' }); }
  function api(metodo, ruta, cuerpo) {
    return fetch('/api/municipal' + ruta, { method: metodo, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('platform_token') }, body: cuerpo ? JSON.stringify(cuerpo) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'No se pudo completar. Intenta de nuevo.'); return j; }); });
  }
  function ruta() { return (location.hash.slice(1) || 'rapida').split('/'); }
  function boton(act, texto, extra, clase) { return '<button type="button" class="b' + (clase ? ' ' + clase : '') + '" data-act="' + act + '"' + (extra || '') + '>' + texto + '</button>'; }
  function msg(t, mal) { var m = $('.msg'); if (m) { m.textContent = t || ''; m.classList.toggle('mal', !!mal); if (mal) m.scrollIntoView({ block: 'nearest' }); } }

  function cabecera(v) {
    var l = [['rapida', 'Rápida'], ['paso', 'Paso a paso']]; if (K.autoridad) l.push(['panel', 'Panel del municipio']);
    return '<p class="aviso"><b>Demostración.</b> ' + esc(K.nombre) + ' es una comuna ficticia y ningún municipio lee lo que escribas. Lo que envíes sí se guarda.</p>' +
      '<nav class="vistas" aria-label="Vistas">' + l.map(function (x) { return '<a href="#' + x[0] + '"' + (x[0] === v ? ' aria-current="page"' : '') + '>' + x[1] + '</a>'; }).join('') + '</nav>';
  }
  function cuerpo(c) {
    return (c.clase === 'problema' ? '<p><b>' + esc(c.tema) + ', ' + esc(c.sector) + '</b></p>' : '<p><b>Pregunta al municipio</b></p>') +
      (c.retiro ? '<p class="nota">El equipo de LogoDemocracy retiró este texto. Motivo: ' + esc(c.retiro.motivo.toLowerCase()) + '.</p>' : '<p>' + esc(c.texto) + '</p>') +
      c.respuestas.map(function (r) { return '<p class="resp"><b>Municipio, ' + cuando(r.fecha) + '.</b> ' + esc(r.texto) + '</p>'; }).join('');
  }
  function evaluar(c) {
    var p = c.clase === 'problema';
    return (c.mio && c.estado === 'respondido' && !c.retiro ? '<div class="fila">' + boton('evaluar', p ? 'Quedó resuelto' : 'La respuesta me sirve', ' data-n="' + c.numero + '" data-v="1"') + boton('evaluar', p ? 'Sigue igual' : 'No responde mi pregunta', ' data-n="' + c.numero + '" data-v=""') + '</div>' : '') +
      (c.mio && c.nombre ? '<div class="fila">' + boton('nombre', 'Quitar mi nombre', ' data-n="' + c.numero + '"') + '</div>' : '');
  }
  function lista() {
    var l = casos.filter(function (c) { return ver === 'todos' || c.mio; });
    return '<div class="fila">' + boton('ver', 'Lo que envié', ' data-v="mios" aria-pressed="' + (ver === 'mios') + '"') + boton('ver', 'Toda la comuna', ' data-v="todos" aria-pressed="' + (ver === 'todos') + '"') + '</div><ul class="casos">' +
      (l.map(function (c) { return '<li><p><span class="estado' + (c.espera ? ' pend' : '') + '">' + (c.retiro ? 'Retirado' : ESTADO[c.estado]) + '</span> <span class="nota">Número ' + c.numero + ', ' + cuando(c.fecha) + '</span></p>' + cuerpo(c) + evaluar(c) + '</li>'; }).join('') || '<li>' + (ver === 'mios' ? 'Aún no has enviado nada.' : 'Todavía no hay aportes.') + '</li>') + '</ul>';
  }
  function opciones(l, v) { return '<option value="">Elige una opción</option>' + l.map(function (x) { return '<option' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join(''); }
  function rapida() {
    var p = b.clase === 'problema';
    return '<h1 tabindex="-1">Tu barrio en ' + esc(K.nombre) + '</h1><div class="dos"><form data-f="enviar"><div class="fila">' + boton('clase', 'Contar un problema', ' data-v="problema" aria-pressed="' + p + '"') + boton('clase', 'Preguntar al municipio', ' data-v="pregunta" aria-pressed="' + !p + '"') + '</div>' +
      (p ? '<label class="l" for="tema">Tema</label><select id="tema" data-d="tema">' + opciones(K.temas, b.tema) + '</select><label class="l" for="sector">Sector</label><select id="sector" data-d="sector">' + opciones(K.sectores, b.sector) + '</select>' : '<p class="nota">Pregunta por un contrato, una decisión o una norma. El municipio puede responder, pero no borrarla.</p>') +
      '<label class="l" for="texto">' + (p ? 'Qué pasa y en qué lugar' : 'Tu pregunta') + '</label><textarea id="texto" data-d="texto" maxlength="1000" aria-describedby="ay">' + esc(b.texto) + '</textarea><p class="nota" id="ay">La leerán tus vecinos y el municipio. No escribas datos personales.</p>' +
      '<label class="check"><input type="checkbox" id="autoriza" data-d="autoriza"' + (b.autoriza ? ' checked' : '') + '> Mostrar mi nombre al municipio</label><div id="cajaNombre"' + (b.autoriza ? '' : ' hidden') + '><label class="l" for="nombre">Tu nombre</label><input type="text" id="nombre" data-d="nombre" maxlength="80" autocomplete="name" value="' + esc(b.nombre) + '"></div>' +
      '<p class="msg" role="status"></p><button class="b p">' + (p ? 'Enviar al municipio' : 'Publicar mi pregunta') + '</button></form><section><h2>Seguimiento</h2>' + lista() + '</section></div>';
  }
  function paso(r) {
    var p = r[1] || '', g = function (act, t, v, cl) { return boton(act, esc(t), ' data-v="' + esc(v == null ? '' : v) + '"', cl); };
    var pant = function (num, h, resto, atras) { return '<div class="s">' + (num ? '<p class="nota">Paso ' + num + ' de 5</p>' : '') + '<h1 tabindex="-1">' + h + '</h1>' + resto + '<p class="msg" role="status"></p>' + (atras == null ? '' : '<div class="lista">' + g('ir', 'Volver', atras) + '</div>') + '</div>'; };
    var l = function (x) { return '<div class="lista">' + x + '</div>'; };
    if (p === '1') return pant(1, '¿Cuál es el problema?', l(K.temas.map(function (t) { return g('tema', t, t); }).join('')), 'paso');
    if (p === '2' && b.tema) return pant(2, '¿En qué sector está?', l(K.sectores.map(function (t) { return g('sector', t, t); }).join('')), 'paso/1');
    if (p === '3' && b.sector) return pant(3, 'Cuéntanos qué pasa y en qué lugar', '<p id="ay">Por ejemplo: «La luz de la esquina está apagada». No escribas tu nombre ni el número de tu casa.</p><label class="l" for="texto">Lo que pasa</label><textarea id="texto" data-d="texto" maxlength="1000" aria-describedby="ay">' + esc(b.texto) + '</textarea>' + l(g('texto', 'Continuar', '', 'p')), 'paso/2');
    if (p === '4' && b.texto) return pant(4, '¿Quieres que el municipio sepa tu nombre?', '<p>No es necesario. Te responderán igual, en esta página.</p>' + l(g('sinNombre', 'No, enviar sin mi nombre')) + '<label class="l" for="nombre">Si quieres darlo, escríbelo aquí</label><input type="text" id="nombre" data-d="nombre" maxlength="80" autocomplete="name" value="' + esc(b.nombre) + '">' + l(g('conNombre', 'Sí, enviar con mi nombre')), 'paso/3');
    if (p === '5' && b.texto) return pant(5, 'Revisa antes de enviar', '<dl><dt>Problema</dt><dd>' + esc(b.tema) + '</dd><dt>Sector</dt><dd>' + esc(b.sector) + '</dd><dt>Lo que pasa</dt><dd>' + esc(b.texto) + '</dd><dt>¿Con tu nombre?</dt><dd>' + (b.autoriza ? 'Sí, como ' + esc(b.nombre) : 'No. El municipio no sabrá quién eres') + '</dd></dl>' + l(g('enviar', 'Enviar al municipio', '', 'p')), 'paso/4');
    if (p === 'listo') return pant(0, 'Tu problema quedó enviado', '<p>Tu número es el <b>' + esc(r[2]) + '</b>. Cuando el municipio responda, lo verás en «Ver qué respondió».</p>', 'paso');
    if (p === 'respuestas') { var m = casos.filter(function (c) { return c.mio; }); return pant(0, 'Lo que has enviado', m.length ? '<ul class="casos">' + m.map(function (c) { return '<li><p class="nota">Número ' + c.numero + '. ' + (c.retiro ? 'Retirado' : ESTADO[c.estado]) + '.</p>' + cuerpo(c) + evaluar(c) + '</li>'; }).join('') + '</ul>' : '<p>Aún no has enviado nada.</p>', 'paso'); }
    return pant(0, '¿Qué quieres hacer?', l(g('empezar', 'Contar un problema del barrio') + g('ir', 'Ver qué respondió el municipio', 'paso/respuestas')));
  }
  function vPanel() {
    var l = panel.casos, pend = l.filter(function (c) { return c.espera; }).sort(function (x, y) { return new Date(x.desde) - new Date(y.desde); }), otros = l.filter(function (c) { return !c.espera; });
    var mx = Math.max(1, pend.length ? dias(pend[0].desde) : 1);
    function caso(c) {
      var d = dias(c.desde);
      return '<li><div class="estado' + (c.espera ? ' pend' : '') + '">' + (c.retiro ? 'Retirado' : c.espera ? (d ? n(d, 'día', 'días') + ' sin respuesta' : 'Llegó hoy') + '<div class="barra" aria-hidden="true"><i style="width:' + d / mx * 100 + '%"></i></div>' : ESTADO[c.estado]) + '</div><div>' + cuerpo(c) +
        '<p class="nota">Número ' + c.numero + '. ' + (c.nombre ? esc(c.nombre) + ' autorizó mostrar su nombre.' : 'Sin nombre: la persona no lo autorizó.') + (c.estado === 'revision' ? ' En revisión.' : c.estado === 'reabierto' ? ' La persona dice que sigue igual.' : '') + '</p>' +
        (c.retiro ? '' : resp === c.numero ? '<form data-f="responder"><label class="l" for="respuesta">Tu respuesta</label><textarea id="respuesta" maxlength="1000" aria-describedby="rn"></textarea><p class="nota" id="rn">La verán los vecinos. No se puede borrar después.</p><div class="fila"><button class="b p">Publicar respuesta</button>' + boton('abrir', 'Cancelar', ' data-n="0"') + '</div></form>' :
          '<div class="fila">' + boton('abrir', 'Responder', ' data-n="' + c.numero + '" aria-label="Responder el número ' + c.numero + '"') + (c.espera && c.estado !== 'revision' ? boton('revisar', 'Avisar que está en revisión', ' data-n="' + c.numero + '"') : '') + '</div>') +
        (K.equipo && !c.retiro ? '<details><summary>Equipo de LogoDemocracy: retirar el texto</summary><p class="nota">El municipio no ve esta opción. El número y el motivo quedan a la vista.</p><div class="fila">' + Object.keys(K.motivos).map(function (m) { return boton('retirar', esc(K.motivos[m]), ' data-n="' + c.numero + '" data-v="' + m + '"'); }).join('') + '</div></details>' : '') + '</div></li>';
    }
    var prob = l.filter(function (c) { return c.clase === 'problema'; });
    return '<h1 tabindex="-1">' + (pend.length ? n(pend.length, 'aporte espera', 'aportes esperan') + ' respuesta. ' + (dias(pend[0].desde) ? 'El más antiguo lleva ' + n(dias(pend[0].desde), 'día', 'días') + '.' : 'Llegaron hoy.') : 'No hay aportes esperando respuesta.') + '</h1>' +
      '<p><b>Esto no es una encuesta.</b> Muestra lo que dijeron quienes participaron, no lo que piensa toda la comuna. Por la aplicación llegaron ' + panel.canales.app + ', por teléfono ' + panel.canales.telefono + ' y en persona ' + panel.canales.presencial + '.</p><p class="msg" role="status"></p>' +
      '<h2>Sin responder</h2><ul class="casos panel">' + (pend.map(caso).join('') || '<li>Nada pendiente.</li>') + '</ul><h2>Respondidos y cerrados</h2><ul class="casos panel">' + (otros.map(caso).join('') || '<li>Todavía no hay.</li>') + '</ul>' +
      '<h2>Qué preocupa y dónde</h2><div class="tabla" tabindex="0" role="region" aria-label="Problemas por tema y sector"><table><thead><tr><th scope="col">Tema</th>' + K.sectores.map(function (s) { return '<th scope="col">' + esc(s) + '</th>'; }).join('') + '</tr></thead><tbody>' + K.temas.map(function (t) {
        return '<tr><th scope="row">' + esc(t) + '</th>' + K.sectores.map(function (s) { var q = prob.filter(function (c) { return c.tema === t && c.sector === s; }).length; return '<td>' + (q ? '<b>' + q + '</b>' : '<span class="nota">0</span>') + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>' +
      '<h2>Qué no puede hacer el municipio</h2><ul><li>Ocultar, editar ni borrar un aporte, aunque trate sobre él.</li><li>Saber quién lo envió, si la persona no autorizó su nombre.</li><li>Decidir si un problema quedó resuelto. Lo dice quien lo contó.</li></ul>' +
      (K.equipo ? '<h2>Casos de ejemplo</h2><p class="nota">Carga de nuevo los casos ficticios. No borra lo que escribieron las personas.</p>' + boton('ejemplo', 'Cargar los casos de ejemplo') : '');
  }

  function cargar() { return Promise.all([api('GET', '/casos'), ruta()[0] === 'panel' && K.autoridad ? api('GET', '/panel') : null]).then(function (r) { casos = r[0].casos; if (r[1]) panel = r[1]; }); }
  function pintar(foco) {
    var r = ruta(), v = r[0] === 'paso' ? 'paso' : r[0] === 'panel' && K.autoridad && panel ? 'panel' : 'rapida';
    caja.innerHTML = cabecera(v) + (v === 'paso' ? paso(r) : v === 'panel' ? vPanel() : rapida());
    if (foco) { var h = $('h1'); h.focus({ preventScroll: true }); scrollTo(0, 0); }
  }
  // Lo escrito en una respuesta a medias se conserva al volver a dibujar.
  function refrescar(texto, foco) {
    var este = ++dibujo, a = document.activeElement, sel = a && a.dataset && a.dataset.act ? '[data-act="' + a.dataset.act + '"]' + (a.dataset.n ? '[data-n="' + a.dataset.n + '"]' : '') + (a.dataset.v ? '[data-v="' + a.dataset.v + '"]' : '') : null;
    return cargar().then(function () { if (este !== dibujo) return; var t = $('#respuesta') && $('#respuesta').value; pintar(foco); if (t && $('#respuesta')) $('#respuesta').value = t; msg(texto); if (!foco && sel && $(sel)) $(sel).focus({ preventScroll: true }); else if (!foco && sel) $('h1').focus({ preventScroll: true }); });
  }
  function hacer(bt, promesa, luego) { if (bt) bt.disabled = true; msg('Guardando…'); promesa.then(luego).catch(function (e) { if (bt) bt.disabled = false; msg(e.message, true); }); }
  function enviar(bt, luego) {
    if (b.clase === 'problema' && (!b.tema || !b.sector)) return msg('Elige el tema y el sector.', true);
    if (b.texto.trim().length < 10) return msg('Cuenta con un poco más de detalle qué pasa.', true);
    hacer(bt, api('POST', '/casos', { clase: b.clase, tema: b.tema, sector: b.sector, texto: b.texto, autoriza: b.autoriza, nombre: b.autoriza ? b.nombre : undefined }), function (r) { b = nuevo(); luego(r.numero); });
  }
  function ir(h) { if (location.hash === '#' + h) pintar(true); else location.hash = h; }
  var ACC = {
    ver: function (d) { ver = d.v; pintar(); $('[data-act=ver][data-v=' + ver + ']').focus(); },
    clase: function (d) { b.clase = d.v; pintar(); $('[data-act=clase][data-v=' + b.clase + ']').focus(); },
    ir: function (d) { ir(d.v); }, empezar: function () { b = nuevo(); ir('paso/1'); },
    tema: function (d) { b.tema = d.v; ir('paso/2'); }, sector: function (d) { b.sector = d.v; ir('paso/3'); },
    texto: function () { if (b.texto.trim().length < 10) return msg('Escribe un poco más para que se entienda.', true); ir('paso/4'); },
    sinNombre: function () { b.autoriza = false; b.nombre = ''; ir('paso/5'); },
    conNombre: function () { if (b.nombre.trim().length < 2) return msg('Escribe tu nombre o elige enviar sin él.', true); b.autoriza = true; ir('paso/5'); },
    enviar: function (d, bt) { enviar(bt, function (num) { ir('paso/listo/' + num); }); },
    evaluar: function (d, bt) { hacer(bt, api('POST', '/casos/' + d.n + '/evaluar', { resuelto: !!d.v }), function () { return refrescar(d.v ? 'Gracias. Quedó anotado.' : 'Le avisamos al municipio que sigue pendiente.'); }); },
    nombre: function (d, bt) { hacer(bt, api('DELETE', '/casos/' + d.n + '/nombre'), function () { return refrescar('Tu nombre ya no se muestra. El municipio pudo haberlo leído antes.'); }); },
    abrir: function (d) { var antes = resp; resp = +d.n || null; pintar(); var x = $('#respuesta') || $('[data-act=abrir][data-n="' + antes + '"]'); if (x) { x.focus(); x.scrollIntoView({ block: 'center' }); } },
    revisar: function (d, bt) { hacer(bt, api('POST', '/panel/' + d.n + '/revisar'), function () { return refrescar('Avisaste que el número ' + d.n + ' está en revisión. Sigue contando como sin respuesta.'); }); },
    retirar: function (d, bt) { if (confirm('¿Retirar el texto del número ' + d.n + '? No se puede deshacer desde aquí.')) hacer(bt, api('POST', '/equipo/' + d.n + '/retirar', { motivo: d.v }), function () { return refrescar('El texto se retiró. El motivo queda a la vista.'); }); },
    ejemplo: function (d, bt) { hacer(bt, api('POST', '/equipo/ejemplo'), function () { return refrescar('Se cargaron los casos de ejemplo.', true); }); }
  };
  caja.addEventListener('click', function (ev) { var x = ev.target.closest('[data-act]'); if (x) ACC[x.dataset.act](x.dataset, x); });
  caja.addEventListener('input', function (ev) { var k = ev.target.dataset.d; if (!k) return; b[k] = ev.target.type === 'checkbox' ? ev.target.checked : ev.target.value; if (k === 'autoriza') $('#cajaNombre').hidden = !b.autoriza; });
  caja.addEventListener('submit', function (ev) {
    ev.preventDefault(); var bt = ev.target.querySelector('.b.p');
    if (ev.target.dataset.f === 'enviar') return enviar(bt, function (num) { ver = 'mios'; refrescar('Quedó enviado con el número ' + num + '.'); });
    var t = $('#respuesta').value; if (t.trim().length < 10) return msg('Escribe una respuesta un poco más completa.', true);
    var num = resp; hacer(bt, api('POST', '/panel/' + num + '/responder', { texto: t }), function () { resp = null; return refrescar('Tu respuesta al número ' + num + ' ya la ven los vecinos.', true); });
  });
  function mostrar(foco) {
    if (ruta()[0] === 'paso' && ruta()[1] && ['listo', 'respuestas'].indexOf(ruta()[1]) < 0) return pintar(foco);
    caja.innerHTML = LDEspera.html('cargar');
    refrescar('', foco).catch(function (e) { caja.innerHTML = '<h1>No pudimos cargar esta página</h1><p>' + esc(e.message) + '</p>' + '<button type="button" class="b p" id="muOtra">Reintentar</button>'; $('#muOtra').onclick = function () { mostrar(true); }; });
  }
  // Función nueva: apagada, solo la abren las cuentas administradoras.
  LDModulos.listo.then(function () {
    if (!LDModulos.activo('municipal')) { caja.innerHTML = '<p>Esta función todavía no está disponible.</p>'; return; }
    if (!localStorage.getItem('platform_token')) { caja.innerHTML = '<h1>Entra con tu cuenta</h1><p>Necesitas una cuenta para contar un problema y seguir la respuesta. Tu cuenta no se muestra al municipio.</p><p><a href="/pages/rey-filosofo.html#usuario">Ir a Mi cuenta</a></p>'; return; }
    caja.innerHTML = LDEspera.html('cargar');
    return api('GET', '/comuna').then(function (c) { K = c; addEventListener('hashchange', function () { mostrar(true); }); mostrar(false); })
      .catch(function (e) { caja.innerHTML = '<h1>No pudimos cargar esta página</h1><p>' + esc(e.message) + '</p>'; });
  });
})();

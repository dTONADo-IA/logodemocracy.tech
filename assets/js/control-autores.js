/* Panel de control · Autores independientes: lo que espera la decisión de una persona. */
(function () {
  'use strict';
  var caja = document.getElementById('autoresPanel'), token = localStorage.getItem('platform_token'); if (!caja || !token) return;
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function pedir(ruta, cuerpo) {
    return fetch('/api/autores/equipo' + (ruta || ''), { method: cuerpo ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: cuerpo ? JSON.stringify(cuerpo) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw Object.assign(new Error(j.error || 'No se pudo completar.'), { codigo: r.status }); return j; }); });
  }
  function dia(f) { return new Date(f).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' }); }
  // Abre el CRM con el autor puesto. Los datos van después de «#»: no viajan a ningún servidor.
  function escribirle(l) {
    return l.correo ? '<a class="ct-btn au-2" target="_blank" rel="noopener noreferrer" href="' + esc('https://control.detonado.cl/crm/cuentas/logodemocracy#escribir=' + new URLSearchParams({ nombre: l.autor, correo: l.correo, libro: l.titulo })) + '">Escribirle</a>' : '';
  }
  function pintar(j) {
    caja.innerHTML = '<h2>Autores independientes</h2><p><span>Libros publicados:</span> <b>' + j.publicados + '</b></p>' + (j.libros.length ? '<p class="ct-ayuda">Estos esperan tu decisión.</p><ul class="au-mios">' + j.libros.map(function (l) {
      var pub = l.estado === 'publicado';
      return '<li data-id="' + esc(l.id) + '"><b>' + esc(l.titulo) + '</b> <span class="ct-ayuda">' + esc(l.autor) + ', ' + Number(l.palabras).toLocaleString('es-CL') + ' palabras, ' + esc(dia(l.creado)) + '</span>' +
        '<p class="au-estado">' + ({ publicado: 'Publicado', espera: 'En espera', oculto: 'Oculto por una denuncia', rechazado: 'No publicado', revisando: 'En revisión' }[l.estado] || '') + (l.motivo ? '. ' + esc(l.motivo) : '') + '</p>' +
        '<p>' + esc(l.resena) + '</p>' + (l.nota ? '<p class="au-cita">' + esc(l.nota) + '</p>' : '') +
        l.hallazgos.map(function (h) { return '<p><b>La IA señaló:</b> ' + esc(h.texto) + ' ' + esc(h.porque) + '</p>' + (h.cita ? '<p class="au-cita">' + esc(h.cita) + '</p>' : ''); }).join('') +
        l.denuncias.map(function (d) { return '<p><b>Denuncia (' + esc(dia(d.fecha)) + '):</b> ' + esc(d.motivo) + '. ' + esc(d.texto) + (d.contacto ? ' <small>' + esc(d.contacto) + '</small>' : '') + '</p>'; }).join('') +
        (l.portada ? '<p><b>Portada sin aprobar</b></p><img class="au-portada" alt="Portada propuesta" src="' + esc(l.portada) + '"><div class="au-acc"><button type="button" class="ct-btn" data-ac="portada_si">Usar portada</button><button type="button" class="ct-btn au-2" data-ac="portada_no">Descartar portada</button></div>' : '') +
        '<div class="au-acc"><a class="ct-btn au-2" href="/pages/lector-libros.html?libro=au-' + esc(l.id) + '">Leer</a><button type="button" class="ct-btn" data-ac="publicar">' + (pub ? 'Dejar publicado' : 'Publicar') + '</button><button type="button" class="ct-btn au-2" data-ac="rechazar">' + (pub ? 'Quitar' : 'Rechazar') + '</button>' + escribirle(l) + '</div></li>';
    }).join('') + '</ul>' : '<p class="ct-ayuda">No hay nada esperando tu decisión.</p>') +
      (j.ultimos.length ? '<h3>Publicados</h3><ul class="au-mios">' + j.ultimos.map(function (l) { return '<li><b>' + esc(l.titulo) + '</b> <span class="ct-ayuda">' + esc(l.autor) + '</span><div class="au-acc">' + escribirle(l) + '</div></li>'; }).join('') + '</ul>' : '') + '<p class="au-msg" role="status"></p>';
  }
  function cargar() { return pedir().then(pintar).catch(function (e) { if (e.codigo !== 401 && e.codigo !== 403) caja.innerHTML = '<h2>Autores independientes</h2><p>' + esc(e.message) + '</p>'; }); }
  caja.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-ac]'); if (!b) return; var a = b.getAttribute('data-ac'), c = { accion: a };
    if (a === 'rechazar') { var n = prompt('¿Por qué? Lo leerá su autor (opcional).', ''); if (n === null) return; c.nota = n; }
    b.disabled = true; pedir('/' + b.closest('li').getAttribute('data-id'), c).then(cargar).catch(function (e) { b.disabled = false; caja.querySelector('.au-msg').textContent = e.message; });
  });
  cargar();
})();

/* Panel de control: activa o pausa módulos. El servidor comprueba en cada solicitud que la cuenta sea administradora. */
(function () {
  'use strict';
  var caja = document.getElementById('panel'), estado = document.getElementById('estado'), datos = null;
  var token = localStorage.getItem('platform_token');
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function T(t) { return window.LDI18N && LDI18N.t ? LDI18N.t(t) : t; }
  function pedir(cuerpo, ruta, metodo) {
    return fetch(ruta || '/api/admin/modulos', { method: metodo || (cuerpo ? 'PUT' : 'GET'), headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: cuerpo ? JSON.stringify(cuerpo) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) { var e = new Error(j.error || 'No se pudo completar. Intenta de nuevo.'); e.codigo = r.status; throw e; }
          return j;
        });
      });
  }
  function nombre(id) { var m = datos.modulos.filter(function (x) { return x.id === id; })[0]; return m ? m.nombre : id; }
  function pintar() {
    var mods = datos.modulos.filter(function (m) { return !m.nueva; }), nuevas = datos.modulos.filter(function (m) { return m.nueva; });
    var n = mods.filter(function (m) { return m.activo; }).length;
    function lista(ms) {
      return '<ul class="ct-lista">' + ms.map(function (m) {
        return '<li><div><b' + (m.nueva ? '' : ' data-no-i18n') + '>' + esc(m.nombre) + '</b><p>' + esc(m.detalle) + '</p>' + (m.nueva && m.pagina ? '<a href="/pages/' + esc(m.pagina) + '.html">Abrir</a>' : '') + '</div>' +
          '<button type="button" class="ct-sw" role="switch" aria-checked="' + m.activo + '" aria-label="' + esc(m.nombre) + '" data-id="' + esc(m.id) + '"><i aria-hidden="true"></i><span>' + (m.activo ? 'Activo' : m.nueva ? 'Apagada' : 'En pausa') + '</span></button></li>';
      }).join('') + '</ul>';
    }
    caja.innerHTML = '<p>Activa o pausa cada módulo. En pausa desaparece del inicio y del menú, y sus servicios dejan de responder. No se borra nada.</p>' +
      '<p class="ct-ayuda">El cambio puede tardar hasta un minuto en verse. Las cuentas administradoras siguen entrando a los módulos en pausa.</p>' +
      '<p><span>Módulos activos:</span> <b data-no-i18n>' + n + ' / ' + mods.length + '</b></p>' +
      lista(mods) +
      (nuevas.length ? '<h2>Funciones nuevas</h2><p class="ct-ayuda">Ya están publicadas, pero solo las ven las cuentas administradoras. Actívalas cuando las hayas revisado.</p>' + lista(nuevas) : '') +
      '<h2>Cuentas administradoras</h2><p class="ct-ayuda">Revisa que reconozcas todas. Pueden cambiar este panel, moderar Ágora y revisar investigaciones de Clío.</p>' +
      '<ul class="ct-hist" data-no-i18n>' + datos.administradores.map(function (a) { return '<li>' + esc(a.nombre) + ' <small>' + esc(a.correo) + '</small></li>'; }).join('') + '</ul>' +
      '<h2>Últimos cambios</h2>' + (datos.historial.length ? '<ul class="ct-hist">' + datos.historial.map(function (h) {
        return '<li><b data-no-i18n>' + esc(nombre(h.modulo)) + '</b> <span>' + (h.activo ? 'Activado' : 'Pausado') + '</span> <small data-no-i18n>' + esc(h.por) + ', ' + esc(new Date(h.fecha).toLocaleString(document.documentElement.lang || 'es', { dateStyle: 'medium', timeStyle: 'short' })) + '</small></li>';
      }).join('') + '</ul>' : '<p class="ct-ayuda">Todavía no hay cambios.</p>');
  }
  caja.addEventListener('click', function (ev) {
    var b = ev.target.closest('.ct-sw'); if (!b) return;
    var id = b.getAttribute('data-id'), activar = b.getAttribute('aria-checked') !== 'true';
    if (!activar && !confirm(T(datos.modulos.some(function (m) { return m.id === id && m.nueva; }) ? '¿Apagar esta función? Solo la verán las cuentas administradoras.' : '¿Pausar este módulo? Quienes lo estén usando dejarán de poder hacerlo.') + '\n\n' + nombre(id))) return;
    b.disabled = true; estado.textContent = 'Guardando…';
    pedir({ modulo: id, activo: activar }).then(function (j) { datos = j; pintar(); estado.textContent = 'Listo. El cambio quedó guardado.'; var n = caja.querySelector('[data-id="' + id + '"]'); if (n) n.focus(); })
      .catch(function (e) { b.disabled = false; estado.textContent = e.message; });
  });
  /* Gasto y proveedores de IA */
  var cajaIA = document.getElementById('ia'), MODULOS_IA = { sophia: 'Sophia', logos: 'Logos', tutor: 'Tutor', cursos: 'Cursos', clio: 'Clío', agora: 'Ágora', parecido: '¿En qué se parece?', autores: 'Autores independientes', otros: 'Otros' };
  function usd(n) { return 'US$ ' + Number(n || 0).toLocaleString(document.documentElement.lang || 'es', { minimumFractionDigits: 2, maximumFractionDigits: n && n < 0.1 ? 4 : 2 }); }
  function cuando(f) { return new Date(f).toLocaleString(document.documentElement.lang || 'es', { dateStyle: 'medium', timeStyle: 'short' }); }
  function pintarIA(d, prueba) {
    var max = Math.max.apply(null, d.dias.map(function (x) { return x.usd; }).concat(0.0001)), parte = d.limiteUsd ? Math.min(100, d.hoyUsd / d.limiteUsd * 100) : 100;
    cajaIA.innerHTML = '<h2>Gasto de IA</h2>' +
      '<p><span>Hoy:</span> <b data-no-i18n>' + usd(d.hoyUsd) + ' / ' + usd(d.limiteUsd) + '</b></p><div class="ct-barra" aria-hidden="true"><i style="width:' + parte.toFixed(1) + '%"></i></div>' +
      '<p class="ct-ayuda"><span>Es una estimación. El contador se reinicia:</span> <span data-no-i18n>' + esc(cuando(d.reinicia)) + '</span></p>' +
      (d.modulos.length ? '<ul class="ct-hist">' + d.modulos.map(function (m) { return '<li class="ct-fila"><b' + (m.id === 'cursos' || m.id === 'tutor' || m.id === 'otros' ? '' : ' data-no-i18n') + '>' + esc(MODULOS_IA[m.id] || m.id) + '</b> <small data-no-i18n>' + usd(m.usd) + ' (' + m.llamadas + ')</small></li>'; }).join('') + '</ul>' : '<p class="ct-ayuda">Hoy no se ha usado IA.</p>') +
      '<h3>Últimos 7 días</h3><ul class="ct-dias" data-no-i18n>' + d.dias.map(function (x) { return '<li><i aria-hidden="true" style="height:' + Math.max(2, x.usd / max * 64).toFixed(0) + 'px"></i><b>' + usd(x.usd) + '</b><small>' + esc(new Date(x.dia + 'T12:00:00Z').toLocaleDateString(document.documentElement.lang || 'es', { day: 'numeric', month: 'short', timeZone: 'UTC' })) + '</small></li>'; }).join('') + '</ul>' +
      '<form id="ctLimite"><label for="ctUsd">Límite diario en dólares</label><div class="ct-form"><input id="ctUsd" type="number" inputmode="decimal" min="0" max="' + d.topeUsd + '" step="0.5" required value="' + d.limiteUsd + '"><button class="ct-btn">Guardar límite</button></div>' +
      '<p class="ct-ayuda">Al llegar al límite, los módulos avisan y dejan de gastar hasta el día siguiente. El cuidado de Ágora sigue funcionando.</p></form>' +
      '<h2>Proveedores de IA</h2><p class="ct-ayuda">Si uno falla, atiende otro que tenga su clave configurada en el servidor.</p><ul class="ct-hist">' + d.proveedores.map(function (p) {
        var r = prueba && prueba[p.id];
        return '<li class="ct-fila"><b data-no-i18n>' + esc(p.nombre) + '</b> <span>' + (!p.configurado ? 'Sin clave' : r ? (r.funciona ? 'Respondió bien' : 'No respondió') : 'Con clave') + '</span> <small>' + (p.ultima ? '<span>Último uso:</span> <span data-no-i18n>' + esc(cuando(p.ultima)) + '</span>' : '<span>Sin uso en 7 días</span>') + '</small></li>';
      }).join('') + '<li class="ct-fila"><b>Búsqueda de prensa</b> <span>' + (d.prensa ? 'Con clave' : 'Sin clave') + '</span></li><li class="ct-fila"><b>Envío de correos</b> <span>' + (d.correo ? 'Con clave' : 'Sin clave') + '</span></li></ul>' +
      '<p><button type="button" class="ct-btn" id="ctProbar">Probar los proveedores</button></p><p class="ct-ayuda">Hace una consulta muy corta a cada uno. Gasta una cantidad mínima.</p>';
  }
  var datosIA = null;
  function avisar(p, boton) { boton.disabled = true; estado.textContent = 'Un momento…'; return p.catch(function (e) { estado.textContent = e.message; }).then(function () { boton.disabled = false; }); }
  cajaIA.addEventListener('submit', function (ev) {
    ev.preventDefault(); var v = parseFloat(document.getElementById('ctUsd').value); if (!isFinite(v)) return;
    avisar(pedir({ limiteUsd: v }, '/api/admin/ia').then(function (j) { datosIA = j; pintarIA(j); estado.textContent = 'Listo. El cambio quedó guardado.'; }), ev.target.querySelector('button'));
  });
  cajaIA.addEventListener('click', function (ev) {
    if (ev.target.id !== 'ctProbar') return;
    avisar(pedir({}, '/api/admin/ia/probar', 'POST').then(function (j) { pintarIA(datosIA, j.prueba); estado.textContent = 'Prueba terminada.'; }), ev.target);
  });
  function cargarIA() { pedir(null, '/api/admin/ia').then(function (j) { datosIA = j; pintarIA(j); }).catch(function (e) { cajaIA.innerHTML = '<h2>Gasto de IA</h2><p>' + esc(e.message) + '</p>'; }); }
  function sinAcceso() { caja.innerHTML = '<p>Este panel es solo para cuentas administradoras.</p><p><a href="/pages/rey-filosofo.html#usuario">Entrar con mi cuenta</a></p>'; }
  if (!token) return sinAcceso();
  // Si el rol se dio con la sesión abierta, el navegador conserva el anterior y las funciones apagadas se ven en pausa.
  function anotarRol() { try { var u = JSON.parse(localStorage.getItem('platform_user')); if (u && u.role !== 'admin') { u.role = 'admin'; localStorage.setItem('platform_user', JSON.stringify(u)); } } catch (e) {} }
  pedir().then(function (j) { datos = j; anotarRol(); pintar(); cargarIA(); }).catch(function (e) { if (e.codigo === 401 || e.codigo === 403) sinAcceso(); else caja.innerHTML = '<p>' + esc(e.message) + '</p>'; });
})();

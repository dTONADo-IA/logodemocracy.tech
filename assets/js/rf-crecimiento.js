/* Rey Filósofo: «Antes y ahora» en Mi progreso y segunda vuelta de microtests.
   Función nueva «rf-crecimiento»: se muestra si está activa en el panel de control o a cuentas administradoras.
   Las reglas están en el servidor (services/rf/crecimiento.js); aquí solo se muestran. */
(function () {
  'use strict';
  var AYUDA = ['Lo lograste sin ayuda.', 'Lo lograste con una pista.', 'Lo lograste con apoyo guiado.', 'Lo lograste después de una explicación completa.'];
  var RAZON = {
    cuestionada: 'Dijiste que esta parte de tu perfil no te representa. Con tres preguntas nuevas la revisamos.',
    practica: 'Lo que haces al conversar con el tutor no coincide con lo que respondiste al comienzo. Con tres preguntas nuevas lo revisamos.',
    interaccion: 'Has conversado y explicado varias ideas desde la última vez. Con tres preguntas nuevas ponemos tu perfil al día.'
  };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function activa() { return window.LDModulos ? LDModulos.listo.then(function () { return LDModulos.activo('rf-crecimiento'); }) : Promise.resolve(false); }
  function api(cuerpo) {
    var sid = null; try { sid = LDIdentityProvider.getSessionId(); } catch (e) { /* sin sesión de invitado */ }
    return ApiClient.request({ service: 'reyfilosofo', endpoint: '/aprendizaje/crecimiento', method: cuerpo ? 'POST' : 'GET',
      query: !cuerpo && sid ? { sessionId: sid } : null, body: cuerpo ? Object.assign({}, cuerpo, sid ? { sessionId: sid } : {}) : null });
  }
  function cargar(el, pintar) {
    if (!el) return;
    activa().then(function (si) { return si ? api() : null; }).then(function (d) {
      if (!d || !document.body.contains(el)) return;
      el.innerHTML = pintar(d);
    }).catch(function () { el.innerHTML = ''; });
  }

  // ---------- Antes y ahora ----------
  function idea(titulo, x) {
    return '<figure class="rf-cre-idea"><figcaption><h3>' + titulo + '</h3><p class="rf-hip-small" data-no-i18n>' + esc(x.fecha.split('-').reverse().join('-')) + (x.documento ? ', «' + esc(x.documento) + '»' : '') + '</p></figcaption>' +
      '<blockquote data-no-i18n>' + esc(x.texto) + '</blockquote>' + (x.ayuda == null ? '' : '<p class="rf-cre-ayuda">' + AYUDA[x.ayuda] + '</p>') + '</figure>';
  }
  function htmlRecorrido(d) {
    var r = d.recorrido;
    if (!r) return '<section class="rf-cre"><h2 class="rf-hip-h2">Antes y ahora</h2><p class="rf-hip-small">Cuando logres explicar dos ideas con tus palabras en la Academia, aquí podrás comparar la primera con la más reciente.</p></section>';
    return '<section class="rf-cre"><h2 class="rf-hip-h2">Antes y ahora</h2><p>La primera idea que lograste explicar y la más reciente, tal como las escribiste.</p>' +
      '<div class="rf-cre-2">' + idea('Tu primera idea', r.antes) + idea('Tu idea más reciente', r.ahora) + '</div></section>';
  }

  // ---------- Segunda vuelta ----------
  function htmlVuelta(d) {
    var s = d.siguiente;
    if (s.estado === 'sin_inicio') return '';
    var h = '<section class="rf-cre" aria-labelledby="rfCreT"><h2 class="rf-hip-h2" id="rfCreT">Segunda vuelta</h2>';
    if (s.estado !== 'lista') return h + '<p class="rf-hip-small">Por ahora no necesitas responder nada más. Te propondremos preguntas nuevas cuando lo que haces dé una razón para revisar tu perfil.</p></section>';
    return h + '<p>' + RAZON[s.razon] + '</p><p class="rf-hip-small">' + esc(s.titulo) + '</p><form id="rfCreForm">' + s.preguntas.map(function (p) {
      return '<fieldset class="rf-cre-preg"><legend>' + esc(p.texto) + '</legend>' + p.opciones.map(function (o) {
        return '<label><input type="radio" name="' + esc(p.id) + '" value="' + esc(o.id) + '" required> <span>' + esc(o.texto) + '</span></label>';
      }).join('') + '</fieldset>';
    }).join('') + '<div class="rf2-actions"><button type="submit" class="rf2-btn rf2-btn--primary">Guardar mis respuestas</button></div><p class="rf-hip-small" role="status" id="rfCreMsg"></p></form></section>';
  }
  document.addEventListener('submit', function (ev) {
    var f = ev.target; if (f.id !== 'rfCreForm') return;
    ev.preventDefault();
    var r = {}, msg = document.getElementById('rfCreMsg'), b = f.querySelector('button[type=submit]');
    new FormData(f).forEach(function (v, k) { r[k] = v; });
    b.disabled = true; msg.textContent = 'Guardando…';
    api({ respuestas: r }).then(function () {
      var caja = f.closest('.rf-cre');
      caja.innerHTML = '<h2 class="rf-hip-h2" tabindex="-1">Tu perfil quedó al día</h2><p>Sumamos tus respuestas a lo que ya sabíamos. Puedes ver qué cambió y decir si te representa.</p><div class="rf2-actions"><button type="button" class="rf2-btn rf2-btn--primary" data-rf-nav="perfil-aprendizaje">Ver mi perfil</button></div>';
      caja.querySelector('h2').focus();
      if (window.LDInsignias) LDInsignias.recargar();
    }).catch(function (e) { b.disabled = false; msg.textContent = (e && e.message) || 'No se pudo guardar. Intenta de nuevo.'; });
  });

  window.RFCrecimiento = {
    progreso: function (el) { cargar(el, htmlRecorrido); },
    vuelta: function (el) { cargar(el, htmlVuelta); }
  };
})();

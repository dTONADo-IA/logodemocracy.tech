/* «Mi cuenta»: clave personal de Groq para seguir al agotar el uso diario. Solo aparece si el servidor la tiene activada. */
(function () {
  'use strict';
  function pedir(metodo, cuerpo) {
    var token = window.LDIdentityProvider && LDIdentityProvider.getToken();
    return fetch('/api/mi-clave/groq', {
      method: metodo, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: cuerpo ? JSON.stringify(cuerpo) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error(j.error || 'No se pudo completar. Intenta de nuevo.');
        return j;
      });
    });
  }
  function pintar(caja, estado, aviso) {
    caja.setAttribute('data-i18n-partes', '');
    caja.innerHTML = '<h2 class="rf2-h2">Tu propia clave de IA</h2>' +
      '<p>Cuando agotes tu uso diario, Sophia, Logos y el tutor pueden seguir con tu clave de Groq. Tus textos pasarán por tu cuenta de Groq y ese uso corre por tu cuenta.</p>' +
      (estado.configured
        ? '<p><span>Clave guardada. Termina en</span> <strong data-no-i18n></strong></p><button type="button" class="rf2-btn" data-borrar>Borrar clave</button>'
        : '<form class="rf2-form"><div class="rf2-field"><label for="ldClaveGroq">Clave de Groq</label><input id="ldClaveGroq" type="password" autocomplete="off" spellcheck="false" required placeholder="gsk_…"></div>' +
          '<div><button type="submit" class="rf2-btn">Guardar clave</button></div></form>' +
          '<p class="rf2-small"><a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer">Crear una clave en Groq</a></p>' +
          '<p class="rf2-small">Se guarda cifrada y no se vuelve a mostrar. Groq pide tener al menos 18 años para abrir una cuenta.</p>') +
      '<p class="rf2-form-msg" role="status"></p>';
    var msg = caja.querySelector('.rf2-form-msg'); msg.textContent = aviso || '';
    if (estado.configured) caja.querySelector('strong').textContent = estado.lastFour;
    function hacer(boton, promesa, listo) {
      boton.disabled = true; msg.textContent = 'Comprobando…';
      promesa.then(listo).catch(function (e) { boton.disabled = false; msg.textContent = e.message; });
    }
    var form = caja.querySelector('form'), borrar = caja.querySelector('[data-borrar]');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      hacer(form.querySelector('button'), pedir('PUT', { clave: form.querySelector('input').value.trim() }), function (j) { pintar(caja, { configured: true, lastFour: j.lastFour }, 'Listo.'); });
    });
    if (borrar) borrar.addEventListener('click', function () { hacer(borrar, pedir('DELETE'), function () { pintar(caja, {}, 'Clave borrada.'); }); });
  }
  window.LDClavePropia = {
    montar: function (caja) {
      if (!caja || !window.LDIdentityProvider || !LDIdentityProvider.getToken()) return;
      pedir('GET').then(function (e) { if (e.disponible) { pintar(caja, e); caja.hidden = false; } }).catch(function () {});
    }
  };
})();

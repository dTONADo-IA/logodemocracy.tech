/* «Mi cuenta»: confirmar el correo. Si ya está confirmado, no muestra nada. */
(function () {
  'use strict';
  function pedir(ruta, metodo) {
    return fetch('/auth' + ruta, { method: metodo, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + LDIdentityProvider.getToken() } })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) throw new Error(j.error || 'No se pudo completar. Intenta de nuevo.');
          return j;
        });
      });
  }
  function pintar(caja, correo) {
    caja.setAttribute('data-i18n-partes', '');
    caja.innerHTML = '<h2 class="rf2-h2">Confirma tu correo</h2>' +
      '<p>Así sabemos que la cuenta es tuya. Mientras tanto puedes usar todo como siempre.</p>' +
      '<p><span>Enviaremos un enlace a</span> <strong data-no-i18n></strong></p>' +
      '<button type="button" class="rf2-btn">Enviarme el enlace</button><p class="rf2-form-msg" role="status"></p>';
    caja.querySelector('strong').textContent = correo;
    var boton = caja.querySelector('button'), msg = caja.querySelector('.rf2-form-msg');
    boton.addEventListener('click', function () {
      boton.disabled = true; msg.textContent = 'Enviando…';
      pedir('/resend-verification', 'POST').then(function (j) {
        if (j.confirmado) { caja.hidden = true; return; }
        msg.textContent = 'Listo. Revisa tu correo, también en spam. El enlace vale por 48 horas.';
      }).catch(function (e) { boton.disabled = false; msg.textContent = e.message; });
    });
  }
  window.LDCorreoConfirmado = {
    montar: function (caja) {
      if (!caja || !window.LDIdentityProvider || !LDIdentityProvider.getToken()) return;
      var espera = window.LDModulos ? LDModulos.listo : Promise.reject();
      espera.then(function () { return LDModulos.activo('correo-confirmado') ? pedir('/me', 'GET') : {}; }).then(function (j) {
        if (j.user && !j.user.emailVerifiedAt) { pintar(caja, j.user.email); caja.hidden = false; }
      }).catch(function () {});
    }
  };
})();

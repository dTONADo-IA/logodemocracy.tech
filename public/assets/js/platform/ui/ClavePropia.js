/* ============================================================
   LDClavePropia · usar la IA con la propia clave gratuita de Groq. Una sola pieza para todo el sitio:
     montar(caja)       la pestaña «Mi clave de IA» de Rey Filósofo
     sugerir(caja)      tarjeta breve en el inicio, para quien no la tiene
     guiar(opciones)    la guía de tres pasos, en cualquier página
   Además escucha las respuestas de /api/:
     - si se acabó el crédito, deja la solicitud en espera, ofrece la guía y, al guardar la clave, la repite: el módulo
       sigue donde estaba, con el mismo texto y sin saber nada de esto;
     - si respondió un modelo más simple por falta de cupo, o la cuenta de Groq de la persona no pudo, lo dice sin interrumpir.
   Capturas reales de Groq en /assets/clave/groq-N.webp; las que hay están en CAPTURAS. Sin captura, el paso va solo con texto.
   ============================================================ */
(function () {
  'use strict';
  if (window.LDClavePropia) return;
  var GROQ = 'https://console.groq.com/keys', PESTANA = '/pages/rey-filosofo.html#mi-clave', red = window.fetch.bind(window);
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function token() { try { return window.LDIdentityProvider && LDIdentityProvider.getToken ? LDIdentityProvider.getToken() : null; } catch (e) { return null; } }
  function leer(k, s) { try { return (s ? sessionStorage : localStorage).getItem(k); } catch (e) { return null; } }
  function anotar(k, v, s) { try { var a = s ? sessionStorage : localStorage; if (v == null) a.removeItem(k); else a.setItem(k, v); } catch (e) {} }
  function pedir(metodo, cuerpo) {
    return red('/api/mi-clave/groq', { method: metodo, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() }, body: cuerpo ? JSON.stringify(cuerpo) : undefined }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'No se pudo completar. Intenta de nuevo.'); return j; });
    });
  }
  function guardada(si) { anotar('ld-clave', si ? '1' : null); }

  /* ---------- estilo ---------- */
  function estilo() {
    if (document.getElementById('ldClaveCss')) return;
    var e = document.createElement('style'); e.id = 'ldClaveCss';
    e.textContent = '.lk-fondo{position:fixed;inset:0;z-index:1000001;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.55)}' +
      '.lk{box-sizing:border-box;width:100%;max-width:480px;max-height:100%;overflow:auto;padding:20px 20px 24px;background:var(--ld-bg,#fff);color:var(--ld-text,#15161b);font:400 17px/1.5 var(--ld-ui,system-ui,sans-serif)}' +
      '@media(min-width:560px){.lk-fondo{align-items:center}}' +
      '.lk h2,.lk-t{font:800 24px/1.15 var(--ld-ti,system-ui,sans-serif);letter-spacing:-.015em;margin:0 0 10px;color:inherit}.lk p{margin:0 0 12px}.lk h2:focus{outline:none}' +
      '.lk-pasos{display:flex;gap:6px;margin:0 0 14px;padding:0;list-style:none}.lk-pasos li{flex:1;height:6px;margin:0;background:var(--ld-border,#ccc)}.lk-pasos li.si{background:var(--ld-text,#15161b)}' +
      '.lk-img{display:block;width:100%;max-height:36vh;object-fit:contain;object-position:left top;margin:0 0 14px;border:1px solid var(--ld-border,#ccc);background:#fff}' +
      '.lk-l{margin:0;padding-left:22px}.lk-l li{margin:0 0 8px}.lk-l .lk-img{margin:8px 0 10px;max-height:26vh}' +
      '.lk-ac{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 0}' +
      '.lk-b{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:10px 20px;border:2px solid var(--ld-text,#15161b);background:transparent;color:var(--ld-text,#15161b);font:600 17px/1.25 var(--ld-ui,system-ui,sans-serif);text-decoration:none;cursor:pointer}' +
      '.lk-b--1{background:var(--ld-text,#15161b);color:var(--ld-bg,#fff)}.lk-b:focus-visible,.lk input:focus-visible{outline:3px solid var(--ld-focus,#2a5bd7);outline-offset:2px}.lk-b[disabled]{opacity:.55;cursor:default}' +
      '.lk-in{box-sizing:border-box;width:100%;min-height:48px;padding:10px 12px;border:2px solid var(--ld-border,#999);background:var(--ld-card,#fff);color:inherit;font:400 17px/1.3 var(--ld-ui,monospace)}' +
      '.lk .lk-m,.lk-panel .lk-m{min-height:1.5em;margin:12px 0;font-weight:600}.lk-ch{font-size:15px;color:var(--ld-muted,inherit)}' +
      '.lk-aviso{position:fixed;z-index:9990;left:12px;right:88px;bottom:14px;max-width:440px;box-sizing:border-box;padding:14px 16px;border:2px solid var(--ld-text,#15161b);background:var(--ld-bg,#fff);color:var(--ld-text,#15161b);font:400 16px/1.45 var(--ld-ui,system-ui,sans-serif)}.lk-aviso p{margin:0 0 8px}.lk-aviso .lk-ac{margin:0}.lk-aviso .lk-b{min-height:44px;padding:8px 14px;font-size:16px}' +
      '.lk-panel ul,.lk-panel ol{margin:0 0 20px;padding-left:22px}.lk-panel li{margin:0 0 8px}.lk-panel h2{margin-top:26px}.lk-panel .lk-img{max-width:420px;max-height:none}';
    document.head.appendChild(e);
  }

  /* ---------- la guía ---------- */
  var PASOS = [
    { t: 'Entra a Groq', p: 'Se abre en otra pestaña. Toca «Continue with Google» y elige tu cuenta. Al volver, sigues donde estabas.', alt: 'Página de entrada de Groq, con el botón «Continue with Google» marcado' },
    { t: 'Crea tu clave y cópiala', p: 'Toca «Create API Key», ponle cualquier nombre y copia la clave que aparece. Empieza con gsk_ y Groq la muestra una sola vez.', alt: 'Página de claves de Groq, con el botón «Create API Key» marcado' },
    { t: 'Pégala aquí', p: 'La comprobamos y queda lista.', alt: 'Ventana de Groq con la clave creada y el botón para copiarla' }
  ];
  var CAPTURAS = [1];   // agregar 2 cuando exista assets/clave/groq-2.webp (página de claves, sin ninguna clave a la vista)
  function imagen(n) { return CAPTURAS.indexOf(n) < 0 ? '' : '<img class="lk-img" src="/assets/clave/groq-' + n + '.webp" alt="' + PASOS[n - 1].alt + '" onerror="this.remove()">'; }
  function formulario() {
    return '<label class="lk-ch" for="lkClave">Clave de Groq</label><input class="lk-in" id="lkClave" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="gsk_…" data-no-i18n>' +
      '<div class="lk-ac"><button type="button" class="lk-b lk-b--1" data-lk="pegar">Pegar mi clave</button><button type="button" class="lk-b" data-lk="guardar">Guardar</button></div>';
  }
  // Conecta el formulario de una caja: pegar guarda solo, sin otro toque.
  function conectar(caja, desde, listo) {
    var campo = caja.querySelector('#lkClave'), m = caja.querySelector('.lk-m'), ocupado = false;
    function guardar() {
      var v = campo.value.trim(); if (ocupado) return; if (!v) { campo.focus(); return; }
      ocupado = true; m.textContent = 'Comprobando…'; caja.querySelectorAll('[data-lk=pegar],[data-lk=guardar]').forEach(function (b) { b.disabled = true; });
      pedir('PUT', { clave: v }).then(function (j) { guardada(true); campo.value = ''; listo(j, desde() ? Math.round((Date.now() - desde()) / 1000) : 0); }, function (e) {
        ocupado = false; m.textContent = e.message; caja.querySelectorAll('[data-lk=pegar],[data-lk=guardar]').forEach(function (b) { b.disabled = false; });
      });
    }
    caja.querySelector('[data-lk=guardar]').addEventListener('click', guardar);
    campo.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); guardar(); } });
    campo.addEventListener('paste', function () { setTimeout(function () { if (/^\s*(gsk_|xai-)\S{10,}\s*$/.test(campo.value)) guardar(); }, 0); });
    var pegar = caja.querySelector('[data-lk=pegar]');
    if (!navigator.clipboard || !navigator.clipboard.readText) { pegar.hidden = true; pegar.style.display = 'none'; caja.querySelector('[data-lk=guardar]').classList.add('lk-b--1'); }
    pegar.addEventListener('click', function () {
      navigator.clipboard.readText().then(function (t) {
        t = String(t || '').trim(); if (!/^(gsk_|xai-)/.test(t)) { m.textContent = 'Lo que copiaste no parece una clave de Groq. Cópiala de nuevo: empieza con gsk_.'; return; }
        campo.value = t; guardar();
      }, function () { m.textContent = 'Mantén presionado el campo y elige «Pegar».'; campo.focus(); });
    });
  }
  var CASOS = {
    plataforma: ['Se acabó el crédito de IA por hoy', 'Lo que escribiste sigue aquí. Puedes continuar ahora con tu propia clave gratuita de Groq, o volver mañana.'],
    persona: ['Llegaste a tu uso de hoy', 'Lo que escribiste sigue aquí. Puedes continuar ahora con tu propia clave gratuita de Groq, o volver mañana.'],
    invitado: ['Llegaste a tu uso de hoy sin cuenta', 'Lo que escribiste sigue aquí. Inicia sesión, que es gratis, y continúas donde estabas.'],
    llena: ['La IA está muy ocupada ahora', 'Muchas personas la usan a la vez. Reintenta en un momento o usa tu propia clave gratuita de Groq, que no compartes con nadie.'],
    clave: ['Tu clave de Groq ya no funciona', 'Pega una nueva para seguir usando tu propio cupo.'],
    propia: ['Usa la IA con tu propio cupo', 'Con una clave gratuita de Groq no compartes el cupo con nadie.']
  };
  var abierta = null, dijoNo = 0;
  // Devuelve una promesa: 'lista' si guardó la clave, 'sesion' si inició sesión y basta con eso, 'reintentar' o 'no'.
  function guiar(o) {
    o = o || {}; if (abierta) return abierta; estilo();
    return abierta = new Promise(function (fin) {
      var caso = CASOS[o.caso] ? o.caso : 'propia', antes = document.activeElement, t0 = 0, reloj = null, f = document.createElement('div');
      f.className = 'lk-fondo'; f.innerHTML = '<div class="lk" role="dialog" aria-modal="true" aria-labelledby="lkT" data-i18n-partes></div>'; document.body.appendChild(f);
      var c = f.firstChild;
      function cerrar(r) { clearInterval(reloj); window.removeEventListener('keydown', tecla, true); f.remove(); abierta = null; if (antes && antes.focus && document.contains(antes)) antes.focus({ preventScroll: true }); fin(r); }
      function tecla(e) {
        if (f.hidden) return;
        if (e.key === 'Escape') { e.stopPropagation(); cerrar('no'); }
        else if (e.key === 'Tab') {
          e.stopPropagation(); var l = [].filter.call(c.querySelectorAll('a[href],button:not([disabled]),input'), function (x) { return x.offsetParent; }), a = l.indexOf(document.activeElement);
          if (l.length) { e.preventDefault(); l[(a + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); }
        }
      }
      window.addEventListener('keydown', tecla, true);
      function poner(h) { c.innerHTML = h; c.scrollTop = 0; var t = c.querySelector('h2'); if (t) { t.id = 'lkT'; t.tabIndex = -1; t.focus({ preventScroll: true }); } }
      function toca(q, fn) { var b = c.querySelector('[data-lk="' + q + '"]'); if (b) b.addEventListener('click', fn); }
      function inicio() {
        var x = CASOS[o.sesion && caso === 'persona' ? 'invitado' : caso];
        poner('<h2>' + x[0] + '</h2><p>' + x[1] + '</p>' + (o.sesion && caso === 'persona' ? '' : '<p class="lk-ch">Es gratis y no pide tarjeta. Entras con tu cuenta de Google, creas la clave y la pegas aquí.</p>') +
          '<div class="lk-ac">' + (caso === 'llena' ? '<button type="button" class="lk-b lk-b--1" data-lk="otra">Reintentar</button>' : '') +
          (o.sesion && caso === 'persona' ? '<button type="button" class="lk-b lk-b--1" data-lk="seguir">Iniciar sesión</button>' : '<button type="button" class="lk-b' + (caso === 'llena' ? '' : ' lk-b--1') + '" data-lk="seguir">Seguir con mi clave</button>') +
          '<button type="button" class="lk-b" data-lk="no">' + (caso === 'llena' || caso === 'propia' || caso === 'clave' ? 'Ahora no' : 'Volver mañana') + '</button></div>');
        toca('otra', function () { cerrar('reintentar'); }); toca('no', function () { cerrar('no'); }); toca('seguir', function () { token() ? paso(1) : sesion(); });
      }
      // La ventana de inicio de sesión del sitio queda debajo de esta y de la de espera: se apartan mientras tanto.
      function sesion() {
        var b = document.querySelector('#ld-header-auth #authButton');
        if (!b) { location.href = PESTANA; return; }
        var esperas = [].slice.call(document.querySelectorAll('.ld-esp-fondo')), nada = 0; function apartar(si) { f.hidden = si; f.style.display = si ? 'none' : ''; esperas.forEach(function (e) { e.style.display = si ? 'none' : ''; }); }
        apartar(true); setTimeout(function () { b.click(); }, 0);
        reloj = setInterval(function () {
          if (token()) { clearInterval(reloj); apartar(false); return o.sesion && caso === 'persona' ? cerrar('sesion') : pedir('GET').then(function (e) { guardada(e.configured); e.configured ? cerrar('lista') : paso(1); }, function () { paso(1); }); }
          // Si cerró el inicio de sesión sin entrar, vuelve la guía.
          var panel = document.querySelector('#ld-header-auth .auth-panel'); nada = panel && !panel.hidden ? 0 : nada + 1; if (nada > 5) { clearInterval(reloj); apartar(false); inicio(); }
        }, 700);
      }
      // Dos pantallas: qué hacer en Groq, que se lee antes de salir, y pegar la clave al volver.
      function paso(n) {
        var barra = '<ol class="lk-pasos" aria-hidden="true"><li class="si"></li><li' + (n > 1 ? ' class="si"' : '') + '></li></ol>', ir = '" href="' + GROQ + '" target="_blank" rel="noopener noreferrer">';
        poner(n === 1 ? barra + '<h2>Crea tu clave en Groq</h2><ol class="lk-l"><li>Entra con Google.' + imagen(1) + '</li><li>Toca «Create API Key» y ponle cualquier nombre.' + imagen(2) + '</li><li>Copia la clave, que empieza con gsk_, y vuelve aquí.</li></ol>' +
            '<div class="lk-ac"><a class="lk-b lk-b--1" data-lk="abrir' + ir + 'Abrir Groq</a><button type="button" class="lk-b" data-lk="tengo">Ya tengo una clave</button></div><p class="lk-ch" style="margin-top:12px">Es Groq, con q. Pide tener 18 años o más.</p>'
          : barra + '<h2>Pega tu clave</h2>' + formulario() + '<p class="lk-m" role="status"></p><p class="lk-ch">Se guarda cifrada. Tus textos pasarán por tu cuenta de Groq. Puedes borrarla cuando quieras.</p><div class="lk-ac"><a class="lk-b' + ir + 'Volver a Groq</a><button type="button" class="lk-b" data-lk="atras">Atrás</button></div>');
        toca('abrir', function () { t0 = Date.now(); setTimeout(function () { paso(2); }, 300); }); toca('tengo', function () { paso(2); }); toca('atras', function () { paso(1); });
        if (n === 2) conectar(c, function () { return t0; }, function (j, s) {
          poner('<h2>Listo, tu clave funciona</h2><p>' + (s > 5 && s < 900 ? 'Te tomó ' + s + ' segundos.' : 'Desde ahora usas tu propio cupo.') + '</p>' + (o.seguir ? '<p>Seguimos donde estabas…</p>' : '<div class="lk-ac"><button type="button" class="lk-b lk-b--1" data-lk="fin">Cerrar</button></div>'));
          toca('fin', function () { cerrar('lista'); }); if (o.seguir) setTimeout(function () { cerrar('lista'); }, 1600);
        });
      }
      o.directo && token() ? paso(1) : inicio();
    });
  }

  /* ---------- avisos que no interrumpen ---------- */
  function avisar(id, texto, boton, caso) {
    if (leer('ld-aviso-' + id, true) || document.querySelector('.lk-aviso') || abierta) return; anotar('ld-aviso-' + id, '1', true); estilo();
    var d = document.createElement('div'); d.className = 'lk-aviso'; d.setAttribute('role', 'status'); d.setAttribute('data-i18n-partes', '');
    d.innerHTML = '<p>' + texto + '</p><div class="lk-ac">' + (boton ? '<button type="button" class="lk-b lk-b--1" data-a="si">' + boton + '</button>' : '') + '<button type="button" class="lk-b" data-a="no">Cerrar</button></div>'; document.body.appendChild(d);
    d.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; d.remove(); if (b.getAttribute('data-a') === 'si') guiar({ caso: caso, directo: true }); });
  }
  function mirar(r) {
    var x = r.headers.get('X-LD-IA') || ''; if (!x) return;
    if (/^propia|^mixta/.test(x)) guardada(true);
    if (/falla=clave/.test(x)) avisar('clave', 'Tu clave de Groq ya no funciona. Seguimos con el crédito de LogoDemocracy.', 'Pegar una nueva', 'clave');
    else if (/falla=limite/.test(x)) avisar('limite', 'Tu cuenta de Groq llegó a su límite por ahora. Seguimos con el crédito de LogoDemocracy.');
    else if (/simple=cupo/.test(x) && !(token() && leer('ld-clave'))) avisar('simple', 'Esta respuesta la dio un modelo de IA más simple, porque el principal se quedó sin cupo. Con tu propia clave gratuita es menos probable que pase.', 'Usar mi clave', 'propia');
  }

  /* ---------- la solicitud espera mientras la persona decide ---------- */
  window.fetch = function (entrada, op) {
    var url = typeof entrada === 'string' ? entrada : '', nuestra = /^(\/|https?:\/\/)/.test(url) && url.replace(location.origin, '').indexOf('/api/') === 0 && !/\/api\/(mi-clave|modulos)/.test(url);
    var p = red(entrada, op); if (!nuestra) return p;
    return p.then(function (r) {
      try { mirar(r); } catch (e) {}
      if (r.ok || [429, 502, 503].indexOf(r.status) < 0) return r;
      return r.clone().json().then(function (j) { return j && j.clave; }, function () { return null; }).then(function (k) {
        if (!k || !k.puedeUsar || Date.now() - dijoNo < 60000) return r;   // recién dijo que no: no se insiste
        return guiar({ caso: k.falla === 'clave' ? 'clave' : k.caso, sesion: k.requiereSesion, seguir: true }).then(function (que) {
          if (que === 'no') { dijoNo = Date.now(); return r; }
          var n = Object.assign({}, op); delete n.signal; if (token()) { n.headers = new Headers(n.headers || {}); n.headers.set('Authorization', 'Bearer ' + token()); }
          return window.fetch(url, n);
        });
      });
    });
  };

  /* ---------- la pestaña de Rey Filósofo ---------- */
  function montar(caja, aviso) {
    if (!caja) return; estilo(); caja.setAttribute('data-i18n-partes', ''); caja.classList.add('lk-panel');
    var t = token();
    (t ? pedir('GET').catch(function () { return { disponible: false }; }) : Promise.resolve({ disponible: true, invitado: true })).then(function (e) {
      if (t) guardada(e.configured);
      var arriba = !e.disponible ? '<p>Esta opción no está disponible por ahora.</p>'
        : e.configured ? '<h2 class="rf2-h2">Tu clave está activa</h2><p><span>Termina en</span> <strong data-no-i18n>' + esc(e.lastFour) + '</strong>. <span>Sophia, Logos, Clío, «¿En qué se parece?», el tutor y los cursos usan tu cupo. Si se agota, seguimos con el crédito de LogoDemocracy.</span></p><div class="lk-ac"><button type="button" class="lk-b" data-c="cambiar">Cambiar la clave</button><button type="button" class="lk-b" data-c="borrar">Borrar la clave</button></div>'
        : '<div class="lk-ac" style="margin:0 0 20px"><button type="button" class="lk-b lk-b--1" data-c="guia">Obtener mi clave gratis</button></div>';
      caja.innerHTML = arriba + '<p class="lk-m" role="status">' + (aviso || '') + '</p>' +
        '<h2 class="rf2-h2">Qué ganas</h2><ul><li>No compartes el cupo con nadie: si a LogoDemocracy se le acaba el crédito, tú sigues.</li><li>Es menos probable que te responda un modelo de IA más simple.</li><li>Es gratis y no pide tarjeta.</li><li>Ayudas a que alcance para quienes no pueden sacar una.</li></ul>' +
        '<h2 class="rf2-h2">Así se saca</h2><ol>' + PASOS.map(function (p, k) { return '<li><strong>' + p.t + '.</strong> <span>' + p.p + '</span>' + (k < 2 ? imagen(k + 1) : '') + '</li>'; }).join('') + '</ol>' +
        '<h2 class="rf2-h2">Lo que tienes que saber</h2><ul><li>Es Groq, con q. Grok, con k, es otra IA y sus claves no sirven aquí.</li><li>Tus textos pasarán por tu cuenta de Groq. Los mensajes de Ágora nunca, porque también son de otra persona.</li><li>La clave se guarda cifrada, no se vuelve a mostrar y la borras cuando quieras.</li><li>Groq pide tener 18 años o más.</li></ul>';
      var b = function (q, fn) { var x = caja.querySelector('[data-c=' + q + ']'); if (x) x.addEventListener('click', function () { fn(x); }); };
      var abrir = function () { guiar({ caso: 'propia', directo: true }).then(function (r) { montar(caja, r === 'lista' ? 'Listo.' : ''); }); };
      b('guia', abrir); b('cambiar', abrir);
      b('borrar', function (x) { x.disabled = true; pedir('DELETE').then(function () { guardada(false); montar(caja, 'Clave borrada.'); }, function (er) { x.disabled = false; caja.querySelector('.lk-m').textContent = er.message; }); });
    });
  }
  function sugerir(caja) {
    if (!caja || (token() && leer('ld-clave')) || leer('ld-clave-sugerida')) return;
    var ver = function () {
      if (!document.contains(caja)) return; estilo(); caja.setAttribute('data-i18n-partes', '');
      caja.innerHTML = '<div><div class="rf2-cta-title">Usa la IA con tu propio cupo</div><p class="rf2-cta-text">Con una clave gratuita de Groq no dependes del crédito que compartimos entre todos.</p></div><div class="lk-ac" style="margin:0"><button type="button" class="rf2-btn rf2-btn--primary" data-rf-nav="mi-clave">Ver cómo</button><button type="button" class="rf2-btn" data-c="no">Ahora no</button></div>'; caja.style.display = '';
      caja.querySelector('[data-c=no]').addEventListener('click', function () { anotar('ld-clave-sugerida', '1'); caja.style.display = 'none'; });
    };
    if (!token()) return ver();
    pedir('GET').then(function (e) { guardada(e.configured); if (e.disponible && !e.configured) ver(); }).catch(function () {});
  }
  window.LDClavePropia = { montar: montar, sugerir: sugerir, guiar: guiar, _avisar: avisar };
})();

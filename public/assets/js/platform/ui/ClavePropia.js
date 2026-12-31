/* ============================================================
   LDClavePropia · usar la IA con la propia clave gratuita de Groq. Una sola pieza para todo el sitio:
     montar(caja)       la pestaña «Mi clave de IA» de Rey Filósofo
     credito(caja)      la barra con lo que queda hoy en la cuenta de Groq de la persona, en Inicio
     sugerir(caja)      tarjeta breve en el inicio, para quien no la tiene
     guiar(opciones)    la guía de tres pasos, en cualquier página
   Además escucha las respuestas de /api/:
     - si se acabó el crédito, deja la solicitud en espera, ofrece la guía y, al guardar la clave, la repite: el módulo
       sigue donde estaba, con el mismo texto y sin saber nada de esto;
     - si respondió un modelo más simple por falta de cupo, o la cuenta de Groq de la persona no pudo, lo dice sin interrumpir.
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
      '.lk-img{box-sizing:border-box;display:block;width:100%;height:auto;margin:0 0 14px;border:1px solid var(--ld-border,#ccc);background:#fff}' +
      '.lk-l{margin:0;padding-left:22px}.lk-l li{margin:0 0 8px}.lk-l li::marker{font-weight:800}.lk .lk-pie{position:sticky;bottom:-24px;margin:0 -20px -24px;padding:12px 20px 20px;background:var(--ld-bg,#fff);border-top:1px solid var(--ld-border,#ccc)}.lk label{display:block;margin:0 0 6px;font-weight:600;font-size:16px}' +
      '.lk-q{margin:0 0 12px}.lk-q summary{min-height:44px;display:flex;align-items:center;font-weight:600;text-decoration:underline;text-underline-offset:4px;cursor:pointer}' +
      '.lk-ac{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 0}' +
      '.lk-b{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:10px 20px;border:2px solid var(--ld-text,#15161b);background:transparent;color:var(--ld-text,#15161b);font:600 17px/1.25 var(--ld-ui,system-ui,sans-serif);text-decoration:none;cursor:pointer}' +
      '.lk-b--1{background:var(--ld-accent,#15161b);border-color:var(--ld-accent,#15161b);color:var(--ld-on-accent,#fff)}.lk-b:focus-visible,.lk input:focus-visible{outline:3px solid var(--ld-focus,#2a5bd7);outline-offset:2px}.lk-b[disabled]{opacity:.55;cursor:default}' +
      '.lk-in{box-sizing:border-box;width:100%;min-height:48px;padding:10px 12px;border:2px solid var(--ld-text,#15161b);border-radius:0;background:var(--ld-bg,#fff);color:inherit;font:400 17px/1.3 var(--ld-ui,system-ui)}' +
      '.lk .lk-m,.lk-pest .lk-m{min-height:1.5em;margin:12px 0;font-weight:600}.lk-ch{font-size:15px;color:var(--ld-muted,inherit)}' +
      '.lk-aviso{position:fixed;z-index:9990;left:12px;right:88px;bottom:14px;max-width:440px;box-sizing:border-box;padding:14px 16px;border:2px solid var(--ld-text,#15161b);background:var(--ld-bg,#fff);color:var(--ld-text,#15161b);font:400 16px/1.45 var(--ld-ui,system-ui,sans-serif)}.lk-aviso p{margin:0 0 8px}.lk-aviso .lk-ac{margin:0}.lk-aviso .lk-b{min-height:44px;padding:8px 14px;font-size:16px}' +
      '.lk-figs{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:18px;margin:14px 0 6px}.lk-figs figure{display:flex;flex-direction:column;justify-content:flex-end;margin:0;max-width:340px}.lk-figs figcaption{margin:0 0 8px;font:500 16px/1.4 var(--ld-ui,system-ui)!important;color:var(--ld-text,#15161b)!important}.lk-figs .lk-img{margin:0}' +
      '#viewContent .lk-queda{margin:0 0 10px;font:800 20px/1.2 var(--ld-ti,system-ui);color:var(--ld-text,#15161b)}.lk-barra{height:16px;margin:0 0 10px;background:var(--ld-track,#ddd)}.lk-barra span{display:block;height:100%;background:var(--ld-accent,#15161b)}' +
      '.lk-pest li .lk-ac{margin:16px 0 4px}.lk-pest .lk-m:empty{display:none}#viewContent .lk-pest .rf2-auth .rf2-small{margin:14px 0 0!important}#viewContent .lk-pest .rf-next :is(h2,p,span,strong){color:var(--ld-blanco,#fff)!important}';
    document.head.appendChild(e);
  }

  /* ---------- la guía ---------- */
  // Dibujos propios de las ventanas de Groq y Google, con datos inventados: /assets/clave/groq-N.webp. Nunca subir una captura real.
  // Cada paso: título, explicación y sus pantallas [número, qué hacer en ella, alto sobre 440 de ancho].
  var PASOS = [
    ['Entra a Groq con tu cuenta de Google.', 'Se abre en otra pestaña y no pide tarjeta.', [[1, 'Toca «Continue with Google».', 410], [2, 'Elige tu cuenta.', 410], [3, 'Toca «Continuar».', 410]]],
    ['Toca «Create API Key».', '', [[4, '', 330]]],
    ['Ponle un nombre a tu clave.', 'Cualquiera sirve.', [[5, 'Escríbelo y, si aparece, marca «Verifique que es un ser humano».', 466], [6, 'Toca «Submit».', 466]]],
    ['Toca «Copy».', 'La clave empieza con gsk_. Groq la muestra una sola vez.', [[7, '', 330]]]
  ];
  function pasos(clase, primero, ultimo) {
    return '<ol class="' + clase + '">' + PASOS.map(function (p, k) {
      return '<li><strong>' + p[0] + '</strong> ' + (p[1] ? '<span>' + p[1] + '</span>' : '') + (k ? '' : primero) + '<div class="lk-figs">' + p[2].map(function (f) {
        return '<figure>' + (f[1] ? '<figcaption>' + f[1] + '</figcaption>' : '') + '<img class="lk-img" src="/assets/clave/groq-' + f[0] + '.webp?v=2" width="440" height="' + f[2] + '" alt="' + (f[1] ? '' : p[0]) + '" loading="lazy"></figure>';
      }).join('') + '</div></li>';
    }).join('') + ultimo + '</ol>';
  }
  var PEGA = !!(navigator.clipboard && navigator.clipboard.readText);
  function campo(id) { return '<label for="' + id + '">Tu clave de Groq</label><input class="lk-in" id="' + id + '" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="gsk_…" data-no-i18n>'; }
  function boton(clase) { return '<button type="button" class="' + clase + '" data-lk="guardar">' + (PEGA ? 'Pegar y guardar' : 'Guardar') + '</button>'; }
  // Un solo botón: con el campo vacío pega lo copiado; con texto, lo guarda. Sin sesión, la pide y guarda al volver.
  function conectar(caja, desde, listo) {
    var c = caja.querySelector('.lk-in'), b = caja.querySelector('[data-lk=guardar]'), m = caja.querySelector('.lk-m'), ocupado = false;
    function rotulo() { b.textContent = PEGA && !c.value ? 'Pegar y guardar' : 'Guardar'; }
    function guardar() {
      var v = c.value.trim(); if (ocupado) return; if (!v) { c.focus(); return; }
      if (!token()) { m.textContent = 'Inicia sesión y la guardamos en tu cuenta.'; pedirSesion(function (entro) { if (entro) guardar(); else m.textContent = 'Para guardar tu clave necesitas iniciar sesión.'; }); return; }
      ocupado = b.disabled = true; m.textContent = 'Comprobando…';
      pedir('PUT', { clave: v }).then(function (j) { guardada(true); c.value = ''; listo(j, desde() ? Math.round((Date.now() - desde()) / 1000) : 0); }, function (e) { ocupado = b.disabled = false; m.textContent = e.message; });
    }
    c.addEventListener('input', rotulo);
    c.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); guardar(); } });
    c.addEventListener('paste', function () { setTimeout(function () { rotulo(); if (/^\s*(gsk_|xai-)\S{10,}\s*$/.test(c.value)) guardar(); }, 0); });
    b.addEventListener('click', function () {
      if (c.value || !PEGA) return guardar();
      navigator.clipboard.readText().then(function (t) {
        t = String(t || '').trim(); if (!/^(gsk_|xai-)/.test(t)) { m.textContent = 'Lo que copiaste no parece una clave de Groq. Cópiala de nuevo: empieza con gsk_.'; c.focus(); return; }
        c.value = t; rotulo(); guardar();
      }, function () { m.textContent = 'Mantén presionado el campo y elige «Pegar».'; c.focus(); });
    });
  }
  // Abre el inicio de sesión del sitio y avisa si la persona entró o lo cerró.
  function pedirSesion(fin) {
    var b = document.querySelector('#ld-header-auth #authButton'), nada = 0; if (!b) { fin(false); return null; }
    setTimeout(function () { b.click(); var h = document.getElementById('ld-header-auth'); if (h && h.scrollIntoView) h.scrollIntoView({ block: 'nearest' }); }, 0);
    var reloj = setInterval(function () {
      if (token()) { clearInterval(reloj); return fin(true); }
      var p = document.querySelector('#ld-header-auth .auth-panel'); nada = p && !p.hidden ? 0 : nada + 1; if (nada > 5) { clearInterval(reloj); fin(false); }
    }, 700);
    return reloj;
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
        poner('<h2>' + x[0] + '</h2><p>' + x[1] + '</p>' + (o.sesion && caso === 'persona' ? '' : '<details class="lk-q"><summary>¿Qué es esa clave?</summary><p>Es como abrir una cuenta gratis en ChatGPT. Ahí conversas tú con la inteligencia artificial; aquí la plataforma conversa con ella por ti.</p><p>No es tu contraseña: no abre tu correo ni tu banco. La guardamos cifrada, no se la mostramos a nadie y la borras cuando quieras.</p></details><p class="lk-ch">Es gratis y no pide tarjeta. Entras con tu cuenta de Google, creas la clave y la pegas aquí.</p>') +
          '<div class="lk-ac">' + (caso === 'llena' ? '<button type="button" class="lk-b lk-b--1" data-lk="otra">Reintentar</button>' : '') +
          (o.sesion && caso === 'persona' ? '<button type="button" class="lk-b lk-b--1" data-lk="seguir">Iniciar sesión</button>' : '<button type="button" class="lk-b' + (caso === 'llena' ? '' : ' lk-b--1') + '" data-lk="seguir">Seguir con mi clave</button>') +
          '<button type="button" class="lk-b" data-lk="no">' + (caso === 'llena' || caso === 'propia' || caso === 'clave' ? 'Ahora no' : 'Volver mañana') + '</button></div>');
        toca('otra', function () { cerrar('reintentar'); }); toca('no', function () { cerrar('no'); }); toca('seguir', function () { token() ? paso(1) : sesion(); });
      }
      // La ventana de inicio de sesión del sitio queda debajo de esta y de la de espera: se apartan mientras tanto.
      function sesion() {
        var esperas = [].slice.call(document.querySelectorAll('.ld-esp-fondo')); function apartar(si) { f.hidden = si; f.style.display = si ? 'none' : ''; esperas.forEach(function (e) { e.style.display = si ? 'none' : ''; }); }
        apartar(true);
        reloj = pedirSesion(function (entro) {
          apartar(false); if (!entro) return inicio(); if (o.sesion && caso === 'persona') return cerrar('sesion');
          pedir('GET').then(function (e) { guardada(e.configured); e.configured ? cerrar('lista') : paso(1); }, function () { paso(1); });
        });
      }
      // Dos pantallas: qué hacer en Groq, que se lee antes de salir, y pegar la clave al volver.
      function paso(n) {
        var ir = '" href="' + GROQ + '" target="_blank" rel="noopener noreferrer">';
        poner(n === 1 ? '<h2>Saca tu clave en Groq</h2>' + pasos('lk-l', '', '<li><strong>Vuelve aquí y pégala.</strong></li>') + '<p class="lk-ch">Es Groq, con q. Pide tener 18 años o más.</p><div class="lk-ac lk-pie"><a class="lk-b lk-b--1" data-lk="abrir' + ir + 'Abrir Groq</a><button type="button" class="lk-b" data-lk="tengo">Ya la tengo</button></div>'
          : '<h2>Pega tu clave</h2>' + campo('lkClave') + '<div class="lk-ac">' + boton('lk-b lk-b--1') + '</div><p class="lk-m" role="status"></p><p class="lk-ch">Se guarda cifrada. Tus textos pasarán por tu cuenta de Groq. Puedes borrarla cuando quieras.</p><div class="lk-ac"><a class="lk-b' + ir + 'Volver a Groq</a><button type="button" class="lk-b" data-lk="atras">Ver los pasos</button></div>');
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
    else if (/falla=minuto/.test(x)) avisar('minuto', 'Tu cuenta de Groq llegó a su límite por minuto, no al del día. Por un momento usamos el crédito de LogoDemocracy.');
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

  /* ---------- cuánto queda hoy ---------- */
  // Redondeado hacia abajo de 5 en 5: el dato es aproximado y no debe prometer de más.
  function barra(u) {
    var cab = '<h2 class="rf2-h2">Tu crédito de IA de hoy</h2>';
    if (!u) return cab + '<p>Haz una consulta en cualquier módulo y aquí verás cuánto te queda.</p>';
    var q = u.queda >= 100 ? 100 : Math.floor(u.queda / 5) * 5, d = new Date(u.at), hoy = d.toDateString() === new Date().toDateString(), len = document.documentElement.lang || 'es';
    var hora = hoy ? d.toLocaleTimeString(len, { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString(len, { day: 'numeric', month: 'long' });
    return cab + '<p class="lk-queda">' + (u.queda < 1 ? 'Se acabó por ahora' : u.queda >= 100 ? 'Lo tienes completo' : q < 5 ? 'Te queda menos de 5 %' : 'Te queda cerca de ' + q + ' %') + '</p>' +
      '<div class="lk-barra" role="meter" aria-label="Crédito que te queda" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + q + '"><span style="width:' + (u.queda < 1 ? 0 : Math.max(3, q)) + '%"></span></div>' +
      '<p class="rf2-small"><span>Aproximado, según tu última consulta:</span> <span data-no-i18n>' + esc(hora) + '</span>.' + (u.queda < 1 ? ' <span>Mientras se renueva, sigues con el crédito de LogoDemocracy.</span>' : u.queda < 20 ? ' <span>Si se acaba, sigues con el crédito de LogoDemocracy.</span>' : '') + '</p>';
  }
  function credito(caja) {
    if (!caja || !token()) return;
    pedir('GET').then(function (e) {
      guardada(e.configured); if (!e.configured || !document.contains(caja)) return;
      estilo(); caja.setAttribute('data-i18n-partes', ''); caja.innerHTML = barra(e.uso) + '<button type="button" class="rf2-link" data-rf-nav="mi-clave">Ver mi clave de IA</button>'; caja.style.display = '';
    }).catch(function () {});
  }

  /* ---------- la pestaña de Rey Filósofo ---------- */
  function montar(caja, aviso) {
    if (!caja) return; estilo(); caja.setAttribute('data-i18n-partes', ''); caja.classList.add('lk-pest');
    var t = token(), t0 = 0;
    var forma = '<div class="rf2-auth" id="rfClaveForma"><div class="rf2-form"><div class="rf2-field">' + campo('rfClave') + '</div>' + boton('rf2-btn rf2-btn--primary rf2-btn--block') + '</div><p class="lk-m" role="status"></p><p class="rf2-small">Se guarda cifrada y la borras cuando quieras. Tus textos pasarán por tu cuenta de Groq.</p></div>';
    (t ? pedir('GET').catch(function () { return { disponible: false }; }) : Promise.resolve({ disponible: true })).then(function (e) {
      if (t) guardada(e.configured);
      if (!e.disponible) { caja.innerHTML = '<div class="rf2-note"><strong>No pudimos abrir esta opción ahora.</strong> Intenta de nuevo en unos minutos.</div>'; return; }
      caja.innerHTML = (e.configured
        ? '<section class="rf-next"><div class="rf-next-label">Clave activa</div><h2 class="rf-next-title"><span>Termina en</span> <span data-no-i18n>' + esc(e.lastFour) + '</span></h2><p class="rf-next-text">' + (aviso ? '<strong>' + aviso + '</strong> ' : '') + '<span>Ya usas tu propio cupo en Sophia, Logos, Clío, «¿En qué se parece?», el tutor y los cursos. Si se agota, seguimos con el crédito de LogoDemocracy.</span></p><div class="rf2-actions"><button type="button" class="rf2-btn rf2-btn--primary" data-c="cambiar">Cambiar la clave</button><button type="button" class="rf2-btn" data-c="borrar">Borrar la clave</button></div><p class="lk-m rf-next-text" data-c-msg role="status"></p></section><section class="rf2-section">' + barra(e.uso) + '</section><div data-c-cambio hidden style="margin-top:32px">' + forma + '</div>'
        : (aviso ? '<div class="rf2-note" role="status" style="margin:0 0 24px">' + aviso + '</div>' : '') + forma) +
        '<section class="rf2-section"><h2 class="rf2-h2">' + (e.configured ? 'Cómo sacar una clave nueva' : '¿No tienes clave? Sácala gratis') + '</h2>' +
        pasos('rf-flow', '<div class="lk-ac"><a class="rf2-btn rf2-btn--primary" data-c="abrir" href="' + GROQ + '" target="_blank" rel="noopener noreferrer">Abrir Groq</a></div>', '<li><strong>Vuelve aquí y pégala.</strong> <span>La comprobamos al momento.</span><div class="lk-ac"><button type="button" class="rf2-btn" data-c="campo">Ir a pegarla</button></div></li>') + '</section>' +
        '<section class="rf2-section"><h2 class="rf2-h2">Qué ganas</h2><ul class="rf2-list"><li>Sigues usando la IA cuando a LogoDemocracy se le acaba el crédito del día.</li><li>Es menos probable que te responda un modelo de IA más simple.</li><li>Dejas más crédito para quienes no pueden sacar una clave.</li></ul></section>' +
        '<details class="rf2-more"><summary>Saber más</summary><p><strong>Groq, con q.</strong> <span>Grok, con k, es otra IA y sus claves no sirven aquí.</span></p><p><strong>Ágora no la usa.</strong> <span>Sus mensajes también son de otra persona, así que nunca pasan por tu cuenta.</span></p><p><strong>Una sola cuenta.</strong> <span>Groq no permite abrir varias cuentas para saltarse su límite diario y puede suspenderlas. Usa solo la tuya.</span></p><p><strong>Edad.</strong> <span>Groq pide tener 18 años o más.</span></p></details>';
      var b = function (q, fn) { var x = caja.querySelector('[data-c=' + q + ']'); if (x) x.addEventListener('click', function () { fn(x); }); };
      var ver = function () { var z = caja.querySelector('[data-c-cambio]'); if (z) z.hidden = false; var i = caja.querySelector('#rfClave'); i.scrollIntoView({ block: 'center' }); i.focus({ preventScroll: true }); };
      conectar(caja.querySelector('#rfClaveForma'), function () { return t0; }, function (j, s) { montar(caja, s > 5 && s < 900 ? 'Listo. Te tomó ' + s + ' segundos.' : 'Listo, tu clave funciona.'); caja.scrollIntoView({ block: 'center' }); });
      b('abrir', function () { t0 = Date.now(); }); b('campo', ver); b('cambiar', ver);
      b('borrar', function (x) { x.disabled = true; pedir('DELETE').then(function () { guardada(false); montar(caja, 'Clave borrada.'); }, function (er) { x.disabled = false; caja.querySelector('[data-c-msg]').textContent = er.message; }); });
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
  window.LDClavePropia = { montar: montar, sugerir: sugerir, credito: credito, guiar: guiar, _avisar: avisar };
})();

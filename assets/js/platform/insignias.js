/* LogoDemocracy · Insignias
 * Recordatorios de logros en cada módulo. Un mismo catálogo para toda la plataforma:
 *   - las que salen de la evidencia guardada en el servidor (Academia, Rey Filósofo,
 *     Principia, ¿En qué se parece?) se piden a /api/reyfilosofo/aprendizaje/insignias;
 *   - las de módulos que aún no guardan evidencia (Logos, Sophia, Clío, Ágora) y las de
 *     cada capítulo de Principia se ganan en este navegador.
 * API: LDInsignias.catalogo, .otorgar(id), .ganadas() → Promise<{id: fecha}>
 * Se carga solo desde RFTutorDock.js (presente en todos los módulos).
 */
(function () {
  'use strict';
  if (window.LDInsignias) return;

  var LS = 'ld-insignias';          // { id: 'AAAA-MM-DD' } ganadas en este navegador
  var LS_VISTAS = 'ld-insignias-vistas';
  var LS_CUENTA = 'ld-insignias-cuentas';

  function ins(id, nombre, como, origen) { return { id: id, nombre: nombre, como: como, origen: origen || 'servidor' }; }
  function cap(id, quien, tema) { return ins('principia-cap-' + id, 'Insignia de ' + quien, 'Dominar el capítulo «' + tema + '».', 'local'); }

  var CATALOGO = [
    { id: 'perfil', nombre: 'Rey Filósofo', url: '/pages/rey-filosofo.html', insignias: [
      ins('perfil-intuicion', 'Primera intuición', 'Hacer los cinco microtests del punto de partida.'),
      ins('perfil-discute', 'Le discutiste a tu perfil', 'Marcar una observación de tu perfil que no te representa.')
    ] },
    { id: 'academia', nombre: 'Academia', url: '/pages/archive-template.html', insignias: [
      ins('academia-primera-idea', 'Primera idea propia', 'Explicar con tus palabras la idea de un texto y lograrlo.'),
      ins('academia-por-tu-cuenta', 'Por tu cuenta', 'Explicar bien una idea sin pedir pistas ni ayuda al tutor.'),
      ins('academia-cinco-lecturas', 'Cinco lecturas comprendidas', 'Comprender cinco documentos distintos.'),
      ins('academia-curiosa', 'Mente curiosa', 'Hacerle diez preguntas al Rey Filósofo mientras lees.'),
      ins('academia-largo-aliento', 'Lector de largo aliento', 'Leer una hora en total en los libros completos.'),
      ins('academia-libro-terminado', 'Libro terminado', 'Llegar al final de un libro completo.'),
      ins('academia-lo-que-me-quedo', 'Lo que me quedó', 'Escribir tres veces qué te quedó al terminar un capítulo.'),
      ins('academia-en-familia', 'Lectura en familia', 'Abrir tres cuentos distintos en «Leer con tus hijos».')
    ] },
    { id: 'principia', nombre: 'Principia Matemática', url: '/pages/principia.html', insignias: [
      ins('principia-punto-de-partida', 'Punto de partida', 'Hacer el diagnóstico de cinco ejercicios.'),
      ins('principia-diez', 'Diez resueltos', 'Resolver diez ejercicios.'),
      ins('principia-sin-pistas', 'Sin pistas', 'Resolver cinco ejercicios sin pedir pistas.'),
      ins('principia-en-voz-alta', 'En voz alta', 'Explicar tres veces cómo resolviste un ejercicio.'),
      ins('principia-historia-numeros', 'Del hueso al cálculo', 'Completar las seis etapas de la Historia de los números.', 'local'),
      ins('principia-cap-aquiles', 'Insignia de Aquiles', 'Resolver cinco ejercicios seguidos sin error.', 'local'),
      cap('numeros', 'Brahmagupta', 'Números con signo y fracciones'),
      ins('principia-cap-potencias', 'Insignia del Contador de Arena', 'Dominar el capítulo «Potencias y orden».', 'local'),
      cap('lenguaje', 'Recorde', 'El lenguaje'),
      cap('funciones', 'Descartes', 'Funciones'),
      cap('pendiente', 'Oresme', 'Razón de cambio'),
      cap('limites', 'Arquímedes', 'Límites'),
      cap('derivada', 'Leibniz', 'La derivada'),
      cap('reglas', 'L\u2019Hôpital', 'Reglas para derivar'),
      cap('optimizar', 'Kepler', 'Optimizar'),
      cap('integral', 'Riemann', 'La integral'),
      cap('fundamental', 'Newton y Leibniz', 'El teorema fundamental')
    ] },
    { id: 'parecido', nombre: '¿En qué se parece?', url: '/pages/en-que-se-parece.html', insignias: [
      ins('parecido-primera', 'Primera comparación', 'Comparar dos ideas por primera vez.'),
      ins('parecido-pauta', 'La pauta que conecta', 'Llegar, en tu formulación final, a lo que conecta a las dos ideas.'),
      ins('parecido-cinco', 'Cinco comparaciones', 'Hacer cinco comparaciones.')
    ] },
    { id: 'logos', nombre: 'Logos', url: '/pages/logos.html', insignias: [
      ins('logos-primero', 'Primer desacuerdo mapeado', 'Analizar un desacuerdo entre dos posiciones.', 'local'),
      ins('logos-tres', 'Tres desacuerdos', 'Analizar tres desacuerdos.', 'local')
    ] },
    { id: 'sophia', nombre: 'Sophia', url: '/pages/sophia.html', insignias: [
      ins('sophia-primero', 'Primer razonamiento examinado', 'Examinar un texto con Sophia.', 'local'),
      ins('sophia-tres', 'Tres razonamientos', 'Examinar tres textos con Sophia.', 'local')
    ] },
    { id: 'clio', nombre: 'Clío', url: '/pages/clio.html', insignias: [
      ins('clio-primera', 'Primera investigación', 'Empezar una investigación, rápida o a fondo.', 'local'),
      ins('clio-fuente-dura', 'Fuente dura', 'Apoyar una investigación en dos o más documentos oficiales.'),
      ins('clio-otra-version', 'La otra versión', 'Incluir lo que responde la parte señalada, o un hecho en contra de tu hipótesis.'),
      ins('clio-cambie', 'Cambié de opinión', 'Corregir tu conclusión después de un aviso de Clío, hasta que calce con tus piezas.'),
      ins('clio-no-se', 'Dije lo que no sé', 'Escribir en tu conclusión qué falta por saber.'),
      ins('clio-completa', 'Puzzle completo', 'Responder todas las preguntas, sin nada en tu conclusión que tus piezas no digan.'),
      ins('clio-enviada', 'Investigación compartida', 'Enviar una investigación a revisión para publicarla.', 'local')
    ] },
    { id: 'agora', nombre: 'Ágora', url: '/pages/agora.html', insignias: [
      ins('agora-valores', 'Tus valores a la vista', 'Responder el cuestionario de valores de Ágora.', 'local'),
      ins('agora-primera-voz', 'Primera conversación', 'Escribir tu primer mensaje en una conversación con otra persona.', 'local'),
      ins('agora-acuerdo', 'Algo en común', 'Llegar a un acuerdo en una conversación con alguien que piensa distinto.', 'local')
    ] }
  ];
  var POR_ID = {};
  CATALOGO.forEach(function (m) { m.insignias.forEach(function (i) { i.modulo = m.id; POR_ID[i.id] = i; }); });

  // Función nueva «rf-crecimiento»: estas se agregan al catálogo solo si está activa en el panel de control.
  var CONVERSAR = { id: 'conversar', nombre: 'Conversar para pensar', url: '/pages/archive-template.html', insignias: [
    ins('conversa-tres-textos', 'Tres conversaciones', 'Conversar con el tutor sobre tres textos distintos.'),
    ins('conversa-insistir', 'Lo intentaste otra vez', 'Lograr explicar una idea que al comienzo no te resultó.'),
    ins('conversa-menos-ayuda', 'Con menos ayuda', 'Explicar una idea con menos ayuda que en una conversación anterior.'),
    ins('conversa-volver', 'Volviste a la idea', 'Retomar otro día una conversación sobre el mismo texto.'),
    ins('conversa-segunda-vuelta', 'Te volviste a mirar', 'Responder una segunda vuelta de microtests.')
  ] };
  var listo = (window.LDModulos ? LDModulos.listo : Promise.resolve()).then(function () {
    if (!window.LDModulos || !LDModulos.activo('rf-crecimiento')) return;
    CATALOGO.splice(1, 0, CONVERSAR);
    CONVERSAR.insignias.forEach(function (i) { i.modulo = CONVERSAR.id; POR_ID[i.id] = i; });
  });

  function leer(k) { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
  function escribir(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin espacio */ } }
  function hoy() { return new Date().toISOString().slice(0, 10); }

  // ───────── Aviso «Nueva insignia» ─────────
  var cola = [], mostrando = false;
  function estilos() {
    if (document.getElementById('ld-ins-css')) return;
    var s = document.createElement('style');
    s.id = 'ld-ins-css';
    s.textContent =
      '.ld-ins-toast{position:fixed;left:16px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:10002;display:flex;align-items:center;gap:12px;' +
      'max-width:min(360px,calc(100vw - 110px));padding:12px 16px;border-radius:14px;background:var(--ld-card,#fff);color:var(--ld-text,#222);' +
      'border:1px solid var(--ld-border,#ddd);box-shadow:0 10px 30px rgba(0,0,0,.2);font:14px/1.35 Inter,system-ui,sans-serif;animation:ld-ins-in .25s ease-out}' +
      '.ld-ins-toast p{margin:0}.ld-ins-n{font-size:15px;font-weight:700}.ld-ins-s{font-size:12.5px;color:var(--ld-muted,#666)}' +
      '.ld-ins-toast a{color:var(--ld-accent,#1f7a3f);font-weight:600;text-decoration:none}' +
      '@keyframes ld-ins-in{from{transform:translateY(16px);opacity:0}to{transform:none;opacity:1}}' +
      // En el teléfono va arriba: abajo tapaba el botón de guardar.
      '@media (max-width:700px){.ld-ins-toast{top:calc(10px + env(safe-area-inset-top));bottom:auto;left:10px;right:10px;max-width:none}}' +
      '@media (prefers-reduced-motion:reduce){.ld-ins-toast{animation:none}}';
    document.head.appendChild(s);
  }
  function medalla(on) {
    return '<svg width="38" height="38" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="' + (on ? 'var(--ld-accent,#1f7a3f)' : 'var(--ld-surface,#eee)') +
      '" stroke="var(--ld-border,#ccc)"/><path d="M20 10l2.9 6 6.6.9-4.8 4.6 1.2 6.5L20 25l-5.9 3 1.2-6.5-4.8-4.6 6.6-.9z" fill="' + (on ? 'var(--ld-on-accent,#fff)' : 'var(--ld-muted,#999)') + '"/></svg>';
  }
  function avisar(id) {
    var i = POR_ID[id];
    if (!i) return;
    cola.push(i);
    if (!mostrando) siguiente();
  }
  function siguiente() {
    var i = cola.shift();
    if (!i || !document.body) { mostrando = false; return; }
    mostrando = true;
    estilos();
    var el = document.createElement('div');
    el.className = 'ld-ins-toast';
    el.setAttribute('role', 'status');
    el.innerHTML = medalla(true) + '<div><p class="ld-ins-s">Nueva insignia</p><p class="ld-ins-n">' + i.nombre + '</p>' +
      '<a href="/pages/rey-filosofo.html#insignias">Ver mi progreso</a></div>';
    document.body.appendChild(el);
    var listo = false, fin = function () { if (listo) return; listo = true; el.remove(); siguiente(); }; el.onclick = fin; setTimeout(fin, 5200);
  }

  // ───────── Otorgar en el navegador ─────────
  function otorgar(id, silencioso) {
    if (!POR_ID[id]) return false;
    var g = leer(LS);
    if (g[id]) return false;
    g[id] = hoy();
    escribir(LS, g);
    var v = leer(LS_VISTAS); v[id] = true; escribir(LS_VISTAS, v);
    if (!silencioso) avisar(id);
    return true;
  }
  function contar(clave, metas) {
    var c = leer(LS_CUENTA);
    c[clave] = (c[clave] || 0) + 1;
    escribir(LS_CUENTA, c);
    Object.keys(metas).forEach(function (n) { if (c[clave] >= +n) otorgar(metas[n]); });
  }

  // ───────── Del servidor ─────────
  function identidad() {
    var out = { sid: null, token: null };
    try { if (window.LDIdentityProvider) { out.sid = LDIdentityProvider.getSessionId && LDIdentityProvider.getSessionId(); out.token = LDIdentityProvider.getToken && LDIdentityProvider.getToken(); } } catch (e) { /* invitado */ }
    return out;
  }
  var cacheServidor = null;
  function delServidor() {
    if (cacheServidor) return cacheServidor;
    var id = identidad();
    if (!id.sid && !id.token) return Promise.resolve({});
    var h = { Accept: 'application/json' };
    if (id.token) h.Authorization = 'Bearer ' + id.token;
    cacheServidor = fetch('/api/reyfilosofo/aprendizaje/insignias' + (id.sid ? '?sessionId=' + encodeURIComponent(id.sid) : ''), { headers: h })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (d) { return (d && d.ganadas) || {}; })
      .catch(function () { cacheServidor = null; return {}; });
    return cacheServidor;
  }
  function ganadas() {
    return listo.then(delServidor).then(function (srv) {
      var todo = Object.assign({}, srv, leer(LS));
      return todo;
    });
  }
  // Aviso de las insignias del servidor que la persona aún no ha visto.
  function revisarNuevas() {
    listo.then(delServidor).then(function (srv) {
      var v = leer(LS_VISTAS), primera = !Object.keys(v).length;
      Object.keys(srv).forEach(function (id) {
        if (v[id]) return;
        v[id] = true;
        if (!primera) avisar(id);   // la primera vez se marcan sin avisos en cadena
      });
      escribir(LS_VISTAS, v);
    });
  }

  // ───────── Principia: sus insignias de capítulo viven en su propio estado ─────────
  function sincronizarPrincipia() {
    var s;
    try { s = JSON.parse(localStorage.getItem('ld_principia_v1') || 'null'); } catch (e) { s = null; }
    if (!s || !s.sellos) return;
    Object.keys(s.sellos).forEach(function (k) { if (s.sellos[k]) otorgar('principia-cap-' + k, true); });
  }

  // ───────── Módulos sin evidencia en el servidor: se observan sus llamadas ─────────
  var REGLAS_API = [
    { re: /\/api\/logos\/analizar(\?|$)/, metodo: 'POST', cuenta: 'logos', metas: { 1: 'logos-primero', 3: 'logos-tres' } },
    { re: /\/api\/sophia\/evaluate(\?|$)/, metodo: 'POST', cuenta: 'sophia', metas: { 1: 'sophia-primero', 3: 'sophia-tres' } },
    { re: /\/api\/clio\/investigaciones\/?(\?|$)/, metodo: 'POST', cuenta: 'clio-inv', metas: { 1: 'clio-primera' } },
    { re: /\/api\/clio\/investigaciones\/[^/]+\/enviar(\?|$)/, metodo: 'POST', cuenta: 'clio-env', metas: { 1: 'clio-enviada' } },
    { re: /\/api\/agora\/valores(\?|$)/, metodo: 'POST', cuenta: 'agora-val', metas: { 1: 'agora-valores' } },
    { re: /\/api\/agora\/conversaciones\/[^/]+\/mensajes(\?|$)/, metodo: 'POST', cuenta: 'agora-msg', metas: { 1: 'agora-primera-voz' } },
    { re: /\/api\/agora\/conversaciones\/[^/]+\/acuerdos(\?|$)/, metodo: 'POST', cuenta: 'agora-acu', metas: { 1: 'agora-acuerdo' } }
  ];
  function observarFetch() {
    if (window.__ldInsigniasFetch || typeof window.fetch !== 'function') return;
    window.__ldInsigniasFetch = true;
    var original = window.fetch;
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var metodo = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      var p = original.apply(this, arguments);
      var regla = null;
      for (var i = 0; i < REGLAS_API.length; i++) {
        if (REGLAS_API[i].metodo === metodo && REGLAS_API[i].re.test(url.split('#')[0])) { regla = REGLAS_API[i]; break; }
      }
      if (regla) p.then(function (r) { if (r && r.ok) contar(regla.cuenta, regla.metas); }).catch(function () { /* nada */ });
      return p;
    };
  }

  // Cuánto falta para una insignia que se gana por cantidad: { van, meta } o null si no se cuenta.
  function avance(id) {
    var c = leer(LS_CUENTA);
    for (var i = 0; i < REGLAS_API.length; i++) {
      for (var n in REGLAS_API[i].metas) if (REGLAS_API[i].metas[n] === id && +n > 1) return { van: Math.min(c[REGLAS_API[i].cuenta] || 0, +n), meta: +n };
    }
    return null;
  }

  window.LDInsignias = { avance: avance, catalogo: CATALOGO, porId: POR_ID, otorgar: otorgar, ganadas: ganadas, medalla: medalla, recargar: function () { cacheServidor = null; return ganadas(); }, revisar: function () { cacheServidor = null; revisarNuevas(); } };

  observarFetch();
  function arrancar() { sincronizarPrincipia(); setTimeout(revisarNuevas, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})();

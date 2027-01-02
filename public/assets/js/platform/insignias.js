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
    { id: 'juego', nombre: 'Juega a conocerte', url: '/pages/viaje.html', insignias: [
      ins('juego-historia', 'Primera historia', 'Terminar una historia.'),
      ins('juego-sin-ayuda', 'Con tus propios ojos', 'Resolver diez problemas al primer intento y sin ayuda.'),
      ins('juego-tropezar', 'Tropezar y seguir', 'Equivocarte y encontrar la salida tres veces.'),
      ins('juego-ya-no-cuesta', 'Lo que costaba ya no cuesta', 'Resolver sin ayuda, dos veces, un nivel donde antes te equivocaste.'),
      ins('juego-dos-historias', 'Dos historias', 'Terminar dos historias distintas.')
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
    { id: 'dialogo', nombre: 'Pensar los resultados', url: '/pages/sophia.html', insignias: [
      ins('dialogo-razon', 'Con tus razones', 'Decir si un resultado te convence, y por qué.'),
      ins('dialogo-supuesto', 'Viste lo que faltaba', 'Notar algo que un resultado da por hecho o deja fuera.'),
      ins('dialogo-vuelta', 'Volviste sin ayuda', 'Retomar una idea días después y pensarla por tu cuenta.')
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
  // Céfiro entra al catálogo cuando se abre al público (las cuentas administradoras lo ven antes).
  var CEFIRO = { id: 'cefiro', nombre: 'Céfiro', url: '/pages/cefiro.html', insignias: [ins('cefiro-dos-lados', 'Los dos lados', 'Apoyar una idea de paz en lo que trae la guerra y en lo que la ha frenado.')] };
  function sumar(donde, m) { CATALOGO.splice(donde, 0, m); m.insignias.forEach(function (i) { i.modulo = m.id; POR_ID[i.id] = i; }); }
  var listo = (window.LDModulos ? LDModulos.listo : Promise.resolve()).then(function () {
    if (!window.LDModulos) return;
    if (LDModulos.activo('cefiro')) sumar(CATALOGO.length - 1, CEFIRO);
    if (LDModulos.activo('rf-crecimiento')) sumar(3, CONVERSAR);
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
      '.ld-ins-toast .ld-med{flex:none;animation:ld-ins-med .7s .15s cubic-bezier(.3,1.6,.5,1) both}@keyframes ld-ins-med{from{transform:scale(.3) rotate(-40deg)}to{transform:none}}' +
      '@media (prefers-reduced-motion:reduce){.ld-ins-toast,.ld-ins-toast .ld-med{animation:none}}';
    document.head.appendChild(s);
  }
  // Cada insignia es una pieza de la hipótesis: su forma y su color dicen qué habilidad hace crecer.
  var RAMA = { juego: 'juego', perfil: 'juego', academia: 'leer', conversar: 'leer', parecido: 'comparar', principia: 'matematica', dialogo: 'dialogar', sophia: 'dialogar', logos: 'dialogar', clio: 'causas', cefiro: 'causas', agora: 'perspectiva' };
  var COLOR = { examinar: '#cbb8ff', estructurar: '#ffb08f', leer: '#bfe3f5', comparar: '#ffcb2b', matematica: '#b5e3c4', causas: '#9fdcd3', perspectiva: '#ffc4da', dialogar: '#dbe86a', juego: '#cbb8ff' };
  var SIGNO = {
    examinar: '<circle cx="18" cy="18" r="6.5"/><path d="M23 23l6 6"/>', estructurar: '<path d="M12 13h7v7h-7zM21 20h7v7h-7zM19 16.500h5.500V20M15.500 20v3.500H21"/>',
    leer: '<path d="M20 14c-3-2-6-2-9-1.500v13c3-.5 6-.5 9 1.500 3-2 6-2 9-1.500v-13C26 12 23 12 20 14zM20 14v13"/>', comparar: '<circle cx="16" cy="20" r="6.500"/><circle cx="24" cy="20" r="6.500"/>',
    matematica: '<path d="M26 13H14l7 7-7 7h12"/>', causas: '<circle cx="12.500" cy="20" r="3"/><path d="M16 20h9M22 16l4 4-4 4"/>', perspectiva: '<path d="M10.500 20c3-5 6-7 9.500-7s6.500 2 9.500 7c-3 5-6 7-9.500 7s-6.500-2-9.500-7z"/><circle cx="20" cy="20" r="3"/>', dialogar: '<path d="M11 13h12v8h-7l-3 3v-3h-2zM26 17h3v8h-2v3l-3-3h-5"/>', juego: '<path d="M16 13l11 7-11 7z"/>'
  };
  function medalla(on, rama) {
    var r = SIGNO[rama] ? rama : 'juego', c = on ? '#15161b' : 'var(--ld-muted,#767676)';
    return '<svg class="ld-med" width="52" height="52" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 2.500c5 0 7.500 2.500 11.500 5S37.500 14 37.500 20s-2 9-5.500 12.500S25 37.500 20 37.500s-9-1.500-12.500-5S2.500 25 2.500 20 4 11 7.500 7.500 15 2.500 20 2.500z" fill="' +
      (on ? COLOR[r] : 'none') + '" stroke="' + c + '" stroke-width="' + (on ? 1.6 : 1.3) + '"' + (on ? '' : ' stroke-dasharray="3 3"') + '/><g fill="none" stroke="' + c + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' + (on ? '' : ' opacity=".7"') + '>' + SIGNO[r] + '</g></svg>';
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
    var juego = i.modulo === 'juego';
    el.innerHTML = medalla(true, RAMA[i.modulo]) + '<div><p class="ld-ins-s">' + (juego ? 'Nueva insignia' : 'Una pieza nueva para tu hipótesis') + '</p><p class="ld-ins-n">' + i.nombre + '</p>' +
      '<a href="' + (juego ? '/pages/viaje.html?ver=progreso">Ver mi progreso' : '/pages/rey-filosofo.html#insignias">Ver cómo crece') + '</a></div>';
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
  var cacheServidor = null, AVANCES = {};
  function delServidor() {
    if (cacheServidor) return cacheServidor;
    var id = identidad();
    if (!id.sid && !id.token) return Promise.resolve({});
    var h = { Accept: 'application/json' };
    if (id.token) h.Authorization = 'Bearer ' + id.token;
    cacheServidor = fetch('/api/reyfilosofo/aprendizaje/insignias' + (id.sid ? '?sessionId=' + encodeURIComponent(id.sid) : ''), { headers: h })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (d) { AVANCES = (d && d.avances) || {}; return (d && d.ganadas) || {}; })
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
      v._ = true;   // este navegador ya revisó: la próxima insignia, aunque sea la primera, se celebra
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
    if (AVANCES[id]) return AVANCES[id];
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

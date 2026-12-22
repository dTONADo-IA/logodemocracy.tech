/* LogoDemocracy · Inicio: demostración del tutor.
 * Usa el mismo marcado que ReyFilosofoChat.js y AcademyCartero.js, y la misma hoja rf-tutor.css.
 * Si cambia el chat real, los estilos cambian aquí solos; el marcado se actualiza en panel().
 * No llama a la IA: es una conversación escrita a mano. */
(function () {
  'use strict';
  var root = document.getElementById('rey-filosofo-root');
  var demo = document.getElementById('ixDemo');
  var btn = document.getElementById('ixDemoBtn');
  if (!root || !demo || !btn) return;

  function T(s) { return window.LDI18N ? window.LDI18N.t(s) : s; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var FRAGMENTO = 'Al escribirla, la regla se separa de quien la cuenta: otros pueden leerla, compararla y discutirla.';
  var CHARLA = [
    { role: 'user', texto: '¿Por qué importa que se separe de quien la cuenta?' },
    { role: 'assistant', texto: 'Piensa en un juego donde solo una persona conoce las reglas. ¿Qué podría hacer esa persona cuando va perdiendo?' },
    { role: 'user', texto: 'Cambiarlas, y nadie podría reclamar.', modo: 'reformulacion' },
    { role: 'assistant', veredicto: true, texto: 'Esa es la idea. Si la regla está escrita, cualquiera puede mostrar que la cambiaron. Ahora mira a tu alrededor: ¿qué regla conoces que solo exista de palabra?' }
  ];
  // Cada estado es una pantalla real del tutor. ms: cuánto dura antes de pasar al siguiente.
  var PASOS = [
    { vista: 'doc', ms: 1600 },
    { vista: 'pregunta', escribe: CHARLA[0].texto, ms: 700 },
    { n: 1, piensa: true, ms: 1500 },
    { n: 2, ms: 4200 },
    { n: 2, reformula: true, escribe: CHARLA[2].texto, ms: 700 },
    { n: 3, piensa: true, ms: 1500 },
    { n: 4, ms: 0 }
  ];
  var quieto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var i = quieto ? PASOS.length - 1 : 0, letras = 0, reloj = null, andando = false, vistaPrevia = '';

  function mensaje(m) {
    var mio = m.role === 'user';
    return '<div style="margin-bottom:10px;display:flex;justify-content:' + (mio ? 'flex-end' : 'flex-start') + ';">' +
      '<div style="max-width:80%;padding:8px 12px;border-radius:10px;font-size:.82rem;line-height:1.45;background:var(--rf-' + (mio ? 'user' : 'assistant') + '-bg);color:var(--rf-' + (mio ? 'user' : 'assistant') + '-text);">' +
      (m.veredicto ? '<div style="font-size:.74rem;font-weight:600;margin-bottom:6px;opacity:.95;">' + T('✓ Lo lograste') + '</div>' : '') +
      '<div>' + esc(T(m.texto)) + '</div>' +
      (mio ? '' : '<div style="display:flex;margin-top:7px;"><span class="ix-t-btn">' + T('▶ Escuchar') + '</span></div>') +
      '</div></div>';
  }
  function chip(t, fuerte) { return '<span class="ix-t-chip' + (fuerte ? ' es-fuerte' : '') + '">' + T(t) + '</span>'; }
  function escalera(p) {
    var titulo, chips = '';
    if (p.piensa) return '';
    if (p.reformula) { titulo = 'Escribe abajo la idea con tus palabras. El tutor la comparará con el texto.'; chips = chip('✕ Mejor no'); }
    else if (p.n === 4) titulo = 'Puedes hacer otra pregunta sobre el texto.';
    else {
      titulo = '¿Cómo te ayudo ahora?';
      chips = chip('✍ Lo digo con mis palabras', true) + chip('💡 Una pista') + chip('🧩 Un ejemplo') + chip('🔁 Una comparación') + chip('🧭 La idea general');
    }
    return '<div class="ix-t-esc"><p>' + T(titulo) + '</p>' + (chips ? '<div>' + chips + '</div>' : '') + '</div>';
  }
  function panel(p) {
    var texto = p.escribe ? T(p.escribe).slice(0, letras) : '';
    if (p.vista === 'doc') return '<span class="rf-fab"><span class="rf-fab-q">?</span></span>';
    if (p.vista === 'pregunta') {
      return '<div class="rf-dock-panel ix-t-ask"><div class="ix-t-cab"><div><p class="ix-t-ceja">' + T('REY FILÓSOFO · TUTOR') + '</p><h3>' + T('Pregúntale al tutor') + '</h3></div><span class="ix-t-x">×</span></div>' +
        '<p class="ix-t-frh"><span>' + T('Fragmento elegido') + '</span><span class="ix-t-q">' + T('Quitar') + '</span></p><p class="ix-t-frag">' + esc(T(FRAGMENTO)) + '</p>' +
        '<p class="ix-t-lab">' + T('Tu pregunta') + '</p><div class="ix-t-area">' + (esc(texto) || '<i>' + T('¿Qué no te queda claro?') + '</i>') + '</div>' +
        '<div class="ix-t-acc"><span class="es-pri">' + T('Preguntar al tutor') + '</span><span>' + T('Cancelar') + '</span></div></div>';
    }
    var guia = p.piensa ? 'Esperando respuesta...' : (p.reformula ? 'Explica la idea con tus palabras...' : 'Escribe tu pregunta...');
    return '<div class="rf-dock-panel" id="rf-panel">' +
      '<div style="border-bottom:1px solid var(--rf-border);display:flex;justify-content:space-between;align-items:center;"><span>' +
        '<span class="rf-dock-avatar"><span class="rf-fab-ini">?</span></span><span class="rf-dock-name">' + T('Rey Filósofo') + '<small>' + T('tu tutor') + '</small></span></span>' +
        '<span class="ix-t-x">✕</span></div>' +
      '<div id="rf-messages" style="flex:1;overflow-y:auto;">' + CHARLA.slice(0, p.n).map(mensaje).join('') +
        (p.piensa ? '<div style="display:flex;"><div class="ix-t-piensa">' + T('Reflexionando...') + '</div></div>' : '') + '</div>' +
      escalera(p) +
      '<div style="border-top:1px solid var(--rf-border);display:flex;gap:8px;"><div class="ix-t-input">' + (esc(texto) || '<i>' + T(guia) + '</i>') + '</div>' +
        '<span class="ix-t-send">' + (p.piensa ? '...' : T('Enviar')) + '</span></div></div>';
  }
  function pintar() {
    var p = PASOS[i], vista = p.vista || 'chat';
    root.classList.toggle('entra', vista !== vistaPrevia);
    vistaPrevia = vista;
    root.innerHTML = panel(p);
    demo.setAttribute('data-vista', vista);
    var m = root.querySelector('#rf-messages');
    if (m) m.scrollTop = m.scrollHeight;
  }
  function boton() {
    btn.hidden = false;
    btn.textContent = andando ? T('Pausar') : (i === PASOS.length - 1 ? T('Ver de nuevo') : T('Continuar'));
  }
  function seguir() {
    clearTimeout(reloj);
    if (!andando) return;
    var p = PASOS[i], largo = p.escribe ? T(p.escribe).length : 0;
    if (letras < largo) { reloj = setTimeout(function () { letras++; pintar(); seguir(); }, 38); return; }
    if (i === PASOS.length - 1) { andando = false; boton(); return; }
    reloj = setTimeout(function () { i++; letras = 0; pintar(); seguir(); }, p.ms);
  }
  function andar(si) { andando = si; boton(); seguir(); }

  btn.addEventListener('click', function () {
    if (!andando && i === PASOS.length - 1) { i = 0; letras = 0; pintar(); }
    andar(!andando);
  });
  document.addEventListener('ld:langchange', function () { pintar(); boton(); });

  // Quien usa lector de pantalla recibe la conversación completa como texto.
  var guion = document.createElement('div');
  guion.className = 'ix-sr';
  guion.innerHTML = CHARLA.map(function (m) { return '<p>' + (m.role === 'user' ? 'Tú' : 'Rey Filósofo') + '</p><p>' + esc(m.texto) + '</p>'; }).join('');
  demo.appendChild(guion);
  root.setAttribute('aria-hidden', 'true');
  root.setAttribute('data-no-i18n', '');
  pintar(); boton();

  if (!quieto && 'IntersectionObserver' in window) {
    var visto = new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) { visto.disconnect(); andar(true); }
    }, { threshold: 0.35 });
    visto.observe(demo);
  }
})();

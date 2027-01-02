/* LogoDemocracy · El ciclo de aprendizaje, igual en todas las prótesis cognitivas (docs/contracts/rey-filosofo/ciclo-v1.md).
 *   1. Mientras la IA trabaja, la persona puede decir qué piensa (opcional): lo que logra por su cuenta.
 *   2. Llega el resultado, y una tarjeta la invita a pensarlo con el Rey Filósofo: lo que logra con ayuda.
 *   3. Días después, Rey Filósofo le propone retomarlo sin mirar.
 * No toca las páginas: mira las respuestas de cada módulo. El resultado queda en memoria, solo para dárselo al tutor si la persona conversa.
 * Lo carga RFTutorDock.js. */
(function () {
  'use strict';
  if (window.LDCiclo) return;
  var M = {
    sophia: { re: /\/api\/sophia\/evaluate(\?|$)/, antes: '¿Dónde crees que tu razonamiento es más débil?', despues: '¿Qué le discutirías a este análisis?',
      entrada: function (b) { return b.text; }, tema: function (b) { return b.text; } },
    logos: { re: /\/api\/logos\/analizar(\?|$)/, antes: '¿Qué diría cada lado en su mejor versión?', despues: '¿Qué da por hecho cada postura?',
      entrada: function (b) { return ['a', 'b'].map(function (l) { return 'Posición ' + l.toUpperCase() + ': ' + JSON.stringify((b[l] || {}).reconstruccion || ''); }).join('\n\n'); }, tema: function (b) { var r = (b.a || {}).reconstruccion || {}; return r.tesis || r.conclusion || r.afirmacion_central || 'Dos posturas'; } },
    parecido: { re: /\/api\/parecido\/analizar(\?|$)/, despues: '¿Te convence la pauta que encontró?', previa: function (b) { return b.intuicion; },
      entrada: function (b) { return '«' + b.a + '» y «' + b.b + '». Su intuición: ' + (b.intuicion || ''); }, tema: function (b) { return b.a + ' y ' + b.b; } },
    clio: { re: /\/api\/clio\/periodista\/paso(\?|$)/, si: function (b) { return b.paso === 'balance'; }, antes: '¿Qué dato te haría cambiar de opinión?', despues: '¿Qué queda fuera de este balance?',
      entrada: function () { return ''; }, tema: function () { return null; } }
  };
  // Céfiro tiene dos resultados que conversar: lo que encontró y la opinión de la IA sobre la idea de la persona.
  M.cefiro = { re: /\/api\/cefiro\/investigar(\?|$)/, antes: '¿Qué crees que pesa más en este caso?', despues: '¿Qué falta en lo que encontramos?', nota: 'Es opcional. Solo queda que respondiste, no lo que escribiste.',
    entrada: function (b) { return 'Países: ' + ((b.paises || []).join(', ') || 'el mundo') + '. Causa que eligió mirar: ' + b.causa; }, tema: function () { return null; } };
  M.cefiroIdea = { modulo: 'cefiro', re: /\/api\/cefiro\/mirada\/ia(\?|$)/, despues: '¿Qué le discutirías a esta opinión?',
    entrada: function (b) { return 'La idea que escribió: ' + b.idea + '\nLas piezas que eligió: ' + (b.piezas || []).map(function (p) { return p.titulo; }).join(' · '); }, tema: function () { return null; } };
  var actual = null, caja = null, mirador = null;
  function T(s) { return window.LDI18N && LDI18N.t ? LDI18N.t(s) : s; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function corta(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s; }
  function id() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function sesion() { var o = {}; try { o.s = LDIdentityProvider.getSessionId(); o.t = LDIdentityProvider.getToken(); } catch (e) { /* invitado */ } return o; }

  function estilos() {
    if (document.getElementById('ld-ciclo-css')) return;
    var s = document.createElement('style'); s.id = 'ld-ciclo-css';
    s.textContent = '.ld-cic{box-sizing:border-box;margin:14px 0 0;padding:14px 16px 16px;background:#cbb8ff;color:#15161b;font:400 16px/1.45 var(--ld-ui,system-ui,sans-serif);text-align:start}' +
      '.ld-cic *{box-sizing:border-box;color:#15161b}.ld-cic p{margin:0}.ld-cic .q{font-weight:700;font-size:18px;line-height:1.3}.ld-cic .n{font-size:15px;margin-top:6px}' +
      '.ld-cic textarea{display:block;width:100%;min-height:72px;margin-top:10px;padding:10px 12px;border:2px solid #15161b;border-radius:0;background:#fff;font:400 16px/1.4 var(--ld-ui,system-ui,sans-serif);resize:vertical}' +
      '.ld-cic--fija{position:fixed;z-index:9990;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));width:min(430px,calc(100vw - 100px));margin:0;border:2px solid #15161b;animation:ld-cic-in .3s ease-out}' +
      '.ld-cic .f{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.ld-cic button{min-height:46px;padding:8px 14px;border:2px solid #15161b;border-radius:0;background:transparent;font:600 16px/1.2 var(--ld-ui,system-ui,sans-serif);cursor:pointer}' +
      '.ld-cic button.p{background:#15161b;color:#fff}.ld-cic :is(button,textarea):focus-visible{outline:3px solid #2a3fc7;outline-offset:2px}' +
      'body.rf-dock-abierto .ld-cic--fija{display:none}@keyframes ld-cic-in{from{opacity:0;transform:translateY(16px)}}@media(prefers-reduced-motion:reduce){.ld-cic--fija{animation:none}}';
    document.head.appendChild(s);
  }
  function quita() { if (mirador) { mirador.disconnect(); mirador = null; } if (caja) caja.remove(); caja = null; }

  // Dentro de la ventana de espera: la persona piensa mientras la IA trabaja. No hay botón: lo que escriba se guarda al llegar el resultado.
  function pregunta(c) {
    var panel = document.querySelector('.ld-esp-fondo .ld-espera--panel'), m = M[c.clave], cef = c.modulo === 'cefiro' && document.getElementById('cefiro');
    if (!m.antes || !(panel || cef)) return;
    estilos(); quita(); caja = document.createElement('div'); caja.className = 'ld-cic';
    caja.innerHTML = '<p class="q" id="ldCicQ">' + m.antes + '</p><p class="n">' + (m.nota || 'Mientras tanto, dilo tú primero. Es opcional y se guarda solo.') + '</p><textarea maxlength="240" aria-labelledby="ldCicQ"></textarea>';
    caja.querySelector('textarea').addEventListener('input', function () { c.anticipo = this.value; });
    // Céfiro espera en la misma página, y la vuelve a dibujar cuando llegan las cifras: la caja se repone con lo escrito.
    if (!panel) { var nodo = caja, pon = function () { var e = cef.querySelector('p[role="status"]'), f = document.activeElement; if (!e || cef.contains(nodo)) return; e.parentNode.insertBefore(nodo, e.nextSibling); if (c.foco && f === document.body || c.foco && f && f.tagName === 'H1') nodo.querySelector('textarea').focus({ preventScroll: true }); };
      nodo.addEventListener('focusin', function () { c.foco = true; }); document.addEventListener('pointerdown', function (ev) { if (!nodo.contains(ev.target)) c.foco = false; });
      mirador = new MutationObserver(pon); mirador.observe(cef, { childList: true }); setTimeout(pon, 0); return; }
    var sub = panel.querySelector('.ld-esp-sub'); panel.insertBefore(caja, sub || null);
  }
  function invita(c) {
    estilos(); quita(); caja = document.createElement('aside'); caja.className = 'ld-cic ld-cic--fija'; caja.setAttribute('aria-label', T('Piénsalo con el Rey Filósofo'));
    caja.innerHTML = '<p class="q">' + M[c.clave].despues + '</p>' + (c.anticipo ? '<p class="n" data-i18n-partes><span>Antes dijiste:</span> <span data-no-i18n>«' + esc(corta(c.anticipo, 110)) + '»</span></p>' : '<p class="n">Un resultado de una IA sirve más cuando lo discutes.</p>') +
      '<div class="f"><button type="button" class="p">Pensarlo con el Rey Filósofo</button><button type="button">Ahora no</button></div>';
    var b = caja.querySelectorAll('button'); b[0].onclick = function () { quita(); if (window.RFTutorDock) RFTutorDock.abrir(); }; b[1].onclick = quita;
    document.body.appendChild(caja);
  }
  function guardaAnticipo(c) {
    var t = String(c.anticipo || '').trim(); c.anticipo = t.length >= 3 ? t : null;
    if (!c.anticipo || c.modulo === 'parecido') return;   // en ¿En qué se parece? la intuición ya se guarda con la comparación
    var q = sesion(), h = { 'Content-Type': 'application/json' }; if (q.t) h.Authorization = 'Bearer ' + q.t;
    fetch('/api/reyfilosofo/aprendizaje/ciclo', { method: 'POST', headers: h, keepalive: true, body: JSON.stringify({ id: c.id, modulo: c.modulo, tema: c.tema, texto: c.anticipo, sessionId: q.s || undefined }) }).catch(function () { /* se pierde solo el registro */ });
  }

  // Céfiro: de qué lados eran las piezas de la idea. Solo viaja sí o no: ni países, ni causa, ni texto.
  var hallado = {}, dicho = {}, ids = {};
  function lados(b) {
    var k = (b.paises || []).join('-') + ':' + b.causa, hay = function (l, s) { return (l || []).some(function (p) { return p.sentido === s; }); }, dos = hay(b.piezas, 'trae') && hay(b.piezas, 'frena');
    if (!dos && !(hallado[k] && hay(hallado[k], 'trae') && hay(hallado[k], 'frena'))) return;   // si no había dos lados para elegir, no dice nada de la persona
    ids[k] = ids[k] || id();
    if (dicho[k] === dos) return; dicho[k] = dos;
    var q = sesion(), h = { 'Content-Type': 'application/json' }; if (q.t) h.Authorization = 'Bearer ' + q.t;
    fetch('/api/reyfilosofo/aprendizaje/cefiro', { method: 'POST', headers: h, keepalive: true, body: JSON.stringify({ id: ids[k], dos: dos, sessionId: q.s || undefined }) }).then(function () { if (window.LDInsignias) LDInsignias.revisar(); }).catch(function () { /* se pierde solo el registro */ });
  }

  function observar() {
    var original = window.fetch; if (!original || window.__ldCiclo) return; window.__ldCiclo = true;
    window.fetch = function (input, init) {
      var p = original.apply(this, arguments), url = typeof input === 'string' ? input : (input && input.url) || '', k = null, b = null;
      if (String((init && init.method) || 'GET').toUpperCase() !== 'POST') return p;
      if (/\/api\/cefiro\/mirada(\?|$)/.test(url)) p.then(function (r) { if (r.ok) lados(JSON.parse(init.body)); }).catch(function () { /* nada */ });
      for (var x in M) if (M[x].re.test(url.split('#')[0])) k = x;
      if (!k) return p;
      try { b = JSON.parse(init.body); } catch (e) { return p; }
      if (b.ejemplo || (M[k].si && !M[k].si(b))) return p;
      var c = { id: id(), clave: k, modulo: M[k].modulo || k, tema: corta(M[k].tema(b), 70) || null, anticipo: M[k].previa ? M[k].previa(b) : null, paso: 'contrasta', turno: 0, ayuda: 0, entrada: corta(M[k].entrada(b), 6000) };
      try { pregunta(c); } catch (e) { /* la espera sigue igual */ }
      p.then(function (r) { return r.ok ? r.clone().json() : null; }).then(function (j) {
        if (!j || j.error) { quita(); return; }
        if (k === 'cefiro') hallado[(b.paises || []).join('-') + ':' + b.causa] = j.piezas;
        c.resultado = j; actual = c; guardaAnticipo(c); setTimeout(function () { if (actual === c) invita(c); }, 15000);   // primero, tiempo para leer el resultado
      }).catch(quita);
      return p;
    };
  }

  // Principia no pide nada a una IA: el «resultado» es el ejercicio que tiene delante.
  function deAhora(modulo) {
    if (actual && (actual.modulo === modulo || actual.paso === 'retoma')) return actual;
    var e = modulo === 'principia' && window.Principia && window.Principia._actual;
    if (e) { if (!actual || actual.ejercicio !== e) actual = { id: id(), modulo: 'principia', tema: corta((document.querySelector('.pm-kicker, .pm-top') || {}).textContent, 70) || 'Un ejercicio', paso: 'contrasta', turno: 0, ayuda: 0, ejercicio: e, entrada: String(e.enunciado || '').replace(/<[^>]+>/g, ' ') + (e.formula ? '\n' + e.formula : '') }; return actual; }
    return null;
  }
  window.LDCiclo = {
    // Lo que el tutor necesita saber de este turno. ayudo: la persona pidió una pista o un ejemplo.
    meta: function (modulo, ayudo) {
      var c = deAhora(modulo); if (!c) return null;
      if (ayudo) c.ayuda = 2; else if (c.turno > 0 && c.ayuda < 1) c.ayuda = 1;
      var m = { id: c.id, modulo: c.modulo, tema: c.tema, anticipo: c.turno ? null : c.anticipo, paso: c.paso, turno: c.turno, ayuda: c.ayuda }; c.turno++; return m;
    },
    logro: function () { if (actual) actual.ayuda = 0; },   // después de lograr algo, lo que siga vuelve a empezar con una sola pregunta
    activo: function (modulo) { return !!deAhora(modulo); },
    asset: function (modulo) { var c = deAhora(modulo); return c && c.paso !== 'retoma' && (c.entrada || c.resultado) ? { title: c.tema || modulo, module: c.modulo, page: location.pathname, content: c.entrada, resultado: c.resultado || null } : null; },
    invitacion: function (modulo) { var c = deAhora(modulo); return c && c.paso !== 'retoma' && M[c.clave] ? M[c.clave].despues : null; },
    retomar: function (x) { actual = { id: x.id, modulo: x.modulo, tema: x.tema, paso: 'retoma', turno: 0, ayuda: 0 }; }
  };
  observar();
})();

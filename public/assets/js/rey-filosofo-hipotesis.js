/* =========================================================
   REY FILÓSOFO · HIPÓTESIS DE APRENDIZAJE
   Contrato: docs/contracts/rey-filosofo/hipotesis-aprendizaje-v1.md

   - perfil-aprendizaje → quién eres hoy, tus habilidades, tu mapa vivo (rf-viva.js) y lo que creo de ti
   - inicio             → tu próximo desafío y qué es el Rey Filósofo
   Una pantalla con poca información y se avanza hacia el lado (rf-pantallas.js).

   Todo lo que el sistema cree sobre la persona se puede leer,
   discutir y borrar. No es una nota: es una hipótesis.
   ========================================================= */

(function () {
  'use strict';

  var ACADEMIA_URL = '/pages/archive-template.html';

  var ESTADOS = {
    inicial: { label: 'Inicial', help: 'Solo hay una primera señal. Falta ver cómo te va leyendo.' },
    sostenida: { label: 'Sostenida', help: 'Varias evidencias coinciden.' },
    en_revision: { label: 'En revisión', help: 'Hay evidencia que no coincide. La estamos revisando.' },
    cuestionada: { label: 'Cuestionada por ti', help: 'Dijiste que no te representa. El tutor no la usa.' }
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  }

  // El servidor redacta en español con datos adentro. Cada frase va en su propio <span>,
  // dentro de [data-i18n-partes], para que el traductor la reconozca. No corta dentro de «…».
  function frases(texto) {
    var s = String(texto == null ? '' : texto), out = [], hondo = 0, ini = 0;
    for (var i = 0; i < s.length; i++) {
      if (s[i] === '«') hondo++;
      else if (s[i] === '»') hondo = Math.max(0, hondo - 1);
      else if (!hondo && /[.?!]/.test(s[i]) && /^ [A-ZÁÉÍÓÚÑ¿]/.test(s.slice(i + 1, i + 3))) { out.push(s.slice(ini, i + 1)); ini = i + 2; }
    }
    out.push(s.slice(ini));
    return out.map(function (f) { return '<span>' + esc(f) + '</span>'; }).join(' ');
  }
  // Avisos del navegador (alert y confirm): el traductor de la página no los ve.
  function T(k) { return window.LDI18N ? LDI18N.t(k) : k; }

  function sessionQuery() {
    var q = {};
    try {
      if (window.LDIdentityProvider && typeof LDIdentityProvider.getSessionId === 'function') {
        var sid = LDIdentityProvider.getSessionId();
        if (sid) q.sessionId = sid;
      }
    } catch (e) {}
    return q;
  }

  function api(method, endpoint, body, mas) {
    if (!window.ApiClient || typeof ApiClient.request !== 'function') {
      return Promise.reject(new Error('ApiClient no está disponible.'));
    }
    var q = Object.assign(sessionQuery(), mas);
    return ApiClient.request({
      service: 'reyfilosofo',
      endpoint: '/aprendizaje' + endpoint,
      method: method,
      query: method === 'GET' || method === 'DELETE' ? q : null,
      body: method === 'POST' ? Object.assign({}, body || {}, q) : null
    });
  }

  function badge(estado) {
    var e = ESTADOS[estado] || { label: estado, help: '' };
    return '<span class="rf-hip-badge rf-hip-badge--' + esc(estado) + '" title="' + esc(e.help) + '">' + esc(e.label) + '</span>';
  }

  function formatFecha(value) {
    try {
      var d = new Date(value);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleDateString(window.LDI18N && LDI18N.current() !== 'es' ? LDI18N.current() : 'es-CL', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch (e) { return ''; }
  }

  // ─────────────────────────────────────────────────────────
  // Mi hipótesis de aprendizaje
  // ─────────────────────────────────────────────────────────

  var state = { data: null, evidencia: null, contesting: null, showEvidence: false, cual: 0, rama: null, extra: {} };

  function hypothesisCard(h) {
    var contestOpen = state.contesting === h.key;
    var actions = h.estado === 'cuestionada'
      ? '<button class="rf-hip-link" data-rf-hip-withdraw="' + esc(h.key) + '">Retirar mi cuestionamiento</button>'
      : (contestOpen
          ? '<div class="rf-hip-contest">' +
              '<label class="rf-hip-small" for="rf-hip-motivo">¿Qué no te representa? (opcional)</label>' +
              '<textarea id="rf-hip-motivo" class="rf-hip-textarea" maxlength="300" placeholder="Ej: en realidad prefiero partir por la teoría."></textarea>' +
              '<div class="rf-hip-row">' +
                '<button class="rf2-btn" data-rf-hip-cancel="1">Cancelar</button>' +
                '<button class="rf2-btn rf2-btn--primary" data-rf-hip-send-contest="' + esc(h.key) + '">Marcar</button>' +
              '</div>' +
            '</div>'
          : '<button class="rf-hip-link" data-rf-hip-contest="' + esc(h.key) + '">Esto no me representa</button>');

    var zona = h.tipo === 'zdp' && h.zona_nombre
      ? '<div class="rf-hip-zone rf-hip-zone--' + esc(h.zona) + '">' + esc(h.zona_nombre) + '</div>'
      : '';

    return '<article class="rf-hip-card" data-i18n-partes>' +
      '<header class="rf-hip-card-head">' +
        '<div class="rf-hip-card-title">' + frases(h.titulo) + '</div>' +
        badge(h.estado) +
      '</header>' +
      zona +
      '<p class="rf-hip-claim">' + frases(h.afirmacion) + '</p>' +
      '<details class="rf-hip-why">' +
        '<summary>¿Por qué lo creemos?</summary>' +
        '<ul>' + (h.porque || []).map(function (x) { return '<li>' + frases(x) + '</li>'; }).join('') +
          (ESTADOS[h.estado] ? '<li>' + frases(ESTADOS[h.estado].help) + '</li>' : '') + '</ul>' +
        (h.actualizada ? '<div class="rf-hip-small">Última evidencia: ' + esc(h.actualizada) + ' · regla ' + esc(state.data.rule_version) + '</div>' : '') +
      '</details>' +
      '<div class="rf-hip-card-actions">' + actions + '</div>' +
    '</article>';
  }

  var VIAJE = '/pages/viaje.html';
  // Por dónde empezar: todo lo que hoy alimenta la hipótesis.
  var PUERTAS = [['Jugar una historia', VIAJE], ['Leer un texto', ACADEMIA_URL], ['Examinar una idea', '/pages/sophia.html'], ['Entender un desacuerdo', '/pages/logos.html'],
    ['Investigar un tema', '/pages/clio.html'], ['Entender una guerra', '/pages/cefiro.html', 'cefiro'], ['Comparar dos cosas', '/pages/en-que-se-parece.html'], ['Resolver un ejercicio', '/pages/principia.html'], ['Conversar con alguien', '/pages/agora.html']];
  function irA(url, texto) { return '<div class="rf2-actions"><a class="rf2-btn rf2-btn--primary" href="' + esc(url) + '">' + texto + '</a></div>'; }

  // Todo lo que sostiene el perfil, de a cuatro por pantalla.
  function renderEvidencia(root) {
    var list = state.evidencia || [], P = [];
    for (var i = 0; i < list.length; i += 4) P.push('<h2 class="rf-hip-h2">Todo lo que sé de ti</h2>' +
      (i ? '' : '<p>Si borras algo, tu hipótesis se recalcula sin eso.</p>') +
      '<ul class="rf-hip-evidence">' + list.slice(i, i + 4).map(function (ev) {
        return '<li class="rf-hip-evidence-item" data-i18n-partes><div><div>' + frases(ev.descripcion) + '</div>' +
          (ev.texto ? '<div class="rf-hip-quote" data-no-i18n>«' + esc(ev.texto) + '»</div>' : '') +
          '<div class="rf-hip-small"><span data-no-i18n>' + esc(formatFecha(ev.fecha)) + '</span>' + (ev.juez === 'ia' ? ' · <span>interpretado por el tutor (IA)</span>' : '') + '</div></div>' +
          '<button class="rf-hip-link rf-hip-link--danger" data-rf-hip-delete="' + esc(ev.id) + '" aria-label="Borrar esta evidencia">Borrar</button></li>';
      }).join('') + '</ul>');
    if (list.length) P.push('<h2 class="rf-hip-h2">Empezar de cero</h2><p>Puedes borrar todo lo que sé de ti. Tu hipótesis queda vacía y no se puede deshacer.</p><button class="rf-hip-link rf-hip-link--danger" data-rf-hip-delete-all="1">Borrar toda mi evidencia</button>');
    else P.push('<h2 class="rf-hip-h2">Todo lo que sé de ti</h2><p>No hay evidencia registrada.</p>');
    root.innerHTML = '<button type="button" class="rf-volver" data-rf-hip-volver="1">← Mi hipótesis de aprendizaje</button><div></div>';
    RFPantallas.montar(root.lastChild, P, 'evidencia');
  }

  // Lo más firme primero, sin repetir título y ocho como máximo. Las demás siguen contando: su evidencia está en «Ver todo lo que sé de ti».
  // Las que la persona cuestionó siempre quedan a mano, para poder retirar el cuestionamiento.
  function principales(hip) {
    var v = {}, peso = { en_revision: 0, sostenida: 1, inicial: 2, cuestionada: 3 };
    return hip.map(function (h, i) { return [h, i]; }).sort(function (a, b) { return peso[a[0].estado] - peso[b[0].estado] || a[1] - b[1]; }).map(function (x) { return x[0]; })
      .filter(function (h) { if (h.estado !== 'cuestionada' && v[h.titulo]) return false; return (v[h.titulo] = true); })
      .filter(function (h, i) { return h.estado === 'cuestionada' || i < 8; });
  }

  // Una observación a la vez: lo que creo, por qué, y cómo decirme que no.
  function observacion(hip) {
    hip = principales(hip); var n = hip.length; state.cual = (state.cual + n) % n;
    return '<h2 class="rf-hip-h2">Lo que creo de ti</h2>' + hypothesisCard(hip[state.cual]) +
      '<div class="rf2-actions">' + (n > 1 ? '<button type="button" class="rf2-btn" data-rf-hip-otra="1">Otra observación</button><span class="rf-hip-small" data-no-i18n>' + (state.cual + 1) + ' / ' + n + '</span>' : '') + '</div>' +
      '<button type="button" class="rf2-link" data-rf-hip-evidence="1">Ver todo lo que sé de ti</button>';
  }

  // Lo que sabemos de ti · tus habilidades · tu mapa vivo · lo que creo de ti · cómo ha ido cambiando · antes y ahora.
  // Si algo no se sabe, se dice, y se ofrece por dónde empezar.
  function renderPerfil(root) {
    dibujar(root);
    if (state.ejemplo) root.insertAdjacentHTML('afterbegin', cintaEjemplo(state.data));   // siempre a la vista, en todas las pantallas
  }
  function dibujar(root) {
    if (state.showEvidence) return renderEvidencia(root);
    var d = Object.assign({ cambios: [], historias: [], ganadas: {}, avances: {} }, state.extra, state.data), hip = d.hipotesis || [], r = d.retrato = d.retrato || { frases: [], habilidades: [] }, P = [];
    if (state.rama === 'nucleo' && d.cambios.length) { state.rama = null; RFPantallas.ir('perfil', hip.length ? 5 : 4); }   // ya es una pantalla de este perfil
    if (state.rama) { RFViva.abrir(root, state.rama, d, function () { state.rama = null; RFPantallas.ir('perfil', 3); renderPerfil(root); }); return; }
    P.push(r.frases.length
      ? '<div class="rf-step-label">Lo que sabemos de ti</div><div data-i18n-partes><h2 class="rf-hip-h2">' + frases(r.frases[0]) + '</h2>' + r.frases.slice(1).map(function (x) { return '<p class="rf-pan-g">' + frases(x) + '</p>'; }).join('') + '</div>'
      : '<div class="rf-step-label">Lo que sabemos de ti</div><h2 class="rf-hip-h2">Todavía no tenemos información sobre ti</h2><p class="rf-pan-g" data-i18n-partes>' + frases('Aquí solo aparece lo que muestras al usar la plataforma. Puedes empezar por donde quieras.') + '</p>' +
        '<div class="rf-puertas" data-i18n-partes>' + PUERTAS.map(function (p) { return '<a href="' + p[1] + '"' + (p[2] ? ' data-modulo="' + p[2] + '"' : '') + '><b>' + p[0] + '</b></a>'; }).join('') + '</div>');
    for (var k = 0; k < r.habilidades.length; k += 4) P.push('<h2 class="rf-hip-h2">Tus habilidades</h2><ul class="rf-hab" data-i18n-partes>' + r.habilidades.slice(k, k + 4).map(function (h) {
      return '<li' + (h.estado ? ' class="is-on"' : '') + '><strong>' + esc(h.nombre) + '</strong>' + (h.estado
        ? '<span>' + esc(h.estado) + '</span><small data-i18n-partes>' + frases(h.texto) + (h.firmeza === 'inicial' ? ' <span>Es una primera señal.</span>' : '') + '</small>'
        : '<a class="rf-llena" href="' + esc(h.enlace) + '">' + esc(h.boton) + '</a><small>Todavía no tenemos información.</small>') + '</li>';
    }).join('') + '</ul>');
    P.push(RFViva.figura(d));
    if (hip.length) P.push(observacion(hip));
    if (d.cambios.length) P.push(RFViva.cambios(d));
    if (d.antes) P.push(d.antes);
    root.innerHTML = '<div></div>' + (state.ejemplo ? '' : '<button type="button" class="rf2-btn rf-ver-ej" data-rf-ej="elena">Ver un ejemplo</button>');
    RFPantallas.montar(root.firstChild, P, 'perfil');
  }

  // Personas ficticias: las mismas pantallas y el mismo cálculo, con actividad inventada (services/rf/ejemplos.js).
  function cintaEjemplo(d) {
    var yo = d.personas.filter(function (p) { return p.id === d.persona; })[0];
    return '<div class="rf-ej"><p data-i18n-partes><b>Ejemplo.</b> <span data-no-i18n>' + esc(yo.nombre) + '</span> <span>no existe: su actividad es inventada.</span> <span>' + esc(yo.resumen) + '</span> <span>Así leería su propia hipótesis.</span></p><div>' +
      d.personas.map(function (p) { return '<button type="button" data-rf-ej="' + esc(p.id) + '" aria-pressed="' + (p.id === d.persona) + '" data-no-i18n>' + esc(p.nombre) + '</button>'; }).join('') + '<button type="button" data-rf-ej="">Salir</button></div></div>';
  }
  function verEjemplo(id) {
    state.rama = null; state.cual = 0; state.contesting = null; state.showEvidence = false; RFPantallas.ir('perfil', 0);
    if (!id) { state.ejemplo = null; return load(); }
    current.root.innerHTML = '<p class="mt-hint">Preparando el ejemplo…</p>';
    return api('GET', '/ejemplo', null, { persona: id, cefiro: window.LDModulos && LDModulos.activo('cefiro') ? 1 : 0 }).then(function (d) {
      state.ejemplo = id; state.data = d; state.evidencia = d.evidencia;
      state.extra = { cambios: d.cambios, historias: d.catalogo, ganadas: d.ganadas, avances: d.avances, antes: window.RFCrecimiento ? RFCrecimiento.pintar(d) : '' }; rerender();
    }).catch(showError);
  }

  // ─────────────────────────────────────────────────────────
  // Inicio: qué hacer ahora y qué es esto
  // ─────────────────────────────────────────────────────────

  // Lo que está justo a su alcance (zona.js). Si no hay nada pendiente: un viaje y, si ya los jugó todos, leer.
  function desafio(data) {
    var d = data && data.desafio;
    if (d && d.tipo === 'retoma') return d;
    if (d && /^\/pages\/[a-z-]+\.html(#|$)/.test(d.enlace || '')) return d;
    var h = (data && data.retrato && data.retrato.habilidades) || [], de = function (id) { return h.some(function (x) { return x.id === id && x.estado; }); };
    return de('examinar') && de('estructurar')
      ? { titulo: 'Explica una idea con tus palabras', texto: 'Elige un texto de la Academia, pregúntame lo que no entiendas y cuéntame la idea a tu manera.', boton: 'Ir a la Academia', enlace: ACADEMIA_URL }
      : { titulo: 'Una historia nueva', texto: 'Hay una historia que todavía no juegas. Entrena algo que aún no conozco de ti.', boton: 'Elegir una historia', enlace: VIAJE };
  }

  function mountInicio(el, conCuenta) {
    if (!el) return;
    var pinta = function (data) {
      if (!document.body.contains(el)) return;
      var P = [], conoce = data && data.retrato && data.retrato.frases.length;
      if (conoce || (data && data.desafio)) { var d = desafio(data);
        P.push('<div class="rf-step-label">Tu próximo desafío</div><h2 class="rf-hip-h2">' + esc(d.titulo) + '</h2><p class="rf-pan-g" data-i18n-partes>' + frases(d.texto) + '</p>' + (d.tipo === 'retoma' ? '<div class="rf2-actions"><button type="button" class="rf2-btn rf2-btn--primary" data-rf-retoma>' + esc(d.boton) + '</button></div>' : irA(d.enlace, esc(d.boton))));
        el.onclick = function (ev) { if (ev.target.closest('[data-rf-retoma]') && window.RFTutorDock) RFTutorDock.retomar(d.ciclo, d.texto); }; }
      P.push('<img class="rf-pan-img" src="/assets/images/viaje/portada.webp" width="720" height="405" alt=""><h2 class="rf-hip-h2">Juega a conocerte</h2><p class="rf-pan-g" data-i18n-partes>' + frases('El Rey Filósofo es tu otro yo. Viaja contigo, te pregunta y aprende cómo piensas mientras decides.') + '</p>' + irA(VIAJE, 'Elegir una historia'),
        '<h2 class="rf-hip-h2">Te ayuda cada vez menos</h2><p class="rf-pan-g" data-i18n-partes>' + frases('En cada módulo lo llamas con el botón redondo, abajo a la derecha. Primero te da una señal; si hace falta, una pista o un ejemplo. Cuando ya puedes, se hace a un lado y te lo dice.') + '</p>' +
        '<div class="rf2-actions"><button type="button" class="rf2-btn" data-rf-nav="como-funciona">Cómo funciona</button>' + (conCuenta ? '' : '<button type="button" class="rf2-btn rf2-btn--primary" data-rf-nav="usuario">Crear cuenta o iniciar sesión</button>') + '</div>');
      RFPantallas.montar(el, P, 'inicio');
    };
    el.innerHTML = '<p class="mt-hint">Preparando tu siguiente paso…</p>';
    api('GET', '/hipotesis').catch(function () { return null; }).then(pinta);
  }

  // ─────────────────────────────────────────────────────────
  // Carga, eventos y montaje
  // ─────────────────────────────────────────────────────────

  var current = { view: null, root: null };

  function rerender() {
    if (!current.root || !state.data) return;
    renderPerfil(current.root);
  }

  function showError() {
    if (!current.root) return;
    current.root.innerHTML =
      '<div class="rf-hip">' +
        '<div class="rf-hip-empty">' +
          '<p>No pudimos cargar tus datos en este momento. Intenta de nuevo en unos segundos.</p>' +
          '<div class="rf-hip-actions"><button class="rf2-btn" data-rf-hip-retry="1">Reintentar</button></div>' +
        '</div>' +
      '</div>';
  }

  function load() {
    if (!current.root) return Promise.resolve();
    current.root.innerHTML = '<p class="mt-hint">Cargando tu hipótesis de aprendizaje…</p>';
    var nada = function (v) { return function () { return v; }; }, I = window.LDInsignias;
    return Promise.all([api('GET', '/hipotesis', null, { cambios: 1 }), api('GET', '/viaje').catch(nada({})), I ? I.recargar().catch(nada({})) : {}, window.RFCrecimiento ? RFCrecimiento.antesYAhora() : ''])
      .then(function (x) {
        state.data = x[0];
        state.extra = { cambios: x[0].cambios || [], historias: x[1].catalogo || [], ganadas: x[2] || {}, antes: x[3] || '' };
        rerender();
      })
      .catch(function (err) {
        console.warn('[RF] No se pudo cargar la hipótesis:', err && err.message);
        showError();
      });
  }

  function loadEvidence() {
    return api('GET', '/evidencia').then(function (data) {
      state.evidencia = (data && data.evidencia) || [];
      state.showEvidence = true;
      rerender();
    });
  }

  function onClick(ev) {
    var t = ev.target.closest('[data-rf-hip-retry],[data-rf-hip-contest],[data-rf-hip-cancel],[data-rf-hip-send-contest],[data-rf-hip-withdraw],[data-rf-hip-evidence],[data-rf-hip-otra],[data-rf-rama],[data-rf-ej],[data-rf-hip-volver],[data-rf-hip-delete],[data-rf-hip-delete-all]');
    if (!t) return;

    if (t.dataset.rfHipRetry) { load(); return; }
    if (t.hasAttribute('data-rf-ej')) { verEjemplo(t.dataset.rfEj); return; }
    if (state.ejemplo && (t.dataset.rfHipSendContest || t.dataset.rfHipWithdraw || t.dataset.rfHipDelete || t.dataset.rfHipDeleteAll)) { alert(T('Es un ejemplo: aquí no se guarda nada. En tu hipótesis, este botón sí funciona.')); return; }
    if (state.ejemplo && t.dataset.rfHipEvidence) { state.showEvidence = true; rerender(); return; }
    if (t.dataset.rfRama) { state.rama = t.dataset.rfRama; rerender(); return; }
    if (t.dataset.rfHipOtra) { state.cual++; state.contesting = null; rerender(); return; }
    if (t.dataset.rfHipVolver) { state.showEvidence = false; rerender(); return; }
    if (t.dataset.rfHipContest) {
      state.contesting = t.dataset.rfHipContest;
      rerender();
      var ta = document.getElementById('rf-hip-motivo');
      if (ta) ta.focus();
      return;
    }
    if (t.dataset.rfHipCancel) {
      state.contesting = null;
      rerender();
      return;
    }
    if (t.dataset.rfHipSendContest) {
      var motivoEl = document.getElementById('rf-hip-motivo');
      var motivo = motivoEl ? motivoEl.value.trim() : '';
      t.disabled = true;
      api('POST', '/cuestionar', { key: t.dataset.rfHipSendContest, motivo: motivo })
        .then(function (data) {
          state.data = data;
          state.contesting = null;
          if (state.showEvidence) return loadEvidence();
          rerender();
        })
        .catch(function () { alert(T('No se pudo guardar. Intenta de nuevo.')); t.disabled = false; });
      return;
    }
    if (t.dataset.rfHipWithdraw) {
      api('POST', '/retirar-cuestionamiento', { key: t.dataset.rfHipWithdraw })
        .then(function (data) {
          state.data = data;
          if (state.showEvidence) return loadEvidence();
          rerender();
        })
        .catch(function () { alert(T('No se pudo guardar. Intenta de nuevo.')); });
      return;
    }
    if (t.dataset.rfHipEvidence) {
      loadEvidence().catch(function () { alert(T('No se pudo cargar tu evidencia. Intenta de nuevo.')); });
      return;
    }
    if (t.dataset.rfHipDelete) {
      if (!confirm(T('¿Borrar esta evidencia? Tu hipótesis se recalculará sin ella.'))) return;
      api('DELETE', '/evidencia/' + encodeURIComponent(t.dataset.rfHipDelete))
        .then(load).then(loadEvidence)
        .catch(function () { alert(T('No se pudo borrar. Intenta de nuevo.')); });
      return;
    }
    if (t.dataset.rfHipDeleteAll) {
      if (!confirm(T('¿Borrar TODA tu evidencia de aprendizaje? Tu hipótesis quedará vacía. Esto no se puede deshacer.'))) return;
      api('POST', '/evidencia/borrar-todo', { confirmar: true })
        .then(function () { state.evidencia = []; state.showEvidence = false; return load(); })
        .catch(function () { alert(T('No se pudo borrar. Intenta de nuevo.')); });
      return;
    }
  }

  function mount(view, root, opts) {
    if (!root) return;
    current.view = 'perfil-aprendizaje';
    current.root = root;
    state.contesting = null;
    state.showEvidence = false;
    state.rama = null;
    state.ejemplo = null;
    if (opts && opts.focus === 'piezas') RFPantallas.ir('perfil', 3);

    if (!root._rfHipBound) {
      root._rfHipBound = true;
      root.addEventListener('click', onClick);
    }

    if (opts && opts.focus === 'ejemplo') { verEjemplo('elena'); return; }
    var p = load();
    if (opts && opts.focus === 'expediente') p.then(loadEvidence).catch(function () {});
  }

  function unmount() {
    current.view = null;
    current.root = null;
  }

  window.ReyFilosofoHipotesis = {
    mount: mount,
    mountInicio: mountInicio,
    unmount: unmount,
    reload: load,
    frases: frases
  };
})();

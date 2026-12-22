/* =========================================================
   REY FILÓSOFO · CREA TU PROPIA LIBRERÍA  (v2)

   Antes: 10 pantallas de configuración y una pantalla de espera
   hasta que existieran los 5 documentos.

   Ahora:
   1. Tres preguntas: tema, para qué y cuánto sabes.
      (Estilo, registro y referencias quedan con valores por defecto
      y se pueden cambiar en "Más opciones".)
   2. En segundos aparece el plan: los 5 títulos con su resumen y
      sus ideas fuerza.
   3. Apenas está listo el documento 1, la persona empieza a leerlo.
      Mientras lee (unos 5 minutos), se escriben los otros cuatro.

   La generación respeta el límite de la IA (una petición cada ~12 s),
   es reanudable si se cierra la pestaña y usa los mismos endpoints:
   /library/generate-outline · /library/generate-document · /library/finalize
   ========================================================= */

(function () {
  'use strict';

  var STORAGE_KEY_BASE = 'rf-libreria-draft-v2';
  var PAUSE_BETWEEN_DOCS_MS = 12000;
  var RETRY_PAUSE_MS = 5000;
  var ACADEMIA_URL = '/pages/archive-template.html';

  var DEFAULTS = { estilo: 'neutro', tecnico: 'divulgativo', referencias: 'si' };

  var DIFICULTAD_POR_CONOCIMIENTO = {
    nada: 'principiante',
    poco: 'principiante',
    bastante: 'intermedio',
    del_tema: 'avanzado'
  };

  var TEMAS_SUGERIDOS = ['Fórmula 1', 'La Revolución francesa', 'Cómo funciona la inflación', 'Inteligencia artificial', 'El ciclo del agua', 'Filosofía estoica'];

  var PROPOSITOS = [
    { id: 'desde_cero', title: '🎓 Aprender desde cero' },
    { id: 'profundizar', title: '🔍 Profundizar lo que ya sé' },
    { id: 'curiosidad', title: '🎈 Curiosidad' },
    { id: 'aplicar', title: '🛠 Aplicarlo a algo concreto' }
  ];

  var CONOCIMIENTOS = [
    { id: 'nada', label: 'Nada' },
    { id: 'poco', label: 'Poco' },
    { id: 'bastante', label: 'Bastante' },
    { id: 'del_tema', label: 'Soy del tema' }
  ];

  var ESTILOS = [
    { id: 'neutro', label: 'Neutro' },
    { id: 'bolano', label: 'Bolaño' },
    { id: 'borges', label: 'Borges' },
    { id: 'vargas', label: 'Vargas Llosa' },
    { id: 'saramago', label: 'Saramago' },
    { id: 'foucault', label: 'Foucault' }
  ];

  function freshState() {
    return {
      phase: 'form',          // form | plan | reading | done
      answers: {
        tema: '',
        proposito: '',
        conocimiento: '',
        atraccion: '',
        estilo: DEFAULTS.estilo,
        tecnico: DEFAULTS.tecnico,
        referencias: DEFAULTS.referencias
      },
      libraryId: null,
      outline: null,
      docs: {},               // { "1": "ready" | "working" | "error" }
      finalized: false,
      finalStatus: null,
      reading: null,          // { order, title, html }
      error: null
    };
  }

  var state = freshState();
  var running = false;        // hay un bucle de generación activo
  var mounted = false;

  // ─── Persistencia ──────────────────────────────────

  function getStorageKey() {
    var suffix = 'guest';
    try {
      if (typeof CurrentUser !== 'undefined' && CurrentUser.exists && CurrentUser.exists()) {
        var u = CurrentUser.get && CurrentUser.get();
        if (u && (u.id || u._id)) suffix = String(u.id || u._id);
        else if (u && u.email) suffix = String(u.email);
      }
    } catch (e) {}
    return STORAGE_KEY_BASE + '-' + suffix;
  }

  function saveDraft() {
    try {
      var copy = JSON.parse(JSON.stringify(state));
      copy.reading = null; // el texto se vuelve a pedir; no se guarda
      localStorage.setItem(getStorageKey(), JSON.stringify(copy));
    } catch (e) {}
  }

  function loadDraft() {
    try {
      var raw = localStorage.getItem(getStorageKey());
      if (!raw) return;
      var data = JSON.parse(raw);
      if (data && data.answers) {
        state = Object.assign(freshState(), data);
        state.answers = Object.assign(freshState().answers, data.answers);
        // Un documento que quedó "escribiéndose" al cerrar se reintenta.
        Object.keys(state.docs || {}).forEach(function (k) {
          if (state.docs[k] === 'working') delete state.docs[k];
        });
      }
    } catch (e) {}
  }

  function clearDraft() {
    try { localStorage.removeItem(getStorageKey()); } catch (e) {}
  }

  // ─── Utilidades ────────────────────────────────────

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  }

  function getRoot() {
    return document.getElementById('rf-libreria-root');
  }

  function sleep(ms) {
    return new Promise(function (r) { setTimeout(r, ms); });
  }

  function readyCount() {
    return Object.keys(state.docs).filter(function (k) { return state.docs[k] === 'ready'; }).length;
  }

  function isLoggedIn() {
    try {
      return typeof CurrentUser !== 'undefined' && CurrentUser.exists && CurrentUser.exists();
    } catch (e) { return false; }
  }

  // Markdown mínimo y seguro (se escapa todo antes de dar formato).
  function mdToHtml(md) {
    var text = String(md || '');
    if (text.indexOf('---') === 0) {
      var parts = text.split('---');
      if (parts.length >= 3) text = parts.slice(2).join('---');
    }
    text = text.trim().replace(/^##\s+.*\n+/, ''); // el título ya se muestra arriba

    var blocks = text.split(/\n{2,}/);
    return blocks.map(function (block) {
      var b = block.trim();
      if (!b) return '';
      var inline = function (s) {
        return esc(s)
          .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
          .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
      };
      if (/^###\s+/.test(b)) return '<h3>' + inline(b.replace(/^###\s+/, '')) + '</h3>';
      if (/^##\s+/.test(b)) return '<h2>' + inline(b.replace(/^##\s+/, '')) + '</h2>';
      if (/^(\s*[-*]\s+.+\n?)+$/.test(b)) {
        return '<ul>' + b.split('\n').map(function (li) {
          return '<li>' + inline(li.replace(/^\s*[-*]\s+/, '')) + '</li>';
        }).join('') + '</ul>';
      }
      return '<p>' + inline(b).replace(/\n/g, '<br>') + '</p>';
    }).join('');
  }

  // ─── Pantallas ─────────────────────────────────────

  function screenLogin() {
    return '<div class="rfl-screen">' +
      '<h2 class="rfl-h2">Para crear tu librería necesitas una cuenta.</h2>' +
      '<p class="rfl-p">Así tus cursos quedan guardados y los puedes leer en la Academia con el tutor.</p>' +
      '<div class="rfl-actions"><button class="rfl-btn rfl-btn--primary" data-action="go-usuario">Iniciar sesión o crear cuenta →</button></div>' +
    '</div>';
  }

  function screenForm() {
    var a = state.answers;
    var cards = PROPOSITOS.map(function (o) {
      var sel = a.proposito === o.id ? ' rfl-card--selected' : '';
      return '<button class="rfl-card' + sel + '" data-answer="proposito" data-value="' + o.id + '">' +
        '<div class="rfl-card-title">' + o.title + '</div></button>';
    }).join('');

    var pills = CONOCIMIENTOS.map(function (o) {
      var sel = a.conocimiento === o.id ? ' rfl-pill--selected' : '';
      return '<button class="rfl-pill' + sel + '" data-answer="conocimiento" data-value="' + o.id + '">' + esc(o.label) + '</button>';
    }).join('');

    var estilos = ESTILOS.map(function (o) {
      var sel = a.estilo === o.id ? ' rfl-pill--selected' : '';
      return '<button class="rfl-pill' + sel + '" data-answer="estilo" data-value="' + o.id + '">' + esc(o.label) + '</button>';
    }).join('');

    var registro = [['divulgativo', 'Divulgativo'], ['tecnico', 'Técnico']].map(function (o) {
      var sel = a.tecnico === o[0] ? ' rfl-pill--selected' : '';
      return '<button class="rfl-pill' + sel + '" data-answer="tecnico" data-value="' + o[0] + '">' + o[1] + '</button>';
    }).join('');

    var refs = [['si', 'Sí'], ['no', 'No']].map(function (o) {
      var sel = a.referencias === o[0] ? ' rfl-pill--selected' : '';
      return '<button class="rfl-pill' + sel + '" data-answer="referencias" data-value="' + o[0] + '">' + o[1] + '</button>';
    }).join('');

    return '<div class="rfl-screen">' +
      '<p class="rfl-p">Tres preguntas y te armamos un curso de <strong>cinco documentos de cinco minutos</strong>. Empiezas a leer el primero mientras se escriben los demás.</p>' +

      '<label class="rfl-label" for="rfl-tema">1. ¿Qué quieres aprender?</label>' +
      '<input type="text" class="rfl-input" id="rfl-tema" maxlength="120" placeholder="Ej: Fórmula 1" value="' + esc(a.tema) + '">' +
      '<div class="rfl-chips">' + TEMAS_SUGERIDOS.map(function (c) {
        return '<button class="rfl-chip" data-fill="tema" data-value="' + esc(c) + '">' + esc(c) + '</button>';
      }).join('') + '</div>' +

      '<div class="rfl-label">2. ¿Para qué?</div>' +
      '<div class="rfl-cards">' + cards + '</div>' +

      '<div class="rfl-label">3. ¿Cuánto sabes del tema?</div>' +
      '<div class="rfl-row">' + pills + '</div>' +

      '<details class="rfl-more">' +
        '<summary>Más opciones (estilo, registro, referencias)</summary>' +
        '<div class="rfl-label">Estilo de escritura</div><div class="rfl-row">' + estilos + '</div>' +
        '<div class="rfl-label">Registro</div><div class="rfl-row">' + registro + '</div>' +
        '<div class="rfl-label">¿Referencias bibliográficas al final?</div><div class="rfl-row">' + refs + '</div>' +
        '<label class="rfl-label" for="rfl-atraccion">¿Qué te atrae del tema? (opcional)</label>' +
        '<textarea class="rfl-input rfl-textarea" id="rfl-atraccion" maxlength="300" placeholder="Ej: cómo los equipos diseñan estrategias distintas cada temporada.">' + esc(a.atraccion) + '</textarea>' +
      '</details>' +

      '<div class="rfl-actions">' +
        '<button class="rfl-btn rfl-btn--primary" data-action="create">Crear mi curso →</button>' +
      '</div>' +
    '</div>';
  }

  function planItem(doc) {
    var key = String(doc.order);
    var st = state.docs[key];
    var status = st === 'ready'
      ? '<span class="rfl-plan-status rfl-plan-status--ready">✓ Listo</span>'
      : st === 'working'
        ? '<span class="rfl-plan-status">✍ Escribiéndose…</span>'
        : st === 'error'
          ? '<span class="rfl-plan-status rfl-plan-status--error">No se pudo escribir</span>'
          : '<span class="rfl-plan-status">En espera</span>';

    var read = st === 'ready'
      ? '<div class="rfl-actions" style="margin-top:8px;justify-content:flex-start;">' +
          '<button class="rfl-btn rfl-btn--ghost" data-read="' + key + '">Leer aquí</button>' +
          '<a class="rfl-btn rfl-btn--ghost" href="' + ACADEMIA_URL + '#lib=' + esc(state.libraryId) + '/' + key + '" target="_blank" rel="noopener">Leer con el tutor ↗</a>' +
        '</div>'
      : '';

    return '<li class="rfl-plan-item">' +
      '<div class="rfl-plan-head"><span class="rfl-plan-title">' + doc.order + '. ' + esc(doc.title) + '</span>' + status + '</div>' +
      (doc.summary ? '<p class="rfl-plan-summary">' + esc(doc.summary) + '</p>' : '') +
      (doc.ideas_fuerza && doc.ideas_fuerza.length
        ? '<ul class="rfl-plan-ideas">' + doc.ideas_fuerza.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>'
        : '') +
      read +
    '</li>';
  }

  function progressNote() {
    var n = readyCount();
    if (state.finalized) {
      return state.finalStatus === 'ready'
        ? 'Tu curso está completo y ya está en tu Academia.'
        : 'Tu curso quedó con ' + n + ' de 5 documentos. Ya está en tu Academia.';
    }
    if (!state.outline) return 'Diseñando el plan…';
    if (n === 0) return 'Escribiendo el documento 1. Tarda alrededor de un minuto.';
    return n + ' de 5 documentos listos. Los demás se escriben mientras lees.';
  }

  function screenPlan() {
    if (!state.outline) {
      return '<div class="rfl-screen rfl-screen--loader">' +
        (state.error ? '' : LDEspera.icono('conversar')) +
        '<h2 class="rfl-h2">Diseñando tu curso sobre «' + esc(state.answers.tema) + '»…</h2>' +
        '<p class="rfl-p rfl-p--muted">En unos segundos verás los cinco documentos y sus ideas fuerza.</p>' +
        (state.error ? '<p class="rfl-error">' + esc(state.error) + '</p><div class="rfl-actions"><button class="rfl-btn rfl-btn--primary" data-action="retry">Reintentar</button><button class="rfl-btn rfl-btn--ghost" data-action="restart">Volver</button></div>' : '') +
      '</div>';
    }

    var docs = (state.outline.documents || []).slice().sort(function (a, b) { return a.order - b.order; });
    var firstReady = state.docs['1'] === 'ready';

    return '<div class="rfl-screen">' +
      '<div class="rfl-eyebrow">Tu curso</div>' +
      '<h2 class="rfl-h2">' + esc(state.outline.title || state.answers.tema) + '</h2>' +
      '<p class="rfl-progress-note">' + esc(progressNote()) + '</p>' +
      (firstReady && !state.finalized
        ? '<div class="rfl-actions" style="justify-content:flex-start;"><button class="rfl-btn rfl-btn--primary" data-read="1">Empezar a leer el documento 1 →</button></div>'
        : '') +
      (state.finalized
        ? '<div class="rfl-actions" style="justify-content:flex-start;"><a class="rfl-btn rfl-btn--primary" href="' + ACADEMIA_URL + '#lib=' + esc(state.libraryId) + '/1">Abrir en la Academia →</a><button class="rfl-btn rfl-btn--ghost" data-action="new-course">Crear otro curso</button></div>'
        : '') +
      '<ol class="rfl-plan">' + docs.map(planItem).join('') + '</ol>' +
      (state.error ? '<p class="rfl-error">' + esc(state.error) + '</p><div class="rfl-actions"><button class="rfl-btn rfl-btn--ghost" data-action="retry">Reintentar los que faltan</button></div>' : '') +
    '</div>';
  }

  function screenReading() {
    var r = state.reading;
    return '<div class="rfl-screen">' +
      '<div class="rfl-actions" style="justify-content:space-between;">' +
        '<button class="rfl-btn rfl-btn--ghost" data-action="back-plan">← Plan del curso</button>' +
        '<a class="rfl-btn rfl-btn--ghost" href="' + ACADEMIA_URL + '#lib=' + esc(state.libraryId) + '/' + r.order + '" target="_blank" rel="noopener">Leer con el tutor ↗</a>' +
      '</div>' +
      '<p class="rfl-progress-note" id="rfl-reading-progress">' + esc(progressNote()) + '</p>' +
      '<article class="rfl-reader">' +
        '<div class="rfl-eyebrow">Documento ' + r.order + ' de 5</div>' +
        '<h2>' + esc(r.title) + '</h2>' +
        (r.html || LDEspera.html('leer')) +
      '</article>' +
      '<p class="rfl-p rfl-p--muted">¿Algo no te quedó claro? Ábrelo en la Academia con el tutor: marca el fragmento y pregúntale.</p>' +
      '<div class="rfl-actions" style="justify-content:space-between;">' +
        '<button class="rfl-btn rfl-btn--ghost" data-action="back-plan">← Plan del curso</button>' +
        (state.docs[String(r.order + 1)] === 'ready'
          ? '<button class="rfl-btn rfl-btn--primary" data-read="' + (r.order + 1) + '">Documento ' + (r.order + 1) + ' →</button>'
          : '') +
      '</div>' +
    '</div>';
  }

  // ─── Render ────────────────────────────────────────

  function render() {
    var root = getRoot();
    if (!root) return;
    var body;
    if (!isLoggedIn()) body = screenLogin();
    else if (state.phase === 'reading' && state.reading) body = screenReading();
    else if (state.phase === 'plan' || state.phase === 'done') body = screenPlan();
    else body = screenForm();
    root.innerHTML = '<div class="rfl-wrap"><div class="rfl-body" id="rfl-body">' + body + '</div></div>';
  }

  // En lectura no se re-renderiza todo (perdería la posición):
  // solo se actualiza la nota de progreso.
  function refresh() {
    if (!mounted) return;
    if (state.phase === 'reading' && state.reading) {
      var el = document.getElementById('rfl-reading-progress');
      if (el) el.textContent = progressNote();
      return;
    }
    render();
  }

  function showFormError(msg) {
    var body = document.getElementById('rfl-body');
    if (!body) return;
    var existing = body.querySelector('.rfl-error');
    if (existing) existing.remove();
    var div = document.createElement('div');
    div.className = 'rfl-error';
    div.textContent = msg;
    body.appendChild(div);
  }

  // ─── Generación ────────────────────────────────────

  function payload() {
    var a = state.answers;
    return {
      title: (a.tema || '').trim(),
      libraryId: state.libraryId || undefined,
      params: {
        tema: (a.tema || '').trim(),
        proposito: a.proposito,
        conocimiento: a.conocimiento,
        dificultad: DIFICULTAD_POR_CONOCIMIENTO[a.conocimiento] || 'intermedio',
        atraccion: a.atraccion || '',
        tecnico: a.tecnico || DEFAULTS.tecnico,
        estilo: a.estilo || DEFAULTS.estilo,
        referencias: a.referencias || DEFAULTS.referencias
      }
    };
  }

  async function ensureOutline() {
    if (state.outline && state.libraryId) return;
    var res = await ApiClient.post('reyfilosofo', '/library/generate-outline', payload());
    if (!res || !res.libraryId || !res.outline) throw new Error('No se pudo diseñar el plan del curso.');
    state.libraryId = res.libraryId;
    state.outline = res.outline;
    saveDraft();
    refresh();
  }

  async function generateDoc(index) {
    var key = String(index + 1);
    state.docs[key] = 'working';
    refresh();
    for (var attempt = 0; attempt < 2; attempt++) {
      try {
        var res = await ApiClient.post('reyfilosofo', '/library/generate-document', {
          libraryId: state.libraryId,
          index: index
        });
        if (res && res.document) {
          state.docs[key] = 'ready';
          saveDraft();
          refresh();
          return true;
        }
      } catch (e) {
        // Sin cupo o presupuesto de IA: se detiene aquí, sin cerrar el curso, para seguir otro día.
        if (e.status === 429) { delete state.docs[key]; saveDraft(); throw e; }
        console.warn('[LIBRERIA] Documento ' + key + ', intento ' + (attempt + 1) + ':', e.message);
      }
      if (attempt === 0) await sleep(RETRY_PAUSE_MS);
    }
    state.docs[key] = 'error';
    saveDraft();
    refresh();
    return false;
  }

  async function run() {
    if (running) return;
    running = true;
    state.error = null;
    try {
      await ensureOutline();

      var didCall = false;
      for (var i = 0; i < 5; i++) {
        if (state.docs[String(i + 1)] === 'ready') continue;
        if (didCall) await sleep(PAUSE_BETWEEN_DOCS_MS); // límite de la IA
        await generateDoc(i);
        didCall = true;
      }

      if (readyCount() === 5 || Object.keys(state.docs).length === 5) {
        var fin = await ApiClient.post('reyfilosofo', '/library/finalize', { libraryId: state.libraryId });
        state.finalized = true;
        state.finalStatus = fin && fin.status;
        if (readyCount() < 5) {
          state.error = 'Algunos documentos no se pudieron escribir. Puedes reintentarlo más tarde desde Mi Biblioteca.';
        }
        if (state.phase !== 'reading') state.phase = 'done';
        saveDraft();
      }
    } catch (err) {
      state.error = (err && err.message) || 'Ocurrió un error inesperado.';
      saveDraft();
    } finally {
      running = false;
      refresh();
    }
  }

  async function openDoc(order) {
    state.phase = 'reading';
    state.reading = { order: order, title: '', html: '' };
    var doc = (state.outline && state.outline.documents || []).filter(function (d) { return Number(d.order) === order; })[0];
    if (doc) state.reading.title = doc.title;
    render();
    window.scrollTo(0, 0);
    try {
      var data = await ApiClient.get('reyfilosofo', '/library/' + state.libraryId + '/document/' + order);
      if (data && data.document && state.reading && state.reading.order === order) {
        state.reading.title = data.document.title || state.reading.title;
        state.reading.html = mdToHtml(data.document.content_md);
        render();
      }
    } catch (e) {
      if (state.reading) state.reading.html = '<p class="rfl-error">No se pudo cargar el documento: ' + esc(e.message) + '</p>';
      render();
    }
  }

  // ─── Eventos ───────────────────────────────────────

  function onCreate() {
    var a = state.answers;
    a.tema = (document.getElementById('rfl-tema') || {}).value || a.tema;
    a.tema = String(a.tema || '').trim();
    var atr = document.getElementById('rfl-atraccion');
    if (atr) a.atraccion = atr.value.trim();

    if (!a.tema) return showFormError('Escribe un tema.');
    if (!a.proposito) return showFormError('Elige para qué quieres el curso.');
    if (!a.conocimiento) return showFormError('Elige cuánto sabes del tema.');

    state.phase = 'plan';
    saveDraft();
    render();
    run();
  }

  function onAnswer(field, value) {
    var tema = document.getElementById('rfl-tema');
    if (tema) state.answers.tema = tema.value;
    var atr = document.getElementById('rfl-atraccion');
    if (atr) state.answers.atraccion = atr.value;
    var details = document.querySelector('.rfl-more');
    var wasOpen = details && details.open;

    state.answers[field] = value;
    saveDraft();
    render();

    if (wasOpen) {
      var d = document.querySelector('.rfl-more');
      if (d) d.open = true;
    }
  }

  function bindEvents() {
    var root = getRoot();
    if (!root || root._rflBound) return;
    root._rflBound = true;

    root.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-action],[data-answer],[data-fill],[data-read]');
      if (!t) return;

      if (t.dataset.read) { openDoc(Number(t.dataset.read)); return; }

      switch (t.dataset.action) {
        case 'create': onCreate(); return;
        case 'retry': run(); render(); return;
        case 'back-plan':
          state.phase = state.finalized ? 'done' : 'plan';
          state.reading = null;
          render();
          return;
        case 'restart':
          state = freshState();
          clearDraft();
          render();
          return;
        case 'new-course':
          if (running) return;
          state = freshState();
          clearDraft();
          render();
          return;
        case 'go-usuario':
          if (window.ReyFilosofo && window.ReyFilosofo.navigateTo) window.ReyFilosofo.navigateTo('usuario');
          return;
      }

      if (t.dataset.fill === 'tema') {
        state.answers.tema = t.dataset.value;
        var input = document.getElementById('rfl-tema');
        if (input) input.value = t.dataset.value;
        saveDraft();
        return;
      }
      if (t.dataset.answer) { onAnswer(t.dataset.answer, t.dataset.value); return; }
    });

    root.addEventListener('input', function (ev) {
      if (ev.target.id === 'rfl-tema') { state.answers.tema = ev.target.value; saveDraft(); }
      if (ev.target.id === 'rfl-atraccion') { state.answers.atraccion = ev.target.value; saveDraft(); }
    });
  }

  // ─── Ciclo de vida ─────────────────────────────────

  function mount() {
    mounted = true;
    if (!running) loadDraft();
    render();
    bindEvents();

    // Reanudar una generación interrumpida (pestaña cerrada o recarga).
    if (!running && isLoggedIn() && (state.phase === 'plan' || state.phase === 'reading') && !state.finalized) {
      if (state.phase === 'reading') { state.phase = 'plan'; render(); }
      run();
    }
  }

  function unmount() {
    // La generación sigue en segundo plano mientras la página esté abierta.
    mounted = false;
  }

  window.ReyFilosofoLibreria = {
    mount: mount,
    unmount: unmount,
    reset: function () { state = freshState(); clearDraft(); render(); },
    getState: function () { return JSON.parse(JSON.stringify(state)); }
  };
})();

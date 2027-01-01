/* =========================================================
   REY FILÓSOFO · HIPÓTESIS DE APRENDIZAJE
   Contrato: docs/contracts/rey-filosofo/hipotesis-aprendizaje-v1.md

   Tres vistas:
   - aprendizaje        → "Cómo te acompaña" (explicación paso a paso)
   - perfil-aprendizaje → tu hipótesis, su porqué, cuestionarla, tu expediente
   - zdp                → tu zona de desarrollo próximo por documento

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

  function api(method, endpoint, body) {
    if (!window.ApiClient || typeof ApiClient.request !== 'function') {
      return Promise.reject(new Error('ApiClient no está disponible.'));
    }
    var q = sessionQuery();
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
  // Microtests: cuáles hizo la persona
  // ─────────────────────────────────────────────────────────

  function microtestStatus() {
    var lista = window.RF_MICROTESTS || [];
    if (!window.LearningProfileService || typeof LearningProfileService.getFullContext !== 'function') {
      return Promise.resolve({ lista: lista, hechos: null });
    }
    return Promise.resolve(LearningProfileService.getFullContext())
      .then(function (ctx) {
        var hechos = (ctx && Array.isArray(ctx.completedTests)) ? ctx.completedTests : [];
        return { lista: lista, hechos: hechos };
      })
      .catch(function () { return { lista: lista, hechos: null }; });
  }

  // ─────────────────────────────────────────────────────────
  // Mi perfil de aprendizaje (una sola página, tres momentos)
  // ─────────────────────────────────────────────────────────

  var state = { data: null, evidencia: null, contesting: null, showEvidence: false, mt: null };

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
      '<details class="rf-hip-why"' + (h.estado !== 'inicial' ? ' open' : '') + '>' +
        '<summary>¿Por qué lo creemos?</summary>' +
        '<ul>' + (h.porque || []).map(function (x) { return '<li>' + frases(x) + '</li>'; }).join('') + '</ul>' +
        (h.actualizada ? '<div class="rf-hip-small">Última evidencia: ' + esc(h.actualizada) + ' · regla ' + esc(state.data.rule_version) + '</div>' : '') +
      '</details>' +
      '<div class="rf-hip-card-actions">' + actions + '</div>' +
    '</article>';
  }

  function emptyState(texto) {
    return '<div class="rf-hip-empty">' +
      '<p>' + texto + '</p>' +
      '<div class="rf-hip-actions">' +
        '<a class="rf2-btn rf2-btn--primary" href="' + ACADEMIA_URL + '">Leer en la Academia →</a>' +
      '</div>' +
    '</div>';
  }

  function evidenceSection() {
    if (!state.showEvidence) {
      return '<section class="rf-hip-section" id="rf-expediente">' +
        '<h2 class="rf-hip-h2">Tu expediente</h2>' +
        '<p class="rf-hip-small">Todo lo anterior se calcula desde estas evidencias: tus microtests y tus explicaciones al leer. Puedes revisarlas y borrarlas; si borras una, tu perfil se recalcula sin ella.</p>' +
        '<button class="rf2-btn" data-rf-hip-evidence="1">Ver mi evidencia</button>' +
      '</section>';
    }

    var list = state.evidencia || [];
    var items = list.length
      ? '<ul class="rf-hip-evidence">' + list.map(function (ev) {
          return '<li class="rf-hip-evidence-item" data-i18n-partes>' +
            '<div>' +
              '<div>' + frases(ev.descripcion) + '</div>' +
              (ev.texto ? '<div class="rf-hip-quote" data-no-i18n>«' + esc(ev.texto) + '»</div>' : '') +
              '<div class="rf-hip-small">' + '<span data-no-i18n>' + esc(formatFecha(ev.fecha)) + '</span>' + (ev.juez === 'ia' ? ' · <span>interpretado por el tutor (IA)</span>' : '') + '</div>' +
            '</div>' +
            '<button class="rf-hip-link rf-hip-link--danger" data-rf-hip-delete="' + esc(ev.id) + '" aria-label="Borrar esta evidencia">Borrar</button>' +
          '</li>';
        }).join('') + '</ul>'
      : '<p class="rf-hip-small">No hay evidencia registrada.</p>';

    return '<section class="rf-hip-section" id="rf-expediente">' +
      '<h2 class="rf-hip-h2">Tu expediente</h2>' +
      items +
      (list.length ? '<button class="rf-hip-link rf-hip-link--danger" data-rf-hip-delete-all="1">Borrar toda mi evidencia</button>' : '') +
    '</section>';
  }


  function seccionMicrotests() {
    var mt = state.mt || { lista: [], hechos: null };
    var total = mt.lista.length || 5;
    var hechos = mt.hechos || [];
    var n = mt.hechos ? mt.lista.filter(function (t) { return hechos.indexOf(t.id) !== -1; }).length : null;
    var chips = mt.lista.map(function (t) {
      var ok = hechos.indexOf(t.id) !== -1;
      return '<li class="rf-mt-chip' + (ok ? ' rf-mt-chip--ok' : '') + '">' + (ok ? '<span aria-hidden="true">✓</span> ' : '') + '<span>' + esc(t.title) + '</span></li>';
    }).join('');
    var estado = n === null ? ''
      : (n === total ? '<p class="rf-hip-small">Completaste los ' + total + '. Tu punto de partida está listo.</p>'
                     : '<p class="rf-hip-small">Llevas ' + n + ' de ' + total + '.</p>');
    var boton = (n === null || n < total)
      ? '<button class="rf2-btn' + (n === 0 ? ' rf2-btn--primary' : '') + '" data-rf-hip-nav="microtests">' + (n === 0 ? 'Hacer el primer microtest' : (n === null ? 'Ver los microtests' : 'Hacer el siguiente')) + '</button>'
      : '<button class="rf2-btn" data-rf-hip-nav="microtests">Ver mis microtests</button>';
    return '<section class="rf-hip-section rf-step-section">' +
      '<div class="rf-step-label">Punto de partida</div>' +
      '<h2 class="rf-hip-h2">Una primera intuición</h2>' +
      '<p>Cinco actividades breves preguntan cómo prefieres entrar a un contenido nuevo. Son opcionales y no tienen puntaje: solo abren tu perfil.</p>' +
      (chips ? '<ul class="rf-mt-chips" data-i18n-partes>' + chips + '</ul>' : '') + estado +
      '<div class="rf-hip-actions">' + boton + '</div>' +
    '</section>';
  }

  // Módulos que alimentan el perfil. Todos pesan lo mismo: el perfil no
  // privilegia un ámbito (lectura) sobre otro (matemática, comparación…).
  var MODULOS = [
    { id: 'academia', nombre: 'Academia', que: 'Leer y comprender', url: '/pages/archive-template.html' },
    { id: 'principia', nombre: 'Principia Matemática', que: 'La matemática como lenguaje', url: '/pages/principia.html' },
    { id: 'parecido', nombre: '¿En qué se parece?', que: 'Comparar con la mirada de Bateson', url: '/pages/en-que-se-parece.html' },
    { id: 'logos', nombre: 'Logos', que: 'Entender un desacuerdo', url: '/pages/logos.html' },
    { id: 'sophia', nombre: 'Sophia', que: 'Examinar tu razonamiento', url: '/pages/sophia.html' },
    { id: 'clio', nombre: 'Clío', que: '¿Qué hay detrás de lo que te inquieta?', url: '/pages/clio.html' },
    { id: 'agora', nombre: 'Ágora', que: 'Conversar entre distintos', url: '/pages/agora.html' }
  ];

  function seccionModulo(m, inner, cuantas) {
    return '<section class="rf-hip-section rf-mod-section" id="rf-mod-' + m.id + '">' +
      '<div class="rf-mod-head"><div><div class="rf-step-label">' + esc(m.que) + '</div>' +
      '<h2 class="rf-hip-h2">' + esc(m.nombre) + '</h2></div>' +
      '<a class="rf-hip-small rf-mod-link" href="' + m.url + '">Ir al módulo →</a></div>' +
      inner + '</section>';
  }

  function porHabilidad(lista) {
    var g = [], por = {};
    lista.forEach(function (h) { var k = h.habilidad || 'examinar'; if (!por[k]) { por[k] = []; g.push(k); } por[k].push(h); });
    return g.map(function (k) { return '<h4 class="rf-hip-h3" data-i18n-partes>' + frases(por[k][0].habilidad_nombre || 'Cómo examinas las ideas') + '</h4>' + por[k].map(hypothesisCard).join(''); }).join('');
  }

  function renderPerfil(root) {
    var d = state.data;
    var hip = d.hipotesis || [];
    var formas = hip.filter(function (h) { return h.tipo === 'forma'; });
    var zdps = hip.filter(function (h) { return h.tipo === 'zdp' && h.ambito !== 'matematica' && h.ambito !== 'comparacion'; });
    var comps = hip.filter(function (h) { return h.ambito === 'comparacion'; });
    var mats = hip.filter(function (h) { return h.ambito === 'matematica'; });
    var lecturas = hip.filter(function (h) { return h.ambito === 'lectura_libre'; });
    var curs = hip.filter(function (h) { return h.ambito === 'curiosidad'; });
    var examen = hip.filter(function (h) { return h.ambito === 'examen'; });
    var zonas = d.zonas || {};
    var porModulo = { academia: zdps.length + lecturas.length, principia: mats.length + curs.length, parecido: comps.length };

    var html = '<div class="rf-hip">' +
      '<p class="rf-hip-lead">Tu perfil reúne lo que haces en cada módulo de LogoDemocracy. Ninguno pesa más que otro: cada uno muestra una forma distinta de pensar. Cada afirmación trae su porqué, y si algo no te representa, lo puedes decir.</p>';

    html += '<nav class="rf-mod-grid" data-i18n-partes aria-label="Tu perfil por módulo">' + MODULOS.map(function (m) {
      var n = porModulo[m.id] || 0;
      var activo = porModulo.hasOwnProperty(m.id);
      return '<a class="rf-mod-card' + (n ? ' is-on' : '') + '" href="' + (activo ? '#rf-mod-' + m.id : m.url) + '">' +
        '<strong>' + esc(m.nombre) + '</strong>' +
        '<small>' + (n ? n + (n === 1 ? ' observación' : ' observaciones') : (activo ? 'Aún sin observaciones' : 'Pronto en tu perfil')) + '</small></a>';
    }).join('') + '</nav>';

    html += seccionMicrotests();
    html += '<section class="rf-hip-section rf-step-section">' +
      '<h3 class="rf-hip-h3">Cómo abordas un contenido</h3>' +
      (formas.length
        ? formas.map(hypothesisCard).join('')
        : '<p class="rf-hip-small">Aparecerá aquí cuando hagas el primer microtest. Después se pone a prueba con lo que haces en cada módulo.</p>') +
    '</section>';

    // «El rey sin reino»: cómo examina la persona lo que otros dan por hecho.
    html += '<section class="rf-hip-section rf-step-section" id="rf-examen" data-modulo="viaje">' +
      '<h3 class="rf-hip-h3">Lo que muestran tus viajes</h3>' +
      (examen.length
        ? '<p>Viene de tu viaje en la nave Ulises. El tutor lo usa para elegir qué preguntarte; si algo no te representa, dilo y deja de usarlo.</p>' + porHabilidad(examen) +
          '<div class="rf-hip-actions"><a class="rf2-btn" href="/pages/viaje.html">Volver al viaje</a></div>'
        : '<p class="rf-hip-small">Aparece al terminar «El rey sin reino», un viaje de cinco capítulos. Antes no, porque saberlo cambiaría cómo juegas.</p>' +
          '<div class="rf-hip-actions"><a class="rf2-btn" href="/pages/viaje.html">Ir al viaje</a></div>') +
    '</section>';

    var leyenda = ['autonomia', 'zdp', 'apoyo_alto'].map(function (z) {
      return zonas[z] ? '<li><span class="rf-hip-zone rf-hip-zone--' + z + '">' + esc(zonas[z].nombre) + '</span> ' + frases(zonas[z].texto) + '</li>' : '';
    }).join('');
    var abiertos = d.episodios && d.episodios.abiertos;
    html += seccionModulo(MODULOS[0],
      '<h3 class="rf-hip-h3" id="rf-zdp">Dónde estás creciendo al leer</h3>' +
      '<p>Tu zona de desarrollo próximo es la distancia entre lo que ya logras solo y lo que logras con un poco de ayuda (la idea es del psicólogo Lev Vygotsky). Se calcula con cuánta ayuda del tutor necesitaste para explicar con tus palabras la idea de un texto. No es una nota: cambia con cada lectura.</p>' +
      (leyenda ? '<ul class="rf-zone-list" data-i18n-partes>' + leyenda + '</ul>' : '') +
      (zdps.length
        ? zdps.map(hypothesisCard).join('')
        : emptyState(abiertos
            ? 'Tienes ' + abiertos + ' ' + (abiertos === 1 ? 'pregunta abierta' : 'preguntas abiertas') + ' con el tutor. Para que cuenten, termina explicando la idea con tus palabras.'
            : 'Se llena cuando lees en la Academia, le preguntas al tutor y explicas una idea con tus palabras.')) +
      '<h3 class="rf-hip-h3" id="rf-lectura">Cómo lees por tu cuenta</h3>' +
      '<p>Viene de los libros completos y de la biblioteca para leer con tus hijos de la Academia. No hay nota: miramos cuánto lees, en qué formato y si escribes lo que te quedó.</p>' +
      (lecturas.length
        ? lecturas.map(hypothesisCard).join('')
        : '<p class="rf-hip-small">Se llena cuando abres un libro completo o una historia en la Academia.</p>'));

    html += seccionModulo(MODULOS[1],
      '<p>El diagnóstico abre la hipótesis y cada ejercicio que resuelves (sin ayuda, con pistas o viendo la solución) la confirma o la corrige.</p>' +
      (mats.length ? mats.map(hypothesisCard).join('') : emptyState('Se llena cuando haces el diagnóstico o practicas en Principia Matemática.')) +
      (curs.length
        ? '<h3 class="rf-hip-h3" id="rf-curiosidad">Lo que despierta tu curiosidad</h3>' +
          '<p>Viene de la Historia de los números. No es una nota ni cuenta como dominio: solo dice qué te atrae.</p>' + curs.map(hypothesisCard).join('')
        : ''));

    html += seccionModulo(MODULOS[2],
      '<p>Se compara el nivel al que llegas por tu cuenta (tu intuición, antes del análisis) con el que alcanzas con apoyo (tu formulación final). Los niveles son tres: superficie, estructura y la pauta que conecta.</p>' +
      (comps.length ? comps.map(hypothesisCard).join('') : '<p class="rf-hip-small">Se llena cuando comparas dos cosas y, al final, escribes tu formulación.</p>'));

    html += '<section class="rf-hip-section rf-mod-section"><h2 class="rf-hip-h2">Los demás módulos</h2>' +
      '<p>Logos, Sophia, Clío y Ágora se irán sumando a tu perfil con sus propias observaciones e insignias.</p></section>';

    html += evidenceSection();

    html += '<details class="rf-hip-why rf-legend-details"><summary>¿Qué significan los estados?</summary><ul data-i18n-partes>' +
      Object.keys(ESTADOS).map(function (k) { return '<li>' + badge(k) + ' ' + frases(ESTADOS[k].help) + '</li>'; }).join('') +
      '</ul></details>';

    html += '</div>';
    root.innerHTML = html;
  }

  // ─────────────────────────────────────────────────────────
  // Inicio: el siguiente paso de cada persona
  // ─────────────────────────────────────────────────────────

  function renderSiguientePaso(el, data, mt) {
    var hip = (data && data.hipotesis) || [];
    var tieneForma = hip.some(function (h) { return h.tipo === 'forma'; });
    var tieneZdp = hip.some(function (h) { return h.tipo === 'zdp'; });
    var hechos = mt && mt.hechos ? mt.hechos.length : null;
    var titulo, texto, botones;

    var d = data && data.desafio;
    if (d && /^\/pages\/[a-z-]+\.html(#|$)/.test(d.enlace || '')) {   // algo justo a su alcance (zona.js)
      titulo = esc(d.titulo);
      texto = frases(d.texto);
      botones = '<a class="rf2-btn rf2-btn--primary" href="' + esc(d.enlace) + '">' + esc(d.boton) + ' →</a><button class="rf2-btn" data-rf-nav="perfil-aprendizaje">Ver mi perfil</button>';
    } else if (!data && hechos === null) {
      titulo = 'Por dónde seguir';
      texto = 'Lee un texto en la Academia y conversa con el tutor, o revisa tu perfil de aprendizaje.';
      botones = '<a class="rf2-btn rf2-btn--primary" href="' + ACADEMIA_URL + '">Ir a la Academia →</a><button class="rf2-btn" data-rf-nav="perfil-aprendizaje">Ver mi perfil</button>';
    } else if (!tieneForma && !hechos) {
      titulo = 'Tu primer paso: un microtest';
      texto = 'Cinco preguntas breves sobre cómo prefieres entrar a un contenido nuevo. Con eso se abre tu perfil de aprendizaje.';
      botones = '<button class="rf2-btn rf2-btn--primary" data-rf-nav="microtests">Hacer el primer microtest</button><a class="rf2-btn" href="' + ACADEMIA_URL + '">O empieza leyendo →</a>';
    } else if (!tieneZdp) {
      titulo = 'Ahora, lo importante: leer';
      texto = 'Ya hay una primera intuición sobre cómo aprendes. Ponla a prueba: lee un texto en la Academia, pregúntale al tutor lo que no entiendas y explica una idea con tus palabras.';
      botones = '<a class="rf2-btn rf2-btn--primary" href="' + ACADEMIA_URL + '">Ir a la Academia →</a><button class="rf2-btn" data-rf-nav="perfil-aprendizaje">Ver mi perfil</button>';
    } else {
      titulo = 'Tu perfil ya aprende de tus lecturas';
      texto = 'Revisa lo que hemos visto de ti y dinos si te representa. Cada lectura nueva lo ajusta.';
      botones = '<button class="rf2-btn rf2-btn--primary" data-rf-nav="perfil-aprendizaje">Ver mi perfil</button><a class="rf2-btn" href="' + ACADEMIA_URL + '">Seguir leyendo →</a>';
    }
    el.innerHTML = '<div class="rf-next-label">Tu siguiente paso</div>' +
      '<div class="rf-next-title">' + titulo + '</div>' +
      '<p class="rf-next-text" data-i18n-partes>' + texto + '</p>' +
      '<div class="rf2-actions">' + botones + '</div>';
  }

  function mountNext(el) {
    if (!el) return;
    el.innerHTML = '<p class="mt-hint">Preparando tu siguiente paso…</p>';
    Promise.all([
      api('GET', '/hipotesis').catch(function () { return null; }),
      microtestStatus()
    ]).then(function (r) { if (document.body.contains(el)) renderSiguientePaso(el, r[0], r[1]); });
  }

  // ─────────────────────────────────────────────────────────
  // Carga, eventos y montaje
  // ─────────────────────────────────────────────────────────

  var current = { view: null, root: null };

  function rerender() {
    if (!current.root || !state.data) return;
    renderPerfil(current.root);
  }

  var LEADS = {
    'perfil-aprendizaje': 'Tu perfil se arma en tres momentos: una primera intuición, lo que vamos viendo cuando lees y dónde estás creciendo.'
  };

  function showError() {
    if (!current.root) return;
    current.root.innerHTML =
      '<div class="rf-hip">' +
        (LEADS[current.view] ? '<p class="rf-hip-lead">' + LEADS[current.view] + '</p>' : '') +
        '<div class="rf-hip-empty">' +
          '<p>No pudimos cargar tus datos en este momento. Intenta de nuevo en unos segundos.</p>' +
          '<div class="rf-hip-actions"><button class="rf2-btn" data-rf-hip-retry="1">Reintentar</button></div>' +
        '</div>' +
      '</div>';
  }

  function load() {
    if (!current.root) return Promise.resolve();
    current.root.innerHTML = '<p class="mt-hint">Cargando tu perfil de aprendizaje…</p>';
    return Promise.all([api('GET', '/hipotesis'), microtestStatus()])
      .then(function (r) {
        state.data = r[0];
        state.mt = r[1];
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
    var t = ev.target.closest('[data-rf-hip-retry],[data-rf-hip-nav],[data-rf-hip-contest],[data-rf-hip-cancel],[data-rf-hip-send-contest],[data-rf-hip-withdraw],[data-rf-hip-evidence],[data-rf-hip-delete],[data-rf-hip-delete-all]');
    if (!t) return;

    if (t.dataset.rfHipRetry) { load(); return; }
    if (t.dataset.rfHipNav) {
      if (window.ReyFilosofo && window.ReyFilosofo.navigateTo) window.ReyFilosofo.navigateTo(t.dataset.rfHipNav);
      return;
    }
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
        .then(function () { return Promise.all([load(), loadEvidence()]); })
        .catch(function () { alert(T('No se pudo borrar. Intenta de nuevo.')); });
      return;
    }
    if (t.dataset.rfHipDeleteAll) {
      if (!confirm(T('¿Borrar TODA tu evidencia de aprendizaje? Tu hipótesis quedará vacía. Esto no se puede deshacer.'))) return;
      api('POST', '/evidencia/borrar-todo', { confirmar: true })
        .then(function () { state.evidencia = []; return load(); })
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

    if (!root._rfHipBound) {
      root._rfHipBound = true;
      root.addEventListener('click', onClick);
    }

    var p = load();
    if (opts && opts.focus === 'expediente') {
      p.then(function () { return loadEvidence(); }).then(function () {
        var el = document.getElementById('rf-expediente'); if (el) el.scrollIntoView({ behavior: 'smooth' });
      }).catch(function () {});
    } else if (opts && opts.focus === 'zdp') {
      p.then(function () { var el = document.getElementById('rf-zdp'); if (el) el.scrollIntoView({ behavior: 'smooth' }); });
    }
  }

  function unmount() {
    current.view = null;
    current.root = null;
  }

  // Se recarga cuando la persona termina un microtest.
  try {
    if (window.EventBus && typeof EventBus.on === 'function') {
      EventBus.on('microtest:completed', function () {
        if (current.root) load();
      });
    }
  } catch (e) {}

  window.ReyFilosofoHipotesis = {
    mount: mount,
    mountNext: mountNext,
    unmount: unmount,
    reload: load,
    frases: frases
  };
})();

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
      return d.toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch (e) { return ''; }
  }

  // ─────────────────────────────────────────────────────────
  // Vista: Cómo te acompaña
  // ─────────────────────────────────────────────────────────

  function renderComoFunciona(root) {
    var pasos = [
      {
        t: 'Una primera intuición: los microtests',
        p: 'Los microtests te preguntan cómo prefieres entrar a un contenido: por un ejemplo, por la idea general, comparándolo con algo que ya conoces o paso a paso. Con eso se abre una <strong>hipótesis inicial</strong>. Es solo un punto de partida: lo que una persona dice preferir no siempre es lo que mejor le funciona.'
      },
      {
        t: 'La prueba de verdad: leer',
        p: 'En la Academia lees documentos de unos cinco minutos. Cuando un fragmento no te queda claro, lo marcas y se lo preguntas al tutor. Esa pregunta abre un pequeño <strong>episodio de comprensión</strong>.'
      },
      {
        t: 'Tú eliges cuánta ayuda',
        p: 'El tutor no te entrega la respuesta de inmediato: primero te orienta y te da una pista. Si la necesitas, puedes pedir más: un ejemplo, una comparación, la idea general, el razonamiento paso a paso o, al final, la explicación completa. Cada peldaño es un poco más de ayuda.'
      },
      {
        t: 'Lo dices con tus palabras',
        p: 'El episodio se cierra cuando explicas la idea a tu manera. El tutor compara tu explicación con el texto y te dice qué captaste y qué falta. No hay notas ni puntajes.'
      },
      {
        t: 'Tu zona de desarrollo próximo',
        p: 'El psicólogo Lev Vygotsky llamó así a la distancia entre lo que logras solo y lo que logras con ayuda. Por eso importa <em>cuánta</em> ayuda necesitaste: si lo lograste sin ayuda, hay <strong>autonomía</strong>; si lo lograste con una pista o un ejemplo, estás en tu <strong>zona de desarrollo próximo</strong>, que es donde más se aprende; si necesitaste la explicación completa, hoy necesitas <strong>apoyo alto</strong>. No es una calificación: es un mapa de dónde conviene acompañarte, y cambia con cada texto.'
      },
      {
        t: 'La hipótesis se ajusta',
        p: 'Si lo que haces leyendo confirma lo que dijeron los microtests, la hipótesis queda <strong>sostenida</strong>. Si lo contradice, entra <strong>en revisión</strong> y el tutor sigue a la práctica, no al cuestionario. Los estados se dicen en palabras, nunca en porcentajes inventados.'
      },
      {
        t: 'Tú tienes la última palabra',
        p: 'Puedes ver cada hipótesis con su porqué y la evidencia que la sostiene. Si no te representa, la marcas y el tutor deja de usarla. Puedes borrar cualquier evidencia, o toda. No eres un dato: eres quien decide qué dice tu perfil.'
      },
      {
        t: 'Para qué sirve todo esto',
        p: 'Para pensar bien juntos, primero hay que pensar bien individualmente. Comprender un texto, reconstruir un argumento y descubrir lo que da por supuesto son la base del pensamiento crítico. Todo lo que hagas en LogoDemocracy (leer en la Academia y, más adelante, historietas, comparar autores en «En qué se parece» o aprender matemáticas jugando) alimentará esta misma hipótesis. Así te acompaña en tu camino como <strong>ciudadano aumentado</strong>.'
      }
    ];

    root.innerHTML =
      '<div class="rf-hip">' +
        '<p class="rf-hip-lead">El Rey Filósofo no te pone una nota ni te etiqueta. Construye una hipótesis sobre cómo aprendes, la pone a prueba con lo que haces y te la muestra para que la discutas. Así funciona, paso a paso.</p>' +
        '<ol class="rf-hip-steps">' +
          pasos.map(function (paso, i) {
            return '<li class="rf-hip-step">' +
              '<div class="rf-hip-step-num">' + (i + 1) + '</div>' +
              '<div class="rf-hip-step-body">' +
                '<h3 class="rf-hip-step-title">' + esc(paso.t) + '</h3>' +
                '<p>' + paso.p + '</p>' +
              '</div>' +
            '</li>';
          }).join('') +
        '</ol>' +
        '<div class="rf-hip-note">' +
          '<strong>Lo que todavía no hace.</strong> Por ahora, decidir si tu explicación captó la idea lo hace el tutor (una IA), y así se indica cada vez. ' +
          'El siguiente paso es comprobarlo también contra las ideas clave de cada documento, con una regla fija que se pueda repetir.' +
        '</div>' +
        '<div class="rf-hip-actions">' +
          '<a class="rf2-btn rf2-btn--primary" href="' + ACADEMIA_URL + '">Ir a la Academia →</a>' +
          '<button class="rf2-btn" data-rf-hip-nav="perfil-aprendizaje">Ver mi hipótesis</button>' +
        '</div>' +
      '</div>';
  }

  // ─────────────────────────────────────────────────────────
  // Vista: Hipótesis de aprendizaje
  // ─────────────────────────────────────────────────────────

  var state = { data: null, evidencia: null, contesting: null, showEvidence: false };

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

    return '<article class="rf-hip-card">' +
      '<header class="rf-hip-card-head">' +
        '<div class="rf-hip-card-title">' + esc(h.titulo) + '</div>' +
        badge(h.estado) +
      '</header>' +
      zona +
      '<p class="rf-hip-claim">' + esc(h.afirmacion) + '</p>' +
      '<details class="rf-hip-why"' + (h.estado !== 'inicial' ? ' open' : '') + '>' +
        '<summary>¿Por qué lo creemos?</summary>' +
        '<ul>' + (h.porque || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        (h.actualizada ? '<div class="rf-hip-small">Última evidencia: ' + esc(h.actualizada) + ' · regla ' + esc(state.data.rule_version) + '</div>' : '') +
      '</details>' +
      '<div class="rf-hip-card-actions">' + actions + '</div>' +
    '</article>';
  }

  function emptyState(texto) {
    return '<div class="rf-hip-empty">' +
      '<p>' + texto + '</p>' +
      '<div class="rf-hip-actions">' +
        '<button class="rf2-btn" data-rf-hip-nav="microtests">Hacer un microtest</button>' +
        '<a class="rf2-btn rf2-btn--primary" href="' + ACADEMIA_URL + '">Leer en la Academia →</a>' +
      '</div>' +
    '</div>';
  }

  function evidenceSection() {
    if (!state.showEvidence) {
      return '<section class="rf-hip-section">' +
        '<h2 class="rf-hip-h2">Tu expediente</h2>' +
        '<p class="rf-hip-small">Cada hipótesis se calcula desde estas evidencias. Puedes revisarlas y borrarlas; si las borras, la hipótesis cambia.</p>' +
        '<button class="rf2-btn" data-rf-hip-evidence="1">Ver mi evidencia</button>' +
      '</section>';
    }

    var list = state.evidencia || [];
    var items = list.length
      ? '<ul class="rf-hip-evidence">' + list.map(function (ev) {
          return '<li class="rf-hip-evidence-item">' +
            '<div>' +
              '<div>' + esc(ev.descripcion) + '</div>' +
              (ev.texto ? '<div class="rf-hip-quote">«' + esc(ev.texto) + '»</div>' : '') +
              '<div class="rf-hip-small">' + esc(formatFecha(ev.fecha)) + (ev.juez === 'ia' ? ' · interpretado por el tutor (IA)' : '') + '</div>' +
            '</div>' +
            '<button class="rf-hip-link rf-hip-link--danger" data-rf-hip-delete="' + esc(ev.id) + '" aria-label="Borrar esta evidencia">Borrar</button>' +
          '</li>';
        }).join('') + '</ul>'
      : '<p class="rf-hip-small">No hay evidencia registrada.</p>';

    return '<section class="rf-hip-section">' +
      '<h2 class="rf-hip-h2">Tu expediente</h2>' +
      items +
      (list.length ? '<button class="rf-hip-link rf-hip-link--danger" data-rf-hip-delete-all="1">Borrar toda mi evidencia</button>' : '') +
    '</section>';
  }

  function renderPerfil(root) {
    var d = state.data;
    var formas = (d.hipotesis || []).filter(function (h) { return h.tipo === 'forma'; });
    var zdps = (d.hipotesis || []).filter(function (h) { return h.tipo === 'zdp'; });

    var html = '<div class="rf-hip">' +
      '<p class="rf-hip-lead">Esto es lo que el Rey Filósofo cree, por ahora, sobre cómo aprendes. Cada afirmación trae su porqué. Si algo no te representa, dilo: tu palabra pesa más que la inferencia.</p>';

    if (!formas.length && !zdps.length) {
      html += emptyState('Todavía no hay evidencia. Empieza por un microtest o abre un documento de la Academia, pregúntale al tutor y explica una idea con tus palabras.');
    } else {
      if (formas.length) {
        html += '<section class="rf-hip-section"><h2 class="rf-hip-h2">Cómo abordas un contenido</h2>' +
          formas.map(hypothesisCard).join('') + '</section>';
      }
      if (zdps.length) {
        var lectura = zdps.filter(function (h) { return h.ambito === 'lectura'; });
        html += '<section class="rf-hip-section"><h2 class="rf-hip-h2">Comprensión lectora</h2>' +
          lectura.map(hypothesisCard).join('') +
          '<button class="rf2-btn" data-rf-hip-nav="zdp">Ver mi ZDP por documento</button>' +
          '</section>';
      }
    }

    html += evidenceSection() + '</div>';
    root.innerHTML = html;
  }

  // ─────────────────────────────────────────────────────────
  // Vista: ZDP
  // ─────────────────────────────────────────────────────────

  function renderZdp(root) {
    var d = state.data;
    var zdps = (d.hipotesis || []).filter(function (h) { return h.tipo === 'zdp'; });
    var zonas = d.zonas || {};

    var leyenda = '<div class="rf-hip-legend">' +
      ['autonomia', 'zdp', 'apoyo_alto', 'fuera_de_alcance'].map(function (z) {
        return zonas[z]
          ? '<div class="rf-hip-legend-item"><span class="rf-hip-zone rf-hip-zone--' + z + '">' + esc(zonas[z].nombre) + '</span> ' + esc(zonas[z].texto) + '</div>'
          : '';
      }).join('') +
    '</div>';

    var html = '<div class="rf-hip">' +
      '<p class="rf-hip-lead">Tu zona de desarrollo próximo es lo que todavía no logras solo, pero sí con un poco de ayuda. Aquí se calcula con cuánta ayuda lograste explicar con tus palabras las ideas de cada documento.</p>' +
      leyenda;

    if (!zdps.length) {
      var abiertos = d.episodios && d.episodios.abiertos;
      html += emptyState(
        abiertos
          ? 'Tienes ' + abiertos + ' ' + (abiertos === 1 ? 'pregunta abierta' : 'preguntas abiertas') + ' con el tutor. Para que cuenten, cierra el episodio con «Lo digo con mis palabras».'
          : 'Todavía no hay evidencia. Abre un documento de la Academia, marca un fragmento, pregúntale al tutor y termina explicando la idea con tus palabras.'
      );
    } else {
      html += zdps.map(hypothesisCard).join('');
    }

    html += '</div>';
    root.innerHTML = html;
  }

  // ─────────────────────────────────────────────────────────
  // Carga, eventos y montaje
  // ─────────────────────────────────────────────────────────

  var current = { view: null, root: null };

  function rerender() {
    if (!current.root || !state.data) return;
    if (current.view === 'zdp') renderZdp(current.root);
    else renderPerfil(current.root);
  }

  var LEADS = {
    'perfil-aprendizaje': 'Esto es lo que el Rey Filósofo cree, por ahora, sobre cómo aprendes. Cada afirmación trae su porqué, y si algo no te representa, puedes decirlo.',
    zdp: 'Tu zona de desarrollo próximo es lo que todavía no logras solo, pero sí con un poco de ayuda. Aquí se calcula con cuánta ayuda lograste explicar con tus palabras las ideas de cada documento.'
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
    current.root.innerHTML = '<p class="mt-hint">Cargando tu hipótesis de aprendizaje…</p>';
    return api('GET', '/hipotesis')
      .then(function (data) {
        state.data = data;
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
        .catch(function (err) { alert('No se pudo guardar: ' + err.message); t.disabled = false; });
      return;
    }
    if (t.dataset.rfHipWithdraw) {
      api('POST', '/retirar-cuestionamiento', { key: t.dataset.rfHipWithdraw })
        .then(function (data) {
          state.data = data;
          if (state.showEvidence) return loadEvidence();
          rerender();
        })
        .catch(function (err) { alert('No se pudo guardar: ' + err.message); });
      return;
    }
    if (t.dataset.rfHipEvidence) {
      loadEvidence().catch(function (err) { alert('No se pudo cargar la evidencia: ' + err.message); });
      return;
    }
    if (t.dataset.rfHipDelete) {
      if (!confirm('¿Borrar esta evidencia? Tu hipótesis se recalculará sin ella.')) return;
      api('DELETE', '/evidencia/' + encodeURIComponent(t.dataset.rfHipDelete))
        .then(function () { return Promise.all([load(), loadEvidence()]); })
        .catch(function (err) { alert('No se pudo borrar: ' + err.message); });
      return;
    }
    if (t.dataset.rfHipDeleteAll) {
      if (!confirm('¿Borrar TODA tu evidencia de aprendizaje? Tu hipótesis quedará vacía. Esto no se puede deshacer.')) return;
      api('POST', '/evidencia/borrar-todo', { confirmar: true })
        .then(function () { state.evidencia = []; return load(); })
        .catch(function (err) { alert('No se pudo borrar: ' + err.message); });
      return;
    }
  }

  function mount(view, root) {
    if (!root) return;
    current.view = view;
    current.root = root;
    state.contesting = null;
    state.showEvidence = false;

    if (!root._rfHipBound) {
      root._rfHipBound = true;
      root.addEventListener('click', onClick);
    }

    if (view === 'aprendizaje') {
      renderComoFunciona(root);
      return;
    }
    load();
  }

  function unmount() {
    current.view = null;
    current.root = null;
  }

  // Se recarga cuando la persona termina un microtest.
  try {
    if (window.EventBus && typeof EventBus.on === 'function') {
      EventBus.on('microtest:completed', function () {
        if (current.root && current.view !== 'aprendizaje') load();
      });
    }
  } catch (e) {}

  window.ReyFilosofoHipotesis = {
    mount: mount,
    unmount: unmount,
    reload: load
  };
})();

(function () {
  'use strict';

  var state = {
    selection: '',
    question: '',
    open: false
  };

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function getAsset() {
    return window.Academy &&
      typeof window.Academy.getCurrentCognitiveAsset === 'function'
      ? window.Academy.getCurrentCognitiveAsset()
      : null;
  }

  function getSelectedText() {
    var selection = window.getSelection ? window.getSelection() : null;
    if (!selection || selection.rangeCount === 0) return '';

    var text = String(selection.toString() || '').trim();
    if (!text) return '';

    var content = document.getElementById('content');
    if (!content) return '';

    var range = selection.getRangeAt(0);
    var node = range.commonAncestorContainer;
    var element = node.nodeType === 1 ? node : node.parentElement;

    if (!element || !content.contains(element)) return '';

    return text;
  }

  function captureSelection() {
    var text = getSelectedText();
    if (!text) return;

    state.selection = text;
    render();
  }

  function parseFrontmatter(rawText) {
    var text = String(rawText || '');
    var meta = {};
    var body = text;

    if (text.indexOf('---') !== 0) {
      return {
        meta: meta,
        body: body
      };
    }

    var end = text.indexOf('\n---', 3);

    if (end === -1) {
      return {
        meta: meta,
        body: body
      };
    }

    var frontmatter = text.slice(3, end).trim();
    body = text.slice(end + 4).trim();

    frontmatter.split('\n').forEach(function (line) {
      var match = line.match(/^([^:]+):\s*["']?(.*?)["']?\s*$/);

      if (!match) return;

      meta[match[1].trim()] = match[2].trim();
    });

    return {
      meta: meta,
      body: body
    };
  }

  function extractSection(body, heading, nextHeading) {
    var text = String(body || '');

    var startPattern = new RegExp(
      '^#\\s+' + heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$',
      'mi'
    );

    var startMatch = startPattern.exec(text);

    if (!startMatch) return '';

    var start = startMatch.index + startMatch[0].length;
    var remainder = text.slice(start);

    if (nextHeading) {
      var nextPattern = new RegExp(
        '^#\\s+' + nextHeading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$',
        'mi'
      );

      var nextMatch = nextPattern.exec(remainder);

      if (nextMatch) {
        remainder = remainder.slice(0, nextMatch.index);
      }
    }

    return remainder.trim();
  }

  function parseIdeas(body) {
    var section = extractSection(body, 'Ideas fuerza', null);

    if (!section) return [];

    return section
      .split('\n')
      .map(function (line) {
        return line.trim();
      })
      .filter(function (line) {
        return /^\d+\.\s+/.test(line);
      })
      .map(function (line) {
        return line.replace(/^\d+\.\s+/, '').trim();
      });
  }

  function getDocumentContext() {
    var asset = getAsset();

    if (!asset || !asset.asset) {
      return Promise.reject(
        new Error('No hay un documento activo en Academia.')
      );
    }

    var title = asset.asset.title || '';

    if (!title) {
      return Promise.resolve({
        available: false,
        meta: {},
        summary: '',
        ideas: []
      });
    }

    var contextFile =
      '/pages/academy/context/' +
      encodeURIComponent(title + '.md');

    return fetch(contextFile)
      .then(function (response) {
        if (!response.ok) {
          return {
            available: false,
            meta: {},
            summary: '',
            ideas: []
          };
        }

        return response.text();
      })
      .then(function (rawText) {
        if (!rawText || typeof rawText !== 'string') {
          return {
            available: false,
            meta: {},
            summary: '',
            ideas: []
          };
        }

        var parsed = parseFrontmatter(rawText);

        return {
          available: true,
          meta: parsed.meta,
          summary: extractSection(
            parsed.body,
            'Resumen',
            'Ideas fuerza'
          ),
          ideas: parseIdeas(parsed.body)
        };
      })
      .catch(function (error) {
        console.warn(
          'Cartero: no fue posible cargar el contexto documental.',
          error
        );

        return {
          available: false,
          meta: {},
          summary: '',
          ideas: []
        };
      });
  }

  function getPedagogicalContext() {
    if (
      typeof LearningProfileService === 'undefined' ||
      typeof LearningProfileService.getFullContext !== 'function'
    ) {
      return Promise.resolve('');
    }

    return LearningProfileService.getFullContext()
      .then(function (context) {
        var qualitative =
          context &&
          Array.isArray(context.microtestQualitative)
            ? context.microtestQualitative
            : [];

        var available = qualitative.filter(function (item) {
          return (
            item &&
            Array.isArray(item.indicators) &&
            item.indicators.length > 0 &&
            typeof item.interpretation === 'string' &&
            item.interpretation.trim()
          );
        });

        if (!available.length) {
          return '';
        }

        return available.map(function (item) {
          return item.title + ': ' + item.interpretation;
        }).join('\n');
      })
      .catch(function (error) {
        console.warn(
          'Cartero: no fue posible obtener contexto pedagógico.',
          error
        );

        return '';
      });
  }

  // Copia del activo del documento, con datos extra. El texto completo solo va en los
  // documentos públicos de la Academia; los de la biblioteca personal no se envían a la IA.
  function tutorAsset(asset, extra) {
    var copy = JSON.parse(JSON.stringify(asset));
    copy.asset = copy.asset || {};
    if (copy.metadata && copy.metadata.personalLibrary) delete copy.asset.content;
    Object.keys(extra || {}).forEach(function (k) {
      if (extra[k] !== undefined) copy.asset[k] = extra[k];
    });
    copy.conversation = [];
    return copy;
  }

  function buildPackage() {
    var asset = getAsset();

    if (!asset || !asset.asset) {
      return Promise.reject(
        new Error('No hay un documento activo en Academia.')
      );
    }

    var title = asset.asset.title || 'Documento';

    return Promise.all([
      getDocumentContext(),
      getPedagogicalContext()
    ]).then(function (results) {
      var documentContext = results[0];
      var pedagogicalContext = results[1];

      var lines = [
        'PAQUETE REY FILÓSOFO · CARTERO',
        '',
        'CONTEXTO DOCUMENTAL',
        'Título: ' + title,
        ''
      ];

      if (documentContext.available) {
        if (documentContext.meta.source) {
          lines.push('Fuente: ' + documentContext.meta.source);
        }

        if (documentContext.meta.document) {
          lines.push(
            'Documento: ' + documentContext.meta.document
          );
        }

        lines.push('');

        if (documentContext.summary) {
          lines.push(
            'Resumen:',
            documentContext.summary,
            ''
          );
        }

        if (documentContext.ideas.length) {
          lines.push('Ideas fuerza:');

          documentContext.ideas.forEach(function (idea) {
            lines.push('- ' + idea);
          });

          lines.push('');
        }
      } else {
        lines.push(
          'No hay una ficha de contexto documental disponible para este documento.',
          ''
        );
      }

      if (state.selection) {
        lines.push(
          'FRAGMENTO SELECCIONADO',
          state.selection,
          ''
        );
      } else {
        lines.push(
          'FRAGMENTO SELECCIONADO',
          '(La persona no marcó un fragmento: la pregunta es sobre el documento en general.)',
          ''
        );
      }

      lines.push(
        'PREGUNTA DEL USUARIO',
        state.question.trim()
      );

      if (pedagogicalContext) {
        lines.push(
          '',
          'CONTEXTO PEDAGÓGICO',
          pedagogicalContext
        );
      }

      return lines.join('\n');
    });
  }

  function render() {
    var panel = document.getElementById('academy-cartero');

    if (!panel) return;

    var documentMain = document.querySelector('main.document');

    if (documentMain) {
      documentMain.classList.toggle('cartero-open', !!state.open);
    }

    if (!state.open) {
      panel.innerHTML = '';
      panel.style.display = 'none';
      return;
    }

    panel.style.display = 'block';

    var fragmento = state.selection
      ? '<div class="ac-ask-frag">' +
          '<div class="ac-ask-frag-head">' +
            '<span>Fragmento elegido</span>' +
            '<button type="button" class="ac-ask-link" id="academy-cartero-clear">Quitar</button>' +
          '</div>' +
          '<div class="ac-ask-quote">' + escapeHtml(state.selection) + '</div>' +
        '</div>'
      : '<p class="ac-ask-hint">Opcional: si tu pregunta surge de una parte concreta, selecci&oacute;nala en el texto y aparecer&aacute; aqu&iacute;.</p>';

    panel.innerHTML =
      '<section class="ac-ask" aria-labelledby="acAskT">' +
        '<div class="ac-ask-head">' +
          '<div>' +
            '<span class="ac-eyebrow">REY FIL&Oacute;SOFO &middot; TUTOR</span>' +
            '<h2 id="acAskT">Preg&uacute;ntale al tutor</h2>' +
          '</div>' +
          '<button type="button" class="ac-iconbtn ac-flat" id="academy-cartero-close" aria-label="Cerrar">&times;</button>' +
        '</div>' +
        fragmento +
        '<label class="ac-ask-label" for="academy-cartero-question">Tu pregunta</label>' +
        '<textarea id="academy-cartero-question" rows="3" placeholder="&iquest;Qu&eacute; no te queda claro?"></textarea>' +
        '<div class="ac-actions">' +
          '<button type="button" class="ac-primary" id="academy-cartero-send">Preguntar al tutor</button>' +
          '<button type="button" class="ac-ghost" id="academy-cartero-cancel">Cancelar</button>' +
          '<button type="button" class="ac-ask-link ac-ask-info" id="academy-cartero-about">&#9432; Sobre esta IA</button>' +
        '</div>' +
      '</section>';

    var question = document.getElementById('academy-cartero-question');

    if (question) {
      question.value = state.question;
      question.addEventListener('input', function () {
        state.question = question.value;
      });
    }

    var cerrar = function () { state.open = false; render(); };
    var close = document.getElementById('academy-cartero-close');
    if (close) close.addEventListener('click', cerrar);
    var cancel = document.getElementById('academy-cartero-cancel');
    if (cancel) cancel.addEventListener('click', cerrar);

    var clear = document.getElementById('academy-cartero-clear');
    if (clear) {
      clear.addEventListener('click', function () {
        state.selection = '';
        render();
      });
    }

    var send = document.getElementById('academy-cartero-send');
    if (send) {
      send.addEventListener('click', function () {
        if (!state.question.trim()) {
          if (question) question.focus();
          return;
        }
        openInternalChat();
      });
    }

    var infoBtn = document.getElementById('academy-cartero-about');
    if (infoBtn) {
      infoBtn.addEventListener('click', function () {
        showInternalAiDisclaimer();
      });
    }
  }

  /* ============================================================
     IA INTERNA · abre el chat del Rey Filósofo con el contexto
     del documento activo + fragmento + pregunta.
  ============================================================ */
  function openInternalChat() {
    if (
      !window.ReyFilosofoChat ||
      typeof window.ReyFilosofoChat.open !== 'function'
    ) {
      alert('El chat interno no está disponible todavía.');
      return;
    }

    var asset = getAsset();

    if (!asset || !asset.asset) {
      alert('No hay un documento activo en Academia.');
      return;
    }

    // El paquete del Cartero (contexto del documento + fragmento opcional
    // + pregunta) es el primer mensaje que recibe el tutor.
    buildPackage()
      .then(function (packageText) {
        // Activo del documento (con su texto, si es público de la Academia).
        // Se envía tal cual (no envuelto en otra sesión) para que el
        // servidor sepa de qué documento se trata y lo anote en la
        // evidencia de aprendizaje.
        var session = tutorAsset(asset, {
          selectedFragment: state.selection || null,
          userQuestion: state.question.trim()
        });

        // Cerramos el panel y abrimos el chat con el paquete completo
        // como primer mensaje (oculto al usuario, ya lo vio en el panel).
        state.open = false;
        state.question = '';
        state.selection = '';
        render();

        try {
          window.ReyFilosofoChat.open(session, packageText);
        } catch (e) {
          console.error('ReyFilosofoChat.open:', e);
          alert('No se pudo abrir el chat interno.');
        }
      })
      .catch(function (error) {
        console.error('Cartero IA Interna: no se pudo armar el paquete.', error);
        alert('No se pudo preparar el paquete para la IA interna.');
      });
  }

  /* ============================================================
     COMPRUEBA TU COMPRENSIÓN · la respuesta de la persona se envía
     al tutor en modo «reformulación». El servidor guarda el
     veredicto (logrado / parcial / todavía no) como evidencia, y esa
     evidencia actualiza la hipótesis de aprendizaje.
  ============================================================ */
  function checkComprehension(answer, questionText) {
    var texto = String(answer || '').trim();

    if (!texto) return Promise.resolve(false);

    if (
      !window.ReyFilosofoChat ||
      typeof window.ReyFilosofoChat.open !== 'function'
    ) {
      alert('El tutor no está disponible en este momento.');
      return Promise.resolve(false);
    }

    var asset = getAsset();

    if (!asset || !asset.asset) {
      alert('No hay un documento activo en Academia.');
      return Promise.resolve(false);
    }

    return getDocumentContext().then(function (doc) {
      var extra = {
        selectedFragment: null,
        userQuestion: questionText || '¿Cuál es la idea central de este texto?'
      };
      if (doc && doc.available) {
        if (doc.summary) extra.summary = doc.summary;
        if (doc.ideas && doc.ideas.length) extra.ideas_fuerza = doc.ideas;
      }

      var session = tutorAsset(asset, extra);

      state.open = false;
      render();

      window.ReyFilosofoChat.open(session);

      setTimeout(function () {
        window.ReyFilosofoChat.sendMessage(texto, { mode: 'reformulacion' });
      }, 300);

      return true;
    }).catch(function (error) {
      console.error('Comprueba tu comprensión:', error);
      alert('No se pudo enviar tu respuesta al tutor.');
      return false;
    });
  }

  /* ============================================================
     ADVERTENCIA · modal con información sobre IA interna.
  ============================================================ */
  function showInternalAiDisclaimer() {
    var existing = document.getElementById('academy-cartero-disclaimer');
    if (existing) existing.remove();

    var overlay = document.createElement('div');
    overlay.id = 'academy-cartero-disclaimer';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML =
      '<div class="academy-cartero-disclaimer-box">' +
        '<div class="academy-cartero-disclaimer-header">' +
          '<span>ⓘ Advertencia</span>' +
          '<button type="button" class="academy-cartero-disclaimer-close" aria-label="Cerrar">×</button>' +
        '</div>' +
        '<div class="academy-cartero-disclaimer-body">' +
          '<p>Esta conversación se procesa con <strong>Google AI Studio</strong>. ' +
          'Google puede usar los datos enviados para mejorar sus modelos.</p>' +
          '<p>No compartas información personal sensible: nombres completos, ' +
          'documentos de identidad, datos bancarios, direcciones ni contraseñas.</p>' +
          '<p>El Rey Filósofo no decide por ti. Aumenta la robustez de tu propio examen.</p>' +
        '</div>' +
      '</div>';

    document.body.appendChild(overlay);

    var close = function () {
      if (overlay && overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
    };

    overlay.addEventListener('click', function (ev) {
      if (ev.target === overlay) close();
    });

    var btn = overlay.querySelector('.academy-cartero-disclaimer-close');
    if (btn) btn.addEventListener('click', close);

    document.addEventListener('keydown', function onEsc(ev) {
      if (ev.key === 'Escape') {
        close();
        document.removeEventListener('keydown', onEsc);
      }
    });
  }

  function open() {
    /* En mobile/tablet cerramos el sidebar automáticamente
       para dejar visible el documento al seleccionar el fragmento. */
    if (window.matchMedia('(max-width: 1024px)').matches) {
      var sidebar = document.querySelector('.sidebar');
      if (sidebar) {
        sidebar.classList.add('collapsed');
      }
    }
    state.open = true;
    render();
  }

  function close() {
    state.open = false;
    render();
  }

  function init() {
    var content = document.getElementById('content');

    if (!content) return;

    if (!document.getElementById('academy-cartero')) {
      var panel = document.createElement('div');

      panel.id = 'academy-cartero';

      var documentMain = document.querySelector('main.document');

      if (documentMain) {
        documentMain.insertBefore(panel, documentMain.firstChild);
      } else {
        document.body.appendChild(panel);
      }
    }

    document.addEventListener('mouseup', captureSelection);

    document.addEventListener('touchend', function () {
      setTimeout(captureSelection, 50);
    });

    render();
  }

  window.AcademyCartero = {
    init: init,
    open: open,
    close: close,
    buildPackage: buildPackage,
    checkComprehension: checkComprehension,

    getState: function () {
      return {
        selection: state.selection,
        question: state.question,
        open: state.open
      };
    }
  };

  window.addEventListener('load', init);
})();

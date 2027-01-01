document.addEventListener("DOMContentLoaded", () => {
  const content = document.getElementById("content");
  let allDocuments = [];
  let currentActiveAsset = null;
  let tagSearchQuery = "";
  let currentDocumentAnalysis = null;
  let currentAcademyAnalysis = null;

  // 1. Exponer el Activo Cognitivo para el Rey Filósofo
  window.Academy = window.Academy || {};
  window.Academy.getCurrentCognitiveAsset = () => currentActiveAsset;

  /* =========================
     EXTRACTOR FRONTMATTER YAML
  ========================= */
  function parseFrontmatter(mdText) {
    let meta = { risk: "--", title: "Documento" };
    let body = mdText;
    if (mdText.startsWith("---")) {
      const parts = mdText.split("---");
      if (parts.length >= 3) {
        const fm = parts[1];
        body = parts.slice(2).join("---").trim();
        const riskMatch = fm.match(/sophia_risk:\s*"?([^"\n]+)"?/);
        const titleMatch = fm.match(/title:\s*"?([^"\n]+)"?/);
        if (riskMatch) meta.risk = riskMatch[1];
        if (titleMatch) meta.title = titleMatch[1];
      }
    }
    return { meta, body };
  }

  /* =========================
     MODAL POP-UP SOPHIA (ESTRATEGIA B: BAJO DEMANDA)
  ========================= */
  window.openSophiaModal = async function() {
    let modal = document.getElementById("sophia-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "sophia-modal";
      modal.style.cssText = "position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.72); z-index:10000; display:flex; justify-content:center; align-items:center; padding:20px;";
      modal.innerHTML = `
        <div style="background:#050a12; border:1px solid var(--c-sophia); border-radius:8px; width:100%; max-width:800px; max-height:90vh; overflow-y:auto; padding:20px; color:var(--c-text); box-shadow:0 10px 30px rgba(28,26,22,0.25);">
          <div style="display:flex; justify-content:space-between; margin-bottom:15px; border-bottom:1px solid var(--c-border); padding-bottom:10px;">
            <h3 style="margin:0; font-size:1rem; color:var(--c-sophia);">Auditoría Completa SOPHIA v4.0</h3>
            <button onclick="document.getElementById('sophia-modal').style.display='none'" style="background:none; border:none; color:var(--c-muted); font-size:1.2rem; cursor:pointer;">✕</button>
          </div>
          <div id="sophia-modal-content" style="font-size:0.85rem; line-height:1.6;"></div>
        </div>
      `;
      document.body.appendChild(modal);
    }

    modal.style.display = "flex";
    const contentDiv = document.getElementById("sophia-modal-content");
    const asset = currentActiveAsset ? currentActiveAsset.asset : null;

    if (!asset) {
      contentDiv.innerHTML = "<p>No hay ningún documento activo para analizar.</p>";
      return;
    }

    if (currentDocumentAnalysis && currentDocumentAnalysis.docId === asset.file) {
      renderAnalysis(contentDiv, asset);
      return;
    }

    contentDiv.innerHTML = `<p style="color:var(--c-sophia);">Recuperando reporte de auditoría SOPHIA...</p>`;
    await evaluateDocumentCached(asset.file, asset.content);

    if (currentDocumentAnalysis) {
      renderAnalysis(contentDiv, asset);
    } else {
      contentDiv.innerHTML = `
        <p><strong>Documento:</strong> ${asset.title}</p>
        <p style="margin-top:15px; color:var(--c-seal); font-size:0.8rem;">No se pudo recuperar el análisis previamente generado por SOPHIA.</p>
        <p style="margin-top:15px; color:var(--c-seal); font-size:0.8rem;">No se pudo conectar con el servicio de auditoría.</p>
      `;
    }
  };

  function renderAnalysis(container, asset) {
    if (window.SOPHIA && typeof window.SOPHIA._renderEvaluation === 'function') {
      container.innerHTML = "";
      window.SOPHIA._renderEvaluation(currentDocumentAnalysis, container);
    } else {
      container.innerHTML = `
        <p><strong>Documento:</strong> ${asset.title}</p>
        <p style="color:var(--c-muted);">El análisis de SOPHIA está disponible, pero no se pudo cargar su visualización completa.</p>
      `;
    }
  }

  /* =========================
     EVALUAR DOCUMENTO CON CACHÉ
  ========================= */
  async function evaluateDocumentCached(name) {
    try {
      const res = await fetch(
        `/api/sophia/analysis/${encodeURIComponent(name)}`
      );

      if (res.status === 404) {
        currentDocumentAnalysis = null;
        return false;
      }

      if (!res.ok) {
        throw new Error(`El servidor respondió ${res.status}`);
      }

      const raw = await res.json();

      const normalized =
        typeof normalizeSophiaResult === 'function'
          ? normalizeSophiaResult(raw)
          : raw;

      normalized.docId = name;
      currentDocumentAnalysis = normalized;

      if (currentActiveAsset) {
        currentActiveAsset.asset.sophia = {
          fullAnalysis: normalized
        };
      }

      return true;

    } catch (err) {
      console.error(
        "❌ Error recuperando análisis SOPHIA desde caché:",
        err
      );
      currentDocumentAnalysis = null;
      return false;
    }
  }

  /* =========================
     LOAD MARKDOWN DOCUMENT
  ========================= */

  // ─── Recuperación READ-ONLY del análisis SOPHIA de Academia ───
  // Nunca ejecuta SOPHIA ni Gemini. Solo consulta el caché.
  async function evaluateAcademyDocumentCached(docId) {
    try {
      const res = await fetch(
        `/api/sophia/academy/analysis/${encodeURIComponent(docId)}`
      );

      if (res.status === 404) {
        currentAcademyAnalysis = null;
        return false;
      }

      if (!res.ok) {
        throw new Error(`El servidor respondió ${res.status}`);
      }

      const raw = await res.json();

      const normalized =
        typeof normalizeSophiaResult === "function"
          ? normalizeSophiaResult(raw)
          : raw;

      normalized.docId = docId;
      currentAcademyAnalysis = normalized;

      return true;

    } catch (err) {
      console.error(
        "❌ Error recuperando análisis SOPHIA de Academia:",
        err
      );

      currentAcademyAnalysis = null;
      return false;
    }
  }


  // ─── Modal SOPHIA específico de Academia ────────────────
  // Recupera primero el análisis precalculado de Academia.
  // Después reutiliza la infraestructura visual existente.
  window.openAcademySophiaModal = async function() {
    const asset =
      currentActiveAsset ? currentActiveAsset.asset : null;

    if (!asset) {
      return;
    }

    const ok = await evaluateAcademyDocumentCached(asset.file);

    if (!ok || !currentAcademyAnalysis) {
      const modal = document.getElementById("sophia-modal");

      if (modal) {
        modal.style.display = "flex";

        const contentDiv =
          document.getElementById("sophia-modal-content");

        if (contentDiv) {
          contentDiv.innerHTML = `
            <p><strong>Documento:</strong> ${asset.title}</p>
            <p style="margin-top:15px; color:var(--c-seal); font-size:0.8rem;">
              El análisis de SOPHIA aún no está disponible para este documento.
            </p>
          `;
        }
      }

      return;
    }

    // Reutilizamos el modal existente sin modificar
    // openSophiaModal() ni renderAnalysis().
    currentDocumentAnalysis = currentAcademyAnalysis;

    window.openSophiaModal();
  };

  document.addEventListener('ld:langchange', function () { if (window.__ldLastDoc) loadDocument(window.__ldLastDoc); });

  // El texto de un documento personal lo escribe la IA: se muestra con formato, nunca se ejecuta.
  function limpiarHtml(html) {
    const caja = new DOMParser().parseFromString(html, 'text/html').body;
    caja.querySelectorAll('script,style,iframe,frame,object,embed,form,input,button,textarea,select,link,meta,base,svg,math,template,noscript').forEach((n) => n.remove());
    caja.querySelectorAll('*').forEach((n) => {
      Array.from(n.attributes).forEach((a) => {
        const k = a.name.toLowerCase();
        const enlace = k === 'href' || k === 'src';
        const permitido = ['class', 'title', 'alt', 'colspan', 'rowspan', 'start', 'data-tex', 'data-display'].includes(k);
        if (enlace ? !/^(https?:|mailto:|#|\/(?!\/))/i.test(a.value.trim()) : !permitido) n.removeAttribute(a.name);
      });
      if (n.tagName === 'A') n.setAttribute('rel', 'noopener noreferrer');
    });
    return caja.innerHTML;
  }

  async function loadDocument(name) {
    if (!content) return;

    // ─── Documento de librería personal ────────────────
    if (typeof name === 'string' && name.indexOf('lib://') === 0) {
      content.innerHTML = LDEspera.html('leer', 'Abriendo el documento…');
      try {
        const parts = name.replace('lib://', '').split('/');
        const libId = parts[0];
        const order = parts[1];
        const data = await window.ApiClient.get(
          'reyfilosofo',
          '/library/' + libId + '/document/' + order
        );
        if (!data || !data.document) throw new Error('Documento personal no disponible');
        const doc = data.document;
        const lib = data.library || {};

        // Los docs personales llevan frontmatter YAML igual que los públicos.
        const rawText = doc.content_md || '';
        let body = rawText;
        let meta = { title: doc.title || '' };
        try {
          const parsed = parseFrontmatter(rawText);
          if (parsed && parsed.body) {
            body = parsed.body;
            meta = Object.assign(meta, parsed.meta || {});
          }
        } catch (e) {
          // si falla el parse, usamos el raw tal cual
        }

        // Quitar ## Título del principio del body (ya lo insertamos como h1).
        body = body.replace(/^##\s+.*\n+/, '');

        const html = limpiarHtml(window.LDMath ? window.LDMath.parse(body) : marked.parse(body));
        const h1 = document.createElement('h1');
        h1.textContent = doc.title || '';
        const titleHtml = h1.outerHTML;
        // Usamos la clase .content existente para heredar todos los estilos
        // de los documentos públicos de Academia.
        content.innerHTML = '<div class="content">' + titleHtml + html + '</div>';

        currentActiveAsset = {
          source: "Academia",
          contractVersion: "1.0",
          objective: 'Acompañar en la comprensión del documento: ' + doc.title,
          asset: {
            title: doc.title,
            file: name,
            content: doc.content_md || '',
            sophia: { risk: null },
            summary: doc.summary || '',
            ideas_fuerza: doc.ideas_fuerza || []
          },
          metadata: {
            originModule: "Academia",
            personalLibrary: { id: libId, title: lib.title || '' }
          }
        };

        if (
          window.ReyFilosofoChat &&
          typeof window.ReyFilosofoChat.setActiveAsset === "function"
        ) {
          window.ReyFilosofoChat.setActiveAsset(currentActiveAsset);
        }
        return;
      } catch (err) {
        console.error(err);
        content.innerHTML = LDEspera.error(err, () => loadDocument(name));
        return;
      }
    }

    // ─── Documento público ─────────────────────────────
    try {
      content.innerHTML = LDEspera.html('leer', 'Abriendo el documento…');
      const filePath = `/pages/academy/content/${name}`;
      window.__ldLastDoc = name;
      let res = null, __sinTraducir = false;
      const __lang = (window.LDI18N && window.LDI18N.current && window.LDI18N.current()) || 'es';
      if (__lang !== 'es') {
        try { const r2 = await fetch(`/pages/academy/content-i18n/${__lang}/${name}`); if (r2.ok) res = r2; } catch (e) { /* se muestra el espanol */ }
      }
      __sinTraducir = !res && __lang !== 'es';
      if (!res) res = await fetch(filePath);
      if (!res.ok) throw new Error(`Error ${res.status}`);

      const rawText = await res.text();
      const { meta, body } = parseFrontmatter(rawText);
      content.innerHTML = (window.LDMath ? window.LDMath.parse(body) : marked.parse(body));
      /* un texto en español se lee de izquierda a derecha aunque la página esté en árabe */
      if (__sinTraducir) { content.setAttribute('lang', 'es'); content.setAttribute('dir', 'ltr'); }
      else { content.removeAttribute('lang'); content.removeAttribute('dir'); }
      if (__sinTraducir) {
        const aviso = document.createElement('p');
        aviso.className = 'ac-sin-traducir';
        aviso.setAttribute('role', 'note');
        aviso.dir = document.documentElement.dir || 'ltr';
        aviso.textContent = 'Este documento todavía no está traducido. Lo ves en español.';
        content.prepend(aviso);
      }

      if (currentDocumentAnalysis && currentDocumentAnalysis.docId !== name) {
        currentDocumentAnalysis = null;
      }

            currentActiveAsset = {
        source: "Academia",
        contractVersion: "1.0",
        objective: `Acompañar en la comprensión del documento: ${meta.title}`,
        asset: {
          title: meta.title,
          file: name,
          content: body,
          sophia: { risk: meta.risk }
        },
        metadata: {
          originModule: "Academia"
        }
      };

      // ─────────────────────────────────────────────────
      // SINCRONIZAR INMEDIATAMENTE EL CONTEXTO DEL
      // REY FILÓSOFO CON EL DOCUMENTO QUE EL USUARIO
      // ACABA DE ABRIR.
      //
      // Esto evita que ReyFilosofoChat conserve el
      // documento anterior como activeAsset.
      // ─────────────────────────────────────────────────
      if (
        window.ReyFilosofoChat &&
        typeof window.ReyFilosofoChat.setActiveAsset === "function"
      ) {
        window.ReyFilosofoChat.setActiveAsset(currentActiveAsset);
      }

    } catch (err) {
      console.error(err);
      content.innerHTML = LDEspera.error(err, () => loadDocument(name));
    }
  }

  /* =========================
     LOAD TREE & RENDER
  ========================= */
  let _publicDocuments = [];

  async function loadPublicTree() {
    try {
      const res = await fetch("/pages/academy/data/tree.json");
      _publicDocuments = await res.json();
    } catch (err) {
      console.error("Error cargando índice:", err);
      _publicDocuments = [];
    }
  }

  async function loadPersonalLibraries() {
    const personal = [];
    try {
      if (window.ApiClient && typeof window.ApiClient.get === 'function') {
        const data = await window.ApiClient.get('reyfilosofo', '/library/list');
        const libs = (data && Array.isArray(data.libraries)) ? data.libraries : [];
        libs.forEach(function (lib) {
          (lib.documents || []).forEach(function (doc) {
            personal.push({
              library: 'Biblioteca personal',
              folder: lib.title || lib.tema || 'Curso',
              title: doc.title,
              file: 'lib://' + lib._id + '/' + doc.order,
              order: doc.order,
              tags: ['personal', 'libreria-personal'],
              personal: true
            });
          });
        });
      }
    } catch (err) {
      console.warn('No se pudieron cargar librerías personales:', err && err.message);
    }
    return personal;
  }

  async function loadTree() {
    await loadPublicTree();
    const personal = await loadPersonalLibraries();
    allDocuments = _publicDocuments.concat(personal);
    renderSidebar();
  }

  async function refreshPersonalLibraries() {
    const personal = await loadPersonalLibraries();
    allDocuments = _publicDocuments.concat(personal);
    renderSidebar();
  }

  // Refrescar librerías personales cuando cambia la identidad (login/logout).
  if (window.EventBus && typeof window.EventBus.on === 'function') {
    EventBus.on('identity:changed', function () {
      // Pequeño delay para dar tiempo a que CurrentUser se actualice.
      setTimeout(function () {
        refreshPersonalLibraries();
      }, 300);
    });
    EventBus.on('auth:changed', function () {
      setTimeout(function () {
        refreshPersonalLibraries();
      }, 300);
    });
    console.log('[Academia] Listener identity:changed registrado');
  } else {
    console.warn('[Academia] EventBus no disponible, no se puede escuchar identity:changed');
  }

  function renderSidebar() {
    const treeContainer = document.getElementById("tree");
    if (!treeContainer) return;

    const query = tagSearchQuery.toLowerCase().trim();

    const filteredDocs = query === "" ? allDocuments : allDocuments.filter(doc => {
      return doc.tags && doc.tags.some(tag => tag.toLowerCase().includes(query));
    });

    const grouped = {};
    filteredDocs.forEach(doc => {
      const lib = doc.library || "Sin clasificar";
      const folder = doc.folder || "";
      if (!grouped[lib]) grouped[lib] = {};
      if (!grouped[lib][folder]) grouped[lib][folder] = [];
      grouped[lib][folder].push(doc);
    });

    let html = `
      <div style="margin-bottom: 20px; border-bottom: 1px solid var(--c-border); padding-bottom: 15px;">
        <label style="font-size:0.75rem; color:var(--c-muted); margin-bottom:5px; display:block;">Buscar por Tags</label>
        <input type="text" id="tag-input" value="${tagSearchQuery}" placeholder="Ej: logica, episteme..." style="width:100%; padding:8px; border-radius:4px; background:var(--c-bg); border:1px solid var(--c-border); color:var(--c-text); font-size:0.8rem;">
      </div>
      <div class="docs-list" style="display: flex; flex-direction: column; gap: 10px; color: var(--c-text);">
    `;

    for (const [lib, folders] of Object.entries(grouped)) {
      html += `<details open style="margin-bottom: 5px;">
                <summary style="cursor: pointer; font-weight: 600; margin-bottom: 5px; color: var(--accent); font-size: 0.95rem; user-select: none;">📚 ${lib}</summary>
                <div style="padding-left: 15px; margin-top: 5px;">`;

      for (const [folder, files] of Object.entries(folders)) {
        if (folder) {
          html += `<details style="margin-bottom: 5px;">
                    <summary style="cursor: pointer; font-size: 0.85rem; margin-bottom: 5px; color: var(--c-muted); user-select: none;">📁 ${folder}</summary>
                    <div style="padding-left: 15px;">`;
        }

        files.forEach(f => {
          html += `<div class="file" data-file="${f.file}" style="cursor: pointer; padding: 6px 0; font-size: 0.85rem; border-bottom: 1px solid var(--c-border); transition: color 0.2s;">📄 ${f.title}</div>`;
        });

        if (folder) html += `</div></details>`;
      }
      html += `</div></details>`;
    }
    html += `</div>`;
    treeContainer.innerHTML = html;

    const inputEl = document.getElementById("tag-input");
    if (inputEl) {
      inputEl.addEventListener("input", (e) => {
        tagSearchQuery = e.target.value;
        renderSidebar();
        const newEl = document.getElementById("tag-input");
        if (newEl) {
          newEl.focus();
          newEl.setSelectionRange(newEl.value.length, newEl.value.length);
        }
      });
    }

    treeContainer.querySelectorAll('.file').forEach(el => {
      el.addEventListener('click', (e) => {
        loadDocument(e.target.getAttribute('data-file'));
      });
    });
  }

  loadTree();
  // Enlace directo: /pages/archive-template.html#lib=<libraryId>/<orden>
  (function () {
    var m = String(window.location.hash || '').match(/^#lib=([a-f0-9]{24})\/([1-5])$/i);
    // «#doc=nombre.md»: un documento de la Academia (lo usa el próximo desafío de Rey Filósofo). Solo nombres simples, sin rutas.
    var d = String(window.location.hash || '').match(/^#doc=([\w-][\w.-]*\.md)$/);
    loadDocument(m ? 'lib://' + m[1] + '/' + m[2] : d ? d[1] : "intro.md");
  })();
});


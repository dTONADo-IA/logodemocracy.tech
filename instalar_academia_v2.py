#!/usr/bin/env python3
"""
instalar_academia_v2.py - Rediseno completo de la Academia (maqueta aprobada, estilo GitHub).

Reemplaza la cabecera y el cuerpo de pages/archive-template.html por:
  - Cabecera: boton de biblioteca, modulos, selector de tema (Papel/Oscuro/Verde), Tutor y herramientas, login
  - Barra de progreso de lectura
  - Biblioteca plegable (a la izquierda). En celular se abre como panel deslizable
  - Lector central: migas, titulo, tiempo de lectura, pasos (Leer / Comprender / Examinar con Sophia),
    controles A- / A+ / ancho, comprobacion de comprension
  - Panel derecho: Rey Filosofo (tutor), Sophia, progreso

Conserva los ids y componentes que usa la logica actual (#tree, #content, Sophia, Rey Filosofo/Cartero, login).

Uso (desde ~/logodemocracy_tech):
  python3 instalar_academia_v2.py          instala
  python3 instalar_academia_v2.py --undo   deshace (restaura la pagina original)

Requisito: temas instalados (instalar_temas.py). Si estaba instalada la capa "lector", la reemplaza.
Se aplica en la carpeta principal y en public/ (la que publica Vercel). No hace commit, push ni deploy.
"""
import datetime, json, os, re, shutil, sys

PAGE = os.path.join("pages", "archive-template.html")
BK = ".backup_academia_v2"
START, END = "<!--AC2-START-->", "<!--AC2-END-->"

HTML = r'''<!--AC2-START-->
<div class="ac-sticky" id="acSticky">
<header class="topbar ac-header">
  <button type="button" class="ac-iconbtn" id="acToggleLib" aria-expanded="true" aria-controls="acLib" aria-label="Mostrar u ocultar la biblioteca">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4V20"/></svg>
  </button>
  <a href="/" class="brand">LOGODEMOCRACY</a>
  <nav class="module-nav ac-nav" aria-label="M&oacute;dulos">
    <a href="/pages/archive-template.html" class="module-link active" aria-current="page">Academia</a>
    <a href="/pages/logos.html" class="module-link">Logos</a>
    <a href="/pages/sophia.html" class="module-link">Sophia</a>
    <a href="/pages/rey-filosofo.html" class="module-link">Rey Fil&oacute;sofo</a>
  </nav>
  <div class="ac-right">
    <div class="theme-switch" role="group" aria-label="Tema de color"><button type="button" data-theme-set="papel" aria-pressed="false">Papel</button><button type="button" data-theme-set="oscuro" aria-pressed="false">Oscuro</button><button type="button" data-theme-set="verde" aria-pressed="false">Verde</button></div>
    <button type="button" class="ac-btn" id="acToggleTools" aria-expanded="true" aria-controls="acTools"><span class="ac-long">Tutor y herramientas</span><span class="ac-short">Herramientas</span></button>
    <div id="ld-header-auth"></div>
  </div>
  <button class="mobile-menu-btn" id="mobileMenuBtn" aria-label="Abrir men&uacute;" hidden></button>
</header>
<div class="ac-progress" aria-hidden="true"><div id="acProgressFill"></div></div>
</div>

<div class="layout ac-layout">

  <aside class="sidebar ac-lib" id="acLib" aria-label="Biblioteca">
    <div class="ac-panel-head">
      <span class="ac-eyebrow"><span class="module-badge ac-badge">A</span> BIBLIOTECA</span>
      <button type="button" class="ac-iconbtn ac-flat" id="acHideLib" aria-label="Ocultar biblioteca">&lsaquo;</button>
    </div>
    <div class="tree" id="tree"></div>
  </aside>

  <main class="document ac-main">
    <div class="document-header ac-welcome" id="acWelcome">
      Plat&oacute;n so&ntilde;&oacute; con reyes fil&oacute;sofos. Nosotros exploramos otra posibilidad. Que cualquier ciudadano pueda aprender a pensar como uno. Bienvenido a la Academia.
      <p class="ac-welcome-hint">Elige un documento en la biblioteca para empezar a leer.</p>
    </div>

    <div class="document-content">
      <div class="ac-reading-bar" id="acBar" role="toolbar" aria-label="Controles de lectura" hidden>
        <span class="ac-muted ac-grow">Lectura</span>
        <button type="button" class="ac-ctl" data-a="menos" aria-label="Reducir tama&ntilde;o del texto">A&minus;</button>
        <button type="button" class="ac-ctl ac-ctl-big" data-a="mas" aria-label="Aumentar tama&ntilde;o del texto">A+</button>
        <button type="button" class="ac-ctl ac-ctl-wide" data-a="ancho" id="acWidthBtn">Ancho: c&oacute;modo</button>
      </div>

      <article class="ac-article">
        <div class="ac-crumb" id="acCrumb" hidden><a href="/pages/archive-template.html">Academia</a> / <span id="acCrumbDoc"></span></div>
        <h1 class="ac-title" id="acTitle" hidden></h1>
        <div class="ac-meta" id="acMeta" hidden></div>
        <nav class="ac-steps" id="acSteps" aria-label="Pasos" hidden>
          <button type="button" data-step="leer" class="is-on" aria-current="step">1 &middot; Leer</button>
          <button type="button" data-step="comprender">2 &middot; Comprender</button>
          <button type="button" data-step="sophia">3 &middot; Examinar con Sophia</button>
        </nav>

        <div class="content" id="content"></div>

        <section class="ac-comp" id="acComp" aria-labelledby="acCompT" hidden>
          <h2 id="acCompT">Comprueba tu comprensi&oacute;n</h2>
          <p class="ac-muted">Responde con tus palabras. Lo que escribes se guarda solo en este dispositivo.</p>
          <label for="acAnswer">&iquest;Cu&aacute;l es la idea central de este texto? Expl&iacute;cala con tus palabras.</label>
          <textarea id="acAnswer" rows="4" placeholder="Escribe tu respuesta aqu&iacute;"></textarea>
          <div class="ac-actions">
            <button type="button" class="ac-primary" id="acReview">Revisar con el tutor</button>
            <button type="button" class="ac-ghost" id="acBack">Volver al texto</button>
          </div>
        </section>
      </article>
    </div>
  </main>

  <aside class="ac-tools" id="acTools" aria-label="Herramientas de lectura">
    <div class="ac-panel-head">
      <span class="ac-eyebrow">HERRAMIENTAS</span>
      <button type="button" class="ac-iconbtn ac-flat" id="acHideTools" aria-label="Ocultar herramientas">&rsaquo;</button>
    </div>

    <section class="ac-card" aria-labelledby="acTutorT">
      <h2 id="acTutorT">Rey Fil&oacute;sofo &middot; tutor</h2>
      <p class="ac-muted">Selecciona un fragmento del texto y preg&uacute;ntale al tutor qu&eacute; significa o qu&eacute; supone.</p>
      <button type="button" class="ac-primary philosopher-btn">Preguntar</button>
    </section>

    <section class="ac-card ac-clickable" id="sophia-score-block" role="button" tabindex="0" aria-labelledby="acSophT">
      <h2 id="acSophT">Sophia &middot; pensamiento cr&iacute;tico</h2>
      <p class="ac-muted">Sophia reconstruye la estructura del texto y te muestra premisas y supuestos.</p>
      <span class="ac-outline">Ver an&aacute;lisis de SOPHIA &nearr;</span>
    </section>

    <section class="ac-card" aria-labelledby="acProgT">
      <h2 id="acProgT">Tu progreso</h2>
      <div class="ac-track"><div id="acProgBar"></div></div>
      <p class="ac-muted" id="acProgText">Elige un documento para empezar.</p>
    </section>
  </aside>

</div>
<!--AC2-END-->
'''

CSS = r'''/* LogoDemocracia - Academia v2 (maqueta aprobada). Se carga DESPUES de themes.css. */
:root { --ac-fs: 18px; --ac-w: 680px; --ac-head: 64px; }
body.ac { font-family: Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif !important; }
body.ac a { text-decoration: none; }
body.ac a:hover { text-decoration: underline; }
body.ac button { font-family: inherit; }
.ac-muted { color: var(--ld-muted); font-size: 14px; line-height: 1.5; }
.ac-grow { margin-right: auto; font-size: 13px; }

/* ---- Cabecera ---- */
.ac-sticky { position: sticky; top: 0; z-index: 1000; }
.ac-header {
  display: flex !important; flex-wrap: wrap !important; align-items: center !important;
  gap: 8px 20px !important; height: auto !important; min-height: 56px; padding: 8px 16px !important;
  position: relative !important; font-family: inherit !important;
  background: var(--ld-surface) !important; border-bottom: 1px solid var(--ld-border) !important;
}
.ac-header .brand { font-weight: 600 !important; letter-spacing: .08em; font-size: 14px !important; font-family: inherit !important; color: var(--ld-accent) !important; }
.ac-header .module-nav {
  display: flex !important; flex-direction: row !important; flex-wrap: wrap; gap: 4px;
  position: static !important; width: auto !important; padding: 0 !important; margin: 0 !important;
  background: none !important; border: 0 !important; max-height: none !important;
}
.ac-header .module-link { display: inline-block !important; padding: 10px 12px !important; border-radius: 6px; font-size: 14px !important; font-family: inherit !important; }
.ac-header .module-link.active { font-weight: 600; }
.ac-right { margin-left: auto; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
#mobileMenuBtn { display: none !important; }
.theme-switch { margin-right: 0 !important; }
.theme-switch button { min-height: 44px !important; }
.ac-iconbtn { width: 44px; height: 44px; display: inline-flex; align-items: center; justify-content: center; border-radius: 6px; cursor: pointer;
  border: 1px solid var(--ld-border); background: var(--ld-card); color: var(--ld-text); font-size: 20px; }
.ac-iconbtn.ac-flat { border: 0; background: transparent; color: var(--ld-muted); }
.ac-iconbtn:hover, .ac-btn:hover { border-color: var(--ld-accent); }
.ac-btn { min-height: 44px; padding: 0 16px; border-radius: 6px; font-size: 14px; cursor: pointer;
  border: 1px solid var(--ld-border); background: var(--ld-card); color: var(--ld-text); }
#ld-header-auth { display: flex; align-items: center; gap: 10px; }
#ld-header-auth .user-menu { font-size: 13px !important; color: var(--ld-muted) !important; text-decoration: none; }
#ld-header-auth .auth-btn, #ld-header-auth #authButton {
  min-height: 44px; padding: 0 16px; border-radius: 6px; border: 0 !important; cursor: pointer; font: 600 14px Inter, system-ui, sans-serif !important;
  background: var(--ld-accent) !important; color: var(--ld-on-accent) !important; text-decoration: none !important; }
.ac-short { display: none; }
.ac-progress { height: 4px; background: var(--ld-track); }
.ac-progress > div { height: 4px; width: 0; background: var(--ld-accent); transition: width .1s linear; }
body.ac button:focus-visible, body.ac a:focus-visible, body.ac textarea:focus-visible, body.ac input:focus-visible { outline: 2px solid var(--ld-accent); outline-offset: 2px; }

/* ---- Estructura ---- */
.ac-layout { display: flex !important; flex-wrap: wrap; align-items: flex-start; flex: 1; background: var(--ld-bg); overflow: visible !important; }

/* ---- Biblioteca ---- */
.ac-lib {
  display: block !important; flex-direction: column !important; flex: 0 1 272px !important; width: auto !important; min-width: 240px; box-sizing: border-box; padding: 16px !important;
  min-height: calc(100vh - var(--ac-head));
  border-right: 1px solid var(--ld-border) !important; background: var(--ld-bg) !important;
  position: sticky; top: var(--ac-head); max-height: calc(100vh - var(--ac-head)); overflow-y: auto !important;
}
.ac-lib.collapsed { display: none !important; }
.ac-panel-head { display: flex; align-items: center; justify-content: space-between; padding: 0 0 8px 8px; }
.ac-eyebrow { font-size: 12px; font-weight: 600; letter-spacing: .06em; color: var(--ld-accent); display: inline-flex; align-items: center; gap: 8px; }
.ac-badge { width: 20px; height: 20px; border-radius: 4px; font-size: 11px; display: inline-flex; align-items: center; justify-content: center; }
.ac-lib .tree { background: transparent !important; border: 0 !important; padding: 0 !important; width: 100% !important; max-width: none !important; }
.ac-lib .sidebar-content, .ac-lib .sidebar-rail { display: none !important; }
#tree input { box-sizing: border-box; width: 100%; min-height: 44px; padding: 0 12px !important; border-radius: 6px !important; font-family: inherit;
  font-size: 14px !important; background: var(--ld-card) !important; color: var(--ld-text) !important; border: 1px solid var(--ld-border) !important; }
#tree > div:first-child { border-bottom: 0 !important; margin-bottom: 12px !important; padding-bottom: 0 !important; }
#tree label { font-size: 12px !important; color: var(--ld-muted) !important; margin-bottom: 6px !important; }
#tree .docs-list { gap: 2px !important; }
#tree details > div { padding-left: 8px !important; margin-top: 2px !important; }
#tree summary { list-style: none; cursor: pointer; display: flex; align-items: center; min-height: 40px; padding: 8px !important; border-radius: 6px; margin: 0 !important; }
#tree summary::-webkit-details-marker { display: none; }
#tree .docs-list > details > summary { font-size: 14px !important; font-weight: 600 !important; color: var(--ld-text) !important; }
#tree details details > summary { font-size: 13px !important; font-weight: 500 !important; color: var(--ld-muted) !important; }
#tree summary:hover { background: var(--ld-surface); }
#tree summary::before { content: "\25B8"; display: inline-block; width: 14px; color: var(--ld-muted); transition: transform .15s; }
#tree details[open] > summary::before { transform: rotate(90deg); }
#tree .file {
  display: flex; align-items: center; min-height: 44px; padding: 10px 8px 10px 24px !important; border-radius: 6px;
  border-bottom: 0 !important; font-size: 14px !important; line-height: 1.35; color: var(--ld-muted) !important; cursor: pointer;
}
#tree .file:hover { background: var(--ld-surface); color: var(--ld-text) !important; }
#tree .file.is-active { background: var(--ld-accent-soft) !important; color: var(--ld-accent-soft-text) !important; font-weight: 600; }

/* ---- Lector ---- */
.ac-main { flex: 999 1 520px !important; min-width: 0; box-sizing: border-box; padding: 24px 32px 64px !important;
  display: block !important; overflow: visible !important; background: var(--ld-bg) !important; }
.ac-main .document-content { padding: 0 !important; overflow: visible !important; display: block !important; background: transparent !important; }
.ac-welcome { max-width: var(--ac-w); margin: 0 auto 24px; padding: 24px !important; box-sizing: border-box;
  border: 1px solid var(--ld-border) !important; border-radius: 8px; background: var(--ld-surface) !important;
  font-family: Fraunces, Georgia, serif; font-size: 21px; line-height: 1.5; color: var(--ld-text) !important; }
.ac-welcome-hint { margin: 12px 0 0; font: 14px/1.5 Inter, system-ui, sans-serif; color: var(--ld-muted); }
.ac-reading-bar { max-width: var(--ac-w); margin: 0 auto 24px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
  padding: 8px 12px; border: 1px solid var(--ld-border); border-radius: 8px; background: var(--ld-surface); }
.ac-reading-bar[hidden], [hidden] { display: none !important; }
.ac-ctl { min-width: 44px; min-height: 44px; padding: 0 14px; border-radius: 6px; cursor: pointer; font-size: 14px;
  border: 1px solid var(--ld-border); background: var(--ld-card); color: var(--ld-text); }
.ac-ctl-big { font-size: 18px; }
.ac-ctl:hover { border-color: var(--ld-accent); }
.ac-article { max-width: var(--ac-w); margin: 0 auto; }
.ac-crumb { font-size: 14px; color: var(--ld-muted); margin-bottom: 12px; }
.ac-crumb a { color: var(--ld-accent); font-weight: 500; }
.ac-title { margin: 0 0 16px; font-family: Fraunces, Georgia, serif; font-weight: 600; font-size: clamp(30px, 5vw, 40px); line-height: 1.15; color: var(--ld-text); }
.ac-meta { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 32px; }
.ac-meta span { padding: 4px 12px; border-radius: 999px; background: var(--ld-accent-soft); color: var(--ld-accent-soft-text); font-size: 13px; }
.ac-meta span:first-child { font-weight: 600; }
.ac-steps { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 40px; font-size: 14px; }
.ac-steps button { min-height: 44px; padding: 8px 16px; border-radius: 6px; cursor: pointer; border: 1px solid var(--ld-border); background: transparent; color: var(--ld-muted); }
.ac-steps button.is-on { background: var(--ld-accent); border-color: var(--ld-accent); color: var(--ld-on-accent); font-weight: 600; }

body.ac .ac-article .content {
  max-width: 100% !important; margin: 0 !important; font-family: Inter, system-ui, sans-serif !important;
  font-size: var(--ac-fs) !important; line-height: 1.7 !important; white-space: normal !important; color: var(--ld-text) !important;
}
body.ac .ac-article .content p { margin: 0 0 1.3em !important; font-size: 1em !important; text-align: left !important; }
body.ac .ac-article .content li, body.ac .ac-article .content blockquote { text-align: left !important; }
body.ac .ac-article .content h1, body.ac .ac-article .content h2, body.ac .ac-article .content h3, body.ac .ac-article .content h4 {
  font-family: Fraunces, Georgia, serif !important; font-weight: 600 !important; line-height: 1.25 !important; }
body.ac .ac-article .content h1 { font-size: 1.9em !important; border: 0 !important; margin: 0 0 .6em !important; padding: 0 !important; }
body.ac .ac-article .content h2 { font-size: 1.45em !important; margin: 1.8em 0 .6em !important; }
body.ac .ac-article .content h3 { font-size: 1.2em !important; margin: 1.6em 0 .5em !important; }
body.ac .ac-article .content ul, body.ac .ac-article .content ol { padding-left: 1.4em !important; margin: 0 0 1.3em !important; }
body.ac .ac-article .content li { margin: .4em 0 !important; }
body.ac .ac-article .content blockquote { margin: 1.4em 0 !important; padding: .6em 1.1em !important; border-left: 4px solid var(--ld-accent) !important; border-radius: 0 8px 8px 0; }
body.ac .ac-article .content img { max-width: 100%; height: auto; border-radius: 8px; }
body.ac .ac-article .content pre { overflow-x: auto; }

.ac-comp { margin-top: 48px; padding: 24px; border: 1px solid var(--ld-border); border-radius: 8px; background: var(--ld-surface); }
.ac-comp h2 { margin: 0 0 4px; font-size: 18px; font-weight: 600; color: var(--ld-text); font-family: Inter, system-ui, sans-serif; }
.ac-comp .ac-muted { margin: 0 0 20px; }
.ac-comp label { display: block; margin-bottom: 8px; font-size: 16px; line-height: 1.5; color: var(--ld-text); }
.ac-comp textarea { width: 100%; box-sizing: border-box; padding: 12px; border: 1px solid var(--ld-border); border-radius: 6px;
  font: 16px/1.5 Inter, system-ui, sans-serif; background: var(--ld-card); color: var(--ld-text); resize: vertical; }
.ac-actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 16px; }
.ac-primary { min-height: 44px; padding: 0 20px; border-radius: 6px; border: 0; cursor: pointer; font-size: 15px; font-weight: 600; background: var(--ld-accent); color: var(--ld-on-accent); }
.ac-ghost { min-height: 44px; padding: 0 20px; border-radius: 6px; cursor: pointer; font-size: 15px; border: 1px solid var(--ld-border); background: var(--ld-card); color: var(--ld-text); }
.ac-primary:hover, .ac-ghost:hover { filter: brightness(.95); }

/* ---- Panel de herramientas ---- */
.ac-tools { flex: 0 1 340px; min-width: 280px; box-sizing: border-box; padding: 16px; border-left: 1px solid var(--ld-border);
  background: var(--ld-surface); display: flex; flex-direction: column; gap: 16px;
  position: sticky; top: var(--ac-head); min-height: calc(100vh - var(--ac-head)); max-height: calc(100vh - var(--ac-head)); overflow-y: auto; }
.ac-tools.is-hidden { display: none; }
.ac-card { background: var(--ld-card); border: 1px solid var(--ld-border); border-radius: 8px; padding: 16px; }
.ac-card h2 { margin: 0 0 8px; font-size: 15px; font-weight: 600; color: var(--ld-text); font-family: Inter, system-ui, sans-serif; }
.ac-card .ac-muted { margin: 0 0 12px; }
.ac-card .ac-primary { width: 100%; }
.ac-clickable { cursor: pointer; }
.ac-clickable:hover { border-color: var(--ld-accent); }
.ac-outline { display: block; text-align: center; padding: 12px; border-radius: 6px; border: 1px solid var(--ld-accent); color: var(--ld-accent); font-size: 14px; font-weight: 600; }
.ac-track { height: 8px; border-radius: 4px; background: var(--ld-track); }
.ac-track > div { height: 8px; width: 0; border-radius: 4px; background: var(--ld-accent); }
#acProgText { margin: 8px 0 0; font-size: 13px; }

/* ---- Rey Filosofo (panel Cartero) con los temas ---- */
#academy-cartero { max-width: var(--ac-w); margin: 0 auto 16px; padding: 0 !important; }
.academy-cartero-box { background: var(--ld-card) !important; color: var(--ld-text) !important; border: 1px solid var(--ld-border) !important; box-shadow: none !important; }
.academy-cartero-box *, .academy-cartero-label, .academy-cartero-helper, .academy-cartero-instruction, .academy-cartero-empty { color: var(--ld-text) !important; }
.academy-cartero-quote, .academy-cartero-selection { background: var(--ld-surface) !important; border-color: var(--ld-border) !important; }
#academy-cartero-question { background: var(--ld-bg) !important; color: var(--ld-text) !important; border-color: var(--ld-border) !important; }
.academy-cartero-actions button { background: var(--ld-accent) !important; color: var(--ld-on-accent) !important; border-color: var(--ld-accent) !important; }
#academy-cartero-close { color: var(--ld-muted) !important; }

/* ---- Celular y tablet ---- */
.ac-backdrop { display: none; }
@media (max-width: 1024px) {
  .ac-lib { position: fixed !important; top: 0; left: 0; bottom: 0; max-height: none !important; width: min(86vw, 320px) !important;
    flex: none !important; z-index: 1100 !important; box-shadow: 0 0 40px rgba(0,0,0,.35); padding-top: 24px !important; }
  body.ac-lib-open .ac-backdrop { display: block; position: fixed; inset: 0; z-index: 1090; background: rgba(0,0,0,.45); }
  .ac-tools { flex: 1 1 100%; position: static; max-height: none; border-left: 0; border-top: 1px solid var(--ld-border); }
  .ac-main { padding: 20px 16px 48px !important; flex-basis: 100% !important; }
}
@media (max-width: 640px) {
  .ac-sticky { position: static; }
  .ac-progress { position: fixed; top: 0; left: 0; right: 0; height: 3px; z-index: 1200; background: transparent; }
  .ac-progress > div { height: 3px; }
  .ac-header { gap: 8px 10px !important; padding: 8px 12px !important; }
  .ac-right { display: contents; }
  #ld-header-auth { order: 2; margin-left: auto; }
  .ac-header .module-nav { order: 3; flex-basis: 100%; gap: 2px; }
  .ac-header .module-link { padding: 10px 8px !important; }
  .theme-switch { order: 4; }
  #acToggleTools { order: 5; }
  .ac-ctl-wide { display: none; }
  #ld-header-auth .user-menu { display: none; }
  .ac-long { display: none; } .ac-short { display: inline; }
  .theme-switch button { padding: 0 10px !important; }
  .ac-btn { padding: 0 12px; }
}
@media print { .ac-sticky, .ac-lib, .ac-tools, .ac-reading-bar, .ac-steps, .ac-comp { display: none !important; } }
'''

JS = r'''/* LogoDemocracia - Academia v2 */
(function () {
  "use strict";
  var KEY = "ld-ac", WIDE = 820, NARROW = 680;
  var S = { fs: 18, wide: false, lib: null, tools: null };
  try { var v = JSON.parse(localStorage.getItem(KEY) || "{}"); for (var k in S) if (v[k] !== undefined) S[k] = v[k]; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  var $ = function (id) { return document.getElementById(id); };
  var mobile = function () { return window.matchMedia("(max-width: 1024px)").matches; };

  function init() {
    var body = document.body, root = document.documentElement.style;
    body.classList.add("ac");
    var lib = $("acLib"), tools = $("acTools"), content = $("content"), tree = $("tree");
    if (!lib || !tools || !content) return;

    var backdrop = document.createElement("div");
    backdrop.className = "ac-backdrop"; backdrop.addEventListener("click", function () { setLib(false); });
    body.appendChild(backdrop);

    // medir la cabecera fija para que los paneles queden debajo
    function medir() { var s = $("acSticky"); if (s) root.setProperty("--ac-head", s.offsetHeight + "px"); }
    medir(); window.addEventListener("resize", medir);

    function aplicarLectura() {
      root.setProperty("--ac-fs", S.fs + "px");
      root.setProperty("--ac-w", (S.wide ? WIDE : NARROW) + "px");
      var b = $("acWidthBtn"); if (b) b.textContent = S.wide ? "Ancho: amplio" : "Ancho: cómodo";
    }
    aplicarLectura();

    // ---- biblioteca ----
    function setLib(open, persist) {
      lib.classList.toggle("collapsed", !open);
      var t = $("acToggleLib"); if (t) t.setAttribute("aria-expanded", open ? "true" : "false");
      body.classList.toggle("ac-lib-open", open && mobile());
      if (persist !== false && !mobile()) { S.lib = open; save(); }
    }
    function setTools(open, persist) {
      tools.classList.toggle("is-hidden", !open);
      var t = $("acToggleTools"); if (t) t.setAttribute("aria-expanded", open ? "true" : "false");
      if (persist !== false && !mobile()) { S.tools = open; save(); }
    }
    var libInicial = mobile() ? false : (S.lib === null ? true : !!S.lib);
    var toolsInicial = mobile() ? false : (S.tools === null ? true : !!S.tools);
    setLib(libInicial, false); setTools(toolsInicial, false);
    $("acToggleLib").addEventListener("click", function () { setLib(lib.classList.contains("collapsed")); });
    $("acHideLib").addEventListener("click", function () { setLib(false); });
    $("acToggleTools").addEventListener("click", function () { setTools(tools.classList.contains("is-hidden")); });
    $("acHideTools").addEventListener("click", function () { setTools(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "[" && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) setLib(lib.classList.contains("collapsed"));
      if (e.key === "Escape" && mobile() && !lib.classList.contains("collapsed")) setLib(false);
    });

    // ---- arbol: quitar emojis, marcar activo ----
    var emoji = /^[\s\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]+/u, lastTitle = "";
    function limpiarArbol() {
      if (!tree) return;
      tree.querySelectorAll("summary, .file").forEach(function (el) {
        var n = el.firstChild; while (n && n.nodeType !== 3) n = n.nextSibling;
        if (n && emoji.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(emoji, "");
      });
    }
    limpiarArbol();
    if (window.MutationObserver && tree) {
      var busyT = false;
      new MutationObserver(function () { if (busyT) return; busyT = true; limpiarArbol(); busyT = false; }).observe(tree, { childList: true, subtree: true });
      tree.addEventListener("click", function (e) {
        var f = e.target.closest && e.target.closest(".file");
        if (!f) return;
        tree.querySelectorAll(".file.is-active").forEach(function (x) { x.classList.remove("is-active"); });
        f.classList.add("is-active"); lastTitle = f.textContent.trim();
        if (mobile()) setLib(false);
      });
    }

    // ---- controles de lectura ----
    $("acBar").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-a]"); if (!b) return;
      var a = b.getAttribute("data-a");
      if (a === "menos") S.fs = Math.max(16, S.fs - 2);
      if (a === "mas") S.fs = Math.min(24, S.fs + 2);
      if (a === "ancho") S.wide = !S.wide;
      aplicarLectura(); save(); progreso();
    });

    // ---- contenido del documento ----
    var el = { welcome: $("acWelcome"), bar: $("acBar"), crumb: $("acCrumb"), crumbDoc: $("acCrumbDoc"), title: $("acTitle"),
      meta: $("acMeta"), steps: $("acSteps"), comp: $("acComp"), answer: $("acAnswer"),
      prog: $("acProgressFill"), pbar: $("acProgBar"), ptext: $("acProgText") };
    var docKey = "", minutos = 0, busy = false;

    function procesar() {
      if (busy) return; busy = true;
      try {
        var h1 = content.querySelector("h1"), titulo = "";
        if (h1) { titulo = h1.textContent.trim(); h1.parentNode.removeChild(h1); }
        var txt = (content.innerText || "").trim();
        var palabras = txt ? txt.split(/\s+/).length : 0, hay = palabras >= 15;
        [el.bar, el.crumb, el.title, el.meta, el.steps, el.comp].forEach(function (n) { n.hidden = !hay; });
        el.welcome.hidden = hay;
        if (hay) {
          var t = titulo || lastTitle || "Documento";
          el.title.textContent = t; el.crumbDoc.textContent = t;
          minutos = Math.max(1, Math.round(palabras / 200));
          el.meta.innerHTML = "<span>" + minutos + " min de lectura</span><span>" + palabras + " palabras</span>";
          if (docKey !== t) {
            docKey = t;
            try { el.answer.value = localStorage.getItem("ld-ac-r:" + t) || ""; } catch (e) { el.answer.value = ""; }
            window.scrollTo(0, 0);
          }
        } else { docKey = ""; minutos = 0; }
        progreso();
      } finally { busy = false; }
    }
    if (window.MutationObserver) new MutationObserver(procesar).observe(content, { childList: true });
    procesar();

    // ---- progreso de lectura ----
    function progreso() {
      var r = content.getBoundingClientRect(), vh = window.innerHeight || 800;
      var total = r.height - vh * 0.5, p = 0;
      if (minutos > 0 && total > 0) p = Math.max(0, Math.min(1, (-r.top + vh * 0.2) / total));
      var pct = Math.round(p * 100);
      el.prog.style.width = pct + "%"; el.pbar.style.width = pct + "%";
      el.ptext.textContent = minutos > 0
        ? "Leíste " + pct + "% · " + (pct >= 98 ? "terminaste" : "quedan unos " + Math.max(1, Math.round(minutos * (1 - p))) + " min")
        : "Elige un documento para empezar.";
      var sec = el.comp.getBoundingClientRect().top < vh * 0.6 && !el.comp.hidden;
      el.steps.querySelectorAll("button").forEach(function (b) {
        var on = (b.getAttribute("data-step") === (sec ? "comprender" : "leer"));
        b.classList.toggle("is-on", on); if (on) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      });
    }
    window.addEventListener("scroll", progreso, { passive: true });
    window.addEventListener("resize", progreso);

    // ---- pasos ----
    el.steps.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-step]"); if (!b) return;
      var s = b.getAttribute("data-step");
      if (s === "leer") window.scrollTo({ top: 0, behavior: "smooth" });
      if (s === "comprender") el.comp.scrollIntoView({ behavior: "smooth", block: "start" });
      if (s === "sophia") abrirSophia();
    });
    function abrirSophia() {
      if (typeof window.openAcademySophiaModal === "function") window.openAcademySophiaModal();
    }
    var sb = $("sophia-score-block");
    if (sb) {
      sb.addEventListener("click", abrirSophia);
      sb.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrirSophia(); } });
    }

    // ---- comprension ----
    el.answer.addEventListener("input", function () {
      if (docKey) { try { localStorage.setItem("ld-ac-r:" + docKey, el.answer.value); } catch (e) {} }
    });
    $("acBack").addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
    $("acReview").addEventListener("click", function () {
      var txt = el.answer.value.trim();
      try {
        if (window.AcademyCartero && typeof window.AcademyCartero.open === "function") {
          window.AcademyCartero.open();
          setTimeout(function () {
            var q = $("academy-cartero-question");
            if (q && txt) {
              q.value = "Mi respuesta a «¿Cuál es la idea central de este texto?»: " + txt + " — ¿La comprendí bien?";
              q.dispatchEvent(new Event("input", { bubbles: true }));
            }
            window.scrollTo({ top: 0, behavior: "smooth" });
          }, 150);
        }
      } catch (e) {}
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
'''

FONT = ('<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Fraunces:opsz,wght@9..144,500;9..144,600&display=swap" rel="stylesheet">')


def objetivos():
    return [b for b in (".", "public") if os.path.isfile(os.path.join(b, PAGE))]


def manifiesto():
    try:
        return json.load(open(os.path.join(BK, "ultimo.json")))
    except Exception:
        return {}


def instalar():
    bases = objetivos()
    if not bases:
        sys.exit("No encuentro pages/archive-template.html. Ejecuta esto dentro de ~/logodemocracy_tech.")
    stamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    man, hecho = manifiesto(), []
    for base in bases:
        page = os.path.join(base, PAGE)
        html = open(page, encoding="utf-8").read()
        etiqueta = "principal" if base == "." else base
        if "themes.css" not in html:
            print(f"- {etiqueta}: SALTADO (primero instala los temas: python3 instalar_temas.py dentro de {base}/)")
            continue
        ya = START in html
        if not ya:
            if "<footer" not in html or '<header class="topbar">' not in html:
                print(f"- {etiqueta}: SALTADO (la pagina no tiene la estructura esperada; no se toco)")
                continue
            bk = os.path.join(BK, stamp, etiqueta)
            os.makedirs(bk, exist_ok=True)
            destino = os.path.join(bk, "archive-template.html")
            shutil.copy2(page, destino)
            man[etiqueta] = destino
        # cuerpo nuevo
        if ya:
            html = re.sub(re.escape(START) + r".*?" + re.escape(END) + r"\n?", lambda m: HTML, html, flags=re.S)
        else:
            html, n = re.subn(r'<header class="topbar">.*?(?=<footer\b)', lambda m: HTML + "\n  ", html, count=1, flags=re.S)
            if n != 1:
                sys.exit(f"No pude reemplazar el cuerpo de {page}. No se cambio nada.")
        # quitar la capa 'lector' si estaba
        html = re.sub(r'\s*<link[^>]*lector\.css[^>]*>', "", html)
        html = re.sub(r'\s*<script[^>]*lector\.js[^>]*></script>', "", html)
        html = re.sub(r'\s*<link[^>]*academia-v2\.css[^>]*>', "", html)
        html = re.sub(r'\s*<script[^>]*academia-v2\.js[^>]*></script>', "", html)
        extra = ('\n  ' + FONT if "family=Inter" not in html else "") + f'\n  <link rel="stylesheet" href="/assets/css/academia-v2.css?v={stamp}">'
        html, n = re.subn(r'(<link[^>]*themes\.css[^>]*>)', lambda m: m.group(1) + extra, html, count=1)
        if n != 1 or "</body>" not in html:
            sys.exit(f"No pude agregar los estilos en {page}. No se cambio nada mas.")
        html = html.replace("</body>", f'  <script src="/assets/js/academia-v2.js?v={stamp}"></script>\n</body>', 1)
        os.makedirs(os.path.join(base, "assets/css"), exist_ok=True)
        os.makedirs(os.path.join(base, "assets/js"), exist_ok=True)
        open(os.path.join(base, "assets/css/academia-v2.css"), "w", encoding="utf-8").write(CSS)
        open(os.path.join(base, "assets/js/academia-v2.js"), "w", encoding="utf-8").write(JS)
        open(page, "w", encoding="utf-8").write(html)
        hecho.append(etiqueta)
    if not hecho:
        sys.exit("No se instalo nada.")
    os.makedirs(BK, exist_ok=True)
    json.dump(man, open(os.path.join(BK, "ultimo.json"), "w"))
    print("Listo. Academia v2 instalada en:", ", ".join(hecho))
    print(f"Para deshacer: python3 instalar_academia_v2.py --undo   (respaldo en {BK}/)")
    print("No se hizo commit, push ni deploy.")


def deshacer():
    man = manifiesto()
    if not man:
        sys.exit("No hay instalacion previa que deshacer.")
    for etiqueta, orig in man.items():
        base = "." if etiqueta == "principal" else etiqueta
        if os.path.isfile(orig):
            shutil.copy2(orig, os.path.join(base, PAGE))
        for f in ("assets/css/academia-v2.css", "assets/js/academia-v2.js"):
            try:
                os.remove(os.path.join(base, f))
            except OSError:
                pass
    os.remove(os.path.join(BK, "ultimo.json"))
    print("Deshecho: pagina original restaurada y archivos de la Academia v2 eliminados.")


if __name__ == "__main__":
    deshacer() if "--undo" in sys.argv else instalar()

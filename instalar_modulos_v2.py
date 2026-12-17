#!/usr/bin/env python3
"""
instalar_modulos_v2.py - Mismo diseno de la Academia v2 para Logos, Sophia y Rey Filosofo,
y nuevo diseno del login (panel de la barra de menu) en TODAS las paginas con login.

Que hace:
  - Logos / Sophia / Rey Filosofo: cabecera nueva (modulos, selector de tema Papel/Oscuro/Verde,
    boton para plegar la navegacion, login), navegacion lateral estilo biblioteca (plegable;
    en celular es un panel deslizable), titulo y contenido con tipografia de lectura,
    y los tres temas aplicados a sus vistas.
  - Login: panel nuevo (tarjeta, campos y botones segun el tema). Tambien se aplica a la Academia.

Conserva toda la logica existente (ids, clases y scripts). No toca JavaScript existente.

Uso (desde ~/logodemocracy_tech):
  python3 instalar_modulos_v2.py          instala
  python3 instalar_modulos_v2.py --undo   deshace (restaura las paginas originales)

Requisito: temas instalados (instalar_temas.py). Se aplica en la carpeta principal y en public/.
No hace commit, push ni deploy.
"""
import datetime, json, os, re, shutil, sys

BK = ".backup_modulos_v2"
PAGES = {  # archivo -> (modulo activo, etiqueta)
    "logos.html": "Logos", "sophia.html": "Sophia", "rey-filosofo.html": "Rey Fil&oacute;sofo",
}
ARCHIVE = "archive-template.html"
FONT = ('<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&'
        'family=Fraunces:opsz,wght@9..144,500;9..144,600&display=swap" rel="stylesheet">')


def header(activo):
    def lk(href, txt, key):
        on = ' active" aria-current="page' if key == activo else ""
        return f'<a href="{href}" class="module-link{on}">{txt}</a>'
    return f'''<!--MD2-START-->
<div class="md-sticky" id="mdSticky">
<header class="topbar md-header">
  <button type="button" class="md-iconbtn" id="mdToggleNav" aria-expanded="true" aria-controls="mdNav" aria-label="Mostrar u ocultar la navegaci&oacute;n">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4V20"/></svg>
  </button>
  <a href="/" class="brand">LOGODEMOCRACY</a>
  <nav class="module-nav md-nav-top" aria-label="M&oacute;dulos">
    {lk("/pages/archive-template.html", "Academia", "Academia")}
    {lk("/pages/logos.html", "Logos", "Logos")}
    {lk("/pages/sophia.html", "Sophia", "Sophia")}
    {lk("/pages/rey-filosofo.html", "Rey Fil&oacute;sofo", "Rey Fil&oacute;sofo")}
  </nav>
  <div class="md-right">
    <div class="theme-switch" role="group" aria-label="Tema de color"><button type="button" data-theme-set="papel" aria-pressed="false">Papel</button><button type="button" data-theme-set="oscuro" aria-pressed="false">Oscuro</button><button type="button" data-theme-set="verde" aria-pressed="false">Verde</button></div>
    <div id="ld-header-auth"></div>
  </div>
  <button class="mobile-menu-btn" id="mobileMenuBtn" aria-label="Abrir men&uacute;" hidden></button>
</header>
</div>
<!--MD2-END-->
'''


# ------------------------------------------------------------------ CSS compartida: LOGIN
AUTH_CSS = r'''/* LogoDemocracia - login (panel de la barra de menu). Se carga DESPUES de themes.css. */
#ld-header-auth { display: flex; align-items: center; gap: 10px; font-size: 14px; }
body #ld-header-auth .user-menu { font: 500 13px Inter, system-ui, sans-serif; color: var(--ld-muted); text-decoration: none; }
body #ld-header-auth .auth-btn {
  min-height: 44px; padding: 0 16px; border-radius: 6px; border: 0; cursor: pointer; text-decoration: none;
  font: 600 14px Inter, system-ui, sans-serif; background: var(--ld-accent); color: var(--ld-on-accent);
}
body #ld-header-auth .auth-btn:hover { filter: brightness(.95); }

body #ld-header-auth .auth-panel {
  top: 68px; right: 16px; width: min(380px, calc(100vw - 32px)); padding: 24px; border-radius: 12px;
  background: var(--ld-card); color: var(--ld-text); border: 1px solid var(--ld-border);
  box-shadow: 0 16px 48px rgba(0, 0, 0, .28); font-family: Inter, system-ui, sans-serif; font-size: 14px; line-height: 1.5;
}
body #ld-header-auth .auth-panel h3, body #ld-header-auth .auth-title {
  margin: 0 0 16px; font: 600 22px/1.2 Fraunces, Georgia, serif; color: var(--ld-text);
}
body #ld-header-auth .auth-description, body #ld-header-auth .auth-message { color: var(--ld-muted); margin: 0 0 16px; }
body #ld-header-auth .auth-field {
  min-height: 44px; padding: 0 12px; border: 1px solid var(--ld-border); border-radius: 6px;
  background: var(--ld-bg); color: var(--ld-text); font: 16px Inter, system-ui, sans-serif;
}
body #ld-header-auth .auth-field::placeholder { color: var(--ld-muted); opacity: .8; }
body #ld-header-auth .auth-field:focus { outline: 2px solid var(--ld-accent); outline-offset: 1px; border-color: var(--ld-accent); }
body #ld-header-auth .auth-submit {
  min-height: 44px; padding: 0 20px; border: 0; border-radius: 6px; cursor: pointer;
  background: var(--ld-accent); color: var(--ld-on-accent); font: 600 15px Inter, system-ui, sans-serif;
}
body #ld-header-auth .auth-submit:hover { filter: brightness(.95); }
body #ld-header-auth .auth-secondary {
  min-height: 44px; padding: 0 12px; border: 1px solid var(--ld-border); border-radius: 6px; text-decoration: none; cursor: pointer;
  background: var(--ld-card); color: var(--ld-text); font: 14px Inter, system-ui, sans-serif;
}
body #ld-header-auth .auth-link, body #ld-header-auth .auth-forgot, body #ld-header-auth .auth-back-login {
  color: var(--ld-accent); font: 500 14px Inter, system-ui, sans-serif; min-height: 32px;
}
body #ld-header-auth .auth-switch { color: var(--ld-muted); font-size: 14px; }
body #ld-header-auth .auth-close {
  top: 10px; right: 10px; width: 36px; height: 36px; border-radius: 6px; color: var(--ld-muted); font-size: 22px;
}
body #ld-header-auth .auth-close:hover { background: var(--ld-surface); color: var(--ld-text); }
body #ld-header-auth .auth-password-toggle { color: var(--ld-muted); opacity: 1; font-size: 13px; min-height: 32px; }
body #ld-header-auth .auth-error { color: #c0362c; font-size: 14px; }
[data-theme="oscuro"] body #ld-header-auth .auth-error, [data-theme="oscuro"] #ld-header-auth .auth-error { color: #ff7b72; }
body #ld-header-auth .auth-confirm-error { color: #c0362c; font-size: 13px; }
body #ld-header-auth button:focus-visible, body #ld-header-auth a:focus-visible { outline: 2px solid var(--ld-accent); outline-offset: 2px; }
@media (max-width: 700px) { body #ld-header-auth .auth-panel { top: 64px; left: 16px; right: 16px; width: auto; } }
'''

# ------------------------------------------------------------------ CSS de los modulos
MD_CSS = r'''/* LogoDemocracia - modulos v2 (Logos, Sophia, Rey Filosofo). Se carga DESPUES de themes.css. */
:root {
  --md-head: 60px;
  /* variables antiguas de los modulos -> temas */
  --c-bg: var(--ld-bg); --c-text: var(--ld-text); --c-muted: var(--ld-muted); --c-border: var(--ld-border);
  --accent: var(--ld-accent); --header-color: var(--ld-accent); --header-border: var(--ld-border);
  --s-surface: var(--ld-card); --s-panel: var(--ld-surface); --s-border: var(--ld-border);
}
body { font-family: Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif !important; }
body a { text-decoration: none; }

/* ---- Cabecera ---- */
.md-sticky { position: sticky; top: 0; z-index: 1000; }
.md-header {
  display: flex !important; flex-wrap: wrap !important; align-items: center !important; gap: 8px 20px !important;
  height: auto !important; min-height: 56px; padding: 8px 16px !important; position: relative !important;
  font-family: inherit !important; background: var(--ld-surface) !important; border-bottom: 1px solid var(--ld-border) !important;
}
.md-header .brand { font-weight: 600 !important; letter-spacing: .08em; font-size: 14px !important; font-family: inherit !important; color: var(--ld-accent) !important; }
.md-header .module-nav {
  display: flex !important; flex-direction: row !important; flex-wrap: wrap; gap: 4px; position: static !important; width: auto !important;
  padding: 0 !important; margin: 0 !important; background: none !important; border: 0 !important; max-height: none !important;
}
.md-header .module-link { display: inline-block !important; padding: 10px 12px !important; border-radius: 6px; font-size: 14px !important; font-family: inherit !important; }
.md-header .module-link.active { font-weight: 600; background: var(--ld-accent-soft) !important; color: var(--ld-accent-soft-text) !important; border-color: var(--ld-accent) !important; box-shadow: none !important; }
.md-right { margin-left: auto; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
#mobileMenuBtn { display: none !important; }
.theme-switch { margin-right: 0 !important; }
.theme-switch button { min-height: 44px !important; }
.md-iconbtn { width: 44px; height: 44px; display: inline-flex; align-items: center; justify-content: center; border-radius: 6px; cursor: pointer;
  border: 1px solid var(--ld-border); background: var(--ld-card); color: var(--ld-text); }
.md-iconbtn:hover { border-color: var(--ld-accent); }
.md-iconbtn.md-flat { border: 0; background: transparent; color: var(--ld-muted); font-size: 20px; }
body button:focus-visible, body a:focus-visible, body input:focus-visible, body textarea:focus-visible, body select:focus-visible { outline: 2px solid var(--ld-accent); outline-offset: 2px; }

/* ---- Estructura ---- */
.md-layout { display: flex !important; flex-wrap: wrap; align-items: flex-start; flex: 1; background: var(--ld-bg); overflow: visible !important; }

/* ---- Navegacion lateral (estilo biblioteca) ---- */
.md-nav {
  display: block !important; flex: 0 1 272px !important; width: auto !important; min-width: 240px; box-sizing: border-box; padding: 16px !important;
  border-right: 1px solid var(--ld-border) !important; background: var(--ld-bg) !important;
  position: sticky; top: var(--md-head); min-height: calc(100vh - var(--md-head)); max-height: calc(100vh - var(--md-head)); overflow-y: auto !important;
}
.md-nav.collapsed { display: none !important; }
.md-nav .sidebar-rail { display: none !important; }
.md-nav .sidebar-content { display: block !important; padding: 0 !important; background: transparent !important; width: auto !important; }
.md-nav [class*="-module-label"] { display: flex !important; align-items: center; gap: 8px; padding: 0 0 12px 8px !important; border: 0 !important; background: transparent !important; }
.md-nav .module-badge { width: 20px; height: 20px; border-radius: 4px; font-size: 11px; display: inline-flex; align-items: center; justify-content: center;
  background: var(--ld-accent) !important; color: var(--ld-on-accent) !important; }
.md-nav .module-name { font-size: 12px; font-weight: 600; letter-spacing: .06em; color: var(--ld-accent) !important; }
.md-nav .module-version { margin-left: auto; font-size: 12px; color: var(--ld-muted) !important; }
.md-nav .tree { background: transparent !important; border: 0 !important; padding: 0 !important; display: flex; flex-direction: column; gap: 2px; }
.md-nav [class*="nav-section"] { margin: 0 !important; padding: 0 !important; border: 0 !important; }
.md-nav [class*="nav-item"] {
  display: flex !important; align-items: center; gap: 8px; width: 100%; box-sizing: border-box; min-height: 44px; padding: 10px 8px !important;
  border: 0 !important; border-radius: 6px !important; background: transparent !important; color: var(--ld-muted) !important; cursor: pointer;
  font: 400 14px/1.35 Inter, system-ui, sans-serif !important; text-align: left; letter-spacing: 0 !important; text-transform: none !important;
}
.md-nav [class*="nav-item"]:hover { background: var(--ld-surface) !important; color: var(--ld-text) !important; }
.md-nav [class*="nav-item"].active { background: var(--ld-accent-soft) !important; color: var(--ld-accent-soft-text) !important; font-weight: 600 !important; }
.md-nav [class*="nav-item--sub"] { padding-left: 24px !important; }
.md-nav [class*="nav-icon"] { color: inherit !important; opacity: .8; width: 18px; text-align: center; }
.md-nav [class*="nav-group-label"] { padding: 16px 8px 8px !important; font-size: 12px !important; font-weight: 600 !important; letter-spacing: .06em; color: var(--ld-text) !important; text-transform: none !important; }
.md-nav .epistemic { margin-top: 16px; padding: 0 !important; border: 0 !important; background: transparent !important; }
.md-nav .philosopher {
  display: flex; gap: 10px; align-items: flex-start; padding: 14px !important; border-radius: 8px !important;
  background: var(--ld-card) !important; border: 1px solid var(--ld-border) !important; color: var(--ld-text) !important; cursor: pointer;
}
.md-nav .philosopher:hover { border-color: var(--ld-accent) !important; }
.md-nav .phil-name { font-size: 14px; font-weight: 600; color: var(--ld-text) !important; }
.md-nav .phil-msg { font-size: 13px; line-height: 1.5; color: var(--ld-muted) !important; }

/* ---- Contenido ---- */
.md-main { flex: 999 1 520px !important; min-width: 0; box-sizing: border-box; padding: 24px 32px 64px !important; display: block !important;
  overflow: visible !important; background: var(--ld-bg) !important; }
.md-main > .document-header {
  max-width: 1000px; margin: 0 auto 24px !important; padding: 0 0 16px !important; box-sizing: border-box;
  background: transparent !important; border: 0 !important; border-bottom: 1px solid var(--ld-border) !important;
  font: 600 clamp(26px, 4vw, 34px)/1.2 Fraunces, Georgia, serif !important; letter-spacing: 0 !important; color: var(--ld-text) !important;
}
.md-main > .document-content { max-width: 1000px; margin: 0 auto; padding: 0 !important; overflow: visible !important; display: block !important; background: transparent !important; color: var(--ld-text) !important; }
.md-main > .document-content h1, .md-main > .document-content h2, .md-main > .document-content h3 { font-family: Fraunces, Georgia, serif; color: var(--ld-text); }

/* ---- Contenido de las vistas: los modulos antiguos traen colores fijos para fondo oscuro ---- */
.md-main .document-content *:not(svg):not(path):not(circle):not(line):not(rect) { color: var(--ld-text); border-color: var(--ld-border); text-shadow: none; }
.md-main .document-content *[style*="color"] { color: var(--ld-text) !important; }
.md-main .document-content p, .md-main .document-content li { color: var(--ld-text); font-size: 16px; line-height: 1.7; }
.md-main .document-content :is([class*="label"], [class*="caption"], [class*="meta"], [class*="hint"], [class*="note"], [class*="disclaimer"], small, figcaption) { color: var(--ld-muted); }
.md-main .document-content :is([class*="eyebrow"], [class*="kicker"], [class*="section-label"], [class*="view-label"]) { color: var(--ld-accent); font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; }
.md-main .document-content h1, .md-main .document-content h2, .md-main .document-content h3, .md-main .document-content h4 { font-family: Fraunces, Georgia, serif !important; font-weight: 600; color: var(--ld-text); letter-spacing: 0; text-transform: none; }
.md-main .document-content a { color: var(--ld-accent); text-decoration: underline; }
.md-main .document-content :is([class*="card"], [class*="panel"], [class*="box"], [class*="drop"], [class*="zone"], fieldset, details) {
  background-color: var(--ld-card); border-color: var(--ld-border);
}
.md-main .document-content :is(textarea, input[type="text"], input[type="search"], input[type="email"], input:not([type]), select) {
  background: var(--ld-card) !important; color: var(--ld-text) !important; border: 1px solid var(--ld-border) !important; border-radius: 6px;
  font: 16px/1.6 Inter, system-ui, sans-serif !important; padding: 10px 12px; box-shadow: none;
}
.md-main .document-content :is(textarea, input)::placeholder { color: var(--ld-muted) !important; opacity: .8; }
.md-main .document-content :is(textarea, input, select):focus { outline: 2px solid var(--ld-accent); outline-offset: 1px; border-color: var(--ld-accent) !important; }
.md-main .document-content :is(button, .btn, [class*="-btn"], input[type="button"], input[type="submit"]) {
  min-height: 44px; padding: 10px 18px; border: 0; border-radius: 6px; cursor: pointer; text-decoration: none;
  background: var(--ld-accent) !important; color: var(--ld-on-accent) !important; font: 600 15px Inter, system-ui, sans-serif !important; letter-spacing: 0 !important; text-transform: none !important; box-shadow: none; background-image: none !important;
}
.md-main .document-content :is(button, .btn, [class*="-btn"]):hover { filter: brightness(.95); }
.md-main .document-content :is(button, [class*="-btn"]) * { color: inherit !important; }
.md-main .document-content :is(.btn-secondary, [class*="secondary"], [class*="ghost"], [class*="outline"]) { background: var(--ld-card) !important; color: var(--ld-text) !important; border: 1px solid var(--ld-border); }
.md-main .document-content code, .md-main .document-content pre { font-family: ui-monospace, Menlo, Consolas, monospace; background: var(--ld-surface); color: var(--ld-text); border-radius: 6px; }

/* ---- Ventana del tutor Rey Filosofo y pie ---- */
.chat-popup-container { background: var(--ld-card) !important; color: var(--ld-text) !important; border: 1px solid var(--ld-border) !important; border-radius: 12px !important; box-shadow: 0 16px 48px rgba(0,0,0,.28) !important; font-family: Inter, system-ui, sans-serif; }
.chat-popup-container :is(div, p, span, h1, h2, h3, h4, header, footer, label) { color: var(--ld-text); border-color: var(--ld-border); }
.chat-popup-container :is(textarea, input) { background: var(--ld-bg) !important; color: var(--ld-text) !important; border: 1px solid var(--ld-border) !important; border-radius: 6px; font: 16px Inter, system-ui, sans-serif !important; }
.chat-popup-container button { background: var(--ld-accent) !important; color: var(--ld-on-accent) !important; border: 0 !important; border-radius: 6px; min-height: 40px; font-weight: 600; }
.chat-popup-container #btnCloseChat { background: transparent !important; color: var(--ld-muted) !important; }
.md-nav .rf-library-card, .md-nav .rf-library-card--cta { margin: 12px 0 0 !important; padding: 14px !important; border-radius: 8px !important; background: var(--ld-card) !important; background-image: none !important; border: 1px solid var(--ld-border) !important; box-shadow: none !important; color: var(--ld-text) !important; cursor: pointer; }
.md-nav .rf-library-card:hover { border-color: var(--ld-accent) !important; }
.md-nav .rf-library-card * { background: transparent !important; color: var(--ld-text) !important; box-shadow: none !important; }
.md-nav .rf-library-card-cta { color: var(--ld-accent) !important; font-weight: 600; font-size: 14px; }
.md-nav .philosopher * { color: inherit; background: transparent; }
.md-nav [class*="nav-item"] { background-image: none !important; box-shadow: none !important; }
.footer { background: var(--ld-surface) !important; border-top: 1px solid var(--ld-border) !important; color: var(--ld-muted) !important; }
.footer a { color: var(--ld-muted) !important; }

/* ---- Celular y tablet ---- */
.md-backdrop { display: none; }
@media (max-width: 1024px) {
  .md-nav { position: fixed !important; top: 0; left: 0; bottom: 0; max-height: none !important; width: min(86vw, 320px) !important; flex: none !important;
    z-index: 1100 !important; box-shadow: 0 0 40px rgba(0,0,0,.35); padding-top: 24px !important; }
  body.md-nav-open .md-backdrop { display: block; position: fixed; inset: 0; z-index: 1090; background: rgba(0,0,0,.45); }
  .md-main { padding: 20px 16px 48px !important; flex-basis: 100% !important; }
}
@media (max-width: 640px) {
  .md-sticky { position: static; }
  .md-header { gap: 8px 10px !important; padding: 8px 12px !important; }
  .md-right { display: contents; }
  #ld-header-auth { order: 2; margin-left: auto; }
  #ld-header-auth .user-menu { display: none; }
  .md-header .module-nav { order: 3; flex-basis: 100%; gap: 2px; }
  .md-header .module-link { padding: 10px 8px !important; }
  .theme-switch { order: 4; }
  .theme-switch button { padding: 0 10px !important; }
}
'''

MD_JS = r'''/* LogoDemocracia - modulos v2 */
(function () {
  "use strict";
  var KEY = "ld-md-nav";
  var $ = function (id) { return document.getElementById(id); };
  var mobile = function () { return window.matchMedia("(max-width: 1024px)").matches; };
  function init() {
    var nav = $("mdNav"), btn = $("mdToggleNav"), body = document.body;
    if (!nav || !btn) return;
    var bd = document.createElement("div"); bd.className = "md-backdrop";
    bd.addEventListener("click", function () { set(false); }); body.appendChild(bd);
    function medir() { var s = $("mdSticky"); if (s) document.documentElement.style.setProperty("--md-head", s.offsetHeight + "px"); }
    medir(); window.addEventListener("resize", medir);
    function set(open, persist) {
      nav.classList.toggle("collapsed", !open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      body.classList.toggle("md-nav-open", open && mobile());
      if (persist !== false && !mobile()) { try { localStorage.setItem(KEY, open ? "1" : "0"); } catch (e) {} }
    }
    var ini = true;
    if (mobile()) ini = false; else { try { ini = localStorage.getItem(KEY) !== "0"; } catch (e) {} }
    set(ini, false);
    btn.addEventListener("click", function () { set(nav.classList.contains("collapsed")); });
    nav.addEventListener("click", function (e) {
      if (mobile() && e.target.closest && e.target.closest("[class*='nav-item']")) set(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "[" && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) set(nav.classList.contains("collapsed"));
      if (e.key === "Escape" && mobile() && !nav.classList.contains("collapsed")) set(false);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
'''


def manifiesto():
    try:
        return json.load(open(os.path.join(BK, "ultimo.json")))
    except Exception:
        return {}


def parchar_modulo(html, nombre, stamp):
    """Devuelve html parchado o None si la estructura no es la esperada."""
    if "<!--MD2-START-->" in html:
        html = re.sub(r"<!--MD2-START-->.*?<!--MD2-END-->\n?", lambda m: header(PAGES[nombre]), html, flags=re.S)
    else:
        html, n = re.subn(r'<header class="topbar">.*?(?=<div class="layout">)', lambda m: header(PAGES[nombre]) + "\n  ", html, count=1, flags=re.S)
        if n != 1:
            return None
        html, n1 = re.subn(r'<div class="layout">', '<div class="layout md-layout">', html, count=1)
        html, n2 = re.subn(r'<aside class="sidebar">', '<aside class="sidebar md-nav" id="mdNav">', html, count=1)
        html, n3 = re.subn(r'<main class="document">', '<main class="document md-main">', html, count=1)
        if not (n1 and n2 and n3):
            return None
    return html


def agregar_recursos(html, stamp, md):
    for pat in (r'\s*<link[^>]*(?:modulos-v2|auth-v2)\.css[^>]*>', r'\s*<script[^>]*modulos-v2\.js[^>]*></script>'):
        html = re.sub(pat, "", html)
    extra = ('\n  ' + FONT if "family=Inter" not in html else "")
    if md:
        extra += f'\n  <link rel="stylesheet" href="/assets/css/modulos-v2.css?v={stamp}">'
    extra += f'\n  <link rel="stylesheet" href="/assets/css/auth-v2.css?v={stamp}">'
    html, n = re.subn(r'(<link[^>]*themes\.css[^>]*>)', lambda m: m.group(1) + extra, html, count=1)
    if n != 1:
        return None
    if md:
        html = html.replace("</body>", f'  <script src="/assets/js/modulos-v2.js?v={stamp}"></script>\n</body>', 1)
    return html


def asegurar_temas(html, stamp):
    """Los modulos todavia no cargan los temas: se agregan tras base-layout.css."""
    if "themes.css" in html:
        return html
    tags = (f'\n  <link rel="stylesheet" href="/assets/css/themes.css?v={stamp}">'
            f'\n  <script src="/assets/js/theme.js?v={stamp}"></script>')
    # despues del ULTIMO <link rel=stylesheet> del head, para ganar la cascada
    head_end = html.find("</head>")
    if head_end < 0:
        return None
    return html[:head_end] + tags + "\n" + html[head_end:]


def instalar():
    stamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    man, hecho = manifiesto(), []
    bases = [b for b in (".", "public") if os.path.isdir(os.path.join(b, "pages"))]
    if not bases:
        sys.exit("Ejecuta esto dentro de ~/logodemocracy_tech (no encuentro la carpeta pages/).")
    for base in bases:
        etq = "principal" if base == "." else base
        if not os.path.isfile(os.path.join(base, "assets/css/themes.css")) or not os.path.isfile(os.path.join(base, "assets/js/theme.js")):
            print(f"- {etq}: SALTADO (faltan los temas; ejecuta primero instalar_temas.py)")
            continue
        wrote = False
        objetivos = [(n, True) for n in PAGES] + [(ARCHIVE, False)]
        for nombre, es_modulo in objetivos:
            page = os.path.join(base, "pages", nombre)
            if not os.path.isfile(page):
                continue
            html = open(page, encoding="utf-8").read()
            if not es_modulo and "themes.css" not in html:
                print(f"- {etq}/{nombre}: SALTADO (sin temas)")
                continue
            yaMD, yaAUTH = "modulos-v2.css" in html or "<!--MD2-START-->" in html, "auth-v2.css" in html
            clave = f"{etq}/{nombre}"
            if not (yaMD or yaAUTH) or clave not in man:
                bk = os.path.join(BK, stamp, etq)
                os.makedirs(bk, exist_ok=True)
                if not (yaMD or yaAUTH):
                    shutil.copy2(page, os.path.join(bk, nombre))
                    man[clave] = os.path.join(bk, nombre)
            nuevo = html
            if es_modulo:
                nuevo = parchar_modulo(nuevo, nombre, stamp)
                if nuevo is None:
                    print(f"- {etq}/{nombre}: SALTADO (estructura inesperada; no se toco)")
                    continue
                nuevo = asegurar_temas(nuevo, stamp)
                if nuevo is None:
                    print(f"- {etq}/{nombre}: SALTADO (sin </head>)")
                    continue
            nuevo = agregar_recursos(nuevo, stamp, es_modulo)
            if nuevo is None:
                print(f"- {etq}/{nombre}: SALTADO (no pude enlazar estilos)")
                continue
            open(page, "w", encoding="utf-8").write(nuevo)
            hecho.append(clave); wrote = True
        if wrote:
            for rel, txt in (("assets/css/modulos-v2.css", MD_CSS), ("assets/css/auth-v2.css", AUTH_CSS), ("assets/js/modulos-v2.js", MD_JS)):
                os.makedirs(os.path.dirname(os.path.join(base, rel)), exist_ok=True)
                open(os.path.join(base, rel), "w", encoding="utf-8").write(txt)
    if not hecho:
        sys.exit("No se instalo nada.")
    os.makedirs(BK, exist_ok=True)
    json.dump(man, open(os.path.join(BK, "ultimo.json"), "w"))
    print("Listo. Instalado en:", ", ".join(hecho))
    print(f"Para deshacer: python3 instalar_modulos_v2.py --undo   (respaldo en {BK}/)")
    print("No se hizo commit, push ni deploy.")


def deshacer():
    man = manifiesto()
    if not man:
        sys.exit("No hay instalacion previa que deshacer.")
    for clave, orig in man.items():
        etq, nombre = clave.split("/", 1)
        base = "." if etq == "principal" else etq
        if os.path.isfile(orig):
            shutil.copy2(orig, os.path.join(base, "pages", nombre))
        for rel in ("assets/css/modulos-v2.css", "assets/css/auth-v2.css", "assets/js/modulos-v2.js"):
            try:
                os.remove(os.path.join(base, rel))
            except OSError:
                pass
    os.remove(os.path.join(BK, "ultimo.json"))
    print("Deshecho: paginas originales restauradas y archivos de modulos v2 eliminados.")


if __name__ == "__main__":
    deshacer() if "--undo" in sys.argv else instalar()

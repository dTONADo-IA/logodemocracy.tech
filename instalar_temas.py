#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Instalador de temas (Papel / Oscuro / Verde) para la Academia de LogoDemocracy.

Uso (desde ~/logodemocracy_tech):
    python3 instalar_temas.py          -> instala (se puede repetir sin problema)
    python3 instalar_temas.py --undo   -> deshace todo y restaura el respaldo

Que hace:
  1. Respalda pages/archive-template.html en .backup_temas/<fecha>/
  2. Crea assets/css/themes.css  (colores de los 3 temas + ajustes de la Academia)
  3. Crea assets/js/theme.js     (selector y memoria de la eleccion)
  4. Agrega al HTML el link al CSS, el script y el selector de tema en la barra superior

No toca ningun otro archivo. No hace commit, push ni deploy.
"""
import re
import shutil
import sys
import time
import subprocess
from pathlib import Path

ROOT = Path.cwd()
HTML = ROOT / "pages" / "archive-template.html"
CSS = ROOT / "assets" / "css" / "themes.css"
JS = ROOT / "assets" / "js" / "theme.js"
BK_ROOT = ROOT / ".backup_temas"

THEMES_CSS = r"""/* LogoDemocracy - temas de color (Papel / Oscuro / Verde)
   Se carga DESPUES de archive.css y base-layout.css y los sobreescribe. */

:root, [data-theme="papel"] {
  color-scheme: light;
  --ld-bg:#f6f3ec; --ld-surface:#ece7db; --ld-card:#fcfaf5; --ld-text:#1f2328; --ld-muted:#57534a;
  --ld-border:#d3ccbb; --ld-track:#ddd6c5; --ld-accent:#1a7f37; --ld-on-accent:#ffffff;
  --ld-accent-soft:#d4ead7; --ld-accent-soft-text:#14532d;
}
[data-theme="oscuro"] {
  color-scheme: dark;
  --ld-bg:#0d1117; --ld-surface:#161b22; --ld-card:#1c2128; --ld-text:#e6edf3; --ld-muted:#9aa4b0;
  --ld-border:#30363d; --ld-track:#30363d; --ld-accent:#3fb950; --ld-on-accent:#0d1117;
  --ld-accent-soft:#12301b; --ld-accent-soft-text:#7ee787;
}
[data-theme="verde"] {
  color-scheme: light;
  --ld-bg:#eef4f0; --ld-surface:#e0ebe4; --ld-card:#f8fbf9; --ld-text:#14231a; --ld-muted:#475a4f;
  --ld-border:#bfd1c6; --ld-track:#cfdfd5; --ld-accent:#1a7f37; --ld-on-accent:#ffffff;
  --ld-accent-soft:#c9e6d1; --ld-accent-soft-text:#14532d;
}

/* ---- Base ---- */
html, body { background: var(--ld-bg) !important; color: var(--ld-text) !important; }
.page { background: var(--ld-bg) !important; color: var(--ld-text) !important; }

/* ---- Barra superior ---- */
.topbar {
  background: var(--ld-surface) !important;
  border-bottom: 1px solid var(--ld-border) !important;
  --header-color: var(--ld-text);
  --header-border: var(--ld-border);
  color: var(--ld-text) !important;
}
.topbar .brand { color: var(--ld-accent) !important; }
.module-link { color: var(--ld-muted) !important; }
.module-link:hover { color: var(--ld-text) !important; }
.module-link.active { color: var(--ld-accent-soft-text) !important; background: var(--ld-accent-soft) !important; border-radius: 6px; }
.mobile-menu-btn { color: var(--ld-text) !important; }
#ld-header-auth, #ld-header-auth * { color: var(--ld-text); }

/* ---- Selector de tema ---- */
.theme-switch { display: inline-flex; gap: 4px; margin-right: 12px; vertical-align: middle; }
.theme-switch button {
  min-height: 40px; padding: 0 12px; border-radius: 6px; cursor: pointer;
  font: inherit; font-size: 13px; line-height: 1;
  border: 2px solid transparent; color: #1f2328;
}
.theme-switch button[data-theme-set="papel"]  { background: #f6f3ec; color: #1f2328; }
.theme-switch button[data-theme-set="oscuro"] { background: #0d1117; color: #e6edf3; }
.theme-switch button[data-theme-set="verde"]  { background: #e2ece6; color: #14231a; }
.theme-switch button[aria-pressed="true"] { border-color: var(--ld-accent); }
.theme-switch button:focus-visible { outline: 2px solid var(--ld-accent); outline-offset: 2px; }

/* ---- Sidebar ---- */
.sidebar, .sidebar-content, .sidebar-rail {
  background: var(--ld-bg) !important;
  border-color: var(--ld-border) !important;
  color: var(--ld-text) !important;
}
.sidebar-toggle { color: var(--ld-muted) !important; }
.module-badge { background: var(--ld-accent) !important; color: var(--ld-on-accent) !important; }
.module-name { color: var(--ld-accent) !important; }
.module-version { color: var(--ld-muted) !important; }
.philosopher, .sophia-score-card {
  background: var(--ld-card) !important;
  border: 1px solid var(--ld-border) !important;
  color: var(--ld-text) !important;
}
.philosopher-title { color: var(--ld-text) !important; }
.philosopher-text, .sophia-card-action { color: var(--ld-muted) !important; }
.philosopher-btn { background: var(--ld-accent) !important; color: var(--ld-on-accent) !important; border-color: var(--ld-accent) !important; }
.sophia-card-tag { color: var(--ld-text) !important; }
.sophia-status-dot { background: var(--ld-accent) !important; }
.tree, .tree a, .tree li, .tree div, .tree span, .tree button { color: var(--ld-muted) !important; border-color: var(--ld-border) !important; }
.tree a:hover, .tree li:hover, .tree button:hover { color: var(--ld-text) !important; }
.tree [class*="active"], .tree [class*="selected"], .tree [class*="current"] {
  background: var(--ld-accent-soft) !important; color: var(--ld-accent-soft-text) !important; border-radius: 6px;
}

/* ---- Documento ---- */
.document, .document-content { background: var(--ld-bg) !important; color: var(--ld-text) !important; }
.document-header { background: var(--ld-surface) !important; color: var(--ld-muted) !important; border-color: var(--ld-border) !important; }
.content, .content p, .content li, .content td, .content span { color: var(--ld-text) !important; }
.content h1, .content h3, .content h4, .content h5, .content h6, .content strong, .content b { color: var(--ld-text) !important; }
.content h2 { color: var(--ld-accent) !important; }
.content a { color: var(--ld-accent) !important; }
.content blockquote { background: var(--ld-surface) !important; border-color: var(--ld-accent) !important; }
.content blockquote p { color: var(--ld-muted) !important; }
.content code { background: var(--ld-surface) !important; color: var(--ld-text) !important; }
.content pre { background: var(--ld-surface) !important; border: 1px solid var(--ld-border) !important; }
.content table, .content th, .content td { border-color: var(--ld-border) !important; }
.content th { background: var(--ld-surface) !important; }
.content hr { border-color: var(--ld-border) !important; background: var(--ld-border) !important; }

/* ---- Pie de pagina ---- */
.footer { background: var(--ld-surface) !important; color: var(--ld-muted) !important; border-top: 1px solid var(--ld-border) !important; }
.footer a, .footer-email { color: var(--ld-muted) !important; }
.footer a:hover { color: var(--ld-accent) !important; }
.footer-logo { color: var(--ld-accent) !important; }
.footer-nav-title { color: var(--ld-text) !important; }
.footer-link-disabled { color: var(--ld-muted) !important; opacity: .6; }
.footer-tagline, .footer-contact-note, .footer-copy, .footer-bottom-text { color: var(--ld-muted) !important; }
"""

THEME_JS = r"""(function () {
  var KEY = 'ld-theme', TEMAS = ['papel', 'oscuro', 'verde'];
  function guardado() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function inicial() {
    var g = guardado();
    if (TEMAS.indexOf(g) > -1) return g;
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'papel';
  }
  function marcar(t) {
    document.querySelectorAll('[data-theme-set]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-set') === t));
    });
  }
  function aplicar(t, guardar) {
    document.documentElement.setAttribute('data-theme', t);
    if (guardar) { try { localStorage.setItem(KEY, t); } catch (e) {} }
    marcar(t);
  }
  aplicar(inicial(), false);
  document.addEventListener('DOMContentLoaded', function () {
    marcar(document.documentElement.getAttribute('data-theme'));
    document.querySelectorAll('[data-theme-set]').forEach(function (b) {
      b.addEventListener('click', function () { aplicar(b.getAttribute('data-theme-set'), true); });
    });
  });
})();
"""

SELECTOR = (
    '<div class="theme-switch" role="group" aria-label="Tema de color">'
    '<button type="button" data-theme-set="papel" aria-pressed="false">Papel</button>'
    '<button type="button" data-theme-set="oscuro" aria-pressed="false">Oscuro</button>'
    '<button type="button" data-theme-set="verde" aria-pressed="false">Verde</button>'
    '</div>'
)


def salir(msg, code=1):
    print(msg)
    sys.exit(code)


def parchar(html, ver):
    # 1) link y script en <head>
    if "themes.css" in html:
        html = re.sub(r"/assets/css/themes\.css\?v=[^\"']*", "/assets/css/themes.css?v=%s" % ver, html)
        html = re.sub(r"/assets/js/theme\.js\?v=[^\"']*", "/assets/js/theme.js?v=%s" % ver, html)
    else:
        m = re.search(r"<link[^>]*archive\.css[^>]*>", html)
        if not m:
            salir("ERROR: no encontre el <link> de archive.css en archive-template.html. No se modifico nada.")
        nuevo = (
            '\n  <link rel="stylesheet" href="/assets/css/themes.css?v=%s">'
            '\n  <script src="/assets/js/theme.js?v=%s"></script>' % (ver, ver)
        )
        html = html[: m.end()] + nuevo + html[m.end():]
    # 2) selector en la barra superior
    if "data-theme-set" not in html:
        ancla = '<div id="ld-header-auth"></div>'
        if ancla not in html:
            salir("ERROR: no encontre #ld-header-auth en la barra superior. No se modifico nada.")
        html = html.replace(ancla, SELECTOR + "\n      " + ancla, 1)
    return html


def deshacer():
    if not BK_ROOT.exists() or not any(BK_ROOT.iterdir()):
        salir("No hay respaldo en .backup_temas/. Nada que deshacer.")
    ultimo = sorted(p for p in BK_ROOT.iterdir() if p.is_dir())[-1]
    orig = ultimo / "pages" / "archive-template.html"
    if not orig.exists():
        salir("El respaldo %s no contiene archive-template.html." % ultimo.name)
    shutil.copy2(orig, HTML)
    for f in (CSS, JS):
        if f.exists():
            f.unlink()
    print("Deshecho. Se restauro archive-template.html desde %s y se quitaron themes.css y theme.js." % ultimo.name)


def instalar():
    if not HTML.exists() or not (ROOT / "assets" / "css").is_dir() or not (ROOT / "assets" / "js").is_dir():
        salir("ERROR: ejecuta este instalador dentro de ~/logodemocracy_tech (no encuentro pages/archive-template.html).")

    original = HTML.read_text(encoding="utf-8")
    ver = time.strftime("%Y%m%d%H%M%S")
    nuevo = parchar(original, ver)  # si falla, sale antes de escribir nada

    # Respaldo (solo si el HTML aun no estaba instalado, para no pisar el original limpio)
    ya_instalado = "themes.css" in original
    if not ya_instalado:
        carpeta = BK_ROOT / time.strftime("%Y%m%d_%H%M%S") / "pages"
        carpeta.mkdir(parents=True, exist_ok=True)
        shutil.copy2(HTML, carpeta / "archive-template.html")
        print("Respaldo creado en %s" % carpeta.parent)

    CSS.write_text(THEMES_CSS, encoding="utf-8")
    JS.write_text(THEME_JS, encoding="utf-8")
    HTML.write_text(nuevo, encoding="utf-8")

    # Verificaciones
    ok = True
    html_final = HTML.read_text(encoding="utf-8")
    for marca in ("themes.css", "theme.js", 'data-theme-set="papel"', 'data-theme-set="oscuro"', 'data-theme-set="verde"'):
        if marca not in html_final:
            print("FALLA: falta '%s' en el HTML." % marca)
            ok = False
    if shutil.which("node"):
        r = subprocess.run(["node", "--check", str(JS)], capture_output=True, text=True)
        if r.returncode != 0:
            print("FALLA: theme.js no pasa node --check:\n%s" % r.stderr)
            ok = False
        else:
            print("node --check theme.js: OK")
    else:
        print("(node no esta disponible; se omitio node --check)")
    if THEMES_CSS.count("{") != THEMES_CSS.count("}"):
        print("FALLA: llaves desbalanceadas en themes.css")
        ok = False

    if not ok:
        print("\nLa instalacion tuvo problemas. Ejecuta: python3 instalar_temas.py --undo")
        sys.exit(2)

    print("\nListo. Se crearon assets/css/themes.css y assets/js/theme.js, y se actualizo pages/archive-template.html.")
    print("Para ver el resultado: abre la Academia (pages/archive-template.html) y usa Papel / Oscuro / Verde en la barra superior.")
    print("Para deshacer: python3 instalar_temas.py --undo")
    print("No se hizo commit, push ni deploy.")


if __name__ == "__main__":
    if "--undo" in sys.argv:
        deshacer()
    else:
        instalar()

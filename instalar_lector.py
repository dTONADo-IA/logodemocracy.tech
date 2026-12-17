#!/usr/bin/env python3
"""
instalar_lector.py - Capa de LECTURA para la Academia de LogoDemocracia.

Agrega (sin tocar la logica existente):
  - Tipografia de lectura (serif, interlineado amplio, ancho de linea comodo)
  - Barra de lectura: tiempo estimado, A- / A+, ancho (estrecho / normal / ancho)
  - Barra de progreso de lectura
  - Biblioteca (sidebar): recuerda si la dejaste plegada y se pliega con la tecla [
  - Citas estilo callout, titulos mas claros

Uso (desde la carpeta del proyecto, ej. ~/logodemocracy_tech):
  python3 instalar_lector.py          instala
  python3 instalar_lector.py --undo   deshace (restaura desde el respaldo)

Requisito: los temas ya instalados (instalar_temas.py). Funciona en la carpeta
principal y tambien en public/ (que es la que publica Vercel), si existen.
No hace commit, push ni deploy.
"""
import datetime, json, os, re, shutil, sys

CSS = r'''/* LogoDemocracia - lector Academia. Se carga DESPUES de themes.css. */
:root {
  --lector-size: 19px; --lector-width: 720px;
  /* El arbol de la biblioteca usa estas variables: se conectan a los temas */
  --c-bg: var(--ld-bg); --c-text: var(--ld-text); --c-muted: var(--ld-muted); --c-border: var(--ld-border);
  --accent: var(--ld-accent);
}

.document { position: relative; }
.document-content { padding: 28px 24px 96px !important; scroll-behavior: smooth; }

/* ---- Texto de lectura ---- */
.content {
  max-width: var(--lector-width) !important;
  font-family: "Fraunces", Georgia, "Times New Roman", serif !important;
  font-size: var(--lector-size) !important;
  line-height: 1.75 !important;
  letter-spacing: .005em;
  hyphens: auto;
}
.content p { margin: 0 0 1.15em !important; }
.content h1 {
  font-family: "Fraunces", Georgia, serif !important;
  font-size: clamp(1.8rem, 4.2vw, 2.5rem) !important; line-height: 1.2 !important;
  margin: 0 0 1.4rem !important; padding-bottom: .8rem !important;
  border-bottom: 1px solid var(--ld-border, #ccc) !important;
}
.content h2 { font-size: 1.45em !important; margin: 2.2em 0 .6em !important; line-height: 1.3 !important; }
.content h3 { font-size: 1.2em !important; margin: 1.8em 0 .5em !important; }
.content ul, .content ol { padding-left: 1.4em !important; margin: 0 0 1.15em !important; }
.content li { margin: .35em 0 !important; }
.content blockquote {
  border-left: 4px solid var(--ld-accent, #1a7f37) !important;
  border-radius: 0 8px 8px 0; padding: .6em 1.1em !important; margin: 1.4em 0 !important;
}
.content img { max-width: 100%; height: auto; border-radius: 8px; }
.content ::selection { background: var(--ld-accent-soft, #cfe8d4); }

/* ---- Barra de lectura ---- */
.lector-bar {
  position: sticky; top: 64px; z-index: 5;
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
  max-width: var(--lector-width); margin: 0 auto 20px; padding: 8px 10px; box-sizing: border-box;
  background: var(--ld-surface, #eee); border: 1px solid var(--ld-border, #ccc); border-radius: 10px;
  font: 13px/1.2 "IBM Plex Sans", system-ui, sans-serif; color: var(--ld-muted, #555);
}
.lector-time { margin-right: auto; }
.lector-bar button {
  min-height: 40px; min-width: 40px; padding: 0 12px; cursor: pointer;
  font: inherit; font-size: 14px; color: var(--ld-text, #111);
  background: var(--ld-card, #fff); border: 1px solid var(--ld-border, #ccc); border-radius: 6px;
}
.lector-bar button:hover { border-color: var(--ld-accent, #1a7f37); }
.lector-bar button:focus-visible, .sidebar-toggle:focus-visible { outline: 2px solid var(--ld-accent, #1a7f37); outline-offset: 2px; }

/* ---- Progreso ---- */
.lector-progress {
  position: fixed; top: 0; left: 0; height: 3px; width: 0; z-index: 1000;
  background: var(--ld-accent, #1a7f37); transition: width .08s linear; pointer-events: none;
}

/* ---- Biblioteca (sidebar) ---- */
.sidebar-toggle { cursor: pointer; min-width: 32px; min-height: 32px; display: flex; align-items: center; justify-content: center; border-radius: 6px; }
.sidebar-toggle { background: var(--ld-accent-soft, #e3efe6) !important; color: var(--ld-accent-soft-text, #14532d) !important; border: 1px solid var(--ld-border, #ccc) !important; }
.sidebar-toggle:hover { border-color: var(--ld-accent, #1a7f37) !important; }
.sidebar { border-right: 1px solid var(--ld-border, #ccc) !important; }
.sidebar-rail { border-left: 0 !important; }
.philosopher, .sophia-score-card { border-radius: 10px !important; }
.tree { background: var(--ld-card) !important; border: 1px solid var(--ld-border) !important; border-radius: 10px; }
.tree input { box-sizing: border-box; width: 100%; background: var(--ld-bg) !important; color: var(--ld-text) !important; border: 1px solid var(--ld-border) !important; min-height: 36px; }
.tree summary { color: var(--ld-accent) !important; }
.tree .file { color: var(--ld-text) !important; }
.tree .file:hover { color: var(--ld-accent) !important; }

@media (max-width: 720px) {
  .document-content { padding: 20px 16px 80px !important; }
  .content { font-size: max(17px, calc(var(--lector-size) - 1px)) !important; }
  .lector-bar [data-a="ancho"] { display: none; }
}
@media print { .lector-bar, .lector-progress { display: none !important; } }
'''

JS = r'''/* LogoDemocracia - lector Academia */
(function () {
  "use strict";
  var KEY = "ld-lector", WIDTHS = [600, 720, 920], NAMES = {600: "Estrecho", 720: "Normal", 920: "Ancho"};
  var S = { size: 19, width: 720 };
  function load() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || "{}");
      if (v.size >= 15 && v.size <= 26) S.size = v.size;
      if (WIDTHS.indexOf(v.width) > -1) S.width = v.width;
    } catch (e) {}
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function apply(label) {
    var r = document.documentElement.style;
    r.setProperty("--lector-size", S.size + "px");
    r.setProperty("--lector-width", S.width + "px");
    if (label) label.textContent = NAMES[S.width];
  }

  function init() {
    var scroller = document.querySelector(".document-content");
    var content = document.getElementById("content");
    var doc = document.querySelector(".document");
    if (!scroller || !content || !doc || document.querySelector(".lector-bar")) return;
    load();

    var bar = document.createElement("div");
    bar.className = "lector-bar";
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", "Controles de lectura");
    bar.innerHTML =
      '<span class="lector-time" aria-live="polite"></span>' +
      '<button type="button" data-a="menos" aria-label="Texto más pequeño">A−</button>' +
      '<button type="button" data-a="mas" aria-label="Texto más grande">A+</button>' +
      '<button type="button" data-a="ancho" aria-label="Cambiar ancho de lectura">↔ <span class="lector-ancho"></span></button>';
    scroller.insertBefore(bar, content);
    var timeEl = bar.querySelector(".lector-time");
    var anchoEl = bar.querySelector(".lector-ancho");
    apply(anchoEl);

    bar.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-a]");
      if (!b) return;
      var a = b.getAttribute("data-a");
      if (a === "menos") S.size = Math.max(15, S.size - 1);
      if (a === "mas") S.size = Math.min(26, S.size + 1);
      if (a === "ancho") S.width = WIDTHS[(WIDTHS.indexOf(S.width) + 1) % WIDTHS.length];
      apply(anchoEl); save(); progreso();
    });

    var prog = document.createElement("div");
    prog.className = "lector-progress";
    prog.setAttribute("aria-hidden", "true");
    doc.insertBefore(prog, doc.firstChild);

    // Avance sobre el TEXTO (sirve si scrollea la ventana o un contenedor interno)
    function progreso() {
      var r = content.getBoundingClientRect(), vh = window.innerHeight || 800;
      var total = r.height - vh * 0.5;
      var p = total > 0 ? (-r.top + vh * 0.2) / total : 0;
      prog.style.width = Math.max(0, Math.min(1, p)) * 100 + "%";
    }
    function tiempo() {
      var txt = (content.innerText || "").trim();
      var palabras = txt ? txt.split(/\s+/).length : 0;
      timeEl.textContent = palabras < 40 ? "Elige un documento de la biblioteca"
        : "≈ " + Math.max(1, Math.round(palabras / 200)) + " min de lectura";
      progreso();
    }
    window.addEventListener("scroll", progreso, { passive: true, capture: true });
    window.addEventListener("resize", progreso);
    if (window.MutationObserver) new MutationObserver(tiempo).observe(content, { childList: true, subtree: true });
    tiempo();

    // Biblioteca: recordar plegado + teclado
    var sb = document.querySelector(".sidebar"), tg = document.querySelector(".sidebar-toggle");
    if (sb && tg) {
      tg.setAttribute("role", "button"); tg.setAttribute("tabindex", "0");
      tg.setAttribute("aria-label", "Mostrar u ocultar la biblioteca");
      var estado = function () {
        tg.setAttribute("aria-expanded", sb.classList.contains("collapsed") ? "false" : "true");
      };
      try {
        var st = localStorage.getItem("ld-sidebar");
        if (st === "1" && !sb.classList.contains("collapsed")) { sb.classList.add("collapsed"); tg.textContent = "▸"; }
        if (st === "0" && sb.classList.contains("collapsed") && window.innerWidth > 1024) { sb.classList.remove("collapsed"); tg.textContent = "◂"; }
      } catch (e) {}
      estado();
      tg.addEventListener("click", function () {
        setTimeout(function () {
          estado();
          try { localStorage.setItem("ld-sidebar", sb.classList.contains("collapsed") ? "1" : "0"); } catch (e) {}
        }, 0);
      });
      tg.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tg.click(); }
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "[" && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) tg.click();
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
'''

PAGE = os.path.join("pages", "archive-template.html")
BK = ".backup_lector"


def objetivos():
    out = []
    for base in (".", "public"):
        p = os.path.join(base, PAGE)
        if os.path.isfile(p):
            out.append(base)
    return out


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
    man = manifiesto()
    hecho = []
    for base in bases:
        page = os.path.join(base, PAGE)
        html = open(page, encoding="utf-8").read()
        if "themes.css" not in html:
            print(f"- {base}/: SALTADO (primero instala los temas: python3 instalar_temas.py dentro de {base}/)")
            continue
        etiqueta = "principal" if base == "." else base
        # Respaldo SOLO del original: si ya estaba instalado, se conserva el respaldo anterior.
        if "lector.css" not in html or etiqueta not in man:
            bk = os.path.join(BK, stamp, etiqueta)
            os.makedirs(bk, exist_ok=True)
            destino = os.path.join(bk, "archive-template.html")
            if "lector.css" in html:
                print(f"- {etiqueta}: ya tenia el lector sin respaldo; el 'deshacer' solo quitara sus lineas.")
            else:
                shutil.copy2(page, destino)
                man[etiqueta] = destino
        cssp, jsp = os.path.join(base, "assets/css/lector.css"), os.path.join(base, "assets/js/lector.js")
        os.makedirs(os.path.dirname(cssp), exist_ok=True)
        os.makedirs(os.path.dirname(jsp), exist_ok=True)
        open(cssp, "w", encoding="utf-8").write(CSS)
        open(jsp, "w", encoding="utf-8").write(JS)
        html = re.sub(r'\s*<link[^>]*lector\.css[^>]*>', "", html)
        html = re.sub(r'\s*<script[^>]*lector\.js[^>]*></script>', "", html)
        link = f'\n  <link rel="stylesheet" href="/assets/css/lector.css?v={stamp}">'
        html, n = re.subn(r'(<link[^>]*themes\.css[^>]*>)', lambda m: m.group(1) + link, html, count=1)
        script = f'  <script src="/assets/js/lector.js?v={stamp}"></script>\n'
        if "</body>" not in html or n != 1:
            sys.exit(f"No pude parchar {page} (estructura inesperada). No se cambio nada mas.")
        html = html.replace("</body>", script + "</body>", 1)
        open(page, "w", encoding="utf-8").write(html)
        hecho.append(etiqueta)
    if not hecho:
        sys.exit("No se instalo nada.")
    os.makedirs(BK, exist_ok=True)
    json.dump(man, open(os.path.join(BK, "ultimo.json"), "w"))
    print("Listo. Lector instalado en:", ", ".join(hecho))
    print(f"Para deshacer: python3 instalar_lector.py --undo   (respaldo en {BK}/)")
    print("No se hizo commit, push ni deploy.")


def deshacer():
    man = manifiesto()
    if not man:
        sys.exit("No hay instalacion previa que deshacer.")
    for etiqueta, orig in man.items():
        base = "." if etiqueta == "principal" else etiqueta
        if os.path.isfile(orig):
            shutil.copy2(orig, os.path.join(base, PAGE))
        for f in ("assets/css/lector.css", "assets/js/lector.js"):
            try:
                os.remove(os.path.join(base, f))
            except OSError:
                pass
    os.remove(os.path.join(BK, "ultimo.json"))
    print("Deshecho: pagina restaurada y archivos del lector eliminados.")


if __name__ == "__main__":
    deshacer() if "--undo" in sys.argv else instalar()

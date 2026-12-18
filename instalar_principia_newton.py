#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Principia Matematica: homenaje a Isaac Newton en la barra lateral.
Agrega un bloque fijo bajo el panel de avance (pages/ y public/pages/)
y sus estilos en principia.css. Se puede ejecutar varias veces.
No hace commit, push ni deploy.   Deshacer: --undo
"""
import os, re, shutil, sys

MARCA = "<!--PM-NEWTON-->"
BLOQUE = MARCA + """
        <section class="pm-side-block pm-newton" aria-labelledby="pmNewtonT">
          <h2 class="pm-side-title" id="pmNewtonT">Homenaje</h2>
          <p class="pm-newton-titulo"><i>Philosophi&aelig; Naturalis Principia Mathematica</i></p>
          <p class="pm-newton-meta">Isaac Newton &middot; Londres, 1687</p>
          <p>Este m&oacute;dulo lleva el nombre de la obra en que Newton escribi&oacute; las leyes del movimiento y la gravitaci&oacute;n universal: por primera vez, la misma matem&aacute;tica explicaba la ca&iacute;da de una manzana y la &oacute;rbita de la Luna.</p>
          <p>Newton invent&oacute; el c&aacute;lculo &mdash;su &laquo;m&eacute;todo de fluxiones&raquo;&mdash; para entender ese movimiento; Leibniz lleg&oacute; a lo mismo por su cuenta. Cada derivada que resuelves aqu&iacute; es parte de esa herencia.</p>
          <p class="pm-newton-cita">&laquo;Si he visto m&aacute;s lejos, es porque estoy sentado sobre los hombros de gigantes.&raquo; <span>&mdash; Newton, carta a Robert Hooke, 1675</span></p>
        </section>
        """ + "<!--/PM-NEWTON-->"
CSS = """
/* ---------- Homenaje a Newton (barra lateral) ---------- */
.pm-newton { border-top: 1px solid var(--ld-border); padding-top: 12px; font-size: 13px; line-height: 1.5; color: var(--ld-muted); }
.pm-newton p { margin: 0 0 8px; }
.pm-newton-titulo { font-family: "Fraunces", serif; font-size: 15px; color: var(--ld-text); line-height: 1.3; }
.pm-newton-meta { font: 500 11px "IBM Plex Mono", monospace; color: var(--pm-gold); letter-spacing: .04em; }
.pm-newton-cita { font-family: "Fraunces", serif; font-style: italic; color: var(--ld-text); border-left: 3px solid var(--pm-gold); padding-left: 10px; }
.pm-newton-cita span { display: block; font: normal 11px "IBM Plex Sans", sans-serif; color: var(--ld-muted); margin-top: 4px; }
"""
CSS_MARCA = "/* ---------- Homenaje a Newton"
BK = ".backup_principia_newton"


def rutas():
    for base in (".", "public"):
        yield os.path.join(base, "pages", "principia.html"), os.path.join(base, "assets", "css", "principia.css")


def instalar():
    hechos = 0
    for html, css in rutas():
        if not (os.path.isfile(html) and os.path.isfile(css)):
            continue
        for p in (html, css):
            dst = os.path.join(BK, p)
            if not os.path.isfile(dst):
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                shutil.copy2(p, dst)
        t = open(html, encoding="utf-8").read()
        t = re.sub(re.escape(MARCA) + r".*?<!--/PM-NEWTON-->\s*", "", t, flags=re.S)
        ancla = '<div id="pmSide" data-no-i18n></div>'
        if ancla not in t:
            print("- Saltado", html, "(no encuentro el panel lateral)")
            continue
        t = t.replace(ancla, ancla + "\n        " + BLOQUE, 1)
        t = re.sub(r'(principia\.css\?v=)[^"]*', r'\g<1>newton1', t)
        open(html, "w", encoding="utf-8").write(t)
        c = open(css, encoding="utf-8").read()
        if CSS_MARCA in c:
            c = c[:c.index(CSS_MARCA)].rstrip() + "\n"
        open(css, "w", encoding="utf-8").write(c + CSS)
        hechos += 1
    if not hechos:
        sys.exit("No encontre Principia: ejecuta dentro de ~/logodemocracy_tech.")
    print("Listo: homenaje a Newton agregado en", hechos, "copias de Principia.")
    print("Deshacer: python3 instalar_principia_newton.py --undo  ·  No se hizo commit, push ni deploy.")


def deshacer():
    n = 0
    for html, css in rutas():
        for p in (html, css):
            src = os.path.join(BK, p)
            if os.path.isfile(src):
                shutil.copy2(src, p); n += 1
    shutil.rmtree(BK, ignore_errors=True)
    print("Deshecho:", n, "archivos restaurados.")


if __name__ == "__main__":
    deshacer() if "--undo" in sys.argv else instalar()

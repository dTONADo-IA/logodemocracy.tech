#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Menú «Prótesis cognitiva»: UNA sola lista oficial para todo el sitio.

Antes cada página tenía su propia copia escrita a mano y, al sumar un
módulo, era fácil olvidar alguna (faltaban Clío en Academia, Principia en
Ágora, etc.). Este script copia la lista de abajo a todas las páginas que
tienen el menú y marca en cada una su propio módulo como página actual.

Al crear un módulo nuevo: agrégalo a MODULOS y ejecuta
    python scripts/sincronizar_menu_pc.py

Para solo revisar (sin cambiar nada; termina con error si hay diferencias):
    python scripts/sincronizar_menu_pc.py --revisar
"""
import glob
import os
import re
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# (ruta, nombre, descripción). None = separador.
MODULOS = [
    ("/", "Inicio", None),
    None,
    ("/pages/archive-template.html", "Academia", "Biblioteca para leer y comprender"),
    ("/pages/logos.html", "Logos", "Entender un desacuerdo"),
    ("/pages/sophia.html", "Sophia", "Examinar tu razonamiento"),
    ("/pages/rey-filosofo.html", "Rey Fil&oacute;sofo", "Tu perfil y tu progreso"),
    ("/pages/clio.html", "Cl&iacute;o", "&iquest;Qu&eacute; hay detr&aacute;s de lo que te inquieta?"),
    ("/pages/cefiro.html", "C&eacute;firo", "&iquest;Qu&eacute; hay detr&aacute;s de la guerra?"),
    ("/pages/principia.html", "Principia Matem&aacute;tica", "La matem&aacute;tica como lenguaje"),
    ("/pages/en-que-se-parece.html", "&iquest;En qu&eacute; se parece?", "Comparar con la mirada de Bateson"),
    None,
    ("/pages/agora.html", "&Aacute;gora", "Conversar con quien piensa distinto"),
]

# Páginas que pertenecen a un módulo aunque su ruta sea otra.
EQUIVALENCIAS = {
    "/pages/clio-caso.html": "/pages/clio.html",
}


def lista_html(ruta_actual):
    actual = EQUIVALENCIAS.get(ruta_actual, ruta_actual)
    partes = []
    for m in MODULOS:
        if m is None:
            partes.append('<div class="pc-sep" aria-hidden="true"></div>')
            continue
        href, nombre, desc = m
        cur = ' aria-current="page"' if href == actual else ""
        small = f"<small>{desc}</small>" if desc else ""
        partes.append(f'<a role="menuitem" href="{href}"{cur}>{nombre}{small}</a>')
    return "".join(partes)


APERTURA = re.compile(r'<div class="pc-list"[^>]*>')
DIV = re.compile(r"<div\b|</div>")


def reemplazar_lista(html, nueva):
    """Reemplaza el contenido del <div class="pc-list"> (respetando divs internos)."""
    m = APERTURA.search(html)
    if not m:
        return None
    inicio = m.end()
    nivel = 1
    for t in DIV.finditer(html, inicio):
        nivel += 1 if t.group() == "<div" else -1
        if nivel == 0:
            return html[:inicio] + nueva + html[t.start():]
    return None


def ruta_web(archivo):
    rel = os.path.relpath(archivo, RAIZ).replace(os.sep, "/")
    if rel.startswith("public/"):
        rel = rel[len("public/"):]
    return "/" if rel == "index.html" else "/" + rel


def archivos():
    pats = ["index.html", "pages/*.html", "public/index.html", "public/pages/*.html"]
    for p in pats:
        for f in sorted(glob.glob(os.path.join(RAIZ, p))):
            yield f


def main():
    revisar = "--revisar" in sys.argv
    cambiados, distintos = [], []
    for f in archivos():
        with open(f, encoding="utf-8") as fh:
            html = fh.read()
        if 'class="pc-list"' not in html:
            continue
        nuevo = reemplazar_lista(html, lista_html(ruta_web(f)))
        if nuevo is None:
            print(f"  ⚠️  No pude leer el menú de {f}")
            distintos.append(f)
            continue
        if nuevo != html:
            distintos.append(f)
            if not revisar:
                with open(f, "w", encoding="utf-8") as fh:
                    fh.write(nuevo)
                cambiados.append(f)
    rel = lambda x: os.path.relpath(x, RAIZ)
    if revisar:
        if distintos:
            print("Menús desincronizados:\n  " + "\n  ".join(map(rel, distintos)))
            sys.exit(1)
        print("Menú «Prótesis cognitiva» igual en todas las páginas.")
    else:
        for c in cambiados:
            print("  actualizado:", rel(c))
        print(f"Menú sincronizado ({len(cambiados)} páginas actualizadas).")


if __name__ == "__main__":
    main()

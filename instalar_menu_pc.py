#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Instalador v2 · Menú «Prótesis cognitiva» completo en todas las páginas

Respeta tu trabajo en curso: solo reemplaza el bloque del menú dentro de
cada página; el resto de cada archivo (traducciones, etc.) queda igual.
Si en alguna página el menú tiene algo propio tuyo (por ejemplo
atributos de traducción), esa página NO se toca y se avisa.

Uso:
  python instalar_menu_pc.py              # aplica el menú, sin commit
  python instalar_menu_pc.py --publicar   # además hace commit de TODOS los
                                          # cambios pendientes y publica
"""
import os, re, subprocess, sys

REPO = os.path.expanduser(os.environ.get("LOGO_REPO", "~/logodemocracy_tech"))
PUBLICAR = "--publicar" in sys.argv

SINCRONIZADOR = '#!/usr/bin/env python3\n# -*- coding: utf-8 -*-\n"""\nMenú «Prótesis cognitiva»: UNA sola lista oficial para todo el sitio.\n\nAntes cada página tenía su propia copia escrita a mano y, al sumar un\nmódulo, era fácil olvidar alguna (faltaban Clío en Academia, Principia en\nÁgora, etc.). Este script copia la lista de abajo a todas las páginas que\ntienen el menú y marca en cada una su propio módulo como página actual.\n\nAl crear un módulo nuevo: agrégalo a MODULOS y ejecuta\n    python scripts/sincronizar_menu_pc.py\n\nPara solo revisar (sin cambiar nada; termina con error si hay diferencias):\n    python scripts/sincronizar_menu_pc.py --revisar\n"""\nimport glob\nimport os\nimport re\nimport sys\n\nRAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))\n\n# (ruta, nombre, descripción). None = separador.\nMODULOS = [\n    ("/", "Inicio", None),\n    None,\n    ("/pages/archive-template.html", "Academia", "Biblioteca para leer y comprender"),\n    ("/pages/logos.html", "Logos", "Entender un desacuerdo"),\n    ("/pages/sophia.html", "Sophia", "Examinar tu razonamiento"),\n    ("/pages/rey-filosofo.html", "Rey Fil&oacute;sofo", "Tutor personal y tu biblioteca"),\n    ("/pages/clio.html", "Cl&iacute;o", "Investigar el origen de una ley"),\n    ("/pages/principia.html", "Principia Matem&aacute;tica", "La matem&aacute;tica como lenguaje"),\n    ("/pages/en-que-se-parece.html", "&iquest;En qu&eacute; se parece?", "Comparar con la mirada de Bateson"),\n    None,\n    ("/pages/agora.html", "&Aacute;gora", "Debatir y decidir en comunidad"),\n]\n\n# Páginas que pertenecen a un módulo aunque su ruta sea otra.\nEQUIVALENCIAS = {\n    "/pages/clio-caso.html": "/pages/clio.html",\n}\n\n\ndef lista_html(ruta_actual):\n    actual = EQUIVALENCIAS.get(ruta_actual, ruta_actual)\n    partes = []\n    for m in MODULOS:\n        if m is None:\n            partes.append(\'<div class="pc-sep" aria-hidden="true"></div>\')\n            continue\n        href, nombre, desc = m\n        cur = \' aria-current="page"\' if href == actual else ""\n        small = f"<small>{desc}</small>" if desc else ""\n        partes.append(f\'<a role="menuitem" href="{href}"{cur}>{nombre}{small}</a>\')\n    return "".join(partes)\n\n\nAPERTURA = re.compile(r\'<div class="pc-list"[^>]*>\')\nDIV = re.compile(r"<div\\b|</div>")\n\n\ndef reemplazar_lista(html, nueva):\n    """Reemplaza el contenido del <div class="pc-list"> (respetando divs internos)."""\n    m = APERTURA.search(html)\n    if not m:\n        return None\n    inicio = m.end()\n    nivel = 1\n    for t in DIV.finditer(html, inicio):\n        nivel += 1 if t.group() == "<div" else -1\n        if nivel == 0:\n            return html[:inicio] + nueva + html[t.start():]\n    return None\n\n\ndef ruta_web(archivo):\n    rel = os.path.relpath(archivo, RAIZ).replace(os.sep, "/")\n    if rel.startswith("public/"):\n        rel = rel[len("public/"):]\n    return "/" if rel == "index.html" else "/" + rel\n\n\ndef archivos():\n    pats = ["index.html", "pages/*.html", "public/index.html", "public/pages/*.html"]\n    for p in pats:\n        for f in sorted(glob.glob(os.path.join(RAIZ, p))):\n            yield f\n\n\ndef main():\n    revisar = "--revisar" in sys.argv\n    cambiados, distintos = [], []\n    for f in archivos():\n        with open(f, encoding="utf-8") as fh:\n            html = fh.read()\n        if \'class="pc-list"\' not in html:\n            continue\n        nuevo = reemplazar_lista(html, lista_html(ruta_web(f)))\n        if nuevo is None:\n            print(f"  ⚠️  No pude leer el menú de {f}")\n            distintos.append(f)\n            continue\n        if nuevo != html:\n            distintos.append(f)\n            if not revisar:\n                with open(f, "w", encoding="utf-8") as fh:\n                    fh.write(nuevo)\n                cambiados.append(f)\n    rel = lambda x: os.path.relpath(x, RAIZ)\n    if revisar:\n        if distintos:\n            print("Menús desincronizados:\\n  " + "\\n  ".join(map(rel, distintos)))\n            sys.exit(1)\n        print("Menú «Prótesis cognitiva» igual en todas las páginas.")\n    else:\n        for c in cambiados:\n            print("  actualizado:", rel(c))\n        print(f"Menú sincronizado ({len(cambiados)} páginas actualizadas).")\n\n\nif __name__ == "__main__":\n    main()\n'

PRUEBA = "// El menú «Prótesis cognitiva» debe ser idéntico en todas las páginas.\n// Si falla: python scripts/sincronizar_menu_pc.py\n'use strict';\nconst test = require('node:test');\nconst assert = require('node:assert');\nconst { spawnSync } = require('child_process');\nconst path = require('path');\n\ntest('menú «Prótesis cognitiva» sincronizado en todas las páginas', () => {\n  const script = path.join(__dirname, '..', '..', 'scripts', 'sincronizar_menu_pc.py');\n  let r = spawnSync('python3', [script, '--revisar'], { encoding: 'utf8' });\n  if (r.error) r = spawnSync('python', [script, '--revisar'], { encoding: 'utf8' });\n  assert.strictEqual(r.status, 0, (r.stdout || '') + (r.stderr || '') +\n    '\\nArregla con: python scripts/sincronizar_menu_pc.py');\n});\n"

def ok(m):   print("  \u2705 " + m)
def info(m): print("  \u2022 " + m)
def aviso(m): print("  \u26a0\ufe0f  " + m)
def fallo(m):
    print("\n  \u274c " + m); sys.exit(1)

def git(*a, check=True):
    r = subprocess.run(["git", "-C", REPO] + list(a), capture_output=True, text=True)
    if check and r.returncode != 0:
        fallo("git " + " ".join(a) + "\n" + (r.stderr or r.stdout))
    return r

def escribir(rel, texto):
    p = os.path.join(REPO, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        f.write(texto)

print("\n\U0001F9ED  Menú «Prótesis cognitiva» · LogoDemocracia (v2)\n")

if not os.path.isdir(os.path.join(REPO, ".git")):
    fallo(f"No encuentro el repositorio en {REPO}.")
ok(f"Repositorio: {REPO}")

# 1. Instalar sincronizador y prueba
escribir("scripts/sincronizar_menu_pc.py", SINCRONIZADOR)
escribir("tests/sitio/menu-pc.test.js", PRUEBA)
pj = os.path.join(REPO, "package.json")
t = open(pj, encoding="utf-8").read()
if "tests/sitio" not in t:
    t2 = t.replace('"node --test tests/auditoria/*.test.js"',
                   '"node --test tests/auditoria/*.test.js tests/sitio/*.test.js"')
    if t2 != t:
        open(pj, "w", encoding="utf-8").write(t2)
ok("Sincronizador y prueba instalados")

# 2. Proteger lo tuyo: no tocar menús con contenido propio
sys.path.insert(0, os.path.join(REPO, "scripts"))
import importlib
sinc = importlib.import_module("sincronizar_menu_pc")
PERMITIDOS = {"role", "href", "aria-current"}
protegidas = []
for f in sinc.archivos():
    html = open(f, encoding="utf-8").read()
    m = sinc.APERTURA.search(html)
    if not m:
        continue
    # Contenido exacto del <div class="pc-list"> (respetando divs internos).
    nivel, fin = 1, None
    for tk in sinc.DIV.finditer(html, m.end()):
        nivel += 1 if tk.group() == "<div" else -1
        if nivel == 0:
            fin = tk.start(); break
    if fin is None:
        protegidas.append(os.path.relpath(f, REPO)); continue
    bloque = html[m.end():fin]
    for a in re.findall(r"<a\s([^>]*)>", bloque):
        attrs = set(re.findall(r"([\w-]+)=", a))
        if attrs - PERMITIDOS:
            protegidas.append(os.path.relpath(f, REPO))
            break

# 3. Sincronizar (menos las protegidas)
actualizadas = []
for f in sinc.archivos():
    rel = os.path.relpath(f, REPO)
    if rel in protegidas:
        continue
    html = open(f, encoding="utf-8").read()
    if 'class="pc-list"' not in html:
        continue
    nuevo = sinc.reemplazar_lista(html, sinc.lista_html(sinc.ruta_web(f)))
    if nuevo and nuevo != html:
        open(f, "w", encoding="utf-8").write(nuevo)
        actualizadas.append(rel)
for r in actualizadas:
    info("menú actualizado: " + r)
ok(f"Menú completo en {len(actualizadas)} páginas (el resto de cada archivo, intacto)")
for p in protegidas:
    aviso(f"No toqué {p}: su menú tiene cambios tuyos (p. ej. traducción). Revísalo a mano.")

# 4. Prueba
r = subprocess.run("node --test tests/sitio/*.test.js", shell=True, cwd=REPO, capture_output=True, text=True)
if r.returncode != 0 and not protegidas:
    print(r.stdout[-2000:])
    fallo("La prueba del menú falló.")
if r.returncode == 0:
    ok("Prueba del menú: todas las páginas iguales")

# 5. Commit + publicar (solo con --publicar)
pend = git("status", "--porcelain").stdout.strip()
if not PUBLICAR:
    print("\n  \U0001F4E6 Listo en tu copia, SIN commit ni publicación.")
    print("     Cambios pendientes ahora (tuyos + menú):")
    for l in pend.splitlines(): print("       " + l)
    print("\n     Para guardar TODO esto y publicarlo:  python instalar_menu_pc.py --publicar\n")
    sys.exit(0)

if pend:
    git("add", "-A")
    git("commit", "-m", "Menú «Prótesis cognitiva» con los 8 módulos en todas las páginas + traducciones en curso")
    ok("Commit creado (menú + tus cambios pendientes)")
print("\n  \U0001F680 Publicando en GitHub (Vercel desplegará a producción)…")
r = git("push", "origin", "main", check=False)
if r.returncode != 0:
    fallo("El push falló:\n" + r.stderr)
ok("Publicado. Vercel desplegará en uno o dos minutos.")

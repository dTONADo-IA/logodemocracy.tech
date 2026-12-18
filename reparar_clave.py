#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Repara una clave de IA (Groq o Gemini/Google AI Studio) en el proyecto de Vercel «detonado».

  python3 reparar_clave.py groq
  python3 reparar_clave.py gemini

1. Busca claves en tu Termux (la variable de entorno y los archivos .env de tus proyectos).
2. Prueba cada una contra Groq y se queda con la primera que funciona.
3. La guarda en Vercel (producción, preview y desarrollo) usando tu VERCEL_TOKEN.
4. Fuerza un redespliegue (commit vacío + push con la cuenta dTONADo-IA).
Nunca imprime las claves.
"""
import json, os, re, subprocess, sys, urllib.request, urllib.error

RAIZ = os.getcwd()
H = os.path.expanduser("~")

def ok(m): print("  \u2713 " + m)
def paso(m): print("\n\u25b8 " + m)
def fallo(m): print("\n\u2717 " + m); sys.exit(1)

def http(metodo, url, token, cuerpo=None):
    datos = json.dumps(cuerpo).encode() if cuerpo is not None else None
    req = urllib.request.Request(url, data=datos, method=metodo, headers={"Authorization": "Bearer " + token, "Content-Type": "application/json", "User-Agent": "Mozilla/5.0 (Linux; Android) logodemocracy-reparador/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        try: return e.code, json.loads(e.read() or b"{}")
        except Exception: return e.code, {}
    except Exception as e:
        return 0, {"error": str(e)}

PROV = {
    "groq": {"var": "GROQ_API_KEY", "pref": "gsk_", "rx": "GROQ", "nombre": "Groq",
             "probar": lambda k: http("GET", "https://api.groq.com/openai/v1/models", k)[0]},
    "gemini": {"var": "GEMINI_API_KEY", "pref": "AIza", "rx": "GEMINI|GOOGLE_AI|GOOGLE_API", "nombre": "Gemini (Google AI Studio)",
               "probar": lambda k: http("GET", "https://generativelanguage.googleapis.com/v1beta/openai/models", k)[0]},
}
P = PROV.get((sys.argv[1] if len(sys.argv) > 1 else "groq").lower()) or PROV["groq"]

def candidatas():
    vistas, lista = set(), []
    def agregar(v, origen):
        v = (v or "").strip().strip("'\"")
        if v.startswith(P["pref"]) and v not in vistas:
            vistas.add(v); lista.append((v, origen))
    agregar(os.environ.get(P["var"]), "variable " + P["var"] + " de Termux")
    rx = re.compile(r"^\s*(?:export\s+)?[A-Z0-9_]*(?:" + P["rx"] + r")[A-Z0-9_]*\s*=\s*(\S+)")
    for base, dirs, files in os.walk(H):
        prof = base[len(H):].count(os.sep)
        dirs[:] = [d for d in dirs if d not in ("node_modules", ".git", ".cache", ".npm", "storage", "usr") and prof < 4]
        for f in files:
            if f.startswith(".env") or f in (".bashrc", ".profile", ".zshrc"):
                p = os.path.join(base, f)
                try:
                    for linea in open(p, encoding="utf-8", errors="ignore"):
                        m = rx.match(linea)
                        if m: agregar(m.group(1), os.path.relpath(p, H))
                except OSError:
                    pass
    return lista

def buscar_proyecto(vt):
    """Sin .vercel/project.json: busca en tus equipos el proyecto con el dominio logodemocracy.tech."""
    st, r = http("GET", "https://api.vercel.com/v2/teams?limit=50", vt)
    equipos = [t for t in (r.get("teams") or [])] if st == 200 else []
    equipos.sort(key=lambda t: 0 if "detonado" in (t.get("slug", "") + t.get("name", "")).lower() else 1)
    for t in equipos + [{"id": None, "slug": "cuenta personal"}]:
        q = "?teamId=" + t["id"] if t.get("id") else ""
        st, r = http("GET", "https://api.vercel.com/v9/projects%s%slimit=100" % (q, "&" if q else "?"), vt)
        for p in (r.get("projects") or []) if st == 200 else []:
            st2, d = http("GET", "https://api.vercel.com/v9/projects/%s/domains%s" % (p["id"], q), vt)
            if any(x.get("name", "").endswith("logodemocracy.tech") for x in (d.get("domains") or [])):
                ok("Proyecto encontrado en %s por su dominio" % t.get("slug"))
                return p["id"], t.get("id")
    fallo("No encontré en tu Vercel ningún proyecto con el dominio logodemocracy.tech.")

def main():
    print("Reparador · clave de " + P["nombre"] + " para LogoDemocracy")
    paso("Revisando requisitos")
    vt = os.environ.get("VERCEL_TOKEN")
    if not vt: fallo("No encuentro VERCEL_TOKEN en Termux.")
    pid, team = None, None
    try:
        proy = json.load(open(os.path.join(RAIZ, ".vercel", "project.json")))
        pid, team = proy.get("projectId"), proy.get("orgId")
    except Exception:
        pid, team = buscar_proyecto(vt)
    q = "?teamId=" + team if team else ""
    st, info = http("GET", "https://api.vercel.com/v9/projects/%s%s" % (pid, q), vt)
    if st != 200: fallo("Vercel no reconoce el proyecto con tu token (código %s)." % st)
    ok("Proyecto Vercel: %s" % info.get("name", pid))

    paso("Buscando una clave de " + P["nombre"] + " que funcione")
    buena = None
    for v, origen in candidatas():
        st = P["probar"](v)
        print("  %s %s" % ("\u2713 funciona:" if st == 200 else "\u2717 rechazada (%s):" % st, origen))
        if st == 200: buena = v; break
    if not buena:
        fallo("Ninguna clave de " + P["nombre"] + " de tu Termux funciona.\n"
              "  Crea una nueva (Groq: console.groq.com/keys · Gemini: aistudio.google.com/apikey),\n"
              "  y vuelve a ejecutar el comando que te pide la clave.")

    paso("Guardando la clave en Vercel")
    sep = "&" if q else "?"
    st, r = http("POST", "https://api.vercel.com/v10/projects/%s/env%s%supsert=true" % (pid, q, sep), vt,
                 {"key": P["var"], "value": buena, "type": "encrypted", "target": ["production", "preview", "development"]})
    if st not in (200, 201): fallo("Vercel no aceptó la clave (código %s): %s" % (st, (r.get("error") or {}).get("message", "")))
    ok(P["var"] + " actualizada en producción, preview y desarrollo")

    paso("Redesplegando para que tome la clave nueva")
    tok = subprocess.run(["gh", "auth", "token"], capture_output=True, text=True).stdout.strip()
    if not tok: fallo("La clave quedó guardada, pero gh no entregó token para redesplegar. Haz cualquier push y se aplicará.")
    env = dict(os.environ, GIT_TERMINAL_PROMPT="0")
    subprocess.run(["git", "commit", "-q", "--allow-empty", "-m", "Redespliegue: nueva clave de " + P["nombre"]], cwd=RAIZ, check=True, env=env)
    res = subprocess.run(["git", "-c", "credential.helper=", "push", "https://x-access-token:%s@github.com/dTONADo-IA/logodemocracy.tech.git" % tok, "HEAD"],
                         cwd=RAIZ, capture_output=True, text=True, env=env)
    if res.returncode != 0: fallo("La clave quedó guardada, pero el push falló:\n" + res.stderr.replace(tok, "***"))
    ok("Redespliegue en marcha: en 1–2 minutos toma la clave nueva.")

if __name__ == "__main__":
    main()

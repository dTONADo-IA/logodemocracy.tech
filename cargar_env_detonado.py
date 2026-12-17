#!/usr/bin/env python3
"""
cargar_env_detonado.py - Carga las variables de entorno de LogoDemocracia en el
proyecto de Vercel enlazado (detonado/logodemocracy_tech).

Uso (desde ~/logodemocracy_tech):
  python3 cargar_env_detonado.py            -> SIMULACION: muestra de donde saldria cada variable (sin valores)
  python3 cargar_env_detonado.py --aplicar  -> las sube a Vercel (entorno production)

Los valores NUNCA se imprimen.
- GEMINI_API_KEY no se lee de ningun archivo (la antigua esta expuesta): se pide siempre.
- GOOGLE_APPLICATION_CREDENTIALS_JSON: si no esta, se arma desde el archivo que indica
  GOOGLE_APPLICATION_CREDENTIALS (en Vercel no hay archivos, por eso va como JSON).
"""
import getpass, json, os, re, secrets, subprocess, sys

# nombre: (tipo, nota)   tipo: req = obligatoria | opt = opcional (si falta se omite)
VARS = [
    ("MONGODB_URI", "req"), ("MONGO_URI", "alias"), ("JWT_SECRET", "req"), ("JWT_EXPIRES_IN", "req"),
    ("BREVO_API_KEY", "req"), ("BREVO_SENDER_EMAIL", "req"), ("BREVO_SENDER_NAME", "req"),
    ("PASSWORD_RESET_URL", "req"),
    ("GEMINI_API_KEY", "siempre"),
    ("GOOGLE_APPLICATION_CREDENTIALS_JSON", "creds"),
    ("GOOGLE_CLOUD_PROJECT", "opt"), ("GOOGLE_CLOUD_LOCATION", "opt"),
    ("AI_DAILY_LIMIT_USD", "opt"), ("GEMINI_INPUT_USD_PER_1M_TOKENS", "opt"),
    ("GEMINI_OUTPUT_USD_PER_1M_TOKENS", "opt"), ("AI_COST_INPUT_PER_MILLION_USD", "opt"),
    ("AI_COST_OUTPUT_PER_MILLION_USD", "opt"),
]
SECRETAS = {"MONGODB_URI", "MONGO_URI", "JWT_SECRET", "BREVO_API_KEY", "GEMINI_API_KEY",
            "GOOGLE_APPLICATION_CREDENTIALS_JSON"}
POR_DEFECTO = {"JWT_EXPIRES_IN": "7d"}
VERCEL = os.environ.get("VERCEL_CMD", "npx vercel").split()
H = os.path.expanduser("~")
ARCHIVOS = [
    "logodemocracy-api/.env", ".env", ".env.corrected",
    os.path.join(H, "vercel-runtime-logodemocracy/logodemocracy-api/.env"),
    os.path.join(H, "vercel-runtime-logodemocracy/.env"),
]
PLACEHOLDER = re.compile(r"(tu-|your-|xxx|placeholder|changeme|ejemplo)", re.I)


def leer(ruta):
    d = {}
    try:
        for l in open(ruta, encoding="utf-8"):
            m = re.match(r"\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*?)\s*$", l)
            if m and not l.lstrip().startswith("#"):
                v = m.group(2)
                if len(v) >= 2 and v[0] == v[-1] and v[0] in "\"'":
                    v = v[1:-1]
                if v:
                    d[m.group(1)] = v
    except OSError:
        pass
    return d


def buscar(nombre, fuentes):
    for ruta, d in fuentes:
        if nombre in d and not PLACEHOLDER.search(d[nombre]):
            return d[nombre], os.path.basename(os.path.dirname(os.path.abspath(ruta))) + "/" + os.path.basename(ruta)
    return None, None


def creds_desde_archivo(fuentes):
    ruta, _ = buscar("GOOGLE_APPLICATION_CREDENTIALS", fuentes)
    if not ruta:
        return None, None
    ruta = os.path.expanduser(ruta)
    for cand in (ruta, os.path.join(os.getcwd(), ruta)):
        try:
            return json.dumps(json.load(open(cand, encoding="utf-8")), separators=(",", ":")), "archivo de credenciales"
        except Exception:
            continue
    return None, None


def main():
    aplicar = "--aplicar" in sys.argv
    if not os.path.exists(".vercel/project.json"):
        sys.exit("Ejecuta esto dentro de ~/logodemocracy_tech (proyecto enlazado a Vercel).")
    fuentes = [(a, leer(a)) for a in ARCHIVOS]
    valores, origen = {}, {}
    for n, tipo in VARS:
        if tipo == "siempre":
            continue
        v, o = buscar(n, fuentes)
        if n == "MONGO_URI" and not v:
            v, o = valores.get("MONGODB_URI"), "igual a MONGODB_URI"
        if n == "GOOGLE_APPLICATION_CREDENTIALS_JSON" and not v:
            v, o = creds_desde_archivo(fuentes)
        if v:
            valores[n], origen[n] = v, o

    print(f"{'Variable':<38}Origen")
    for n, tipo in VARS:
        if tipo == "siempre":
            o = "SE PIDE (clave nueva)"
        else:
            o = origen.get(n) or ("omitida (opcional)" if tipo in ("opt", "creds", "alias") else "FALTA -> se pide")
        print(f"  {n:<36}{o}")
    if not aplicar:
        print("\nSimulacion: no se subio nada. Para subir:  python3 cargar_env_detonado.py --aplicar")
        return

    for n, tipo in VARS:
        if n in valores:
            continue
        if n == "GEMINI_API_KEY" or tipo == "req":
            if n in POR_DEFECTO:
                valores[n] = POR_DEFECTO[n]; print(f"  {n}: valor por defecto")
            elif n == "JWT_SECRET":
                valores[n] = secrets.token_urlsafe(48)
                print("  JWT_SECRET: generado nuevo (las sesiones abiertas se cerraran)")
            else:
                f = getpass.getpass if n in SECRETAS else input
                valores[n] = f(f"  Valor de {n}: ").strip()
                if not valores[n]:
                    sys.exit(f"Falta {n}.")
    if "GOOGLE_APPLICATION_CREDENTIALS_JSON" not in valores:
        print("  AVISO: sin credenciales de Google Cloud; las funciones con Vertex no van a funcionar.")

    for n, _ in VARS:
        if n not in valores:
            continue
        p = subprocess.run(VERCEL + ["env", "add", n, "production", "--force"],
                           input=valores[n].encode(), capture_output=True)
        print(("OK    " if p.returncode == 0 else "FALLO ") + n)
        if p.returncode != 0 and p.stderr:
            print("   ", p.stderr.decode(errors="replace").strip().splitlines()[-1][:160])
    print("\nListo. Falta redesplegar:  npx vercel --prod")


if __name__ == "__main__":
    main()

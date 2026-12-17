#!/usr/bin/env python3
"""
subir_a_github.py - Sube el proyecto completo a un repo de GitHub NUEVO (otra cuenta)
con historia limpia (sin las claves que quedaron en el historial viejo).

Uso (desde ~/logodemocracy_tech):
  python3 subir_a_github.py https://github.com/CUENTA/REPO.git            simulacion (no sube nada)
  python3 subir_a_github.py https://github.com/CUENTA/REPO.git --subir   sube

Que hace:
  1. Copia solo los archivos del proyecto a una carpeta temporal (~/.ld_subida), SIN:
     .env*, .vercel, node_modules, .git, backups (.backup_*, *.bak), logs, llaves (*.pem, *.key).
  2. Escanea el contenido buscando secretos (claves Google, URIs de Mongo con clave, llaves privadas,
     tokens de GitHub/Vercel). Si encuentra alguno, NO sube y te dice en que archivo.
  3. Crea un repositorio git nuevo (1 solo commit) y lo sube a la rama main.
  Autenticacion: variable de entorno GH_TOKEN (token de GitHub de la cuenta nueva).
  No toca tu carpeta ~/logodemocracy_tech ni su .git. Sube solo si pasas --subir.
"""
import os, re, shutil, subprocess, sys

ORIGEN = os.getcwd()
TMP = os.path.expanduser("~/.ld_subida")
EXCL_DIR = {".git", "node_modules", ".vercel", "__pycache__", ".cache", ".next"}
EXCL_DIR_PREF = (".backup", "backup", "old_env")
EXCL_FILE_RE = re.compile(r"(^\.env($|\.)|\.bak$|\.log$|\.pem$|\.key$|\.p12$|\.pfx$|\.orig$|~$|\.DS_Store$)")
MAX_MB = 20
SECRETOS = [
    (r"AIza[0-9A-Za-z_\-]{35}", "clave de Google"),
    (r"mongodb(\+srv)?://[^\s:/@'\"]+:[^\s@'\"]+@", "URI de Mongo con usuario y clave"),
    (r"-----BEGIN [A-Z ]*PRIVATE KEY-----", "llave privada"),
    (r"gh[pousr]_[A-Za-z0-9]{30,}", "token de GitHub"),
    (r"github_pat_[A-Za-z0-9_]{30,}", "token de GitHub"),
    (r"(?:vercel_|vcp_)[A-Za-z0-9]{20,}", "token de Vercel"),
    (r"xkeysib-[A-Za-z0-9\-]{30,}", "clave de Brevo"),
    (r"sk-[A-Za-z0-9]{32,}", "clave tipo sk-"),
]
PLACEHOLDER = re.compile(r"://[^:/@]+:(?:clave|contrase\w*|password|pass|passwd|xxx+|\*+|<[^>]*>|tu[_-]?clave|your[_-]?password|changeme)@", re.I)
GITIGNORE = """# secretos y locales: nunca versionar
.env
.env.*
!.env.example
.vercel/
node_modules/
*.log
.backup*/
*.bak
__pycache__/
"""


def run(cmd, cwd=None, check=True):
    r = subprocess.run(cmd, cwd=cwd, text=True, capture_output=True)
    if check and r.returncode:
        sys.exit(f"ERROR: {' '.join(cmd)}\n{r.stderr.strip() or r.stdout.strip()}")
    return r


def copiar():
    if os.path.isdir(TMP):
        shutil.rmtree(TMP)
    os.makedirs(TMP)
    n = saltados = 0
    for raiz, dirs, files in os.walk(ORIGEN):
        dirs[:] = [d for d in dirs if d not in EXCL_DIR and not d.startswith(EXCL_DIR_PREF)]
        for f in files:
            p = os.path.join(raiz, f)
            if EXCL_FILE_RE.search(f) and f != ".env.example":
                saltados += 1
                continue
            if os.path.islink(p) or os.path.getsize(p) > MAX_MB * 1024 * 1024:
                saltados += 1
                continue
            dst = os.path.join(TMP, os.path.relpath(p, ORIGEN))
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copy2(p, dst)
            n += 1
    open(os.path.join(TMP, ".gitignore"), "w").write(GITIGNORE)
    return n, saltados


def escanear():
    hallazgos = []
    for raiz, _, files in os.walk(TMP):
        for f in files:
            p = os.path.join(raiz, f)
            try:
                txt = open(p, encoding="utf-8", errors="ignore").read()
            except OSError:
                continue
            for pat, nombre in SECRETOS:
                for m in re.finditer(pat, txt):
                    if nombre.startswith("URI de Mongo") and PLACEHOLDER.search(m.group(0)):
                        continue  # ejemplo con clave de relleno, no es un secreto
                    hallazgos.append((os.path.relpath(p, TMP), nombre))
                    break
    return hallazgos


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args or not re.match(r"^https://github\.com/[\w.\-]+/[\w.\-]+(\.git)?$", args[0]):
        sys.exit("Falta la URL del repo nuevo, ej: python3 subir_a_github.py https://github.com/CUENTA/REPO.git")
    url = args[0]
    subir = "--subir" in sys.argv
    rama = None
    if "--rama" in sys.argv:
        i = sys.argv.index("--rama")
        rama = sys.argv[i + 1] if i + 1 < len(sys.argv) else "academia-y-formato"
        args = [a for a in args if a != rama]
    if not os.path.isfile(os.path.join(ORIGEN, "app.js")):
        sys.exit("Ejecuta esto dentro de ~/logodemocracy_tech (no encuentro app.js).")
    n, s = copiar()
    print(f"Copiados {n} archivos (excluidos {s}: .env, backups, logs, llaves).")
    h = escanear()
    if h:
        print("\nENCONTRE POSIBLES SECRETOS. No subo nada hasta limpiarlos:")
        for f, nombre in h:
            print(f"  - {f}: {nombre}")
        print("Quita esos valores del archivo (o mueve el archivo fuera del proyecto) y repite.")
        sys.exit(2)
    print("Escaneo de secretos: limpio.")
    if not subir:
        print(f"\nSIMULACION: no se subio nada. Repo destino: {url}\nPara subir: agrega --subir")
        return
    tok = os.environ.get("GH_TOKEN")
    pre = ["git"]
    if tok:  # el token se usa solo en estos comandos; no se guarda en ningun archivo
        import base64
        b64 = base64.b64encode(f"x-access-token:{tok}".encode()).decode()
        pre = ["git", "-c", f"http.extraheader=AUTHORIZATION: basic {b64}"]
    ident = ["-c", "user.name=LogoDemocracy", "-c", "user.email=noreply@logodemocracy.tech"]
    if rama:
        # repo actual: se clona, se crea una rama y se SUPERPONEN los archivos limpios (no se borra nada)
        CL = os.path.expanduser("~/.ld_clon")
        if os.path.isdir(CL):
            shutil.rmtree(CL)
        r = subprocess.run(pre + ["clone", "-q", url, CL], text=True, capture_output=True)
        if r.returncode:
            sys.exit("No pude clonar el repo:\n" + r.stderr.strip())
        run(["git", "checkout", "-q", "-b", rama], CL)
        for raiz, dirs, files in os.walk(TMP):
            dirs[:] = [d for d in dirs if d != ".git"]
            for f in files:
                p = os.path.join(raiz, f)
                dst = os.path.join(CL, os.path.relpath(p, TMP))
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                shutil.copy2(p, dst)
        run(["git", "add", "-A"], CL)
        if not run(["git", "status", "--porcelain"], CL).stdout.strip():
            print("No hay cambios que subir: la rama seria igual a main.")
            return
        run(["git"] + ident + ["commit", "-q", "-m", "Academia, formato y mejoras del sitio (rama de revision)"], CL)
        r = subprocess.run(pre + ["push", "-u", "origin", rama], cwd=CL, text=True, capture_output=True)
        if r.returncode:
            print("No pude subir:\n" + r.stderr.strip())
            print("\nCausa tipica: falta GH_TOKEN o el token no tiene permiso de escritura en el repo.")
            sys.exit(1)
        print(f"\nListo. Rama '{rama}' subida a {url}. main no se toco.")
        print(f"Revisa y crea el PR en: {url[:-4] if url.endswith('.git') else url}/compare/{rama}")
        return
    run(["git", "init", "-q", "-b", "main"], TMP)
    run(["git", "add", "-A"], TMP)
    run(["git"] + ident + ["commit", "-q", "-m", "Proyecto LogoDemocracy: version inicial (historia limpia)"], TMP)
    run(["git", "remote", "add", "origin", url], TMP)
    r = subprocess.run(pre + ["push", "-u", "origin", "main"], cwd=TMP, text=True, capture_output=True)
    if r.returncode:
        print("No pude subir:\n" + r.stderr.strip())
        sys.exit(1)
    print(f"\nListo. Proyecto subido a {url}")


if __name__ == "__main__":
    main()

#!/data/data/com.termux/files/usr/bin/bash
# Carga en GitHub (Settings > Secrets) lo que necesita la traduccion diaria. Usa las variables que ya tienes en Termux:
#   GROQ_API_KEY, VERCEL_TOKEN y GH_TOKEN (solo para esta orden). Los ids de Vercel salen de .vercel/project.json.
# No imprime ni guarda ningun valor.
set -e
REPO="dTONADo-IA/logodemocracy.tech"
cd "$(dirname "$0")/../.."
command -v gh >/dev/null || { echo "Falta la herramienta gh. Instalala con:  pkg install gh -y"; exit 1; }
for v in GROQ_API_KEY VERCEL_TOKEN GH_TOKEN; do [ -n "${!v}" ] || { echo "Falta la variable $v en esta sesion."; exit 1; }; done
[ -f .vercel/project.json ] || { echo "Falta .vercel/project.json (corre 'vercel link' en esta carpeta)."; exit 1; }
ORG=$(python3 -c "import json;print(json.load(open('.vercel/project.json'))['orgId'])")
PRJ=$(python3 -c "import json;print(json.load(open('.vercel/project.json'))['projectId'])")
printf %s "$GROQ_API_KEY"  | gh secret set GROQ_API_KEY --repo "$REPO"
printf %s "$VERCEL_TOKEN"  | gh secret set VERCEL_TOKEN --repo "$REPO"
printf %s "$ORG"           | gh secret set VERCEL_ORG_ID --repo "$REPO"
printf %s "$PRJ"           | gh secret set VERCEL_PROJECT_ID --repo "$REPO"
echo "Listo: 4 secretos cargados en $REPO."

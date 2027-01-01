#!/data/data/com.termux/files/usr/bin/bash
# Traduce con Groq lo que falta del sitio (sin usar Claude), lo comprueba y lo publica en main.
# Primero Logos, Sophia, Principia y Aletheia en todos los idiomas; despues los documentos de la Academia.
# Usa GROQ_API_KEY del entorno. Trabaja en su propia copia y retoma donde quedo.
set -u
D="$HOME/.cache/ld-traducir"; G=(-c user.name=DETONADO -c user.email=contacto@detonado.cl)
fin(){ echo "XX $1"; exit 1; }
[ -n "${GROQ_API_KEY:-}" ] || fin "No encuentro GROQ_API_KEY en esta sesion de Termux."
U="$(git -C "$HOME/logodemocracy_tech" remote get-url origin 2>/dev/null)"; case "$U" in *logodemocracy.tech*) ;; *) U="https://github.com/dTONADo-IA/logodemocracy.tech";; esac
if [ -d "$D/.git" ]; then cd "$D" || fin "No pude abrir $D"; else mkdir -p "$HOME/.cache"; git clone -q --depth 50 -b main "$U" "$D" || fin "No pude bajar el sitio."; cd "$D" || exit 1; fi
guardar(){ git add assets/i18n public/assets/i18n tools/i18n/state pages/academy public/pages/academy 2>/dev/null; git diff --cached --quiet || git "${G[@]}" commit -qm "Traducciones con Groq"; }
guardar; git "${G[@]}" pull -q --rebase origin main || { git rebase --abort 2>/dev/null; fin "Lo traducido choca con un cambio nuevo del sitio. Esta a salvo en $D: avisale a Claude."; }
command -v termux-wake-lock >/dev/null && termux-wake-lock
python3 tools/i18n/ld_i18n.py "${@:-pendiente}"; R=$?
command -v termux-wake-unlock >/dev/null && termux-wake-unlock
[ $R -eq 0 ] || echo "   El traductor se detuvo antes de terminar; guardo lo que alcanzo."
guardar
if [ -z "$(git log origin/main..HEAD --oneline)" ]; then echo "No hay textos nuevos que publicar."; exit 0; fi
node --test tests/auditoria/idioma-navegador.test.js > "$D/../ld-prueba.txt" 2>&1 || fin "La prueba de idiomas fallo. No publique nada; el detalle esta en ~/.cache/ld-prueba.txt"
git "${G[@]}" pull -q --rebase origin main && git push -q origin HEAD:main || fin "GitHub no acepto el cambio. Vuelve a escribir: traducir"
echo "Publicado. Vercel lo muestra en unos minutos. Si se acabo la cuota de Groq, escribe manana: traducir"

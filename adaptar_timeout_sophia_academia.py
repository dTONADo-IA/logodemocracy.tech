from pathlib import Path
import subprocess
import sys

ROOT = Path.cwd()

EVIDENCE = ROOT / "modules" / "evidencePipeline.js"
ACADEMY = ROOT / "modules" / "sophiaAcademyPipeline.js"

print("=" * 70)
print("ADAPTAR TIMEOUT — SOPHIA ACADEMIA")
print("=" * 70)

for path in (EVIDENCE, ACADEMY):
    if not path.exists():
        print(f"❌ No existe: {path}")
        sys.exit(1)

# ============================================================
# 1. evidencePipeline.js
# ============================================================

text = EVIDENCE.read_text(encoding="utf-8")

old_1 = """async function evaluateClaim(claim) {"""
new_1 = """async function evaluateClaim(claim, timeoutMs = 50000) {"""

old_2 = """const { text, sources } = await askVertexWithSearch(prompt, undefined, undefined, "factual_verification");"""

new_2 = """const { text, sources } = await askVertexWithSearch(
    prompt,
    undefined,
    timeoutMs,
    "factual_verification"
  );"""

old_3 = """async function verifyClaims(claims) {"""
new_3 = """async function verifyClaims(claims, timeoutMs = 50000) {"""

old_4 = """const evaluation = await evaluateClaim(claim);"""
new_4 = """const evaluation = await evaluateClaim(claim, timeoutMs);"""

replacements_evidence = [
    (old_1, new_1),
    (old_2, new_2),
    (old_3, new_3),
    (old_4, new_4),
]

for old, new in replacements_evidence:
    count = text.count(old)

    if count != 1:
        print(
            f"❌ evidencePipeline.js: "
            f"se esperaba 1 coincidencia, encontradas {count}:"
        )
        print(old)
        sys.exit(1)

    text = text.replace(old, new)

EVIDENCE.write_text(text, encoding="utf-8")

print("✅ modules/evidencePipeline.js modificado")
print("   • verifyClaims() conserva 50 s por defecto")
print("   • evaluateClaim() conserva 50 s por defecto")
print("   • ahora puede recibir timeout explícito")

# ============================================================
# 2. sophiaAcademyPipeline.js
# ============================================================

text = ACADEMY.read_text(encoding="utf-8")

# Insertar configuración específica de Academia después del import
# de verifyClaims().
old_5 = """const { verifyClaims } = require("./evidencePipeline");"""

new_5 = """const { verifyClaims } = require("./evidencePipeline");

// Timeout exclusivo para la verificación factual de SOPHIA-Academia.
// NO modifica el timeout del SOPHIA general de la plataforma.
const ACADEMY_FACTUAL_TIMEOUT_MS = 60000;"""

count = text.count(old_5)

if count != 1:
    print(
        f"❌ sophiaAcademyPipeline.js: "
        f"se esperaba 1 import de verifyClaims, encontrados {count}"
    )
    sys.exit(1)

text = text.replace(old_5, new_5)

# Cambiar exclusivamente la llamada factual de Academia.
old_6 = """confiabilidadFactual = await verifyClaims(claimsSeleccionados);"""

new_6 = """confiabilidadFactual = await verifyClaims(
        claimsSeleccionados,
        ACADEMY_FACTUAL_TIMEOUT_MS
      );"""

count = text.count(old_6)

if count != 1:
    print(
        f"❌ sophiaAcademyPipeline.js: "
        f"se esperaba 1 llamada factual de Academia, encontrados {count}"
    )
    sys.exit(1)

text = text.replace(old_6, new_6)

ACADEMY.write_text(text, encoding="utf-8")

print("✅ modules/sophiaAcademyPipeline.js modificado")
print("   • timeout factual Academia = 60.000 ms")
print("   • SOPHIA general NO fue modificado")

# ============================================================
# 3. Verificación sintáctica
# ============================================================

print()
print("── Verificación de sintaxis ──")

files_to_check = [
    EVIDENCE,
    ACADEMY,
]

for path in files_to_check:
    result = subprocess.run(
        ["node", "--check", str(path)],
        capture_output=True,
        text=True
    )

    if result.returncode != 0:
        print(f"❌ Error de sintaxis en {path}")
        print(result.stderr)
        sys.exit(1)

    print(f"✅ node --check {path}")

# ============================================================
# 4. Confirmación final
# ============================================================

print()
print("=" * 70)
print("CAMBIO COMPLETADO")
print("=" * 70)
print()
print("SOPHIA plataforma:")
print("  → timeout factual por defecto: 50 segundos")
print()
print("SOPHIA Academia:")
print("  → timeout factual: 60 segundos")
print()
print("vertexClient.js:")
print("  → NO MODIFICADO")
print()
print("Próximo paso:")
print("  → eliminar únicamente la caché de que-es-sophia.md")
print("  → ejecutar nuevamente su análisis")
print("=" * 70)

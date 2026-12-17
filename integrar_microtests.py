from pathlib import Path
import re
import shutil
import subprocess
from datetime import datetime

ROOT = Path.home() / "logodemocracy_tech"
ACTIVE = ROOT / "assets/js/rey-filosofo.js"
BACKUP = ROOT / "assets/js/rey-filosofo.backup.js"
CANDIDATE = ROOT / "assets/js/rey-filosofo.microtests-candidate.js"
SAFE_BACKUP = ROOT / "assets/js/rey-filosofo.js.before-microtests-final.bak"

def fail(msg):
    print(f"ERROR: {msg}")
    raise SystemExit(1)

def balanced_end(text, start, opening, closing):
    depth = 0
    i = start
    quote = None
    escape = False
    line_comment = False
    block_comment = False

    while i < len(text):
        c = text[i]
        n = text[i + 1] if i + 1 < len(text) else ""

        if line_comment:
            if c == "\n":
                line_comment = False
            i += 1
            continue

        if block_comment:
            if c == "*" and n == "/":
                block_comment = False
                i += 2
            else:
                i += 1
            continue

        if quote:
            if escape:
                escape = False
            elif c == "\\":
                escape = True
            elif c == quote:
                quote = None
            i += 1
            continue

        if c == "/" and n == "/":
            line_comment = True
            i += 2
            continue

        if c == "/" and n == "*":
            block_comment = True
            i += 2
            continue

        if c in ("'", '"', "`"):
            quote = c
            i += 1
            continue

        if c == opening:
            depth += 1
        elif c == closing:
            depth -= 1
            if depth == 0:
                return i

        i += 1

    raise ValueError(f"No se encontró cierre balanceado para {opening}")

def extract_assignment(source, name, opening):
    pattern = re.compile(rf"\b(?:const|let|var)\s+{re.escape(name)}\s*=")
    m = pattern.search(source)
    if not m:
        raise ValueError(f"No se encontró la asignación de {name}")

    eq = source.find("=", m.start(), m.end() + 1)
    pos = eq + 1

    while pos < len(source) and source[pos].isspace():
        pos += 1

    if source[pos] != opening:
        raise ValueError(
            f"La asignación de {name} no comienza con {opening!r}"
        )

    closing = {"[": "]", "{": "}"}[opening]
    end = balanced_end(source, pos, opening, closing)

    # Incluir el ; posterior.
    end2 = end + 1
    while end2 < len(source) and source[end2].isspace():
        end2 += 1
    if end2 < len(source) and source[end2] == ";":
        end2 += 1

    return source[m.start():end2]

def extract_method(source, method_name):
    # Busca tanto:
    #   function nombre(...) {
    # como:
    #   async function nombre(...) {
    # y tolera indentación/espacios arbitrarios.
    patterns = [
        re.compile(
            rf"\b(?:async\s+)?function\s+{re.escape(method_name)}\s*\([^)]*\)\s*\{{"
        ),
        re.compile(
            rf"(^|\n)[ \t]*(?:async\s+)?{re.escape(method_name)}\s*\([^)]*\)\s*\{{",
            re.MULTILINE
        ),
    ]

    match = None

    for pattern in patterns:
        match = pattern.search(source)
        if match:
            break

    if not match:
        raise ValueError(f"No se encontró el método {method_name}()")

    brace = source.find("{", match.start(), match.end())

    if brace < 0:
        raise ValueError(
            f"No se encontró la llave de apertura de {method_name}()"
        )

    end_brace = balanced_end(source, brace, "{", "}")

    end = end_brace + 1

    # Consumir la coma posterior cuando se trata de un método
    # dentro de un objeto literal.
    if end < len(source) and source[end] == ",":
        end += 1

    # El inicio debe conservar la indentación original cuando exista.
    line_start = source.rfind("\n", 0, match.start()) + 1

    if source[line_start:match.start()].strip() == "":
        start = line_start
    else:
        start = match.start()

    return start, end, source[start:end]

def replace_method(source, method_name, replacement):
    start, end, _ = extract_method(source, method_name)
    return source[:start] + replacement + source[end:]

print("=" * 72)
print("INTEGRACIÓN DEFINITIVA DE MICROTESTS — LogoDemocracy")
print("=" * 72)

if not ACTIVE.exists():
    fail(f"No existe {ACTIVE}")

if not BACKUP.exists():
    fail(f"No existe el backup {BACKUP}")

active = ACTIVE.read_text(encoding="utf-8")
backup = BACKUP.read_text(encoding="utf-8")

# ---------------------------------------------------------------------
# 1. Comprobaciones iniciales
# ---------------------------------------------------------------------

print("1. Comprobando estado de los archivos...")

if "const MT_ENGINE =" in active:
    fail(
        "El archivo activo ya contiene MT_ENGINE. "
        "No se realizará una segunda integración."
    )

required_active = [
    "microtests: {",
    "function loadMicrotests()",
    "function setupMicrotestEventListeners()",
    "function submitMicrotestResults(",
    "function updateCognitiveInfo()",
]

for marker in required_active:
    if marker not in active:
        fail(f"No encontré el bloque esperado en el archivo activo: {marker}")

print("   OK — archivo activo corresponde a la versión provisional esperada.")

# ---------------------------------------------------------------------
# 2. Extraer los microtests reales del backup
# ---------------------------------------------------------------------

print("2. Extrayendo MICROTESTS reales del backup...")

try:
    microtests = extract_assignment(backup, "MICROTESTS", "[")
except Exception as e:
    fail(str(e))

if microtests.count("id:") < 10:
    fail(
        "La extracción de MICROTESTS no parece contener los 10 microtests."
    )

print("   OK — bloque MICROTESTS extraído.")

# ---------------------------------------------------------------------
# 3. Extraer mensaje final
# ---------------------------------------------------------------------

print("3. Extrayendo MT_FINAL_MESSAGE...")

m = re.search(
    r"\b(?:const|let|var)\s+MT_FINAL_MESSAGE\s*=",
    backup
)

if not m:
    fail("No se encontró MT_FINAL_MESSAGE.")

start = m.start()
eq = backup.find("=", m.start(), m.end() + 1)

if eq < 0:
    fail("No se encontró '=' en MT_FINAL_MESSAGE.")

pos = eq + 1

while pos < len(backup) and backup[pos].isspace():
    pos += 1

if pos >= len(backup):
    fail("MT_FINAL_MESSAGE está incompleto.")

# MT_FINAL_MESSAGE puede ser una cadena con backticks,
# comillas simples/dobles, o una expresión más compleja.
# Buscamos el ';' que termina la declaración respetando
# cadenas y comentarios.
i = pos
quote = None
escape = False
line_comment = False
block_comment = False
template = False

while i < len(backup):
    c = backup[i]
    n = backup[i + 1] if i + 1 < len(backup) else ""

    if line_comment:
        if c == "\n":
            line_comment = False
        i += 1
        continue

    if block_comment:
        if c == "*" and n == "/":
            block_comment = False
            i += 2
        else:
            i += 1
        continue

    if quote:
        if escape:
            escape = False
        elif c == "\\":
            escape = True
        elif c == quote:
            quote = None
        i += 1
        continue

    if c == "/" and n == "/":
        line_comment = True
        i += 2
        continue

    if c == "/" and n == "*":
        block_comment = True
        i += 2
        continue

    if c in ("'", '"', "`"):
        quote = c
        i += 1
        continue

    if c == ";":
        final_message = backup[start:i + 1]
        break

    i += 1
else:
    fail("No se pudo encontrar el final de MT_FINAL_MESSAGE.")


print("   OK — MT_FINAL_MESSAGE extraído.")

# ---------------------------------------------------------------------
# 4. Extraer MT_ENGINE original
# ---------------------------------------------------------------------

print("4. Extrayendo MT_ENGINE original...")

try:
    engine = extract_assignment(backup, "MT_ENGINE", "{")
except Exception as e:
    fail(str(e))

print("   OK — MT_ENGINE extraído.")

# ---------------------------------------------------------------------
# 5. Adaptar MT_ENGINE
# ---------------------------------------------------------------------

print("5. Adaptando MT_ENGINE al contrato actual...")

# El motor viejo usaba localStorage mediante mtLoadProfile/mtSaveProfile.
old_profile = "profile: mtLoadProfile(),"
new_profile = "profile: { completed: {}, variables: {} },"

if engine.count(old_profile) != 1:
    fail("No encontré exactamente 'profile: mtLoadProfile(),' en MT_ENGINE.")

engine = engine.replace(old_profile, new_profile, 1)

# Reemplazar finishTest completo.
new_finish_test = """  async finishTest() {
    const test = this.getTest(this.activeId);
    const variables = test.compute(this.answers) || {};
    const answers = JSON.parse(JSON.stringify(this.answers));

    try {
      if (
        typeof MicrotestService === 'undefined' ||
        typeof MicrotestService.save !== 'function'
      ) {
        throw new Error('MicrotestService no está disponible.');
      }

      // La persistencia real ocurre primero.
      // El microtest solo queda completado si el backend confirma el guardado.
      await MicrotestService.save(test.id, answers, variables);

      // Actualización local del estado del motor.
      this.profile.completed[test.id] = true;
      this.profile.variables = {
        ...this.profile.variables,
        ...variables
      };

      // Invalidar el contexto pedagógico para que la nueva evidencia
      // pueda modificar la estrategia cognitiva.
      if (
        typeof LearningProfileService !== 'undefined' &&
        typeof LearningProfileService.refresh === 'function'
      ) {
        LearningProfileService.refresh();
      }

      // Regenerar la estrategia cognitiva con la nueva evidencia.
      if (
        typeof CognitiveRuntime !== 'undefined' &&
        typeof CognitiveRuntime.refreshStrategy === 'function'
      ) {
        await CognitiveRuntime.refreshStrategy();
      }

      if (typeof updateCognitiveInfo === 'function') {
        updateCognitiveInfo();
      }

      if (this.allCompleted()) {
        this.activeId = null;
        this.showFinalMessage = true;
      } else {
        this.activeId = '__done__' + test.id;
      }

      this.refresh();

    } catch (error) {
      console.error(
        '[MT_ENGINE] Error guardando microtest:',
        test.id,
        error
      );

      // Importante: no marcar como completado si el guardado falló.
      this.refresh();

      const root = document.getElementById('mtRoot');
      if (root) {
        const errorPanel = document.createElement('div');
        errorPanel.className = 'mt-error';
        errorPanel.textContent =
          'No fue posible registrar este microtest. ' +
          'Tus respuestas siguen disponibles; puedes intentarlo nuevamente.';
        root.insertBefore(errorPanel, root.firstChild);
      }
    }
  },"""

engine = replace_method(engine, "finishTest", new_finish_test)

# Reemplazar nextStep para esperar finishTest.
new_next_step = """  async nextStep() {
    const test = this.getTest(this.activeId);

    if (this.stepIndex < test.questions.length - 1) {
      this.stepIndex++;
      this.refresh();
    } else {
      await this.finishTest();
    }
  },"""

engine = replace_method(engine, "nextStep", new_next_step)

# Insertar hidratación desde la memoria real.
hydrate_method = """  async hydrate() {
    try {
      if (
        typeof LearningProfileService === 'undefined' ||
        typeof LearningProfileService.getFullContext !== 'function'
      ) {
        throw new Error('LearningProfileService no está disponible.');
      }

      if (
        typeof LearningProfileService.refresh === 'function'
      ) {
        LearningProfileService.refresh();
      }

      const context =
        await LearningProfileService.getFullContext();

      const completed =
        context && Array.isArray(context.completedTests)
          ? context.completedTests
          : [];

      this.profile.completed = {};

      completed.forEach(function(testId) {
        this.profile.completed[testId] = true;
      }, this);

      this.profile.variables =
        context &&
        context.profile &&
        context.profile.raw_variables
          ? context.profile.raw_variables
          : {};

      this.refresh();

    } catch (error) {
      console.error(
        '[MT_ENGINE] Error cargando perfil de microtests:',
        error
      );

      const root = document.getElementById('mtRoot');

      if (root) {
        const panel = document.createElement('div');
        panel.className = 'mt-done-panel';

        const text = document.createElement('p');
        text.className = 'mt-done-text';
        text.textContent =
          'No fue posible cargar tu Perfil de Aprendizaje. ' +
          'Intenta nuevamente en unos instantes.';

        panel.appendChild(text);
        root.innerHTML = '';
        root.appendChild(panel);
      }
    }
  },"""

# Insertar después de allCompleted().
all_completed_marker = "  allCompleted() { return MICROTESTS.every(t => this.isCompleted(t.id)); },"

if engine.count(all_completed_marker) != 1:
    fail("No encontré exactamente el método allCompleted() esperado.")

engine = engine.replace(
    all_completed_marker,
    all_completed_marker + "\n\n" + hydrate_method,
    1
)

# ---------------------------------------------------------------------
# 6. Construir la vista real de microtests
# ---------------------------------------------------------------------

print("6. Construyendo la nueva vista microtests...")

new_view = """  microtests: {
    title: 'Rey Filósofo — Microtests',
    render: function() {
      return `
        <div class="view">
          <div class="view-eyebrow">Perfil de Aprendizaje</div>
          <h1 class="view-title">Microtests Cognitivos</h1>
          <div class="view-body">
            <p>
              Estas actividades cortas ayudan al Rey Filósofo a comprender
              cómo aprendes y a adaptar progresivamente su acompañamiento.
            </p>
            <p>
              Son completamente opcionales: puedes hacer una, varias,
              todas o ninguna. No hay puntuaciones ni comparaciones.
            </p>
            <div id="mtRoot"></div>
          </div>
          <div class="view-actions">
            <button
              class="btn btn-secondary"
              onclick="window.ReyFilosofo.navigateTo('inicio')"
            >
              Volver al Inicio
            </button>
          </div>
        </div>
      `;
    },
    onEnter: function() {
      var root = document.getElementById('mtRoot');

      if (root) {
        root.innerHTML =
          '<p class="mt-hint">Cargando Perfil de Aprendizaje...</p>';
      }

      MT_ENGINE.hydrate();
    },
    onExit: function() {
      // Los listeners del motor pertenecen al DOM de #mtRoot
      // y desaparecen al abandonar la vista.
    }
  },"""

# Encontrar la propiedad microtests dentro de views.
views_pos = active.find("var views = {")
if views_pos < 0:
    fail("No encontré 'var views = {' en el archivo activo.")

# Buscar "microtests:" después de var views.
m = re.search(r"(^|\n)([ \t]*)microtests\s*:\s*\{", active[views_pos:], re.MULTILINE)
if not m:
    fail("No encontré la vista microtests actual.")

microtests_start = views_pos + m.start(2)
brace = active.find("{", microtests_start)
end_brace = balanced_end(active, brace, "{", "}")

# Consumir la coma que separa esta propiedad de la siguiente.
microtests_end = end_brace + 1
if microtests_end < len(active) and active[microtests_end] == ",":
    microtests_end += 1

active_with_view = (
    active[:microtests_start]
    + new_view
    + active[microtests_end:]
)

# ---------------------------------------------------------------------
# 7. Eliminar el puente provisional submitMicrotestResults()
# ---------------------------------------------------------------------

print("7. Eliminando puente provisional de resultados...")

# Eliminar submitMicrotestResults.
if "function submitMicrotestResults(" not in active_with_view:
    fail("No encontré submitMicrotestResults() para eliminar.")

start, end, _ = extract_method(active_with_view, "submitMicrotestResults")
candidate = active_with_view[:start] + active_with_view[end:]

# Eliminar refreshCognitiveStateUI si queda sin referencias.
if "function refreshCognitiveStateUI(" in candidate:
    references = candidate.count("refreshCognitiveStateUI(")

    # Una referencia corresponde a la propia declaración.
    if references == 1:
        start, end, _ = extract_method(candidate, "refreshCognitiveStateUI")
        candidate = candidate[:start] + candidate[end:]

# ---------------------------------------------------------------------
# 8. Eliminar motor dummy de microtests
# ---------------------------------------------------------------------

print("8. Eliminando motor dummy/provisional...")

dummy_start_marker = "// --- Funciones para la gestión de Microtests (UI) ---"

if dummy_start_marker not in candidate:
    fail("No encontré el bloque dummy de microtests.")

dummy_start = candidate.find(dummy_start_marker)

# El bloque dummy termina justo antes de updateCognitiveInfo().
dummy_end_marker = "function updateCognitiveInfo()"
dummy_end = candidate.find(dummy_end_marker, dummy_start)

if dummy_end < 0:
    fail("No encontré updateCognitiveInfo() como límite del bloque dummy.")

candidate = candidate[:dummy_start] + candidate[dummy_end:]

# ---------------------------------------------------------------------
# 9. Insertar los bloques reales antes de views
# ---------------------------------------------------------------------

print("9. Insertando MICROTESTS + MT_FINAL_MESSAGE + MT_ENGINE...")

views_pos = candidate.find("var views = {")
if views_pos < 0:
    fail("No encontré 'var views = {' después de limpiar el archivo.")

integration_block = (
    "\n"
    "// ================================================================\n"
    "// MICROTESTS COGNITIVOS — INTEGRACIÓN REAL\n"
    "// Fuente: rey-filosofo.backup.js\n"
    "// Persistencia: MicrotestService\n"
    "// Contexto pedagógico: LearningProfileService / CognitiveRuntime\n"
    "// ================================================================\n\n"
    + microtests
    + "\n\n"
    + final_message
    + "\n\n"
    + engine
    + "\n\n"
)

candidate = candidate[:views_pos] + integration_block + candidate[views_pos:]

# ---------------------------------------------------------------------
# 10. Verificaciones semánticas
# ---------------------------------------------------------------------

print("10. Verificando que la integración quedó limpia...")

forbidden = [
    "mtLoadProfile(",
    "mtSaveProfile(",
    "function loadMicrotests(",
    "function setupMicrotestEventListeners(",
    "function startMicrotest(",
    "function displayMicrotest(",
    "function submitMicrotestAnswer(",
    "function endMicrotests(",
    "function submitMicrotestResults(",
    "/api/reyfilosofo/microtests/save",
    "microtest-container",
    "start-microtest-btn",
]

for marker in forbidden:
    if marker in candidate:
        fail(
            f"La referencia provisional todavía existe: {marker}"
        )

required_new = [
    "const MICROTESTS =",
    "const MT_FINAL_MESSAGE =",
    "const MT_ENGINE =",
    "async hydrate()",
    "MicrotestService.save(test.id, answers, variables)",
    "LearningProfileService.getFullContext()",
    "CognitiveRuntime.refreshStrategy()",
    'id="mtRoot"',
    "microtests: {",
    "function updateCognitiveInfo()",
]

for marker in required_new:
    if marker not in candidate:
        fail(
            f"No encontré la pieza nueva requerida: {marker}"
        )

if candidate.count("const MICROTESTS =") != 1:
    fail("Debe existir exactamente una declaración de MICROTESTS.")

if candidate.count("const MT_FINAL_MESSAGE =") != 1:
    fail("Debe existir exactamente una declaración de MT_FINAL_MESSAGE.")

if candidate.count("const MT_ENGINE =") != 1:
    fail("Debe existir exactamente una declaración de MT_ENGINE.")

if candidate.count("microtests: {") != 1:
    fail("Debe existir exactamente una vista microtests.")

# ---------------------------------------------------------------------
# 11. Escribir candidato
# ---------------------------------------------------------------------

print("11. Escribiendo candidato temporal dentro del proyecto...")

CANDIDATE.write_text(candidate, encoding="utf-8")

# ---------------------------------------------------------------------
# 12. Validar sintaxis ANTES de tocar el archivo activo
# ---------------------------------------------------------------------

print("12. Ejecutando node --check sobre el candidato...")

check = subprocess.run(
    ["node", "--check", str(CANDIDATE)],
    cwd=ROOT,
    text=True,
    capture_output=True
)

if check.returncode != 0:
    print(check.stdout)
    print(check.stderr)
    fail(
        "El candidato NO supera node --check. "
        "El archivo activo NO fue modificado."
    )

print("   OK — candidato sintácticamente válido.")

# ---------------------------------------------------------------------
# 13. Crear backup de seguridad del activo
# ---------------------------------------------------------------------

print("13. Creando backup de seguridad...")

if not SAFE_BACKUP.exists():
    shutil.copy2(ACTIVE, SAFE_BACKUP)
    print(f"   OK — {SAFE_BACKUP.name}")
else:
    print(f"   OK — ya existía {SAFE_BACKUP.name}; no se sobrescribe.")

# ---------------------------------------------------------------------
# 14. Reemplazar activo
# ---------------------------------------------------------------------

print("14. Reemplazando archivo activo...")

shutil.copy2(CANDIDATE, ACTIVE)

# ---------------------------------------------------------------------
# 15. Validación final sobre el archivo real
# ---------------------------------------------------------------------

print("15. Ejecutando node --check sobre el archivo activo...")

final_check = subprocess.run(
    ["node", "--check", str(ACTIVE)],
    cwd=ROOT,
    text=True,
    capture_output=True
)

if final_check.returncode != 0:
    print(final_check.stdout)
    print(final_check.stderr)

    # Restaurar automáticamente desde backup de seguridad.
    print("   FALLÓ la validación final. Restaurando backup...")
    shutil.copy2(SAFE_BACKUP, ACTIVE)

    fail(
        "El archivo activo fue restaurado porque la validación final falló."
    )

print("   OK — archivo activo sintácticamente válido.")

# ---------------------------------------------------------------------
# 16. Limpieza del candidato
# ---------------------------------------------------------------------

try:
    CANDIDATE.unlink()
except FileNotFoundError:
    pass

# ---------------------------------------------------------------------
# 17. Resumen final
# ---------------------------------------------------------------------

active_final = ACTIVE.read_text(encoding="utf-8")

print()
print("=" * 72)
print("INTEGRACIÓN COMPLETADA CORRECTAMENTE")
print("=" * 72)
print(f"Archivo: {ACTIVE}")
print(f"Microtests: {active_final.count('const MICROTESTS =')}")
print(f"MT_ENGINE: {active_final.count('const MT_ENGINE =')}")
print(f"Vista microtests: {active_final.count('microtests: {')}")
print(f"MicrotestService.save: {active_final.count('MicrotestService.save(')}")
print(f"LearningProfileService: {active_final.count('LearningProfileService.')}")
print(f"CognitiveRuntime.refreshStrategy: {active_final.count('CognitiveRuntime.refreshStrategy(')}")
print()
print("node --check: OK")
print("Motor dummy: ELIMINADO")
print("Persistencia local mtSaveProfile: ELIMINADA")
print("Persistencia directa fetch: ELIMINADA")
print("updateCognitiveInfo(): CONSERVADA")
print()
print("Backup de seguridad:")
print(f"  {SAFE_BACKUP}")
print("=" * 72)

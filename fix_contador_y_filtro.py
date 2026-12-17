import shutil
from datetime import datetime

FE = 'assets/js/rey-filosofo.v1.1.0.js'

shutil.copy2(FE, FE + '.before-counter-fix.' + datetime.now().strftime('%Y%m%d_%H%M%S') + '.bak')
print('Backup creado')

with open(FE, encoding='utf-8') as f:
    c = f.read()

old1 = """        var evidenceAttempts = microtestEvidence.filter(function(item) {
          return item && typeof item === 'object';
        });
"""

new1 = """        var validMicrotestIds = (typeof MICROTESTS !== 'undefined' && Array.isArray(MICROTESTS))
          ? MICROTESTS.map(function(t) { return t && t.id; }).filter(Boolean)
          : [];

        var evidenceAttempts = microtestEvidence.filter(function(item) {
          return (
            item &&
            typeof item === 'object' &&
            item.testId &&
            validMicrotestIds.indexOf(item.testId) !== -1
          );
        });
"""

if c.count(old1) != 1:
    print('ERROR: old1 encontrado', c.count(old1), 'veces')
    raise SystemExit(1)
c = c.replace(old1, new1)
print('Fix 1 OK: evidenceAttempts filtra por testIds actuales')

old2 = 'Microtests completados: ${completedTests.length} / ${MICROTESTS.length}'
new2 = 'Microtests completados: ${completedTests.filter(function(id) { return validMicrotestIds.indexOf(id) !== -1; }).length} / ${MICROTESTS.length}'

if c.count(old2) != 1:
    print('ERROR: old2 encontrado', c.count(old2), 'veces')
    raise SystemExit(1)
c = c.replace(old2, new2)
print('Fix 2 OK: contador filtra por testIds actuales')

with open(FE, 'w', encoding='utf-8') as f:
    f.write(c)
print('Escrito:', FE)
print('Nuevo tamaño:', len(c))

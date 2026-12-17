import re, shutil
from datetime import datetime

F = 'assets/js/platform/services/LearningProfileService.js'
N = 'assets/js/platform/services/LearningProfileService.new.js'

shutil.copy2(F, F + '.before-iteration-c.' + datetime.now().strftime('%Y%m%d_%H%M%S') + '.bak')
print('Backup creado')

c = open(F, encoding='utf-8').read()
orig = len(c)

c = c.replace(
    "brujula: {\n      title: 'Brújula',\n",
    "brujula: {\n      title: 'Brújula',\n      deterministic: true,\n"
)
print('T1 OK')

c = c.replace(
    "    ejemplos: {\n      title: 'Construir sobre lo que ya sabes',\n",
    "    reconstruccion_function_1: {\n      title: 'Reconstruccion de funcion 1',\n      deterministic: true\n    },\n\n    reconstruccion_function_2: {\n      title: 'Reconstruccion de funcion 2',\n      deterministic: true\n    },\n\n    ejemplos: {\n      title: 'Construir sobre lo que ya sabes',\n"
)
print('T2 OK')

c = c.replace(
    "function _deterministicQualitativeForBrujula(attempts) {",
    "function _deterministicQualitativeForTest(attempts, testId, title) {"
)
print('T3 OK')

n = len(re.findall(r"testId: 'brujula',\s+title: 'Brújula',", c))
print(f'T4 matches: {n}')
if n != 2:
    print('ERROR T4')
    raise SystemExit(1)
c = re.sub(r"testId: 'brujula',(\s+)title: 'Brújula',", r"testId: testId,\1title: title,", c)
print('T4 OK')

c = c.replace(
    "  return Object.keys(MICROTEST_QUALITATIVE).map(function(testId) {\n    if (testId === 'brujula') {",
    "  return Object.keys(MICROTEST_QUALITATIVE).map(function(testId) {\n    var config = MICROTEST_QUALITATIVE[testId];\n    if (config && config.deterministic === true) {"
)
print('T5a OK')

c = c.replace(
    "      var brujulaAttempts = groupedAttempts.filter(function(attempt) {\n        return (\n          attempt &&\n          typeof attempt === 'object' &&\n          attempt.testId === 'brujula'\n        );\n      });\n\n      return _deterministicQualitativeForBrujula(\n        brujulaAttempts\n      );",
    "      var deterministicAttempts = groupedAttempts.filter(function(attempt) {\n        return (\n          attempt &&\n          typeof attempt === 'object' &&\n          attempt.testId === testId\n        );\n      });\n\n      return _deterministicQualitativeForTest(\n        deterministicAttempts,\n        testId,\n        config.title\n      );"
)
print('T5b OK')

open(N, 'w', encoding='utf-8').write(c)
print(f'Escrito: {N}')
print(f'Original: {orig} bytes')
print(f'Nuevo:    {len(c)} bytes')

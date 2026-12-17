import shutil
from datetime import datetime

F = 'assets/js/rey-filosofo.v1.1.0.js'
B = 'bloque_nuevo.txt'
N = 'assets/js/rey-filosofo.v1.1.0.new.js'

shutil.copy2(F, F + '.before-iteration-d.' + datetime.now().strftime('%Y%m%d_%H%M%S') + '.bak')
print('Backup creado')

c = open(F, encoding='utf-8').read()
bloque = open(B, encoding='utf-8').read()

start = "    var brujulaQualitative = microtestQualitative.find(function(item) {"
end = "    var consolidatedHtml = fields.length"

if start not in c:
    print('ERROR: no encuentro start')
    raise SystemExit(1)
if end not in c:
    print('ERROR: no encuentro end')
    raise SystemExit(1)

i = c.index(start)
j = c.index(end)
print(f'Bloque a reemplazar: {j - i} caracteres')

nuevo = c[:i] + bloque + c[j:]
open(N, 'w', encoding='utf-8').write(nuevo)
print(f'Escrito: {N}')
print(f'Original: {len(c)} bytes')
print(f'Nuevo:    {len(nuevo)} bytes')

import shutil
from datetime import datetime

FE = 'assets/js/rey-filosofo.v1.1.0.js'

shutil.copy2(FE, FE + '.before-remove-legacy.' + datetime.now().strftime('%Y%m%d_%H%M%S') + '.bak')
print('Backup creado')

with open(FE, encoding='utf-8') as f:
    c = f.read()

orig_size = len(c)

# Zone A: var labels = {...};
start = c.find('var labels = {')
if start == -1: raise SystemExit('ERROR A: no encontrado')
end = c.find("'Enfoque ante problemas'", start)
if end == -1: raise SystemExit('ERROR A: fin no encontrado')
end = c.find('};', end)
if end == -1: raise SystemExit('ERROR A: cierre no encontrado')
end += 2
ls = c.rfind('\n', 0, start) + 1
le = c.find('\n', end)
if le == -1: le = len(c)
print('Zone A eliminada:', le - ls, 'chars')
c = c[:ls] + c[le:]

# Zone B: var fields = Object.keys(labels)...});
start = c.find('var fields = Object.keys(labels)')
if start == -1: raise SystemExit('ERROR B: no encontrado')
end = c.find('});', start)
if end == -1: raise SystemExit('ERROR B: fin no encontrado')
end += 3
ls = c.rfind('\n', 0, start) + 1
le = c.find('\n', end)
if le == -1: le = len(c)
print('Zone B eliminada:', le - ls, 'chars')
c = c[:ls] + c[le:]

# Zone C: var consolidatedHtml = fields.length ? ... : `...`;
start = c.find('var consolidatedHtml = fields.length')
if start == -1: raise SystemExit('ERROR C: no encontrado')
marker_c = 'Aún no hay interpretaciones pedagógicas consolidadas.'
mp = c.find(marker_c, start)
if mp == -1: raise SystemExit('ERROR C: marker no encontrado')
end = c.find('`;', mp)
if end == -1: raise SystemExit('ERROR C: cierre no encontrado')
end += 2
ls = c.rfind('\n', 0, start) + 1
le = c.find('\n', end)
if le == -1: le = len(c)
print('Zone C eliminada:', le - ls, 'chars')
c = c[:ls] + c[le:]

# Zone D: <h2>...Interpretaciones consolidadas...</h2> ... <div>${consolidatedHtml}</div>
marker_d = 'Interpretaciones consolidadas'
mp = c.find(marker_d)
if mp == -1: raise SystemExit('ERROR D: marker no encontrado')
h2_start = c.rfind('<h2', 0, mp)
if h2_start == -1: raise SystemExit('ERROR D: <h2 no encontrado')
cons = c.find('${consolidatedHtml}', mp)
if cons == -1: raise SystemExit('ERROR D: ${consolidatedHtml} no encontrado')
end = c.find('</div>', cons)
if end == -1: raise SystemExit('ERROR D: </div> no encontrado')
end += 6
ls = c.rfind('\n', 0, h2_start) + 1
le = c.find('\n', end)
if le == -1: le = len(c)
print('Zone D eliminada:', le - ls, 'chars')
c = c[:ls] + c[le:]

with open(FE, 'w', encoding='utf-8') as f:
    f.write(c)

print('Escrito:', FE)
print('Original:', orig_size, 'bytes')
print('Nuevo:', len(c), 'bytes')
print('OK')

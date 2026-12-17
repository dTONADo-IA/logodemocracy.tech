import json, shutil
from datetime import datetime

def esc(s):
    return s.replace('\\', '\\\\').replace('"', '\\"')

def block(mt_data, meta, is_last=False):
    testId = mt_data['testId']
    title = meta['name']
    dim = meta['dimension']['id']
    inds = ', '.join(f'"{i["id"]}"' for i in meta['indicators'])
    L = []
    L.append('  {\n')
    L.append(f'    id: "{testId}",\n')
    L.append(f'    title: "{esc(title)}",\n')
    L.append(f'    dimension: "{dim}",\n')
    L.append(f'    indicators: [{inds}],\n')
    L.append('    questions: [\n')
    for qi, q in enumerate(mt_data['questions']):
        L.append('      {\n')
        L.append(f'        id: "{q["id"]}",\n')
        L.append(f'        questionId: "{q["questionId"]}",\n')
        L.append(f'        text: "{esc(q["text"])}",\n')
        L.append(f'        question: "{esc(q["question"])}",\n')
        L.append(f'        prompt: "{esc(q["prompt"])}",\n')
        L.append('        options: [\n')
        opts = q['options']
        for oi, opt in enumerate(opts):
            letter = opt['id'].split('-')[-1]
            c = ',' if oi < len(opts) - 1 else ''
            t = esc(opt['text'])
            L.append(f'          {{ value: "{letter}", key: "{letter}", id: "{letter}", label: "{t}", text: "{t}", indicator: "{opt["indicator"]}" }}{c}\n')
        L.append('        ]\n')
        cq = ',' if qi < len(mt_data['questions']) - 1 else ''
        L.append(f'      }}{cq}\n')
    L.append('    ]\n')
    L.append(f'  }}{"" if is_last else ","}\n')
    return ''.join(L)

RF = 'logodemocracy-api/src/services/rf'

with open(f'{RF}/premisa_oculta_1_microtest_1.json') as f: mt4 = json.load(f)
with open(f'{RF}/premisa_oculta_2_microtest_1.json') as f: mt5 = json.load(f)
with open(f'{RF}/premisa_oculta_1_microtest_1_metadata.json') as f: m4 = json.load(f)
with open(f'{RF}/premisa_oculta_2_microtest_1_metadata.json') as f: m5 = json.load(f)

b4 = block(mt4, m4, is_last=False)
b5 = block(mt5, m5, is_last=True)

# --- FRONTEND ---
FE = 'assets/js/rey-filosofo.v1.1.0.js'
shutil.copy2(FE, FE + '.before-mt4-mt5.' + datetime.now().strftime('%Y%m%d_%H%M%S') + '.bak')
print('Backup FE creado')

with open(FE, encoding='utf-8') as f: fe = f.read()

anchor_pos = fe.find('const MT_FINAL_MESSAGE')
if anchor_pos == -1:
    raise SystemExit('ERROR: anchor MT_FINAL_MESSAGE no encontrado')

close_pos = fe.rfind('];', 0, anchor_pos)
if close_pos == -1:
    raise SystemExit('ERROR: cierre ]; no encontrado')

last_brace = fe.rfind('}', 0, close_pos)
if last_brace == -1:
    raise SystemExit('ERROR: último } no encontrado')

if fe[last_brace + 1:last_brace + 2] != ',':
    fe = fe[:last_brace + 1] + ',' + fe[last_brace + 1:]
    print('Coma añadida al último microtest')
else:
    print('Ya tenía coma, no se toca')

close_pos = fe.rfind('];', 0, fe.find('const MT_FINAL_MESSAGE'))
if fe[close_pos - 1] == '\n':
    fe = fe[:close_pos] + b4 + b5 + fe[close_pos:]
else:
    fe = fe[:close_pos] + '\n' + b4 + b5 + fe[close_pos:]

with open(FE, 'w', encoding='utf-8') as f: f.write(fe)
print('FE escrito. Nuevo tamaño:', len(fe))

# --- SERVICE ---
SVC = 'assets/js/platform/services/LearningProfileService.js'
shutil.copy2(SVC, SVC + '.before-mt4-mt5.' + datetime.now().strftime('%Y%m%d_%H%M%S') + '.bak')
print('Backup SVC creado')

with open(SVC, encoding='utf-8') as f: svc = f.read()

anchor2 = '    ejemplos: {\n'
n = svc.count(anchor2)
if n != 1:
    raise SystemExit(f'ERROR: anchor ejemplos encontrado {n} veces')

new_entries = """    premisa_oculta_1: {
      title: 'Premisa oculta 1',
      deterministic: true
    },

    premisa_oculta_2: {
      title: 'Premisa oculta 2',
      deterministic: true
    },

"""
svc = svc.replace(anchor2, new_entries + anchor2)

with open(SVC, 'w', encoding='utf-8') as f: f.write(svc)
print('SVC escrito. Nuevo tamaño:', len(svc))
print('OK')

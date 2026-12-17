import json
import shutil
from datetime import datetime

FRONTEND = 'assets/js/rey-filosofo.v1.1.0.js'
NEW_FILE = 'assets/js/rey-filosofo.v1.1.0.new.js'
RF = 'logodemocracy-api/src/services/rf'

def load_metadata(testId):
    with open(f'{RF}/{testId}_microtest_1_metadata.json') as f:
        return json.load(f)

def escape_js_string(s):
    return s.replace('\\', '\\\\').replace('"', '\\"')

def json_to_frontend_block(mt_data, meta, is_last=False):
    testId = mt_data['testId']
    title = meta['name']
    dimension_id = meta['dimension']['id']
    indicators = [i['id'] for i in meta['indicators']]

    L = []
    L.append('  {\n')
    L.append(f'    id: "{testId}",\n')
    L.append(f'    title: "{escape_js_string(title)}",\n')
    L.append(f'    dimension: "{dimension_id}",\n')
    inds_str = ', '.join(f'"{i}"' for i in indicators)
    L.append(f'    indicators: [{inds_str}],\n')
    L.append('    questions: [\n')

    for qi, q in enumerate(mt_data['questions']):
        L.append('      {\n')
        L.append(f'        id: "{q["id"]}",\n')
        L.append(f'        questionId: "{q["questionId"]}",\n')
        L.append(f'        text: "{escape_js_string(q["text"])}",\n')
        L.append(f'        question: "{escape_js_string(q["question"])}",\n')
        L.append(f'        prompt: "{escape_js_string(q["prompt"])}",\n')
        L.append('        options: [\n')
        opts = q['options']
        for oi, opt in enumerate(opts):
            letter = opt['id'].split('-')[-1]
            comma = ',' if oi < len(opts) - 1 else ''
            text_esc = escape_js_string(opt['text'])
            L.append(f'          {{ value: "{letter}", key: "{letter}", id: "{letter}", label: "{text_esc}", text: "{text_esc}", indicator: "{opt["indicator"]}" }}{comma}\n')
        L.append('        ]\n')
        comma_q = ',' if qi < len(mt_data['questions']) - 1 else ''
        L.append(f'      }}{comma_q}\n')

    L.append('    ]\n')
    L.append(f'  }}{"" if is_last else ","}\n')
    return ''.join(L)

ts = datetime.now().strftime('%Y%m%d_%H%M%S')
backup = f'{FRONTEND}.before-iteration-b.{ts}.bak'
shutil.copy2(FRONTEND, backup)
print(f'Backup: {backup}')

with open(FRONTEND, 'r', encoding='utf-8') as f:
    lines = f.readlines()

if lines[146].strip() != '},':
    print(f'ERROR: línea 147 inesperada: {lines[146]!r}')
    raise SystemExit(1)
if lines[1011].strip() != '];':
    print(f'ERROR: línea 1012 inesperada: {lines[1011]!r}')
    raise SystemExit(1)

with open(f'{RF}/reconstruccion_function_1_microtest_1.json') as f:
    mt2 = json.load(f)
with open(f'{RF}/reconstruccion_function_2_microtest_1.json') as f:
    mt3 = json.load(f)

mt2_meta = load_metadata('reconstruccion_function_1')
mt3_meta = load_metadata('reconstruccion_function_2')

mt2_block = json_to_frontend_block(mt2, mt2_meta, is_last=False)
mt3_block = json_to_frontend_block(mt3, mt3_meta, is_last=True)

new_lines = lines[:147] + [mt2_block, mt3_block] + lines[1011:]
new_content = ''.join(new_lines)

old_counter = '${completedTests.length} / 10'
new_counter = '${completedTests.length} / ${MICROTESTS.length}'
if old_counter in new_content:
    new_content = new_content.replace(old_counter, new_counter)
    print('Contador actualizado a dinámico')
else:
    print('ADVERTENCIA: no se encontró el contador "/ 10"')

with open(NEW_FILE, 'w', encoding='utf-8') as f:
    f.write(new_content)

print(f'Escrito: {NEW_FILE}')
print(f'Original: {len(lines)} líneas')
print(f'Nuevo:    {len(new_content.splitlines())} líneas')

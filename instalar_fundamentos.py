#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
instalar_fundamentos.py - Separa los fundamentos del Modelo en su propia carpeta.

  python3 instalar_fundamentos.py --plan      muestra que haria (no cambia nada)
  python3 instalar_fundamentos.py --aplicar   aplica (copia de seguridad en .backup_fundamentos/)
  python3 instalar_fundamentos.py --undo      deshace todo

Biblioteca "Logodemocracia":
  Carpeta "El Modelo" (diseno):   1 El modelo de LogoDemocracia, 2 Mas alla de una persona un voto,
                                  3 Votacion Cuadratica, 4 Gobernanza Constitucional, 5 Incentivos y Anti-Captura.
  Carpeta "Fundamentos del Modelo": 1 Voluntad colectiva, 2 La Hipotesis del Relato, 3 La Hipotesis del nivel de atencion.
Mueve las entradas del arbol, renumera los titulos y sincroniza titulo y carpeta en la cabecera de cada archivo.
No cambia ningun texto. Funciona antes o despues de instalar_voluntad.py e instalar_relato.py.
"""
import json, os, re, shutil, sys

BACKUP = '.backup_fundamentos'
LIB = 'Logodemocracia'
DESIGN = 'El Modelo'
FOUND = 'Fundamentos del Modelo'
FOUND_ORDER = ['voluntad-colectiva', '04-la-hipotesis-del-relato', 'nivel-de-atencion']      # orden dentro de Fundamentos
DESIGN_ORDER = ['01-El-Modelo', '02-Mas-Alla-De-Una-Persona-Un-Voto', '03-votacion-cuadratica',
                '05-Gobernanza-Constitucional', '06-Incentivos-Anti-Captura']                # orden dentro de El Modelo

def orig_of(fn):
    return re.sub(r'-parte-\d+(?=\.md$)', '', fn)[:-3]

def roots():
    return [r for r in ('public/pages/academy', 'pages/academy') if os.path.exists(os.path.join(r, 'data', 'tree.json'))]

def set_fm(s, key, value):
    m = re.match(r'\A---[ \t]*\n(.*?)\n---[ \t]*\n', s, re.S)
    if not m: return s
    fm = m.group(1)
    line = '%s: "%s"' % (key, value.replace('"', '\\"'))
    if re.search(r'^%s:.*$' % key, fm, re.M): fm2 = re.sub(r'^%s:.*$' % key, lambda _m: line, fm, count=1, flags=re.M)
    else: fm2 = fm + '\n' + line
    return '---\n' + fm2 + '\n---\n' + s[m.end():]

def plan(root):
    tp = os.path.join(root, 'data', 'tree.json'); cdir = os.path.join(root, 'content')
    tree = json.load(open(tp, encoding='utf-8'))
    ours = [e for e in tree if e['library'] == LIB and orig_of(e['file']) in FOUND_ORDER + DESIGN_ORDER]
    stems = {orig_of(e['file']) for e in ours}
    missing = [s for s in FOUND_ORDER + DESIGN_ORDER if s not in stems]
    if missing: raise SystemExit('ERROR: faltan en el arbol de %s: %s' % (root, ', '.join(missing)))
    rest = [e for e in tree if e not in ours]
    def key(order): return lambda e: (order.index(orig_of(e['file'])), e.get('order', 0), e['file'])
    design = sorted([e for e in ours if orig_of(e['file']) in DESIGN_ORDER], key=key(DESIGN_ORDER))
    found = sorted([e for e in ours if orig_of(e['file']) in FOUND_ORDER], key=key(FOUND_ORDER))
    for folder, group, order in ((DESIGN, design, DESIGN_ORDER), (FOUND, found, FOUND_ORDER)):
        for i, e in enumerate(group, 1):
            e['folder'] = folder; e['order'] = i
            n = order.index(orig_of(e['file'])) + 1
            e['title'] = re.sub(r'^\s*\d+\.\s*', '%d. ' % n, e['title']) if re.match(r'^\s*\d+\.\s', e['title']) else e['title']
    # posicion: donde estaba la primera entrada de la biblioteca Logodemocracia/El Modelo
    idx = min(tree.index(e) for e in ours)
    new_tree = [e for e in rest[:idx]] + design + found + [e for e in rest[idx:]]
    writes = {}
    for e in design + found:
        p = os.path.join(cdir, e['file'])
        if not os.path.exists(p): raise SystemExit('ERROR: no existe %s' % p)
        s = open(p, encoding='utf-8').read(); s2 = set_fm(set_fm(s, 'title', e['title']), 'folder', e['folder'])
        if s2 != s: writes[p] = s2
    return tp, tree, new_tree, writes, design, found

def main():
    a = sys.argv[1:]; man = os.path.join(BACKUP, 'manifest.json')
    if '--undo' in a:
        if not os.path.exists(man): print('No hay copia de seguridad.'); return 1
        info = json.load(open(man))
        for x in info: shutil.copy2(os.path.join(BACKUP, 'files', x), x)
        shutil.rmtree(BACKUP); print('Deshecho (%d archivos).' % len(info)); return 0
    rs = roots()
    if not rs: print('ERROR: ejecuta esto en la carpeta del proyecto.'); return 1
    if '--aplicar' in a and os.path.exists(man): print('Ya hay una copia de seguridad (%s). Haz --undo primero.' % BACKUP); return 1
    saved = []
    for r in rs:
        tp, old, new, writes, design, found = plan(r)
        print('%s:' % r)
        for folder, grp in ((DESIGN, design), (FOUND, found)):
            print('  Carpeta "%s"' % folder)
            for e in grp: print('    %d  %s' % (e['order'], e['title']))
        print('  Archivos de contenido a sincronizar: %d' % len(writes))
        if '--aplicar' in a:
            for p in [tp] + list(writes):
                d = os.path.join(BACKUP, 'files', p); os.makedirs(os.path.dirname(d), exist_ok=True); shutil.copy2(p, d); saved.append(p)
            json.dump(new, open(tp, 'w', encoding='utf-8'), ensure_ascii=False, indent=2); open(tp, 'a').write('\n')
            for p, s in writes.items(): open(p, 'w', encoding='utf-8', newline='').write(s)
    if '--aplicar' in a: json.dump(saved, open(man, 'w'), indent=1); print('Listo. Deshacer: python3 instalar_fundamentos.py --undo')
    else: print('No se cambio nada. Para aplicar: python3 instalar_fundamentos.py --aplicar')
    return 0
sys.exit(main())

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
instalar_joe_pino_sin_carpeta.py - Quita la carpeta "Ideas que valen la pena": sus documentos quedan directamente en la biblioteca "Joe Pino".

  python3 instalar_joe_pino_sin_carpeta.py --plan      muestra que haria (no cambia nada)
  python3 instalar_joe_pino_sin_carpeta.py --aplicar   aplica (copia de seguridad en .backup_joe_pino/)
  python3 instalar_joe_pino_sin_carpeta.py --undo      deshace todo
"""
import json, os, re, shutil, sys
BACKUP = '.backup_joe_pino'; LIB = 'Joe Pino'; FOLDER = 'Ideas que valen la pena'

def roots():
    return [r for r in ('public/pages/academy', 'pages/academy') if os.path.exists(os.path.join(r, 'data', 'tree.json'))]

def plan(r):
    tp = os.path.join(r, 'data', 'tree.json'); tree = json.load(open(tp, encoding='utf-8')); w = {}
    for e in tree:
        if e['library'] == LIB and e['folder'] == FOLDER:
            e['folder'] = ''
            p = os.path.join(r, 'content', e['file'])
            if os.path.exists(p):
                s = open(p, encoding='utf-8').read()
                s2 = re.sub(r'^folder:.*$', 'folder: ""', s, count=1, flags=re.M)
                if s2 != s: w[p] = s2
    return tp, tree, w

def main():
    a = sys.argv[1:]; man = os.path.join(BACKUP, 'manifest.json')
    if '--undo' in a:
        if not os.path.exists(man): print('No hay copia de seguridad.'); return 1
        info = json.load(open(man)); [shutil.copy2(os.path.join(BACKUP, 'files', x), x) for x in info]
        shutil.rmtree(BACKUP); print('Deshecho (%d archivos).' % len(info)); return 0
    rs = roots()
    if not rs: print('ERROR: ejecuta esto en la carpeta del proyecto.'); return 1
    apply = '--aplicar' in a; saved = []
    for r in rs:
        tp, tree, w = plan(r); n = sum(1 for e in tree if e['library'] == LIB and e['folder'] == '')
        print('%s: %d documentos de "%s" quedan sin carpeta (%d archivos a escribir).' % (r, n, LIB, len(w) + 1))
        if apply:
            for p in [tp] + list(w):
                d = os.path.join(BACKUP, 'files', p); os.makedirs(os.path.dirname(d), exist_ok=True); shutil.copy2(p, d); saved.append(p)
            for p, s in w.items(): open(p, 'w', encoding='utf-8', newline='').write(s)
            json.dump(tree, open(tp, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    if apply: json.dump(saved, open(man, 'w'), indent=1); print('Listo. Deshacer: python3 instalar_joe_pino_sin_carpeta.py --undo')
    else: print('No se cambio nada. Para aplicar: python3 instalar_joe_pino_sin_carpeta.py --aplicar')
    return 0
sys.exit(main())

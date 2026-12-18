#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
instalar_mover_deporte.py - Elimina la biblioteca "Joe Pino" y mueve el ensayo
"Deporte, Voluntad Colectiva y Geopolitica" a Logodemocracia > Fundamentos del Modelo.

  python3 instalar_mover_deporte.py --plan      muestra que haria (no cambia nada)
  python3 instalar_mover_deporte.py --aplicar   aplica (copia de seguridad en .backup_mover_deporte/)
  python3 instalar_mover_deporte.py --undo      deshace todo

Que hace:
  1. Los documentos "Deporte, Voluntad Colectiva y Geopolitica" pasan a Logodemocracia > Fundamentos del Modelo (al final, numerados 4).
  2. Se borra el documento de presentacion de Joe Pino ("Que sera Joe Pino...") y la biblioteca desaparece.
  3. En la Introduccion se corrige la frase "Hoy hay cuatro" bibliotecas -> "tres" (solo si encuentra el texto exacto).
"""
import json, os, re, shutil, sys
BACKUP = '.backup_mover_deporte'
NEW_LIB, NEW_FOLDER, NEW_NUM = 'Logodemocracia', 'Fundamentos del Modelo', '4'
OLD_LIB = 'Joe Pino'

def roots():
    return [r for r in ('public/pages/academy', 'pages/academy') if os.path.exists(os.path.join(r, 'data', 'tree.json'))]

def split_fm(s):
    m = re.match(r'^---\n(.*?)\n---\n?', s, re.S)
    return (m.group(0), m.group(1)) if m else ('', '')

def set_line(fm, key, val):
    line = '%s: "%s"' % (key, val)
    if re.search(r'^%s:.*$' % key, fm, re.M): return re.sub(r'^%s:.*$' % key, lambda m: line, fm, count=1, flags=re.M)
    return fm + '\n' + line

def drop_tag(fm, tag):
    return re.sub(r'^\s*-\s*%s\s*$\n?' % re.escape(tag), '', fm, flags=re.M)

def plan(r):
    tp = os.path.join(r, 'data', 'tree.json'); tree = json.load(open(tp, encoding='utf-8'))
    writes, deletes, notes = {}, [], []
    moved = [e for e in tree if e['library'] == OLD_LIB and e['file'].startswith('deporte')]
    gone = [e for e in tree if e['library'] == OLD_LIB and not e['file'].startswith('deporte')]
    rest = [e for e in tree if e not in gone]
    base = max([e['order'] for e in rest if e['library'] == NEW_LIB and e['folder'] == NEW_FOLDER] + [0])
    for i, e in enumerate(sorted(moved, key=lambda x: x['order']), 1):
        e['library'], e['folder'] = NEW_LIB, NEW_FOLDER
        e['title'] = re.sub(r'^\d+\.\s*', NEW_NUM + '. ', e['title']); e['order'] = base + i
        e['tags'] = [t for t in e.get('tags', []) if t != 'joe-pino']
        p = os.path.join(r, 'content', e['file'])
        if os.path.exists(p):
            s = open(p, encoding='utf-8').read(); head, fm = split_fm(s)
            if head:
                fm2 = set_line(set_line(set_line(fm, 'library', NEW_LIB), 'folder', NEW_FOLDER), 'title', e['title']); fm2 = drop_tag(fm2, 'joe-pino')
                writes[p] = '---\n' + fm2 + '\n---\n' + s[len(head):].lstrip('\n') if False else s.replace(head, '---\n' + fm2 + '\n---\n', 1)
    for e in gone:
        p = os.path.join(r, 'content', e['file'])
        if os.path.exists(p): deletes.append(p)
    # huerfanos: documentos sueltos de Joe Pino que no esten en el arbol
    jp = os.path.join(r, 'content', 'joe-pino.md')
    if os.path.exists(jp) and jp not in deletes: deletes.append(jp)
    ip = os.path.join(r, 'content', 'intro.md')
    if os.path.exists(ip):
        s = open(ip, encoding='utf-8').read(); s2 = s
        s2 = s2.replace('Hoy hay cuatro:', 'Hoy hay tres:')
        s2 = re.sub(r'(\*Todo Ciudadano Sabe\* \([^)]*\)), (\*Alfabetizaci)', r'\1 y \2', s2)
        s2 = re.sub(r' y \*Joe Pino\* \([^)]*\)\.', '.', s2)
        s2 = re.sub(r'(\*Alfabetizaci[^.]*?)\) y \*Joe Pino\*[^.]*\.', r'\1).', s2)
        if s2 != s: writes[ip] = s2
        elif 'Joe Pino' in s: notes.append('AVISO: intro.md menciona Joe Pino pero no pude corregirlo solo.')
    for p in (os.path.join(r, 'content', 'la-academia.md'), os.path.join(r, 'content', 'la-academia-parte-2.md')):
        if os.path.exists(p) and 'Joe Pino' in open(p, encoding='utf-8').read():
            notes.append('Aviso: %s aun menciona Joe Pino; el documento nuevo de la Academia lo reemplaza (siguiente entrega).' % os.path.basename(p))
    # renumerar por (biblioteca, carpeta)
    g = {}
    for e in rest: g.setdefault((e['library'], e['folder']), []).append(e)
    for k, v in g.items():
        for i, e in enumerate(sorted(v, key=lambda x: x['order']), 1): e['order'] = i
    return tp, rest, writes, deletes, notes, len(moved), len(gone)

def main():
    a = sys.argv[1:]; man = os.path.join(BACKUP, 'manifest.json')
    if '--undo' in a:
        if not os.path.exists(man): print('No hay copia de seguridad.'); return 1
        info = json.load(open(man))
        for x in info: shutil.copy2(os.path.join(BACKUP, 'files', x), x)
        shutil.rmtree(BACKUP); print('Deshecho (%d archivos restaurados).' % len(info)); return 0
    rs = roots()
    if not rs: print('ERROR: ejecuta esto en la carpeta del proyecto (~/logodemocracy_tech).'); return 1
    if '--aplicar' in a and os.path.exists(man): print('Ya hay una copia de seguridad previa. Deshaz primero con --undo.'); return 1
    apply = '--aplicar' in a; saved = []
    for r in rs:
        tp, tree, w, d, notes, nm, ng = plan(r)
        print('%s: %d documentos de deporte pasan a %s > %s; se eliminan %d de la biblioteca %s.' % (r, nm, NEW_LIB, NEW_FOLDER, ng, OLD_LIB))
        for p in sorted(w): print('   escribe', p)
        for p in d: print('   borra  ', p)
        for n in notes: print('  ', n)
        if apply:
            for p in [tp] + list(w) + d:
                dst = os.path.join(BACKUP, 'files', p); os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy2(p, dst); saved.append(p)
            for p, s in w.items(): open(p, 'w', encoding='utf-8', newline='').write(s)
            for p in d: os.remove(p)
            json.dump(tree, open(tp, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    if apply: json.dump(saved, open(man, 'w'), indent=1); print('Listo. Deshacer: python3 instalar_mover_deporte.py --undo')
    else: print('No se cambio nada. Para aplicar: python3 instalar_mover_deporte.py --aplicar')
    return 0
sys.exit(main())

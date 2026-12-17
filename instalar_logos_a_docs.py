#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
instalar_logos_a_docs.py - Saca logos.md (especificacion funcional para desarrolladores) del sitio publico y lo guarda en docs/.

  python3 instalar_logos_a_docs.py --plan      muestra que haria (no cambia nada)
  python3 instalar_logos_a_docs.py --aplicar   aplica (copia de seguridad en .backup_logos_docs/)
  python3 instalar_logos_a_docs.py --undo      deshace todo

Mueve public/pages/academy/content/logos.md (y su copia pages/academy/content/logos.md) a docs/LOGOS_ESPECIFICACION_FUNCIONAL.md,
carpeta que app.js ya bloquea y que no se sirve en la web. El contenido no se modifica. No toca el arbol: logos.md no estaba en el.
El texto para el lector sigue siendo "¿Qué es LOGOS y cuál es su función?" en la Academia.
"""
import json, os, shutil, sys
BACKUP = '.backup_logos_docs'
SRCS = ['public/pages/academy/content/logos.md', 'pages/academy/content/logos.md']
DST = 'docs/LOGOS_ESPECIFICACION_FUNCIONAL.md'

def main():
    a = sys.argv[1:]; man = os.path.join(BACKUP, 'manifest.json')
    if '--undo' in a:
        if not os.path.exists(man): print('No hay copia de seguridad.'); return 1
        info = json.load(open(man)); n = 0
        for rel in info['restore']:
            shutil.copy2(os.path.join(BACKUP, 'files', rel), rel); n += 1
        if info['created'] and os.path.exists(info['created']): os.remove(info['created']); n += 1
        shutil.rmtree(BACKUP); print('Deshecho (%d archivos).' % n); return 0
    found = [s for s in SRCS if os.path.exists(s)]
    if not found: print('ERROR: no encuentro logos.md (quizas ya se movio). Ejecuta esto en la carpeta del proyecto.'); return 1
    print('Se mueve: %s  ->  %s' % (', '.join(found), DST))
    if '--aplicar' not in a:
        print('No se cambio nada. Para aplicar: python3 instalar_logos_a_docs.py --aplicar'); return 0
    if os.path.exists(DST): print('ERROR: %s ya existe; no lo sobrescribo.' % DST); return 1
    for s in found:
        d = os.path.join(BACKUP, 'files', s); os.makedirs(os.path.dirname(d), exist_ok=True); shutil.copy2(s, d)
    os.makedirs('docs', exist_ok=True); shutil.copy2(found[0], DST)
    for s in found: os.remove(s)
    json.dump({'restore': found, 'created': DST}, open(man, 'w'), indent=1)
    print('Listo. logos.md ya no se sirve en la web. Deshacer: python3 instalar_logos_a_docs.py --undo'); return 0
sys.exit(main())

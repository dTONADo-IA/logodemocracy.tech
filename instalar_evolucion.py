#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
instalar_evolucion.py - Revisa "Evolucion, aprendizaje y cambio" y lo divide en 2 partes de ~4-5 min.

  python3 instalar_evolucion.py --plan      muestra que haria (no cambia nada)
  python3 instalar_evolucion.py --aplicar   aplica (copia de seguridad en .backup_evolucion/)
  python3 instalar_evolucion.py --undo      deshace todo

Agrega los niveles de aprendizaje de Bateson (0, I, II, III), Darwin y Mind and Nature, reemplaza las Conexiones
inexistentes (Incertidumbre, Memoria y olvido) y agrega Referencias.
"""
import json, math, os, re

LIMIT = 1150          # ~5 minutos a 230 palabras por minuto (tamano objetivo de cada parte)
SPLIT_ABOVE = 1300    # un documento solo se divide si pasa de ~5,6 min (no se parte algo que apenas se pasa)
WPM = 230
SKIP_SPLIT = {'logos.md'}                       # especificacion interna: no se toca
PASTED = {'crear-con-ia.md', 'desarrollo-con-un-equipo-de-inteligencias-artificiales.md', 'herramientas-de-desarrollo.md'}

def words(t): return len(re.findall(r'\w+', t))

def split_fm(s):
    m = re.match(r'^---\n(.*?)\n---\n?', s, re.S)
    return (m.group(0), m.group(1), s[m.end():]) if m else ('', '', s)

# ---------- bloques de codigo (CommonMark) ----------
def scan_fences(lines):
    blocks, i, n = [], 0, len(lines)
    while i < n:
        m = re.match(r'^( {0,3})(`{3,}|~{3,})(.*)$', lines[i])
        if m and not (m.group(2)[0] == '`' and '`' in m.group(3)):
            ch, ln = m.group(2)[0], len(m.group(2)); j = i + 1; end = None
            while j < n:
                c = re.match(r'^ {0,3}(`{3,}|~{3,})\s*$', lines[j])
                if c and c.group(1)[0] == ch and len(c.group(1)) >= ln: end = j; break
                j += 1
            blocks.append((i, end, m.group(3).strip()))
            i = (end + 1) if end is not None else n
        else: i += 1
    return blocks

def code_mask(lines):
    mask = [False] * len(lines)
    for a, b, _ in scan_fences(lines):
        for k in range(a, (b if b is not None else len(lines) - 1) + 1): mask[k] = True
    return mask

# ---------- correcciones mecanicas ----------
BOX = re.compile(r'[\u2500-\u257f]')
CONN = re.compile(r'^[\s\u2500-\u257f\u2193\u25bc\u2191\u25b2\u2192\u25ba\u2190\u25c4]+$')
MDLINE = re.compile(r'^\s*([-*+>#]\s|\d+[.)]\s|---+\s*$|\|)')

def wrap_diagrams(lines):
    """encierra en ```text los dibujos de texto (cajas ┌─┐, conectores │ ▼) que estan fuera de un bloque de codigo"""
    mask = code_mask(lines); n = len(lines); out = []; i = 0; count = 0
    while i < n:
        if mask[i] or not lines[i].strip() or MDLINE.match(lines[i]):
            out.append(lines[i]); i += 1; continue
        j = i
        while j < n and not mask[j] and lines[j].strip() and not MDLINE.match(lines[j]): j += 1
        run = lines[i:j]
        conn = sum(1 for l in run if CONN.match(l) and re.search(r'[\u2500-\u257f\u2193\u25bc\u2191\u25b2]', l))
        if len(run) >= 3 and conn >= 2 or (len(run) >= 3 and sum(1 for l in run if BOX.search(l)) >= 3):
            if out and out[-1].strip(): out.append('')
            out.append('```text'); out += run; out.append('```'); count += 1
            if j < n and lines[j].strip(): out.append('')
        else: out += run
        i = j
    return out, count

WRAP_OPEN = re.compile(r'^\s*<div align="justify">\s*$')
WRAP_CLOSE = re.compile(r'^\s*</div>\s*$')

def fix_body(body, name):
    """devuelve (cuerpo, envuelto, notas, banderas)"""
    notes, flags = [], []
    lines = body.split('\n')
    wrapped = any(WRAP_OPEN.match(l) for l in lines)
    nopen = sum(1 for l in lines if WRAP_OPEN.match(l)); nclose = sum(1 for l in lines if WRAP_CLOSE.match(l))
    if wrapped or nclose:
        lines = [l for l in lines if not (WRAP_OPEN.match(l) or WRAP_CLOSE.match(l))]
        if nopen != nclose: notes.append('etiquetas <div> desbalanceadas (%d abren, %d cierran): normalizadas' % (nopen, nclose))
    # fence suelta al final (abre y no cierra, sin contenido real despues)
    for a, b, info in scan_fences(lines):
        if b is None:
            rest = [l.strip() for l in lines[a + 1:]]
            if all(r in ('', '---') for r in rest) and not info:
                del lines[a]; notes.append('bloque ``` suelto al final eliminado (linea %d)' % (a + 1))
            else:
                flags.append('bloque de codigo sin cerrar (linea %d) que se traga el resto del documento' % (a + 1))
            break
    lines, nd = wrap_diagrams(lines)
    if nd: notes.append('%d diagrama(s) de lineas (┌─┐) encerrado(s) en bloque de codigo para que no se deformen' % nd)
    return '\n'.join(lines).strip('\n') + '\n', wrapped, notes, flags

# ---------- secciones y division ----------
def heading_positions(lines, level):
    mask = code_mask(lines); pat = re.compile(r'^%s (.+?)\s*$' % ('#' * level))
    return [(i, pat.match(l).group(1)) for i, l in enumerate(lines) if not mask[i] and pat.match(l)]

def make_units(body):
    lines = body.split('\n')
    h2 = heading_positions(lines, 2)
    cuts = [0] + [i for i, _ in h2]
    units = []
    for k, st in enumerate(cuts):
        en = cuts[k + 1] if k + 1 < len(cuts) else len(lines)
        if en <= st: continue
        title = h2[k - 1][1] if k > 0 else None
        units.append({'title': title, 'lines': lines[st:en]})
    out = []
    for u in units:
        txt = '\n'.join(u['lines'])
        if words(txt) > LIMIT:
            h3 = heading_positions(u['lines'], 3)
            if h3:
                cs = [0] + [i for i, _ in h3]
                for k, st in enumerate(cs):
                    en = cs[k + 1] if k + 1 < len(cs) else len(u['lines'])
                    if en > st: out.append({'title': u['title'] if k == 0 else h3[k - 1][1], 'lines': u['lines'][st:en]})
                continue
        out.append(u)
    for u in out: u['w'] = words('\n'.join(u['lines']))
    return out

def best_partition(ws, k):
    n = len(ws); INF = float('inf')
    pre = [0]
    for w in ws: pre.append(pre[-1] + w)
    dp = [[INF] * (n + 1) for _ in range(k + 1)]; cut = [[0] * (n + 1) for _ in range(k + 1)]
    dp[0][0] = 0
    for j in range(1, k + 1):
        for i in range(j, n + 1):
            for p in range(j - 1, i):
                v = max(dp[j - 1][p], pre[i] - pre[p])
                if v < dp[j][i]: dp[j][i], cut[j][i] = v, p
    parts, i = [], n
    for j in range(k, 0, -1):
        p = cut[j][i]; parts.append((p, i)); i = p
    return list(reversed(parts)), dp[k][n]

def plan_parts(body):
    units = make_units(body)
    total = sum(u['w'] for u in units)
    if total <= SPLIT_ABOVE: return None, total, []
    if len(units) < 2: return None, total, ['una sola seccion de %d palabras: no se puede dividir sin reescribir' % total]
    ws = [u['w'] for u in units]
    k = max(2, math.ceil(total / LIMIT)); best = None
    for kk in range(k, min(len(units), k + 3) + 1):
        parts, mx = best_partition(ws, kk)
        if best is None or mx < best[1] * 0.9 or (mx <= LIMIT and best[1] > LIMIT): best = (parts, mx)
        if mx <= LIMIT: best = (parts, mx); break
    parts, mx = best
    flags = []
    out = []
    for a, b in parts:
        ulist = units[a:b]
        out.append({'units': ulist, 'w': sum(u['w'] for u in ulist)})
    for p in out:
        if p['w'] > LIMIT * 1.1:
            big = max(p['units'], key=lambda u: u['w'])
            flags.append('parte de %d palabras (seccion "%s" de %d): queda sobre 5 min' % (p['w'], (big['title'] or 'introduccion')[:40], big['w']))
    return out, total, flags

def clean_num(t): return re.sub(r'^\s*\d+(\.\d+)*[.)]?\s*', '', t).strip()

def render_part(i, k, p, base_title, fm_block, wrapped, titles):
    lines = []
    for u in p['units']: lines += u['lines']
    txt = '\n'.join(lines).strip('\n')
    head = ''
    if i > 1:
        head = '# %s — parte %d de %d\n\n*Viene de: «%s».*\n\n' % (clean_num(base_title), i, k, titles[i - 2])
    foot = ('\n\n*Continúa en: «%s».*' % titles[i]) if i < k else ''
    body = head + txt + foot + '\n'
    if wrapped: body = '<div align="justify">\n\n' + body + '\n</div>\n'
    return fm_block + body

def part_label(p):
    for u in p['units']:
        if u['title']: return clean_num(u['title'])
    return 'introducción'

def set_title(fm_text, new_title):
    new = 'title: "%s"' % new_title.replace('"', '\\"')
    if re.search(r'^title:.*$', fm_text, re.M): return re.sub(r'^title:.*$', lambda m: new, fm_text, count=1, flags=re.M)
    return fm_text + '\n' + new

# ---------- revisor ----------
def lint_doc(name, s):
    fm_all, fm, body = split_fm(s)
    L = body.split('\n'); res = {'name': name, 'words': words(body), 'issues': [], 'warn': []}
    res['min'] = round(res['words'] / WPM, 1)
    blocks = scan_fences(L)
    for a, b, info in blocks:
        if b is None:
            inner = words('\n'.join(L[a + 1:]))
            res['issues'].append('bloque de codigo sin cerrar en linea %d (%d%% del texto queda como codigo)' % (a + 1, 100 * inner // max(words(body), 1)))
    nopen = sum(1 for l in L if WRAP_OPEN.match(l)); nclose = sum(1 for l in L if WRAP_CLOSE.match(l))
    if nopen != nclose: res['issues'].append('<div> desbalanceados (%d abren, %d cierran)' % (nopen, nclose))
    mask = code_mask(L)
    # "muro de texto": tramos de 3 o mas lineas de prosa seguidas, sin linea en blanco
    prose = lambda i: (not mask[i]) and L[i].strip() and not re.match(r'^\s*([-*+>|#]|\d+[.)]|---|\$\$|<)', L[i])
    wall = tl = i = 0
    while i < len(L):
        if prose(i):
            j = i
            while j < len(L) and prose(j): j += 1
            tl += j - i
            if j - i >= 3: wall += j - i
            i = j
        else: i += 1
    if tl and wall / tl > 0.35: res['issues'].append('parrafos pegados (%d%% de la prosa en tramos de 3+ lineas sin linea en blanco): se ve como un muro de texto' % (100 * wall // tl))
    if not heading_positions(L, 2) and res['words'] > 600: res['warn'].append('sin encabezados ## : no se puede dividir ni navegar')
    mk = code_mask(L)
    if any(BOX.search(l) and not mk[i] for i, l in enumerate(L)): res['issues'].append('dibujo con caracteres de linea fuera de un bloque de codigo (se deforma)')
    if '[[' in body: res['issues'].append('enlaces [[...]] sin resolver')
    if re.search(r'^\s*<(?!/?div\b)[a-zA-Z][^>]*>', '\n'.join(l for i, l in enumerate(L) if not mask[i]), re.M): res['warn'].append('HTML suelto en el texto')
    nonmath = '\n'.join(l for i, l in enumerate(L) if not mask[i])
    if nonmath.count('$$') % 2: res['issues'].append('formula $$ sin cerrar')
    if res['words'] > SPLIT_ABOVE: res['warn'].append('supera 5 min de lectura (%s min)' % res['min'])
    return res

# ---------- plan completo ----------
def build_plan(root):
    """root = carpeta pages/academy. Devuelve dict con archivos nuevos/cambiados, tree nuevo y resumen."""
    tree = json.load(open(os.path.join(root, 'data', 'tree.json'), encoding='utf-8'))
    byfile = {t['file']: t for t in tree}
    writes, summary, newtree = {}, [], []
    for t in tree:
        name = t['file']; path = os.path.join(root, 'content', name)
        if not os.path.exists(path): newtree.append(t); summary.append((name, 'sin archivo en content/ (se deja igual)')); continue
        s = open(path, encoding='utf-8').read(); fm_all, fm, body = split_fm(s)
        nb, wrapped, notes, flags = fix_body(body, name)
        info = list(notes) + ['ATENCION: ' + f for f in flags]
        parts = None; total = words(nb)
        if name not in SKIP_SPLIT and name not in PASTED and not flags:
            parts, total, pf = plan_parts(nb); info += ['ATENCION: ' + f for f in pf]
        elif name in PASTED: info.append('PENDIENTE: reformatear a mano (texto pegado sin encabezados); luego se divide')
        if parts:
            k = len(parts); labels = [part_label(p) for p in parts]
            titles = [('%s (%d/%d)' % (t['title'], i + 1, k)) for i in range(k)]
            for i, p in enumerate(parts, 1):
                fn = name if i == 1 else re.sub(r'\.md$', '', name) + '-parte-%d.md' % i
                fm_i = fm_all
                if fm_all: fm_i = fm_all.replace(fm, set_title(fm, titles[i - 1]), 1)
                writes[fn] = render_part(i, k, p, t['title'], fm_i, wrapped, [titles[x] for x in range(k)]) if True else ''
                e = dict(t); e['file'] = fn; e['title'] = titles[i - 1]; e['_part'] = (i, k); e['_words'] = p['w']; e['_orig'] = name; newtree.append(e)
            info.append('se divide en %d partes: %s' % (k, ' | '.join('%d pal. «%s»' % (p['w'], labels[i][:34]) for i, p in enumerate(parts))))
        else:
            if nb != body and not flags and name not in PASTED:
                writes[name] = fm_all + ('<div align="justify">\n\n' + nb + '\n</div>\n' if wrapped else nb)
            e = dict(t); e['_words'] = total; e['_orig'] = name; newtree.append(e)
        summary.append((name, info))
    # orden unico por carpeta; el numero del titulo es el del documento original (las partes lo comparten)
    groups = {}
    for e in newtree: groups.setdefault((e['library'], e['folder']), []).append(e)
    for g in groups.values():
        numbered = all(re.match(r'^\s*\d+\.\s', e['title']) for e in g)
        num = 0; last = None
        for i, e in enumerate(g, 1):
            e['order'] = i
            if e['_orig'] != last: num += 1; last = e['_orig']
            if numbered: e['title'] = re.sub(r'^\s*\d+\.\s*', '%d. ' % num, e['title'])
    clean = []
    for e in newtree:
        e = dict(e); [e.pop(k, None) for k in ('_part', '_words', '_orig')]; clean.append(e)
    return {'writes': writes, 'tree': clean, 'tree_full': newtree, 'summary': summary}

DOC_B64 = "IyBFdm9sdWNpw7NuLCBhcHJlbmRpemFqZSB5IGNhbWJpbwoKIyMgUHJlZ3VudGEgY2VudHJhbAoKwr9Dw7NtbyBjYW1iaWFuIGxvcyBzaXN0ZW1hcyB2aXZvcyB5IGNvZ25pdGl2b3MsIHkgcXXDqSByZWxhY2nDs24gZXhpc3RlIGVudHJlIGV2b2x1Y2nDs24sIGFwcmVuZGl6YWplIHkgYWRhcHRhY2nDs24/CgojIyBJZGVhIGNlbnRyYWwKCkxvcyBzaXN0ZW1hcyB2aXZvcyBubyBwZXJtYW5lY2VuIGlkw6ludGljb3MuIENhbWJpYW4gY29udGludWFtZW50ZSBjb21vIGNvbnNlY3VlbmNpYSBkZSBzdXMgaW50ZXJhY2Npb25lcyBjb24gZWwgZW50b3Juby4KCkxhIGV2b2x1Y2nDs24geSBlbCBhcHJlbmRpemFqZSBwdWVkZW4gZW50ZW5kZXJzZSBjb21vIHByb2Nlc29zIG1lZGlhbnRlIGxvcyBjdWFsZXMgdW4gc2lzdGVtYSBtb2RpZmljYSBzdXMgZm9ybWFzIGRlIHJlc3BvbmRlciBhIGxhcyBjb25kaWNpb25lcyBlbiBxdWUgZXhpc3RlLgoKUGVybyBjYW1iaW8gbm8gc2lnbmlmaWNhIG5lY2VzYXJpYW1lbnRlIHByb2dyZXNvLiBVbiBzaXN0ZW1hIHB1ZWRlIGFkYXB0YXJzZSBhIGNpZXJ0YXMgY29uZGljaW9uZXMgeSwgYWwgbWlzbW8gdGllbXBvLCB2b2x2ZXJzZSBtZW5vcyBjYXBheiBkZSByZXNwb25kZXIgYSBvdHJhcy4KCkdyZWdvcnkgQmF0ZXNvbiBzb3N0dXZvLCBzb2JyZSB0b2RvIGVuICpNaW5kIGFuZCBOYXR1cmUqICgxOTc5KSwgcXVlIGV2b2x1Y2nDs24geSBhcHJlbmRpemFqZSBjb21wYXJ0ZW4gdW5hIGVzdHJ1Y3R1cmE6IGFtYm9zIGNvbWJpbmFuIGxhIHByb2R1Y2Npw7NuIGRlIHZhcmlhY2lvbmVzIGNvbiB1biBwcm9jZXNvIHF1ZSBzZWxlY2Npb25hIGVudHJlIGVsbGFzLiBFc3RlIGRvY3VtZW50byByZWNvZ2UgZXNhIGludHVpY2nDs24gc2luIHByZXNlbnRhcmxhIGNvbW8gdW5hIGlkZW50aWRhZDogc29uIHByb2Nlc29zIGRpc3RpbnRvcyBjb24gYWxnbyBlbiBjb23Dum4uCgotLS0KCiMjIExvcyBzaXN0ZW1hcyBjYW1iaWFuCgpVbmEgcGVyc29uYSBhcHJlbmRlLiBVbmEgcG9ibGFjacOzbiBldm9sdWNpb25hLiBVbmEgb3JnYW5pemFjacOzbiBtb2RpZmljYSBzdXMgcmVnbGFzLiBVbmEgc29jaWVkYWQgdHJhbnNmb3JtYSBzdXMgaW5zdGl0dWNpb25lcy4gVW4gZWNvc2lzdGVtYSBjYW1iaWEgY3VhbmRvIGNhbWJpYW4gbGFzIHJlbGFjaW9uZXMgZW50cmUgc3VzIGNvbXBvbmVudGVzLgoKRW4gdG9kb3MgZXN0b3MgY2Fzb3MgaGF5IG1vZGlmaWNhY2nDs24sIHBlcm8gbm8gb2N1cnJlIGRlIGxhIG1pc21hIG1hbmVyYSBuaSBlbiBsYSBtaXNtYSBlc2NhbGEgZGUgdGllbXBvLiBBbGd1bm9zIGNhbWJpb3Mgc3VjZWRlbiBlbiBzZWd1bmRvcywgb3Ryb3MgcmVxdWllcmVuIGHDsW9zIHkgb3Ryb3Mgc2UgZGVzYXJyb2xsYW4gZHVyYW50ZSBtdWNoYXMgZ2VuZXJhY2lvbmVzLgoKUG9yIGVzbywgcGFyYSBjb21wcmVuZGVyIHVuIGNhbWJpbyBjb252aWVuZSBwcmVndW50YXI6CgotIMK/cXXDqSBlc3TDoSBjYW1iaWFuZG8/Ci0gwr9lbiBxdcOpIGVzY2FsYSB0ZW1wb3JhbD8KLSDCv2NvbW8gY29uc2VjdWVuY2lhIGRlIHF1w6kgcmVsYWNpb25lcz8KCi0tLQoKIyMgRXZvbHVjacOzbiBubyBzaWduaWZpY2EgcHJvZ3Jlc28KCkVuIGVsIGxlbmd1YWplIGNvdGlkaWFubywgImV2b2x1Y2nDs24iIHN1ZWxlIHVzYXJzZSBjb21vIHNpbsOzbmltbyBkZSBtZWpvcmEuIEVuIGJpb2xvZ8OtYSBubyBzaWduaWZpY2EgbmVjZXNhcmlhbWVudGUgcGVyZmVjY2lvbmFtaWVudG8uCgpVbmEgY2FyYWN0ZXLDrXN0aWNhIHB1ZWRlIGZhdm9yZWNlciBsYSBzdXBlcnZpdmVuY2lhIHkgbGEgcmVwcm9kdWNjacOzbiBkZSB1bmEgcG9ibGFjacOzbiBlbiB1biBhbWJpZW50ZSBzaW4gc2VyICJtZWpvciIgZW4gdMOpcm1pbm9zIGFic29sdXRvcy4gU2kgZWwgYW1iaWVudGUgY2FtYmlhLCB1bmEgY2FyYWN0ZXLDrXN0aWNhIGFudGVzIHZlbnRham9zYSBwdWVkZSBkZWphciBkZSBzZXJsby4KClBvciBlc28sIGFkYXB0YWNpw7NuIHNpZ25pZmljYSBhanVzdGUgYSBjaWVydGFzIGNvbmRpY2lvbmVzLCBubyBwZXJmZWNjacOzbiB1bml2ZXJzYWwuCgpFc3RvIHZhbGUgdGFtYmnDqW4gcGFyYSBzb2NpZWRhZGVzLCBpbnN0aXR1Y2lvbmVzIHkgdGVjbm9sb2fDrWFzLiBRdWUgYWxnbyBoYXlhIHNvYnJldml2aWRvIG5vIGRlbXVlc3RyYSBxdWUgc2VhIMOzcHRpbW8uIERlbXVlc3RyYSwgY29tbyBtw6F4aW1vLCBxdWUgcHVkbyBwZXJzaXN0aXIgYmFqbyBjaWVydGFzIGNvbmRpY2lvbmVzLgoKLS0tCgojIyBWYXJpYWNpw7NuIHkgc2VsZWNjacOzbgoKTGEgdGVvcsOtYSBkZSBsYSBldm9sdWNpw7NuIHBvciBzZWxlY2Npw7NuIG5hdHVyYWwsIGZvcm11bGFkYSBwb3IgQ2hhcmxlcyBEYXJ3aW4gZW4gKkVsIG9yaWdlbiBkZSBsYXMgZXNwZWNpZXMqICgxODU5KSwgcmVxdWllcmUgcXVlIGV4aXN0YW4gZGlmZXJlbmNpYXMgZW50cmUgbG9zIGluZGl2aWR1b3MgZGUgdW5hIHBvYmxhY2nDs24uCgpBbGd1bmFzIGRlIGVzYXMgZGlmZXJlbmNpYXMgcHVlZGVuIGFmZWN0YXIgbGFzIHBvc2liaWxpZGFkZXMgZGUgc29icmV2aXZpciBvIHJlcHJvZHVjaXJzZS4gU2kgY2llcnRhcyBjYXJhY3RlcsOtc3RpY2FzIGF1bWVudGFuIGxhIHByb2JhYmlsaWRhZCBkZSBkZWphciBkZXNjZW5kZW5jaWEsIHB1ZWRlbiB2b2x2ZXJzZSBtw6FzIGZyZWN1ZW50ZXMgYSBsbyBsYXJnbyBkZSBsYXMgZ2VuZXJhY2lvbmVzLgoKPiB2YXJpYWNpw7NuIOKGkiBkaWZlcmVuY2lhcyBlbiBsYXMgY29uc2VjdWVuY2lhcyDihpIgc2VsZWNjacOzbiDihpIgY2FtYmlvIGVuIGxhIHBvYmxhY2nDs24KCkVsIGNhbWJpbyBldm9sdXRpdm8gbm8gbmVjZXNpdGEgdW5hIGRpcmVjY2nDs24gY29uc2NpZW50ZS4gTm8gaGF5IG5lY2VzYXJpYW1lbnRlIHVuYSBlbnRpZGFkIHF1ZSBkZXRlcm1pbmUgZGUgYW50ZW1hbm8gZWwgcmVzdWx0YWRvLiBMYSB2YXJpYWNpw7NuIHkgbGEgc2VsZWNjacOzbiBwdWVkZW4gcHJvZHVjaXIgZXN0cnVjdHVyYXMgY29tcGxlamFzIHNpbiB1biBwbGFuIGNlbnRyYWwgcXVlIGxhcyBoYXlhIGRpc2XDsWFkby4KCi0tLQoKIyMgRWwgYXByZW5kaXphamUgb2N1cnJlIGR1cmFudGUgbGEgdmlkYQoKTGEgZXZvbHVjacOzbiBtb2RpZmljYSBwb2JsYWNpb25lcyBhIHRyYXbDqXMgZGUgZ2VuZXJhY2lvbmVzLiBFbCBhcHJlbmRpemFqZSBwZXJtaXRlIHF1ZSB1biBvcmdhbmlzbW8gbW9kaWZpcXVlIHN1IGNvbmR1Y3RhIGR1cmFudGUgc3UgcHJvcGlhIHZpZGEuCgpVbiBhbmltYWwgcHVlZGUgYXByZW5kZXIgZMOzbmRlIGhheSBhbGltZW50by4gVW5hIHBlcnNvbmEgcHVlZGUgYXByZW5kZXIgcXVlIHVuYSBlc3RyYXRlZ2lhIG5vIGZ1bmNpb25hLiBVbmEgb3JnYW5pemFjacOzbiBwdWVkZSBhcHJlbmRlciBkZSB1biBlcnJvci4gVW5hIHNvY2llZGFkIHB1ZWRlIG1vZGlmaWNhciB1bmEgaW5zdGl0dWNpw7NuIGRlc3B1w6lzIGRlIHZlciBzdXMgY29uc2VjdWVuY2lhcy4KCkVuIHRvZG9zIGxvcyBjYXNvcyBoYXkgdW5hIG1vZGlmaWNhY2nDs24gYmFzYWRhIGVuIGxhIGV4cGVyaWVuY2lhOgoKPiBleHBlcmllbmNpYSDihpIgcmV0cm9hbGltZW50YWNpw7NuIOKGkiBtb2RpZmljYWNpw7NuIOKGkiBudWV2YSBleHBlcmllbmNpYQoKRWwgYXByZW5kaXphamUgaW50cm9kdWNlIGFzw60gdW4gY2ljbG8sIGNvbW8gZWwgcXVlIHZpbW9zIGVuICpDYXVzYWxpZGFkIHkgcmV0cm9hbGltZW50YWNpw7NuKi4KCi0tLQoKIyMgQXByZW5kZXIgbm8gZXMgc29sbyBhY3VtdWxhciBpbmZvcm1hY2nDs24KCkFwcmVuZGVyIGVzIG1vZGlmaWNhciBsYSBtYW5lcmEgZW4gcXVlIHJlc3BvbmRlbW9zIGEgY2llcnRhcyBkaWZlcmVuY2lhcyBkZWwgZW50b3JubywgaWRlYSBxdWUgdmltb3MgZW4gKkxhIGRpZmVyZW5jaWEgcXVlIGhhY2UgdW5hIGRpZmVyZW5jaWEqLgoKVW5hIHBlcnNvbmEgcHVlZGUgY29ub2NlciBtdWNob3MgZGF0b3MgeSBubyBoYWJlciBhcHJlbmRpZG8gYWxnbyBpbXBvcnRhbnRlLiBBbGd1aWVuIHB1ZWRlIHNhYmVyIHF1ZSB1bmEgZGVjaXNpw7NuIHR1dm8gY29uc2VjdWVuY2lhcyBuZWdhdGl2YXMgeSBzZWd1aXIgdG9tw6FuZG9sYSBlbiBjaXJjdW5zdGFuY2lhcyBwYXJlY2lkYXMuIEhheSBpbmZvcm1hY2nDs24sIHBlcm8gbGEgY29uZHVjdGEgbm8gY2FtYmnDsy4KCkVsIGFwcmVuZGl6YWplIGltcGxpY2EgYWxndW5hIHRyYW5zZm9ybWFjacOzbiBlbiBlbCBzaXN0ZW1hLiBQdWVkZSBtb2RpZmljYXI6CgotIHBlcmNlcGNpb25lczsKLSBleHBlY3RhdGl2YXM7Ci0gY2F0ZWdvcsOtYXM7Ci0gZXN0cmF0ZWdpYXM7Ci0gcmVzcHVlc3RhczsKLSBtb2RlbG9zIG1lbnRhbGVzOwotIGNyaXRlcmlvcyBkZSBkZWNpc2nDs24uCgpBcHJlbmRlciBwdWVkZSBzaWduaWZpY2FyIGNhbWJpYXIgbGEgZm9ybWEgZW4gcXVlIGludGVycHJldGFtb3MgdW5hIHNpdHVhY2nDs24uCgotLS0KCiMjIExvcyBuaXZlbGVzIGRlbCBhcHJlbmRpemFqZQoKQmF0ZXNvbiBhcGxpY8OzIGxhIGlkZWEgZGUgbG9zIHRpcG9zIGzDs2dpY29zIGFsIGFwcmVuZGl6YWplIGVuIHVuIGVuc2F5byBkZSAxOTY0LCAiVGhlIExvZ2ljYWwgQ2F0ZWdvcmllcyBvZiBMZWFybmluZyBhbmQgQ29tbXVuaWNhdGlvbiIsIHJlY29naWRvIGVuICpTdGVwcyB0byBhbiBFY29sb2d5IG9mIE1pbmQqLiBEaXN0aW5ndWnDsyB2YXJpb3Mgbml2ZWxlcywgcXVlIGFxdcOtIHByZXNlbnRhbW9zIGRlIGZvcm1hIHNpbXBsaWZpY2FkYToKCi0gKipSZXNwdWVzdGEgZmlqYToqKiBlbCBzaXN0ZW1hIHJlc3BvbmRlIHNpZW1wcmUgaWd1YWwgYSB1biBlc3TDrW11bG8sIHNpbiBjYW1iaW8uIEJhdGVzb24gbG8gbGxhbcOzIGFwcmVuZGl6YWplIDAuCi0gKipDYW1iaW8gZGUgcmVzcHVlc3RhOioqIGVsIHNpc3RlbWEgY2FtYmlhIHN1IHJlc3B1ZXN0YSBlc3BlY8OtZmljYSwgZWxpZ2llbmRvIG90cmEgZGVudHJvIGRlIGxhcyBhbHRlcm5hdGl2YXMgcXVlIHRpZW5lLiBFcyBlbCBhcHJlbmRpemFqZSBJOiBjb3JyZWdpciBlcnJvcmVzLgotICoqQXByZW5kZXIgYSBhcHJlbmRlcjoqKiBjYW1iaWEgZWwgY29uanVudG8gZGUgYWx0ZXJuYXRpdmFzIHkgbGEgZm9ybWEgZGUgYXByZW5kZXIuIEVzIGVsIGFwcmVuZGl6YWplIElJLiBVbmEgcGVyc29uYSBkZXNjdWJyZSBxdWUgcmVhY2Npb25hIGRlIGZvcm1hIGltcHVsc2l2YSB5IGRlc2Fycm9sbGEgdW5hIGVzdHJhdGVnaWEgcGFyYSBkZXRlbmVyc2UgYW50ZXMgZGUgZGVjaWRpci4gVW5hIG9yZ2FuaXphY2nDs24gZGVzY3VicmUgcXVlIHN1cyBlcnJvcmVzIHBlcnNpc3RlbiBwb3JxdWUgY2FzdGlnYSBhIHF1aWVuZXMgaW5mb3JtYW4gcHJvYmxlbWFzLCB5IGNhbWJpYSBlc2EgcmVnbGEuCi0gKipDYW1iaWFyIGVsIG1hcmNvIGRlc2RlIGVsIGN1YWwgc2UgYXByZW5kZToqKiBtb2RpZmljYSBsYXMgcHJlbWlzYXMgbcOhcyBwcm9mdW5kYXMgY29uIHF1ZSBhbGd1aWVuIHNlIHZlIGEgc8OtIG1pc21vIHkgYWwgbXVuZG8uIEVzIGVsIGFwcmVuZGl6YWplIElJSSwgcXVlIEJhdGVzb24gY29uc2lkZXJhYmEgcmFybyB5IGRpZsOtY2lsLgoKRW4gbG9zIG5pdmVsZXMgc3VwZXJpb3JlcyBlbCBzaXN0ZW1hIG5vIHNvbG8gY2FtYmlhIHVuYSBjb25kdWN0YTogY2FtYmlhIGxhIG1hbmVyYSBlbiBxdWUgcHJvZHVjZSBjYW1iaW9zLiBFcyB1bmEgYXBsaWNhY2nDs24gZGlyZWN0YSBkZSBsYSBkaXN0aW5jacOzbiBlbnRyZSBuaXZlbGVzIHF1ZSB2aW1vcyBlbiAqVGlwb3MgbMOzZ2ljb3MgeSBuaXZlbGVzIGRlIGFic3RyYWNjacOzbiouCgotLS0KCiMjIEVsIGNhbWJpbyBwdWVkZSBwcm9kdWNpciBudWV2b3MgcHJvYmxlbWFzCgpVbmEgbW9kaWZpY2FjacOzbiBwdWVkZSByZXNvbHZlciB1biBwcm9ibGVtYSB5IGNyZWFyIG90cm8uCgpVbmEgb3JnYW5pemFjacOzbiBwdWVkZSBhdW1lbnRhciBzdXMgY29udHJvbGVzIHBhcmEgcmVkdWNpciBlcnJvcmVzLCBwZXJvIGRlbWFzaWFkb3MgY29udHJvbGVzIHB1ZWRlbiByYWxlbnRpemFyIHRvZGFzIHN1cyBkZWNpc2lvbmVzLgoKVW5hIHBvbMOtdGljYSBww7pibGljYSBwdWVkZSByZXNvbHZlciB1biBwcm9ibGVtYSBpbm1lZGlhdG8geSBnZW5lcmFyIGluY2VudGl2b3MgY29uIGNvbnNlY3VlbmNpYXMgaW5lc3BlcmFkYXMuCgpVbmEgcGVyc29uYSBwdWVkZSBhZG9wdGFyIHVuYSBlc3RyYXRlZ2lhIHBhcmEgZXZpdGFyIHVuYSBzaXR1YWNpw7NuIGRlc2FncmFkYWJsZSB5IHRlcm1pbmFyIGxpbWl0YW5kbyBzdSBwcm9waWEgY2FwYWNpZGFkIGRlIGFjY2nDs24uCgpQb3IgZXNvIGNvbnZpZW5lIG9ic2VydmFyIGxhcyBjb25zZWN1ZW5jaWFzIGRlIHNlZ3VuZG8gb3JkZW4uIE5vIGJhc3RhIGNvbiBwcmVndW50YXIgcXXDqSBvY3VycmUgZGVzcHXDqXMgZGUgdW4gY2FtYmlvLiBUYW1iacOpbiBoYXkgcXVlIHByZWd1bnRhciBxdcOpIG9jdXJyZSBkZXNwdcOpcyBkZSBsYXMgY29uc2VjdWVuY2lhcyBkZSBlc2UgY2FtYmlvLgoKQXF1w60gdnVlbHZlIHVuYSBpZGVhIGNlbnRyYWwgZGUgQmF0ZXNvbjogbG9zIHNpc3RlbWFzIGVzdMOhbiBmb3JtYWRvcyBwb3IgcmVsYWNpb25lcyB5IGNpY2xvcywgbm8gc29sbyBwb3IgYWNvbnRlY2ltaWVudG9zIGFpc2xhZG9zLgoKLS0tCgojIyBDYW1iaW8geSBlc3RhYmlsaWRhZAoKVW4gc2lzdGVtYSBwdWVkZSBjYW1iaWFyIGNvbnN0YW50ZW1lbnRlIHkgY29uc2VydmFyIGNpZXJ0YSBlc3RhYmlsaWRhZC4KClVuYSBwZXJzb25hIHJlbnVldmEgbXVjaGFzIGRlIHN1cyBjw6lsdWxhcywgYXByZW5kZSBjb3NhcyBudWV2YXMgeSBtb2RpZmljYSBzdXMgb3BpbmlvbmVzLCBwZXJvIHNlIHJlY29ub2NlIGNvbW8gbGEgbWlzbWEgcGVyc29uYS4gVW4gZWNvc2lzdGVtYSBwdWVkZSBjYW1iaWFyIHN1cyBwb2JsYWNpb25lcyB5IG1hbnRlbmVyIHN1cyByZWxhY2lvbmVzIGdlbmVyYWxlcy4gVW5hIHNvY2llZGFkIHB1ZWRlIGNhbWJpYXIgZGUgZ2VuZXJhY2lvbmVzIHkgZGUgdGVjbm9sb2fDrWFzLCB5IGNvbnNlcnZhciBhbGd1bmFzIGluc3RpdHVjaW9uZXMuCgpMYSBpZGVudGlkYWQgZGUgdW4gc2lzdGVtYSBubyBkZXBlbmRlIG5lY2VzYXJpYW1lbnRlIGRlIHF1ZSB0b2RvcyBzdXMgY29tcG9uZW50ZXMgcGVybWFuZXpjYW4gaWd1YWxlcy4gUHVlZGUgZGVwZW5kZXIgZGUgbGEgcGVyc2lzdGVuY2lhIGRlIGNpZXJ0b3MgcGF0cm9uZXMgZGUgcmVsYWNpw7NuLiBDYW1iaWFyIG5vIHNpZ25pZmljYSBuZWNlc2FyaWFtZW50ZSBkZWphciBkZSBzZXIgZWwgbWlzbW8gc2lzdGVtYS4KCi0tLQoKIyMgTGEgYWRhcHRhY2nDs24gcHVlZGUgdGVuZXIgbMOtbWl0ZXMKClRvZGEgYWRhcHRhY2nDs24gb2N1cnJlIGRlbnRybyBkZSBjaWVydGFzIGNvbmRpY2lvbmVzLiBVbmEgZXN0cmF0ZWdpYSBxdWUgZnVuY2lvbmEgZW4gdW4gY29udGV4dG8gcHVlZGUgZmFsbGFyIGN1YW5kbyBlbCBjb250ZXh0byBjYW1iaWEuCgpVbmEgZW1wcmVzYSBhZGFwdGFkYSBhIHVuIG1lcmNhZG8gZXN0YWJsZSBwdWVkZSB0ZW5lciBkaWZpY3VsdGFkZXMgY3VhbmRvIGFwYXJlY2UgdW5hIHRlY25vbG9nw61hIGRpc3J1cHRpdmEuIFVuYSBpbnN0aXR1Y2nDs24gZGlzZcOxYWRhIHBhcmEgcmVzb2x2ZXIgdW4gcHJvYmxlbWEgZGVsIHBhc2FkbyBwdWVkZSB2b2x2ZXJzZSBwYXJ0ZSBkZWwgcHJvYmxlbWEgZW4gdW4gY29udGV4dG8gbnVldm8uIFVuYSBwZXJzb25hIHB1ZWRlIHNlZ3VpciB1c2FuZG8gdW5hIGVzdHJhdGVnaWEgcXVlIGFwcmVuZGnDsyBlbiBsYSBpbmZhbmNpYSB5IHF1ZSB5YSBubyBsZSBzaXJ2ZS4KCkRvcyBwcmVndW50YXMgYW50ZSBjdWFscXVpZXIgZXN0cmF0ZWdpYToKCj4gwr9FbiBxdcOpIGNvbmRpY2lvbmVzIGZ1bmNpb25hPwoKPiDCv1F1w6kgb2N1cnJlIGN1YW5kbyBlc2FzIGNvbmRpY2lvbmVzIGNhbWJpYW4/CgotLS0KCiMjIExhIGltcG9ydGFuY2lhIGRlIGxhIHZhcmlhY2nDs24KCkxvcyBzaXN0ZW1hcyBxdWUgbnVuY2EgcHJvZHVjZW4gdmFyaWFjacOzbiBwdWVkZW4gdGVuZXIgZGlmaWN1bHRhZGVzIHBhcmEgYWRhcHRhcnNlIGN1YW5kbyBjYW1iaWEgZWwgZW50b3Juby4gTGEgdmFyaWFjacOzbiBwZXJtaXRlIGV4cGxvcmFyIGFsdGVybmF0aXZhcy4gUGVybyBkZW1hc2lhZGEgdmFyaWFjacOzbiBwdWVkZSBkaWZpY3VsdGFyIGxhIGVzdGFiaWxpZGFkLgoKTG9zIHNpc3RlbWFzIHZpdm9zIG5lY2VzaXRhbiBtYW50ZW5lciB1biBlcXVpbGlicmlvIGVudHJlIGNvbnNlcnZhY2nDs24geSBjYW1iaW8uCgotIFVuYSBwb2JsYWNpw7NuIG5lY2VzaXRhIGNvbnNlcnZhciBsbyBxdWUgZnVuY2lvbmEgeSBnZW5lcmFyIHN1ZmljaWVudGUgdmFyaWFjacOzbiBwYXJhIHJlc3BvbmRlciBhIG51ZXZhcyBjb25kaWNpb25lcy4KLSBVbmEgcGVyc29uYSBuZWNlc2l0YSBtYW50ZW5lciBjaWVydG9zIGjDoWJpdG9zIHkgcG9kZXIgbW9kaWZpY2FybG9zIGN1YW5kbyBkZWphbiBkZSBzZXJ2aXJsZS4KLSBVbmEgc29jaWVkYWQgbmVjZXNpdGEgaW5zdGl0dWNpb25lcyBlc3RhYmxlcyB5IG1lY2FuaXNtb3MgcGFyYSByZWZvcm1hcmxhcy4KCi0tLQoKIyMgSW5jZXJ0aWR1bWJyZSB5IGVzdG9jYXN0aWNpZGFkCgpMb3MgcHJvY2Vzb3MgZGUgY2FtYmlvIG5vIHNpZW1wcmUgcHVlZGVuIHByZWRlY2lyc2UgcG9yIGNvbXBsZXRvLiBFbiBzaXN0ZW1hcyBjb21wbGVqb3MgaW50ZXJ2aWVuZW4gbXVjaG9zIGZhY3RvcmVzLCBpbnRlcmFjY2lvbmVzIHkgZXZlbnRvcyBjb250aW5nZW50ZXMuIFVuYSBwZXF1ZcOxYSB2YXJpYWNpw7NuIHB1ZWRlIHRlbmVyIGNvbnNlY3VlbmNpYXMgZGlzdGludGFzIHNlZ8O6biBlbCBjb250ZXh0by4KCiJFc3RvY8Ohc3RpY28iIGRlc2NyaWJlIHByb2Nlc29zIGVuIHF1ZSBpbnRlcnZpZW5lIGVsIGF6YXIganVudG8gY29uIG1lY2FuaXNtb3MgcXVlIHNlbGVjY2lvbmFuLiBCYXRlc29uIHZlw61hIGVuIGVzYSBjb21iaW5hY2nDs24gbGEgbWFuZXJhIGVuIHF1ZSBzdXJnZSBsbyBudWV2bywgdGFudG8gZW4gbGEgZXZvbHVjacOzbiBjb21vIGVuIGVsIHBlbnNhbWllbnRvLgoKQ29tcHJlbmRlciB1biBwcm9jZXNvIG5vIHNpZW1wcmUgZXF1aXZhbGUgYSBwb2RlciBwcmVkZWNpciBzdSByZXN1bHRhZG8uIFBvZGVtb3MgY29ub2NlciBjaWVydG9zIG1lY2FuaXNtb3MgeSBhdW4gYXPDrSB0ZW5lciBpbmNlcnRpZHVtYnJlIHNvYnJlIGVsIHJlc3VsdGFkbyBmaW5hbC4gRXhwbGljYXIgbm8gc2lnbmlmaWNhIG5lY2VzYXJpYW1lbnRlIHByZWRlY2lyIGNvbiBwcmVjaXNpw7NuLgoKLS0tCgojIyBFdm9sdWNpw7NuIGN1bHR1cmFsCgpMb3MgbWVjYW5pc21vcyBkZSBjYW1iaW8gbm8gZXhpc3RlbiBzb2xvIGVuIGxhIGJpb2xvZ8OtYS4gTGFzIGlkZWFzLCBwcsOhY3RpY2FzLCB0ZWNub2xvZ8OtYXMgeSBub3JtYXMgdGFtYmnDqW4gcHVlZGVuIHRyYW5zbWl0aXJzZSwgbW9kaWZpY2Fyc2UgeSBkZXNhcGFyZWNlci4KClVuYSBwcsOhY3RpY2EgY3VsdHVyYWwgcHVlZGUgZGlmdW5kaXJzZSBwb3JxdWUgcmVzdWx0YSDDunRpbC4gUGVybyB0YW1iacOpbiBwb3JxdWUgZXMgYXRyYWN0aXZhLCBwcmVzdGlnaW9zYSwgZsOhY2lsIGRlIHJlY29yZGFyIG8gcHJvbW92aWRhIHBvciBpbnN0aXR1Y2lvbmVzIHBvZGVyb3Nhcy4KClBvciBlc28sIHF1ZSB1bmEgaWRlYSBzb2JyZXZpdmEgbm8gZGVtdWVzdHJhIHF1ZSBzZWEgdmVyZGFkZXJhIG5pIGJlbmVmaWNpb3NhLiBVbmEgY3JlZW5jaWEgcHVlZGUgcGVyc2lzdGlyIGR1cmFudGUgc2lnbG9zIHkgc2VndWlyIHNpZW5kbyBmYWxzYS4KCkxhIGV2b2x1Y2nDs24gY3VsdHVyYWwsIGlndWFsIHF1ZSBsYSBiaW9sw7NnaWNhLCBkZWJlIGFuYWxpemFyc2UgYXRlbmRpZW5kbyBhIGxvcyBtZWNhbmlzbW9zIHF1ZSBwcm9kdWNlbiB0cmFuc21pc2nDs24geSBzZWxlY2Npw7NuLgoKLS0tCgojIyBVbmEgaGVycmFtaWVudGEgcGFyYSBwZW5zYXIgY3LDrXRpY2FtZW50ZQoKQW50ZSB1biBjYW1iaW8sIHBvZGVtb3MgcHJlZ3VudGFyOgoKLSDCv1F1w6kgY2FtYmnDsyB5IHF1w6kgcGVybWFuZWNpw7MgZXN0YWJsZT8KLSDCv1F1w6kgcHJvZHVqbyBlbCBjYW1iaW8geSBxdcOpIGNvbnNlY3VlbmNpYXMgdHV2bz8KLSDCv1F1w6kgY29uc2VjdWVuY2lhcyBkZSBzZWd1bmRvIG9yZGVuIHByb2R1am8/Ci0gwr9RdcOpIGNvbmRpY2lvbmVzIGhpY2llcm9uIHBvc2libGUgcXVlIGZ1bmNpb25hcmE/IMK/UG9kcsOtYSBkZWphciBkZSBmdW5jaW9uYXIgc2kgY2FtYmlhIGVsIGNvbnRleHRvPwotIMK/RXN0YW1vcyB2aWVuZG8gYWRhcHRhY2nDs24gbyBzaW1wbGUgc3VwZXJ2aXZlbmNpYT8KLSDCv0VzIHVuYSBtZWpvcmEgbyBzb2xvIHVuYSBtb2RpZmljYWNpw7NuPwoKRXN0YXMgcHJlZ3VudGFzIGF5dWRhbiBhIGV2aXRhciB1bmEgaW50ZXJwcmV0YWNpw7NuIGRlbWFzaWFkbyBzaW1wbGUgZGVsIGNhbWJpby4KCi0tLQoKIyMgSW1wbGljYWNpb25lcyBwYXJhIGxhIGNpdWRhZGFuw61hCgpMYXMgc29jaWVkYWRlcyB0YW1iacOpbiBhcHJlbmRlbi4gVW5hIGRlbW9jcmFjaWEgcHVlZGUgbW9kaWZpY2FyIHN1cyBpbnN0aXR1Y2lvbmVzIGEgcGFydGlyIGRlIHN1IGV4cGVyaWVuY2lhLiBVbmEgY29tdW5pZGFkIHB1ZWRlIGFwcmVuZGVyIGRlIHN1cyBlcnJvcmVzLiBVbmEgcG9sw610aWNhIHDDumJsaWNhIHB1ZWRlIGV2YWx1YXJzZSB5IGx1ZWdvIGNvcnJlZ2lyc2UuCgpQZXJvIHRhbWJpw6luIHB1ZWRlIG9jdXJyaXIgbG8gY29udHJhcmlvOiB1bmEgc29jaWVkYWQgcHVlZGUgcmVwZXRpciBzdXMgZXJyb3JlcyBwb3JxdWUgbm8gbG9ncmEgY29udmVydGlyIHN1IGV4cGVyaWVuY2lhIGVuIGFwcmVuZGl6YWplIGNvbGVjdGl2by4KClVuYSBkZW1vY3JhY2lhIHNhbmEgbmVjZXNpdGEgbWVjYW5pc21vcyBwYXJhOgoKLSBvYnNlcnZhciBjb25zZWN1ZW5jaWFzOwotIGNvbnNlcnZhciBtZW1vcmlhOwotIGV2YWx1YXIgcmVzdWx0YWRvczsKLSByZWNvbm9jZXIgZXJyb3JlczsKLSBtb2RpZmljYXIgZXN0cmF0ZWdpYXM7Ci0gZXhwZXJpbWVudGFyIG51ZXZhcyBzb2x1Y2lvbmVzLgoKQXF1w60gZXZvbHVjacOzbiwgYXByZW5kaXphamUgeSBtZW1vcmlhIHNlIGNvbmVjdGFuLiBVbmEgc29jaWVkYWQgcXVlIG5vIHJlY3VlcmRhIHN1cyBleHBlcmllbmNpYXMgdGllbmUgZGlmaWN1bHRhZGVzIHBhcmEgYXByZW5kZXIgZGUgZWxsYXMsIHkgdW5hIHF1ZSBubyBhcHJlbmRlIHRpZW5lIGRpZmljdWx0YWRlcyBwYXJhIGFkYXB0YXJzZS4KCi0tLQoKIyMgVW4gY2ljbG8gcGFyYSBjb21wcmVuZGVyIGVsIGNhbWJpbwoKUG9kZW1vcyByZXN1bWlyIGVsIHByb2Nlc28gZW4gdW4gY2ljbG86CgpgYGAKY29uZGljaW9uZXMg4oaSIHZhcmlhY2nDs24g4oaSIGludGVyYWNjacOzbiDihpIgY29uc2VjdWVuY2lhcwogICAgICDihpEgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIOKGkwogICAgICDilJTilIDilIAgbnVldm8gZXN0YWRvIOKGkCBhcHJlbmRpemFqZSBvIHNlbGVjY2nDs24g4oaQIHJldHJvYWxpbWVudGFjacOzbgpgYGAKCkVsIG51ZXZvIGVzdGFkbyBtb2RpZmljYSBsYXMgY29uZGljaW9uZXMgaW5pY2lhbGVzLCB5IGVsIHByb2Nlc28gdnVlbHZlIGEgY29tZW56YXIuIE5vIGVzIHVuYSBsw61uZWEgcmVjdGEuIEVzIHVuIHNpc3RlbWEgZGluw6FtaWNvLgoKUG9yIGVzbyBsYXMgY29uc2VjdWVuY2lhcyBkZSBudWVzdHJhcyBhY2Npb25lcyBwdWVkZW4gdGVybWluYXIgbW9kaWZpY2FuZG8gZWwgbWlzbW8gY29udGV4dG8gZW4gcXVlIGVzYXMgYWNjaW9uZXMgc2UgcmVhbGl6YXJvbi4KCi0tLQoKIyMgTMOtbWl0ZQoKTGEgYW5hbG9nw61hIGVudHJlIGV2b2x1Y2nDs24geSBhcHJlbmRpemFqZSBkZWJlIHVzYXJzZSBjb24gY3VpZGFkby4gTGEgZXZvbHVjacOzbiBiaW9sw7NnaWNhIHkgZWwgYXByZW5kaXphamUgaW5kaXZpZHVhbCBubyBzb24gZWwgbWlzbW8gcHJvY2Vzby4gVGFtcG9jbyB0b2RhIHRyYW5zZm9ybWFjacOzbiBjdWx0dXJhbCBwdWVkZSBleHBsaWNhcnNlIG1lZGlhbnRlIHNlbGVjY2nDs24uCgpFc3RhcyBpZGVhcyBzb24gaGVycmFtaWVudGFzIHBhcmEgaWRlbnRpZmljYXIgcGF0cm9uZXMgZGUgY2FtYmlvLiBObyBzdXN0aXR1eWVuIGVsIGFuw6FsaXNpcyBlc3BlY8OtZmljbyBkZSBjYWRhIGZlbsOzbWVuby4KCi0tLQoKIyMgQ29uZXhpb25lcwoKLSAqKkxhIHBhdXRhIHF1ZSBjb25lY3RhOioqIGxvcyBwcm9jZXNvcyBkZSBjYW1iaW8gc2UgY29tcHJlbmRlbiBvYnNlcnZhbmRvIHJlbGFjaW9uZXMgeSBwYXRyb25lcywgbm8gc29sbyBhY29udGVjaW1pZW50b3MgYWlzbGFkb3MuCi0gKipMYSBkaWZlcmVuY2lhIHF1ZSBoYWNlIHVuYSBkaWZlcmVuY2lhOioqIGFwcmVuZGVyIGVzIGVtcGV6YXIgYSBkaXN0aW5ndWlyIGRpZmVyZW5jaWFzIHF1ZSBhbnRlcyBubyBwcm9kdWPDrWFuIGNhbWJpb3MgZW4gbnVlc3RyYSBjb25kdWN0YS4KLSAqKkVsIG1hcGEgbm8gZXMgZWwgdGVycml0b3JpbzoqKiBudWVzdHJvcyBtb2RlbG9zIHNvYnJlIGVsIGNhbWJpbyBzb24gcmVwcmVzZW50YWNpb25lcywgeSB0aWVuZW4gbMOtbWl0ZXMuCi0gKipDYXVzYWxpZGFkIHkgcmV0cm9hbGltZW50YWNpw7NuOioqIGxhcyBjb25zZWN1ZW5jaWFzIGRlIHVuYSBhY2Npw7NuIG1vZGlmaWNhbiBsYXMgY29uZGljaW9uZXMgZGUgbGFzIGFjY2lvbmVzIHNpZ3VpZW50ZXMuCi0gKipUaXBvcyBsw7NnaWNvcyB5IG5pdmVsZXMgZGUgYWJzdHJhY2Npw7NuOioqIGRlIGFow60gdmllbmVuIGxvcyBuaXZlbGVzIGRlbCBhcHJlbmRpemFqZS4KLSAqKlJleSBGaWzDs3NvZm86KiogZWwgdHV0b3IgY29nbml0aXZvIHBlcnNvbmFsaXphZG8gZGUgTG9nb0RlbW9jcmFjeSBhY29tcGHDsWEgYSBjYWRhIGxlY3RvciBlbiBsYSBjb21wcmVuc2nDs24gZGUgbGVjdHVyYSwgY29uIGVsIGZpbiBkZSBxdWUgYXByZW5kYSBhIGxlZXIgeSBwZW5zYXIgbWVqb3IgcG9yIHPDrSBtaXNtbywgZXMgZGVjaXIsIGFwcmVuZGVyIGEgYXByZW5kZXIuCgotLS0KCiMjIFBhcmEgcmVjb3JkYXIKCkNhbWJpYXIgbm8gc2lnbmlmaWNhIG5lY2VzYXJpYW1lbnRlIG1lam9yYXIuIEFkYXB0YXJzZSBubyBzaWduaWZpY2EgYWxjYW56YXIgbGEgcGVyZmVjY2nDs24uIEFwcmVuZGVyIHNpZ25pZmljYSBtb2RpZmljYXIgbnVlc3RyYSBjYXBhY2lkYWQgZGUgcmVzcG9uZGVyIGEgbGEgZXhwZXJpZW5jaWEuCgpMYSBldm9sdWNpw7NuIG9jdXJyZSBhIHRyYXbDqXMgZGUgZ2VuZXJhY2lvbmVzLiBFbCBhcHJlbmRpemFqZSBwdWVkZSBvY3VycmlyIGR1cmFudGUgdW5hIHZpZGEuIExhIGN1bHR1cmEgcHVlZGUgY2FtYmlhciBlbnRyZSBhbWJhcyBlc2NhbGFzLgoKRG9zIHByZWd1bnRhcyBwYXJhIGxsZXZhcjoKCj4gwr9RdcOpIGFwcmVuZGUgdW4gc2lzdGVtYSBkZSBsYXMgY29uc2VjdWVuY2lhcyBkZSBzdXMgcHJvcGlhcyBhY2Npb25lcz8KCj4gwr9FcyBjYXBheiBkZSBjYW1iaWFyIGxhIG1hbmVyYSBlbiBxdWUgYXByZW5kZT8KCi0tLQoKIyMgUmVmZXJlbmNpYXMKCi0gRGFyd2luLCBDLiAoMTg1OSkuICpPbiB0aGUgT3JpZ2luIG9mIFNwZWNpZXMqIChlbiBlc3Bhw7FvbDogKkVsIG9yaWdlbiBkZSBsYXMgZXNwZWNpZXMqKS4KLSBCYXRlc29uLCBHLiAoMTk3MikuICJUaGUgTG9naWNhbCBDYXRlZ29yaWVzIG9mIExlYXJuaW5nIGFuZCBDb21tdW5pY2F0aW9uIiwgZW4gKlN0ZXBzIHRvIGFuIEVjb2xvZ3kgb2YgTWluZCouIENoaWNhZ286IFVuaXZlcnNpdHkgb2YgQ2hpY2FnbyBQcmVzcy4gRWRpY2nDs24gZW4gZXNwYcOxb2w6ICpQYXNvcyBoYWNpYSB1bmEgZWNvbG9nw61hIGRlIGxhIG1lbnRlKi4KLSBCYXRlc29uLCBHLiAoMTk3OSkuICpNaW5kIGFuZCBOYXR1cmU6IEEgTmVjZXNzYXJ5IFVuaXR5Ki4gTnVldmEgWW9yazogRS4gUC4gRHV0dG9uLiBFZGljacOzbiBlbiBlc3Bhw7FvbDogKkVzcMOtcml0dSB5IG5hdHVyYWxlemEqLgo="

# ======================= PROGRAMA =======================
import shutil, sys, base64
BACKUP = ".backup_evolucion"
DOC_FILE = 'evolucion-aprendizaje-y-cambio.md'

def b64(s): return base64.b64decode(s).decode('utf-8')

def academy_roots():
    return [r for r in ('public/pages/academy', 'pages/academy') if os.path.isdir(os.path.join(r, 'content')) and os.path.exists(os.path.join(r, 'data', 'tree.json'))]

def orig_of(fn):
    return re.sub(r'-parte-\d+\.md$', '.md', fn)

def fm_folder_value(fm):
    m = re.search(r'^folder:\s*(.*)$', fm, re.M)
    return m.group(1).strip().strip('"\'') if m else None

def set_fm_line(fm_all, fm, key, value):
    new = '%s: "%s"' % (key, value.replace('"', '\\"'))
    fm2 = re.sub(r'^%s:.*$' % key, lambda m: new, fm, count=1, flags=re.M) if re.search(r'^%s:' % key, fm, re.M) else fm + '\n' + new
    return fm_all.replace(fm, fm2, 1)

def make_fm(tree_entry):
    L = ['---', 'library: "%s"' % tree_entry['library'], 'folder: "%s"' % tree_entry['folder'], 'title: "%s"' % tree_entry['title'], 'tags:']
    L += ['- ' + t for t in tree_entry.get('tags', [])]
    L.append('---')
    return '\n'.join(L) + '\n'

def build(root):
    tp = os.path.join(root, 'data', 'tree.json'); cdir = os.path.join(root, 'content')
    tree = json.load(open(tp, encoding='utf-8'))
    writes = {}; notes = []
    cre0 = [t for t in tree if orig_of(t['file']) == DOC_FILE]
    if not cre0: raise SystemExit('ERROR: %s no esta en %s.' % (DOC_FILE, tp))
    lib, folder = cre0[0]['library'], cre0[0]['folder']
    body = b64(DOC_B64)
    nb, _w, nts, flags = fix_body(body, DOC_FILE)
    if flags: raise SystemExit('ERROR: %s' % flags)
    parts, total, pf = plan_parts(nb)
    if not parts: raise SystemExit('ERROR: no se divide (%d palabras)' % total)
    path = os.path.join(cdir, DOC_FILE); s0 = open(path, encoding='utf-8').read(); fm_all, fm, _ = split_fm(s0)
    base_title = re.sub(r'\s*\(\d+/\d+\)\s*$', '', cre0[0]['title']); base_title = re.sub(r'^\s*\d+\.\s*', '', base_title)
    notes.append('%s: %d palabras, %d partes de %s palabras' % (DOC_FILE, total, len(parts), ' / '.join(str(p['w']) for p in parts)))
    k = len(parts); labels_titles = ['%s (%d/%d)' % (clean_num(base_title), i + 1, k) for i in range(k)]
    new_entries = []
    for i, p in enumerate(parts, 1):
        fn = DOC_FILE if i == 1 else re.sub(r'\.md$', '', DOC_FILE) + '-parte-%d.md' % i
        entry = {'library': lib, 'folder': folder, 'title': '0. ' + labels_titles[i - 1], 'file': fn, 'order': 0, 'tags': cre0[0].get('tags', []), '_orig': DOC_FILE}
        writes[fn] = render_part(i, k, p, base_title, fm_all, True, labels_titles)
        new_entries.append(entry)
    # 4) arbol: sacar lo viejo, insertar Cartero y Crear con IA en el lugar de Crear con IA
    for e in tree: e['_orig'] = orig_of(e['file'])
    drop = {DOC_FILE}
    out = []; inserted = False
    for e in tree:
        if e['_orig'] in drop:
            if not inserted: out += new_entries; inserted = True
            continue
        out.append(e)
    for e in out:
        if e['library'] == 'Todo Ciudadano Sabe' and e['folder'] == '01-Todo-Ciudadano-Sabe': e['folder'] = ''
    # 5) renombrar carpeta y renumerar por carpeta
    groups = {}
    for e in out: groups.setdefault((e['library'], e['folder']), []).append(e)
    for g in groups.values():
        numbered = all(re.match(r'^\s*\d+\.\s', e['title']) for e in g)
        num = 0; last = None
        for i, e in enumerate(g, 1):
            e['order'] = i
            if e['_orig'] != last: num += 1; last = e['_orig']
            if numbered: e['title'] = re.sub(r'^\s*\d+\.\s*', '%d. ' % num, e['title'])
    new_files = list(writes.keys())
    # 6) sincronizar archivos existentes: carpeta, titulo y avisos Viene de/Continua en
    entries = {e['file']: e for e in out}
    for fn in sorted(os.listdir(cdir)):
        if not fn.endswith('.md') or fn in writes: continue
        path = os.path.join(cdir, fn); s = open(path, encoding='utf-8').read(); fm_all, fm, body = split_fm(s); s2 = s
        if fm_all:
            fm_all2, fm2, body2 = split_fm(s2)
            e = entries.get(fn)
            if e:
                cur = re.search(r'^title:\s*"?(.*?)"?\s*$', fm2, re.M)
                if cur and cur.group(1) != e['title']: s2 = set_fm_line(fm_all2, fm2, 'title', e['title']) + s2[len(fm_all2):]
                fm_all3, fm3, _b3 = split_fm(s2); curf = re.search(r'^folder:\s*"?(.*?)"?\s*$', fm3, re.M)
                if curf and curf.group(1) != e['folder']: s2 = set_fm_line(fm_all3, fm3, 'folder', e['folder']) + s2[len(fm_all3):]
        s2 = re.sub(r'(\*(?:Viene de|Continúa en): «)\d+\.\s*', r'\1', s2)
        if s2 != s: writes[fn] = s2
    # titulos de las partes nuevas: con su numero final
    for fn in new_files:
        fm_all, fm, _b = split_fm(writes[fn]); e = entries[fn]
        fm_all, fm, _b = split_fm(writes[fn])
        fm_all = set_fm_line(fm_all, fm, 'title', e['title']); fm_all2, fm2, _x = split_fm(fm_all + '\n')
        fm_all = set_fm_line(fm_all2, fm2, 'library', e['library']); fm_all2, fm2, _x = split_fm(fm_all + '\n')
        fm_all = set_fm_line(fm_all2, fm2, 'folder', e['folder'])
        writes[fn] = fm_all + writes[fn][len(split_fm(writes[fn])[0]):]
    clean = []
    for e in out:
        e = dict(e); e.pop('_orig', None); clean.append(e)
    return {'writes': writes, 'tree': clean, 'notes': notes, 'new': [e['file'] for e in new_entries]}

def engine_ok():
    return True, 'documento de contenido (no depende del codigo)'

def cmd_plan(roots):
    ok, msg = engine_ok(); print(('Motor: ' if ok else 'AVISO: ') + msg + '\n')
    for r in roots:
        p = build(r); print('Plan para %s' % r)
        for n in p['notes']: print('  ' + n)
        print('  Archivos nuevos: %d. Archivos que se escriben en total: %d. Arbol: %d entradas.\n' % (len(p['new']), len(p['writes']), len(p['tree'])))
        f0 = [e for e in p['tree'] if e['folder'] == p['tree'][[x['file'] for x in p['tree']].index(p['new'][0])]['folder']]
        for e in f0: print('    %2d  %s' % (e['order'], e['title']))
        print()
    print('No se cambio nada. Para aplicar:  python3 instalar_evolucion.py --aplicar')
    return 0

def cmd_aplicar(roots):
    ok, msg = engine_ok()
    if not ok: print('ABORTO: ' + msg); return 1
    os.makedirs(os.path.join(BACKUP, 'files'), exist_ok=True)
    man = os.path.join(BACKUP, 'manifest.json')
    info = json.load(open(man, encoding='utf-8')) if os.path.exists(man) else {'restore': [], 'created': []}
    def backup(rel):
        if rel in info['restore'] or rel in info['created']: return
        if os.path.exists(rel):
            dst = os.path.join(BACKUP, 'files', rel); os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy2(rel, dst); info['restore'].append(rel)
        else: info['created'].append(rel)
    plans = [(r, build(r)) for r in roots]
    for r, p in plans:
        for fn in p['new']:
            now = lint_doc(fn, p['writes'][fn]); bad = [x for x in now['issues'] if 'sin cerrar' in x or 'desbalanceados' in x]
            if bad: print('ABORTO: %s quedaria con %s' % (fn, bad)); return 1
    for r, p in plans:
        for fn, txt in p['writes'].items():
            path = os.path.join(r, 'content', fn); backup(path)
            with open(path, 'w', encoding='utf-8', newline='') as f: f.write(txt)
        tp = os.path.join(r, 'data', 'tree.json'); backup(tp)
        with open(tp, 'w', encoding='utf-8') as f: json.dump(p['tree'], f, ensure_ascii=False, indent=2); f.write('\n')
        print('%s: %d archivos escritos (%d nuevos), arbol con %d entradas.' % (r, len(p['writes']), len(p['new']), len(p['tree'])))
    json.dump(info, open(man, 'w', encoding='utf-8'), indent=1)
    print('Listo. Copia de seguridad en %s/ (deshacer: python3 instalar_evolucion.py --undo).' % BACKUP)
    return 0

def cmd_undo():
    man = os.path.join(BACKUP, 'manifest.json')
    if not os.path.exists(man): print('No hay copia de seguridad.'); return 1
    info = json.load(open(man, encoding='utf-8')); n = 0
    for rel in info['restore']:
        src = os.path.join(BACKUP, 'files', rel)
        if os.path.exists(src): shutil.copy2(src, rel); n += 1
    for rel in info['created']:
        if os.path.exists(rel): os.remove(rel); n += 1
    shutil.rmtree(BACKUP, ignore_errors=True)
    print('Deshecho (%d archivos).' % n); return 0

def main():
    a = sys.argv[1:]
    if '--undo' in a: return cmd_undo()
    roots = academy_roots()
    if not roots: print('ERROR: no encuentro pages/academy/content y data/tree.json. Ejecuta esto en la carpeta del proyecto.'); return 1
    if '--aplicar' in a: return cmd_aplicar(roots)
    if '--plan' in a or not a: return cmd_plan(roots)
    print(__doc__); return 1

if __name__ == '__main__':
    sys.exit(main())

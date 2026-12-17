#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
instalar_mas_alla.py - Revisa "Mas alla de una persona, un voto" y lo divide en 2 partes de ~3-4 min.

  python3 instalar_mas_alla.py --plan      muestra que haria (no cambia nada)
  python3 instalar_mas_alla.py --aplicar   aplica (copia de seguridad en .backup_mas_alla/)
  python3 instalar_mas_alla.py --undo      deshace todo

Presenta la propuesta como diseno (no sistema vigente), corrige la atribucion a Mill (voto plural), agrega la objecion
epistocratica (Brennan, Estlund), la tension hechos/valores, quita afirmaciones absolutas (100% auditable, certifica
neutralidad), evita repetir el documento 1 y agrega Conexiones y Referencias. Requiere instalar_matematicas.py.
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

DOC_B64 = "IyBNw6FzIGFsbMOhIGRlIHVuYSBwZXJzb25hLCB1biB2b3RvCgojIyBQcmVndW50YSBjZW50cmFsCgrCv0VzIHBvc2libGUgcmVwZW5zYXIgZWwgcHJpbmNpcGlvIGRlICJ1bmEgcGVyc29uYSwgdW4gdm90byIgcGFyYSBjaWVydGFzIGRlY2lzaW9uZXMgdMOpY25pY2FzLCBzaW4gZGVzdHJ1aXIgbGEgaWd1YWxkYWQgbmkgbGEgbGVnaXRpbWlkYWQgZGVtb2Nyw6F0aWNhPwoKIyMgSWRlYSBjZW50cmFsCgpFbCBwcmluY2lwaW8gZGUgInVuYSBwZXJzb25hLCB1biB2b3RvIiBjb25zYWdyw7MgbGEgaWd1YWxkYWQgZGUgZGlnbmlkYWQgbW9yYWwgZGUgdG9kb3MgbG9zIGNpdWRhZGFub3MuIEVzIHVuYSBjb25xdWlzdGEgcXVlIGVzdGUgbW9kZWxvIG5vIHBvbmUgZW4gZGlzY3VzacOzbi4KCkxhIHByZWd1bnRhIGVzIG90cmE6IHNpLCBwYXJhIGRlY2lzaW9uZXMgZGUgZW5vcm1lIGNvbXBsZWppZGFkIHTDqWNuaWNhIChpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCwgY2FtYmlvIGNsaW3DoXRpY28sIGJpb3RlY25vbG9nw61hKSwgZWwgdm90byBzaW1wbGUgZXMgZWwgw7puaWNvIGluc3RydW1lbnRvIHBvc2libGUsIG8gc2kgcHVlZGVuIGNvbWJpbmFyc2UgbGEgcmVwcmVzZW50YWNpw7NuLCBlbCBjb25vY2ltaWVudG8gZXNwZWNpYWxpemFkbyB5IGxhIGRlbGliZXJhY2nDs24gZGUgY2l1ZGFkYW5vcyBjYXBhY2l0YWRvcy4KCkxvZ29EZW1vY3JhY2lhIHByb3BvbmUgcXVlIHPDrS4gUG9uZGVyYXIgc2Vnw7puIGxhIGxlZ2l0aW1pZGFkIHBvbMOtdGljYSwgZWwgY29ub2NpbWllbnRvIHTDqWNuaWNvIHBlcnRpbmVudGUgeSBsYSBmb3JtYWNpw7NuIGVzcGVjw61maWNhIG5vIHNlcsOtYSBhYmFuZG9uYXIgbGEgZGVtb2NyYWNpYSwgc2lubyBpbnRlbnRhciBwcm90ZWdlcmxhIGRlIGxhIGRlbWFnb2dpYSB5IGRlIGxhIGluY29tcGV0ZW5jaWEgbGVnaXNsYXRpdmEuCgpDb21vIGVuIGVsIGRvY3VtZW50byBhbnRlcmlvciwgbG8gcXVlIHNpZ3VlIGVzIHVuICoqZGlzZcOxbyBwcm9wdWVzdG8qKiwgbm8gdW4gc2lzdGVtYSBlbiBmdW5jaW9uYW1pZW50by4gVGllbmUgb2JqZWNpb25lcyBzZXJpYXMsIHkgZXN0ZSB0ZXh0byBsYXMgZW5mcmVudGEuCgotLS0KCiMjIFF1w6kgc2UgcHJvcG9uZQoKUGFyYSBlbCBkaXNlw7FvIGRlIGxleWVzIGNvbXBsZWphcywgZWwgbW9kZWxvIHByb3BvbmUgcXVlIGxhIGRlY2lzacOzbiBmaW5hbCAoJFIkKSByZXN1bHRlIGRlIHVuYSBmdW5jacOzbiBwb25kZXJhZGEgcXVlIGludGVncmEgdHJlcyBmdWVudGVzIGRlIGxlZ2l0aW1pZGFkOgoKJCRSID0gXGZyYWN7UCBcY2RvdCBuUCArIEUgXGNkb3QgbkUgKyBWIFxjZG90IG5WfXtuUCArIG5FICsgblZ9JCQKCi0gJFAkOiBlbCB2b3RvIGRlIGxvcyByZXByZXNlbnRhbnRlcyBlbGVjdG9zIChDb25ncmVzbyBUcmFkaWNpb25hbCkuIEFwb3J0YSBsZWdpdGltaWRhZCBkZW1vY3LDoXRpY2EgZGlyZWN0YS4KLSAkRSQ6IGVsIHZvdG8gZGUgdW4gUGFuZWwgZGUgRXhwZXJ0b3MuIEFwb3J0YSByaWdvciBlbXDDrXJpY28geSBldmFsdWFjacOzbiBkZSByaWVzZ29zLgotICRWJDogZWwgdm90byBkZSBjaXVkYWRhbm9zIGNvbXVuZXMsIHNvcnRlYWRvcyB5IGNhcGFjaXRhZG9zIChDb25ncmVzbyBWaXJ0dWFsKS4gQXBvcnRhIHVuIGp1aWNpbyBkZWxpYmVyYXRpdm8gbGlicmUgZGUgaW5jZW50aXZvcyBkZSByZWVsZWNjacOzbi4KLSAkblAkLCAkbkUkLCAkblYkOiBsYXMgcG9uZGVyYWNpb25lcyBkZSBjYWRhIGPDoW1hcmEuCgpFbCBkZXRhbGxlIGRlIGNhZGEgcGlsYXIgZXN0w6EgZW4gKkVsIG1vZGVsbyBkZSBMb2dvRGVtb2NyYWNpYSouIEFxdcOtIGludGVyZXNhIGVsIGFyZ3VtZW50bzogcG9yIHF1w6kgcG9uZGVyYXIsIHkgY8OzbW8gcmVzcG9uZGVyIGEgcXVpZW5lcyBkaWNlbiBxdWUgcG9uZGVyYXIgZXMgYWJhbmRvbmFyIGxhIGlndWFsZGFkLgoKLS0tCgojIyBDb250cmFwZXNvcyBkZSBnb2Jlcm5hbnphCgpQYXJhIHF1ZSBsYSBwcm9wdWVzdGEgbm8gc2UgY29udmllcnRhIGVuIHVuIGluc3RydW1lbnRvIGRlIHBvZGVyLCBzZSBwbGFudGVhbiBzYWx2YWd1YXJkYXM6CgoxLiAqKk9yaWdlbiBjb25zdGl0dWNpb25hbCBkZSBsb3MgcGVzb3MuKiogTG9zIHZhbG9yZXMgYmFzZSBkZSAkblAkLCAkbkUkIHkgJG5WJCBubyBwb2Ryw61hbiBzZXIgZmlqYWRvcyBwb3IgZWwgcHJvcGlvIENvbmdyZXNvIFRyYWRpY2lvbmFsLCBsbyBxdWUgY3JlYXLDrWEgdW4gY29uZmxpY3RvIGRlIGludGVyw6lzLiBTZSBkZWZpbmlyw61hbiBhIG5pdmVsIGNvbnN0aXR1Y2lvbmFsLgoyLiAqKkJsb3F1ZXMgdGVtw6F0aWNvcy4qKiBQYXJhIGV2aXRhciBlbCBjb2xhcHNvIGxvZ8Otc3RpY28gZGUgY2FwYWNpdGFyIGEgdW4gQ29uZ3Jlc28gVmlydHVhbCBwb3IgY2FkYSBwcm95ZWN0bywgZWwgdHJhYmFqbyBzZSBhZ3J1cGFyw61hIHBvciBlamVzIHRlbcOhdGljb3MuIExvcyBjaXVkYWRhbm9zIHNvcnRlYWRvcyBzZSBjYXBhY2l0YXLDrWFuIHBhcmEgdW4gcGFxdWV0ZSBkZSByZWZvcm1hcyBhZmluZXMgZHVyYW50ZSBzdSBwZXLDrW9kbyBkZSBzZXJ2aWNpby4KMy4gKipWw6FsdnVsYSBkZSBlc2NhcGUgZGVtb2Nyw6F0aWNhLioqIExhIGbDs3JtdWxhIG5vIHNlcsOtYSB1bmEgdGlyYW7DrWEgbWF0ZW3DoXRpY2EuIFNpIGVsIHJlc3VsdGFkbyBjb250cmFkaWNlIGEgdW5hIG1heW9yw61hIHNvY2lhbCBhbXBsaWEsIGxhIENvbnN0aXR1Y2nDs24gY29udGVtcGxhcsOtYSB1biBmcmVubywgY29tbyB1biByZWZlcsOpbmR1bSByZXZvY2F0b3JpbyBvIHVuIHZldG8gcG9wdWxhciBhY3RpdmFibGUgcG9yIHVuIHBvcmNlbnRhamUgZGUgZmlybWFzLgoKTGEgcG9uZGVyYWNpw7NuIGRpbsOhbWljYSBkZWwgcGFuZWwgZGUgZXhwZXJ0b3MgKCRuRSQgY3JlY2Vyw61hIGNvbiBsYSBjb21wbGVqaWRhZCB0w6ljbmljYSBkZSBsYSBsZXkpIGVzIGxhIHBhcnRlIG3DoXMgZnLDoWdpbDogdG9kYXbDrWEgbm8gZXhpc3RlIHVuYSBmb3JtYSBhY29yZGFkYSBkZSBtZWRpciBlc2EgY29tcGxlamlkYWQuCgotLS0KCiMjIEVsIGzDrW1pdGUgZGVsIHZvdG8gc2ltcGxlCgoiVW5hIHBlcnNvbmEsIHVuIHZvdG8iIGZ1bmNpb25hIG11eSBiaWVuIHBhcmEgZGVjaWRpciAqcXVpw6luKiBub3MgZ29iaWVybmEuIEVzIHVuYSByZWdsYSBkZSBpZ3VhbGRhZCwgeSBsYSBpZ3VhbGRhZCBubyBzZSBuZWdvY2lhLgoKUGFyYSBkZWNpZGlyICpjw7NtbyogcmVndWxhciB1biBmZW7Ds21lbm8gY29tcGxlam8sIGVuIGNhbWJpbywgZWwgdm90byBzaW1wbGUgdGllbmUgdW4gbMOtbWl0ZTogYWdyZWdhIHByZWZlcmVuY2lhcyBzaW4gZGlzdGluZ3VpciBjdcOhbnRvIGNvbm9jZSBjYWRhIHBlcnNvbmEgbGFzIGNvbnNlY3VlbmNpYXMgdMOpY25pY2FzIGRlIGxvIHF1ZSBzZSBkZWNpZGUuIEN1YW5kbyBlbCBhc3VudG8gZXhpZ2UgZXZpZGVuY2lhIGVzcGVjaWFsaXphZGEsIGVzZSBsw61taXRlIHB1ZWRlIGFicmlyIHBhc28gYSBsYSBjYXB0dXJhIHBvciBpbnRlcmVzZXMgbyBhIGxhIGRlbWFnb2dpYS4KClF1ZSB0ZW5nYSB1biBsw61taXRlIG5vIHNpZ25pZmljYSBxdWUgb3RyYSByZWdsYSBzZWEgbWVqb3IgcG9yIGRlZmVjdG8uIFNpZ25pZmljYSBxdWUgdmFsZSBsYSBwZW5hIGV4YW1pbmFyIGFsdGVybmF0aXZhcywgY29uIHN1cyBjb3N0b3MuCgotLS0KCiMjIExhIG9iamVjacOzbiBwcmluY2lwYWw6IGlndWFsZGFkIHkgZXBpc3RvY3JhY2lhCgpMYSBvYmplY2nDs24gbcOhcyBmdWVydGUgZXMgY29ub2NpZGEuIERhciBtw6FzIHBlc28gYSBjaWVydGFzIG9waW5pb25lcyBzb2JyZSBvdHJhcyByb21wZSBsYSBpZ3VhbGRhZCBwb2zDrXRpY2EgeSBwdWVkZSBkZXJpdmFyIGVuIHVuYSAqKmVwaXN0b2NyYWNpYSoqLCBlbCBnb2JpZXJubyBkZSBxdWllbmVzIHNhYmVuLCBvIGVuIHVuYSBvbGlnYXJxdcOtYS4KCkVzIHVuIGRlYmF0ZSB2aXZvIGVuIGxhIHRlb3LDrWEgcG9sw610aWNhLiBKYXNvbiBCcmVubmFuLCBlbiAqQWdhaW5zdCBEZW1vY3JhY3kqICgyMDE2KSwgZGVmaWVuZGUgZm9ybWFzIGRlIGVwaXN0b2NyYWNpYS4gT3Ryb3MgYXV0b3JlcywgY29tbyBEYXZpZCBFc3RsdW5kLCBhcmd1bWVudGFuIHF1ZSBsYSBhdXRvcmlkYWQgZGVtb2Nyw6F0aWNhIHB1ZWRlIHRlbmVyIHVuIHZhbG9yIGVwaXN0w6ltaWNvIHNpbiBlbnRyZWdhciBlbCBwb2RlciBhIGxvcyBleHBlcnRvcy4gTG9nb0RlbW9jcmFjaWEgc2UgYWNlcmNhIG3DoXMgYSBlc3RhIHNlZ3VuZGEgbMOtbmVhLCBwb3JxdWUgcG9uZSBhIGNpdWRhZGFub3MgY29tdW5lcyBlbiBsYSBkZWNpc2nDs24gZmluYWwsIHBlcm8gbGEgb2JqZWNpw7NuIHNpZ3VlIGVuIHBpZSB5IGV4aWdlIHJlc3B1ZXN0YXMuCgpQYXJhIHJlc3BvbmRlcmxhIGhheSBxdWUgc2VwYXJhciBlc3RhIHByb3B1ZXN0YSBkZSBsYXMgZm9ybWFzIGhpc3TDs3JpY2FzIGVsaXRpc3Rhcy4KCi0tLQoKIyMgTm8gZXMgdW4gdm90byBjZW5zaXRhcmlvIG5pIGNhcGFjaXRhcmlvCgpIaXN0w7NyaWNhbWVudGUgZXhpc3RpZXJvbiBzaXN0ZW1hcyAqKmNlbnNpdGFyaW9zKiosIHF1ZSBjb25kaWNpb25hYmFuIGVsIHZvdG8gYSBsYSByaXF1ZXphLCB5ICoqY2FwYWNpdGFyaW9zKiosIHF1ZSBsbyBjb25kaWNpb25hYmFuIGEgbGEgaW5zdHJ1Y2Npw7NuIG8gYSBsYSBzdXB1ZXN0YSBjYXBhY2lkYWQuIEVuIGVzcGHDsW9sIHNlIGxvcyBzdWVsZSBsbGFtYXIganVudG9zICJ2b3RvIGNlbnNvY2FwYWNpdGFyaW8iLgoKSm9obiBTdHVhcnQgTWlsbCwgZW4gKkNvbnNpZGVyYWNpb25lcyBzb2JyZSBlbCBnb2JpZXJubyByZXByZXNlbnRhdGl2byogKDE4NjEpLCBwcm9wdXNvIGVsICoqdm90byBwbHVyYWwqKjogZGFyIG3DoXMgdm90b3MgYSBxdWllbmVzIHR1dmllcmFuIG1heW9yIGluc3RydWNjacOzbi4gRXMgdW5hIGZvcm1hIGRlIHBvbmRlcmFjacOzbiBwb3IgZWR1Y2FjacOzbiwgeSBoYSBzaWRvIG11eSBjcml0aWNhZGEuCgpFc29zIG1vZGVsb3Mgc29uIHByb2JsZW3DoXRpY29zIHBvcnF1ZToKCjEuICoqQ29uZnVuZGVuIGVkdWNhY2nDs24gZm9ybWFsIGNvbiBjb21wZXRlbmNpYSBlc3BlY8OtZmljYS4qKiBVbiB0w610dWxvIGdlbmVyYWwgbm8gZGEgY3JpdGVyaW8gdMOpY25pY28gc29icmUgY3VhbHF1aWVyIHByb2JsZW1hIHDDumJsaWNvLgoyLiAqKlBlcnBldMO6YW4gZGVzaWd1YWxkYWRlcyBlc3RydWN0dXJhbGVzLioqIEV4Y2x1eWVuIG8gZGV2YWzDumFuIGEgcXVpZW5lcyB0dXZpZXJvbiBtZW5vcyBhY2Nlc28gYSBsYSBlZHVjYWNpw7NuLgozLiAqKkplcmFycXVpemFuIG1vcmFsbWVudGUgYSBsYSBjaXVkYWRhbsOtYS4qKiBEaXZpZGVuIGEgbGEgcG9ibGFjacOzbiBlbiBjYXRlZ29yw61hcyBmaWphcyBkZSBjaXVkYWRhbm9zICJhcHRvcyIgZSAiaW5hcHRvcyIuCgpMYSBwcm9wdWVzdGEgZGUgTG9nb0RlbW9jcmFjaWEgc2UgZGlmZXJlbmNpYSBlbiBxdWUgZWwgcGVzbyBubyBzZSBhc2lnbmEgYSBwZXJzb25hcyBwb3Igc3UgZXN0YXR1cywgc2lubyBhICoqY8OhbWFyYXMqKiBjb24gZnVuY2lvbmVzIGRpc3RpbnRhczogcmVwcmVzZW50YWNpw7NuLCBjb25vY2ltaWVudG8gdMOpY25pY28geSBkZWxpYmVyYWNpw7NuIGNpdWRhZGFuYS4gTmluZ3VuYSBwZXJzb25hIHRpZW5lIG3DoXMgdm90b3MgcG9yIHRlbmVyIG3DoXMgZXN0dWRpb3MuIEF1biBhc8OtLCBxdWllbmVzIGNyaXRpcXVlbiBxdWUgZWwgUGFuZWwgZGUgRXhwZXJ0b3MgdGllbmUgdW5hIHBvbmRlcmFjacOzbiBlc3BlY2lhbCB0ZW5kcsOhbiB1biBwdW50bywgeSBsYSByZXNwdWVzdGEgZGViZSBzZXIgdHJhbnNwYXJlbnRlLgoKLS0tCgojIyBDw7NtbyBzZSBwcm9wb25lIHJlc3BvbmRlcgoKIyMjIFBhbmVsIGRlIEV4cGVydG9zOiBzZWxlY2Npw7NuIHJlZ2xhZGEgeSBkaXZlcnNhCgpQYXJhIGV2aXRhciBxdWUgbG9zIHBvbMOtdGljb3MgZWxpamFuIGV4cGVydG9zIGFmaW5lcywgc2UgcHJvcG9uZSB1bmEgc2VsZWNjacOzbiByZWdsYWRhLCBhcG95YWRhIGVuIGhlcnJhbWllbnRhcyBhbGdvcsOtdG1pY2FzIHF1ZSBldmFsw7plbiBiYXNlcyBkZSBkYXRvcyBjaWVudMOtZmljYXMgeSB0w6ljbmljYXMuCgotIEluY29ycG9yYXLDrWEgY3VvdGFzIGRlICoqZGl2ZXJzaWRhZCBlcGlzdMOpbWljYSoqOiBzYWJlcmVzIHTDqWNuaWNvcyBhcGxpY2Fkb3MsIGNvbm9jaW1pZW50byBlbXDDrXJpY28gZXN0cnVjdHVyYWRvIHkgcGVyaXRvcyBkZWwgdGVycml0b3JpbyBhZmVjdGFkbywgcGFyYSBubyBkZXBlbmRlciBzb2xvIGRlIGxhIGFjYWRlbWlhIGRlbCBub3J0ZSBnbG9iYWwuCi0gRXhpZ2lyw61hICoqcGFyZXMgY29uIGVuZm9xdWVzIGNvbnRyYXB1ZXN0b3MqKiwgcGFyYSBkYXIgY2FiaWRhIGFsIHBsdXJhbGlzbW8geSBhIGRpc3RpbnRvcyByaWVzZ29zLgotIEVsIHByb2Nlc28gc2Vyw61hICoqcMO6YmxpY28geSBhdWRpdGFibGUqKi4gTGEgcGFydGljaXBhY2nDs24gZGUgY2FkYSBleHBlcnRvIHNlcsOtYSBleGNsdXNpdmEgeSB0ZW1wb3JhbCwgcGFyYSBlc2EgbGV5IGVzcGVjw61maWNhLgoKUXVlZGEgYWJpZXJ0YSB1bmEgcHJlZ3VudGE6IHF1aWVuIGRpc2XDsWEgZWwgcHJvY2VkaW1pZW50byBpbmZsdXllIGVuIHF1acOpbmVzIHJlc3VsdGFuIGVsZWdpZG9zLCBwb3IgbG8gcXVlIGVzZSBkaXNlw7FvIGRlYmUgc2VyIGFiaWVydG8gYSByZXZpc2nDs24uCgojIyMgQ29uZ3Jlc28gVmlydHVhbDogY2FwYWNpdGFjacOzbiB5IGF1ZGl0b3LDrWEKClNlIGNvbmZvcm1hcsOtYSBwb3Igc29ydGVvIGVzdHJhdGlmaWNhZG8uIFBhcmEgdm90YXIsIGVsIGNpdWRhZGFubyBubyBuZWNlc2l0YXLDrWEgdW4gdMOtdHVsbyBwcmV2aW8uIExvIGFjb21wYcOxYXLDrWEgdW4gKip0dXRvciBjb2duaXRpdm8gcGVyc29uYWxpemFkbyoqLCBlbCBSZXkgRmlsw7Nzb2ZvLCBxdWUgYWRhcHRhcsOtYSBsYSBleHBsaWNhY2nDs24gZGUgbGEgbGV5IGEgc3UgcHVudG8gZGUgcGFydGlkYSwgY29uIHNpbXVsYWNpb25lcyBkZSBpbXBhY3RvIHkgdW5hIGV2YWx1YWNpw7NuIGRlIGNvbXByZW5zacOzbiBhbnRlcyBkZWwgdm90by4KClBhcmEgcXVlIGVsIHR1dG9yIG5vIGluY2xpbmUgbGEgcG9zdHVyYSBkZWwgY2l1ZGFkYW5vLCBzZSBwcm9wb25lIHF1ZSBzdXMgbWF0ZXJpYWxlcyBzZWFuIHDDumJsaWNvcyB5IGxvcyBhdWRpdGUgdW4gY29taXTDqSBkZSB0ZWNuw7Nsb2dvcywgcGVkYWdvZ29zIHkgY2l1ZGFkYW5vcy4gQWwgZmluYWwgc2UgZW1pdGlyw61hIHVuICoqcmVwb3J0ZSBkZSBiYWxhbmNlIGFyZ3VtZW50YWwqKiwgcXVlIGRvY3VtZW50YXLDrWEgcXXDqSB2aXNpb25lcyB5IGNvbnRyYWFyZ3VtZW50b3Mgc2UgcHJlc2VudGFyb24uIERvY3VtZW50YXIgcGx1cmFsaXNtbyBubyBlcyBsbyBtaXNtbyBxdWUgZ2FyYW50aXphciBuZXV0cmFsaWRhZDogbmluZ3VuYSBoZXJyYW1pZW50YSBwdWVkZSBhc2VndXJhciB1bmEgbmV1dHJhbGlkYWQgYWJzb2x1dGEsIHkgcG9yIGVzbyBsYSBhdWRpdG9yw61hIGV4dGVybmEgZXMgcGFydGUgZGVsIGRpc2XDsW8uCgotLS0KCiMjIEhlY2hvcyB5IHZhbG9yZXMKClVuYSB0ZW5zacOzbiBkZSBmb25kbyBtZXJlY2UgbWVuY2nDs24uIFVuYSBkZWNpc2nDs24gcG9sw610aWNhIG1lemNsYSAqKmhlY2hvcyoqIChxdcOpIG9jdXJyaXLDoSBzaSBhZG9wdGFtb3MgdW5hIG1lZGlkYSkgeSAqKnZhbG9yZXMqKiAocXXDqSBjb25zZWN1ZW5jaWFzIHF1ZXJlbW9zIHkgY3XDoWxlcyB0b2xlcmFtb3MpLgoKTG9zIGV4cGVydG9zIHRpZW5lbiB1bmEgY29tcGV0ZW5jaWEgZXNwZWNpYWwgcGFyYSBsbyBwcmltZXJvLiBObyBsYSB0aWVuZW4gcGFyYSBsbyBzZWd1bmRvOiBkZWNpZGlyIGN1w6FudG8gcmllc2dvIGFjZXB0YW1vcywgbyBhIHF1acOpbiBwcm90ZWdlbW9zIHByaW1lcm8sIGVzIHVuYSBjdWVzdGnDs24gZGUgdmFsb3JlcyBkb25kZSBsYSB2b3ogZGUgY2FkYSBjaXVkYWRhbm8gcGVzYSBpZ3VhbC4KCkVzdGEgZGlzdGluY2nDs24gcG9uZSB1biBsw61taXRlIGEgbGEgcG9uZGVyYWNpw7NuIGRlbCBQYW5lbCBkZSBFeHBlcnRvcy4gU3Ugdm90byBlcyBtw6FzIGRlZmVuZGlibGUgcGFyYSBldmFsdWFyIHZpYWJpbGlkYWQgeSByaWVzZ29zIHTDqWNuaWNvcyBxdWUgcGFyYSByZXNvbHZlciBwcmVmZXJlbmNpYXMgbW9yYWxlcywgcXVlIGNvcnJlc3BvbmRlbiBhIGxhIEZhc2UgMSBkZWwgbW9kZWxvLCBsYSBkZWwgdm90byBjdWFkcsOhdGljby4gRXMgdW5hIGRlIGxhcyBwcmVndW50YXMgYWJpZXJ0YXMgZGVsIGRpc2XDsW8sIHkgZXN0w6EgZW4gZWwgZXNww61yaXR1IGRlICpUaXBvcyBsw7NnaWNvcyB5IG5pdmVsZXMgZGUgYWJzdHJhY2Npw7NuKjogbm8gY29uZnVuZGlyIGVsIG5pdmVsIGRlIGxvcyBoZWNob3MgY29uIGVsIGRlIGxvcyB2YWxvcmVzLgoKLS0tCgojIyBMYSBkZWxlZ2FjacOzbiB5YSBleGlzdGUKCkxhcyBkZW1vY3JhY2lhcyByZXByZXNlbnRhdGl2YXMgeWEgZGVsZWdhbiBkZWNpc2lvbmVzIGRlIGFsdGEgY29tcGxlamlkYWQgZW4gaW5zdGl0dWNpb25lcyBlc3BlY2lhbGl6YWRhcywgY29tbyBsb3MgYmFuY29zIGNlbnRyYWxlcywgbG9zIHRyaWJ1bmFsZXMgY29uc3RpdHVjaW9uYWxlcyBvIGxhcyBhdXRvcmlkYWRlcyBzYW5pdGFyaWFzLiBZIGxvcyBwYXJsYW1lbnRvcyBzdWVsZW4gY29udm9jYXIgYSBleHBlcnRvcyBlbiBsYXMgY29taXNpb25lcyBsZWdpc2xhdGl2YXMsIGF1bnF1ZSBzdSBwZXNvIHJlYWwgc29icmUgbGEgZGVjaXNpw7NuIHZhcsOtYSB5IG5vIHNpZW1wcmUgZXMgdmlzaWJsZS4KCkxvZ29EZW1vY3JhY2lhIHByb3BvbmUgZm9ybWFsaXphciB5IHRyYW5zcGFyZW50YXIgZXNhIGRlbGVnYWNpw7NuLCB5IHN1bWFyIGFsIENvbmdyZXNvIFZpcnR1YWwgY29tbyBjb250cmFwZXNvIGNpdWRhZGFuby4gTG9zIHBvbMOtdGljb3MgZmlqYW4gcHJpb3JpZGFkZXMsIGxvcyBleHBlcnRvcyBhcG9ydGFuIHJpZ29yIHTDqWNuaWNvIGJham8gcmVnbGFzIHDDumJsaWNhcywgeSBsb3MgY2l1ZGFkYW5vcyBjb211bmVzLCBmb3JtYWRvcyBjb24gYXl1ZGEgZGUgdW4gdHV0b3IsIHBhcnRpY2lwYW4gZW4gbGEgZGVjaXNpw7NuIGZpbmFsLgoKLS0tCgojIyBQYXJhIHJlY29yZGFyCgotICoqTm8gZXMgdW4gdm90byBjZW5zaXRhcmlvIG5pIGNhcGFjaXRhcmlvLioqIEVsIHBlc28gbm8gc2UgYXNpZ25hIGEgcGVyc29uYXMgcG9yIHN1IHTDrXR1bG8gbyBlc3RhdHVzLCBzaW5vIGEgY8OhbWFyYXMgY29uIGZ1bmNpb25lcyBkaXN0aW50YXMuCi0gKipFbCB2b3RvIHNpbXBsZSB0aWVuZSB1biBsw61taXRlKiogcGFyYSBkZWNpc2lvbmVzIGRlIGFsdGEgY29tcGxlamlkYWQgdMOpY25pY2EsIHBlcm8gZXNvIG5vIHBydWViYSBxdWUgb3RyYSByZWdsYSBzZWEgbWVqb3Igc2luIGNvc3Rvcy4KLSAqKkxhIG9iamVjacOzbiBlcGlzdG9jcsOhdGljYSBzaWd1ZSB2aWdlbnRlLioqIExhIHJlc3B1ZXN0YSBkZWwgbW9kZWxvIGVzIGluY2x1aXIgYWwgY2l1ZGFkYW5vIGNvbcO6biBlbiBsYSBkZWNpc2nDs24gZmluYWwsIHkgbGEgZGlzY3VzacOzbiBzb2JyZSBoZWNob3MgeSB2YWxvcmVzIG1hcmNhIGhhc3RhIGTDs25kZSBsbGVnYSBlbCBwZXNvIGRlIGxvcyBleHBlcnRvcy4KCi0tLQoKIyMgQ29uZXhpb25lcwoKLSAqKkVsIG1vZGVsbyBkZSBMb2dvRGVtb2NyYWNpYToqKiBlbCBkaXNlw7FvIGNvbXBsZXRvLCBjb24gc3VzIHRyZXMgcGlsYXJlcyB5IGxhIEZhc2UgMS4KLSAqKlZvdGFjacOzbiBjdWFkcsOhdGljYToqKiBlbCBtZWNhbmlzbW8gcHJvcHVlc3RvIHBhcmEgbGFzIGRlY2lzaW9uZXMgZGUgcHJlZmVyZW5jaWEuCi0gKipHb2Jlcm5hbnphIGNvbnN0aXR1Y2lvbmFsOioqIHBlc29zLCBlbm1pZW5kYXMgeSB2w6FsdnVsYXMgZGUgZXNjYXBlLgotICoqSW5jZW50aXZvcywgYW50aS1jYXB0dXJhIHkgZWNvbm9tw61hIGRlbCBtb2RlbG86KiogY8OzbW8gc2UgcHJvdGVnZSBlbCBkaXNlw7FvLgotICoqVGlwb3MgbMOzZ2ljb3MgeSBuaXZlbGVzIGRlIGFic3RyYWNjacOzbjoqKiBkaXN0aW5ndWlyIGhlY2hvcyBkZSB2YWxvcmVzIGVzIGRpc3Rpbmd1aXIgbml2ZWxlcy4KCi0tLQoKIyMgUmVmZXJlbmNpYXMKCi0gQnJlbm5hbiwgSi4gKDIwMTYpLiAqQWdhaW5zdCBEZW1vY3JhY3kqLiBQcmluY2V0b24gVW5pdmVyc2l0eSBQcmVzcy4KLSBFc3RsdW5kLCBELiAoMjAwOCkuICpEZW1vY3JhdGljIEF1dGhvcml0eTogQSBQaGlsb3NvcGhpY2FsIEZyYW1ld29yayouIFByaW5jZXRvbiBVbml2ZXJzaXR5IFByZXNzLgotIE1pbGwsIEouIFMuICgxODYxKS4gKkNvbnNpZGVyYXRpb25zIG9uIFJlcHJlc2VudGF0aXZlIEdvdmVybm1lbnQqLiBMb25kcmVzOiBQYXJrZXIsIFNvbiwgYW5kIEJvdXJuLgo="

# ======================= PROGRAMA =======================
import shutil, sys, base64
BACKUP = ".backup_mas_alla"
DOC_FILE = '02-Mas-Alla-De-Una-Persona-Un-Voto.md'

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
    for r in ('public', '.'):
        if os.path.exists(os.path.join(r, 'assets', 'js', 'academy-math.js')):
            return True, 'formulas (KaTeX) instaladas: el documento usa $...$ y $$...$$'
    return False, 'este documento usa formulas ($$...$$). Instala primero instalar_matematicas.py (si no, las formulas se verian como texto TeX).'

def cmd_plan(roots):
    ok, msg = engine_ok(); print(('Motor: ' if ok else 'AVISO: ') + msg + '\n')
    for r in roots:
        p = build(r); print('Plan para %s' % r)
        for n in p['notes']: print('  ' + n)
        print('  Archivos nuevos: %d. Archivos que se escriben en total: %d. Arbol: %d entradas.\n' % (len(p['new']), len(p['writes']), len(p['tree'])))
        f0 = [e for e in p['tree'] if e['folder'] == p['tree'][[x['file'] for x in p['tree']].index(p['new'][0])]['folder']]
        for e in f0: print('    %2d  %s' % (e['order'], e['title']))
        print()
    print('No se cambio nada. Para aplicar:  python3 instalar_mas_alla.py --aplicar')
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
    print('Listo. Copia de seguridad en %s/ (deshacer: python3 instalar_mas_alla.py --undo).' % BACKUP)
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

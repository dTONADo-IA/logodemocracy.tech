#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
instalar_modelo.py - Revisa "El modelo de LogoDemocracia" y lo divide en 2 partes de ~4 min.

  python3 instalar_modelo.py --plan      muestra que haria (no cambia nada)
  python3 instalar_modelo.py --aplicar   aplica (copia de seguridad en .backup_modelo/)
  python3 instalar_modelo.py --undo      deshace todo

Presenta el modelo como propuesta (no como sistema en funcionamiento), agrega "Que es hoy y que es propuesta",
atribuye el voto cuadratico (Lalley y Weyl 2018), mantiene las formulas en LaTeX (requiere instalar_matematicas.py), agrega Preguntas
abiertas, Conexiones y Referencias, y unifica el nombre "LogoDemocracia".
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

DOC_B64 = "IyBFbCBtb2RlbG8gZGUgTG9nb0RlbW9jcmFjaWEKCiMjIFByZWd1bnRhIGNlbnRyYWwKCsK/Q8OzbW8gZGlzZcOxYXIgdW4gc2lzdGVtYSBkZW1vY3LDoXRpY28gcXVlIGZ1bmNpb25lIGNvbW8gdW4gZWNvc2lzdGVtYSBjb250aW51byBkZSBkZWxpYmVyYWNpw7NuLCBpbnRlZ3JhbmRvIGxhIHJlcHJlc2VudGFjacOzbiBjaXVkYWRhbmEsIGVsIGNvbm9jaW1pZW50byB0w6ljbmljbyBlc3BlY2lhbGl6YWRvIHkgbGEgcGFydGljaXBhY2nDs24gaW5mb3JtYWRhPwoKIyMgSWRlYSBjZW50cmFsCgpMYSBkZW1vY3JhY2lhIHJlcHJlc2VudGF0aXZhIGVuZnJlbnRhIHVuYSBjb21wbGVqaWRhZCBjcmVjaWVudGU6IGxvcyBhc3VudG9zIHDDumJsaWNvcyBleGlnZW4gY2FkYSB2ZXogbcOhcyBjb25vY2ltaWVudG8gdMOpY25pY28sIHkgbGEgY2l1ZGFkYW7DrWEgZGlzcG9uZSBkZSBwb2NvIHRpZW1wbyB5IGRlIHBvY2FzIGhlcnJhbWllbnRhcyBwYXJhIGZvcm1hcnNlIHVuYSBvcGluacOzbiBpbmZvcm1hZGEuCgpMb2dvRGVtb2NyYWNpYSBwcm9wb25lIG5vIGRlc3RydWlyIGxhIHJlcHJlc2VudGFjacOzbiBwb2zDrXRpY2EsIHNpbm8gY29tcGxlbWVudGFybGEgY29uIHVuYSAqKmFycXVpdGVjdHVyYSBkZSB0cmVzIHBpbGFyZXMqKiB5IHVuYSAqKmRpdmlzacOzbiBmdW5jaW9uYWwgZGUgbGFzIGRlY2lzaW9uZXMqKi4KCkVsIG1vZGVsbyBwYXJ0ZSBkZSBxdWUgbm8gdG9kYXMgbGFzIGRlY2lzaW9uZXMgcMO6YmxpY2FzIHNvbiBkZSBsYSBtaXNtYSBuYXR1cmFsZXphOgoKMS4gKipEZWNpc2lvbmVzIGRlIHByZWZlcmVuY2lhIHkgcHJpb3JpemFjacOzbi4qKiBTZSBwcm9wb25lIHJlc29sdmVybGFzIGNvbiAqKnZvdG8gY3VhZHLDoXRpY28gKFFWKSoqLCBxdWUgcGVybWl0ZSBleHByZXNhciBsYSBpbnRlbnNpZGFkIGRlbCBpbnRlcsOpcy4KMi4gKipEZWNpc2lvbmVzIGRlIGRpc2XDsW8gbGVnaXNsYXRpdm8geSBmYWN0aWJpbGlkYWQgdMOpY25pY2EuKiogU2UgcHJvcG9uZSByZXNvbHZlcmxhcyBjb24gdW5hICoqZnVuY2nDs24gZGUgZGVjaXNpw7NuIHBvbmRlcmFkYSAoUikqKiBxdWUgaW50ZWdyYSBhIHBvbMOtdGljb3MgZWxlY3RvcywgZXhwZXJ0b3MgYWNyZWRpdGFkb3MgeSBjaXVkYWRhbm9zIGNhcGFjaXRhZG9zICJqdXN0byBhIHRpZW1wbyIuCgojIyBRdcOpIGVzIGhveSB5IHF1w6kgZXMgcHJvcHVlc3RhCgpFc3RlIGRvY3VtZW50byBkZXNjcmliZSB1biAqKmRpc2XDsW8gaW5zdGl0dWNpb25hbCBwcm9wdWVzdG8qKi4gTm8gZXMgdW4gc2lzdGVtYSBlbiBmdW5jaW9uYW1pZW50by4KCkhveSBleGlzdGVuIGVuIGxhIHBsYXRhZm9ybWEgaGVycmFtaWVudGFzIGRlIGFuw6FsaXNpcyB5IGRlIGZvcm1hY2nDs246IExPR09TLCBTT1BISUEsIGxhIEFjYWRlbWlhIHkgZWwgUmV5IEZpbMOzc29mby4gRWwgdm90byBjdWFkcsOhdGljbywgZWwgQ29uZ3Jlc28gVmlydHVhbCwgZWwgUGFuZWwgZGUgRXhwZXJ0b3MsIGxhIGZ1bmNpw7NuIFIgeSBlbCBpbmRpY2Fkb3IgSUdERSBxdWUgc2UgZGVzY3JpYmVuIGFxdcOtIHNvbiBwYXJ0ZSBkZWwgZGlzZcOxbywgbm8gZnVuY2lvbmVzIGRpc3BvbmlibGVzLiBQb3IgZXNvIGVsIHRleHRvIHVzYSBlbCBjb25kaWNpb25hbCB5IGVsIHZlcmJvICJwcm9wb25lciIuCgotLS0KCiMjIEVsIG1hcGEgbm8gZXMgZWwgdGVycml0b3JpbwoKRWwgcHJpbmNpcGlvIGRlbCBkb2N1bWVudG8gKkVsIG1hcGEgbm8gZXMgZWwgdGVycml0b3Jpbyogc2lydmUgcGFyYSBvcmRlbmFyIGVzdGUgZGlhZ27Ds3N0aWNvOgoKLSAqKkxhIGRlbW9jcmFjaWEgaWRlYWwgZXMgdW4gbWFwYToqKiB1biBtb2RlbG8gYmFzYWRvIGVuIGxhIGlndWFsZGFkIG1vcmFsLCBsYSBkZWxpYmVyYWNpw7NuIGNvbGVjdGl2YSB5IHVuYSBkaXN0cmlidWNpw7NuIGp1c3RhIGRlbCBwb2Rlci4KLSAqKkxhIGRlbW9jcmFjaWEgcmVwcmVzZW50YXRpdmEsIHRhbCBjb21vIHNlIHByYWN0aWNhLCBlcyBlbCB0ZXJyaXRvcmlvOioqIGFsbMOtIG9wZXJhbiBsb3Mgc2VzZ29zIGNvZ25pdGl2b3MsIGxhIGNhcHR1cmEgcG9yIGdydXBvcyBkZSBpbnRlcsOpcywgZWwgbG9iYnkgeSBsYSBkZW1hZ29naWEgZWxlY3RvcmFsLgoKQ3VhbmRvIGVsIHRlcnJpdG9yaW8gc2UgYWxlamEgZGVsIG1hcGEsIG5vIGJhc3RhIGNvbiBkZWZlbmRlciBlbCBtYXBhLiBIYXkgcXVlIHJldmlzYXIgY8OzbW8gZXN0w6EgY29uc3RydWlkbyBlbCB0ZXJyaXRvcmlvLCBlcyBkZWNpciwgc3VzIGluc3RpdHVjaW9uZXMgeSBwcm9jZWRpbWllbnRvcy4KCkVsIHByaW5jaXBpbyBzZSBhcGxpY2EgdGFtYmnDqW4gYSBlc3RlIGRvY3VtZW50by4gRWwgbW9kZWxvIGRlIExvZ29EZW1vY3JhY2lhIGVzIGEgc3UgdmV6IHVuIG1hcGE6IHVuYSByZXByZXNlbnRhY2nDs24gc2ltcGxpZmljYWRhIGRlIGPDs21vIHBvZHLDrWEgZnVuY2lvbmFyIHVuYSBkZW1vY3JhY2lhIG1lam9yLiBEZWJlIGNvbnRyYXN0YXJzZSBjb24gZWwgdGVycml0b3JpbyBtZWRpYW50ZSBwaWxvdG9zLCBldmlkZW5jaWEgeSBjcsOtdGljYS4KCi0tLQoKIyMgRGVtb2NyYWNpYSBjb21vIGNvbXVuaWNhY2nDs24KCkrDvHJnZW4gSGFiZXJtYXMgc29zdGllbmUgcXVlIGxhcyBkZWNpc2lvbmVzIGNvbGVjdGl2YXMgZ2FuYW4gbGVnaXRpbWlkYWQgY3VhbmRvIHB1ZGllcm9uIGRpc2N1dGlyc2UgcMO6YmxpY2FtZW50ZSwgZW4gY29uZGljaW9uZXMgZGUgbGliZXJ0YWQgZSBpZ3VhbGRhZCB5IGNvbiBhcmd1bWVudG9zIHF1ZSBjdWFscXVpZXJhIHB1ZWRlIGV2YWx1YXIuCgpMb2dvRGVtb2NyYWNpYSBjb25jaWJlIGVsIGdvYmllcm5vIGNvbW8gdW5hIGNvbnZlcnNhY2nDs24gY29udGludWEgZSBpbmZvcm1hZGEuIFBhcmEgcXVlIGVzYSBjb252ZXJzYWNpw7NuIG5vIGRlZ2VuZXJlIGVuIHJ1aWRvLCBlbCBkaXNlw7FvIHByb3BvbmUgaGVycmFtaWVudGFzIGRpc3RpbnRhcyBzZWfDum4gZWwgdGlwbyBkZSBkZWNpc2nDs24uCgotLS0KCiMjIERvcyB0aXBvcyBkZSBkZWNpc2lvbmVzCgpVbiBwcm9ibGVtYSBkZSBsYXMgZGVtb2NyYWNpYXMgYWN0dWFsZXMgZXMgYXBsaWNhciBlbCBtaXNtbyBpbnN0cnVtZW50bywgZWwgdm90byBiaW5hcmlvIHNpbXBsZSAoInVuYSBwZXJzb25hLCB1biB2b3RvIiksIGEgcHJvYmxlbWFzIGRlIG5hdHVyYWxlemEgbXV5IGRpc3RpbnRhLiBFbCBtb2RlbG8gcHJvcG9uZSB1biBmbHVqbyBlbiBkb3MgZmFzZXM6CgpgYGAKRkFTRSAxOiBQUkVGRVJFTkNJQVMgWSBBR0VOREEgICDihpIgICBGQVNFIDI6IERJU0XDkU8gWSBBUFJPQkFDScOTTgpWb3RvIGN1YWRyw6F0aWNvIChRVikgICAgICAgICAgICAgICAgRnVuY2nDs24gcG9uZGVyYWRhIChSKQpNaWRlIGludGVuc2lkYWQgeSBwcmlvcmlkYWRlcyAgICAgICBQb2zDrXRpY29zICsgRXhwZXJ0b3MgKyBDb25ncmVzbyBWaXJ0dWFsCmBgYAoKLS0tCgojIyBGYXNlIDE6IHByZWZlcmVuY2lhcyB5IHZvdG8gY3VhZHLDoXRpY28KCkVuIGRlY2lzaW9uZXMgZGUgcHJlZmVyZW5jaWEsIGNvbW8gbGEgYWdlbmRhIGxlZ2lzbGF0aXZhLCBsYSBkaXN0cmlidWNpw7NuIGRlbCBwcmVzdXB1ZXN0byBvIGxhIHByb3RlY2Npw7NuIGRlIG1pbm9yw61hcywgZWwgdm90byBzaW1wbGUgZXMgY2llZ28gYSBsYSBpbnRlbnNpZGFkLiBQZXNhIGlndWFsIHVuIHZvdG8gZGUgcHJlZmVyZW5jaWEgbGV2ZSBxdWUgZWwgZGUgdW5hIGNvbXVuaWRhZCBwYXJhIGxhIGN1YWwgZWwgYXN1bnRvIGVzIHZpdGFsLgoKUGFyYSBlc3RhcyBkZWNpc2lvbmVzIHNlIHByb3BvbmUgZWwgKip2b3RvIGN1YWRyw6F0aWNvKiouIFN0ZXZlbiBMYWxsZXkgeSBFLiBHbGVuIFdleWwgbG8gZm9ybWFsaXphcm9uIGVuIHVuIGFydMOtY3VsbyBkZSAyMDE4LCB5IEVyaWMgUG9zbmVyIHkgV2V5bCBsbyBkaXZ1bGdhcm9uIGVuIGVsIGxpYnJvICpSYWRpY2FsIE1hcmtldHMqICgyMDE4KS4KCiMjIyBDw7NtbyBmdW5jaW9uYQoKQSBjYWRhIHZvdGFudGUgc2UgbGUgYXNpZ25hIHVuIHByZXN1cHVlc3RvIGZpam8gZGUgY3LDqWRpdG9zIGRlIHZvdG8uIEVsIGNvc3RvIGRlIGVtaXRpciAkTiQgdm90b3Mgc29icmUgdW4gbWlzbW8gdGVtYSBjcmVjZSBkZSBmb3JtYSBjdWFkcsOhdGljYToKCiQkXHRleHR7Q29zdG8gZW4gY3LDqWRpdG9zfSA9IE5eMiQkCgotIDEgdm90byA9IDEgY3LDqWRpdG8KLSAyIHZvdG9zID0gNCBjcsOpZGl0b3MKLSAzIHZvdG9zID0gOSBjcsOpZGl0b3MKLSA1IHZvdG9zID0gMjUgY3LDqWRpdG9zCgpRdWllbiBzZSBwcmVvY3VwYSBtdWNobyBwb3IgdW4gdGVtYSBwdWVkZSBjb25jZW50cmFyIGNyw6lkaXRvcyBlbiDDqWwsIGEgY2FtYmlvIGRlIHJlbnVuY2lhciBhIHBlc2FyIGVuIG90cm9zLgoKIyMjIEFwbGljYWNpb25lcyBwcm9wdWVzdGFzCgoxLiAqKkFnZW5kYSBsZWdpc2xhdGl2YS4qKiBDaXVkYWRhbm9zIHkgcmVwcmVzZW50YW50ZXMgYXNpZ25hcsOtYW4gY3LDqWRpdG9zIGEgbG9zIHByb3llY3RvcyBxdWUgY29uc2lkZXJhbiBwcmlvcml0YXJpb3MsIGxvIHF1ZSBtb3N0cmFyw61hIHVuIG1hcGEgZGUgdXJnZW5jaWFzIG3DoXMgZmlubyBxdWUgdW5hIHNpbXBsZSBtYXlvcsOtYS4KMi4gKipQcmVzdXB1ZXN0b3MgcGFydGljaXBhdGl2b3MuKiogUGVybWl0aXLDrWEgYSBzZWN0b3JlcyBydXJhbGVzIG8gdnVsbmVyYWJsZXMgY29uY2VudHJhciBjcsOpZGl0b3MgZW4gb2JyYXMgZGUgYWx0YSBuZWNlc2lkYWQgbG9jYWwsIGNvbW8gdW4gcHVlbnRlIG8gdW5hIHJlZCBkZSBhZ3VhLgozLiAqKlByb3RlY2Npw7NuIGRlIG1pbm9yw61hcy4qKiBEYXLDrWEgYSBsYXMgY29tdW5pZGFkZXMgZGlyZWN0YW1lbnRlIGFmZWN0YWRhcyBwb3IgdW5hIG5vcm1hIHVuIG1vZG8gZGUgY29uY2VudHJhciBzdSB2b3ogZW4gZXNhIGNhdXNhLgoKSGF5IHF1ZSB0ZW5lciBwcmVzZW50ZSBxdWUgZWwgdm90byBjdWFkcsOhdGljbyBubyByZXN1ZWx2ZSBwb3Igc8OtIHNvbG8gbG9zIHByb2JsZW1hcyBkZSBsYSBkZW1vY3JhY2lhLiBSZXF1aWVyZSB2ZXJpZmljYXIgcXVlIGNhZGEgcGVyc29uYSB2b3RlIHVuYSBzb2xhIHZleiwgeSBzdSByZXN1bHRhZG8gcHVlZGUgZGlzdG9yc2lvbmFyc2Ugc2kgZ3J1cG9zIHNlIGNvbHVkZW4gbyBzaSBsb3MgY3LDqWRpdG9zIHNlIGNvbmNlbnRyYW4gZW4gcG9jYXMgbWFub3MuIE1lZGlyIGxhIGludGVuc2lkYWQgdGFtcG9jbyBlcyBsbyBtaXNtbyBxdWUgbWVkaXIgbGEgaW1wb3J0YW5jaWEuIFNvbiBwcm9ibGVtYXMgYWJpZXJ0b3MgcXVlIHVuIHBpbG90byBkZWJlcsOtYSBlbmZyZW50YXIuCgotLS0KCiMjIEZhc2UgMjogY29tcGxlamlkYWQgdMOpY25pY2EgZSBpbnN0cnVjY2nDs24gY2l1ZGFkYW5hCgpDdWFuZG8gbGEgY29udmVyc2FjacOzbiBwYXNhIGRlIHF1w6kgcHJpb3JpemFyIGEgY8OzbW8gcmVkYWN0YXIgeSBldmFsdWFyIHVuYSBsZXkgY29tcGxlamEsIGNvbW8gZW4gZW5lcmfDrWEsIHRyaWJ1dGFjacOzbiwgYmlvc2VndXJpZGFkIG8gcmVndWxhY2nDs24gZGUgSUEsIGxhIG9waW5pw7NuIHNvbGEgbm8gYmFzdGEuIFNlIG5lY2VzaXRhbiBldmlkZW5jaWEsIHZpYWJpbGlkYWQgdMOpY25pY2EgeSBkZWxpYmVyYWNpw7NuIHJpZ3Vyb3NhLgoKIyMjIFVuIGluZGljYWRvciBwcm9wdWVzdG86IGVsIElHREUKCkVsIG1vZGVsbyBwcm9wb25lIG1lZGlyIGxhIGNhbGlkYWQgZGVtb2Nyw6F0aWNhIG5vIHNvbG8gcG9yIGVsIHBvcmNlbnRhamUgZGUgdm90b3MgZW1pdGlkb3MsIHNpbm8gcG9yIGxhIGNhcGFjaWRhZCBkZSBsYSBzb2NpZWRhZCBwYXJhIGVqZXJjZXIgdW5hIGNpdWRhZGFuw61hIGNyw610aWNhLCBmb3JtYWRhIHkgZGVsaWJlcmF0aXZhIGN1YW5kbyBzZSBsYSBjb252b2NhIGEgZGVjaWRpci4KClBhcmEgZXNvIHByb3BvbmUgZWwgKipJbmRpY2Fkb3IgZGUgR2VzdGnDs24gRGVtb2Nyw6F0aWNhIHkgRWR1Y2F0aXZhIChJR0RFKSoqLCBjb24gdHJlcyBkaW1lbnNpb25lczoKCjEuICoqRWZpY2llbmNpYSBkZWwgYXByZW5kaXphamUgY8OtdmljbyAianVzdG8gYSB0aWVtcG8iOioqIHF1w6kgcHJvcG9yY2nDs24gZGUgY2l1ZGFkYW5vcyBkZSBvcsOtZ2VuZXMgZGl2ZXJzb3MgbG9ncmEgY29tcHJlbmRlciBsb3MgcHJvcyB5IGNvbnRyYXMgZGUgdW5hIGxleSB0cmFzIGxhIGZvcm1hY2nDs24gYWRhcHRhdGl2YS4KMi4gKipBdXRvbm9tw61hIGNvZ25pdGl2YToqKiByZXNpc3RlbmNpYSBhbnRlIGZhbGFjaWFzLCBub3RpY2lhcyBmYWxzYXMgeSBtYW5pcHVsYWNpw7NuIGR1cmFudGUgZWwgcHJvY2Vzby4KMy4gKipSaWdvciBkZWxpYmVyYXRpdm86KiogY29oZXJlbmNpYSBlbnRyZSBsb3MgZGF0b3MgYW5hbGl6YWRvcywgbG9zIGFyZ3VtZW50b3MgZXhwdWVzdG9zIHkgZWwgdm90byBmaW5hbC4KCkVsIElHREUgYcO6biBubyBlc3TDoSBkZWZpbmlkbyBvcGVyYXRpdmFtZW50ZTogZmFsdGFuIGxhcyBwcmVndW50YXMsIGxhcyBlc2NhbGFzIHkgbGEgZm9ybWEgZGUgbWVkaXJsby4KCi0tLQoKIyMgTGEgYXJxdWl0ZWN0dXJhIGRlIHRyZXMgcGlsYXJlcwoKUGFyYSBlbCBkaXNlw7FvIGxlZ2lzbGF0aXZvLCBlbCBtb2RlbG8gcHJvcG9uZSBpbnRlZ3JhciB0cmVzIGZ1ZW50ZXMgZGUgbGVnaXRpbWlkYWQ6CgpgYGAKICAgICAgICAgICBSRVNVTFRBRE8gTEVHSVNMQVRJVk8gKFIpCiAgICAgICAgICAgICAgICAgICAgICDilIIKICAgICAg4pSM4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pS84pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSQCiAgICAgIOKUgiAgICAgICAgICAgICAgIOKUgiAgICAgICAgICAgICAgIOKUggpDT05HUkVTTyAgICAgICAgICBQQU5FTCBERSAgICAgICAgQ09OR1JFU08KVFJBRElDSU9OQUwgKFApICAgRVhQRVJUT1MgKEUpICAgIFZJUlRVQUwgKFYpCkxlZ2l0aW1pZGFkICAgICAgIFJpZ29yICAgICAgICAgICBEZWxpYmVyYWNpw7NuCnBvbMOtdGljYSAgICAgICAgICB0w6ljbmljbyAgICAgICAgIGNhcGFjaXRhZGEKYGBgCgojIyMgMS4gUG9sw610aWNvcyBlbGVjdG9zIChQKQoKQXBvcnRhbiBsYSBsZWdpdGltaWRhZCBkZSBsYSByZXByZXNlbnRhY2nDs24gZGlyZWN0YSB5IGVsIHB1bHNvIGRlIGxhcyBzZW5zaWJpbGlkYWRlcyBwb2zDrXRpY2FzIGRlbCBwYcOtcy4KCiMjIyAyLiBQYW5lbCBkZSBFeHBlcnRvcyAoRSkKCkFwb3J0YSBlbCBlc3RhZG8gZGVsIGFydGUsIGxhIGZhY3RpYmlsaWRhZCBlbXDDrXJpY2EgeSBsYSBldmFsdWFjacOzbiBkZSByaWVzZ29zLgoKLSAqKlNlbGVjY2nDs24gdHJhbnNwYXJlbnRlLioqIExhIG7Ds21pbmEgbm8gbGEgZWxlZ2lyw61hbiBsb3MgcG9sw610aWNvcyBhIGRlZG8uIFNlIHByb3BvbmUgdW4gcHJvY2VkaW1pZW50byByZWdsYWRvLCBhcG95YWRvIGVuIGhlcnJhbWllbnRhcyBhbGdvcsOtdG1pY2FzLCBxdWUgZXZhbMO6ZSBiYXNlcyBkZSBkYXRvcyB0w6ljbmljYXMgeSBjaWVudMOtZmljYXMuCi0gKipEaXZlcnNpZGFkIGVwaXN0w6ltaWNhLioqIEVsIHByb2NlZGltaWVudG8gZXhpZ2lyw61hIGluY2x1aXIgZXNjdWVsYXMgZGUgcGVuc2FtaWVudG8gcml2YWxlcywgc2FiZXJlcyB0w6ljbmljb3MgYXBsaWNhZG9zIHkgY29ub2NpbWllbnRvIHRlcnJpdG9yaWFsIGRlIGxhcyB6b25hcyBhZmVjdGFkYXMuCgpMYSBzZWxlY2Npw7NuIGRlIGV4cGVydG9zIGVzIHVuIHB1bnRvIGRlbGljYWRvLCBwb3JxdWUgcXVpZW4gZGlzZcOxYSBlbCBwcm9jZWRpbWllbnRvIGluZmx1eWUgZW4gZWwgcmVzdWx0YWRvLiBQb3IgZXNvIHNlIHByb3BvbmUgcXVlIHNlYSBww7pibGljbywgYXVkaXRhYmxlIHkgcmV2aXNhYmxlLgoKIyMjIDMuIENvbmdyZXNvIFZpcnR1YWwgKFYpCgpDaXVkYWRhbm9zIGNvbXVuZXMsIHNvcnRlYWRvcyBwb3IgbXVlc3RyZW8gZXN0cmF0aWZpY2FkbywgcXVlIGRlY2lkaXLDrWFuIHNpbiBwcmVzaW9uZXMgZWxlY3RvcmFsZXMuIEV4aXN0ZW4gZXhwZXJpZW5jaWFzIHJlYWxlcyBkZSBhc2FtYmxlYXMgY2l1ZGFkYW5hcyBzb3J0ZWFkYXMsIHBvciBlamVtcGxvIGVuIElybGFuZGEgeSBlbiBGcmFuY2lhLgoKLSAqKlR1dG9yIGNvZ25pdGl2by4qKiBDYWRhIGNpdWRhZGFubyBzb3J0ZWFkbyBzZXLDrWEgYWNvbXBhw7FhZG8gcG9yIHVuIHR1dG9yIGNvZ25pdGl2byBwZXJzb25hbGl6YWRvLCBlbCBSZXkgRmlsw7Nzb2ZvLCBxdWUgYWRhcHRhcsOtYSBsYSBleHBsaWNhY2nDs24gZGVsIHByb3llY3RvIGEgc3UgcHVudG8gZGUgcGFydGlkYSwgcGFyYSBmYWNpbGl0YXIgbGEgY29tcHJlbnNpw7NuIGRlIGxvIHF1ZSB2YSBhIGRlY2lkaXIuCi0gKipBdWRpdG9yw61hIGFiaWVydGEuKiogU2UgcHJvcG9uZSBxdWUgbG9zIG1hdGVyaWFsZXMgZGVsIHR1dG9yIHNlYW4gcMO6YmxpY29zIHkgcXVlIGxvcyBhdWRpdGUgdW4gY29taXTDqSBkZSB0ZWNuw7Nsb2dvcywgcGVkYWdvZ29zIHkgY2l1ZGFkYW5vcy4gQWwgZmluYWwgc2UgZW1pdGlyw61hIHVuICoqcmVwb3J0ZSBkZSBiYWxhbmNlIGFyZ3VtZW50YWwqKiBxdWUgZG9jdW1lbnRlIHF1w6kgcG9zaWNpb25lcyB5IGV2aWRlbmNpYXMgY29ub2Npw7MgbGEgcGVyc29uYSBhbnRlcyBkZSB2b3Rhci4gRXNlIHJlcG9ydGUgYnVzY2EgbW9zdHJhciBwbHVyYWxpc21vLCBwZXJvIG5pbmd1bmEgaGVycmFtaWVudGEgcHVlZGUgZ2FyYW50aXphciBuZXV0cmFsaWRhZCBhYnNvbHV0YS4KCi0tLQoKIyMgTGEgZnVuY2nDs24gZGUgZGVjaXNpw7NuIHBvbmRlcmFkYSAoUikKCkxhIGludGVncmFjacOzbiBkZSBsb3MgdHJlcyBwaWxhcmVzIHNlIGV4cHJlc2EgY29uIHVuYSBmdW5jacOzbiBkZSBhZ3JlZ2FjacOzbjoKCiQkUiA9IFxmcmFje1AgXGNkb3QgblAgKyBFIFxjZG90IG5FICsgViBcY2RvdCBuVn17blAgKyBuRSArIG5WfSQkCgpEb25kZToKCi0gJFAkLCAkRSQgeSAkViQgcmVwcmVzZW50YW4gZWwgc2VudGlkbyBkZWwgdm90byBkZSBjYWRhIHBpbGFyLgotICRuUCQsICRuRSQgeSAkblYkIHNvbiBsYXMgcG9uZGVyYWNpb25lcyBpbnN0aXR1Y2lvbmFsZXMsIGN1eW9zIHZhbG9yZXMgYmFzZSBzZSBmaWphcsOtYW4gZW4gbGEgQ29uc3RpdHVjacOzbi4KLSAkbkUkIHNlcsOtYSBkaW7DoW1pY2E6IHNlIHByb3BvbmUgcXVlIGF1bWVudGUgY29uIGxhIGNvbXBsZWppZGFkIHTDqWNuaWNhIGRlbCBwcm95ZWN0by4gQ8OzbW8gbWVkaXIgZXNhIGNvbXBsZWppZGFkIGVzIHVuYSBwcmVndW50YSBhYmllcnRhIGRlbCBkaXNlw7FvLgoKIyMjIEdvYmVybmFuemEgeSBzYWxpZGFzIGRlIGVtZXJnZW5jaWEKCi0gKipCbG9xdWVzIHRlbcOhdGljb3MuKiogRWwgQ29uZ3Jlc28gVmlydHVhbCBzZSBzb3J0ZWFyw61hIHBvciDDoXJlYXMgdGVtw6F0aWNhcyBkdXJhbnRlIHBlcsOtb2RvcyBkZWZpbmlkb3MsIG5vIGxleSBwb3IgbGV5LCBwYXJhIG9wdGltaXphciBsYSBsb2fDrXN0aWNhIHkgZXZpdGFyIGxhIGZhdGlnYSBjaXVkYWRhbmEuCi0gKipWw6FsdnVsYSBkZSBlc2NhcGUgZGVtb2Nyw6F0aWNhLioqIFNpICRSJCBlbnRyYSBlbiBjb25mbGljdG8gZGlyZWN0byBjb24gZWwgc2VudGlyIGRlIGxhIG1heW9yw61hIG5hY2lvbmFsLCBzZSBwcm9wb25lIHF1ZSBsYSBDb25zdGl0dWNpw7NuIHBlcm1pdGEgdW4gcmVmZXLDqW5kdW0gcmV2b2NhdG9yaW8gbyB1biB2ZXRvIHBvcHVsYXIgcG9yIHJlY29sZWNjacOzbiBkZSBmaXJtYXMsIHBhcmEgcXVlIGxhIHNvYmVyYW7DrWEgw7psdGltYSBwZXJtYW5lemNhIGVuIGVsIHB1ZWJsby4KCi0tLQoKIyMgUHJlZ3VudGFzIGFiaWVydGFzCgotIMK/UXVpw6luIGZpamEgbGFzIHBvbmRlcmFjaW9uZXMgeSBjw7NtbyBzZSBjYW1iaWFuPwotIMK/Q8OzbW8gZXZpdGFyIHF1ZSBlbCBwcm9jZWRpbWllbnRvIGRlIHNlbGVjY2nDs24gZGUgZXhwZXJ0b3Mgc2VhIGNhcHR1cmFkbz8KLSDCv0PDs21vIHZlcmlmaWNhciBsYSBpZGVudGlkYWQgZGUgY2FkYSB2b3RhbnRlIHNpbiBjb21wcm9tZXRlciBzdSBwcml2YWNpZGFkPwotIMK/Q8OzbW8gc2UgbWlkZSBsYSBjb21wbGVqaWRhZCB0w6ljbmljYSBkZSB1bmEgbGV5PwotIMK/UXXDqSBzZSBuZWNlc2l0YSBqdXLDrWRpY2FtZW50ZSBwYXJhIHF1ZSBkZWNpc2lvbmVzIGRlIGVzdGUgdGlwbyB0ZW5nYW4gZWZlY3RvIHZpbmN1bGFudGU/CgotLS0KCiMjIFBhcmEgcmVjb3JkYXIKCkxvZ29EZW1vY3JhY2lhIG5vIHByZXRlbmRlIGJvcnJhciBlbCBtYXBhIGRlIGxhIGRlbW9jcmFjaWEuIFByb3BvbmUgbWVqb3JhciBsYSBuYXZlZ2FjacOzbiBkZWwgdGVycml0b3Jpby4KCi0gKipGYXNlIDEgKHByZWZlcmVuY2lhcyk6Kiogc2Ugb3JkZW5hbiBjb24gdm90byBjdWFkcsOhdGljbywgcXVlIG1pZGUgbGEgaW50ZW5zaWRhZCBkZSBsYXMgcHJpb3JpZGFkZXMuCi0gKipGYXNlIDIgKGRlY2lzaW9uZXMgdMOpY25pY2FzKToqKiBzZSByZXN1ZWx2ZW4gY29uIGxhIGZ1bmNpw7NuIHBvbmRlcmFkYSAkUiQsIHF1ZSBhcnRpY3VsYSBsZWdpdGltaWRhZCBwb2zDrXRpY2EgKCRQJCksIGV2aWRlbmNpYSB0w6ljbmljYSAoJEUkKSB5IGNpdWRhZGFuw61hIGNhcGFjaXRhZGEgKCRWJCkuCi0gKipDcml0ZXJpbyBkZSDDqXhpdG8gcHJvcHVlc3RvOioqIGVsIElHREUsIHF1ZSBtaWRlIGxhIG1hZHVyZXogeSBhdXRvbm9tw61hIGPDrXZpY2EgZGUgbGEgcG9ibGFjacOzbi4KCi0tLQoKIyMgQ29uZXhpb25lcwoKLSAqKkVsIG1hcGEgbm8gZXMgZWwgdGVycml0b3JpbzoqKiBlbCBtb2RlbG8gZXMgdW4gbWFwYSB5IGRlYmUgY29udHJhc3RhcnNlIGNvbiBlbCB0ZXJyaXRvcmlvLgotICoqTcOhcyBhbGzDoSBkZSB1bmEgcGVyc29uYSwgdW4gdm90bzoqKiBlbCBwcm9ibGVtYSBxdWUgZWwgbW9kZWxvIGJ1c2NhIHJlc29sdmVyLgotICoqVm90YWNpw7NuIGN1YWRyw6F0aWNhOioqIGVsIG1lY2FuaXNtbyBkZSBsYSBGYXNlIDEsIGVuIGRldGFsbGUuCi0gKipHb2Jlcm5hbnphIGNvbnN0aXR1Y2lvbmFsOioqIGxhcyBwb25kZXJhY2lvbmVzLCBlbm1pZW5kYXMgeSB2w6FsdnVsYXMgZGUgZXNjYXBlLgotICoqSW5jZW50aXZvcywgYW50aS1jYXB0dXJhIHkgZWNvbm9tw61hIGRlbCBtb2RlbG86KiogY8OzbW8gc2UgcHJvdGVnZSBlbCBkaXNlw7FvIGRlIGxhIGNhcHR1cmEuCgotLS0KCiMjIFJlZmVyZW5jaWFzCgotIEhhYmVybWFzLCBKLiAoMTk4MSkuICpUZW9yw61hIGRlIGxhIGFjY2nDs24gY29tdW5pY2F0aXZhKi4gTWFkcmlkOiBUYXVydXMgKGVkaWNpw7NuIGVuIGVzcGHDsW9sIGRlIDE5ODcpLgotIEhhYmVybWFzLCBKLiAoMTk5MikuICpGYWN0aWNpZGFkIHkgdmFsaWRleiouIE1hZHJpZDogVHJvdHRhIChlZGljacOzbiBlbiBlc3Bhw7FvbCBkZSAxOTk4KS4KLSBMYWxsZXksIFMuIFAuIHkgV2V5bCwgRS4gRy4gKDIwMTgpLiAiUXVhZHJhdGljIFZvdGluZzogSG93IE1lY2hhbmlzbSBEZXNpZ24gQ2FuIFJhZGljYWxpemUgRGVtb2NyYWN5Ii4gKkFFQSBQYXBlcnMgYW5kIFByb2NlZWRpbmdzKiwgMTA4LCAzMy0zNy4KLSBQb3NuZXIsIEUuIEEuIHkgV2V5bCwgRS4gRy4gKDIwMTgpLiAqUmFkaWNhbCBNYXJrZXRzKi4gUHJpbmNldG9uIFVuaXZlcnNpdHkgUHJlc3MuCg=="

# ======================= PROGRAMA =======================
import shutil, sys, base64
BACKUP = ".backup_modelo"
DOC_FILE = '01-El-Modelo.md'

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
    base_title = 'El modelo de LogoDemocracia'   # nombre unificado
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
    print('No se cambio nada. Para aplicar:  python3 instalar_modelo.py --aplicar')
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
    print('Listo. Copia de seguridad en %s/ (deshacer: python3 instalar_modelo.py --undo).' % BACKUP)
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

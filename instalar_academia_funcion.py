#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
instalar_academia_funcion.py - Reescribe 'Que es la Academia y cual es su funcion en LogoDemocracy?' a partir del codigo real de la Academia (tres bibliotecas, pantalla de lectura, tutor, SOPHIA, biblioteca personal) y lo divide en partes de ~5 min.

  python3 instalar_academia_funcion.py --plan      muestra que haria (no cambia nada)
  python3 instalar_academia_funcion.py --aplicar   aplica (copia de seguridad en .backup_academia/)
  python3 instalar_academia_funcion.py --undo      deshace todo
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

DOC_B64 = "IyDCv1F1w6kgZXMgbGEgQWNhZGVtaWEgeSBjdcOhbCBlcyBzdSBmdW5jacOzbiBlbiBMb2dvRGVtb2NyYWN5PwoKIyMgUHJlZ3VudGEgY2VudHJhbAoKwr9Dw7NtbyBwdWVkZSB1bmEgcGxhdGFmb3JtYSBkZW1vY3LDoXRpY2EgYXl1ZGFyIGEgcXVlIHN1cyBwYXJ0aWNpcGFudGVzIGNvbXByZW5kYW4gbWVqb3IgbG8gcXVlIGxlZW4sIGFudGVzIGRlIHBlZGlybGVzIHF1ZSBkZWNpZGFuIGp1bnRvcz8KCiMjIElkZWEgY2VudHJhbAoKTGEgQWNhZGVtaWEgZXMgZWwgZXNwYWNpbyBkZSBsZWN0dXJhIHkgYXByZW5kaXphamUgZGUgTG9nb0RlbW9jcmFjeTogdW5hIGJpYmxpb3RlY2EgZGUgZG9jdW1lbnRvcyBicmV2ZXMsIGNvbiB1biB0dXRvciB5IHVuIGFuYWxpemFkb3IgZGUgcmF6b25hbWllbnRvIGEgdW4gY29zdGFkbywgcGFyYSBsZWVyLCBjb21wcmVuZGVyIHkgZXhhbWluYXIgbG8gcXVlIHNlIGxlZS4gTm8gZXMgc29sbyB1biByZXBvc2l0b3JpbyBkZSB0ZXh0b3MuIFN1IHByaW5jaXBpbyBlcyBlc3RlOgoKPiBMYSBBY2FkZW1pYSBubyBleGlzdGUgc29sbyBwYXJhIGVuc2XDsWFyIGRlbW9jcmFjaWEuIEV4aXN0ZSBwYXJhIHF1ZSBsYXMgcGVyc29uYXMgZGVzYXJyb2xsZW4sIGxleWVuZG8sIGxhcyBjYXBhY2lkYWRlcyBxdWUgbGEgZGVtb2NyYWNpYSBuZWNlc2l0YS4KCkVsIHB1bnRvIGRlIHBhcnRpZGEgZXMgbGEgY29tcHJlbnNpw7NuIGRlIGxlY3R1cmEuIFBhcmEgcGVuc2FyIGJpZW4ganVudG9zLCBwcmltZXJvIGhheSBxdWUgY29tcHJlbmRlciBiaWVuIGxvIHF1ZSBzZSBsZWUsIHkgcG9yIGVzbyBsb3MgZG9jdW1lbnRvcyBzb24gYnJldmVzOiBkZSB1bm9zIGNpbmNvIG1pbnV0b3MgY2FkYSB1bm8uCgotLS0KCiMjIDEuIFF1w6kgZXMgaG95IHkgcXXDqSBlcyBwcm9wdWVzdGEKCioqRnVuY2lvbmFuZG8gaG95LioqCgotICoqVHJlcyBiaWJsaW90ZWNhcyoqIGNvbiBkb2N1bWVudG9zIGJyZXZlcywgb3JnYW5pemFkYXMgZW4gY2FycGV0YXMgeSBuYXZlZ2FibGVzIGRlc2RlIHVuIMOhcmJvbC4KLSAqKlVuYSBwYW50YWxsYSBkZSBsZWN0dXJhKiogY29uIGluZGljYWRvciBkZSBhdmFuY2UsIHRpZW1wbyBlc3RpbWFkbyB5IGFqdXN0ZXMgZGUgdGFtYcOxbywgYW5jaG8geSBjb2xvci4KLSAqKlVuYSBwcmVndW50YSBkZSBjb21wcmVuc2nDs24qKiBhbCBmaW5hbCBkZSBjYWRhIGRvY3VtZW50by4KLSAqKkVsIFJleSBGaWzDs3NvZm8qKiwgdHV0b3IgY29nbml0aXZvIHBlcnNvbmFsaXphZG8gcXVlIGNvbm9jZSBlbCBkb2N1bWVudG8gcXVlIGVzdMOhcyBsZXllbmRvLgotICoqTGEgdGFyamV0YSBkZSBTT1BISUEqKiwgcXVlIG11ZXN0cmEgZWwgYW7DoWxpc2lzIHlhIGdlbmVyYWRvIGRlbCBkb2N1bWVudG8uCi0gKipVbmEgwqtCaWJsaW90ZWNhIHBlcnNvbmFswrsqKiBxdWUgYXBhcmVjZSBlbiBlbCDDoXJib2wgY3VhbmRvIHVuYSBwZXJzb25hIGNvbiBzZXNpw7NuIGluaWNpYWRhIGhhIGNyZWFkbyBjdXJzb3MgY29uIGVsIFJleSBGaWzDs3NvZm8uCgoqKlByb3B1ZXN0YSwgYcO6biBubyBpbXBsZW1lbnRhZGEuKioKCi0gTWVkaXIgc2kgdG9kbyBlc3RvIG1lam9yYSBsYSBjb21wcmVuc2nDs24gKGhveSBubyBzZSBtaWRlKS4KLSBQcmVndW50YXMgZGUgY29tcHJlbnNpw7NuIGFkYXB0YWRhcyBhIGNhZGEgZG9jdW1lbnRvIChob3kgZXMgbGEgbWlzbWEgcGFyYSB0b2RvcykuCi0gVW5hIGZvcm1hIGFiaWVydGEgZGUgcXVlIGxhIGNvbXVuaWRhZCBhcG9ydGUgZG9jdW1lbnRvcy4KCiMjIDIuIEVsIHByb2JsZW1hIHF1ZSBhYm9yZGEKClVuYSBkZW1vY3JhY2lhIG5lY2VzaXRhIHBlcnNvbmFzIGNhcGFjZXMgZGUgY29tcHJlbmRlciBpbmZvcm1hY2nDs24sIGV2YWx1YXIgYXJndW1lbnRvcywgcmVjb25vY2VyIGluY2VydGlkdW1icmUgeSBmb3JtYXIgY3JpdGVyaW8gcHJvcGlvLiBQZXJvIHBhcnRpY2lwYXIgbm8gdHJhZSBjb25zaWdvIGxhcyBoZXJyYW1pZW50YXMgcGFyYSBleGFtaW5hciBsbyBxdWUgc2UgcGllbnNhIHkgbG8gcXVlIHNlIGVzY3VjaGE6IGVzIGbDoWNpbCBjb25mdW5kaXIgdW4gaGVjaG8gY29uIHVuYSBpbnRlcnByZXRhY2nDs24sIGFjZXB0YXIgdW5hIGNvbmNsdXNpw7NuIHF1ZSBubyBzZSBkZXNwcmVuZGUgZGUgc3VzIHByZW1pc2FzLCBvIHRvbWFyIHVuYSBoaXDDs3Rlc2lzIHBvciB1biBkYXRvLgoKTGEgQWNhZGVtaWEgb2ZyZWNlIHVuIGx1Z2FyIGRvbmRlIGVzYXMgY2FwYWNpZGFkZXMgc2UgZWplcmNpdGFuIGRlIGEgcG9jby4gTm8gcHJldGVuZGUgcXVlIHRvZG9zIHBpZW5zZW4gaWd1YWwsIHNpbm8gcXVlIGNhZGEgcGVyc29uYSBwaWVuc2UgbWVqb3IgcG9yIHPDrSBtaXNtYS4KCiMjIDMuIExhcyBiaWJsaW90ZWNhcwoKTGEgcmVnbGEgZWRpdG9yaWFsIGVzICoqdW4gZG9jdW1lbnRvLCB1bmEgaWRlYSBjZW50cmFsKiouIExvcyB0ZXh0b3MgbcOhcyBsYXJnb3Mgc2UgZGl2aWRlbiBlbiBwYXJ0ZXMgZGUgdW5vcyBjaW5jbyBtaW51dG9zLiBIb3kgaGF5IHRyZXMgYmlibGlvdGVjYXM6CgoqKkxvZ29kZW1vY3JhY2lhLioqIEVsIG1vZGVsbywgbGEgcGxhdGFmb3JtYSB5IHN1cyBmdW5kYW1lbnRvczogcXXDqSBwcm9ibGVtYSBhYm9yZGEgTG9nb0RlbW9jcmFjeSwgcXXDqSBzaWduaWZpY2EgZGVtb2NyYWNpYSBhdW1lbnRhZGEgeSBjw7NtbyBzZSByZWxhY2lvbmFuIHN1cyBtw7NkdWxvcy4gSW5jbHV5ZSB0YW1iacOpbiBlbnNheW9zIHF1ZSBleHBsb3JhbiBoaXDDs3Rlc2lzIGRlbCBwcm95ZWN0by4KCioqVG9kbyBDaXVkYWRhbm8gU2FiZS4qKiBVbmEgcHJvcHVlc3RhIGFiaWVydGEsIGluc3BpcmFkYSBlbiBlbCBwZW5zYW1pZW50byBkZSBHcmVnb3J5IEJhdGVzb24sIGRlIGlkZWFzIGNvbiBhbHRvIHBvZGVyIGV4cGxpY2F0aXZvIHBhcmEgY29tcHJlbmRlciBlbCBtdW5kbzogbGEgcGF1dGEgcXVlIGNvbmVjdGEsIGxhIGRpZmVyZW5jaWEgcXVlIGhhY2UgdW5hIGRpZmVyZW5jaWEsIGVsIG1hcGEgeSBlbCB0ZXJyaXRvcmlvLCBjYXVzYWxpZGFkIHkgcmV0cm9hbGltZW50YWNpw7NuLCB0aXBvcyBsw7NnaWNvcywgZXZvbHVjacOzbiB5IGFwcmVuZGl6YWplLgoKKipBbGZhYmV0aXphY2nDs24gRGlnaXRhbCBwYXJhIGh1bWFuaXN0YXMuKiogUGFyYSBxdWUgdW5hIHBlcnNvbmEgZGUgbGFzIGh1bWFuaWRhZGVzIGNvbXByZW5kYSB5IHVzZSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCB5IGhlcnJhbWllbnRhcyB0w6ljbmljYXMgc2luIGNvbnZlcnRpcnNlIGVuIGluZ2VuaWVyYS4gTG9nb0RlbW9jcmFjeSBlcyBlbCBwcmluY2lwYWwgY2FzbyBwcsOhY3RpY28uCgpFbiBlbCDDoXJib2wgc2UgcHVlZGUgbmF2ZWdhciBwb3IgY2FycGV0YXMgbyBidXNjYXIgcG9yIGV0aXF1ZXRhcyAocG9yIGVqZW1wbG8sICpsw7NnaWNhKiBvICphdGVuY2nDs24qKSwgcG9ycXVlIGxvcyBkb2N1bWVudG9zIHNlIHJlbGFjaW9uYW4gZW50cmUgc8OtIHBvciBjb25jZXB0b3MgeSBubyBzb2xvIHBvciBsYSBiaWJsaW90ZWNhIGVuIHF1ZSBlc3TDoW4uCgojIyA0LiBDw7NtbyBzZSBsZWUgZW4gbGEgQWNhZGVtaWEKCkxhIHBhbnRhbGxhIG9yZ2FuaXphIGxhIGxlY3R1cmEgZW4gdHJlcyBwYXNvcyB2aXNpYmxlczogKipsZWVyLCBjb21wcmVuZGVyIHkgZXhhbWluYXIgY29uIFNPUEhJQSoqLgoKTWllbnRyYXMgbGVlcywgbGEgcMOhZ2luYSBtdWVzdHJhIGN1w6FudG8gbGxldmFzIHkgY3XDoW50byBmYWx0YS4gRXNlIHRpZW1wbyBzZSBjYWxjdWxhIGNvbiB1bmFzIDIwMCBwYWxhYnJhcyBwb3IgbWludXRvLCBhbGdvIHBvciBkZWJham8gZGVsIHByb21lZGlvIGRlIGxlY3R1cmEgc2lsZW5jaW9zYSBkZSBubyBmaWNjacOzbiBtZWRpZG8gZW4gaW5nbMOpcyAodW5hcyAyMzgpIFsxXTsgZW4gdW4gdGV4dG8gZGVuc28gcHVlZGUgdG9tYXIgbcOhcy4gUHVlZGVzIGNhbWJpYXIgZWwgdGFtYcOxbyBkZSBsYSBsZXRyYSwgZWxlZ2lyIHVuIGFuY2hvIGPDs21vZG8gbyBhbXBsaW8sIHkgZXNjb2dlciBlbnRyZSB0cmVzIHRlbWFzIGRlIGNvbG9yOiBwYXBlbCwgb3NjdXJvIG8gdmVyZGUuIExhcyBmw7NybXVsYXMgbWF0ZW3DoXRpY2FzIHNlIG11ZXN0cmFuIGJpZW4gZXNjcml0YXMuCgpBbCBmaW5hbCBhcGFyZWNlICoqwqtDb21wcnVlYmEgdHUgY29tcHJlbnNpw7NuwrsqKjogc2UgdGUgcGlkZSBleHBsaWNhciBjb24gdHVzIHBhbGFicmFzIGxhIGlkZWEgY2VudHJhbCBkZWwgdGV4dG8uIExvIHF1ZSBlc2NyaWJlcyBzZSBndWFyZGEgc29sbyBlbiB0dSBkaXNwb3NpdGl2bywgbm8gZW4gdW4gc2Vydmlkb3IuIENvbiB1biBib3TDs24gcHVlZGVzIGVudmlhciB0dSByZXNwdWVzdGEgYWwgdHV0b3IgeSBwcmVndW50YXJsZSBzaSBsYSBjb21wcmVuZGlzdGUgYmllbi4KCkVzYSBwcmVndW50YSBubyBlcyB1biBhZG9ybm8uIEludGVudGFyIHJlY29yZGFyIHkgZXhwbGljYXIgbG8gbGXDrWRvLCBlbiB2ZXogZGUgcmVsZWVybG8sIG1lam9yYSBsYSByZXRlbmNpw7NuIGEgbGFyZ28gcGxhem8gWzJdLCB5IHNlIGhhY2UgbcOhcyDDunRpbCBjdWFuZG8gYWxndWllbiByZXRyb2FsaW1lbnRhIGxhIHJlc3B1ZXN0YS4gSG95LCBlc28gc8OtLCBsYSBwcmVndW50YSBlcyAqKmxhIG1pc21hIGVuIHRvZG9zIGxvcyBkb2N1bWVudG9zKio7IHVuYSBwcmVndW50YSBwZW5zYWRhIHBhcmEgY2FkYSB0ZXh0byBlc3TDoSBlbnRyZSBsYXMgbWVqb3JhcyBwZW5kaWVudGVzLgoKLS0tCgojIyA1LiBFbCB0dXRvciB5IFNPUEhJQSBhbCBjb3N0YWRvCgpBIGxhIGRlcmVjaGEgZGUgbGEgbGVjdHVyYSBoYXkgdW4gcGFuZWwgZGUgaGVycmFtaWVudGFzLiBUaWVuZSBkb3MgcGllemFzIHF1ZSBjdW1wbGVuIGZ1bmNpb25lcyBkaXN0aW50YXMuCgoqKlJleSBGaWzDs3NvZm8uKiogUHVlZGVzIHNlbGVjY2lvbmFyIHVuIGZyYWdtZW50byBkZWwgdGV4dG8geSBwcmVndW50YXJsZSBxdcOpIHNpZ25pZmljYSBvIHF1w6kgc3Vwb25lLiBFbCB0dXRvciByZWNpYmUgZWwgZG9jdW1lbnRvIHF1ZSBlc3TDoXMgbGV5ZW5kbywgYXPDrSBxdWUgcmVzcG9uZGUgc29icmUgZXNlIHRleHRvIHkgbm8gZW4gZWwgdmFjw61vLiBTZSBleHBsaWNhIGVuIHN1IHByb3BpbyBkb2N1bWVudG8uCgoqKlNPUEhJQS4qKiBVbmEgdGFyamV0YSBtdWVzdHJhIGVsIGFuw6FsaXNpcyB5YSBoZWNobyBkZWwgZG9jdW1lbnRvOiBkw7NuZGUgdmFsZSBsYSBwZW5hIHByZXN0YXIgYXRlbmNpw7NuIChWUEEpLCBlcyBkZWNpciwgcHVudG9zIHF1ZSBjb252aWVuZSBleGFtaW5hciwgbm8gdW5hIG5vdGEgbmkgdW4gdmVyZWRpY3RvLiBFbCBhbsOhbGlzaXMgc2UgZ2VuZXLDsyBhbnRlcyB5IHNlIGd1YXJkYTsgbm8gc2UgY2FsY3VsYSBjYWRhIHZleiBxdWUgYWJyZXMgZWwgdGV4dG8uIFNpIGVsIGRvY3VtZW50byB0aWVuZSBhbsOhbGlzaXMsIGVsIFJleSBGaWzDs3NvZm8gdGFtYmnDqW4gcHVlZGUgdXNhcmxvIHBhcmEgZXhwbGljYXJ0ZSBxdcOpIHNlIGRldGVjdMOzIHkgcG9yIHF1w6kgaW1wb3J0YSwgc2luIGxhcyBwdW50dWFjaW9uZXMgaW50ZXJuYXMsIHF1ZSBubyBzZSBsZSBlbnRyZWdhbi4KCkxvcyB0cmVzIGVsZW1lbnRvcyBmb3JtYW4gdW5hIHNlY3VlbmNpYTogZWwgdGV4dG8gZW50cmVnYSBpZGVhcywgU09QSElBIHNlw7FhbGEgcXXDqSBleGFtaW5hciB5IGVsIHR1dG9yIGF5dWRhIGEgY29udmVydGlyIGVzZSBzZcOxYWxhbWllbnRvIGVuIGNvbXByZW5zacOzbi4gTmluZ3VubyBkZWNpZGUgcG9yIHRpIHF1w6kgcGVuc2FyLgoKIyMgNi4gQmlibGlvdGVjYSBwZXJzb25hbAoKUXVpZW4gdGllbmUgc2VzacOzbiBpbmljaWFkYSB5IGNyZWEgdW4gY3Vyc28gY29uIGVsIFJleSBGaWzDs3NvZm8gbG8gdmUgYXBhcmVjZXIgZW4gZWwgw6FyYm9sIGNvbW8gKirCq0JpYmxpb3RlY2EgcGVyc29uYWzCuyoqLCBqdW50byBhIGxhcyBiaWJsaW90ZWNhcyBww7pibGljYXMuIEVzb3MgZG9jdW1lbnRvcyBzZSBsZWVuIGNvbiBsYSBtaXNtYSBwYW50YWxsYSB5IGNvbiBlbCBtaXNtbyB0dXRvci4gU29uIGdlbmVyYWRvcyBjb24gaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwgcGFyYSBsYSBwZXJzb25hIHF1ZSBsb3MgcGlkacOzLCB5IG5vIGZvcm1hbiBwYXJ0ZSBkZWwgY29udGVuaWRvIHF1ZSBlbCBwcm95ZWN0byBwdWJsaWNhIG5pIHJldmlzYS4KCiMjIDcuIFB1YmxpY2FyIG5vIHNpZ25pZmljYSB2YWxpZGFyCgpMb3MgZG9jdW1lbnRvcyBkZSBsYSBBY2FkZW1pYSBubyBzb24gdmVyZGFkZXMgZXN0YWJsZWNpZGFzLiBMb3MgcXVlIGNvbnRpZW5lbiBoaXDDs3Rlc2lzIGRlbCBhdXRvciBsbyBkZWNsYXJhbiwgeSBsb3MgZW5zYXlvcyBkZSBvcGluacOzbiBsbGV2YW4gdW5hIGFkdmVydGVuY2lhIGFsIGNvbWllbnpvLiBMb3MgZG9jdW1lbnRvcyByZXZpc2Fkb3MgaW5jbHV5ZW4gdW4gYXBhcnRhZG8gc29icmUgbG8gcXVlIGVzIGhveSB5IGxvIHF1ZSBlcyBwcm9wdWVzdGEsIHByZWd1bnRhcyBhYmllcnRhcyB5IHJlZmVyZW5jaWFzLgoKPiBQdWJsaWNhciB1bmEgaWRlYSBubyBzaWduaWZpY2EgcXVlIGxhIHBsYXRhZm9ybWEgbGEgY29uc2lkZXJlIHZlcmRhZGVyYS4KCkVzdG8gdmFsZSBpbmNsdXNvIHBhcmEgbGFzIGhlcnJhbWllbnRhczogU09QSElBIHkgZWwgUmV5IEZpbMOzc29mbyB1c2FuIG1vZGVsb3MgZGUgbGVuZ3VhamUgeSBwdWVkZW4gZXF1aXZvY2Fyc2UuIFBvciBlc28gbGEgcGVyc29uYSBjb25zZXJ2YSBlbCBqdWljaW8gZmluYWwuCgojIyA4LiBBdXRvbm9tw61hIGNpdWRhZGFuYQoKTGEgQWNhZGVtaWEgbm8gZGViZSBjb252ZXJ0aXJzZSBlbiB1bmEgYXV0b3JpZGFkIHF1ZSBkaWN0ZSBxdcOpIHBlbnNhci4gUHVlZGUgZW50cmVnYXIgY29uY2VwdG9zLCBtb3N0cmFyIGRpc3RpbnRhcyBwb3NpY2lvbmVzLCBzZcOxYWxhciBwcm9ibGVtYXMgZGUgcmF6b25hbWllbnRvIHkgaGFjZXIgdmlzaWJsZSBsYSBpbmNlcnRpZHVtYnJlLCBwZXJvIGxhIGNvbnN0cnVjY2nDs24gZGVsIGp1aWNpbyBjb3JyZXNwb25kZSBhIGNhZGEgcGVyc29uYS4KCj4gRWR1Y2FyIHBhcmEgbGEgYXV0b25vbcOtYSBubyBlcyBlZHVjYXIgcGFyYSBsYSBvYmVkaWVuY2lhLgoKLS0tCgojIyBQcmVndW50YXMgYWJpZXJ0YXMKCi0gKirCv0Z1bmNpb25hPyoqIE5vIGhheSBldmlkZW5jaWEgcHJvcGlhIGRlIHF1ZSBsZWVyIGVzdG9zIGRvY3VtZW50b3MgY29uIGF5dWRhIGRlbCB0dXRvciB5IGRlIFNPUEhJQSBtZWpvcmUgbGEgY29tcHJlbnNpw7NuIG8gZWwgcGVuc2FtaWVudG8gY3LDrXRpY28uIERlZmluaXIgY8OzbW8gbWVkaXJsbyBlcyB1bmEgdGFyZWEgcGVuZGllbnRlLgotICoqwr9DaW5jbyBtaW51dG9zIGJhc3Rhbj8qKiBVbiB0ZXh0byBicmV2ZSBmYXZvcmVjZSBsYSBsZWN0dXJhLCBwZXJvIGFsZ3VuYXMgaWRlYXMgbmVjZXNpdGFuIG3DoXMgZXNwYWNpby4gSG95IHNlIHJlc3VlbHZlIGRpdmlkaWVuZG8gZW4gcGFydGVzOyBubyBzYWJlbW9zIHNpIGVzIGxvIG1lam9yLgotICoqwr9Dw7NtbyBzZSBhYnJlIGEgbGEgY29tdW5pZGFkPyoqIEN1YWxxdWllciBtZWNhbmlzbW8gcGFyYSBxdWUgb3RyYXMgcGVyc29uYXMgYXBvcnRlbiBkb2N1bWVudG9zIGV4aWdlIGNyaXRlcmlvcyBkZSBpbmdyZXNvLCByZXNwb25zYWJsZXMgZGUgYXBsaWNhcmxvcyB5IGZvcm1hcyBkZSBldml0YXIgc2VzZ29zLiBIb3kgbm8gZXhpc3RlLgotICoqwr9IYXkgdW4gcmllc2dvIGRlIGF1dG9yaWRhZD8qKiBBdW5xdWUgbGEgQWNhZGVtaWEgZGlnYSBxdWUgbm8gaW1wb25lIGNvbmNsdXNpb25lcywgbG8gcXVlIGVsaWdlIG1vc3RyYXIgeSBjw7NtbyBsbyBwcmVzZW50YSBvcmllbnRhIGVsIHBlbnNhbWllbnRvLiBIYWNlcmxvIHZpc2libGUgeSBkaXNjdXRpYmxlIGVzIHBhcnRlIGRlbCBwcm9ibGVtYS4KLSAqKsK/WSBlbCBwcm9ncmVzbz8qKiBIb3kgc29sbyBzZSBtdWVzdHJhIGVsIGF2YW5jZSBkZSBsZWN0dXJhIGRlbCBkb2N1bWVudG8gYWJpZXJ0by4gTm8gaGF5IHJlZ2lzdHJvIGRlIHJlY29ycmlkbyBlbnRyZSBkb2N1bWVudG9zLgoKIyMgQ29uZXhpb25lcwoKLSAqKkludHJvZHVjY2nDs24gYSBsYSBBY2FkZW1pYToqKiBjw7NtbyBlc3TDoSBvcmdhbml6YWRhIHkgY8OzbW8gc2UgbmF2ZWdhLgotICoqwr9RdcOpIGVzIExvZ29EZW1vY3JhY3k/IEFycXVpdGVjdHVyYSBkZSBsYSBwbGF0YWZvcm1hIHRlY25vbMOzZ2ljYToqKiBlbCBlY29zaXN0ZW1hIGRlbCBxdWUgZm9ybWEgcGFydGUuCi0gKirCv1F1w6kgZXMgU09QSElBIHkgY3XDoWwgZXMgc3UgZnVuY2nDs24/OioqIGVsIGluc3RydW1lbnRvIHF1ZSBleGFtaW5hIGPDs21vIGVzdMOhIGNvbnN0cnVpZG8gdW4gcmF6b25hbWllbnRvLgotICoqUmV5IEZpbMOzc29mbzogdHV0b3IgY29nbml0aXZvIHBhcmEgZWwgZGVzYXJyb2xsbyBkZWwgcGVuc2FtaWVudG8gY3LDrXRpY286KiogZWwgdHV0b3IgcXVlIGFjb21wYcOxYSBsYSBsZWN0dXJhLgotICoqUGVuc2FyIGNvbiBJQSBzaW4gZGVqYXIgcXVlIGxhIElBIHBpZW5zZSBwb3IgdGk6KiogbGEgbWlzbWEgcHJlb2N1cGFjacOzbiBwb3IgbGEgYXV0b25vbcOtYSwgYXBsaWNhZGEgYWwgdXNvIGRlIGxhIElBLgoKIyMgUGFyYSByZWNvcmRhcgoKTGEgQWNhZGVtaWEgZXMgZWwgbHVnYXIgZG9uZGUgTG9nb0RlbW9jcmFjeSBlbnNlw7FhIGEgY29tcHJlbmRlciBhbnRlcyBkZSBkZWNpZGlyLiBPZnJlY2UgZG9jdW1lbnRvcyBicmV2ZXMsIHVuIHR1dG9yIHF1ZSBjb25vY2UgZWwgdGV4dG8geSB1biBhbsOhbGlzaXMgcXVlIHNlw7FhbGEgcXXDqSBleGFtaW5hci4gSG95IG5vIG1pZGUgc2kgZnVuY2lvbmEsIHkgZXNhIGVzIHN1IHByZWd1bnRhIHBlbmRpZW50ZSBtw6FzIGltcG9ydGFudGUuCgojIyBSZWZlcmVuY2lhcwoKMS4gQnJ5c2JhZXJ0LCBNLiAoMjAxOSkuIEhvdyBtYW55IHdvcmRzIGRvIHdlIHJlYWQgcGVyIG1pbnV0ZT8gQSByZXZpZXcgYW5kIG1ldGEtYW5hbHlzaXMgb2YgcmVhZGluZyByYXRlLiAqSm91cm5hbCBvZiBNZW1vcnkgYW5kIExhbmd1YWdlLCAxMDkqLCAxMDQwNDcuIGh0dHBzOi8vZG9pLm9yZy8xMC4xMDE2L2ouam1sLjIwMTkuMTA0MDQ3CjIuIFJvZWRpZ2VyLCBILiBMLiwgJiBLYXJwaWNrZSwgSi4gRC4gKDIwMDYpLiBUZXN0LWVuaGFuY2VkIGxlYXJuaW5nOiBUYWtpbmcgbWVtb3J5IHRlc3RzIGltcHJvdmVzIGxvbmctdGVybSByZXRlbnRpb24uICpQc3ljaG9sb2dpY2FsIFNjaWVuY2UsIDE3KigzKSwgMjQ5LTI1NS4gaHR0cHM6Ly9kb2kub3JnLzEwLjExMTEvai4xNDY3LTkyODAuMjAwNi4wMTY5My54Cg=="

# ======================= PROGRAMA =======================
import shutil, sys, base64
BACKUP = ".backup_academia"
DOC_FILE = 'la-academia.md'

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
    if not parts:
        if total > SPLIT_ABOVE: raise SystemExit('ERROR: no se divide (%d palabras)' % total)
        parts = [{'units': make_units(nb), 'w': total}]
    path = os.path.join(cdir, DOC_FILE); s0 = re.sub(r'\A---[ \t]+\n', '---\n', open(path, encoding='utf-8').read()); fm_all, fm, _ = split_fm(s0)
    base_title = re.sub(r'\s*\(\d+/\d+\)\s*$', '', cre0[0]['title']); base_title = re.sub(r'^\s*\d+\.\s*', '', base_title)
    notes.append('%s: %d palabras, %d partes de %s palabras' % (DOC_FILE, total, len(parts), ' / '.join(str(p['w']) for p in parts)))
    k = len(parts); labels_titles = ([clean_num(base_title)] if k == 1 else ['%s (%d/%d)' % (clean_num(base_title), i + 1, k) for i in range(k)])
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
            return True, 'este documento no usa formulas'
    return True, 'este documento no usa formulas'

def cmd_plan(roots):
    ok, msg = engine_ok(); print(('Motor: ' if ok else 'AVISO: ') + msg + '\n')
    for r in roots:
        p = build(r); print('Plan para %s' % r)
        for n in p['notes']: print('  ' + n)
        print('  Archivos nuevos: %d. Archivos que se escriben en total: %d. Arbol: %d entradas.\n' % (len(p['new']), len(p['writes']), len(p['tree'])))
        f0 = [e for e in p['tree'] if e['folder'] == p['tree'][[x['file'] for x in p['tree']].index(p['new'][0])]['folder']]
        for e in f0: print('    %2d  %s' % (e['order'], e['title']))
        print()
    print('No se cambio nada. Para aplicar:  python3 instalar_academia_funcion.py --aplicar')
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
        base = DOC_FILE[:-3]; usados = set(e['file'] for e in p['tree'])
        for fn in sorted(os.listdir(os.path.join(r, 'content'))):
            if re.fullmatch(re.escape(base) + r'-parte-\d+\.md', fn) and fn not in usados:
                path = os.path.join(r, 'content', fn); backup(path); os.remove(path)
                print('%s: elimino archivo sobrante de la version anterior: %s' % (r, fn))
        tp = os.path.join(r, 'data', 'tree.json'); backup(tp)
        with open(tp, 'w', encoding='utf-8') as f: json.dump(p['tree'], f, ensure_ascii=False, indent=2); f.write('\n')
        print('%s: %d archivos escritos (%d nuevos), arbol con %d entradas.' % (r, len(p['writes']), len(p['new']), len(p['tree'])))
    json.dump(info, open(man, 'w', encoding='utf-8'), indent=1)
    print('Listo. Copia de seguridad en %s/ (deshacer: python3 instalar_academia_funcion.py --undo).' % BACKUP)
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

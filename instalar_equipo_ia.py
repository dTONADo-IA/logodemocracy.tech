#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
instalar_equipo_ia.py - Reformatea "Desarrollo con un equipo de inteligencias artificiales" y lo divide en partes de ~5 min.

  python3 instalar_equipo_ia.py --plan      muestra que haria (no cambia nada)
  python3 instalar_equipo_ia.py --aplicar   aplica (copia de seguridad en .backup_equipo/)
  python3 instalar_equipo_ia.py --undo      deshace todo

Cierra el bloque de codigo que se tragaba el 89% del texto, restituye titulos, listas y bloques de codigo, y alinea el
titulo interno con el del arbol. Agrega el Algoritmo del Cartero y Crear con IA a "Conexiones". Renumera la carpeta y
actualiza el arbol, los avisos "Viene de / Continua en" y los titulos de las partes.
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

DOC_B64 = "IyBEZXNhcnJvbGxvIGNvbiB1biBlcXVpcG8gZGUgaW50ZWxpZ2VuY2lhcyBhcnRpZmljaWFsZXMKCiMjIFByZWd1bnRhIGNlbnRyYWwKCsK/Q8OzbW8gcG9kZW1vcyB1dGlsaXphciB2YXJpYXMgaW50ZWxpZ2VuY2lhcyBhcnRpZmljaWFsZXMgcGFyYSBkZXNhcnJvbGxhciBzb2Z0d2FyZSBjdWFuZG8gbm9zb3Ryb3MgbWlzbW9zIG5vIHBvc2VlbW9zIHRvZG9zIGxvcyBjb25vY2ltaWVudG9zIHTDqWNuaWNvcyBuZWNlc2FyaW9zPwoKIyMgSWRlYSBjZW50cmFsCgpVbmEgZGUgbGFzIG1heW9yZXMgcG9zaWJpbGlkYWRlcyBxdWUgb2ZyZWNlIGxhIGludGVsaWdlbmNpYSBhcnRpZmljaWFsIHBhcmEgdW4gaHVtYW5pc3RhIG5vIGNvbnNpc3RlIHNpbXBsZW1lbnRlIGVuIHBlZGlybGUgcXVlIGVzY3JpYmEgY8OzZGlnby4KCkNvbnNpc3RlIGVuIHBvZGVyIGNvbnN0cnVpciB1biAqKnNpc3RlbWEgZGUgY29sYWJvcmFjacOzbiBlbnRyZSBkaWZlcmVudGVzIGludGVsaWdlbmNpYXMgYXJ0aWZpY2lhbGVzKiosIGFzaWduw6FuZG9sZXMgZnVuY2lvbmVzLCByZXNwb25zYWJpbGlkYWRlcyB5IGNyaXRlcmlvcyBkaXN0aW50b3MuCgpVbmEgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwgcHVlZGUgYWN0dWFyIGNvbW86CgotIGplZmUgZGUgcHJveWVjdG87Ci0gYXJxdWl0ZWN0bzsKLSBkZXNhcnJvbGxhZG9yOwotIGF1ZGl0b3I7Ci0gcmV2aXNvcjsKLSBlc3BlY2lhbGlzdGE7Ci0gdGVzdGVyOwotIGRvY3VtZW50YWRvci4KCkVsIGh1bWFuaXN0YSBwdWVkZSBvY3VwYXIgZW50b25jZXMgdW5hIHBvc2ljacOzbiBkaWZlcmVudGUuCgpObyBuZWNlc2l0YSBzYWJlciByZWFsaXphciBwZXJzb25hbG1lbnRlIGNhZGEgdW5hIGRlIGxhcyB0YXJlYXMuCgpOZWNlc2l0YSBhcHJlbmRlciBhOgoKLSBkZWZpbmlyIHF1w6kgcXVpZXJlIGNvbnN0cnVpcjsKLSBkaXZpZGlyIGVsIHByb2JsZW1hOwotIGFzaWduYXIgcmVzcG9uc2FiaWxpZGFkZXM7Ci0gZXN0YWJsZWNlciBhY3VlcmRvczsKLSBlbnRyZWdhciBjb250ZXh0bzsKLSByZXZpc2FyIHJlc3VsdGFkb3M7Ci0gZGV0ZWN0YXIgZXJyb3JlczsKLSBkZWNpZGlyIGN1w6FuZG8gYXZhbnphcjsKLSBkZWNpZGlyIGN1w6FuZG8gZGV0ZW5lcnNlLgoKTGEgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwgcHVlZGUgY29tcGVuc2FyIHBhcnRlIGRlbCBkw6lmaWNpdCB0w6ljbmljbyBkZWwgdXN1YXJpby4KClBlcm8gcGFyYSBxdWUgZXNhIGNvbXBlbnNhY2nDs24gZnVuY2lvbmUsIG5lY2VzaXRhbW9zIGNvbnN0cnVpciB1bmEgKiplc3RydWN0dXJhIGRlIGNvbGFib3JhY2nDs24qKi4KCkxhIGlkZWEgZnVuZGFtZW50YWwgcHVlZGUgcmVzdW1pcnNlIGFzw606Cgo+IE5vIG5lY2VzaXRhcyBxdWUgdW5hIHNvbGEgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwgc2VwYSBoYWNlcmxvIHRvZG8uIE5lY2VzaXRhcyBhcHJlbmRlciBhIG9yZ2FuaXphciBpbnRlbGlnZW5jaWFzIGFydGlmaWNpYWxlcyBkaWZlcmVudGVzIGFscmVkZWRvciBkZSB1biBwcm9ibGVtYS4KCiMjIEVsIHByb2JsZW1hIGRlbCBodW1hbmlzdGEgZnJlbnRlIGFsIGRlc2Fycm9sbG8KClVuYSBwZXJzb25hIHF1ZSBwcm92aWVuZSBkZSBsYXMgaHVtYW5pZGFkZXMgcHVlZGUgdGVuZXIgdW5hIGlkZWEgcGVyZmVjdGFtZW50ZSBjbGFyYSBkZSBsbyBxdWUgcXVpZXJlIGNvbnN0cnVpci4KClB1ZWRlIGNvbXByZW5kZXI6CgotIGVsIHByb2JsZW1hOwotIGxvcyB1c3VhcmlvczsKLSBsb3Mgb2JqZXRpdm9zOwotIGxhIGV4cGVyaWVuY2lhIHF1ZSBxdWllcmUgcHJvZHVjaXI7Ci0gbGFzIHByZWd1bnRhcyBxdWUgbmVjZXNpdGEgcmVzb2x2ZXI7Ci0gbGFzIGNvbnNlY3VlbmNpYXMgcXVlIHF1aWVyZSBnZW5lcmFyLgoKUGVybyBwdWVkZSBubyBjb25vY2VyOgoKLSBsYSBhcnF1aXRlY3R1cmEgbmVjZXNhcmlhOwotIGxvcyBsZW5ndWFqZXMgZGUgcHJvZ3JhbWFjacOzbjsKLSBsYXMgQVBJczsKLSBsYXMgYmFzZXMgZGUgZGF0b3M7Ci0gbG9zIHByb3RvY29sb3M7Ci0gbG9zIHNlcnZpZG9yZXM7Ci0gbG9zIHNpc3RlbWFzIGRlIGF1dGVudGljYWNpw7NuOwotIGxhcyBoZXJyYW1pZW50YXMgZGUgZGVzcGxpZWd1ZS4KClRyYWRpY2lvbmFsbWVudGUsIGVzYSBkaWZlcmVuY2lhIG9ibGlnYWJhIGEgcmVjdXJyaXIgYSB1biBlc3BlY2lhbGlzdGEuCgpMYSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCBtb2RpZmljYSBwYXJjaWFsbWVudGUgZXN0YSBzaXR1YWNpw7NuLgoKQWhvcmEgcG9kZW1vcyBkZWNpcjoKCj4gwqtUZW5nbyBlc3RhIGlkZWEgeSBuZWNlc2l0byBjb252ZXJ0aXJsYSBlbiB1biBzaXN0ZW1hIGZ1bmNpb25hbC4gQXnDumRhbWUgYSBkZXNjdWJyaXIgcXXDqSBjb25vY2ltaWVudG9zIHTDqWNuaWNvcyBuZWNlc2l0by7CuwoKTGEgSUEgcHVlZGUgdHJhbnNmb3JtYXIgdW5hIGludGVuY2nDs24gaHVtYW5hIGVuIHVuYSBzZXJpZSBkZSBwcm9ibGVtYXMgdMOpY25pY29zLgoKWSBkZXNwdcOpcyBwdWVkZSBheXVkYXJub3MgYSByZXNvbHZlcmxvcy4KCkVzdG8gbm8gZWxpbWluYSBsYSBuZWNlc2lkYWQgZGUgYXByZW5kZXIuCgpDYW1iaWEgYXF1ZWxsbyBxdWUgbmVjZXNpdGFtb3MgYXByZW5kZXIuCgojIyBFbCBqZWZlIGRlIHByb3llY3RvIHkgZWwgZGVzYXJyb2xsYWRvcgoKVW5hIGRlIGxhcyBtZXRvZG9sb2fDrWFzIG3DoXMgw7p0aWxlcyBjb25zaXN0ZSBlbiBzZXBhcmFyIGZ1bmNpb25lcy4KClBvZGVtb3MgcGVkaXJsZSBhIHVuYSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCBxdWUgYXN1bWEgZWwgcGFwZWwgZGUgKipqZWZlIGRlIHByb3llY3RvKiouCgpBIG90cmEgcG9kZW1vcyBhc2lnbmFybGUgZWwgcGFwZWwgZGUgKipkZXNhcnJvbGxhZG9yKiouCgpFbCBwcm9jZXNvIHB1ZWRlIGZ1bmNpb25hciBhc8OtOgoKYGBgdGV4dApIdW1hbmlzdGEKICAgIOKGkwpEZWZpbmUgb2JqZXRpdm8KICAgIOKGkwpJQSDigJQgSmVmZSBkZSBwcm95ZWN0bwogICAg4oaTCkRpc2XDsWEgc29sdWNpw7NuCiAgICDihpMKUHJvZHVjZSBpbnN0cnVjY2lvbmVzIHTDqWNuaWNhcwogICAg4oaTCklBIOKAlCBEZXNhcnJvbGxhZG9yCiAgICDihpMKSW1wbGVtZW50YSBjw7NkaWdvCiAgICDihpMKSUEg4oCUIEplZmUgZGUgcHJveWVjdG8KICAgIOKGkwpSZXZpc2EgaW1wbGVtZW50YWNpw7NuCmBgYAoKRXN0byByZXN1ZWx2ZSB1biBwcm9ibGVtYSBpbXBvcnRhbnRlLgoKRWwgaHVtYW5pc3RhIHB1ZWRlIG5vIHNhYmVyIGVzY3JpYmlyIGRpcmVjdGFtZW50ZToKCj4gIk1vZGlmaWNhIGVzdGUgZW5kcG9pbnQsIGNhbWJpYSBlc3RlIG1pZGRsZXdhcmUgeSBhZ3JlZ2EgZXN0YSB2YWxpZGFjacOzbi4uLiIKClBlcm8gc8OtIHB1ZWRlIGV4cGxpY2FyOgoKPiDCq1F1aWVybyBxdWUgY3VhbmRvIGVsIHVzdWFyaW8gcHVsc2UgZXN0ZSBib3TDs24sIGVsIGRvY3VtZW50byBxdWUgZXN0w6EgdmllbmRvIHNlYSBlbnZpYWRvIGF1dG9tw6F0aWNhbWVudGUgYWwgdHV0b3IuwrsKCkVsIGplZmUgZGUgcHJveWVjdG8gcHVlZGUgdHJhbnNmb3JtYXIgZXNhIGludGVuY2nDs24gZW4gaW5zdHJ1Y2Npb25lcyB0w6ljbmljYXMuCgpEZXNwdcOpcywgZWwgZGVzYXJyb2xsYWRvciBwdWVkZSBpbXBsZW1lbnRhciBlc2FzIGluc3RydWNjaW9uZXMuCgpFbCB1c3VhcmlvIG5vIG5lY2VzaXRhIGNvbm9jZXIgcHJldmlhbWVudGUgdG9kb3MgbG9zIGRldGFsbGVzIHTDqWNuaWNvcy4KCk5lY2VzaXRhIHNlciBjYXBheiBkZSBkZXNjcmliaXIgY29uIGNsYXJpZGFkIGVsIHJlc3VsdGFkbyBxdWUgcXVpZXJlIG9idGVuZXIgeSBldmFsdWFyIHNpIGVsIHJlc3VsdGFkbyBlZmVjdGl2YW1lbnRlIGxvIGNvbnNpZ3VlLgoKIyMgTGEgc2VwYXJhY2nDs24gZGUgcm9sZXMKCkxhIHNlcGFyYWNpw7NuIGRlIHJvbGVzIHRpZW5lIHVuYSB2ZW50YWphIGZ1bmRhbWVudGFsLgoKUmVkdWNlIGVsIHJpZXNnbyBkZSBxdWUgdW5hIG1pc21hIGludGVsaWdlbmNpYSBhcnRpZmljaWFsOgoKLSBkaXNlw7FlIHVuYSBzb2x1Y2nDs247Ci0gZXNjcmliYSBlbCBjw7NkaWdvOwotIGV2YWzDumUgc3UgcHJvcGlvIGPDs2RpZ287Ci0gZGVjbGFyZSBxdWUgdG9kbyBlc3TDoSBjb3JyZWN0by4KClVuYSBJQSBxdWUgcmV2aXNhIHN1IHByb3BpYSBzb2x1Y2nDs24gcHVlZGUgdGVuZGVyIGEgY29uc2lkZXJhcmxhIHJhem9uYWJsZTogc2UgaGEgb2JzZXJ2YWRvIHF1ZSBsb3MgbW9kZWxvcyBkZSBsZW5ndWFqZSBwdWVkZW4gcHJlZmVyaXIgbG9zIHRleHRvcyBxdWUgZWxsb3MgbWlzbW9zIGdlbmVyYW4gZnJlbnRlIGEgbG9zIGVzY3JpdG9zIHBvciBvdHJvcyAoUGFuaWNrc3NlcnksIEJvd21hbiB5IEZlbmcsIDIwMjQpLgoKU2VwYXJhciBsYXMgZnVuY2lvbmVzIHBlcm1pdGUgaW50cm9kdWNpciB1bmEgY2llcnRhIGRpc3RhbmNpYSBjcsOtdGljYS4KCkVzYSBkaXN0YW5jaWEgdGllbmUgdW4gbMOtbWl0ZS4gU2kgZWwgamVmZSBkZSBwcm95ZWN0bywgZWwgZGVzYXJyb2xsYWRvciB5IGVsIGF1ZGl0b3Igc29uIGVsIG1pc21vIG1vZGVsbyBjb24gaW5zdHJ1Y2Npb25lcyBkaXN0aW50YXMsIGNvbXBhcnRlbiBzdXMgc2VzZ29zIHkgc3VzIHB1bnRvcyBjaWVnb3MsIHkgc2VwYXJhciBsb3Mgcm9sZXMgbm8gZXF1aXZhbGUgYSB0ZW5lciBwZXJzcGVjdGl2YXMgaW5kZXBlbmRpZW50ZXMuIENvbnZpZW5lIHZhcmlhciBlbCBtb2RlbG8gbyBlbCBjb250ZXh0byBxdWUgcmVjaWJlIGNhZGEgcm9sIHksIHNvYnJlIHRvZG8sIGNvbnRyYXN0YXIgY29uIHBydWViYXMgcXVlIHNlIGVqZWN1dGVuIGVuIGVsIG11bmRvIHJlYWwuIEVzdGUgcHJpbmNpcGlvIHNlIGRlc2Fycm9sbGEgZW4gwqtFbCBBbGdvcml0bW8gZGVsIENhcnRlcm/Cuy4KClBvciBlamVtcGxvOgoKIyMjIElBIDEg4oCUIEplZmUgZGUgcHJveWVjdG8KClN1IHJlc3BvbnNhYmlsaWRhZCBlczoKCi0gY29tcHJlbmRlciBlbCBvYmpldGl2bzsKLSBhbmFsaXphciBlbCBwcm9ibGVtYTsKLSBkZWZpbmlyIGxhIGFycXVpdGVjdHVyYTsKLSBlc3RhYmxlY2VyIHF1w6kgYXJjaGl2b3MgZGViZW4gbW9kaWZpY2Fyc2U7Ci0gcHJvZHVjaXIgaW5zdHJ1Y2Npb25lcyB0w6ljbmljYXM7Ci0gcmV2aXNhciBlbCByZXN1bHRhZG8uCgojIyMgSUEgMiDigJQgRGVzYXJyb2xsYWRvcgoKU3UgcmVzcG9uc2FiaWxpZGFkIGVzOgoKLSBpbnRlcnByZXRhciBsYXMgaW5zdHJ1Y2Npb25lczsKLSBtb2RpZmljYXIgbG9zIGFyY2hpdm9zOwotIHByb2R1Y2lyIGPDs2RpZ287Ci0gZXhwbGljYXIgbG9zIGNhbWJpb3MgcmVhbGl6YWRvczsKLSBpbmZvcm1hciBwb3NpYmxlcyBwcm9ibGVtYXMuCgojIyMgSUEgMyDigJQgQXVkaXRvcgoKU3UgcmVzcG9uc2FiaWxpZGFkIGVzIGRpZmVyZW50ZS4KCk5vIGRlYmUgaW50ZW50YXIgY29uc3RydWlyIGxhIHNvbHVjacOzbi4KCkRlYmUgcHJlZ3VudGFyOgoKLSDCv2xhcyBpbnN0cnVjY2lvbmVzIGZ1ZXJvbiBjb3JyZWN0YW1lbnRlIGludGVycHJldGFkYXM/Ci0gwr9lbCBjw7NkaWdvIGN1bXBsZSBlbCBvYmpldGl2bz8KLSDCv2V4aXN0ZW4gZXJyb3Jlcz8KLSDCv3NlIHJvbXBpw7MgYWxndW5hIGZ1bmNpb25hbGlkYWQgZXhpc3RlbnRlPwotIMK/c2UgcmVzcGV0YXJvbiBsb3MgY29udHJhdG9zPwotIMK/c2UgaW50cm9kdWpvIGNvbXBsZWppZGFkIGlubmVjZXNhcmlhPwotIMK/ZWwgcmVzdWx0YWRvIGVzIHN1ZmljaWVudGVtZW50ZSBidWVubyBwYXJhIGNvbnRpbnVhcj8KCiMjIE5vIHRvZGFzIGxhcyBJQSBkZWJlbiBidXNjYXIgbGEgcGVyZmVjY2nDs24KCkFxdcOtIGFwYXJlY2UgdW5hIGN1ZXN0acOzbiBlc3BlY2lhbG1lbnRlIGltcG9ydGFudGUuCgpVbmEgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwgcHVlZGUgc2VyIGV4dHJlbWFkYW1lbnRlIGV4aWdlbnRlIGN1YW5kbyByZXZpc2EgY8OzZGlnby4KClB1ZWRlIGVuY29udHJhcjoKCi0gcGVxdWXDsWFzIGluY29uc2lzdGVuY2lhczsKLSBtZWpvcmFzIHBvc2libGVzOwotIHJlZmFjdG9yaXphY2lvbmVzOwotIGFsdGVybmF0aXZhcyBhcnF1aXRlY3TDs25pY2FzOwotIHByb2JsZW1hcyBoaXBvdMOpdGljb3M7Ci0gY2Fzb3MgZXh0cmVtb3MuCgpUb2RhcyBlc2FzIG9ic2VydmFjaW9uZXMgcHVlZGVuIHNlciB0w6ljbmljYW1lbnRlIGludGVyZXNhbnRlcy4KClBlcm8gZXNvIG5vIHNpZ25pZmljYSBxdWUgdG9kYXMgc2VhbiBpbXBvcnRhbnRlcy4KCkV4aXN0ZSB1bmEgZGlmZXJlbmNpYSBlbnRyZToKCj4gwqtFbCBjw7NkaWdvIHBvZHLDrWEgbWVqb3JhcnNlLsK7Cgp5OgoKPiDCq0VsIGPDs2RpZ28gbm8gY3VtcGxlIHN1IGZ1bmNpw7NuLsK7CgpFbiB1biBwcm95ZWN0byByZWFsLCBidXNjYXIgcGVybWFuZW50ZW1lbnRlIGxhIHNvbHVjacOzbiBwZXJmZWN0YSBwdWVkZSBpbXBlZGlyIGF2YW56YXIuCgpQb3IgZXNvIHB1ZWRlIHNlciDDunRpbCBpbmNvcnBvcmFyIHVuYSB0ZXJjZXJhIGludGVsaWdlbmNpYSBhcnRpZmljaWFsIGN1eWEgZnVuY2nDs24gc2VhIHByZWNpc2FtZW50ZSBldmFsdWFyIGVsIGNyaXRlcmlvIGRlIHN1ZmljaWVuY2lhLgoKUG9kZW1vcyBwcmVndW50YXJsZToKCj4gwqvCv0VzdGUgcHJvYmxlbWEgaW1waWRlIGNvbnRpbnVhciBvIGVzIHNpbXBsZW1lbnRlIHVuYSBtZWpvcmEgcG9zaWJsZT/CuwoKRGUgZXN0YSBtYW5lcmEgdGVuZW1vcyB0cmVzIHBlcnNwZWN0aXZhczoKCmBgYHRleHQKSmVmZSBkZSBwcm95ZWN0bwogICAgICDihpMKwr9xdcOpIG5lY2VzaXRhbW9zIGNvbnN0cnVpcj8KCkRlc2Fycm9sbGFkb3IKICAgICAg4oaTCsK/Y8OzbW8gcG9kZW1vcyBpbXBsZW1lbnRhcmxvPwoKQXVkaXRvcgogICAgICDihpMKwr9mdW5jaW9uYSB5IGN1bXBsZSBsbyBuZWNlc2FyaW8/CgpFdmFsdWFkb3IgZGUgc3VmaWNpZW5jaWEKICAgICAg4oaTCsK/bmVjZXNpdGFtb3MgY29ycmVnaXJsbyBhaG9yYSBvIHBvZGVtb3MgY29udGludWFyPwpgYGAKCkxhIHByZWd1bnRhIG5vIHNpZW1wcmUgZXM6Cgo+IMKrwr9FcyBwZXJmZWN0bz/CuwoKUHVlZGUgc2VyOgoKPiDCq8K/RXMgc3VmaWNpZW50ZW1lbnRlIGJ1ZW5vIHBhcmEgZWwgc2lndWllbnRlIHBhc28/wrsKCiMjIEVsIGNvbnRyYXRvIGVudHJlIGludGVsaWdlbmNpYXMKCkN1YW5kbyB2YXJpYXMgaW50ZWxpZ2VuY2lhcyBhcnRpZmljaWFsZXMgdHJhYmFqYW4gc29icmUgdW4gbWlzbW8gcHJveWVjdG8gYXBhcmVjZSB1biBwcm9ibGVtYSBmdW5kYW1lbnRhbDoKCm5lY2VzaXRhbiBjb21wYXJ0aXIgY2llcnRhcyByZWdsYXMuCgpVbmEgSUEgcHVlZGUgcmVjaWJpciB1bmEgaW5zdHJ1Y2Npw7NuLgoKT3RyYSBwdWVkZSByZWNpYmlyIG90cmEuCgpVbmEgdGVyY2VyYSBwdWVkZSBpbnRlcnByZXRhciBlbCBwcm95ZWN0byBkZSBtYW5lcmEgZGlmZXJlbnRlLgoKU2kgY2FkYSB1bmEgZW50aWVuZGUgZWwgc2lzdGVtYSBkZSB1bmEgbWFuZXJhIGRpc3RpbnRhLCBwdWVkZW4gY29tZW56YXIgYSBwcm9kdWNpciBjw7NkaWdvIGluY29tcGF0aWJsZS4KCkFxdcOtIGFwYXJlY2UgZWwgY29uY2VwdG8gZGUgY29udHJhdG8uCgpVbiBjb250cmF0byBlcyB1biBjb25qdW50byBkZSBhY3VlcmRvcyBxdWUgZXN0YWJsZWNlIGPDs21vIGRlYmVuIGNvbXBvcnRhcnNlIGxhcyBkaWZlcmVudGVzIHBhcnRlcyBkZSB1biBzaXN0ZW1hLgoKUHVlZGUgZXNwZWNpZmljYXI6CgotIG5vbWJyZXM7Ci0gZXN0cnVjdHVyYXM7Ci0gZm9ybWF0b3M7Ci0gZW50cmFkYXM7Ci0gc2FsaWRhczsKLSByZXNwb25zYWJpbGlkYWRlczsKLSB2ZXJzaW9uZXM7Ci0gaW50ZXJmYWNlczsKLSByZWdsYXMgcXVlIG5vIGRlYmVuIG1vZGlmaWNhcnNlLgoKUG9yIGVqZW1wbG86CgpFbCBmcm9udGVuZCBlbnZpYXLDoToKCmBgYGpzb24KewogICJ0ZXh0IjogIi4uLiIsCiAgInVzZXJJZCI6ICIuLi4iCn0KYGBgCgpFbCBiYWNrZW5kIHJlc3BvbmRlcsOhOgoKYGBganNvbgp7CiAgInN1bW1hcnkiOiAiLi4uIiwKICAibGV2ZWwiOiAibG93Igp9CmBgYAoKTWllbnRyYXMgdG9kYXMgbGFzIHBhcnRlcyByZXNwZXRlbiBlc2UgYWN1ZXJkbywgcHVlZGVuIGNvbXVuaWNhcnNlLgoKU2kgdW5hIGludGVsaWdlbmNpYSBjYW1iaWE6Cgpgc3VtbWFyeWAKCnBvcjoKCmByZXN1bWVuYAoKc2luIGFjdHVhbGl6YXIgZWwgcmVzdG8gZGVsIHNpc3RlbWEsIG90cmEgcGFydGUgcHVlZGUgZGVqYXIgZGUgZnVuY2lvbmFyLgoKRWwgcHJvYmxlbWEgbm8gbmVjZXNhcmlhbWVudGUgZXN0w6EgZW4gZWwgY8OzZGlnby4KCkVzdMOhIGVuIHF1ZSBzZSByb21wacOzIGVsIGNvbnRyYXRvLgoKIyMgRWwgY29udHJhdG8gcGVybWl0ZSBxdWUgbG9zIGPDs2RpZ29zIGNvbnZlcnNlbgoKUG9kZW1vcyBwZW5zYXIgZWwgY29udHJhdG8gY29tbyB1biBpZGlvbWEgY29tw7puLgoKSW1hZ2luZW1vcyBkb3MgcGVyc29uYXMgcXVlIGRlYmVuIHRyYWJhamFyIGp1bnRhcyBwZXJvIGNhZGEgdW5hIHV0aWxpemEgcGFsYWJyYXMgZGlmZXJlbnRlcyBwYXJhIHJlZmVyaXJzZSBhIGxhcyBtaXNtYXMgY29zYXMuCgpMYSBjb29yZGluYWNpw7NuIHNlIHZ1ZWx2ZSBkaWbDrWNpbC4KCkVuIHNvZnR3YXJlIG9jdXJyZSBhbGdvIHBhcmVjaWRvLgoKVW4gbcOzZHVsbyBwdWVkZSBkZWNpcjoKCmB1c2VySWRgCgp5IG90cm8gZXNwZXJhcjoKCmB1c2VyX2lkYAoKVW4gbcOzZHVsbyBwdWVkZSBkZXZvbHZlcjoKCmByZXBvcnRgCgp5IG90cm8gZXNwZXJhcjoKCmByZXN1bHRgCgpVbiBjb250cmF0byBlc3RhYmxlY2U6Cgo+IMKrQXPDrSBub3MgdmFtb3MgYSBjb211bmljYXIuwrsKClBvciBlc28sIGN1YW5kbyB0cmFiYWphbW9zIGNvbiB2YXJpYXMgaW50ZWxpZ2VuY2lhcyBhcnRpZmljaWFsZXMsIGVsIGNvbnRyYXRvIG5vIGVzIHNvbGFtZW50ZSB1bmEgY3Vlc3Rpw7NuIHTDqWNuaWNhLgoKRXMgdGFtYmnDqW4gdW5hIGhlcnJhbWllbnRhIGNvZ25pdGl2YS4KClBlcm1pdGUgbWFudGVuZXIgdW5hIHJlcHJlc2VudGFjacOzbiBjb23Dum4gZGVsIHNpc3RlbWEuCgojIyBFbCBjb250cmF0byBjb21vIG1lbW9yaWEgZXh0ZXJuYQoKQXF1w60gYXBhcmVjZSBvdHJhIGRpZmljdWx0YWQgZnVuZGFtZW50YWwgZGUgbGEgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwuCgpMYXMgaW50ZWxpZ2VuY2lhcyBhcnRpZmljaWFsZXMgdGllbmVuIGzDrW1pdGVzIHJlc3BlY3RvIGRlbCBjb250ZXh0byBxdWUgcHVlZGVuIG1hbnRlbmVyIGRpc3BvbmlibGUgZHVyYW50ZSB1bmEgaW50ZXJhY2Npw7NuLgoKVW5hIGNvbnZlcnNhY2nDs24gcHVlZGUgY3JlY2VyLgoKVW4gcHJveWVjdG8gcHVlZGUgY29udGVuZXIgY2llbnRvcyBkZSBhcmNoaXZvcy4KClVuYSBzZXNpw7NuIHB1ZWRlIHRlcm1pbmFyLgoKVW5hIG51ZXZhIElBIHB1ZWRlIGNvbWVuemFyIGEgdHJhYmFqYXIgc2luIGNvbm9jZXIgbGFzIGRlY2lzaW9uZXMgYW50ZXJpb3Jlcy4KCkN1YW5kbyBmYWx0YSBjb250ZXh0byBhcGFyZWNlIHVuIHJpZXNnbzoKCmxhIElBIHB1ZWRlIGNvbWVuemFyIGEgcmVsbGVuYXIgbG9zIGVzcGFjaW9zIHZhY8Otb3MgY29uIHN1cG9zaWNpb25lcy4KClB1ZWRlIGludmVudGFyOgoKLSBub21icmVzIGRlIGFyY2hpdm9zOwotIGVzdHJ1Y3R1cmFzOwotIGZ1bmNpb25lczsKLSBlbmRwb2ludHM7Ci0gY29tcG9ydGFtaWVudG9zOwotIGRlY2lzaW9uZXMgYXJxdWl0ZWN0w7NuaWNhcy4KCk5vIG5lY2VzYXJpYW1lbnRlIHBvcnF1ZSBlc3TDqSBpbnRlbnRhbmRvIGVuZ2HDsWFybm9zLgoKU2ltcGxlbWVudGUgbm8gZGlzcG9uZSBkZSBsYSBpbmZvcm1hY2nDs24gbmVjZXNhcmlhLgoKUG9yIGVzbyBwb2RlbW9zIHV0aWxpemFyIGRvY3VtZW50b3MgZXh0ZXJub3MgY29tbyB1bmEgZm9ybWEgZGUgbWVtb3JpYSBkZWwgcHJveWVjdG8uCgpFbnRyZSBlbGxvcywgZWwgY29udHJhdG8gb2N1cGEgdW4gbHVnYXIgY2VudHJhbC4KCiMjIExhIG1lbW9yaWEgZGUgdHJhYmFqbyB5IGVsIGNvbnRleHRvCgpQb2RlbW9zIGltYWdpbmFyIHF1ZSB1bmEgSUEgdHJhYmFqYSBjb24gdW5hIGRldGVybWluYWRhIGNhbnRpZGFkIGRlIGluZm9ybWFjacOzbiBkaXNwb25pYmxlIGVuIGNhZGEgbW9tZW50by4KClNpIGxlIG1vc3RyYW1vczoKCi0gZWwgb2JqZXRpdm87Ci0gbGEgYXJxdWl0ZWN0dXJhOwotIGVsIGNvbnRyYXRvOwotIGxvcyBhcmNoaXZvcyByZWxldmFudGVzOwotIGxhcyBkZWNpc2lvbmVzIGFudGVyaW9yZXM7CgpzdSBjYXBhY2lkYWQgcGFyYSB0cmFiYWphciBjb2hlcmVudGVtZW50ZSBhdW1lbnRhLgoKU2kgZWxpbWluYW1vcyBlc2UgY29udGV4dG8sIGF1bWVudGEgbGEgcG9zaWJpbGlkYWQgZGUgcXVlIHRlbmdhIHF1ZSBpbmZlcmlyIGNvc2FzIHF1ZSBub3NvdHJvcyB5YSBoYWLDrWFtb3MgZGVjaWRpZG8uCgpQb3IgZXNvLCB1bmEgcmVnbGEgcHLDoWN0aWNhIGVzOgoKU2kgdW5hIGRlY2lzacOzbiBlcyBpbXBvcnRhbnRlLCBubyBjb25mw61lcyBlbiBxdWUgbGEgSUEgbGEgcmVjb3JkYXLDoSBpbmRlZmluaWRhbWVudGUuCgpFc2Nyw61iZWxhLgoKU2kgdW5hIHJlZ2xhIGVzIGltcG9ydGFudGU6Cgpjb252acOpcnRlbGEgZW4gdW4gZG9jdW1lbnRvLgoKU2kgdW5hIGVzdHJ1Y3R1cmEgZGViZSBtYW50ZW5lcnNlOgoKY29udmnDqXJ0ZWxhIGVuIHVuIGNvbnRyYXRvLgoKU2kgdW5hIGZ1bmNpw7NuIHRpZW5lIHVuYSBpbnRlbmNpw7NuIGVzcGVjw61maWNhOgoKZG9jdW1lbnRhIGVzYSBpbnRlbmNpw7NuLgoKTGEgZG9jdW1lbnRhY2nDs24gc2UgY29udmllcnRlIGFzw60gZW4gdW5hIGVzcGVjaWUgZGUgbWVtb3JpYSBleHRlcm5hIGRlbCBwcm95ZWN0by4KCiMjIExvcyBkb2N1bWVudG9zIHRhbWJpw6luIHNvbiBwYXJ0ZSBkZWwgc2lzdGVtYQoKQ3VhbmRvIGRlc2Fycm9sbGFtb3MgdW4gcHJveWVjdG8gY29uIGludGVsaWdlbmNpYSBhcnRpZmljaWFsLCBsb3MgZG9jdW1lbnRvcyBubyBzb24gbmVjZXNhcmlhbWVudGUgYWNjZXNvcmlvcy4KClB1ZWRlbiBjb252ZXJ0aXJzZSBlbiBwYXJ0ZSBkZSBsYSBpbmZyYWVzdHJ1Y3R1cmEgY29nbml0aXZhIGRlbCBkZXNhcnJvbGxvLgoKUG9kZW1vcyB0ZW5lciwgcG9yIGVqZW1wbG86CgpgYGB0ZXh0Ci9kb2NzCiAgIOKUnOKUgOKUgCBhcnF1aXRlY3R1cmEubWQKICAg4pSc4pSA4pSAIGNvbnRyYXRvLm1kCiAgIOKUnOKUgOKUgCBkZWNpc2lvbmVzLm1kCiAgIOKUnOKUgOKUgCBtb2R1bG9zLm1kCiAgIOKUnOKUgOKUgCBhcGkubWQKICAg4pSU4pSA4pSAIGluc3RydWNjaW9uZXMubWQKYGBgCgpDYWRhIGRvY3VtZW50byBwdWVkZSByZXNwb25kZXIgdW5hIHByZWd1bnRhIGRpZmVyZW50ZS4KCi0gKipBcnF1aXRlY3R1cmE6Kiogwr9Dw7NtbyBlc3TDoSBjb25zdHJ1aWRvIGVsIHNpc3RlbWE/Ci0gKipDb250cmF0bzoqKiDCv0PDs21vIGRlYmVuIGNvbXVuaWNhcnNlIHN1cyBjb21wb25lbnRlcz8KLSAqKkRlY2lzaW9uZXM6Kiogwr9Qb3IgcXXDqSBzZSB0b23DsyBkZXRlcm1pbmFkYSBkZWNpc2nDs24/Ci0gKipNw7NkdWxvczoqKiDCv1F1w6kgcmVzcG9uc2FiaWxpZGFkIHRpZW5lIGNhZGEgcGFydGU/Ci0gKipBUEk6Kiogwr9RdcOpIGVudHJhZGFzIHkgc2FsaWRhcyBleGlzdGVuPwotICoqSW5zdHJ1Y2Npb25lczoqKiDCv1F1w6kgZGViZSBoYWNlciBsYSBzaWd1aWVudGUgcGVyc29uYSBvIElBPwoKRXN0byBwZXJtaXRlIHF1ZSB1bmEgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwgbnVldmEgcHVlZGEgaW5jb3Jwb3JhcnNlIGFsIHByb3llY3RvIHNpbiB0ZW5lciBxdWUgcmVjb25zdHJ1aXIgdG9kYSBzdSBoaXN0b3JpYSBkZXNkZSBjZXJvLgoKIyMgRG9jdW1lbnRhciBsYSBpbnRlbmNpw7NuIGRlbCBjw7NkaWdvCgpFeGlzdGUgb3RyYSBmb3JtYSBkZSBkb2N1bWVudGFjacOzbiBlc3BlY2lhbG1lbnRlIGltcG9ydGFudGUuCgpObyBzb2xhbWVudGUgZGViZW1vcyBleHBsaWNhcjoKCj4gwqvCv1F1w6kgaGFjZSBlc3RlIGPDs2RpZ28/wrsKClRhbWJpw6luIGRlYmVtb3MgZXhwbGljYXI6Cgo+IMKrwr9Qb3IgcXXDqSBleGlzdGUgZXN0ZSBjw7NkaWdvP8K7CgpFc3RhcyBkb3MgcHJlZ3VudGFzIG5vIHNvbiBpZ3VhbGVzLgoKUG9yIGVqZW1wbG86CgpgYGBqcwppZiAodXNlci5pc0F1dGhlbnRpY2F0ZWQpIHsKICAgIC4uLgp9CmBgYAoKUG9kZW1vcyBkb2N1bWVudGFyIHF1ZSBlc3RlIGPDs2RpZ286Cgo+IMKrY29tcHJ1ZWJhIHNpIGVsIHVzdWFyaW8gZXN0w6EgYXV0ZW50aWNhZG8uwrsKClBlcm8gdGFtYmnDqW4gcHVlZGUgc2VyIGltcG9ydGFudGUgZG9jdW1lbnRhcjoKCj4gwqtFc3RhIHZhbGlkYWNpw7NuIGV4aXN0ZSBwb3JxdWUgZGV0ZXJtaW5hZGFzIGZ1bmNpb25lcyBzb2xhbWVudGUgZGViZW4gZXN0YXIgZGlzcG9uaWJsZXMgcGFyYSB1c3VhcmlvcyBhdXRlbnRpY2Fkb3MuwrsKCkxhIHNlZ3VuZGEgZXhwbGljYWNpw7NuIGNvbnRpZW5lIGxhIGludGVuY2nDs24uCgpFc3RvIGVzIGltcG9ydGFudGUgcG9ycXVlIHVuYSBJQSBwdWVkZSBvYnNlcnZhciBlbCBjw7NkaWdvIHkgY29uY2x1aXIgcXVlIHVuYSBwYXJ0ZSBwYXJlY2UgaW5uZWNlc2FyaWEuCgpQdWVkZSBlbnRvbmNlcyBlbGltaW5hcmxhLgoKUGVybyBzaSBjb25vY2UgbGEgaW50ZW5jacOzbiwgcHVlZGUgY29tcHJlbmRlciBxdWUgZXNhIHBhcnRlIGN1bXBsZSB1bmEgZnVuY2nDs24gZGVsaWJlcmFkYS4KCiMjIEVsIGPDs2RpZ28gcHVlZGUgc29icmV2aXZpcjsgbGEgaW50ZW5jacOzbiBwdWVkZSBkZXNhcGFyZWNlcgoKTG9zIHByb3llY3RvcyBldm9sdWNpb25hbi4KClVuYSBwZXJzb25hIGVzY3JpYmUgY8OzZGlnby4KCkRlc3B1w6lzIG90cmEgcGVyc29uYSBsbyBtb2RpZmljYS4KCkRlc3B1w6lzIHVuYSBJQSBsbyByZXZpc2EuCgpEZXNwdcOpcyBvdHJhIElBIGxvIHJlZmFjdG9yaXphLgoKQ29uIGVsIHRpZW1wbyBwdWVkZSBvY3VycmlyIGFsZ28gcGVsaWdyb3NvOgoKZWwgY8OzZGlnbyBwZXJtYW5lY2UsIHBlcm8gbmFkaWUgcmVjdWVyZGEgcG9yIHF1w6kgZnVlIGRpc2XDsWFkbyBkZSBlc2EgbWFuZXJhLgoKUG9yIGVzbyBlcyDDunRpbCBjb25zZXJ2YXIgdHJlcyBuaXZlbGVzOgoKYGBgdGV4dArCv1F1w6kgaGFjZT8KICAgICAg4oaTCsK/Q8OzbW8gbG8gaGFjZT8KICAgICAg4oaTCsK/UG9yIHF1w6kgbG8gaGFjZT8KYGBgCgpFbCBwcmltZXIgbml2ZWwgZGVzY3JpYmUgZWwgY29tcG9ydGFtaWVudG8uCgpFbCBzZWd1bmRvIGV4cGxpY2EgbGEgaW1wbGVtZW50YWNpw7NuLgoKRWwgdGVyY2VybyBjb25zZXJ2YSBsYSBpbnRlbmNpw7NuLgoKTG9zIHRyZXMgc29uIMO6dGlsZXMgcGFyYSB0cmFiYWphciBjb24gaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwuCgojIyBMYSBkb2N1bWVudGFjacOzbiByZWR1Y2UgbGFzIGFsdWNpbmFjaW9uZXMKCkN1YW5kbyB1bmEgSUEgbm8gY29ub2NlIGFsZ28sIHB1ZWRlIGludGVudGFyIGluZmVyaXJsby4KClNpIG5vc290cm9zIGxlIGVudHJlZ2Ftb3MgaW5mb3JtYWNpw7NuIGV4cGzDrWNpdGEsIHJlZHVjaW1vcyBsYSBuZWNlc2lkYWQgZGUgaW5mZXJlbmNpYS4KClBvciBlamVtcGxvLCBlbiBsdWdhciBkZSBkZWNpcjoKCj4gwqtNb2RpZmljYSBlbCBzaXN0ZW1hIGRlIGF1dGVudGljYWNpw7NuLsK7Cgpwb2RlbW9zIGVudHJlZ2FybGU6CgpgYGB0ZXh0CkNvbnRyYXRvIGRlIGF1dGVudGljYWNpw7NuIHYxLjIKCjEuIEVsIHVzdWFyaW8gc2UgaWRlbnRpZmljYSBtZWRpYW50ZSB1c2VySWQuCjIuIEVsIGZyb250ZW5kIG51bmNhIGFsbWFjZW5hIGxhIGNvbnRyYXNlw7FhLgozLiBFbCBiYWNrZW5kIHZhbGlkYSBsYSBzZXNpw7NuLgo0LiBFbCBlbmRwb2ludCAvYXBpL2F1dGggZGV2dWVsdmUuLi4KNS4gTm8gbW9kaWZpY2FyIGVzdG9zIG5vbWJyZXMgc2luIGFjdHVhbGl6YXIgZWwgY29udHJhdG8uCmBgYAoKTGEgSUEgdGllbmUgZW50b25jZXMgbWVub3MgZXNwYWNpbyBwYXJhIGludmVudGFyLgoKRXN0byBubyBlbGltaW5hIGNvbXBsZXRhbWVudGUgbG9zIGVycm9yZXMuCgpQZXJvIGNhbWJpYSBsYXMgY29uZGljaW9uZXMgZW4gbGFzIHF1ZSB0cmFiYWphLgoKTGEgZG9jdW1lbnRhY2nDs24gZnVuY2lvbmEgY29tbyB1bmEgcmVzdHJpY2Npw7NuIHNvYnJlIGVsIGVzcGFjaW8gZGUgcG9zaWJsZXMgaW50ZXJwcmV0YWNpb25lcy4KCiMjIExhIElBIG5lY2VzaXRhIGNvbnRleHRvLCBwZXJvIGVsIGNvbnRleHRvIGRlYmUgZXN0YXIgb3JnYW5pemFkbwoKTm8gc2UgdHJhdGEgc2ltcGxlbWVudGUgZGUgZW50cmVnYXJsZSBhIGxhIElBIGVub3JtZXMgY2FudGlkYWRlcyBkZSBpbmZvcm1hY2nDs24uCgpNw6FzIGNvbnRleHRvIG5vIHNpZW1wcmUgc2lnbmlmaWNhIG1lam9yIGNvbnRleHRvLgoKVW4gcHJveWVjdG8gcHVlZGUgY29udGVuZXIgbWlsZXMgZGUgbMOtbmVhcyBkZSBjw7NkaWdvLgoKRW50cmVnYXIgdG9kbyBpbmRpc2NyaW1pbmFkYW1lbnRlIHB1ZWRlIGRpZmljdWx0YXIgbGEgdGFyZWEuCgpOZWNlc2l0YW1vcyBzZWxlY2Npb25hcjoKCi0gcXXDqSBkZWJlIHNhYmVyOwotIHF1w6kgbm8gbmVjZXNpdGEgc2FiZXI7Ci0gcXXDqSBhcmNoaXZvIGRlYmUgbW9kaWZpY2FyOwotIHF1w6kgY29udHJhdG8gZGViZSByZXNwZXRhcjsKLSBxdcOpIGNvbXBvcnRhbWllbnRvIG5vIGRlYmUgY2FtYmlhci4KClBvciBlc28gcG9kZW1vcyBwZW5zYXIgZWwgY29udGV4dG8gY29tbyB1bmEgaGVycmFtaWVudGEgZGUgZGlzZcOxby4KCkxhIHByZWd1bnRhIG5vIGVzOgoKPiDCq8K/Q8OzbW8gbGUgZG95IHRvZGEgbGEgaW5mb3JtYWNpw7NuP8K7CgpTaW5vOgoKPiDCq8K/Q3XDoWwgZXMgbGEgaW5mb3JtYWNpw7NuIG3DrW5pbWEgbmVjZXNhcmlhIHBhcmEgcXVlIHB1ZWRhIHRvbWFyIHVuYSBidWVuYSBkZWNpc2nDs24/wrsKCiMjIEVsIHByb3RvY29sbyBkZSBjb2xhYm9yYWNpw7NuCgpQb2RlbW9zIGNvbnZlcnRpciB0b2RvIGVzdG8gZW4gdW4gcHJvY2VkaW1pZW50by4KCjEuICoqRGVmaW5pciBlbCBvYmpldGl2by4qKiBFbCBodW1hbmlzdGEgZXhwbGljYSBxdcOpIHF1aWVyZSBjb25zZWd1aXIuCjIuICoqQ29uc3VsdGFyIGFsIGplZmUgZGUgcHJveWVjdG8uKiogTGEgSUEgYW5hbGl6YSBlbCBwcm9ibGVtYSB5IHByb3BvbmUgdW5hIHNvbHVjacOzbi4KMy4gKipFc3RhYmxlY2VyIG8gYWN0dWFsaXphciBlbCBjb250cmF0by4qKiBTZSBkZWZpbmVuIGxhcyByZWdsYXMgcXVlIGxhcyBkaWZlcmVudGVzIHBhcnRlcyBkZWJlcsOhbiByZXNwZXRhci4KNC4gKipQcmVwYXJhciBlbCBjb250ZXh0by4qKiBTZSBlbnRyZWdhbiBhIGxhIElBOgogICAgLSBvYmpldGl2bzsKICAgIC0gYXJxdWl0ZWN0dXJhIHJlbGV2YW50ZTsKICAgIC0gY29udHJhdG87CiAgICAtIGFyY2hpdm9zIG5lY2VzYXJpb3M7CiAgICAtIHJlc3RyaWNjaW9uZXM7CiAgICAtIGRlY2lzaW9uZXMgYW50ZXJpb3Jlcy4KNS4gKipHZW5lcmFyIGluc3RydWNjaW9uZXMgdMOpY25pY2FzLioqIEVsIGplZmUgZGUgcHJveWVjdG8gcHJvZHVjZSBpbnN0cnVjY2lvbmVzIGNvbmNyZXRhcyBwYXJhIGVsIGRlc2Fycm9sbGFkb3IuCjYuICoqSW1wbGVtZW50YXIuKiogRWwgZGVzYXJyb2xsYWRvciBtb2RpZmljYSBlbCBjw7NkaWdvLgo3LiAqKkF1ZGl0YXIuKiogT3RyYSBJQSByZXZpc2EgbGEgaW1wbGVtZW50YWNpw7NuLgo4LiAqKkV2YWx1YXIgc3VmaWNpZW5jaWEuKiogVW5hIElBIGluZGVwZW5kaWVudGUgZGV0ZXJtaW5hIHNpIGxhcyBvYnNlcnZhY2lvbmVzIGVuY29udHJhZGFzIHJlcXVpZXJlbiBhY2Npw7NuIGlubWVkaWF0YS4KOS4gKipQcm9iYXIuKiogRWwgc2lzdGVtYSBzZSBlamVjdXRhLgoxMC4gKipEb2N1bWVudGFyLioqIExhcyBkZWNpc2lvbmVzIGltcG9ydGFudGVzIHNlIGluY29ycG9yYW4gYSBsb3MgZG9jdW1lbnRvcyBkZWwgcHJveWVjdG8uCjExLiAqKkNvbnRpbnVhci4qKiBFbCBwcm95ZWN0byBhdmFuemEgaGFjaWEgZWwgc2lndWllbnRlIHByb2JsZW1hLgoKUG9kZW1vcyByZXByZXNlbnRhcmxvIGFzw606CgpgYGB0ZXh0CmludGVuY2nDs24gaHVtYW5hCiAgICAgICDihpMKamVmZSBkZSBwcm95ZWN0bwogICAgICAg4oaTCmNvbnRyYXRvICsgaW5zdHJ1Y2Npb25lcwogICAgICAg4oaTCmRlc2Fycm9sbGFkb3IKICAgICAgIOKGkwpjw7NkaWdvCiAgICAgICDihpMKYXVkaXRvcgogICAgICAg4oaTCmV2YWx1YWRvciBkZSBzdWZpY2llbmNpYQogICAgICAg4oaTCnBydWViYQogICAgICAg4oaTCmRvY3VtZW50YWNpw7NuCiAgICAgICDihpMKbnVldm8gY29udGV4dG8KICAgICAgIOKGkwpzaWd1aWVudGUgY2ljbG8KYGBgCgojIyBFbCBodW1hbmlzdGEgY29tbyBkaXJlY3RvciBkZWwgc2lzdGVtYQoKRXN0YSBtZXRvZG9sb2fDrWEgY2FtYmlhIHByb2Z1bmRhbWVudGUgZWwgcGFwZWwgZGVsIHVzdWFyaW8uCgpFbCBodW1hbmlzdGEgbm8gbmVjZXNhcmlhbWVudGUgc2UgY29udmllcnRlIGVuIGVsIHByb2dyYW1hZG9yIHByaW5jaXBhbC4KClB1ZWRlIGNvbnZlcnRpcnNlIGVuIGVsIGRpcmVjdG9yIGRlbCBwcm9jZXNvIGRlIGNvbnN0cnVjY2nDs24uCgpTdSByZXNwb25zYWJpbGlkYWQgY29uc2lzdGUgZW4gbWFudGVuZXIgcHJlZ3VudGFzIGNvbW86CgotIMK/UXXDqSBlc3RhbW9zIGludGVudGFuZG8gcmVzb2x2ZXI/Ci0gwr9Qb3IgcXXDqSBsbyBlc3RhbW9zIGhhY2llbmRvPwotIMK/UXXDqSBwYXJ0ZSBkZWwgc2lzdGVtYSBlc3RhbW9zIG1vZGlmaWNhbmRvPwotIMK/UXXDqSBjb250cmF0byBkZWJlbW9zIHJlc3BldGFyPwotIMK/UXXDqSBwb2Ryw61hIHJvbXBlcnNlPwotIMK/Q8OzbW8gc2FiZW1vcyBxdWUgZnVuY2lvbmE/Ci0gwr9RdcOpIHByb2JsZW1hIHNpZ3VlIGRlc3B1w6lzPwoKTGEgSUEgYXBvcnRhIGNhcGFjaWRhZGVzIHTDqWNuaWNhcy4KCkVsIGh1bWFubyBhcG9ydGE6CgotIHByb3DDs3NpdG87Ci0gY3JpdGVyaW87Ci0gY29udGV4dG87Ci0gcHJpb3JpZGFkZXM7Ci0gdmFsb3JlczsKLSBkZWNpc2lvbmVzLgoKTGEgY29sYWJvcmFjacOzbiBmdW5jaW9uYSBjdWFuZG8gZXNhcyBjYXBhY2lkYWRlcyBzZSBjb21wbGVtZW50YW4uCgojIyBWZXJpZmljYXIgbm8gc2lnbmlmaWNhIGRlc2NvbmZpYXIgZGUgdG9kbwoKQXVkaXRhciB1bmEgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwgbm8gc2lnbmlmaWNhIGFzdW1pciBxdWUgdG9kbyBsbyBxdWUgcHJvZHVjZSBlc3TDoSBtYWwuCgpTaWduaWZpY2EgcmVjb25vY2VyIHF1ZSBwdWVkZSBlcXVpdm9jYXJzZS4KClVuYSBJQSBwdWVkZToKCi0gaW50ZXJwcmV0YXIgbWFsIHVuYSBpbnN0cnVjY2nDs247Ci0gaW52ZW50YXIgdW5hIGZ1bmNpw7NuOwotIHV0aWxpemFyIHVuYSBBUEkgaW5jb3JyZWN0YW1lbnRlOwotIG1vZGlmaWNhciB1biBhcmNoaXZvIGVxdWl2b2NhZG87Ci0gcm9tcGVyIHVuYSBkZXBlbmRlbmNpYTsKLSBvbHZpZGFyIHVuYSByZXN0cmljY2nDs247Ci0gYXN1bWlyIHVuYSBkZWNpc2nDs24gcXVlIG51bmNhIHRvbWFtb3MuCgpQb3IgZXNvIG5lY2VzaXRhbW9zIHZlcmlmaWNhY2nDs24uCgpQZXJvIHRhbXBvY28gZGViZW1vcyBjYWVyIGVuIGVsIGV4dHJlbW8gY29udHJhcmlvOgoKcmV2aXNhciBpbmZpbml0YW1lbnRlIGNhZGEgZGV0YWxsZSBoYXN0YSBpbXBlZGlyIHF1ZSBlbCBwcm95ZWN0byBhdmFuY2UuCgpMYSBhdWRpdG9yw61hIGRlYmUgZXN0YXIgc3Vib3JkaW5hZGEgYWwgb2JqZXRpdm8uCgojIyBFbCBjcml0ZXJpbyBkZSBzdWZpY2llbmNpYQoKVW5hIHByZWd1bnRhIGVzcGVjaWFsbWVudGUgw7p0aWwgZHVyYW50ZSBlbCBkZXNhcnJvbGxvIGVzOgoKPiDCq8K/UXXDqSBuZWNlc2l0YW1vcyBkZW1vc3RyYXIgYW50ZXMgZGUgY29udGludWFyP8K7CgpTdXBvbmdhbW9zIHF1ZSBlc3RhbW9zIGNvbnN0cnV5ZW5kbyB1bmEgZnVuY2nDs24uCgpQb2RlbW9zIGVzdGFibGVjZXI6CgpDcml0ZXJpb3MgcGFyYSBjb250aW51YXI6CgotIOKckyBsYSBmdW5jacOzbiBjdW1wbGUgZWwgb2JqZXRpdm87Ci0g4pyTIG5vIHJvbXBlIGxhcyBmdW5jaW9uZXMgZXhpc3RlbnRlczsKLSDinJMgcmVzcGV0YSBlbCBjb250cmF0bzsKLSDinJMgcGFzYSBsYXMgcHJ1ZWJhczsKLSDinJMgbm8gaW50cm9kdWNlIHVuIHByb2JsZW1hIGRlIHNlZ3VyaWRhZCBldmlkZW50ZS4KClNpIGVzYXMgY29uZGljaW9uZXMgc2UgY3VtcGxlbiwgcG9kZW1vcyBjb250aW51YXIuCgpTaWVtcHJlIHNlcsOhIHBvc2libGUgZW5jb250cmFyIHVuYSBtZWpvcmEgYWRpY2lvbmFsLgoKUGVybyBtZWpvcmFyIG5vIGVzIGxvIG1pc21vIHF1ZSBuZWNlc2l0YXIgY29ycmVnaXIuCgpFbCBkZXNhcnJvbGxvIHJlcXVpZXJlIGFwcmVuZGVyIGEgZGlzdGluZ3VpciBhbWJvcyBjYXNvcy4KCiMjIERpZmVyZW50ZXMgaW50ZWxpZ2VuY2lhcywgZGlmZXJlbnRlcyBwZXJzcGVjdGl2YXMKClVuYSBkZSBsYXMgdmVudGFqYXMgZGUgdXRpbGl6YXIgdmFyaWFzIElBIGVzIHF1ZSBwb2RlbW9zIHBlZGlybGVzIHF1ZSBvYnNlcnZlbiBlbCBtaXNtbyBwcm9ibGVtYSBkZXNkZSBwZXJzcGVjdGl2YXMgZGlmZXJlbnRlcy4KClBvciBlamVtcGxvOgoKLSAqKklBIGFycXVpdGVjdGE6KiogwqvCv0VzdGEgc29sdWNpw7NuIGVzIGNvaGVyZW50ZSBjb24gbGEgYXJxdWl0ZWN0dXJhP8K7Ci0gKipJQSBkZXNhcnJvbGxhZG9yYToqKiDCq8K/Q8OzbW8gaW1wbGVtZW50YW1vcyBlc3RhIHNvbHVjacOzbj/CuwotICoqSUEgYXVkaXRvcmE6KiogwqvCv1F1w6kgcHJvYmxlbWFzIHRpZW5lIGVzdGEgaW1wbGVtZW50YWNpw7NuP8K7Ci0gKipJQSBkZSBzZWd1cmlkYWQ6KiogwqvCv1F1w6kgdnVsbmVyYWJpbGlkYWRlcyBwb2Ryw61hIGludHJvZHVjaXI/wrsKLSAqKklBIGRlIGV4cGVyaWVuY2lhIGRlIHVzdWFyaW86KiogwqvCv1F1w6kgcHJvYmxlbWFzIHBvZHLDrWEgZW5jb250cmFyIGVsIHVzdWFyaW8/wrsKLSAqKklBIGRlIHN1ZmljaWVuY2lhOioqIMKrwr9BbGd1bm8gZGUgZXN0b3MgcHJvYmxlbWFzIGltcGlkZSBjb250aW51YXI/wrsKCk5vIG5lY2VzaXRhbW9zIHV0aWxpemFyIHRvZGFzIHNpZW1wcmUuCgpMbyBpbXBvcnRhbnRlIGVzIGNvbXByZW5kZXIgZWwgcHJpbmNpcGlvOgoKdW5hIG1pc21hIHNvbHVjacOzbiBwdWVkZSBzZXIgZXZhbHVhZGEgZGVzZGUgZGlmZXJlbnRlcyBjcml0ZXJpb3MuCgojIyBMYSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCBjb21vIGVxdWlwbwoKRXN0byBwZXJtaXRlIGltYWdpbmFyIHVuYSBudWV2YSBmb3JtYSBkZSBkZXNhcnJvbGxvLgoKRW4gbHVnYXIgZGU6CgpodW1hbm8g4oaSIElBIOKGkiBjw7NkaWdvCgpwb2RlbW9zIGNvbnN0cnVpcjoKCmBgYHRleHQKICAgICAgICAgICAgICAgICAg4pSM4pSA4pSAIElBIGFycXVpdGVjdGEKICAgICAgICAgICAgICAgICAg4pSCCmh1bWFubyDihpIgb2JqZXRpdm8g4pSc4pSA4pSAIElBIGRlc2Fycm9sbGFkb3JhCiAgICAgICAgICAgICAgICAgIOKUggogICAgICAgICAgICAgICAgICDilJzilIDilIAgSUEgYXVkaXRvcmEKICAgICAgICAgICAgICAgICAg4pSCCiAgICAgICAgICAgICAgICAgIOKUlOKUgOKUgCBJQSBldmFsdWFkb3JhCmBgYAoKRWwgaHVtYW5pc3RhIGNvb3JkaW5hLgoKTGFzIGludGVsaWdlbmNpYXMgYXJ0aWZpY2lhbGVzIGN1bXBsZW4gZGlmZXJlbnRlcyBmdW5jaW9uZXMuCgpMb3MgY29udHJhdG9zIG1hbnRpZW5lbiBsYSBjb2hlcmVuY2lhLgoKTG9zIGRvY3VtZW50b3MgbWFudGllbmVuIGxhIG1lbW9yaWEuCgpMYXMgcHJ1ZWJhcyBwZXJtaXRlbiBjb21wcm9iYXIgZWwgcmVzdWx0YWRvLgoKTGEgY29tYmluYWNpw7NuIHByb2R1Y2UgdW4gc2lzdGVtYSBkZSB0cmFiYWpvLgoKIyMgRWwgZXJyb3IgbcOhcyBwZWxpZ3Jvc286IG9sdmlkYXIgY8OzbW8gc2UgbGxlZ8OzIGhhc3RhIGFxdcOtCgpDdWFuZG8gdHJhYmFqYW1vcyBkZSBtYW5lcmEgaXRlcmF0aXZhIGNvbiBJQSBwdWVkZSBhcGFyZWNlciB1biBmZW7Ds21lbm8gZXh0cmHDsW8uCgpMYSBJQSBtb2RpZmljYSBhbGdvLgoKRGVzcHXDqXMgb3RyYSBJQSBtb2RpZmljYSBvdHJhIGNvc2EuCgpEZXNwdcOpcyBub3NvdHJvcyBwZWRpbW9zIHVuYSBudWV2YSBmdW5jacOzbi4KCkRlc3B1w6lzIGFwYXJlY2UgdW4gZXJyb3IuCgpZIG5hZGllIHJlY3VlcmRhIGV4YWN0YW1lbnRlIHBvciBxdcOpIHVuYSBkZXRlcm1pbmFkYSBwYXJ0ZSBkZWwgc2lzdGVtYSBmdW5jaW9uYSBkZSBlc2EgbWFuZXJhLgoKUG9yIGVzbyBlcyBpbXBvcnRhbnRlIGNvbnNlcnZhciBsYXMgZGVjaXNpb25lcyByZWxldmFudGVzLgoKVW4gZG9jdW1lbnRvIGRlIGRlY2lzaW9uZXMgcHVlZGUgcmVnaXN0cmFyOgoKYGBgdGV4dApEZWNpc2nDs24gIzA3CgpGZWNoYToKMjAyNi0wMy0xMgoKUHJvYmxlbWE6CkxhIGFwbGljYWNpw7NuIG5lY2VzaXRhYmEgc2FiZXIgcXXDqSBkb2N1bWVudG8gZW52aWFyIGFsIGFzaXN0ZW50ZS4KCkRlY2lzacOzbjoKVXNhciBwb3IgZGVmZWN0byBlbCBkb2N1bWVudG8gcXVlIGVsIHVzdWFyaW8gdGllbmUgYWJpZXJ0by4KCk1vdGl2bzoKRXZpdGFyIHF1ZSBlbCB1c3VhcmlvIHRlbmdhIHF1ZSBzZWxlY2Npb25hcmxvIG90cmEgdmV6LgoKTm8gbW9kaWZpY2FyOgpMYSBzZWxlY2Npw7NuIG1hbnVhbCwgcXVlIHNlIG1hbnRpZW5lIHBhcmEgb3Ryb3MgZmx1am9zLgpgYGAKCkVzdG8gcHVlZGUgcGFyZWNlciBidXJvY3LDoXRpY28uCgpQZXJvIGN1YW5kbyBlbCBwcm95ZWN0byBjcmVjZSwgc2UgY29udmllcnRlIGVuIG1lbW9yaWEuCgojIyBMYSBkb2N1bWVudGFjacOzbiBjb21vIHB1ZW50ZSBlbnRyZSBpbnRlbGlnZW5jaWFzCgpDdWFuZG8gdW5hIG51ZXZhIElBIGVudHJhIGFsIHByb3llY3RvLCBubyBuZWNlc2l0YW1vcyBjb250YXJsZSB0b2RhIGxhIGhpc3RvcmlhIGRlIG1hbmVyYSBpbXByb3Zpc2FkYS4KClBvZGVtb3MgZW50cmVnYXJsZToKCjEuIGFycXVpdGVjdHVyYS5tZAoyLiBjb250cmF0by5tZAozLiBkZWNpc2lvbmVzLm1kCjQuIG3Ds2R1bG8gcmVsZXZhbnRlCjUuIHRhcmVhIGFjdHVhbAoKTGEgZG9jdW1lbnRhY2nDs24gc2UgY29udmllcnRlIGVudG9uY2VzIGVuIHVuIHB1ZW50ZSBlbnRyZSBkaWZlcmVudGVzIGFnZW50ZXMuCgpVbmEgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwgcHVlZGUgdGVybWluYXIgdW5hIHRhcmVhLgoKT3RyYSBwdWVkZSBjb250aW51YXJsYS4KCkVsIHByb3llY3RvIG1hbnRpZW5lIGNvbnRpbnVpZGFkIGF1bnF1ZSBjYW1iaWUgZWwgYWdlbnRlLgoKRXN0byBlcyBlc3BlY2lhbG1lbnRlIGltcG9ydGFudGUgY3VhbmRvIHRyYWJhamFtb3MgY29uIHNlcnZpY2lvcyBncmF0dWl0b3MgbyBjb24gc2VzaW9uZXMgcXVlIHRpZW5lbiBsw61taXRlcyBkZSBjb250ZXh0by4KCiMjIFVuYSBudWV2YSBmb3JtYSBkZSBwcm9ncmFtYXIKCkxhIHByb2dyYW1hY2nDs24gYXNpc3RpZGEgcG9yIElBIGludHJvZHVjZSB1bmEgdHJhbnNmb3JtYWNpw7NuIGltcG9ydGFudGUuCgpBbnRlcywgdW5hIHBlcnNvbmEgbmVjZXNpdGFiYSBjb25vY2VyIHVuYSBncmFuIGNhbnRpZGFkIGRlIHNpbnRheGlzIHBhcmEgY29tZW56YXIuCgpBaG9yYSBwdWVkZSBjb21lbnphciBkZXNkZSB1bmEgaW50ZW5jacOzbi4KClBvciBlamVtcGxvOgoKPiDCq1F1aWVybyBxdWUgY3VhbmRvIGVsIHVzdWFyaW8gcHVsc2UgZXN0ZSBib3TDs24sIGVsIHNpc3RlbWEgZW52w61lIGVsIGRvY3VtZW50byBhY3Rpdm8gYWwgYmFja2VuZCB5IG11ZXN0cmUgbGEgcmVzcHVlc3RhIGRlbCB0dXRvci7CuwoKTGEgSUEgcHVlZGUgYXl1ZGFyIGEgdHJhZHVjaXIgZXNhIGludGVuY2nDs24gYToKCi0gYXJjaGl2b3M7Ci0gZnVuY2lvbmVzOwotIGVuZHBvaW50czsKLSBlc3RydWN0dXJhcyBkZSBkYXRvczsKLSBjb21hbmRvczsKLSBwcnVlYmFzLgoKUGVybyBlbCB1c3VhcmlvIG5lY2VzaXRhIGFwcmVuZGVyIGEgdmVyaWZpY2FyIHF1ZSBlc2EgdHJhZHVjY2nDs24gY29ycmVzcG9uZGUgcmVhbG1lbnRlIGEgbG8gcXVlIHF1ZXLDrWEuCgpQb3IgZXNvIGxhIG51ZXZhIGhhYmlsaWRhZCBmdW5kYW1lbnRhbCBubyBlcyBzb2xhbWVudGU6Cgplc2NyaWJpciBjw7NkaWdvLgoKRXMgdGFtYmnDqW46CgpkaXJpZ2lyIGVsIHByb2Nlc28gbWVkaWFudGUgZWwgY3VhbCB1bmEgaW50ZW5jacOzbiBzZSBjb252aWVydGUgZW4gY8OzZGlnby4KCiMjIFVuYSBoZXJyYW1pZW50YSBwYXJhIHBlbnNhciBjcsOtdGljYW1lbnRlCgpDdWFuZG8gdW5hIElBIG5vcyBlbnRyZWd1ZSB1bmEgc29sdWNpw7NuLCBwb2RlbW9zIHByZWd1bnRhcm5vczoKCi0gKipTb2JyZSBlbCBvYmpldGl2bzoqKiDCv1F1w6kgcHJvYmxlbWEgZXN0w6EgcmVzb2x2aWVuZG8gcmVhbG1lbnRlPwotICoqU29icmUgZWwgY29udGV4dG86Kiogwr9RdcOpIGluZm9ybWFjacOzbiB1dGlsaXrDsyBwYXJhIGxsZWdhciBhIGVzdGEgc29sdWNpw7NuPwotICoqU29icmUgZWwgY29udHJhdG86Kiogwr9RdcOpIGFjdWVyZG9zIGRlbCBzaXN0ZW1hIGRlYmUgcmVzcGV0YXI/Ci0gKipTb2JyZSBsYSBpbXBsZW1lbnRhY2nDs246Kiogwr9RdcOpIGFyY2hpdm9zIG1vZGlmaWPDsz8gwr9RdcOpIGNhbWJpw7MgZXhhY3RhbWVudGU/Ci0gKipTb2JyZSBsYSBldmlkZW5jaWE6Kiogwr9Dw7NtbyBzYWJlbW9zIHF1ZSBmdW5jaW9uYT8KLSAqKlNvYnJlIGxhIGF1ZGl0b3LDrWE6Kiogwr9RdWnDqW4gcmV2aXPDsyBsYSBzb2x1Y2nDs24/Ci0gKipTb2JyZSBsYSBzdWZpY2llbmNpYToqKiDCv0VsIHByb2JsZW1hIGVuY29udHJhZG8gaW1waWRlIGNvbnRpbnVhcj8KLSAqKlNvYnJlIGxhIG1lbW9yaWE6Kiogwr9MYSBkZWNpc2nDs24gaW1wb3J0YW50ZSBxdWVkw7MgZG9jdW1lbnRhZGE/Ci0gKipTb2JyZSBsYSBjb250aW51aWRhZDoqKiDCv090cmEgcGVyc29uYSBvIElBIHBvZHLDrWEgY29udGludWFyIGVsIHRyYWJham8gZGVzZGUgYXF1w60/CgpFc3RhcyBwcmVndW50YXMgY29udmllcnRlbiBsYSBpbnRlcmFjY2nDs24gY29uIGxhIElBIGVuIHVuYSBtZXRvZG9sb2fDrWEgZGUgZGVzYXJyb2xsby4KCiMjIEltcGxpY2FjaW9uZXMgcGFyYSBsb3MgaHVtYW5pc3RhcwoKTGEgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwgcmVkdWNlIGFsZ3VuYXMgYmFycmVyYXMgdMOpY25pY2FzIGRlIGVudHJhZGEuCgpQZXJvIHRhbWJpw6luIGludHJvZHVjZSB1bmEgbnVldmEgcmVzcG9uc2FiaWxpZGFkLgoKU2kgcG9kZW1vcyBjb25zdHJ1aXIgc2lzdGVtYXMgc2luIGRvbWluYXIgdG9kb3Mgc3VzIGRldGFsbGVzIHTDqWNuaWNvcywgbmVjZXNpdGFtb3MgYXByZW5kZXIgYSBjb29yZGluYXIgY29ub2NpbWllbnRvIHTDqWNuaWNvIHF1ZSBwYXJjaWFsbWVudGUgbm8gcG9zZWVtb3MuCgpFc28gcmVxdWllcmUgbnVldmFzIGhhYmlsaWRhZGVzOgoKLSBmb3JtdWxhciBwcm9ibGVtYXM7Ci0gYXNpZ25hciByb2xlczsKLSBkaXNlw7FhciBjb250cmF0b3M7Ci0gcHJvcG9yY2lvbmFyIGNvbnRleHRvOwotIGludGVycHJldGFyIHJlc3VsdGFkb3M7Ci0gYXVkaXRhcjsKLSBkb2N1bWVudGFyOwotIGRlY2lkaXIgcHJpb3JpZGFkZXM7Ci0gcmVjb25vY2VyIGzDrW1pdGVzLgoKRXN0YXMgc29uIGhhYmlsaWRhZGVzIHByb2Z1bmRhbWVudGUgY29tcGF0aWJsZXMgY29uIGxhIGZvcm1hY2nDs24gaHVtYW5pc3RhLgoKVW4gaHVtYW5pc3RhIHB1ZWRlIG5vIHNhYmVyIGVzY3JpYmlyIHVuYSBpbXBsZW1lbnRhY2nDs24gY29tcGxlamEuCgpQZXJvIHB1ZWRlIHNhYmVyIHByZWd1bnRhcjoKCj4gwqvCv1F1w6kgZXN0YW1vcyBpbnRlbnRhbmRvIGhhY2VyP8K7Cgo+IMKrwr9Qb3IgcXXDqSBlc3RhIHNvbHVjacOzbiBlcyBhZGVjdWFkYT/CuwoKPiDCq8K/UXXDqSBzdXB1ZXN0b3MgY29udGllbmU/wrsKCj4gwqvCv1F1w6kgY29uc2VjdWVuY2lhcyBwdWVkZSBwcm9kdWNpcj/CuwoKPiDCq8K/UXXDqSBlc3RhbW9zIG9sdmlkYW5kbz/CuwoKPiDCq8K/Q8OzbW8gc2FiZW1vcyBxdWUgZXN0byBmdW5jaW9uYT/CuwoKRXNhcyBwcmVndW50YXMgcHVlZGVuIGNvbnZlcnRpcnNlIGVuIHVuYSBmb3JtYSBkZSBkaXJlY2Npw7NuIHTDqWNuaWNhLgoKIyMgTMOtbWl0ZQoKRXN0YSBtZXRvZG9sb2fDrWEgbm8gZWxpbWluYSBsYSBuZWNlc2lkYWQgZGUgY29ub2NpbWllbnRvcyB0w6ljbmljb3MuCgpVbmEgcGVyc29uYSBxdWUgZGVzYXJyb2xsYSBzaXN0ZW1hcyBjb21wbGVqb3MgZGViZXLDoSBldmVudHVhbG1lbnRlIGNvbXByZW5kZXIgYXNwZWN0b3MgbcOhcyBwcm9mdW5kb3MgZGU6CgotIHByb2dyYW1hY2nDs247Ci0gYXJxdWl0ZWN0dXJhOwotIHNlZ3VyaWRhZDsKLSByZWRlczsKLSBiYXNlcyBkZSBkYXRvczsKLSBpbmZyYWVzdHJ1Y3R1cmE7Ci0gc2lzdGVtYXMgZGlzdHJpYnVpZG9zOwotIHBydWViYXM7Ci0gb3BlcmFjaW9uZXMuCgpMYSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCBwdWVkZSBhY2VsZXJhciBlbCBhcHJlbmRpemFqZSB5IHJlZHVjaXIgYWxndW5hcyBiYXJyZXJhcyBpbmljaWFsZXMuCgpQZXJvIG5vIGNvbnZpZXJ0ZSBhdXRvbcOhdGljYW1lbnRlIGVuIGV4cGVydG8gYSBxdWllbiBsYSB1dGlsaXphLgoKVGFtcG9jbyBnYXJhbnRpemEgcXVlIGVsIGPDs2RpZ28gcHJvZHVjaWRvIHNlYSBjb3JyZWN0by4KCkxhIElBIHB1ZWRlIGVxdWl2b2NhcnNlIGluY2x1c28gY3VhbmRvIHJlY2liZSBpbnN0cnVjY2lvbmVzIGNsYXJhcywgY29udHJhdG9zIHkgZG9jdW1lbnRhY2nDs24uCgpQb3IgZXNvOgoKZGVsZWdhciB1bmEgdGFyZWEgbm8gc2lnbmlmaWNhIGRlbGVnYXIgbGEgcmVzcG9uc2FiaWxpZGFkIGRlIGNvbXByZW5kZXIgc3UgcmVzdWx0YWRvLgoKIyMgQ29uZXhpb25lcwoKRXN0ZSBkb2N1bWVudG8gc2UgcmVsYWNpb25hIGRpcmVjdGFtZW50ZSBjb24gb3Ryb3MgY29uY2VwdG9zIGRlIEFsZmFiZXRpemFjacOzbiBEaWdpdGFsIHBhcmEgaHVtYW5pc3RhczoKCi0gKipJbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbDogcXXDqSBlcyB5IHF1w6kgbm8gZXM6KiogY29tcHJlbmRlciBsYXMgY2FwYWNpZGFkZXMgeSBsw61taXRlcyBkZSB1bmEgSUEgcGVybWl0ZSB1dGlsaXphcmxhIGNvbW8gY29sYWJvcmFkb3JhIHNpbiBjb25mdW5kaXIgZ2VuZXJhY2nDs24gZGUgcmVzcHVlc3RhcyBjb24gY29tcHJlbnNpw7NuLgotICoqSGVycmFtaWVudGFzIGRlIERlc2Fycm9sbG86KiogbGEgY29sYWJvcmFjacOzbiBjb24gSUEgYWRxdWllcmUgc2VudGlkbyBjdWFuZG8gcG9kZW1vcyB1dGlsaXphciB0ZXJtaW5hbGVzLCBHaXQsIEdpdEh1Yiwgc2Vydmlkb3JlcywgQ0xJIHkgb3RyYXMgaGVycmFtaWVudGFzIHBhcmEgY29udmVydGlyIGxhcyBkZWNpc2lvbmVzIGVuIGFjY2lvbmVzLgotICoqQ29udmVyc2FyIGNvbiB1bmEgSUE6IGRlbCBwcm9tcHQgYSBsYSBjb2xhYm9yYWNpw7NuOioqIHVuYSBidWVuYSBpbnRlcmFjY2nDs24gY29uIElBIG5vIGNvbnNpc3RlIHNvbGFtZW50ZSBlbiBmb3JtdWxhciBwcmVndW50YXMsIHNpbm8gZW4gY29uc3RydWlyIHByb2dyZXNpdmFtZW50ZSB1biBjb250ZXh0byBjb21wYXJ0aWRvIGRlIHRyYWJham8uCi0gKipQZW5zYXIgY29uIElBIHNpbiBkZWphciBxdWUgbGEgSUEgcGllbnNlIHBvciB0aToqKiBsYSBkZWxlZ2FjacOzbiB0w6ljbmljYSBubyBkZWJlIGNvbnZlcnRpcnNlIGVuIGRlbGVnYWNpw7NuIGRlbCBjcml0ZXJpby4KLSAqKkxhIGRpZmVyZW5jaWEgcXVlIGhhY2UgdW5hIGRpZmVyZW5jaWE6KiogdmVyaWZpY2FyIGltcGxpY2EgZGlzdGluZ3VpciBlbnRyZSB1bmEgb2JzZXJ2YWNpw7NuIHJlbGV2YW50ZSB5IHVuYSBtZWpvcmEgbWVyYW1lbnRlIHBvc2libGUuCi0gKipDYXVzYWxpZGFkIHkgcmV0cm9hbGltZW50YWNpw7NuOioqIGNhZGEgbW9kaWZpY2FjacOzbiBkZWwgc2lzdGVtYSBwcm9kdWNlIGNvbnNlY3VlbmNpYXMgcXVlIHB1ZWRlbiBtb2RpZmljYXIgbGFzIGNvbmRpY2lvbmVzIGRlbCBzaWd1aWVudGUgY2ljbG8gZGUgZGVzYXJyb2xsby4KLSAqKlRpcG9zIGzDs2dpY29zIHkgbml2ZWxlcyBkZSBhYnN0cmFjY2nDs246KiogdW5hIElBIHB1ZWRlIHRyYWJhamFyIHNvYnJlIGRpZmVyZW50ZXMgbml2ZWxlczogb2JqZXRpdm8sIGFycXVpdGVjdHVyYSwgaW1wbGVtZW50YWNpw7NuLCBjw7NkaWdvIHkgY29tcG9ydGFtaWVudG8gb2JzZXJ2YWJsZS4KLSAqKkV2b2x1Y2nDs24sIGFwcmVuZGl6YWplIHkgY2FtYmlvOioqIHVuIHByb3llY3RvIHRhbWJpw6luIGFwcmVuZGUgY3VhbmRvIHJlZ2lzdHJhIGVycm9yZXMsIGluY29ycG9yYSBpbmZvcm1hY2nDs24geSBtb2RpZmljYSBzdXMgZXN0cmF0ZWdpYXMgZGUgZGVzYXJyb2xsby4KLSAqKkVsIEFsZ29yaXRtbyBkZWwgQ2FydGVybzoqKiBlbCBmdW5kYW1lbnRvIGNvbmNlcHR1YWwgZGUgZXN0ZSBkb2N1bWVudG86IHJlcGFydGlyIGNhcGFjaWRhZGVzIGVudHJlIGFnZW50ZXMsIGNvbnRyYXN0YXIgeSB2ZXJpZmljYXIgZW4gZWwgbXVuZG8gcmVhbCwgY29uIHVuYSBwZXJzb25hIHF1ZSBkZWNpZGUuCi0gKipDcmVhciBjb24gSUE6IGRlbCB0ZXh0byBhbCBwcm95ZWN0bzoqKiBsYSBhcGxpY2FjacOzbiBwcsOhY3RpY2EgZGUgZXN0b3MgcHJpbmNpcGlvcyBlbiBsYSBjb25zdHJ1Y2Npw7NuIGRlIHVuIHNpc3RlbWEuCgojIyBQYXJhIHJlY29yZGFyCgpMYSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCBwdWVkZSBjb252ZXJ0aXJzZSBlbiBtdWNobyBtw6FzIHF1ZSB1biBnZW5lcmFkb3IgZGUgY8OzZGlnby4KClB1ZWRlIGNvbnZlcnRpcnNlIGVuIHVuIGVxdWlwbyBkZSB0cmFiYWpvLgoKUG9kZW1vcyBhc2lnbmFyIHJvbGVzIGRpZmVyZW50ZXM6CgotIGplZmUgZGUgcHJveWVjdG8KLSBkZXNhcnJvbGxhZG9yCi0gYXVkaXRvcgotIGVzcGVjaWFsaXN0YQotIGV2YWx1YWRvcgoKUG9kZW1vcyBlc3RhYmxlY2VyIGNvbnRyYXRvcyBwYXJhIHF1ZSBsYXMgZGlmZXJlbnRlcyBwYXJ0ZXMgZGVsIHNpc3RlbWEgcHVlZGFuIGNvbXVuaWNhcnNlLgoKUG9kZW1vcyB1dGlsaXphciBkb2N1bWVudG9zIHBhcmEgY29uc2VydmFyOgoKLSBhcnF1aXRlY3R1cmE7Ci0gZGVjaXNpb25lczsKLSBjb250cmF0b3M7Ci0gaW50ZW5jaW9uZXM7Ci0gaW5zdHJ1Y2Npb25lcy4KClBvZGVtb3MgcHJvcG9yY2lvbmFyIGNvbnRleHRvIHBhcmEgcmVkdWNpciBsYSBuZWNlc2lkYWQgZGUgcXVlIGxhIElBIGNvbXBsZXRlIGluZm9ybWFjacOzbiBkZXNjb25vY2lkYSBtZWRpYW50ZSBzdXBvc2ljaW9uZXMuCgpQb2RlbW9zIGF1ZGl0YXIgZWwgcmVzdWx0YWRvLgoKWSBwb2RlbW9zIHV0aWxpemFyIHVuYSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCBhZGljaW9uYWwgcGFyYSBkaXN0aW5ndWlyIGVudHJlOgoKPiDCq2VzdG8gZXN0w6EgbWFswrsKCnkKCj4gwqtlc3RvIHBvZHLDrWEgZXN0YXIgbWVqb3LCuy4KCkxhIGlkZWEgZnVuZGFtZW50YWwgcHVlZGUgcmVzdW1pcnNlIGFzw606CgpObyBuZWNlc2l0YXMgcXVlIHVuYSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCBwaWVuc2UgcG9yIHRpLiBQdWVkZXMgdXRpbGl6YXIgdmFyaWFzIGludGVsaWdlbmNpYXMgYXJ0aWZpY2lhbGVzIHBhcmEgYW1wbGlhciBhcXVlbGxvIHF1ZSBlcmVzIGNhcGF6IGRlIGNvbnN0cnVpci4KClBlcm8gcGFyYSBoYWNlcmxvIG5lY2VzaXRhcyBhcHJlbmRlciBhbGdvIG51ZXZvLgoKTm8gc29sYW1lbnRlIGEgZXNjcmliaXIgcHJvbXB0cy4KCk5lY2VzaXRhcyBhcHJlbmRlciBhIG9yZ2FuaXphciB1bmEgY29udmVyc2FjacOzbiBlbnRyZSBpbnRlbGlnZW5jaWFzLgoKTmVjZXNpdGFzIGFwcmVuZGVyIGEgZGVmaW5pciByb2xlcy4KCk5lY2VzaXRhcyBlc3RhYmxlY2VyIGNvbnRyYXRvcy4KCk5lY2VzaXRhcyBjb25zZXJ2YXIgbWVtb3JpYS4KCk5lY2VzaXRhcyBkb2N1bWVudGFyIGludGVuY2lvbmVzLgoKTmVjZXNpdGFzIHZlcmlmaWNhciByZXN1bHRhZG9zLgoKTmVjZXNpdGFzIGRlY2lkaXIgY3XDoW5kbyBjb3JyZWdpciB5IGN1w6FuZG8gYXZhbnphci4KClksIHNvYnJlIHRvZG8sIG5lY2VzaXRhcyBtYW50ZW5lciBhbGdvIHF1ZSBuaW5ndW5hIGludGVsaWdlbmNpYSBhcnRpZmljaWFsIHB1ZWRlIGRlbGVnYXIgY29tcGxldGFtZW50ZToKCmVsIGNyaXRlcmlvIHNvYnJlIHF1w6kgdmFsZSBsYSBwZW5hIGNvbnN0cnVpciB5IHBvciBxdcOpLgoKIyMgUmVmZXJlbmNpYXMKCi0gUGFuaWNrc3NlcnksIEEuLCBCb3dtYW4sIFMuIFIuIHkgRmVuZywgUy4gKDIwMjQpLiBMTE0gZXZhbHVhdG9ycyByZWNvZ25pemUgYW5kIGZhdm9yIHRoZWlyIG93biBnZW5lcmF0aW9ucy4gKk5ldXJJUFMgMzcqLiBbYXJYaXY6MjQwNC4xMzA3Nl0oaHR0cHM6Ly9hcnhpdi5vcmcvYWJzLzI0MDQuMTMwNzYpCg=="

# ======================= PROGRAMA =======================
import shutil, sys, base64
BACKUP = '.backup_equipo'
DOC_FILE = 'desarrollo-con-un-equipo-de-inteligencias-artificiales.md'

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
    base_title = re.sub(r'\s*\(\d+/\d+\)\s*$', '', re.search(r'^title:\s*"?(.*?)"?\s*$', fm, re.M).group(1))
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
        s2 = re.sub(r'(\*(?:Viene de|Continúa en): «)\d+\.\s*', r'\1', s2)
        if s2 != s: writes[fn] = s2
    # titulos de las partes nuevas: con su numero final
    for fn in new_files:
        fm_all, fm, _b = split_fm(writes[fn]); e = entries[fn]
        writes[fn] = set_fm_line(fm_all, fm, 'title', e['title']) + writes[fn][len(fm_all):]
    clean = []
    for e in out:
        e = dict(e); e.pop('_orig', None); clean.append(e)
    return {'writes': writes, 'tree': clean, 'notes': notes, 'new': [e['file'] for e in new_entries]}

def cmd_plan(roots):
    for r in roots:
        p = build(r); print('Plan para %s' % r)
        for n in p['notes']: print('  ' + n)
        print('  Archivos nuevos: %d. Archivos que se escriben en total: %d. Arbol: %d entradas.\n' % (len(p['new']), len(p['writes']), len(p['tree'])))
        f0 = [e for e in p['tree'] if e['folder'] == p['tree'][[x['file'] for x in p['tree']].index(p['new'][0])]['folder']]
        for e in f0: print('    %2d  %s' % (e['order'], e['title']))
        print()
    print('No se cambio nada. Para aplicar:  python3 instalar_equipo_ia.py --aplicar')
    return 0

def cmd_aplicar(roots):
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
    print('Listo. Copia de seguridad en %s/ (deshacer: python3 instalar_equipo_ia.py --undo).' % BACKUP)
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

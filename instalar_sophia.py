#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
instalar_sophia.py - Alinea "¿Qué es SOPHIA y cuál es su función?" con el instrumento real y lo divide en partes de ~5 min.

  python3 instalar_sophia.py --plan      muestra que haria (no cambia nada)
  python3 instalar_sophia.py --aplicar   aplica (copia de seguridad en .backup_sophia/)
  python3 instalar_sophia.py --undo      deshace todo

Corrige las categorias de VPA, agrega el nivel de riesgo, los 20 atomos, los tipos de documento, las cuatro capas reales
(motor, revision semantica, verificacion factual, revision global), los cuatro estados de la verificacion factual,
una seccion de estado actual y limites, y Conexiones. Antes de aplicar comprueba que el motor v4 siga conectado.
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

DOC_B64 = "IyDCv1F1w6kgZXMgU09QSElBIHkgY3XDoWwgZXMgc3UgZnVuY2nDs24/CgojIyAxLiDCv1F1w6kgZXMgU09QSElBPwoKU09QSElBIGVzIGVsIGluc3RydW1lbnRvIGRlIGFuw6FsaXNpcyBjb2duaXRpdm8gZGUgTG9nb0RlbW9jcmFjeS4gU3UgZnVuY2nDs24gZXMgYXl1ZGFyIGEgbGFzIHBlcnNvbmFzIGEgZXhhbWluYXIgY8OzbW8gZXN0w6EgY29uc3RydWlkbyB1biByYXpvbmFtaWVudG8sIGhhY2llbmRvIHZpc2libGVzIGVsZW1lbnRvcyBxdWUgbm9ybWFsbWVudGUgcGVybWFuZWNlbiBvY3VsdG9zIGN1YW5kbyBwZW5zYW1vcywgYXJndW1lbnRhbW9zIG8gaW50ZXJwcmV0YW1vcyBpbmZvcm1hY2nDs24uCgpTT1BISUEgcHVlZGUgYW5hbGl6YXIgYWZpcm1hY2lvbmVzLCBhcmd1bWVudG9zLCBoaXDDs3Rlc2lzLCBleHBsaWNhY2lvbmVzLCBpbnZlc3RpZ2FjaW9uZXMsIHByb3B1ZXN0YXMgeSBvdHJvcyBjb250ZW5pZG9zLgoKU3UgcHJvcMOzc2l0byBubyBlcyBkZWNpcmxlIGFsIHVzdWFyaW8gcXXDqSBkZWJlIHBlbnNhciBuaSBkZXRlcm1pbmFyIGF1dG9tw6F0aWNhbWVudGUgcXVpw6luIHRpZW5lIHJhesOzbi4KClN1IGZ1bmNpw7NuIGVzIHNlw7FhbGFyIGFxdWVsbG9zIGVsZW1lbnRvcyBkZWwgcmF6b25hbWllbnRvIHF1ZSB2YWxlIGxhIHBlbmEgZXhhbWluYXIgY29uIG1heW9yIGF0ZW5jacOzbi4KCj4gIlNPUEhJQSBubyBkZWNpZGUgcXXDqSBwZW5zYXIuIEF5dWRhIGEgdmVyIHF1w6kgdmFsZSBsYSBwZW5hIGV4YW1pbmFyLiIKCi0tLQoKIyMgMi4gUGVuc2FtaWVudG8gY3LDrXRpY28gZW4gbHVnYXIgZGUgdW5hIGNhbGlmaWNhY2nDs24KCkxhIHByb3B1ZXN0YSBhY3R1YWwgZGUgU09QSElBIG5vIGJ1c2NhIGVudHJlZ2FyIHVuYSBub3RhIHF1ZSBwZXJtaXRhIGRldGVybWluYXIgc2kgdW4gcmF6b25hbWllbnRvIGVzIGJ1ZW5vIG8gbWFsby4KClVuIHB1bnRhamUgcHVlZGUgcHJvZHVjaXIgZsOhY2lsbWVudGUgdW5hIGludGVycHJldGFjacOzbiBlcXVpdm9jYWRhOgoKPiAiRXN0ZSBhcmd1bWVudG8gb2J0dXZvIHVuYSBwdW50dWFjacOzbiBhbHRhLCBwb3IgbG8gdGFudG8gZXMgY29ycmVjdG8uIgoKUGVybyB1biByYXpvbmFtaWVudG8gcHVlZGUgY29udGVuZXIgaW5mb3JtYWNpw7NuIHZlcmRhZGVyYSB5LCBhbCBtaXNtbyB0aWVtcG8sIHByZXNlbnRhciB1bmEgaW5mZXJlbmNpYSBkw6liaWwuIFRhbWJpw6luIHB1ZWRlIGNvbnRlbmVyIHVuYSBoaXDDs3Rlc2lzIGludGVyZXNhbnRlIGV4cHJlc2FkYSBjb24gZGVtYXNpYWRhIGNlcnRlemEsIHVuYSBwcmVtaXNhIGluc3VmaWNpZW50ZW1lbnRlIHJlc3BhbGRhZGEgbyB1bmEgY29uY2x1c2nDs24gcXVlIHZhIG3DoXMgYWxsw6EgZGUgbGEgZXZpZGVuY2lhIGRpc3BvbmlibGUuCgpQb3IgZXNvLCBTT1BISUEgdXRpbGl6YSBlbCBjb25jZXB0bzoKCioqVlBBIOKAlCBWYWxlIGxhIFBlbmEgUHJlc3RhciBBdGVuY2nDs24uKioKClZQQSBubyBlcyB1bmEgY2FsaWZpY2FjacOzbi4KCkVzIHVuYSBzZcOxYWwgcXVlIGluZGljYSBxdWUgZXhpc3RlIHVuYSBwYXJ0ZSBkZWwgcmF6b25hbWllbnRvIHF1ZSBtZXJlY2Ugc2VyIGV4YW1pbmFkYSBjb24gbWF5b3IgY3VpZGFkby4KCkVsIG9iamV0aXZvIGVzIHF1ZSBlbCB1c3VhcmlvIG5vIGRlbGVndWUgc3UganVpY2lvIGVuIGxhIGludGVsaWdlbmNpYSBhcnRpZmljaWFsLCBzaW5vIHF1ZSB1dGlsaWNlIGVsIGFuw6FsaXNpcyBwYXJhIGRlc2Fycm9sbGFyIHN1IHByb3BpbyBwZW5zYW1pZW50byBjcsOtdGljby4KCi0tLQoKIyMgMy4gwr9RdcOpIHNpZ25pZmljYSBWUEE/CgpWUEEgc2lnbmlmaWNhICoqVmFsZSBsYSBQZW5hIFByZXN0YXIgQXRlbmNpw7NuKiouCgpFcyBsYSBmb3JtYSBlbiBxdWUgU09QSElBIHByZXNlbnRhIHN1cyBwcmluY2lwYWxlcyBoYWxsYXpnb3MuCgpVbiBkb2N1bWVudG8gcHVlZGUgcHJlc2VudGFyOgoKLSAqKnNpbiBwdW50b3MgZGUgYXRlbmNpw7NuKiogKG5pbmd1bm8pOwotICoqcG9jb3MgcHVudG9zIGRlIGF0ZW5jacOzbioqICh1bm8gbyBkb3MpOwotICoqdmFyaW9zIHB1bnRvcyBkZSBhdGVuY2nDs24qKiAoZGUgdHJlcyBhIGNpbmNvKTsKLSAqKm3Dumx0aXBsZXMgcHVudG9zIGRlIGF0ZW5jacOzbioqIChtw6FzIGRlIGNpbmNvKS4KCkxhIGNhbnRpZGFkIGRlIHB1bnRvcyBpZGVudGlmaWNhZG9zIG5vIGRldGVybWluYSBzaSBlbCBjb250ZW5pZG8gZXMgdmVyZGFkZXJvIG8gZmFsc28uCgpUYW1wb2NvIGRldGVybWluYSBzaSB1bmEgcGVyc29uYSB0aWVuZSByYXrDs24gbyBlc3TDoSBlcXVpdm9jYWRhLgoKU3UgZnVuY2nDs24gZXMgb3JpZW50YXIgbGEgYXRlbmNpw7NuIGRlbCBsZWN0b3IgaGFjaWEgZGV0ZXJtaW5hZGFzIHBhcnRlcyBkZWwgcmF6b25hbWllbnRvLgoKSnVudG8gYWwgVlBBLCBsYSBwYW50YWxsYSBkZSByZXN1bHRhZG9zIG11ZXN0cmEgdW4gKipuaXZlbCBkZSByaWVzZ28qKjogTm9ybWFsLCBBdGVuY2nDs24sIEFsdGEgZnJhZ2lsaWRhZCBvIFJpZXNnbyBleHRyZW1vLiBFcyB1biByZXN1bWVuIGRlIGN1w6FudG9zIGhhbGxhemdvcyBzb24gZGUgc2V2ZXJpZGFkIGFsdGE6IGRvcyBsbGV2YW4gYSDCq0F0ZW5jacOzbsK7LCB0cmVzIGEgwqtBbHRhIGZyYWdpbGlkYWTCuyB5IGN1YXRybyBvIG3DoXMgYSDCq1JpZXNnbyBleHRyZW1vwrsuIEVzIHVuYSBzZcOxYWwgc29icmUgbGEgc29saWRleiBkZWwgcmF6b25hbWllbnRvIHRhbCBjb21vIGVzdMOhIGVzY3JpdG8uIE5vIGRpY2Ugc2kgbG8gYWZpcm1hZG8gZXMgdmVyZGFkZXJvIG5pIGp1emdhIGEgcXVpZW4gbG8gZXNjcmliacOzLgoKQ3VhbmRvIFNPUEhJQSBpZGVudGlmaWNhIHVuIHB1bnRvIGRlIGF0ZW5jacOzbiwgbGEgcHJlZ3VudGEgbm8gZXM6Cgo+ICLCv0VzdG8gZXN0w6EgbWFsPyIKCkxhIHByZWd1bnRhIGVzOgoKPiAiwr9RdcOpIGhheSBhcXXDrSBxdWUgdmFsZSBsYSBwZW5hIGV4YW1pbmFyPyIKCi0tLQoKIyMgNC4gTGFzIGRpbWVuc2lvbmVzIGRlIGFuw6FsaXNpcwoKU09QSElBIG9yZ2FuaXphIHN1IGFuw6FsaXNpcyBlbiBjaW5jbyBkaW1lbnNpb25lcyBwcmluY2lwYWxlczoKCjEuICoqRXN0cnVjdHVyYSBsw7NnaWNhKioKMi4gKipJbmZlcmVuY2lhKioKMy4gKipDYWxpYnJhY2nDs24gZXBpc3TDqW1pY2EqKgo0LiAqKlRyYW5zcGFyZW5jaWEgcmV0w7NyaWNhKioKNS4gKipQZXJ0aW5lbmNpYSBkZWxpYmVyYXRpdmEqKgoKQ2FkYSBkaW1lbnNpw7NuIHBlcm1pdGUgb2JzZXJ2YXIgdW4gYXNwZWN0byBkaWZlcmVudGUgZGVsIHJhem9uYW1pZW50by4KCkVzdGFzIGRpbWVuc2lvbmVzIG5vIGNvbnN0aXR1eWVuIGNpbmNvIG5vdGFzIGluZGVwZW5kaWVudGVzLgoKU29uIGRpZmVyZW50ZXMgcGVyc3BlY3RpdmFzIGRlc2RlIGxhcyBjdWFsZXMgZWwgaW5zdHJ1bWVudG8gcHVlZGUgZW5jb250cmFyIGVsZW1lbnRvcyBxdWUgbWVyZWNlbiBhdGVuY2nDs24uCgotLS0KCiMjIDUuIEVzdHJ1Y3R1cmEgbMOzZ2ljYQoKTGEgZXN0cnVjdHVyYSBsw7NnaWNhIGV4YW1pbmEgY8OzbW8gZXN0w6FuIGNvbnN0cnVpZGFzIHkgcmVsYWNpb25hZGFzIGxhcyBkaWZlcmVudGVzIHBhcnRlcyBkZSB1biByYXpvbmFtaWVudG8uCgpBbGd1bmFzIHByZWd1bnRhcyByZWxldmFudGVzIHNvbjoKCi0gwr9MYXMgcHJlbWlzYXMgc29uIGlkZW50aWZpY2FibGVzPwotIMK/RXhpc3RlIGluZm9ybWFjacOzbiBzdWZpY2llbnRlIHBhcmEgc29zdGVuZXIgbG8gcXVlIHNlIGFmaXJtYT8KLSDCv0hheSBjb250cmFkaWNjaW9uZXMgcmVsZXZhbnRlcz8KLSDCv1VuYSBjb25jbHVzacOzbiBkZXBlbmRlIGRlIHVuYSBwcmVtaXNhIHF1ZSBubyBoYSBzaWRvIHN1ZmljaWVudGVtZW50ZSBlc3RhYmxlY2lkYT8KLSDCv0xhIGNvbmNsdXNpw7NuIG1hbnRpZW5lIHVuYSByZWxhY2nDs24gcmF6b25hYmxlIGNvbiBhcXVlbGxvIHF1ZSBzZSBoYSBwbGFudGVhZG8gcHJldmlhbWVudGU/CgpTT1BISUEgbm8gcHJlc3Vwb25lIHF1ZSB0b2RvcyBsb3MgdGV4dG9zIGRlYmFuIHRlbmVyIGxhIG1pc21hIGVzdHJ1Y3R1cmEuCgpVbmEgaGlww7N0ZXNpcyBjaWVudMOtZmljYSwgdW5hIHJlZmxleGnDs24gZmlsb3PDs2ZpY2EsIHVuYSBleHBsaWNhY2nDs24gaGlzdMOzcmljYSBvIHVuYSBwcm9wdWVzdGEgcG9sw610aWNhIHB1ZWRlbiBvcmdhbml6YXJzZSBkZSBtYW5lcmFzIGRpZmVyZW50ZXMuCgpMbyBxdWUgaW50ZXJlc2EgZXMgaWRlbnRpZmljYXIgYXF1ZWxsb3MgZWxlbWVudG9zIGN1eWEgZXN0cnVjdHVyYSBtZXJlY2Ugc2VyIGV4YW1pbmFkYS4KCi0tLQoKIyMgNi4gSW5mZXJlbmNpYQoKTGEgaW5mZXJlbmNpYSBleGFtaW5hIGxvcyBwYXNvcyBtZWRpYW50ZSBsb3MgY3VhbGVzIHVuYSBwZXJzb25hIHBhc2EgZGUgdW5hcyBpZGVhcyBhIG90cmFzLgoKUG9yIGVqZW1wbG86Cgo+IERhdG8g4oaSIGludGVycHJldGFjacOzbiDihpIgY29uY2x1c2nDs24KCm5vIHNpZ25pZmljYSBhdXRvbcOhdGljYW1lbnRlIHF1ZSBsYSBjb25jbHVzacOzbiBlc3TDqSBkZW1vc3RyYWRhLgoKUHVlZGUgZXhpc3RpciB1biBzYWx0byBlbnRyZSBlc29zIGVsZW1lbnRvcy4KClRhbWJpw6luIHB1ZWRlIG9jdXJyaXIgcXVlIHVuYSByZWxhY2nDs24gY2F1c2FsIHNlYSBzdWdlcmlkYSBjdWFuZG8gc29sYW1lbnRlIGV4aXN0ZSB1bmEgY29ycmVsYWNpw7NuLCBxdWUgdW5hIGdlbmVyYWxpemFjacOzbiBzZSBjb25zdHJ1eWEgYSBwYXJ0aXIgZGUgcG9jb3MgY2Fzb3MgbyBxdWUgdW5hIGNvbmNsdXNpw7NuIHNlYSBtw6FzIGFtcGxpYSBxdWUgbGEgZXZpZGVuY2lhIHF1ZSBsYSBwcmVjZWRlLgoKU09QSElBIGJ1c2NhIGhhY2VyIHZpc2libGVzIGVzdGUgdGlwbyBkZSBzaXR1YWNpb25lcy4KCkVzdG8gbm8gc2lnbmlmaWNhIG5lY2VzYXJpYW1lbnRlIHF1ZSBsYSBjb25jbHVzacOzbiBzZWEgZmFsc2EuCgpTaWduaWZpY2EgcXVlIGVsIGNhbWlubyBxdWUgY29uZHVjZSBoYWNpYSBlbGxhIHZhbGUgbGEgcGVuYSBleGFtaW5hcmxvLgoKLS0tCgojIyA3LiBSdXRhcyBpbmZlcmVuY2lhbGVzCgpBbGd1bm9zIHJhem9uYW1pZW50b3MgY29udGllbmVuIGNhZGVuYXMgZGUgcGFzb3MgbcOhcyBjb21wbGVqYXMuCgpQb3IgZWplbXBsbzoKCj4gRGF0byDihpIgaW50ZXJwcmV0YWNpw7NuIOKGkiBjYXVzYWxpZGFkIOKGkiBnZW5lcmFsaXphY2nDs24g4oaSIHByb3B1ZXN0YQoKQ2FkYSBwYXNvIHB1ZWRlIGludHJvZHVjaXIgdW5hIG51ZXZhIGluZmVyZW5jaWEuCgpNaWVudHJhcyBtw6FzIGV4dGVuc2Egc2VhIGxhIGRpc3RhbmNpYSBlbnRyZSBsYSBldmlkZW5jaWEgaW5pY2lhbCB5IGxhIGNvbmNsdXNpw7NuIGZpbmFsLCBtYXlvciBwdWVkZSBzZXIgbGEgbmVjZXNpZGFkIGRlIGV4YW1pbmFyIGPDs21vIHNlIGNvbnN0cnV5w7MgZXNlIHJlY29ycmlkby4KClNPUEhJQSBwdWVkZSBpZGVudGlmaWNhciBkZXRlcm1pbmFkb3Mgc2FsdG9zLCBhdXNlbmNpYXMgbyBjb25leGlvbmVzIGluc3VmaWNpZW50ZW1lbnRlIHN1c3RlbnRhZGFzIGRlbnRybyBkZSBlc3RhcyBydXRhcy4KCkxhIHByZWd1bnRhIGZ1bmRhbWVudGFsIGVzOgoKPiAiwr9RdcOpIHBhc29zIHBlcm1pdGVuIGxsZWdhciBkZXNkZSBsYSBldmlkZW5jaWEgaGFzdGEgZXN0YSBjb25jbHVzacOzbj8iCgpFc3RhIHByZWd1bnRhIHJlc3VsdGEgZXNwZWNpYWxtZW50ZSBpbXBvcnRhbnRlIGN1YW5kbyB1bmEgb2JzZXJ2YWNpw7NuIHJlYWwgc2UgdXRpbGl6YSBjb21vIHB1bnRvIGRlIHBhcnRpZGEgcGFyYSBjb25zdHJ1aXIgdW5hIGNvbmNsdXNpw7NuIG11Y2hvIG3DoXMgYW1wbGlhLgoKLS0tCgojIyA4LiBDYWxpYnJhY2nDs24gZXBpc3TDqW1pY2EKCkxhIGNhbGlicmFjacOzbiBlcGlzdMOpbWljYSBleGFtaW5hIGxhIHJlbGFjacOzbiBlbnRyZSBhcXVlbGxvIHF1ZSBzZSBzYWJlLCBhcXVlbGxvIHF1ZSBzZSBpbnRlcnByZXRhIHkgZWwgZ3JhZG8gZGUgY2VydGV6YSBjb24gcXVlIHNlIHByZXNlbnRhIHVuYSBpZGVhLgoKTm8gZXMgbG8gbWlzbW8gYWZpcm1hcjoKCj4gIkV4aXN0ZSBldmlkZW5jaWEgcXVlIHN1Z2llcmUgWC4iCgpxdWU6Cgo+ICJFc3TDoSBkZW1vc3RyYWRvIHF1ZSBYLiIKClRhbXBvY28gZXMgZXF1aXZhbGVudGUgZGVjaXI6Cgo+ICJFc3RhIGVzIHVuYSBoaXDDs3Rlc2lzLiIKCnF1ZToKCj4gIkVzdG8gZXMgdW4gaGVjaG8uIgoKTGEgY2FsaWJyYWNpw7NuIHBlcm1pdGUgZGlzdGluZ3VpciBlbnRyZSBkaWZlcmVudGVzIGVzdGFkb3MgZGVsIGNvbm9jaW1pZW50bywgY29tbzoKCi0gaGVjaG9zOwotIGV2aWRlbmNpYTsKLSBpbnRlcnByZXRhY2lvbmVzOwotIGluZmVyZW5jaWFzOwotIGhpcMOzdGVzaXM7Ci0gb3BpbmlvbmVzOwotIHByZWRpY2Npb25lczsKLSBpbmNlcnRpZHVtYnJlcy4KCkVsIG9iamV0aXZvIG5vIGVzIGltcGVkaXIgcXVlIGxhcyBwZXJzb25hcyBmb3JtdWxlbiBoaXDDs3Rlc2lzLgoKVW5hIGhpcMOzdGVzaXMgcHVlZGUgc2VyIGludGVsZWN0dWFsbWVudGUgdmFsaW9zYS4KCkxvIGltcG9ydGFudGUgZXMgcXVlIHB1ZWRhIHJlY29ub2NlcnNlIGNvbW8gaGlww7N0ZXNpcyB5IG5vIHNlYSBwcmVzZW50YWRhIGFjY2lkZW50YWxtZW50ZSBjb21vIGNvbm9jaW1pZW50byBlc3RhYmxlY2lkby4KCi0tLQoKIyMgOS4gVHJhbnNwYXJlbmNpYSByZXTDs3JpY2EKCkxhcyBpZGVhcyBubyBzb2xhbWVudGUgc2UgdHJhbnNtaXRlbiBtZWRpYW50ZSBpbmZvcm1hY2nDs24uCgpMYXMgcGVyc29uYXMgdGFtYmnDqW4gdXRpbGl6YW4gZWplbXBsb3MsIG1ldMOhZm9yYXMsIHByZWd1bnRhcywgY29udHJhc3Rlcywgw6luZmFzaXMgeSBvdHJhcyBmb3JtYXMgZGUgbGVuZ3VhamUgcXVlIHB1ZWRlbiBpbmZsdWlyIGVuIGxhIG1hbmVyYSBlbiBxdWUgdW4gYXJndW1lbnRvIGVzIHJlY2liaWRvLgoKU09QSElBIHB1ZWRlIHNlw7FhbGFyOgoKLSBhbWJpZ8O8ZWRhZGVzIHJlbGV2YW50ZXM7Ci0gY2FyZ2EgZW1vY2lvbmFsOwotIGZvcm11bGFjaW9uZXMgcXVlIHB1ZWRlbiBleGFnZXJhciB1bmEgY29uY2x1c2nDs247Ci0gZGlmZXJlbmNpYXMgZW50cmUgbG8gcXVlIHNlIGFmaXJtYSB5IGxvIHF1ZSBzZSBzdWdpZXJlOwotIHJlY3Vyc29zIHJldMOzcmljb3MgcXVlIHB1ZWRlbiBpbmZsdWlyIGVuIGxhIGludGVycHJldGFjacOzbi4KCkVzdG8gbm8gc2lnbmlmaWNhIHF1ZSBsYSByZXTDs3JpY2Egc2VhIG5lZ2F0aXZhLgoKVW4gYnVlbiBlamVtcGxvIHB1ZWRlIGhhY2VyIGNvbXByZW5zaWJsZSB1bmEgaWRlYSBjb21wbGVqYS4KClVuYSBwcmVndW50YSBwcm92b2NhZG9yYSBwdWVkZSBlc3RpbXVsYXIgbGEgcmVmbGV4acOzbi4KCkxvIGltcG9ydGFudGUgZXMgcG9kZXIgcmVjb25vY2VyIHF1w6kgZnVuY2nDs24gY3VtcGxlIGVsIGxlbmd1YWplIGRlbnRybyBkZWwgcmF6b25hbWllbnRvLgoKLS0tCgojIyAxMC4gUGVydGluZW5jaWEgZGVsaWJlcmF0aXZhCgpVbmEgaW5mb3JtYWNpw7NuIHB1ZWRlIHNlciB2ZXJkYWRlcmEgeSwgc2luIGVtYmFyZ28sIG5vIHNlciByZWxldmFudGUgcGFyYSB1bmEgZGV0ZXJtaW5hZGEgZGlzY3VzacOzbi4KClRhbWJpw6luIHB1ZWRlIG9jdXJyaXIgcXVlIHVuYSBwZXJzb25hIHByZXNlbnRlIG51bWVyb3NvcyBhbnRlY2VkZW50ZXMgc2luIHF1ZSBlc3RvcyBjb250cmlidXlhbiByZWFsbWVudGUgYSByZXNwb25kZXIgbGEgcHJlZ3VudGEgcGxhbnRlYWRhLgoKU09QSElBIGNvbnNpZGVyYSwgcG9yIHRhbnRvLCBsYSBwZXJ0aW5lbmNpYSBkZWxpYmVyYXRpdmEuCgpMYSBwcmVndW50YSBlczoKCj4gIsK/RXN0ZSBjb250ZW5pZG8gY29udHJpYnV5ZSBlZmVjdGl2YW1lbnRlIGEgY29tcHJlbmRlciBlbCBwcm9ibGVtYSBxdWUgc2UgZXN0w6EgZGlzY3V0aWVuZG8/IgoKRXN0YSBkaW1lbnNpw7NuIHBlcm1pdGUgZGlzdGluZ3VpciBlbnRyZSBhY3VtdWxhciBpbmZvcm1hY2nDs24geSBjb25zdHJ1aXIgdW4gcmF6b25hbWllbnRvIHBlcnRpbmVudGUuCgotLS0KCiMjIDExLiBMb3Mgw6F0b21vcyBjb2duaXRpdm9zIHkgbG9zIHRpcG9zIGRlIGRvY3VtZW50bwoKU09QSElBIHV0aWxpemEgKirDoXRvbW9zIGNvZ25pdGl2b3MqKiBjb21vIHVuaWRhZGVzIG3DrW5pbWFzIGRlIGFuw6FsaXNpcy4gSG95IHNvbiAqKjIwKio6IHVubyBwb3IgY2FkYSBjcml0ZXJpbywgeSBjdWF0cm8gY3JpdGVyaW9zIHBvciBjYWRhIGRpbWVuc2nDs24uIENhZGEgw6F0b21vIHJlcHJlc2VudGEgdW4gcGF0csOzbiByZWxldmFudGUgcGFyYSBlbCByYXpvbmFtaWVudG8sIGNvbW8gbGEgY29udHJhZGljY2nDs24sIGxhIGNhdXNhbGlkYWQsIGxhIGdlbmVyYWxpemFjacOzbiwgbGEgY2lyY3VsYXJpZGFkLCBsYSBjYXJnYSBlbW9jaW9uYWwgbyBsYSBmYWx0YSBkZSBldmlkZW5jaWEsIGVudHJlIG90cm9zLgoKTm8gdG9kb3MgY3VtcGxlbiBsYSBtaXNtYSBmdW5jacOzbi4gQWxndW5vcyBkZXRlY3RhbiBzZcOxYWxlcyBxdWUgcHVlZGVuIGNvbnZlcnRpcnNlIGVuIHB1bnRvcyBkZSBhdGVuY2nDs24uIE90cm9zIG1pdGlnYW4gbyBjb250ZXh0dWFsaXphbiB1bmEgc2XDsWFsOiBzb24gZXhwcmVzaW9uZXMgY29uIGxhcyBxdWUgZWwgcHJvcGlvIGF1dG9yIG11ZXN0cmEgcXVlIHlhIHNlIGhpem8gY2FyZ28gZGUgbGEgZGlmaWN1bHRhZCwgY29tbyDCq2VzdGEgdGVuc2nDs24gc2UgcmVzdWVsdmXCuy4gVW4gaGFsbGF6Z28gbWl0aWdhZG8gZGUgZXNlIG1vZG8gbm8gY3VlbnRhIGNvbW8gcHVudG8gZGUgYXRlbmNpw7NuLgoKKipDYWRhIHRleHRvIHNlIGxlZSBzZWfDum4gc3UgdGlwby4qKiBBbnRlcyBkZSBhbmFsaXphciwgU09QSElBIGNsYXNpZmljYSBlbCBkb2N1bWVudG8gZW4gdW5hIGRlIGNpbmNvIG5hdHVyYWxlemFzOiBjaWVudMOtZmljYSwgaW5mb3JtYXRpdmEsIGFyZ3VtZW50YXRpdmEsIHBvbMOtdGljYSBkZWxpYmVyYXRpdmEgbyBub3JtYXRpdmEuIFRhbWJpw6luIHB1ZWRlIHJlY29ub2NlciB0ZXh0b3MgaMOtYnJpZG9zLiBMYSBjbGFzaWZpY2FjacOzbiBpbmNsdXllIHVuIGdyYWRvIGRlIGNvbmZpYW56YSwgcXVlIGxhIHBhbnRhbGxhIG11ZXN0cmEuCgpFbCBtaXNtbyDDoXRvbW8gc2UgbGVlIGRpc3RpbnRvIHNlZ8O6biBlbCB0aXBvIGRlIHRleHRvOiB1bmEgY29udHJhZGljY2nDs24gbm8gcGVzYSBpZ3VhbCBlbiB1biBlc3R1ZGlvIGNpZW50w61maWNvIHF1ZSBlbiB1biBlbnNheW8uIEhveSBsb3MgY3JpdGVyaW9zIGVzcGVjw61maWNvcyBlc3TDoW4gZGVmaW5pZG9zIHBhcmEgbG9zIHRleHRvcyBjaWVudMOtZmljb3MsIGFyZ3VtZW50YXRpdm9zIHkgcG9sw610aWNvczsgbG9zIGluZm9ybWF0aXZvcyB5IG5vcm1hdGl2b3MgdXNhbiBsYSBkZWZpbmljacOzbiBnZW5lcmFsLgoKTG9zIMOhdG9tb3Mgc29uIHVuYSBjYXBhIHTDqWNuaWNhIGRlbCBpbnN0cnVtZW50bzogdHJhbnNmb3JtYW4gY29uY2VwdG9zIGRlIGFuw6FsaXNpcyBjb2duaXRpdm8gZW4gcGF0cm9uZXMgcXVlIHB1ZWRlbiBleGFtaW5hcnNlIGRlIG1hbmVyYSBzaXN0ZW3DoXRpY2EuCgotLS0KCiMjIDEyLiBFbCBtb3RvciBkZXRlcm1pbmlzdGEKClVuYSBjYXJhY3RlcsOtc3RpY2EgZnVuZGFtZW50YWwgZGUgU09QSElBIGVzIGxhIGV4aXN0ZW5jaWEgZGUgdW4gKiptb3RvciBkZXRlcm1pbmlzdGEqKi4KCkVzdGUgbW90b3IgYXBsaWNhIHJlZ2xhcywgY3JpdGVyaW9zIHkgcGF0cm9uZXMgcHJldmlhbWVudGUgZGVmaW5pZG9zIHBvciBlbCBpbnN0cnVtZW50by4KClN1IGZ1bmNpw7NuIGVzIGlkZW50aWZpY2FyIHNlw7FhbGVzIGRlIGFjdWVyZG8gY29uIHVuYSBhcnF1aXRlY3R1cmEgZXhwbMOtY2l0YSB5IHRyYXphYmxlLgoKRWwgbW90b3Igbm8gdXNhIGludGVsaWdlbmNpYSBhcnRpZmljaWFsLiBMZWUgZWwgdGV4dG8gYnVzY2FuZG8gbWFyY2Fkb3JlcyBkZWwgbGVuZ3VhamUsIGVzIGRlY2lyLCBwYWxhYnJhcyB5IGVzdHJ1Y3R1cmFzIGNhcmFjdGVyw61zdGljYXMsIHkgYXBsaWNhIHJlZ2xhcyBmaWphczogZWwgbWlzbW8gdGV4dG8gcHJvZHVjZSBzaWVtcHJlIGVsIG1pc21vIHJlc3VsdGFkby4gVGFtYmnDqW4gZXZhbMO6YSBsYXMgKipydXRhcyBpbmZlcmVuY2lhbGVzKiogY29tcGxldGFzLCBjb21vIGxhIGNhZGVuYSBkYXRvIOKGkiBpbnRlcnByZXRhY2nDs24g4oaSIGNhdXNhbGlkYWQg4oaSIGdlbmVyYWxpemFjacOzbiDihpIgcHJvcHVlc3RhLgoKRWwgbW90b3IgZGV0ZXJtaW5pc3RhIHB1ZWRlIGVxdWl2b2NhcnNlLCBzb2JyZSB0b2RvIHBvcnF1ZSB0cmFiYWphIGNvbiBtYXJjYWRvcmVzIHkgbm8gY29uIGVsIHNlbnRpZG8gY29tcGxldG8gZGVsIHRleHRvLgoKVW4gw6F0b21vIGNvZ25pdGl2byBwdWVkZSBhY3RpdmFyc2UgZnJlbnRlIGEgdW4gZnJhZ21lbnRvIHF1ZSwgb2JzZXJ2YWRvIGVuIHN1IGNvbnRleHRvIGNvbXBsZXRvLCBubyBjb25zdGl0dXlhIHJlYWxtZW50ZSB1biBwcm9ibGVtYS4KCkVzdG8gbm8gc2lnbmlmaWNhIHF1ZSBlbCBoYWxsYXpnbyBkZWJhIGRlc2FwYXJlY2VyLgoKRWwgaGFsbGF6Z28gY29uc3RpdHV5ZSBwYXJ0ZSBkZSBsYSB0cmF6YSBkZWwgYW7DoWxpc2lzIHkgcGVybWl0ZSBzYWJlciBxdcOpIHJlZ2xhIHNlIGFjdGl2w7MsIGTDs25kZSBzZSBhY3RpdsOzIHkgcXXDqSBmcmFnbWVudG8gcHJvZHVqbyBsYSBzZcOxYWwuCgpMYSAqKnRyYXphYmlsaWRhZCoqIGVzIHVuYSBwcm9waWVkYWQgZnVuZGFtZW50YWwgZGUgU09QSElBLgoKLS0tCgojIyAxMy4gTGEgcmV2aXNpw7NuIHBvc3RlcmlvciBtZWRpYW50ZSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbAoKRGVzcHXDqXMgZGVsIGFuw6FsaXNpcyBlc3RydWN0dXJhbCwgdW5hIHNlZ3VuZGEgY2FwYSBkZSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCwgbGEgKipyZXZpc2nDs24gc2Vtw6FudGljYSoqLCBsZWUgZWwgY29udGV4dG8gY29tcGxldG8gZGVsIGRvY3VtZW50byB5IHJldmlzYSBjYWRhIGhhbGxhemdvIGRlbCBtb3Rvci4gUGFyYSBjYWRhIHVubyBkZWNpZGUgYSBjdcOhbCBkZSBlc3RhcyBjYXRlZ29yw61hcyBjb3JyZXNwb25kZToKCi0gKippbmZyYWNjacOzbiBjb25maXJtYWRhOioqIGVsIGF1dG9yIGluY3VycmUgZWZlY3RpdmFtZW50ZSBlbiBsbyBkZXRlY3RhZG87Ci0gKip1c28gbGVnw610aW1vOioqIGVsIGNvbmNlcHRvIHNlIHVzYSBkZSBtYW5lcmEgZnVuZGFtZW50YWRhOwotICoqdXNvIG1ldGFkaXNjdXJzaXZvOioqIGVsIGF1dG9yIGhhYmxhIHNvYnJlIGVsIGNvbmNlcHRvIHNpbiBhcGxpY2FybG8gbWFsOwotICoqdXNvIGNyw610aWNvOioqIGVsIGF1dG9yIGRlbnVuY2lhIGVsIG1hbCB1c28gcG9yIHBhcnRlIGRlIHRlcmNlcm9zOwotICoqdXNvIGlyw7NuaWNvOioqIGhheSBzYXJjYXNtbyBvIGlyb27DrWE7Ci0gKip1c28gaGlwb3TDqXRpY286KiogcGxhbnRlYSB1biBlc2NlbmFyaW8gc3VwdWVzdG8sIG5vIHVuIGhlY2hvIGFmaXJtYWRvOwotICoqY2l0YToqKiBwYXJhZnJhc2VhIGxhIHBvc3R1cmEgZGUgb3RyYSBwZXJzb25hOwotICoqYW1iaWd1bzoqKiBubyBzZSBwdWVkZSBkZXRlcm1pbmFyIGxhIGludGVuY2nDs24gZGVsIGF1dG9yLgoKTGFzIGNhdGVnb3LDrWFzIGRlIHVzbyBsZWfDrXRpbW8sIG1ldGFkaXNjdXJzaXZvLCBjcsOtdGljbywgaXLDs25pY28sIGhpcG90w6l0aWNvIHkgY2l0YSBzZSBjb25zaWRlcmFuIGZhbHNvcyBwb3NpdGl2b3MgZGVsIG1vdG9yLiBMYSBpbmZyYWNjacOzbiBjb25maXJtYWRhIHkgbGEgYW1iaWfDvGVkYWQgbm86IGFudGUgbGEgZHVkYSwgbGEgYW1iaWfDvGVkYWQgbm8gYW51bGEgZWwgaGFsbGF6Z28uIEN1YW5kbyBsYSBjb25maWFuemEgZGUgZXN0YSByZXZpc2nDs24gZXMgYmFqYSAobWVub3MgZGUgNjUgJSksIGVsIGhhbGxhemdvIHF1ZWRhIG1hcmNhZG8gcGFyYSByZXZpc2nDs24gaHVtYW5hLgoKRXN0YSBzZWd1bmRhIGNhcGEgYXBvcnRhIGNvbnRleHRvLCBwZXJvIG5vIGRlYmUgY29uZnVuZGlyc2UgY29uIGVsIG1vdG9yIGRldGVybWluaXN0YSBuaSBsbyBtb2RpZmljYS4KCkVsIG1vdG9yIG11ZXN0cmEgcXXDqSBvY3VycmnDsyBzZWfDum4gbGFzIHJlZ2xhcyBkZWwgaW5zdHJ1bWVudG8uCgpMYSByZXZpc2nDs24gcG9zdGVyaW9yIGF5dWRhIGEgY29tcHJlbmRlciBxdcOpIHNpZ25pZmljYSBlc2UgaGFsbGF6Z28gZGVudHJvIGRlbCBkb2N1bWVudG8uCgpNYW50ZW5lciBlc3RhIHNlcGFyYWNpw7NuIHBlcm1pdGUgcHJlc2VydmFyIGxhIHRyYXphYmlsaWRhZCBkZWwgcHJvY2Vzby4KCi0tLQoKIyMgMTQuIFVuIGVycm9yIHRhbWJpw6luIHB1ZWRlIHNlciBpbmZvcm1hY2nDs24KClNPUEhJQSBubyBuZWNlc2l0YSBzZXIgaW5mYWxpYmxlIHBhcmEgc2VyIMO6dGlsLgoKU3Vwb25nYW1vcyBxdWUgZWwgbW90b3IgaWRlbnRpZmljYToKCj4gQVRPTU9fQ0FVU0FMSURBRAoKZW4gdW5hIGRldGVybWluYWRhIGZyYXNlLgoKUG9zdGVyaW9ybWVudGUsIGxhIHJldmlzacOzbiBjb250ZXh0dWFsIHB1ZWRlIGNvbmNsdWlyIHF1ZSBsYSBmcmFzZSBlc3RhYmEgZm9ybXVsYWRhIGNvbW8gdW5hIGhpcMOzdGVzaXMgKHVzbyBoaXBvdMOpdGljbykgeSBxdWUgbm8gZXhpc3TDrWEgdW5hIGFmaXJtYWNpw7NuIGNhdXNhbCBkZWZpbml0aXZhLgoKRWwgaGFsbGF6Z28gaW5pY2lhbCBzaWd1ZSBzaWVuZG8gaW5mb3JtYWNpw7NuLgoKUGVybWl0ZSBkaXN0aW5ndWlyIGVudHJlOgoKLSBsbyBxdWUgY29udGllbmUgZWwgdGV4dG87Ci0gbG8gcXVlIGRldGVjdMOzIGVsIG1vdG9yOwotIHkgbGEgaW50ZXJwcmV0YWNpw7NuIGNvbnRleHR1YWwgcG9zdGVyaW9yLgoKRXN0YSBzZXBhcmFjacOzbiBwZXJtaXRlIHRhbWJpw6luIGV2YWx1YXIgeSBtZWpvcmFyIGVsIHByb3BpbyBpbnN0cnVtZW50by4KClNPUEhJQSBwdWVkZSwgcG9yIHRhbnRvLCBjb252ZXJ0aXJzZSBlbiB1biBzaXN0ZW1hIHF1ZSBubyBzb2xhbWVudGUgYW5hbGl6YSBjb250ZW5pZG9zLCBzaW5vIHF1ZSBwZXJtaXRlIGVzdHVkaWFyIHN1IHByb3BpbyBjb21wb3J0YW1pZW50by4KCi0tLQoKIyMgMTUuIFNPUEhJQSBjb21vIGhlcnJhbWllbnRhIGRlIHBlbnNhbWllbnRvIGNyw610aWNvCgpFbCBvYmpldGl2byBmaW5hbCBkZSBTT1BISUEgbm8gZXMgcXVlIGVsIHVzdWFyaW8gYXByZW5kYSBhIGNvbmZpYXIgZW4gdW5hIHB1bnR1YWNpw7NuLgoKRXMgZXhhY3RhbWVudGUgbG8gY29udHJhcmlvLgoKU09QSElBIGJ1c2NhIHF1ZSBlbCB1c3VhcmlvIGNvbWllbmNlIGEgZGVzYXJyb2xsYXIgcHJlZ3VudGFzIHF1ZSBwb3N0ZXJpb3JtZW50ZSBwdWVkYSBmb3JtdWxhciBwb3Igc8OtIG1pc21vLgoKUG9yIGVqZW1wbG86CgotIMK/Q3XDoWwgZXMgZXhhY3RhbWVudGUgbGEgYWZpcm1hY2nDs24/Ci0gwr9RdcOpIGV2aWRlbmNpYSBsYSBzb3N0aWVuZT8KLSDCv1F1w6kgcGFydGUgZXMgdW4gZGF0byB5IHF1w6kgcGFydGUgZXMgdW5hIGludGVycHJldGFjacOzbj8KLSDCv1F1w6kgaW5mZXJlbmNpYSBzZSBlc3TDoSByZWFsaXphbmRvPwotIMK/RXhpc3RlIHVuIHNhbHRvIGVudHJlIGxhIHByZW1pc2EgeSBsYSBjb25jbHVzacOzbj8KLSDCv0xhIGNvbmNsdXNpw7NuIGVzIG3DoXMgYW1wbGlhIHF1ZSBsYSBldmlkZW5jaWE/Ci0gwr9TZSBlc3TDoSB1dGlsaXphbmRvIHVuYSBoaXDDs3Rlc2lzIGNvbW8gc2kgZnVlcmEgdW4gaGVjaG8/Ci0gwr9RdcOpIHN1cHVlc3RvcyBlc3TDoW4gcHJlc2VudGVzPwotIMK/UXXDqSBpbmZvcm1hY2nDs24gZmFsdGE/Ci0gwr9FbCBsZW5ndWFqZSB1dGlsaXphZG8gaW5mbHV5ZSBlbiBsYSBpbnRlcnByZXRhY2nDs24/CgpEZSBlc3RhIG1hbmVyYSwgU09QSElBIGZ1bmNpb25hIHRhbWJpw6luIGNvbW8gdW5hIGhlcnJhbWllbnRhIGRlICoqYWxmYWJldGl6YWNpw7NuIGVwaXN0ZW1vbMOzZ2ljYSB5IHBlbnNhbWllbnRvIGNyw610aWNvKiouCgotLS0KCiMjIDE2LiBTT1BISUEgbm8gcmVlbXBsYXphIGFsIGxlY3RvcgoKRWwgcmVzdWx0YWRvIGRlIFNPUEhJQSBkZWJlIGVudGVuZGVyc2UgY29tbyB1biAqKm1hcGEgZGUgYXRlbmNpw7NuKiouCgpFbCBpbnN0cnVtZW50byBwdWVkZSBkZWNpcjoKCj4gIlZhbGUgbGEgcGVuYSBleGFtaW5hciBlc3RhIHBhcnRlLiIKClBlcm8gY29ycmVzcG9uZGUgYWwgbGVjdG9yIGRlY2lkaXI6Cgo+ICLCv1F1w6kgcGllbnNvIGRlc3B1w6lzIGRlIGV4YW1pbmFybGE/IgoKRXN0YSBkaWZlcmVuY2lhIGVzIGVzZW5jaWFsLgoKU09QSElBIG5vIHByZXRlbmRlIHByb2R1Y2lyIGRlcGVuZGVuY2lhIGludGVsZWN0dWFsIHJlc3BlY3RvIGRlIGxhIGludGVsaWdlbmNpYSBhcnRpZmljaWFsLgoKUHJldGVuZGUgZGVzYXJyb2xsYXIgKiphdXRvbm9tw61hKiouCgpVbiBjaXVkYWRhbm8gcXVlIHV0aWxpemEgU09QSElBIGRlYmVyw61hIHByb2dyZXNpdmFtZW50ZSBuZWNlc2l0YXIgbWVub3MgZGUgZWxsYSBwYXJhIHJlY29ub2NlcjoKCi0gdW5hIHByZW1pc2EgZMOpYmlsOwotIHVuIHNhbHRvIGzDs2dpY287Ci0gdW5hIGdlbmVyYWxpemFjacOzbiBleGNlc2l2YTsKLSB1bmEgYWZpcm1hY2nDs24gbWFsIGNhbGlicmFkYTsKLSB1bmEgZnVlbnRlIGluc3VmaWNpZW50ZTsKLSB1bmEgYW1iaWfDvGVkYWQ7Ci0gbyB1bmEgY29uY2x1c2nDs24gcXVlIHZhIG3DoXMgYWxsw6EgZGUgbGEgZXZpZGVuY2lhLgoKLS0tCgojIyAxNy4gU09QSElBIHkgbGEgdmVyZGFkCgpVbmEgYWZpcm1hY2nDs24gcHVlZGUgc2VyIHZlcmRhZGVyYSB5IGVzdGFyIG1hbCBhcmd1bWVudGFkYS4KClRhbWJpw6luIHB1ZWRlIHNlciBmYWxzYSB5IGhhYmVyIHNpZG8gcHJlc2VudGFkYSBtZWRpYW50ZSB1biByYXpvbmFtaWVudG8gZm9ybWFsbWVudGUgY29oZXJlbnRlLgoKUG9yIGVzbywgU09QSElBIG5vIGRlYmUgcmVkdWNpcnNlIGEgdW5hIG3DoXF1aW5hIGRlIHZlcmlmaWNhY2nDs24gZGUgaGVjaG9zLiBTdSBmdW5jacOzbiBwcmluY2lwYWwgZXMgb2JzZXJ2YXIgY8OzbW8gc2UgY29uc3RydXllIGVsIHJhem9uYW1pZW50by4KCkF1biBhc8OtLCBTT1BISUEgaW5jbHV5ZSB1bmEgY2FwYSBpbmRlcGVuZGllbnRlIGRlICoqdmVyaWZpY2FjacOzbiBmYWN0dWFsKiouIFNlcGFyYSBsYXMgYWZpcm1hY2lvbmVzIHF1ZSBzZSBwdWVkZW4gY29tcHJvYmFyIGRlIGxhcyBxdWUgbm8gKGNvbW8gb3BpbmlvbmVzIG8gdmFsb3JhY2lvbmVzKSB5IGNvbnRyYXN0YSBsYXMgcHJpbWVyYXMgY29uIHVuYSBiw7pzcXVlZGEgcmVhbCBlbiBpbnRlcm5ldC4gQ2FkYSBhZmlybWFjacOzbiBxdWVkYSBlbiB1bm8gZGUgY3VhdHJvIGVzdGFkb3M6CgotICoqdmVyaWZpY2FkYToqKiBzZSBlbmNvbnRyYXJvbiBmdWVudGVzIGNvbmNyZXRhcyBxdWUgbGEgcmVzcGFsZGFuOwotICoqcmVmdXRhZGE6Kiogc2UgZW5jb250cmFyb24gZnVlbnRlcyBjb25jcmV0YXMgcXVlIGxhIGNvbnRyYWRpY2VuOwotICoqY29uIGV2aWRlbmNpYSBlbiBjb25mbGljdG86KiogbGFzIGZ1ZW50ZXMgc2UgY29udHJhZGljZW4gZW50cmUgc8OtOwotICoqY29uIGV2aWRlbmNpYSBpbnN1ZmljaWVudGU6KiogbGEgYsO6c3F1ZWRhIG5vIGZ1ZSBjb25jbHV5ZW50ZS4KCkxhIHJlZ2xhIGVzIGVzdHJpY3RhOiBzaW4gZnVlbnRlcyBjb25jcmV0YXMsIGVsIGVzdGFkbyBlcyDCq2V2aWRlbmNpYSBpbnN1ZmljaWVudGXCuywgbnVuY2EgdW5hIGNvbmpldHVyYS4gTGFzIGZ1ZW50ZXMgZW5jb250cmFkYXMgc2UgbXVlc3RyYW4uIFNpIGxhIHZlcmlmaWNhY2nDs24gbm8gZXN0w6EgZGlzcG9uaWJsZSBlbiBlc2UgbW9tZW50bywgU09QSElBIGxvIGluZGljYS4KCkVzdGEgY2FwYSBhcG9ydGEgY29udGV4dG8gYWRpY2lvbmFsLCBwZXJvIG5vIGNhbWJpYSBsb3MgcHVudG9zIGRlIGF0ZW5jacOzbiBkZWwgcmF6b25hbWllbnRvIG5pIGNvbnZpZXJ0ZSBhIFNPUEhJQSBlbiB1bmEgYXV0b3JpZGFkIGFic29sdXRhIHNvYnJlIGxhIHZlcmRhZC4KCi0tLQoKIyMgMTguIExhcyBjdWF0cm8gY2FwYXMgZGUgU09QSElBIHkgc3UgbHVnYXIgZW4gbGEgQWNhZGVtaWEKClNPUEhJQSB0cmFiYWphIGVuIGN1YXRybyBjYXBhcy4gQ2FkYSB1bmEgY29uc2VydmEgc3UgcHJvcGlvIHJlc3VsdGFkbyB5IG5pbmd1bmEgcHVlZGUgbW9kaWZpY2FyIGVsIGRlIG90cmE6CgoxLiAqKk1vdG9yIGRldGVybWluaXN0YToqKiBhcGxpY2EgbGFzIHJlZ2xhcyB5IHByb2R1Y2UgbG9zIHB1bnRvcyBkZSBhdGVuY2nDs24sIGVsIFZQQSB5IGVsIHJpZXNnby4KMi4gKipSZXZpc2nDs24gc2Vtw6FudGljYToqKiB1bmEgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwgcmV2aXNhIGNhZGEgaGFsbGF6Z28gZW4gc3UgY29udGV4dG8uCjMuICoqVmVyaWZpY2FjacOzbiBmYWN0dWFsOioqIHVuYSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCBjb24gYsO6c3F1ZWRhIHJlYWwgY29udHJhc3RhIGxhcyBhZmlybWFjaW9uZXMgdmVyaWZpY2FibGVzLgo0LiAqKlJldmlzacOzbiBnbG9iYWw6KiogdW5hIGludGVsaWdlbmNpYSBhcnRpZmljaWFsIGludGVycHJldGEgZWwgZG9jdW1lbnRvIGNvbXBsZXRvIGEgcGFydGlyIGRlIGxvIGFudGVyaW9yLCBzaW4gYWx0ZXJhciBlbCBjw6FsY3VsbyBkZWwgbW90b3IuCgpMYXMgY2FwYXMgMiB5IDMgc2UgZWplY3V0YW4gZW4gcGFyYWxlbG8uIEVsIGZsdWpvIHB1ZWRlIHJlcHJlc2VudGFyc2UgYXPDrToKCmBgYHRleHQKICAgICAgICBET0NVTUVOVE8KICAgICAgICAgICAg4pSCCiAgICAgICAgICAgIOKWvAogIDEuIE1PVE9SIERFVEVSTUlOSVNUQQogIChwdW50b3MgZGUgYXRlbmNpw7NuIMK3IFZQQSDCtyByaWVzZ28pCiAgICAgICAgICAgIOKUggogICAgIOKUjOKUgOKUgOKUgOKUgOKUgOKUgOKUtOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUkAogICAgIOKWvCAgICAgICAgICAgICAg4pa8CjIuIFJFVklTScOTTiAgICAgMy4gVkVSSUZJQ0FDScOTTgogU0VNw4FOVElDQSAgICAgICAgIEZBQ1RVQUwKICAgICDilJTilIDilIDilIDilIDilIDilIDilKzilIDilIDilIDilIDilIDilIDilIDilJgKICAgICAgICAgICAg4pa8CiAgIDQuIFJFVklTScOTTiBHTE9CQUwKICAgICAgICAgICAg4pSCCiAgICAgICAgICAgIOKWvAogTEVDVFVSQSBDUsONVElDQSBERUwgVVNVQVJJTwpgYGAKCkVsIG9iamV0aXZvIGZpbmFsIGRlbCBwcm9jZXNvIG5vIGVzIHByb2R1Y2lyIHVuYSBub3RhLgoKRXMgb3JpZW50YXIgbGEgYXRlbmNpw7NuLgoKRWwgcmVzdWx0YWRvIHBlcm1pdGUgY29ub2NlcjoKCi0gZMOzbmRlIGVzdMOhIGVsIHB1bnRvIGRlIGF0ZW5jacOzbjsKLSBxdcOpIGRpbWVuc2nDs24gZXN0w6EgaW52b2x1Y3JhZGE7Ci0gcXXDqSDDoXRvbW8gY29nbml0aXZvIHNlIGFjdGl2w7M7Ci0gcXXDqSBmcmFnbWVudG8gZGVsIHRleHRvIHByb2R1am8gbGEgc2XDsWFsOwotIHkgcXXDqSBwcmVndW50YXMgcHVlZGVuIGF5dWRhciBhIGV4YW1pbmFybG8uCgpMYSBBY2FkZW1pYSB1dGlsaXphIFNPUEhJQSBjb21vIHVuYSBoZXJyYW1pZW50YSB0cmFuc3ZlcnNhbCBwYXJhIGFjb21wYcOxYXIgbGEgbGVjdHVyYS4gTG9zIGRvY3VtZW50b3MgZGUgbGEgQWNhZGVtaWEgc2UgYW5hbGl6YW4gZGUgYW50ZW1hbm8geSBlbCByZXN1bHRhZG8gc2UgZ3VhcmRhOiBhbCBsZWVybG9zIHNlIG11ZXN0cmEgZXNlIGFuw6FsaXNpcywgc2luIHZvbHZlciBhIGVqZWN1dGFybG8uCgotLS0KCiMjIDE5LiBTT1BISUEgeSBlbCBSZXkgRmlsw7Nzb2ZvCgpTT1BISUEgeSBlbCBSZXkgRmlsw7Nzb2ZvIGN1bXBsZW4gZnVuY2lvbmVzIGRpZmVyZW50ZXMgeSBjb21wbGVtZW50YXJpYXMuCgoqKlNPUEhJQSoqIGFuYWxpemEgZWwgY29udGVuaWRvIHkgc2XDsWFsYSBwdW50b3MgZGUgYXRlbmNpw7NuLgoKKipSZXkgRmlsw7Nzb2ZvKiogYWNvbXBhw7FhIGFsIHVzdWFyaW8gZW4gZWwgcHJvY2VzbyBkZSBjb21wcmVuc2nDs24geSBhcHJlbmRpemFqZS4KClNPUEhJQSBwdWVkZSBwcmVndW50YXI6Cgo+ICLCv1F1w6kgb2N1cnJlIGVuIGVzdGUgcmF6b25hbWllbnRvPyIKCkVsIFJleSBGaWzDs3NvZm8gcHVlZGUgcHJlZ3VudGFyOgoKPiAiwr9RdcOpIGVzdMOhIGNvbXByZW5kaWVuZG8gZXN0YSBwZXJzb25hIHkgcXXDqSBuZWNlc2l0YSBwYXJhIGF2YW56YXI/IgoKVW5hIGhlcnJhbWllbnRhIG9ic2VydmEgcHJpbmNpcGFsbWVudGUgZWwgb2JqZXRvLgoKTGEgb3RyYSBhY29tcGHDsWEgYWwgc3VqZXRvLgoKRXN0YSBzZXBhcmFjacOzbiBwZXJtaXRlIGNvbWJpbmFyOgoKPiBhbsOhbGlzaXMgKyBhcHJlbmRpemFqZSArIGF1dG9ub23DrWEuCgotLS0KCiMjIDIwLiBTT1BISUEgeSBsYSBkZW1vY3JhY2lhIGF1bWVudGFkYQoKVW5hIGRlbW9jcmFjaWEgYXVtZW50YWRhIG5vIGRlYmVyw61hIHV0aWxpemFyIGxhIGludGVsaWdlbmNpYSBhcnRpZmljaWFsIHBhcmEgZGVjaWRpciBxdcOpIGRlYmVuIHBlbnNhciBsb3MgY2l1ZGFkYW5vcy4KCkRlYmUgdXRpbGl6YXJsYSBwYXJhIGF1bWVudGFyIGRldGVybWluYWRhcyBjYXBhY2lkYWRlcyBodW1hbmFzLgoKRW4gZXN0ZSBjb250ZXh0bywgU09QSElBIHB1ZWRlIGNvbnRyaWJ1aXIgYSBhdW1lbnRhcjoKCi0gbGEgY2FwYWNpZGFkIGRlIGV4YW1pbmFyIGFyZ3VtZW50b3M7Ci0gbGEgY2FwYWNpZGFkIGRlIHJlY29ub2NlciBpbmNlcnRpZHVtYnJlOwotIGxhIGNhcGFjaWRhZCBkZSBpZGVudGlmaWNhciBzdXB1ZXN0b3M7Ci0gbGEgY2FwYWNpZGFkIGRlIGRpc3Rpbmd1aXIgZXZpZGVuY2lhIGRlIGludGVycHJldGFjacOzbjsKLSBsYSBjYXBhY2lkYWQgZGUgcmVjb25vY2VyIHNhbHRvcyBpbmZlcmVuY2lhbGVzOwotIGxhIGNhcGFjaWRhZCBkZSByZXZpc2FyIGxhcyBwcm9waWFzIGlkZWFzLgoKTGEgZGVjaXNpw7NuIGZpbmFsIHBlcm1hbmVjZSBlbiBsYXMgcGVyc29uYXMuCgpMYSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCBwdWVkZSBheXVkYXIgYSBtZWpvcmFyIGVsIHByb2Nlc28gbWVkaWFudGUgZWwgY3VhbCBlc2FzIHBlcnNvbmFzIGZvcm1hbiBzdXMgY3JpdGVyaW9zLgoKLS0tCgojIyAyMS4gRWwgcHJpbmNpcGlvIGZ1bmRhbWVudGFsCgpMYSBmdW5jacOzbiBkZSBTT1BISUEgcHVlZGUgcmVzdW1pcnNlIGVuIHVuYSBmcmFzZToKCj4gIlNPUEhJQSBubyB0ZSBkaWNlIHF1w6kgcGVuc2FyLiBUZSBtdWVzdHJhIHF1w6kgdmFsZSBsYSBwZW5hIGV4YW1pbmFyLiIKClN1IG9iamV0aXZvIG5vIGVzIGNvbnZlcnRpciBhIGxhIGludGVsaWdlbmNpYSBhcnRpZmljaWFsIGVuIHVuYSBhdXRvcmlkYWQgaW50ZWxlY3R1YWwuCgpTdSBvYmpldGl2byBlcyBoYWNlciB2aXNpYmxlIGFxdWVsbG8gcXVlIG5vcm1hbG1lbnRlIHBlcm1hbmVjZSBvY3VsdG8gZGVudHJvIGRlIG51ZXN0cm9zIHJhem9uYW1pZW50b3MuCgpDdWFuZG8gdW4gdXN1YXJpbyBlbmN1ZW50cmEgdW4gcHVudG8gZGUgYXRlbmNpw7NuLCBTT1BISUEgbm8gbGUgZXN0w6EgZGljaWVuZG86Cgo+ICJFc3TDoXMgZXF1aXZvY2Fkby4iCgpMZSBlc3TDoSBkaWNpZW5kbzoKCj4gIk1pcmEgYXF1w60uIEhheSBhbGdvIHF1ZSB2YWxlIGxhIHBlbmEgcGVuc2FyIGNvbiBtYXlvciBjdWlkYWRvLiIKCkVzZSBjYW1iaW8gZXMgZnVuZGFtZW50YWwuCgpQb3JxdWUgZWwgcHJvcMOzc2l0byBkZSBTT1BISUEgbm8gZXMgdGVybWluYXIgZWwgcGVuc2FtaWVudG8uCgpFcyAqKnByb3ZvY2FybG8qKi4KCi0tLQoKIyMgMjIuIEVzdGFkbyBhY3R1YWwgeSBsw61taXRlcwoKU09QSElBIGZ1bmNpb25hIGhveSBjb24gZWwgcHJvdG9jb2xvIDQuMCB5IHN1cyAyMCDDoXRvbW9zLiBQdWVkZSBhbmFsaXphciB1biB0ZXh0byBxdWUgZXNjcmliYXMsIGRlIGhhc3RhIDUuMDAwIGNhcmFjdGVyZXMsIG8gbW9zdHJhciBlbCBhbsOhbGlzaXMgZ3VhcmRhZG8gZGUgbG9zIGRvY3VtZW50b3MgZGUgbGEgQWNhZGVtaWEuCgpDb252aWVuZSBjb25vY2VyIHN1cyBsw61taXRlczoKCi0gKipFbCBtb3RvciBsZWUgbWFyY2Fkb3JlcyBkZWwgbGVuZ3VhamUsIGVzY3JpdG9zIHBhcmEgZWwgZXNwYcOxb2wuKiogUHVlZGUgYWN0aXZhcnNlIGRvbmRlIG5vIGhheSB1biBwcm9ibGVtYSByZWFsIHkgcHVlZGUgcGFzYXIgcG9yIGFsdG8gdW5vIHJlZGFjdGFkbyBkZSBvdHJhIG1hbmVyYS4gUGFyYSBlc28gZXhpc3RlIGxhIHJldmlzacOzbiBzZW3DoW50aWNhLCBxdWUgYSBzdSB2ZXogcHVlZGUgZXF1aXZvY2Fyc2UuCi0gKipMYSBjbGFzaWZpY2FjacOzbiBkZWwgdGlwbyBkZSBkb2N1bWVudG8gZXMgdW5hIGFwcm94aW1hY2nDs24uKiogQSB2ZWNlcyBsYSBwYW50YWxsYSBtb3N0cmFyw6EgdW5hIGNvbmZpYW56YSBiYWphLgotICoqVHJlcyBkZSBsYXMgY3VhdHJvIGNhcGFzIHVzYW4gaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwqKiB5IHB1ZWRlbiBjb21ldGVyIGVycm9yZXMuIExhIHZlcmlmaWNhY2nDs24gZmFjdHVhbCBkZXBlbmRlIGRlIGxvIHF1ZSBzZSBlbmN1ZW50cmUgZW4gaW50ZXJuZXQ6IG11Y2hhcyBhZmlybWFjaW9uZXMgcXVlZGFyw6FuIGNvbW8gwqtldmlkZW5jaWEgaW5zdWZpY2llbnRlwrssIHkgZXNvIGVzIGxvIGVzcGVyYWRvLgotICoqTG9zIHRleHRvcyBzZSBwcm9jZXNhbiBjb24gc2VydmljaW9zIGV4dGVybm9zIGRlIGludGVsaWdlbmNpYSBhcnRpZmljaWFsLioqIENvbnZpZW5lIG5vIGluY2x1aXIgZGF0b3MgcGVyc29uYWxlcyBuaSBpbmZvcm1hY2nDs24gY29uZmlkZW5jaWFsLgotICoqTm8gZXZhbMO6YSBhIGxhcyBwZXJzb25hcyBuaSBkZWNpZGUgcXXDqSBlcyB2ZXJkYWRlcm8uKiogU2XDsWFsYSBkw7NuZGUgbWlyYXIuCgotLS0KCiMjIDIzLiBDb25jbHVzacOzbgoKKipTT1BISUEqKiBlcyBlbCBpbnN0cnVtZW50byBkZSBhbsOhbGlzaXMgY29nbml0aXZvIGRlIExvZ29EZW1vY3JhY3kuCgpFeGFtaW5hIGxhIGVzdHJ1Y3R1cmEgbMOzZ2ljYSwgbGFzIGluZmVyZW5jaWFzLCBsYSBjYWxpYnJhY2nDs24gZXBpc3TDqW1pY2EsIGxhIHRyYW5zcGFyZW5jaWEgcmV0w7NyaWNhIHkgbGEgcGVydGluZW5jaWEgZGVsaWJlcmF0aXZhIGRlIHVuIGNvbnRlbmlkby4KClN1IHJlc3VsdGFkbyBwcmluY2lwYWwgbm8gZXMgdW5hIGNhbGlmaWNhY2nDs24gZGUgbGEgcGVyc29uYSBuaSB1bmEgc2VudGVuY2lhIHNvYnJlIGxhIHZlcmRhZC4KCkVzIHVuIGNvbmp1bnRvIGRlIHB1bnRvcyBkZSBhdGVuY2nDs24gZXhwcmVzYWRvcyBtZWRpYW50ZSAqKlZQQSoqOgoKPiBWYWxlIGxhIFBlbmEgUHJlc3RhciBBdGVuY2nDs24uCgpFbCBtb3RvciBkZXRlcm1pbmlzdGEgcHJvcG9yY2lvbmEgdW5hIGJhc2UgdHJhemFibGUgeSByZXByb2R1Y2libGUgcGFyYSBpZGVudGlmaWNhciBzZcOxYWxlcy4KCkxhIGludGVsaWdlbmNpYSBhcnRpZmljaWFsIHB1ZWRlIGFwb3J0YXIgcG9zdGVyaW9ybWVudGUgdW5hIGludGVycHJldGFjacOzbiBjb250ZXh0dWFsIGRlIGVzYXMgc2XDsWFsZXMuCgpFbCB1c3VhcmlvLCBmaW5hbG1lbnRlLCBjb25zZXJ2YSBsYSByZXNwb25zYWJpbGlkYWQgZGUgZXhhbWluYXIsIGN1ZXN0aW9uYXIgeSBmb3JtYXIgc3UgcHJvcGlvIGp1aWNpby4KCkRlIGVzdGEgbWFuZXJhLCBTT1BISUEgbm8gcHJldGVuZGUgcGVuc2FyIHBvciBlbCBjaXVkYWRhbm8uCgpQcmV0ZW5kZSBheXVkYXJsbyBhIHBlbnNhciBtZWpvci4KCj4gIlNPUEhJQSBzZcOxYWxhLgo+IEVsIGNpdWRhZGFubyBleGFtaW5hLgo+IEVsIHBlbnNhbWllbnRvIGNvbnRpbsO6YS4iCgotLS0KCiMjIENvbmV4aW9uZXMKCi0gKirCv1F1w6kgZXMgTE9HT1MgeSBjdcOhbCBlcyBzdSBmdW5jacOzbj86KiogZWwgaW5zdHJ1bWVudG8gcXVlIGV4YW1pbmEgcXXDqSBvY3VycmUgY3VhbmRvIGRvcyByYXpvbmFtaWVudG9zIHNlIGVuY3VlbnRyYW47IGNvbXBsZW1lbnRhIGEgU09QSElBLgotICoqUmV5IEZpbMOzc29mbzogdHV0b3IgY29nbml0aXZvIHBhcmEgZWwgZGVzYXJyb2xsbyBkZWwgcGVuc2FtaWVudG8gY3LDrXRpY286KiogZWwgYWNvbXBhw7FhbWllbnRvIHBhcmEgYXByZW5kZXIgY29uIGxvcyBwdW50b3MgZGUgYXRlbmNpw7NuIHF1ZSBTT1BISUEgc2XDsWFsYS4KLSAqKkVsIG1hcGEgbm8gZXMgZWwgdGVycml0b3JpbzoqKiBsYSBkaXN0aW5jacOzbiBlbnRyZSBsbyBxdWUgc2UgYWZpcm1hIHkgbG8gcXVlIHJlYWxtZW50ZSBzZSBzYWJlLCBiYXNlIGRlIGxhIGNhbGlicmFjacOzbiBlcGlzdMOpbWljYS4KLSAqKk3DoXMgYWxsw6EgZGUgdW5hIHBlcnNvbmEsIHVuIHZvdG86KiogZWwgZGlzZcOxbyBkZSBwYXJ0aWNpcGFjacOzbiBlbiBlbCBxdWUgdW4gaW5zdHJ1bWVudG8gY29tbyBTT1BISUEgY29icmEgc2VudGlkby4K"

# ======================= PROGRAMA =======================
import shutil, sys, base64
BACKUP = ".backup_sophia"
DOC_FILE = 'que-es-sophia.md'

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
    if not os.path.exists('app.js'): return False, 'no encuentro app.js'
    s = open('app.js', encoding='utf-8').read()
    if 'sophiaEvaluationPipeline' not in s: return False, 'app.js no usa sophiaEvaluationPipeline'
    for f in ('assets/js/sophiaEngineV4.js', 'public/assets/js/sophiaEngineV4.js'):
        if os.path.exists(f):
            if "var VERSION = '4.0'" not in open(f, encoding='utf-8').read(): return False, 'el motor ya no es la v4.0: el texto (20 atomos, protocolo 4.0) podria estar desactualizado'
            return True, 'app.js usa sophiaEvaluationPipeline y el motor es SophiaEngineV4 (protocolo 4.0)'
    return False, 'no encuentro sophiaEngineV4.js'

def cmd_plan(roots):
    ok, msg = engine_ok(); print(('Motor: ' if ok else 'AVISO: ') + msg + '\n')
    for r in roots:
        p = build(r); print('Plan para %s' % r)
        for n in p['notes']: print('  ' + n)
        print('  Archivos nuevos: %d. Archivos que se escriben en total: %d. Arbol: %d entradas.\n' % (len(p['new']), len(p['writes']), len(p['tree'])))
        f0 = [e for e in p['tree'] if e['folder'] == p['tree'][[x['file'] for x in p['tree']].index(p['new'][0])]['folder']]
        for e in f0: print('    %2d  %s' % (e['order'], e['title']))
        print()
    print('No se cambio nada. Para aplicar:  python3 instalar_sophia.py --aplicar')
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
    print('Listo. Copia de seguridad en %s/ (deshacer: python3 instalar_sophia.py --undo).' % BACKUP)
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

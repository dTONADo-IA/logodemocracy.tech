#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
instalar_herramientas.py - Reformatea "Herramientas de Desarrollo" (titulos, parrafos, bloques de codigo) y lo divide en partes de ~5 min.

  python3 instalar_herramientas.py --plan      muestra que haria (no cambia nada)
  python3 instalar_herramientas.py --aplicar   aplica (copia de seguridad en .backup_herramientas/)
  python3 instalar_herramientas.py --undo      deshace todo

Cierra el bloque de codigo que se tragaba el 88% del texto, restituye los titulos de seccion y reemplaza la seccion
"Conexiones" (que citaba cuatro documentos que no existen) por enlaces a documentos reales. Renumera la carpeta y
actualiza el arbol, los avisos "Viene de / Continua en" y los titulos de las partes. No cambia ningun otro texto.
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

DOC_B64 = "IyBIZXJyYW1pZW50YXMgZGUgRGVzYXJyb2xsbwoKIyMgUHJlZ3VudGEgY2VudHJhbAoKwr9RdcOpIGhlcnJhbWllbnRhcyBuZWNlc2l0YSBjb21wcmVuZGVyIHVuIGh1bWFuaXN0YSBwYXJhIHBhc2FyIGRlIHV0aWxpemFyIHRlY25vbG9nw61hIGEgY29uc3RydWlyIGNvbiBlbGxhPwoKIyMgSWRlYSBjZW50cmFsCgpEZXNhcnJvbGxhciBzb2Z0d2FyZSBubyBjb25zaXN0ZSBzb2xhbWVudGUgZW4gYXByZW5kZXIgYSBwcm9ncmFtYXIuCgpBbnRlcyBkZSBlc2NyaWJpciBjw7NkaWdvIG5lY2VzaXRhbW9zIGFwcmVuZGVyIGEgdHJhYmFqYXIgY29uIGxhcyBoZXJyYW1pZW50YXMgcXVlIHBlcm1pdGVuIGNyZWFyLCBtb2RpZmljYXIsIHByb2Jhciwgb3JnYW5pemFyIHkgcHVibGljYXIgZXNlIGPDs2RpZ28uCgotIFVuYSB0ZXJtaW5hbC4KLSBVbiBlZGl0b3IgZGUgdGV4dG8uCi0gVW4gcmVwb3NpdG9yaW8uCi0gVW4gc2lzdGVtYSBkZSBjb250cm9sIGRlIHZlcnNpb25lcy4KLSBVbiBzZXJ2aWRvci4KLSBVbmEgcGxhdGFmb3JtYSBkZSBkZXNwbGllZ3VlLgotIFVuIG5hdmVnYWRvci4KLSBVbmEgY3VlbnRhIGVuIGxhIG51YmUuCi0gVW5hIGludGVyZmF6IGRlIGzDrW5lYSBkZSBjb21hbmRvcy4KCkFsIHByaW5jaXBpbywgZXN0YXMgaGVycmFtaWVudGFzIHB1ZWRlbiBwYXJlY2VyIGRlc2NvbmVjdGFkYXMgZW50cmUgc8OtLgoKUGVybyBmb3JtYW4gdW4gc2lzdGVtYS4KCkNvbXByZW5kZXIgZXNlIHNpc3RlbWEgcGVybWl0ZSBxdWUgdW5hIHBlcnNvbmEgcXVlIG5vIHByb3ZpZW5lIGRlIGxhIGluZ2VuaWVyw61hIHB1ZWRhIGNvbWVuemFyIGEgY29uc3RydWlyIHRlY25vbG9nw61hIGRlIG1hbmVyYSBwcm9ncmVzaXZhLgoKTGEgcHJlZ3VudGEgbm8gZXM6Cgo+IMKrwr9Tw6kgcHJvZ3JhbWFyP8K7CgpMYSBwcmVndW50YSBpbmljaWFsIGVzOgoKPiDCq8K/U8OpIHRyYWJhamFyIGNvbiBsYXMgaGVycmFtaWVudGFzIHF1ZSBwZXJtaXRlbiBxdWUgdW5hIGlkZWEgc2UgY29udmllcnRhIGVuIGFsZ28gcXVlIGZ1bmNpb25hP8K7CgojIyBFbCBjb21wdXRhZG9yIGNvbW8gaGVycmFtaWVudGEgZGUgdHJhYmFqbwoKQ3VhbmRvIHV0aWxpemFtb3MgdW4gY29tcHV0YWRvciBub3JtYWxtZW50ZSBwZW5zYW1vcyBlbiBsYXMgYXBsaWNhY2lvbmVzIHF1ZSB2ZW1vcy4KCi0gVW4gbmF2ZWdhZG9yLgotIFVuIHByb2Nlc2Fkb3IgZGUgdGV4dG9zLgotIFVuYSBhcGxpY2FjacOzbiBkZSBtZW5zYWplcsOtYS4KLSBVbmEgcGxhdGFmb3JtYSBkZSB2aWRlb3MuCgpQZXJvIGRlYmFqbyBkZSBlc2FzIGludGVyZmFjZXMgZXhpc3RlIG90cmEgY2FwYS4KCi0gQXJjaGl2b3MuCi0gQ2FycGV0YXMuCi0gUHJvY2Vzb3MuCi0gUHJvZ3JhbWFzLgotIFNlcnZpZG9yZXMuCi0gUmVkZXMuCi0gU2lzdGVtYXMgb3BlcmF0aXZvcy4KLSBDb25maWd1cmFjaW9uZXMuCgpEdXJhbnRlIG11Y2hvIHRpZW1wbywgZXN0YXMgY2FwYXMgZXN0dXZpZXJvbiBvY3VsdGFzIHBhcmEgZWwgdXN1YXJpby4KCkVzbyBoaXpvIHF1ZSB1dGlsaXphciBjb21wdXRhZG9yZXMgZnVlcmEgbcOhcyBzZW5jaWxsby4KClBlcm8gdGFtYmnDqW4gcHJvZHVqbyB1bmEgY29uc2VjdWVuY2lhOgoKbXVjaGFzIHBlcnNvbmFzIGFwcmVuZGllcm9uIGEgdXNhciB0ZWNub2xvZ8OtYSBzaW4gYXByZW5kZXIgY8OzbW8gZnVuY2lvbmEgbGEgdGVjbm9sb2fDrWEgcXVlIGVzdGFiYW4gdXRpbGl6YW5kby4KCkxhIGFsZmFiZXRpemFjacOzbiBkaWdpdGFsIHBhcmEgaHVtYW5pc3RhcyBidXNjYSBhdHJhdmVzYXIgcGFyY2lhbG1lbnRlIGVzYSBjYXBhLgoKTm8gcGFyYSBjb252ZXJ0aXIgYSB0b2RhcyBsYXMgcGVyc29uYXMgZW4gaW5nZW5pZXJvcy4KClNpbm8gcGFyYSBlbnRyZWdhcmxlcyBzdWZpY2llbnRlIGNvbXByZW5zacOzbiBjb21vIHBhcmEgcG9kZXIgY29uc3RydWlyLgoKIyMgTGEgdGVybWluYWwKClVuYSBkZSBsYXMgcHJpbWVyYXMgaGVycmFtaWVudGFzIHF1ZSBwdWVkZSByZXN1bHRhciBleHRyYcOxYSBlcyBsYSB0ZXJtaW5hbC4KCkVuIGx1Z2FyIGRlIGhhY2VyIGNsaWMgc29icmUgaWNvbm9zLCBlc2NyaWJpbW9zIGluc3RydWNjaW9uZXMuCgpQb3IgZWplbXBsbzoKCmBwd2RgCgpwb2RlbW9zIHBlZGlybGUgYWwgY29tcHV0YWRvciBxdWUgbm9zIGRpZ2EgZMOzbmRlIGVzdGFtb3MuCgpDb246CgpgbHNgCgpwb2RlbW9zIG9ic2VydmFyIHF1w6kgYXJjaGl2b3MgZXhpc3RlbiBlbiBlc2UgbHVnYXIuCgpDb246CgpgY2QgcHJveWVjdG9gCgpwb2RlbW9zIGVudHJhciBlbiB1bmEgY2FycGV0YS4KCkxhIHRlcm1pbmFsIHBhcmVjZSBtZW5vcyBhbWlnYWJsZSBxdWUgdW5hIGludGVyZmF6IGdyw6FmaWNhLgoKUGVybyB0aWVuZSB1bmEgY2FyYWN0ZXLDrXN0aWNhIHBvZGVyb3NhOgoKcGVybWl0ZSBjb252ZXJzYXIgZGlyZWN0YW1lbnRlIGNvbiBlbCBzaXN0ZW1hIG1lZGlhbnRlIGluc3RydWNjaW9uZXMgcHJlY2lzYXMuCgojIyMgTGEgdGVybWluYWwgbm8gZXMgcHJvZ3JhbWFjacOzbgoKRXMgaW1wb3J0YW50ZSBkaXN0aW5ndWlyIGFtYmFzIGNvc2FzLgoKVXRpbGl6YXIgdW5hIHRlcm1pbmFsIG5vIHNpZ25pZmljYSBuZWNlc2FyaWFtZW50ZSBwcm9ncmFtYXIuCgpQb2RlbW9zIHV0aWxpemFyIGNvbWFuZG9zIHBhcmE6CgotIG1vdmVybm9zIGVudHJlIGNhcnBldGFzOwotIGNyZWFyIGFyY2hpdm9zOwotIGNvcGlhcmxvczsKLSBlbGltaW5hcmxvczsKLSBpbnN0YWxhciBoZXJyYW1pZW50YXM7Ci0gZWplY3V0YXIgcHJvZ3JhbWFzOwotIGNvbnN1bHRhciBpbmZvcm1hY2nDs247Ci0gaW5pY2lhciBzZXJ2aWRvcmVzOwotIGNvbmVjdGFybm9zIGNvbiBzZXJ2aWNpb3MgZXh0ZXJub3MuCgpMYSB0ZXJtaW5hbCBlcywgZW4gY2llcnRvIHNlbnRpZG8sIHVuYSBpbnRlcmZheiBkZSBjb250cm9sLgoKQXByZW5kZXIgYSB1dGlsaXphcmxhIHBlcm1pdGUgY29tcHJlbmRlciBxdWUgZWwgY29tcHV0YWRvciBubyBlcyBzb2xhbWVudGUgdW5hIGNvbGVjY2nDs24gZGUgdmVudGFuYXMuCgpFcyB1biBzaXN0ZW1hIHF1ZSBwdWVkZSByZWNpYmlyIGluc3RydWNjaW9uZXMuCgojIyBUZXJtdXg6IGxsZXZhciBsYSB0ZXJtaW5hbCBhbCB0ZWzDqWZvbm8KCkVuIEFuZHJvaWQgZXhpc3RlIHVuYSBoZXJyYW1pZW50YSBlc3BlY2lhbG1lbnRlIGludGVyZXNhbnRlIHBhcmEgZXN0ZSBhcHJlbmRpemFqZToKClRlcm11eC4KClRlcm11eCBwZXJtaXRlIHV0aWxpemFyIHVuIGVudG9ybm8gZGUgdGVybWluYWwgZGlyZWN0YW1lbnRlIGRlc2RlIHVuIGRpc3Bvc2l0aXZvIEFuZHJvaWQuCgpVbmEgcHJlY2F1Y2nDs24gcHLDoWN0aWNhOiBjb252aWVuZSBpbnN0YWxhcmxvIGRlc2RlIEYtRHJvaWQgbyBkZXNkZSBHaXRIdWIsIHF1ZSBzb24gbGFzIGZ1ZW50ZXMgcXVlIHJlY29taWVuZGEgZWwgcHJvcGlvIHByb3llY3RvLiBMYSB2ZXJzacOzbiBkZSBHb29nbGUgUGxheSB0aWVuZSBsaW1pdGFjaW9uZXMsIHkgbm8gcHVlZGUgbWV6Y2xhcnNlIGNvbiBsYSBkZSBGLURyb2lkIHBvcnF1ZSBlc3TDoW4gZmlybWFkYXMgY29uIGNsYXZlcyBkaXN0aW50YXMuCgpFc3RvIHRpZW5lIHVuYSBjb25zZWN1ZW5jaWEgcGVkYWfDs2dpY2EgaW1wb3J0YW50ZS4KCkVsIGRlc2Fycm9sbG8gZGVqYSBkZSBlc3RhciBuZWNlc2FyaWFtZW50ZSBhc29jaWFkbyBhIHVuIGNvbXB1dGFkb3IgdHJhZGljaW9uYWwuCgpQb2RlbW9zIGNvbWVuemFyIGEgZXhwZXJpbWVudGFyIGNvbjoKCi0gYXJjaGl2b3M7Ci0gY29tYW5kb3M7Ci0gcHJvZ3JhbWFzOwotIHNlcnZpZG9yZXM7Ci0gR2l0OwotIGPDs2RpZ287Ci0gYXV0b21hdGl6YWNpb25lcy4KCkluY2x1c28gZGVzZGUgdW4gdGVsw6lmb25vIG8gdW5hIHRhYmxldC4KCkVsIG9iamV0aXZvIG5vIGVzIGNvbnZlcnRpciBlbCBkaXNwb3NpdGl2byBtw7N2aWwgZW4gdW5hIGVzdGFjacOzbiBwcm9mZXNpb25hbCBkZSBpbmdlbmllcsOtYS4KCkVsIG9iamV0aXZvIGVzIGNvbXByZW5kZXIgYWxnbyBtw6FzIGZ1bmRhbWVudGFsOgoKcG9kZW1vcyBpbnRlcmFjdHVhciBkaXJlY3RhbWVudGUgY29uIGVsIHNpc3RlbWEgcXVlIGVqZWN1dGEgbnVlc3RyYXMgaGVycmFtaWVudGFzLgoKIyMgTG9zIGFyY2hpdm9zIHNvbiBlbCBtYXRlcmlhbCBkZSBjb25zdHJ1Y2Npw7NuCgpBbnRlcyBkZSBwZW5zYXIgZW4gZ3JhbmRlcyBwcm9ncmFtYXMsIG5lY2VzaXRhbW9zIGNvbXByZW5kZXIgYWxnbyBtdWNobyBtw6FzIHNlbmNpbGxvOgoKdW4gcHJveWVjdG8gZXN0w6EgY29tcHVlc3RvIHBvciBhcmNoaXZvcy4KClVuIGFyY2hpdm8gcHVlZGUgY29udGVuZXI6CgotIHRleHRvOwotIGPDs2RpZ287Ci0gY29uZmlndXJhY2nDs247Ci0gZGF0b3M7Ci0gaW5zdHJ1Y2Npb25lczsKLSBkb2N1bWVudGFjacOzbi4KClVuYSBjYXJwZXRhIHBlcm1pdGUgb3JnYW5pemFyIGVzb3MgYXJjaGl2b3MuCgpQb3IgZWplbXBsbzoKCmBgYHRleHQKbWktcHJveWVjdG8vCuKUnOKUgOKUgCBpbmRleC5odG1sCuKUnOKUgOKUgCBzdHlsZXMuY3NzCuKUnOKUgOKUgCBhcHAuanMK4pSU4pSA4pSAIFJFQURNRS5tZApgYGAKCkVzdG8gcHVlZGUgcGFyZWNlciB0cml2aWFsLgoKUGVybyBjb21wcmVuZGVyIGVzdGEgZXN0cnVjdHVyYSBlcyBmdW5kYW1lbnRhbC4KClVuIHByb3llY3RvIGRlIHNvZnR3YXJlIG5vIGFwYXJlY2UgbcOhZ2ljYW1lbnRlIGRlbnRybyBkZSB1bmEgYXBsaWNhY2nDs24uCgpFc3TDoSBjb21wdWVzdG8gcG9yIHBpZXphcyBxdWUgcG9kZW1vcyBvYnNlcnZhciwgbW9kaWZpY2FyIHkgcmVvcmdhbml6YXIuCgojIyBFbCBlZGl0b3IgZGUgY8OzZGlnbwoKTmVjZXNpdGFtb3MgdGFtYmnDqW4gdW5hIGhlcnJhbWllbnRhIHBhcmEgdHJhYmFqYXIgY29uIGVzb3MgYXJjaGl2b3MuCgotIFB1ZWRlIHNlciB1biBlZGl0b3IgZ3LDoWZpY28uCi0gUHVlZGUgc2VyIHVuIGVkaXRvciBkZW50cm8gZGUgbGEgdGVybWluYWwuCi0gUHVlZGUgc2VyIHVuYSBhcGxpY2FjacOzbiBtw7N2aWwuCgpMbyBpbXBvcnRhbnRlIG5vIGVzIGNvbWVuemFyIHV0aWxpemFuZG8gbGEgaGVycmFtaWVudGEgbcOhcyBzb2Zpc3RpY2FkYS4KCkxvIGltcG9ydGFudGUgZXMgcG9kZXIgaGFjZXIgYWxnbyBtdWNobyBtw6FzIGLDoXNpY286CgphYnJpciB1biBhcmNoaXZvLCBjb21wcmVuZGVybG8sIG1vZGlmaWNhcmxvIHkgZ3VhcmRhcmxvLgoKQ3VhbmRvIHVuYSBwZXJzb25hIGNvbWllbnphIGEgaGFjZXIgZXN0bywgb2N1cnJlIHVuIGNhbWJpbyBpbXBvcnRhbnRlLgoKRWwgc29mdHdhcmUgZGVqYSBkZSBzZXIgYWxnbyBxdWUgc29sYW1lbnRlIGNvbnN1bWUuCgpDb21pZW56YSBhIGNvbnZlcnRpcnNlIGVuIGFsZ28gcXVlIHB1ZWRlIG1vZGlmaWNhci4KCiMjIEdpdDogcmVjb3JkYXIgbG9zIGNhbWJpb3MKCkEgbWVkaWRhIHF1ZSBudWVzdHJvcyBwcm95ZWN0b3MgY3JlY2VuIGFwYXJlY2UgdW4gcHJvYmxlbWEuCgrCv1F1w6kgb2N1cnJlIHNpIG1vZGlmaWNhbW9zIGFsZ28geSBkZXNwdcOpcyBkZWphIGRlIGZ1bmNpb25hcj8KCsK/UXXDqSBvY3VycsOtYSBhbnRlcz8KCsK/UXXDqSBhcmNoaXZvIGNhbWJpYW1vcz8KCsK/UXXDqSBwYXJ0ZSBlbGltaW5hbW9zPwoKwr9Dw7NtbyB2b2x2ZW1vcyBhdHLDoXM/CgpBcXXDrSBhcGFyZWNlIEdpdC4KCkdpdCBwZXJtaXRlIHJlZ2lzdHJhciBsYSBoaXN0b3JpYSBkZSB1biBwcm95ZWN0by4KClBvZGVtb3MgaW1hZ2luYXJsbyBjb21vIHVuYSBtZW1vcmlhIGRlbCBkZXNhcnJvbGxvLgoKRW4gbHVnYXIgZGUgdGVuZXIgc29sYW1lbnRlOgoKYHByb3llY3RvLWZpbmFsL2AKCnBvZGVtb3MgdGVuZXIgdW5hIGhpc3RvcmlhIGRlIGPDs21vIGxsZWdhbW9zIGhhc3RhIGFsbMOtLgoKRXN0byBwZXJtaXRlIGV4cGVyaW1lbnRhciBjb24gbWF5b3Igc2VndXJpZGFkLgoKUG9kZW1vcyBjYW1iaWFyLiBQcm9iYXIuIEVxdWl2b2Nhcm5vcy4gVm9sdmVyIGF0csOhcy4gSW50ZW50YXIgbnVldmFtZW50ZS4KCkdpdCB0cmFuc2Zvcm1hIGVsIGRlc2Fycm9sbG8gZW4gdW4gcHJvY2VzbyBtdWNobyBtw6FzIHJldmVyc2libGUuCgojIyBHaXRIdWI6IGd1YXJkYXIgeSBjb21wYXJ0aXIgZWwgcHJveWVjdG8KCkdpdCB5IEdpdEh1YiBubyBzb24gZXhhY3RhbWVudGUgbG8gbWlzbW8uCgpHaXQgZXMgdW5hIGhlcnJhbWllbnRhIGRlIGNvbnRyb2wgZGUgdmVyc2lvbmVzLgoKR2l0SHViIGVzIHVuYSBwbGF0YWZvcm1hIHF1ZSBwZXJtaXRlIGFsb2phciByZXBvc2l0b3Jpb3MgR2l0IHkgY29sYWJvcmFyIGFscmVkZWRvciBkZSBlbGxvcy4KClVuIHByb3llY3RvIHB1ZWRlIGVuY29udHJhcnNlIGVuIG51ZXN0cm8gZGlzcG9zaXRpdm8geSB0YW1iacOpbiBlbiB1biByZXBvc2l0b3JpbyByZW1vdG8uCgpQb3IgZWplbXBsbzoKCmBgYHRleHQKZGlzcG9zaXRpdm8KICAgICDihpMKICAgIEdpdAogICAgIOKGkwogIEdpdEh1YgpgYGAKCkVzdG8gcGVybWl0ZSBkaXNwb25lciBkZSB1bmEgY29waWEgcmVtb3RhIGRlbCBwcm95ZWN0byB5IGZhY2lsaXRhIHRyYWJhamFyIGNvbiBvdHJhcyBwZXJzb25hcyBvIGNvbiBkaWZlcmVudGVzIGRpc3Bvc2l0aXZvcy4KClRhbWJpw6luIGNhbWJpYSBudWVzdHJhIHJlbGFjacOzbiBjb24gZWwgY8OzZGlnby4KCkVsIHByb3llY3RvIGRlamEgZGUgc2VyIHNpbXBsZW1lbnRlIHVuYSBjYXJwZXRhIHBlcmRpZGEgZW4gbnVlc3RybyBjb21wdXRhZG9yLgoKUHVlZGUgY29udmVydGlyc2UgZW4gdW4gb2JqZXRvIGlkZW50aWZpY2FibGUsIHZlcnNpb25hZG8geSBjb21wYXJ0aWJsZS4KCiMjIExhIG51YmUgbm8gZXMgbWFnaWEKCkN1YW5kbyBlc2N1Y2hhbW9zIGV4cHJlc2lvbmVzIGNvbW86Cgo+IMKrRXN0w6EgZW4gbGEgbnViZS7CuwoKcGFyZWNlIHF1ZSBudWVzdHJvcyBhcmNoaXZvcyBzaW1wbGVtZW50ZSBkZXNhcGFyZWNpZXJvbiBoYWNpYSBhbGfDum4gbHVnYXIgYWJzdHJhY3RvLgoKUGVybyBuby4KCkxhIG51YmUgc2lndWUgc2llbmRvIGluZnJhZXN0cnVjdHVyYSBpbmZvcm3DoXRpY2EuCgpTb24gY29tcHV0YWRvcmVzLiBTZXJ2aWRvcmVzLiBSZWRlcy4gU2lzdGVtYXMgZGUgYWxtYWNlbmFtaWVudG8uIFNlcnZpY2lvcy4KCkxhIGRpZmVyZW5jaWEgZnVuZGFtZW50YWwgZXMgcXVlIG5vIG5lY2VzYXJpYW1lbnRlIHNvbiBjb21wdXRhZG9yZXMgcXVlIG5vc290cm9zIHBvc2VlbW9zIGbDrXNpY2FtZW50ZS4KCkNvbXByZW5kZXIgZXN0byBheXVkYSBhIGVsaW1pbmFyIHBhcnRlIGRlbCBtaXN0ZXJpbyBxdWUgcm9kZWEgYWwgZGVzYXJyb2xsbyBtb2Rlcm5vLgoKIyMgUmVuZGVyOiBjb252ZXJ0aXIgY8OzZGlnbyBlbiB1bmEgYXBsaWNhY2nDs24gYWNjZXNpYmxlCgpQb2RlbW9zIHRlbmVyIHVuIHByb3llY3RvIGZ1bmNpb25hbmRvIGVuIG51ZXN0cm8gZGlzcG9zaXRpdm8uCgpQZXJvIGVzbyBubyBzaWduaWZpY2EgcXVlIG90cmEgcGVyc29uYSBwdWVkYSBhY2NlZGVyIGEgw6lsIGRlc2RlIEludGVybmV0LgoKUGFyYSBlc28gbmVjZXNpdGFtb3MgZGVzcGxlZ2FybG8uCgpQbGF0YWZvcm1hcyBjb21vIFJlbmRlciBvIFZlcmNlbCBwZXJtaXRlbiBjb25lY3RhciBudWVzdHJvIHByb3llY3RvIGNvbiBpbmZyYWVzdHJ1Y3R1cmEgcXVlIHB1ZWRlIGVqZWN1dGFyIG51ZXN0cmEgYXBsaWNhY2nDs24geSBoYWNlcmxhIGFjY2VzaWJsZSBkZXNkZSBJbnRlcm5ldC4KClBvZGVtb3MgaW1hZ2luYXIgZWwgcHJvY2VzbzoKCmBgYHRleHQKY8OzZGlnbwogIOKGkwpHaXRIdWIKICDihpMKUmVuZGVyCiAg4oaTCnNlcnZpZG9yCiAg4oaTCkludGVybmV0CiAg4oaTCnVzdWFyaW8KYGBgCgpFc3RvIHJlcHJlc2VudGEgdW4gc2FsdG8gY29uY2VwdHVhbCBpbXBvcnRhbnRlLgoKTnVlc3RybyBjw7NkaWdvIGRlamEgZGUgZXhpc3RpciBzb2xhbWVudGUgZW4gbnVlc3RybyBkaXNwb3NpdGl2by4KCkNvbWllbnphIGEgZXhpc3RpciBjb21vIHVuIHNlcnZpY2lvIHF1ZSBvdHJhcyBwZXJzb25hcyBwdWVkZW4gdXRpbGl6YXIuCgojIyBFbCBzZXJ2aWRvcgoKVW4gc2Vydmlkb3Igbm8gZXMgdW5hIGVzcGVjaWUgZGUgY29tcHV0YWRvciBjb21wbGV0YW1lbnRlIGRpZmVyZW50ZS4KCkVzLCBmdW5kYW1lbnRhbG1lbnRlLCB1biBjb21wdXRhZG9yIHF1ZSBlc3TDoSBkaXNwb25pYmxlIHBhcmEgYXRlbmRlciBzb2xpY2l0dWRlcy4KCkN1YW5kbyBhbGd1aWVuIHZpc2l0YSB1bmEgcMOhZ2luYSB3ZWIsIHN1IGRpc3Bvc2l0aXZvIHJlYWxpemEgdW5hIHNvbGljaXR1ZC4KClVuIHNlcnZpZG9yIHJlY2liZSBlc2Egc29saWNpdHVkLgoKUHJvY2VzYSBhbGdvLgoKWSBkZXZ1ZWx2ZSB1bmEgcmVzcHVlc3RhLgoKUG9kZW1vcyBzaW1wbGlmaWNhcmxvIGFzw606CgpgYGB0ZXh0CnVzdWFyaW8KICAg4oaTCnNvbGljaXR1ZAogICDihpMKc2Vydmlkb3IKICAg4oaTCnByb2Nlc2FtaWVudG8KICAg4oaTCnJlc3B1ZXN0YQogICDihpMKdXN1YXJpbwpgYGAKCkNvbXByZW5kZXIgZXN0ZSBjaWNsbyBlcyB1bmEgZGUgbGFzIHByaW1lcmFzIGdyYW5kZXMgcHVlcnRhcyBoYWNpYSBlbCBkZXNhcnJvbGxvIHdlYi4KCiMjIENMSTogaGFibGFyIGNvbiBsb3Mgc2VydmljaW9zCgpDTEkgc2lnbmlmaWNhIENvbW1hbmQgTGluZSBJbnRlcmZhY2UsIG8gaW50ZXJmYXogZGUgbMOtbmVhIGRlIGNvbWFuZG9zLgoKTXVjaGFzIHBsYXRhZm9ybWFzIHRlY25vbMOzZ2ljYXMgcHJvcG9yY2lvbmFuIGhlcnJhbWllbnRhcyBDTEkuCgojIyMgQ0xJIGNvbW8gbGVuZ3VhamUgZGUgaW50ZXJtZWRpYWNpw7NuCgpVbmEgZGUgbGFzIGNvbnNlY3VlbmNpYXMgbcOhcyBpbXBvcnRhbnRlcyBkZSBsYXMgaW50ZXJmYWNlcyBkZSBsw61uZWEgZGUgY29tYW5kb3MgZXMgcXVlIHBlcm1pdGVuIHJlZHVjaXIgbGEgZGVwZW5kZW5jaWEgZGUgaW50ZXJmYWNlcyBncsOhZmljYXMgY29tcGxlamFzLgoKVW5hIHBsYXRhZm9ybWEgY29tbyBHb29nbGUgQ2xvdWQgcHVlZGUgY29udGVuZXIgY2llbnRvcyBkZSBvcGNpb25lcywgbWVuw7pzIHkgY29uZmlndXJhY2lvbmVzLiBVbmEgYmFzZSBkZSBkYXRvcyBwdWVkZSB0ZW5lciB1bmEgaW50ZXJmYXogcHJvcGlhLiBVbiBzZXJ2aWNpbyBwdWVkZSByZXF1ZXJpciBhcHJlbmRlciB1bmEgcGxhdGFmb3JtYSBjb21wbGV0YSBhbnRlcyBkZSBwb2RlciB1dGlsaXphcmxvLgoKTGEgQ0xJIHBlcm1pdGUgb3RyYSBlc3RyYXRlZ2lhLgoKUG9kZW1vcyBwcmVndW50YXJsZSBhIHVuYSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbDoKCj4gwqtRdWllcm8gcmVhbGl6YXIgWC4gRXN0b3kgdXRpbGl6YW5kbyBlc3RlIHNlcnZpY2lvLiDCv1F1w6kgY29tYW5kbyBuZWNlc2l0byBlamVjdXRhcj/CuwoKTGEgSUEgcHVlZGUgYXl1ZGFybm9zIGEgdHJhbnNmb3JtYXIgbnVlc3RyYSBpbnRlbmNpw7NuIGVuIHVuYSBpbnN0cnVjY2nDs24gZWplY3V0YWJsZS4KCkRlIGVzdGEgbWFuZXJhLCBsYSBwZXJzb25hIG5vIG5lY2VzaXRhIGNvbWVuemFyIGFwcmVuZGllbmRvIHRvZGEgbGEgaW50ZXJmYXogZGUgbGEgcGxhdGFmb3JtYS4gUHVlZGUgY29tZW56YXIgcG9yIGVsIHByb2JsZW1hIHF1ZSBxdWllcmUgcmVzb2x2ZXIuCgpMYSBJQSBmdW5jaW9uYSBlbnRvbmNlcyBjb21vIHVuYSBjYXBhIGRlIHRyYWR1Y2Npw7NuIGVudHJlIGVsIGxlbmd1YWplIGh1bWFubyB5IGVsIGxlbmd1YWplIG9wZXJhdGl2byBkZSBsYXMgaGVycmFtaWVudGFzIGRpZ2l0YWxlcy4KCkVsIHByb2Nlc28gcHVlZGUgcmVwZXRpcnNlOgoKYGBgdGV4dAppbnRlbmNpw7NuIOKGkiBJQSDihpIgY29tYW5kbyDihpIgZWplY3VjacOzbiDihpIgcmVzdWx0YWRvIOKGkiBpbnRlcnByZXRhY2nDs24g4oaSIHNpZ3VpZW50ZSBjb21hbmRvCmBgYAoKRXN0byBwZXJtaXRlIGFwcmVuZGVyIG1pZW50cmFzIHNlIGNvbnN0cnV5ZS4KCkVzdG8gcGVybWl0ZSBoYWNlciBkZXNkZSBsYSB0ZXJtaW5hbCBjb3NhcyBxdWUgdGFtYmnDqW4gcG9kcsOtYW1vcyBoYWNlciBtZWRpYW50ZSB1bmEgaW50ZXJmYXogZ3LDoWZpY2EuCgpQb3IgZWplbXBsbzoKCmBnY2xvdWQgLi4uYAoKcGVybWl0ZSBpbnRlcmFjdHVhciBjb24gR29vZ2xlIENsb3VkIG1lZGlhbnRlIGNvbWFuZG9zLgoKRXN0byBwdWVkZSB1dGlsaXphcnNlIHBhcmE6CgotIGNvbmZpZ3VyYXIgcHJveWVjdG9zOwotIGF1dGVudGljYXIgY3VlbnRhczsKLSBhZG1pbmlzdHJhciBzZXJ2aWNpb3M7Ci0gY29uc3VsdGFyIHJlY3Vyc29zOwotIGRlc3BsZWdhciBhcGxpY2FjaW9uZXM7Ci0gdHJhYmFqYXIgY29uIEFQSXM7Ci0gY29uZmlndXJhciBkZXRlcm1pbmFkb3Mgc2VydmljaW9zIGRlIGludGVsaWdlbmNpYSBhcnRpZmljaWFsLgoKTGEgdmVudGFqYSBlcyBxdWUgY29tZW56YW1vcyBhIGNvbXByZW5kZXIgcXVlIG11Y2hhcyBkZSBsYXMgYWNjaW9uZXMgcXVlIHBhcmVjZW4gwqttw6FnaWNhc8K7IGRlbnRybyBkZSB1bmEgcGxhdGFmb3JtYSB3ZWIgc29uIHNpbXBsZW1lbnRlIGluc3RydWNjaW9uZXMgcXVlIHBvZGVtb3MgZWplY3V0YXIgZGUgbWFuZXJhIGV4cGzDrWNpdGEuCgojIyBHb29nbGUgQ2xvdWQgeSBsYXMgY3JlZGVuY2lhbGVzCgpDdWFuZG8gdHJhYmFqYW1vcyBjb24gaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwgbWVkaWFudGUgc2VydmljaW9zIGVuIGxhIG51YmUgYXBhcmVjZSBvdHJvIGNvbmNlcHRvIGZ1bmRhbWVudGFsOgoKbGFzIGNyZWRlbmNpYWxlcy4KClVuIHNlcnZpY2lvIG5lY2VzaXRhIHNhYmVyIHF1acOpbiBlc3TDoSByZWFsaXphbmRvIHVuYSBkZXRlcm1pbmFkYSBvcGVyYWNpw7NuIHkgcXXDqSBwZXJtaXNvcyB0aWVuZS4KClBvciBlc28gcG9kZW1vcyBlbmNvbnRyYXJub3MgY29uOgoKLSBwcm95ZWN0b3M7Ci0gY3VlbnRhczsKLSBhdXRlbnRpY2FjacOzbjsKLSBwZXJtaXNvczsKLSBjbGF2ZXM7Ci0gQVBJczsKLSBjdW90YXM7Ci0gZmFjdHVyYWNpw7NuLgoKUG9yIGVqZW1wbG8sIHBhcmEgdXRpbGl6YXIgZGV0ZXJtaW5hZG9zIHNlcnZpY2lvcyBkZSBHb29nbGUgQ2xvdWQgcG9kZW1vcyBuZWNlc2l0YXIgY29uZmlndXJhciB1biBwcm95ZWN0byB5IGhhYmlsaXRhciBsYXMgQVBJcyBjb3JyZXNwb25kaWVudGVzLgoKTGEgdGVybWluYWwgcGVybWl0ZSByZWFsaXphciBtdWNoYXMgZGUgZXN0YXMgb3BlcmFjaW9uZXMgbWVkaWFudGUgaGVycmFtaWVudGFzIENMSS4KCkVzdG8gcHVlZGUgcGFyZWNlciBjb21wbGVqbyBhbCBjb21pZW56by4KClBlcm8gZGV0csOhcyBleGlzdGUgdW5hIGlkZWEgc2VuY2lsbGE6Cgp1biBzZXJ2aWNpbyBuZWNlc2l0YSBzYWJlciBxdWnDqW4gZXJlcywgcXXDqSBxdWllcmVzIHV0aWxpemFyIHkgc2kgdGllbmVzIGF1dG9yaXphY2nDs24gcGFyYSBoYWNlcmxvLgoKIyMgRWwgY3LDqWRpdG8geSBlbCBjb3N0bwoKVHJhYmFqYXIgY29uIHNlcnZpY2lvcyBkZSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCB0YW1iacOpbiBpbnRyb2R1Y2UgdW5hIGRpbWVuc2nDs24gcXVlIHVuIGh1bWFuaXN0YSBkZWJlIGNvbXByZW5kZXI6CgpsYSBpbmZyYWVzdHJ1Y3R1cmEgdGllbmUgY29zdG9zLgoKVW5hIGFwbGljYWNpw7NuIHB1ZWRlIHV0aWxpemFyOgoKLSBwcm9jZXNhbWllbnRvOwotIGFsbWFjZW5hbWllbnRvOwotIHRyw6FmaWNvOwotIG1vZGVsb3MgZGUgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWw7Ci0gYmFzZXMgZGUgZGF0b3M7Ci0gc2Vydmlkb3Jlcy4KClBvciBlc28gZXMgaW1wb3J0YW50ZSBkaXN0aW5ndWlyIGVudHJlOgoKdGVuZXIgYWNjZXNvIGEgdW5hIGhlcnJhbWllbnRhIHkgcG9kZXIgdXRpbGl6YXJsYSBpbmRlZmluaWRhbWVudGUgc2luIGNvc3RvLgoKTG9zIGNyw6lkaXRvcyBwcm9tb2Npb25hbGVzLCBjdW90YXMgZ3JhdHVpdGFzIHkgcGxhbmVzIHNpbiBjb3N0byBwdWVkZW4gc2VyIG11eSDDunRpbGVzIHBhcmEgYXByZW5kZXIgeSBleHBlcmltZW50YXIuCgpQZXJvIGZvcm1hbiBwYXJ0ZSBkZSB1biBzaXN0ZW1hIGVjb27Ds21pY28uCgpDb21wcmVuZGVybG8gZXMgdGFtYmnDqW4gYWxmYWJldGl6YWNpw7NuIGRpZ2l0YWwuCgojIyBMYXMgdmFyaWFibGVzIGRlIGVudG9ybm8KCkN1YW5kbyB1bmEgYXBsaWNhY2nDs24gbmVjZXNpdGEgdW5hIGNvbnRyYXNlw7FhLCB1bmEgY2xhdmUgZGUgQVBJIG8gdW5hIGNyZWRlbmNpYWwsIG5vIGRlYmVyw61hbW9zIGVzY3JpYmlybGEgZGlyZWN0YW1lbnRlIGRlbnRybyBkZWwgY8OzZGlnby4KClBvZGVtb3MgdXRpbGl6YXIgdmFyaWFibGVzIGRlIGVudG9ybm8uCgpQb3IgZWplbXBsbzoKCmBBUElfS0VZPS4uLmAKCkxhIGlkZWEgZnVuZGFtZW50YWwgZXMgc2VwYXJhcjoKCmVsIGPDs2RpZ28gZGUgbG9zIHNlY3JldG9zIG5lY2VzYXJpb3MgcGFyYSBlamVjdXRhcmxvLgoKRXN0byBpbnRyb2R1Y2UgdW5hIHByw6FjdGljYSBlc2VuY2lhbCBkZSBzZWd1cmlkYWQuCgpOdW5jYSBkZWJlbW9zIHB1YmxpY2FyIGFjY2lkZW50YWxtZW50ZSBjcmVkZW5jaWFsZXMgcHJpdmFkYXMgZW4gdW4gcmVwb3NpdG9yaW8gcMO6YmxpY28uCgpTaSB1bmEgY3JlZGVuY2lhbCBsbGVnYSBhIHB1YmxpY2Fyc2UgcG9yIGVycm9yLCBib3JyYXIgZWwgYXJjaGl2byBubyBiYXN0YTogR2l0IGNvbnNlcnZhIGxhIGhpc3RvcmlhIHkgbGEgY2xhdmUgc2lndWUgYWjDrS4gSGF5IHF1ZSAqKnJldm9jYXJsYSoqIGVuIGVsIHNlcnZpY2lvIHF1ZSBsYSBlbWl0acOzIHkgY3JlYXIgdW5hIG51ZXZhLiBDdWFudG8gYW50ZXMgc2UgaGFnYSwgbWVub3IgZXMgZWwgcmllc2dvLgoKIyMgRWwgbmF2ZWdhZG9yIGNvbW8gbGFib3JhdG9yaW8KCkVsIG5hdmVnYWRvciB0YW1wb2NvIGVzIHNvbGFtZW50ZSB1bmEgaGVycmFtaWVudGEgcGFyYSBjb25zdW1pciBjb250ZW5pZG8uCgpQdWVkZSBjb252ZXJ0aXJzZSBlbiB1biBsYWJvcmF0b3Jpby4KClBvZGVtb3MgYWJyaXIgbGFzIGhlcnJhbWllbnRhcyBkZSBkZXNhcnJvbGxhZG9yIHkgb2JzZXJ2YXI6CgotIEhUTUw7Ci0gQ1NTOwotIEphdmFTY3JpcHQ7Ci0gc29saWNpdHVkZXMgZGUgcmVkOwotIHJlc3B1ZXN0YXM7Ci0gZXJyb3JlczsKLSBhbG1hY2VuYW1pZW50bzsKLSBjb25zb2xhLgoKRXN0byBwZXJtaXRlIG9ic2VydmFyIHF1w6kgb2N1cnJlIGRldHLDoXMgZGUgdW5hIHDDoWdpbmEgd2ViLgoKVW5hIHDDoWdpbmEgZGVqYSBkZSBzZXIgdW5hIHN1cGVyZmljaWUgY29tcGxldGFtZW50ZSBjZXJyYWRhLgoKQ29tZW56YW1vcyBhIG9ic2VydmFyIHN1cyBjb21wb25lbnRlcy4KCiMjIExvcyBlcnJvcmVzIHNvbiBpbmZvcm1hY2nDs24KClVubyBkZSBsb3MgY2FtYmlvcyBwc2ljb2zDs2dpY29zIG3DoXMgaW1wb3J0YW50ZXMgYWwgY29tZW56YXIgYSBkZXNhcnJvbGxhciBjb25zaXN0ZSBlbiBjYW1iaWFyIG51ZXN0cmEgcmVsYWNpw7NuIGNvbiBsb3MgZXJyb3Jlcy4KClVuIGVycm9yIG5vIHNpZ25pZmljYSBuZWNlc2FyaWFtZW50ZToKCj4gwqtObyBzw6kgaGFjZXIgZXN0by7CuwoKUHVlZGUgc2lnbmlmaWNhcjoKCj4gwqtFbCBzaXN0ZW1hIGFjYWJhIGRlIGVudHJlZ2FybWUgaW5mb3JtYWNpw7NuIHNvYnJlIGxvIHF1ZSBoaWNlLsK7CgpVbiBtZW5zYWplIGNvbW8gYFN5bnRheEVycm9yYCBub3MgZXN0w6EgZGljaWVuZG8gcXVlIGV4aXN0ZSB1biBwcm9ibGVtYSBkZSBzaW50YXhpcy4KClVuIGVycm9yIGA0MDRgIGluZGljYSBxdWUgdW4gcmVjdXJzbyBubyBmdWUgZW5jb250cmFkby4KClVuIGVycm9yIGA1MDBgIGluZGljYSBxdWUgb2N1cnJpw7MgdW4gcHJvYmxlbWEgZW4gZWwgc2Vydmlkb3IuCgpMb3MgZXJyb3JlcyBzb24gc2XDsWFsZXMuCgpBcHJlbmRlciBhIGxlZXJsb3MgZXMgdW5hIGhhYmlsaWRhZCBmdW5kYW1lbnRhbC4KCiMjIExhIGludGVsaWdlbmNpYSBhcnRpZmljaWFsIGNvbW8gY29tcGHDsWVyYSBkZSBkZXNhcnJvbGxvCgpBcXXDrSBhcGFyZWNlIHVuYSBoZXJyYW1pZW50YSBxdWUgY2FtYmlhIHJhZGljYWxtZW50ZSBsYSBjdXJ2YSBkZSBhcHJlbmRpemFqZToKCmxhIGludGVsaWdlbmNpYSBhcnRpZmljaWFsLgoKUG9kZW1vcyBwcmVndW50YXJsZToKCj4gwqvCv1F1w6kgc2lnbmlmaWNhIGVzdGUgZXJyb3I/wrsKClBvZGVtb3MgZW50cmVnYXJsZSB1biBhcmNoaXZvLgoKUG9kZW1vcyBwZWRpcmxlIHF1ZSBleHBsaXF1ZSB1biBjb21hbmRvLgoKUG9kZW1vcyBwZWRpcmxlIHF1ZSByZXZpc2UgbnVlc3RybyBjw7NkaWdvLgoKUG9kZW1vcyBwcmVndW50YXJsZSBxdcOpIGFyY2hpdm8gZGViZW1vcyBtb2RpZmljYXIuCgpJbmNsdXNvIHBvZGVtb3MgY29uc3RydWlyIHByb3llY3RvcyBjb21wbGV0b3MgbWVkaWFudGUgaW50ZXJhY2Npw7NuIHByb2dyZXNpdmEuCgpQZXJvIGV4aXN0ZSB1bmEgZGlzdGluY2nDs24gZnVuZGFtZW50YWwuCgpMYSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCBwdWVkZSBwcm9kdWNpciBjw7NkaWdvLgoKRXNvIG5vIHNpZ25pZmljYSBxdWUgbm9zb3Ryb3MgY29tcHJlbmRhbW9zIGVsIHNpc3RlbWEgcXVlIGVzdGFtb3MgY29uc3RydXllbmRvLgoKUG9yIGVzbyBsYSBJQSBkZWJlIHV0aWxpemFyc2UgY29tbzoKCi0gdHV0b3I7Ci0gZXhwbGljYWRvcjsKLSBhc2lzdGVudGU7Ci0gZGVwdXJhZG9yOwotIGNvbGFib3JhZG9yOwotIGdlbmVyYWRvciBkZSBhbHRlcm5hdGl2YXMuCgpObyBjb21vIHN1c3RpdHV0byBhYnNvbHV0byBkZSBudWVzdHJhIGNvbXByZW5zacOzbi4KCiMjIENvbnN0cnVpciBwb3IgY2FwYXMKClVuIHByb3llY3RvIHB1ZWRlIHBhcmVjZXIgZW5vcm1lIHNpIGxvIG9ic2VydmFtb3MgY29tcGxldG8uCgpQZXJvIHBvZGVtb3MgZGl2aWRpcmxvLgoKUG9yIGVqZW1wbG86CgpgYGB0ZXh0CmlkZWEKIOKGkwphcmNoaXZvCiDihpMKY8OzZGlnbwog4oaTCnBydWViYSBsb2NhbAog4oaTCkdpdAog4oaTCkdpdEh1Ygog4oaTCnNlcnZpZG9yCiDihpMKQVBJCiDihpMKYXBsaWNhY2nDs24KIOKGkwp1c3VhcmlvCmBgYAoKQ2FkYSBjYXBhIGludHJvZHVjZSBudWV2b3MgY29uY2VwdG9zLgoKTm8gbmVjZXNpdGFtb3MgY29tcHJlbmRlciB0b2RvIGFudGVzIGRlIGNvbWVuemFyLgoKUG9kZW1vcyBhcHJlbmRlciB1bmEgY2FwYSBtaWVudHJhcyBjb25zdHJ1aW1vcy4KCiMjIEVsIGRlc2Fycm9sbG8gY29tbyBhcHJlbmRpemFqZSBwcm9ncmVzaXZvCgpBbCBwcmluY2lwaW8gcG9kZW1vcyBhcHJlbmRlciBhbGdvIGFwYXJlbnRlbWVudGUgaW5zaWduaWZpY2FudGUuCgotIENyZWFyIHVuYSBjYXJwZXRhLgotIE1vdmVyIHVuIGFyY2hpdm8uCi0gRWplY3V0YXIgdW4gY29tYW5kby4KLSBBYnJpciB1bmEgdGVybWluYWwuCi0gTW9kaWZpY2FyIHVuYSBsw61uZWEuCi0gSGFjZXIgcXVlIGFwYXJlemNhIHVuYSBww6FnaW5hLgotIFN1YmlyIHVuIGFyY2hpdm8gYSBHaXRIdWIuCi0gQ29uZWN0YXIgdW4gcmVwb3NpdG9yaW8gY29uIFJlbmRlci4KCkRlc3B1w6lzIGFwYXJlY2UgYWxnbyBpbnRlcmVzYW50ZS4KCkNvbWVuemFtb3MgYSBjb21iaW5hciBlc2FzIGFjY2lvbmVzLgoKLSBUZXJtaW5hbCArIGFyY2hpdm9zLgotIEFyY2hpdm9zICsgY8OzZGlnby4KLSBDw7NkaWdvICsgR2l0LgotIEdpdCArIEdpdEh1Yi4KLSBHaXRIdWIgKyBSZW5kZXIuCi0gUmVuZGVyICsgc2Vydmlkb3IuCi0gU2Vydmlkb3IgKyBBUEkuCi0gQVBJICsgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwuCgpZIGRlIHByb250byBlc3RhbW9zIGNvbnN0cnV5ZW5kbyB1bmEgYXBsaWNhY2nDs24uCgpObyBodWJvIG5lY2VzYXJpYW1lbnRlIHVuIG1vbWVudG8gZXhhY3RvIGVuIGVsIHF1ZSDCq2FwcmVuZGltb3MgYSBkZXNhcnJvbGxhcsK7LgoKRWwgZGVzYXJyb2xsbyBhcGFyZWNpw7MgY29tbyBjb25zZWN1ZW5jaWEgZGUgaGFiZXIgYXByZW5kaWRvIHByb2dyZXNpdmFtZW50ZSBsYXMgaGVycmFtaWVudGFzIG5lY2VzYXJpYXMgcGFyYSBoYWNlcmxvLgoKIyMgRGUgY29uc3VtaWRvciBhIGNvbnN0cnVjdG9yCgpFeGlzdGUgdW5hIHRyYW5zZm9ybWFjacOzbiBpbXBvcnRhbnRlLgoKQWwgcHJpbmNpcGlvOgoKPiDCq1VzbyB1bmEgYXBsaWNhY2nDs24uwrsKCkRlc3B1w6lzOgoKPiDCq0VudGllbmRvIGFwcm94aW1hZGFtZW50ZSBjw7NtbyBmdW5jaW9uYS7CuwoKTHVlZ286Cgo+IMKrUHVlZG8gbW9kaWZpY2FybGEuwrsKCkZpbmFsbWVudGU6Cgo+IMKrUHVlZG8gY29uc3RydWlyIHVuYS7CuwoKTGEgZGlzdGFuY2lhIGVudHJlIGVzb3MgZXN0YWRvcyBwdWVkZSBwYXJlY2VyIGVub3JtZS4KClBlcm8gbm8gc2llbXByZSBsbyBlcy4KCk11Y2hhcyB2ZWNlcyBlc3TDoSBmb3JtYWRhIHBvciBwZXF1ZcOxYXMgaGFiaWxpZGFkZXMgYWN1bXVsYWRhcy4KClVuYSBjYXJwZXRhLiBVbiBjb21hbmRvLiBVbiBhcmNoaXZvLiBVbiBlcnJvci4gVW5hIGLDunNxdWVkYS4gVW5hIHByZWd1bnRhIGEgdW5hIElBLiBVbmEgbW9kaWZpY2FjacOzbi4gVW5hIHBydWViYS4gT3RyYSBtb2RpZmljYWNpw7NuLiBZIG90cmEuCgojIyBVbmEgaGVycmFtaWVudGEgcGFyYSBwZW5zYXIgY3LDrXRpY2FtZW50ZQoKQ3VhbmRvIGVuY29udHJlbW9zIHVuYSBudWV2YSBoZXJyYW1pZW50YSB0ZWNub2zDs2dpY2EgcG9kZW1vcyBwcmVndW50YXJub3M6CgotIMK/UXXDqSBwcm9ibGVtYSByZXN1ZWx2ZT8KLSDCv1F1w6kgaGFjZSByZWFsbWVudGU/Ci0gwr9Ew7NuZGUgZnVuY2lvbmE/Ci0gwr9RdcOpIG5lY2VzaXRhIHBhcmEgZnVuY2lvbmFyPwotIMK/RMOzbmRlIGVzdMOhbiBtaXMgZGF0b3M/Ci0gwr9RdWnDqW4gY29udHJvbGEgbGEgaW5mcmFlc3RydWN0dXJhPwotIMK/UXXDqSBwZXJtaXNvcyBuZWNlc2l0YT8KLSDCv0N1w6FudG8gY3Vlc3RhPwotIMK/UXXDqSBvY3VycmUgc2kgZGVqYSBkZSBmdW5jaW9uYXI/Ci0gwr9FeGlzdGUgdW5hIGFsdGVybmF0aXZhPwotIMK/UHVlZG8gY29tcHJlbmRlciBzdWZpY2llbnRlbWVudGUgc3UgZnVuY2lvbmFtaWVudG8gY29tbyBwYXJhIHV0aWxpemFybGEgZGUgbWFuZXJhIHJlc3BvbnNhYmxlPwoKRXN0YXMgcHJlZ3VudGFzIHBlcm1pdGVuIHBhc2FyIGRlIHV0aWxpemFyIGhlcnJhbWllbnRhcyBwYXNpdmFtZW50ZSBhIGNvbXByZW5kZXJsYXMuCgojIyBJbXBsaWNhY2lvbmVzIHBhcmEgbG9zIGh1bWFuaXN0YXMKCkxhIHRlY25vbG9nw61hIG5vIGRlYmVyw61hIHNlciB1biB0ZXJyaXRvcmlvIHJlc2VydmFkbyBleGNsdXNpdmFtZW50ZSBhIHF1aWVuZXMgZXN0dWRpYXJvbiBpbmdlbmllcsOtYS4KClVuIHBzaWPDs2xvZ28gcHVlZGUgY29uc3RydWlyIHVuYSBoZXJyYW1pZW50YSBwYXJhIGludmVzdGlnYWNpw7NuLgoKVW4gaGlzdG9yaWFkb3IgcHVlZGUgY3JlYXIgdW5hIGJpYmxpb3RlY2EgZGlnaXRhbC4KClVuIGZpbMOzc29mbyBwdWVkZSBkZXNhcnJvbGxhciB1biBzaXN0ZW1hIGRlIGFuw6FsaXNpcyBhcmd1bWVudGF0aXZvLgoKVW4gcHJvZmVzb3IgcHVlZGUgY3JlYXIgdW5hIHBsYXRhZm9ybWEgZWR1Y2F0aXZhLgoKVW4gcGVyaW9kaXN0YSBwdWVkZSBjb25zdHJ1aXIgaGVycmFtaWVudGFzIHBhcmEgaW52ZXN0aWdhciBkYXRvcy4KClVuIGNpdWRhZGFubyBwdWVkZSBjcmVhciB1bmEgYXBsaWNhY2nDs24gcGFyYSByZXNvbHZlciB1biBwcm9ibGVtYSBkZSBzdSBjb211bmlkYWQuCgpMYSBhbGZhYmV0aXphY2nDs24gZGlnaXRhbCBubyBidXNjYSBjb252ZXJ0aXIgYWwgaHVtYW5pc3RhIGVuIGluZ2VuaWVyby4KCkJ1c2NhIHBlcm1pdGlybGUgcGFydGljaXBhciBhY3RpdmFtZW50ZSBlbiBsYSBjb25zdHJ1Y2Npw7NuIGRlbCBtdW5kbyBkaWdpdGFsLgoKIyMgTMOtbWl0ZQoKQ29ub2NlciBlc3RhcyBoZXJyYW1pZW50YXMgbm8gY29udmllcnRlIGF1dG9tw6F0aWNhbWVudGUgYSB1bmEgcGVyc29uYSBlbiBkZXNhcnJvbGxhZG9yIHByb2Zlc2lvbmFsLgoKRXhpc3RlbiBjb25vY2ltaWVudG9zIHTDqWNuaWNvcyBtdWNobyBtw6FzIHByb2Z1bmRvczoKCi0gYXJxdWl0ZWN0dXJhIGRlIHNvZnR3YXJlOwotIHNlZ3VyaWRhZDsKLSByZWRlczsKLSBiYXNlcyBkZSBkYXRvczsKLSBzaXN0ZW1hcyBkaXN0cmlidWlkb3M7Ci0gcHJvZ3JhbWFjacOzbiBhdmFuemFkYTsKLSBpbmZyYWVzdHJ1Y3R1cmE7Ci0gaW5nZW5pZXLDrWEgZGUgc29mdHdhcmUuCgpFbCBvYmpldGl2byBkZSBlc3RlIGRvY3VtZW50byBlcyBkaWZlcmVudGUuCgpCdXNjYSBlbnRyZWdhciB1biBtYXBhIGluaWNpYWwgcGFyYSBxdWUgdW5hIHBlcnNvbmEgcHVlZGEgZW50cmFyIGVuIGVzZSB0ZXJyaXRvcmlvIHNpbiBxdWVkYXIgY29tcGxldGFtZW50ZSBkZXBlbmRpZW50ZSBkZSBlc3BlY2lhbGlzdGFzLgoKTGEgcHJvZnVuZGlkYWQgcHVlZGUgdmVuaXIgZGVzcHXDqXMuCgojIyBDb25leGlvbmVzCgpFc3RlIGRvY3VtZW50byBzZSByZWxhY2lvbmEgZGlyZWN0YW1lbnRlIGNvbiBvdHJvcyBjb25jZXB0b3MgZGUgQWxmYWJldGl6YWNpw7NuIERpZ2l0YWwgcGFyYSBodW1hbmlzdGFzOgoKLSAqKkludGVsaWdlbmNpYSBhcnRpZmljaWFsOiBxdcOpIGVzIHkgcXXDqSBubyBlczoqKiBjb21wcmVuZGVyIHF1w6kgcHVlZGUgaGFjZXIgdW5hIElBIHBlcm1pdGUgdXRpbGl6YXJsYSBjb21vIGhlcnJhbWllbnRhIGRlIGFwcmVuZGl6YWplIHkgZGVzYXJyb2xsbyBzaW4gYXRyaWJ1aXJsZSBjYXBhY2lkYWRlcyBxdWUgbm8gcG9zZWUuCi0gKipQZW5zYXIgY29uIElBIHNpbiBkZWphciBxdWUgbGEgSUEgcGllbnNlIHBvciB0aToqKiB1dGlsaXphciB1bmEgaGVycmFtaWVudGEgaW1wbGljYSBjb25zZXJ2YXIgZWwgY3JpdGVyaW8gc29icmUgc3VzIHN1cHVlc3RvcywgbMOtbWl0ZXMsIGNvc3RvcyB5IGNvbnNlY3VlbmNpYXMuCi0gKipDcmVhciBjb24gSUE6IGRlbCB0ZXh0byBhbCBwcm95ZWN0bzoqKiBsYXMgaGVycmFtaWVudGFzIGRlIGVzdGUgZG9jdW1lbnRvIHNvbiBlbCBlbnRvcm5vIGRvbmRlIHVuYSBpZGVhIHNlIGNvbnZpZXJ0ZSBlbiB1biBzaXN0ZW1hLgotICoqRGVzYXJyb2xsbyBjb24gdW4gZXF1aXBvIGRlIGludGVsaWdlbmNpYXMgYXJ0aWZpY2lhbGVzOioqIGxvcyByb2xlcyB5IGNvbnRyYXRvcyBxdWUgcGVybWl0ZW4gcXVlIHZhcmlhcyBJQSBjb25zdHJ1eWFuIHVuIHNpc3RlbWEgdXNhbmRvIGVzdGFzIGhlcnJhbWllbnRhcy4KLSAqKkNyZWFyIHR1IHByaW1lciBwcm95ZWN0byBjb24gaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWw6KiogbGEgcHJpbWVyYSBhcGxpY2FjacOzbiBwcsOhY3RpY2EgZGUgZXN0ZSBtYXBhIGRlIGhlcnJhbWllbnRhcy4KCiMjIFBhcmEgcmVjb3JkYXIKCkxhcyBoZXJyYW1pZW50YXMgZGUgZGVzYXJyb2xsbyBubyBzb24gc29sYW1lbnRlIGluc3RydW1lbnRvcyB0w6ljbmljb3MuCgpTb24gZm9ybWFzIGRlIHJlbGFjaW9uYXJub3MgY29uIGxvcyBzaXN0ZW1hcyBkaWdpdGFsZXMuCgpMYSB0ZXJtaW5hbCBub3MgcGVybWl0ZSBkYXIgaW5zdHJ1Y2Npb25lcy4KCkxvcyBhcmNoaXZvcyBub3MgcGVybWl0ZW4gY29uc3RydWlyLgoKR2l0IG5vcyBwZXJtaXRlIGNvbnNlcnZhciBsYSBoaXN0b3JpYS4KCkdpdEh1YiBub3MgcGVybWl0ZSBjb21wYXJ0aXIgeSBjb2xhYm9yYXIuCgpMb3Mgc2Vydmlkb3JlcyBwZXJtaXRlbiBlamVjdXRhciBudWVzdHJvcyBwcm95ZWN0b3MuCgpSZW5kZXIgcGVybWl0ZSBkZXNwbGVnYXJsb3MuCgpMYXMgQ0xJIHBlcm1pdGVuIGNvbnRyb2xhciBzZXJ2aWNpb3MgbWVkaWFudGUgaW5zdHJ1Y2Npb25lcy4KCkxhcyBudWJlcyBwZXJtaXRlbiB1dGlsaXphciBpbmZyYWVzdHJ1Y3R1cmEgcXVlIG5vIHBvc2VlbW9zIGbDrXNpY2FtZW50ZS4KCkxhIGludGVsaWdlbmNpYSBhcnRpZmljaWFsIHB1ZWRlIGFjb21wYcOxYXIgbnVlc3RybyBwcm9jZXNvIGRlIGFwcmVuZGl6YWplIHkgY29uc3RydWNjacOzbi4KClBlcm8gbmluZ3VuYSBoZXJyYW1pZW50YSByZWVtcGxhemEgY29tcGxldGFtZW50ZSBsYSBjb21wcmVuc2nDs24uCgpMYSBpZGVhIGZ1bmRhbWVudGFsIHB1ZWRlIHJlc3VtaXJzZSBhc8OtOgoKTm8gbmVjZXNpdGFzIGFwcmVuZGVyIHRvZG8gc29icmUgdGVjbm9sb2fDrWEgcGFyYSBjb21lbnphciBhIGNvbnN0cnVpciBjb24gZWxsYS4gTmVjZXNpdGFzIGFwcmVuZGVyIGxvIHN1ZmljaWVudGUgcGFyYSBkYXIgZWwgc2lndWllbnRlIHBhc28uCgpZIGVudG9uY2VzIGFwYXJlY2UgYWxnbyBxdWUgYWwgcHJpbmNpcGlvIHBhcmVjZSBjYXNpIGltcGVyY2VwdGlibGUuCgotIEFwcmVuZGVzIHVuIGNvbWFuZG8uCi0gRGVzcHXDqXMgb3Ryby4KLSBBcHJlbmRlcyBhIGVuY29udHJhciB1biBhcmNoaXZvLgotIEFwcmVuZGVzIGEgbGVlciB1biBlcnJvci4KLSBBcHJlbmRlcyBhIG1vZGlmaWNhciB1bmEgbMOtbmVhLgotIEFwcmVuZGVzIGEgc3ViaXIgdW4gcHJveWVjdG8uCi0gQXByZW5kZXMgYSBkZXNwbGVnYXJsby4KLSBBcHJlbmRlcyBhIHByZWd1bnRhciBtZWpvci4KClksIG1pZW50cmFzIGNyZcOtYXMgcXVlIHNpbXBsZW1lbnRlIGVzdGFiYXMgYXByZW5kaWVuZG8gaGVycmFtaWVudGFzLCBlc3RhYmFzIGFwcmVuZGllbmRvIGFsZ28gbXVjaG8gbcOhcyBpbXBvcnRhbnRlOgoKY8OzbW8gY29uc3RydWlyLgo="

# ======================= PROGRAMA =======================
import shutil, sys, base64
BACKUP = '.backup_herramientas'
DOC_FILE = 'herramientas-de-desarrollo.md'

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
    print('No se cambio nada. Para aplicar:  python3 instalar_herramientas.py --aplicar')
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
    print('Listo. Copia de seguridad en %s/ (deshacer: python3 instalar_herramientas.py --undo).' % BACKUP)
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

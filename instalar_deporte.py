#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
instalar_deporte.py - Revisa "Deporte, Voluntad Colectiva y Geopolitica" y lo divide en partes de ~5 min.

  python3 instalar_deporte.py --plan      muestra que haria (no cambia nada)
  python3 instalar_deporte.py --aplicar   aplica (copia de seguridad en .backup_deporte/)
  python3 instalar_deporte.py --undo      deshace todo

Quita las acusaciones sin fuente sobre lideres de EE. UU. y las reemplaza por tres hechos documentados (con enlaces),
agrega la distincion entre educacion formal y educacion civica, antecedentes (tregua olimpica, diplomacia del ping-pong,
Guerra del Futbol), objeciones y limites, nota de "ensayo de opinion", Conexiones y Fuentes. Alinea biblioteca y carpeta
del archivo con el arbol. Renumera y actualiza el arbol y los avisos "Viene de / Continua en".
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

DOC_B64 = "IyBEZXBvcnRlLCBWb2x1bnRhZCBDb2xlY3RpdmEgeSBHZW9wb2zDrXRpY2EKCj4gKipFbnNheW8gZGUgb3BpbmnDs24uKiogRXN0ZSB0ZXh0byBwbGFudGVhIHVuYSBoaXDDs3Rlc2lzIGRlIHRyYWJham8sIG5vIHVuIGhlY2hvIGVzdGFibGVjaWRvLiBMb3MgZGF0b3MgaGlzdMOzcmljb3MgeSBqdXLDrWRpY29zIHF1ZSBjaXRhIHRpZW5lbiBmdWVudGUgYWwgZmluYWw7IGxhIHByb3B1ZXN0YSBjZW50cmFsIGVzIHVuYSBpZGVhIHBhcmEgZGlzY3V0aXIsIGNvbiBzdXMgb2JqZWNpb25lcyBlbiBsYSBzZWNjacOzbiBjb3JyZXNwb25kaWVudGUuCgojIyBQcmVndW50YSBjZW50cmFsCgpTaSB1bmEgc29jaWVkYWQgbG9ncmFyYSBjb25zdHJ1aXIgaW5zdGl0dWNpb25lcyBjYXBhY2VzIGRlIGV4cHJlc2FyIGxhIHZvbHVudGFkIHJlYWwgZGUgc3VzIGNpdWRhZGFub3Mgc29icmUgbGFzIGRlY2lzaW9uZXMgZGUgdmlkYSBvIG11ZXJ0ZSwgwr9xdcOpIG9jdXJyaXLDrWEgY29uIGxhIGd1ZXJyYSB5IGPDs21vIHNlIHJlY29uZmlndXJhcsOtYW4gbGFzIGRpc3B1dGFzIGdlb3BvbMOtdGljYXMgYSB0cmF2w6lzIGRlIG51ZXZhcyBmb3JtYXMgZGUgY29tcGV0ZW5jaWEgeSBuZWdvY2lhY2nDs24/CgojIyBFbCBwcm9ibGVtYSBkZSBhZ2VuY2lhIHkgbGEgZXZpZGVuY2lhIGhpc3TDs3JpY2EKCkV4aXN0ZSB1bmEgcGFyYWRvamEgcmVjdXJyZW50ZSBlbiBsYSBoaXN0b3JpYTogcXVpZW5lcyBwYWdhbiBlbCBjb3N0byBkZSB1bmEgZ3VlcnJhIG5vIHNvbiBxdWllbmVzIGxhIGRlY2lkZW4uIFF1aWVuZXMgdG9tYW4gbGEgZGVjaXNpw7NuIGRlIGRlY2xhcmFyIHVuIGNvbmZsaWN0byBubyBzb24gbG9zIG1pc21vcyBxdWUgZW52w61hbiBhIHN1cyBoaWpvcyBhbCBmcmVudGUgZGUgYmF0YWxsYS4gRXNvIGVzIHVuIHByb2JsZW1hIGRlIGFnZW5jaWE6IHVuYSBkaXN0YW5jaWEgZW50cmUgcXVpZW4gZGVjaWRlIHkgcXVpZW4gc29wb3J0YSBsYXMgY29uc2VjdWVuY2lhcy4KCkVzdGEgZGVzY29uZXhpw7NuIG5vIG9jdXJyZSDDum5pY2FtZW50ZSBlbiBzb2NpZWRhZGVzIGF0cmFzYWRhcyBvIHNpbiBlZHVjYWNpw7NuLiBMYSBoaXN0b3JpYSBtdWVzdHJhIHF1ZSBuaSBlbCBkZXNhcnJvbGxvIHRlY25vbMOzZ2ljbyBuaSBsYSBzb2Zpc3RpY2FjacOzbiBhY2Fkw6ltaWNhIHByb3RlZ2VuIHBvciBzw60gc29sb3MgYSB1bmEgbmFjacOzbiBkZSBsb3MgYWJ1c29zIGRlIHBvZGVyIG8gZGVsIGNhcHJpY2hvIGRlIHN1IGdvYmVybmFudGU6CgoqKkxhIEFsZW1hbmlhIGRlIGVudHJlZ3VlcnJhczoqKiBQb3Nlw61hIHVuYSBkZSBsYXMgdHJhZGljaW9uZXMgZmlsb3PDs2ZpY2FzLCBjaWVudMOtZmljYXMgeSBhcnTDrXN0aWNhcyBtw6FzIGF2YW56YWRhcyBkZWwgbXVuZG8uIFNpbiBlbWJhcmdvLCBzdSBlc3RydWN0dXJhIHBvbMOtdGljYSBwZXJtaXRpw7MgcXVlIGVsIHBvZGVyIHNlIGNvbmNlbnRyYXJhIHkgcXVlIHNlIG1vdmlsaXphcmFuIGxhIGlkZW50aWRhZCBuYWNpb25hbCB5IGVsIG1pZWRvIHBhcmEgY29udmVydGlyIGEgbGEgc29jaWVkYWQgZW4gaW5zdHJ1bWVudG8gZGUgcGVyc2VjdWNpw7NuIHkgZ3VlcnJhLgoKKipFc3RhZG9zIFVuaWRvcyBjb250ZW1wb3LDoW5lbzoqKiBFcyBlbCBob2dhciBkZSBhbGd1bmFzIGRlIGxhcyBtZWpvcmVzIHVuaXZlcnNpZGFkZXMgZGVsIHBsYW5ldGEgeSBkZSBwb2xvcyBkZSBpbm5vdmFjacOzbiBjb21vIFNpbGljb24gVmFsbGV5LCBsw61kZXJlcyBlbiB0ZWNub2xvZ8OtYXMgZGUgdmFuZ3VhcmRpYSBjb21vIGxhIGludGVsaWdlbmNpYSBhcnRpZmljaWFsLiBZIGVzIHRhbWJpw6luIHVuIHNpc3RlbWEgY29uIGNvbnRyYXBlc29zIHJlYWxlcyBxdWUgaG95IHNlIHBvbmVuIGEgcHJ1ZWJhIGVuIHpvbmFzIGdyaXNlcywgZXMgZGVjaXIsIGVuIGFzdW50b3MgZG9uZGUgbG9zIGzDrW1pdGVzIGRlbCBwb2RlciBwcmVzaWRlbmNpYWwgc2UgZGlzY3V0ZW4geSBzZSByZXN1ZWx2ZW4gYW50ZSBsb3MgdHJpYnVuYWxlcyB5IGVsIENvbmdyZXNvLiBBIGRpY2llbWJyZSBkZSAyMDI2LCB0cmVzIGVqZW1wbG9zIGRvY3VtZW50YWRvczoKCi0gKipBcmFuY2VsZXMgcG9yIGRlY3JldG8gZGUgZW1lcmdlbmNpYS4qKiBFbCAyMCBkZSBmZWJyZXJvIGRlIDIwMjYgbGEgQ29ydGUgU3VwcmVtYSByZXNvbHZpw7MgcXVlIGxhIGxleSBkZSBlbWVyZ2VuY2lhcyBlY29uw7NtaWNhcyAoSUVFUEEpIG5vIGF1dG9yaXphIGFsIHByZXNpZGVudGUgYSBpbXBvbmVyIGFyYW5jZWxlcywgeSBkZWrDsyBzaW4gYmFzZSBsZWdhbCBsb3MgYXJhbmNlbGVzIGdlbmVyYWxlcyBkZWwgcHJlc2lkZW50ZSBUcnVtcC4gU3UgcHJlc2lkZW50ZSwgSm9obiBSb2JlcnRzLCBlc2NyaWJpw7MgcXVlIMKraGFzdGEgYWhvcmEgbmluZ8O6biBwcmVzaWRlbnRlIGhhYsOtYSBsZcOtZG8gbGEgSUVFUEEgY29tbyB1bmEgZnVlbnRlIGRlIGVzZSBwb2RlcsK7LgotICoqR3VlcnJhIHNpbiBhdXRvcml6YWNpw7NuIHByZXZpYSBkZWwgQ29uZ3Jlc28uKiogRWwgMjggZGUgZmVicmVybyBkZSAyMDI2IEVzdGFkb3MgVW5pZG9zIGF0YWPDsyBJcsOhbiBzaW4gYXByb2JhY2nDs24gcHJldmlhIGRlbCBDb25ncmVzby4gSnVyaXN0YXMgc2XDsWFsYW4gcXVlIGxhIHRlc2lzIGxlZ2FsIGRlbCBFamVjdXRpdm8gc2lndWUgdW5hIHByw6FjdGljYSBkZSBwcmVzaWRlbnRlcyBkZSBhbWJvcyBwYXJ0aWRvcywgcGVybyBlbCBhbGNhbmNlIGRlIGxhIExleSBkZSBQb2RlcmVzIGRlIEd1ZXJyYSBkZSAxOTczIHkgc3UgbMOtbWl0ZSBkZSA2MCBkw61hcyB2b2x2acOzIGEgc2VyIG9iamV0byBkZSB1biBkZWJhdGUgaW50ZW5zby4KLSAqKlZvbHVtZW4gZGUgZGVjaXNpb25lcyB5IGxpdGlnaW9zLioqIERlc2RlIGxhIGFzdW5jacOzbiBlbiBlbmVybyBkZSAyMDI1IGhhc3RhIGRpY2llbWJyZSBkZSBlc2UgYcOxbyBzZSBmaXJtYXJvbiAyMjUgw7NyZGVuZXMgZWplY3V0aXZhcyB5IHNlIGRlY2xhcmFyb24gMTAgbnVldmFzIGVtZXJnZW5jaWFzIG5hY2lvbmFsZXMsIGxvIHF1ZSBnZW5lcsOzIGNlcmNhIGRlIDYwMCBkZXNhZsOtb3MganVkaWNpYWxlcy4KCk5hZGEgZGUgZXN0byBlcyB1bmEgY29uZGVuYSBhIHVuYSBwZXJzb25hOiBlcyB1biBoZWNobyBkZSBkaXNlw7FvIGluc3RpdHVjaW9uYWwuIEN1YW5kbyBsb3MgbMOtbWl0ZXMgZGUgdW4gcG9kZXIgc2UgcmVzdWVsdmVuIGNhc28gYSBjYXNvLCBlbiBsb3MgdHJpYnVuYWxlcyB5IGNvbiBhw7FvcyBkZSByZXRyYXNvLCBsYSBzb2NpZWRhZCBxdWVkYSBlbiBwYXJ0ZSBhIG1lcmNlZCBkZWwgY3JpdGVyaW8gZGUgcXVpZW4gZ29iaWVybmEgZW4gY2FkYSBtb21lbnRvLiBMbyBtaXNtbyB2YWxlLCBjb24gb3RyYXMgZm9ybWFzLCBwYXJhIGN1YWxxdWllciBkZW1vY3JhY2lhIHJlcHJlc2VudGF0aXZhLgoKIyMgRWR1Y2FjacOzbiBmb3JtYWwgeSBlZHVjYWNpw7NuIGPDrXZpY2E6IGRvcyBvYmpldG9zIGRlIGVzdHVkaW8gZGlzdGludG9zCgpFbCBlamVtcGxvIGRlIEFsZW1hbmlhIHkgZWwgZGUgRXN0YWRvcyBVbmlkb3MgY29uZHVjZW4gYSB1bmEgZGlzdGluY2nDs24gcXVlIGVzdGEgQWNhZGVtaWEgY29uc2lkZXJhIGNlbnRyYWw6ICoqbGEgZWR1Y2FjacOzbiBmb3JtYWwgeSBsYSBlZHVjYWNpw7NuIGPDrXZpY2Egbm8gc29uIGxvIG1pc21vLCB5IG5vIHNlIHJlZW1wbGF6YW4gdW5hIGEgbGEgb3RyYS4qKgoKLSAqKkxhIGVkdWNhY2nDs24gZm9ybWFsKiogdHJhbnNtaXRlIGNvbm9jaW1pZW50b3MgeSBjb21wZXRlbmNpYXM6IGNpZW5jaWFzLCB0w6ljbmljYXMsIGxlbmd1YXMsIHByb2Zlc2lvbmVzLiBTZSBtaWRlIGVuIHTDrXR1bG9zLCBub3RhcyB5IGRlc3RyZXphcy4gVW5hIHNvY2llZGFkIHB1ZWRlIHRlbmVyIHVuIG5pdmVsIGZvcm1hbCBhbHTDrXNpbW8uCi0gKipMYSBlZHVjYWNpw7NuIGPDrXZpY2EqKiBmb3JtYSBlbCBjcml0ZXJpbyBwYXJhIGp1emdhciBlbCBwb2RlcjogZW50ZW5kZXIgY8OzbW8gZnVuY2lvbmFuIGxhcyBpbnN0aXR1Y2lvbmVzLCBkZWxpYmVyYXIgY29uIHF1aWVuIHBpZW5zYSBkaXN0aW50bywgZXhpZ2lyIGN1ZW50YXMgYSBsb3MgcmVwcmVzZW50YW50ZXMgeSBkaXN0aW5ndWlyIHVuYSBpbmZvcm1hY2nDs24gZmlhYmxlIGRlIHVuYSBtYW5pcHVsYWNpw7NuLiBTZSBtaWRlIGVuIGNvbmR1Y3RhcyBjb2xlY3RpdmFzLCBubyBlbiBkaXBsb21hcy4KClNvbiBvYmpldG9zIGRlIGVzdHVkaW8gZGlzdGludG9zIHBvcnF1ZSB0aWVuZW4gY29udGVuaWRvcywgbcOpdG9kb3MgeSByZXN1bHRhZG9zIGRpc3RpbnRvcy4gU2UgcHVlZGUgc2VyIHVuIGV4Y2VsZW50ZSBpbmdlbmllcm8geSBubyBzYWJlciBjdWVzdGlvbmFyIHVuYSBvcmRlbiBpbmp1c3RhOyB5IHNlIHB1ZWRlIHRlbmVyIHBvY2EgZXNjb2xhcmlkYWQgZm9ybWFsIHkgbXVjaGEgY3VsdHVyYSBjw612aWNhLiBFc3RvIHNlIGFwbGljYSB0YW1iacOpbiBhIGxhIGludGVsaWdlbmNpYSBhcnRpZmljaWFsOiBkb21pbmFyIGxhIHTDqWNuaWNhIG5vIGJhc3RhIHBhcmEgZGVjaWRpciBjb24ganVpY2lvIHF1w6kgaGFjZXIgY29uIGVsbGEuCgpMYSBoaXDDs3Rlc2lzIGRlIGVzdGUgZW5zYXlvIGRlcGVuZGUgZGUgZXNhIGRpZmVyZW5jaWEuIFNpIGxhIGRlY2lzacOzbiBkZSBpciBhIGxhIGd1ZXJyYSBkZXBlbmRpZXJhIGRlIHVuIGp1aWNpbyBpbmZvcm1hZG8geSBkaXJlY3RvIGRlIGxhIGNpdWRhZGFuw61hLCBsYSBzb2NpZWRhZCBwb2Ryw61hIHNlciBtdWNobyBtw6FzIHBydWRlbnRlIHF1ZSBzdXMgw6lsaXRlcywgcGVybyBzb2xvIHNpIGVzZSBqdWljaW8gc2UgZm9ybWEuIE5vIG9jdXJyZSBkZSBmb3JtYSBhdXRvbcOhdGljYTogZW4gbWFyem8gZGUgMjAwMywgZWwgNzYgJSBkZSBsb3MgZXN0YWRvdW5pZGVuc2VzIGFwcm9iYWJhIGxhIGludmFzacOzbiBkZSBJcmFrLCBzZWfDum4gR2FsbHVwOyBlbiBhYnJpbCBkZSAyMDA4IGVsIDYzICUgZGVjw61hIHF1ZSBoYWLDrWEgc2lkbyB1biBlcnJvci4gTGEgdm9sdW50YWQgcG9wdWxhciBwdWVkZSBzZXIgYXJyYXN0cmFkYSBwb3IgZWwgbWllZG8sIHBvciBsYSBpbmZvcm1hY2nDs24gaW5jb21wbGV0YSBvIHBvciBlbCBlbnR1c2lhc21vIGRlbCBtb21lbnRvLiBQb3IgZXNvIGxhIGZvcm1hY2nDs24gY8OtdmljYSBubyBlcyB1biBhZG9ybm8gZGUgbGEgcHJvcHVlc3RhOiBlcyBzdSBjb25kaWNpw7NuLgoKLS0tCgojIyBMYXMgZGlmZXJlbmNpYXMgbm8gZGVzYXBhcmVjZW46IExhIG5lY2VzaWRhZCBkZSBtaWNyby1uZWdvY2lhY2lvbmVzCgpTaSBsYSBkZW1vY3JhY2lhIHJlYWwgY2xhdXN1cmFyYSBsYSB2w61hIGLDqWxpY2EsIGxhcyB0ZW5zaW9uZXMgZW50cmUgbGFzIG5hY2lvbmVzIG5vIHNlIGVzZnVtYXLDrWFuLiBMYXMgZGlmZXJlbmNpYXMgdGVycml0b3JpYWxlcywgbG9zIGRlc2FjdWVyZG9zIGVjb27Ds21pY29zIHkgbGFzIHJpdmFsaWRhZGVzIGN1bHR1cmFsZXMgc2VndWlyw61hbiBleGlzdGllbmRvLgoKTG8gcXVlIGNhbWJpYXLDrWEgcmFkaWNhbG1lbnRlIGVzIGxhIG5hdHVyYWxlemEgZGUgbGEgZGlwbG9tYWNpYS4gQWwgZWxpbWluYXIgbGEgYW1lbmF6YSBkZSBsYSBkZXN0cnVjY2nDs24gbXV0dWEgbyBlbCBzb21ldGltaWVudG8gcG9yIGxhIGZ1ZXJ6YSwgbG9zIGNvbmZsaWN0b3MgZGVqYXLDrWFuIGRlIHBsYW50ZWFyc2UgYmFqbyBlc3F1ZW1hcyByw61naWRvcyBkZSDCq3RvZG8gbyBuYWRhwrsgeSBkYXLDrWFuIHBhc28gYSB6b25hcyBncmlzZXMgZGUgbmVnb2NpYWNpw7NuIGRpbsOhbWljYS4KCkVuIGx1Z2FyIGRlIGV4aWdpciByZW51bmNpYXMgZGUgc29iZXJhbsOtYSBkZWZpbml0aXZhcyBvIGNvbmNlc2lvbmVzIGFic29sdXRhcyDigJRtZWNhbmlzbW9zIHF1ZSBzdWVsZW4gY29uZ2VsYXIgbG9zIGNvbmZsaWN0b3MgZHVyYW50ZSBkw6ljYWRhc+KAlCwgc2UgYWJyaXLDrWEgbGEgcG9zaWJpbGlkYWQgZGUgbWljcm8tbmVnb2NpYWNpb25lcyBpdGVyYXRpdmFzOgoKLSBBY3VlcmRvcyBkZSB1c3VmcnVjdG8gbyBhY2Nlc28gdGVtcG9yYWwgYSByZWN1cnNvcyB5IHRlcnJpdG9yaW9zLgotIENvbXBlbnNhY2lvbmVzIGVjb27Ds21pY2FzIG8gZW5lcmfDqXRpY2FzIGNvbmRpY2lvbmFkYXMgZW4gZWwgdGllbXBvLgotIEFwZXJ0dXJhIGRlIG1lc2FzIGRlIGRpw6Fsb2dvIHF1ZSBhbnRlcyBlcmFuIGltcGVuc2FibGVzIHBvcnF1ZSB1bmEgZGUgbGFzIHBhcnRlcyBzZSBuZWdhYmEgcm90dW5kYW1lbnRlIGEgY2VkZXIuCgpFc3RhcyBtaWNyby1uZWdvY2lhY2lvbmVzIG5vIGJ1c2NhbiByZXNvbHZlciBlbCBkZXNhY3VlcmRvIGhpc3TDs3JpY28gZGUgdW5hIHZleiB5IHBhcmEgc2llbXByZSwgc2lubyBtYW50ZW5lcmxvIGRlbnRybyBkZSB1biBmbHVqbyBjb250aW51byBkZSBhanVzdGVzIHJldmlzYWJsZXMsIGRpbsOhbWljb3MgeSBubyB2aW9sZW50b3MuCgotLS0KCiMjIEVsIGRlcG9ydGUgY29tbyBzaXN0ZW1hIG11bHRpZGlzY2lwbGluYXJpbyB5IG1vbmVkYSBkZSBuZWdvY2lhY2nDs24KCkVzIHZpdGFsIGFjbGFyYXIgcXVlIGVzdGEgcHJvcHVlc3RhIG5vIHN1Z2llcmUgcXVlIHVuIHNpbXBsZSBwYXJ0aWRvIGRlIGbDunRib2wgdmF5YSBhIHJlc29sdmVyIHVuIGxpdGlnaW8gZnJvbnRlcml6byBzZWN1bGFyLiBFbCBkZXBvcnRlIGRlYmUgZW50ZW5kZXJzZSBjb21vIHVuIHNpc3RlbWEgYXJ0aWN1bGFkbyBkZSBjb21wZXRlbmNpYXMgbXVsdGlkaXNjaXBsaW5hcmlhcyBxdWUgZnVuY2lvbmEgY29tbyB1bmEgbW9uZWRhIGRlIG5lZ29jaWFjacOzbiBjb250aW51YSBlbiBlbCB0aWVtcG8uCgpObyBzZSB0cmF0YSBkZSB1biBldmVudG8gYWlzbGFkbyBjdXlvcyByZXN1bHRhZG9zIHF1ZWRlbiBncmFiYWRvcyBlbiBwaWVkcmEsIHNpbm8gZGUgdW5hIGFycXVpdGVjdHVyYSBkZSBlbmN1ZW50cm9zIHBlcmnDs2RpY29zIGVuIGRpdmVyc2FzIGRpc2NpcGxpbmFzIChkZXBvcnRlcyBkZSBlc3RyYXRlZ2lhLCByZXNpc3RlbmNpYSwgY29tYmF0ZSByZWdsYWRvIHkgdHJhYmFqbyBkZSBlcXVpcG8pLiBMYSBzdW1hdG9yaWEgeSBlbCByZW5kaW1pZW50byBlbiBlc3RvcyBjaXJjdWl0b3MgZGVwb3J0aXZvcyBvcGVyYW4gY29tbyB1biBhY3Rpdm8gZGlwbG9tw6F0aWNvOgoKLSAqKkNhdGFsaXphZG9yIGRpcGxvbcOhdGljbzoqKiBFbCByZXN1bHRhZG8gZW4gdW4gY2ljbG8gZGUgY29tcGV0ZW5jaWFzIG5vIG90b3JnYSBsYSBwcm9waWVkYWQgZGVmaW5pdGl2YSBkZSB1biB0ZXJyaXRvcmlvLCBzaW5vIHF1ZSBnZW5lcmEgZWwgY29tcHJvbWlzbyBpbnN0aXR1Y2lvbmFsIGRlIHNlbnRhcnNlIGEgbmVnb2NpYXIgbyByZXZpc2FyIHVuIGFjdWVyZG8gZW4gY3Vyc28uCi0gKipNb25lZGEgZGUgbmVnb2NpYWNpw7NuIGRpbsOhbWljYToqKiBVbiBpbmRpY2Fkb3IgZGVwb3J0aXZvIGZhdm9yYWJsZSBwdWVkZSBvdG9yZ2FyIGEgdW4gcGHDrXMgbGEgZ2VzdGnDs24gdGVtcG9yYWwgZGUgdW5hIHpvbmEgZnJhbmNhLCB0YXJpZmFzIHByZWZlcmVuY2lhbGVzIG8gZGVyZWNob3MgZGUgdHLDoW5zaXRvIGR1cmFudGUgdW4gcGVyaW9kbyBkZXRlcm1pbmFkby4gQ29uY2x1aWRvIGVsIHNpZ3VpZW50ZSBjaWNsbyBkZSBjb21wZXRlbmNpYXMsIGxhcyBjb25kaWNpb25lcyBzZSB2dWVsdmVuIGEgZXZhbHVhci4KLSAqKkFwZXJ0dXJhIGRlIGVzcGFjaW9zIGFudGVzIGNlcnJhZG9zOioqIFNpIGRvcyBuYWNpb25lcyBoYW4gZmlybWFkbyB1biBtYXJjbyByZWd1bGF0b3JpbyBkb25kZSBhY2VwdGFuIGVzdGEgY29tcGV0ZW5jaWEsIGVsIHRyaXVuZm8gZGVwb3J0aXZvIGFjdMO6YSBjb21vIGxhIGxsYXZlIHJlZ2xhbWVudGFyaWEgcXVlIGZ1ZXJ6YSBhIGxhIGNvbnRyYXBhcnRlIGEgYWJyaXIgZXNwYWNpb3MgZGUgZGnDoWxvZ28gcXVlIGFudGVzIGNvbnNpZGVyYWJhIGlubmVnb2NpYWJsZXMuCgpFbCBkZXBvcnRlIG9mcmVjZSBhc8OtIHVuIG1hcmNvIGRvbmRlIGVsIHByZXN0aWdpbywgZWwgb3JndWxsbyB5IGxhIHJpdmFsaWRhZCBuYWNpb25hbCBzZSBjYW5hbGl6YW4gYmFqbyByZWdsYXMgZXN0cmljdGFzLCBjb252aXJ0aWVuZG8gbGEgY29tcGV0ZW5jaWEgZW4gdW4gZmx1am8gaW5pbnRlcnJ1bXBpZG8gZGUgYWp1c3RlcyBwb2zDrXRpY29zIHkgZGlwbG9tw6F0aWNvcy4KCi0tLQoKIyMgUGVkYWdvZ8OtYSBjw612aWNhIHkgdmFsb3JlcyBwYXJhIGxhcyBuYWNpb25lcwoKRXN0YSB2aXNpw7NuIHRyYW5zZm9ybWEgdGFtYmnDqW4gbGEgZnVuY2nDs24gY3VsdHVyYWwgZGVsIGRlcG9ydGUgZGVudHJvIGRlIGNhZGEgcGHDrXMuIExhIGZvcm1hY2nDs24gZGVwb3J0aXZhIGRlamEgZGUgc2VyIMO6bmljYW1lbnRlIHVuIGVzcGVjdMOhY3VsbyBjb21lcmNpYWwgeSBzZSBjb252aWVydGUgZW4gdW5hIHBlZGFnb2fDrWEgZGUgY3VsdHVyYSBjw612aWNhIHkgZ2VvcG9sw610aWNhOgoKLSAqKlBlbnNhbWllbnRvIGVzdHJhdMOpZ2ljbyB5IHNpc3TDqW1pY286KiogRGlzY2lwbGluYXMgY29tbyBlbCBhamVkcmV6IG8gZWwgR28gZWplcmNpdGFuIGxhIGFudGljaXBhY2nDs24geSBsYSBldmFsdWFjacOzbiBkZSBjb25zZWN1ZW5jaWFzIGEgbGFyZ28gcGxhem8uCi0gKipDb29yZGluYWNpw7NuIHkgY29uZmlhbnphIGNvbGVjdGl2YToqKiBMb3MgZGVwb3J0ZXMgZGUgZXF1aXBvIGVudHJlbmFuIGxhIGRpdmlzacOzbiBkZWwgdHJhYmFqbywgbGEgZGlzY2lwbGluYSB5IGVsIGFsaW5lYW1pZW50byBhbHJlZGVkb3IgZGUgdW4gcHJvcMOzc2l0byBjb23Dum4uCi0gKipBdXRvY29udHJvbCB5IGNvbmZsaWN0byByZWdsYWRvOioqIExhcyBhcnRlcyBtYXJjaWFsZXMgeSBsb3MgZGVwb3J0ZXMgZGUgY29tYmF0ZSBlbnNlw7FhbiBhIGNvbmZyb250YXIgZGlyZWN0YW1lbnRlIGFsIGFkdmVyc2FyaW8gZGVudHJvIGRlIHVuIG1hcmNvIMOpdGljbyBxdWUgcHJvaMOtYmUgZXhwbMOtY2l0YW1lbnRlIHN1IGRlc3RydWNjacOzbi4KCkxhcyBuYWNpb25lcyBlbnRyZW5hcsOtYW4gYSBzdXMgYXRsZXRhcyBubyBzb2xvIHBhcmEgbGEgb2J0ZW5jacOzbiBkZSBtZWRhbGxhcywgc2lubyBjb21vIHJlcHJlc2VudGFudGVzIGRlIHVuYSBkaXNjaXBsaW5hIGPDrXZpY2EgY2FwYXogZGUgc29zdGVuZXIgZWwgcHJlc3RpZ2lvIHkgbGEgY2FwYWNpZGFkIG5lZ29jaWFkb3JhIGRlIHN1IHNvY2llZGFkIGFudGUgZWwgbXVuZG8uIEFxdcOtIGxhIGVkdWNhY2nDs24gY8OtdmljYSBzZSBhcHJlbmRlIGhhY2llbmRvOiBlbCBkZXBvcnRlIGVzIHVuIGVzcGFjaW8gZG9uZGUgc2UgcHJhY3RpY2FuIGxhcyByZWdsYXMsIGVsIHJlc3BldG8gYWwgcml2YWwgeSBsYSBhY2VwdGFjacOzbiBkZWwgcmVzdWx0YWRvLCB0cmVzIGjDoWJpdG9zIHF1ZSBsYSBlZHVjYWNpw7NuIGZvcm1hbCBubyBnYXJhbnRpemEgcG9yIHPDrSBzb2xhLgoKLS0tCgojIyBBbnRlY2VkZW50ZXM6IGxvIHF1ZSB5YSBleGlzdGUKCkxhIGlkZWEgbm8gcGFydGUgZGUgY2Vyby4gSGF5IHByZWNlZGVudGVzIHJlYWxlcywgZGUgcmVzdWx0YWRvcyBtdXkgZGlzdGludG9zOgoKLSAqKkxhIHRyZWd1YSBvbMOtbXBpY2EuKiogRW4gbGEgYW50aWd1YSBHcmVjaWEsIGxhICpla2VjaGVpcmlhKiBnYXJhbnRpemFiYSB1biBwYXNvIHNlZ3VybyBhIGF0bGV0YXMgeSBlc3BlY3RhZG9yZXMgZGUgbG9zIEp1ZWdvcy4gRW4gMTk5MyBsYSBBc2FtYmxlYSBHZW5lcmFsIGRlIGxhIE9OVSBpbnN0w7MgYSBzdXMgbWllbWJyb3MgYSByZXNwZXRhcmxhLCBkZXNkZSBzaWV0ZSBkw61hcyBhbnRlcyBkZSBsYSBhcGVydHVyYSBoYXN0YSBzaWV0ZSBkw61hcyBkZXNwdcOpcyBkZWwgY2llcnJlIGRlIGNhZGEgSnVlZ28gT2zDrW1waWNvLCB5IGRlc2RlIGVudG9uY2VzIGxvIHJlcGl0ZSBhbnRlcyBkZSBjYWRhIGVkaWNpw7NuOyBsYSDDumx0aW1hIHJlc29sdWNpw7NuLCBwYXJhIE1pbGFubyBDb3J0aW5hIDIwMjYsIHNlIGFwcm9iw7MgcG9yIGNvbnNlbnNvIGVuIG5vdmllbWJyZSBkZSAyMDI1LiBFcyB1biBsbGFtYWRvIHNpbWLDs2xpY28sIG5vIHVuYSBvYmxpZ2FjacOzbiBxdWUgYWxndWllbiBwdWVkYSBoYWNlciBjdW1wbGlyLgotICoqTGEgZGlwbG9tYWNpYSBkZWwgcGluZy1wb25nLioqIEVuIGFicmlsIGRlIDE5NzEsIHRyYXMgZWwgTXVuZGlhbCBkZSB0ZW5pcyBkZSBtZXNhIGRlIE5hZ295YSwgQ2hpbmEgaW52aXTDsyBhbCBlcXVpcG8gZXN0YWRvdW5pZGVuc2UgYSB2aXNpdGFyIGVsIHBhw61zLiBGdWUgdW5hIGRlIGxhcyBwcmltZXJhcyBzZcOxYWxlcyBww7pibGljYXMgZGVsIGFjZXJjYW1pZW50byBxdWUgbGxldsOzIGEgbGEgdmlzaXRhIGRlbCBwcmVzaWRlbnRlIE5peG9uIGEgUGVrw61uIGVuIGZlYnJlcm8gZGUgMTk3Mi4gTXVlc3RyYSBxdWUgdW4gaW50ZXJjYW1iaW8gZGVwb3J0aXZvIHB1ZWRlIGFicmlyIHVuYSBwdWVydGEgcXVlIGxhIHBvbMOtdGljYSBubyBsb2dyYWJhIGFicmlyLCBwZXJvIG5vIHF1ZSBwdWVkYSBkZWNpZGlyIHVuIGxpdGlnaW8uCi0gKipMYSDCq0d1ZXJyYSBkZWwgRsO6dGJvbMK7ICgxOTY5KS4qKiBFbCBjb25mbGljdG8gYXJtYWRvIGVudHJlIEVsIFNhbHZhZG9yIHkgSG9uZHVyYXMgY29pbmNpZGnDsyBjb24gZGlzdHVyYmlvcyBlbiBsYXMgZWxpbWluYXRvcmlhcyBkZWwgTXVuZGlhbCBkZSAxOTcwLiBQZXJvIHN1cyBjYXVzYXMgZGUgZm9uZG8gZXJhbiBvdHJhczogbGEgcmVmb3JtYSBhZ3JhcmlhIGVuIEhvbmR1cmFzIHkgbGEgcHJlc2nDs24gbWlncmF0b3JpYSB5IGRlbW9ncsOhZmljYSBlbiBFbCBTYWx2YWRvci4gRXMgbGEgYWR2ZXJ0ZW5jaWEgbcOhcyBjbGFyYTogbGEgcml2YWxpZGFkIGRlcG9ydGl2YSBwdWVkZSBpbmZsYW1hciB1biBjb25mbGljdG8gcXVlIHlhIGV4aXN0ZSBlbiBsdWdhciBkZSBjYW5hbGl6YXJsby4KCiMjIE9iamVjaW9uZXMgeSBsw61taXRlcyBkZSBsYSBwcm9wdWVzdGEKClVuYSBwcm9wdWVzdGEgZGUgZXN0ZSB0aXBvIGRlYmUgZW5mcmVudGFyIHN1cyBwcmVndW50YXMgbcOhcyBkaWbDrWNpbGVzOgoKMS4gKirCv1F1acOpbiBoYWNlIGN1bXBsaXIgZWwgcmVzdWx0YWRvPyoqIFVuIGFjdWVyZG8gZGVwb3J0aXZvIGVudHJlIEVzdGFkb3Mgc29sbyBmdW5jaW9uYSBzaSBhbWJvcyBhY2VwdGFuIHJlc3BldGFybG8uIFNpbiB1biDDs3JnYW5vIGNvbiBsZWdpdGltaWRhZCwgbGEgcGFydGUgcXVlIHBpZXJkZSBwdWVkZSBkZXNjb25vY2VybG8uCjIuICoqwr9RdcOpIHBhc2EgY29uIGxhcyBhc2ltZXRyw61hcz8qKiBMb3MgcGHDrXNlcyByaWNvcyBpbnZpZXJ0ZW4gbcOhcyBlbiBkZXBvcnRlIGRlIGFsdG8gcmVuZGltaWVudG8uIEhhYnLDrWEgcXVlIGRpc2XDsWFyIGNhdGVnb3LDrWFzLCBkaXNjaXBsaW5hcyB5IGNvbXBlbnNhY2lvbmVzIHBhcmEgcXVlIGxhIGNvbXBldGVuY2lhIG5vIGNvbnNhZ3JlIGxhIHZlbnRhamEgcXVlIHlhIGV4aXN0ZS4KMy4gKirCv0PDs21vIGV2aXRhciBxdWUgZWwgZGVwb3J0ZSBzZWEgbGEgY2hpc3BhIHkgbm8gbGEgdsOhbHZ1bGE/KiogRWwgY2FzbyBkZSAxOTY5IGluZGljYSBxdWUgZWwgbWFyY28gZGUgcmVnbGFzLCBlbCBhcmJpdHJhamUgeSBsYSBlZHVjYWNpw7NuIGPDrXZpY2EgZGVsIHDDumJsaWNvIGltcG9ydGFuIHRhbnRvIGNvbW8gbGEgY29tcGV0ZW5jaWEgbWlzbWEuCjQuICoqwr9RdcOpIHNlIHBvbmUgZW4ganVlZ28/KiogTGFzIG1pY3JvLW5lZ29jaWFjaW9uZXMgZnVuY2lvbmFuIHBhcmEgcmVjdXJzb3MsIHRyw6Fuc2l0byBvIGFjY2VzbywgcGVybyBubyBwYXJhIGRlcmVjaG9zIGRlIGxhcyBwZXJzb25hcyBuaSBwYXJhIGxhIGludGVncmlkYWQgdGVycml0b3JpYWwuIEVzb3MgbMOtbWl0ZXMgdGVuZHLDrWFuIHF1ZSBzZXIgaW5hbW92aWJsZXMuCjUuICoqwr9QdWVkZSBsYSB2b2x1bnRhZCBwb3B1bGFyIGVxdWl2b2NhcnNlPyoqIFPDrSwgY29tbyBtdWVzdHJhbiBsYXMgZW5jdWVzdGFzIHNvYnJlIElyYWsuIExhIHByb3B1ZXN0YSBubyBzdXBvbmUgY2l1ZGFkYW5vcyBpbmZhbGlibGVzLCBzaW5vIGNpdWRhZGFub3MgZm9ybWFkb3MgeSBjb24gaW5mb3JtYWNpw7NuIHZlcmF6LgoKRXN0YXMgb2JqZWNpb25lcyBubyByZWZ1dGFuIGxhIGlkZWEsIHBlcm8gbGEgdWJpY2FuIGVuIHN1IGx1Z2FyOiB1bmEgaGlww7N0ZXNpcyBxdWUgbWVyZWNlIGRpc2XDsWFyc2UgeSBwcm9iYXJzZSBhIHBlcXVlw7FhIGVzY2FsYSAocG9yIGVqZW1wbG8sIGVudHJlIGNpdWRhZGVzIGhlcm1hbmFzLCByZWdpb25lcyBvIGluc3RpdHVjaW9uZXMpIGFudGVzIGRlIHBlbnNhciBlbiBkaXNwdXRhcyBlbnRyZSBFc3RhZG9zLgoKLS0tCgojIyBFbCBsw61taXRlIGRlIGxhIGVyYSByb2LDs3RpY2E6IFVuIGxsYW1hZG8gYSBsYSBjb3JkdXJhCgpFbCBkaWxlbWEgZGUgbnVlc3RybyB0aWVtcG8geWEgbm8gZXMgw7puaWNhbWVudGUgZXZpdGFyIGVsIGhvcnJvciBkZSBsYSBndWVycmEgdHJhZGljaW9uYWwuIExvcyBjb25mbGljdG9zIHJlY2llbnRlcyBtdWVzdHJhbiB1biB1c28gY3JlY2llbnRlIGRlIGRyb25lcywgZGUgc2lzdGVtYXMgcXVlIGF1dG9tYXRpemFuIGxhIHNlbGVjY2nDs24gZGUgb2JqZXRpdm9zIHkgZGUgYXJtYXMgY29uIGRpc3RpbnRvcyBncmFkb3MgZGUgYXV0b25vbcOtYS4KCkVuIGVzdGUgZXNjZW5hcmlvLCBsYSB2YWxlbnTDrWEsIGxhIHByZXBhcmFjacOzbiBmw61zaWNhLCBlbCBob25vciBvIGVsIGNvcmFqZSBpbmRpdmlkdWFsIHBlc2FuIG11Y2hvIG1lbm9zIHF1ZSBhbnRlcy4gTmluZ8O6biBlbnRyZW5hbWllbnRvIG1pbGl0YXIgbmkgbmluZ3VuYSBmdWVyemEgaHVtYW5hIGJhc3RhbiBwYXJhIGRlZmVuZGVyIGEgdW4gc29sZGFkbyBvIGEgdW4gY2l2aWwgY3VhbmRvIHVuYSBtw6FxdWluYSBvIHVuIHNvZnR3YXJlIGRldGVybWluYSBzdSBkZXN0aW5vIGRlc2RlIGtpbMOzbWV0cm9zIGRlIGRpc3RhbmNpYS4KCkxsZWdhZG9zIGEgZXN0ZSBwdW50bywgZWwgZGlsZW1hIGNpdmlsaXphdG9yaW8gZXMgc2VyaW86IG8gcGVybWl0aW1vcyBxdWUgbGEgcmVzb2x1Y2nDs24gZGUgbG9zIGRlc2FjdWVyZG9zIGh1bWFub3MgcXVlZGUgY2FkYSB2ZXogbcOhcyBlbiBtYW5vcyBkZSBsYSBhdXRvbWF0aXphY2nDs24gZGUgbGEgdmlvbGVuY2lhLCBvIGFzdW1pbW9zIGxhIHJlc3BvbnNhYmlsaWRhZCBkZSBjb25zdHJ1aXIgY2FuYWxlcyBkZSBjb21wZXRlbmNpYSBzaW1iw7NsaWNhIGRvbmRlIGxhIHZpZGEgaHVtYW5hIHNlYSBzYWdyYWRhLgoKPiDCq0VsIGRlc2Fmw61vIGRlIHVuYSBjaXZpbGl6YWNpw7NuIG1hZHVyYSBubyBlcyBlbGltaW5hciBsYXMgZGlmZXJlbmNpYXMsIHNpbm8gZGlzZcOxYXIgZSBpbnN0aXR1Y2lvbmFsaXphciBmb3JtYXMgZGUgY29tcGV0ZW5jaWEgZG9uZGUgZ2FuYXIgamFtw6FzIGV4aWphIGxhIGRlc3RydWNjacOzbiBkZWwgb3Ryby7CuwoKU2kgbGEgdm9sdW50YWQgY29sZWN0aXZhIGRlIGxvcyBwdWVibG9zIGxvZ3JhcmEgcHJldmFsZWNlciBwb3Igc29icmUgbG9zIGludGVyZXNlcyBkZSBzdXMgY8O6cHVsYXMsIHN1c3RpdHVpciBsYSBndWVycmEgcm9iw7N0aWNhIHBvciBlbCBkZXBvcnRlIHkgbGFzIG1pY3JvLW5lZ29jaWFjaW9uZXMgbm8gc2Vyw61hIHVuIHN1ZcOxbyBpbmdlbnVvLCBzaW5vIHVuYSBiYXJyZXJhIGRlIGNvcmR1cmEgcGFyYSBzZWd1aXIgc2llbmRvIGh1bWFub3MuCgotLS0KCiMjIENvbmV4aW9uZXMKCi0gKipWb2x1bnRhZCBjb2xlY3RpdmE6IHBlbnNhciBqdW50b3MgYXF1ZWxsbyBxdWUgbm9zIGltcG9ydGE6KiogbGEgYmFzZSBjb25jZXB0dWFsIGRlIGPDs21vIHVuYSBzb2NpZWRhZCBmb3JtYSB1biBqdWljaW8gY29tw7puLgotICoqTcOhcyBhbGzDoSBkZSB1bmEgcGVyc29uYSwgdW4gdm90bzoqKiBlbCBkaXNlw7FvIGluc3RpdHVjaW9uYWwgcXVlIGRhIG3DoXMgdm96IGEgbGEgY2l1ZGFkYW7DrWEgZW4gbGFzIGRlY2lzaW9uZXMgZGUgZm9uZG8uCi0gKipSZXkgRmlsw7Nzb2ZvOiB0dXRvciBjb2duaXRpdm8gcGFyYSBlbCBkZXNhcnJvbGxvIGRlbCBwZW5zYW1pZW50byBjcsOtdGljbzoqKiBsYSBoZXJyYW1pZW50YSBkZSBsYSBwbGF0YWZvcm1hIHBhcmEgZWplcmNpdGFyIGVsIGNyaXRlcmlvIGPDrXZpY28uCgojIyBGdWVudGVzCgotIENvcnRlIFN1cHJlbWEgZGUgRUUuIFVVLiwgKkxlYXJuaW5nIFJlc291cmNlcywgSW5jLiB2LiBUcnVtcCogKDIwIGRlIGZlYnJlcm8gZGUgMjAyNiksIHJlc3VtZW4gZGVsIFNlcnZpY2lvIGRlIEludmVzdGlnYWNpw7NuIGRlbCBDb25ncmVzbzogaHR0cHM6Ly93d3cuY29uZ3Jlc3MuZ292L2Nycy1wcm9kdWN0L0xTQjExMzk4Ci0gU0NPVFVTYmxvZywgwqtTdXByZW1lIENvdXJ0IHN0cmlrZXMgZG93biB0YXJpZmZzwrs6IGh0dHBzOi8vd3d3LnNjb3R1c2Jsb2cuY29tLzIwMjYvMDIvc3VwcmVtZS1jb3VydC1zdHJpa2VzLWRvd24tdGFyaWZmcy8KLSBMYXdmYXJlLCDCq0xhdyBhbmQgdGhlIElyYW4gV2FyLCBBZnRlciB0aGUgRmlyc3QgNjAgRGF5c8K7ICg4IGRlIG1heW8gZGUgMjAyNik6IGh0dHBzOi8vd3d3Lmxhd2ZhcmVtZWRpYS5vcmcvYXJ0aWNsZS9sYXctYW5kLXRoZS1pcmFuLXdhci0tYWZ0ZXItdGhlLWZpcnN0LTYwLWRheXMKLSBGb3ggTmV3cywgwqtUcnVtcCdzIElyYW4gc3RyaWtlcyBnZXQgbGVnYWwgY292ZXIgYXMgc2Nob2xhcnMgc2F5IEFydGljbGUgSUkgcGxheWJvb2sgc3BhbnMgT2JhbWEgZXJhIGFuZCBiZXlvbmTCuyAoMyBkZSBtYXJ6byBkZSAyMDI2KTogaHR0cHM6Ly93d3cuZm94bmV3cy5jb20vcG9saXRpY3MvdHJ1bXBzLWlyYW4tc3RyaWtlcy1nZXQtbGVnYWwtY292ZXItc2Nob2xhcnMtc2F5LWFydGljbGUtaWktcGxheWJvb2stc3BhbnMtb2JhbWEtZXJhLWJleW9uZAotIENhbWJyaWRnZSBVbml2ZXJzaXR5IFByZXNzLCBhbsOhbGlzaXMgZGVsIHByaW1lciBhw7FvIGRlIGFjY2lvbmVzIGVqZWN1dGl2YXMgZGVsIHNlZ3VuZG8gbWFuZGF0bzogaHR0cHM6Ly93d3cuY2FtYnJpZGdlLm9yZy9jb3JlL3Byb2R1Y3QvOThERDJERjQ3QzlGM0NDMTZDODE4N0FEQzBCRTQwREYKLSBHYWxsdXAsIMKrTWFueSBBbWVyaWNhbnMgU2F5IEhpc3RvcnkgV2lsbCBKdWRnZSBJcmFxIFdhciBhIEZhaWx1cmXCuzogaHR0cHM6Ly9uZXdzLmdhbGx1cC5jb20vcG9sbC8xMDUyMTcvTWFueS1BbWVyaWNhbnMtU2F5LUhpc3RvcnktV2lsbC1KdWRnZS1JcmFxLVdhci1GYWlsdXJlLmFzcHgKLSBHYWxsdXAsIMKrQW1lcmljYW4gUHVibGljIE9waW5pb24gb24gSXJhccK7OiBodHRwczovL25ld3MuZ2FsbHVwLmNvbS9vcGluaW9uL3BvbGxpbmctbWF0dGVycy8xNjkzNzAvYW1lcmljYW4tcHVibGljLW9waW5pb24taXJhcS5hc3B4Ci0gT05VLCDCq1RoZSBVbml0ZWQgTmF0aW9ucyBhbmQgdGhlIE9seW1waWMgVHJ1Y2XCuyAocmVzb2x1Y2nDs24gNDgvMTEsIDE5OTMpOiBodHRwczovL3d3dy51bi5vcmcvZW4vbm9kZS8xMzk0MzAKLSBDb21pdMOpIE9sw61tcGljbyBJbnRlcm5hY2lvbmFsLCDCq09seW1waWMgVHJ1Y2XCuzogaHR0cHM6Ly9vbHltcGljcy5jb20vaW9jL29seW1waWMtdHJ1Y2UKLSBEZXBhcnRhbWVudG8gZGUgRXN0YWRvIGRlIEVFLiBVVS4sIMKrUGluZy1Qb25nIERpcGxvbWFjecK7OiBodHRwczovL2RpcGxvbWFjeS5zdGF0ZS5nb3YvYXJ0aWZhY3QtY29sbGVjdGlvbi1oaWdobGlnaHRzL3BpbmctcG9uZy1kaXBsb21hY3ktaGlzdG9yaWMtMTk3MS11LXMtdGFibGUtdGVubmlzLXRyaXAtdG8tY2hpbmEKLSBXaWtpcGVkaWEsIMKrRm9vdGJhbGwgV2Fywrs6IGh0dHBzOi8vZW4ud2lraXBlZGlhLm9yZy93aWtpL0Zvb3RiYWxsX1dhcgo="

# ======================= PROGRAMA =======================
import shutil, sys, base64
BACKUP = ".backup_deporte"
DOC_FILE = 'deporte.md'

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
        fm_all, fm, _b = split_fm(writes[fn])
        fm_all = set_fm_line(fm_all, fm, 'title', e['title']); fm_all2, fm2, _x = split_fm(fm_all + '\n')
        fm_all = set_fm_line(fm_all2, fm2, 'library', e['library']); fm_all2, fm2, _x = split_fm(fm_all + '\n')
        fm_all = set_fm_line(fm_all2, fm2, 'folder', e['folder'])
        writes[fn] = fm_all + writes[fn][len(split_fm(writes[fn])[0]):]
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
    print('No se cambio nada. Para aplicar:  python3 instalar_deporte.py --aplicar')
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
    print('Listo. Copia de seguridad en %s/ (deshacer: python3 instalar_deporte.py --undo).' % BACKUP)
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

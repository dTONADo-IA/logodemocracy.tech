#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
instalar_primer_proyecto.py - Mejora "Crear tu primer proyecto con inteligencia artificial" y lo divide en partes de ~5 min.

  python3 instalar_primer_proyecto.py --plan      muestra que haria (no cambia nada)
  python3 instalar_primer_proyecto.py --aplicar   aplica (copia de seguridad en .backup_primer_proyecto/)
  python3 instalar_primer_proyecto.py --undo      deshace todo

Formato: titulo principal como H1; los bloques de prompts y diagramas sin lineas en blanco de relleno (se copian limpios).
Contenido: agrega la advertencia sobre claves de API en el navegador, la nota de instalacion de Termux, Vercel como
alternativa a Render y una seccion "Conexiones". Renumera la carpeta y actualiza el arbol, los avisos y los titulos.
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

DOC_B64 = "IyBDcmVhciB0dSBwcmltZXIgcHJveWVjdG8gY29uIGludGVsaWdlbmNpYSBhcnRpZmljaWFsCgojIyMgSWRlYSBjZW50cmFsCgpObyBuZWNlc2l0YXMgYXByZW5kZXIgcHJpbWVybyB0b2RvIGxvIG5lY2VzYXJpbyBwYXJhIGRlc2Fycm9sbGFyIHNvZnR3YXJlLgoKUHVlZGVzIGNvbWVuemFyIGNvbiB1bmEgaWRlYSB5IGFwcmVuZGVyLCBwYXNvIGEgcGFzbywgbGFzIGhlcnJhbWllbnRhcyBxdWUgbmVjZXNpdGFzIHBhcmEgY29udmVydGlybGEgZW4gYWxnbyBxdWUgZnVuY2lvbmEuCgpFc3RlIGVqZXJjaWNpbyBwcm9wb25lIGhhY2VyIGV4YWN0YW1lbnRlIGVzbzoKCj4gKipDb25zdHJ1aXIgeSBwdWJsaWNhciB1biBzaXRpbyB3ZWIgdXRpbGl6YW5kbyBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCBjb21vIGNvcGlsb3RvLioqCgpEdXJhbnRlIGVsIHByb2Nlc28gYXByZW5kZXLDoXMgYSB1dGlsaXphciB1bmEgdGVybWluYWwsIGNyZWFyIGFyY2hpdm9zLCBlc2NyaWJpciBjw7NkaWdvLCB1dGlsaXphciBHaXQsIGd1YXJkYXIgdmVyc2lvbmVzIGVuIEdpdEh1YiwgZGVzcGxlZ2FyIHVuYSBhcGxpY2FjacOzbiBlbiBSZW5kZXIsIGNvbmVjdGFybGEgY29uIHVuYSBBUEkgZGUgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwgeSB1dGlsaXphciBzZXJ2aWNpb3MgZGUgR29vZ2xlIENsb3VkLgoKUGVybyBlc2FzIGhlcnJhbWllbnRhcyBubyBzZXLDoW4gZWwgb2JqZXRpdm8gcHJpbmNpcGFsLgoKRWwgb2JqZXRpdm8gc2Vyw6EgKipjb25zdHJ1aXIgYWxnbyoqLgoKTGEgdGVjbm9sb2fDrWEgYXBhcmVjZXLDoSBlbiBlbCBjYW1pbm8gcG9ycXVlIGxhIG5lY2VzaXRhcyBwYXJhIGF2YW56YXIuCgotLS0KCiMjIEVsIGRlc2Fmw61vCgpJbWFnaW5hIHF1ZSB0aWVuZXMgdW5hIGlkZWEgcGFyYSB1bmEgaGVycmFtaWVudGEgZGlnaXRhbC4KClB1ZWRlIHNlciBhbGdvIG11eSBzZW5jaWxsbzoKCi0gdW5hIGhlcnJhbWllbnRhIGVkdWNhdGl2YTsKLSB1bmEgY2FsY3VsYWRvcmE7Ci0gdW4gcGVxdWXDsW8ganVlZ287Ci0gdW4gZm9ybXVsYXJpbzsKLSB1bmEgaGVycmFtaWVudGEgcGFyYSBlc3R1ZGlhcjsKLSB1biBnZW5lcmFkb3IgZGUgdGV4dG9zOwotIHVuYSBhcGxpY2FjacOzbiBwYXJhIHJlc29sdmVyIHVuIHByb2JsZW1hIGNvdGlkaWFubzsKLSB1bmEgaGVycmFtaWVudGEgcGFyYSBvcmdhbml6YXIgaW5mb3JtYWNpw7NuOwotIHVuYSBpbnRlcmZheiBwYXJhIGNvbnZlcnNhciBjb24gdW5hIGludGVsaWdlbmNpYSBhcnRpZmljaWFsLgoKTm8gaW1wb3J0YSBkZW1hc2lhZG8gY3XDoWwgc2VhIGxhIGlkZWEuCgpMbyBpbXBvcnRhbnRlIGVzIHF1ZSB0ZW5nYSB1bmEgY2FyYWN0ZXLDrXN0aWNhOgoKPiAqKmRlYmUgcG9kZXIgY29udmVydGlyc2UgcHJvZ3Jlc2l2YW1lbnRlIGVuIHVuYSBhcGxpY2FjacOzbiBxdWUgZnVuY2lvbmUuKioKCk5vIHZhbW9zIGEgY29tZW56YXIgYXByZW5kaWVuZG8gcHJvZ3JhbWFjacOzbi4KClZhbW9zIGEgY29tZW56YXIgcHJlZ3VudMOhbmRvbm9zOgoKPiAqKsK/UXXDqSBxdWllcm8gY29uc3RydWlyPyoqCgpZIGx1ZWdvIGlyZW1vcyBhcHJlbmRpZW5kbyBsbyBuZWNlc2FyaW8gcGFyYSBjb25zdHJ1aXJsby4KCi0tLQoKIyMgVW5hIG9wb3J0dW5pZGFkIHBhcmEgZXhwZXJpbWVudGFyCgpEZXNhcnJvbGxhciB0ZWNub2xvZ8OtYSBwdWVkZSBpbXBsaWNhciBjb3N0b3MuCgpOZWNlc2l0YW1vcyBzZXJ2aWRvcmVzLCBhbG1hY2VuYW1pZW50bywgcHJvY2VzYW1pZW50bywgQVBJcyB5LCBjdWFuZG8gdXRpbGl6YW1vcyBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCwgYWNjZXNvIGEgbW9kZWxvcyBxdWUgcmVxdWllcmVuIGluZnJhZXN0cnVjdHVyYSBpbmZvcm3DoXRpY2EuCgpHb29nbGUgQ2xvdWQgZGlzcG9uZSBkZSBwcm9ncmFtYXMgZGUgY3LDqWRpdG8gcHJvbW9jaW9uYWwgcGFyYSBudWV2b3MgdXN1YXJpb3MgeSBwcm95ZWN0b3MgZWxlZ2libGVzLiBDdWFuZG8gdW5hIGN1ZW50YSBkaXNwb25lIGRlIGNyw6lkaXRvcywgZXN0b3MgcHVlZGVuIHV0aWxpemFyc2UgcGFyYSBleHBlcmltZW50YXIgY29uIGRldGVybWluYWRvcyBzZXJ2aWNpb3MgZGUgaW5mcmFlc3RydWN0dXJhIHkgZGUgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwgc2luIHRlbmVyIHF1ZSBhc3VtaXIgaW5tZWRpYXRhbWVudGUgdG9kbyBlbCBjb3N0byBkZSB1dGlsaXphY2nDs24uCgpMYXMgY29uZGljaW9uZXMgZGUgZXN0YXMgcHJvbW9jaW9uZXMgcHVlZGVuIGNhbWJpYXIgeSBkZXBlbmRlbiBkZSBsYSBjdWVudGEgeSBkZWwgcHJvZ3JhbWEgdmlnZW50ZS4KClBvciBlc28sIGFudGVzIGRlIGNvbWVuemFyLCByZXZpc2EgbGFzIGNvbmRpY2lvbmVzIGFjdHVhbGVzIGRlIHR1IGN1ZW50YS4KCkxhIGlkZWEgZGUgZXN0ZSBlamVyY2ljaW8gZXMgYXByb3ZlY2hhciBlc2Egb3BvcnR1bmlkYWQgcGFyYSBoYWNlciBhbGdvIGNvbmNyZXRvOgoKPiAqKnV0aWxpemFyIGluZnJhZXN0cnVjdHVyYSByZWFsIHBhcmEgZGVzYXJyb2xsYXIgeSBwdWJsaWNhciB0dSBwcmltZXJhIGFwbGljYWNpw7NuIGNvbiBheXVkYSBkZSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbC4qKgoKTm8gc2UgdHJhdGEgc29sYW1lbnRlIGRlIHByb2JhciB1bmEgSUEuCgpTZSB0cmF0YSBkZSBkZXNjdWJyaXIgcXVlIHB1ZWRlcyBwYXNhciBkZToKCioqdW5hIGlkZWEqKgoKYQoKKip1biBwcm95ZWN0byoqCgp5IGZpbmFsbWVudGUgYQoKKip1bmEgYXBsaWNhY2nDs24gYWNjZXNpYmxlIHBvciBJbnRlcm5ldC4qKgoKLS0tCgojIyBDw7NtbyB2YW1vcyBhIHRyYWJhamFyCgpEdXJhbnRlIHRvZG8gZWwgZWplcmNpY2lvIHV0aWxpemFyZW1vcyBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCBjb21vIGNvcGlsb3RvLgoKRXN0byBzaWduaWZpY2EgcXVlIG5vIGVzcGVyYW1vcyBxdWUgbGEgcGVyc29uYSBjb25vemNhIHByZXZpYW1lbnRlIHRvZGFzIGxhcyBoZXJyYW1pZW50YXMuCgpDdWFuZG8gYXBhcmV6Y2EgYWxnbyBxdWUgbm8gY29tcHJlbmRlbW9zLCBwb2RlbW9zIHByZWd1bnRhci4KCkN1YW5kbyBhcGFyZXpjYSB1biBlcnJvciwgcG9kZW1vcyBpbnZlc3RpZ2FybG8uCgpDdWFuZG8gbmVjZXNpdGVtb3MgdW4gY29tYW5kbywgcG9kZW1vcyBzb2xpY2l0YXJsby4KCkN1YW5kbyBuZWNlc2l0ZW1vcyBjb21wcmVuZGVyIHVuIGFyY2hpdm8sIHBvZGVtb3MgcGVkaXIgdW5hIGV4cGxpY2FjacOzbi4KCkN1YW5kbyBuZWNlc2l0ZW1vcyBpbXBsZW1lbnRhciB1bmEgZnVuY2nDs24sIHBvZGVtb3Mgc29saWNpdGFyIGF5dWRhLgoKUGVybyBleGlzdGUgdW5hIHJlZ2xhIGZ1bmRhbWVudGFsOgoKPiAqKkxhIGludGVsaWdlbmNpYSBhcnRpZmljaWFsIHB1ZWRlIGF5dWRhcm5vcyBhIGNvbnN0cnVpci4gTm9zb3Ryb3Mgc2VndWltb3Mgc2llbmRvIHJlc3BvbnNhYmxlcyBkZSBjb21wcmVuZGVyIHF1w6kgZXN0YW1vcyBjb25zdHJ1eWVuZG8uKioKClBvciBlc28gdHJhYmFqYXJlbW9zIGRlIG1hbmVyYSBwcm9ncmVzaXZhLgoKQ2FkYSBwYXNvIHRlbmRyw6E6CgoxLiB1bmEgbWV0YTsKMi4gYWNjaW9uZXMgY29uY3JldGFzOwozLiB1biByZXN1bHRhZG8gb2JzZXJ2YWJsZTsKNC4gdW4gcHJvbXB0IHBhcmEgdHJhYmFqYXIgY29uIGludGVsaWdlbmNpYSBhcnRpZmljaWFsLgoKLS0tCgojIyBQYXNvIDEg4oCUIERlY2lkZSBxdcOpIHF1aWVyZXMgY29uc3RydWlyCgojIyMgT2JqZXRpdm8KClRyYW5zZm9ybWFyIHVuYSBpZGVhIGdlbmVyYWwgZW4gdW5hIHByaW1lcmEgZGVzY3JpcGNpw7NuIGRlIHVuYSBhcGxpY2FjacOzbi4KCk5vIG5lY2VzaXRhbW9zIHRvZGF2w61hIHNhYmVyIGPDs21vIHByb2dyYW1hcmxhLgoKTmVjZXNpdGFtb3Mgc2FiZXIgcXXDqSBxdWVyZW1vcyBxdWUgaGFnYS4KCiMjIyBBY2Npb25lcwoKMS4gRWxpZ2UgdW4gcHJvYmxlbWEgc2VuY2lsbG8gcXVlIHF1aWVyYXMgcmVzb2x2ZXIuCjIuIEltYWdpbmEgdW5hIGFwbGljYWNpw7NuIHF1ZSBwdWVkYSBheXVkYXIgYSByZXNvbHZlcmxvLgozLiBEZXNjcmliZSBxdcOpIGRlYmVyw61hIHBvZGVyIGhhY2VyLgo0LiBEZWNpZGUgcXVpw6luIHV0aWxpemFyw61hIGVzYSBhcGxpY2FjacOzbi4KNS4gRXNjcmliZSB1bmEgZGVzY3JpcGNpw7NuIGJyZXZlIGRlIHR1IGlkZWEuCgpQb3IgZWplbXBsbzoKCj4gUXVpZXJvIGNyZWFyIHVuYSBww6FnaW5hIHF1ZSBwZXJtaXRhIGEgdW4gZXN0dWRpYW50ZSBpbmdyZXNhciB1biBjb25jZXB0byB5IHJlY2liaXIgdW5hIGV4cGxpY2FjacOzbiBzZW5jaWxsYSBhY29tcGHDsWFkYSBkZSBlamVtcGxvcy4KClRvZGF2w61hIG5vIHNhYmVtb3MgY8OzbW8gaGFjZXJsby4KCk5vIGltcG9ydGEuCgpUZW5lbW9zIGFsZ28gbXVjaG8gbcOhcyBpbXBvcnRhbnRlOgoKKip1bmEgaW50ZW5jacOzbi4qKgoKIyMjIFByb21wdCBkZSBhcHJlbmRpemFqZQoKYGBgdGV4dApRdWllcm8gZGVzYXJyb2xsYXIgbWkgcHJpbWVyIHByb3llY3RvIHRlY25vbMOzZ2ljbyB1dGlsaXphbmRvIGludGVsaWdlbmNpYSBhcnRpZmljaWFsIGNvbW8gY29waWxvdG8uCgpNaSBpZGVhIGVzOgoKW0VTQ1JJQkUgQVFVw40gVFUgSURFQV0KCkFjdMO6YSBjb21vIGplZmUgZGUgcHJveWVjdG8geSBhecO6ZGFtZSBhIHRyYW5zZm9ybWFyIGVzdGEgaWRlYSBlbiB1bmEgZXNwZWNpZmljYWNpw7NuIGluaWNpYWwgbXV5IHNlbmNpbGxhLgoKTm8gZXNjcmliYXMgY8OzZGlnbyB0b2RhdsOtYS4KCkF5w7pkYW1lIGEgaWRlbnRpZmljYXI6CgoxLiBjdcOhbCBlcyBlbCBwcm9ibGVtYSBxdWUgcXVpZXJvIHJlc29sdmVyOwoyLiBxdWnDqW4gdXRpbGl6YXLDrWEgbGEgYXBsaWNhY2nDs247CjMuIHF1w6kgZGViZXLDrWEgcG9kZXIgaGFjZXI7CjQuIGN1w6FsIHNlcsOtYSBsYSBmdW5jaW9uYWxpZGFkIG3DrW5pbWEgcXVlIHBlcm1pdGlyw61hIGNvbnNpZGVyYXIgcXVlIGVsIHByb3llY3RvIGZ1bmNpb25hOwo1LiBxdcOpIHBvZHLDrWFtb3MgYWdyZWdhciBwb3N0ZXJpb3JtZW50ZS4KCkVzdG95IGFwcmVuZGllbmRvIGRlc2Fycm9sbG8gdGVjbm9sw7NnaWNvIHkgbm8gc295IHByb2dyYW1hZG9yIHByb2Zlc2lvbmFsLgoKRXhwbMOtY2FtZSBsb3MgY29uY2VwdG9zIHTDqWNuaWNvcyBjdWFuZG8gYXBhcmV6Y2FuIHkgZXZpdGEgYXN1bWlyIGNvbm9jaW1pZW50b3MgcXVlIHRvZGF2w61hIG5vIHRlbmdvLgpgYGAKCiMjIyBSZXN1bHRhZG8KCkFsIHRlcm1pbmFyIGVzdGUgcGFzbyBkZWJlcsOtYXMgdGVuZXIgdW5hIGRlc2NyaXBjacOzbiBjbGFyYSBkZSB0dSBwcm95ZWN0by4KClRvZGF2w61hIG5vIGhhcyBwcm9ncmFtYWRvLgoKUGVybyB5YSBoYXMgY29tZW56YWRvIGEgZGVzYXJyb2xsYXIuCgotLS0KCiMjIFBhc28gMiDigJQgQWJyZSB0dSBlc3BhY2lvIGRlIGRlc2Fycm9sbG8gY29uIFRlcm11eAoKIyMjIE9iamV0aXZvCgpBcHJlbmRlciBhIGludGVyYWN0dWFyIGRpcmVjdGFtZW50ZSBjb24gZWwgc2lzdGVtYSBtZWRpYW50ZSB1bmEgdGVybWluYWwuCgpObyBuZWNlc2l0YXMgbWVtb3JpemFyIG11Y2hvcyBjb21hbmRvcy4KCk5lY2VzaXRhcyBjb21lbnphciBhIGNvbXByZW5kZXIgcXXDqSBlc3TDoXMgaGFjaWVuZG8uCgojIyMgQWNjaW9uZXMKCkFicmUgVGVybXV4IHkgYXByZW5kZSBhIHJlYWxpemFyIGFsZ3VuYXMgb3BlcmFjaW9uZXMgYsOhc2ljYXMuIFNpIHRvZGF2w61hIG5vIGxvIHRpZW5lcywgY29udmllbmUgaW5zdGFsYXJsbyBkZXNkZSBGLURyb2lkIG8gR2l0SHViLCBxdWUgc29uIGxhcyBmdWVudGVzIHF1ZSByZWNvbWllbmRhIGVsIHByb3BpbyBwcm95ZWN0bzsgbGEgdmVyc2nDs24gZGUgR29vZ2xlIFBsYXkgdGllbmUgbGltaXRhY2lvbmVzIHkgbm8gcHVlZGUgbWV6Y2xhcnNlIGNvbiBsYSBkZSBGLURyb2lkLgoKTGFzIG9wZXJhY2lvbmVzIHNvbjoKCi0gY29tcHJvYmFyIGTDs25kZSBlc3TDoXM7Ci0gbGlzdGFyIGFyY2hpdm9zOwotIGNyZWFyIHVuYSBjYXJwZXRhOwotIGVudHJhciBlbiB1bmEgY2FycGV0YTsKLSB2b2x2ZXIgYSBsYSBjYXJwZXRhIGFudGVyaW9yOwotIGNyZWFyIGFyY2hpdm9zOwotIGNvbnN1bHRhciBpbmZvcm1hY2nDs24uCgpQb3IgZWplbXBsbzoKCmBgYHRleHQKcHdkCmBgYAoKcGVybWl0ZSBzYWJlciBkw7NuZGUgZXN0YW1vcy4KCmBgYHRleHQKbHMKYGBgCgpwZXJtaXRlIG9ic2VydmFyIHF1w6kgZXhpc3RlIGVuIGVsIGx1Z2FyIGFjdHVhbC4KCmBgYHRleHQKbWtkaXIgbWktcHJveWVjdG8KYGBgCgpjcmVhIHVuYSBjYXJwZXRhLgoKYGBgdGV4dApjZCBtaS1wcm95ZWN0bwpgYGAKCmVudHJhIGVuIGVsbGEuCgpMYSB0ZXJtaW5hbCBkZWphIGRlIHNlciB1bmEgcGFudGFsbGEgbWlzdGVyaW9zYS4KCkNvbWllbnphIGEgY29udmVydGlyc2UgZW4gbnVlc3RybyBlc3BhY2lvIGRlIHRyYWJham8uCgojIyMgUHJvbXB0IGRlIGFwcmVuZGl6YWplCgpgYGB0ZXh0ClF1aWVybyBhcHJlbmRlciBhIHV0aWxpemFyIFRlcm11eCBjb21vIGVzcGFjaW8gZGUgZGVzYXJyb2xsby4KCkFjdMO6YSBjb21vIG1pIHByb2Zlc29yIGRlIHRlcm1pbmFsLgoKRXN0b3kgY29tZW56YW5kbyBkZXNkZSBjZXJvIHkgcXVpZXJvIGFwcmVuZGVyIGhhY2llbmRvLgoKTmVjZXNpdG8gY3JlYXIgdW5hIGNhcnBldGEgcGFyYSBtaSBwcmltZXIgcHJveWVjdG8geSBhcHJlbmRlciBhOgoKMS4gc2FiZXIgZMOzbmRlIGVzdG95OwoyLiBsaXN0YXIgYXJjaGl2b3M7CjMuIGNyZWFyIHVuYSBjYXJwZXRhOwo0LiBlbnRyYXIgZW4gdW5hIGNhcnBldGE7CjUuIHNhbGlyIGRlIHVuYSBjYXJwZXRhOwo2LiBjcmVhciBhcmNoaXZvczsKNy4gY29uc3VsdGFyIGluZm9ybWFjacOzbiBiw6FzaWNhLgoKRGFtZSBsb3MgY29tYW5kb3MgdW5vIHBvciB1bm8uCgpEZXNwdcOpcyBkZSBjYWRhIGNvbWFuZG8gZXhwbMOtY2FtZSBicmV2ZW1lbnRlOgoKwrcgcXXDqSBoYWNlOwrCtyBxdcOpIGRlYmVyw61hIGFwYXJlY2VyOwrCtyBxdcOpIHNpZ25pZmljYSBlbCByZXN1bHRhZG8uCgpObyBtZSBlbnRyZWd1ZXMgdG9kb3MgbG9zIGNvbWFuZG9zIGRlIHVuYSBzb2xhIHZlei4gUXVpZXJvIGF2YW56YXIgcGFzbyBhIHBhc28geSBjb21wcm9iYXIgY2FkYSByZXN1bHRhZG8gYW50ZXMgZGUgY29udGludWFyLgpgYGAKCiMjIyBSZXN1bHRhZG8KCkFob3JhIHRpZW5lcyB1bmEgY2FycGV0YSBxdWUgcmVwcmVzZW50YSBmw61zaWNhbWVudGUgdHUgcHJveWVjdG8uCgpMYSBpZGVhIGNvbWllbnphIGEgdGVuZXIgdW5hIGV4aXN0ZW5jaWEgY29uY3JldGEuCgotLS0KCiMjIFBhc28gMyDigJQgQ3JlYSBsYSBlc3RydWN0dXJhIGRlIHR1IHByaW1lcmEgYXBsaWNhY2nDs24KCiMjIyBPYmpldGl2bwoKQ3JlYXIgbG9zIGFyY2hpdm9zIGLDoXNpY29zIGRlIHVuIHNpdGlvIHdlYi4KClV0aWxpemFyZW1vcyB0cmVzIHRlY25vbG9nw61hczoKCi0gSFRNTDsKLSBDU1M7Ci0gSmF2YVNjcmlwdC4KCk5vIG5lY2VzaXRhcyBhcHJlbmRlcmxhcyBjb21wbGV0YW1lbnRlIGFudGVzIGRlIHV0aWxpemFybGFzLgoKVmFtb3MgYSBhcHJlbmRlcmxhcyBtaWVudHJhcyBjb25zdHJ1aW1vcy4KCiMjIyBBY2Npb25lcwoKRGVudHJvIGRlIGxhIGNhcnBldGEgZGVsIHByb3llY3RvIGNyZWE6CgpgYGB0ZXh0Cm1pLXByb3llY3RvLwrilJzilIDilIAgaW5kZXguaHRtbArilJzilIDilIAgc3R5bGUuY3NzCuKUlOKUgOKUgCBzY3JpcHQuanMKYGBgCgpDYWRhIGFyY2hpdm8gdGVuZHLDoSB1bmEgZnVuY2nDs24gZGlmZXJlbnRlLgoKKipIVE1MKioKCkRlZmluZSBsYSBlc3RydWN0dXJhIHkgbG9zIGNvbnRlbmlkb3MgZGUgbGEgcMOhZ2luYS4KCioqQ1NTKioKCkRlZmluZSBjw7NtbyBzZSBwcmVzZW50YSB2aXN1YWxtZW50ZS4KCioqSmF2YVNjcmlwdCoqCgpQZXJtaXRlIGluY29ycG9yYXIgY29tcG9ydGFtaWVudG8gZSBpbnRlcmFjY2nDs24uCgpQb2RlbW9zIGltYWdpbmFybG8gYXPDrToKCmBgYHRleHQKSFRNTArihpMKZXN0cnVjdHVyYQoKQ1NTCuKGkwphcGFyaWVuY2lhCgpKYXZhU2NyaXB0CuKGkwpjb21wb3J0YW1pZW50bwpgYGAKCiMjIyBQcm9tcHQgZGUgYXByZW5kaXphamUKCmBgYHRleHQKRXN0b3kgY3JlYW5kbyBtaSBwcmltZXIgc2l0aW8gd2ViLgoKUXVpZXJvIHV0aWxpemFyIHRyZXMgYXJjaGl2b3M6CgppbmRleC5odG1sCnN0eWxlLmNzcwpzY3JpcHQuanMKCkV4cGzDrWNhbWUgcXXDqSBmdW5jacOzbiBjdW1wbGUgY2FkYSB1bm8geSBjw7NtbyBzZSByZWxhY2lvbmFuIGVudHJlIHPDrS4KCkRlc3B1w6lzIGF5w7pkYW1lIGEgY3JlYXIgdW5hIHZlcnNpw7NuIG3DrW5pbWEgZGUgY2FkYSBhcmNoaXZvIHBhcmEgcXVlIHB1ZWRhIGFicmlyIGVsIHNpdGlvIGVuIHVuIG5hdmVnYWRvci4KClF1aWVybyBxdWUgZWwgY8OzZGlnbyBzZWEgY29ydG8sIGNsYXJvIHkgZsOhY2lsIGRlIHJldmlzYXIuCgpJbmNsdXllIGNvbWVudGFyaW9zIGJyZXZlcyBlbiBsYXMgcGFydGVzIGltcG9ydGFudGVzIGRlbCBjw7NkaWdvIHBhcmEgZXhwbGljYXIgcXXDqSBoYWNlIGNhZGEgYmxvcXVlLgoKTm8gYWdyZWd1ZXMgZnVuY2lvbmFsaWRhZGVzIGlubmVjZXNhcmlhcy4KClF1aWVybyBjb21wcmVuZGVyIHF1w6kgZXN0YW1vcyBjb25zdHJ1eWVuZG8gYW50ZXMgZGUgY29udGludWFyLgpgYGAKCiMjIyBSZXN1bHRhZG8KCllhIHRpZW5lcyBsYSBlc3RydWN0dXJhIGLDoXNpY2EgZGUgdW5hIGFwbGljYWNpw7NuIHdlYi4KClRvZGF2w61hIGVzIG11eSBzZW5jaWxsYS4KCkVzbyBlcyBleGFjdGFtZW50ZSBsbyBxdWUgcXVlcmVtb3MuCgotLS0KCiMjIFBhc28gNCDigJQgSGF6IHF1ZSB0dSBwcmltZXJhIHDDoWdpbmEgZnVuY2lvbmUKCiMjIyBPYmpldGl2bwoKVmVyIGPDs21vIHVuYSBpZGVhIGVzY3JpdGEgc2UgY29udmllcnRlIGVuIGFsZ28gdmlzaWJsZS4KCkFob3JhIHZhbW9zIGEgdHJhbnNmb3JtYXIgbGEgZXN0cnVjdHVyYSBpbmljaWFsIGVuIHVuYSBww6FnaW5hLgoKIyMjIEFjY2lvbmVzCgoxLiBBYnJlIGBpbmRleC5odG1sYC4KMi4gQWdyZWdhIGVsIGNvbnRlbmlkbyBkZSB0dSBwcm95ZWN0by4KMy4gQ29uZWN0YSBgc3R5bGUuY3NzYC4KNC4gQ29uZWN0YSBgc2NyaXB0LmpzYC4KNS4gQWJyZSBsYSBww6FnaW5hIGVuIHVuIG5hdmVnYWRvci4KNi4gT2JzZXJ2YSBlbCByZXN1bHRhZG8uCjcuIENhbWJpYSBhbGd1bmEgcGFydGUuCjguIFZ1ZWx2ZSBhIGFicmlybGEuCjkuIENvbXBydWViYSBxdcOpIGNhbWJpw7MuCgpFbiBlc3RlIG1vbWVudG8gb2N1cnJlIGFsZ28gaW1wb3J0YW50ZS4KCkVsIGPDs2RpZ28gZGVqYSBkZSBzZXIgdGV4dG8gYWJzdHJhY3RvLgoKQ29taWVuemEgYSBwcm9kdWNpciB1biByZXN1bHRhZG8uCgpQdWVkZXMgY2FtYmlhciB1bmEgcGFsYWJyYSB5IHZlcmxhIGFwYXJlY2VyLgoKUHVlZGVzIG1vZGlmaWNhciB1biBlc3RpbG8geSBvYnNlcnZhciBjw7NtbyBjYW1iaWEgbGEgcMOhZ2luYS4KClB1ZWRlcyBhZ3JlZ2FyIHVuYSBpbnRlcmFjY2nDs24geSBjb21wcm9iYXIgY8OzbW8gcmVzcG9uZGUuCgojIyMgUHJvbXB0IGRlIGFwcmVuZGl6YWplCgpgYGB0ZXh0ClF1aWVybyBjb252ZXJ0aXIgbWkgaWRlYSBlbiB1bmEgcHJpbWVyYSBww6FnaW5hIHdlYiBmdW5jaW9uYWwuCgpNaSBwcm95ZWN0byBlczoKCltERVNDUklQQ0nDk04gREVMIFBST1lFQ1RPXQoKQXnDumRhbWUgYSBpbXBsZW1lbnRhciBzb2xhbWVudGUgdW5hIHByaW1lcmEgdmVyc2nDs24gbcOtbmltYS4KClF1aWVybyB0cmFiYWphciBjb246CgppbmRleC5odG1sCnN0eWxlLmNzcwpzY3JpcHQuanMKCkRhbWUgZWwgY8OzZGlnbyBuZWNlc2FyaW8gcGFyYSBjYWRhIGFyY2hpdm8gcG9yIHNlcGFyYWRvLgoKRWwgY8OzZGlnbyBkZWJlIHNlcjoKCsK3IGNvcnRvOwrCtyBzZW5jaWxsbzsKwrcgbW9kdWxhcjsKwrcgZsOhY2lsIGRlIGxlZXI7CsK3IGbDoWNpbCBkZSBtb2RpZmljYXI7CsK3IGbDoWNpbCBkZSByZXZpc2FyIHBvciBvdHJhIGludGVsaWdlbmNpYSBhcnRpZmljaWFsLgoKSW5jbHV5ZSBjb21lbnRhcmlvcyBicmV2ZXMgcGFyYSBleHBsaWNhciBsb3MgYmxvcXVlcyBpbXBvcnRhbnRlcy4KCk5vIGFncmVndWVzIGZ1bmNpb25hbGlkYWRlcyBxdWUgdG9kYXbDrWEgbm8gbmVjZXNpdG8uCgpEZXNwdcOpcyBleHBsw61jYW1lIGPDs21vIHByb2JhciBsYSBww6FnaW5hIHkgcXXDqSBkZWJlcsOtYSBvYnNlcnZhci4KYGBgCgojIyMgUmVzdWx0YWRvCgpUaWVuZXMgdHUgcHJpbWVyYSBhcGxpY2FjacOzbiBmdW5jaW9uYW5kbyBsb2NhbG1lbnRlLgoKRXN0ZSBlcyB1biBtb21lbnRvIGltcG9ydGFudGU6Cgp5YSBubyBzb2xhbWVudGUgZXN0w6FzIHV0aWxpemFuZG8gdGVjbm9sb2fDrWEuIEVzdMOhcyBjb25zdHJ1eWVuZG8gY29uIGVsbGEuCgotLS0KCiMjIFBhc28gNSDigJQgR3VhcmRhIHR1IHByaW1lcmEgdmVyc2nDs24gY29uIEdpdAoKIyMjIE9iamV0aXZvCgpBcHJlbmRlciBhIGNvbnNlcnZhciBsYSBoaXN0b3JpYSBkZSBudWVzdHJvIHByb3llY3RvLgoKQSBwYXJ0aXIgZGUgYWhvcmEgdmFtb3MgYSBhc3VtaXIgcXVlIGN1YWxxdWllciBjYW1iaW8gcHVlZGUgcHJvZHVjaXIgdW4gcHJvYmxlbWEuCgpQb3IgZXNvIG5lY2VzaXRhbW9zIHBvZGVyIHZvbHZlciBhdHLDoXMuCgpHaXQgbm9zIHBlcm1pdGUgcmVnaXN0cmFyIHZlcnNpb25lcy4KCiMjIyBBY2Npb25lcwoKMS4gSW5pY2lhbGl6YSBHaXQgZW4gZWwgcHJveWVjdG8uCjIuIENvbXBydWViYSBxdcOpIGFyY2hpdm9zIHJlY29ub2NlLgozLiBHdWFyZGEgbGEgcHJpbWVyYSB2ZXJzacOzbi4KNC4gTW9kaWZpY2EgZWwgcHJveWVjdG8uCjUuIENvbXBydWViYSBxdcOpIGNhbWJpw7MuCjYuIEd1YXJkYSB1bmEgbnVldmEgdmVyc2nDs24uCjcuIE9ic2VydmEgbGEgZGlmZXJlbmNpYSBlbnRyZSBhbWJhcy4KCkVsIHByaW5jaXBpbyBlcyBzZW5jaWxsbzoKCmBgYHRleHQKY2FtYmlvCuKGkwpjb21wcm9iYWNpw7NuCuKGkwp2ZXJzacOzbgrihpMKbnVldm8gY2FtYmlvCuKGkwpudWV2YSB2ZXJzacOzbgpgYGAKCkVzdG8gcGVybWl0ZSBleHBlcmltZW50YXIgc2luIHNlbnRpciBxdWUgY2FkYSBtb2RpZmljYWNpw7NuIGRlc3RydXllIGxvIGFudGVyaW9yLgoKIyMjIFByb21wdCBkZSBhcHJlbmRpemFqZQoKYGBgdGV4dApFc3RveSB0cmFiYWphbmRvIGVuIG1pIHByaW1lciBwcm95ZWN0byB5IHF1aWVybyBhcHJlbmRlciBHaXQgZGVzZGUgY2Vyby4KCkVzdG95IHV0aWxpemFuZG8gVGVybXV4LgoKUXVpZXJvOgoKMS4gaW5pY2lhbGl6YXIgR2l0OwoyLiBjb21wcm9iYXIgZWwgZXN0YWRvIGRlbCBwcm95ZWN0bzsKMy4gZ3VhcmRhciBtaSBwcmltZXJhIHZlcnNpw7NuOwo0LiBtb2RpZmljYXIgdW4gYXJjaGl2bzsKNS4gY29tcHJvYmFyIHF1w6kgY2FtYmnDszsKNi4gZ3VhcmRhciB1bmEgc2VndW5kYSB2ZXJzacOzbi4KCkRhbWUgbG9zIGNvbWFuZG9zIHVubyBwb3IgdW5vLgoKRXhwbMOtY2FtZSBxdcOpIHNpZ25pZmljYSBjYWRhIGNvbWFuZG8geSBxdcOpIGRlYmVyw61hIG9ic2VydmFyIGRlc3B1w6lzIGRlIGVqZWN1dGFybG8uCgpObyBxdWllcm8gbWVtb3JpemFyIGNvbWFuZG9zLgoKUXVpZXJvIGNvbXByZW5kZXIgcXXDqSBwcm9ibGVtYSByZXN1ZWx2ZSBHaXQgeSBwb3IgcXXDqSBjYWRhIHBhc28gZXMgbmVjZXNhcmlvLgpgYGAKCiMjIyBSZXN1bHRhZG8KCkFob3JhIHR1IHByb3llY3RvIHRpZW5lIG1lbW9yaWEuCgpQdWVkZXMgZXhwZXJpbWVudGFyIHNhYmllbmRvIHF1ZSBleGlzdGUgdW5hIGhpc3RvcmlhIGRlIGNhbWJpb3MuCgotLS0KCiMjIFBhc28gNiDigJQgU3ViZSBlbCBwcm95ZWN0byBhIEdpdEh1YgoKIyMjIE9iamV0aXZvCgpHdWFyZGFyIGVsIHByb3llY3RvIGVuIHVuIHJlcG9zaXRvcmlvIHJlbW90byB5IGFwcmVuZGVyIGEgdHJhYmFqYXIgY29uIMOpbC4KCkdpdCB5IEdpdEh1YiBubyBzb24gbG8gbWlzbW8uCgpHaXQgcmVnaXN0cmEgbGEgaGlzdG9yaWEgZGVsIHByb3llY3RvLgoKR2l0SHViIHBlcm1pdGUgYWxvamFyIHkgY29tcGFydGlyIGVzZSByZXBvc2l0b3Jpby4KClBvZGVtb3MgcmVwcmVzZW50YXJsbyBhc8OtOgoKYGBgdGV4dAp0dSBkaXNwb3NpdGl2bwrihpMKR2l0CuKGkwpHaXRIdWIKYGBgCgojIyMgQWNjaW9uZXMKCjEuIENyZWEgdW4gcmVwb3NpdG9yaW8gZW4gR2l0SHViLgoyLiBDb25lY3RhIHR1IHByb3llY3RvIGxvY2FsIGNvbiBlc2UgcmVwb3NpdG9yaW8uCjMuIFJlYWxpemEgZWwgcHJpbWVyIHB1c2guCjQuIENvbXBydWViYSBxdWUgbG9zIGFyY2hpdm9zIGFwYXJlY2VuIGVuIEdpdEh1Yi4KNS4gSGF6IHVuYSBtb2RpZmljYWNpw7NuIGxvY2FsLgo2LiBHdWFyZGEgZWwgY2FtYmlvIGNvbiBHaXQuCjcuIFZ1ZWx2ZSBhIHN1YmlybG8uCjguIENvbXBydWViYSBxdWUgR2l0SHViIHJlZmxlamEgbGEgbnVldmEgdmVyc2nDs24uCgojIyMgUHJvbXB0IGRlIGFwcmVuZGl6YWplCgpgYGB0ZXh0ClF1aWVybyBhcHJlbmRlciBhIHV0aWxpemFyIEdpdEh1YiBwYXJhIGd1YXJkYXIgbWkgcHJpbWVyIHByb3llY3RvLgoKVGVuZ28gdW4gcHJveWVjdG8gbG9jYWwgZW4gVGVybXV4IHkgeWEgbG8gZXN0b3kgZ2VzdGlvbmFuZG8gY29uIEdpdC4KClF1aWVybyBhcHJlbmRlciBhOgoKMS4gY3JlYXIgdW4gcmVwb3NpdG9yaW8gZW4gR2l0SHViOwoyLiBjb25lY3RhcmxvIGNvbiBtaSBwcm95ZWN0byBsb2NhbDsKMy4gaGFjZXIgZWwgcHJpbWVyIHB1c2g7CjQuIGNvbXByb2JhciBxdWUgbG9zIGFyY2hpdm9zIGxsZWdhcm9uIGNvcnJlY3RhbWVudGU7CjUuIG1vZGlmaWNhciBlbCBwcm95ZWN0bzsKNi4gY3JlYXIgdW5hIG51ZXZhIHZlcnNpw7NuOwo3LiB2b2x2ZXIgYSBzdWJpcmxhIGEgR2l0SHViLgoKRXhwbMOtY2FtZSBjYWRhIHBhc28gZGUgbWFuZXJhIHNlbmNpbGxhLgoKQ3VhbmRvIG5lY2VzaXRlIHV0aWxpemFyIGxhIHRlcm1pbmFsLCBkYW1lIGVsIGNvbWFuZG8gZXhhY3RvLgoKTm8gc3Vwb25nYXMgcXVlIGNvbm96Y28gR2l0SHViLgoKU2kgZXhpc3RlIGFsZ3VuYSBkaWZlcmVuY2lhIGVudHJlIEdpdCB5IEdpdEh1YiBxdWUgc2VhIGltcG9ydGFudGUgcGFyYSBlbnRlbmRlciBlbCBwcm9jZXNvLCBleHBsw61jYWxhIGJyZXZlbWVudGUuCmBgYAoKIyMjIFJlc3VsdGFkbwoKVHUgcHJveWVjdG8geWEgdGllbmUgdW5hIGNvcGlhIHJlbW90YSB5IHZlcnNpb25hZGEuCgpFc3RvIHNpZ25pZmljYSBxdWUgcHVlZGVzIHRyYWJhamFyIGNvbiBtYXlvciBzZWd1cmlkYWQuCgotLS0KCiMjIFBhc28gNyDigJQgUHVibGljYSB0dSBzaXRpbyBjb24gUmVuZGVyCgojIyMgT2JqZXRpdm8KClRyYW5zZm9ybWFyIGVsIHByb3llY3RvIHF1ZSBmdW5jaW9uYSBlbiBudWVzdHJvIGRpc3Bvc2l0aXZvIGVuIHVuIHNpdGlvIGFjY2VzaWJsZSBkZXNkZSBJbnRlcm5ldC4KClVzYXJlbW9zIFJlbmRlciBjb21vIGVqZW1wbG8uIE90cmFzIHBsYXRhZm9ybWFzLCBjb21vIFZlcmNlbCwgZnVuY2lvbmFuIGNvbiBsYSBtaXNtYSBsw7NnaWNhOiBjb25lY3RhbiB1biByZXBvc2l0b3JpbyBkZSBHaXRIdWIgeSBwdWJsaWNhbiBsbyBxdWUgY29udGllbmUuCgpIYXN0YSBhaG9yYToKCmBgYHRleHQKaWRlYQrihpMKY8OzZGlnbwrihpMKR2l0CuKGkwpHaXRIdWIKYGBgCgpBaG9yYSBhZ3JlZ2Ftb3M6CgpgYGB0ZXh0CkdpdEh1YgrihpMKUmVuZGVyCuKGkwpJbnRlcm5ldApgYGAKCiMjIyBBY2Npb25lcwoKMS4gQ3JlYSBvIGFicmUgdW5hIGN1ZW50YSBlbiBSZW5kZXIuCjIuIENvbmVjdGEgR2l0SHViLgozLiBTZWxlY2Npb25hIGVsIHJlcG9zaXRvcmlvLgo0LiBDb25maWd1cmEgZWwgc2VydmljaW8gbmVjZXNhcmlvLgo1LiBSZWFsaXphIGVsIHByaW1lciBkZXNwbGllZ3VlLgo2LiBFc3BlcmEgbGEgY29uc3RydWNjacOzbi4KNy4gQWJyZSBsYSBVUkwgcHJvcG9yY2lvbmFkYSBwb3IgUmVuZGVyLgo4LiBDb21wcnVlYmEgcXVlIHR1IHNpdGlvIGZ1bmNpb25hIGRlc2RlIEludGVybmV0LgoKQWhvcmEgZXhpc3RlIHVuYSBkaWZlcmVuY2lhIGZ1bmRhbWVudGFsLgoKWWEgbm8gc29sYW1lbnRlIHRpZW5lczoKCsKrdW5hIGNhcnBldGEgY29uIGFyY2hpdm9zwrsuCgpUaWVuZXM6Cgp1bmEgYXBsaWNhY2nDs24gcXVlIG90cmFzIHBlcnNvbmFzIHB1ZWRlbiB2aXNpdGFyLgoKIyMjIFByb21wdCBkZSBhcHJlbmRpemFqZQoKYGBgdGV4dApRdWllcm8gcHVibGljYXIgbWkgcHJpbWVyIHNpdGlvIHdlYiB1dGlsaXphbmRvIEdpdEh1YiB5IFJlbmRlci4KCk1pIHByb3llY3RvIGFjdHVhbG1lbnRlOgoKwrcgZnVuY2lvbmEgbG9jYWxtZW50ZTsKwrcgZXN0w6EgZ3VhcmRhZG8gY29uIEdpdDsKwrcgZXN0w6EgYWxvamFkbyBlbiBHaXRIdWIuCgpRdWllcm8gY29uZWN0YXJsbyBjb24gUmVuZGVyIHkgb2J0ZW5lciB1bmEgVVJMIHDDumJsaWNhLgoKQWN0w7phIGNvbW8gbWkgaW5zdHJ1Y3RvciBkZSBkZXNwbGllZ3VlLgoKRXhwbMOtY2FtZToKCjEuIHF1w6kgc2lnbmlmaWNhIGRlc3BsZWdhciB1bmEgYXBsaWNhY2nDs247CjIuIHF1w6kgcmVsYWNpw7NuIGV4aXN0ZSBlbnRyZSBHaXRIdWIgeSBSZW5kZXI7CjMuIHF1w6kgdGlwbyBkZSBzZXJ2aWNpbyBuZWNlc2l0byBwYXJhIG1pIHByb3llY3RvOwo0LiBxdcOpIGNvbmZpZ3VyYWNpw7NuIGRlYm8gdXRpbGl6YXI7CjUuIGPDs21vIGNvbXByb2JhciBzaSBlbCBkZXNwbGllZ3VlIGZ1bmNpb27DszsKNi4gY8OzbW8gaW50ZXJwcmV0YXIgbG9zIGVycm9yZXMgc2kgZWwgZGVzcGxpZWd1ZSBmYWxsYS4KClF1aWVybyBhdmFuemFyIHBhc28gYSBwYXNvLgoKTm8gbWUgZGVzIGluc3RydWNjaW9uZXMgcXVlIGRlcGVuZGFuIGRlIGNvbmZpZ3VyYWNpb25lcyBxdWUgdG9kYXbDrWEgbm8gaGVtb3MgY29tcHJvYmFkby4KYGBgCgojIyMgUmVzdWx0YWRvCgpUdSBwcmltZXJhIGFwbGljYWNpw7NuIGVzdMOhIGRpc3BvbmlibGUgZW4gSW50ZXJuZXQuCgpFc3RlIGVzIG90cm8gc2FsdG8gY29uY2VwdHVhbDoKCmBgYHRleHQKY8OzZGlnbwrihpMKc2Vydmlkb3IK4oaTCkludGVybmV0CuKGkwp1c3VhcmlvCmBgYAoKLS0tCgojIyBQYXNvIDgg4oCUIENvbmVjdGEgdHUgYXBsaWNhY2nDs24gY29uIHVuYSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbAoKIyMjIE9iamV0aXZvCgpBaG9yYSB2YW1vcyBhIGluY29ycG9yYXIgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwgZGVudHJvIGRlbCBwcm95ZWN0by4KCkhhc3RhIGVzdGUgbW9tZW50byB1dGlsaXphbW9zIElBIHBhcmEgYXl1ZGFybm9zIGEgZGVzYXJyb2xsYXIuCgpBaG9yYSBsYSBJQSB0YW1iacOpbiBzZXLDoSBwYXJ0ZSBkZSBsYSBhcGxpY2FjacOzbiBxdWUgZXN0YW1vcyBjb25zdHJ1eWVuZG8uCgpFc3RhIGRpZmVyZW5jaWEgZXMgZnVuZGFtZW50YWwuCgpgYGB0ZXh0CklBIGNvbW8gY29waWxvdG8K4oaTCm5vcyBheXVkYSBhIGNvbnN0cnVpcgoKSUEgY29tbyBjb21wb25lbnRlCuKGkwpmb3JtYSBwYXJ0ZSBkZSBsbyBxdWUgY29uc3RydWltb3MKYGBgCgojIyMgQWNjaW9uZXMKCkRlcGVuZGllbmRvIGRlbCBwcm95ZWN0byBlbGVnaWRvLCBwb2RyZW1vczoKCi0gY3JlYXIgbyB1dGlsaXphciB1biBwcm95ZWN0byBlbiBHb29nbGUgQ2xvdWQ7Ci0gcmV2aXNhciBsb3MgY3LDqWRpdG9zIGRpc3BvbmlibGVzOwotIGNvbmZpZ3VyYXIgbGEgZmFjdHVyYWNpw7NuIG5lY2VzYXJpYTsKLSBoYWJpbGl0YXIgZWwgc2VydmljaW8gY29ycmVzcG9uZGllbnRlOwotIGNvbmZpZ3VyYXIgbGEgYXV0ZW50aWNhY2nDs247Ci0gb2J0ZW5lciBhY2Nlc28gYSB1bmEgQVBJOwotIHJlYWxpemFyIHVuYSBwcmltZXJhIHNvbGljaXR1ZDsKLSByZWNpYmlyIHVuYSByZXNwdWVzdGE7Ci0gbW9zdHJhciBlc2EgcmVzcHVlc3RhIGRlbnRybyBkZSBudWVzdHJhIGFwbGljYWNpw7NuLgoKRW4gZXN0ZSBwYXNvIGFwYXJlY2Vyw6FuIGNvbmNlcHRvcyBjb21vOgoKLSBBUEk7Ci0gYXV0ZW50aWNhY2nDs247Ci0gY3JlZGVuY2lhbGVzOwotIHBlcm1pc29zOwotIHZhcmlhYmxlcyBkZSBlbnRvcm5vOwotIGN1b3RhczsKLSBjb3N0b3MuCgoqKlVuYSBhZHZlcnRlbmNpYSBpbXBvcnRhbnRlIHNvYnJlIGxhcyBjbGF2ZXMuKiogVW5hIGNsYXZlIGRlIEFQSSBudW5jYSBkZWJlIGVzY3JpYmlyc2UgZW4gZWwgY8OzZGlnbyBxdWUgc2UgZWplY3V0YSBlbiBlbCBuYXZlZ2Fkb3IgKGVsIEhUTUwsIGVsIENTUyBvIGVsIEphdmFTY3JpcHQgZGVsIHNpdGlvKSwgcG9ycXVlIGN1YWxxdWllciBwZXJzb25hIHB1ZWRlIHZlcmxhIGFsIGluc3BlY2Npb25hciBsYSBww6FnaW5hLiBMYXMgbGxhbWFkYXMgYSBsYSBBUEkgZGViZW4gcGFzYXIgcG9yIHVuIHNlcnZpZG9yIHByb3BpbyBxdWUgZ3VhcmRlIGxhIGNsYXZlIGVuIHVuYSB2YXJpYWJsZSBkZSBlbnRvcm5vLiBTaSB0dSBwcm95ZWN0byBlcyBzb2xvIHVuIHNpdGlvIGVzdMOhdGljbywgbmVjZXNpdGFyw6FzIGFncmVnYXIgZXNhIHBpZXphIGludGVybWVkaWEuIFDDrWRlbGUgYSBsYSBJQSBxdWUgdGUgYXl1ZGUgYSBkaXNlw7FhcmxhLgoKTm8gbmVjZXNpdGFtb3MgYXByZW5kZXJsb3MgdG9kb3MgZGUgdW5hIHZlei4KCkxvcyBpcmVtb3MgY29tcHJlbmRpZW5kbyBwb3JxdWUgbmVjZXNpdGFtb3MgdXRpbGl6YXJsb3MuCgojIyMgUHJvbXB0IGRlIGFwcmVuZGl6YWplCgpgYGB0ZXh0ClF1aWVybyBjb25lY3RhciBtaSBhcGxpY2FjacOzbiB3ZWIgY29uIHVuIHNlcnZpY2lvIGRlIGludGVsaWdlbmNpYSBhcnRpZmljaWFsIG1lZGlhbnRlIHVuYSBBUEkuCgpFc3RveSBhcHJlbmRpZW5kbyBkZXNhcnJvbGxvIHkgbmVjZXNpdG8gcXVlIG1lIGd1w61lcyBwYXNvIGEgcGFzby4KCk1pIHByb3llY3RvIGVzdMOhIGFjdHVhbG1lbnRlOgoKwrcgZGVzYXJyb2xsYWRvIGxvY2FsbWVudGU7CsK3IHZlcnNpb25hZG8gY29uIEdpdDsKwrcgYWxvamFkbyBlbiBHaXRIdWI7CsK3IGRlc3BsZWdhZG8gZW4gUmVuZGVyLgoKUXVpZXJvIHV0aWxpemFyIEdvb2dsZSBDbG91ZCB5IGxvcyBzZXJ2aWNpb3MgZGUgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwgZGlzcG9uaWJsZXMgcGFyYSBtaSBjdWVudGEuCgpQcmltZXJvIGF5w7pkYW1lIGEgZGV0ZXJtaW5hcjoKCjEuIHF1w6kgc2VydmljaW8gbmVjZXNpdG87CjIuIHF1w6kgZGVibyBjb25maWd1cmFyOwozLiBxdcOpIGNyZWRlbmNpYWxlcyBvIHBlcm1pc29zIG5lY2VzaXRvOwo0LiBxdcOpIGluZm9ybWFjacOzbiBkZWJlIG1hbnRlbmVyc2UgcHJpdmFkYTsKNS4gY8OzbW8gdXRpbGl6YXIgdmFyaWFibGVzIGRlIGVudG9ybm87CjYuIGPDs21vIHJlYWxpemFyIHVuYSBwcmltZXJhIHNvbGljaXR1ZCBhIGxhIEFQSTsKNy4gY8OzbW8gcmVjaWJpciBsYSByZXNwdWVzdGE7CjguIGPDs21vIG1vc3RyYXJsYSBlbiBtaSBhcGxpY2FjacOzbi4KCk5vIGludmVudGVzIGNvbmZpZ3VyYWNpb25lcy4KCkFudGVzIGRlIGNhZGEgcGFzbywgZGltZSBxdcOpIGVzdGFtb3MgaW50ZW50YW5kbyBjb25zZWd1aXIgeSBwb3IgcXXDqS4KCkN1YW5kbyBuZWNlc2l0ZW1vcyB1dGlsaXphciBsYSB0ZXJtaW5hbCBvIHVuYSBDTEksIGRhbWUgZWwgY29tYW5kbyBleGFjdG8geSBleHBsw61jYW1lIHF1w6kgaGFjZS4KYGBgCgojIyMgUmVzdWx0YWRvCgpUdSBzaXRpbyBjb21pZW56YSBhIGNvbXVuaWNhcnNlIGNvbiB1bmEgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwuCgpMYSBhcGxpY2FjacOzbiB5YSBubyBzb2xhbWVudGUgcHJlc2VudGEgaW5mb3JtYWNpw7NuLgoKQWhvcmEgcHVlZGUgcHJvY2VzYXIgdW5hIHNvbGljaXR1ZCB5IHJlY2liaXIgdW5hIHJlc3B1ZXN0YSBkZSB1biBtb2RlbG8gZGUgSUEuCgotLS0KCiMjIFBhc28gOSDigJQgRGVzYXJyb2xsYSB1bmEgZnVuY2lvbmFsaWRhZCBwcm9waWEgY29uIElBIGNvbW8gY29waWxvdG8KCiMjIyBPYmpldGl2bwoKQWhvcmEgY29taWVuemEgbGEgcGFydGUgbcOhcyBpbXBvcnRhbnRlIGRlbCBlamVyY2ljaW8uCgpIYXN0YSBlc3RlIG1vbWVudG8gaGVtb3Mgc2VndWlkbyB1biBjYW1pbm8gcmVsYXRpdmFtZW50ZSBkZWZpbmlkby4KCkFob3JhIGRlYmVzIGRlY2lkaXIgcXXDqSBxdWllcmVzIHF1ZSBoYWdhIHR1IGFwbGljYWNpw7NuLgoKTGEgSUEgc2Vyw6EgdHUgY29waWxvdG8uCgpUw7ogZGVmaW5lcyBsYSBpbnRlbmNpw7NuLgoKTGEgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwgYXl1ZGEgYSB0cmFkdWNpciBlc2EgaW50ZW5jacOzbiBlbiBkZWNpc2lvbmVzIHTDqWNuaWNhcyB5IGPDs2RpZ28uCgojIyMgQWNjaW9uZXMKCjEuIERlY2lkZSB1bmEgbnVldmEgZnVuY2lvbmFsaWRhZC4KMi4gRXhwbMOtY2FsYSBlbiBsZW5ndWFqZSBuYXR1cmFsLgozLiBQaWRlIGEgbGEgSUEgcXVlIHRyYW5zZm9ybWUgdHUgaWRlYSBlbiB1bmEgZXNwZWNpZmljYWNpw7NuLgo0LiBQaWRlIHF1ZSBpZGVudGlmaXF1ZSBsb3MgYXJjaGl2b3MgcXVlIHNlcsOhIG5lY2VzYXJpbyBtb2RpZmljYXIuCjUuIFBpZGUgaW5zdHJ1Y2Npb25lcyB0w6ljbmljYXMuCjYuIEltcGxlbWVudGEgbG9zIGNhbWJpb3MuCjcuIFBydWViYSBsYSBmdW5jaW9uYWxpZGFkLgo4LiBMZWUgbG9zIGVycm9yZXMuCjkuIENvcnJpZ2UuCjEwLiBHdWFyZGEgdW5hIG51ZXZhIHZlcnNpw7NuIGNvbiBHaXQuCjExLiBTw7piZWxhIGEgR2l0SHViLgoxMi4gRGVzcGxpZWdhIG51ZXZhbWVudGUuCgpQb2RlbW9zIHJlcHJlc2VudGFyIGVsIHByb2Nlc28gYXPDrToKCmBgYHRleHQKaWRlYQrihpMKZXNwZWNpZmljYWNpw7NuCuKGkwppbnN0cnVjY2lvbmVzCuKGkwpjw7NkaWdvCuKGkwpwcnVlYmEK4oaTCmVycm9yCuKGkwpjb3JyZWNjacOzbgrihpMKR2l0CuKGkwpHaXRIdWIK4oaTClJlbmRlcgpgYGAKCkVzdGUgY2ljbG8gcHVlZGUgcmVwZXRpcnNlIG11Y2hhcyB2ZWNlcy4KClkgcHJlY2lzYW1lbnRlIGFow60gY29taWVuemEgZWwgdmVyZGFkZXJvIGRlc2Fycm9sbG8uCgojIyMgUHJvbXB0IGRlIGFwcmVuZGl6YWplCgpgYGB0ZXh0ClF1aWVybyBkZXNhcnJvbGxhciB1bmEgbnVldmEgZnVuY2lvbmFsaWRhZCBwYXJhIG1pIGFwbGljYWNpw7NuLgoKTGEgZnVuY2lvbmFsaWRhZCBxdWUgcXVpZXJvIGVzOgoKW0RFU0NSSUJFIEFRVcONIFRVIElERUFdCgpBY3TDumEgY29tbyBtaSBjb3BpbG90byBkZSBkZXNhcnJvbGxvLgoKTm8gcXVpZXJvIHF1ZSBzaW1wbGVtZW50ZSBlc2NyaWJhcyBjw7NkaWdvLgoKUXVpZXJvIHF1ZSBtZSBheXVkZXMgYSBkZXNhcnJvbGxhciBsYSBmdW5jaW9uYWxpZGFkIHNpZ3VpZW5kbyBlc3RlIHByb2Nlc286CgoxLiBjb21wcmVuZGVyIG1pIGludGVuY2nDs247CjIuIGNvbnZlcnRpcmxhIGVuIHVuYSBlc3BlY2lmaWNhY2nDs24gdMOpY25pY2E7CjMuIGlkZW50aWZpY2FyIHF1w6kgYXJjaGl2b3MgZGViZW4gbW9kaWZpY2Fyc2U7CjQuIGV4cGxpY2FyIHF1w6kgZGViZXLDrWEgY2FtYmlhciBlbiBjYWRhIGFyY2hpdm87CjUuIHByb3BvbmVyIHVuYSBpbXBsZW1lbnRhY2nDs24gc2VuY2lsbGE7CjYuIGVzY3JpYmlyIMO6bmljYW1lbnRlIGVsIGPDs2RpZ28gbmVjZXNhcmlvOwo3LiBpbmRpY2FybWUgY8OzbW8gcHJvYmFybG87CjguIGF5dWRhcm1lIGEgaW50ZXJwcmV0YXIgbG9zIGVycm9yZXM7CjkuIGNvcnJlZ2lybG9zIHNpIGFwYXJlY2VuLgoKTWFudMOpbiBlbCBjw7NkaWdvIG1vZHVsYXIsIGNvcnRvIHkgZsOhY2lsIGRlIHJldmlzYXIuCgpObyByZWVzY3JpYmFzIGFyY2hpdm9zIGNvbXBsZXRvcyBzaSBzb2xhbWVudGUgbmVjZXNpdGFtb3MgbW9kaWZpY2FyIHVuYSBwZXF1ZcOxYSBwYXJ0ZS4KCkluY2x1eWUgY29tZW50YXJpb3MgYnJldmVzIGVuIGxvcyBibG9xdWVzIGltcG9ydGFudGVzLgoKTm8gYWdyZWd1ZXMgZnVuY2lvbmFsaWRhZGVzIHF1ZSBubyB0ZSBoYXlhIHNvbGljaXRhZG8uCgpBbnRlcyBkZSBtb2RpZmljYXIgZWwgY8OzZGlnbywgZXhwbMOtY2FtZSBxdcOpIHZhbW9zIGEgaGFjZXIgeSBlc3BlcmEgbWkgY29uZmlybWFjacOzbi4KYGBgCgojIyMgUmVzdWx0YWRvCgpBaG9yYSBlc3TDoXMgZGVzYXJyb2xsYW5kbyB1bmEgZnVuY2lvbmFsaWRhZCBwcm9waWEuCgpMYSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCB5YSBubyBlcyBzb2xhbWVudGUgdW5hIGhlcnJhbWllbnRhIHF1ZSByZXNwb25kZSBwcmVndW50YXMuCgpTZSBjb252aWVydGUgZW4gdW4gY29waWxvdG8gZGVudHJvIGRlIHVuIHByb2Nlc28gZGUgZGVzYXJyb2xsby4KCi0tLQoKIyMgUGFzbyAxMCDigJQgUHVibGljYSB0dSBwcmltZXJhIGFwbGljYWNpw7NuCgojIyMgT2JqZXRpdm8KCkNlcnJhciBlbCBjaWNsbyBjb21wbGV0by4KCllhIG5vIGVzdGFtb3MgYXByZW5kaWVuZG8gaGVycmFtaWVudGFzIGFpc2xhZGFtZW50ZS4KCkVzdGFtb3MgaW50ZWdyw6FuZG9sYXMuCgojIyMgQWNjaW9uZXMKCkFudGVzIGRlIHB1YmxpY2FyIGxhIHZlcnNpw7NuIGZpbmFsOgoKMS4gcHJ1ZWJhIGxhIGFwbGljYWNpw7NuOwoyLiBjb21wcnVlYmEgbGFzIGZ1bmNpb25hbGlkYWRlcyBwcmluY2lwYWxlczsKMy4gcmV2aXNhIGxvcyBlcnJvcmVzOwo0LiB2ZXJpZmljYSBxdWUgbm8gZXhpc3RhbiBjcmVkZW5jaWFsZXMgZXhwdWVzdGFzOwo1LiBndWFyZGEgdW5hIHZlcnNpw7NuIGVzdGFibGUgY29uIEdpdDsKNi4gc3ViZSBsYSB2ZXJzacOzbiBhIEdpdEh1YjsKNy4gZGVzcGxpZWdhIG51ZXZhbWVudGUgZW4gUmVuZGVyOwo4LiBhYnJlIGxhIFVSTCBww7pibGljYTsKOS4gcHJ1ZWJhIGxhIGFwbGljYWNpw7NuIGRlc2RlIG90cm8gZGlzcG9zaXRpdm87CjEwLiBjb21wYXJ0ZSBlbCByZXN1bHRhZG8gY29uIG90cmEgcGVyc29uYS4KCkxhIHNlY3VlbmNpYSBjb21wbGV0YSBlczoKCmBgYHRleHQKSURFQQrihpMKVEVSTVVYCuKGkwpBUkNISVZPUwrihpMKSFRNTCArIENTUyArIEpBVkFTQ1JJUFQK4oaTCkdJVArihpMKR0lUSFVCCuKGkwpSRU5ERVIK4oaTCkFQSQrihpMKR09PR0xFIENMT1VECuKGkwpJTlRFTElHRU5DSUEgQVJUSUZJQ0lBTArihpMKQVBMSUNBQ0nDk04K4oaTClVTVUFSSU8KYGBgCgpZIGRldHLDoXMgZGUgdG9kbyBlc3RvIGV4aXN0ZSB1biBwcm9jZXNvIG11Y2hvIG3DoXMgaW1wb3J0YW50ZToKCmBgYHRleHQKcHJlZ3VudGEK4oaTCmlkZWEK4oaTCmFjY2nDs24K4oaTCnJlc3VsdGFkbwrihpMKZXJyb3IK4oaTCmludGVycHJldGFjacOzbgrihpMKY29ycmVjY2nDs24K4oaTCmFwcmVuZGl6YWplCuKGkwpudWV2YSBhY2Npw7NuCmBgYAoKLS0tCgojIyBMbyBxdWUgYWNhYmFzIGRlIGFwcmVuZGVyCgpFcyBwb3NpYmxlIHF1ZSBhbCBjb21lbnphciBoYXlhcyBwZW5zYWRvIHF1ZSBlc3RlIGVqZXJjaWNpbyBjb25zaXN0w61hIGVuIGFwcmVuZGVyOgoKLSBUZXJtdXg7Ci0gR2l0OwotIEdpdEh1YjsKLSBSZW5kZXI7Ci0gSFRNTDsKLSBDU1M7Ci0gSmF2YVNjcmlwdDsKLSBBUElzOwotIEdvb2dsZSBDbG91ZDsKLSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbC4KClBlcm8gZXNlIG5vIGVyYSByZWFsbWVudGUgZWwgb2JqZXRpdm8uCgpFbCBvYmpldGl2byBlcmEgZXhwZXJpbWVudGFyIHVuIHByb2Nlc28gY29tcGxldG8gZGUgZGVzYXJyb2xsby4KCkFob3JhIHNhYmVzIHF1ZSB1bmEgYXBsaWNhY2nDs24gcHVlZGUgY29tZW56YXIgY29uIHVuYSBpZGVhIGV4cHJlc2FkYSBlbiBsZW5ndWFqZSBuYXR1cmFsLgoKRXNhIGlkZWEgcHVlZGUgdHJhbnNmb3JtYXJzZSBlbiB1bmEgZXNwZWNpZmljYWNpw7NuLgoKTGEgZXNwZWNpZmljYWNpw7NuIHB1ZWRlIGNvbnZlcnRpcnNlIGVuIGPDs2RpZ28uCgpFbCBjw7NkaWdvIHB1ZWRlIG9yZ2FuaXphcnNlIGVuIGFyY2hpdm9zLgoKTG9zIGFyY2hpdm9zIHB1ZWRlbiB2ZXJzaW9uYXJzZS4KCkxhcyB2ZXJzaW9uZXMgcHVlZGVuIGFsbWFjZW5hcnNlIGVuIEdpdEh1Yi4KCkVsIHByb3llY3RvIHB1ZWRlIGRlc3BsZWdhcnNlIGVuIHVuIHNlcnZpZG9yLgoKRWwgc2Vydmlkb3IgcHVlZGUgY29tdW5pY2Fyc2UgY29uIHVuYSBBUEkuCgpMYSBBUEkgcHVlZGUgY29uZWN0YXJzZSBjb24gdW4gbW9kZWxvIGRlIGludGVsaWdlbmNpYSBhcnRpZmljaWFsLgoKWSB0b2RvIGVzZSBzaXN0ZW1hIHB1ZWRlIHRlcm1pbmFyIGNvbnZlcnRpZG8gZW4gdW5hIGFwbGljYWNpw7NuIHF1ZSBvdHJhIHBlcnNvbmEgcHVlZGUgdXRpbGl6YXIuCgotLS0KCiMjIEVsIGPDs2RpZ28gY29tbyBjb252ZXJzYWNpw7NuIGVudHJlIGNvbXBvbmVudGVzCgpVbmEgZGUgbGFzIGlkZWFzIG3DoXMgaW1wb3J0YW50ZXMgcXVlIGRlYmVzIGNvbnNlcnZhciBlcyBxdWUgdW5hIGFwbGljYWNpw7NuIG5vIGVzIG5lY2VzYXJpYW1lbnRlIHVuIMO6bmljbyBibG9xdWUgZGUgY8OzZGlnby4KClB1ZWRlIGVzdGFyIGZvcm1hZGEgcG9yIGRpZmVyZW50ZXMgY29tcG9uZW50ZXMuCgpQb3IgZWplbXBsbzoKCmBgYHRleHQKbmF2ZWdhZG9yCuKGkwpmcm9udGVuZArihpMKYmFja2VuZArihpMKQVBJCuKGkwptb2RlbG8gZGUgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwKYGBgCgpDYWRhIGNvbXBvbmVudGUgY3VtcGxlIHVuYSBmdW5jacOzbi4KClkgbG9zIGNvbXBvbmVudGVzIG5lY2VzaXRhbiBjb211bmljYXJzZSBkZSBhY3VlcmRvIGNvbiBkZXRlcm1pbmFkYXMgcmVnbGFzLgoKUG9yIGVzbywgY3VhbmRvIGRlc2Fycm9sbGVzIHByb3llY3RvcyBtw6FzIGNvbXBsZWpvcywgc2Vyw6EgaW1wb3J0YW50ZSBhcHJlbmRlciBhIHBlbnNhciBlbiB0w6lybWlub3MgZGU6CgotIGVudHJhZGFzOwotIHNhbGlkYXM7Ci0gZnVuY2lvbmVzOwotIHJlc3BvbnNhYmlsaWRhZGVzOwotIGludGVyZmFjZXM7Ci0gY29udHJhdG9zOwotIGRhdG9zOwotIGVycm9yZXMuCgpObyBuZWNlc2l0YXMgZG9taW5hciBlc3RvcyBjb25jZXB0b3MgYWhvcmEuCgpQZXJvIHlhIGhhcyB2aXN0byBwb3IgcHJpbWVyYSB2ZXogY8OzbW8gYXBhcmVjZW4gZW4gdW4gcHJveWVjdG8gcmVhbC4KCi0tLQoKIyMgRWwgcHJpbmNpcGlvIGRlIGxvcyBwZXF1ZcOxb3MgY2FtYmlvcwoKQSBtZWRpZGEgcXVlIHR1cyBwcm95ZWN0b3MgY3JlemNhbiwgYXBhcmVjZXLDoSB1bmEgcmVnbGEgZXNwZWNpYWxtZW50ZSDDunRpbDoKCj4gRXMgbWVqb3IgaGFjZXIgdW4gY2FtYmlvIHBlcXVlw7FvIHF1ZSBpbnRlbnRhciB0cmFuc2Zvcm1hciB0b2RvIGVsIHByb3llY3RvIGRlIHVuYSBzb2xhIHZlei4KClVuIGNhbWJpbyBwZXF1ZcOxbyBlcyBtw6FzIGbDoWNpbCBkZToKCi0gY29tcHJlbmRlcjsKLSBwcm9iYXI7Ci0gcmV2aXNhcjsKLSBjb3JyZWdpcjsKLSBleHBsaWNhcjsKLSBndWFyZGFyOwotIHJldmVydGlyLgoKUG9yIGVzbywgY3VhbmRvIHRyYWJhamVzIGNvbiB1bmEgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwsIGV2aXRhIHBlZGlybGU6CgrCq1JlZXNjcmliZSB0b2RvIG1pIHByb3llY3RvIHkgYWdyZWdhIGVzdGFzIHZlaW50ZSBmdW5jaW9uYWxpZGFkZXMuwrsKCkVzIHByZWZlcmlibGUgdHJhYmFqYXIgYXPDrToKCmBgYHRleHQKdW5hIGludGVuY2nDs24K4oaTCnVuIGNhbWJpbwrihpMKdW5hIHBydWViYQrihpMKdW4gcmVzdWx0YWRvCuKGkwpzaWd1aWVudGUgY2FtYmlvCmBgYAoKRXN0byByZWR1Y2UgbG9zIGVycm9yZXMgeSBoYWNlIHF1ZSB0YW50byB0w7ogY29tbyBsYSBJQSBwdWVkYW4gY29tcHJlbmRlciBtZWpvciBsbyBxdWUgZXN0w6Egb2N1cnJpZW5kby4KCi0tLQoKIyMgRWwgY8OzZGlnbyB0YW1iacOpbiBuZWNlc2l0YSBtZW1vcmlhCgpBIG1lZGlkYSBxdWUgdW4gcHJveWVjdG8gY3JlY2UsIHlhIG5vIGJhc3RhIGNvbiByZWNvcmRhciBtZW50YWxtZW50ZSBjw7NtbyBmdW5jaW9uYS4KCk5lY2VzaXRhbW9zIG1lbW9yaWEgZXh0ZXJuYS4KCkVzYSBtZW1vcmlhIHB1ZWRlIGVzdGFyIGZvcm1hZGEgcG9yOgoKLSBhcmNoaXZvczsKLSBjb21lbnRhcmlvczsKLSBSRUFETUU7Ci0gZG9jdW1lbnRhY2nDs247Ci0gY29udHJhdG9zOwotIGVzcGVjaWZpY2FjaW9uZXM7Ci0gaGlzdG9yaWFsIGRlIEdpdDsKLSBtZW5zYWplcyBkZSBjb21taXQ7Ci0gaW5zdHJ1Y2Npb25lcyBwYXJhIGxhcyBJQS4KCkVzdG8gZXMgZXNwZWNpYWxtZW50ZSBpbXBvcnRhbnRlIGN1YW5kbyB0cmFiYWphbW9zIGNvbiBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbC4KClVuYSBJQSBwdWVkZSBvbHZpZGFyIHBhcnRlIGRlbCBjb250ZXh0by4KClBvciBlc28sIG5vIGRlYmVtb3MgZGVwZW5kZXIgZXhjbHVzaXZhbWVudGUgZGUgbGEgbWVtb3JpYSBkZSB1bmEgY29udmVyc2FjacOzbi4KClBvZGVtb3MgY29uc3RydWlyIHVuYSBtZW1vcmlhIGV4dGVybmEgZGVsIHByb3llY3RvLgoKRWwgcHJveWVjdG8gcHVlZGUgY29udGVuZXIgZG9jdW1lbnRvcyBxdWUgZXhwbGlxdWVuOgoKLSBxdcOpIGhhY2UgY2FkYSBwYXJ0ZTsKLSBwb3IgcXXDqSBleGlzdGU7Ci0gY8OzbW8gZGViZSBjb21wb3J0YXJzZTsKLSBxdcOpIGFjdWVyZG9zIGRlYmVuIHJlc3BldGFyc2U7Ci0gcXXDqSBjb3NhcyBubyBkZWJlbiBtb2RpZmljYXJzZS4KCkRlIGVzdGEgbWFuZXJhLCBsYSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCBwdWVkZSB2b2x2ZXIgYSBjb25zdWx0YXIgbGEgaW5mb3JtYWNpw7NuIG5lY2VzYXJpYSBjdWFuZG8gbGEgbmVjZXNpdGUuCgotLS0KCiMjIExhIGludGVsaWdlbmNpYSBhcnRpZmljaWFsIGNvbW8gY29waWxvdG8KCkR1cmFudGUgZXN0ZSBlamVyY2ljaW8gcHVlZGVzIGRlc2N1YnJpciB1bmEgZm9ybWEgY29tcGxldGFtZW50ZSBkaWZlcmVudGUgZGUgYXByZW5kZXIgdGVjbm9sb2fDrWEuCgpFbiBsdWdhciBkZSBwcmVndW50YXI6CgrCq8K/Q8OzbW8gYXByZW5kbyBwcm9ncmFtYWNpw7NuP8K7CgpwdWVkZXMgY29tZW56YXIgcHJlZ3VudGFuZG86CgrCq8K/UXXDqSBuZWNlc2l0byBhcHJlbmRlciBwYXJhIGhhY2VyIGVzdG8/wrsKCkxhIGRpZmVyZW5jaWEgcGFyZWNlIHBlcXVlw7FhLgoKUGVybyBjYW1iaWEgY29tcGxldGFtZW50ZSBlbCBwcm9jZXNvLgoKTGEgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwgcHVlZGUgYXl1ZGFydGUgYToKCi0gdHJhZHVjaXIgdW5hIGludGVuY2nDs24gZW4gdW5hIGVzcGVjaWZpY2FjacOzbjsKLSBleHBsaWNhciBjb25jZXB0b3M7Ci0gZ2VuZXJhciBjw7NkaWdvOwotIGV4cGxpY2FyIGPDs2RpZ28gZXhpc3RlbnRlOwotIHByb2R1Y2lyIGNvbWFuZG9zOwotIGludGVycHJldGFyIGVycm9yZXM7Ci0gcmV2aXNhciBtb2RpZmljYWNpb25lczsKLSBwcm9wb25lciBhbHRlcm5hdGl2YXM7Ci0gZG9jdW1lbnRhciBlbCBwcm95ZWN0bzsKLSBheXVkYXJ0ZSBhIHByb2JhcjsKLSBheXVkYXJ0ZSBhIGRlcHVyYXIuCgpQZXJvIHTDuiBzaWd1ZXMgc2llbmRvIHF1aWVuIGRlY2lkZToKCnF1w6kgcXVpZXJlcyBjb25zdHJ1aXIuCgotLS0KCiMjIE5vIG5lY2VzaXRhcyBlbnRlbmRlcmxvIHRvZG8gcGFyYSBjb21lbnphcgoKQ3VhbmRvIGFwYXJlemNhbiBwYWxhYnJhcyBxdWUgbm8gY29tcHJlbmRlcywgbm8gdGUgZGV0ZW5nYXMgaW5tZWRpYXRhbWVudGUuCgpQcmVnw7pudGF0ZToKCsK/TmVjZXNpdG8gY29tcHJlbmRlciBlc3RvIGFob3JhIHBhcmEgY29udGludWFyPwoKU2kgbGEgcmVzcHVlc3RhIGVzIHPDrSwgYXByZW5kZSBlc2UgY29uY2VwdG8uCgpTaSBsYSByZXNwdWVzdGEgZXMgbm8sIHB1ZWRlcyBjb250aW51YXIgeSB2b2x2ZXIgcG9zdGVyaW9ybWVudGUuCgpFbCBkZXNhcnJvbGxvIHRlY25vbMOzZ2ljbyB0aWVuZSBtdWNoYXMgY2FwYXMuCgpObyBuZWNlc2l0YXMgZG9taW5hciB0b2RhcyBzaW11bHTDoW5lYW1lbnRlLgoKUHVlZGVzIGFwcmVuZGVyOgoKbG8gbmVjZXNhcmlvCnBhcmEgZWwgc2lndWllbnRlIHBhc28KClkgZGVzcHXDqXM6CgpsbyBuZWNlc2FyaW8KcGFyYSBlbCBwYXNvIHNpZ3VpZW50ZS4KCkFzw60gc2UgY29uc3RydXllIHByb2dyZXNpdmFtZW50ZSB1bmEgY29tcHJlbnNpw7NuIG3DoXMgcHJvZnVuZGEuCgotLS0KCiMjIERlIGNvbnN1bWlkb3IgYSBjb25zdHJ1Y3RvcgoKQWwgY29tZW56YXIgZXN0ZSBjdXJzbyBxdWl6w6FzIGxhIHRlY25vbG9nw61hIHBvZMOtYSBwYXJlY2VyIGFsZ28gcXVlIG90cmFzIHBlcnNvbmFzIGNvbnN0cnXDrWFuLgoKTGFzIGFwbGljYWNpb25lcyBlc3RhYmFuIGhlY2hhcy4KCkxvcyBzZXJ2aWRvcmVzIGVzdGFiYW4gY29uZmlndXJhZG9zLgoKTGFzIHDDoWdpbmFzIGV4aXN0w61hbi4KCkxhcyBpbnRlbGlnZW5jaWFzIGFydGlmaWNpYWxlcyBmdW5jaW9uYWJhbi4KCkxvcyBzaXN0ZW1hcyBwYXJlY8OtYW4gZGVtYXNpYWRvIGNvbXBsZWpvcyBwYXJhIGludGVydmVuaXIgZW4gZWxsb3MuCgpBaG9yYSBoYXMgdmlzdG8gb3RyYSBwb3NpYmlsaWRhZC4KClB1ZWRlcyBhYnJpciB1bmEgdGVybWluYWwuCgpQdWVkZXMgY3JlYXIgdW5hIGNhcnBldGEuCgpQdWVkZXMgY3JlYXIgdW4gYXJjaGl2by4KClB1ZWRlcyBtb2RpZmljYXIgY8OzZGlnby4KClB1ZWRlcyBndWFyZGFyIHVuYSB2ZXJzacOzbi4KClB1ZWRlcyBzdWJpcmxhIGEgR2l0SHViLgoKUHVlZGVzIGRlc3BsZWdhcmxhLgoKUHVlZGVzIGNvbmVjdGFyIHVuYSBBUEkuCgpQdWVkZXMgdXRpbGl6YXIgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwuCgpQdWVkZXMgY29uc3RydWlyIHVuYSBhcGxpY2FjacOzbi4KCkxhIGRpc3RhbmNpYSBlbnRyZToKCsKrdXRpbGl6byB1bmEgdGVjbm9sb2fDrWHCuwoKeQoKwqtwdWVkbyBjb25zdHJ1aXIgY29uIGVzYSB0ZWNub2xvZ8OtYcK7CgplcyBtdWNobyBtZW5vciBkZSBsbyBxdWUgaW5pY2lhbG1lbnRlIHBhcmVjZS4KCkVzdMOhIGZvcm1hZGEgcG9yIHBlcXVlw7FvcyBwYXNvcy4KCi0tLQoKIyMgQ29uZXhpb25lcwoKRXN0ZSBkb2N1bWVudG8gY2llcnJhIGVsIHJlY29ycmlkbyBkZSBBbGZhYmV0aXphY2nDs24gRGlnaXRhbCBwYXJhIGh1bWFuaXN0YXMgeSBwb25lIGVuIHByw6FjdGljYSBsbyBxdWUgbG9zIGFudGVyaW9yZXMgZXhwbGljYW4uCgotICoqSW50ZWxpZ2VuY2lhIGFydGlmaWNpYWw6IHF1w6kgZXMgeSBxdcOpIG5vIGVzOioqIHF1w6kgcHVlZGUgeSBxdcOpIG5vIHB1ZWRlIGhhY2VyIGxhIElBIHF1ZSB1c2Fyw6FzIGNvbW8gY29waWxvdG8uCi0gKipQZW5zYXIgY29uIElBIHNpbiBkZWphciBxdWUgbGEgSUEgcGllbnNlIHBvciB0aToqKiBlbCBjcml0ZXJpbyBxdWUgZGViZXMgY29uc2VydmFyIGR1cmFudGUgdG9kbyBlbCBlamVyY2ljaW8uCi0gKipDb252ZXJzYXIgY29uIHVuYSBJQTogZGVsIHByb21wdCBhIGxhIGNvbGFib3JhY2nDs246KiogY8OzbW8gY29uc3RydWlyIGxvcyBwcm9tcHRzIGRlIGNhZGEgcGFzby4KLSAqKkVsIEFsZ29yaXRtbyBkZWwgQ2FydGVybzoqKiBlbCBwcmluY2lwaW8gcXVlIG9yZ2FuaXphIGVsIHRyYWJham8gY29uIHZhcmlhcyBJQSB5IGV4aWdlIHZlcmlmaWNhciBlbiBlbCBtdW5kbyByZWFsLgotICoqQ3JlYXIgY29uIElBOiBkZWwgdGV4dG8gYWwgcHJveWVjdG86KiogY8OzbW8gdW5hIGlkZWEgc2UgY29udmllcnRlIGVuIHVuIHNpc3RlbWEsIGNvbiBjb250cmF0b3MsIHBydWViYXMgeSBkb2N1bWVudGFjacOzbi4KLSAqKkhlcnJhbWllbnRhcyBkZSBEZXNhcnJvbGxvOioqIGVsIG1hcGEgZGUgbGFzIGhlcnJhbWllbnRhcyBxdWUgYXF1w60gdXNhcyBwb3IgcHJpbWVyYSB2ZXouCi0gKipEZXNhcnJvbGxvIGNvbiB1biBlcXVpcG8gZGUgaW50ZWxpZ2VuY2lhcyBhcnRpZmljaWFsZXM6KiogY8OzbW8gc2VndWlyIGN1YW5kbyBlbCBwcm95ZWN0byBjcmV6Y2EgeSBuZWNlc2l0ZXMgdmFyaW9zIHJvbGVzLgoKIyMgUGFyYSByZWNvcmRhcgoKRWwgb2JqZXRpdm8gZGUgZXN0ZSBlamVyY2ljaW8gbm8gZXJhIGNvbnZlcnRpcnRlIGVuIHByb2dyYW1hZG9yIHByb2Zlc2lvbmFsLgoKRXJhIGRhcnRlIHVuYSBleHBlcmllbmNpYSBkaWZlcmVudGU6CgpsYSBleHBlcmllbmNpYSBkZSBjb25zdHJ1aXIuCgpDb21lbnphc3RlIGNvbiB1bmEgaWRlYS4KCkRlc3B1w6lzIGFwcmVuZGlzdGUgYSBhYnJpciB1biBlc3BhY2lvIGRlIHRyYWJham8uCgpDcmVhc3RlIGFyY2hpdm9zLgoKRXNjcmliaXN0ZSBjw7NkaWdvLgoKVmlzdGUgYXBhcmVjZXIgdW5hIHDDoWdpbmEuCgpHdWFyZGFzdGUgdmVyc2lvbmVzLgoKU3ViaXN0ZSB0dSBwcm95ZWN0by4KCkxvIHB1YmxpY2FzdGUuCgpDb25lY3Rhc3RlIHVuYSBBUEkuCgpJbmNvcnBvcmFzdGUgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwuCgpEZXNhcnJvbGxhc3RlIHVuYSBmdW5jaW9uYWxpZGFkLgoKWSBmaW5hbG1lbnRlIHB1YmxpY2FzdGUgdW5hIGFwbGljYWNpw7NuLgoKUXVpesOhcyB0b2RhdsOtYSBubyBjb21wcmVuZGFzIGNvbXBsZXRhbWVudGUgY8OzbW8gZnVuY2lvbmEgY2FkYSBjb21wb25lbnRlLgoKTm8gaW1wb3J0YS4KCkFob3JhIHNhYmVzIGFsZ28gcXVlIGFudGVzIG5vIHNhYsOtYXM6CgpwdWVkZXMgZW50cmFyIGVuIHVuIHByb2Nlc28gZGUgZGVzYXJyb2xsbyB0ZWNub2zDs2dpY28uCgpZIHB1ZWRlcyBoYWNlcmxvIGFjb21wYcOxYWRvIHBvciBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbC4KCkxhIGlkZWEgZnVuZGFtZW50YWwgZGUgZXN0ZSBjdXJzbyBwdWVkZSByZXN1bWlyc2UgYXPDrToKCj4gTm8gbmVjZXNpdGFzIGFwcmVuZGVyIHRvZG8gc29icmUgdGVjbm9sb2fDrWEgcGFyYSBjb21lbnphciBhIGNvbnN0cnVpciBjb24gZWxsYS4gTmVjZXNpdGFzIGFwcmVuZGVyIGxvIHN1ZmljaWVudGUgcGFyYSBkYXIgZWwgc2lndWllbnRlIHBhc28uCgpZIGVudG9uY2VzIG9jdXJyZSBhbGdvIHF1ZSBhbCBwcmluY2lwaW8gY2FzaSBubyBzZSBub3RhLgoKQXByZW5kZXMgdW4gY29tYW5kby4KCkRlc3B1w6lzIG90cm8uCgpBcHJlbmRlcyBhIGVuY29udHJhciB1biBhcmNoaXZvLgoKQXByZW5kZXMgYSBsZWVyIHVuIGVycm9yLgoKQXByZW5kZXMgYSBwcmVndW50YXIgbWVqb3IuCgpBcHJlbmRlcyBhIG1vZGlmaWNhciB1bmEgbMOtbmVhLgoKQXByZW5kZXMgYSBndWFyZGFyIHVuYSB2ZXJzacOzbi4KCkFwcmVuZGVzIGEgZGVzcGxlZ2FyLgoKQXByZW5kZXMgYSBjb25lY3RhciB1bmEgQVBJLgoKQXByZW5kZXMgYSB0cmFiYWphciBjb24gdW5hIGludGVsaWdlbmNpYSBhcnRpZmljaWFsLgoKWSwgbWllbnRyYXMgY3Jlw61hcyBxdWUgZXN0YWJhcyBzaW1wbGVtZW50ZSBhcHJlbmRpZW5kbyBoZXJyYW1pZW50YXMsIGVzdGFiYXMgYXByZW5kaWVuZG8gYWxnbyBtdWNobyBtw6FzIGltcG9ydGFudGU6Cgpjw7NtbyBjb252ZXJ0aXIgdW5hIGlkZWEgZW4gYWxnbyBxdWUgZnVuY2lvbmEuCgotLS0KCiMjIENpZXJyZSBkZWwgQ3Vyc28gSW5pY2lhbAoKRXN0ZSBlamVyY2ljaW8gY2llcnJhIGVsIHJlY29ycmlkbyBpbmljaWFsIGRlIEFsZmFiZXRpemFjacOzbiBEaWdpdGFsIHBhcmEgaHVtYW5pc3Rhcy4KCk5vIHBvcnF1ZSBoYXlhcyBhcHJlbmRpZG8gdG9kbyBsbyBuZWNlc2FyaW8gcGFyYSBkZXNhcnJvbGxhciBzb2Z0d2FyZS4KClNpbm8gcG9ycXVlIHlhIGhhcyBhdHJhdmVzYWRvIGxhIHByaW1lcmEgZnJvbnRlcmEuCgpMYSBmcm9udGVyYSBlbnRyZToKCnVzYXIgdGVjbm9sb2fDrWEKCnkKCmNvbnN0cnVpciBjb24gdGVjbm9sb2fDrWEuCgpBIHBhcnRpciBkZSBhcXXDrSBjb21pZW56YSB1biB0ZXJyaXRvcmlvIG11Y2hvIG3DoXMgYW1wbGlvLgoKUHVlZGVzIHByb2Z1bmRpemFyIGVuIHByb2dyYW1hY2nDs24uCgpQdWVkZXMgYXByZW5kZXIgYmFzZXMgZGUgZGF0b3MuCgpQdWVkZXMgZXN0dWRpYXIgQVBJcy4KClB1ZWRlcyBkZXNhcnJvbGxhciBhcGxpY2FjaW9uZXMgbcOzdmlsZXMuCgpQdWVkZXMgdHJhYmFqYXIgY29uIGludGVsaWdlbmNpYSBhcnRpZmljaWFsLgoKUHVlZGVzIGF1dG9tYXRpemFyIHByb2Nlc29zLgoKUHVlZGVzIGNvbnN0cnVpciBoZXJyYW1pZW50YXMgcGFyYSBpbnZlc3RpZ2FjacOzbi4KClB1ZWRlcyBjcmVhciBwbGF0YWZvcm1hcyBlZHVjYXRpdmFzLgoKUHVlZGVzIGRlc2Fycm9sbGFyIHByb3llY3RvcyBwYXJhIHR1IGNvbXVuaWRhZC4KClBlcm8geWEgbm8gcGFydGVzIGRlc2RlIGFmdWVyYS4KCkFob3JhIHNhYmVzIGPDs21vIGVudHJhci4KClkgZXNhIGVyYSBsYSB2ZXJkYWRlcmEgZmluYWxpZGFkIGRlIGVzdGUgY3Vyc28uCgpBcHJlbmRlciBoYWNpZW5kby4KQ29uc3RydWlyIHBhcmEgYXByZW5kZXIuClkgYXByZW5kZXIgbG8gbmVjZXNhcmlvIHBhcmEgcG9kZXIgY29uc3RydWlyIGxvIHNpZ3VpZW50ZS4K"

# ======================= PROGRAMA =======================
import shutil, sys, base64
BACKUP = '.backup_primer_proyecto'
DOC_FILE = 'crea-tu-primer-proyecto-con-ia.md'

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
    print('No se cambio nada. Para aplicar:  python3 instalar_primer_proyecto.py --aplicar')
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
    print('Listo. Copia de seguridad en %s/ (deshacer: python3 instalar_primer_proyecto.py --undo).' % BACKUP)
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

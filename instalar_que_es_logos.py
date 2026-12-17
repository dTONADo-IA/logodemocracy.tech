#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
instalar_que_es_logos.py - Alinea "¿Qué es LOGOS y cuál es su función?" con el instrumento real y lo divide en partes de ~5 min.

  python3 instalar_que_es_logos.py --plan      muestra que haria (no cambia nada)
  python3 instalar_que_es_logos.py --aplicar   aplica (copia de seguridad en .backup_que_es_logos/)
  python3 instalar_que_es_logos.py --undo      deshace todo

Reescribe lo que no coincidia con el codigo (Comprension mutua y steelman, abstencion de sintesis, bloqueo de la validacion,
incertidumbres), junta los cuatro avisos "Estado actual" en una seccion, agrega "Limites" y "Conexiones", y redibuja el diagrama.
Antes de aplicar comprueba que app.js use el motor actual (logosEvaluationPipeline); si no, se detiene.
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

DOC_B64 = "IyDCv1F1w6kgZXMgTE9HT1MgeSBjdcOhbCBlcyBzdSBmdW5jacOzbiBlbiBMb2dvRGVtb2NyYWN5PwoKIyMgUHJlZ3VudGEgY2VudHJhbAoKwr9Dw7NtbyBwdWVkZSB1bmEgdGVjbm9sb2fDrWEgYXl1ZGFyIGEgbGFzIHBlcnNvbmFzIGEgY29tcHJlbmRlciByZWFsbWVudGUgdW4gZGVzYWN1ZXJkbyBzaW4gZGVjaWRpciBxdWnDqW4gdGllbmUgcmF6w7NuIG5pIG9ibGlnYXJsYXMgYSBsbGVnYXIgYSB1biBjb25zZW5zbz8KCiMjIElkZWEgY2VudHJhbAoKTE9HT1MgZXMgbGEgaW5mcmFlc3RydWN0dXJhIGRpYWzDqWN0aWNhIGRlIExvZ29EZW1vY3JhY3kuCgpTdSBmdW5jacOzbiBlcyBheXVkYXIgYSBjb21wcmVuZGVyIHF1w6kgaGF5IHJlYWxtZW50ZSBkZXRyw6FzIGRlIGRvcyBwb3NpY2lvbmVzIGRpZmVyZW50ZXMuCgpFbiBsdWdhciBkZSBkZXRlcm1pbmFyIHF1acOpbiB0aWVuZSByYXrDs24sIExPR09TIHJlY29uc3RydXllIGxvcyBhcmd1bWVudG9zIGRlIGNhZGEgbGFkbywgcGVybWl0ZSBjb21wcm9iYXIgc2kgZnVlcm9uIGNvbXByZW5kaWRvcyBjb3JyZWN0YW1lbnRlLCBpZGVudGlmaWNhIGFjdWVyZG9zLCBkZXNhY3VlcmRvcyB5IHN1cHVlc3RvcyBjb21wYXJ0aWRvcywgeSBleGFtaW5hIGxhIG5hdHVyYWxlemEgZGUgbGFzIGRpZmVyZW5jaWFzLgoKVGFtYmnDqW4gcHVlZGUgZW5jb250cmFyIHB1bnRvcyBkZSBjb252ZXJnZW5jaWEgeSBleHBsb3JhciBudWV2YXMgcG9zaWJpbGlkYWRlcyBxdWUgbm8gYXBhcmVjZW4gY3VhbmRvIGNhZGEgcG9zaWNpw7NuIHNlIGRlZmllbmRlIHBvciBzZXBhcmFkby4KClBvciBlc286Cgo+ICJMT0dPUyBubyBkZWNpZGUgcXVpw6luIGdhbmEuIEVudHJlZ2EgdW4gbWFwYSBwYXJhIGNvbXByZW5kZXIgbWVqb3IgZWwgZGVzYWN1ZXJkby4iCgotLS0KCiMjIDEuIEVsIHByb2JsZW1hIHF1ZSBpbnRlbnRhIGFib3JkYXIKClVuYSBwYXJ0ZSBpbXBvcnRhbnRlIGRlIGxvcyBjb25mbGljdG9zIHDDumJsaWNvcyBvY3VycmUgcG9ycXVlIGxhcyBwZXJzb25hcyBkaXNjdXRlbiBzaW4gY29tcHJlbmRlciBjb21wbGV0YW1lbnRlIGxhIHBvc2ljacOzbiBkZSBsYSBvdHJhLgoKRG9zIHBlcnNvbmFzIHB1ZWRlbiB1dGlsaXphciBsYXMgbWlzbWFzIHBhbGFicmFzIHBhcmEgcmVmZXJpcnNlIGEgY29zYXMgZGlmZXJlbnRlcy4KClRhbWJpw6luIHB1ZWRlbiBjb21wYXJ0aXIgZGV0ZXJtaW5hZG9zIG9iamV0aXZvcyB5IGRpc2NyZXBhciBzb2xhbWVudGUgcmVzcGVjdG8gZGUgY8OzbW8gYWxjYW56YXJsb3MuCgpQdWVkZW4gZXN0YXIgZGUgYWN1ZXJkbyBzb2JyZSBsb3MgaGVjaG9zLCBwZXJvIGludGVycHJldGFyIGRlIG1hbmVyYSBkaWZlcmVudGUgc3VzIGNvbnNlY3VlbmNpYXMuCgpPIHB1ZWRlbiBkaXNjdXRpciBzb2JyZSBsb3MgaGVjaG9zIGN1YW5kbywgZW4gcmVhbGlkYWQsIG1hbnRpZW5lbiB1bmEgZGlmZXJlbmNpYSBkZSB2YWxvcmVzLgoKQ3VhbmRvIGVzdG8gb2N1cnJlLCBlbCBkZXNhY3VlcmRvIHB1ZWRlIHBhcmVjZXIgbWF5b3IgZGUgbG8gcXVlIHJlYWxtZW50ZSBlcy4KCkxPR09TIGludGVudGEgaGFjZXIgdmlzaWJsZSBlc3RhIGVzdHJ1Y3R1cmEuCgpTdSBwcm9ww7NzaXRvIGVzIHBhc2FyIGRlOgoKPiAiwr9RdWnDqW4gdGllbmUgcmF6w7NuPyIKCmEgdW5hIHByZWd1bnRhIGFudGVyaW9yOgoKPiAiwr9FbiBxdcOpIGVzdGFtb3MgcmVhbG1lbnRlIGRlIGFjdWVyZG8geSBlbiBxdcOpIGVzdGFtb3MgcmVhbG1lbnRlIGVuIGRlc2FjdWVyZG8/IgoKLS0tCgojIyAyLiBMT0dPUyBubyBlcyB1biBqdWV6CgpMT0dPUyBubyBkZXRlcm1pbmEgY3XDoWwgZGUgbGFzIGRvcyBwb3NpY2lvbmVzIGVzIGNvcnJlY3RhLgoKVGFtcG9jbyBhc2lnbmEgdW4gZ2FuYWRvci4KClN1IGZ1bmNpw7NuIGVzIGRpZmVyZW50ZS4KClVuYSBwb3NpY2nDs24gcHVlZGUgc2VyIGNvbnNpZGVyYWRhIGNvcnJlY3RhIHBvciB1bmEgcGVyc29uYSB5IGVxdWl2b2NhZGEgcG9yIG90cmEuIExPR09TIHB1ZWRlIGF5dWRhciBhIGFtYmFzIGEgY29tcHJlbmRlciBjb24gbWF5b3IgcHJlY2lzacOzbiBxdcOpIGVzdMOhbiBkZWZlbmRpZW5kbyB5IHBvciBxdcOpLgoKUG9yIGVzbywgc3VzIHJlc3VsdGFkb3MgZGVzY3JpYmVuIHByb3BpZWRhZGVzIGRlbCBwcm9jZXNvIGRlbGliZXJhdGl2byB5IG5vIHZlcmVkaWN0b3Mgc29icmUgbGFzIHBlcnNvbmFzIG8gc3VzIHBvc2ljaW9uZXMuCgpMT0dPUyBwdWVkZSBtb3N0cmFyOgoKLSBxdcOpIHNvc3RpZW5lIGNhZGEgcG9zaWNpw7NuOwotIHF1w6kgcHVudG9zIGNvbXBhcnRlbjsKLSBkw7NuZGUgc2Ugc2VwYXJhbjsKLSBxdcOpIHN1cHVlc3RvcyB1dGlsaXphbjsKLSBxdcOpIHRpcG8gZGUgZGVzYWN1ZXJkbyBleGlzdGU7Ci0gZMOzbmRlIHBvZHLDrWFuIGV4aXN0aXIgY29udmVyZ2VuY2lhczsKLSBxdcOpIHByZWd1bnRhcyBwZXJtYW5lY2VuIGFiaWVydGFzOwotIHF1w6kgbnVldmFzIHBvc2liaWxpZGFkZXMgcG9kcsOtYW4gZXhwbG9yYXJzZS4KCkxPR09TIHRhbXBvY28gZXZhbMO6YSBzaSBsbyBxdWUgY2FkYSBwb3NpY2nDs24gYWZpcm1hIGVzIHZlcmRhZGVybyBuaSBxdcOpIHRhbiBzw7NsaWRvIGVzIHN1IHJhem9uYW1pZW50by4gRXNhIGVzIGxhIHRhcmVhIGRlIG90cm8gaW5zdHJ1bWVudG8sIFNPUEhJQSAodmVyIHNlY2Npw7NuIDcpLgoKTGEgZGVjaXNpw7NuIHNvYnJlIHF1w6kgcG9zaWNpw7NuIGFjZXB0YXIgY29udGluw7phIHBlcnRlbmVjaWVuZG8gYSBsYXMgcGVyc29uYXMuCgotLS0KCiMjIDMuIERlbCBkaXNjdXRpciBwYXJhIHZlbmNlciBhIGRlbGliZXJhciBwYXJhIGNvbXByZW5kZXIKCkVuIG11Y2hhcyBkaXNjdXNpb25lcywgY29tcHJlbmRlciBhbCBvdHJvIHNlIGNvbnZpZXJ0ZSBlbiB1bmEgZXN0cmF0ZWdpYSBzZWN1bmRhcmlhLgoKTGEgcHJpb3JpZGFkIHBhc2EgYSBzZXIgZGVtb3N0cmFyIHF1ZSBsYSBwcm9waWEgcG9zaWNpw7NuIGVzIGNvcnJlY3RhLgoKRXN0byBwdWVkZSBwcm9kdWNpciB1bmEgc2l0dWFjacOzbiBwYXJhZMOzamljYToKCmxhcyBwZXJzb25hcyBwdWVkZW4gZGlzY3V0aXIgZHVyYW50ZSBtdWNobyB0aWVtcG8gc2luIGhhYmVyIGNvbXByZW5kaWRvIHJlYWxtZW50ZSBxdcOpIGVzdMOhIGRpY2llbmRvIGxhIG90cmEuCgpMT0dPUyBpbnRyb2R1Y2UgdW5hIGzDs2dpY2EgZGlmZXJlbnRlLgoKUHJpbWVybyBpbnRlbnRhIHJlY29uc3RydWlyLgoKRGVzcHXDqXMgcGVybWl0ZSB2ZXJpZmljYXIgbGEgY29tcHJlbnNpw7NuLgoKTHVlZ28gaWRlbnRpZmljYSByZWxhY2lvbmVzIGVudHJlIGxhcyBwb3NpY2lvbmVzLgoKRmluYWxtZW50ZSBwdWVkZSBleHBsb3JhciBwb3NpYmlsaWRhZGVzIHF1ZSBzdXJnZW4gZGUgcG9uZXJsYXMgZW4gcmVsYWNpw7NuLgoKRWwgb2JqZXRpdm8gbm8gZXMgZWxpbWluYXIgZWwgY29uZmxpY3RvLgoKRXMgaGFjZXIgcXVlIGVsIGNvbmZsaWN0byBzZWEgbcOhcyBjb21wcmVuc2libGUuCgo+ICJDb21wcmVuZGVyIGVsIGRlc2FjdWVyZG8gbm8gc2lnbmlmaWNhIGRlamFyIGRlIGVzdGFyIGVuIGRlc2FjdWVyZG8uIgoKLS0tCgojIyA0LiBMYXMgY2luY28gZmFzZXMgZGVsIHByb3RvY29sbyBMT0dPUwoKRWwgcHJvdG9jb2xvIExPR09TIG9yZ2FuaXphIGVsIHByb2Nlc28gZW4gY2luY28gZmFzZXMuIEhveSBsYSBoZXJyYW1pZW50YSBwZXJtaXRlICoqY29tcGFyYXIgZG9zIHBvc2ljaW9uZXMqKjogY2FkYSBwZXJzb25hIGVzY3JpYmUgbGEgc3V5YSAoaGFzdGEgNS4wMDAgY2FyYWN0ZXJlcyBjYWRhIHVuYSkgeSBMT0dPUyBsYSBhbmFsaXphLiBBbCBmaW5hbCBkZSBlc3RlIGRvY3VtZW50bywgZW4gwqtFc3RhZG8gYWN0dWFsIGRlIGxhIGhlcnJhbWllbnRhwrssIHNlIGV4cGxpY2EgcXXDqSBwYXJ0ZSBkZWwgcHJvdG9jb2xvIHlhIGZ1bmNpb25hIHkgcXXDqSBwYXJ0ZSB0b2RhdsOtYSBuby4KCiMjIyA0LjEuIFJlY29uc3RydWNjacOzbgoKTE9HT1MgcmVjb25zdHJ1eWUgY2FkYSBwb3NpY2nDs24gcG9yIHNlcGFyYWRvLgoKTGEgcHJlZ3VudGEgZXM6Cgo+ICLCv1F1w6kgZXN0w6EgZGljaWVuZG8gcmVhbG1lbnRlIGVzdGEgcG9zaWNpw7NuPyIKCkxhIHJlY29uc3RydWNjacOzbiBkZWJlIGludGVudGFyIHJlcHJlc2VudGFyIGxhIHBvc2ljacOzbiBlbiBzdXMgcHJvcGlvcyB0w6lybWlub3MsIGV2aXRhbmRvIGRlZm9ybWFybGEgcGFyYSBoYWNlcmxhIG3DoXMgZsOhY2lsIGRlIGNyaXRpY2FyLiBQYXJhIGVzbyBMT0dPUyBkaXN0aW5ndWUgZG9zIG5pdmVsZXMgeSBubyBsb3MgbWV6Y2xhOgoKLSAqKkV4cGzDrWNpdG86KiogbG8gcXVlIGVsIG1hdGVyaWFsIGRpY2UgbGl0ZXJhbG1lbnRlIG8gY2FzaSBsaXRlcmFsbWVudGUuCi0gKipJbmZlcmlkbzoqKiBsbyBxdWUgbm8gZXN0w6EgZXNjcml0bywgcGVybyBzZSBzaWd1ZSBjb24gY2xhcmlkYWQgZGUgbG8gZXNjcml0bywgY29tbyB1biBzdXB1ZXN0byBuZWNlc2FyaW8gcGFyYSBxdWUgZWwgYXJndW1lbnRvIGZ1bmNpb25lLgoKQ2FkYSBhZmlybWFjacOzbiByZWNvbnN0cnVpZGEgc2UgbWFyY2EgY29uIHVubyBkZSBlc29zIGRvcyBuaXZlbGVzLiBMT0dPUyBubyBkZWJlIGFncmVnYXIgYXV0b3JlcywgZG9jdHJpbmFzIG5pIGFyZ3VtZW50b3MgcXVlIG5vIGVzdMOpbiBlbiBlbCBtYXRlcmlhbC4KCkRlc3B1w6lzIHNlIHJlYWxpemEgdW5hICoqUHJ1ZWJhIGRlIFJlY29uc3RydWNjacOzbioqOgoKPiAiwr9SZWNvbm9jZXMgZXN0byBjb21vIHVuYSByZXByZXNlbnRhY2nDs24gZmllbCBkZSB0dSBwb3NpY2nDs24/IgoKTGEgcGVyc29uYSBwdWVkZToKCi0gKipDb25maXJtYXIqKiAobGEgcmVjb25zdHJ1Y2Npw7NuIGVzIGZpZWwpOwotICoqUmVjaGF6YXIqKiAobGEgcmVjb25zdHJ1Y2Npw7NuIG5vIHJlcHJlc2VudGEgYmllbiBzdSBwb3NpY2nDs24pOwotICoqUHJlY2lzYXIqKiAobGEgcmVjb25zdHJ1Y2Npw7NuIHRpZW5lIGVycm9yZXMgbyBjYXJlbmNpYXMgcXVlIGRlYmVuIGNvcnJlZ2lyc2UpLgoKU2kgcmVjaGF6YSBvIHByZWNpc2EsIGVzY3JpYmUgdW5hIGNvcnJlY2Npw7NuIHkgTE9HT1MgdnVlbHZlIGEgcHJvY2VzYXIgZWwgdGV4dG8gaW5jb3Jwb3LDoW5kb2xhLiBMYSByZWNvbnN0cnVjY2nDs24gY29ycmVnaWRhIG5lY2VzaXRhIHN1IHByb3BpYSBjb25maXJtYWNpw7NuLgoKRXN0YSB2YWxpZGFjacOzbiBlcyBmdW5kYW1lbnRhbDogbGEgcGFudGFsbGEgbm8gbXVlc3RyYSBlbCBhbsOhbGlzaXMgY29tcGxldG8gaGFzdGEgcXVlIGFtYmFzIHBlcnNvbmFzIGhheWFuIGNvbmZpcm1hZG8gc3UgcmVjb25zdHJ1Y2Npw7NuLgoKLS0tCgojIyMgNC4yLiBDb21wcmVuc2nDs24gbXV0dWEgeSBzdGVlbG1hbgoKVW5hIHZleiByZWNvbnN0cnVpZGFzIGFtYmFzIHBvc2ljaW9uZXMsIExPR09TIGdlbmVyYSBkb3MgY29zYXM6CgotICoqQ29tcHJlbnNpw7NuIG11dHVhOioqIGPDs21vIGVudGllbmRlIGxhIFBvc2ljacOzbiBBIGEgbGEgUG9zaWNpw7NuIEIgeSB2aWNldmVyc2EuIEVzIHVuYSBpbnRlcnByZXRhY2nDs24gYmFzYWRhIGVuIGxhcyByZWNvbnN0cnVjY2lvbmVzLCBubyB1biBhY3VlcmRvLgotICoqU3RlZWxtYW4gZGlhbMOpY3RpY286KiogbGEgbWVqb3IgdmVyc2nDs24gcG9zaWJsZSBkZSBjYWRhIHBvc2ljacOzbiwgY29uc3RydWlkYSBlc3RyaWN0YW1lbnRlIGNvbiBsbyB5YSByZWNvbnN0cnVpZG8sIHNpbiBhZ3JlZ2FyIGFyZ3VtZW50b3MgZXh0ZXJub3MuIEVzIGxvIGNvbnRyYXJpbyBkZSB1biBob21icmUgZGUgcGFqYTogcHJlc2VudGEgbGEgcG9zaWNpw7NuIGVuIHN1IGZvcm1hIG3DoXMgc8OzbGlkYSBhbnRlcyBkZSBjb21wYXJhcmxhLgoKTmkgbGEgY29tcHJlbnNpw7NuIG11dHVhIG5pIGVsIHN0ZWVsbWFuIHRpZW5lbiBob3kgdW5hIHZhbGlkYWNpw7NuIGV4cGzDrWNpdGEgcG9yIHBhcnRlIGRlIGxhIHBlcnNvbmEgY3V5YSBwb3NpY2nDs24gZGVzY3JpYmVuLiBTb24gdW5hIGNhcGEgaW50ZXJwcmV0YXRpdmEgcXVlIHNlIHB1ZWRlIGxlZXIgeSBldmFsdWFyLCB5IGVzYSBldmFsdWFjacOzbiBkZXBlbmRlIGRlIHF1aWVuZXMgcGFydGljaXBhbi4KCi0tLQoKIyMjIDQuMy4gQWN1ZXJkb3MgeSBkaWZlcmVuY2lhcwoKVW5hIHZleiBlc3RhYmxlY2lkYSB1bmEgY29tcHJlbnNpw7NuIHN1ZmljaWVudGVtZW50ZSBjbGFyYSwgTE9HT1MgY29uc3RydXllIHVuIHByaW1lciBtYXBhIHJlbGFjaW9uYWwuCgpJZGVudGlmaWNhOgoKLSBhY3VlcmRvcyBleHBsw61jaXRvczsKLSBzdXB1ZXN0b3MgY29tcGFydGlkb3M7Ci0gZGVzYWN1ZXJkb3MgZXhwbMOtY2l0b3MsIGNsYXNpZmljYWRvcyBwb3IgdGlwbyAodmVyIHNlY2Npw7NuIDUpLgoKRXN0ZSBwYXNvIHB1ZWRlIHJldmVsYXIgYWxnbyBpbXBvcnRhbnRlOgoKZG9zIHBvc2ljaW9uZXMgYXBhcmVudGVtZW50ZSBvcHVlc3RhcyBwdWVkZW4gY29tcGFydGlyIHVuYSBwYXJ0ZSBjb25zaWRlcmFibGUgZGUgc3VzIHByZW1pc2FzLgoKRWwgZGVzYWN1ZXJkbyBwdWVkZSBlc3RhciBjb25jZW50cmFkbyBzb2xhbWVudGUgZW4gdW5vIG8gZG9zIHB1bnRvcy4KCkhhY2VyIHZpc2libGUgZXNhIGVzdHJ1Y3R1cmEgcHVlZGUgY2FtYmlhciBjb21wbGV0YW1lbnRlIGxhIGNvbnZlcnNhY2nDs24uCgotLS0KCiMjIyA0LjQuIENvbnZlcmdlbmNpYXMKCkxPR09TIGJ1c2NhIHBvc3Rlcmlvcm1lbnRlIHBvc2libGVzIHB1bnRvcyBkZSBlbmN1ZW50cm8uCgpObyB0b2RhcyBsYXMgY29udmVyZ2VuY2lhcyBzb24gaWd1YWxlcy4KClB1ZWRlIGV4aXN0aXIgdW5hIGNvbnZlcmdlbmNpYSBxdWUgbGFzIHByb3BpYXMgcG9zaWNpb25lcyB5YSBjb250aWVuZW4uCgpUYW1iacOpbiBwdWVkZSBleGlzdGlyIHVuYSBjb252ZXJnZW5jaWEgcXVlIHNvbGFtZW50ZSBhcGFyZWNlIGJham8gZGV0ZXJtaW5hZGEgY29uZGljacOzbi4KClBvciBlc28gTE9HT1MgZGlzdGluZ3VlIGVudHJlOgoKLSAqKmNvbnZlcmdlbmNpYXMgZW5jb250cmFkYXMqKiAoeWEgcHJlc2VudGVzIGVuIGVsIG1hdGVyaWFsKTsKLSAqKmNvbnZlcmdlbmNpYXMgcG9zaWJsZXMqKiAocmVxdWllcmVuIHVuYSBjb25kaWNpw7NuKS4KCkVzdGFzIMO6bHRpbWFzIG5vIGNvbnN0aXR1eWVuIGFjdWVyZG9zLgoKU29uIHBvc2liaWxpZGFkZXMgcXVlIHB1ZWRlbiBzZXIgZXhhbWluYWRhcyBwb3IgbGFzIHBlcnNvbmFzLgoKLS0tCgojIyMgNC41LiBTw61udGVzaXMKCkxhIMO6bHRpbWEgZmFzZSBwZXJtaXRlIGNvbnN0cnVpciB1bmEgc8OtbnRlc2lzLgoKUGVybyBzw61udGVzaXMgbm8gc2lnbmlmaWNhIG5lY2VzYXJpYW1lbnRlIGVuY29udHJhciB1biBwdW50byBtZWRpby4KCkxPR09TIGRpc3Rpbmd1ZSBkaWZlcmVudGVzIGZvcm1hcyBkZSBzw61udGVzaXMuCgoqKlPDrW50ZXNpcyBkZXNjcmlwdGl2YSoqCgo+IMK/UXXDqSBlc3TDoW4gZGljaWVuZG8gcmVhbG1lbnRlIEEgeSBCPwoKQ29uc2lzdGUgZW4gcmVjb25zdHJ1aXIgZmllbG1lbnRlIGFtYmFzIHBvc2ljaW9uZXMuIEVzIHByZXJyZXF1aXNpdG8gZGUgbGFzIG90cmFzIHPDrW50ZXNpcy4KCioqU8OtbnRlc2lzIHJlbGFjaW9uYWwqKgoKPiDCv0PDs21vIHNlIHJlbGFjaW9uYW4gcmVhbG1lbnRlIEEgeSBCPwoKTXVlc3RyYSBhY3VlcmRvcywgZGVzYWN1ZXJkb3MsIHN1cHVlc3RvcyBjb21wYXJ0aWRvcyB5IGRpZmVyZW5jaWFzIGNsYXNpZmljYWRhcyBwb3IgdGlwby4KCioqU8OtbnRlc2lzIGdlbmVyYXRpdmEgZGUgc29sdWNpw7NuKioKCj4gwr9RdcOpIG51ZXZhIHByb3B1ZXN0YSBwb2Ryw61hIHJlc3BvbmRlciBhbCBwcm9ibGVtYT8KClB1ZWRlIGFwYXJlY2VyIHVuYSBwb3NpYmlsaWRhZCBxdWUgbmluZ3VuYSBkZSBsYXMgcG9zaWNpb25lcyBjb250ZW7DrWEgcG9yIHNlcGFyYWRvLgoKKipTw61udGVzaXMgZ2VuZXJhdGl2YSBkZSBwcm9ibGVtYSoqCgo+IMK/WSBzaSBsYSBwcmVndW50YSBvcmlnaW5hbCBlc3RhYmEgbWFsIGZvcm11bGFkYT8KCkVzdGEgcHVlZGUgc2VyIGxhIHPDrW50ZXNpcyBtw6FzIGludGVyZXNhbnRlLgoKTGEgcmVsYWNpw7NuIGVudHJlIEEgeSBCIHB1ZWRlIHJldmVsYXIgcXVlIGVsIHByb2JsZW1hIHBvc2VlIHVuYSBkaW1lbnNpw7NuIHF1ZSBuaW5ndW5hIGRlIGxhcyBwb3NpY2lvbmVzIGVzdGFiYSBjb25zaWRlcmFuZG8uCgpFbiB0b2RvcyBsb3MgY2Fzb3MsIGxhIHPDrW50ZXNpcyBzZSBwcmVzZW50YSBjb21vIHVuYSAqKnByb3B1ZXN0YSoqLgoKTm8gY29tbyB1bmEgY29uY2x1c2nDs24gb2JsaWdhdG9yaWEuCgpBbCBmaW5hbCwgTE9HT1MgZm9ybXVsYSAqKnByZWd1bnRhcyBkZWxpYmVyYXRpdmFzKio6IHByZWd1bnRhcyBlc3BlY8OtZmljYXMgcXVlIHN1cmdlbiBkZSBsb3MgZGVzYWN1ZXJkb3MgeSBkZSBsb3MgaHVlY29zIHF1ZSBlbCBhbsOhbGlzaXMgZW5jb250csOzLCB5IHF1ZSBwZXJtaXRlbiBzZWd1aXIgcHJvZnVuZGl6YW5kby4KCiMjIDUuIExhIG5hdHVyYWxlemEgZGVsIGRlc2FjdWVyZG8KCkxPR09TIG5vIHNlIGxpbWl0YSBhIGlkZW50aWZpY2FyIHF1ZSBleGlzdGUgdW5hIGRpZmVyZW5jaWEuCgpUYW1iacOpbiBpbnRlbnRhIGRldGVybWluYXIgcXXDqSB0aXBvIGRlIGRpZmVyZW5jaWEgZXMuCgpVbiBkZXNhY3VlcmRvIHB1ZWRlIHBlcnRlbmVjZXIgYSBtw6FzIGRlIHVuYSBjYXRlZ29yw61hLgoKKipGYWN0dWFsKioKCkxhcyBwb3NpY2lvbmVzIGRpc2NyZXBhbiByZXNwZWN0byBkZSBsb3MgaGVjaG9zLgoKPiAiRXN0byBvY3VycmnDsy4iIGZyZW50ZSBhOiAiRXNvIG5vIG9jdXJyacOzLiIKCioqQ2F1c2FsKioKCkxhcyBwb3NpY2lvbmVzIGRpc2NyZXBhbiByZXNwZWN0byBkZSBxdcOpIGNhdXNhIHF1w6kuCgo+ICJFc3RhIG1lZGlkYSBwcm9kdWNlIGVzdGUgZWZlY3RvLiIgZnJlbnRlIGE6ICJFbCBlZmVjdG8gc2UgZXhwbGljYSBwb3Igb3RyYSBjYXVzYS4iCgoqKkNvbmNlcHR1YWwqKgoKTGFzIHBvc2ljaW9uZXMgdXRpbGl6YW4gbyBlbnRpZW5kZW4gZGUgbWFuZXJhIGRpZmVyZW50ZSB1biBtaXNtbyBjb25jZXB0by4KClBvciBlamVtcGxvLCBwdWVkZW4gaGFibGFyIGRlICJsaWJlcnRhZCIsICJpZ3VhbGRhZCIgbyAic2VndXJpZGFkIiBwZXJvIGVzdGFyIHV0aWxpemFuZG8gZGVmaW5pY2lvbmVzIGRpZmVyZW50ZXMuCgoqKk5vcm1hdGl2byoqCgpMYXMgcG9zaWNpb25lcyBkaXNjcmVwYW4gcmVzcGVjdG8gZGUgdmFsb3JlcywgcHJpbmNpcGlvcyBvIGNyaXRlcmlvcyBkZSBkZXNlYWJpbGlkYWQuCgo+ICJFc3RvIGRlYmVyw61hIGhhY2Vyc2UuIiBmcmVudGUgYTogIkVzdG8gbm8gZGViZXLDrWEgaGFjZXJzZS4iCgoqKk1ldG9kb2zDs2dpY28qKgoKTGFzIHBvc2ljaW9uZXMgZGlzY3JlcGFuIHJlc3BlY3RvIGRlIGPDs21vIGRlYmUgY29ub2NlcnNlIG8gZXZhbHVhcnNlIGVsIHByb2JsZW1hLgoKPiAiRXN0YSBldmlkZW5jaWEgZXMgc3VmaWNpZW50ZS4iIGZyZW50ZSBhOiAiRXNlIG3DqXRvZG8gbm8gcGVybWl0ZSBlc3RhYmxlY2VyIGVzYSBjb25jbHVzacOzbi4iCgoqKkVzdHJhdMOpZ2ljbyoqCgpMYXMgcG9zaWNpb25lcyBjb21wYXJ0ZW4gdW4gb2JqZXRpdm8sIHBlcm8gZGlzY3JlcGFuIHJlc3BlY3RvIGRlIGPDs21vIGFsY2FuemFybG8uCgo+ICJRdWVyZW1vcyBsb2dyYXIgWC4iIHBlcm86ICJObyBlc3RhbW9zIGRlIGFjdWVyZG8gc29icmUgY8OzbW8gY29uc2VndWlybG8uIgoKRXN0YSBjbGFzaWZpY2FjacOzbiBwdWVkZSBzZXIgZXNwZWNpYWxtZW50ZSDDunRpbCBwb3JxdWUgcGVybWl0ZSBkZXNjdWJyaXIgcXVlIGFsZ3Vub3MgZGVzYWN1ZXJkb3MgYXBhcmVudGVtZW50ZSBwcm9mdW5kb3Mgc29uLCBlbiByZWFsaWRhZCwgZGVzYWN1ZXJkb3MgZGUgbmF0dXJhbGV6YSBlc3BlY8OtZmljYS4KCi0tLQoKIyMgNi4gTGFzIHByb3BpZWRhZGVzIHF1ZSBMT0dPUyBvYnNlcnZhCgpMT0dPUyBubyBuZWNlc2l0YSBwcm9kdWNpciB1bmEgcHVudHVhY2nDs24gcGFyYSBjYWRhIHBvc2ljacOzbi4KClN1cyBpbmRpY2Fkb3JlcyBkZXNjcmliZW4gcHJvcGllZGFkZXMgZGVsIHByb2Nlc28gZGVsaWJlcmF0aXZvLgoKRW50cmUgZWxsYXM6CgoqKkNvbXByZW5zacOzbiBkZSBBIC8gQioqCgpJbmRpY2EgZWwgcmVzdWx0YWRvIGRlIGxhIFBydWViYSBkZSBSZWNvbnN0cnVjY2nDs24gdmFsaWRhZGEgcG9yIGNhZGEgcGFydGUuCgpObyBlcyB1bmEgbm90YSBzb2JyZSBsYSBpbnRlbGlnZW5jaWEgbyBsYSBjYWxpZGFkIGRlIHVuYSBwZXJzb25hLgoKKipTaW1ldHLDrWEgZGUgY29tcHJlbnNpw7NuKioKClBlcm1pdGUgb2JzZXJ2YXIgc2kgYW1iYXMgcG9zaWNpb25lcyBmdWVyb24gcmVjb25zdHJ1aWRhcyB5IHZhbGlkYWRhcyBjb24gdW5hIHByb2Z1bmRpZGFkIGNvbXBhcmFibGUuCgoqKkNvaW5jaWRlbmNpYXMgeSBkZXNhY3VlcmRvcyoqCgpNdWVzdHJhIGxvcyBwdW50b3MgZW4gbG9zIHF1ZSBsYXMgcG9zaWNpb25lcyBjb2luY2lkZW4geSBhcXVlbGxvcyBlbiBsb3MgcXVlIHNlIHNlcGFyYW4uCgoqKk5hdHVyYWxlemEgZGUgbG9zIGRlc2FjdWVyZG9zKioKCk11ZXN0cmEgY8OzbW8gc2UgZGlzdHJpYnV5ZW4gbGFzIGRpZmVyZW5jaWFzIGVudHJlIGNhdGVnb3LDrWFzIGZhY3R1YWwsIGNhdXNhbCwgY29uY2VwdHVhbCwgbm9ybWF0aXZhLCBtZXRvZG9sw7NnaWNhIHkgZXN0cmF0w6lnaWNhLgoKKipQdW50b3MgZGUgY29udmVyZ2VuY2lhKioKCklkZW50aWZpY2Egem9uYXMgZW4gbGFzIHF1ZSBwb2Ryw61hIGV4aXN0aXIgdW5hIHPDrW50ZXNpcy4KCioqUHJlZ3VudGFzIGFiaWVydGFzKioKCkNvbnNlcnZhIGxhcyBjdWVzdGlvbmVzIGltcG9ydGFudGVzIHF1ZSB0b2RhdsOtYSBubyBoYW4gc2lkbyByZXN1ZWx0YXMuCgpQb3IgdGFudG86CgoqKmxvcyBpbmRpY2Fkb3JlcyBkZSBMT0dPUyBkZXNjcmliZW4gZWwgZGnDoWxvZ287IG5vIGRlY2xhcmFuIHVuIGdhbmFkb3IuKioKCi0tLQoKIyMgNy4gTE9HT1MgeSBTT1BISUEKCkxPR09TIHkgU09QSElBIGN1bXBsZW4gZnVuY2lvbmVzIGRpZmVyZW50ZXMgeSBjb21wbGVtZW50YXJpYXMuCgoqKlNPUEhJQSoqIGV4YW1pbmEgdW5hIHBvc2ljacOzbi4KCioqTE9HT1MqKiBleGFtaW5hIGxhIHJlbGFjacOzbiBlbnRyZSBwb3NpY2lvbmVzLgoKU09QSElBIHB1ZWRlIHByZWd1bnRhcjoKCj4gIsK/Q8OzbW8gZXN0w6EgY29uc3RydWlkbyBlc3RlIHJhem9uYW1pZW50bz8iCgpMT0dPUyBwdWVkZSBwcmVndW50YXI6Cgo+ICLCv1F1w6kgb2N1cnJlIGN1YW5kbyBlc3RlIHJhem9uYW1pZW50byBzZSBlbmN1ZW50cmEgY29uIG90cm8/IgoKRXN0YSBkaWZlcmVuY2lhIGVzIGZ1bmRhbWVudGFsLgoKVW5hIHBlcnNvbmEgcHVlZGUgdGVuZXIgdW4gYXJndW1lbnRvIGN1aWRhZG9zYW1lbnRlIGNvbnN0cnVpZG8geSwgc2luIGVtYmFyZ28sIG1hbnRlbmVyIHVuIGRlc2FjdWVyZG8gcHJvZnVuZG8gY29uIG90cmEgcGVyc29uYSBxdWUgdGFtYmnDqW4gcHJlc2VudGEgdW4gYXJndW1lbnRvIGN1aWRhZG9zYW1lbnRlIGNvbnN0cnVpZG8uCgpFbiBlc2UgY2FzbyBubyBiYXN0YSBjb24gZXZhbHVhciBjYWRhIHBvc2ljacOzbiBwb3Igc2VwYXJhZG8uCgpFcyBuZWNlc2FyaW8gY29tcHJlbmRlciBsYSByZWxhY2nDs24gZW50cmUgYW1iYXMuCgpBaMOtIGNvbWllbnphIGxhIGZ1bmNpw7NuIGRlIExPR09TLgoKLS0tCgojIyA4LiBMT0dPUyB5IGVsIFJleSBGaWzDs3NvZm8KCkxPR09TIHkgZWwgUmV5IEZpbMOzc29mbyB0YW1iacOpbiBjdW1wbGVuIGZ1bmNpb25lcyBkaWZlcmVudGVzLgoKKipMT0dPUyoqIG9yZ2FuaXphIGVsIGRlc2FjdWVyZG8uCgoqKkVsIFJleSBGaWzDs3NvZm8qKiBhY29tcGHDsWEgZWwgYXByZW5kaXphamUuCgpMT0dPUyBwdWVkZSBtb3N0cmFyOgoKLSBxdcOpIHNvc3RpZW5lIGNhZGEgcG9zaWNpw7NuOwotIGTDs25kZSBjb2luY2lkZW47Ci0gZMOzbmRlIGRpc2NyZXBhbjsKLSBxdcOpIHRpcG8gZGUgZGVzYWN1ZXJkbyBleGlzdGU7Ci0gcXXDqSBwb3NpYmlsaWRhZGVzIGRlIGNvbnZlcmdlbmNpYSBhcGFyZWNlbi4KCkVsIFJleSBGaWzDs3NvZm8gcHVlZGUgYXl1ZGFyIGEgdW5hIHBlcnNvbmEgYSBjb21wcmVuZGVyIGVzZSBtYXBhLCBmb3JtdWxhciBudWV2YXMgcHJlZ3VudGFzIHkgcmVmbGV4aW9uYXIgc29icmUgc3UgcHJvcGlhIHBvc2ljacOzbi4KCkRlIGVzdGEgbWFuZXJhOgoKLSBTT1BISUEgYXVkaXRhLgotIExPR09TIHJlbGFjaW9uYS4KLSBFbCBSZXkgRmlsw7Nzb2ZvIGFjb21wYcOxYS4KCi0tLQoKIyMgOS4gTGEgc8OtbnRlc2lzIG5vIGVzIGNvbnNlbnNvCgpVbm8gZGUgbG9zIHByaW5jaXBpb3MgbcOhcyBpbXBvcnRhbnRlcyBkZSBMT0dPUyBlcyBxdWUgY29tcHJlbmRlciBubyBzaWduaWZpY2EgbmVjZXNhcmlhbWVudGUgbGxlZ2FyIGEgdW4gYWN1ZXJkby4KCkRvcyBwZXJzb25hcyBwdWVkZW4gdGVybWluYXIgZWwgcHJvY2VzbyBjb21wcmVuZGllbmRvIHBlcmZlY3RhbWVudGUgbGEgcG9zaWNpw7NuIGRlIGxhIG90cmEgeSBjb250aW51YXIgZGlzY3JlcGFuZG8uCgpFc28gbm8gc2lnbmlmaWNhIHF1ZSBlbCBwcm9jZXNvIGhheWEgZnJhY2FzYWRvLgoKUG9yIGVsIGNvbnRyYXJpbywgcHVlZGUgcmVwcmVzZW50YXIgdW4gcmVzdWx0YWRvIGRlbGliZXJhdGl2byB2YWxpb3NvLgoKRWwgZGVzYWN1ZXJkbyBwdWVkZSBxdWVkYXIgcmVkdWNpZG8gYSB1bmEgZGlmZXJlbmNpYSBjbGFyYW1lbnRlIGlkZW50aWZpY2FkYToKCj4gIkFob3JhIHNhYmVtb3MgZXhhY3RhbWVudGUgcG9yIHF1w6kgZGlzY3JlcGFtb3MuIgoKRXN0byBlcyBkaWZlcmVudGUgZGU6Cgo+ICJZYSBubyBkaXNjcmVwYW1vcy4iCgpMT0dPUyBubyBmYWJyaWNhIGNvbnNlbnNvLgoKQnVzY2EgcHJvZHVjaXIgY29tcHJlbnNpw7NuLgoKLS0tCgojIyAxMC4gRGVsIGRlc2FjdWVyZG8gYSB1bmEgbnVldmEgcG9zaWJpbGlkYWQKClVuIGRlc2FjdWVyZG8gY29ycmVjdGFtZW50ZSBjb21wcmVuZGlkbyBwdWVkZSBjb252ZXJ0aXJzZSBlbiB1bmEgZnVlbnRlIGRlIGFwcmVuZGl6YWplLgoKQ3VhbmRvIGxhcyBwb3NpY2lvbmVzIHNlIG9ic2VydmFuIHBvciBzZXBhcmFkbywgY2FkYSB1bmEgcHVlZGUgcGFyZWNlciBjb21wbGV0YS4KClBlcm8gY3VhbmRvIHNlIGNvbG9jYW4ganVudGFzIHB1ZWRlbiByZXZlbGFyOgoKLSB1bmEgcHJlbWlzYSBjb21wYXJ0aWRhOwotIHVuYSBjb250cmFkaWNjacOzbjsKLSB1bmEgY29uZGljacOzbiBxdWUgbmluZ3VuYSBoYWLDrWEgY29uc2lkZXJhZG87Ci0gdW5hIHByZWd1bnRhIG1hbCBmb3JtdWxhZGE7Ci0gdW5hIHBvc2liaWxpZGFkIGRlIGNvb3BlcmFjacOzbjsKLSB1bmEgc29sdWNpw7NuIG51ZXZhLgoKUG9yIGVzbyBMT0dPUyBubyB0ZXJtaW5hIG5lY2VzYXJpYW1lbnRlIGN1YW5kbyBpZGVudGlmaWNhIHF1acOpbiBlc3TDoSBkZSBhY3VlcmRvIHkgcXVpw6luIG5vLgoKUHVlZGUgY29udGludWFyIHByZWd1bnRhbmRvOgoKPiAiwr9RdcOpIGFwYXJlY2UgY3VhbmRvIGVzdGFzIGRvcyBwb3NpY2lvbmVzIHNvbiBjYXBhY2VzIGRlIGVuY29udHJhcnNlPyIKCkVzZSBlcyBlbCBzZW50aWRvIGRlIGxhIGluZnJhZXN0cnVjdHVyYSBkaWFsw6ljdGljYS4KCi0tLQoKIyMgMTEuIExPR09TIGNvbW8gaW5mcmFlc3RydWN0dXJhIGRlIHBlbnNhbWllbnRvIGNvbGVjdGl2bwoKTGEgaW50ZWxpZ2VuY2lhIGNvbGVjdGl2YSBubyBjb25zaXN0ZSBzaW1wbGVtZW50ZSBlbiByZXVuaXIgbXVjaGFzIG9waW5pb25lcy4KCk11Y2hhcyBvcGluaW9uZXMgcHVlZGVuIHByb2R1Y2lyIHJ1aWRvLgoKRWwgcGVuc2FtaWVudG8gY29sZWN0aXZvIHJlcXVpZXJlIG1lY2FuaXNtb3MgcXVlIHBlcm1pdGFuIGNvbXByZW5kZXIsIGNvbXBhcmFyLCByZWxhY2lvbmFyIHkgdHJhbnNmb3JtYXIgZXNhcyBwb3NpY2lvbmVzLgoKTE9HT1MgYXBvcnRhIHVuYSBpbmZyYWVzdHJ1Y3R1cmEgcGFyYSBlc2UgcHJvY2Vzby4KClN1IGzDs2dpY2EgcHVlZGUgcmVwcmVzZW50YXJzZSBhc8OtOgoKYGBgdGV4dAogUE9TSUNJw5NOIEEgICAgICAgICAgICAgICAgICAgICAgICBQT1NJQ0nDk04gQgogICAgIOKUgiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICDilIIKICAgICDilrwgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAg4pa8ClJFQ09OU1RSVUNDScOTTiBBICAgICAgICAgICAgICBSRUNPTlNUUlVDQ0nDk04gQgogICAgIOKUgiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICDilIIKICAgICDilrwgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAg4pa8ClZBTElEQUNJw5NOIEEgICAgICAgICAgICAgICAgICAgICAgVkFMSURBQ0nDk04gQgooY29uZmlybWFyIC8gcmVjaGF6YXIgLyBwcmVjaXNhcikKICAgICDilJTilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilKzilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilJgKICAgICAgICAgICAgICAgICAgICAg4pa8CiAgICAgQ09NUFJFTlNJw5NOIE1VVFVBIFkgU1RFRUxNQU4KICAgICAgICAgICAgICAgICAgICAg4pSCCiAgICAgICAgICAgICAgICAgICAgIOKWvAogICAgICAgIEFDVUVSRE9TIFkgRElGRVJFTkNJQVMKICAgICAgICAgICAgICAgICAgICAg4pSCCiAgICAgICAgICAgICAgICAgICAgIOKWvAogICAgICAgICAgICAgIENPTlZFUkdFTkNJQVMKICAgICAgICAgICAgICAgICAgICAg4pSCCiAgICAgICAgICAgICAgICAgICAgIOKWvAogICAgICAgICAgICAgICAgICBTw41OVEVTSVMKICAgICAgICAgIOKUjOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUtOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUkAogICAgICAgICAg4pa8ICAgICAgICAgICAgICAgICAgICAg4pa8CiAgICAgIFNPTFVDScOTTiAgICAgICAgICAgICAgIFBST0JMRU1BCiAgICAgICAgICAgICAgICAgICAgIOKUggogICAgICAgICAgICAgICAgICAgICDilrwKICAgICAgICBQUkVHVU5UQVMgREVMSUJFUkFUSVZBUwpgYGAKCkVsIHJlc3VsdGFkbyBubyBlcyB1bmEgZGVjaXNpw7NuIGF1dG9tw6F0aWNhLgoKRXMgdW4gbWFwYSBxdWUgcGVybWl0ZSBhIGxhcyBwZXJzb25hcyBkZWxpYmVyYXIgY29uIG1heW9yIGluZm9ybWFjacOzbiBzb2JyZSBsYSBlc3RydWN0dXJhIGRlIHN1IHByb3BpbyBkZXNhY3VlcmRvLgoKLS0tCgojIyAxMi4gTE9HT1MgeSBsYSBkZW1vY3JhY2lhIGF1bWVudGFkYQoKTG9nb0RlbW9jcmFjeSB1dGlsaXphIGVsIGNvbmNlcHRvIGRlICoqZGVtb2NyYWNpYSBhdW1lbnRhZGEqKiBwYXJhIGRlc2NyaWJpciB1bmEgZGVtb2NyYWNpYSBlbiBsYSBxdWUgbGEgdGVjbm9sb2fDrWEgYXVtZW50YSBjYXBhY2lkYWRlcyBodW1hbmFzIHNpbiBzdXN0aXR1aXIgbGEgYXV0b25vbcOtYSBjaXVkYWRhbmEuCgpMT0dPUyBwdWVkZSBhdW1lbnRhciBjYXBhY2lkYWRlcyBjb21vOgoKLSBjb21wcmVuZGVyIHBvc2ljaW9uZXMgZGlmZXJlbnRlczsKLSByZWNvbm9jZXIgYWN1ZXJkb3M7Ci0gaWRlbnRpZmljYXIgZGVzYWN1ZXJkb3M7Ci0gZGlzdGluZ3VpciB0aXBvcyBkZSBjb25mbGljdG87Ci0gZGVzY3VicmlyIHN1cHVlc3RvcyBjb21wYXJ0aWRvczsKLSBmb3JtdWxhciBtZWpvcmVzIHByZWd1bnRhczsKLSBleHBsb3JhciBwb3NpYmlsaWRhZGVzIGRlIGNvb3BlcmFjacOzbjsKLSBnZW5lcmFyIG51ZXZhcyBhbHRlcm5hdGl2YXMuCgpMYSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbCBwcm9wb3JjaW9uYSBpbmZyYWVzdHJ1Y3R1cmEuCgpMYXMgcGVyc29uYXMgbWFudGllbmVuIGxhIGRlbGliZXJhY2nDs24uCgpZIGxhcyBkZWNpc2lvbmVzIGNvbnRpbsO6YW4gY29ycmVzcG9uZGllbmRvIGEgcXVpZW5lcyBwYXJ0aWNpcGFuIGVuIGVsbGFzLgoKLS0tCgojIyAxMy4gRWwgcHJpbmNpcGlvIGZ1bmRhbWVudGFsCgpMT0dPUyBwYXJ0ZSBkZSB1bmEgaWRlYSBzZW5jaWxsYToKCj4gIkFudGVzIGRlIGludGVudGFyIGNvbnZlbmNlciBhbCBvdHJvLCBoYXkgcXVlIHNlciBjYXBheiBkZSBkZW1vc3RyYXIgcXVlIHNlIGhhIGNvbXByZW5kaWRvIGxvIHF1ZSBlbCBvdHJvIGVzdMOhIGRpY2llbmRvLiIKCkVzdG8gY2FtYmlhIGxhIG5hdHVyYWxlemEgZGUgdW5hIGRpc2N1c2nDs24uCgpMYSBwcmVndW50YSBkZWphIGRlIHNlciBzb2xhbWVudGU6Cgo+ICLCv0PDs21vIGRlbXVlc3RybyBxdWUgdGVuZ28gcmF6w7NuPyIKCnkgY29taWVuemEgYSBzZXI6Cgo+ICLCv1F1w6kgdGVuZHLDrWEgcXVlIGNvbXByZW5kZXIgcGFyYSBzYWJlciBleGFjdGFtZW50ZSBwb3IgcXXDqSBlc3RhbW9zIGVuIGRlc2FjdWVyZG8/IgoKQSBwYXJ0aXIgZGUgYWjDrSBwdWVkZW4gYXBhcmVjZXIgbnVldmFzIHByZWd1bnRhczoKCi0gwr9Fc3RhbW9zIGRpc2N1dGllbmRvIHNvYnJlIGxvcyBtaXNtb3MgaGVjaG9zPwotIMK/RXN0YW1vcyB1c2FuZG8gbG9zIG1pc21vcyBjb25jZXB0b3M/Ci0gwr9Db21wYXJ0aW1vcyBlbCBtaXNtbyBvYmpldGl2bz8KLSDCv1RlbmVtb3MgdmFsb3JlcyBkaWZlcmVudGVzPwotIMK/RXN0YW1vcyBkZSBhY3VlcmRvIHNvYnJlIGVsIHByb2JsZW1hIHBlcm8gbm8gc29icmUgbGEgc29sdWNpw7NuPwotIMK/RXhpc3RlIHVuYSBjb25kaWNpw7NuIGJham8gbGEgY3VhbCBudWVzdHJhcyBwb3NpY2lvbmVzIHBvZHLDrWFuIGNvbnZlcmdlcj8KLSDCv0VzdGFtb3MgaGFjaWVuZG8gbGEgcHJlZ3VudGEgY29ycmVjdGE/CgpFc3RhcyBwcmVndW50YXMgY29uc3RpdHV5ZW4gZWwgbsO6Y2xlbyBkZWwgcGVuc2FtaWVudG8gY29sZWN0aXZvLgoKLS0tCgojIyAxNC4gRXN0YWRvIGFjdHVhbCBkZSBsYSBoZXJyYW1pZW50YQoKTE9HT1MgZXN0w6EgZW4gZGVzYXJyb2xsbyBhY3Rpdm8uIEVzdGUgZG9jdW1lbnRvIGRlc2NyaWJlIGVsIHByb3RvY29sbyB5LCBhIGxhIHZleiwgbG8gcXVlIGxhIGhlcnJhbWllbnRhIGhhY2UgaG95ICh2ZXJzacOzbiAwLjIuMyBkZSBsYSBpbnRlcmZheikuCgoqKkxvIHF1ZSB5YSBmdW5jaW9uYSoqCgotIENvbXBhcmFyIGRvcyBwb3NpY2lvbmVzIGRlIGhhc3RhIDUuMDAwIGNhcmFjdGVyZXMgY2FkYSB1bmEuCi0gUmVjb25zdHJ1aXIgY2FkYSBwb3NpY2nDs24gbWFyY2FuZG8gbG8gZXhwbMOtY2l0byB5IGxvIGluZmVyaWRvLgotIExhIFBydWViYSBkZSBSZWNvbnN0cnVjY2nDs24gKGNvbmZpcm1hciwgcmVjaGF6YXIgbyBwcmVjaXNhciksIGNvbiBjb3JyZWNjacOzbiB5IG51ZXZhIGNvbmZpcm1hY2nDs24uCi0gQ29tcHJlbnNpw7NuIG11dHVhLCBzdGVlbG1hbiwgYWN1ZXJkb3MsIHN1cHVlc3RvcyBjb21wYXJ0aWRvcywgZGVzYWN1ZXJkb3MgY2xhc2lmaWNhZG9zIHBvciB0aXBvIHkgY29udmVyZ2VuY2lhcyAoZW5jb250cmFkYXMgbyBwb3NpYmxlcykuCi0gU8OtbnRlc2lzIHJlbGFjaW9uYWwgeSBnZW5lcmF0aXZhIChkZSBzb2x1Y2nDs24gbyBkZSBwcm9ibGVtYSksIHByZXNlbnRhZGFzIGNvbW8gcHJvcHVlc3RhcywgeSBwcmVndW50YXMgZGVsaWJlcmF0aXZhcy4KLSBVbiBlc3BhY2lvIHBhcmEgZW52aWFyIGNvbWVudGFyaW9zIHNvYnJlIGxhIGNvbXBhcmFjacOzbi4KCioqTG8gcXVlIHRvZGF2w61hIG5vIGV4aXN0ZSoqCgotICoqVmFsaWRhY2nDs24gZGUgbGEgY29tcHJlbnNpw7NuIG11dHVhIHkgZGVsIHN0ZWVsbWFuKiogcG9yIHBhcnRlIGRlIGxhIHBlcnNvbmEgY3V5YSBwb3NpY2nDs24gc2UgZGVzY3JpYmUuIEhveSBzb2xvIHNlIHZhbGlkYSBsYSByZWNvbnN0cnVjY2nDs24gaW5pY2lhbC4KLSAqKkV2YWx1YWNpw7NuIHByZXZpYSBkZSBzaSBoYXkgYmFzZSBzdWZpY2llbnRlIHBhcmEgc2ludGV0aXphci4qKiBFbCBwcm90b2NvbG8gcHJldsOpIHF1ZSBMT0dPUyBwdWVkYSBhYnN0ZW5lcnNlIGRlIHByb3BvbmVyIHVuYSBzw61udGVzaXMgY3VhbmRvIGVsIG1hdGVyaWFsIG5vIGxhIHNvc3RpZW5lLCBlbiBsdWdhciBkZSBpbnZlbnRhcmxhLiBFc2EgZnVuY2nDs24gZXN0w6EgY29uc3RydWlkYSBlbiB1biBtb3RvciBtw6FzIG51ZXZvLCBwZXJvIHRvZGF2w61hIG5vIGVzdMOhIGNvbmVjdGFkYSBhIGxhIGhlcnJhbWllbnRhLiBIb3kgTE9HT1Mgc2llbXByZSBpbnRlbnRhIHByb3BvbmVyIHVuYSBzw61udGVzaXMsIHkgcXVpZW4gbGEgbGVlIGRlYmUganV6Z2FyIHNpIGVsIG1hdGVyaWFsIGxhIHJlc3BhbGRhLgotICoqVW4gY2FtcG8gcHJvcGlvIHBhcmEgbGEgY29uZGljacOzbioqIGRlIGxhcyBjb252ZXJnZW5jaWFzIHBvc2libGVzLgotICoqTGEgbW9kYWxpZGFkIGRlIGRlbGliZXJhcioqLCBlbiBsYSBxdWUgdmFyaWFzIHBlcnNvbmFzIHRyYWJhamFuIHNvYnJlIHVuYSBtaXNtYSBwb3NpY2nDs24uIEhveSBzb2xvIGV4aXN0ZSBsYSBjb21wYXJhY2nDs24uCi0gKipNZW1vcmlhIGVudHJlIHNlc2lvbmVzLioqIExhIGhlcnJhbWllbnRhIG5vIGNvbnNlcnZhIGVsIGhpc3RvcmlhbCBkZSB1bmEgY29tcGFyYWNpw7NuOiBlbCBlc3RhZG8gZGUgbGEgdmFsaWRhY2nDs24gdml2ZSBlbiBsYSBwYW50YWxsYSBtaWVudHJhcyBsYSB1c2FzLgoKLS0tCgojIyAxNS4gTMOtbWl0ZXMKCkNvbnZpZW5lIGNvbm9jZXIgbG9zIGzDrW1pdGVzIGRlIHVuIGluc3RydW1lbnRvIGFudGVzIGRlIGNvbmZpYXIgZW4gw6lsOgoKLSAqKkxPR09TIHVzYSB1biBtb2RlbG8gZGUgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwuKiogUHVlZGUgcmVjb25zdHJ1aXIgbWFsIHVuYSBwb3NpY2nDs24sIG9taXRpciB1biBtYXRpeiBvIGVxdWl2b2NhcnNlIGFsIGNsYXNpZmljYXIgdW4gZGVzYWN1ZXJkby4gTGEgUHJ1ZWJhIGRlIFJlY29uc3RydWNjacOzbiBleGlzdGUganVzdGFtZW50ZSBwYXJhIGRldGVjdGFybG8sIHBlcm8gc29sbyBjdWJyZSBsYSByZWNvbnN0cnVjY2nDs24sIG5vIGVsIHJlc3RvIGRlbCBhbsOhbGlzaXMuCi0gKipRdWllbiBlc2NyaWJlIG1lam9yIHB1ZWRlIHF1ZWRhciBtZWpvciByZXByZXNlbnRhZG8uKiogVW5hIHBvc2ljacOzbiBicmV2ZSBvIGNvbmZ1c2EgcHJvZHVjZSB1bmEgcmVjb25zdHJ1Y2Npw7NuIGJyZXZlIG8gY29uZnVzYS4KLSAqKk5lY2VzaXRhIGJ1ZW5hIGZlLioqIFNpIHVuYSBkZSBsYXMgcGFydGVzIHVzYSBlbCBwcm9jZXNvIHBhcmEgZ2FuYXIgeSBubyBwYXJhIGNvbXByZW5kZXIsIGVsIG1hcGEgcXVlIHJlc3VsdGEgc2Vyw6EgcG9icmUuCi0gKipObyBkZWNsYXJhciB1biBnYW5hZG9yIG5vIHNpZ25pZmljYSBxdWUgdG9kYXMgbGFzIHBvc2ljaW9uZXMgdGVuZ2FuIGlndWFsIHJlc3BhbGRvLioqIEV2YWx1YXIgcXXDqSB0YW4gc8OzbGlkbyBlcyB1biBhcmd1bWVudG8gZXMgdGFyZWEgZGUgU09QSElBLgotICoqTG9zIHRleHRvcyBzZSBwcm9jZXNhbiBjb24gdW4gc2VydmljaW8gZXh0ZXJubyBkZSBpbnRlbGlnZW5jaWEgYXJ0aWZpY2lhbC4qKiBDb252aWVuZSBubyBpbmNsdWlyIGRhdG9zIHBlcnNvbmFsZXMgbmkgaW5mb3JtYWNpw7NuIGNvbmZpZGVuY2lhbCBlbiBsYXMgcG9zaWNpb25lcy4KLSAqKkVsIHJlc3VsdGFkbyBlcyB1bmEgcHJvcHVlc3RhLioqIExhcyBwZXJzb25hcyBkZWJlbiBleGFtaW5hcmxvLCBhY2VwdGFybG8sIHJlY2hhemFybG8gbyBtb2RpZmljYXJsby4KCi0tLQoKIyMgMTYuIENvbmNsdXNpw7NuCgpMT0dPUyBlcyBsYSBpbmZyYWVzdHJ1Y3R1cmEgZGlhbMOpY3RpY2EgZGUgTG9nb0RlbW9jcmFjeS4KClN1IGZ1bmNpw7NuIGVzIHRyYW5zZm9ybWFyIGVsIGRlc2FjdWVyZG8gZW4gdW4gb2JqZXRvIHF1ZSBwdWVkYSBzZXIgY29tcHJlbmRpZG8sIGV4YW1pbmFkbyB5IGV4cGxvcmFkby4KClJlY29uc3RydXllIGxhcyBwb3NpY2lvbmVzLgoKUGVybWl0ZSB2YWxpZGFyIHN1IGNvbXByZW5zacOzbiAobWVkaWFudGUgbGEgUHJ1ZWJhIGRlIFJlY29uc3RydWNjacOzbikuCgpJZGVudGlmaWNhIGFjdWVyZG9zIHkgZGlmZXJlbmNpYXMuCgpDbGFzaWZpY2EgbGEgbmF0dXJhbGV6YSBkZSBsb3MgZGVzYWN1ZXJkb3MuCgpCdXNjYSBjb252ZXJnZW5jaWFzLgoKWSBwdWVkZSBwcm9wb25lciBzw61udGVzaXMgcXVlIHBlcm1pdGFuIGRlc2N1YnJpciBzb2x1Y2lvbmVzIG51ZXZhcyBvIGluY2x1c28gcmVmb3JtdWxhciBlbCBwcm9ibGVtYSBvcmlnaW5hbC4KCioqTm8gZGVjaWRlIHF1acOpbiB0aWVuZSByYXrDs24uKioKCioqTm8gb2JsaWdhIGEgYWxjYW56YXIgY29uc2Vuc28uKioKCioqTm8gcmVlbXBsYXphIGVsIGp1aWNpbyBkZSBsYXMgcGVyc29uYXMuKioKClN1IHByb3DDs3NpdG8gZXMgbcOhcyBzZW5jaWxsbyB5LCBhbCBtaXNtbyB0aWVtcG8sIG3DoXMgYW1iaWNpb3NvOgoKaGFjZXIgcG9zaWJsZSBxdWUgbGFzIHBlcnNvbmFzIGNvbXByZW5kYW4gbWVqb3IgYXF1ZWxsbyBxdWUgbGFzIHNlcGFyYS4KClBvcnF1ZSBjdWFuZG8gZWwgZGVzYWN1ZXJkbyBzZSB2dWVsdmUgdmlzaWJsZSwgdGFtYmnDqW4gcHVlZGVuIGFwYXJlY2VyIGxhcyBjb3NhcyBxdWUgZXN0YWJhbiBvY3VsdGFzIGRldHLDoXMgZGUgw6lsOgoKbG9zIGFjdWVyZG9zLAoKbG9zIHN1cHVlc3RvcyBjb21wYXJ0aWRvcywKCmxhcyBkaWZlcmVuY2lhcyByZWFsZXMsCgpsYXMgcHJlZ3VudGFzIHF1ZSBmYWx0YWJhbiwKCnkgbGFzIHBvc2liaWxpZGFkZXMgcXVlIG5pbmd1bmEgZGUgbGFzIGRvcyBwb3NpY2lvbmVzIHBvZMOtYSB2ZXIgcG9yIHPDrSBzb2xhLgoKUG9yIGVzbzoKCj4gIlNPUEhJQSBleGFtaW5hIGPDs21vIGVzdMOhIGNvbnN0cnVpZG8gdW4gcGVuc2FtaWVudG8uCj4gTE9HT1MgZXhhbWluYSBxdcOpIG9jdXJyZSBjdWFuZG8gZG9zIHBlbnNhbWllbnRvcyBzZSBlbmN1ZW50cmFuLgo+IEVsIFJleSBGaWzDs3NvZm8gYXl1ZGEgYSBsYXMgcGVyc29uYXMgYSBhcHJlbmRlciBkZSBlc2UgZW5jdWVudHJvLgo+IFkgZWwgY2l1ZGFkYW5vIGNvbnNlcnZhIGxhIGRlY2lzacOzbi4iCgotLS0KCiMjIENvbmV4aW9uZXMKCi0gKirCv1F1w6kgZXMgU09QSElBIHkgY3XDoWwgZXMgc3UgZnVuY2nDs24/OioqIGVsIGluc3RydW1lbnRvIHF1ZSBleGFtaW5hIGPDs21vIGVzdMOhIGNvbnN0cnVpZG8gdW4gcmF6b25hbWllbnRvLCBjb21wbGVtZW50byBkaXJlY3RvIGRlIExPR09TLgotICoqUmV5IEZpbMOzc29mbzogdHV0b3IgY29nbml0aXZvIHBhcmEgZWwgZGVzYXJyb2xsbyBkZWwgcGVuc2FtaWVudG8gY3LDrXRpY286KiogZWwgYWNvbXBhw7FhbWllbnRvIHBhcmEgYXByZW5kZXIgZGVsIG1hcGEgcXVlIExPR09TIHByb2R1Y2UuCi0gKipWb2x1bnRhZCBjb2xlY3RpdmE6IHBlbnNhciBqdW50b3MgYXF1ZWxsbyBxdWUgbm9zIGltcG9ydGE6KiogZWwgbWFyY28gY29uY2VwdHVhbCBkZWwgcGVuc2FtaWVudG8gY29sZWN0aXZvIGVuIHF1ZSBMT0dPUyBzZSBpbnNjcmliZS4KLSAqKk3DoXMgYWxsw6EgZGUgdW5hIHBlcnNvbmEsIHVuIHZvdG86KiogZWwgZGlzZcOxbyBkZSBwYXJ0aWNpcGFjacOzbiBlbiBlbCBxdWUgdW4gaW5zdHJ1bWVudG8gY29tbyBMT0dPUyBjb2JyYSBzZW50aWRvLgo="

# ======================= PROGRAMA =======================
import shutil, sys, base64
BACKUP = ".backup_que_es_logos"
DOC_FILE = 'que-es-logos.md'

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
    if 'logosEvaluationPipeline' not in s: return False, 'app.js no usa logosEvaluationPipeline'
    if re.search(r"require\([^)]*LogosEngine", s): return False, 'app.js usa LogosEngine (motor con abstencion): el texto sobre "lo que todavia no existe" quedaria desactualizado'
    return True, 'app.js usa logosEvaluationPipeline (motor actual de /api/logos/compare)'

def cmd_plan(roots):
    ok, msg = engine_ok(); print(('Motor: ' if ok else 'AVISO: ') + msg + '\n')
    for r in roots:
        p = build(r); print('Plan para %s' % r)
        for n in p['notes']: print('  ' + n)
        print('  Archivos nuevos: %d. Archivos que se escriben en total: %d. Arbol: %d entradas.\n' % (len(p['new']), len(p['writes']), len(p['tree'])))
        f0 = [e for e in p['tree'] if e['folder'] == p['tree'][[x['file'] for x in p['tree']].index(p['new'][0])]['folder']]
        for e in f0: print('    %2d  %s' % (e['order'], e['title']))
        print()
    print('No se cambio nada. Para aplicar:  python3 instalar_que_es_logos.py --aplicar')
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
    print('Listo. Copia de seguridad en %s/ (deshacer: python3 instalar_que_es_logos.py --undo).' % BACKUP)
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

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
instalar_tcs_intro.py - Revisa "Todo Ciudadano Sabe: un curriculum universal..." y lo divide en 2 partes de ~5 min.

  python3 instalar_tcs_intro.py --plan      muestra que haria (no cambia nada)
  python3 instalar_tcs_intro.py --aplicar   aplica (copia de seguridad en .backup_tcs_intro/)
  python3 instalar_tcs_intro.py --undo      deshace todo

Corrige las referencias a Bateson (titulo en espanol, capitulo, "pauta que conecta", Korzybski), quita las areas futuras (estadistica, economia, psicologia, matematicas, filosofia),
describe el Rey Filosofo como tutor cognitivo personalizado (con la zona de desarrollo proximo), alinea SOPHIA, agrega Conexiones y Referencias. Quita la carpeta
"01-Todo-Ciudadano-Sabe" (los 7 documentos quedan directamente en la biblioteca "Todo Ciudadano Sabe").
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

DOC_B64 = "IyBUb2RvIENpdWRhZGFubyBTYWJlOiB1biBjdXJyw61jdWx1bSB1bml2ZXJzYWwgcGFyYSBjb21wcmVuZGVyIGVsIG11bmRvCgojIyBQcmVndW50YSBjZW50cmFsCgrCv1F1w6kgY29uY2VwdG9zIGF1bWVudGFuIGxhIGNhcGFjaWRhZCBkZSB1bmEgcGVyc29uYSBwYXJhIGNvbnN0cnVpciBtb2RlbG9zIGFkZWN1YWRvcyBkZWwgbXVuZG8gcXVlIGxhIHJvZGVhPwoKIyMgSWRlYSBjZW50cmFsCgpUb2RvIENpdWRhZGFubyBTYWJlIGVzIHVuYSBiaWJsaW90ZWNhIGRlIGxhIEFjYWRlbWlhIGRlZGljYWRhIGEgcmV1bmlyIGNvbmNlcHRvcyBmdW5kYW1lbnRhbGVzIHF1ZSBwZXJtaXRhbiBjb21wcmVuZGVyLCBhbmFsaXphciB5IGNvbmVjdGFyIGZlbsOzbWVub3MgZGVsIG11bmRvIGNvbnRlbXBvcsOhbmVvLgoKTm8gcHJldGVuZGUgc2VyIHVuYSBlbmNpY2xvcGVkaWEuCgpUYW1wb2NvIHByZXRlbmRlIHJlcHJvZHVjaXIgbG9zIHByb2dyYW1hcyBlc2NvbGFyZXMgbyB1bml2ZXJzaXRhcmlvcyBkZSB1biBkZXRlcm1pbmFkbyBwYcOtcy4KCkJ1c2NhIGNvbnN0cnVpciB1biBuw7pjbGVvIHVuaXZlcnNhbCBkZSBjb25vY2ltaWVudG9zIHkgbW9kZWxvcyBtZW50YWxlcyBxdWUgYXVtZW50ZW4gbGEgY2FwYWNpZGFkIGRlIHVuYSBwZXJzb25hIHBhcmEgcGVuc2FyIHNvYnJlIGxhIHJlYWxpZGFkLgoKU3UgaW5zcGlyYWNpw7NuIGZ1bmRhbWVudGFsIHByb3ZpZW5lIGRlIEdyZWdvcnkgQmF0ZXNvbiB5IGRlbCBjYXDDrXR1bG8gwqtUb2RvIGVzY29sYXIgc2FiZcK7ICjCq0V2ZXJ5IFNjaG9vbGJveSBLbm93c8K7KSBkZSBzdSBsaWJybyAqTWluZCBhbmQgTmF0dXJlKiAoMTk3OSksIHB1YmxpY2FkbyBlbiBlc3Bhw7FvbCBjb21vICpFc3DDrXJpdHUgeSBuYXR1cmFsZXphKi4KCkxhIGlkZWEgcHVlZGUgcmVzdW1pcnNlIGFzw606Cgo+ICJVbmEgZWR1Y2FjacOzbiB2ZXJkYWRlcmFtZW50ZSDDunRpbCBubyBjb25zaXN0ZSBzb2xhbWVudGUgZW4gYWN1bXVsYXIgaW5mb3JtYWNpw7NuLCBzaW5vIGVuIGFwcmVuZGVyIGxhcyBlc3RydWN0dXJhcyBjb25jZXB0dWFsZXMgcXVlIHBlcm1pdGVuIGNvbXByZW5kZXIgcmVsYWNpb25lcywgcGF0cm9uZXMgeSBwcm9jZXNvcy4iCgotLS0KCiMjIDEuIExhIGluc3BpcmFjacOzbiBkZSBHcmVnb3J5IEJhdGVzb24KCkVuIGVsIGNhcMOtdHVsbyDCq1RvZG8gZXNjb2xhciBzYWJlwrsgZGUgKkVzcMOtcml0dSB5IG5hdHVyYWxlemEqLCBHcmVnb3J5IEJhdGVzb24gcmXDum5lIHVuYSBzZXJpZSBkZSBwcmVzdXB1ZXN0b3MgZnVuZGFtZW50YWxlcyBzb2JyZSBjw7NtbyBjb25vY2Vtb3MgeSBjw7NtbyBmdW5jaW9uYSBlbCBtdW5kby4KClN1IHByZW9jdXBhY2nDs24gbm8gZXJhIGNvbnN0cnVpciB1bmEgZW5jaWNsb3BlZGlhIGRlIGNvbm9jaW1pZW50b3MuCgpFcmEgaWRlbnRpZmljYXIgZm9ybWFzIGRlIHBlbnNhci4KCkxvcyBjb25jZXB0b3MgcXVlIHJlY29ycmVuIGVzZSBsaWJybyBpbmNsdXllbjoKCi0gZGlmZXJlbmNpYTsKLSBpbmZvcm1hY2nDs247Ci0gbWFwYSB5IHRlcnJpdG9yaW8gKGRpc3RpbmNpw7NuIGZvcm11bGFkYSBwb3IgQWxmcmVkIEtvcnp5YnNraSwgcXVlIEJhdGVzb24gcmV0b21hKTsKLSBjYXVzYWxpZGFkOwotIHRpcG9zIGzDs2dpY29zOwotIG5pdmVsZXMgZGUgYWJzdHJhY2Npw7NuOwotIHNpc3RlbWFzOwotIHJldHJvYWxpbWVudGFjacOzbjsKLSBldm9sdWNpw7NuOwotIGFwcmVuZGl6YWplOwotIHJlbGFjaW9uZXMgZW50cmUgcGFydGVzIHkgdG90YWxpZGFkLgoKRXN0b3MgY29uY2VwdG9zIHRpZW5lbiB1bmEgY2FyYWN0ZXLDrXN0aWNhIHBhcnRpY3VsYXI6CgpwdWVkZW4gdXRpbGl6YXJzZSBwYXJhIHBlbnNhciBzb2JyZSBtdWNob3MgZG9taW5pb3MgZGlmZXJlbnRlcy4KCkxhIG1pc21hIGVzdHJ1Y3R1cmEgY29uY2VwdHVhbCBwdWVkZSBheXVkYXIgYSBjb21wcmVuZGVyIHVuIGVjb3Npc3RlbWEsIHVuYSBvcmdhbml6YWNpw7NuLCB1bmEgZmFtaWxpYSwgdW5hIGVjb25vbcOtYSwgdW5hIGRlbW9jcmFjaWEgbyB1bmEgY29udmVyc2FjacOzbi4KCkVzZSBlcyBlbCBwcmluY2lwaW8gcXVlIFRvZG8gQ2l1ZGFkYW5vIFNhYmUgYnVzY2EgcmVjdXBlcmFyLgoKLS0tCgojIyAyLiBVbiBjdXJyw61jdWx1bSB1bml2ZXJzYWwKClRvZG8gQ2l1ZGFkYW5vIFNhYmUgYnVzY2EgZnVuY2lvbmFyIGNvbW8gdW5hIGVzcGVjaWUgZGUgY3VycsOtY3VsdW0gdW5pdmVyc2FsIG3DrW5pbW8sIGluZGVwZW5kaWVudGUgZGUgbG9zIHByb2dyYW1hcyBlZHVjYXRpdm9zIGVzcGVjw61maWNvcyBkZSBjYWRhIHBhw61zLgoKTG9zIHNpc3RlbWFzIGVzY29sYXJlcyBuZWNlc2FyaWFtZW50ZSBkZWJlbiBzZWxlY2Npb25hciBjb250ZW5pZG9zIGRlIGFjdWVyZG8gY29uOgoKLSBoaXN0b3JpYTsKLSBjdWx0dXJhOwotIG5lY2VzaWRhZGVzIG5hY2lvbmFsZXM7Ci0gaW5zdGl0dWNpb25lczsKLSB0cmFkaWNpb25lcyBlZHVjYXRpdmFzOwotIGRlc2Fycm9sbG8gZWNvbsOzbWljbzsKLSBkZWNpc2lvbmVzIHBvbMOtdGljYXMuCgpUb2RvIENpdWRhZGFubyBTYWJlIHBlcnNpZ3VlIG90cmEgZmluYWxpZGFkLgoKTm8gaW50ZW50YSByZWVtcGxhemFyIGVzb3MgY3VycsOtY3VsdW1zLgoKQnVzY2EgaWRlbnRpZmljYXIgYXF1ZWxsb3MgY29ub2NpbWllbnRvcyBxdWUgcG9zZWVuIHVuIGFsdG8gcG9kZXI6CgotIGV4cGxpY2F0aXZvOwotIGNvbmVjdGl2bzsKLSBwcmVkaWN0aXZvOwotIGluc3RydW1lbnRhbDsKLSBlcGlzdGVtb2zDs2dpY28uCgpQb3IgZWxsbywgdW5hIHBlcnNvbmEgcG9kcsOtYSBoYWJlciBlc3R1ZGlhZG8gZW4gc2lzdGVtYXMgZWR1Y2F0aXZvcyBjb21wbGV0YW1lbnRlIGRpZmVyZW50ZXMgeSwgYXVuIGFzw60sIGNvbXBhcnRpciB1biBuw7pjbGVvIGNvbcO6biBkZSBoZXJyYW1pZW50YXMgY29uY2VwdHVhbGVzIHBhcmEgY29tcHJlbmRlciBlbCBtdW5kby4KCkxhIHByZWd1bnRhIG5vIGVzOgoKPiAiwr9RdcOpIGRlYmUgc2FiZXIgdW4gY2l1ZGFkYW5vIGRlIGRldGVybWluYWRvIHBhw61zPyIKClNpbm86Cgo+ICLCv1F1w6kgZGViZXLDrWEgY29tcHJlbmRlciBjdWFscXVpZXIgcGVyc29uYSBwYXJhIHBvZGVyIHBlbnNhciBtZWpvciBzb2JyZSBlbCBtdW5kbyBlbiBxdWUgdml2ZT8iCgotLS0KCiMjIDMuIE5vIGVzIHVuYSBjb2xlY2Npw7NuIGRlIGRhdG9zCgpVbmEgY2FyYWN0ZXLDrXN0aWNhIGZ1bmRhbWVudGFsIGRlIGVzdGEgYmlibGlvdGVjYSBlcyBsYSBkaWZlcmVuY2lhIGVudHJlIGluZm9ybWFjacOzbiB5IG1vZGVsb3MuCgpTYWJlciBxdWUgZGV0ZXJtaW5hZG8gYWNvbnRlY2ltaWVudG8gb2N1cnJpw7MgcHVlZGUgc2VyIMO6dGlsLgoKQ29tcHJlbmRlciBsb3MgY29uY2VwdG9zIHF1ZSBwZXJtaXRlbiBhbmFsaXphciBwb3IgcXXDqSBvY3VycmnDsyBwdWVkZSBzZXIgbXVjaG8gbcOhcyBwb2Rlcm9zby4KClBvciBlamVtcGxvOgoKLSBjb25vY2VyIHVuIGFjb250ZWNpbWllbnRvIGVzIGluZm9ybWFjacOzbjsKLSBjb21wcmVuZGVyIGxhIHJldHJvYWxpbWVudGFjacOzbiBwZXJtaXRlIHJlY29ub2NlciBjw7NtbyBzZSBzb3N0aWVuZSBvIHNlIGRlc2VxdWlsaWJyYSB1biBzaXN0ZW1hIGVuIG11Y2hvcyBvdHJvcyBjYXNvczsKLSBjb25vY2VyIHVuYSBjaWZyYSBlcyBpbmZvcm1hY2nDs247Ci0gY29tcHJlbmRlciBsYSBkaXN0aW5jacOzbiBlbnRyZSBtYXBhIHkgdGVycml0b3JpbyBwZXJtaXRlIHByZWd1bnRhcnNlIHF1w6kgcmVwcmVzZW50YSByZWFsbWVudGUgY3VhbHF1aWVyIGNpZnJhIG8gZGVzY3JpcGNpw7NuOwotIGNvbm9jZXIgdW4gbWFsZW50ZW5kaWRvIGVzIGluZm9ybWFjacOzbjsKLSBjb21wcmVuZGVyIGxvcyB0aXBvcyBsw7NnaWNvcyBwZXJtaXRlIHJlY29ub2NlciBjdcOhbmRvIHNlIGNvbmZ1bmRlbiBuaXZlbGVzIGRlIHNpZ25pZmljYWRvLCBjb21vIHVuYSBicm9tYSB0b21hZGEgZW4gc2VyaW8uCgpQb3IgZXNvLCBsYSB1bmlkYWQgZnVuZGFtZW50YWwgZGUgVG9kbyBDaXVkYWRhbm8gU2FiZSBubyBlcyBlbCBkYXRvLgoKRXMgZWwgY29uY2VwdG8gdHJhbnNmZXJpYmxlLgoKLS0tCgojIyA0LiBFbCBjcml0ZXJpbyBkZSBzZWxlY2Npw7NuCgpVbiBjb25jZXB0byBwdWVkZSBpbmNvcnBvcmFyc2UgYSBUb2RvIENpdWRhZGFubyBTYWJlIGN1YW5kbyBwb3NlZSB1biBwb2RlciBzaWduaWZpY2F0aXZvIHBhcmEgYXVtZW50YXIgbGEgY2FwYWNpZGFkIGRlIGNvbXByZW5zacOzbiBkZWwgY2l1ZGFkYW5vLgoKRW50cmUgbG9zIGNyaXRlcmlvcyBwb3NpYmxlcyBzZSBlbmN1ZW50cmFuOgoKKipQb2RlciBleHBsaWNhdGl2byoqCgpQZXJtaXRlIGNvbXByZW5kZXIgdW5hIGdyYW4gY2FudGlkYWQgZGUgZmVuw7NtZW5vcy4KCioqUG9kZXIgY29uZWN0aXZvKioKClBlcm1pdGUgcmVsYWNpb25hciBjb25vY2ltaWVudG9zIHF1ZSBub3JtYWxtZW50ZSBhcGFyZWNlbiBzZXBhcmFkb3MuCgoqKlBvZGVyIHByZWRpY3Rpdm8qKgoKUGVybWl0ZSBhbnRpY2lwYXIgY29uc2VjdWVuY2lhcyBvIGNvbXBvcnRhbWllbnRvcy4KCioqUG9kZXIgaW5zdHJ1bWVudGFsKioKClBlcm1pdGUgdG9tYXIgbWVqb3JlcyBkZWNpc2lvbmVzLgoKKipQb2RlciBlcGlzdGVtb2zDs2dpY28qKgoKUGVybWl0ZSBkaXN0aW5ndWlyIGVudHJlIGNvbm9jaW1pZW50bywgZXZpZGVuY2lhLCBpbnRlcnByZXRhY2nDs24gZSBpbmNlcnRpZHVtYnJlLgoKKipQb2RlciBkZWxpYmVyYXRpdm8qKgoKUGVybWl0ZSBjb21wcmVuZGVyIG1lam9yIGxvcyBkZXNhY3VlcmRvcyBww7pibGljb3MuCgpQb3IgZWxsbywgbGEgcHJlZ3VudGEgcXVlIGRlYmUgYWNvbXBhw7FhciBsYSBjcmVhY2nDs24gZGUgY2FkYSBkb2N1bWVudG8gZXM6Cgo+IMK/UXXDqSBmZW7Ds21lbm9zIGFkaWNpb25hbGVzIHB1ZWRvIGNvbXByZW5kZXIgZGVzcHXDqXMgZGUgYXByZW5kZXIgZXN0ZSBjb25jZXB0bz8KCi0tLQoKIyMgNS4gTGEgZXN0cnVjdHVyYSBkZSBsb3MgZG9jdW1lbnRvcwoKTG9zIGRvY3VtZW50b3MgZGUgVG9kbyBDaXVkYWRhbm8gU2FiZSBkZWJlbiBzZXIgYnJldmVzIHkgY29uY2VwdHVhbG1lbnRlIGRlbnNvcy4KCkxhIGludGVuY2nDs24gZXMgcXVlIGNhZGEgZG9jdW1lbnRvIHB1ZWRhIHNlciBsZcOtZG8gZW4gYXByb3hpbWFkYW1lbnRlIGNpbmNvIG1pbnV0b3MuCgpDYWRhIHVuaWRhZCBkZWJlIGNvbmNlbnRyYXJzZSBlbiB1bmEgaWRlYSBjZW50cmFsLgoKTm8gc2UgYnVzY2EgY29udmVydGlyIGNhZGEgZG9jdW1lbnRvIGVuIHVuIHRyYXRhZG8uCgpVbiBkb2N1bWVudG8gZGViZXLDrWEgcGVybWl0aXIgcXVlIHVuYSBwZXJzb25hOgoKMS4gY29tcHJlbmRhIGVsIGNvbmNlcHRvOwoyLiB2ZWEgcG9yIHF1w6kgaW1wb3J0YTsKMy4gb2JzZXJ2ZSBlamVtcGxvczsKNC4gcHVlZGEgcmVsYWNpb25hcmxvIGNvbiBvdHJvcyBjb25jZXB0b3M7CjUuIHB1ZWRhIHV0aWxpemFybG8gcG9zdGVyaW9ybWVudGUgcGFyYSBhbmFsaXphciB1biBwcm9ibGVtYS4KCkxhIGJyZXZlZGFkIG5vIHNpZ25pZmljYSBzdXBlcmZpY2lhbGlkYWQuCgpTaWduaWZpY2EgY29uY2VudHJhY2nDs24gY29uY2VwdHVhbC4KCi0tLQoKIyMgNi4gRWwgbWFwYSBkZSBjb25jZXB0b3MKClRvZG8gQ2l1ZGFkYW5vIFNhYmUgbm8gZGViZSBlbnRlbmRlcnNlIGNvbW8gdW5hIGxpc3RhIGxpbmVhbCBkZSBjb250ZW5pZG9zLgoKTG9zIGRvY3VtZW50b3MgZm9ybWFuIHVuYSByZWQuCgpVbiBjb25jZXB0byBwdWVkZSBjb25lY3RhcnNlIGNvbiBtdWNob3Mgb3Ryb3MuCgpQb3IgZWplbXBsbzoKCioqZGlmZXJlbmNpYSoqCgpwdWVkZSBjb25lY3RhcnNlIGNvbjoKCi0gaW5mb3JtYWNpw7NuOwotIHBlcmNlcGNpw7NuOwotIG1hcGEgeSB0ZXJyaXRvcmlvOwotIGFwcmVuZGl6YWplOwotIGNhbWJpby4KCkEgc3UgdmV6OgoKKipyZXRyb2FsaW1lbnRhY2nDs24qKgoKcHVlZGUgY29uZWN0YXJzZSBjb246CgotIHNpc3RlbWFzOwotIGNhdXNhbGlkYWQgY2lyY3VsYXI7Ci0gZXZvbHVjacOzbjsKLSBhcHJlbmRpemFqZTsKLSBlY29sb2fDrWE7Ci0gb3JnYW5pemFjaW9uZXMuCgpFbCBvYmpldGl2byBmaW5hbCBubyBlcyBxdWUgZWwgY2l1ZGFkYW5vIG1lbW9yaWNlIHVuYSBsaXN0YSBkZSBjb25jZXB0b3MuCgpFcyBxdWUgcHVlZGEgY29tZW56YXIgYSB2ZXIgbGFzIGNvbmV4aW9uZXMgZW50cmUgZWxsb3MuCgotLS0KCiMjIDcuIEVsIG7DumNsZW8gYmF0ZXNvbmlhbm8KCkVsIHByaW1lciBuw7pjbGVvIGRlIGxhIGJpYmxpb3RlY2EgZGViZSBjb25zZXJ2YXIgbGEgbMOzZ2ljYSBkZSAqVG9kbyBlc2NvbGFyIHNhYmUqLgoKRW50cmUgbG9zIGNvbmNlcHRvcyBmdW5kYW1lbnRhbGVzIHB1ZWRlbiBlbmNvbnRyYXJzZToKCi0gbGEgcGF1dGEgcXVlIGNvbmVjdGE7Ci0gbGEgZGlmZXJlbmNpYSBxdWUgaGFjZSB1bmEgZGlmZXJlbmNpYTsKLSBlbCBtYXBhIHkgZWwgdGVycml0b3JpbzsKLSBjYXVzYWxpZGFkIHkgY2lyY3VsYXJpZGFkOwotIHJldHJvYWxpbWVudGFjacOzbjsKLSBzaXN0ZW1hczsKLSB0aXBvcyBsw7NnaWNvczsKLSBuaXZlbGVzIGRlIGFic3RyYWNjacOzbjsKLSBpbmZvcm1hY2nDs247Ci0gY29udGV4dG87Ci0gYXByZW5kaXphamU7Ci0gZXZvbHVjacOzbjsKLSBwYXRyb25lczsKLSByZWxhY2lvbmVzIGVudHJlIHRvdGFsaWRhZCB5IHBhcnRlcy4KCkVzdGUgbsO6Y2xlbyBjb25zdGl0dXllIGxhIGNvbHVtbmEgdmVydGVicmFsIGNvbmNlcHR1YWwgZGUgbGEgYmlibGlvdGVjYS4KCkxvcyBjb250ZW5pZG9zIHF1ZSBzZSBpbmNvcnBvcmVuIGRlc3B1w6lzIGRlYmVuIGRpYWxvZ2FyIGNvbiDDqWwuCgotLS0KCiMjIDguIExhIHJlbGFjacOzbiBjb24gZWwgcGVuc2FtaWVudG8gY3LDrXRpY28KClRvZG8gQ2l1ZGFkYW5vIFNhYmUgcG9zZWUgdW5hIGZpbmFsaWRhZCB0cmFuc3ZlcnNhbDoKCmRlc2Fycm9sbGFyIHBlbnNhbWllbnRvIGNyw610aWNvLgoKQ2FkYSBjb25jZXB0byBkZWJlIGF1bWVudGFyIGxhIGNhcGFjaWRhZCBkZWwgY2l1ZGFkYW5vIHBhcmE6CgotIGZvcm11bGFyIG1lam9yZXMgcHJlZ3VudGFzOwotIHJlY29ub2NlciBzdXB1ZXN0b3M7Ci0gaWRlbnRpZmljYXIgcmVsYWNpb25lcyBjYXVzYWxlczsKLSBldmFsdWFyIGV2aWRlbmNpYTsKLSByZWNvbm9jZXIgaW5jZXJ0aWR1bWJyZTsKLSBjb21wYXJhciBleHBsaWNhY2lvbmVzOwotIGRldGVjdGFyIGVycm9yZXM7Ci0gY2FtYmlhciBkZSBvcGluacOzbiBmcmVudGUgYSBudWV2YSBldmlkZW5jaWE7Ci0gZGlzdGluZ3VpciBoZWNob3MgZGUgaW50ZXJwcmV0YWNpb25lczsKLSBjb25zdHJ1aXIgbWVqb3JlcyBtb2RlbG9zIGRlIGxhIHJlYWxpZGFkLgoKUG9yIGVsbG8sIGVzdGEgYmlibGlvdGVjYSBubyBjb25zdGl0dXllIHNpbXBsZW1lbnRlIHVuYSBjb2xlY2Npw7NuIGRlIGNvbnRlbmlkb3MgZWR1Y2F0aXZvcy4KCkVzIHVuYSBpbmZyYWVzdHJ1Y3R1cmEgcGFyYSBkZXNhcnJvbGxhciBhbGZhYmV0aXphY2nDs24gY29nbml0aXZhIHkgZXBpc3RlbW9sw7NnaWNhLgoKLS0tCgojIyA5LiBSZWxhY2nDs24gY29uIGVsIFJleSBGaWzDs3NvZm8KClRvZG8gQ2l1ZGFkYW5vIFNhYmUgcHJvcG9yY2lvbmEgY29udGVuaWRvLiBFbCBSZXkgRmlsw7Nzb2ZvIGVzIHVuIHR1dG9yIGNvZ25pdGl2byBwZXJzb25hbGl6YWRvIHF1ZSBidXNjYSBhY29tcGHDsWFydGUgZW4gbGEgY29tcHJlbnNpw7NuIGRlIGxvIHF1ZSBsZWVzLgoKU3UgaWRlYSBkZSBmb25kbyB2aWVuZSBkZSBMZXYgVnlnb3Rza3k6IGxhICoqem9uYSBkZSBkZXNhcnJvbGxvIHByw7N4aW1vKiogZXMgbGEgZGlzdGFuY2lhIGVudHJlIGxvIHF1ZSB1bmEgcGVyc29uYSBwdWVkZSBjb21wcmVuZGVyIHBvciBzw60gc29sYSB5IGxvIHF1ZSBwdWVkZSBjb21wcmVuZGVyIGNvbiBsYSBheXVkYSBhZGVjdWFkYS4gVW4gYnVlbiB0dXRvciBubyB0ZSBkYSBsYSByZXNwdWVzdGEgbmkgdGUgZXhwbGljYSBsbyBxdWUgeWEgc2FiZXMuIFRlIGF5dWRhIGp1c3RvIGVuIGVzZSBtYXJnZW4sIGNvbiBsYSBwcmVndW50YSwgZWwgZWplbXBsbyBvIGxhIGFuYWxvZ8OtYSBxdWUgbmVjZXNpdGFzIHBhcmEgZGFyIGVsIHNpZ3VpZW50ZSBwYXNvLCB5IHJldGlyYSBlc2EgYXl1ZGEgYSBtZWRpZGEgcXVlIGF2YW56YXMuCgpTaSB1biBjb25jZXB0byBubyBzZSBjb21wcmVuZGUsIGVuIGx1Z2FyIGRlIGFiYW5kb25hciBsYSBsZWN0dXJhIHB1ZWRlcyBwZWRpciBheXVkYSBhbCBSZXkgRmlsw7Nzb2ZvLCBxdWUgc2UgYWRhcHRhIGEgdHUgbml2ZWwgeSBhIGxvIHF1ZSB5YSBzYWJlcy4KCkRlIGVzdGEgbWFuZXJhOgoKPiBUb2RvIENpdWRhZGFubyBTYWJlIHByb3BvcmNpb25hIGxvcyBtb2RlbG9zLgo+IEVsIFJleSBGaWzDs3NvZm8gYXl1ZGEgYSBhcHJlbmRlcmxvcy4KCkVzdGEgcmVsYWNpw7NuIGNvbnN0aXR1eWUgdW5hIGRlIGxhcyBjYXJhY3RlcsOtc3RpY2FzIGZ1bmRhbWVudGFsZXMgZGUgbGEgQWNhZGVtaWEuCgotLS0KCiMjIDEwLiBSZWxhY2nDs24gY29uIFNPUEhJQQoKTG9zIGRvY3VtZW50b3MgZGUgVG9kbyBDaXVkYWRhbm8gU2FiZSBmb3JtYW4gcGFydGUgZGUgbGEgQWNhZGVtaWEgeSwgY29tbyB0YWxlcywgcHVlZGVuIHNlciBzb21ldGlkb3MgYWwgZmlsdHJvIGVwaXN0ZW1vbMOzZ2ljbyBkZSBTT1BISUEuCgpTT1BISUEgZXhhbWluYSBjaW5jbyBkaW1lbnNpb25lcyBkZWwgcmF6b25hbWllbnRvIGRlIHVuIHRleHRvOgoKLSBlc3RydWN0dXJhIGzDs2dpY2E7Ci0gaW5mZXJlbmNpYTsKLSBjYWxpYnJhY2nDs24gZXBpc3TDqW1pY2E7Ci0gdHJhbnNwYXJlbmNpYSByZXTDs3JpY2E7Ci0gcGVydGluZW5jaWEgZGVsaWJlcmF0aXZhLgoKRXN0byBubyBzaWduaWZpY2EgcXVlIFNPUEhJQSBkZXRlcm1pbmUgcXXDqSBjb25jZXB0b3MgZGViZSBhcHJlbmRlciBsYSBjaXVkYWRhbsOtYS4KCkxhIHNlbGVjY2nDs24gZGUgY29uY2VwdG9zIGNvbnN0aXR1eWUgdW5hIGRlY2lzacOzbiBlZGl0b3JpYWwgeSBjb211bml0YXJpYS4KClNPUEhJQSBzZcOxYWxhIHF1w6kgcGFydGVzIGRlIHVuIGNvbnRlbmlkbyB2YWxlIGxhIHBlbmEgZXhhbWluYXIgY29uIG3DoXMgYXRlbmNpw7NuOyBsYSBkZWNpc2nDs24gZWRpdG9yaWFsIHNpZ3VlIHNpZW5kbyBodW1hbmEuCgotLS0KCiMjIDExLiBVbmEgYmlibGlvdGVjYSBxdWUgcHVlZGUgY3JlY2VyCgpUb2RvIENpdWRhZGFubyBTYWJlIG5vIGRlYmUgY29uc2lkZXJhcnNlIGNlcnJhZG8uCgpFbCBjb25vY2ltaWVudG8gcmVsZXZhbnRlIHBhcmEgbGEgY2l1ZGFkYW7DrWEgY2FtYmlhLgoKTnVldmFzIHRlY25vbG9nw61hcyBwdWVkZW4gdHJhbnNmb3JtYXIgbGEgc29jaWVkYWQuCgpOdWV2b3MgZGVzY3VicmltaWVudG9zIHB1ZWRlbiBtb2RpZmljYXIgbW9kZWxvcyBhbnRlcmlvcmVzLgoKTnVldm9zIHByb2JsZW1hcyBwdWVkZW4gcmVxdWVyaXIgbnVldm9zIGNvbmNlcHRvcy4KClBvciBlbGxvLCBsYSBiaWJsaW90ZWNhIGRlYmUgcG9kZXIgaW5jb3Jwb3JhciBwcm9ncmVzaXZhbWVudGU6CgotIG51ZXZvcyBjb25jZXB0b3M7Ci0gbnVldmFzIGNvbmV4aW9uZXM7Ci0gbnVldm9zIGVqZW1wbG9zOwotIGNvcnJlY2Npb25lczsKLSBhY3R1YWxpemFjaW9uZXM7Ci0gZG9jdW1lbnRvcyBkZXJpdmFkb3MuCgpMYSBlc3RydWN0dXJhIGRlYmUgcGVybWFuZWNlciBhYmllcnRhLgoKLS0tCgojIyAxMi4gUHJvZHVjY2nDs24gY29tdW5pdGFyaWEKCkVuIHVuYSBldGFwYSBwb3N0ZXJpb3IsIGxhIGNvbXVuaWRhZCBwb2Ryw6EgcHJvcG9uZXIgbnVldm9zIGRvY3VtZW50b3MgcGFyYSBUb2RvIENpdWRhZGFubyBTYWJlLgoKRWwgcHJvY2VzbyBwdWVkZSBpbnRlZ3JhcjoKCj4gcHJvcHVlc3RhIOKGkiBldmFsdWFjacOzbiDihpIgZGlzY3VzacOzbiDihpIgbWVqb3JhIOKGkiB2YWxvcmFjacOzbiBjb211bml0YXJpYSDihpIgaW5jb3Jwb3JhY2nDs24KCkRlIGVzdGUgbW9kbywgbGEgYmlibGlvdGVjYSBwdWVkZSB0cmFuc2Zvcm1hcnNlIHByb2dyZXNpdmFtZW50ZSBlbiB1bmEgY29uc3RydWNjacOzbiBjb2xlY3RpdmEuCgpMYSBjb211bmlkYWQgbm8gc29sYW1lbnRlIGNvbnN1bWUgY29ub2NpbWllbnRvLgoKVGFtYmnDqW4gcHVlZGUgY29udHJpYnVpciBhIHByb2R1Y2lybG8sIGRpc2N1dGlybG8geSBtZWpvcmFybG8uCgotLS0KCiMjIDEzLiBVbmEgYmlibGlvdGVjYSBwYXJhIHVuYSBjaXVkYWRhbsOtYSBjb25lY3RhZGEKCkxhIGZ1bmNpw7NuIMO6bHRpbWEgZGUgVG9kbyBDaXVkYWRhbm8gU2FiZSBubyBlcyBxdWUgdW5hIHBlcnNvbmEgcHVlZGEgZGVjaXI6Cgo+ICJIZSBsZcOtZG8gdmVpbnRlIGRvY3VtZW50b3MuIgoKTGEgZmluYWxpZGFkIGVzIHF1ZSBwdWVkYSBkZWNpcjoKCj4gIkFob3JhIHB1ZWRvIGNvbXByZW5kZXIgY29zYXMgcXVlIGFudGVzIG5vIHBvZMOtYSBjb21wcmVuZGVyLiIKCkVsIHZhbG9yIGRlIHVuIGNvbmNlcHRvIGF1bWVudGEgY3VhbmRvIHBlcm1pdGUgaWx1bWluYXIgZmVuw7NtZW5vcyBkaWZlcmVudGVzLgoKVW5hIHBlcnNvbmEgcXVlIGNvbXByZW5kZToKCi0gZGlmZXJlbmNpYTsKLSBpbmZvcm1hY2nDs247Ci0gbWFwYSB5IHRlcnJpdG9yaW87Ci0gY2F1c2FsaWRhZCB5IHJldHJvYWxpbWVudGFjacOzbjsKLSBzaXN0ZW1hczsKLSBuaXZlbGVzIGzDs2dpY29zOwotIGFwcmVuZGl6YWplOwoKcG9zZWUgaGVycmFtaWVudGFzIHF1ZSBwdWVkZSBhcGxpY2FyIGEgcG9sw610aWNhLCBlY29ub23DrWEsIGNpZW5jaWEsIHJlbGFjaW9uZXMgc29jaWFsZXMsIG1lZGlvcyBkZSBjb211bmljYWNpw7NuIHkgZGVjaXNpb25lcyBwZXJzb25hbGVzLgoKRXNlIGVzIGVsIHByaW5jaXBpbyBmdW5kYW1lbnRhbCBkZSBsYSBiaWJsaW90ZWNhLgoKLS0tCgojIyAxNC4gTGEgYXRlbmNpw7NuIGNvbW8gcmVjdXJzbyBjaXVkYWRhbm8KClRvZG8gQ2l1ZGFkYW5vIFNhYmUgZm9ybWEgcGFydGUgZGUgdW5hIGNvbmNlcGNpw7NuIG3DoXMgYW1wbGlhIGRlIExvZ29EZW1vY3JhY3kuCgpFbiBlbCBlY29zaXN0ZW1hIGRpZ2l0YWwgY29udGVtcG9yw6FuZW8sIGxhIGF0ZW5jacOzbiBjb25zdGl0dXllIHVubyBkZSBsb3MgcmVjdXJzb3MgbcOhcyBkaXNwdXRhZG9zLgoKTXVjaGFzIHBsYXRhZm9ybWFzIGRpZ2l0YWxlcyBjb21waXRlbiBwb3IgbWFudGVuZXIgYWwgdXN1YXJpbyBtaXJhbmRvLCBkZXNwbGF6w6FuZG9zZSB5IHJlYWNjaW9uYW5kby4KCkxvZ29EZW1vY3JhY3kgcHJvcG9uZSB1bmEgZXhwZXJpZW5jaWEgZGlmZXJlbnRlLgoKRW4gbHVnYXIgZGUgb3B0aW1pemFyIMO6bmljYW1lbnRlIGVsIHRpZW1wbyBkZSBwZXJtYW5lbmNpYSwgYnVzY2EgYXVtZW50YXIgZWwgdmFsb3IgY29nbml0aXZvIGRlIGxhIGF0ZW5jacOzbi4KCkxhIGludml0YWNpw7NuIGVzIHNpbXBsZToKCj4gZGV0ZW5lcnNlLCBsZWVyLCBjb21wcmVuZGVyLCBwcmVndW50YXIgeSBwZW5zYXIuCgpVbiBkb2N1bWVudG8gZGUgY2luY28gbWludXRvcyBwdWVkZSBjb252ZXJ0aXJzZSBlbiBlbCBwdW50byBkZSBwYXJ0aWRhIGRlIHVuYSBjb252ZXJzYWNpw7NuIGNvbiBlbCBSZXkgRmlsw7Nzb2ZvLCB1bmEgZGVsaWJlcmFjacOzbiBlbiBMT0dPUywgdW5hIGludmVzdGlnYWNpw7NuIHBvc3RlcmlvciBvIHVuYSBudWV2YSBjb250cmlidWNpw7NuIGRlIGxhIGNvbXVuaWRhZC4KCkxhIGF0ZW5jacOzbiBkZWphIGFzw60gZGUgc2VyIHNvbGFtZW50ZSB1biByZWN1cnNvIGNvbWVyY2lhbC4KClNlIGNvbnZpZXJ0ZSBlbiB1biByZWN1cnNvIGNpdWRhZGFuby4KCi0tLQoKIyMgMTUuIExhIGlkZWEgZmluYWwKClRvZG8gQ2l1ZGFkYW5vIFNhYmUgcGFydGUgZGUgdW5hIGNvbnZpY2Npw7NuOgoKPiBVbmEgZGVtb2NyYWNpYSBuZWNlc2l0YSBjaXVkYWRhbm9zIGNhcGFjZXMgZGUgY29tcHJlbmRlciBlbCBtdW5kbyBzb2JyZSBlbCBjdWFsIGRlYmVuIGRlY2lkaXIuCgpQb3IgZXNvLCBsYSBlZHVjYWNpw7NuIGPDrXZpY2Egbm8gcHVlZGUgbGltaXRhcnNlIGEgZW5zZcOxYXIgaW5zdGl0dWNpb25lcywgY29uc3RpdHVjaW9uZXMgbyBwcm9jZWRpbWllbnRvcyBlbGVjdG9yYWxlcy4KClRhbWJpw6luIG5lY2VzaXRhIGVuc2XDsWFyIGxvcyBjb25jZXB0b3MgcXVlIHBlcm1pdGVuIGNvbXByZW5kZXI6CgotIGPDs21vIGZ1bmNpb25hbiBsb3Mgc2lzdGVtYXM7Ci0gY8OzbW8gc2UgcHJvZHVjZSBpbmZvcm1hY2nDs247Ci0gY8OzbW8gaW50ZXJwcmV0YW1vcyBldmlkZW5jaWE7Ci0gY8OzbW8gbm9zIGVxdWl2b2NhbW9zOwotIGPDs21vIG9wZXJhIGxhIGluY2VydGlkdW1icmU7Ci0gY8OzbW8gYXByZW5kZW1vczsKLSBjw7NtbyBjb25zdHJ1aW1vcyBtb2RlbG9zIGRlIGxhIHJlYWxpZGFkLgoKTGEgaW5zcGlyYWNpw7NuIGRlIEJhdGVzb24gcHJvcG9yY2lvbmEgZWwgcHVudG8gZGUgcGFydGlkYS4KCkVsIG9iamV0aXZvIGZpbmFsIG5vIGVzIHNhYmVyIG3DoXMgcG9yIGVsIHNpbXBsZSBoZWNobyBkZSBzYWJlciBtw6FzLgoKRXMgcGVuc2FyIG1lam9yLgoKWSwgZW4gw7psdGltbyB0w6lybWlubzoKCj4gY29tcHJlbmRlciBtZWpvciBwYXJhIGRlbGliZXJhciBtZWpvci4KPiBEZWxpYmVyYXIgbWVqb3IgcGFyYSBkZWNpZGlyIG1lam9yLgo+IERlY2lkaXIgbWVqb3IgcGFyYSBjb25zdHJ1aXIgdW5hIGRlbW9jcmFjaWEgbWVqb3IuCgotLS0KCiMjIENvbmV4aW9uZXMKCi0gKipMYSBwYXV0YSBxdWUgY29uZWN0YToqKiBlbCBwcmltZXIgZG9jdW1lbnRvIGRlbCBuw7pjbGVvIGJhdGVzb25pYW5vLgotICoqTGEgZGlmZXJlbmNpYSBxdWUgaGFjZSB1bmEgZGlmZXJlbmNpYSoqLCAqKkVsIG1hcGEgbm8gZXMgZWwgdGVycml0b3JpbyoqLCAqKkNhdXNhbGlkYWQgeSByZXRyb2FsaW1lbnRhY2nDs24qKiwgKipUaXBvcyBsw7NnaWNvcyB5IG5pdmVsZXMgZGUgYWJzdHJhY2Npw7NuKiogeSAqKkV2b2x1Y2nDs24sIGFwcmVuZGl6YWplIHkgY2FtYmlvOioqIGVsIHJlc3RvIGRlbCBuw7pjbGVvLCBlbiBlc2Ugb3JkZW4uCi0gKirCv1F1w6kgZXMgU09QSElBIHkgY3XDoWwgZXMgc3UgZnVuY2nDs24/OioqIGVsIGluc3RydW1lbnRvIHF1ZSBleGFtaW5hIGPDs21vIGVzdMOhIGNvbnN0cnVpZG8gdW4gcmF6b25hbWllbnRvLgotICoqwr9RdcOpIGVzIExPR09TIHkgY3XDoWwgZXMgc3UgZnVuY2nDs24/OioqIGVsIGluc3RydW1lbnRvIHF1ZSBheXVkYSBhIGNvbXByZW5kZXIgdW4gZGVzYWN1ZXJkby4KCiMjIFJlZmVyZW5jaWFzCgotIEJhdGVzb24sIEcuICgxOTc5KS4gKk1pbmQgYW5kIE5hdHVyZTogQSBOZWNlc3NhcnkgVW5pdHkqLiBFLiBQLiBEdXR0b24uIEVkaWNpw7NuIGVuIGVzcGHDsW9sOiAqRXNww61yaXR1IHkgbmF0dXJhbGV6YSosIHRyYWR1Y2Npw7NuIGRlIExlYW5kcm8gV29sZnNvbiwgQW1vcnJvcnR1LCAxOTgyLgotIEJhdGVzb24sIEcuICgxOTcwKS4gwqtGb3JtLCBTdWJzdGFuY2UsIGFuZCBEaWZmZXJlbmNlwrssIGNvbmZlcmVuY2lhIGVuIG1lbW9yaWEgZGUgQWxmcmVkIEtvcnp5YnNraSwgZG9uZGUgQmF0ZXNvbiBwYXJ0ZSBkZSBsYSBhZmlybWFjacOzbiBkZSBLb3J6eWJza2kgZGUgcXVlIGVsIG1hcGEgbm8gZXMgZWwgdGVycml0b3Jpby4K"

# ======================= PROGRAMA =======================
import shutil, sys, base64
BACKUP = ".backup_tcs_intro"
DOC_FILE = 'todo-ciudadano-sabe.md'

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
    print('No se cambio nada. Para aplicar:  python3 instalar_tcs_intro.py --aplicar')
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
    print('Listo. Copia de seguridad en %s/ (deshacer: python3 instalar_tcs_intro.py --undo).' % BACKUP)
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

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
instalar_rey_filosofo.py - Reescribe 'Rey Filosofo: tutor cognitivo para el desarrollo del pensamiento critico' a partir del codigo real (tutor, microtests, perfil, ZDP, Libreria personal, frontera con SOPHIA) y lo divide en partes de ~5 min.

  python3 instalar_rey_filosofo.py --plan      muestra que haria (no cambia nada)
  python3 instalar_rey_filosofo.py --aplicar   aplica (copia de seguridad en .backup_rey_filosofo/)
  python3 instalar_rey_filosofo.py --undo      deshace todo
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

DOC_B64 = "IyBSZXkgRmlsw7Nzb2ZvOiB0dXRvciBjb2duaXRpdm8gcGFyYSBlbCBkZXNhcnJvbGxvIGRlbCBwZW5zYW1pZW50byBjcsOtdGljbwoKIyMgUHJlZ3VudGEgY2VudHJhbAoKwr9Dw7NtbyBwdWVkZSB1bmEgaW50ZWxpZ2VuY2lhIGFydGlmaWNpYWwgYXl1ZGFyIGEgdW5hIHBlcnNvbmEgYSBjb21wcmVuZGVyIG1lam9yIGxvIHF1ZSBsZWUsIHNpbiBwZW5zYXIgcG9yIGVsbGE/CgojIyBJZGVhIGNlbnRyYWwKCkVsIFJleSBGaWzDs3NvZm8gZXMgZWwgKip0dXRvciBjb2duaXRpdm8gcGVyc29uYWxpemFkbyoqIGRlIExvZ29EZW1vY3JhY3kuIEFjb21wYcOxYSBsYSBjb21wcmVuc2nDs24gZGUgbGVjdHVyYTogYXl1ZGEgYSBlbnRlbmRlciB1biB0ZXh0bywgYSBkZXRlY3RhciBsbyBxdWUgc3Vwb25lLCBhIGNvbmVjdGFybG8gY29uIG90cmFzIGlkZWFzIHkgYSB2b2x2ZXIgYSDDqWwgY29uIHVuYSBjb21wcmVuc2nDs24gbWVqb3IuIFBhcmEgZXNvIHNlIGFkYXB0YSBhIGxhIHBlcnNvbmEgYSBwYXJ0aXIgZGUgZXZpZGVuY2lhIHF1ZSBlbGxhIG1pc21hIHByb2R1Y2UsIHkgbm8gYSBwYXJ0aXIgZGUgZXRpcXVldGFzLgoKU3UgbMOzZ2ljYSBkZSB0cmFiYWpvIGVzdMOhIGVzY3JpdGEgZW4gbGEgcHJvcGlhIGludGVyZmF6OgoKPiBsZWVyIOKGkiBjb21wcmVuZGVyIOKGkiBwcmVndW50YXIg4oaSIHBlbnNhciDihpIgdm9sdmVyIGFsIHRleHRvIOKGkiBjb21wcmVuZGVyIG1lam9yCgpFbCBub21icmUgdmllbmUgZGUgUGxhdMOzbjogZW4gKkxhIFJlcMO6YmxpY2EqIHByb3BvbmUgcXVlIGxhcyBjaXVkYWRlcyBzb2xvIGRlamFyw6FuIGRlIHN1ZnJpciBzdXMgbWFsZXMgY3VhbmRvIGxvcyBmaWzDs3NvZm9zIGdvYmllcm5lbiwgbyBjdWFuZG8gcXVpZW5lcyBnb2JpZXJuYW4gZmlsb3NvZmVuIGRlIHZlcmRhZC4gTG9nb0RlbW9jcmFjeSBleHBsb3JhIG90cmEgcG9zaWJpbGlkYWQ6IHF1ZSBjdWFscXVpZXIgcGVyc29uYSBhcHJlbmRhIGEgcGVuc2FyIGNvbiBlc2UgY3VpZGFkby4gUG9yIGVzbyBsYSBwYW50YWxsYSBkZSBpbmljaW8gZGljZSDCq1TDuiBlcmVzIGVsIFJleSBGaWzDs3NvZm/CuyB5IGRlY2xhcmEgdW5hIGludGVuY2nDs246ICpubyBxdWVyZW1vcyBjYXB0dXJhciB0dSBhdGVuY2nDs24sIHF1ZXJlbW9zIGRldm9sdsOpcnRlbGEqLgoKLS0tCgojIyAxLiBRdcOpIGVzIGhveSB5IHF1w6kgZXMgcHJvcHVlc3RhCgoqKkZ1bmNpb25hbmRvIGhveS4qKgoKLSAqKkVsIHR1dG9yIGNvbnZlcnNhY2lvbmFsKiosIGRpc3BvbmlibGUgZW4gbGEgQWNhZGVtaWEgKGRvbmRlIGNvbm9jZSBlbCBkb2N1bWVudG8gYWJpZXJ0byksIGVuIGxhIHDDoWdpbmEgZGVsIFJleSBGaWzDs3NvZm8geSBkZXNkZSBTT1BISUEgeSBMT0dPUy4KLSAqKkNpbmNvIG1pY3JvdGVzdHMqKiBvcGNpb25hbGVzIHF1ZSBwcm9kdWNlbiBldmlkZW5jaWEgc29icmUgY8OzbW8gYWJvcmRhcyB1biBjb250ZW5pZG8uCi0gKipVbmEgcGFudGFsbGEgZGUgcGVyZmlsIGRlIGFwcmVuZGl6YWplKiogZG9uZGUgdmVzIGxhIGV2aWRlbmNpYSByZWdpc3RyYWRhLgotICoqTGEgTGlicmVyw61hIHBlcnNvbmFsKio6IGNyZWFyIHVuIGN1cnNvIGRlIGNpbmNvIGRvY3VtZW50b3Mgc29icmUgbG8gcXVlIHF1aWVyYXMgYXByZW5kZXIsIHkgYWRtaW5pc3RyYXIgdHVzIGN1cnNvcyBlbiDCq01pIEJpYmxpb3RlY2HCuy4KCioqUHJvcHVlc3RhIG8gZW4gY29uc3RydWNjacOzbi4qKgoKLSAqKsKrUG9udGUgYSBwcnVlYmHCuyoqIHkgKirCq1ByZWd1bnRhIGRlbCBkw61hwrsqKjogbGEgaW50ZXJmYXogbG9zIHByZXNlbnRhIGNvbW8gZnVuY2lvbmVzIGZ1dHVyYXMsIHRvZGF2w61hIG5vIG9wZXJhdGl2YXMuCi0gKipVbmEgcGFudGFsbGEgZGUgWkRQIHBlcnNvbmFsaXphZGEqKjogaG95IGV4cGxpY2EgZWwgY29uY2VwdG8gZGUgem9uYSBkZSBkZXNhcnJvbGxvIHByw7N4aW1vLCBwZXJvIG5vIG11ZXN0cmEgdHUgem9uYSBjYWxjdWxhZGEuCi0gKipEZXRlY2Npw7NuIG3DoXMgZmluYSBkZSBjb21wcmVuc2nDs24qKjogaG95IHNlIGFwb3lhIGVuIHJlZ2xhcyBzaW1wbGVzLCBjb21vIHNlIGV4cGxpY2EgbcOhcyBhYmFqby4KLSAqKkV2aWRlbmNpYSBkZSBxdWUgZnVuY2lvbmEqKjogaG95IG5vIHNlIGhhIG1lZGlkby4KCiMjIDIuIEPDs21vIGNvbnZlcnNhCgpFbCB0dXRvciBzaWd1ZSB1biBjb250cmF0byBkZSByZXNwdWVzdGEgZmlqbywgcXVlIGJ1c2NhIHByb2R1Y2lyIGNvbXByZW5zacOzbiB5IG5vIGV4aGliaXIgY29ub2NpbWllbnRvOgoKLSBFeHBsaWNhIGNvbiBjbGFyaWRhZCB5IHVzYSBlamVtcGxvcyBjdWFuZG8gYXl1ZGFuLgotICoqTm8gdXNhIHBvciBkZWZlY3RvIGVsIG3DqXRvZG8gc29jcsOhdGljbyoqOiBzaSBsYSBwcmVndW50YSBlcyBkaXJlY3RhLCByZXNwb25kZSBkaXJlY3RvLCB5IG5vIGNvbnRlc3RhIHNpc3RlbcOhdGljYW1lbnRlIGNvbiBwcmVndW50YXMuCi0gUG9yIGRlZmVjdG8gcmVzcG9uZGUgZW4gZG9zIGEgY2luY28gZnJhc2VzIGJyZXZlcywgeSBzZSBleHRpZW5kZSBzb2xvIGN1YW5kbyBsYSBleHBsaWNhY2nDs24gbG8gcmVxdWllcmUuCi0gKipObyBlc2NyaWJlIGPDs2RpZ28uKiogU2kgc2UgbG8gcGlkZW4sIGluZGljYSBxdWUgdXNlIG90cmEgaGVycmFtaWVudGEsIGF1bnF1ZSBwdWVkZSBheXVkYXIgYSBwZW5zYXIgZWwgcHJvYmxlbWEgKG9iamV0aXZvcywgYXJxdWl0ZWN0dXJhLCBsw7NnaWNhKS4KLSBObyByZXBpdGUgbG8gcXVlIHlhIGVzdMOhIHZpc2libGUgZW4gcGFudGFsbGEgbmkgc2UgcHJlc2VudGEgaW5uZWNlc2FyaWFtZW50ZS4KClNlZ8O6biBkZXNkZSBkw7NuZGUgc2UgbGUgY29uc3VsdGEsIHJlY2liZSB1biBjb250ZXh0byBkaXN0aW50by4gRGVzZGUgbGEgQWNhZGVtaWEgY29ub2NlIGVsIGRvY3VtZW50byBhYmllcnRvLiBEZXNkZSBTT1BISUEgY29ub2NlIGxvcyBwdW50b3MgZGUgYXRlbmNpw7NuIGRlbCBhbsOhbGlzaXMuIERlc2RlIExPR09TIHNhYmUgcXVlIHN1IHRhcmVhIGVzIGF5dWRhciBhIGNvbXByZW5kZXIgdW4gZGVzYWN1ZXJkbywgbm8gYSBkZWNpZGlyIHF1acOpbiB0aWVuZSByYXrDs24uCgojIyAzLiBRdcOpIG9jdXJyZSBkZXRyw6FzIGRlIGNhZGEgbWVuc2FqZQoKQ2FkYSBtZW5zYWplIHBhc2EgcG9yIHVuYSBjYWRlbmEgZGUgcGFzb3MgYW50ZXMgZGUgcmVzcG9uZGVyc2U6CgpgYGAKbWVuc2FqZQogIOKGkiBkZXRlY3RhciBldmVudG8gKGNvbmZ1c2nDs24sIHBlZGlkbyBkZSBheXVkYSwgcG9zaWJsZSB0cmFuc2ZlcmVuY2lhKQogIOKGkiBhY3R1YWxpemFyIGVzdGFkbyBkZSBsYSBjb252ZXJzYWNpw7NuCiAg4oaSIGVsZWdpciBlc3RyYXRlZ2lhIHNlZ8O6biBlbCBwZXJmaWwgeSBsYSB6b25hIGRlIGRlc2Fycm9sbG8KICDihpIgZWxlZ2lyIGFuYWxvZ8OtYSB5IGFuZGFtaW8gKHJlc3VtZW4sIGd1w61hLCBwcmVndW50YSwgbWFwYeKApikKICDihpIgZ2VuZXJhciBsYSByZXNwdWVzdGEgY29uIHVuIG1vZGVsbyBkZSBsZW5ndWFqZQogIOKGkiByZWdpc3RyYXIgbGEgaW50ZXJhY2Npw7NuCmBgYAoKTGEgY29udmVyc2FjacOzbiBzZSBtdWV2ZSBlbnRyZSBzZWlzIGVzdGFkb3M6ICoqYXV0w7Nub21vLCBmcmljY2nDs24sIG9yaWVudGFjacOzbiwgYW5kYW1pYWplLCB0cmFuc2ZlcmVuY2lhIHkgcmVmbGV4acOzbioqLiBTaSBkZXRlY3RhIGNvbmZ1c2nDs24sIHBhc2EgZGUgYXV0w7Nub21vIGEgZnJpY2Npw7NuOyBzaSBsdWVnbyBwaWRlcyBheXVkYSwgYSBvcmllbnRhY2nDs24geSBhbmRhbWlhamU7IHNpIGxvZ3JhcyBhcGxpY2FyIGxvIGFwcmVuZGlkbywgYSB0cmFuc2ZlcmVuY2lhIHkgcmVmbGV4acOzbiwgeSBkZSB2dWVsdGEgYSBhdXTDs25vbW8uIExhIGlkZWEgcGVkYWfDs2dpY2EgZXMgKipkYXIgYXBveW8gY3VhbmRvIGhhY2UgZmFsdGEgeSByZXRpcmFybG8gY3VhbmRvIHlhIG5vKiouCgpIb3kgZXN0YSBkZXRlY2Npw7NuIGVzICoqc2ltcGxlKiouIFJlY29ub2NlIHNlw7FhbGVzIGNvbW8gwqtubyBlbnRpZW5kb8K7LCDCq2NvbmZ1c2/CuywgwqtheXVkYcK7IG8gwqtxdcOpIHNpZ25pZmljYcK7LCB5IGNvbnNpZGVyYSB1biBwb3NpYmxlIGFwcmVuZGl6YWplIHRyYW5zZmVyaWRvIGN1YW5kbyBlc2NyaWJlcyB1biBtZW5zYWplIGRlIG3DoXMgZGUgdW5vcyAzNSBjYXJhY3RlcmVzIHNpbiBzaWdubyBkZSBpbnRlcnJvZ2FjacOzbiwgbyBxdWUgaW5jbHV5ZSBwYWxhYnJhcyBkZSBlamVtcGxvLiBTb24gcmVnbGFzIGRlIHVuYSBwcmltZXJhIHZlcnNpw7NuOiBwdWVkZW4gY29uZnVuZGlyIHVuIG1lbnNhamUgbGFyZ28gY29uIHVuYSBjb21wcmVuc2nDs24gcmVhbC4gVGFtYmnDqW4gc2UgY2FsY3VsYSBpbnRlcm5hbWVudGUgdW4gcHVudGFqZSBkZSBhdXRvbm9tw61hIHF1ZSBzdWJlIGN1YW5kbyBkZXRlY3RhIHRyYW5zZmVyZW5jaWE7IGVzIHVuIGRhdG8gaW50ZXJubyB5IGxhIGludGVyZmF6IG5vIGxvIG11ZXN0cmEuCgpMYSByZXNwdWVzdGEgc2UgZ2VuZXJhIGNvbiB1biBtb2RlbG8gZGUgbGVuZ3VhamUgZGUgdW4gdGVyY2VybyAoR2VtaW5pLCBkZSBHb29nbGUsIG1lZGlhbnRlIFZlcnRleCBBSSkuIEVzbyBzaWduaWZpY2EgcXVlIGxvIHF1ZSBlc2NyaWJlcyBlbiBlbCBjaGF0IHkgZWwgdGV4dG8gZGVsIGRvY3VtZW50byBhY3Rpdm8gc2UgZW52w61hbiBhIGVzZSBzZXJ2aWNpby4KCiMjIDQuIEVsIHBlcmZpbCBkZSBhcHJlbmRpemFqZSB5IGxvcyBtaWNyb3Rlc3RzCgpFbCBSZXkgRmlsw7Nzb2ZvIG5vIHRlIGFzaWduYSB1biDCq2VzdGlsbyBkZSBhcHJlbmRpemFqZcK7LiBDb25zdHJ1eWUgZGUgYSBwb2NvIHVuICoqcGVyZmlsKiogYSBwYXJ0aXIgZGUgZXZpZGVuY2lhOiBtaWNyb3Rlc3RzLCBjb252ZXJzYWNpb25lcywgdGV4dG9zIGxlw61kb3MgeSBkaWZpY3VsdGFkZXMuIExhIGludGVyZmF6IGVudW5jaWEgZWwgcHJpbmNpcGlvOiBsYSBhZGFwdGFjacOzbiBkZWJlIHBvZGVyICoqZXhwbGljYXJzZSB5IHJhc3RyZWFyc2UqKi4KCkxvcyAqKm1pY3JvdGVzdHMqKiBzb24gYWN0aXZpZGFkZXMgYnJldmVzIHkgb3BjaW9uYWxlcywgc2luIHB1bnR1YWNpb25lcyBuaSBjb21wYXJhY2lvbmVzLiBIb3kgaGF5IGNpbmNvLCBxdWUgbWlkZW4gdHJlcyBkaW1lbnNpb25lczoKCi0gKipCcsO6anVsYSoqIChlbnRyYWRhIGFsIGNvbnRlbmlkbyk6IGFudGUgY2luY28gc2l0dWFjaW9uZXMgY290aWRpYW5hcywgwr9lbXBpZXphcyBwb3IgdW4gZWplbXBsbywgdW4gcHJpbmNpcGlvLCB1bmEgYW5hbG9nw61hIG8gdW5hIHNlY3VlbmNpYT8KLSAqKlJlY29uc3RydWNjacOzbiBkZSBmdW5jacOzbiAxIHkgMioqOiDCv2PDs21vIGV4cGxpY2FzIHF1w6kgcGFwZWwgY3VtcGxlIHVuYSBwYXJ0ZSBkZW50cm8gZGUgdW4gdGV4dG8gbyBzaXN0ZW1hLCBjdWFuZG8gdW5hIHNlw7FhbCBsbyBpbmRpY2EgZGUgZm9ybWEgZXhwbMOtY2l0YSAoMSkgeSBjdWFuZG8gZXN0w6EgcmVkdWNpZGEgKDIpPwotICoqUHJlbWlzYSBvY3VsdGEgMSB5IDIqKjogwr9jw7NtbyBkZXRlY3RhcyBsbyBxdWUgZGViZSBzdXBvbmVyc2UgcGFyYSBxdWUgdW4gcmF6b25hbWllbnRvIHNlIHNvc3RlbmdhLCBjdWFuZG8gbGEgcHJlbWlzYSBmYWx0YSBkZSBmb3JtYSBkaXJlY3RhICgxKSB5IGN1YW5kbyB2YXJpYXMgZXhwbGljYWNpb25lcyBjb21waXRlbiAoMik/CgpVbiBtb3RvciBkZXRlcm1pbmlzdGEgb3JnYW5pemEgbGFzIHJlc3B1ZXN0YXMgZW4gdW4gKipyZXN1bHRhZG8gY3VhbGl0YXRpdm8gcHJvdmlzaW9uYWwqKi4gTGEgcGFudGFsbGEgZGUgcGVyZmlsIG11ZXN0cmEgcG9yIHNlcGFyYWRvIGxhIGV2aWRlbmNpYSBvYnNlcnZhZGEgeSBlc2UgcmVzdWx0YWRvLCB5IGFjbGFyYSBxdWUgbmluZ3VubyBjb25zdGl0dXllIHRvZGF2w61hIHVuYSBldGlxdWV0YSBzb2JyZSB0aS4gTG9zIGNhbXBvcyBxdWUgZWwgdHV0b3IgdXNhIHBhcmEgZWxlZ2lyIHN1IGVzdHJhdGVnaWEgKG5pdmVsIGRlIGFic3RyYWNjacOzbiBpbmljaWFsLCBwcmVmZXJlbmNpYSBwb3IgZWplbXBsb3MgbyBkZWZpbmljaW9uZXMsIG5lY2VzaWRhZCBkZSBhbmRhbWlhamUsIHRpcG8gZGUgYW5hbG9nw61hKSBleGlzdGVuIGVuIGVsIHBlcmZpbDsgbG9zIHF1ZSBhw7puIG5vIHRpZW5lbiBldmlkZW5jaWEgYXBhcmVjZW4gY29uIGxhIGxleWVuZGEgwqtBw7puIG5vIGhheSBldmlkZW5jaWEgc3VmaWNpZW50ZcK7LgoKRXN0YSBwYXJ0ZSB0aWVuZSB1bmEgdGVuc2nDs24gcXVlIGNvbnZpZW5lIHJlY29ub2Nlci4gTGEgaWRlYSBkZSBhZGFwdGFyIGxhIGVuc2XDsWFuemEgYSB1biDCq2VzdGlsb8K7IGRlIGFwcmVuZGl6YWplIHByZWZlcmlkbyBkZSBjYWRhIHBlcnNvbmEgbm8gaGEgZW5jb250cmFkbyByZXNwYWxkbyBlbiBsYSBpbnZlc3RpZ2FjacOzbjogdW5hIHJldmlzacOzbiBpbXBvcnRhbnRlIGNvbmNsdXnDsyBxdWUgY2FzaSBubyBoYXkgZXZpZGVuY2lhIGRlIHF1ZSBlbnNlw7FhciBzZWfDum4gZWwgZm9ybWF0byBwcmVmZXJpZG8gbWVqb3JlIGxvcyByZXN1bHRhZG9zIFsxXS4gRWwgZGlzZcOxbyBkZWwgUmV5IEZpbMOzc29mbyBpbnRlbnRhIGVzcXVpdmFybG8gZGUgZG9zIG1hbmVyYXMuIFVzYSBsYSBwcmVmZXJlbmNpYSBzb2xvIGNvbW8gKipwdW50byBkZSBwYXJ0aWRhKiogKGPDs21vIGVtcGV6YXIgbGEgZXhwbGljYWNpw7NuKSB5IG5vIGNvbW8gdmVyZWRpY3RvIHNvYnJlIGPDs21vIGFwcmVuZGVzLCB5IGFwdW50YSBhIGFkYXB0YXJzZSBhIGxvIHF1ZSBsYSBwZXJzb25hIHlhIHNhYmUgeSBhIGxvIHF1ZSBsb2dyYSBoYWNlciwgbm8gYSB1biB0aXBvLiBBdW4gYXPDrSwgZXNhIGRlY2lzacOzbiBkZSBkaXNlw7FvIG5vIHNlIGhhIHB1ZXN0byBhIHBydWViYS4KCiMjIDUuIExhIHpvbmEgZGUgZGVzYXJyb2xsbyBwcsOzeGltbwoKRWwgbWFyY28gdGXDs3JpY28gZXMgbGEgKip6b25hIGRlIGRlc2Fycm9sbG8gcHLDs3hpbW8qKiBkZSBMZXYgVnlnb3Rza3k6IGxhIGRpc3RhbmNpYSBlbnRyZSBsbyBxdWUgdW5hIHBlcnNvbmEgcHVlZGUgaGFjZXIgc29sYSB5IGxvIHF1ZSBwdWVkZSBsb2dyYXIgY29uIGF5dWRhIFsyXS4gTGEgaW50ZXJmYXogbGEgcHJlc2VudGEgZW4gdHJlcyB6b25hczoKCi0gKipBdXTDs25vbW86KiogbG8gcXVlIHlhIHB1ZWRlcyBjb21wcmVuZGVyIG8gaGFjZXIgcG9yIHRpIG1pc21vLgotICoqQ29uIGFjb21wYcOxYW1pZW50bzoqKiBsbyBxdWUgcHVlZGVzIGFsY2FuemFyIGNvbiBwcmVndW50YXMsIGVqZW1wbG9zIG8gZXhwbGljYWNpb25lcy4KLSAqKkVuIGRlc2Fycm9sbG86KiogbG8gcXVlIHRvZGF2w61hIHJlcXVpZXJlIGFwcmVuZGl6YWplIHkgbnVldmEgZXZpZGVuY2lhLgoKTm8gZXMgdW5hIG5vdGEgbmkgdW5hIGNsYXNpZmljYWNpw7NuLCBzaW5vIHVuYSByZXByZXNlbnRhY2nDs24gcXVlIHNlIG11ZXZlIGEgbWVkaWRhIHF1ZSBhcHJlbmRlcy4gSW50ZXJuYW1lbnRlLCBlbCB0dXRvciB1c2EgdW5hIHZlcnNpw7NuIHNpbXBsZSBkZSBlc3RhIGlkZWE6IGVsIHBlcmZpbCB5IGxhcyBpbnRlcmFjY2lvbmVzIGRldGVybWluYW4gY3XDoW50byBhbmRhbWlhamUgb2ZyZWNlciB5IGRlIHF1w6kgdGlwby4gTG8gcXVlIGHDum4gbm8gZXhpc3RlIGVzIHVuYSB2aXN0YSBkb25kZSB0w7ogcHVlZGFzIHZlciB0dSB6b25hLgoKIyMgNi4gTGEgTGlicmVyw61hIHBlcnNvbmFsCgpRdWllbiBpbmljaWEgc2VzacOzbiBwdWVkZSBwZWRpcmxlIGFsIFJleSBGaWzDs3NvZm8gdW4gKipjdXJzbyBkZSBjaW5jbyBkb2N1bWVudG9zKiogc29icmUgY3VhbHF1aWVyIHRlbWEuIFByaW1lcm8gc2UgZ2VuZXJhIHVuIGVzcXVlbWEgeSBsdWVnbyBsb3MgY2luY28gdGV4dG9zLiBUw7ogYWp1c3RhczoKCi0gKipQcm9ww7NzaXRvOioqIGFwcmVuZGVyIGRlc2RlIGNlcm8sIHByb2Z1bmRpemFyLCBjdXJpb3NpZGFkIG8gYXBsaWNhci4KLSAqKkRpZmljdWx0YWQ6KiogcHJpbmNpcGlhbnRlLCBpbnRlcm1lZGlvIG8gYXZhbnphZG8uCi0gKipSZWdpc3RybzoqKiBkaXZ1bGdhdGl2byBvIHTDqWNuaWNvLgotICoqQ29ub2NpbWllbnRvIHByZXZpbzoqKiBuYWRhLCBwb2NvLCBiYXN0YW50ZSBvIGRlbCB0ZW1hLgotICoqRXN0aWxvOioqIG5ldXRybywgbyBpbnNwaXJhZG8gZW4gYXV0b3JlcyBjb21vIEJvcmdlcywgQm9sYcOxbywgVmFyZ2FzIExsb3NhLCBTYXJhbWFnbyBvIEZvdWNhdWx0LgotICoqUmVmZXJlbmNpYXM6Kiogc8OtIG8gbm8uIFNpIGxhcyBwaWRlcywgZWwgbW9kZWxvIHJlY2liZSBsYSBpbnN0cnVjY2nDs24gZGUgdXNhciBmdWVudGVzIHJlYWxlcyB5IG5vIGludmVudGFybGFzLgoKTG9zIGN1cnNvcyBhcGFyZWNlbiBlbiBsYSBBY2FkZW1pYSBjb21vIMKrQmlibGlvdGVjYSBwZXJzb25hbMK7IHkgc2UgbGVlbiBjb24gbGEgbWlzbWEgcGFudGFsbGEuIEVuIMKrTWkgQmlibGlvdGVjYcK7IHB1ZWRlcyByZW5vbWJyYXIsIG1vdmVyIG8gYm9ycmFyIGN1cnNvcyB5IGRvY3VtZW50b3MsIHkgb3JnYW5pemFybG9zIGVuIGNhcnBldGFzLgoKVW5hIGFkdmVydGVuY2lhIG5lY2VzYXJpYTogZXN0b3MgdGV4dG9zIGxvcyBlc2NyaWJlIHVuIG1vZGVsbyBkZSBsZW5ndWFqZSBwYXJhIHRpLiBBdW5xdWUgc2UgbGUgaW5kaXF1ZSBubyBpbnZlbnRhciBmdWVudGVzLCBsb3MgbW9kZWxvcyBkZSBsZW5ndWFqZSBwdWVkZW4gaW52ZW50YXIgZGF0b3MgeSByZWZlcmVuY2lhcywgYXPDrSBxdWUgKipjb252aWVuZSB2ZXJpZmljYXIgY3VhbHF1aWVyIGNpdGEgYW50ZXMgZGUgdXNhcmxhKiouIEEgZGlmZXJlbmNpYSBkZSBsb3MgZG9jdW1lbnRvcyBkZSBsYSBBY2FkZW1pYSwgZXN0b3Mgbm8gc29uIHJldmlzYWRvcyBwb3IgZWwgZXF1aXBvIGRlbCBwcm95ZWN0by4KCiMjIDcuIFN1IGZyb250ZXJhIGNvbiBTT1BISUEKClNPUEhJQSBhbmFsaXphIGPDs21vIGVzdMOhIGNvbnN0cnVpZG8gdW4gcmF6b25hbWllbnRvIHkgZW50cmVnYSBwdW50b3MgZGUgYXRlbmNpw7NuIChWUEE6IMKrVmFsZSBsYSBQZW5hIFByZXN0YXIgQXRlbmNpw7NuwrspLiBQYXJhIHF1ZSBlbCB0dXRvciBubyBjb252aWVydGEgZXNlIGFuw6FsaXNpcyBlbiB1biB2ZXJlZGljdG8sIGVsIHNpc3RlbWEgKiplbGltaW5hIGxvcyBjYW1wb3MgZGUgZXZhbHVhY2nDs24gaW50ZXJuYSoqIChwdW50YWplcywgcG9yY2VudGFqZXMsIHBlbmFsaXphY2lvbmVzKSBhbnRlcyBkZSBlbnRyZWdhcmxlIGVsIHJlc3VsdGFkby4gRWwgdHV0b3IgcHVlZGUgZXhwbGljYXIgcXXDqSBwdW50byBzZSBkZXRlY3TDsywgZW4gcXXDqSBmYXNlIHkgcXXDqSBwdWVkZSBhcHJlbmRlcnNlIGRlIMOpbCwgcGVybyBubyBwdWVkZSBkZWNpciDCq3R1IHJhem9uYW1pZW50byB2YWxlIHRhbnRvwrsuIFNpIGFsZ3VpZW4gbGUgcHJlZ3VudGEgcG9yIHVuIMOtbmRpY2UgcXVlIHlhIG5vIGV4aXN0ZSwgZGViZSBjb3JyZWdpciBsYSBwcmVtaXNhIHkgZXhwbGljYXIgcXXDqSBlcyBWUEEuCgpMYSBzZXBhcmFjacOzbiBlcyBkZWxpYmVyYWRhOiBTT1BISUEgc2XDsWFsYSwgZWwgdHV0b3IgYXl1ZGEgYSBjb21wcmVuZGVyLCB5IGxhIHBlcnNvbmEgZXhhbWluYSB5IGRlY2lkZS4KCi0tLQoKIyMgOC4gwr9GdW5jaW9uYSB1biB0dXRvciBhc8OtPwoKTGEgZXZpZGVuY2lhIHNvYnJlIHR1dG9yw61hIGVzIGFsZW50YWRvcmEsIHBlcm8gbm8gc2UgcHVlZGUgdHJhc2xhZGFyIHNpbiBtw6FzLiBVbmEgcmV2aXNpw7NuIGRlIGV4cGVyaW1lbnRvcyBlbmNvbnRyw7MgcXVlIGxhIHR1dG9yw61hIGh1bWFuYSBtZWpvcmFiYSBlbCBhcHJlbmRpemFqZSBlbiAwLDc5IGRlc3ZpYWNpb25lcyBlc3TDoW5kYXIgZnJlbnRlIGEgbm8gdGVuZXIgdHV0b3LDrWEsIHkgcXVlIGxvcyBzaXN0ZW1hcyB0dXRvcmVzIGludGVsaWdlbnRlcyBiYXNhZG9zIGVuIHBhc29zIGxvZ3JhYmFuIDAsNzYgWzNdLiBFc29zIHNpc3RlbWFzLCBzaW4gZW1iYXJnbywgc3VlbGVuIG9wZXJhciBlbiBtYXRlcmlhcyBtdXkgZXN0cnVjdHVyYWRhcywgY29tbyBsYSBmw61zaWNhIG8gbGFzIG1hdGVtw6F0aWNhcy4gVW4gdHV0b3IgZGUgbGVuZ3VhamUgcXVlIGFjb21wYcOxYSBsZWN0dXJhcyBkZSBodW1hbmlkYWRlcyBlcyBvdHJhIGNvc2EsIHkgcGFyYSDDqWwgbm8gdGVuZW1vcyBtZWRpY2lvbmVzIHByb3BpYXMuCgpUYW1iacOpbiBoYXkgdW5hIGFkdmVydGVuY2lhLiBFbiB1biBleHBlcmltZW50byBjb24gY2FzaSBtaWwgZXN0dWRpYW50ZXMgZGUgc2VjdW5kYXJpYSwgcXVpZW5lcyBwcmFjdGljYXJvbiBtYXRlbcOhdGljYSBjb24gdW4gY2hhdCBkZSBJQSBzaW4gbGltaXRhY2lvbmVzIHJpbmRpZXJvbiBtZWpvciBkdXJhbnRlIGxhIHByw6FjdGljYSwgcGVybyBwZW9yIGVuIGVsIGV4YW1lbiBwb3N0ZXJpb3Igc2luIGF5dWRhOyB1biB0dXRvciBjb24gc2FsdmFndWFyZGFzIG1pdGlnw7MgZXNlIGRhw7FvIFs0XS4gRWwgY29udHJhdG8gZGVsIFJleSBGaWzDs3NvZm8gcHJlZmllcmUgZXhwbGljYXIgYSBwcmVndW50YXIsIGxvIHF1ZSBsbyBhbGVqYSBkZSBlc2UgdGlwbyBkZSBzYWx2YWd1YXJkYS4gRXMgcmF6b25hYmxlIGVuIHVuYSBsZWN0dXJhLCBkb25kZSBjb21wcmVuZGVyIHVuYSBleHBsaWNhY2nDs24gZXMgcGFydGUgZGVsIGFwcmVuZGl6YWplLCBwZXJvIG5vIGVzdMOhIGRlbW9zdHJhZG8gcXVlIHNlYSBzdWZpY2llbnRlLgoKIyMgOS4gQXV0b25vbcOtYSB5IHByaXZhY2lkYWQKCkVsIHBlcmZpbCBzZSBhc29jaWEgYSB0dSBzZXNpw7NuOyBzaSB1c2FzIGxhIHBsYXRhZm9ybWEgc2luIGN1ZW50YSwgc2UgZ3VhcmRhIGNvbW8gaW52aXRhZG8geSBzZSB1bmUgYSB0dSBjdWVudGEgYWwgaW5pY2lhciBzZXNpw7NuLiBMbyBxdWUgc2UgcmVnaXN0cmEgc2UgZ3VhcmRhIGVuIGVsIHNlcnZpZG9yIGRlbCBwcm95ZWN0bywgbm8gc29sbyBlbiB0dSBkaXNwb3NpdGl2by4gSG95IHB1ZWRlcyB2ZXIgdHUgcGVyZmlsLCBwZXJvIG5vIGNvcnJlZ2lybG8gbmkgYm9ycmFybG8gZGVzZGUgbGEgaW50ZXJmYXouCgpFbCB0dXRvciBleGlzdGUgcGFyYSBxdWUgbGEgcGVyc29uYSBwaWVuc2UgbWVqb3IsIG5vIHBhcmEgcXVlIGRlcGVuZGEgZGUgw6lsLiBQb3IgZXNvIHN1IGRpc2XDsW8gcmVzcG9uZGUgYSB1bmEgcHJlZ3VudGEgcXVlIHNpZ3VlIGFiaWVydGE6IGPDs21vIGF5dWRhciBtdWNobyBzaW4gcmVlbXBsYXphciBlbCBlc2Z1ZXJ6byBkZSBjb21wcmVuZGVyLgoKIyMgUHJlZ3VudGFzIGFiaWVydGFzCgotICoqwr9NZWpvcmEgbGEgY29tcHJlbnNpw7NuPyoqIEZhbHRhIG1lZGlyIHNpIHVzYXIgZWwgdHV0b3IgbWVqb3JhIGxhIGNvbXByZW5zacOzbiBkZSBsZWN0dXJhIHkgZWwgcGVuc2FtaWVudG8gY3LDrXRpY28sIGNvbXBhcmFkbyBjb24gbGVlciBzaW4gw6lsLgotICoqwr9CYXN0YSBjb24gZXhwbGljYXI/KiogVW4gdHV0b3IgcXVlIHJlc3BvbmRlIGRpcmVjdG8gcHVlZGUgYXl1ZGFyIGEgZW50ZW5kZXIsIHBlcm8gdGFtYmnDqW4gcHVlZGUgZmFjaWxpdGFyIHF1ZSBsYSBwZXJzb25hIGRlamUgZGUgZXNmb3J6YXJzZS4gRmFsdGEgc2FiZXIgZMOzbmRlIGVzdMOhIGVsIGVxdWlsaWJyaW8uCi0gKirCv0FkYXB0YXIgYSBxdcOpPyoqIFNpIGxhIHByZWZlcmVuY2lhIGRlIGVudHJhZGEgbm8gbWVqb3JhIGVsIGFwcmVuZGl6YWplLCDCv3F1w6kgcGFydGUgZGUgbGEgYWRhcHRhY2nDs24gc8OtIGxvIGhhY2U6IGVsIGNvbm9jaW1pZW50byBwcmV2aW8sIGVsIHRpcG8gZGUgZXJyb3IsIGVsIHJpdG1vPwotICoqwr9EZXRlY3RhIGxvIHF1ZSBjcmVlIGRldGVjdGFyPyoqIExhcyByZWdsYXMgYWN0dWFsZXMgY29uZnVuZGVuIGbDoWNpbG1lbnRlIGxvbmdpdHVkIGNvbiBjb21wcmVuc2nDs24uIFJlZW1wbGF6YXJsYXMgZXhpZ2lyw61hIGRhdG9zIHJlYWxlcyBkZSB1c28uCi0gKirCv1F1acOpbiBlcyBkdWXDsW8gZGVsIHBlcmZpbD8qKiBGYWx0YSBkZWZpbmlyIGPDs21vIGxhIHBlcnNvbmEgcHVlZGUgY29ycmVnaXJsbywgZXhwb3J0YXJsbyB5IGJvcnJhcmxvLgotICoqwr9RdcOpIGhhY2VyIGNvbiBsb3MgdGV4dG9zIGdlbmVyYWRvcz8qKiBVbiBjdXJzbyBoZWNobyBwb3IgdW4gbW9kZWxvIG5lY2VzaXRhIGFsZ8O6biBtb2RvIGRlIHZlcmlmaWNhciBzdXMgY2l0YXMuCgojIyBDb25leGlvbmVzCgotICoqwr9RdcOpIGVzIGxhIEFjYWRlbWlhIHkgY3XDoWwgZXMgc3UgZnVuY2nDs24gZW4gTG9nb0RlbW9jcmFjeT86KiogZWwgZW50b3JubyBkZSBsZWN0dXJhIGRvbmRlIGVsIHR1dG9yIGFjb21wYcOxYS4KLSAqKsK/UXXDqSBlcyBTT1BISUEgeSBjdcOhbCBlcyBzdSBmdW5jacOzbj86KiogZWwgYW7DoWxpc2lzIGN1eW9zIHB1bnRvcyBkZSBhdGVuY2nDs24gZWwgdHV0b3IgYXl1ZGEgYSBjb21wcmVuZGVyLgotICoqwr9RdcOpIGVzIExPR09TIHkgY3XDoWwgZXMgc3UgZnVuY2nDs24/OioqIGVsIGluc3RydW1lbnRvIHNvYnJlIGRlc2FjdWVyZG9zLCBjb24gZWwgcXVlIGVsIHR1dG9yIHRhbWJpw6luIGNvbGFib3JhLgotICoqUGVuc2FyIGNvbiBJQSBzaW4gZGVqYXIgcXVlIGxhIElBIHBpZW5zZSBwb3IgdGk6KiogbGEgbWlzbWEgcHJlb2N1cGFjacOzbiBwb3Igbm8gZGVsZWdhciBlbCBwZW5zYW1pZW50by4KLSAqKkNvbnZlcnNhciBjb24gdW5hIElBOiBkZWwgcHJvbXB0IGEgbGEgY29sYWJvcmFjacOzbjoqKiBjw7NtbyBjb252ZXJzYXIgbWVqb3IgY29uIHNpc3RlbWFzIGNvbW8gZXN0ZS4KCiMjIFBhcmEgcmVjb3JkYXIKCkVsIFJleSBGaWzDs3NvZm8gZXMgdW4gdHV0b3IgcXVlIGNvbm9jZSBlbCB0ZXh0byBxdWUgbGVlcywgc2UgYWRhcHRhIGEgbGEgZXZpZGVuY2lhIHF1ZSBwcm9kdWNlcyB5IGF5dWRhIGEgY29tcHJlbmRlciBzaW4gZGVjaWRpciBwb3IgdGkuIEhveSBmdW5jaW9uYSBsYSBjb252ZXJzYWNpw7NuLCBsb3MgbWljcm90ZXN0cywgZWwgcGVyZmlsIHkgbGEgTGlicmVyw61hIHBlcnNvbmFsOyBmYWx0YW4gwqtQb250ZSBhIHBydWViYcK7LCBsYSBwYW50YWxsYSBkZSB0dSB6b25hIGRlIGRlc2Fycm9sbG8geSwgc29icmUgdG9kbywgbWVkaXIgc2kgYXl1ZGEuCgo+IExlZXIsIHByZWd1bnRhciwgcGVuc2FyIHkgdm9sdmVyIGFsIHRleHRvOiBlbCBhcHJlbmRpemFqZSBzaWd1ZSBzaWVuZG8gdHV5by4KCiMjIFJlZmVyZW5jaWFzCgoxLiBQYXNobGVyLCBILiwgTWNEYW5pZWwsIE0uLCBSb2hyZXIsIEQuLCAmIEJqb3JrLCBSLiAoMjAwOCkuIExlYXJuaW5nIHN0eWxlczogQ29uY2VwdHMgYW5kIGV2aWRlbmNlLiAqUHN5Y2hvbG9naWNhbCBTY2llbmNlIGluIHRoZSBQdWJsaWMgSW50ZXJlc3QsIDkqKDMpLCAxMDUtMTE5LiBodHRwczovL2RvaS5vcmcvMTAuMTExMS9qLjE1MzktNjA1My4yMDA5LjAxMDM4LngKMi4gVnlnb3Rza3ksIEwuIFMuICgxOTc4KS4gKk1pbmQgaW4gU29jaWV0eTogVGhlIERldmVsb3BtZW50IG9mIEhpZ2hlciBQc3ljaG9sb2dpY2FsIFByb2Nlc3NlcyouIEhhcnZhcmQgVW5pdmVyc2l0eSBQcmVzcy4KMy4gVmFuTGVobiwgSy4gKDIwMTEpLiBUaGUgcmVsYXRpdmUgZWZmZWN0aXZlbmVzcyBvZiBodW1hbiB0dXRvcmluZywgaW50ZWxsaWdlbnQgdHV0b3Jpbmcgc3lzdGVtcywgYW5kIG90aGVyIHR1dG9yaW5nIHN5c3RlbXMuICpFZHVjYXRpb25hbCBQc3ljaG9sb2dpc3QsIDQ2Kig0KSwgMTk3LTIyMS4gaHR0cHM6Ly9kb2kub3JnLzEwLjEwODAvMDA0NjE1MjAuMjAxMS42MTEzNjkKNC4gQmFzdGFuaSwgSC4sIEJhc3RhbmksIE8uLCBTdW5ndSwgQS4sIEdlLCBILiwgS2FiYWtjxLEsIMOWLiwgJiBNYXJpbWFuLCBSLiAoMjAyNSkuIEdlbmVyYXRpdmUgQUkgd2l0aG91dCBndWFyZHJhaWxzIGNhbiBoYXJtIGxlYXJuaW5nOiBFdmlkZW5jZSBmcm9tIGhpZ2ggc2Nob29sIG1hdGhlbWF0aWNzLiAqUHJvY2VlZGluZ3Mgb2YgdGhlIE5hdGlvbmFsIEFjYWRlbXkgb2YgU2NpZW5jZXMsIDEyMiooMjYpLCBlMjQyMjYzMzEyMi4gaHR0cHM6Ly9kb2kub3JnLzEwLjEwNzMvcG5hcy4yNDIyNjMzMTIyCg=="

# ======================= PROGRAMA =======================
import shutil, sys, base64
BACKUP = ".backup_rey_filosofo"
DOC_FILE = 'rey-filosofo.md'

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
    print('No se cambio nada. Para aplicar:  python3 instalar_rey_filosofo.py --aplicar')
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
    print('Listo. Copia de seguridad en %s/ (deshacer: python3 instalar_rey_filosofo.py --undo).' % BACKUP)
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

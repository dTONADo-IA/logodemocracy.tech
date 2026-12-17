#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
instalar_tipos.py - Revisa "Tipos logicos y niveles de abstraccion" y lo divide en 2 partes de ~5 min.

  python3 instalar_tipos.py --plan      muestra que haria (no cambia nada)
  python3 instalar_tipos.py --aplicar   aplica (copia de seguridad en .backup_tipos/)
  python3 instalar_tipos.py --undo      deshace todo

Atribuye a Russell/Whitehead y a Bateson (1964), quita la cita inventada, aclara clase-elemento vs todo-parte,
reemplaza la Conexion inexistente (Sesgos cognitivos) y agrega Referencias.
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

DOC_B64 = "IyBUaXBvcyBsw7NnaWNvcyB5IG5pdmVsZXMgZGUgYWJzdHJhY2Npw7NuCgojIyBQcmVndW50YSBjZW50cmFsCgrCv1F1w6kgb2N1cnJlIGN1YW5kbyBjb25mdW5kaW1vcyBjb3NhcyBxdWUgcGVydGVuZWNlbiBhIGRpc3RpbnRvcyBuaXZlbGVzIGRlIGFic3RyYWNjacOzbj8KCiMjIElkZWEgY2VudHJhbAoKTm8gdG9kbyBsbyBxdWUgZGVjaW1vcyBwZXJ0ZW5lY2UgYWwgbWlzbW8gbml2ZWwgbMOzZ2ljby4KClVuYSBwYWxhYnJhIHB1ZWRlIHJlcHJlc2VudGFyIHVuIG9iamV0bywgcGVybyB0YW1iacOpbiBwb2RlbW9zIGhhYmxhciBkZSBsYSBwYWxhYnJhLiBQb2RlbW9zIGRlc2NyaWJpciB1bmEgYWNjacOzbiwgbyBoYWJsYXIgc29icmUgZWwgdGlwbyBkZSBhY2Npw7NuIHF1ZSByZWFsaXphbW9zLiBQb2RlbW9zIHBlcnRlbmVjZXIgYSB1biBncnVwbyB5LCBhIGxhIHZleiwgaGFibGFyIGFjZXJjYSBkZSBlc2UgZ3J1cG8uCgpEaXN0aW5ndWlyIGVzdG9zIG5pdmVsZXMgYXl1ZGEgYSBldml0YXIgZXJyb3JlcyBkZSByYXpvbmFtaWVudG8uCgpHcmVnb3J5IEJhdGVzb24gdG9tw7MgbGEgdGVvcsOtYSBkZSBsb3MgdGlwb3MgbMOzZ2ljb3MgZGUgQmVydHJhbmQgUnVzc2VsbCB5IEFsZnJlZCBOb3J0aCBXaGl0ZWhlYWQsIGZvcm11bGFkYSBlbiAqUHJpbmNpcGlhIE1hdGhlbWF0aWNhKiAoMTkxMC0xOTEzKSwgeSBsYSBsbGV2w7MgYSBsYSBjb211bmljYWNpw7NuLCBlbCBhcHJlbmRpemFqZSB5IGxhIHBzaWNvbG9nw61hLiBMZSBpbnRlcmVzYWJhbiBsb3MgcHJvYmxlbWFzIHF1ZSBhcGFyZWNlbiBjdWFuZG8gY29uZnVuZGltb3MgdW4gZWxlbWVudG8gY29uIGxhIGNsYXNlIGEgbGEgcXVlIHBlcnRlbmVjZSwgbyBjdWFuZG8gdHJhdGFtb3MgdW5hIGFmaXJtYWNpw7NuIHNvYnJlIGFsZ28gY29tbyBzaSBmdWVyYSBzaW1wbGVtZW50ZSBvdHJhIGFmaXJtYWNpw7NuIHNvYnJlIGVzZSBtaXNtbyBhbGdvLgoKTGEgaWRlYSBwdWVkZSByZXN1bWlyc2UgYXPDrTogbm8gZGViZW1vcyBjb25mdW5kaXIgdW4gZWxlbWVudG8gY29uIHN1IGNsYXNlLCBuaSB1biBuaXZlbCBkZSBkZXNjcmlwY2nDs24gY29uIGFxdWVsbG8gcXVlIGRlc2NyaWJlLgoKLS0tCgojIyBVbiBlbGVtZW50byBubyBlcyBsYSBjbGFzZQoKSW1hZ2luZW1vcyB1bmEgYmlibGlvdGVjYS4KClVuIGxpYnJvIHBlcnRlbmVjZSBhIGxhIGJpYmxpb3RlY2EuIFBlcm8gZWwgbGlicm8gbm8gZXMgbGEgYmlibGlvdGVjYS4KClBvZGVtb3MgZGVjaXIgImVzdGUgbGlicm8gZXN0w6EgZW4gbGEgYmlibGlvdGVjYSIuIE5vIHRlbmRyw61hIHNlbnRpZG8gZGVjaXIgImVzdGUgbGlicm8gZXMgbGEgYmlibGlvdGVjYSIuCgpDb24gb2JqZXRvcyBmw61zaWNvcyBsYSBkaWZlcmVuY2lhIHBhcmVjZSBldmlkZW50ZS4gQ29uIGNvbmNlcHRvcyBzZSB2dWVsdmUgZGlmw61jaWw6CgotIHVuIGNpdWRhZGFubyBwZXJ0ZW5lY2UgYSB1bmEgc29jaWVkYWQ7Ci0gdW5hIG9waW5pw7NuIHBlcnRlbmVjZSBhIHVuIGNvbmp1bnRvIGRlIG9waW5pb25lczsKLSB1bmEgcGFsYWJyYSBwZXJ0ZW5lY2UgYSB1biBpZGlvbWE7Ci0gdW4gYWNvbnRlY2ltaWVudG8gcGVydGVuZWNlIGEgdW5hIGhpc3RvcmlhLgoKTmluZ3VubyBlcXVpdmFsZSBhbCBjb25qdW50byBhbCBxdWUgcGVydGVuZWNlLgoKLS0tCgojIyBQb2RlbW9zIGhhYmxhciBzb2JyZSBsYXMgY29zYXMKCkV4aXN0ZSBvdHJvIG5pdmVsIGN1YW5kbyBkZWphbW9zIGRlIGhhYmxhciBkaXJlY3RhbWVudGUgZGUgYWxnbyB5IGVtcGV6YW1vcyBhIGhhYmxhciBkZSBudWVzdHJhIG1hbmVyYSBkZSBoYWJsYXIgc29icmUgZXNlIGFsZ28uCgoiTGEgZWNvbm9tw61hIGVzdMOhIGNyZWNpZW5kbyIgZXMgdW5hIGFmaXJtYWNpw7NuIHNvYnJlIHVuIGZlbsOzbWVubyBlY29uw7NtaWNvLgoKIkxhIGV4cHJlc2nDs24gJ2xhIGVjb25vbcOtYSBlc3TDoSBjcmVjaWVuZG8nIHNpbXBsaWZpY2EgdW4gY29uanVudG8gZGUgaW5kaWNhZG9yZXMiIGVzIHVuYSBhZmlybWFjacOzbiBzb2JyZSB1bmEgcmVwcmVzZW50YWNpw7NuIGRlIGVzZSBmZW7Ds21lbm8uCgpFbCBvYmpldG8gZGUgYW7DoWxpc2lzIGNhbWJpw7MuIEVuIGVsIHByaW1lciBjYXNvIGhhYmxhbW9zIGRlIGxhIGVjb25vbcOtYS4gRW4gZWwgc2VndW5kbywgZGVsIGxlbmd1YWplIHF1ZSB1c2Ftb3MgcGFyYSByZXByZXNlbnRhcmxhLgoKRXN0YSBjYXBhY2lkYWQgZGUgY2FtYmlhciBkZSBuaXZlbCBlcyBmdW5kYW1lbnRhbCBwYXJhIGVsIHBlbnNhbWllbnRvIGNyw610aWNvLgoKLS0tCgojIyBFbCBsZW5ndWFqZSBwdWVkZSBjb252ZXJ0aXJzZSBlbiBvYmpldG8KClBvZGVtb3MgZGVjaXI6ICJDaGlsZSB0aWVuZSB1bmEgZGV0ZXJtaW5hZGEgdGFzYSBkZSBpbmZsYWNpw7NuIi4KClBlcm8gdGFtYmnDqW4gcG9kZW1vcyBwcmVndW50YXI6CgotIMK/UXXDqSBzaWduaWZpY2EgZXhhY3RhbWVudGUgImluZmxhY2nDs24iIGVuIGVzdGEgYWZpcm1hY2nDs24/Ci0gwr9Dw7NtbyBzZSBtaWRlPwotIMK/UXXDqSBzdXB1ZXN0b3MgY29udGllbmUgZXNhIGZvcm1hIGRlIG1lZGlybGE/CgpDYWRhIHByZWd1bnRhIG5vcyBsbGV2YSBhIHVuIG5pdmVsIGRpc3RpbnRvLiBFc28gbm8gcXVpZXJlIGRlY2lyIHF1ZSB1biBuaXZlbCBzZWEgbcOhcyB2ZXJkYWRlcm8gcXVlIG90cm8uIFF1aWVyZSBkZWNpciBxdWUgZXN0YW1vcyBwcmVndW50YW5kbyBjb3NhcyBkaWZlcmVudGVzLgoKLS0tCgojIyBDdWFuZG8gY29uZnVuZGltb3MgbG9zIG5pdmVsZXMKCk11Y2hvcyBlcnJvcmVzIGNvbmNlcHR1YWxlcyBhcGFyZWNlbiBjdWFuZG8gdXNhbW9zIHVuYSBwcm9waWVkYWQgZGUgdW4gbml2ZWwgY29tbyBzaSBwZXJ0ZW5lY2llcmEgYSBvdHJvLgoKUG9yIGVqZW1wbG86ICJsYSBkZW1vY3JhY2lhIGRlY2lkacOzIGVzdG8iLgoKVW5hIGRlbW9jcmFjaWEgbm8gZGVjaWRlIGNvbW8gZGVjaWRlIHVuIGluZGl2aWR1by4gTGEgZnJhc2Ugc3VlbGUgc2VyIHVuYSBmb3JtYSBhYnJldmlhZGEgZGUgZGVjaXIgcXVlIGNpZXJ0b3MgY2l1ZGFkYW5vcywgbWVkaWFudGUgY2llcnRvcyBwcm9jZWRpbWllbnRvcyBpbnN0aXR1Y2lvbmFsZXMsIHByb2R1amVyb24gdW5hIGRlY2lzacOzbiBjb2xlY3RpdmEuCgpFbCBwcm9ibGVtYSBhcGFyZWNlIGN1YW5kbyBvbHZpZGFtb3MgbGEgZGlmZXJlbmNpYSBlbnRyZToKCi0gbG9zIGNpdWRhZGFub3M7Ci0gbGFzIGluc3RpdHVjaW9uZXM7Ci0gbGFzIHJlZ2xhczsKLSBlbCBzaXN0ZW1hIHBvbMOtdGljbzsKLSBsYSBkZWNpc2nDs24gY29sZWN0aXZhLgoKU29uIG5pdmVsZXMgcmVsYWNpb25hZG9zLCBwZXJvIG5vIGVxdWl2YWxlbnRlcy4KCi0tLQoKIyMgVW5hIG9yZ2FuaXphY2nDs24gbm8gZXMgbGEgc3VtYSBkZSBzdXMgaW5kaXZpZHVvcwoKVW5hIGVtcHJlc2EgZXN0w6EgZm9ybWFkYSBwb3IgcGVyc29uYXMsIHBlcm8gbm8gZXMgbGEgc3VtYSBkZSBsYXMgY2FyYWN0ZXLDrXN0aWNhcyBwc2ljb2zDs2dpY2FzIGRlIGNhZGEgdW5hLgoKVGllbmUgcmVnbGFzLCBqZXJhcnF1w61hcywgcHJvY2VkaW1pZW50b3MsIGluY2VudGl2b3MsIG1lbW9yaWEgaW5zdGl0dWNpb25hbCwgcmVsYWNpb25lcyB5IG9iamV0aXZvcy4gRXNhcyBwcm9waWVkYWRlcyBzdXJnZW4gZGUgbGFzIHJlbGFjaW9uZXMgZW50cmUgc3VzIGNvbXBvbmVudGVzLgoKUG9yIGVzbyBwb2RlbW9zIGVzdHVkaWFybGEgZW4gdmFyaW9zIG5pdmVsZXM6CgotICoqaW5kaXZpZHVhbDoqKiDCv3F1w6kgaGFjZW4gbGFzIHBlcnNvbmFzPwotICoqb3JnYW5pemFjaW9uYWw6Kiogwr9jw7NtbyBzZSBjb21wb3J0YSBsYSBvcmdhbml6YWNpw7NuPwotICoqc2lzdMOpbWljbzoqKiDCv2PDs21vIGludGVyYWN0w7phIGNvbiBvdHJhcyBvcmdhbml6YWNpb25lcyB5IGNvbiBzdSBlbnRvcm5vPwoKQ29uZnVuZGlyIGVzdG9zIG5pdmVsZXMgcHJvZHVjZSBleHBsaWNhY2lvbmVzIGluY29tcGxldGFzLgoKLS0tCgojIyBVbiBmZW7Ds21lbm8gY2FtYmlhIGN1YW5kbyBjYW1iaWFtb3MgZGUgbml2ZWwKCkltYWdpbmVtb3MgcXVlIHVuYSBwZXJzb25hIGxsZWdhIHRhcmRlIGFsIHRyYWJham8uCgpQb2RlbW9zIHByZWd1bnRhciBwb3IgcXXDqSBsbGVnw7MgdGFyZGUuIFF1aXrDoXMgc2UgcXVlZMOzIGRvcm1pZGE6IGVzZSBlcyB1biBuaXZlbCBkZSBleHBsaWNhY2nDs24uCgpUYW1iacOpbiBwb2RlbW9zIHByZWd1bnRhciBwb3IgcXXDqSBtdWNoYXMgcGVyc29uYXMgbGxlZ2FuIHRhcmRlIGEgZXN0YSBvcmdhbml6YWNpw7NuLiBUYWwgdmV6IGhheSB1biBwcm9ibGVtYSBkZSB0cmFuc3BvcnRlLCBkZSBob3JhcmlvcywgZGUgaW5jZW50aXZvcyBvIGRlIGN1bHR1cmEgb3JnYW5pemFjaW9uYWwuCgpMYSBleHBsaWNhY2nDs24gaW5kaXZpZHVhbCBwdWVkZSBzZXIgY29ycmVjdGEgeSBubyBleHBsaWNhciBlbCBmZW7Ds21lbm8gY29sZWN0aXZvLiBFbCBjb21wb3J0YW1pZW50byBkZSB1biBzaXN0ZW1hIG5vIHNpZW1wcmUgc2UgY29tcHJlbmRlIHN1bWFuZG8gZXhwbGljYWNpb25lcyBzb2JyZSBzdXMgY29tcG9uZW50ZXMuCgotLS0KCiMjIExhIHBhcmFkb2phIGRlIGhhYmxhciBzb2JyZSBoYWJsYXIKCkNhbWJpYXIgZGUgbml2ZWwgdGFtYmnDqW4gcHVlZGUgcHJvZHVjaXIgcGFyYWRvamFzLgoKQWxndWllbiBhZmlybWE6ICJlc3RhIGFmaXJtYWNpw7NuIGVzIGZhbHNhIi4gU2kgZXMgdmVyZGFkZXJhLCBlbnRvbmNlcyBlcyBmYWxzYS4gUGVybyBzaSBlcyBmYWxzYSwgZW50b25jZXMgcGFyZWNlIHNlciB2ZXJkYWRlcmEuCgpObyBzZSB0cmF0YSBkZSB1biBzaW1wbGUgZXJyb3IuIExhIGRpZmljdWx0YWQgYXBhcmVjZSBwb3JxdWUgbGEgYWZpcm1hY2nDs24gaW50ZW50YSBkZXNjcmliaXIgc3UgcHJvcGlhIGNvbmRpY2nDs24gZGUgdmVyZGFkOiBtZXpjbGEgbml2ZWxlcy4KClBhcmFkb2phcyBkZSBlc3RlIHRpcG8sIGp1bnRvIGNvbiBsYSBkZSBsb3MgY29uanVudG9zIHF1ZSBzZSBjb250aWVuZW4gYSBzw60gbWlzbW9zLCBsbGV2YXJvbiBhIFJ1c3NlbGwgYSBwcm9wb25lciBzdSB0ZW9yw61hIGRlIGxvcyB0aXBvczogdW5hIGNsYXNlIHkgc3VzIGVsZW1lbnRvcyBzb24gZGUgdGlwb3MgZGlzdGludG9zLCB5IHVuYSBleHByZXNpw7NuIG5vIGRlYmUgYXBsaWNhcnNlIGEgc3UgcHJvcGlvIG5pdmVsLgoKLS0tCgojIyBFbCBhcHJlbmRpemFqZSB0YW1iacOpbiB0aWVuZSBuaXZlbGVzCgpCYXRlc29uIGFwbGljw7MgZXN0YSBpZGVhIGFsIGFwcmVuZGl6YWplLCBlbiB1biBlbnNheW8gZGUgMTk2NCBxdWUgc2UgcmVjb2dlIGVuICpTdGVwcyB0byBhbiBFY29sb2d5IG9mIE1pbmQqOiAiVGhlIExvZ2ljYWwgQ2F0ZWdvcmllcyBvZiBMZWFybmluZyBhbmQgQ29tbXVuaWNhdGlvbiIuCgpObyBzb2xvIGFwcmVuZGVtb3MgcmVzcHVlc3Rhcy4gVGFtYmnDqW4gcG9kZW1vcyBhcHJlbmRlciBzb2JyZSBsYXMgY29uZGljaW9uZXMgcXVlIHByb2R1Y2VuIG51ZXN0cmFzIHJlc3B1ZXN0YXMuCgpVbmEgcGVyc29uYSBwdWVkZSBhcHJlbmRlcjogImN1YW5kbyBvY3VycmUgWCwgaGFnbyBZIi4gRXNvIGVzIHVuIGFwcmVuZGl6YWplLgoKUGVybyB0YW1iacOpbiBwdWVkZSBhcHJlbmRlcjogInRpZW5kbyBhIHJlc3BvbmRlciBhc8OtIGN1YW5kbyBpbnRlcnByZXRvIFggY29tbyB1bmEgYW1lbmF6YSIuIEFob3JhIGFwcmVuZGUgYWxnbyBzb2JyZSBzdSBwcm9waW8gbW9kbyBkZSByZXNwb25kZXIuCgpQdWVkZSBpbmNsdXNvIHByZWd1bnRhcnNlOiAiwr9wb3IgcXXDqSBpbnRlcnByZXRvIGNpZXJ0YXMgc2l0dWFjaW9uZXMgY29tbyBhbWVuYXphcz8iCgpDYWRhIHBhc28gaW50cm9kdWNlIHVuIG5pdmVsIGRpc3RpbnRvIGRlIHJlZmxleGnDs24uIExhIG1ldGFjb2duaWNpw7NuIGRlcGVuZGUgZGUgZXN0YSBjYXBhY2lkYWQ6IHBlbnNhciBzb2JyZSBudWVzdHJvIHByb3BpbyBwZW5zYW1pZW50by4gVmVyZW1vcyBlc3RvcyBuaXZlbGVzIGNvbiBtw6FzIGRldGFsbGUgZW4gKkV2b2x1Y2nDs24sIGFwcmVuZGl6YWplIHkgY2FtYmlvKi4KCi0tLQoKIyMgTml2ZWxlcyBkZSBhYnN0cmFjY2nDs24KClBvZGVtb3MgcmVwcmVzZW50YXIgZXN0ZSBtb3ZpbWllbnRvIGFzw606CgpgYGAKYWNvbnRlY2ltaWVudG8KICAgICAg4oaTCmRlc2NyaXBjacOzbiBkZWwgYWNvbnRlY2ltaWVudG8KICAgICAg4oaTCmNvbmNlcHRvIHV0aWxpemFkbyBwYXJhIGRlc2NyaWJpcmxvCiAgICAgIOKGkwphbsOhbGlzaXMgZGVsIG1vZGVsbyBvIGNvbmNlcHRvCiAgICAgIOKGkwpyZWZsZXhpw7NuIHNvYnJlIGxhcyByZWdsYXMgdXNhZGFzIHBhcmEgY29uc3RydWlyIGVsIG1vZGVsbwpgYGAKCk5vIHNpZW1wcmUgbmVjZXNpdGFtb3Mgc3ViaXIgZGUgbml2ZWwuIFBlcm8gZGViZW1vcyBwb2RlciBoYWNlcmxvIGN1YW5kbyBoYWdhIGZhbHRhLgoKVW5hIGV4cGxpY2FjacOzbiBwdWVkZSBwYXJlY2VyIHBlcmZlY3RhIGhhc3RhIHF1ZSBkZXNjdWJyaW1vcyBxdWUgdXNhIGNvbW8gc3VwdWVzdG8gYXF1ZWxsbyBtaXNtbyBxdWUgZGViZXLDrWEgZXhwbGljYXIuCgotLS0KCiMjIFVuYSBoZXJyYW1pZW50YSBwYXJhIHBlbnNhciBjcsOtdGljYW1lbnRlCgpDdWFuZG8gdW5hIGRpc2N1c2nDs24gc2UgdnVlbHZlIGNvbmZ1c2EsIHBvZGVtb3MgcHJlZ3VudGFyOgoKLSDCv0RlIHF1w6kgZXN0YW1vcyBoYWJsYW5kbyBleGFjdGFtZW50ZT8KLSDCv0RlIHVuIGhlY2hvLCB1bmEgaW50ZXJwcmV0YWNpw7NuIG8gdW4gY29uY2VwdG8/Ci0gwr9EZSB1bmEgcGVyc29uYSBvIGRlIHVuIGdydXBvPwotIMK/RGVzY3JpYmltb3MgdW4gY29tcG9ydGFtaWVudG8gbyBsYSByZWdsYSBxdWUgbG8gcHJvZHVjZT8KLSDCv0hhYmxhbW9zIGRlbCBmZW7Ds21lbm8gbyBkZWwgbW9kZWxvIHF1ZSB1c2Ftb3MgcGFyYSByZXByZXNlbnRhcmxvPwotIMK/RXN0YW1vcyBhdHJpYnV5ZW5kbyBhIHVuIGVsZW1lbnRvIHVuYSBwcm9waWVkYWQgZGUgc3UgY2xhc2UsIG8gYWwgcmV2w6lzPwoKRXN0YXMgcHJlZ3VudGFzIGF5dWRhbiBhIHZlciBxdWUgbXVjaG9zIHN1cHVlc3RvcyBkZXNhY3VlcmRvcyBzb2JyZSBlbCBjb250ZW5pZG8gc29uLCBlbiByZWFsaWRhZCwgZGVzYWN1ZXJkb3Mgc29icmUgZWwgbml2ZWwgZGVzZGUgZWwgY3VhbCBwZW5zYW1vcy4KCi0tLQoKIyMgVW5hIGhlcnJhbWllbnRhIHBhcmEgbGEgZGVtb2NyYWNpYQoKRXN0YSBkaXN0aW5jacOzbiBpbXBvcnRhIGVuIGxhIGRpc2N1c2nDs24gcG9sw610aWNhLiBQb2RlbW9zIGRpc2N1dGlyOgoKLSB1bmEgYWZpcm1hY2nDs24gY29uY3JldGE7Ci0gdW4gY29uanVudG8gZGUgYWZpcm1hY2lvbmVzOwotIHVuYSBpZGVvbG9nw61hOwotIHVuYSBpbnN0aXR1Y2nDs247Ci0gbGFzIHJlZ2xhcyBkZSB1bmEgaW5zdGl0dWNpw7NuOwotIGVsIHNpc3RlbWEgcG9sw610aWNvIHF1ZSBjb250aWVuZSBlc2FzIGluc3RpdHVjaW9uZXMuCgpDb25mdW5kaXIgZXN0b3Mgbml2ZWxlcyBwcm9kdWNlIGNhcmljYXR1cmFzLgoKUXVlIHVuYSBwZXJzb25hIGhheWEgZGVmZW5kaWRvIHVuYSBwb2zDrXRpY2Egbm8gc2lnbmlmaWNhIHF1ZSB0b2RhcyBsYXMgcGVyc29uYXMgZGUgc3UgZ3J1cG8gbGEgZGVmaWVuZGFuLiBRdWUgdW5hIGluc3RpdHVjacOzbiBoYXlhIGNvbWV0aWRvIHVuIGVycm9yIG5vIHNpZ25pZmljYSBxdWUgdG9kYXMgbGFzIHBlcnNvbmFzIHF1ZSB0cmFiYWphbiBlbiBlbGxhIHNlYW4gaW5jb21wZXRlbnRlcy4KCkVsIHBlbnNhbWllbnRvIGNyw610aWNvIGV4aWdlIGRpc3Rpbmd1aXIgZWwgZWxlbWVudG8sIGVsIGNvbmp1bnRvIHkgbGFzIHByb3BpZWRhZGVzIHF1ZSBlbWVyZ2VuIGRlIHN1cyByZWxhY2lvbmVzLgoKLS0tCgojIyBDb25leGnDs24gY29uIGVsIHBlbnNhbWllbnRvIHNpc3TDqW1pY28KCkxvcyB0aXBvcyBsw7NnaWNvcyBheXVkYW4gYSBlbnRlbmRlciBwb3IgcXXDqSBsb3Mgc2lzdGVtYXMgcmVxdWllcmVuIGRpc3RpbnRvcyBuaXZlbGVzIGRlIGFuw6FsaXNpcy4KClVuYSBjw6lsdWxhIG5vIGVzIHVuIG9yZ2FuaXNtby4gVW4gb3JnYW5pc21vIG5vIGVzIHVuYSBwb2JsYWNpw7NuLiBVbmEgcG9ibGFjacOzbiBubyBlcyB1biBlY29zaXN0ZW1hLgoKQ2FkYSBuaXZlbCBjb250aWVuZSBlbGVtZW50b3MgZGVsIG5pdmVsIGFudGVyaW9yLCBwZXJvIHRpZW5lIHRhbWJpw6luIHByb3BpZWRhZGVzIHF1ZSBubyBwdWVkZW4gZGVzY3JpYmlyc2UgY29tcGxldGFtZW50ZSBkZXNkZSDDqWwuIFBvciBlc28sIGNvbXByZW5kZXIgdW4gc2lzdGVtYSByZXF1aWVyZSBzYWJlciBjdcOhbmRvIGNhbWJpYXIgZGUgbml2ZWwgZGUgYW7DoWxpc2lzLgoKRXN0YSBjYXBhY2lkYWQgY29tcGxlbWVudGEgbG9zIHByaW5jaXBpb3MgYW50ZXJpb3JlcyBkZSAqVG9kbyBDaXVkYWRhbm8gU2FiZSo6CgotICpMYSBwYXV0YSBxdWUgY29uZWN0YSogaW52aXRhIGEgYnVzY2FyIHJlbGFjaW9uZXMuCi0gKkxhIGRpZmVyZW5jaWEgcXVlIGhhY2UgdW5hIGRpZmVyZW5jaWEqIGVuc2XDsWEgYSByZWNvbm9jZXIgcXXDqSBkaWZlcmVuY2lhcyBhZHF1aWVyZW4gc2lnbmlmaWNhZG8uCi0gKkVsIG1hcGEgbm8gZXMgZWwgdGVycml0b3JpbyogcmVjdWVyZGEgcXVlIG51ZXN0cmFzIHJlcHJlc2VudGFjaW9uZXMgbm8gc29uIGxvIHJlcHJlc2VudGFkby4KLSAqQ2F1c2FsaWRhZCB5IHJldHJvYWxpbWVudGFjacOzbiogbXVlc3RyYSBjw7NtbyBsb3MgZWZlY3RvcyByZWdyZXNhbiBzb2JyZSBzdXMgY2F1c2FzLgoKTG9zIHRpcG9zIGzDs2dpY29zIGFncmVnYW4gdW5hIHByZWd1bnRhOiAqKsK/ZW4gcXXDqSBuaXZlbCBlc3RhbW9zIHBlbnNhbmRvPyoqCgotLS0KCiMjIFBhcmEgcmVjb3JkYXIKCk5vIHRvZG8gcGVydGVuZWNlIGFsIG1pc21vIG5pdmVsLgoKVW4gb2JqZXRvIG5vIGVzIGxhIGNhdGVnb3LDrWEgcXVlIGxvIGNvbnRpZW5lLiBVbmEgcGVyc29uYSBubyBlcyBlbCBncnVwbyBhbCBxdWUgcGVydGVuZWNlLiBVbiBjb21wb3J0YW1pZW50byBubyBlcyBuZWNlc2FyaWFtZW50ZSBsYSByZWdsYSBxdWUgbG8gcHJvZHVjZS4gVW5hIGFmaXJtYWNpw7NuIG5vIGVzIGxvIG1pc21vIHF1ZSB1bmEgYWZpcm1hY2nDs24gYWNlcmNhIGRlIGVzYSBhZmlybWFjacOzbi4gVW4gbW9kZWxvIG5vIGVzIGVsIGZlbsOzbWVubyBxdWUgbW9kZWxhLgoKRGlzdGluZ3VpciBlc3RvcyBuaXZlbGVzIG5vcyBwZXJtaXRlIGRldGVjdGFyIGVycm9yZXMgY29uY2VwdHVhbGVzLCBjb25zdHJ1aXIgbWVqb3JlcyBleHBsaWNhY2lvbmVzIHkgcmVjb25vY2VyIGN1w6FuZG8gdW5hIGRpc2N1c2nDs24gYXBhcmVudGVtZW50ZSBjb21wbGVqYSBlcyB1bmEgY29uZnVzacOzbiBkZSBuaXZlbGVzLgoKRG9zIHByZWd1bnRhcyBwYXJhIGxsZXZhcjoKCj4gwr9Fc3RveSBoYWJsYW5kbyBkZSBsYSBjb3NhLCBkZSB1bmEgcmVwcmVzZW50YWNpw7NuIGRlIGxhIGNvc2EgbyBkZSB1bmEgcmVwcmVzZW50YWNpw7NuIGRlIGVzYSByZXByZXNlbnRhY2nDs24/Cgo+IMK/UXXDqSBjYW1iaWEgY3VhbmRvIHN1Ym8gbyBiYWpvIHVuIG5pdmVsIGRlIGFic3RyYWNjacOzbj8KCi0tLQoKIyMgTMOtbWl0ZQoKTG9zIHRpcG9zIGzDs2dpY29zIHNvbiB1bmEgaGVycmFtaWVudGEgcGFyYSBpZGVudGlmaWNhciBjaWVydGFzIGNvbmZ1c2lvbmVzIGNvbmNlcHR1YWxlcy4gTm8gc2lnbmlmaWNhbiBxdWUgdG9kb3MgbG9zIGZlbsOzbWVub3Mgc2UgZGl2aWRhbiBsaW1waWFtZW50ZSBlbiBuaXZlbGVzIGluZGVwZW5kaWVudGVzLgoKQ29udmllbmUgYWRlbcOhcyBubyBtZXpjbGFyIGRvcyByZWxhY2lvbmVzIGRpc3RpbnRhcy4gRW4gc2VudGlkbyBlc3RyaWN0bywgbG9zIHRpcG9zIGzDs2dpY29zIHRyYXRhbiBkZSBsYSByZWxhY2nDs24gZW50cmUgdW5hIGNsYXNlIHkgc3VzIGVsZW1lbnRvcy4gTGEgcmVsYWNpw7NuIGVudHJlIHVuIHRvZG8geSBzdXMgcGFydGVzLCBjb21vIHVuYSBlbXByZXNhIHkgc3UgcGVyc29uYWwsIG8gdW4gb3JnYW5pc21vIHkgc3VzIGPDqWx1bGFzLCBlcyBvdHJhLCBhdW5xdWUgYW1iYXMgc2lydmFuIHBhcmEgcGVuc2FyIGVuIG5pdmVsZXMuIEVuIGVzdGUgZG9jdW1lbnRvIGxhcyB1c2Ftb3MganVudGFzIHBvciBzdSB2YWxvciBwcsOhY3RpY28sIG5vIGNvbW8gc2kgZnVlcmFuIGxvIG1pc21vLgoKTG9zIHNpc3RlbWFzIGNvbXBsZWpvcyBwcmVzZW50YW4gcmVsYWNpb25lcyBlbnRyZSBuaXZlbGVzLCByZXRyb2FsaW1lbnRhY2lvbmVzIHkgcHJvcGllZGFkZXMgZW1lcmdlbnRlcy4gRGlzdGluZ3VpciBuaXZlbGVzIG5vIGVzIHNlcGFyYXJsb3MgZGVsIHRvZG86IGVzIHBvZGVyIHJlY29ub2NlciBkZXNkZSBjdcOhbCBvYnNlcnZhbW9zIHVuIGZlbsOzbWVubyB5IGN1w6FuZG8gbmVjZXNpdGFtb3MgY2FtYmlhciBkZSBwZXJzcGVjdGl2YS4KCi0tLQoKIyMgQ29uZXhpb25lcwoKLSAqKkxhIHBhdXRhIHF1ZSBjb25lY3RhOioqIGxvcyBuaXZlbGVzIHB1ZWRlbiByZWxhY2lvbmFyc2UgbWVkaWFudGUgcGF0cm9uZXMuCi0gKipMYSBkaWZlcmVuY2lhIHF1ZSBoYWNlIHVuYSBkaWZlcmVuY2lhOioqIGxvIHF1ZSByZXN1bHRhIHJlbGV2YW50ZSBwdWVkZSBjYW1iaWFyIGNvbiBlbCBuaXZlbCBkZSBhbsOhbGlzaXMuCi0gKipFbCBtYXBhIG5vIGVzIGVsIHRlcnJpdG9yaW86KiogY29uZnVuZGlyIGVsIG1hcGEgY29uIGVsIHRlcnJpdG9yaW8gZXMgY29uZnVuZGlyIG5pdmVsZXMuCi0gKipDYXVzYWxpZGFkIHkgcmV0cm9hbGltZW50YWNpw7NuOioqIGxhcyBjYXVzYXMgcHVlZGVuIG9wZXJhciBlbnRyZSBuaXZlbGVzIHkgcHJvZHVjaXIgY2ljbG9zLgotICoqRXZvbHVjacOzbiwgYXByZW5kaXphamUgeSBjYW1iaW86KiogcG9kZW1vcyBhcHJlbmRlciB1bmEgcmVzcHVlc3RhLCB1bmEgZXN0cmF0ZWdpYSBvIGPDs21vIGFwcmVuZGVtb3MuCi0gKipMT0dPUzoqKiBkaXN0aW5ndWUgbG8gcXVlIGNhZGEgcG9zdHVyYSBhZmlybWEgZXhwbMOtY2l0YW1lbnRlIGRlIGxvIHF1ZSBzb2xvIHNlIGluZmllcmUgZGUgZWxsYS4KLSAqKlNPUEhJQToqKiBjbGFzaWZpY2EgZWwgdGlwbyBkZSBkb2N1bWVudG8gKGNpZW50w61maWNvLCBpbmZvcm1hdGl2bywgYXJndW1lbnRhdGl2bywgcG9sw610aWNvIG8gbm9ybWF0aXZvKSBhbnRlcyBkZSBldmFsdWFybG8sIHBvcnF1ZSBubyBzZSBqdXpnYSBpZ3VhbCB1biBoZWNobywgdW4gYXJndW1lbnRvIHkgdW5hIG5vcm1hLgoKQ29tcHJlbmRlciBsb3MgdGlwb3MgbMOzZ2ljb3Mgbm8gZXMgYXByZW5kZXIgdW5hIGNsYXNpZmljYWNpw7NuLiBFcyBhZHF1aXJpciB1bmEgY2FwYWNpZGFkOiBzYWJlciBkZXNkZSBxdcOpIG5pdmVsIGVzdGFtb3MgcGVuc2FuZG8uCgotLS0KCiMjIFJlZmVyZW5jaWFzCgotIFdoaXRlaGVhZCwgQS4gTi4geSBSdXNzZWxsLCBCLiAoMTkxMC0xOTEzKS4gKlByaW5jaXBpYSBNYXRoZW1hdGljYSouIENhbWJyaWRnZSBVbml2ZXJzaXR5IFByZXNzLgotIEJhdGVzb24sIEcuICgxOTcyKS4gIlRoZSBMb2dpY2FsIENhdGVnb3JpZXMgb2YgTGVhcm5pbmcgYW5kIENvbW11bmljYXRpb24iLCBlbiAqU3RlcHMgdG8gYW4gRWNvbG9neSBvZiBNaW5kKi4gQ2hpY2FnbzogVW5pdmVyc2l0eSBvZiBDaGljYWdvIFByZXNzLiBFZGljacOzbiBlbiBlc3Bhw7FvbDogKlBhc29zIGhhY2lhIHVuYSBlY29sb2fDrWEgZGUgbGEgbWVudGUqLgo="

# ======================= PROGRAMA =======================
import shutil, sys, base64
BACKUP = ".backup_tipos"
DOC_FILE = 'tipos-logicos-y-niveles-de-abstraccion.md'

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
    print('No se cambio nada. Para aplicar:  python3 instalar_tipos.py --aplicar')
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
    print('Listo. Copia de seguridad en %s/ (deshacer: python3 instalar_tipos.py --undo).' % BACKUP)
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

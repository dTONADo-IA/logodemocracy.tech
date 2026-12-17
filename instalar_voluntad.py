#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
instalar_voluntad.py - Revisa "Voluntad colectiva: pensar juntos aquello que nos importa" y lo divide en partes de ~5 min.

  python3 instalar_voluntad.py --plan      muestra que haria (no cambia nada)
  python3 instalar_voluntad.py --aplicar   aplica (copia de seguridad en .backup_voluntad/)
  python3 instalar_voluntad.py --undo      deshace todo

Agrega Rousseau (voluntad de todos vs general), fuentes (Simon, Tomasello, Axelrod, Pitkin, Bachrach y Baratz,
McCombs y Shaw, Fishkin), reconoce experiencias previas, agrega "Que existe hoy y que es hipotesis", Conexiones
y Referencias, y deja las frases propias sin comillas de cita.
Tambien repara la cabecera de este documento (tenia un espacio despues de '---'), que hacia que la parte 2 quedara
sin cabecera (titulo, biblioteca y carpeta).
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

DOC_B64 = "IyBWb2x1bnRhZCBjb2xlY3RpdmE6IHBlbnNhciBqdW50b3MgYXF1ZWxsbyBxdWUgbm9zIGltcG9ydGEKCiMjIFByZWd1bnRhIGNlbnRyYWwKCsK/Q8OzbW8gcHVlZGUgdW5hIHNvY2llZGFkIGNvbnN0cnVpciB1bmEgdm9sdW50YWQgY29sZWN0aXZhIHNpbiBxdWUgbGEgYXRlbmNpw7NuIGRlIHN1cyBjaXVkYWRhbm9zIHNlYSBkaXJpZ2lkYSB1bmlsYXRlcmFsbWVudGUgcG9yIHF1aWVuZXMgdGllbmVuIG3DoXMgY2FwYWNpZGFkIGRlIGluZmx1aXIgc29icmUgZWxsYT8KCiMjIElkZWEgY2VudHJhbAoKTGEgdm9sdW50YWQgY29sZWN0aXZhIG5vIGNvbnNpc3RlIHNpbXBsZW1lbnRlIGVuIHF1ZSBtdWNoYXMgcGVyc29uYXMgcXVpZXJhbiBhbGdvLgoKQ29uc2lzdGUgZW4gcXVlIG11Y2hhcyBwZXJzb25hcyBoYXlhbiBwb2RpZG8gbWlyYXIganVudGFzIHVuIHByb2JsZW1hLCBjb21wcmVuZGVybG8gZGVzZGUgZGlmZXJlbnRlcyBwZXJzcGVjdGl2YXMgeSBmb3JtYXIgdW5hIHBvc2ljacOzbiBzaW4gcXVlIGxhIGFnZW5kYSBkZSB1bmEgc29sYSBwYXJ0ZSBkZXRlcm1pbmUgZGUgYW50ZW1hbm8gcXXDqSBtZXJlY2Ugc2VyIHZpc3RvLgoKRXN0YSBpZGVhIHBhcnRlIGRlIHVuYSBjb25zdGF0YWNpw7NuIHNlbmNpbGxhOgoKPiBObyBwb2RlbW9zIHBlbnNhciBjb2xlY3RpdmFtZW50ZSBzb2JyZSBhcXVlbGxvIHF1ZSBubyBlc3RhbW9zIG1pcmFuZG8gY29sZWN0aXZhbWVudGUuCgpZIGxvIHF1ZSB1bmEgc29jaWVkYWQgbWlyYSBkZXBlbmRlLCBlbiBidWVuYSBtZWRpZGEsIGRlIGTDs25kZSBjb25zaWd1ZSBkaXJpZ2lyIHN1IGF0ZW5jacOzbi4KCkxhIGlkZWEgdGllbmUgdW5hIGxhcmdhIGdlbmVhbG9nw61hLiBKZWFuLUphY3F1ZXMgUm91c3NlYXUgZGlzdGluZ3Vpw7MgZW4gKkVsIGNvbnRyYXRvIHNvY2lhbCogKDE3NjIpIGVudHJlIGxhICJ2b2x1bnRhZCBkZSB0b2RvcyIsIGxhIHN1bWEgZGUgaW50ZXJlc2VzIHBhcnRpY3VsYXJlcywgeSBsYSAidm9sdW50YWQgZ2VuZXJhbCIsIG9yaWVudGFkYSBhbCBiaWVuIGNvbcO6bi4gRXN0ZSBkb2N1bWVudG8gcmVjb2dlIGVzYSBkaXN0aW5jacOzbiB5IGxlIGFncmVnYSB1bmEgcHJlZ3VudGE6IMK/cXXDqSBjb25kaWNpb25lcyBkZSBhdGVuY2nDs24gZSBpbmZvcm1hY2nDs24gaGFjZW4gcG9zaWJsZSBmb3JtYXIgZXNhIHZvbHVudGFkPwoKLS0tCgojIyAxLiBMYSBhdGVuY2nDs24gZXMgbGltaXRhZGEKClZpdmltb3Mgcm9kZWFkb3MgZGUgaW5mb3JtYWNpw7NuLCBwZXJvIG51ZXN0cmEgY2FwYWNpZGFkIHBhcmEgcHJvY2VzYXJsYSBubyBjcmVjZSBhbCBtaXNtbyByaXRtby4KCkhlcmJlcnQgU2ltb24sIGVjb25vbWlzdGEgeSBjaWVudMOtZmljbyBjb2duaXRpdm8sIHNlw7FhbMOzIGVuIDE5NzEgcXVlIGxhIGFidW5kYW5jaWEgZGUgaW5mb3JtYWNpw7NuIHByb2R1Y2UgZXNjYXNleiBkZSBhdGVuY2nDs246IGxvIHF1ZSBsYSBpbmZvcm1hY2nDs24gY29uc3VtZSBlcyBsYSBhdGVuY2nDs24gZGUgcXVpZW5lcyBsYSByZWNpYmVuLgoKRXN0byBpbXBvcnRhIHBhcmEgbGEgdmlkYSBkZW1vY3LDoXRpY2EuIE5pbmd1bmEgcGVyc29uYSBwdWVkZSBhdGVuZGVyIGEgdG9kb3MgbG9zIHByb2JsZW1hcyBkZSB1bmEgc29jaWVkYWQsIGFzw60gcXVlIHRlbmVtb3MgcXVlIHNlbGVjY2lvbmFyLiBBbGdvIGVudHJhIGVuIG51ZXN0cm8gY2FtcG8gZGUgYXRlbmNpw7NuIHkgb3RyYXMgY29zYXMgcXVlZGFuIGZ1ZXJhLgoKUG9yIGVzbyB1bmEgcHJlZ3VudGEgZGVtb2Nyw6F0aWNhIGZ1bmRhbWVudGFsIG5vIGVzIHNvbG8gcXXDqSBlc3RhbW9zIHBlbnNhbmRvLiBUYW1iacOpbiBsbyBlczoKCj4gwr9Tb2JyZSBxdcOpIGVzdGFtb3MgcGVuc2FuZG8/Cgo+IMK/UXVpw6luIGNvbnNpZ3Vpw7MgcXVlIHB1c2nDqXJhbW9zIG51ZXN0cmEgYXRlbmNpw7NuIGFow60/CgpFcyBsYSBpZGVhIHF1ZSB2aW1vcyBlbiAqTGEgZGlmZXJlbmNpYSBxdWUgaGFjZSB1bmEgZGlmZXJlbmNpYSo6IHBlcmNpYmlyIGVzIHNlbGVjY2lvbmFyLgoKLS0tCgojIyAyLiBOdWVzdHJvcyBwdW50b3MgY2llZ29zCgpMYSBsaW1pdGFjacOzbiBkZSBsYSBhdGVuY2nDs24gc2lnbmlmaWNhIHF1ZSB0b2RvcyB0ZW5lbW9zIHB1bnRvcyBjaWVnb3MuIE5vIHBvZGVtb3Mgb2JzZXJ2YXIgdG9kbywgY29ub2NlciB0b2RvcyBsb3MgYW50ZWNlZGVudGVzLCBjb21wcmVuZGVyIHRvZGFzIGxhcyBwZXJzcGVjdGl2YXMgbmkgYW50aWNpcGFyIHRvZGFzIGxhcyBjb25zZWN1ZW5jaWFzLgoKRXNvIG5vIGVzIG5lY2VzYXJpYW1lbnRlIHVuIGRlZmVjdG8gaW5kaXZpZHVhbC4gRXMgdW5hIGNvbmRpY2nDs24gaHVtYW5hLgoKUG9yIGVzbyB1bmEgY29tdW5pZGFkIHB1ZWRlIHRlbmVyIHVuYSBjYXBhY2lkYWQgcXVlIG5pbmfDum4gaW5kaXZpZHVvIHRpZW5lIHBvciBzw60gc29sbzogZGlzdHJpYnVpciBsYSBhdGVuY2nDs24gZW50cmUgbXVjaGFzIHBlcnNvbmFzIHF1ZSBvYnNlcnZhbiBkZXNkZSBsdWdhcmVzIGRpc3RpbnRvcy4gQWxndWllbiBhZHZpZXJ0ZSBhbGdvIHF1ZSBvdHJvIG5vIHZpby4gVW5hIGV4cGVyaWVuY2lhIHJldmVsYSB1biBwcm9ibGVtYSBpbnZpc2libGUgcGFyYSBlbCByZXN0by4gVW5hIHBlcnNwZWN0aXZhIGRpZmVyZW50ZSBjdWVzdGlvbmEgdW5hIGludGVycHJldGFjacOzbiBxdWUgcGFyZWPDrWEgZXZpZGVudGUuCgpQZXJvIHBhcmEgcXVlIGVzbyBvY3VycmEgbm8gYmFzdGEgY29uIHF1ZSBtdWNoYXMgcGVyc29uYXMgbWlyZW4uIE5lY2VzaXRhbiBwb2RlciBtaXJhciBqdW50YXMuCgotLS0KCiMjIDMuIExhIGNhcGFjaWRhZCBkZSBjb25zdHJ1aXIgdW4gIm5vc290cm9zIgoKTWljaGFlbCBUb21hc2VsbG8geSBzdXMgY29sYWJvcmFkb3JlcyBoYW4gZXN0dWRpYWRvIHVuYSBjYXJhY3RlcsOtc3RpY2EgY2VudHJhbCBkZSBsYSBjb2duaWNpw7NuIGh1bWFuYTogbGEgY2FwYWNpZGFkIGRlIHBhcnRpY2lwYXIgZW4gYWN0aXZpZGFkZXMgY29uICoqaW50ZW5jaW9uZXMgY29tcGFydGlkYXMqKi4gTGEgcmVsYWNpb25hIGNvbiBsYSBhdGVuY2nDs24gY29uanVudGEsIGxhIGNvbXVuaWNhY2nDs24gY29vcGVyYXRpdmEsIGxhIGNvbGFib3JhY2nDs24geSBlbCBhcHJlbmRpemFqZSBjdWx0dXJhbC4KCkxhIGF0ZW5jacOzbiBjb25qdW50YSBlcyBtw6FzIHF1ZSBkb3MgcGVyc29uYXMgbWlyYW5kbyBlbCBtaXNtbyBvYmpldG8uIEVzIHF1ZSBhbWJhcyBzYWJlbiBxdWUgZXN0w6FuIG1pcsOhbmRvbG8ganVudGFzLiBEZSBhaMOtIHN1cmdlIGFsZ28gbnVldm86ICJ0w7ogeSB5byBlc3RhbW9zIG1pcmFuZG8gZXN0byIuCgpFc2UgY2FtYmlvIHBlcm1pdGUgY29uc3RydWlyIHVuICJub3NvdHJvcyIgc2luIHF1ZSBsYXMgcGVyc29uYXMgZGVqZW4gZGUgc2VyIGluZGl2aWR1b3MuIFBvZGVtb3MgbWFudGVuZXIgcGVyc3BlY3RpdmFzIGRpZmVyZW50ZXMgeSwgYWwgbWlzbW8gdGllbXBvLCBjb21wYXJ0aXIgdW4gcHJvYmxlbWEgbyB1bmEgcHJlZ3VudGEuCgotLS0KCiMjIDQuIENvb3BlcmFyIG5vIHNpZ25pZmljYSBkZWphciBkZSBjb21wZXRpcgoKTG9zIHNlcmVzIGh1bWFub3MgY29vcGVyYW1vcyB5IHRhbWJpw6luIGNvbXBldGltb3MuIEFtYmFzIGRpbsOhbWljYXMgZm9ybWFuIHBhcnRlIGRlIGxhIHZpZGEgc29jaWFsLgoKTGEgaW52ZXN0aWdhY2nDs24gc29icmUgY29vcGVyYWNpw7NuIGhhIG1vc3RyYWRvIHF1ZSBlc3RhIHB1ZWRlIHN1cmdpciB5IG1hbnRlbmVyc2UgYmFqbyBjaWVydGFzIGNvbmRpY2lvbmVzOiBpbnRlcmFjY2lvbmVzIHJlcGV0aWRhcywgcmVjaXByb2NpZGFkIHkgbWVjYW5pc21vcyBwYXJhIHJlc3BvbmRlciBhbnRlIGxhIGNvb3BlcmFjacOzbiBvIGxhIGRlc2VyY2nDs24uIFJvYmVydCBBeGVscm9kIGVzdHVkacOzIGVzYXMgY29uZGljaW9uZXMgZW4gaW5kaXZpZHVvcyBxdWUgbm8gY29tcGFydGVuIG5lY2VzYXJpYW1lbnRlIHRvZG9zIHN1cyBpbnRlcmVzZXMuCgpFbCBwcm9ibGVtYSBkZW1vY3LDoXRpY28gbm8gZXMgZWxpbWluYXIgbGEgY29tcGV0ZW5jaWEuIEVzIHF1ZSB1bmEgcmVsYWNpw7NuIHF1ZSB1bmEgcGFydGUgZW50aWVuZGUgY29tbyBjb29wZXJhY2nDs24gc2VhIHVzYWRhIHBvciBsYSBvdHJhIGNvbW8gb3BvcnR1bmlkYWQgZGUgdmVudGFqYS4KCkltYWdpbmVtb3MgcXVlIEEgY3JlZSAiZXN0YW1vcyB0cmFiYWphbmRvIGp1bnRvcyBwYXJhIGNvbnNlZ3VpciBYIiwgeSBCIHBpZW5zYSAiY29sYWJvcmFyw6kgbWllbnRyYXMgbWUgcGVybWl0YSBjb25zZWd1aXIgWSIuIExhIHJlbGFjacOzbiBwYXJlY2UgY29vcGVyYXRpdmEgcGFyYSBBIHkgcHVlZGUgZXN0YXIgc2llbmRvIHVzYWRhIGVzdHJhdMOpZ2ljYW1lbnRlIHBvciBCLgoKRXN0byBubyBxdWllcmUgZGVjaXIgcXVlIHRvZGEgY29vcGVyYWNpw7NuIGVuY2llcnJlIGVuZ2HDsW8uIFF1aWVyZSBkZWNpciBxdWUgdW5hIHJlbGFjacOzbiBjb29wZXJhdGl2YSBuZWNlc2l0YSBtZWNhbmlzbW9zIHBhcmEgY29ub2NlciBtZWpvciBsYXMgaW50ZW5jaW9uZXMsIGxvcyBpbmNlbnRpdm9zIHkgbG9zIGludGVyZXNlcyBlbiBqdWVnby4gVW5hIGRlbW9jcmFjaWEgbmVjZXNpdGEgZGVzYXJyb2xsYXIgbWVjYW5pc21vcyBxdWUgcmVkdXpjYW4gZXNhIGFzaW1ldHLDrWEuCgotLS0KCiMjIDUuIExhIHJlcHJlc2VudGFjacOzbiBjb21vIHByb2JsZW1hIGRlIGludGVyZXNlcwoKQ3VhbmRvIHVuYSBwZXJzb25hIGVsaWdlIGEgdW4gcmVwcmVzZW50YW50ZSwgZGVsZWdhIGVuIMOpbCB1bmEgY2FwYWNpZGFkIGRlIGFjdHVhciBlbiBzdSBub21icmUuIFBlcm8gZWwgcmVwcmVzZW50YW50ZSB0YW1iacOpbiB0aWVuZSBpbnRlcmVzZXMgcHJvcGlvczogY29uc2VydmFyIHN1IGNhcmdvLCBvYnRlbmVyIGFwb3lvIGVsZWN0b3JhbCwgYXVtZW50YXIgc3UgaW5mbHVlbmNpYSwgcmVzcG9uZGVyIGEgb3JnYW5pemFjaW9uZXMgbyBjdW1wbGlyIGNvbXByb21pc29zIHByZXZpb3MuCgpFc28gbm8gc2lnbmlmaWNhIHF1ZSBhY3TDumUgY29udHJhIHF1aWVuZXMgcmVwcmVzZW50YS4gU2lnbmlmaWNhIHF1ZSBzdXMgaW50ZXJlc2VzIHkgbG9zIGRlIHN1cyByZXByZXNlbnRhZG9zIG5vIHNvbiBpZMOpbnRpY29zIHBvciBkZWZpbmljacOzbi4KCkxhIGNpZW5jaWEgcG9sw610aWNhIGhhIGVzdHVkaWFkbyBlc3RvIGNvbiBsYSB0ZW9yw61hIGRlbCBwcmluY2lwYWwgeSBlbCBhZ2VudGUgeSBjb24gbG9zIHRyYWJham9zIHNvYnJlIHJlcHJlc2VudGFjacOzbiwgY29tbyBlbCBkZSBIYW5uYSBQaXRraW4gKDE5NjcpLCBwb3JxdWUgbGEgZGVsZWdhY2nDs24gZ2VuZXJhIHByb2JsZW1hcyBkZSBpbmZvcm1hY2nDs24sIGluY2VudGl2b3MgeSByZW5kaWNpw7NuIGRlIGN1ZW50YXMuCgpFbCBwcm9ibGVtYSwgZW50b25jZXMsIG5vIGVzIGFmaXJtYXIgcXVlIGVsIHJlcHJlc2VudGFudGUgZW5nYcOxYS4gTGEgcHJlZ3VudGEgZXMgb3RyYToKCj4gwr9Dw7NtbyBzYWJlciBjdcOhbmRvIHF1aWVuIGRpY2UgYWN0dWFyIGVuIG51ZXN0cm8gbm9tYnJlIGNvbnRyaWJ1eWUgYSBjb25zdHJ1aXIgdW5hIHZvbHVudGFkIGNvbcO6biB5IGN1w6FuZG8gc3VzIHByb3Bpb3MgaW5jZW50aXZvcyBlbXBpZXphbiBhIHN1c3RpdHVpcmxhPwoKLS0tCgojIyA2LiBMYSBhZ2VuZGEgdGFtYmnDqW4gZXMgcG9kZXIKClNpIGxhIGF0ZW5jacOzbiBlcyBsaW1pdGFkYSwgZGV0ZXJtaW5hciBxdcOpIHJlY2liZSBhdGVuY2nDs24gdGllbmUgY29uc2VjdWVuY2lhcy4gUXVpZW4gbG9ncmEgcG9uZXIgdW4gcHJvYmxlbWEgZW4gZWwgY2VudHJvIGRlIGxhIGNvbnZlcnNhY2nDs24gcMO6YmxpY2Egb2J0aWVuZSB1bmEgY2FwYWNpZGFkIGRlIGluZmx1ZW5jaWEgaW1wb3J0YW50ZS4KCkxhIGNpZW5jaWEgcG9sw610aWNhIGxvIGNvbm9jZSBkZXNkZSBoYWNlIGTDqWNhZGFzLiBQZXRlciBCYWNocmFjaCB5IE1vcnRvbiBCYXJhdHogaGFibGFyb24gZW4gMTk2MiBkZSBsYSAic2VndW5kYSBjYXJhIGRlbCBwb2RlciI6IGRlY2lkaXIgcXXDqSB0ZW1hcyBlbnRyYW4gZW4gbGEgYWdlbmRhIHkgY3XDoWxlcyBuby4gTG9zIGVzdHVkaW9zIGRlIGFnZW5kYS1zZXR0aW5nIGVuIGNvbXVuaWNhY2nDs24sIGRlc2RlIE1jQ29tYnMgeSBTaGF3ICgxOTcyKSwgbXVlc3RyYW4gcXVlIGxvcyBtZWRpb3MgaW5mbHV5ZW4gbWVub3MgZW4gcXXDqSBwZW5zYW1vcyBxdWUgZW4gc29icmUgcXXDqSBwZW5zYW1vcy4KCkVzdG8gbm8gcmVxdWllcmUgdW5hIGNvbnNwaXJhY2nDs24uIFB1ZWRlIG9jdXJyaXIgbWVkaWFudGUgbWVkaW9zLCBjYW1wYcOxYXMsIHB1YmxpY2lkYWQsIHJlZGVzIHNvY2lhbGVzLCBhbGdvcml0bW9zLCBpbnRlcmVzZXMgZWNvbsOzbWljb3MsIGluY2VudGl2b3MgaW5zdGl0dWNpb25hbGVzIG8gZGluw6FtaWNhcyBkZSBwb2xhcml6YWNpw7NuLiBObyB0b2RvcyBlc29zIG1lY2FuaXNtb3Mgc29uIGlsZWfDrXRpbW9zLiBMbyBxdWUgaW1wb3J0YSBlcyBxdWUgbGEgYXRlbmNpw7NuIHNlIHZ1ZWx2ZSBvYmpldG8gZGUgY29tcGV0ZW5jaWEuCgpDdWFuZG8gbGEgYXRlbmNpw7NuIHDDumJsaWNhIGVzIGNhcHR1cmFkYSBhbnRlcyBkZSBxdWUgdW5hIGNvbXVuaWRhZCBleGFtaW5lIHVuIHByb2JsZW1hIHBvciBzw60gbWlzbWEsIGxhIHZvbHVudGFkIGNvbGVjdGl2YSBwdWVkZSBmb3JtYXJzZSBzb2JyZSB1bmEgYWdlbmRhIHF1ZSBvdHJvcyB5YSBzZWxlY2Npb25hcm9uLiBQb3IgZXNvLCBhbnRlcyBkZSBwcmVndW50YXJub3MgcXXDqSBxdWVyZW1vcywgY29udmllbmUgcHJlZ3VudGFybm9zIHF1w6kgZXN0YW1vcyBtaXJhbmRvLgoKLS0tCgojIyA3LiBEZSBsYSBhdGVuY2nDs24gaW5kaXZpZHVhbCBhIGxhIGNvbGVjdGl2YQoKSW1hZ2luZW1vcyBxdWUgbXVjaGFzIHBlcnNvbmFzIHBvbmVuIHZvbHVudGFyaWFtZW50ZSBzdSBhdGVuY2nDs24gc29icmUgdW4gbWlzbW8gcHJvYmxlbWEuIENhZGEgdW5hIGFwb3J0YSBhbGdvIGRpc3RpbnRvOiBpbmZvcm1hY2nDs24sIGV4cGVyaWVuY2lhLCBjb25vY2ltaWVudG8sIGR1ZGFzLCBvYmplY2lvbmVzLCBwcmVndW50YXMsIG1lbW9yaWEsIGltYWdpbmFjacOzbi4KCk5hZGllIHRpZW5lIGxhIGltYWdlbiBjb21wbGV0YSwgcGVybyBjYWRhIHBlcnNvbmEgcHVlZGUgaWx1bWluYXIgdW5hIHBhcnRlLiBMYSBjb211bmlkYWQgcHVlZGUgZW50b25jZXMgY29uc3RydWlyIHVuYSByZXByZXNlbnRhY2nDs24gZGVsIHByb2JsZW1hIHF1ZSBuaW5nw7puIGluZGl2aWR1byBoYWJyw61hIHByb2R1Y2lkbyBzb2xvLgoKRXNvIG5vIGhhY2UgYXBhcmVjZXIgbGEgdmVyZGFkIGRlIG1hbmVyYSBhdXRvbcOhdGljYS4gRXMgYWxnbyBtw6FzIG1vZGVzdG86IGF1bWVudGEgbGEgY2FudGlkYWQgZGUgcmVhbGlkYWQgcXVlIHVuYSBjb211bmlkYWQgcHVlZGUgbGxlZ2FyIGEgb2JzZXJ2YXIuCgotLS0KCiMjIDguIFF1w6kgZXMsIGVudG9uY2VzLCB1bmEgdm9sdW50YWQgY29sZWN0aXZhCgpVbmEgdm9sdW50YWQgY29sZWN0aXZhIG5vIGFwYXJlY2UgcG9ycXVlIG11Y2hhcyBwZXJzb25hcyB2b3RlbiBsbyBtaXNtbywgbmkgcG9ycXVlIHVuYSBtdWx0aXR1ZCByZXBpdGEgdW5hIG1pc21hIG9waW5pw7NuLiBQdWVkZSBleGlzdGlyIHVuYSBtYXlvcsOtYSBmb3JtYWRhIGNvbiBpbmZvcm1hY2nDs24gaW5jb21wbGV0YSwgYXRlbmNpw7NuIGZyYWdtZW50YWRhIG8gdW5hIGFnZW5kYSBjb25zdHJ1aWRhIGRlIGFudGVtYW5vLiBFc2EgZXMgbGEgInZvbHVudGFkIGRlIHRvZG9zIiBkZSBSb3Vzc2VhdSwgbm8gc3UgInZvbHVudGFkIGdlbmVyYWwiLgoKUG9yIGVzbyBlc3RlIGRvY3VtZW50byBwcm9wb25lIHVuYSBjb25jZXBjacOzbiBtw6FzIGV4aWdlbnRlLiBMYSB2b2x1bnRhZCBjb2xlY3RpdmEgZXMgdW4gcHJvY2VzbzoKCjEuICoqYXRlbmNpw7NuOioqIHVuIHByb2JsZW1hIGVudHJhIGVuIGVsIGNhbXBvIGRlIHZpc2nDs24gY29tw7puOwoyLiAqKm9ic2VydmFjacOzbjoqKiBzZSByZcO6bmUgbG8gcXVlIGNhZGEgdW5vIHZlOwozLiAqKmludGVyY2FtYmlvIGRlIHBlcnNwZWN0aXZhczsqKgo0LiAqKmNvbXByZW5zacOzbjsqKgo1LiAqKmRlbGliZXJhY2nDs247KioKNi4gKipkZWNpc2nDs24geSBhY2Npw7NuIGNvbGVjdGl2YS4qKgoKLS0tCgojIyA5LiBMYSBkZW1vY3JhY2lhIGNvbW8gdW5hIEdlbmtpZGFtYQoKSGF5IHVuYSBtZXTDoWZvcmEgcXVlIGF5dWRhIGEgaW1hZ2luYXJsby4gRW4gKkRyYWdvbiBCYWxsIFoqLCBsYSBHZW5raWRhbWEgcmXDum5lIGxhIGVuZXJnw61hIGRlIG11Y2hhcyBwZXJzb25hcyBwYXJhIHByb2R1Y2lyIHVuYSBmdWVyemEgcXVlIG5pbmd1bmEgcG9kcsOtYSBnZW5lcmFyIHNvbGEuCgpMYSBkZW1vY3JhY2lhIHBvZHLDrWEgaW1hZ2luYXJzZSBjb21vIHVuYSBHZW5raWRhbWEgY29nbml0aXZhLiBDYWRhIGNpdWRhZGFubyBhcG9ydGEgdW5hIHBlcXVlw7FhIGNhbnRpZGFkIGRlIGVuZXJnw61hOiBzdSBhdGVuY2nDs24sIHN1IGV4cGVyaWVuY2lhLCBzdSBjb25vY2ltaWVudG8sIHN1IGNhcGFjaWRhZCBkZSBwcmVndW50YXIsIGRlIGN1ZXN0aW9uYXIgeSBkZSBpbWFnaW5hci4gVW5hIHBlcnNvbmEgaWx1bWluYSB1bmEgcGFydGUgZGVsIHByb2JsZW1hLiBNaWxlcyBwdWVkZW4gaWx1bWluYXIgbXVjaGFzIHBhcnRlcyBhIGxhIHZlei4KCkhheSB1bmEgY29uZGljacOzbjogZXNhIGVuZXJnw61hIGRlYmUgcG9kZXIgZGlyaWdpcnNlIGhhY2lhIGVsIHByb2JsZW1hLCB5IG5vIHNlciBhcHJvcGlhZGEgcG9yIHF1aWVuIGNvbnRyb2xhIGxhIGRpcmVjY2nDs24gZGUgbGEgYXRlbmNpw7NuLgoKTGEgbWV0w6Fmb3JhIG5vIGRlc2NyaWJlIGNpZW50w61maWNhbWVudGUgbGEgZGVtb2NyYWNpYS4gRXhwcmVzYSB1bmEgcHJlZ3VudGE6Cgo+IMK/UXXDqSBwb2Ryw61hIG9jdXJyaXIgc2kgcHVkacOpcmFtb3MgcmV1bmlyIGRlbGliZXJhZGFtZW50ZSBsYSBhdGVuY2nDs24gZGUgbXVjaGFzIHBlcnNvbmFzIHNvYnJlIGFxdWVsbG8gcXVlIHJlYWxtZW50ZSBpbXBvcnRhPwoKLS0tCgojIyAxMC4gRWwgbXVuZG8gdmlydHVhbCBjb21vIHBvc2liaWxpZGFkIHkgY29tbyByaWVzZ28KCkR1cmFudGUgZ3JhbiBwYXJ0ZSBkZSBsYSBoaXN0b3JpYSwgY29vcmRpbmFyIGxhIGF0ZW5jacOzbiBkZSBtaWxsb25lcyBkZSBwZXJzb25hcyBmdWUgZXh0cmVtYWRhbWVudGUgZGlmw61jaWwuIExhcyBzb2NpZWRhZGVzIGRlcGVuZGllcm9uIGRlIHBsYXphcywgcGVyacOzZGljb3MsIHBhcnRpZG9zLCBpbnN0aXR1Y2lvbmVzIHkgbWVkaW9zLgoKRWwgbXVuZG8gZGlnaXRhbCBhYnJlIHVuYSBwb3NpYmlsaWRhZCBudWV2YTogcXVlIG1pbGxvbmVzIGRlIHBlcnNvbmFzIG9ic2VydmVuIHVuIHByb2JsZW1hLCBhcG9ydGVuIGluZm9ybWFjacOzbiwgZm9ybXVsZW4gcHJlZ3VudGFzLCBjb21wYXJlbiBwZXJzcGVjdGl2YXMgeSBwYXJ0aWNpcGVuIGVuIHVuYSBjb252ZXJzYWNpw7NuIGNvbcO6bi4KClBlcm8gbGEgdGVjbm9sb2fDrWEgbm8gbG8gZ2FyYW50aXphLiBFbCBtaXNtbyBlbnRvcm5vIGRpZ2l0YWwgcHVlZGUgZnJhZ21lbnRhciBsYSBhdGVuY2nDs24sIGFtcGxpZmljYXIgZXN0w61tdWxvcyB5IGZhdm9yZWNlciBsYSBjb21wZXRlbmNpYSBwb3IgZWxsYS4gRWwgZGVzYWbDrW8gbm8gZXMgc29sbyBjb25zdHJ1aXIgZXNwYWNpb3MgZG9uZGUgbGFzIHBlcnNvbmFzIHB1ZWRhbiBoYWJsYXIsIHNpbm8gZXNwYWNpb3MgZG9uZGUgcHVlZGFuIHBlbnNhciBqdW50YXMuCgotLS0KCiMjIDExLiBVbmEgaW5mcmFlc3RydWN0dXJhIHBhcmEgcGVuc2FyIGp1bnRvcwoKVW5hIGRlbW9jcmFjaWEgYXVtZW50YWRhIHBvZHLDrWEgdXNhciBlbCBtdW5kbyB2aXJ0dWFsIG5vIHNvbG8gcGFyYSB0cmFuc21pdGlyIGluZm9ybWFjacOzbiBvIHJlY29nZXIgdm90b3MsIHNpbm8gcGFyYSBjb25zdHJ1aXIgcHJvY2Vzb3MgcXVlIHBlcm1pdGFuIGEgdW5hIGNvbXVuaWRhZDoKCi0gaWRlbnRpZmljYXIgcHJvYmxlbWFzOwotIGRlY2lkaXIgY29sZWN0aXZhbWVudGUgcXXDqSBtZXJlY2UgYXRlbmNpw7NuOwotIGluY29ycG9yYXIgcGVyc3BlY3RpdmFzIGRpZmVyZW50ZXM7Ci0gaGFjZXIgdmlzaWJsZXMgbG9zIHB1bnRvcyBjaWVnb3M7Ci0gY29udHJhc3RhciBpbmZvcm1hY2nDs247Ci0gZm9ybXVsYXIgcHJlZ3VudGFzIHkgZXhwbG9yYXIgYWx0ZXJuYXRpdmFzOwotIHJlY29ub2NlciBpbnRlcmVzZXMgZW4gY29uZmxpY3RvOwotIGNvbnN0cnVpciB1bmEgY29tcHJlbnNpw7NuIGNvbXBhcnRpZGEgeSwgZmluYWxtZW50ZSwgZGVjaWRpci4KCkVsIG9iamV0aXZvIG5vIHNlcsOtYSBlbGltaW5hciBlbCBjb25mbGljdG8sIHNpbm8gcXVlIHB1ZWRhIGNvbXByZW5kZXJzZSBhbnRlcyBkZSBjb252ZXJ0aXJzZSBlbiB1bmEgYmF0YWxsYSBwb3IgaW1wb25lciB1bmEgdm9sdW50YWQgc29icmUgb3RyYS4KCk5vIHNlIHBhcnRlIGRlIGNlcm8uIEV4aXN0ZW4gZXhwZXJpZW5jaWFzIGNvbW8gbGFzIGVuY3Vlc3RhcyBkZWxpYmVyYXRpdmFzIGRlIEphbWVzIEZpc2hraW4sIGxhcyBhc2FtYmxlYXMgY2l1ZGFkYW5hcyBzb3J0ZWFkYXMgeSBwbGF0YWZvcm1hcyBjb21vIFBvbC5pcywgdXNhZGEgZW4gcHJvY2Vzb3MgZGUgZGVsaWJlcmFjacOzbiBkaWdpdGFsIGNvbW8gdlRhaXdhbi4gTG9nb0RlbW9jcmFjeSBzZSBwcm9wb25lIGV4cGxvcmFyLCBjb24gc3VzIHByb3BpYXMgaGVycmFtaWVudGFzLCB1biBjYW1pbm8gY2VyY2FubyBhIGVzdGFzIGV4cGVyaWVuY2lhcy4KCi0tLQoKIyMgMTIuIFBlbnNhciBqdW50b3Mgbm8gc2lnbmlmaWNhIHBlbnNhciBpZ3VhbAoKVW5hIHZlcmRhZGVyYSB2b2x1bnRhZCBjb2xlY3RpdmEgbm8gcmVxdWllcmUgdW5hbmltaWRhZC4gUG9kZW1vcyBtaXJhciBqdW50b3MgdW4gcHJvYmxlbWEgeSBzZWd1aXIgZGlzY3JlcGFuZG8sIGNvbXBhcnRpciBpbmZvcm1hY2nDs24geSBtYW50ZW5lciB2YWxvcmVzIGRpc3RpbnRvcywgY29tcHJlbmRlciBhIGZvbmRvIGxhIHBvc2ljacOzbiBkZSBvdHJvIHNpbiBhZG9wdGFyIHN1IGNvbmNsdXNpw7NuLgoKTGEgZGl2ZXJzaWRhZCBlcywgZGUgaGVjaG8sIHVuYSBkZSBsYXMgcmF6b25lcyBwb3IgbGFzIHF1ZSBsYSBhdGVuY2nDs24gY29sZWN0aXZhIHB1ZWRlIHNlciBzdXBlcmlvciBhIGxhIGluZGl2aWR1YWwuIEVsIG9iamV0aXZvIG5vIGVzIHByb2R1Y2lyIHVuYSBzb2xhIG1lbnRlLCBzaW5vIGNvbnN0cnVpciB1bmEgY2FwYWNpZGFkIGNvbGVjdGl2YSBwYXJhIG9ic2VydmFyIG1lam9yLgoKPiBQZW5zYXIganVudG9zIG5vIHNpZ25pZmljYSBsbGVnYXIgc2llbXByZSBhIGxhIG1pc21hIGNvbmNsdXNpw7NuLiBTaWduaWZpY2EgYXVtZW50YXIgbnVlc3RyYSBjYXBhY2lkYWQgcGFyYSBjb21wcmVuZGVyIHBvciBxdcOpIGxsZWdhbW9zIGEgY29uY2x1c2lvbmVzIGRpZmVyZW50ZXMuCgotLS0KCiMjIDEzLiBMYSBwcmVndW50YSBxdWUgYWJyZSBMb2dvRGVtb2NyYWN5CgpCdWVuYSBwYXJ0ZSBkZSBsYXMgaGVycmFtaWVudGFzIGRlIHBhcnRpY2lwYWNpw7NuIGRpZ2l0YWwgc2UgaGEgY29uY2VudHJhZG8gZW4gdW5hIHByZWd1bnRhOgoKPiDCv1F1w6kgcXVpZXJlIGxhIG1heW9yw61hPwoKTG9nb0RlbW9jcmFjeSBwcm9wb25lIGV4cGxvcmFyIHVuYSBwcmVndW50YSBhbnRlcmlvcjoKCj4gwr9RdcOpIG9jdXJyZSBzaSBwcmltZXJvIGNvbnNlZ3VpbW9zIHF1ZSBsYSBzb2NpZWRhZCBwdWVkYSBtaXJhciB5IHBlbnNhciBtZWpvciBhcXVlbGxvIHNvYnJlIGxvIHF1ZSBkZXNwdcOpcyB0ZW5kcsOhIHF1ZSBkZWNpZGlyPwoKRW50cmUgdW5hIGNvc2EgeSBsYSBvdHJhIGhheSB1biBlc3BhY2lvIGVub3JtZTogZWwgZGUgbGEgYXRlbmNpw7NuLCBlbCBjb25vY2ltaWVudG8sIGxhIGRlbGliZXJhY2nDs24sIGxhIGNvbXByZW5zacOzbiB5IGxhIGNvbnN0cnVjY2nDs24gZGUgdW5hIHZvbHVudGFkIGNvbcO6bi4KCi0tLQoKIyMgMTQuIFF1w6kgZXhpc3RlIGhveSB5IHF1w6kgZXMgaGlww7N0ZXNpcwoKSG95IGxhIHBsYXRhZm9ybWEgb2ZyZWNlIGhlcnJhbWllbnRhcyBwYXJhIHRyYWJhamFyIHVuYSBwYXJ0ZSBkZSBlc3RlIHByb2Nlc28sIG5vIGVsIHByb2Nlc28gY29tcGxldG86CgotICoqTGEgQWNhZGVtaWEqKiBlbnRyZWdhIG1hcmNvcyBwYXJhIHBlbnNhci4KLSAqKkxPR09TKiogYXl1ZGEgYSB2ZXIgZG9zIHBvc2ljaW9uZXMgZW4gc3VzIHByb3Bpb3MgdMOpcm1pbm9zIHkgYSBoYWNlciB2aXNpYmxlcyBhY3VlcmRvcywgZGVzYWN1ZXJkb3MgeSBzdXB1ZXN0b3MgY29tcGFydGlkb3MuCi0gKipTT1BISUEqKiBheXVkYSBhIGNvbnRyYXN0YXIgYWZpcm1hY2lvbmVzIGNvbiBldmlkZW5jaWEuCi0gKipFbCBSZXkgRmlsw7Nzb2ZvKiogYWNvbXBhw7FhIGRlIGZvcm1hIHBlcnNvbmFsaXphZGEgbGEgY29tcHJlbnNpw7NuIGRlIGxlY3R1cmEuCgpDYWRhIHVuYSBkZSBlbGxhcyBzZSB1c2EgaG95IGRlIGZvcm1hIGluZGl2aWR1YWwuIFVuYSBhdGVuY2nDs24gY29sZWN0aXZhIHNvYnJlIHVuIG1pc21vIHByb2JsZW1hLCBjb24gbXVjaGFzIHBlcnNvbmFzIGFwb3J0YW5kbyBhIGxhIHZleiwgdG9kYXbDrWEgbm8gZXhpc3RlLiBFcyB1bmEgaGlww7N0ZXNpcy4KClkgZXMgdW5hIGhpcMOzdGVzaXMgYWJpZXJ0YTogbm8gc2FiZW1vcyBzaSB1bmEgaW5mcmFlc3RydWN0dXJhIGRpZ2l0YWwgcHVlZGUgcHJvZHVjaXIgdW5hIGZvcm1hIGRlIHZvbHVudGFkIGNvbGVjdGl2YSBzdXBlcmlvciBhIGxhcyBmb3JtYXMgdHJhZGljaW9uYWxlcyBkZSBjb29yZGluYWNpw7NuIGRlbW9jcsOhdGljYS4gRXNvIGRlYmUgaW52ZXN0aWdhcnNlLiBMbyBxdWUgc8OtIHNhYmVtb3MgZXMgcXVlIGxvcyBzZXJlcyBodW1hbm9zIHRpZW5lbiBjYXBhY2lkYWRlcyBkZSBhdGVuY2nDs24gY29uanVudGEgZSBpbnRlbmNpb25hbGlkYWQgY29tcGFydGlkYSwgcXVlIGxhIGF0ZW5jacOzbiBlcyBsaW1pdGFkYSB5IGRpc3B1dGFkYSBlbiBlbnRvcm5vcyByaWNvcyBlbiBpbmZvcm1hY2nDs24sIHkgcXVlIGxhIGNvb3BlcmFjacOzbiBzZSBzb3N0aWVuZSBvIGZyYWNhc2Egc2Vnw7puIGxvcyBpbmNlbnRpdm9zLCBsYSByZWNpcHJvY2lkYWQgeSBsYXMgY29uZGljaW9uZXMgZGUgaW50ZXJhY2Npw7NuLgoKTGEgcHJlZ3VudGEgZXMgcXXDqSBwb2Ryw61hIG9jdXJyaXIgc2kgZXNhcyBjYXBhY2lkYWRlcyBmdWVyYW4gYXBveWFkYXMgZGVsaWJlcmFkYW1lbnRlIHBvciB1bmEgaW5mcmFlc3RydWN0dXJhIGRpc2XDsWFkYSBwYXJhIG9yaWVudGFyIGxhIGF0ZW5jacOzbiwgYW1wbGlhciBsYXMgcGVyc3BlY3RpdmFzLCBoYWNlciB2aXNpYmxlcyBsb3MgZGVzYWN1ZXJkb3MgeSBmYWNpbGl0YXIgbGEgY29tcHJlbnNpw7NuIGNvbGVjdGl2YS4gTm8gc2FiZW1vcyBoYXN0YSBkw7NuZGUgcHVlZGUgbGxlZ2FyLiBQb3IgZXNvIHZhbGUgbGEgcGVuYSBpbnRlbnRhcmxvLCB5IG1lZGlybG8gY29uIGhvbmVzdGlkYWQuCgotLS0KCiMjIENvbmNsdXNpw7NuCgpVbmEgZGVtb2NyYWNpYSBuZWNlc2l0YSBjaXVkYWRhbm9zIGNhcGFjZXMgZGUgZGVjaWRpci4gUGVybyBhbnRlcyBuZWNlc2l0YSBjaXVkYWRhbm9zIGNhcGFjZXMgZGUgcHJlc3RhciBhdGVuY2nDs24sIHBvcnF1ZSBhcXVlbGxvIHF1ZSBubyB2ZW1vcyBkaWbDrWNpbG1lbnRlIGZvcm1hcsOhIHBhcnRlIGRlIG51ZXN0cmEgdm9sdW50YWQuCgpMYSBwb3RlbmNpYSBkZSB1bmEgY29tdW5pZGFkIGFwYXJlY2UgY3VhbmRvIG11Y2hhcyBwZXJzb25hcyBwdWVkZW4gYXBvcnRhciBzdXMgem9uYXMgZGUgY29ub2NpbWllbnRvLCBzdXMgZXhwZXJpZW5jaWFzIHkgc3VzIHBlcnNwZWN0aXZhcyBwYXJhIGlsdW1pbmFyIGp1bnRhcyB1biBwcm9ibGVtYS4gTm8gcGFyYSBlbGltaW5hciBzdXMgZGlmZXJlbmNpYXMsIHNpbm8gcGFyYSBjb21wcmVuZGVybGFzLiBObyBwYXJhIG9iZWRlY2VyIHVuYSB2b2x1bnRhZCBzdXBlcmlvciwgc2lubyBwYXJhIGNvbnN0cnVpciB1bmEgdm9sdW50YWQgY29tw7puLiBObyBwYXJhIHF1ZSBhbGd1aWVuIHBpZW5zZSBwb3Igbm9zb3Ryb3MsIHNpbm8gcGFyYSBwZW5zYXIganVudG9zIHNpbiBkZWphciBkZSBwZW5zYXIgcG9yIG5vc290cm9zIG1pc21vcy4KClRhbCB2ZXogZXNhIHNlYSB1bmEgZGUgbGFzIHBvc2liaWxpZGFkZXMgdG9kYXbDrWEgYWJpZXJ0YXMgZGUgbGEgZGVtb2NyYWNpYTogcXVlIG1pbGxvbmVzIGRlIGludGVsaWdlbmNpYXMgaW5kaXZpZHVhbGVzIHB1ZWRhbiBjb252ZXJ0aXJzZSwgc2luIGRlamFyIGRlIHNlciBpbmRpdmlkdWFsZXMsIGVuIHVuYSBjYXBhY2lkYWQgY29sZWN0aXZhIHBhcmEgbWlyYXIgbWVqb3IgZWwgbXVuZG8gcXVlIGNvbXBhcnRpbW9zLgoKLS0tCgojIyBDb25leGlvbmVzCgotICoqRWwgbW9kZWxvIGRlIExvZ29EZW1vY3JhY2lhOioqIGVsIGRpc2XDsW8gaW5zdGl0dWNpb25hbCBlbiBxdWUgZXN0YSBpZGVhIGJ1c2NhIGFwb3lhcnNlLgotICoqTGEgaGlww7N0ZXNpcyBkZWwgbml2ZWwgZGUgYXRlbmNpw7NuIHBhcmEgZWwgZGnDoWxvZ286KiogY8OzbW8gbGEgYXRlbmNpw7NuIGNvbmRpY2lvbmEgbGEgY2FsaWRhZCBkZSBsYSBjb252ZXJzYWNpw7NuLgotICoqTGEgaGlww7N0ZXNpcyBkZWwgcmVsYXRvOioqIGPDs21vIGxvcyByZWxhdG9zIGRpcmlnZW4gYXF1ZWxsbyBxdWUgbWlyYW1vcy4KLSAqKkxhIGRpZmVyZW5jaWEgcXVlIGhhY2UgdW5hIGRpZmVyZW5jaWE6KiogcGVyY2liaXIgZXMgc2VsZWNjaW9uYXI7IGxhIGF0ZW5jacOzbiBkZWNpZGUgcXXDqSBkaWZlcmVuY2lhcyBsbGVnYW4gYSBleGlzdGlyIHBhcmEgbm9zb3Ryb3MuCi0gKipJbmNlbnRpdm9zLCBhbnRpLWNhcHR1cmEgeSBlY29ub23DrWEgZGVsIG1vZGVsbzoqKiBjw7NtbyBldml0YXIgcXVlIGxhIGF0ZW5jacOzbiBjb2xlY3RpdmEgc2VhIGFwcm9waWFkYSBwb3IgdW5vcyBwb2Nvcy4KCi0tLQoKIyMgUmVmZXJlbmNpYXMKCi0gUm91c3NlYXUsIEouLUouICgxNzYyKS4gKkR1IGNvbnRyYXQgc29jaWFsKiAoZW4gZXNwYcOxb2w6ICpFbCBjb250cmF0byBzb2NpYWwqKS4KLSBTaW1vbiwgSC4gQS4gKDE5NzEpLiAiRGVzaWduaW5nIE9yZ2FuaXphdGlvbnMgZm9yIGFuIEluZm9ybWF0aW9uLVJpY2ggV29ybGQiLiBFbiBNLiBHcmVlbmJlcmdlciAoZWQuKSwgKkNvbXB1dGVycywgQ29tbXVuaWNhdGlvbnMsIGFuZCB0aGUgUHVibGljIEludGVyZXN0Ki4gSm9obnMgSG9wa2lucyBQcmVzcy4KLSBUb21hc2VsbG8sIE0uICgyMDE0KS4gKkEgTmF0dXJhbCBIaXN0b3J5IG9mIEh1bWFuIFRoaW5raW5nKi4gSGFydmFyZCBVbml2ZXJzaXR5IFByZXNzLgotIFRvbWFzZWxsbywgTS4sIENhcnBlbnRlciwgTS4sIENhbGwsIEouLCBCZWhuZSwgVC4geSBNb2xsLCBILiAoMjAwNSkuICJVbmRlcnN0YW5kaW5nIGFuZCBzaGFyaW5nIGludGVudGlvbnM6IFRoZSBvcmlnaW5zIG9mIGN1bHR1cmFsIGNvZ25pdGlvbiIuICpCZWhhdmlvcmFsIGFuZCBCcmFpbiBTY2llbmNlcyosIDI4KDUpLCA2NzUtNjkxLgotIEF4ZWxyb2QsIFIuICgxOTg0KS4gKlRoZSBFdm9sdXRpb24gb2YgQ29vcGVyYXRpb24qLiBCYXNpYyBCb29rcy4KLSBQaXRraW4sIEguIEYuICgxOTY3KS4gKlRoZSBDb25jZXB0IG9mIFJlcHJlc2VudGF0aW9uKi4gVW5pdmVyc2l0eSBvZiBDYWxpZm9ybmlhIFByZXNzLgotIEJhY2hyYWNoLCBQLiB5IEJhcmF0eiwgTS4gUy4gKDE5NjIpLiAiVHdvIEZhY2VzIG9mIFBvd2VyIi4gKkFtZXJpY2FuIFBvbGl0aWNhbCBTY2llbmNlIFJldmlldyosIDU2KDQpLCA5NDctOTUyLgotIE1jQ29tYnMsIE0uIEUuIHkgU2hhdywgRC4gTC4gKDE5NzIpLiAiVGhlIEFnZW5kYS1TZXR0aW5nIEZ1bmN0aW9uIG9mIE1hc3MgTWVkaWEiLiAqUHVibGljIE9waW5pb24gUXVhcnRlcmx5KiwgMzYoMiksIDE3Ni0xODcuCi0gRmlzaGtpbiwgSi4gUy4gKDIwMDkpLiAqV2hlbiB0aGUgUGVvcGxlIFNwZWFrOiBEZWxpYmVyYXRpdmUgRGVtb2NyYWN5IGFuZCBQdWJsaWMgQ29uc3VsdGF0aW9uKi4gT3hmb3JkIFVuaXZlcnNpdHkgUHJlc3MuCg=="

# ======================= PROGRAMA =======================
import shutil, sys, base64
BACKUP = ".backup_voluntad"
DOC_FILE = 'voluntad-colectiva.md'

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
    path = os.path.join(cdir, DOC_FILE); s0 = open(path, encoding='utf-8').read(); s0 = re.sub(r'\A---[ \t]+\n', '---\n', s0); fm_all, fm, _ = split_fm(s0)   # cabecera con espacio final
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
    print('No se cambio nada. Para aplicar:  python3 instalar_voluntad.py --aplicar')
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
    print('Listo. Copia de seguridad en %s/ (deshacer: python3 instalar_voluntad.py --undo).' % BACKUP)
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

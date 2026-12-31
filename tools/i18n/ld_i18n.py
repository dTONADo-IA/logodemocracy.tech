#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
ld_i18n.py - Motor de traduccion de LogoDemocracy (solo biblioteca estandar de Python).

QUE TRADUCE
  1. La interfaz del sitio (textos de assets/i18n/en/*.json, que son la lista viva de textos en espanol).
  2. Los titulos del arbol de la Academia.
  3. Los documentos de la Academia (pages/academy/content/*.md), bloque por bloque. Solo se vuelve a traducir
     un bloque cuando cambia su texto en espanol, asi que un documento nuevo o editado cuesta poco.

ORDEN: espanol -> ingles (primero) -> el resto de los idiomas (con el ingles como referencia).

ROLES
  Traductor     : un modelo de Groq traduce (glosario + reglas).
  Certificador  : OTRO modelo de la misma cuenta juzga si el sentido se conserva.
  Motor determinista: compuerta de calidad (formato, citas, numeros, nombres, restos de espanol).
  Lo que no pasa se reintenta con la observacion; si sigue fallando queda "en revision" y NO se publica.

COMANDOS (desde la carpeta del proyecto)
  python3 tools/i18n/ld_i18n.py probar           comprueba la llave y los modelos
  python3 tools/i18n/ld_i18n.py diario           lo que corre cada dia: ingles y luego los demas idiomas; se detiene al acabarse la cuota
  python3 tools/i18n/ld_i18n.py traducir en fr   traduce solo esos idiomas (retoma donde quedo)
  python3 tools/i18n/ld_i18n.py seccion pt clio  una sola seccion a un solo idioma, directo del espanol (no espera al ingles). Primero lo que hoy esta en pantalla
  python3 tools/i18n/ld_i18n.py estado           avance por idioma
  python3 tools/i18n/ld_i18n.py revisar fr       muestra lo que quedo en revision humana
  python3 tools/i18n/ld_i18n.py aceptar fr       acepta tal cual lo que quedo en revision (despues de que lo leas)
  python3 tools/i18n/ld_i18n.py activar fr       habilita el idioma en el selector (el modo diario lo hace solo al completar)

LLAVE: solo por variable de entorno  GROQ_API_KEY  (nunca en un archivo).
OPCIONES (variables de entorno, opcionales): LD_MODEL_TRAD (openai/gpt-oss-120b), LD_MODEL_CERT (qwen/qwen3.8-27b), LD_PAUSA (segundos entre llamadas, 4)
"""
import json, os, re, sys, time, unicodedata, urllib.request, urllib.error

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.environ.get('GROQ_BASE_URL', 'https://api.groq.com/openai/v1')
MODEL_TRAD = os.environ.get('LD_MODEL_TRAD', 'openai/gpt-oss-120b')
MODEL_CERT = os.environ.get('LD_MODEL_CERT', 'qwen/qwen3.8-27b')
PAUSA = float(os.environ.get('LD_PAUSA', '4'))
BATCH_CHARS = 2200
MAX_ROUNDS = 3
LANG_NAMES = {'en': 'English', 'fr': 'French', 'pt': 'Portuguese (Brazil-neutral)', 'de': 'German', 'it': 'Italian', 'ru': 'Russian',
              'zh': 'Simplified Chinese', 'ja': 'Japanese', 'hi': 'Hindi', 'ar': 'Arabic', 'sw': 'Swahili', 'zu': 'Zulu'}
NO_TRANSLATE = ['LogoDemocracy', 'Logos', 'Sophia', 'SOPHIA', 'LOGOS', 'Aletheia', 'Mythos', 'Agora', 'VPA', 'Clío', 'Principia', 'Bolaño', 'Bateson']
DAILY_ORDER = ['en', 'fr', 'pt', 'de', 'it', 'ru', 'zh', 'ja', 'hi', 'ar', 'sw', 'zu']

class DailyLimit(Exception): pass

# ---------------- presupuesto de cuota ----------------
# El programa se detiene al llegar a PRESUPUESTO (60 %) de la cuota diaria de tokens de cada modelo,
# para dejar el resto a los usuarios del sitio y a tus pruebas. Cuenta una ventana movil de 24 horas.
PRESUPUESTO = float(os.environ.get('LD_PRESUPUESTO', '0.6'))
LIMITE_DEF = int(os.environ.get('LD_TOKENS_DIA', '200000'))          # si el modelo es desconocido (se corrige solo)
LIMITES_CONOCIDOS = {'gpt-oss-120b': 200000, 'qwen': 500000}         # cuenta gratuita; se corrige solo si Groq informa otro
USO_F = os.path.join(HERE, 'state', 'uso.json')

def _uso(): return jload(USO_F, {'eventos': [], 'limites': {}})

def limite_modelo(model, u=None):
    u = u or _uso()
    if u.get('limites', {}).get(model, 0) >= 20000: return u['limites'][model]      # un numero mas chico no es de tokens por dia: es un aviso mal leido
    for k, v in LIMITES_CONOCIDOS.items():
        if k in model: return v
    return LIMITE_DEF

def usado_24h(model, u=None):
    u = u or _uso(); t0 = time.time() - 86400
    return sum(t for ts, m, t in u.get('eventos', []) if m == model and ts >= t0)

def registrar_uso(model, tokens):
    u = _uso(); t0 = time.time() - 86400
    u['eventos'] = [e for e in u.get('eventos', []) if e[0] >= t0] + [[int(time.time()), model, int(tokens)]]
    jsave(USO_F, u)

def aprender_limite(model, body):
    m = re.search(r'Limit (\d+), Used (\d+)', body or '')
    if m and re.search(r'per day|TPD', body or ''):
        u = _uso(); u.setdefault('limites', {})[model] = int(m.group(1)); jsave(USO_F, u)

def revisar_presupuesto(model):
    u = _uso(); lim = limite_modelo(model, u); usado = usado_24h(model, u)
    if usado >= PRESUPUESTO * lim:
        raise DailyLimit('PRESUPUESTO: modelo %s, usados %d de %d tokens en 24 h (tope %d%%)' % (model, usado, lim, round(PRESUPUESTO * 100)))

# ---------------- utilidades ----------------
def root_dir():
    for r in ('.', 'public'):
        if os.path.exists(os.path.join(r, 'assets', 'css', 'themes.css')): return r
    sys.exit('ERROR: ejecuta esto dentro de la carpeta del proyecto (no encuentro assets/css/themes.css).')

def jload(p, default):
    try:
        with open(p, encoding='utf-8') as f: return json.load(f)
    except Exception: return default

def jsave(p, data):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    tmp = p + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f: json.dump(data, f, ensure_ascii=False, indent=0, sort_keys=True)
    os.replace(tmp, p)

def fold(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')

def words(s): return re.findall(r"[^\W\d_]+", fold(s))

TAG_RE = re.compile(r'<[^>]+>|\{\d+\}')

def protect(text):
    toks = []
    def rep(m):
        toks.append(m.group(0)); return '\u27e6%d\u27e7' % len(toks)
    return TAG_RE.sub(rep, text), toks

def restore(text, toks):
    return re.sub('\u27e6(\\d+)\u27e7', lambda m: toks[int(m.group(1)) - 1] if 0 < int(m.group(1)) <= len(toks) else m.group(0), text)

# ---------------- Groq ----------------
def http(path, payload=None, key=None):
    req = urllib.request.Request(BASE + path, data=json.dumps(payload).encode() if payload is not None else None,
        headers={'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json', 'User-Agent': 'logodemocracy-i18n/1.0'})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read().decode('utf-8'))

def chat(model, system, user, key, json_mode=True):
    payload = {'model': model, 'temperature': 0.2, 'messages': [{'role': 'system', 'content': system}, {'role': 'user', 'content': user}]}
    if json_mode: payload['response_format'] = {'type': 'json_object'}
    if 'gpt-oss' in model: payload['reasoning_effort'] = 'low'
    revisar_presupuesto(model)
    for attempt in range(6):
        try:
            time.sleep(PAUSA)
            out = http('/chat/completions', payload, key)
            try: registrar_uso(model, (out.get('usage') or {}).get('total_tokens') or 0)
            except Exception: pass
            return out['choices'][0]['message']['content']
        except urllib.error.HTTPError as e:
            body = ''
            try: body = e.read().decode('utf-8', 'replace')
            except Exception: pass
            if e.code == 429:
                aprender_limite(model, body)
                m = re.search(r'try again in ([\d.]+)(ms|s|m)', body)
                wait = 15.0
                if m:
                    v = float(m.group(1)); wait = v / 1000 if m.group(2) == 'ms' else v * 60 if m.group(2) == 'm' else v
                ra = e.headers.get('retry-after')
                if ra:
                    try: wait = max(wait, float(ra))
                    except ValueError: pass
                if wait > 600 or re.search(r'per day|TPD|RPD', body):
                    if wait > 120: raise DailyLimit(body[:200])
                print('    (limite de uso: espero %.0f s)' % (wait + 1)); time.sleep(wait + 1); continue
            if e.code in (500, 502, 503, 504): time.sleep(10 * (attempt + 1)); continue
            if e.code in (401, 403): sys.exit('ERROR: Groq rechazo la llave (%d). Revisa GROQ_API_KEY.' % e.code)
            if e.code == 400 and json_mode and 'response_format' in body:
                payload.pop('response_format', None); continue
            sys.exit('ERROR Groq %d: %s' % (e.code, body[:300]))
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            print('    (red: %s; reintento)' % e); time.sleep(10)
    sys.exit('ERROR: Groq no respondio tras varios intentos.')

def normaliza(got, n):
    """Acepta las formas en que el modelo suele devolver el lote y la lleva a {'0': texto, ...}.
    Formas: {'0':..}, {'translations': {..}}, {'translations': [..]}, lista directa, claves desde 1."""
    for _ in range(2):
        if isinstance(got, dict) and len(got) == 1:
            v = next(iter(got.values()))
            if isinstance(v, (dict, list)): got = v
    if isinstance(got, list):
        got = {str(k): v for k, v in enumerate(got)}
    if not isinstance(got, dict): return {}
    keys = set(got)
    if '0' not in keys and str(n) in keys:
        got = {str(int(k) - 1): v for k, v in got.items() if str(k).isdigit()}
    return got

def parse_json(txt):
    txt = txt.strip()
    txt = re.sub(r'^```(?:json)?|```$', '', txt, flags=re.M).strip()
    try: return json.loads(txt)
    except Exception:
        m = re.search(r'\{.*\}', txt, re.S)
        if m:
            try: return json.loads(m.group(0))
            except Exception: pass
    return None

# ---------------- compuerta determinista ----------------
ES_ONLY = ['el', 'los', 'las', 'tu', 'tus', 'una', 'unos', 'unas', 'por', 'que', 'del', 'su', 'sus', 'al', 'más', 'pero', 'cuando', 'donde', 'también', 'sobre']
ES_SHARED = {'en': set(), 'pt': {'por', 'que', 'su', 'sus', 'pero', 'una', 'del', 'al', 'sobre'}, 'it': {'una', 'che', 'del', 'al', 'su', 'per'}, 'fr': set(), 'de': set()}

def gate(src, tr, toks, lang, gloss):
    """devuelve lista de problemas (vacia = pasa)"""
    p = []
    if not tr or not tr.strip(): return ['vacio']
    sv = TAG_RE.sub(' ', src)
    # 1. marcado intacto
    found = TAG_RE.findall(tr)
    if sorted(found) != sorted(toks): p.append('marcado/placeholders alterados (esperado %d etiquetas)' % len(toks))
    if '\u27e6' in tr or '\u27e7' in tr: p.append('quedaron marcas internas sin restaurar')
    tv = TAG_RE.sub(' ', tr)
    # 2. numeros y simbolos
    nums = lambda t: sorted(re.sub(r'\D', '', x) for x in re.findall(r'\d+(?:[.,\u00a0\u202f ]\d+)*', t))
    if nums(sv) != nums(tv):
        if lang not in ('ar', 'hi'): p.append('los numeros cambiaron')
    sym = lambda s: sorted(c for c in s if ord(c) > 0x2190 and not c.isalpha())
    if sym(sv) != sym(tv): p.append('simbolos/emoji distintos')
    # 3. restos de espanol
    tvc = tv
    for _n in NO_TRANSLATE: tvc = tvc.replace(_n, ' ')
    if re.search('[\u00f1\u00bf\u00a1]', tvc): p.append('caracteres solo del espanol (n, \u00bf, \u00a1)')
    toks_ = words(tv)
    shared = ES_SHARED.get(lang, set())
    hits = [w for w in toks_ if w in ES_ONLY and w not in shared and w not in ('que',)] if lang in ('en', 'fr', 'de', 'pt', 'it') else []
    if len(hits) >= 2 or (len(toks_) <= 4 and len(hits) >= 1 and len(words(sv)) > 1):
        p.append('parece quedar texto en espanol: ' + ', '.join(sorted(set(hits))[:4]))
    # 4. no-traduccion de lo largo
    sl = [w for w in words(sv) if len(w) > 2]
    if len(sl) >= 4 and fold(sv).strip() == fold(tv).strip(): p.append('es identico al original')
    # 5. largo (botones y etiquetas cortos)
    ls, lt = len(sv.strip()), len(tv.strip())
    if lang not in ('zh', 'ja'):
        if ls <= 30 and lt > max(ls * 2.3, ls + 16): p.append('muy largo para un boton/etiqueta (%d vs %d)' % (lt, ls))
        elif ls > 30 and lt > ls * 2.4: p.append('mucho mas largo que el original')
        if ls > 30 and lt < ls * 0.3: p.append('mucho mas corto que el original')
    # 6. signos
    if src.count('?') != tr.count('?') and lang not in ('zh', 'ja', 'ar'): p.append('cambio la cantidad de signos de pregunta')
    # 7. glosario y nombres propios
    fs, ft = fold(sv), fold(tv)
    for es_term, target in gloss.items():
        if fold(es_term) in fs and fold(target) not in ft:
            p.append('glosario: "%s" debe aparecer como "%s"' % (es_term, target))
    for name in NO_TRANSLATE:
        if re.search(r'(?<!\w)%s(?!\w)' % re.escape(name), sv) and name not in tv:
            p.append('nombre propio alterado: %s' % name)
    return p

# ---------------- prompts ----------------
def sys_trad(lang, gloss):
    g = '\n'.join('  - "%s" -> "%s"' % (a, b) for a, b in gloss.items()) or '  (ninguno)'
    return ("TRADUCTOR. You translate the user interface of a civic-education website from Spanish into %s.\n"
            "Rules:\n"
            "1. Output ONLY a JSON object: same ids as the input, values = translations.\n"
            "2. Keep every marker like \u27e61\u27e7 exactly as is (they stand for HTML tags); keep them around the same words.\n"
            "3. Do not translate these names: %s.\n"
            "4. Use these fixed terms:\n%s\n"
            "5. Natural, clear, neutral register; same tone as the source. Short UI labels stay short (they must fit a button).\n"
            "6. Keep numbers, symbols and emoji unchanged. Do not add explanations.\n"
            "If an English reference translation is provided it is only to resolve ambiguity; translate from the Spanish.\n"
            "8. If the text is Markdown, keep its syntax exactly (#, -, >, **, numbered lists, tables, line breaks). In reference lists keep author names, titles of works, journals, URLs and DOIs unchanged.") % (LANG_NAMES.get(lang, lang), ', '.join(NO_TRANSLATE), g)

SYS_CERT = ("CERTIFICADOR. You check translations of a website interface. For each item you get the Spanish source, an English reference and a candidate translation.\n"
            "Judge ONLY: (a) meaning preserved, nothing added or dropped, (b) no mistranslation or false friend, (c) fluent and natural for a native reader, (d) same tone. "
            "Do not penalize legitimate stylistic choices.\n"
            "Output ONLY a JSON object: {id: {\"ok\": true|false, \"problem\": \"short reason, empty if ok\"}} for every id.")

def batches(items, size):
    cur, n = [], 0
    for it in items:
        L = len(it[1]) + 40
        if cur and n + L > size: yield cur; cur, n = [], 0
        cur.append(it); n += L
    if cur: yield cur

# ---------------- Markdown (documentos) ----------------
import hashlib
MD_TOK = re.compile(r'`[^`\n]*`|\$\$.+?\$\$|\$[^$\n]+\$|https?://[^\s)\]>]+|<[^>\n]+>|\]\([^)\n]*\)|\{\d+\}')

def protect_md(text):
    toks = []
    def rep(m):
        toks.append(m.group(0)); return '\u27e6%d\u27e7' % len(toks)
    return MD_TOK.sub(rep, text), toks

def split_fm(s):
    m = re.match(r'^---\n(.*?)\n---\n?', s, re.S)
    return (m.group(1), s[m.end():]) if m else ('', s)

def split_blocks(body):
    """[(texto, literal)] - literal=True: se copia tal cual (codigo, listas de referencias, separadores)"""
    lines = body.replace('\r\n', '\n').split('\n')
    blocks, cur, fence = [], [], None
    def flush():
        if cur:
            t = '\n'.join(cur).strip('\n')
            if t.strip(): blocks.append((t, is_literal(t)))
            cur.clear()
    for ln in lines:
        m = re.match(r'^\s*(```+|~~~+)', ln)
        if fence:
            cur.append(ln)
            if m and ln.strip().startswith(fence[:3]) and len(m.group(1)) >= len(fence): flush(); fence = None
            continue
        if m: flush(); fence = m.group(1); cur.append(ln); continue
        if not ln.strip(): flush(); continue
        cur.append(ln)
    flush()
    return blocks

def is_literal(t):
    if re.match(r'^\s*(```|~~~)', t): return True
    if not re.search(r'[^\W\d_]', re.sub(r'`[^`]*`', '', t)): return True          # sin letras
    if re.fullmatch(r'\s*([-*_]\s*){3,}', t): return True
    if re.fullmatch(r'\s*\$\$.*\$\$\s*', t, re.S): return True                     # formula en bloque
    ls = [l for l in t.split('\n') if l.strip()]
    if ls and all(re.match(r'^\s*\d+[.)]\s', l) for l in ls) and all(re.search(r'\(\d{4}[a-z]?\)|doi|https?://|Ley \d|DO ', l) for l in ls): return True  # referencias
    return False

def gate_md(src, tr, toks, lang, gloss):
    p = []
    if not tr or not tr.strip(): return ['vacio']
    if '\u27e6' in tr or '\u27e7' in tr: p.append('quedaron marcas internas')
    for t in set(toks):
        if tr.count(t) < toks.count(t): p.append('se perdio un elemento protegido: ' + t[:30]); break
    sl, tl = src.split('\n'), tr.split('\n')
    if len(sl) != len(tl): p.append('cambio la cantidad de lineas (%d vs %d)' % (len(sl), len(tl)))
    else:
        lead = lambda s: re.match(r'^\s*(#{1,6} |> ?|[-*+] |\d+[.)] |\|)?', s).group(0).strip()
        norm_lead = lambda s: re.sub(r'\d+', 'N', lead(s))
        for a, b in zip(sl, tl):
            if norm_lead(a) != norm_lead(b): p.append('cambio el formato Markdown de una linea'); break
    if src.count('**') != tr.count('**'): p.append('cambiaron las negritas')
    if src.count('|') != tr.count('|'): p.append('cambio una tabla')
    cites = lambda t: sorted(re.findall(r'\[\d+(?:\s*[,\u2013-]\s*\d+)*\]', t))
    if cites(src) != cites(tr): p.append('cambiaron las citas [n]')
    p += gate(src, tr, TAG_RE.findall(src), lang, gloss)
    return p

# ---------------- nucleo de traduccion ----------------
def run_units(lang, key, units, store, status, glossary, save, md=False, label=''):
    """units: [(id, es, ref_en)]. store: id->traduccion. status: id->{'status':'review',...}. False si se acabo la cuota."""
    pending = [(i, e, r) for i, e, r in units if i not in store and status.get(i, {}).get('status') != 'review']
    nrev = sum(1 for i, _e, _r in units if status.get(i, {}).get('status') == 'review')
    print('[%s/%s] %d por traducir (%d hechos, %d en revision)' % (lang, label, len(pending), sum(1 for i, _e, _r in units if i in store), nrev))
    if not pending: return True
    prot, gt = (protect_md, gate_md) if md else (protect, gate)
    for batch in batches([(i, e, r) for i, e, r in pending], BATCH_CHARS):
        todo = {i: {'es': e, 'en': r, 'fb': '', 'last': ''} for i, e, r in batch}
        for rnd in range(MAX_ROUNDS):
            ids = list(todo)
            toks_by = {}; payload = {}
            for n, i in enumerate(ids):
                t, toks = prot(todo[i]['es']); toks_by[str(n)] = (i, toks)
                item = {'es': t}
                if todo[i]['en']: item['en_ref'] = prot(todo[i]['en'])[0]
                if todo[i]['fb']: item['fix_this'] = todo[i]['fb']
                payload[str(n)] = item
            try:
                raw = chat(MODEL_TRAD, sys_trad(lang, glossary), json.dumps(payload, ensure_ascii=False), key)
                got = normaliza(parse_json(raw), len(ids))
                if not any(str(n) in got for n in range(len(ids))):      # nada utilizable: guardar muestra para diagnosticar
                    try:
                        with open(os.path.join(HERE, 'state', 'respuesta_rara.txt'), 'a', encoding='utf-8') as df: df.write('--- %s lote de %d ---\n%s\n' % (lang, len(ids), (raw or '')[:700]))
                    except Exception: pass
                cand = {}
                for n, (i, toks) in toks_by.items():
                    v = got.get(n)
                    if isinstance(v, dict): v = next((v[k] for k in ('translation', 'text', 'output', 'target', 'en', 'es') if isinstance(v.get(k), str) and v.get(k).strip()), None)   # el modelo a veces devuelve {'es': traduccion}
                    if isinstance(v, str): cand[i] = restore(v.strip(), toks)
                fails, passed = {}, {}
                for n, (i, toks) in toks_by.items():
                    if i not in cand: fails[i] = 'no devolvio este texto'; continue
                    probs = gt(todo[i]['es'], cand[i], toks, lang, glossary)
                    if probs: fails[i] = '; '.join(probs)
                    else: passed[i] = cand[i]
                if passed:
                    cp, idx = {}, {}
                    for j, (i, tr) in enumerate(passed.items()):
                        idx[str(j)] = i
                        cp[str(j)] = {'es': todo[i]['es'], 'candidate': tr}
                        if todo[i]['en']: cp[str(j)]['en_ref'] = todo[i]['en']
                    verdict = parse_json(chat(MODEL_CERT, SYS_CERT, json.dumps(cp, ensure_ascii=False), key)) or {}
                    for j, i in idx.items():
                        v = verdict.get(j)
                        if isinstance(v, dict) and v.get('ok') is False:
                            fails[i] = 'certificador: ' + str(v.get('problem', 'sentido no conservado'))[:200]; passed.pop(i)
                if fails:
                    cnt = {}
                    for w in fails.values():
                        for part in w.split('; '): cnt[part.split(':')[0][:70]] = cnt.get(part.split(':')[0][:70], 0) + 1
                    print('   motivos: ' + ' | '.join('%s x%d' % (k, v) for k, v in sorted(cnt.items(), key=lambda x: -x[1])[:3]))
                for i, tr in passed.items():
                    store[i] = tr; status[i] = {'status': 'ok', 'round': rnd + 1}; todo.pop(i, None)
                for i, why in fails.items():
                    todo[i]['fb'] = why; todo[i]['last'] = cand.get(i, '')
                save()
                print('   lote: %d aceptados, %d a reintentar (ronda %d)' % (len(passed), len(fails), rnd + 1))
                if not todo: break
            except DailyLimit as e:
                save()
                if str(e).startswith('PRESUPUESTO'):
                    print('\n*** Llegue al %d%% de la cuota diaria (%s). El resto queda para tus usuarios y tus pruebas. Lo hecho quedo guardado; se retoma manana. ***' % (round(PRESUPUESTO * 100), str(e)[13:]))
                else:
                    print('\n*** Se acabo la cuota diaria de Groq. Lo hecho quedo guardado y se retoma en la proxima corrida. ***')
                return False
        for i, d in todo.items():
            status[i] = {'status': 'review', 'problem': d['fb'], 'candidate': d['last'], 'es': d['es'][:300]}
        save()
    return True

# ---------------- rutas ----------------
def site_roots():
    return [r for r in ('.', 'public') if os.path.exists(os.path.join(r, 'assets', 'css', 'themes.css'))]

def write_all(roots, rel, data_or_text, as_json=True):
    for r in roots:
        p = os.path.join(r, rel)
        if as_json: jsave(p, data_or_text)
        else:
            os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p, 'w', encoding='utf-8') as f: f.write(data_or_text)

def academy_roots(roots):
    return [r for r in roots if os.path.exists(os.path.join(r, 'pages', 'academy', 'data', 'tree.json'))]

def load_tree(roots):
    ar = academy_roots(roots)
    return (jload(os.path.join(ar[0], 'pages', 'academy', 'data', 'tree.json'), []), ar[0]) if ar else ([], None)

def ui_sources(roots, tree=None):
    """namespace -> {texto_es: texto_en ('' si aun no existe)}.
    Origen: catalogo en ingles (assets/i18n/en/*.json) + listas de tools/i18n/fuentes/*.json + titulos del arbol de la Academia."""
    out = {}
    d = os.path.join(roots[0], 'assets', 'i18n', 'en')
    if os.path.isdir(d):
        for f in sorted(os.listdir(d)):
            if f.endswith('.json'): out[f[:-5]] = dict(jload(os.path.join(d, f), {}))
    fd = os.path.join(HERE, 'fuentes')
    if os.path.isdir(fd):
        for f in sorted(os.listdir(fd)):
            if f.endswith('.json'):
                ns = out.setdefault(f[:-5], {})
                for t in jload(os.path.join(fd, f), []): ns.setdefault(t, '')
    if tree:
        ns = out.setdefault('academia', {})
        for t in title_texts(tree): ns.setdefault(t, '')
    ex = jload(os.path.join(HERE, 'excluir.json'), [])      # modulos aun no listos para traducir
    for n in ex: out.pop(n, None)
    return out

def hid(es): return 'd' + hashlib.sha1(es.encode('utf-8')).hexdigest()[:16]

def title_texts(tree):
    out = []
    for e in tree:
        for t in (e.get('title'), e.get('library'), e.get('folder')):
            if t and t not in out and re.search(r'[^\W\d_]', t) and (' ' in t or re.search('[\u00c0-\u00ff]', t)): out.append(t)
    return out

def doc_files(tree, rootd):
    seen, out = set(), []
    for e in tree:
        f = e.get('file')
        if f and f not in seen and os.path.exists(os.path.join(rootd, 'pages', 'academy', 'content', f)): seen.add(f); out.append(f)
    return out

def doc_plan(rootd, f):
    s = open(os.path.join(rootd, 'pages', 'academy', 'content', f), encoding='utf-8').read().lstrip('\ufeff')
    fm, body = split_fm(s)
    m = re.search(r'^title:\s*"?(.*?)"?\s*$', fm, re.M)
    return fm, (m.group(1) if m else ''), split_blocks(body)

def doc_units(rootd, tree, en_store=None):
    units, seen = [], set()
    for f in doc_files(tree, rootd):
        fm, title, blocks = doc_plan(rootd, f)
        items = ([title] if title else []) + [t for t, lit in blocks if not lit]
        for es in items:
            i = hid(es)
            if i in seen: continue
            seen.add(i); units.append((i, es, (en_store or {}).get(i, '') if en_store is not None else ''))
    return units

def publish_docs(lang, store, roots, tree, rootd):
    done = miss = 0; keep = set()
    for f in doc_files(tree, rootd):
        fm, title, blocks = doc_plan(rootd, f)
        out, ok = [], True
        for t, lit in blocks:
            if lit: out.append(store.get(hid(t), t))     # diagramas y ejemplos: traduccion si existe; si no, tal cual
            elif hid(t) in store: out.append(store[hid(t)])
            else: ok = False; break
        if title and hid(title) not in store: ok = False
        if not ok: miss += 1; continue
        newfm = fm
        if title: newfm = re.sub(r'^title:.*$', lambda m: 'title: "%s"' % store[hid(title)].replace('"', "'"), fm, count=1, flags=re.M)
        text = '---\n' + newfm + '\n---\n\n' + '\n\n'.join(out) + '\n'
        write_all(roots, os.path.join('pages', 'academy', 'content-i18n', lang, f), text, as_json=False); keep.add(f); done += 1
    # borra traducciones de documentos que ya no existen
    for r in roots:
        d = os.path.join(r, 'pages', 'academy', 'content-i18n', lang)
        if os.path.isdir(d):
            for fn in os.listdir(d):
                if fn.endswith('.md') and fn not in {x for x in doc_files(tree, rootd)}: os.remove(os.path.join(d, fn))
    print('[%s] documentos publicados: %d completos, %d pendientes.' % (lang, done, miss))
    return miss == 0

# ---------------- flujo ----------------
def translate_lang(lang, key, roots):
    """devuelve (sigue, completo)"""
    if lang not in LANG_NAMES: sys.exit('Idioma no soportado todavia: %s' % lang)
    glossary = jload(os.path.join(HERE, 'glossary.json'), {}).get(lang, {})
    if not glossary: print('  AVISO: no hay glosario para %s; solo se aplican las reglas generales.' % lang)
    state_p = os.path.join(HERE, 'state', lang + '.json'); state = jload(state_p, {})
    complete = True
    tree, rootd = load_tree(roots)
    # 1) interfaz y titulos
    ui = ui_sources(roots, tree)
    for ns, pairs in ui.items():
        out_p = os.path.join('assets', 'i18n', lang, ns + '.json')
        out = jload(os.path.join(roots[0], out_p), {}); st = state.setdefault(ns, {})
        if lang == 'en': units = [(k, k, '') for k in pairs]
        else:
            en_now = jload(os.path.join(roots[0], 'assets', 'i18n', 'en', ns + '.json'), {})
            units = [(k, k, en_now[k]) for k in pairs if en_now.get(k)]
        def save_ui(out=out, out_p=out_p): write_all(roots, out_p, out); jsave(state_p, state)
        ok = run_units(lang, key, units, out, st, glossary, save_ui, label=ns)
        if not ok: return False, False
        complete &= all(k in out for k, _k, _e in units) and len(units) == len(pairs)
    # 2) documentos
    if rootd:
        en_store = jload(os.path.join(HERE, 'state', 'docs-en.json'), {}) if lang != 'en' else None
        units = doc_units(rootd, tree, en_store)
        if lang != 'en': units = [u for u in units if u[2]]            # sin ingles de referencia todavia: se espera
        dstore_p = os.path.join(HERE, 'state', 'docs-%s.json' % lang); dstore = jload(dstore_p, {}); dst = state.setdefault('docs', {})
        def save_d(): jsave(dstore_p, dstore); jsave(state_p, state)
        ok = run_units(lang, key, units, dstore, dst, glossary, save_d, md=True, label='documentos')
        publish_ok = publish_docs(lang, dstore, roots, tree, rootd)
        if not ok: return False, False
        complete &= publish_ok
    complete &= not any(v.get('status') == 'review' for d in state.values() for v in d.values())
    print('[%s] %s' % (lang, 'COMPLETO' if complete else 'incompleto (hay pendientes o textos en revision)'))
    return True, complete

def en_pantalla(ns):
    """Texto junto de las paginas y programas de una seccion: sirve para traducir primero lo que hoy se ve."""
    import glob
    src = ''
    for pat in ('assets/js/%s*.js', 'pages/%s*.html', 'logodemocracy-api/src/services/%s/*.js', 'logodemocracy-api/src/routes/%s*.js'):
        for f in glob.glob(pat % ns):
            with open(f, encoding='utf-8') as fh: src += fh.read().replace("\\'", "'").replace('\\"', '"') + '\n'
    src = re.sub(r'\s+', ' ', src)
    def vivo(t):
        ps = [x.strip() for x in re.split(r'\{\d+\}|<[^>]+>', t)]; ps = [x for x in ps if len(x) > 3] or [t]
        return all(x in src for x in ps)
    return vivo

def cmd_seccion(lang, ns, key, roots):
    if lang not in LANG_NAMES or lang == 'en': sys.exit('Idioma no soportado aqui: %s' % lang)
    pairs = ui_sources(roots).get(ns)
    if not pairs: sys.exit('No conozco la seccion %s' % ns)
    glossary = jload(os.path.join(HERE, 'glossary.json'), {}).get(lang, {})
    out_p = os.path.join('assets', 'i18n', lang, ns + '.json'); out = jload(os.path.join(roots[0], out_p), {})
    state_p = os.path.join(HERE, 'state', '%s-%s.json' % (lang, ns)); st = jload(state_p, {}); vivo = en_pantalla(ns)
    units = sorted([(k, k, pairs[k] or '') for k in pairs], key=lambda u: not vivo(u[0])); n = sum(1 for u in units if vivo(u[0]))
    def save(): write_all(roots, out_p, out); jsave(state_p, st)
    ok = run_units(lang, key, units, out, st, glossary, save, label=ns); save()
    print('RESUMEN %s/%s: %d de %d textos en pantalla, %d de %d en total, %d en revision. %s' % (lang, ns, sum(1 for u in units[:n] if u[0] in out), n, sum(1 for u in units if u[0] in out), len(units), sum(1 for v in st.values() if v.get('status') == 'review'), 'COMPLETO' if ok else 'SIGUE'))

def cmd_estado(roots):
    tree, rootd = load_tree(roots); ui = ui_sources(roots, tree); n_ui = sum(len(v) for v in ui.values())
    n_doc = len(doc_units(rootd, tree)) if rootd else 0
    print('Textos de interfaz: %d   Bloques de documentos: %d   Documentos: %d' % (n_ui, n_doc, len(doc_files(tree, rootd)) if rootd else 0))
    ready = jload(os.path.join(roots[0], 'assets', 'i18n', 'ready.json'), {}).get('ready', [])
    for lang in DAILY_ORDER:
        ok_ui = sum(len([k for k in ui[ns] if k in jload(os.path.join(roots[0], 'assets', 'i18n', lang, ns + '.json'), {})]) for ns in ui)
        ds = jload(os.path.join(HERE, 'state', 'docs-%s.json' % lang), {})
        st = jload(os.path.join(HERE, 'state', lang + '.json'), {})
        rev = sum(1 for d in st.values() for v in d.values() if v.get('status') == 'review')
        print('  %-3s interfaz %4d/%d   documentos %4d/%d   revision %d   %s' % (lang, ok_ui, n_ui, len(ds), n_doc, rev, 'ACTIVO' if (lang in ready or lang in ('es', 'en')) else ''))

def cmd_revisar(lang):
    st = jload(os.path.join(HERE, 'state', lang + '.json'), {}); c = 0
    for ns, d in st.items():
        for k, v in d.items():
            if v.get('status') == 'review':
                c += 1
                print('[%s] ES : %s\n     %s: %s\n     ! %s\n' % (ns, v.get('es', k)[:300], lang.upper(), v.get('candidate', '(sin candidato)')[:300], v.get('problem', '')))
    print('%d en revision.' % c)

def cmd_aceptar(lang, roots):
    sp = os.path.join(HERE, 'state', lang + '.json'); st = jload(sp, {}); n = 0
    tree, rootd = load_tree(roots)
    for ns, d in st.items():
        if ns == 'docs':
            dp = os.path.join(HERE, 'state', 'docs-%s.json' % lang); store = jload(dp, {})
            for k, v in d.items():
                if v.get('status') == 'review' and v.get('candidate'): store[k] = v['candidate']; v['status'] = 'ok'; v['manual'] = True; n += 1
            jsave(dp, store)
            if rootd: publish_docs(lang, store, roots, tree, rootd)
        else:
            rel = os.path.join('assets', 'i18n', lang, ns + '.json') if not (lang == 'en') else os.path.join('assets', 'i18n', 'en', ns + '.json')
            out = jload(os.path.join(roots[0], rel), {})
            for k, v in d.items():
                if v.get('status') == 'review' and v.get('candidate'): out[k] = v['candidate']; v['status'] = 'ok'; v['manual'] = True; n += 1
            write_all(roots, rel, out)
    jsave(sp, st); print('%d aceptados manualmente.' % n)

def cmd_activar(lang, roots):
    if lang not in LANG_NAMES: sys.exit('Idioma desconocido: %s' % lang)
    if lang == 'en': print('en ya esta activo.'); return
    rel = os.path.join('assets', 'i18n', 'ready.json'); ready = jload(os.path.join(roots[0], rel), {}).get('ready', [])
    if not os.path.isdir(os.path.join(roots[0], 'assets', 'i18n', lang)): sys.exit('Aun no hay traducciones de %s.' % lang)
    if lang in ready: print('%s ya estaba activo.' % lang); return
    ready.append(lang); write_all(roots, rel, {'ready': sorted(ready)})
    print('%s activado en el selector (assets/i18n/ready.json).' % lang)

def cmd_probar(key):
    out = http('/models', None, key)
    ids = sorted(m['id'] for m in out.get('data', []))
    print('Llave valida. Modelos disponibles (%d):' % len(ids))
    for i in ids: print('  ', i)
    for name, m in (('traductor', MODEL_TRAD), ('certificador', MODEL_CERT)):
        print('%s: %s -> %s' % (name, m, 'OK' if m in ids else 'NO ESTA DISPONIBLE: elige otro con LD_MODEL_%s=...' % ('TRAD' if name == 'traductor' else 'CERT')))
    if MODEL_TRAD == MODEL_CERT: print('AVISO: traductor y certificador son el mismo modelo; conviene que sean distintos.')

def main():
    a = sys.argv[1:]
    if not a or a[0] in ('-h', '--help', 'ayuda'): print(__doc__); return
    roots = site_roots()
    if not roots: sys.exit('ERROR: ejecuta esto dentro de la carpeta del proyecto (no encuentro assets/css/themes.css).')
    cmd = a[0]
    if cmd == 'estado': return cmd_estado(roots)
    if cmd == 'uso':
        u = _uso()
        for mo in (MODEL_TRAD, MODEL_CERT):
            lim = limite_modelo(mo, u); us = usado_24h(mo, u)
            print('%s: %d de %d tokens en 24 h (%d%%); tope %d%% = %d' % (mo, us, lim, round(100 * us / lim), round(PRESUPUESTO * 100), int(PRESUPUESTO * lim)))
        return
    if cmd == 'revisar': return cmd_revisar(a[1])
    if cmd == 'aceptar': return cmd_aceptar(a[1], roots)
    if cmd == 'activar': return cmd_activar(a[1], roots)
    key = os.environ.get('GROQ_API_KEY', '').strip()
    if not key: sys.exit('Falta la variable GROQ_API_KEY.')
    if cmd == 'probar': return cmd_probar(key)
    if cmd == 'seccion': return cmd_seccion(a[1], a[2], key, roots)
    if cmd in ('traducir', 'diario'):
        langs = a[1:] if cmd == 'traducir' and a[1:] else DAILY_ORDER
        for l in langs:
            sigue, completo = translate_lang(l, key, roots)
            if completo and cmd == 'diario' and l != 'en': cmd_activar(l, roots)
            if not sigue: break
        return
    sys.exit('Comando desconocido: ' + cmd)

if __name__ == '__main__':
    main()

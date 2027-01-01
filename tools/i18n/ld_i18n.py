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
  python3 tools/i18n/ld_i18n.py pendiente        lo que falta: primero Logos, Sophia, Principia y Aletheia en todos los idiomas; despues los documentos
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
DAILY_ORDER = ['en', 'fr', 'de', 'pt', 'it', 'ja', 'ru', 'zh', 'hi', 'ar', 'sw', 'zu']
MODULOS = ['logos', 'sophia', 'principia', 'aletheia']      # las protesis cognitivas con textos largos pendientes: van antes que los documentos

class DailyLimit(Exception): pass

# ---------------- presupuesto de cuota ----------------
# El programa se detiene al llegar a PRESUPUESTO (60 %) de la cuota diaria de tokens de cada modelo,
# para dejar el resto a los usuarios del sitio y a tus pruebas. Cuenta una ventana movil de 24 horas.
PRESUPUESTO = float(os.environ.get('LD_PRESUPUESTO', '0.6'))
LIMITE_DEF = int(os.environ.get('LD_TOKENS_DIA', '200000'))          # si el modelo es desconocido (se corrige solo)
LIMITES_CONOCIDOS = {'gpt-oss-120b': 200000, 'qwen': 200000}         # cuenta gratuita; se corrige solo si Groq informa otro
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
    ts_a, otros = (u.get('ajeno') or {}).get(model, [0, 0])                          # lo que gastaron el sitio y los examenes, segun Groq
    return sum(t for ts, m, t in u.get('eventos', []) if m == model and ts >= t0) + (otros if ts_a >= t0 else 0)

def registrar_uso(model, tokens):
    u = _uso(); t0 = time.time() - 86400
    u['eventos'] = [e for e in u.get('eventos', []) if e[0] >= t0] + [[int(time.time()), model, int(tokens)]]
    jsave(USO_F, u)

def aprender_limite(model, body):
    m = re.search(r'Limit (\d+), Used (\d+)', body or '')
    if m and re.search(r'per day|TPD', body or ''):
        u = _uso(); lim, us = int(m.group(1)), int(m.group(2))
        if lim < 20000: return
        u.setdefault('limites', {})[model] = lim; u.setdefault('ajeno', {}).pop(model, None)
        u['ajeno'][model] = [int(time.time()), max(0, us - usado_24h(model, u))]; jsave(USO_F, u)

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
                if wait > 600 or re.search(r'per day|TPD|RPD', body):          # es la cuota del dia: seguir de a poco le quitaria a quienes usan el sitio
                    u = _uso(); lim = limite_modelo(model, u); otros = (u.get('ajeno') or {}).get(model, [0, 0])[1]; tot = usado_24h(model, u)
                    raise DailyLimit('%s: %d de %d fichas en 24 h; %d las uso este traductor y %d el sitio u otras pruebas' % (model, tot, lim, tot - otros, otros))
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
            k, v = next(iter(got.items()))
            if isinstance(v, (dict, list)) and not str(k).isdigit(): got = v          # {'0': {...}} es un lote de un solo texto, no un envoltorio
    if isinstance(got, list):
        got = {str(k): v for k, v in enumerate(got)}
    if not isinstance(got, dict): return {}
    keys = set(got)
    if '0' not in keys and str(n) in keys:
        got = {str(int(k) - 1): v for k, v in got.items() if str(k).isdigit()}
    return got

def parse_json(txt):
    txt = (txt or '').strip()
    txt = re.sub(r'^```(?:json)?|```$', '', txt, flags=re.M).strip()
    try: return json.loads(txt)
    except Exception:
        m = re.search(r'\{.*\}', txt, re.S)
        if m:
            try: return json.loads(m.group(0))
            except Exception: pass
    # respuesta cortada a la mitad: se rescatan los textos que alcanzaron a llegar completos
    got = {}
    for k, v in re.findall(r'"(\d+)"\s*:\s*("(?:[^"\\]|\\.)*")(?=\s*[,}])', txt):
        try: got[k] = json.loads(v)
        except Exception: pass
    return got or None

# ---------------- compuerta determinista ----------------
ES_ONLY = ['el', 'los', 'las', 'tu', 'tus', 'una', 'unos', 'unas', 'por', 'que', 'del', 'su', 'sus', 'al', 'más', 'pero', 'cuando', 'donde', 'también', 'sobre']
ES_SHARED = {'en': set(), 'pt': {'por', 'que', 'su', 'sus', 'pero', 'una', 'del', 'al', 'sobre'}, 'it': {'una', 'che', 'del', 'al', 'su', 'per'}, 'fr': set(), 'de': set()}

# Palabras corrientes del espanol que no existen en portugues con ese sentido. Se buscan sin tildes.
ES_EN_PT = {'muy', 'pero', 'con', 'sin', 'ley', 'leyes', 'otro', 'otros', 'otra', 'otras', 'hacer', 'puedes', 'tienes', 'dinero', 'gobierno', 'pregunta', 'preguntas', 'quien', 'ciudad', 'hay', 'nadie', 'entonces', 'aqui', 'usted', 'este'} - {'aqui', 'este', 'sin'}
# Nombre propio de dos o mas palabras (Los Lagos, Diego Ibanez): puede quedar igual en cualquier idioma.
_MAY = r"[A-Z\u00c1\u00c9\u00cd\u00d3\u00da\u00d1][^\W\d_]+"
NOMBRE_RE = re.compile(_MAY + r"(?:\s+(?:(?:de|del|la|las|los|el)\s+){0,2}" + _MAY + r")+")

def sin_nombres(sv, tv):
    for n in sorted(set(NOMBRE_RE.findall(sv)), key=len, reverse=True):
        tv = tv.replace(n, ' ')
    return tv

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
    sym = lambda s: sorted(c for c in s if ord(c) > 0x2190 and unicodedata.category(c)[0] == 'S')
    if sym(sv) != sym(tv): p.append('simbolos/emoji distintos')
    # 3. restos de espanol
    tvc = tv
    for _n in NO_TRANSLATE: tvc = tvc.replace(_n, ' ')
    tvc = sin_nombres(sv, tvc)
    if lang == 'pt': tvc = re.sub(r'(?<=[^\W\d_])[-\u2011]l[ao]s?(?!\w)', ' ', tvc)          # revisa-las, ve-los: es portugues
    if re.search('[\u00f1\u00bf\u00a1]', tvc): p.append('caracteres solo del espanol (n, \u00bf, \u00a1)')
    toks_ = words(tvc)
    shared = ES_SHARED.get(lang, set())
    hits = [w for w in toks_ if w in ES_ONLY and w not in shared and w not in ('que',)] if lang in ('en', 'fr', 'de', 'pt', 'it') else []
    if lang == 'pt': hits += [w for w in toks_ if w in ES_EN_PT]
    if len(hits) >= 2 or (len(toks_) <= 4 and len(hits) >= 1 and len(words(sv)) > 1):
        p.append('parece quedar texto en espanol: ' + ', '.join(sorted(set(hits))[:4]))
    # 4. no-traduccion de lo largo
    sl = [w for w in words(sv) if len(w) > 2]
    # Entre espanol y portugues una frase puede cambiar solo en una tilde (tramite, tramite con circunflejo): eso ya es traducir.
    # Una lista de nombres tambien puede quedar igual. Lo identico se objeta cuando le quedan palabras corrientes del espanol.
    if len(sl) >= 4 and sv.strip() == tv.strip():
        corrientes = [w for w in re.findall(r"[^\W\d_]{4,}", tvc) if w[0].islower()]
        if hits or (corrientes and lang not in ('pt', 'it')) or len(corrientes) >= 3: p.append('es identico al original')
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
NOTAS = {'pt': ("Portuguese notes: Brazilian spelling. Address the reader as \"voc\u00ea\", never \"tu\". Beware of false friends: presunto (es) -> suposto; todav\u00eda -> ainda; "
                "largo -> longo; apellido -> sobrenome; oficina -> escrit\u00f3rio; sitio (web) -> site; acta -> ata; demanda (court) -> a\u00e7\u00e3o judicial; pieza (of evidence or puzzle) -> pe\u00e7a. "
                "Keep all Portuguese accents. The Spanish \u00f1, \u00bf and \u00a1 never appear.\n")}

def sys_trad(lang, gloss):
    g = '\n'.join('  - "%s" -> "%s"' % (a, b) for a, b in gloss.items()) or '  (ninguno)'
    return ("TRADUCTOR. You translate the user interface of a civic-education website from Spanish into %s.\n"
            "Rules:\n"
            "1. Output ONLY a JSON object: same ids as the input, each value is a plain string with the translation. Never return the input object, never skip an id.\n"
            "2. Keep every marker like \u27e61\u27e7 exactly as is (they stand for HTML tags); keep them around the same words.\n"
            "3. Do not translate these names: %s.\n"
            "4. Use these fixed terms:\n%s\n"
            "5. Natural, clear, neutral register; same tone as the source. Short UI labels stay short (they must fit a button).\n"
            "6. Keep numbers, symbols and emoji unchanged. Do not add explanations.\n"
            "7. If an item is an object, translate only its \"es\". \"en_ref\" is an English reference to resolve ambiguity. \"previous\" is your earlier translation and \"objection\" is what a reviewer said about it: "
            "fix it if the reviewer is right; if the reviewer is wrong, return \"previous\" unchanged.\n"
            "8. If the text is Markdown, keep its syntax exactly (#, -, >, **, numbered lists, tables, line breaks). In reference lists keep author names, titles of works, journals, URLs and DOIs unchanged.\n" + NOTAS.get(lang, '')) % (LANG_NAMES.get(lang, lang), ', '.join(NO_TRANSLATE), g)

SYS_CERT = ("CERTIFICADOR. You check translations of a website interface into %s. For each item you get the Spanish source (es) and a candidate.\n"
            "Report ONLY real errors: wrong meaning, something important dropped or added, words left in Spanish, or a grammar or spelling mistake. "
            "Another good way to say the same is NOT an error. If you are not sure, it is ok.\n"
            "Every error needs proof, or it will be ignored:\n"
            "- \"wrong\": the exact words copied from the candidate that are wrong (for something dropped, leave it empty)\n"
            "- \"fix\": the words, in the target language, that should replace them\n"
            "- \"source\": the exact Spanish words they translate, copied from es\n"
            "- \"kind\": \"meaning\", \"dropped\", \"spanish\" or \"grammar\"\n"
            "Output ONLY a JSON object with every id: {\"0\": {\"ok\": true}, \"1\": {\"ok\": false, \"kind\": \"...\", \"wrong\": \"...\", \"fix\": \"...\", \"source\": \"...\"}}")

# ---------------- la objecion se comprueba ----------------
# El revisor tambien se equivoca. Su objecion vale solo si muestra el error: palabras que de verdad estan en la traduccion y con que cambiarlas.
def vocabulario(lang, store):
    """cuantas veces aparece cada palabra en lo ya traducido a este idioma: decide las discusiones de tildes."""
    import glob, collections
    c = collections.Counter()
    for f in glob.glob(os.path.join('assets', 'i18n', lang, '*.json')):
        for v in (jload(f, {}) or {}).values():
            if isinstance(v, str): c.update(re.findall(r"[^\W\d_]+", TAG_RE.sub(' ', v).lower()))
    return c

def _hay(frag, texto): return bool(re.search(r'(?<!\w)' + re.escape(frag) + r'(?!\w)', texto))

def objecion(v, es, cand, voc):
    """None: esta bien. ('sin_prueba', '') o ('desmentida', '') : no se le hace caso. ('cierta', texto, cambio o None)"""
    if v.get('ok') is not False: return None
    t = lambda k: str(v.get(k) or '').strip()
    kind, mal, bien, origen = t('kind').lower(), t('wrong'), t('fix'), t('source')
    if kind == 'dropped':
        limpio = re.sub(r'\s+', ' ', TAG_RE.sub(' ', es))
        if len(origen) < 4 or fold(origen) not in fold(limpio) or (bien and _hay(bien, cand)): return ('sin_prueba', '')
        return ('cierta', 'dropped "%s"' % origen[:120], None)
    if not mal or not bien or mal == bien or not _hay(mal, cand): return ('sin_prueba', '')
    if TAG_RE.search(mal + bien): return ('sin_prueba', '')
    if fold(mal) == fold(bien):                                       # solo cambia una tilde o una mayuscula
        a, b = re.findall(r"[^\W\d_]+", mal.lower()), re.findall(r"[^\W\d_]+", bien.lower())
        dif = [(x, y) for x, y in zip(a, b) if x != y]
        if not dif: return ('desmentida', '')
        if any(voc.get(x, 0) >= max(3, 3 * voc.get(y, 0)) for x, y in dif): return ('desmentida', '')   # la forma objetada es la usual
    cambio = re.sub(r'(?<!\w)' + re.escape(mal) + r'(?!\w)', lambda m: bien, cand) if kind in ('grammar', 'spanish') and len(bien) <= 3 * len(mal) + 12 else None
    return ('cierta', '"%s" should be "%s"%s' % (mal[:120], bien[:120], ' (source: "%s")' % origen[:120] if origen else ''), cambio)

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
def pedir_traduccion(lang, key, glossary, todo, ids, prot, nivel=0):
    """Traduce los textos pedidos. Si el modelo se salta algunos, los vuelve a pedir en grupos mas chicos: no es culpa de la traduccion."""
    toks_by, payload = {}, {}
    for n, i in enumerate(ids):
        d = todo[i]; t, toks = prot(d['es']); toks_by[str(n)] = (i, toks)
        item = {'es': t}
        if d['en']: item['en_ref'] = prot(d['en'])[0]
        if d['fb'] and d['last']: item['previous'] = prot(d['last'])[0] if prot(d['last'])[1] == toks else ''; item['objection'] = d['fb']
        payload[str(n)] = t if len(item) == 1 else item          # texto simple: con objetos, el modelo a veces devuelve la pregunta
    raw = chat(MODEL_TRAD, sys_trad(lang, glossary), json.dumps(payload, ensure_ascii=False), key)
    got = normaliza(parse_json(raw), len(ids)); cand = {}
    for n, (i, toks) in toks_by.items():
        v = got.get(n)
        if isinstance(v, dict): v = next((v[k] for k in ('translation', 'text', 'output', 'target', lang, 'es') if isinstance(v.get(k), str) and v.get(k).strip()), None)
        if isinstance(v, str) and v.strip():
            v = restore(v.strip(), toks)
            if len(words(todo[i]['es'])) >= 6 and v == todo[i]['es'].strip() and isinstance(payload[n], dict): continue      # devolvio la pregunta
            cand[i] = v
    faltan = [i for i in ids if i not in cand]
    if faltan and nivel < 4:
        if nivel == 0: print('   Groq se salto %d textos: los pido de nuevo en grupos mas chicos' % len(faltan))
        mitad = (len(faltan) + 1) // 2 if len(faltan) == len(ids) else len(faltan)
        for parte in (faltan[:mitad], faltan[mitad:]):
            if parte and (len(parte) < len(ids) or len(ids) == 1 and nivel < 2): cand.update(pedir_traduccion(lang, key, glossary, todo, parte, prot, nivel + 1))
    return cand

def pedir_revision(lang, key, todo, cand, ids, voc):
    """{id: objecion comprobada}. Lo que el revisor no contesta o rechaza sin prueba se pregunta una sola vez mas."""
    res, falta = {}, list(ids)
    for vuelta in range(2):
        if not falta: break
        cp = {str(j): {'es': todo[i]['es'], 'candidate': cand[i]} for j, i in enumerate(falta)}
        verdict = normaliza(parse_json(chat(MODEL_CERT, SYS_CERT % LANG_NAMES.get(lang, lang), json.dumps(cp, ensure_ascii=False), key)), len(falta) + 1)
        otra = []
        for j, i in enumerate(falta):
            v = verdict.get(str(j))
            if not isinstance(v, dict): otra.append(i); res[i] = ('sin_respuesta', ''); continue
            res[i] = objecion(v, todo[i]['es'], cand[i], voc)
            if res[i] and res[i][0] == 'sin_prueba': otra.append(i)
        falta = otra
    return res

def run_units(lang, key, units, store, status, glossary, save, md=False, label=''):
    """units: [(id, es, ref_en)]. store: id->traduccion. status: id->{'status':'review',...}. False si se acabo la cuota."""
    en_rev = lambda i: status.get(i, {}).get('status') == 'review'
    vieja = lambda i: en_rev(i) and not status[i].get('v')           # la rechazo el revisor anterior, que no daba pruebas: merece otra oportunidad
    pending = [(i, e, r) for i, e, r in units if i not in store and (not en_rev(i) or vieja(i))]
    ids_u = {i for i, _e, _r in units}; total = len(units); hechos = lambda: sum(1 for i in ids_u if i in store)
    print('[%s/%s] %d por traducir (%d hechos, %d en revision)' % (lang, label, len(pending), hechos(), sum(1 for i in ids_u if en_rev(i) and i not in store and not vieja(i))))
    if not pending: return True
    prot, gt = (protect_md, gate_md) if md else (protect, gate)
    lotes = list(batches(pending, BATCH_CHARS)); voc = vocabulario(lang, store); cuenta = {'primera': 0, 'arreglo': 0, 'mantenida': 0, 'descartada': 0}
    for nl, batch in enumerate(lotes):
        todo = {i: {'es': e, 'en': r, 'fb': '', 'last': '', 'cert': False, 'lista': status[i].get('candidate', '') if vieja(i) else ''} for i, e, r in batch}
        for rnd in range(MAX_ROUNDS):
            ids = list(todo)
            try:
                cand = {i: todo[i]['lista'] for i in ids if rnd == 0 and todo[i]['lista'] and not gt(todo[i]['es'], todo[i]['lista'], prot(todo[i]['es'])[1], lang, glossary)}   # ya traducida: solo falta una revision justa
                resto = [i for i in ids if i not in cand]
                if resto: cand.update(pedir_traduccion(lang, key, glossary, todo, resto, prot))
                fails, passed, porver, motivo = {}, {}, [], {}
                def falla(i, fb, corto): fails[i] = fb; motivo[corto] = motivo.get(corto, 0) + 1
                for i in ids:
                    if i not in cand: falla(i, '', 'Groq no lo devolvio'); continue
                    probs = gt(todo[i]['es'], cand[i], prot(todo[i]['es'])[1], lang, glossary)
                    if probs: todo[i]['cert'] = False; falla(i, '; '.join(probs), probs[0].split(':')[0][:60])
                    elif todo[i]['cert'] and cand[i] == todo[i]['last']: passed[i] = 'mantenida'      # vio la objecion y la sostuvo: dos lecturas contra una
                    else: porver.append(i)
                for i, o in (pedir_revision(lang, key, todo, cand, porver, voc) if porver else {}).items():
                    if o is None: passed[i] = 'primera' if rnd == 0 else 'arreglo'; continue
                    if o[0] != 'cierta': passed[i] = 'descartada'; continue
                    if o[2] and o[2] != cand[i] and not gt(todo[i]['es'], o[2], prot(todo[i]['es'])[1], lang, glossary):
                        cand[i] = o[2]; passed[i] = 'arreglo'; continue                               # un error chico y demostrado se corrige en el acto
                    todo[i]['cert'] = True; falla(i, o[1], 'el revisor mostro un error')
                for i, como in passed.items():
                    store[i] = cand[i]; status[i] = {'status': 'ok', 'round': rnd + 1}; cuenta[como] += 1
                    if como in ('mantenida', 'descartada'): status[i]['duda'] = todo[i]['fb'] or 'objecion sin prueba'
                    voc.update(re.findall(r"[^\W\d_]+", TAG_RE.sub(' ', cand[i]).lower())); todo.pop(i, None)
                for i, why in fails.items():
                    todo[i]['fb'] = why; todo[i]['last'] = cand.get(i, '')
                save()
                van = hechos()
                print('   grupo %d de %d%s: %d listos%s. Van %d de %d (%d%%)' % (nl + 1, len(lotes), ', intento %d' % (rnd + 1) if rnd else '', len(passed),
                      ', %d por corregir (%s)' % (len(fails), '; '.join('%s: %d' % (k, v) for k, v in sorted(motivo.items(), key=lambda x: -x[1])[:2])) if fails else '', van, total, van * 100 // max(1, total)))
                if not todo: break
            except DailyLimit as e:
                save()
                if str(e).startswith('PRESUPUESTO'):
                    print('\n*** Llegué al %d%% de la cuota diaria (%s). El resto queda para tus usuarios y tus pruebas. Lo hecho quedó guardado; se retoma mañana. ***' % (round(PRESUPUESTO * 100), str(e)[13:]))
                else:
                    print('\n*** Se acabó la cuota diaria de Groq (%s). Lo hecho quedó guardado. Se va liberando de a poco durante 24 horas: retómalo mañana. ***' % str(e))
                return False
        for i, d in todo.items():
            status[i] = {'status': 'review', 'v': 2, 'problem': d['fb'] or 'Groq no lo devolvio', 'candidate': d['last'], 'es': d['es'][:300]}
        save()
    print('   Aceptados al primer intento: %d. Corregidos: %d. Objeciones del revisor sin prueba o que no se sostuvieron: %d' % (cuenta['primera'], cuenta['arreglo'], cuenta['descartada'] + cuenta['mantenida']))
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
    return ok

def cmd_pendiente(key, roots):
    """Primero las herramientas en todos los idiomas; despues los documentos. Se detiene al acabarse la cuota y retoma donde quedo."""
    for ns in MODULOS:
        for l in DAILY_ORDER[1:]:
            if not cmd_seccion(l, ns, key, roots): return
    for l in DAILY_ORDER:
        sigue, completo = translate_lang(l, key, roots)
        if completo and l != 'en': cmd_activar(l, roots)
        if not sigue: return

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
    if cmd == 'pendiente': return cmd_pendiente(key, roots)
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

# -*- coding: utf-8 -*-
"""Pruebas del traductor sin red ni cuota: el modelo es simulado. python3 tools/i18n/prueba_ld_i18n.py"""
import io, json, os, sys, tempfile, contextlib, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ld_i18n as L

def corre(textos, traductor, revisor, status=None, store=None):
    """traductor(id, item) y revisor(es, candidata) -> respuesta de cada texto; o devuelven una cadena cruda con todo=True."""
    llamadas = {'t': 0, 'c': 0, 'sistema': ''}; store = {} if store is None else store; status = {} if status is None else status
    def chat(model, system, user, key, json_mode=True):
        d = json.loads(user)
        if model == L.MODEL_TRAD:
            llamadas['t'] += 1; r = traductor(d)
            return r if isinstance(r, str) else json.dumps(r, ensure_ascii=False)
        llamadas['c'] += 1; llamadas['sistema'] = system
        r = revisor(d); return r if isinstance(r, str) else json.dumps(r, ensure_ascii=False)
    viejo, L.chat = L.chat, chat; sal = io.StringIO(); aqui = os.getcwd(); tmp = tempfile.mkdtemp(); os.chdir(tmp)
    try:
        with contextlib.redirect_stdout(sal): fin = L.run_units('pt', 'x', [(t, t, '') for t in textos], store, status, {}, lambda: None, label='clio')
    finally: L.chat = viejo; os.chdir(aqui)
    return store, status, llamadas, sal.getvalue(), fin
es = lambda x: x['es'] if isinstance(x, dict) else x
bien = lambda d: {k: {'ok': True} for k in d}

class Revisor(unittest.TestCase):
    def test_sabe_a_que_idioma_se_traduce(self):
        _, _, ll, _, _ = corre(['Pero'], lambda d: {'0': 'Mas'}, bien); self.assertIn('Portuguese', ll['sistema'])
    def test_rechazo_sin_prueba_no_bota_el_grupo(self):
        T = ['La fecha', 'Por eso', 'Sigue con']; P = {'La fecha': 'A data', 'Por eso': 'Por isso', 'Sigue con': 'Continue com'}
        s, st, ll, _, _ = corre(T, lambda d: {k: P[es(v)] for k, v in d.items()}, lambda d: {k: {'ok': False, 'problem': 'Language mismatch'} for k in d})
        self.assertEqual(s, P); self.assertEqual((ll['t'], ll['c']), (1, 2)); self.assertEqual(st['Por eso']['duda'], 'objecion sin prueba')
    def test_el_acento_falso_de_como_se_desmiente(self):
        voc = {'como': 63}; o = L.objecion({'ok': False, 'kind': 'grammar', 'wrong': 'Como', 'fix': 'Cômo', 'source': 'Cómo'}, 'Cómo leerla', 'Como lê-la', voc); self.assertEqual(o[0], 'desmentida')
    def test_una_tilde_que_si_falta_se_corrige_sin_volver_a_traducir(self):
        s, _, ll, _, _ = corre(['Habría un problema aquí'], lambda d: {'0': 'Haveria um problema aqui, tambem'}, lambda d: {'0': {'ok': False, 'kind': 'grammar', 'wrong': 'tambem', 'fix': 'também', 'source': 'aquí'}})
        self.assertEqual(s['Habría un problema aquí'], 'Haveria um problema aqui, também'); self.assertEqual(ll['t'], 1)
    def test_un_error_de_sentido_demostrado_vuelve_al_traductor(self):
        t = 'La persona no recibió el pago del Estado'
        def trad(d): return {'0': 'A pessoa não recebeu o pagamento do Estado' if isinstance(d['0'], dict) and 'recebeu o' in d['0']['objection'] else 'A pessoa recebeu o pagamento do Estado'}
        def rev(d): return {'0': {'ok': True} if 'não' in d['0']['candidate'] else {'ok': False, 'kind': 'meaning', 'wrong': 'recebeu o', 'fix': 'não recebeu o', 'source': 'no recibió'}}
        s, _, ll, sal, _ = corre([t], trad, rev); self.assertIn('não recebeu', s[t]); self.assertEqual(ll['t'], 2); self.assertIn('el revisor mostro un error', sal)
    def test_algo_omitido_de_verdad_no_pasa(self):
        o = L.objecion({'ok': False, 'kind': 'dropped', 'wrong': '', 'fix': '', 'source': 'antes de compartir'}, 'Abre la fuente antes de compartir', 'Abra a fonte', {}); self.assertEqual(o[0], 'cierta')
        o = L.objecion({'ok': False, 'kind': 'dropped', 'source': 'nunca escrito'}, 'Abre la fuente', 'Abra a fonte', {}); self.assertEqual(o[0], 'sin_prueba')
    def test_gusto_del_revisor_el_traductor_puede_sostener_la_suya(self):
        t = 'Conviene mirar más de una'; s, st, ll, _, _ = corre([t], lambda d: {'0': 'Convém olhar mais de uma'}, lambda d: {'0': {'ok': False, 'kind': 'meaning', 'wrong': 'Convém', 'fix': 'É aconselhável', 'source': 'Conviene'}})
        self.assertEqual(s[t], 'Convém olhar mais de uma'); self.assertEqual((ll['t'], ll['c']), (2, 1)); self.assertIn('aconselh', st[t]['duda'])
    def test_no_corrige_dentro_de_otra_palabra(self):
        self.assertEqual(L.objecion({'ok': False, 'kind': 'grammar', 'wrong': 'com', 'fix': 'como', 'source': 'x'}, 'x', 'O começo', {})[0], 'sin_prueba')

class Traductor(unittest.TestCase):
    T = ['Texto número uno', 'Texto número dos', 'Texto número tres', 'Texto número cuatro']
    def test_texto_simple_al_modelo(self):
        vistos = []; corre(['La fecha'], lambda d: (vistos.append(d), {'0': 'A data'})[1], bien); self.assertEqual(vistos[0], {'0': 'La fecha'})
    def test_grupo_no_devuelto_se_pide_en_partes(self):
        def trad(d): return 'no puedo' if len(d) > 2 else {k: es(v).replace('Texto', 'Um texto') for k, v in d.items()}
        s, _, ll, sal, _ = corre(self.T, trad, bien); self.assertEqual(len(s), 4); self.assertEqual(ll['t'], 3); self.assertIn('mas chicos', sal)
    def test_respuesta_cortada_se_aprovecha(self):
        g = L.parse_json('{"0": "A data", "1": "Por \\"isso\\"", "2": "Contin'); self.assertEqual(g, {'0': 'A data', '1': 'Por "isso"'})
    def test_nunca_se_queda_dando_vueltas(self):
        s, st, ll, _, fin = corre(['La fecha'], lambda d: 'nada', bien); self.assertEqual(s, {}); self.assertLessEqual(ll['t'], 9); self.assertEqual(st['La fecha']['v'], 2); self.assertTrue(fin)
    def test_los_mal_rechazados_antes_solo_se_revisan(self):
        st = {'La fecha': {'status': 'review', 'candidate': 'A data', 'problem': 'certificador: Language mismatch'}}
        s, st, ll, _, _ = corre(['La fecha'], lambda d: {}, bien, st); self.assertEqual(s, {'La fecha': 'A data'}); self.assertEqual((ll['t'], ll['c']), (0, 1))
        st = {'La fecha': {'status': 'review', 'v': 2, 'candidate': 'A data'}}; _, _, ll, _, _ = corre(['La fecha'], lambda d: {}, bien, st); self.assertEqual(ll['t'], 0)

class Compuerta(unittest.TestCase):
    g = staticmethod(lambda a, b: L.gate(a, b, L.TAG_RE.findall(a), 'pt', {}))
    def test_pasa_lo_que_esta_bien(self):
        for a, b in [('Pista 8 de 16. Segundo trámite en el Senado', 'Pista 8 de 16. Segundo trâmite no Senado'), ('A favor: {0}', 'A favor: {0}'), ('Volver a revisarlas', 'Revisá-las de novo'), ('Integrantes: Daniella Cicardini, Juan Antonio Coloma, Diego Ibáñez', 'Integrantes: Daniella Cicardini, Juan Antonio Coloma, Diego Ibáñez'), ('Las compras de Los Lagos y Las Condes', 'As compras de Los Lagos e Las Condes')]: self.assertEqual(self.g(a, b), [], b)
    def test_frena_lo_que_esta_mal(self):
        for a, b in [('Mira quién gana dinero con la ley', 'Olhe quem ganha dinero com a ley'), ('Subió 12 % en 2025', 'Subiu 21 % em 2025'), ('El niño que nació', 'O niño que nasceu'), ('Abre <b>la fuente</b>', 'Abra a fonte'), ('¿Quién lo dijo?', 'Quem disse'), ('Clío te pasa las piezas', 'Clio te passa as peças'), ('las personas que viven cerca del canal', 'las personas que viven cerca del canal')]: self.assertTrue(self.g(a, b), b)

class Cuota(unittest.TestCase):
    def setUp(self): self.v = L.USO_F; L.USO_F = os.path.join(tempfile.mkdtemp(), 's', 'uso.json')
    def tearDown(self): L.USO_F = self.v
    def test_cuenta_lo_que_gasto_el_sitio(self):
        L.registrar_uso('m', 50000); L.aprender_limite('m', 'on tokens per day (TPD): Limit 200000, Used 199000, Requested 2000')
        self.assertEqual(L.usado_24h('m'), 199000); self.assertRaises(L.DailyLimit, L.revisar_presupuesto, 'm')
        L.aprender_limite('m', 'on requests per day (RPD): Limit 100, Used 100'); self.assertEqual(L.limite_modelo('m'), 200000)
    def test_con_la_cuota_del_dia_no_insiste(self):
        import urllib.error
        n = []
        def http(*a, **k): n.append(1); raise urllib.error.HTTPError('u', 429, 'x', {}, io.BytesIO(b'Rate limit reached on tokens per day (TPD): Limit 200000, Used 199900, Requested 900. Please try again in 16s'))
        v, p, L.http, L.PAUSA = L.http, L.PAUSA, http, 0
        try: self.assertRaises(L.DailyLimit, L.chat, 'm', 's', 'u', 'k')
        finally: L.http, L.PAUSA = v, p
        self.assertEqual(len(n), 1)

if __name__ == '__main__': unittest.main()

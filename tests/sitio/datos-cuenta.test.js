// Lo que una persona guarda en un navegador compartido no pasa a la cuenta siguiente, y vuelve cuando ella entra.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..', '..'), leer = p => fs.readFileSync(path.join(RAIZ, p), 'utf8'), codigo = leer('assets/js/platform/datosCuenta.js');
function caja() { const m = new Map(); return { m, get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); } }; }
const equipo = () => ({ l: caja(), s: caja() });
// Abre una página del equipo. entrar() y salir() hacen lo mismo que IdentityProvider.
function abrir(e, url = '/pages/sophia.html') {
  const oyentes = {}, p = { recargas: 0 };
  const w = { localStorage: e.l, sessionStorage: e.s, location: { pathname: url, reload: () => { p.recargas++; } }, setTimeout: f => { f(); return 1; }, clearTimeout() {}, addEventListener: (n, f) => { oyentes[n] = f; }, encodeURIComponent, JSON, Object, String };
  w.window = w; vm.runInNewContext(codigo, w); p.w = w;
  p.entrar = id => { e.l.setItem('platform_token', 't-' + id); e.l.setItem('platform_user', JSON.stringify({ id })); w.LDDatosCuenta.cambio(); };
  p.salir = () => { e.l.removeItem('platform_token'); e.l.removeItem('platform_user'); w.LDDatosCuenta.cambio(); };
  p.otraPestana = () => oyentes.storage({ key: 'platform_token' });
  return p;
}
const DATOS = { 'ld_principia_v1': '{"xp":5}', 'ld-insignias': '{"a":"2026-12-01"}', 'ld-lectura-pendientes': '[{"cid":"1"}]', 'ld-ac-r:doc': 'mi idea', 'clio.cuaderno.7': '{"n":1}', 'ld-pq-ultima': '{"x":1}', 'platform_session_id': 'sid-ana' };

test('otra cuenta no ve ni envía lo de la anterior, y al volver cada una encuentra lo suyo', () => {
  const e = equipo(); let p = abrir(e); p.entrar('ana'); for (const k in DATOS) e.l.setItem(k, DATOS[k]); e.s.setItem('clio-guia', 'g'); e.l.setItem('ld-lang', 'en');
  p.salir(); assert.equal(p.recargas, 1, 'al salir se recarga');
  e.l.setItem('ld_principia_v1', '{"xp":6}'); // lo que un módulo alcanza a guardar mientras se recarga sigue siendo de Ana
  p = abrir(e); for (const k in DATOS) assert.equal(e.l.getItem(k), null, k); assert.equal(e.s.getItem('clio-guia'), null); assert.equal(e.l.getItem('ld-lang'), 'en');
  p.entrar('beto'); for (const k in DATOS) assert.equal(e.l.getItem(k), null, k);
  e.l.setItem('ld_principia_v1', '{"xp":1}'); p.salir(); p = abrir(e); p.entrar('ana'); p = abrir(e);
  assert.equal(e.l.getItem('ld_principia_v1'), '{"xp":6}'); for (const k in DATOS) if (k !== 'ld_principia_v1') assert.equal(e.l.getItem(k), DATOS[k], k);
  p.salir(); p = abrir(e); p.entrar('beto'); assert.equal(e.l.getItem('ld_principia_v1'), '{"xp":1}');
});
test('quien empieza sin cuenta y luego entra se lleva lo suyo sin recargar', () => {
  const e = equipo(), p = abrir(e); e.l.setItem('ld-pq-ultima', 'x'); e.s.setItem('clio-guia', 'mia');
  p.entrar('ana'); assert.equal(p.recargas, 0); assert.equal(e.l.getItem('ld-pq-ultima'), 'x'); assert.equal(e.s.getItem('clio-guia'), 'mia');
  p.salir(); abrir(e); assert.equal(e.l.getItem('ld-pq-ultima'), null);
});
test('si la cuenta ya tenía datos aquí, los conserva y lo hecho sin cuenta no se pierde', () => {
  const e = equipo(); let p = abrir(e); p.entrar('ana'); e.l.setItem('ld-pq-ultima', 'de ana'); e.l.setItem('ld-insignias', '{"a":"1"}'); e.l.setItem('ld-lectura-pendientes', '[{"cid":"1"}]'); e.s.setItem('clio-guia', 'vieja');
  p.salir(); p = abrir(e); e.l.setItem('ld-pq-ultima', 'sin cuenta'); e.l.setItem('ld-insignias', '{"b":"2"}'); e.l.setItem('ld-lectura-pendientes', '[{"cid":"2"}]'); e.s.setItem('clio-guia', 'nueva');
  p.entrar('ana'); assert.equal(e.l.getItem('ld-pq-ultima'), 'de ana'); assert.deepEqual(JSON.parse(e.l.getItem('ld-insignias')), { b: '2', a: '1' });
  assert.equal(JSON.parse(e.l.getItem('ld-lectura-pendientes')).length, 2); assert.equal(e.s.getItem('clio-guia'), 'nueva', 'lo que se está haciendo en la pestaña manda');
  p.salir(); abrir(e); assert.equal(e.l.getItem('ld-pq-ultima'), 'sin cuenta'); assert.equal(e.l.getItem('ld-insignias'), null);
});
test('la primera vez, lo que ya había queda en la cuenta abierta', () => {
  const e = equipo(); e.l.setItem('platform_token', 't'); e.l.setItem('platform_user', '{"_id":"ana"}'); e.l.setItem('ld_principia_v1', 'x');
  const p = abrir(e); assert.equal(e.l.getItem('ld_principia_v1'), 'x'); p.salir(); abrir(e); assert.equal(e.l.getItem('ld_principia_v1'), null);
});
test('las páginas con el avance en memoria se recargan también al entrar, y las otras pestañas se enteran', () => {
  const e = equipo(), a = abrir(e, '/pages/principia.html'); a.entrar('ana'); assert.equal(a.recargas, 1);
  const b = abrir(e), c = abrir(e); b.salir(); c.otraPestana(); assert.equal(c.recargas, 1);
});
test('todas las páginas lo cargan antes que cualquier módulo', () => {
  for (const f of ['index.html', ...fs.readdirSync(path.join(RAIZ, 'pages')).filter(x => /\.html$/.test(x) && x !== 'academy-intro.html').map(x => 'pages/' + x)]) {
    const s = [...leer(f).matchAll(/<script[^>]*src="([^"]+)"/g)].map(m => m[1]); assert.match(s[0] || '', /platform\/datosCuenta\.js/, f);
  }
});
test('toda casilla que use el sitio está declarada: personal, propia del equipo o ya separada', () => {
  const lista = n => vm.runInNewContext(codigo.match(new RegExp('var ' + n + ' = (\\[[^\\]]*\\])'))[1]);
  const equipoYOtras = ['platform_token', 'platform_user', 'platform_preferences', 'ld-dueno', 'ld-de:', 'ld-lang', 'ld-theme', 'ld-ac', 'ld-lector', 'ld-sidebar', 'ld-md-nav', 'ld-lr-mode', 'ld-sr-mode', 'ld-modulos', 'ld-espera-v1', 'clio-rapida-libre', 'clio-pais', 'ld-logos-recorrido', 'ld-lr-turno:', 'ld-aviso-', 'clio-guardadas', 'clio-guardada-']; // el autoguardado de Clío lleva su propio dueño
  const sabidas = [...lista('LOCAL'), ...lista('PESTANA'), ...equipoYOtras], faltan = [];
  const js = d => fs.readdirSync(path.join(RAIZ, d), { withFileTypes: true }).flatMap(x => x.isDirectory() ? js(d + '/' + x.name) : /\.js$/.test(x.name) && !/backup|v1\.1\.0/.test(x.name) ? [d + '/' + x.name] : []);
  for (const f of js('assets/js')) { const s = leer(f); if (!/(local|session)Storage/.test(s)) continue;
    const ks = [...s.matchAll(/(?:(?:Storage\.(?:get|set|remove)Item|lsGet|lsSet|leer|escribir)\(|\b(?:KEY|NB_KEY|CLAVE|LIBRE|LS|LS_[A-Z]+|GUARDADO|INDICE|DATO|LS_KEY|SESSION_STORAGE_KEY)\s*[=:]\s*)["']([^"']+)["']/g)].map(m => m[1]);
    for (const k of ks) if (!sabidas.some(p => p === k || /[:.\-]$/.test(p) && k.startsWith(p))) faltan.push(f + ': ' + k); }
  assert.deepEqual([...new Set(faltan)], []);
});

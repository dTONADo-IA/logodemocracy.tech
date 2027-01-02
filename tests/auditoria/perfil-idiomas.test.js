// El perfil de Rey Filósofo se redacta en el servidor, en español y con datos adentro.
// Aquí se generan todas sus frases y se exige que el traductor real las reconozca completas.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { inyectar, inyectarPaquete } = require('./_dobles');
const RAIZ = path.join(__dirname, '../..');
const RF = path.join(RAIZ, 'logodemocracy-api/src/services/rf');
const H = require(path.join(RF, 'hypothesisEngine'));
const leer = p => fs.readFileSync(path.join(RAIZ, p), 'utf8');
const dic = l => ({ ...JSON.parse(leer(`assets/i18n/${l}/common.json`)), ...JSON.parse(leer(`assets/i18n/${l}/rey-filosofo.json`)) });

// Traductor real, sin navegador. Con «mudo», cada traducción deja solo los datos: lo que quede escrito es español sin traducir.
async function traductor(lang, mudo) {
  const d = dic(lang);
  if (mudo) for (const k of Object.keys(d)) d[k] = (k.match(/\{\d+\}/g) || []).join(' ') || '·';
  const nada = () => null, el = () => ({ nodeType: 1, tagName: 'DIV', childNodes: [], children: [], style: {}, classList: { add: nada, remove: nada, toggle: nada }, getAttribute: nada, setAttribute: nada, appendChild: nada, addEventListener: nada, closest: nada, querySelectorAll: () => [], querySelector: nada });
  const doc = Object.assign(el(), { body: el(), head: el(), documentElement: el(), title: '', readyState: 'complete', createElement: el, dispatchEvent: nada, getElementById: nada,
    querySelector: s => /ld-i18n/.test(s) ? { getAttribute: () => 'todo' } : null });
  const w = { document: doc, location: { search: '' }, navigator: { language: 'es' }, localStorage: { getItem: nada, setItem: nada }, setTimeout, console, Intl, URLSearchParams, CustomEvent: function () {}, addEventListener: nada,
    fetch: async u => ({ ok: true, json: async () => /ready/.test(u) ? JSON.parse(leer('assets/i18n/ready.json')) : d }) };
  w.window = w; vm.runInNewContext(leer('assets/js/i18n.js'), w);
  await new Promise(r => setTimeout(r, 20));
  assert.ok(await w.LDI18N.setLang(lang), lang);
  return w.LDI18N.t;
}
const frases = (() => { // la misma función que usa la pantalla
  const m = leer('assets/js/rey-filosofo-hipotesis.js').match(/function frases\(texto\) \{[\s\S]*?\n  \}/)[0];
  const f = vm.runInNewContext(`const esc = s => s; ${m}; frases`);
  return t => f(t).slice(6, -7).split('</span> <span>');
})();

let n = 0;
const ev = (kind, observation, context, x) => ({ id: 'e' + (++n), kind, observation: observation || {}, context: context || {}, createdAt: new Date(Date.UTC(2026, 0, 1 + n)), ...x });
const micro = (testId, counts) => ev('microtest_resultado', { testId, counts });
function charla(tipo, nivel, veredicto, doc) {
  const c = { episodeId: 'x' + (++n), documentId: doc, documentTitle: doc };
  return [ev('tutor_interaccion', { mode: 'apoyo' }, c, { help_level: nivel, help_type: tipo }), ev('tutor_reformulacion', { verdict: veredicto, texto: '9' }, c)];
}
function casos() {
  const D = H.DIMENSIONS, L = [], TIPOS = Object.keys(D.entrada_al_contenido.indicadores);
  for (const t of Object.keys(H.TESTS)) {
    const ks = Object.keys(D[H.TESTS[t].dimension].indicadores);
    for (const k of ks) L.push([micro(t, { [k]: 3 })]);
    L.push([micro(t, { [ks[0]]: 1, [ks[3]]: 1 })], [micro(t, Object.fromEntries(ks.map(k => [k, 1])))]);
  }
  for (const t of TIPOS) for (const veces of [1, 3]) L.push([micro('brujula', { ejemplo: 3 }), ...Array.from({ length: veces }, () => charla(t, 2, 'logrado', '7')).flat()]);
  for (const nivel of [0, 1, 2, 3]) L.push(charla(null, nivel, 'logrado', '7'), charla(null, nivel, 'no_logrado', '7'));
  const mb = micro('brujula', { ejemplo: 1 }), duda = ev('cuestionamiento', { hypothesisKey: 'forma:entrada_al_contenido', motivo: '5. 6' });
  L.push([mb, duda], [mb, duda, micro('brujula', { ejemplo: 1 })]);
  const M = require(path.join(RF, 'mathHypothesis')), ej = (cap, o) => ev('matematica_ejercicio', { cap, ok: true, intentos: 1, pistas: 0, ...o });
  for (const c of M.CAPS) L.push([ev('matematica_diagnostico', { intentos: [{ cap: c.id, ok: true }] }), ej('numeros', { pistas: 1 }), ej('numeros', { pistas: 3 }), ej('potencias', { ok: false }), ej('lenguaje', { pistas: 5 })], [ej(c.id)]);
  L.push([ev('matematica_diagnostico', { intentos: [{ cap: 'numeros', ok: false }] })]);
  const comp = i => ev('parecido_comparacion', { a: '1', b: '2', nivel_intuicion: i }), form = (i, q) => ev('parecido_formulacion', { a: '1', b: '2', nivel: i, preguntas: q });
  for (const i of [0, 1, 2, 3]) { L.push([comp(i)]); for (const j of [0, 1, 2, 3]) for (const q of [0, 1, 2]) L.push([comp(i), form(j, q)], [form(j, q)]); }
  const ses = o => ev('lectura_sesion', { fuente: 'g', obraId: String(++n), titulo: '8', formato: 'texto', ...o }), ref = s => ev('lectura_reflexion', { fuente: 'g', obraId: '1', titulo: '8', seccion: s, texto: '9' });
  for (const minutos of [0, 1, 5, 12, 30]) for (const x of [{}, { terminado: true }, { avance: 40 }]) L.push([ses({ minutos, ...x })], [1, 2, 3].map(() => ses({ minutos, ...x })), [ses({ minutos, ...x }), ses({ minutos, ...x }), ses({ formato: 'ilustrado' }), ses({ formato: 'ilustrado' }), ref('4')]);
  L.push([1, 2, 3].map(() => ses({ formato: 'ilustrado' })), [ses({ formato: 'ilustrado' }), ref()]);
  for (const mode of ['pregunta', 'pista', 'apoyo', 'seguimiento', 'explicacion', 'otro']) for (const doc of [null, '7']) L.push([ev('tutor_interaccion', { mode }, { documentTitle: doc })]);
  for (const verdict of ['logrado', 'parcial', 'no_logrado', 'x']) for (const doc of [null, '7']) L.push([ev('tutor_reformulacion', { verdict }, { documentTitle: doc })]);
  L.push([ev('cuestionamiento_retirado')], [ev('matematica_autoexplicacion')], [ev('otra')], [ev('curiosidad_historia', { etapa: 'contar' })], ['contar', 'significar', 'crisis'].map(etapa => ev('curiosidad_historia', { etapa })), [ev('matematica_diagnostico', { intentos: M.CAPS.map(c => ({ cap: c.id, ok: true })) })]);
  return L;
}
function textos() {
  inyectarPaquete('mongoose', {});
  inyectar('logodemocracy-api/src/models/LearningEvidence', {});
  const { describe } = require(path.join(RF, 'evidenceRecorder')), T = new Set();
  for (const c of casos()) {
    for (const h of H.build(c).hipotesis) for (const t of [h.titulo, h.zona_nombre, h.afirmacion, ...h.porque]) if (t) T.add(t);
    const Z = require(path.join(RF, 'zona')), R = H.build(c), r = Z.retrato(R, H.DIMENSIONS.entrada_al_contenido.indicadores), d = Z.desafio(R, Date.UTC(2030, 0, 1));
    for (const t of [...r.frases, ...r.habilidades.flatMap(h => [h.nombre, h.estado, h.texto, h.boton]), ...(d ? [d.titulo, d.texto, d.boton] : [])]) if (t) T.add(t);
    for (const e of c) T.add(describe(e));
  }
  for (const z of Object.values(H.ZONES)) T.add(z.nombre).add(z.texto);
  return [...T];
}

test('el traductor reconoce completa cada frase que redacta el servidor', async () => {
  const t = await traductor('en', true), T = textos(), malas = new Set();
  assert.ok(T.length > 250, String(T.length));
  for (const x of T) for (const f of frases(x)) {
    const queda = t(f, f).replace(/\band\b|[A-Z][a-z]{2} \d+, \d{4}/g, '');
    if (/[a-záéíóúñ]/i.test(queda)) malas.add(f + '  →  ' + queda);
  }
  assert.deepEqual([...malas], []);
});

test('corta en frases sin partir lo que la persona escribió', () => {
  assert.deepEqual([...frases('Dijiste: «No. Eso no». Mientras tanto, sigue.')], ['Dijiste: «No. Eso no».', 'Mientras tanto, sigue.']);
  assert.deepEqual([...frases('Una comparación (¿En qué se parece?)')], ['Una comparación (¿En qué se parece?)']);
});

test('los datos conservan su lugar y las listas usan la conjunción del idioma', async () => {
  const t = await traductor('de');
  const f = t('En el microtest «Brújula» (02-11-2026), en 1 de 3 preguntas elegiste entrar por ejemplos concretos, paso a paso, en orden y comparándolo con algo que ya conoces.');
  for (const x of ['2. Nov', '1', '3', ' und ']) assert.ok(f.includes(x), f);
  assert.ok(!/ejemplos|paso|Brújula/.test(f), f);
});

test('las pantallas de Inicio, perfil y progreso están en los 12 idiomas', () => {
  const js = leer('assets/js/rey-filosofo-hipotesis.js'), de = (a, b) => js.slice(js.indexOf(a), js.indexOf(b)), zona = de('  // Todo lo que sostiene', '  // Carga, eventos');
  const claves = new Set(['Juega a conocerte', 'Anterior', 'Siguiente', 'Pantallas', 'Tus viajes', 'Tus insignias', 'Terminado', 'Sin empezar', 'Vas en {0} de {1}', '← Todas las insignias', 'Elegir una historia']);
  for (const m of zona.matchAll(/>([^<>'+]*[a-záéíóúñ]{3}[^<>'+]*)</g)) claves.add(m[1].trim());
  for (const m of zona.matchAll(/frases\('([^']+)'\)/g)) frases(m[1]).forEach(f => claves.add(f));
  const viva = leer('assets/js/rf-viva.js');
  for (const m of viva.matchAll(/>([^<>'+]*[a-záéíóúñ]{2}[^<>'+]*)</g)) claves.add(m[1].trim());
  for (const m of viva.matchAll(/(?:corto|nombre): '([^']+)'/g)) claves.add(m[1]);
  for (const m of viva.matchAll(/ensena: '([^']+)'/g)) frases(m[1]).forEach(f => claves.add(f));
  for (const m of viva.matchAll(/H2\('([^']+)'\)|\? '([A-Z][^']+:)'/g)) claves.add(m[1] || m[2]);
  ['Sin información', 'Primera señal', 'Confirmado', 'Todavía no tenemos información', 'Confirmado con varias evidencias', 'En revisión: lo nuevo no coincide', 'Terminar esta historia.'].forEach(k => claves.add(k));
  claves.delete('interpretado por el tutor (IA)');
  assert.ok(claves.size > 30, String(claves.size));
  for (const l of JSON.parse(leer('assets/i18n/ready.json')).ready || ['en', 'pt', 'fr', 'de', 'it', 'ru', 'ar', 'hi', 'ja', 'zh', 'sw', 'zu']) { if (l === 'es') continue; const d = dic(l); for (const k of claves) assert.ok(d[k], l + ': ' + k); }
  assert.doesNotMatch(zona, /microtest/i);
});
test('el menú de Rey Filósofo lleva a elegir un viaje y no bloquea ese enlace', () => {
  assert.match(leer('pages/rey-filosofo.html'), /<a class="pnav-item" href="\/pages\/viaje\.html">/);
  assert.match(leer('assets/js/rey-filosofo.v1.1.0.js'), /querySelectorAll\('\.pnav-item\[data-view\]'\)/);
});

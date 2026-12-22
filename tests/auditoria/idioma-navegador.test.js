// Primera visita: la página se muestra en el idioma del navegador. Y cada idioma activo tiene sus textos completos.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const raiz = path.join(__dirname, '../..');
const leer = p => JSON.parse(fs.readFileSync(path.join(raiz, p), 'utf8'));
const fuente = fs.readFileSync(path.join(raiz, 'assets/js/i18n.js'), 'utf8');
const listos = ['es', 'en', ...leer('assets/i18n/ready.json').ready];

function detectar({ idiomas, guardado = null, url = '' }) {
  const cuerpo = fuente.match(/function detect\(\) \{[\s\S]*?\n  \}\n/)[0];
  return new Function('localStorage', 'location', 'navigator', 'isReady', 'LS_KEY', 'AUTO_DETECT', 'SOURCE', 'URLSearchParams', cuerpo + 'return detect();')(
    { getItem: () => guardado, setItem: () => {} }, { search: url }, { languages: idiomas }, c => listos.includes(c), 'ld-lang', true, 'es', URLSearchParams);
}

test('usa el idioma del navegador, con o sin región', () => {
  for (const l of listos) { assert.equal(detectar({ idiomas: [l] }), l); }
  assert.equal(detectar({ idiomas: ['pt-BR', 'en'] }), 'pt');
  assert.equal(detectar({ idiomas: ['zh-TW'] }), 'zh');
});
test('si el primero no está disponible usa el siguiente, y al final español', () => {
  assert.equal(detectar({ idiomas: ['sv', 'de-AT'] }), 'de');
  assert.equal(detectar({ idiomas: ['sv'] }), 'es');
});
test('lo que la persona elige manda sobre el navegador', () => {
  assert.equal(detectar({ idiomas: ['fr'], guardado: 'es' }), 'es');
  assert.equal(detectar({ idiomas: ['fr'], guardado: 'es', url: '?lang=ja' }), 'ja');
});
test('cada idioma activo tiene los mismos textos y etiquetas que el inglés', () => {
  const largos = leer('tools/i18n/contenido-largo.json');
  const etiquetas = s => (s.match(/<[^>]+>|\{\d+\}/g) || []).sort().join();
  for (const f of fs.readdirSync(path.join(raiz, 'assets/i18n/en'))) {
    const en = leer('assets/i18n/en/' + f);
    // el contenido largo se traduce por etapas (tools/i18n/contenido-largo.json): puede faltar
    const largo = new Set(largos[f] || []);
    for (const l of listos.filter(x => x !== 'es' && x !== 'en')) {
      const p = path.join(raiz, `assets/i18n/${l}/${f}`);
      const t = fs.existsSync(p) ? leer(`assets/i18n/${l}/${f}`) : {};
      assert.deepEqual(Object.keys(en).filter(k => !t[k] && !largo.has(k)), [], `${l}/${f}`);
      for (const k of Object.keys(t)) assert.equal(etiquetas(t[k]), etiquetas(k), `${l}/${f}: ${k.slice(0, 60)}`);
    }
  }
});
test('la copia publicada es idéntica', () => {
  for (const l of listos.filter(x => x !== 'es')) for (const f of fs.readdirSync(path.join(raiz, 'assets/i18n', l))) {
    assert.deepEqual(leer(`public/assets/i18n/${l}/${f}`), leer(`assets/i18n/${l}/${f}`));
  }
});

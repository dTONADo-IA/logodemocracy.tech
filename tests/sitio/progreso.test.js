// Progreso de Rey Filósofo: avance real, sin inventar, y textos en los 12 idiomas.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const raiz = path.join(__dirname, '..', '..');
const leer = p => fs.readFileSync(path.join(raiz, p), 'utf8');

function cargar(cuentas) {
  const datos = { 'ld-insignias-cuentas': JSON.stringify(cuentas || {}) };
  const window = { addEventListener() {}, fetch: async () => ({ ok: true }), location: { pathname: '/' } };
  const ctx = { window, console, setTimeout, clearTimeout, location: window.location, fetch: window.fetch,
    document: { addEventListener() {}, querySelectorAll: () => [], querySelector: () => null, readyState: 'complete', getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {} }, createElement: () => ({ setAttribute() {}, style: {} }) },
    localStorage: { getItem: k => datos[k] || null, setItem: (k, v) => { datos[k] = v; }, removeItem: k => { delete datos[k]; } } };
  vm.runInNewContext(leer('assets/js/platform/insignias.js'), ctx);
  return window.LDInsignias;
}

test('el avance sale de lo registrado y no supera la meta', () => {
  assert.deepEqual({ ...cargar({ sophia: 2 }).avance('sophia-tres') }, { van: 2, meta: 3 });
  assert.deepEqual({ ...cargar({}).avance('sophia-tres') }, { van: 0, meta: 3 });
  assert.equal(cargar({ sophia: 9 }).avance('sophia-tres').van, 3);
  assert.equal(cargar({ sophia: 1 }).avance('sophia-primero'), null, 'las de un solo paso no muestran avance');
});
test('todas las insignias tienen nombre y explicación en los 12 idiomas', () => {
  const cat = cargar().catalogo, faltan = [];
  for (const l of ['en', 'pt', 'fr', 'de', 'it', 'ru', 'zh', 'ja', 'ar', 'hi', 'sw', 'zu']) {
    const d = { ...JSON.parse(leer(`assets/i18n/${l}/common.json`)), ...JSON.parse(leer(`assets/i18n/${l}/rey-filosofo.json`)) };
    cat.forEach(m => m.insignias.forEach(i => [i.nombre, i.como].forEach(t => { if (!d[t]) faltan.push(l + ': ' + t); })));
  }
  assert.deepEqual(faltan, []);
});

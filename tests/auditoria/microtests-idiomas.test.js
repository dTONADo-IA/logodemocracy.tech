// Los cinco microtests iniciales son un instrumento: cada pregunta y opción debe existir en los 12 idiomas,
// y lo que la pregunta cita debe aparecer igual en la opción que lo nombra.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const RAIZ = path.join(__dirname, '../..');
const leer = p => fs.readFileSync(path.join(RAIZ, p), 'utf8');
const IDIOMAS = ['en', 'pt', 'fr', 'de', 'it', 'ru', 'ar', 'hi', 'ja', 'zh', 'sw', 'zu'];
const dic = l => ({ ...JSON.parse(leer(`assets/i18n/${l}/common.json`)), ...JSON.parse(leer(`assets/i18n/${l}/rey-filosofo.json`)) });

const codigo = leer('assets/js/rey-filosofo.v1.1.0.js');
const T = vm.runInNewContext(codigo.match(/const MICROTESTS = (\[[\s\S]*?\n\]);/)[1]);
const bloque = codigo.slice(codigo.indexOf('const MT_FINAL_MESSAGE'), codigo.indexOf('window.RF_MICROTESTS'));
const extra = vm.runInNewContext(bloque + ';[MT_FINAL_MESSAGE, ...Object.values(MT_DESCRIPTIONS)]');
const PANTALLA = ['✓ Hecho', 'Pendiente', '← Volver a Perfil de Aprendizaje', 'Microtest · {0}', 'Pregunta {0} de {1}', 'Continuar →', 'Finalizar microtest →',
  'Listo. "{0}" quedó registrado — esto ayuda a que el Rey Filósofo afine tu acompañamiento.', 'Volver a los microtests', 'Siguiente microtest →', 'Ver mi perfil', 'Cómo empezamos', 'Opcionales', 'Sin puntajes', 'Sin comparaciones',
  ...['rf2-lead', 'rf2-note'].map(c => codigo.slice(codigo.indexOf('<div class="view-eyebrow">Cómo empezamos')).match(new RegExp(`class="${c}">([\\s\\S]*?)</(?:p|aside)>`))[1])];

test('cada texto de los microtests está en los 12 idiomas', () => {
  const claves = new Set([...PANTALLA, ...extra]);
  for (const t of T) { claves.add(t.title); for (const q of t.questions) { claves.add(q.prompt); q.options.forEach(o => claves.add(o.label)); } }
  assert.equal(T.length, 5); assert.ok(claves.size > 120, String(claves.size));
  for (const l of IDIOMAS) {
    const d = dic(l), faltan = [...claves].map(k => k.replace(/\s+/g, ' ').trim()).filter(k => !d[k] || (k.length > 30 && d[k] === k));
    assert.deepEqual(faltan, [], l);
  }
});

test('cada opción se traduce aunque su texto vaya dentro de una etiqueta', () => {
  assert.match(codigo, /class="mt-options" data-i18n-partes/);
});

test('dentro de una pregunta no quedan dos opciones iguales al traducirlas', () => {
  for (const l of IDIOMAS) { const d = dic(l);
    for (const t of T) for (const q of t.questions) assert.equal(new Set(q.options.map(o => d[o.label])).size, q.options.length, l + ' ' + q.id); }
});

test('la señal citada es la misma en la pregunta y en su opción', () => {
  const citado = s => (s.match(/[«“"„「『‘]\s*([^»”"“」』’]+?)\s*[»”"“」』’]/) || [])[1];
  const limpio = s => s.toLowerCase().replace(/[\s.,،。，…:]+/g, ' ').trim();
  for (const l of IDIOMAS) { const d = dic(l);
    for (const q of T.find(t => t.id === 'reconstruccion_function_1').questions) {
      const o = d[q.options.find(x => x.indicator === 'marcador').label], c = citado(o);
      assert.ok(c, l + ' ' + o); assert.ok(limpio(d[q.prompt]).includes(limpio(c)), `${l} ${q.id}: ${c}`);
    } }
});

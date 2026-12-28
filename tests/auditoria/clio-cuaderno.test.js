// Clío, cuaderno y preguntas más cortos: cada requisito dice qué falta y los textos nuevos están en los 12 idiomas.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { cargar } = require('./_dobles');
const raiz = path.join(__dirname, '..', '..'), leer = p => fs.readFileSync(path.join(raiz, p), 'utf8');
const { revisar } = cargar('logodemocracy-api/src/services/clio/rigor.js');
const regla = (inv, id) => revisar({ notas: [], pistas: [], ...inv }).reglas.find(r => r.id === id);

test('un campo corto dice cuántas letras le faltan, y uno completo no dice nada', () => {
  assert.equal(regla({ conclusion: 'a'.repeat(28) }, 'conclusion').detalle, 'faltan 12 letras');
  assert.equal(regla({ titulo: 'a'.repeat(9) }, 'titulo').detalle, 'falta 1 letra');
  assert.equal(regla({ pregunta: '   ' }, 'pregunta').detalle, 'faltan 15 letras');
  const lista = regla({ conclusion: 'a'.repeat(40) }, 'conclusion');
  assert.equal(lista.ok, true); assert.equal(lista.detalle, null);
});
test('los textos nuevos del cuaderno, las preguntas y el panorama están traducidos', () => {
  const claves = ['Guardar', 'Tus cambios se guardan solos.', 'Guardado en tu cuenta a las {0}', 'Notas', 'Requisitos', 'Sin texto todavía', 'Falta decir cómo comprobarla', 'Guardados en tu cuaderno: {0}', 'Toca + para guardar en tu cuaderno lo que ayude a responder. Lo guardado sale de esta lista.',
    'Guardaste de esta búsqueda: {0}', 'Ver el cuaderno', 'Ya guardaste todo lo que encontré con esas palabras.', 'Preguntas sin responder: {0}', 'Prensa', 'Congreso', 'Lobby', 'Sanción', 'Otra fuente', '(faltan {0} letras)', '(falta 1 letra)'];
  const faltan = [];
  for (const l of ['en', 'pt', 'fr', 'de', 'it', 'ru', 'zh', 'ja', 'ar', 'hi', 'sw', 'zu']) {
    const d = { ...JSON.parse(leer(`assets/i18n/${l}/common.json`)), ...JSON.parse(leer(`assets/i18n/${l}/clio.json`)) };
    for (const k of claves) if (!d[k]) faltan.push(l + ': ' + k);
  }
  assert.deepEqual(faltan, []);
});

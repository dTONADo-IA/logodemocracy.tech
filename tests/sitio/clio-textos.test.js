// Los textos fijos que el servidor de Clío pone en el expediente existen en los 12 idiomas.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..', '..');
const leer = p => fs.readFileSync(path.join(raiz, p), 'utf8');
const IDIOMAS = ['en', 'pt', 'fr', 'de', 'it', 'ru', 'zh', 'ja', 'ar', 'hi', 'sw', 'zu'];
const dic = l => ({ ...JSON.parse(leer(`assets/i18n/${l}/common.json`)), ...JSON.parse(leer(`assets/i18n/${l}/clio.json`)) });

test('títulos, preguntas y herramientas del expediente están traducidos', () => {
  const vivas = leer('logodemocracy-api/src/services/clio/fuentesVivas.js'), estante = leer('logodemocracy-api/src/services/clio/estante.js');
  const claves = new Set();
  for (const m of vivas.matchAll(/capa: 'OPACIDAD', titulo: '([^']+)'/g)) claves.add(m[1]);
  for (const m of vivas.matchAll(/pregunta: '([^']+)'/g)) claves.add(m[1]);
  for (const m of estante.matchAll(/(?:nombre|para): '([^']+)'/g)) claves.add(m[1]);
  for (const m of leer('logodemocracy-api/src/services/clio/rigor.js').matchAll(/texto: '([^']+)'/g)) claves.add(m[1]);
  assert.ok(claves.size > 30, 'se encontraron los textos del servidor');
  const faltan = [];
  for (const l of IDIOMAS) { const d = dic(l); for (const k of claves) if (!d[k]) faltan.push(l + ': ' + k); }
  assert.deepEqual(faltan, []);
});
test('cada traducción de Clío conserva sus espacios variables', () => {
  const marcas = t => (t.match(/\{\d+\}/g) || []).sort().join();
  const malas = [];
  for (const l of IDIOMAS) { const d = JSON.parse(leer(`assets/i18n/${l}/clio.json`)); for (const k in d) if (marcas(k) !== marcas(d[k])) malas.push(l + ': ' + k); }
  assert.deepEqual(malas, []);
});
test('los textos del cruce con lobby, el cierre y la creación de contenido están traducidos', () => {
  const claves = ['Crear contenido para redes', 'Cerrar investigación', 'Reabrir para editar', 'Buscar audiencias', '{0} días antes', '{0} días después', 'Volver a pedirlos', 'La Biblioteca del Congreso no respondió. Los trámites vienen de una copia del {0}: puede faltar lo ocurrido después.', 'Copiar el texto', 'Ver la ficha oficial ↗'];
  const faltan = [];
  for (const l of IDIOMAS) { const d = dic(l); for (const k of claves) if (!d[k]) faltan.push(l + ': ' + k); }
  assert.deepEqual(faltan, []);
});
test('investigar desde una pregunta: preguntas, fuentes y avisos están traducidos', () => {
  const guia = leer('logodemocracy-api/src/services/clio/guia.js'), tema = leer('assets/js/clio-tema.js') + leer('assets/js/clio-rapida.js'), claves = new Set();
  for (const m of guia.matchAll(/(?:para|texto): '([^']+)'/g)) claves.add(m[1]);
  // Las instituciones conservan su nombre oficial; las demás fuentes se traducen.
  for (const k of ['Prensa chilena', 'Proyectos de ley', 'Reuniones de lobby', 'Datos abiertos del Estado', 'Sanciones ambientales', 'Evaluación ambiental', 'Preguntas con algún hecho guardado: {0} de {1}']) claves.add(k);
  // Frases completas que dibuja la pantalla: entre etiquetas o como texto suelto terminado en punto.
  for (const m of tema.matchAll(/<(?:p|h1|h2|h3|label)(?: [^<>]*)?>([^<>'{}]{12,}?)(?=<\/)/g)) claves.add(m[1].trim());
  for (const m of tema.matchAll(/: '([¿A-ZÁÉÍÓÚ][^'<>]{25,}[.?])'/g)) claves.add(m[1]);
  assert.ok(claves.size > 55, 'se encontraron los textos: ' + claves.size);
  // Lo nuevo entra a la lista del traductor (tools/i18n); mientras tanto se ve en español.
  const faltan = [], cola = JSON.parse(leer('tools/i18n/fuentes/clio.json'));
  for (const l of IDIOMAS) { const d = dic(l); for (const k of claves) if (!d[k] && !cola.includes(k)) faltan.push(l + ': ' + k); }
  assert.deepEqual(faltan, []);
});

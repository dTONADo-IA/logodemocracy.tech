// Los números de Clío en la portada salen del sistema. Si cambia una fuente, esta prueba avisa que hay que corregir la portada.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '../..'), S = R + '/logodemocracy-api/src/services/clio/', html = fs.readFileSync(R + '/index.html', 'utf8');
test('la portada dice los números verdaderos de Clío', () => {
  const P = require(S + 'periodista'), M = require(S + 'prensa').MEDIOS_CL, dice = [...html.matchAll(/<li><b data-no-i18n>([\d.]+)<\/b>/g)].map(m => Number(m[1].replace(/\./g, '')));
  assert.deepEqual(dice, [
    new Set([...Object.keys(P.OFICIALES), ...Object.keys(P.ESTUDIOS), ...M]).size,
    require(S + 'guia').FUENTES.filter(f => f.auto).length,
    require(S + 'data/indice-proyectos.json').proyectos.length,
    require(S + 'data/sanciones.json').sanciones.length,
    M.filter(m => !P.OFICIALES[m]).length
  ]);
});

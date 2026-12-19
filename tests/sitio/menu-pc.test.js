// El menú «Prótesis cognitiva» debe ser idéntico en todas las páginas.
// Si falla: python scripts/sincronizar_menu_pc.py
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('child_process');
const path = require('path');

test('menú «Prótesis cognitiva» sincronizado en todas las páginas', () => {
  const script = path.join(__dirname, '..', '..', 'scripts', 'sincronizar_menu_pc.py');
  let r = spawnSync('python3', [script, '--revisar'], { encoding: 'utf8' });
  if (r.error) r = spawnSync('python', [script, '--revisar'], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, (r.stdout || '') + (r.stderr || '') +
    '\nArregla con: python scripts/sincronizar_menu_pc.py');
});

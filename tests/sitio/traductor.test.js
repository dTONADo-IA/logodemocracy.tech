'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), { spawnSync } = require('child_process'), path = require('path');
const raiz = path.join(__dirname, '../..'), hay = spawnSync('python3', ['--version']).status === 0;
test('el traductor acepta lo que está bien, frena lo que está mal y cuida la cuota del sitio', { skip: !hay && 'este equipo no tiene python3' }, () => {
  const r = spawnSync('python3', ['-B', 'tools/i18n/prueba_ld_i18n.py'], { cwd: raiz, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr.slice(-1500));
});

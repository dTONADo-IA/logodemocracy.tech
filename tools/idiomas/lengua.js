'use strict';
const { idiomaDe, quedoEn } = require('../../modules/lengua');
// El catálogo de la página, igual que en assets/js/i18n.js: el texto en español es la clave y «{0}» es lo que cambia.
function catalogo(...partes) {
  const d = Object.assign({}, ...partes), norma = s => String(s).replace(/\s+/g, ' ').trim();
  const moldes = Object.keys(d).filter(k => /\{\d+\}/.test(k)).map(k => new RegExp('^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\d+)\}/g, '(.+?)') + '$'));
  return t => { t = norma(t); return Object.hasOwn(d, t) || moldes.some(r => r.test(t)); };
}
module.exports = { idiomaDe, quedoEn, catalogo };

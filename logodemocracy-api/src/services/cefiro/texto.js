// Céfiro · Dos ayudas para comparar y recortar textos.
'use strict';
const plano = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), corta = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, '') + '…'; };
const cifras = t => (String(t).match(/\d+(?:[.,]\d+)*/g) || []).map(x => x.replace(/[.,]/g, ''));
module.exports = { plano, corta, cifras };

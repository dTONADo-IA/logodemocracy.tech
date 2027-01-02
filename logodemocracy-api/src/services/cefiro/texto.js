// Céfiro · Dos ayudas para comparar y recortar textos.
'use strict';
const plano = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), corta = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, '') + '…'; };
// Las cifras del árabe, del persa, del hindi y las anchas del japonés valen igual que las nuestras.
const nuestras = t => String(t).replace(/[\u0660-\u0669\u06f0-\u06f9\u0966-\u096f\uff10-\uff19]/g, c => { const n = c.charCodeAt(0); return String(n - (n >= 0xff10 ? 0xff10 : n >= 0x966 ? 0x966 : n >= 0x6f0 ? 0x6f0 : 0x660)); }).replace(/(\d)[\u066b\u066c\uff0c\uff0e](?=\d)/g, '$1,');
const cifras = t => (nuestras(t).match(/\d+(?:[.,]\d+)*/g) || []).map(x => x.replace(/[.,]/g, ''));
// El chino y el japonés dicen en diez signos lo que otras lenguas en veinte letras.
const poco = (s, n) => String(s || '').trim().length < (/[\u3040-\u30ff\u4e00-\u9fff]/.test(s) ? Math.ceil(n / 2) : n);
module.exports = { plano, corta, cifras, poco };

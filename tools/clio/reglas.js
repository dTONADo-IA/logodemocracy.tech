// Clío · Reglas fijas de los exámenes: qué cifras y nombres de un texto no están en su material.
'use strict';
const plano = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
const numeros = s => (String(s).replace(/(\d)[.](?=\d{3}(\D|$))/g, '$1').match(/\d+(?:,\d+)?/g) || []);
// Cifras del resultado que no están en ninguna parte del material. Contar hasta diez está permitido: cuenta piezas.
function cifrasAjenas(texto, material) { const m = plano(material), hay = new Set(numeros(material).concat((m.match(/\d{4}-\d\d-\d\d/g) || []).flatMap(f => f.split('-').map(x => String(+x))))); return [...new Set(numeros(texto))].filter(n => !hay.has(n) && !(+n >= 0 && +n <= 10)); }
function nombresAjenos(texto, material) { const m = plano(material); const s = String(texto); return [...new Set([...s.matchAll(/\p{Lu}\p{Ll}{2,}(?: (?:de |del |la |los )?\p{Lu}\p{Ll}{2,})+/gu)].filter(x => { const w = plano(x[0]).split(/ (?:de |del |la |los )?/), abre = /(^|[.!?:»«\n]\s*)$/.test(s.slice(0, x.index)); return (abre ? w.slice(1) : w).some(y => !m.includes(y)); }).map(x => x[0]))]; }
module.exports = { plano, MES, numeros, cifrasAjenas, nombresAjenos };

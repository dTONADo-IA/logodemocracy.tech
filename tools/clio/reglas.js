// Clío · Reglas fijas de los exámenes: qué cifras y nombres de un texto no están en su material.
'use strict';
const plano = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
const numeros = s => (String(s).replace(/(\d)[.](?=\d{3}(\D|$))/g, '$1').match(/\d+(?:,\d+)?/g) || []);
// Cifras del resultado que no están en ninguna parte del material. Contar hasta diez está permitido: cuenta piezas.
function cifrasAjenas(texto, material) { const m = plano(material), hay = new Set(numeros(material).concat((m.match(/\d{4}-\d\d-\d\d/g) || []).flatMap(f => f.split('-').map(x => String(+x))))); return [...new Set(numeros(texto))].filter(n => !hay.has(n) && !(+n >= 0 && +n <= 10)); }
function nombresAjenos(texto, material) { const m = plano(material); const s = String(texto); return [...new Set([...s.matchAll(/\p{Lu}\p{Ll}{2,}(?: (?:de |del |la |los )?\p{Lu}\p{Ll}{2,})+/gu)].filter(x => { const w = plano(x[0]).split(/ (?:de |del |la |los )?/), abre = /(^|[.!?:»«\n]\s*|[¿¡]\s*)$/.test(s.slice(0, x.index)); return (abre ? w.slice(1) : w).some(y => !m.includes(y)); }).map(x => x[0]))]; }
/* ---------- la nota, frase por frase ---------- */
const MARCA = { falso: 'NO ES VERDAD', yaesta: 'YA ESTABA', fecha: 'FECHA', generico: 'GENÉRICO', confuso: 'NO SE ENTIENDE' };
function nota(x) { const g = x.marcas.filter(m => /falso|yaesta|fecha/.test(m)).length, l = x.marcas.filter(m => /generico|confuso/.test(m)).length, n = x.marcas.length || 1; let v = 10 - 12 * g / n - 6 * l / n - 2 * x.falta.length; if (x.exagera === false) v -= 3; if (x.inventos.length) v = Math.min(v, 5); return Math.max(1, Math.round(v * 10) / 10); }
// Contar piezas lo hace el programa: el 29 de diciembre de 2026 el juez contó mal ocho veces y marcó como falsas ocho frases correctas.
const NUM = { una: 1, un: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 }, DE = w => +w || NUM[String(w).toLowerCase()] || 0;
function contarBien(t, hilo) {
  const m = String(t).match(/^(?:Reuniste ([\p{L}\d]+) piezas.*?(?:: ([\p{L}\d]+) (?:vienen?|es|son) de|: ninguna es)|Te apoyas en ([\p{L}\d]+) piezas? oficial)/iu); if (!m) return null; const of = hilo.filter(e => /oficial|registro/.test(e.clase)).length; return (!m[1] || DE(m[1]) === hilo.length) && DE(m[2] || m[3]) === of;
}
// Lo que no necesita juez: una cuenta y una frase cortada.
const diaInventado = (t, hilo) => (hilo || []).some(e => e.anio && new RegExp('(?<!\\d)1 de enero de(?:l)? ' + e.ini.slice(0, 4)).test(t));
const Cuidado = require('../../logodemocracy-api/src/services/clio/cuidado');
const deRegla = (t, hilo, material = '') => { if (diaInventado(t, hilo)) return 'fecha'; if (material && (Cuidado.cargoAjeno(t, material) || /integrante|miembro/i.test(t) && Cuidado.agrega(t, material))) return 'falso'; if (hilo && Cuidado.documentoBien(t, hilo) !== t) return 'fecha'; const c = hilo ? contarBien(t, hilo) : null; return c !== null ? (c ? 'ok' : 'falso') : /…/.test(t) ? 'confuso' : ''; };
// Las luces de la conclusión, como se leen en pantalla. Van aparte: son citas y etiquetas fijas, no frases que un juez deba calificar.
const deLuces = l => (l || []).map(x => `${x.luz.toUpperCase()} «${x.dice}» ${x.tipo}${x.cuida ? ': ' + x.cuida.join(', ') : ''}${x.copia ? ' · ' + x.medio + ': «' + x.copia + '»' : ''}${x.contra ? ' · escribió «' + x.contra.mia + '» y dice «' + x.contra.suya + '»' : ''}${x.ademas ? ' · «' + x.ademas.palabra + '» está en una que dejó fuera' : ''}`), hayAviso = l => (l || []).some(x => /gris|amarilla/.test(x.luz));
module.exports = { deLuces, hayAviso, MARCA, nota, contarBien, deRegla, plano, MES, numeros, cifrasAjenas, nombresAjenos };

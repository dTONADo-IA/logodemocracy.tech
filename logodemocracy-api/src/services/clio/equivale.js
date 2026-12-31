/* Clío · Lo mismo, dicho de otra manera (30 de diciembre de 2026)
   «5 a.m.» es «las cinco de la mañana», «IPS» es el Instituto de Previsión Social y «120 mil» es «120.000».
   La IA escribía frases ciertas y el programa las botaba porque comparaba letras. Aquí se pasa el texto a las palabras de las piezas SOLO para revisarlo:
   lo que lee la persona no cambia. Si la cifra o el nombre no están en las piezas, queda igual y la revisión lo sigue rechazando. */
'use strict';
const plano = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const U = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100 };
const PAL = Object.keys(U).sort((a, b) => b.length - a.length).join('|'), ANTES = '(?<![\\p{L}\\d.,])', DESP = '(?![\\p{L}\\d])';
// El texto sin tildes conserva el largo, así las posiciones sirven en el original.
const parejo = s => [...String(s)].map(c => { const p = plano(c); return p.length === c.length ? p : c.toLowerCase(); }).join('');
const cambia = (t, re, f) => { const p = parejo(t); let out = '', i = 0; for (const m of p.matchAll(re)) { const r = f(m, t.slice(m.index, m.index + m[0].length), p.slice(m.index + m[0].length)); if (r === null || r === undefined) continue; out += t.slice(i, m.index) + r; i = m.index + m[0].length; } return out + t.slice(i); };

/* ---------- horas ---------- */
const HORA = new RegExp(ANTES + '(\\d{1,2}|' + PAL + ')(?:[:.](\\d\\d))?(?: ?(horas?|hrs?\\.?|h))? ?(a\\.? ?m\\.?|p\\.? ?m\\.?|de la (?:manana|madrugada|tarde|noche)|del mediodia)?' + DESP, 'gu');
function minutos(m) { const n = /^\d/.test(m[1]) ? +m[1] : U[m[1]], cola = m[4] || ''; if (!(n >= 0 && n < 25) || !m[2] && !m[3] && !cola || m[2] && +m[2] > 59) return null; const tarde = /^p|tarde|noche|mediodia/.test(cola); return ((tarde && n < 12 ? n + 12 : /^a|manana|madrugada/.test(cola) && n === 12 ? 0 : n) % 24) * 60 + +(m[2] || 0); }
function horas(t, base) { const B = [...parejo(base).matchAll(HORA)].map(m => ({ v: minutos(m), t: base.slice(m.index, m.index + m[0].length) })).filter(x => x.v !== null); return B.length ? cambia(t, HORA, m => { const v = minutos(m), b = v === null ? null : B.find(x => x.v === v); return b ? b.t : null; }) : t; }

/* ---------- siglas ---------- */
const NOMBRE = /\p{Lu}[\p{L}]+(?: (?:de |del |de la |de los |de las |la |los |y |e )?\p{Lu}[\p{L}]+)+/gu, iniciales = n => n.split(' ').filter(w => /^\p{Lu}/u.test(w)).map(w => plano(w)[0]).join('');
// Una sigla vale si sus letras son las del nombre completo que está en las piezas, o al revés.
function siglas(t, base) {
  const N = [...String(base).matchAll(NOMBRE)].map(m => m[0]), S = String(base).match(/(?<!\p{L})\p{Lu}{2,8}(?!\p{L})/gu) || [], b = plano(base);
  t = String(t).replace(/(?<!\p{L})\p{Lu}{2,8}(?!\p{L})/gu, s => { if (S.includes(s)) return s; for (const n of N) { const w = n.split(' '); for (let i = 0; i < w.length; i++) for (let j = w.length; j > i + 1; j--) { const x = w.slice(i, j); if (/^\p{Lu}/u.test(x[0]) && /^\p{Lu}/u.test(x[x.length - 1]) && iniciales(x.join(' ')) === plano(s)) return x.join(' '); } } return s; });
  return t.replace(NOMBRE, n => (b.includes(plano(n)) ? n : S.find(s => plano(s) === iniciales(n)) || n));
}

/* ---------- cantidades ---------- */
const CANT = new RegExp(ANTES + '(\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?|\\d+(?:,\\d+)?|' + PAL + ')( mil millones| millones| millon| mil)?' + DESP, 'gu'), POR = { ' mil millones': 1e9, ' millones': 1e6, ' millon': 1e6, ' mil': 1e3, '': 1 };
const valor = m => (/^\d/.test(m[1]) ? parseFloat(m[1].replace(/\./g, '').replace(',', '.')) : U[m[1]]) * POR[m[2] || ''];
const cifrasDe = s => [...parejo(s).matchAll(CANT)].map(m => ({ v: valor(m), t: String(s).slice(m.index, m.index + m[0].length), sola: !m[2] && !/^\d/.test(m[1]), sig: parejo(s).slice(m.index + m[0].length).match(/^ (?:de )?([\p{L}]{4})/u) }));
/* Exacta, o redondeada como lo haría un diario: «517 mil millones» por «517.049 millones». Las chicas tienen que calzar justo. */
const calza = (x, y) => x === y || y >= 10000 && Math.abs(x - y) / y <= .006;
function cantidades(t, base) {
  const B = cifrasDe(base), p = plano(base), l = cambia(t.replace(/(\d) ?(?:%|por ciento)/g, '$1 %'), CANT, (m, o, sigue) => { if (/^ ?(?:[ap]\.? ?m(?![a-z])|:\d|h(?:oras?|rs?)?(?![a-z])|de la (?:manana|tarde|noche|madrugada))/.test(sigue)) return null; if (p.includes(plano(o)) && new RegExp('(?<![\\d.,])' + plano(o).replace(/[.]/g, '\\.') + '(?![\\d]|[.,]\\d)').test(p)) return null; if (!/^\d/.test(m[1]) && valor(m) <= 10 && !m[2]) return null; const v = valor(m), b = B.find(x => calza(v, x.v)); return b ? b.t : null; });
  // «Faltan 89 viviendas»: una resta de dos cifras de lo mismo, y el texto dice que es una resta. Se quita solo para revisar.
  const P = parejo(l); return cambia(l, /(?<![\p{L}\d.,])(\d{1,3}(?:\.\d{3})+|\d+)(?![\p{L}\d%]|[.,]\d| %)/gu, m => { const v = parseFloat(m[1].replace(/\./g, '')); if (B.some(x => x.v === v)) return null; const cerca = P.slice(Math.max(0, m.index - 40), m.index + 60); if (!/(?<!\p{L})(falta\p{L}*|queda\p{L}*|pendiente\p{L}*|por entregar|mas (?:que|de l)|menos (?:que|de l)|sobre l|de diferencia|de atraso)/u.test(cerca)) return null; const s = parejo(l).slice(m.index + m[0].length).match(/^ (?:de )?([\p{L}]{4})/u), D = cifrasDe(base).filter(x => x.v !== v), de = s && s[1]; return D.some(a => a.sig && a.sig[1] === de && D.some(b => b !== a && a.v - b.v === v || b !== a && b.v - a.v === v)) ? 'las' : null; });
}
const iguala = (texto, base) => cantidades(siglas(horas(String(texto), String(base)), String(base)), String(base));
// «47 mil millones» cuando la pieza dice «47 millones»: el número está, el tamaño no.
const otroTamano = (texto, base) => { const B = cifrasDe(base), m = [...parejo(texto).matchAll(CANT)].find(x => x[2] && !B.some(y => calza(valor(x), y.v))); return m ? String(texto).slice(m.index, m.index + m[0].length) : ''; };
// Si la investigación viene en portugués, entra y sale por el puente.
const { revisa } = require('./puente');
module.exports = { otroTamano: revisa(otroTamano), iguala, horas, siglas, cantidades };

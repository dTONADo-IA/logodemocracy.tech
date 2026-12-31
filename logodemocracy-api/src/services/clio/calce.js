/* Clío · ¿Calza lo que concluye la persona con las piezas que reunió?
   El 29 de diciembre de 2026 una persona simulada escribió «solución ácida» y su pieza decía «solución tratada»; otra, que la Cámara había decidido,
   y su pieza era el informe de una comisión. Clío no les dijo nada. Aquí están las cuentas que hace el programa solo (cifras, subidas y bajadas, proyectos de ley mezclados); la comparación frase por frase está en semaforo.js. */
'use strict';
const Cuidado = require('./cuidado');
const plano = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const textoDe = e => [e.que, e.cita, e.quien, e.texto].filter(Boolean).join(' . '), medioDe = e => e.medio || e.fuente || 'tu cuaderno';
const limpio = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n), sinPunta = t => limpio(t, 220).replace(/^[«"“\s]+|[»"”.,;:\s]+$/g, '');

/* ---------- reglas que no necesitan IA ---------- */
// «21,6 % en 2025, y de 21,0 % en 2024»: subió. Si la persona escribe «mejora», se le muestra la cuenta.
const PAR = /(\d{1,3}(?:,\d+)?) ?% en (?:\p{L}+ de )?((?:19|20)\d\d)[^.;%]{0,20}? y (?:de )?(\d{1,3}(?:,\d+)?) ?% (?:en (?:\p{L}+ de )?((?:19|20)\d\d)|un año antes)/iu, PARO = /(?<!\p{L})(desemple\p{L}*|desocup\p{L}*|cesant\p{L}*)/iu;
const BUENO = /(?<!\p{L})(mejor\p{L}*|baj[aóo]\p{L}*|dismin\p{L}*|redu[cj]\p{L}*|ca[ií]d\p{L}*|cay\p{L}*|descen\p{L}*)(?!\p{L})/iu, MALO = /(?<!\p{L})(sub(?:e|en|i[óo]|ieron|iendo|ida)|aument\p{L}*|empeor\p{L}*|alza|creci\p{L}*|crece\p{L}*)(?!\p{L})/iu;
const num = x => +String(x).replace(',', '.');
function tendencia(texto, piezas) {
  const p = piezas.map(e => ({ e, m: textoDe(e).match(PAR) })).filter(x => x.m && PARO.test(textoDe(x.e)) && num(x.m[1]) !== num(x.m[3])); if (!p.length) return null;
  for (const f of Cuidado.frases(texto).filter(f => PARO.test(f) && !/(?<!\p{L})(necesi\p{L}*|deber\p{L}*|podr[ií]a\p{L}*|para (?:mejorar|bajar|reducir)|pol[ií]ticas?)(?!\p{L})/iu.test(f.slice(0, 400)) || /tasa (?:general|nacional)/i.test(f))) {
    const b = f.match(BUENO), m = f.match(MALO); if (!!b === !!m) continue; const sube = num(p[0].m[1]) > num(p[0].m[3]); if (sube ? !b : !m) continue; const g = p[0];
    return { clase: 'choca', dice: (b || m)[0], ficha: g.e.id || '', texto: `Escribiste «${(b || m)[0].toLowerCase()}», pero tu pieza de ${medioDe(g.e)} muestra que el desempleo ${sube ? 'subió' : 'bajó'}: de ${g.m[3]} % a ${g.m[1]} %. Revisa esa parte.` };
  }
  return null;
}
// Una cifra de la conclusión que no está en ninguna pieza. Los años y los números chicos no cuentan.
function cifraSuelta(texto, piezas) {
  const hay = piezas.map(textoDe).join(' ').replace(/(\d)\.(?=\d{3})/g, '$1'); for (const m of String(texto || '').replace(/(\d)\.(?=\d{3})/g, '$1').matchAll(/(?<![\d,])(\d{1,3},\d+|\d{2,})(?: ?%| (?:millones|personas|familias|veces))/g)) {
    const n = m[1]; if (/^(19|20)\d\d$/.test(n) || new RegExp('(?<![\\d,])' + n.replace(',', ',') + '(?![\\d])').test(hay)) continue; const e = Math.round(num(n)), cerca = /(≈|~|cerca de|casi|unos|alrededor de) ?$/i.test(String(texto).slice(0, m.index)) && new RegExp('(?<![\\d,])' + e + '(?:,\\d+)?(?!\\d)').test(hay); if (cerca) continue;
    return { clase: 'falta', dice: m[0], ficha: '', texto: `Escribiste «${m[0]}», y esa cifra no está en ninguna de tus piezas. Agrega la fuente, o quítala.` };
  }
  return null;
}
// «Más de un cuarto» también es una cifra: es más de 25 %, y la pieza decía 24 % (29 de diciembre de 2026).
const PARTES = { mitad: 50, 'dos tercios': 66.7, 'tres cuartos': 75, 'un tercio': 33.3, 'un cuarto': 25, 'un quinto': 20, 'una quinta parte': 20, 'una cuarta parte': 25, 'una tercera parte': 33.3 };
function fraccion(texto, piezas) {
  const m = String(texto || '').match(/(?:(m[áa]s de|menos de|casi|cerca de|alrededor de) )?(?:la )?(mitad|dos tercios|tres cuartos|un tercio|un cuarto|un quinto|una quinta parte|una cuarta parte|una tercera parte)(?= de)/iu); if (!m) return null; const v = PARTES[m[2].toLowerCase()], q = plano(m[1] || ''), dice = m[0].trim();
  if (piezas.some(p => plano(textoDe(p)).includes(plano(m[2])))) return null;
  const l = piezas.flatMap(e => [...textoDe(e).matchAll(/(\d{1,2}(?:[.,]\d+)?) ?%/g)].map(x => ({ e, n: num(x[1]), t: x[1] }))).filter(x => Math.abs(x.n - v) <= 9).sort((a, b) => Math.abs(a.n - v) - Math.abs(b.n - v)), c = l[0], pct = String(v).replace('.', ',');
  if (!c) return { clase: 'falta', dice, ficha: '', texto: `Escribiste «${dice}», y esa cifra no está en ninguna de tus piezas. Agrega la fuente, o quítala.` };
  if (q === 'mas de' ? c.n > v : q === 'menos de' ? c.n < v : Math.abs(c.n - v) <= 2.5) return null;
  return { clase: 'choca', dice, ficha: c.e.id || '', texto: `Escribiste «${dice}», que es ${q ? q.replace('mas', 'más') + ' ' : ''}${pct} %, pero tu pieza de ${medioDe(c.e)} habla de ${c.t} %. Corrige esa cifra.` };
}
// Un proyecto que entró por moción y otro iniciado por mensaje del Presidente no son el mismo, aunque traten de lo mismo.
function dosProyectos(piezas) {
  const mo = piezas.find(e => /\(moci[oó]n\)|iniciad[oa] (?:en|por) moci[oó]n/i.test(textoDe(e))), me = piezas.find(e => /\(mensaje\)|iniciad[oa] (?:en|por) mensaje/i.test(textoDe(e)) && !/otro proyecto/i.test(textoDe(e)));
  return mo && me && mo !== me ? { mocion: mo, mensaje: me, ficha: me.id || '', clase: 'choca', dice: '', texto: `Tus piezas hablan de dos proyectos de ley distintos: uno lo presentaron parlamentarios (moción) y el de ${medioDe(me)} lo envió el Presidente (mensaje). No los cuentes como si fueran el mismo.` } : null;
}
/* Un tercio es uno de cada tres, y también 33 %. La IA lo escribió bien y el programa lo botó por no reconocerlo (Junaeb, 30 de diciembre de 2026).
   Cada parte que nombra el texto tiene que salir de un porcentaje, de otra parte o de dos cifras de lo mismo que estén en las piezas. */
const UNO = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 }, nro = s => UNO[s] || parseFloat(String(s).replace(',', '.')) || 0, N10 = '(\\d{1,2}|un|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)', PALABRA = { mitad: 50, 'dos tercios': 66.7, 'dos terceras partes': 66.7, 'tres cuartos': 75, 'tres cuartas partes': 75, 'un tercio': 33.3, 'una tercera parte': 33.3, 'la tercera parte': 33.3, 'un cuarto': 25, 'una cuarta parte': 25, 'la cuarta parte': 25, 'un quinto': 20, 'una quinta parte': 20, 'la quinta parte': 20 };
const Q = '(?:(mas de(?:l)?|menos de(?:l)?|casi|cerca de|alrededor de|apenas|solo) )?', RP = new RegExp(Q + '(?:(?:la|el) )?(' + Object.keys(PALABRA).join('|') + ')(?! (?:hora|ano|grado|trimestre|piso|medio))', 'g'), RC = new RegExp('(?<![a-zñ\\d])' + Q + N10 + ' (?:[a-zñ]+ )?de cada ' + N10 + '(?![a-zñ\\d])', 'g'), RD = new RegExp('(?<![a-z])de cada ' + N10 + ' [^.;]{0,60}?(?<![a-zñ\\d])' + Q + N10 + '(?![a-zñ\\d%]|[.,]\\d)', 'g'), RV = new RegExp(Q + '(?:el )?(doble|triple)', 'g');
const partesDe = t => { const p = plano(t).replace(/\s+/g, ' '); return [...[...p.matchAll(RP)].map(m => ({ q: m[1] || '', v: PALABRA[m[2]], t: m[0] })), ...[...p.matchAll(RC)].map(m => ({ q: m[1] || '', v: 100 * nro(m[2]) / nro(m[3]), t: m[0] }))].filter(x => x.v > 0 && x.v < 100); };
const mias = b => { const p = plano(b).replace(/\s+/g, ' '), C = require('./choque').cifras(b).filter(x => x.v), out = partesDe(b).concat([...p.matchAll(RD)].map(m => ({ q: m[2] || '', v: 100 * nro(m[3]) / nro(m[1]) }))), num = s => parseFloat(s.replace(/\./g, '')); [...p.matchAll(/(\d{1,3}(?:,\d+)?) ?%/g)].forEach(m => out.push({ q: '', v: num(m[1].replace(',', '.').replace('.', ',')) || 0 }));
  C.forEach(x => C.forEach(y => { if (x !== y && x.de === y.de && x.v < y.v) out.push({ q: '', v: 100 * x.v / y.v }); })); [...p.matchAll(/(?<![a-z])de (?:l[oa]s )?(\d[\d.]*) [^.;%\d]{3,60}? (\d[\d.]*)(?![\d,%])/g)].concat([...p.matchAll(/(\d[\d.]*) de (?:l[oa]s )?(\d[\d.]*)/g)].map(m => [m[0], m[2], m[1]])).forEach(m => { const v = 100 * num(m[2]) / num(m[1]); if (v > 0 && v < 100) out.push({ q: '', v }); }); return out; };
const mide = (x, l) => l.some(y => (/^mas/.test(x.q) ? /^mas/.test(y.q) && Math.abs(y.v - x.v) <= 1.5 || !y.q && y.v > x.v && y.v - x.v <= 10 : /^menos/.test(x.q) ? /^menos/.test(y.q) && Math.abs(y.v - x.v) <= 1.5 || !y.q && y.v < x.v && x.v - y.v <= 10 : Math.abs(y.v - x.v) <= (x.q === 'casi' ? 4 : 2.5)));
// null si el texto no habla de partes; true si todas salen de las piezas.
function partesCuadran(texto, base) {
  const p = plano(texto).replace(/\s+/g, ' '), b = plano(base).replace(/\s+/g, ' '), l = partesDe(texto).filter(x => !b.includes(x.t)), veces = [...p.matchAll(RV)].filter(m => !b.includes(m[2])); if (!l.length && !veces.length) return null; const B = mias(base), C = require('./choque').cifras(base).filter(x => x.v);
  return l.every(x => mide(x, B)) && veces.every(m => { const n = m[2] === 'doble' ? 2 : 3, q = m[1] || ''; return C.some(x => C.some(y => { const r = x.v / y.v; return x !== y && x.de === y.de && (/^mas/.test(q) ? r > n && r < n + 1 : /^menos/.test(q) ? r < n && r > n - .5 : r > n - .15 && r < n + .1); })); });
}
// Si la investigación viene en portugués, entra y sale por el puente.
const { revisa } = require('./puente');
module.exports = { partesCuadran: revisa(partesCuadran), fraccion: revisa(fraccion), tendencia: revisa(tendencia), cifraSuelta: revisa(cifraSuelta), dosProyectos: revisa(dosProyectos) };

/* Clío · El puente del portugués, en el servidor
   Las palabras y las reglas viven en assets/js/clio-puente.js, que también usa la pantalla. Aquí está el camino de vuelta:
     es(t)         el texto con las palabras del motor
     revisa(f)     envuelve una función del motor: entran textos en portugués, salen las citas originales
     regla(r)      una expresión regular del motor que se usa suelta
   Se activa si la investigación es de Brasil o si la persona usa Clío en portugués. En los demás casos no hace nada. */
'use strict';
const { AsyncLocalStorage } = require('async_hooks'), Pais = require('./pais'), idiomaIA = require('../../../../modules/idiomaIA'), Nucleo = require('../../../../assets/js/clio-puente'), dentro = new AsyncLocalStorage();
const plano = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), FRASE = /[^.!?\n]+(?:[.!?\n]+|$)/g;
// Qué idiomas pueden venir en esta solicitud: el de las fuentes del país y el que usa la persona. En español no hay nada que hacer.
const idiomas = () => { const l = [(Pais.actual() || {}).lengua, idiomaIA.idioma()]; return ['pt', 'en', 'fr'].filter(x => l.includes(x)).join(' '); };
const lengua = () => (dentro.getStore() ? '' : idiomas()), activo = () => !!lengua(), enPortugues = () => idiomaIA.idioma() === 'pt', enIngles = () => idiomaIA.idioma() === 'en';
const pasa = t => Nucleo.pasa(t, idiomas() || true), es = t => (typeof t === 'string' && lengua() ? pasa(t).es : t);
Nucleo.mesPrimero = () => (Pais.actual() || {}).id === 'US';
Nucleo.ambiente = () => lengua();

/* ---------- el camino de vuelta ---------- */
function original(s, L) {
  if (!s || s.length < 2) return s;
  for (const p of L) { if (!p.cambio) { if (p.o.includes(s)) return s; continue; } const i = p.es.indexOf(s); if (i < 0) continue; const f = i + s.length, a = p.seg.find(x => x[1] > i), z = [...p.seg].reverse().find(x => x[0] < f); if (!a || !z) continue; return p.o.slice(a[4] ? a[2] + (i - a[0]) : a[2], z[4] ? z[2] + (f - z[0]) : z[3]); }
  // Quizá solo cambió la mayúscula o el punto del final.
  return null;
}
const variantes = s => { const n = s.replace(/^[\s«"¿]+|[\s.»"…?]+$/g, ''); return [n, n[0] && n[0].toLowerCase() + n.slice(1), n[0] && n[0].toUpperCase() + n.slice(1)].filter(Boolean); };
function vuelve(s, L) {
  const x = original(s, L); if (x !== null) return x; const V = variantes(s); for (const v of V) { const y = v.length > 3 && original(v, L); if (y) { const i = s.toLowerCase().indexOf(v.toLowerCase()); return s.slice(0, i) + (/^\p{Lu}/u.test(s.slice(i)) ? y[0].toUpperCase() + y.slice(1) : y) + s.slice(i + v.length); } }
  // Una oración que el motor recortó o juntó: se muestra la oración original más parecida, entera.
  const W = new Set(plano(s).match(/[a-zñ]{4,}/g) || []); if (W.size > 3) { let m = null; for (const p of L) if (p.cambio) for (const f of p.es.matchAll(FRASE)) { const w = plano(f[0]).match(/[a-zñ]{4,}/g) || [], n = w.filter(y => W.has(y)).length / Math.max(W.size, 1); if (n >= .8 && (!m || n > m.n)) m = { n, t: original(f[0], [p]) }; } if (m && m.t) return m.t.trim(); }
  return s;
}
const hondo = (x, f, n = 0) => (n > 7 ? x : typeof x === 'string' ? f(x) : Array.isArray(x) ? x.map(y => hondo(y, f, n + 1)) : x && typeof x === 'object' && !(x instanceof RegExp) && !(x instanceof Set) && !(x instanceof Map) ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, /^(id|clase|ini|fin|fecha|url|tipo|ficha|fichas|luz|medio|une|k)$/.test(k) ? v : hondo(v, f, n + 1)])) : x);
function revisa(f) {
  return function (...a) {
    if (!lengua()) return f.apply(this, a); const L = [], ida = t => { const p = pasa(t); if (p.o.length > 1) L.push(p); return p.es; }, b = a.map(x => hondo(x, ida)); L.sort((x, y) => y.o.length - x.o.length);
    const v = x => (L.some(p => p.cambio) ? hondo(x, s => vuelve(s, L)) : x), r = dentro.run(true, () => f.apply(this, b)); return r && typeof r.then === 'function' ? r.then(v) : v(r);
  };
}
// Para una expresión regular del motor que se usa suelta.
const regla = r => ({ test: t => r.test(es(t)), source: r.source, flags: r.flags });
module.exports = { es, enPortugues, enIngles, revisa, regla, activo, portugues: Nucleo.portugues, alPortugues: Nucleo.alPortugues, ingles: Nucleo.ingles, alIngles: Nucleo.alIngles, frances: Nucleo.frances, alFrances: Nucleo.alFrances, _pasa: pasa, _vuelve: vuelve };

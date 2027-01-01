/* Rey Filósofo · contenido: la consola donde se conectan los viajes. Aquí no hay historias: solo las reglas que todo viaje cumple.
   Un viaje nuevo es un archivo en viajes/ y su nombre en viajes/indice.js. Una habilidad nueva es un archivo en habilidades/.
   Guía para escribir uno: docs/contracts/rey-filosofo/viajes-v1.md. Comprobarlo y copiarlo: node scripts/viajes.js */
(function (raiz) {
'use strict';
var viajes = [], habilidades = {};
/* Cómo se puede pedir la segunda ayuda. Son las mismas cuatro formas que usa el tutor en la Academia. */
var FORMAS = [['ejemplo', 'Un ejemplo'], ['analogia', 'Una comparación'], ['principio', 'La idea general'], ['secuencia', 'Paso a paso']];
/* Peldaños de ayuda: 1 señal · 2 pista en la forma elegida · 3 un paso juntos. Después, la salida. */
var PELDANOS = ['', 'una señal', 'una pista', 'un paso juntos'];

function registrar(v) { viajes = viajes.filter(function (x) { return x.id !== v.id; }).concat([v]).sort(function (a, b) { return a.num - b.num; }); return v; }
function habilidad(h) { habilidades[h.id] = h; return h; }
function viaje(num) { return viajes.filter(function (v) { return v.num === num || v.id === num; })[0] || null; }
function problema(v, id) { return v.P.concat(v.vuelven || []).filter(function (p) { return p.id === id; })[0] || null; }
function habDe(v, p) { return p.hab || v.habilidad; }

function estado(p, r) { if (p.tipo !== 'ordena') return r; var s = []; r.forEach(function (o, i) { s[o] = i; }); return s; }
function revisar(p, r) {
  if (p.tipo === 'uno') return { ok: r === p.ok, rotas: [], dice: p.f[r] || '' };
  if (p.tipo === 'separa') { var mal = r.filter(function (v, i) { return v !== p.ok[i]; }).length; return { ok: !mal, rotas: [], dice: mal === 1 ? 'Una frase está en el lugar equivocado.' : 'Hay ' + mal + ' frases en el lugar equivocado.' }; }
  var s = estado(p, r), x = []; p.r.forEach(function (c, i) { if (!c[1](s)) x.push(i); }); return { ok: !x.length, rotas: x, dice: '' };
}
/* Todas las respuestas que el juego aceptaría, probadas una por una. */
function salidas(p) {
  var n = p.o.length, out = [], suma = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
  if (p.tipo === 'uno') return p.o.map(function (_, i) { return i; }).filter(function (i) { return revisar(p, i).ok; });
  if (p.tipo === 'ordena') { (function f(a) { if (a.length === n) { if (revisar(p, a).ok) out.push(a); return; } for (var i = 0; i < n; i++) if (a.indexOf(i) < 0) f(a.concat(i)); })([]); return out; }
  for (var m = 0; m < 1 << n; m++) { var r = p.o.map(function (_, i) { return m >> i & 1; });
    if (p.tipo === 'grupos' && !p.g.every(function (g) { return suma(r.slice(g[1], g[2])) === 1; })) continue;
    if (p.tipo === 'elige' && suma(r) !== p.k) continue;
    if (revisar(p, r).ok) out.push(r); }
  return out;
}

/* El orden de un viaje. Si ya terminó otro que entrena la habilidad de las trampas guardadas, vuelven dos, sin aviso y justo en su borde:
   la del nivel en que el Rey apostó y la del nivel que le sigue (o la anterior, si ya está en el último). */
function secuencia(v, previo) {
  var lista = v.P.slice();
  if (!previo || !v.vuelven || !v.vuelven.length) return lista;
  var n = previo.prediccion ? previo.prediccion.n : previo.nivel, dos = n >= 5 ? [5, 4] : [n, n + 1];
  (v.vuelvenEn || []).slice(0, 2).forEach(function (donde, i) {
    var q = v.vuelven.filter(function (p) { return p.n === dos[i]; })[0]; if (!q) return;
    var k = lista.map(function (p) { return p.id; }).indexOf(donde);
    lista.splice(k + 1, 0, Object.assign({}, q, { c: lista[k].c }));
  });
  return lista;
}

/* Antes de aceptar un viaje. Devuelve lo que falta; vacío significa que se puede jugar. */
function validar(v) {
  var x = [], h = habilidades[v.habilidad], ids = {};
  function falta(ok, t) { if (!ok) x.push(v.id + ': ' + t); }
  falta(v.imagen && v.imagen.archivo, 'falta la imagen de la lista');
  falta(h && h.entrena, 'la habilidad no dice qué entrena');
  falta(v.prologo.every(function (x) { return !/\{recuerdo\}/.test(x.dice || '') || x.nuevo; }), 'un prólogo con {recuerdo} necesita «nuevo», para quien juega este viaje primero');
  falta(h, 'no existe la habilidad «' + v.habilidad + '»');
  ['titulo', 'portada', 'prologo', 'cierre', 'escena'].forEach(function (k) { falta(v[k], 'falta ' + k); });
  v.capitulos.forEach(function (c, i) {
    ['id', 't', 'intro', 'fin', 'finMal', 'img'].forEach(function (k) { falta(c[k], 'capítulo ' + (i + 1) + ' sin ' + k); });
    falta(i === v.capitulos.length - 1 || (c.entre && c.huella), 'capítulo ' + (i + 1) + ' sin entre o huella');
    falta(!c.dato || (c.dato.t && c.dato.p && c.dato.p.length), 'capítulo ' + (i + 1) + ' con un dato a medias');
    for (var n = 1; n <= 5; n++) falta(v.P.filter(function (p) { return p.c === i && p.n === n; }).length === 1, 'capítulo ' + (i + 1) + ' no tiene un solo problema de nivel ' + n);
  });
  v.P.concat(v.vuelven || []).forEach(function (p) {
    falta(!ids[p.id], p.id + ' está repetido'); ids[p.id] = 1;
    ['t', 'e', 'q', 'o', 'w', 'mal'].forEach(function (k) { falta(p[k], p.id + ' sin ' + k); });
    falta(p.h && p.h.length === 2, p.id + ' necesita dos ayudas: la señal y el paso juntos');
    falta(salidas(p).length === 1, p.id + ' tiene ' + salidas(p).length + ' salidas, y debe tener una');
    if (p.tipo === 'uno') falta(p.f.length === p.o.length && p.f.every(function (t, i) { return !!t === (i !== p.ok); }), p.id + ' no explica cada error');
    if (p.n === 3 || p.n === 4) falta(p.err && p.err.length === p.o.length && p.err.every(function (e, i) { return (e === 0) === (i === p.ok); }), p.id + ' no dice qué revela cada error');
    var hp = habilidades[habDe(v, p)]; falta(hp && hp.formas[p.n], p.id + ': su habilidad no tiene pistas de nivel ' + p.n);
  });
  (v.vuelven || []).forEach(function (p) { falta(p.hab && p.hab !== v.habilidad, p.id + ' debe venir de otra habilidad'); });
  falta(!(v.vuelven || []).length || (v.vuelvenEn || []).length === 2, 'falta decir después de qué problemas vuelven las trampas');
  return x;
}
var api = { FORMAS: FORMAS, PELDANOS: PELDANOS, registrar: registrar, habilidad: habilidad, viaje: viaje, problema: problema, habDe: habDe, estado: estado, revisar: revisar, salidas: salidas, secuencia: secuencia, validar: validar,
  lista: function () { return viajes; }, habilidades: habilidades };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.Contenido = api;
})(this);

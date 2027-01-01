/* Nave Ulises · motor: reglas del juego y de la medición. Sin IA, sin azar y sin reloj: lo mismo entra, lo mismo sale.
   Lleva dos estimaciones de nivel (1 a 5), cada una como un reparto de creencias:
     solo   lo que la persona logra sin ayuda (solo el primer intento, sin pistas)
     ayuda  lo que logra con pistas o en un segundo intento
   La distancia entre ambas es la zona de desarrollo próximo. Los parámetros son supuestos iniciales: se calibran con partidas reales. */
(function (raiz) {
'use strict';
var K = 1.4, B = 1.1, NOMBRES = ['', 'Ver', 'Separar', 'Dudar', 'Conectar', 'Crear'];
var AZAR = { 1: 1 / 3, 2: 1 / 16, 3: 1 / 4, 4: 1 / 4, 5: 0.05 };
/* Apuesta: [si acierta, si falla]. Conviene decir la verdad: «creo que sí» rinde más sobre 50 % y «lo juro» sobre 67 %. */
var APUESTAS = [{ id: 'tanteo', t: 'Voy a tientas', p: 0.35, paga: [1, 1] }, { id: 'creo', t: 'Creo que sí', p: 0.6, paga: [2, 0] }, { id: 'juro', t: 'Lo juro por Ítaca', p: 0.9, paga: [3, -2] }];
var INICIOS = [[0.5, 0.26, 0.14, 0.07, 0.03], [0.24, 0.36, 0.22, 0.12, 0.06], [0.1, 0.22, 0.34, 0.22, 0.12], [0.05, 0.12, 0.25, 0.33, 0.25], [0.2, 0.2, 0.2, 0.2, 0.2]];

function prob(persona, nivel) { var c = AZAR[nivel]; return c + (1 - c) / (1 + Math.exp(-(K * (persona - nivel) + B))); }
function norma(q) { var z = q.reduce(function (a, b) { return a + b; }, 0); return q.map(function (v) { return v / z; }); }
/* peso < 1: la respuesta informa menos (por ejemplo, un error tras más de 40 minutos seguidos). */
function actualiza(q, nivel, ok, peso) { return norma(q.map(function (v, i) { var p = prob(i + 1, nivel); return v * Math.pow(ok ? p : 1 - p, peso || 1); })); }
function media(q) { return q.reduce(function (a, v, i) { return a + v * (i + 1); }, 0); }
function moda(q) { return q.indexOf(Math.max.apply(null, q)) + 1; }
/* El tramo de niveles seguidos más corto que junta el 80 % de lo que cree el motor. */
function rango(q) {
  for (var ancho = 1; ancho <= 5; ancho++) { var mejor = null; for (var i = 0; i + ancho <= 5; i++) { var s = 0; for (var j = i; j < i + ancho; j++) s += q[j]; if (s >= 0.8 && (!mejor || s > mejor.s)) mejor = { s: s, a: i + 1, b: i + ancho }; } if (mejor) return [mejor.a, mejor.b]; }
  return [1, 5];
}
function predice(q, nivel) { return q.reduce(function (a, v, i) { return a + v * prob(i + 1, nivel); }, 0); }

function crear(inicio) { var q = INICIOS[inicio] || INICIOS[1]; return { v: 1, inicio: inicio, solo: q.slice(), ayuda: q.slice(), puntos: 0, hechos: [], saltos: [], ajustes: [] }; }

/* El siguiente problema: capítulo por capítulo, siempre del nivel 1 al 5. El mismo orden para todos permite comparar un viaje con el siguiente. */
function elegir(est, problemas) {
  var vistos = {}; est.hechos.concat(est.saltos).forEach(function (h) { vistos[h.id] = true; });
  var libres = problemas.filter(function (p) { return !vistos[p.id]; }); if (!libres.length) return null;
  var cap = Math.min.apply(null, libres.map(function (p) { return p.c; }));
  return libres.filter(function (p) { return p.c === cap; }).sort(function (a, b) { return a.n - b.n; })[0];
}
/* Pasar un problema no cuenta ni a favor ni en contra. */
function saltar(est, p) { var e = JSON.parse(JSON.stringify(est)); e.saltos.push({ id: p.id, n: p.n }); return e; }

/* r: { id, n, ok (primer intento), pri (esa primera respuesta), pistas (antes de responder), tot (pistas en total), apuesta (0-2), okFinal, intentos, seg, min (minutos seguidos de juego) } */
function registrar(est, r) {
  var e = JSON.parse(JSON.stringify(est)), sola = !r.pistas, a = APUESTAS[r.apuesta], logro = r.ok && sola, peso = !r.ok && r.min > 40 ? 0.5 : 1;
  var antes = predice(e.solo, r.n);
  if (sola) { e.solo = actualiza(e.solo, r.n, r.ok, peso); if (r.ok) e.ayuda = actualiza(e.ayuda, r.n, true); }
  if (!logro) e.ayuda = actualiza(e.ayuda, r.n, !!r.okFinal);
  var gana = (r.ok ? a.paga[0] : a.paga[1]) + (logro ? r.n : r.okFinal ? 1 : 0);
  e.puntos = Math.max(0, e.puntos + gana);
  e.hechos.push({ id: r.id, n: r.n, ok: !!r.ok, pistas: r.pistas, apuesta: r.apuesta, okFinal: !!r.okFinal, pri: r.pri === undefined ? null : r.pri, tot: r.tot || r.pistas || 0, intentos: r.intentos, seg: r.seg, min: r.min || 0, rey: Math.round(antes * 100) / 100, puntos: gana });
  return e;
}
/* «No me representa»: la palabra de la persona mueve la creencia, sin borrar la evidencia. */
function ajustar(est, hacia) { var e = JSON.parse(JSON.stringify(est)); e.solo = norma(e.solo.map(function (v, i) { return v * Math.exp(0.5 * hacia * (i + 1)); })); e.ajustes.push({ hacia: hacia, tras: e.hechos.length }); return e; }

function resumen(est) {
  var h = est.hechos, solos = h.filter(function (x) { return !x.pistas; }), s = moda(est.solo), con = h.filter(function (x) { return x.okFinal && (x.pistas || !x.ok); });
  /* «Con ayuda llegas a…» exige al menos dos logros con ayuda, y nunca pasa del nivel que de verdad resolvió así. */
  var a = con.length < 2 ? s : Math.max(s, Math.min(moda(est.ayuda), Math.max.apply(null, con.map(function (x) { return x.n; }))));
  var dicho = h.length ? h.reduce(function (t, x) { return t + APUESTAS[x.apuesta].p; }, 0) / h.length : 0, real = h.length ? h.filter(function (x) { return x.ok; }).length / h.length : 0;
  return { n: h.length, nivel: s, rango: rango(est.solo), conAyuda: a, apoyos: con.length, seguro: Math.max.apply(null, est.solo) >= 0.6, solos: solos.length, logrados: solos.filter(function (x) { return x.ok; }).length,
    pidio: h.filter(function (x) { return x.pistas; }).length, calibra: h.length < 5 ? 'pronto' : dicho - real > 0.2 ? 'confiado' : real - dicho > 0.2 ? 'modesto' : 'justo',
    corrige: h.filter(function (x) { return !x.ok; }).length, corregidos: h.filter(function (x) { return !x.ok && x.okFinal; }).length,
    sorpresas: h.filter(function (x) { return x.ok && !x.pistas && x.rey < 0.5; }).length };
}
var api = { NOMBRES: NOMBRES, APUESTAS: APUESTAS, AZAR: AZAR, prob: prob, media: media, moda: moda, rango: rango, predice: predice, crear: crear, elegir: elegir, registrar: registrar, saltar: saltar, ajustar: ajustar, resumen: resumen };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.Motor = api;
})(this);

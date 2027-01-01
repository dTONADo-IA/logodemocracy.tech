/* Rey Filósofo · lectura: convierte un viaje, de cualquier habilidad, en una hipótesis de aprendizaje que se puede discutir.
   Función pura: el mismo viaje da siempre la misma lectura. Sin IA. Cada carta trae su porqué y solo aparece si hay evidencia suficiente.
   Lo propio de cada habilidad está en habilidades/. La usan el juego (al terminar) y el perfil (desde la evidencia guardada). */
(function (raiz) {
'use strict';
var nodo = typeof module !== 'undefined' && module.exports;
var M = nodo ? require('./motor') : raiz.Motor, C = nodo ? require('./contenido') : raiz.Contenido;
var MIN = 8, FIRME = 20;
var PRACTICA = {
  confiado: 'Antes de afirmar algo con total seguridad, nombra un dato que te haría cambiar de opinión.',
  modesto: 'Cuando creas tener la respuesta, dila antes de buscarla. Después compara.'
};
function nom(n) { return M.NOMBRES[n].toLowerCase(); }
function veces(n) { return n + (n === 1 ? ' vez' : ' veces'); }
function mediana(a) { var b = a.slice().sort(function (p, q) { return p - q; }); return b.length ? b[Math.floor((b.length - 1) / 2)] : 0; }
function minus(t) { return t.charAt(0).toLowerCase() + t.slice(1); }

/* previo: la lectura del viaje anterior (para las trampas que vuelven). */
function leer(est, v, previo) {
  v = v || C.viaje(1);
  var H = C.habilidades[v.habilidad], NIVEL = H.nivel, prob = function (id) { return C.problema(v, id); };
  var r = M.resumen(est), h = est.hechos.filter(function (x) { return !x.aparte; }), vuelven = est.hechos.filter(function (x) { return x.aparte; }), cartas = [], practica = [], solo = function (x) { return x.ok && !x.pistas; };
  /* firme: se apoya en el viaje entero. Lo demás sale de pocos problemas y queda como primera señal, hasta que otro viaje lo confirme. */
  function carta(id, grupo, titulo, texto, porque, firme) { cartas.push({ id: id, grupo: grupo, titulo: titulo, texto: texto, porque: porque, firme: !!firme && r.n >= FIRME }); }
  if (r.n < MIN) return { n: r.n, listo: false, firme: false, resumen: r, cartas: [], practica: [], prediccion: null };

  var por = [1, 2, 3, 4, 5].map(function (n) { var l = h.filter(function (x) { return x.n === n; }); return { n: n, de: l.length, solo: l.filter(solo).length, con: l.filter(function (x) { return !solo(x) && x.okFinal; }).length }; });
  var conteo = function (p) { return p.solo + ' de ' + p.de; };

  var salto = null; por.forEach(function (p, i) { por.slice(i + 1).forEach(function (q) { var d = q.solo - p.solo; if (p.de === q.de && p.de >= 4 && d >= 2 && (!salto || d > salto[2])) salto = [p, q, d]; }); });

  /* ── Lo que veo ── */
  carta('nivel', 'veo', 'Hasta dónde llegas sin ayuda',
    H.al + ', te veo cerca del nivel ' + r.nivel + ' de 5, ' + nom(r.nivel) + '.' + (r.rango[0] === r.rango[1] ? '' : ' Podría ser entre el ' + r.rango[0] + ' y el ' + r.rango[1] + '.') + (salto ? ' Pero no fue parejo: te salió mejor ' + nom(salto[1].n) + ' que ' + nom(salto[0].n) + ', que es más simple.' : ''),
    ['Resueltos sin ayuda y al primer intento: ' + por.filter(function (p) { return p.de; }).map(function (p) { return nom(p.n) + ' ' + conteo(p); }).join(' · ') + '.'], true);
  var fuertes = por.filter(function (p) { return p.de >= 2 && p.solo / p.de >= 0.8; }), f = fuertes[fuertes.length - 1];
  if (f) carta('fuerte', 'veo', 'Lo que ya haces por tu cuenta', 'En este viaje pudiste ' + NIVEL[f.n] + ' casi siempre sin ayuda.', ['Lo hiciste sin ayuda ' + conteo(f) + '.']);

  /* ── Cómo decides ── */
  H.cartas({
    carta: carta, veces: veces, practica: function (x) { practica.push(x); },
    /* Los problemas de dos columnas: a = lo que iba en la primera; b = lo que iba en la segunda. */
    separa: function () {
      var z = { a: 0, b: 0, aMal: 0, bMal: 0, ejA: null, ejB: null };
      h.forEach(function (x) { var p = prob(x.id); if (!p || p.tipo !== 'separa' || !Array.isArray(x.pri)) return;
        p.ok.forEach(function (ok, i) { if (ok) { z.a++; if (x.pri[i] === 0) { z.aMal++; z.ejA = z.ejA || p.o[i]; } } else { z.b++; if (x.pri[i] === 1) { z.bMal++; z.ejB = z.ejB || p.o[i]; } } }); });
      return z;
    },
    /* Qué reveló cada primer error, y cuántos hubo por nivel. */
    errores: function () {
      var t = { de: [0, 0, 0, 0, 0, 0], ok: [0, 0, 0, 0, 0, 0] };
      h.forEach(function (x) { var p = prob(x.id); if (!p || !p.err || typeof x.pri !== 'number') return; t.de[x.n]++; if (x.ok) t.ok[x.n]++; else t[p.err[x.pri]] = (t[p.err[x.pri]] || 0) + 1; });
      return t;
    }
  });

  var ap = M.APUESTAS.map(function (a, i) { var l = h.filter(function (x) { return x.apuesta === i; }); return { t: a.t, n: l.length, ok: l.filter(function (x) { return x.ok; }).length }; });
  var sep = ap[2].n >= 3 && ap[0].n + ap[1].n >= 3 && ap[2].ok / ap[2].n - (ap[0].ok + ap[1].ok) / (ap[0].n + ap[1].n) >= 0.25;
  /* El promedio puede salir parejo y esconder que los juramentos fallan: eso manda. */
  var jura = ap[2].n >= 3 && ap[2].ok / ap[2].n < 0.6, calibra = jura ? 'confiado' : r.calibra;
  var SEGURO = { confiado: 'Apuestas más de lo que aciertas: la seguridad te llega un poco antes que la prueba.', modesto: 'Aciertas más de lo que apuestas: sabes más de lo que crees.', justo: 'Tu seguridad y tus aciertos van parejos: sabes bastante bien cuándo sabes.' };
  carta('confianza', 'decides', 'Cuánto confías en lo que respondes', (jura ? 'Cuando más seguridad sientes, más conviene revisar: varias veces juraste y no era.' : SEGURO[calibra]) + (sep && !jura ? ' Y cuando juras, casi siempre es por algo: hazle caso a esa diferencia.' : ''),
    ap.filter(function (a) { return a.n; }).map(function (a) { return 'Dijiste «' + a.t + '» ' + veces(a.n) + ' y acertaste ' + a.ok + '.'; }), !jura || ap[2].n >= 5);
  if (PRACTICA[calibra]) practica.push(calibra);

  var ma = h.filter(function (x) { return !x.ok; }), nv = ma.filter(function (x) { return x.okFinal && x.tot === x.pistas; }).length, cp = ma.filter(function (x) { return x.okFinal && x.tot > x.pistas; }).length, vs = ma.length - nv - cp;
  if (ma.length >= 3) {
    var mx = Math.max(nv, cp, vs);
    carta('tropiezo', 'decides', 'Qué haces cuando algo no sale', mx === nv ? 'Vuelves a mirar por tu cuenta y cambias de camino. Un error no te saca del problema.' : mx === cp ? 'Pides una pista y la aprovechas: usas la ayuda para pensar, no para terminar antes.' : 'Muchas veces miras la salida antes de buscar otro camino. Una pista te dejaría más adentro del problema.',
      ['De ' + ma.length + ' tropiezos, resolviste ' + nv + ' por tu cuenta, ' + cp + ' con una pista y en ' + vs + ' viste la salida.']);
  }
  var sb = h.filter(function (x) { return x.ok && x.seg > 2; }).map(function (x) { return x.seg; }), sm = ma.filter(function (x) { return x.seg > 2; }).map(function (x) { return x.seg; });
  /* el tiempo de un problema fallado incluye los reintentos: solo se compara si aun así fue menor */
  if (sb.length >= 5 && sm.length >= 4 && mediana(sm) < mediana(sb) * 0.8) carta('ritmo', 'decides', 'Tu ritmo', 'Los problemas que no te salieron son los que respondiste más rápido. Tal vez no faltó capacidad, sino pausa.', ['Tu tiempo habitual fue de ' + mediana(sb) + ' segundos cuando acertaste y de ' + mediana(sm) + ' cuando no.']);

  /* Con qué forma de ayuda lo logró: lo que hizo, no lo que dice que prefiere. */
  var F = C.FORMAS.map(function (x) { var l = h.concat(vuelven).filter(function (q) { return q.forma === x[0]; }); return { t: x[1], n: l.length, ok: l.filter(function (q) { return q.okFinal; }).length }; }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.ok - a.ok || b.n - a.n; });
  if (F.length && F.reduce(function (s, x) { return s + x.n; }, 0) >= 3 && F[0].ok >= 2 && (F.length === 1 || F[0].ok > F[1].ok)) carta('ayuda', 'decides', 'Qué ayuda te sirve', 'Cuando algo no sale, lo que más te ha servido es pedir ' + minus(F[0].t) + '.',
    F.map(function (x) { return 'Pediste ' + minus(x.t) + ' ' + veces(x.n) + ' y con eso lo resolviste ' + x.ok + '.'; }));

  /* ── Dónde creces ── */
  /* La misma trampa vuelve en cada capítulo con otro disfraz: si al comienzo pidió ayuda y después ya no, la zona se movió. */
  var movio = null;
  [5, 4, 3, 2, 1].forEach(function (n) { if (movio) return; var l = h.filter(function (x) { return x.n === n; }), i = 0, u = -1;
    l.forEach(function (x, j) { if (!solo(x)) u = j; }); if (u >= 0 && u <= l.length - 3) movio = { n: n, antes: l[u], veces: l.length - 1 - u }; });
  if (movio) { var pa = prob(movio.antes.id); carta('movio', 'creces', 'Tu zona se movió', 'Al comienzo necesitaste ayuda para ' + NIVEL[movio.n] + '. Después lo lograste por tu cuenta.',
    ['En «' + pa.t + '» necesitaste apoyo. La misma trampa volvió ' + veces(movio.veces) + ' más, con otro disfraz, y la viste sin ayuda.']); }
  var zona = por.filter(function (p) { return p.con >= 2; }).sort(function (a, b) { return b.con - a.con || a.n - b.n; })[0], dificil = por.filter(function (p) { return p.de >= 2 && p.solo / p.de < 0.5; })[0];
  if (zona) carta('zona', 'creces', 'Donde más puedes crecer ahora', 'Con un poco de ayuda logras ' + NIVEL[zona.n] + '. Ahí conviene insistir: no es fácil, pero ya está a tu alcance.', ['En ' + nom(zona.n) + ' resolviste ' + conteo(zona) + ' sin ayuda, y ' + zona.con + ' más con una pista o en otro intento.']);
  else if (dificil) carta('zona', 'creces', 'Lo que todavía cuesta', 'Por ahora te cuesta ' + NIVEL[dificil.n] + ', incluso con pistas. Vale la pena volver a eso con problemas más cercanos a tu vida.', ['En ' + nom(dificil.n) + ' resolviste ' + conteo(dificil) + ' sin ayuda.']);
  else if (r.n >= FIRME && r.logrados / r.n >= 0.85) carta('zona', 'creces', 'Este viaje te quedó corto', 'Casi no necesitaste ayuda, así que todavía no conozco tu límite. Necesito problemas más difíciles para encontrarlo.', ['Resolviste ' + r.logrados + ' de ' + r.n + ' sin ayuda.']);
  if (zona || dificil) practica.push('n' + (zona || dificil).n);
  var cap = function (a) { var l = h.filter(function (x) { var p = prob(x.id); return p && a.indexOf(p.c) >= 0; }); return { de: l.length, solo: l.filter(solo).length, min: Math.max.apply(null, [0].concat(l.map(function (x) { return x.min || 0; }))) }; }, a = cap([0, 1]), b = cap([3, 4]);
  if (a.de === 10 && b.de === 10 && Math.abs(b.solo - a.solo) >= 3 && !(movio && b.solo > a.solo)) {
    var sube = b.solo > a.solo;
    carta('cambio', 'creces', sube ? 'Cambiaste durante el viaje' : 'El final te costó más', sube ? 'Resolviste más por tu cuenta hacia el final. Puede ser que ya conocieras el juego, o que empezaras a mirar distinto: lo sabremos en el próximo viaje.' : b.min > 40 ? 'Hacia el final resolviste menos por tu cuenta, y llevabas mucho rato jugando. Lo más probable es cansancio, no un retroceso.' : 'Hacia el final resolviste menos por tu cuenta. Con un solo viaje no sé si fue el tema o el momento.',
      ['Sin ayuda: ' + a.solo + ' de 10 en los dos primeros capítulos y ' + b.solo + ' de 10 en los dos últimos.']);
  }

  /* ── Lo que volvió del viaje anterior ── */
  if (vuelven.length) {
    var sin = vuelven.filter(solo), ap0 = previo && previo.prediccion ? vuelven.filter(function (x) { return x.n === previo.prediccion.n; })[0] : null;
    carta('vuelta', 'veo', 'Lo que volvió', (sin.length === vuelven.length ? 'En este viaje volvieron trampas del anterior, con otro disfraz. Las viste sin ayuda.' : sin.length ? 'En este viaje volvieron trampas del anterior, con otro disfraz. Una la viste sin ayuda; la otra todavía te cuesta.' : 'En este viaje volvieron trampas del anterior, con otro disfraz. Todavía necesitas apoyo para verlas.') +
      (ap0 ? solo(ap0) === previo.prediccion.solo ? ' Era lo que yo esperaba.' : solo(ap0) ? ' Yo aposté que necesitarías ayuda, y me equivoqué.' : ' Yo aposté que lo harías por tu cuenta, y me equivoqué.' : ''),
      vuelven.map(function (x) { var p = prob(x.id); return '«' + p.t + '» (' + nom(x.n) + '): ' + (solo(x) ? 'sin ayuda.' : x.okFinal ? 'con ayuda o en otro intento.' : 'viste la salida.'); }));
  }

  /* ── Una apuesta que el próximo viaje puede desmentir ── */
  var n = r.nivel, sera = M.predice(est.solo, n) >= 0.5, otro = n < 5 ? n + 1 : 4, K = n < 5 && M.predice(est.solo, n) > 0.75 ? { n: otro, solo: M.predice(est.solo, otro) >= 0.5 } : { n: n, solo: sera };
  return { n: r.n, listo: true, firme: r.n >= FIRME, resumen: r, calibra: calibra, cartas: cartas, habilidad: H, nivel: r.nivel,
    practica: practica.filter(function (x, i) { return practica.indexOf(x) === i; }).slice(0, 2).map(function (x) { return H.practica[x] || PRACTICA[x]; }),
    prediccion: { n: K.n, solo: K.solo, texto: 'Si te vuelvo a poner ante una trampa del nivel ' + nom(K.n) + ', con otro disfraz, creo que ' + (K.solo ? 'la verás sin ayuda.' : 'necesitarás un empujón.') + ' Si me equivoco, mejor: uno de los dos aprendió algo.' } };
}
/* La memoria del Rey: una sola cosa del viaje anterior, dicha por lo que pasó y no como consejo. */
function recuerdo(est, v) {
  if (!est || !v) return 'Mira sin apuro.';
  var h = est.hechos.filter(function (x) { return !x.aparte; }), T = function (x) { return C.problema(v, x.id).t; };
  var j = h.filter(function (x) { return x.apuesta === 2 && !x.ok; })[0], u = h.filter(function (x) { return !x.ok && x.okFinal; }).pop(), b = h.filter(function (x) { return x.ok && !x.pistas; }).sort(function (p, q) { return q.n - p.n; })[0];
  if (u) return 'Me acuerdo de «' + T(u) + '»: la primera respuesta no era, y no te fuiste.';
  if (j) return 'Me acuerdo de «' + T(j) + '»: lo habrías jurado, y no era. Nos pasa a los dos.';
  return b ? 'Me acuerdo de «' + T(b) + '»: lo viste antes que yo.' : 'Mira sin apuro.';
}
var api = { leer: leer, recuerdo: recuerdo, MIN: MIN, FIRME: FIRME };
if (nodo) module.exports = api; else raiz.Lectura = api;
})(this);

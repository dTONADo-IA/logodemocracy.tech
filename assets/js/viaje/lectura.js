/* Nave Ulises · lectura: convierte un viaje en una hipótesis de aprendizaje que se puede discutir.
   Función pura: el mismo viaje da siempre la misma lectura. Sin IA. Cada carta trae su porqué y solo aparece si hay evidencia suficiente.
   La usan el juego (al terminar) y el perfil del Rey Filósofo (desde la evidencia guardada). La copia de assets/js/viaje debe ser idéntica. */
(function (raiz) {
'use strict';
var nodo = typeof module !== 'undefined' && module.exports;
var M = nodo ? require('./motor') : raiz.Motor, V = nodo ? require('./problemas') : raiz.Viaje;
var MIN = 8, FIRME = 20;
var NIVEL = ['', 'notar cuándo alguien da algo por supuesto', 'separar lo que sabes de lo que supones', 'elegir la pregunta que distingue dos explicaciones', 'ver qué cosas no pueden ser ciertas a la vez', 'armar un plan que cumple todas las condiciones'];
var PRACTICA = {
  supone: 'Antes de repetir una noticia, di qué parte sabes y qué parte supones.',
  desconfia: 'Cuando dudes de todo, busca un dato que puedas comprobar en un minuto y apóyate en él.',
  misma: 'Antes de hacer una pregunta, imagina cómo respondería quien dice la verdad y cómo quien miente. Si la respuesta es la misma, cambia la pregunta.',
  demas: 'Cuando llegues a una conclusión, pregúntate qué otra cosa explicaría lo mismo.',
  confiado: 'Antes de afirmar algo con total seguridad, nombra un dato que te haría cambiar de opinión.',
  modesto: 'Cuando creas tener la respuesta, dila antes de buscarla. Después compara.',
  n1: 'Toma un titular de hoy y escribe qué da por supuesto.', n2: 'De una conversación de hoy, anota dos cosas que sabes y dos que supones.',
  n3: 'Ante dos explicaciones de lo mismo, busca el dato que solo calza con una.', n4: 'Junta dos versiones de un mismo hecho y busca qué no puede ser cierto en ambas.',
  n5: 'En tu próxima decisión, anota las condiciones y parte por la que menos opciones deja.'
};
function nom(n) { return M.NOMBRES[n].toLowerCase(); }
function veces(n) { return n + (n === 1 ? ' vez' : ' veces'); }
function mediana(a) { var b = a.slice().sort(function (p, q) { return p - q; }); return b.length ? b[Math.floor((b.length - 1) / 2)] : 0; }
function prob(id) { for (var i = 0; i < V.P.length; i++) if (V.P[i].id === id) return V.P[i]; return null; }

function leer(est) {
  var r = M.resumen(est), h = est.hechos, cartas = [], practica = [], solo = function (x) { return x.ok && !x.pistas; };
  function carta(id, grupo, titulo, texto, porque) { cartas.push({ id: id, grupo: grupo, titulo: titulo, texto: texto, porque: porque }); }
  if (r.n < MIN) return { n: r.n, listo: false, firme: false, resumen: r, cartas: [], practica: [], prediccion: null };

  var por = [1, 2, 3, 4, 5].map(function (n) { var l = h.filter(function (x) { return x.n === n; }); return { n: n, de: l.length, solo: l.filter(solo).length, con: l.filter(function (x) { return !solo(x) && x.okFinal; }).length }; });
  var conteo = function (p) { return p.solo + ' de ' + p.de; };

  var salto = null; por.forEach(function (p, i) { por.slice(i + 1).forEach(function (q) { var d = q.solo - p.solo; if (p.de === q.de && p.de >= 4 && d >= 2 && (!salto || d > salto[2])) salto = [p, q, d]; }); });

  /* ── Lo que veo ── */
  carta('nivel', 'veo', 'Hasta dónde llegas sin ayuda',
    'Al examinar lo que otros dan por hecho, te veo cerca del nivel ' + r.nivel + ' de 5, ' + nom(r.nivel) + '.' + (r.rango[0] === r.rango[1] ? '' : ' Podría ser entre el ' + r.rango[0] + ' y el ' + r.rango[1] + '.') + (salto ? ' Pero no fue parejo: te salió mejor ' + nom(salto[1].n) + ' que ' + nom(salto[0].n) + ', que es más simple.' : ''),
    ['Resueltos sin ayuda y al primer intento: ' + por.filter(function (p) { return p.de; }).map(function (p) { return nom(p.n) + ' ' + conteo(p); }).join(' · ') + '.']);
  var fuertes = por.filter(function (p) { return p.de >= 2 && p.solo / p.de >= 0.8; }), f = fuertes[fuertes.length - 1];
  if (f) carta('fuerte', 'veo', 'Lo que ya es tuyo', 'Cuando hay que ' + NIVEL[f.n] + ', no necesitas a nadie.', ['Lo hiciste sin ayuda ' + conteo(f) + '.']);

  /* ── Cómo decides ── */
  var su = 0, he = 0, nsu = 0, nhe = 0, ejS = null, ejH = null;
  h.forEach(function (x) { var p = prob(x.id); if (!p || p.tipo !== 'separa' || !Array.isArray(x.pri)) return;
    p.ok.forEach(function (v, i) { if (v) { nhe++; if (x.pri[i] === 0) { he++; ejH = ejH || p.o[i]; } } else { nsu++; if (x.pri[i] === 1) { su++; ejS = ejS || p.o[i]; } } }); });
  if (nsu + nhe >= 8) {
    var pq = ['De ' + nsu + ' suposiciones, diste ' + su + ' por sabidas.' + (ejS ? ' Por ejemplo, «' + ejS + '».' : ''), 'De ' + nhe + ' hechos, tomaste ' + he + ' por suposiciones.' + (ejH ? ' Por ejemplo, «' + ejH + '».' : '')];
    if (su >= 2 && su > he) { carta('suposiciones', 'decides', 'Lo que sabes y lo que supones', 'A veces das por sabido algo que solo suponías. Suele pasar cuando la idea suena razonable.', pq); practica.push('supone'); }
    else if (he >= 2 && he > su) { carta('suposiciones', 'decides', 'Lo que sabes y lo que supones', 'A veces desconfías incluso de lo que sí está comprobado. Dudar sirve, hasta que te deja sin suelo.', pq); practica.push('desconfia'); }
    else if (su + he <= 2) carta('suposiciones', 'decides', 'Lo que sabes y lo que supones', 'Separas bien lo que sabes de lo que supones, aunque una idea suene razonable.', pq);
  }
  var t = {}, l3 = 0, l4 = 0, ok3 = 0, ok4 = 0;
  h.forEach(function (x) { var p = prob(x.id); if (!p || !p.err || typeof x.pri !== 'number') return; if (x.n === 3) { l3++; if (x.ok) ok3++; } else { l4++; if (x.ok) ok4++; } if (!x.ok) t[p.err[x.pri]] = (t[p.err[x.pri]] || 0) + 1; });
  if (l3 >= 2) {
    if ((t.misma || 0) >= 2) { carta('preguntas', 'decides', 'Cómo pones a prueba una idea', 'Al comprobar algo, a veces eliges una prueba que daría lo mismo en los dos casos. Tranquiliza, pero no aclara.', ['Te pasó ' + veces(t.misma) + ' en ' + l3 + ' situaciones.']); practica.push('misma'); }
    else if (ok3 / l3 >= 0.75) carta('preguntas', 'decides', 'Cómo pones a prueba una idea', 'Encuentras la pregunta que de verdad separa dos explicaciones, en vez de la que solo tranquiliza.', ['La elegiste al primer intento ' + ok3 + ' de ' + l3 + '.']);
  }
  var de = (t.demas || 0) + (t.confirma || 0);
  if (l4 >= 2 && de >= 2) { carta('conclusiones', 'decides', 'Hasta dónde llevas una conclusión', 'A veces concluyes un poco más de lo que los datos permiten. La respuesta suena bien, pero deja afuera otra explicación posible.', ['Te pasó ' + veces(de) + ' en ' + l4 + ' situaciones.']); practica.push('demas'); }
  else if (l4 >= 2 && ok4 / l4 >= 0.75) carta('conclusiones', 'decides', 'Hasta dónde llevas una conclusión', 'Cuando varios datos chocan, concluyes solo lo que se puede asegurar. No rellenas lo que falta.', ['Lo hiciste al primer intento ' + ok4 + ' de ' + l4 + '.']);

  var ap = M.APUESTAS.map(function (a, i) { var l = h.filter(function (x) { return x.apuesta === i; }); return { t: a.t, n: l.length, ok: l.filter(function (x) { return x.ok; }).length }; });
  var sep = ap[2].n >= 3 && ap[0].n + ap[1].n >= 3 && ap[2].ok / ap[2].n - (ap[0].ok + ap[1].ok) / (ap[0].n + ap[1].n) >= 0.25;
  /* El promedio puede salir parejo y esconder que los juramentos fallan: eso manda. */
  var jura = ap[2].n >= 3 && ap[2].ok / ap[2].n < 0.6, calibra = jura ? 'confiado' : r.calibra;
  var C = { confiado: 'Apuestas más de lo que aciertas: la seguridad te llega un poco antes que la prueba.', modesto: 'Aciertas más de lo que apuestas: sabes más de lo que crees.', justo: 'Tu seguridad y tus aciertos van parejos: sabes bastante bien cuándo sabes.' };
  carta('confianza', 'decides', 'Cuánto confías en lo que respondes', (jura ? 'Cuando más seguridad sientes, más conviene revisar: varias veces juraste y no era.' : C[calibra]) + (sep && !jura ? ' Y cuando juras, casi siempre es por algo: hazle caso a esa diferencia.' : ''),
    ap.filter(function (a) { return a.n; }).map(function (a) { return 'Dijiste «' + a.t + '» ' + veces(a.n) + ' y acertaste ' + a.ok + '.'; }));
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

  /* ── Dónde creces ── */
  var zona = por.filter(function (p) { return p.con >= 2; }).sort(function (a, b) { return b.con - a.con || a.n - b.n; })[0], dificil = por.filter(function (p) { return p.de >= 2 && p.solo / p.de < 0.5; })[0];
  if (zona) carta('zona', 'creces', 'Donde más puedes crecer ahora', 'Con un poco de ayuda logras ' + NIVEL[zona.n] + '. Ahí conviene insistir: no es fácil, pero ya está a tu alcance.', ['En ' + nom(zona.n) + ' resolviste ' + conteo(zona) + ' sin ayuda, y ' + zona.con + ' más con una pista o en otro intento.']);
  else if (dificil) carta('zona', 'creces', 'Lo que todavía cuesta', 'Por ahora te cuesta ' + NIVEL[dificil.n] + ', incluso con pistas. Vale la pena volver a eso con problemas más cercanos a tu vida.', ['En ' + nom(dificil.n) + ' resolviste ' + conteo(dificil) + ' sin ayuda.']);
  else if (r.n >= FIRME && r.logrados / r.n >= 0.85) carta('zona', 'creces', 'Este viaje te quedó corto', 'Casi no necesitaste ayuda, así que todavía no conozco tu límite. Necesito problemas más difíciles para encontrarlo.', ['Resolviste ' + r.logrados + ' de ' + r.n + ' sin ayuda.']);
  if (zona || dificil) practica.push('n' + (zona || dificil).n);
  var cap = function (a) { var l = h.filter(function (x) { var p = prob(x.id); return p && a.indexOf(p.c) >= 0; }); return { de: l.length, solo: l.filter(solo).length, min: Math.max.apply(null, [0].concat(l.map(function (x) { return x.min || 0; }))) }; }, a = cap([0, 1]), b = cap([3, 4]);
  if (a.de === 10 && b.de === 10 && Math.abs(b.solo - a.solo) >= 3) {
    var sube = b.solo > a.solo;
    carta('cambio', 'creces', sube ? 'Cambiaste durante el viaje' : 'El final te costó más', sube ? 'Resolviste más por tu cuenta hacia el final. Puede ser que ya conocieras el juego, o que empezaras a mirar distinto: lo sabremos en el próximo viaje.' : b.min > 40 ? 'Hacia el final resolviste menos por tu cuenta, y llevabas mucho rato jugando. Lo más probable es cansancio, no un retroceso.' : 'Hacia el final resolviste menos por tu cuenta. Con un solo viaje no sé si fue el tema o el momento.',
      ['Sin ayuda: ' + a.solo + ' de 10 en los dos primeros capítulos y ' + b.solo + ' de 10 en los dos últimos.']);
  }

  /* ── Una apuesta que el próximo viaje puede desmentir ── */
  var pr = [1, 2, 3, 4, 5].map(function (n) { return { n: n, p: M.predice(est.solo, n) }; }).sort(function (p, q) { return Math.abs(p.p - 0.6) - Math.abs(q.p - 0.6) || q.n - p.n; })[0], k = Math.max(1, Math.min(4, Math.round(pr.p * 5)));
  return { n: r.n, listo: true, calibra: calibra, firme: r.n >= FIRME, resumen: r, cartas: cartas,
    practica: practica.filter(function (x, i) { return practica.indexOf(x) === i; }).slice(0, 2).map(function (x) { return PRACTICA[x]; }),
    prediccion: { n: pr.n, de: 5, espero: k, texto: 'Si en el próximo viaje te doy cinco problemas del nivel ' + nom(pr.n) + ', creo que resolverás ' + k + ' sin ayuda. Si son más, cambiaste o yo me equivoqué. Las dos cosas me sirven.' } };
}
var api = { leer: leer, MIN: MIN, FIRME: FIRME };
if (nodo) module.exports = api; else raiz.Lectura = api;
})(this);

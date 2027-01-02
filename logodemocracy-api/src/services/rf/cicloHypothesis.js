// logodemocracy-api/src/services/rf/cicloHypothesis.js
//
// Qué hace la persona con lo que una prótesis cognitiva le entrega. Función pura, sin IA: la misma evidencia da la misma hipótesis.
// Mide la zona de desarrollo próximo de cada gesto: lo hace ante una pregunta abierta (sola), o después de una pregunta o una pista (con ayuda).
'use strict';
var K = require('./ciclo');
var ORDEN = ['comprende', 'evalua', 'problematiza', 'transforma'];
var DIA = 864e5;
function lista(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join('; ') + '; y ' + a[a.length - 1]; }
function hace(k) { return K.GESTOS[k].hace; }
function veces(n) { return n + (n === 1 ? ' vez' : ' veces'); }
function dia(t) { return Math.floor(t / DIA); }

function leer(evs) {
  var de = function (k) { return evs.filter(function (e) { return e.kind === k; }); }, g = de('ciclo_gesto').filter(function (e) { return K.GESTOS[e.observation.gesto]; });
  var z = { g: g, ciclos: {}, modulos: {} };
  ORDEN.forEach(function (k) {
    var l = g.filter(function (e) { return e.observation.gesto === k; });
    z[k] = { n: l.length, solo: l.filter(function (e) { return !e.help_level; }), con: l.filter(function (e) { return e.help_level > 0; }) };
  });
  g.forEach(function (e) { var c = e.context || {}; (z.ciclos[c.episodeId] = z.ciclos[c.episodeId] || { id: c.episodeId, modulo: c.module, tema: c.documentTitle || null, t: e.t, gestos: [] }).gestos.push(e.observation.gesto); z.ciclos[c.episodeId].t = Math.max(z.ciclos[c.episodeId].t, e.t); z.modulos[c.module] = 1; });
  return z;
}

function build(evs, u) {
  var out = [], z = leer(evs), ids = function (l) { return u.uniq(l.map(function (e) { return e.id; })); }, ult = function (l) { return l.reduce(function (m, e) { return Math.max(m, e.t); }, 0); };
  function h(key, hab, nombre, titulo, afirmacion, estado, porque, l, extra) {
    out.push(Object.assign({ key: key, tipo: 'forma', ambito: 'dialogo', habilidad: hab, habilidad_nombre: nombre, documentId: null, titulo: titulo, afirmacion: afirmacion, estado: estado, porque: porque, evidencia_ids: ids(l), _t: ult(l) }, extra || {}));
  }
  var D = 'Qué haces con lo que te entrega una IA';
  if (z.g.length) {
    var solo = ORDEN.filter(function (k) { return z[k].solo.length; }), con = ORDEN.filter(function (k) { return !z[k].solo.length && z[k].con.length; }), n = Object.keys(z.ciclos).length;
    h('dialogar:zona', 'dialogar', D, 'Cómo piensas un resultado',
      ((solo.length ? 'Por tu cuenta sabes ' + lista(solo.map(hace)) + '. ' : '') + (con.length ? 'Con una pregunta o una pista ' + (solo.length ? 'también ' : '') + 'logras ' + lista(con.map(hace)) + '. Ahí está tu zona de desarrollo próximo.' : '')).trim(),
      z.g.length >= 4 && n >= 2 ? 'sostenida' : 'inicial',
      ORDEN.filter(function (k) { return z[k].n; }).map(function (k) { var e = z[k].solo[0] || z[k].con[0]; var m = hace(k); return m.charAt(0).toUpperCase() + m.slice(1) + ': ' + [z[k].solo.length && veces(z[k].solo.length) + ' por tu cuenta', z[k].con.length && veces(z[k].con.length) + ' con ayuda'].filter(Boolean).join(' y ') + '.' + (e.observation.texto ? ' Por ejemplo, dijiste: «' + e.observation.texto + '».' : ''); })
        .concat('Pasó en ' + u.uniq(Object.keys(z.modulos)).map(function (m) { return K.MODULOS[m] || m; }).join(', ') + ', según la interpretación del tutor (IA).'),
      z.g, { tipo: 'zdp', zona: solo.length === 4 ? 'autonomia' : 'zdp', zona_nombre: u.ZONES[solo.length === 4 ? 'autonomia' : 'zdp'].nombre, solo: solo.length, con: con.length, gestos_solo: solo, gestos_con: con });
    // La zona se movió: antes con ayuda y, otro día, por su cuenta en otro ciclo.
    var m = null; ORDEN.forEach(function (k) { z[k].con.forEach(function (a) { z[k].solo.forEach(function (b) { if (dia(b.t) > dia(a.t) && b.context.episodeId !== a.context.episodeId) m = { k: k, a: a, b: b }; }); }); });
    if (m) h('dialogar:movio', 'dialogar', D, 'Ahora lo haces sin ayuda', 'Antes necesitabas una pregunta para ' + hace(m.k) + '. Después lo hiciste por tu cuenta.', 'sostenida',
      ['El ' + u.fecha(m.a.t) + ' lo lograste con ayuda en ' + K.MODULOS[m.a.context.module] + '. El ' + u.fecha(m.b.t) + ' lo hiciste por tu cuenta en ' + K.MODULOS[m.b.context.module] + '.'], [m.a, m.b]);
  }
  var c = evs.filter(function (e) { return e.kind === 'ciclo_cotejo'; }), ok = c.filter(function (e) { return e.observation.anticipo !== 'lejos'; });
  if (c.length >= 2) h('dialogar:anticipa', 'dialogar', D, 'Lo que piensas antes de ver un resultado', ok.length * 2 > c.length ? 'Antes de ver un resultado, tu idea suele andar cerca. Vale la pena decirla primero.' : ok.length * 2 === c.length ? 'Antes de ver un resultado, a veces tu idea anda cerca y a veces no. Decirla primero te deja ver la diferencia.' : 'Los resultados suelen sorprenderte. Decir antes lo que piensas te ayuda a notar qué cambió.',
    c.length >= 4 ? 'sostenida' : 'inicial', ['Anticipaste ' + veces(c.length) + ' y estuviste cerca ' + veces(ok.length) + ', según el tutor (IA).'], c);
  var r = evs.filter(function (e) { return e.kind === 'ciclo_retoma'; }), q = r.filter(function (e) { return K.GESTOS[e.observation.gesto]; });
  if (r.length) h('dialogar:retoma', 'dialogar', D, 'Lo que recuerdas días después', q.length * 2 >= r.length ? 'Días después, logras retomar una idea y pensarla sin ayuda.' : 'Después de unos días te cuesta retomar una idea sin ayuda. Volver a ella, aunque sea un minuto, ayuda a que no se olvide.',
    r.length >= 3 ? 'sostenida' : 'inicial', ['Volviste a una idea ' + veces(r.length) + '. Lograste pensarla sin ayuda ' + veces(q.length) + '.'], r);
  var p = evs.filter(function (e) { return e.kind === 'matematica_ejercicio' && typeof e.observation.confianza === 'number'; }), alto = p.filter(function (e) { return e.observation.confianza === 2; }), bien = alto.filter(function (e) { return e.observation.ok && e.observation.intentos === 1 && !e.observation.pistas; });
  if (alto.length >= 4) h('matematica:confianza', 'matematica', 'Cómo razonas con números', 'Cuánto confías en tu respuesta', bien.length / alto.length >= 0.75 ? 'Cuando dices que sabes la respuesta, casi siempre aciertas.' : 'A veces dices que sabes la respuesta y no aciertas. Conviene revisar una vez más.',
    alto.length >= 8 ? 'sostenida' : 'inicial', ['Dijiste «lo sé» ' + veces(alto.length) + ' y acertaste al primer intento ' + veces(bien.length) + '.'], alto);

  // Ágora: no lo interpreta una IA. Lo confirma la persona con la que conversó.
  var a = evs.filter(function (e) { return e.kind === 'agora_reformulacion'; }), si = a.filter(function (e) { return e.observation.confirmada === true; });
  if (a.length) h('perspectiva:agora', 'perspectiva', 'Cómo te pones en el lugar de otro', 'Entender a quien conversa contigo', si.length * 2 >= a.length ? 'Cuando dices con tus palabras lo que otra persona piensa, suele confirmar que la entendiste.' : 'Cuando dices con tus palabras lo que otra persona piensa, suele precisarte algo. Vale la pena preguntarle qué faltó.',
    a.length >= 3 ? 'sostenida' : 'inicial', ['En Ágora, la otra persona confirmó que la entendiste ' + veces(si.length) + ' de ' + a.length + '.'], a, { confirmadas: si.length, de: a.length });

  // Clío: cada investigación cuenta una vez, con su última revisión.
  var inv = {}; evs.forEach(function (e) { if (e.kind === 'clio_revision' && e.observation.tema) { var i = inv[e.observation.tema] = inv[e.observation.tema] || { l: [] }; i.l.push(e); } });
  var I = Object.keys(inv).map(function (k) { return inv[k].l; }), ver = I.filter(function (l) { return l.some(function (e) { return e.observation.version === true; }); }), cor = I.filter(function (l) { var x = l[0].observation, y = l[l.length - 1].observation; return l.length > 1 && x.avisos > 0 && y.avisos < x.avisos && y.veo !== x.veo; });
  if (I.length) h('causas:clio', 'causas', 'Cómo explicas por qué pasa algo', 'Cómo investigas', (ver.length * 2 >= I.length ? 'Al investigar, buscas también lo que va en contra de tu idea.' : 'Al investigar, sueles quedarte con las piezas que apoyan tu idea. Buscar la otra versión la haría más firme.') + (cor.length ? ' Y corriges tu conclusión cuando no calza con las piezas.' : ''),
    I.length >= 3 ? 'sostenida' : 'inicial', ['De ' + I.length + (I.length === 1 ? ' investigación' : ' investigaciones') + ' en Clío, incluiste la otra versión en ' + ver.length + ' y corregiste tu conclusión en ' + cor.length + '.'], [].concat.apply([], I), { version: ver.length, de: I.length });
  // Céfiro: cada investigación cuenta una vez, con su última versión. Solo llega si había piezas de los dos lados para elegir.
  var ce = {}; evs.forEach(function (e) { if (e.kind === 'cefiro_lados') ce[(e.context || {}).episodeId] = e; });
  var X = Object.keys(ce).map(function (k) { return ce[k]; }), dos = X.filter(function (e) { return e.observation.dos === true; });
  if (X.length) h('causas:cefiro', 'causas', 'Cómo explicas por qué pasa algo', 'Cómo miras una guerra', dos.length * 2 >= X.length ? 'Para entender una guerra, miras lo que la trae y también lo que la ha frenado.' : 'Para entender una guerra, sueles mirar un solo lado: lo que la trae o lo que la ha frenado. Se entiende mejor con los dos.',
    X.length >= 3 ? 'sostenida' : 'inicial', ['De ' + X.length + (X.length === 1 ? ' investigación' : ' investigaciones') + ' en Céfiro, usaste los dos lados en ' + dos.length + '.'], X, { dos: dos.length, de: X.length });
  return out;
}

/** El gesto que sigue: el que ya logra con ayuda; si no hay, el primero que todavía no aparece. */
function sigue(hipotesis) {
  var h = hipotesis.filter(function (x) { return x.key === 'dialogar:zona' && x.estado !== 'cuestionada'; })[0];
  if (!h) return 'evalua';
  return h.gestos_con[0] || ORDEN.filter(function (k) { return h.gestos_solo.indexOf(k) < 0; })[0] || 'transforma';
}
/** Conversaciones de hace días que conviene retomar sin ayuda, la más antigua primero. */
function pendientes(evs) {
  var hechas = {}; evs.forEach(function (e) { if (e.kind === 'ciclo_retoma') hechas[e.context.episodeId] = 1; });
  var c = leer(evs).ciclos;
  return Object.keys(c).filter(function (k) { return !hechas[k]; }).map(function (k) { return c[k]; }).sort(function (a, b) { return a.t - b.t; });
}
module.exports = { build: build, sigue: sigue, pendientes: pendientes, ORDEN: ORDEN };

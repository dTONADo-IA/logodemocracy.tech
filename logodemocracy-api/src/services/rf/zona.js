// logodemocracy-api/src/services/rf/zona.js
//
// La regla común de toda la plataforma: la menor ayuda que le sirve a esta persona, ahora, en esta habilidad.
// Zona de desarrollo próximo (Vygotsky): lo que hoy logra con apoyo, mañana lo logra sola. Por eso la ayuda
// parte un peldaño por debajo de la última que necesitó, y se retira cuando deja de hacer falta.
//
// Función pura y determinista, sin IA. Trabaja por habilidad: nadie tiene «un nivel» único.
// Solo usa hipótesis que la persona no cuestionó.

'use strict';

var DIA = 864e5;
var DIAS_PARA_RETOMAR = 2;      // se vuelve a probar sin ayuda cuando ya no es solo memoria inmediata
// Para el tutor, los nombres de los niveles. Para la persona, una frase que se entiende sola.
var COMPARAR = { 1: 'la superficie', 2: 'la estructura', 3: 'la pauta que conecta' };
var COMPARAR_FRASE = { 1: 'Al comparar, encuentras parecidos que se ven a simple vista.', 2: 'Al comparar, encuentras parecidos en cómo funcionan las cosas.', 3: 'Al comparar, encuentras la idea de fondo que une a dos cosas.' };
var COMPARAR_SIGUE = { 1: 'Prueba a encontrar en qué se parece el funcionamiento de dos cosas que conozcas bien.', 2: 'Prueba a encontrar la idea de fondo que une a dos cosas que conozcas bien.' };

function usable(h) { return !!h && h.estado !== 'cuestionada'; }
function buscar(r, key) { return ((r && r.hipotesis) || []).filter(function (h) { return h.key === key; })[0]; }

/**
 * Con cuánta ayuda partir. intentos: [{ nivel: 0-3, ok }] en orden, el más reciente al final.
 * Peldaños: 0 lo intenta sin pista · 1 pista · 2 apoyo guiado. La explicación completa siempre se puede pedir.
 */
function partida(intentos) {
  var n = (intentos || []).length, u = n ? intentos[n - 1] : null, a = n > 1 ? intentos[n - 2] : null;
  if (!u) return { peldano: 1, razon: 'sin_datos' };
  if (!u.ok) return u.nivel === 0 ? { peldano: 1, razon: 'vuelve' } : { peldano: 2, razon: 'mas' };
  if (u.nivel >= 3) return { peldano: 2, razon: 'mas' };
  if (u.nivel === 2) return { peldano: 1, razon: 'menos' };
  if (u.nivel === 0 || (a && a.ok && a.nivel <= 1)) return { peldano: 0, razon: 'retiro' };
  return { peldano: 1, razon: 'igual' };
}

/** Lectura: manda lo que pasó con este documento; si es nuevo, lo que pasó con los anteriores. */
function leer(r, documentId) {
  var todas = (r && r.lecturas) || [];
  var suyas = documentId ? todas.filter(function (x) { return x.documentId === documentId; }) : [];
  if (suyas.length && usable(buscar(r, 'zdp:doc:' + documentId) || {})) return partida(suyas);
  return usable(buscar(r, 'zdp:lectura') || {}) ? partida(todas) : partida([]);
}

function enlaceLectura(id) {
  var lib = /^lib:\/\/([a-f0-9]{24})\/([1-5])$/i.exec(id || '');
  if (lib) return '/pages/archive-template.html#lib=' + lib[1] + '/' + lib[2];
  return /^[\w-][\w.-]*\.md$/.test(id || '') ? '/pages/archive-template.html#doc=' + encodeURIComponent(id) : null;
}
function dia(h) { var p = String((h && h.actualizada) || '').split('-'); return p.length === 3 ? Date.UTC(+p[2], +p[1] - 1, +p[0]) : 0; }

/**
 * El próximo desafío: algo que está justo a su alcance. Primero, retirar la ayuda de lo que ya logró con ella.
 * Después, la habilidad que lleva más tiempo sin trabajar. ahora: milisegundos (se recibe, para que la función sea pura).
 */
function desafio(r, ahora) {
  var ultimo = {}, orden = [];
  ((r && r.lecturas) || []).forEach(function (x) { if (!x.documentId) return; if (!ultimo[x.documentId]) orden.push(x.documentId); ultimo[x.documentId] = x; });
  var pendiente = orden.map(function (k) { return ultimo[k]; }).filter(function (x) {
    return x.ok && x.nivel >= 1 && ahora - x.t >= DIAS_PARA_RETOMAR * DIA && enlaceLectura(x.documentId) && usable(buscar(r, 'zdp:doc:' + x.documentId) || {});
  }).sort(function (a, b) { return a.t - b.t; })[0];
  if (pendiente) {
    return { tipo: 'sin_ayuda', habilidad: 'leer', titulo: 'Ahora, sin ayuda',
      texto: 'Hace unos días explicaste «' + (pendiente.titulo || 'un texto') + '» con apoyo del tutor. Creo que hoy puedes hacerlo por tu cuenta. Repásalo y cuéntalo con tus palabras.',
      boton: 'Volver al texto', enlace: enlaceLectura(pendiente.documentId) };
  }
  // Retomar sin ayuda lo que se pensó conversando: es lo que muestra si la zona se movió.
  var ci = ((r && r.ciclos) || []).filter(function (x) { return ahora - x.t >= DIAS_PARA_RETOMAR * DIA && ahora - x.t <= 45 * DIA; })[0], MOD = require('./ciclo').MODULOS;
  if (ci) return { tipo: 'retoma', habilidad: 'dialogar', titulo: 'Vuelve a pensarlo', boton: 'Contarlo', ciclo: { id: ci.id, modulo: ci.modulo, tema: ci.tema },
    texto: (ci.tema ? 'Hace unos días conversaste en ' + MOD[ci.modulo] + ' sobre «' + ci.tema + '».' : 'Hace unos días conversaste sobre un resultado de ' + MOD[ci.modulo] + '.') + ' Sin mirar nada: ¿qué piensas hoy?' };
  var lista = [], mat = buscar(r, 'zdp:matematica'), comp = buscar(r, 'zdp:comparacion');
  if (usable(mat) && mat.capitulo) {
    lista.push({ _t: dia(mat), tipo: 'siguiente', habilidad: 'matematica', titulo: 'Un paso más en matemática',
      texto: 'Lo que está justo a tu alcance es «' + mat.capitulo_titulo + '». Lo anterior ya lo resuelves, y esto lo puedes lograr con un poco de ayuda.',
      boton: 'Ir a Principia', enlace: '/pages/principia.html' });
  }
  if (usable(comp) && comp.nivel_solo >= 1 && comp.nivel_solo < 3) {
    lista.push({ _t: dia(comp), tipo: 'siguiente', habilidad: 'comparar', titulo: 'Un paso más al comparar',
      texto: COMPARAR_FRASE[comp.nivel_solo] + ' ' + COMPARAR_SIGUE[comp.nivel_solo],
      boton: 'Comparar dos cosas', enlace: '/pages/en-que-se-parece.html' });
  }
  lista.sort(function (a, b) { return a._t - b._t; });
  if (!lista.length) return null;
  delete lista[0]._t;
  return lista[0];
}

/**
 * El retrato de la persona para su perfil: pocas frases y una línea por habilidad. Solo resume hipótesis que ya existen
 * y que ella no cuestionó; no agrega nada. indicadores: cómo se nombra cada forma de entrar a un contenido.
 */
var ZONA_LEER = { autonomia: ['Por tu cuenta', 'Explicas las ideas de un texto sin ayuda.'], zdp: ['Con un poco de ayuda', 'Explicas las ideas de un texto con una pista o un ejemplo.'],
  apoyo_alto: ['Con bastante ayuda', 'Explicas las ideas de un texto después de una explicación completa.'], fuera_de_alcance: ['Con bastante ayuda', 'Los textos que elegiste todavía te cuestan. Prueba con uno más corto.'] };
function retrato(r, indicadores) {
  var de = function (k) { var h = buscar(r, k); return usable(h) ? h : null; };
  var ex = de('examinar:nivel'), es = de('estructurar:nivel'), co = de('zdp:comparacion'), ma = de('zdp:matematica'), le = de('zdp:lectura'), fo = de('forma:entrada_al_contenido'), cf = de('examinar:confianza');
  // Cada línea dice qué tan firme es. Sin evidencia no se dice nada: la pantalla ofrece por dónde empezar.
  var con = function (h, estado, texto) { return h ? { estado: estado, texto: texto, firmeza: h.estado } : null; };
  var nivel = function (h) { return h && (h.puede || h.sigue) ? con(h, 'Nivel ' + h.nivel + ' de 5', h.puede ? 'Ya puedes ' + h.puede + '.' : 'Estás aprendiendo a ' + h.sigue + '.') : null; };
  var habilidades = [
    Object.assign({ id: 'examinar', nombre: 'Examinar ideas', enlace: '/pages/viaje.html?viaje=ulises', boton: 'Jugar una historia' }, nivel(ex)),
    Object.assign({ id: 'estructurar', nombre: 'Ver cómo está armado algo', enlace: '/pages/viaje.html?viaje=telar', boton: 'Jugar una historia' }, nivel(es)),
    Object.assign({ id: 'leer', nombre: 'Leer y comprender', enlace: '/pages/archive-template.html', boton: 'Leer un texto' }, le ? con(le, ZONA_LEER[le.zona][0], ZONA_LEER[le.zona][1]) : null),
    Object.assign({ id: 'comparar', nombre: 'Comparar', enlace: '/pages/en-que-se-parece.html', boton: 'Comparar dos cosas' }, co && co.nivel_solo ? con(co, 'Nivel ' + co.nivel_solo + ' de 3', COMPARAR_FRASE[co.nivel_solo]) : null),
    Object.assign({ id: 'matematica', nombre: 'Razonar con números', enlace: '/pages/principia.html', boton: 'Resolver un ejercicio' }, ma ? ma.capitulo ? con(ma, 'Con un poco de ayuda', 'Estás aprendiendo «' + ma.capitulo_titulo + '».') : con(ma, 'Por tu cuenta', 'Resuelves toda la ruta de Principia.') : null)];
  var ca = de('causas:nivel'), pe = de('perspectiva:nivel'), cl = de('causas:clio'), cf2 = de('causas:cefiro'), ag = de('perspectiva:agora'), di = de('dialogar:zona');
  habilidades.splice(2, 0,
    Object.assign({ id: 'causas', nombre: 'Explicar causas', enlace: '/pages/viaje.html?viaje=segundos', boton: 'Jugar una historia' }, nivel(ca) || (cl ? con(cl, cl.version * 2 >= cl.de ? 'Ya lo haces' : 'Estás empezando', cl.version * 2 >= cl.de ? 'Al investigar, buscas lo que va en contra de tu idea.' : 'Al investigar, te falta buscar la otra versión.') : cf2 ? con(cf2, cf2.dos * 2 >= cf2.de ? 'Ya lo haces' : 'Estás empezando', cf2.dos * 2 >= cf2.de ? 'Para entender una guerra, miras lo que la trae y también lo que la ha frenado.' : 'Para entender una guerra, sueles mirar un solo lado: lo que la trae o lo que la ha frenado.') : null)),
    Object.assign({ id: 'perspectiva', nombre: 'Ponerte en el lugar de otro', enlace: '/pages/viaje.html?viaje=frecuencia', boton: 'Jugar una historia' }, nivel(pe) || (ag ? con(ag, ag.confirmadas * 2 >= ag.de ? 'Ya lo haces' : 'Estás empezando', ag.confirmadas * 2 >= ag.de ? 'Cuando dices con tus palabras lo que otra persona piensa, suele confirmar que la entendiste.' : 'Cuando dices con tus palabras lo que otra persona piensa, suele precisarte algo.') : null)));
  habilidades.push(Object.assign({ id: 'dialogar', nombre: 'Discutir lo que dice una IA', enlace: '/pages/sophia.html', boton: 'Examinar una idea' }, di ? con(di, di.solo === 4 ? 'Por tu cuenta' : di.solo ? 'En parte, por tu cuenta' : 'Con un poco de ayuda', di.con ? (di.solo ? 'Con una pregunta también logras ' : 'Con una pregunta logras ') + require('./ciclo').GESTOS[di.gestos_con[0]].hace + '.' : 'Sabes ' + require('./ciclo').GESTOS[di.gestos_solo[di.gestos_solo.length - 1]].hace + '.') : null));
  var frases = [], juego = [ex, es, ca, pe].filter(function (x) { return x && x.puede; }).sort(function (a, b) { return dia(b) - dia(a); }), h = juego[0], base = null;
  var visto = function (x) { return !!x && x.estado !== 'inicial'; };   // con una sola señal no se generaliza
  if (h) { base = h; frases.push('Ya puedes ' + h.puede + '.'); if (juego[1]) frases.push('También puedes ' + juego[1].puede + '.'); else if (h.sigue) frases.push('Ahora estás aprendiendo a ' + h.sigue + '.'); }
  else if (le) { base = le; frases.push(ZONA_LEER[le.zona][1]); }
  else if (co && co.nivel_solo) { base = co; frases.push(COMPARAR_FRASE[co.nivel_solo]); }
  else if (ma && ma.capitulo) { base = ma; frases.push('Lo que está justo a tu alcance es «' + ma.capitulo_titulo + '».'); }
  if (di && di.solo && frases.length < 3) { base = base || di; frases.push('Al discutir lo que dice una IA, sabes ' + require('./ciclo').GESTOS[di.gestos_solo[di.gestos_solo.length - 1]].hace + '.'); }
  // Si lo único que hay es una primera señal de otra habilidad, se dice esa. «No tenemos información» es solo cuando no hay nada.
  if (!frases.length) { var una = habilidades.filter(function (x) { return x.texto; })[0]; if (una) { base = { estado: una.firmeza }; frases.push(una.texto); } }
  if (visto(fo) && frases.length < 3) { var k = (fo.alternativa && fo.alternativa[0]) || fo.indicadores[0]; if (indicadores && indicadores[k]) frases.push('Entras mejor a un tema ' + indicadores[k] + '.'); }
  if (visto(cf) && frases.length < 4 && cf.calibra === 'confiado') frases.push('A veces sientes más seguridad de la que muestran tus aciertos.');
  if (visto(cf) && frases.length < 4 && cf.calibra === 'modesto') frases.push('Aciertas más de lo que crees.');
  if (base && !visto(base)) frases.push('Es una primera señal: falta confirmarla.');
  return { frases: frases, habilidades: habilidades };
}

/** Lo que cada módulo le dice a la IA. Un solo texto para toda la plataforma. */
var PRINCIPIO = 'AUTONOMÍA (principio de toda la plataforma): tu éxito es que la persona te necesite menos. Responde lo que pregunta; cuando se trate de algo que puede resolver, da la menor ayuda que la haga avanzar y deja para ella el paso que ya puede dar. Si pide más ayuda, dásela sin reparos. Nunca la hagas sentir examinada.';

function matematica(r) {
  var h = buscar(r, 'zdp:matematica');
  return usable(h) && h.capitulo ? { titulo: h.capitulo_titulo } : null;
}
function comparar(r) {
  var h = buscar(r, 'zdp:comparacion');
  return usable(h) && h.nivel_solo ? { solo: h.nivel_solo, apoyo: h.nivel_con_apoyo || null } : null;
}
/** Instrucción para la conversación de «¿En qué se parece?». */
function indicacionComparar(z) {
  if (!z) return '';
  if (z.solo >= 3) return 'Por su cuenta esta persona ya llega a la pauta que conecta: no le expliques los niveles; plantéale un caso que ponga a prueba su pauta.';
  var sigue = z.solo + 1;
  return 'Por su cuenta esta persona llega a ' + COMPARAR[z.solo] + ' (nivel ' + z.solo + '). El paso que está a su alcance es ' + COMPARAR[sigue] + ' (nivel ' + sigue + '): ' +
    (z.apoyo && z.apoyo > z.solo ? 'con apoyo ya lo logró, así que dale solo una pista y déjala darlo.' : 'todavía no lo logra ni con apoyo, así que muéstrale un ejemplo de otro tema y pídele que lo intente con el suyo.');
}

module.exports = { partida: partida, leer: leer, desafio: desafio, retrato: retrato, matematica: matematica, comparar: comparar, indicacionComparar: indicacionComparar, enlaceLectura: enlaceLectura, PRINCIPIO: PRINCIPIO, DIAS_PARA_RETOMAR: DIAS_PARA_RETOMAR };

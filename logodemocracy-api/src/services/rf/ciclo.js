// logodemocracy-api/src/services/rf/ciclo.js
//
// El ciclo de aprendizaje, igual en todas las prótesis cognitivas (docs/contracts/rey-filosofo/ciclo-v1.md):
//   anticipa (lo que logra sola) → recibe el resultado → contrasta con el Rey Filósofo (lo que logra con ayuda) → retoma días después, sin ayuda.
// La distancia entre lo primero y lo segundo es su zona de desarrollo próximo (Vygotsky); si al retomar lo hace sola, la zona se movió.
// La IA solo dice QUÉ hizo la persona y con qué frase. Aquí se comprueba que la frase exista; las reglas de cicloHypothesis.js deciden lo demás.
'use strict';

const MODULOS = { sophia: 'Sophia', logos: 'Logos', parecido: '¿En qué se parece?', principia: 'Principia', clio: 'Clío', cefiro: 'Céfiro' };
// Qué se investigó ahí es delicado: no se guarda el tema. En Céfiro tampoco la frase, solo qué hizo la persona.
const SIN_TEMA = ['clio', 'cefiro'], SIN_FRASE = ['cefiro'];
const GESTOS = {
  comprende: { hace: 'explicar un resultado con tus palabras', criterio: 'explica con sus propias palabras lo que dice el resultado o una parte de él' },
  evalua: { hace: 'decir si un resultado te convence, y por qué', criterio: 'dice si el resultado le convence o no, Y da una razón (sin razón no cuenta; estar de acuerdo vale igual que estar en desacuerdo)' },
  problematiza: { hace: 'notar lo que un resultado da por hecho o deja fuera', criterio: 'señala algo que el resultado da por supuesto, un dato que falta, una excepción u otra explicación posible' },
  transforma: { hace: 'cambiar tu idea si hay buenas razones, o aplicarla a otra situación', criterio: 'cambia o precisa su propia idea a partir de lo conversado, o la aplica a un caso distinto' }
};
const ANTICIPOS = ['acerto', 'cerca', 'lejos'];
const clip = (t, n) => { const s = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); return s ? s.slice(0, n) : null; };
const entre = (v, a, b) => Math.max(a, Math.min(b, Math.round(Number(v) || 0)));

/** Lo que llega del navegador, acotado. null si no es un ciclo. */
function normalizar(c) {
  if (!c || typeof c !== 'object' || !MODULOS[c.modulo] || !clip(c.id, 60)) return null;
  const turno = entre(c.turno, 0, 99);
  return { id: clip(c.id, 60), modulo: c.modulo, tema: SIN_TEMA.indexOf(c.modulo) >= 0 ? null : clip(c.tema, 80), anticipo: turno === 0 ? clip(c.anticipo, 240) : null,
    paso: c.paso === 'retoma' ? 'retoma' : 'contrasta', turno: turno,
    // 0: lo hizo ante una pregunta abierta · 1: después de una pregunta del Rey Filósofo · 2: después de pedir una pista o un ejemplo.
    ayuda: entre(c.ayuda, turno > 0 ? 1 : 0, 2) };
}

/** Instrucciones para el tutor dentro del ciclo. sigue: el gesto que está justo al alcance de la persona. */
function bloque(c, sigue, frases) {
  const L = ['CICLO DE APRENDIZAJE (prevalece sobre la forma general de responder):'];
  if (c.paso === 'retoma') {
    L.push('Hace unos días la persona conversó sobre un resultado de ' + MODULOS[c.modulo] + '. Hoy lo retoma de memoria, sin ayuda. No tienes ese resultado: no inventes qué decía.',
      frases.length ? 'Ese día dijo: ' + frases.map(f => '«' + f.replace(/[«»]/g, '') + '»').join(' ') : 'No se guardó lo que dijo ese día.',
      'En 2 o 3 frases: di qué conserva y qué cambió en lo que piensa hoy. No corrijas la memoria como un examen ni pongas nota.');
  } else {
    L.push('La persona tiene delante el resultado de ' + MODULOS[c.modulo] + ' y conversa contigo para pensarlo. Ese resultado lo hizo una IA y puede estar equivocado: no lo defiendas por defecto.',
      'Si pregunta un dato o una palabra, respóndelo directamente. Si opina, responde a su razón, no a su tono.');
    if (c.modulo === 'cefiro') L.push('Trata de qué pudo traer una guerra y qué la ha frenado. Lo que dice cada fuente es lo que pudo influir, no una prueba. No digas quién tiene la culpa, no predigas guerras, no hables mal de ningún pueblo y no agregues hechos que no estén en lo que la persona tiene delante: si falta algo, dilo.');
    if (c.anticipo) L.push('Antes de ver el resultado escribió: «' + c.anticipo.replace(/[«»]/g, '') + '». En una frase, dile en qué se acercó y en qué no.');
    if (c.ayuda >= 2) L.push('Pidió ayuda: dale UNA pista o UN ejemplo breve que la deje a un paso, sin resolverlo por ella.');
    L.push('Cierra con UNA sola pregunta, concreta y sobre este caso, que la invite a ' + (GESTOS[sigue] || GESTOS.evalua).criterio + '. Si acaba de hacerlo, no preguntes lo mismo: reconoce qué hizo y déjala seguir.');
  }
  return L.join('\n');
}

/** Lo último que escribe la IA: dos líneas que la persona no ve. */
function cierre(c) {
  return ['Después de tu respuesta agrega, en líneas aparte, esta clasificación del MENSAJE DEL USUARIO (la persona no la verá):',
    'GESTO: una palabra entre comprende, evalua, problematiza, transforma, ninguno',
    'FRASE: la frase exacta del mensaje de la persona que lo demuestra, copiada sin cambiar nada'
  ].concat(c.anticipo ? ['ANTICIPO: acerto, cerca o lejos (qué tan cerca estuvo del resultado lo que escribió antes de verlo)'] : [])
    .concat(['Criterios:'], Object.keys(GESTOS).map(k => '- ' + k + ': ' + GESTOS[k].criterio + '.'),
      ['- ninguno: pregunta, saluda, agradece, pide ayuda o dice «de acuerdo» sin razón. Ante la duda, ninguno.', 'Si hay más de uno, elige el último de la lista que se cumpla con claridad.']).join('\n');
}

const plano = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Separa la clasificación y la comprueba: la frase tiene que estar, tal cual, en lo que la persona escribió. */
function leer(texto, mensaje, c) {
  const de = k => { const m = String(texto || '').match(new RegExp('^[\\s*_>-]*' + k + '[*_\\s]*:[*_\\s]*(.+)$', 'im')); return m ? m[1].trim() : ''; };
  const limpio = String(texto || '').replace(/^[\s*_>-]*(GESTO|FRASE|ANTICIPO)[*_\s]*:.*$/gim, '').replace(/\n{3,}/g, '\n\n').trim();
  const g = plano(de('GESTO')).split(' ')[0], f = de('FRASE').replace(/^["'«“\s]+|["'»”\s]+$/g, ''), a = plano(de('ANTICIPO')).split(' ')[0];
  const vale = !!GESTOS[g] && plano(f).split(' ').length >= 4 && (' ' + plano(mensaje) + ' ').indexOf(' ' + plano(f) + ' ') >= 0;
  return { texto: limpio, gesto: vale ? g : null, frase: vale ? clip(f, 240) : null, anticipo: c.anticipo && ANTICIPOS.indexOf(a) >= 0 ? a : null };
}

/** Qué se guarda de este turno. previas: la evidencia que ya había. Un gesto cuenta una vez por ciclo. */
function evidencia(c, r, previas) {
  const ya = (kind, x) => (previas || []).some(e => e.kind === kind && (e.context || {}).episodeId === c.id && (!x || (e.observation || {}).gesto === x));
  if (SIN_FRASE.indexOf(c.modulo) >= 0) r = Object.assign({}, r, { frase: null });
  const base = { source: 'ciclo', judge: 'ia', context: { module: c.modulo, documentTitle: c.tema, episodeId: c.id } }, out = [];
  if (c.paso === 'retoma') { if (c.turno === 0 && !ya('ciclo_retoma')) out.push(Object.assign({}, base, { kind: 'ciclo_retoma', help_level: 0, observation: { gesto: r.gesto, texto: r.frase } })); return out; }
  if (r.anticipo && !ya('ciclo_cotejo')) out.push(Object.assign({}, base, { kind: 'ciclo_cotejo', help_level: 0, observation: { anticipo: r.anticipo } }));
  if (r.gesto && !ya('ciclo_gesto', r.gesto)) out.push(Object.assign({}, base, { kind: 'ciclo_gesto', help_level: c.ayuda, observation: { gesto: r.gesto, texto: r.frase } }));
  return out;
}
const frasesDe = (previas, id) => (previas || []).filter(e => e.kind === 'ciclo_gesto' && (e.context || {}).episodeId === id && (e.observation || {}).texto).map(e => e.observation.texto).slice(0, 4);

module.exports = { MODULOS, GESTOS, normalizar, bloque, cierre, leer, evidencia, frasesDe, clip, SIN_FRASE };

// Crecimiento en Rey Filósofo: segunda vuelta de microtests y «Antes y ahora».
// Función pura y determinista, sin IA: la misma evidencia da el mismo resultado.
//
// Segunda vuelta: tres preguntas nuevas, y solo cuando hay una razón que la persona puede leer:
//   cuestionada  → dijo que esa parte de su perfil no la representa;
//   practica     → lo que hace al conversar con el tutor no coincide con lo que respondió;
//   interaccion  → sumó varias conversaciones y explicaciones desde la última vez.
// Si no hay razón, no se propone nada.
'use strict';
const motor = require('./hypothesisEngine');

const PREGUNTAS_POR_VUELTA = 3;
const INTERACCIONES_PARA_REVISAR = 12;
const MINIMO_PRACTICA = 3;
const CUENTAN = ['tutor_interaccion', 'tutor_reformulacion', 'lectura_reflexion', 'parecido_formulacion', 'matematica_autoexplicacion'];

const FUNCION = [['marcador', 'Busco una palabra o un título que lo anuncie.'], ['contenido', 'Me fijo en lo que dice.'], ['posicion', 'Miro en qué lugar está.'], ['contraste', 'Lo comparo con las otras partes.']];
const PREMISA = [['vinculo', 'Busco qué falta para que una cosa lleve a la otra.'], ['contenido', 'Releo con cuidado qué se afirmó.'], ['ejemplo', 'Pienso en un caso concreto que lo ponga a prueba.'], ['contraste', 'Pienso en otras explicaciones posibles.']];
const BANCO = {
  entrada_al_contenido: { test: 'repaso_entrada', preguntas: [
    { id: 'e1', texto: 'Tienes que entender cómo funciona una votación que nunca has usado. ¿Por dónde empiezas?', opciones: [['ejemplo', 'Veo cómo votó otra persona.'], ['principio', 'Averiguo qué busca lograr ese sistema.'], ['analogia', 'Lo comparo con una votación que conozco.'], ['secuencia', 'Sigo las instrucciones en orden.']] },
    { id: 'e2', texto: 'Alguien te explica una idea difícil y te pierdes. ¿Qué le pides?', opciones: [['ejemplo', 'Un caso real.'], ['principio', 'La idea central en una frase.'], ['analogia', 'Que la compare con algo cotidiano.'], ['secuencia', 'Que vuelva atrás y vaya por partes.']] },
    { id: 'e3', texto: 'Quieres aprender a leer un gráfico que nunca habías visto. ¿Qué te sirve más?', opciones: [['ejemplo', 'Ver uno ya interpretado.'], ['principio', 'Saber qué pregunta responde.'], ['analogia', 'Pensar a qué otro gráfico se parece.'], ['secuencia', 'Revisar primero un eje y después el otro.']] },
    { id: 'e4', texto: 'Llegas a una conversación sobre un tema que no conoces. ¿Cómo entras?', opciones: [['ejemplo', 'Pido que me cuenten un caso.'], ['principio', 'Pregunto cuál es el problema de fondo.'], ['analogia', 'Busco en qué se parece a algo que ya sé.'], ['secuencia', 'Pregunto cómo empezó y qué pasó después.']] }
  ] },
  reconstruccion_de_funcion: { test: 'repaso_funcion', opciones: FUNCION, preguntas: [
    { id: 'f1', texto: 'En una noticia hay un párrafo que no sabes si informa u opina. ¿Cómo lo averiguas?' },
    { id: 'f2', texto: 'En una ley encuentras un artículo y no entiendes para qué está ahí. ¿Qué haces primero?' },
    { id: 'f3', texto: 'En un discurso, alguien cuenta una historia familiar. ¿Cómo descubres para qué la cuenta?' },
    { id: 'f4', texto: 'En una receta aparece una nota entre dos pasos. ¿Cómo sabes si es un consejo o una advertencia?' }
  ] },
  deteccion_de_premisas_ocultas: { test: 'repaso_premisa', opciones: PREMISA, preguntas: [
    { id: 'p1', texto: '«La plaza está vacía, así que a nadie le interesa». ¿Cómo encuentras lo que se da por supuesto?' },
    { id: 'p2', texto: '«Bajaron los reclamos, así que el servicio mejoró». ¿Qué haces primero?' },
    { id: 'p3', texto: '«Es una persona joven, así que le falta experiencia». ¿Cómo revisas ese razonamiento?' },
    { id: 'p4', texto: '«Otros países lo hicieron, así que aquí también funcionará». ¿Por dónde partes?' }
  ] }
};

const tiempo = ev => new Date(ev.createdAt || 0).getTime() || 0;
const obs = ev => ev.observation || {};
const ordenar = lista => (Array.isArray(lista) ? lista : []).filter(ev => ev && ev.kind).slice().sort((a, b) => tiempo(a) - tiempo(b));
const testsDe = dim => Object.keys(motor.TESTS).filter(t => motor.TESTS[t].dimension === dim);

// Las opciones giran de una pregunta a otra para que la posición no influya.
function presentar(dim, vuelta) {
  const b = BANCO[dim], n = b.preguntas.length;
  return Array.from({ length: PREGUNTAS_POR_VUELTA }, (_, i) => {
    const k = (vuelta * PREGUNTAS_POR_VUELTA + i) % n, p = b.preguntas[k], op = p.opciones || b.opciones;
    return { id: p.id, texto: p.texto, opciones: op.map((_, j) => (j + k + vuelta) % op.length).map(j => ({ id: String(j), texto: op[j][1] })) };
  });
}

function siguiente(evidencia) {
  const evs = ordenar(evidencia), hip = motor.build(evs).hipotesis;
  const abiertas = Object.keys(BANCO).map(dim => {
    const tests = testsDe(dim), micro = evs.filter(ev => ev.kind === 'microtest_resultado' && tests.includes(obs(ev).testId));
    if (!micro.length) return null;
    const ultimo = tiempo(micro[micro.length - 1]);
    return { dim, ultimo, vuelta: micro.filter(ev => obs(ev).testId === BANCO[dim].test).length,
      h: hip.find(h => h.key === 'forma:' + dim), nuevas: evs.filter(ev => CUENTAN.includes(ev.kind) && tiempo(ev) > ultimo).length };
  }).filter(Boolean);
  if (!abiertas.length) return { estado: 'sin_inicio' };
  const listo = (x, razon) => ({ estado: 'lista', razon, dimension: x.dim, titulo: motor.DIMENSIONS[x.dim].titulo, vuelta: x.vuelta + 1, preguntas: presentar(x.dim, x.vuelta) });
  const cuestionada = abiertas.find(x => x.h && x.h.estado === 'cuestionada');
  if (cuestionada) return listo(cuestionada, 'cuestionada');
  // Con un mínimo de práctica nueva: así no se repite la propuesta apenas la persona responde.
  const practica = abiertas.find(x => x.h && x.h.alternativa && x.nuevas >= MINIMO_PRACTICA);
  if (practica) return listo(practica, 'practica');
  const antigua = abiertas.slice().sort((a, b) => a.ultimo - b.ultimo)[0];
  if (antigua.nuevas >= INTERACCIONES_PARA_REVISAR) return listo(antigua, 'interaccion');
  return { estado: 'todavia_no', faltan: INTERACCIONES_PARA_REVISAR - antigua.nuevas };
}

// Convierte las respuestas en evidencia. Devuelve null si no corresponden a la propuesta vigente.
function evaluar(evidencia, respuestas) {
  const s = siguiente(evidencia);
  if (s.estado !== 'lista' || !respuestas || typeof respuestas !== 'object') return null;
  const b = BANCO[s.dimension], counts = {};
  for (const p of s.preguntas) {
    const r = Object.prototype.hasOwnProperty.call(respuestas, p.id) ? respuestas[p.id] : null;
    if (!p.opciones.some(o => o.id === r)) return null;
    const ind = (b.preguntas.find(x => x.id === p.id).opciones || b.opciones)[+r][0];
    counts[ind] = (counts[ind] || 0) + 1;
  }
  return { source: 'microtest', kind: 'microtest_resultado', judge: 'regla', context: { module: 'microtests' },
    observation: { testId: b.test, vuelta: s.vuelta, razon: s.razon, counts } };
}

// «Antes y ahora»: la primera y la última idea que la persona logró explicar, con sus palabras.
// Solo describe la ayuda recibida; no puntúa ni promete una mejora.
function antesYAhora(evidencia) {
  const evs = ordenar(evidencia), porEpisodio = {};
  motor._buildEpisodes(evs.map((ev, i) => Object.assign({}, ev, { id: String(ev._id || ev.id || i) }))).forEach(e => { if (e.outcome) porEpisodio[e.id] = e.outcome.level; });
  const l = evs.filter(ev => ev.kind === 'tutor_reformulacion' && obs(ev).verdict === 'logrado' && obs(ev).texto);
  if (l.length < 2) return null;
  const ver = ev => {
    const c = ev.context || {}, n = porEpisodio[c.episodeId];
    return { texto: String(obs(ev).texto), documento: c.documentTitle || null, fecha: new Date(tiempo(ev)).toISOString().slice(0, 10), ayuda: typeof n === 'number' ? n : null };
  };
  return { antes: ver(l[0]), ahora: ver(l[l.length - 1]), total: l.length };
}

module.exports = { siguiente, evaluar, antesYAhora, BANCO, INTERACCIONES_PARA_REVISAR };

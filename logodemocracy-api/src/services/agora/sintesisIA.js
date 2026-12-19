// Borrador de síntesis del debate con IA (solo para la coordinación).
//
// La IA propone; reglas deterministas filtran:
//   - cada punto debe citar a quienes lo sostienen (P1, P2…), y esas personas deben
//     existir en el debate: así no se inventan acuerdos ni mayorías;
//   - un «acuerdo» exige al menos dos participantes distintos;
//   - el resultado es un BORRADOR: una persona lo revisa antes de publicarlo.
// A la IA solo llega el texto público de las intervenciones, con autores seudonimizados.
'use strict';

const ETIQUETA = {
  opinion: 'Opinión', pregunta: 'Pregunta', experiencia: 'Experiencia', argumento_favor: 'Argumento a favor',
  argumento_contra: 'Argumento en contra', evidencia: 'Evidencia', respuesta: 'Respuesta', respuesta_institucional: 'Respuesta institucional'
};

function prepararEntrada(asunto, intervenciones) {
  const alias = new Map();
  const lineas = [];
  for (const it of intervenciones.slice(0, 120)) {
    const k = String(it.autor && it.autor.userId);
    if (!alias.has(k)) alias.set(k, 'P' + (alias.size + 1));
    const quien = alias.get(k) + (it.autor && it.autor.organizacion && it.autor.organizacion.nombre ? ' (institución)' : '');
    lineas.push(`[${quien}] ${ETIQUETA[it.tipo] || it.tipo}${it.posicion ? ' sobre «' + it.posicion + '»' : ''}: ${String(it.texto).slice(0, 900)}`);
  }
  return { alias: new Set(alias.values()), texto: `Asunto: ${asunto.titulo}\n${asunto.descripcion}\n\nIntervenciones:\n${lineas.join('\n')}` };
}

const SISTEMA = `Eres asistente de síntesis de Ágora, un espacio de debate comunitario de LogoDemocracy. Ayudas a la coordinación a resumir un debate. Escribes en español de Chile, claro y sencillo.
Reglas obligatorias:
- Conserva la diversidad de posiciones. No decides qué posición es correcta ni recomiendas una decisión.
- No inventes acuerdos, mayorías ni representatividad. Un acuerdo es una coincidencia que al menos dos participantes expresaron.
- Cada punto debe indicar qué participantes lo sostienen, usando sus etiquetas (P1, P2…).
- No clasifiques a nadie por ideología, inteligencia, personalidad ni calidad moral.
- Distingue hechos verificables de opiniones e interpretaciones.
Responde SOLO un objeto JSON:
{"acuerdos":[{"texto":"...","participantes":["P1","P3"]}],"desacuerdos":[{"texto":"en qué difieren y por qué","participantes":["P2","P4"]}],"preguntasAbiertas":["..."],"texto":"resumen breve y neutral del debate (máx. 120 palabras)"}`;

const corto = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);

function filtrar(bruto, alias) {
  const o = bruto && typeof bruto === 'object' ? bruto : {};
  const puntos = (lista, minimo) => (Array.isArray(lista) ? lista : []).map(p => {
    const t = corto(p && p.texto, 500);
    const quienes = [...new Set((Array.isArray(p && p.participantes) ? p.participantes : []).map(x => corto(x, 6).toUpperCase()).filter(x => alias.has(x)))];
    if (!t || quienes.length < minimo) return null;
    return `${t} (${quienes.join(', ')})`;
  }).filter(Boolean).slice(0, 8);
  return {
    acuerdos: puntos(o.acuerdos, 2),
    desacuerdos: puntos(o.desacuerdos, 2),
    preguntasAbiertas: (Array.isArray(o.preguntasAbiertas) ? o.preguntasAbiertas : []).map(x => corto(x, 300)).filter(Boolean).slice(0, 6),
    texto: corto(o.texto, 1200)
  };
}

async function borrador(asunto, intervenciones) {
  if (intervenciones.length < 3) throw Object.assign(new Error('Hacen falta al menos 3 intervenciones en el debate para proponer una síntesis.'), { status: 400 });
  const { pedirJSON } = require('../parecido/groq');
  const entrada = prepararEntrada(asunto, intervenciones);
  const { datos, modelo } = await pedirJSON([
    { role: 'system', content: SISTEMA },
    { role: 'user', content: entrada.texto }
  ], { max_tokens: 1800, temperature: 0.2, idioma: false });
  const r = filtrar(datos, entrada.alias);
  if (!r.acuerdos.length && !r.desacuerdos.length && !r.texto) {
    throw Object.assign(new Error('La IA no devolvió una síntesis utilizable. Puedes escribirla a mano.'), { status: 502 });
  }
  return Object.assign(r, { modelo });
}

module.exports = { borrador, _filtrar: filtrar, _prepararEntrada: prepararEntrada };

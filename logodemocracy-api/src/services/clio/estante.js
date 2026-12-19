/* =========================================================
   Clío · El estante: herramientas fijas y recetas
   La IA solo puede ordenar, mostrar u ocultar estas herramientas
   y proponer preguntas guía. No crea herramientas ni hechos.
   ========================================================= */
'use strict';

const HERRAMIENTAS = [
  { id: 'ficha', nombre: 'Ficha del proyecto', para: 'Qué es, quién lo presentó, cuándo y sobre qué materias.', fija: true },
  { id: 'senado', nombre: 'Datos del Senado', para: 'Sumar la tramitación y las votaciones del Senado con ayuda de una persona.' },
  { id: 'calculos', nombre: 'Lo que Clío calculó', para: 'Duración, pausas, urgencias y cambios de apoyo, calculados siempre igual.' },
  { id: 'zonas', nombre: 'Zonas oscuras', para: 'Lo que no se puede saber con datos públicos: lobby sin registro, aportes reservados, barreras de acceso.' },
  { id: 'votaciones', nombre: 'Votaciones', para: 'Cada votación con sus resultados y, a pedido, el voto de cada parlamentario.' },
  { id: 'cambio_voto', nombre: 'Quién cambió su voto', para: 'Compara dos votaciones y muestra qué parlamentarios cambiaron de posición.' },
  { id: 'linea', nombre: 'Línea de tiempo', para: 'Cada paso oficial del proyecto, ordenado por fecha.' },
  { id: 'preguntas', nombre: 'Preguntas abiertas', para: 'Reúne las preguntas que dejan los cálculos, las zonas oscuras y tu receta.' },
  { id: 'lobby', nombre: 'Cruce con lobby', para: 'Búsqueda guiada de audiencias de lobby (InfoLobby, desde fines de 2014) de los autores y sobre la materia del proyecto. Coincidencias, no culpas.' },
  { id: 'prensa', nombre: 'Prensa de la época', para: 'Noticias de medios chilenos publicadas alrededor de un hito o una votación (por defecto, un mes y medio antes y después).' },
  { id: 'texto', nombre: 'Texto inicial y final', para: 'Qué cambió entre lo que se propuso y lo que se aprobó.', proximamente: true }
];
const IDS = HERRAMIENTAS.map(h => h.id);

const RECETAS = [
  { id: 'completo', nombre: 'Expediente completo', para: 'Todas las herramientas, en el orden habitual.',
    herramientas: ['ficha', 'senado', 'calculos', 'zonas', 'votaciones', 'cambio_voto', 'prensa', 'lobby', 'linea', 'preguntas'], preguntas: [] },
  { id: 'tardo', nombre: '¿Por qué tardó tanto?', para: 'Para entender pausas, urgencias y frenos en la tramitación.',
    herramientas: ['ficha', 'calculos', 'linea', 'prensa', 'senado', 'zonas', 'preguntas'],
    preguntas: ['¿Dónde está la pausa más larga y qué pasaba en el país en ese momento?', '¿Cuándo puso urgencia el Gobierno y cuándo dejó de hacerlo?', '¿En qué etapa se quedó detenido más tiempo y quién la conducía?'] },
  { id: 'opinion', nombre: '¿Quién cambió de opinión?', para: 'Para ver cómo se movió el apoyo y quiénes cambiaron su voto.',
    herramientas: ['ficha', 'votaciones', 'cambio_voto', 'calculos', 'linea', 'preguntas'],
    preguntas: ['¿Entre qué votaciones cambió más el apoyo?', '¿Quiénes votaron distinto en esas dos votaciones?', '¿Qué cambió en el texto o en el contexto entre ambas?'] },
  { id: 'dinero', nombre: 'Seguir el dinero', para: 'Para buscar intereses y ver qué no se puede saber.',
    herramientas: ['ficha', 'zonas', 'votaciones', 'cambio_voto', 'lobby', 'prensa', 'preguntas'],
    preguntas: ['¿Qué sectores económicos afecta este proyecto?', '¿Qué período de la tramitación queda sin registro de lobby?', '¿Qué parlamentarios clave fueron elegidos con aportes que no se pueden conocer?'] },
  { id: 'promesa', nombre: '¿Cumplió lo que prometía?', para: 'Para comparar la intención declarada con el resultado.',
    herramientas: ['ficha', 'senado', 'linea', 'calculos', 'texto', 'preguntas'],
    preguntas: ['¿Qué decía el texto original y qué objetivo declaraba?', '¿Qué partes cambiaron en comisiones o en la comisión mixta?', '¿Qué pasó después de publicada la ley?'] }
];

function configPorDefecto() { const r = RECETAS[0]; return { receta: r.id, herramientas: r.herramientas.slice(), preguntas: [], motivo: '' }; }

// Valida cualquier configuración (venga de la persona o de la IA) contra el estante.
function validarConfig(c) {
  if (!c || typeof c !== 'object') return configPorDefecto();
  const vistos = new Set();
  let hs = (Array.isArray(c.herramientas) ? c.herramientas : []).map(String).filter(id => IDS.includes(id) && !vistos.has(id) && vistos.add(id));
  if (!hs.includes('ficha')) hs.unshift('ficha');
  const receta = RECETAS.some(r => r.id === c.receta) ? c.receta : 'personal';
  const preguntas = (Array.isArray(c.preguntas) ? c.preguntas : []).map(p => String(p).replace(/\s+/g, ' ').trim().slice(0, 240)).filter(Boolean).slice(0, 8);
  return { receta, herramientas: hs.slice(0, IDS.length), preguntas, motivo: String(c.motivo || '').slice(0, 400) };
}
function configDeReceta(id) {
  const r = RECETAS.find(x => x.id === id); if (!r) return null;
  return { receta: r.id, herramientas: r.herramientas.slice(), preguntas: r.preguntas.slice(), motivo: '' };
}

module.exports = { HERRAMIENTAS, RECETAS, IDS, configPorDefecto, validarConfig, configDeReceta };

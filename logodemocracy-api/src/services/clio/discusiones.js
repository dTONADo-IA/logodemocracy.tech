/* =========================================================
   Clío · Lo que se discutió en el Congreso
   El índice de proyectos solo tiene títulos. Aquí se busca dentro de
   las secciones de documentos y sesiones que la BCN une a cada proyecto
   (datos.bcn.cl). Dice en qué proyectos se mencionó algo, no qué dice
   la ley ni quién tenía razón.
   ========================================================= */
'use strict';
const { consultar } = require('./bcn');
const { fichas, rareza } = require('./buscador');
const { _palabras: palabras } = require('./lobby');
const R = 'http://datos.bcn.cl/ontologies/bcn-resources#', VALOR = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#value', FECHA = 'http://purl.org/dc/elements/1.1/date';
const DIAS_CACHE = 30, MAX = 12, FILAS = 150;
const cache = new Map();
function cacheBD() { try { const m = require('mongoose'); return m.connection.readyState === 1 ? require('../../models/ClioCache') : null; } catch (e) { return null; } }

// Con varios temas se busca el más preciso: el que tiene la palabra menos usada en los títulos. Una sola consulta, porque la BCN pide 10 segundos entre ellas.
function elegir(texto) {
  const temas = String(texto || '').slice(0, 300).split(/[,;]/).map(t => ({ tema: t.replace(/\s+/g, ' ').trim(), ws: palabras(t).slice(0, 4) })).filter(t => t.ws.length);
  return temas.map((t, i) => ({ ...t, i, r: Math.min(...t.ws.map(rareza)) })).sort((a, b) => (a.r - b.r) || (a.i - b.i))[0] || null;
}
// palabras() deja solo letras y números: nada de lo que se escriba puede alterar la consulta.
const consulta = ws => `SELECT ?p ?s ?f ?sc (bif:length(?v) AS ?n) WHERE { ?s <${VALOR}> ?v . ?v bif:contains "${ws.map(w => `'${w}'`).join(' NEAR ')}" OPTION (score ?sc) .
  ?t <${R}esParteDe> ?s . ?p <${R}tieneTramitacion> ?t . OPTIONAL { ?t <${FECHA}> ?f } } ORDER BY DESC(?sc) LIMIT ${FILAS}`;

function agrupar(filas) {
  const por = new Map();
  for (const f of filas) {
    const b = String(f.p || '').split('/').pop(), url = String(f.s || '');
    if (!/^\d+-\d+$/.test(b) || !/^https?:\/\/datos\.bcn\.cl\/recurso\/cl\/documento\/[\w/-]+$/.test(url)) continue;
    // Una mención pesa más en un texto corto que en uno larguísimo, como la discusión de un presupuesto.
    const peso = (parseInt(f.sc, 10) || 0) / Math.log(3000 + (parseInt(f.n, 10) || 0));
    const g = por.get(b) || { boletin: b, peso: -1, secciones: new Set() };
    g.secciones.add(url);
    if (peso > g.peso) { g.peso = peso; g.url = url.replace(/^http:/, 'https:'); g.fecha = /^\d{4}-\d{2}-\d{2}/.test(f.f || '') ? f.f.slice(0, 10) : null; }
    por.set(b, g);
  }
  const datos = fichas([...por.keys()]);
  const l = [...por.values()].filter(g => datos.has(g.boletin)).sort((a, b) => b.peso - a.peso);
  return { total: l.length, resultados: l.slice(0, MAX).map(g => ({ boletin: g.boletin, titulo: datos.get(g.boletin).titulo, fecha: g.fecha, menciones: g.secciones.size, url: g.url })) };
}
async function buscarDiscusiones(texto) {
  const t = elegir(texto);
  if (!t) throw Object.assign(new Error('Escribe al menos una palabra para buscar.'), { status: 400 });
  const clave = 'disc1:' + t.ws.join(' '), c = cache.get(clave);
  if (c) return { buscado: t.tema, ...c };
  const BD = cacheBD();
  if (BD) { const g = await BD.findOne({ clave }).lean().catch(() => null); if (g && g.valor) { cache.set(clave, g.valor); return { buscado: t.tema, ...g.valor }; } }
  let filas;
  try { filas = await consultar(consulta(t.ws), 40000, 1, Date.now() + 41000); }
  catch (e) { throw Object.assign(new Error('La Biblioteca del Congreso no respondió a tiempo. Intenta de nuevo en un rato.'), { status: 502 }); }
  const v = agrupar(filas);
  if (cache.size > 200) cache.clear();
  cache.set(clave, v);
  if (BD) await BD.updateOne({ clave }, { $set: { valor: v, hasta: new Date(Date.now() + DIAS_CACHE * 86400e3) } }, { upsert: true }).catch(() => {});
  return { buscado: t.tema, ...v };
}
module.exports = { buscarDiscusiones, _elegir: elegir, _consulta: consulta, _agrupar: agrupar };

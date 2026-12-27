/* =========================================================
   Clío · Votaciones del Senado según la BCN
   La Cámara entrega sus votaciones en línea; el Senado pide una
   verificación humana. La BCN (datos.bcn.cl) publica las del Senado
   con el voto de cada persona, pero no todas: hay años con pocas y
   una fecha de corte. Ese vacío se informa siempre junto al dato.
   ========================================================= */
'use strict';
const { consultar } = require('./bcn');
const R = 'http://datos.bcn.cl/ontologies/bcn-resources#', N = 'http://datos.bcn.cl/ontologies/bcn-norms#';
const FECHA = 'http://purl.org/dc/elements/1.1/date', ROTULO = 'http://www.w3.org/2000/01/rdf-schema#label', NOMBRE = 'http://xmlns.com/foaf/0.1/name';
// Medido el 27 de diciembre de 2026: 5.323 votaciones del Senado, entre 2004 y esta fecha.
const COBERTURA = { desde: 2004, hasta: '2025-09-02', medido: '2026-12-27' };
const VOTOS = { aFavor: 'Si', enContra: 'No', seAbstiene: 'Abstención', pareo: 'Pareo', dispensado: 'Dispensado' };
// Nombres de la propia BCN; los números sin nombre quedan sin etapa.
const TIPOS = { 1: 'Única', 7: 'Particular', 8: 'General y particular', 9: 'General', 13: 'Discusión particular', 14: 'Discusión general', 16: 'Discusión única', 18: 'Informe de comisión mixta', 19: 'Insistencia', 20: 'Veto', 21: 'Admisibilidad' };
const DIAS_CACHE = 7, FILAS = 9000, cache = new Map();
function cacheBD() { try { const m = require('mongoose'); return m.connection.readyState === 1 ? require('../../models/ClioCache') : null; } catch (e) { return null; } }

const consulta = b => `SELECT ?v ?f ?l ?si ?no ?ab ?tv ?w ?per ?nom WHERE { <http://datos.bcn.cl/recurso/cl/proyecto-de-ley/${b}> <${R}tieneVotacion> ?v . ?v <${N}createdBy> <http://datos.bcn.cl/recurso/cl/organismo/senado> ; <${FECHA}> ?f .
  OPTIONAL { ?v <${ROTULO}> ?l } OPTIONAL { ?v <${R}totalVotosAFavor> ?si } OPTIONAL { ?v <${R}totalVotosEnContra> ?no } OPTIONAL { ?v <${R}totalVotosSeAbstiene> ?ab } OPTIONAL { ?v <${R}tipoVotacion> ?tv }
  OPTIONAL { ?v <${R}tieneVoto> ?x . ?x <${R}valorVoto> ?w ; <${R}votante> ?per . OPTIONAL { ?per <${NOMBRE}> ?nom } } } ORDER BY ?v LIMIT ${FILAS}`;
const cola = u => String(u || '').split(/[#/]/).pop();
const entero = x => (/^\d{1,3}$/.test(x || '') ? +x : null);

function armar(boletin, filas) {
  const por = new Map();
  for (const f of filas) {
    const id = cola(f.v), fecha = String(f.f || '').slice(0, 10);
    if (!/^\d+$/.test(id) || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) continue;
    let v = por.get(id);
    if (!v) por.set(id, v = { id, fecha, tema: '', tipo: TIPOS[cola(f.tv)] || '', si: entero(f.si), no: entero(f.no), abst: entero(f.ab), gente: new Map() });
    // La BCN repite filas si algo tiene dos fechas o dos nombres: vale la primera fecha y un voto por persona.
    if (fecha < v.fecha) v.fecha = fecha;
    const tema = String(f.l || '').replace(/\s+/g, ' ').trim().slice(0, 400); if (tema.length > v.tema.length) v.tema = tema;
    const quien = cola(f.per); if (!/^\d+$/.test(quien)) continue;
    const p = v.gente.get(quien) || { nombre: '', votos: new Set() }; p.nombre = p.nombre || String(f.nom || '').trim().slice(0, 120); p.votos.add(cola(f.w)); v.gente.set(quien, p);
  }
  const cortada = filas.length >= FILAS;
  const l = [...por.values()].filter(v => v.si != null && v.no != null).map(v => {
    // Sin nombre, sin sentido del voto o con dos votos distintos, no se atribuye nada a nadie: solo se cuenta.
    const claros = [...v.gente].filter(([, p]) => p.nombre && p.votos.size === 1 && VOTOS[[...p.votos][0]]);
    const nominal = claros.map(([id, p]) => ({ id: 'b' + id, nombre: p.nombre, voto: VOTOS[[...p.votos][0]] })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    const cuenta = x => nominal.filter(n => n.voto === x).length, abst = v.abst || 0, t = v.si + v.no + abst;
    return { id: 'VB' + v.id, capa: 'HECHO', camara: 'Senado', fecha: v.fecha, tema: v.tema, tipo: v.tipo, etapa: v.tipo, si: v.si, no: v.no, abst, pct_favor: t ? Math.round(100 * v.si / t) : null,
      nominal, sin_atribuir: v.gente.size - nominal.length, calza: cuenta('Si') === v.si && cuenta('No') === v.no && cuenta('Abstención') === abst };
  }).sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id.localeCompare(b.id));
  const url = `https://datos.bcn.cl/recurso/cl/proyecto-de-ley/${boletin}`, ultima = l.length ? l[l.length - 1].fecha : '';
  return { boletin, url, cobertura: { ...COBERTURA, hasta: ultima > COBERTURA.hasta ? ultima : COBERTURA.hasta }, cortada, votaciones: l };
}
async function votacionesSenado(boletin) {
  if (!/^\d{1,6}-\d{2}$/.test(String(boletin || ''))) throw Object.assign(new Error('Número de boletín no válido'), { status: 400 });
  const clave = 'vots1:' + boletin, c = cache.get(clave), fresco = g => g && Date.now() - g.t < DIAS_CACHE * 86400e3;
  if (fresco(c)) return c.v;
  const BD = cacheBD();
  if (BD) { const g = await BD.findOne({ clave }).lean().catch(() => null); if (g && fresco(g.valor)) { cache.set(clave, g.valor); return g.valor.v; } }
  let filas;
  try { filas = await consultar(consulta(boletin), 40000, 2, Date.now() + 45000); }
  catch (e) { throw Object.assign(new Error('La Biblioteca del Congreso no respondió a tiempo. Intenta de nuevo en un rato.'), { status: 502 }); }
  const valor = { t: Date.now(), v: { ...armar(boletin, filas), consultado: new Date().toISOString() } };
  if (cache.size > 200) cache.clear();
  cache.set(clave, valor);
  if (BD) await BD.updateOne({ clave }, { $set: { valor, hasta: new Date(Date.now() + DIAS_CACHE * 86400e3) } }, { upsert: true }).catch(() => {});
  return valor.v;
}
module.exports = { votacionesSenado, COBERTURA, _armar: armar, _consulta: consulta };

// Motor de votación de Ágora: reglas puras y deterministas, sin base de datos.
//
// Votación cuadrática: cada persona recibe créditos y los reparte entre opciones.
// Poner v votos en una opción cuesta v² créditos (1→1, 2→4, 3→9, 4→16, 5→25).
// Así se expresa no solo QUÉ se prefiere, sino CUÁNTO importa.
'use strict';
const crypto = require('crypto');

const costo = v => { const a = Math.abs(v); return a * a; };

function sha256(s) { return crypto.createHash('sha256').update(String(s)).digest('hex'); }

// JSON con las claves siempre en el mismo orden: misma entrada → mismo hash.
function canonico(x) {
  if (Array.isArray(x)) return '[' + x.map(canonico).join(',') + ']';
  if (x && typeof x === 'object' && !(x instanceof Date)) {
    return '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + canonico(x[k])).join(',') + '}';
  }
  return JSON.stringify(x === undefined ? null : x);
}

function fallo(mensaje) { return { ok: false, error: mensaje }; }

/**
 * Revisa una papeleta antes de guardarla.
 * votacion: { metodo, opciones:[{id}], creditos, maxVotosPorOpcion, permiteEnContra }
 * asignacion: [{ opcionId, votos }]
 * Devuelve { ok, error } o { ok:true, asignacion (normalizada y ordenada), costo }.
 */
function validarAsignacion(votacion, asignacion) {
  if (!votacion || !Array.isArray(votacion.opciones)) return fallo('Votación inválida.');
  if (!Array.isArray(asignacion) || !asignacion.length) return fallo('No marcaste ninguna opción.');
  const ids = new Set(votacion.opciones.map(o => o.id));
  const vistos = new Set();
  const limpia = [];
  for (const item of asignacion) {
    const opcionId = item && String(item.opcionId || '');
    const votos = item && Number(item.votos);
    if (!ids.has(opcionId)) return fallo('Una de las opciones no existe en esta votación.');
    if (vistos.has(opcionId)) return fallo('Una opción aparece repetida.');
    vistos.add(opcionId);
    if (!Number.isInteger(votos)) return fallo('Los votos deben ser números enteros.');
    if (votos === 0) continue;
    limpia.push({ opcionId, votos });
  }
  if (!limpia.length) return fallo('No pusiste votos en ninguna opción.');

  if (votacion.metodo === 'simple') {
    if (limpia.length !== 1 || limpia[0].votos !== 1) return fallo('En esta votación eliges una sola opción.');
    return { ok: true, asignacion: limpia, costo: 1 };
  }
  if (votacion.metodo !== 'cuadratica') return fallo('Método de votación desconocido.');

  const max = votacion.maxVotosPorOpcion || 10;
  let total = 0;
  for (const it of limpia) {
    if (it.votos < 0 && !votacion.permiteEnContra) return fallo('En esta votación no se pueden poner votos en contra.');
    if (Math.abs(it.votos) > max) return fallo('El máximo por opción es ' + max + ' votos.');
    total += costo(it.votos);
  }
  if (total > votacion.creditos) {
    return fallo('Usaste ' + total + ' créditos y tienes ' + votacion.creditos + '. Quita algunos votos.');
  }
  limpia.sort((a, b) => (a.opcionId < b.opcionId ? -1 : a.opcionId > b.opcionId ? 1 : 0));
  return { ok: true, asignacion: limpia, costo: total };
}

// Comprobante para quien vota. Solo el hash queda guardado junto a la papeleta.
function generarRecibo(votacionId) {
  const recibo = crypto.randomBytes(9).toString('hex').toUpperCase().match(/.{1,6}/g).join('-');
  return { recibo, reciboHash: hashRecibo(votacionId, recibo) };
}
function hashRecibo(votacionId, recibo) {
  return sha256('agora-recibo:' + String(votacionId) + ':' + String(recibo || '').trim().toUpperCase());
}

/**
 * Cuenta los votos. Es reproducible: cualquiera con las papeletas anónimas
 * publicadas obtiene el mismo resultado y la misma huella.
 */
function calcularResultados(votacion, papeletas) {
  const lista = (papeletas || [])
    .map(p => ({ reciboHash: p.reciboHash, asignacion: (p.asignacion || []).map(a => ({ opcionId: a.opcionId, votos: a.votos })), costo: p.costo }))
    .sort((a, b) => (a.reciboHash < b.reciboHash ? -1 : a.reciboHash > b.reciboHash ? 1 : 0));

  const por = {};
  votacion.opciones.forEach((o, i) => {
    por[o.id] = { id: o.id, texto: o.texto, propuestaId: o.propuestaId || null, orden: i, votos: 0, aFavor: 0, enContra: 0, personas: 0, creditos: 0 };
  });
  let creditosUsados = 0;
  for (const p of lista) {
    creditosUsados += p.costo || 0;
    for (const a of p.asignacion) {
      const o = por[a.opcionId];
      if (!o) continue; // una papeleta corrupta no puede inventar opciones
      o.votos += a.votos;
      if (a.votos > 0) o.aFavor += a.votos; else o.enContra += -a.votos;
      o.personas += 1;
      o.creditos += costo(a.votos);
    }
  }
  const opciones = Object.values(por).sort((a, b) => (b.votos - a.votos) || (a.orden - b.orden));
  const huella = sha256(canonico({
    votacion: String(votacion._id || votacion.id || ''),
    metodo: votacion.metodo,
    opciones: votacion.opciones.map(o => o.id),
    papeletas: lista.map(p => [p.reciboHash, p.asignacion.map(a => [a.opcionId, a.votos])])
  }));
  const empate = opciones.length > 1 && opciones[0].votos === opciones[1].votos;
  return {
    metodo: votacion.metodo,
    participantes: lista.length,
    creditosUsados,
    creditosDisponibles: votacion.metodo === 'cuadratica' ? lista.length * (votacion.creditos || 0) : null,
    opciones: opciones.map(({ orden, ...o }) => o),
    empate,
    huella,
    calculadoAt: new Date().toISOString()
  };
}

// Papeletas tal como se publican al cerrar: sin nombres, sin fechas.
function papeletasPublicas(papeletas) {
  return (papeletas || [])
    .map(p => ({ reciboHash: p.reciboHash, asignacion: (p.asignacion || []).map(a => ({ opcionId: a.opcionId, votos: a.votos })), costo: p.costo }))
    .sort((a, b) => (a.reciboHash < b.reciboHash ? -1 : 1));
}

module.exports = { costo, validarAsignacion, generarRecibo, hashRecibo, calcularResultados, papeletasPublicas, canonico, sha256 };

// Registro de auditoría encadenado.
// Cada entrada lleva el hash de la anterior; alterar una entrada vieja rompe la cadena.
'use strict';
const { sha256, canonico } = require('./cuadratica');

const GENESIS = '0'.repeat(64);

function hashEntrada(e) {
  return sha256(canonico({
    seq: e.seq, tipo: e.tipo, espacioId: e.espacioId || null, actor: e.actor || null,
    objeto: e.objeto || null, datos: e.datos || {}, fecha: e.fecha, hashPrevio: e.hashPrevio
  }));
}

// Construye la siguiente entrada a partir de la última (o del inicio).
function encadenar(ultima, nueva) {
  const e = {
    seq: ultima ? ultima.seq + 1 : 1,
    tipo: nueva.tipo,
    espacioId: nueva.espacioId ? String(nueva.espacioId) : null,
    actor: nueva.actor ? String(nueva.actor) : null,
    objeto: nueva.objeto ? String(nueva.objeto) : null,
    // Se normaliza como JSON para que la huella se calcule sobre lo mismo que se guarda
    // (sin undefined, fechas como texto).
    datos: JSON.parse(JSON.stringify(nueva.datos || {})),
    fecha: nueva.fecha || new Date().toISOString(),
    hashPrevio: ultima ? ultima.hash : GENESIS
  };
  e.hash = hashEntrada(e);
  return e;
}

// Revisa una lista ordenada por seq. Devuelve { ok, rotaEn }.
// ancla: la entrada anterior a la lista (si se revisa un tramo y no desde el inicio).
function verificarCadena(lista, ancla) {
  let previo = ancla || null;
  for (const e of lista) {
    const esperadoPrevio = previo ? previo.hash : GENESIS;
    if (previo && e.seq !== previo.seq + 1) return { ok: false, rotaEn: e.seq, motivo: 'falta una entrada' };
    if (e.hashPrevio !== esperadoPrevio) return { ok: false, rotaEn: e.seq, motivo: 'no calza con la anterior' };
    if (hashEntrada(e) !== e.hash) return { ok: false, rotaEn: e.seq, motivo: 'la entrada fue alterada' };
    previo = e;
  }
  return { ok: true, entradas: lista.length };
}

// Guarda una entrada. Si dos llegan al mismo tiempo, el índice único de seq
// rechaza a una y se reintenta con la nueva última entrada.
async function registrar(nueva) {
  const { Registro } = require('../../models/comunidad/registro');
  for (let intento = 0; intento < 6; intento++) {
    const ultima = await Registro.findOne().sort({ seq: -1 }).lean();
    const e = encadenar(ultima, nueva);
    try {
      await Registro.create(e);
      return e;
    } catch (err) {
      if (err && err.code === 11000) continue;
      throw err;
    }
  }
  throw Object.assign(new Error('No se pudo registrar la acción en la auditoría. Intenta de nuevo.'), { status: 503 });
}

module.exports = { encadenar, verificarCadena, hashEntrada, registrar, GENESIS };

// Base de datos comunitaria (Ágora y, más adelante, la red social ciudadana).
//
// Vive en una base lógica distinta de la de los módulos cognitivos, dentro del
// mismo clúster y con la misma conexión. Así:
//   - los servicios cognitivos no pueden leer datos comunitarios por accidente,
//   - exportar los datos de una comunidad es exportar una base,
//   - la frontera entre Fundación y Empresa queda trazada desde el inicio.
'use strict';
const mongoose = require('mongoose');

const NOMBRE = process.env.AGORA_DB_NAME || 'ld_comunidad';

let conexion = null;

function comunidadDb() {
  if (!conexion) conexion = mongoose.connection.useDb(NOMBRE, { useCache: true });
  return conexion;
}

// Define un modelo una sola vez sobre la conexión comunitaria.
function modelo(nombre, schema) {
  const db = comunidadDb();
  return db.models[nombre] || db.model(nombre, schema);
}

module.exports = { comunidadDb, modelo, NOMBRE };

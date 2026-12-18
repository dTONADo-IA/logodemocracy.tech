// Dobles de prueba compartidos: reemplazan módulos en la caché de require
// para que las pruebas no usen red, base de datos real ni créditos de IA.
'use strict';
const path = require('path');
const Module = require('module');

const RAIZ = path.join(__dirname, '..', '..');

function inyectar(rutaRelativa, exportsFalsos) {
  const ruta = require.resolve(path.join(RAIZ, rutaRelativa));
  require.cache[ruta] = { id: ruta, filename: ruta, loaded: true, exports: exportsFalsos };
  return ruta;
}

// Paquetes de npm (funciona aunque no estén instalados).
const paquetesFalsos = {};
const resolverOriginal = Module._resolveFilename;
Module._resolveFilename = function (pedido, ...resto) {
  if (paquetesFalsos[pedido]) return 'paquete-falso:' + pedido;
  return resolverOriginal.call(this, pedido, ...resto);
};
function inyectarPaquete(nombre, exportsFalsos) {
  paquetesFalsos[nombre] = true;
  const id = 'paquete-falso:' + nombre;
  require.cache[id] = { id, filename: id, loaded: true, exports: exportsFalsos };
}

function cargar(rutaRelativa) {
  return require(path.join(RAIZ, rutaRelativa));
}

function silenciar() {
  const orig = { log: console.log, warn: console.warn, error: console.error };
  console.log = console.warn = console.error = () => {};
  return () => Object.assign(console, orig);
}

module.exports = { RAIZ, inyectar, inyectarPaquete, cargar, silenciar };

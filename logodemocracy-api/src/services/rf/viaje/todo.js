// Carga todos los viajes y habilidades en el servidor. El navegador carga los mismos archivos uno por uno.
'use strict';
const C = require('./contenido');
const lista = require('./viajes/indice');
lista.habilidades.forEach(id => require('./habilidades/' + id));
lista.viajes.forEach(id => require('./viajes/' + id));
module.exports = C;

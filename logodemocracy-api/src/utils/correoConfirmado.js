// Se exige cuando la función «correo-confirmado» está activa en el panel de control.
// Permisos que se dan por correo (listas en variables de entorno): solo valen si la
// persona confirmó que ese correo es suyo. Registrarse con un correo no lo prueba.
'use strict';
function enLista(variable, user) {
  if (!user || (!user.emailVerifiedAt && require('../../../modules/modulosSitio').rige('correo-confirmado'))) return false;
  const lista = String(process.env[variable] || '').toLowerCase().split(/[,;\s]+/).filter(Boolean);
  return lista.includes(String(user.email || '').toLowerCase());
}
module.exports = { enLista };

// Emparejamiento de Ágora (función pura, sin base de datos).
// Reglas que nunca se relajan:
//   · Adolescentes solo con adolescentes; adultos solo con adultos; cuentas de prueba solo entre sí.
//   · Mismo tema.
//   · Dos personas nunca vuelven a coincidir (conversación única).
// Preferencias que sí se negocian:
//   · Afín / distinto / sorpréndeme: ambas partes deben aceptar la relación entre sus valores.
//   · País: es una preferencia. Primero se busca en el país pedido; quien amplía acepta cualquiera.
'use strict';
const { correlacion, umbral } = require('./valores');

function aceptaModo(modo, rel) { return modo === 'sorpresa' || modo === rel; }
function aceptaPais(yo, otro) { return !yo.paisPref || yo.paisPref === otro.pais; }

/**
 * @param yo         { userId, grupo, prueba, temaClave, modo, paisPref, pais, perfil, desde }
 * @param candidatos lista con la misma forma (personas en espera)
 * @param yaHablaron función (idA, idB) → true si ya conversaron
 * @param azar       función que devuelve [0,1) (inyectable en pruebas)
 * @returns { candidato, relacion, cercania } o null
 */
function elegir(yo, candidatos, yaHablaron, azar = Math.random) {
  const u = umbral();
  const validos = [];
  for (const c of candidatos || []) {
    if (String(c.userId) === String(yo.userId)) continue;
    if (c.grupo !== yo.grupo || !!c.prueba !== !!yo.prueba) continue;
    if (c.temaClave !== yo.temaClave) continue;
    if (yaHablaron && yaHablaron(yo.userId, c.userId)) continue;
    const r = correlacion(yo.perfil, c.perfil);
    const rel = r >= u ? 'afin' : 'distinto';
    if (!aceptaModo(yo.modo, rel) || !aceptaModo(c.modo, rel)) continue;
    if (!aceptaPais(yo, c) || !aceptaPais(c, yo)) continue;
    validos.push({ candidato: c, relacion: rel, cercania: r });
  }
  if (!validos.length) return null;
  // Desempate: quien lleva más tiempo esperando va primero.
  const antes = (a, b) => new Date(a.candidato.desde) - new Date(b.candidato.desde);
  if (yo.modo === 'afin') validos.sort((a, b) => (b.cercania - a.cercania) || antes(a, b));
  else if (yo.modo === 'distinto') validos.sort((a, b) => (a.cercania - b.cercania) || antes(a, b));
  else {
    // Sorpréndeme: se elige al azar, pero sin favorecer a nadie por su posición en la lista.
    validos.sort(antes);
    return validos[Math.floor(azar() * validos.length)];
  }
  return validos[0];
}

// Clave estable de un par (no importa el orden) para recordar que ya hablaron.
function clavePar(a, b) { return [String(a), String(b)].sort().join(':'); }

// Alias anónimo para una sola conversación. No se guarda en el perfil.
const ANIMALES = ['Cóndor', 'Huemul', 'Pudú', 'Zorro', 'Colibrí', 'Chucao', 'Lechuza', 'Puma', 'Delfín', 'Garza', 'Tagua', 'Loica', 'Picaflor', 'Llama', 'Vicuña', 'Tortuga', 'Ballena', 'Pingüino', 'Albatros', 'Jaguar', 'Tucán', 'Quetzal', 'Ñandú', 'Carpintero'];
function alias(azar = Math.random) {
  return ANIMALES[Math.floor(azar() * ANIMALES.length)] + ' ' + (100 + Math.floor(azar() * 900));
}

module.exports = { elegir, clavePar, alias, aceptaModo, aceptaPais };

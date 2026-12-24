// Qué ve cada parte y cómo cambia un caso (funciones puras).
// La autoridad solo agrega: no existe una acción suya para ocultar, editar ni borrar.
'use strict';
const COMUNA = {
  id: 'quebrada-clara', nombre: 'Quebrada Clara', ficticia: true,
  temas: ['Luces de la calle', 'Veredas y calles', 'Basura', 'Plazas y árboles', 'Seguridad', 'Consultorio'],
  sectores: ['Centro', 'Estación', 'La Ribera', 'Cerro Alto', 'Los Canelos']
};
const ESPERAN = ['recibido', 'revision', 'reabierto'];
const MOTIVOS = { ilegal: 'Contenido ilegal', datos: 'Datos privados de otra persona', amenaza: 'Amenaza o acoso' };
const espera = c => !c.retiro && ESPERAN.includes(c.estado);

function comun(c) {
  return { numero: c.numero, clase: c.clase, tema: c.tema, sector: c.sector, estado: c.estado, fecha: c.fecha, desde: c.desde, espera: espera(c),
    texto: c.retiro ? null : c.texto, retiro: c.retiro ? { motivo: MOTIVOS[c.retiro.motivo], fecha: c.retiro.fecha } : null,
    respuestas: (c.respuestas || []).map(r => ({ texto: r.texto, fecha: r.fecha })) };
}
// Los vecinos ven todo sin nombres. Cada persona reconoce lo suyo.
function paraVecinos(c, uid) {
  const mio = !!c.autor && c.autor === uid;
  return Object.assign(comun(c), { mio }, mio ? { nombre: c.nombre || null } : {});
}
// La autoridad ve el nombre solo si está autorizado. Nunca la cuenta ni por qué canal llegó cada persona.
function paraAutoridad(casos) {
  const canales = { app: 0, telefono: 0, presencial: 0 };
  casos.forEach(c => { canales[c.canal]++; });
  return { casos: casos.map(c => Object.assign(comun(c), { nombre: c.retiro ? null : c.nombre || null })), canales };
}

// Casos ficticios para mostrar el producto. [clase, tema, sector, días, texto, estado, canal, respuesta, días de la respuesta]
const EJEMPLOS = [
  ['problema', 0, 3, 41, 'La luz del pasaje está apagada hace semanas y de noche no se ve la escalera.', 'recibido', 'telefono'],
  ['problema', 1, 3, 33, 'Hay un hoyo en la vereda frente al paradero. Mi vecina se cayó ahí.', 'revision', 'app'],
  ['problema', 5, 4, 27, 'No contestan el teléfono para pedir hora. Hay que ir a hacer fila a las siete.', 'recibido', 'presencial'],
  ['problema', 0, 3, 22, 'Dos postes seguidos sin luz en la subida.', 'recibido', 'app'],
  ['problema', 2, 2, 19, 'El camión no pasó dos sábados y la basura quedó junto al río.', 'recibido', 'app'],
  ['problema', 4, 1, 15, 'Falta luz y vigilancia a la salida de la estación después de las nueve.', 'revision', 'app'],
  ['problema', 1, 3, 12, 'La baranda de la escalera está suelta.', 'recibido', 'telefono'],
  ['problema', 3, 0, 9, 'Los árboles nuevos de la plaza se están secando.', 'recibido', 'app'],
  ['problema', 0, 1, 36, 'El foco de la esquina de la estación no prende.', 'respondido', 'app', 'Cambiamos el foco el martes. Si vuelve a fallar, avísanos por aquí.', 6],
  ['problema', 1, 4, 25, 'El paso de cebra frente a la escuela está borrado.', 'resuelto', 'presencial', 'Se repintó el paso de cebra.', 11],
  ['pregunta', null, null, 18, '¿Por qué se renovó el contrato de mantención de luces sin una nueva licitación?', 'recibido', 'app'],
  ['pregunta', null, null, 29, '¿Qué dice la ordenanza sobre los puestos en la plaza?', 'respondido', 'app', 'Permite puestos con permiso de temporada. Dejamos el texto completo en el mesón.', 20]
];
function ejemplos(ahora = Date.now()) {
  const f = d => new Date(ahora - d * 864e5);
  return EJEMPLOS.map(([clase, t, s, d, texto, estado, canal, r, dr]) => ({ comuna: COMUNA.id, clase, tema: t == null ? null : COMUNA.temas[t], sector: s == null ? null : COMUNA.sectores[s],
    texto, estado, canal, ejemplo: true, fecha: f(d), desde: f(d), respuestas: r ? [{ texto: r, fecha: f(dr) }] : [] }));
}
module.exports = { COMUNA, ESPERAN, MOTIVOS, espera, paraVecinos, paraAutoridad, ejemplos };

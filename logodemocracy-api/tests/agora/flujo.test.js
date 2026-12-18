// Prueba de punta a punta de los controladores de Ágora con una base simulada en memoria.
// Recorre el ciclo completo y verifica las fronteras de permisos a nivel de API.
//   node --test logodemocracy-api/tests/agora/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const Module = require('module');

// Sustituye mongoose y bcryptjs por simuladores: la prueba no toca ninguna base real.
const fake = require('./fakeMongoose');
const cargaOriginal = Module._load;
Module._load = function (pedido, padre, esPrincipal) {
  if (pedido === 'mongoose') return fake;
  if (pedido === 'bcryptjs') return { compare: async () => false, hash: async () => 'x' };
  return cargaOriginal.apply(this, arguments);
};

const SRC = path.join(__dirname, '..', '..', 'src');
const User = require(path.join(SRC, 'models/User'));
const espacios = require(path.join(SRC, 'controllers/agora/espaciosController'));
const asuntos = require(path.join(SRC, 'controllers/agora/asuntosController'));
const propuestas = require(path.join(SRC, 'controllers/agora/propuestasController'));
const votaciones = require(path.join(SRC, 'controllers/agora/votacionesController'));
const seguimiento = require(path.join(SRC, 'controllers/agora/seguimientoController'));
const moderacion = require(path.join(SRC, 'controllers/agora/moderacionController'));
const { Votacion, Papeleta, Participacion } = require(path.join(SRC, 'models/comunidad/votacion'));
const { Registro } = require(path.join(SRC, 'models/comunidad/registro'));
const { Membresia } = require(path.join(SRC, 'models/comunidad/estructura'));

// Llama un controlador como lo haría Express y devuelve { status, body }.
async function llamar(fn, { user = null, params = {}, body = {}, query = {} } = {}) {
  let status = 200, cuerpo;
  const res = { status(n) { status = n; return this; }, json(o) { cuerpo = o; return this; }, sendStatus(n) { status = n; return this; } };
  await fn({ user, params, body, query, headers: {}, method: 'TEST', originalUrl: '/test', socket: {} }, res);
  return { status, body: cuerpo };
}
const ok = (r, msg) => { assert.ok(r.status < 300, (msg || '') + ' → ' + r.status + ' ' + JSON.stringify(r.body)); return r.body; };
const no = (r, codigo, msg) => { assert.equal(r.status, codigo, (msg || '') + ' → ' + JSON.stringify(r.body)); return r.body; };

async function persona(email, nombre, extra) {
  const u = await User.create(Object.assign({ email, passwordHash: 'x', name: nombre }, extra || {}));
  return u.toObject();
}

test('ciclo completo de Ágora y fronteras de permisos', async () => {
  fake._reiniciar();
  const operador = await persona('operador@ld.cl', 'Equipo LD', { role: 'admin' });
  const coord = await persona('coord@ld.cl', 'Carla Coordinadora');
  const mod = await persona('mod@ld.cl', 'Mario Moderador');
  const ana = await persona('ana@ld.cl', 'Ana');
  const beto = await persona('beto@ld.cl', 'Beto');
  const menor = await persona('menor@ld.cl', 'Menor', { age_range: 'menos_18' });
  const funcionaria = await persona('func@muni.cl', 'Funcionaria Municipal');
  const extrano = await persona('extra@ld.cl', 'Sin espacio');

  // --- espacio: solo el operador lo crea ---
  no(await llamar(espacios.crear, { user: ana, body: { nombre: 'Villa Esperanza' } }), 403, 'un ciudadano no crea espacios');
  const e = ok(await llamar(espacios.crear, { user: operador, body: { nombre: 'Villa Esperanza', territorio: 'Comuna de Prueba', reglas: 'Respeto. Sin datos personales.' } })).espacio;
  assert.equal(e.slug, 'villa-esperanza');

  // --- unirse exige aceptar reglas ---
  no(await llamar(espacios.unirse, { user: ana, params: { id: e.id }, body: {} }), 400, 'sin aceptar reglas');
  for (const u of [ana, beto, menor, coord, mod]) ok(await llamar(espacios.unirse, { user: u, params: { id: e.id }, body: { aceptoReglas: true } }));

  // --- roles: el operador nombra la primera coordinación; la coordinación nombra moderación ---
  no(await llamar(espacios.asignarRol, { user: ana, params: { id: e.id }, body: { email: 'coord@ld.cl', rol: 'coordinador', motivo: 'me autonombro' } }), 403);
  ok(await llamar(espacios.asignarRol, { user: operador, params: { id: e.id }, body: { email: 'coord@ld.cl', rol: 'coordinador', motivo: 'Elegida en asamblea vecinal' } }));
  ok(await llamar(espacios.asignarRol, { user: coord, params: { id: e.id }, body: { email: 'mod@ld.cl', rol: 'moderador', motivo: 'Propuesto por la asamblea' } }));
  no(await llamar(espacios.asignarRol, { user: coord, params: { id: e.id }, body: { email: 'menor@ld.cl', rol: 'moderador', motivo: 'prueba de menor' } }), 400, 'menores no moderan');
  const vistaEsp = ok(await llamar(espacios.ver, { user: ana, params: { id: e.id } }));
  assert.equal(vistaEsp.coordinacion.length, 2, 'la coordinación es pública');

  // --- organización municipal verificada con credencial ---
  const org = ok(await llamar(espacios.crearOrganizacion, { user: operador, body: { nombre: 'Municipalidad de Prueba', tipo: 'municipalidad', espacios: [e.id] } })).organizacion;
  no(await llamar(espacios.otorgarCredencial, { user: coord, params: { id: org.id }, body: { email: 'func@muni.cl', permisos: ['responder'] } }), 403, 'la coordinación no otorga credenciales');
  const cred = ok(await llamar(espacios.otorgarCredencial, { user: operador, params: { id: org.id }, body: { email: 'func@muni.cl', cargo: 'Dideco', permisos: ['responder', 'comprometer'] } }));

  // --- asunto ---
  no(await llamar(asuntos.crear, { user: extrano, params: { id: e.id }, body: { titulo: 'Luminarias apagadas', descripcion: 'x'.repeat(40) } }), 403, 'no miembro no plantea asuntos');
  no(await llamar(asuntos.crear, { user: menor, params: { id: e.id }, body: { titulo: 'Luminarias apagadas', descripcion: 'x'.repeat(40) } }), 403, 'menor no escribe');
  no(await llamar(asuntos.crear, { user: ana, params: { id: e.id }, body: { titulo: 'corto', descripcion: 'x' } }), 400, 'validación');
  const a = ok(await llamar(asuntos.crear, { user: ana, params: { id: e.id }, body: { titulo: 'Luminarias apagadas en el pasaje 4', descripcion: 'Hace tres meses que el pasaje 4 está a oscuras y la gente evita pasar de noche.', categoria: 'seguridad' } })).asunto;
  assert.equal(a.etapa, 'conversacion');
  const lista = ok(await llamar(asuntos.listar, { user: null, params: { id: e.id }, query: {} }));
  assert.equal(lista.asuntos.length, 1, 'lectura pública sin sesión');
  assert.equal(lista.asuntos[0].autor.esMio, false);
  assert.equal(JSON.stringify(lista).includes('ana@ld.cl'), false, 'nunca se expone el correo');

  // --- conversación (el menor puede leer, no escribir) ---
  ok(await llamar(asuntos.intervenir, { user: beto, params: { asuntoId: a.id }, body: { espacio: 'conversacion', tipo: 'experiencia', texto: 'Yo vivo ahí y es verdad, ayer casi me caigo.' } }));
  no(await llamar(asuntos.intervenir, { user: menor, params: { asuntoId: a.id }, body: { espacio: 'conversacion', tipo: 'opinion', texto: 'hola a todos' } }), 403);
  no(await llamar(asuntos.intervenir, { user: ana, params: { asuntoId: a.id }, body: { espacio: 'debate', tipo: 'argumento_favor', texto: 'todavía no hay debate' } }), 409, 'el debate no está abierto');
  ok(await llamar(asuntos.listarIntervenciones, { user: menor, params: { asuntoId: a.id }, query: { espacio: 'conversacion' } }));

  // --- respuesta institucional: con credencial, sin ser miembro; nunca modera ---
  no(await llamar(asuntos.intervenir, { user: funcionaria, params: { asuntoId: a.id }, body: { espacio: 'conversacion', tipo: 'opinion', texto: 'Opino como persona' } }), 403, 'sin membresía no participa como persona');
  const resp = ok(await llamar(asuntos.intervenir, { user: funcionaria, params: { asuntoId: a.id }, body: { espacio: 'conversacion', tipo: 'respuesta_institucional', texto: 'Tomamos nota; enviaremos una cuadrilla.', comoOrganizacion: org.id } })).intervencion;
  assert.equal(resp.autor.organizacion.nombre, 'Municipalidad de Prueba');
  assert.equal(resp.autor.nombre, 'Funcionaria Municipal', 'se ve la persona real detrás de la institución');
  no(await llamar(moderacion.pendientes, { user: funcionaria, params: { id: e.id } }), 403, 'la municipalidad no ve reportes');

  // --- etapas: solo la coordinación ---
  no(await llamar(asuntos.cambiarEtapa, { user: operador, params: { asuntoId: a.id }, body: { etapa: 'debate', motivo: 'operador no gobierna' } }), 403, 'el operador no cambia etapas');
  no(await llamar(asuntos.cambiarEtapa, { user: funcionaria, params: { asuntoId: a.id }, body: { etapa: 'debate', motivo: 'municipio no gobierna' } }), 403);
  ok(await llamar(asuntos.cambiarEtapa, { user: coord, params: { asuntoId: a.id }, body: { etapa: 'debate', motivo: 'Hay suficiente información' } }));

  // --- debate tipado ---
  no(await llamar(asuntos.intervenir, { user: beto, params: { asuntoId: a.id }, body: { espacio: 'debate', tipo: 'evidencia', texto: 'Hay datos' } }), 400, 'evidencia sin fuente');
  ok(await llamar(asuntos.intervenir, { user: beto, params: { asuntoId: a.id }, body: { espacio: 'debate', tipo: 'evidencia', texto: 'El reclamo está ingresado', fuentes: [{ titulo: 'Reclamo OIRS', url: 'https://muni.cl/oirs/123' }] } }));
  const arg = ok(await llamar(asuntos.intervenir, { user: ana, params: { asuntoId: a.id }, body: { espacio: 'debate', tipo: 'argumento_favor', posicion: 'Instalar luminarias LED', texto: 'Las LED gastan menos y duran más.' } })).intervencion;
  ok(await llamar(asuntos.intervenir, { user: coord, params: { asuntoId: a.id }, body: { espacio: 'debate', tipo: 'argumento_contra', posicion: 'Instalar luminarias LED', texto: 'Primero hay que reparar el cableado.', respondeA: arg.id } }));

  // --- síntesis: la escribe la coordinación; cualquiera la puede cuestionar ---
  no(await llamar(asuntos.crearSintesis, { user: ana, params: { asuntoId: a.id }, body: { texto: 'x' } }), 403);
  const s = ok(await llamar(asuntos.crearSintesis, { user: coord, params: { asuntoId: a.id }, body: { acuerdos: ['Falta iluminación'], desacuerdos: ['Si partir por el cableado o por las luminarias'], publicar: true } })).sintesis;
  ok(await llamar(asuntos.corregirSintesis, { user: beto, params: { sintesisId: s.id }, body: { texto: 'Faltó mencionar que el reclamo ya está ingresado.' } }));

  // --- propuestas con versiones y coautoría ---
  ok(await llamar(asuntos.cambiarEtapa, { user: coord, params: { asuntoId: a.id }, body: { etapa: 'propuestas', motivo: 'Pasamos a propuestas' } }));
  const p1 = ok(await llamar(propuestas.crear, { user: ana, params: { asuntoId: a.id }, body: { titulo: 'Luminarias LED en el pasaje 4', texto: 'Instalar seis luminarias LED solares en el pasaje 4 en los próximos tres meses.' } })).propuesta;
  const p2 = ok(await llamar(propuestas.crear, { user: beto, params: { asuntoId: a.id }, body: { titulo: 'Reparar el cableado existente', texto: 'Pedir a la compañía eléctrica revisar y reparar el cableado del pasaje antes de cualquier otra obra.' } })).propuesta;
  no(await llamar(propuestas.editar, { user: beto, params: { propuestaId: p1.id }, body: { versionBase: 1, titulo: p1.titulo, texto: p1.texto + ' Cambio ajeno.', resumenCambio: 'cambio sin permiso' } }), 403, 'no coautor no edita');
  ok(await llamar(propuestas.agregarCoautor, { user: ana, params: { propuestaId: p1.id }, body: { email: 'beto@ld.cl' } }));
  ok(await llamar(propuestas.editar, { user: beto, params: { propuestaId: p1.id }, body: { versionBase: 1, titulo: p1.titulo, texto: p1.texto + ' Con mantención anual.', resumenCambio: 'Agrega mantención anual' } }));
  no(await llamar(propuestas.editar, { user: ana, params: { propuestaId: p1.id }, body: { versionBase: 1, titulo: p1.titulo, texto: p1.texto + ' Otro.', resumenCambio: 'versión vieja' } }), 409, 'no se pisa una versión más nueva');
  const vp = ok(await llamar(propuestas.ver, { user: null, params: { propuestaId: p1.id } }));
  assert.equal(vp.versiones.length, 2);
  assert.equal(vp.versiones[0].autor.nombre, 'Beto');
  ok(await llamar(propuestas.apoyar, { user: coord, params: { propuestaId: p1.id } }));
  const ap = ok(await llamar(propuestas.apoyar, { user: coord, params: { propuestaId: p1.id } }));
  assert.equal(ap.apoyos, 1, 'apoyar dos veces cuenta una');

  // --- votación cuadrática ---
  ok(await llamar(asuntos.cambiarEtapa, { user: coord, params: { asuntoId: a.id }, body: { etapa: 'participacion', motivo: 'Abrimos votación' } }));
  no(await llamar(votaciones.crear, { user: funcionaria, params: { id: e.id }, body: {} }), 403, 'la municipalidad no convoca votaciones');
  const cierra = new Date(Date.now() + 2 * 86400000).toISOString();
  const vt = ok(await llamar(votaciones.crear, { user: coord, params: { id: e.id }, body: { asuntoId: a.id, titulo: 'Prioridad para el pasaje 4', pregunta: '¿Qué debería hacerse primero en el pasaje 4?', metodo: 'cuadratica', creditos: 100, propuestaIds: [p1.id, p2.id], opciones: ['Ninguna de las dos por ahora'], cierra } })).votacion;
  assert.equal(vt.opciones.length, 3);
  assert.equal(vt.maxVotosPorOpcion, 10);
  assert.match(vt.alcance, /no reemplaza/i, 'siempre aclara que es una preferencia comunitaria');
  const [o1, o2] = vt.opciones;
  no(await llamar(propuestas.editar, { user: ana, params: { propuestaId: p1.id }, body: { versionBase: 2, titulo: p1.titulo, texto: 'texto nuevo que no debería entrar porque está congelada' , resumenCambio: 'intento' } }), 409, 'propuesta congelada no se edita');

  no(await llamar(votaciones.votar, { user: ana, params: { votacionId: vt.id }, body: { asignacion: [{ opcionId: o1.id, votos: 6 }] } }), 400, 'sin confirmar que entiende');
  no(await llamar(votaciones.votar, { user: ana, params: { votacionId: vt.id }, body: { entiendo: true, asignacion: [{ opcionId: o1.id, votos: 8 }, { opcionId: o2.id, votos: 7 }] } }), 400, 'excede créditos');
  const r1 = ok(await llamar(votaciones.votar, { user: ana, params: { votacionId: vt.id }, body: { entiendo: true, asignacion: [{ opcionId: o1.id, votos: 8 }, { opcionId: o2.id, votos: 6 }] } }));
  assert.equal(r1.costo, 100);
  no(await llamar(votaciones.votar, { user: ana, params: { votacionId: vt.id }, body: { entiendo: true, asignacion: [{ opcionId: o1.id, votos: 1 }] } }), 409, 'no se vota dos veces');
  ok(await llamar(votaciones.votar, { user: beto, params: { votacionId: vt.id }, body: { entiendo: true, asignacion: [{ opcionId: o2.id, votos: 10 }] } }));
  ok(await llamar(votaciones.votar, { user: coord, params: { votacionId: vt.id }, body: { entiendo: true, asignacion: [{ opcionId: o1.id, votos: 3 }] } }));
  no(await llamar(votaciones.votar, { user: menor, params: { votacionId: vt.id }, body: { entiendo: true, asignacion: [{ opcionId: o1.id, votos: 1 }] } }), 403, 'menor no vota');
  no(await llamar(votaciones.votar, { user: funcionaria, params: { votacionId: vt.id }, body: { entiendo: true, asignacion: [{ opcionId: o1.id, votos: 1 }] } }), 403, 'la credencial no da voto');
  // Alguien que se une después de abrir la votación no vota (evita inflar el padrón).
  await llamar(espacios.unirse, { user: extrano, params: { id: e.id }, body: { aceptoReglas: true } });
  await Membresia.updateOne({ userId: extrano._id }, { $set: { createdAt: new Date(Date.now() + 1000) } });
  no(await llamar(votaciones.votar, { user: extrano, params: { votacionId: vt.id }, body: { entiendo: true, asignacion: [{ opcionId: o1.id, votos: 1 }] } }), 403, 'miembro posterior a la apertura');

  // Voto secreto: la papeleta no guarda quién votó y la participación no guarda qué votó.
  const pap = await Papeleta.find({}).lean();
  assert.equal(pap.length, 3);
  assert.ok(pap.every(x => !('userId' in x) && !('createdAt' in x)), 'papeletas sin persona ni hora');
  const part = await Participacion.find({}).lean();
  assert.ok(part.every(x => !('asignacion' in x) && !('createdAt' in x)), 'participaciones sin contenido ni hora');
  const regVoto = (await Registro.find({ tipo: 'voto' }).lean())[0];
  assert.equal(regVoto.actor, null, 'la auditoría no registra quién votó');
  assert.match(regVoto.fecha, /^\d{4}-\d\d-\d\d$/, 'fecha del voto solo con el día');

  // Antes del cierre no hay resultados ni papeletas públicas.
  assert.equal(ok(await llamar(votaciones.ver, { user: ana, params: { votacionId: vt.id } })).votacion.resultado, null);
  no(await llamar(votaciones.papeletas, { user: null, params: { votacionId: vt.id } }), 409);

  // Vence el plazo → la siguiente consulta hace el conteo.
  await Votacion.updateOne({ _id: vt.id }, { $set: { cierra: new Date(Date.now() - 1000) } });
  const cerrada = ok(await llamar(votaciones.ver, { user: null, params: { votacionId: vt.id } })).votacion;
  assert.equal(cerrada.estado, 'cerrada');
  assert.equal(cerrada.resultado.participantes, 3);
  assert.deepEqual(cerrada.resultado.opciones.map(o => [o.id, o.votos]), [[o2.id, 16], [o1.id, 11], [vt.opciones[2].id, 0]]);
  const pub = ok(await llamar(votaciones.papeletas, { user: null, params: { votacionId: vt.id } }));
  assert.equal(pub.coincide, true, 'el recuento público coincide con la huella');
  assert.equal(ok(await llamar(votaciones.verificarRecibo, { user: null, params: { votacionId: vt.id }, body: { recibo: r1.recibo } })).incluido, true);
  assert.equal(ok(await llamar(votaciones.verificarRecibo, { user: null, params: { votacionId: vt.id }, body: { recibo: 'AAAAAA-BBBBBB-CCCCCC' } })).incluido, false);
  no(await llamar(votaciones.votar, { user: mod, params: { votacionId: vt.id }, body: { entiendo: true, asignacion: [{ opcionId: o1.id, votos: 1 }] } }), 409, 'cerrada');
  no(await llamar(votaciones.anular, { user: coord, params: { votacionId: vt.id }, body: { motivo: 'quiero anular una cerrada' } }), 409, 'cerrada no se anula');

  // --- seguimiento ---
  ok(await llamar(asuntos.cambiarEtapa, { user: coord, params: { asuntoId: a.id }, body: { etapa: 'seguimiento', motivo: 'Resultado entregado al municipio' } }));
  no(await llamar(seguimiento.crear, { user: ana, params: { asuntoId: a.id }, body: { descripcion: 'Compromiso que no me corresponde' } }), 400, 'una persona no registra compromisos institucionales');
  const c = ok(await llamar(seguimiento.crear, { user: funcionaria, params: { asuntoId: a.id }, body: { comoOrganizacion: org.id, descripcion: 'Reparar el cableado del pasaje 4 antes de marzo.', responsable: 'Dirección de Obras', fechaComprometida: '2031-03-01' } })).compromiso;
  no(await llamar(seguimiento.actualizar, { user: funcionaria, params: { compromisoId: c.id }, body: { comoOrganizacion: org.id, estado: 'cumplido', texto: 'Listo, todo reparado.' } }), 400, 'cumplido exige evidencia');
  const c2 = ok(await llamar(seguimiento.actualizar, { user: ana, params: { compromisoId: c.id }, body: { estado: 'cumplido', texto: 'Pasé hoy y sigue oscuro el pasaje.' } })).compromiso;
  assert.equal(c2.estado, 'anunciado', 'la comunidad observa pero no cambia el estado oficial');
  assert.equal(c2.actualizaciones[0].origen, 'comunitaria');

  // --- moderación: reporte, decisión con motivo, apelación resuelta por otra persona ---
  const ofensa = ok(await llamar(asuntos.intervenir, { user: beto, params: { asuntoId: a.id }, body: { espacio: 'conversacion', tipo: 'opinion', texto: 'El vecino del 12 es un delincuente, vive en calle X 123.' } })).intervencion;
  no(await llamar(moderacion.reportar, { user: beto, body: { objetoTipo: 'intervencion', objetoId: ofensa.id, motivo: 'otro' } }), 400, 'no se reporta lo propio');
  ok(await llamar(moderacion.reportar, { user: ana, body: { objetoTipo: 'intervencion', objetoId: ofensa.id, motivo: 'datos_personales', detalle: 'Publica una dirección' } }));
  const pend = ok(await llamar(moderacion.pendientes, { user: mod, params: { id: e.id } })).reportes;
  assert.equal(pend.length, 1);
  ok(await llamar(moderacion.decidir, { user: mod, params: { reporteId: pend[0].id }, body: { accion: 'ocultar', motivo: 'Expone el domicilio de un vecino.', regla: 'Sin datos personales' } }));
  const conv = ok(await llamar(asuntos.listarIntervenciones, { user: ana, params: { asuntoId: a.id }, query: { espacio: 'conversacion' } })).intervenciones;
  const oculta = conv.find(i => i.id === ofensa.id);
  assert.equal(oculta.oculta, true);
  assert.equal(oculta.texto, '', 'el texto oculto no se entrega a otros');
  assert.equal(oculta.moderacion.regla, 'Sin datos personales', 'el motivo sí es visible');
  ok(await llamar(moderacion.apelar, { user: beto, body: { objetoTipo: 'intervencion', objetoId: ofensa.id, texto: 'Solo quería advertir a la comunidad, no exponer a nadie.' } }));
  no(await llamar(moderacion.resolverApelacion, { user: mod, params: { reporteId: pend[0].id }, body: { resultado: 'revertida', motivo: 'me revierto a mí mismo' } }), 403, 'no resuelve quien decidió');
  ok(await llamar(moderacion.resolverApelacion, { user: coord, params: { reporteId: pend[0].id }, body: { resultado: 'mantenida', motivo: 'La regla de datos personales es clara.' } }));

  // --- revocar credencial surte efecto de inmediato ---
  ok(await llamar(espacios.revocarCredencial, { user: operador, params: { id: cred.id }, body: { motivo: 'Cambio de funciones' } }));
  no(await llamar(asuntos.intervenir, { user: funcionaria, params: { asuntoId: a.id }, body: { espacio: 'conversacion', tipo: 'respuesta_institucional', texto: 'Respuesta tras la revocación', comoOrganizacion: org.id } }), 403, 'credencial revocada');

  // --- auditoría íntegra ---
  const verif = ok(await llamar(espacios.verificarCadena, { user: null, query: {} }));
  assert.equal(verif.ok, true, 'la cadena de auditoría está íntegra');
  assert.ok(verif.revisadas >= 15);
  const tipos = new Set((await Registro.find({}).lean()).map(x => x.tipo));
  for (const t of ['espacio_creado', 'rol_asignado', 'organizacion_verificada', 'credencial_otorgada', 'respuesta_institucional', 'etapa_cambiada', 'propuesta_version', 'votacion_creada', 'voto', 'votacion_cerrada', 'compromiso_registrado', 'moderacion', 'apelacion_resuelta', 'credencial_revocada']) {
    assert.ok(tipos.has(t), 'falta en la auditoría: ' + t);
  }
});

test('votación simple y anulación con motivo', async () => {
  fake._reiniciar();
  const operador = await persona('op2@ld.cl', 'Op', { role: 'admin' });
  const coord = await persona('c2@ld.cl', 'Coord');
  const u = await persona('u2@ld.cl', 'U');
  const e = ok(await llamar(espacios.crear, { user: operador, body: { nombre: 'Barrio Norte' } })).espacio;
  for (const x of [coord, u]) ok(await llamar(espacios.unirse, { user: x, params: { id: e.id }, body: { aceptoReglas: true } }));
  ok(await llamar(espacios.asignarRol, { user: operador, params: { id: e.id }, body: { email: 'c2@ld.cl', rol: 'coordinador', motivo: 'Asamblea fundacional' } }));
  no(await llamar(votaciones.crear, { user: coord, params: { id: e.id }, body: { titulo: 'Fecha', pregunta: '¿Cuándo hacemos la fiesta?', metodo: 'simple', opciones: ['Sábado'], cierra: new Date(Date.now() + 86400000).toISOString() } }), 400, 'dos opciones mínimo');
  no(await llamar(votaciones.crear, { user: coord, params: { id: e.id }, body: { titulo: 'Fecha', pregunta: '¿Cuándo hacemos la fiesta?', metodo: 'simple', opciones: ['Sábado', 'Domingo'], cierra: new Date(Date.now() + 60000).toISOString() } }), 400, 'mínimo una hora');
  const vt = ok(await llamar(votaciones.crear, { user: coord, params: { id: e.id }, body: { titulo: 'Fecha de la fiesta', pregunta: '¿Cuándo hacemos la fiesta del barrio?', metodo: 'simple', opciones: ['Sábado', 'Domingo'], cierra: new Date(Date.now() + 86400000).toISOString() } })).votacion;
  no(await llamar(votaciones.votar, { user: u, params: { votacionId: vt.id }, body: { entiendo: true, asignacion: [{ opcionId: 'o1', votos: 1 }, { opcionId: 'o2', votos: 1 }] } }), 400, 'simple: una opción');
  ok(await llamar(votaciones.votar, { user: u, params: { votacionId: vt.id }, body: { entiendo: true, asignacion: [{ opcionId: 'o2', votos: 1 }] } }));
  no(await llamar(votaciones.anular, { user: coord, params: { votacionId: vt.id }, body: { motivo: 'corto' } }), 400, 'motivo obligatorio y suficiente');
  ok(await llamar(votaciones.anular, { user: coord, params: { votacionId: vt.id }, body: { motivo: 'La pregunta omitió la opción del viernes que pidió la asamblea.' } }));
  const vista = ok(await llamar(votaciones.ver, { user: u, params: { votacionId: vt.id } })).votacion;
  assert.equal(vista.estado, 'anulada');
  assert.match(vista.anulacion.motivo, /viernes/);
});

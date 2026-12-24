// Prueba de punta a punta de Ágora con una base simulada en memoria (sin red, sin IA real).
//   node --test logodemocracy-api/tests/agora/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const Module = require('module');

const fake = require('./fakeMongoose');
const cargaOriginal = Module._load;
Module._load = function (pedido) {
  if (pedido === 'mongoose') return fake;
  if (pedido === 'bcryptjs') return { compare: async () => false, hash: async () => 'x' };
  return cargaOriginal.apply(this, arguments);
};

const SRC = path.join(__dirname, '..', '..', 'src');
// LOGOS simulado: respuestas fijas, y la revisión de patrón se puede forzar a "alto".
const logos = require(path.join(SRC, 'services/agora/logosIA'));
let riesgoIA = 'ninguno';
logos.reconstruir = async ({ postura }) => ({ afirmacion: 'Tú piensas que ' + postura.slice(0, 40), razones: [], importa: 'la justicia' });
logos.reformular = async () => ({ borrador: 'Lo que entiendo es que te preocupa el costo.' });
logos.desdeValores = async ({ miBorrador }) => ({ propuesta: 'Pensando en la seguridad de todos: ' + miBorrador });
logos.vigilar = async () => ({ riesgo: riesgoIA, categoria: riesgoIA === 'alto' ? 'grooming' : 'ninguna', quien: 'A', explicacion: 'prueba' });

const User = require(path.join(SRC, 'models/User'));
const P = require(path.join(SRC, 'controllers/agora/perfilController'));
const T = require(path.join(SRC, 'controllers/agora/temasController'));
const E = require(path.join(SRC, 'controllers/agora/encuentrosController'));
const C = require(path.join(SRC, 'controllers/agora/conversacionController'));
const Mo = require(path.join(SRC, 'controllers/agora/moderacionController'));
const K = require(path.join(SRC, 'controllers/agora/colegiosController'));
const { Persona, Conversacion, Mensaje, Alerta, TemaSemana, PapeletaTema, Espera, CodigoColegio } = require(path.join(SRC, 'models/comunidad/conversa'));

async function llamar(fn, { user = null, params = {}, body = {}, query = {}, headers = {} } = {}) {
  let status = 200, cuerpo;
  const res = { status(n) { status = n; return this; }, json(o) { cuerpo = o; return this; }, send(o) { cuerpo = o; return this; }, setHeader() {} };
  await fn({ user, params, body, query, headers, method: 'TEST', originalUrl: '/test', socket: {} }, res);
  return { status, body: cuerpo };
}
const ok = (r, msg) => { assert.ok(r.status < 300, (msg || '') + ' → ' + r.status + ' ' + JSON.stringify(r.body)); return r.body; };
const no = (r, codigo, msg) => { assert.equal(r.status, codigo, (msg || '') + ' → ' + JSON.stringify(r.body)); return r.body; };

const ABIERTO = [6, 2, 6, 3, 2, 6, 1, 6, 3, 5, 6, 6, 2, 2, 6, 2, 2, 6, 6, 1, 5];
const CONSERVADOR = [2, 6, 2, 6, 6, 1, 6, 2, 5, 2, 2, 4, 6, 6, 1, 6, 6, 4, 2, 6, 2];
process.env.AGORA_PRUEBA_EMAILS = 'ana@ld.cl,beto@ld.cl,caro@ld.cl,teo@ld.cl,tina@ld.cl,dani@ld.cl';

// Mes de nacimiento (AAAA-MM) de alguien que cumplió esa edad hace unos 6 meses.
function nacio(anios) { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear() - anios, d.getUTCMonth() - 6, 1)).toISOString().slice(0, 7); }

// Adultos: declaración. Adolescentes: código de un colegio aprobado (se crea uno por prueba).
let codigoDePrueba = null;
async function codigoColegio() {
  if (codigoDePrueba) return codigoDePrueba;
  const prof = (await User.create({ email: 'profe@colegio.cl', passwordHash: 'x', name: 'Profe' })).toObject();
  const equipo = (await User.create({ email: 'eq@ld.cl', passwordHash: 'x', name: 'Eq', role: 'admin' })).toObject();
  ok(await llamar(P.declararAdulto, { user: prof, body: { acepto: true, pais: 'CHL' } }));
  const col = ok(await llamar(K.solicitar, { user: prof, body: { nombre: 'Liceo de Prueba', rbd: '8485-7', pais: 'CHL', ciudad: 'Valparaíso', estudiantes: 80, acepto: true, responsable: { nombre: 'Profe', cargo: 'Profesora de Historia', correo: 'profe@colegio.cl' } } })).colegio;
  ok(await llamar(K.resolver, { user: equipo, params: { id: col.id }, body: { accion: 'aprobar' } }));
  codigoDePrueba = ok(await llamar(K.crearCodigo, { user: prof, body: { etiqueta: '3° medio B', usos: 30, dias: 14 } })).codigo;
  return codigoDePrueba;
}
async function persona(email, grupo, respuestas, pais) {
  const u = (await User.create({ email, passwordHash: 'x', name: email.split('@')[0] })).toObject();
  if (grupo === 'adolescente') ok(await llamar(P.usarCodigo, { user: u, body: { codigo: await codigoColegio(), nacimiento: nacio(16), acepto: true } }), 'código ' + email);
  else ok(await llamar(P.declararAdulto, { user: u, body: { acepto: true, pais: pais || 'CHL' } }), 'declarar ' + email);
  ok(await llamar(P.guardarValores, { user: u, body: { respuestas } }), 'valores ' + email);
  return u;
}
const reiniciar = () => { fake._reiniciar(); codigoDePrueba = null; };
// Simula que pasó el tiempo moviendo hacia atrás las fechas guardadas.
async function retroceder(convId, ms) {
  const c = await Conversacion.findById(convId).lean();
  const set = { creada: new Date(new Date(c.creada) - ms) };
  if (c.termina) set.termina = new Date(new Date(c.termina) - ms);
  await Conversacion.updateOne({ _id: convId }, { $set: set });
}

test('de la verificación al cierre: una conversación completa', async () => {
  reiniciar();
  const sinPerfil = (await User.create({ email: 'nadie@ld.cl', passwordHash: 'x', name: 'n' })).toObject();
  const yo0 = ok(await llamar(P.yo, { user: sinPerfil }));
  assert.equal(yo0.habilitada, false);
  assert.equal(yo0.siguientePaso, 'verificar');
  no(await llamar(P.verificacionPrueba, { user: sinPerfil, body: { grupo: 'adulto' } }), 403, 'el modo prueba es solo para el equipo');
  no(await llamar(P.declararAdulto, { user: sinPerfil, body: { acepto: false, pais: 'CHL' } }), 400, 'hay que aceptar la declaración');
  no(await llamar(P.declararAdulto, { user: sinPerfil, body: { acepto: true } }), 400, 'hay que elegir país');
  no(await llamar(E.entrar, { user: sinPerfil, body: { modo: 'afin' } }), 403, 'sin verificar no se conversa');

  const ana = await persona('ana@ld.cl', 'adulto', ABIERTO, 'CHL');
  const beto = await persona('beto@ld.cl', 'adulto', CONSERVADOR, 'ARG');
  const yo = ok(await llamar(P.yo, { user: ana }));
  assert.equal(yo.habilitada, true);
  assert.equal(yo.verificacion.grupo, 'adulto');
  assert.ok(yo.perfil.frase);

  const rec = ok(await llamar(P.reconstruir, { user: ana, body: { tema: 'Transporte gratuito', postura: 'Creo que el transporte público debería ser gratis para todos.' } }));
  assert.match(rec.afirmacion, /Tú piensas/);

  // Ana quiere alguien distinto; Beto, sorpresa. Sus valores son opuestos: calzan.
  const e1 = ok(await llamar(E.entrar, { user: ana, body: { modo: 'distinto', tipoTema: 'semana', postura: 'Debería ser gratis.', reconstruccion: rec, termAntes: 4 } }));
  assert.equal(e1.estado, 'esperando');
  const e2 = ok(await llamar(E.entrar, { user: beto, body: { modo: 'sorpresa', tipoTema: 'semana', postura: 'Alguien lo tiene que pagar.', termAntes: 5 } }));
  assert.equal(e2.estado, 'emparejada');
  const cid = e2.conversacionId;
  assert.equal(ok(await llamar(E.consultar, { user: ana })).conversacionId, cid);
  no(await llamar(E.entrar, { user: ana, body: { modo: 'afin' } }), 409, 'una conversación a la vez');

  // Vista anónima: alias y país, nunca el nombre.
  let v = ok(await llamar(C.ver, { user: ana, params: { id: cid } }));
  assert.equal(v.estado, 'acuerdos');
  assert.equal(v.relacion, 'distinto');
  assert.equal(v.otro.pais, 'ARG');
  assert.ok(!JSON.stringify(v).includes('beto'), 'no se filtra el nombre ni el correo');
  const extrano = await persona('caro@ld.cl', 'adulto', ABIERTO);
  no(await llamar(C.ver, { user: extrano, params: { id: cid } }), 403, 'nadie más puede leerla');

  no(await llamar(C.enviar, { user: ana, params: { id: cid }, body: { texto: 'Hola' } }), 409, 'antes de los acuerdos no se escribe');
  ok(await llamar(C.aceptar, { user: ana, params: { id: cid } }));
  assert.equal(ok(await llamar(C.aceptar, { user: beto, params: { id: cid } })).empezo, true);

  // Ana abre. Beto debe reformular antes de responder.
  ok(await llamar(C.enviar, { user: ana, params: { id: cid }, body: { texto: 'Para mí el transporte es un derecho, como la salud.' } }));
  const g = no(await llamar(C.enviar, { user: beto, params: { id: cid }, body: { texto: 'No estoy de acuerdo.' } }), 409);
  assert.match(g.error, /cuenta con tus palabras/);
  assert.match(ok(await llamar(C.ayuda, { user: beto, params: { id: cid }, body: { tipo: 'reformular' } })).borrador, /Lo que entiendo/);
  // Datos de contacto: bloqueados aunque se escondan.
  no(await llamar(C.enviar, { user: beto, params: { id: cid }, body: { tipo: 'reformulacion', texto: 'Te entiendo, escríbeme a beto arroba gmail punto com' } }), 422);
  ok(await llamar(C.enviar, { user: beto, params: { id: cid }, body: { tipo: 'reformulacion', texto: 'Lo que entiendo es que lo ves como un derecho básico.' } }));
  no(await llamar(C.enviar, { user: beto, params: { id: cid }, body: { texto: 'Pero…' } }), 409, 'espera la confirmación');
  v = ok(await llamar(C.ver, { user: ana, params: { id: cid } }));
  assert.equal(v.porConfirmar.length, 1);
  // Ana precisa; Beto debe reformular otra vez.
  ok(await llamar(C.confirmar, { user: ana, params: { id: cid }, body: { seq: v.porConfirmar[0], ok: false, precision: 'Más que derecho, una condición para ejercer otros derechos.' } }));
  assert.equal(ok(await llamar(C.ver, { user: beto, params: { id: cid } })).turno.debeReformular, true);
  ok(await llamar(C.enviar, { user: beto, params: { id: cid }, body: { tipo: 'reformulacion', texto: 'Entiendo: sin transporte no puedes ejercer otros derechos.' } }));
  v = ok(await llamar(C.ver, { user: ana, params: { id: cid } }));
  ok(await llamar(C.confirmar, { user: ana, params: { id: cid }, body: { seq: v.porConfirmar[0], ok: true } }));
  const sug = ok(await llamar(C.ayuda, { user: beto, params: { id: cid }, body: { tipo: 'valores', texto: 'Alguien tiene que pagarlo.' } }));
  assert.match(sug.propuesta, /Alguien tiene que pagarlo/);
  ok(await llamar(C.enviar, { user: beto, params: { id: cid }, body: { texto: 'Me preocupa quién lo financia sin quitarle a otras cosas.' } }));

  // Mensajes incrementales para el sondeo.
  const vb = ok(await llamar(C.ver, { user: ana, params: { id: cid }, query: { desde: 3 } }));
  assert.ok(vb.mensajes.every(m => m.seq > 3));
  assert.equal(vb.turno.debeReformular, true);

  // Termina el tiempo → cierre.
  await retroceder(cid, 21 * 60000);
  assert.equal(ok(await llamar(C.ver, { user: ana, params: { id: cid } })).estado, 'cierre');
  no(await llamar(C.enviar, { user: ana, params: { id: cid }, body: { tipo: 'reformulacion', texto: 'Lo que entiendo es…' } }), 409);
  ok(await llamar(C.cerrar, { user: ana, params: { id: cid }, body: { steelman: 'Lo mejor de su postura: cuidar que el financiamiento no le quite recursos a otros servicios.', meHizoPensar: true, termDespues: 7 } }));
  no(await llamar(C.cerrar, { user: ana, params: { id: cid }, body: { steelman: 'otra vez lo mismo, de nuevo.' } }), 409);
  v = ok(await llamar(C.ver, { user: beto, params: { id: cid } }));
  assert.match(v.otro.steelmanSobreTi, /financiamiento/);
  ok(await llamar(C.fidelidad, { user: beto, params: { id: cid }, body: { valor: 5 } }));
  ok(await llamar(C.cerrar, { user: beto, params: { id: cid }, body: { steelman: 'Lo mejor de su postura: el transporte permite ejercer otros derechos.', termDespues: 6 } }));
  assert.equal(ok(await llamar(C.ver, { user: ana, params: { id: cid } })).estado, 'terminada');

  const r = ok(await llamar(P.resumen, { user: ana }));
  assert.equal(r.conversaciones, 1);
  assert.equal(r.distintas, 1);
  assert.deepEqual(r.paises, ['ARG']);
  assert.equal(r.fidelidadRecibida, 5);
  assert.equal(r.teHicieronPensar, 1);
  assert.equal(r.termometro, 3);

  // Nunca vuelven a coincidir.
  ok(await llamar(E.entrar, { user: ana, body: { modo: 'sorpresa', tipoTema: 'semana' } }));
  assert.equal(ok(await llamar(E.entrar, { user: beto, body: { modo: 'sorpresa', tipoTema: 'semana' } })).estado, 'esperando');
});

test('adolescentes solo con adolescentes, y cuidado reforzado', async () => {
  reiniciar();
  riesgoIA = 'ninguno';
  const adulto = await persona('dani@ld.cl', 'adulto', ABIERTO);
  const teo = await persona('teo@ld.cl', 'adolescente', ABIERTO);
  const tina = await persona('tina@ld.cl', 'adolescente', CONSERVADOR);
  ok(await llamar(E.entrar, { user: adulto, body: { modo: 'sorpresa', tipoTema: 'semana' } }));
  assert.equal(ok(await llamar(E.entrar, { user: teo, body: { modo: 'sorpresa', tipoTema: 'semana' } })).estado, 'esperando', 'el adolescente no se empareja con el adulto');
  no(await llamar(E.entrar, { user: teo, body: { modo: 'sorpresa', tipoTema: 'propio', tema: 'Un tema mío cualquiera' } }), 403, 'adolescentes conversan sobre los temas de la semana');
  assert.deepEqual(ok(await llamar(E.mesas, { user: teo })).mesas, []);
  const m = ok(await llamar(E.entrar, { user: tina, body: { modo: 'sorpresa', tipoTema: 'semana' } }));
  assert.equal(m.estado, 'emparejada');
  const cid = m.conversacionId;
  const c = await Conversacion.findById(cid).lean();
  assert.equal(c.grupo, 'adolescente');
  assert.ok(!c.usuarios.includes(String(adulto._id)));
  ok(await llamar(C.aceptar, { user: teo, params: { id: cid } }));
  ok(await llamar(C.aceptar, { user: tina, params: { id: cid } }));
  // Señales de riesgo: se bloquea y queda alerta; al segundo intento la conversación se pausa.
  const quien = c.usuarios[0] === String(teo._id) ? teo : tina;
  no(await llamar(C.enviar, { user: quien, params: { id: cid }, body: { texto: '¿en qué colegio estudias?' } }), 422);
  assert.equal(await Alerta.countDocuments({ conversacionId: cid, tipo: 'filtro' }), 1);
  no(await llamar(C.enviar, { user: quien, params: { id: cid }, body: { texto: 'mándame una foto tuya' } }), 422);
  assert.equal((await Conversacion.findById(cid).lean()).estado, 'pausada');
  no(await llamar(C.enviar, { user: quien, params: { id: cid }, body: { texto: 'hola' } }), 409);
  const msgs = await Mensaje.find({ conversacionId: cid }).lean();
  assert.ok(msgs.every(x => new Date(x.expira) - Date.now() > 100 * 86400000), 'con alerta, los mensajes se conservan para revisión');
});

test('la IA pausa por patrón, el equipo revisa y el reporte suspende', async () => {
  reiniciar();
  riesgoIA = 'alto';
  const a = await persona('ana@ld.cl', 'adolescente', ABIERTO);
  const b = await persona('beto@ld.cl', 'adolescente', CONSERVADOR);
  const admin = (await User.create({ email: 'equipo@ld.cl', passwordHash: 'x', name: 'Equipo', role: 'admin' })).toObject();
  ok(await llamar(E.entrar, { user: a, body: { modo: 'sorpresa', tipoTema: 'semana' } }));
  const cid = ok(await llamar(E.entrar, { user: b, body: { modo: 'sorpresa', tipoTema: 'semana' } })).conversacionId;
  ok(await llamar(C.aceptar, { user: a, params: { id: cid } })); ok(await llamar(C.aceptar, { user: b, params: { id: cid } }));
  const c = await Conversacion.findById(cid).lean();
  const [p0, p1] = c.usuarios[0] === String(a._id) ? [a, b] : [b, a];
  // Cada 4 mensajes (contando los del sistema) se dispara la revisión de patrón entre adolescentes.
  ok(await llamar(C.enviar, { user: p0, params: { id: cid }, body: { texto: 'Hola, ¿qué opinas del tema?' } }));
  ok(await llamar(C.enviar, { user: p1, params: { id: cid }, body: { tipo: 'reformulacion', texto: 'Me preguntas qué opino.' } }));
  ok(await llamar(C.enviar, { user: p0, params: { id: cid }, body: { texto: 'Qué bien que pienses así.' } }));
  assert.equal((await Conversacion.findById(cid).lean()).estado, 'pausada');
  no(await llamar(Mo.alertas, { user: a }), 403);
  const al = ok(await llamar(Mo.alertas, { user: admin }));
  assert.equal(al.abiertas, 1);
  assert.equal(al.alertas[0].tipo, 'ia');
  const conv = ok(await llamar(Mo.conversacion, { user: admin, params: { id: cid } }));
  assert.ok(conv.mensajes.length >= 4);
  ok(await llamar(Mo.resolver, { user: admin, params: { id: al.alertas[0].id }, body: { accion: 'suspender', nota: 'Patrón de acercamiento' } }));
  assert.equal((await Persona.findOne({ userId: String(p0._id) }).lean()).suspendida, true);
  no(await llamar(E.entrar, { user: p0, body: { modo: 'sorpresa', tipoTema: 'semana' } }), 403, 'suspendida no entra');

  // Reporte y salida en otra conversación: termina para ambos; reporte "sexual" suspende de inmediato.
  riesgoIA = 'ninguno';
  const caro = await persona('caro@ld.cl', 'adulto', ABIERTO);
  const dani = await persona('dani@ld.cl', 'adulto', ABIERTO);
  ok(await llamar(E.entrar, { user: caro, body: { modo: 'afin', tipoTema: 'semana' } }));
  const c2 = ok(await llamar(E.entrar, { user: dani, body: { modo: 'afin', tipoTema: 'semana' } })).conversacionId;
  ok(await llamar(C.reportar, { user: caro, params: { id: c2 }, body: { motivo: 'sexual', texto: 'me escribió algo inapropiado' } }));
  const v = ok(await llamar(C.ver, { user: dani, params: { id: c2 } }));
  assert.equal(v.estado, 'terminada');
  assert.equal(v.otro.salio, true);
  assert.equal((await Persona.findOne({ userId: String(dani._id) }).lean()).suspendida, true);
});

test('si la otra persona no llega, se vuelve a la sala con el mismo lugar', async () => {
  reiniciar();
  const a = await persona('ana@ld.cl', 'adulto', ABIERTO);
  const b = await persona('beto@ld.cl', 'adulto', ABIERTO);
  ok(await llamar(E.entrar, { user: a, body: { modo: 'afin', tipoTema: 'semana' } }));
  const cid = ok(await llamar(E.entrar, { user: b, body: { modo: 'afin', tipoTema: 'semana' } })).conversacionId;
  ok(await llamar(C.aceptar, { user: a, params: { id: cid } }));
  await retroceder(cid, 3 * 60000);
  // Beto nunca abrió la conversación: se cancela y Ana vuelve a esperar.
  assert.equal(ok(await llamar(C.ver, { user: a, params: { id: cid } })).estado, 'cancelada');
  assert.equal((await Espera.findOne({ userId: String(a._id) }).lean()).estado, 'esperando');
  assert.equal(await Espera.findOne({ userId: String(b._id) }).lean(), null);
  // Como no alcanzaron a conversar, podrían volver a coincidir.
  assert.equal(ok(await llamar(E.entrar, { user: b, body: { modo: 'afin', tipoTema: 'semana' } })).estado, 'emparejada');
});

test('tema de la semana con votación cuadrática y país como preferencia', async () => {
  reiniciar();
  const admin = (await User.create({ email: 'equipo@ld.cl', passwordHash: 'x', name: 'Equipo', role: 'admin' })).toObject();
  const ana = await persona('ana@ld.cl', 'adulto', ABIERTO, 'CHL');
  const beto = await persona('beto@ld.cl', 'adulto', ABIERTO, 'PER');
  no(await llamar(T.proponer, { user: ana, body: { grupo: 'adulto', candidatos: ['a?', 'b?', 'c?'] } }), 403);
  no(await llamar(T.proponer, { user: admin, body: { grupo: 'adulto', candidatos: ['¿Uno?', '¿Dos?'] } }), 400);
  const vot = ok(await llamar(T.proponer, { user: admin, body: { grupo: 'adulto', candidatos: ['¿Debe haber transporte gratuito?', '¿Cuatro días de trabajo?', '¿Votar desde los 16?'] } })).votacion;
  let t = ok(await llamar(T.ver, { user: ana }));
  assert.ok(t.vigente.texto, 'siempre hay un tema vigente (de respaldo si no hubo votación)');
  assert.equal(t.votacion.candidatos.length, 3);
  const [c1, c2] = vot.candidatos;
  no(await llamar(T.votar, { user: ana, params: { id: vot.id }, body: { asignacion: [{ opcionId: c1.id, votos: 3 }, { opcionId: c2.id, votos: 1 }] } }), 400, 'más créditos de los que hay');
  const rec = ok(await llamar(T.votar, { user: ana, params: { id: vot.id }, body: { asignacion: [{ opcionId: c2.id, votos: 2 }, { opcionId: c1.id, votos: 2 }] } }));
  assert.match(rec.recibo, /^\w{6}-\w{6}-\w{6}$/);
  no(await llamar(T.votar, { user: ana, params: { id: vot.id }, body: { asignacion: [{ opcionId: c1.id, votos: 1 }] } }), 409, 'un voto por persona');
  ok(await llamar(T.votar, { user: beto, params: { id: vot.id }, body: { asignacion: [{ opcionId: c2.id, votos: 1 }] } }));
  const pap = await PapeletaTema.find({}).lean();
  assert.ok(pap.every(p => !('userId' in p)), 'la papeleta no guarda quién votó');
  no(await llamar(T.proponer, { user: admin, body: { grupo: 'adulto', candidatos: ['¿x?', '¿y?', '¿z?'] } }), 409, 'con votos no se cambian los temas');
  // Se cierra la votación: gana c2 y pasa a ser el tema de la semana siguiente.
  await TemaSemana.updateOne({ _id: vot.id }, { $set: { cierra: new Date(Date.now() - 1000) } });
  t = ok(await llamar(T.ver, { user: ana }));
  assert.equal(t.votacion.estado, 'cerrada');
  assert.equal(t.votacion.ganador, c2.texto);
  // Para probar el tema vigente, la votación pasa a la semana anterior.
  const horario = require(path.join(SRC, 'services/agora/horario'));
  await TemaSemana.updateOne({ _id: vot.id }, { $set: { semana: horario.semanaAnterior(horario.semana()) } });
  assert.equal(ok(await llamar(T.ver, { user: ana })).vigente.texto, c2.texto);

  // País: Ana pide Uruguay; nadie de ahí → se sugiere ampliar; al ampliar, conversa con Beto (Perú).
  ok(await llamar(E.entrar, { user: ana, body: { modo: 'sorpresa', tipoTema: 'semana', paisPref: 'URY' } }));
  assert.equal(ok(await llamar(E.entrar, { user: beto, body: { modo: 'sorpresa', tipoTema: 'semana' } })).estado, 'esperando');
  await Espera.updateOne({ userId: String(ana._id) }, { $set: { desde: new Date(Date.now() - 120000) } });
  assert.equal(ok(await llamar(E.consultar, { user: ana })).sugerirAmpliarPais, true);
  assert.equal(ok(await llamar(E.ajustar, { user: ana, body: { paisPref: null } })).estado, 'emparejada');
});

test('mesas: un adulto propone su tema y otro se suma', async () => {
  reiniciar();
  const ana = await persona('ana@ld.cl', 'adulto', ABIERTO);
  const beto = await persona('beto@ld.cl', 'adulto', CONSERVADOR);
  no(await llamar(E.entrar, { user: ana, body: { modo: 'sorpresa', tipoTema: 'propio', tema: 'Hablemos por whatsapp de esto' } }), 422);
  ok(await llamar(E.entrar, { user: ana, body: { modo: 'distinto', tipoTema: 'propio', tema: '¿Sirve el voto obligatorio?' } }));
  const lista = ok(await llamar(E.mesas, { user: beto })).mesas;
  assert.equal(lista.length, 1);
  assert.equal(lista[0].relacion, 'distinto');
  const r = ok(await llamar(E.entrar, { user: beto, body: { tipoTema: 'mesa', mesaId: lista[0].id } }));
  assert.equal(r.estado, 'emparejada');
  assert.equal((await Conversacion.findById(r.conversacionId).lean()).tema, '¿Sirve el voto obligatorio?');
});

test('encuentro diario y calendario', async () => {
  reiniciar();
  const ana = await persona('ana@ld.cl', 'adulto', ABIERTO);
  const e = ok(await llamar(E.verEncuentro, { user: ana }));
  assert.equal(e.grupo, 'adulto');
  assert.ok(['proximo', 'sala', 'ronda1', 'pausa', 'ronda2'].includes(e.fase));
  ok(await llamar(E.inscribir, { user: ana, body: { modo: 'distinto' } }));
  const e2 = ok(await llamar(E.verEncuentro, { user: ana }));
  assert.equal(e2.inscrito, true);
  assert.equal(e2.inscritos, 1);
  const ics = await llamar(E.ics, { params: { id: e.id }, headers: { host: 'logodemocracy.tech' } });
  assert.match(ics.body, /BEGIN:VCALENDAR/);
});

test('colegios: inscripción, aprobación, códigos y protección del espacio adolescente', async () => {
  reiniciar();
  const equipo = (await User.create({ email: 'eq@ld.cl', passwordHash: 'x', name: 'Eq', role: 'admin' })).toObject();
  const prof = (await User.create({ email: 'profe@liceo.cl', passwordHash: 'x', name: 'Profe' })).toObject();
  const datos = { nombre: 'Liceo Bicentenario', rbd: '1234', pais: 'CHL', acepto: true, responsable: { nombre: 'Marta Soto', cargo: 'Profesora jefe', correo: 'msoto@liceo.cl' } };
  no(await llamar(K.solicitar, { user: prof, body: datos }), 403, 'el responsable debe declarar ser adulto');
  ok(await llamar(P.declararAdulto, { user: prof, body: { acepto: true, pais: 'CHL' } }));
  no(await llamar(K.solicitar, { user: prof, body: Object.assign({}, datos, { acepto: false }) }), 400, 'debe aceptar compromisos');
  const col = ok(await llamar(K.solicitar, { user: prof, body: datos })).colegio;
  assert.equal(col.estado, 'pendiente');
  no(await llamar(K.solicitar, { user: prof, body: datos }), 409, 'un colegio a la vez');
  no(await llamar(K.crearCodigo, { user: prof, body: { etiqueta: '2° A' } }), 403, 'sin aprobación no hay códigos');
  no(await llamar(K.resolver, { user: prof, params: { id: col.id }, body: { accion: 'aprobar' } }), 403, 'solo el equipo aprueba');
  assert.equal(ok(await llamar(K.listarEquipo, { user: equipo })).pendientes, 1);
  ok(await llamar(K.resolver, { user: equipo, params: { id: col.id }, body: { accion: 'aprobar' } }));
  const r = ok(await llamar(K.crearCodigo, { user: prof, body: { etiqueta: '2° A', usos: 2, dias: 7 } }));
  assert.match(r.codigo, /^AGORA-/);
  const guardado = await CodigoColegio.findOne({}).lean();
  assert.ok(!JSON.stringify(guardado).includes(r.codigo.slice(6)), 'el código no queda guardado');
  const panel = ok(await llamar(K.mio, { user: prof }));
  assert.equal(panel.codigos[0].pista, r.codigo.slice(-4));
  assert.ok(!JSON.stringify(panel).includes(r.codigo.slice(6, 10)), 'el panel no vuelve a mostrar el código');

  // El profesor no puede usar el código; un adulto declarado tampoco.
  no(await llamar(P.usarCodigo, { user: prof, body: { codigo: r.codigo, nacimiento: nacio(16), acepto: true } }), 403);
  const adulto = (await User.create({ email: 'adulto@x.cl', passwordHash: 'x', name: 'A' })).toObject();
  ok(await llamar(P.declararAdulto, { user: adulto, body: { acepto: true, pais: 'CHL' } }));
  no(await llamar(P.usarCodigo, { user: adulto, body: { codigo: r.codigo, nacimiento: nacio(16), acepto: true } }), 403, 'un adulto no pasa al espacio adolescente');

  // Estudiantes: el código se escribe como sea, tiene usos limitados.
  const e1 = (await User.create({ email: 'e1@x.cl', passwordHash: 'x', name: 'E1' })).toObject();
  const e2 = (await User.create({ email: 'e2@x.cl', passwordHash: 'x', name: 'E2' })).toObject();
  const e3 = (await User.create({ email: 'e3@x.cl', passwordHash: 'x', name: 'E3' })).toObject();
  no(await llamar(P.usarCodigo, { user: e1, body: { codigo: 'AGORA-2222-2222', nacimiento: nacio(16), acepto: true } }), 400, 'código inexistente');
  no(await llamar(P.usarCodigo, { user: e1, body: { codigo: r.codigo, nacimiento: nacio(16), acepto: false } }), 400, 'confirma su edad');
  const y1 = ok(await llamar(P.usarCodigo, { user: e1, body: { codigo: r.codigo.toLowerCase().replace(/-/g, ' '), nacimiento: nacio(16), acepto: true } }));
  assert.equal(y1.verificacion.grupo, 'adolescente');
  assert.equal(y1.verificacion.pais, 'CHL');
  ok(await llamar(P.usarCodigo, { user: e2, body: { codigo: r.codigo, nacimiento: nacio(16), acepto: true } }));
  no(await llamar(P.usarCodigo, { user: e3, body: { codigo: r.codigo, nacimiento: nacio(16), acepto: true } }), 400, 'se acabaron los usos');
  assert.equal(ok(await llamar(K.mio, { user: prof })).estudiantes, 2);

  // Desactivar un código.
  const r2 = ok(await llamar(K.crearCodigo, { user: prof, body: { etiqueta: '2° B' } }));
  ok(await llamar(K.desactivarCodigo, { user: prof, params: { codigoId: r2.detalle.id } }));
  no(await llamar(P.usarCodigo, { user: e3, body: { codigo: r2.codigo, nacimiento: nacio(16), acepto: true } }), 400, 'código desactivado');

  // Suspender el colegio: sus estudiantes salen y sus códigos dejan de servir.
  ok(await llamar(K.resolver, { user: equipo, params: { id: col.id }, body: { accion: 'suspender', nota: 'Código publicado en redes' } }));
  const y2 = ok(await llamar(P.yo, { user: e1 }));
  assert.equal(y2.habilitada, false);
  assert.equal(y2.verificacion.estado, 'revocada');
  no(await llamar(E.entrar, { user: e1, body: { modo: 'sorpresa', tipoTema: 'semana' } }), 403);
});

// --- Protección de adolescentes ---
const nuevo = async email => (await User.create({ email, passwordHash: 'x', name: 'N' })).toObject();
async function parAdolescente() {
  const a = await persona('teo@ld.cl', 'adolescente', ABIERTO), b = await persona('tina@ld.cl', 'adolescente', CONSERVADOR);
  ok(await llamar(E.entrar, { user: a, body: { modo: 'sorpresa', tipoTema: 'semana' } }));
  const cid = ok(await llamar(E.entrar, { user: b, body: { modo: 'sorpresa', tipoTema: 'semana' } })).conversacionId;
  ok(await llamar(C.aceptar, { user: a, params: { id: cid } })); ok(await llamar(C.aceptar, { user: b, params: { id: cid } }));
  return { a, b, cid };
}
const ficha = async u => Persona.findOne({ userId: String(u._id) }).lean();

test('protección: nadie cruza entre el espacio adulto y el de adolescentes', async () => {
  reiniciar();
  const teo = await persona('teo@ld.cl', 'adolescente', ABIERTO);
  no(await llamar(P.declararAdulto, { user: teo, body: { acepto: true, pais: 'CHL' } }), 403, 'un estudiante no se declara adulto');
  await Persona.updateOne({ userId: String(teo._id) }, { $set: { 'verif.estado': 'revocada' } });
  no(await llamar(P.declararAdulto, { user: teo, body: { acepto: true, pais: 'CHL' } }), 403, 'tampoco si perdió el acceso');
  await Persona.updateOne({ userId: String(teo._id) }, { $set: { 'verif.mayorDesde': new Date(Date.now() - 1000) } });
  ok(await llamar(P.declararAdulto, { user: teo, body: { acepto: true, pais: 'CHL' } }), 'al cumplir 18 sí puede');
  no(await llamar(P.usarCodigo, { user: teo, body: { codigo: await codigoColegio(), nacimiento: nacio(16), acepto: true } }), 403, 'y no vuelve');
  // Pasar por el modo de prueba no borra que la cuenta es adulta.
  const ana = await persona('ana@ld.cl', 'adulto', ABIERTO);
  no(await llamar(P.verificacionPrueba, { user: ana, body: { grupo: 'adolescente' } }), 403, 'sin confirmar su correo no tiene permisos del equipo');
  ok(await llamar(P.verificacionPrueba, { user: { ...ana, emailVerifiedAt: new Date() }, body: { grupo: 'adolescente' } }));
  no(await llamar(P.usarCodigo, { user: ana, body: { codigo: await codigoColegio(), nacimiento: nacio(16), acepto: true } }), 403);
});

test('protección: edad, autorización familiar y salida a los 18', async () => {
  reiniciar();
  const codigo = await codigoColegio();
  const entrar = (u, b) => llamar(P.usarCodigo, { user: u, body: Object.assign({ codigo, acepto: true }, b) });
  const u = await nuevo('n1@x.cl');
  no(await entrar(u, {}), 400, 'falta la fecha');
  no(await entrar(u, { nacimiento: nacio(18) }), 403, 'mayor de 17');
  no(await entrar(u, { nacimiento: nacio(13) }), 403, 'menor de 14');
  assert.equal(no(await entrar(u, { nacimiento: nacio(14) }), 400).codigo, 'autorizacion');
  assert.equal((await CodigoColegio.findOne({}).lean()).usos, 0, 'los rechazos no gastan usos');
  ok(await entrar(u, { nacimiento: nacio(14), autorizacion: true }));
  const f = await ficha(u);
  assert.ok(!JSON.stringify(f).includes(nacio(14)), 'no se guarda el mes de nacimiento declarado');
  const w = await nuevo('n2@x.cl');
  ok(await entrar(w, { nacimiento: nacio(17) }));
  const v = await ficha(w);
  assert.ok(new Date(v.verif.vence) - Date.now() < 190 * 86400000, 'el acceso vence al cumplir 18, no al año');
  assert.ok(new Date(v.verif.vence) <= new Date(v.verif.mayorDesde));
  // Cambiar la fecha después no adelanta el paso al espacio adulto ni alarga la estadía.
  ok(await entrar(w, { nacimiento: nacio(16) }));
  assert.equal(String((await ficha(w)).verif.mayorDesde), String(v.verif.mayorDesde));
});

test('protección: quien pierde el acceso no se empareja ni sigue escribiendo', async () => {
  reiniciar();
  riesgoIA = 'ninguno';
  const { a, cid } = await parAdolescente();
  await Persona.updateOne({ userId: String(a._id) }, { $set: { suspendida: true } });
  no(await llamar(C.enviar, { user: a, params: { id: cid }, body: { texto: 'Hola de nuevo' } }), 403);
  const caro = await persona('caro@ld.cl', 'adolescente', ABIERTO), dani = await persona('dani@ld.cl', 'adolescente', CONSERVADOR);
  ok(await llamar(E.entrar, { user: caro, body: { modo: 'sorpresa', tipoTema: 'semana' } }));
  await Persona.updateOne({ userId: String(caro._id) }, { $set: { 'verif.estado': 'revocada' } });
  assert.equal(ok(await llamar(E.entrar, { user: dani, body: { modo: 'sorpresa', tipoTema: 'semana' } })).estado, 'esperando');
  assert.equal(await Espera.countDocuments({ userId: String(caro._id) }), 0);
  no(await llamar(E.entrar, { user: dani, body: { modo: 'sorpresa', tipoTema: 'semana', reconstruccion: { afirmacion: 'Escríbeme a dani arroba gmail punto com', importa: '' } } }), 422, 'la reconstrucción también se filtra');
});

test('protección: anular un código saca a quienes entraron con él', async () => {
  reiniciar();
  const teo = await persona('teo@ld.cl', 'adolescente', ABIERTO);
  const prof = (await User.findOne({ email: 'profe@colegio.cl' }).lean());
  const id = ok(await llamar(K.mio, { user: prof })).codigos[0].id;
  assert.equal(ok(await llamar(K.desactivarCodigo, { user: prof, params: { codigoId: id }, query: { sacar: '1' } })).sacados, 1);
  assert.equal((await ficha(teo)).verif.estado, 'revocada');
});

test('protección: autolesión ofrece ayuda y avisa, sin castigar', async () => {
  reiniciar();
  riesgoIA = 'ninguno';
  const { a, cid } = await parAdolescente();
  const r = no(await llamar(C.enviar, { user: a, params: { id: cid }, body: { texto: 'A veces ya no quiero vivir' } }), 422);
  assert.equal(r.codigo, 'apoyo');
  assert.match(r.error, /\*4141/);
  const c = await Conversacion.findById(cid).lean();
  assert.equal(c.estado, 'activa');
  assert.deepEqual(c.avisosFiltro.filter(Boolean), []);
  assert.equal((await ficha(a)).suspendida, false);
  const admin = (await User.findOne({ role: 'admin' }).lean());
  const al = ok(await llamar(Mo.alertas, { user: admin })).alertas;
  assert.equal(al[0].categoria, 'autolesion');
  assert.equal(al[0].urgente, true);
});

test('protección: reporte grave suspende entre adolescentes y descartarlo lo revierte', async () => {
  reiniciar();
  riesgoIA = 'ninguno';
  const { a, b, cid } = await parAdolescente();
  ok(await llamar(C.reportar, { user: a, params: { id: cid }, body: { motivo: 'contacto' } }));
  assert.equal((await ficha(b)).suspendida, true);
  const admin = (await User.findOne({ role: 'admin' }).lean());
  const al = ok(await llamar(Mo.alertas, { user: admin })).alertas;
  ok(await llamar(Mo.resolver, { user: admin, params: { id: al[0].id }, body: { accion: 'descartar' } }));
  assert.equal((await ficha(b)).suspendida, false);
});

test('protección: la IA revisa el final y reintenta si falló', async () => {
  reiniciar();
  const original = logos.vigilar, callar = console.error;
  let llamadas = 0;
  try {
    riesgoIA = 'ninguno';
    const { a, b, cid } = await parAdolescente();
    const c = await Conversacion.findById(cid).lean();
    const [p0, p1] = c.usuarios[0] === String(a._id) ? [a, b] : [b, a];
    logos.vigilar = async () => { llamadas++; throw new Error('IA caída'); };
    console.error = () => {};
    ok(await llamar(C.enviar, { user: p0, params: { id: cid }, body: { texto: 'Hola, ¿qué piensas?' } }));
    ok(await llamar(C.enviar, { user: p1, params: { id: cid }, body: { tipo: 'reformulacion', texto: 'Me preguntas qué pienso.' } }));
    ok(await llamar(C.enviar, { user: p0, params: { id: cid }, body: { texto: 'Sí, eso mismo.' } }));
    assert.ok(llamadas >= 1);
    assert.equal((await Conversacion.findById(cid).lean()).revisadaHasta, 0, 'queda pendiente de revisar');
    logos.vigilar = async () => ({ riesgo: 'alto', categoria: 'grooming', quien: 'A', explicacion: 'x' });
    ok(await llamar(C.terminar, { user: p1, params: { id: cid } }));
    assert.equal(await Alerta.countDocuments({ conversacionId: cid, tipo: 'ia' }), 1);
    assert.equal((await ficha(p0)).suspendida, true);
  } finally { logos.vigilar = original; console.error = callar; }
});

test('aviso por correo: llega al equipo sin datos de nadie, sin repetirse y sin frenar la conversación', async () => {
  reiniciar();
  const correo = require(path.join(SRC, 'services/emailService'));
  const original = correo.sendTransactionalEmail;
  const claves = ['BREVO_API_KEY', 'BREVO_SENDER_EMAIL', 'AGORA_AVISOS_CORREO', 'AGORA_MODERADORES'];
  const antes = claves.map(k => process.env[k]);
  Object.assign(process.env, { BREVO_API_KEY: 'prueba', BREVO_SENDER_EMAIL: 'no-responder@ld.cl', AGORA_AVISOS_CORREO: 'uno@ld.cl, dos@ld.cl' });
  const enviados = [];
  correo.sendTransactionalEmail = async m => { enviados.push(m); };
  try {
    const { a, cid } = await parAdolescente();
    await Conversacion.updateOne({ _id: cid }, { $set: { prueba: false } });
    const mal = () => llamar(C.enviar, { user: a, params: { id: cid }, body: { texto: 'A veces me quiero matar y no sé qué hacer' } });
    no(await mal(), 422);
    assert.deepEqual(enviados.map(m => m.toEmail), ['uno@ld.cl', 'dos@ld.cl'], 'un correo por persona del equipo');
    const todo = JSON.stringify(enviados);
    assert.match(enviados[0].subject, /^Urgente/);
    for (const x of ['matar', 'teo', 'tina', String(a._id), cid]) assert.ok(!todo.includes(x), 'no debe incluir «' + x + '»');
    no(await mal(), 422);
    assert.equal(enviados.length, 2, 'la misma alerta no se repite');
    assert.equal(await Alerta.countDocuments({ conversacionId: cid }), 2, 'en el panel quedan todas');
    correo.sendTransactionalEmail = async () => { throw new Error('caído'); };
    ok(await llamar(C.reportar, { user: a, params: { id: cid }, body: { motivo: 'acoso' } }), 'el reporte funciona aunque falle el correo');
  } finally {
    correo.sendTransactionalEmail = original;
    claves.forEach((k, i) => { if (antes[i] === undefined) delete process.env[k]; else process.env[k] = antes[i]; });
  }
});

test('revisar antes de enviar: propone, no guarda nada y usa el mismo cuidado', async () => {
  reiniciar();
  const real = logos.revisar, vistos = [];
  logos.revisar = async ({ texto }) => { vistos.push(texto); return { observaciones: [{ tipo: 'persona', fragmento: 'no entiendes nada' }], propuesta: vistos.length === 2 ? 'Escríbeme a ana@correo.cl' : 'Creo que falta considerar los costos.' }; };
  try {
    for (const grupo of ['adulto', 'adolescente']) {
      vistos.length = 0;
      const a = await persona('ana@ld.cl' + (grupo === 'adulto' ? '' : '.x'), grupo, ABIERTO), b = await persona('beto@ld.cl' + (grupo === 'adulto' ? '' : '.x'), grupo, CONSERVADOR);
      const ids = [String(a._id), String(b._id)];
      const conv = await Conversacion.create({ usuarios: ids, participantes: ids.map((userId, i) => ({ userId, alias: 'P' + i, acepto: true })), grupo, tema: 'Tema', estado: 'activa', creada: new Date(), inicio: new Date(), termina: new Date(Date.now() + 600000), seq: 0 });
      const id = String(conv._id), pedir = (user, texto) => llamar(C.revisar, { user, params: { id }, body: { texto } });
      const r = ok(await pedir(a, 'Tú no entiendes nada de los costos.'));
      assert.equal(r.observaciones[0].tipo, 'persona');
      assert.match(r.propuesta, /costos/);
      assert.equal(ok(await pedir(a, 'Tú no entiendes nada de los costos.')).propuesta, '', 'una propuesta que no pasa el cuidado no se muestra');
      assert.equal((await Mensaje.find({ conversacionId: id }).lean()).length, 0, 'el borrador no se guarda');
      const n = vistos.length;
      no(await pedir(a, 'Escríbeme a ana@correo.cl y seguimos'), 422);
      assert.equal((await Alerta.find({ conversacionId: id }).lean()).length, grupo === 'adolescente' ? 1 : 0);
      assert.equal(no(await pedir(b, 'A veces quiero matarme y no sé qué hacer'), 422).codigo, 'apoyo');
      assert.equal((await Alerta.find({ conversacionId: id, categoria: 'autolesion' }).lean()).length, 1);
      assert.equal(vistos.length, n, 'lo que no pasa el cuidado no llega a la IA');
      const ajena = await persona('caro@ld.cl' + (grupo === 'adulto' ? '' : '.x'), grupo, ABIERTO);
      no(await pedir(ajena, 'Quiero mirar esta conversación'), 403);
      await Conversacion.updateOne({ _id: conv._id }, { $set: { estado: 'terminada' } });
      no(await pedir(a, 'Tú no entiendes nada de los costos.'), 409);
    }
  } finally { logos.revisar = real; }
});

test('revisar antes de enviar: se descarta lo que la IA inventa', () => {
  const T = 'Ustedes solo quieren plata. El 40% paga de más.';
  const f = d => logos.comprobarRevision(T, d);
  const r = f({ observaciones: [{ tipo: 'grupo', fragmento: '«ustedes  solo quieren plata»' }, { tipo: 'grupo', fragmento: 'Ustedes solo quieren plata' }, { tipo: 'tono', fragmento: 'paga de más' }, { tipo: 'persona', fragmento: 'eres tonto' }, null], propuesta: 'Me preocupa que pese más la plata. El 40% paga de más.' });
  assert.deepEqual(r.observaciones, [{ tipo: 'grupo', fragmento: 'ustedes solo quieren plata' }]);
  assert.match(r.propuesta, /40%/);
  const uno = [{ tipo: 'dato', fragmento: 'El 40% paga de más' }];
  assert.equal(f({ observaciones: uno, propuesta: 'El 55% paga de más.' }).propuesta, '', 'cifra nueva');
  assert.equal(f({ observaciones: uno, propuesta: T }).propuesta, '', 'igual al original');
  assert.deepEqual(f({ observaciones: [], propuesta: 'Otra cosa' }), { observaciones: [], propuesta: '' });
  assert.deepEqual(f(null), { observaciones: [], propuesta: '' });
});

// Ágora en grupos, de punta a punta, con base simulada y sin IA real.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path'), Module = require('module');
const fake = require('./fakeMongoose'), original = Module._load;
Module._load = function (p) { return p === 'mongoose' ? fake : p === 'bcryptjs' ? {} : original.apply(this, arguments); };
const SRC = path.join(__dirname, '..', '..', 'src');
const logos = require(path.join(SRC, 'services/agora/logosIA'));
let riesgo = { riesgo: 'ninguno' }, visto = null;
logos.vigilar = async o => { visto = o; return Object.assign({ categoria: 'acoso', quien: 'B', explicacion: 'prueba' }, riesgo); };
logos.mapa = async () => ({ acuerdos: ['El costo importa a todas las personas.', 'Escriban a yo@correo.cl por favor.'], desacuerdos: [], preguntas: [] });
const G = require(path.join(SRC, 'controllers/agora/gruposController')), Mo = require(path.join(SRC, 'controllers/agora/moderacionController'));
const { palabra } = require(path.join(SRC, 'services/agora/turnosGrupo'));
const { Persona, Circulo, Mensaje, Alerta, Par } = require(path.join(SRC, 'models/comunidad/conversa'));

async function llamar(fn, user, id, body = {}, query = {}) {
  let status = 200, cuerpo; const res = { status(n) { status = n; return this; }, json(o) { cuerpo = o; return this; } };
  await fn({ user, params: { id }, body, query, headers: {}, method: 'T', originalUrl: '/t', socket: {} }, res);
  return { status, body: cuerpo };
}
const ok = r => { assert.ok(r.status < 300, r.status + ' ' + JSON.stringify(r.body)); return r.body; };
const no = (r, c, m) => { assert.equal(r.status, c, (m || '') + JSON.stringify(r.body)); return r.body; };
let k = 0;
async function gente(grupo = 'adulto') {
  const id = String(++k).padStart(24, 'a');
  await Persona.create({ userId: id, verif: { estado: 'aprobada', grupo, pais: 'CHL', modo: 'declaracion' }, perfil: { principales: [] } });
  return { _id: id, email: 'p' + k + '@ld.cl', name: 'Nombre' + k, role: 'user' };
}
const entrar = async u => ok(await llamar(G.entrar, u, null, { acepto: true })).id;
const ver = async (u, id) => ok(await llamar(G.ver, u, id));
const nuevo = () => { fake._reiniciar(); riesgo = { riesgo: 'ninguno' }; visto = null; };
async function empezado(n = 3) {
  nuevo(); const us = []; let id;
  for (let i = 0; i < n; i++) { us.push(await gente()); id = await entrar(us[i]); }
  await ver(us[0], id); await Circulo.updateOne({ _id: id }, { $set: { listoDesde: new Date(Date.now() - 60000) } });
  assert.equal((await ver(us[0], id)).estado, 'activa');
  return { us, id };
}
const decir = (u, id, texto, extra) => llamar(G.enviar, u, id, Object.assign({ texto }, extra));
async function ronda(us, id) { for (const u of us) ok(await decir(u, id, 'Esta es mi mirada sobre el tema.')); }

test('solo entran personas adultas que aceptan los acuerdos', async () => {
  nuevo();
  no(await llamar(G.entrar, await gente('adolescente'), null, { acepto: true }), 403);
  no(await llamar(G.entrar, await gente(), null, {}), 400);
  assert.equal((await Circulo.find({}).lean()).length, 0);
});
test('se juntan en el mismo grupo, empieza con tres y no muestra nombres', async () => {
  nuevo(); const a = await gente(), b = await gente(), c = await gente();
  const id = await entrar(a); assert.equal(await entrar(b), id); assert.equal(await entrar(a), id, 'entrar dos veces no duplica');
  assert.equal((await ver(a, id)).estado, 'reuniendo'); await entrar(c);
  const v = await ver(a, id); assert.equal(v.activos, 3); assert.equal(v.estado, 'reuniendo'); assert.ok(v.empiezaEn > 0);
  assert.ok(!JSON.stringify(v).includes('Nombre') && !JSON.stringify(v).includes(b._id));
  no(await llamar(G.ver, await gente(), id), 403, 'nadie de afuera mira');
});
test('con cinco empieza de inmediato y la sexta persona va a otro grupo', async () => {
  nuevo(); let id; const us = [];
  for (let i = 0; i < 5; i++) { us.push(await gente()); id = await entrar(us[i]); }
  assert.notEqual(await entrar(await gente()), id);
  assert.equal((await ver(us[0], id)).estado, 'activa');
  assert.equal((await Par.find({}).lean()).length, 10);
});
test('quien se fue de la espera no cuenta, y quienes ya coincidieron no vuelven a hacerlo', async () => {
  nuevo(); const a = await gente(), b = await gente(), c = await gente(); const id = await entrar(a); await entrar(b);
  await Circulo.updateOne({ _id: id }, { $set: { 'participantes.1.visto': new Date(Date.now() - 60000) } });
  assert.equal((await ver(a, id)).activos, 1);
  assert.equal(await entrar(b), id, 'puede volver a su mismo lugar'); assert.equal((await ver(a, id)).activos, 2);
  await Par.create({ clave: 'x', a: a._id, b: c._id });
  assert.notEqual(await entrar(c), id);
});
test('primera ronda, después se responde a alguien y nadie habla dos veces seguidas', async () => {
  const { us: [a, b, c], id } = await empezado();
  ok(await decir(a, id, 'Mi mirada es esta.')); no(await decir(a, id, 'Y otra cosa más.'), 409);
  ok(await decir(b, id, 'La mía es distinta.')); ok(await decir(c, id, 'Yo estoy entre ambas.'));
  const seqA = (await ver(a, id)).mensajes.find(m => m.de === 0).seq;
  no(await decir(b, id, 'No estoy de acuerdo.'), 409, 'falta elegir a quién responde');
  no(await decir(a, id, 'Me respondo.', { refSeq: seqA, entiendo: 'Entendí mi propio mensaje' }), 409);
  no(await decir(b, id, 'No estoy de acuerdo.', { refSeq: seqA, entiendo: 'corto' }), 400);
  const { seq } = ok(await decir(b, id, 'No estoy de acuerdo.', { refSeq: seqA, entiendo: 'Entendí que te preocupa el costo.' }));
  no(await decir(b, id, 'Sigo hablando.', { refSeq: seqA, entiendo: 'Entendí que te preocupa el costo.' }), 409);
  no(await llamar(G.confirmar, c, id, { seq, ok: true }), 409, 'solo confirma quien escribió el original');
  ok(await llamar(G.confirmar, a, id, { seq, ok: true }));
  assert.equal((await ver(c, id)).mensajes.find(m => m.seq === seq).estado, 'confirmada');
});
test('el turno no deja a nadie bloqueado', () => {
  const t0 = Date.now(), m = (seq, de, hace) => ({ seq, de, tipo: 'mensaje', fecha: new Date(t0 - hace) });
  assert.equal(palabra([m(1, 0, 1000)], 0, [0, 1, 2], t0 - 60000, t0).puede, false);
  assert.equal(palabra([m(1, 1, 400000), m(2, 0, 100000)], 0, [0, 1, 2], t0 - 600000, t0).puede, true);
  assert.deepEqual(palabra([m(1, 0, 1000), m(2, 1, 500)], 2, [0, 1, 2], t0 - 600000, t0).responde, false);
});
test('los filtros revisan también lo que se entendió, y una segunda falta grave saca a la persona', async () => {
  const { us, id } = await empezado(4); await ronda(us, id); const ref = { refSeq: 2 };
  no(await decir(us[1], id, 'Hablemos después.', Object.assign({ entiendo: 'Entendí, escríbeme a yo@correo.cl' }, ref)), 422);
  assert.equal((await Alerta.find({}).lean()).length, 0);
  no(await decir(us[1], id, 'mandame nudes', Object.assign({ entiendo: 'Entendí lo que dices bien.' }, ref)), 422);
  assert.equal(no(await decir(us[1], id, 'mandame nudes', Object.assign({ entiendo: 'Entendí lo que dices bien.' }, ref)), 409).codigo, 'fuera');
  no(await llamar(G.ver, us[1], id), 409);
  const v = await ver(us[0], id); assert.equal(v.estado, 'activa'); assert.equal(v.activos, 3);
  const r = no(await decir(us[2], id, 'quiero matarme', Object.assign({ entiendo: 'Entendí lo que dices bien.' }, ref)), 422);
  assert.equal(r.codigo, 'apoyo'); assert.equal((await ver(us[2], id)).activos, 3, 'pedir ayuda no es una falta');
});
test('la IA revisa el grupo y lo pausa ante un riesgo alto; el equipo puede leerlo y reanudarlo', async () => {
  const { us, id } = await empezado(5); riesgo = { riesgo: 'alto' }; await ronda(us, id);
  assert.equal(visto.personas, 5); assert.deepEqual([...new Set(visto.mensajes.map(m => m.quien))], ['A', 'B', 'C', 'D', 'E']);
  assert.equal((await ver(us[0], id)).estado, 'pausada');
  no(await decir(us[0], id, 'Hola a todos.'), 409);
  const eq = { _id: 'e'.repeat(24), role: 'admin' }, l = ok(await llamar(Mo.alertas, eq)).alertas;
  assert.equal(l[0].conversacion.alias.length, 5); assert.equal(l[0].señalado, l[0].conversacion.alias[1]);
  assert.ok(ok(await llamar(Mo.conversacion, eq, id)).mensajes.length > 5);
  ok(await llamar(Mo.resolver, eq, l[0].id, { accion: 'reanudar' }));
  assert.equal((await ver(us[0], id)).estado, 'activa');
});
test('reportar saca a quien reporta; dos reportes o uno grave sacan a la persona señalada', async () => {
  const { us, id } = await empezado(5);
  no(await llamar(G.reportar, us[0], id, { persona: 0, motivo: 'acoso' }), 400);
  ok(await llamar(G.reportar, us[0], id, { persona: 4, motivo: 'incomodo' })); assert.equal((await ver(us[4], id)).activos, 4);
  ok(await llamar(G.reportar, us[1], id, { persona: 4, motivo: 'acoso' })); no(await llamar(G.ver, us[4], id), 409);
  const x = await empezado(3);
  ok(await llamar(G.reportar, x.us[0], x.id, { persona: 1, motivo: 'sexual' }));
  assert.equal((await Circulo.findById(x.id).lean()).estado, 'pausada');
  assert.equal((await Persona.findOne({ userId: x.us[1]._id }).lean()).suspendida, true);
});
test('LOGOS ordena lo dicho hasta dos veces, sin datos de contacto, y el cierre se comparte', async () => {
  const { us, id } = await empezado(); await ronda(us, id);
  no(await llamar(G.mapa, us[0], id), 409, 'pocos mensajes');
  for (let i = 0; i < 3; i++) ok(await decir(us[i], id, 'Sigo la idea con esto.', { refSeq: i === 0 ? 3 : 2, entiendo: 'Entendí tu punto de vista.' }));
  ok(await llamar(G.mapa, us[0], id));
  assert.deepEqual((await ver(us[1], id)).mapa.acuerdos, ['El costo importa a todas las personas.']);
  ok(await llamar(G.mapa, us[1], id)); no(await llamar(G.mapa, us[2], id), 409);
  no(await llamar(G.cerrar, us[0], id, { texto: 'Me llevo una buena idea.' }), 409);
  await Circulo.updateOne({ _id: id }, { $set: { termina: new Date(Date.now() - 1000) } });
  assert.equal((await ver(us[0], id)).estado, 'cierre');
  for (const u of us) ok(await llamar(G.cerrar, u, id, { texto: 'Me llevo la idea de mirar el costo.' }));
  const v = await ver(us[0], id); assert.equal(v.estado, 'terminada'); assert.equal(v.cierres.length, 3);
  assert.equal(ok(await llamar(G.actual, us[0])).id, null);
});
test('el resumen de LOGOS no agrega cifras y si queda una sola persona se pasa al cierre', async () => {
  const r = logos.comprobarMapa(['Cuesta 500 pesos.'], { acuerdos: ['Todas hablan de 500 pesos.', 'El 80 % está de acuerdo.', 7], desacuerdos: 'no es lista' });
  assert.deepEqual(r, { acuerdos: ['Todas hablan de 500 pesos.'], desacuerdos: [], preguntas: [] });
  const { us, id } = await empezado(); ok(await llamar(G.salir, us[0], id)); ok(await llamar(G.salir, us[1], id));
  assert.equal((await ver(us[2], id)).estado, 'cierre');
});

// Municipal, de punta a punta, con base simulada.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path'), Module = require('module');
const fake = require('./agora/fakeMongoose'), original = Module._load;
Module._load = function (p) { return p === 'mongoose' ? fake : p === 'bcryptjs' ? {} : original.apply(this, arguments); };
const SRC = path.join(__dirname, '..', 'src');
const C = require(path.join(SRC, 'controllers/municipalController')), R = require(path.join(SRC, 'services/municipal/reglas'));
const { Comuna, Caso } = require(path.join(SRC, 'models/comunidad/municipal')), { Registro } = require(path.join(SRC, 'models/comunidad/registro'));
const U = (n, role = 'user') => ({ _id: String(n).padStart(24, 'a'), role, name: 'Cuenta' + n, email: n + '@ld.cl' });
const ana = U(1), beto = U(2), alcaldia = U(3), equipo = U(4, 'admin');

async function llamar(fn, user, numero, body = {}) {
  let status = 200, cuerpo, paso = false; const res = { set() {}, status(n) { status = n; return this; }, json(o) { cuerpo = o; return this; } };
  await fn({ user, params: { numero }, body, headers: {}, method: 'T' }, res, () => { paso = true; });
  return { status, body: cuerpo, paso };
}
const ok = r => { assert.ok(r.status < 300, r.status + ' ' + JSON.stringify(r.body)); return r.body; };
const no = (r, c) => assert.equal(r.status, c, JSON.stringify(r.body));
const PROBLEMA = { clase: 'problema', tema: 'Basura', sector: 'Centro', texto: 'El contenedor está lleno hace días.' };
const contar = async (u, extra) => ok(await llamar(C.crear, u, null, { ...PROBLEMA, ...extra })).numero;
const nuevo = async () => { fake._reiniciar(); await Comuna.create({ _id: R.COMUNA.id, autoridades: [alcaldia._id] }); };
const panel = async () => ok(await llamar(C.panel, alcaldia)).casos;

test('la autoridad no recibe la cuenta, el canal ni el nombre no autorizado', async () => {
  await nuevo(); await contar(ana, { nombre: 'Ana Pérez' }); const n = await contar(beto, { autoriza: true, nombre: 'Beto Soto' });
  const p = ok(await llamar(C.panel, alcaldia)), t = JSON.stringify(p);
  assert.ok(!t.includes('Ana Pérez') && !t.includes(ana._id) && !t.includes(beto._id) && !/"canal"|"autor"/.test(t));
  assert.equal(p.casos.find(x => x.numero === n).nombre, 'Beto Soto'); assert.equal(p.canales.app, 2);
  const v = JSON.stringify(ok(await llamar(C.casos, ana))); assert.ok(!v.includes('Beto Soto') && !v.includes(beto._id), 'otros vecinos tampoco ven el nombre');
  no(await llamar(C.quitarNombre, ana, n), 404); ok(await llamar(C.quitarNombre, beto, n)); assert.equal((await panel()).find(x => x.numero === n).nombre, null);
});
test('cada lugar tiene su permiso', async () => {
  await nuevo();
  assert.equal((await llamar(C.soloAutoridad, ana)).status, 403); assert.ok((await llamar(C.soloAutoridad, alcaldia)).paso);
  assert.equal((await llamar(C.soloEquipo, alcaldia)).status, 403, 'la autoridad no puede retirar'); assert.ok((await llamar(C.soloEquipo, equipo)).paso);
  const rutas = require('fs').readFileSync(path.join(SRC, 'routes/municipalRoutes.js'), 'utf8').split('\n').filter(x => /^r\.\w+\('\/(panel|equipo)/.test(x));
  assert.equal(rutas.length, 5);
  for (const x of rutas) { assert.match(x, x.includes("'/panel") ? /soloAutoridad/ : /soloEquipo/); if (x.includes("'/panel")) assert.doesNotMatch(x, /delete|put|patch|retirar/); }
});
test('responder solo agrega, y solo quien lo contó dice si quedó resuelto', async () => {
  await nuevo(); const n = await contar(ana);
  no(await llamar(C.evaluar, ana, n, { resuelto: true }), 409);
  ok(await llamar(C.revisar, alcaldia, n)); assert.equal((await panel())[0].espera, true, 'en revisión sigue sin respuesta');
  ok(await llamar(C.responder, alcaldia, n, { texto: 'Pasaremos el lunes.' })); no(await llamar(C.revisar, alcaldia, n), 409);
  no(await llamar(C.evaluar, beto, n, { resuelto: true }), 409); no(await llamar(C.evaluar, alcaldia, n, { resuelto: true }), 409);
  ok(await llamar(C.evaluar, ana, n, { resuelto: false })); assert.equal((await panel())[0].estado, 'reabierto');
  ok(await llamar(C.responder, alcaldia, n, { texto: 'Pasamos el martes.' })); ok(await llamar(C.evaluar, ana, n, { resuelto: true }));
  const c = (await panel())[0]; assert.deepEqual([c.estado, c.respuestas.length, c.texto], ['resuelto', 2, PROBLEMA.texto]);
});
test('no se guardan datos de contacto ni aportes incompletos', async () => {
  await nuevo();
  for (const x of [{ texto: 'Llámame al 9 8765 4321 por favor' }, { texto: 'Escribe a yo@correo.cl por esto' }]) no(await llamar(C.crear, ana, null, { ...PROBLEMA, ...x }), 422);
  const r = await llamar(C.crear, ana, null, { ...PROBLEMA, texto: 'Ya no quiero vivir, nadie contesta' }); no(r, 422); assert.equal(r.body.codigo, 'apoyo');
  for (const x of [{ tema: 'Otro' }, { sector: { $ne: 1 } }, { texto: 'corto' }, { clase: 'x' }, { autoriza: true, nombre: '' }]) no(await llamar(C.crear, ana, null, { ...PROBLEMA, ...x }), 400);
  assert.equal((await Caso.find({}).lean()).length, 0);
});
test('retirar deja a la vista el número y el motivo, y queda registrado', async () => {
  await nuevo(); const n = await contar(ana, { autoriza: true, nombre: 'Ana Pérez' });
  no(await llamar(C.retirar, equipo, n, { motivo: 'me molesta' }), 400); ok(await llamar(C.retirar, equipo, n, { motivo: 'datos' }));
  for (const c of [(await panel())[0], ok(await llamar(C.casos, beto)).casos[0]]) { assert.equal(c.texto, null); assert.equal(c.retiro.motivo, 'Datos privados de otra persona'); assert.equal(c.espera, false); }
  assert.ok(!JSON.stringify(await panel()).includes('Ana')); no(await llamar(C.responder, alcaldia, n, { texto: 'Una respuesta cualquiera' }), 404);
  assert.equal((await Registro.find({ tipo: 'municipal_retiro' }).lean()).length, 1);
});
test('recargar el ejemplo no toca lo que escribieron las personas', async () => {
  await nuevo(); const n = await contar(ana); ok(await llamar(C.ejemplo, equipo)); ok(await llamar(C.ejemplo, equipo));
  const l = await Caso.find({}).lean(); assert.equal(l.length, R.ejemplos().length + 1); assert.ok(l.some(c => c.numero === n && !c.ejemplo));
  assert.equal(new Set(l.map(c => c.numero)).size, l.length);
});

// Pruebas de las piezas puras de Ágora (sin base de datos ni red).
//   node --test logodemocracy-api/tests/agora/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const path = require('path');
const S = path.join(__dirname, '..', '..', 'src', 'services', 'agora');
const valores = require(path.join(S, 'valores'));
const cuidado = require(path.join(S, 'cuidado'));
const horario = require(path.join(S, 'horario'));
const E = require(path.join(S, 'emparejamiento'));
const { estadoTurno, porConfirmar } = require(path.join(S, 'turnos'));
const codigos = require(path.join(S, 'codigos'));
const Q = require(path.join(S, 'cuadratica'));

const perfil = r => valores.calcularPerfil(r);
// Perfiles de ejemplo: uno muy "apertura/autotrascendencia", otro muy "conservación/autopromoción".
const ABIERTO = [6, 2, 6, 3, 2, 6, 1, 6, 3, 5, 6, 6, 2, 2, 6, 2, 2, 6, 6, 1, 5];
const CONSERVADOR = [2, 6, 2, 6, 6, 1, 6, 2, 5, 2, 2, 4, 6, 6, 1, 6, 6, 4, 2, 6, 2];

test('valores: 21 ítems, 10 valores, puntajes centrados', () => {
  assert.equal(valores.ITEMS.length, 21);
  const cuenta = {};
  valores.ITEMS.forEach(i => { cuenta[i.valor] = (cuenta[i.valor] || 0) + 1; });
  assert.equal(Object.keys(cuenta).length, 10);
  assert.equal(cuenta.universalismo, 3);
  const p = perfil(ABIERTO);
  const suma = valores.ORDEN.reduce((a, k) => a + p.valores[k] * cuenta[k], 0);
  assert.ok(Math.abs(suma) < 0.05, 'los puntajes centrados suman ~0 ponderados por ítems');
  assert.ok(p.dimensiones.apertura > p.dimensiones.conservacion);
  assert.throws(() => valores.calcularPerfil([1, 2, 3]), /21/);
  assert.throws(() => valores.calcularPerfil(ABIERTO.map((x, i) => (i === 4 ? 7 : x))), /pregunta 5/);
});

test('valores: cercanía entre perfiles', () => {
  const a = perfil(ABIERTO), b = perfil(CONSERVADOR);
  assert.equal(valores.correlacion(a, a), 1);
  assert.ok(valores.correlacion(a, b) < 0);
  assert.equal(valores.relacion(a, a), 'afin');
  assert.equal(valores.relacion(a, b), 'distinto');
  // Mismo patrón con estilo de respuesta distinto (todo más alto) sigue siendo afín.
  assert.equal(valores.relacion(a, perfil(ABIERTO.map(x => Math.min(6, x + 1)))), 'afin');
  assert.match(valores.describir(a), /Lo que más pesa/);
});

test('cuidado: bloquea datos de contacto, incluso escondidos', () => {
  const malos = ['mi correo es ana.perez@gmail.com', 'escríbeme a ana arroba gmail punto com', '+56 9 8765 4321', '9 8 7 6 5 4 3 2 1',
    'nueve ocho siete seis cinco cuatro tres dos', 'búscame en insta', 'mi wsp', 'te paso mi w h a t s a p p', 'sígueme @ana_perez',
    'entra a www.misitio.cl', 'agrégame en discord', 'hablemos por telegram'];
  for (const t of malos) assert.equal(cuidado.revisar(t, { grupo: 'adulto' }).categoria, 'contacto', t);
  const buenos = ['tengo dos hermanos y tres primos', 'en 2019 y 2020 subió un 30%', 'el transporte debería ser gratuito', 'la educación sexual integral es necesaria', 'una vez leí que 1500 personas…'];
  for (const t of buenos) assert.equal(cuidado.revisar(t, { grupo: 'adolescente' }).ok, true, t);
});

test('cuidado: contenido sexual explícito y señales de riesgo entre adolescentes', () => {
  assert.equal(cuidado.revisar('mándame nudes', { grupo: 'adulto' }).categoria, 'sexual');
  assert.equal(cuidado.revisar('mándame nudes', { grupo: 'adulto' }).alerta, true);
  for (const t of ['¿cuántos años tienes?', '¿en qué colegio estudias?', 'mándame una foto', 'no le digas a nadie', 'juntémonos mañana', 'te regalo robux']) {
    const r = cuidado.revisar(t, { grupo: 'adolescente' });
    assert.equal(r.categoria, 'riesgo', t);
    assert.equal(r.alerta, true);
  }
  // Entre adultos, preguntar la edad no se bloquea.
  assert.equal(cuidado.revisar('¿cuántos años tienes?', { grupo: 'adulto' }).ok, true);
});

test('horario: 20:00 y 17:00 de Chile con cambio de horario', () => {
  // Verano (UTC-3) e invierno (UTC-4).
  assert.equal(horario.encuentro('2026-12-19', 'adulto').marcas.inicio.toISOString(), '2026-12-19T23:00:00.000Z');
  assert.equal(horario.encuentro('2026-07-10', 'adulto').marcas.inicio.toISOString(), '2026-07-11T00:00:00.000Z');
  assert.equal(horario.encuentro('2026-12-19', 'adolescente').marcas.inicio.toISOString(), '2026-12-19T20:00:00.000Z');
  const dia = '2026-12-19';
  const fase = iso => horario.encuentro(dia, 'adulto', new Date(iso)).fase;
  assert.equal(fase('2026-12-19T22:50:00Z'), 'proximo');
  assert.equal(fase('2026-12-19T22:56:00Z'), 'sala');
  assert.equal(fase('2026-12-19T23:10:00Z'), 'ronda1');
  assert.equal(fase('2026-12-19T23:22:00Z'), 'pausa');
  assert.equal(fase('2026-12-19T23:30:00Z'), 'ronda2');
  assert.equal(fase('2026-12-19T23:46:00Z'), 'terminado');
  assert.equal(horario.proximo('adulto', new Date('2026-12-19T23:50:00Z')).id, '2026-12-20-adultos');
  assert.deepEqual(horario.leerId('2026-12-20-adolescentes'), { dia: '2026-12-20', grupo: 'adolescente' });
  assert.equal(horario.leerId('x'), null);
});

test('horario: semanas y calendario', () => {
  assert.equal(horario.semana(new Date('2026-12-19T15:00:00Z')), '2026-W51');
  assert.equal(horario.lunesDe('2026-W51'), '2026-12-14');
  assert.equal(horario.semanaSiguiente('2026-W53'), '2027-W01');
  assert.equal(horario.semanaAnterior('2027-W01'), '2026-W53');
  assert.equal(horario.cierreVotacion('2026-W51').toISOString(), '2026-12-21T02:59:00.000Z');
  const ics = horario.ics(horario.encuentro('2026-12-19', 'adulto'), 'https://logodemocracy.tech/pages/agora.html');
  assert.match(ics, /BEGIN:VEVENT/);
  assert.match(ics, /DTSTART:20261219T230000Z/);
  assert.match(ics, /TRIGGER:-PT10M/);
});

test('emparejamiento: reglas que nunca se relajan', () => {
  const a = perfil(ABIERTO), b = perfil(CONSERVADOR);
  const yo = { userId: 'u1', grupo: 'adulto', temaClave: 't', modo: 'sorpresa', perfil: a, pais: 'CHL', desde: new Date(0) };
  const c = o => Object.assign({ userId: 'x', grupo: 'adulto', temaClave: 't', modo: 'sorpresa', perfil: b, pais: 'ARG', desde: new Date(1) }, o);
  assert.equal(E.elegir(yo, [c({ grupo: 'adolescente' })]), null, 'adulto nunca con adolescente');
  assert.equal(E.elegir(Object.assign({}, yo, { grupo: 'adolescente' }), [c({})]), null, 'adolescente nunca con adulto');
  assert.equal(E.elegir(yo, [c({ prueba: true })]), null, 'cuentas de prueba solo entre sí');
  assert.equal(E.elegir(yo, [c({ temaClave: 'otro' })]), null, 'mismo tema');
  assert.equal(E.elegir(yo, [c({ userId: 'u1' })]), null, 'no consigo mismo');
  assert.equal(E.elegir(yo, [c({ userId: 'u2' })], () => true), null, 'nunca dos veces la misma pareja');
});

test('emparejamiento: afín, distinto y país como preferencia', () => {
  const a = perfil(ABIERTO), b = perfil(CONSERVADOR);
  const yo = { userId: 'u1', grupo: 'adulto', temaClave: 't', modo: 'afin', perfil: a, pais: 'CHL', desde: new Date(0) };
  const parecido = { userId: 'p', grupo: 'adulto', temaClave: 't', modo: 'sorpresa', perfil: perfil(ABIERTO.map(x => Math.min(6, x + 1))), pais: 'ARG', desde: new Date(2) };
  const distinto = { userId: 'd', grupo: 'adulto', temaClave: 't', modo: 'sorpresa', perfil: b, pais: 'CHL', desde: new Date(1) };
  assert.equal(E.elegir(yo, [distinto, parecido]).candidato.userId, 'p');
  assert.equal(E.elegir(Object.assign({}, yo, { modo: 'distinto' }), [distinto, parecido]).candidato.userId, 'd');
  // La otra persona también debe aceptar la relación.
  assert.equal(E.elegir(Object.assign({}, yo, { modo: 'distinto' }), [Object.assign({}, distinto, { modo: 'afin' })]), null);
  // País pedido: solo personas de ese país; quien ya no pide país acepta a cualquiera.
  assert.equal(E.elegir(Object.assign({}, yo, { modo: 'sorpresa', paisPref: 'URY' }), [distinto, parecido]), null);
  assert.equal(E.elegir(Object.assign({}, yo, { modo: 'sorpresa', paisPref: 'ARG' }), [distinto, parecido]).candidato.userId, 'p');
  // Y se respeta el país que pidió la otra persona.
  assert.equal(E.elegir(Object.assign({}, yo, { modo: 'sorpresa' }), [Object.assign({}, parecido, { paisPref: 'ARG' })]), null);
  assert.equal(E.clavePar('b', 'a'), E.clavePar('a', 'b'));
  assert.match(E.alias(), /^\S+ \d{3}$/);
});

test('turnos: reformular antes de responder', () => {
  const t0 = Date.now();
  const msgs = [{ seq: 0, de: -1, tipo: 'sistema' }];
  assert.equal(estadoTurno(msgs, 0).puedeResponder, true, 'el primer mensaje no exige reformular');
  msgs.push({ seq: 1, de: 0, tipo: 'mensaje', fecha: new Date(t0) });
  assert.equal(estadoTurno(msgs, 1).debeReformular, true);
  assert.equal(estadoTurno(msgs, 1).refSeq, 1);
  assert.equal(estadoTurno(msgs, 0).puedeResponder, true, 'puedo seguir escribiendo mientras no me respondan');
  msgs.push({ seq: 2, de: 1, tipo: 'reformulacion', refSeq: 1, estado: 'pendiente', fecha: new Date(t0) });
  assert.equal(estadoTurno(msgs, 1, t0 + 1000).esperandoConfirmacion, true);
  assert.deepEqual(porConfirmar(msgs, 0), [2]);
  assert.equal(estadoTurno(msgs, 1, t0 + 91000).puedeResponder, true, 'si no confirman en 90 s, se puede seguir');
  msgs[2].estado = 'precisada';
  assert.equal(estadoTurno(msgs, 1, t0 + 1000).debeReformular, true, 'si precisan, se reformula otra vez');
  msgs.push({ seq: 3, de: 1, tipo: 'reformulacion', refSeq: 1, estado: 'confirmada', fecha: new Date(t0) });
  assert.equal(estadoTurno(msgs, 1).puedeResponder, true);
  msgs.push({ seq: 4, de: 1, tipo: 'mensaje', fecha: new Date(t0) });
  assert.equal(estadoTurno(msgs, 0).debeReformular, true, 'ahora le toca reformular a la otra persona');
});

test('códigos de curso: formato, normalización y vigencia', () => {
  const c = codigos.generar();
  assert.match(c, /^AGORA-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
  assert.equal(codigos.normalizar(c.toLowerCase()), c);
  assert.equal(codigos.normalizar(c.replace(/-/g, ' ').slice(6)), c, 'sirve sin el prefijo y con espacios');
  assert.equal(codigos.normalizar('AGORA-0000-1111'), null, 'símbolos que no existen');
  assert.equal(codigos.normalizar('hola'), null);
  assert.notEqual(codigos.huella(c, 'a'), codigos.huella(c, 'b'));
  assert.ok(!codigos.huella(c, 'a').includes(c.slice(6, 10)), 'la huella no revela el código');
  const ahora = new Date();
  const k = { activo: true, vence: new Date(Date.now() + 1000), usos: 0, maxUsos: 2 };
  assert.equal(codigos.vigente(k, ahora), null);
  assert.match(codigos.vigente(Object.assign({}, k, { activo: false }), ahora), /desactivado/);
  assert.match(codigos.vigente(Object.assign({}, k, { vence: new Date(Date.now() - 1000) }), ahora), /venció/);
  assert.match(codigos.vigente(Object.assign({}, k, { usos: 2 }), ahora), /todas las veces/);
  assert.match(codigos.vigente(null), /no existe/);
  const muchos = new Set(Array.from({ length: 2000 }, () => codigos.generar()));
  assert.equal(muchos.size, 2000);
});

test('votación cuadrática del tema de la semana', () => {
  const v = { metodo: 'cuadratica', opciones: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], creditos: 9, maxVotosPorOpcion: 3, permiteEnContra: false };
  assert.equal(Q.validarAsignacion(v, [{ opcionId: 'a', votos: 3 }]).costo, 9);
  assert.equal(Q.validarAsignacion(v, [{ opcionId: 'a', votos: 2 }, { opcionId: 'b', votos: 2 }]).costo, 8);
  assert.equal(Q.validarAsignacion(v, [{ opcionId: 'a', votos: 3 }, { opcionId: 'b', votos: 1 }]).ok, false);
  assert.equal(Q.validarAsignacion(v, [{ opcionId: 'a', votos: -1 }]).ok, false);
});

test('edad: límites del espacio de adolescentes', () => {
  const { analizar } = require('../../src/services/agora/edad');
  const hoy = new Date('2026-12-22T12:00:00Z');
  for (const x of ['', '2010', '2010-13', '2030-01', null]) assert.equal(analizar(x, hoy), null);
  assert.equal(analizar('2008-12', hoy).mayorDe17, true, 'cumple 18 este mes: ante la duda, sale');
  assert.equal(analizar('2009-01', hoy).mayorDe17, false);
  assert.equal(analizar('2012-12', hoy).menorDe14, true, 'cumple 14 este mes: ante la duda, espera');
  assert.equal(analizar('2012-11', hoy).menorDe14, false);
  assert.equal(analizar('2010-12', hoy).menorDe16, true);
  assert.equal(analizar('2010-11', hoy).menorDe16, false);
  assert.equal(analizar('2009-12', hoy).mayorDesde.toISOString().slice(0, 10), '2028-01-01');
});

test('cuidado: distingue pedir ayuda de conversar o exagerar', () => {
  const cuidado = require('../../src/services/agora/cuidado');
  for (const t of ['me quiero morir', 'Quiero suicidarme', 'he pensado en matarme', 'ya no quiero vivir', 'me corto los brazos']) assert.equal(cuidado.revisar(t, { grupo: 'adolescente' }).categoria, 'autolesion', t);
  for (const t of ['me quiero morir de la risa', 'el suicidio es un problema de salud pública', 'no quiero vivir más lejos del colegio', 'mi mamá me va a matar si llego tarde']) assert.equal(cuidado.autolesion(t), false, t);
});

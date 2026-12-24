// Encuentros: las reglas entre una comunidad y una autoridad.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..', '..'), R = require(path.join(RAIZ, 'assets/js/encuentros-reglas.js'));
const caso = (extra = {}) => ({ paga: 'Municipio', comunidad: { nombre: 'C', personas: 60 }, mandato: { favor: 35, contra: 2 }, aportes: [{ id: 'a1', texto: 'Uno' }],
  puntos: [{ id: 'p1', texto: 'Llevar esto', aportes: ['a1'], favor: 40, contra: 1 }, { id: 'p2', texto: 'Esto no', aportes: ['a1'], favor: 3, contra: 40 }], ...extra });
const REP = 'representante', AUT = 'autoridad', no = (f, r) => assert.throws(f, x => x.regla === true && (!r || r.test(x.message)));
const abierto = () => { const e = R.crear(caso()); R.aceptar(e, AUT); R.iniciar(e, REP, 0); return e; };

test('quien paga no puede tocar lo que plantea la comunidad', () => {
  const e = R.crear(caso()), antes = JSON.stringify(e.puntos);
  no(() => R.votar(e, AUT, 'p1', false)); no(() => R.aportar(e, AUT, 'Quiero cambiar esto')); no(() => R.mandatar(e, AUT, false));
  assert.equal(JSON.stringify(e.puntos), antes);
  for (const a of ['aportar', 'votar', 'mandatar']) assert.deepEqual(R.PERMISOS[a], ['comunidad']);
});
test('no comienza sin 50 personas, mandato, un punto aprobado y reglas aceptadas', () => {
  const con = (x, acepta = true) => { const e = R.crear(caso(x)); if (acepta) R.aceptar(e, AUT); return e; };
  no(() => R.iniciar(con({}, false), REP, 0), /aceptar/);
  no(() => R.iniciar(con({ comunidad: { personas: 49 } }), REP, 0), /50/);
  no(() => R.iniciar(con({ mandato: { favor: 10, contra: 0 } }), REP, 0), /representa/);
  no(() => R.iniciar(con({ puntos: [{ id: 'p1', texto: 'x', aportes: ['a1'], favor: 20, contra: 30 }] }), REP, 0), /un punto/);
  no(() => R.iniciar(con({}), AUT, 0)); R.iniciar(con({}), REP, 0);
  assert.throws(() => R.crear(caso({ puntos: [{ id: 'p', texto: 'x', aportes: [] }] })), /aportes/);
});
test('un voto por persona, que se puede cambiar', () => {
  const e = R.crear(caso()); R.votar(e, 'comunidad', 'p1', true); R.votar(e, 'comunidad', 'p1', true); assert.equal(e.puntos[0].favor, 41);
  R.votar(e, 'comunidad', 'p1', false); assert.deepEqual([e.puntos[0].favor, e.puntos[0].contra], [40, 2]);
});
test('se habla por turnos, contando antes qué se entendió, hasta los 40 minutos', () => {
  const e = abierto(); no(() => R.decir(e, AUT, { texto: 'Hola' }, 1)); no(() => R.decir(e, 'comunidad', { texto: 'Hola' }, 1));
  R.decir(e, REP, { texto: 'Pedimos un cruce' }, 1); no(() => R.decir(e, REP, { texto: 'Y más' }, 2));
  no(() => R.decir(e, AUT, { texto: 'Bueno' }, 2), /entendiste/);
  R.decir(e, AUT, { entiendo: 'Piden un cruce seguro', texto: 'Bueno' }, 2);
  no(() => R.confirmar(e, AUT, 2, true)); R.confirmar(e, REP, 2, false); no(() => R.confirmar(e, REP, 2, true));
  no(() => R.decir(e, REP, { entiendo: 'Dicen que bueno', texto: 'Gracias' }, R.DURACION_MS), /40/);
});
test('un compromiso necesita fecha futura y que la otra parte lo acepte', () => {
  const e = abierto(), c = { texto: 'Pintar el paso de cebra', cumple: AUT, fecha: '2027-03-01' }, hoy = '2026-12-24';
  for (const f of ['2026-12-24', '2027-02-31', '', 'x']) no(() => R.proponer(e, REP, { ...c, fecha: f }, hoy), /fecha/);
  R.proponer(e, REP, c, hoy); no(() => R.responder(e, REP, 1, true)); R.responder(e, AUT, 1, true); no(() => R.responder(e, AUT, 1, false));
  assert.equal(e.compromisos[0].estado, 'aceptado');
});
test('el acta es una sola, y dice también dónde las partes no vieron lo mismo', () => {
  const e = abierto(); no(() => R.terminar(e, REP), /cada parte/); no(() => R.marcar(e, REP, 'p2', 'acuerdo'), /no lo aprobó/);
  R.proponer(e, AUT, { texto: 'Algo que nadie aceptó', cumple: REP, fecha: '2027-01-01' }, '2026-12-24');
  R.marcar(e, REP, 'p1', 'pendiente'); R.marcar(e, AUT, 'p1', 'acuerdo'); R.terminar(e, AUT);
  assert.deepEqual(e.acta.acuerdos, []); assert.deepEqual(e.acta.distintos, [{ texto: 'Llevar esto', representante: 'pendiente', autoridad: 'acuerdo' }]);
  assert.deepEqual([e.acta.noLlevados, e.acta.compromisos, e.acta.sinAceptar, e.acta.paga], [['Esto no'], [], ['Algo que nadie aceptó'], 'Municipio']);
  no(() => R.marcar(e, AUT, 'p1', 'desacuerdo'), /etapa/);
});
test('la demostración nace apagada, no se indexa y no se conecta con nada', () => {
  const leer = p => fs.readFileSync(path.join(RAIZ, p), 'utf8'), m = require(path.join(RAIZ, 'modules/modulosSitio.js')).MODULOS.find(x => x.id === 'encuentros');
  assert.ok(m.nueva); assert.deepEqual(m.paginas, ['encuentros']);
  assert.match(leer('pages/encuentros.html'), /noindex/); assert.match(leer('pages/encuentros.html'), /platform\/modulos\.js/);
  assert.doesNotMatch(leer('assets/js/encuentros.js'), /fetch\(|localStorage|sessionStorage|XMLHttpRequest/);
});

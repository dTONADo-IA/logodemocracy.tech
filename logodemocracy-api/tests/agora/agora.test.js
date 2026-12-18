// Pruebas de las reglas de Ágora. Se ejecutan sin base de datos ni red:
//   node --test logodemocracy-api/tests/agora/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', '..', 'src');
const Q = require(path.join(SRC, 'services/agora/cuadratica'));
const E = require(path.join(SRC, 'services/agora/estados'));
const P = require(path.join(SRC, 'services/agora/permisos'));
const A = require(path.join(SRC, 'services/agora/auditoria'));
const V = require(path.join(SRC, 'services/agora/validacion'));
const IA = require(path.join(SRC, 'services/agora/sintesisIA'));

const vot = (o = {}) => Object.assign({
  _id: 'v1', metodo: 'cuadratica', creditos: 100, maxVotosPorOpcion: 10, permiteEnContra: false,
  opciones: [{ id: 'a', texto: 'Plaza' }, { id: 'b', texto: 'Luminarias' }, { id: 'c', texto: 'Ciclovía' }]
}, o);

/* ---------- votación cuadrática ---------- */

test('el costo crece al cuadrado: 1→1, 2→4, 3→9, 4→16, 5→25', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(Q.costo), [1, 4, 9, 16, 25]);
  assert.equal(Q.costo(-3), 9);
});

test('acepta una papeleta dentro de los créditos y calcula su costo', () => {
  const r = Q.validarAsignacion(vot(), [{ opcionId: 'b', votos: 6 }, { opcionId: 'a', votos: 8 }]);
  assert.equal(r.ok, true);
  assert.equal(r.costo, 100);
  assert.deepEqual(r.asignacion.map(x => x.opcionId), ['a', 'b']); // orden canónico
});

test('rechaza exceder los créditos', () => {
  const r = Q.validarAsignacion(vot(), [{ opcionId: 'a', votos: 8 }, { opcionId: 'b', votos: 7 }]);
  assert.equal(r.ok, false);
  assert.match(r.error, /113 créditos/);
});

test('rechaza votos en contra si la votación no los permite, y los acepta si los permite', () => {
  assert.equal(Q.validarAsignacion(vot(), [{ opcionId: 'a', votos: -2 }]).ok, false);
  const r = Q.validarAsignacion(vot({ permiteEnContra: true }), [{ opcionId: 'a', votos: -2 }, { opcionId: 'b', votos: 3 }]);
  assert.equal(r.ok, true);
  assert.equal(r.costo, 13);
});

test('rechaza opciones inexistentes, repetidas, decimales, sobre el máximo o papeletas vacías', () => {
  assert.equal(Q.validarAsignacion(vot(), [{ opcionId: 'z', votos: 1 }]).ok, false);
  assert.equal(Q.validarAsignacion(vot(), [{ opcionId: 'a', votos: 1 }, { opcionId: 'a', votos: 2 }]).ok, false);
  assert.equal(Q.validarAsignacion(vot(), [{ opcionId: 'a', votos: 1.5 }]).ok, false);
  assert.equal(Q.validarAsignacion(vot({ maxVotosPorOpcion: 5, creditos: 400 }), [{ opcionId: 'a', votos: 6 }]).ok, false);
  assert.equal(Q.validarAsignacion(vot(), [{ opcionId: 'a', votos: 0 }]).ok, false);
  assert.equal(Q.validarAsignacion(vot(), []).ok, false);
  assert.equal(Q.validarAsignacion(vot(), 'trampa').ok, false);
});

test('votación simple: exactamente una opción con un voto', () => {
  const s = vot({ metodo: 'simple' });
  assert.equal(Q.validarAsignacion(s, [{ opcionId: 'a', votos: 1 }]).ok, true);
  assert.equal(Q.validarAsignacion(s, [{ opcionId: 'a', votos: 2 }]).ok, false);
  assert.equal(Q.validarAsignacion(s, [{ opcionId: 'a', votos: 1 }, { opcionId: 'b', votos: 1 }]).ok, false);
});

test('el resultado es reproducible: mismo conteo y misma huella sin importar el orden', () => {
  const v = vot();
  const p = [
    { reciboHash: 'h2', asignacion: [{ opcionId: 'a', votos: 5 }, { opcionId: 'b', votos: 5 }], costo: 50 },
    { reciboHash: 'h1', asignacion: [{ opcionId: 'c', votos: 10 }], costo: 100 },
    { reciboHash: 'h3', asignacion: [{ opcionId: 'a', votos: 7 }], costo: 49 }
  ];
  const r1 = Q.calcularResultados(v, p);
  const r2 = Q.calcularResultados(v, [p[2], p[0], p[1]]);
  assert.equal(r1.huella, r2.huella);
  assert.equal(r1.participantes, 3);
  assert.equal(r1.creditosUsados, 199);
  assert.deepEqual(r1.opciones.map(o => [o.id, o.votos, o.personas]), [['a', 12, 2], ['c', 10, 1], ['b', 5, 1]]);
});

test('la intensidad importa: una minoría intensa puede superar a una mayoría tibia', () => {
  const v = vot({ opciones: [{ id: 'a', texto: 'A' }, { id: 'b', texto: 'B' }] });
  const tibios = Array.from({ length: 3 }, (_, i) => ({ reciboHash: 't' + i, asignacion: [{ opcionId: 'a', votos: 2 }, { opcionId: 'b', votos: 2 }], costo: 8 }));
  const intensos = Array.from({ length: 2 }, (_, i) => ({ reciboHash: 'i' + i, asignacion: [{ opcionId: 'b', votos: 10 }], costo: 100 }));
  const r = Q.calcularResultados(v, tibios.concat(intensos));
  assert.equal(r.opciones[0].id, 'b');
  assert.equal(r.opciones[0].votos, 26);
});

test('una papeleta alterada con una opción inventada no suma votos inventados', () => {
  const r = Q.calcularResultados(vot(), [{ reciboHash: 'x', asignacion: [{ opcionId: 'fantasma', votos: 99 }], costo: 1 }]);
  assert.equal(r.opciones.reduce((s, o) => s + o.votos, 0), 0);
});

test('cualquier cambio en una papeleta cambia la huella', () => {
  const v = vot();
  const base = [{ reciboHash: 'h1', asignacion: [{ opcionId: 'a', votos: 3 }], costo: 9 }];
  const otra = [{ reciboHash: 'h1', asignacion: [{ opcionId: 'a', votos: 4 }], costo: 16 }];
  assert.notEqual(Q.calcularResultados(v, base).huella, Q.calcularResultados(v, otra).huella);
});

test('el comprobante se verifica con su hash y no se puede adivinar desde la votación', () => {
  const { recibo, reciboHash } = Q.generarRecibo('v1');
  assert.match(recibo, /^[A-F0-9]{6}-[A-F0-9]{6}-[A-F0-9]{6}$/);
  assert.equal(Q.hashRecibo('v1', recibo.toLowerCase()), reciboHash);
  assert.notEqual(Q.hashRecibo('v2', recibo), reciboHash);
  assert.notEqual(Q.generarRecibo('v1').recibo, recibo);
});

test('las papeletas publicadas no llevan nombres ni fechas', () => {
  const pub = Q.papeletasPublicas([{ _id: 'x', userId: 'u1', createdAt: new Date(), reciboHash: 'h', asignacion: [{ opcionId: 'a', votos: 1 }], costo: 1 }]);
  assert.deepEqual(Object.keys(pub[0]).sort(), ['asignacion', 'costo', 'reciboHash']);
});

/* ---------- estados ---------- */

test('etapas: avanzar, retroceder una, cerrar y reabrir solo en conversación', () => {
  assert.equal(E.transicionAsunto('conversacion', 'debate').ok, true);
  assert.equal(E.transicionAsunto('debate', 'seguimiento').ok, true); // no todo termina en votación
  assert.equal(E.transicionAsunto('propuestas', 'debate').ok, true);
  assert.equal(E.transicionAsunto('participacion', 'conversacion').ok, false);
  assert.equal(E.transicionAsunto('debate', 'cerrado').ok, true);
  assert.equal(E.transicionAsunto('cerrado', 'conversacion').ok, true);
  assert.equal(E.transicionAsunto('cerrado', 'participacion').ok, false);
  assert.equal(E.transicionAsunto('debate', 'debate').ok, false);
  assert.equal(E.transicionAsunto('debate', 'inventada').ok, false);
});

test('cada etapa habilita solo sus acciones', () => {
  assert.equal(E.permiteEnEtapa('conversacion', 'debatir'), false);
  assert.equal(E.permiteEnEtapa('debate', 'debatir'), true);
  assert.equal(E.permiteEnEtapa('participacion', 'votar'), true);
  assert.equal(E.permiteEnEtapa('cerrado', 'conversar'), false);
});

test('estado de la votación según el reloj', () => {
  const v = { estado: 'programada', abre: '2030-01-01T10:00:00Z', cierra: '2030-01-02T10:00:00Z' };
  assert.equal(E.estadoVotacion(v, new Date('2030-01-01T09:00:00Z')), 'programada');
  assert.equal(E.estadoVotacion(v, new Date('2030-01-01T12:00:00Z')), 'abierta');
  assert.equal(E.estadoVotacion(v, new Date('2030-01-03T00:00:00Z')), 'por_cerrar');
  assert.equal(E.estadoVotacion(Object.assign({}, v, { estado: 'anulada' }), new Date('2030-01-01T12:00:00Z')), 'anulada');
  assert.equal(E.reglasEditables(Object.assign({}, v, { participantes: 1 }), new Date('2030-01-01T09:00:00Z')), false);
});

test('propuestas: transiciones permitidas y edición solo abierta o en borrador', () => {
  assert.equal(E.transicionPropuesta('abierta', 'congelada').ok, true);
  assert.equal(E.transicionPropuesta('presentada', 'congelada').ok, false);
  assert.equal(E.propuestaEditable('congelada'), false);
  assert.equal(E.propuestaEditable('abierta'), true);
});

/* ---------- permisos y fronteras institucionales ---------- */

const persona = (o = {}) => Object.assign({ _id: 'u1', role: 'citizen', age_range: '26_35' }, o);
const memb = (o = {}) => Object.assign({ rol: 'miembro', estado: 'activa', createdAt: '2029-12-01T00:00:00Z' }, o);
const org = { verificada: true, espacios: ['e1'], nombre: 'Municipalidad de Prueba' };
const cred = (o = {}) => Object.assign({ organizacionId: 'o1', permisos: ['responder', 'comprometer'], revocada: false, vigenteHasta: null, organizacion: org }, o);

test('sin sesión, sin membresía o menor de edad: no se participa', () => {
  assert.equal(P.puedeParticipar({ user: null }).codigo, 401);
  assert.equal(P.puedeParticipar({ user: persona(), membresia: null }).ok, false);
  assert.equal(P.puedeParticipar({ user: persona({ age_range: 'menos_18' }), membresia: memb() }).ok, false);
  assert.equal(P.puedeParticipar({ user: persona(), membresia: memb() }).ok, true);
});

test('una suspensión vigente impide participar; vencida, ya no', () => {
  const ahora = new Date('2030-01-10T00:00:00Z');
  assert.equal(P.puedeParticipar({ user: persona(), membresia: memb({ estado: 'suspendida', suspension: { hasta: '2030-01-11T00:00:00Z' } }), ahora }).ok, false);
  assert.equal(P.puedeParticipar({ user: persona(), membresia: memb({ estado: 'suspendida', suspension: { hasta: '2030-01-09T00:00:00Z' } }), ahora }).ok, true);
});

test('una credencial municipal NUNCA da poder de moderar ni coordinar', () => {
  const ctx = { user: persona(), membresia: null, credenciales: [cred({ permisos: ['publicar', 'responder', 'comprometer'] })] };
  assert.equal(P.puedeModerar(ctx), false);
  assert.equal(P.puedeCoordinar(ctx), false);
  assert.equal(P.puedeAsignarRoles(ctx), false);
});

test('el operador de la plataforma nombra roles, pero no modera ni coordina por ser operador', () => {
  const ctx = { user: persona({ role: 'admin' }), membresia: null };
  assert.equal(P.puedeAsignarRoles(ctx), true);
  assert.equal(P.puedeModerar(ctx), false);
  assert.equal(P.puedeCoordinar(ctx), false);
});

test('actuar como organización exige credencial vigente, permiso, verificación y espacio habilitado', () => {
  const ctx = c => ({ user: persona(), credenciales: [c], ahora: new Date('2030-01-01T00:00:00Z') });
  assert.equal(P.puedeActuarComo(ctx(cred()), 'o1', 'responder', 'e1'), true);
  assert.equal(P.puedeActuarComo(ctx(cred()), 'o1', 'publicar', 'e1'), false);           // permiso que no tiene
  assert.equal(P.puedeActuarComo(ctx(cred()), 'o1', 'responder', 'e2'), false);          // otro espacio
  assert.equal(P.puedeActuarComo(ctx(cred({ revocada: true })), 'o1', 'responder', 'e1'), false);
  assert.equal(P.puedeActuarComo(ctx(cred({ vigenteHasta: '2029-12-31T00:00:00Z' })), 'o1', 'responder', 'e1'), false);
  assert.equal(P.puedeActuarComo(ctx(cred({ organizacion: Object.assign({}, org, { verificada: false }) })), 'o1', 'responder', 'e1'), false);
  assert.equal(P.puedeActuarComo(ctx(cred()), 'otra', 'responder', 'e1'), false);
});

test('votar con membresía previa: quien se unió después de la apertura no vota', () => {
  const v = { requiereMembresiaPrevia: true, abre: '2030-01-01T00:00:00Z' };
  assert.equal(P.puedeVotar({ user: persona(), membresia: memb({ createdAt: '2029-12-01T00:00:00Z' }) }, v).ok, true);
  assert.equal(P.puedeVotar({ user: persona(), membresia: memb({ createdAt: '2030-01-02T00:00:00Z' }) }, v).ok, false);
  assert.equal(P.puedeVotar({ user: persona(), membresia: memb({ createdAt: '2030-01-02T00:00:00Z' }) }, Object.assign({}, v, { requiereMembresiaPrevia: false })).ok, true);
});

test('editar propuesta: autor o coautores, nadie más', () => {
  const p = { autor: { userId: 'u1' }, coautores: [{ userId: 'u2' }] };
  assert.equal(P.puedeEditarPropuesta({ user: persona(), membresia: memb() }, p), true);
  assert.equal(P.puedeEditarPropuesta({ user: persona({ _id: 'u2' }), membresia: memb() }, p), true);
  assert.equal(P.puedeEditarPropuesta({ user: persona({ _id: 'u3' }), membresia: memb({ rol: 'coordinador' }) }, p), false);
});

test('ninguna regla de Ágora da acceso a datos cognitivos individuales', () => {
  assert.equal(P.puedeVerDatosCognitivos({ user: persona({ role: 'admin' }) }), false);
});

test('frontera de datos: ningún archivo de Ágora importa modelos ni servicios cognitivos', () => {
  const prohibidos = /PedagogicalProfile|LearningEvidence|LearningMap|RFSession|UserLibrary|ClioInvestigacion|services\/rf\/|reyFilosofo|sophia|logos/i;
  const carpetas = ['services/agora', 'controllers/agora', 'models/comunidad'].map(c => path.join(SRC, c));
  const archivos = carpetas.flatMap(c => fs.readdirSync(c).map(f => path.join(c, f))).concat([path.join(SRC, 'routes/agoraRoutes.js')]);
  for (const f of archivos) {
    const requires = (fs.readFileSync(f, 'utf8').match(/require\([^)]*\)/g) || []).join(' ');
    assert.doesNotMatch(requires, prohibidos, 'importación prohibida en ' + path.relative(SRC, f));
  }
});

/* ---------- auditoría ---------- */

test('la cadena de auditoría detecta alteraciones, borrados y reordenamientos', () => {
  let ultima = null; const lista = [];
  for (let i = 0; i < 5; i++) { ultima = A.encadenar(ultima, { tipo: 't' + i, datos: { i }, fecha: '2030-01-0' + (i + 1) }); lista.push(ultima); }
  assert.equal(A.verificarCadena(lista).ok, true);
  const alterada = lista.map(e => Object.assign({}, e)); alterada[2].datos = { i: 99 };
  assert.equal(A.verificarCadena(alterada).rotaEn, 3);
  assert.equal(A.verificarCadena([lista[0], lista[1], lista[3], lista[4]]).ok, false);
  assert.equal(A.verificarCadena(lista.slice(2), lista[1]).ok, true); // tramo con ancla
  assert.equal(A.verificarCadena(lista.slice(2)).ok, false);         // tramo sin ancla
});

test('la huella de auditoría no cambia al guardar y leer (undefined y fechas)', () => {
  const e = A.encadenar(null, { tipo: 'x', datos: { a: undefined, f: new Date('2030-01-01T00:00:00Z'), n: null } });
  const leida = JSON.parse(JSON.stringify(e)); // lo que devolvería la base
  assert.equal(A.verificarCadena([leida]).ok, true);
});

/* ---------- validación ---------- */

test('validación de textos, fuentes, identificadores y slugs', () => {
  assert.equal(V.texto('  hola mundo  ', { campo: 'X', min: 3 }), 'hola mundo');
  assert.throws(() => V.texto('ab', { campo: 'X', min: 3 }), /al menos 3/);
  assert.throws(() => V.texto('x'.repeat(11), { campo: 'X', max: 10 }), /superar 10/);
  assert.equal(V.texto('', { campo: 'X', requerido: false }), '');
  assert.throws(() => V.fuentes([{ url: 'javascript:alert(1)' }]), /http/);
  assert.deepEqual(V.fuentes([{ titulo: '', url: 'https://bcn.cl/x' }]), [{ titulo: 'https://bcn.cl/x', url: 'https://bcn.cl/x' }]);
  assert.throws(() => V.fuentes(Array.from({ length: 9 }, () => ({ titulo: 'a' }))), /hasta 8/);
  assert.throws(() => V.id('123', 'X'), /no es válido/);
  assert.equal(V.slug('Villa Los Álamos, Maipú'), 'villa-los-alamos-maipu');
  assert.throws(() => V.opcion('x', ['a'], 'Campo'), /no es válido/);
});

/* ---------- síntesis con IA: filtros deterministas ---------- */

test('la síntesis con IA descarta acuerdos sin dos participantes reales y participantes inventados', () => {
  const alias = new Set(['P1', 'P2', 'P3']);
  const r = IA._filtrar({
    acuerdos: [
      { texto: 'Hace falta más luz en la plaza', participantes: ['P1', 'P2'] },
      { texto: 'Acuerdo de una sola persona', participantes: ['P1'] },
      { texto: 'Acuerdo con gente inventada', participantes: ['P1', 'P9'] }
    ],
    desacuerdos: [{ texto: 'Si cerrar o no la calle', participantes: ['p2', 'P3'] }],
    preguntasAbiertas: ['¿Quién financia?'], texto: 'Resumen'
  }, alias);
  assert.deepEqual(r.acuerdos, ['Hace falta más luz en la plaza (P1, P2)']);
  assert.deepEqual(r.desacuerdos, ['Si cerrar o no la calle (P2, P3)']);
});

test('a la IA llegan autores seudonimizados, nunca nombres', () => {
  const e = IA._prepararEntrada({ titulo: 'T', descripcion: 'D' }, [
    { autor: { userId: 'a', nombre: 'María Pérez' }, tipo: 'opinion', texto: 'uno' },
    { autor: { userId: 'b', nombre: 'Juan Soto' }, tipo: 'evidencia', texto: 'dos' },
    { autor: { userId: 'a', nombre: 'María Pérez' }, tipo: 'respuesta', texto: 'tres' }
  ]);
  assert.doesNotMatch(e.texto, /María|Juan/);
  assert.deepEqual([...e.alias], ['P1', 'P2']);
});

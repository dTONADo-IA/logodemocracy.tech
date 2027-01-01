// Céfiro: los dos lados, dos fuentes, dos personas que aprueban, nada inventado y nada que gaste de más. Sin red.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), D = require('./_cefiro'), { red, cargar } = D, R = path.join(__dirname, '../..'), leer = f => fs.readFileSync(path.join(R, f), 'utf8');
const B = 'logodemocracy-api/src/services/cefiro/', C = cargar(B + 'config.js'), S = cargar(B + 'semana.js'), Se = cargar(B + 'senales.js'), Mi = cargar(B + 'mirada.js'), Da = cargar(B + 'datos.js'), hoy = '2027-01-04', callado = console.warn; console.warn = () => {};
const ana = { id: 'u1', nombre: 'Ana' }, beto = { id: 'u2', nombre: 'Beto' };
async function entero(par = 'CL-AR', h = hoy) { let r, n = 0; do { r = await S.pasoDe(par, { hoy: h }); n++; } while (!r.listo && n < 30); return S.ultimo(par); }
const limpiar = () => { D.Tablero._l.clear(); D.Permiso._l.clear(); red.busquedas = []; red.iaPedidos = []; red.notas = D.NOTAS; red.ia = D.clasificar; red.caida = false; red.sinBanco = false; };

test('prepara el tablero con piezas de los dos países, sin fútbol ni notas ajenas', async () => {
  limpiar(); const t = await entero(), a = S.armar(t, true); assert.equal(t.estado, 'por_aprobar'); const d = a.senales.find(s => s.id === 'dialogo'), todas = a.senales.flatMap(s => s.piezas);
  assert.ok(todas.some(p => p.lado === 'CL') && todas.some(p => p.lado === 'AR')); assert.ok(!todas.some(p => /Copa|bono/.test(p.titulo))); assert.ok(d.piezas.some(p => p.sentido === 'calma'));
  assert.ok(a.senales.some(s => s.resumen.estado === 'atencion' && s.resumen.fuentes === 2)); assert.ok(todas.every(p => p.url && p.medio && p.fecha && p.porque));
  const v = S.armar(t).senales.flatMap(s => s.piezas.map(p => p.url)); assert.equal(new Set(v).size, v.length); assert.equal(a.senales.filter(s => s.resumen.estado === 'atencion').length, 1, 'un solo reclamo no enciende varias señales');
});
test('una noticia cuenta en una sola señal, la más precisa', () => {
  const p = (url, sentido) => ({ url, sentido }), vacio = Object.fromEntries(C.SENALES.map(s => [s.id, { piezas: [] }])), r = S.sinRepetir({ ...vacio, lenguaje: { piezas: [p('a', 'atencion'), p('b', 'calma')] }, frontera: { piezas: [p('a', 'atencion')] }, dialogo: { piezas: [p('a', 'ninguna'), p('c', 'ninguna')] } });
  assert.deepEqual([r.frontera.length, r.lenguaje.map(x => x.url).join(), r.dialogo.map(x => x.url).join()], [1, 'b', 'c']);
});
test('cada señal se lee una vez por semana, la pida quien la pida, y nunca pasa su tope', async () => {
  limpiar(); await entero(); const n = red.busquedas.length, t = await S.ultimo('CL-AR'); await S.pasoDe('CL-AR', { hoy }); await S.avanzar('CL-AR', { hoy }); assert.equal(red.busquedas.length, n); assert.ok(n <= 45 && t.busquedas <= 45, String(n));
  limpiar(); const r = await Promise.all([1, 2, 3].map(() => S.pasoDe('CL-AR', { hoy }))); assert.equal(r.filter(x => x.ocupado).length, 2, 'solo una se queda con la señal');
});
test('si las fuentes no responden, lo dice y no inventa: tres intentos y sigue', async () => {
  limpiar(); red.caida = true; const t = await entero(), a = S.armar(t); assert.ok(a.senales.every(s => !s.leida && s.resumen.estado === 'nada' && !s.piezas.length)); assert.equal(a.datosFaltan.length, 2);
});
test('sin IA las piezas quedan sin clasificar, no salen al público y no se puede aprobar', async () => {
  limpiar(); red.ia = null; const t = await entero(), eq = S.armar(t, true), pub = S.armar(t); assert.ok(eq.senales.flatMap(s => s.piezas).every(p => p.sentido === 'sin_clasificar')); assert.equal(pub.senales.flatMap(s => s.piezas).length, 0); await assert.rejects(S.aprobar({ tablero: t._id, rev: t.rev }, ana), /por clasificar/);
});
test('la IA no puede citar lo que la fuente no dice', () => {
  const p = [{ id: 'a', titulo: 'Chile y Argentina retoman el diálogo', cita: 'Las mesas vuelven en enero.' }, { id: 'b', titulo: 'Nota de protesta por un mapa', cita: 'La Cancillería la entregó ayer.' }];
  const r = Se.leerClases({ piezas: [{ n: 1, sentido: 'atencion', frase: 'rompieron relaciones para siempre' }, { n: 2, sentido: 'atencion', frase: 'nota de protesta por un mapa' }] }, p); assert.deepEqual(Object.keys(r), ['b']); assert.equal(Se.leerClases({ piezas: [] }, p), null);
});
test('un mismo cable en dos medios cuenta como una sola fuente, y con una no hay alerta', () => {
  const p = (medio, titulo, sentido = 'atencion') => ({ medio, titulo, sentido, lado: 'CL' }), r = l => Se.resumir({ piezas: l }, ['CL', 'AR']);
  assert.equal(r([p('A', 'Cancillería entrega nota de protesta a Argentina'), p('B', 'Cancillería entrega nota de protesta a Argentina hoy')]).estado, 'por_confirmar'); assert.equal(r([p('A', 'Cierran el paso fronterizo por incidente'), p('B', 'Embajador vuelve a la capital llamado a consultas')]).estado, 'atencion'); assert.equal(r([p('A', 'x', 'calma')]).estado, 'nada'); assert.deepEqual(r([p('A', 'x')]).ladosSinPiezas, ['AR']);
});
test('se publica solo con dos personas distintas, y un cambio reinicia las aprobaciones', async () => {
  limpiar(); let t = await entero(); assert.equal(await S.vigente('CL-AR'), null); t = await S.aprobar({ tablero: t._id, rev: t.rev }, ana); assert.equal(t.estado, 'por_aprobar'); await assert.rejects(S.aprobar({ tablero: t._id, rev: t.rev }, ana), /otra persona/); await assert.rejects(S.aprobar({ tablero: t._id, rev: t.rev - 1 }, beto), /cambió/);
  const pz = Object.values(t.senales).flatMap(s => s.piezas).find(p => p.sentido !== 'ninguna'); t = await S.cambiarPieza({ tablero: t._id, rev: t.rev, pieza: pz.id, sentido: 'ninguna' }, beto); assert.equal(t.aprobaciones.length, 0);
  t = await S.aprobar({ tablero: t._id, rev: t.rev }, beto); t = await S.aprobar({ tablero: t._id, rev: t.rev }, ana); assert.equal(t.estado, 'publicado'); assert.ok(await S.vigente('CL-AR')); assert.equal(await S.vigente('CL-AR', new Date(Date.now() + 31 * 864e5)), null, 'a los 30 días deja de mostrarse');
  const otra = Object.values(t.senales).flatMap(s => s.piezas).find(p => p.sentido !== 'ninguna'); await assert.rejects(S.cambiarPieza({ tablero: t._id, rev: t.rev, pieza: otra.id, sentido: 'ninguna' }, ana), /Explica/); t = await S.cambiarPieza({ tablero: t._id, rev: t.rev, pieza: otra.id, sentido: 'ninguna', motivo: 'La nota hablaba de otro país.' }, ana); const a = S.armar(t); assert.equal(a.correcciones[0].motivo, 'La nota hablaba de otro país.'); assert.ok(!JSON.stringify(a).includes('Ana') && !('aprobaciones' in a), 'el público no ve nombres del equipo');
});
test('las cifras llevan autor, fecha y qué miden; un pronóstico no es de Céfiro', async () => {
  limpiar(); const { lista, faltan } = await Da.datos(['CL', 'AR'], hoy), [g, v] = lista; assert.equal(faltan.length, 0); assert.deepEqual(g.lineas, ['Chile: 1,5 % en 2025, menos que el 2,1 % de 2020', 'Argentina: 0,6 % en 2025, menos que el 0,7 % de 2020']); assert.match(g.medio, /SIPRI/); assert.equal(v.titulo, 'Pronóstico de VIEWS para enero de 2027'); assert.match(v.lineas[0], /casi cero \(0,006\)/); assert.match(v.mide, /de VIEWS, no de Céfiro/); assert.equal(v.fecha, '2026-11-01');
  red.sinBanco = true; const x = await Da.datos(['CL', 'AR'], hoy); assert.deepEqual([x.lista.length, x.faltan], [1, ['Gasto militar (Banco Mundial)']]); await assert.rejects(Da._pronostico(['CL', 'AR'], '2027-09-01'), /viejo/);
});
test('el motor avisa siempre lo mismo con las mismas piezas', () => {
  const p = (lado, sentido, clase = 'prensa') => ({ lado, sentido, clase, titulo: 'Nota de 1984', cita: 'x', fecha: '2026-12-20' }), e = (piezas, idea) => ({ piezas, idea, respuestas: { cambio: 'a', lados: 'nose' } }), L = ['CL', 'AR'], ids = x => Mi.avisos(x, L).map(a => a.id);
  const x = e([p('CL', 'atencion'), p('CL', 'atencion')], 'La guerra es inevitable si gastan 900 millones'); assert.deepEqual(ids(x), ['lados', 'calma', 'cruce', 'cifra', 'palabra', 'nose']); for (let i = 0; i < 3; i++) assert.deepEqual(Mi.avisos(x, L), Mi.avisos(x, L));
  assert.deepEqual(ids(e([p('CL', 'atencion'), p('AR', 'calma', 'oficial')], 'Propongo cumplir el tratado de 1984 entre todos')), ['nose']); assert.equal(Mi.avisos(e([], 'los argentinos son ratas'), L)[0].bloquea, true); assert.ok(!ids(e([], 'El gobierno de Argentina se equivocó gravemente')).includes('pueblo'));
});
test('una cifra, un nombre o una profecía de la IA quedan bloqueados', () => {
  const base = 'La Cancillería respondió en 2026 por el mapa', q = '¿Qué cambiaría si lo miras desde el otro lado?', ok = o => Mi.leerMirada({ observacion: o, pregunta: q }, base); assert.ok(ok('Tu idea no considera qué respondió la Cancillería por el mapa en 2026.'));
  for (const o of ['Tu idea no considera que gastaron 500 millones en aviones.', 'Tu idea no considera lo que dijo el ministro Pérez ayer.', 'Con esto habrá guerra si nadie hace algo pronto.', 'Es inevitable que el mapa traiga más problemas.']) assert.equal(ok(o), null, o);
});
test('las 41 fuentes tienen estado, y las pendientes se muestran con su correo', () => {
  assert.equal(C.BASES.length, 41); assert.ok(C.BASES.every(b => ['uso', 'lista', 'permiso', 'clave'].includes(b.estado) && b.aporta)); assert.deepEqual(C.CORREOS.slice().sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); assert.ok(C.BASES.filter(b => /permiso|clave/.test(b.estado)).every(b => b.correo));
  const usa = JSON.stringify(C.PAISES); assert.ok(!/acled|resdal|rsf\.org|un\.org|iiss/.test(usa), 'nada pendiente se consulta'); for (const x of ['CL', 'AR']) assert.equal(C.PAISES[x].fuentes.filter(f => f.clase === 'prensa').length, 12);
});
test('nace apagado: solo queda abierta la preparación, que no muestra nada', () => {
  const M = cargar('modules/modulosSitio.js'); for (const r of ['/api/cefiro/leer', '/api/cefiro/mirada/ia', '/api/cefiro/revision/aprobar']) assert.equal(M.moduloDeRuta(r), 'cefiro', r); assert.equal(M.moduloDeRuta('/api/cefiro/semana'), null); const m = M.MODULOS.find(x => x.id === 'cefiro'); assert.equal(m.nueva, true);
  const v = JSON.parse(leer('vercel.json')).crons; assert.ok(v.length === 4 && v.every(c => c.path === '/api/cefiro/semana' && /^\d+ \d+ \* \* \*$/.test(c.schedule)));
  for (const f of ['pages/cefiro.html', 'assets/css/cefiro.css', 'assets/js/cefiro.js']) assert.equal(leer(f), leer('public/' + f)); assert.match(leer('pages/cefiro.html'), /noindex/); assert.ok(!C.VETADAS.test(leer('assets/js/cefiro.js')), 'Céfiro no usa sus palabras prohibidas');
});
test('no toca a Clío: usa su motor con plan y fuentes propias, y el gasto queda a su nombre', async () => {
  limpiar(); await entero(); assert.ok(red.iaPedidos.length && red.iaPedidos.every(x => x.modulo === 'cefiro')); const mios = new Set(Object.values(C.PAISES).flatMap(p => p.fuentes.map(f => f.dominio))); assert.ok(red.busquedas.every(b => b.include_domains.every(d => mios.has(d)))); console.warn = callado;
});

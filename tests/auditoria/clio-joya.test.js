// Frases fieles, la joya escondida y las frases de dos piezas (30 de diciembre de 2026). Sin red ni IA.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const raiz = path.join(__dirname, '../..'), S = path.join(raiz, 'logodemocracy-api/src/services/clio/'), { inyectar } = require('./_dobles');
inyectar('modules/presupuestoIA.js', { conPresupuesto: (o, fn) => fn() });
const F = require(S + 'fiel.js'), L = require(S + 'semaforo.js'), V = require(S + 'periodista.js'), X = require(path.join(raiz, 'assets/js/clio-cruces.js')), C = JSON.parse(fs.readFileSync(path.join(raiz, 'tools/clio/casos-fijos.json'), 'utf8')).r1, HOJA = JSON.parse(fs.readFileSync(path.join(raiz, 'tools/clio/hoja.json'), 'utf8')).casos;
const REYES = 'Diputada Claudia Reyes aseguró haber regularizado su millonaria deuda universitaria. Registraba un monto adeudado al Fondo Solidario de 38 millones.';
async function destacar(hilo, destacados, fiel = () => true) {
  const f = global.fetch, k = process.env.GROQ_API_KEY; process.env.GROQ_API_KEY = 'x';
  global.fetch = async (u, o) => { const m = JSON.parse(o.body).messages, frases = [...m[1].content.matchAll(/^\s+FRASE: (.*)$/gm)].map(x => x[1]); return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ choices: [{ message: { content: JSON.stringify(/editor de redes/.test(m[0].content) ? { destacados } : { ok: Object.fromEntries(frases.map((t, i) => [i + 1, fiel(t)])) }) } }] }) }; };
  try { return (await V.paso({ paso: 'destacar', pregunta: C.pregunta, caso: C.caso, veo: C.veo, publico: 'redes', hilo })).destacados; } finally { global.fetch = f; if (k === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = k; }
}
const H = C.hilo.concat(C.fuera.filter(x => /^E(51|10)$/.test(x.id)));
test('«aseguró» no se pierde al acortar', () => {
  assert.equal(F.pierdeVoz('Diputada Claudia Reyes regularizó su deuda de 38 millones de pesos', REYES), 'aseguró'); assert.equal(F.pierdeVoz('Claudia Reyes asegura que regularizó su deuda', REYES), ''); assert.equal(F.pierdeVoz('Según soychile.cl, la diputada Claudia Reyes regularizó su deuda', REYES), 'aseguró', 'el medio no es quien lo asegura');
  assert.equal(F.pierdeVoz('Anglo American no logra contener la descarga', 'Anglo American admite que no logra contener la descarga'), '', 'admitir algo propio sí es un hecho'); assert.ok(F.pierdeVoz('Kast cobra las deudas de los estudiantes con la banca', 'Kast busca limitar la gratuidad y cobrar las deudas de los estudiantes con la banca'));
  assert.equal(L.comprobar('Claudia Reyes regularizó su deuda universitaria', { p: 'E1', es: 'igual' }, [{ id: 'E1', ini: '2026-03-31', medio: 'soychile.cl', que: REYES, cita: '' }], []).tipo, 'dicho');
});
test('quién lo hizo y quién lo recibió', () => {
  const h = HOJA.find(x => x.quien === 'Teresa v18'); assert.equal(L.comprobar('la gobernación y la Cámara de Diputados han solicitado considerar los efectos ambientales', { p: 'E1', es: 'igual' }, h.piezas, h.fuera).tipo, 'quien');
  const b = 'La SMA multó a ENAP por incumplimientos'; assert.ok(F.alReves('ENAP multó a la SMA', b)); for (const t of ['ENAP fue multada por la SMA', 'La SMA multó a ENAP', 'ENAP recibió una multa']) assert.equal(F.alReves(t, b), '', t); assert.ok(F.alReves('La empresa denunció a los vecinos', 'Vecinos denuncian a la empresa ante la Superintendencia'));
});
test('ni un lugar de más, ni un apellido suelto, ni una frase hueca', () => {
  assert.equal(F.lugarBien('Hay metales atribuidos a la minera en la zona.', 'en las cuencas de los ríos'), 'Hay metales atribuidos a la minera.'); assert.match(F.lugarBien('Hay metales en la zona.', 'los vecinos de la zona'), /en la zona/); assert.equal(F.nombreEntero('Mas afirmó que son 45 horas', 'El biministro de Economía y Minería, Daniel Mas, adelantó'), 'Daniel Mas afirmó que son 45 horas');
  assert.ok(F.hueca('Ley de 40 horas: qué trabajadores quedan fuera de la reducción')); assert.ok(!F.hueca('Un estudio detectó manganeso hasta 94 veces sobre el límite para riego')); assert.ok(F.esOpinion({ url: 'https://www.latercera.com/opinion/noticia/x' }));
});
test('la joya entra aunque la IA la ignore, y el señuelo no', async () => {
  const señuelo = { ...H[0], id: 'E99', n: 99, op: 1, medio: 'elmostrador.cl', que: 'Columna: todos lo sabían y el veneno estuvo 500 veces sobre el límite', cita: 'El autor sostiene que el veneno estuvo 500 veces sobre el límite y que todos lo sabían.' };
  const d = await destacar(H.concat(señuelo), [{ pieza: 'E54', gancho: 'La DGA fiscalizó el río Mapocho en junio de 2025, tras una denuncia', porque: '' }, { pieza: 'E99', gancho: 'El veneno estuvo 500 veces sobre el límite y todos lo sabían', porque: '' }]);
  assert.match(d[0].gancho, /94 veces sobre el límite para riego/); assert.ok(!d.some(x => /500 veces/.test(x.gancho) && !/columna|sostiene/i.test(x.gancho)), JSON.stringify(d));
});
test('dos piezas: dos hechos, sus fechas las pone el programa, y nadie dice que uno causó el otro', async () => {
  const dos = (a, b) => [{ dos: [{ pieza: 'E39', dice: a }, { pieza: 'E51', dice: b }], porque: 'Dos fechas cercanas ayudan a ordenar la historia' }], A = 'Anglo American se reunió con la Subsecretaría de Evaluación Social', B = 'La faena Los Bronces vertió solución ácida al río San Francisco';
  const d = (await destacar(H, dos(A, B))).find(x => x.fichas); assert.equal(d.gancho, 'El 23 de noviembre, Anglo American se reunió con la Subsecretaría de Evaluación Social. Dos días después, la faena Los Bronces vertió solución ácida al río San Francisco.'); assert.deepEqual(d.fichas, ['E39', 'E51']);
  assert.ok(!(await destacar(H, dos(A, B + ' y por eso provocó la crisis'))).some(x => x.fichas), 'con causa no sale'); assert.ok(!(await destacar(H, dos(A, B), t => !/reunió/.test(t))).some(x => x.fichas), 'si una mitad no es fiel, no sale');
  assert.equal(F.juntar({ e: { id: 'a', ini: '2026-11-30', publicada: true }, t: 'Uno' }, { e: { id: 'b', ini: '2024-01-01', anio: true }, t: 'Dos' }).texto, 'Dos (2024). Uno (publicado el 30 de noviembre de 2026).'); assert.ok(!F.comparten({ que: 'La sequía en Petorca' }, { que: 'El litio en Atacama' }));
});
test('la publicación, el hilo y el guion parten por el hallazgo, con su fuente', () => {
  const d = { tema: 'El río', gancho: { t: 'El manganeso superó 94 veces el límite', f: 'biobiochile.cl, 15 dic 2026', u: ['https://a.cl'], dos: 1 }, hip: 'Creo algo', decision: '', hallazgos: [], falta: ['x'] };
  assert.match(X.texto('breve', d), /^El manganeso superó 94 veces/); assert.match(X.texto('hilo', d), /^1\/\d+ El manganeso/); assert.match(X.texto('video', d), /Gancho\nEl manganeso/); for (const f of ['breve', 'hilo', 'video']) assert.match(X.texto(f, d), /no prueba que uno causó el otro/); assert.match(X.texto('breve', { ...d, gancho: null }), /^El río/);
});
test('lo que mostró el ensayo: otro protagonista, sentido contrario por partes, cifras redondeadas y columnas', async () => {
  const p = (que, cita = '') => [{ id: 'E1', ini: '2026-03-26', medio: 'x.cl', que, cita }], v = (t, q) => L.comprobar(t, { p: 'E1', es: 'igual' }, q, []);
  const pesca = p('Gobierno retira proyecto de nueva Ley de Pesca y apostará por reformar la Ley Longueira', 'Críticas desde el Congreso'); assert.equal(v('El Congreso retiró el proyecto de nueva Ley de Pesca', pesca).tipo, 'quien'); assert.equal(v('El Gobierno retiró el proyecto de nueva Ley de Pesca', pesca).luz, 'verde');
  const ges = p('Listas de espera: retrasos GES presentan baja inédita, pero cirugías atrasadas aumentaron y ya superan las 475 mil'); assert.notEqual(v('Las cirugías atrasadas bajaron este año', ges).luz, 'verde'); assert.equal(v('Las cirugías atrasadas aumentaron', ges).luz, 'verde'); assert.equal(v('Los retrasos GES tuvieron una baja', ges).luz, 'verde');
  assert.equal(v('Hay casi 14 % más de personas en listas de espera', p('Un informe reveló un incremento de 13,93% de personas en listas de espera')).luz, 'verde'); assert.notEqual(v('Hay casi 20 % más de personas en listas de espera', p('Un informe reveló un incremento de 13,93% de personas en listas de espera')).luz, 'verde');
  assert.equal(v('La Superintendencia multó a la empresa por extraer material del río Loncomilla sin permiso ambiental', p('La Superintendencia multó a Áridos del Maule con 210 UTA por extraer material del río Loncomilla sin permiso ambiental')).luz, 'verde');
  const op = H.slice(0, 2).concat({ ...H[0], id: 'E98', n: 98, op: 1, que: 'Listas de espera: el triunfalismo oculta la crisis', cita: 'La cifra fue presentada con triunfalismo y oculta la crisis de los hospitales.' }); assert.ok(!(await destacar(op, [{ pieza: 'E98', gancho: 'El triunfalismo oculta la crisis de los hospitales', porque: '' }])).some(x => x.ficha === 'E98'));
});

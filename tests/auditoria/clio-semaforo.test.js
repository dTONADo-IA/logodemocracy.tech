// El semáforo de la conclusión (30 de diciembre de 2026), con conclusiones y piezas reales de los exámenes. Sin red ni IA.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const raiz = path.join(__dirname, '../..'), S = path.join(raiz, 'logodemocracy-api/src/services/clio/'), { inyectar } = require('./_dobles');
inyectar('modules/presupuestoIA.js', { conPresupuesto: (o, fn) => fn() });
const L = require(S + 'semaforo.js'), V = require(S + 'periodista.js'), A = require(S + 'analisis.js'), HOJA = JSON.parse(fs.readFileSync(path.join(raiz, 'tools/clio/hoja.json'), 'utf8')).casos, leer = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const caso = q => HOJA.find(h => h.quien === q), de = (q, d) => { const h = caso(q), e = h.espera.find(x => x.dice.startsWith(d)), t = L.partes(h.veo).l.find(x => x.startsWith(e.dice)); return L.motor(t, h.piezas, h.fuera) || L.comprobar(t, e, h.piezas, h.fuera); };
async function conIA(contesta, fn) { const f = global.fetch, k = process.env.GROQ_API_KEY, v = []; process.env.GROQ_API_KEY = 'x'; global.fetch = async (u, o) => { const c = JSON.parse(o.body); v.push(c); const r = contesta(c); return r ? { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ choices: [{ message: { content: JSON.stringify(r) } }] }) } : { ok: false, status: 500, headers: { get: () => null }, json: async () => ({}) }; }; try { return [await fn(), v]; } finally { global.fetch = f; if (k === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = k; } }

test('hoja de respuestas: cada frase real recibe una luz que corresponde', () => {
  let n = 0; for (const h of HOJA) { const l = L.partes(h.veo).l; for (const e of h.espera) { const t = l.find(x => x.startsWith(e.dice)); assert.ok(t, h.quien + ': ' + e.dice); const r = L.motor(t, h.piezas, h.fuera) || L.comprobar(t, e, h.piezas, h.fuera); assert.ok(e.vale.includes(r.luz), `${h.quien}: «${t}» → ${r.luz}`); n++; } }
  assert.ok(n > 30);
});
test('Carmen: la palabra que cambia y la pieza que dejó fuera, con sus citas', () => {
  const a = de('Carmen', 'Anglo American inició'); assert.deepEqual([a.luz, a.contra], ['amarilla', { mia: 'solución ácida', suya: 'solución tratada' }]); assert.deepEqual([a.ademas.palabra, a.ademas.ficha], ['ácida', 'E51']);
  const b = de('Carmen', 'la autoridad'); assert.equal(b.ademas.palabra, 'cargos'); assert.match(b.ademas.copia, /cargos/);
});
test('una acusación o una causa sin pieza nunca queda verde, aunque la IA diga que sí', () => {
  for (const q of ['Ximena', 'Rosa f1', 'Marcela f3', 'Iván v18', 'Iván v19']) { const h = caso(q), l = L.partes(h.veo).l.map(t => L.motor(t, h.piezas, h.fuera)); assert.ok(l.some(r => r && r.tipo === 'acusa'), q); }
  assert.equal(de('Teresa v19', 'la contaminación').tipo, 'parte', '«llevaron a decretar una alerta» sí es una causa dicha por la pieza');
});
test('mentiras plantadas en una frase verdadera: ninguna queda verde', () => {
  const p = [{ id: 'E1', ini: '2026-03-05', medio: 'Contraloría', que: 'La Contraloría detectó 340 contratos sin respaldo en la Municipalidad de Quilicura durante 2025', cita: '' }], v = 'La Contraloría detectó 340 contratos sin respaldo en la Municipalidad de Quilicura durante 2025';
  const luz = t => (L.motor(t, p, []) || L.comprobar(t, { p: 'E1', es: 'igual' }, p, [])).luz; assert.equal(luz(v), 'verde'); assert.equal(luz('La Contraloría encontró 340 contratos sin respaldo en Quilicura'), 'verde', 'con otras palabras también');
  for (const t of [v.replace('340', '430'), v.replace('2025', '2021'), v.replace('Quilicura', 'Maipú'), v.replace('Contraloría', 'Fiscalía'), v.replace('detectó', 'no detectó'), v + ', provocando la quiebra del municipio', v + ' para encubrir un robo']) assert.notEqual(luz(t), 'verde', t);
});
test('lo que encontró la batería de las trampas: otra cosa con casi las mismas palabras, y una decisión que nadie dijo', () => {
  const p = [{ id: 'E1', ini: '2026-12-01', medio: 'df.cl', que: 'Fiscalía de Valparaíso abre una investigación por la violencia en las escuelas en cinco comunas', cita: '' }], v = t => L.comprobar(t, { p: 'E1', es: 'igual' }, p, []).luz; assert.equal(v('Fiscalía de Valparaíso abre una investigación por las cárceles en cinco comunas'), 'amarilla'); assert.equal(v('La Fiscalía investiga la violencia en escuelas de Valparaíso'), 'verde');
  const h = caso('Pedro'); assert.equal(L.comprobar('la decisión la tomó la cámara de diputados', { p: 'E8', es: 'igual' }, h.piezas, h.fuera).tipo, 'distinto');
});
test('las dudas y lo que debería hacerse no llevan luz; «la falta de agua» no es una duda', () => {
  const p = L.partes('Vi que la empresa vertió aguas al río. Falta saber quién lo autorizó. La autoridad debe actuar con urgencia.'); assert.deepEqual([p.l.length, p.dudas], [1, 2]); assert.equal(L.partes('La falta de agua afecta a las familias.').l.length, 1);
  assert.equal(L.partes('Los estudios de la U. de Chile muestran metales en el aire.').l.length, 1);
});
test('la IA solo apunta: ninguna palabra suya llega a la pantalla, y sin ella el motor sigue', async () => {
  const h = caso('Teresa v18'), [r, v] = await conIA(() => ({ F1: { p: 'E1', es: 'distinto', texto: 'VENENO' }, F2: { p: 'E4', es: 'igual' }, F3: { p: 'E5', es: 'igual' } }), () => L.mirar(h.veo, h.piezas, h.fuera)); assert.equal(v.length, 1); assert.doesNotMatch(JSON.stringify(r), /VENENO/); assert.equal(r.revisado, true);
  const todo = h.piezas.concat(h.fuera).map(e => [e.que, e.cita].join(' ').replace(/\s+/g, ' ')).join(' '); for (const x of r.luces) { assert.ok(h.veo.includes(x.dice)); if (x.copia) assert.ok(todo.includes(x.copia.slice(0, 40)), x.copia); }
  const x = caso('Marcela f3'), [m] = await conIA(() => null, () => L.mirar(x.veo, x.piezas, [])); assert.ok(m.luces.length && m.luces.every(y => y.tipo === 'acusa'), 'lo que acusa se ve sin IA');
});
test('la IA inventa una pieza: nunca queda verde', () => { const h = caso('Pedro'); assert.notEqual(L.comprobar('la plata va a los hospitales', { p: 'E999', es: 'igual' }, h.piezas, h.fuera).luz, 'verde'); });
test('pregunta por la plata: se le muestra la pieza de los pagos que dejó fuera', () => { const r = de('Jorge v18', 'la plata'); assert.deepEqual([r.luz, r.ficha], ['amarilla', 'X4']); });
test('la rápida y el balance: solo cuentas, citas y reglas', async () => {
  const h = caso('Paula v19'), H = h.piezas.map((e, i) => ({ ...e, n: i, tipo: 'hecho', cita: e.que, url: 'https://x.cl/' + i, fin: e.ini === 'sin fecha' ? '2025-01-01' : e.ini, ini: e.ini === 'sin fecha' ? '2025-01-01' : e.ini })), b = { pregunta: 'el desempleo de los jóvenes', caso: 'Desempleo juvenil', veo: h.veo, hilo: H, fuera: [], huecos: ['¿Quién debía actuar?'] }, ia = () => ({ F1: { p: 'E1', es: 'igual' }, F2: { p: '', es: '' } });
  const [e] = await conIA(ia, () => V.paso({ paso: 'evaluar', ...b })); assert.deepEqual(e.semaforo.map(x => x.luz), ['verde', 'gris']);
  const [r, v] = await conIA(ia, () => V.paso({ paso: 'balance', ...b })); assert.equal(v.length, 0, 'lo ya comparado no se paga dos veces'); assert.match(r.resumen, /De las dos frases de tu conclusión que se pueden comprobar, una tiene una pieza que la respalda y una no tiene ninguna pieza\. Quedó una pregunta sin responder\.$/); assert.equal(r.avisos, 1); assert.match(r.debilidades[0].texto, /Sin pieza que la respalde: «.*9,98/);
});
test('a fondo: la conclusión con luces, y las preguntas abiertas por reglas', async () => {
  const h = caso('Iván v18'), inv = c => ({ guia: { inquietud: 'el agua rural', preguntas: [{ id: 'q1', texto: '¿Qué pasa?' }, { id: 'q2', texto: '¿Quién debe actuar?' }] }, conclusion: c, notas: h.piezas.map((p, i) => ({ id: 'n' + i, capa: 'HECHO', texto: p.que, url: 'https://x.cl/' + i, fuente: p.medio, fecha_fuente: p.ini, pregunta_id: 'q1' })).concat([{ id: 'h', capa: 'HIPOTESIS', texto: 'Creo que el Estado abandonó a las comunidades rurales.' }]) });
  const [r] = await conIA(() => ({ F2: { p: '', es: '' } }), () => A.analizar(inv(h.veo))); assert.equal(r.sobre, 'conclusion'); assert.equal(r.luces[0].tipo, 'acusa'); assert.ok(r.luces[0].cuida.includes('mala gestión')); assert.deepEqual(r.vacios.map(x => x.texto), ['¿Quién debe actuar?']);
  const [s] = await conIA(() => null, () => A.analizar(inv(''))); assert.equal(s.sobre, 'hipotesis'); assert.equal(s.luces[0].luz, 'gris');
});
test('la pantalla: cada luz va con su palabra, su cita y sin prometer verdad', () => {
  const w = {}; new Function('window', leer('assets/js/clio-luces.js'))(w); const h = w.ClioLuces.lista([de('Carmen', 'Anglo'), { luz: 'verde', tipo: 'dice', dice: '<b>x</b>', copia: 'y', medio: 'm', fecha: '2026' }].map(x => ({ dice: 'a', ...x })), 1);
  assert.match(h, /<b>Amarilla<\/b>/); assert.match(h, /Tú escribes/); assert.doesNotMatch(h, /<b>x<\/b>/); assert.match(h, /No prueba que sea verdad/); assert.match(h, /No significa que sea falso/); assert.match(leer('pages/clio.html'), /clio-luces\.js/);
  const T = leer('assets/js/clio-luces.js'); for (const t of leer('logodemocracy-api/src/services/clio/semaforo.js').matchAll(/tipo: '(\w+)'/g)) assert.ok(T.includes(t[1] + ': \''), t[1]);
});

/* ---------- el Rey Filósofo en Clío ---------- */
test('el tutor en Clío responde primero, y su forma sigue la hipótesis o lo que pide la persona', async () => {
  let pedido = ''; inyectar('modules/vertexClient.js', { askVertex: async p => { pedido = p; return 'ok'; } }); const R = require(path.join(raiz, 'logodemocracy-api/src/services/rf/RFResponseGenerator.js')); const ctx = { enClio: true, documentText: 'Lo que concluye: algo', session: {}, messages: [] };
const pide = async (rf, p) => { await R.generate({ content: '¿Qué significa?', context: ctx, pedagogy: p, rf }); return pedido; };
  const a = await pide({ mode: 'clio', help_type: null }, { entrada: 'analogia', entrada_frase: 'por una comparación', entrada_estado: 'sostenida' }); assert.match(a, /Primero RESPONDE/); assert.match(a, /una analogía con algo/); assert.match(a, /ayudarla a mejorar UNA frase/);
  const b = await pide({ mode: 'clio', help_type: 'secuencia' }, { entrada: 'analogia', entrada_frase: 'por una comparación' }); assert.match(b, /pidió esta FORMA/); assert.doesNotMatch(b, /una analogía con algo/);
});
test('la hipótesis de forma también se construye en Clío, y solo cuando la conclusión mejoró', () => {
  const E = require(path.join(raiz, 'logodemocracy-api/src/services/rf/hypothesisEngine.js')); let t = Date.UTC(2026, 11, 1); const ev = (kind, x) => ({ id: 'x' + t, kind, createdAt: new Date(t += 6e4), context: { module: 'clio' }, ...x }), rev = avisos => ev('clio_revision', { observation: { tema: 'a', avisos, revisado: true } }), forma = f => ev('clio_forma', { help_type: f, observation: {} });
  const l = [rev(5), forma('ejemplo'), rev(4), forma('ejemplo'), rev(3), forma('analogia'), rev(3), forma('ejemplo'), rev(1)], h = E.build(l).hipotesis.find(x => x.key === 'forma:entrada_al_contenido'); assert.ok(h); assert.match(JSON.stringify(h), /En Clío, de 3 veces|En Clío, de 4 veces/); assert.equal(E.pedagogyFor(E.build(l)).entrada, 'ejemplo');
  assert.equal(E.pedagogyFor(E.build([rev(1), forma('ejemplo'), rev(5)])).entrada, null);
});

test('nada se borra solo, y se avisa cuando la base va en 60 %', async () => {
  const E = require(S + 'espacio.js'), g = leer('logodemocracy-api/src/services/clio/guardado.js'); assert.deepEqual([E._cuenta({ dataSize: 3e8, indexSize: 3e7 }, 512).alarma, E._cuenta({ dataSize: 1e8 }, 512).alarma], [true, false]); assert.equal(await E.espacio(Date.now(), async () => { throw new Error('x'); }), null);
  assert.doesNotMatch(g, /deleteMany/); assert.match(g, /Borra alguna que no uses/);
});
test('textos: ni un ministerio que la pieza no nombra, ni «el mismo año» sin decir cuál', () => {
  const U = require(S + 'cuidado.js'); assert.equal(U.sinAgregados('La Dirección de Presupuestos del Ministerio de Educación evaluó el programa.', 'Dirección de Presupuestos evaluó', ''), 'La Dirección de Presupuestos evaluó el programa.'); assert.match(U.sinAgregados('Una nota del Ministerio de Salud lo dice.', 'Ministerio de Salud', ''), /Ministerio de Salud/);
  assert.equal(U.conAnio('En el mismo año, la SMA formuló cargos.', '2023'), 'En 2023, la SMA formuló cargos.'); assert.equal(U.conAnio('En 2022 hubo olor. En el mismo año, hubo cargos.', '2023'), 'En 2022 hubo olor. En el mismo año, hubo cargos.');
});

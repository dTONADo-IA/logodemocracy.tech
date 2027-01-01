// Si la IA responde en español a quien usa otro idioma, se pide otra vez. Y una palabra de un solo signo sirve en chino y japonés.
const test = require('node:test'), assert = require('node:assert'), path = require('path'), R = path.join(__dirname, '../..');
const idioma = require('../../modules/idiomaIA'), { quedoEn, quedoEnEspanol } = require('../../modules/lengua'), T = require('../../tools/idiomas/textos');
const en = (l, f) => new Promise((si, no) => idioma.middleware({ headers: { 'x-ld-lang': l } }, {}, () => Promise.resolve().then(f).then(si, no)));
test('distingue lo que quedó en español, también frente al portugués y al francés', () => {
  for (const [l, t] of [['pt', 'O voto deveria ser voluntário.'], ['pt', 'O voto deveria ser obrigatório.'], ['pt', 'Tu pensas que o voto deveria ser obrigatório'], ['fr', 'Pourquoi la prétendue connaissance commune suffit‑elle à justifier la conclusion ?']]) assert.equal(quedoEn(t, l), l, t);
  for (const [l, t] of [['pt', 'Tú piensas que el voto debería ser obligatorio'], ['pt', 'Rio: corriente de agua que recorre un cauce, conectando fuentes, afluentes y desembocadura'], ['zh', 'Tú piensas que la votación debería ser obligatoria'], ['en', 'Te importa que todos formen parte de las decisiones que les conciernen']]) assert.equal(quedoEn(t, l), 'es', t);
  for (const l of Object.keys(T)) for (const k of ['argumento', 'a', 'b', 'duda', 'intuicion', 'pregunta']) assert.notEqual(quedoEn(T[l][k], l), 'es', T[l][k]);
});
test('la indicación del idioma va al principio y al final, y en español no cambia nada', async () => {
  const m = [{ role: 'system', content: 'Eres LOGOS.' }, { role: 'user', content: 'Tema' }];
  await en('es', () => assert.deepEqual(idioma.aplicarAMensajes(m), m));
  await en('en', () => { const c = idioma.aplicarAMensajes(m); assert.match(c[0].content, /RESPONSE LANGUAGE.*English/); assert.doesNotMatch(c[0].content, /answer in the language they write in/); assert.match(c[1].content, /^Tema\n\n\[.*in English, not in Spanish/); assert.equal(m[1].content, 'Tema'); });
});
test('una respuesta en español se pide otra vez, solo una', async () => {
  const P = path.join(R, 'modules/presupuestoIA.js'), antes = require.cache[P], f0 = global.fetch, k0 = process.env.GROQ_API_KEY; require.cache[P] = { id: P, filename: P, loaded: true, exports: { conPresupuesto: (o, f) => f() } };
  const ruta = require.resolve('../../logodemocracy-api/src/services/parecido/proveedores'), previo = require.cache[ruta]; delete require.cache[ruta]; process.env.GROQ_API_KEY = 'x';
  const mal = { afirmacion: 'Tú piensas que el voto debería ser obligatorio', importa: 'Te importa que todos formen parte de las decisiones' }, bien = { afirmacion: 'You think that voting should be mandatory for everyone', importa: 'You care that everyone takes part in the decisions' }; let l = [], n = 0;
  global.fetch = async (u, o) => { const t = /chat/.test(String(u)), j = t ? { choices: [{ message: { content: JSON.stringify(l[Math.min(n++, l.length - 1)]) } }], usage: {} } : { data: [] }; return { ok: true, status: 200, headers: { get: () => null }, json: async () => j, text: async () => JSON.stringify(j) }; };
  try {
    const Pr = require(ruta), pedir = (o = {}) => Pr.pedirJSON([{ role: 'system', content: 's' }, { role: 'user', content: 'u' }], { max_tokens: 100, modulo: 'agora', etapa: 'x', solo: ['groq'], ...o });
    l = [mal, bien]; n = 0; assert.deepEqual((await en('en', () => pedir())).datos, bien); assert.equal(n, 2);
    l = [mal]; n = 0; assert.deepEqual((await en('en', () => pedir())).datos, mal); assert.equal(n, 2);
    l = [bien]; n = 0; await en('en', () => pedir()); assert.equal(n, 1);
    l = [mal]; n = 0; await en('es', () => pedir()); assert.equal(n, 1); n = 0; await en('en', () => pedir({ idioma: false })); assert.equal(n, 1);
  } finally { global.fetch = f0; if (k0 === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = k0; if (antes) require.cache[P] = antes; else delete require.cache[P]; if (previo) require.cache[ruta] = previo; else delete require.cache[ruta]; }
});
test('«川» y «会話» se pueden comparar; una letra suelta, no', () => {
  const pz = require.resolve('../../logodemocracy-api/src/services/parecido/proveedores'), bt = require.resolve('../../logodemocracy-api/src/services/parecido/bateson'), v = require.cache[pz], w = require.cache[bt]; require.cache[pz] = { id: pz, filename: pz, loaded: true, exports: {} }; delete require.cache[bt];
  const limpiarEntrada = require(bt)._limpiarEntrada; if (v) require.cache[pz] = v; else delete require.cache[pz]; if (w) require.cache[bt] = w; else delete require.cache[bt];
  const t = T.ja; assert.ok(limpiarEntrada({ a: { nombre: t.x }, b: { nombre: t.y }, intuicion: t.intuicion })); assert.throws(() => limpiarEntrada({ a: { nombre: 'x' }, b: { nombre: t.y }, intuicion: t.intuicion }));
});
test('Clío acepta sospechas en chino, ruso y árabe si las palabras de búsqueda vienen en español', async () => {
  const { _leerPartida: leer } = require('../../logodemocracy-api/src/services/clio/rapida');
  for (const [l, a, b] of [['zh', '大公司在面包涨价时赚得更多', '应该监管价格的人没有做好工作'], ['ru', 'Крупные пекарни зарабатывают больше, когда хлеб дорожает', 'Те, кто должен был следить за ценами, не сделали этого'], ['ar', 'الشركات الكبيرة تربح أكثر عندما يرتفع سعر الخبز', 'من كان عليه مراقبة الأسعار لم يقم بعمله']]) await en(l, () => { const r = leer({ sospechas: { gana: a, control: b }, frases: ['precio del pan'] }, T[l].pregunta); assert.ok(r, l); assert.equal(r.hipotesis[0], a); });
});
test('Clío: las hipótesis van en el idioma de la persona y las palabras para buscar, en español', async () => {
  const P = path.join(R, 'modules/presupuestoIA.js'), antes = require.cache[P], f0 = global.fetch, k0 = process.env.GROQ_API_KEY; require.cache[P] = { id: P, filename: P, loaded: true, exports: { conPresupuesto: (o, f) => f() } }; process.env.GROQ_API_KEY = 'x';
  const mal = { sospechas: { gana: 'Los molinos se quedan con la mayor parte del aumento', control: 'Los inspectores no revisan los precios del pan en las tiendas' }, frases: ['precio del pan'] }, bien = { sospechas: { gana: 'The flour mills keep most of the price increase for themselves', control: 'The inspectors do not check the price of bread in the shops' }, frases: ['precio del pan'] }; let l = [], cuerpos = [];
  global.fetch = async (u, o) => { cuerpos.push(JSON.parse(o.body)); const j = { choices: [{ message: { content: JSON.stringify(l[Math.min(cuerpos.length, l.length) - 1]) } }], usage: {} }; return { ok: true, status: 200, headers: { get: () => null }, json: async () => j }; };
  try {
    const { partir } = require('../../logodemocracy-api/src/services/clio/rapida'), va = async (i, r) => { l = r; cuerpos = []; return en(i, () => partir('Why did the price of bread go up?')); };
    let r = await va('en', [mal, bien]); assert.equal(cuerpos.length, 2); assert.equal(r.hipotesis[0], bien.sospechas.gana); assert.deepEqual(r.frases, ['precio del pan']);
    assert.match(cuerpos[0].messages.at(-1).content, /in English, not in Spanish.*Only "frases" stays in Spanish/s); assert.match(cuerpos[1].messages.at(-1).content, /the person reads English/);
    r = await va('en', [mal]); assert.equal(cuerpos.length, 2); assert.equal(r.hipotesis[0], mal.sospechas.gana);
    await va('en', [bien]); assert.equal(cuerpos.length, 1); await va('es', [mal]); assert.equal(cuerpos.length, 1); assert.doesNotMatch(JSON.stringify(cuerpos[0]), /Spanish/);
  } finally { global.fetch = f0; if (k0 === undefined) delete process.env.GROQ_API_KEY; else process.env.GROQ_API_KEY = k0; if (antes) require.cache[P] = antes; else delete require.cache[P]; }
});

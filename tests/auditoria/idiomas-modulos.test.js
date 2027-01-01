// Los módulos en otros idiomas: los hechos no se dan por chilenos, la explicación sale en el idioma de la persona y la prueba reconoce en qué idioma responden.
const test = require('node:test'), assert = require('node:assert'), path = require('path'), M = require('module');
const R = path.join(__dirname, '../..'), T = require('../../tools/idiomas/textos'), { idiomaDe, catalogo } = require('../../tools/idiomas/lengua'), lugar = require('../../modules/lugarComun'), idioma = require('../../modules/idiomaIA');
const V = path.join(R, 'modules/vertexClient.js'), falso = { pedidos: [], responde: null }, antes = require.cache[V], m = new M(V); m.exports = { askVertexWithSearch: async (p, a, b, c, q) => { falso.pedidos.push({ p, q }); return falso.responde; } }; m.loaded = true; require.cache[V] = m;
const { verifyClaims } = require('../../modules/evidencePipeline'); if (antes) require.cache[V] = antes; else delete require.cache[V];
const en = (l, f) => new Promise((si, no) => idioma.middleware({ headers: { 'x-ld-lang': l } }, {}, () => f().then(si, no)));
const dice = o => { falso.pedidos = []; falso.responde = { text: JSON.stringify(o), sources: [{ url: 'https://a.org' }] }; };
test('el mismo país en otro idioma es el mismo lugar', () => {
  for (const [a, b] of [['Alemania', 'Deutschland'], ['Estados Unidos', 'USA'], ['Reino Unido', 'the UK'.slice(4)], ['Australia', 'オーストラリア'], ['Francia', 'France'], ['Italia', 'Italy'], ['Brasil', 'البرازيل']]) assert.equal(lugar(a), lugar(b), a);
  assert.notEqual(lugar('Nigeria'), lugar('Níger')); assert.notEqual(lugar('México'), lugar('New Mexico')); assert.notEqual(lugar('Irlanda'), lugar('Irlanda del Norte')); assert.equal(lugar('no dicho'), 'no dicho');
});
test('sin país en el texto: en español se busca en Chile y se avisa; en otro idioma no se supone', async () => {
  const c = [{ claim_id: '1', canonical_text: 'Unemployment rose to 9 %', tipo: 'estadístico', lugar: 'no dicho', original_texts: [] }], r = require('console').log; console.log = () => {};
  try {
    dice({ estado: 'verificado', justificacion: 'Las cifras coinciden.', lugar_fuentes: 'Chile' });
    let x = await en('es', () => verifyClaims(c)); assert.equal(x.claims_verificados[0].lugar_supuesto, 'Chile'); assert.doesNotMatch(falso.pedidos[0].p, /IDIOMA:/);
    x = await en('en', () => verifyClaims(c)); assert.equal(x.claims_verificados.length, 0); assert.match(x.claims_evidencia_insuficiente[0].justificacion, /No quedó claro de qué lugar/); assert.equal(x.claims_evidencia_insuficiente[0].justificacion_fija, true); assert.doesNotMatch(falso.pedidos[1].q, /Chile/); assert.match(falso.pedidos[1].p, /"justificacion" en English/);
    dice({ estado: 'verificado', justificacion: 'Die Zahlen stimmen.', lugar_fuentes: 'Alemania' });
    x = await en('de', () => verifyClaims([{ ...c[0], lugar: 'Deutschland' }])); assert.equal(x.claims_verificados.length, 1); assert.match(falso.pedidos[0].p, /en German/);
    x = await en('de', () => verifyClaims([{ ...c[0], lugar: 'Österreich' }])); assert.equal(x.claims_verificados.length, 0);
  } finally { console.log = r; }
});
test('la prueba reconoce cada idioma y no confunde el español con el portugués', () => {
  assert.deepEqual(Object.keys(T).sort(), Object.keys(idioma.IDIOMAS).sort());
  for (const l of Object.keys(T)) { const t = T[l]; assert.equal(idiomaDe(t.argumento), l); assert.equal(idiomaDe(t.a + ' ' + t.b), l); assert.equal(idiomaDe(t.duda), l); assert.ok(Object.values(t).every(x => typeof x === 'string' && x)); assert.ok(t.a.length >= 15 && t.intuicion.length >= 8); }
  for (const s of ['Te di una orientación y una pista, no la respuesta completa.', 'Los dos cambian todo el tiempo y mantienen una forma.', 'Las fuentes encontradas no hablan del mismo lugar.']) assert.equal(idiomaDe(s), 'es', s);
  const esta = catalogo({ 'Te di una pista.': 'x', 'Faltan {0} de {1}.': 'y' }); assert.ok(esta('Te di  una pista.') && esta('Faltan 3 de 5.') && !esta('Otra cosa.'));
});

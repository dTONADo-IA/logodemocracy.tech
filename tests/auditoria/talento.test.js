// Talento: el recorrido del algoritmo del cartero y lo que puede ver una empresa.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..', '..'), R = require(path.join(RAIZ, 'assets/js/talento-reglas.js'));
const no = (f, r) => assert.throws(f, x => x.regla === true && (!r || r.test(x.message)));
const INTENTO = 'Sí, contrataría a dos personas más.', EXPLICA = 'Vendimos el doble, así que de cada cien llegan tarde menos que antes.';
const hasta = etapa => {
  const e = R.crear(), pasos = [() => R.intentar(e, INTENTO), () => R.encargar(e, ['atrasos', 'total']), () => R.llevarARevision(e, 'Que falte mirar la zona'),
    () => R.irAComprobar(e), () => R.comprobar(e, '4', '3'), () => R.explicar(e, EXPLICA), () => R.pedirDato(e, 'Cuántas horas se trabajaron'), () => R.concluir(e, 'No empeoró: hubo menos por hora trabajada.')];
  while (e.etapa !== etapa) pasos.shift()(); return e;
};
test('la IA no aparece antes de que la persona lo intente sola', () => {
  const e = R.crear(); no(() => R.encargar(e, ['atrasos'])); no(() => R.intentar(e, 'Sí'), /más/); R.intentar(e, INTENTO); assert.equal(e.etapa, 'encargo');
});
test('lo que responde cada IA depende de lo que la persona lleva', () => {
  const e = hasta('encargo'); no(() => R.encargar(e, ['total']), /atrasos/); R.encargar(e, ['atrasos', 'inventado']);
  assert.deepEqual(e.llevados, ['atrasos']); assert.match(R.ficha(e).simple, /suponiendo/);
  no(() => R.llevarARevision(e, '')); R.llevarARevision(e, 'No sé qué objetará'); assert.equal(R.revision(e).falta, 'total');
  no(() => R.irAComprobar(e), /dato/); R.volver(e); R.encargar(e, ['atrasos', 'total']); R.llevarARevision(e, 'Tal vez la zona');
  assert.equal(R.revision(e).falta, null); no(() => R.volver(e)); R.irAComprobar(e); assert.equal(e.vueltas, 2);
});
test('la persona comprueba la cuenta por sí misma', () => {
  const e = hasta('comprobar'); no(() => R.comprobar(e, '40', '60'), /calza/); no(() => R.comprobar(e, '', '')); R.comprobar(e, '4%', '3,0'); assert.equal(e.etapa, 'explicar');
  assert.deepEqual(R.CASO.tasas, [40 / 1000 * 100, 60 / 2000 * 100]);
});
test('explicar no es copiar a la IA', () => {
  const e = hasta('explicar'); no(() => R.explicar(e, 'Bueno: ' + R.ficha(e).simple), /copiada/); no(() => R.explicar(e, R.revision(e).simple.toUpperCase()), /copiada/); R.explicar(e, EXPLICA); assert.equal(e.etapa, 'solo');
});
test('el caso final es sin IA y la persona se compara sola, sin puntaje', () => {
  const e = hasta('solo'); for (const f of [() => R.encargar(e, ['atrasos']), () => R.volver(e), () => R.mirar(e, 'total', 'antes', true)]) no(f);
  const f = hasta('espejo'); R.mirar(f, 'total', 'antes', false); R.mirar(f, 'total', 'despues', true); no(() => R.mirar(f, 'x', 'antes', true));
  assert.deepEqual(f.espejo, { total: { antes: false, despues: true } }); assert.ok(!/puntaje|nota|score/i.test(JSON.stringify(f)));
});
test('la empresa ve grupos de 10 o más, sin textos ni nombres', () => {
  const p = i => ({ nombre: 'Persona ' + i, intento: 'Texto privado', espejo: { total: { antes: false, despues: i % 2 === 0 } } }), g = n => Array.from({ length: n }, (_, i) => p(i));
  assert.equal(R.paraEmpresa(g(9)).personas, null); const v = R.paraEmpresa(g(10));
  assert.deepEqual(v.miradas[0], { id: 'total', antes: 0, despues: 5 }); assert.ok(!/privado|Persona/.test(JSON.stringify(v)));
});
test('la página no se indexa, respeta el interruptor y no usa red ni guarda nada', () => {
  const h = fs.readFileSync(path.join(RAIZ, 'pages/talento.html'), 'utf8'), js = fs.readFileSync(path.join(RAIZ, 'assets/js/talento.js'), 'utf8') + fs.readFileSync(path.join(RAIZ, 'assets/js/talento-reglas.js'), 'utf8');
  assert.match(h, /noindex/); assert.match(h, /platform\/modulos\.js/); assert.ok(!/fetch\(|XMLHttp|localStorage|sessionStorage|sendBeacon/.test(js));
});

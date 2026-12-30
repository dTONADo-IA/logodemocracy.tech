// Los errores que el juez automático dejó pasar el 29 de diciembre de 2026 a las 23:00, con las frases reales. Sin red ni IA.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const raiz = path.join(__dirname, '../..'), S = path.join(raiz, 'logodemocracy-api/src/services/clio/'), { inyectar } = require('./_dobles');
inyectar('modules/presupuestoIA.js', { conPresupuesto: (o, fn) => fn() });
const U = require(S + 'cuidado.js'), V = require(S + 'periodista.js'), A = require(S + 'analisis.js'), K = require(S + 'calce.js'), E = require(path.join(raiz, 'assets/js/clio-entrevista.js')), C = JSON.parse(fs.readFileSync(path.join(raiz, 'tools/clio/casos-fijos.json'), 'utf8'));

test('Marcela: no se niega que venga de la faena que sus hechos nombran', () => {
  const L = C.f3.hechos.map(h => ({ que: h.texto })); for (const t of ['Sin embargo, no se demuestra que esos vertidos provengan de la mina Los Bronces ni que contengan metales.', 'No se presenta evidencia directa de que los vertidos provengan de la mina Los Bronces.', 'No se dispone de datos que confirmen que los vertidos provienen de la mina Los Bronces.']) assert.ok(U.niegaLoNombrado(t, L), t);
  assert.ok(!U.niegaLoNombrado('SMA ordena medidas ante la contaminación del río Mapocho.', L));
});
test('Teresa y Jorge: ni un informante ni un papel que la pieza no da', () => {
  const p = 'Oficiar a la Gobernación Marítima, con el propósito de hacerle presente que en un futuro proyecto hay que tener en consideración los efectos';
  assert.equal(U.sinAgregados('Según un documento oficial, pasado el 6 de agosto de 2018 se ofició a la Gobernación Marítima, según indicó el general de la ENAP en esa fecha.', p, 'Cámara de Diputadas y Diputados'), 'Según un documento oficial, el 6 de agosto de 2018 se ofició a la Gobernación Marítima.');
  assert.doesNotMatch(U.sinAgregados('El director de Junaeb, integrante de la comisión investigadora del programa, declaró que no pagarán.', 'Director de Junaeb en comisión investigadora: «No estamos para pagar»', 'latercera.com'), /integrante/);
  const ok = 'Tres estudios revelan elementos tóxicos, según informó la propia universidad.'; assert.equal(U.sinAgregados(ok, 'revelan', 'Universidad de Chile'), ok);
  assert.ok(E.oraciones('Hay que tener en consideración los efectos de los proyectos que se aprueban en la zona de Quintero y Puchuncaví. general de la ENAP desde el 6 de agosto de 2018 hasta hoy.')[0].endsWith('Puchuncaví.'), 'el resto de otra frase no presta su fecha');
});
test('Paula: «más de un cuarto» no es 24 %', () => {
  const P = [{ id: 'H1', fuente: 'adnradio.cl', texto: 'Desempleo juvenil supera el 24% en Chile' }]; assert.match(K.fraccion('con más de un cuarto de jóvenes sin empleo', P).texto, /más de 25 %.*24 %/); assert.equal(K.fraccion('casi un cuarto de los jóvenes', P), null); assert.equal(K.fraccion('la mitad de los jóvenes', P).clase, 'falta'); assert.equal(K.fraccion('El segundo cuarto del año fue mejor.', P), null);
});
test('lo que quedó fuera y pesa se le recuerda, y una reunión cualquiera no', () => {
  assert.equal(U.fueraQuePesa(C.r1.hilo, C.r1.fuera).id, 'E10'); assert.deepEqual(U.excesos('La empresa lo sabía todo.', []).map(x => x.clase), ['culpa']); assert.equal(U.fueraQuePesa(C.r2.hilo, C.r2.fuera), null); assert.equal(U.fueraQuePesa(C.r3.hilo, C.r3.fuera), null);
});
test('una frase para redes cuenta algo', () => {
  assert.ok(!U.cuentaAlgo('Medidas Quintero, Puchuncaví y Concón')); assert.ok(U.cuentaAlgo('Anglo American admite no contener la descarga contaminante al Mapocho'));
});
test('el cuaderno: nada se corta, la fuente sale del enlace y sin enlace queda por respaldar', () => {
  const P = require(path.join(raiz, 'assets/js/clio-pegar.js')), largo = 'Artículo 5. ' + 'El titular deberá informar cada descarga dentro de 24 horas. '.repeat(60), l = P.partir(largo);
  assert.ok(l.length > 1 && l.every(x => x.length <= P.TROZO)); assert.equal(l.join(' ').replace(/\s+/g, ' '), largo.trim(), 'no se pierde ni una palabra'); assert.ok(l.slice(0, -1).every(x => /\.$/.test(x)), 'no corta frases');
  assert.equal(P.partir('a'.repeat(5000)).join('').length, 5000);
  const F = [{ id: 'contraloria', nombre: 'Contraloría', url: 'https://www.contraloria.cl/' }, { id: 'datos', nombre: 'Datos abiertos del Estado', url: 'https://datos.gob.cl/' }];
  assert.equal(P.nombreDe('https://www.contraloria.cl/documento/1', F), 'Contraloría'); assert.equal(P.nombreDe('https://snifa.sma.gob.cl/x', F), 'Superintendencia del Medio Ambiente'); assert.equal(P.nombreDe('https://malcontraloria.cl/x', F), 'malcontraloria.cl'); assert.equal(P.nombreDe('contraloria', F), '');
  assert.deepEqual(P.separar('Miren esto https://www.bcn.cl/ley?id=1.'), { url: 'https://www.bcn.cl/ley?id=1', texto: 'Miren esto .' });
  const [a] = P.aHechos({ tx: '"La multa fue de 500 UTA"', modo: 'cita', url: '', ref: 'rol C-12-2024', fe: '' }, F, 'Poder Judicial'); assert.deepEqual(a, { texto: '«La multa fue de 500 UTA»', url: '', fuente: 'Poder Judicial, rol C-12-2024', fecha: null });
});
test('insignias de Clío: premian el rigor, y no se guarda lo que la persona escribió', () => {
  const L = require(S + 'logros.js'), I = require(path.join(raiz, 'logodemocracy-api/src/services/rf/insignias.js')), ev = (d, o) => ({ kind: 'clio_revision', createdAt: `2026-12-${d}T10:00:00Z`, observation: o });
  const b = { pregunta: C.r1.pregunta, caso: C.r1.caso, veo: C.r1.veo, hilo: C.r1.hilo, huecos: [] }, uno = L._deRapida(b, { avisos: 1, revisado: true }), dos = L._deRapida({ ...b, veo: 'Anglo American descargó solución tratada en el Mapocho.' }, { avisos: 0, revisado: true });
  assert.doesNotMatch(JSON.stringify(uno), /mapocho|anglo|[áa]cida/i); assert.ok(uno.duda); assert.ok(uno.version); assert.equal(uno.oficiales, 3);
  const g = I.calcular([ev(28, uno), ev(29, dos)]); assert.equal(g['clio-fuente-dura'], '2026-12-28'); assert.equal(g['clio-cambie'], '2026-12-29'); assert.equal(g['clio-completa'], '2026-12-29', 'con un aviso pendiente no está completo');
  assert.equal(I.calcular([ev(28, uno), ev(29, { ...dos, veo: uno.veo })])['clio-cambie'], undefined, 'si no cambió la conclusión, no'); assert.equal(I.calcular([ev(28, uno), ev(29, { ...dos, revisado: false })])['clio-cambie'], undefined, 'si nadie pudo revisarla, tampoco');
  const n = { _id: 'x', conclusion: 'Falta saber quién avisó primero de la descarga.', guia: { preguntas: [{ id: 'q1' }, { id: 'q2' }] }, notas: [{ capa: 'HECHO', url: 'https://www.contraloria.cl/1', pregunta_id: 'q1', postura: 'contra' }, { capa: 'HECHO', url: null, pregunta_id: 'q2' }] }, f = L._deFondo(n, { avisos: 0, revisado: true }); assert.deepEqual([f.piezas, f.oficiales, f.version, f.huecos, f.duda], [1, 1, true, 1, true], 'lo que está por respaldar no cuenta');
});
test('el Rey Filósofo recibe la conclusión y los avisos, y no los documentos propios', () => {
  const m = fs.readFileSync(path.join(raiz, 'assets/js/clio-material.js'), 'utf8'), k = fs.readFileSync(path.join(raiz, 'logodemocracy-api/src/services/rf/RFResponseGenerator.js'), 'utf8');
  assert.match(m, /Lo que concluye: /); assert.match(m, /Luces que Clío puso a cada frase/); assert.match(m, /filter\(function \(n\) \{ return n\.origen !== 'documento'; \}\)/); assert.match(k, /No escribas la conclusión completa por ella/);
});
test('las dos personas que investigan a fondo pueden usar la pantalla sin navegador', () => {
  // El ensayo del instalador se cayó aquí: el cuadro de pegar no existe fuera de la página.
  const t = fs.readFileSync(path.join(raiz, 'tools/clio/punta-a-punta.js'), 'utf8'); assert.match(t, /global\.window\.ClioPegar = /);
});

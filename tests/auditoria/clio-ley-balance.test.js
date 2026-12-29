'use strict';
// Lo que salió al evaluar el boletín 13055-08 y el examen del 29 de diciembre de 2026.
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path'), fs = require('fs');
const raiz = path.join(__dirname, '../..'), S = path.join(raiz, 'logodemocracy-api/src/services/clio/'), leer = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const L = require(S + 'leyes.js'), V = require(S + 'periodista.js'), D = require(S + 'dinero.js'), T = require(S + 'datosTema.js'), H = require(S + 'hallazgo.js'), N = require(path.join(raiz, 'assets/js/clio-entrevista.js')), P = require(path.join(raiz, 'assets/js/clio-periodista.js'));
const hoy = n => new Date(Date.parse('2026-12-29T12:00:00Z') - (n || 0) * 864e5).toISOString().slice(0, 10);
test('de un proyecto que no avanzó se encuentran los que sí, y nunca se dice que uno reemplazó al otro', () => {
  const r = L.hermanas('13055-08'), y = r.hermanas.find(h => h.boletin === '13017-08'); assert.ok(y, 'falta el proyecto que terminó como Ley 21.185'); assert.equal(y.dias, -3); assert.ok(y.votado); assert.ok(r.tema.some(x => /energ|el[eé]ctric/.test(x)));
  assert.equal(L.hermanas('99999-99').conocido, false); assert.ok(L.hermanas('15000-12').hermanas.every(h => Math.abs(h.dias) < 2201 || h.titulo));
});
async function ley(sen) {
  const pedidos = [], api = async (r, o) => {
    const b = o && o.body || {}; pedidos.push(r + (b.tipo ? ':' + b.tipo + ':' + b.caso : ''));
    if (/periodista\/ley/.test(r)) return L.hermanas('13055-08'); if (/expediente\/13017/.test(r)) return { ficha: { ley: '21185', fecha_publicacion: '2019-11-02' } }; if (/expediente/.test(r)) return { meta: { estado_fuentes: { bcn: 'sin_registros' } }, ficha: { camara_origen: 'Cámara de Diputados' }, hitos: [{ fecha: '2019-10-28', titulo: 'Ingreso del proyecto', origen: 'Cámara', fuente: { humano: 'https://www.camara.cl/x?prmID=13602' } }], votaciones: [] };
    if (/votaciones/.test(r)) { if (!sen) throw new Error('caída'); return { url: 'https://datos.bcn.cl/x', votaciones: [] }; }
    if (/lobby/.test(r)) return { temas: { audiencias: [{ id: 'a', fecha: '2019-06-10', autoridad: 'Ana Paz: Diputado: CAMARA DE DIPUTADOS', representados: 'Grupo Solar', materia: 'Efectos de eliminar el precio estabilizado de la energía' }, { id: 'b', fecha: '2019-10-15', autoridad: 'Luis Vera: Otro: SERVICIO DE SALUD MAULE', representados: 'Limpieza SpA', materia: 'Costo promedio, precio y energía de los equipos' }] } };
    if (/buscar/.test(r)) return { docs: b.tipo === 'prensa' ? [['Vehículos eléctricos: la ley que viene', 'La ley de vehículos eléctricos avanza en el Senado y promete cambiar el transporte.'], ['Senado debate el precio de la energía para clientes regulados', 'El proyecto de ley sobre el precio de la energía divide al Senado y a las distribuidoras.']].map((t, n) => ({ titulo: t[0], frase: t[1], texto: t[1], url: 'https://a.cl/' + n, medio: 'a' + n + '.cl', clase: 'prensa', fecha: '2019-11-0' + (n + 1), confirmada: true, orden: n })) : [] };
    if (b.paso === 'entender') return { ficha: { temas: ['costo'] } }; if (b.paso === 'clasificar') return { grupos: Object.fromEntries(b.candidatas.map(e => [e.id, 'lados'])) }; throw new Error(r);
  };
  const E = await P.investigar({ api, pregunta: 'la cuenta de la luz', caso: { nombre: 'x', empresas: [] }, hoy, puzzle: 'ley', ley: { boletin: '13055-08', titulo: L.hermanas('13055-08').titulo } }).listo; return { E, pedidos, q: k => E.grupos[k].fichas.map(i => E.eventos.find(e => e.id === i)) };
}
test('una ley sin votaciones se explica, trae la que sí avanzó, reuniones del tema y noticias que hablan de ella', async () => {
  const { E, q, pedidos } = await ley(true); assert.ok(E.rumbo.quieto); assert.match(E.sinVotos, /no llegó a votarse/); assert.ok(q('camino').some(e => /13017-08, terminó como la Ley 21185/.test(e.que)));
  assert.deepEqual(q('reuniones').map(e => e.medio), ['Registro de lobby']); assert.match(q('reuniones')[0].dice, /no nombra este proyecto/); assert.deepEqual(q('lados').map(e => /Senado debate/.test(e.que)), [true]);
  assert.ok(pedidos.some(p => /:prensa:.*energ/i.test(p) && !/Modifica/.test(p)), 'la prensa se busca por el tema, no por el título legal');
  assert.match((await ley(false)).E.sinVotos, /no respondió/);
});
test('el enlace a la Cámara lleva el número interno, sin el cual la página sale en blanco', () => { assert.match(leer('logodemocracy-api/src/services/clio/fuentesVivas.js'), /'prmID=' \+ id/); assert.match(leer('assets/js/clio-periodista.js'), /'Biblioteca del Congreso' : 'Senado'/); });
test('«el próximo 1 de septiembre», escrito en agosto, no es una fecha pasada', () => {
  assert.deepEqual(N.fechas('El plan comenzará a implementarse el próximo 1 de septiembre en todo el país.', '2026-08-18'), []);
  assert.equal(N.fechas('El derrame ocurrió el 25 de noviembre en la faena.', '2026-12-18')[0].f, '2026-11-25'); assert.equal(N.fechas('El derrame ocurrió el 20 de diciembre en la faena.', '2026-01-18')[0].f, '2025-12-20');
});
test('si se pregunta por una comuna, una noticia de otra no entra', () => {
  assert.equal(V._comunaDe('los campamentos en Viña del Mar'), 'Viña del Mar'); assert.ok(V._otroLugar('Campamento Placilla de San Antonio: vamos a defenderlo', 'Son miles de familias de San Antonio.', 'Viña del Mar'));
  assert.ok(!V._otroLugar('201 familias de Viña del Mar reciben títulos', '', 'Viña del Mar')); assert.ok(!V._otroLugar('Aumentan los campamentos en el país', '', 'Viña del Mar')); assert.ok(!V._otroLugar('Valparaíso y su región', 'En Viña del Mar hay 105. Viña del Mar es la que más tiene.', 'Viña del Mar'));
});
test('la cifra de campamentos llega aunque el Ministerio no responda, y dice que es copia', async () => {
  const f = global.fetch; global.fetch = async () => { throw new Error('caído'); }; try { const r = await T.datos({ datos: ['campamentos'], lugar: 'Viña del Mar' }, { hoy: '2026-12-29' }); assert.match(r.datos[0].que, /105 campamentos vigentes en Viña del Mar/); assert.match(r.datos[0].cita, /Copia del 29-12-2026/); } finally { global.fetch = f; }
});
test('Cenabast compra: se muestra a quién le paga', async () => {
  const f = V._leerEntender({ empresa: 'Cenabast', organismo: '', temas: ['salud'] }, [{ titulo: 'Cenabast compra', texto: 'Cenabast compra remedios', medio: 'a.cl' }], 'la compra de medicamentos de Cenabast', 'dinero'); assert.equal(f.empresa, ''); assert.equal(f.organismo, 'Cenabast');
  const r = await D.dinero({ empresas: ['Cenabast'] }, { indice: async () => ({ anio: 2099, copiado: '2026-12-29', l: [] }), deOrganismo: async n => ({ nombre: 'CENTRAL NACIONAL DE ABASTECIMIENTO', n, proveedores: [{ nombre: 'X', total: 1 }] }) }); assert.deepEqual(r.sin, []); assert.equal(r.organismo.n, 'Cenabast');
});
test('nadie genérico queda señalado, y un dictamen no es la respuesta de la parte señalada', () => {
  assert.deepEqual(H._empresas(['Caja de compensación', 'Anglo American'], 'Caja de compensación y Anglo American', []), ['Anglo American']);
  const e = (id, que, clase, medio) => ({ id, que, cita: que, clase, medio, ini: '2026-12-14' }), g = [{ id: 'responde', pregunta: 'x' }];
  const l = [e('E1', 'Dictamen: Cenabast, contrato, compra pública', 'oficial', 'Contraloría'), e('E2', 'Anglo American suma un frente penal: Fiscalía abre investigación', 'prensa', 'a.cl'), e('E3', 'Anglo American admite que no logra contener la descarga', 'prensa', 'a.cl')];
  assert.deepEqual(Object.keys(V._leerClasificar({ grupos: { E1: 'responde', E2: 'responde', E3: 'responde' } }, l, g, ['Anglo American', 'Cenabast']).grupos), ['E3']);
});
test('el balance y los ganchos no agregan cifras, nombres, culpas ni exageraciones', () => {
  const h = [{ id: 'E1', que: 'El Senado aprobó el proyecto', cita: 'El Senado aprobó el proyecto por 39 votos a favor.', medio: 'Biblioteca del Congreso', ini: '2019-10-29', fin: '2019-10-29', quien: '', clase: 'registro' }];
  const b = V._leerBalance({ resumen: 'Reuniste una pieza oficial sobre la votación del Senado. Muestra qué se aprobó, pero no prueba por qué.', fortalezas: [{ texto: 'Tu punto de partida es un registro oficial que cualquiera puede abrir.', pieza: 'E1' }], debilidades: [{ texto: 'No sabes que 77 empresas pagaron por esta ley.', pieza: '' }], riesgos: [{ texto: 'La empresa Enel es culpable y lo ocultó a sabiendas.', pieza: '' }] }, h, 'Creo que hubo lobby', 'la cuenta de la luz');
  assert.ok(b.resumen); assert.equal(b.fortalezas[0].ficha, 'E1'); assert.deepEqual([b.debilidades, b.riesgos], [[], []]);
  const d = g => V._leerDestacar({ destacados: [{ pieza: 'E1', gancho: g, porque: 'Afecta la cuenta de todos los meses.' }] }, h, 'la cuenta de la luz').destacados[0];
  assert.equal(d('El Senado aprobó el proyecto con 39 votos').literal, false); for (const x of ['¡Escándalo! El Senado aprobó el proyecto', 'El Senado aprobó el proyecto con 88 votos', 'Enel logró que el Senado aprobara el proyecto']) assert.equal(d(x).literal, true, x);
});
test('todo lo que se crea para redes lleva el logo', () => {
  const l = leer('assets/js/clio-lamina.js'), h = leer('assets/js/clio-historia.js'); assert.match(l, /ponLogo\(g, M/); assert.match(h, /LDLamina\.ponLogo/); for (const f of ['assets/marca/logo-recorte.webp', 'public/assets/marca/logo-recorte.webp']) assert.ok(fs.statSync(path.join(raiz, f)).size > 5000);
  const c = leer('assets/js/clio-fichas.js'); assert.match(c, /peObjF/); assert.doesNotMatch(c, /pe-guiap/); for (const x of ['clio-lamina', 'clio-historia', 'clio-cruces']) assert.equal(leer('public/assets/js/' + x + '.js'), leer('assets/js/' + x + '.js'));
});

// Clío · El Taller: la persona propone, el programa comprueba, la IA ordena y otra persona decide. Con las rutas de verdad y una base en memoria. Sin red ni IA.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { cargar } = require('./_dobles'), leer = p => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');
const { E, Sug, Fte, T, rutas, pide, ANA, BETO, JEFA } = require('./_taller'), UI = require('../../assets/js/clio-taller');
const pieza = { pais: 'PE', tipo: 'pieza', motivo: 'ajeno', texto: 'Habla de otra ciudad. Escríbeme a ana@correo.pe', pieza: { titulo: 'Ley de transporte', url: 'https://www.congreso.gob.pe/x', medio: 'Congreso', fecha: '2025-10-20' }, contexto: { pregunta: 'la extorsión a los transportistas', mostro: ['Una', 'Dos'], descarto: [{ t: 'Tres', r: 'lugar' }] } };
const sitio = { pais: 'PE', tipo: 'sitio', texto: 'Es de una universidad pública y publica sus datos completos.', sitio: { sitio: 'https://www.observatorio-x.edu.pe/inicio', nombre: 'Observatorio X', clase: 'estudio' } };

test('sin cuenta no se puede sugerir, y quien no revisa no entra a la bandeja', async () => {
  assert.equal((await pide('post /taller', null, { body: pieza })).codigo, 401); assert.equal(Sug.l.length, 0);
  for (const r of Object.keys(rutas).filter(x => /taller\/bandeja/.test(x))) { assert.equal((await pide(r, ANA, { params: { n: 1 } })).codigo, 403, r); assert.equal((await pide(r, null, { params: { n: 1 } })).codigo, 401, r); }
});
test('una sugerencia queda con su número, sin correos, y con su primer paso escrito', async () => {
  const r = await pide('post /taller', ANA, { body: pieza }); assert.deepEqual([r.codigo, r.cuerpo], [201, { n: 1 }]); const s = Sug.l[0];
  assert.match(s.texto, /\[correo\]/); assert.equal(s.pasos[0].que, 'llega'); assert.equal(s.estado, 'pendiente'); assert.equal(s.contexto.descarto[0].r, 'lugar');
  for (const body of [{}, { ...pieza, pais: 'XX' }, { ...pieza, pieza: { titulo: 'x', url: 'javascript:alert(1)' } }, { ...pieza, motivo: 'otro', texto: 'mal' }, { pais: 'PE', tipo: 'pagina', enlace: 'nada', texto: 'Debía aparecer aquí' }, { ...sitio, texto: 'sirve' }, { ...sitio, sitio: { ...sitio.sitio, clase: 'prensa' } }, { ...sitio, sitio: { ...sitio.sitio, sitio: 'facebook.com/x' } }]) assert.equal((await pide('post /taller', ANA, { body })).codigo, 400, JSON.stringify(body));
  assert.equal(Sug.l.length, 1);
});
test('los antecedentes: hechos del programa, y la IA ordena sin recomendar', async () => {
  E.pagina = async () => ({ titulo: 'Ley contra la extorsión en el transporte', fecha: '2025-10-21', parrafos: ['extorsión a transportistas'] }); E.pedidos = [];
  E.ia = { resumen: 'Pide revisar una ley que, según la persona, trata de otra ciudad.', cambiaria: 'Las piezas de Perú.', traduccion: '', preguntas: ['¿A qué lugar se aplica esta ley?'], parecidas: [1, 99] };
  const s = (await pide('post /taller/bandeja/:n/preparar', JEFA, { params: { n: 1 } })).cuerpo, t = s.comprobado.l.map(x => x.que).join(' | ');
  assert.match(t, /La página existe y respondió/); assert.match(t, /organismo público/); assert.match(t, /Fecha en la página: 2025-10-21\. Fecha que mostró Clío: 2025-10-20/); assert.equal(s.comprobado.l.find(x => /Fecha/.test(x.que)).ok, false); assert.equal(s.ia.preguntas.length, 1); assert.deepEqual(s.comprobado.parecidas, []);
  assert.match(E.pedidos[0].mensajes[0].content, /No decides ni recomiendas/); assert.ok(!JSON.stringify(E.pedidos).includes(ANA._id)); assert.ok(!JSON.stringify(s).includes(ANA._id), 'quien revisa no ve la cuenta');
  for (const resumen of ['Recomiendo aceptarla porque sirve mucho.', 'La persona tiene razón en lo que dice aquí.', 'Conviene sumar esta fuente cuanto antes.', 'corto']) assert.equal(T._leerCarpeta({ ...E.ia, resumen }, []), null, resumen);
  E.ia = null; const f = (await pide('post /taller/bandeja/:n/preparar', JEFA, { params: { n: 1 } })).cuerpo; assert.match(f.fallo, /La IA no pudo/); assert.ok(f.comprobado.l.length, 'sin IA se ve igual');
});
test('«necesito saber más» vuelve a la persona, que responde, y todo queda escrito', async () => {
  const rev = Sug.l[0].rev; assert.equal((await pide('post /taller/bandeja/:n/decidir', JEFA, { params: { n: 1 }, body: { decision: 'saber', porque: '¿Qué ciudad es?', rev } })).codigo, 200);
  let m = (await pide('get /taller/mias', ANA)).cuerpo[0]; assert.equal(m.pregunta, '¿Qué ciudad es?'); assert.equal(m.nueva, true); assert.equal((await pide('get /taller/mias', BETO)).cuerpo.length, 0); assert.ok(!JSON.stringify(m).includes('Marta'));
  assert.equal((await pide('post /taller/mias/:n/responder', BETO, { params: { n: 1 }, body: { texto: 'Me meto donde no debo' } })).codigo, 404);
  assert.equal((await pide('post /taller/mias/:n/responder', ANA, { params: { n: 1 }, body: { texto: 'Es Arequipa, no Lima' } })).codigo, 200); assert.equal(Sug.l[0].estado, 'pendiente'); assert.deepEqual((await pide('get /taller/publicas', null)).cuerpo.l, [], 'lo pendiente no se publica');
});
test('se decide con una razón; lo que vio quien decidió queda guardado, y en público no sale ningún nombre', async () => {
  const dec = body => pide('post /taller/bandeja/:n/decidir', JEFA, { params: { n: 1 }, body: { rev: Sug.l[0].rev, ...body } });
  assert.equal((await dec({ decision: 'si', porque: 'sí' })).codigo, 400); assert.equal((await dec({ decision: 'borrar', porque: 'Una razón larga' })).codigo, 400); assert.equal((await dec({ decision: 'si', porque: 'La ley es de Arequipa.', rev: 0 })).codigo, 409, 'otra persona la cambió antes');
  assert.equal((await dec({ decision: 'si', porque: 'La ley es solo de Arequipa.' })).codigo, 200); const s = Sug.l[0], p = s.pasos.at(-1); assert.equal(p.quien, 'Marta Revisora'); assert.ok(p.visto.comprobado.l.length); assert.equal(s.tarea, 'por_hacer'); assert.equal(Fte.l.length, 0);
  const r = (await pide('get /taller/publicas', null, { query: { pais: 'PE' } })).cuerpo, t = JSON.stringify(r); assert.equal(r.l.length, 1); assert.equal(r.cuentas.PE.pertinente, 1); for (const x of ['Ana', 'Marta', ANA._id, JEFA._id, 'la extorsión a los transportistas', 'Arequipa, no Lima']) assert.ok(!t.includes(x), x);
  assert.equal((await pide('post /taller/bandeja/:n/hecha', JEFA, { params: { n: 1 }, body: { texto: 'Clío ahora mira el lugar de la ley.', version: 53 } })).codigo, 200); assert.equal((await pide('get /taller/publicas', null)).cuerpo.l[0].resultado.version, 53);
  assert.deepEqual(s.pasos.map(x => x.que), ['llega', 'prepara', 'prepara', 'decision', 'responde', 'decision', 'hecha']);
});
test('cambiar una decisión agrega otra línea, y un texto con insultos se retiene diciendo por qué', async () => {
  const antes = Sug.l[0].pasos.length; await pide('post /taller/bandeja/:n/decidir', JEFA, { params: { n: 1 }, body: { rev: Sug.l[0].rev, decision: 'no', porque: 'Revisamos de nuevo: es nacional.', retener: true, retener_porque: 'Nombra a una persona' } });
  assert.equal(Sug.l[0].pasos.length, antes + 1); const x = (await pide('get /taller/publicas', null)).cuerpo.l[0]; assert.deepEqual(x.decisiones.map(d => d.estado), ['pertinente', 'no_pertinente']); assert.equal(x.retenido, 'Nombra a una persona'); assert.equal(x.texto + x.ia + x.frase, ''); assert.equal(x.pieza, null); assert.match((await pide('get /taller/mias', ANA)).cuerpo[0].texto, /otra ciudad/, 'quien la envió sí la ve');
});
test('una fuente aceptada se suma al instante para todos, y si se cambia la decisión, sale', async () => {
  const Mias = cargar('logodemocracy-api/src/services/clio/mias.js'); Mias.olvidar(); const save = o => { o.save = async () => o; return o; }, crea = Fte.create; Fte.create = async o => save(await crea(o));
  const r = await pide('post /taller', BETO, { body: sitio }); assert.equal(r.codigo, 201, JSON.stringify(r.cuerpo)); const n = r.cuerpo.n, s = Sug.l.find(x => x.n === n); assert.equal(Fte.l[0].propuesta.estado, 'pendiente'); assert.equal((await Mias.comunes('PE', Fte)).length, 0); assert.equal((await pide('post /taller', BETO, { body: sitio })).codigo, 409);
  const dec = (decision, clase) => pide('post /taller/bandeja/:n/decidir', JEFA, { params: { n }, body: { decision, clase, porque: 'Tiene responsables y publica sus datos.', rev: s.rev } });
  await dec('si', 'ong'); assert.deepEqual((await Mias.comunes('PE', Fte)).map(x => [x.dominio, x.clase]), [['observatorio-x.edu.pe', 'ong']]); assert.equal(s.tarea, ''); assert.match(s.resultado.texto, /ya busca/);
  await dec('no'); assert.equal((await Mias.comunes('PE', Fte)).length, 0);
});
test('las propuestas de antes entran una sola vez, con su número', async () => {
  Fte.l.push({ _id: '9', userId: ANA._id, pais: 'CO', dominio: 'dato-y.edu.co', nombre: 'Dato Y', clase: 'estudio', propuesta: { estado: 'pendiente', porque: 'Centro de estudios con nombre y método.', fecha: '2026-12-30' } });
  const a = (await pide('get /taller/bandeja', JEFA)).cuerpo, b = (await pide('get /taller/bandeja', JEFA)).cuerpo; assert.equal(a.l.filter(x => x.pais === 'CO').length, 1); assert.equal(b.l.length, a.l.length); assert.equal(a.cuantas.pendientes, a.l.length);
});
test('las parecidas se juntan por el sitio o por las palabras, nunca entre países', () => {
  const s = (n, pais, url, texto) => ({ n, pais, pieza: { url, titulo: '' }, texto }), l = [s(1, 'PE', 'https://a.gob.pe/1', 'x'), s(2, 'PE', 'https://www.a.gob.pe/2', 'y'), s(3, 'CO', 'https://a.gob.pe/1', 'x'), s(4, 'PE', 'https://b.pe', 'z')]; assert.deepEqual(T.parecidas(l[0], l), [2]);
});
test('la pantalla: cada razón y cada motivo tiene su texto, y lo escrito por otros no se ejecuta', () => {
  const srv = leer('logodemocracy-api/src/services/clio/periodista.js'), usadas = new Set([...srv.matchAll(/anota\((?:a|d), '([a-z]+)'\)/g)].map(m => m[1])); assert.ok(usadas.size >= 6); for (const x of usadas) assert.ok(UI.RAZONES[x], x);
  const mala = '<img src=x onerror=alert(1)>', h = UI.tarjeta({ n: 1, pais: 'PE', tipo: 'pieza', motivo: 'ajeno', estado: 'pertinente', texto: mala, pieza: { titulo: mala, url: 'javascript:alert(1)' }, decisiones: [{ estado: 'pertinente', porque: mala, dia: '2027-01-02' }], comprobado: [{ ok: null, que: 'Título de la página hoy: ' + mala }], ia: mala }, { nombre: () => mala, fecha: () => '' }) + UI.como([{ tipo: 'base', q: mala, sitios: [mala], trajo: [{ t: mala, u: 'https://x.cl' }], fuera: [{ t: mala, u: 'javascript:1', r: 'lugar' }] }], [mala], { carril: (k, l) => l.join('') });
  assert.ok(!/<img/.test(h)); assert.ok(!/href="javascript/.test(h)); assert.match(h, /Parece ser de otro lugar/); assert.match(h, /Lo decidió una persona del equipo/);
  const html = leer('pages/clio.html'); assert.ok(html.indexOf('clio-taller.js') < html.indexOf('clio-opinion.js')); assert.ok(!/<input[^>]*name="(nombre|correo)"/.test(leer('assets/js/clio-taller.js')));
});
test('Clío dice qué dejó fuera en cada búsqueda y por qué', async () => {
  const Pe = cargar('logodemocracy-api/src/services/clio/periodista.js'), Pais = cargar('logodemocracy-api/src/services/clio/pais.js'), antes = global.fetch, clave = process.env.TAVILY_API_KEY; process.env.TAVILY_API_KEY = 'x'; E.pagina = async () => { throw new Error('sin red'); };
  const bueno = 'La contaminación del Riachuelo superó el límite en cuatro de los seis puntos medidos entre octubre y noviembre de 2026, según las muestras del organismo.', otra = 'El club celebró su aniversario con una fiesta en la sede y entregó premios a los socios más antiguos del barrio durante la tarde.';
  global.fetch = async () => ({ ok: true, status: 200, json: async () => ({ results: [['https://www.lanacion.com.ar/a', 'La contaminación del Riachuelo superó el límite', bueno], ['https://www.lanacion.com.ar/b', 'El club celebró su aniversario en la sede', otra], ['https://sitio-que-nadie-conoce.biz/c', 'Otra cosa sobre el Riachuelo', bueno]].map(([url, title, t]) => ({ url, title, published_date: '2026-12-10', content: t, raw_content: t })) }) });
  try { const r = await Pais.en('AR', () => Pe.buscar({ tipo: 'pedido', pedido: 'descargas', pregunta: 'la contaminación del Riachuelo', puzzle: 'control' }, { hoy: '2026-12-31' })), m = Object.fromEntries(r.descartadas.map(x => [x.u.slice(-1), x.r]));
    assert.deepEqual(r.docs.map(d => d.url.slice(-1)), ['a']); assert.equal(m.b, 'pasada'); assert.equal(m.c, 'desconocida'); assert.ok(!('a' in m)); } finally { global.fetch = antes; process.env.TAVILY_API_KEY = clave || ''; if (!clave) delete process.env.TAVILY_API_KEY; }
});

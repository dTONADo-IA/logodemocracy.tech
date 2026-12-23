// Pruebas de Clío: una por cada hallazgo de las auditorías independientes (ChatGPT y Gemini, dic 2026)
// y por las reglas de integridad. Sin red ni base de datos: las fuentes externas se simulan.
// Correr: npm run test:clio
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const S = p => path.join(__dirname, '../../src/services/clio', p);
// El asistente descuenta del presupuesto diario de IA: aquí la base de datos se simula.
const usosIA = [];
{
  const ruta = require.resolve('../../../modules/database.js');
  const doc = { reservedUsd: 0, releases: 0 };
  const col = { findOne: async () => ({ ...doc }), updateOne: async (f, u) => { if (!u.$inc) return { modifiedCount: 0 }; for (const [k, v] of Object.entries(u.$inc)) doc[k] += v; return { modifiedCount: 1 }; } };
  require.cache[ruta] = { id: ruta, filename: ruta, loaded: true, exports: { connect: async () => ({ collection: () => col }), saveAIUsage: async r => { usosIA.push(r); }, getDailyAIUsage: async () => ({ totalCostUsd: 0 }) } };
}
const F = require(S('fuentesVivas.js'));
const bcn = require(S('bcn.js'));
const { buscarTema } = require(S('buscador.js'));
const { PROHIBIDAS } = require(S('rigor.js'));

const fetchOriginal = global.fetch;
const conFetch = async (falso, fn) => { global.fetch = falso; try { return await fn(); } finally { global.fetch = fetchOriginal; } };
const resp = (status, cuerpo, headers = {}) => ({ ok: status >= 200 && status < 300, status, headers: { get: k => headers[k.toLowerCase()] || null },
  text: async () => typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo), json: async () => cuerpo, arrayBuffer: async () => Buffer.from(typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)) });

test('fechas: rechaza fechas imposibles y acepta las válidas', () => {
  assert.equal(F.fechaISO('31/02/2014'), null);
  assert.equal(F.fechaISO('29/02/2023'), null);
  assert.equal(F.fechaISO('29/02/2024'), '2024-02-29');
  assert.equal(F.fechaISO('22/01/2014'), '2014-01-22');
});

test('boletines: el número identifica el proyecto; el sufijo, si está, debe coincidir', () => {
  assert.equal(F.mismoBoletin('7543-12', '7543-12'), true);
  assert.equal(F.mismoBoletin('7543-11', '7543-12'), false);
  assert.equal(F.mismoBoletin('7544-12', '7543-12'), false);
});

test('XML: etiquetas anidadas con el mismo nombre no cortan el bloque (auditoría ChatGPT, A7)', () => {
  assert.deepEqual(F._xml.bloques('<a>uno<a>dos</a></a><a>tres</a>', 'a'), ['uno<a>dos</a>', 'tres']);
  assert.deepEqual(F._xml.bloques('<x:Voto id="1"><Opcion>Si</Opcion></x:Voto>', 'Voto'), ['<Opcion>Si</Opcion>']);
});

test('Senado: un XML cortado sin trámites conserva el título y queda marcado incompleto (A8)', () => {
  const r = F.leerSenadoPegado('<proyectos><proyecto><descripcion><boletin>7543-12</boletin><titulo>Reforma el Código de Aguas</titulo></descripcion><tramitacion><tram');
  assert.equal(r.formato, 'xml');
  assert.equal(r.incompleto, true);
  assert.equal(r.titulo, 'Reforma el Código de Aguas');
  assert.equal(r.tramites.length, 0);
});

const H = (id, fecha, titulo, etapa = 'Primer trámite') => ({ id, fecha, titulo, etapa });
const hitos = [H('H-1', '2014-01-22', 'Ingreso'), H('H-2', '2017-08-09', 'Discusión general', 'Segundo trámite')];

test('intervalos: sin BCN ni Senado no se calculan pausas; con cronología completa no se llaman «sin movimiento» (A1)', () => {
  const inc = F.calcularPatrones({ fecha_ingreso: '2014-01-22' }, [], hitos, { completa: false });
  assert.ok(!inc.some(p => p.id === 'P-PAUSA' || p.id === 'P-ETAPAS'));
  const op = F.calcularOpacidades({ fecha_ingreso: '2014-01-22' }, [], null, false);
  assert.ok(op.some(o => o.id === 'O-CRONOLOGIA'));
  const com = F.calcularPatrones({ fecha_ingreso: '2014-01-22' }, [], hitos, { completa: true });
  const p = com.find(x => x.id === 'P-PAUSA');
  assert.ok(p);
  assert.doesNotMatch(p.titulo + ' ' + p.valor, /sin movimiento|pausa/i);
  assert.match(p.detalle, /no significa que no hubo actividad/i);
});

test('cambio en el apoyo: solo entre votaciones de la misma cámara y el mismo alcance (A10)', () => {
  const v = (id, fecha, tipo, si, no) => ({ id, fecha, camara: 'Cámara', tipo, tema: '', si, no, abst: 0 });
  const distintas = F.calcularPatrones({}, [v('VC1', '2015-01-01', 'Votación en general', 50, 50), v('VC2', '2016-01-01', 'Artículo 5', 90, 10)], hitos, { completa: true });
  assert.ok(!distintas.some(p => p.id === 'P-APOYO'));
  const iguales = F.calcularPatrones({}, [v('VC1', '2015-01-01', 'Votación en general', 50, 50), v('VC3', '2016-01-01', 'Votación en general', 90, 10)], hitos, { completa: true });
  const ap = iguales.find(p => p.id === 'P-APOYO');
  assert.ok(ap);
  assert.deepEqual(ap.entradas, ['VC1', 'VC3']);
});

test('BCN: los valores vacíos («Nulo») no se muestran como título y las palabras se separan bien (A4)', () => {
  assert.equal(bcn._etiqueta('http://x#Nulo'), '');
  assert.equal(bcn._etiqueta('http://x#OficioDeLaCorteSupremaAComision'), 'Oficio de la Corte Suprema a comisión');
  assert.equal(bcn._etiqueta('http://x#OficioLeyAPresidenteDeLaRepublica'), 'Oficio ley a Presidente de la República');
});

test('BCN: reintenta cuando responde 429 y trae número y fecha de publicación de la ley (A2, A3)', async () => {
  let n = 0;
  const falso = async url => {
    n++;
    if (n === 1) return resp(429, 'demasiadas', { 'retry-after': '0' });
    return resp(200, { results: { bindings: [
      { t: { value: 't2' }, fecha: { value: '2012-01-10' }, td: { value: 'x#Informe' } },
      { t: { value: 't1' }, fecha: { value: '2011-03-17' }, td: { value: 'x#Nulo' }, tr: { value: 'x#DiscusionGeneral' } },
      { p: { value: 'http://datos.bcn.cl/ontologies/bcn-norms#leychileCode' }, o: { value: '1174443' } },
      { num: { value: '21435' }, pub: { value: '2022-04-06' }, prom: { value: '2022-03-25' } }] } });
  };
  const v = await conFetch(falso, () => bcn.proyectoBCN('99999-01'));
  assert.equal(n, 2, 'una sola consulta, más el reintento');
  assert.equal(v.tramites[0].descripcion, 'Discusión general');
  assert.deepEqual(v.norma, { numero: '21435', fecha_publicacion: '2022-04-06', fecha_promulgacion: '2022-03-25' });
});

test('votación: acepta el número de la Cámara y el identificador del expediente (A6)', async () => {
  const urls = [];
  const xml = '<?xml version="1.0" encoding="utf-8"?><Votacion><Votos><Voto><Diputado><Id>1</Id><Nombre>Ana</Nombre><ApellidoPaterno>Paz</ApellidoPaterno></Diputado><OpcionVoto>Afirmativo</OpcionVoto></Voto></Votos></Votacion>';
  await conFetch(async u => { urls.push(String(u)); return resp(200, xml, { 'content-type': 'text/xml; charset=utf-8' }); }, async () => {
    const a = await F.camaraVotacionDetalle('VC34987');
    const b = await F.camaraVotacionDetalle('34987');
    assert.equal(a.votos[0].voto, 'Si'); assert.equal(b.votos.length, 1);
  });
  assert.ok(urls.every(u => /prmVotacionID=34987$/.test(u)));
  await assert.rejects(() => F.camaraVotacionDetalle('abc'), /no válida/);
});

test('búsqueda: una pregunta larga usa solo las palabras del tema', () => {
  const pal = q => buscarTema(q).terminos.map(t => t.palabra);
  assert.deepEqual(pal('Me inquieta saber qué está pasando con el agua del río Mapocho, cuál es el nivel de su contaminación y quiénes son los responsables'), ['agua', 'rio', 'mapocho', 'contaminacion']);
  assert.deepEqual(buscarTema('Quiero entender por qué sube tanto la cuenta de la luz').resultados.map(r => r.boletin), buscarTema('la cuenta de la luz').resultados.map(r => r.boletin));
  // Si la pregunta no tiene otra cosa, se busca igual con lo que hay.
  assert.ok(pal('quiénes son los responsables').length > 0);
});

test('búsqueda: primero lo que coincide con todas las palabras y se explica lo que falta (A5)', () => {
  const r = buscarTema('humedales urbanos');
  assert.ok(r.resultados.length > 0);
  const primerParcial = r.resultados.findIndex(x => x.cobertura === 'parte');
  if (primerParcial >= 0) {
    assert.ok(r.resultados.slice(primerParcial).every(x => x.cobertura === 'parte'));
    assert.ok(r.resultados[primerParcial].faltan.length > 0);
  }
  assert.ok(r.resultados.some(x => x.boletin === '11256-12' && x.cobertura === 'todas'));
});

test('prensa: las noticias sin fecha de publicación van aparte (A11)', async () => {
  process.env.TAVILY_API_KEY = 'prueba';
  const prensa = require(S('prensa.js'));
  const falso = async () => resp(200, { results: [
    { title: 'Con fecha', url: 'https://www.latercera.com/a', content: 'x', published_date: '2018-01-10' },
    { title: 'Sin fecha', url: 'https://www.emol.com/b', content: 'y' }] });
  const r = await conFetch(falso, () => prensa.buscarPrensa({ terminos: ['agua'], fecha: '2018-01-20', dias: 45 }));
  assert.equal(r.articulos.length, 1); assert.equal(r.articulos[0].titulo, 'Con fecha');
  assert.equal(r.sin_fecha.length, 1);
  delete process.env.TAVILY_API_KEY;
});

test('asistente: si Groq se queda sin cupo, responde Gemini; y advierte si imputa conductas', async () => {
  process.env.GROQ_API_KEY = 'g'; process.env.GEMINI_API_KEY = 'm';
  const { conversar } = require(S('asistente.js'));
  const usados = [];
  const falso = async url => {
    usados.push(String(url));
    if (/groq/.test(url)) return resp(429, { error: 'cupo' });
    return resp(200, { choices: [{ message: { content: JSON.stringify({ respuesta: 'El ministro presionó a la comisión.' }) } }] });
  };
  const r = await conFetch(falso, () => conversar({ mensaje: 'hola', historial: [], contexto: { boletin: '7543-12', titulo: 'x' }, config: { herramientas: ['ficha'] } }));
  assert.ok(usados.some(u => /generativelanguage/.test(u)));
  assert.equal(usados.filter(u => /groq/.test(u)).length, 1);
  assert.match(r.respuesta, /no es un hecho comprobado/);
  assert.deepEqual(usosIA.map(u => [u.module, u.provider]), [['clio', 'gemini']]);
  assert.ok(PROHIBIDAS.test('presionó'));
  delete process.env.GROQ_API_KEY; delete process.env.GEMINI_API_KEY;
});

test('BCN: un oficio no se atribuye a la cámara que lo recibe (auditoría Gemini, 20 dic)', async () => {
  const falso = async url => {
    const q = decodeURIComponent(String(url));
    if (/tieneTramitacion/.test(q)) return resp(200, { results: { bindings: [
      { t: { value: 't1' }, fecha: { value: '2005-10-07' }, td: { value: 'x#Oficio' }, tr: { value: 'x#OficioDeLeyACamaraRevisora' }, ses: { value: 'http://datos.bcn.cl/recurso/cl/legislatura/353/camara-de-diputados/sesion/ordinaria/50' } },
      { t: { value: 't2' }, fecha: { value: '2005-11-02' }, td: { value: 'x#Informe' }, tr: { value: 'x#DiscusionGeneral' }, ses: { value: 'http://datos.bcn.cl/recurso/cl/legislatura/353/camara-de-diputados/sesion/ordinaria/60' } }] } });
    return resp(200, { results: { bindings: [] } });
  };
  const v = await conFetch(falso, () => bcn.proyectoBCN('99999-02'));
  const of = v.tramites.find(t => /Oficio/.test(t.descripcion));
  assert.equal(of.camara, ''); assert.equal(of.recibe, 'Cámara');
  const inf = v.tramites.find(t => /Informe/.test(t.descripcion));
  assert.equal(inf.camara, 'Cámara'); assert.equal(inf.recibe, null);
});

test('duración: si la BCN informa la publicación de la ley, la línea de tiempo la incluye y la duración llega hasta ella (Gemini, 20 dic)', () => {
  const hs = [{ id: 'H-1', fecha: '2017-05-01', titulo: 'Ingreso', etapa: 'Ingreso' }, { id: 'H-2', fecha: '2020-01-06', titulo: 'Oficio ley a Presidente', etapa: 'Finalización' },
    { id: 'H-3', fecha: '2020-01-23', titulo: 'Publicación de la Ley N° 21202 en el Diario Oficial', etapa: 'Promulgación y publicación' }];
  const p = F.calcularPatrones({ fecha_ingreso: '2017-05-01', fecha_publicacion: '2020-01-23' }, [], hs, { completa: true }).find(x => x.id === 'P-DURACION');
  assert.equal(p.titulo, 'Duración total');
  assert.deepEqual(p.entradas, ['H-1', 'H-3']);
});

/* ---------- Clío de punta a punta (22 dic 2026) ---------- */
const lobby = require(S('lobby.js'));
const prensa = require(S('prensa.js'));
const filaLobby = (id, f, extra = {}) => { const o = { r: 'https://x/registroaudiencia/' + id, f, p: 'Ana Pérez: Diputada', a: 'Luis Soto', e: 'Gremio X - S/I', o: 'Sobre &quot;aguas&quot;', ...extra }; return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }])); };

test('lobby: lo que escribe la persona no puede alterar la consulta y las tildes no importan', () => {
  const x = lobby._expresion(["x' } ; DROP \" código"]);
  assert.ok(!/[{};"]/.test(x));
  assert.match(x, /'codigo'/); assert.match(x, /'código'/);
  assert.equal(lobby._expresion(['de', '']), null);
});
test('lobby: entrega ficha oficial, limpia el registro, quita repetidas y busca por autoridad y por tema', async () => {
  const urls = [];
  const r = await conFetch(async u => { urls.push(decodeURIComponent(u)); return resp(200, { results: { bindings: [filaLobby('nr006ar1', '2016-11-07T10:00:00'), filaLobby('nr006ar1', '2016-11-07T10:00:00'), filaLobby("a'b", '2016-11-08')] } }); },
    () => lobby.buscarLobby({ personas: ['Ana Pérez'], temas: ['aguas'], fecha: '2016-11-22', dias: 45 }));
  assert.equal(urls.length, 2);
  assert.ok(urls.some(u => u.includes('c:datosPasivos ?x')) && urls.some(u => u.includes('c:observaciones ?x')));
  assert.equal(r.temas.audiencias.length, 1);
  const a = r.temas.audiencias[0];
  assert.equal(a.url, 'https://www.infolobby.cl/Ficha/Audiencia/nr006ar1');
  assert.equal(a.representados, 'Gremio X'); assert.equal(a.materia, 'Sobre "aguas"');
});
test('lobby: antes del registro avisa sin consultar; si una parte falla, la otra se muestra; si fallan todas, da error', async () => {
  const r = await conFetch(async () => { throw new Error('no debe consultar'); }, () => lobby.buscarLobby({ temas: ['aguas'], fecha: '2011-03-17', dias: 45 }));
  assert.equal(r.sin_registro, true);
  const p = await conFetch(async u => u.includes('datosPasivos%20%3Fx') ? resp(500, '') : resp(200, { results: { bindings: [] } }), () => lobby.buscarLobby({ personas: ['Ana'], temas: ['aguas'], fecha: '2016-11-22' }));
  assert.deepEqual([p.personas.error, p.temas.audiencias.length], [true, 0]);
  await conFetch(async () => resp(500, ''), () => assert.rejects(lobby.buscarLobby({ temas: ['aguas'], fecha: '2016-11-22' }), e => e.status === 502));
});
test('prensa: obtiene la fecha del enlace o de los metadatos del medio, en el día de Chile', () => {
  assert.equal(prensa._fechaDeEnlace('https://www.emol.com/noticias/2019/03/13/1/x.html'), '2019-03-13');
  assert.equal(prensa._fechaDeEnlace('https://x.cl/2019/02/31/a'), null);
  assert.equal(prensa._fechaDePagina('<meta property="article:published_time" content="2019-03-14T01:30:00Z"/>'), '2019-03-13');
  assert.equal(prensa._fechaDePagina('<script>{"datePublished":"2019-03-24"}</script>'), '2019-03-24');
  assert.equal(prensa._fechaDePagina('<p>13 de marzo de 2019</p>'), null);
});
test('prensa: solo abre medios de la lista, también al redirigir, y descarta lo publicado en otra fecha', async () => {
  assert.equal(prensa._hostPermitido('https://www.latercera.com/a'), true);
  for (const u of ['http://www.latercera.com/a', 'https://127.0.0.1/a', 'https://latercera.com.malo.io/a', 'https://latercera.com:8080/a']) assert.equal(prensa._hostPermitido(u), false, u);
  const antes = process.env.TAVILY_API_KEY; process.env.TAVILY_API_KEY = 'prueba';
  const abiertas = [];
  try {
    const r = await conFetch(async u => {
      u = String(u);
      if (u.includes('tavily')) return resp(200, { results: [['a', '/a'], ['b', '/b'], ['c', '/2018/01/01/c']].map(([t, p]) => ({ title: 'Noticia ' + t, url: 'https://www.latercera.com' + p, content: 'x' })) });
      abiertas.push(u);
      return u.endsWith('/a') ? resp(200, '<meta property="article:published_time" content="2019-03-20"/>') : resp(302, '', { location: 'https://169.254.169.254/x' });
    }, () => prensa.buscarPrensa({ terminos: ['prueba de fechas'], fecha: '2019-03-13', dias: 45 }));
    assert.deepEqual(r.articulos.map(a => [a.titulo, a.fecha, a.fecha_de]), [['Noticia a', '2019-03-20', 'pagina']]);
    assert.deepEqual([r.sin_fecha.length, r.fuera_de_periodo], [1, 1]);
    assert.ok(abiertas.every(u => u.startsWith('https://www.latercera.com/')), abiertas.join());
  } finally { if (antes === undefined) delete process.env.TAVILY_API_KEY; else process.env.TAVILY_API_KEY = antes; }
});
test('BCN: si se demora, lo intenta de nuevo', async () => {
  let n = 0;
  const v = await conFetch(async () => { if (++n === 1) throw Object.assign(new Error('lenta'), { name: 'AbortError' }); return resp(200, { results: { bindings: [] } }); }, () => bcn.proyectoBCN('9999-01').catch(e => e));
  assert.ok(n > 1); assert.ok(!(v instanceof Error), v && v.message);
});
test('BCN: si no responde, usa la copia incluida con su fecha; sin copia, informa la falla', async () => {
  const copia = require(S('data/bcn-copia.json')).proyectos, b = '7543-12';
  const caida = async () => resp(404, 'no');
  const v = await conFetch(caida, () => bcn.proyectoBCN(b));
  assert.equal(v.guardado, new Date(copia[b].t).toISOString());
  assert.ok(v.tramites.length > 10);
  await assert.rejects(conFetch(caida, () => bcn.proyectoBCN('99999-03')));
  for (const [k, c] of Object.entries(copia)) {
    assert.ok(!Number.isNaN(Date.parse(c.t)) && c.v.recurso.endsWith('/' + k) && c.v.tramites.length, k);
    assert.ok(c.v.tramites.every(t => /^\d{4}-\d{2}-\d{2}$/.test(t.fecha) && t.descripcion), k);
  }
});
test('BCN: si se corta la conexión, lo intenta de nuevo', async () => {
  let n = 0;
  await conFetch(async () => { if (++n === 1) throw new TypeError('fetch failed'); return resp(200, { results: { bindings: [] } }); }, () => bcn.proyectoBCN('9999-02'));
  assert.equal(n, 2);
});
const textos = require(S('textos'));
const akn = (ps, cuerpo = 'mainBody') => `<akomaNtoso><doc><meta><x>Artículo 9.- fuera</x></meta><${cuerpo} id="b">${ps.map(p => `<p>${p}</p>`).join('')}</${cuerpo}></doc></akomaNtoso>`;
const TRAM = [
  { fecha: '2020-01-02', descripcion: 'Mensaje · Ingreso proyecto de ley', doc: 'http://datos.bcn.cl/recurso/cl/documento/1' },
  { fecha: '2020-01-02', descripcion: 'Oficio · Ingreso proyecto de ley', doc: 'http://datos.bcn.cl/recurso/cl/documento/9' },
  { fecha: '2021-05-04', descripcion: 'Oficio · Oficio de ley consulta facultad de veto', doc: 'http://datos.bcn.cl/recurso/cl/documento/2' },
  { fecha: '2021-06-04', descripcion: 'Oficio · Oficio ley a Presidente de la República', doc: 'http://datos.bcn.cl/recurso/cl/documento/3' },
  { fecha: '2021-06-04', descripcion: 'Versión proyecto de ley · Oficio ley a Presidente de la República', doc: 'http://datos.bcn.cl/recurso/cl/documento/4' }];
test('textos: elige el ingreso y el último texto aprobado, y no la consulta de veto', () => {
  const c = textos.candidatos(TRAM), n = l => l.map(t => t.doc.split('/').pop());
  assert.deepEqual([n(c.inicial), n(c.final), c.es_ley], [['1'], ['4', '3'], true]);
  assert.equal(textos.candidatos(TRAM.slice(0, 3)).final.length, 0);
});
test('textos: separa el articulado de los fundamentos y de las firmas, en los dos formatos', () => {
  const ps = ['El artículo 19 importa.', 'PROYECTO DE LEY:', 'Artículo 1.- El agua es de todos &amp; todas.', 'Dios guarde a V.E.', 'Una persona'];
  assert.deepEqual(textos._articulado(textos._parrafos(akn(ps))), ['Artículo 1.- El agua es de todos & todas.']);
  assert.deepEqual(textos._parrafos('</meta><body><article><num>Artículo 2.-</num><content><p>Rige desde hoy.</p></content></article></body>'), ['Artículo 2.- Rige desde hoy.']);
  assert.deepEqual(textos._articulado(['Sin nada que comparar.']), []);
});
test('textos: distingue igual, modificado, nuevo y quitado; renumerar no es cambiar', () => {
  const c = textos._comparar(
    ['Artículo 1.- La biblioteca abre todos los días hábiles del año.', 'Artículo 2.- El director nombra a dos personas para la comisión.', 'Artículo 3.- Queda prohibido fumar dentro del recinto municipal.'],
    ['Artículo 1.- El director nombra a tres personas para la comisión.', 'Artículo 5.- La biblioteca abre todos los días hábiles del año.', 'Artículo 6.- Habrá un registro público con cada préstamo realizado.']);
  assert.deepEqual([c.iguales, c.modificados.length, c.nuevos.length, c.quitados.length], [1, 1, 1, 1]);
  assert.match(c.quitados[0], /fumar/); assert.match(c.nuevos[0], /registro/);
  assert.equal(c.palabras.final, c.palabras.iguales + c.palabras.modificadas + c.palabras.nuevas);
  const o = textos._comparar(['1) Agrégase el siguiente artículo 4 bis:'], ['20. Agrégase el siguiente artículo 56 bis:']);
  assert.deepEqual([o.modificados.length, o.nuevos.length], [0, 1]);
  const d = textos._diferencia('nombra a dos personas', 'nombra a tres personas');
  assert.deepEqual(d, [['=', 'nombra a'], ['-', 'dos'], ['+', 'tres'], ['=', 'personas']]);
});
test('textos: si un documento falla usa el otro de la misma fecha, y sin texto final lo dice', async () => {
  const pedidos = [];
  const v = await conFetch(async u => {
    const id = String(u).match(/(\d+)\.xml$/)[1]; pedidos.push(id);
    return id === '4' ? resp(500, 'error') : resp(200, akn(['PROYECTO DE LEY', 'Artículo 1.- Texto ' + (id === '1' ? 'inicial' : 'final') + ' del proyecto sobre el agua potable.']));
  }, () => textos.calcular(TRAM, { pausa: 0 }));
  assert.deepEqual(pedidos, ['1', '4', '3']);
  assert.ok(v.final.url.endsWith('/3')); assert.equal(v.totales.modificados, 1);
  await assert.rejects(textos.calcular(TRAM.slice(0, 1), { pausa: 0 }), e => e.status === 404);
});

test('búsqueda: entre coincidencias parciales gana lo que la persona escribió, y se dice qué palabra no está en ningún proyecto', () => {
  const r = buscarTema('río Mapocho contaminación calidad del agua');
  const lit = x => x.coincidencias.filter(c => c.palabra === c.variante).length;
  const n = r.resultados.filter(x => x.cobertura === 'parte').map(lit);
  assert.deepEqual(n, [...n].sort((a, b) => b - a));
  assert.ok(n[0] >= 2);
  assert.deepEqual(r.en_ninguno, ['mapocho']);
  assert.ok(r.resultados[0].no_menciona.includes('río') && r.resultados[0].no_menciona.includes('mapocho'));
  assert.ok(!r.resultados.some(x => /&quot;|&amp;/.test(x.titulo)));
});

test('lobby: con varios temas, primero la audiencia que coincide con el tema más preciso, aunque sea posterior', async () => {
  const fila = (id, f, o) => ({ r: { value: 'x/' + id }, f: { value: f }, p: { value: 'A' }, o: { value: o } });
  const filas = [];
  for (let i = 0; i < 60; i++) filas.push(fila('c' + i, '2026-05-01', 'Contaminación marina por plásticos'));
  filas.push(fila('m1', '2026-07-14', 'Estado del RIO Mapocho'), fila('m2', '2026-08-01', 'Contaminacion del río Mapocho'));
  let url = '';
  const r = await conFetch(async u => { url = decodeURIComponent(u); return resp(200, { results: { bindings: filas } }); },
    () => lobby.buscarLobby({ temas: ['río Mapocho', 'contaminación'], fecha: '2026-08-01', dias: 120 }));
  assert.match(url, /LIMIT 401/);
  assert.deepEqual(r.temas.audiencias.slice(0, 2).map(a => a.id), ['m2', 'm1']);
  assert.deepEqual(r.temas.audiencias[0].menciona, ['río Mapocho', 'contaminación']);
  assert.equal(r.temas.audiencias.length, 40); assert.equal(r.temas.hay_mas, true);
});

test('discusiones: una sola consulta con el tema más preciso, sin que lo escrito la altere, y primero donde más pesa', async () => {
  const d = require(S('discusiones.js'));
  assert.equal(d._elegir('contaminación, río Mapocho, calidad del agua').tema, 'río Mapocho');
  assert.ok(!/DROP|}\s*;/.test(d._consulta(d._elegir("x' } ; DROP espera").ws)));
  const fila = (b, sec, sc, n) => ({ p: { value: 'http://datos.bcn.cl/recurso/cl/proyecto-de-ley/' + b }, s: { value: 'http://datos.bcn.cl/recurso/cl/documento/' + sec }, sc: { value: String(sc) }, n: { value: String(n) }, f: { value: '2015-01-14' } });
  let n = 0, url = '';
  const f = async u => { n++; url = decodeURIComponent(u); return resp(200, { results: { bindings: [fila('10300-05', '1/seccion/a', 60, 900000), fila('5684-11', '2/seccion/b', 58, 9000), fila('5684-11', '3/seccion/c', 20, 9000), fila('ley-17322', '4/seccion/d', 99, 10), fila('5684-11', 'x" onclick', 99, 10)] } }); };
  const r = await conFetch(f, () => d.buscarDiscusiones('listas de espera'));
  assert.match(url, /'listas' NEAR 'espera'/);
  assert.deepEqual(r.resultados.map(x => [x.boletin, x.menciones]), [['5684-11', 2], ['10300-05', 1]]);
  assert.equal(r.resultados[0].url, 'https://datos.bcn.cl/recurso/cl/documento/2/seccion/b');
  await conFetch(f, () => d.buscarDiscusiones('listas de espera')); assert.equal(n, 1);
  await assert.rejects(conFetch(async () => resp(500, ''), () => d.buscarDiscusiones('otra cosa')), e => e.status === 502);
  await assert.rejects(d.buscarDiscusiones(' , '), e => e.status === 400);
});

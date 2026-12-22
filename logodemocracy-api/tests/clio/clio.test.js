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
    const q = decodeURIComponent(String(url));
    if (/hasNumber/.test(q)) return resp(200, { results: { bindings: [{ num: { value: '21435' }, pub: { value: '2022-04-06' }, prom: { value: '2022-03-25' } }] } });
    if (/tieneTramitacion/.test(q)) return resp(200, { results: { bindings: [{ t: { value: 't1' }, fecha: { value: '2011-03-17' }, td: { value: 'x#Nulo' }, tr: { value: 'x#DiscusionGeneral' } }] } });
    return resp(200, { results: { bindings: [{ p: { value: 'http://datos.bcn.cl/ontologies/bcn-norms#leychileCode' }, o: { value: '1174443' } }] } });
  };
  const v = await conFetch(falso, () => bcn.proyectoBCN('99999-01'));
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

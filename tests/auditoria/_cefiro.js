// Dobles de Céfiro: una base en memoria con lo justo, el buscador, la IA y las fuentes de cifras (con respuestas reales del 1 de enero de 2027).
'use strict';
const { inyectar, inyectarPaquete, cargar } = require('./_dobles');
const ver = (o, k) => k.split('.').reduce((a, x) => (Array.isArray(a) && !/^\d+$/.test(x) ? a.map(y => y && y[x]) : a == null ? a : a[x]), o), poner = (o, k, v) => { const p = k.split('.'), u = p.pop(); p.reduce((a, x) => (a[x] = a[x] || {}), o)[u] = v; }, copia = x => (x == null ? x : structuredClone(x));
const cumple = (d, q) => Object.entries(q).every(([k, c]) => { const v = ver(d, k); if (c && typeof c === 'object' && !(c instanceof Date)) return Object.entries(c).every(([op, x]) => (op === '$lt' ? v < x : op === '$gt' ? v > x : op === '$ne' ? !(Array.isArray(v) ? v.includes(x) : v === x) : false)); return v === c; });
function coleccion() {
  const l = new Map(), cambia = (d, c) => { for (const [k, v] of Object.entries(c.$set || {})) poner(d, k, copia(v)); for (const [k, v] of Object.entries(c.$inc || {})) poner(d, k, (ver(d, k) || 0) + v); for (const [k, v] of Object.entries(c.$push || {})) poner(d, k, (ver(d, k) || []).concat([copia(v)])); };
  const hallar = q => [...l.values()].filter(d => cumple(d, q)), dulce = f => { const o = { lean: async () => copia(f()), sort: s => { const [[k, dir]] = Object.entries(s), g = f; f = () => { const r = g(); return Array.isArray(r) ? r.sort((a, b) => (ver(a, k) > ver(b, k) ? dir : -dir))[0] || null : r; }; return o; } }; return o; };
  return { _l: l, findById: id => dulce(() => l.get(id) || null), find: q => dulce(() => hallar(q)), findOne: q => dulce(() => hallar(q)[0] || null),
    updateOne: async (q, c, op = {}) => { let d = hallar(q)[0]; if (!d) { if (!op.upsert) return { modifiedCount: 0 }; d = { _id: q._id, ...copia(c.$setOnInsert || {}) }; l.set(d._id, d); cambia(d, c); return { modifiedCount: 0, upsertedCount: 1 }; } cambia(d, c); return { modifiedCount: 1 }; },
    findOneAndUpdate: (q, c) => dulce(() => { const d = hallar(q)[0]; if (d) cambia(d, c); return d || null; }) };
}
const Guardado = coleccion(), Permiso = coleccion(), red = {}, clave = () => ({ ...Guardado, updateOne: async (q, c) => { Guardado._l.set(q.clave, { _id: q.clave, ...copia(c.$set) }); return { modifiedCount: 1 }; } });
inyectarPaquete('mongoose', { connection: { readyState: 0 } }); inyectar('logodemocracy-api/src/models/ClioCache.js', clave()); inyectar('logodemocracy-api/src/models/CefiroPermiso.js', Permiso); inyectar('logodemocracy-api/src/services/clio/enlace.js', { leer: async () => { throw new Error('sin red'); } });
inyectar('modules/presupuestoIA.js', { conPresupuesto: async o => { red.iaPedidos.push(o); const j = red.ia && red.ia(o); return j ? { status: 200, j: { choices: [{ message: { content: JSON.stringify(j) } }] } } : { status: 500 }; } });
process.env.TAVILY_API_KEY = 'x'; process.env.GROQ_API_KEY = 'x'; delete process.env.GEMINI_API_KEY;
const ISO = { IN: 'IND', PK: 'PAK', UA: 'UKR', SD: 'SDN', CL: 'CHL', AR: 'ARG', CD: 'COD' };
const BM = { 'VC.BTL.DETH': { UA: [[2024, 68097], [2023, 75080], [2022, 91478]], SD: [[2024, 4680], [2023, 5353], [2022, 54]], CL: [[2024, null]], AR: [[2024, null]], IN: [[2024, null]], PK: [[2024, null]] }, 'MS.MIL.XPND.GD.ZS': { CL: [[2025, 1.5202], [2020, 2.0655]], AR: [[2025, 0.5632], [2020, 0.7341]] }, 'NY.GDP.TOTL.RT.ZS': { CD: [[2021, 38.8272]], IN: [[2021, 3.1593]], PK: [[2021, 1.4356]] } };
const VIEWS = { UKR: 4032.819, SDN: 385.0418, CHL: 0.0063, ARG: 0.0128 }, json = j => ({ ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) });
global.fetch = async (u, o) => {
  u = String(u); if (red.caida) throw new Error('sin red');
  if (u.includes('worldbank')) { if (red.sinBanco) throw new Error('caído'); const [, ids, ind] = u.match(/country\/([^/]+)\/indicator\/([^?]+)/), l = ids.split(';'); if (l.some(x => !ISO[x])) return json([{ message: [{ id: '120' }] }]); return json([{}, l.flatMap(id => (BM[ind][id] || [[2024, null]]).map(([a, value]) => ({ country: { id }, countryiso3code: ISO[id], date: String(a), value })))]); }
  if (u.includes('viewsforecasting')) { if (u.endsWith('.org/')) return json({ runs: ['fatalities002_2025_10_t01', 'fatalities003_2026_11_t01', 'fatalities003_2026_10_t01', 'predictors_fatalities003_0000_00'] }); red.views.push(u); return json({ data: [...u.matchAll(/iso=(\w+)/g)].filter(m => VIEWS[m[1]] !== undefined).map(m => ({ isoab: m[1], year: 2027, month: 1, main_mean: VIEWS[m[1]] })) }); }
  const p = JSON.parse(o.body); red.busquedas.push(p); return json({ results: red.notas.filter(([url]) => p.include_domains.some(d => new URL(url).hostname.endsWith(d))).map(([url, title, t, f]) => ({ url, title, published_date: f || '2026-11-20', content: t, raw_content: t })) });
};
const NOTAS = [
  ['https://www.bbc.com/mundo/a', 'India y Pakistán se acusan de violar la línea de control en Cachemira', 'India y Pakistán se acusaron de violar la línea de control en Cachemira, un territorio que ambos países reclaman como propio desde 1947, según informaron sus gobiernos.'],
  ['https://www.reuters.com/b', 'India and Pakistan trade fire across disputed Kashmir border', 'India and Pakistan traded fire across the disputed Kashmir border for 3 nights, officials from both countries said, in the territorial dispute between the neighbours.'],
  ['https://www.crisisgroup.org/c', 'How the Indus Waters Treaty survived wars between India and Pakistan', 'The territorial dispute between India and Pakistan did not break the Indus Waters Treaty, an agreement both sides kept through several wars, the study says.'],
  ['https://www.dw.com/es/d', 'India y Pakistán acuerdan restablecer el alto el fuego en la frontera', 'India y Pakistán acordaron restablecer el alto el fuego en la frontera del territorio en disputa, tras una mediación que ambos gobiernos agradecieron públicamente.'],
  ['https://www.bbc.com/sport/e', 'India beat Pakistan in the football World Cup qualifier', 'India beat Pakistan in the football qualifier, a dispute on the border of emotions in the territorial final between both countries.'],
  ['https://elpais.com/f', 'Nigeria refuerza su frontera por la disputa de un territorio', 'Nigeria reforzó la frontera por la disputa de un territorio, según informó el gobierno en una declaración sobre la ocupación de la zona.']
];
// A qué pregunta va cada nota, en cada manera de mirar.
const SENTIDOS = [[/se acusan/, ['lados', 'vende', 'opuso'], 'un territorio que ambos países reclaman'], [/trade fire/, ['disputa', 'gana', 'disputa'], 'trade fire across disputed Kashmir border'], [/Indus/, ['frenado', 'freno', 'duro'], 'an agreement both sides kept through several wars'], [/alto el fuego/, ['acuerdos', 'freno', 'medio'], 'acuerdan restablecer el alto el fuego']];
const cual = t => (/«lados»/.test(t) ? 0 : /«vende»/.test(t) ? 1 : 2);
const marca = o => (/«español»/.test(o.mensajes[0].content) ? 'ES: ' : o.mensajes[0].content.match(/idioma «(\w+)/)[1].toUpperCase() + ': ');
const ordenar = o => { if (/Reconoce cuál es/.test(o.mensajes[0].content)) return red.entiende; const u = o.mensajes.at(-1).content; if (/Traduce al idioma/.test(o.mensajes[0].content)) return { textos: JSON.parse(o.mensajes[1].content.split('\n\n[Write')[0]).map(t => ({ titulo: marca(o) + t.titulo, cita: marca(o) + t.cita })) }; return { piezas: u.split('\n\n').map((b, i) => { const s = SENTIDOS.find(x => x[0].test(b.split('\n')[0])); return s ? { n: i + 1, pregunta: s[1][cual(o.mensajes[0].content)], frase: s[2] } : { n: i + 1, pregunta: 'ninguna', frase: '' }; }) }; };
const limpiar = () => { Guardado._l.clear(); Permiso._l.clear(); Object.assign(red, { notas: NOTAS, busquedas: [], caida: false, sinBanco: false, ia: ordenar, iaPedidos: [], views: [], entiende: { conflicto: false } }); }; limpiar();
module.exports = { Guardado, Permiso, red, ordenar, limpiar, cargar, inyectar, inyectarPaquete };

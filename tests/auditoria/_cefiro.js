// Dobles de Céfiro: una base en memoria con lo justo, el buscador, la IA y las dos fuentes de cifras (respuestas reales del 1 de enero de 2027).
'use strict';
const { inyectar, inyectarPaquete, cargar } = require('./_dobles');
const ver = (o, k) => k.split('.').reduce((a, x) => (Array.isArray(a) && !/^\d+$/.test(x) ? a.map(y => y && y[x]) : a == null ? a : a[x]), o), poner = (o, k, v) => { const p = k.split('.'), u = p.pop(); p.reduce((a, x) => (a[x] = a[x] || {}), o)[u] = v; }, copia = x => (x == null ? x : structuredClone(x));
const cumple = (d, q) => Object.entries(q).every(([k, c]) => { const v = ver(d, k); if (c && typeof c === 'object' && !(c instanceof Date)) return Object.entries(c).every(([op, x]) => (op === '$lt' ? v < x : op === '$gt' ? v > x : op === '$ne' ? !(Array.isArray(v) ? v.includes(x) : v === x) : false)); return v === c; });
function coleccion() {
  const l = new Map(), cambia = (d, c) => { for (const [k, v] of Object.entries(c.$set || {})) poner(d, k, copia(v)); for (const [k, v] of Object.entries(c.$inc || {})) poner(d, k, (ver(d, k) || 0) + v); for (const [k, v] of Object.entries(c.$push || {})) poner(d, k, (ver(d, k) || []).concat([copia(v)])); };
  const hallar = q => [...l.values()].filter(d => cumple(d, q)), dulce = f => { const o = { lean: async () => copia(f()), sort: s => { const [[k, dir]] = Object.entries(s), g = f; f = () => { const r = g(); return Array.isArray(r) ? r.sort((a, b) => (ver(a, k) > ver(b, k) ? dir : -dir))[0] || null : r; }; return o; } }; return o; };
  return { _l: l, findById: id => dulce(() => l.get(id) || null), find: q => dulce(() => hallar(q)), findOne: q => dulce(() => hallar(q)),
    updateOne: async (q, c, op = {}) => { let d = hallar(q)[0]; if (!d) { if (!op.upsert) return { modifiedCount: 0 }; d = { _id: q._id, ...copia(c.$setOnInsert || {}) }; l.set(d._id, d); cambia(d, c); return { modifiedCount: 0, upsertedCount: 1 }; } cambia(d, c); return { modifiedCount: 1 }; },
    findOneAndUpdate: (q, c) => dulce(() => { const d = hallar(q)[0]; if (d) cambia(d, c); return d || null; }) };
}
const Tablero = coleccion(), Permiso = coleccion(), red = { notas: [], busquedas: [], caida: false, ia: null, iaPedidos: [] };
inyectarPaquete('mongoose', { connection: { readyState: 0 } }); inyectar('logodemocracy-api/src/models/CefiroTablero.js', Tablero); inyectar('logodemocracy-api/src/models/CefiroPermiso.js', Permiso); inyectar('logodemocracy-api/src/services/clio/enlace.js', { leer: async () => { throw new Error('sin red'); } });
inyectar('modules/presupuestoIA.js', { conPresupuesto: async o => { red.iaPedidos.push(o); if (!red.ia) return { status: 500 }; return { status: 200, j: { choices: [{ message: { content: JSON.stringify(red.ia(o)) } }] } }; } });
process.env.TAVILY_API_KEY = 'x'; process.env.GROQ_API_KEY = 'x'; delete process.env.GEMINI_API_KEY;
const BM = [{ lastupdated: '2026-12-16' }, [['ARG', [0.5631741127, 0.6547720625, 0.7517538116, 0.6845864093, 0.6317886193, 0.7341115939]], ['CHL', [1.5202086436, 1.6673572326, 1.6303380665, 1.5455434927, 1.648414045, 2.0655305822]]].flatMap(([i, l]) => l.map((value, k) => ({ countryiso3code: i, date: String(2025 - k), value })))];
const VIEWS = { data: [['ARG', 2026, 12, 0.0101], ['CHL', 2026, 12, 0.0044], ['ARG', 2027, 1, 0.0128], ['CHL', 2027, 1, 0.0063], ['ARG', 2027, 2, 0.0188], ['CHL', 2027, 2, 0.0103]].map(([isoab, year, month, main_mean]) => ({ isoab, year, month, main_mean })) };
const json = j => ({ ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) });
global.fetch = async (u, o) => {
  u = String(u); if (red.caida) throw new Error('sin red');
  if (u.includes('worldbank')) { if (red.sinBanco) throw new Error('caído'); return json(BM); }
  if (u.includes('viewsforecasting')) return json(u.endsWith('.org/') ? { runs: ['fatalities002_2025_10_t01', 'fatalities003_2026_11_t01', 'fatalities003_2026_10_t01', 'predictors_fatalities003_0000_00'] } : VIEWS);
  const p = JSON.parse(o.body); red.busquedas.push(p); return json({ results: red.notas.filter(([url]) => p.include_domains.some(d => new URL(url).hostname.endsWith(d))).map(([url, title, t, f]) => ({ url, title, published_date: f || '2026-12-20', content: t, raw_content: t })) });
};
const NOTAS = [
  ['https://www.latercera.com/a', 'Cancillería de Chile entrega nota de protesta a Argentina por un mapa', 'El gobierno de Chile entregó una nota de protesta a Argentina por un mapa de la plataforma continental que incluye zonas en disputa, según informó la Cancillería este lunes.'],
  ['https://www.clarin.com/b', 'El Gobierno respondió a Chile por el mapa de la plataforma continental', 'La Cancillería argentina respondió a Chile y sostuvo que el mapa respeta el tratado de 1984, aunque rechazó la nota de protesta presentada por el país vecino.'],
  ['https://www.biobiochile.cl/c', 'Cancilleres de Chile y Argentina retoman la mesa de diálogo bilateral', 'Los cancilleres de Chile y Argentina acordaron retomar la mesa de diálogo bilateral en enero, con visitas oficiales a ambas capitales y una agenda de integración.'],
  ['https://www.infobae.com/d', 'Argentina y Chile hicieron una patrulla conjunta en la frontera', 'Las fuerzas de Argentina y Chile realizaron una patrulla conjunta de búsqueda y rescate en la frontera, como ocurre cada año desde que existe el acuerdo bilateral.'],
  ['https://www.emol.com/e', 'Argentina venció a Chile en la Copa América', 'El partido de fútbol entre Argentina y Chile terminó dos a cero en la frontera de las emociones, con gran público y declaraciones de los capitanes.'],
  ['https://www.cooperativa.cl/f', 'Gobierno anuncia nuevo bono de invierno', 'El gobierno anunció un nuevo bono para las familias con declaraciones de la ministra sobre la fecha de pago y el monto.']
];
const SENTIDOS = [[/nota de protesta a Argentina/, 'atencion', 'nota de protesta a Argentina', 'Acuerdos'], [/respondió a Chile por el mapa/, 'atencion', 'rechazó la nota de protesta', 'Acuerdos'], [/mesa de diálogo/, 'calma', 'retoman la mesa de diálogo bilateral', 'Diálogo'], [/patrulla conjunta/, 'calma', 'patrulla conjunta', 'Frontera']];
const clasificar = o => ({ piezas: o.mensajes.at(-1).content.split('\n\n').map((b, i) => { const s = SENTIDOS.find(x => x[0].test(b.split('\n')[0]) && o.mensajes[0].content.includes('«' + x[3] + '»')); return s ? { n: i + 1, sentido: s[1], frase: s[2] } : { n: i + 1, sentido: 'ninguna', frase: '' }; }) });
module.exports = { Tablero, Permiso, red, NOTAS, clasificar, cargar, inyectar, inyectarPaquete };

/* Céfiro · El tablero de la semana. Se prepara solo, de a una señal, y queda por aprobar. No se publica sin dos personas del equipo.
   Cada señal se lee una sola vez por semana, la pida quien la pida: por eso la tarea diaria no necesita clave y nadie puede gastar de más llamándola. */
'use strict';
const { PARES, SENALES } = require('./config'), Senales = require('./senales'), VIGENCIA_DIAS = 30, APRUEBAN = 2, TOPE = Number(process.env.CEFIRO_BUSQUEDAS_SEMANA) || 45, PEGADA_MS = 4 * 60000, INTENTOS = 3;
const Tablero = () => require('../../models/CefiroTablero');
const hoyCL = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
// La semana parte el lunes: «2026-W53» es la del 28 de diciembre de 2026 al 3 de enero de 2027.
function semanaDe(iso) { const d = new Date(iso + 'T12:00:00Z'), dia = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - dia + 3); const y = d.getUTCFullYear(), e = new Date(Date.UTC(y, 0, 4, 12)); return `${y}-W${String(1 + Math.round(((d - e) / 864e5 - 3 + ((e.getUTCDay() + 6) % 7)) / 7)).padStart(2, '0')}`; }
// Una noticia cuenta en una sola señal, la más precisa. Si no, un mismo reclamo encendería cinco señales a la vez y Céfiro alarmaría de más.
const PRECISAS = ['violencia', 'frontera', 'armas', 'acuerdos', 'informacion', 'dialogo', 'lenguaje'];
function sinRepetir(senales) { const ya = [], out = {}; for (const id of PRECISAS) out[id] = (senales[id].piezas || []).filter(p => p.sentido === 'ninguna' || !ya.includes(p.url) && ya.push(p.url)); for (const id of PRECISAS) { const d = new Set(); out[id] = out[id].filter(p => !(p.sentido === 'ninguna' && ya.includes(p.url)) && !d.has(p.url) && d.add(p.url)); } return out; }
const mal = (m, status = 400) => Object.assign(new Error(m), { status });
const idDe = (par, hoy) => par + ':' + semanaDe(hoy), vacias = () => Object.fromEntries(SENALES.map(s => [s.id, { estado: 'pendiente', intentos: 0, piezas: [] }]));
async function abrir(par, hoy) {
  const T = Tablero(), _id = idDe(par, hoy);
  await T.updateOne({ _id }, { $setOnInsert: { par, semana: semanaDe(hoy), estado: 'preparando', senales: vacias(), busquedas: 0, rev: 0, aprobaciones: [], correcciones: [], creado: new Date() } }, { upsert: true }); return T.findById(_id).lean();
}
const listas = t => SENALES.every(s => ['leida', 'fallo'].includes(t.senales[s.id].estado));
async function pasoDe(par, { hoy = hoyCL(), hasta = Date.now() + 48000 } = {}) {
  const T = Tablero(), P = PARES[par], t = await abrir(par, hoy), _id = t._id; if (t.estado !== 'preparando') return { listo: true, faltan: 0 };
  const ahora = Date.now(), libre = s => { const x = t.senales[s.id]; return x.estado === 'pendiente' || x.estado === 'leyendo' && ahora - new Date(x.desde).getTime() > PEGADA_MS; }, s = SENALES.find(libre);
  if (!s) { if (!listas(t)) return { listo: false, ocupado: true, faltan: SENALES.filter(z => !['leida', 'fallo'].includes(t.senales[z.id].estado)).length }; const d = await require('./datos').datos(P.lados, hoy), una = sinRepetir(t.senales); await T.updateOne({ _id, estado: 'preparando' }, { $set: { ...Object.fromEntries(SENALES.map(z => ['senales.' + z.id + '.piezas', una[z.id]])), datos: d.lista, datosFaltan: d.faltan, estado: 'por_aprobar', preparado: new Date() }, $inc: { rev: 1 } }); return { listo: true, faltan: 0 }; }
  const x = t.senales[s.id], k = 'senales.' + s.id;
  // Solo una llamada se queda con la señal, aunque lleguen varias a la vez.
  const r = await T.updateOne({ _id, [k + '.estado']: x.estado, [k + '.intentos']: x.intentos }, { $set: { [k + '.estado']: 'leyendo', [k + '.desde']: new Date() }, $inc: { [k + '.intentos']: 1 } }); if (!r.modifiedCount) return { listo: false, ocupado: true, faltan: 1 };
  const Tope = require('../clio/topeBusquedas'), permitir = async () => { const g = await T.findOneAndUpdate({ _id, busquedas: { $lt: TOPE } }, { $inc: { busquedas: 1 } }, { new: true }).lean(); return !!g && Tope.permitir(); };
  let v; try { const l = await Senales.leer(s.id, P.lados, { hoy, permitir, hasta }); v = { estado: 'leida', piezas: l.piezas, ia: l.ia, fallaron: l.fallaron, leida: new Date() }; }
  catch (e) { console.warn('[CEFIRO]', s.id, e.message); v = { estado: x.intentos + 1 >= INTENTOS ? 'fallo' : 'pendiente', piezas: [] }; }
  await T.updateOne({ _id }, { $set: Object.fromEntries(Object.entries(v).map(([c, y]) => [k + '.' + c, y])) });
  const f = await T.findById(_id).lean(); return { listo: false, senal: s.id, bien: v.estado === 'leida', faltan: SENALES.filter(z => !['leida', 'fallo'].includes(f.senales[z.id].estado)).length };
}
// La tarea diaria avanza mientras alcance el tiempo y deja el resto para mañana.
async function avanzar(par, { hoy, total = 50000, minimo = 30000 } = {}) { const fin = Date.now() + total; let r, n = 0; do { r = await pasoDe(par, { hoy, hasta: fin }); n++; } while (!r.listo && !r.ocupado && n < 9 && (fin - Date.now() > minimo || !r.faltan)); return r; }

/* ---------- Revisión del equipo ---------- */
const buscarPieza = (t, id) => { for (const s of SENALES) { const i = t.senales[s.id].piezas.findIndex(p => p.id === id); if (i >= 0) return { s: s.id, i, p: t.senales[s.id].piezas[i] }; } return null; };
async function cambiarPieza({ tablero, rev, pieza, sentido, motivo }, quien) {
  const T = Tablero(), t = await T.findById(String(tablero)).lean(); if (!t) throw mal('Ese tablero no existe.', 404); if (!['por_aprobar', 'publicado'].includes(t.estado)) throw mal('El tablero todavía se está preparando.', 409); if (t.rev !== rev) throw mal('Otra persona cambió el tablero. Vuelve a cargarlo.', 409);
  const b = buscarPieza(t, String(pieza)); if (!b) throw mal('Esa pieza no existe.', 404); if (!['atencion', 'calma', 'ninguna'].includes(sentido)) throw mal('Elige si preocupa, si calma o si no corresponde.'); const m = Senales.corta(motivo, 300), publicado = t.estado === 'publicado';
  // Un error ya publicado se corrige en el mismo lugar, con fecha y explicación.
  if (publicado && m.length < 10) throw mal('Explica el cambio: lo verán quienes lean el tablero.');
  const k = `senales.${b.s}.piezas.${b.i}`, set = { [k + '.sentido']: sentido, [k + '.por']: 'equipo', ...(publicado ? {} : { aprobaciones: [] }) }, hecho = { fecha: new Date(), quien: quien.nombre, senal: b.s, titulo: b.p.titulo, de: b.p.sentido, a: sentido, motivo: m };
  const r = await T.updateOne({ _id: t._id, rev }, { $set: set, $inc: { rev: 1 }, $push: { [publicado ? 'correcciones' : 'cambios']: hecho } }); if (!r.modifiedCount) throw mal('Otra persona cambió el tablero. Vuelve a cargarlo.', 409); return T.findById(t._id).lean();
}
async function aprobar({ tablero, rev }, quien) {
  const T = Tablero(), t = await T.findById(String(tablero)).lean(); if (!t) throw mal('Ese tablero no existe.', 404); if (t.estado !== 'por_aprobar') throw mal(t.estado === 'publicado' ? 'Ya está publicado.' : 'El tablero todavía se está preparando.', 409); if (t.rev !== rev) throw mal('Otra persona cambió el tablero. Vuelve a cargarlo.', 409);
  const sin = SENALES.reduce((n, s) => n + Senales.resumir(t.senales[s.id], PARES[t.par].lados).sinClasificar, 0); if (sin) throw mal(sin === 1 ? 'Falta clasificar una pieza.' : `Faltan ${sin} piezas por clasificar.`);
  if (t.aprobaciones.some(a => a.id === quien.id)) throw mal('Ya lo aprobaste. Falta la otra persona.', 409);
  const a = { id: quien.id, nombre: quien.nombre, fecha: new Date() }, ya = t.aprobaciones.length + 1 >= APRUEBAN, r = await T.updateOne({ _id: t._id, rev, estado: 'por_aprobar', 'aprobaciones.id': { $ne: quien.id } }, { $push: { aprobaciones: a }, $inc: { rev: 1 }, ...(ya ? { $set: { estado: 'publicado', publicado: new Date() } } : {}) });
  if (!r.modifiedCount) throw mal('Otra persona cambió el tablero. Vuelve a cargarlo.', 409); return T.findById(t._id).lean();
}
/* ---------- Lo que se muestra ---------- */
function armar(t, equipo) {
  const P = PARES[t.par]; return { id: t._id, par: t.par, lados: P.lados, nombre: P.nombre, semana: t.semana, estado: t.estado, revisado: t.publicado || t.preparado || null, hasta: t.publicado ? new Date(new Date(t.publicado).getTime() + VIGENCIA_DIAS * 864e5) : null,
    senales: SENALES.map(s => { const x = t.senales[s.id]; return { id: s.id, nombre: s.nombre, pregunta: s.pregunta, atencion: s.atencion, calma: s.calma, leida: x.estado === 'leida', lectura: equipo ? x.estado : undefined, conIA: equipo ? x.ia : undefined, fallaron: x.fallaron || [], resumen: Senales.resumir(x, P.lados), piezas: (x.piezas || []).filter(p => equipo || !['ninguna', 'sin_clasificar'].includes(p.sentido)) }; }),
    datos: t.datos || [], datosFaltan: t.datosFaltan || [], correcciones: (t.correcciones || []).map(c => ({ fecha: c.fecha, senal: c.senal, titulo: c.titulo, motivo: c.motivo })), ...(equipo ? { rev: t.rev, busquedas: t.busquedas, tope: TOPE, aprobaciones: t.aprobaciones.map(a => ({ nombre: a.nombre, fecha: a.fecha })), aprueban: APRUEBAN } : {}) };
}
async function vigente(par, ahora = new Date()) { return Tablero().findOne({ par, estado: 'publicado', publicado: { $gt: new Date(ahora.getTime() - VIGENCIA_DIAS * 864e5) } }).sort({ publicado: -1 }).lean(); }
async function ultimo(par) { return Tablero().findOne({ par }).sort({ semana: -1 }).lean(); }
module.exports = { sinRepetir, semanaDe, hoyCL, abrir, pasoDe, avanzar, cambiarPieza, aprobar, armar, vigente, ultimo, VIGENCIA_DIAS, APRUEBAN };

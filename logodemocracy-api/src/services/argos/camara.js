/* =========================================================
   Argos · Asistencia y votos en la Sala de la Cámara (piloto)
   Muestra lo que dice el registro oficial (opendata.camara.cl),
   persona por persona. No pone notas, no calcula porcentajes y no
   compara ni ordena personas.
   El registro incluye el motivo de cada ausencia, a veces médico:
   ese motivo no se lee, no se guarda y no se muestra.
   ========================================================= */
'use strict';
const { _xml: { bloques, campo, fechaISO } } = require('../clio/fuentesVivas');
const WS = 'https://opendata.camara.cl/camaradiputados/WServices/', FUENTE = 'https://opendata.camara.cl/';
const DESDE = '2026-03-11';                       // inicio del período legislativo: actualizar en 2030
const ULTIMAS = 20, HORAS = 6, REPASO_DIAS = 7;   // las sesiones recientes se vuelven a leer: el registro se corrige
const VOTO = { 'afirmativo': 'A favor', 'en contra': 'En contra', 'negativo': 'En contra', 'abstencion': 'Abstención', 'abstención': 'Abstención', 'dispensado': 'Dispensado', 'no vota': 'No votó', 'pareo': 'Pareo' };
const memoria = new Map();
const entero = s => { const n = parseInt(s, 10); return Number.isFinite(n) ? n : null; };
const dia = (menos = 0) => new Date(Date.now() - 3 * 3600e3 - menos * 86400e3).toISOString().slice(0, 10);

async function traer(ruta, limite) {
  const r = await fetch(WS + ruta, { signal: AbortSignal.timeout(Math.max(1000, Math.min(12000, limite - Date.now()))), headers: { 'User-Agent': 'LogoDemocracy-Clio/1.0' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.text();
}
function cacheBD() { try { const m = require('mongoose'); return m.connection.readyState === 1 ? require('../../models/ClioCache') : null; } catch (e) { return null; } }
async function leer(clave) {
  if (memoria.has(clave)) return memoria.get(clave);
  const BD = cacheBD(), g = BD ? await BD.findOne({ clave }).lean().catch(() => null) : null;
  if (g && g.valor) memoria.set(clave, g.valor);
  return g && g.valor || null;
}
async function guardar(clave, valor) {
  memoria.set(clave, valor); const BD = cacheBD();
  if (BD) await BD.updateOne({ clave }, { $set: { valor, hasta: new Date(Date.now() + 30 * 86400e3) } }, { upsert: true }).catch(() => {});
  return valor;
}
const fresco = g => g && Date.now() - g.t < HORAS * 3600e3;
// De a cuatro consultas a la vez; lo que no alcanza a llegar queda en null y se informa.
async function varias(lista, fn) {
  const out = new Array(lista.length).fill(null); let i = 0;
  await Promise.all(Array.from({ length: 4 }, async () => { while (i < lista.length) { const k = i++; try { out[k] = await fn(lista[k]); } catch (e) {} } }));
  return out;
}

const nombre = x => [campo(x, 'Nombre'), campo(x, 'ApellidoPaterno'), campo(x, 'ApellidoMaterno')].filter(Boolean).join(' ').toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
// Las comunas del registro son las de los distritos anteriores a 2018 (el 13 aparece como Valparaíso): no se usan.
function leerPersonas(xml, hoy = dia()) {
  const por = new Map();
  for (const b of bloques(xml, 'DiputadoPeriodo')) {
    const d = bloques(b, 'Diputado')[0] || '', id = campo(d, 'Id'); if (!/^\d+$/.test(id)) continue;
    const m = bloques(d, 'Militancia').find(z => (fechaISO(campo(z, 'FechaInicio')) || '9') <= hoy && (fechaISO(campo(z, 'FechaTermino')) || '9999') >= hoy);
    const dis = bloques(b, 'Distrito')[0] || '';
    por.set(id, { id, nombre: nombre(d), partido: m ? campo(bloques(m, 'Partido')[0] || '', 'Nombre') : '', distrito: entero(campo(dis, 'Numero')) });
  }
  return [...por.values()].filter(p => p.nombre).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}
// Por sesión: quién asistió, quién faltó con justificación registrada y quién sin ella. Nunca el motivo.
function leerAsistencia(xml) {
  const r = { si: [], just: [], sin: [] };
  for (const a of bloques(xml, 'Asistencia')) {
    const id = campo(bloques(a, 'Diputado')[0] || '', 'Id'), t = campo(a, 'TipoAsistencia').toLowerCase(); if (!/^\d+$/.test(id)) continue;
    if (t === 'asiste') r.si.push(id); else if (t === 'no asiste') r[bloques(a, 'Justificacion').some(j => campo(j, 'Nombre')) ? 'just' : 'sin'].push(id);
  }
  return r;
}
function leerVotos(xml) {
  const v = {};
  for (const x of bloques(bloques(xml, 'Votos')[0] || '', 'Voto')) { const id = campo(bloques(x, 'Diputado')[0] || '', 'Id'), o = campo(x, 'OpcionVoto'); if (/^\d+$/.test(id) && o) v[id] = VOTO[o.toLowerCase()] || o; }
  return v;
}

async function personas() {
  const g = await leer('argos-personas2'); if (fresco(g)) return g;
  try { const l = leerPersonas(await traer('WSDiputado.asmx/retornarDiputadosPeriodoActual', Date.now() + 12000)); if (!l.length) throw new Error('vacío'); return await guardar('argos-personas2', { t: Date.now(), l }); }
  catch (e) { if (g) return g; throw Object.assign(new Error('La Cámara no respondió. Intenta de nuevo en un rato.'), { status: 502 }); }
}
const annos = () => { const a = []; for (let y = +DESDE.slice(0, 4); y <= +dia().slice(0, 4); y++) a.push(y); return a; };
async function asistencia(limite) {
  const g = await leer('argos-asistencia1'); if (fresco(g) && !g.faltan) return g;
  let ses;
  try { ses = (await Promise.all(annos().map(y => traer('WSSala.asmx/retornarSesionesXAnno?prmAnno=' + y, limite)))).flatMap(x => bloques(x, 'Sesion')); }
  catch (e) { if (g) return g; throw e; }
  const lista = ses.map(s => ({ id: campo(s, 'Id'), n: campo(s, 'Numero'), f: fechaISO(campo(s, 'FechaInicio')), tipo: campo(s, 'Tipo'), estado: campo(s, 'Estado') })).filter(s => /^\d+$/.test(s.id) && s.f && s.f >= DESDE && /celebrada/i.test(s.estado));
  const ya = new Map((g ? g.s : []).filter(s => s.f < dia(REPASO_DIAS)).map(s => [s.id, s])), nuevas = lista.filter(s => !ya.has(s.id));
  const det = await varias(nuevas, async s => { const a = leerAsistencia(await traer('WSSala.asmx/retornarSesionAsistencia?prmSesionId=' + s.id, limite)); return a; });
  // Una sesión reciente puede no tener su lista publicada todavía: se cuenta aparte de las que no se pudieron leer.
  const sinPublicar = det.filter(d => d && !d.si.length).length;
  nuevas.forEach((s, i) => { if (det[i] && det[i].si.length) ya.set(s.id, { id: s.id, n: s.n, f: s.f, tipo: s.tipo, ...det[i] }); });
  const s = [...ya.values()].sort((a, b) => b.f.localeCompare(a.f) || b.id - a.id);
  return guardar('argos-asistencia1', { t: Date.now(), s, sinPublicar, faltan: lista.length - s.length - sinPublicar });
}
async function votos(limite) {
  const g = await leer('argos-votos1'); if (fresco(g) && !g.faltan) return g;
  let xml;
  try { xml = (await Promise.all(annos().slice(-2).map(y => traer('WSLegislativo.asmx/retornarVotacionesXAnno?prmAnno=' + y, limite)))).join(''); }
  catch (e) { if (g) return g; throw e; }
  const lista = bloques(xml, 'Votacion').map(v => ({ id: campo(v, 'Id'), f: fechaISO(campo(v, 'Fecha')), h: campo(v, 'Fecha'), tema: campo(v, 'Descripcion').slice(0, 200), tipo: campo(v, 'Tipo'), res: campo(v, 'Resultado'), si: entero(campo(v, 'TotalSi')), no: entero(campo(v, 'TotalNo')), abst: entero(campo(v, 'TotalAbstencion')) }))
    .filter(v => /^\d+$/.test(v.id) && v.f && v.f >= DESDE).sort((a, b) => b.h.localeCompare(a.h)).slice(0, ULTIMAS);
  const ya = new Map((g ? g.l : []).map(v => [v.id, v.v]));
  const det = await varias(lista, async v => ya.get(v.id) || leerVotos(await traer('WSLegislativo.asmx/retornarVotacionDetalle?prmVotacionID=' + v.id, limite)));
  const l = lista.map(({ h, ...v }, i) => ({ ...v, v: det[i] })).filter(v => v.v && Object.keys(v.v).length);
  return guardar('argos-votos1', { t: Date.now(), l, faltan: lista.length - l.length });
}
function armarFicha(p, a, v) {
  const de = k => a ? a.s.filter(s => s[k].includes(p.id)) : [], breve = s => ({ fecha: s.f, numero: s.n, tipo: s.tipo });
  const si = de('si'), just = de('just'), sin = de('sin'), total = si.length + just.length + sin.length, fechas = [...si, ...just, ...sin].map(s => s.f).sort();
  return {
    persona: p, desde: DESDE, fuente: FUENTE,
    asistencia: a ? { sesiones: total, asistio: si.length, justificadas: just.length, sin_justificacion: sin.length, primera: fechas[0] || null, ultima: fechas[fechas.length - 1] || null, sin_leer: a.faltan, sin_publicar: a.sinPublicar || 0, ausencias: sin.map(breve), consultado: new Date(a.t).toISOString() } : null,
    votos: v ? { sin_leer: v.faltan, consultado: new Date(v.t).toISOString(), lista: v.l.map(x => ({ id: x.id, fecha: x.f, tema: x.tema, boletin: (x.tema.match(/\b\d{3,5}-\d{2}\b/) || [])[0] || null, tipo: x.tipo, resultado: x.res, si: x.si, no: x.no, abst: x.abst, voto: x.v[p.id] || null })) } : null
  };
}
async function ficha(id) {
  if (!/^\d{1,6}$/.test(String(id || ''))) throw Object.assign(new Error('Persona no válida'), { status: 400 });
  const p = (await personas()).l.find(x => x.id === String(id));
  if (!p) throw Object.assign(new Error('Esa persona no figura en el período actual de la Cámara.'), { status: 404 });
  const limite = Date.now() + 40000, [a, v] = await Promise.all([asistencia(limite).catch(() => null), votos(limite).catch(() => null)]);
  if (!a && !v) throw Object.assign(new Error('La Cámara no respondió. Intenta de nuevo en un rato.'), { status: 502 });
  return armarFicha(p, a, v);
}
module.exports = { personas, ficha, _leerPersonas: leerPersonas, _leerAsistencia: leerAsistencia, _leerVotos: leerVotos, _armarFicha: armarFicha, _olvidar: () => memoria.clear() };

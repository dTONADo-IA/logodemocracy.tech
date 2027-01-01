/* Clío · Mis fuentes, y las que propone la comunidad (1 de enero de 2027)
   Cada persona agrega los sitios que usa. Clío los suma a SUS búsquedas y marca cada pieza: «fuente agregada por ti». Nunca pasan por oficiales.
   Lo oficial y la investigación se puede proponer para todos: lo decide una persona, con reglas públicas. La prensa queda en la lista de cada quien.
   Las fuentes de la persona viven solo mientras se responde su solicitud: no se mezclan con las de nadie. */
'use strict';
const { AsyncLocalStorage } = require('async_hooks'), sitio = new AsyncLocalStorage(), Paquetes = require('../../../../assets/js/clio-paquetes'), TOPE = 10;
const CLASES = ['oficial', 'estudio', 'ong', 'prensa'], PROPONE = ['oficial', 'estudio', 'ong'];
const mal = (t, status = 400) => Object.assign(new Error(t), { status });
// Ahí escribe cualquiera: el sitio no dice quién habla. De ellos se trae una página, no el sitio entero.
const ABIERTOS = /(^|\.)(facebook|instagram|twitter|x|tiktok|youtube|youtu|threads|reddit|telegram|t|whatsapp|linkedin|pinterest|medium|blogspot|wordpress|substack|tumblr|wikipedia|google|bing|yahoo|bit|tinyurl|linktr|wixsite|weebly|scribd|issuu|change|logodemocracy)\.(com|me|be|org|ee|ly|net|cl|tech|es|co|ar|br)(\.[a-z]{2})?$/;
function dominioDe(t) {
  let u; t = String(t || '').trim(); try { u = new URL(/^https?:\/\//i.test(t) ? t : 'https://' + t); } catch (e) { throw mal('Escribe la dirección del sitio, por ejemplo www.ejemplo.org'); }
  const h = u.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
  if (h.length > 90 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(h) || /\.(local|internal|lan|home|test|invalid|example|onion|arpa)$/.test(h)) throw mal('Escribe la dirección del sitio, por ejemplo www.ejemplo.org');
  if (ABIERTOS.test(h)) throw mal('En ese sitio puede escribir cualquiera, así que no sirve como fuente completa. Cuando encuentres algo ahí, trae el enlace de esa página a tu cuaderno.');
  return h;
}
const calza = (h, d) => h === d || h.endsWith('.' + d);
// ¿Ya está entre las de Clío?
function yaEsta(d, pais) {
  const x = pais === 'CL' ? (() => { const P = require('./periodista'); return { oficiales: P.OFICIALES, estudios: P.ESTUDIOS, prensa: require('./prensa').MEDIOS_CL }; })() : Paquetes.de(pais); if (!x) return '';
  const k = Object.keys(x.oficiales).concat(Object.keys(x.estudios)).sort((a, b) => b.length - a.length).find(y => calza(d, y) && y.split('.').length > (/^(gob|gov|gub|go)\./.test(y) ? 2 : 1)); return k ? (x.oficiales[k] || x.estudios[k])[0] : x.prensa.find(y => calza(d, y)) || '';
}
const limpio = (t, n) => String(t == null ? '' : t).replace(/[<>\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
function revisar(b, pais) {
  const clase = String(b && b.clase), dominio = dominioDe(b && b.sitio), nombre = limpio(b && b.nombre, 80) || dominio;
  if (!CLASES.includes(clase)) throw mal('Elige qué tipo de fuente es.'); const ya = yaEsta(dominio, pais); if (ya) throw mal(`Clío ya busca ahí: está en su lista como «${ya}».`, 409);
  return { dominio, nombre, clase };
}
/* ---------- durante una solicitud ---------- */
const con = (x, fn) => sitio.run({ suyas: [], comunes: [], clave: null, ...x }, fn), hay = () => sitio.getStore() || { suyas: [], comunes: [], clave: null };
const busca = (l, h) => l.filter(f => calza(h, f.dominio)).sort((a, b) => b.dominio.length - a.dominio.length)[0];
// La pieza que sale de una fuente de la persona. Lo que ella dice que es oficial no pasa por oficial: nadie lo ha revisado.
function fuente(h) {
  const t = busca(hay().suyas, h), c = busca(hay().comunes, h);
  if (c) return { clase: c.clase, medio: c.nombre, porque: 'La propuso una persona que usa Clío, y fue revisada antes de sumarla.' };
  return t ? { clase: t.clase === 'prensa' ? 'prensa' : 'ong', medio: t.nombre + ' (fuente agregada por la persona)', porque: 'La agregaste tú. Clío no ha revisado quién está detrás: compárala con otra.', tuya: true } : null;
}
const dominios = (clases, l) => (l || hay().suyas).filter(f => clases.includes(f.clase)).map(f => f.dominio);
const huella = () => hay().suyas.concat(hay().comunes).map(f => f.dominio).sort().join(',');
// La clave de búsqueda de la persona. Si falla o se acaba, el resto de la solicitud sigue con la de la plataforma.
const claveDe = () => hay().clave || process.env.TAVILY_API_KEY || '', propia = () => !!hay().clave, soltar = () => { const x = sitio.getStore(); if (x) { x.clave = null; x.agotada = true; } };
async function pedirTavily(url, cuerpo, signal) {
  const ir = k => fetch(url, { method: 'POST', signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + k }, body: JSON.stringify(cuerpo) });
  const r = await ir(claveDe()); if (propia() && /^(401|403|429|432|433)$/.test(String(r.status)) && process.env.TAVILY_API_KEY) { const x = hay(); soltar(); if (!x.comun || await x.comun()) return ir(process.env.TAVILY_API_KEY); } return r;
}
/* ---------- lo aprobado para todos, guardado cinco minutos ---------- */
const memoria = new Map();
async function comunes(pais, F = require('../../models/ClioFuente')) {
  const m = memoria.get(pais); if (m && Date.now() - m.t < 3e5) return m.l;
  const l = (await F.find({ pais, 'propuesta.estado': 'aprobada' }).select('dominio nombre clase').limit(300).lean().maxTimeMS(2500)).map(x => ({ dominio: x.dominio, nombre: x.nombre, clase: x.clase })), ya = new Set();
  const v = l.filter(x => !ya.has(x.dominio) && ya.add(x.dominio)); memoria.set(pais, { t: Date.now(), l: v }); return v;
}
const olvidar = () => memoria.clear();
module.exports = { TOPE, CLASES, PROPONE, dominioDe, yaEsta, revisar, limpio, con, fuente, dominios, huella, hay, claveDe, propia, pedirTavily, comunes, olvidar, mal };

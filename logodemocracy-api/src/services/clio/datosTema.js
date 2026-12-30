/* =========================================================
   Clío · Los registros propios de un tema
   Cifras que se consultan en vivo, sin clave, sin buscador y sin IA. Cada una lleva su fecha y se descarta si está vencida:
   el 29 de diciembre de 2026 el IPC de mindicador.cl llevaba un año detenido sin avisar.
     campamentos   Catastro Nacional de Campamentos (Ministerio de Vivienda), del país o de una comuna
     desempleo     tasa nacional (INE y Banco Central, a través de mindicador.cl)
     desempleo_juvenil   personas de 15 a 24 años, por año (Banco Mundial y OIT)
   ========================================================= */
'use strict';
const MINVU = 'https://geoide.minvu.cl/server/rest/services/Catastros/Catastros_campamentos/MapServer/', DIAS = 3, memoria = new Map();
// El servicio del Ministerio a veces demora: se intenta dos veces antes de rendirse.
async function traer(url) { try { return await unaVez(url, 9000); } catch (e) { return unaVez(url, 9000); } }
async function unaVez(url, ms) {
  const c = memoria.get(url); if (c && Date.now() - c.t < DIAS * 864e5) return c.v;
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json', 'User-Agent': 'LogoDemocracy-Clio/1.0' } }); if (!r.ok) throw new Error('HTTP ' + r.status); const v = JSON.parse(await r.text()); if (v && v.error) throw new Error('respuesta'); if (memoria.size > 200) memoria.clear(); memoria.set(url, { t: Date.now(), v }); return v; } finally { clearTimeout(tm); }
}
const miles = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
const contar = (capa, donde, id) => traer(MINVU + capa + '/query?where=' + encodeURIComponent(donde) + '&outStatistics=' + encodeURIComponent(JSON.stringify([{ statisticType: 'count', onStatisticField: id, outStatisticFieldName: 'n' }])) + '&f=json').then(j => { const n = j.features && j.features[0] && j.features[0].attributes.n; if (!Number.isInteger(n)) throw new Error('respuesta'); return n; });
// Solo letras: el nombre va dentro de la consulta.
const comunaDe = t => String(t || '').replace(/^(comuna|ciudad) de /i, '').trim().match(/^[\p{L}' ]{3,40}$/u) ? String(t).replace(/^(comuna|ciudad) de /i, '').trim() : '';
// Si el servicio no responde, la copia con fecha: el 29 de diciembre de 2026 la cifra de Viña del Mar se perdió dos veces sin aviso.
function deCopia(lugar) { const C = require('./data/campamentos.json'), p = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), k = Object.keys(C.comunas).find(x => p(x) === p(lugar)); return k ? C.comunas[k].concat(C.copiado) : null; }
async function campamentos({ lugar }) {
  lugar = String(lugar || '').normalize('NFC');
  const c = comunaDe(lugar).replace(/'/g, "''"); let donde = '', de = 'en Chile', a = 0, b = 0;
  let copia = ''; if (c) { try { [a, b] = await Promise.all([contar(1, "COM='" + c + "' AND EST='VIGENTE'", 'FOLIO'), contar(2, "COMUNA='" + c + "'", 'FOLIO')]); } catch (e) { const g = deCopia(comunaDe(lugar)); if (!g) throw e; [a, b, copia] = g; } if (a || b) { donde = c; de = 'en ' + comunaDe(lugar); } }
  if (!donde) [a, b] = await Promise.all([contar(1, "EST='VIGENTE'", 'FOLIO'), contar(2, '1=1', 'FOLIO')]);
  return { id: 'campamentos', medio: 'Ministerio de Vivienda', url: 'https://www.minvu.gob.cl/catastro-campamentos/', fecha: '2026-02-27', que: `El catastro oficial de 2026 cuenta ${miles(a)} campamentos vigentes ${de}`, cita: `Catastro 2026: ${miles(a)} vigentes. Catastro 2024: ${miles(b)}.` + (copia ? ' Copia del ' + copia.split('-').reverse().join('-') + '.' : ''), porque: 'Es la lista oficial de campamentos. Dice cuántos hay, no cuántas familias esperan una casa.', dice: 'Cada catastro se hizo con sus propias reglas: compara con cuidado.' };
}
async function desempleo({ hoy }) {
  const j = await traer('https://mindicador.cl/api/tasa_desempleo'), l = (j.serie || []).map(x => ({ f: String(x.fecha).slice(0, 10), v: Number(x.valor) })).filter(x => /^\d{4}-\d\d-\d\d$/.test(x.f) && x.v > 0 && x.v < 60), u = l[0];
  if (!u || (Date.parse(hoy) - Date.parse(u.f)) / 864e5 > 130) return null;   // vencido: mejor nada
  const y = l.find(x => x.f.slice(0, 7) === (+u.f.slice(0, 4) - 1) + u.f.slice(4, 7)), p = v => String(v).replace('.', ',') + ' %', M = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], mes = f => M[+f.slice(5, 7) - 1] + ' de ' + f.slice(0, 4);
  return { id: 'desempleo', medio: 'mindicador.cl, con datos del Banco Central', url: 'https://mindicador.cl/', fecha: u.f, que: `El desempleo en Chile era de ${p(u.v)} en ${mes(u.f)}` + (y ? `, y de ${p(y.v)} un año antes` : ''), cita: `Tasa de desempleo: ${p(u.v)} (${mes(u.f)})` + (y ? `; ${p(y.v)} (${mes(y.f)})` : ''), porque: 'Es la cifra del país. No dice qué pasa en una empresa ni en una comuna.', dice: 'Es un promedio de todo el país.' };
}
// El desempleo de los jóvenes no viene en la cifra mensual del país: el INE publica en su boletín solo cuánto cambió. La serie anual la entrega el Banco Mundial, sin clave.
async function desempleo_juvenil({ hoy }) {
  const j = await traer('https://api.worldbank.org/v2/country/CHL/indicator/SL.UEM.1524.ZS?format=json&per_page=12'), l = (Array.isArray(j) && Array.isArray(j[1]) ? j[1] : []).map(x => ({ a: String(x.date), v: Number(x.value) })).filter(x => /^20\d\d$/.test(x.a) && x.v > 0 && x.v < 80).sort((x, y) => y.a.localeCompare(x.a)), u = l[0];
  if (!u || +hoy.slice(0, 4) - +u.a > 3) return null; const z = l.find(x => +x.a === +u.a - 1), p = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',') + ' %';
  return { id: 'desempleo_juvenil', medio: 'Banco Mundial, con estimaciones de la OIT', url: 'https://datos.bancomundial.org/indicador/SL.UEM.1524.ZS?locations=CL', fecha: u.a + '-01-01', anio: true, que: `El desempleo de los jóvenes de 15 a 24 años en Chile fue de ${p(u.v)} en ${u.a}` + (z ? `, y de ${p(z.v)} en ${z.a}` : ''), cita: `Jóvenes de 15 a 24 años que buscan trabajo y no encuentran: ${p(u.v)} (${u.a})` + (z ? `; ${p(z.v)} (${z.a})` : ''), porque: 'Es una estimación anual para comparar países. La cifra del INE puede ser algo distinta.', dice: 'Es un promedio del año y de todo el país.' };
}
const DATOS = { campamentos, desempleo, desempleo_juvenil };
async function datos(b, { hoy = new Date().toISOString().slice(0, 10) } = {}) {
  const ids = (Array.isArray(b && b.datos) ? b.datos : []).filter(x => Object.hasOwn(DATOS, String(x))).slice(0, 3), r = await Promise.allSettled(ids.map(i => DATOS[i]({ lugar: String(b.lugar || '').slice(0, 60), hoy })));
  return { datos: r.map(x => x.value).filter(Boolean), fallas: ids.filter((i, k) => r[k].status === 'rejected'), vencidos: ids.filter((i, k) => r[k].status === 'fulfilled' && !r[k].value) };
}
module.exports = { datos, _comunaDe: comunaDe, DATOS: Object.keys(DATOS) };

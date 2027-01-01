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
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], Pais = require('./pais');
/* La tasa de cada país, de su propio instituto y sin clave. Las dos son trimestrales: { f: primer día del trimestre, v: porcentaje }.
     Argentina  INDEC, por la API de series de datos.gob.ar. Viene como fracción: 0,079 es 7,9 %
     España     INE, encuesta de población activa. Los períodos 19 a 22 son los trimestres 1 a 4 */
const TASA = {
  AR: { medio: 'INDEC, a través de Datos Argentina', url: 'https://datos.gob.ar/series/api/series/?ids=45.2_ECTDT_0_T_33', donde: 'en los aglomerados urbanos de Argentina', pide: async () => ((await traer('https://apis.datos.gob.ar/series/api/series/?ids=45.2_ECTDT_0_T_33&last=8&format=json')).data || []).map(x => ({ f: String(x[0]), v: Math.round(Number(x[1]) * 1000) / 10 })) },
  ES: { medio: 'Instituto Nacional de Estadística', url: 'https://www.ine.es/dyngs/INEbase/es/operacion.htm?c=Estadistica_C&cid=1254736176918&menu=ultiDatos&idp=1254735976595', donde: 'en España', pide: async () => { const j = await traer('https://servicios.ine.es/wstempus/js/ES/DATOS_SERIE/EPA452434?nult=8'); return ((j && (j.Data || j.datos)) || []).map(x => ({ f: `${x.Anyo || x.anyo}-${String(((x.FK_Periodo || x.periodo) - 19) * 3 + 1).padStart(2, '0')}-01`, v: Number(x.Valor !== undefined ? x.Valor : x.valor) })); } }
};
// Brasil publica cada mes el promedio de tres meses. La serie es del IBGE y la entrega el Banco Central, sin clave.
async function desempleoBR(hoy) {
  const l = (await traer('https://api.bcb.gov.br/dados/serie/bcdata.sgs.24369/dados/ultimos/14?formato=json')).map(x => { const m = String(x.data).match(/^\d\d\/(\d\d)\/(20\d\d)$/); return m && { f: `${m[2]}-${m[1]}-01`, v: Number(x.valor) }; }).filter(x => x && x.v > 0 && x.v < 60 && x.f <= hoy).sort((a, b) => b.f.localeCompare(a.f)), u = l[0];
  if (!u || (Date.parse(hoy) - Date.parse(u.f)) / 864e5 > 130) return null; const y = l.find(z => z.f === (+u.f.slice(0, 4) - 1) + u.f.slice(4)), p = v => String(v).replace('.', ',') + ' %', tri = f => 'los tres meses terminados en ' + MESES[+f.slice(5, 7) - 1] + ' de ' + f.slice(0, 4);
  return { id: 'desempleo', medio: 'Banco Central do Brasil, con datos del IBGE', url: 'https://www.ibge.gov.br/explica/desemprego.php', fecha: u.f, que: `El desempleo en Brasil era de ${p(u.v)} en ${tri(u.f)}` + (y ? `, y de ${p(y.v)} un año antes` : ''), cita: `Tasa de desempleo: ${p(u.v)} (${tri(u.f)})` + (y ? `; ${p(y.v)} (${tri(y.f)})` : ''), porque: 'Es la cifra oficial del país. No dice qué pasa en una empresa ni en una ciudad.', dice: 'Es un promedio de todo el país.' };
}
// Perú publica cada mes el promedio de tres meses de Lima. La entrega el Banco Central de Reserva, sin clave: «Nov.2026».
async function desempleoPE(hoy) {
  const a = +hoy.slice(0, 4), C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'se[pt]', 'oct', 'nov', 'dic'], j = await traer(`https://estadisticas.bcrp.gob.pe/estadisticas/series/api/PN38063GM/json/${a - 2}-1/${a}-12`);
  const l = (j.periods || []).map(x => { const m = String(x.name).match(/^(\p{L}{3})\p{L}*\.?\s*(20\d\d)$/u), k = m ? C.findIndex(c => new RegExp('^' + c).test(m[1].toLowerCase())) : -1; return k < 0 ? null : { f: `${m[2]}-${String(k + 1).padStart(2, '0')}-01`, v: Math.round(Number((x.values || [])[0]) * 10) / 10 }; }).filter(x => x && x.v > 0 && x.v < 60 && x.f <= hoy).sort((x, y) => y.f.localeCompare(x.f)), u = l[0];
  if (!u || (Date.parse(hoy) - Date.parse(u.f)) / 864e5 > 160) return null; const y = l.find(z => z.f === (+u.f.slice(0, 4) - 1) + u.f.slice(4)), p = v => String(v).replace('.', ',') + ' %', tri = f => 'los tres meses terminados en ' + MESES[+f.slice(5, 7) - 1] + ' de ' + f.slice(0, 4);
  return { id: 'desempleo', medio: 'Banco Central de Reserva del Perú, con datos del INEI', url: 'https://estadisticas.bcrp.gob.pe/estadisticas/series/mensuales/resultados/PN38063GM/html', fecha: u.f, que: `El desempleo en Lima Metropolitana era de ${p(u.v)} en ${tri(u.f)}` + (y ? `, y de ${p(y.v)} un año antes` : ''), cita: `Tasa de desempleo: ${p(u.v)} (${tri(u.f)})` + (y ? `; ${p(y.v)} (${tri(y.f)})` : ''), porque: 'Es la cifra oficial de Lima. No dice qué pasa en el resto del país ni a quienes trabajan sin contrato.', dice: 'Mide solo la capital.' };
}
// Colombia, Ecuador, Uruguay, Paraguay y Venezuela: la tasa que informa cada país, una vez al año, reunida por el Banco Mundial. Si es vieja no se muestra: la última de Venezuela es de 2020.
async function desempleoAnual(x, hoy) {
  const j = await traer('https://api.worldbank.org/v2/country/' + x.iso3 + '/indicator/SL.UEM.TOTL.NE.ZS?format=json&per_page=12'), l = (Array.isArray(j) && Array.isArray(j[1]) ? j[1] : []).map(z => ({ a: String(z.date), v: Number(z.value) })).filter(z => /^20\d\d$/.test(z.a) && z.v > 0 && z.v < 60).sort((a, b) => b.a.localeCompare(a.a)), u = l[0];
  if (!u || +hoy.slice(0, 4) - +u.a > 2) return null; const z = l.find(y => +y.a === +u.a - 1), p = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',') + ' %';
  return { id: 'desempleo', medio: 'Banco Mundial, con la cifra que informa el país', url: 'https://datos.bancomundial.org/indicador/SL.UEM.TOTL.NE.ZS?locations=' + x.id, fecha: u.a + '-01-01', anio: true, que: `El desempleo en ${x.nombre} fue de ${p(u.v)} en ${u.a}` + (z ? `, y de ${p(z.v)} en ${z.a}` : ''), cita: `Tasa de desempleo: ${p(u.v)} (${u.a})` + (z ? `; ${p(z.v)} (${z.a})` : ''), porque: 'Es la cifra oficial del país. No dice qué pasa en una empresa ni en una ciudad.', dice: 'Es un promedio del año y de todo el país.' };
}
async function desempleoDe(x, hoy) {
  if (x.id === 'BR') return desempleoBR(hoy); if (x.id === 'PE') return desempleoPE(hoy); if (!TASA[x.id]) return desempleoAnual(x, hoy);
  const T = TASA[x.id], l = (await T.pide()).filter(y => /^20\d\d-(01|04|07|10)-01$/.test(y.f) && y.v > 0 && y.v < 60).sort((a, b) => b.f.localeCompare(a.f)), u = l[0]; if (!u || (Date.parse(hoy) - Date.parse(u.f)) / 864e5 > 300) return null;
  const y = l.find(z => z.f === (+u.f.slice(0, 4) - 1) + u.f.slice(4)), p = v => String(Math.round(v * 10) / 10).replace('.', ',') + ' %', tri = f => ['primer', 'segundo', 'tercer', 'cuarto'][(+f.slice(5, 7) - 1) / 3] + ' trimestre de ' + f.slice(0, 4);
  return { id: 'desempleo', medio: T.medio, url: T.url, fecha: u.f, que: `El desempleo ${T.donde} era de ${p(u.v)} en el ${tri(u.f)}` + (y ? `, y de ${p(y.v)} un año antes` : ''), cita: `Tasa de desempleo: ${p(u.v)} (${tri(u.f)})` + (y ? `; ${p(y.v)} (${tri(y.f)})` : ''), porque: 'Es la cifra oficial del país. No dice qué pasa en una empresa ni en una ciudad.', dice: 'Es un promedio de todo el país.' };
}
async function desempleo({ hoy }) {
  if (Pais.actual()) return desempleoDe(Pais.actual(), hoy);
  const j = await traer('https://mindicador.cl/api/tasa_desempleo'), l = (j.serie || []).map(x => ({ f: String(x.fecha).slice(0, 10), v: Number(x.valor) })).filter(x => /^\d{4}-\d\d-\d\d$/.test(x.f) && x.v > 0 && x.v < 60), u = l[0];
  if (!u || (Date.parse(hoy) - Date.parse(u.f)) / 864e5 > 130) return null;   // vencido: mejor nada
  const y = l.find(x => x.f.slice(0, 7) === (+u.f.slice(0, 4) - 1) + u.f.slice(4, 7)), p = v => String(v).replace('.', ',') + ' %', M = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], mes = f => M[+f.slice(5, 7) - 1] + ' de ' + f.slice(0, 4);
  return { id: 'desempleo', medio: 'mindicador.cl, con datos del Banco Central', url: 'https://mindicador.cl/', fecha: u.f, que: `El desempleo en Chile era de ${p(u.v)} en ${mes(u.f)}` + (y ? `, y de ${p(y.v)} un año antes` : ''), cita: `Tasa de desempleo: ${p(u.v)} (${mes(u.f)})` + (y ? `; ${p(y.v)} (${mes(y.f)})` : ''), porque: 'Es la cifra del país. No dice qué pasa en una empresa ni en una comuna.', dice: 'Es un promedio de todo el país.' };
}
// El desempleo de los jóvenes no viene en la cifra mensual del país: el INE publica en su boletín solo cuánto cambió. La serie anual la entrega el Banco Mundial, sin clave.
async function desempleo_juvenil({ hoy }) {
  const x0 = Pais.actual(), iso = x0 ? x0.iso3 : 'CHL', lugar = x0 ? x0.nombre : 'Chile';
  const j = await traer('https://api.worldbank.org/v2/country/' + iso + '/indicator/SL.UEM.1524.ZS?format=json&per_page=12'), l = (Array.isArray(j) && Array.isArray(j[1]) ? j[1] : []).map(x => ({ a: String(x.date), v: Number(x.value) })).filter(x => /^20\d\d$/.test(x.a) && x.v > 0 && x.v < 80).sort((x, y) => y.a.localeCompare(x.a)), u = l[0];
  if (!u || +hoy.slice(0, 4) - +u.a > 3) return null; const z = l.find(x => +x.a === +u.a - 1), p = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',') + ' %';
  return { id: 'desempleo_juvenil', medio: 'Banco Mundial, con estimaciones de la OIT', url: 'https://datos.bancomundial.org/indicador/SL.UEM.1524.ZS?locations=' + (x0 ? x0.id : 'CL'), fecha: u.a + '-01-01', anio: true, que: `El desempleo de los jóvenes de 15 a 24 años en ${lugar} fue de ${p(u.v)} en ${u.a}` + (z ? `, y de ${p(z.v)} en ${z.a}` : ''), cita: `Jóvenes de 15 a 24 años que buscan trabajo y no encuentran: ${p(u.v)} (${u.a})` + (z ? `; ${p(z.v)} (${z.a})` : ''), porque: 'Es una estimación anual para comparar países. La cifra del instituto nacional de estadística puede ser algo distinta.', dice: 'Es un promedio del año y de todo el país.' };
}
const DATOS = { campamentos, desempleo, desempleo_juvenil };
async function datos(b, { hoy = new Date().toISOString().slice(0, 10) } = {}) {
  const ids = (Array.isArray(b && b.datos) ? b.datos : []).filter(x => Object.hasOwn(DATOS, String(x)) && !(x === 'campamentos' && Pais.actual())).slice(0, 3), r = await Promise.allSettled(ids.map(i => DATOS[i]({ lugar: String(b.lugar || '').slice(0, 60), hoy })));
  return { datos: r.map(x => x.value).filter(Boolean), fallas: ids.filter((i, k) => r[k].status === 'rejected'), vencidos: ids.filter((i, k) => r[k].status === 'fulfilled' && !r[k].value) };
}
module.exports = { datos, _comunaDe: comunaDe, DATOS: Object.keys(DATOS) };

/* Céfiro · Cifras de cualquier país que se consultan solas, sin clave, sin buscador y sin IA.
     muertes     muertes en combate: las cuenta UCDP (Uppsala) y las publica el Banco Mundial. CC BY 4.0
     pronostico  VIEWS: muertes esperadas por mes. Se muestra con autor, fecha y qué mide; nunca como predicción de Céfiro
     gasto       gasto militar como parte de la economía: cifras de SIPRI que publica el Banco Mundial. Solo dos años por país: SIPRI permite usar menos del 10 % de una base
     recursos    cuánto de la economía viene de petróleo, gas, minerales y bosques (Banco Mundial). CC BY 4.0 */
'use strict';
const { suNombre: N } = require('./config'), MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], memoria = new Map(), DIA = 864e5;
// Una cifra se pide una vez por semana y queda guardada 60 días: si la fuente tarda o se cae, se muestra la última copia, que lleva su año. El 2 de enero de 2027 el Banco Mundial tardó más de 9 segundos y Céfiro se quedó sin cifras.
const SEMANA = 7 * DIA, copiaDe = url => 'cefiro-dato:' + require('crypto').createHash('sha256').update(url).digest('hex').slice(0, 32);
async function pedirla(url, ms) { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms); try { const r = await fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json', 'User-Agent': 'LogoDemocracy-Cefiro/2.0' } }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); } }
async function traer(url) {
  const g = memoria.get(url); if (g && Date.now() - g.t < DIA) return g.v; const Cache = require('../../models/ClioCache'), clave = copiaDe(url), c = ((await Cache.findOne({ clave }).lean().catch(() => null)) || {}).valor, recuerda = (v, t = Date.now()) => { if (memoria.size > 300) memoria.clear(); memoria.set(url, { t, v }); return v; }; if (c && Date.now() - c.t < SEMANA) return recuerda(c.v);
  try { const v = await pedirla(url, 11000).catch(e => { if (/HTTP 4/.test(e.message)) throw e; return pedirla(url, 16000); }); if (JSON.stringify(v).length < 60000) await Cache.updateOne({ clave }, { $set: { clave, valor: { t: Date.now(), v }, hasta: new Date(Date.now() + 60 * DIA) } }, { upsert: true }).catch(() => {}); return recuerda(v); } catch (e) { if (c) return recuerda(c.v, Date.now() - DIA + 36e5); throw e; }
}
const pct = v => v.toFixed(1).replace('.', ',') + ' %', miles = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.'), BM = (ids, ind, n) => `https://api.worldbank.org/v2/country/${ids.join(';')}/indicator/${ind}?format=json&per_page=200&mrv=${n}`;
// Filas del Banco Mundial: { id, iso3, anio, v }. Si un país no está en su lista, la consulta completa falla: se repite de a uno.
async function banco(ids, ind, n) {
  const leer = j => (Array.isArray(j) && Array.isArray(j[1]) ? j[1].map(f => ({ id: f.country.id, iso3: f.countryiso3code, anio: +f.date, v: f.value })) : null); let l = leer(await traer(BM(ids, ind, n)));
  if (!l && ids.length > 1) l = (await Promise.all(ids.map(x => traer(BM([x], ind, n)).then(leer, () => null)))).flatMap(x => x || []); if (!l || !l.length) throw new Error('sin filas'); return l.filter(f => ids.includes(f.id));
}
const serie = (l, id) => l.filter(f => f.id === id && Number.isFinite(f.v)).sort((a, b) => a.anio - b.anio), indicador = (x, ids) => `https://data.worldbank.org/indicator/${x}?locations=${ids.join('-')}`;
async function muertes(ids) {
  const l = await banco(ids, 'VC.BTL.DETH', 10), anio = Math.max(...l.map(f => f.anio));
  const lineas = ids.map(id => { const s = serie(l, id), u = s.at(-1); if (!l.some(f => f.id === id)) return `${N(id)}: esta fuente no lo incluye`; if (!u) return `${N(id)}: sin muertes registradas desde ${anio - 9}`; const max = s.reduce((a, b) => (b.v > a.v ? b : a)); return `${N(id)}: ${miles(u.v)} en ${u.anio}` + (max.anio !== u.anio ? `; el peor año desde ${anio - 9} fue ${max.anio}, con ${miles(max.v)}` : ''); });
  return { id: 'dato-muertes', titulo: 'Personas muertas en combates', lineas, medio: 'UCDP, a través del Banco Mundial', url: indicador('VC.BTL.DETH', ids), fecha: anio + '-01-01', anio: true, mide: 'Es una cuenta prudente: solo incluye lo que UCDP pudo comprobar, dentro de cada país. Que no haya registro no prueba que no haya violencia.', iso3: Object.fromEntries(l.map(f => [f.id, f.iso3])) };
}
async function pronostico(ids, hoy, iso3) {
  const con = ids.filter(x => iso3[x]); if (!con.length) throw new Error('sin códigos');
  const run = ((await traer('https://api.viewsforecasting.org/')).runs || []).map(r => String(r).match(/^fatalities(\d{3})_(20\d\d)_(0[1-9]|1[0-2])_t(\d\d)$/)).filter(Boolean).sort((a, b) => (a[2] + a[3] + a[1] + a[4]).localeCompare(b[2] + b[3] + b[1] + b[4])).at(-1); if (!run || (Date.parse(hoy) - Date.parse(`${run[2]}-${run[3]}-01`)) / DIA > 150) throw new Error('pronóstico viejo');
  const mes = hoy.slice(0, 7), j = await traer(`https://api.viewsforecasting.org/${run[0]}/cm/sb/main_mean?${con.map(x => 'iso=' + iso3[x]).join('&')}&date_start=${mes}-01&date_end=${mes}-01`), de = ids.map(x => (j.data || []).find(f => f.isoab === iso3[x] && f.year === +mes.slice(0, 4) && f.month === +mes.slice(5))); if (!de.some(Boolean)) throw new Error('sin ese mes');
  return { id: 'dato-pronostico', pronostico: true, titulo: `Pronóstico de VIEWS para ${MESES[+mes.slice(5) - 1]} de ${mes.slice(0, 4)}`, lineas: ids.map((x, i) => `${N(x)}: ${!de[i] ? 'VIEWS no lo incluye' : de[i].main_mean < 1 ? 'menos de una muerte esperada' : 'unas ' + miles(de[i].main_mean) + ' muertes esperadas'}`), medio: 'VIEWS (Uppsala y PRIO)', url: 'https://viewsforecasting.org/', fecha: `${run[2]}-${run[3]}-01`, mes: true, mide: 'Mide muertes por conflictos armados en que participa un Estado, dentro de cada país. Es un pronóstico de VIEWS, no de Céfiro, y puede fallar.' };
}
async function gasto(ids) {
  const l = await banco(ids, 'MS.MIL.XPND.GD.ZS', 11), lineas = ids.map(id => { const s = serie(l, id), b = s.at(-1), a = s.find(f => b && f.anio === b.anio - 10) || s[0]; if (!b) return `${N(id)}: sin cifra publicada`; if (a === b) return `${N(id)}: ${pct(b.v)} en ${b.anio}`; const d = Math.round(b.v * 10) - Math.round(a.v * 10); return `${N(id)}: ${pct(b.v)} en ${b.anio}, ${d ? (d > 0 ? 'más' : 'menos') + ' que el ' + pct(a.v) : 'igual que'} ${d ? 'de ' : 'en '}${a.anio}`; }); if (!ids.some(id => serie(l, id).length)) throw new Error('sin cifras');
  return { id: 'dato-gasto', titulo: 'Gasto militar como parte de la economía', lineas, medio: 'SIPRI, a través del Banco Mundial', url: indicador('MS.MIL.XPND.GD.ZS', ids), fecha: Math.max(...l.filter(f => Number.isFinite(f.v)).map(f => f.anio)) + '-01-01', anio: true, mide: 'No dice para qué se usa. Puede bajar solo porque la economía creció, y hay gobiernos que informan menos de lo que gastan.' };
}
async function recursos(ids, hoy) {
  const l = await banco(ids, 'NY.GDP.TOTL.RT.ZS', 8), lineas = ids.map(id => { const u = serie(l, id).at(-1); return u ? `${N(id)}: ${pct(u.v)} en ${u.anio}` : `${N(id)}: sin cifra publicada`; }), a = Math.max(...l.filter(f => Number.isFinite(f.v)).map(f => f.anio)); if (!Number.isFinite(a)) throw new Error('sin cifras');
  return { id: 'dato-recursos', titulo: 'Cuánto de la economía viene de petróleo, gas, minerales y bosques', lineas, medio: 'Banco Mundial', url: indicador('NY.GDP.TOTL.RT.ZS', ids), fecha: a + '-01-01', anio: true, mide: 'Muestra qué tanto hay en juego. No prueba que una guerra sea por esos recursos.' + (+hoy.slice(0, 4) - a > 3 ? ` Es la última cifra publicada, de ${a}.` : '') };
}
const NOMBRES = { muertes: 'Muertes en combate (UCDP)', pronostico: 'Pronóstico (VIEWS)', gasto: 'Gasto militar (SIPRI)', recursos: 'Recursos naturales (Banco Mundial)' };
// Las muertes van siempre: son el costo. Una cifra que falla no detiene a las demás y queda dicho. De una guerra que ya terminó no se muestran cifras de hoy.
async function datos({ conflicto, manera }, hoy) {
  const ids = conflicto.hasta ? [] : conflicto.partes.slice(0, 8); if (!ids.length) return { lista: [], faltan: [] }; const falla = id => e => { console.warn('[CEFIRO]', id, e.message); return { falta: id }; }, pide = id => !!manera.cifras['dato-' + id];
  const m = muertes(ids).catch(falla('muertes')), r = await Promise.all([m, ...(pide('pronostico') ? [m.then(x => pronostico(ids, hoy, x.iso3 || {})).catch(falla('pronostico'))] : []), ...(pide('recursos') ? [recursos(ids, hoy).catch(falla('recursos'))] : []), ...(pide('gasto') ? [gasto(ids).catch(falla('gasto'))] : [])]);
  return { lista: r.filter(x => !x.falta).map(({ iso3, ...x }) => ({ ...x, pregunta: manera.cifras[x.id] })), faltan: r.filter(x => x.falta).map(x => NOMBRES[x.falta]) };
}
module.exports = { datos, _olvidar: () => memoria.clear() };

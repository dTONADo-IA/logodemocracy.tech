/* Céfiro · Cifras que se consultan solas, sin clave, sin buscador y sin IA.
     gasto       gasto militar como parte de la economía. Son cifras de SIPRI que publica el Banco Mundial: seis años de dos países, muy por debajo del 10 % que SIPRI permite usar
     pronostico  VIEWS: muertes esperadas cada mes por conflictos en que participa un Estado. Se muestra con autor, fecha y qué mide; nunca como predicción de Céfiro */
'use strict';
const { PAISES } = require('./config'), MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
async function traer(url) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000);
  try { const r = await fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json', 'User-Agent': 'LogoDemocracy-Cefiro/1.0' } }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); }
}
const pct = v => v.toFixed(1).replace('.', ',') + ' %';
async function gasto(lados, hoy) {
  const isos = lados.map(x => PAISES[x].iso3), j = await traer(`https://api.worldbank.org/v2/country/${isos.join(';')}/indicator/MS.MIL.XPND.GD.ZS?format=json&per_page=60&mrv=6`);
  const filas = (Array.isArray(j) && Array.isArray(j[1]) ? j[1] : []).map(f => ({ lado: lados[isos.indexOf(f.countryiso3code)], anio: +f.date, v: f.value })).filter(f => f.lado && Number.isFinite(f.v) && f.v > 0 && f.v < 40);
  const series = lados.map(x => ({ lado: x, puntos: filas.filter(f => f.lado === x).sort((a, b) => a.anio - b.anio) })); if (series.some(s => s.puntos.length < 2)) throw new Error('faltan años');
  if (series.some(s => +hoy.slice(0, 4) - s.puntos.at(-1).anio > 3)) throw new Error('cifras viejas');
  const frase = s => { const a = s.puntos[0], b = s.puntos.at(-1), d = Math.round(b.v * 10) - Math.round(a.v * 10); return `${PAISES[s.lado].nombre}: ${pct(b.v)} en ${b.anio}, ${d ? (d > 0 ? 'más' : 'menos') + ' que el ' + pct(a.v) : 'igual que el ' + pct(a.v)} de ${a.anio}`; };
  return { id: 'dato-gasto', senal: 'armas', titulo: 'Gasto militar como parte de la economía', lineas: series.map(frase), medio: 'SIPRI, a través del Banco Mundial', url: 'https://data.worldbank.org/indicator/MS.MIL.XPND.GD.ZS?locations=' + lados.join('-'), fecha: String(j[0] && j[0].lastupdated || '').slice(0, 10) || null, mide: 'Mide cuánto pesa el gasto militar en la economía de cada país. No dice para qué se usa, y puede bajar solo porque la economía creció.', series };
}
async function pronostico(lados, hoy) {
  const runs = ((await traer('https://api.viewsforecasting.org/')).runs || []).map(r => String(r).match(/^fatalities(\d{3})_(20\d\d)_(0[1-9]|1[0-2])_t(\d\d)$/)).filter(Boolean).sort((a, b) => (a[2] + a[3] + a[1] + a[4]).localeCompare(b[2] + b[3] + b[1] + b[4])), run = runs.at(-1); if (!run) throw new Error('sin pronóstico');
  if ((Date.parse(hoy) - Date.parse(`${run[2]}-${run[3]}-01`)) / 864e5 > 150) throw new Error('pronóstico viejo');
  const j = await traer(`https://api.viewsforecasting.org/${run[0]}/cm/sb/main_mean?${lados.map(x => 'iso=' + PAISES[x].iso3).join('&')}&pagesize=200`), ym = hoy.slice(0, 7), l = (j.data || []).map(f => ({ lado: lados.find(x => PAISES[x].iso3 === f.isoab), mes: `${f.year}-${String(f.month).padStart(2, '0')}`, v: Number(f.main_mean) })).filter(f => f.lado && f.v >= 0);
  const mes = [...new Set(l.map(f => f.mes))].sort().find(m => m >= ym), de = lados.map(x => l.find(f => f.lado === x && f.mes === mes)); if (!mes || de.some(x => !x)) throw new Error('faltan países');
  const n = v => (v < 0.1 ? 'casi cero (' + v.toFixed(3).replace('.', ',') + ')' : v.toFixed(1).replace('.', ',')), nombreMes = m => MESES[+m.slice(5) - 1] + ' de ' + m.slice(0, 4);
  return { id: 'dato-pronostico', senal: 'violencia', pronostico: true, titulo: 'Pronóstico de VIEWS para ' + nombreMes(mes), lineas: de.map(f => `${PAISES[f.lado].nombre}: ${n(f.v)} muertes esperadas en el mes`), medio: 'VIEWS (Uppsala y PRIO)', url: 'https://viewsforecasting.org/', fecha: `${run[2]}-${run[3]}-01`, mes: true, mide: 'Mide muertes por conflictos armados en que participa un Estado, dentro de cada país. No mide una guerra entre los dos. Es un pronóstico de VIEWS, no de Céfiro, y puede fallar.' };
}
// Una cifra que falla no detiene a las demás: queda dicho que no respondió.
async function datos(lados, hoy) {
  const r = await Promise.all([['gasto', gasto], ['pronostico', pronostico]].map(([id, f]) => f(lados, hoy).then(d => d, e => { console.warn('[CEFIRO]', id, e.message); return { falta: id }; })));
  return { lista: r.filter(x => !x.falta), faltan: r.filter(x => x.falta).map(x => ({ gasto: 'Gasto militar (Banco Mundial)', pronostico: 'Pronóstico (VIEWS)' }[x.falta])) };
}
module.exports = { datos, _gasto: gasto, _pronostico: pronostico };

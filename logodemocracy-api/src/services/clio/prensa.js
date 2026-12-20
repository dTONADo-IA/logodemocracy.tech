/* =========================================================
   Clío · Prensa de la época
   Busca noticias publicadas cerca de una fecha en GDELT (archivo
   mundial de noticias, abierto y sin clave), solo medios de Chile
   y en español. Cobertura aproximada: desde 2015. Para fechas
   anteriores, Clío entrega búsquedas guiadas para que la persona
   las haga a mano. Una noticia encontrada es un HECHO solo en el
   sentido de que «ese medio publicó eso»; no prueba lo que afirma.
   ========================================================= */
'use strict';
const GDELT = 'https://api.gdeltproject.org/api/v2/doc/doc';
const TAVILY = 'https://api.tavily.com/search';
// Medios chilenos (y salas de prensa del Congreso) donde Tavily busca. Lista fija y revisable.
const MEDIOS_CL = ['latercera.com', 'emol.com', 'biobiochile.cl', 'cooperativa.cl', 'elmostrador.cl', 'ciperchile.cl', 'theclinic.cl',
  'df.cl', 'eldesconcierto.cl', '24horas.cl', 'cnnchile.com', 't13.cl', 'meganoticias.cl', 'lanacion.cl', 'elciudadano.com',
  'radio.uchile.cl', 'interferencia.cl', 'ex-ante.cl', 'lasegunda.com', 'elsiglo.cl', 'chilevision.cl', 'adnradio.cl',
  'publimetro.cl', 'lacuarta.com', 'eldinamo.cl', 'elpais.com', 'camara.cl', 'senado.cl', 'diarioconstitucional.cl', 'ladiscusion.cl',
  'diariofinanciero.cl', 'elsur.cl', 'australtemuco.cl', 'mercuriovalpo.cl', 'soychile.cl', 'radioagricultura.cl', 'tvn.cl'];
// GDELT: su API de documentos no garantiza un archivo completo hacia atrás. Se consulta desde 2017 y, si no
// encuentra nada, se dice que puede no cubrir esas fechas: la falta de resultados no prueba que no hubo noticias.
const DESDE_COBERTURA = '2017-01-01';
const cache = new Map();

const dt = (iso, fin) => iso.replace(/-/g, '') + (fin ? '235959' : '000000');
function sumarDias(iso, n) { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function fechaGdelt(s) { const m = String(s || '').match(/^(\d{4})(\d{2})(\d{2})/); return m ? `${m[1]}-${m[2]}-${m[3]}` : null; }

function consulta(terminos) {
  const t = terminos.map(x => String(x).replace(/["()]/g, '').trim()).filter(x => x.length > 2).slice(0, 5)
    .map(x => (/\s/.test(x) ? `"${x}"` : x));
  if (!t.length) return null;
  return (t.length > 1 ? '(' + t.join(' OR ') + ')' : t[0]) + ' sourcecountry:chile sourcelang:spanish';
}

function busquedasGuiadas(terminos, desde, hasta) {
  const q = terminos.join(' ');
  const md = iso => { const [y, m, d] = iso.split('-'); return `${+m}/${+d}/${y}`; };
  return [
    { nombre: 'Google (solo esas fechas)', url: `https://www.google.com/search?q=${encodeURIComponent(q)}&tbs=cdr:1,cd_min:${encodeURIComponent(md(desde))},cd_max:${encodeURIComponent(md(hasta))}` },
    { nombre: 'Biblioteca Nacional Digital (usa su buscador)', url: 'https://www.bibliotecanacionaldigital.gob.cl/' },
    { nombre: 'Historia de la ley (BCN)', url: `https://www.bcn.cl/historiadelaley/` }
  ];
}

async function buscarTavily(terminos, desde, hasta) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 25000);
  try {
    const r = await fetch(TAVILY, {
      method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.TAVILY_API_KEY },
      body: JSON.stringify({ query: terminos.join(' ') + ' Chile', search_depth: 'basic', topic: 'general', max_results: 20,
        start_date: desde, end_date: hasta, include_domains: MEDIOS_CL, include_answer: false, include_raw_content: false })
    });
    const txt = await r.text();
    if (r.status === 401 || r.status === 403) throw new Error('la clave de Tavily no es válida');
    if (r.status === 429 || r.status === 432 || r.status === 433) throw new Error('se agotaron los créditos de Tavily de este mes');
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = JSON.parse(txt);
    return (j.results || []).map(a => {
      let medio = ''; try { medio = new URL(a.url).hostname.replace(/^www\./, ''); } catch (e) {}
      const f = (a.published_date || '').slice(0, 10); return { titulo: String(a.title || '').trim(), url: a.url, medio, fecha: /^\d{4}-\d{2}-\d{2}$/.test(f) ? f : null, tipo_fecha: f ? 'publicacion' : null, resumen: String(a.content || '').slice(0, 220) };
    });
  } finally { clearTimeout(tm); }
}

async function buscarPrensa({ terminos, fecha, dias = 45, permitirTavily = async () => true }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(fecha || ''))) throw Object.assign(new Error('Fecha no válida'), { status: 400 });
  dias = Math.max(3, Math.min(120, parseInt(dias, 10) || 45));
  const desde = sumarDias(fecha, -dias), hasta = sumarDias(fecha, dias);
  const guiadas = busquedasGuiadas(terminos, desde, hasta);
  if (!terminos.length) throw Object.assign(new Error('Faltan palabras para buscar'), { status: 400 });
  const clave = terminos.join('|') + desde + hasta; const c = cache.get(clave);
  if (c && Date.now() - c.t < 24 * 3600e3) return c.v;
  // 1) Tavily (si hay clave): rango exacto de fechas y solo medios chilenos
  let avisoTavily = null;
  if (process.env.TAVILY_API_KEY && !(await permitirTavily())) avisoTavily = 'Se alcanzó el tope mensual de búsquedas con Tavily; uso el archivo de respaldo.';
  else if (process.env.TAVILY_API_KEY) {
    try {
      const vistos = new Set();
      const deMedioChileno = m => MEDIOS_CL.some(d => m === d || m.endsWith('.' + d));
      const articulos = (await buscarTavily(terminos, desde, hasta))
        .filter(a => a.titulo && /^https?:\/\//.test(a.url || '') && deMedioChileno(a.medio))                 // solo medios de la lista
        .filter(a => !a.fecha || (a.fecha >= desde && a.fecha <= hasta))                                       // fecha dentro del período
        .filter(a => !vistos.has(a.url) && vistos.add(a.url))
        .sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
      // Sin fecha de publicación no se puede saber si es de la época: van aparte, nunca mezcladas con las fechadas.
      const fechados = articulos.filter(a => a.fecha), sinFecha = articulos.filter(a => !a.fecha);
      if (articulos.length) {
        const v = { desde, hasta, cobertura: true, motor: 'Tavily', articulos: fechados, sin_fecha: sinFecha, guiadas,
          aviso: fechados.length ? null : 'Tavily encontró noticias, pero ninguna con fecha de publicación verificable: puede que no sean de la época.' };
        cache.set(clave, { t: Date.now(), v }); return v;
      }
      avisoTavily = 'Tavily no encontró noticias en esos medios y fechas.';
    } catch (e) { avisoTavily = 'Tavily no respondió (' + (e.name === 'AbortError' ? 'tiempo de espera' : e.message) + ').'; }
  }
  // 2) GDELT (desde 2015)
  if (hasta < DESDE_COBERTURA) return { desde, hasta, cobertura: false, articulos: [], guiadas, aviso: (avisoTavily ? avisoTavily + ' ' : '') + 'Para estas fechas, usa las búsquedas guiadas.' };
  const q = consulta(terminos);
  const url = `${GDELT}?query=${encodeURIComponent(q)}&mode=ArtList&format=json&maxrecords=60&sort=DateAsc&startdatetime=${dt(desde)}&enddatetime=${dt(hasta, true)}`;
  // GDELT a veces tarda o limita por ritmo: hasta 2 intentos, 22 s cada uno (la función tiene 60 s)
  let j, ultimo = null;
  for (let intento = 1; intento <= 2 && !j; intento++) {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 22000);
    try {
      const r = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'LogoDemocracy-Clio/1.0' } });
      const txt = await r.text();
      if (r.status === 429) throw new Error('el archivo está limitando las consultas en este momento');
      if (!r.ok) throw new Error('HTTP ' + r.status);
      try { j = JSON.parse(txt); } catch (e) { throw new Error(txt.slice(0, 120) || 'respuesta vacía'); }
    } catch (e) { ultimo = e; if (intento === 1) await new Promise(r => setTimeout(r, 5500)); }
    finally { clearTimeout(tm); }
  }
  if (!j) throw Object.assign(new Error('El archivo de noticias no respondió (' + (ultimo && ultimo.name === 'AbortError' ? 'tiempo de espera' : ultimo ? ultimo.message : 'sin detalle') + '). Usa las búsquedas guiadas o intenta de nuevo en un rato.'), { status: 502, guiadas });
  const vistos = new Set();
  const articulos = (j.articles || []).map(a => ({ titulo: String(a.title || '').trim(), url: a.url, medio: a.domain, fecha: fechaGdelt(a.seendate), tipo_fecha: 'registro_gdelt', idioma: a.language }))
    .filter(a => a.titulo && /^https?:\/\//.test(a.url || '') && !vistos.has(a.titulo.toLowerCase()) && vistos.add(a.titulo.toLowerCase()));
  const v = { desde, hasta, cobertura: true, motor: 'GDELT', consulta: q, articulos, guiadas, aviso: articulos.length ? (avisoTavily ? avisoTavily + ' Te muestro lo que encontró GDELT.' : null) : 'No encontré noticias con esas palabras en esas fechas. GDELT puede no cubrir bien estas fechas: esto no prueba que no hubo noticias. Prueba con otras palabras, amplía el período o usa las búsquedas guiadas.' };
  cache.set(clave, { t: Date.now(), v });
  return v;
}
module.exports = { buscarPrensa, _consulta: consulta };

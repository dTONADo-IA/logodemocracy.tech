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
const cache = new Map(), Pais = require('./pais'), Mias = require('./mias'), medios = () => ((Pais.actual() || {}).prensa || MEDIOS_CL).concat(Mias.dominios(['prensa'])), nombrePais = () => ({ US: 'United States', GB: 'UK', AU: 'Australia', FR: 'France' }[(Pais.actual() || {}).id] || (Pais.actual() || {}).nombre || 'Chile');

const dt = (iso, fin) => iso.replace(/-/g, '') + (fin ? '235959' : '000000');
function sumarDias(iso, n) { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function fechaGdelt(s) { const m = String(s || '').match(/^(\d{4})(\d{2})(\d{2})/); return m ? `${m[1]}-${m[2]}-${m[3]}` : null; }

function consulta(terminos) {
  const t = terminos.map(x => String(x).replace(/["()]/g, '').trim()).filter(x => x.length > 2).slice(0, 5)
    .map(x => (/\s/.test(x) ? `"${x}"` : x));
  if (!t.length) return null;
  return (t.length > 1 ? '(' + t.join(' OR ') + ')' : t[0]) + ' sourcecountry:' + ((Pais.actual() || {}).gdelt || 'chile') + ' sourcelang:' + ({ pt: 'portuguese', en: 'english', fr: 'french' }[(Pais.actual() || {}).lengua] || 'spanish');
}

function busquedasGuiadas(terminos, desde, hasta) {
  const q = terminos.join(' ');
  const md = iso => { const [y, m, d] = iso.split('-'); return `${+m}/${+d}/${y}`; };
  return [
    { nombre: 'Google (solo esas fechas)', url: `https://www.google.com/search?q=${encodeURIComponent(q)}&tbs=cdr:1,cd_min:${encodeURIComponent(md(desde))},cd_max:${encodeURIComponent(md(hasta))}` },
    ...(Pais.actual() ? [] : [{ nombre: 'Biblioteca Nacional Digital (usa su buscador)', url: 'https://www.bibliotecanacionaldigital.gob.cl/' },
    { nombre: 'Historia de la ley (BCN)', url: `https://www.bcn.cl/historiadelaley/` }])
  ];
}

/* ---------- Fecha de publicación cuando el buscador no la trae ----------
   Se toma del enlace (/2019/03/13/) o de los metadatos que el propio medio publica en la noticia.
   Solo se abren páginas de los medios de la lista, también si redirigen. */
const deMedioChileno = m => medios().some(d => m === d || m.endsWith('.' + d));
function hostPermitido(url) { try { const u = new URL(url); return u.protocol === 'https:' && !u.port && deMedioChileno(u.hostname.replace(/^www\./, '')); } catch (e) { return false; } }
function fechaReal(a, m, d) {
  const iso = `${a}-${m}-${d}`, x = new Date(iso + 'T12:00:00Z');
  return !isNaN(x) && x.toISOString().slice(0, 10) === iso && +a >= 1990 && iso <= sumarDias(new Date().toISOString().slice(0, 10), 1) ? iso : null;
}
function fechaDeEnlace(url) { const m = String(url).match(/\/((?:19|20)\d{2})[/-](\d{2})[/-](\d{2})(?=[/-]|$)/); return m ? fechaReal(m[1], m[2], m[3]) : null; }
function fechaDePagina(html) {
  const m = html.match(/<meta[^>]+(?:property|name|itemprop)=["'](?:article:published_time|datePublished|date|DC\.date\.issued)["'][^>]*content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name|itemprop)=["'](?:article:published_time|datePublished)["']/i) ||
    html.match(/"datePublished"\s*:\s*"([^"]+)"/i);
  if (!m) return null;
  const v = m[1].trim(), p = v.match(/^(\d{4})-(\d{2})-(\d{2})/); if (!p) return null;
  // Con zona horaria, se expresa en el día de Chile: una noticia de la noche no debe quedar al día siguiente.
  if (/T.*(Z|[+-]\d{2}:?\d{2})$/.test(v) && !isNaN(new Date(v))) {
    const cl = new Intl.DateTimeFormat('en-CA', { timeZone: Pais.huso(), year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(v)).split('-');
    return fechaReal(cl[0], cl[1], cl[2]);
  }
  return fechaReal(p[1], p[2], p[3]);
}
async function leerPagina(url, signal) {
  for (let salto = 0; salto < 4; salto++) {
    if (!hostPermitido(url)) return null;
    const r = await fetch(url, { signal, redirect: 'manual', headers: { Accept: 'text/html', 'User-Agent': 'Mozilla/5.0 (compatible; LogoDemocracy-Clio/1.0)' } });
    if (r.status >= 300 && r.status < 400) { const l = r.headers.get('location'); if (!l) return null; url = new URL(l, url).href; continue; }
    if (!r.ok) return null;
    if (!r.body || !r.body.getReader) return (await r.text()).slice(0, 600000);
    const lector = r.body.getReader(), dec = new TextDecoder(); let t = '';
    while (t.length < 600000) { const { done, value } = await lector.read(); if (done) break; t += dec.decode(value, { stream: true }); if (fechaDePagina(t)) break; }
    lector.cancel().catch(() => {});
    return t;
  }
  return null;
}
async function fecharArticulos(articulos) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 9000);
  try {
    await Promise.all(articulos.filter(a => !a.fecha).map(async a => {
      let f = fechaDeEnlace(a.url), de = 'enlace';
      if (!f) { de = 'pagina'; try { f = fechaDePagina(await leerPagina(a.url, ctl.signal) || ''); } catch (e) { f = null; } }
      if (f) { a.fecha = f; a.tipo_fecha = 'publicacion'; a.fecha_de = de; }
    }));
  } finally { clearTimeout(tm); }
  return articulos;
}

async function buscarTavily(terminos, desde, hasta) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 25000);
  try {
    const r = await Mias.pedirTavily(TAVILY, { query: terminos.join(' ') + ' ' + nombrePais(), search_depth: 'basic', topic: 'general', max_results: 20,
        start_date: desde, end_date: hasta, include_domains: medios(), include_answer: false, include_raw_content: false }, ctl.signal);
    const txt = await r.text();
    if (r.status === 401 || r.status === 403) throw new Error('la clave de Tavily no es válida');
    if (r.status === 429 || r.status === 432 || r.status === 433) throw new Error('se agotaron los créditos de Tavily de este mes');
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = JSON.parse(txt);
    return (j.results || []).map((a, orden) => {
      let medio = ''; try { medio = new URL(a.url).hostname.replace(/^www\./, ''); } catch (e) {}
      const f = (a.published_date || '').slice(0, 10); return { orden, titulo: String(a.title || '').trim(), url: a.url, medio, fecha: /^\d{4}-\d{2}-\d{2}$/.test(f) ? f : null, tipo_fecha: f ? 'publicacion' : null, resumen: String(a.content || '').slice(0, 420), extracto: String(a.content || '').replace(/\s+/g, ' ').slice(0, 1200) };
    });
  } finally { clearTimeout(tm); }
}

async function buscarPrensa({ terminos, fecha, dias = 45, permitirTavily = async () => true }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(fecha || ''))) throw Object.assign(new Error('Fecha no válida'), { status: 400 });
  dias = Math.max(3, Math.min(400, parseInt(dias, 10) || 45));
  const desde = sumarDias(fecha, -dias), hasta = sumarDias(fecha, dias);
  const guiadas = busquedasGuiadas(terminos, desde, hasta);
  if (!terminos.length) throw Object.assign(new Error('Faltan palabras para buscar'), { status: 400 });
  const clave = nombrePais() + Mias.huella() + terminos.join('|') + desde + hasta; const c = cache.get(clave);
  if (c && Date.now() - c.t < 24 * 3600e3) return c.v;
  // 1) Tavily (si hay clave): rango exacto de fechas y solo medios chilenos
  let avisoTavily = null;
  if (Mias.claveDe() && !(Mias.propia() || await permitirTavily())) avisoTavily = 'Se alcanzó el tope mensual de búsquedas con Tavily; uso el archivo de respaldo.';
  else if (Mias.claveDe()) {
    try {
      const vistos = new Set();
      const hallados = (await buscarTavily(terminos, desde, hasta))
        .filter(a => a.titulo && /^https?:\/\//.test(a.url || '') && deMedioChileno(a.medio))                 // solo medios de la lista
        .filter(a => (Pais.actual() ? !Pais.actual().fuera.test(a.url) : 0) || !Pais.actual() && (!/elpais\.com$/.test(a.medio) || a.medio === 'elpais.com' && (/\/chile\//.test(a.url) || /chile/i.test(a.titulo + ' ' + a.extracto))))   // El País de España: solo lo que trata de Chile
        .filter(a => !vistos.has(a.url) && vistos.add(a.url));
      await fecharArticulos(hallados);
      const articulos = hallados.filter(a => !a.fecha || (a.fecha >= desde && a.fecha <= hasta))               // fecha dentro del período
        .sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
      // Sin fecha de publicación no se puede saber si es de la época: van aparte, nunca mezcladas con las fechadas.
      const fechados = articulos.filter(a => a.fecha), sinFecha = articulos.filter(a => !a.fecha);
      if (articulos.length) {
        const v = { desde, hasta, cobertura: true, motor: 'Tavily', articulos: fechados, sin_fecha: sinFecha, fuera_de_periodo: hallados.length - articulos.length, guiadas,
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
// El buscador rellena con lo que tenga: por «campamentos Viña del Mar» trajo una tienda de vitaminas y panoramas de verano.
// Una noticia queda si su título o su resumen nombra el asunto y, si se preguntó por una comuna, también la comuna.
const sinTilde = s => ' ' + String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
const DE_PASO = /^(noticias?|chile|chilen[oa]s?|recientes?|ultim[oa]s?|sanciones|problemas?|caso|actual|publicos?|publicas?|sobre|para|desde|entre|como|este|esta)$/;
function soloDelTema(v, q, comuna) {
  if (!v || !Array.isArray(v.articulos)) return v; const lugar = comuna ? sinTilde(comuna).trim().split(' ') : [], w = [...new Set(sinTilde(q).trim().split(' '))].filter(x => x.length > 3 && !DE_PASO.test(x) && !lugar.includes(x)), minimo = Math.max(1, Math.round(w.length / 2));
  const sirve = a => { const t = sinTilde(a.titulo + ' ' + (a.extracto || a.resumen || '')); if (comuna && !t.includes(sinTilde(comuna)) && (a.extracto || a.resumen)) return false; return !w.length || w.filter(x => t.includes(' ' + x.slice(0, Math.max(4, x.length - 2)))).length >= (a.extracto || a.resumen ? minimo : 1); };
  const articulos = v.articulos.filter(sirve), sin_fecha = (v.sin_fecha || []).filter(sirve), fuera = v.articulos.length - articulos.length + (v.sin_fecha || []).length - sin_fecha.length;
  return { ...v, articulos, sin_fecha, ...(fuera ? { fuera_de_tema: fuera } : {}), aviso: !articulos.length && !sin_fecha.length && fuera ? 'El buscador trajo noticias, pero ninguna trata de lo que buscas. Prueba con otras palabras u otro período.' : v.aviso };
}
module.exports = { medios, soloDelTema, buscarPrensa, MEDIOS_CL, TAVILY, sumarDias, fecharArticulos, _fechaDeEnlace: fechaDeEnlace, _fechaDePagina: fechaDePagina, _hostPermitido: hostPermitido, _consulta: consulta };

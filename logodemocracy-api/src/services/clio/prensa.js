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
const DESDE_COBERTURA = '2015-03-01';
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

async function buscarPrensa({ terminos, fecha, dias = 15 }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(fecha || ''))) throw Object.assign(new Error('Fecha no válida'), { status: 400 });
  dias = Math.max(3, Math.min(60, parseInt(dias, 10) || 15));
  const desde = sumarDias(fecha, -dias), hasta = sumarDias(fecha, dias);
  const guiadas = busquedasGuiadas(terminos, desde, hasta);
  if (hasta < DESDE_COBERTURA) return { desde, hasta, cobertura: false, articulos: [], guiadas, aviso: 'El archivo de noticias abierto empieza cerca de 2015. Para estas fechas, usa las búsquedas guiadas.' };
  const q = consulta(terminos);
  if (!q) throw Object.assign(new Error('Faltan palabras para buscar'), { status: 400 });
  const clave = q + desde + hasta; const c = cache.get(clave);
  if (c && Date.now() - c.t < 6 * 3600e3) return c.v;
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
  const articulos = (j.articles || []).map(a => ({ titulo: String(a.title || '').trim(), url: a.url, medio: a.domain, fecha: fechaGdelt(a.seendate), idioma: a.language }))
    .filter(a => a.titulo && /^https?:\/\//.test(a.url || '') && !vistos.has(a.titulo.toLowerCase()) && vistos.add(a.titulo.toLowerCase()));
  const v = { desde, hasta, cobertura: true, consulta: q, articulos, guiadas, aviso: articulos.length ? null : 'No encontré noticias con esas palabras en esas fechas. Prueba con otras palabras o amplía el período.' };
  cache.set(clave, { t: Date.now(), v });
  return v;
}
module.exports = { buscarPrensa, _consulta: consulta };

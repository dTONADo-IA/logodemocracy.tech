/* =========================================================
   Clío · Adaptadores de fuentes (Chile) — v0.1
   ESTADO: ESCRITOS, NO PROBADOS EN VIVO. No están conectados a app.js.
   Cada adaptador devuelve objetos con { capa, fuente, url, consultado }
   para cumplir el contrato (docs/clio/CONTRATO_CLIO_v0.md §2 y §11).
   Requiere Node 18+ (fetch nativo).
   ========================================================= */
'use strict';

const ahora = () => new Date().toISOString();

/* ---------- BCN · datos.bcn.cl (SPARQL) ---------- */
const BCN_SPARQL = 'https://datos.bcn.cl/sparql';

function consultaProyectoBCN(boletin) {
  // URI de proyecto: http://datos.bcn.cl/recurso/cl/proyecto-de-ley/{boletin}
  const uri = `http://datos.bcn.cl/recurso/cl/proyecto-de-ley/${boletin}`;
  return `SELECT ?p ?o WHERE { <${uri}> ?p ?o } LIMIT 500`;
}

async function bcnProyecto(boletin) {
  const q = consultaProyectoBCN(boletin);
  const url = `${BCN_SPARQL}?query=${encodeURIComponent(q)}&format=json`;
  const r = await fetch(url, { headers: { Accept: 'application/sparql-results+json' } });
  if (!r.ok) throw new Error(`BCN SPARQL ${r.status}`);
  const j = await r.json();
  return {
    capa: 'HECHO', fuente: 'BCN datos abiertos', url, consultado: ahora(),
    triples: j.results.bindings.map(b => ({ p: b.p.value, o: b.o.value }))
  };
}

/* ---------- Cámara de Diputados · opendata ---------- */
const CAMARA_WS = 'https://opendata.camara.cl/camaradiputados/WServices/WSLegislativo.asmx';

async function camaraVotacionesPorBoletin(boletin) {
  const numero = String(boletin).split('-')[0];
  const url = `${CAMARA_WS}/retornarVotacionesXProyectoLey?prmNumeroBoletin=${encodeURIComponent(numero)}`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Cámara opendata ${r.status}`);
  const xml = await r.text(); // XML: se parsea en la etapa de ingesta (pendiente)
  return { capa: 'HECHO', fuente: 'Cámara opendata', url, consultado: ahora(), xml };
}

/* ---------- Tavily · prensa por hito (solo metadatos, §12) ---------- */
async function tavilyPrensa({ consulta, desde, hasta, dominios = [] }) {
  const clave = process.env.TAVILY_API_KEY;
  if (!clave) throw new Error('Falta TAVILY_API_KEY');
  const r = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${clave}` },
    body: JSON.stringify({
      query: consulta, topic: 'news', max_results: 10,
      start_date: desde, end_date: hasta,
      include_domains: dominios, include_raw_content: false
    })
  });
  if (!r.ok) throw new Error(`Tavily ${r.status}`);
  const j = await r.json();
  // Contrato §12: nunca se guarda el texto completo.
  return (j.results || []).map(x => ({
    capa: 'HECHO', fuente: 'Prensa (vía Tavily)', url: x.url, titular: x.title,
    fecha: x.published_date || null, consultado: ahora(), resumen_propio: null
  }));
}

/* ---------- OpenAlex · estudios (impacto, familia A) ---------- */
async function openAlexEstudios(consulta, { porPagina = 10 } = {}) {
  const clave = process.env.OPENALEX_API_KEY;
  const params = new URLSearchParams({ search: consulta, per_page: String(porPagina) });
  if (clave) params.set('api_key', clave);
  const url = `https://api.openalex.org/works?${params}`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`OpenAlex ${r.status}`);
  const j = await r.json();
  return (j.results || []).map(w => ({
    capa: 'HECHO', fuente: 'OpenAlex', url: w.doi || w.id, titulo: w.title,
    anio: w.publication_year,
    autoria: (w.authorships || []).map(a => a.author && a.author.display_name).filter(Boolean).join(', '),
    consultado: ahora()
  }));
}

/* ---------- Regla de cruce de influencia (§7, I1–I2) ---------- */
function coincidenciasTemporales(hitos, audiencias, ventanaDias = 30) {
  const ms = ventanaDias * 864e5;
  const out = [];
  hitos.forEach(h => {
    const th = Date.parse(h.fecha);
    audiencias.forEach(a => {
      if (Math.abs(Date.parse(a.fecha) - th) <= ms) {
        out.push({
          capa: 'PATRON', tipo: 'coincidencia_temporal', // nunca "influencia"
          hito: h.id, audiencia: a.id, dias: Math.round((Date.parse(a.fecha) - th) / 864e5),
          ventana_dias: ventanaDias
        });
      }
    });
  });
  return out;
}

module.exports = {
  consultaProyectoBCN, bcnProyecto, camaraVotacionesPorBoletin,
  tavilyPrensa, openAlexEstudios, coincidenciasTemporales
};

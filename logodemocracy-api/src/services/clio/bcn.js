/* =========================================================
   Clío · BCN (Biblioteca del Congreso Nacional) · datos abiertos
   Trae desde datos.bcn.cl la tramitación completa de un proyecto
   en AMBAS cámaras (fecha, trámite, tipo de documento, sesión,
   organismo) y el enlace a la ley en LeyChile. Así la tramitación
   del Senado ya no depende de copiar y pegar.
   ========================================================= */
'use strict';
const SPARQL = 'https://datos.bcn.cl/sparql';
const R = 'http://datos.bcn.cl/ontologies/bcn-resources#';
const N = 'http://datos.bcn.cl/ontologies/bcn-norms#';
const DC = 'http://purl.org/dc/elements/1.1/';
const cache = new Map();

async function consultar(q, timeout = 9000) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(`${SPARQL}?query=${encodeURIComponent(q)}&format=json`, { signal: ctl.signal, headers: { Accept: 'application/sparql-results+json', 'User-Agent': 'LogoDemocracy-Clio/1.0' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = JSON.parse(await r.text());
    return (j.results && j.results.bindings || []).map(b => { const o = {}; for (const k in b) o[k] = b[k].value; return o; });
  } finally { clearTimeout(t); }
}

// «SegundoTramiteConstitucional» → «Segundo trámite constitucional»
const ACENTOS = { tramite: 'trámite', comision: 'comisión', camara: 'Cámara', discusion: 'discusión', votacion: 'votación', publicacion: 'publicación', mocion: 'moción', sesion: 'sesión', aprobacion: 'aprobación', modificacion: 'modificación', tramitacion: 'tramitación', resolucion: 'resolución', observacion: 'observación', legislacion: 'legislación', constitucion: 'constitución', informacion: 'información', indicacion: 'indicación', indicaciones: 'indicaciones', particular: 'particular', mixta: 'Mixta', senado: 'Senado', diputados: 'Diputados', ejecutivo: 'Ejecutivo', presidente: 'Presidente', republica: 'República', tribunal: 'Tribunal', constitucional: 'constitucional', oficio: 'oficio', ley: 'ley', codigo: 'código', educacion: 'educación', energia: 'energía', economia: 'economía', politica: 'política', publica: 'pública', publico: 'público', administracion: 'administración', funcion: 'función', proteccion: 'protección', regimen: 'régimen', credito: 'crédito', transito: 'tránsito', mineria: 'minería', hidricos: 'hídricos', hidrico: 'hídrico', camara: 'Cámara', finalizacion: 'finalización', promulgacion: 'promulgación', ratificacion: 'ratificación' };
function etiqueta(uri) {
  if (!uri) return '';
  const local = decodeURIComponent(String(uri).split(/[#/]/).pop() || '');
  const palabras = local.replace(/[-_]+/g, ' ').replace(/([a-záéíóúñ])([A-ZÁÉÍÓÚÑ])/g, '$1 $2').trim().split(/\s+/).map(w => w.toLowerCase());
  const s = palabras.map(w => ACENTOS[w] || w).join(' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function camaraDe(uri) { return /senado/i.test(uri || '') ? 'Senado' : /camara|diputad/i.test(uri || '') ? 'Cámara' : ''; }
function sesionDe(uri) {
  // .../legislatura/369/senado/sesion/ordinaria/52@2021-07-06
  const m = String(uri || '').match(/legislatura\/(\d+)\/([^/]+)\/sesion\/([^/]+)\/([^/@]+)/);
  return m ? `${camaraDe(m[2]) || m[2]} · sesión ${m[3]} ${m[4]} · legislatura ${m[1]}` : '';
}

async function proyectoBCN(boletin) {
  const c = cache.get(boletin); if (c && Date.now() - c.t < 6 * 3600e3) return c.v;
  const P = `<http://datos.bcn.cl/recurso/cl/proyecto-de-ley/${boletin}>`;
  const qT = `SELECT ?t ?fecha ?tc ?tr ?td ?org ?ses ?doc WHERE { ${P} <${R}tieneTramitacion> ?t . ?t <${DC}date> ?fecha .
    OPTIONAL { ?t <${R}tieneTramiteConstitucional> ?tc } OPTIONAL { ?t <${R}tieneTramiteReglamentario> ?tr } OPTIONAL { ?t <${R}tieneTipoDocumento> ?td }
    OPTIONAL { ?t <${R}creadaPor> ?org } OPTIONAL { ?t <${R}tieneSesion> ?ses } OPTIONAL { ?t <${R}esParteDe> ?doc } } ORDER BY ?fecha`;
  const qP = `SELECT ?p ?o WHERE { ${P} ?p ?o . FILTER(?p IN (<${N}leychileCode>, <${N}hasHtmlDocument>, <${R}tieneMateria>, <${DC}title>, <http://xmlns.com/foaf/0.1/isPrimaryTopicOf>)) }`;
  const [filas, props] = await Promise.all([consultar(qT), consultar(qP)]);
  if (!filas.length && !props.length) { cache.set(boletin, { t: Date.now(), v: null }); return null; }
  const vistos = new Set();
  const tramites = filas.filter(f => { const k = f.t; if (vistos.has(k)) return false; vistos.add(k); return true; }).map((f, i) => {
    const doc = etiqueta(f.td), reg = etiqueta(f.tr);
    const descripcion = [doc, reg && reg !== doc ? reg : ''].filter(Boolean).join(' · ') || 'Trámite';
    return { i, fecha: String(f.fecha).slice(0, 10), descripcion, etapa: etiqueta(f.tc), camara: camaraDe(f.org) || camaraDe(f.ses), sesion: sesionDe(f.ses), doc: f.doc || null };
  }).filter(t => /^\d{4}-\d{2}-\d{2}$/.test(t.fecha));
  const v = {
    recurso: `http://datos.bcn.cl/recurso/cl/proyecto-de-ley/${boletin}`,
    leychile: (props.find(p => p.p === N + 'hasHtmlDocument') || {}).o || null,
    sil: (props.find(p => p.p === 'http://xmlns.com/foaf/0.1/isPrimaryTopicOf') || {}).o || null,
    materias: props.filter(p => p.p === R + 'tieneMateria').map(p => etiqueta(p.o)).filter(Boolean),
    tramites
  };
  cache.set(boletin, { t: Date.now(), v });
  return v;
}
module.exports = { proyectoBCN, _etiqueta: etiqueta, _sesionDe: sesionDe };

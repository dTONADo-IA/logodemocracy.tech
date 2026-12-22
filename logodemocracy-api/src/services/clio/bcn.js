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

const dormir = ms => new Promise(r => setTimeout(r, ms));
// La BCN responde 429 cuando recibe muchas consultas seguidas: se reintenta con espera creciente
// (o la que indique la BCN, hasta 4 s) antes de declarar que no respondió.
// «limite» es la hora máxima para terminar: el servidor corta a los 60 segundos.
async function consultar(q, timeout = 8000, intentos = 3, limite = Date.now() + 26000) {
  for (let i = 1; ; i++) {
    timeout = Math.min(timeout, limite - Date.now()); if (timeout < 500) throw Object.assign(new Error('tiempo de espera'), { name: 'AbortError' });
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeout);
    try {
      const r = await fetch(`${SPARQL}?query=${encodeURIComponent(q)}&format=json`, { signal: ctl.signal, headers: { Accept: 'application/sparql-results+json', 'User-Agent': 'LogoDemocracy-Clio/1.0' } });
      if ((r.status === 429 || r.status >= 500) && i < intentos) {
        const ra = parseInt(r.headers.get('retry-after') || '', 10);
        await dormir(Math.min(4000, Number.isFinite(ra) ? ra * 1000 : 1200 * i)); continue;
      }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = JSON.parse(await r.text());
      return (j.results && j.results.bindings || []).map(b => { const o = {}; for (const k in b) o[k] = b[k].value; return o; });
    } catch (e) {
      if (e.name !== 'AbortError' || i >= intentos) throw e;   // si se demoró, se reintenta
    } finally { clearTimeout(t); }
  }
}

// «SegundoTramiteConstitucional» → «Segundo trámite constitucional»
const ACENTOS = { tramite: 'trámite', comision: 'comisión', camara: 'Cámara', discusion: 'discusión', votacion: 'votación', publicacion: 'publicación', mocion: 'moción', sesion: 'sesión', aprobacion: 'aprobación', modificacion: 'modificación', tramitacion: 'tramitación', resolucion: 'resolución', observacion: 'observación', legislacion: 'legislación', constitucion: 'constitución', informacion: 'información', indicacion: 'indicación', indicaciones: 'indicaciones', particular: 'particular', mixta: 'Mixta', senado: 'Senado', diputados: 'Diputados', ejecutivo: 'Ejecutivo', presidente: 'Presidente', republica: 'República', tribunal: 'Tribunal', constitucional: 'constitucional', oficio: 'oficio', ley: 'ley', codigo: 'código', educacion: 'educación', energia: 'energía', economia: 'economía', politica: 'política', publica: 'pública', publico: 'público', administracion: 'administración', funcion: 'función', proteccion: 'protección', regimen: 'régimen', credito: 'crédito', transito: 'tránsito', mineria: 'minería', hidricos: 'hídricos', hidrico: 'hídrico', finalizacion: 'finalización', promulgacion: 'promulgación', ratificacion: 'ratificación', version: 'versión', unica: 'única', unico: 'único', revision: 'revisión', sustitutiva: 'sustitutiva', corte: 'Corte', suprema: 'Suprema', hacienda: 'Hacienda' };
const VACIOS = /^(nulo|null|ninguno|sin ?dato|desconocido|n\/a)$/i; // valores vacíos de la BCN: no son un nombre
function etiqueta(uri) {
  if (!uri) return '';
  const local = decodeURIComponent(String(uri).split(/[#/]/).pop() || '');
  if (!local.trim() || VACIOS.test(local.trim())) return '';
  const palabras = local.replace(/[-_]+/g, ' ')
    .replace(/([a-záéíóúñ])([A-ZÁÉÍÓÚÑ])/g, '$1 $2')               // «oficioLey» → «oficio Ley»
    .replace(/([A-ZÁÉÍÓÚÑ])([A-ZÁÉÍÓÚÑ][a-záéíóúñ])/g, '$1 $2')    // «AComision» → «A Comision»
    .trim().split(/\s+/).map(w => w.toLowerCase());
  const s = palabras.map(w => ACENTOS[w] || w).join(' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function camaraDe(uri) { return /senado/i.test(uri || '') ? 'Senado' : /camara|diputad/i.test(uri || '') ? 'Cámara' : ''; }
function sesionDe(uri) {
  // .../legislatura/369/senado/sesion/ordinaria/52@2021-07-06
  const m = String(uri || '').match(/legislatura\/(\d+)\/([^/]+)\/sesion\/([^/]+)\/([^/@]+)/);
  return m ? `${camaraDe(m[2]) || m[2]} · sesión ${m[3]} ${m[4]} · legislatura ${m[1]}` : '';
}

// Caché compartida (base de datos), si está conectada. Si no, solo la memoria de esta instancia.
function cacheBD() {
  try { const m = require('mongoose'); return m.connection.readyState === 1 ? require('../../models/ClioCache') : null; } catch (e) { return null; }
}
const HORAS_CACHE = 24, DIAS_RESPALDO = 180;
// Si la BCN no responde, se usa la última copia guardada (con su fecha) en vez de dejar el expediente sin cronología.
async function proyectoBCN(boletin) {
  try { return await traerBCN(boletin); }
  catch (e) {
    const BD = cacheBD(); if (!BD) throw e;
    const g = await BD.findOne({ clave: 'bcn3:' + boletin }).lean().catch(() => null);
    if (!g || !g.valor || !g.valor.v) throw e;
    return { ...g.valor.v, guardado: new Date(g.valor.t).toISOString() };
  }
}
async function traerBCN(boletin) {
  const c = cache.get(boletin); if (c && Date.now() - c.t < HORAS_CACHE * 3600e3) return c.v;
  const BD = cacheBD();
  if (BD) { try { const g = await BD.findOne({ clave: 'bcn3:' + boletin }).lean(); if (g && g.valor && Date.now() - g.valor.t < HORAS_CACHE * 3600e3) { cache.set(boletin, { t: g.valor.t, v: g.valor.v }); return g.valor.v; } } catch (e) {} }
  const P = `<http://datos.bcn.cl/recurso/cl/proyecto-de-ley/${boletin}>`;
  const qT = `SELECT ?t ?fecha ?tc ?tr ?td ?org ?ses ?doc WHERE { ${P} <${R}tieneTramitacion> ?t . ?t <${DC}date> ?fecha .
    OPTIONAL { ?t <${R}tieneTramiteConstitucional> ?tc } OPTIONAL { ?t <${R}tieneTramiteReglamentario> ?tr } OPTIONAL { ?t <${R}tieneTipoDocumento> ?td }
    OPTIONAL { ?t <${R}creadaPor> ?org } OPTIONAL { ?t <${R}tieneSesion> ?ses } OPTIONAL { ?t <${R}esParteDe> ?doc } } ORDER BY ?fecha`;
  const qP = `SELECT ?p ?o WHERE { ${P} ?p ?o . FILTER(?p IN (<${N}leychileCode>, <${N}hasHtmlDocument>, <${R}tieneMateria>, <${DC}title>, <http://xmlns.com/foaf/0.1/isPrimaryTopicOf>)) }`;
  // La ley publicada (número y fechas) se obtiene de la norma que comparte el código de LeyChile con el proyecto.
  const qN = `SELECT ?num ?pub ?prom WHERE { ${P} <${N}leychileCode> ?c . ?n <${N}leychileCode> ?c . ?n <${N}hasNumber> ?num .
    OPTIONAL { ?n <${N}publishDate> ?pub } OPTIONAL { ?n <${N}promulgationDate> ?prom } } LIMIT 20`;
  // En serie, no en paralelo: menos consultas simultáneas a la BCN.
  const limite = Date.now() + 26000;
  const filas = await consultar(qT, 8000, 3, limite);
  const props = await consultar(qP, 8000, 3, limite);
  let normas = []; try { if (props.some(p => p.p === N + 'leychileCode')) normas = await consultar(qN, 7000, 2, limite); } catch (e) { normas = []; }
  if (!filas.length && !props.length) { cache.set(boletin, { t: Date.now(), v: null }); return null; }
  const vistos = new Set();
  const tramites = filas.filter(f => { const k = f.t; if (vistos.has(k)) return false; vistos.add(k); return true; }).map((f, i) => {
    const doc = etiqueta(f.td), reg = etiqueta(f.tr);
    const descripcion = [doc, reg && reg !== doc ? reg : ''].filter(Boolean).join(' · ') || 'Trámite';
    // En la BCN, la sesión de un oficio es aquella en que la cámara que lo RECIBE «da cuenta» de él, no la que lo envía.
    // Por eso un oficio no se atribuye a una cámara: se informa dónde se recibió, que es lo que el dato dice.
    const esOficio = /^oficio/i.test(doc) || /^oficio/i.test(reg);
    const enSesion = camaraDe(f.ses) || camaraDe(f.org);
    return { i, fecha: String(f.fecha).slice(0, 10), descripcion, etapa: etiqueta(f.tc),
      camara: esOficio ? '' : enSesion, recibe: esOficio ? enSesion || null : null, sesion: sesionDe(f.ses), doc: f.doc || null };
  }).filter(t => /^\d{4}-\d{2}-\d{2}$/.test(t.fecha));
  const fechasPub = normas.map(x => String(x.pub || '').slice(0, 10)).filter(f => /^\d{4}-\d{2}-\d{2}$/.test(f)).sort();
  const norma = normas.length ? {
    numero: String(normas[0].num || '').replace(/\D/g, '') || null,
    fecha_publicacion: fechasPub[0] || null,
    fecha_promulgacion: (normas.map(x => String(x.prom || '').slice(0, 10)).filter(f => /^\d{4}-\d{2}-\d{2}$/.test(f)).sort()[0]) || null
  } : null;
  const v = {
    norma,
    recurso: `http://datos.bcn.cl/recurso/cl/proyecto-de-ley/${boletin}`,
    leychile: (props.find(p => p.p === N + 'hasHtmlDocument') || {}).o || null,
    sil: (props.find(p => p.p === 'http://xmlns.com/foaf/0.1/isPrimaryTopicOf') || {}).o || null,
    materias: props.filter(p => p.p === R + 'tieneMateria').map(p => etiqueta(p.o)).filter(Boolean),
    tramites
  };
  cache.set(boletin, { t: Date.now(), v });
  if (BD && tramites.length) { try { await BD.updateOne({ clave: 'bcn3:' + boletin }, { $set: { valor: { t: Date.now(), v }, hasta: new Date(Date.now() + DIAS_RESPALDO * 86400e3) } }, { upsert: true }); } catch (e) {} }
  return v;
}
module.exports = { proyectoBCN, _etiqueta: etiqueta, _sesionDe: sesionDe };

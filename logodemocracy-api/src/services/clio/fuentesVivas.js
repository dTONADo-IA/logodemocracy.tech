/* =========================================================
   Clío · Fuentes en vivo (Chile) — v1
   Arma el "esqueleto" de un expediente desde datos oficiales:
   Senado (tramitación de ambas cámaras + votaciones del Senado),
   Cámara (votaciones de la Cámara) y BCN (búsqueda por tema).
   Todo lo que sale de aquí es HECHO (con fuente), PATRON (cálculo
   repetible) u OPACIDAD (lo que no se puede saber). Nunca HIPOTESIS.
   Contrato: docs/clio/CONTRATO_CLIO_v0.md §2, §7, §9.
   ========================================================= */
'use strict';

const TIMEOUT_MS = 6000; // Vercel Hobby corta a los 10 s
const SENADO_WS = 'https://tramitacion.senado.cl/wspublico/tramitacion.php';
const CAMARA_WS = 'https://opendata.camara.cl/camaradiputados/WServices/WSLegislativo.asmx';
const BCN_SPARQL = 'https://datos.bcn.cl/sparql';
const LOBBY_DESDE = '2014-11-28';      // Ley 20.730: registros públicos desde esta fecha
const FINANCIAMIENTO_DESDE = '2016-04-21'; // Ley 20.900: fin de los aportes reservados

const ahora = () => new Date().toISOString();

/* ---------- utilidades XML tolerantes (sin dependencias) ---------- */
function limpiar(s) {
  if (s == null) return '';
  return String(s)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}
// Contenido de cada <nombre>…</nombre> del nivel más externo. Cuenta las aperturas y cierres del mismo
// nombre, así una etiqueta anidada con el mismo nombre no corta el bloque antes de tiempo.
function bloques(xml, nombre) {
  const s = String(xml || '');
  const re = new RegExp('<(/?)(?:[\\w-]+:)?' + nombre + '(?=[\\s>/])[^>]*?(/?)>', 'gi');
  const out = []; let m, prof = 0, inicio = -1;
  while ((m = re.exec(s))) {
    const cierre = m[1] === '/', autocierre = m[2] === '/';
    if (autocierre && !cierre) { if (prof === 0) out.push(''); continue; }
    if (!cierre) { if (prof === 0) inicio = re.lastIndex; prof++; }
    else if (prof > 0) { prof--; if (prof === 0) out.push(s.slice(inicio, m.index)); }
  }
  return out;
}
function campo(xml, ...nombres) {
  for (const n of nombres) { const b = bloques(xml, n); if (b.length) return limpiar(b[0]); }
  return '';
}
function num(s) { const n = parseInt(String(s || '').replace(/[^\d-]/g, ''), 10); return Number.isFinite(n) ? n : null; }
function fechaValida(y, mo, d) {
  const f = new Date(Date.UTC(+y, +mo - 1, +d));
  return f.getUTCFullYear() === +y && f.getUTCMonth() === +mo - 1 && f.getUTCDate() === +d && +y >= 1900 && +y <= 2100;
}
// Devuelve AAAA-MM-DD solo si la fecha existe en el calendario (31/02 o 30/02 se rechazan).
function fechaISO(s) {
  s = String(s || '').trim();
  let m = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
  if (m) return fechaValida(m[3], m[2], m[1]) ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m && fechaValida(m[1], m[2], m[3]) ? `${m[1]}-${m[2]}-${m[3]}` : null;
}
// ¿El boletín «b» es el mismo proyecto que «full» (AAAA-NN)? Si «b» trae sufijo, se compara completo.
function mismoBoletin(b, full) {
  const x = normalizarBoletin(b), y = normalizarBoletin(full);
  if (!x || !y) return false;
  return x.numero === y.numero && (!x.sufijo || !y.sufijo || String(+x.sufijo) === String(+y.sufijo));
}
const dias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

async function traer(url, opciones = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), opciones.timeout || TIMEOUT_MS);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'LogoDemocracy-Clio/1.0', ...(opciones.headers || {}) } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    // El Senado responde en ISO-8859-1: se decodifica según lo que declare.
    const buf = Buffer.from(await r.arrayBuffer());
    const tipo = String(r.headers && r.headers.get ? r.headers.get('content-type') || '' : '');
    const cab = buf.subarray(0, 200).toString('latin1');
    const latin = /iso-8859-1|latin1|windows-1252/i.test(tipo + ' ' + cab);
    return new TextDecoder(latin ? 'windows-1252' : 'utf-8').decode(buf);
  } finally { clearTimeout(t); }
}

/* ---------- boletín ---------- */
function normalizarBoletin(texto) {
  const m = String(texto || '').toLowerCase().replace(/bolet[ií]n|n[°º]|nro\.?|\s/g, '')
    .match(/^(\d{1,2}\.\d{3}|\d{2,5})(?:-(\d{1,2}))?$/);
  if (!m) return null;
  return { numero: m[1].replace('.', ''), sufijo: m[2] || null };
}
const urlSenadoHumano = b => `https://tramitacion.senado.cl/appsenado/templates/tramitacion/index.php?boletin_ini=${encodeURIComponent(b)}`;
// Sin el número interno del proyecto (prmID) la página de la Cámara sale en blanco.
const urlCamaraHumano = (b, id, pagina = 'tramitacion') => `https://www.camara.cl/legislacion/ProyectosDeLey/${pagina}.aspx?${/^\d+$/.test(String(id || '')) ? 'prmID=' + id + '&' : ''}prmBOLETIN=${encodeURIComponent(b)}`;

/* ---------- Senado ----------
   El servicio del Senado está detrás de una verificación "soy humano" (Cloudflare),
   así que Clío no lo consulta solo: la persona lo abre, copia y pega, y Clío lo lee. */
const SENADO_DESDE = '2012-11-27'; // "Datos Abiertos Legislativos", en vigencia desde esa fecha
const urlSenadoXML = n => `${SENADO_WS}?boletin=${encodeURIComponent(n)}`;
function leerSenadoXML(xml) {
  const p = bloques(xml, 'proyecto')[0] || xml;
  const d = bloques(p, 'descripcion')[0] || p.split(/<tramitacion/i)[0];
  const autores = bloques(bloques(p, 'autores')[0] || '', 'autor').map(a => campo(a, 'PARLAMENTARIO', 'parlamentario') || limpiar(a)).filter(Boolean);
  const tramites = bloques(bloques(p, 'tramitacion')[0] || p, 'tramite').map((t, i) => ({
    i, fecha: fechaISO(campo(t, 'FECHA', 'fecha')),
    descripcion: campo(t, 'DESCRIPCIONTRAMITE', 'descripciontramite'),
    etapa: campo(t, 'ETAPDESCRIPCION', 'etapdescripcion'),
    camara: campo(t, 'CAMARATRAMITE', 'camaratramite'),
    sesion: campo(t, 'SESION', 'sesion')
  })).filter(t => t.fecha && t.descripcion);
  const votaciones = bloques(bloques(p, 'votaciones')[0] || p, 'votacion').map((v, i) => ({
    id: 'VS' + (i + 1), camara: 'Senado', fecha: fechaISO(campo(v, 'FECHA', 'fecha')),
    tema: campo(v, 'TEMA', 'tema'), etapa: campo(v, 'ETAPA', 'etapa'), tipo: campo(v, 'TIPOVOTACION', 'tipovotacion'),
    quorum: campo(v, 'QUORUM', 'quorum'),
    si: num(campo(v, 'SI', 'si')), no: num(campo(v, 'NO', 'no')), abst: num(campo(v, 'ABSTENCION', 'abstencion')), pareo: num(campo(v, 'PAREO', 'pareo')),
    nominal: bloques(bloques(v, 'DETALLE_VOTACION')[0] || '', 'VOTO').map(x => ({ nombre: campo(x, 'PARLAMENTARIO', 'parlamentario'), voto: campo(x, 'SELECCION', 'seleccion') })).filter(x => x.nombre)
  })).filter(v => v.fecha && v.si != null);
  return {
    boletin: campo(d, 'boletin'), titulo: campo(d, 'titulo'),
    fecha_ingreso: fechaISO(campo(d, 'fecha_ingreso')), iniciativa: campo(d, 'iniciativa'), camara_origen: campo(d, 'camara_origen'),
    etapa: campo(d, 'etapa'), subetapa: campo(d, 'subetapa'), estado: campo(d, 'estado'),
    ley: campo(d, 'leynro'), fecha_publicacion: fechaISO(campo(d, 'diariooficial')), urgencia: campo(d, 'urgencia_actual'),
    link_mocion: campo(d, 'link_mensaje_mocion'), autores, tramites, votaciones
  };
}
// Texto copiado de la página (sin etiquetas): se rescatan las líneas que empiezan con una fecha.
function leerSenadoTexto(texto) {
  const t = String(texto).replace(/\r/g, '').replace(/[ \t]+/g, ' ');
  const RE = /(\d{1,2})\/(\d{1,2})\/(\d{4})/g; const marcas = []; let m;
  while ((m = RE.exec(t))) { const f = fechaISO(m[0]); if (f && +m[3] >= 1950) marcas.push({ i: m.index, fin: RE.lastIndex, fecha: f }); }
  const vistos = new Set(), out = [];
  marcas.forEach((k, j) => {
    let desc = t.slice(k.fin, j + 1 < marcas.length ? marcas[j + 1].i : t.length)
      .replace(/\d+\/\d+\s*$/, '')            // número de sesión pegado a la fecha siguiente (ej. «2/359»)
      .replace(/\s*\n\s*/g, ' · ').replace(/^[\s·|:\-]+|[\s·|:\-]+$/g, '').trim();
    if (!desc || desc.length < 3) return;
    // Separar «descripción · etapa · cámara» cuando el texto viene todo junto
    const ETAPA = /(Primer|Segundo|Tercer|Cuarto)\s+trámite\s+constitucional|Comisión\s+Mixta|Trámite\s+finalización[^·]*|Tribunal\s+Constitucional|Veto/i;
    const me = desc.match(ETAPA); let etapa = '', camara = '';
    if (me) {
      etapa = me[0].trim();
      const resto = desc.slice(me.index + me[0].length);
      camara = /diputad/i.test(resto) ? 'Cámara' : /senado/i.test(resto) ? 'Senado' : '';
      desc = desc.slice(0, me.index).replace(/[\s·.]+$/, '');
    }
    desc = limpiar(desc).replace(/\s{2,}/g, ' ').trim();
    if (!desc) return;
    const kk = k.fecha + desc.slice(0, 60); if (vistos.has(kk)) return; vistos.add(kk);
    out.push({ i: out.length, fecha: k.fecha, descripcion: desc.slice(0, 300), etapa, camara, sesion: '', _conEtapa: !!me });
  });
  // Si hay varios trámites con etapa, se descartan los fragmentos sin etapa (encabezado, votos sueltos)
  const conEtapa = out.filter(x => x._conEtapa);
  return (conEtapa.length >= 3 ? conEtapa : out).slice(0, 400).map((x, i) => { const { _conEtapa, ...y } = x; return { ...y, i }; });
}
function leerSenadoPegado(texto) {
  const t = String(texto || '').slice(0, 2e6);
  const incompleto = /<\s*(proyecto|proyectos)\b/i.test(t) && !/<\/\s*proyectos?\s*>\s*$/i.test(t.trim());
  if (/<\s*(proyecto|tramite|descripcion)\b/i.test(t)) {
    const s = leerSenadoXML(t);
    if (s.tramites.length || s.votaciones.length) return { formato: 'xml', incompleto, ...s };
    // XML sin trámites ni votaciones: se conserva lo que sí trae (boletín, título) y se avisa si está cortado.
    if (incompleto || s.boletin || s.titulo) return { formato: 'xml', incompleto: incompleto || true, ...s };
  }
  // Texto plano (página vista en el navegador): "Boletín", título y trámites con fecha.
  const tramites = leerSenadoTexto(t);
  const mb = t.match(/(?<!\d)(\d{3,5}-\d{1,2})(?!\d)/);
  return { formato: 'texto', incompleto: false, boletin: mb ? mb[1] : '', titulo: '', autores: [], tramites, votaciones: [] };
}
async function senadoProyecto(numero) { // se mantiene por si el Senado vuelve a abrir su servicio
  const url = urlSenadoXML(numero);
  const s = leerSenadoXML(await traer(url));
  return s.boletin ? { url, ...s } : null;
}

/* ---------- Cámara: ficha + votaciones (requiere boletín completo, ej. 7543-12) ---------- */
function nombreDiputado(x) { return [campo(x, 'Nombre'), campo(x, 'ApellidoPaterno'), campo(x, 'ApellidoMaterno')].filter(Boolean).join(' '); }
async function camaraProyecto(boletin) {
  const url = `${CAMARA_WS}/retornarVotacionesXProyectoLey?prmNumeroBoletin=${encodeURIComponent(boletin)}`;
  const xml = await traer(url, { timeout: 8000 });
  if (/xsi:nil="true"/.test(xml.slice(0, 400)) || !bloques(xml, 'NumeroBoletin').length) return null;
  const sinVot = xml.replace(/<Votaciones[\s\S]*<\/Votaciones>/i, '');
  const autores = bloques(sinVot, 'ParlamentarioAutor').map(a => nombreDiputado(bloques(a, 'Diputado')[0] || a)).filter(Boolean);
  const materias = bloques(sinVot, 'Materia').map(m => campo(m, 'Nombre') || limpiar(m)).filter(Boolean);
  const votaciones = bloques(xml, 'VotacionProyectoLey').map((v, i) => ({
    id: 'VC' + campo(v, 'Id'), idCamara: campo(v, 'Id'), camara: 'Cámara', fecha: fechaISO(campo(v, 'Fecha')),
    tema: campo(v, 'Articulo') || campo(v, 'Descripcion'), etapa: campo(v, 'TramiteConstitucional'), reglamentario: campo(v, 'TramiteReglamentario'),
    tipo: campo(v, 'TipoVotacionProyectoLey'), quorum: campo(v, 'Quorum'), resultado: campo(v, 'Resultado'),
    si: num(campo(v, 'TotalSi')), no: num(campo(v, 'TotalNo')), abst: num(campo(v, 'TotalAbstencion')), dispensados: num(campo(v, 'TotalDispensado')), nominal: []
  })).filter(v => v.fecha && v.si != null);
  return {
    url, id: campo(sinVot, 'Id'), boletin: campo(sinVot, 'NumeroBoletin'), titulo: campo(sinVot, 'Nombre').replace(/\.$/, ''),
    fecha_ingreso: fechaISO(campo(sinVot, 'FechaIngreso')), iniciativa: campo(sinVot, 'TipoIniciativa'), camara_origen: campo(sinVot, 'CamaraOrigen'),
    autores, materias, votaciones
  };
}
async function camaraVotacionDetalle(id) {
  id = String(id || '').trim().replace(/^VC/i, ''); // acepta el número de la Cámara (34987) o el identificador del expediente (VC34987)
  if (!/^\d{1,9}$/.test(id)) throw Object.assign(new Error('Votación no válida'), { status: 400 });
  const url = `${CAMARA_WS}/retornarVotacionDetalle?prmVotacionID=${id}`;
  const xml = await traer(url);
  let votos = bloques(xml, 'Voto').map(v => { const d = bloques(v, 'Diputado')[0] || v; return { id: campo(d, 'Id') || null, nombre: nombreDiputado(d), voto: campo(v, 'OpcionVoto', 'Opcion', 'Seleccion') }; });
  votos = votos.filter(v => v.nombre && v.voto).map(v => ({ ...v, voto: /afirm|^s[ií]$/i.test(v.voto) ? 'Si' : /negat|contra|^no$/i.test(v.voto) ? 'No' : /absten/i.test(v.voto) ? 'Abstención' : /pareo/i.test(v.voto) ? 'Pareo' : /dispens/i.test(v.voto) ? 'Dispensado' : v.voto }));
  return { url, votos };
}
// compatibilidad con el nombre anterior
async function camaraVotaciones(boletin) { const p = await camaraProyecto(boletin); return { url: p ? p.url : '', votaciones: p ? p.votaciones : [] }; }

// Lo que se sabe de un proyecto sin preguntarle a la Cámara: su ficha en el índice, que es una copia con fecha. No dice nada de sus votaciones.
function delIndice(full) {
  try { const I = require('./data/indice-proyectos.json'), p = I.proyectos.find(x => x[0] === full); return p ? { v: { url: `${CAMARA_WS}/retornarVotacionesXProyectoLey?prmNumeroBoletin=${encodeURIComponent(full)}`, id: '', boletin: p[0], titulo: String(p[1]).replace(/\.$/, ''), fecha_ingreso: p[2], iniciativa: p[3] || '', camara_origen: '', autores: [], materias: [], votaciones: [] }, copia: String(I.generado).slice(0, 10), parcial: true } : null; } catch (e) { return null; }
}
// Primero en vivo; si no responde, la última respuesta guardada; si tampoco hay, el índice.
async function camaraConRespaldo(full) {
  try { return await require('./respaldo').conCopia('camara:' + full, () => camaraProyecto(full), { dias: 180 }); }
  catch (e) { const i = delIndice(full); if (i) return i; throw e; }
}

/* ---------- Búsqueda por tema ---------- */
async function bcnBuscarTema(texto) {
  const t = String(texto).toLowerCase().replace(/["\\]/g, '').slice(0, 60);
  const q = `SELECT DISTINCT ?s ?t WHERE {
    ?s <http://purl.org/dc/elements/1.1/title> ?t .
    FILTER(STRSTARTS(STR(?s), "http://datos.bcn.cl/recurso/cl/proyecto-de-ley/"))
    FILTER(CONTAINS(LCASE(STR(?t)), "${t}"))
  } LIMIT 25`;
  const url = `${BCN_SPARQL}?query=${encodeURIComponent(q)}&format=json`;
  const txt = await traer(url, { headers: { Accept: 'application/sparql-results+json' } });
  const j = JSON.parse(txt);
  return (j.results && j.results.bindings || []).map(b => {
    const bol = decodeURIComponent(b.s.value.split('/').pop());
    return { boletin: bol, titulo: b.t.value, fuente: 'BCN datos abiertos' };
  });
}
async function buscar(texto) {
  const texto2 = String(texto || '').trim();
  if (texto2.length < 2) return { tipo: 'vacio', resultados: [] };
  const b = normalizarBoletin(texto2);
  if (b) {
    if (!b.sufijo) return { tipo: 'boletin', resultados: [], avisos: ['Escribe el boletín completo, con el número que va después del guion (por ejemplo, 7543-12). Ese número indica la comisión y la Cámara lo exige.'] };
    const full = `${b.numero}-${b.sufijo}`;
    const r = await camaraConRespaldo(full).catch(e => ({ v: { error: e.message } })), p = r.v;
    if (p && p.error) return { tipo: 'boletin', resultados: [], avisos: ['La Cámara no respondió (' + p.error + '). Intenta de nuevo en un momento.'] };
    return { tipo: 'boletin', resultados: p ? [{ boletin: p.boletin, titulo: p.titulo, fecha_ingreso: p.fecha_ingreso, estado: r.parcial ? '' : `${p.votaciones.length} votaciones en la Cámara`, fuente: 'Cámara' }] : [], ...(r.copia ? { avisos: [`La Cámara no respondió ahora. Muestro la copia guardada del ${r.copia.split('-').reverse().join('-')}.`], copia: r.copia } : {}) };
  }
  if (/^ley\s*n?[°º]?\s*[\d.]+$/i.test(texto2)) {
    return { tipo: 'ley', resultados: [], avisos: ['Por ahora Clío busca por número de boletín, no de ley. El boletín aparece en la ficha de la ley en bcn.cl/leychile.'] };
  }
  const r = require('./buscador').buscarTema(texto2);
  if (!r.disponible) return { tipo: 'tema', resultados: [], terminos: [], avisos: ['El índice de proyectos todavía no está cargado. Mientras tanto, puedes buscar por número de boletín.'] };
  return { tipo: 'tema', resultados: r.resultados, terminos: r.terminos, en_ninguno: r.en_ninguno, total: r.total, indice: r.generado,
    avisos: r.resultados.length ? [] : ['No encontré proyectos con esas palabras. Prueba describiéndolo de otra forma, por ejemplo con el nombre de la institución o del servicio.'] };
}

/* ---------- Patrones y zonas oscuras (deterministas) ---------- */
// Alcance de una votación según su descripción: «general», «particular» o null (un artículo u otra cosa: no comparable).
function alcance(v) { const t = ((v.tipo || '') + ' ' + (v.tema || '') + ' ' + (v.reglamentario || '')).toLowerCase(); return /en general|general y particular/.test(t) ? 'general' : /en particular/.test(t) && !/art[ií]culo|inciso|n[uú]mero|letra/.test(t) ? 'particular' : null; }
function pctFavor(v) { const t = (v.si || 0) + (v.no || 0) + (v.abst || 0); return t ? Math.round(100 * (v.si || 0) / t) : null; }

// Cada patrón declara su fórmula y los IDENTIFICADORES de los hechos que usó (hitos «H-…» o votaciones «VC…/VS…»).
function calcularPatrones(s, votaciones, hitos, cobertura = { completa: true }) {
  const P = [];
  const H = hitos.slice().sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (!H.length) return P;
  const ini = H.find(h => h.fecha === s.fecha_ingreso) || H[0];
  const pub = s.fecha_publicacion ? (H.find(h => h.fecha === s.fecha_publicacion && /publicaci/i.test(h.titulo)) || H.find(h => h.fecha === s.fecha_publicacion)) : null;
  const fin = pub || H[H.length - 1];
  if (ini && fin && fin.fecha > ini.fecha) {
    const d = dias(ini.fecha, fin.fecha);
    P.push({ id: 'P-DURACION', capa: 'PATRON', titulo: pub ? 'Duración total' : 'Del ingreso a la última actividad registrada',
      valor: `${d} días (${(d / 365.25).toFixed(1)} años)`, formula: 'fecha del último hecho − fecha del primero',
      detalle: pub ? null : 'No hay un hecho de publicación de la ley en las fuentes consultadas.', entradas: [ini.id, fin.id] });
  }
  // Intervalos entre hechos: solo si la cronología cubre ambas cámaras (BCN o copia del Senado).
  // Aun así, un intervalo largo dice que las fuentes no REGISTRAN hechos, no que el Congreso no haya hecho nada.
  if (cobertura.completa) {
  let mejor = null;
  for (let i = 1; i < H.length; i++) { const g = dias(H[i - 1].fecha, H[i].fecha); if (!mejor || g > mejor.g) mejor = { g, a: H[i - 1], b: H[i] }; }
  if (mejor && mejor.g >= 60) P.push({ id: 'P-PAUSA', capa: 'PATRON', titulo: 'El mayor intervalo entre hechos registrados', valor: `${mejor.g} días entre dos hechos registrados`,
    detalle: `Entre «${mejor.a.titulo}» (${mejor.a.fecha}) y «${mejor.b.titulo}» (${mejor.b.fecha}). No significa que no hubo actividad: significa que las fuentes consultadas no registran hechos entre esas fechas.`,
    formula: 'mayor diferencia entre dos hechos seguidos de la línea de tiempo', entradas: [mejor.a.id, mejor.b.id], pregunta: '¿Hubo actividad en ese intervalo que las fuentes no registran? ¿Qué pasaba en el país?' });
  const etapas = [];
  H.forEach(t => { const k = t.etapa || 'Sin etapa'; let e = etapas.find(x => x.etapa === k); if (!e) etapas.push(e = { etapa: k, desde: t.fecha, hasta: t.fecha, ids: [] }); if (t.fecha < e.desde) e.desde = t.fecha; if (t.fecha > e.hasta) e.hasta = t.fecha; e.ids.push(t.id); });
  if (etapas.length > 1 && etapas.some(e => dias(e.desde, e.hasta) > 0)) P.push({ id: 'P-ETAPAS', capa: 'PATRON', titulo: 'Tiempo registrado por etapa', etapas: etapas.map(e => ({ etapa: e.etapa, desde: e.desde, hasta: e.hasta, dias: dias(e.desde, e.hasta), entradas: e.ids })), formula: 'fecha del último − fecha del primer hecho registrado de cada etapa', entradas: etapas.flatMap(e => e.ids) });
  }
  const urg = H.filter(t => /urgencia/i.test(t.titulo) && !/retira/i.test(t.titulo));
  if (urg.length) P.push({ id: 'P-URGENCIAS', capa: 'PATRON', titulo: 'Urgencias del Ejecutivo', valor: urg.length === 1 ? '1 vez' : `${urg.length} veces`, formula: 'hechos de la línea de tiempo que mencionan una urgencia (sin contar retiros)', entradas: urg.map(u => u.id), pregunta: '¿En qué momentos el Gobierno apuró el proyecto y cuándo dejó de hacerlo?' });
  const vg = votaciones.filter(v => pctFavor(v) != null).sort((a, b) => a.fecha.localeCompare(b.fecha));
  // Solo se comparan votaciones comparables: misma cámara y mismo alcance («en general» con «en general»).
  const grupos = {};
  vg.forEach(v => { const al = alcance(v); if (!al) return; const k = v.camara + '|' + al; (grupos[k] = grupos[k] || []).push(v); });
  const par = Object.values(grupos).filter(g => g.length >= 2 && g[0].fecha < g[g.length - 1].fecha)
    .map(g => ({ a: g[0], b: g[g.length - 1], al: alcance(g[0]) })).sort((x, y) => (x.al === 'general' ? 0 : 1) - (y.al === 'general' ? 0 : 1))[0];
  if (par) {
    const { a, b } = par; const dif = pctFavor(b) - pctFavor(a);
    if (Math.abs(dif) >= 10) P.push({ id: 'P-APOYO', capa: 'PATRON', titulo: 'Cambio en el apoyo', valor: `${pctFavor(a)}% → ${pctFavor(b)}% a favor`,
      detalle: `Primera y última votación ${par.al === 'general' ? 'en general' : 'en particular'} registradas en ${a.camara} (${a.fecha} y ${b.fecha}). Pareos y dispensas no entran en el cálculo.`,
      formula: 'sí ÷ (sí + no + abstenciones), primera y última votación de la misma cámara y el mismo alcance', entradas: [a.id, b.id], pregunta: '¿Qué cambió en el texto, o en el contexto, entre esas dos votaciones?' });
  }
  const estrechas = vg.filter(v => v.si != null && v.no != null && Math.abs(v.si - v.no) <= 5 && (v.si + v.no) > 10);
  if (estrechas.length) P.push({ id: 'P-ESTRECHAS', capa: 'PATRON', titulo: 'Votaciones estrechas', valor: `${estrechas.length} con 5 votos de diferencia o menos`, formula: '|sí − no| ≤ 5', entradas: estrechas.map(v => v.id), pregunta: '¿Quiénes definieron esas votaciones?' });
  return P;
}

function calcularOpacidades(s, fuentesCaidas, senadoPegado, conBCN) {
  const O = [];
  if (!conBCN && !senadoPegado) O.push({ id: 'O-CRONOLOGIA', capa: 'OPACIDAD', titulo: 'Cronología incompleta',
    texto: 'Sin los datos de la BCN ni la copia del Senado, la línea de tiempo tiene solo lo que registra la Cámara. Por eso Clío no calcula intervalos ni tiempos por etapa: un hueco en estos datos no prueba que el proyecto estuviera detenido.',
    pregunta: '¿Qué pasó en el Senado mientras tanto?' });
  const fin = s.fecha_publicacion || new Date().toISOString().slice(0, 10);
  O.push({ id: 'O-SENADO', capa: 'OPACIDAD', titulo: 'El Senado exige demostrar que eres humano',
    texto: 'El Senado declara sus datos legislativos de libre uso desde el 27 de noviembre de 2012. Hoy, sin embargo, su servicio de datos está detrás de una verificación «soy humano» que impide consultarlo de forma automática: cada expediente hay que abrirlo y copiarlo a mano.' +
      (conBCN ? ' La tramitación se puede reconstruir con los datos abiertos de la BCN, pero el voto de cada senador sigue dependiendo de esa copia manual.' : '') +
      (senadoPegado ? ' En esta investigación, una persona lo copió desde senado.cl.' : ''),
    pregunta: '¿Qué tan abierto es un dato que solo se puede leer de a uno?' });
  if (s.fecha_ingreso && s.fecha_ingreso < LOBBY_DESDE) {
    O.push({ id: 'O-LOBBY', capa: 'OPACIDAD', titulo: 'Lobby sin registro', desde: s.fecha_ingreso, hasta: fin < LOBBY_DESDE ? fin : LOBBY_DESDE,
      texto: 'Antes del 28 de noviembre de 2014 las reuniones de lobby no se registraban públicamente (Ley 20.730). Lo que ocurrió en ese período no se puede reconstruir con datos abiertos.' });
  }
  if (s.fecha_ingreso && s.fecha_ingreso < FINANCIAMIENTO_DESDE) {
    O.push({ id: 'O-FINANCIAMIENTO', capa: 'OPACIDAD', titulo: 'Aportes de campaña reservados',
      texto: 'Los parlamentarios elegidos antes de la reforma de 2016 (Ley 20.900) pudieron recibir aportes reservados o anónimos. Esos aportes no se pueden conocer.' });
  }
  fuentesCaidas.forEach(f => O.push({ id: 'O-FUENTE-' + f.id, capa: 'OPACIDAD', titulo: 'Fuente sin respuesta', texto: `${f.nombre} no respondió en esta consulta (${f.error}). Vuelve a abrir el expediente más tarde.`, temporal: true }));
  return O;
}

/* ---------- Expediente: Cámara + BCN automáticas, Senado pegado por una persona ----------
   La línea de tiempo INTEGRA las fuentes (nunca una reemplaza a otra): el ingreso (Cámara),
   la tramitación de ambas cámaras (BCN) y lo que la persona copió del Senado. Cada hecho
   conserva su procedencia y un identificador estable que los cálculos citan. */
const crypto = require('crypto');
const idHecho = (fecha, origen, texto) => 'H-' + crypto.createHash('sha1').update(fecha + '|' + origen + '|' + texto).digest('hex').slice(0, 7);
const normTxt = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const cache = new Map(); // por instancia serverless, solo la parte de la Cámara
async function armarExpediente(boletinTexto, senadoPegado, { estricto = false } = {}) {
  const b = normalizarBoletin(boletinTexto);
  if (!b) throw Object.assign(new Error('Número de boletín no válido'), { status: 400 });
  if (!b.sufijo) throw Object.assign(new Error('Escribe el boletín completo, con el número después del guion (ej. 7543-12).'), { status: 400 });
  const full = `${b.numero}-${b.sufijo}`;
  // Integridad: lo pegado del Senado tiene que ser de ESTE proyecto; si no se puede verificar, no entra.
  if (senadoPegado && !mismoBoletin(senadoPegado.boletin, full)) {
    throw Object.assign(new Error(senadoPegado.boletin ? `Los datos del Senado son del boletín ${senadoPegado.boletin}, no del ${full}. No se incorporaron.` : 'Los datos del Senado no indican a qué boletín pertenecen, así que no se incorporaron. Vuelve a copiarlos, incluido el encabezado.'), { status: 400 });
  }
  const estado = { camara: 'consultada', bcn: 'consultada', senado: 'pendiente' };
  const caidas = [];
  const pBCN = require('./bcn').proyectoBCN(full).then(v => { if (!v || !v.tramites.length) estado.bcn = 'sin_registros'; else if (v.guardado) estado.bcn = 'copia_guardada'; return v; })
    .catch(e => { estado.bcn = 'error'; caidas.push({ id: 'BCN', nombre: 'La Biblioteca del Congreso (BCN)', error: e.name === 'AbortError' ? 'tiempo de espera' : e.message }); return null; });
  let cam, copia = null, parcial = false; const c = cache.get(full);
  if (c && Date.now() - c.t < 30 * 60e3) cam = c.v;
  else {
    try { if (estricto) cam = await camaraProyecto(full); else { const r = await camaraConRespaldo(full); cam = r.v; copia = r.copia; parcial = !!r.parcial; } }
    catch (e) { throw Object.assign(new Error('La Cámara no respondió (' + e.message + '). Intenta de nuevo en un momento.'), { status: 502 }); }
    if (!cam) throw Object.assign(new Error('La Cámara no tiene un proyecto con el boletín ' + full + '. Revisa el número.'), { status: 404 });
    if (copia) { estado.camara = parcial ? 'copia_parcial' : 'copia_guardada'; caidas.push({ id: 'CAMARA', nombre: 'La Cámara', error: 'se usó una copia del ' + copia.split('-').reverse().join('-') + (parcial ? ', que no incluye votaciones' : '') }); } else cache.set(full, { t: Date.now(), v: cam });
  }
  const consultado = ahora();
  const fC = { nombre: 'Cámara · datos abiertos', url: cam.url, humano: urlCamaraHumano(full, cam.id), consultado: copia || consultado, oficial: true };
  const sp = senadoPegado && ((senadoPegado.tramites || []).length || (senadoPegado.votaciones || []).length) ? senadoPegado : null;
  if (sp) estado.senado = sp.incompleto ? 'copia_incompleta' : 'copia_incorporada';
  const bcn = await pBCN;
  const fB = bcn && bcn.tramites.length ? { nombre: 'BCN · datos abiertos', url: bcn.recurso, humano: bcn.recurso, consultado: bcn.guardado || consultado, oficial: true } : null;
  const fS = { nombre: sp ? 'Senado · copiado por una persona' : 'Senado', url: urlSenadoXML(b.numero), humano: urlSenadoHumano(full), consultado: sp ? (sp.pegadoAt || consultado) : null, oficial: !!sp, manual: true };

  // Línea de tiempo integrada
  const crudos = [{ fecha: cam.fecha_ingreso, descripcion: `Ingreso del proyecto (${(cam.iniciativa || '').toLowerCase() || 'iniciativa'}) en ${cam.camara_origen || 'el Congreso'}`, etapa: 'Ingreso', camara: cam.camara_origen, fuente: fC, origen: 'Cámara' }];
  if (fB) bcn.tramites.forEach(t => crudos.push({ ...t, fuente: t.doc ? { ...fB, humano: t.doc } : fB, origen: 'BCN' }));
  // Promulgación y publicación de la ley: vienen de la norma en la BCN (no son trámites del proyecto), con su enlace a LeyChile.
  if (fB && bcn.norma && bcn.norma.numero) {
    const fN = { ...fB, nombre: 'BCN · norma publicada', humano: bcn.leychile || fB.humano };
    if (bcn.norma.fecha_promulgacion) crudos.push({ fecha: bcn.norma.fecha_promulgacion, descripcion: `Promulgación de la Ley N° ${bcn.norma.numero}`, etapa: 'Promulgación y publicación', camara: '', fuente: fN, origen: 'BCN' });
    if (bcn.norma.fecha_publicacion) crudos.push({ fecha: bcn.norma.fecha_publicacion, descripcion: `Publicación de la Ley N° ${bcn.norma.numero} en el Diario Oficial`, etapa: 'Promulgación y publicación', camara: '', fuente: fN, origen: 'BCN' });
  }
  if (sp) (sp.tramites || []).forEach(t => crudos.push({ ...t, fuente: fS, origen: 'Senado (copia)' }));
  // El Senado escribe «Ley Nº 21.194»: se guarda solo el número. Si la BCN no informó la publicación, vale la del Senado.
  const leySenado = sp && (String(sp.ley || '').match(/\d[\d.]*/) || [])[0] || null;
  if (leySenado && sp.fecha_publicacion && !(fB && bcn.norma && bcn.norma.fecha_publicacion) && !crudos.some(t => /publicaci[oó]n de (la )?ley/i.test(t.descripcion || ''))) {
    crudos.push({ fecha: sp.fecha_publicacion, descripcion: `Publicación de la Ley N° ${leySenado} en el Diario Oficial`, etapa: 'Promulgación y publicación', camara: '', fuente: fS, origen: 'Senado (copia)' });
  }
  if (!fB && !(sp && (sp.tramites || []).length)) {
    const d_ = new Map();
    cam.votaciones.forEach(v => { const k = v.fecha + '|' + v.etapa; if (!d_.has(k)) d_.set(k, { fecha: v.fecha, etapa: v.etapa, n: 0 }); d_.get(k).n++; });
    [...d_.values()].forEach(d => crudos.push({ fecha: d.fecha, descripcion: d.n === 1 ? 'Votación en la Sala de la Cámara' : `${d.n} votaciones en la Sala de la Cámara`, etapa: d.etapa, camara: 'Cámara', fuente: fC, origen: 'Cámara' }));
  }
  const vistos = new Set();
  const hitos = crudos.filter(t => t.fecha && t.descripcion)
    .filter(t => { const k = t.fecha + '|' + normTxt(t.camara || t.recibe) + '|' + normTxt(t.descripcion).slice(0, 40); if (vistos.has(k)) return false; vistos.add(k); return true; })
    .sort((x, y) => x.fecha.localeCompare(y.fecha))
    .map(t => ({ id: idHecho(t.fecha, t.origen, t.descripcion), capa: 'HECHO', fecha: t.fecha, titulo: t.descripcion, etapa: t.etapa, camara: t.camara, recibe: t.recibe || null, sesion: t.sesion, origen: t.origen, fuente: t.fuente }));
  // Si dos hechos comparten identificador (mismo día, origen y texto), se numeran para que sigan siendo únicos
  const usados = {}; hitos.forEach(h => { if (usados[h.id]) h.id += '-' + (++usados[h.id]); else usados[h.id] = 1; });

  const ficha = {
    capa: 'HECHO', titulo: cam.titulo || (sp && sp.titulo) || '', fecha_ingreso: cam.fecha_ingreso || (sp && sp.fecha_ingreso),
    iniciativa: cam.iniciativa || (sp && sp.iniciativa), camara_origen: cam.camara_origen || (sp && sp.camara_origen),
    etapa: sp && sp.etapa, subetapa: sp && /[a-záéíóúñ]/i.test(sp.subetapa || '') ? sp.subetapa : '', estado: sp && sp.estado,
    // Número de ley y fechas: de la norma en la BCN; si no, de la copia del Senado. Se informa de dónde salió.
    ley: (bcn && bcn.norma && bcn.norma.numero) || leySenado,
    fecha_publicacion: (bcn && bcn.norma && bcn.norma.fecha_publicacion) || (sp && sp.fecha_publicacion) || (bcn && (bcn.tramites.find(t => /publicaci[oó]n de (la )?ley/i.test(t.descripcion)) || {}).fecha) || null,
    fecha_promulgacion: (bcn && bcn.norma && bcn.norma.fecha_promulgacion) || null,
    fuente_ley: bcn && bcn.norma && bcn.norma.numero ? 'BCN · norma vinculada al proyecto (datos.bcn.cl)' : (sp && sp.ley ? 'Senado · copiado por una persona' : null),
    urgencia: sp && sp.urgencia, autores: cam.autores.length ? cam.autores : (sp && sp.autores) || [], materias: cam.materias.length ? cam.materias : (bcn ? bcn.materias : []), link_mocion: sp && sp.link_mocion,
    link_ley: bcn && bcn.leychile || null, fuente: fC
  };
  const votaciones = cam.votaciones.map(v => ({ ...v, capa: 'HECHO', pct_favor: pctFavor(v), fuente: { ...fC, humano: urlCamaraHumano(full, cam.id, 'votaciones') } }))
    .concat(sp ? (sp.votaciones || []).map(v => ({ ...v, capa: 'HECHO', pct_favor: pctFavor(v), fuente: fS })) : [])
    .sort((x, y) => x.fecha.localeCompare(y.fecha));
  const base = { fecha_ingreso: ficha.fecha_ingreso, fecha_publicacion: ficha.fecha_publicacion };
  return {
    meta: { boletin: full, pais: 'CL', version: 'vivo-6', consultado, capas: { HECHO: 'Hecho', PATRON: 'Patrón', HIPOTESIS: 'Hipótesis', OPACIDAD: 'Zona oscura', PREGUNTA: 'Pregunta' }, fuentes: [fC, fB, fS].filter(Boolean), estado_fuentes: estado,
      bcn: fB ? { tramites: bcn.tramites.length, guardado: bcn.guardado || null } : null,
      senado: sp ? { formato: sp.formato, tramites: (sp.tramites || []).length, votaciones: (sp.votaciones || []).length, pegadoAt: sp.pegadoAt || null, incompleto: !!sp.incompleto } : null },
    ficha, hitos, votaciones,
    patrones: calcularPatrones(base, votaciones, hitos, { completa: !!fB || !!(sp && (sp.tramites || []).length) }),
    opacidades: calcularOpacidades(base, caidas, sp, !!fB),
    pendientes: ['Aportes de campaña (Servel)']
  };
}

module.exports = { urlCamaraHumano, normalizarBoletin, mismoBoletin, fechaValida, fechaISO, senadoProyecto, leerSenadoPegado, camaraProyecto, camaraVotaciones, camaraVotacionDetalle, buscar, armarExpediente, calcularPatrones, calcularOpacidades, urlSenadoXML, _xml: { bloques, campo, fechaISO }, _alcance: alcance };

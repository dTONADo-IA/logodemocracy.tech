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
function bloques(xml, nombre) {
  const re = new RegExp('<(?:[\\w-]+:)?' + nombre + '(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w-]+:)?' + nombre + '>', 'gi');
  const out = []; let m;
  while ((m = re.exec(xml))) out.push(m[1]);
  return out;
}
function campo(xml, ...nombres) {
  for (const n of nombres) { const b = bloques(xml, n); if (b.length) return limpiar(b[0]); }
  return '';
}
function num(s) { const n = parseInt(String(s || '').replace(/[^\d-]/g, ''), 10); return Number.isFinite(n) ? n : null; }
function fechaISO(s) {
  s = String(s || '').trim();
  let m = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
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
const urlCamaraHumano = b => `https://www.camara.cl/legislacion/ProyectosDeLey/tramitacion.aspx?prmBOLETIN=${encodeURIComponent(b)}`;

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
  while ((m = RE.exec(t))) { if (+m[1] <= 31 && +m[2] <= 12 && +m[3] >= 1950 && +m[3] <= 2100) marcas.push({ i: m.index, fin: RE.lastIndex, fecha: fechaISO(m[0]) }); }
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
    url, boletin: campo(sinVot, 'NumeroBoletin'), titulo: campo(sinVot, 'Nombre').replace(/\.$/, ''),
    fecha_ingreso: fechaISO(campo(sinVot, 'FechaIngreso')), iniciativa: campo(sinVot, 'TipoIniciativa'), camara_origen: campo(sinVot, 'CamaraOrigen'),
    autores, materias, votaciones
  };
}
async function camaraVotacionDetalle(id) {
  if (!/^\d{1,9}$/.test(String(id))) throw Object.assign(new Error('Votación no válida'), { status: 400 });
  const url = `${CAMARA_WS}/retornarVotacionDetalle?prmVotacionID=${id}`;
  const xml = await traer(url);
  let votos = bloques(xml, 'Voto').map(v => ({ nombre: nombreDiputado(bloques(v, 'Diputado')[0] || v), voto: campo(v, 'OpcionVoto', 'Opcion', 'Seleccion') }));
  votos = votos.filter(v => v.nombre && v.voto).map(v => ({ ...v, voto: /afirm|^s[ií]$/i.test(v.voto) ? 'Si' : /negat|contra|^no$/i.test(v.voto) ? 'No' : v.voto }));
  return { url, votos };
}
// compatibilidad con el nombre anterior
async function camaraVotaciones(boletin) { const p = await camaraProyecto(boletin); return { url: p ? p.url : '', votaciones: p ? p.votaciones : [] }; }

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
    const p = await camaraProyecto(full).catch(e => ({ error: e.message }));
    if (p && p.error) return { tipo: 'boletin', resultados: [], avisos: ['La Cámara no respondió (' + p.error + '). Intenta de nuevo en un momento.'] };
    return { tipo: 'boletin', resultados: p ? [{ boletin: p.boletin, titulo: p.titulo, fecha_ingreso: p.fecha_ingreso, estado: `${p.votaciones.length} votaciones en la Cámara`, fuente: 'Cámara' }] : [] };
  }
  if (/^ley\s*n?[°º]?\s*[\d.]+$/i.test(texto2)) {
    return { tipo: 'ley', resultados: [], avisos: ['Por ahora Clío busca por número de boletín, no de ley. El boletín aparece en la ficha de la ley en bcn.cl/leychile.'] };
  }
  const r = require('./buscador').buscarTema(texto2);
  if (!r.disponible) return { tipo: 'tema', resultados: [], terminos: [], avisos: ['El índice de proyectos todavía no está cargado. Mientras tanto, puedes buscar por número de boletín.'] };
  return { tipo: 'tema', resultados: r.resultados, terminos: r.terminos, total: r.total, indice: r.generado,
    avisos: r.resultados.length ? [] : ['No encontré proyectos con esas palabras. Prueba describiéndolo de otra forma, por ejemplo con el nombre de la institución o del servicio.'] };
}

/* ---------- Patrones y zonas oscuras (deterministas) ---------- */
function pctFavor(v) { const t = (v.si || 0) + (v.no || 0) + (v.abst || 0); return t ? Math.round(100 * (v.si || 0) / t) : null; }

function calcularPatrones(s, votaciones) {
  const P = [];
  const ultima = s.tramites.map(t => t.fecha).sort().pop();
  const fin = s.fecha_publicacion || ultima;
  if (s.fecha_ingreso && fin) {
    const d = dias(s.fecha_ingreso, fin);
    P.push({ id: 'P-DURACION', capa: 'PATRON', titulo: s.fecha_publicacion ? 'Duración total' : 'Del ingreso a la última actividad registrada',
      valor: `${d} días (${(d / 365.25).toFixed(1)} años)`, formula: s.fecha_publicacion ? 'fecha de publicación − fecha de ingreso' : 'último trámite o votación conocida − fecha de ingreso',
      detalle: s.fecha_publicacion ? null : 'La fecha de publicación de la ley está en los datos del Senado.', entradas: [s.fecha_ingreso, fin] });
  }
  const tr = s.tramites.slice().sort((a, b) => a.fecha.localeCompare(b.fecha));
  let mejor = null;
  for (let i = 1; i < tr.length; i++) { const g = dias(tr[i - 1].fecha, tr[i].fecha); if (!mejor || g > mejor.g) mejor = { g, a: tr[i - 1], b: tr[i] }; }
  if (mejor && mejor.g >= 60) P.push({ id: 'P-PAUSA', capa: 'PATRON', titulo: 'La pausa más larga', valor: `${mejor.g} días sin movimiento`,
    detalle: `Entre «${mejor.a.descripcion}» (${mejor.a.fecha}) y «${mejor.b.descripcion}» (${mejor.b.fecha}).`, formula: 'mayor diferencia entre dos trámites seguidos', entradas: [mejor.a.fecha, mejor.b.fecha], pregunta: '¿Qué pasó en el país o en el Congreso durante esa pausa?' });
  const etapas = [];
  tr.forEach(t => { const k = t.etapa || 'Sin etapa'; let e = etapas.find(x => x.etapa === k); if (!e) etapas.push(e = { etapa: k, desde: t.fecha, hasta: t.fecha, n: 0 }); e.hasta = t.fecha; e.n++; });
  if (etapas.length > 1 && etapas.some(e => dias(e.desde, e.hasta) > 0)) P.push({ id: 'P-ETAPAS', capa: 'PATRON', titulo: 'Tiempo por etapa', etapas: etapas.map(e => ({ ...e, dias: dias(e.desde, e.hasta) })), formula: 'último − primer trámite de cada etapa' });
  const urg = tr.filter(t => /urgencia/i.test(t.descripcion) && !/retira/i.test(t.descripcion));
  if (urg.length) P.push({ id: 'P-URGENCIAS', capa: 'PATRON', titulo: 'Urgencias del Ejecutivo', valor: urg.length === 1 ? '1 vez' : `${urg.length} veces`, formula: 'trámites que mencionan una urgencia (sin contar retiros)', entradas: urg.slice(0, 40).map(u => u.fecha), pregunta: '¿En qué momentos el Gobierno apuró el proyecto y cuándo dejó de hacerlo?' });
  const vg = votaciones.filter(v => pctFavor(v) != null).sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (vg.length >= 2) {
    const a = vg[0], b = vg[vg.length - 1];
    const dif = pctFavor(b) - pctFavor(a);
    if (Math.abs(dif) >= 10) P.push({ id: 'P-APOYO', capa: 'PATRON', titulo: 'Cambio en el apoyo', valor: `${pctFavor(a)}% → ${pctFavor(b)}% a favor`,
      detalle: `Primera votación registrada (${a.camara}, ${a.fecha}) y última (${b.camara}, ${b.fecha}).`, formula: 'sí ÷ (sí + no + abstenciones)', entradas: [a.id, b.id], pregunta: '¿Qué cambió en el texto, o en el contexto, entre esas dos votaciones?' });
  }
  const estrechas = vg.filter(v => v.si != null && v.no != null && Math.abs(v.si - v.no) <= 5 && (v.si + v.no) > 10);
  if (estrechas.length) P.push({ id: 'P-ESTRECHAS', capa: 'PATRON', titulo: 'Votaciones estrechas', valor: `${estrechas.length} con 5 votos de diferencia o menos`, formula: '|sí − no| ≤ 5', entradas: estrechas.map(v => v.id), pregunta: '¿Quiénes definieron esas votaciones?' });
  return P;
}

function calcularOpacidades(s, fuentesCaidas, senadoPegado, conBCN) {
  const O = [];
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

/* ---------- Expediente: Cámara automática + Senado pegado por una persona ---------- */
const cache = new Map(); // por instancia serverless, solo la parte de la Cámara
async function armarExpediente(boletinTexto, senadoPegado) {
  const b = normalizarBoletin(boletinTexto);
  if (!b) throw Object.assign(new Error('Número de boletín no válido'), { status: 400 });
  if (!b.sufijo) throw Object.assign(new Error('Escribe el boletín completo, con el número después del guion (ej. 7543-12).'), { status: 400 });
  const full = `${b.numero}-${b.sufijo}`;
  // La BCN se consulta en paralelo; si no responde, el expediente sigue con la Cámara.
  const pBCN = require('./bcn').proyectoBCN(full).catch(() => null);
  let cam; const c = cache.get(full);
  if (c && Date.now() - c.t < 30 * 60e3) cam = c.v;
  else {
    try { cam = await camaraProyecto(full); }
    catch (e) { throw Object.assign(new Error('La Cámara no respondió (' + e.message + '). Intenta de nuevo en un momento.'), { status: 502 }); }
    if (!cam) throw Object.assign(new Error('La Cámara no tiene un proyecto con el boletín ' + full + '. Revisa el número.'), { status: 404 });
    cache.set(full, { t: Date.now(), v: cam });
  }
  const consultado = ahora();
  const fC = { nombre: 'Cámara · datos abiertos', url: cam.url, humano: urlCamaraHumano(full), consultado, oficial: true };
  const sp = senadoPegado && ((senadoPegado.tramites || []).length || (senadoPegado.votaciones || []).length) ? senadoPegado : null;
  const bcn = await pBCN;
  const fB = bcn && bcn.tramites.length ? { nombre: 'BCN · datos abiertos', url: bcn.recurso, humano: bcn.recurso, consultado, oficial: true } : null;
  const fS = { nombre: sp ? 'Senado · copiado por una persona' : 'Senado', url: urlSenadoXML(b.numero), humano: urlSenadoHumano(full), consultado: sp ? (sp.pegadoAt || consultado) : null, oficial: !!sp, manual: true };

  // Hitos: lo que la persona copió del Senado (trae descripciones más ricas); si no, la tramitación de la BCN
  // (ambas cámaras); si tampoco, el ingreso y cada jornada de votación en la Cámara.
  let tramites;
  if (sp && sp.tramites && sp.tramites.length) tramites = sp.tramites.map(t => ({ ...t, fuente: fS }));
  else if (fB) tramites = [{ fecha: cam.fecha_ingreso, descripcion: `Ingreso del proyecto (${(cam.iniciativa || '').toLowerCase() || 'iniciativa'}) en ${cam.camara_origen || 'el Congreso'}`, etapa: 'Ingreso', camara: cam.camara_origen, fuente: fC }]
    .concat(bcn.tramites.map(t => ({ ...t, fuente: t.doc ? { ...fB, humano: t.doc } : fB })));
  else {
    const dias_ = new Map();
    cam.votaciones.forEach(v => { const k = v.fecha + '|' + v.etapa; if (!dias_.has(k)) dias_.set(k, { fecha: v.fecha, etapa: v.etapa, n: 0 }); dias_.get(k).n++; });
    tramites = [{ fecha: cam.fecha_ingreso, descripcion: `Ingreso del proyecto (${(cam.iniciativa || '').toLowerCase() || 'iniciativa'}) en ${cam.camara_origen || 'el Congreso'}`, etapa: 'Ingreso', camara: cam.camara_origen, fuente: fC }]
      .concat([...dias_.values()].map(d => ({ fecha: d.fecha, descripcion: d.n === 1 ? 'Votación en la Sala de la Cámara' : `${d.n} votaciones en la Sala de la Cámara`, etapa: d.etapa, camara: 'Cámara', fuente: fC })));
  }
  tramites = tramites.filter(t => t.fecha).map((t, i) => ({ ...t, i }));
  const ficha = {
    capa: 'HECHO', titulo: cam.titulo || (sp && sp.titulo) || '', fecha_ingreso: cam.fecha_ingreso || (sp && sp.fecha_ingreso),
    iniciativa: cam.iniciativa || (sp && sp.iniciativa), camara_origen: cam.camara_origen || (sp && sp.camara_origen),
    etapa: sp && sp.etapa, subetapa: sp && sp.subetapa, estado: sp && sp.estado, ley: sp && sp.ley,
    fecha_publicacion: (sp && sp.fecha_publicacion) || (bcn && (bcn.tramites.find(t => /publicaci[oó]n de (la )?ley/i.test(t.descripcion)) || {}).fecha) || null,
    urgencia: sp && sp.urgencia, autores: cam.autores.length ? cam.autores : (sp && sp.autores) || [], materias: cam.materias.length ? cam.materias : (bcn ? bcn.materias : []), link_mocion: sp && sp.link_mocion,
    link_ley: bcn && bcn.leychile || null, fuente: fC
  };
  const base = { fecha_ingreso: ficha.fecha_ingreso, fecha_publicacion: ficha.fecha_publicacion, tramites };
  const hitos = tramites.slice().sort((x, y) => x.fecha.localeCompare(y.fecha) || x.i - y.i).map((t, i) => ({
    id: 'H' + (i + 1), capa: 'HECHO', fecha: t.fecha, titulo: t.descripcion, etapa: t.etapa, camara: t.camara, sesion: t.sesion, fuente: t.fuente
  }));
  const votaciones = cam.votaciones.map(v => ({ ...v, capa: 'HECHO', pct_favor: pctFavor(v), fuente: fC }))
    .concat(sp ? (sp.votaciones || []).map(v => ({ ...v, capa: 'HECHO', pct_favor: pctFavor(v), fuente: fS })) : [])
    .sort((x, y) => x.fecha.localeCompare(y.fecha));
  return {
    meta: { boletin: full, pais: 'CL', version: 'vivo-3', consultado, fuentes: [fC, fB, fS].filter(Boolean), bcn: fB ? { tramites: bcn.tramites.length } : null, senado: sp ? { formato: sp.formato, tramites: (sp.tramites || []).length, votaciones: (sp.votaciones || []).length, pegadoAt: sp.pegadoAt || null } : null },
    ficha, hitos, votaciones,
    patrones: calcularPatrones(base, votaciones),
    opacidades: calcularOpacidades(base, [], sp, !!fB),
    pendientes: ['Cruce con InfoLobby (coincidencias temporales)', 'Aportes de campaña (Servel)']
  };
}

module.exports = { normalizarBoletin, senadoProyecto, leerSenadoPegado, camaraProyecto, camaraVotaciones, camaraVotacionDetalle, buscar, armarExpediente, calcularPatrones, calcularOpacidades, urlSenadoXML, _xml: { bloques, campo, fechaISO } };

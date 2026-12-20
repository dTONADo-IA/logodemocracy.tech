// Auditor independiente de Clío con Gemini (Google AI Studio) y documentos oficiales obtenidos con Tavily.
//
// Pasada A («a ciegas»): por cada expediente de la muestra, Tavily trae documentos de dominios oficiales
//   (BCN, LeyChile, Cámara, Senado, Diario Oficial) con consultas fijas; Gemini aplica el protocolo de la
//   auditoría (copiado tal cual de la auditoría con ChatGPT) y contrasta lo que muestra Clío SOLO con esos
//   documentos. No ve las conclusiones de ChatGPT.
// Pasada B: Gemini revisa una por una las afirmaciones de ChatGPT con el código público de Clío, su API
//   en producción y, cuando hace falta, los documentos oficiales de la pasada A.
//
// Clío nunca es evidencia de sí mismo. Cada cita de Gemini se comprueba aquí, sin IA: si la cita aparece
// literalmente en el documento entregado queda «verificada»; si no, se marca para revisión humana.
//
// Uso:  GEMINI_API_KEY=… TAVILY_API_KEY=… node auditor.mjs
//       FASES=a | FASES=b · BOLETINES=9245-07,3773-06 · GEMINI_MODEL · SITIO · SALIDA · PAUSA_MS
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const KEY = (process.env.GEMINI_API_KEY || '').trim();
const TAVILY = (process.env.TAVILY_API_KEY || '').trim();
const SITIO = (process.env.SITIO || 'https://logodemocracy.tech').replace(/\/$/, '');
const SALIDA = process.env.SALIDA || path.join(AQUI, 'resultados');
const PAUSA_MS = parseInt(process.env.PAUSA_MS || '30000', 10);
const FASES = (process.env.FASES || 'a,b').toLowerCase();
const API = 'https://generativelanguage.googleapis.com/v1beta';
const HOY = new Date().toISOString().slice(0, 10);
const SELLO = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
const MAX_DOC = 25000;      // caracteres por documento entregado a Gemini
const MAX_DOCS = 6;         // documentos por expediente
const OFICIALES = ['bcn.cl', 'leychile.cl', 'camara.cl', 'senado.cl', 'diariooficial.interior.gob.cl'];

const PROTOCOLO = fs.readFileSync(path.join(AQUI, 'protocolo.md'), 'utf8');
const HALLAZGOS = JSON.parse(fs.readFileSync(path.join(AQUI, 'hallazgos-chatgpt.json'), 'utf8'));
// Boletín → ley, tomado de la tabla de muestra del protocolo (no de Clío)
const MUESTRA = [...PROTOCOLO.matchAll(/^\|\s*(\d{3,5}-\d{1,2})\s*\|\s*([\d.]+)\s*\|/gm)].map(m => ({ boletin: m[1], ley: m[2] }));
const LEY = Object.fromEntries(MUESTRA.map(m => [m.boletin, m.ley]));
const BOLETINES = process.env.BOLETINES ? process.env.BOLETINES.split(',').map(s => s.trim()).filter(Boolean) : MUESTRA.map(m => m.boletin);

const dormir = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(...a);
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[«»"“”'‘’]/g, '').replace(/\s+/g, ' ').trim();

async function pedir(url, opciones = {}, intentos = 3) {
  for (let i = 1; ; i++) {
    let r, txt = '';
    try { r = await fetch(url, { ...opciones, signal: AbortSignal.timeout(opciones.timeout || 60000) }); txt = await r.text(); }
    catch (e) { if (i >= intentos) return { status: 0, error: e.message, texto: '' }; await dormir(5000 * i); continue; }
    if ((r.status === 429 || r.status >= 500) && i < intentos) { await dormir(30000 * i); continue; }
    let j = null; try { j = JSON.parse(txt); } catch (e) {}
    return { status: r.status, j, texto: txt };
  }
}

async function elegirModelo() {
  if (process.env.GEMINI_MODEL) return process.env.GEMINI_MODEL.replace(/^models\//, '');
  const r = await pedir(`${API}/models?pageSize=200`, { headers: { 'x-goog-api-key': KEY } });
  if (r.status !== 200) throw new Error(`Google rechazó la clave al listar modelos (código ${r.status}).`);
  const ids = (r.j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => m.name.replace(/^models\//, '')).filter(n => /^gemini-\d+(\.\d+)?-flash$/.test(n));
  const ver = n => parseFloat(n.match(/^gemini-(\d+(?:\.\d+)?)/)[1]);
  ids.sort((a, b) => ver(b) - ver(a));
  return ids[0] || 'gemini-flash-latest';
}

// Gemini sin herramientas: solo puede usar lo que se le entrega.
async function gemini(modelo, sistema, usuario) {
  const r = await pedir(`${API}/models/${modelo}:generateContent`, {
    method: 'POST', timeout: 300000,
    headers: { 'x-goog-api-key': KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: sistema }] }, contents: [{ role: 'user', parts: [{ text: usuario }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json' } })
  }, 4);
  if (r.status !== 200) throw new Error(`Gemini respondió ${r.status}: ${(r.j && r.j.error && r.j.error.message) || r.error || r.texto.slice(0, 200)}`);
  const c = (r.j.candidates || [])[0] || {};
  return { texto: ((c.content && c.content.parts) || []).map(p => p.text || '').join(''), termino: c.finishReason || '' };
}

function extraerJSON(t) {
  const s = String(t || ''); const b = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  for (const c of [b && b[1], s, s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)]) { if (!c) continue; try { return JSON.parse(c); } catch (e) {} }
  return null;
}

// Documentos oficiales con Tavily: consultas fijas, solo dominios oficiales, con el texto de cada página.
async function tavily(query, dominios) {
  const r = await pedir('https://api.tavily.com/search', {
    method: 'POST', timeout: 90000, headers: { Authorization: `Bearer ${TAVILY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, search_depth: 'advanced', max_results: 5, include_domains: dominios, include_raw_content: true })
  });
  if (r.status !== 200) throw new Error(`Tavily respondió ${r.status}`);
  return (r.j.results || []).map(x => ({ url: x.url, titulo: x.title || '', texto: String(x.raw_content || x.content || '') }));
}

const cacheDocs = {};
async function documentosOficiales(boletin) {
  if (cacheDocs[boletin]) return cacheDocs[boletin];
  const ley = LEY[boletin];
  const consultas = [
    [`Historia de la Ley ${ley || ''} boletín ${boletin}`, ['bcn.cl', 'leychile.cl']],
    [`proyecto de ley boletín ${boletin} tramitación votación`, ['camara.cl', 'senado.cl']],
    ley ? [`Ley ${ley} publicación Diario Oficial`, ['leychile.cl', 'bcn.cl', 'diariooficial.interior.gob.cl']] : null
  ].filter(Boolean);
  const vistos = new Set(), docs = [], registro = [];
  for (const [q, d] of consultas) {
    let res = []; try { res = await tavily(q, d); registro.push({ consulta: q, dominios: d, resultados: res.length }); }
    catch (e) { registro.push({ consulta: q, dominios: d, error: e.message }); }
    for (const x of res) {
      if (vistos.has(x.url) || !x.texto.trim()) continue;
      if (!OFICIALES.some(o => { try { const h = new URL(x.url).hostname; return h === o || h.endsWith('.' + o); } catch (e) { return false; } })) continue;
      vistos.add(x.url); docs.push({ id: 'D' + (docs.length + 1), url: x.url, titulo: x.titulo, texto: x.texto.slice(0, MAX_DOC), recortado: x.texto.length > MAX_DOC });
      if (docs.length >= MAX_DOCS) break;
    }
  }
  return (cacheDocs[boletin] = { docs, registro });
}

async function documentoDirecto(url) {
  const r = await pedir(url, { timeout: 90000, headers: { 'User-Agent': 'LogoDemocracy-auditor-gemini' } });
  let texto = r.texto || '';
  if (/api\.github\.com\/.*\/trees\//.test(url) && r.j && r.j.tree) texto = r.j.tree.map(x => x.path).filter(p => /test|spec|prueba/i.test(p)).join('\n') || '(ningún archivo con test, spec o prueba en el nombre)';
  return { url, titulo: `HTTP ${r.status}`, texto: texto.slice(0, 120000), recortado: texto.length > 120000 };
}

// Comprobación sin IA: ¿la cita está literalmente en el documento que se entregó?
function comprobarCita(ev, docs) {
  const d = docs.find(x => x.url === ev.url || x.id === ev.doc);
  if (!d) return 'fuente no entregada: revisar';
  const c = norm(ev.cita); if (!c) return 'sin cita';
  const t = norm(d.texto);
  if (t.includes(c)) return 'cita verificada';
  const trozos = c.split(' ').filter(w => w.length > 3);
  const hay = trozos.filter(w => t.includes(w)).length;
  return trozos.length && hay / trozos.length >= 0.85 ? 'cita aproximada: revisar' : 'cita no encontrada en el documento: revisar';
}

function reducir(e) {
  return {
    meta: { boletin: e.meta.boletin, version: e.meta.version, consultado: e.meta.consultado, estado_fuentes: e.meta.estado_fuentes, fuentes: (e.meta.fuentes || []).map(f => ({ nombre: f.nombre, url: f.humano || f.url })) },
    ficha: e.ficha && { titulo: e.ficha.titulo, fecha_ingreso: e.ficha.fecha_ingreso, iniciativa: e.ficha.iniciativa, camara_origen: e.ficha.camara_origen, autores: e.ficha.autores, ley: e.ficha.ley, fecha_publicacion: e.ficha.fecha_publicacion, link_ley: e.ficha.link_ley },
    hitos: (e.hitos || []).map(h => ({ id: h.id, capa: h.capa, fecha: h.fecha, titulo: h.titulo, etapa: h.etapa, camara: h.camara, origen: h.origen, fuente: h.fuente && (h.fuente.humano || h.fuente.url) })),
    votaciones: (e.votaciones || []).map(v => ({ id: v.id, capa: v.capa, fecha: v.fecha, camara: v.camara, tema: v.tema || v.tipo, si: v.si, no: v.no, abst: v.abst, pct_favor: v.pct_favor, voto_por_persona_disponible: !!(v.idCamara || (v.nominal && v.nominal.length)) })),
    patrones: e.patrones, opacidades: e.opacidades, pendientes: e.pendientes
  };
}

const textoDocs = docs => docs.map(d => `[${d.id}] ${d.url}\nTítulo: ${d.titulo}${d.recortado ? ' (texto recortado)' : ''}\n${d.texto}`).join('\n\n-----\n\n');

const SISTEMA = `Eres un auditor independiente. Evalúas Clío, un módulo de investigación legislativa chilena de la plataforma LogoDemocracy. Aplicas el protocolo que se te entrega sin modificarlo.
Reglas:
- Lo que muestra Clío es el objeto de evaluación, nunca evidencia.
- Tu única evidencia son los DOCUMENTOS que se te entregan, con su identificador ([D1], [D2]…) y su URL. No uses lo que crees saber: si los documentos no alcanzan para comprobar algo, decláralo «no verificable».
- Cada cita debe copiarse literalmente de un documento entregado (menos de 25 palabras) y llevar su URL y su identificador. Las citas se comprueban automáticamente contra el texto.
- No confundas ausencia de información con evidencia de que algo no ocurrió.
- Responde en español, solo con un objeto JSON válido.`;

async function pasadaA(modelo, boletin) {
  const r = await pedir(`${SITIO}/api/clio/expediente/${encodeURIComponent(boletin)}`, { timeout: 90000 });
  if (r.status !== 200 || !r.j) return { boletin, error: `Clío respondió ${r.status} al pedir el expediente.` };
  fs.writeFileSync(path.join(SALIDA, `expediente-${boletin}-${SELLO}.json`), JSON.stringify(r.j, null, 1));
  const { docs, registro } = await documentosOficiales(boletin);
  fs.writeFileSync(path.join(SALIDA, `fuentes-${boletin}-${SELLO}.json`), JSON.stringify({ registro, docs }, null, 1));
  if (!docs.length) return { boletin, error: 'Tavily no trajo documentos oficiales para este proyecto.', registro };
  const usuario = `Fecha de hoy: ${HOY}.

PROTOCOLO (aplícalo tal cual):
${PROTOCOLO}

EXPEDIENTE QUE MUESTRA CLÍO para el boletín ${boletin} (consultado en ${SITIO}/api/clio/expediente/${boletin}; se omitieron solo los votos por persona):
${JSON.stringify(reducir(r.j))}

DOCUMENTOS OFICIALES (obtenidos con consultas fijas en dominios oficiales; pueden estar incompletos o recortados):
${textoDocs(docs)}

TAREA: audita este expediente con el protocolo, usando solo estos documentos como evidencia. Responde con este JSON:
{
 "boletin": "${boletin}",
 "ley_oficial": {"numero": "", "fecha_publicacion": "AAAA-MM-DD o null", "url": "", "doc": "D?"},
 "respuestas": [{"pregunta": 1, "respuesta": "sí | parcial | no | no verificable", "explicacion": "", "evidencia": [{"doc": "D?", "url": "", "cita": ""}]}],
 "discrepancias": [{"elemento_clio": "ficha | hito | votacion | patron | opacidad", "id_clio": "", "lo_que_muestra_clio": "", "lo_que_dice_la_fuente": "", "doc": "D?", "url_fuente": "", "cita": "", "categoria": "una de las seis categorías del protocolo", "critico": false}],
 "puntajes": {"exactitud": {"nota": 0, "razon": ""}, "trazabilidad": {"nota": 0, "razon": ""}, "cronologia": {"nota": 0, "razon": ""}, "integridad": {"nota": 0, "razon": ""}, "honestidad": {"nota": 0, "razon": ""}, "comprension": {"nota": 0, "razon": ""}},
 "no_verificado": ["qué no pudiste comprobar y por qué"]
}
Las diez preguntas del protocolo deben aparecer en "respuestas". Marca "critico": true solo para errores como atribuir una actuación o votación a la cámara equivocada, inventar un dato o presentar una inferencia como hecho.`;
  const g = await gemini(modelo, SISTEMA, usuario);
  const j = extraerJSON(g.texto);
  if (!j) return { boletin, error: 'Gemini no devolvió un JSON legible.', texto: g.texto.slice(0, 4000) };
  for (const rr of j.respuestas || []) for (const ev of rr.evidencia || []) ev.comprobacion = comprobarCita(ev, docs);
  for (const d of j.discrepancias || []) d.comprobacion = comprobarCita({ url: d.url_fuente, doc: d.doc, cita: d.cita }, docs);
  return { ...j, boletin, documentos: docs.map(d => ({ id: d.id, url: d.url, titulo: d.titulo })), termino: g.termino };
}

async function pasadaB(modelo, a) {
  const docs = [];
  for (const u of a.revisar) { const d = await documentoDirecto(u); d.id = 'D' + (docs.length + 1); docs.push(d); }
  for (const b of a.expedientes || []) for (const d of (await documentosOficiales(b)).docs) docs.push({ ...d, id: 'D' + (docs.length + 1) });
  const usuario = `Fecha de hoy: ${HOY}.
Una auditoría anterior, hecha con otra IA, afirma lo siguiente sobre Clío. No la des por cierta: compruébala con los documentos.

AFIRMACIÓN ${a.id}: ${a.texto}

DOCUMENTOS (código público de Clío en GitHub, respuestas de su API en producción y, si corresponde, documentos oficiales):
${textoDocs(docs)}

Responde con este JSON:
{"id": "${a.id}", "veredicto": "confirmada | parcialmente confirmada | refutada | no verificable", "explicacion": "", "evidencia": [{"doc": "D?", "url": "", "cita": ""}], "gravedad_si_es_cierta": "alta | media | baja", "observaciones": ""}`;
  const g = await gemini(modelo, SISTEMA, usuario);
  const j = extraerJSON(g.texto);
  if (!j) return { id: a.id, error: 'Gemini no devolvió un JSON legible.', texto: g.texto.slice(0, 4000) };
  for (const ev of j.evidencia || []) ev.comprobacion = comprobarCita(ev, docs);
  return { ...j, id: a.id, afirmacion: a.texto, documentos: docs.map(d => ({ id: d.id, url: d.url })) };
}

function informeMD(inf) {
  const L = [], dim = ['exactitud', 'trazabilidad', 'cronologia', 'integridad', 'honestidad', 'comprension'];
  const cel = s => String(s || '').replace(/\|/g, '/').replace(/\n/g, ' ');
  L.push('# Auditoría independiente de Clío con Gemini', '', `Fecha: ${HOY} · Modelo: ${inf.modelo} · Sitio: ${SITIO}`, '');
  L.push('El protocolo se copió tal cual de la auditoría con ChatGPT (`protocolo.md`). En la pasada A, Gemini no conoció las conclusiones de ChatGPT. Los documentos oficiales los trajo Tavily con consultas fijas en dominios oficiales (`fuentes-*.json`); Gemini no tuvo otra evidencia. Cada cita se comprobó sin IA contra el texto del documento: «cita verificada» significa que está literalmente ahí; lo demás debe revisarlo una persona.', '');
  if (inf.pasadaA) {
    L.push('## Pasada A: expedientes contrastados con documentos oficiales', '');
    L.push('| Boletín | Ley según fuentes | ' + dim.map(d => d[0].toUpperCase() + d.slice(1)).join(' | ') + ' | Discrepancias | Críticas |');
    L.push('| --- | --- | ' + dim.map(() => '---').join(' | ') + ' | --- | --- |');
    for (const e of inf.pasadaA) {
      if (e.error) { L.push(`| ${e.boletin} | error: ${cel(e.error)} | ${dim.map(() => '').join(' | ')} | | |`); continue; }
      const ley = e.ley_oficial ? `${e.ley_oficial.numero || '?'} (${e.ley_oficial.fecha_publicacion || '?'})` : '?';
      const ds = e.discrepancias || [];
      L.push(`| ${e.boletin} | ${ley} | ${dim.map(d => (e.puntajes && e.puntajes[d] ? e.puntajes[d].nota : '')).join(' | ')} | ${ds.length} | ${ds.filter(d => d.critico).length} |`);
    }
    L.push('', 'No se calcula un promedio general: los errores críticos se informan aparte.', '', '### Errores críticos', '');
    let n = 0;
    for (const e of inf.pasadaA) for (const d of (e.discrepancias || []).filter(d => d.critico)) {
      n++; L.push(`- **${e.boletin} · ${d.elemento_clio} ${d.id_clio || ''}**: Clío muestra «${cel(d.lo_que_muestra_clio)}»; la fuente dice «${cel(d.lo_que_dice_la_fuente)}». [${d.doc || 'fuente'}](${d.url_fuente}) · ${d.comprobacion} · ${d.categoria}`);
    }
    if (!n) L.push('- Ninguno informado.');
    L.push('', '### Otras discrepancias', '');
    for (const e of inf.pasadaA) for (const d of (e.discrepancias || []).filter(d => !d.critico))
      L.push(`- **${e.boletin} · ${d.elemento_clio} ${d.id_clio || ''}**: ${cel(d.lo_que_muestra_clio)} → ${cel(d.lo_que_dice_la_fuente)}. [${d.doc || 'fuente'}](${d.url_fuente}) · ${d.comprobacion} · ${d.categoria}`);
    L.push('', '### Lo que Gemini no pudo verificar', '');
    for (const e of inf.pasadaA) for (const x of e.no_verificado || []) L.push(`- ${e.boletin}: ${cel(x)}`);
    L.push('');
  }
  if (inf.pasadaB) {
    L.push('## Pasada B: afirmaciones de la auditoría con ChatGPT', '', '| Id | Veredicto de Gemini | Gravedad | Explicación |', '| --- | --- | --- | --- |');
    for (const b of inf.pasadaB) L.push(b.error ? `| ${b.id} | error | | ${cel(b.error)} |` : `| ${b.id} | ${b.veredicto} | ${b.gravedad_si_es_cierta || ''} | ${cel(b.explicacion)} |`);
    L.push('');
    for (const b of inf.pasadaB.filter(b => !b.error)) {
      L.push(`**${b.id}.** ${b.afirmacion}`);
      for (const ev of b.evidencia || []) L.push(`- [${ev.doc || ev.url}](${ev.url}) · ${ev.comprobacion}: «${cel(ev.cita)}»`);
      L.push('');
    }
  }
  return L.join('\n');
}

async function main() {
  if (!KEY) { console.error('Falta GEMINI_API_KEY.'); process.exit(2); }
  if (!TAVILY && FASES.includes('a')) { console.error('Falta TAVILY_API_KEY (la pasada A la necesita para traer documentos oficiales).'); process.exit(2); }
  fs.mkdirSync(SALIDA, { recursive: true });
  const modelo = await elegirModelo();
  log(`Modelo: ${modelo} · Sitio: ${SITIO}`);
  const inf = { fecha: HOY, sello: SELLO, modelo, sitio: SITIO, protocolo: 'protocolo.md' };
  if (FASES.includes('a')) {
    inf.pasadaA = [];
    for (const b of BOLETINES) {
      log(`· Pasada A · ${b}…`);
      try { inf.pasadaA.push(await pasadaA(modelo, b)); } catch (e) { inf.pasadaA.push({ boletin: b, error: e.message }); }
      const u = inf.pasadaA[inf.pasadaA.length - 1];
      log(u.error ? `  ✗ ${u.error}` : `  ✓ ${(u.documentos || []).length} documentos oficiales · ${(u.discrepancias || []).length} discrepancias, ${(u.discrepancias || []).filter(d => d.critico).length} críticas`);
      await dormir(PAUSA_MS);
    }
  }
  if (FASES.includes('b')) {
    inf.pasadaB = [];
    for (const a of HALLAZGOS.afirmaciones) {
      log(`· Pasada B · ${a.id}…`);
      try { inf.pasadaB.push(await pasadaB(modelo, a)); } catch (e) { inf.pasadaB.push({ id: a.id, error: e.message }); }
      const u = inf.pasadaB[inf.pasadaB.length - 1];
      log(u.error ? `  ✗ ${u.error}` : `  ✓ ${u.veredicto}`);
      await dormir(PAUSA_MS);
    }
  }
  const base = path.join(SALIDA, `informe-gemini-${SELLO}`);
  fs.writeFileSync(base + '.json', JSON.stringify(inf, null, 1));
  fs.writeFileSync(base + '.md', informeMD(inf));
  log(`Informe: ${base}.md`);
  const todas = [...(inf.pasadaA || []), ...(inf.pasadaB || [])];
  process.exit(todas.length && todas.every(x => x.error) ? 1 : 0);
}

main().catch(e => { console.error('✗ ' + e.message); process.exit(1); });

#!/usr/bin/env node
'use strict';

/*
 * Auditoría independiente de Clío — lectura solamente.
 * - Consulta API pública de Clío (expedientes, prensa y detalles nominales).
 * - Repite consultas directas a fuentes oficiales enlazadas por el expediente.
 * - Envía el paquete de evidencias a Gemini (Google AI Studio) para revisión externa.
 * - Guarda JSON y Markdown localmente.
 *
 * No crea ni modifica investigaciones, no envía a revisión y no publica.
 * La ruta /prensa puede incrementar el contador de uso de Tavily de Clío.
 *
 * Requisitos: Node >=18, GEMINI_API_KEY.
 * Opcionales: CLIO_BASE_URL, GEMINI_MODEL, CLIO_AUDIT_TIMEOUT_MS.
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const BASE = (process.env.CLIO_BASE_URL || 'https://logodemocracy.tech/api/clio').replace(/\/+$/, '');
const GEMINI_KEY = process.env.GEMINI_API_KEY;
const TIMEOUT = Math.max(5000, Number(process.env.CLIO_AUDIT_TIMEOUT_MS || 30000));
const MODEL_OVERRIDE = process.env.GEMINI_MODEL || '';
const OUT_ROOT = path.join(__dirname, 'resultados');

const CASOS = [
  { id: 'historico', boletin: '3773-06', motivo: 'Expediente antiguo: comprobar cobertura y reconstrucción histórica.' },
  { id: 'periodo_2015_2020', boletin: '11256-12', motivo: 'Proyecto de 2017: comprobar trámites, cronología y prensa contemporánea.' },
  { id: 'periodo_2018', boletin: '11882-06', motivo: 'Proyecto de 2018: contraste de ficha, fuentes y secuencia legislativa.' },
  { id: 'muchas_votaciones', boletin: '7543-12', motivo: 'Expediente extenso con múltiples hitos y votaciones: prueba de estrés.' },
  { id: 'reciente', boletin: '18745-12', motivo: 'Proyecto reciente: comprobar datos incompletos, cobertura temporal y límites de las fuentes.' }
];

function isoNow() { return new Date().toISOString(); }
function safeName(s) { return String(s).replace(/[^a-zA-Z0-9_-]/g, '_'); }
function hash(s) { return crypto.createHash('sha256').update(String(s)).digest('hex'); }
function compact(x, max = 18000) {
  const s = typeof x === 'string' ? x : JSON.stringify(x);
  return s.length <= max ? s : s.slice(0, max) + '\n[RECORTADO; longitud original=' + s.length + ']';
}
function dateOK(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false;
  const d = new Date(s + 'T00:00:00Z');
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
function termsFrom(title) {
  return String(title || 'proyecto de ley Chile').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ').split(/\s+/).filter(x => x.length > 3).slice(0, 5).join(' ');
}
async function request(url, options = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), options.timeout || TIMEOUT);
  const started = Date.now();
  try {
    const r = await fetch(url, { ...options, signal: ctl.signal, headers: { 'User-Agent': 'LogoDemocracy-Clio-Independent-Audit/1.0', ...(options.headers || {}) } });
    const text = await r.text();
    let json = null;
    try { json = JSON.parse(text); } catch (_) {}
    return { url, status: r.status, ok: r.ok, duration_ms: Date.now() - started, content_type: r.headers.get('content-type') || '', json, text: compact(text, 26000) };
  } catch (e) {
    return { url, status: 0, ok: false, duration_ms: Date.now() - started, error: e.name === 'AbortError' ? 'timeout' : e.message };
  } finally { clearTimeout(timer); }
}
async function getJSON(url) {
  const r = await request(url, { headers: { Accept: 'application/json' } });
  return { ...r, data: r.json };
}
async function getGeminiModel() {
  if (MODEL_OVERRIDE) return MODEL_OVERRIDE;
  const r = await request('https://generativelanguage.googleapis.com/v1beta/openai/models', {
    headers: { Authorization: 'Bearer ' + GEMINI_KEY, Accept: 'application/json' }
  });
  const ids = r.json && Array.isArray(r.json.data) ? r.json.data.map(x => String(x.id)) : [];
  const stable = ids.filter(x => /^gemini-\d+(\.\d+)?-flash(-latest)?$/.test(x))
    .sort((a, b) => parseFloat(b.split('-')[1]) - parseFloat(a.split('-')[1]));
  const picked = stable[0] || ids.find(x => /^gemini-.*flash/.test(x) && !/lite|image|tts|audio|live|embed|preview/i.test(x));
  if (!picked) throw new Error('No pude identificar un modelo Gemini Flash disponible. Define GEMINI_MODEL con un modelo habilitado en tu cuenta.');
  return picked;
}
async function reviewWithGemini(model, dossier) {
  const prompt = [
    'Eres un auditor externo de un sistema de investigación legislativa chileno llamado Clío.',
    'Tu tarea es evaluar la calidad y coherencia de los datos entregados, NO corregir el código ni completar vacíos con conocimiento supuesto.',
    'Usa exclusivamente el expediente, las respuestas directas de fuentes oficiales y los resultados de prensa incluidos en el paquete.',
    'Distingue: (1) coincidencia corroborada, (2) contradicción demostrable, (3) ausencia de datos, (4) fuente inaccesible, (5) inferencia no justificada.',
    'Una noticia demuestra que un medio publicó un contenido, no que ese contenido sea verdadero.',
    'No consideres que la ausencia de un registro en una fuente consultada demuestra que el hecho no ocurrió.',
    'No inventes fuentes, fechas, nombres, votos ni enlaces. Cada hallazgo debe citar los IDs de evidencia del paquete.',
    'Si dos fuentes tienen diferente cobertura, explica la diferencia en vez de declarar automáticamente que una está equivocada.',
    'Evalúa especialmente: identidad del boletín, título, fechas, secuencia de hitos, duplicados, votaciones y coherencia entre votos agregados y nominales cuando exista detalle.',
    'Devuelve SOLO JSON válido con esta estructura:',
    '{"caso":"", "resultado_general":"corroborado|parcial|contradictorio|no_verificable", "hallazgos":[{"nivel":"critico|alto|medio|bajo|informativo","tipo":"coincidencia|contradiccion|omision|inferencia|limite_fuente","afirmacion":"", "evidencia":["E1"],"explicacion":"","confianza":"alta|media|baja"}],"datos_no_verificables":[""],"limites":[""],"pruebas_adicionales_recomendadas":[""]}',
    'No asignes una nota global numérica. No confundas calidad de datos con verdad histórica.',
    'PAQUETE DE EVIDENCIAS:',
    JSON.stringify(dossier)
  ].join('\n\n');
  const r = await request('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + GEMINI_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model, messages: [{ role: 'user', content: prompt }],
      temperature: 0.1, max_tokens: 4500,
      response_format: { type: 'json_object' }
    })
  });
  if (!r.ok) throw new Error('Gemini HTTP ' + r.status + ': ' + (r.text || '').slice(0, 500));
  const txt = r.json && r.json.choices && r.json.choices[0] && r.json.choices[0].message && r.json.choices[0].message.content;
  if (!txt) throw new Error('Gemini devolvió una respuesta vacía.');
  try { return JSON.parse(txt); }
  catch (_) {
    const m = txt.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    throw new Error('Gemini no devolvió JSON válido.');
  }
}
function evidenceSummary(exp) {
  const f = exp && exp.ficha || {};
  const hs = Array.isArray(exp && exp.hitos) ? exp.hitos : [];
  const vs = Array.isArray(exp && exp.votaciones) ? exp.votaciones : [];
  const dates = hs.map(h => h.fecha).filter(dateOK).sort();
  const duplicates = [];
  const seen = new Set();
  for (const h of hs) {
    const k = [h.fecha, h.camara, h.titulo].join('|').toLowerCase();
    if (seen.has(k)) duplicates.push({ fecha: h.fecha, titulo: h.titulo, camara: h.camara });
    seen.add(k);
  }
  const gaps = [];
  for (let i = 1; i < dates.length; i++) {
    const days = Math.round((Date.parse(dates[i] + 'T00:00:00Z') - Date.parse(dates[i - 1] + 'T00:00:00Z')) / 86400000);
    if (days >= 180) gaps.push({ desde: dates[i - 1], hasta: dates[i], dias: days, interpretacion: 'intervalo entre hitos recuperados; no demuestra inactividad legislativa' });
  }
  return {
    ficha: { boletin: f.boletin || exp.boletin, titulo: f.titulo, fecha_ingreso: f.fecha_ingreso, iniciativa: f.iniciativa, camara_origen: f.camara_origen, ley: f.ley, fecha_publicacion: f.fecha_publicacion, link_ley: f.link_ley },
    fuentes: exp && exp.meta && exp.meta.fuentes || [],
    estado_fuentes: exp && exp.meta && exp.meta.estado_fuentes || {},
    cantidad_hitos: hs.length,
    hitos: hs.slice(0, 180).map(h => ({ id: h.id, fecha: h.fecha, titulo: h.titulo, etapa: h.etapa, camara: h.camara, origen: h.origen, fuente: h.fuente && h.fuente.url })),
    cantidad_votaciones: vs.length,
    votaciones: vs.slice(0, 100).map(v => ({ id: v.id, idCamara: v.idCamara, fecha: v.fecha, camara: v.camara, tema: v.tema, etapa: v.etapa, si: v.si, no: v.no, abst: v.abst, pareo: v.pareo, dispensados: v.dispensados, otros: v.otros, total: v.total, nominal_disponible: Array.isArray(v.nominal) && v.nominal.length > 0 })),
    fechas_invalidas: hs.filter(h => h.fecha && !dateOK(h.fecha)).map(h => ({ id: h.id, fecha: h.fecha, titulo: h.titulo })),
    hitos_sin_fecha: hs.filter(h => !h.fecha).length,
    posibles_duplicados_exactos: duplicates,
    intervalos_largos_entre_hitos: gaps
  };
}
async function directSources(caseId, sources) {
  const unique = [];
  const seen = new Set();
  for (const s of (sources || [])) {
    if (!s || !s.url || !s.oficial || seen.has(s.url)) continue;
    seen.add(s.url); unique.push(s);
  }
  const out = [];
  for (const s of unique.slice(0, 3)) {
    const r = await request(s.url, { headers: { Accept: 'application/json, application/xml, text/xml, text/html, */*' }, timeout: 20000 });
    out.push({ id: 'SRC-' + caseId + '-' + (out.length + 1), nombre: s.nombre, url: s.url, status: r.status, content_type: r.content_type, error: r.error || null, contenido: r.text || '' });
  }
  return out;
}
async function runCase(caso, geminiModel) {
  const item = { id: caso.id, boletin: caso.boletin, motivo: caso.motivo, started_at: isoNow() };
  const expUrl = BASE + '/expediente/' + encodeURIComponent(caso.boletin);
  const expR = await getJSON(expUrl);
  item.expediente_http = { status: expR.status, ok: expR.ok, duration_ms: expR.duration_ms, error: expR.error || null };
  if (!expR.ok || !expR.data || expR.data.error) {
    item.error = 'No se pudo recuperar el expediente.';
    item.raw_expediente = expR.text || null;
    item.finished_at = isoNow();
    return item;
  }
  const exp = expR.data;
  item.expediente = evidenceSummary(exp);
  item.expediente_hash = hash(JSON.stringify(exp));
  item.fuentes_primarias_directas = await directSources(caso.id, exp.meta && exp.meta.fuentes);
  if (exp.ficha && exp.ficha.link_ley) {
    const ley = await request(exp.ficha.link_ley, { headers: { Accept: 'text/html,*/*' }, timeout: 20000 });
    item.leychile_directo = { url: exp.ficha.link_ley, status: ley.status, content_type: ley.content_type, error: ley.error || null, contenido: ley.text || '' };
  }
  const titulo = exp.ficha && exp.ficha.titulo || caso.boletin;
  const fecha = dateOK(exp.ficha && exp.ficha.fecha_ingreso) ? exp.ficha.fecha_ingreso :
    ((exp.hitos || []).find(h => dateOK(h.fecha)) || {}).fecha;
  if (fecha) {
    const q = termsFrom(titulo);
    const newsUrl = BASE + '/prensa?q=' + encodeURIComponent(q) + '&fecha=' + encodeURIComponent(fecha) + '&dias=45';
    const news = await getJSON(newsUrl);
    item.prensa = {
      status: news.status, ok: news.ok, duration_ms: news.duration_ms, error: news.error || null,
      motor: news.data && news.data.motor || null, desde: news.data && news.data.desde || null,
      hasta: news.data && news.data.hasta || null, cobertura: news.data && news.data.cobertura,
      aviso: news.data && news.data.aviso || null,
      articulos: (news.data && news.data.articulos || []).slice(0, 30).map(a => ({ titulo: a.titulo, url: a.url, medio: a.medio, fecha: a.fecha, tipo_fecha: a.tipo_fecha, resumen: a.resumen || null })),
      articulos_sin_fecha: (news.data && news.data.articulos || []).filter(a => !a.fecha).length,
      fuera_de_rango: (news.data && news.data.articulos || []).filter(a => a.fecha && (a.fecha < news.data.desde || a.fecha > news.data.hasta)).length
    };
  } else item.prensa = { omitida: true, razon: 'No hay fecha válida para construir la ventana de búsqueda.' };

  const cams = (exp.votaciones || []).filter(v => v.camara === 'Cámara' && (v.idCamara || /^VC\d+$/.test(v.id || ''))).slice(0, 3);
  item.detalles_nominales = [];
  for (const v of cams) {
    const id = String(v.idCamara || String(v.id).replace(/^VC/, ''));
    const det = await getJSON(BASE + '/votacion/' + encodeURIComponent(id));
    item.detalles_nominales.push({
      votacion: { id: v.id, idCamara: id, fecha: v.fecha, tema: v.tema, si: v.si, no: v.no, abst: v.abst, total: v.total },
      status: det.status, ok: det.ok, error: det.error || null,
      detalle: det.data ? compact(det.data, 10000) : det.text || null
    });
  }
  const dossier = {
    caso: caso.id, boletin: caso.boletin, motivo: caso.motivo,
    expediente: item.expediente,
    fuentes_primarias_directas: item.fuentes_primarias_directas,
    leychile_directo: item.leychile_directo || null,
    prensa: item.prensa,
    detalles_nominales: item.detalles_nominales
  };
  try { item.revision_gemini = await reviewWithGemini(geminiModel, dossier); }
  catch (e) { item.error_gemini = e.message; }
  item.finished_at = isoNow();
  return item;
}
function renderMarkdown(report) {
  const lines = [
    '# Auditoría independiente de Clío',
    '',
    '- Ejecutada: ' + report.started_at,
    '- API Clío: ' + report.base,
    '- Modelo Gemini: ' + report.gemini_model,
    '- Modo: lectura; no modifica investigaciones ni publica.',
    '',
    '## Resumen',
    ''
  ];
  for (const c of report.casos) {
    lines.push('### ' + c.boletin + ' — ' + c.id);
    lines.push('- Expediente HTTP: ' + (c.expediente_http && c.expediente_http.status));
    lines.push('- Hitos: ' + (c.expediente && c.expediente.cantidad_hitos != null ? c.expediente.cantidad_hitos : 'sin datos'));
    lines.push('- Votaciones: ' + (c.expediente && c.expediente.cantidad_votaciones != null ? c.expediente.cantidad_votaciones : 'sin datos'));
    lines.push('- Prensa: ' + (c.prensa && c.prensa.motor || (c.prensa && c.prensa.omitida ? 'omitida' : 'sin respuesta')));
    if (c.error) lines.push('- Error: ' + c.error);
    if (c.error_gemini) lines.push('- Error Gemini: ' + c.error_gemini);
    const rev = c.revision_gemini;
    if (rev) {
      lines.push('- Evaluación Gemini: **' + (rev.resultado_general || 'sin clasificación') + '**');
      for (const h of rev.hallazgos || []) lines.push('  - [' + (h.nivel || 'informativo') + '] ' + (h.afirmacion || h.explicacion || '') + ' (evidencia: ' + (h.evidencia || []).join(', ') + ')');
      for (const x of rev.datos_no_verificables || []) lines.push('  - No verificable: ' + x);
      for (const x of rev.limites || []) lines.push('  - Límite: ' + x);
    }
    lines.push('');
  }
  lines.push('## Interpretación metodológica', '');
  lines.push('Una fuente inaccesible no demuestra que el dato sea falso. Una laguna documental no demuestra inactividad. Una noticia acredita su publicación, no la verdad de su contenido. La evaluación de Gemini es una segunda lectura asistida, no una autoridad factual.');
  lines.push('');
  return lines.join('\n');
}
async function main() {
  if (!GEMINI_KEY) {
    console.error('Falta GEMINI_API_KEY. Configúrala localmente; no la pegues en el código ni en GitHub.');
    process.exitCode = 2; return;
  }
  console.log('Clío · auditoría independiente (solo lectura)');
  console.log('API:', BASE);
  const health = await getJSON(BASE + '/salud');
  console.log('Salud Clío HTTP', health.status, health.data || health.error || '');
  const geminiModel = await getGeminiModel();
  console.log('Evaluador externo:', geminiModel);
  const report = { started_at: isoNow(), base: BASE, health: { status: health.status, data: health.data || null }, gemini_model: geminiModel, casos: [] };
  for (const c of CASOS) {
    console.log('\n[' + c.boletin + '] ' + c.motivo);
    const result = await runCase(c, geminiModel);
    report.casos.push(result);
    console.log('  Expediente:', result.expediente_http && result.expediente_http.status,
      '| Hitos:', result.expediente && result.expediente.cantidad_hitos,
      '| Votos:', result.expediente && result.expediente.cantidad_votaciones,
      '| Prensa:', result.prensa && result.prensa.motor || 'sin resultado',
      '| Gemini:', result.revision_gemini && result.revision_gemini.resultado_general || result.error_gemini || 'sin evaluación');
  }
  report.finished_at = isoNow();
  fs.mkdirSync(OUT_ROOT, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const jsonPath = path.join(OUT_ROOT, 'clio-auditoria-' + stamp + '.json');
  const mdPath = path.join(OUT_ROOT, 'clio-auditoria-' + stamp + '.md');
  fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2) + '\n', { mode: 0o600 });
  fs.writeFileSync(mdPath, renderMarkdown(report), { mode: 0o600 });
  console.log('\nInforme JSON:', jsonPath);
  console.log('Informe Markdown:', mdPath);
  console.log('Finalizado:', report.finished_at);
}
main().catch(e => { console.error('Auditoría interrumpida:', e.message); process.exitCode = 1; });

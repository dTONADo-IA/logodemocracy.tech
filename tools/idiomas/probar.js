/* ¿Funciona cada módulo en cada idioma? (1 de enero de 2027)
   Prueba de punta a punta contra el sitio publicado: escribe como una persona de cada idioma y mira en qué idioma le responden.
     node tools/idiomas/probar.js <sitio> [archivo de salida] [en fr pt …]
   De cada módulo mira dos cosas: cuánto de la pantalla está traducido, y si lo que escribe la IA sale en el idioma de la persona.
   No guarda nada en la cuenta: la comparación va marcada como ejemplo y el tutor conversa sin cuenta. */
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), T = require('./textos'), { quedoEn, catalogo } = require('./lengua');
const [, , SITIO, SALIDA, ...PIDE] = process.argv, TODOS = Object.keys(T), IDS = PIDE.length ? TODOS.filter(l => PIDE.includes(l)) : TODOS, L = [], di = t => { console.log(t); L.push(t); };
const dormir = ms => new Promise(r => setTimeout(r, process.env.CLIO_ENSAYO ? 1 : ms)), NOMBRE = { en: 'Inglés', fr: 'Francés', pt: 'Portugués', de: 'Alemán', it: 'Italiano', ru: 'Ruso', zh: 'Chino', ja: 'Japonés', hi: 'Hindi', ar: 'Árabe', sw: 'Suajili', zu: 'Zulú' };
let SESION = ''; try { SESION = fs.readFileSync(path.join(require('os').homedir(), '.logodemocracy_sesion_examen'), 'utf8').trim(); } catch (e) { /* sin cuenta */ }
// Ágora solo se da por lista donde sus filtros de cuidado entienden el idioma (services/agora/cuidadoIdiomas.js).
const CUIDADO = ['en', 'fr', 'pt', 'de', 'it'], PAIS = { en: 'US', fr: 'FR', pt: 'BR' };
const frases = (x, salta) => { const l = []; (function ve(v, k) { if (typeof v === 'string') l.push(v); else if (v && typeof v === 'object') for (const [a, b] of Object.entries(v)) if (!salta || !salta.test(a)) ve(b, a); })(x); return l; };
const MODULOS = [
  { id: 'sophia', n: 'Sophia', ruta: '/api/sophia/evaluate', cuenta: true, cuerpo: t => ({ text: t.argumento }), lee: j => { const c = j.confiabilidad_factual || {}; return frases(j.gemini_review, /^(tipo|motivo|error.*)$/).concat((j.semantic_review || []).map(x => x && ((x.revision_semantica || {}).razon || x.razon)), Object.keys(c).filter(k => /^claims_/.test(k)).flatMap(k => (Array.isArray(c[k]) ? c[k] : []).map(x => x && x.justificacion))); } },
  { id: 'logos', n: 'Logos', ruta: '/api/logos/reconstruir', cuenta: true, cuerpo: t => ({ posicionA: t.a, posicionB: t.b }), lee: j => frases([(j.a || {}).reconstruccion, (j.b || {}).reconstruccion], /^(id|tipo|origen|estado|cita|huella)$/) },
  { id: 'rey-filosofo', n: 'Rey Filósofo', ruta: '/api/reyfilosofo/message', cuerpo: (t, l) => ({ sessionId: 'prueba-idiomas-' + l + '-' + Date.now().toString(36), content: t.duda }), lee: j => [j.reply || j.content, j.rf && j.rf.adaptacion] },
  { id: 'parecido', n: '¿En qué se parece?', ruta: '/api/parecido/analizar', cuerpo: t => ({ a: { nombre: t.x }, b: { nombre: t.y }, intuicion: t.intuicion, ejemplo: true }), lee: j => frases(j, /^(entrada|traza|motor|huella|estado|tipo|id)$/) },
  { id: 'agora', n: 'Ágora', ruta: '/api/agora/postura/reconstruir', cuenta: true, obliga: true, cuerpo: t => ({ tema: t.tema, postura: t.a }), lee: j => frases(j) },
  { id: 'clio', n: 'Clío', ruta: '/api/clio/rapida/partir', cuerpo: t => ({ pregunta: t.pregunta }), lee: j => frases(j, /^(id|tipo|clave|claves|busca|busquedas|terminos)$/) },
  { id: 'principia', n: 'Principia' }, { id: 'academia', n: 'Academia', textos: true }, { id: 'aletheia', n: 'Aletheia' }, { id: 'lector-libros', n: 'Lector de libros' }, { id: 'cuento', n: 'Cuento' }, { id: 'index', n: 'Portada' }, { id: 'common', n: 'Menú, acceso y pie' }
];
const json = async (u, o) => { const r = await fetch(SITIO + u, { signal: AbortSignal.timeout(75000), ...o }); const j = await r.json().catch(() => null); return { s: r.status, j }; };
const memo = {}, dic = (l, m) => (memo[l + m] = memo[l + m] || json(`/assets/i18n/${l}/${m}.json`).then(r => (r.s === 200 && r.j) || {}, () => ({})));
const local = f => { try { return JSON.parse(fs.readFileSync(path.join(R, f), 'utf8')); } catch (e) { return null; } };
const LARGO = local('tools/i18n/contenido-largo.json') || {}, docs = d => { try { return fs.readdirSync(path.join(R, d)).filter(x => x.endsWith('.md')); } catch (e) { return []; } };
// La lista de textos por traducir guarda frases que ya no se usan: cuentan solo las que siguen en el código.
let CODIGO = ''; (function ve(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (/^(node_modules|\.git|i18n|public|content.*|tests|tools)$/.test(f.name)) continue; if (f.isDirectory()) ve(p); else if (/\.(js|html)$/.test(f.name)) CODIGO += fs.readFileSync(p, 'utf8') + '\n'; } })(R);
CODIGO = CODIGO.replace(/\\u([0-9a-f]{4})/gi, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\'/g, "'").replace(/\s+/g, ' ');
const enUso = {}, seUsa = k => (enUso[k] === undefined ? (enUso[k] = k.split(/\{\d+\}/).every(t => CODIGO.includes(t.trim()))) : enUso[k]);
async function pantalla(l, m) {
  const f = local(`tools/i18n/fuentes/${m}.json`), hay = await dic(l, m), claves = new Set([...Object.keys(await dic('en', m)), ...(Array.isArray(f) ? f : Object.keys(f || {})).filter(seUsa)]), faltan = [...claves].filter(k => !Object.hasOwn(hay, k)), largas = new Set(Array.isArray(LARGO[m + '.json']) ? LARGO[m + '.json'] : []);
  return { total: claves.size, faltan: faltan.filter(k => !largas.has(k)), largas: faltan.filter(k => largas.has(k)).length, pct: claves.size ? Math.floor(100 * (claves.size - faltan.length) / claves.size) : 0 };
}
async function responde(m, l) {
  if (m.obliga && !SESION) return { salta: 'necesita la cuenta del examen: corre antes «examen» una vez' };
  const t = T[l], o = { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-LD-Lang': l, ...(m.id === 'clio' && PAIS[l] ? { 'X-Clio-Pais': PAIS[l] } : {}), ...(m.cuenta && SESION ? { Authorization: 'Bearer ' + SESION } : {}) }, body: JSON.stringify(m.cuerpo(t, l)) };
  let r; for (const v of [0, 1, 2]) { r = await json(m.ruta, o).catch(e => ({ s: 0, j: { error: e.message } })); if (r.s === 200 || (r.s && r.s < 429) || /diario|cupo|sin cuenta/i.test((r.j || {}).error || '') || v > 1) break; await dormir(v ? 65000 : 25000); }
  if (r.s !== 200) return { falla: ((r.j || {}).error || 'el sitio respondió ' + r.s).slice(0, 160) };
  const esta = catalogo(await dic(l, 'common'), await dic(l, m.id)), c = { bien: 0, es: [], otro: [] };
  for (const x of m.lee(r.j || {})) {
    const s = String(x || '').replace(/\s+/g, ' ').trim(); if (!s || (s.match(/\p{L}+/gu) || []).length < 4 && !/[\u3040-\u9fff]{8,}/.test(s)) continue;
    const de = quedoEn(s, l); if (de === l) c.bien++; else if (esta(s)) continue; else if (de === 'es') c.es.push(s); else if (de) c.otro.push(de + ': ' + s);
  }
  return c;
}
const corto = s => (s.length > 130 ? s.slice(0, 128) + '…' : s);
(async () => {
  di('LOS MÓDULOS EN CADA IDIOMA · ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC · ' + SITIO); const fin = {};
  for (const l of IDS) {
    di('\n== ' + NOMBRE[l] + ' =='); const p = {}; for (const m of MODULOS) p[m.id] = await pantalla(l, m.id);
    const a = {}, fila = async ids => { for (const id of ids) { a[id] = await responde(MODULOS.find(m => m.id === id), l); await dormir(1500); } };
    await Promise.all([fila(['sophia', 'logos']), fila(['rey-filosofo', 'parecido', 'agora', 'clio'])]);
    fin[l] = { listos: [], casi: [], no: [] };
    for (const m of MODULOS) {
      const q = p[m.id], r = a[m.id], nota = []; let ia = '', ok = true;
      if (r) { ok = !r.falla && !r.salta && r.bien > 0 && !r.es.length && !r.otro.length; ia = r.falla ? ' · la IA no respondió' : r.salta ? ' · sin probar la IA' : ok ? ' · la IA responde bien' : ` · la IA: ${r.bien} textos bien, ${r.es.length} en español, ${r.otro.length} en otro idioma`; if (r.falla || r.salta) nota.push(r.falla || r.salta); else [...r.es, ...r.otro].slice(0, 3).forEach(x => nota.push(corto(x))); }
      if (m.id === 'agora' && !CUIDADO.includes(l)) { ok = false; nota.push('Los filtros de cuidado todavía no entienden bien este idioma.'); }
      if (m.textos) { const t = docs('pages/academy/content').length, h = docs('pages/academy/content-i18n/' + l).length; ia = ` · lecturas traducidas: ${h} de ${t}`; if (h < t - 2) ok = false; }
      const g = ok && q.pct >= 97 ? 'listos' : ok && q.pct >= 85 ? 'casi' : 'no'; fin[l][g].push(m.n);
      di(`  ${{ listos: '✓', casi: '≈', no: '✗' }[g]} ${m.n}: pantalla ${q.pct} %${q.faltan.length ? ` (faltan ${q.faltan.length})` : ''}${q.largas ? ` · ${q.largas} textos largos en español` : ''}${ia}`); nota.forEach(x => di('      ' + x));
    }
  }
  di('\n== En resumen ==');
  for (const l of IDS) di(`  ${NOMBRE[l]}\n     Listos: ${fin[l].listos.join(', ') || 'ninguno'}${fin[l].casi.length ? '\n     Casi listos: ' + fin[l].casi.join(', ') : ''}${fin[l].no.length ? '\n     En preparación: ' + fin[l].no.join(', ') : ''}`);
  if (SALIDA && SALIDA !== '-') fs.writeFileSync(SALIDA, L.join('\n') + '\n');
})();

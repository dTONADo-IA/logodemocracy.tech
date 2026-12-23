/* =========================================================
   Clío · Texto inicial y final
   Compara el texto con que entró un proyecto (moción o mensaje) y el
   último que aprobó el Congreso. Los dos salen de los documentos
   abiertos de la BCN (datos.bcn.cl). La comparación es determinista:
   párrafo contra párrafo, sin IA. Dice QUÉ cambió, no por qué ni
   quién lo propuso.
   ========================================================= */
'use strict';
const { proyectoBCN, PAUSA } = require('./bcn');
const DIAS_CACHE = 180, MAX_LISTA = 60, MAX_TEXTO = 1500, PARECIDO = 0.6;
const cache = new Map();
const dormir = ms => new Promise(r => setTimeout(r, ms));
const DOC = /^https?:\/\/datos\.bcn\.cl\/recurso\/cl\/documento\/(\d+)$/;

/* ---------- Qué documentos comparar ---------- */
// «Versión proyecto de ley» trae solo el texto; el oficio lo trae con sus formalidades. Si el primero falla, se usa el otro.
function candidatos(tramites) {
  const conDoc = (tramites || []).filter(t => DOC.test(t.doc || ''));
  const orden = (a, b) => (/^versi[oó]n/i.test(b.descripcion) ? 1 : 0) - (/^versi[oó]n/i.test(a.descripcion) ? 1 : 0);
  const deFecha = (lista, f) => lista.filter(t => t.fecha === f).sort(orden).slice(0, 2);
  const ingreso = conDoc.filter(t => /ingreso proyecto/i.test(t.descripcion) && !/^oficio/i.test(t.descripcion));
  const inicial = ingreso.length ? deFecha(ingreso, ingreso.map(t => t.fecha).sort()[0]) : [];
  const ley = conDoc.filter(t => /oficio (de )?ley a/i.test(t.descripcion) && !/consulta/i.test(t.descripcion));
  const aprob = conDoc.filter(t => /oficio (de )?aprobaci[oó]n/i.test(t.descripcion));
  const base = ley.length ? ley : aprob;
  const final = base.length ? deFecha(base, base.map(t => t.fecha).sort().pop()) : [];
  return { inicial, final, es_ley: ley.length > 0 };
}

/* ---------- Leer un documento de la BCN (Akoma Ntoso) ---------- */
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const desescapar = s => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] !== '#') return ENT[e.toLowerCase()] || m;
  const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
  return n > 0 && n <= 0x10FFFF ? String.fromCodePoint(n) : ' ';
});
function parrafos(xml) {
  // Hay dos formatos: texto corrido (<mainBody>) y texto marcado por artículos (<body>), donde el número va aparte (<num>).
  const s = String(xml || ''), i = s.indexOf('</meta>'); if (i < 0) return [];
  return s.slice(i).replace(/[\r\n\t]+/g, ' ').replace(/<\/num>/gi, ' ').replace(/<\/(p|heading|td|li)>|<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').split('\n')
    .map(p => desescapar(p).replace(/[\s\u00a0]+/g, ' ').trim()).filter(p => /[a-záéíóúñ0-9]/i.test(p));
}
const ARTICULO = /^[^\p{L}]*art[ií]culo\b/iu;
const TITULO_PL = /^[^\p{L}]*(?:p\s*r\s*o\s*y\s*e\s*c\s*t\s*o\s+d\s*e\s+l\s*e\s*y|proyecto de ley)\b[^\p{L}]*$/iu;
const ORDEN = /^[^\p{L}]*(agr[eé]g|reempl[aá]z|modif[ií]|introd[uú]c|sustit[uú]y|interc[aá]l|elim[ií]n|der[oó]g|supr[ií]m|incorp[oó]r)/iu;
const CIERRE = /^[^\p{L}]*(dios guarde a|habi[eé]ndose cumplido|hago presente a|lo\s*q\s*ue tengo a honra|acompaño a v)/iu;
// Deja solo el articulado: sin los fundamentos de la moción o del mensaje ni las formalidades del oficio.
function articulado(ps) {
  // Si no hay título, se parte en el primer artículo y en la orden que lo antecede («Agrégase el siguiente artículo…»).
  let a = ps.findIndex(p => ARTICULO.test(p)); if (a < 0) a = ps.findIndex(p => ORDEN.test(p)); if (a < 0) return [];
  while (a > 0 && ORDEN.test(ps[a - 1])) a--;
  let desde = -1; ps.forEach((p, i) => { if (TITULO_PL.test(p) && ps.slice(i + 1, i + 6).some(q => ARTICULO.test(q) || ORDEN.test(q))) desde = i + 1; });
  if (desde < 0) desde = a;
  const fin = ps.findIndex((p, i) => i > desde && CIERRE.test(p));
  const r = ps.slice(desde, fin < 0 ? undefined : fin);
  while (r.length > 1 && !/[.:;,”"»)]$/.test(r[r.length - 1]) && r[r.length - 1].split(' ').length < 12) r.pop();   // firmas y cargos
  return r;
}

/* ---------- Comparar ---------- */
const palabras = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z0-9]+/g) || [];
// La numeración («Artículo 12.-», «b)», «3.») no cuenta: que un artículo cambie de número no cambia lo que dice.
const NUMERO = /^[^\p{L}\d]*(?:art[ií]culo\s+(?:\d+|[uú]nico|primero|segundo|tercero|cuarto|quinto|sexto|s[eé]ptimo|octavo|noveno|d[eé]cimo)[°ºª]?(?:\s*(?:bis|ter|qu[aá]ter)\b)?|\d{1,3}\s*[.)°º]|[a-z]{1,4}\s*[.)])[\s.°º)\-–—:]*/iu;
// Las instrucciones breves («Reemplázase el artículo 5 por el siguiente:») se parecen todas: solo se emparejan si nombran los mismos números.
function bolsa(texto) { const limpio = texto.replace(NUMERO, '') || texto, t = palabras(limpio), m = new Map(); t.forEach(w => m.set(w, (m.get(w) || 0) + 1)); return { texto, n: t.length, m, clave: t.join(' '), orden: t.length < 15 && ORDEN.test(limpio) ? 'x' + (limpio.match(/\d+/g) || []).join(',') : '' }; }
function parecido(a, b) {
  if (a.orden !== b.orden) return 0;
  if (Math.min(a.n, b.n) * 2 < PARECIDO * (a.n + b.n)) return 0;   // ni aunque uno contuviera entero al otro
  let c = 0; const [x, y] = a.m.size < b.m.size ? [a, b] : [b, a];
  x.m.forEach((v, k) => { const w = y.m.get(k); if (w) c += Math.min(v, w); });
  return 2 * c / (a.n + b.n);
}
// Diferencia palabra a palabra: [['=', texto], ['-', quitado], ['+', agregado]]
function diferencia(antes, despues) {
  const A = antes.split(' '), B = despues.split(' '); if (A.length * B.length > 400000) return null;
  const c = w => palabras(w).join('') || w, a = A.map(c), b = B.map(c), W = b.length + 1, L = new Uint16Array((a.length + 1) * W);
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i * W + j] = a[i] === b[j] ? L[(i + 1) * W + j + 1] + 1 : Math.max(L[(i + 1) * W + j], L[i * W + j + 1]);
  const out = [], pon = (o, w) => { const u = out[out.length - 1]; if (u && u[0] === o) u[1] += ' ' + w; else out.push([o, w]); };
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { pon('=', B[j]); i++; j++; }
    else if (i < a.length && (j >= b.length || L[(i + 1) * W + j] >= L[i * W + j + 1])) pon('-', A[i++]);
    else pon('+', B[j++]);
  }
  return out;
}
function comparar(inicial, final) {
  const A = inicial.map(bolsa).filter(x => x.n), B = final.map(bolsa).filter(x => x.n);
  const usada = new Set(), par = new Array(B.length).fill(null), porClave = new Map();
  A.forEach((a, i) => { if (!porClave.has(a.clave)) porClave.set(a.clave, []); porClave.get(a.clave).push(i); });
  B.forEach((b, j) => { const l = porClave.get(b.clave); if (l && l.length) { const i = l.shift(); usada.add(i); par[j] = { i, s: 1 }; } });
  const posibles = [];
  B.forEach((b, j) => { if (par[j] || b.n < 5) return; A.forEach((a, i) => { if (usada.has(i) || a.n < 5) return; const s = parecido(a, b); if (s >= PARECIDO) posibles.push([s, i, j]); }); });
  posibles.sort((x, y) => y[0] - x[0] || x[2] - y[2] || x[1] - y[1]).forEach(([s, i, j]) => { if (par[j] || usada.has(i)) return; usada.add(i); par[j] = { i, s }; });
  const r = { iguales: 0, modificados: [], nuevos: [], quitados: [] }; let pIgual = 0, pMod = 0, pNuevo = 0;
  B.forEach((b, j) => {
    const p = par[j];
    if (!p) { r.nuevos.push(b.texto); pNuevo += b.n; }
    else if (A[p.i].clave === b.clave) { r.iguales++; pIgual += b.n; }
    else { r.modificados.push({ antes: A[p.i].texto, despues: b.texto, s: p.s }); pMod += b.n; }
  });
  A.forEach((a, i) => { if (!usada.has(i)) r.quitados.push(a.texto); });
  const total = pIgual + pMod + pNuevo, suma = l => l.reduce((n, x) => n + x.n, 0);
  return { ...r, palabras: { inicial: suma(A), final: total, iguales: pIgual, modificadas: pMod, nuevas: pNuevo } };
}
const corta = s => (s.length > MAX_TEXTO ? s.slice(0, MAX_TEXTO).replace(/\s+\S*$/, '') + ' […]' : s);
function presentar(c) {
  return {
    totales: { iguales: c.iguales, modificados: c.modificados.length, nuevos: c.nuevos.length, quitados: c.quitados.length },
    palabras: c.palabras, tope: MAX_LISTA,
    modificados: c.modificados.slice(0, MAX_LISTA).map(m => { const largo = Math.max(m.antes.length, m.despues.length) > MAX_TEXTO * 2; return largo ? { antes: corta(m.antes), despues: corta(m.despues) } : { dif: diferencia(m.antes, m.despues) }; }),
    nuevos: c.nuevos.slice(0, MAX_LISTA).map(corta), quitados: c.quitados.slice(0, MAX_LISTA).map(corta)
  };
}

/* ---------- Traer ---------- */
async function bajar(doc, limite) {
  const id = (String(doc).match(DOC) || [])[1]; if (!id) throw new Error('documento no válido');
  const ms = Math.min(15000, limite - Date.now()); if (ms < 1000) throw new Error('tiempo de espera');
  const r = await fetch(`https://datos.bcn.cl/recurso/cl/documento/${id}.xml`, { signal: AbortSignal.timeout(ms), headers: { 'User-Agent': 'LogoDemocracy-Clio/1.0' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const ps = articulado(parrafos(await r.text())); if (!ps.length) throw new Error('sin articulado');
  return ps;
}
function cacheBD() { try { const m = require('mongoose'); return m.connection.readyState === 1 ? require('../../models/ClioCache') : null; } catch (e) { return null; } }
let COPIA; const copiaIncluida = b => { if (!COPIA) { try { COPIA = require('./data/textos-copia.json').proyectos || {}; } catch (e) { COPIA = {}; } } return COPIA[b] || null; };
const falla = (m, status) => Object.assign(new Error(m), { status });

async function calcular(tramites, { pausa = PAUSA + 300, limite = Date.now() + 50000 } = {}) {
  const c = candidatos(tramites);
  if (!c.inicial.length) throw falla('La Biblioteca del Congreso no tiene el texto con que ingresó este proyecto.', 404);
  if (!c.final.length) throw falla('Este proyecto todavía no tiene un texto aprobado por el Congreso en la Biblioteca, así que no hay con qué comparar.', 404);
  let consultas = 0;
  const primero = async lista => {
    for (const t of lista) {
      if (consultas++) { if (Date.now() + pausa + 2000 > limite) break; await dormir(pausa); }
      try { return { t, ps: await bajar(t.doc, limite) }; } catch (e) { /* prueba el otro documento de la misma fecha */ }
    }
    throw falla('La Biblioteca del Congreso no entregó uno de los dos textos. Intenta de nuevo en unos minutos.', 502);
  };
  const a = await primero(c.inicial), b = await primero(c.final);
  const info = x => ({ fecha: x.t.fecha, tipo: x.t.descripcion, url: x.t.doc });
  return { inicial: info(a), final: { ...info(b), es_ley: c.es_ley }, ...presentar(comparar(a.ps, b.ps)), consultado: new Date().toISOString() };
}
async function textosDe(boletin) {
  const limite = Date.now() + 50000;   // Vercel corta a los 60 s: el plazo cuenta desde la primera consulta
  const bcn = await proyectoBCN(boletin).catch(() => { throw falla('La Biblioteca del Congreso no respondió. Intenta de nuevo en unos minutos.', 502); });
  if (!bcn) throw falla('La Biblioteca del Congreso no tiene documentos de este proyecto.', 404);
  // La comparación guardada vale mientras los documentos sean los mismos.
  const c = candidatos(bcn.tramites), firma = [...c.inicial, ...c.final].map(t => t.doc).join('|'), clave = 'textos1:' + boletin;
  const sirve = g => g && g.firma === firma ? g.v : null;
  const m = sirve(cache.get(boletin)) || sirve(copiaIncluida(boletin)); if (m) return m;
  const BD = cacheBD();
  if (BD) { const g = await BD.findOne({ clave }).lean().catch(() => null); const v = sirve(g && g.valor); if (v) { cache.set(boletin, { firma, v }); return v; } }
  const v = await calcular(bcn.tramites, { limite });
  cache.set(boletin, { firma, v });
  if (BD) await BD.updateOne({ clave }, { $set: { valor: { firma, v }, hasta: new Date(Date.now() + DIAS_CACHE * 86400e3) } }, { upsert: true }).catch(() => {});
  return v;
}
module.exports = { textosDe, calcular, candidatos, _parrafos: parrafos, _articulado: articulado, _comparar: comparar, _diferencia: diferencia, _presentar: presentar };

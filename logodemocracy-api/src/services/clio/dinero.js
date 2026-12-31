/* =========================================================
   Clío · La plata del Estado
   Presupuesto Abierto (Dirección de Presupuestos) publica cada pago del gobierno central: quién paga, a quién, por qué y cuánto.
   Es abierto, no pide clave y se actualiza cada mes. Licencia CC BY-SA 4.0: hay que nombrar la fuente y enlazarla.
     de una empresa     cuánto se le registró, qué organismos, el pago mayor y los dos años anteriores
     de un organismo    quiénes recibieron más
   Lo que NO dice: compras de empresas públicas, plata entre privados ni si un pago estuvo bien o mal hecho.
   El nombre se busca en una copia con fecha de los mayores proveedores (data/proveedores.json, tools/clio/proveedores.js);
   si falta, se pide en vivo. Con MERCADO_PUBLICO_TICKET se agrega cómo se compró y cuántos ofertaron (ChileCompra).
   ========================================================= */
'use strict';
const API = 'https://api.presupuestoabierto.gob.cl/api/v1/data/pagos', SITIO = 'https://presupuestoabierto.gob.cl/', MP = 'https://api.mercadopublico.cl/servicios/v1/publico/';
const TOPE = 6000, DIAS = 7, memoria = new Map();
const plano = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9ñ&]+/g, ' ').trim();
const bd = () => { try { const m = require('mongoose'); return m.connection.readyState === 1 ? require('../../models/ClioCache') : null; } catch (e) { return null; } };

async function traer(url, ms) {
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json', 'User-Agent': 'LogoDemocracy-Clio/1.0' } }); if (!r.ok) throw new Error('HTTP ' + r.status); return JSON.parse(await r.text()); } finally { clearTimeout(tm); }
}
// Las mismas direcciones que el sitio ofrece para descargar sus datos.
function direccion({ por, donde, orden = 'sum', n }) {
  return API + '?' + (por ? 'group-by=' + encodeURIComponent(JSON.stringify(por)) + '&' : '') + 'where=' + encodeURIComponent(JSON.stringify(donde)) + (n ? '&order-by=' + encodeURIComponent(JSON.stringify([orden, 'desc'])) + '&limit=' + n : '');
}
const pagos = (o, ms = 20000) => traer(direccion(o), ms).then(l => { if (!Array.isArray(l)) throw new Error('respuesta'); return l; });
async function guardado(clave, dias, hacer) {
  const c = memoria.get(clave); if (c && Date.now() - c.t < dias * 864e5) return c.v;
  const BD = bd(); if (BD) { const g = await BD.findOne({ clave }).lean().catch(() => null); if (g && g.valor && Date.now() - g.valor.t < dias * 864e5) { memoria.set(clave, g.valor); return g.valor.v; } }
  // El 30 y el 31 de diciembre de 2026 la lista de pagos de Cenabast no llegó a tiempo. Si el sitio oficial no responde, sirve la última copia: cada dato dice hasta qué mes llega.
  let vieja = c || null, v; try { if (!vieja && BD) vieja = ((await BD.findOne({ clave }).lean().catch(() => null)) || {}).valor || null; v = await hacer(); } catch (e) { if (vieja && vieja.v && Date.now() - vieja.t < 60 * 864e5) return vieja.v; throw e; }
  const valor = { t: Date.now(), v }; if (valor.v === null || valor.v && valor.v.falta) return valor.v; if (memoria.size > 300) memoria.clear(); memoria.set(clave, valor);
  if (BD) await BD.updateOne({ clave }, { $set: { valor, hasta: new Date(Date.now() + Math.max(dias, 60) * 864e5) } }, { upsert: true }).catch(() => {});
  return valor.v;
}

/* ---------- El nombre ---------- */
// Solo empresas e instituciones: los RUT de personas quedan fuera de la copia y de las respuestas.
const esPersona = rut => { const n = parseInt(String(rut).split('-')[0], 10); return !(n >= 5e7) || n === 55555555; };
const resumir = l => l.filter(x => x && x.nombre_beneficiario && !esPersona(x.beneficiario)).map(x => [x.beneficiario, String(x.nombre_beneficiario).trim(), Math.round(x.sum)]);
async function indice() {
  try { const d = require('./data/proveedores.json'); if (d && Array.isArray(d.l) && d.l.length > 500) return d; } catch (e) { /* todavía no hay copia */ }
  return guardado('dinero-indice', 30, async () => { const anio = new Date().getUTCFullYear(); return { anio, copiado: new Date().toISOString().slice(0, 10), l: resumir(await pagos({ por: ['beneficiario'], donde: { periodo: anio, proveedor: true, intraestado: false }, n: TOPE }, 45000)) }; });
}
// Nombres de la calle que no se parecen a la razón social.
const ALIAS = { cge: 'compania general de electricidad', entel: 'empresa nacional de telecomunicaciones', enap: 'empresa nacional del petroleo', codelco: 'corporacion nacional del cobre', copec: 'compania de petroleos de chile copec', aliservice: 'soc administradora de casinos y servicios aliservice', bancoestado: 'banco del estado de chile', integra: 'fundacion educacional para el desarollo integral', limchile: 'limchile',
  soser: 'soc de servicios de alimentacion' /* la prensa la nombra «Sociedad Servicios de Alimentación (SOSER)» */ };
const COMUN = /^(soc|sociedad|empresa|emp|compania|cia|constructora|comercial|comercializadora|distribuidora|fundacion|fund|corporacion|corp|grupo|servicios|inversiones|inmobiliaria|laboratorio|laboratorios|clinica|concesionaria|administradora|de|del|la|el|los|las|y|e)$/, FINAL = /^(s|a|sa|spa|ltda|limitada|chile|e|i|r|l|eirl|sociedad|anonima)$/;
const nucleo = t => { const w = plano(t).split(' '); while (w.length > 1 && COMUN.test(w[0])) w.shift(); while (w.length > 1 && FINAL.test(w[w.length - 1])) w.pop(); return w; };
// Tiene que empezar igual: «Salud» no es «Salud y Vida S.A.», y una mención de pasada no sirve.
function buscarNombre(nombre, l) {
  const p = plano(nombre), a = Object.hasOwn(ALIAS, p.replace(/ /g, '')) ? ALIAS[p.replace(/ /g, '')] : '', w = a ? plano(a).split(' ') : nucleo(nombre); if (w.join('').length < 4 || (w.length === 1 && /^(salud|banco|agua|aguas|minera|municipalidad|universidad|hospital|energia|transportes|chile|nacional|servicio|servicios)$/.test(w[0]))) return [];
  return l.filter(x => { if (/^(i |ilustre )?municipalidad/.test(plano(x[1])) && !/municipalidad/.test(p)) return false; const n = a ? plano(x[1]).split(' ') : nucleo(x[1]); return w.every((y, i) => n[i] === y) && (w.length > 1 || w[0].length > 3); }).sort((x, y) => y[2] - x[2]).slice(0, 2);
}

/* ---------- De una empresa ---------- */
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const compra = oc => (/^\d+-\d+-[A-Z]{2}\d{2}$/.test(String(oc || '')) ? { codigo: oc, url: 'https://www.mercadopublico.cl/PurchaseOrder/Modules/PO/DetailsPurchaseOrder.aspx?codigoOC=' + oc, modo: /-CM\d\d$/.test(oc) ? 'convenio marco' : /-AG\d\d$/.test(oc) ? 'compra ágil' : '' } : null);
async function deEmpresa([rut, nombre, total], anio) {
  const donde = { beneficiario: rut, periodo: anio }, l = await Promise.allSettled([pagos({ por: ['mes'], donde }), pagos({ por: ['partida', 'capitulo'], donde, n: 5 }), pagos({ donde, orden: 'devengo', n: 3 }), ...[1, 2].map(k => pagos({ por: ['periodo'], donde: { beneficiario: rut, periodo: anio - k } }))]), v = k => (l[k].status === 'fulfilled' ? l[k].value : null);
  const meses = v(0), suma = meses && meses.reduce((n, x) => n + x.sum, 0);
  return { rut, nombre, anio, total: Math.round(suma || total), hasta: meses && meses.length ? Math.max(...meses.map(x => x.mes)) : null,
    organismos: (v(1) || []).filter(x => x.sum > 0).map(x => ({ nombre: x.nombre_capitulo, ministerio: x.nombre_partida, total: Math.round(x.sum) })),
    mayores: (v(2) || []).filter(x => x.devengo > 0).map(x => ({ monto: Math.round(x.devengo), fecha: String(x.fecha_documento || '').slice(0, 10), organismo: x.nombre_area || x.nombre_capitulo, por: x.nombre_asignacion || x.nombre_item || x.nombre_subtitulo, compra: compra(x.orden_de_compra) })).filter(x => /^\d{4}-\d\d-\d\d$/.test(x.fecha)),
    antes: [1, 2].map(k => ({ anio: anio - k, total: v(2 + k) ? Math.round(v(2 + k).reduce((n, x) => n + x.sum, 0)) : null })).filter(x => x.total !== null), parcial: l.some(x => x.status === 'rejected') };
}
/* ---------- De un organismo ---------- */
// El registro escribe «CENTRAL DE ABASTECIMIENTOS…», «SERV. NAC. …»: se compara por el comienzo de cada palabra y se aceptan abreviaturas.
const SIGLAS_ORG = { cenabast: 'central abastecimiento', junaeb: 'auxilio escolar becas', junji: 'jardines infantiles', minsal: 'subsecretaria salud publica', fonasa: 'fondo nacional salud', mop: 'direccion general obras publicas', serviu: 'serviu region metropolitana', gendarmeria: 'gendarmeria', minvu: 'subsecretaria vivienda urbanismo', sence: 'capacitacion empleo', indap: 'desarrollo agropecuario' };
function elegirOrganismo(nombre, lista) {
  const w = plano(nombre).split(' ').filter(x => x.length > 2 && !COMUN.test(x)), s = w.find(x => Object.hasOwn(SIGLAS_ORG, x)), ws = s ? SIGLAS_ORG[s].split(' ') : w.filter(x => !(w.length > 2 && /^(nacional|chile)$/.test(x)));
  const calza = (y, z) => z.startsWith(y.slice(0, Math.max(5, y.length - 2))) || (z.length > 2 && z.length < y.length && y.startsWith(z));
  return ws.length ? lista.filter(x => { const n = plano(x.nombre_capitulo).split(' '); return ws.every(y => n.some(z => calza(y, z))); }).sort((a, b) => a.nombre_capitulo.length - b.nombre_capitulo.length)[0] || null : null;
}
// Códigos de la Ley de Presupuestos, por si la lista no trae el nombre. Cenabast es la partida 16, capítulo 05.
const CODIGO = { cenabast: [16, 5], fonasa: [16, 2] };
async function deOrganismo(nombre, anio) {
  const w = plano(nombre).split(' ').filter(x => x.length > 2 && !COMUN.test(x)); if (w.join('').length < 5) return null;
  const lista = await guardado('dinero-organismos-' + anio, 30, () => pagos({ por: ['partida', 'capitulo'], donde: { periodo: anio }, n: 500 }, 25000));
  let o = elegirOrganismo(nombre, lista); const sg = plano(nombre).split(' ').find(x => Object.hasOwn(CODIGO, x)) || (/central.*abastec/.test(plano(nombre)) ? 'cenabast' : '');
  if (!o && sg) { const [pa, ca] = CODIGO[sg]; o = lista.find(x => +x.partida === pa && +x.capitulo === ca) || (await pagos({ por: ['partida', 'capitulo'], donde: { partida: pa, capitulo: ca, periodo: anio }, n: 1 }).catch(() => []))[0] || null; }
  if (!o) { const w0 = w.map(y => y.slice(0, 6)); return { falta: 'no_figura', parecidos: lista.filter(x => w0.some(y => plano(x.nombre_capitulo).includes(y))).slice(0, 6).map(x => x.nombre_capitulo) }; }
  const donde = { partida: o.partida, capitulo: o.capitulo, periodo: anio }, [l0, m] = await Promise.all([pagos({ por: ['beneficiario'], donde: { ...donde, proveedor: true, intraestado: false }, n: 12 }, 30000), pagos({ por: ['mes'], donde }).catch(() => [])]);
  // Si no hay nada marcado como proveedor, se mira a todos los que recibieron.
  const l = resumir(l0).length ? l0 : await pagos({ por: ['beneficiario'], donde, n: 20 }).catch(() => []); const p = resumir(l).filter(x => x[2] > 0).slice(0, 8); return p.length ? { nombre: o.nombre_capitulo, anio, total: Math.round(o.sum), hasta: m.length ? Math.max(...m.map(x => x.mes)) : null, proveedores: p.map(x => ({ rut: x[0], nombre: x[1], total: x[2] })), url: SITIO + 'institutions/' + o.partida + '/' + o.capitulo + '?view=providers' } : { falta: 'sin_proveedores', nombre: o.nombre_capitulo, total: Math.round(o.sum) || null, url: SITIO + 'institutions/' + o.partida + '/' + o.capitulo };
}
/* ---------- Cómo se compró (ChileCompra, con ticket) ---------- */
// El servicio no acepta dos consultas a la vez: van de a una. El ticket nunca sale en una respuesta ni en un error.
async function deCompra(codigo) {
  const t = process.env.MERCADO_PUBLICO_TICKET; if (!t) return null;
  return guardado('dinero-oc-' + codigo, 60, async () => {
    const uno = async (ruta, c) => { const j = await traer(MP + ruta + '.json?codigo=' + encodeURIComponent(c) + '&ticket=' + encodeURIComponent(t), 9000).catch(() => { throw new Error('ChileCompra no respondió'); }); return j && Array.isArray(j.Listado) ? j.Listado[0] : null; };
    const oc = await uno('ordenesdecompra', codigo); if (!oc) return null; const lic = String(oc.CodigoLicitacion || '').trim(); let ofertas = null, nombre = '';
    if (/^[\w-]{6,24}$/.test(lic)) { await new Promise(r => setTimeout(r, 1200)); const x = await uno('licitaciones', lic).catch(() => null); if (x) { nombre = String(x.Nombre || '').slice(0, 200); const n = x.Adjudicacion && parseInt(x.Adjudicacion.NumeroOferentes, 10); ofertas = Number.isFinite(n) && n > 0 ? n : null; } }
    return { objeto: String(oc.Nombre || '').slice(0, 200), licitacion: lic, nombre, ofertas, url: lic ? 'https://www.mercadopublico.cl/Procurement/Modules/RFB/DetailsAcquisition.aspx?idlicitacion=' + encodeURIComponent(lic) : '' };
  });
}
async function dinero(b, deps = {}) {
  const limpio = (x, n) => String(x == null ? '' : x).replace(/[<>\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n), nombres = (Array.isArray(b && b.empresas) ? b.empresas : []).slice(0, 2).map(x => limpio(x, 60)).filter(x => x.length > 2), organismo = limpio(b && b.organismo, 80), otros = (Array.isArray(b && b.otros) ? b.otros : []).slice(0, 3).map(x => limpio(x, 60)).filter(x => x.length > 5);
  if (!nombres.length && !organismo) throw Object.assign(new Error('Falta el nombre de una empresa o de un organismo.'), { status: 400 });
  const I = await (deps.indice || indice)(), vistos = new Set(), empresas = [], sin = [];
  for (const n of nombres) { const l = buscarNombre(n, I.l).filter(x => !vistos.has(x[0]) && vistos.add(x[0])); l.forEach(x => empresas.push([n, x]));
    // Otra manera de escribirla, que propuso la IA: vale solo si el registro la tiene, y se dice.
    if (!l.length) { const o = otros.map(y => buscarNombre(y, I.l).filter(x => !vistos.has(x[0]))[0]).filter(Boolean)[0]; if (o) { vistos.add(o[0]); empresas.push([n, o, true]); } else sin.push(n); } }
  const hechas = await Promise.all(empresas.slice(0, 2).map(([n, x, relacionada]) => guardado('dinero1-' + I.anio + '-' + x[0], DIAS, async () => { const r = await deEmpresa(x, I.anio); if (r.parcial && !r.organismos.length && !r.mayores.length) throw new Error('parcial'); return r; }).catch(() => ({ rut: x[0], nombre: x[1], anio: I.anio, total: x[2], hasta: null, organismos: [], mayores: [], antes: [], parcial: true })).then(r => ({ ...r, buscada: n, ...(relacionada ? { relacionada: true } : {}) }))));
  // Lo que se buscó como empresa puede ser quien paga: Cenabast compra, no cobra.
  let propio = null, cayo = false; for (const n of sin.slice()) { const o = await guardado('dinero-org3-' + I.anio + '-' + plano(n), DIAS, () => (deps.deOrganismo || deOrganismo)(n, I.anio)).catch(() => { cayo = true; return null; }); if (o && !o.falta) { propio = o; sin.splice(sin.indexOf(n), 1); break; } }
  const conOC = hechas.flatMap(h => h.mayores.filter(m => m.compra)).filter((m, i, z) => z.findIndex(y => y.compra.codigo === m.compra.codigo) === i).slice(0, 1);
  for (const m of conOC) { const d = await deCompra(m.compra.codigo).catch(() => null); if (d) hechas.forEach(h => h.mayores.forEach(y => { if (y.compra && y.compra.codigo === m.compra.codigo) y.compra = { ...y.compra, ...d, orden: y.compra.url }; })); }
  let porque = null; let org = propio || (organismo ? await guardado('dinero-org3-' + I.anio + '-' + plano(organismo), DIAS, () => (deps.deOrganismo || deOrganismo)(organismo, I.anio)).catch(() => { cayo = true; return null; }) : null);
  if (org && org.falta) { porque = org; org = null; }
  return { fuente: 'Presupuesto Abierto', url: SITIO, copiado: I.copiado, anio: I.anio, mayores_de: I.l.length, empresas: hechas, sin, organismo: org, ...(organismo && !org ? { organismo_buscado: organismo, organismo_estado: cayo ? 'no_respondio' : porque ? porque.falta : 'no_figura', ...(porque ? { organismo_detalle: porque } : {}) } : {}), meses: MESES };
}
module.exports = { dinero, _buscarNombre: buscarNombre, _elegirOrganismo: elegirOrganismo, _resumir: resumir, _direccion: direccion, _esPersona: esPersona, _compra: compra, TOPE };

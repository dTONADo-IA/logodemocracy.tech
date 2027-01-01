/* Clío · Los registros abiertos de Colombia, Paraguay, Ecuador y Perú (1 de enero de 2027). Todos oficiales, gratis y sin clave.
     Colombia   SECOP II, en datos.gov.co: qué se contrató, a quién y por cuánto              comprobado el 1 de enero de 2027
     Paraguay   Dirección Nacional de Contrataciones Públicas: qué se adjudicó y a quién       comprobado el 1 de enero de 2027
     Ecuador    Sercop, datos abiertos de compras públicas                                     no se pudo abrir ese día: se usa solo si la respuesta viene completa
     Perú       proyectos de ley del Congreso                                                  no se pudo comprobar ese día: se usa solo si la respuesta viene completa
   Si uno no responde, la investigación sigue sin él: nunca se inventa ni se rellena.
   Un contrato con una persona natural se cuenta sin su nombre. En Colombia el registro a veces anota a una persona como empresa: se nombra solo lo que se reconoce como empresa o institución. */
'use strict';
const { _limpio: limpio, _traer: traer, _di: di, _frase: frase, _trata: trata, _pide: pide, _fecha: fecha, _doc: doc } = require('./brasil');
const EMPRESA = /(?<!\p{L})(s\.? ?a\.? ?s?\.?|s\.?r\.?l\.?|inc|corp|u\.?t\.?)\s*$|(?<!\p{L})(s\.a\.s?|ltda|limitada|e\.?i\.?r\.?l|e\.?s\.?[pe]|consorcio|uni[oó]n temporal|fundaci[oó]n|corporaci[oó]n|asociaci[oó]n|cooperativa|empresa|compa[ñn][ií]a|c[ií]a|sociedad|municipio|alcald[ií]a|gobernaci[oó]n|departamento|universidad|hospital|instituto|caja|banco|grupo|constructora|servicios|comercial|industrias?|laboratorios?)(?!\p{L})/iu;
// «DEPARTAMENTO DEL META» se lee mejor como «Departamento del Meta». No se agregan tildes que el registro no trae.
const SIGLA = /^(S\.?A\.?S?\.?|SAS|LTDA\.?|S\.?R\.?L\.?|E\.?S\.?[PE]\.?|E\.?I\.?R\.?L\.?|INC|IPS|EPS|PAE|[A-Z]{1,2}|II|III|IV)$/;
const nombre = (s, n = 90) => limpio(s, n).replace(/[\s./]+$/, m => (m[0] === '.' ? '.' : '')).split(' ').map((w, i) => (w !== w.toUpperCase() ? w : i && /^(DE|DEL|LA|LAS|LOS|EL|Y|E|EN|PARA|POR|CON)$/.test(w) ? w.toLowerCase() : SIGLA.test(w) ? w : w[0] + w.slice(1).toLowerCase())).join(' ');
const esEmpresa = s => EMPRESA.test(String(s || '').trim());
const plata = (n, moneda) => { n = Number(n); const p = (x, d = 0) => x.toLocaleString('es-CL', { maximumFractionDigits: d }); return n >= 1e6 ? `${p(n / 1e6, n < 1e8 ? 1 : 0)} millones de ${moneda}` : `${p(n)} ${moneda}`; };
const platapt = (n, moneda) => plata(n, moneda).replace('millones', 'milhões').replace('guaraníes', 'guaranis');
// Las palabras que de verdad dicen de qué trata: «el aumento del precio de la alimentación escolar» se busca como «alimentación escolar».
const VACIAS = /^(aument|subi|alza|preci|gast|plata|dinero|compr|contrat|licitac|corrup|falt|problem|crisis|contamin|situaci|public|estado|gobier|nacional|cuant|entreg|retras|demor|obra)|^(quien|donde|cuando|sobre|entre|para|desde|hasta|porque)$/i;
const sinTilde = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function terminos(q, n) { const l = String(q).split(/[^\p{L}\d]+/u).filter(w => w.length > 3), b = l.filter(w => !VACIAS.test(sinTilde(w))); return (b.length ? b : l).slice(0, n); }
// Primero con tres palabras; si no hay nada, con dos.
async function porPartes(q, pedirlo) { const t = terminos(q, 3); if (!t.length) return []; const r = await pedirlo(t); return r.length || t.length < 3 ? r : pedirlo(t.slice(0, 2)); }
const NO_PAGADO = { es: 'Dice cuánto se contrató, no cuánto se pagó.', pt: 'Diz quanto foi contratado, não quanto foi pago.' };
function contrato({ org, donde = '', a, monto, moneda, url, medio, pais, f, que, aviso = '' }) {
  const v = plata(monto, moneda), vp = platapt(monto, moneda), con = esEmpresa(a) ? nombre(a) : '';
  return doc({ titulo: con ? di(`${org}${donde} contrató a ${con} por ${v}`, `${org}${donde} contratou ${con} por ${vp}`) : di(`${org}${donde} firmó un contrato por ${v}`, `${org}${donde} assinou um contrato de ${vp}`), url, medio, clase: 'registro', porque: di(`Es el registro oficial de contratos públicos de ${pais}. ${NO_PAGADO.es}${aviso}`, `É o registro oficial de contratos públicos de ${pais}. ${NO_PAGADO.pt}${aviso}`), fecha: f, texto: que, frase: que });
}
const unoPorProveedor = l => { const ya = new Set(); return l.filter(o => { const k = sinTilde(o.a || o.url).toLowerCase().replace(/[^a-z\d]/g, ''); return !ya.has(k) && ya.add(k); }); };

async function colombia({ q, clave, hoy }) {
  const desde = +hoy.slice(0, 4) - 4 + hoy.slice(4);
  // Solo se piden las columnas que se usan: el registro trae cédulas y direcciones que Clío no necesita.
  const una = t => traer('https://www.datos.gov.co/resource/jbjy-vk9h.json?' + new URLSearchParams({ $q: t, $select: 'nombre_entidad,ciudad,departamento,proveedor_adjudicado,valor_del_contrato,fecha_de_firma,estado_contrato,objeto_del_contrato,urlproceso', $where: `fecha_de_firma > '${desde}' AND valor_del_contrato > 0 AND valor_del_contrato < 5000000000000`, $order: 'valor_del_contrato DESC', $limit: '30' }), 14000).then(j => (Array.isArray(j) ? j : []));
  // El buscador distingue las tildes, y unas entidades las escriben y otras no: «alimentación escolar» trae 13.886 contratos y sin tilde, otros 3.470.
  const pedirlo = async t => { const q = t.join(' '), r = await Promise.allSettled([...new Set([q, sinTilde(q)])].map(una)); if (r.every(x => x.status === 'rejected')) throw r[0].reason; return r.flatMap(x => x.value || []); };
  return unoPorProveedor((await porPartes(q, pedirlo)).filter(x => x && x.objeto_del_contrato && x.nombre_entidad && !/cancelad|borrador|enviado/i.test(x.estado_contrato || ''))
    .map(x => ({ x, a: x.proveedor_adjudicado, f: fecha(x.fecha_de_firma, hoy), n: trata(x.objeto_del_contrato, clave), url: (x.urlproceso && x.urlproceso.url) || '' })).filter(o => o.f && o.n >= pide(clave) && /^https:\/\/community\.secop\.gov\.co\//.test(o.url)).sort((a, b) => b.n - a.n || b.x.valor_del_contrato - a.x.valor_del_contrato)).slice(0, 3)
    .map(({ x, f, url }) => contrato({ org: nombre(x.nombre_entidad), donde: x.ciudad && !/no defin/i.test(x.ciudad) ? ` (${limpio(x.ciudad, 40)})` : '', a: x.proveedor_adjudicado, monto: +x.valor_del_contrato, moneda: 'pesos colombianos', url, medio: 'SECOP II, registro nacional de contratos', pais: 'Colombia', f, que: frase(x.objeto_del_contrato) }));
}
async function paraguay({ q, clave, hoy }) {
  const B = 'https://www.contrataciones.gov.py/datos/api/v3/doc/';
  const pedirlo = t => traer(B + 'search/processes?' + new URLSearchParams({ 'tender.title': sinTilde(t.join(' ')), items_per_page: '12' }), 14000).then(j => (j && Array.isArray(j.records) ? j.records : []).map(r => r && r.compiledRelease).filter(Boolean));
  const l = (await porPartes(q, pedirlo)).map(r => ({ r, t: r.tender || {}, w: (Array.isArray(r.awards) ? r.awards : [])[0] })).filter(o => o.w && /^[\w-]{6,60}$/.test(String(o.w.id)) && o.t.title).map(o => ({ ...o, n: trata(o.t.title, clave) })).filter(o => o.n >= pide(clave)).sort((a, b) => b.n - a.n).slice(0, 4);
  // El monto, la fecha y la página para leerlo están en la ficha de cada adjudicación.
  const r = await Promise.allSettled(l.map(async o => {
    const j = await traer(B + 'awards/' + o.w.id, 12000), a = (j && Array.isArray(j.awards) ? j.awards : [])[0]; if (!a || !a.value || !(+a.value.amount > 0) || a.status === 'cancelled') return null;
    const f = fecha(a.date, hoy), pag = (Array.isArray(a.documents) ? a.documents : []).find(d => d && d.format === 'text/html' && /^https:\/\/www\.contrataciones\.gov\.py\/licitaciones\//.test(d.url)), prov = ((a.suppliers || [])[0] || {}).name; if (!f || !pag || +f.slice(0, 4) < +hoy.slice(0, 4) - 4) return null;
    return { a: prov, url: pag.url, d: contrato({ org: limpio(((o.r.buyer || {}).name || (o.t.procuringEntity || {}).name || 'El Estado').replace(/\s*\([^()]*\)\s*$/, ''), 90), a: prov, monto: +a.value.amount, moneda: a.value.currency === 'USD' ? 'dólares' : 'guaraníes', url: pag.url, medio: 'Dirección Nacional de Contrataciones Públicas', pais: 'Paraguay', f, que: frase(o.t.title) }) };
  }));
  return unoPorProveedor(r.map(x => x.value).filter(Boolean)).slice(0, 3).map(x => x.d);
}
async function ecuador({ q, clave, hoy }) {
  const a = +hoy.slice(0, 4), de = (t, y) => traer('https://datosabiertos.compraspublicas.gob.ec/PLATAFORMA/api/search_ocds?' + new URLSearchParams({ year: String(y), search: sinTilde(t.join(' ')), page: '1' }), 14000).then(j => (j && Array.isArray(j.data) ? j.data : []));
  const pedirlo = async t => { const r = await Promise.allSettled([de(t, a), de(t, a - 1)]); if (r.every(x => x.status === 'rejected')) throw r[0].reason; return r.flatMap(x => x.value || []); };
  return unoPorProveedor((await porPartes(q, pedirlo)).map(x => ({ x, a: limpio(x.suppliers, 120), que: limpio(x.description || x.title, 420), f: fecha(x.date, hoy), monto: +x.amount })).filter(o => o.f && o.a && o.que && o.monto > 0 && o.x.buyer && /^ocds-[\w-]{6,90}$/.test(String(o.x.ocid))).map(o => ({ ...o, n: trata(o.que, clave) })).filter(o => o.n >= pide(clave)).sort((x, y) => y.n - x.n || y.monto - x.monto)).slice(0, 3)
    .map(o => contrato({ org: nombre(o.x.buyer), donde: o.x.locality ? ` (${nombre(o.x.locality, 40)})` : '', a: o.a, monto: o.monto, moneda: 'dólares', url: 'https://datosabiertos.compraspublicas.gob.ec/PLATAFORMA/api/record?ocid=' + encodeURIComponent(o.x.ocid), medio: 'Sercop, compras públicas', pais: 'Ecuador', f: o.f, que: frase(o.que) }));
}
async function peru({ q, clave, hoy }) {
  const pedirlo = async t => {
    const r = await fetch('https://wb2server.congreso.gob.pe/spley-portal-service/proyecto-ley/lista-con-filtro', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': 'LogoDemocracy-Clio/1.0' }, body: JSON.stringify({ perParId: +hoy.slice(0, 4) >= 2026 && hoy >= '2026-07-27' ? 2026 : 2021, palabras: t.join(' '), pageSize: 20, rowStart: 0 }), signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error(String(r.status)); const j = await r.json(); return j && j.data && Array.isArray(j.data.proyectos) ? j.data.proyectos : [];
  };
  return (await porPartes(q, pedirlo)).map(x => ({ x, f: fecha(x.fecPresentacion, hoy), que: frase(x.titulo), n: trata(x.titulo, clave) })).filter(o => o.f && o.que && o.n >= pide(clave) && Number.isInteger(+o.x.perParId) && Number.isInteger(+o.x.pleyNum) && o.x.proyectoLey).sort((a, b) => b.n - a.n || b.f.localeCompare(a.f)).slice(0, 2).map(({ x, f, que }) => {
    const num = limpio(x.proyectoLey, 30), corto = que.length > 130 ? que.slice(0, 128).replace(/\s+\S*$/, '') + '…' : que.replace(/\.$/, '');
    return doc({ titulo: di(`Proyecto de ley presentado en el Congreso (${num}): ${corto}`, `Projeto de lei apresentado no Congresso (${num}): ${corto}`), url: `https://wb2server.congreso.gob.pe/spley-portal/#/congreso/expediente/${+x.perParId}/${+x.pleyNum}`, medio: 'Congreso de la República', clase: 'oficial', porque: di('Es lo que se presentó, no lo que se aprobó.', 'É o que foi apresentado, não o que foi aprovado.'), fecha: f, texto: que, frase: que });
  });
}
const REGISTRO = { CO: { dinero: colombia }, PY: { dinero: paraguay }, EC: { dinero: ecuador }, PE: { dinero: peru, control: peru } };
async function registros(pais, { q, puzzle, clave, hoy }) { const f = (REGISTRO[pais] || {})[puzzle]; if (!f) return []; try { return await f({ q, clave, hoy }); } catch (e) { return []; } }
module.exports = { registros, _paises: REGISTRO, _terminos: terminos, _esEmpresa: esEmpresa, _plata: plata };

/* Clío · Los registros abiertos de Brasil (31 de diciembre de 2026). Los dos son oficiales, gratis y sin clave; probados desde el teléfono de Rodrigo.
     PNCP     Portal Nacional de Contratações Públicas: qué se contrató, a quién y por cuánto
     Câmara   proyectos de ley (PL) y pedidos de información al Gobierno (RIC)
   Si uno no responde, la investigación sigue sin él: nunca se inventa ni se rellena. Un contrato con una persona natural se cuenta sin su nombre. */
'use strict';
const idiomaIA = require('../../../../modules/idiomaIA'), Puente = require('./puente'), { _tokens } = require('./buscador');
const limpio = (s, n) => String(s == null ? '' : s).replace(/[<>\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
async function traer(url, ms = 9000) { const r = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': 'LogoDemocracy-Clio/1.0' }, signal: AbortSignal.timeout(ms) }); if (!r.ok) throw new Error(String(r.status)); return r.json(); }
const di = (es, pt) => (idiomaIA.idioma() === 'pt' ? pt : es), reales = v => 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: v < 1000 ? 2 : 0, maximumFractionDigits: v < 1000 ? 2 : 0 });
// «INSTITUTO FEDERAL DE EDUCACAO» se lee mejor como «Instituto Federal de Educacao». No se agregan tildes que el registro no trae.
const nombre = (s, n = 90) => limpio(s, n).split(' ').map((w, i) => (w !== w.toUpperCase() || /^(LTDA|S\/A|SA|ME|EPP|EIRELI|SUS|INSS)$/.test(w) ? w : i && /^(DE|DA|DO|DAS|DOS|E|EM|PARA)$/.test(w) ? w.toLowerCase() : w[0] + w.slice(1).toLowerCase())).join(' ');
const frase = s => { const t = limpio(s, 420); const x = t.length > 20 && t === t.toUpperCase() ? t[0] + t.slice(1).toLowerCase() : t; return x.length > 300 ? x.slice(0, 298).replace(/\s+\S*$/, '') : x; };
// «Transportistas» y «transporte», «hospitales» y «hospitalario»: la persona y el registro casi nunca usan la misma forma de la palabra (1 de enero de 2027, Perú).
const igualesHasta = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };
const familia = (a, b) => { if (a === b) return true; const n = igualesHasta(a, b), m = Math.min(a.length, b.length); return (n >= 7 && m - n <= 1) || (n >= 8 && m - n <= 3); };
const trata = (texto, clave) => { const w = [...new Set(_tokens(texto))]; return clave.filter(x => w.some(y => familia(x, y))).length; }, pide = clave => Math.max(1, Math.round(clave.length / 2)), fecha = (s, hoy) => { const f = String(s || '').slice(0, 10); return /^20\d\d-\d\d-\d\d$/.test(f) && f <= hoy ? f : null; };
const doc = x => ({ nombra: true, anio: false, confirmada: true, abierta: true, aclara: '', etapa: '', ...x });

async function contratos({ pt, clave, hoy }) {
  const j = await traer('https://pncp.gov.br/api/search/?q=' + encodeURIComponent(pt) + '&tipos_documento=contrato&ordenacao=-data&pagina=1&tam_pagina=20&status=todos', 15000), ya = new Set();
  return (Array.isArray(j.items) ? j.items : []).filter(x => x && !x.cancelado && +x.valor_global > 0 && /^\/contratos\/[\d/]+$/.test(String(x.item_url))).map(x => ({ x, f: fecha(x.data_assinatura || x.data_publicacao_pncp, hoy), n: trata(x.description, clave) })).filter(o => o.f && +o.f.slice(0, 4) >= +hoy.slice(0, 4) - 4 && o.n >= pide(clave))
    .sort((a, b) => b.n - a.n || b.x.valor_global - a.x.valor_global).filter(o => { const k = o.x.fornecedor_ni || o.x.item_url; return !ya.has(k) && ya.add(k); }).slice(0, 3).map(({ x, f }) => {
      const org = nombre(x.orgao_nome), a = x.fornecedor_tipo_pessoa === 'PJ' && x.fornecedor_nome ? nombre(x.fornecedor_nome) : '', v = reales(+x.valor_global), donde = x.municipio_nome ? ` (${limpio(x.municipio_nome, 40)}, ${limpio(x.uf, 2)})` : '', que = frase(x.description);
      return doc({ titulo: a ? di(`${org}${donde} contrató a ${a} por ${v}`, `${org}${donde} contratou ${a} por ${v}`) : di(`${org}${donde} firmó un contrato por ${v} con una persona`, `${org}${donde} assinou um contrato de ${v} com uma pessoa`), url: 'https://pncp.gov.br/app' + x.item_url, medio: 'Portal Nacional de Contratações Públicas', clase: 'registro', porque: di('Es el registro oficial de contratos públicos de Brasil. Dice cuánto se contrató, no cuánto se pagó.', 'É o registro oficial de contratos públicos do Brasil. Diz quanto foi contratado, não quanto foi pago.'), fecha: f, texto: que, frase: que });
    });
}
async function camara({ pt, clave, hoy, tipos }) {
  const palabras = pt.split(' ').filter(w => w.length > 3).slice(0, 3); if (!palabras.length) return [];
  const j = await traer('https://dadosabertos.camara.leg.br/api/v2/proposicoes?' + palabras.map(w => 'keywords=' + encodeURIComponent(w)).join('&') + tipos.map(t => '&siglaTipo=' + t).join('') + '&itens=40&ordem=DESC&ordenarPor=id');
  return (Array.isArray(j.dados) ? j.dados : []).map(x => ({ x, f: fecha(x.dataApresentacao, hoy), n: trata(x.ementa, clave) })).filter(o => o.f && /^\d+$/.test(String(o.x.id)) && o.n >= pide(clave)).sort((a, b) => b.n - a.n || b.f.localeCompare(a.f)).slice(0, 2).map(({ x, f }) => {
    const que = frase(x.ementa), num = `${limpio(x.siglaTipo, 5)} ${x.numero}/${x.ano}`, corto = que.length > 130 ? que.slice(0, 128).replace(/\s+\S*$/, '') + '…' : que.replace(/\.$/, '');
    return doc({ titulo: x.siglaTipo === 'RIC' ? di(`Pedido de información de un diputado al Gobierno (${num}): ${corto}`, `Pedido de informação de um deputado ao Governo (${num}): ${corto}`) : di(`Proyecto de ley presentado en la Cámara (${num}): ${corto}`, `Projeto de lei apresentado na Câmara (${num}): ${corto}`), url: 'https://www.camara.leg.br/propostas-legislativas/' + x.id, medio: 'Câmara dos Deputados', clase: 'oficial', porque: di('Es lo que se presentó, no lo que se aprobó.', 'É o que foi apresentado, não o que foi aprovado.'), fecha: f, texto: que, frase: que });
  });
}
async function registros({ q, puzzle, clave, hoy, falla }) {
  const pt = Puente.alPortugues(q).split(' ').slice(0, 7).join(' '), l = await Promise.allSettled([puzzle === 'dinero' ? contratos({ pt, clave, hoy }) : null, camara({ pt, clave, hoy, tipos: puzzle === 'control' ? ['RIC', 'PL'] : ['PL'] })].filter(Boolean));
  if (falla && l.some(x => x.status === 'rejected')) falla();
  return l.flatMap(x => (x.status === 'fulfilled' ? x.value : []));
}
module.exports = { _familia: familia, _limpio: limpio, _traer: traer, _di: di, _frase: frase, _trata: trata, _pide: pide, _fecha: fecha, _doc: doc, registros, _contratos: contratos, _camara: camara, _nombre: nombre };

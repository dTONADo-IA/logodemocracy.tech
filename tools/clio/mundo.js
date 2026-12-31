/* Clío · ¿Responden las fuentes de cada país? (31 de diciembre de 2026)
   Pregunta al sitio publicado, sin IA y sin cuenta. Cada tema gasta tres búsquedas del buscador de noticias.
     node tools/clio/mundo.js <sitio> [archivo de salida]
   Mide lo que una prueba con datos inventados no puede medir: si los sitios elegidos traen piezas de verdad, y de qué clase. */
'use strict';
const fs = require('fs'), P = require('../../assets/js/clio-paquetes'), [, , SITIO, SALIDA] = process.argv, L = [], di = t => { console.log(t); L.push(t); }, dormir = ms => new Promise(r => setTimeout(r, process.env.CLIO_ENSAYO ? 1 : ms));
const TEMAS = { AR: [['la contaminación del Riachuelo', 'control'], ['el aumento de la tarifa de luz', 'dinero']], ES: [['la contaminación del Mar Menor', 'control'], ['el precio de los alquileres', 'dinero']], BR: [['la contaminación del río Tietê', 'control'], ['a compra de merenda escolar', 'dinero']] };
async function pide(pais, ruta, body) { const r = await fetch(SITIO + '/api/clio' + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Clio-Pais': pais }, body: JSON.stringify(body), signal: AbortSignal.timeout(70000) }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status); return j; }
const titulo = t => (t.length > 88 ? t.slice(0, 87).replace(/\s+\S*$/, '') + '…' : t);
// Lo que falta conectar. Solo mira si la puerta está abierta desde tu conexión: ayuda a decidir qué sigue.
const PUERTAS = [['Brasil · Cámara de Diputados (proyectos de ley)', 'https://dadosabertos.camara.leg.br/api/v2/proposicoes?keywords=saneamento&itens=2'], ['Brasil · contratos públicos (PNCP)', 'https://pncp.gov.br/api/search/?q=saneamento&tipos_documento=contrato&pagina=1&tam_pagina=2&status=todos'], ['Brasil · Banco Central (desempleo)', 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.24369/dados/ultimos/3?formato=json'], ['Brasil · diarios oficiales municipales', 'https://api.queridodiario.ok.org.br/gazettes?querystring=saneamento&size=2'],
  ['España · subvenciones (BDNS)', 'https://www.infosubvenciones.es/bdnstrans/api/convocatorias/busqueda?page=0&pageSize=2&descripcion=agua'], ['España · leyes vigentes (BOE)', 'https://www.boe.es/datosabiertos/api/legislacion-consolidada?limit=2'], ['Argentina · datos de Diputados', 'https://datos.hcdn.gob.ar/api/3/action/package_search?rows=2'], ['Argentina · audiencias de gestión de intereses', 'https://datos.gob.ar/api/3/action/package_show?id=interior-registro-unico-audiencias-gestion-intereses']];
(async () => {
  let bien = 0, de = 0; di('CLÍO EN OTROS PAÍSES · ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC');
  for (const id of P.IDS) {
    di('\n== ' + P.de(id).nombre + ' =='); const D = await pide(id, '/periodista/datos', { datos: ['desempleo', 'desempleo_juvenil'] }).catch(e => ({ datos: [], fallas: [e.message] })); D.datos.forEach(x => di('  ✓ ' + x.que)); if (D.datos.length < 2) di('  · Cifras que no llegaron: ' + [...(D.fallas || []), ...(D.vencidos || [])].join(', '));
    for (const [pregunta, puzzle] of TEMAS[id]) {
      di('\n  ' + pregunta); let c = {};
      for (const tipo of ['prensa', 'base', 'estudio']) { de++; try { const r = await pide(id, '/periodista/buscar', { tipo, puzzle, pregunta, caso: pregunta }), l = r.docs || [], ajenos = l.filter(d => /\.cl\//.test(d.url)); l.forEach(d => { c[d.clase] = (c[d.clase] || 0) + 1; }); if (l.length && !ajenos.length) bien++; di(`    ${l.length ? '✓' : '·'} ${tipo}: ${l.length}${ajenos.length ? ' XX trae sitios de Chile' : ''}`); l.slice(0, 3).forEach(d => di(`        ${d.fecha} ${d.medio}: ${titulo(d.titulo)}`)); } catch (e) { di(`    XX ${tipo}: ${e.message}`); } await dormir(2500); }
      di('    Por clase: ' + (Object.entries(c).map(([k, n]) => k + ' ' + n).join(', ') || 'nada'));
    }
  }
  di(`\nBúsquedas que trajeron piezas: ${bien} de ${de}`); di('\n== Lo que sigue: ¿están abiertas estas puertas? ==');
  for (const [n, u] of PUERTAS) { const t = Date.now(); try { const r = await fetch(u, { signal: AbortSignal.timeout(20000), headers: { Accept: 'application/json', 'User-Agent': 'LogoDemocracy-Clio/1.0' } }), x = await r.text(); di(`  ${r.ok && /^\s*[[{]/.test(x) ? '✓' : '·'} ${n}: ${r.status}, ${r.ok ? x.length + ' letras' : 'no la deja leer'} · ${Math.round((Date.now() - t) / 1000)} s`); } catch (e) { di(`  XX ${n}: ${e.name === 'TimeoutError' ? 'no respondió en 20 s' : 'no respondió'}`); } }
  if (SALIDA) fs.writeFileSync(SALIDA, L.join('\n') + '\n');
})();

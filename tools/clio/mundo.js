/* Clío · ¿Responden las fuentes de cada país? (31 de diciembre de 2026)
   Pregunta al sitio publicado, sin IA y sin cuenta. Cada tema gasta tres búsquedas del buscador de noticias.
     node tools/clio/mundo.js <sitio> [archivo de salida]
   Mide lo que una prueba con datos inventados no puede medir: si los sitios elegidos traen piezas de verdad, y de qué clase. */
'use strict';
const fs = require('fs'), P = require('../../assets/js/clio-paquetes'), [, , SITIO, SALIDA] = process.argv, L = [], di = t => { console.log(t); L.push(t); }, dormir = ms => new Promise(r => setTimeout(r, process.env.CLIO_ENSAYO ? 1 : ms));
const TEMAS = { AR: [['la contaminación del Riachuelo', 'control'], ['el aumento de la tarifa de luz', 'dinero']], ES: [['la contaminación del Mar Menor', 'control'], ['el precio de los alquileres', 'dinero']], BR: [['la contaminación del río Tietê', 'control'], ['a compra de merenda escolar', 'dinero']],
  PE: [['el derrame de petróleo en Ventanilla', 'control'], ['la compra de medicamentos', 'dinero']], EC: [['la contaminación por minería en Napo', 'control'], ['la compra de medicinas para hospitales', 'dinero']], CO: [['la contaminación del río Bogotá', 'control'], ['la alimentación escolar', 'dinero']],
  UY: [['la calidad del agua potable', 'control'], ['la compra de patrulleras', 'dinero']], PY: [['la contaminación del lago Ypacaraí', 'control'], ['la alimentación escolar', 'dinero']], DO: [['la contaminación del río Ozama', 'control'], ['la compra de medicamentos para hospitales', 'dinero']], VE: [['los derrames de petróleo en el lago de Maracaibo', 'control'], ['los fondos del petróleo', 'dinero']],
  FR: [['les algues vertes en Bretagne', 'control'], ['la alimentación escolar', 'dinero'], ['la pénurie de médicaments', 'control']], US: [['la contaminación del agua con plomo en Flint', 'control'], ['school meals funding', 'dinero']], GB: [['sewage pollution in the River Thames', 'control'], ['hospital waiting lists', 'control'], ['school meals', 'dinero']], AU: [['pollution in the Murray River', 'control'], ['aged care funding', 'dinero']] };
// «mundo PE» revisa solo un país; sin nada, revisa los que se pidan en CLIO_PAISES o todos.
const IDS = (process.env.CLIO_PAISES || '').toUpperCase().split(/[\s,]+/).filter(x => P.IDS.includes(x));
// Con la sesión que ya está guardada en este teléfono, la prueba usa el cupo de esa cuenta y no el de la conexión. Nunca se muestra.
let SESION = ''; try { SESION = fs.readFileSync(require('path').join(require('os').homedir(), '.logodemocracy_sesion_examen'), 'utf8').trim(); } catch (e) { /* sin cuenta */ }
async function pide(pais, ruta, body) { const r = await fetch(SITIO + '/api/clio' + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Clio-Pais': pais, ...(SESION ? { Authorization: 'Bearer ' + SESION } : {}) }, body: JSON.stringify(body), signal: AbortSignal.timeout(70000) }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status); return j; }
const titulo = t => (t.length > 88 ? t.slice(0, 87).replace(/\s+\S*$/, '') + '…' : t);
// Lo que falta conectar. Solo mira si la puerta está abierta desde tu conexión: ayuda a decidir qué sigue.
const PE = 'https://api.congreso.gob.pe/spley-portal-service/proyecto-ley/lista-con-filtro', DESDE = '2024-01-01';
const PUERTAS = [['Brasil · contratos públicos (PNCP)', 'https://pncp.gov.br/api/search/?q=saneamento&tipos_documento=contrato&pagina=1&tam_pagina=2&status=todos'], ['Ecuador · compras públicas (Sercop)', 'https://datosabiertos.compraspublicas.gob.ec/PLATAFORMA/api/search_ocds?year=2026&search=medicinas&page=1'],
  ['Estados Unidos · gasto federal (USAspending)', 'https://api.usaspending.gov/api/v2/search/spending_by_award/', 'forma', { filters: { keywords: ['school meals'], award_type_codes: ['A', 'B', 'C', 'D'], time_period: [{ start_date: DESDE, end_date: '2026-12-31' }] }, fields: ['Award ID', 'Recipient Name', 'Award Amount', 'Description', 'Start Date', 'generated_internal_id'], page: 1, limit: 2, sort: 'Award Amount', order: 'desc', subawards: false }],
  ['Reino Unido · contratos (Contracts Finder)', 'https://www.contractsfinder.service.gov.uk/api/rest/2/search_notices/json', 'forma', { searchCriteria: { keyword: 'school meals', statuses: ['Awarded'], publishedFrom: DESDE + 'T00:00:00Z' }, size: 2 }],
  ...require('../../logodemocracy-api/src/services/clio/sudamerica').PAGINAS_PE.map((x, i) => [`Perú · proyectos de ley, forma ${i + 1}`, PE, 'forma', { perParId: 2026, ...x }])];
// Un sitio oficial que ya no existe no trae nada y nadie se entera: aquí se ve.
async function perdidos(id) { const dns = require('dns').promises, x = P.de(id), l = [...Object.keys(x.oficiales), ...Object.keys(x.estudios), ...x.prensa].filter(d => !/^(gob|gov|gub|go)\.[a-z]{2}$/.test(d)), sin = []; const hay = async h => { for (const n of [h, 'www.' + h]) { try { await dns.lookup(n); return true; } catch (e) { /* prueba con www */ } } return false; }; for (let i = 0; i < l.length; i += 20) (await Promise.all(l.slice(i, i + 20).map(hay))).forEach((ok, k) => { if (!ok) sin.push(l[i + k]); }); return { n: l.length, sin }; }
(async () => {
  let bien = 0, de = 0; di('CLÍO EN OTROS PAÍSES · ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC');
  const sinCupo = e => /se usaron las búsquedas|Usaste todas|agotaron/.test(String(e)); let fin = false;
  for (const id of IDS.length ? IDS : P.IDS) {
    if (fin) break;
    di('\n== ' + P.de(id).nombre + ' =='); const D = await pide(id, '/periodista/datos', { datos: ['desempleo', 'desempleo_juvenil'] }).catch(e => ({ datos: [], fallas: [e.message] })); D.datos.forEach(x => di('  ✓ ' + x.que)); { const z = await perdidos(id).catch(() => null); if (z) di(`  ${z.sin.length ? '·' : '✓'} ${z.n - z.sin.length} de ${z.n} sitios existen` + (z.sin.length ? '. No encontré: ' + z.sin.join(', ') : '')); } if (D.datos.length < 2) di('  · Cifras que no llegaron: ' + [...(D.fallas || []), ...(D.vencidos || [])].join(', '));
    for (const [pregunta, puzzle] of TEMAS[id]) {
      if (fin) break;
      di('\n  ' + pregunta); let c = {};
      const van = ['prensa', 'base', 'estudio'].map(tipo => pide(id, '/periodista/buscar', { tipo, puzzle, pregunta, caso: pregunta }).catch(e => ({ falla: e.message })));   // las tres a la vez
      for (const [k, tipo] of ['prensa', 'base', 'estudio'].entries()) { de++; try { const r = await van[k]; if (r.falla) throw new Error(r.falla); const l = r.docs || [], ajenos = l.filter(d => /\.cl\//.test(d.url)); l.forEach(d => { c[d.clase] = (c[d.clase] || 0) + 1; }); if (l.length && !ajenos.length) bien++; di(`    ${l.length ? '✓' : '·'} ${tipo}: ${l.length}${ajenos.length ? ' XX trae sitios de Chile' : ''}`); l.slice(0, 5).forEach(d => di(`        ${d.anio ? d.fecha.slice(0, 4) + '      ' : d.fecha} ${d.medio}: ${titulo(d.titulo)}`)); } catch (e) { di(`    XX ${tipo}: ${e.message}`); if (sinCupo(e.message)) fin = true; } }
      await dormir(1500);
      di('    Por clase: ' + (Object.entries(c).map(([k, n]) => k + ' ' + n).join(', ') || 'nada'));
    }
  }
  di(`\nBúsquedas que trajeron piezas: ${bien} de ${de}`); di('\n== Lo que sigue: ¿están abiertas estas puertas? ==');
  for (const [n, u, forma, cuerpo] of PUERTAS) { const t = Date.now(); try { const r = await fetch(u, { signal: AbortSignal.timeout(20000), headers: { Accept: 'application/json', 'User-Agent': 'LogoDemocracy-Clio/1.0', ...(cuerpo ? { 'Content-Type': 'application/json' } : {}) }, ...(cuerpo ? { method: 'POST', body: JSON.stringify(cuerpo) } : {}) }), x = await r.text(); di(`  ${r.ok && /^\s*[[{]/.test(x) ? '✓' : '·'} ${n}: ${r.status}, ${r.ok ? x.length + ' letras' : 'no la deja leer'} · ${Math.round((Date.now() - t) / 1000)} s`); if (forma) di('      ' + x.replace(/\s+/g, ' ').slice(0, 420)); } catch (e) { di(`  XX ${n}: ${e.name === 'TimeoutError' ? 'no respondió en 20 s' : 'no respondió'}`); } }
  if (SALIDA) fs.writeFileSync(SALIDA, L.join('\n') + '\n');
})();

// Clío · Lista de proyectos con votaciones del Senado en la BCN, con la fecha de la última. Una sola consulta.
// Uso: node scripts/clio/copiar-votados.js
// Sirve para saber en qué ley vale la pena buscar votaciones; los votos se piden aparte, a pedido.
'use strict';
const fs = require('fs'), path = require('path');
const { consultar } = require('../../logodemocracy-api/src/services/clio/bcn');
const R = 'http://datos.bcn.cl/ontologies/bcn-resources#', N = 'http://datos.bcn.cl/ontologies/bcn-norms#', D = 'http://purl.org/dc/elements/1.1/date';
const Q = `SELECT ?p (MAX(STR(?f)) AS ?u) WHERE { ?p <${R}tieneVotacion> ?v . ?v <${N}createdBy> <http://datos.bcn.cl/recurso/cl/organismo/senado> ; <${D}> ?f ; <${R}totalVotosAFavor> ?s ; <${R}totalVotosEnContra> ?n } GROUP BY ?p LIMIT 10000`;
(async () => {
  const filas = await consultar(Q, 55000, 1, Date.now() + 56000), votados = {};
  for (const f of filas) {
    const b = (String(f.p || '').match(/proyecto-de-ley\/(\d{1,6}-\d{2})$/) || [])[1], u = String(f.u || '').slice(0, 10);
    if (b && /^\d{4}-\d{2}-\d{2}$/.test(u)) votados[b] = u;
  }
  const n = Object.keys(votados).length;
  if (n < 500 || filas.length >= 10000) throw new Error('Respuesta incompleta: ' + n + ' proyectos. No se guardó nada.');
  const orden = Object.fromEntries(Object.entries(votados).sort((a, b) => b[1].localeCompare(a[1]) || a[0].localeCompare(b[0])));
  fs.writeFileSync(path.join(__dirname, '../../logodemocracy-api/src/services/clio/data/votados.json'), JSON.stringify({ generado: new Date().toISOString().slice(0, 10), fuente: 'Biblioteca del Congreso Nacional (datos.bcn.cl)', votados: orden }).replace(/","/g, '",\n"') + '\n');
  console.log(n, 'proyectos; el más reciente:', Object.entries(orden)[0].join(' '));
})().catch(e => { console.error(e.message); process.exitCode = 1; });

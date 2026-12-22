// Clío · guarda una copia fechada de la tramitación según la BCN, para cuando no responda al sitio.
// Uso: node scripts/clio/copiar-bcn.js 7543-12 12567-08 …   (sin boletines, actualiza los ya copiados)
// Escribe logodemocracy-api/src/services/clio/data/bcn-copia.json. Respeta la pausa que pide la BCN.
// Si un proyecto falla o viene vacío, se conserva su copia anterior.
'use strict';
const fs = require('fs'), path = require('path');
const bcn = require('../../logodemocracy-api/src/services/clio/bcn');
const SALIDA = path.join(__dirname, '../../logodemocracy-api/src/services/clio/data/bcn-copia.json');
(async () => {
  let d = { fuente: 'Biblioteca del Congreso Nacional · datos.bcn.cl', proyectos: {} };
  if (fs.existsSync(SALIDA)) d = JSON.parse(fs.readFileSync(SALIDA, 'utf8'));
  const pedidos = process.argv.slice(2); const lista = pedidos.length ? pedidos : Object.keys(d.proyectos);
  let fallas = 0;
  for (const [i, b] of lista.entries()) {
    if (!/^\d{1,5}-\d{2}$/.test(b)) { console.log(`${b}: boletín no válido`); fallas++; continue; }
    if (i) await new Promise(r => setTimeout(r, bcn.PAUSA + 500));
    try {
      const v = await bcn._traer(b);
      if (!v || !v.tramites.length) throw new Error('sin trámites');
      d.proyectos[b] = { t: new Date().toISOString(), v };
      fs.writeFileSync(SALIDA, JSON.stringify(d));
      console.log(`${b}: ${v.tramites.length} trámites${v.norma ? ' · Ley ' + v.norma.numero : ''}`);
    } catch (e) { fallas++; console.log(`${b}: ${e.message}`); }
  }
  process.exitCode = fallas ? 1 : 0;
})();

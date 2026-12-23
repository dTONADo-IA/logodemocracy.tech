// Clío · guarda la comparación entre texto inicial y final de los proyectos ya copiados de la BCN.
// Uso: node scripts/clio/copiar-textos.js [boletines…]   (sin boletines, todos los de bcn-copia.json)
// Escribe logodemocracy-api/src/services/clio/data/textos-copia.json. Respeta la pausa que pide la BCN.
// Si un proyecto falla, se conserva su comparación anterior.
'use strict';
const fs = require('fs'), path = require('path');
const T = require('../../logodemocracy-api/src/services/clio/textos'), { PAUSA } = require('../../logodemocracy-api/src/services/clio/bcn');
const D = path.join(__dirname, '../../logodemocracy-api/src/services/clio/data'), SALIDA = path.join(D, 'textos-copia.json');
(async () => {
  const base = JSON.parse(fs.readFileSync(path.join(D, 'bcn-copia.json'), 'utf8')).proyectos;
  let d = { fuente: 'Biblioteca del Congreso Nacional · datos.bcn.cl', proyectos: {} };
  if (fs.existsSync(SALIDA)) d = JSON.parse(fs.readFileSync(SALIDA, 'utf8'));
  let fallas = 0; const lista = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(base);
  for (const [i, b] of lista.entries()) {
    if (i) await new Promise(r => setTimeout(r, PAUSA + 500));
    try {
      if (!base[b]) throw new Error('no está en bcn-copia.json');
      const c = T.candidatos(base[b].v.tramites), v = await T.calcular(base[b].v.tramites);
      d.proyectos[b] = { firma: [...c.inicial, ...c.final].map(t => t.doc).join('|'), v };
      fs.writeFileSync(SALIDA, JSON.stringify(d));
      console.log(`${b}: ${JSON.stringify(v.totales)} ${JSON.stringify(v.palabras)}`);
    } catch (e) { fallas++; console.log(`${b}: ${e.message}`); }
  }
  process.exitCode = fallas ? 1 : 0;
})();

// Clío · genera el índice de proyectos de ley para buscar por tema.
// Uso: node scripts/clio/indice-proyectos.js [añoDesde]
// Consulta a la Cámara (datos abiertos) las mociones y mensajes de cada año y guarda
// logodemocracy-api/src/services/clio/data/indice-proyectos.json  (se corre desde Termux:
// el servidor de la Cámara responde a teléfonos chilenos; se vuelve a correr para actualizar).
'use strict';
const fs = require('fs'), path = require('path');
const { _xml: { bloques, campo, fechaISO } } = require('../../logodemocracy-api/src/services/clio/fuentesVivas');
const WS = 'https://opendata.camara.cl/camaradiputados/WServices/WSLegislativo.asmx';
const DESDE = parseInt(process.argv[2] || '2006', 10), HASTA = new Date().getFullYear();
const SALIDA = path.join(__dirname, '../../logodemocracy-api/src/services/clio/data/indice-proyectos.json');
const pausa = ms => new Promise(r => setTimeout(r, ms));
async function traer(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 60000);
      const r = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14)' } }); clearTimeout(t);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.text();
    } catch (e) { if (i === 2) throw e; await pausa(2000); }
  }
}
(async () => {
  const mapa = new Map(); let fallas = 0;
  for (let anno = HASTA; anno >= DESDE; anno--) {
    let n = 0;
    for (const [metodo, tipo] of [['retornarMocionesXAnno', 'Moción'], ['retornarMensajesXAnno', 'Mensaje']]) {
      try {
        const xml = await traer(`${WS}/${metodo}?prmAnno=${anno}`);
        for (const p of bloques(xml, 'ProyectoLey')) {
          const sinVot = p.replace(/<Votaciones[\s\S]*<\/Votaciones>/i, '');
          const b = campo(sinVot, 'NumeroBoletin'); if (!b || mapa.has(b)) continue;
          const materias = bloques(sinVot, 'Materia').map(m => campo(m, 'Nombre')).filter(Boolean).join('; ');
          mapa.set(b, [b, campo(sinVot, 'Nombre').replace(/\s+/g, ' ').slice(0, 400), fechaISO(campo(sinVot, 'FechaIngreso')), tipo, materias.slice(0, 200)]);
          n++;
        }
      } catch (e) { fallas++; console.log(`  · ${anno} ${tipo}: ${e.message}`); }
      await pausa(400);
    }
    console.log(`  ${anno}: ${n} proyectos`);
  }
  const lista = [...mapa.values()].sort((a, b) => String(b[2]).localeCompare(String(a[2])));
  fs.mkdirSync(path.dirname(SALIDA), { recursive: true });
  fs.writeFileSync(SALIDA, JSON.stringify({ generado: new Date().toISOString(), fuente: 'Cámara de Diputadas y Diputados · datos abiertos', campos: ['boletin', 'nombre', 'fecha_ingreso', 'iniciativa', 'materias'], proyectos: lista }));
  console.log(`Índice: ${lista.length} proyectos (${(fs.statSync(SALIDA).size / 1e6).toFixed(1)} MB), ${fallas} consultas fallidas.`);
  process.exit(lista.length >= 300 ? 0 : 1);
})();

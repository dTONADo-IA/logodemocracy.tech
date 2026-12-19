// Clío · prueba de fuentes en vivo. Uso: node scripts/clio/probar-fuentes.js
// No necesita dependencias ni claves. La Cámara es obligatoria; el resto es informativo.
'use strict';
const F = require('../../logodemocracy-api/src/services/clio/fuentesVivas');
const ok = (m) => console.log('✓ ' + m), no = (m) => console.log('✗ ' + m), info = (m) => console.log('· ' + m);
(async () => {
  let fallas = 0;
  try { const c = await F.camaraProyecto('7543-12');
    if (c && c.votaciones.length) ok(`Cámara: «${c.titulo}» · ${c.votaciones.length} votaciones · ${c.autores.length} autores`);
    else { fallas++; no('Cámara respondió, pero no reconocí el proyecto 7543-12'); }
    if (c && c.votaciones[0]) {
      try { const d = await F.camaraVotacionDetalle(c.votaciones[0].idCamara); d.votos.length ? ok(`Cámara: voto de cada diputado disponible (${d.votos.length} votos)`) : info('Cámara: el detalle por diputado vino en un formato que aún no leo (Clío funciona igual)'); }
      catch (e) { info('Cámara, detalle por diputado: ' + e.message + ' (Clío funciona igual)'); }
    }
  } catch (e) { fallas++; no('Cámara: ' + e.message); }
  try { const e = await F.armarExpediente('7543-12'); ok(`Expediente: ${e.hitos.length} hitos, ${e.votaciones.length} votaciones, ${e.patrones.length} cálculos, ${e.opacidades.length} zonas oscuras`); }
  catch (e) { fallas++; no('Expediente: ' + e.message); }
  try { const b = await require('../../logodemocracy-api/src/services/clio/bcn').proyectoBCN('7543-12');
    b && b.tramites.length ? ok(`BCN: ${b.tramites.length} trámites de ambas cámaras${b.leychile ? ' y enlace a LeyChile' : ''}`) : info('BCN: no trajo trámites (Clío funciona igual, con la Cámara)');
  } catch (e) { info('BCN: ' + e.message + ' (Clío funciona igual, con la Cámara)'); }
  try { await F.senadoProyecto('7543'); info('Senado: respondió directo (la verificación humana ya no estaría activa)'); }
  catch (e) { info('Senado: ' + e.message + ' · esperado: entra con ayuda de la persona'); }
  try { const b = await F.buscar('agua'); info(b.resultados.length ? `Búsqueda por tema: ${b.resultados.length} resultados` : 'Búsqueda por tema: no disponible por ahora (BCN)'); }
  catch (e) { info('Búsqueda por tema: ' + e.message); }
  process.exit(fallas ? 1 : 0);
})();

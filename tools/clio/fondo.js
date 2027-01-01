/* Clío · ¿Busca sola la investigación a fondo en cada país? (1 de enero de 2027)
   Pregunta al sitio publicado lo mismo que pregunta la pantalla, sin IA.
     node tools/clio/fondo.js <sitio> [archivo de salida]      CLIO_PAISES="PE" para uno solo, con todas sus fuentes
   Sin país: un tema por país en registros, leyes y organismos de control (3 búsquedas por país). */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), P = require('../../assets/js/clio-paquetes'), [, , SITIO, SALIDA] = process.argv, L = [], di = t => { console.log(t); L.push(t); };
const TEMA = { AR: 'la contaminación del Riachuelo', ES: 'el precio de los alquileres', BR: 'a falta de medicamentos', PE: 'la extorsión a los transportistas', EC: 'la falta de medicinas en los hospitales', CO: 'la alimentación escolar', UY: 'la calidad del agua potable', PY: 'la alimentación escolar', DO: 'la contaminación del río Ozama', VE: 'los derrames de petróleo', US: 'school meals funding', GB: 'sewage pollution', AU: 'aged care funding', FR: 'la pénurie de médicaments' };
const PIDE = (process.env.CLIO_PAISES || '').toUpperCase().split(/[\s,]+/), IDS = PIDE.filter(x => P.IDS.includes(x)), TODAS = IDS.length > 0, SOLO_REG = !TODAS && PIDE.includes('REGISTROS');
// La revisión completa no cabe en las búsquedas de un día: lo avanzado se guarda y el mismo comando sigue donde quedó.
const AVANCE = path.join(os.homedir(), '.clio_fondo_v51.json'), CUENTA = !TODAS && !SOLO_REG; let hechos = {}; if (CUENTA) try { hechos = JSON.parse(fs.readFileSync(AVANCE, 'utf8')); } catch (e) { /* parte de cero */ }
let SESION = ''; try { SESION = fs.readFileSync(path.join(os.homedir(), '.logodemocracy_sesion_examen'), 'utf8').trim(); } catch (e) { /* sin cuenta */ }
async function pide(ruta, op) { const r = await fetch(SITIO + '/api/clio' + ruta, { method: (op && op.method) || 'GET', headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...(op && op.pais ? { 'X-Clio-Pais': op.pais } : {}), ...(SESION ? { Authorization: 'Bearer ' + SESION } : {}) }, body: op && op.body ? JSON.stringify(op.body) : undefined, signal: AbortSignal.timeout(75000) }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status); return j; }
// La misma función que usa la pantalla para preguntar: así se prueba lo que de verdad hace.
function pantalla() { const raiz = { addEventListener() {} }, w = { LDPaises: require('../../assets/js/clio-paises'), ClioPaquetes: P, ClioPegar: () => ({}) }; new Function('window', 'document', 'ClioPaquetes', 'sessionStorage', 'location', fs.readFileSync(path.join(__dirname, '../../assets/js/clio-tema.js'), 'utf8').replace(/window\.ClioPegar\(/g, 'window.ClioPegar('))(w, raiz, P, {}, { hash: '' }); return w.ClioTema({ root: raiz, S: {}, esc: String, pais: {}, conIA: () => false }); }
module.exports = { pantalla, TEMA };
if (require.main === module) (async () => {
  const T = pantalla(); let bien = 0, de = 0, fin = false; di('INVESTIGACIÓN A FONDO EN CADA PAÍS · ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC');
  const g = await pide('/guia').catch(e => ({ falla: e.message })); if (!g.paises) { di(g.falla ? '  ✗ El sitio no entregó la lista de fuentes: ' + g.falla + ' Pásale esta línea a Claude.' : '  ✗ El sitio publicado todavía tiene la versión anterior. Publica primero esta.'); process.exitCode = 1; return; }
  const esCupo = m => /se usaron las búsquedas|Usaste todas|agotaron/.test(m);
  for (const p of TODAS ? IDS : P.IDS) {
    if (hechos[p]) { hechos[p].lineas.forEach(x => di(x)); bien += hechos[p].bien; de += hechos[p].de; continue; }
    if (fin) break; const antes = { l: L.length, bien, de }, F = g.paises[p].fuentes.filter(f => f.auto && (TODAS || (SOLO_REG ? ['registros'] : ['registros', 'x_normas', 'x_control']).includes(f.id))); if (!F.length) continue;
    di(`\n== ${P.de(p).nombre} == ${TEMA[p]}`);
    for (const f of F) {
      if (fin) break; de++;
      const hace = new Date(Date.now() - 120 * 864e5).toISOString().slice(0, 10), q = T.consulta(f.id, TEMA[p], TEMA[p], hace, 120, p);
      try { const r = await pide(q.ruta, q.op), l = T.aItems(f.id, r), ajenos = l.filter(x => /\.cl(\/|$)/.test(x.url)); if (l.length && !ajenos.length) bien++; di(`  ${l.length && !ajenos.length ? '✓' : '·'} ${f.nombre}: ${l.length}${r.estado === 'no_respondio' ? ' · el registro no respondió' : ''}${ajenos.length ? ' · OJO, chilenas: ' + ajenos.length : ''}`); l.slice(0, TODAS ? 5 : 2).forEach(x => di(`      ${x.fecha || 'sin fecha'} · ${String(x.sub || '').slice(0, 40)} · ${String(x.titulo).slice(0, 90)}`)); }
      catch (e) { di(`  ✗ ${f.nombre}: ${e.message}`); if (esCupo(e.message)) { fin = true; di('\nSe acabaron las búsquedas de hoy. Cuando se renueven, el mismo comando sigue donde quedó.'); } }
    }
    if (CUENTA && !fin) { hechos[p] = { lineas: L.slice(antes.l), bien: bien - antes.bien, de: de - antes.de }; fs.writeFileSync(AVANCE, JSON.stringify(hechos)); }
  }
  if (CUENTA && !fin) try { fs.unlinkSync(AVANCE); } catch (e) { /* no había */ }
  di(`\nFuentes que trajeron algo: ${bien} de ${de}. Un punto (·) quiere decir que respondió, pero no encontró nada sobre ese tema.`); if (SALIDA) fs.writeFileSync(SALIDA, L.join('\n') + '\n');
})();

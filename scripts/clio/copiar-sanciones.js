// Copia el Registro Público de Sanciones de la Superintendencia del Medio Ambiente (SNIFA) a data/sanciones.json.
// Solo sanciones firmes. Lee el listado en una consulta y después cada ficha nueva, con una pausa entre ellas.
// No guarda nombres de personas naturales: el repositorio es público.
// Uso: node scripts/clio/copiar-sanciones.js   (se puede cortar y retomar; las fichas ya copiadas no se vuelven a pedir)
//      node scripts/clio/copiar-sanciones.js --todo   (vuelve a leer todas, por ejemplo para renovar el estado de pago)
'use strict';
const fs = require('fs');
const path = require('path');
const { leerListado, leerFicha } = require('../../logodemocracy-api/src/services/clio/sancionesLector');

const DESTINO = path.join(__dirname, '../../logodemocracy-api/src/services/clio/data/sanciones.json');
const BASE = 'https://snifa.sma.gob.cl';
const PAUSA_MS = 1500;
const pausa = ms => new Promise(r => setTimeout(r, ms));

async function pedir(ruta, ms) {
  const r = await fetch(BASE + ruta, { headers: { 'User-Agent': 'LogoDemocracy-Clio/1.0' }, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error('SNIFA respondió ' + r.status);
  return r.text();
}

(async () => {
  const previa = !process.argv.includes('--todo') && fs.existsSync(DESTINO) ? JSON.parse(fs.readFileSync(DESTINO, 'utf8')).sanciones : [];
  const copiadas = new Map(previa.map(s => [s.id, s]));
  const listado = leerListado(await pedir('/RegistroPublico/Resultado', 60000));
  if (listado.length < 1000) throw new Error('El listado llegó incompleto (' + listado.length + '): no se cambia la copia.');
  const guardar = () => {
    const sanciones = listado.map(f => copiadas.has(f.id) ? { ...copiadas.get(f.id), pago: f.pago } : null).filter(Boolean);
    const tmp = DESTINO + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify({ fuente: BASE + '/RegistroPublico', copiado: new Date().toISOString().slice(0, 10), total_registro: listado.length, sanciones }) + '\n');
    fs.renameSync(tmp, DESTINO);
  };
  const faltan = listado.filter(f => !copiadas.has(f.id)).sort((a, b) => b.id - a.id);
  console.log('En el registro:', listado.length, '· por leer:', faltan.length);
  let seguidas = 0, n = 0;
  for (const f of faltan) {
    try { copiadas.set(f.id, { ...f, ...leerFicha(await pedir('/RegistroPublico/Ficha/' + f.id, 20000), f._personas) }); seguidas = 0; }
    catch (e) { console.log('sin leer', f.id, e.message); if (++seguidas >= 5) { console.log('Demasiadas fallas seguidas: se detiene.'); break; } }
    if (++n % 50 === 0) { guardar(); console.log(n, 'de', faltan.length); }
    await pausa(PAUSA_MS);
  }
  guardar(); console.log('FIN', copiadas.size);
})().catch(e => { console.error(e.message); process.exit(1); });

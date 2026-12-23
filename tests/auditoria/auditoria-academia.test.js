const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path');
const { auditarSiguiente } = require('../../modules/auditoriaAcademia');
const LARGO = ' texto de prueba suficientemente largo para que la auditoría lo tome en cuenta.';
function preparar() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aud-'));
  ['a', 'b', 'c'].forEach(n => fs.writeFileSync(path.join(dir, n + '.md'), n + LARGO)); fs.writeFileSync(path.join(dir, 'vacio.md'), 'x');
  const filas = new Map(), pedidos = [];
  const coleccion = {
    find: q => ({ toArray: async () => [...filas.values()].filter(f => f.protocol_version === q.protocol_version && f.engine_version === q.engine_version) }),
    updateOne: async (q, u) => { filas.set(q.docId, u.$set); }
  };
  const correr = (x = {}, malo = '') => auditarSiguiente({ dir, coleccion, protocolo: 'p', motor: '4.1', ...x,
    evaluar: async t => { pedidos.push(t[0]); return { completitud: t[0] === malo ? { status: 'partial', etapas_fallidas: ['e'], motivos_ia: ['cuota'] } : { status: 'complete' } }; } });
  return { dir, filas, pedidos, correr };
}
test('auditoría de la Academia: analiza un documento por llamada y termina sin repetir', async () => {
  const p = preparar();
  assert.deepEqual([(await p.correr()).pendientes, (await p.correr()).pendientes, (await p.correr()).pendientes], [2, 1, 0]);
  assert.equal((await p.correr()).estado, 'sin_pendientes'); assert.deepEqual(p.pedidos, ['a', 'b', 'c']);
  fs.writeFileSync(path.join(p.dir, 'b.md'), 'b nuevo' + LARGO);
  assert.equal((await p.correr()).documento, 'b.md');
  assert.equal((await p.correr({ motor: '4.2' })).pendientes, 2);
});
test('auditoría de la Academia: un informe incompleto no se guarda y se puede saltar', async () => {
  const p = preparar(), r = await p.correr({}, 'a');
  assert.deepEqual([r.documento, r.estado, r.pendientes, r.motivos], ['a.md', 'incompleto', 3, ['cuota']]); assert.equal(p.filas.size, 0);
  assert.equal((await p.correr({ omitir: ['a.md'] }, 'a')).documento, 'b.md');
  assert.equal((await p.correr({ rehacer: 'b.md' })).documento, 'b.md');
});

// Auditoría de los documentos de la Academia con Sophia, UNO por vez.
// Antes se analizaban todos a la vez en una sola solicitud: no cabía en los 60 s
// de Vercel, agotaba la cuota de la IA y guardaba informes incompletos.
// Ahora cada llamada analiza el siguiente documento pendiente y dice cuántos quedan.
// Un informe incompleto no se guarda: el documento sigue pendiente.
const fs = require("fs"), path = require("path"), crypto = require("crypto");

const normalizar = t => t.replace(/\r\n/g, "\n").trim();
const huella = t => crypto.createHash("sha256").update(t).digest("hex");

function leerDocumentos(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith(".md")).sort()
    .map(file => ({ file, texto: normalizar(fs.readFileSync(path.join(dir, file), "utf8")) }))
    .filter(d => d.texto.length >= 50)
    .map(d => ({ ...d, hash: huella(d.texto) }));
}

/**
 * @param coleccion colección sophia_document_cache
 * @param evaluar   texto => informe de Sophia (en español)
 * @param omitir    documentos que esta ronda ya intentó sin éxito
 * @param rehacer   nombre de un documento que se analiza aunque tenga análisis vigente
 */
async function auditarSiguiente({ dir, coleccion, evaluar, protocolo, motor, omitir = [], rehacer = null }) {
  const docs = leerDocumentos(dir);
  const vigentes = new Set((await coleccion
    .find({ protocol_version: protocolo, engine_version: motor }, { projection: { docId: 1, content_hash: 1 } })
    .toArray()).map(c => c.docId + "|" + c.content_hash));
  const pendientes = docs.filter(d => !vigentes.has(d.file + "|" + d.hash));
  const base = { total: docs.length, pendientes: pendientes.length };
  const doc = rehacer ? docs.find(d => d.file === rehacer) : pendientes.find(d => !omitir.includes(d.file));
  if (!doc) return { ...base, documento: null, estado: rehacer ? "no_existe" : "sin_pendientes" };

  const informe = await evaluar(doc.texto), c = informe.completitud || {};
  if (c.status !== "complete") {
    return { ...base, documento: doc.file, estado: "incompleto", etapas: c.etapas_fallidas || [], motivos: c.motivos_ia || [] };
  }
  await coleccion.updateOne({ docId: doc.file }, { $set: {
    docId: doc.file, content_hash: doc.hash, protocol_version: protocolo, engine_version: motor,
    result: informe, evaluated_at: new Date()
  } }, { upsert: true });
  return { ...base, documento: doc.file, estado: "guardado", pendientes: pendientes.filter(d => d !== doc).length };
}

module.exports = { auditarSiguiente, leerDocumentos };

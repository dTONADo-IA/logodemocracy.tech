// Firma de las reconstrucciones de Logos.
//
// El servidor no guarda los textos ni las reconstrucciones. Al entregar una, la firma; al analizar o
// corregir, comprueba que vuelva igual y que pertenezca al mismo recorrido. Así nadie analiza un texto
// que Logos no reconstruyó, y nada de lo que escribe la persona queda en la base de datos.
'use strict';
const crypto = require('crypto');
const VIGENCIA_MS = 24 * 60 * 60 * 1000;

let deRespaldo = null;
function clave() {
  const base = process.env.LOGOS_FIRMA_SECRET || process.env.JWT_SECRET;
  if (base) return crypto.createHash('sha256').update('logos-firma:' + base).digest();
  // Sin secreto (desarrollo local) la firma vale mientras viva el proceso.
  return deRespaldo || (deRespaldo = crypto.randomBytes(32));
}
const huella = v => crypto.createHash('sha256').update(typeof v === 'string' ? v : JSON.stringify(v)).digest('hex').slice(0, 40);
const sello = cuerpo => crypto.createHmac('sha256', clave()).update(cuerpo).digest('base64url');

/** datos: { recorrido, lado, version, propia } */
function firmar(datos, texto, reconstruccion) {
  const cuerpo = Buffer.from(JSON.stringify({
    i: datos.recorrido, l: datos.lado, v: datos.version, p: datos.propia ? 1 : 0,
    x: Date.now() + VIGENCIA_MS, t: huella(texto), r: huella(reconstruccion)
  })).toString('base64url');
  return cuerpo + '.' + sello(cuerpo);
}

/** Devuelve los datos firmados, o null si la firma no vale, venció o es de otro lado. */
function leer(firma, lado) {
  if (typeof firma !== 'string' || firma.length > 1000) return null;
  const [cuerpo, marca] = firma.split('.');
  if (!cuerpo || !marca) return null;
  const esperada = Buffer.from(sello(cuerpo)), dada = Buffer.from(marca);
  if (esperada.length !== dada.length || !crypto.timingSafeEqual(esperada, dada)) return null;
  try {
    const d = JSON.parse(Buffer.from(cuerpo, 'base64url').toString());
    if (d.l !== lado || d.x < Date.now()) return null;
    return { recorrido: d.i, lado: d.l, version: d.v, propia: !!d.p, texto: d.t, reconstruccion: d.r };
  } catch (e) { return null; }
}
module.exports = { firmar, leer, huella };

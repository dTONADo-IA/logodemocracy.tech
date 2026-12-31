/* Clío · Reglas de rigor para enviar una investigación a revisión.
   Una sola fuente de verdad: el servidor calcula esta lista y la página
   solo la muestra. Contrato §2 (R1–R4) y §7 (I2). */
'use strict';
const PROHIBIDAS = /(?<!\p{L})(influy[óo]|presion[óo]|compr[óo]|soborn[óo]|coime[óo]|corrupt[oa]s?)(?!\p{L})/iu;
const esUrl = u => /^https?:\/\/[^\s]+\.[^\s]+/i.test(String(u || ''));

// Cuántas letras faltan para el mínimo; sin este dato, un campo lleno pero corto parece no haberse guardado.
function faltan(texto, min) {
  const n = min - String(texto || '').trim().length;
  return n <= 0 ? null : n === 1 ? 'falta 1 letra' : `faltan ${n} letras`;
}

function revisar(inv) {
  const notas = inv.notas || [];
  const hechos = notas.filter(n => n.capa === 'HECHO');
  const hip = notas.filter(n => n.capa === 'HIPOTESIS');
  const hechosSinFuente = hechos.filter(n => !esUrl(n.url));
  const hipSinContraste = hip.filter(n => String(n.contraste || '').trim().length < 15);
  const conPalabras = hechos.filter(n => PROHIBIDAS.test(n.texto)).length + (PROHIBIDAS.test(inv.conclusion || '') ? 1 : 0);
  const reglas = [
    { id: 'titulo', ok: String(inv.titulo || '').trim().length >= 10, texto: 'Un titular para tu investigación', detalle: faltan(inv.titulo, 10) },
    { id: 'pregunta', ok: String(inv.pregunta || '').trim().length >= 15, texto: 'La pregunta que guía tu investigación', detalle: faltan(inv.pregunta, 15) },
    // Sin boletín no hay expediente del cual guardar pistas: se piden hechos con su fuente.
    inv.guia && !inv.boletin ? { id: 'pistas', ok: hechos.length - hechosSinFuente.length >= 3, texto: 'Al menos 3 hechos con su fuente', detalle: `${hechos.length - hechosSinFuente.length} de 3` }
    : { id: 'pistas', ok: (inv.pistas || []).length >= 3, texto: 'Al menos 3 pistas guardadas del expediente', detalle: `${(inv.pistas || []).length} de 3` },
    { id: 'fuentes', ok: hechosSinFuente.length === 0, texto: 'Cada hecho que agregaste tiene su enlace', detalle: hechosSinFuente.length ? `${hechosSinFuente.length} sin enlace` : null },
    { id: 'contraste', ok: hipSinContraste.length === 0, texto: 'Cada hipótesis dice cómo comprobarla', detalle: hipSinContraste.length ? `${hipSinContraste.length} sin forma de comprobarla` : null },
    { id: 'lenguaje', ok: conPalabras === 0, texto: 'Los hechos y la conclusión no afirman culpas', detalle: conPalabras ? 'Palabras como «influyó» o «compró» solo caben en una hipótesis' : null },
    { id: 'conclusion', ok: String(inv.conclusion || '').trim().length >= 40, texto: 'Una conclusión: qué encontraste y qué queda abierto', detalle: faltan(inv.conclusion, 40) }
  ];
  return { listo: reglas.every(r => r.ok), reglas };
}
module.exports = { revisar, esUrl, PROHIBIDAS: require('./puente').regla(PROHIBIDAS) };

// Texto del documento abierto, para que el tutor responda sobre lo que la persona lee.
// Solo se usa con los documentos públicos de la Academia y los libros de dominio público del lector: los de la biblioteca personal
// nunca se envían a la IA (de ellos llegan el título, el resumen y las ideas fuerza).
'use strict';

const MAX = 16000;

function recortar(texto, fragmento) {
  if (texto.length <= MAX) return texto;
  const pos = fragmento ? texto.indexOf(String(fragmento).trim().slice(0, 80)) : -1;
  const ini = pos < 0 ? 0 : Math.max(0, Math.min(pos - MAX / 2, texto.length - MAX));
  return (ini > 0 ? '[…]\n' : '') + texto.slice(ini, ini + MAX) + (ini + MAX < texto.length ? '\n[…]' : '');
}

// Separa el texto del resto del activo. Devuelve { asset, texto }.
function separar(externalContext) {
  const original = externalContext && externalContext.asset;
  if (!original || typeof original !== 'object') return { asset: original, texto: null };
  const asset = Object.assign({}, original);
  delete asset.content;
  const personal = !!(externalContext.metadata && externalContext.metadata.personalLibrary);
  const texto = !personal && typeof original.content === 'string' ? original.content.trim() : '';
  return { asset, texto: texto ? recortar(texto, original.selectedFragment) : null };
}

module.exports = { separar, recortar, MAX };

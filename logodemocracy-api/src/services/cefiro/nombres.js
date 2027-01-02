/* Céfiro · Los nombres que duelen. En muchos conflictos cada lado llama distinto al mismo lugar, y elegir uno ya es tomar partido.
   Esta lista la revisan personas, no la IA. Reglas:
     - Cuando habla Céfiro, van los dos nombres. Para las islas del Atlántico Sur se sigue la norma de la ONU (ST/CS/SER.A/42, 1999): en español, Malvinas primero; en las demás lenguas, Falkland primero.
     - Cuando habla una fuente o un testigo, su palabra no se toca, tampoco al traducir.
     - Cuando escribe la persona, usa el que quiera. Céfiro solo le cuenta cómo se lee del otro lado.
   [conflictos donde importa, [nombre, cómo se reconoce, cómo se repone], [el otro nombre, ídem]] */
'use strict';
const PARES = [
  [['malvinas'], ['Falklands', /falkland(?:s| islands)?/giu, 'Falklands'], ['Malvinas', /(?:islas )?malvinas/giu, 'Malvinas']],
  [['malvinas'], ['Port Stanley', /(?:port )?stanley/giu, 'Port Stanley'], ['Puerto Argentino', /puerto argentino/giu, 'Puerto Argentino']],
  [['irlanda'], ['Londonderry', /londonderry/giu, 'Londonderry'], ['Derry', /(?<!london)derry/giu, 'Derry']],
  [['gaza'], ['Judea y Samaria', /jude[ae]a (?:y|and|e|et) samar(?:ia|ie)/giu, 'Judea y Samaria'], ['Cisjordania', /cisjord[aâ]nia|west bank|cisjordanie/giu, 'Cisjordania']]
];
const hay = (t, re) => { re.lastIndex = 0; return re.test(t); };
// Si la fuente usó un solo nombre y la traducción puso el otro, se repone el de la fuente. Lo hace el motor: la IA cambia los nombres sin darse cuenta.
function reponer(original, traducido) {
  let t = String(traducido || ''); const o = String(original || '');
  for (const [, a, b] of PARES) for (const [x, y] of [[a, b], [b, a]]) if (hay(o, x[1]) && !hay(o, y[1]) && hay(t, y[1])) t = t.replace(y[1], x[2]).replace(/\b(las|Las) (Islas )?Falklands\b/g, '$1 Falklands'); return t;
}
// El aviso para quien escribe un mensaje con un solo nombre.
function aviso(conflicto, texto) { for (const [ids, a, b] of PARES.slice(0, 1).concat(PARES.slice(2))) { if (!ids.includes(conflicto.id)) continue; const A = hay(texto, a[1]), B = hay(texto, b[1]); if (A !== B) { const uso = A ? a[0] : b[0], otro = A ? b[0] : a[0]; return `Escribiste «${uso}». Del otro lado dicen «${otro}», y leer solo un nombre les puede doler. Es tu mensaje: puedes dejarlo así, o poner los dos.`; } } return ''; }
module.exports = { PARES, reponer, aviso };

// El mismo lugar escrito en distintos idiomas.
"use strict";
const idiomaIA = require("./idiomaIA");
const plano = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

// «Deutschland», «Germany» y «Alemania» son el mismo lugar: cada nombre de país se cambia por su código antes de comparar.
let PAISES = null;
function paises() {
  if (PAISES) return PAISES;
  const m = new Map([["usa", "US"], ["u.s.", "US"], ["ee. uu.", "US"], ["ee.uu.", "US"], ["eeuu", "US"], ["eua", "US"], ["gran bretana", "GB"], ["great britain", "GB"], ["holanda", "NL"], ["uk", "GB"], ["irlanda del norte", "GB-NIR"], ["northern ireland", "GB-NIR"], ["new mexico", "US-NM"], ["nuevo mexico", "US-NM"]]);
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  for (const l of ["es", ...Object.keys(idiomaIA.IDIOMAS)]) {
    let d; try { d = new Intl.DisplayNames([l], { type: "region", fallback: "none" }); } catch (e) { continue; }
    for (const a of A) for (const b of A) {
      if (/^(Q[M-Z]|X[A-JL-Z]|ZZ|EU|EZ|UN)$/.test(a + b)) continue;
      let n; try { n = d.of(a + b); } catch (e) { continue; }
      if (n && n !== a + b && !m.has(plano(n))) m.set(plano(n), a + b);
    }
  }
  return (PAISES = [...m].sort((x, y) => y[0].length - x[0].length));
}
function lugarComun(t) {
  let x = " " + plano(t) + " ";
  for (const [n, c] of paises()) {
    let i = x.indexOf(n);
    while (i >= 0) {
      const suelto = /[^\x00-\u024f]/.test(n) || !/[a-z]/.test(x[i - 1] + x[i + n.length]);
      if (suelto) { x = x.slice(0, i) + "§" + c + "§" + x.slice(i + n.length); i = x.indexOf(n, i + 4); } else i = x.indexOf(n, i + 1);
    }
  }
  return x.trim();
}

module.exports = lugarComun;

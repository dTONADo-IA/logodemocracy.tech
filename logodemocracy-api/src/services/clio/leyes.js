/* =========================================================
   Clío · Qué pasó con el tema de un proyecto de ley
   Un proyecto que no avanzó no es el final de la historia: muchas veces el tema siguió por otro.
   El 29 de diciembre de 2026 Rodrigo investigó el boletín 13055-08, que solo tiene su ingreso, y Clío no supo decirle que tres días antes
   había entrado el 13017-08, que terminó como la Ley 21.185.
     hermanas(boletín)  otros proyectos sobre lo mismo, del índice de la Cámara, y cuáles registran votaciones. Sin red y sin IA.
     tema               las palabras que comparten: con ellas se buscan la prensa y las reuniones
   Dice que tratan de lo mismo, nunca que uno reemplazó al otro: eso no lo dice ningún registro.
   ========================================================= */
'use strict';
const { _tokens } = require('./buscador');
let I = null;
function cargar() {
  if (I) return I; const l = require('./data/indice-proyectos.json').proyectos, V = (() => { try { return require('./data/votados.json').votados; } catch (e) { return {}; } })();
  const t = l.map(p => new Set(_tokens(p[1]))), df = new Map(); t.forEach(s => s.forEach(x => df.set(x, (df.get(x) || 0) + 1)));
  return I = { l, t, df, V, n: new Map(l.map((p, i) => [p[0], i])) };
}
// Palabras de todos los proyectos: no dicen de qué trata uno.
const DE_OFICIO = /^(ley|modif|proyect|establec|materi|codig|decret|fuerz|constituc|fundament|carta|republic|artic|orgán|organ|gener|servic|chil|crea|regul|norm|cuerp|legal|divers|perfeccion|introduc|incorpor|objet|efect|sistem|public|nacional|derech|refor|requisit|part|final|sujet|sometid|relativ|mecanism|transitori|respect|medid|forma|otr|nuev|señal|indic|permit|exig|impid|prohib|autoriz|obligac)/;
const dias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
function hermanas(boletin, tope = 6) {
  const D = cargar(), i = D.n.get(String(boletin)); if (i === undefined) return { boletin: String(boletin), conocido: false, tema: [], hermanas: [] };
  const yo = D.l[i], N = D.l.length, idf = x => Math.log(N / (1 + (D.df.get(x) || 0))), mias = [...D.t[i]].filter(x => !DE_OFICIO.test(x) && x.length > 3), total = mias.reduce((n, x) => n + idf(x), 0) || 1, out = [];
  D.l.forEach((p, k) => {
    if (k === i || !p[2]) return; const comunes = mias.filter(x => D.t[k].has(x)); if (comunes.length < Math.min(2, mias.length)) return;
    const suyas = [...D.t[k]].filter(x => !DE_OFICIO.test(x) && x.length > 3).reduce((n, x) => n + idf(x), 0) || 1, c = comunes.reduce((n, x) => n + idf(x), 0), d = Math.abs(dias(yo[2], p[2]));
    // Cercanía de tema (lo que comparten sobre lo que dicen los dos) y, a igual tema, la más cercana en el tiempo.
    const parecido = c / Math.sqrt(total * suyas), cerca = d <= 60 ? .22 : d <= 400 ? .1 : d <= 1500 ? .03 : -.05; out.push({ k, comunes, parecido, p: parecido + cerca + (D.V[p[0]] ? .06 : 0) });
  });
  // Uno de hace quince años no explica qué pasó con este, salvo que diga casi lo mismo.
  const l = out.filter(x => x.parecido >= (Math.abs(dias(yo[2], D.l[x.k][2])) > 2200 ? .6 : .3)).sort((a, b) => b.p - a.p).slice(0, 14), veces = {}; l.slice(0, 8).forEach(x => x.comunes.forEach(w => { veces[w] = (veces[w] || 0) + 1; }));
  // El tema: lo que más se repite entre los parecidos. Se devuelve como está escrito en el título, no recortado.
  const escrita = w => (yo[1].split(/[^\p{L}\d]+/u).find(x => _tokens(x)[0] === w) || w).toLowerCase(), tema = mias.slice().sort((a, b) => (veces[b] || 0) - (veces[a] || 0) || idf(b) - idf(a)).slice(0, 5).map(escrita);
  return { boletin: yo[0], conocido: true, titulo: yo[1], ingreso: yo[2], tema, hermanas: l.slice(0, tope).map(x => { const p = D.l[x.k]; return { boletin: p[0], titulo: p[1].replace(/\.$/, ''), ingreso: p[2], iniciativa: p[3] || '', votado: D.V[p[0]] || null, dias: dias(yo[2], p[2]) }; }) };
}
module.exports = { hermanas };

/* Clío · Reglas fijas que no dependen de lo que conteste la IA ese día.
   Nacieron de la prueba del 29 de diciembre de 2026: el balance pidió mediciones que ya estaban en el puzzle, fechó un estudio con el día
   de la noticia, atribuyó a un proyecto la ley de otro, y dos conclusiones exageradas pasaron sin ninguna advertencia. */
'use strict';
const plano = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const MES = 'enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre', MESES = MES.split('|');
const frases = t => String(t || '').split(/(?<=[.!?…])\s+/).filter(Boolean);
const textoDe = e => [e.que, e.cita, e.quien, e.texto].filter(Boolean).join(' ');

/* ---------- palabras que la persona escribió y sus piezas no sostienen ---------- */
const FUERTES = [
  ['causa', /(?<!\p{L})(caus(?:ad[oa]s?|a|an|ó|aron|ando)|provoc(?:ad[oa]s?|a|an|ó|aron|ando)|por culpa de|debido a|gracias a|a ra[ií]z de|gener(?:a|an|ó|aron|ando)|ha(?:n)? llevado a|llev(?:ó|aron) a|desat(?:ó|aron|ando)|inyect(?:a|an|ó|ando))(?!\p{L})/iu],
  ['culpa', /(?<!\p{L})(culpab\p{L}*|culpa(?! de)|manipul\p{L}*|corrup\p{L}*|ocult\p{L}*|encubr\p{L}*|esconde?\p{L}*|minti\p{L}*|mient(?:e|en|a|an)|enga[ñn]\p{L}*|c[óo]mplice\p{L}*|a prop[óo]sito|a sabiendas|estrat[ée]gic\p{L}*|arrastrad[oa]s?|envenen\p{L}*|negligen\p{L}*|fraude|coludid\p{L}*|abandon\p{L}*)(?!\p{L})/iu],
  ['interes', /(?<!\p{L})(benefici(?:a|an|ó|aron|ando|ar)|favorec(?:e|en|ió|ieron|iendo|er)|a favor de las? (?:grandes )?empresas?)(?!\p{L})/iu],
  ['absoluto', /(?<!\p{L})(siempre|nunca|jam[áa]s|nadie|obviamente|claramente|est[áa] claro|sin duda|demuestran?|prueban|est[áa] probado|qued[óo] demostrado)(?!\p{L})/iu]
];
const raizDe = w => plano(w).split(' ').sort((a, b) => b.length - a.length)[0].slice(0, 6);
function excesos(texto, piezas) {
  const hay = plano(piezas.map(textoDe).join(' ')), out = [];
  for (const [clase, r] of FUERTES) for (const m of String(texto || '').matchAll(new RegExp(r.source, 'giu'))) {
    // «No está probado que lo causara» es cuidado, no exageración.
    const antes = plano(String(texto).slice(Math.max(0, m.index - 45), m.index)); if (/(^|\s)(no|ni|sin) $/.test(antes) || /(no (se sabe|esta probad|prueba|puedo|queda claro)|falta (saber|probar)|podria|habria|quizas|tal vez|sospecho|sospecha|si |creo que)[^.]*$/.test(antes)) continue;
    if (!hay.includes(raizDe(m[1]))) { out.push({ clase, palabra: m[1].toLowerCase() }); break; }
  }
  return out;
}
const PREGUNTA = { causa: '¿Qué pieza muestra que una cosa llevó a la otra? Que pasen cerca no lo prueba.', culpa: 'Es una acusación: si es tu sospecha, dilo así, o busca la pieza que la pruebe.', interes: '¿Qué pieza muestra quién ganó y cuánto?', absoluto: '¿Alcanzan tus piezas para decirlo con tanta seguridad?' };
const deExceso = (x, que = 'piezas') => `Escribiste «${x.palabra}», y ninguna de tus ${que} lo dice. ${PREGUNTA[x.clase]}`.replace('ninguna de tus hechos', 'ninguno de tus hechos');

/* ---------- «falta un dato» que ya está ---------- */
const FALTA = /(?<!\p{L})(falta\p{L}*|no (?:hay|se (?:presenta|indica|menciona|incluye|sabe|entrega|muestra)n?|incluyes?|tienes|consta|existe|aparecen?|cuentas?)|sin (?:datos?|informaci[óo]n|evidencia|mediciones|cifras)|ausencia de|carece)(?!\p{L})/iu;
const PIDE = /(?<!\p{L})(solicit\p{L}*|pid[ea]\p{L}*|pedir|busc\p{L}*|consegu\p{L}*|revis\p{L}*|obt[eé]n\p{L}*|consult\p{L}*|averigu\p{L}*)(?!\p{L})/iu;
const OTRA_COSA = /antes y despu[ée]s|(periodo|per[íi]odo|datos?|mediciones|monitoreos?) (previo|anterior)|previos? y posteriores?|independiente|a lo largo|en el tiempo|otro (estudio|laboratorio)|segund[oa] (estudio|medici)|evoluci[óo]n|hist[óo]ric|actualiz|m[áa]s reciente|otras? (?:\p{L}+ )?(fuentes?|empresas?|causas?|actividad)/iu;
const ASUNTOS = [
  [/(calidad del agua|nivel(es)? de|metales|qu[íi]mic|t[óo]xic|contaminantes?|medici[oó]n|mediciones|muestras?|concentraci[óo]n|monitoreo)/iu, /\d+(?:,\d+)? veces (?:sobre|por sobre|el|la|m[áa]s)|sobre (?:el|la) (?:l[íi]mite|norma)|mg\/l|(?:detect|midi|registr)\p{L}* (?:\p{L}+ ){0,3}(?:manganeso|ars[ée]nico|cobre|plomo|mercurio|sulfato|metales)/iu, 'una medición'],
  [/cu[áa]nt[oa]s campamentos|n[úu]mero de campamentos|cantidad de campamentos/iu, /\d[\d.]* campamentos/iu, 'cuántos campamentos hay'],
  [/(c[óo]mo votaron|acta de votaci[óo]n|resultado de la votaci[óo]n|votos? (?:a favor|en contra))/iu, /\d+ (?:votos )?a favor|\d+ en contra|votaron en contra/iu, 'la votación'],
  [/(montos?|cu[áa]nto (?:se )?(?:pag|gast)|a qui[ée]n(?:es)? (?:se )?(?:le )?pag)/iu, /\$ ?\d|\d[\d.]* millones/iu, 'montos']
];
// Devuelve la pieza que ya trae lo que la frase dice que falta, o null.
function yaEsta(t, piezas) {
  if (!FALTA.test(t) && !PIDE.test(t)) return null; if (OTRA_COSA.test(t)) return null;
  for (const [pide, trae] of ASUNTOS) if (pide.test(t)) { const e = piezas.find(p => trae.test(textoDe(p))); if (e) return e; }
  return null;
}

/* ---------- la fecha de una noticia no es la fecha del hecho ---------- */
const AVISA = /noticia|public|seg[úu]n|inform|nota|titul|reportaje|documento|art[íi]culo|registro/i;
const larga = f => `${+f.slice(8, 10)} de ${MESES[+f.slice(5, 7) - 1]}`;
// Las fechas en que solo consta la publicación, salvo que otra pieza cuente un hecho de ese mismo día.
const deNoticia = piezas => { const p = piezas.filter(e => e.publicada && /^\d{4}-\d\d-\d\d$/.test(e.ini || '')), h = new Set(piezas.filter(e => !e.publicada).map(e => e.ini)); return p.filter(e => !h.has(e.ini)); };
function fechasBien(texto, piezas) {
  const P = deNoticia(piezas); if (!P.length) return texto; let mal = false;
  const out = frases(texto).map(f => {
    for (const e of P) {
      const d = larga(e.ini); if (!new RegExp('(?<!\\d)' + d + '(?!\\p{L})', 'iu').test(f)) continue; const i = plano(f).indexOf(plano(d)), cerca = f.slice(Math.max(0, i - 70), i);
      if (AVISA.test(cerca)) continue;
      const m = f.match(new RegExp(`^El ${d}((?: de| del) ${e.ini.slice(0, 4)})?,? +`, 'iu')); if (!m) { mal = true; continue; }
      const resto = f.slice(m[0].length); f = `Según ${/oficial|registro/.test(e.clase || '') ? 'una publicación' : e.clase === 'estudio' ? 'un documento' : 'una noticia'} del ${d}${m[1] || ''}, ${resto}`;
    }
    return f;
  }).join(' ');
  return mal ? null : out;
}

/* ---------- la ley de otro proyecto ---------- */
function leyAjena(t, piezas) {
  const suyas = new Set(), otras = new Set(), num = s => (String(s).match(/ley(?: n[°º.]*| n[úu]mero)? ?(\d{2}\.?\d{3})/giu) || []).map(x => x.replace(/\D/g, '').slice(-5));
  piezas.forEach(e => num(textoDe(e)).forEach(n => (/otro proyecto/i.test(textoDe(e)) ? otras : suyas).add(n)));
  return frases(t).some(f => num(f).some(n => otras.has(n) && !suyas.has(n)) && !/otro proyecto|otro bolet[íi]n|naci[óo] de otro|no es la misma/i.test(f));
}
module.exports = { excesos, deExceso, yaEsta, fechasBien, leyAjena, frases };

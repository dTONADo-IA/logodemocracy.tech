// En qué idioma está un texto, sin IA: por el alfabeto y por las palabras que se repiten en cada idioma.
'use strict';
const P = s => new Set(s.split(' '));
const PALABRAS = {
  es: P('un de donde según sino cual el los las una unos con más también del y en pero es son está están que qué se su sus por para como cómo lo al muy sin sobre entre cuando porque puede pueden hay ser esta este eso tu tú te ambos ambas cada otra otro o'),
  en: P('the of and to in is are that it this with for as on was be by not or from your you they which their can has have an at both each what how why but if there may'),
  fr: P('de la le les des une un et est sont dans pour que qui avec sur pas ne ce cette ces il elle vous tu du au aux par plus mais ou leur leurs comme être peut deux chaque votre ton c\'est d\'un d\'une qu\'il l\'on n\'est'),
  pt: P('tu de onde o os as uma um e é são não com para por que em do da dos das no na nos nas mais também mas ou se seu sua você ao à pelo pela como isso esta este entre quando pode ambos cada muito sem está'),
  de: P('der die das und ist sind nicht ein eine einen einer zu den dem des mit für auf von im in es sich auch oder aber wie als dass du dein deine werden wird kann beide durch bei an aus wenn was'),
  it: P('la il lo gli le una un e è sono non con per che di del della dei delle nel nella più anche ma o se suo sua tu al alla come questo questa entrambi ogni può dal dalla si da'),
  sw: P('na ya wa kwa ni za katika kwamba au lakini kama hii hiyo cha vya watu kuwa si pia yako wako wote ili kila bila'),
  zu: P('ukuthi futhi noma kodwa ngoba lokhu abantu uma ukuba yini kanye nje yakho kukhona le lo ngokuthi wonke njengoba okuthi ngakho kufanele')
};
const ZU = /^(?:uku|nga|nge|ngo|kwe|kwa|ama|aba|izi|isi|imi|loku|nezi|noku|kuku|eku|oku|lezi|nama|siba|kuba|aku)\p{L}{2,}/u;
function puntos(t) {
  t = String(t || ''); const n = re => (t.match(re) || []).length, letras = n(/\p{L}/gu); if (!letras) return null;
  if (n(/[\u3040-\u30ff]/g) > letras * 0.15) return { ja: 99 }; if (n(/[\u4e00-\u9fff]/g) > letras * 0.4) return { zh: 99 }; if (n(/[\u0900-\u097f]/g) > n(/[a-z]/gi)) return { hi: 99 }; if (n(/[\u0600-\u06ff]/g) > letras * 0.4) return { ar: 99 }; if (n(/[\u0400-\u04ff]/g) > letras * 0.4) return { ru: 99 };
  const w = t.toLowerCase().replace(/[’‘]/g, "'").match(/[\p{L}']+/gu) || [], p = {};
  for (const l of Object.keys(PALABRAS)) p[l] = w.filter(x => PALABRAS[l].has(x)).length; p.zu += w.filter(x => x.length > 5 && ZU.test(x)).length;
  if (/[ñ¿¡]/.test(t)) p.es += 2; if (/ci(?:ón|ones)(?!\p{L})/u.test(t)) p.es += 2; if (/[ãõ]|ção/.test(t.toLowerCase())) p.pt += 2; if (/ß|ä|ö/.test(t.toLowerCase())) p.de += 2;
  return p;
}
function idiomaDe(t) {
  const o = Object.entries(puntos(t) || {}).sort((a, b) => b[1] - a[1]); if (!o.length) return '';
  return o[0][1] >= 2 && o[0][1] > (o[1] ? o[1][1] : 0) ? o[0][0] : '';
}
// ¿En qué idioma quedó un texto que se pidió en «l»? Ante un empate o una diferencia mínima se cree que es el pedido: «O voto deveria ser voluntário» no es español.
function quedoEn(t, l) {
  const p = puntos(t), de = idiomaDe(t); if (!p || !de || de === l) return de;
  return (p[l] || 0) >= 1 && (p[l] || 0) >= p[de] - 1 ? l : de;
}
// Las frases de una respuesta, sin claves ni palabras sueltas.
const frases = x => { const l = []; (function ve(v) { if (typeof v === 'string') { if ((v.match(/\p{L}+/gu) || []).length >= 4 || /[\u3040-\u9fff]{8,}/.test(v)) l.push(v); } else if (v && typeof v === 'object') Object.values(v).forEach(ve); })(x); return l; };
// La IA a veces responde en español aunque se le pidió otro idioma, porque sus indicaciones están en español.
const quedoEnEspanol = (x, l) => { const f = frases(x); return l !== 'es' && f.length > 0 && f.filter(t => quedoEn(t, l) === 'es').length >= Math.max(1, f.length * 0.12); };
module.exports = { idiomaDe, quedoEn, quedoEnEspanol };

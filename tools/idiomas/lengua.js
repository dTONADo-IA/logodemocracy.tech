// En qué idioma está un texto, sin IA: por el alfabeto y por las palabras que se repiten en cada idioma.
'use strict';
const P = s => new Set(s.split(' '));
const PALABRAS = {
  es: P('el los las una unos con más también del y en pero es son está están que qué se su sus por para como cómo lo al muy sin sobre entre cuando porque puede pueden hay ser esta este eso tu tú te ambos ambas cada otra otro o'),
  en: P('the of and to in is are that it this with for as on was be by not or from your you they which their can has have an at both each what how why but if there may'),
  fr: P('le les des une un et est sont dans pour que qui avec sur pas ne ce cette ces il elle vous tu du au aux par plus mais ou leur leurs comme être peut deux chaque votre ton c\'est d\'un d\'une qu\'il l\'on n\'est'),
  pt: P('o os as uma um e é são não com para por que em do da dos das no na nos nas mais também mas ou se seu sua você ao à pelo pela como isso esta este entre quando pode ambos cada muito sem está'),
  de: P('der die das und ist sind nicht ein eine einen einer zu den dem des mit für auf von im in es sich auch oder aber wie als dass du dein deine werden wird kann beide durch bei an aus wenn was'),
  it: P('il lo gli le una un e è sono non con per che di del della dei delle nel nella più anche ma o se suo sua tu al alla come questo questa entrambi ogni può dal dalla si da'),
  sw: P('na ya wa kwa ni za la katika kwamba au lakini kama hii hiyo cha vya watu kuwa si pia yako wako wote ili kila bila'),
  zu: P('ukuthi futhi noma kodwa ngoba lokhu abantu uma ukuba yini kanye nje yakho kukhona le lo ngokuthi wonke njengoba okuthi ngakho kufanele')
};
const ZU = /^(?:uku|nga|nge|ngo|kwe|kwa|ama|aba|izi|isi|imi|loku|nezi|noku|kuku|eku|oku|lezi|nama|siba|kuba|aku)\p{L}{2,}/u;
function idiomaDe(t) {
  t = String(t || ''); const n = re => (t.match(re) || []).length, letras = n(/\p{L}/gu); if (!letras) return '';
  if (n(/[\u3040-\u30ff]/g) > letras * 0.15) return 'ja'; if (n(/[\u4e00-\u9fff]/g) > letras * 0.4) return 'zh'; if (n(/[\u0900-\u097f]/g) > n(/[a-z]/gi)) return 'hi'; if (n(/[\u0600-\u06ff]/g) > letras * 0.4) return 'ar'; if (n(/[\u0400-\u04ff]/g) > letras * 0.4) return 'ru';
  const w = t.toLowerCase().replace(/[’‘]/g, "'").match(/[\p{L}']+/gu) || [], p = {};
  for (const l of Object.keys(PALABRAS)) p[l] = w.filter(x => PALABRAS[l].has(x)).length; p.zu += w.filter(x => x.length > 5 && ZU.test(x)).length;
  if (/[ñ¿¡]/.test(t)) p.es += 2; if (/[ãõ]|ção/.test(t.toLowerCase())) p.pt += 2; if (/ß|ä|ö/.test(t.toLowerCase())) p.de += 2;
  const o = Object.entries(p).sort((a, b) => b[1] - a[1]); return o[0][1] >= 2 && o[0][1] > o[1][1] ? o[0][0] : '';
}
// El catálogo de la página, igual que en assets/js/i18n.js: el texto en español es la clave y «{0}» es lo que cambia.
function catalogo(...partes) {
  const d = Object.assign({}, ...partes), norma = s => String(s).replace(/\s+/g, ' ').trim();
  const moldes = Object.keys(d).filter(k => /\{\d+\}/.test(k)).map(k => new RegExp('^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\d+)\}/g, '(.+?)') + '$'));
  return t => { t = norma(t); return Object.hasOwn(d, t) || moldes.some(r => r.test(t)); };
}
module.exports = { idiomaDe, catalogo };

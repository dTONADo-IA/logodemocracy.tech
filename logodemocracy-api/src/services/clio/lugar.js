/* Clío · ¿Esta pieza habla de este país, y de este tema? (1 de enero de 2027)
   El 1 de enero de 2027, al probar siete países, apareció un páramo de Colombia en el agua de Uruguay, un estudio sobre niños ecuatorianos en la
   alimentación escolar de Paraguay y uno sobre el aire de Bogotá en la contaminación de su río. Reglas fijas, sin IA. */
'use strict';
const plano = s => ' ' + String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
// Nombre, gentilicio y capital. La capital cuenta para reconocer lo propio, nunca para echar fuera: hay otras ciudades con el mismo nombre.
const PAISES = {
  CL: ['chile|chilen[oa]s?', 'santiago'], AR: ['argentin[oa]s?', 'buenos aires'], ES: ['espana|espanol(?:a|es|as)?', 'madrid'], BR: ['brasil|brazil|brasilen[oa]s?|brasileir[oa]s?', 'brasilia|sao paulo|rio de janeiro'], PE: ['peru|peruan[oa]s?', 'lima'], EC: ['ecuador|ecuatorian[oa]s?', 'quito|guayaquil'], CO: ['colombia|colombian[oa]s?', 'bogota|medellin'],
  UY: ['uruguay|uruguay[oa]s?', 'montevideo'], PY: ['paraguay|paraguay[oa]s?', 'asuncion'], VE: ['venezuela|venezolan[oa]s?', 'caracas|maracaibo'], DO: ['republica dominicana|dominican[oa]s?', 'santo domingo'], MX: ['mexico|(?<!new )mexican[oa]?s?', ''], BO: ['bolivia|bolivian[oa]s?', ''], CU: ['cuba|cuban[oa]s?', ''], CR: ['costa rica|costarricenses?', ''], GT: ['guatemala|guatemaltec[oa]s?', ''], HN: ['honduras|hondurenos?', ''], NI: ['nicaragua|nicaraguenses?', ''], PA: ['panama|panamen[oa]s?', ''], SV: ['el salvador|salvadoren[oa]s?', ''],
  GB: ['reino unido|united kingdom|uk|britain|british|england|scotland|scottish|wales|welsh|northern ireland|britanic[oa]s?|inglaterra|royaume uni|britanniques?|angleterre', 'london|londres|nhs|ofwat|ofgem|westminster'], AU: ['australias?|australians?|australian[oa]s?', 'sydney|melbourne|canberra|brisbane|queensland|nsw|new south wales|tasmania|murray darling'], CA: ['canada|canadians?|canadienses?', ''], NZ: ['new zealand|nueva zelanda', ''], IE: ['republic of ireland', ''], IN: ['india|indians', ''], DE: ['germany|alemania|allemagne|allemands?', ''], CN: ['china|chinese', ''],
  PT: ['portugal|portugues(?:a|es|as)?', ''], US: ['estados unidos|estadounidenses?|united states|u s|americans?|etats unis|americains?', 'washington|federal|congress|epa|fda|california|texas|new york|michigan|ohio|florida|illinois'], IT: ['italia|italian[oa]s?|italie|italiens?|italy', ''], FR: ['france|francia|frances(?:a|es|as)?|francais(?:e|es)?', 'paris|bretagne|marseille|lyon|provence|normandie|occitanie'], BE: ['belgique|belgica|belges?|belgium', ''], CH: ['suisses?|suiza|switzerland', ''], DZ: ['algerie|argelia|algeria', ''], MA: ['maroc|marruecos|morocco', '']
};
const RE = Object.fromEntries(Object.entries(PAISES).map(([k, [n, c]]) => [k, [new RegExp(` (?:${n})(?= )`, 'g'), c ? new RegExp(` (?:${c})(?= )`, 'g') : null]]));
const veces = (t, r) => (r ? (t.match(r) || []).length : 0);
// «propio»: cuántas veces nombra a su país. «otro»: el país ajeno que más nombra, y cuántas.
function cuenta(texto, pais) { const t = plano(String(texto).slice(0, 40000)); let otro = '', n = 0; for (const k of Object.keys(RE)) { if (k === pais) continue; const v = veces(t, RE[k][0]); if (v > n) { n = v; otro = k; } } const [a, b] = RE[pais] || []; return { propio: veces(t, a), capital: veces(t, b), otro, n }; }
// comparte: el sitio sirve para varios países (SciELO, Mongabay). Ahí la pieza tiene que nombrar el suyo.
function ajena({ titulo, texto, pregunta = '', pais, comparte = false, lugares = [] }) {
  if (!RE[pais]) return false; const q = plano(pregunta); if (Object.keys(RE).some(k => k !== pais && veces(q, RE[k][0]))) return false;   // la persona preguntó por otro país
  const T = cuenta(titulo, pais), X = cuenta(titulo + ' . ' + texto, pais), local = lugares.some(l => l && plano(titulo + ' ' + texto).includes(plano(l)));
  // «Repsol, empresa española» puede ser una noticia de Perú: el título nombra a otro, pero el texto trata del propio.
  if (T.n && !T.propio && !T.capital) return !(X.propio >= 2 && X.propio >= X.n || local && !comparte && X.propio);
  if (comparte) return !(X.propio || X.capital || local) || (X.n > X.propio * 3 && X.n > 4 && !T.propio);
  return X.n > 4 && !X.propio && !X.capital && !local;
}
// «El río Bogotá», «el lago de Maracaibo»: el accidente y su nombre van juntos. Bogotá sola es la ciudad.
const EN = { rio: 'river', lago: 'lake', laguna: 'lagoon', estero: 'creek', arroyo: 'creek', bahia: 'bay', golfo: 'gulf', embalse: 'reservoir', represa: 'dam', cerro: 'mount', mina: 'mine' }, DE_EN = Object.fromEntries(Object.entries(EN).reverse().map(([a, b]) => [b, a]));
const ENFR = { rio: 'riviere|fleuve', lago: 'lac', laguna: 'etang', estero: 'ruisseau', bahia: 'baie', represa: 'barrage', golfo: 'golfe' };
const ACCIDENTE = /(?<!\p{L})(r[ií]o|lago|laguna|estero|arroyo|volc[aá]n|cerro|mina|embalse|represa|humedal|glaciar|bah[ií]a|golfo|salar|p[aá]ramo)\s+((?:(?:de|del|la|las|los|el)\s+)*)(\p{Lu}[\p{L}’']+)/gu;
function accidente(pregunta) {
  // «The River Thames», «Flint River», «Lake Erie».
  const a = String(pregunta || '').match(/(?<!\p{L})(River|Lake|Creek|Bay|Gulf|Reservoir|Dam|Mount)\s+(?:of\s+)?(\p{Lu}[\p{L}’']+)/u), b = a ? null : String(pregunta || '').match(/(?<!\p{L})(\p{Lu}[\p{L}’']+)\s+(River|Lake|Creek|Bay|Reservoir|Dam)(?!\p{L})/iu), q = a ? [a[1], a[2]] : b ? [b[2], b[1]] : null; if (q && /^\p{Lu}/u.test(q[1]) && !/^(the|a|our|this)$/i.test(q[1])) return { que: DE_EN[q[0].toLowerCase()], nombre: plano(q[1]).trim(), es: (a || b)[0] };
  const fr = String(pregunta || '').match(/(?<!\p{L})(rivi[eè]re|fleuve|lac|[eé]tang|ruisseau|baie|barrage|golfe)\s+(?:de\s+la\s+|du\s+|de\s+|des\s+|d['’]|la\s+|le\s+)?(\p{Lu}[\p{L}]+)/u); if (fr) return { que: Object.keys(ENFR).find(k => ENFR[k].split('|').includes(plano(fr[1]).trim())), nombre: plano(fr[2]).trim(), es: fr[0] };
  const m = [...String(pregunta || '').matchAll(ACCIDENTE)][0]; return m ? { que: plano(m[1]).trim(), nombre: plano(m[3]).trim(), es: m[0] } : null; }
function nombraAccidente(texto, a) { const en = EN[a.que], fr = ENFR[a.que]; if (fr && new RegExp(` (?:${fr})s? (?:de la |du |de |des |d |la |le |l )?${a.nombre}(?= )`).test(plano(texto))) return true; if (en && new RegExp(` (?:${en}s? (?:of )?${a.nombre}|${a.nombre} (?:[a-z]+ )?${en}s?)(?= )`).test(plano(texto))) return true; return new RegExp(` ${a.que}s?(?: [a-z]+)?(?: (?:de|del|la|las|los|el))* ${a.nombre}(?= )`).test(plano(texto)) || new RegExp(` ${a.que}s (?:[a-z]+ ){1,6}y ${a.nombre}(?= )`).test(plano(texto)); }
module.exports = { ajena, accidente, nombraAccidente, _cuenta: cuenta, CONOCE: Object.keys(PAISES) };

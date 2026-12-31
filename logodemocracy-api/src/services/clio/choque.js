/* Clío · El detective (30 de diciembre de 2026)
   Lo que hace que alguien se detenga casi siempre es un choque entre dos detalles: la meta era 200 días y van 268; se gastó el 82 % y hay 31 casas de 120.
   Una IA chica, a la que se le pedía encontrarlo todo, escribía lo más inofensivo. Aquí el programa busca el choque y marca las frases exactas de cada pieza.
   No opina: dice qué tipo de choque es y dónde está. La IA solo lo cuenta y pregunta. */
'use strict';
const Fiel = require('./fiel'), { revisa } = require('./puente');
const plano = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const limpia = t => String(t || '').replace(/^Documento de [^:]{3,70}: /, '').replace(/(?:^|\s)#+\s*/g, ' ').replace(/VER RESUMEN/g, ' ').replace(/^\s*(?:Materia|Tema): */i, '').replace(/\s+/g, ' ').trim();
// Las frases de una pieza, enteras. El titular va primero.
function frasesDe(e) { const l = [limpia(e.que)].concat(Fiel.oraciones(limpia(e.cita)).map(t => t.replace(/^[-•«\s]+/, ''))).map(t => t.replace(/[.\s]+$/, '')).filter(t => t.length > 11 && !/…/.test(t)); return l.filter((t, i) => l.findIndex(x => plano(x).slice(0, 60) === plano(t).slice(0, 60)) === i); }
const NUM = /(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?\s*(%|(?:mil(?:lones)?(?: de)? )?\p{L}{3,})/giu, MESES = /^(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|de|del|por|ciento)$/;
const cifras = t => [...String(t).matchAll(NUM)].map(m => ({ v: parseFloat(m[1].replace(/\./g, '') + '.' + (m[2] || 0)), de: plano(m[3]).replace(/^(mil(?:lones)?)(?: de)? /, '').slice(0, 5), t: m[0].trim() })).filter(x => !MESES.test(x.de) && !(x.v >= 1990 && x.v <= 2100));
const META = /(?<!\p{L})(metas?|(?<!(?:poblaci[óo]n|p[úu]blico|grupo) )objetivos?|se fij[óo]|fij[óo]|comprometi\p{L}*|compromiso|promet\p{L}*|m[áa]ximo|l[íi]mite|norma|tope|deb[íi]a\p{L}*|exig\p{L}*|m[íi]nimo|plazo|previst\p{L}*|esperad\p{L}*)(?!\p{L})/iu;
const PLATA = /(?<!\p{L})(pag(?:[óo]|aron|o|ado)|gast\p{L}*|desembols\p{L}*|transfiri\p{L}*|recibi(?:[óo]|eron)|recibieron|recibi[óo]|presupuest\p{L}*|invirti\p{L}*|inversi[óo]n|adjudic\p{L}*|a favor de|cost[óo])(?!\p{L})/iu, MONTO = /\d[\d.,]*\s*(?:mil(?:lones)?|%|pesos|euros|€|UF)|US\$ ?\d|\$ ?\d/iu;
// El precio que cobra un servicio no es dinero público pagado: «recibió la nueva tarifa: 900 pesos».
const PRECIO = /(?<!\p{L})(tarifas?|precios?|pasajes?|boletas?|cuotas?|el kilo|el litro)(?!\p{L})/iu, PAGO = /(?<!\p{L})(pag(?:[óo]|aron)|gast[óo]|transfiri[óo]|adjudic\p{L}*|contrato|a favor de)(?!\p{L})/iu;
const NO_ESTA = /(?<!\p{L})(sin|no|siguen? esperando|espera\p{L}*|cerrad\p{L}*|atras\p{L}*|retras\p{L}*|posterg\p{L}*|paraliz\p{L}*|abandon\p{L}*|incumpl\p{L}*|falta\p{L}*|goteras|inconclus\p{L}*|suspend\p{L}*|fall(?:a|as|an|[óo])|colaps\p{L}*|deterior\p{L}*|escasez|colas|filas|fuera de servicio|apurar|acelerar|reclam\p{L}*)(?!\p{L})/iu;
const PARTE = /(?<!\p{L})de (?:l[oa]s )?(\d[\d.]*) [\p{L} ]{4,45}?(?:solo |se )?[\p{L} ]{0,25}?(\d[\d.]*)(?![\d,%])|(\d[\d.]*) de (?:l[oa]s )?(\d[\d.]*)/iu;
const DICE = /(?<!\p{L})(dic\p{L}*|dij\p{L}*|asegur\p{L}*|afirm\p{L}*|nieg\p{L}*|neg[óo]|sost\p{L}*|declar\p{L}*|respond\p{L}*|descart\p{L}*|defiend\p{L}*|desmient\p{L}*|seg[úu]n (?:el|la) (?:ministr|alcald|president|subsecret|director|gerent|empres)\p{L}*)(?!\p{L})|[«"“]/iu, NIEGA = /(?<!\p{L})(no|nunca|jam[áa]s|ning[úu]n\p{L}*|nieg\p{L}*|neg[óo]|descart\p{L}*|desmient\p{L}*)(?!\p{L})/iu;
const ASEGURA = /(?<!\p{L})(asegur|afirm|garantiz|promet|descart|nieg|sostien)\p{L}*(?!\p{L})/iu, CARGO = /(?<!\p{L})(ministr|alcald|gobierno|gobernador|subsecret|director|gerent|due[ñn]|empresa|minera|president|seremi)\p{L}*/iu, MIDE = /(?<!\p{L})(baj(?:a|[óo]|aron)|sub(?:e|i[óo]|ieron)|aument\p{L}*|disminu\p{L}*|cay(?:[óo]|eron)|mantiene\p{L}*|no cumple\p{L}*|detect\p{L}*|registr[óo]|avance)(?!\p{L})/iu;
const ACONSEJA = /(?<!\p{L})(recomiend\p{L}*|recomend\p{L}*|advirti\p{L}*|advierte\p{L}*|sugiri[óo]|suger\p{L}*)(?!\p{L})/iu, DECIDE = /(?<!\p{L})(rechaz\p{L}*|descart\p{L}*|aplaz\p{L}*|posterg\p{L}*|retir\p{L}*|aprob\p{L}*|aprueb\p{L}*|autoriz\p{L}*|elimin\p{L}*|cierr\p{L}*|cerr[óo]|anunci\p{L}*)(?!\p{L})/iu;
const ORDENA = /(?<!\p{L})(orden(?:a|[óo]|aron)|exig(?:e|en|i[óo])|instruy\p{L}*|obliga|oblig[óo]|clausur\p{L}*|proh[íi]b\p{L}*|dict(?:a|[óo]) medidas)(?!\p{L})/iu, SIGUE = /(?<!\p{L})(no|a[úu]n|todav[íi]a|sigue|siguen|contin[úu]a\p{L}*|incumpl\p{L}*|sin|volvi[óo]|nuevamente|otra vez)(?!\p{L})/iu;
const SANCION = /(?<!\p{L})(mult(?:a|[óo]|as|ad\p{L}*)|sanci\p{L}*|formul\p{L}* cargos|sumari\p{L}*|infracci\p{L}*|incumplimiento)(?!\p{L})/iu, QUEJA = /(?<!\p{L})(denunci\p{L}*|reclam\p{L}*|contamin\p{L}*|derram\p{L}*|descarg\p{L}*|olor\p{L}*|ruido\p{L}*|muert\p{L}*|intoxic\p{L}*|querell\p{L}*|sanciones|investig\p{L}*|emergencia|acus\p{L}*|protest\p{L}*|afect\p{L}*)(?!\p{L})/iu;
const TIPOS = {
  meta: { titulo: 'Meta y realidad', pide: 'Hay una meta y un resultado que no la alcanza o la supera. Di cuánto era la meta y en cuánto va.', preguntas: ['¿Qué plan existe para llegar a esa meta y dónde está escrito?', '¿En qué lugares está más lejos de cumplirse esa meta?', '¿Quién responde por esa meta y qué informes ha entregado?'] },
  plata: { titulo: 'Plata y resultado', pide: 'Hay dinero público pagado y un resultado que se ve en la noticia. Di cuánto se pagó y qué hay hoy.', preguntas: ['¿Qué documento muestra lo que se recibió por ese dinero?', '¿Quién revisó lo entregado y qué dice su informe?', '¿Qué falta por hacer y cuándo se entregará?'] },
  dicho: { titulo: 'Lo que se dijo y lo que quedó anotado', pide: 'Alguien dijo algo y un registro oficial anota algo sobre lo mismo. Di quién lo dijo, qué dijo y qué anota el registro. Nunca digas que mintió ni que se contradice.', preguntas: ['¿Qué dice el acta de esa reunión?', '¿Qué documentos se entregaron en esa reunión?', '¿Quiénes más asistieron y qué recuerdan de lo que se habló?'] },
  dato: { titulo: 'Lo que se dijo y lo que muestra el dato', pide: 'Alguien aseguró algo y una base oficial midió algo sobre lo mismo. Di quién lo dijo, qué dijo y qué mide el dato. Nunca digas que mintió ni que se contradice.', preguntas: ['¿En qué datos se basa quien lo dijo?', '¿Qué dice la medición más nueva y quién la hizo?', '¿Qué plan hay si ese dato no cambia?'] },
  libre: { titulo: '', pide: '', preguntas: ['¿Qué documento muestra qué se ha hecho sobre esto?'] },
  tuya: { titulo: 'Las juntaste tú', pide: 'La persona puso estas dos piezas en el mismo puzzle, y el programa no sabe qué las une. No supongas que una tiene que ver con la otra: pregunta por algo que ayude a saberlo.', preguntas: ['¿Qué documento mostraría si estos dos hechos tienen relación?'] },
  consejo: { titulo: 'Lo recomendado y lo decidido', pide: 'Un organismo recomendó, advirtió u ordenó algo, y la noticia muestra otra decisión. Di qué recomendó uno y qué decidió el otro.', preguntas: ['¿Qué razones se dieron para decidir otra cosa?', '¿Quiénes conocían esa recomendación al momento de decidir?', '¿Qué estudios se usaron para tomar esa decisión?'] },
  orden: { titulo: 'Lo ordenado y lo que ocurre', pide: 'Una autoridad ordenó algo y la noticia muestra que el problema sigue. Di qué se ordenó y qué pasa hoy. No digas que alguien incumplió la orden.', preguntas: ['¿Qué plazo tiene esa orden y quién revisa que se cumpla?', '¿Qué informes se han entregado sobre esa orden?', '¿Qué dice la última fiscalización?'] },
  sancion: { titulo: 'El hecho y la sanción', pide: 'La noticia cuenta un problema y un registro anota una sanción o una infracción del mismo protagonista. Di qué pasa hoy y qué quedó registrado.', preguntas: ['¿Qué tenía que corregir la empresa y quién lo revisa?', '¿Qué dice el expediente completo de esa sanción?', '¿Cuántas fiscalizaciones ha tenido ese lugar y qué encontraron?'] },
  reunion: { titulo: 'La noticia y la reunión', pide: 'La noticia cuenta un hecho y el registro de lobby anota una reunión sobre ese mismo asunto. Di qué cuenta la noticia y de qué trataba la reunión.', preguntas: ['¿Qué dice el acta de esa reunión?', '¿Qué hizo la autoridad después de esa reunión?', '¿Qué documentos se entregaron en esa reunión?'] },
  caso: { titulo: 'El caso y el total', pide: 'La noticia cuenta un caso y la base de datos muestra el tamaño del problema o cómo cambió. Di el caso y la cifra.', preguntas: ['¿Qué plan existe para resolver este problema y dónde está escrito?', '¿En qué lugares se concentran los casos como este?'] }
};
/* p: { n, b, propias } · propias(t): palabras de una frase que no son el nombre de la empresa ni relleno. Devuelve el choque más fuerte de esa pareja, o nada. */
function deLaPareja(p, propias, grupo) {
  const N = frasesDe(p.n), B = frasesDe(p.b), lobby = /lobby/i.test(p.b.medio), out = [], une = (x, y) => { const a = propias(x), b = propias(y); return [...a].filter(w => b.has(w)); }, todoB = B.join('. '), todoN = N.join('. ');
  const pon = (tipo, n, b, fuerza, extra) => { const bs = [].concat(b).filter(Boolean); if (n && bs.length) out.push({ tipo, noticia: n, base: bs.filter((x, i) => bs.indexOf(x) === i).slice(0, 2), fuerza, ...extra }); };
  // De la noticia, la frase que más toca a la base; con empate, la que trae una cifra.
  const mejorN = (re, ref) => N.filter(t => !re || re.test(t)).map(t => ({ t, n: une(t, ref).length + (/\d/.test(t) ? .5 : 0) + (t === N[0] ? .4 : 0) })).sort((a, b) => b.n - a.n)[0];
  if (!lobby) {
    // Meta y realidad: dos cifras de lo mismo, y una de ellas es la meta.
    for (const m of [...B, ...N].filter(t => META.test(t))) for (const r of [...B, ...N].filter(t => t !== m && !META.test(t))) { if (!B.includes(m) && !B.includes(r)) continue; const cm = cifras(m), cr = cifras(r), par = cm.flatMap(x => cr.filter(y => y.de === x.de && y.v !== x.v).map(y => [x, y]))[0]; if (!par || /^(perso|anos|dias)$/.test(par[0].de) && !une(m, r).length && !(B.includes(m) && B.includes(r))) continue;
      const nn = N.includes(m) ? m : N.includes(r) ? r : (mejorN(null, r + ' ' + m) || {}).t; pon('meta', nn, [r, m].filter(t => B.includes(t)), 6, { cifras: [par[0].t, par[1].t] }); }
    // Plata y resultado: se pagó, y la noticia muestra que algo falta, está cerrado o va por la mitad.
    const paga = B.filter(t => PLATA.test(t) && MONTO.test(t) && !(PRECIO.test(t) && !PAGO.test(t))); if (paga.length) { const parte = N.find(t => PARTE.test(t)), nn = parte ? { t: parte, n: 1 } : mejorN(NO_ESTA, todoB); if (nn) pon('plata', nn.t, paga.concat(B.filter(t => !paga.includes(t) && /(\d ?%|terminad|recibid|de cada)/i.test(t))), parte ? 7 : 5); }
    // Recomendado y decidido.
    const man = B.find(t => ACONSEJA.test(t)); if (man) { const c = mejorN(DECIDE, man); if (c && c.n >= 2) pon('consejo', c.t, man, 5); }
    // Lo ordenado y lo que ocurre: hay una orden y la noticia muestra que el problema sigue.
    const ord = B.find(t => ORDENA.test(t)); if (ord) { const c = mejorN(SIGUE, ord); if (c && c.n >= 1) pon('orden', c.t, ord, 5); }
    // El hecho y la sanción. La sanción tiene que ser de alguien que está en la noticia.
    const s = B.filter(t => SANCION.test(t)); if (s.length) { const q = mejorN(QUEJA, todoB); if (q) pon('sancion', q.t, s.concat(B.filter(t => /\d+ UTA/.test(t))), /sancion/i.test(p.b.medio) || /UTA/.test(todoB) ? 4.5 : 3.5); }
    // Alguien con un cargo asegura algo, y la base midió algo de lo mismo.
    const jura = N.find(t => ASEGURA.test(t) && t.search(CARGO) >= 0 && t.search(CARGO) < t.search(ASEGURA)), mide = jura && B.find(t => MIDE.test(t)); if (mide && une(jura, todoB).length) pon('dato', jura, mide, 4.2);
    // El caso y el total: una cifra oficial que cambió, o que mide el problema.
    if (p.b.clase === 'registro' || /oficial|estudio/.test(p.b.clase || '') || /ministerio|instituto|ine|banco|servicio/i.test(p.b.medio)) { const t = B.filter(x => cifras(x).length || /\d ?%/.test(x)); if (t.length && !paga.length) { const c = mejorN(null, todoB); const toda = limpia(p.b.cita).replace(/[.\s]+$/, ''); if (c && c.n >= 1) pon('caso', c.t, toda.length < 140 && B[0] ? [B[0], toda] : t, 2 + (/(subi|baj|aument|disminu|un a[ñn]o antes|m[áa]s que|menos que|Catastro 20\d\d.*Catastro 20\d\d)/i.test(todoB) ? 1 : 0)); } }
  } else {
    const que = B[0], materia = B.slice(1).filter(t => !/^(Asist|Hora|RESUMEN|Se entrega)/i.test(t)), extra = B.slice(1).find(t => /^(Asist|Se entrega)/i.test(t));
    // Dicho y registro: la persona dijo algo, casi siempre «no», y la reunión trataba de eso o fue con ella.
    const con = plano((String(p.b.que).split(/ se reuni(?:ó|o|eron) con /)[1] || '')).match(/[a-zñ]{5,}/g) || [], habla = N.filter(t => DICE.test(t)).map(t => { const asunto = une(t, materia.join('. ') + '. ' + que).length, ella = con.some(w => /^(ministr|alcald|subsecret|senador|diputad|director|gobernador|president)/.test(w) && plano(todoN).includes(w.slice(0, 7))), junta = /junt|reuni|audienc|citaci/.test(plano(t)); return { t, ella, n: (NIEGA.test(t) ? 3 : 0) + Math.min(2, asunto) + (ella ? 2 : 0) + (junta ? 1 : 0), vale: ella && (asunto > 0 || junta) }; }).filter(x => x.vale).sort((a, b) => b.n - a.n)[0];
    if (habla && habla.n >= 4) pon('dicho', habla.t, [que, materia.sort((a, b) => une(b, habla.t).length - une(a, habla.t).length)[0] || extra], 4 + habla.n / 2);
    // La noticia y la reunión: tienen que hablar del mismo asunto, no solo de la misma empresa.
    const asunto = materia.map(t => ({ t, n: une(t, todoN).length + (grupo(t, todoN) ? 2 : 0) })).sort((a, b) => b.n - a.n)[0]; if (asunto && !asunto.n && p.nombraTema) asunto.n = .1; if (asunto && asunto.n > 0) { const c = mejorN(null, asunto.t); pon('reunion', (c && c.n >= 1 ? c : { t: N[0] }).t, [que, asunto.t], 3 + Math.min(2, asunto.n) * .75 + (p.d !== null && p.d >= 0 && p.d <= 60 ? .5 : 0)); }
  }
  return out.sort((a, b) => b.fuerza - a.fuerza)[0] || null;
}
// Todas las parejas, de la que más choca a la que menos. Una pieza no se repite como noticia y base a la vez.
function buscar(parejas, propias, grupo) {
  return parejas.map(p => { const c = revisa(deLaPareja)(p, propias(p), grupo); return c && { ...c, n: p.n, b: p.b, d: p.d, titulo: TIPOS[c.tipo].titulo, total: c.fuerza + Math.min(3, p.peso / 5) }; }).filter(Boolean).sort((a, b) => b.total - a.total);
}
/* Las tres preguntas del motor, con los nombres del caso donde se puede poner sin adivinar. La IA las aterriza mejor; si se equivoca, quedan estas.
   «Esa reunión» pasa a ser «la reunión de Áridos del Maule con el alcalde de San Javier», copiado de la base. */
const OBRA = /(?<!\p{L})(obras?|constru\p{L}*|reconstru\p{L}*|remodel\p{L}*|repar\p{L}*|viviendas?|gimnasio|plaza|puente|hospital|escuela|ruta|camino)(?!\p{L})/iu, PAGOS = ['¿Qué documento muestra lo que se recibió por ese dinero?', '¿Qué dicen los contratos de esos pagos y hasta cuándo duran?', '¿Quién revisa lo que se recibe por esos pagos?'];
function preguntas(tipo, b, base) {
  const T = TIPOS[tipo] || TIPOS[/lobby/i.test(b.medio) ? 'reunion' : 'caso'], m = limpia(b.que).replace(/[.\s]+$/, '').match(/^(.{3,70}?) se reuni(?:ó|eron) con (.{3,90})$/u), monto = (String([].concat(base || []).find(t => PLATA.test(t) && MONTO.test(t)) || '').match(/\d[\d.,]*\d?(?: mil(?:lones)?)? (?:de )?pesos/i) || [])[0]; let ya = 0;
  const sujeto = m && (/^(?:Una?|La|El|Los|Las) /.test(m[1]) || /^(?:Junta|Asociaci[óo]n|Federaci[óo]n|Fundaci[óo]n|Corporaci[óo]n|C[áa]mara|Agrupaci[óo]n) /.test(m[1]) ? m[1].replace(/^(?:El|La|Los|Las|Una?) /, x => x.toLowerCase()) : m[1]), de = sujeto && (/^el /.test(sujeto) ? 'del ' + sujeto.slice(3) : 'de ' + sujeto);
  return (tipo === 'plata' && !OBRA.test([b.que].concat(base || []).join(' ')) ? PAGOS : T.preguntas).map(t => { if (ya) return t; const x = m ? t.replace('esa reunión', `la reunión ${de} con ${m[2]}`) : monto ? t.replace('ese dinero', 'los ' + monto) : t; if (x !== t && x.length < 175) { ya = 1; return x; } return t; });
}
module.exports = { preguntas, buscar, deLaPareja, frasesDe, cifras, TIPOS, _META: META, _PLATA: PLATA };

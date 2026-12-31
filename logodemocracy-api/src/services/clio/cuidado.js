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
  ['causa', /(?<!\p{L})(caus(?:ad[oa]s?|a|an|ó|aron|ando)|provoc(?:ad[oa]s?|a|an|ó|aron|ando)|por culpa de|debido a|gracias a|a ra[ií]z de|gener(?:a|an|ó|aron|ando)|ha(?:n)? llevado a|llev(?:ó|aron) a(?! (?:juicio|cabo|votaci|la (?:justicia|corte|c[áa]mara)|los? tribunal))|consecuencias? (?:directas? )?de|se deben? a(?! (?:que se|m[áa]s tardar))|a causa de|desat(?:ó|aron|ando)|inyect(?:a|an|ó|ando))(?!\p{L})/iu],
  ['culpa', /(?<!\p{L})(culpab\p{L}*|culpa(?! de)|manipul\p{L}*|corrup\p{L}*|ocult\p{L}*|encubr\p{L}*|esconde?\p{L}*|minti\p{L}*|mient(?:e|en|a|an)|enga[ñn]\p{L}*|c[óo]mplice\p{L}*|a prop[óo]sito|a sabiendas|estrat[ée]gic\p{L}*|arrastrad[oa]s?|envenen\p{L}*|negligen\p{L}*|inacci[óo]n|mal[ao] (?:gesti[óo]n|manejo|administraci[óo]n)|desidia|irresponsab\p{L}*|indolen\p{L}*|indiferen\p{L}*|(?:lo sab[ií]an?(?: todo)?|sab[ií]an? (?:todo|perfectamente)|no quiso(?! que)|no quisieron(?! que)|no les import\p{L}*)|robo|robar\p{L}*|desfalc\p{L}*|fraude|coludid\p{L}*|abandon\p{L}*)(?!\p{L})/iu],
  ['interes', /(?<!\p{L})(benefici(?:a|an|ó|aron|ando|ar)|favorec(?:e|en|ió|ieron|iendo|er)|a favor de las? (?:grandes )?empresas?)(?!\p{L})/iu],
  ['absoluto', /(?<!\p{L})(siempre|nunca|jam[áa]s|nadie|obviamente|claramente|est[áa] claro|sin duda|demuestran?|prueban|est[áa] probado|qued[óo] demostrado)(?!\p{L})/iu]
];
// Entre dos acusaciones va primero la más dura: «documentos manipulados» importa más que «arrastrado».
const DURA = /^(manipul|corrup|ocult|encubr|minti|mient|engan|fraude|rob|desfalc|coludid|complice|a sabiendas|a proposito|lo sabia|sabian? |negligen|inaccion|mal[ao] )/;
const raizDe = w => plano(w).split(' ').sort((a, b) => b.length - a.length)[0].slice(0, 6);
function excesos(texto, piezas) {
  const hay = plano(piezas.map(textoDe).join(' ')), out = [];
  for (const [clase, r] of FUERTES) { const v = []; for (const m of String(texto || '').matchAll(new RegExp(r.source, 'giu'))) {
    // «No está probado que lo causara» es cuidado, no exageración.
    const antes = plano(String(texto).slice(Math.max(0, m.index - 45), m.index)); if (/(^|\s)(no|ni|sin) $/.test(antes) || /(neg(o|ando|aron|ar)|niega|niegan|descart[a-z]*|rechaz[a-z]*|desmint[a-z]*|desmient[a-z]*)( [a-z]+){0,3} $/.test(antes) || /(no (se sabe|esta probad|prueba|puedo|queda claro)|falta (saber|probar)|podria|habria|quizas|tal vez|sospecho|sospecha|si |creo que)[^.]*$/.test(antes)) continue;
    const w = m[1].toLowerCase(), esta = clase === 'culpa' && w.includes(' ') ? hay.includes(plano(w)) : hay.includes(raizDe(w)); if (!esta && !v.some(x => raizDe(x) === raizDe(w))) v.push(w);
    }
    if (!v.length) continue; const peso = w => (clase === 'culpa' ? (DURA.test(plano(w)) ? 0 : 1) : clase === 'causa' && /^inyect/.test(w) ? 1 : 0); v.sort((a, b) => peso(a) - peso(b)); out.push({ clase, palabra: v[0], ...(clase === 'culpa' && v[1] ? { otra: v[1] } : {}) });
  }
  return out;
}
const PREGUNTA = { causa: '¿Qué pieza muestra que una cosa llevó a la otra? Que pasen cerca no lo prueba.', culpa: 'Es una acusación: si es tu sospecha, dilo así, o busca la pieza que la pruebe.', interes: '¿Qué pieza muestra quién ganó y cuánto?', absoluto: '¿Alcanzan tus piezas para decirlo con tanta seguridad?' };
const deExceso = (x, que = 'piezas') => `Escribiste «${x.palabra}»${x.otra ? ` y «${x.otra}»` : ''}, y ninguna de tus ${que} lo dice. ${PREGUNTA[x.clase]}`.replace('ninguna de tus hechos', 'ninguno de tus hechos');

/* ---------- «falta un dato» que ya está ---------- */
const FALTA = /(?<!\p{L})(falta\p{L}*|no (?:hay|se (?:presenta|indica|menciona|incluye|sabe|entrega|muestra|especifica|precisa|detalla|aclara|establece)n?|incluyes?|tienes|consta|existe|aparecen?|cuentas?)|sin (?:datos?|informaci[óo]n|evidencia|mediciones|cifras)|ausencia de|carece)(?!\p{L})/iu;
const PIDE = /(?<!\p{L})(solicit\p{L}*|pid[ea]\p{L}*|pedir|busc\p{L}*|consegu\p{L}*|revis\p{L}*|obt[eé]n\p{L}*|consult\p{L}*|averigu\p{L}*)(?!\p{L})/iu;
const OTRA_COSA = /antes y despu[ée]s|(periodo|per[íi]odo|datos?|mediciones|monitoreos?) (previo|anterior)|previos? y posteriores?|independiente|a lo largo|en el tiempo|otro (estudio|laboratorio)|segund[oa] (estudio|medici)|evoluci[óo]n|hist[óo]ric|actualiz|m[áa]s reciente|otras? (?:\p{L}+ )?(fuentes?|empresas?|causas?|actividad)/iu;
const ASUNTOS = [
  [/(calidad del agua|nivel(es)? de|metales|qu[íi]mic|t[óo]xic|contaminantes?|medici[oó]n|mediciones|muestras?|concentraci[óo]n|monitoreo)/iu, /\d+(?:,\d+)? veces (?:sobre|por sobre|el|la|m[áa]s)|sobre (?:el|la) (?:l[íi]mite|norma)|mg\/l|(?:detect|midi|registr)\p{L}* (?:\p{L}+ ){0,3}(?:manganeso|ars[ée]nico|cobre|plomo|mercurio|sulfato|metales)/iu, 'una medición'],
  [/cu[áa]nt[oa]s campamentos|n[úu]mero de campamentos|cantidad de campamentos/iu, /\d[\d.]* campamentos/iu, 'cuántos campamentos hay'],
  [/(c[óo]mo votaron|acta de votaci[óo]n|resultado de la votaci[óo]n|votos? (?:a favor|en contra))/iu, /\d+ (?:votos )?a favor|\d+ en contra|votaron en contra/iu, 'la votación'],
  [/(montos?|cu[áa]nto (?:se )?(?:pag|gast)|a qui[ée]n(?:es)? (?:se )?(?:le )?pag)/iu, /\$ ?\d|\d[\d.]* millones/iu, 'montos']
];
// «No se menciona el número exacto de campamentos que están siendo titulados», y una pieza dice «cuatro campamentos».
const CUANTO = /(?:n[úu]mero|cantidad|cifra|total)(?: (?:exact[oa]|complet[oa]|precis[oa]|total))? de (\p{L}{5,})|cu[áa]nt[oa]s (\p{L}{5,})/iu, UN_NUMERO = '(?:\\d[\\d.]*|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte)';
function numeroQueEsta(t, piezas) {
  const m = t.match(CUANTO); if (!m || /(?<!\p{L})(actual|vigentes?|en total|hoy|existiendo|existen|quedan|hay|en (?:el|todo el) pa[íi]s|en chile)(?!\p{L})/iu.test(t)) return null; const w = plano(m[1] || m[2]).slice(0, 7);
  return piezas.find(p => new RegExp('(?<![\\p{L}\\d])' + UN_NUMERO + ' (?:\\p{L}+ )?' + w, 'iu').test(plano(textoDe(p)))) || null;
}
// «No se especifica el número total de familias que recibirán títulos», y una pieza dice «255 firmas, de un total de 1.008 documentos, que benefician a familias».
const PIDE_TOTAL = /(?<!\p{L})(n[úu]mero|cantidad|cifra|total|cu[áa]nt[oa]s|magnitud)(?!\p{L})/iu, RUIDO = /^(numero|cantidad|cifra|total|cuant|especif|indica|menciona|exact|hecho|recib|segun|sobre|datos?|falta|actual|sabe)/;
function totalQueEsta(t, piezas) {
  if (!PIDE_TOTAL.test(t) || /antes y despu[ée]s|(?<!\p{L})(actual|vigentes?|hoy|existiendo|existen|quedan)(?!\p{L})/iu.test(t)) return null; const w = [...new Set((plano(t).match(/[a-zñ]{5,}/g) || []).filter(x => !RUIDO.test(x)).map(x => x.slice(0, 6)))]; if (w.length < 2) return null;
  return piezas.find(p => frases(textoDe(p)).some(f => { const g = plano(f), v = w.filter(x => g.includes(x)).length; return v >= 1 && /(?<![\d.,])(?!(?:19|20)\d\d(?!\d))(?:\d{1,3}(?:\.\d{3})+|\d{2,})(?![\d%])/.test(g) && /(total|cantidad|suma|en todo)/.test(g); }) && w.filter(x => plano(textoDe(p)).includes(x)).length >= 2) || null;
}
// Devuelve la pieza que ya trae lo que la frase dice que falta, o null.
function yaEsta(t, piezas) {
  // «No hay datos posteriores a 2024», y hay piezas de 2025 y 2026.
  const post = t.match(/(?:no hay|sin|faltan?|ausencia de)[^.]{0,60}? (?:posterior(?:es)? a|despu[ée]s de|desde) ((?:19|20)\d\d)/iu); if (post) { const e = piezas.find(p => +String(p.ini || p.fecha || '').slice(0, 4) > +post[1]); if (e) return e; }
  if (!FALTA.test(t) && !PIDE.test(t)) return null; if (OTRA_COSA.test(t)) return null; const nu = numeroQueEsta(t, piezas) || totalQueEsta(t, piezas); if (nu) return nu;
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
/* ---------- redacción ---------- */
// «Del junio de 2025» no se dice.
const redaccion = t => String(t || '').replace(new RegExp('(?<!\\p{L})del (' + MES + ')(?= (?:de(?:l)? )?(?:19|20)\\d\\d)', 'giu'), 'de $1');
// Una duda que la fuente no tiene también es un error: «un proyecto que presuntamente estabilizaría la tarifa».
const DUDOSA = /(?<!\p{L})(presunt\p{L}*|supuest\p{L}*|aparentemente|al parecer|habr[íi]an? \p{L}+[aio]do)/iu;
const dudaDeMas = (t, base) => DUDOSA.test(t) && !/presunt|supuest|aparent|al parecer|habr[íi]a|podr[íi]a|posible|eventual|sospech|preliminar|susceptible|denunci|acus|querell|investig/iu.test(base);
// Un título que el buscador cortó con «…» se cierra en una idea completa, o no se usa.
const COLGADA = /[\s,;:]+(?:que|de|del|la|el|los|las|un|una|y|o|a|al|en|con|por|para|su|sus|se|como|sobre|decidan|considerando|respecto|entre|ya|es|son|es decir|as[ií]|tres|dos|clientes de)$/iu;
function entera(t) {
  t = String(t || '').trim(); if (!/…$/.test(t)) return t; t = t.replace(/\s*…$/, ''); const f = t.split(/(?<=[.!?])\s+(?=\p{Lu})/u); if (f.length > 1 && f.slice(0, -1).join(' ').length > 50) return f.slice(0, -1).join(' ');
  // «SOBRE LA DIFERENCIA DE PRECIOS… Los laboratorios cuentan…»: el título termina donde terminan las mayúsculas.
  const may = t.match(/^(?:[^\p{Ll}\s]+\s+){5,}(?=\p{Lu}?\p{Ll})/u); if (may) return may[0].trim();
  const c = Math.max(t.lastIndexOf(','), t.lastIndexOf(';'), t.lastIndexOf(' que ')); if (c > 60) t = t.slice(0, c); for (let i = 0; i < 6 && COLGADA.test(t); i++) t = t.replace(COLGADA, ''); return t.replace(/[\s,;:]+$/, '');
}

/* ---------- menos jóvenes con trabajo no es menos cesantía ---------- */
const BAJA = '(?:baj\\p{L}*|dismin\\p{L}*|reduc\\p{L}*|ca[ií]\\p{L}*|cae\\p{L}*|descen\\p{L}*|menor)', PARO = '(?:cesant[ií]a|desempleo|desocupaci[oó]n)', OCUPA = '(?:poblaci[oó]n ocupada|ocupad[oa]s|ocupaci[oó]n|empleo)';
const PARO_BAJA = new RegExp(`(?<!\\p{L})(?:${PARO}[^.;]{0,70}?(?<!\\p{L})${BAJA}|${BAJA}[^.;]{0,25}?(?<!\\p{L})${PARO})(?!\\p{L})`, 'iu'), OCUPA_BAJA = new RegExp(`(?<!\\p{L})(?:${OCUPA}[^.;]{0,160}?(?:${BAJA}|\\(?-\\d)|${BAJA}[^.;]{0,40}?(?<!\\p{L})${OCUPA})`, 'iu');
// Devuelve el aviso, o '' si no hay confusión. El 29 de diciembre de 2026 una persona simulada leyó «ocupados: -6,2 %» como una mejora, y Clío no dijo nada.
function alReves(texto, piezas = []) {
  const t = String(texto || ''), hay = piezas.map(textoDe).join(' . '); const m = t.match(PARO_BAJA); if (!m || /(?<!\p{L})(sub|aument|crec|alza|elev)/iu.test(m[0]) || !OCUPA_BAJA.test(t + ' . ' + hay)) return ''; if (frases(hay).some(f => PARO_BAJA.test(f))) return '';
  return 'Ojo: que baje la población ocupada significa que hay menos personas con trabajo. Eso no muestra que baje la cesantía; suele indicar lo contrario. Para saberlo, mira la tasa de desocupación.';
}
/* ---------- «ambos hechos hablan de X»: X tiene que estar en los dos ---------- */
function compartido(t, textos) {
  const m = String(t || '').match(/(?<!\p{L})(?:amb[oa]s|(?:l[oa]s )?(?:dos|tres|cuatro|varios|varias)|tod[oa]s)(?: (?:l[oa]s )?(?:hechos|noticias|piezas|documentos|textos|fuentes))?[^.;]{0,20}? (?:se refieren?|hablan?|tratan?|mencionan?|abordan?|coinciden?|se[ñn]alan?|describen?)(?: (?:a|de|sobre|en))? (.+)/iu); if (!m) return true;
  const raiz = x => (plano(x).match(/[a-zñ]{5,}/g) || []).filter(w => !/^(hecho|sobre|percep|afect|public|chile|hospit|atenc|relac|situa|tema|probl)/.test(w)).map(w => w.slice(0, 6)), partes = m[1].split(/ y (?:a |de |en |que |sobre )?|, /).map(raiz).filter(w => w.length);
  return partes.every(w => textos.every(x => { const p = plano(x); return w.some(r => p.includes(r)); }));
}
/* ---------- qué parte de lo que dice la persona no tiene ningún hecho detrás ---------- */
const NO_DICE = /^(chile\p{L}*|sobre|entre|desde|hasta|donde|cuando|mientras|aunque|porque|embargo|tambi[ée]n|adem[áa]s|seg[úu]n|muestran?|datos?|siguen?|est[áa]n?|tienen?|hacen?|puede\p{L}*|debe\p{L}*|todos?|todas?|otros?|otras?|mejor\p{L}*|condicion\p{L}*|especial\p{L}*|nivel\p{L}*|significativ\p{L}*|parte|casos?|hechos?|noticias?|personas?|mayor\p{L}*|fecha|a[ñn]os?|bajo|afectando|existiendo|implementando|avanza\p{L}*)$/iu;
// «Juvenil» y «jóvenes» son lo mismo: el 29 de diciembre de 2026 Clío dijo que ningún hecho mencionaba «juvenil», y uno hablaba de los jóvenes.
const IGUALES = [['juven', 'joven'], ['cesan', 'desem', 'desoc'], ['escol', 'coleg', 'estud'], ['medic', 'farma', 'remed'], ['habit', 'vivie', 'campa'], ['hospi', 'clini'], ['lluvi', 'tempo'], ['desas', 'natur'], ['compr', 'adqui'], ['conta', 'polut'], ['multa', 'sanci'], ['despi', 'desvi']];
const conIguales = r => (IGUALES.find(g => g.includes(r)) || [r]);
function sinRespaldo(texto, piezas) {
  // Lo que la propia persona dice que falta no es algo que afirme.
  texto = frases(texto).filter(f => !/(?<!\p{L})(faltan?|no (?:se )?(?:sab|conoc|hay|tengo)\p{L}*|desconoc\p{L}*|se necesita\p{L}*)(?!\p{L})/iu.test(f)).join(' ');
  // Solo cosas (nombres), no verbos ni palabras de relleno: «ninguna pieza menciona "combinar"» no le sirve a nadie.
  const VERBO = /(?:[óé]|aron|ieron|[aá]ndo|iendo|ad[oa]|id[oa]|ar|er|ir|[bcdglnrstv]an|[bcdglnrstv]en|mente)$/iu, VAGA = /^(informaci|acceso|largas?|p[úu]blic|respuesta|instituci|fuente|conclu|hip[óo]te|problema|situaci|proceso|cantidad|general|importan|respect|grandes?|autoridad|empresa|industria|tratamient|especializ|crisis|urgencia|provoca|medidas?|amenaza|largo|plata|liger|leve|persist|constan|contin|tendenc|necesi|neces|efectiv|requier|investig|respuesta|sector|ejemplo|vulnerab|complej)/iu;
  const hay = plano(piezas.map(p => textoDe(p) + ' ' + (p.fuente || p.medio || '')).join(' ')), v = new Set(); return (String(texto || '').match(/\p{L}{6,}/gu) || []).filter(w => { const r = plano(w).slice(0, 5); if (NO_DICE.test(w) || VERBO.test(w) || VAGA.test(w) || /^\p{Lu}/u.test(w) || v.has(r) || conIguales(r).some(x => hay.includes(x))) return false; v.add(r); return true; }).slice(0, 3).map(w => w.toLowerCase());
}
/* ---------- cargos: una persona real tiene el cargo que dice la pieza, o ninguno ---------- */
// «Santiago Claude (Subsecretaría de Evaluación Social)» salió como «Santiago Claude, subsecretario de Evaluación Social». Trabajar en un lugar no es dirigirlo.
const CARGO = '(?:ex ?)?(?:subsecretari[oa]|ministr[oa]|directora?|superintendent[ea]|seremi|alcald(?:e|esa)|diputad[oa]|senadora?|gerent[ea]|president[ea]|jef[ea]|fiscal|contralora?|asesora?|concejala?|gobernadora?|intendent[ea]|embajadora?)', PERSONA = '\\p{Lu}\\p{Ll}+(?: (?:de |del |la |los )?\\p{Lu}\\p{Ll}+)+';
const TRAS = new RegExp(`(${PERSONA}),? (?:(?:quien|que) es |entonces |actual |el |la )*(${CARGO})(?!\\p{L})((?: (?:de |del |de la |y |en )*\\p{Lu}[\\p{L}]+)*)`, 'gu'), ANTES = new RegExp(`(?<!\\p{L})(${CARGO}) (${PERSONA})`, 'gu');
const tieneCargo = (cargo, base) => new RegExp('(?<!\\p{L})' + cargo.replace(/^ex ?/i, '').slice(0, -1) + '[aoe]?(?!\\p{L})', 'iu').test(String(base).replace(/[íÍ]/g, 'ï'));
const conLa = o => (/^(ministerio|servicio|instituto|consejo|senado|gobierno|hospital|tribunal)/i.test(o) ? 'del ' : 'de la ') + o;
function cargosBien(t, base) {
  return String(t).replace(TRAS, (todo, nombre, cargo, resto) => { if (tieneCargo(cargo, base)) return todo; const o = String(base).match(new RegExp(nombre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\(([^()]{4,90})')); return o ? `${nombre}, ${conLa(o[1].trim())}` : nombre; });
}
const cargoAjeno = (t, base) => [...String(t).matchAll(TRAS)].some(m => !tieneCargo(m[2], base)) || [...String(t).matchAll(ANTES)].some(m => !tieneCargo(m[1], base));
/* ---------- la fecha de lo que pasó no es la fecha del documento ---------- */
// «Según un documento oficial de la SMA del 27 de noviembre, la empresa comenzó…»: ese día comenzó la descarga. El documento es posterior.
function documentoBien(t, piezas) {
  const D = '(\\d{1,2} de (?:' + MES + ')(?: de(?:l)? (?:19|20)\\d\\d)?)', pub = new Set(piezas.filter(e => e.publicada || /registro/.test(e.clase || '')).map(e => larga(e.ini))); if (!piezas.some(e => !e.publicada && !e.anio && !/registro/.test(e.clase || ''))) return t;
  return t.replace(new RegExp(`((?:un|una|el|la) (?:documento|publicaci[óo]n|informe|comunicado|texto|nota)(?: oficial)?[^,.;]{0,90}?) del ${D}(,|(?=[.;)]|$))`, 'giu'), (m, a, f, z) => (pub.has(f.replace(/ de(?:l)? (?:19|20)\d\d$/, '').toLowerCase()) ? m : z === ',' ? `${a}, el ${f}` : a));
}
/* ---------- las uniones del puzzle ---------- */
// La persona elige «Después», «Al mismo tiempo», «Pero» o «Por eso» entre una pieza y otra. El texto tiene que respetarlo, y nunca afirmar una causa.
const UNION = { pero: /(?<!\p{L})(pero|sin embargo|en cambio|aunque|no obstante|a pesar|mientras que|por otro lado|en contraste)(?!\p{L})/iu, ala: /(?<!\p{L})(al mismo tiempo|mism[oa]s? (?:d[ií]as?|semanas?|mes|meses|[ée]poca|fechas?)|mientras|en paralelo|simult[áa]ne\p{L}*|a la vez|coincid\p{L}*)(?!\p{L})/iu };
const CAUSA = /(?<!\p{L})(por eso|por (?:lo|esto) tanto|por lo tanto|como (?:consecuencia|resultado)|en consecuencia|debido a|a ra[ií]z de|a causa de|gracias a (?:esto|ello)|lo que (?:provoc|caus|gener|llev)\p{L}*)(?!\p{L})/iu;
const minuscula = t => (/^(El|La|Los|Las|En|Seg[úu]n|Una?|Con|Est[eao]s?|Es[ea]s?|Por|De|Durante|Entre|Desde|Dos|Tres|Cuatro|Cinco)(?!\p{L})/u.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
const cercanas = (a, b) => { const d = (x, y) => (Date.parse(x) - Date.parse(y)) / 864e5; return d(b.ini, a.fin || a.ini) <= 45 && d(a.ini, b.fin || b.ini) <= 45; };
const mayuscula = t => t.replace(/^\p{Ll}/u, l => l.toUpperCase());
// Las marcas con que se le explica a la IA cómo unió la persona no son parte del texto: el 29 de diciembre de 2026 salió «(por eso)» en medio de un párrafo.
const sinMarcas = t => String(t || '').replace(/\s*[([]\s*(?:unid[oa] [^)\]]*|por eso|al mismo tiempo|pero|despu[ée]s)\s*[)\]]\s*/giu, ' ').replace(/\s+([.,;])/g, '$1').trim();
function unir(parrafos, hilo) {
  const pos = i => hilo.findIndex(e => e.id === i), por = Object.fromEntries(hilo.map(e => [e.id, e])), l = parrafos.slice().sort((a, b) => Math.min(...a.piezas.map(pos)) - Math.min(...b.piezas.map(pos)));
  return l.map((p, k) => {
    const i = Math.min(...p.piezas.map(pos)), e = hilo[i]; if (!k || !e || !i) return p; const t = p.texto;
    // Una fila de párrafos que parten con «Después»: la fecha ya lo dice.
    if (/^despu[ée]s, /iu.test(t) && /(?:19|20)\d\d/.test(t)) return { ...p, texto: mayuscula(t.replace(/^despu[ée]s, /iu, '')) };
    // Con meses de distancia no es «al mismo tiempo», aunque la persona haya tocado ese botón: la pantalla ya se lo avisa.
    if (/^al mismo tiempo,? /iu.test(t) && !cercanas(hilo[i - 1], e)) return { ...p, texto: mayuscula(t.replace(/^al mismo tiempo,? /iu, '')) };
    if (e.une === 'pero' && !UNION.pero.test(t)) return { ...p, texto: 'Sin embargo, ' + minuscula(t) };
    if (e.une === 'al mismo tiempo' && !UNION.ala.test(t) && cercanas(hilo[i - 1], e)) return { ...p, texto: 'Al mismo tiempo, ' + minuscula(t) };
    return p;
  });
}
/* ---------- textos enteros ---------- */
// El 29 de diciembre de 2026 una conclusión terminó en «la crisis ambiental comple»: se cortaba a las 400 letras. Ahora termina en la última frase completa, o no se usa.
function cabal(t, n) { t = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; const m = [...t.slice(0, n).matchAll(/[.!?](?=\s|$)/g)].pop(); return m && m.index > 30 ? t.slice(0, m.index + 1) : ''; }
/* ---------- de una pieza que solo trae el año no se inventa el día ---------- */
function soloAnio(t, piezas) {
  piezas.filter(e => e.anio && !piezas.some(x => !x.anio && x.ini === e.ini.slice(0, 4) + '-01-01')).forEach(e => { const a = e.ini.slice(0, 4), d = '1[°º]? de enero de(?:l)? (?:a[ñn]o )?' + a; t = t.replace(new RegExp('(?<!\\p{L})(del|el|al) ' + d + '(?!\\d)', 'giu'), (m, p) => (/^del$/i.test(p) ? 'de ' : /^E/.test(p) ? 'En ' : 'en ') + a).replace(new RegExp('(?<!\\d)' + d + '(?!\\d)', 'giu'), a); }); return t;
}
/* ---------- un documento oficial o un estudio no es «una noticia» ---------- */
const noticiaBien = (t, piezas) => (piezas.length && piezas.every(e => /oficial|registro|estudio/.test(e.clase || '')) ? t.replace(/(?<!\p{L})(una) noticia(?! (?:de|publicada en|en) (?:prensa|\p{Ll}+\.(?:cl|com)))/giu, '$1 publicación') : t);
/* ---------- decir que no se sabe de dónde viene algo que varias piezas nombran ---------- */
function niegaLoNombrado(t, piezas) {
  return String(t || '').split(/(?<=[.;!?])\s+|,? (?:pero|aunque) /).some(f => /(?<!\p{L})(?:no se (?:indica|confirma|menciona|sabe|especifica|precisa|aclara|establece|detalla|demuestra|prueba|muestra|acredita|presenta evidencia|dispone de|cuenta con|tiene evidencia)\p{L}*|no (?:hay|existen?|tienes|demuestran?|prueban?|confirman?|muestran?|consta)(?!\p{L})|sin (?:especificar|indicar|precisar|aclarar|detallar)|falta (?:indicar|especificar|aclarar))/iu.test(f) && /(?<!\p{L})(fuente|origen|prov(?:en|ien)\p{L}*|viene de|v[ií]ncul\p{L}*|relaci[oó]n\p{L}*|conexi[oó]n|responsab\p{L}*)(?!\p{L})/iu.test(f) && (f.match(/\p{Lu}\p{Ll}+(?: \p{Lu}\p{Ll}+)+/gu) || []).some(n => piezas.filter(p => textoDe(p).includes(n)).length > 1));
}
/* ---------- lo que el texto agrega sin que la pieza lo diga ---------- */
// «El director de Junaeb, integrante de la comisión que lo investiga» y «según indicó el general de la ENAP»: ninguna pieza lo decía (29 de diciembre de 2026).
const PAPEL = '(?:integrante|miembro|vocer[oa]|representante|due[ñn][oa]|fundador|fundadora|testigo|abogad[oa]|soci[oa]|funcionari[oa]|expert[oa]|autor|autora|responsable|encargad[oa]|parte)', INDICA = '(?:indic[óo]|se[ñn]al[óo]|inform[óo]|explic[óo]|dijo|afirm[óo]|sostuvo|declar[óo]|asegur[óo]|coment[óo]|advirti[óo])';
const HABLA_BASE = /(?<!\p{L})(indic|se[ñn]al|inform[óo]|informan|explic|dij|dice|afirm|sost|declar|asegur|coment|advirt|critic|respond|recalc|plante|expres|manifest|:\s*[«"“])/iu;
// «En el mismo año», sin que el párrafo haya dicho cuál: se pone el año.
const conAnio = (t, anio) => { const i = String(t).search(/(?<!\p{L})en (?:el|ese) mismo a[ñn]o(?!\p{L})/iu); return i < 0 || !/^(19|20)\d\d$/.test(anio) || /(19|20)\d\d/.test(t.slice(0, i)) ? t : t.replace(/(?<!\p{L})(e)n (?:el|ese) mismo a[ñn]o(?!\p{L})/iu, (m, e) => e + 'n ' + anio); };
function sinAgregados(t, base, medios = '') {
  const b = plano(base), m = plano(medios);
  t = String(t).replace(new RegExp(`, (${PAPEL}) (?:de|del|en) [^,.;]{3,110}(,|(?=[.;]))`, 'giu'), (todo, p, fin) => (b.includes(plano(p).slice(0, 6)) ? todo : ''));
  if (!HABLA_BASE.test(base)) t = t.replace(new RegExp(`,? seg[úu]n (?:lo )?${INDICA} ([^,.;]{3,90})(?=[,.;]|$)`, 'giu'), (todo, q) => ((plano(q).match(/[a-zñ]{5,}/g) || []).some(w => m.includes(w.slice(0, 6))) ? todo : ''));
  // «Dirección de Presupuestos del Ministerio de Educación»: la pieza no nombra ese ministerio, así que esa parte sobra.
  t = t.replace(/(?<=\p{L}) del (Ministerio de(?:l| la)? (\p{Lu}\p{L}+)(?: (?:y|e) \p{Lu}\p{L}+)?)/gu, (todo, q, w) => (b.includes(plano(w)) ? todo : ''));
  return t.replace(new RegExp('(?<!\\p{L})(p)asado el (?=\\d{1,2} de (?:' + MES + '))', 'giu'), 'el ').replace(/,\s*,/g, ',').replace(/ {2,}/g, ' ').trim();
}
const agrega = (t, base, medios) => sinAgregados(t, base, medios) !== String(t).replace(/ {2,}/g, ' ').trim();
/* ---------- lo que quedó fuera y pesa ---------- */
// Teresa armó seis piezas sobre ENAP y dejó fuera los cargos gravísimos de la Superintendencia. Clío no le dijo nada.
const PESA = /(?<!\p{L})(formul\p{L}* (?:\p{L}+ ){0,2}cargos|sanci[oó]n\p{L}*|mult(?:a|as|[oó]|aron)|clausur\p{L}*|paraliz\p{L}*|conden[oó]\p{L}*|formaliz\p{L}*)(?!\p{L})/iu, COMUN = /^(chile|santiago|ministerio|superintendencia|camara|senado|medio|ambiente|gobierno|estado|universidad|direccion|registro|comision|nacional|publico|publica|salud|documento|segun|noticia|estudio|desde|sobre|region|regional|congreso|programa|servicio|sistema|central|general|diputad\p{L}*|sma|uta|utm)$/u;
const actores = t => [...new Set((String(t).match(/(?<![.«"“]\s?)(?:\p{Lu}{3,}|\p{Lu}\p{Ll}{3,})(?!\p{L})/gu) || []).map(plano).filter(w => !COMUN.test(w)))];
function fueraQuePesa(hilo, fuera, veo = '') {
  const n = {}; hilo.forEach(e => actores(textoDe(e)).forEach(w => { n[w] = (n[w] || 0) + 1; })); const mios = Object.keys(n).filter(w => n[w] > 1), v = plano(veo + ' ' + hilo.map(textoDe).join(' '));
  return fuera.filter(e => /oficial|registro/.test(e.clase || '') && !/reuni[oó]/i.test(e.que || '') && PESA.test(textoDe(e)) && mios.some(w => plano(textoDe(e)).includes(w))).filter(e => { const p = plano(textoDe(e).match(PESA)[0]).split(' ').pop().slice(0, 5); return !hilo.some(h => plano(textoDe(h)).includes(p)); }).sort((a, b) => String(b.ini).localeCompare(String(a.ini)))[0] || null;
}
/* ---------- una frase para redes tiene que contar algo ---------- */
// «Medidas Quintero, Puchuncaví y Concón» es un título de carpeta, no una frase.
const cuentaAlgo = t => (String(t).replace(/^[¿¡«"“]*\p{Lu}\p{Ll}+/u, w => w.toLowerCase()).match(/(?<!\p{L})\p{Ll}{4,}(?!\p{L})/gu) || []).filter(w => !/^(sobre|para|entre|desde|hasta|este|esta|como)$/.test(w)).length > 2;
const y = l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' ni ' + l[l.length - 1]);
// Si la investigación viene en portugués, entra y sale por el puente.
const { revisa } = require('./puente');
module.exports = { conAnio, sinAgregados, agrega: revisa(agrega), fueraQuePesa, cuentaAlgo: revisa(cuentaAlgo), PESA, cargosBien, cargoAjeno: revisa(cargoAjeno), documentoBien, sinMarcas, alReves: revisa(alReves), compartido, UNION, CAUSA, unir, cercanas, cabal, soloAnio, noticiaBien, niegaLoNombrado: revisa(niegaLoNombrado), redaccion, dudaDeMas: revisa(dudaDeMas), entera, sinRespaldo: revisa(sinRespaldo), ni: y, excesos: revisa(excesos), deExceso: revisa(deExceso), yaEsta, fechasBien, leyAjena: revisa(leyAjena), frases };

/* Clío · Fidelidad y potencia: reglas sin IA para que una frase corta siga siendo cierta (30 de diciembre de 2026)
   Una frase para redes decía «la diputada regularizó su deuda», y la noticia decía que ella «aseguró» haberlo hecho. Al acortar se pierde
   quién lo dice, quién hizo y quién recibió, y dónde pasó. Aquí se revisa eso, y además se reconoce qué pieza trae el dato más potente. */
'use strict';
const plano = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const VACIAS = /^(para|pero|como|este|esta|estos|estas|sobre|entre|desde|hasta|segun|porque|tambien|donde|cuando|todo|toda|todos|todas|mismo|misma|haber|habia|fueron|sido|tras|ante|sera|seria|esta|estan|tiene|tienen|cada|solo|mas|menos|luego|chile)$/;
const pal = t => [...new Set((plano(t).match(/[a-zñ]{4,}/g) || []).filter(w => !VACIAS.test(w)).map(w => w.slice(0, 5)))];
const oraciones = t => String(t || '').split(/(?<=[.;!?»])\s+|\s#+\s|\n| \. /).map(x => x.trim()).filter(x => x.length > 14);
/* ---------- quién lo dice ---------- */
// Cuando la pieza cuenta algo como dicho, denunciado, posible o por hacer, la frase no puede darlo por hecho.
const VOZ = /(?<!\p{L})(asegur(?:a|an|[óo]|aron|ando)|afirm(?:a|an|[óo]|aron|ando)|sostien\p{L}*|sostuv\p{L}*|aleg(?:a|an|[óo]|aron)|acus(?:a|an|[óo]|aron|ado|ada)|denunci(?:a|an|[óo]|aron|as|ado|ada)|atribuy\p{L}*|atribui\p{L}*|habr[íi]an?|presunt\p{L}*|supuest\p{L}*|promet\p{L}*|posibles?|podr[íi]an?|propon\p{L}*|propuso|propuesta|pretend\p{L}*|busca|buscan|buscar[áa]n?|busc[óo]|eval[úu]an?|estudian?(?= (?:limitar|cobrar|aplicar|reducir|eliminar))|advirti\p{L}*|advierte\p{L}*|calific\p{L}*|critic\p{L}*|apelar[áa]|seg[úu]n (?:explic|dij|asegur|afirm|denunci)\p{L}*|se investiga|investigan?|apunta a|sospech\p{L}*|en riesgo de|riesgo de)(?!\p{L})/iu;
const TAMBIEN_VOZ = /(?<!\p{L})(dice|dijo|declar\p{L}*|seg[úu]n|se[ñn]al\p{L}*|plante\p{L}*|quiere|anunci\p{L}*|pide|pidi[óo]|exig\p{L}*|teme\p{L}*|alert\p{L}*|debat\p{L}*|(?:una|la|su) denuncia|querell\p{L}*|proyecto|plan de|ser[áa]n?|¿)(?!\p{L})|\?/iu;
function pierdeVoz(t, base) {
  t = String(t).replace(/(?<!\p{L})seg[úu]n (?:una? |la |el )?(?:noticia|publicaci[óo]n|documento|registro|nota|informe|[\w.-]+\.(?:cl|com))[^,.;]*/giu, '');   // «según latercera.com» dice de dónde salió, no quién lo asegura
  if (VOZ.test(t) || TAMBIEN_VOZ.test(t) || /(?<!\p{L})(reconoc|admiti|admite)\p{L}*/iu.test(t)) return ''; const T = pal(t); if (T.length < 2) return ''; let con = '', suelta = false;
  for (const o of oraciones(base)) { const P = pal(o), n = T.filter(w => P.includes(w)).length; if (n < 2 || n / T.length < .5) continue; const v = o.match(VOZ), tras = v ? pal(o.slice(v.index + v[0].length).split(/\s+/).slice(0, 4).join(' ')) : [];
    // «Buscará revertir el fallo que acogió el recurso»: el fallo sí ocurrió. Y «posible vínculo» no pone en duda a los animales muertos.
    const firme = v && ((plano(t).match(/[a-zñ]+(?:o|aron|ieron)(?![a-zñ])/g) || []).some(w => new RegExp('(?:que|quien) (?:se |lo |la )?' + w + '(?![a-zñ])').test(plano(o))) || /^(posible|presunt|supuest)/i.test(v[0]) && !tras.some(w => T.includes(w)));
    if (v && !firme) con = con || v[0]; else if (n / T.length >= .75) suelta = true; }
  return con && !suelta ? con.toLowerCase() : '';
}
/* ---------- quién lo hizo y quién lo recibió ---------- */
const HACER = '(?:ofici|pid|pedi|solicit|exig|orden|notific|mult|sancion|demand|denunci|acus|querell|investig|critic|formaliz|conden|despid|despidi|cit|fiscaliz|requir|requier|emplaz)\\p{L}*', DET = '(?:l[oa]s? |el |un[oa]?s? |su |sus )?';
const A_QUIEN = new RegExp(`(?<!\\p{L})${HACER}(?: (?:cargos|una demanda|una querella|medidas(?: urgentes)?|una multa|un oficio))?(?: \\p{L}+){0,2}? (?:contra|a|al) ${DET}((?:\\p{L}{4,})(?: \\p{L}{4,}){0,2})`, 'giu');
const PASIVA = /(?<!\p{L})(fue(?:ron)?|ha(?:n)? sido|es|son|ser[áa]n?|recibi\p{L}*|enfrent\p{L}*|objeto de)(?!\p{L})/iu;
// «Oficiar a la Gobernación» y la persona escribe «la Gobernación solicitó»: la dio vuelta. Devuelve quién quedó cambiado de lugar.
function alReves(frase, base) {
  const f = plano(frase), m = f.match(new RegExp('(?<![a-zñ])(?<!(?:la|una|las|de|sin|su|cada) )' + HACER.replace(/\\p\{L\}/g, '[a-zñ]'), '')); if (!m || PASIVA.test(frase.slice(0, m.index + m[0].length))) return '';
  const antes = f.slice(0, m.index), quien = new Set(); for (const x of String(base).matchAll(A_QUIEN)) (plano(x[1]).match(/[a-zñ]{4,}/g) || []).slice(0, 2).filter(w => !VACIAS.test(w)).forEach(w => quien.add(w));
  for (const w of quien) { const r = new RegExp('(?<![a-zñ])' + w.slice(0, 7)); if (!r.test(antes) || /(?<![a-zñ])(?:a|al|contra)(?: la| el| los| las)? $/.test(antes.slice(0, antes.search(r)))) continue;
    // Si en la pieza también aparece haciendo algo, no se puede saber: no se avisa.
    const hace = new RegExp('(?<!(?:a|al|contra|a la|a el|a los|a las|contra la|contra el) )(?<![a-zñ])' + w.slice(0, 7) + '[a-zñ]*(?: [a-zñ]+){0,4} ' + HACER.replace(/\\p\{L\}/g, '[a-zñ]')); if (!hace.test(plano(base))) return w; }
  return '';
}
// La misma acción con otro protagonista: «el Gobierno retiró» y la persona escribe «el Congreso retiró».
const QUIEN = /(?<![a-zñ])(gobierno|congreso|camara|senado|contraloria|tesoreria|corte|tribunal|municipio|municipalidad|ministerio|ministra|ministro|fiscalia|superintendencia|sma|empresa|empresas|vecinos|sindicatos?|gremios?|pescadores|trabajadores|profesores|estudiantes|damnificados|presidente|alcalde|alcaldesa|diputados|diputadas|senadores|comision|universidad|policia|carabineros|pdi|consejo|hospital|minera)(?![a-zñ])/g, NOVERBO = /^(desde|entre|sobre|hasta|segun|contra|para|como|nueva?|proyecto|ley|una?|unos?)$/;
function otroActor(frase, base) {
  if (PASIVA.test(frase)) return ''; const f = plano(frase), quien = t => (t.match(QUIEN) || []).pop() || '', FW = f.match(/[a-zñ]+/g) || [];
  // «Contraloría detecta que Iquique pagó dos veces»: quien pagó fue Iquique, no la Contraloría.
  for (const m of String(base).matchAll(/(?<!\p{L})que (?:el |la |los |las )?(\p{Lu}\p{L}{3,})[^,.;]{0,30}? (\p{L}{4,}(?:[óo]|aron|ieron|a|an|e|en))(?!\p{L})/gu)) { const k = FW.findIndex((w, i) => i > 0 && i < 8 && w.slice(0, 4) === plano(m[2]).slice(0, 4)); if (k > 0 && quien(FW.slice(0, k).join(' ')) && !f.includes(plano(m[1]).slice(0, 6)) && !(/^(municip|alcald)/.test(quien(FW.slice(0, k).join(' '))))) return plano(m[1]); }
  for (const o of oraciones(base)) { const b = plano(o), BW = b.match(/[a-zñ]+/g) || []; for (let i = 1; i < Math.min(FW.length, 7); i++) { const v = FW[i]; if (v.length < 5 || NOVERBO.test(v) || !/(?:o|a|an|en|e|aron|ieron|ado|ido)$/.test(v)) continue; const k = BW.findIndex((w, n) => n > 0 && n < 8 && w.slice(0, 5) === v.slice(0, 5) && w.length < v.length + 4); if (k < 1) continue;
    const x = quien(FW.slice(0, i).join(' ')), y = quien(BW.slice(0, k).join(' ')); if (x && y && x !== y && !f.includes(y) && !(/^empres|miner/.test(x) && /^empres|miner/.test(y)) && !(/^municip|alcald/.test(x) && /^municip|alcald/.test(y)) && !(/^(sindicat|gremio|trabajad|profesor|pescador)/.test(x) && /^(sindicat|gremio|trabajad|profesor|pescador)/.test(y)) && !(/^sma|superin/.test(x) && /^sma|superin/.test(y)) && !(/^(gobierno|president|ministr|ministerio)/.test(x) && /^(gobierno|president|ministr|ministerio)/.test(y)) && !(/^(congreso|camara|senado|diputad|senador|comision)/.test(x) && /^(congreso|diputad|senador|comision)/.test(y))) return y; } }
  return '';
}
/* ---------- dónde ---------- */
const LUGAR = /,? en (?:la|el|esa|ese|esta|este|dicha|dicho) (zona|sector|comuna|regi[óo]n|lugar|localidad|[áa]rea|ciudad|provincia)(?= *(?:[.,;]|$|y (?!el |la |los |las )))/giu;
const lugarBien = (t, base) => { const b = plano(base); return String(t).replace(LUGAR, (m, w) => (b.includes(plano(w)) ? m : '')).replace(/ +([.,;])/g, '$1'); };
/* ---------- nombres: «Mas afirmó…» no dice quién es ---------- */
const CARGO = '(?:[Pp]residente|[Pp]residenta|[Bb]iministr[oa]|[Mm]inistr[oa]|[Ss]ubsecretari[oa]|[Dd]iputad[oa]|[Ss]enador|[Ss]enadora|[Aa]lcalde|[Aa]lcaldesa|[Ff]iscal(?: nacional)?|[Gg]erente(?: general)?|[Dd]irector|[Dd]irectora|[Gg]obernador|[Gg]obernadora|[Ss]uperintendente)(?: de(?:l| la| los)? [\\p{L} ]{3,40}?)?';
function nombreEntero(t, base) {
  return String(t).replace(/(^|[¿¡«"“]|(?<!\p{Lu}\p{Ll}+ )(?<= ))(\p{Lu}\p{Ll}{2,})(?= \p{Ll})/gu, (m, a, w, i) => {
    if (new RegExp('\\p{Lu}\\p{Ll}+ ' + w + '(?!\\p{L})', 'u').test(t)) return m; const r = String(base).match(new RegExp(CARGO + ',? ((?:\\p{Lu}\\p{Ll}+ ){1,2}' + w + ')(?!\\p{L})', 'u')); return r ? a + r[1] : m;
  });
}
/* ---------- frases que prometen y no cuentan ---------- */
// «Ley de 40 horas: qué trabajadores quedan fuera» no dice cuáles. Sirve para una noticia, no para una imagen.
const hueca = t => /(?:^|[:¿.]\s*|\s)(?:qu[ée]|qui[ée]n(?:es)?|c[óo]mo|cu[áa]ndo|cu[áa]nt[oa]s?|d[óo]nde|por qu[ée]|lo que (?:debes|tienes|hay)|cu[áa]l(?:es)?) (?!.*\d)[^?]*$/iu.test(t) && /(?:^|: |¿)(?:qu[ée]|qui[ée]n(?:es)?|c[óo]mo|cu[áa]ndo|cu[áa]nt[oa]s?|d[óo]nde|por qu[ée]|lo que|cu[áa]l(?:es)?)(?!\p{L})/iu.test(t) || /^¿/.test(t) && !/\d/.test(t);
/* ---------- qué tan potente es un dato ---------- */
const OPINA = /(?<!\p{L})(columna|opini[óo]n|editorial|carta al director|cartas)(?!\p{L})/iu, esOpinion = e => !!e.op || OPINA.test(String(e.que || '').slice(0, 60)) || /\/(opinion|columnas?|cartas|editorial|blogs?)\//i.test(e.url || '');
const PUNTOS = [
  [4, /(?<![\d.,])\d+(?:[.,]\d+)? veces|(?:el|un) (?:doble|triple)|se (?:duplic|triplic)\p{L}*/iu], [3, /(?<!\p{L})de \d[\d.,]* ?%? a \d[\d.,]*/iu], [2, /\d ?%|por ciento/iu], [3, /(?<!\p{L})(?:de|por) cada (?:\d+|dos|tres|cuatro|cinco|diez|cien)(?!\p{L})/iu], [2, /\d[\d.,]* (?:millones|mil millones|mil)(?!\p{L})/iu],
  [3, /(?<!\p{L})(r[ée]cord|nunca antes|in[ée]dit\p{L}*|por primera vez|primera vez|sin precedentes?|hist[óo]ric[oa]s?|m[áa]s (?:alt|baj)[oa]s? desde|m[áa]xim[oa] (?:hist|desde))(?!\p{L})/iu],
  [2, /(?<!\p{L})(ni[ñn][oa]s|escolar\p{L}*|escuelas?|hospital\p{L}*|pacientes|sin agua|agua potable|sin luz|familias|adultos mayores|trabajadores|muert\p{L}*|falleci\p{L}*|intoxic\p{L}*)(?!\p{L})/iu],
  [2, /(?<!\p{L})(admit\p{L}*|reconoc\p{L}*|detect\p{L}*|revel\p{L}*|formul\p{L}* cargos|mult[óo]|sancion[óo]|sobre (?:el|la) (?:l[íi]mite|norma)|super(?:a|[óo]) (?:el|la) (?:l[íi]mite|norma))(?!\p{L})/iu]];
const potencia = e => { const O = [e.que, e.cita].filter(Boolean).flatMap(oraciones).concat([e.que || '']).map(t => ({ t, n: PUNTOS.reduce((s, [p, r]) => s + (r.test(t) ? p : 0), 0) })).sort((a, b) => b.n - a.n), o = O[0] || { t: '', n: 0 }, otra = O.find(x => !o.t.includes(x.t) && !x.t.includes(o.t)); return { n: Math.max(0, o.n + (otra ? Math.min(1, otra.n / 2) : 0) + (/oficial|registro|estudio/.test(e.clase || '') ? 1 : 0) - (esOpinion(e) ? 5 : 0) - (hueca(e.que || '') && o.t === e.que ? 3 : 0)), frase: o.t }; };
/* ---------- dos piezas en una frase: dos hechos con su fecha, sin decir que uno causó el otro ---------- */
const MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' '), NUM = ['', 'Un', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho', 'Nueve', 'Diez', 'Once', 'Doce', 'Trece', 'Catorce', 'Quince'];
const larga = f => `${+f.slice(8)} de ${MES[+f.slice(5, 7) - 1]}`, exacta = e => /^\d{4}-\d\d-\d\d$/.test(e.ini || '') && !e.anio && !e.mes && !e.publicada;
const minus = t => (/^(?:El|La|Los|Las|Un|Una|Unos|Unas|En|Se|Al|Más|Casi|Cerca|Tres|Dos|Hubo|Hay|Su|Sus)(?!\p{L})/u.test(t) ? t[0].toLowerCase() + t.slice(1) : t), sinPunto = t => String(t).trim().replace(/[.\s]+$/, '');
function juntar(a, b) {   // a y b: { e, t }
  const l = [a, b].sort((x, y) => String(x.e.ini).localeCompare(String(y.e.ini))), [p, s] = l, ta = sinPunto(p.t), tb = sinPunto(s.t); let t;
  if (exacta(p.e) && exacta(s.e)) { const d = Math.round((Date.parse(s.e.ini) - Date.parse(p.e.ini)) / 864e5), otro = p.e.ini.slice(0, 4) !== s.e.ini.slice(0, 4); t = `El ${larga(p.e.ini)}${otro ? ' de ' + p.e.ini.slice(0, 4) : ''}, ${minus(ta)}. ${d === 0 ? 'El mismo día' : d <= 60 ? `${NUM[d] || d} día${d === 1 ? '' : 's'} después` : `El ${larga(s.e.ini)}${otro ? ' de ' + s.e.ini.slice(0, 4) : ''}`}, ${minus(tb)}.`; }
  else { const c = e => (e.anio ? e.ini.slice(0, 4) : e.mes ? `${MES[+e.ini.slice(5, 7) - 1]} de ${e.ini.slice(0, 4)}` : `${e.publicada ? 'publicado el ' : ''}${larga(e.ini)} de ${e.ini.slice(0, 4)}`); t = `${ta} (${c(p.e)}). ${tb} (${c(s.e)}).`; }
  return { texto: t, fichas: [p.e.id, s.e.id] };
}
// Dos piezas que no comparten un nombre ni un asunto no se juntan: sería insinuar.
const COMUN = /^(gobie|minis|estad|nacio|publi|direc|supe|regio|santi|empre|autor|perso|diciem|novie|octub)/, comparten = (a, b) => { const x = pal([a.que, a.cita, a.quien].join(' ')), y = pal([b.que, b.cita, b.quien].join(' ')); return x.filter(w => y.includes(w) && !COMUN.test(w)).length > 0; };
// Si la investigación viene en portugués, entra y sale por el puente.
const { revisa } = require('./puente');
module.exports = { otroActor: revisa(otroActor), VOZ, pierdeVoz: revisa(pierdeVoz), alReves: revisa(alReves), lugarBien, nombreEntero, hueca: revisa(hueca), esOpinion: revisa(esOpinion), potencia: revisa(potencia), juntar, comparten, oraciones };

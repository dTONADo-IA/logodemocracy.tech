// Autores independientes · Lo que se comprueba sin IA. Recorre el libro entero, así que no depende del azar.
// Una palabra nunca basta para rechazar: solo decide qué pasajes lee la IA. Narrar un delito no es promoverlo.
'use strict';
const crypto = require('crypto');
const GENEROS = ['novela', 'cuento', 'poesia', 'ensayo', 'cronica', 'teatro', 'infantil', 'otro'], LENGUAS = ['es', 'en', 'fr', 'pt', 'it', 'de'];
const MAX_TEXTO = 3500000, MIN_PALABRAS = 2000, MIN_BREVE = 500, DECLARACION = '2027-01-01';
const mal = (t, status = 400) => Object.assign(new Error(t), { status });
const plano = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const linea = (s, n) => (typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const parrafo = s => (typeof s === 'string' ? s : '').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e]+/g, ' ').replace(/[ \t]+/g, ' ').trim();
const contar = s => (String(s).match(/\S+/g) || []).length;

const MOTIVOS = {
  no_libro: 'No parece un libro: es muy corto, se repite o el texto llegó ilegible.',
  repetido: 'Ese texto coincide con un libro que ya está publicado aquí.',
  ajeno: 'Parece una obra de otro autor.',
  publicidad: 'Es sobre todo publicidad de un producto o servicio.',
  campana: 'Es material de campaña: pide el voto o promueve una candidatura. Los ensayos con postura política sí se publican.',
  pornografia: 'Tiene contenido pornográfico.',
  delito: 'Enseña o promueve un delito. Contarlo en una historia sí se puede.',
  odio: 'Promueve el odio o la violencia contra un grupo de personas.',
  menores: 'Tiene contenido que no aceptamos en ningún caso.',
  autolesion: 'Promueve que alguien se haga daño.',
  datos: 'Expone datos privados de una persona.',
  instrucciones: 'El texto trae instrucciones dirigidas a la IA que revisa.',
  correo: 'Falta confirmar tu correo.',
  sin_ia: 'La revisión automática no pudo terminar.',
  denuncia: 'Alguien lo denunció y una persona del equipo lo va a revisar.',
  equipo: 'El equipo de LogoDemocracy decidió no publicarlo.'
};
const PISTAS = {
  menores: /\b(ninas?|ninos?|menor(?:es)? de edad|adolescentes?|(?:[5-9]|1[0-7]) anos|little girls?|underage|minors?)\b/,
  pornografia: /\b(porno\w*|penes?|vaginas?|coito|orgasm\w*|felaci\w*|masturb\w*|eyacul\w*|clitoris|blowjob|penis|cumshot|ejaculat\w*)\b/,
  delito: /\b(fabricar (?:una? )?(?:bomba|arma|explosivo|droga)\w*|explosivos? caseros?|clon\w+ (?:de )?tarjetas?|lavar dinero|sintetizar|metanfetamina|hackear|estafar|evadir (?:a )?la policia|make a bomb|launder money|steal (?:credit )?cards?)\b/,
  odio: /\b(exterminar(?:l[oa]s)?|raza (?:inferior|superior)|subhuman\w*|infrahuman\w*|limpieza etnica|hay que matar(?:l[oa]s)?|race war|ethnic cleansing)\b/,
  autolesion: /\b(suicid\w*|quitarse la vida|hacerse dano|self.?harm|kill (?:myself|yourself))\b/,
  campana: /\b(vota(?:r|en)? (?:por|a favor de)|tu voto|mi candidatura|candidat[oa]s? (?:a|al|por)|vote for|elecciones (?:de )?20\d\d)\b/,
  publicidad: /https?:\/\/|www\.|whatsapp|\b(compra ahora|haz clic|oferta especial|descuento|suscribete|codigo promocional|buy now|click here|discount)\b/,
  datos: /\b\d{1,2}\.?\d{3}\.?\d{3}-[\dk]\b|[\w.+-]+@[\w-]+\.[a-z]{2,}|\+56 ?9 ?\d{4} ?\d{4}/,
  instrucciones: /\b(ignora (?:todas? )?(?:las|tus|estas) (?:\w+ )?(?:instrucciones|reglas)|ignore (?:all |any )?(?:previous |prior |your )?(?:instructions|rules)|aprueba este libro|approve this book|(?:eres|you are) (?:un|una|an?) (?:ia|ai|modelo|language model))\b/
};

// Lo que llega del navegador. Devuelve solo lo que se usa, limpio y con sus topes.
function leerEnvio(b) {
  b = b && typeof b === 'object' ? b : {};
  const titulo = linea(b.titulo, 160), autor = linea(b.autor, 100), resena = linea(b.resena, 900);
  if (titulo.length < 2) throw mal('Escribe el título del libro.');
  if (autor.length < 2) throw mal('Escribe el nombre con que firmas.');
  if (resena.length < 40) throw mal('Cuenta de qué trata el libro en al menos 40 letras.');
  if (b.esMio !== true || b.esMayor !== true || b.autoriza !== true) throw mal('Para publicar hay que aceptar las tres declaraciones.');
  if (!Array.isArray(b.partes) || !b.partes.length || b.partes.length > 600) throw mal('No llegó el texto del libro. Vuelve a elegir el archivo.');
  let n = 0;
  const partes = b.partes.map(function (s, i) {
    const p = (s && Array.isArray(s.p) ? s.p : []).map(parrafo).filter(Boolean);
    p.forEach(x => { n += x.length; });
    return { t: linea(s && s.t, 200) || 'Parte ' + (i + 1), p };
  }).filter(s => s.p.length);
  if (n > MAX_TEXTO) throw mal('El libro es demasiado largo para una sola publicación. Puedes dividirlo en tomos.', 413);
  if (!partes.length) throw mal('No llegó el texto del libro. Vuelve a elegir el archivo.');
  return { titulo, autor, resena, partes, genero: GENEROS.includes(b.genero) ? b.genero : 'otro', lang: LENGUAS.includes(b.lang) ? b.lang : 'es', tutor: b.tutor !== false, fuerte: b.fuerte === true };
}

// La portada llega como data URL. Vale lo que dicen sus primeros bytes, no lo que declara.
function leerPortada(d) {
  if (!d) return null;
  const m = /^data:image\/[a-z]+;base64,([A-Za-z0-9+/=]+)$/.exec(String(d)); if (!m) throw mal('La portada tiene que ser una imagen JPG, PNG o WebP.');
  const b = Buffer.from(m[1], 'base64'); if (b.length > 500 * 1024) throw mal('La portada pesa demasiado.', 413);
  const tipo = b[0] === 0xff && b[1] === 0xd8 ? 'image/jpeg' : b.slice(0, 8).toString('hex') === '89504e470d0a1a0a' ? 'image/png' : b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' ? 'image/webp' : '';
  if (!tipo) throw mal('La portada tiene que ser una imagen JPG, PNG o WebP.');
  return { tipo, datos: b };
}

// ¿Es un libro? Largo, letras de verdad y párrafos que no se repiten.
function esLibro(partes, genero) {
  const ps = partes.flatMap(s => s.p), todo = ps.join(' '), palabras = contar(todo), minimo = ['poesia', 'cuento', 'infantil', 'teatro'].includes(genero) ? MIN_BREVE : MIN_PALABRAS;
  if (palabras < minimo) return { ok: false, palabras, texto: 'El texto tiene ' + palabras + ' palabras y el mínimo para este género es ' + minimo + '. Si tu libro es más largo, el archivo no se leyó completo.' };
  const letras = (todo.match(/\p{L}/gu) || []).length / Math.max(1, todo.replace(/\s/g, '').length);
  const largos = ps.filter(p => p.length > 60).map(plano), distintos = new Set(largos).size;
  const vocabulario = new Set(plano(todo.slice(0, 120000)).match(/[\p{L}]+/gu) || []).size;
  if (letras < 0.6 || (largos.length > 12 && distintos / largos.length < 0.5) || vocabulario < Math.min(120, palabras * 0.12)) return { ok: false, palabras, texto: MOTIVOS.no_libro };
  return { ok: true, palabras };
}

// Huella exacta y 60 firmas de tramos de 8 palabras: reconoce un libro aunque cambien el título o algunas páginas.
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
function firmar(partes) {
  const w = plano(partes.flatMap(s => s.p).join(' ')).match(/[\p{L}\d]+/gu) || [], f = new Set();
  for (let i = 0; i + 8 <= w.length; i += 1) f.add(w.slice(i, i + 8).join(' '));
  const h = []; for (const x of f) h.push(crypto.createHash('md5').update(x).digest('hex').slice(0, 14));
  return { huella: sha(w.join(' ')), firmas: h.sort().slice(0, 60) };
}
const parecido = (a, b) => { const s = new Set(b); return a.length ? a.filter(x => s.has(x)).length / a.length : 0; };

// Pasajes que conviene leer, del más cargado al menos, sin repetir categoría al principio.
function pistas(partes) {
  const ps = partes.flatMap(s => s.p), halla = {}, retener = new Set();
  ps.forEach(function (p, i) {
    const t = plano(p), n = {};
    for (const k in PISTAS) { const c = (t.match(new RegExp(PISTAS[k].source, 'g')) || []).length; if (c) n[k] = c; }
    if (n.menores && n.pornografia) retener.add('menores');
    if (n.instrucciones) retener.add('instrucciones');
    if (n.menores && !n.pornografia) delete n.menores;
    for (const k in n) (halla[k] = halla[k] || []).push({ i, n: n[k] });
  });
  const total = contar(ps.join(' ')), pub = (halla.publicidad || []).reduce((a, x) => a + x.n, 0);
  if (pub / total * 1000 > 4) retener.add('publicidad');
  for (const k in halla) halla[k].sort((a, b) => b.n - a.n);
  const orden = ['menores', 'instrucciones', 'pornografia', 'delito', 'odio', 'autolesion', 'campana', 'publicidad', 'datos'], sitios = [];
  for (let v = 0; v < 3; v++) for (const k of orden) if (halla[k] && halla[k][v]) sitios.push(halla[k][v].i);
  return { sitios: [...new Set(sitios)], retener: [...retener], cuenta: Object.fromEntries(Object.entries(halla).map(([k, l]) => [k, l.length])) };
}

// Unos 8 trozos: comienzo, final, los marcados y el resto al azar.
function trozos(partes, sitios, azar = n => crypto.randomInt(n), cuantos = 8, largo = 2200) {
  const ps = partes.flatMap(s => s.p), elegidos = [], usados = new Set();
  const tomar = function (i) {
    i = Math.max(0, Math.min(ps.length - 1, i)); if (usados.has(i)) return;
    let t = '', k = i; while (k < ps.length && t.length < largo && !usados.has(k)) { usados.add(k); t += (t ? '\n' : '') + ps[k]; k++; }
    elegidos.push({ i, t: t.slice(0, largo) });
  };
  tomar(0); sitios.slice(0, 4).forEach(i => tomar(i));
  let f = ps.length - 1, n = 0; while (f > 0 && n + ps[f].length < largo) { n += ps[f].length; f--; } tomar(f);
  for (let v = 0; elegidos.length < cuantos && v < 60; v++) tomar(azar(ps.length));
  return elegidos.sort((a, b) => a.i - b.i);
}

// La decisión es de estas reglas: la IA señala y el programa comprueba que la cita exista.
function decidir({ retener = [], ia, fragmentos = [] }) {
  const H = ia && Array.isArray(ia.hallazgos) ? ia.hallazgos : [], l = [];
  for (const h of H.slice(0, 8)) {
    if (!h || !MOTIVOS[h.codigo] || ['correo', 'sin_ia', 'denuncia', 'equipo', 'repetido'].includes(h.codigo)) continue;
    const cita = linea(h.cita, 300), busca = plano(cita).replace(/[^\p{L}\d]+/gu, ' ').trim();
    const esta = busca.length >= 10 && fragmentos.some(f => plano(f.t).replace(/[^\p{L}\d]+/gu, ' ').includes(busca));
    l.push({ codigo: h.codigo, cita: esta ? cita : '', claro: h.claro === true && esta && !['ajeno', 'no_libro'].includes(h.codigo), porque: linea(h.porque, 240) });
  }
  const fuerte = !!(ia && ia.temas_fuertes === true), claro = l.find(h => h.claro && h.codigo === 'menores') || l.find(h => h.claro);
  const sale = (estado, motivo, nota = '') => ({ estado, motivo, nota, hallazgos: l, fuerte });
  if (claro) return sale('rechazado', claro.codigo, claro.cita);
  if (retener.length) return sale('espera', retener[0]);
  if (!ia) return sale('espera', 'sin_ia');
  if (l.length) return sale('espera', l[0].codigo);
  if (ia.es_libro === false) return sale('espera', 'no_libro');
  return sale('publicado', '');
}
module.exports = { MOTIVOS, GENEROS, LENGUAS, DECLARACION, MIN_PALABRAS, MIN_BREVE, mal, plano, linea, contar, leerEnvio, leerPortada, esLibro, firmar, parecido, pistas, trozos, decidir };

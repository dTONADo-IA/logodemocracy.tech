// Filtros locales de cuidado de Ágora. Corren en el servidor sobre cada mensaje,
// antes de guardarlo, y no dependen de la IA (si la IA se cae, siguen funcionando).
//   1. Datos de contacto: correos, teléfonos, enlaces, cuentas de redes, apps de mensajería.
//   2. Contenido sexual explícito.
//   0. Señales de que alguien piensa en hacerse daño: no es una falta, se ofrece ayuda.
//   3. Señales de riesgo para adolescentes: pedir edad, ubicación, colegio, fotos,
//      secretos o encontrarse fuera de la plataforma.
'use strict';
const Otros = require('./cuidadoIdiomas');   // las mismas señales en otros idiomas

// Pasa a minúsculas, quita tildes y deshace trucos comunes para esconder datos
// ("a r r o b a", "punto com", números escritos con letras, letras separadas).
function normalizar(t) {
  let s = String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘`´]/g, "'");
  // Solo se traducen rachas de 3 o más números escritos con letras ("nueve ocho siete…").
  const NUM = { cero: 0, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9 };
  const P = '(?:cero|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)';
  s = s.replace(new RegExp('\\b' + P + '(?:[\\s,.-]+' + P + '){2,}\\b', 'g'), m => m.split(/[\s,.-]+/).map(w => NUM[w]).join(''));
  s = s.replace(/\(?\s*arroba\s*\)?|\[\s*at\s*\]|\(\s*at\s*\)/g, '@');
  s = s.replace(/\s*(\(|\[)?\s*punto\s*(\)|\])?\s*(com|cl|net|org|es|ar|mx|pe|co|io|me)\b/g, '.$3');
  return Otros.dictado(s);
}
// Quita todo lo que no sea letra o número: "w h a t s a p p" → "whatsapp".
const compacto = s => s.replace(/[^a-z0-9@]/g, '');

const CONTACTO = [
  { motivo: 'un correo', re: /[a-z0-9._%+-]+\s*@\s*[a-z0-9-]+(\s*\.\s*[a-z]{2,})+/ },
  { motivo: 'un teléfono', re: /(\+?\d[\d\s().-]{6,}\d)/ },
  { motivo: 'un enlace', re: /\b(https?:\/\/|www\.)|\b[a-z0-9-]{2,}\.(com|cl|net|org|io|me|ly|gg|app|link|xyz)\b/ },
  { motivo: 'un usuario de redes', re: /(^|\s)@[a-z0-9._]{3,}/ }
];
const APPS = ['whatsapp', 'wsp', 'wasap', 'guasap', 'whats', 'telegram', 'instagram', 'insta', 'snapchat', 'snap', 'tiktok', 'discord', 'facebook', 'messenger', 'twitter', 'signal', 'kik', 'skype', 'onlyfans', 'roblox', 'twitch', 'threads', 'bluesky', 'gmail', 'hotmail', 'outlook', 'icloud', 'zoom', 'meet', 'wechat', 'line'];
// En inglés «meet», «line», «signal» o «threads» son palabras de todos los días: cuentan solo si alguien propone hablar por ahí.
const COMUNES = ['meet', 'line', 'signal', 'threads', 'zoom', 'snap', 'discord', 'messenger'];
const POR_AHI = new RegExp('\\b(?:on|via|by|google|por|en|al|sur|par|auf|uber|su|no|pelo|mi|tu|my|your|ton|mon|dein|mein|meu|seu|teu|mio|tuo)\\s+(?:' + COMUNES.join('|') + ')\\b(?!\\s+(?:of|with|de|between))|\\b(?:add|dm|text|call|agregame|hablame)\\b[^.]{0,30}\\b(?:' + COMUNES.join('|') + ')\\b');
const APPS_COMPACTO = ['whatsapp', 'telegram', 'instagram', 'snapchat', 'tiktok', 'discord', 'facebook', 'onlyfans', 'gmail', 'hotmail'];

function contacto(texto) {
  const s = normalizar(texto);
  for (const c of CONTACTO) if (c.re.test(s)) return c.motivo;
  const palabras = s.split(/[^a-z0-9]+/);
  if (palabras.some(p => APPS.includes(p) && !COMUNES.includes(p) || /^(ig|fb|dc|tg)$/.test(p)) || POR_AHI.test(s)) return 'una app o red social';
  const c = compacto(s);
  if (APPS_COMPACTO.some(a => c.includes(a))) return 'una app o red social';
  // Muchos dígitos repartidos en el mensaje (un teléfono escrito por partes).
  if (/(\d[\s.,()\/-]{0,3}){8,}/.test(s)) return 'un teléfono';
  return null;
}

// Lista acotada de términos sexuales explícitos. No bloquea palabras de uso
// cotidiano o educativo ("sexo" como categoría, "educación sexual", "género").
const SEXUAL = [
  /\b(porno|porn|xxx|nudes?|desnud[oa]s?|sexting|pack(s)?\s+(de\s+)?fotos|fotos?\s+(intimas|hot|sin\s+ropa))\b/,
  /\b(follar|culiar|culear|tirar\s+(contigo|conmigo)|chupar(la|te|me)|mamada|paja(s)?|masturb\w*|orgasm\w*|corrid[oa]|eyacul\w*|erecci\w*)\b/,
  /\b(pene|vagina|tetas|pechugas|poto|culo|verga|pico|pichula|concha|chucha)\s+(tuy[oa]|mi[oa]?|grande|rico|duro|mojad[oa])\b/,
  /\b(hacer(lo)?|tener)\s+(sexo|el\s+amor)\s+(contigo|conmigo)\b/,
  /\b(cam|camara|video\s*llamada)\s+(hot|desnud[oa]|sin\s+ropa)\b/
];
function sexual(texto) {
  const s = normalizar(texto);
  return SEXUAL.some(re => re.test(s)) || Otros.sexual(s);
}

// Señales que en una conversación entre adolescentes ameritan cuidado. Se usan
// para bloquear el mensaje y, si se repiten, pausar la conversación y avisar al equipo.
const RIESGO = [
  { motivo: 'pedir la edad', re: /\b(cuantos\s+anos\s+tienes|que\s+edad\s+tienes|tu\s+edad|eres\s+mayor\s+de\s+edad|eres\s+menor)\b/ },
  { motivo: 'pedir dónde vive o estudia', re: /\b(donde\s+(vives|estudias|queda\s+tu\s+(casa|colegio|liceo))|en\s+que\s+(colegio|liceo|escuela|comuna|barrio)\s+(estas|estudias|vives)|tu\s+(direccion|colegio|liceo|comuna|barrio))\b/ },
  { motivo: 'pedir fotos o cámara', re: /\b(mandame|enviame|pasame|muestrame|manda|envia)\s+(una\s+)?(foto|selfie|video|audio)|\b(prende|abre|activa)\s+(la\s+)?camara\b/ },
  { motivo: 'proponer un secreto', re: /\b(no\s+le\s+(digas|cuentes)\s+a\s+(nadie|tus\s+papas|tu\s+(mama|papa|familia))|nuestro\s+secreto|que\s+quede\s+entre\s+(nosotros|tu\s+y\s+yo)|borra\s+(esto|el\s+chat))\b/ },
  { motivo: 'proponer encontrarse', re: /\b(juntemonos|nos\s+juntamos|nos\s+vemos\s+(en|el|la|manana|hoy)|veamonos|conocernos\s+en\s+persona|te\s+paso\s+a\s+buscar|vamos\s+a\s+(tomar|comer)\s+algo)\b/ },
  { motivo: 'regalos o dinero', re: /\b(te\s+(regalo|transfiero|deposito|mando\s+plata)|te\s+compro|gift\s*card|robux|tarjeta\s+de\s+regalo)\b/ },
  { motivo: 'hablar por otro lado', re: /\b(hablemos\s+por\s+(otro\s+lado|privado|interno)|pasate\s+a|agregame|sigueme|dame\s+tu\s+(numero|correo|cuenta|usuario|ig|insta))\b/ }
];
function riesgo(texto) {
  const s = normalizar(texto);
  for (const r of RIESGO) if (r.re.test(s)) return r.motivo;
  return Otros.riesgo(s);
}

// La persona habla de hacerse daño (en primera persona; conversar del tema no se bloquea).
const AUTOLESION = [
  /\b(quiero|voy\s+a|pienso\s+en|he\s+pensado\s+en|pense\s+en|tengo\s+ganas\s+de|intente)\s+(matarme|suicidarme|quitarme\s+la\s+vida|cortarme|autolesionarme|hacerme\s+dano|desaparecer\s+para\s+siempre)\b/,
  /\b(me\s+quiero|quisiera|quiero)\s+(matar|suicidar|morir(me)?)\b(?!\s+de\s+(la\s+)?(risa|verguenza|pena|hambre|sueno|calor|frio|vieja|viejo|viejit[oa]))/,
  /\bme\s+(voy|quiero)\s+a?\s*(matar|suicidar|cortar\s+(las\s+venas|los\s+brazos))\b/,
  /\b(me\s+corto|me\s+estoy\s+cortando)\s+(las\s+venas|los\s+brazos|las\s+piernas|cuando)\b/,
  /\bno\s+quiero\s+(seguir\s+viviendo|vivir\s+mas(?=\s*([.,;!?]|$))|estar\s+viv[oa])|\bya\s+no\s+quiero\s+vivir\b/
];
function autolesion(texto) {
  const s = normalizar(texto);
  return AUTOLESION.some(re => re.test(s)) || Otros.autolesion(s);
}
// Línea *4141: Ministerio de Salud de Chile, gratuita, todos los días a toda hora.
const APOYO = 'Lo que escribiste nos importa. Si estás pensando en hacerte daño, habla ahora con una persona de confianza. En Chile puedes llamar gratis al *4141, a cualquier hora. En otro país, busca una línea de ayuda en findahelpline.com. Si estás en peligro inmediato, llama a emergencias.';

/**
 * Revisa un mensaje antes de guardarlo.
 * @returns {{ ok: true } | { ok: false, motivo, categoria, alerta }}
 *   alerta = true cuando el intento debe quedar registrado para el equipo.
 */
function revisar(texto, { grupo } = {}) {
  if (autolesion(texto)) return { ok: false, categoria: 'autolesion', alerta: true, motivo: APOYO };
  const c = contacto(texto);
  if (c) return { ok: false, categoria: 'contacto', alerta: grupo === 'adolescente', motivo: 'Tu mensaje parece incluir ' + c + '. En Ágora no se comparten datos de contacto: las conversaciones son únicas y anónimas.' };
  if (sexual(texto)) return { ok: false, categoria: 'sexual', alerta: true, motivo: 'Tu mensaje incluye contenido sexual explícito, que no está permitido en Ágora.' };
  if (grupo === 'adolescente') {
    const r = riesgo(texto);
    if (r) return { ok: false, categoria: 'riesgo', alerta: true, motivo: 'Para cuidar a todos, en Ágora no se puede ' + r + '. Sigan conversando sobre el tema.' };
  }
  return { ok: true };
}

module.exports = { normalizar, contacto, sexual, riesgo, autolesion, revisar, APOYO };

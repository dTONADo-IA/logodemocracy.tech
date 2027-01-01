/* =========================================================
   Idioma de la IA: la persona usa la plataforma en un idioma (selector del sitio) y la IA le responde en ese idioma.
   - El sitio envia la cabecera X-LD-Lang en cada llamada a /api/ (assets/js/i18n.js).
   - Aqui se lee una vez por solicitud y se agrega una instruccion al final de las indicaciones de la IA.
   - Superficies conversacionales: tutor (Rey Filosofo), Libreria, Clio (asistente), ¿En que se parece?.
   - SOPHIA y LOGOS: solo cambia el idioma de las explicaciones. El conteo del motor, las categorias y las citas no cambian.
   - NO se aplica a la extraccion ni verificacion de hechos de SOPHIA (cache comun) ni a la sintesis de Agora (texto compartido).
   - Lo que se guarda para todas las personas se genera en espanol con enEspanol().
   ========================================================= */
'use strict';
const { AsyncLocalStorage } = require('async_hooks');
const als = new AsyncLocalStorage();

const IDIOMAS = {
  en: 'English', fr: 'French', pt: 'Portuguese', de: 'German', it: 'Italian', ru: 'Russian',
  zh: 'Simplified Chinese', ja: 'Japanese', hi: 'Hindi', ar: 'Arabic', sw: 'Swahili', zu: 'Zulu'
};
const ETAPAS = /^(reyfilosofo_chat|reyfilosofo_libreria_)/;
const ETAPAS_ANALISIS = /^(semantic_review|gemini_review|reconstruction_[AB]|relational_analysis|synthesis)$/;

function middleware(req, res, next) {
  const raw = String((req.headers && req.headers['x-ld-lang']) || '').toLowerCase().split('-')[0].slice(0, 3);
  als.run({ lang: IDIOMAS[raw] ? raw : 'es' }, next);
}

function idioma() { const s = als.getStore(); return s ? s.lang : 'es'; }

/* Ejecuta algo cuyo resultado se comparte entre personas (caches): siempre en espanol. */
function enEspanol(fn) { return als.run({ lang: 'es' }, fn); }

/* Analisis: el informe va en el idioma de la persona aunque el texto analizado este en otro. */
function instruccionAnalisis() {
  const l = idioma();
  if (l === 'es') return '';
  const n = IDIOMAS[l];
  return 'REPORT LANGUAGE: write every explanatory text value of the JSON in ' + n + ', even though these instructions are in Spanish and even if the analysed text is in another language. ' +
    'The language must not change your judgement, the number of items or any classification. ' +
    'Keep literal quotations of the analysed text in their original language. ' +
    'Do NOT translate or change: JSON keys, ids, codes, atom names, numbers, and the allowed values of fields such as "categoria", "origen", "tipo" and "estado", which must stay exactly as listed in Spanish.';
}

function instruccion() {
  const l = idioma();
  if (l === 'es') return '';
  const n = IDIOMAS[l];
  return 'RESPONSE LANGUAGE: the person uses the platform in ' + n + '. Write every natural-language text you produce for the person ' +
    '(answers, explanations, comments, titles, questions) in ' + n + ', even though these instructions and the source texts are in Spanish. ' +
    'If the person writes to you in another language, answer in the language they write in. ' +
    'Do NOT translate or change: JSON keys, ids, codes, enum values, tags, and proper names such as LogoDemocracy, Sophia, Logos, Clio, Principia. ' +
    'Keep exactly the same output structure.';
}

/* ¿En qué idioma escribe la persona? Sin IA: letras propias de cada idioma y palabras muy frecuentes.
   Si no hay señales suficientes («ok», un nombre suelto) devuelve null y manda el idioma de la página. */
const FRECUENTES = {
  es: 'el la los las que qué por porque para con una un es como cómo cuál cuáles esto esta este eso está en del al y no me mi se su sus dice quiere significa explícame dónde cuándo quién entre sobre pero más',
  en: 'the what why how is are does do did of and to in it this that which who when where mean means with for can you explain from about not',
  fr: 'le les des est que qui pourquoi comment dans une un pour avec ce cette quoi et il elle sur pas plus je vous tu signifie du au',
  pt: 'o os as que por porque para com uma um é como isto isso esta este não me meu em do da dos das no na e ele ela quer dizer você mais',
  de: 'der die das was warum wie ist sind und ein eine nicht mit für von dem den des bedeutet ich du sie wer wo auf im zu',
  it: 'il lo gli che perché come cosa è sono una un per con di del della nel nella non questo questa e mi significa vuol dire più',
  sw: 'ni nini kwa nini ya wa na katika hii hiyo gani jinsi maana kwamba yake je kama',
  zu: 'yini ngoba ukuthi kanjani le lokhu ngubani kusho futhi uma kule njani'
};
const MARCAS = { es: /[ñ¿¡]/, pt: /[ãõ]/, de: /ß/ };
const NOMBRES = {
  es: 'español|castellano|spanish|espagnol|espanhol|spanisch|spagnolo', en: 'inglés|ingles|english|anglais|inglês|englisch|inglese',
  fr: 'francés|frances|french|français|francês|französisch|francese', pt: 'portugués|portugues|portuguese|portugais|português|portugiesisch|portoghese',
  de: 'alemán|aleman|german|allemand|alemão|deutsch|tedesco', it: 'italiano|italian|italien|italienisch'
};
const PIDE = '(?:resp[oó]nd|contest|expl[ií]c|expliqu|dime|escr[ií]b|h[aá]bla|answer|reply|respond|explain|write|speak|répond|antwort|erklär|rispond|spieg)[^.?!\\n]{0,40}?\\b(?:en|in|auf|em|au)\\s+(?:';

function detectar(texto) {
  const s = String(texto || '').slice(0, 2000);
  for (const l of Object.keys(NOMBRES)) if (new RegExp(PIDE + NOMBRES[l] + ')', 'i').test(s)) return l;
  // Una cita no dice en qué idioma escribe la persona.
  const t = s.replace(/"[^"]{3,}"|«[^»]{3,}»|“[^”]{3,}”/g, ' ').toLowerCase();
  if (/[\u3040-\u30ff]/.test(t)) return 'ja';
  if (/[\u4e00-\u9fff]/.test(t)) return 'zh';
  if (/[\u0900-\u097f]/.test(t)) return 'hi';
  if (/[\u0600-\u06ff]/.test(t)) return 'ar';
  if (/[\u0400-\u04ff]/.test(t)) return 'ru';
  const ps = t.match(/[\p{L}]+/gu) || [];
  const puntos = Object.keys(FRECUENTES).map(l => {
    const set = new Set(FRECUENTES[l].split(' '));
    return { l, n: ps.filter(p => set.has(p)).length + (MARCAS[l] && MARCAS[l].test(t) ? 3 : 0) };
  }).sort((a, b) => b.n - a.n);
  return puntos[0].n >= 2 && puntos[0].n > puntos[1].n ? puntos[0].l : null;
}

/* El tutor contesta en el idioma en que le escriben, aunque la página o el libro estén en otro. */
function enIdiomaDe(texto, fn) { return als.run({ lang: detectar(texto) || idioma() }, fn); }

function paraEtapa(stage, prompt) {
  const etapa = String(stage || '');
  const i = ETAPAS.test(etapa) ? instruccion() : ETAPAS_ANALISIS.test(etapa) ? instruccionAnalisis() : '';
  return i ? String(prompt) + '\n\n' + i : prompt;
}

function agregarAlSistema(txt) { const i = instruccion(); return i ? String(txt) + '\n\n' + i : txt; }

function aplicarAMensajes(msgs) {
  // Estas indicaciones van escritas en español: si se dice «responde en el idioma en que te escriben», la IA responde en español.
  const i = instruccion().replace(/If the person writes to you in another language[^.]*\. /, '');
  if (!i || !Array.isArray(msgs)) return msgs;
  const c = msgs.map(m => Object.assign({}, m));
  const k = c.findIndex(m => m.role === 'system');
  if (k >= 0) c[k].content = String(c[k].content) + '\n\n' + i; else c.unshift({ role: 'system', content: i });
  // El recordatorio va también al final, que es lo que la IA más respeta.
  const u = c.map(m => m.role).lastIndexOf('user');
  if (u >= 0 && typeof c[u].content === 'string') c[u].content += '\n\n[Write every natural-language text value in ' + IDIOMAS[idioma()] + ', not in Spanish. Keep JSON keys and allowed values as given.]';
  return c;
}

module.exports = { middleware, detectar, enIdiomaDe, idioma, enEspanol, instruccion, paraEtapa, agregarAlSistema, aplicarAMensajes, IDIOMAS };

/* =========================================================
   Idioma de la IA: la persona usa la plataforma en un idioma (selector del sitio) y la IA le responde en ese idioma.
   - El sitio envia la cabecera X-LD-Lang en cada llamada a /api/ (assets/js/i18n.js).
   - Aqui se lee una vez por solicitud y se agrega una instruccion al final de las indicaciones de la IA.
   - Solo en superficies conversacionales: tutor (Rey Filosofo), Libreria, Clio (asistente), ¿En que se parece?.
   - NO se aplica a SOPHIA ni a LOGOS (analisis trazable y repetible) ni a la sintesis de Agora (texto compartido).
   ========================================================= */
'use strict';
const { AsyncLocalStorage } = require('async_hooks');
const als = new AsyncLocalStorage();

const IDIOMAS = {
  en: 'English', fr: 'French', pt: 'Portuguese', de: 'German', it: 'Italian', ru: 'Russian',
  zh: 'Simplified Chinese', ja: 'Japanese', hi: 'Hindi', ar: 'Arabic', sw: 'Swahili', zu: 'Zulu'
};
const ETAPAS = /^(reyfilosofo_chat|reyfilosofo_libreria_)/;

function middleware(req, res, next) {
  const raw = String((req.headers && req.headers['x-ld-lang']) || '').toLowerCase().split('-')[0].slice(0, 3);
  als.run({ lang: IDIOMAS[raw] ? raw : 'es' }, next);
}

function idioma() { const s = als.getStore(); return s ? s.lang : 'es'; }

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

function paraEtapa(stage, prompt) {
  if (!ETAPAS.test(String(stage || ''))) return prompt;
  const i = instruccion();
  return i ? String(prompt) + '\n\n' + i : prompt;
}

function agregarAlSistema(txt) { const i = instruccion(); return i ? String(txt) + '\n\n' + i : txt; }

function aplicarAMensajes(msgs) {
  const i = instruccion();
  if (!i || !Array.isArray(msgs)) return msgs;
  const c = msgs.map(m => Object.assign({}, m));
  const k = c.findIndex(m => m.role === 'system');
  if (k >= 0) c[k].content = String(c[k].content) + '\n\n' + i; else c.unshift({ role: 'system', content: i });
  return c;
}

module.exports = { middleware, idioma, instruccion, paraEtapa, agregarAlSistema, aplicarAMensajes, IDIOMAS };

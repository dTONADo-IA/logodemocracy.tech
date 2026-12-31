/* Clío · En qué país se está investigando
   Cada solicitud trae su país (cabecera X-Clio-Pais) y se recuerda solo mientras se responde. Sin cabecera, es Chile y todo sigue como siempre.
   Así el mismo programa sirve para todos: lo único que cambia son las fuentes de assets/js/clio-paquetes.js. */
'use strict';
const { AsyncLocalStorage } = require('async_hooks'), Paquetes = require('../../../../assets/js/clio-paquetes'), sitio = new AsyncLocalStorage();
const actual = () => sitio.getStore() || null;   // null: Chile
const en = (p, f) => sitio.run(Paquetes.de(p), f);
const medio = (req, res, next) => { const p = Paquetes.de(req.get && req.get('x-clio-pais')); return p ? sitio.run(p, next) : next(); };
const es = (h, d) => h === d || h.endsWith('.' + d);
// Con dos temas se alternan sus sitios, igual que en clio-temas.js.
function mezcla(ids, campo, tope = 8) { const x = actual(), ls = ids.map(i => (x.temas[i] || {})[campo] || []), out = []; for (let k = 0; k < 12; k++) ls.forEach(l => { if (l[k] && !out.includes(l[k])) out.push(l[k]); }); return out.slice(0, tope); }
/* Las instrucciones para la IA se escribieron pensando en Chile. Aquí cambia el país, y se le avisa que los ejemplos son de otro lugar.
   Solo se tocan las instrucciones (system): lo que escribió la persona y lo que dicen las fuentes no se cambia nunca. */
function instruir(mensajes) {
  const x = actual(); if (!x) return mensajes;
  return mensajes.map(m => (m.role !== 'system' ? m : { ...m, content: String(m.content).replace(/español de Chile/g, 'español claro').replace(/\bprensa chilena\b/g, 'prensa de ' + x.nombre).replace(/\bChile\b/g, x.nombre) + `\nLa investigación trata de ${x.nombre}. Los ejemplos de estas instrucciones pueden nombrar organismos, lugares o casos de otro país: no los uses en tu respuesta.` + (x.lengua === 'pt' ? '\nLas fuentes están en portugués. Cuando te pidan copiar algo, cópialo tal como está, en portugués. Lo que redactes tú va en el idioma en que se te pida responder.' : '') }));
}
const hoy = () => { const x = actual(); return new Intl.DateTimeFormat('en-CA', { timeZone: x ? x.huso : 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); };
module.exports = { actual, en, medio, es, mezcla, instruir, hoy, huso: () => (actual() || {}).huso || 'America/Santiago' };

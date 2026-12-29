// Clave personal de Groq durante una solicitud.
//
// Quien guardó su clave usa siempre sus créditos. Si su cuenta de Groq no puede (límite, clave rechazada o falla),
// esa misma solicitud sigue con el crédito de la plataforma, y desde ahí descuenta del cupo diario de la persona:
// guardar la clave nunca deja a nadie peor que antes. Ágora no pasa por aquí: sus mensajes no van a cuentas ajenas.
//
// También anota con qué se respondió, para que la pantalla lo diga (cabecera X-LD-IA y campo «clave» en los límites).
'use strict';
const crypto = require('crypto');
const { AsyncLocalStorage } = require('async_hooks');
const als = new AsyncLocalStorage();
const nuevo = () => ({ clave: null, agotada: false, falla: '', propia: 0, comun: 0, simple: '', contar: null, permiso: null, persona: '' });
const s = () => als.getStore();

// La llave que cifra las claves: la propia del servidor o, si no está, una que sale del secreto de las sesiones.
// Si cambia, las claves guardadas dejan de leerse y cada persona tiene que pegar la suya otra vez.
function secretos() {
  const l = [], propio = process.env.USER_KEYS_SECRET || '';
  if (/^[a-fA-F0-9]{64}$/.test(propio)) l.push(Buffer.from(propio, 'hex'));
  if (process.env.JWT_SECRET) l.push(crypto.createHash('sha256').update('clave-personal-groq:' + process.env.JWT_SECRET).digest());
  return l;
}
const limitePersona = () => Object.assign(new Error('Llegaste a tu uso diario de IA en este módulo. Vuelve mañana.'), { code: 'AI_PERSON_LIMIT_REACHED', status: 429 });

const api = module.exports = {
  secretos, limitePersona,
  disponible: () => secretos().length > 0,
  actual: () => { const x = s(); return x && !x.agotada ? x.clave : null; },
  guardada: () => { const x = s(); return !!(x && x.clave); },
  // contar(): descuenta del cupo de la persona al volver al crédito común y dice si todavía le queda.
  usar(clave, contar, fn, persona = '') {
    const x = s(); if (!x) return als.run({ ...nuevo(), clave, contar, persona }, fn);
    Object.assign(x, { clave, contar, persona, agotada: false, falla: '', permiso: null }); return fn();
  },
  con: (clave, fn) => als.run({ ...nuevo(), clave }, fn),
  // Lo que gastó una respuesta de la cuenta de la persona, para mostrarle cuánto le queda (modules/usoClave.js).
  async medir(modelo, cabeceras, uso, error) { const x = s(); if (x && x.clave && x.persona) await require('./usoClave').anotar({ persona: x.persona, clave: x.clave, modelo, cabeceras, uso, error }); },
  // La clave no pudo: el resto de la solicitud sigue con el crédito común. motivo: limite, clave u otro.
  fallo(motivo) { const x = s(); if (x && x.clave) { x.agotada = true; x.falla = x.falla || motivo; } },
  async permitirComun() {
    const x = s(); if (!x || !x.clave || !x.contar) return true;
    if (!x.permiso) x.permiso = Promise.resolve().then(x.contar).catch(() => true);   // sin contador se deja pasar, como el cupo
    return (await x.permiso) !== false;
  },
  anotar(origen) { const x = s(); if (x) x[origen === 'propia' ? 'propia' : 'comun']++; },
  // Respondió un modelo más simple. cupo: porque el principal estaba sin cupo; otro: por cualquier otra razón.
  simple(motivo) { const x = s(); if (x && x.simple !== 'cupo') x.simple = motivo; },
  esSimple: modelo => /(^|[^0-9])20b|[-_](lite|mini|small|instant|8b)\b/i.test(String(modelo || '')),
  motivoDe: estado => (estado === 429 || estado === 413 ? 'limite' : estado === 401 || estado === 403 ? 'clave' : 'otro'),

  middleware(req, res, next) {
    if (!/^\/api\//.test(req.path || '')) return next();
    const x = nuevo(), json = res.json.bind(res), agora = /^\/api\/agora(\/|$)/i.test(req.path);
    res.json = cuerpo => {
      if (!res.headersSent && (x.propia || x.comun || x.simple)) {
        const partes = [x.propia ? (x.comun ? 'mixta' : 'propia') : 'comun']; if (x.simple) partes.push('simple=' + x.simple); if (x.falla) partes.push('falla=' + x.falla);
        res.setHeader('X-LD-IA', partes.join(';'));
      }
      const c = cuerpo && typeof cuerpo === 'object' && !Array.isArray(cuerpo) && res.statusCode >= 400 ? cuerpo : null;
      const caso = !c ? '' : c.code === 'AI_DAILY_LIMIT_REACHED' ? 'plataforma' : c.code === 'AI_PERSON_LIMIT_REACHED' || c.ia === true ? 'persona' : c.motivo === 'cuota' ? 'llena' : '';
      return json(caso ? { ...c, clave: { caso, puedeUsar: api.disponible() && !agora && !(x.clave && !x.falla), requiereSesion: !req.user, falla: x.falla || undefined } } : cuerpo);
    };
    als.run(x, next);
  }
};

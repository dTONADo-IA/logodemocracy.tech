/* =========================================================
   Clío · La última respuesta buena de una fuente
   Los registros públicos se caen seguido. El 29 de diciembre de 2026 la Cámara dejó de responder toda la tarde y Clío dijo que
   «no encontró proyectos de ley»: no era cierto, no había podido preguntar.
     conCopia(clave, hacer)  pregunta en vivo y guarda lo que llegó; si la fuente falla, entrega la última copia con su fecha
   Sin base de datos funciona igual, solo que no hay copia.
   ========================================================= */
'use strict';
const bd = () => { try { const m = require('mongoose'); return m.connection.readyState === 1 ? require('../../models/ClioCache') : null; } catch (e) { return null; } };
const intenta = async f => { try { return await f(); } catch (e) { return null; } };   // una falla de la copia nunca tapa la respuesta
const hoy = () => new Date().toISOString().slice(0, 10);
async function conCopia(clave, hacer, { dias = 60, sirve = v => !!v } = {}) {
  const BD = bd(), k = 'copia:' + clave;
  try {
    const v = await hacer();
    if (BD && sirve(v)) await intenta(() => BD.updateOne({ clave: k }, { $set: { valor: { f: hoy(), v }, hasta: new Date(Date.now() + dias * 864e5) } }, { upsert: true }));
    return { v, copia: null };
  } catch (e) {
    const g = BD && await intenta(() => BD.findOne({ clave: k }).lean());
    if (g && g.valor && g.valor.v) return { v: g.valor.v, copia: g.valor.f };
    throw e;
  }
}
module.exports = { conCopia };

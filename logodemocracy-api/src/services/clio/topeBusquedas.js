/* Tope mensual de búsquedas en Tavily, compartido por toda la plataforma: Clío y cualquier otro módulo suman al mismo contador (1 de enero de 2027).
   Sin base de datos la búsqueda sigue funcionando: solo se pierde la cuenta de ese momento. */
'use strict';
const LIMITE = parseInt(process.env.CLIO_TAVILY_MES || '900', 10);   // el plan gratis trae 1.000
async function permitir() {
  if (require('mongoose').connection.readyState !== 1) return true;
  const mes = require('./pais').hoy().slice(0, 7), { ClioUsoIA } = require('../../models/ClioUsoIA');
  const g = await ClioUsoIA.findOneAndUpdate({ userId: null, dia: 'tavily:' + mes }, { $inc: { n: 1 } }, { upsert: true, new: true }).catch(() => null);
  return !g || g.n <= LIMITE;
}
module.exports = { permitir, LIMITE };

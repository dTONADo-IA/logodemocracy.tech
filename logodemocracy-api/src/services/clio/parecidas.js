/* =========================================================
   Clío · Investigaciones parecidas (determinista, sin IA)
   A quien investiga le muestra otras ya publicadas sobre la misma
   ley o el mismo tema, y dice qué tienen en común. Solo compara
   contra lo publicado: ningún borrador se muestra ni se cuenta.
   ========================================================= */
'use strict';
const { interpretar, rareza, _tokens: tokens } = require('./buscador');

// El caso de la casa no está en la base de datos (assets/js/clio-app.js, CASO_AGUA).
const CASO = { caso: true, url: '/pages/clio-caso.html', titulo: 'El agua en Chile: once años para cambiar una ley', boletin: '7543-12', autorNombre: 'Equipo LogoDemocracy',
  pregunta: 'La reforma al Código de Aguas' };
const MAX = 5, MIN_PESO = 0.3;

const guiaDe = i => i.guia || {};
const propio = i => [guiaDe(i).inquietud, (guiaDe(i).terminos || []).join(' '), i.titulo, i.pregunta].filter(Boolean).join(' ');
const peso = t => 1 / Math.log(3 + rareza(t));   // una palabra poco frecuente dice más del tema

function temaDe(inv) {
  // El título de una ley es largo y formal: solo se usa si la persona todavía no escribió nada.
  const grupos = interpretar(propio(inv)), g = grupos.length ? grupos : interpretar(inv.tituloProyecto || '');
  return g.map(x => ({ ...x, valor: peso(x.palabra) * (x.generico ? 0.3 : 1) }));
}
// Cómo está escrita cada palabra en un texto, para mostrarla igual y no recortada.
function escritas(texto) {
  const m = {};
  texto.split(/[^\p{L}\p{N}]+/u).forEach(w => { const k = tokens(w)[0]; if (k && !m[k]) m[k] = w.toLowerCase(); });
  return m;
}
// Palabras en común. Si calzan por sinónimo se muestran las dos: «contaminación (basura)». Nada si la coincidencia es débil.
function enComun(grupos, otra, escrita) {
  const suyas = escritas(propio(otra) + ' ' + (otra.tituloProyecto || ''));
  const calzan = grupos.map(g => { const v = suyas[g.palabra] ? g.palabra : g.variantes.find(x => suyas[x]); return { g, v, n: !v ? 0 : v === g.palabra ? 1 : 0.5 }; }).filter(x => x.n);
  const tema = grupos.filter(g => !g.generico).length, delTema = calzan.filter(x => !x.g.generico).length;
  if (!delTema || delTema < Math.min(2, tema)) return null;   // «río» solo no basta para «río Mapocho»
  const puntaje = calzan.reduce((a, x) => a + x.n * x.g.valor, 0) / grupos.reduce((a, g) => a + g.valor, 0);
  return puntaje < MIN_PESO ? null : { puntaje, comun: calzan.sort((a, b) => b.n - a.n).map(x => (escrita[x.g.palabra] || x.g.palabra) + (x.n < 1 ? ` (${suyas[x.v]})` : '')) };
}
function parecidas(inv, publicadas) {
  const grupos = temaDe(inv), escrita = escritas(propio(inv) + ' ' + (inv.tituloProyecto || ''));
  return publicadas.concat(!inv.pais || inv.pais === 'CL' ? CASO : []).map(o => {
    const ley = !!inv.boletin && o.boletin === inv.boletin, c = grupos.length ? enComun(grupos, o, escrita) : null;
    if (!ley && !c) return null;
    return { orden: (ley ? 10 : 0) + (c ? c.puntaje : 0), r: { id: o.caso ? null : String(o._id), url: o.caso ? o.url : null, titulo: o.titulo, boletin: o.boletin || null, autorNombre: o.autorNombre || '', publicadaAt: o.publicadaAt || null, misma_ley: ley, comun: c ? c.comun : [] } };
  }).filter(Boolean).sort((a, b) => b.orden - a.orden).slice(0, MAX).map(x => x.r);
}
module.exports = { parecidas };

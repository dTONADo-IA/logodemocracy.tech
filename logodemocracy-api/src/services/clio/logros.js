/* Clío · Qué queda anotado para las insignias
   Cuando Clío revisa una investigación (el balance de la rápida o el análisis de la larga), se guarda en la cuenta CÓMO se investigó:
   cuántas piezas, cuántas oficiales, si está la otra versión, cuántos avisos quedan. Nunca el tema, la conclusión ni las piezas:
   el tema y la conclusión van como una huella que no se puede leer, solo para saber si es la misma investigación y si cambió.
   Las reglas de cada insignia están en services/rf/insignias.js. Si algo falla aquí, la persona no se entera: su balance llega igual. */
'use strict';
const crypto = require('crypto');
const grabadora = () => require('../rf/evidenceRecorder');   // se carga al usarla: arrastra la base de datos
const huella = s => crypto.createHash('sha256').update(String(s || '').toLowerCase().replace(/\s+/g, ' ').trim()).digest('hex').slice(0, 16);
const DUDA = /(?<!\p{L})(faltan? (?:saber|conocer|averiguar|un|una|los|las|el|la|m[áa]s|datos)|no (?:s[ée]|sabemos|se sabe|qued[óo] claro|est[áa] claro|encontr[ée]|pude)|queda(?:n)? (?:por|sin) (?:saber|responder|aclarar)|no hay (?:datos|informaci[óo]n))/iu;
const listas = l => (Array.isArray(l) ? l : []);
function deRapida(b, r) {
  const h = listas(b.hilo);
  return { tema: huella(b.pregunta + '|' + (b.caso || '')), veo: huella(b.veo), piezas: h.length, oficiales: h.filter(e => e && /^(oficial|registro)$/.test(e.clase)).length, version: h.some(e => e && e.tipo === 'version'), huecos: listas(b.huecos).length, avisos: Number(r && r.avisos) || 0, revisado: !!(r && r.revisado), duda: DUDA.test(String(b.veo || '')) };
}
const OFICIAL = /\.gob\.cl$|(^|\.)(bcn|camara|senado|contraloria|infolobby|sernac|cmfchile|sec|cne|supereduc|mercadopublico|pjud|portaltransparencia|bcentral|ine)\.cl$/i;
const sitio = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
function deFondo(inv, a) {
  const h = listas(inv.notas).filter(n => n.capa === 'HECHO' && n.url), con = new Set(h.map(n => n.pregunta_id)), P = listas(inv.guia && inv.guia.preguntas), pistas = listas(inv.pistas).length;
  return { tema: huella(inv._id), veo: huella(inv.conclusion), piezas: h.length + pistas, oficiales: h.filter(n => OFICIAL.test(sitio(n.url)) || /\/api\/clio\/ley\//.test(n.url)).length + pistas, version: h.some(n => n.postura === 'contra'), huecos: P.filter(p => !con.has(p.id)).length, avisos: Number(a && a.avisos) || 0, revisado: !!(a && a.revisado) && String(inv.conclusion || '').trim().length > 20, duda: DUDA.test(String(inv.conclusion || '')) };
}
async function anotar(req, o) {
  try { const owner = req && req.user && grabadora().resolveOwner(req); if (!owner) return null; return await grabadora().record(owner, { source: 'clio', kind: 'clio_revision', context: { module: 'clio' }, observation: o, judge: 'regla' }); } catch (e) { console.warn('[CLIO] logros:', e.message); return null; }
}
const rapida = (req, b, r) => anotar(req, deRapida(b, r));
const fondo = (req, inv, a) => (/^\[Prueba automática\]/.test(inv.titulo || '') ? null : anotar(req, deFondo(inv, a)));
module.exports = { rapida, fondo, _deRapida: deRapida, _deFondo: deFondo };

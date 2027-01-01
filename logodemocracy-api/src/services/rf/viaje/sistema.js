// Rey Filósofo · sistema vivo: el segundo tipo de desafío. No tiene una respuesta correcta: tiene decisiones con consecuencias.
// Para entrenar pensamiento complejo: ver vueltas, prever efectos que nadie buscaba, esperar lo que llega tarde y corregirse.
// Función pura, sin IA y sin azar. Lo que se mide no es si «ganó», sino cómo pensó: qué previó, qué no vio y si corrigió.
// Un sistema es contenido (sistemas/*.js): cosas conectadas, lazos con demora y decisiones. Todavía no tiene pantalla.
'use strict';

const tope = v => Math.max(0, Math.min(100, v));
const copia = x => JSON.parse(JSON.stringify(x));
const signo = d => d > 2 ? 'sube' : d < -2 ? 'baja' : 'igual';

function crear(def) {
  const valores = {}; def.cosas.forEach(c => { valores[c.id] = c.inicio; });
  return { turno: 0, valores, pendiente: [], historia: [] };
}
// prediccion: { cosa: 'sube' | 'baja' | 'igual' }, solo de lo que la persona quiso anticipar.
function avanzar(def, est, idDecision, prediccion) {
  const e = copia(est), d = def.decisiones.find(x => x.id === idDecision), antes = copia(e.valores);
  if (!d) throw new Error('Decisión desconocida: ' + idDecision);
  const cambio = {}; def.cosas.forEach(c => { cambio[c.id] = -(c.gasta || 0); });
  const llega = (a, suma, demora) => { if (demora) e.pendiente.push({ en: e.turno + demora, a, suma }); else cambio[a] += suma; };
  d.efectos.forEach(x => llega(x.a, x.suma, x.demora));
  def.lazos.forEach(l => { const v = antes[l.de]; if (l.bajo !== undefined ? v < l.bajo : v > l.sobre) llega(l.a, l.suma, l.demora); });
  e.pendiente = e.pendiente.filter(p => { if (p.en > e.turno) return true; cambio[p.a] += p.suma; return false; });
  Object.keys(cambio).forEach(k => { e.valores[k] = tope(antes[k] + cambio[k]); });
  const real = {}; Object.keys(cambio).forEach(k => { real[k] = signo(e.valores[k] - antes[k]); });
  e.historia.push({ turno: e.turno, decision: d.id, busca: d.busca, prediccion: prediccion || {}, real, valores: copia(e.valores) });
  e.turno++;
  e.vive = Object.values(e.valores).every(v => v > 0);
  return e;
}

/* Cómo pensó. Cada número es un conteo que se puede mostrar y discutir. */
function leer(est) {
  const h = est.historia, r = { turnos: h.length, previo: 0, previoBien: 0, otros: 0, otrosBien: 0, sorpresas: 0, corrigio: 0, distintas: new Set(h.map(x => x.decision)).size };
  h.forEach((x, i) => {
    let fallo = false;
    Object.keys(x.prediccion).forEach(k => {
      const bien = x.prediccion[k] === x.real[k]; r.previo++; if (bien) r.previoBien++; else fallo = true;
      if (k !== x.busca) { r.otros++; if (bien) r.otrosBien++; }     // miró donde no estaba buscando
    });
    if (fallo) { r.sorpresas++; const s = h[i + 1]; if (s && (s.decision !== x.decision || JSON.stringify(s.prediccion) !== JSON.stringify(x.prediccion))) r.corrigio++; }
  });
  return r;
}

// Un sistema sirve si tiene al menos una vuelta, si ninguna decisión repetida lo resuelve y si se puede sostener.
function vueltas(def) {
  const ve = (de, meta, vistos) => def.lazos.filter(l => l.de === de).some(l => l.a === meta || (!vistos.includes(l.a) && ve(l.a, meta, vistos.concat(l.a))));
  return def.cosas.filter(c => ve(c.id, c.id, [c.id])).map(c => c.id);
}
function dura(def, plan) { let e = crear(def); for (let i = 0; i < def.turnos; i++) { e = avanzar(def, e, plan(i, e)); if (!e.vive) return i; } return def.turnos; }
function validar(def) {
  const x = [], ids = def.cosas.map(c => c.id);
  def.lazos.forEach(l => { if (!ids.includes(l.de) || !ids.includes(l.a)) x.push('lazo suelto: ' + l.de + ' → ' + l.a); });
  def.decisiones.forEach(d => { if (!ids.includes(d.busca) || d.efectos.length < 2) x.push(d.id + ' necesita un propósito y un costo'); });
  if (!vueltas(def).length) x.push('no tiene vueltas: es una lista, no un sistema');
  def.decisiones.forEach(d => { if (dura(def, () => d.id) >= def.turnos) x.push('repetir «' + d.id + '» lo resuelve todo'); });
  // ¿Existe un camino? Se guardan los mejores 200 estados de cada turno.
  let haz = [crear(def)];
  for (let i = 0; i < def.turnos; i++) haz = haz.flatMap(e => def.decisiones.map(d => avanzar(def, e, d.id))).filter(e => e.vive).sort((a, b) => Math.min(...Object.values(b.valores)) - Math.min(...Object.values(a.valores))).slice(0, 200);
  if (!haz.length) x.push('no se puede sostener con ninguna combinación probada');
  return x;
}
module.exports = { crear, avanzar, leer, validar, vueltas, dura };

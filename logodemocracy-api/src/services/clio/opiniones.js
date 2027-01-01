/* Clío · Encuesta y avisos de error. Aquí se decide qué se acepta y cómo se resume. Nunca se guarda quién lo envió. */
'use strict';
const O = require('../../../../assets/js/clio-opinion');
const VALE = Object.fromEntries(O.PREGUNTAS.map(p => [p[0], p[2].map(x => x[0])])), VARIAS = O.PREGUNTAS.filter(p => p[3]).map(p => p[0]), MOTIVOS = O.MOTIVOS.map(m => m[0]);
// Lo que alguien pudiera escribir sin darse cuenta: correos, teléfonos y RUT se borran antes de guardar.
const limpio = (t, n) => String(typeof t === 'string' ? t : '').replace(/[<>\u0000-\u001f]+/g, ' ').replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[correo]').replace(/(?<!\d)\d{1,2}\.?\d{3}\.?\d{3}-[\dkK](?!\w)/g, '[RUT]').replace(/(?<!\d)(?:\+?56[ -]?)?9[ -]?\d{4}[ -]?\d{4}(?!\d)/g, '[teléfono]').replace(/\s+/g, ' ').trim().slice(0, n);
const mal = t => Object.assign(new Error(t), { status: 400 });
function leerOpinion(b, dia) {
  b = b && typeof b === 'object' ? b : {}; const d = { modo: b.modo === 'fondo' ? 'fondo' : 'rapida', dia, textos: {} };
  for (const k in VALE) { if (VARIAS.includes(k)) { const l = (Array.isArray(b[k]) ? b[k] : []).filter(x => VALE[k].includes(x)); if (l.length) d[k] = [...new Set(l)]; } else if (VALE[k].includes(b[k])) d[k] = b[k]; const t = limpio(b.textos && b.textos[k], 500); if (t) d.textos[k] = t; }
  const viejo = limpio(b.costo, 500); if (viejo) d.costo = viejo;   // la pantalla anterior, abierta en algún teléfono
  if (!Object.keys(VALE).some(k => d[k]) && !Object.keys(d.textos).length) throw mal('Responde al menos una pregunta.'); const tema = limpio(b.tema, 160); if (tema) d.tema = tema; return d;
}
function leerReporte(b, dia) {
  b = b && typeof b === 'object' ? b : {}; const frase = limpio(b.frase, 900); if (frase.length < 5) throw mal('Falta la frase que está mal.');
  return { lugar: /^[a-z]{3,20}$/.test(String(b.lugar)) ? b.lugar : 'otro', frase, fuente: limpio(b.fuente, 300), motivo: MOTIVOS.includes(b.motivo) ? b.motivo : 'otro', texto: limpio(b.texto, 500), dia };
}
function resumir(l, r) {
  const preguntas = {}; for (const k in VALE) { preguntas[k] = Object.fromEntries(VALE[k].map(v => [v, 0])); l.forEach(x => [].concat(x[k] || []).forEach(v => { if (v in preguntas[k]) preguntas[k][v]++; })); }
  const comentarios = l.flatMap(x => Object.entries(x.textos || {}).map(([pregunta, texto]) => ({ dia: x.dia, modo: x.modo || 'rapida', pregunta, texto, tema: x.tema || '' })).concat(x.costo ? [{ dia: x.dia, modo: 'rapida', pregunta: '', texto: x.costo, tema: '' }] : [])).slice(0, 80);
  return { total: l.length, fondo: l.filter(x => x.modo === 'fondo').length, preguntas, comentarios, reportes: r.map(({ lugar, frase, fuente, motivo, texto, dia }) => ({ lugar, frase, fuente, motivo, texto, dia })) };
}
module.exports = { limpio, leerOpinion, leerReporte, resumir, MOTIVOS };

#!/usr/bin/env node
// Clío · sella un expediente: valida reglas del contrato y escribe meta.hash (SHA-256 del JSON canónico sin el hash).
// Uso: node scripts/clio/sellar-expediente.js assets/data/clio/cl-7543-12.json
'use strict';
const fs = require('fs');
const crypto = require('crypto');

const ruta = process.argv[2];
if (!ruta) { console.error('Falta la ruta del expediente'); process.exit(1); }
const exp = JSON.parse(fs.readFileSync(ruta, 'utf8'));

function canonico(v) {
  if (Array.isArray(v)) return '[' + v.map(canonico).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonico(v[k])).join(',') + '}';
  return JSON.stringify(v);
}

const errores = [];
const CAPAS = ['HECHO', 'PATRON', 'HIPOTESIS', 'OPACIDAD'];
const fuentes = exp.fuentes || {};
const ids = new Set();
const verFuente = (f, donde) => { if (!fuentes[f]) errores.push(`${donde}: fuente inexistente "${f}"`); };

(exp.hitos || []).forEach(h => {
  ids.add(h.id);
  if (!CAPAS.includes(h.capa)) errores.push(`${h.id}: capa inválida`);
  if (h.capa === 'HECHO' && !(h.fuentes || []).length) errores.push(`${h.id}: HECHO sin fuente (regla §2)`);
  (h.fuentes || []).forEach(f => verFuente(f, h.id));
  const palabras = (h.relato || '').trim().split(/\s+/).length;
  if (palabras > 60) errores.push(`${h.id}: relato de ${palabras} palabras (máx. 60, principio P1)`);
  if (h.titulo && h.titulo.split(/\s+/).length > 8) errores.push(`${h.id}: título largo (máx. 8 palabras)`);
  if (!h.pregunta) errores.push(`${h.id}: sin pregunta de desafío (principio P3)`);
});
(exp.votaciones || []).forEach(v => { ids.add(v.id); (v.fuentes || []).forEach(f => verFuente(f, v.id)); });
(exp.opacidad || []).forEach(o => (o.fuentes || []).forEach(f => verFuente(f, o.id)));
(exp.patrones || []).forEach(p => p.entradas.forEach(e => { if (!ids.has(e)) errores.push(`${p.id}: entrada inexistente ${e} (regla R3)`); }));
(exp.discrepancias || []).forEach(d => d.versiones.forEach(v => verFuente(v.fuente, d.id)));
const prohibidas = /\b(influy[óo]|presion[óo]|compr[óo]|sobornó)\b/i;
JSON.stringify(exp).match(prohibidas) && errores.push('Lenguaje causal prohibido detectado (regla I2)');

if (errores.length) { console.error('✗ El expediente no cumple el contrato:\n  - ' + errores.join('\n  - ')); process.exit(2); }

exp.meta.hash = '';
const hash = crypto.createHash('sha256').update(canonico(exp)).digest('hex');
exp.meta.hash = hash;
fs.writeFileSync(ruta, JSON.stringify(exp, null, 2) + '\n');
console.log(`✓ ${exp.meta.id} cumple el contrato · ${exp.hitos.length} hitos · sha256 ${hash.slice(0, 16)}…`);

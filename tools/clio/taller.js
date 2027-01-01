/* Clío · El Taller desde Termux: leer las sugerencias y decidir. Necesita la cuenta que administra el sitio.
     taller                         las que esperan decisión, por país
     taller construir|esperan|decididas
     taller 47                      la carpeta completa de la número 47
     taller 47 si "por qué"         es pertinente      taller 47 no "por qué"      no es pertinente
     taller 47 saber "pregunta"     pedirle un dato a quien la envió
     taller 47 hecha "qué cambió"   marcar como construida
   Para no publicar un texto: agregar al final  retener "qué tiene, sin repetirlo" */
'use strict';
const fs = require('fs'), T = require('../../assets/js/clio-taller'), [, , S, ses, ...a] = process.argv, di = t => console.log(t), corta = s => String(s || '').replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ');
const nombre = p => { try { return new Intl.DisplayNames(['es'], { type: 'region' }).of(p); } catch (e) { return p; } };
async function pide(r, body) {
  const x = await fetch(S + '/api/clio/taller/bandeja' + r, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + fs.readFileSync(ses, 'utf8').trim(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(58000) }), j = await x.json().catch(() => ({}));
  if (x.status === 403) throw new Error('Esa cuenta no es de revisión. Usa la que administra el sitio.'); if (!x.ok) throw new Error(j.error || 'El sitio respondió ' + x.status); return j;
}
function carpeta(s) {
  const b = (t, l) => { l = [].concat(l).filter(Boolean); if (l.length) di('\n  ' + t + '\n' + l.map(x => '     ' + corta(x)).join('\n')); }, x = s.contexto, k = s.comprobado, i = s.ia;
  di(`\n  N.º ${s.n} · ${nombre(s.pais)} · ${T.TIPOS[s.tipo]} · ${s.dia} · ${T.ESTADOS[s.estado]}`); if (s.fallo) di('  · ' + s.fallo);
  b('QUÉ PIDE (redactado por la IA)', i && i.resumen); b('SUS PALABRAS', [s.sitio && s.sitio.nombre + ' · ' + s.sitio.dominio, s.pieza && (s.pieza.titulo + ' ' + s.pieza.url).trim(), s.frase && '«' + s.frase.texto + '» ' + (s.frase.fuente || ''), s.motivo !== 'falta' && ((s.tipo === 'frase' ? T.DE_FRASE : T.MOTIVOS).find(m => m[0] === s.motivo) || [])[1], s.texto]); b('EN ESPAÑOL (traducido por la IA)', i && i.traduccion);
  s.pasos.filter(p => p.que === 'responde').forEach(p => b('DESPUÉS AGREGÓ', p.porque)); b('DÓNDE LE PASÓ', x ? ['Pregunta: ' + x.pregunta, 'Clío le mostró ' + x.mostro.length + ' y descartó ' + x.descarto.length + ':'].concat(x.descarto.map(d => '- ' + d.t + ' (' + (T.RAZONES[d.r] || T.RAZONES.otras) + ')')) : 'No incluyó su pregunta.');
  b('QUÉ SE PUDO COMPROBAR (lo hizo el programa)', k && k.l.map(c => (c.ok === true ? '✓ ' : c.ok === false ? '✗ ' : '· ') + c.que)); b('OTRAS PARECIDAS', k && (k.parecidas && k.parecidas.length ? k.parecidas.map(n => 'N.º ' + n).join(', ') : 'Ninguna hasta ahora.')); b('QUÉ CAMBIARÍA (redactado por la IA)', i && i.cambiaria); b('PARA PENSAR ANTES DE DECIDIR (redactado por la IA)', i && i.preguntas);
  b('QUÉ HA PASADO', s.pasos.map(p => `${String(p.cuando).slice(0, 16).replace('T', ' ')} · ${T.QUE[p.que]}${p.estado ? ': ' + T.ESTADOS[p.estado] : ''}${p.quien ? ' · ' + p.quien : ''}${p.que === 'decision' || p.que === 'hecha' ? ' · ' + p.porque : ''}`));
}
(async () => {
  const [que, acto, ...resto] = a, r = resto.indexOf('retener'), texto = (r < 0 ? resto : resto.slice(0, r)).join(' '), ret = r < 0 ? '' : resto.slice(r + 1).join(' ');
  if (!/^\d+$/.test(que || '')) {
    const ver = ['esperan', 'construir', 'decididas'].includes(que) ? que : 'pendientes', j = await pide('?ver=' + ver), P = {}; j.l.forEach(s => (P[s.pais] = P[s.pais] || []).push(s)); di(`\n  Por decidir: ${j.cuantas.pendientes} · Esperan respuesta: ${j.cuantas.esperan} · Por construir: ${j.cuantas.construir} · Decididas: ${j.cuantas.decididas}`);
    for (const p of Object.keys(P).sort((x, y) => P[y].length - P[x].length)) { di('\n  ' + nombre(p).toUpperCase()); P[p].forEach(s => di(`     N.º ${s.n} · ${T.TIPOS[s.tipo]} · ${s.dia}\n        ${corta(s.que)}`)); } if (!j.l.length) di('\n  No hay ninguna aquí.'); else di('\n  Para ver una completa, agrega su número al mismo comando: taller ' + j.l[0].n); return;
  }
  if (!acto) { let s = await pide('/' + que); if (/^(pendiente|falta_saber)$/.test(s.estado)) { di('\n  Reuniendo los antecedentes…'); s = await pide('/' + que + '/preparar', {}); } carpeta(s); if (/^(pendiente|falta_saber)$/.test(s.estado)) di(`\n  Para decidir, agrega al mismo comando:\n     taller ${que} si "por qué"   ·   taller ${que} no "por qué"   ·   taller ${que} saber "qué necesitas saber"`); return; }
  if (!['si', 'sí', 'no', 'saber', 'hecha'].includes(acto)) throw new Error('No conozco «' + acto + '». Puede ser: si, no, saber o hecha.');
  if (acto === 'hecha') { await pide('/' + que + '/hecha', { texto }); return di('  ✓ La número ' + que + ' quedó como construida, y se le avisará a quien la envió.'); }
  const s = await pide('/' + que), d = await pide('/' + que + '/decidir', { decision: acto === 'sí' ? 'si' : acto, porque: texto, rev: s.rev, retener: !!ret, retener_porque: ret }); di(`  ✓ La número ${que} quedó así: ${T.ESTADOS[d.estado]}.${d.sitio && d.estado === 'pertinente' ? ' Clío ya busca en ese sitio.' : d.tarea === 'por_hacer' ? ' Está en la lista por construir.' : ''}`);
})().catch(e => { di('  XX ' + e.message); process.exit(1); });

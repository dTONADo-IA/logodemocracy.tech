// Clío, los seis enfoques: sus fuentes, las reglas fijas que respaldan a la IA y los textos para compartir. Sin red ni IA.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const leer = p => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');
const X = require('../../assets/js/clio-cruces.js');
const f = x => x, N = { prensa: 'Prensa chilena', leyes: 'Proyectos de ley', disc: 'Discusiones', lobby: 'Lobby', votos: 'Votaciones', plazos: 'Plazos', snifa: 'Sanciones' };
const ley = (b, fecha, titulo = 'Protege el río Mapocho') => ({ titulo, boletin: b, fecha, exacta: true, url: 'https://camara.cl/' + b, nota: { texto: 'Proyecto de ley «' + titulo + '»', fuente: 'Cámara' } });
const nota = (fecha, titulo = 'Vecinos denuncian residuos') => ({ titulo, fecha, url: 'https://medio.cl/' + fecha, nota: { texto: 'Noticia: «' + titulo + '»', fuente: 'Medio' } });

test('son seis enfoques, no solo legales, y cada uno mira al menos cuatro fuentes con noticias', () => {
  assert.deepEqual(X.ENFOQUES.map(a => a.id), ['dinero', 'responsables', 'ley', 'personas', 'tiempo', 'control']);
  for (const a of X.ENFOQUES) { assert.ok(a.fuentes.length >= 4, a.id); assert.ok(a.fuentes.includes('prensa'), a.id); assert.ok(a.fuentes.every(x => N[x]), a.id); }
});
test('una fecha cercana es una coincidencia con sus dos enlaces, nunca una causa, y solo con datos del tema', () => {
  const n = nota('2026-05-01'), a = ley('1-01', '2026-06-10'), b = ley('2-01', '2020-01-01'), res = { prensa: { items: [n] }, leyes: { items: [a, b] }, disc: { items: [{ boletin: '2-01', url: 'https://bcn.cl/d' }] } };
  const r = X.cruzar(['prensa', 'leyes', 'disc'], res, [n, a, b], f);
  assert.equal(r.length, 2); assert.ok(r.every(c => c.u.length === 2)); assert.match(r[1].t, /40 días de diferencia/);
  assert.doesNotMatch(JSON.stringify(r), /por eso|causó|debido/); assert.match(X.FALTA, /no prueba/);
  assert.deepEqual(X.cruzar(['prensa', 'leyes', 'disc'], res, [n], f), [], 'lo que no trata del tema no se cruza');
  assert.deepEqual(X.cruzar(['prensa'], { prensa: { error: 'x' } }, [], f), []);
});
test('los plazos se calculan con fechas registradas y no explican por qué', () => {
  const e = (ficha, hitos = []) => ({ meta: { boletin: '7543-12' }, ficha: { titulo: 'Reforma el Código de Aguas', fecha_ingreso: '2011-03-17', ...ficha }, hitos: hitos.map(fecha => ({ fecha })) });
  const p = X.plazos(e({ ley: 21435, fecha_publicacion: '2022-04-06' }, ['2011-03-17', '2011-05-01', '2014-08-01', '2016-11-22', '2022-03-25', '2025-01-01']), '2026-12-28', f);
  assert.match(p.nota.texto, /tardó 11 años$/); assert.match(p.cruce, /5 años y 4 meses, entre el 2016-11-22 y el 2022-03-25/);
  assert.match(X.plazos(e({}, ['2011-03-17']), '2026-12-28', f).nota.texto, /no encontramos su publicación como ley/);
  assert.equal(X.plazos(e({}, ['2011-03-17', '2026-01-01']), '2026-12-28', f).cruce, null, 'con pocos trámites no se habla de pausas');
  assert.equal(X.plazos(e({ fecha_ingreso: null }), '2026-12-28', f), null);
  assert.deepEqual([X.lapso('2026-01-31', '2026-02-10'), X.lapso('2025-01-15', '2026-02-15'), X.lapso('2026-01-01', '2026-01-02')], ['10 días', '1 año y 1 mes', '1 día']);
});
test('para medir plazos se prefieren los proyectos ya votados y el más antiguo', () => {
  const l = [ley('5-01', '2026-11-01'), ley('4-01', '2026-10-01'), { ...ley('3-01', '2023-01-01'), votado: '2024-01-01' }, { ...ley('2-01', '2020-01-01'), votado: '2025-01-01' }, ley('1-01', '2012-01-01')];
  assert.deepEqual(X.paraPlazos(l).map(x => x.boletin), ['2-01', '3-01', '1-01']); assert.deepEqual(X.paraPlazos(l.slice(0, 2)).map(x => x.boletin), ['4-01', '5-01']); assert.deepEqual(X.paraPlazos([]), []);
});
test('los votos se cuentan sin nombrar a nadie', () => {
  const g = (...v) => v.map((voto, i) => ({ id: 'p' + i, nombre: 'Persona ' + i, voto }));
  const l = [{ fecha: '2024-01-01', tema: 'En general', si: 5, no: 1, nominal: g('Si', 'Si', 'Si', 'Si', 'Si', 'No') }, { fecha: '2024-02-01', tema: 'En particular', si: 6, no: 5, nominal: g('Si', 'Si', 'Si', 'No', 'Pareo', 'No') }];
  const t = X.votos(l, 'Ley de aguas', f); assert.match(t[0], /de las 5 personas que votaron en más de una, 1 votó distinto/); assert.match(t[1], /6 a favor y 5 en contra/);
  assert.doesNotMatch(t.join(), /Persona \d/); assert.deepEqual(X.votos(l.slice(0, 1), 'x', f), []);
  assert.match(X.votos([l[0], l[0]], 'x', f)[0], /las 6 personas que votaron en más de una votaron siempre lo mismo\.$/);
});
test('las reglas fijas cuentan reuniones por organización, nunca por persona', () => {
  const a = rep => ({ titulo: 'Autoridad', rep, fecha: '2026-05-01', url: 'https://lobby.cl/' + rep, nota: { texto: 'x', fuente: 'InfoLobby' } });
  const items = [a('Aguas Ejemplo S.A.'), a('AGUAS EJEMPLO S.A.'), a('Juana Pérez Soto'), a('Juana Pérez Soto'), a('Comité Rural Norte')], r = X.cruzar(['lobby'], { lobby: { items } }, items, f);
  assert.equal(r.length, 1); assert.match(r[0].t, /«Aguas Ejemplo S\.A\.» figura como representada en 2 de las 5/); assert.doesNotMatch(JSON.stringify(r), /Juana/);
});
test('todo texto dice la hipótesis, lo encontrado a favor y en contra, lo que no se sabe y sus fuentes', () => {
  const d = { tema: '¿Por qué sube la luz?', hip: 'Alguien gana con esto', decision: 'falta', ia: true, falta: ['Falta el contrato', X.FALTA], hallazgos: [{ t: 'Uno', s: 'favor', u: ['https://a.cl'] }, { t: 'Dos', s: 'contra', u: ['https://b.cl', 'https://a.cl'] }, { t: 'Tres', s: 'contexto', u: ['https://c.cl'] }] };
  for (const x of ['breve', 'video']) { const t = X.texto(x, d); assert.match(t, /Mi hipótesis[\s\S]*Lo que encontré\n• A favor: Uno\.\n• En contra: Dos\.\n• Tres\.[\s\S]*todavía no puedo decidir[\s\S]*Lo que no se sabe[\s\S]*escritas con IA[\s\S]*No ha pasado por revisión[\s\S]*Fuentes:\nhttps:\/\/a\.cl\nhttps:\/\/b\.cl\nhttps:\/\/c\.cl\n$/); }
  const h = X.texto('hilo', d); assert.match(h, /^1\/8 /); assert.match(h, /8\/8 .*No ha pasado por revisión/); assert.match(h, /En contra: Dos\. https:\/\/b\.cl/);
  assert.doesNotMatch(X.texto('breve', { ...d, ia: false }), /con IA/);
});
test('con el camino rápido apagado se pasa directo a las preguntas, y las copias publicadas coinciden', () => {
  assert.match(leer('assets/js/clio-rapida.js'), /if \(!LDModulos\.activo\('clio-rapida'\) \|\| c\.pais\.actual\(\) !== LDPaises\.BASE\) return location\.replace\('#tema\//);
  assert.match(leer('assets/js/clio-app.js'), /activo\('clio-rapida'\) && q\.length >= 5 \? '#investigar\/' : '#tema\/'/);
  for (const a of ['clio-cruces', 'clio-lamina', 'clio-rapida', 'clio-app', 'clio-periodista', 'clio-fichas', 'clio-mesa']) assert.equal(leer(`assets/js/${a}.js`), leer(`public/assets/js/${a}.js`), a);
});
test('los textos de los enfoques están traducidos o en la lista por traducir', () => {
  const lista = JSON.parse(leer('tools/i18n/fuentes/clio.json'));
  for (const l of ['en', 'pt', 'fr', 'de', 'it', 'ru', 'zh', 'ja', 'ar', 'hi', 'sw', 'zu']) {
    const d = JSON.parse(leer(`assets/i18n/${l}/clio.json`));
    for (const a of X.ENFOQUES) for (const t of [a.nombre, a.frase, a.tutor]) assert.ok(d[t] || lista.includes(t), l + ': ' + t);
  }
});

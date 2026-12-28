// Clío, los cinco análisis: cruzan fuentes con reglas fijas, no nombran a personas y dicen qué falta. Sin red ni IA.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const leer = p => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');
const X = require('../../assets/js/clio-cruces.js');
const f = x => x, N = { prensa: 'Prensa chilena', leyes: 'Proyectos de ley', disc: 'Discusiones', lobby: 'Lobby', votos: 'Votaciones', plazos: 'Plazos', snifa: 'Sanciones' };
const ley = (b, fecha, titulo = 'Protege el río Mapocho') => ({ titulo, boletin: b, fecha, exacta: true, url: 'https://camara.cl/' + b, nota: { texto: 'Proyecto de ley «' + titulo + '»', fuente: 'Cámara' } });
const nota = (fecha, titulo = 'Vecinos denuncian residuos') => ({ titulo, fecha, url: 'https://medio.cl/' + fecha, nota: { texto: 'Noticia: «' + titulo + '»', fuente: 'Medio' } });

test('son cinco análisis y cada uno cruza al menos dos fuentes', () => {
  assert.equal(X.ANALISIS.length, 5); assert.equal(new Set(X.ANALISIS.map(a => a.id)).size, 5);
  for (const a of X.ANALISIS) { assert.ok(a.fuentes.length >= 2, a.id); assert.ok(a.fuentes.every(x => N[x]), a.id); }
});
test('una fecha cercana es una coincidencia con sus dos enlaces, nunca una causa', () => {
  const n = nota('2026-05-01'), r = X.cruzar('dicho', { prensa: { items: [n] }, leyes: { items: [ley('1-01', '2026-06-10'), ley('2-01', '2020-01-01')] }, disc: { items: [{ boletin: '2-01', url: 'https://bcn.cl/d' }] } }, [n], N, f);
  assert.equal(r.coincide.length, 2); assert.ok(r.coincide.every(c => c.u.length === 2)); assert.match(r.coincide[1].t, /40 días de diferencia/);
  assert.match(r.falta.join(' '), /no prueba que una haya causado/); assert.doesNotMatch(JSON.stringify(r.coincide), /por eso|causó|debido/);
});
test('si una fuente falla, el resultado sale igual y la nombra', () => {
  const r = X.cruzar('dicho', { prensa: { error: 'x' }, leyes: { items: [ley('1-01', '2026-06-10')] }, disc: { buscando: true } }, [ley('1-01', '2026-06-10')], N, f);
  assert.equal(r.consta.length, 1); assert.match(r.falta[0], /Prensa chilena, Discusiones/);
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
test('las reuniones se cuentan por organización, nunca por persona', () => {
  const a = (rep, fecha = '2026-05-01') => ({ titulo: 'Autoridad', rep, fecha, url: 'https://lobby.cl/' + rep, nota: { texto: 'x', fuente: 'InfoLobby' } });
  const r = X.cruzar('reuniones', { lobby: { items: [a('Aguas Ejemplo S.A.'), a('AGUAS EJEMPLO S.A.'), a('Juana Pérez Soto'), a('Juana Pérez Soto'), a('Comité Rural Norte')] }, leyes: { items: [ley('1-01', '2026-05-20'), ley('2-01', '2026-04-20'), ley('3-01', '2026-07-20')] } }, [], N, f);
  assert.equal(r.coincide.length, 2); assert.match(r.coincide[0].t, /«Aguas Ejemplo S\.A\.» figura como representada en 2 de las 5/); assert.match(r.coincide[1].t, /5 de las 5 audiencias .* a 30 días o menos/);
  assert.doesNotMatch(JSON.stringify(r.coincide.map(x => x.t)), /Juana/);
});
test('todo texto separa lo que consta, el cruce y lo que no se sabe, con sus fuentes', () => {
  const n = nota('2026-05-01'), r = X.cruzar('dicho', { prensa: { items: [n] }, leyes: { items: [ley('1-01', '2026-06-10')] }, disc: { items: [] } }, [n], N, f), d = { tema: 'El río Mapocho', nombre: X.ANALISIS[0].nombre, ...r };
  for (const x of ['breve', 'video']) { const t = X.texto(x, d); assert.match(t, /Lo que consta[\s\S]*Al cruzar los datos[\s\S]*Lo que no se sabe[\s\S]*No ha pasado por revisión[\s\S]*Fuentes:\nhttps:/); }
  const h = X.texto('hilo', d); assert.match(h, /^1\/5 /); assert.match(h, /medio\.cl/); assert.match(h, /5\/5 .*No ha pasado por revisión/);
  assert.doesNotMatch(X.texto('breve', { ...d, coincide: [] }), /Al cruzar/);
});
test('con el camino rápido apagado se pasa directo a las preguntas, y las copias publicadas coinciden', () => {
  assert.match(leer('assets/js/clio-rapida.js'), /if \(!LDModulos\.activo\('clio-rapida'\) \|\| c\.pais\.actual\(\) !== LDPaises\.BASE\) return location\.replace\('#tema\//);
  assert.match(leer('assets/js/clio-app.js'), /activo\('clio-rapida'\) && q\.length >= 5 \? '#caminos\/' : '#tema\/'/);
  for (const a of ['clio-cruces', 'clio-lamina', 'clio-rapida', 'clio-app']) assert.equal(leer(`assets/js/${a}.js`), leer(`public/assets/js/${a}.js`), a);
});
test('los análisis están en los 12 idiomas', () => {
  for (const l of ['en', 'pt', 'fr', 'de', 'it', 'ru', 'zh', 'ja', 'ar', 'hi', 'sw', 'zu']) {
    const d = JSON.parse(leer(`assets/i18n/${l}/clio.json`));
    for (const a of X.ANALISIS) for (const t of [a.nombre, a.frase]) assert.ok(d[t], l + ': ' + t);
    for (const t of ['¿Cómo quieres investigarlo?', 'Al cruzar los datos', 'Imagen para compartir', 'Seguir investigando con estos datos']) assert.ok(d[t], l + ': ' + t);
  }
});

// Argos: nace apagado, no guarda motivos de ausencia, no pone notas y dice qué falta. Sin red ni base de datos.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..', '..'), leer = p => fs.readFileSync(path.join(raiz, p), 'utf8');
const A = require(path.join(raiz, 'logodemocracy-api/src/services/argos/camara.js'));
const dip = id => `<Diputado><Id>${id}</Id><Nombre>ANA MARÍA</Nombre><ApellidoPaterno>PÉREZ</ApellidoPaterno><ApellidoMaterno>SOTO</ApellidoMaterno></Diputado>`;
const JUST = '<Justificacion Valor="19"><Nombre>Licencia médica (Art. 42)</Nombre></Justificacion>';
const asis = (id, t, j = '') => `<Asistencia><TipoAsistencia Valor="0">${t}</TipoAsistencia>${j}${dip(id)}</Asistencia>`;
const PERSONAS = `<X><DiputadoPeriodo><Diputado><Id>1</Id><Nombre>ANA MARÍA</Nombre><ApellidoPaterno>PÉREZ</ApellidoPaterno><ApellidoMaterno>SOTO</ApellidoMaterno><Militancias><Militancia><FechaInicio>2022-03-11T00:00:00</FechaInicio><FechaTermino>2026-03-10T23:59:59</FechaTermino><Partido><Nombre>Antes</Nombre></Partido></Militancia><Militancia><FechaInicio>2026-03-11T00:00:00</FechaInicio><FechaTermino>2030-03-10T23:59:59</FechaTermino><Partido><Nombre>Ahora</Nombre></Partido></Militancia></Militancias></Diputado><Distrito><Numero>7</Numero><Comunas><Comuna><Numero>1</Numero><Nombre>QUILPUÉ</Nombre></Comuna></Comunas></Distrito></DiputadoPeriodo></X>`;

test('lee a cada persona con su partido vigente y su distrito', () => {
  assert.deepEqual(A._leerPersonas(PERSONAS, '2026-12-27'), [{ id: '1', nombre: 'Ana María Pérez Soto', partido: 'Ahora', distrito: 7 }]);
});
test('cuenta la justificación, pero nunca guarda el motivo', () => {
  const a = A._leerAsistencia('<L>' + asis(1, 'Asiste') + asis(2, 'No Asiste', JUST) + asis(3, 'No Asiste') + asis(4, 'Asiste', JUST) + '</L>');
  assert.deepEqual(a, { si: ['1', '4'], just: ['2'], sin: ['3'] });
  assert.ok(!/licencia|m[eé]dica/i.test(JSON.stringify(a)));
});
test('los votos usan palabras claras y conservan lo desconocido', () => {
  const v = (id, o) => `<Voto>${dip(id)}<OpcionVoto Valor="1">${o}</OpcionVoto></Voto>`;
  assert.deepEqual(A._leerVotos('<Votos>' + v(1, 'Afirmativo') + v(2, 'En Contra') + v(3, 'No Vota') + v(4, 'Otra') + '</Votos>'), { 1: 'A favor', 2: 'En contra', 3: 'No votó', 4: 'Otra' });
});
test('la ficha cuenta solo las sesiones en que la persona figura, sin nota ni porcentaje', () => {
  const s = (id, f, x) => ({ id, n: id, f, tipo: 'Ordinaria', si: [], just: [], sin: [], ...x });
  const f = A._armarFicha({ id: '1', nombre: 'Ana' }, { t: 0, faltan: 2, sinPublicar: 1, s: [s('3', '2026-05-03', { sin: ['1'] }), s('2', '2026-05-02', { si: ['1'] }), s('1', '2026-05-01', { si: ['9'] })] }, { t: 0, faltan: 0, l: [{ id: '8', f: '2026-05-03', tema: 'Boletín N° 18594-25', si: 1, no: 0, abst: 0, v: { 9: 'A favor' } }] });
  assert.deepEqual([f.asistencia.sesiones, f.asistencia.asistio, f.asistencia.sin_justificacion, f.asistencia.sin_leer, f.asistencia.sin_publicar], [2, 1, 1, 2, 1]);
  assert.deepEqual([f.votos.lista[0].voto, f.votos.lista[0].boletin], [null, '18594-25']);
  assert.ok(!/nota|puntaje|porcentaje|pct|ranking/i.test(Object.keys({ ...f, ...f.asistencia, ...f.votos }).join()));
});
test('si la Cámara falla en parte, lo dice; si falla en todo, responde 502', async () => {
  const antes = global.fetch, r = (ok, t) => ({ ok, status: ok ? 200 : 500, text: async () => t });
  try {
    A._olvidar();
    global.fetch = async u => /retornarDiputados/.test(u) ? r(true, PERSONAS) : /SesionesXAnno/.test(u) ? r(true, (u.endsWith('=' + new Date().getFullYear()) ? ['5', '6', '7'] : []).map(i => `<Sesion><Id>${i}</Id><Numero>${i}</Numero><FechaInicio>2026-04-0${i}T10:00:00</FechaInicio><Tipo>Ordinaria</Tipo><Estado>Celebrada</Estado></Sesion>`).join('')) : /SesionId=5/.test(u) ? r(true, asis(1, 'Asiste')) : /SesionId=6/.test(u) ? r(true, '<X/>') : r(false, '');
    const f = await A.ficha('1'); assert.deepEqual([f.asistencia.asistio, f.asistencia.sin_publicar, f.asistencia.sin_leer, f.votos], [1, 1, 1, null]);
    await assert.rejects(A.ficha('99'), e => e.status === 404); await assert.rejects(A.ficha('1;x'), e => e.status === 400);
    A._olvidar(); global.fetch = async () => r(false, ''); await assert.rejects(A.ficha('1'), e => e.status === 502);
  } finally { global.fetch = antes; A._olvidar(); }
});
test('la página avisa que es un piloto, no la indexan los buscadores y no promete evaluar', () => {
  const h = leer('pages/argos.html'), js = leer('assets/js/argos.js');
  for (const p of ['pages/argos.html', 'assets/js/argos.js', 'assets/css/argos.css']) assert.equal(leer(p), leer('public/' + p));
  assert.match(h, /noindex/); assert.match(h, /revisión legal/);
  assert.ok(!/comuna/i.test(js), 'las comunas del registro son de los distritos antiguos');
  assert.match(js, /No evalúa si alguien trabaja bien o mal/); assert.match(js, /no muestra los motivos/);
  assert.ok(!/ranking|%'/i.test(js));
  assert.match(leer('modules/modulosSitio.js'), /id: 'argos', nueva: true.*api: \['\/api\/argos'\]/);
});

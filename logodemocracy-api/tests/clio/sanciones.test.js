// Sanciones ambientales: solo lo firme, sin cargos absueltos ni nombres de personas naturales.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../../src/services/clio/sancionesLector');
const { buscarSanciones } = require('../../src/services/clio/sanciones');

const fila = (id, unidad, titular) => `<tr><td data-label="#">1</td><td data-label="Expediente" nowrap><a href="/Sancionatorio/Ficha/${id}">D-00${id}-2020</a></td>
<td data-label="Unidad Fiscalizable"><ul><li>${unidad}</li></ul></td><td data-label="Nombre Razon Social"><ul><li>${titular}</li></ul></td>
<td data-label="Categoria">Agroindustrias</td><td data-label="Region">Regi&#243;n Metropolitana</td><td data-label="Multa"><i>$ 1.227,20</i></td>
<td data-label="PagoMulta">Pendiente</td><td data-label="Detalle"><a href="/RegistroPublico/Ficha/${id}">Ver</a></td></tr>`;
const hecho = (t, sancion) => `<tr><td>1</td><td>${t}</td><td>RCA</td><td>a)</td><td>Graves e) x</td><td>${sancion}</td><td>5</td></tr>`;
const ficha = `Fecha Inicio : 19-11-2018 Fecha Término: 30-09-2021 Estado: Terminado - Sanción Multa: 5
<li><a href="/UnidadFiscalizable/Ficha/9">PLANTA</a><br /> Til til - Regi&#243;n Metropolitana</li>
<table><tr><th>Hecho</th><th>Sanción</th></tr>${hecho('Descarga de residuos al río Mapocho por Juan Pérez Soto.', 'Multa')}${hecho('Emitir olores molestos.', 'Absolución')}</table>`;

test('el registro junta filas repetidas y no conserva nombres de personas naturales', () => {
  const l = L.leerListado('<table>' + fila(1, 'PLANTEL DE JUAN PEREZ SOTO', 'JUAN ANDRÉS PÉREZ SOTO') + fila(1, 'PLANTEL DE JUAN PEREZ SOTO', 'AGRICOLA SUR LTDA') + fila(2, 'PLANTA NORTE', 'NORTE S.A.') + '</table>');
  assert.equal(l.length, 2);
  assert.deepEqual([l[0].titulares, l[0].personas, l[0].multa_uta, l[0].region], [['AGRICOLA SUR LTDA'], 1, 1227.2, 'Región Metropolitana']);
  assert.doesNotMatch(JSON.stringify(l), /P[EÉ]REZ/i);
});

test('la ficha deja fuera los cargos absueltos y quita nombres de los textos', () => {
  const f = L.leerFicha(ficha, ['JUAN ANDRES PEREZ SOTO']);
  assert.deepEqual([f.inicio, f.termino, f.comunas, f.hechos.length], ['2018-11-19', '2021-09-30', ['Til til'], 1]);
  assert.match(f.hechos[0].hecho, /río Mapocho/); assert.doesNotMatch(f.hechos[0].hecho, /Pérez/);
});

test('la búsqueda pone primero lo más preciso, sin exigir tildes ni plurales', () => {
  const r = buscarSanciones(['contaminacion', 'rio mapocho']);
  assert.ok(r.copiado && r.sanciones.length <= 40);
  assert.throws(() => buscarSanciones(['de la']), e => e.status === 400);
  assert.equal(buscarSanciones(['xyzzy inexistente']).total, 0);
  assert.ok(buscarSanciones(['olor']).total >= buscarSanciones(['olores molestos']).total && buscarSanciones(['olores']).total > 0);
});

test('«río» no coincide con la Región de Los Ríos, y «ruido» encuentra las fichas de presión sonora', () => {
  assert.ok(buscarSanciones(['Los Ríos']).total > 0);
  assert.ok(buscarSanciones(['río']).sanciones.every(s => /r[ií]o/i.test(JSON.stringify([s.unidad, s.comunas, s.titulares, s.hecho])) || s.otros_hechos));
  assert.match(buscarSanciones(['ruidos molestos']).sanciones[0].hecho, /sonora|ruido|dB/i);
});

test('la copia incluida no trae cargos absueltos y cada sanción enlaza a su ficha oficial', () => {
  const d = require('../../src/services/clio/data/sanciones.json');
  assert.ok(d.sanciones.length > 1000);
  assert.ok(d.sanciones.every(s => s.hechos.every(h => !/absol/i.test(h.sancion))));
  assert.match(buscarSanciones(['ruido']).sanciones[0].url, /^https:\/\/snifa\.sma\.gob\.cl\/RegistroPublico\/Ficha\/\d+$/);
});

test('la copia no lleva patentes de vehículos de personas naturales', () => {
  const { sanciones } = require('../../src/services/clio/data/sanciones.json');
  for (const x of sanciones.filter(x => x.personas)) assert.doesNotMatch(x.unidad, /^UNIDAD MÓVIL \S+ \S/, String(x.id));
});

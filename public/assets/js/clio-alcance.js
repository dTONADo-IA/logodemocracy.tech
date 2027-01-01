/* Clío · Qué alcanza en cada país (1 de enero de 2027)
   Un solo lugar para decirlo: lo usan la portada de Clío, la página de cada país, «Cómo funciona Clío» y «Las fuentes de Clío».
   Regla: en «si» va solo lo que Clío consulta sola y ya respondió desde el sitio publicado. Lo demás va en «no» o en «ojo».
   Al conectar algo nuevo se cambia aquí y se corre: node tools/clio/fuentes.js */
(function (raiz, crear) { if (typeof module === 'object' && module.exports) module.exports = crear(); else raiz.ClioAlcance = crear(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var SI = {
    buscar: 'La prensa, los sitios oficiales y los centros de estudio de este país.',
    pagos: 'Los pagos del Estado a empresas e instituciones.', contratos: 'El registro nacional de contratos.', federales: 'El registro de contratos del gobierno federal.', publicos: 'El registro de contratos públicos.',
    congreso: 'Los proyectos de ley, sus trámites y cómo votó cada parlamentario.', proyectos: 'Los proyectos de ley.', leyes: 'El registro de leyes aprobadas.', diario: 'El diario oficial del gobierno federal.',
    lobby: 'Las reuniones de lobby con autoridades.', sanciones: 'Las sanciones ambientales.', campamentos: 'El catastro de campamentos.', desempleo: 'La cifra oficial de desempleo.'
  };
  var NO = { contratos: 'Los contratos, uno por uno.', proyectos: 'Los proyectos de ley.', votos: 'Cómo votó cada parlamentario.', lobby: 'Las reuniones con autoridades.', sanciones: 'Las sanciones ambientales.', desempleo: 'La cifra oficial de desempleo.', estados: 'Los registros propios de cada estado.' };
  var TRADUCE = { en: 'Las fuentes vienen en inglés. Puedes pedir la traducción de cada pieza.', pt: 'Las fuentes vienen en portugués. Puedes pedir la traducción de cada pieza.', fr: 'Las fuentes vienen en francés. Puedes pedir la traducción de cada pieza.' };
  var BASICO = ['contratos', 'proyectos', 'votos', 'lobby', 'sanciones'], SIN = function (l, x) { return l.filter(function (k) { return x.indexOf(k) < 0; }); };
  var D = {
    CL: { si: ['buscar', 'pagos', 'congreso', 'lobby', 'sanciones', 'campamentos', 'desempleo'], no: ['contratos'], ojo: ['Es donde Clío más alcanza.', 'El registro de lobby parte a fines de 2014 y llega con semanas de retraso.', 'Los pagos son del gobierno central. Faltan muchos gastos de las municipalidades.'] },
    AR: { si: ['buscar', 'desempleo'], no: BASICO, ojo: [] },
    ES: { si: ['buscar', 'desempleo'], no: BASICO, ojo: [] },
    BR: { si: ['buscar', 'contratos', 'desempleo'], no: SIN(BASICO, ['contratos']), ojo: ['El registro de contratos a veces no responde.'], lengua: 'pt' },
    CO: { si: ['buscar', 'contratos', 'desempleo'], no: SIN(BASICO, ['contratos']), ojo: [] },
    PY: { si: ['buscar', 'contratos', 'proyectos', 'desempleo'], no: SIN(BASICO, ['contratos', 'proyectos']), ojo: [] },
    PE: { si: ['buscar', 'desempleo'], no: SIN(BASICO, ['proyectos']), ojo: ['Estamos probando los proyectos de ley del Congreso. Faltan los de la Cámara de Diputados y del Senado.'] },
    EC: { si: ['buscar', 'desempleo'], no: BASICO, ojo: ['El registro de contratos no respondió cuando lo probamos.'] },
    UY: { si: ['buscar', 'desempleo'], no: BASICO, ojo: [] },
    VE: { si: ['buscar'], no: BASICO.concat('desempleo'), ojo: ['Se investiga solo desde fuera del país, para cuidar a quien pregunta.', 'Muchos datos oficiales no se publican o no se pueden abrir. Aquí la prensa y las organizaciones pesan más: conviene comparar dos.', 'La última cifra de desempleo es de 2020. Por eso Clío no la muestra.'] },
    DO: { si: ['buscar', 'desempleo'], no: BASICO, ojo: [] },
    US: { si: ['buscar', 'federales', 'diario', 'desempleo'], no: SIN(BASICO, ['contratos']).concat('estados'), ojo: [], lengua: 'en' },
    GB: { si: ['buscar', 'publicos', 'proyectos', 'desempleo'], no: SIN(BASICO, ['contratos', 'proyectos']), ojo: [], lengua: 'en' },
    AU: { si: ['buscar', 'leyes', 'desempleo'], no: BASICO.concat('estados'), ojo: [], lengua: 'en' },
    FR: { si: ['buscar', 'publicos', 'desempleo'], no: SIN(BASICO, ['contratos']), ojo: [], lengua: 'fr' }
  };
  function de(p) {
    var x = D[p]; if (!x) return null;
    return { si: x.si.map(function (k) { return SI[k]; }), no: x.no.map(function (k) { return NO[k]; }), ojo: x.ojo.concat(x.lengua ? [TRADUCE[x.lengua]] : []), claves: x.si };
  }
  // h: el nivel de los títulos, para que calce con la página donde va.
  function html(p, h) {
    var x = de(p), t = h || 'h3'; if (!x) return '<p>Clío todavía no busca sola en este país. Te lleva a sitios internacionales y tú guardas lo que encuentres. No verás datos de Chile.</p>';
    function l(n, a, c) { return a.length ? '<' + t + '>' + n + '</' + t + '><ul class="al-l al-' + c + '">' + a.map(function (y) { return '<li>' + y + '</li>'; }).join('') + '</ul>' : ''; }
    return '<div class="al">' + l('Lo que consulta sola', x.si, 'si') + l('Lo que todavía no consulta', x.no, 'no') + l('Ten en cuenta', x.ojo, 'ojo') + '</div>';
  }
  return { de: de, html: html, IDS: Object.keys(D), textos: function () { var l = []; [SI, NO, TRADUCE].forEach(function (o) { Object.keys(o).forEach(function (k) { l.push(o[k]); }); }); Object.keys(D).forEach(function (p) { l = l.concat(D[p].ojo); }); return l.concat('Lo que consulta sola', 'Lo que todavía no consulta', 'Ten en cuenta').filter(function (x, i, a) { return a.indexOf(x) === i; }); } };
});

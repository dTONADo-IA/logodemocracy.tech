/* Talento: un caso de trabajo resuelto con el algoritmo del cartero (función «talento»).
   Reglas puras, sin pantalla, red ni IA: las respuestas de las dos IA están escritas a mano y dependen de lo que la persona lleva.
   Idea central: separar lo que mejoró la herramienta de lo que la persona hace después sin ella. */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica(); else raiz.LDTalento = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var ETAPAS = ['intento', 'encargo', 'ficha', 'revision', 'comprobar', 'explicar', 'solo', 'cierre', 'espejo'];
  var MIN_GRUPO = 10; // La empresa no ve resultados de grupos más chicos.
  var CASO = {
    pregunta: 'Los pedidos atrasados subieron de 40 a 60 en un mes. ¿Contratarías más repartidores?',
    datos: [
      { id: 'atrasos', texto: 'Pedidos atrasados: 40 en octubre y 60 en noviembre.' },
      { id: 'costo', texto: 'Un repartidor más cuesta $700.000 al mes.' },
      { id: 'reclamo', texto: 'Un cliente importante reclamó por correo.' },
      { id: 'total', texto: 'Pedidos entregados en total: 1.000 en octubre y 2.000 en noviembre.' }
    ],
    tasas: [4, 3]
  };
  var SOLO = {
    pregunta: 'En la bodega hubo 8 accidentes en octubre y 12 en noviembre. ¿Empeoró la seguridad?',
    dato: 'Horas trabajadas en la bodega: 4.000 en octubre y 8.000 en noviembre.'
  };
  var MIRADAS = [
    { id: 'total', texto: '¿Pregunté o miré sobre qué total se cuenta?' },
    { id: 'proporcion', texto: '¿Distinguí entre cantidad y proporción?' },
    { id: 'falta', texto: '¿Dije qué me faltaba saber antes de decidir?' }
  ];

  function fallo(t) { var e = new Error(t); e.regla = true; return e; }
  function en(e, etapa) { if (e.etapa !== etapa) throw fallo('Ese paso no corresponde todavía.'); }
  function texto(x, min) {
    var t = String(x == null ? '' : x).trim();
    if (t.length < min) throw fallo('Escribe un poco más: al menos ' + min + ' caracteres.');
    if (t.length > 1200) throw fallo('Es muy largo: máximo 1.200 caracteres.');
    return t;
  }
  function crear() { return { etapa: 'intento', intento: '', llevados: [], vueltas: 0, prediccion: '', explicacion: '', solo: { falta: '', conclusion: '' }, espejo: {} }; }
  function lleva(e, id) { return e.llevados.indexOf(id) >= 0; }

  function intentar(e, t) { en(e, 'intento'); e.intento = texto(t, 20); e.etapa = 'encargo'; }
  function encargar(e, ids) {
    en(e, 'encargo');
    var v = CASO.datos.map(function (d) { return d.id; }).filter(function (id) { return (ids || []).indexOf(id) >= 0; });
    if (v.indexOf('atrasos') < 0) throw fallo('Sin el dato de los atrasos, la IA no sabrá cuál es el problema.');
    e.llevados = v; e.vueltas++; e.etapa = 'ficha';
  }
  function ficha(e) {
    var t = lleva(e, 'total');
    return {
      tecnica: t
        ? 'Diagnóstico de nivel de servicio. Variable: atrasos sobre pedidos entregados. Comparar la tasa de ambos meses, no el conteo. Verificar si la demanda duplicada explica el alza antes de ampliar dotación.'
        : 'Diagnóstico de capacidad de última milla. El conteo de atrasos crece 50% intermensual. Supuesto: volumen de pedidos constante. Recomendación preliminar: ampliar dotación de reparto.',
      simple: t
        ? 'No mires solo cuántos pedidos llegaron tarde. Mira cuántos llegaron tarde de cada 100 que entregaste.'
        : 'Hay más atrasos que antes. Si vendiste lo mismo que el mes pasado, te faltan manos. Ojo: estoy suponiendo que vendiste lo mismo.',
      extra: [lleva(e, 'costo') ? 'Consideré el costo de contratar.' : '', lleva(e, 'reclamo') ? 'Un solo reclamo muestra un caso, no una tendencia.' : ''].filter(Boolean)
    };
  }
  // Antes de abrir la revisión, la persona dice qué espera que falle: así juzga y no solo transporta.
  function llevarARevision(e, prediccion) { en(e, 'ficha'); e.prediccion = texto(prediccion, 10); e.etapa = 'revision'; }
  function revision(e) {
    return lleva(e, 'total')
      ? { falta: null, tecnica: 'La comparación por tasa es correcta. Límite: aunque la tasa baje, hay 20 pedidos atrasados más, y no se sabe si se concentran en una zona u horario.', simple: 'La cuenta está bien planteada. Pero no olvides que 60 pedidos llegaron tarde: que la proporción baje no significa que no haya nada que arreglar.' }
      : { falta: 'total', tecnica: 'Objeción: el diagnóstico compara conteos sin denominador. El supuesto de volumen constante no tiene respaldo. No se puede concluir falta de capacidad.', simple: 'Decir «60 atrasos» no basta. ¿60 de cuántos? No es lo mismo 60 de 100 que 60 de 10.000. Falta ese dato.' };
  }
  function volver(e) { en(e, 'revision'); if (!revision(e).falta) throw fallo('La revisión no pidió más datos.'); e.etapa = 'encargo'; }
  function irAComprobar(e) { en(e, 'revision'); if (revision(e).falta) throw fallo('La segunda IA pidió un dato. Llévalo antes de seguir.'); e.etapa = 'comprobar'; }
  function numero(x) { var t = String(x == null ? '' : x).trim().replace('%', '').replace(',', '.'); return t === '' ? NaN : Number(t); }
  function comprobar(e, a, b) {
    en(e, 'comprobar');
    if (numero(a) !== CASO.tasas[0] || numero(b) !== CASO.tasas[1]) throw fallo('Esa cuenta no calza. Divide los atrasados por el total del mismo mes y multiplica por 100.');
    e.etapa = 'explicar';
  }
  function palabras(t) { return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9]+/g) || []; }
  function copia(t, fuente) {
    var a = palabras(t), b = ' ' + palabras(fuente).join(' ') + ' ';
    for (var i = 0; i + 7 <= a.length; i++) if (b.indexOf(' ' + a.slice(i, i + 7).join(' ') + ' ') >= 0) return true;
    return false;
  }
  function explicar(e, t) {
    en(e, 'explicar'); t = texto(t, 30); var f = ficha(e), r = revision(e);
    if ([f.tecnica, f.simple, r.tecnica, r.simple].some(function (x) { return copia(t, x); })) throw fallo('Una parte está copiada de la IA. Cuéntalo como se lo dirías a alguien de tu equipo.');
    e.explicacion = t; e.etapa = 'solo';
  }
  function pedirDato(e, t) { en(e, 'solo'); e.solo.falta = texto(t, 10); e.etapa = 'cierre'; }
  function concluir(e, t) { en(e, 'cierre'); e.solo.conclusion = texto(t, 20); e.etapa = 'espejo'; }
  function mirar(e, id, momento, si) {
    en(e, 'espejo');
    if (!MIRADAS.some(function (m) { return m.id === id; }) || ['antes', 'despues'].indexOf(momento) < 0) throw fallo('No encontramos esa pregunta.');
    (e.espejo[id] = e.espejo[id] || {})[momento] = !!si;
  }
  // Lo que vería la empresa: solo cuántas personas, nunca textos ni nombres, y nada si el grupo es chico.
  function paraEmpresa(personas) {
    if (!Array.isArray(personas) || personas.length < MIN_GRUPO) return { personas: null, motivo: 'Grupo de menos de ' + MIN_GRUPO + ' personas.' };
    return { personas: personas.length, miradas: MIRADAS.map(function (m) {
      function n(k) { return personas.filter(function (p) { return p.espejo && p.espejo[m.id] && p.espejo[m.id][k]; }).length; }
      return { id: m.id, antes: n('antes'), despues: n('despues') };
    }) };
  }
  return { ETAPAS: ETAPAS, MIN_GRUPO: MIN_GRUPO, CASO: CASO, SOLO: SOLO, MIRADAS: MIRADAS, crear: crear, intentar: intentar, encargar: encargar, ficha: ficha,
    llevarARevision: llevarARevision, revision: revision, volver: volver, irAComprobar: irAComprobar, comprobar: comprobar, explicar: explicar,
    pedirDato: pedirDato, concluir: concluir, mirar: mirar, paraEmpresa: paraEmpresa };
});

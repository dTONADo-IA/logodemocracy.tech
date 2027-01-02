// logodemocracy-api/src/services/rf/hypothesisEngine.js
//
// Motor determinista de la hipótesis de aprendizaje
// (contrato docs/contracts/rey-filosofo/hipotesis-aprendizaje-v1.md).
//
//   evidencia (LearningEvidence)  →  hipótesis  →  pedagogía del tutor
//
// Reglas de diseño:
//   - Función pura: misma evidencia ⇒ mismo resultado. Sin Date.now(),
//     sin azar, sin llamadas a modelos.
//   - No inventa números: los estados son palabras y cada hipótesis
//     trae su "porqué" en lenguaje simple, con la evidencia que la sostiene.
//   - Los Microtests solo abren la hipótesis (estado "inicial").
//     Lo que la sostiene o la pone en revisión es la práctica:
//     las interacciones con el tutor sobre textos reales.
//   - La palabra de la persona pesa más que la inferencia: una hipótesis
//     cuestionada no se usa para adaptar al tutor.

'use strict';

var RULE_VERSION = 'hipotesis-1.10.1';
var mathHypothesis = require('./mathHypothesis');
var comparisonHypothesis = require('./comparisonHypothesis');
var readingHypothesis = require('./readingHypothesis');
var curiosityHypothesis = require('./curiosityHypothesis');
var viajeHypothesis = require('./viajeHypothesis');
var cicloHypothesis = require('./cicloHypothesis');
var zona = require('./zona');

// ─────────────────────────────────────────────────────────────
// Catálogo de dimensiones (alineado con la metadata de Microtests)
// ─────────────────────────────────────────────────────────────

var DIMENSIONS = {
  entrada_al_contenido: {
    titulo: 'Cómo entras a un contenido',
    verbo: 'Entras mejor a un tema',
    eleccion: 'elegiste entrar',
    indicadores: {
      ejemplo: 'por ejemplos concretos',
      principio: 'por la idea general o la regla que lo ordena',
      analogia: 'comparándolo con algo que ya conoces',
      secuencia: 'paso a paso, en orden'
    }
  },
  reconstruccion_de_funcion: {
    titulo: 'Cómo reconstruyes para qué sirve una parte',
    verbo: 'Para entender qué papel cumple una parte, tiendes a partir',
    eleccion: 'elegiste partir',
    indicadores: {
      marcador: 'de las señales explícitas del texto',
      contenido: 'de lo que esa parte dice y permite hacer',
      posicion: 'del lugar que ocupa dentro del conjunto',
      contraste: 'de la comparación con otras partes'
    }
  },
  deteccion_de_premisas_ocultas: {
    titulo: 'Cómo buscas lo que un razonamiento da por supuesto',
    verbo: 'Para encontrar lo que un razonamiento da por supuesto, tiendes a partir',
    eleccion: 'elegiste partir',
    indicadores: {
      vinculo: 'del vínculo lógico que falta entre lo dicho y la conclusión',
      contenido: 'de lo que afirman las premisas y la conclusión',
      ejemplo: 'de un caso concreto que ponga a prueba la conclusión',
      contraste: 'de la comparación con explicaciones alternativas'
    }
  }
};

var TESTS = {
  brujula: { nombre: 'Brújula', dimension: 'entrada_al_contenido' },
  reconstruccion_function_1: { nombre: 'Reconstrucción de función 1', dimension: 'reconstruccion_de_funcion' },
  reconstruccion_function_2: { nombre: 'Reconstrucción de función 2', dimension: 'reconstruccion_de_funcion' },
  premisa_oculta_1: { nombre: 'Premisa oculta 1', dimension: 'deteccion_de_premisas_ocultas' },
  premisa_oculta_2: { nombre: 'Premisa oculta 2', dimension: 'deteccion_de_premisas_ocultas' },
  // Segunda vuelta (crecimiento.js): tres preguntas nuevas, solo cuando la práctica o la persona dan una razón.
  repaso_entrada: { nombre: 'Brújula, segunda vuelta', dimension: 'entrada_al_contenido' },
  repaso_funcion: { nombre: 'Reconstrucción de función, segunda vuelta', dimension: 'reconstruccion_de_funcion' },
  repaso_premisa: { nombre: 'Premisa oculta, segunda vuelta', dimension: 'deteccion_de_premisas_ocultas' }
};

// Escalera de ayuda (ver contrato §3).
var HELP_LEVELS = {
  0: 'sin ayuda',
  1: 'con una pista u orientación',
  2: 'con apoyo guiado (ejemplo, analogía, idea general o paso a paso)',
  3: 'con una explicación completa'
};

var ZONES = {
  autonomia: {
    nombre: 'Autonomía',
    texto: 'Comprendes estas ideas por tu cuenta.'
  },
  zdp: {
    nombre: 'Zona de desarrollo próximo',
    texto: 'Lo logras con un apoyo moderado: una pista, un ejemplo o una comparación. Aquí es donde más se aprende.'
  },
  apoyo_alto: {
    nombre: 'Apoyo alto',
    texto: 'Por ahora lo logras cuando recibes una explicación completa.'
  },
  fuera_de_alcance: {
    nombre: 'Todavía fuera de alcance',
    texto: 'Por ahora estas ideas no se lograron ni con apoyo. Conviene volver a ellas desde otra entrada o con un texto previo.'
  }
};

// Orden de desempate entre zonas: gana la más reciente; si no, este orden.
var ZONE_ORDER = ['zdp', 'apoyo_alto', 'autonomia', 'fuera_de_alcance'];

// Mínimos de evidencia (contrato §4).
var MIN_PRACTICE_FOR_FORMA = 3;
var ZDP_DOC_WINDOW = 3;
var ZDP_GLOBAL_WINDOW = 5;

// ─────────────────────────────────────────────────────────────
// Utilidades puras
// ─────────────────────────────────────────────────────────────

function toTime(value) {
  if (!value) return 0;
  var t = new Date(value).getTime();
  return isNaN(t) ? 0 : t;
}

function fecha(value) {
  var t = toTime(value);
  if (!t) return '';
  var iso = new Date(t).toISOString().slice(0, 10).split('-');
  return iso[2] + '-' + iso[1] + '-' + iso[0];
}

function idOf(ev) {
  return String(ev.id || ev._id || '');
}

function normalize(evidence) {
  return (Array.isArray(evidence) ? evidence : [])
    .filter(function (ev) { return ev && ev.kind; })
    .map(function (ev) {
      return {
        id: idOf(ev),
        kind: ev.kind,
        createdAt: ev.createdAt,
        t: toTime(ev.createdAt),
        context: ev.context || {},
        observation: ev.observation || {},
        help_level: typeof ev.help_level === 'number' ? ev.help_level : null,
        help_type: ev.help_type || null
      };
    })
    .sort(function (a, b) {
      if (a.t !== b.t) return a.t - b.t;
      return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
    });
}

function orderedIndicators(counts) {
  return Object.keys(counts)
    .filter(function (k) { return counts[k] > 0; })
    .sort(function (a, b) {
      if (counts[b] !== counts[a]) return counts[b] - counts[a];
      return a < b ? -1 : (a > b ? 1 : 0);
    });
}

function topSet(counts) {
  var ordered = orderedIndicators(counts);
  if (!ordered.length) return [];
  var max = counts[ordered[0]];
  return ordered.filter(function (k) { return counts[k] === max; });
}

function joinY(items) {
  if (items.length <= 1) return items.join('');
  return items.slice(0, -1).join(', ') + ' y ' + items[items.length - 1];
}

function maxTime(list) {
  return list.reduce(function (m, ev) { return ev.t > m ? ev.t : m; }, 0);
}

// ─────────────────────────────────────────────────────────────
// Episodios de comprensión (tutor en la Academia)
// ─────────────────────────────────────────────────────────────
//
// Un episodio empieza cuando la persona pregunta por una idea de un
// documento y termina cuando logra explicarla con sus palabras.
// El nivel del episodio es la ayuda MÁXIMA recibida antes de lograrlo.
// El servidor lo calcula desde su propio registro, no desde lo que diga
// el navegador.

function buildEpisodes(evs) {
  var byId = {};
  var order = [];

  evs.forEach(function (ev) {
    if (ev.kind !== 'tutor_interaccion' && ev.kind !== 'tutor_reformulacion') return;
    var epId = ev.context.episodeId;
    if (!epId) return;
    if (!byId[epId]) {
      byId[epId] = {
        id: epId,
        documentId: ev.context.documentId || null,
        documentTitle: ev.context.documentTitle || null,
        items: []
      };
      order.push(epId);
    }
    if (!byId[epId].documentTitle && ev.context.documentTitle) {
      byId[epId].documentTitle = ev.context.documentTitle;
    }
    byId[epId].items.push(ev);
  });

  return order.map(function (epId) {
    var ep = byId[epId];
    var level = 0;
    var types = [];
    var outcome = null;     // { zone, level, verdict, t, ids }
    var ids = [];
    var lastFailure = null;

    for (var i = 0; i < ep.items.length; i++) {
      var ev = ep.items[i];
      ids.push(ev.id);

      if (ev.kind === 'tutor_interaccion') {
        if (typeof ev.help_level === 'number' && ev.help_level > level) {
          level = ev.help_level;
        }
        if (ev.help_type && types.indexOf(ev.help_type) === -1) {
          types.push(ev.help_type);
        }
        continue;
      }

      // tutor_reformulacion
      var verdict = ev.observation && ev.observation.verdict;
      if (verdict === 'logrado') {
        outcome = {
          zone: level === 0 ? 'autonomia' : (level <= 2 ? 'zdp' : 'apoyo_alto'),
          level: level,
          verdict: 'logrado',
          t: ev.t,
          ids: ids.slice()
        };
        break; // el episodio se cierra con el primer logro
      }
      lastFailure = { t: ev.t, verdict: verdict || 'no_logrado' };
    }

    if (!outcome && lastFailure && level >= 3) {
      outcome = {
        zone: 'fuera_de_alcance',
        level: level,
        verdict: lastFailure.verdict,
        t: lastFailure.t,
        ids: ids.slice()
      };
    }

    return {
      id: ep.id,
      documentId: ep.documentId,
      documentTitle: ep.documentTitle,
      level: level,
      types: types,
      outcome: outcome,
      fallo: lastFailure
    };
  });
}

function zoneByMajority(outcomes) {
  var counts = {};
  outcomes.forEach(function (o) { counts[o.zone] = (counts[o.zone] || 0) + 1; });
  var best = null;
  var bestCount = 0;
  Object.keys(counts).forEach(function (z) {
    if (counts[z] > bestCount) { best = z; bestCount = counts[z]; }
  });
  var tied = Object.keys(counts).filter(function (z) { return counts[z] === bestCount; });
  if (tied.length > 1) {
    // Desempate: la zona del resultado más reciente entre las empatadas;
    // si no aplica, el orden fijo ZONE_ORDER.
    for (var i = outcomes.length - 1; i >= 0; i--) {
      if (tied.indexOf(outcomes[i].zone) !== -1) { best = outcomes[i].zone; break; }
    }
    if (!best) {
      best = ZONE_ORDER.filter(function (z) { return tied.indexOf(z) !== -1; })[0];
    }
  }
  return { zone: best, count: bestCount, total: outcomes.length };
}

function describeOutcome(o, withDoc) {
  var donde = withDoc && o.documentTitle ? ' en «' + o.documentTitle + '»' : '';
  if (o.zone === 'fuera_de_alcance') {
    return 'El ' + fecha(o.t) + donde + ', la idea no se logró ni con una explicación completa.';
  }
  return 'El ' + fecha(o.t) + donde + ' explicaste la idea con tus palabras ' + HELP_LEVELS[o.level] + '.';
}

// ─────────────────────────────────────────────────────────────
// Hipótesis de forma (cómo abordas un contenido)
// ─────────────────────────────────────────────────────────────

function practicaClio(evs) {
  var counts = {}, ids = [], ultima = {}, pedidas = [];
  evs.forEach(function (ev) {
    if (ev.kind === 'clio_forma' && ev.help_type) { pedidas.push(ev); return; }
    if (ev.kind !== 'clio_revision') return;
    var tema = ev.observation.tema, antes = ultima[tema];
    if (antes && ev.observation.revisado && ev.observation.avisos < antes.observation.avisos) {
      var vistas = {};
      pedidas.filter(function (p) { return p.t >= antes.t; }).forEach(function (p) {
        if (vistas[p.help_type]) return;
        vistas[p.help_type] = true; counts[p.help_type] = (counts[p.help_type] || 0) + 1; ids.push(p.id, ev.id);
      });
      pedidas = [];
    }
    ultima[tema] = ev;
  });
  return { counts: counts, ids: ids };
}

function buildFormaHypotheses(evs, episodes) {
  // Último intento de cada Microtest.
  var latestByTest = {};
  evs.forEach(function (ev) {
    if (ev.kind !== 'microtest_resultado') return;
    var testId = ev.observation.testId;
    if (!testId || !TESTS[testId]) return;
    latestByTest[testId] = ev;
  });

  // Práctica: tipos de ayuda presentes en episodios que terminaron en logro.
  var practiceCounts = {};
  var practiceIds = [];
  episodes.forEach(function (ep) {
    if (!ep.outcome || ep.outcome.verdict !== 'logrado') return;
    ep.types.forEach(function (type) {
      practiceCounts[type] = (practiceCounts[type] || 0) + 1;
    });
    if (ep.types.length) practiceIds = practiceIds.concat(ep.outcome.ids);
  });
  var academiaCounts = Object.assign({}, practiceCounts);
  // En Clío: pidió una forma de explicación y, en la revisión siguiente de la misma investigación, quedaron menos avisos.
  var clio = practicaClio(evs);
  Object.keys(clio.counts).forEach(function (k) { practiceCounts[k] = (practiceCounts[k] || 0) + clio.counts[k]; });
  practiceIds = practiceIds.concat(clio.ids);
  // En los viajes: pidió la pista en una forma y con ella lo resolvió.
  var viaje = viajeHypothesis.formas(evs);
  Object.keys(viaje.counts).forEach(function (k) { practiceCounts[k] = (practiceCounts[k] || 0) + viaje.counts[k]; });
  practiceIds = practiceIds.concat(viaje.ids);
  var suma = function (c) { return Object.keys(c).reduce(function (s, k) { return s + c[k]; }, 0); };
  var practiceTotal = suma(practiceCounts), academiaTotal = suma(academiaCounts), clioTotal = suma(clio.counts), viajeTotal = suma(viaje.counts);

  var result = [];

  Object.keys(DIMENSIONS).forEach(function (dimId) {
    var dim = DIMENSIONS[dimId];
    var counts = {};
    var porque = [];
    var ids = [];
    var times = [];

    Object.keys(latestByTest).forEach(function (testId) {
      if (TESTS[testId].dimension !== dimId) return;
      var ev = latestByTest[testId];
      var c = ev.observation.counts || {};
      var total = 0;
      Object.keys(c).forEach(function (k) {
        if (!dim.indicadores[k]) return;
        counts[k] = (counts[k] || 0) + c[k];
        total += c[k];
      });
      var top = topSet(c).filter(function (k) { return dim.indicadores[k]; });
      if (top.length && total) {
        porque.push(
          'En el microtest «' + TESTS[testId].nombre + '» (' + fecha(ev.t) + '), en ' + c[top[0]] + ' de ' + total + ' preguntas ' +
          dim.eleccion + ' ' + joinY(top.map(function (k) { return dim.indicadores[k]; })) + '.'
        );
      }
      ids.push(ev.id);
      times.push(ev);
    });

    var microTop = topSet(counts);
    var usesPractice = dimId === 'entrada_al_contenido';
    var practiceTop = usesPractice ? topSet(practiceCounts) : [];

    if (!microTop.length && !(usesPractice && practiceTotal >= MIN_PRACTICE_FOR_FORMA)) {
      return;
    }

    var estado = 'inicial';
    var claimSet = microTop.length ? microTop : practiceTop;
    var alternativa = null;

    if (usesPractice && practiceTotal > 0) {
      var veces = function (n) { return n + ' ' + (n === 1 ? 'vez' : 'veces'); };
      var mejor = function (c) { return joinY(topSet(c).map(function (k) { return dim.indicadores[k]; })); };
      if (clioTotal) porque.push('En Clío, de ' + veces(clioTotal) + ' que tu conclusión mejoró después de pedir un tipo de explicación, lo que más te sirvió fue entrar ' + mejor(clio.counts) + '.');
      if (viajeTotal) porque.push('En las historias del juego, de ' + veces(viajeTotal) + ' que resolviste algo después de pedir una pista, lo que más te sirvió fue entrar ' + mejor(viaje.counts) + '.');
      var practiceText = !academiaTotal ? '' :
        'En la Academia, de ' + veces(academiaTotal) +
        ' que lograste explicar una idea con tus palabras después de pedir un tipo de ayuda, ' +
        'lo que más te sirvió fue entrar ' +
        mejor(academiaCounts) + '.';

      if (practiceTotal < MIN_PRACTICE_FOR_FORMA) {
        porque.push((practiceText + ' Todavía es poca práctica para confirmar o corregir.').trim());
      } else if (!microTop.length) {
        if (practiceText) porque.push(practiceText);
        estado = 'inicial';
      } else {
        var agree = practiceTop.some(function (k) { return microTop.indexOf(k) !== -1; });
        if (practiceText) porque.push(practiceText);
        if (agree) {
          estado = 'sostenida';
        } else {
          estado = 'en_revision';
          alternativa = practiceTop.slice();
        }
      }
      ids = ids.concat(practiceIds);
    }

    var afirmacion = claimSet.length === 1
      ? dim.verbo + ' ' + dim.indicadores[claimSet[0]] + '.'
      : dim.verbo + ' ' + joinY(claimSet.map(function (k) { return dim.indicadores[k]; })) + ', en la misma medida.';

    if (alternativa) {
      afirmacion += ' Pero en la práctica parece ayudarte más entrar ' +
        joinY(alternativa.map(function (k) { return dim.indicadores[k]; })) + '.';
    }

    result.push({
      key: 'forma:' + dimId,
      tipo: 'forma',
      dimension: dimId,
      titulo: dim.titulo,
      afirmacion: afirmacion,
      indicadores: claimSet.slice(),
      alternativa: alternativa,
      estado: estado,
      porque: porque,
      evidencia_ids: uniq(ids),
      _t: Math.max(maxTime(times), usesPractice ? maxTime(evs.filter(function (e) {
        return practiceIds.indexOf(e.id) !== -1;
      })) : 0)
    });
  });

  return result;
}

// ─────────────────────────────────────────────────────────────
// Hipótesis de ZDP (por documento y global de lectura)
// ─────────────────────────────────────────────────────────────

function buildZdpHypotheses(episodes) {
  var outcomes = episodes
    .filter(function (ep) { return ep.outcome; })
    .map(function (ep) {
      return {
        zone: ep.outcome.zone,
        level: ep.outcome.level,
        t: ep.outcome.t,
        ids: ep.outcome.ids,
        documentId: ep.documentId,
        documentTitle: ep.documentTitle
      };
    })
    .sort(function (a, b) { return a.t - b.t; });

  var result = [];

  // Por documento
  var byDoc = {};
  var docOrder = [];
  outcomes.forEach(function (o) {
    var key = o.documentId || 'sin_documento';
    if (!byDoc[key]) { byDoc[key] = []; docOrder.push(key); }
    byDoc[key].push(o);
  });

  docOrder.forEach(function (docKey) {
    var list = byDoc[docKey];
    var windowList = list.slice(-ZDP_DOC_WINDOW);
    var maj = zoneByMajority(windowList);
    var estado = windowList.length === 1
      ? 'inicial'
      : (maj.count >= 2 ? 'sostenida' : 'en_revision');
    var title = list[list.length - 1].documentTitle || docKey;

    result.push({
      key: 'zdp:doc:' + docKey,
      tipo: 'zdp',
      ambito: 'documento',
      documentId: docKey,
      titulo: 'Comprensión de «' + title + '»',
      zona: maj.zone,
      zona_nombre: ZONES[maj.zone].nombre,
      afirmacion: ZONES[maj.zone].texto,
      estado: estado,
      porque: windowList.map(function (o) { return describeOutcome(o, false); }),
      evidencia_ids: uniq([].concat.apply([], windowList.map(function (o) { return o.ids; }))),
      _t: maxTime(windowList)
    });
  });

  // Global de lectura
  if (outcomes.length) {
    var windowGlobal = outcomes.slice(-ZDP_GLOBAL_WINDOW);
    var majG = zoneByMajority(windowGlobal);
    var estadoG = windowGlobal.length < 3
      ? 'inicial'
      : (majG.count >= 3 ? 'sostenida' : 'en_revision');

    result.unshift({
      key: 'zdp:lectura',
      tipo: 'zdp',
      ambito: 'lectura',
      documentId: null,
      titulo: 'Comprensión lectora en la Academia',
      zona: majG.zone,
      zona_nombre: ZONES[majG.zone].nombre,
      afirmacion: ZONES[majG.zone].texto,
      estado: estadoG,
      porque: windowGlobal.map(function (o) { return describeOutcome(o, true); }),
      evidencia_ids: uniq([].concat.apply([], windowGlobal.map(function (o) { return o.ids; }))),
      _t: maxTime(windowGlobal)
    });
  }

  return result;
}

// ─────────────────────────────────────────────────────────────
// Cuestionamientos de la persona
// ─────────────────────────────────────────────────────────────

function applyContests(hypotheses, evs) {
  var lastContest = {};
  var lastWithdraw = {};
  evs.forEach(function (ev) {
    var key = ev.observation && ev.observation.hypothesisKey;
    if (!key) return;
    if (ev.kind === 'cuestionamiento') lastContest[key] = ev;
    if (ev.kind === 'cuestionamiento_retirado') lastWithdraw[key] = ev;
  });

  hypotheses.forEach(function (h) {
    var c = lastContest[h.key];
    if (!c) return;
    var w = lastWithdraw[h.key];
    if (w && w.t >= c.t) return;

    var motivo = c.observation.motivo ? ' Dijiste: «' + c.observation.motivo + '».' : '';
    h.cuestionada_el = fecha(c.t);
    h.evidencia_ids = uniq(h.evidencia_ids.concat([c.id]));

    if (h._t > c.t) {
      h.estado = 'en_revision';
      h.porque.push(
        'La marcaste como «esto no me representa» el ' + fecha(c.t) + '.' + motivo +
        ' Desde entonces hay evidencia nueva, así que la estamos revisando.'
      );
    } else {
      h.estado = 'cuestionada';
      h.porque.push(
        'La marcaste como «esto no me representa» el ' + fecha(c.t) + '.' + motivo +
        ' Mientras no haya evidencia nueva, el tutor no la usa.'
      );
    }
  });

  return hypotheses;
}

function uniq(list) {
  var seen = {};
  return list.filter(function (x) {
    if (!x || seen[x]) return false;
    seen[x] = true;
    return true;
  });
}

// ─────────────────────────────────────────────────────────────
// API pública
// ─────────────────────────────────────────────────────────────

function build(evidence) {
  var evs = normalize(evidence);
  var episodes = buildEpisodes(evs);

  var hipotesis = applyContests(
    buildFormaHypotheses(evs, episodes)
      .concat(buildZdpHypotheses(episodes))
      .concat(mathHypothesis.build(evs, { fecha: fecha, zoneByMajority: zoneByMajority, ZONES: ZONES, uniq: uniq }))
      .concat(comparisonHypothesis.build(evs, { fecha: fecha, ZONES: ZONES, uniq: uniq }))
      .concat(readingHypothesis.build(evs, { fecha: fecha, uniq: uniq }))
      .concat(curiosityHypothesis.build(evs, { fecha: fecha, uniq: uniq }))
      .concat(viajeHypothesis.build(evs, { fecha: fecha, uniq: uniq }))
      .concat(cicloHypothesis.build(evs, { fecha: fecha, uniq: uniq, ZONES: ZONES })),
    evs
  ).map(function (h) {
    var out = Object.assign({}, h);
    out.actualizada = h._t ? fecha(h._t) : null;
    delete out._t;
    return out;
  });

  var abiertos = episodes.filter(function (ep) { return !ep.outcome; }).length;

  // Cómo le fue en cada lectura, en orden: con cuánta ayuda lo logró, o con cuánta no bastó (lo usa zona.js).
  var lecturas = episodes.filter(function (ep) { return ep.outcome || ep.fallo; }).map(function (ep) {
    var ok = !!(ep.outcome && ep.outcome.verdict === 'logrado');
    return { documentId: ep.documentId, titulo: ep.documentTitle, nivel: ok ? ep.outcome.level : ep.level, ok: ok, t: ok ? ep.outcome.t : ep.fallo.t };
  }).sort(function (a, b) { return a.t - b.t; }).slice(-60);

  return {
    lecturas: lecturas,
    ciclos: cicloHypothesis.pendientes(evs),
    rule_version: RULE_VERSION,
    total_evidencia: evs.length,
    episodios: {
      total: episodes.length,
      cerrados: episodes.length - abiertos,
      abiertos: abiertos
    },
    hipotesis: hipotesis
  };
}

// Lo que el tutor necesita saber para adaptar UNA respuesta.
// Solo usa hipótesis no cuestionadas.
function pedagogyFor(result, documentId) {
  var list = (result && result.hipotesis) || [];
  var usable = function (h) { return h && h.estado !== 'cuestionada'; };

  var entrada = list.filter(function (h) { return h.key === 'forma:entrada_al_contenido'; })[0];
  var zdpDoc = documentId
    ? list.filter(function (h) { return h.key === 'zdp:doc:' + documentId; })[0]
    : null;
  var zdpLectura = list.filter(function (h) { return h.key === 'zdp:lectura'; })[0];

  // La curiosidad solo cuenta si varias evidencias coinciden: una etapa suelta puede ser casualidad.
  var curiosidad = list.filter(function (h) { return h.key === 'curiosidad:origen'; })[0];

  var entradaUsable = usable(entrada) ? entrada : null;
  var entradaIndicador = null;
  if (entradaUsable) {
    entradaIndicador = entradaUsable.alternativa && entradaUsable.alternativa.length
      ? entradaUsable.alternativa[0]
      : entradaUsable.indicadores[0];
  }

  return Object.assign({
    rule_version: RULE_VERSION,
    entrada: entradaIndicador,
    entrada_frase: entradaIndicador
      ? DIMENSIONS.entrada_al_contenido.indicadores[entradaIndicador]
      : null,
    entrada_estado: entradaUsable ? entradaUsable.estado : null,
    zona_documento: usable(zdpDoc) ? zdpDoc.zona : null,
    zona_lectura: usable(zdpLectura) ? zdpLectura.zona : null,
    partida: zona.leer(result, documentId),
    matematica: zona.matematica(result),
    curiosidad_origen: !!(curiosidad && curiosidad.estado === 'sostenida'),
    dialogo_sigue: cicloHypothesis.sigue(list)
  }, viajeHypothesis.paraTutor(list));
}

module.exports = {
  RULE_VERSION: RULE_VERSION,
  DIMENSIONS: DIMENSIONS,
  TESTS: TESTS,
  HELP_LEVELS: HELP_LEVELS,
  ZONES: ZONES,
  build: build,
  pedagogyFor: pedagogyFor,
  // expuestos para pruebas
  _buildEpisodes: function (evidence) { return buildEpisodes(normalize(evidence)); }
};

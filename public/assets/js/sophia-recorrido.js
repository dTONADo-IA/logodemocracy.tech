/* SOPHIA - recorrido de resultado (pildoras). Reemplaza SOPHIA._renderEvaluation. */
(function () {
  'use strict';
  if (typeof SOPHIA === 'undefined' || typeof SOPHIA._renderEvaluation !== 'function') return;
  var legacy = SOPHIA._renderEvaluation;
  SOPHIA._renderEvaluationLegacy = legacy;

  var PREGUNTA = {
    '1.1': '¿Hay afirmaciones que se contradicen entre sí sin resolverse?',
    '1.2': '¿El hilo de las ideas se mantiene, o el sentido de los términos cambia en el camino?',
    '1.3': '¿De verdad solo hay dos opciones, o se están dejando otras fuera?',
    '1.4': '¿Las premisas están respaldadas, o se dan por sentadas?',
    '2.1': '¿La conclusión se sigue de lo que se dijo antes, o hay un salto?',
    '2.2': '¿Se muestra una causa, o solo dos cosas que ocurren juntas?',
    '2.3': '¿La conclusión es más amplia que los casos que la sostienen?',
    '2.4': '¿La conclusión ya estaba supuesta en las premisas?',
    '3.1': '¿Se puede saber de dónde sale esta evidencia?',
    '3.2': '¿La seguridad con que se afirma es proporcional a lo que se sabe?',
    '3.3': '¿Qué parte es un hecho y qué parte es una valoración?',
    '3.4': '¿Falta contexto que cambiaría cómo se lee esto?',
    '4.1': '¿La postura contraria se presenta en su mejor versión?',
    '4.2': '¿La emoción acompaña las razones o las reemplaza?',
    '4.3': '¿Se discute la idea o a la persona?',
    '4.4': '¿Las palabras clave tienen un significado claro?',
    '5.1': '¿Esto ayuda a responder la pregunta que se discute?',
    '5.2': '¿Se propone algo que otros puedan usar para avanzar?',
    '5.3': '¿Se aplicaría el mismo criterio si el caso fuera el contrario?',
    '5.4': '¿Podría mostrarse que esto está equivocado? ¿Cómo?'
  };
  var FASES = ['fase1', 'fase2', 'fase3', 'fase4', 'fase5'];
  var NATURALEZA = { SC: 'Científica', INF: 'Informativa', ARG: 'Argumentativa', POL: 'Política deliberativa', NORM: 'Normativa o propositiva' };
  var RIESGO_TXT = { 'Normal': 'Normal', 'Atención': 'Con atención', 'Alta Fragilidad': 'Alta fragilidad', 'Riesgo Extremo': 'Riesgo extremo' };

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  /* Lo que escribió la persona o la IA queda fuera del traductor (i18n.js) */
  function ia(v) { return '<span data-no-i18n>' + esc(v) + '</span>'; }
  function safeUrl(u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : null; }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function critId(c) { var m = /^(\d\.\d)/.exec(String(c || '')); return m ? m[1] : null; }
  function critNombre(c) {
    var id = critId(c);
    if (typeof CRITERIO_NOMBRE !== 'undefined' && id && CRITERIO_NOMBRE[id]) return CRITERIO_NOMBRE[id];
    return String(c || 'Criterio').replace(/^\d\.\d\s*-\s*/, '');
  }
  function faseNombre(f) { return f && f.nombre ? f.nombre : ((typeof FASE_NOMBRE !== 'undefined' && FASE_NOMBRE[f && f.id]) || 'Dimensión'); }
  function plural(n, s, p) { return n === 1 ? s : p; }
  function reduced() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function glosarioDe(id) {
    try { return (typeof getSophiaGlosario === 'function' ? getSophiaGlosario() : []).find(function (a) { return a.id === id; }) || null; }
    catch (e) { return null; }
  }
  function hash32(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(16); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function pick(o, keys) {
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (o && o[k] !== undefined && o[k] !== null && o[k] !== '') return o[k];
      if (o && o.revision_semantica && o.revision_semantica[k]) return o.revision_semantica[k];
    }
    return null;
  }
  function rv(html, i) { return '<div class="sr-rv" style="--i:' + i + '">' + html + '</div>'; }

  /* ---------- modelo de datos ---------- */
  function buildPoints(data) {
    var ev = arr(data.evidencias).slice();
    var used = {};
    var pts = [];
    arr(data.fases).forEach(function (f) {
      arr(f.infracciones).forEach(function (inf) {
        var at = inf.constructo || (inf.atomos_activados && inf.atomos_activados[0] && inf.atomos_activados[0].atomo) || null;
        var idx = -1;
        for (var i = 0; i < ev.length; i++) { if (!used[i] && ev[i] && ev[i].atomo === at && (!ev[i].criterio || ev[i].criterio === critId(inf.criterio))) { idx = i; break; } }
        if (idx === -1) for (var j = 0; j < ev.length; j++) { if (!used[j] && ev[j] && ev[j].atomo === at) { idx = j; break; } }
        if (idx >= 0) used[idx] = true;
        pts.push({ fase: f, inf: inf, atomo: at, crit: critId(inf.criterio), evid: idx >= 0 ? ev[idx] : null,
          mitigado: !!(inf.mitigado_parcialmente || inf.mitigado), n: pts.length });
      });
    });
    return pts;
  }
  /* Revisiones de la IA que corresponden a este punto. Se emparejan por señal;
     los informes guardados antes de id_senal se emparejan por átomo. */
  function semanticFor(data, p) {
    var ids = arr(p.inf.atomos_activados).map(function (a) { return a.id_senal; }).filter(Boolean);
    var esRuta = /^RUTA-INF/.test(String(p.inf.criterio || ''));
    return arr(data.semantic_review).filter(function (it) {
      if (!it || typeof it !== 'object') return false;
      if (esRuta) return /^RUTA-INF/.test(String(it.criterio || ''));
      if (it.id_senal && ids.length) return ids.indexOf(it.id_senal) >= 0;
      return !!p.atomo && pick(it, ['atomo', 'atom']) === p.atomo;
    });
  }
  var CATEGORIA_IA = {
    infraccion_confirmada: 'La IA coincide con la señal del motor.',
    uso_legitimo: 'La IA la considera un falso positivo: uso legítimo.',
    uso_metadiscursivo: 'La IA la considera un falso positivo: el texto habla sobre el concepto.',
    uso_critico: 'La IA la considera un falso positivo: el texto critica ese uso.',
    uso_ironico: 'La IA la considera un falso positivo: es una ironía.',
    uso_hipotetico: 'La IA la considera un falso positivo: es una hipótesis.',
    uso_cita: 'La IA la considera un falso positivo: es una cita de otra persona.',
    ambiguo: 'La IA no pudo decidir.'
  };
  var MOTIVO_DESCARTE = {
    pregunta: 'está en una pregunta',
    negacion: 'hay una negación cerca',
    cita: 'parece una cita o las palabras de otra persona',
    hipotesis: 'está en una hipótesis',
    contraindicador: 'otra expresión del texto la matiza'
  };
  /* Los informes guardados antes de error_tecnico traen la falla en la razón. */
  function revisionFallo(it) {
    var r = it && it.revision_semantica;
    return !!r && (r.error_tecnico === true || (r.confianza === 0 && /^Fallo en el análisis/.test(String(r.razon || ''))));
  }
  function veredictoHtml(it) {
    if (revisionFallo(it)) return '<p>La IA no pudo revisar esta señal. El resultado del motor no depende de ella.</p>';
    var r = (it && it.revision_semantica) || {};
    var v = CATEGORIA_IA[r.categoria] || pick(it, ['resultado', 'result', 'veredicto']);
    var raz = pick(it, ['razon', 'reason', 'observacion', 'descripcion', 'explicacion']);
    return (v ? '<p><b>' + (CATEGORIA_IA[r.categoria] ? esc(v) : ia(v)) + '</b></p>' : '') + (raz ? '<p class="sr-muted">' + ia(raz) + '</p>' : '') +
      (r.requiere_revision_humana ? '<p class="sr-muted">La IA tiene poca seguridad en esta lectura: conviene que la revises.</p>' : '');
  }
  /* Segunda lectura: otro modelo juzga las mismas señales. Función nueva «sophia-auditor». */
  function opinion(r) { return !r || !r.categoria || r.error_tecnico ? null : r.categoria === 'ambiguo' ? 'duda' : r.falso_positivo ? 'falso' : 'senal'; }
  function auditorHtml(data, d) {
    var primera = {}; arr(data.semantic_review).forEach(function (it) { if (it && it.id_senal && !revisionFallo(it)) primera[it.id_senal] = it; });
    var filas = arr(d.senales).filter(function (s) { return s.categoria; });
    var comp = filas.filter(function (s) { return primera[s.id_senal]; });
    var igual = comp.filter(function (s) { return opinion(primera[s.id_senal].revision_semantica) === opinion(s); }).length;
    filas = filas.slice().sort(function (a, b) { return dif(b) - dif(a); });
    function dif(s) { return primera[s.id_senal] && opinion(primera[s.id_senal].revision_semantica) !== opinion(s) ? 1 : 0; }
    return '<p class="sr-muted"><span>Modelo que hizo la segunda lectura:</span> <b data-no-i18n>' + esc(d.modelo) + '</b></p>' +
      (comp.length ? '<p><b>Las dos lecturas coinciden en ' + igual + ' de ' + comp.length + ' señales.</b></p>' : '<p>No hay una primera lectura con la que comparar.</p>') +
      '<p class="sr-muted">Que dos IA coincidan no prueba que tengan razón. Las diferencias muestran qué conviene revisar.</p>' +
      (d.senales.length < d.total ? '<p class="sr-muted">Se revisaron las primeras ' + d.senales.length + ' señales de ' + d.total + '.</p>' : '') +
      filas.map(function (s) {
        var p = primera[s.id_senal];
        return '<div class="sr-act"><span class="sr-muted" data-no-i18n>' + esc(s.atomo || '') + (s.indicador ? ' · «' + esc(s.indicador) + '»' : '') + '</span>' +
          (dif(s) ? '<p><b>Las lecturas no coinciden</b></p>' : '') +
          (p ? '<p class="sr-muted">Primera lectura</p>' + veredictoHtml(p) : '') + '<p class="sr-muted">Segunda lectura</p>' + veredictoHtml({ revision_semantica: s, razon: s.razon }) + '</div>';
      }).join('');
  }
  function conectarAuditor(root, data, texto) {
    var caja = root.querySelector('[data-auditor]');
    if (!caja || !texto || !window.LDModulos) return;
    LDModulos.listo.then(function () {
      if (!LDModulos.activo('sophia-auditor')) return;
      caja.hidden = false;
      caja.innerHTML = '<h3>Una segunda lectura</h3><p class="sr-muted">Un modelo de IA distinto revisa las mismas señales, sin conocer la primera lectura. No cambia el conteo del motor. Usa un análisis de tu cupo diario.</p>' +
        '<button type="button" class="sr-btn">Pedir una segunda lectura</button><div aria-live="polite"></div>';
      var b = caja.querySelector('button'), sal = b.nextElementSibling;
      b.addEventListener('click', function () {
        b.disabled = true; LDEspera.en(sal, 'examinar', 'Otro modelo está revisando las señales…');
        fetch('/api/sophia/auditor', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, typeof sophiaSesion === 'function' ? sophiaSesion() : {}),
          body: JSON.stringify({ text: texto, modelos: arr((data.metadata || {}).modelos_ia) }) })
          .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw Object.assign(new Error(j.error || ''), { status: r.status, propio: j.error }); return j; }); })
          .then(function (d) { b.remove(); sal.innerHTML = auditorHtml(data, d); })
          .catch(function (e) { b.disabled = false; sal.innerHTML = '<p>' + esc(e.propio || LDEspera.texto(e)) + '</p>'; });
      });
    });
  }
  /* Fragmento con la palabra que activó la señal destacada. */
  function fragmentoConIndicador(ev) {
    var frag = String(ev.fragmento || ''), p = ev.posicion_indicador, s = ev.posicion_segmento;
    if (!p || !s) return esc(frag);
    var i = p.inicio - s.inicio, j = p.fin - s.inicio;
    if (!(i >= 0 && j > i && j <= frag.length)) return esc(frag);
    return esc(frag.slice(0, i)) + '<strong class="sr-ind">' + esc(frag.slice(i, j)) + '</strong>' + esc(frag.slice(j));
  }
  function resaltar(texto, pts) {
    var ranges = [];
    pts.forEach(function (p) {
      var frag = p.evid && p.evid.fragmento ? String(p.evid.fragmento) : '';
      if (!frag) return;
      var i = texto.indexOf(frag);
      if (i < 0) i = texto.toLowerCase().indexOf(frag.toLowerCase());
      if (i >= 0) ranges.push({ a: i, b: i + frag.length, n: p.n });
    });
    ranges.sort(function (x, y) { return x.a - y.a; });
    var out = '', pos = 0;
    ranges.forEach(function (r) {
      if (r.a < pos) return;
      out += esc(texto.slice(pos, r.a)) + '<mark tabindex="0" role="button" data-goto="p' + r.n + '" title="Ver este punto">' + esc(texto.slice(r.a, r.b)) + '</mark>';
      pos = r.b;
    });
    return { html: out + esc(texto.slice(pos)), marcados: ranges.length };
  }

  /* ---------- píldoras ---------- */
  /* El motor reconoce palabras en español: en otro idioma, un cero no significa nada. */
  function pareceEspanol(texto) {
    var w = String(texto || '').toLowerCase().match(/[\p{L}]+/gu) || [];
    if (w.length < 6) return !/[^\u0000-\u024f\u2000-\u20ff]/.test(texto || '');
    var es = /^(el|la|los|las|un|una|que|de|del|en|y|es|son|por|para|con|no|se|su|al|lo|más|pero|como|porque|esto|esta|este)$/;
    var otros = /^(the|and|of|to|is|are|le|les|des|et|est|du|der|die|das|und|ist|il|che|di|gli|sono|não|os|as|uma|do|da|na|ya|wa|ni|kwa)$/;
    var a = 0, b = 0;
    w.forEach(function (x) { if (es.test(x)) a++; else if (otros.test(x)) b++; });
    return a / w.length >= 0.12 && a >= b;
  }

  function cardApertura(data, pts, texto) {
    var n = pts.length;
    var words = texto ? texto.trim().split(/\s+/).filter(Boolean).length : 0;
    var nat = data.naturaleza_documental ? (NATURALEZA[data.naturaleza_documental] || data.naturaleza_documental) + (data.hibrido ? ' (híbrido)' : '') : null;
    var cautela = data.naturaleza_documental && (data.confianza_clasificacion || 0) < 0.5
      ? '<p class="sr-muted">SOPHIA no pudo establecer con suficiente confianza qué tipo de texto es; interprétalo con cautela.</p>' : '';
    if (texto && !pareceEspanol(texto)) {
      cautela = '<p class="sr-aviso" role="note">El motor de SOPHIA reconoce palabras en español. Como tu texto parece estar en otro idioma, puede no haber detectado señales que sí existen: no tomes un cero como un buen resultado.</p>' + cautela;
    }
    var riesgo = data.riesgo ? RIESGO_TXT[data.riesgo] || data.riesgo : null;
    var head = n === 0 ? 'No identifiqué puntos de atención' : (n === 1 ? 'Hay un punto que vale la pena examinar' : 'Hay ' + n + ' puntos que valen la pena examinar');
    return '<article class="sr-card" data-key="apertura" data-label="Inicio">' +
      rv('<p class="sr-kicker">Lo que SOPHIA vio en tu texto</p>', 0) +
      rv('<div class="sr-big" data-count="' + n + '">' + n + '</div>', 1) +
      rv('<h2>' + esc(head) + '</h2>', 2) +
      rv('<p>No es una nota ni un veredicto. Es un <b>mapa de atención</b>: te muestra dónde mirar, y la decisión de qué pensar después es tuya.' + (n === 0 ? ' Que no haya puntos no significa que el razonamiento sea correcto; solo que, según las reglas del protocolo, nada se activó.' : '') + '</p>', 3) +
      rv('<div class="sr-chips">' + (nat ? '<span class="sr-chip">Tipo de texto: <b>' + esc(nat) + '</b></span>' : '') +
        (words ? '<span class="sr-chip"><b>' + words + '</b> palabras</span>' : '') +
        (riesgo ? '<span class="sr-chip">Fragilidad del razonamiento: <b>' + esc(riesgo) + '</b></span>' : '') + '</div>' + cautela, 4) +
      rv('<div class="sr-layers"><div class="sr-layer sr-l1"><b>Capa 1 · Motor determinista</b><span>Aplica reglas fijas: el mismo texto da siempre el mismo resultado. Dice qué se activó, dónde y por qué.</span></div>' +
        '<div class="sr-layer sr-l2"><b>Capa 2 · Lectura con IA</b><span>Aporta contexto para interpretar los hallazgos. No cambia el conteo de puntos.</span></div></div>', 5) +
      '</article>';
  }

  function cardTexto(texto, pts) {
    if (!texto) return '';
    var r = resaltar(texto, pts);
    if (!r.marcados) return '';
    return '<article class="sr-card" data-key="texto" data-label="Tu texto">' +
      rv('<p class="sr-kicker">Dónde se activaron las señales</p>', 0) +
      rv('<h2>Tu texto, con los puntos marcados</h2>', 1) +
      rv('<p class="sr-muted">Toca un fragmento marcado para ver qué detectó SOPHIA allí.</p>', 2) +
      rv('<div class="sr-text" data-no-i18n>' + r.html + '</div>', 3) + '</article>';
  }

  function cardDimensiones(data, pts) {
    var porFase = {};
    pts.forEach(function (p) { (porFase[p.fase.id] = porFase[p.fase.id] || []).push(p); });
    var rows = arr(data.fases).map(function (f, i) {
      var c = (porFase[f.id] || []).length;
      var desc = (typeof FASE_DESCRIPCION !== 'undefined' && FASE_DESCRIPCION[f.id]) || '';
      var first = c ? porFase[f.id][0].n : null;
      var inner = '<span class="n">' + esc(faseNombre(f)) + '</span><span class="c">' + (c === 0 ? 'sin puntos' : c + ' ' + plural(c, 'punto', 'puntos')) + '</span>' +
        '<span class="d">' + esc(desc) + '</span><span class="sr-bar"><i data-w="' + (c ? 100 : 0) + '"></i></span>';
      return rv(c ? '<button type="button" class="sr-dim" data-goto="p' + first + '">' + inner + '</button>' : '<div class="sr-dim">' + inner + '</div>', i + 2);
    }).join('');
    return '<article class="sr-card" data-key="dimensiones" data-label="Dimensiones">' +
      rv('<p class="sr-kicker">Cinco formas de mirar un razonamiento</p>', 0) +
      rv('<h2>Dónde apareció algo que examinar</h2>', 1) +
      '<div class="sr-dims">' + rows + '</div></article>';
  }

  function atomBtn(id) { return id ? '<button type="button" class="sr-atom" data-atomo="' + esc(id) + '">' + esc(id) + '</button>' : '—'; }

  function cardPunto(data, p, total) {
    var cid = p.crit, nombre = critNombre(p.inf.criterio);
    var g = glosarioDe(p.atomo);
    var preg = (cid && PREGUNTA[cid]) || '¿Qué hay aquí que valga la pena examinar?';
    var frag = p.evid && p.evid.fragmento;
    var sem = semanticFor(data, p);
    var atomosAct = arr(p.inf.atomos_activados);
    var d = (data.definiciones_aplicadas || {})[p.atomo] || null;
    var idsPunto = atomosAct.map(function (a) { return a.id_senal; });
    var evs = arr(data.evidencias).filter(function (e) { return e && e.id_senal && idsPunto.indexOf(e.id_senal) >= 0; });
    var semHtml = sem.length ? '<details><summary>Lectura con IA de este punto <span class="sr-muted" style="margin-left:8px">(Capa 2)</span></summary><div class="sr-in">' +
      sem.map(function (it) {
        return (sem.length > 1 && it.fragmento && p.atomo ? '<p class="sr-frag" data-no-i18n>“' + esc(it.fragmento) + '”</p>' : '') + veredictoHtml(it);
      }).join('') + '</div></details>' : '';
    var traza = '<details><summary>Cómo lo detectó el motor <span class="sr-muted" style="margin-left:8px">(Capa 1)</span></summary><div class="sr-in"><dl>' +
      '<dt>Dimensión</dt><dd>' + esc(faseNombre(p.fase)) + '</dd>' +
      '<dt>Criterio</dt><dd>' + (cid ? '<span data-no-i18n>' + cid + '</span> ' : '') + '<span>' + esc(nombre) + '</span></dd>' +
      '<dt>Átomo</dt><dd>' + atomBtn(p.atomo) + '</dd>' +
      (evs.length ? '<dt>Lo que activó la señal</dt><dd>' + evs.map(function (e) {
        return '<div class="sr-act" data-no-i18n><b>«' + esc(e.indicador_activado) + '»</b><span class="sr-frag">' + fragmentoConIndicador(e) + '</span></div>'; }).join('') + '</dd>' : '') +
      (!evs.length && atomosAct.length ? '<dt>Activaciones</dt><dd>' + atomosAct.map(function (a) {
        return esc(a.atomo) + (a.segmento !== undefined ? ' · segmento ' + (Number(a.segmento) + 1) : '') + (a.heredado ? ' · heredado' : ''); }).join('<br>') + '</dd>' : '') +
      '<dt>Estado</dt><dd>' + (p.mitigado ? 'Señal contextualizada: el motor encontró algo en el texto que la matiza.' : 'Señal activa: vale la pena examinar.') + '</dd>' +
      (p.inf.meta_regla_aplicada ? '<dt>Meta-regla</dt><dd>' + esc(p.inf.meta_regla_aplicada) + '</dd>' : '') +
      (d || g ? '<dt>Definición</dt><dd>' + esc(d ? d.definicion_base : g.definicion) + '</dd>' : '') +
      (d && d.definicion_contextual ? '<dt>En este tipo de texto</dt><dd>' + esc(d.definicion_contextual) + '</dd>' : '') +
      '</dl>' + (evs.length ? '<p class="sr-muted">El motor reconoce palabras y frases, no su significado. Por eso la señal es una invitación a revisar, no una prueba.</p>' : '') + '</div></details>';
    return '<article class="sr-card" data-key="p' + p.n + '" data-label="Punto ' + (p.n + 1) + '">' +
      rv('<span class="sr-tag l1">Punto ' + (p.n + 1) + ' de ' + total + ' · ' + esc(faseNombre(p.fase)) + '</span>', 0) +
      rv('<h2>' + esc(nombre) + '</h2>', 1) +
      (frag ? rv('<h3>Lo que dice tu texto</h3><div class="sr-quote" data-no-i18n>“' + esc(frag) + '”</div>', 2) : rv('<p class="sr-muted">El motor no devolvió un fragmento para este punto.</p>', 2)) +
      rv('<div class="sr-ask"><small>Pregunta para examinarlo</small>' + esc(preg) + '</div>', 3) +
      rv(traza + semHtml, 4) + '</article>';
  }

  function cardRuta(data) {
    var r = data.rutas_evaluadas;
    var saltos = r && arr(r.saltos_detectados);
    if (!r || !saltos.length) return '';
    var esperada = arr(r.ruta_esperada);
    var present = r.pasos_presentes || {};
    var chain = esperada.map(function (s, i) {
      var falta = present[s] === false;
      return (i ? '<span class="sr-arrow">→</span>' : '') + '<span class="sr-step' + (falta ? ' gap' : '') + '">' + esc(s) + (falta ? ' (falta)' : '') + '</span>';
    }).join('');
    return '<article class="sr-card" data-key="ruta" data-label="Ruta">' +
      rv('<span class="sr-tag l1">Capa 1 · Motor determinista</span>', 0) +
      rv('<h2>El camino de tu razonamiento</h2><p class="sr-muted">La pregunta es: ¿qué pasos llevan desde la evidencia hasta la conclusión?</p>', 1) +
      rv('<div class="sr-route">' + chain + '</div>', 2) +
      rv('<h3>Saltos detectados</h3><ul>' + saltos.map(function (s) { return '<li>' + esc(s.descripcion || s) + '</li>'; }).join('') + '</ul>', 3) + '</article>';
  }

  function claimText(c) {
    if (c === null || c === undefined) return '(afirmación sin texto)';
    if (typeof c === 'string') return c;
    return c.canonical_text || (Array.isArray(c.original_texts) ? c.original_texts.join(' / ') : null) || c.text || c.claim || '(afirmación sin texto)';
  }
  function cardFactual(data) {
    var cf = data.confiabilidad_factual;
    if (!cf) return '';
    var G = [['Verificadas', cf.claims_verificados], ['Refutadas', cf.claims_refutados], ['En conflicto', cf.claims_en_conflicto],
             ['Evidencia insuficiente', cf.claims_evidencia_insuficiente], ['No aplicables', cf.claims_no_aplicables]];
    var total = G.reduce(function (a, g) { return a + arr(g[1]).length; }, 0);
    var body = total === 0 ? '<p class="sr-muted">No se identificaron afirmaciones verificables en el texto.</p>' :
      '<div class="sr-chips">' + G.filter(function (g) { return arr(g[1]).length; }).map(function (g) { return '<span class="sr-chip">' + esc(g[0]) + ': <b>' + arr(g[1]).length + '</b></span>'; }).join('') + '</div>' +
      G.filter(function (g) { return arr(g[1]).length; }).map(function (g) {
        return '<details><summary>' + esc(g[0]) + ' (' + arr(g[1]).length + ')</summary><div class="sr-in">' + arr(g[1]).map(function (c) {
          var f = (c && typeof c === 'object') ? arr(c.fuentes || c.sources) : [];
          var fh = f.map(function (s) {
            var t = typeof s === 'string' ? s : (s && (s.title || s.uri)) || '(fuente)'; var u = s && typeof s === 'object' ? safeUrl(s.uri) : null;
            return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer" style="color:var(--sr-accent)">' + esc(t) + '</a>' : esc(t);
          }).join(', ');
          return '<p>' + ia(claimText(c)) + '<br><span class="sr-muted">' + (fh ? '<span>Fuentes:</span> <span data-no-i18n>' + fh + '</span>' : 'Sin fuentes registradas') + '</span></p>';
        }).join('') + '</div></details>';
      }).join('');
    return '<article class="sr-card" data-key="factual" data-label="Hechos">' +
      rv('<span class="sr-tag l2">Verificación factual</span>', 0) +
      rv('<h2>¿Lo que se afirma es verificable?</h2><p class="sr-muted">Comprobar hechos es distinto de examinar el razonamiento: una afirmación puede ser cierta y estar mal argumentada.</p>', 1) +
      rv(body, 2) + '</article>';
  }

  function cardIA(data) {
    var l = data.llm, g = data.gemini_review, sem = arr(data.semantic_review);
    if (!l && !g && !sem.length && !data.llmError) return '';
    var parts = '';
    if (l) {
      if (l.overall_comment) parts += '<p>' + ia(l.overall_comment) + '</p>';
      var chips = [];
      if (l.evidence_quality) chips.push('<span>Calidad de la evidencia:</span> <b data-no-i18n>' + esc(l.evidence_quality) + '</b>');
      if (l.tone_proportionality) chips.push('<span>Proporción del tono:</span> <b data-no-i18n>' + esc(l.tone_proportionality) + '</b>');
      if (chips.length) parts += '<div class="sr-chips">' + chips.map(function (c) { return '<span class="sr-chip">' + c + '</span>'; }).join('') + '</div>';
      [['Falacias adicionales', l.additional_fallacies], ['Sesgos detectados', l.bias_detected], ['Recursos retóricos', l.rhetorical_devices]].forEach(function (x) {
        if (arr(x[1]).length) parts += '<details><summary>' + x[0] + ' (' + arr(x[1]).length + ')</summary><div class="sr-in"><ul>' + arr(x[1]).map(function (i) { return '<li>' + ia(i) + '</li>'; }).join('') + '</ul></div></details>';
      });
    } else if (data.llmError) {
      parts += '<p class="sr-muted">La lectura con IA no estuvo disponible esta vez. El análisis del motor (Capa 1) no depende de ella.</p>';
    }
    if (g) {
      if (g.interpretacion) parts += '<h3>Interpretación</h3><p data-no-i18n>' + esc(g.interpretacion) + '</p>';
      if (g.contexto) parts += '<h3>Contexto</h3><p data-no-i18n>' + esc(g.contexto) + '</p>';
      if (g.observaciones) parts += '<h3>Observaciones</h3>' + (Array.isArray(g.observaciones) ?
        '<ul data-no-i18n>' + g.observaciones.map(function (o) { return '<li>' + (typeof o === 'string' ? esc(o) : '<b>' + esc(o.tipo || '') + '</b> ' + esc(o.descripcion || o.texto || '')) + '</li>'; }).join('') + '</ul>' : '<p data-no-i18n>' + esc(g.observaciones) + '</p>');
    }
    if (sem.length) {
      var fallidas = sem.filter(revisionFallo).length;
      var falsos = sem.filter(function (it) { return it && it.revision_semantica && it.revision_semantica.falso_positivo === true; }).length;
      if (falsos) parts += '<p><b>Señales que la IA considera falsos positivos: ' + falsos + ' de ' + sem.length + '</b></p><p class="sr-muted">El conteo del motor no cambia. Compara ambas lecturas y decide tú.</p>';
      if (fallidas) parts += '<p class="sr-muted">Señales que la IA no pudo revisar: ' + fallidas + ' de ' + sem.length + '</p>';
      parts += '<details><summary>Revisión de cada señal del motor (' + sem.length + ')</summary><div class="sr-in">' + sem.map(function (it) {
        if (!it || typeof it !== 'object') return '<p>' + ia(it) + '</p>';
        var a = pick(it, ['atomo', 'atom']), c = pick(it, ['criterio', 'criterion']);
        return '<div class="sr-act"><span class="sr-muted">' + (a ? ia(a + (c ? ' · ' + c : '') + (it.indicador_activado ? ' · «' + it.indicador_activado + '»' : '')) : 'Ruta inferencial') + '</span>' + veredictoHtml(it) + '</div>';
      }).join('') + '</div></details>';
      if (sem.some(function (it) { return it && it.id_senal && it.atomo; })) parts += '<div data-auditor hidden></div>';
    }
    var preg = g && arr(g.preguntas_reflexivas).length ? '<div class="sr-ask"><small>Para pensar</small><ul style="margin:6px 0 0;padding-left:18px">' + g.preguntas_reflexivas.map(function (p) { return '<li style="font-size:16px">' + ia(p) + '</li>'; }).join('') + '</ul></div>' : '';
    return '<article class="sr-card" data-key="ia" data-label="Lectura IA">' +
      rv('<span class="sr-tag l2">Capa 2 · Lectura con IA · no cambia el conteo</span>', 0) +
      rv('<h2>Qué podría significar esto en tu texto</h2><p class="sr-muted">La IA aporta contexto: puede decir que algo que el motor marcó era, en realidad, una hipótesis, un ejemplo o una metáfora. Es una interpretación, no una regla.</p>', 1) +
      rv(parts + preg, 2) + '</article>';
  }

  function cardTraza(data, pts, texto) {
    var md = data.metadata || {};
    var ver = md.module_versions || {};
    var verRows = Object.keys(ver).filter(function (k) { return k !== 'protocol'; }).map(function (k) { return '<dt>' + esc(k) + '</dt><dd>' + esc(ver[k]) + '</dd>'; }).join('');
    var proto = ver.protocol || ((typeof getSophiaVersion === 'function') ? getSophiaVersion() : null);
    var atomos = {};
    pts.forEach(function (p) { if (p.atomo) atomos[p.atomo] = (atomos[p.atomo] || 0) + 1; });
    var atomosHtml = Object.keys(atomos).length ? Object.keys(atomos).map(function (a) { return atomBtn(a) + ' ×' + atomos[a]; }).join('<br>') : 'Ninguno se activó';
    var auth = md.authority_map && typeof md.authority_map === 'object' ? Object.keys(md.authority_map).map(function (k) { return '<dt>' + esc(k) + '</dt><dd>' + esc(typeof md.authority_map[k] === 'object' ? JSON.stringify(md.authority_map[k]) : md.authority_map[k]) + '</dd>'; }).join('') : '';
    var desc = arr(data.senales_descartadas), noEval = arr(data.atomos_no_evaluados), MAX = 30;
    var descHtml = desc.length ? '<details><summary>Señales que el motor descartó (' + desc.length + ')</summary><div class="sr-in"><p class="sr-muted">Encontró la palabra, pero el contexto la descartó. No suman al conteo.</p>' +
      desc.slice(0, MAX).map(function (x) {
        return '<div class="sr-act"><b data-no-i18n>«' + esc(x.indicador) + '»</b> <span class="sr-muted">' + esc(critNombre(x.criterio)) + '</span><span class="sr-frag" data-no-i18n>' +
          fragmentoConIndicador({ fragmento: x.fragmento, posicion_indicador: x.posicion, posicion_segmento: x.posicion_segmento }) + '</span>' +
          '<span class="sr-muted"><span>Motivo:</span> <span>' + esc(MOTIVO_DESCARTE[x.motivo] || x.motivo) + '</span>' + (x.contraindicador ? ' ' + ia('(«' + x.contraindicador + '»)') : '') + '</span></div>'; }).join('') +
      (desc.length > MAX ? '<p class="sr-muted">Se muestran las primeras ' + MAX + '.</p>' : '') + '</div></details>' : '';
    var noEvalHtml = noEval.length ? '<details><summary>Criterios que el motor no pudo evaluar (' + noEval.length + ')</summary><div class="sr-in"><p class="sr-muted">No tiene reglas para ellos en este tipo de texto. Que no aparezcan no significa que estén bien.</p><ul>' +
      noEval.map(function (x) { return '<li><span data-no-i18n>' + esc(x.criterio) + '</span> <span>' + esc(critNombre(x.criterio)) + '</span></li>'; }).join('') + '</ul></div></details>' : '';
    return '<article class="sr-card" data-key="traza" data-label="Trazabilidad">' +
      rv('<span class="sr-tag l1">Trazabilidad</span>', 0) +
      rv('<h2>Cómo se obtuvo este resultado</h2><p>Los puntos y su conteo los calcula el <b>motor determinista</b>: reglas explícitas, el mismo texto produce el mismo resultado. La lectura con IA se muestra aparte y no los modifica. Así puedes comprobar, repetir y discutir cada hallazgo.</p>', 1) +
      rv('<dl>' + (proto ? '<dt>Protocolo</dt><dd>' + esc(proto) + '</dd>' : '') + verRows +
        '<dt>Huella del texto</dt><dd data-huella>calculando…</dd>' +
        '<dt>Fecha del análisis</dt><dd>' + esc(new Date().toLocaleString((window.LDI18N && LDI18N.current() !== 'es' && LDI18N.current()) || 'es-CL')) + '</dd>' +
        '<dt>Átomos activados</dt><dd>' + atomosHtml + '</dd>' +
        (md.evidence_density !== undefined ? '<dt>Densidad de evidencia</dt><dd>' + esc(Number(md.evidence_density).toFixed(4)) + '</dd>' : '') + auth + '</dl>' + descHtml + noEvalHtml, 2) +
      rv('<p class="sr-muted" style="margin-top:14px">La huella (SHA-256) identifica el texto exacto que se analizó: si cambias una coma, cambia.</p>', 3) + '</article>';
  }

  function cardCierre(pts, key) {
    var saved = lsGet('ld-sr-turno:' + key) || '';
    var top = pts.length ? 'Elige el punto que revisarías primero y explica por qué. Después, decide tú si cambias algo.' : 'Aunque no se activó ninguna señal, ¿qué parte de tu razonamiento revisarías tú mismo?';
    return '<article class="sr-card" data-key="cierre" data-label="Tu turno">' +
      rv('<p class="sr-kicker">Tu turno</p><h2>¿Qué piensas ahora?</h2>', 0) +
      rv('<p>SOPHIA te mostró dónde mirar. El pensamiento es tuyo.</p><div class="sr-ask"><small>Pregunta final</small>' + esc(top) + '</div>', 1) +
      rv('<textarea id="srTurno" placeholder="Escribe aquí tus ideas (queda solo en tu navegador)">' + esc(saved) + '</textarea><div class="sr-hint" style="text-align:left;margin-top:6px">Esto no se envía a ningún servidor.</div>', 2) +
      rv('<div class="sr-act"><button type="button" class="sr-btn pri" data-act="rey">Conversar con el Rey Filósofo sobre esto</button>' +
        '<button type="button" class="sr-btn" data-act="atomos">Ver el glosario de átomos</button>' +
        '<button type="button" class="sr-btn" data-act="inicio">Volver al inicio</button></div>', 3) + '</article>';
  }

  /* ---------- ensamblado y comportamiento ---------- */
  SOPHIA._renderEvaluation = function (data, out) {
    try {
      if (!data || data.motor_no_disponible) return legacy.call(this, data, out);
      var texto = (this._lastEvaluationData && this._lastEvaluationData.text) || '';
      var pts = buildPoints(data);
      var key = hash32(texto || JSON.stringify(data.fases || []));
      var cards = [cardApertura(data, pts, texto), cardTexto(texto, pts), cardDimensiones(data, pts)]
        .concat(pts.map(function (p) { return cardPunto(data, p, pts.length); }))
        .concat([cardRuta(data), cardFactual(data), cardIA(data), cardTraza(data, pts, texto), cardCierre(pts, key)]).filter(Boolean);
      var mode = lsGet('ld-sr-mode') === 'all' ? 'all' : 'step';
      out.innerHTML = '<div class="sr" data-i18n-partes data-mode="' + mode + '">' +
        '<div class="sr-top"><div class="sr-dots" role="tablist" aria-label="Pasos del resultado"></div><span class="sr-count" aria-live="polite"></span>' +
        '<div class="sr-mode" role="group" aria-label="Modo de lectura"><button type="button" data-mode="step">Paso a paso</button><button type="button" data-mode="all">Ver todo</button></div></div>' +
        '<div class="sr-deck">' + cards.join('') + '</div>' +
        '<div class="sr-nav"><button type="button" class="sr-btn" data-nav="-1">← Atrás</button><button type="button" class="sr-btn pri" data-nav="1">Siguiente →</button></div>' +
        '<div class="sr-hint">Puedes usar las flechas del teclado o deslizar.</div></div>';
      wire(out.querySelector('.sr'), key, texto);
      conectarAuditor(out.querySelector('.sr'), data, texto);
    } catch (e) {
      console.error('SOPHIA recorrido: se usa el render anterior.', e);
      legacy.call(this, data, out);
    }
  };

  function wire(root, key, texto) {
    var cards = [].slice.call(root.querySelectorAll('.sr-card'));
    var dotsBox = root.querySelector('.sr-dots'), count = root.querySelector('.sr-count');
    var prev = root.querySelector('[data-nav="-1"]'), next = root.querySelector('[data-nav="1"]');
    var cur = 0;
    cards.forEach(function (c, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'sr-dot'; b.setAttribute('aria-label', 'Ir a: ' + (c.dataset.label || i + 1));
      b.addEventListener('click', function () { go(i); }); dotsBox.appendChild(b);
    });
    var dots = [].slice.call(dotsBox.children);
    function bars(card) { [].forEach.call(card.querySelectorAll('.sr-bar i'), function (b) { b.style.width = '0'; requestAnimationFrame(function () { requestAnimationFrame(function () { b.style.width = (b.dataset.w || 0) + '%'; }); }); }); }
    function countUp(card) {
      var el = card.querySelector('[data-count]'); if (!el) return;
      var to = Number(el.dataset.count) || 0; if (reduced() || to === 0) { el.textContent = to; return; }
      var t0 = null; function f(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 800); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); } el.textContent = '0'; requestAnimationFrame(f);
    }
    function go(i, scroll) {
      cur = Math.max(0, Math.min(cards.length - 1, i));
      cards.forEach(function (c, j) { c.classList.toggle('on', j === cur); });
      dots.forEach(function (d, j) { d.classList.toggle('on', j === cur); d.classList.toggle('done', j < cur); d.setAttribute('aria-current', j === cur ? 'step' : 'false'); });
      count.textContent = 'Paso ' + (cur + 1) + ' de ' + cards.length;
      prev.disabled = cur === 0; next.disabled = cur === cards.length - 1; next.textContent = cur === cards.length - 2 ? 'Tu turno →' : 'Siguiente →';
      bars(cards[cur]); countUp(cards[cur]);
      if (scroll !== false) { try { root.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); } catch (e) {} }
    }
    function setMode(m) {
      root.dataset.mode = m; lsSet('ld-sr-mode', m);
      [].forEach.call(root.querySelectorAll('.sr-mode button'), function (b) { b.setAttribute('aria-pressed', b.dataset.mode === m ? 'true' : 'false'); });
      if (m === 'all') cards.forEach(function (c) { bars(c); countUp(c); }); else go(cur, false);
    }
    function target(k) { for (var i = 0; i < cards.length; i++) if (cards[i].dataset.key === k) return i; return -1; }

    root.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target : null; if (!t) return;
      var m = t.closest('[data-mode]'); if (m && m.closest('.sr-mode')) return setMode(m.dataset.mode);
      var n = t.closest('[data-nav]'); if (n) return go(cur + Number(n.dataset.nav));
      var g = t.closest('[data-goto]'); if (g) { var i = target(g.dataset.goto); if (i >= 0) { if (root.dataset.mode === 'all') cards[i].scrollIntoView({ behavior: 'smooth', block: 'start' }); else go(i); } return; }
      var a = t.closest('[data-atomo]'); if (a) { var id = a.dataset.atomo, gl = glosarioDe(id);
        var def = gl ? gl.definicion + ' (criterio ' + gl.criterio + ' — ' + gl.nombreCriterio + ')' : 'Definición no disponible (el motor no está cargado o el átomo no existe en el glosario).';
        if (typeof showDefinitionPopup === 'function') showDefinitionPopup('Átomo: ' + esc(id), esc(def)); return; }
      var act = t.closest('[data-act]'); if (act) { var k = act.dataset.act;
        if (k === 'rey') SOPHIA.openReyFilosofo(); else if (k === 'atomos') SOPHIA.navigate('atomos'); else if (k === 'inicio') go(0); }
    });
    root.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('mark[data-goto]')) { e.preventDefault(); e.target.click(); }
    });
    document.addEventListener('keydown', function onKey(e) {
      if (!document.body.contains(root)) return document.removeEventListener('keydown', onKey);
      if (root.dataset.mode !== 'step' || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'ArrowRight') go(cur + 1); else if (e.key === 'ArrowLeft') go(cur - 1);
    });
    var x0 = null; root.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    root.addEventListener('touchend', function (e) {
      if (x0 === null || root.dataset.mode !== 'step') return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (/TEXTAREA|INPUT/.test((e.target || {}).tagName || '') || (e.target.closest && e.target.closest('.sr-text'))) return;
      if (Math.abs(dx) > 60) go(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
    var ta = root.querySelector('#srTurno'); if (ta) ta.addEventListener('input', function () { lsSet('ld-sr-turno:' + key, ta.value); });

    try {
      if (window.crypto && crypto.subtle && texto) {
        crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto)).then(function (buf) {
          var hex = [].map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
          var el = root.querySelector('[data-huella]'); if (el) el.textContent = hex.slice(0, 16) + '… (' + texto.length + ' caracteres)';
        });
      } else { var el = root.querySelector('[data-huella]'); if (el) el.textContent = 'no disponible en este navegador'; }
    } catch (e) {}
    setMode(root.dataset.mode);
    try { root.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); } catch (e) {}
  }
})();

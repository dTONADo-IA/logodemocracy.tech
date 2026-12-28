/* LOGOS · recorrido en 4 etapas.
     1 ¿Te entendimos bien?   2 En qué coinciden y en qué no   3 Dónde podrían encontrarse   4 Tu turno
   Reglas:
   - El análisis se pide solo cuando la persona confirmó las dos posiciones. El servidor también lo exige.
   - Corregir una posición rehace solo ese lado. Si ya había análisis, se borra al llegar la versión nueva.
   - Más desacuerdos o propuestas nunca suman etapas: van en listas y en «Ver más».
   - El avance queda en esta pestaña (sessionStorage), no en el servidor. */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof window.LOGOS === 'undefined') return;

  var GUARDADO = 'ld-logos-recorrido', MAX_ACLARACION = 1500;
  var ETAPAS = ['¿Te entendimos bien?', 'En qué coinciden y en qué no', 'Dónde podrían encontrarse', 'Tu turno'];
  var S = null, ocupado = false, caja = null;

  /* ---------- utilidades ---------- */
  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  // Lo que escribe la IA o la persona no pasa por el traductor de la interfaz: ya viene en su idioma.
  function ia(v) { return '<span data-no-i18n>' + esc(v) + '</span>'; }
  function arr(x) { return Array.isArray(x) ? x.filter(Boolean) : []; }
  function hash32(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(16); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  // El avance y la reflexión son de una cuenta: en un equipo compartido no pasan a la siguiente.
  function cuenta() { try { var u = JSON.parse(localStorage.getItem('platform_user')) || {}; return localStorage.getItem('platform_token') ? String(u.id || u._id || u.email || '') : ''; } catch (e) { return ''; } }
  // Quien empezó sin cuenta y luego entró conserva lo suyo; quien cambió de cuenta o la cerró, parte de cero.
  function esMia(x) { var c = cuenta(); if (x.cuenta && x.cuenta !== c) return false; x.cuenta = c; return true; }
  function guardar() { try { if (S) sessionStorage.setItem(GUARDADO, JSON.stringify(S)); else sessionStorage.removeItem(GUARDADO); } catch (e) {} }
  function mas(titulo, html) { return html ? '<details><summary>' + titulo + '</summary><div class="lr-in">' + html + '</div></details>' : ''; }
  function lista(l) { return '<ul class="lr-pills">' + l.map(function (x) { return '<li>' + ia(x) + '</li>'; }).join('') + '</ul>'; }
  function listas() { return S.lados.a.confirmada && S.lados.b.confirmada; }

  /* ---------- naturaleza del desacuerdo (Academia: que-es-logos, seccion 5) ---------- */
  var TIPOS = [
    { re: /factual/i, nombre: 'Factual', que: 'Discrepan sobre los hechos.', preg: '¿Qué dato o evidencia permitiría saber qué ocurrió realmente?' },
    { re: /causal/i, nombre: 'Causal', que: 'Discrepan sobre qué causa qué.', preg: '¿Qué mostraría que el efecto viene de esa causa y no de otra?' },
    { re: /conceptual/i, nombre: 'Conceptual', que: 'Usan o entienden de manera distinta un mismo concepto.', preg: '¿Qué significa para cada posición la palabra clave? ¿Están hablando de lo mismo?' },
    { re: /normativ/i, nombre: 'Normativo', que: 'Discrepan sobre valores, principios o criterios de deseabilidad.', preg: '¿Qué valor está en juego para cada posición, y cuál priorizaría cada una?' },
    { re: /metodol/i, nombre: 'Metodológico', que: 'Discrepan sobre cómo conocer o evaluar el problema.', preg: '¿Qué tipo de evidencia aceptaría cada parte como suficiente?' },
    { re: /estrat/i, nombre: 'Estratégico', que: 'Comparten un objetivo, pero no el camino para alcanzarlo.', preg: '¿Qué objetivo comparten? ¿Qué cambiaría si acordaran el camino?' }
  ];
  var SIN_TIPO = { nombre: 'Sin clasificar', que: 'LOGOS no pudo clasificar esta diferencia con certeza.', preg: '¿Es una diferencia sobre hechos, sobre valores o sobre cómo se definen las palabras?' };
  function tipos(t) {
    var l = arr(Array.isArray(t) ? t : [t]).map(function (x) { return TIPOS.filter(function (y) { return y.re.test(x); })[0]; }).filter(Boolean);
    return l.length ? l : [SIN_TIPO];
  }

  /* ---------- etapa 1 ---------- */
  function afirmaciones(rec) {
    var exp = [], inf = [];
    arr(rec.argumentos).concat(arr(rec.evidencia)).forEach(function (x) { (x.origen === 'inferido' ? inf : exp).push(x.texto); });
    arr(rec.supuestos).forEach(function (x) { inf.push(x.texto); });
    return { exp: exp, inf: inf };
  }
  function posicion(l) {
    var L = l.toUpperCase(), x = S.lados[l], g = afirmaciones(x.rec), quedan = S.correcciones - x.aclaraciones.length;
    return '<section class="lr-pos" aria-labelledby="lrPos' + L + '"><h3 id="lrPos' + L + '">Posición ' + L + '</h3>' +
      '<div class="lr-quote">' + ia(x.rec.afirmacion_central) + '</div>' +
      (x.cambio === true ? '<p class="lr-note">Logos rehízo esta posición con tu aclaración. Revísala de nuevo.</p>'
        : x.cambio === false ? '<p class="lr-note warn">Tu aclaración casi no cambió el resultado. Revisa si ahora representa la posición.</p>' : '') +
      '<p>' + (x.confirmada ? '<span class="lr-st ok">✓ Confirmada como fiel</span>' : '<span class="lr-st">Sin confirmar</span>') + '</p>' +
      '<div class="lr-act">' + (x.confirmada ? '' : '<button type="button" class="lr-btn pri" data-lr="confirmar" data-lado="' + l + '">Sí, es fiel</button>') +
        (quedan > 0 ? '<button type="button" class="lr-btn" data-lr="abrir-corr" data-lado="' + l + '" aria-expanded="' + !!x.editando + '">Hay algo que corregir</button>'
          : '<p class="lr-note">Ya usaste todas las correcciones de esta posición.</p>') + '</div>' +
      (x.editando && quedan > 0 ? '<div class="lr-corr"><label for="lrCorr' + L + '">¿Qué está mal o qué falta en esta reconstrucción?</label>' +
        '<textarea id="lrCorr' + L + '" data-borrador="' + l + '" maxlength="' + MAX_ACLARACION + '" placeholder="Escribe con tus palabras lo que quieres decir realmente">' + esc(x.borrador || '') + '</textarea>' +
        (S.analisis ? '<p class="lr-note warn">Al corregir se borra el análisis actual y tendrás que pedir otro.</p>' : '') +
        '<div class="lr-act"><button type="button" class="lr-btn pri" data-lr="corregir" data-lado="' + l + '">Corregir esta posición</button><button type="button" class="lr-btn" data-lr="abrir-corr" data-lado="' + l + '">Cancelar</button></div>' +
        '<p class="lr-note warn" data-msg="' + l + '" role="status"></p></div>' : '') +
      mas('Ver más: qué dice y qué dedujo Logos',
        (g.exp.length ? '<h4><span class="lr-b exp">Explícito</span></h4><p class="lr-muted">Aparece en el texto o en tu aclaración.</p>' + lista(g.exp) : '') +
        (g.inf.length ? '<h4><span class="lr-b inf">Inferencia de LOGOS</span></h4><p class="lr-muted">Son supuestos o ideas que el texto no dice tal cual. Si alguna no te representa, es una buena razón para corregir.</p>' + lista(g.inf) : '')) +
      '</section>';
  }
  function etapa1() {
    return '<p>No vamos a decidir quién tiene razón. Primero comprobamos que entendimos bien cada posición. Si no es tuya, pídele a quien la sostiene que la revise.</p>' +
      '<div class="lr-dos">' + posicion('a') + posicion('b') + '</div>' +
      (S.analisis ? '' : '<div class="lr-analizar"><p id="lrFalta">' + (listas() ? 'Las dos posiciones están confirmadas. Logos analizará exactamente estos textos.' : 'Confirma las dos posiciones para analizarlas.') + '</p>' +
        '<button type="button" class="lr-btn pri" data-lr="analizar" aria-describedby="lrFalta"' + (listas() ? '' : ' disabled') + '>Analizar las dos posiciones</button></div>');
  }

  /* ---------- etapa 2 ---------- */
  function etapa2() {
    var d = S.analisis, ac = arr(d.acuerdos), ds = arr(d.desacuerdos), sup = arr(d.supuestos_compartidos), m = d.steelman || {};
    return '<p>Toca un desacuerdo para ver de qué tipo es y cómo examinarlo.</p><ul class="lr-lista">' +
      ac.map(function (a) { return '<li><span class="lr-b exp">Coinciden</span><div class="lr-tx">' + ia(a) + '</div></li>'; }).join('') +
      ds.map(function (x) {
        var t = tipos(x.tipo);
        return '<li class="lr-des"><details><summary><span class="lr-b dis">Discrepan</span><span class="lr-tx">' + ia(x.texto) + '</span></summary><div class="lr-in">' +
          t.map(function (y) { return '<p><b>' + y.nombre + '</b><br><span>' + y.que + '</span></p>'; }).join('') +
          '<div class="lr-ask"><small>Pregunta para examinarlo</small><p>' + t[0].preg + '</p></div></div></details></li>';
      }).join('') + '</ul>' +
      (ac.length ? '' : '<p class="lr-muted">Logos no encontró acuerdos explícitos.</p>') +
      (ds.length ? '' : '<p class="lr-muted">Logos no encontró desacuerdos explícitos. Puede que las posiciones sean compatibles, o que el material no alcance para ver la diferencia.</p>') +
      mas('Supuestos compartidos', sup.length ? '<p class="lr-muted">Ideas que ambas dan por sentadas, aunque no siempre lo digan.</p>' + lista(sup) : '') +
      mas('La mejor versión de cada posición', (m.a ? '<h4>Posición A</h4><p>' + ia(m.a) + '</p>' : '') + (m.b ? '<h4>Posición B</h4><p>' + ia(m.b) + '</p>' : ''));
  }

  /* ---------- etapa 3 ---------- */
  function etapa3() {
    var d = S.analisis, cs = arr(d.convergencias), gs = arr(d.sintesis_generativa);
    return '<p>Son propuestas para examinar, no conclusiones.</p>' +
      (cs.length ? '<h3>Puntos de encuentro</h3><ul class="lr-lista">' + cs.map(function (c) {
        return '<li><span class="lr-b ' + (c.estado === 'encontrada' ? 'exp">Encontrado' : 'inf">Posible') + '</span><div class="lr-tx">' + ia(c.texto) + '</div></li>';
      }).join('') + '</ul>' : '<p class="lr-muted">Logos no encontró puntos de encuentro en este material.</p>') +
      (d.sintesis_relacional ? '<h3>¿Cómo se relacionan A y B?</h3><p>' + ia(d.sintesis_relacional) + '</p>' : '') +
      (gs.length ? '<h3>Propuestas nuevas</h3><ul class="lr-lista">' + gs.map(function (g) {
        return '<li><span class="lr-b ' + (g.tipo === 'problema' ? 'inf">Otra pregunta' : 'exp">Propuesta') + '</span><div class="lr-tx">' + ia(g.texto) + '</div></li>';
      }).join('') + '</ul>' : '');
  }

  /* ---------- etapa 4 ---------- */
  function claveTurno() { var c = cuenta(); return 'ld-lr-turno:' + (c ? hash32(c) + ':' : '') + hash32(S.textos.a + '\u0001' + S.textos.b); }
  function etapa4() {
    var q = arr(S.analisis.preguntas_deliberativas);
    return (q.length ? '<div class="lr-ask"><small>Para seguir pensando</small>' + q.slice(0, 2).map(function (x) { return '<p>' + ia(x) + '</p>'; }).join('') + '</div>' : '') +
      '<label class="lr-lab" for="lrTurno">¿Qué cambió en tu comprensión?</label><textarea id="lrTurno" placeholder="Escribe aquí tus ideas (queda solo en tu navegador)">' + esc(lsGet(claveTurno()) || '') + '</textarea>' +
      '<div class="lr-act"><button type="button" class="lr-btn pri" data-lr="rey">Conversar con el Rey Filósofo sobre esto</button><button type="button" class="lr-btn" data-lr="otra">Comparar otras posiciones</button></div>' +
      '<div class="lr-mas">' + mas('Más preguntas', q.length > 2 ? lista(q.slice(2)) : '') +
      mas('Cómo se construyó este mapa', traza()) +
      mas('Enviar un comentario sobre LOGOS', '<textarea id="lrFb" aria-label="Comentario" placeholder="¿Qué te gustó, qué no, qué mejorarías?"></textarea><div class="lr-act"><button type="button" class="lr-btn" data-lr="fb">Enviar comentario</button></div><p class="lr-note" id="lrFbMsg" role="status"></p>') + '</div>';
  }
  function traza() {
    var modelos = arr((S.analisis.metadata || {}).modelos_ia), idioma = window.LDI18N && LDI18N.current() !== 'es' ? LDI18N.current() : 'es-CL';
    function fila(l) {
      var L = l.toUpperCase(), x = S.lados[l], g = afirmaciones(x.rec);
      return '<dt>Posición ' + L + '</dt><dd><span>Confirmada.</span> <span>Correcciones: ' + x.aclaraciones.length + '</span>. <span>Explícitas: ' + g.exp.length + '</span>. <span>Inferidas: ' + g.inf.length + '</span></dd>' +
        '<dt>Huella del texto ' + L + '</dt><dd data-huella="' + l + '">calculando…</dd>';
    }
    return '<p>Logos analizó exactamente las dos reconstrucciones que confirmaste, después de que las confirmaste. No volvió a leer los textos originales.</p>' +
      '<dl>' + fila('a') + fila('b') + '<dt>Fecha</dt><dd data-no-i18n>' + esc(new Date(S.analizado).toLocaleString(idioma)) + '</dd>' +
      (modelos.length ? '<dt>Modelos de IA</dt><dd data-no-i18n>' + esc(modelos.join(', ')) + '</dd>' : '') + '</dl>' +
      '<p class="lr-muted">La huella (SHA-256) identifica el texto exacto enviado, incluidas tus aclaraciones: si cambias una coma, cambia.</p>';
  }
  function huellas() {
    [].forEach.call(caja.querySelectorAll('[data-huella]'), function (el) {
      var l = el.dataset.huella, t = [S.textos[l]].concat(S.lados[l].aclaraciones).join('\n\n');
      if (!window.crypto || !crypto.subtle) { el.textContent = 'no disponible en este navegador'; return; }
      crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)).then(function (b) {
        el.setAttribute('data-no-i18n', '');
        el.textContent = [].map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('').slice(0, 16) + '…';
      });
    });
  }

  /* ---------- pantalla ---------- */
  function pintar(foco) {
    caja = document.getElementById('logos-output'); if (!caja || !S) return;
    if (!S.analisis) S.etapa = 1;
    var n = S.etapa, vista = [etapa1, etapa2, etapa3, etapa4][n - 1]();
    caja.innerHTML = '<div class="lr" data-i18n-partes><ol class="lr-pasos">' + ETAPAS.map(function (t, i) {
      return '<li><button type="button" data-etapa="' + (i + 1) + '"' + (i + 1 === n ? ' aria-current="step"' : '') + (i && !S.analisis ? ' disabled' : '') + '><b data-no-i18n>' + (i + 1) + '</b><span>' + t + '</span></button></li>';
    }).join('') + '</ol><p class="lr-count">Etapa ' + n + ' de 4</p><h2 tabindex="-1" id="lrTitulo">' + ETAPAS[n - 1] + '</h2><div id="lrError"></div>' + vista +
      (S.analisis ? '<div class="lr-nav">' + (n > 1 ? '<button type="button" class="lr-btn" data-etapa="' + (n - 1) + '">Atrás</button>' : '<span></span>') +
        (n < 4 ? '<button type="button" class="lr-btn pri" data-etapa="' + (n + 1) + '">Siguiente</button>' : '') + '</div>' : '') + '</div>';
    LOGOS._lastComparison = S.analisis ? { posicionA: S.textos.a, posicionB: S.textos.b, timestamp: S.analizado,
      resultado: Object.assign({ reconstruccion_completa: { a: S.lados.a.rec, b: S.lados.b.rec }, confirmadas: true }, S.analisis) } : null;
    if (n === 4) huellas();
    guardar();
    if (foco) { var t = document.getElementById('lrTitulo'); t.focus({ preventScroll: true }); caja.firstChild.scrollIntoView({ block: 'start' }); }
  }
  function mostrarError(e, reintentar) {
    var d = document.getElementById('lrError') || document.getElementById('logos-output'); if (!d) return;
    d.innerHTML = LDEspera.error(e, reintentar); d.scrollIntoView({ block: 'center' });
  }

  /* ---------- servidor ---------- */
  function sesionPersona() {
    try { var t = window.LDIdentityProvider && LDIdentityProvider.getToken(); return t ? { Authorization: 'Bearer ' + t } : {}; } catch (e) { return {}; }
  }
  // Pide una operación con su pantalla de espera. Si falla, lo que la persona ya hizo queda como estaba.
  function pedir(ruta, cuerpo, espera, alTerminar, reintentar) {
    if (ocupado) return; ocupado = true;
    var control = new AbortController(), cancelado = false, bien = false, corte = setTimeout(function () { control.abort(); }, 75000);
    var error = document.getElementById('lrError'); if (error) error.innerHTML = '';
    var ventana = LDEspera.abrir({ id: 'logos-' + ruta, tipo: 'comparar', titulo: espera.titulo, pasos: espera.pasos, datos: LOGOS.DATOS, cancelar: function () { cancelado = true; control.abort(); } });
    return fetch('/api/logos/' + ruta, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, sesionPersona()), body: JSON.stringify(cuerpo), signal: control.signal })
      .then(function (r) {
        return r.json().catch(function () { return null; }).then(function (j) {
          if (r.ok && j) return j;
          var e = new Error((j && j.error) || 'El servidor respondió ' + r.status); e.status = r.status; e.code = j && j.code; throw e;
        });
      })
      .then(function (j) { bien = true; ventana.cerrar(true); ocupado = false; alTerminar(j); })
      .catch(function (e) {
        if (bien) throw e;
        ventana.cerrar(false); ocupado = false; if (cancelado) return;
        // Vencida o cambiada: hay que partir de los textos. Con el tope alcanzado, repetir no sirve.
        if (e.code === 'LOGOS_FIRMA') reintentar = function () { comparar(S.textos.a, S.textos.b); };
        if (/_TOPE$|_LIMIT_REACHED$/.test(e.code || '')) reintentar = null;
        mostrarError(e, reintentar);
      })
      .then(function () { clearTimeout(corte); ocupado = false; });
  }
  function comparar(a, b) {
    return pedir('reconstruir', { posicionA: a, posicionB: b }, { titulo: 'Leyendo las dos posiciones', pasos: ['Reconstruye lo que sostiene cada posición, por separado.', 'Después te pregunta si entendió bien.'] }, function (j) {
      var lado = function (x) { return { rec: x.reconstruccion, firma: x.firma, confirmada: false, aclaraciones: [], cambio: null, editando: false, borrador: '' }; };
      S = { cuenta: cuenta(), textos: { a: a, b: b }, lados: { a: lado(j.a), b: lado(j.b) }, correcciones: j.correcciones || 3, analisis: null, analizado: null, etapa: 1 };
      pintar(true);
    }, function () { comparar(a, b); });
  }
  function corregir(l) {
    var x = S.lados[l], nota = (x.borrador || '').trim(), m = caja.querySelector('[data-msg="' + l + '"]');
    if (!nota) { if (m) m.textContent = 'Escribe qué está mal antes de corregir.'; return; }
    var aclaraciones = x.aclaraciones.concat([nota]);
    pedir('corregir', { lado: l, texto: S.textos[l], firma: x.firma, aclaraciones: aclaraciones }, { titulo: 'Rehaciendo la Posición ' + l.toUpperCase(), pasos: ['Vuelve a leer el texto con tu aclaración.', 'La otra posición no cambia.'] }, function (j) {
      S.lados[l] = { rec: j.reconstruccion, firma: j.firma, confirmada: false, aclaraciones: aclaraciones, cambio: JSON.stringify(j.reconstruccion) !== JSON.stringify(x.rec), editando: false, borrador: '' };
      S.analisis = null; S.analizado = null; pintar();
      var h = document.getElementById('lrPos' + l.toUpperCase()); if (h) h.scrollIntoView({ block: 'center' });
    }, function () { corregir(l); });
  }
  function analizar() {
    if (!listas()) return;
    var env = function (x) { return { reconstruccion: x.rec, firma: x.firma, confirmada: x.confirmada }; };
    pedir('analizar', { a: env(S.lados.a), b: env(S.lados.b) }, { titulo: 'Analizando lo que confirmaste', pasos: ETAPAS.slice(1) }, function (j) {
      S.analisis = j; S.analizado = new Date().toISOString(); S.etapa = 2; pintar(true);
    }, analizar);
  }
  function comentar(boton) {
    var fb = document.getElementById('lrFb'), m = document.getElementById('lrFbMsg'), t = fb.value.trim();
    if (!t) { m.textContent = 'Escribe algo antes de enviar.'; return; }
    boton.disabled = true; m.textContent = 'Enviando…';
    fetch('/api/logos/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ comentario: t, timestamp: new Date().toISOString() }) })
      .then(function (r) { if (!r.ok) throw new Error(); m.textContent = '¡Gracias! Tu comentario fue enviado.'; fb.value = ''; })
      .catch(function () { m.textContent = 'No se pudo enviar. Inténtalo de nuevo más tarde.'; })
      .then(function () { boton.disabled = false; });
  }

  /* ---------- eventos ---------- */
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('#logos-output button'); if (!b || b.disabled || !S || ocupado) return;
    if (!esMia(S)) { S = null; LOGOS._lastComparison = null; guardar(); LOGOS.navigate('comparar'); return; }
    if (b.dataset.etapa) { S.etapa = +b.dataset.etapa; return pintar(true); }
    var k = b.dataset.lr, l = b.dataset.lado;
    if (k === 'confirmar') { S.lados[l].confirmada = true; S.lados[l].editando = false; S.lados[l].cambio = null; pintar(); var sig = caja.querySelector('[data-lr="' + (listas() ? 'analizar' : 'confirmar') + '"]'); if (sig) sig.focus({ preventScroll: true }); }
    else if (k === 'abrir-corr') { S.lados[l].editando = !S.lados[l].editando; pintar(); var t = document.getElementById('lrCorr' + l.toUpperCase()) || caja.querySelector('[data-lr="abrir-corr"][data-lado="' + l + '"]'); if (t) t.focus({ preventScroll: true }); }
    else if (k === 'corregir') corregir(l);
    else if (k === 'analizar') analizar();
    else if (k === 'rey') LOGOS.openReyFilosofo();
    else if (k === 'otra') { S = null; LOGOS._lastComparison = null; guardar(); LOGOS.navigate('comparar'); window.scrollTo(0, 0); }
    else if (k === 'fb') comentar(b);
  });
  document.addEventListener('input', function (ev) {
    var t = ev.target; if (!S || !t.dataset) return;
    if (t.dataset.borrador) { S.lados[t.dataset.borrador].borrador = t.value; guardar(); }
    else if (t.id === 'lrTurno') lsSet(claveTurno(), t.value);
  });

  /* Al entrar o volver a «Comparar», recupera lo que estaba en curso en esta pestaña. */
  function recuperar() {
    if (!S) { try { S = JSON.parse(sessionStorage.getItem(GUARDADO)); } catch (e) { S = null; } }
    if (!S || !S.textos || !S.lados || !esMia(S)) { S = null; LOGOS._lastComparison = null; guardar(); return; }
    document.getElementById('logos-posicion-a').value = S.textos.a; document.getElementById('logos-posicion-b').value = S.textos.b;
    pintar();
  }
  LOGOS.recorrido = { comparar: comparar, recuperar: recuperar };
  if (document.getElementById('logos-output')) recuperar();
})();

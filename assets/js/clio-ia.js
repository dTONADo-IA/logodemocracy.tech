/* =========================================================
   Clío · Hipótesis, análisis de lo reunido y titulares (función nueva `clio-analisis`)
   clio-app.js la crea con sus utilidades: ClioIA(c). Apagada, no dibuja nada.
   Lo que escribe la persona o la IA va con data-no-i18n: no pasa por el traductor.
   ========================================================= */
window.ClioIA = function (c) {
  'use strict';
  var S = c.S, api = c.api, esc = c.esc, root = c.root, abierto = true, conDocs = false, tit = null;   // tit: { id, lista, vistos, error }
  var T = function (s) { return window.LDI18N ? LDI18N.t(s) : s; };
  function activa() { return !!(window.LDModulos && LDModulos.activo('clio-analisis')); }
  function editable() { return S.inv && (S.inv.estado === 'borrador' || S.inv.estado === 'devuelta'); }
  function conFuente(i) { return i.notas.filter(function (n) { return n.capa === 'HECHO' && n.origen !== 'documento' && n.texto && /^https?:\/\//i.test(n.url || ''); }).length + i.pistas.filter(function (p) { return p.capa === 'HECHO' || p.capa === 'PATRON'; }).length; }
  function propios(i) { return i.notas.filter(function (n) { return n.origen === 'documento' && n.texto; }).length; }
  function principal(i) { return i.notas.filter(function (n) { return n.capa === 'HIPOTESIS' && String(n.texto || '').trim(); })[0] || null; }

  /* ---------- la hipótesis, a la vista en todas las pestañas ---------- */
  function banda() {
    var i = S.inv; if (!i || !activa()) return '';
    var h = principal(i), ed = editable(), pr = propios(i), n = conFuente(i) + (conDocs ? pr : 0), de = function (p) { return i.notas.filter(function (x) { return x.capa === 'HECHO' && x.postura === p; }).length; };
    if (!h && !ed && !i.analisis) return '';
    return '<section class="ci-banda" aria-label="Tu hipótesis">' +
      (h ? '<p class="ci-k">Tu hipótesis, todavía no probada</p><p class="ci-h" data-no-i18n>' + esc(h.texto) + '</p>' + (de('favor') + de('contra') ? '<p class="ca-muted"><span>Hechos a favor: ' + de('favor') + '</span> · <span>Hechos en contra: ' + de('contra') + '</span></p>' : '')
        : ed ? '<label class="ci-k" for="ciHip">¿Qué crees que está pasando?</label><textarea id="ciHip" maxlength="600" placeholder="Una explicación posible, no probada"></textarea>' : '') +
      (ed ? '<div class="ca-actions">' + (h ? '' : '<button class="clio-btn" type="button" data-ci="hipotesis">Guardar como hipótesis</button>') +
        '<button class="clio-btn clio-btn--primary" type="button" data-ci="analizar"' + (n >= 2 ? '' : ' disabled') + '>' + (i.analisis ? 'Analizar de nuevo' : 'Analizar lo reunido') + '</button>' +
        (h ? '<button class="ca-more" type="button" data-ci="ver-hipotesis">Cambiar la hipótesis</button>' : '') + '</div>' +
        (pr ? '<label class="cx-si"><input type="checkbox" data-ci-docs' + (conDocs ? ' checked' : '') + '><span>Incluir también las citas de mis documentos: se enviarán a la IA</span></label>' : '') +
        (n >= 2 ? '<p class="ca-help">La IA recibe tus hechos y tu hipótesis, y busca relaciones entre ellos.</p>' : '<p class="ca-help">Guarda al menos 2 hechos con su enlace para poder analizarlos.</p>') : '') +
      '<div id="ciEspera" aria-live="polite"></div>' + htmlAnalisis(i) + '</section>';
  }

  /* ---------- el análisis ---------- */
  var LECTURA = { apoya: 'Tus hechos la apoyan, pero no la prueban', debilita: 'Tus hechos la debilitan', mixto: 'Hay hechos en los dos sentidos', no_alcanza: 'Todavía no alcanza para decir algo' };
  var ALCANCE = { se_sostiene: 'Tu conclusión se sostiene con tus hechos', en_parte: 'Tus hechos sostienen una parte de tu conclusión', mas_alla: 'Tu conclusión va más lejos que tus hechos' };
  function cita(i, refs) {
    var l = (refs || []).map(function (r) { return i.notas.filter(function (n) { return n.id === r; })[0] || i.pistas.filter(function (p) { return p.ref === r; })[0]; }).filter(Boolean);
    if (!l.length) return refs && refs.length ? '<p class="ca-muted">Ya no están en tu cuaderno los hechos que citaba.</p>' : '';
    return '<details class="ci-cita"><summary class="ca-more">Se basa en estos hechos: ' + l.length + '</summary><ul class="ct-hechos">' + l.map(function (x) {
      var u = /^https?:\/\//i.test(x.url || '') ? x.url : null;
      return '<li><span data-no-i18n>' + esc(x.texto || x.titulo) + '</span>' + (u ? ' <a href="' + esc(u) + '" target="_blank" rel="noopener" data-no-i18n>' + esc(x.fuente || 'Fuente') + ' ↗</a>' : '') + '</li>';
    }).join('') + '</ul></details>';
  }
  function parte(i, titulo, lista) { return lista && lista.length ? '<h3>' + titulo + '</h3><ul class="ci-lista">' + lista.map(function (x) { return '<li><p data-no-i18n>' + esc(x.texto) + '</p>' + cita(i, x.hechos) + ClioOpinion.boton('analisis', x.texto) + '</li>'; }).join('') + '</ul>' : ''; }
  function htmlAnalisis(i) {
    var a = i.analisis; if (!a) return '';
    return '<details class="ci-analisis" id="ciAnalisis"' + (abierto ? ' open' : '') + '><summary><span>Análisis de lo reunido</span> <span class="ca-muted">' + c.fecha(a.fecha) + '</span></summary>' +
      (a.al_dia === false ? '<div class="ca-note">Tu cuaderno cambió después de este análisis. Puedes pedirlo de nuevo.</div>' : '') +
      (a.hipotesis ? '<h3>' + LECTURA[a.hipotesis.lectura] + '</h3><p data-no-i18n>' + esc(a.hipotesis.texto) + '</p>' + cita(i, a.hipotesis.hechos) + (a.hipotesis.fija ? '' : ClioOpinion.boton('hipotesis', a.hipotesis.texto)) : '') +
      (a.conclusion ? '<h3>' + ALCANCE[a.conclusion.alcance] + '</h3><p data-no-i18n>' + esc(a.conclusion.texto) + '</p>' + cita(i, a.conclusion.hechos) + (a.conclusion.fija ? '' : ClioOpinion.boton('conclusion', a.conclusion.texto)) : '') +
      (a.coincidencias.length + a.contradicciones.length ? '' : '<p>Por ahora no hay una relación clara entre tus hechos.</p>') + parte(i, 'Lo que coincide', a.coincidencias) + parte(i, 'Lo que se contradice', a.contradicciones) + parte(i, 'Lo que falta saber', a.vacios) + parte(i, 'Qué buscar ahora', a.pasos) +
      '<p class="ca-help">Lo escribió una IA a partir de tus hechos y puede equivocarse. Abre las fuentes antes de sacar conclusiones.</p><button type="button" class="ca-more rf-pide" data-rf-pide="' + esc(a.conclusion ? a.conclusion.texto : a.hipotesis ? a.hipotesis.texto : '') + '">Conversarlo con el Rey Filósofo</button></details>';
  }

  /* ---------- ayuda para poner a prueba una hipótesis ---------- */
  function ayuda(n, k) { return activa() && editable() && n.capa === 'HIPOTESIS' ? '<div class="ca-actions"><button class="clio-btn" type="button" data-ci-contraste="' + k + '">Proponer cómo comprobarla o descartarla</button></div><div data-ci-msg="' + k + '" aria-live="polite"></div>' : ''; }
  function postura(n, k, dis) {
    if (!activa() || n.capa !== 'HECHO') return '';
    return '<label class="ca-lab" for="ciPo' + k + '">Respecto de tu hipótesis</label><select id="ciPo' + k + '" data-nf="postura" data-n="' + k + '"' + dis + '>' + [['', 'Sin marcar'], ['favor', 'A favor'], ['contra', 'En contra']].map(function (o) { return '<option value="' + o[0] + '"' + ((n.postura || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
  }

  /* ---------- titulares ---------- */
  function titulares() {
    var i = S.cont; if (!activa() || S.contTipo !== 'inv' || !i || !conFuente(i)) return '';
    if (!tit || tit.id !== i.id) tit = { id: i.id, lista: [], vistos: [], error: null };
    return '<section class="ci-tit" aria-label="Titulares"><h2>Elige un titular</h2>' +
      (tit.lista.length ? '<ul class="ci-op">' + tit.lista.map(function (t, k) { return '<li><button type="button" class="ci-ti" data-ci-titular="' + k + '" aria-pressed="' + (i.titulo === t.texto) + '" data-no-i18n lang="es">' + esc(t.texto) + '</button>' + cita(i, t.hechos) + '</li>'; }).join('') + '</ul>'
        : '<p class="ca-help">La IA propone cinco, basados solo en los hechos que guardaste. El que elijas se usa en todos los formatos.</p>') +
      '<div class="ca-actions"><button class="clio-btn" type="button" data-ci="titulares">' + (tit.lista.length ? 'Proponer otros cinco' : 'Proponer cinco titulares') + '</button></div><div id="ciTitMsg" aria-live="polite">' + (tit.error ? '<div class="ca-note ca-note--warn">' + esc(tit.error) + '</div>' : '') + '</div></section>';
  }

  /* ---------- acciones ---------- */
  function pintar() { var y = window.scrollY; c.pintarMesa(); window.scrollTo(0, y); }
  root.addEventListener('change', function (ev) { if (ev.target.hasAttribute('data-ci-docs')) { conDocs = ev.target.checked; pintar(); var x = root.querySelector('[data-ci-docs]'); if (x) x.focus(); } });
  // Al cambiar de pestaña el análisis queda plegado: no empuja lo que se vino a hacer.
  root.addEventListener('click', function (ev) { if (ev.target.closest('[data-tab]')) abierto = false; }, true);
  root.addEventListener('toggle', function (ev) { if (ev.target.id === 'ciAnalisis') abierto = ev.target.open; }, true);
  root.addEventListener('click', function (ev) {
    var t = ev.target.closest('button'); if (!t || !root.contains(t)) return;
    var a = t.getAttribute('data-ci'), i = S.inv;
    if (a === 'hipotesis') {
      var tx = document.getElementById('ciHip').value.trim(); if (tx.length < 5) { document.getElementById('ciHip').focus(); return; }
      i.notas.push({ id: 'n' + Date.now().toString(36), capa: 'HIPOTESIS', texto: tx, url: '', fuente: '', contraste: '' }); pintar(); c.guardar(true);
    } else if (a === 'ver-hipotesis') {
      var h = principal(i); S.notaAb[h.id] = true; S.tab = 'nb'; c.pintarMesa(); c.enfocarNota(i.notas.indexOf(h));
    } else if (a === 'analizar') {
      root.querySelectorAll('[data-ci=analizar]').forEach(function (b) { b.disabled = true; });
      document.getElementById('ciEspera').innerHTML = LDEspera.html('comparar', 'Buscando relaciones entre tus hechos…', 'Clío comprueba que cada punto cite hechos de tu cuaderno.');
      // Primero se guarda lo que estuviera a medio escribir: el análisis lee lo guardado.
      c.guardarYa().then(function () { return api('/ia/analisis/' + encodeURIComponent(i.id), { method: 'POST', body: { documentos: conDocs && propios(i) > 0 } }); }).then(function (r) {
        i.analisis = r.analisis; abierto = true; if (window.LDInsignias) LDInsignias.revisar(); if (S.inv !== i || !document.getElementById('ciEspera')) return;
        c.pintarMesa(); var d = document.getElementById('ciAnalisis'); if (d) { d.scrollIntoView({ block: 'start' }); d.querySelector('summary').focus({ preventScroll: true }); }
      }).catch(function (e) {
        if (S.inv !== i) return; var m = document.getElementById('ciEspera'); if (m) m.innerHTML = '<div class="ca-note ca-note--warn">' + esc(LDEspera.texto(e)) + '</div>';
        root.querySelectorAll('[data-ci=analizar]').forEach(function (b) { b.disabled = false; });
      });
    } else if (t.hasAttribute('data-ci-contraste')) {
      var n = i.notas[+t.getAttribute('data-ci-contraste')], msg = t.parentNode.nextElementSibling; t.disabled = true;
      LDEspera.en(msg, 'examinar', 'Pensando cómo ponerla a prueba…');
      api('/ia/contraste/' + encodeURIComponent(i.id), { method: 'POST', body: { hipotesis: n.texto } }).then(function (r) {
        var p = T('Para comprobarla:') + ' ' + r.comprobar + '\n' + T('Para descartarla:') + ' ' + r.descartar + (r.fuentes.length ? '\n' + T('Dónde buscar:') + ' ' + r.fuentes.map(T).join(', ') : '');
        n.contraste = (String(n.contraste || '').trim() ? n.contraste.trim() + '\n\n' : '') + p;   // se suma a lo escrito, nunca lo reemplaza
        n.contraste = n.contraste.slice(0, 1000); S.notaAb[n.id] = true; if (S.inv !== i) return; if (S.tab === 'nb') pintar(); c.guardar(true);
      }).catch(function (e) { t.disabled = false; msg.innerHTML = '<div class="ca-note ca-note--warn">' + esc(LDEspera.texto(e)) + '</div>'; });
    } else if (a === 'titulares') {
      var x = tit; t.disabled = true; x.error = null; LDEspera.en(document.getElementById('ciTitMsg'), 'examinar', 'Buscando titulares en tus hechos…');
      api('/ia/titulares/' + encodeURIComponent(x.id), { method: 'POST', body: { evitar: x.vistos } }).then(function (r) { x.lista = r.titulares; x.vistos = x.vistos.concat(r.titulares.map(function (y) { return y.texto; })).slice(-25); })
        .catch(function (e) { x.error = LDEspera.texto(e); }).then(function () { if (tit === x && S.cont && S.cont.id === x.id && document.getElementById('ciTitMsg')) c.pintarContenido(); });
    } else if (t.hasAttribute('data-ci-titular')) { S.cont.titulo = tit.lista[+t.getAttribute('data-ci-titular')].texto; var y = window.scrollY; c.pintarContenido(); window.scrollTo(0, y); }
  });
  return { activa: activa, banda: banda, ayuda: ayuda, postura: postura, titulares: titulares };
};

/* =========================================================
   Clío · Investigación rápida (función «clio-rapida», nace apagada)
     #rapida/<tema>   un botón consulta cuatro fuentes y la persona marca qué guardar
     #opiniones       respuestas de quienes la usaron, solo para el equipo de revisión
   No usa IA ni guarda nada sola. Coincidir en dos fuentes no prueba nada: solo dice que es el mismo proyecto.
   clio-app.js la crea con sus utilidades: ClioRapida(c).
   ========================================================= */
window.ClioRapida = function (c) {
  'use strict';
  var esc = c.esc, api = c.api, root = c.root, R = null, VISTOS = 5;
  var FUENTES = [['prensa', 'Prensa chilena'], ['leyes', 'Proyectos de ley'], ['lobby', 'Reuniones de lobby'], ['disc', 'Discusiones del Congreso']];
  var LIMITE = { disc: 'Que se haya mencionado al tratar un proyecto no significa que el proyecto trate de eso.' };

  function guardarR() { try { sessionStorage.setItem('clio-rapida', JSON.stringify(R)); } catch (e) {} }
  function palabras() { return (R.palabras + ',' + R.foco).split(/[,;]/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 5); }
  // En las discusiones, una palabra suelta y común («espera») agota el tiempo de la BCN: las palabras sueltas se buscan juntas.
  function temaDisc() { var l = R.palabras.split(/[,;]/).map(function (x) { return x.trim(); }).filter(Boolean); return l.some(function (x) { return /\s/.test(x); }) ? palabras().join(', ') : l.slice(0, 3).join(' '); }
  function marcados() { return Object.keys(R.marcas).filter(function (k) { return R.marcas[k]; }).map(function (k) { var p = k.split(':'); return R.res[p[0]].items[+p[1]]; }); }

  function ver(tema) {
    tema = String(tema || '').replace(/\s+/g, ' ').trim().slice(0, 400);
    if (!LDModulos.activo('clio-rapida')) return c.go(tema ? '#tema/' + encodeURIComponent(tema) : '#');
    if (tema.length < 5) return c.go('#');
    if (!R || R.tema !== tema) {
      try { R = JSON.parse(sessionStorage.getItem('clio-rapida')); } catch (e) { R = null; }
      if (!R || R.tema !== tema) R = { tema: tema, palabras: c.claves(tema).join(', '), foco: '', meses: '240', res: {}, marcas: {}, guardada: null, opino: false };
      // Una búsqueda que quedó a medias al recargar no se retoma sola.
      Object.keys(R.res).forEach(function (f) { if (R.res[f].buscando) delete R.res[f]; });
    }
    pintar();
  }

  function pintar() {
    var hay = Object.keys(R.res).length;
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Investigación rápida</h1><div class="ca-read-q" data-no-i18n>' + esc(R.tema) + '</div>' +
      '<p class="ca-lead">Clío busca en cuatro fuentes a la vez. Tú marcas lo que sirve y lo guardas con su enlace y su fecha.</p>' +
      '<form id="crForm"><label class="ca-lab" for="crPal">Palabras para buscar (separadas por comas)</label><input type="text" id="crPal" maxlength="120" required value="' + esc(R.palabras) + '">' +
      '<label class="ca-lab" for="crFoco">Enfocar en una comuna, empresa o institución (opcional)</label><input type="text" id="crFoco" maxlength="60" value="' + esc(R.foco) + '">' +
      '<label class="ca-lab" for="crMes">Período</label><select id="crMes"><option value="90"' + (R.meses === '90' ? ' selected' : '') + '>Los últimos 3 meses</option><option value="240"' + (R.meses === '240' ? ' selected' : '') + '>Los últimos 8 meses</option></select>' +
      '<p class="ca-help">El período se aplica a la prensa y al lobby.</p>' +
      '<div class="ca-actions"><button class="clio-btn clio-btn--primary" type="submit">Buscar en las cuatro fuentes</button><a class="clio-btn clio-btn--ghost" href="#tema/' + encodeURIComponent(R.tema) + '">Investigar paso a paso</a></div></form>' +
      '<div id="crRes">' + (hay ? FUENTES.map(function (f) { return '<section class="ct-p" id="cr-' + f[0] + '"></section>'; }).join('') + '<div class="cr-fin" id="crFin"></div><section class="ct-p" id="crOp"></section>' : '') + '</div></div>';
    if (hay) { FUENTES.forEach(function (f) { pintarFuente(f[0]); }); pintarFin(); pintarOpinion(); }
  }
  function enOtra(x, f) {
    var otra = f === 'leyes' ? 'disc' : f === 'disc' ? 'leyes' : null, r = otra && R.res[otra];
    return !!(x.boletin && r && r.items && r.items.some(function (y) { return y.boletin === x.boletin; }));
  }
  function pintarFuente(f) {
    var s = document.getElementById('cr-' + f), r = R.res[f]; if (!s || !r) return;
    var h = '<h2>' + FUENTES.filter(function (x) { return x[0] === f; })[0][1] + '</h2>';
    if (r.buscando) { s.innerHTML = h + '<div></div>'; LDEspera.en(s.lastChild, 'buscar', f === 'prensa' ? 'Buscando en el archivo de noticias (puede tardar hasta un minuto)…' : f === 'lobby' ? 'Consultando el registro de lobby…' : f === 'disc' ? 'Buscando en las discusiones del Congreso (puede tardar hasta un minuto)…' : 'Consultando al Congreso…'); return; }
    if (r.error) h += '<div class="ca-note ca-note--warn">' + esc(r.error) + '</div><button class="clio-btn" type="button" data-cr-otra="' + f + '">Volver a intentar</button>';
    else if (!r.items.length) h += '<p>No encontré nada con esas palabras. Eso no prueba que no exista: prueba con otras palabras o con otro período.</p>';
    else {
      h += '<p class="ca-help">' + (LIMITE[f] || c.LIMITE[f]) + '</p>';
      if (r.buscado) h += '<p class="ca-help">Busqué: <b data-no-i18n>' + esc(r.buscado) + '</b></p>';
      r.items.slice(0, r.todos ? 99 : VISTOS).forEach(function (x, k) {
        var id = 'cr-' + f + '-' + k;
        h += '<div class="ca-row cr-row"><input type="checkbox" id="' + id + '" data-cr="' + f + ':' + k + '"' + (R.marcas[f + ':' + k] ? ' checked' : '') + (R.guardada ? ' disabled' : '') + '><div class="ca-row-main"><div class="ca-date">' + (x.fecha ? c.fecha(x.fecha) : 'sin fecha') + '</div>' +
          '<label for="' + id + '" data-no-i18n lang="es">' + esc(x.titulo) + '</label>' + (x.sub ? '<p data-no-i18n lang="es">' + esc(x.sub) + '</p>' : '') +
          (x.menciona && x.menciona.length ? '<p>Menciona: <b data-no-i18n>' + esc(x.menciona.join(', ')) + '</b></p>' : '') +
          (x.falta && x.falta.length ? '<p>El título no menciona: <b data-no-i18n>' + esc(x.falta.join(', ')) + '</b></p>' : '') +
          (enOtra(x, f) ? '<p><strong>Aparece en 2 fuentes: proyectos de ley y discusiones.</strong></p>' : '') +
          '<p><a href="' + esc(x.url) + '" target="_blank" rel="noopener">Abrir la fuente ↗</a></p></div></div>';
      });
      if (r.items.length > VISTOS && !r.todos) h += '<button class="clio-btn" type="button" data-cr-todos="' + f + '">Mostrar los demás</button>';
    }
    s.innerHTML = h;
  }
  function pintarFin() {
    var d = document.getElementById('crFin'); if (!d) return;
    var n = marcados().length, buscando = Object.keys(R.res).some(function (f) { return R.res[f].buscando; });
    if (R.guardada) { d.innerHTML = '<div class="ca-note"><p><strong>Lo que marcaste quedó guardado en tu cuenta.</strong></p><p>Abre cada fuente antes de usar un dato: Clío lo encontró, pero no lo comprobó.</p><a class="clio-btn clio-btn--primary" href="#inv/' + esc(R.guardada) + '">Abrir la investigación</a></div>'; return; }
    d.innerHTML = '<p role="status">Marcados: <b data-no-i18n>' + n + '</b></p>' + (c.token()
      ? '<button class="clio-btn clio-btn--primary" type="button" data-cr-a="guardar"' + (n && !buscando ? '' : ' disabled') + '>Guardar lo marcado</button>'
      : '<button class="clio-btn clio-btn--primary" type="button" data-act="login">Iniciar sesión para guardar</button>') + '<p class="ca-save" id="crMsg" aria-live="polite"></p>';
  }

  function consultar(f) {
    var mia = R, p = palabras(), dias = +R.meses / 2, d = c.hoy(dias), q = encodeURIComponent(p.join(', '));
    R.res[f] = { buscando: true };
    Object.keys(R.marcas).forEach(function (k) { if (k.indexOf(f + ':') === 0) delete R.marcas[k]; });
    var ruta = f === 'leyes' ? '/buscar?q=' + encodeURIComponent(p.join(' ')) : f === 'disc' ? '/discusiones?q=' + encodeURIComponent(temaDisc()) : (f === 'prensa' ? '/prensa?fecha=' + d + '&dias=' + dias + '&q=' : '/lobby?fecha=' + d + '&dias=' + dias + '&temas=') + q;
    api(ruta).then(function (r) {
      if (r.temas && r.temas.error) throw new Error('InfoLobby no respondió. Intenta de nuevo en un rato.');
      mia.res[f] = f === 'disc' ? { items: c.discItems(r), buscado: r.buscado } : { items: c.aItems(f, r).slice(0, 20) };
    }).catch(function (e) { mia.res[f] = { error: LDEspera.texto(e) }; }).then(function () {
      if (R !== mia) return;
      guardarR(); if (!document.getElementById('crRes')) return;
      pintarFuente(f); if (f === 'disc' && R.res.leyes && !R.res.leyes.buscando) pintarFuente('leyes'); if (f === 'leyes' && R.res.disc && !R.res.disc.buscando) pintarFuente('disc');
      pintarFin();
    });
  }
  function guardarTodo(bt) {
    var mia = R, l = marcados(), m = document.getElementById('crMsg'), usa = {}, creada;
    bt.disabled = true; m.textContent = 'Guardando…';
    Object.keys(R.marcas).forEach(function (k) { if (R.marcas[k]) usa[k.split(':')[0] === 'disc' ? 'leyes' : k.split(':')[0]] = 1; });
    // Si el segundo paso falló antes, se completa la misma investigación en vez de crear otra.
    (R.creada ? Promise.resolve(R.creada) : api('/investigaciones', { method: 'POST', body: { guia: { inquietud: R.tema, terminos: palabras(), preguntas: [{ id: 'q1', texto: R.tema.slice(0, 240), fuentes: Object.keys(usa) }] } } })
      .then(function (i) { return { id: i.id, p: i.guia.preguntas[0].id }; })).then(function (x) {
      creada = mia.creada = x; guardarR();
      return api('/investigaciones/' + x.id, { method: 'PUT', body: { notas: l.map(function (y, k) {
        return { id: 'r' + k + Date.now().toString(36), capa: 'HECHO', texto: y.nota.texto, url: y.url, fuente: y.nota.fuente, fecha_fuente: y.fecha || null, tipo_fecha: y.nota.tipo_fecha || null, contraste: '', pregunta_id: x.p };
      }) } });
    }).then(function () {
      mia.guardada = creada.id; if (R !== mia) return; guardarR(); if (!document.getElementById('crRes')) return;
      root.querySelectorAll('[data-cr]').forEach(function (x) { x.disabled = true; }); pintarFin();
    }).catch(function (e) { bt.disabled = false; if (document.body.contains(m)) m.textContent = LDEspera.texto(e); });
  }

  /* ---------- Tres preguntas para mejorarla. Sin cuenta ni tema. ---------- */
  function trio(n, t) { return '<fieldset class="cr-op"><legend>' + t + '</legend>' + [['si', 'Sí'], ['parte', 'En parte'], ['no', 'No']].map(function (o) { return '<label><input type="radio" name="' + n + '" value="' + o[0] + '" required> <span>' + o[1] + '</span></label>'; }).join('') + '</fieldset>'; }
  function pintarOpinion() {
    var s = document.getElementById('crOp'); if (!s) return;
    s.innerHTML = '<h2>¿Cómo te fue?</h2>' + (R.opino ? '<p>Gracias. Tu respuesta ayuda a mejorar esta búsqueda.</p>' :
      '<p class="ca-help">Son tres preguntas. No se guarda tu nombre ni lo que buscaste.</p><form id="crOpF">' + trio('encontro', '¿Encontraste lo que buscabas?') + trio('confia', '¿Confías en lo que encontraste?') +
      '<label class="ca-lab" for="crCosto">¿Qué te costó? (opcional, sin datos personales)</label><textarea id="crCosto" maxlength="500"></textarea><div class="ca-actions"><button class="clio-btn" type="submit">Enviar mi respuesta</button></div><p class="ca-save" id="crOpM" aria-live="polite"></p></form>');
  }
  function opiniones() {
    c.cargando();
    api('/opiniones').then(function (o) {
      var T = { si: 'Sí', parte: 'En parte', no: 'No' };
      function fila(t, x) { return '<tr><th scope="row">' + t + '</th>' + ['si', 'parte', 'no'].map(function (k) { return '<td data-no-i18n>' + x[k] + '</td>'; }).join('') + '</tr>'; }
      root.innerHTML = '<div class="ca"><a class="ca-back" href="#revision">← Revisión</a><h1>Opiniones sobre la investigación rápida</h1><p>Respuestas: <b data-no-i18n>' + o.total + '</b></p>' +
        '<table class="cr-tabla"><thead><tr><td></td>' + ['si', 'parte', 'no'].map(function (k) { return '<th scope="col">' + T[k] + '</th>'; }).join('') + '</tr></thead><tbody>' + fila('¿Encontraste lo que buscabas?', o.encontro) + fila('¿Confías en lo que encontraste?', o.confia) + '</tbody></table>' +
        '<h2>Qué les costó</h2>' + (o.comentarios.length ? '<ul class="ct-hechos">' + o.comentarios.map(function (x) { return '<li><span class="ca-date">' + c.fecha(x.dia) + '</span><span data-no-i18n>' + esc(x.texto) + '</span></li>'; }).join('') + '</ul>' : '<p class="ca-muted">Todavía no hay comentarios.</p>') + '</div>';
    }).catch(function (e) { c.fallo(e, '#'); });
  }

  root.addEventListener('submit', function (ev) {
    if (ev.target.id === 'crForm') {
      ev.preventDefault();
      var v = function (id) { return document.getElementById(id).value.trim(); }; if (!v('crPal')) return;
      R.palabras = v('crPal'); R.foco = v('crFoco'); R.meses = v('crMes'); R.res = {}; R.marcas = {}; R.guardada = R.creada = null; R.opino = false;
      FUENTES.forEach(function (f) { consultar(f[0]); }); pintar(); document.getElementById('crRes').scrollIntoView({ block: 'start' });
    } else if (ev.target.id === 'crOpF') {
      ev.preventDefault();
      var f = ev.target, b = f.querySelector('[type=submit]'), m = document.getElementById('crOpM'); b.disabled = true;
      api('/opiniones', { method: 'POST', body: { encontro: f.elements.encontro.value, confia: f.elements.confia.value, costo: document.getElementById('crCosto').value } })
        .then(function () { R.opino = true; guardarR(); pintarOpinion(); }).catch(function (e) { b.disabled = false; m.textContent = LDEspera.texto(e); });
    }
  });
  root.addEventListener('change', function (ev) {
    var k = ev.target.getAttribute('data-cr'); if (!k) return;
    R.marcas[k] = ev.target.checked; guardarR(); pintarFin();
  });
  root.addEventListener('click', function (ev) {
    var t = ev.target.closest('button'); if (!t || !R) return;
    if (t.hasAttribute('data-cr-otra')) { var f = t.getAttribute('data-cr-otra'); consultar(f); pintarFuente(f); pintarFin(); }
    else if (t.hasAttribute('data-cr-todos')) { var g = t.getAttribute('data-cr-todos'); R.res[g].todos = true; pintarFuente(g); var s = document.getElementById('cr-' + g + '-' + VISTOS); if (s) s.focus({ preventScroll: true }); }
    else if (t.getAttribute('data-cr-a') === 'guardar') guardarTodo(t);
  });
  return { ver: ver, opiniones: opiniones };
};

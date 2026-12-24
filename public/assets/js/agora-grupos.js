/* Ágora en grupos: de 3 a 5 personas adultas. Función nueva «agora-grupos», se enciende en el panel de control.
   Usa las utilidades de agora.js (window.LDAgora). */
(function () {
  'use strict';
  var A = window.LDAgora; if (!A) return;
  var esc = A.esc, $ = A.$, G = null;
  var ACUERDOS = ['Escucho para entender, no para ganar.', 'Antes de responder, cuento qué entendí.', 'No comparto datos de contacto, ni los pido.', 'Si algo me incomoda, salgo o reporto. No tengo que explicarlo.'];
  function si(x) { return '<span data-no-i18n>' + esc(x) + '</span>'; }
  function activa() { return !!(window.LDModulos && LDModulos.activo && LDModulos.activo('agora-grupos')); }

  function tarjeta(caja) {
    if (!caja || !window.LDModulos) return;
    LDModulos.listo.then(function () {
      if (!activa()) return;
      return A.api('GET', '/grupos/actual').then(function (r) {
        caja.innerHTML = '<div class="card"><h3>Conversar en grupo</h3><p>De 3 a 5 personas adultas, 40 minutos, sobre el tema de la semana.</p>' +
          (r.id ? '<a class="btn pri full" href="#/g/' + esc(r.id) + '">Volver a mi grupo</a>' : '<a class="btn full" href="#/g">Entrar a un grupo</a>') + '</div>';
      });
    }).catch(function () {});
  }

  function preparar() {
    A.pintar('Grupo', '<a class="back" href="#/conversar">← Volver</a><h1>Conversar en grupo</h1><p>Un grupo empieza cuando hay al menos 3 personas. Nadie ve tu nombre: cada persona usa un alias.</p>' +
      '<h3>Antes de empezar, los acuerdos</h3>' + ACUERDOS.map(function (a) { return '<label class="check"><input type="checkbox" class="gAcu"> <span>' + esc(a) + '</span></label>'; }).join('') +
      '<button class="btn pri full" data-g="entrar" disabled>Entrar a un grupo</button><p class="msg" id="chatMsg" role="status"></p>');
  }

  function ver(id) {
    G = { id: id, v: null, msgs: {}, ref: null, firma: '' };
    A.cargando('Grupo');
    A.cada(traer); traer(true).catch(function (e) { A.parar(); if (e.codigo === 'fuera') return fuera(); A.falla('Grupo', e); });
  }
  function traer(primera) {
    var este = G; if (!este) return Promise.resolve();
    if (location.hash.indexOf('#/g/' + este.id) !== 0) return Promise.resolve();
    // Se pide todo: los mensajes cambian de estado cuando alguien confirma, y un grupo tiene pocos.
    return A.api('GET', '/grupos/' + este.id).then(function (v) { if (G !== este) return; este.v = v; pintar(v, primera === true); })
      .catch(function (e) { if (e.codigo === 'fuera' && G === este) { A.parar(); return fuera(); } throw e; });
  }
  function fuera(texto) {
    G = null; A.parar();
    A.pintar('Grupo', '<h1>Ya no estás en el grupo</h1>' + (texto ? '<div class="panel ok">' + esc(texto) + '</div>' : '') + A.ayudaHtml() + '<a class="btn pri full" href="#/conversar">Volver</a>');
  }

  function etapaDe(v) { return v.estado === 'pausada' ? 'activa' : v.estado; }
  function pintar(v, nuevo) {
    var etapa = etapaDe(v);
    if (nuevo || G.etapa !== etapa) {
      G.etapa = etapa; G.firma = ''; G.firmaComp = '';
      if (etapa === 'reuniendo') A.pintar('Grupo', '<h1>Reuniendo al grupo</h1><p class="muted"><span>Tema:</span> <b>' + si(v.tema) + '</b></p><div class="card" id="gSala" aria-live="polite"></div><p class="hint">Deja esta página abierta. Si la cierras, pierdes tu lugar.</p><p class="center"><button class="btn link" data-g="salir">Salir</button></p><p class="msg" id="chatMsg"></p>');
      else if (etapa === 'cancelada') return fuera();
      else if (etapa === 'activa') A.pintar('Grupo', '<div class="chat-top"><div class="sp"><b>Grupo</b> <span class="muted small" id="gGente"></span></div><span class="reloj" id="reloj">--:--</span><button class="btn sm bad" data-g="reportar">Reportar</button></div><div id="reporte"></div>' +
        '<p class="muted small" style="margin:8px 0 0"><span>Tema:</span> <b>' + si(v.tema) + '</b></p><div id="gMapa"></div><div class="burbujas" id="gMsgs" aria-live="polite"></div>' +
        '<div class="compositor"><div id="gComp"></div><p class="msg" id="chatMsg" role="status"></p><div class="row"><button class="btn sm link" data-g="mapa" hidden id="gBtnMapa">Pedir a LOGOS que ordene lo dicho</button><span class="sp"></span><button class="btn sm link" data-g="salir">Salir del grupo</button></div></div>');
      else A.pintar('Grupo', '<h1>Cierre del grupo</h1><div id="gCierre"></div><div id="gCierres" aria-live="polite"></div><p class="msg" id="chatMsg" role="status"></p><details><summary>Volver a leer la conversación</summary><div class="burbujas" id="gMsgs"></div></details><div id="reporte"></div><div class="row"><button class="btn sm link" data-g="reportar">Reportar</button><span class="sp"></span><a class="btn sm link" href="#/conversar">Volver</a></div>');
    }
    if (etapa === 'reuniendo') return sala(v);
    mensajes(v);
    if (etapa === 'activa') { reloj(v); compositor(v); mapa(v); } else cierre(v);
  }
  function poner(el, html) { if (el && el._h !== html) { el._h = html; el.innerHTML = html; } }
  function sala(v) {
    poner($('gSala'), '<p><b data-no-i18n>' + v.activos + ' / ' + v.maximo + '</b></p><ul>' + v.personas.filter(function (p) { return !p.salio; }).map(function (p) { return '<li>' + si(p.alias) + (p.yo ? ' <span class="tag on">Tú</span>' : '') + '</li>'; }).join('') + '</ul><p class="muted">' +
      (v.activos < v.minimo ? 'Esperando a que haya al menos 3 personas.' : 'Ya son suficientes. El grupo empieza en menos de un minuto.') + '</p>');
  }
  function reloj(v) {
    var e = $('reloj'); if (e) e.textContent = v.estado === 'pausada' ? '––' : A.mmss(new Date(v.termina) - new Date(v.ahora));
    poner($('gGente'), si(v.personas.filter(function (p) { return !p.salio; }).map(function (p) { return p.alias; }).join(' · ')));
  }
  function mensajes(v) {
    var caja = $('gMsgs'); if (!caja) return;
    var por = {}; v.mensajes.forEach(function (m) { por[m.seq] = m; });
    var html = v.mensajes.map(function (m) {
      if (m.de < 0) return '<div class="b sistema">' + esc(m.texto) + '</div>';
      var mio = m.de === v.yo, ref = m.refSeq != null ? por[m.refSeq] : null;
      return '<div class="b ' + (mio ? 'yo' : 'otro') + '"><span class="et">' + (mio ? '<span>Tú</span>' : si(m.alias)) + '</span>' +
        (m.entiendo ? '<div class="g-entendio"><span class="small"><span>Entendió de</span> <b>' + (ref ? si(ref.alias) : '') + '</b></span><div data-no-i18n>' + esc(m.entiendo) + '</div>' +
          (m.estado === 'confirmada' ? '<span class="small">Confirmado: es lo que quiso decir ✓</span>' : m.estado === 'precisada' ? '<span class="small">No es lo que quiso decir</span>' :
            ref && ref.de === v.yo ? '<div class="row"><button class="btn sm" data-g="si" data-seq="' + m.seq + '">Sí, es eso</button><button class="btn sm link" data-g="no" data-seq="' + m.seq + '">No es eso</button></div>' : '') + '</div>' : '') +
        '<div data-no-i18n>' + esc(m.texto) + '</div>' +
        (!mio && v.palabra && v.palabra.responde ? '<button class="btn sm link" data-g="responder" data-seq="' + m.seq + '">Responder a este mensaje</button>' : '') + '</div>';
    }).join('');
    if (caja._h === html) return;
    var abajo = caja.getBoundingClientRect().bottom < window.innerHeight + 200;
    poner(caja, html);
    if (abajo && G.etapa === 'activa' && caja.lastElementChild && v.mensajes.length !== G.n) caja.lastElementChild.scrollIntoView({ block: 'nearest' });
    G.n = v.mensajes.length;
  }
  // El cuadro de texto solo se vuelve a dibujar si cambia el turno: lo escrito no se pierde.
  function compositor(v) {
    var c = $('gComp'), p = v.palabra; if (!c) return;
    var ref = p && p.responde && G.ref != null ? v.mensajes.filter(function (m) { return m.seq === G.ref; })[0] : null;
    var firma = v.estado === 'pausada' ? 'pausa' : [p.ronda, p.puede, p.motivo, p.responde, ref ? ref.seq : ''].join();
    if (G.firmaComp === firma) return;
    var texto = A.val('txt') || G.texto || '', ent = A.val('gEnt') || G.ent || ''; G.texto = texto; G.ent = ent; G.firmaComp = firma;
    if (firma === 'pausa') { c.innerHTML = '<div class="panel warn">El grupo está en pausa mientras el equipo lo revisa.</div>' + (v.pausa && v.pausa.apoyo ? '<div class="panel">' + esc(v.pausa.apoyo) + '</div>' : ''); return; }
    if (!p.puede) { c.innerHTML = '<div class="panel">' + (p.motivo === 'primera' ? 'Ya diste tu mirada. Espera a que hable el resto.' : p.motivo === 'seguidas' ? 'Acabas de hablar. Deja que otra persona siga.' : 'Espera a que otra persona hable.') + '</div>'; return; }
    if (p.responde && !ref) { c.innerHTML = '<div class="panel">Elige arriba a qué mensaje quieres responder.</div>'; return; }
    c.innerHTML = (ref ? '<p class="small"><span>Respondes a</span> <b>' + si(ref.alias) + '</b></p><label class="f" for="gEnt">Lo que entendí de su mensaje</label><textarea id="gEnt" maxlength="800" rows="2"></textarea><label class="f" for="txt">Lo que pienso</label>' : '<label class="f" for="txt">Tu mirada sobre el tema</label>') +
      '<textarea id="txt" maxlength="1500" placeholder="Escribe aquí. Puedes dictar con el micrófono del teclado."></textarea><button class="btn pri" data-g="enviar">Enviar</button>';
    $('txt').value = texto; if ($('gEnt')) $('gEnt').value = ent;
  }
  function mapa(v) {
    var b = $('gBtnMapa'); if (b) b.hidden = !v.puedeMapa;
    if (!v.mapa) return;
    var l = function (t, x) { return x.length ? '<h4>' + t + '</h4><ul data-no-i18n lang="es">' + x.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>' : ''; };
    poner($('gMapa'), '<details class="postura-otro" open><summary>Lo dicho, ordenado por LOGOS</summary>' + l('En qué coinciden', v.mapa.acuerdos) + l('En qué no', v.mapa.desacuerdos) + l('Qué falta preguntar', v.mapa.preguntas) + '<p class="hint">Es una lectura de la IA y puede equivocarse. No dice quién tiene razón.</p></details>');
  }
  function cierre(v) {
    var c = $('gCierre'); if (!c) return;
    if (G.firma !== String(v.cierreHecho)) {
      G.firma = String(v.cierreHecho);
      c.innerHTML = v.cierreHecho ? '<div class="panel ok">Gracias. Tu cierre ya está compartido.</div>' : '<label class="f" for="gIdea">¿Qué idea de otra persona te llevas?<small>La verá el grupo, con tu alias.</small></label><textarea id="gIdea" maxlength="800"></textarea><button class="btn pri" data-g="cerrar">Compartir mi cierre</button>';
    }
    poner($('gCierres'), v.cierres.length ? '<h3>Lo que se lleva el grupo</h3>' + v.cierres.map(function (x) { return '<div class="card"><b>' + si(x.alias) + '</b><p data-no-i18n>' + esc(x.texto) + '</p></div>'; }).join('') : '');
  }

  function clic(ev) {
    var b = ev.target.closest && ev.target.closest('[data-g]'); if (!b) return;
    var k = b.dataset.g, ruta = G ? '/grupos/' + G.id : '';
    var hacer = function (sub, cuerpo, luego, espera) { A.accion(b, 'chatMsg', function () { return A.api('POST', ruta + sub, cuerpo || {}).then(luego || traer).catch(function (e) { if (e.codigo === 'fuera') return fuera(e.message); if (e.codigo === 'cambio') traer(); throw e; }); }, espera); };
    if (k === 'entrar') A.accion(b, 'chatMsg', function () { return A.api('POST', '/grupos/entrar', { acepto: true }).then(function (r) { A.ir('#/g/' + r.id); }); });
    if (!G) return;
    if (k === 'responder') { G.ref = +b.dataset.seq; G.firmaComp = ''; compositor(G.v); var e = $('gEnt') || $('gComp'); if (e) { e.scrollIntoView({ block: 'center' }); if (e.focus) e.focus(); } }
    if (k === 'enviar' && A.val('txt').length < 2) return A.mensaje('chatMsg', 'Escribe tu mensaje antes de enviar.', 'err');
    if (k === 'enviar' && $('gEnt') && A.val('gEnt').length < 10) return A.mensaje('chatMsg', 'Cuenta con un poco más de detalle qué entendiste.', 'err');
    if (k === 'cerrar' && A.val('gIdea').length < 10) return A.mensaje('chatMsg', 'Escribe al menos una frase.', 'err');
    if (k === 'enviar') hacer('/mensajes', { texto: A.val('txt'), entiendo: A.val('gEnt') || undefined, refSeq: G.ref == null ? undefined : G.ref }, function () { G.ref = null; G.texto = G.ent = ''; if ($('txt')) $('txt').value = ''; if ($('gEnt')) $('gEnt').value = ''; G.firmaComp = ''; return traer(); }, 'Enviando…');
    if (k === 'si' || k === 'no') hacer('/confirmar', { seq: +b.dataset.seq, ok: k === 'si' });
    if (k === 'mapa') hacer('/mapa', {}, null, 'LOGOS está leyendo…');
    if (k === 'cerrar') hacer('/cierre', { texto: A.val('gIdea') });
    if (k === 'salir') hacer('/salir', {}, function () { G = null; A.parar(); A.ir('#/conversar'); });
    if (k === 'cancelar') $('reporte').innerHTML = '';
    if (k === 'reportar') {
      var otras = G.v.personas.filter(function (p) { return !p.yo; });
      $('reporte').innerHTML = '<div class="panel bad"><h3>Reportar y salir</h3><p class="small">Sales del grupo y el equipo de cuidado lo revisa. Nadie del grupo sabrá que reportaste.</p><label class="f" for="gQuien">¿A quién reportas?</label><select id="gQuien">' + otras.map(function (p) { return '<option value="' + p.n + '" data-no-i18n>' + esc(p.alias) + '</option>'; }).join('') + '</select>' +
        Object.keys(A.MOTIVOS).map(function (m, i) { return '<label class="check"><input type="radio" name="gMotivo" value="' + m + '"' + (i ? '' : ' checked') + '> <span>' + esc(A.MOTIVOS[m]) + '</span></label>'; }).join('') +
        '<label class="f" for="gDet">Si quieres, cuéntanos qué pasó<small>Opcional</small></label><textarea id="gDet" maxlength="600"></textarea><div class="row"><button class="btn bad" data-g="reportarOk">Reportar y salir</button><button class="btn link" data-g="cancelar">Cancelar</button></div></div>';
      $('reporte').scrollIntoView({ block: 'center' });
    }
    if (k === 'reportarOk') { var m = document.querySelector('input[name="gMotivo"]:checked'); hacer('/reportar', { persona: +A.val('gQuien'), motivo: m ? m.value : 'otro', texto: A.val('gDet') }, function () { fuera('Gracias por avisarnos. El equipo de cuidado revisará el grupo.'); }, 'Saliendo…'); }
  }
  document.addEventListener('click', clic);
  document.addEventListener('change', function (e) {
    if (!e.target.classList || !e.target.classList.contains('gAcu')) return;
    var b = document.querySelector('[data-g="entrar"]'); if (b) b.disabled = [].some.call(document.querySelectorAll('.gAcu'), function (x) { return !x.checked; });
  });
  window.LDAgoraGrupos = { tarjeta: tarjeta, preparar: preparar, ver: ver, activa: activa };
})();

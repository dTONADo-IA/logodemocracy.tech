/* Pantalla de Talento. Las reglas están en talento-reglas.js. No usa red, no guarda nada. */
(function () {
  'use strict';
  var R = window.LDTalento, caja = document.getElementById('talento'), ruta = document.getElementById('ruta'), e = R.crear(), llano = false;
  var LUGAR = { intento: 0, encargo: 0, ficha: 1, revision: 2, comprobar: 0, explicar: 0, solo: 0, cierre: 0, espejo: 0 };
  function h(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function area(id, rotulo, nota) { return '<label for="' + id + '">' + rotulo + '</label>' + (nota ? '<span class="ta-nota" id="' + id + 'n">' + nota + '</span>' : '') + '<textarea id="' + id + '" maxlength="1200"' + (nota ? ' aria-describedby="' + id + 'n"' : '') + '></textarea>'; }
  function boton(t) { return '<p class="ta-error" role="alert"></p><button class="ct-btn" type="submit">' + t + '</button>'; }
  function carta(titulo, r, extra) {
    return '<div class="ta-carta"><b>' + titulo + '</b><p>' + h(r.tecnica) + '</p>' + (extra || []).map(function (x) { return '<p>' + h(x) + '</p>'; }).join('') +
      (llano ? '<div class="ta-llano" id="llano" tabindex="-1"><b>Con peras y manzanas</b><p>' + h(r.simple) + '</p></div>' : '<p><button type="button" class="ta-b2" data-a="llano">Explícamelo con peras y manzanas</button></p>') + '</div>';
  }
  var V = {
    intento: function () { return '<h1 tabindex="-1">' + h(R.CASO.pregunta) + '</h1><p>Trabajas en una tienda que despacha a domicilio. Primero respóndelo sin IA, como lo harías hoy. Al final vas a comparar esta respuesta con la última.</p>' + area('t', '¿Qué harías y por qué?') + boton('Guardar mi primera respuesta'); },
    encargo: function () {
      return '<h1 tabindex="-1">' + (e.vueltas ? 'Vuelve con lo que faltaba' : 'Prepara el mensaje para la primera IA') + '</h1><p>No le pidas la respuesta final. Pídele un análisis técnico que después revisará otra IA. La primera solo sabrá lo que tú le lleves.</p>' +
        '<fieldset><legend>¿Qué datos llevas?</legend>' + R.CASO.datos.map(function (d) { return '<label class="ta-op"><input type="checkbox" name="d" value="' + d.id + '"' + (e.llevados.indexOf(d.id) >= 0 ? ' checked' : '') + '>' + h(d.texto) + '</label>'; }).join('') + '</fieldset>' + boton('Llevar el mensaje');
    },
    ficha: function () { var f = R.ficha(e); return '<h1 tabindex="-1">La primera IA preparó un análisis</h1>' + carta('Para la segunda IA', f, f.extra) + area('t', 'Antes de llevarlo: ¿qué crees que va a objetar la segunda IA?', 'Si no se te ocurre nada, escribe qué parte no entiendes.') + boton('Llevarlo a revisión'); },
    revision: function () { var r = R.revision(e); return '<h1 tabindex="-1">La segunda IA lo revisó</h1>' + carta('Revisión', r) + '<p><b>Tú esperabas:</b> ' + h(e.prediccion) + '</p>' + boton(r.falta ? 'Volver a buscar el dato' : 'Comprobar la cuenta yo'); },
    comprobar: function () { return '<h1 tabindex="-1">Compruébalo tú</h1><p>Que dos IA estén de acuerdo no prueba que tengan razón. Haz la cuenta con los datos.</p><p>' + h(R.CASO.datos[0].texto) + '<br>' + h(R.CASO.datos[3].texto) + '</p><div class="ta-tasas"><div><label for="a">Atrasos de cada 100, octubre</label><input type="text" inputmode="decimal" id="a" autocomplete="off"></div><div><label for="b">Atrasos de cada 100, noviembre</label><input type="text" inputmode="decimal" id="b" autocomplete="off"></div></div>' + boton('Comprobar'); },
    explicar: function () { return '<h1 tabindex="-1">Eran 4 de cada 100 y ahora son 3</h1><p>Hay más atrasos, pero también el doble de pedidos.</p>' + area('t', '¿Cómo se lo explicarías a alguien de tu equipo?', 'Con tus palabras. Si copias a la IA, te lo diremos.') + boton('Seguir sin IA'); },
    solo: function () { return '<h1 tabindex="-1">' + h(R.SOLO.pregunta) + '</h1><p>Este caso es nuevo y aquí no hay IA. Es la parte que muestra qué te llevas tú.</p>' + area('t', '¿Qué necesitas saber antes de responder?') + boton('Pedir ese dato'); },
    cierre: function () { return '<h1 tabindex="-1">' + h(R.SOLO.pregunta) + '</h1><p>Pediste: «' + h(e.solo.falta) + '»</p><p>Esto es lo que se sabe:</p><div class="ta-carta">' + h(R.SOLO.dato) + '</div>' + area('t', '¿Qué concluyes y qué revisarías?') + boton('Ver mi comparación'); },
    espejo: function () {
      function b(m, k, t) { var v = e.espejo[m.id] && e.espejo[m.id][k]; return '<button type="button" class="ta-b2" data-a="mira" data-id="' + m.id + '" data-k="' + k + '" aria-pressed="' + !!v + '">' + t + '</button>'; }
      return '<h1 tabindex="-1">Tu primera respuesta y la última</h1><p>Las dos las escribiste sin ayuda de la IA.</p><div class="ta-par"><section><h2>Antes</h2><blockquote>' + h(e.intento) + '</blockquote></section><section><h2>Después, con otro caso</h2><blockquote>' + h(e.solo.falta) + '</blockquote><blockquote>' + h(e.solo.conclusion) + '</blockquote></section></div>' +
        '<h2>¿Qué cambió en tu forma de mirar?</h2><p>Lo marcas tú. No hay puntaje.</p>' + R.MIRADAS.map(function (m) { return '<div class="ta-mira" role="group" aria-label="' + h(m.texto) + '"><span>' + h(m.texto) + '</span>' + b(m, 'antes', 'Antes') + b(m, 'despues', 'Después') + '</div>'; }).join('') +
        '<div class="ta-par"><section><h2>Lo que aportó la IA</h2><p>Un análisis técnico, una objeción y una explicación sencilla. Sin la IA, eso ya no está.</p></section><section><h2>Lo que hiciste tú</h2><p>Elegir qué llevar, comprobar la cuenta, explicarla y resolver otro caso. Eso puede quedarse contigo.</p></section></div>' +
        '<p class="ta-nota">Un caso parecido, resuelto enseguida, no prueba que hayas aprendido. Para saberlo habría que repetirlo semanas después.</p>' +
        '<h2>Qué vería tu empresa</h2><p>Solo cuántas personas marcaron cada cosa, en grupos de ' + R.MIN_GRUPO + ' o más. Nunca tus textos, tu nombre ni una nota. Este es un ejemplo inventado:</p>' + empresa() + '<p><button type="button" class="ta-b2" data-a="otra">Empezar de nuevo</button></p>';
    }
  };
  function empresa() {
    var g = []; for (var i = 0; i < 18; i++) g.push({ espejo: { total: { antes: i < 4, despues: i < 13 }, proporcion: { antes: i < 3, despues: i < 11 }, falta: { antes: i < 6, despues: i < 12 } } });
    var v = R.paraEmpresa(g);
    return '<table><thead><tr><th scope="col">De ' + v.personas + ' personas</th><th scope="col">Antes</th><th scope="col">Después</th></tr></thead><tbody>' + v.miradas.map(function (m, i) { return '<tr><th scope="row" style="font-weight:400">' + h(R.MIRADAS[i].texto) + '</th><td>' + m.antes + '</td><td>' + m.despues + '</td></tr>'; }).join('') + '</tbody></table>';
  }
  function pintarRuta() {
    var en = LUGAR[e.etapa], sola = ['intento', 'solo', 'cierre', 'espejo'].indexOf(e.etapa) >= 0;
    ruta.dataset.en = en; ruta.classList.toggle('sola', sola);
    [].forEach.call(ruta.querySelectorAll('li'), function (li, i) { if (i === en) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    ruta.querySelector('.ta-sobre').style.display = sola ? 'none' : '';
  }
  function pintar(foco) { caja.innerHTML = '<form novalidate>' + V[e.etapa]() + '</form>'; pintarRuta(); if (foco) { var t = caja.querySelector('h1'); t.focus({ preventScroll: true }); window.scrollTo(0, 0); } }
  var HACER = {
    intento: function (v) { R.intentar(e, v('t')); },
    encargo: function () { R.encargar(e, [].map.call(caja.querySelectorAll('[name=d]:checked'), function (x) { return x.value; })); },
    ficha: function (v) { R.llevarARevision(e, v('t')); },
    revision: function () { if (R.revision(e).falta) R.volver(e); else R.irAComprobar(e); },
    comprobar: function (v) { R.comprobar(e, v('a'), v('b')); }, explicar: function (v) { R.explicar(e, v('t')); },
    solo: function (v) { R.pedirDato(e, v('t')); }, cierre: function (v) { R.concluir(e, v('t')); }, espejo: function () {}
  };
  caja.addEventListener('submit', function (ev) {
    ev.preventDefault();
    try { HACER[e.etapa](function (id) { return document.getElementById(id).value; }); llano = false; pintar(true); }
    catch (x) { if (!x.regla) throw x; caja.querySelector('.ta-error').textContent = x.message; }
  });
  caja.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'otra') { e = R.crear(); pintar(true); return; }
    if (b.dataset.a === 'mira') { var si = b.getAttribute('aria-pressed') !== 'true'; R.mirar(e, b.dataset.id, b.dataset.k, si); b.setAttribute('aria-pressed', si); return; }
    var t = document.getElementById('t'), escrito = t ? t.value : ''; llano = true; pintar(false);
    t = document.getElementById('t'); if (t) t.value = escrito; document.getElementById('llano').focus({ preventScroll: true });
  });
  ruta.innerHTML = '<li>Tú</li><li>IA que analiza</li><li>IA que revisa</li><li class="ta-sobre" role="presentation" aria-hidden="true"><svg viewBox="0 0 38 26" width="38" height="26"><rect x="1" y="1" width="36" height="24" rx="2"/><path d="M2 3l17 12L36 3"/></svg></li>';
  pintar(false);
})();

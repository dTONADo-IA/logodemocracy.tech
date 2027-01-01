/* Clío · El Taller (1 de enero de 2027): mejorar Clío entre todos
     «Mira cómo se hizo»   dónde buscó Clío, qué trajo, qué dejó fuera y por qué
     «Esto está mal» y «Falta una fuente»   una sugerencia, con cuenta, mostrando antes todo lo que se envía
     #taller               mis sugerencias y qué se decidió
     #bandeja              para quien revisa: la carpeta de cada una. Decide una persona; la IA solo ordena los antecedentes
   Lo ya decidido se lee en /pages/clio-mejoras.html, también lo que se rechazó. */
(function (g) {
  'use strict';
  var MOTIVOS = [['ajeno', 'No es de mi tema'], ['fuente', 'La fuente no es buena'], ['fecha', 'La fecha está mal'], ['cruce', 'No corresponde juntarla con lo demás'], ['descarte', 'Debió quedar'], ['otro', 'Otra cosa']];
  var DE_FRASE = [['falso', 'No es verdad'], ['fecha', 'La fecha está mal'], ['yaestaba', 'Dice que falta algo que sí está'], ['ajeno', 'No es de mi tema'], ['confuso', 'No se entiende'], ['otro', 'Otra cosa']];
  var RAZONES = { lugar: 'Parece ser de otro lugar', pasada: 'Toca el tema solo al pasar', antigua: 'Es más antigua que lo que se buscaba', sinfecha: 'No pude saber su fecha', corta: 'No pude leer lo suficiente', desconocida: 'No conozco esa fuente', grupo: 'No es lo que se busca en este grupo de fuentes', otras: 'Había otras que respondían mejor, o decía lo mismo que otra' };
  var TIPOS = { pieza: 'Una pieza está mal', pagina: 'Falta una página', sitio: 'Falta una fuente', frase: 'Una frase de Clío está mal' };
  var ESTADOS = { pendiente: 'Esperando revisión', falta_saber: 'Necesitamos saber más', pertinente: 'Pertinente', no_pertinente: 'No pertinente' };
  var CLASES = [['oficial', 'Oficial'], ['estudio', 'Universidad o centro de estudios'], ['ong', 'Fundación u organización']];
  var BUSCA = { prensa: 'Noticias', base: 'Fuentes oficiales', base2: 'Organismos de control', estudio: 'Estudios', afecta: 'A quiénes afecta', antes: 'Lo que pasó antes', pedido: 'Lo que escribiste tú', responde: 'Qué respondió la parte señalada', cerca: 'Reuniones' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function de(l, k) { return (l.filter(function (x) { return x[0] === k; })[0] || ['', ''])[1]; }
  function motivo(s) { return s.motivo === 'falta' ? '' : de(s.tipo === 'frase' ? DE_FRASE : MOTIVOS, s.motivo); }
  function dato(t) { return '<span data-no-i18n>' + esc(t) + '</span>'; }
  function enlace(u, t) { return /^https?:\/\//.test(u || '') ? '<a href="' + esc(u) + '" target="_blank" rel="noopener nofollow" data-no-i18n>' + esc(t || u) + ' ↗</a>' : dato(t || u); }

  /* ---------- los dos botones y su formulario ---------- */
  var cosas = [], C = null;
  // x: { tipo: 'pieza'|'frase'|'falta', pieza, frase, descarte }. El contexto se toma al abrir, no al dibujar.
  function boton(x, texto) { cosas.push(x); return '<span class="tl-m"><button type="button" class="op-mal" data-tl-abre="' + (cosas.length - 1) + '">' + (texto || (x.tipo === 'falta' ? 'Falta una fuente' : 'Esto está mal')) + '</button></span>'; }
  function opciones(l, k) { return '<span class="op-a">' + l.map(function (m, i) { return '<label><input type="radio" name="tlm' + k + '" value="' + m[0] + '"' + (i ? '' : ' checked') + '> <span>' + m[1] + '</span></label>'; }).join('') + '</span>'; }
  function seEnvia(x, ctx) {
    var l = []; if (x.pieza) l.push('<li><span>La pieza:</span> ' + dato(x.pieza.titulo) + '</li>'); if (x.frase) l.push('<li><span>La frase:</span> ' + dato(x.frase.texto) + (x.frase.fuente ? ' <span data-no-i18n>(' + esc(x.frase.fuente) + ')</span>' : '') + '</li>'); l.push('<li>Lo que escribas aquí, y el país.</li>');
    return '<span class="tl-envia"><b>Esto es lo que vamos a recibir</b><ul>' + l.join('') + '</ul>' + (ctx ? '<label class="op-tema"><input type="checkbox" class="tl-ctx" checked> <span><span>También mi pregunta, y los títulos de lo que Clío me mostró y descartó:</span> <i data-no-i18n>' + esc(ctx.pregunta) + '</i></span></label>' : '') + '<span class="ca-help">Si se decide, tu sugerencia se publica sin tu nombre ni tu pregunta. No escribas datos personales.</span></span>';
  }
  function abrir(b) {
    var k = +b.getAttribute('data-tl-abre'), x = cosas[k], s = b.parentNode, h; if (!x || !C) return; x.texto = b.textContent;
    if (!C.token()) h = '<b>Para sugerir una mejora necesitas tu cuenta</b><span>Es gratis, y así podemos contarte qué decidimos.</span><span class="ca-actions"><button type="button" class="clio-btn clio-btn--primary" data-tl-entra>Iniciar sesión</button><button type="button" class="clio-btn" data-tl-no="' + k + '">Cancelar</button></span>';
    else {
      var ctx = C.contexto(); x.ctx = ctx;
      if (x.tipo === 'falta') h = '<b>¿Qué falta?</b><span class="op-a"><label><input type="radio" name="tlq' + k + '" value="sitio" checked data-tl-que="' + k + '"> <span>Un sitio donde Clío debería buscar</span></label><label><input type="radio" name="tlq' + k + '" value="pagina" data-tl-que="' + k + '"> <span>Una página que debía aparecer</span></label></span>' +
        '<label class="op-l" for="tlu' + k + '">Su dirección</label><input class="mf-in" id="tlu' + k + '" inputmode="url" autocapitalize="off" autocomplete="off" maxlength="400" placeholder="www.ejemplo.org" data-no-i18n><span class="tl-sitio"><label class="op-l" for="tln' + k + '">Cómo se llama</label><input class="mf-in" id="tln' + k + '" maxlength="80" autocomplete="off"><b class="op-l">¿Qué es?</b>' + opciones(CLASES, k) + '</span><label class="op-l" for="tlt' + k + '">¿Quién está detrás y por qué sirve?</label><textarea id="tlt' + k + '" maxlength="500" rows="3"></textarea>';
      else h = (x.descarte ? '<b>¿Por qué debió quedar?</b>' : '<b>¿Qué está mal?</b>' + opciones(x.tipo === 'frase' ? DE_FRASE : MOTIVOS.filter(function (m) { return m[0] !== 'descarte'; }), k)) + '<label class="op-l" for="tlt' + k + '">' + (x.descarte ? 'Cuéntalo en una frase' : '¿Cómo debería ser?') + '</label><textarea id="tlt' + k + '" maxlength="500" rows="3"></textarea>';
      h += seEnvia(x, ctx) + '<span class="ca-actions"><button type="button" class="clio-btn clio-btn--primary" data-tl-envia="' + k + '">Enviar la sugerencia</button><button type="button" class="clio-btn" data-tl-no="' + k + '">Cancelar</button></span><span class="ca-save" role="alert"></span>';
    }
    s.innerHTML = '<span class="op-r tl-r" role="group" aria-label="Sugerir una mejora">' + h + '</span>'; var p = s.querySelector('input,textarea,button'); if (p) p.focus({ preventScroll: true });
  }
  function cerrar(s, k) { s.innerHTML = '<button type="button" class="op-mal" data-tl-abre="' + k + '">' + esc(cosas[k].texto) + '</button>'; s.firstChild.focus({ preventScroll: true }); }
  function cuerpo(s, k) {
    var x = cosas[k], r = s.querySelector('[name="tlm' + k + '"]:checked'), t = s.querySelector('textarea').value, inc = s.querySelector('.tl-ctx'), b = { pais: x.ctx && x.ctx.pais || C.pais(), texto: t }; if (inc && inc.checked) b.contexto = { pregunta: x.ctx.pregunta, mostro: x.ctx.mostro, descarto: x.ctx.descarto };
    if (x.tipo === 'falta') { var q = s.querySelector('[data-tl-que]:checked').value, u = s.querySelector('#tlu' + k).value.trim(); b.tipo = q; if (q === 'pagina') b.enlace = /^https?:/i.test(u) ? u : 'https://' + u; else b.sitio = { sitio: u, nombre: s.querySelector('#tln' + k).value, clase: r ? r.value : 'oficial' }; return b; }
    b.tipo = x.tipo; b.motivo = x.descarte ? 'descarte' : r ? r.value : 'otro'; if (x.pieza) b.pieza = x.pieza; if (x.frase) b.frase = x.frase; return b;
  }
  function error(e) { return g.LDEspera ? g.LDEspera.texto(e) : e.message; }
  function montar(c) {
    C = c;
    c.root.addEventListener('change', function (ev) { var t = ev.target; if (t.hasAttribute('data-tl-que')) { var s = t.closest('.tl-m'), p = t.value === 'pagina'; s.querySelector('.tl-sitio').hidden = p; s.querySelector('label[for="tlt' + t.getAttribute('data-tl-que') + '"]').textContent = c.tr(p ? '¿Por qué debía aparecer?' : '¿Quién está detrás y por qué sirve?'); } });
    c.root.addEventListener('click', function (ev) {
      var t = ev.target.closest('button'); if (!t) return; var s = t.closest('.tl-m');
      if (t.hasAttribute('data-tl-abre')) return abrir(t); if (t.hasAttribute('data-tl-entra')) return c.pedirSesion();
      if (t.hasAttribute('data-tl-no')) return cerrar(s, t.getAttribute('data-tl-no'));
      if (t.hasAttribute('data-tl-envia')) {
        var k = t.getAttribute('data-tl-envia'), m = s.querySelector('.ca-save'); t.disabled = true; m.textContent = '';
        return c.api('/taller', { method: 'POST', body: cuerpo(s, k) }).then(function (r) { s.innerHTML = '<span class="op-ok tl-ok" role="status" tabindex="-1"><b><span>Gracias. Es la sugerencia número</span> <span data-no-i18n>' + r.n + '</span>.</b> <span>La va a mirar una persona.</span> <a href="#taller">Ver mis sugerencias</a></span>'; s.firstChild.focus({ preventScroll: true }); }, function (e) { t.disabled = false; m.textContent = c.tr(error(e)); });
      }
      if (t.hasAttribute('data-tl-a')) return accion(t);
    });
  }

  /* ---------- «Mira cómo se hizo» ---------- */
  // H: lo que anotó el motor en cada búsqueda. Se mira hacia el lado, una búsqueda a la vez.
  function descartadas(l) {
    return l.length ? '<ul class="tl-des">' + l.map(function (x) { return '<li>' + enlace(x.u, x.t) + '<span class="tl-por">' + (x.m ? dato(x.m) + ' · ' : '') + '<span>' + (RAZONES[x.r] || RAZONES.otras) + '</span></span>' + boton({ tipo: 'pieza', descarte: true, pieza: { titulo: x.t, url: x.u, medio: x.m, razon: RAZONES[x.r] || RAZONES.otras } }, 'Esta debió quedar') + '</li>'; }).join('') + '</ul>' : '<p class="ca-muted">No dejó nada fuera en esta búsqueda.</p>';
  }
  function busqueda(x, fecha) {
    return '<section class="tl-b"><h2>' + (BUSCA[x.tipo] || 'Otra búsqueda') + '</h2><dl><div><dt>Buscó estas palabras</dt><dd data-no-i18n>' + esc(x.q || '') + '</dd></div>' + ((x.sitios || []).length ? '<div><dt>En estos sitios</dt><dd data-no-i18n>' + esc(x.sitios.join(', ')) + '</dd></div>' : '') + '<div><dt>Trajo</dt><dd><b data-no-i18n>' + (x.trajo || []).length + '</b></dd></div></dl>' +
      ((x.trajo || []).length ? '<details class="cp-det"><summary>Lo que trajo</summary><ul class="ct-hechos">' + x.trajo.map(function (d) { return '<li>' + enlace(d.u, d.t) + '</li>'; }).join('') + '</ul></details>' : '') + '<details class="cp-det"' + (x.fuera && x.fuera.length ? ' open' : '') + '><summary><span>Lo que dejó fuera:</span>&nbsp;<b data-no-i18n>' + (x.fuera || []).length + '</b></summary>' + descartadas(x.fuera || []) + '</details></section>';
  }
  function como(H, otras, Ps) {
    return '<h1>Mira cómo se hizo</h1><p class="ca-lead">Esto hizo Clío con tu pregunta: qué buscó, dónde, qué trajo y qué dejó fuera. Si ves algo que debería ser distinto, dilo aquí mismo.</p>' + (H.length ? Ps.carril('como', H.map(function (x) { return '<li>' + busqueda(x) + '</li>'; }), 'Búsqueda') : '<p class="pe-nota">Esta investigación es de antes de que Clío anotara sus búsquedas. En la próxima lo verás completo.</p>') +
      ((otras || []).length ? '<p class="ca-help"><span>También consultó directo estos registros:</span> ' + dato(otras.join(', ')) + '</p>' : '') + '<p class="tl-falta"><span>¿Conoces algo que Clío no miró?</span> ' + boton({ tipo: 'falta' }) + '</p>';
  }

  /* ---------- una sugerencia, tal como la lee cualquiera ---------- */
  function queEs(s) {
    return (s.sitio ? '<p class="tl-obj"><b data-no-i18n>' + esc(s.sitio.nombre) + '</b> ' + enlace('https://' + s.sitio.dominio, s.sitio.dominio) + '</p>' : '') + (s.pieza ? '<p class="tl-obj">' + enlace(s.pieza.url, s.pieza.titulo || s.pieza.url) + (s.pieza.medio ? ' ' + dato(s.pieza.medio) : '') + '</p>' : '') + (s.frase ? '<p class="tl-obj"><span>La frase:</span> <q data-no-i18n>' + esc(s.frase.texto || s.frase) + '</q></p>' : '');
  }
  function hechos(l) { return '<ul class="tl-com">' + l.map(function (x) { var i = x.que.indexOf(': '), a = i > 0 ? x.que.slice(0, i + 1) : x.que; return '<li class="' + (x.ok === true ? 'si' : x.ok === false ? 'no' : '') + '"><span aria-hidden="true">' + (x.ok === true ? '✓' : x.ok === false ? '✗' : '·') + '</span> <span><span>' + esc(a) + '</span>' + (i > 0 ? ' ' + dato(x.que.slice(i + 2)) : '') + '</span></li>'; }).join('') + '</ul>'; }
  function tarjeta(s, o) {
    return '<article class="tl-t tl-t--' + s.estado + '"><p class="tl-n"><b data-no-i18n>N.º ' + s.n + '</b> · ' + dato(o.nombre(s.pais)) + ' · <span>' + TIPOS[s.tipo] + '</span></p>' + (s.retenido ? '<p class="pe-nota"><span>El texto no se publica. Por qué:</span> ' + dato(s.retenido) + '</p>' : queEs(s) + (motivo(s) ? '<p><span>' + motivo(s) + '</span></p>' : '') + (s.texto ? '<blockquote data-no-i18n>' + esc(s.texto) + '</blockquote>' : '')) +
      (s.decisiones.length ? '<ol class="tl-dec">' + s.decisiones.map(function (d) { return '<li><b>' + ESTADOS[d.estado] + '</b> <span class="ca-date">' + o.fecha(d.dia) + '</span><p>' + dato(d.porque) + '</p><p class="ca-help">Lo decidió una persona del equipo.</p></li>'; }).join('') + '</ol>' : '<p class="tl-est"><b>' + ESTADOS[s.estado] + '</b></p>') +
      (s.resultado ? '<p class="tl-res"><b>Qué cambió:</b> ' + (s.tipo === 'sitio' ? '<span>' + esc(s.resultado.texto) + '</span>' : dato(s.resultado.texto)) + ' <span class="ca-help"><span>Versión</span> <span data-no-i18n>' + s.resultado.version + '</span>, ' + o.fecha(s.resultado.dia) + '</span></p>' : s.tarea === 'por_hacer' ? '<p class="tl-res">Está en la lista de lo que vamos a construir.</p>' : '') +
      (s.decisiones.length && (s.comprobado.length || s.ia) ? '<details class="cp-det"><summary>Con qué antecedentes se decidió</summary>' + (s.comprobado.length ? '<p class="tl-quien">Comprobado por el programa</p>' + hechos(s.comprobado) : '') + (s.ia ? '<p class="tl-quien">Resumido por la inteligencia artificial</p><p>' + dato(s.ia) + '</p>' : '') + '</details>' : '') + '</article>';
  }

  /* ---------- #taller ---------- */
  function mias() {
    var c = C, o = { nombre: c.nombre, fecha: c.fecha }, cab = '<div class="ca tl"><a class="ca-back" href="#">← Clío</a><h1>Mis sugerencias</h1><p class="ca-lead">Tú ves cosas de tu país que nosotros no vemos. Cada sugerencia la mira una persona, y te contamos qué decidió y por qué.</p>', pie = '<p><a href="/pages/clio-mejoras.html">Cómo mejora Clío: todo lo que se ha decidido</a></p></div>';
    if (!c.token()) { c.root.innerHTML = cab + '<div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-tl-entra>Iniciar sesión</button></div>' + pie; return; }
    c.cargando(); c.api('/taller/mias').then(function (l) {
      if (!/^#taller/.test(location.hash)) return; c.leidas();
      c.root.innerHTML = cab + (l.length ? g.ClioPasos.carril('mias', l.map(function (s) { return '<li>' + tarjeta(s, o) + (s.pregunta ? '<section class="tl-resp"><p><b>Nos falta saber:</b> ' + dato(s.pregunta) + '</p><label class="op-l" for="tlr' + s.n + '">Tu respuesta</label><textarea id="tlr' + s.n + '" rows="3" maxlength="500"></textarea><div class="ca-actions"><button type="button" class="clio-btn clio-btn--primary" data-tl-a="responder" data-n="' + s.n + '">Enviar mi respuesta</button></div><p class="ca-save" role="alert"></p></section>' : '') + '</li>'; }), 'Sugerencia') : '<p>Todavía no envías ninguna. En cada pieza de tu investigación vas a encontrar «Esto está mal», y al final, «Mira cómo se hizo».</p>') + '<p class="tl-falta">' + boton({ tipo: 'falta' }) + '</p>' + pie;
    }).catch(function (e) { c.fallo(e, '#'); });
  }

  /* ---------- #bandeja: la carpeta para decidir ---------- */
  var VER = [['pendientes', 'Por decidir'], ['esperan', 'Esperan respuesta'], ['construir', 'Por construir'], ['decididas', 'Decididas']];
  function bandeja(arg) {
    var c = C; if (/^\d+$/.test(arg)) return una(+arg); var v = de(VER, arg) ? arg : 'pendientes'; c.cargando();
    c.api('/taller/bandeja?ver=' + v).then(function (r) {
      if (!/^#(bandeja|propuestas)/.test(location.hash)) return; var P = {}; r.l.forEach(function (s) { (P[s.pais] = P[s.pais] || []).push(s); });
      c.root.innerHTML = '<div class="ca tl"><a class="ca-back" href="#revision">← Revisión</a><h1>Sugerencias</h1><nav class="ca-ex" aria-label="Qué ver">' + VER.map(function (x) { return '<a class="ca-chip" href="#bandeja/' + x[0] + '"' + (x[0] === v ? ' aria-current="true"' : '') + '><span>' + x[1] + '</span> <b data-no-i18n>' + r.cuantas[x[0]] + '</b></a>'; }).join('') + '</nav>' +
        (r.l.length ? Object.keys(P).sort(function (a, b) { return P[b].length - P[a].length; }).map(function (p) { return '<h2><span data-no-i18n>' + esc(c.nombre(p)) + ' · ' + P[p].length + '</span></h2><ul class="tl-l">' + P[p].map(function (s) { return '<li><a href="#bandeja/' + s.n + '"><b data-no-i18n>N.º ' + s.n + '</b> <span>' + TIPOS[s.tipo] + '</span><span class="tl-que" data-no-i18n>' + esc(s.que) + '</span></a></li>'; }).join('') + '</ul>'; }).join('') : '<p>No hay ninguna aquí.</p>') + '</div>';
    }).catch(function (e) { c.fallo(e, '#'); });
  }
  function bloque(t, h, quien) { return h ? '<section class="tl-s"><h2>' + t + '</h2>' + (quien ? '<p class="tl-quien">' + quien + '</p>' : '') + h + '</section>' : ''; }
  var IA = 'Redactado por la inteligencia artificial', PRO = 'Comprobado por el programa', A = null;
  var QUE = { llega: 'Llegó', prepara: 'Se prepararon los antecedentes', responde: 'La persona respondió', decision: 'Se decidió', hecha: 'Se construyó' };
  function una(n) { var c = C; A = null; c.cargando(); c.api('/taller/bandeja/' + n).then(function (s) { if (!enUna(n)) return; A = s; pintaUna(); if (/^(pendiente|falta_saber)$/.test(s.estado) && !(s.comprobado && s.ia && hoyMismo(s.comprobado.cuando))) preparar(n); }).catch(function (e) { c.fallo(e, '#bandeja'); }); }
  function enUna(n) { return location.hash === '#bandeja/' + n; }
  function hoyMismo(t) { return Date.now() - new Date(t).getTime() < 864e5; }
  function preparar(n) {
    var e = document.getElementById('tlPrep'); if (e && g.LDEspera) e.innerHTML = g.LDEspera.mini('buscar', 'Reuniendo los antecedentes…');
    C.api('/taller/bandeja/' + n + '/preparar', { method: 'POST', body: {} }).then(function (s) { if (!enUna(n)) return; var b = borrador(); A = s; pintaUna(s.fallo, b); }, function (x) { var z = document.getElementById('tlPrep'); if (z && enUna(n)) z.innerHTML = '<p class="pe-nota">' + esc(C.tr(error(x))) + '</p>'; });
  }
  // Lo que ya estaba escribiendo quien decide no se pierde cuando llegan los antecedentes.
  function borrador() { var t = document.getElementById('tlPor'); return t ? t.value : ''; }
  function pintaUna(fallo, escrito) {
    var s = A, c = C, x = s.contexto, k = s.comprobado, i = s.ia, abierta = /^(pendiente|falta_saber)$/.test(s.estado), resp = s.pasos.filter(function (p) { return p.que === 'responde'; });
    c.root.innerHTML = '<div class="ca tl"><a class="ca-back" href="#bandeja">← Sugerencias</a><p class="tl-n"><b data-no-i18n>N.º ' + s.n + '</b> · ' + dato(c.nombre(s.pais)) + ' · <span>' + TIPOS[s.tipo] + '</span> · ' + c.fecha(s.dia) + '</p><h1>¿Es pertinente?</h1><div id="tlPrep">' + (fallo ? '<p class="pe-nota">' + esc(fallo) + '</p>' : '') + '</div>' +
      bloque('Qué pide', i ? '<p>' + dato(i.resumen) + '</p>' : '', IA) +
      bloque('Sus palabras', queEs(s) + (motivo(s) ? '<p><span>' + motivo(s) + '</span></p>' : '') + '<blockquote data-no-i18n>' + esc(s.texto || '—') + '</blockquote>' + resp.map(function (p) { return '<p><b>Después agregó:</b> ' + dato(p.porque) + '</p>'; }).join('') + (i && i.traduccion ? '<p class="tl-quien">Traducido por la inteligencia artificial</p><p>' + dato(i.traduccion) + '</p>' : '')) +
      bloque('Dónde le pasó', x ? '<p><span>Su pregunta:</span> <b data-no-i18n>' + esc(x.pregunta) + '</b></p>' + (s.pieza && s.pieza.razon ? '<p><span>Clío la dejó fuera por esto:</span> <b>' + esc(s.pieza.razon) + '</b></p>' : '') + '<details class="cp-det"><summary><span>Lo que Clío le mostró:</span>&nbsp;<b data-no-i18n>' + x.mostro.length + '</b></summary><ul class="ct-hechos" data-no-i18n>' + x.mostro.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></details><details class="cp-det"><summary><span>Lo que descartó:</span>&nbsp;<b data-no-i18n>' + x.descarto.length + '</b></summary><ul class="ct-hechos">' + x.descarto.map(function (d) { return '<li>' + dato(d.t) + ' <span class="tl-por">' + (RAZONES[d.r] || RAZONES.otras) + '</span></li>'; }).join('') + '</ul></details>' : '<p class="ca-muted">No incluyó su pregunta.</p>') +
      bloque('Qué se pudo comprobar', k ? hechos(k.l) : '', k ? PRO : '') +
      bloque('Otras parecidas', k ? (k.parecidas && k.parecidas.length ? '<p>' + k.parecidas.map(function (n) { return '<a class="ca-chip" href="#bandeja/' + n + '" data-no-i18n>N.º ' + n + '</a>'; }).join(' ') + '</p>' : '<p>Ninguna hasta ahora.</p>') : '') +
      bloque('Qué cambiaría', i && i.cambiaria ? '<p>' + dato(i.cambiaria) + '</p>' : '', IA) + bloque('Para pensar antes de decidir', i && i.preguntas.length ? '<ul>' + i.preguntas.map(function (p) { return '<li>' + dato(p) + '</li>'; }).join('') + '</ul>' : '', IA) +
      '<section class="tl-s tl-decide"><h2>' + (abierta ? 'Tu decisión' : 'Ya está decidida') + '</h2>' + (abierta ? '' : '<p><b>' + ESTADOS[s.estado] + '</b></p>') + (s.tarea === 'por_hacer' ? '<p>Está en la lista por construir.</p><label class="op-l" for="tlHecho">Qué cambió en Clío</label><textarea id="tlHecho" rows="2" maxlength="400"></textarea><div class="ca-actions"><button type="button" class="clio-btn clio-btn--primary" data-tl-a="hecha">Marcar como construida</button></div>' : '') +
      (abierta ? '' : '<details class="cp-det"><summary>Cambiar la decisión</summary><p class="ca-help">La anterior no se borra: queda escrita, con su fecha.</p>') +
      (s.sitio ? '<label class="op-l" for="tlCl">Qué tipo de fuente es</label><select id="tlCl">' + CLASES.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === s.sitio.clase ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select>' : '') +
      '<label class="op-l" for="tlPor">Por qué, en una frase. Lo leerá quien la envió y cualquier persona</label><textarea id="tlPor" rows="3" maxlength="400">' + esc(escrito || '') + '</textarea><label class="op-tema"><input type="checkbox" id="tlRet"> <span>No publicar el texto: tiene datos personales, insultos o una acusación</span></label><div id="tlRetD" hidden><label class="op-l" for="tlRetP">Qué tiene, sin repetirlo</label><input class="mf-in" id="tlRetP" maxlength="200"></div>' +
      '<div class="tl-tres"><button type="button" class="clio-btn" data-tl-a="si">Es pertinente</button><button type="button" class="clio-btn" data-tl-a="no">No es pertinente</button><button type="button" class="clio-btn" data-tl-a="saber">Necesito saber más</button></div><p class="ca-help">' + (s.sitio ? 'Si es pertinente, Clío empieza a buscar ahí de inmediato.' : 'Si es pertinente, queda en la lista de lo que vamos a construir.') + '</p><p class="ca-save" id="tlMsg" role="alert"></p>' + (abierta ? '' : '</details>') + '</section>' +
      '<details class="cp-det"><summary>Todo lo que pasó con esta sugerencia</summary><ol class="tl-pasos">' + s.pasos.map(function (p) { return '<li><b>' + QUE[p.que] + '</b> <span class="ca-date" data-no-i18n>' + esc(new Date(p.cuando).toLocaleString()) + '</span>' + (p.estado ? ' <span>' + ESTADOS[p.estado] + '</span>' : '') + (p.quien ? ' ' + dato(p.quien) : '') + (p.porque ? '<p>' + dato(p.porque) + '</p>' : '') + '</li>'; }).join('') + '</ol></details></div>';
  }
  document_(function (d) { d.addEventListener('change', function (e) { if (e.target.id === 'tlRet') { d.getElementById('tlRetD').hidden = !e.target.checked; if (e.target.checked) d.getElementById('tlRetP').focus(); } }); });
  function document_(f) { if (typeof document !== 'undefined') f(document); }
  function accion(t) {
    var a = t.getAttribute('data-tl-a'), c = C, v = function (i) { var e = document.getElementById(i); return e ? e.value : ''; };
    if (a === 'responder') { var n = t.getAttribute('data-n'), m = t.closest('.tl-resp').querySelector('.ca-save'); t.disabled = true; return c.api('/taller/mias/' + n + '/responder', { method: 'POST', body: { texto: v('tlr' + n) } }).then(mias, function (e) { t.disabled = false; m.textContent = c.tr(error(e)); }); }
    var s = A, hecha = a === 'hecha', msg = document.getElementById('tlMsg'), b = hecha ? { texto: v('tlHecho') } : { decision: a, porque: v('tlPor'), rev: s.rev, clase: v('tlCl') || undefined, retener: document.getElementById('tlRet').checked, retener_porque: v('tlRetP') }; t.disabled = true; msg.textContent = '';
    c.api('/taller/bandeja/' + s.n + (hecha ? '/hecha' : '/decidir'), { method: 'POST', body: b }).then(function (x) { A = x; if (hecha) pintaUna(); else c.go('#bandeja'); }, function (e) { t.disabled = false; msg.textContent = c.tr(error(e)); msg.scrollIntoView({ block: 'center' }); });
  }
  var api = { MOTIVOS: MOTIVOS, DE_FRASE: DE_FRASE, RAZONES: RAZONES, TIPOS: TIPOS, ESTADOS: ESTADOS, QUE: QUE, boton: boton, montar: montar, como: como, descartadas: descartadas, tarjeta: tarjeta, mias: mias, bandeja: bandeja };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.ClioTaller = api;
})(typeof window !== 'undefined' ? window : this);

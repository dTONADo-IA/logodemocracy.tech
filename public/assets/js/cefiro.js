/* Céfiro · Una idea por pantalla, hacia el lado. Lo que escribe la persona queda solo en su equipo: se guarda solo y no viaja salvo al pedir la mirada final. */
(function () {
  'use strict';
  var raiz = document.getElementById('cefiro'), D = null, T = null, R = null, prueba = false, CLAVE = 'ld-cefiro', LADO = { CL: 'Chile', AR: 'Argentina' }, mirada = null, opinion = null;
  var ESTADO = { atencion: 'Merece atención', por_confirmar: 'Por confirmar', nada: 'Sin señales encontradas' }, SENTIDO = { atencion: 'Preocupa', calma: 'Calma', ninguna: 'No corresponde', sin_clasificar: 'Sin clasificar' };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var $ = function (id) { return document.getElementById(id); }, n = function (x, a, b) { return x + ' ' + (x === 1 ? a : b); };
  var fecha = function (f) { if (!f) return ''; var s = String(f); return new Date(s.length === 10 ? s + 'T12:00:00' : s).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' }); };
  var fechaDe = function (p) { return p.anio ? p.fecha.slice(0, 4) : p.mes ? new Date(p.fecha + 'T12:00:00').toLocaleDateString('es-CL', { month: 'long', year: 'numeric' }) : fecha(p.fecha); };
  var seguro = function (u) { return /^https?:\/\//.test(u || '') ? u : ''; };
  // ---- Lo guardado en este equipo ----
  var M = { tablero: '', senal: '', piezas: [], r: {}, idea: '', firma: '' };
  function abrir() { try { var x = JSON.parse(localStorage.getItem(CLAVE)); if (x && Array.isArray(x.piezas) && x.r) M = Object.assign(M, x); } catch (e) {} }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(M)); } catch (e) {} }
  function usuario() { try { return JSON.parse(localStorage.getItem('platform_user')); } catch (e) { return null; } }
  function api(u, cuerpo) {
    var t = null; try { t = localStorage.getItem('platform_token'); } catch (e) {}
    var h = t ? { Authorization: 'Bearer ' + t } : {}; if (cuerpo) h['Content-Type'] = 'application/json';
    return fetch('/api/cefiro' + u, { method: cuerpo ? 'POST' : 'GET', headers: h, body: cuerpo ? JSON.stringify(cuerpo) : undefined }).catch(function () { throw new Error('No hay conexión. Revisa tu internet e intenta de nuevo.'); })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || 'No se pudo responder. Intenta de nuevo.'); return d; }); });
  }
  // ---- Piezas ----
  function datos() { return (T.datos || []).map(function (d) { return { id: d.id, dato: true, lado: '', senal: d.senal, titulo: d.titulo, cita: d.lineas.join('. ') + '.', medio: d.medio, url: d.url, fecha: d.fecha, mes: d.mes, porque: d.mide, clase: 'dato', sentido: '' }; }); }
  function todas() { return [].concat.apply([], T.senales.map(function (s) { return s.piezas.filter(function (p) { return p.sentido === 'atencion' || p.sentido === 'calma'; }).map(function (p) { return Object.assign({ senal: s.id }, p); }); })).concat(datos()); }
  function elegidas() { var t = todas(); return M.piezas.map(function (id) { return t.find(function (p) { return p.id === id; }); }).filter(Boolean); }
  // Hasta nueve: las de la señal elegida, alternando país y sentido, y después las demás, para que siempre se vean los dos lados.
  function mesa() {
    var t = todas(), out = [], toma = function (l) { var g = {}; l.forEach(function (p) { var k = p.lado + p.sentido; (g[k] = g[k] || []).push(p); }); for (var i = 0; i < 9; i++) Object.keys(g).forEach(function (k) { if (g[k][i] && out.length < 9 && !out.some(function (p) { return p.url === g[k][i].url; })) out.push(g[k][i]); }); };
    toma(t.filter(function (p) { return p.senal === M.senal; })); toma(t.filter(function (p) { return p.sentido === 'calma'; })); toma(t); return out;
  }
  var fuente = function (p) { return [p.lado ? LADO[p.lado] : '', p.medio, p.fecha ? fechaDe(p) : ''].filter(Boolean).join(', '); };
  function pieza(p) { return '<li>' + (p.sentido ? '<span class="cf-m ' + (p.sentido === 'atencion' ? 'a' : '') + '">' + SENTIDO[p.sentido] + '</span>' : '') + '<p><a href="' + esc(seguro(p.url)) + '" target="_blank" rel="noopener">' + esc(p.titulo) + '</a></p><p class="cf-d">' + esc(fuente(p)) + '</p>' + (p.cita && p.cita !== p.titulo ? '<p>«' + esc(p.cita) + '»</p>' : '') + '<p class="cf-d">' + esc(p.porque) + '</p></li>'; }
  function dato(d) { return '<li><p><b>' + esc(d.titulo) + '</b></p><p>' + d.lineas.map(esc).join('<br>') + '</p><p class="cf-d">' + esc(d.mide) + '</p><p class="cf-d">Fuente: <a href="' + esc(seguro(d.url)) + '" target="_blank" rel="noopener">' + esc(d.medio) + '</a>' + (d.fecha ? ', ' + esc(fechaDe(d)) : '') + '</p></li>'; }
  // ---- Pantallas ----
  function poner(h, volver) { raiz.innerHTML = (volver ? '<p class="cf-volver"><a href="#' + volver[0] + '">← ' + volver[1] + '</a></p>' : '') + h; window.scrollTo(0, 0); var t = raiz.querySelector('h1'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } }
  var NADA = 'Que no aparezca nada no significa que no haya tensión: solo que no lo encontramos en estas fuentes.';
  function inicio() {
    var eq = usuario() && usuario().role === 'admin', sigue = M.idea || M.piezas.length;
    poner('<h1>Céfiro</h1><p>La guerra no debería ser la manera de resolver un conflicto entre países. Aquí miras a tiempo las señales que merecen atención, entre Chile y Argentina, y armas tu propia idea para que nunca llegue.</p><p class="cf-nota">Céfiro no predice guerras. Muestra señales con su fuente, de los dos lados, también las que calman. Son cinco minutos.</p>' +
      (T ? '<div class="cf-acc"><a class="cf-b" href="#tablero">Ver las señales</a>' + (sigue ? '<a class="cf-b2" href="#' + (M.idea ? 'idea' : 'piezas') + '">Seguir con mi idea</a>' : '') + '</div>' : '<p class="cf-aviso">Todavía no hay un tablero aprobado. Cada uno lo revisan dos personas antes de publicarse.</p>') +
      (prueba ? '<p class="cf-aviso">Estás probando el tablero que falta aprobar. Nadie más lo ve.</p>' : '') + (eq ? '<div class="cf-acc"><a class="cf-b2" href="#equipo">Revisar el tablero (equipo)</a></div>' : ''));
  }
  function veleta(r) { var h = '', i; for (i = 0; i < r.atencion; i++) h += '<i></i>'; for (i = 0; i < r.calma; i++) h += '<i class="c"></i>'; return h ? '<span class="cf-v" aria-hidden="true">' + h + '</span>' : ''; }
  var cuenta = function (r) { return [r.atencion ? n(r.atencion, 'pieza preocupa', 'piezas preocupan') : '', r.calma ? n(r.calma, 'calma', 'calman') : ''].filter(Boolean).join(' y '); };
  function tablero() {
    poner('<h1 class="cf-t">Siete señales entre Chile y Argentina</h1><p>Elige la que más te importa. ' + (T.revisado ? 'Revisado el ' + fecha(T.revisado) + '.' : '') + '</p><ul class="cf-lista">' + T.senales.map(function (s) {
      var r = s.resumen; return '<li><a class="cf-s" href="#senal/' + s.id + '"><b>' + esc(s.pregunta) + '</b><span>' + (s.leida ? esc(cuenta(r) || s.nombre) : 'No pudimos leer sus fuentes') + '</span><span class="cf-e">' + (s.leida ? ESTADO[r.estado] : 'Sin leer') + '</span>' + veleta(r) + '</a></li>'; }).join('') + '</ul>' +
      '<p class="cf-nota">«Merece atención» significa que al menos dos fuentes distintas cuentan algo que preocupa. Con una sola queda «por confirmar». No es una probabilidad de guerra.</p><p class="cf-nota">' + NADA + '</p>' +
      (T.datosFaltan.length ? '<p class="cf-nota">No respondieron: ' + esc(T.datosFaltan.join(', ')) + '.</p>' : '') + (T.correcciones.length ? '<h2>Correcciones</h2><ul class="cf-p">' + T.correcciones.map(function (c) { return '<li><b>' + esc(c.titulo) + '</b><p>' + esc(c.motivo) + '</p><p class="cf-d">' + fecha(c.fecha) + '</p></li>'; }).join('') + '</ul>' : ''), ['', 'Inicio']);
  }
  function senal(id) {
    var s = T.senales.find(function (x) { return x.id === id; }); if (!s) return ir('tablero');
    var de = function (se) { return T.lados.map(function (l) { var ps = s.piezas.filter(function (p) { return p.sentido === se && p.lado === l; }); return '<h3>Según fuentes de ' + LADO[l] + '</h3>' + (ps.length ? '<ul class="cf-p">' + ps.map(pieza).join('') + '</ul>' : '<p class="cf-nota">' + (s.fallaron.indexOf(l) >= 0 || !s.leida ? 'Estas fuentes no respondieron.' : 'No encontramos ninguna.') + '</p>'); }).join(''); };
    var ds = (T.datos || []).filter(function (d) { return d.senal === id; });
    poner('<h1 class="cf-t">' + esc(s.pregunta) + '</h1><p><b>' + (s.leida ? ESTADO[s.resumen.estado] : 'No pudimos leer sus fuentes') + '.</b> Buscamos ' + esc(s.atencion) + ', y también lo contrario: ' + esc(s.calma) + '.</p><div class="cf-acc"><button class="cf-b" type="button" data-partir="' + id + '">Partir desde aquí</button></div>' +
      (ds.length ? '<h2>Las cifras</h2><ul class="cf-p">' + ds.map(dato).join('') + '</ul>' : '') + '<h2>Lo que preocupa</h2>' + de('atencion') + '<h2>Lo que calma</h2>' + de('calma') + '<p class="cf-nota">' + NADA + '</p>', ['tablero', 'Las siete señales']);
  }
  function piezas() {
    var l = mesa(), extra = elegidas().filter(function (p) { return !l.some(function (q) { return q.id === p.id; }); }); l = extra.concat(l).slice(0, 9);
    poner('<h1 class="cf-t">¿Con qué piezas quieres pensar?</h1><p>Elige al menos dos. Ayuda tener algo de cada país, y algo que calme.</p>' + (l.length < 2 ? '<p class="cf-aviso">Esta semana no hay suficientes piezas para armar una idea. Vuelve con el próximo tablero.</p>' :
      '<fieldset class="cf-op">' + l.map(function (p) { return '<label><input type="checkbox" data-pieza="' + esc(p.id) + '"' + (M.piezas.indexOf(p.id) >= 0 ? ' checked' : '') + '><span>' + esc(p.titulo) + '<small>' + esc((p.sentido ? SENTIDO[p.sentido] + '. ' : 'Cifra. ') + fuente(p)) + '</small></span></label>'; }).join('') + '</fieldset><p id="cfE" role="alert" class="cf-nota"></p><div class="cf-acc"><button class="cf-b" type="button" data-ir="piezas-ok">Seguir</button></div>'), ['senal/' + (M.senal || 'dialogo'), 'La señal']);
  }
  function pregunta(i) {
    var q = D.preguntas[i]; if (!q) return ir('idea'); var v = M.r[q.id] || '', e = elegidas(), ops = !q.opciones ? [] : q.opciones === 'calma' ? e.filter(function (p) { return p.sentido === 'calma'; }) : e.filter(function (p) { return q.opciones !== 'lados' || p.lado; });
    var val = ops.map(function (p) { return p.titulo + ' (' + fuente(p) + ')'; }), propia = v && v !== 'nose' && val.indexOf(v) < 0;
    var op = function (x, t, c) { return '<label><input type="radio" name="cfQ" value="' + esc(x) + '"' + (c ? ' checked' : '') + '><span>' + t + '</span></label>'; };
    poner('<span class="cf-num">Pregunta ' + (i + 1) + ' de ' + D.preguntas.length + '</span><h1 class="cf-t">' + esc(q.texto) + '</h1><fieldset class="cf-op">' + val.map(function (t) { return op(t, esc(t), v === t); }).join('') + op('_yo', 'Lo escribo yo', propia || !ops.length && !v) + op('nose', 'Todavía no lo sé', v === 'nose') + '</fieldset><label id="cfYo"' + (propia || !ops.length && !v ? '' : ' hidden') + '><b>Tu respuesta</b><textarea id="cfT" maxlength="600">' + (propia ? esc(v) : '') + '</textarea></label><p id="cfE" role="alert" class="cf-nota"></p><div class="cf-acc"><button class="cf-b" type="button" data-resp="' + i + '">Seguir</button></div>', i ? ['p/' + i, 'Pregunta anterior'] : ['piezas', 'Las piezas']);
  }
  function idea() {
    poner('<h1 class="cf-t">Tu idea</h1><p>Con tus palabras: ¿qué ves, y qué se podría hacer para que esto no termine mal?</p><label for="cfI"><b>Tu idea</b></label><textarea id="cfI" maxlength="1500">' + esc(M.idea) + '</textarea><p class="cf-nota">Se guarda sola en este equipo.</p><p id="cfE" role="alert" class="cf-nota"></p><div class="cf-acc"><button class="cf-b" type="button" data-ir="idea-ok">Ver la mirada de Céfiro</button></div>' + resumenR(), ['p/' + D.preguntas.length, 'Las preguntas']);
  }
  function resumenR() { return '<details><summary>Lo que respondiste</summary><ul class="cf-p">' + D.preguntas.map(function (q) { var v = M.r[q.id]; return '<li><b>' + esc(q.texto) + '</b><p>' + esc(!v || v === 'nose' ? 'Todavía no lo sé' : v) + '</p></li>'; }).join('') + '</ul></details>'; }
  var cuerpo = function () { return { tablero: T.id, piezas: M.piezas, respuestas: M.r, idea: M.idea }; };
  function verMirada() {
    if (!mirada) { poner('<h1 class="cf-t">La mirada de Céfiro</h1><p role="status">Revisando tu idea…</p>'); return api('/mirada', cuerpo()).then(function (d) { mirada = d.avisos; if (location.hash === '#mirada') verMirada(); }).catch(function (e) { if (location.hash === '#mirada') poner('<h1 class="cf-t">La mirada de Céfiro</h1><p class="cf-aviso">' + esc(e.message) + '</p>', ['idea', 'Mi idea']); }); }
    var b = mirada.some(function (x) { return x.bloquea; });
    poner('<h1 class="cf-t">La mirada de Céfiro</h1><p>' + (mirada.length ? 'Son avisos, no correcciones. Tú decides si cambias algo.' : 'Las reglas no encontraron nada que avisar: usaste piezas de los dos países, algo que calma, y cruzaste noticias con otra fuente.') + '</p>' + (mirada.length ? '<ul class="cf-p">' + mirada.map(function (x) { return '<li>' + esc(x.texto) + '</li>'; }).join('') + '</ul>' : '') +
      (b ? '' : '<div id="cfIA">' + (opinion ? verOpinion() : '<div class="cf-acc"><button class="cf-b2" type="button" data-ir="ia">Pedir la opinión de la IA</button></div>') + '</div>') + '<div class="cf-acc">' + (b ? '' : '<a class="cf-b" href="#compartir">Mi idea está lista</a>') + '<a class="cf-b2" href="#idea">Cambiar mi idea</a></div>', ['idea', 'Mi idea']);
  }
  var verOpinion = function () { return '<h2>Opina la IA</h2><p>' + esc(opinion.observacion) + '</p><p><b>' + esc(opinion.pregunta) + '</b></p><p class="cf-nota">Lo escribió una IA y puede equivocarse. Solo leyó tus piezas y lo que escribiste.</p>'; };
  function texto() {
    return '«' + M.idea.trim() + '»\n' + (M.firma.trim() || 'Una persona que no quiere más guerras') + ', ' + fecha(new Date().toISOString()) + '\n\nEn qué me basé:\n' + elegidas().map(function (p) { return '• ' + p.titulo + ' (' + fuente(p) + ') ' + seguro(p.url); }).join('\n') + '\n\nHecho con Céfiro, de LogoDemocracy. https://www.logodemocracy.tech';
  }
  function compartir() {
    if (!mirada || mirada.some(function (x) { return x.bloquea; })) return ir('mirada');
    poner('<h1 class="cf-t">Tu idea está lista</h1><blockquote class="cf-idea">' + esc(M.idea) + '</blockquote><label for="cfF"><b>¿Cómo quieres firmar?</b> Es opcional: tu nombre, un apodo o nada.</label><input id="cfF" type="text" maxlength="60" autocomplete="off" value="' + esc(M.firma) + '"><div class="cf-acc"><button class="cf-b" type="button" data-ir="enviar">' + (navigator.share ? 'Compartir' : 'Copiar') + '</button><button class="cf-b2" type="button" data-ir="nueva">Empezar otra</button></div><p id="cfE" role="status" class="cf-nota">Nada se publica solo. Tú eliges a quién se la mandas.</p><h2>En qué te basaste</h2><ul class="cf-p">' + elegidas().map(pieza).join('') + '</ul>' + resumenR(), ['mirada', 'La mirada de Céfiro']);
  }
  function fuentes() {
    var g = [['uso', 'Las que Céfiro consulta hoy'], ['lista', 'Las que se pueden usar y vienen después'], ['espera', 'Las que necesitan permiso o una clave']];
    var est = function (b) { return b.estado === 'permiso' || b.estado === 'clave' ? '<p class="cf-d">' + (b.respuesta ? 'Nos respondieron: ' + esc(b.respuesta) : b.enviado ? 'Pedimos ' + (b.estado === 'clave' ? 'la clave' : 'permiso') + ' el ' + fecha(b.enviado) + ' y esperamos respuesta.' : 'Todavía no pedimos ' + (b.estado === 'clave' ? 'la clave' : 'permiso') + '.') + '</p>' : ''; };
    poner('<h1 class="cf-t">De dónde sale la información</h1><p>Ninguna fuente se esconde: aquí están las que usamos, las que vienen y las que todavía no podemos usar.</p>' + g.map(function (x) { var l = D.bases.filter(function (b) { return x[0] === 'espera' ? b.estado === 'permiso' || b.estado === 'clave' : b.estado === x[0]; }); return '<h2>' + x[1] + ' (' + l.length + ')</h2><ul class="cf-p">' + l.map(function (b) { return '<li><b>' + (b.url ? '<a href="' + esc(seguro(b.url)) + '" target="_blank" rel="noopener">' + esc(b.nombre) + '</a>' : esc(b.nombre)) + '</b><p>' + esc(b.aporta) + '.</p>' + (b.nota ? '<p class="cf-d">' + esc(b.nota) + '</p>' : '') + est(b) + '</li>'; }).join('') + '</ul>'; }).join('') + '<p class="cf-nota">' + NADA + '</p>', ['', 'Inicio']);
  }
  // ---- Equipo ----
  var corriendo = false;
  function equipo(msg) {
    if (!R) { poner('<h1 class="cf-t">Revisar el tablero</h1><p role="status">Cargando…</p>'); return api('/revision').then(function (d) { R = d; if (location.hash === '#equipo') equipo(); }).catch(function (e) { poner('<h1 class="cf-t">Revisar el tablero</h1><p class="cf-aviso">' + esc(e.message) + '</p>', ['', 'Inicio']); }); }
    var t = R.tablero, leidas = t ? t.senales.filter(function (s) { return s.lectura === 'leida' || s.lectura === 'fallo'; }).length : 0, falta = t ? t.senales.reduce(function (a, s) { return a + s.resumen.sinClasificar; }, 0) : 0, h = '<h1 class="cf-t">Revisar el tablero</h1><p id="cfE" role="status" class="cf-aviso"' + (msg ? '' : ' hidden') + '>' + esc(msg || '') + '</p>';
    if (!t || t.estado === 'preparando') h += '<p>' + (t ? 'Semana ' + esc(t.semana.slice(6)) + ': ' + leidas + ' de 7 señales leídas.' : 'Todavía no hay un tablero.') + ' Se prepara solo, un poco cada día. Si no quieres esperar, prepáralo ahora: demora unos cinco minutos.</p><div class="cf-acc"><button class="cf-b" type="button" data-ir="preparar"' + (corriendo ? ' disabled' : '') + '>' + (corriendo ? 'Preparando…' : 'Preparar ahora') + '</button></div>';
    else {
      h += '<p>' + (t.estado === 'publicado' ? 'Publicado el ' + fecha(t.revisado) + '. Se muestra hasta el ' + fecha(t.hasta) + '.' : 'Falta aprobarlo. Hacen falta ' + t.aprueban + ' personas; cualquier cambio reinicia las aprobaciones.') + ' Usó ' + n(t.busquedas, 'búsqueda', 'búsquedas') + ' de ' + t.tope + '.</p>' + (t.aprobaciones.length ? '<p>Aprobó: ' + t.aprobaciones.map(function (a) { return esc(a.nombre) + ' (' + fecha(a.fecha) + ')'; }).join(', ') + '.</p>' : '');
      if (t.estado === 'por_aprobar') h += '<div class="cf-acc"><button class="cf-b" type="button" data-ir="aprobar"' + (falta ? ' disabled' : '') + '>Aprobar</button><a class="cf-b2" href="#tablero">Verlo como se publicará</a></div>' + (falta ? '<p class="cf-nota">Primero ' + n(falta, 'pieza necesita', 'piezas necesitan') + ' que decidas si preocupa, calma o no corresponde.</p>' : '');
      else h += '<label for="cfM"><b>Si corriges algo, explica por qué</b> (lo verán quienes lean el tablero)</label><input type="text" id="cfM" maxlength="300">';
      h += t.senales.map(function (s) { var v = s.piezas.filter(function (p) { return p.sentido !== 'ninguna'; }), o = s.piezas.filter(function (p) { return p.sentido === 'ninguna'; }); return '<h2>' + esc(s.nombre) + '</h2><p>' + (s.leida ? ESTADO[s.resumen.estado] + '.' : 'No se pudo leer.') + (s.leida && !s.conIA ? ' La IA no respondió: clasifícalas tú.' : '') + (s.fallaron.length ? ' No respondieron las fuentes de ' + s.fallaron.map(function (l) { return LADO[l]; }).join(' ni de ') + '.' : '') + '</p>' + (v.length ? '<ul class="cf-p cf-eq">' + v.map(revisar).join('') + '</ul>' : '<p class="cf-nota">Sin piezas.</p>') + (o.length ? '<details><summary>' + n(o.length, 'descartada', 'descartadas') + '</summary><ul class="cf-p cf-eq">' + o.map(revisar).join('') + '</ul></details>' : ''); }).join('');
    }
    h += '<h2>Permisos</h2><p>Anota cuándo mandaste cada correo y qué respondieron. Se ve en la página de fuentes.</p>' + R.permisos.map(function (p) { var a = R.anotados[p.n] || {}; return '<details><summary>' + p.n + '. ' + esc(p.bases.join(', ')) + (a.enviado ? ' (enviado)' : '') + '</summary><label>Fecha de envío<input type="date" id="cfD' + p.n + '" value="' + esc(a.enviado) + '"></label><label>Respuesta<input type="text" maxlength="300" id="cfR' + p.n + '" value="' + esc(a.respuesta) + '"></label><div class="cf-acc"><button class="cf-b2" type="button" data-permiso="' + p.n + '">Guardar</button></div></details>'; }).join('');
    poner(h, ['', 'Inicio']);
  }
  function revisar(p) { return pieza(p).replace('</li>', '<fieldset><legend class="cf-nota">¿Qué dice esta pieza?</legend>' + ['atencion', 'calma', 'ninguna'].map(function (s) { return '<button class="cf-b2" type="button" aria-pressed="' + (p.sentido === s) + '" data-sentido="' + s + '" data-de="' + esc(p.id) + '">' + SENTIDO[s] + '</button>'; }).join('') + '</fieldset></li>'); }
  function decir(t) { var e = $('cfE'); if (e) { e.hidden = !t; e.textContent = t; } }
  function usarRevision(t, msg) { var y = window.scrollY; R.tablero = t; if (prueba || !T) { T = t; prueba = true; } equipo(msg); window.scrollTo(0, y); }
  function preparar(fallas) {
    corriendo = true; if (location.hash === '#equipo') equipo('Leyendo fuentes de los dos países. Puedes dejar esta pantalla abierta.');
    api('/revision/preparar', {}).then(function (r) { return api('/revision').then(function (d) { R = d; if (!r.listo && !r.ocupado && fallas < 9) return preparar(r.bien === false ? fallas + 1 : fallas); corriendo = false; if (r.listo && !D.tablero) { T = d.tablero; prueba = true; } if (location.hash === '#equipo') equipo(r.listo ? 'Tablero listo para revisar.' : r.ocupado ? 'Otra lectura está en curso. Vuelve en unos minutos.' : 'Varias fuentes no respondieron. Intenta más tarde.'); }); })
      .catch(function (e) { corriendo = false; if (location.hash === '#equipo') equipo(e.message); });
  }
  // ---- Navegación y acciones ----
  function ir(h) { if (location.hash === '#' + h) pintar(); else location.hash = h; }
  function pintar() {
    var h = location.hash.slice(1), x = h.split('/'); if (h === 'equipo') return equipo(); if (h === 'fuentes') return fuentes(); if (!T || !h) return inicio();
    if (x[0] === 'tablero') return tablero(); if (x[0] === 'senal') return senal(x[1]); if (x[0] === 'piezas') return piezas();
    if (elegidas().length < 2) return ir('piezas'); if (x[0] === 'p') return pregunta(Number(x[1]) - 1); if (x[0] === 'idea') return idea(); if (M.idea.trim().length < 20) return ir('idea'); if (x[0] === 'mirada') return verMirada(); if (x[0] === 'compartir') return compartir(); inicio();
  }
  raiz.addEventListener('change', function (e) {
    var t = e.target; mirada = null; opinion = null;
    if (t.dataset.pieza) { M.piezas = M.piezas.filter(function (x) { return x !== t.dataset.pieza; }); if (t.checked) M.piezas.push(t.dataset.pieza); M.piezas = elegidas().map(function (p) { return p.id; }).slice(0, 9); guardar(); }
    if (t.name === 'cfQ') { $('cfYo').hidden = t.value !== '_yo'; if (t.value === '_yo') $('cfT').focus(); }
  });
  raiz.addEventListener('input', function (e) { if (e.target.id === 'cfI') { M.idea = e.target.value; mirada = null; opinion = null; guardar(); } if (e.target.id === 'cfF') { M.firma = e.target.value; guardar(); } });
  raiz.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.partir) { if (M.senal !== d.partir || M.tablero !== T.id) { M.senal = d.partir; if (M.tablero !== T.id) { M.piezas = []; M.tablero = T.id; } } guardar(); return ir('piezas'); }
    if (d.resp) { var q = D.preguntas[+d.resp], s = raiz.querySelector('input[name=cfQ]:checked'), v = s ? s.value : ''; if (v === '_yo') v = $('cfT').value.trim(); if (!v) return decir('Escribe algo o elige «Todavía no lo sé».'); M.r[q.id] = v; mirada = null; opinion = null; guardar(); return ir(+d.resp + 1 < D.preguntas.length ? 'p/' + (+d.resp + 2) : 'idea'); }
    if (d.sentido) { var m = $('cfM'); b.disabled = true; return api('/revision/pieza', { tablero: R.tablero.id, rev: R.tablero.rev, pieza: d.de, sentido: d.sentido, motivo: m ? m.value : '' }).then(function (t) { usarRevision(t); }).catch(function (x) { b.disabled = false; decir(x.message); $('cfE').scrollIntoView({ block: 'center' }); }); }
    if (d.permiso) return api('/revision/permiso', { n: +d.permiso, enviado: $('cfD' + d.permiso).value, respuesta: $('cfR' + d.permiso).value }).then(function (x) { R.anotados = x.anotados; b.textContent = 'Guardado'; return api('/leer').then(function (l) { D.bases = l.bases; }); }).catch(function (x) { decir(x.message); $('cfE').scrollIntoView({ block: 'center' }); });
    if (d.ir === 'piezas-ok') return elegidas().length < 2 ? decir('Elige al menos dos piezas para seguir.') : ir('p/1');
    if (d.ir === 'idea-ok') return M.idea.trim().length < 20 ? decir('Escribe tu idea con un poco más de detalle.') : ir('mirada');
    if (d.ir === 'ia') { b.disabled = true; b.textContent = 'La IA está leyendo…'; return api('/mirada/ia', cuerpo()).then(function (x) { opinion = x; var c = $('cfIA'); if (c) c.innerHTML = verOpinion(); }).catch(function (x) { var c = $('cfIA'); if (c) c.innerHTML = '<p class="cf-aviso" role="status">' + esc(x.message) + '</p>'; }); }
    if (d.ir === 'nueva') { M = { tablero: T.id, senal: '', piezas: [], r: {}, idea: '', firma: M.firma }; mirada = opinion = null; guardar(); return ir('tablero'); }
    if (d.ir === 'enviar') { var t = texto(), copiar = function () { return navigator.clipboard.writeText(t).then(function () { decir('Copiada. Pégala donde quieras.'); }, function () { decir('Tu navegador no dejó copiarla.'); }); }; return navigator.share ? navigator.share({ text: t }).catch(function (x) { if (x.name !== 'AbortError') copiar(); }) : copiar(); }
    if (d.ir === 'preparar') return preparar(0);
    if (d.ir === 'aprobar') { b.disabled = true; return api('/revision/aprobar', { tablero: R.tablero.id, rev: R.tablero.rev }).then(function (x) { usarRevision(x, x.estado === 'publicado' ? 'Aprobado por las dos personas. Ya está publicado dentro de Céfiro.' : 'Listo. Falta que lo apruebe la otra persona.'); }).catch(function (x) { b.disabled = false; decir(x.message); }); }
  });
  window.addEventListener('hashchange', pintar);
  abrir(); raiz.innerHTML = '<p role="status">Cargando…</p>';
  api('/leer').then(function (d) {
    D = d; T = d.tablero; var eq = usuario() && usuario().role === 'admin';
    // El equipo puede recorrer el tablero antes de aprobarlo.
    return !T && eq ? api('/revision').then(function (r) { R = r; if (r.tablero && r.tablero.estado === 'por_aprobar') { T = r.tablero; prueba = true; } }, function () {}) : null;
  }).then(pintar).catch(function (e) { raiz.innerHTML = '<h1>Céfiro</h1><p class="cf-aviso">' + esc(e.message) + '</p>'; });
})();

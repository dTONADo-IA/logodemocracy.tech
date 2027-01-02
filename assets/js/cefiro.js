/* Céfiro · ¿Qué hay detrás de la guerra? La persona dice qué conflicto quiere entender, elige cómo mirarlo y arma su rompecabezas con piezas que tienen fuente.
   Las preguntas vienen del servidor (services/cefiro/maneras.js). La IA reparte los textos; qué pieza importa, cómo se une y qué significa lo decide la persona.
   Lo que escribe queda solo en su equipo: se guarda solo y no viaja salvo al reconocer el conflicto y al pedir la mirada final. */
(function () {
  'use strict';
  var raiz = document.getElementById('cefiro'), D = null, INV = null, CIF = null, CLAVE = 'ld-cefiro', mirada = null, opinion = null, buscando = '', fallo = '', MAX = 12;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var $ = function (id) { return document.getElementById(id); }, plano = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  // El idioma de la página lo lleva i18n.js, que también se lo dice al servidor en cada pedido: la IA responde en ese idioma.
  var lengua = function () { return (window.LDI18N && LDI18N.current()) || 'es'; }, T = function (s) { return window.LDI18N ? LDI18N.t(s) : s; }, regional = function () { return lengua() === 'es' ? 'es-CL' : lengua(); };
  var ORIENTE = /[\u3040-\u30ff\u4e00-\u9fff]/, poco = function (s, n) { s = String(s || '').trim(); return s.length < (ORIENTE.test(s) ? Math.ceil(n / 2) : n); };
  var fecha = function (f) { if (!f) return ''; var s = String(f); return new Date(s.length === 10 ? s + 'T12:00:00' : s).toLocaleDateString(regional(), { day: 'numeric', month: 'long', year: 'numeric' }); };
  var fechaDe = function (p) { return !p.fecha ? '' : p.anio ? p.fecha.slice(0, 4) : p.mes ? new Date(p.fecha + 'T12:00:00').toLocaleDateString(regional(), { month: 'long', year: 'numeric' }) : fecha(p.fecha); };
  var seguro = function (u) { return /^https?:\/\//.test(u || '') ? u : ''; }, y = function (l) { try { return new Intl.ListFormat(regional(), { type: 'conjunction' }).format(l); } catch (e) { return l.join(', '); } };
  // ---- Lo guardado en este equipo ----
  var NUEVO = function () { return { v: 4, texto: '', c: null, conf: '', r: {}, sel: {}, orden: [], une: {}, imagen: '', idea: '', frase: '', firma: '', inv: null, k: '' }; }, M = NUEVO();
  function abrir() { try { var x = JSON.parse(localStorage.getItem(CLAVE)); if (x && x.v === 4 && Array.isArray(x.orden)) M = Object.assign(M, x); } catch (e) {} }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(M)); } catch (e) {} }
  function admin() { try { return JSON.parse(localStorage.getItem('platform_user')).role === 'admin'; } catch (e) { return false; } }
  function api(u, cuerpo) {
    var t = null; try { t = localStorage.getItem('platform_token'); } catch (e) {}
    var h = t ? { Authorization: 'Bearer ' + t } : {}; if (cuerpo) h['Content-Type'] = 'application/json';
    return fetch('/api/cefiro' + u, { method: cuerpo ? 'POST' : 'GET', headers: h, body: cuerpo ? JSON.stringify(cuerpo) : undefined }).catch(function () { throw new Error('No hay conexión. Revisa tu internet e intenta de nuevo.'); })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || 'No se pudo responder. Intenta de nuevo.'); return d; }); });
  }
  var maneraDe = function (id) { return D.maneras.find(function (m) { return m.id === id; }); }, manera = function () { return maneraDe(M.conf); }, qs = function () { return manera().preguntas; };
  var pais = function (id) { var n = ''; if (lengua() !== 'es') try { n = new Intl.DisplayNames([lengua()], { type: 'region' }).of(id); } catch (e) {} return n && n !== id ? n : D.nombres[id] || id; };
  var clave = function () { return lengua() + ':' + M.conf + ':' + (M.c.id || M.c.busca.en + M.c.partes.join()); }, anios = function (c) { return !c.desde ? '' : !c.hasta ? T('Desde') + ' ' + c.desde : c.desde === c.hasta ? '' + c.desde : c.desde + '–' + c.hasta; };
  var deLista = function (id) { return D.recientes.concat(D.historicos).find(function (c) { return c.id === id; }); };
  // El nombre de la lista es texto nuestro y se traduce; el que propuso la IA ya viene en el idioma de la persona.
  var nom = function (c) { return '<span' + (c.id ? '' : ' data-no-i18n') + '>' + esc(c.nombre) + '</span>'; };
  // ---- Piezas ----
  var fuente = function (p) { return p.clase === 'propia' ? T('Lo escribí yo') : [p.medio, fechaDe(p)].filter(Boolean).join(', '); };
  function deCifras() { return ((CIF && CIF.lista) || []).map(function (d) { return { id: d.id, clase: 'dato', pregunta: d.pregunta, titulo: d.titulo + '. ' + d.lineas.join('. ') + '.', cita: '', medio: d.medio, url: d.url, fecha: d.fecha, mes: d.mes, anio: d.anio, porque: d.mide, paises: M.c.partes }; }); }
  var halladas = function () { return (INV ? INV.piezas : []).concat(deCifras()); }, para = function (q) { var l = halladas().filter(function (p) { return p.pregunta === q; }), r = M.r[q] || {}; (r.ids || []).forEach(function (id) { if (M.sel[id] && !l.some(function (p) { return p.id === id; })) l.unshift(M.sel[id]); }); return l; };
  var elegidas = function () { return M.orden.map(function (id) { return M.sel[id]; }).filter(Boolean); }, conFuente = function () { return elegidas().filter(function (p) { return p.clase !== 'propia'; }).length; };
  var contesto = function (q) { var r = M.r[q.id]; return !!r && !!((r.ids || []).length || r.yo || r.nose); }, color = function (i) { return ' pz-' + i % 8; }, numero = function (id) { return qs().findIndex(function (q) { return q.id === id; }); };
  function fuenteHtml(p) { return p.clase === 'propia' ? '<p class="cf-d">Lo escribí yo</p>' : '<p class="cf-d" data-no-i18n><a href="' + esc(seguro(p.url)) + '" target="_blank" rel="noopener">' + esc(fuente(p)) + '</a></p>'; }
  function pieza(p) { return '<li><p data-no-i18n><b>' + esc(p.titulo) + '</b></p>' + (p.cita && p.cita !== p.titulo ? '<p data-no-i18n>' + esc(p.cita) + '</p>' : '') + fuenteHtml(p) + (p.original ? '<p class="cf-d">Traducción automática</p>' : '') + (p.porque ? '<p class="cf-d">' + esc(p.porque) + '</p>' : '') + '</li>'; }
  // ---- Pantallas ----
  function poner(h, volver) { raiz.innerHTML = (volver ? '<p class="cf-volver"><a href="#' + volver[0] + '">← ' + volver[1] + '</a></p>' : '') + h; window.scrollTo(0, 0); var t = raiz.querySelector('h1'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } }
  var NADA = 'Que algo no aparezca no significa que no exista: solo que no lo encontramos en estas fuentes.';
  function inicio() {
    var sigue = M.c && M.conf && manera() && (M.orden.length || M.inv);
    poner('<span class="cf-num">Céfiro, el viento que anuncia la primavera</span><h1>¿Qué hay detrás de la guerra?</h1><p class="cf-guia">Céfiro es una prótesis cognitiva para quienes buscan la paz. Su objetivo es que puedas ver qué hay detrás de la guerra, con cifras, noticias y estudios de cualquier país, y crear tu propio contenido de paz.</p>' +
      (sigue ? '<div class="cf-sigue"><p>Tienes un rompecabezas a medias:</p><p><b>' + nom(M.c) + '</b></p><a class="cf-b2" href="#mapa">Seguir armándolo</a></div>' : '') +
      '<label for="cfX" class="cf-pide"><b>Explícanos qué conflicto te gustaría entender</b><textarea id="cfX" class="cf-corta" maxlength="400" placeholder="Por ejemplo: la guerra en Sudán, y por qué no termina">' + esc(M.texto) + '</textarea></label><p id="cfE" role="alert" class="cf-nota"></p><div class="cf-acc"><button class="cf-b" type="button" data-ir="entender">Entender este conflicto</button><a class="cf-b2" href="#lista">Muéstrame los principales conflictos</a></div>' +
      '<p class="cf-volver"><a href="#ejemplo">Ver un ejemplo terminado</a></p><p class="cf-volver"><a href="#como">Cómo trabaja y qué no puede hacer</a></p><p class="cf-volver"><a href="#fuentes">De dónde sale la información</a></p>' + (admin() ? '<p class="cf-volver"><a href="#permisos">Anotar permisos (equipo)</a></p>' : ''));
  }
  function lista() {
    var g = function (l) { return '<ul class="cf-lista">' + l.map(function (c) { return '<li><a class="cf-s" href="#conflicto" data-c="' + c.id + '"><p><b>' + esc(c.nombre) + '</b></p><p data-no-i18n>' + esc(anios(c)) + '</p></a></li>'; }).join('') + '</ul>'; };
    poner('<h1 class="cf-t">Los principales conflictos</h1><p class="cf-volver"><a href="#lista" data-salta="cfH">Ir a los históricos</a></p><h2>Los de ahora</h2><p class="cf-nota">Van según cuántas personas murieron en combate en ' + D.anio + ', la última cifra de UCDP. No dice cuál importa más.</p>' + g(D.recientes) + '<h2 id="cfH">Los históricos</h2><p class="cf-nota">Algunos terminaron con un acuerdo, y uno se evitó. Los propuso el equipo.</p>' + g(D.historicos) + '<p>¿No está el que buscas?</p><div class="cf-acc"><a class="cf-b2" href="#">Explicarlo con mis palabras</a></div>', ['', 'Inicio']);
  }
  function conflicto() {
    if (!M.c) return ir(''); var c = M.c;
    poner('<span class="cf-num">' + (c.id ? 'Vas a mirar' : 'Esto entendí. ¿Es este?') + '</span><h1 class="cf-t">' + nom(c) + '</h1><p>' + (anios(c) ? '<span data-no-i18n>' + esc(anios(c)) + '</span>. ' : '') + (c.partes.length ? '<span>Participan:</span> <span data-no-i18n>' + esc(y(c.partes.map(pais))) + '</span>.' : '') + '</p><p class="cf-volver"><a href="#">No es ese: explicarlo de nuevo</a></p><h2>¿Cómo quieres mirarlo?</h2><ul class="cf-man">' + D.maneras.map(function (m, i) { return '<li><a class="cf-mn mn-' + i + '" href="#mapa" data-manera="' + m.id + '"><p><b>' + esc(m.nombre) + '</b></p><p>' + esc(m.frase) + '</p><p class="cf-n">' + m.preguntas.length + ' preguntas</p></a></li>'; }).join('') + '</ul>', c.id ? ['lista', 'Los conflictos'] : ['', 'Inicio']);
  }
  function como() {
    poner('<h1 class="cf-t">Cómo trabaja, y qué no puede hacer</h1><h2>Por qué mirar lo que hay detrás</h2><p>Casi siempre hablamos de la guerra cuando ya empezó. Antes hubo una tierra en disputa, un negocio, un miedo, un acuerdo que no se cumplió. Son cosas que se pueden ver y nombrar. Mientras más personas las reconozcan, más difícil es que alguien decida una guerra sin que nadie pregunte por qué.</p>' +
      '<h2>Qué hace</h2><ol><li>Reconoce el conflicto que quieres entender, y tú confirmas si es ese.</li><li>Busca noticias y estudios en español, en inglés y, si la tenemos, en la prensa de los países que participan. Suma cifras públicas.</li><li>Una IA reparte cada texto en la pregunta que ayuda a responder, y traduce a tu idioma lo que está en otro. Un programa comprueba que la frase exista de verdad en la fuente.</li><li>Tú eliges las piezas, las unes y dices qué ves. El mensaje siempre es tuyo.</li></ol>' +
      '<h2>Qué no puede hacer</h2><ul><li>No predice guerras ni las detiene.</li><li>No prueba que algo sea la causa. Muestra lo que pudo influir, según cada fuente.</li><li>No lo ve todo. Hay países con poca prensa libre y hechos que nadie registró.</li><li>La IA puede ordenar o traducir mal una noticia. Por eso cada pieza lleva su enlace: ábrelo antes de compartir.</li></ul><div class="cf-acc"><a class="cf-b" href="#">Empezar</a><a class="cf-b2" href="#fuentes">Ver todas las fuentes</a></div>', ['', 'Inicio']);
  }
  // Rey Filósofo escucha estos pedidos (platform/ciclo.js) y necesita los países, el tema y de qué lado es cada pieza. El servidor de Céfiro no los usa.
  var paraRey = function () { return { paises: M.c.partes, causa: M.c.nombre + '. ' + manera().nombre }; };
  function investigar() {
    var k = clave(); if (buscando === k) return; buscando = k; fallo = ''; INV = CIF = null;
    // Lo que ya se buscó en este equipo no se vuelve a pedir, aunque se recargue la página.
    if (M.inv && M.k === k) { INV = M.inv.a; CIF = M.inv.b; return; }
    var b = Object.assign({ conflicto: M.c, manera: M.conf }, paraRey()), mio = function () { return buscando === k; };
    Promise.all([api('/datos', b).catch(function () { return { lista: [], faltan: ['Las cifras'] }; }), api('/investigar', b)]).then(function (r) { if (!mio()) return; CIF = r[0]; INV = r[1]; if (INV.piezas.length) { M.inv = { a: INV, b: CIF }; M.k = k; guardar(); } }, function (e) { if (mio()) fallo = e.message; }).then(function () { if (mio() && /^#(mapa|q)/.test(location.hash)) pintar(); });
  }
  var titulo = function () { return '<span class="cf-num">' + nom(M.c) + '</span><h1 class="cf-t">' + esc(manera().nombre) + '</h1>'; };
  // El mapa: un espacio por pregunta. Los que no tienen pieza también se ven: son parte de la imagen.
  function mapa() {
    if (!M.c) return ir(''); if (!manera()) return ir('conflicto'); investigar(); var vuelve = ['conflicto', 'Cambiar la manera de mirar'];
    if (fallo) return poner(titulo() + '<p class="cf-aviso">' + esc(fallo) + '</p><div class="cf-acc"><button class="cf-b" type="button" data-ir="otra-vez">Intentar de nuevo</button></div>', vuelve);
    var l = qs(), listo = !!INV, n = halladas().length, hechas = l.filter(contesto).length, sig = l.findIndex(function (q) { return !contesto(q); });
    var tablero = '<ol class="cf-pz">' + l.map(function (q, i) {
      var r = M.r[q.id] || {}, k = (r.ids || []).length + (r.yo ? 1 : 0), h = para(q.id).length, est = !listo ? 'Buscando…' : k ? (k === 1 ? 'Una pieza puesta' : k + ' piezas puestas') : r.nose ? 'Todavía no lo sé' : h ? (h === 1 ? 'Una pieza para mirar' : h + ' piezas para mirar') : 'No encontramos piezas', t = '<p><b>' + esc(q.texto) + '</b></p><p>' + est + '</p>';
      return '<li class="' + (k ? 'puesta' : listo && !h || r.nose ? 'vacia' : '') + color(i) + '">' + (listo ? '<a href="#q/' + (i + 1) + '">' + t + '</a>' : '<div>' + t + '</div>') + '</li>'; }).join('') + '</ol>';
    if (!listo) return poner(titulo() + '<p role="status">Estamos buscando piezas en noticias y estudios de varios países. Demora cerca de un minuto.</p>' + tablero, vuelve);
    if (!n && !M.orden.length) return poner(titulo() + '<p class="cf-aviso">No encontramos noticias ni estudios sobre esto. Prueba a explicarlo de otra forma, o a mirarlo de otra manera.</p><div class="cf-acc"><a class="cf-b" href="#conflicto">Mirarlo de otra manera</a><a class="cf-b2" href="#">Explicarlo de nuevo</a></div>', vuelve);
    poner(titulo() + '<p>' + (!hechas ? 'Encontramos ' + n + ' piezas. Ahora las eliges tú, una pregunta a la vez.' : sig < 0 ? 'Ya pasaste por todas las preguntas. Puedes volver a cualquiera.' : 'Llevas ' + hechas + ' de ' + l.length + ' preguntas.') + '</p><div class="cf-acc">' + (sig >= 0 ? '<a class="cf-b" href="#q/' + (sig + 1) + '">' + (hechas ? 'Seguir' : 'Empezar a armar') + '</a>' : '') + (conFuente() >= 2 ? '<a class="' + (sig < 0 ? 'cf-b' : 'cf-b2') + '" href="#armar">Unir mis piezas</a>' : '') + '</div>' + (sig < 0 && conFuente() < 2 ? '<p class="cf-aviso">Para unirlas necesitas al menos dos piezas con fuente. Vuelve a una pregunta y elige otra.</p>' : '') + tablero +
      (INV.avisos.length || CIF.faltan.length ? '<h2>Lo que falta en esta búsqueda</h2><ul class="cf-av">' + INV.avisos.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + (CIF.faltan.length ? '<li>No respondieron: ' + esc(CIF.faltan.join(', ')) + '.</li>' : '') + '</ul>' : '') + '<p class="cf-nota">' + NADA + ' Buscado el ' + fecha(INV.hecha) + '.</p>', vuelve);
  }
  function pregunta(i) {
    var l = M.c && manera() ? qs() : [], q = l[i]; if (!q) return ir('mapa'); investigar(); if (!INV) return ir('mapa'); var ps = para(q.id), r = M.r[q.id] || {}, ids = r.ids || [];
    var op = function (p) { return '<li><label><input type="checkbox" name="cfP" value="' + esc(p.id) + '"' + (ids.indexOf(p.id) >= 0 ? ' checked' : '') + '><span><b' + (p.clase === 'dato' ? '' : ' data-no-i18n') + '>' + esc(p.titulo) + '</b>' + (p.cita && p.cita !== p.titulo ? '<span class="cf-c" data-no-i18n>' + esc(p.cita) + '</span>' : '') + '</span></label>' + fuenteHtml(p) + '<p class="cf-d">' + esc(p.porque) + (p.original ? ' <span>Traducción automática.</span>' : '') + '</p></li>'; }, ver = ps.slice(0, 4), mas = ps.slice(4), n = (INV.cuantas || {})[q.id];
    poner('<span class="cf-num cf-marca' + color(i) + '">Pregunta ' + (i + 1) + ' de ' + l.length + '</span><h1 class="cf-t">' + esc(q.texto) + '</h1><p>' + esc(q.mira) + '</p>' + (ps.length ? (n === 1 ? '<p class="cf-nota">Lo cuenta una sola fuente: tómalo con cuidado.</p>' : '') + '<fieldset class="cf-alt"><legend>Elige una o varias piezas</legend><ul>' + ver.map(op).join('') + '</ul>' + (mas.length ? '<details' + (mas.some(function (p) { return ids.indexOf(p.id) >= 0; }) ? ' open' : '') + '><summary>Ver ' + mas.length + ' más</summary><ul>' + mas.map(op).join('') + '</ul></details>' : '') + '</fieldset>' : '<p class="cf-aviso">' + esc(q.nada) + '</p>') +
      '<label for="cfYo" class="cf-pide"><b>Con tus palabras</b> Es opcional.<textarea id="cfYo" class="cf-corta" maxlength="500">' + esc(r.yo) + '</textarea></label><label class="cf-nose"><input type="checkbox" id="cfNo"' + (r.nose ? ' checked' : '') + '><span>Todavía no lo sé</span></label><p id="cfE" role="alert" class="cf-nota"></p><div class="cf-acc"><button class="cf-b" type="button" data-resp="' + i + '">' + (i + 1 < l.length ? 'Siguiente pregunta' : 'Ver mi rompecabezas') + '</button></div>', i ? ['q/' + i, 'Pregunta anterior'] : ['mapa', 'El rompecabezas']);
  }
  // Guarda la respuesta de una pregunta. El orden que la persona ya eligió se respeta: lo nuevo va al final.
  function responde(i) {
    var q = qs()[i], ids = [].slice.call(raiz.querySelectorAll('input[name=cfP]:checked')).map(function (x) { return x.value; }), yo = $('cfYo').value.trim(), nose = $('cfNo').checked, ps = para(q.id), antes = (M.r[q.id] || {}).ids || [], mia = 'yo-' + q.id;
    if (!ids.length && !yo && !nose) return decir('Elige una pieza, escríbelo con tus palabras o marca «Todavía no lo sé».'), false;
    var otras = M.orden.filter(function (x) { return antes.indexOf(x) < 0 && x !== mia; }).length; if (otras + ids.length + (yo ? 1 : 0) > MAX) return decir('Con doce piezas es suficiente. Quita una para sumar otra.'), false;
    var quedan = ids.concat(yo ? [mia] : []); M.orden = M.orden.filter(function (x) { return antes.indexOf(x) < 0 && x !== mia || quedan.indexOf(x) >= 0; }); antes.concat(mia).forEach(function (x) { if (quedan.indexOf(x) < 0) delete M.sel[x]; });
    ids.forEach(function (x) { M.sel[x] = ps.find(function (p) { return p.id === x; }); }); if (yo) M.sel[mia] = { id: mia, clase: 'propia', pregunta: q.id, titulo: yo, cita: '', medio: '', fecha: '', paises: [] }; quedan.forEach(function (x) { if (M.orden.indexOf(x) < 0) M.orden.push(x); });
    M.r[q.id] = { ids: ids, yo: yo, nose: nose && !quedan.length }; cambio(); return true;
  }
  function union(id) { return D.uniones.find(function (u) { return u[0] === M.une[id]; }); }
  function armar() {
    var l = elegidas(); if (!M.c || !manera() || conFuente() < 2) return ir('mapa');
    poner('<h1 class="cf-t">Une tus piezas</h1><p>Ponlas en el orden que cuente mejor la historia, y di cómo se une cada una con la anterior.</p><ol class="cf-hilo">' + l.map(function (p, i) { var u = union(p.id), n = numero(p.pregunta);
      return (i ? '<li class="cf-une"><label for="cfU' + i + '">¿Cómo se une?</label><select id="cfU' + i + '" data-une="' + esc(p.id) + '"><option value="">Elige una unión</option>' + D.uniones.map(function (x) { return '<option value="' + x[0] + '"' + (u && u[0] === x[0] ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select><p class="cf-d">' + esc(u ? u[2] : '') + '</p></li>' : '') + '<li class="cf-pieza' + color(n) + '"><p class="cf-d">' + esc(qs()[n].texto) + '</p><p data-no-i18n><b>' + esc(p.titulo) + '</b></p>' + fuenteHtml(p) + '<div class="cf-mv"><button type="button" class="cf-b2" data-sube="' + i + '"' + (i ? '' : ' disabled') + '>Subir</button><button type="button" class="cf-b2" data-baja="' + i + '"' + (i < l.length - 1 ? '' : ' disabled') + '>Bajar</button></div></li>'; }).join('') + '</ol>' +
      '<label for="cfM" class="cf-pide"><b>' + esc(manera().imagen) + '</b> Mira tus piezas juntas y dilo con tus palabras. «Pudo influir» suele ser más justo que «fue por esto».<textarea id="cfM" class="cf-corta" maxlength="600">' + esc(M.imagen) + '</textarea></label><p id="cfE" role="alert" class="cf-nota"></p><div class="cf-acc"><button class="cf-b" type="button" data-ir="armar-ok">Crear mi mensaje de paz</button></div>', ['mapa', 'El rompecabezas']);
  }
  function idea() {
    poner('<h1 class="cf-t">Tu mensaje de paz</h1>' + (M.imagen ? '<p>Esto viste en tus piezas:</p><p class="cf-idea" data-no-i18n dir="auto">' + esc(M.imagen) + '</p>' : '') + '<p>¿Qué le dirías a alguien para que se entienda mejor esta guerra, y qué ayudaría a la paz?</p><label for="cfI"><b>Tu mensaje</b></label><textarea id="cfI" maxlength="1500">' + esc(M.idea) + '</textarea><p class="cf-nota">Se guarda solo en este equipo.</p><p id="cfE" role="alert" class="cf-nota"></p><div class="cf-acc"><button class="cf-b" type="button" data-ir="idea-ok">Ver la mirada de Céfiro</button></div>', ['armar', 'Mis piezas']);
  }
  var cuerpo = function () { return Object.assign(paraRey(), { conflicto: M.c, manera: M.conf, imagen: M.imagen, idea: M.idea, piezas: elegidas().map(function (p, i) { return { titulo: p.titulo, cita: p.cita, medio: p.medio, fecha: p.fecha, clase: p.clase, pregunta: p.pregunta, sentido: p.sentido, paises: p.paises, une: i ? M.une[p.id] || '' : '' }; }) }); }, verOpinion = function () { return '<h2>Opina la IA</h2><p data-no-i18n dir="auto">' + esc(opinion.observacion) + '</p><p data-no-i18n dir="auto"><b>' + esc(opinion.pregunta) + '</b></p><p class="cf-nota">Lo escribió una IA y puede equivocarse. Solo leyó tus piezas y lo que escribiste.</p>'; };
  function verMirada() {
    if (!mirada) { poner('<h1 class="cf-t">La mirada de Céfiro</h1><p role="status">Revisando tu mensaje…</p>'); return api('/mirada', cuerpo()).then(function (d) { mirada = d.avisos; if (location.hash === '#mirada') verMirada(); }).catch(function (e) { if (location.hash === '#mirada') poner('<h1 class="cf-t">La mirada de Céfiro</h1><p class="cf-aviso">' + esc(e.message) + '</p>', ['idea', 'Mi mensaje']); }); }
    var b = mirada.some(function (x) { return x.bloquea; });
    poner('<h1 class="cf-t">La mirada de Céfiro</h1><p>' + (mirada.length ? 'Son avisos, no correcciones. Tú decides si cambias algo.' : 'Las reglas no encontraron nada que avisar.') + '</p>' + (mirada.length ? '<ul class="cf-p">' + mirada.map(function (x) { return '<li>' + esc(x.texto) + '</li>'; }).join('') + '</ul>' : '') + (b ? '' : '<div id="cfIA">' + (opinion ? verOpinion() : '<div class="cf-acc"><button class="cf-b2" type="button" data-ir="ia">Pedir la opinión de la IA</button></div>') + '</div>') + '<div class="cf-acc">' + (b ? '' : '<a class="cf-b" href="#compartir">Mi mensaje está listo</a>') + '<a class="cf-b2" href="#idea">Cambiar mi mensaje</a></div>', ['idea', 'Mi mensaje']);
  }
  var firma = function () { return M.firma.trim() || T('Una persona que busca la paz'); };
  function texto() { return M.idea.trim() + '\n\n' + firma() + ', ' + fecha(new Date().toISOString()) + '\n' + (M.c.id ? T(M.c.nombre) : M.c.nombre) + '. ' + T(manera().nombre) + '\n' + (M.imagen ? M.imagen + '\n' : '') + '\n' + T('En qué me basé:') + '\n' + elegidas().filter(function (p) { return p.clase !== 'propia'; }).map(function (p) { return '• ' + p.titulo + ' (' + fuente(p) + ') ' + seguro(p.url); }).join('\n') + '\n\n' + T('Hecho con Céfiro, de LogoDemocracy.') + ' https://www.logodemocracy.tech'; }
  function primera() { var t = M.idea.trim(), f = (t.match(/^[^]*?(?:[.!?…؟।](?=\s|$)|[。！？])/) || [t])[0]; return f.length <= 180 ? f : f.slice(0, 177).replace(/\s+\S*$/, '') + '…'; }
  function compartir() {
    if (!mirada || mirada.some(function (x) { return x.bloquea; })) return ir('mirada'); if (!M.frase) M.frase = primera();
    poner('<h1 class="cf-t">Tu contenido de paz</h1><label for="cfFr"><b>La frase de tu imagen</b></label><textarea id="cfFr" class="cf-corta" maxlength="180">' + esc(M.frase) + '</textarea><label for="cfF"><b>¿Cómo quieres firmar?</b> Es opcional.</label><input id="cfF" type="text" maxlength="40" autocomplete="off" value="' + esc(M.firma) + '"><canvas id="cfC" class="cf-img" width="1080" height="1350" role="img" aria-label="Imagen con tu frase y tus fuentes"></canvas><div class="cf-acc"><button class="cf-b" type="button" data-ir="imagen">Compartir la imagen</button><button class="cf-b2" type="button" data-ir="enviar">Compartir el texto con sus fuentes</button></div><p id="cfE" role="status" class="cf-nota">Nada se publica solo. Tú eliges dónde y con quién.</p><h2>Tu mensaje completo</h2><p class="cf-idea" data-no-i18n dir="auto">' + esc(M.idea) + '</p><h2>' + esc(manera().imagen) + '</h2><p data-no-i18n dir="auto">' + esc(M.imagen) + '</p><h2>Tus piezas</h2>' + hilo(elegidas(), function (p) { return M.une[p.id]; }) + '<div class="cf-acc"><button class="cf-b2" type="button" data-ir="otra">Mirarlo de otra manera</button><button class="cf-b2" type="button" data-ir="nueva">Entender otro conflicto</button></div>', ['mirada', 'La mirada de Céfiro']);
    dibujar();
  }
  // La imagen se dibuja en el equipo de la persona. El texto se achica hasta caber: nunca se corta.
  function dibujar() {
    var c = $('cfC'); if (!c) return; var g = c.getContext('2d'), W = 1080, H = 1350, X = 84, TI = '"Bricolage Grotesque",system-ui,sans-serif', UI = '"Instrument Sans",system-ui,sans-serif', alta = /[\u0600-\u06ff\u0900-\u097f\u3040-\u30ff\u4e00-\u9fff]/.test(M.frase) ? 1.35 : 1.12;
    // El árabe se escribe desde la derecha. El chino y el japonés no separan con espacios: se corta entre palabras con el segmentador del navegador.
    var poner1 = function (t, x, y) { var der = /^[^\p{L}]*[\u0590-\u08ff]/u.test(t); g.direction = der ? 'rtl' : 'ltr'; g.textAlign = der ? 'right' : 'left'; g.fillText(t, der ? W - x : x, y); };
    var trozos = function (t) { if (!ORIENTE.test(t)) return String(t).split(/(?<=\s)(?=\S)/); try { return Array.from(new Intl.Segmenter(lengua(), { granularity: 'word' }).segment(t), function (s) { return s.segment; }).reduce(function (a, s) { if (a.length && /^[\p{P}\s]+$/u.test(s)) a[a.length - 1] += s; else a.push(s); return a; }, []); } catch (e) { return Array.from(t); } };
    var renglones = function (t, f, w) { g.font = f; var out = [], a = ''; trozos(String(t).replace(/\s+/g, ' ').trim()).forEach(function (p) { if (a && g.measureText((a + p).trim()).width > w) { out.push(a.trim()); a = p; } else a += p; }); if (a.trim()) out.push(a.trim()); return out; };
    g.fillStyle = '#bfe3f5'; g.fillRect(0, 0, W, H); g.fillStyle = '#15161b'; g.textBaseline = 'alphabetic';
    var yy = 128; renglones(M.c.id ? T(M.c.nombre) : M.c.nombre, '600 38px ' + UI, W - X * 2).slice(0, 2).forEach(function (l) { poner1(l, X, yy); yy += 50; }); g.fillRect(X, yy - 10, W - X * 2, 6);
    var t = 100, l, alto = 700; do { t -= 4; l = renglones(M.frase, '800 ' + t + 'px ' + TI, W - X * 2); } while (t > 40 && (l.length * t * alta > alto || l.some(function (r) { return g.measureText(r).width > W - X * 2; }))); yy += 40 + t; g.font = '800 ' + t + 'px ' + TI; l.forEach(function (r) { poner1(r, X, yy); yy += t * alta; });
    g.font = '600 36px ' + UI; poner1(firma(), X, 1090); var m = elegidas().map(function (p) { return p.medio; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }); g.fillStyle = '#3a3d47'; renglones(T('Fuentes:') + ' ' + m.slice(0, 5).join(', ') + (m.length > 5 ? ' +' + (m.length - 5) : ''), '400 29px ' + UI, W - X * 2).slice(0, 3).forEach(function (r, i) { poner1(r, X, 1142 + i * 38); });
    g.fillStyle = '#15161b'; g.fillRect(0, H - 76, W, 76); g.fillStyle = '#fff'; g.font = '600 32px ' + UI; g.direction = 'ltr'; g.textAlign = 'left'; g.fillText('Céfiro · LogoDemocracy', X, H - 27); var s = 'logodemocracy.tech'; g.fillText(s, W - X - g.measureText(s).width, H - 27);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(dibujar);
  function hilo(l, uniones) { return '<ul class="cf-p">' + l.map(function (p, i) { var u = i && D.uniones.find(function (x) { return x[0] === uniones(p); }); return (u ? '<li class="cf-nexo"><b>' + esc(u[1]) + '</b></li>' : '') + pieza(p); }).join('') + '</ul>'; }
  function ejemplo() {
    var e = D.ejemplo, m = maneraDe(e.manera), sin = m.preguntas.filter(function (q) { return !e.piezas.some(function (p) { return p.pregunta === q.id; }); });
    poner('<span class="cf-num">Un ejemplo terminado, hecho por el equipo</span><h1 class="cf-t">' + esc(e.titulo) + '</h1><p>Se miró con la pregunta «' + esc(m.nombre) + '». Así puede quedar el tuyo.</p><h2>El mensaje</h2><p class="cf-idea">' + esc(e.idea) + '</p><h2>' + esc(m.imagen) + '</h2><p>' + esc(e.imagen) + '</p><h2>Las piezas, unidas</h2>' + hilo(e.piezas, function (p) { return p.une; }) + '<h2>Los espacios sin pieza</h2><p>También se muestran: decir lo que falta es parte del trabajo.</p><ul>' + sin.map(function (q) { return '<li>' + esc(q.texto) + '</li>'; }).join('') + '</ul><div class="cf-acc"><a class="cf-b" href="#">Hacer el mío</a></div>', ['', 'Inicio']);
  }
  function fuentes() {
    var g = [['uso', 'Las que Céfiro consulta hoy'], ['lista', 'Las que se pueden usar y vienen después'], ['espera', 'Las que necesitan permiso o una clave']];
    var est = function (b) { var q = b.estado === 'clave' ? 'la clave' : 'permiso'; return b.estado === 'permiso' || b.estado === 'clave' ? '<p class="cf-d">' + (b.respuesta ? 'Nos respondieron: ' + esc(b.respuesta) : b.enviado ? 'Pedimos ' + q + ' el ' + fecha(b.enviado) + ' y esperamos respuesta.' : 'Todavía no pedimos ' + q + '.') + '</p>' : ''; };
    poner('<h1 class="cf-t">De dónde sale la información</h1><p>Aquí están las fuentes que usamos, las que vienen y las que todavía no podemos usar.</p>' + g.map(function (x) { var l = D.bases.filter(function (b) { return x[0] === 'espera' ? b.estado === 'permiso' || b.estado === 'clave' : b.estado === x[0]; }); return '<h2>' + x[1] + ' (' + l.length + ')</h2><ul class="cf-p">' + l.map(function (b) { return '<li><b>' + (b.url ? '<a href="' + esc(seguro(b.url)) + '" target="_blank" rel="noopener">' + esc(b.nombre) + '</a>' : esc(b.nombre)) + '</b><p>' + esc(b.aporta) + '.</p>' + (b.nota ? '<p class="cf-d">' + esc(b.nota) + '</p>' : '') + est(b) + '</li>'; }).join('') + '</ul>'; }).join('') + '<p class="cf-nota">' + NADA + '</p>', ['', 'Inicio']);
  }
  var R = null;
  function permisos() {
    if (!R) { poner('<h1 class="cf-t">Permisos</h1><p role="status">Cargando…</p>'); return api('/permisos').then(function (d) { R = d; if (location.hash === '#permisos') permisos(); }).catch(function (e) { poner('<h1 class="cf-t">Permisos</h1><p class="cf-aviso">' + esc(e.message) + '</p>', ['', 'Inicio']); }); }
    poner('<h1 class="cf-t">Permisos</h1><p>Anota cuándo mandaste cada correo y qué respondieron. Se ve en la página de fuentes.</p><p id="cfE" role="alert" class="cf-nota"></p>' + R.permisos.map(function (p) { var a = R.anotados[p.n] || {}; return '<details><summary>' + p.n + '. ' + esc(p.bases.join(', ')) + (a.enviado ? ' (enviado)' : '') + '</summary><label>Fecha de envío<input type="date" id="cfD' + p.n + '" value="' + esc(a.enviado) + '"></label><label>Respuesta<input type="text" maxlength="300" id="cfR' + p.n + '" value="' + esc(a.respuesta) + '"></label><div class="cf-acc"><button class="cf-b2" type="button" data-permiso="' + p.n + '">Guardar</button></div></details>'; }).join(''), ['', 'Inicio']);
  }
  // ---- Navegación y acciones ----
  function decir(t) { var e = $('cfE'); if (e) { e.textContent = t; e.scrollIntoView({ block: 'nearest' }); } }
  function ir(h) { if (location.hash === '#' + h) pintar(); else location.hash = h; }
  function cambio() { mirada = null; opinion = null; guardar(); }
  function otraManera() { M.r = {}; M.sel = {}; M.orden = []; M.une = {}; M.imagen = ''; M.idea = ''; M.frase = ''; M.inv = null; M.k = ''; buscando = ''; INV = CIF = null; cambio(); }
  function ponC(c) { if (!M.c || JSON.stringify(M.c) !== JSON.stringify(c)) { M.c = c; M.conf = ''; otraManera(); } }
  var PANTALLAS = { lista: lista, conflicto: conflicto, mapa: mapa, armar: armar, como: como, ejemplo: ejemplo, fuentes: fuentes, permisos: permisos };
  function pintar() {
    var h = location.hash.slice(1), x = h.split('/'); if (PANTALLAS[h]) return PANTALLAS[h](); if (x[0] === 'q') return pregunta(Number(x[1]) - 1); if (!/^(idea|mirada|compartir)$/.test(h)) return inicio();
    if (!M.c || !manera() || conFuente() < 2) return ir('mapa'); if (h === 'idea') return idea(); if (poco(M.idea, 20)) return ir('idea'); return h === 'mirada' ? verMirada() : compartir();
  }
  raiz.addEventListener('change', function (e) {
    var t = e.target; if (t.dataset.une) { M.une[t.dataset.une] = t.value; cambio(); var u = union(t.dataset.une), d = t.parentNode.querySelector('.cf-d'); d.textContent = u ? u[2] : ''; }
    if (t.id === 'cfNo' && t.checked) raiz.querySelectorAll('input[name=cfP]:checked').forEach(function (x) { x.checked = false; }); if (t.name === 'cfP' && t.checked) $('cfNo').checked = false;
  });
  raiz.addEventListener('input', function (e) { var t = e.target; if (t.id === 'cfI') { M.idea = t.value; M.frase = ''; cambio(); } if (t.id === 'cfM') { M.imagen = t.value; cambio(); } if (t.id === 'cfX') { M.texto = t.value; guardar(); } if (t.id === 'cfFr') { M.frase = t.value; guardar(); dibujar(); } if (t.id === 'cfF') { M.firma = t.value; guardar(); dibujar(); } });
  raiz.addEventListener('click', function (e) {
    var a = e.target.closest('[data-c],[data-manera],[data-salta]'); if (a) { if (a.dataset.salta) { e.preventDefault(); return $(a.dataset.salta).scrollIntoView(); } if (a.dataset.c) ponC(deLista(a.dataset.c)); else if (M.conf !== a.dataset.manera) { M.conf = a.dataset.manera; otraManera(); } return; }
    var b = e.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.sube || d.baja) { var l = elegidas().map(function (p) { return p.id; }), i = +(d.sube || d.baja), j = d.sube ? i - 1 : i + 1, z = l[i], yy = window.scrollY; l[i] = l[j]; l[j] = z; M.orden = l; cambio(); armar(); window.scrollTo(0, yy); var f = raiz.querySelector('[data-' + (d.sube ? 'sube' : 'baja') + '="' + j + '"]'); if (f && f.disabled) f = raiz.querySelector('[data-' + (d.sube ? 'baja' : 'sube') + '="' + j + '"]'); return f && f.focus({ preventScroll: true }); }
    if (d.resp) return responde(+d.resp) && ir(+d.resp + 1 < qs().length ? 'q/' + (+d.resp + 2) : 'mapa');
    if (d.ir === 'entender') { var tx = $('cfX').value.trim(); if (poco(tx, 4)) return decir('Escribe qué conflicto quieres entender, o elige uno de la lista.'); b.disabled = true; b.textContent = 'Reconociendo el conflicto…'; decir(''); return api('/entender', { texto: tx }).then(function (r) { ponC(r.conflicto); ir('conflicto'); }).catch(function (x) { b.disabled = false; b.textContent = 'Entender este conflicto'; decir(x.message); }); }
    if (d.ir === 'armar-ok') return poco(M.imagen, 10) ? decir('Dinos primero qué ves en tus piezas.') : ir('idea');
    if (d.permiso) return api('/permisos', { n: +d.permiso, enviado: $('cfD' + d.permiso).value, respuesta: $('cfR' + d.permiso).value }).then(function (x) { R.anotados = x.anotados; b.textContent = 'Guardado'; return api('/inicio').then(function (l) { D.bases = l.bases; }); }).catch(function (x) { decir(x.message); });
    if (d.ir === 'otra-vez') { buscando = ''; return mapa(); }
    if (d.ir === 'idea-ok') return poco(M.idea, 20) ? decir('Escribe tu mensaje con un poco más de detalle.') : ir('mirada');
    if (d.ir === 'ia') { b.disabled = true; b.textContent = 'La IA está leyendo…'; return api('/mirada/ia', cuerpo()).then(function (x) { if (x.aviso) { mirada = [x.aviso]; return location.hash === '#mirada' && verMirada(); } opinion = x; var c = $('cfIA'); if (c) c.innerHTML = verOpinion(); }).catch(function (x) { var c = $('cfIA'); if (c) c.innerHTML = '<p class="cf-aviso" role="status">' + esc(x.message) + '</p>'; }); }
    if (d.ir === 'otra') return ir('conflicto'); if (d.ir === 'nueva') { var fi = M.firma; M = NUEVO(); M.firma = fi; buscando = ''; INV = CIF = null; cambio(); return ir(''); }
    if (d.ir === 'enviar') { var t = texto(), copiar = function () { return navigator.clipboard.writeText(t).then(function () { decir('Copiado. Pégalo donde quieras.'); }, function () { decir('Tu navegador no dejó copiarlo.'); }); }; return navigator.share ? navigator.share({ text: t }).catch(function (x) { if (x.name !== 'AbortError') copiar(); }) : copiar(); }
    if (d.ir === 'imagen') return $('cfC').toBlob(function (bl) { var ar = new File([bl], 'cefiro.png', { type: 'image/png' }), bajar = function () { var l = document.createElement('a'); l.href = URL.createObjectURL(bl); l.download = 'cefiro.png'; l.click(); setTimeout(function () { URL.revokeObjectURL(l.href); }, 5000); decir('Imagen guardada en tus descargas.'); }; if (navigator.canShare && navigator.canShare({ files: [ar] })) navigator.share({ files: [ar] }).catch(function (x) { if (x.name !== 'AbortError') bajar(); }); else bajar(); }, 'image/png');
  });
  window.addEventListener('hashchange', pintar);
  abrir(); raiz.innerHTML = '<p role="status">Cargando…</p>';
  // Si la persona usa otro idioma, se espera a que la página lo sepa: así no se investiga primero en español y después otra vez.
  var otro = function () { var g = null; try { g = localStorage.getItem('ld-lang'); } catch (e) {} return new URLSearchParams(location.search).get('lang') || g || (navigator.languages || [navigator.language || 'es'])[0] || 'es'; };
  var listo = /^es/i.test(otro()) ? Promise.resolve() : new Promise(function (ok) { document.addEventListener('ld:langchange', ok, { once: true }); setTimeout(ok, 3000); });
  document.addEventListener('ld:langchange', function () { buscando = ''; INV = CIF = null; mirada = null; opinion = null; if (D && !/^#permisos/.test(location.hash)) pintar(); });
  Promise.all([api('/inicio'), listo]).then(function (x) { var d = D = x[0]; if (M.c && M.c.id && !deLista(M.c.id)) M = NUEVO(); pintar(); }).catch(function (e) { raiz.innerHTML = '<h1>Céfiro</h1><p class="cf-aviso">' + esc(e.message) + '</p>'; });
})();

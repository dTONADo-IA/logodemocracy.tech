/* =========================================================
   Clío te pasa las piezas; el rompecabezas lo armas tú (función «clio-rapida»)
     #investigar/<inquietud>            el caso, el tipo de puzzle y la mesa: los bordes y las piezas agrupadas por las preguntas del tipo
     #investigar/<inquietud>/~armar     el puzzle de la persona: ordena, une, anota lo que le huele raro, dice qué imagen ve y pide la revisión
     #investigar/<inquietud>/~mapa      la mesa completa, con su puzzle marcado
     #investigar/<inquietud>/~compartir el resultado, con su conclusión y sus fuentes
   No es un chat: lo que manda son las fuentes. Cada pieza dice de qué clase es, quién lo dice, cuándo y por qué se buscó ahí.
   La IA nunca arma el hilo ni entrega la conclusión. Sus observaciones se pueden ignorar.
   Las pautas del oficio están escritas aquí, no las inventa la IA. Los textos que vienen de las fuentes no se traducen.
   ========================================================= */
window.ClioFichas = function (c) {
  'use strict';
  var esc = c.esc, api = c.api, root = c.root, X = window.LDCruces, P = window.ClioPeriodista, Z = window.ClioPuzzles, CLAVE = 'clio-puzzle-1', LIBRE = 'clio-rapida-libre', R = null, vivo = null;
  var CLASE = { oficial: 'Documento oficial', registro: 'Registro público', estudio: 'Universidad o centro de estudios', prensa: 'Prensa', version: 'Versión de una de las partes' };
  // Las preguntas de cada tipo, con sus indicaciones, están en clio-puzzles.js.
  function Pre(k) { return Z.tipo(R.tipo).grupos.filter(function (x) { return x[0] === k; })[0] || ['', '', '', '', '']; }
  // A qué poner atención al construir el hilo. Lo escribimos nosotros, no la IA.
  var OJO_CLASE = { oficial: 'Un documento es una base firme. ¿Dice qué se decidió o solo qué se pidió?', registro: 'Un registro muestra que ya había pasado algo. ¿Es sobre lo mismo?', estudio: 'Úsalo para poner a prueba una explicación, no para culpar a alguien.', prensa: 'Si en la mesa hay un documento que diga lo mismo, prefiere el documento.', version: 'Preséntala como lo que dice una parte, no como un hecho.' };
  var UNE = [['despues', 'Después'], ['ala', 'Al mismo tiempo'], ['pero', 'Pero'], ['poreso', 'Por eso']];
  var PUBLICO = [['familia', 'A mi familia'], ['vecinos', 'A mis vecinos'], ['periodista', 'A un periodista'], ['redes', 'En mis redes']];
  var LEER = {
    oficial: ['Cómo leer un documento oficial', 'Mira tres cosas: la fecha, quién lo firma y qué recomienda o decide. Lo tercero te dice a quién preguntarle después.'],
    registro: ['Cómo leer un registro', 'Un registro dice que algo quedó anotado, no por qué pasó. Fíjate en la fecha, en los nombres y en el motivo escrito. Lo que no está anotado también puede haber ocurrido.'],
    estudio: ['Cómo leer un estudio', 'Busca qué midieron, dónde y cuándo. Un estudio explica el problema en general: no resuelve por sí solo tu caso.'],
    prensa: ['Cómo leer una noticia', 'Pregúntate de dónde lo sacó: ¿un documento, una persona con nombre o «fuentes»? Mientras más cerca del documento, mejor.'],
    version: ['Cómo leer una versión', 'Quien responde tiene un interés, y eso no significa que mienta. Separa lo que se puede medir de lo que solo es una opinión.'] };

  /* ---------- estado ---------- */
  function limpia(q) { return String(q || '').replace(/\s+/g, ' ').trim().slice(0, 300); }
  function partes(a) { var m = String(a || '').match(/^([\s\S]*?)\/~([a-z]+)$/); return m ? { q: limpia(m[1]), p: m[2] } : { q: limpia(a), p: '' }; }
  function ruta(p) { return '#investigar/' + encodeURIComponent(R.q) + (p ? '/~' + p : ''); }
  function enRuta(p) { try { return R && decodeURIComponent(location.hash) === decodeURIComponent(ruta(p)); } catch (e) { return false; } }
  function guardar() { try { sessionStorage.setItem(CLAVE, JSON.stringify(R, function (k, v) { return k === 'p' || k === 'texto' && this.url && this.medio ? undefined : v; })); } catch (e) {} }
  function traer(q) {
    if (R && R.q === q) return true; try { R = JSON.parse(sessionStorage.getItem(CLAVE)); } catch (e) { R = null; }
    if (!R || R.q !== q) { R = null; return false; }
    vivo = null; if (R.E && !R.E.fin) R.E = null;   // una investigación a medias no se puede retomar: se parte de nuevo desde el caso
    if (R.E) R.E.pedidos = R.E.pedidos.filter(function (p) { return p.estado !== 'espera'; });
    return true;
  }
  function libre(q) { if (c.token()) return true; try { var u = localStorage.getItem(LIBRE); return !u || u === q; } catch (e) { return true; } }
  function usarLibre() { if (!c.token()) try { localStorage.setItem(LIBRE, R.q); } catch (e) {} }

  /* ---------- 1. qué entendió ---------- */
  function ver(a) {
    var u = partes(a), q = u.q; if (q.length < 5) return c.go('#');
    if (!LDModulos.activo('clio-rapida') || c.pais.actual() !== LDPaises.BASE) return location.replace('#tema/' + encodeURIComponent(q));
    if (!libre(q)) return pedirCuenta(q);
    if (!traer(q)) { R = { q: q, casos: null, caso: null, tipo: '', ley: null, leyes: null, E: null, ab: {}, sosp: {}, mas: {}, hilo: [], veo: '', publico: 'familia', obs: null, vistas: {}, formato: 'breve' }; vivo = null; }
    if (u.p === 'mapa' && R.E) return pintarMapa();
    if (u.p === 'armar' && R.E) return pintarHilo();
    if (u.p === 'compartir' && R.E && R.hilo.length > 1 && R.veo.length > 9) return compartir();
    if (u.p) return location.replace(ruta());
    if (R.caso) return !R.tipo ? pintarTipos() : R.tipo === 'ley' && !R.ley ? pintarLeyes() : pintar();
    pintarCasos(); if (!R.casos) buscarCasos();
  }
  function pedirCuenta(q) {
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Ya hiciste tu primera investigación</h1><div class="ca-read-q" data-no-i18n>' + esc(q) + '</div>' +
      '<p class="ca-lead">Para empezar otra, inicia sesión. Es gratis, y con tu clave de Groq tienes tu propio crédito.</p><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-act="login">Iniciar sesión</button></div></div>';
  }
  function cabeza() { return '<p class="pe-quien"><b>Clío te pasa las piezas. El rompecabezas lo armas tú.</b> <span>Usa inteligencia artificial.</span></p>'; }
  function buscarCasos() {
    var mia = R; usarLibre();
    api('/periodista/buscar', { method: 'POST', body: { tipo: 'prensa', pregunta: R.q } }).then(function (r) {
      return ClioMesa.casos({ api: api, pregunta: mia.q, noticias: r.docs.map(function (d) { return { titulo: d.titulo, medio: d.medio, fecha: d.fecha, url: d.url }; }) }).then(function (l) {
        // Primero el caso con más noticias. Uno con una sola noticia queda al final.
        return l.sort(function (a, b) { return b.n - a.n; });
      });
    }).then(function (l) { mia.casos = l; }, function (e) { mia.casos = []; mia.error = LDEspera.texto(e); }).then(function () { if (R !== mia) return; guardar(); if (enRuta() && !R.caso) pintarCasos(); });
  }
  function pintarCasos() {
    var l = R.casos;
    root.innerHTML = '<div class="ca pe"><a class="ca-back" href="#">← Clío</a>' + cabeza() + '<h1>Entiendo que te preocupa esto</h1><div class="ca-read-q" data-no-i18n>' + esc(R.q) + '</div>' +
      (!l ? '<div aria-live="polite">' + LDEspera.html('buscar', 'Buscando de qué caso se habla…', 'Mientras tanto, te cuento cómo voy a trabajar.') + '</div>' +
        '<ol class="pe-metodo"><li><b>Eliges cómo investigar.</b> <span>Cada tipo de puzzle mira fuentes distintas.</span></li><li><b>Clío pone las piezas en la mesa.</b> <span>Cada una con su idea principal, su frase exacta y su fuente. También las que parecen no tener que ver.</span></li><li><b>Tú armas.</b> <span>Eliges, unes y sospechas. Para eso eres mejor que una máquina.</span></li><li><b>Clío mira si calzan.</b> <span>Te avisa si una fecha no cuadra, si forzaste una pieza o si queda un hueco.</span></li></ol>'
        : (R.error ? '<div class="ca-note ca-note--warn"><p>' + esc(R.error) + '</p></div>' : '') +
          (l.length ? '<p class="ca-lead">¿Hablamos de uno de estos casos? Con un caso concreto llego más lejos.</p><div class="cr-temas cr-an cr-casos">' + l.map(function (x, k) { return '<button class="clio-btn" type="button" data-pe-caso="' + k + '"><span><b data-no-i18n>' + esc(x.nombre) + '</b><span class="cr-frase"><span>Noticias: ' + x.n + '</span>' + (x.nueva ? ' · <span>Última:</span> <span data-no-i18n>' + c.fecha(x.nueva.fecha) + ', ' + esc(x.nueva.medio) + '</span>' : '') + '</span></span></button>'; }).join('') + '</div>'
            : '<p class="ca-lead">No encontré un caso que se repita en la prensa. Dime uno, o investigo el tema en general.</p>') +
          '<form id="peCasoF"><label class="ca-lab" for="peCaso">Es otro caso</label><input type="text" id="peCaso" minlength="8" maxlength="90" required placeholder="' + esc(window.LDI18N ? LDI18N.t('Con el lugar, la empresa o la fecha') : 'Con el lugar, la empresa o la fecha') + '"><div class="ca-actions"><button class="clio-btn" type="submit">Investigar este caso</button></div></form>' +
          '<div class="cr-temas cr-otras"><button class="clio-btn" type="button" data-pe-caso="general">Investiga el tema en general</button></div>') + '</div>';
  }

  /* ---------- 2. la investigación ---------- */
  function empezar(caso) { R.caso = caso; R.tipo = ''; limpiar(); pintarTipos(); window.scrollTo(0, 0); }
  function limpiar() { R.E = null; vivo = turnoDe = null; R.ley = null; R.leyes = null; R.ab = {}; R.mas = {}; R.sosp = {}; R.hilo = []; R.veo = ''; R.obs = null; R.vistas = {}; R.falla = ''; guardar(); }
  /* ---------- 2. qué tipo de puzzle ---------- */
  function pintarTipos() {
    root.innerHTML = '<div class="ca pe"><button class="ca-back ca-more" type="button" data-pe-a="caso">← Cambiar el caso</button>' + cabeza() + '<h1>¿Cómo quieres investigarlo?</h1><div class="ca-read-q" data-no-i18n>' + esc(R.caso.nombre || R.q) + '</div><p class="ca-lead">Cada tipo de puzzle mira fuentes distintas. El mismo caso puede mostrar otra imagen si lo armas de otra manera.</p><div class="pe-tipos">' +
      Z.sugerir(R.q + ' ' + (R.caso.nombre || '')).map(function (t) { return '<button type="button" data-pe-tipo="' + t.id + '"><b>' + t.nombre + '</b><span>' + t.frase + '</span><small><b>Fuentes:</b> <span>' + t.fuentes + '</span></small></button>'; }).join('') + '</div><p class="ca-help">Todos miran además la prensa chilena y centros de estudios.</p><section class="pe-pronto"><h2>Próximamente</h2><ul>' + Z.LISTA.filter(function (t) { return t.pronto; }).map(function (t) { return '<li><b>' + t.nombre + '</b> <span>' + t.frase + '</span></li>'; }).join('') + '</ul></section></div>';
  }
  // Para la historia de una ley hay que saber cuál: la elige la persona, no la máquina.
  function pintarLeyes() {
    var l = R.leyes;
    root.innerHTML = '<div class="ca pe"><button class="ca-back ca-more" type="button" data-pe-a="tipo">← Cambiar el tipo de puzzle</button>' + cabeza() + '<h1>¿Qué proyecto quieres seguir?</h1><div class="ca-read-q" data-no-i18n>' + esc(R.caso.nombre || R.q) + '</div>' + (!l ? buscandoHtml('Buscando proyectos de ley sobre esto…') :
      (l.length ? '<p class="ca-lead">Estos se parecen a lo que buscas. Elige uno.</p><div class="cr-temas cr-an cr-casos">' + l.map(function (x, k) { return '<button class="clio-btn" type="button" data-pe-ley="' + k + '"><span><b data-no-i18n>' + esc(X.corta(x.titulo, 170)) + '</b><span class="cr-frase"><span>Boletín</span> <span data-no-i18n>' + esc(x.boletin) + ' · ' + c.fecha(x.fecha_ingreso) + '</span></span></span></button>'; }).join('') + '</div>' : '<p class="ca-lead">No encontré proyectos con esas palabras. Prueba con otras o escribe el número de boletín.</p>')) +
      '<form id="peLeyF"><label class="ca-lab" for="peLey">Busca otro, por tema o por boletín</label><div class="pe-pide-l"><input type="text" id="peLey" minlength="3" maxlength="90" required placeholder="7543-12"><button class="clio-btn" type="submit">Buscar</button></div></form></div>';
    if (!l) buscarLeyes(R.caso.nombre || R.q);
  }
  function buscarLeyes(q) { var mia = R; api('/buscar?q=' + encodeURIComponent(q)).then(function (x) { return (x.resultados || []).slice(0, 6); }, function () { return []; }).then(function (l) { if (R !== mia) return; R.leyes = l; guardar(); if (enRuta() && R.tipo === 'ley' && !R.ley) pintarLeyes(); }); }
  var turnoDe = null;   // si la persona cambia de caso, la búsqueda anterior se detiene
  function trabajar() {
    var mia = R, yo = turnoDe = {}, v = vivo = P.investigar({ api: api, puzzle: R.tipo, ley: R.ley, pregunta: R.q, caso: R.caso, hoy: c.hoy, previo: R.E, sanciones: LDModulos.activo('clio-sanciones'), sigue: function () { return R === mia && turnoDe === yo; }, aviso: function (E) { if (R === mia) { R.E = E; refrescar(); } } });
    R.E = v.E;
    v.listo.then(function () { if (R !== mia) return; guardar(); refrescar(); }, function (e) { if (R !== mia || turnoDe !== yo) return; R.E = null; vivo = null; R.falla = LDEspera.texto(e); if (enRuta()) pintar(); });
  }
  function ev(id) { return R.E.eventos.filter(function (e) { return e.id === id; })[0]; }
  function doc(e) { return R.E.docs[e.n] || {}; }
  function cuando(e) { var d = doc(e); return (e.anio ? '<span data-no-i18n>' + e.ini.slice(0, 4) + '</span>' : e.mes ? '<span data-no-i18n>' + e.ini.slice(5, 7) + '/' + e.ini.slice(0, 4) + '</span>' : c.fecha(e.ini)) + (e.publicada && !d.confirmada ? ' <span>(fecha sin confirmar)</span>' : ''); }
  function dicho(e) { return e.que || '«' + X.corta(e.cita, 240) + '»'; }
  function claseDe(e) { return e.tipo === 'version' ? 'version' : doc(e).clase || 'prensa'; }
  function mini(e) { return '<p class="pe-mini"><span data-no-i18n lang="es">«' + esc(X.corta(e.cita, 220)) + '»</span> <a href="' + esc(doc(e).url) + '" target="_blank" rel="noopener" data-no-i18n>' + esc(e.medio) + ', ' + cuando(e) + ' ↗</a></p>'; }

  function enHilo(id) { for (var i = 0; i < R.hilo.length; i++) if (R.hilo[i].id === id) return i + 1; return 0; }
  function botones(e) {
    var l = []; if (e.lobby) l.push(['lobby', 'De qué hablaron']); if (e.pagos && e.pagos.length > 1) l.push(['pagos', 'Ver el detalle']); if (e.reunion && e.silencio) l.push(['silencio', 'Lo que no dice']); l.push(['cita', 'La fuente'], ['cuando', 'La fecha']);
    if (e.distintos && e.distintos.length) l.push(['distintos', 'Quiénes votaron distinto']);
    if (e.tipo === 'version') l.push(['contra', 'Con qué compararla']);
    l.push(['leer', 'Cómo leerla'], ['porque', '¿Por qué aquí?'], ['raro', R.sosp[e.id] ? '✓ Me huele raro' : 'Me huele raro']); return l;
  }
  function ojo(t, v) { return '<p class="pe-ojo"><b>Para armar:</b> <span>' + t + '</span>' + (v ? ' <span data-no-i18n>«' + esc(v) + '»</span>' : '') + '</p>'; }
  function abierto(e, b, g) {
    var d = doc(e), k = claseDe(e), m;
    if (b === 'raro') return '<label class="ca-lab" for="so-' + e.id + '">¿Qué te huele raro?</label><p class="pe-sub">Escríbelo como se lo dirías a un amigo. Clío no te dará la razón ni te la quitará: te dirá cómo comprobarlo.</p><textarea id="so-' + e.id + '" class="pe-sosp" rows="2" maxlength="240">' + esc(R.sosp[e.id] || '') + '</textarea><div class="ca-actions"><button type="button" class="clio-btn" data-pe-sosp="' + e.id + '">Guardar y poner en mi puzzle</button></div>';
    if (b === 'distintos') return '<ul class="ct-hechos">' + e.distintos.map(function (n) { return '<li data-no-i18n>' + esc(n) + '</li>'; }).join('') + '</ul>' + (e.sinNombre ? '<p class="pe-sub"><span>Votos que el registro no dice de quién son:</span> <span data-no-i18n>' + e.sinNombre + '</span></p>' : '') + ojo('Un voto dice qué hizo alguien, no por qué lo hizo.');
    if (b === 'pagos') return '<ul class="ct-hechos">' + e.pagos.map(function (x) { return '<li data-no-i18n>' + esc(x[0]) + ': <b>' + esc(x[1]) + '</b></li>'; }).join('') + '</ul><p class="pe-sub">Fuente: Dirección de Presupuestos, Presupuesto Abierto. Solo incluye al gobierno central.</p>' + ojo('Recibir plata del Estado es legal. Lo que importa es cómo se decidió.');
    if (b === 'silencio') return '<p>El registro de esta reunión no menciona el problema. Eso no prueba que lo hablaran, ni que no lo hablaran.</p>' + (e.quienes ? '<p class="pe-sub"><span>Quiénes fueron:</span> <span data-no-i18n>' + esc(e.quienes) + '</span></p>' : '') + ojo('¿Qué esperabas que dijera, por la fecha y por las personas? Lo que falta también es una pieza.');
    if (b === 'porque') return '<p>' + esc(d.porque || '') + '</p>' + ojo(Pre(g)[4] || Pre('paso')[4]);
    if (b === 'leer') return '<p><b>' + LEER[k][0] + '</b></p><p>' + LEER[k][1] + '</p>' + ojo(OJO_CLASE[k]);
    if (b === 'cita') {
      m = e.cita.match(/presunt[a-z]*|supuest[a-z]*|habrían?|podrían?|preliminar[a-z]*/i);
      return (e.quien ? '<p class="pe-sub"><span>Lo dice o lo hizo:</span> <span data-no-i18n>' + esc(e.quien) + '</span></p>' : '') + '<p class="pe-sub">' + (d.clase === 'registro' ? '' : e.titular ? 'Es el titular. Abre el original para leer el resto.' : d.abierta ? 'Abrí la página: la frase sale de ahí.' : 'No pude abrir la página. El texto me lo entregó el buscador: ábrela antes de compartir.') + '</p><p><a href="' + esc(d.url) + '" target="_blank" rel="noopener">Abrir el original ↗</a></p>' +
        (m ? ojo('La fuente no lo da por seguro. No pierdas esta palabra:', m[0]) : /\d/.test(e.cita.replace(/\b(19|20)\d\d\b|\d{1,2} de [a-z]+|N[°º] ?\d+/gi, '')) ? ojo('Trae un número. Cópialo tal cual y di de cuándo es.') : ojo('Usa solo lo que dice la frase exacta, no lo que imaginas que quiso decir.'));
    }
    if (b === 'cuando') return '<p>' + (e.publicada ? (d.confirmada ? '<span>Esta es la fecha en que se publicó:</span> ' : '<span>El buscador dice esta fecha, y no pude confirmarla en la página:</span> ') : '<span>La fecha está escrita en la frase:</span> ') + cuando(e) + '.</p>' + (!e.publicada && d.fecha && d.fecha !== e.ini ? '<p class="pe-sub"><span>Se publicó el</span> ' + c.fecha(d.fecha) + '.</p>' : '') + ojo(e.publicada ? 'Lo que cuenta pudo pasar antes. Revisa el original si la fecha es importante para tu puzzle.' : 'Ordena tu puzzle por la fecha en que pasó, no por la de la noticia.');
    if (b === 'contra') {
      var o = ['estudio', 'control', 'aviso', 'recibe', 'decide', 'votos'].reduce(function (l, x) { return l.concat(R.E.grupos[x] ? R.E.grupos[x].fichas : []); }, []).map(ev).filter(function (x) { return x && x.n !== e.n; }).slice(0, 3);
      return (o.length ? '<p>Estas piezas de otras fuentes pueden servirte. Decide tú si la confirman o la contradicen.</p>' + o.map(mini).join('') : '<p>Todavía no hay en la mesa piezas de otras fuentes para compararla.</p>') + ojo('Que dos piezas digan cosas distintas es una buena pista: ponlas juntas con un «pero».');
    }
    return '<ul class="ct-hechos">' + e.lobby.map(function (r) { return '<li><span class="ca-date">' + c.fecha(r.fecha) + '</span> <span data-no-i18n lang="es">' + esc(X.corta(r.con, 130)) + (r.materia ? '. «' + esc(X.corta(r.materia, 200)) + '»' : '') + '</span> <a href="https://www.infolobby.cl/Ficha/Audiencia/' + esc(r.id) + '" target="_blank" rel="noopener">InfoLobby ↗</a></li>'; }).join('') + '</ul>' + ojo('Reunirse con una autoridad es legal y no prueba nada por sí solo.');
  }
  function ficha(id, g) {
    var e = ev(id); if (!e) return ''; var k = claseDe(e), ab = R.ab[id], d = doc(e), h = enHilo(id);
    return '<article class="pe-f pe-f--' + k + (h ? ' pe-f--mia' : '') + '" id="f-' + id + '"><p class="pe-k">' + CLASE[k] + '</p><h3 data-no-i18n lang="es">' + esc(dicho(e)) + '</h3>' + (e.que && !e.titular && e.cita !== e.que ? '<p class="pe-frase" data-no-i18n lang="es">«' + esc(X.corta(e.cita, 260)) + '»</p>' : '') + '<p class="pe-sub"><span data-no-i18n>' + esc(d.medio || '') + '</span> · ' + cuando(e) + '</p>' + (e.dice ? '<p class="pe-dice">' + e.dice + '</p>' : '') + (e.pausa ? '<p class="pe-hueco"><span>Antes de esto no hay nada registrado durante:</span> <span data-no-i18n>' + esc(e.pausa) + '</span></p>' : '') + (e.silencio ? '<p class="pe-hueco">El registro no menciona el problema.</p>' : '') +
      '<div class="pe-b">' + botones(e).map(function (b) { return '<button type="button" data-pe-b="' + b[0] + '" data-pe-f="' + id + '" aria-expanded="' + (ab === b[0]) + '" aria-controls="x-' + id + '">' + b[1] + '</button>'; }).join('') + '</div>' +
      '<div class="pe-x" id="x-' + id + '"' + (ab ? '' : ' hidden') + '>' + (ab ? abierto(e, ab, g) : '') + '</div>' +
      '<div class="pe-pie"><button type="button" class="clio-btn pe-mete" data-pe-h="' + id + '" aria-pressed="' + !!h + '">' + (h ? '✓ En tu puzzle' : '+ Poner en mi puzzle') + '</button><button type="button" class="ca-more" data-pe-hilo="' + id + '">Buscar más sobre esto</button></div></article>';
  }
  function buscandoHtml(t) { return '<p class="pe-busca" role="status"><i aria-hidden="true"></i><span>' + t + '</span></p>'; }

  function cuerpo(k) {
    var G = R.E.grupos[k], l = G.fichas, n = R.mas[k] ? l.length : 4;
    return l.slice(0, n).map(function (id) { return ficha(id, k); }).join('') + (l.length > n ? '<button type="button" class="ca-more pe-mas" data-pe-mas="' + k + '"><span>Más piezas:</span> ' + (l.length - n) + '</button>' : '') +
      (G.estado === 'espera' || G.estado === 'va' ? buscandoHtml(l.length ? 'Puede llegar alguna más…' : 'Buscando piezas…') : l.length ? '' : G.estado === 'falla' ? '<div class="ca-note"><p>Algunas búsquedas o lecturas fallaron, así que no puedo decirte si hay algo aquí. Prueba de nuevo en un rato.</p></div>' : '<p class="pe-nota">' + Pre(k)[3] + '</p>') + (k === 'raro' && R.E.fin && R.E.sinRespuesta ? '<p class="pe-nota">Estas piezas nombran a una autoridad y no encontré qué respondió. Búscalo antes de contarlo: falta escuchar un lado.</p>' : '') + (k === 'recibe' && R.E.sinPagos ? '<p class="pe-nota"><span>No están entre los mayores proveedores del Estado este año:</span> <span data-no-i18n>' + esc(R.E.sinPagos) + '</span>. <span>Eso no prueba que no reciban plata pública.</span></p>' : '');
  }
  function pedidosHtml() {
    return R.E.pedidos.map(function (p) { return '<section class="pe-g"><h2 data-no-i18n>' + esc(p.texto) + '</h2>' + (p.estado === 'espera' ? buscandoHtml('Voy a buscarlo. Son unos 20 segundos: puedes seguir leyendo.') : p.estado === 'listo' ? p.fichas.map(function (id) { return ficha(id, 'paso'); }).join('') : '<p>' + (p.estado === 'nada' ? 'Busqué en la prensa y en los organismos públicos y no encontré nada que lo responda. Prueba con otras palabras.' : 'Ahora no pude buscarlo. Intenta de nuevo en un rato.') + '</p>') + '</section>'; }).join('');
  }
  function pie() {
    return '<form id="pePideF" class="pe-pide"><label class="ca-lab" for="pePide">¿Te falta una pieza? Pídela</label><div class="pe-pide-l"><input type="text" id="pePide" minlength="4" maxlength="160" required placeholder="' + esc(window.LDI18N ? LDI18N.t('¿Y qué hizo la municipalidad?') : '¿Y qué hizo la municipalidad?') + '"><button class="clio-btn" type="submit">Buscar</button></div></form><p><a href="' + ruta('mapa') + '">Ver el mapa de la mesa</a></p>';
  }
  function barra() {
    var n = R.hilo.length;
    return '<p><b>Tu puzzle</b> <span>' + (n ? 'Piezas:' : 'Elige las piezas que te llamen la atención.') + '</span>' + (n ? ' <span data-no-i18n>' + n + '</span>' : '') + '</p>' + (n ? '<a class="clio-btn clio-btn--primary" href="' + ruta('armar') + '">' + (n > 1 ? 'Armar mi puzzle' : 'Ver mi puzzle') + '</a>' : '');
  }
  function pintar() {
    if (R.falla) { root.innerHTML = '<div class="ca pe"><a class="ca-back" href="#">← Clío</a>' + cabeza() + '<h1>No pude seguir</h1><div class="ca-note ca-note--warn"><p>' + esc(R.falla) + '</p></div><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-pe-a="otra">Volver a intentar</button></div></div>'; return; }
    if (!vivo) trabajar();
    root.innerHTML = '<div class="ca pe"><button class="ca-back ca-more" type="button" data-pe-a="tipo">← Otro tipo de puzzle</button>' + cabeza() + '<p class="pe-tipo">' + Z.tipo(R.tipo).nombre + '</p><h1 class="cr-q" data-no-i18n>' + esc(R.ley ? X.corta(R.ley.titulo, 120) : R.caso.nombre || R.q) + '</h1><div id="peB"></div><div id="peG"></div><div id="peP"></div><div id="peF"></div><div id="peH" class="pe-barra" role="region" aria-label="Tu puzzle"></div></div>';
    grupos(true);
  }
  // Los bordes: lo primero que se arma. Dónde y cuándo empezó, quiénes están y dónde se buscó.
  function bordes() {
    var E = R.E, C = E.claves, ini = E.eventos.filter(function (e) { return e.tipo === 'inicio' && !e.publicada && !e.anio; }).sort(function (a, b) { return a.ini.localeCompare(b.ini); })[0], ks = Object.keys(E.sitios), con = ks.filter(function (k) { return E.sitios[k]; }), sin = ks.filter(function (k) { return !E.sitios[k]; });
    function fila(t, v) { return '<div><dt>' + t + '</dt><dd>' + v + '</dd></div>'; }
    return '<section class="pe-bordes"><h2>Los bordes</h2><p class="pe-voz">Como en todo puzzle, conviene partir por los bordes.</p><dl>' + (R.ley ? fila('Proyecto', '<span>Boletín</span> <span data-no-i18n>' + esc(R.ley.boletin) + '</span>') : R.tipo === 'dinero' ? '' : fila('Cuándo empezó', ini ? cuando(ini) : '<span>Todavía no lo sé</span>')) +
      (E.ley ? (E.ultimoPaso ? fila('Último paso registrado', c.fecha(E.ultimoPaso)) : '') : (E.empresas.length ? fila(R.tipo === 'dinero' ? 'Empresa o institución' : 'Parte señalada', '<span data-no-i18n>' + esc(E.empresas.join(', ')) + '</span>') : '') + (C.organismo ? fila(R.tipo === 'dinero' ? 'Organismo público' : 'Quién está a cargo', '<span data-no-i18n>' + esc(C.organismo) + '</span>') : '') + (C.lugar || C.faena ? fila('Dónde', '<span data-no-i18n>' + esc([C.faena, C.lugar].filter(Boolean).join(', ')) + '</span>') : '')) +
      (ks.length ? fila('Fuentes propias de este puzzle', (con.length ? '<span>Con piezas:</span> <span data-no-i18n>' + con.map(function (k) { return esc(k) + ' (' + E.sitios[k] + ')'; }).join(', ') + '</span>. ' : '') + (!E.fin ? '<span>Buscando…</span>' : sin.length ? '<details class="pe-sin"><summary>También busqué en otras y no encontré nada útil</summary><span data-no-i18n>' + esc(sin.join(', ')) + '</span></details>' : '')) : '') + '</dl>' + (E.ley && E.ultimoPaso && !E.esLey && (Date.parse(c.hoy(0)) - Date.parse(E.ultimoPaso)) / 864e5 > 180 ? '<p class="pe-nota">El registro abierto no trae pasos posteriores. No significa que el proyecto esté detenido: puede haber avances que esta fuente no tiene.</p>' : '') + (E.lobbyAtrasado ? '<p class="pe-nota">El registro abierto de lobby llega con semanas de retraso: todavía no trae reuniones posteriores al comienzo del problema. Puede haberlas.</p>' : '') + (E.sinBusquedas ? '<p class="pe-nota" data-no-i18n>' + esc(E.sinBusquedas) + '</p>' : '') + '</section>';
  }
  function tablero() {
    return '<ul class="pe-tablero" aria-label="Qué preguntas ya tienen piezas">' + P.gruposDe(R.E).map(function (k) { var n = R.hilo.filter(function (x) { return R.E.grupos[k].fichas.indexOf(x.id) >= 0; }).length; return '<li class="' + (n ? 'si' : 'no') + '"><button type="button" data-pe-ver="' + k + '"><span>' + Pre(k)[1] + '</span><b>' + (n ? '<span data-no-i18n>' + n + '</span>' : 'Hueco') + '</b></button></li>'; }).join('') + '</ul>';
  }
  var pintado = {};
  function grupos(todo) {
    var d = document.getElementById('peG'); if (!d || !R.E) return; if (todo) pintado = {};
    P.gruposDe(R.E).forEach(function (k) {
      var s = document.getElementById('g-' + k); if (!s) { d.insertAdjacentHTML('beforeend', '<section class="pe-g" id="g-' + k + '"><h2 tabindex="-1">' + Pre(k)[1] + '</h2><p class="pe-voz">' + Pre(k)[2] + '</p><div class="pe-c"></div></section>'); s = document.getElementById('g-' + k); }
      // Solo se vuelve a escribir lo que cambió: la persona puede estar leyendo ahí.
      var h = cuerpo(k); if (pintado[k] !== h) { pintado[k] = h; s.querySelector('.pe-c').innerHTML = h; }
    });
    [['peB', bordes()], ['peP', pedidosHtml()], ['peF', pie()], ['peH', barra()]].forEach(function (x) { var s = document.getElementById(x[0]), i = s.querySelector('input'), v = i && i.value, f = i && document.activeElement === i; if (pintado[x[0]] === x[1]) return; pintado[x[0]] = x[1]; s.innerHTML = x[1]; if (v) { i = s.querySelector('input'); i.value = v; if (f) i.focus({ preventScroll: true }); } });
  }
  function refrescar() { if (enRuta() && R.caso) grupos(); }
  function irA(id) { var s = document.getElementById(id); if (!s) return; s.scrollIntoView({ block: 'start' }); var h = s.querySelector('h2, h3'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }

  /* ---------- 3. el hilo: aquí trabaja la persona ---------- */
  var TOBS = { sospecha: 'Para comprobar tu sospecha', fecha: 'Esta fecha no calza', lados: 'Aquí hay un hueco', logica: 'Aquí puede haber una pieza forzada', palabra: 'Cuida esta palabra', cifra: 'Revisa este número', tiempo: 'Mira el tiempo que pasó', publico: 'Piensa en quien te escucha', contradiccion: 'Estas piezas no calzan', falta: 'Esta pieza quedó en la mesa', fuerte: 'Esto está bien logrado' };
  function pintarHilo() {
    if (!vivo) trabajar(); R.hilo = R.hilo.filter(function (x) { return ev(x.id); });
    var n = R.hilo.length;
    root.innerHTML = '<div class="ca pe"><a class="ca-back" href="' + ruta() + '">← Volver a la mesa</a>' + cabeza() + '<h1>Arma tu puzzle</h1><p class="ca-lead">Ordena las piezas y di cómo se une cada una con la anterior.</p>' + (n ? tablero() : '') +
      (n ? '<ol class="pe-hilo">' + R.hilo.map(function (x, i) {
        var e = ev(x.id);
        return '<li id="h-' + x.id + '">' + (i ? '<div class="pe-une" role="group" aria-label="Cómo se une con la anterior">' + UNE.map(function (u) { return '<button type="button" class="ca-chip" data-pe-une="' + u[0] + '" data-pe-i="' + i + '" aria-pressed="' + (x.une === u[0]) + '">' + u[1] + '</button>'; }).join('') + '</div>' : '') +
          '<div class="pe-paso pe-f--' + claseDe(e) + '"><p class="pe-sub">' + cuando(e) + ' · <span data-no-i18n>' + esc(e.medio) + '</span></p><p class="pe-idea" data-no-i18n lang="es">' + esc(dicho(e)) + '</p>' + (R.sosp[x.id] ? '<p class="pe-huele"><b>Me huele raro:</b> <span data-no-i18n>' + esc(R.sosp[x.id]) + '</span></p>' : '') + '<div class="pe-mueve">' + (i ? '<button type="button" class="ca-more" data-pe-sube="' + i + '">↑ Subir</button>' : '') + (i < n - 1 ? '<button type="button" class="ca-more" data-pe-sube="' + (i + 1) + '" data-pe-de="' + i + '">↓ Bajar</button>' : '') + '<button type="button" class="ca-more" data-pe-ir="' + x.id + '">Ver la pieza</button><button type="button" class="ca-more" data-pe-saca="' + x.id + '">Quitar</button></div></div></li>';
      }).join('') + '</ol>' : '<p class="pe-nota">Todavía no pones piezas. Vuelve a la mesa y elige al menos dos.</p>') +
      (n === 1 ? '<p class="pe-nota">Con una sola pieza no se ve ninguna imagen. Elige al menos otra.</p>' : '') +
      (n > 1 ? '<label class="ca-lab" for="peVeo">¿Qué imagen ves?</label><p class="pe-sub">Cuéntalo con tus palabras. Lo que piensas tú es lo más importante de esta página.</p><textarea id="peVeo" rows="5" maxlength="700">' + esc(R.veo) + '</textarea><p class="ca-lab" id="peQuien">¿A quién se lo vas a contar?</p><div class="ca-ex" role="group" aria-labelledby="peQuien">' + PUBLICO.map(function (p) { return '<button type="button" class="ca-chip" data-pe-pub="' + p[0] + '" aria-pressed="' + (R.publico === p[0]) + '">' + p[1] + '</button>'; }).join('') + '</div><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-pe-a="revisar">' + (R.obs ? 'Mirar otra vez' : 'Pedirle a Clío que mire si calzan') + '</button></div><p class="ca-save" id="peVeoM" aria-live="polite" style="text-align:start"></p>' : '') +
      '<div id="peO" aria-live="polite">' + obsHtml() + '</div></div>';
  }
  function obsHtml() {
    var O = R.obs; if (!O) return '';
    var l = O.l.filter(function (o) { return !R.vistas[o.k]; });
    return '<section class="pe-g" id="peObs"><h2 tabindex="-1">Lo que Clío ve en tu puzzle</h2><p class="pe-voz">Son observaciones, no correcciones. Tú decides cuáles te sirven.</p>' + l.map(function (o) {
      var e = o.ficha && ev(o.ficha);
      return '<article class="pe-o pe-o--' + o.tipo + '"><h3>' + TOBS[o.tipo] + '</h3><p>' + (o.ia ? '<span data-no-i18n>' + esc(o.t) + '</span>' : '<span>' + o.t + '</span>') + (o.v ? ' <b data-no-i18n>«' + esc(o.v) + '»</b>' : '') + '</p>' + (e ? '<p class="pe-ref"><span data-no-i18n lang="es">' + esc(X.corta(dicho(e), 150)) + '</span> <span class="pe-sub">(<span data-no-i18n>' + esc(e.medio) + '</span>, ' + cuando(e) + ')</span></p>' : '') +
        '<div class="pe-pie">' + (e && !enHilo(e.id) ? '<button type="button" class="clio-btn" data-pe-h="' + e.id + '">+ Poner en mi puzzle</button>' : '') + (e ? '<button type="button" class="ca-more" data-pe-ir="' + e.id + '">Ver la pieza</button>' : '') + '<button type="button" class="ca-more" data-pe-visto="' + esc(o.k) + '">Ya lo pensé</button></div></article>';
    }).join('') + (O.estado === 'espera' ? buscandoHtml('Mirando tu puzzle completo para ver si algo no calza…') : O.estado === 'falla' ? '<p class="pe-nota">Por ahora solo pude revisar fechas, lados y palabras. Para buscar contradicciones necesito el modelo de IA más completo, y no está disponible en este momento.</p>' : l.length ? '' : '<p class="pe-nota">No veo nada más que revisar. Eso no prueba que tu conclusión sea cierta: abre las fuentes antes de compartir.</p>') +
      (O.estado === 'espera' ? '' : '<div class="ca-actions pe-fin"><a class="clio-btn clio-btn--primary" href="' + ruta('compartir') + '">Armar mi resultado para compartir</a></div>') + '</section>';
  }
  function pedirRevision() {
    var m = document.getElementById('peVeoM'), t = document.getElementById('peVeo'); R.veo = t.value.trim(); if (R.veo.length < 10) { m.textContent = 'Escribe primero qué imagen ves.'; t.focus(); return; }
    function llave(o) { return o.tipo + '|' + o.ficha + '|' + (o.v || o.t.slice(0, 40)); }
    var H = { hilo: R.hilo.map(function (x) { return { id: x.id, une: x.une, sospecha: R.sosp[x.id] || '' }; }), veo: R.veo, publico: R.publico }, O = R.obs = { estado: 'espera', l: P.revisar(R.E, H).map(function (o) { o.k = llave(o); return o; }) }, mia = R, mesa = P.gruposDe(R.E).reduce(function (l, k) { return l.concat(R.E.grupos[k].fichas); }, []).filter(function (i) { return !enHilo(i); });
    function limpio(e, une) { var x = { une: une || '' }; ['id', 'n', 'cita', 'que', 'quien', 'tipo', 'ini', 'fin', 'anio', 'mes', 'publicada', 'clase', 'medio'].forEach(function (k) { if (e[k] !== undefined) x[k] = e[k]; }); return x; }
    guardar(); pintarHilo(); irA('peObs');
    api('/periodista/paso', { method: 'POST', body: { paso: 'observar', pregunta: R.q, caso: R.caso.nombre, veo: R.veo, hilo: R.hilo.map(function (x) { var y = limpio(ev(x.id), x.une); y.sospecha = R.sosp[x.id] || ''; return y; }), mesa: mesa.slice(0, 14).map(function (i) { return limpio(ev(i)); }) } }).then(function (r) {
      // Primero las contradicciones; al final, lo que está bien logrado.
      var ia = r.observaciones.filter(function (o) { return !(o.tipo === 'logica' && O.l.some(function (y) { return y.tipo === 'logica'; })); }).map(function (o) { o = { tipo: o.tipo, ficha: o.ficha, t: o.texto, ia: true }; o.k = llave(o); return o; });
      O.l = ia.filter(function (o) { return o.tipo !== 'fuerte'; }).concat(O.l.filter(function (o) { return !(o.tipo === 'sospecha' && ia.some(function (y) { return y.tipo === 'sospecha' && y.ficha === o.ficha; })); }), ia.filter(function (o) { return o.tipo === 'fuerte'; })); O.estado = 'listo';
    }, function () { O.estado = 'falla'; }).then(function () { if (R !== mia || R.obs !== O) return; guardar(); var d = document.getElementById('peO'); if (d) d.innerHTML = obsHtml(); });
  }

  /* ---------- 4. el mapa de la mesa ---------- */
  function pintarMapa() {
    if (!vivo) trabajar(); var U = {}; UNE.forEach(function (u) { U[u[0]] = u[1]; });
    root.innerHTML = '<div class="ca pe"><a class="ca-back" href="' + ruta() + '">← Volver a la mesa</a>' + cabeza() + '<h1>Mapa de la mesa</h1><p class="ca-lead">Todas las ideas que encontramos. Las de tu puzzle llevan su número. Toca una para ver su ficha.</p>' + (R.E.fin ? '' : '<p class="ca-help">Todavía estoy buscando: el mapa va a crecer.</p>') +
      '<div class="cx-mapa pe-mapa"><p class="cx-raiz" data-no-i18n>' + esc(R.caso.nombre || R.q) + '</p>' + P.gruposDe(R.E).map(function (k) {
        var l = R.E.grupos[k].fichas.map(ev).filter(Boolean).sort(function (a, b) { return a.ini.localeCompare(b.ini); }); if (!l.length) return '';
        return '<section class="pe-rama"><h2>' + Pre(k)[1] + '</h2><ul class="cx-ramas">' + l.map(function (e) {
          var h = enHilo(e.id), s = h && R.hilo[h], x = s && ev(s.id);
          return '<li class="pe-nodo pe-f--' + claseDe(e) + '"><button type="button" data-pe-ir="' + e.id + '"><span class="pe-sub">' + (h ? '<b class="pe-num" data-no-i18n>' + h + '</b> ' : '') + cuando(e) + ' · <span data-no-i18n>' + esc(e.medio) + '</span></span><b data-no-i18n lang="es">' + esc(X.corta(dicho(e), 130)) + '</b></button>' + (x ? '<p class="pe-rel"><span>' + (U[s.une] || 'Sigue con') + '</span> <button type="button" class="ca-more" data-pe-ir="' + s.id + '" data-no-i18n>' + (h + 1) + '. ' + esc(X.corta(dicho(x), 80)) + '</button></p>' : '') + '</li>';
        }).join('') + '</ul></section>';
      }).join('') + '</div>' + (R.hilo.length > 1 ? '<div class="ca-actions"><a class="clio-btn clio-btn--primary" href="' + ruta('armar') + '">Armar mi puzzle</a></div>' : '') + '</div>';
  }
  function irFicha(id) {
    var k = P.gruposDe(R.E).filter(function (g) { return R.E.grupos[g].fichas.indexOf(id) >= 0; })[0]; if (k && R.E.grupos[k].fichas.indexOf(id) > 3) R.mas[k] = 1;
    guardar(); R.ir = 'f-' + id; if (enRuta()) { grupos(); irA(R.ir); } else c.go(ruta());
  }

  /* ---------- 5. compartir ---------- */
  function conArticulo(o) { return (/^(superint|direcci|contralor|comisi|subsecret|municipal|seremi|fiscal|c[áa]mara|biblioteca|SMA|DGA|CNE|SEC|SISS|CMF|FNE)/i.test(o) ? 'la ' : /^(ministerio|servicio|instituto|consejo|tribunal|gobierno|senado|hospital)/i.test(o) ? 'el ' : '') + o; }
  function solicitud() {
    var l = R.hilo.map(function (x) { return ev(x.id); }).filter(Boolean).sort(function (a, b) { return a.ini.localeCompare(b.ini); }), a = l[0], b = l[l.length - 1], org = R.E.claves.organismo, f = function (e) { return e.anio ? 'el año ' + e.ini.slice(0, 4) : 'el ' + c.fechaEs(e.ini); };
    return 'Solicito copia de los documentos que muestren qué hizo ' + (org ? conArticulo(org) : 'este organismo') + ' entre ' + f(a) + ' y ' + f(b) + ' respecto de este caso: ' + (R.caso.nombre || R.q) + '.\n\nEn particular:\n1. La fecha en que conoció el siguiente antecedente, y quién se lo informó: «' + X.corta(a.cita, 260) + '» (' + a.medio + ').\n2. Las inspecciones, medidas o respuestas que dio desde entonces.\n3. Si no hizo ninguna, la razón que quedó escrita.';
  }
  var FIRMA = 'El puzzle lo armé yo. Las piezas me las pasó Clío, de LogoDemocracy, con IA. Nadie más lo ha revisado.';
  function datos() {
    var U = { despues: 'Después: ', ala: 'Al mismo tiempo: ', pero: 'Pero: ', poreso: 'Por eso: ' }, sinV = !R.hilo.some(function (x) { var e = ev(x.id); return e && e.tipo === 'version'; });
    return { tema: R.caso.nombre || R.q, rotulo: 'Lo que veo', hip: R.veo, decision: '', firma: FIRMA, hallazgos: R.hilo.map(function (x, i) { var e = ev(x.id), f = e.anio ? e.ini.slice(0, 4) : c.fechaEs(e.ini); return { t: (i ? U[x.une] || '' : '') + dicho(e).replace(/[.\s]*$/, '') + ' (' + e.medio + ', ' + f + ')', s: 'contexto', u: [doc(e).url], f: e.medio }; }),
      falta: [sinV ? 'Aquí falta lo que responde la parte señalada.' : ''].concat(R.hilo.filter(function (x) { return R.sosp[x.id]; }).slice(0, 2).map(function (x) { return 'Me huele raro, y no lo he comprobado: ' + R.sosp[x.id]; }), [X.FALTA]).filter(Boolean) };
  }
  function compartir() {
    var d = datos();
    root.innerHTML = '<div class="ca pe"><a class="ca-back" href="' + ruta('armar') + '">← Volver a tu puzzle</a><h1>Tu resultado para compartir</h1><div class="ca-note ca-note--warn">Va con tu nombre. Abre cada fuente antes de publicarlo.</div>' + (R.obs && R.obs.l.some(function (o) { return o.tipo !== 'fuerte' && !R.vistas[o.k]; }) ? '<p class="pe-nota">Te quedan observaciones por mirar. <a href="' + ruta('armar') + '">Volver a revisarlas</a></p>' : !R.obs ? '<p class="pe-nota">Todavía no le pides a Clío que mire si tus piezas calzan. <a href="' + ruta('armar') + '">Pedir la revisión</a></p>' : '') +
      '<div class="ca-ex" role="group" aria-label="Formato">' + [['breve', 'Publicación breve'], ['hilo', 'Hilo'], ['video', 'Guion de video']].map(function (f) { return '<button class="ca-chip" type="button" data-pe-formato="' + f[0] + '" aria-pressed="' + (R.formato === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      '<label class="ca-lab" for="peTxt">Tu borrador</label><textarea id="peTxt" class="ca-cont-txt" data-no-i18n>' + esc(X.texto(R.formato, d)) + '</textarea><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-pe-a="copiar">Copiar el texto</button>' + (navigator.share ? '<button class="clio-btn" type="button" data-pe-a="enviar">Compartir</button>' : '') + '</div><p class="ca-save" id="peTxtM" aria-live="polite" style="text-align:start"></p>' +
      LDLamina.html('crLam') + LDHistoria.html('crHis') +
      '<section class="ct-p"><h2>¿Te falta un dato que no está publicado?</h2><p>Puedes preguntarlo por Ley de Transparencia: tienen 20 días hábiles para responder.</p><div class="ca-actions"><button class="clio-btn" type="button" data-pe-a="solicitud">Copiar una solicitud lista</button><a class="clio-btn" href="https://www.portaltransparencia.cl" target="_blank" rel="noopener">Portal de Transparencia ↗</a></div><p class="ca-save" id="peSolM" aria-live="polite" style="text-align:start"></p></section>' +
      '<section class="ct-p"><h2>¿Tienes una hora o más?</h2><p>Puedes seguir con una investigación completa, con tu cuaderno y todas las fuentes.</p><div class="ca-actions"><a class="clio-btn" href="#tema/' + encodeURIComponent(R.caso.nombre || R.q) + '">Investigar paso a paso</a></div></section><section class="ct-p" id="crOp"></section></div>';
    var dl = { titulo: X.corta(d.tema, 160), sub: X.corta(d.hip, 160), puntos: d.hallazgos.slice(0, 8).map(function (x) { return { t: X.corta(x.t, 420), f: x.f }; }), cruce: '', falta: 'Lo que no se sabe: ' + d.falta[0], pie: 'Armado por una persona, piezas reunidas con IA · Clío, LogoDemocracy · Sin revisión' };
    LDLamina.montar(root, 'crLam', dl); LDHistoria.montar(root, 'crHis', dl); c.opinion();
  }

  /* ---------- acciones ---------- */
  function pedir(t) { if (!vivo) trabajar(); if (R.E.pedidos.some(function (p) { return p.estado === 'espera'; })) return; vivo.pedido(t).then(function () { guardar(); refrescar(); }); refrescar(); var s = document.getElementById('peP'); if (s && s.lastElementChild) s.lastElementChild.scrollIntoView({ block: 'start' }); }
  // Al elegir piezas, el hilo parte ordenado por fecha: moverlas es decisión de la persona.
  function alHilo(id) {
    var k = enHilo(id); if (k) { R.hilo.splice(k - 1, 1); return; }
    var e = ev(id), i = 0; if (R.obs) i = R.hilo.length; else while (i < R.hilo.length && ev(R.hilo[i].id).ini <= e.ini) i++; R.hilo.splice(i, 0, { id: id, une: '' });
  }
  root.addEventListener('submit', function (x) {
    if (x.target.id === 'peCasoF') { x.preventDefault(); var n = limpia(document.getElementById('peCaso').value).slice(0, 90); if (n.length > 7) empezar({ nombre: n, empresas: [] }); }
    if (x.target.id === 'peLeyF') { x.preventDefault(); var ql = limpia(document.getElementById('peLey').value).slice(0, 90); if (ql.length > 2) { root.querySelector('#peLeyF button').disabled = true; buscarLeyes(ql); } }
    if (x.target.id === 'pePideF') { x.preventDefault(); var i = document.getElementById('pePide'), t = limpia(i.value).slice(0, 160); if (t.length > 3) { i.value = ''; pedir(t); } }
  });
  root.addEventListener('input', function (x) { if (x.target.id === 'peVeo') { R.veo = x.target.value.slice(0, 700); guardar(); } });
  root.addEventListener('click', function (x) {
    var t = x.target.closest('button'); if (!t || !R) return; var id;
    if (t.hasAttribute('data-pe-caso')) { var k = t.getAttribute('data-pe-caso'); return empezar(k === 'general' ? { nombre: '', empresas: [] } : { nombre: R.casos[+k].nombre, empresas: R.casos[+k].empresas }); }
    if (t.hasAttribute('data-pe-b')) {
      id = t.getAttribute('data-pe-f'); var b = t.getAttribute('data-pe-b'); R.ab[id] = R.ab[id] === b ? '' : b;
      guardar(); grupos(); var z = root.querySelector('[data-pe-f="' + id + '"][data-pe-b="' + b + '"]'); if (z) z.focus({ preventScroll: true }); return;
    }
    if (t.hasAttribute('data-pe-tipo')) { R.tipo = t.getAttribute('data-pe-tipo'); limpiar(); window.scrollTo(0, 0); return R.tipo === 'ley' ? pintarLeyes() : pintar(); }
    if (t.hasAttribute('data-pe-ley')) { var le = R.leyes[+t.getAttribute('data-pe-ley')]; R.ley = { boletin: le.boletin, titulo: le.titulo }; guardar(); window.scrollTo(0, 0); return pintar(); }
    if (t.hasAttribute('data-pe-sosp')) { id = t.getAttribute('data-pe-sosp'); var so = document.getElementById('so-' + id).value.trim().slice(0, 240); if (so) R.sosp[id] = so; else delete R.sosp[id]; if (so && !enHilo(id)) alHilo(id); R.ab[id] = ''; guardar(); grupos(); return irA('f-' + id); }
    if (t.hasAttribute('data-pe-ver')) { R.ir = 'g-' + t.getAttribute('data-pe-ver'); return c.go(ruta()); }
    if (t.hasAttribute('data-pe-h')) { id = t.getAttribute('data-pe-h'); alHilo(id); guardar(); if (enRuta('armar')) { pintarHilo(); return irA('h-' + id); } grupos(); var y = root.querySelector('[data-pe-h="' + id + '"]'); if (y) y.focus({ preventScroll: true }); return; }
    if (t.hasAttribute('data-pe-saca')) { alHilo(t.getAttribute('data-pe-saca')); guardar(); return pintarHilo(); }
    if (t.hasAttribute('data-pe-sube')) { var n = +t.getAttribute('data-pe-sube'), f = R.hilo.splice(n, 1)[0]; R.hilo.splice(n - 1, 0, f); guardar(); return pintarHilo(); }
    if (t.hasAttribute('data-pe-une')) { var q = R.hilo[+t.getAttribute('data-pe-i')], v = t.getAttribute('data-pe-une'); q.une = q.une === v ? '' : v; guardar(); [].forEach.call(t.parentNode.children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-pe-une') === q.une)); }); return; }
    if (t.hasAttribute('data-pe-pub')) { R.publico = t.getAttribute('data-pe-pub'); guardar(); [].forEach.call(t.parentNode.children, function (b) { b.setAttribute('aria-pressed', String(b === t)); }); return; }
    if (t.hasAttribute('data-pe-visto')) { R.vistas[t.getAttribute('data-pe-visto')] = 1; guardar(); document.getElementById('peO').innerHTML = obsHtml(); return irA('peObs'); }
    if (t.hasAttribute('data-pe-mas')) { R.mas[t.getAttribute('data-pe-mas')] = 1; guardar(); return grupos(); }
    if (t.hasAttribute('data-pe-hilo')) { var e = ev(t.getAttribute('data-pe-hilo')); return pedir(X.corta(dicho(e).replace(/[«»]/g, ''), 150)); }
    if (t.hasAttribute('data-pe-ir')) return irFicha(t.getAttribute('data-pe-ir'));
    if (t.hasAttribute('data-pe-formato')) { R.formato = t.getAttribute('data-pe-formato'); guardar(); return compartir(); }
    var a = t.getAttribute('data-pe-a'), tx = document.getElementById('peTxt'), m = document.getElementById('peTxtM');
    if (a === 'caso') { R.caso = null; R.E = null; vivo = turnoDe = null; R.hilo = []; R.obs = null; guardar(); pintarCasos(); if (!R.casos) buscarCasos(); return window.scrollTo(0, 0); }
    if (a === 'tipo') { R.tipo = ''; limpiar(); pintarTipos(); return window.scrollTo(0, 0); }
    if (a === 'otra') { R.falla = ''; return pintar(); }
    if (a === 'revisar') return pedirRevision();
    if (a === 'solicitud') { var so = document.getElementById('peSolM'); return void navigator.clipboard.writeText(solicitud()).then(function () { so.textContent = 'Solicitud copiada. Léela antes de enviarla.'; }, function () { so.textContent = solicitud(); }); }
    if (a === 'copiar') return void navigator.clipboard.writeText(tx.value).then(function () { m.textContent = 'Texto copiado.'; }, function () { tx.select(); m.textContent = 'No se pudo copiar. El texto quedó seleccionado: cópialo con el teclado.'; });
    if (a === 'enviar') return void navigator.share({ title: R.caso.nombre || R.q, text: tx.value }).catch(function () {});
  });
  window.addEventListener('hashchange', function () { if (R && R.ir) setTimeout(function () { if (R && R.ir && enRuta()) { irA(R.ir); R.ir = ''; } }, 60); });
  return { ver: ver };
};

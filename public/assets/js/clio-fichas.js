/* =========================================================
   Clío · La persona arma el hilo; la IA pone los ingredientes y revisa después (función «clio-rapida»)
     #investigar/<inquietud>            la mesa: fichas agrupadas por preguntas, con su idea fuerza y a qué poner atención
     #investigar/<inquietud>/~hilo      el hilo de la persona: ordena, une, escribe qué ve y pide la revisión
     #investigar/<inquietud>/~mapa      la mesa completa, con el hilo marcado
     #investigar/<inquietud>/~compartir el resultado, con su conclusión y sus fuentes
   No es un chat: lo que manda son las fuentes. Cada ficha dice de qué clase es, quién lo dice, cuándo y por qué se buscó ahí.
   La IA nunca arma el hilo ni entrega la conclusión. Sus observaciones se pueden ignorar.
   Las pautas del oficio están escritas aquí, no las inventa la IA. Los textos que vienen de las fuentes no se traducen.
   ========================================================= */
window.ClioFichas = function (c) {
  'use strict';
  var esc = c.esc, api = c.api, root = c.root, X = window.LDCruces, P = window.ClioPeriodista, CLAVE = 'clio-mesa-2', LIBRE = 'clio-rapida-libre', R = null, vivo = null;
  var CLASE = { oficial: 'Documento oficial', registro: 'Registro público', estudio: 'Universidad o centro de estudios', prensa: 'Prensa', version: 'Versión de una de las partes' };
  var TITULO = { paso: '¿Qué pasó?', aviso: '¿Quién lo advirtió antes?', control: '¿Qué hizo la autoridad?', responde: '¿Qué responde la parte señalada?', estudio: '¿Qué dicen los estudios?' };
  var VOZ = {
    paso: 'Busca el comienzo. Sin esa fecha no sabrás qué vino antes y qué vino después.',
    aviso: 'Si alguien lo sabía antes, pregúntate quién recibió ese aviso.',
    control: 'Mira las fechas: ¿actuó antes o después de que estallara el problema?',
    responde: 'Escuchar este lado no es darle la razón. Busca en la mesa algo que lo ponga a prueba.',
    estudio: 'Un estudio explica el problema en general. Ayuda a saber si una explicación tiene sentido.' };
  var ESPERA = { paso: 'Leyendo las noticias más recientes…', aviso: 'Buscando avisos anteriores…', control: 'Buscando qué hicieron los organismos públicos…', responde: 'Buscando la respuesta de la parte señalada…', estudio: 'Buscando estudios…' };
  var NADA = {
    paso: 'No encontré noticias recientes sobre esto. Eso no prueba que no pase: puede ser algo de tu barrio que la prensa no ha contado.',
    aviso: 'Busqué en los tres años anteriores y no encontré avisos. Eso no prueba que no existan.',
    control: 'No encontré qué hizo la autoridad. Puedes preguntarlo por Ley de Transparencia: tienen 20 días hábiles para responder.',
    responde: 'No encontré qué responde la parte señalada. Tenlo en cuenta: falta escuchar un lado.',
    estudio: 'No encontré un estudio que haya medido o analizado esto. Las noticias de universidades no cuentan como estudio.' };
  // A qué poner atención al construir el hilo. Lo escribimos nosotros, no la IA.
  var OJO = {
    paso: '¿Es el comienzo del problema o una consecuencia? Eso decide dónde va en tu hilo.',
    aviso: 'Un aviso pesa más si sabes quién lo recibió. Búscalo en la mesa.',
    control: 'Compara esta fecha con la del aviso. ¿Cuánto tiempo pasó?',
    responde: 'Ponla junto a un documento o una medición. ¿Calzan?',
    estudio: '¿Midió este lugar u otro parecido? No es lo mismo.' };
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
    if (!traer(q)) { R = { q: q, casos: null, caso: null, E: null, ab: {}, mas: {}, hilo: [], veo: '', publico: 'familia', obs: null, vistas: {}, formato: 'breve' }; vivo = null; }
    if (u.p === 'mapa' && R.E) return pintarMapa();
    if (u.p === 'hilo' && R.E) return pintarHilo();
    if (u.p === 'compartir' && R.E && R.hilo.length > 1 && R.veo.length > 9) return compartir();
    if (u.p) return location.replace(ruta());
    if (R.caso) return pintar();
    pintarCasos(); if (!R.casos) buscarCasos();
  }
  function pedirCuenta(q) {
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Ya hiciste tu primera investigación</h1><div class="ca-read-q" data-no-i18n>' + esc(q) + '</div>' +
      '<p class="ca-lead">Para empezar otra, inicia sesión. Es gratis, y con tu clave de Groq tienes tu propio crédito.</p><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-act="login">Iniciar sesión</button></div></div>';
  }
  function cabeza() { return '<p class="pe-quien"><b>Tú investigas</b> <span>Clío te trae las fuentes y revisa lo que armes. Usa inteligencia artificial.</span></p>'; }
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
        '<ol class="pe-metodo"><li><b>Clío pone los ingredientes.</b> <span>Noticias, documentos, respuestas y estudios, cada uno con su idea principal y su fuente.</span></li><li><b>Tú armas el hilo.</b> <span>Eliges, ordenas y dices qué ves. Para eso eres mejor que una máquina.</span></li><li><b>Clío revisa después.</b> <span>Te avisa si una fecha no calza, si falta un lado o si algo se contradice.</span></li></ol>'
        : (R.error ? '<div class="ca-note ca-note--warn"><p>' + esc(R.error) + '</p></div>' : '') +
          (l.length ? '<p class="ca-lead">¿Hablamos de uno de estos casos? Con un caso concreto llego más lejos.</p><div class="cr-temas cr-an cr-casos">' + l.map(function (x, k) { return '<button class="clio-btn" type="button" data-pe-caso="' + k + '"><span><b data-no-i18n>' + esc(x.nombre) + '</b><span class="cr-frase"><span>Noticias: ' + x.n + '</span>' + (x.nueva ? ' · <span>Última:</span> <span data-no-i18n>' + c.fecha(x.nueva.fecha) + ', ' + esc(x.nueva.medio) + '</span>' : '') + '</span></span></button>'; }).join('') + '</div>'
            : '<p class="ca-lead">No encontré un caso que se repita en la prensa. Dime uno, o investigo el tema en general.</p>') +
          '<form id="peCasoF"><label class="ca-lab" for="peCaso">Es otro caso</label><input type="text" id="peCaso" minlength="8" maxlength="90" required placeholder="' + esc(window.LDI18N ? LDI18N.t('Con el lugar, la empresa o la fecha') : 'Con el lugar, la empresa o la fecha') + '"><div class="ca-actions"><button class="clio-btn" type="submit">Investigar este caso</button></div></form>' +
          '<div class="cr-temas cr-otras"><button class="clio-btn" type="button" data-pe-caso="general">Investiga el tema en general</button></div>') + '</div>';
  }

  /* ---------- 2. la investigación ---------- */
  function empezar(caso) { R.caso = caso; R.E = null; vivo = turnoDe = null; R.ab = {}; R.mas = {}; R.hilo = []; R.veo = ''; R.obs = null; R.vistas = {}; R.falla = ''; guardar(); pintar(); window.scrollTo(0, 0); }
  var turnoDe = null;   // si la persona cambia de caso, la búsqueda anterior se detiene
  function trabajar() {
    var mia = R, yo = turnoDe = {}, v = vivo = P.investigar({ api: api, pregunta: R.q, caso: R.caso, hoy: c.hoy, previo: R.E, sanciones: LDModulos.activo('clio-sanciones'), sigue: function () { return R === mia && turnoDe === yo; }, aviso: function (E) { if (R === mia) { R.E = E; refrescar(); } } });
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
    var l = []; if (e.lobby) l.push(['lobby', 'De qué hablaron']); l.push(['cita', e.lobby ? 'Lo que dice el registro' : 'Frase exacta'], ['cuando', 'La fecha']);
    if (e.tipo === 'version') l.push(['contra', 'Con qué compararla']);
    l.push(['leer', 'Cómo leerla'], ['porque', '¿Por qué aquí?']); return l;
  }
  function ojo(t, v) { return '<p class="pe-ojo"><b>Para tu hilo:</b> <span>' + t + '</span>' + (v ? ' <span data-no-i18n>«' + esc(v) + '»</span>' : '') + '</p>'; }
  function abierto(e, b, g) {
    var d = doc(e), k = claseDe(e), m;
    if (b === 'porque') return '<p>' + esc(d.porque || '') + '</p>' + ojo(OJO[g] || OJO.paso);
    if (b === 'leer') return '<p><b>' + LEER[k][0] + '</b></p><p>' + LEER[k][1] + '</p>' + ojo(OJO_CLASE[k]);
    if (b === 'cita') {
      m = e.cita.match(/presunt[a-z]*|supuest[a-z]*|habrían?|podrían?|preliminar[a-z]*/i);
      return '<p class="pe-cita" data-no-i18n lang="es">«' + esc(e.cita) + '»</p>' + (e.quien ? '<p class="pe-sub"><span>Lo dice o lo hizo:</span> <span data-no-i18n>' + esc(e.quien) + '</span></p>' : '') + '<p class="pe-sub">' + (d.clase === 'registro' ? '' : e.titular ? 'Es el titular. Abre el original para leer el resto.' : d.abierta ? 'Abrí la página: la frase sale de ahí.' : 'No pude abrir la página. El texto me lo entregó el buscador: ábrela antes de compartir.') + '</p><p><a href="' + esc(d.url) + '" target="_blank" rel="noopener">Abrir el original ↗</a></p>' +
        (m ? ojo('La fuente no lo da por seguro. No pierdas esta palabra:', m[0]) : /\d/.test(e.cita.replace(/\b(19|20)\d\d\b|\d{1,2} de [a-z]+|N[°º] ?\d+/gi, '')) ? ojo('Trae un número. Cópialo tal cual y di de cuándo es.') : ojo('Usa solo lo que dice la frase, no lo que imaginas que quiso decir.'));
    }
    if (b === 'cuando') return '<p>' + (e.publicada ? (d.confirmada ? '<span>Esta es la fecha en que se publicó:</span> ' : '<span>El buscador dice esta fecha, y no pude confirmarla en la página:</span> ') : '<span>La fecha está escrita en la frase:</span> ') + cuando(e) + '.</p>' + (!e.publicada && d.fecha && d.fecha !== e.ini ? '<p class="pe-sub"><span>Se publicó el</span> ' + c.fecha(d.fecha) + '.</p>' : '') + ojo(e.publicada ? 'Lo que cuenta pudo pasar antes. Revisa el original si la fecha es importante para tu hilo.' : 'Ordena tu hilo por la fecha en que pasó, no por la de la noticia.');
    if (b === 'contra') {
      var o = ['estudio', 'control', 'aviso'].reduce(function (l, x) { return l.concat(R.E.grupos[x].fichas); }, []).map(ev).filter(function (x) { return x && x.n !== e.n; }).slice(0, 3);
      return (o.length ? '<p>Estas fichas de otras fuentes pueden servirte. Decide tú si la confirman o la contradicen.</p>' + o.map(mini).join('') : '<p>Todavía no hay en la mesa fichas de otras fuentes para compararla.</p>') + ojo('Que dos fichas digan cosas distintas es una buena pista: ponlas juntas con un «pero».');
    }
    return '<ul class="ct-hechos">' + e.lobby.map(function (r) { return '<li><span class="ca-date">' + c.fecha(r.fecha) + '</span> <span data-no-i18n lang="es">' + esc(X.corta(r.con, 130)) + (r.materia ? '. «' + esc(X.corta(r.materia, 200)) + '»' : '') + '</span> <a href="https://www.infolobby.cl/Ficha/Audiencia/' + esc(r.id) + '" target="_blank" rel="noopener">InfoLobby ↗</a></li>'; }).join('') + '</ul>' + ojo('Reunirse con una autoridad es legal y no prueba nada por sí solo.');
  }
  function ficha(id, g) {
    var e = ev(id); if (!e) return ''; var k = claseDe(e), ab = R.ab[id], d = doc(e), h = enHilo(id);
    return '<article class="pe-f pe-f--' + k + (h ? ' pe-f--mia' : '') + '" id="f-' + id + '"><p class="pe-k">' + CLASE[k] + '</p><h3 data-no-i18n lang="es">' + esc(dicho(e)) + '</h3><p class="pe-sub"><span data-no-i18n>' + esc(d.medio || '') + '</span> · ' + cuando(e) + '</p>' +
      '<div class="pe-b">' + botones(e).map(function (b) { return '<button type="button" data-pe-b="' + b[0] + '" data-pe-f="' + id + '" aria-expanded="' + (ab === b[0]) + '" aria-controls="x-' + id + '">' + b[1] + '</button>'; }).join('') + '</div>' +
      '<div class="pe-x" id="x-' + id + '"' + (ab ? '' : ' hidden') + '>' + (ab ? abierto(e, ab, g) : '') + '</div>' +
      '<div class="pe-pie"><button type="button" class="clio-btn pe-mete" data-pe-h="' + id + '" aria-pressed="' + !!h + '">' + (h ? '✓ En tu hilo' : '+ Poner en mi hilo') + '</button><button type="button" class="ca-more" data-pe-hilo="' + id + '">Buscar más sobre esto</button></div></article>';
  }
  function buscandoHtml(t) { return '<p class="pe-busca" role="status"><i aria-hidden="true"></i><span>' + t + '</span></p>'; }

  function cuerpo(k) {
    var G = R.E.grupos[k], l = G.fichas, n = R.mas[k] ? l.length : 4;
    return l.slice(0, n).map(function (id) { return ficha(id, k); }).join('') + (l.length > n ? '<button type="button" class="ca-more pe-mas" data-pe-mas="' + k + '"><span>Ver más fichas:</span> ' + (l.length - n) + '</button>' : '') +
      (G.estado === 'espera' || G.estado === 'va' ? buscandoHtml(l.length ? 'Puede llegar alguna más…' : ESPERA[k]) : l.length ? '' : G.estado === 'falla' ? '<div class="ca-note"><p>Algunas búsquedas o lecturas fallaron, así que no puedo decirte si hay algo aquí. Prueba de nuevo en un rato.</p></div>' : '<p class="pe-nota">' + NADA[k] + '</p>');
  }
  function pedidosHtml() {
    return R.E.pedidos.map(function (p) { return '<section class="pe-g"><h2 data-no-i18n>' + esc(p.texto) + '</h2>' + (p.estado === 'espera' ? buscandoHtml('Voy a buscarlo. Son unos 20 segundos: puedes seguir leyendo.') : p.estado === 'listo' ? p.fichas.map(function (id) { return ficha(id, 'paso'); }).join('') : '<p>' + (p.estado === 'nada' ? 'Busqué en la prensa y en los organismos públicos y no encontré nada que lo responda. Prueba con otras palabras.' : 'Ahora no pude buscarlo. Intenta de nuevo en un rato.') + '</p>') + '</section>'; }).join('');
  }
  function pie() {
    return '<form id="pePideF" class="pe-pide"><label class="ca-lab" for="pePide">¿Te falta un ingrediente? Pídelo</label><div class="pe-pide-l"><input type="text" id="pePide" minlength="4" maxlength="160" required placeholder="' + esc(window.LDI18N ? LDI18N.t('¿Y qué hizo la municipalidad?') : '¿Y qué hizo la municipalidad?') + '"><button class="clio-btn" type="submit">Buscar</button></div></form><p><a href="' + ruta('mapa') + '">Ver el mapa de la mesa</a></p>';
  }
  function barra() {
    var n = R.hilo.length;
    return '<p><b>Tu hilo</b> <span>' + (n ? 'Fichas:' : 'Elige las fichas que te llamen la atención.') + '</span>' + (n ? ' <span data-no-i18n>' + n + '</span>' : '') + '</p>' + (n ? '<a class="clio-btn clio-btn--primary" href="' + ruta('hilo') + '">' + (n > 1 ? 'Armar mi hilo' : 'Ver mi hilo') + '</a>' : '');
  }
  function pintar() {
    if (R.falla) { root.innerHTML = '<div class="ca pe"><a class="ca-back" href="#">← Clío</a>' + cabeza() + '<h1>No pude seguir</h1><div class="ca-note ca-note--warn"><p>' + esc(R.falla) + '</p></div><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-pe-a="otra">Volver a intentar</button></div></div>'; return; }
    if (!vivo) trabajar();
    root.innerHTML = '<div class="ca pe"><button class="ca-back ca-more" type="button" data-pe-a="caso">← Cambiar el caso</button>' + cabeza() + '<h1 class="cr-q" data-no-i18n>' + esc(R.caso.nombre || R.q) + '</h1><p class="pe-voz">Estos son los ingredientes. Léelos y pon en tu hilo los que te llamen la atención. No hace falta usarlos todos.</p><div id="peG"></div><div id="peP"></div><div id="peF"></div><div id="peH" class="pe-barra" role="region" aria-label="Tu hilo"></div></div>';
    grupos(true);
  }
  var pintado = {};
  function grupos(todo) {
    var d = document.getElementById('peG'); if (!d || !R.E) return; if (todo) pintado = {};
    P.GRUPOS.forEach(function (k) {
      var s = document.getElementById('g-' + k); if (!s) { d.insertAdjacentHTML('beforeend', '<section class="pe-g" id="g-' + k + '"><h2 tabindex="-1">' + TITULO[k] + '</h2><p class="pe-voz">' + VOZ[k] + '</p><div class="pe-c"></div></section>'); s = document.getElementById('g-' + k); }
      // Solo se vuelve a escribir lo que cambió: la persona puede estar leyendo ahí.
      var h = cuerpo(k); if (pintado[k] !== h) { pintado[k] = h; s.querySelector('.pe-c').innerHTML = h; }
    });
    [['peP', pedidosHtml()], ['peF', pie()], ['peH', barra()]].forEach(function (x) { var s = document.getElementById(x[0]), i = s.querySelector('input'), v = i && i.value, f = i && document.activeElement === i; if (pintado[x[0]] === x[1]) return; pintado[x[0]] = x[1]; s.innerHTML = x[1]; if (v) { i = s.querySelector('input'); i.value = v; if (f) i.focus({ preventScroll: true }); } });
  }
  function refrescar() { if (enRuta() && R.caso) grupos(); }
  function irA(id) { var s = document.getElementById(id); if (!s) return; s.scrollIntoView({ block: 'start' }); var h = s.querySelector('h2, h3'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }

  /* ---------- 3. el hilo: aquí trabaja la persona ---------- */
  var TOBS = { fecha: 'Revisa la fecha', lados: '¿Están todos los lados?', logica: 'Revisa la lógica', palabra: 'Cuida esta palabra', cifra: 'Revisa este número', tiempo: 'Mira el tiempo que pasó', publico: 'Piensa en quien te escucha', contradiccion: 'Esto se contradice', falta: 'Mira esto antes de concluir', fuerte: 'Esto está bien logrado' };
  function pintarHilo() {
    if (!vivo) trabajar(); R.hilo = R.hilo.filter(function (x) { return ev(x.id); });
    var n = R.hilo.length;
    root.innerHTML = '<div class="ca pe"><a class="ca-back" href="' + ruta() + '">← Volver a la mesa</a>' + cabeza() + '<h1>Tu hilo</h1><p class="ca-lead">Ordena las fichas y di cómo se une cada una con la anterior.</p>' +
      (n ? '<ol class="pe-hilo">' + R.hilo.map(function (x, i) {
        var e = ev(x.id);
        return '<li id="h-' + x.id + '">' + (i ? '<div class="pe-une" role="group" aria-label="Cómo se une con la anterior">' + UNE.map(function (u) { return '<button type="button" class="ca-chip" data-pe-une="' + u[0] + '" data-pe-i="' + i + '" aria-pressed="' + (x.une === u[0]) + '">' + u[1] + '</button>'; }).join('') + '</div>' : '') +
          '<div class="pe-paso pe-f--' + claseDe(e) + '"><p class="pe-sub">' + cuando(e) + ' · <span data-no-i18n>' + esc(e.medio) + '</span></p><p class="pe-idea" data-no-i18n lang="es">' + esc(dicho(e)) + '</p><div class="pe-mueve">' + (i ? '<button type="button" class="ca-more" data-pe-sube="' + i + '">↑ Subir</button>' : '') + (i < n - 1 ? '<button type="button" class="ca-more" data-pe-sube="' + (i + 1) + '" data-pe-de="' + i + '">↓ Bajar</button>' : '') + '<button type="button" class="ca-more" data-pe-ir="' + x.id + '">Ver la ficha</button><button type="button" class="ca-more" data-pe-saca="' + x.id + '">Quitar</button></div></div></li>';
      }).join('') + '</ol>' : '<p class="pe-nota">Todavía no pones fichas en tu hilo. Vuelve a la mesa y elige al menos dos.</p>') +
      (n === 1 ? '<p class="pe-nota">Con una sola ficha no hay hilo. Elige al menos otra.</p>' : '') +
      (n > 1 ? '<label class="ca-lab" for="peVeo">¿Qué ves al juntarlas?</label><p class="pe-sub">Cuéntalo con tus palabras. Lo que piensas tú es lo más importante de esta página.</p><textarea id="peVeo" rows="5" maxlength="700">' + esc(R.veo) + '</textarea><p class="ca-lab" id="peQuien">¿A quién se lo vas a contar?</p><div class="ca-ex" role="group" aria-labelledby="peQuien">' + PUBLICO.map(function (p) { return '<button type="button" class="ca-chip" data-pe-pub="' + p[0] + '" aria-pressed="' + (R.publico === p[0]) + '">' + p[1] + '</button>'; }).join('') + '</div><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-pe-a="revisar">' + (R.obs ? 'Revisar otra vez' : 'Pedirle a Clío que lo revise') + '</button></div><p class="ca-save" id="peVeoM" aria-live="polite" style="text-align:start"></p>' : '') +
      '<div id="peO" aria-live="polite">' + obsHtml() + '</div></div>';
  }
  function obsHtml() {
    var O = R.obs; if (!O) return '';
    var l = O.l.filter(function (o) { return !R.vistas[o.k]; });
    return '<section class="pe-g" id="peObs"><h2 tabindex="-1">Lo que Clío te sugiere revisar</h2><p class="pe-voz">Son observaciones, no correcciones. Tú decides cuáles te sirven.</p>' + l.map(function (o) {
      var e = o.ficha && ev(o.ficha);
      return '<article class="pe-o pe-o--' + o.tipo + '"><h3>' + TOBS[o.tipo] + '</h3><p>' + (o.ia ? '<span data-no-i18n>' + esc(o.t) + '</span>' : '<span>' + o.t + '</span>') + (o.v ? ' <b data-no-i18n>«' + esc(o.v) + '»</b>' : '') + '</p>' + (e ? '<p class="pe-ref"><span data-no-i18n lang="es">' + esc(X.corta(dicho(e), 150)) + '</span> <span class="pe-sub">(<span data-no-i18n>' + esc(e.medio) + '</span>, ' + cuando(e) + ')</span></p>' : '') +
        '<div class="pe-pie">' + (e && !enHilo(e.id) ? '<button type="button" class="clio-btn" data-pe-h="' + e.id + '">+ Poner en mi hilo</button>' : '') + (e ? '<button type="button" class="ca-more" data-pe-ir="' + e.id + '">Ver la ficha</button>' : '') + '<button type="button" class="ca-more" data-pe-visto="' + esc(o.k) + '">Ya lo pensé</button></div></article>';
    }).join('') + (O.estado === 'espera' ? buscandoHtml('Leyendo tu hilo completo para ver si algo se contradice…') : O.estado === 'falla' ? '<p class="pe-nota">Por ahora solo pude revisar fechas, lados y palabras. Para buscar contradicciones necesito el modelo de IA más completo, y no está disponible en este momento.</p>' : l.length ? '' : '<p class="pe-nota">No veo nada más que revisar. Eso no prueba que tu conclusión sea cierta: abre las fuentes antes de compartir.</p>') +
      (O.estado === 'espera' ? '' : '<div class="ca-actions pe-fin"><a class="clio-btn clio-btn--primary" href="' + ruta('compartir') + '">Armar mi resultado para compartir</a></div>') + '</section>';
  }
  function pedirRevision() {
    var m = document.getElementById('peVeoM'), t = document.getElementById('peVeo'); R.veo = t.value.trim(); if (R.veo.length < 10) { m.textContent = 'Escribe primero qué ves al juntar las fichas.'; t.focus(); return; }
    function llave(o) { return o.tipo + '|' + o.ficha + '|' + (o.v || o.t.slice(0, 40)); }
    var H = { hilo: R.hilo, veo: R.veo, publico: R.publico }, O = R.obs = { estado: 'espera', l: P.revisar(R.E, H).map(function (o) { o.k = llave(o); return o; }) }, mia = R, mesa = P.GRUPOS.reduce(function (l, k) { return l.concat(R.E.grupos[k].fichas); }, []).filter(function (i) { return !enHilo(i); });
    function limpio(e, une) { var x = { une: une || '' }; ['id', 'n', 'cita', 'que', 'quien', 'tipo', 'ini', 'fin', 'anio', 'mes', 'publicada', 'clase', 'medio'].forEach(function (k) { if (e[k] !== undefined) x[k] = e[k]; }); return x; }
    guardar(); pintarHilo(); irA('peObs');
    api('/periodista/paso', { method: 'POST', body: { paso: 'observar', pregunta: R.q, caso: R.caso.nombre, veo: R.veo, hilo: R.hilo.map(function (x) { return limpio(ev(x.id), x.une); }), mesa: mesa.slice(0, 14).map(function (i) { return limpio(ev(i)); }) } }).then(function (r) {
      // Primero las contradicciones; al final, lo que está bien logrado.
      var ia = r.observaciones.filter(function (o) { return !(o.tipo === 'logica' && O.l.some(function (y) { return y.tipo === 'logica'; })); }).map(function (o) { o = { tipo: o.tipo, ficha: o.ficha, t: o.texto, ia: true }; o.k = llave(o); return o; });
      O.l = ia.filter(function (o) { return o.tipo !== 'fuerte'; }).concat(O.l, ia.filter(function (o) { return o.tipo === 'fuerte'; })); O.estado = 'listo';
    }, function () { O.estado = 'falla'; }).then(function () { if (R !== mia || R.obs !== O) return; guardar(); var d = document.getElementById('peO'); if (d) d.innerHTML = obsHtml(); });
  }

  /* ---------- 4. el mapa de la mesa ---------- */
  function pintarMapa() {
    if (!vivo) trabajar(); var U = {}; UNE.forEach(function (u) { U[u[0]] = u[1]; });
    root.innerHTML = '<div class="ca pe"><a class="ca-back" href="' + ruta() + '">← Volver a la mesa</a>' + cabeza() + '<h1>Mapa de la mesa</h1><p class="ca-lead">Todas las ideas que encontramos. Las de tu hilo llevan su número. Toca una para ver su ficha.</p>' + (R.E.fin ? '' : '<p class="ca-help">Todavía estoy buscando: el mapa va a crecer.</p>') +
      '<div class="cx-mapa pe-mapa"><p class="cx-raiz" data-no-i18n>' + esc(R.caso.nombre || R.q) + '</p>' + P.GRUPOS.map(function (k) {
        var l = R.E.grupos[k].fichas.map(ev).filter(Boolean).sort(function (a, b) { return a.ini.localeCompare(b.ini); }); if (!l.length) return '';
        return '<section class="pe-rama"><h2>' + TITULO[k] + '</h2><ul class="cx-ramas">' + l.map(function (e) {
          var h = enHilo(e.id), s = h && R.hilo[h], x = s && ev(s.id);
          return '<li class="pe-nodo pe-f--' + claseDe(e) + '"><button type="button" data-pe-ir="' + e.id + '"><span class="pe-sub">' + (h ? '<b class="pe-num" data-no-i18n>' + h + '</b> ' : '') + cuando(e) + ' · <span data-no-i18n>' + esc(e.medio) + '</span></span><b data-no-i18n lang="es">' + esc(X.corta(dicho(e), 130)) + '</b></button>' + (x ? '<p class="pe-rel"><span>' + (U[s.une] || 'Sigue con') + '</span> <button type="button" class="ca-more" data-pe-ir="' + s.id + '" data-no-i18n>' + (h + 1) + '. ' + esc(X.corta(dicho(x), 80)) + '</button></p>' : '') + '</li>';
        }).join('') + '</ul></section>';
      }).join('') + '</div>' + (R.hilo.length > 1 ? '<div class="ca-actions"><a class="clio-btn clio-btn--primary" href="' + ruta('hilo') + '">Armar mi hilo</a></div>' : '') + '</div>';
  }
  function irFicha(id) {
    var k = P.GRUPOS.filter(function (g) { return R.E.grupos[g].fichas.indexOf(id) >= 0; })[0]; if (k && R.E.grupos[k].fichas.indexOf(id) > 3) R.mas[k] = 1;
    guardar(); R.ir = 'f-' + id; if (enRuta()) { grupos(); irA(R.ir); } else c.go(ruta());
  }

  /* ---------- 5. compartir ---------- */
  function conArticulo(o) { return (/^(superint|direcci|contralor|comisi|subsecret|municipal|seremi|fiscal|c[áa]mara|biblioteca|SMA|DGA|CNE|SEC|SISS|CMF|FNE)/i.test(o) ? 'la ' : /^(ministerio|servicio|instituto|consejo|tribunal|gobierno|senado|hospital)/i.test(o) ? 'el ' : '') + o; }
  function solicitud() {
    var l = R.hilo.map(function (x) { return ev(x.id); }).filter(Boolean).sort(function (a, b) { return a.ini.localeCompare(b.ini); }), a = l[0], b = l[l.length - 1], org = R.E.claves.organismo, f = function (e) { return e.anio ? 'el año ' + e.ini.slice(0, 4) : 'el ' + c.fechaEs(e.ini); };
    return 'Solicito copia de los documentos que muestren qué hizo ' + (org ? conArticulo(org) : 'este organismo') + ' entre ' + f(a) + ' y ' + f(b) + ' respecto de este caso: ' + (R.caso.nombre || R.q) + '.\n\nEn particular:\n1. La fecha en que conoció el siguiente antecedente, y quién se lo informó: «' + X.corta(a.cita, 260) + '» (' + a.medio + ').\n2. Las inspecciones, medidas o respuestas que dio desde entonces.\n3. Si no hizo ninguna, la razón que quedó escrita.';
  }
  var FIRMA = 'El hilo y la conclusión son míos. Las fuentes las reunió y resumió Clío, de LogoDemocracy, con IA. Nadie más lo ha revisado.';
  function datos() {
    var U = { despues: 'Después: ', ala: 'Al mismo tiempo: ', pero: 'Pero: ', poreso: 'Por eso: ' }, sinV = !R.hilo.some(function (x) { var e = ev(x.id); return e && e.tipo === 'version'; });
    return { tema: R.caso.nombre || R.q, rotulo: 'Lo que veo', hip: R.veo, decision: '', firma: FIRMA, hallazgos: R.hilo.map(function (x, i) { var e = ev(x.id), f = e.anio ? e.ini.slice(0, 4) : c.fechaEs(e.ini); return { t: (i ? U[x.une] || '' : '') + dicho(e).replace(/[.\s]*$/, '') + ' (' + e.medio + ', ' + f + ')', s: 'contexto', u: [doc(e).url], f: e.medio }; }),
      falta: [sinV ? 'Aquí falta lo que responde la parte señalada.' : '', X.FALTA].filter(Boolean) };
  }
  function compartir() {
    var d = datos();
    root.innerHTML = '<div class="ca pe"><a class="ca-back" href="' + ruta('hilo') + '">← Volver a tu hilo</a><h1>Tu resultado para compartir</h1><div class="ca-note ca-note--warn">Va con tu nombre. Abre cada fuente antes de publicarlo.</div>' + (R.obs && R.obs.l.some(function (o) { return o.tipo !== 'fuerte' && !R.vistas[o.k]; }) ? '<p class="pe-nota">Te quedan observaciones por mirar. <a href="' + ruta('hilo') + '">Volver a revisarlas</a></p>' : !R.obs ? '<p class="pe-nota">Todavía no le pides a Clío que revise tu hilo. <a href="' + ruta('hilo') + '">Pedir la revisión</a></p>' : '') +
      '<div class="ca-ex" role="group" aria-label="Formato">' + [['breve', 'Publicación breve'], ['hilo', 'Hilo'], ['video', 'Guion de video']].map(function (f) { return '<button class="ca-chip" type="button" data-pe-formato="' + f[0] + '" aria-pressed="' + (R.formato === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      '<label class="ca-lab" for="peTxt">Tu borrador</label><textarea id="peTxt" class="ca-cont-txt" data-no-i18n>' + esc(X.texto(R.formato, d)) + '</textarea><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-pe-a="copiar">Copiar el texto</button>' + (navigator.share ? '<button class="clio-btn" type="button" data-pe-a="enviar">Compartir</button>' : '') + '</div><p class="ca-save" id="peTxtM" aria-live="polite" style="text-align:start"></p>' +
      LDLamina.html('crLam') + LDHistoria.html('crHis') +
      '<section class="ct-p"><h2>¿Te falta un dato que no está publicado?</h2><p>Puedes preguntarlo por Ley de Transparencia: tienen 20 días hábiles para responder.</p><div class="ca-actions"><button class="clio-btn" type="button" data-pe-a="solicitud">Copiar una solicitud lista</button><a class="clio-btn" href="https://www.portaltransparencia.cl" target="_blank" rel="noopener">Portal de Transparencia ↗</a></div><p class="ca-save" id="peSolM" aria-live="polite" style="text-align:start"></p></section>' +
      '<section class="ct-p"><h2>¿Tienes una hora o más?</h2><p>Puedes seguir con una investigación completa, con tu cuaderno y todas las fuentes.</p><div class="ca-actions"><a class="clio-btn" href="#tema/' + encodeURIComponent(R.caso.nombre || R.q) + '">Investigar paso a paso</a></div></section><section class="ct-p" id="crOp"></section></div>';
    var dl = { titulo: X.corta(d.tema, 160), sub: X.corta(d.hip, 160), puntos: d.hallazgos.slice(0, 8).map(function (x) { return { t: X.corta(x.t, 420), f: x.f }; }), cruce: '', falta: 'Lo que no se sabe: ' + d.falta[0], pie: 'Hilo propio, fuentes reunidas con IA · Clío, LogoDemocracy · Sin revisión' };
    LDLamina.montar(root, 'crLam', dl); LDHistoria.montar(root, 'crHis', dl); c.opinion();
  }

  /* ---------- acciones ---------- */
  function pedir(t) { if (!vivo) trabajar(); if (R.E.pedidos.some(function (p) { return p.estado === 'espera'; })) return; vivo.pedido(t).then(function () { guardar(); refrescar(); }); refrescar(); var s = document.getElementById('peP'); if (s && s.lastElementChild) s.lastElementChild.scrollIntoView({ block: 'start' }); }
  // Al elegir fichas, el hilo parte ordenado por fecha: moverlas es decisión de la persona.
  function alHilo(id) {
    var k = enHilo(id); if (k) { R.hilo.splice(k - 1, 1); return; }
    var e = ev(id), i = 0; if (R.obs) i = R.hilo.length; else while (i < R.hilo.length && ev(R.hilo[i].id).ini <= e.ini) i++; R.hilo.splice(i, 0, { id: id, une: '' });
  }
  root.addEventListener('submit', function (x) {
    if (x.target.id === 'peCasoF') { x.preventDefault(); var n = limpia(document.getElementById('peCaso').value).slice(0, 90); if (n.length > 7) empezar({ nombre: n, empresas: [] }); }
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
    if (t.hasAttribute('data-pe-h')) { id = t.getAttribute('data-pe-h'); alHilo(id); guardar(); if (enRuta('hilo')) { pintarHilo(); return irA('h-' + id); } grupos(); var y = root.querySelector('[data-pe-h="' + id + '"]'); if (y) y.focus({ preventScroll: true }); return; }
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
    if (a === 'otra') { R.falla = ''; return pintar(); }
    if (a === 'revisar') return pedirRevision();
    if (a === 'solicitud') { var so = document.getElementById('peSolM'); return void navigator.clipboard.writeText(solicitud()).then(function () { so.textContent = 'Solicitud copiada. Léela antes de enviarla.'; }, function () { so.textContent = solicitud(); }); }
    if (a === 'copiar') return void navigator.clipboard.writeText(tx.value).then(function () { m.textContent = 'Texto copiado.'; }, function () { tx.select(); m.textContent = 'No se pudo copiar. El texto quedó seleccionado: cópialo con el teclado.'; });
    if (a === 'enviar') return void navigator.share({ title: R.caso.nombre || R.q, text: tx.value }).catch(function () {});
  });
  window.addEventListener('hashchange', function () { if (R && R.ir) setTimeout(function () { if (R && R.ir && enRuta()) { irA(R.ir); R.ir = ''; } }, 60); });
  return { ver: ver };
};

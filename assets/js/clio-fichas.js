/* =========================================================
   Clío · La investigación con un periodista (función «clio-rapida»)
     #investigar/<inquietud>            el periodista dice qué entendió y propone casos; al elegir uno, investiga
     #investigar/<inquietud>/~mapa      las ideas fuerza: qué vino antes, qué contradice y qué pone a prueba a qué
     #investigar/<inquietud>/~compartir el resultado, con las fichas que la persona guardó
   No es un chat: lo que manda son las fuentes. Cada ficha dice de qué clase es, quién lo dice, cuándo y por qué se buscó ahí.
   Los grupos aparecen de a uno. Mientras la persona lee, clio-periodista.js arma el siguiente.
   Las pautas del oficio están escritas aquí, no las inventa la IA. Los textos que vienen de las fuentes no se traducen.
   ========================================================= */
window.ClioFichas = function (c) {
  'use strict';
  var esc = c.esc, api = c.api, root = c.root, X = window.LDCruces, P = window.ClioPeriodista, CLAVE = 'clio-periodista', LIBRE = 'clio-rapida-libre', R = null, vivo = null;
  var CLASE = { oficial: 'Documento oficial', registro: 'Registro público', estudio: 'Universidad o centro de estudios', prensa: 'Prensa', version: 'Versión de una de las partes' };
  var TITULO = { ahora: 'Qué está pasando', aviso: '¿Alguien lo advirtió antes?', control: 'Qué hizo quien debía controlar', version: 'Qué responden y qué dicen los estudios', turno: 'Ahora tú', explica: 'La pregunta que queda' };
  var VOZ = {
    ahora: 'Parto por la prensa. Me dice qué pasó y a quién nombrar. Es la pista, no la prueba.',
    aviso: 'Un periodista siempre pregunta lo mismo: ¿alguien lo sabía antes? Busqué hacia atrás, con los nombres que encontré en la prensa.',
    control: 'La prensa cuenta; el documento prueba. Por eso fui a los organismos públicos y a los registros.',
    version: 'Toca escuchar a la parte señalada y a quien estudió el problema. Lo que importa es si se puede comprobar.',
    turno: 'Pon juntos estos dos datos y mira qué ves. Después te digo qué veo yo.',
    explica: 'Esto es lo más importante que dejan los datos. Todavía no tiene respuesta.' };
  var ESPERA = { ahora: 'Leyendo las noticias más recientes…', aviso: 'Buscando avisos anteriores…', control: 'Abriendo documentos de los organismos públicos…', version: 'Buscando qué responde la parte señalada…', turno: 'Juntando los datos…', explica: 'Comparando explicaciones y revisando cada frase…' };
  var NADA = {
    ahora: 'No encontré noticias recientes sobre esto. Eso no prueba que no pase: puede ser algo de tu barrio que la prensa no ha contado.',
    aviso: 'Busqué avisos en la prensa de los tres años anteriores y no encontré ninguno con fecha segura. Eso no prueba que no existan.',
    control: 'No encontré documentos ni registros que digan qué hizo quien debía controlar. Puedes preguntarlo por Ley de Transparencia: tienen 20 días hábiles para responder.',
    version: 'No encontré qué responde la parte señalada ni un estudio que haya medido esto. Tenlo en cuenta: falta escuchar un lado.',
    turno: 'Esta vez no hay dos datos que valga la pena juntar. Prefiero decírtelo antes que forzarlo.',
    explica: 'Con estos datos no alcanzo a proponerte explicaciones con respaldo. Mira las fichas y saca tu propia conclusión.' };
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
    if (R.E) { Object.keys(R.E.botones).forEach(function (k) { if (R.E.botones[k].estado === 'espera') delete R.E.botones[k]; }); R.E.pedidos = R.E.pedidos.filter(function (p) { return p.estado !== 'espera'; }); }
    return true;
  }
  function libre(q) { if (c.token()) return true; try { var u = localStorage.getItem(LIBRE); return !u || u === q; } catch (e) { return true; } }
  function usarLibre() { if (!c.token()) try { localStorage.setItem(LIBRE, R.q); } catch (e) {} }

  /* ---------- 1. qué entendió ---------- */
  function ver(a) {
    var u = partes(a), q = u.q; if (q.length < 5) return c.go('#');
    if (!LDModulos.activo('clio-rapida') || c.pais.actual() !== LDPaises.BASE) return location.replace('#tema/' + encodeURIComponent(q));
    if (!libre(q)) return pedirCuenta(q);
    if (!traer(q)) { R = { q: q, casos: null, caso: null, E: null, paso: 1, ab: {}, guardadas: {}, turno: '', elige: -1, cambia: '', formato: 'breve' }; vivo = null; }
    if (u.p === 'mapa' && R.E) return pintarMapa();
    if (u.p === 'compartir' && R.E && fichasClave().length) return compartir();
    if (u.p) return location.replace(ruta());
    if (R.caso) return pintar();
    pintarCasos(); if (!R.casos) buscarCasos();
  }
  function pedirCuenta(q) {
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Ya hiciste tu primera investigación</h1><div class="ca-read-q" data-no-i18n>' + esc(q) + '</div>' +
      '<p class="ca-lead">Para empezar otra, inicia sesión. Es gratis, y con tu clave de Groq tienes tu propio crédito.</p><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-act="login">Iniciar sesión</button></div></div>';
  }
  function cabeza() { return '<p class="pe-quien"><b>Quién debía controlarlo</b> <span>Periodista con inteligencia artificial</span></p>'; }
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
        '<ol class="pe-metodo"><li><b>La prensa me da la pista.</b> <span>Qué pasó y a quién nombrar.</span></li><li><b>El documento me da la prueba.</b> <span>Voy a los organismos públicos y a los registros a comprobarlo.</span></li><li><b>Un estudio me ayuda a entender.</b> <span>Alguien ya investigó este problema con método.</span></li><li><b>Tú decides.</b> <span>Puedes tocar cualquier dato para profundizar y pedirme otra cosa cuando quieras.</span></li></ol>'
        : (R.error ? '<div class="ca-note ca-note--warn"><p>' + esc(R.error) + '</p></div>' : '') +
          (l.length ? '<p class="ca-lead">¿Hablamos de uno de estos casos? Con un caso concreto llego más lejos.</p><div class="cr-temas cr-an cr-casos">' + l.map(function (x, k) { return '<button class="clio-btn" type="button" data-pe-caso="' + k + '"><span><b data-no-i18n>' + esc(x.nombre) + '</b><span class="cr-frase"><span>Noticias: ' + x.n + '</span>' + (x.nueva ? ' · <span>Última:</span> <span data-no-i18n>' + c.fecha(x.nueva.fecha) + ', ' + esc(x.nueva.medio) + '</span>' : '') + '</span></span></button>'; }).join('') + '</div>'
            : '<p class="ca-lead">No encontré un caso que se repita en la prensa. Dime uno, o investigo el tema en general.</p>') +
          '<form id="peCasoF"><label class="ca-lab" for="peCaso">Es otro caso</label><input type="text" id="peCaso" minlength="8" maxlength="90" required placeholder="' + esc(window.LDI18N ? LDI18N.t('Con el lugar, la empresa o la fecha') : 'Con el lugar, la empresa o la fecha') + '"><div class="ca-actions"><button class="clio-btn" type="submit">Investigar este caso</button></div></form>' +
          '<div class="cr-temas cr-otras"><button class="clio-btn" type="button" data-pe-caso="general">Investiga el tema en general</button></div>') + '</div>';
  }

  /* ---------- 2. la investigación ---------- */
  function empezar(caso) { R.caso = caso; R.E = null; vivo = turnoDe = null; R.paso = 1; R.ab = {}; R.guardadas = {}; R.turno = ''; R.elige = -1; R.cambia = ''; guardar(); pintar(); window.scrollTo(0, 0); }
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

  function botones(e) {
    var k = claseDe(e), l = [];
    if (k === 'version') l.push(['comprueba', '¿Se puede comprobar?'], ['contrario', '¿Quién dice lo contrario?']);
    if (e.lobby) l.push(['lobby', 'De qué hablaron']);
    l.push(['cita', e.lobby ? 'Lo que dice el registro' : 'Frase exacta'], ['porque', '¿Por qué aquí?'], ['leer', 'Cómo leerla']);
    return l;
  }
  function abierto(e, b) {
    var d = doc(e), x = R.E.botones[e.id], s;
    if (b === 'porque') return '<p>' + esc(d.porque || '') + '</p>';
    if (b === 'leer') return '<p><b>' + LEER[claseDe(e)][0] + '</b></p><p>' + LEER[claseDe(e)][1] + '</p>';
    if (b === 'cita') return '<p class="pe-cita" data-no-i18n lang="es">«' + esc(e.cita) + '»</p>' + (e.quien ? '<p class="pe-sub"><span>Lo dice o lo hizo:</span> <span data-no-i18n>' + esc(e.quien) + '</span></p>' : '') + '<p class="pe-sub">' + (d.clase === 'registro' ? '' : d.abierta ? 'Abrí la página: la frase y la fecha salen de ahí.' : 'No pude abrir la página. El texto me lo entregó el buscador: ábrela antes de compartir.') + '</p><p><a href="' + esc(d.url) + '" target="_blank" rel="noopener">Abrir el original ↗</a></p>';
    if (b === 'lobby') return '<ul class="ct-hechos">' + e.lobby.map(function (r) { return '<li><span class="ca-date">' + c.fecha(r.fecha) + '</span> <span data-no-i18n lang="es">' + esc(X.corta(r.con, 130)) + (r.materia ? '. «' + esc(X.corta(r.materia, 200)) + '»' : '') + '</span> <a href="https://www.infolobby.cl/Ficha/Audiencia/' + esc(r.id) + '" target="_blank" rel="noopener">InfoLobby ↗</a></li>'; }).join('') + '</ul><p class="pe-sub">Reunirse con una autoridad es legal y no prueba nada por sí solo.</p>';
    if (!x || x.estado === 'espera') return '<p class="pe-sub">Lo estoy comparando con las otras fuentes…</p>';
    if (x.estado === 'falla') return '<p>Ahora no pude compararlo.</p><button class="clio-btn" type="button" data-pe-otra="' + e.id + '">Volver a intentar</button>';
    var fs = {}; R.E.docs.forEach(function (y) { fs[y.medio] = 1; }); s = '<p>No, con lo que tengo. <span>Lo comparé con textos de estas fuentes:</span> <span data-no-i18n>' + esc(Object.keys(fs).filter(function (m) { return m !== d.medio; }).slice(0, 6).join(', ')) + '</span>.</p>';
    if (b === 'comprueba') return x.comprueba.respuesta === 'no' ? s : '<p><b>' + (x.comprueba.respuesta === 'si' ? 'Sí.' : 'En parte.') + '</b> <span data-no-i18n>' + esc(x.comprueba.texto) + '</span></p>' + x.comprueba.base.map(ev).filter(Boolean).map(mini).join('');
    var o = x.contrario && ev(x.contrario); return o ? '<p><b data-no-i18n>' + esc(o.quien || o.medio) + '</b></p>' + mini(o) : '<p>No encontré a nadie que sostenga lo contrario sobre este punto. Eso no significa que todos estén de acuerdo.</p>';
  }
  function ficha(id) {
    var e = ev(id); if (!e) return ''; var k = claseDe(e), ab = R.ab[id], d = doc(e), g = !!R.guardadas[id];
    return '<article class="pe-f pe-f--' + k + '" id="f-' + id + '"><p class="pe-k">' + CLASE[k] + '</p><h3 data-no-i18n lang="es">' + esc(dicho(e)) + '</h3><p class="pe-sub"><span data-no-i18n>' + esc(d.medio || '') + '</span> · ' + cuando(e) + '</p>' +
      '<div class="pe-b">' + botones(e).map(function (b) { return '<button type="button" data-pe-b="' + b[0] + '" data-pe-f="' + id + '" aria-expanded="' + (ab === b[0]) + '" aria-controls="x-' + id + '">' + b[1] + '</button>'; }).join('') + '</div>' +
      '<div class="pe-x" id="x-' + id + '"' + (ab ? '' : ' hidden') + '>' + (ab ? abierto(e, ab) : '') + '</div>' +
      '<div class="pe-pie"><button type="button" class="ca-more" data-pe-g="' + id + '" aria-pressed="' + g + '">' + (g ? '✓ Guardada' : 'Guardar') + '</button>' + (e.hilo ? '' : '<button type="button" class="ca-more" data-pe-hilo="' + id + '">Buscar más sobre esto</button>') + '</div></article>';
  }
  function buscandoHtml(t) { return '<p class="pe-busca" role="status"><i aria-hidden="true"></i><span>' + t + '</span></p>'; }

  var RESP = {
    tiempo: [['tiempo', 'Hubo tiempo para actuar'], ['azar', 'Que una cosa venga antes no prueba nada'], ['falta', 'Me falta un dato']],
    versiones: [['a', 'Me convence más el primero'], ['b', 'Me convence más el segundo'], ['falta', 'Me falta un dato']] };
  function veo(T) {
    if (T.tipo === 'versiones') return R.turno === 'falta' ? 'Buena respuesta. Pregúntate cuál de los dos se puede medir: por ahí conviene seguir.' : 'Bien. Ahora haz el ejercicio más difícil: ¿qué dato te haría cambiar de opinión?';
    return { tiempo: 'Yo veo lo mismo. La pregunta que sigue es qué se hizo en ese tiempo, y quién debía hacerlo.', azar: 'Tienes razón: que algo venga antes no prueba que sea la causa. Por eso hay que mirar qué decía el aviso y quién lo recibió.', falta: 'Buena pista. A mí también: quién recibió el aviso y qué hizo con él. Muchas veces eso no está publicado y hay que pedirlo.' }[R.turno] || '';
  }
  function turnoHtml() {
    var T = R.E.turno, a = ev(T.a), b = ev(T.b); if (!a || !b) return '<p>' + NADA.turno + '</p>';
    return '<ul class="ct-tiempo pe-dos">' + [a, b].map(function (e) { return '<li class="ct-pt"><div class="ct-pt-m"><span class="ct-tipo">' + (T.tipo === 'tiempo' ? cuando(e) : '<span data-no-i18n>' + esc(e.quien || e.medio) + '</span>') + '</span></div><p data-no-i18n lang="es">' + esc(dicho(e)) + '</p></li>'; }).join('') + '</ul><p class="pe-preg">¿Qué ves al juntarlos?</p>' +
      '<div class="ca-ex" role="group" aria-label="Tu respuesta">' + RESP[T.tipo].map(function (o) { return '<button type="button" class="ca-chip" data-pe-turno="' + o[0] + '" aria-pressed="' + (R.turno === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>' +
      '<div aria-live="polite">' + (R.turno ? '<blockquote class="cr-tutor">' + (T.lapso ? '<p><span>Entre los dos pasaron:</span> <b data-no-i18n>' + esc(T.lapso) + '</b>.</p>' : '') + '<p>' + veo(T) + '</p></blockquote>' : '') + '</div>';
  }
  // La arma el código con las fechas encontradas: no depende de la IA.
  function conArticulo(o) { return (/^(superint|direcci|contralor|comisi|subsecret|municipal|seremi|fiscal|c[áa]mara|biblioteca|SMA|DGA|CNE|SEC|SISS|CMF|FNE)/i.test(o) ? 'la ' : /^(ministerio|servicio|instituto|consejo|tribunal|gobierno|senado|hospital)/i.test(o) ? 'el ' : '') + o; }
  function cierreHtml() {
    var C = R.E.cierre; if (!C) return R.E.falta ? '<p class="pe-falta"><b>Lo que falta saber:</b> <span data-no-i18n>' + esc(R.E.falta) + '</span></p>' : '';
    var a = ev(C.a), b = ev(C.b); if (!a || !b) return ''; var m = C.medio.map(ev).filter(Boolean);
    return '<div class="pe-cierre"><p class="pe-grande">' + (C.org ? '<span>¿Qué hizo</span> <span data-no-i18n>' + esc(conArticulo(C.org)) + '</span> <span>en ese tiempo?</span>' : 'Quien debía controlarlo, ¿qué hizo en ese tiempo?') + '</p><p><span>Desde el aviso hasta que empezó el problema pasaron:</span> <b data-no-i18n>' + esc(C.lapso) + '</b> (' + cuando(a) + ' – ' + cuando(b) + ').</p>' +
      (m.length ? '<p>Esto es lo que encontré entre medio:</p><ul class="ct-hechos">' + m.map(function (e) { return '<li><span class="ca-date">' + cuando(e) + '</span> <span data-no-i18n lang="es">' + esc(dicho(e)) + '</span> <a href="' + esc(doc(e).url) + '" target="_blank" rel="noopener" data-no-i18n>' + esc(e.medio) + ' ↗</a></li>'; }).join('') + '</ul>' : C.busco ? '<p>Busqué qué medidas se tomaron entre medio y no encontré ninguna. Eso no prueba que no existan.</p>' : '<p>No pude buscar qué medidas se tomaron entre medio.</p>') +
      '<p>Puedes preguntarlo por Ley de Transparencia: tienen 20 días hábiles para responder.</p><div class="ca-actions"><button class="clio-btn" type="button" data-pe-a="solicitud">Copiar una solicitud lista</button><a class="clio-btn" href="https://www.portaltransparencia.cl" target="_blank" rel="noopener">Portal de Transparencia ↗</a></div><p class="ca-save" id="peSolM" aria-live="polite" style="text-align:start"></p></div>';
  }
  function solicitud() {
    var C = R.E.cierre, a = ev(C.a), b = ev(C.b), f = function (e) { return e.anio ? 'el año ' + e.ini.slice(0, 4) : 'el ' + c.fechaEs(e.ini); };
    return 'Solicito copia de los documentos que muestren qué hizo ' + (C.org ? conArticulo(C.org) : 'este organismo') + ' entre ' + f(a) + ' y ' + f(b) + ' respecto de este caso: ' + (R.caso.nombre || R.q) + '.\n\nEn particular:\n1. La fecha en que recibió el siguiente antecedente, y quién lo envió: «' + X.corta(a.cita, 260) + '» (' + a.medio + ').\n2. Las inspecciones, medidas o respuestas que dio desde entonces.\n3. Si no hizo ninguna, la razón que quedó escrita.';
  }
  function explicaHtml() {
    var x = R.E.expl; if (!x) return '';
    return '<h3 class="pe-h3">¿Qué lo explica mejor?</h3><p class="pe-sub">Estas explicaciones compiten. Ninguna está probada.</p>' + (x.tension ? '<p class="pe-tension" data-no-i18n>' + esc(x.tension) + '</p>' : '') + '<div class="pe-ex" role="radiogroup" aria-label="¿Con cuál te quedas?">' + x.explicaciones.map(function (y, k) {
      return '<div class="pe-ex-i"><button type="button" role="radio" aria-checked="' + (R.elige === k) + '" data-pe-elige="' + k + '"><b data-no-i18n>' + esc(y.nombre) + '</b><span data-no-i18n>' + esc(y.texto) + '</span></button><p class="pe-sub"><span>Se apoya en:</span> ' + y.base.map(ev).filter(Boolean).map(function (e) { return '<a href="' + esc(doc(e).url) + '" target="_blank" rel="noopener" data-no-i18n>' + esc(e.medio) + ' ↗</a>'; }).join(' ') + '</p></div>';
    }).join('') + '</div>' + (x.falta ? '<p class="pe-falta"><b>Lo que falta saber:</b> <span data-no-i18n>' + esc(x.falta) + '</span></p>' : '') +
      '<p class="ca-help">Que alguien reciba cargos o una denuncia no significa que sea culpable.</p>' +
      (R.elige >= 0 ? '<label class="ca-lab" for="peCambia">¿Qué dato te haría cambiar de opinión? (opcional)</label><textarea id="peCambia" class="ca-cont-corto" rows="2" maxlength="300">' + esc(R.cambia) + '</textarea>' : '');
  }
  function cuerpo(k) {
    var G = R.E.grupos[k]; if (G.estado === 'espera') return buscandoHtml(ESPERA[k]);
    if (k === 'explica') return cierreHtml() + (G.estado === 'listo' ? explicaHtml() : G.estado === 'falla' ? '<div class="ca-note"><p>Para proponerte explicaciones necesito el modelo de IA más completo y ahora no tiene cupo. Prefiero decírtelo antes que mostrarte algo flojo.</p></div>' : R.E.cierre ? '' : '<p>' + NADA.explica + '</p>');
    if (G.estado === 'nada') return '<p>' + NADA[k] + '</p>';
    if (G.estado === 'falla') return '<div class="ca-note"><p>Algunas búsquedas o lecturas fallaron, así que no puedo decirte si hay algo aquí. Prueba de nuevo en un rato.</p></div>';
    if (k === 'turno') return turnoHtml();
    // Si falta un lado, se dice: así nadie toma la ausencia por respuesta.
    var nota = k !== 'version' ? '' : R.E.sinVersion ? '<p class="pe-nota">Busqué la respuesta de la parte señalada y no la encontré. Tenlo en cuenta: falta escuchar un lado.</p>' : R.E.sinEstudio ? '<p class="pe-nota">Busqué un estudio que haya medido o analizado esto y no lo encontré. Las noticias de universidades no cuentan como estudio.</p>' : '';
    return G.fichas.map(ficha).join('') + nota;
  }
  function sigueHtml(k, n) {
    if (n < P.GRUPOS.length) { var s = P.GRUPOS[n], T = { aviso: '¿Alguien lo advirtió antes?', control: '¿Qué hizo quien debía controlar?', version: '¿Qué responden y qué dicen los estudios?', turno: 'Juntar dos datos', explica: '¿Qué pregunta queda?' }; return '<div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-pe-sigue="' + (n + 1) + '">' + T[s] + '</button></div>'; }
    return '';
  }
  function pedidosHtml() {
    return R.E.pedidos.map(function (p) { return '<section class="pe-g"><h2 data-no-i18n>' + esc(p.texto) + '</h2>' + (p.estado === 'espera' ? buscandoHtml('Voy a buscarlo. Son unos 20 segundos: puedes seguir leyendo.') : p.estado === 'listo' ? p.fichas.map(ficha).join('') : '<p>' + (p.estado === 'nada' ? 'Busqué en la prensa y en los organismos públicos y no encontré nada que lo responda. Prueba con otras palabras.' : 'Ahora no pude buscarlo. Intenta de nuevo en un rato.') + '</p>') + '</section>'; }).join('');
  }
  function pie() {
    var hay = R.E.grupos.ahora.estado !== 'espera';
    return '<form id="pePideF" class="pe-pide"><label class="ca-lab" for="pePide">Pídele otra cosa al periodista</label><div class="pe-pide-l"><input type="text" id="pePide" minlength="4" maxlength="160" required placeholder="' + esc(window.LDI18N ? LDI18N.t('¿Y qué hizo la municipalidad?') : '¿Y qué hizo la municipalidad?') + '"><button class="clio-btn" type="submit">Buscar</button></div></form>' +
      '<div class="ca-actions pe-fin">' + (R.paso < P.GRUPOS.length ? '<button class="clio-btn" type="button" data-pe-sigue="' + P.GRUPOS.length + '">Muéstrame el resultado</button>' : '') + (hay ? '<a class="clio-btn" href="' + ruta('mapa') + '">Ver el mapa de ideas</a>' : '') +
      (R.paso >= P.GRUPOS.length && R.E.fin && fichasClave().length ? '<a class="clio-btn clio-btn--primary" href="' + ruta('compartir') + '">Armar mi resultado para compartir</a>' : '') + '</div>';
  }
  function pintar() {
    if (R.falla) { root.innerHTML = '<div class="ca pe"><a class="ca-back" href="#">← Clío</a>' + cabeza() + '<h1>No pude seguir</h1><div class="ca-note ca-note--warn"><p>' + esc(R.falla) + '</p></div><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-pe-a="otra">Volver a intentar</button></div></div>'; return; }
    if (!vivo) trabajar();
    root.innerHTML = '<div class="ca pe"><button class="ca-back ca-more" type="button" data-pe-a="caso">← Cambiar el caso</button>' + cabeza() + '<h1 class="cr-q" data-no-i18n>' + esc(R.caso.nombre || R.q) + '</h1><div id="peG"></div><div id="peP"></div><div id="peF"></div></div>';
    grupos(true);
  }
  var pintado = {};
  function grupos(todo) {
    var d = document.getElementById('peG'); if (!d || !R.E) return; if (todo) pintado = {};
    P.GRUPOS.slice(0, R.paso).forEach(function (k, n) {
      var s = document.getElementById('g-' + k); if (!s) { d.insertAdjacentHTML('beforeend', '<section class="pe-g" id="g-' + k + '"><h2 tabindex="-1">' + TITULO[k] + '</h2><p class="pe-voz"></p><div class="pe-c"></div><div class="pe-s"></div></section>'); s = document.getElementById('g-' + k); }
      var h = cuerpo(k), q = n === R.paso - 1 && R.E.grupos[k].estado !== 'espera' ? sigueHtml(k, n + 1) : '';
      s.querySelector('.pe-voz').textContent = R.E.grupos[k].estado === 'listo' && (k !== 'explica' || R.E.cierre) || R.E.grupos[k].estado === 'espera' || k === 'explica' && R.E.cierre ? (window.LDI18N ? LDI18N.t(VOZ[k]) : VOZ[k]) : ''; s.querySelector('.pe-voz').hidden = !s.querySelector('.pe-voz').textContent;
      // Solo se vuelve a escribir lo que cambió: la persona puede estar leyendo o escribiendo ahí.
      if (pintado[k] !== h) { pintado[k] = h; s.querySelector('.pe-c').innerHTML = h; } if (pintado['s' + k] !== q) { pintado['s' + k] = q; s.querySelector('.pe-s').innerHTML = q; }
    });
    [['peP', pedidosHtml()], ['peF', pie()]].forEach(function (x) { var s = document.getElementById(x[0]), i = s.querySelector('input'), v = i && i.value, f = i && document.activeElement === i; if (pintado[x[0]] === x[1]) return; pintado[x[0]] = x[1]; s.innerHTML = x[1]; if (v) { i = s.querySelector('input'); i.value = v; if (f) i.focus({ preventScroll: true }); } });
  }
  function refrescar() { if (enRuta() && R.caso) grupos(); }
  function irA(id) { var s = document.getElementById(id); if (!s) return; s.scrollIntoView({ block: 'start' }); var h = s.querySelector('h2, h3'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }

  /* ---------- 3. el mapa ---------- */
  function clave() { var l = []; P.GRUPOS.forEach(function (k) { l = l.concat(R.E.grupos[k].fichas); }); R.E.pedidos.forEach(function (p) { l = l.concat(p.fichas); }); return l; }
  // Lo que se comparte: lo guardado y, siempre, aquello en que se apoya la explicación elegida.
  function fichasClave() {
    var g = clave().filter(function (id) { return R.guardadas[id]; }), x = R.E.expl && R.E.expl.explicaciones[R.elige];
    if (!g.length) g = clave(); if (x) g = x.base.concat(g.filter(function (id) { return x.base.indexOf(id) < 0; }));
    return g.map(ev).filter(Boolean).slice(0, 8).sort(function (a, b) { return a.ini.localeCompare(b.ini); });
  }
  var REL = { antes: 'Vino antes que', contradice: 'Contradice a', prueba: 'Pone a prueba a', apoya: 'Apoya a' };
  function pintarMapa() {
    if (!vivo) trabajar();
    var rel = P.mapa(R.E), ids = clave(); rel.forEach(function (r) { [r.a, r.b].forEach(function (i) { if (ids.indexOf(i) < 0) ids.push(i); }); });
    var l = ids.map(ev).filter(Boolean), ramas = [['aviso', 'Avisos'], ['accion', 'Lo que hizo la autoridad'], ['version', 'Lo que responde la parte señalada'], ['estudio', 'Lo que dicen los estudios'], ['hecho', 'Lo que pasó']], de = function (e) { return doc(e).clase === 'estudio' ? 'estudio' : e.tipo === 'dicho' ? 'hecho' : e.tipo; };
    root.innerHTML = '<div class="ca pe"><a class="ca-back" href="' + ruta() + '">← Volver a la investigación</a>' + cabeza() + '<h1>Mapa de ideas</h1><p class="ca-lead">Las ideas principales y cómo se relacionan. Toca una para ver su ficha.</p>' + (R.E.fin ? '' : '<p class="ca-help">Todavía estoy buscando: el mapa va a crecer.</p>') +
      '<div class="cx-mapa pe-mapa"><p class="cx-raiz" data-no-i18n>' + esc(R.caso.nombre || R.q) + '</p>' + ramas.map(function (r) {
        var h = l.filter(function (e) { return de(e) === r[0]; }).sort(function (a, b) { return a.ini.localeCompare(b.ini); }); if (!h.length) return '';
        return '<section class="pe-rama"><h2>' + r[1] + '</h2><ul class="cx-ramas">' + h.map(function (e) {
          var s = rel.filter(function (x) { return x.a === e.id; });
          return '<li class="pe-nodo pe-f--' + claseDe(e) + '"><button type="button" data-pe-ir="' + e.id + '"><span class="pe-sub">' + cuando(e) + ' · <span data-no-i18n>' + esc(e.medio) + '</span></span><b data-no-i18n lang="es">' + esc(X.corta(dicho(e), 130)) + '</b></button>' + s.map(function (x) { return '<p class="pe-rel pe-rel--' + x.tipo + '"><span>' + REL[x.tipo] + '</span> <button type="button" class="ca-more" data-pe-ir="' + x.b + '" data-no-i18n>' + esc(X.corta(dicho(ev(x.b)), 90)) + '</button></p>'; }).join('') + '</li>';
        }).join('') + '</ul></section>';
      }).join('') + '</div>' + (rel.length ? '' : '<p class="ca-help">Todavía no hay relaciones comprobadas entre estas ideas.</p>') + '</div>';
  }
  // Desde el mapa, una idea lleva a su ficha. Si no estaba a la vista, se agrega.
  function irFicha(id) {
    var k = P.GRUPOS.map(function (g, n) { return R.E.grupos[g].fichas.indexOf(id) >= 0 ? n + 1 : 0; }).filter(Boolean)[0];
    if (k) R.paso = Math.max(R.paso, k); else if (!R.E.pedidos.some(function (p) { return p.fichas.indexOf(id) >= 0; })) R.E.pedidos.push({ texto: 'Desde el mapa', estado: 'listo', fichas: [id] });
    guardar(); R.ir = 'f-' + id; if (enRuta()) { grupos(); irA(R.ir); } else c.go(ruta());
  }

  /* ---------- 4. compartir ---------- */
  function datos() {
    var x = R.E.expl, y = x && x.explicaciones[R.elige];
    return { tema: R.caso.nombre || R.q, hip: y ? y.nombre + '. ' + y.texto : 'Todavía no me decido por una explicación', decision: '', ia: true, hallazgos: fichasClave().slice(0, 8).map(function (e) { var f = e.anio ? e.ini.slice(0, 4) : c.fechaEs(e.ini); return { t: dicho(e).replace(/[.\s]*$/, '') + ' (' + e.medio + ', ' + f + ')', s: 'contexto', u: [doc(e).url], f: e.medio }; }),
      falta: [R.E.cierre ? 'Qué hizo ' + (R.E.cierre.org ? conArticulo(R.E.cierre.org) : 'quien debía controlarlo') + ' en ese tiempo: ' + R.E.cierre.lapso + ' entre el aviso y el comienzo del problema.' : '', x && x.falta, R.cambia ? 'Lo que me haría cambiar de opinión: ' + R.cambia : '', X.FALTA].filter(Boolean) };
  }
  function compartir() {
    var d = datos();
    root.innerHTML = '<div class="ca pe"><a class="ca-back" href="' + ruta() + '">← Volver a la investigación</a><h1>Tu resultado para compartir</h1><div class="ca-note ca-note--warn">Nadie del equipo lo revisó. Abre cada fuente y corrige el texto antes de publicarlo con tu nombre.</div>' +
      '<div class="ca-ex" role="group" aria-label="Formato">' + [['breve', 'Publicación breve'], ['hilo', 'Hilo'], ['video', 'Guion de video']].map(function (f) { return '<button class="ca-chip" type="button" data-pe-formato="' + f[0] + '" aria-pressed="' + (R.formato === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      '<label class="ca-lab" for="peTxt">Tu borrador</label><textarea id="peTxt" class="ca-cont-txt" data-no-i18n>' + esc(X.texto(R.formato, d)) + '</textarea><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-pe-a="copiar">Copiar el texto</button>' + (navigator.share ? '<button class="clio-btn" type="button" data-pe-a="enviar">Compartir</button>' : '') + '</div><p class="ca-save" id="peTxtM" aria-live="polite" style="text-align:start"></p>' +
      LDLamina.html('crLam') + LDHistoria.html('crHis') + '<section class="ct-p"><h2>¿Tienes una hora o más?</h2><p>Puedes seguir con una investigación completa, con tu cuaderno y todas las fuentes.</p><div class="ca-actions"><a class="clio-btn" href="#tema/' + encodeURIComponent(R.caso.nombre || R.q) + '">Investigar paso a paso</a></div></section><section class="ct-p" id="crOp"></section></div>';
    var dl = { titulo: X.corta(d.tema, 160), sub: X.corta(d.hip, 160), puntos: d.hallazgos.map(function (x) { return { t: X.corta(x.t, 420), f: x.f }; }), cruce: '', falta: 'Lo que no se sabe: ' + d.falta[0], pie: 'Con IA y fuentes públicas · Clío, LogoDemocracy · Sin revisión' };
    LDLamina.montar(root, 'crLam', dl); LDHistoria.montar(root, 'crHis', dl); c.opinion();
  }

  /* ---------- acciones ---------- */
  function pedir(t, de) { if (!vivo) trabajar(); if (R.E.pedidos.some(function (p) { return p.estado === 'espera'; })) return; vivo.pedido(t).then(function (p) { p.fichas.forEach(function (i) { var e = ev(i); if (e) e.hilo = !!de; }); guardar(); refrescar(); }); R.paso = Math.max(R.paso, 1); refrescar(); var s = document.getElementById('peP'); if (s && s.lastElementChild) s.lastElementChild.scrollIntoView({ block: 'start' }); }
  root.addEventListener('submit', function (x) {
    if (x.target.id === 'peCasoF') { x.preventDefault(); var n = limpia(document.getElementById('peCaso').value).slice(0, 90); if (n.length > 7) empezar({ nombre: n, empresas: [] }); }
    if (x.target.id === 'pePideF') { x.preventDefault(); var i = document.getElementById('pePide'), t = limpia(i.value).slice(0, 160); if (t.length > 3) { i.value = ''; pedir(t); } }
  });
  root.addEventListener('input', function (x) { if (x.target.id === 'peCambia') { R.cambia = x.target.value.slice(0, 300); pintado.explica = cuerpo('explica'); guardar(); } });
  root.addEventListener('click', function (x) {
    var t = x.target.closest('button'); if (!t || !R) return; var id;
    if (t.hasAttribute('data-pe-caso')) { var k = t.getAttribute('data-pe-caso'); return empezar(k === 'general' ? { nombre: '', empresas: [] } : { nombre: R.casos[+k].nombre, empresas: R.casos[+k].empresas }); }
    if (t.hasAttribute('data-pe-b')) {
      id = t.getAttribute('data-pe-f'); var b = t.getAttribute('data-pe-b'); R.ab[id] = R.ab[id] === b ? '' : b;
      if (/comprueba|contrario/.test(b) && R.ab[id] && !R.E.botones[id]) { if (!vivo) trabajar(); vivo.contraste(id); }
      guardar(); grupos(); var z = root.querySelector('[data-pe-f="' + id + '"][data-pe-b="' + b + '"]'); if (z) z.focus({ preventScroll: true }); return;
    }
    if (t.hasAttribute('data-pe-otra')) { id = t.getAttribute('data-pe-otra'); delete R.E.botones[id]; if (!vivo) trabajar(); vivo.contraste(id); return grupos(); }
    if (t.hasAttribute('data-pe-g')) { id = t.getAttribute('data-pe-g'); if (R.guardadas[id]) delete R.guardadas[id]; else R.guardadas[id] = 1; guardar(); grupos(); var y = root.querySelector('[data-pe-g="' + id + '"]'); if (y) y.focus({ preventScroll: true }); return; }
    if (t.hasAttribute('data-pe-hilo')) { var e = ev(t.getAttribute('data-pe-hilo')); return pedir(X.corta(dicho(e).replace(/[«»]/g, ''), 150), true); }
    if (t.hasAttribute('data-pe-sigue')) { var antes = R.paso; R.paso = +t.getAttribute('data-pe-sigue'); guardar(); grupos(); return irA('g-' + P.GRUPOS[R.paso - antes > 1 ? P.GRUPOS.length - 1 : R.paso - 1]); }
    if (t.hasAttribute('data-pe-turno')) { R.turno = t.getAttribute('data-pe-turno'); guardar(); return grupos(); }
    if (t.hasAttribute('data-pe-elige')) { R.elige = +t.getAttribute('data-pe-elige'); guardar(); grupos(); var w = root.querySelector('[data-pe-elige="' + R.elige + '"]'); if (w) w.focus({ preventScroll: true }); return; }
    if (t.hasAttribute('data-pe-ir')) return irFicha(t.getAttribute('data-pe-ir'));
    if (t.hasAttribute('data-pe-formato')) { R.formato = t.getAttribute('data-pe-formato'); guardar(); return compartir(); }
    var a = t.getAttribute('data-pe-a'), tx = document.getElementById('peTxt'), m = document.getElementById('peTxtM');
    if (a === 'caso') { R.caso = null; R.E = null; vivo = turnoDe = null; guardar(); pintarCasos(); if (!R.casos) buscarCasos(); return window.scrollTo(0, 0); }
    if (a === 'otra') { R.falla = ''; return pintar(); }
    if (a === 'solicitud') { var so = document.getElementById('peSolM'); return void navigator.clipboard.writeText(solicitud()).then(function () { so.textContent = 'Solicitud copiada. Léela antes de enviarla.'; }, function () { so.textContent = solicitud(); }); }
    if (a === 'copiar') return void navigator.clipboard.writeText(tx.value).then(function () { m.textContent = 'Texto copiado.'; }, function () { tx.select(); m.textContent = 'No se pudo copiar. El texto quedó seleccionado: cópialo con el teclado.'; });
    if (a === 'enviar') return void navigator.share({ title: R.caso.nombre || R.q, text: tx.value }).catch(function () {});
  });
  window.addEventListener('hashchange', function () { if (R && R.ir) setTimeout(function () { if (R && R.ir && enRuta()) { irA(R.ir); R.ir = ''; } }, 60); });
  return { ver: ver };
};

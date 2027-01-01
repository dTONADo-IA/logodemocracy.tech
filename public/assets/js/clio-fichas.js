/* =========================================================
   Clío te pasa las piezas; el rompecabezas lo armas tú (función «clio-rapida»)
     #investigar/<inquietud>            el caso, el tipo de puzzle y lo que Clío entendió (se puede corregir)
     #investigar/<inquietud>/~p1, ~p2…  la entrevista, que es el centro de Clío: una pregunta por pantalla, con alternativas sacadas de las
                                        fuentes. La persona elige una o varias, lo escribe con sus palabras o dice que todavía no lo sabe.
                                        Dónde parte su historia cambia lo que se ofrece después (clio-entrevista.js)
     #investigar/<inquietud>/~noticias  más noticias, con su línea de tiempo
     #investigar/<inquietud>/~armar     el puzzle de la persona: ordena, une, sospecha y dice qué imagen ve. Clío lo ordena en un texto y,
                                        aparte, lo evalúa como alguien de afuera
     #investigar/<inquietud>/~mapa      todas las piezas por pregunta, con su puzzle marcado
     #investigar/<inquietud>/~compartir el resultado, con su conclusión, sus fuentes y su sello
     #como                              cómo funciona Clío: las mismas recetas del código, en palabras simples
   No es un chat: lo que manda son las fuentes. Los titulares van tal como se publicaron, sin resumen de la IA.
   El sello de cada investigación está en las noticias que la persona revisa: cuántas, de qué fechas y cuáles usa o descarta.
   Las pautas del oficio están escritas aquí, no las inventa la IA. Los textos que vienen de las fuentes no se traducen.
   ========================================================= */
window.ClioFichas = function (c) {
  'use strict';
  var esc = c.esc, api = c.api, root = c.root, X = window.LDCruces, P = window.ClioPeriodista, Z = window.ClioPuzzles, M = window.ClioTemas, En = window.ClioEntrevista, Ps = window.ClioPasos, LIBRE = 'clio-rapida-libre', R = null, vivo = null;
  var CLASE = { oficial: 'Fuente oficial', registro: 'Fuente oficial: registro público', estudio: 'Investigación', ong: 'Organización social', prensa: 'Noticia', version: 'Noticia: habla la parte señalada' };
  // Las preguntas de cada tipo, con sus indicaciones, están en clio-puzzles.js.
  function Pre(k) { var l = Z.tipo(R.tipo).grupos.filter(function (x) { return x[0] === k; })[0] || ['', '', '', '', '']; return paq() ? l.map(paisano) : l; }
  // Los consejos que nombran una ley o un registro de Chile cambian con el país.
  function paisano(t) { var x = pedirDato(); return t.replace('Puedes preguntarlo por Ley de Transparencia: tienen 20 días hábiles para responder.', 'Puedes preguntarlo por ' + x.ley + ': ' + x.plazo + '.').replace(' Los pagos del Estado se pueden mirar en Presupuesto Abierto, y sus contratos en Mercado Público.', ''); }
  // A qué poner atención al construir el hilo. Lo escribimos nosotros, no la IA.
  var OJO_CLASE = { oficial: 'Un documento es una base firme. ¿Dice qué se decidió o solo qué se pidió?', registro: 'Un registro muestra que ya había pasado algo. ¿Es sobre lo mismo?', ong: 'Conoce el problema de cerca y también defiende una causa. Compárala con un documento o con un estudio.', estudio: 'Úsalo para poner a prueba una explicación, no para culpar a alguien.', prensa: 'Si en la mesa hay un documento que diga lo mismo, prefiere el documento.', version: 'Preséntala como lo que dice una parte, no como un hecho.' };
  var UNE = [['despues', 'Después', 'Pasó más tarde. Eso no prueba que una cosa causara la otra.'], ['ala', 'Al mismo tiempo', 'Las dos cosas coinciden. Puede ser casualidad, y vale la pena mirarlo.'], ['pero', 'Pero', 'Una contradice a la otra, o la pone en duda.'], ['poreso', 'Por eso', 'Una causó la otra. Es la unión más fuerte: necesitas una fuente que lo diga.']];
  function queUne(v) { var u = UNE.filter(function (x) { return x[0] === v; })[0]; return u ? u[2] : ''; }
  // Qué cambia de verdad en el texto. Las instrucciones para la IA están en periodista.js (PARA): si cambias una, cambia la otra.
  var PUBLICO = [['familia', 'A mi familia', 'Tu texto parte por cómo les afecta en la casa, con palabras de todos los días.'], ['vecinos', 'A mis vecinos', 'Tu texto parte por lo que pasa en el lugar: qué, dónde y desde cuándo.'], ['periodista', 'A un periodista', 'Tu texto parte por el dato más nuevo y dice la fuente y la fecha de cada cosa.'], ['redes', 'En mis redes', 'Tu texto queda más corto: una o dos frases por pieza.']];
  function pubQue(v) { return (PUBLICO.filter(function (p) { return p[0] === (v || 'familia'); })[0] || PUBLICO[0])[2]; }
  var LEER = {
    oficial: ['Cómo leer un documento oficial', 'Mira tres cosas: la fecha, quién lo firma y qué recomienda o decide. Lo tercero te dice a quién preguntarle después.'],
    registro: ['Cómo leer un registro', 'Un registro dice que algo quedó anotado, no por qué pasó. Fíjate en la fecha, en los nombres y en el motivo escrito. Lo que no está anotado también puede haber ocurrido.'],
    estudio: ['Cómo leer un estudio', 'Busca qué midieron, dónde y cuándo. Un estudio explica el problema en general: no resuelve por sí solo tu caso.'],
    ong: ['Cómo leer a una organización social', 'Pregúntate dos cosas: qué midió o vio directamente, y qué está pidiendo. Las dos valen, pero no son lo mismo.'],
    prensa: ['Cómo leer una noticia', 'Pregúntate de dónde lo sacó: ¿un documento, una persona con nombre o «fuentes»? Mientras más cerca del documento, mejor.'],
    version: ['Cómo leer una versión', 'Quien responde tiene un interés, y eso no significa que mienta. Separa lo que se puede medir de lo que solo es una opinión.'] };

  /* ---------- estado ---------- */
  function limpia(q) { return String(q || '').replace(/\s+/g, ' ').trim().slice(0, 300); }
  function partes(a) { var m = String(a || '').match(/^([\s\S]*?)\/~([a-z]+\d*)$/); return m ? { q: limpia(m[1]), p: m[2] } : { q: limpia(a), p: '' }; }
  function ruta(p) { return '#investigar/' + encodeURIComponent(R.q) + (p ? '/~' + p : ''); }
  // Cada lámina tiene su dirección (~armar3): el botón «atrás» del teléfono vuelve un paso, no saca a la persona. enRuta('armar') vale para todas las suyas.
  var CON_LAMINAS = /^(armar|balance|revisar|compartir)([2-9]?)$/, lam = 1, orden = -1;
  function enRuta(p) { try { var h = decodeURIComponent(location.hash), q = decodeURIComponent(ruta(p)); return !!R && (h === q || /^(armar|balance|revisar|compartir)$/.test(p) && h.indexOf(q) === 0 && /^[2-9]?$/.test(h.slice(q.length))); } catch (e) { return false; } }
  function lugar(p) { var m = String(p || '').match(/^([a-z]+?)(\d*)$/) || ['', '', '']; return ({ p: 100, noticias: 150, como: 160, armar: 200, mapa: 250, balance: 300, revisar: 400, compartir: 500 }[m[1]] || 0) + (+m[2] || 0); }
  function sig(p, t, d) { return '<a class="clio-btn clio-btn--primary" href="' + ruta(p) + '"' + (d || '') + '>' + t + '&nbsp;→</a>'; }
  // Cada cambio se guarda al instante (clio-guardado.js): una llamada o cambiar de aplicación no puede borrar el trabajo.
  var G0 = window.ClioGuardado({ api: api, token: c.token, texto: function (r) { return JSON.stringify(r, function (k, v) { return k === 'p' || k === 'texto' && this.url && this.medio ? undefined : v; }); } });
  function guardar() {
    if (!R || !R.casos && !R.caso) return; var l = R.E && R.E.fin ? preguntas() : [];
    G0.guardar(R, { titulo: X.corta(R.ley ? R.ley.titulo : R.caso && R.caso.nombre || R.q, 150), tipo: R.tipo, ya: l.filter(contesto).length, de: l.length, n: R.hilo.length, p: enRuta('armar') || enRuta('compartir') || enRuta('revisar') || enRuta('balance') ? 'armar' : R.n ? 'p' + R.n : '' });
  }
  function guardadoHtml() { var g = G0.estado(); return g.ok ? '<span class="pe-ok">✓ <span>' + (g.cuenta ? 'Se guarda sola en tu cuenta' : 'Se guarda sola en este equipo') + '</span></span>' : ''; }
  function traer(q) {
    if (R && R.q === q) return true; R = G0.leer(q);
    if (!R || R.q !== q) { R = null; return false; }
    return retoma();
  }
  function retoma() {
    // Lo que quedó a medio pedir cuando se cerró la pestaña se puede pedir otra vez.
    if (R.bal && R.bal.estado === 'espera' || R.des && R.des.estado === 'espera') R.bal = R.des = null; if (R.txt && R.txt.estado === 'espera') R.txt = null; if (R.obs && R.obs.estado === 'espera') R.obs = null; R.falla = R.fallaMas = ''; if (R.E) R.E.ampliando = '';
    vivo = null; if (R.E && !R.E.fin) R.E = null;   // una investigación a medias no se puede retomar: se parte de nuevo desde el caso
    if (R.E) R.E.pedidos = R.E.pedidos.filter(function (p) { return p.estado !== 'espera'; });
    return true;
  }
  function nueva(q) { return { q: q, objetivo: '', casos: null, caso: null, tipo: '', ley: null, leyes: null, ficha: null, E: null, ab: {}, sosp: {}, mas: {}, juicio: {}, resp: {}, miradas: {}, desde: 0, hilo: [], veo: '', pide: '', txt: null, publico: 'familia', obs: null, vistas: {}, formato: 'breve' }; }
  function libre(q) { if (c.token()) return true; try { var u = localStorage.getItem(LIBRE); return !u || u.split('\n').indexOf(q) >= 0; } catch (e) { return true; } }
  function usarLibre() { if (!c.token()) try { var u0 = (localStorage.getItem(LIBRE) || '').split('\n').filter(Boolean); if (u0.indexOf(R.q) < 0) localStorage.setItem(LIBRE, u0.concat(R.q).join('\n')); } catch (e) {} }

  /* ---------- 1. qué entendió ---------- */
  function ver(a) {
    var u = partes(a), q = u.q; if (q.length < 5) return c.go('#');
    if (!LDModulos.activo('clio-rapida') ) return location.replace('#tema/' + encodeURIComponent(q));
    if (!libre(q)) return G0.ajena(q) ? entraParaVerla(q) : pedirCuenta(q);
    if (!traer(q)) {
      if (G0.ajena(q)) return entraParaVerla(q);
      if (c.token() && !buscada[q]) {   // puede estar en la cuenta, hecha en otro equipo
        buscada[q] = 1; c.cargando(); return void G0.traer(q).then(function (r) { if (!enHashDe(q)) return; if (r) { R = r; vivo = null; retoma(); guardar(); } ver(a); });
      }
      R = nueva(q); vivo = null;
    }
    var va = lugar(u.p), dir = orden < 0 || va === orden ? 0 : va - orden; orden = va; pasa(u, dir);
  }
  function pasa(u, dir) {
    var antes = root.firstElementChild, m = u.p.match(CON_LAMINAS), hay = R.E && R.hilo.length > 1; lam = m && +m[2] || 1;
    muestra(u, m && m[1], hay, hay && R.veo.length > 9); if (dir && root.firstElementChild !== antes) Ps.entra(root, dir);
  }
  function muestra(u, base, hay, listo) {
    if (u.p === 'mapa' && R.E) return pintarMapa();
    if (/^p\d+$/.test(u.p) && R.E && R.E.fin) return pintarPregunta(+u.p.slice(1));
    if (u.p === 'noticias' && R.E && R.E.fin) return pintarNoticias();
    if (u.p === 'como' && R.E && R.E.fin) return pintarComo();
    if (base === 'armar' && R.E) return lam > 4 || lam > 1 && !hay ? location.replace(ruta('armar')) : lam === 4 && !listo ? location.replace(ruta('armar3')) : pintarHilo();
    if (base && base !== 'armar' && hay && !listo) return location.replace(ruta('armar3'));
    if (base === 'balance' && listo) return pintarBalance();
    if (base === 'revisar' && listo) return pintarRevisar();
    if (base === 'compartir' && listo) return compartir();
    if (u.p) return location.replace(ruta());
    if (R.caso && !R.tipo && !R.objetivo) return pintarObjetivo();
    if (R.caso) return !R.tipo ? pintarTipos() : R.tipo === 'ley' && !R.ley ? pintarLeyes() : pintar();
    pintarCasos(); if (!R.casos) buscarCasos();
  }
  var buscada = {};
  function enHashDe(q) { try { return partes(decodeURIComponent(location.hash).replace(/^#investigar\//, '')).q === q; } catch (e) { return false; } }
  function entraParaVerla(q) {
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Esta investigación está guardada</h1><div class="ca-read-q" data-no-i18n>' + esc(q) + '</div><p class="ca-lead">La hiciste con tu cuenta. Inicia sesión para seguir donde quedaste.</p><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-act="login">Iniciar sesión</button></div></div>';
  }
  /* ---------- sigue donde quedaste (portada) ---------- */
  /* ---------- de la rápida a la investigación a fondo: se llevan las piezas, las sospechas y la conclusión ---------- */
  var DONDE = { recibe: ['pagos', 'compras', 'prensa'], decide: ['compras', 'oficiales', 'contraloria'], reuniones: ['lobby'], camino: ['leyes', 'prensa'], votos: ['leyes', 'prensa'], lados: ['lobby', 'prensa', 'estudios'], afecta: ['prensa', 'estudios', 'cifras'], estudio: ['estudios', 'estadisticas'], control: ['oficiales', 'contraloria', 'snifa'], responde: ['prensa', 'lobby'], aviso: ['prensa', 'estudios', 'oficiales'], paso: ['prensa', 'oficiales'] };
  function aFondo() {
    return '<section class="ct-p pe-fondo"><h2>¿Este tema te apasiona? Profundiza</h2><p>Sigue con la investigación a fondo. Te llevas tus piezas, tus sospechas y tu conclusión, y avanzas a tu ritmo.</p><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-pe-a="fondo">Profundizar en este tema</button></div></section>';
  }
  function traspaso() {
    var nom = R.caso && R.caso.nombre || '', junta = nom && !c.claves(sinPais(R.q)).every(function (w) { return nom.toLowerCase().indexOf(w.slice(0, 6)) >= 0; }), q = String(junta ? sinPais(R.q) + ' (' + nom + ')' : nom || R.q).replace(/\s+/g, ' ').trim().slice(0, 400), ks = preguntas().slice(0, 11), D = R.de || {}, notas = [];
    function de(id) { return ks.filter(function (k) { return D[id] ? D[id] === k : (R.E.grupos[k] && R.E.grupos[k].fichas || []).indexOf(id) >= 0; })[0]; }
    R.hilo.forEach(function (x) {
      var e = ev(x.id); if (!e) return; var d = doc(e), k = de(x.id), p = k ? 'q' + (ks.indexOf(k) + 1) : null;
      notas.push({ id: 'n' + e.id, capa: 'HECHO', texto: (d.clase === 'estudio' ? 'Estudio: ' : '') + X.corta(dicho(e), 1800) + (d.anio ? ' (' + String(d.fecha).slice(0, 4) + ')' : ''), url: d.url, fuente: e.medio, fecha_fuente: d.anio ? null : d.fecha || null, tipo_fecha: d.clase === 'prensa' ? 'publicacion' : null, pregunta_id: p });
    });
    // Una sospecha puede ser sobre una pieza que no quedó en el puzzle: se lleva igual, con lo que la despertó.
    Object.keys(R.sosp).forEach(function (id) { var e = R.sosp[id] && ev(id); if (e) notas.push({ id: 's' + e.id, capa: 'PREGUNTA', texto: 'Me huele raro, y no lo he comprobado: ' + R.sosp[id] + (enHilo(id) ? '' : ' (por: «' + X.corta(dicho(e), 300) + '», ' + e.medio + ')'), url: doc(e).url, fuente: e.medio }); });
    propias().forEach(function (x, i) { notas.push({ id: 'p' + (i + 1), capa: 'PREGUNTA', texto: x.p + ' ' + x.t + ' (lo escribí yo, falta la fuente)' }); });
    return { q: q, notas: notas, conclusion: R.veo, terminos: c.claves(R.caso && R.caso.nombre || R.q), preguntas: ks.map(function (k, i) { var t = k === 'paso' && /historia/.test(Pre(k)[1]) ? '¿Cómo empezó y qué ha pasado desde entonces?' : Pre(k)[1]; return { id: 'q' + (i + 1), texto: window.LDI18N ? LDI18N.t(t) : t, fuentes: DONDE[k] || ['prensa', 'oficiales'] }; }) };
  }
  function profundizar() {
    var t = traspaso(); c.pais.elegir((paq() || {}).id || LDPaises.BASE); t.q = sinPais(t.q); c.recibir(t);
  }
  /* ---------- lo empezado: rápidas y a fondo en una sola lista ---------- */
  var largas = null;
  function traerLargas() { if (!c.token() || largas) return; largas = []; api('/investigaciones').then(function (l) { largas = (l || []).filter(function (i) { return i.estado === 'borrador' || i.estado === 'devuelta'; }).slice(0, 5); if (largas.length) sigue(); }, function () { largas = null; }); }
  function deLarga(i) { return '<li class="pe-larga"><a href="#inv/' + esc(i.id) + '"><b data-no-i18n>' + esc(i.titulo || i.tituloProyecto || i.pregunta) + '</b><span><span>Investigación a fondo</span> · <span>Notas en tu cuaderno:</span> <span data-no-i18n>' + i.notas.length + '</span> · ' + c.fecha(String(i.updatedAt).slice(0, 10)) + '</span></a><button type="button" class="ca-more" data-inv-borra="' + esc(i.id) + '">Borrar</button></li>'; }
  function deCorta(x) { return '<li><a href="#investigar/' + encodeURIComponent(x.q) + (x.p ? '/~' + x.p : '') + '"><b data-no-i18n>' + esc(ClioPaquetes.con(x.titulo || x.q, ClioPaquetes.enTexto(x.q))) + '</b><span><span>Investigación rápida</span> · ' + (x.tipo ? '<span>' + Z.tipo(x.tipo).nombre + '</span> · ' : '') + (x.de ? '<span>Preguntas respondidas:</span> <span data-no-i18n>' + x.ya + '/' + x.de + '</span> · ' : '') + c.fecha(new Date(x.ts - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10)) + '</span></a><button type="button" class="ca-more" data-pe-olvida="' + esc(x.k) + '">Borrar</button></li>'; }
  // Las rápidas, para «Mis investigaciones».
  function cortas() { var d = document.getElementById('caCortas'), l = G0.lista(); if (d) d.innerHTML = l.length ? '<h2>Investigaciones rápidas</h2><ul class="pe-lista">' + l.map(deCorta).join('') + '</ul>' : ''; }
  // Una a fondo que se borró en otra parte de la página también sale de aquí.
  function olvidaLarga(id) { if (largas) largas = largas.filter(function (i) { return String(i.id) !== String(id); }); sigue(); }
  function sigue() {
    cortas();
    var d = document.getElementById('caSigue'); if (!d) return; var l = G0.lista(), g = c.token() && largas || []; traerLargas();
    d.innerHTML = l.length || g.length ? '<section class="cf cf--celeste pe-sigue"><div class="cl-w"><h2>Sigue donde quedaste</h2><ul>' + g.map(deLarga).join('') + l.map(deCorta).join('') + '</ul>' + (c.token() ? '<p class="ca-muted">Se guardan solas en tu cuenta, hasta 30. Puedes seguirlas en otro equipo.</p>' + (g.length ? '<p><a class="clio-btn" href="#mis">Ver todas mis investigaciones</a></p>' : '') : '<p class="ca-muted">Están guardadas solo en este equipo. Si inicias sesión, quedan también en tu cuenta.</p><button class="clio-btn" type="button" data-act="login">Iniciar sesión</button>') + '</div></section>' :
      G0.hayAjenas() ? '<section class="cf cf--celeste pe-sigue"><div class="cl-w"><h2>Sigue donde quedaste</h2><p>Hay investigaciones guardadas con una cuenta en este equipo. Si es tuya, inicia sesión para verlas.</p><button class="clio-btn" type="button" data-act="login">Iniciar sesión</button></div></section>' : '';
  }
  G0.alCambiar(sigue); G0.sincronizar();
  function pedirCuenta(q) {
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Ya hiciste tu primera investigación</h1><div class="ca-read-q" data-no-i18n>' + esc(q) + '</div>' +
      '<p class="ca-lead">Para empezar otra, inicia sesión. Es gratis, y con tu clave de Groq tienes tu propio crédito.</p><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-act="login">Iniciar sesión</button></div></div>';
  }
  function cabeza() { return '<p class="pe-quien"><b>Clío te pasa las piezas. El rompecabezas lo armas tú.</b> <span>Usa inteligencia artificial.</span></p><p class="pe-comob"><a class="clio-btn" href="#como">Cómo funciona</a></p>'; }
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
        '<ol class="pe-metodo"><li><b>Eliges cómo investigar.</b> <span>Cada tipo de puzzle hace preguntas distintas. El tema decide en qué fuentes busco.</span></li><li><b>Te hago unas seis preguntas.</b> <span>Cada una trae alternativas sacadas de noticias, documentos y registros, con su fecha y su fuente.</span></li><li><b>Tú respondes.</b> <span>Eliges, lo escribes con tus palabras o dices que todavía no lo sabes. No hay respuestas correctas.</span></li><li><b>Tú armas.</b> <span>Unes las piezas, sospechas y dices qué ves. Clío lo ordena en un texto y después lo evalúa desde afuera.</span></li></ol>'
        : (R.error ? '<div class="ca-note ca-note--warn"><p>' + esc(R.error) + '</p></div>' : '') +
          (l.length ? '<p class="ca-lead">¿Hablamos de uno de estos casos? Con un caso concreto llego más lejos.</p><div class="cr-temas cr-an cr-casos">' + l.map(function (x, k) { return '<button class="clio-btn" type="button" data-pe-caso="' + k + '"><span><b data-no-i18n>' + esc(x.nombre) + '</b><span class="cr-frase"><span>Noticias: ' + x.n + '</span>' + (x.nueva ? ' · <span>Última:</span> <span data-no-i18n>' + c.fecha(x.nueva.fecha) + ', ' + esc(x.nueva.medio) + '</span>' : '') + '</span></span></button>'; }).join('') + '</div>'
            : '<p class="ca-lead">No encontré un caso que se repita en la prensa. Dime uno, o investigo el tema en general.</p>') +
          '<form id="peCasoF"><label class="ca-lab" for="peCaso">Es otro caso</label><input type="text" id="peCaso" minlength="8" maxlength="90" required placeholder="' + esc(window.LDI18N ? LDI18N.t('Con el lugar, la empresa o la fecha') : 'Con el lugar, la empresa o la fecha') + '"><div class="ca-actions"><button class="clio-btn" type="submit">Investigar este caso</button></div></form>' +
          '<div class="cr-temas cr-otras"><button class="clio-btn" type="button" data-pe-caso="general">Investiga el tema en general</button></div>') + '</div>';
  }

  /* ---------- 2. la investigación ---------- */
  function empezar(caso, suyo) { R.caso = caso; R.tipo = ''; R.objetivo = suyo || ''; limpiar(); if (suyo) pintarTipos(); else pintarObjetivo(); Ps.entra(root, 1); window.scrollTo(0, 0); }
  // La persona confirma o escribe el objetivo antes de que Clío busque. Lo que confirma guía toda la investigación.
  function pintarObjetivo() {
    root.innerHTML = '<div class="ca pe"><button class="ca-back ca-more" type="button" data-pe-a="caso">← Cambiar el caso</button>' + Ps.etapas(1) + '<h1>¿Esto es lo que quieres investigar?</h1><form id="peObjF"><label class="ca-lab" for="peObj">Voy a investigar</label><textarea id="peObj" rows="3" minlength="8" maxlength="200" required data-no-i18n>' + esc(R.caso.nombre || R.q) + '</textarea><p class="pe-sub"><span>Tú escribiste:</span> «<span data-no-i18n>' + esc(X.corta(R.q, 160)) + '</span>». <span>Si no es exactamente esto, cámbialo con tus palabras: guía todo lo que voy a buscar.</span></p><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="submit">Sí, investiga esto</button></div></form></div>';
  }
  function meta() { return sinPais(R.objetivo || R.q); }
  // El país de esta investigación: null es Chile.
  function paq() { return R ? ClioPaquetes.de(ClioPaquetes.enTexto(R.q)) : null; }
  function sinPais(q) { return ClioPaquetes.sin(q); }
  function pedirDato() { var x = paq(); return x ? x.pedir : { ley: 'Ley de Transparencia', plazo: 'tienen 20 días hábiles para responder', sitio: 'https://www.portaltransparencia.cl', nombre: 'Portal de Transparencia' }; }
  function limpiar() { R.E = null; vivo = turnoDe = null; R.ley = null; R.leyes = null; R.ficha = null; R.corrige = false; R.ab = {}; R.mas = {}; R.sosp = {}; R.juicio = {}; R.resp = {}; R.miradas = {}; R.de = {}; R.n = 0; R.escribe = ''; R.movido = false; R.desde = 0; R.unes = {}; R.hilo = []; R.veo = ''; R.pide = ''; R.txt = null; R.obs = null; R.bal = null; R.des = null; R.gancho = 0; R.vistas = {}; R.falla = ''; guardar(); }
  /* ---------- 2. qué tipo de puzzle ---------- */
  function pintarTipos() {
    root.innerHTML = '<div class="ca pe"><button class="ca-back ca-more" type="button" data-pe-a="caso">← Cambiar el caso</button>' + Ps.etapas(1) + '<h1>¿Cómo quieres investigarlo?</h1><div class="ca-read-q" data-no-i18n>' + esc(R.caso.nombre || R.q) + '</div><p class="ca-lead">Cada tipo de puzzle mira fuentes distintas. El mismo caso puede mostrar otra imagen si lo armas de otra manera.</p><div class="pe-tipos">' +
      Z.sugerir(R.q + ' ' + (R.caso.nombre || '')).filter(function (t) { return !paq() || paq().puzzles[t.id]; }).map(function (t) { return '<button type="button" data-pe-tipo="' + t.id + '"><b>' + t.nombre + '</b><span>' + t.frase + '</span><small><b>Fuentes:</b> <span>' + (paq() ? paq().puzzles[t.id].fuentes : t.fuentes) + '</span></small></button>'; }).join('') + '</div><p class="ca-help">' + (paq() ? '<span>Todos miran además la prensa y centros de estudios de</span> <b data-no-i18n>' + paq().nombre + '</b>. <span>La historia de una ley y el registro de reuniones todavía no están conectados para este país.</span>' : 'Todos miran además la prensa chilena y centros de estudios.') + '</p><details class="pe-sin"><summary>Próximamente</summary><ul class="pe-prontol">' + Z.LISTA.filter(function (t) { return t.pronto; }).map(function (t) { return '<li><b>' + t.nombre + '</b> <span>' + t.frase + '</span></li>'; }).join('') + '</ul></details></div>';
  }
  // Para la historia de una ley hay que saber cuál: la elige la persona, no la máquina.
  function pintarLeyes() {
    var l = R.leyes;
    root.innerHTML = '<div class="ca pe"><button class="ca-back ca-more" type="button" data-pe-a="tipo">← Cambiar el tipo de puzzle</button>' + Ps.etapas(1) + '<h1>¿Qué proyecto quieres seguir?</h1><div class="ca-read-q" data-no-i18n>' + esc(R.caso.nombre || R.q) + '</div>' + (!l ? buscandoHtml('Buscando proyectos de ley sobre esto…') :
      (l.length ? '<p class="ca-lead">Estos se parecen a lo que buscas. Elige uno.</p><div class="cr-temas cr-an cr-casos">' + l.map(function (x, k) { return '<button class="clio-btn" type="button" data-pe-ley="' + k + '"><span><b data-no-i18n>' + esc(X.corta(x.titulo, 170)) + '</b><span class="cr-frase"><span>Boletín</span> <span data-no-i18n>' + esc(x.boletin) + ' · ' + c.fecha(x.fecha_ingreso) + '</span></span></span></button>'; }).join('') + '</div>' : '<p class="ca-lead">No encontré proyectos con esas palabras. Prueba con otras o escribe el número de boletín.</p>')) +
      '<form id="peLeyF"><label class="ca-lab" for="peLey">Busca otro, por tema o por boletín</label><div class="pe-pide-l"><input type="text" id="peLey" minlength="3" maxlength="90" required placeholder="7543-12"><button class="clio-btn" type="submit">Buscar</button></div></form></div>';
    if (!l) buscarLeyes(R.caso.nombre || R.q);
  }
  function buscarLeyes(q) { var mia = R; api('/buscar?q=' + encodeURIComponent(q)).then(function (x) { return (x.resultados || []).slice(0, 6); }, function () { return []; }).then(function (l) { if (R !== mia) return; R.leyes = l; guardar(); if (enRuta() && R.tipo === 'ley' && !R.ley) pintarLeyes(); }); }
  var turnoDe = null;   // si la persona cambia de caso, la búsqueda anterior se detiene
  function trabajar() {
    var mia = R, yo = turnoDe = {}, v = vivo = P.investigar({ pais: (paq() || {}).id || '', api: api, puzzle: R.tipo, ley: R.ley, ficha: R.ficha, pregunta: meta(), caso: R.caso, hoy: c.hoy, previo: R.E, camino: function () { return mia === R ? camino() : {}; }, sanciones: LDModulos.activo('clio-sanciones'), sigue: function () { return R === mia && turnoDe === yo; }, aviso: function (E) { if (R === mia) { R.E = E; refrescar(); } } });
    R.E = v.E;
    v.listo.then(function () { if (R !== mia) return; guardar(); refrescar(); }, function (e) { if (R !== mia || turnoDe !== yo) return; R.E = null; vivo = null; R.falla = LDEspera.texto(e); if (enRuta()) pintar(); });
  }
  function ev(id) { return R.E.eventos.filter(function (e) { return e.id === id; })[0]; }
  function doc(e) { return R.E.docs[e.n] || {}; }
  function cuando(e) { var d = doc(e); return (e.anio ? '<span data-no-i18n>' + e.ini.slice(0, 4) + '</span>' : e.mes ? '<span data-no-i18n>' + e.ini.slice(5, 7) + '/' + e.ini.slice(0, 4) + '</span>' : c.fecha(e.ini)) + (e.publicada && !d.confirmada ? ' <span>(fecha sin confirmar)</span>' : ''); }
  function dicho(e) { return e.que || '«' + X.corta(e.cita, 240) + '»'; }
  function sello(e) { return e.etapa ? '<p class="pe-etapa"><span>En qué etapa está, según esta fuente:</span> <b>' + e.etapa + '</b></p>' : ''; }
  function claseDe(e) { return e.tipo === 'version' ? 'version' : doc(e).clase || 'prensa'; }
  function mini(e) { return '<p class="pe-mini"><span data-no-i18n lang="es">«' + esc(X.corta(e.cita, 220)) + '»</span> <a href="' + esc(doc(e).url) + '" target="_blank" rel="noopener" data-no-i18n>' + esc(e.medio) + ', ' + cuando(e) + ' ↗</a></p>'; }

  function enHilo(id) { for (var i = 0; i < R.hilo.length; i++) if (R.hilo[i].id === id) return i + 1; return 0; }
  // A la vista, lo propio de esta pieza. Lo que sirve para leerla mejor se abre con «Mirarla de cerca».
  var LUPA = [['cita', 'La fuente'], ['cuando', 'La fecha'], ['leer', 'Cómo leerla'], ['porque', '¿Por qué aquí?']];
  function botones(e) {
    var l = []; if (e.reunion && e.silencio) l.push(['silencio', 'Lo que no dice']); if (e.lobby) l.push(['lobby', 'De qué hablaron']); if (e.pagos && e.pagos.length > 1) l.push(['pagos', 'Ver el detalle']);
    if (e.distintos && e.distintos.length) l.push(['distintos', 'Quiénes votaron distinto']);
    if (e.tipo === 'version') l.push(['contra', 'Con qué compararla']);
    l.push(['raro', R.sosp[e.id] ? '✓ Me huele raro' : 'Me huele raro']); return l;
  }
  function ojo(t, v) { return '<p class="pe-ojo"><b>Para armar:</b> <span>' + t + '</span>' + (v ? ' <span data-no-i18n>«' + esc(v) + '»</span>' : '') + '</p>'; }
  function abierto(e, b, g) {
    var d = doc(e), k = claseDe(e), m;
    if (b === 'raro') return '<label class="ca-lab" for="so-' + e.id + '">¿Qué te huele raro?</label><p class="pe-sub">Escríbelo como se lo dirías a un amigo. Clío no te dará la razón ni te la quitará: te dirá cómo comprobarlo.</p><textarea id="so-' + e.id + '" class="pe-sosp" rows="2" maxlength="240">' + esc((R.borr || {})['so-' + e.id] || R.sosp[e.id] || '') + '</textarea><div class="ca-actions"><button type="button" class="clio-btn" data-pe-sosp="' + e.id + '">Guardar y elegirla</button></div>';
    if (b === 'distintos') return '<ul class="ct-hechos">' + e.distintos.map(function (n) { return '<li data-no-i18n>' + esc(n) + '</li>'; }).join('') + '</ul>' + (e.sinNombre ? '<p class="pe-sub"><span>Votos que el registro no dice de quién son:</span> <span data-no-i18n>' + e.sinNombre + '</span></p>' : '') + ojo('Un voto dice qué hizo alguien, no por qué lo hizo.');
    if (b === 'pagos') return '<ul class="ct-hechos">' + e.pagos.map(function (x) { return '<li data-no-i18n>' + esc(x[0]) + ': <b>' + esc(x[1]) + '</b></li>'; }).join('') + '</ul><p class="pe-sub">Fuente: Dirección de Presupuestos, Presupuesto Abierto. Solo incluye al gobierno central.</p>' + ojo('Recibir plata del Estado es legal. Lo que importa es cómo se decidió.');
    if (b === 'silencio') return '<p>El registro de esta reunión no menciona el problema. Eso no prueba que lo hablaran, ni que no lo hablaran.</p>' + (e.quienes ? '<p class="pe-sub"><span>Quiénes fueron:</span> <span data-no-i18n>' + esc(e.quienes) + '</span></p>' : '') + ojo('¿Qué esperabas que dijera, por la fecha y por las personas? Lo que falta también es una pieza.');
    if (b === 'porque') return '<p>' + esc(d.porque || '') + '</p>' + ojo(Pre(g)[4] || Pre('paso')[4]);
    if (b === 'leer') return '<p><b>' + LEER[k][0] + '</b></p><p>' + LEER[k][1] + '</p>' + ojo(OJO_CLASE[k]);
    if (b === 'cita') {
      m = e.cita.match(/presunt[a-z]*|supuest[a-z]*|habrían?|podrían?|preliminar[a-z]*/i);
      return (e.quien ? '<p class="pe-sub"><span>Lo dice o lo hizo:</span> <span data-no-i18n>' + esc(e.quien) + '</span></p>' : '') + '<p class="pe-sub">' + (d.clase === 'registro' ? '' : e.titular ? 'Es el titular original. Abre la página para leer el resto.' : d.abierta ? 'Abrí la página: la frase sale de ahí.' : 'No pude abrir la página. El texto me lo entregó el buscador: ábrela antes de compartir.') + '</p><p><a href="' + esc(d.url) + '" target="_blank" rel="noopener">Abrir el original ↗</a></p>' +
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
    var e = ev(id); if (!e) return ''; var k = claseDe(e), ab = R.ab[id], d = doc(e), h = enHilo(id), cerca = !!(R.cerca || {})[id] || LUPA.some(function (b) { return b[0] === ab; });
    function fila(l) { return l.map(function (b) { return '<button type="button" data-pe-b="' + b[0] + '" data-pe-f="' + id + '" aria-expanded="' + (ab === b[0]) + '" aria-controls="x-' + id + '">' + b[1] + '</button>'; }).join(''); }
    return '<article class="pe-f pe-f--' + k + (h ? ' pe-f--mia' : '') + '" id="f-' + id + '"><button type="button" class="pe-op" data-pe-h="' + id + '" aria-pressed="' + !!h + '"><span class="pe-fecha">' + cuando(e) + '</span>' + (e.rotulo ? '<span class="pe-rot">' + e.rotulo + '</span>' : '') + '<b class="pe-dicho" data-no-i18n lang="es">' + esc(dicho(e)) + '</b>' + (e.que && !e.titular && e.cita !== e.que ? '<span class="pe-frase" data-no-i18n lang="es">«' + esc(X.corta(e.cita, 220)) + '»</span>' : '') + '<span class="pe-fte"><i>' + CLASE[k] + '</i> <span data-no-i18n>' + esc(d.medio || '') + '</span></span><span class="pe-marca">' + (h ? '✓ Elegida' : 'Elegir') + '</span></button>' +
      original(e) + (e.tambien && e.tambien.length ? '<p class="pe-sub"><span>También lo cuentan:</span> <span data-no-i18n>' + esc(e.tambien.slice(0, 5).join(', ')) + '</span></p>' : '') + distancia(e, g) + sello(e) + (e.dice ? '<p class="pe-dice">' + e.dice + '</p>' : '') + (e.pausa ? '<p class="pe-hueco"><span>Antes de esto no hay nada registrado durante:</span> <span data-no-i18n>' + esc(e.pausa) + '</span></p>' : '') + (e.silencio ? '<p class="pe-hueco">El registro no menciona el problema.</p>' : '') +
      '<div class="pe-b">' + fila(botones(e)) + '<button type="button" data-pe-cerca="' + id + '" aria-expanded="' + cerca + '">Mirarla de cerca</button></div>' + (cerca ? '<div class="pe-b pe-lupa">' + fila(LUPA) + '</div>' : '') +
      '<p class="tl-avisa">' + ClioTaller.boton({ tipo: 'pieza', pieza: { titulo: dicho(e), url: d.url, medio: d.medio, fecha: d.fecha, clase: k } }) + ' ' + ClioTaller.boton({ tipo: 'falta' }) + '</p>' +
      '<div class="pe-x" id="x-' + id + '"' + (ab ? '' : ' hidden') + '>' + (ab ? abierto(e, ab, g) : '') + '</div></article>';
  }
  // El enlace a la página original va siempre a la vista: la persona tiene que poder leer la noticia entera.
  function original(e) { var d = doc(e), k = claseDe(e); return d.url ? '<p class="pe-leer"><a href="' + esc(d.url) + '" target="_blank" rel="noopener"><span>' + (k === 'oficial' ? 'Leer el documento original' : k === 'registro' ? 'Ver el registro original' : k === 'estudio' ? 'Leer el estudio completo' : k === 'ong' ? 'Leer la publicación completa' : 'Leer la noticia completa') + '</span>&nbsp;↗</a>' + (enOtroIdioma(dicho(e) + '. ' + e.cita) ? ' <button type="button" class="ca-more" data-pe-trad="' + e.id + '">Traducir esta pieza</button>' : '') + '</p>' : ''; }
  // Una pieza en otro idioma se puede traducir. La que se cita y se comprueba sigue siendo la original.
  function enOtroIdioma(t) { var l = window.LDI18N ? LDI18N.current() : 'es', de = ClioPuente.ingles(t) ? 'en' : ClioPuente.frances(t) ? 'fr' : ClioPuente.portugues(t) ? 'pt' : 'es'; return de !== l; }
  document.addEventListener('click', function (x) {
    var b = x.target.closest && x.target.closest('[data-pe-trad]'), e = b && ev(b.getAttribute('data-pe-trad')); if (!e) return; b.disabled = true; b.textContent = window.LDI18N ? LDI18N.t('Traduciendo…') : 'Traduciendo…'; var l = [dicho(e)]; if (e.cita && e.cita !== dicho(e)) l.push(e.cita);
    api('/periodista/traducir', { method: 'POST', body: { textos: l } }).then(function (r) { var p = document.createElement('div'); p.className = 'pe-trad'; p.innerHTML = '<p class="pe-sub">Traducción hecha por inteligencia artificial. La que vale es la original.</p>' + r.textos.map(function (t) { return '<p data-no-i18n>' + esc(t) + '</p>'; }).join(''); b.parentNode.parentNode.insertBefore(p, b.parentNode.nextSibling); b.remove(); }, function (er) { b.disabled = false; b.textContent = 'Traducir esta pieza'; alert(window.LDI18N ? LDI18N.t(er.message) : er.message); });
  });
  // De qué pregunta es cada pieza, y su color: el mismo en las preguntas, en los cuadros y en el puzzle.
  function deQue(id) { var D = R.de || {}, l = preguntas(); if (D[id] && l.indexOf(D[id]) >= 0) return D[id]; return l.filter(function (k) { var G = R.E.grupos[k]; return G.fichas.indexOf(id) >= 0 || G.mas.indexOf(id) >= 0 || R.E.pedidos.some(function (p) { return p.k === k && p.fichas.indexOf(id) >= 0; }); })[0] || ''; }
  function color(k) { var i = preguntas().indexOf(k); return i < 0 ? 'pq-x' : 'pq-' + i % 7; }
  function ayuda() {
    return '<details class="pe-ayuda"><summary>Qué hace cada botón</summary><dl><div><dt>Elegir</dt><dd>La pone en tu puzzle, como parte de tu respuesta.</dd></div><div><dt>Me huele raro</dt><dd>Anotas tu sospecha y al final te digo cómo comprobarla.</dd></div><div><dt>Mirarla de cerca</dt><dd>Te muestra de dónde sale, de cuándo es y cómo leerla.</dd></div></dl></details>';
  }
  function buscandoHtml(t) { return '<p class="pe-busca" role="status"><i aria-hidden="true"></i><span>' + t + '</span></p>'; }

  /* ---------- la entrevista ---------- */
  // Lo que ya respondió: dónde parte su historia. Puede ser una pieza o una fecha que escribió.
  function camino() {
    var p = R.hilo.map(function (x) { return R.E && ev(x.id); }).filter(function (e) { return e && R.resp.paso && R.resp.paso.id === e.id; })[0]; if (p) return { desde: p.ini, inicio: p.id };
    var t = R.resp.paso && R.resp.paso.texto, f = t && En.fechas(t, c.hoy(0))[0]; return f ? { desde: f.f } : {};
  }
  function reparte() { if (R.E && R.E.fin) En.reparte(R.E, camino()); }
  function preguntas() { return En.preguntas(R.E); }
  // «5 días después de donde empieza tu historia». Solo si hay un comienzo; si no, no se cuenta nada.
  function distancia(e, g) {
    if (!/^(raro|reuniones|control|aviso)$/.test(g) || R.ley || e.anio || e.mes || e.lobby) return ''; var a = camino().desde, b = a || R.E.comienzo; if (!b || e.id === camino().inicio) return ''; var d = P.dias(b, e.ini), n = Math.abs(d); if (n >= 60) return '<p class="pe-dist"><b data-no-i18n>' + P.lapso(b, e.ini) + '</b> <span>' + (d > 0 ? 'después' : 'antes') + '</span> <span>' + (a ? 'de donde empieza tu historia' : 'del comienzo que dan las fuentes') + '</span></p>';
    return '<p class="pe-dist">' + (d ? '<b data-no-i18n>' + n + '</b> <span>' + (n === 1 ? d > 0 ? 'día después' : 'día antes' : d > 0 ? 'días después' : 'días antes') + '</span>' : '<span>El mismo día</span>') + ' <span>' + (a ? 'de donde empieza tu historia' : 'del comienzo que dan las fuentes') + '</span></p>';
  }
  function elegidas(k) { var D = R.de || {}, G = R.E.grupos[k], P0 = R.E.pedidos.filter(function (p) { return p.k === k; }).reduce(function (l, p) { return l.concat(p.fichas); }, []); return R.hilo.filter(function (x) { return D[x.id] ? D[x.id] === k : G.fichas.indexOf(x.id) >= 0 || G.mas.indexOf(x.id) >= 0 || P0.indexOf(x.id) >= 0; }); }
  function contesto(k) { return elegidas(k).length || R.resp[k] && R.resp[k].texto; }
  function pintarPregunta(n) {
    var l = preguntas(); if (n < 1 || n > l.length) return location.replace(ruta()); if (!vivo) trabajar(); R.n = n; reparte(); var k = l[n - 1];
    root.innerHTML = '<div class="ca pe">' + Ps.etapas(2) + '<p class="pe-avance"><span>Pregunta</span> <b data-no-i18n>' + n + '</b> <span>de</span> <span data-no-i18n>' + l.length + '</span></p><ol class="pe-pasos" data-pz="4" aria-hidden="true">' + l.map(function (x, i) { return '<li class="' + color(x) + ' ' + (i === n - 1 ? 'aqui' : contesto(x) ? 'si' : 'no') + '"></li>'; }).join('') + '</ol><h1 class="pe-preg" tabindex="-1">' + Pre(k)[1] + '</h1><p class="pe-voz">' + Pre(k)[2] + '</p>' + '<div id="peQ" data-k="' + k + '"></div>' + (n === 1 ? ClioEquipo.turno('tu', 'El motor reunió estas piezas y copió sus frases tal cual. No sabe cuál importa en tu caso: eso lo decides tú.') : '') + '<div id="peH" class="pe-barra cp-barra" role="region" aria-label="Tu puzzle"></div></div>';
    pintado = {}; opciones();
  }
  // Con sus títulos: fuentes oficiales, investigación y noticias. En el comienzo no, porque es una línea de tiempo.
  function porClase(l, k) {
    if (k === 'paso' && R.tipo === 'control') return l;
    return En.CATEGORIAS.reduce(function (a, x) { return a.concat(l.filter(function (id) { return En.categoria(doc(ev(id)).clase) === x[0]; })); }, []);
  }
  function enCarril(id, k) { return '<li data-id="' + id + '">' + ficha(id, k) + '</li>'; }
  // Cuenta como revisado lo que de verdad quedó a la vista, no todo lo que se cargó.
  root.addEventListener('cp-ver', function (x) { if (R && R.miradas && !R.miradas[x.detail]) { R.miradas[x.detail] = 1; guardar(); } }); Ps.vigila(root);
  function balanceHtml() {
    var b = En.balance(R.E), faltan = En.CATEGORIAS.filter(function (x) { return !b[x[0]]; }), NO = { oficial: 'No encontré fuentes oficiales sobre este caso.', investigacion: 'No encontré investigación sobre este caso ni sobre el problema en general.', noticia: 'No encontré noticias sobre este caso.' };
    return '<ul class="pe-balance">' + En.CATEGORIAS.map(function (x) { return '<li class="pe-cat--' + x[0] + '"><b data-no-i18n>' + b[x[0]] + '</b> <span>' + x[1] + '</span></li>'; }).join('') + '</ul>' + faltan.map(function (x) { return '<p class="pe-nota"><span>' + NO[x[0]] + '</span> <span>Busqué, y eso también es un dato.</span></p>'; }).join('');
  }
  // Una fuente caída se dice en la pregunta que le toca: sin eso parece que no hubo reuniones o votaciones.
  var CAIDA = { congreso: [/camino|votos|reuniones/, 'El Congreso no respondió ahora, así que aquí faltan los pasos de tu proyecto. No significa que no existan: vuelve a intentarlo más tarde.'], lobby: [/raro|reuniones/, 'El registro de lobby no respondió ahora, así que aquí pueden faltar reuniones. Vuelve a intentarlo más tarde.'], pagos: [/recibe|paso/, 'El registro de pagos del Estado no respondió ahora. Aquí pueden faltar datos.'], camara: [/camino|votos/, 'La Cámara no respondió ahora: muestro la última copia guardada. Puede faltar lo más reciente.'], datos: [/afecta/, 'Una cifra oficial no respondió ahora. Aquí puede faltar.'] };
  function caidasHtml(k) { return Object.keys(CAIDA).filter(function (x) { return R.E.noPude.indexOf(x) >= 0 && CAIDA[x][0].test(k); }).map(function (x) { return '<p class="pe-nota">' + CAIDA[x][1] + '</p>'; }).join(''); }
  function opciones() {
    var d = document.getElementById('peQ'); if (!d) return; var k = d.getAttribute('data-k'), G = R.E.grupos[k], l = G.fichas.concat(elegidas(k).map(function (x) { return x.id; }).filter(function (i) { return G.fichas.indexOf(i) < 0 && !(R.mas[k] && G.mas.indexOf(i) >= 0) && !R.E.pedidos.some(function (p) { return p.k === k && p.fichas.indexOf(i) >= 0; }); })), h = En.hueco(R.E, k, camino()), rs = R.resp[k] || {}, ped = R.E.pedidos.filter(function (p) { return p.k === k; }), an = document.activeElement, esc0 = document.getElementById('peEsc'), foco = an && an === esc0, BR = R.borr || {}, val = esc0 ? esc0.value : BR[k] || rs.texto || '';
    d.innerHTML = (R.tipo === 'ley' && (k === 'camino' || k === 'votos') ? rumboHtml(k === 'camino') : '') + (l.length ? '<p class="pe-guia">' + (k === 'paso' && R.tipo === 'control' ? 'Elige una. Van en orden de fecha. Míralas hacia el lado.' : 'Elige una o varias. Míralas hacia el lado: primero van las oficiales.') + '</p>' : '<p class="pe-nota">' + (G.estado === 'falla' ? 'Algunas búsquedas fallaron, así que no puedo decirte si hay algo aquí. Puedes escribirlo tú o seguir.' : k === 'votos' && R.E.sinVotos ? R.E.sinVotos : k === 'aviso' && camino().inicio && ev(camino().inicio).tema === 'aviso' ? 'No encontré otro aviso además del que elegiste para empezar tu historia.' : Pre(k)[3]) + '</p>') +
      Ps.carril('p-' + k, porClase(l, k).concat(R.mas[k] ? G.mas : []).map(function (id) { return enCarril(id, k); }), 'Pieza') +
      (G.mas.length && !R.mas[k] ? '<button type="button" class="ca-more pe-mas" data-pe-mas="' + k + '"><span>Ver más opciones:</span> ' + G.mas.length + '</button>' : '') +
      '<section class="pe-propia">' + (R.escribe === k || rs.texto || BR[k] || !l.length ? '<form id="peEscF"><label class="ca-lab" for="peEsc">Lo escribo yo</label><textarea id="peEsc" rows="3" maxlength="300">' + esc(val) + '</textarea><p class="pe-sub">Queda como algo que dices tú. Clío buscará fuentes que lo apoyen o lo contradigan.</p><button class="clio-btn" type="submit">Guardar y buscar fuentes</button></form>' : '<button type="button" class="clio-btn" data-pe-esc="' + k + '">Lo escribo yo</button>') +
      ped.map(function (p) { return '<div class="pe-hallo"><p class="pe-huele"><b>Lo dices tú:</b> <span data-no-i18n>' + esc(p.texto) + '</span></p>' + (p.estado === 'espera' ? buscandoHtml('Buscando fuentes sobre lo que escribiste…') : p.estado === 'listo' ? '<p class="pe-guia">Esto encontré. Mira si te da la razón o no.</p>' + Ps.carril('m-' + k + '-' + p.texto.replace(/[^\p{L}\d]+/gu, '-').slice(0, 40), p.fichas.filter(function (id) { return l.indexOf(id) < 0; }).map(function (id) { return enCarril(id, k); }), 'Fuente') : '<p class="pe-nota">' + (p.estado === 'nada' ? 'No encontré fuentes sobre eso. Puedes dejarlo igual: quedará como algo que dices tú.' : 'Ahora no pude buscarlo. Tu respuesta quedó guardada.') + '</p>') + '</div>'; }).join('') + '</section>' +
      (k === 'recibe' && R.E.sinPagos ? '<p class="pe-nota"><span>No están entre los mayores proveedores del Estado este año:</span> <span data-no-i18n>' + esc(R.E.sinPagos) + '</span>. <span>Eso no prueba que no reciban plata pública.</span></p>' : '') + (k === 'recibe' && R.E.pagosDe && !R.E.pagosDe.falla ? '<p class="pe-nota"><span>Presupuesto Abierto no muestra a quién le paga este organismo:</span> <span data-no-i18n>' + esc(R.E.pagosDe.quien) + '</span>. <a href="' + esc(R.E.pagosDe.url || 'https://presupuestoabierto.gob.cl/') + '" target="_blank" rel="noopener">Buscarlo a mano en el sitio oficial ↗</a></p>' : '') + caidasHtml(k) + (/raro|reuniones/.test(k) && R.E.copiaLobby ? '<p class="pe-nota"><span>El registro de lobby no respondió ahora. Muestro la copia que Clío guardó el</span> <span data-no-i18n>' + c.fechaEs(R.E.copiaLobby) + '</span>.</p>' : '') + (k === 'raro' && R.E.lobbyAtrasado ? '<p class="pe-nota">El registro oficial de lobby llega con semanas de retraso. Puede haber reuniones que todavía no aparecen.</p>' : '') +
      (h ? '<div class="pe-nota"><p><span>No encontré qué hizo la autoridad entre</span> ' + c.fecha(h.desde) + ' <span>y</span> ' + c.fecha(h.hasta) + '. <span>Eso no prueba que no hiciera nada, pero es una buena pregunta.</span></p><button type="button" class="clio-btn" data-pe-epoca="' + h.desde.slice(0, 7) + '">Buscar noticias de esa época</button></div>' : '') +
      (l.length ? ayuda() : '') + '<p class="pe-otras"><a href="' + ruta('noticias') + '">Buscar más noticias, atrás o adelante en el tiempo</a></p><p class="pe-otras"><a href="' + ruta('como') + '">Mira cómo se hizo: qué buscó Clío y qué dejó fuera</a></p>';
    if (foco) { var ne = document.getElementById('peEsc'); if (ne) { ne.focus({ preventScroll: true }); ne.setSelectionRange(ne.value.length, ne.value.length); } } guardar(); pieDe(k);
  }
  function pieDe(k) {
    var b = document.getElementById('peH'); if (!b) return; var l = preguntas(), n = l.indexOf(k) + 1, fin = n === l.length, m = R.hilo.length;
    b.innerHTML = '<a class="clio-btn cp-atras" href="' + (k ? n > 1 ? ruta('p' + (n - 1)) : ruta() : ruta('p' + (R.n || 1))) + '" aria-label="Atrás">←</a><p><b>Tu puzzle</b> <span>Piezas:</span> <span data-no-i18n>' + m + '</span>' + guardadoHtml() + '</p>' + (k ? '<a class="clio-btn clio-btn--primary" href="' + ruta(fin ? 'armar' : 'p' + (n + 1)) + '">' + (fin ? 'Armar mi puzzle →' : contesto(k) ? 'Siguiente pregunta →' : 'Todavía no lo sé →') + '</a>' : '<a class="clio-btn clio-btn--primary" href="' + ruta('p' + (R.n || 1)) + '">Volver a las preguntas</a>');
  }
  // Escribir la respuesta: vale como opinión de la persona y Clío busca qué hay sobre eso.
  function escribir(k, t) {
    if (!vivo) trabajar(); var mia = R; R.resp[k] = R.resp[k] || {}; R.resp[k].texto = t; R.escribe = ''; if (R.borr) delete R.borr[k]; if (t.length < 5) { opciones(); return; }
    if (R.E.pedidos.some(function (p) { return p.k === k && p.texto === t; })) return opciones();
    var q = vivo.pedido(t), p = R.E.pedidos[R.E.pedidos.length - 1]; p.k = k; guardar(); opciones(); q.then(function () { if (R !== mia) return; reparte(); guardar(); refrescar(); });
  }
  // Las respuestas escritas no son piezas: no tienen fuente. Van aparte, y así se cuentan.
  function propias() { return R.E ? preguntas().filter(function (k) { return R.resp[k] && R.resp[k].texto; }).map(function (k) { return { p: Pre(k)[1], t: R.resp[k].texto }; }) : []; }
  function veoTodo() { return (R.veo + propias().map(function (x) { return ' También dice, sin fuente: ' + x.t; }).join('')).slice(0, 700); }
  function vistasTodas() { var j = {}; Object.keys(R.miradas).forEach(function (i) { j[i] = 'vista'; }); Object.keys(R.juicio).forEach(function (i) { j[i] = R.juicio[i]; }); return j; }

  /* ---------- la bandeja: más noticias, atrás o adelante en el tiempo ---------- */
  function libres() { return R.E.bandeja.filter(function (i) { return !R.juicio[i] && !enHilo(i) && !R.miradas[i] && ev(i); }); }
  function yaVistas() { return R.E.bandeja.filter(function (i) { return R.miradas[i] && !R.juicio[i] && !enHilo(i) && ev(i); }); }
  function carta(id) {
    var e = ev(id); if (!e) return ''; var k = claseDe(e), j = R.juicio[id];
    return '<li class="pe-carta pe-f--' + k + '" id="c-' + id + '"><p class="pe-sub"><b>' + CLASE[k] + '</b> · <span data-no-i18n>' + esc(e.medio) + '</span> · ' + cuando(e) + '</p><h3 data-no-i18n lang="es">' + esc(dicho(e)) + '</h3>' + (e.que && !e.titular ? '<p class="pe-frase" data-no-i18n lang="es">«' + esc(X.corta(e.cita, 220)) + '»</p>' : '') + sello(e) + '<p><a href="' + esc(doc(e).url) + '" target="_blank" rel="noopener">Leer el original ↗</a></p>' +
      '<div class="pe-juicio" role="group" aria-label="¿Qué haces con ella?"><button type="button" data-pe-usa="' + id + '">Usar</button><button type="button" data-pe-duda="' + id + '" aria-pressed="' + (j === 'duda') + '">En duda</button><button type="button" data-pe-no="' + id + '" aria-pressed="' + (j === 'no') + '">Descartar</button></div></li>';
  }
  function dibujo() {
    // Cada punto es una pieza en su fecha. Los llenos son los de tu puzzle.
    var l = P.gruposDe(R.E).reduce(function (a, k) { return a.concat(R.E.grupos[k].fichas); }, []).concat(R.E.bandeja, R.hilo.map(function (x) { return x.id; })).filter(function (i, n, z) { return z.indexOf(i) === n; }).map(ev).filter(function (e) { return e && !e.anio && R.juicio[e.id] !== 'no'; }), corta = c.hoy(1500), T = R.E.tramos; l = l.filter(function (e) { return e.ini >= corta || enHilo(e.id); }); if (l.length < 2) return '';
    var a = T.map(function (t) { return t.desde; }).concat(l.map(function (e) { return e.ini; })).sort()[0], b = c.hoy(0), t0 = Date.parse(a), w = Date.parse(b) - t0 || 1, A = T[R.E.tramo] || { desde: a, hasta: b }, x = function (f) { return Math.max(0, Math.min(100, (Date.parse(f) - t0) / w * 100)); };
    return '<div class="pe-linea" role="img" aria-label="Línea de tiempo con tus piezas"><i class="pe-tramo" style="inset-inline-start:' + x(A.desde).toFixed(1) + '%;width:' + Math.max(2, x(A.hasta) - x(A.desde)).toFixed(1) + '%"></i>' + l.map(function (e) { return '<i class="pe-punto pe-f--' + claseDe(e) + (enHilo(e.id) ? ' si' : '') + '" style="inset-inline-start:' + x(e.ini).toFixed(1) + '%"></i>'; }).join('') + '</div><p class="pe-ext"><span>' + c.fecha(a) + '</span><span>' + c.fecha(b) + '</span></p>';
  }
  function bandeja() {
    var E = R.E; if (!E.fin) return ''; var l = libres(), n = P.TANDA, i = R.desde < l.length ? R.desde : 0, van = l.slice(i, i + n), duda = Object.keys(R.juicio).filter(function (k) { return R.juicio[k] === 'duda' && ev(k) && !enHilo(k); }), no = Object.keys(R.juicio).filter(function (k) { return R.juicio[k] === 'no' && ev(k); }), A = E.tramos[E.tramo] || {}, Z = E.ultimaTanda, quedan = P.AMPLIACIONES - E.ampliaciones;
    return '<section class="pe-g pe-band" id="g-mas"><h2 tabindex="-1">Elige de qué época leer</h2><p class="pe-voz">Revisa las que quieras, de la época que quieras. Dos personas con las mismas piezas pueden llegar a historias distintas.</p>' + dibujo() +
      (E.ampliando ? buscandoHtml(/^\d/.test(E.ampliando) ? 'Buscando en esas fechas…' : E.ampliando === 'atras' ? 'Yendo más atrás…' : 'Yendo más adelante…') : (R.fallaMas ? '<p class="pe-nota">' + esc(R.fallaMas) + '</p>' : Z ? '<p class="pe-nota" role="status">' + (Z.n ? '<span>Noticias nuevas:</span> <b data-no-i18n>' + Z.n + '</b>. ' : '<span>No encontré nada nuevo.</span> ') + '<span>Busqué entre</span> ' + c.fecha(Z.desde) + ' <span>y</span> ' + c.fecha(Z.hasta) + '. ' + (Z.n ? '' : '<span>Eso no prueba que no se publicara nada: el buscador no tiene todas las noticias antiguas.</span>') + '</p>' : '')) +
      (van.length ? Ps.carril('n-' + i, van.map(carta), 'Noticia', 'cp-cartas') + (l.length > n ? '<button type="button" class="ca-more pe-mas" data-pe-a="otras"><span>Ver otras. Quedan sin revisar:</span> ' + (l.length - van.length) + '</button>' : '') : '<p class="pe-nota">No tengo otras que no hayas visto. Ve más atrás o más adelante y busco nuevas.</p>') +
      '<div class="pe-viaje"><button type="button" class="clio-btn" data-pe-a="atras"' + (E.ampliando || quedan < 1 ? ' disabled' : '') + '>← Más atrás</button><button type="button" class="clio-btn" data-pe-a="adelante"' + (E.ampliando || quedan < 1 || !(A.hasta < c.hoy(0)) ? ' disabled' : '') + '>Más adelante →</button></div>' +
      '<form id="peMesF" class="pe-pide-l"><label class="ca-lab" for="peMes">Ir a un mes</label><input type="month" id="peMes" min="2015-01" max="' + c.hoy(0).slice(0, 7) + '" required><button class="clio-btn" type="submit"' + (E.ampliando || quedan < 1 ? ' disabled' : '') + '>Ir</button></form><p class="pe-sub"><span>Viajes en el tiempo que te quedan en esta investigación:</span> <span data-no-i18n>' + Math.max(0, quedan) + '</span></p>' +
      (yaVistas().length ? '<details class="pe-sin"><summary><span>Las que ya viste en las preguntas:</span> <span data-no-i18n>' + yaVistas().length + '</span></summary><ul class="pe-cartas">' + yaVistas().map(carta).join('') + '</ul></details>' : '') + (duda.length ? '<details class="pe-sin"' + (R.abDuda ? ' open' : '') + '><summary><span>En duda:</span> <span data-no-i18n>' + duda.length + '</span></summary><ul class="pe-cartas">' + duda.map(carta).join('') + '</ul></details>' : '') + (no.length ? '<details class="pe-sin"><summary><span>Descartadas:</span> <span data-no-i18n>' + no.length + '</span></summary><p class="pe-sub">No se pierden: al final Clío mira si alguna contradice lo que concluyes.</p><ul class="pe-cartas">' + no.map(carta).join('') + '</ul></details>' : '') + '</section>';
  }
  function viajar(a) {
    if (!vivo) trabajar(); var mia = R; R.fallaMas = ''; R.desde = 0;
    vivo.mas(a).then(function (z) { if (R !== mia) return; if (z && z.fin) R.fallaMas = 'Ya estás en las noticias más nuevas.'; if (z && z.tope) R.fallaMas = 'Usaste todos los viajes en el tiempo de esta investigación.'; guardar(); refrescar(); }, function (e) { if (R !== mia) return; R.fallaMas = LDEspera.texto(e); refrescar(); });
  }
  // Lo que Clío entendió, mientras busca. Cuando termina, empieza la entrevista.
  function pintar() {
    if (R.falla) { root.innerHTML = '<div class="ca pe"><a class="ca-back" href="#">← Clío</a>' + Ps.etapas(1) + '<h1>No pude seguir</h1><div class="ca-note ca-note--warn"><p>' + esc(R.falla) + '</p></div><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-pe-a="otra">Volver a intentar</button></div></div>'; return; }
    if (!vivo) trabajar();
    root.innerHTML = '<div class="ca pe"><button class="ca-back ca-more" type="button" data-pe-a="tipo">← Otro tipo de puzzle</button>' + Ps.etapas(1) + '<p class="pe-tipo">' + Z.tipo(R.tipo).nombre + '</p><h1 class="cr-q" data-no-i18n>' + esc(R.ley ? X.corta(R.ley.titulo, 120) : R.caso.nombre || R.q) + '</h1>' + (R.ley && R.ley.titulo.length > 120 ? '<details class="pe-sin"><summary>Ver el título completo</summary><p data-no-i18n lang="es">' + esc(R.ley.titulo) + '</p></details>' : '') + '<div id="peS" aria-live="polite"></div><div id="peB"></div></div>';
    pintado = {}; grupos();
  }
  function entrada() {
    var E = R.E, n = E.docs.length; if (!E.fin) return buscandoHtml('Leyendo noticias, documentos y registros. Suele tardar menos de un minuto.') + (n ? '<p class="pe-sub"><span>Textos revisados:</span> <b data-no-i18n>' + n + '</b></p>' : '');
    var l = preguntas(), ya = l.filter(contesto).length, i = R.n && R.n <= l.length ? R.n : 1;
    return '<p class="ca-lead"><span>Revisé</span> <b data-no-i18n>' + n + '</b> <span>textos. Ahora me toca preguntarte a ti.</span></p>' + balanceHtml() + '<div class="ca-actions"><a class="clio-btn clio-btn--primary" href="' + ruta('p' + (ya ? i : 1)) + '">' + (ya ? 'Seguir donde quedé' : 'Empezar') + '</a>' + (ya ? '<a class="clio-btn" href="' + ruta('armar') + '">Ver mi puzzle</a>' : '') + '</div><p class="pe-sub"><span>Preguntas:</span> <span data-no-i18n>' + l.length + '</span>. <span>Puedes saltarte las que quieras.</span> ' + guardadoHtml() + '</p>';
  }
  // Por qué no hay más: hasta dónde llegó el proyecto y qué pasó con otros sobre lo mismo.
  function rumboHtml(todo) {
    var q = R.E.rumbo, l = q && q.otros || []; if (!q || !todo && !q.quieto) return ''; var si = l.filter(function (y) { return y.votado; }), otros = q.quieto ? si.concat(l.filter(function (y) { return !y.votado; })).slice(0, 4) : si.slice(0, 3); if (!q.quieto && !otros.length) return ''; if (!todo) { otros = si.slice(0, 3); if (!otros.length) return ''; }
    return '<section class="pe-rumbo"><h2>' + (!todo ? 'Los que sí se votaron' : q.quieto ? '¿Por qué no hay más?' : 'Otros proyectos sobre lo mismo') + '</h2>' + (!todo ? '<p>Este no llegó a votarse, pero estos sobre lo mismo sí.</p>' : q.quieto ? '<p><span>Este proyecto entró el</span> ' + c.fecha(q.ingreso) + ' <span>y los registros abiertos no muestran ningún paso posterior. Por eso no hay votaciones.</span></p>' + (si.length ? '<p>Pero el tema no quedó ahí: otros proyectos sobre lo mismo sí avanzaron.</p>' : otros.length ? '<p>Encontré otros proyectos sobre lo mismo. Ninguno registra votaciones.</p>' : '<p>Tampoco encontré otros proyectos parecidos. Puedes preguntarle a la Cámara en qué quedó.</p>') : '<p>El Congreso también discutió estos. Pueden completar tu historia.</p>') +
      (otros.length ? '<ul>' + otros.map(function (y) { var n = Math.abs(y.dias); return '<li><b data-no-i18n lang="es">' + esc(X.corta(y.titulo, 190)) + '</b><span>Boletín</span> <span data-no-i18n>' + esc(y.boletin) + '</span> · ' + c.fecha(y.ingreso) + (n < 400 ? ' · <span data-no-i18n>' + n + '</span> <span>' + (n === 1 ? y.dias < 0 ? 'día antes que el tuyo' : 'día después que el tuyo' : y.dias < 0 ? 'días antes que el tuyo' : 'días después que el tuyo') + '</span>' : '') + '. ' + (y.ley ? '<strong><span>Hoy es la Ley</span> <span data-no-i18n>' + esc(y.ley) + '</span>.</strong>' : y.votado ? '<strong>Llegó a votarse.</strong>' : '<span>Sin votaciones registradas.</span>') + (y.votado ? '<br><button type="button" class="clio-btn" data-pe-otraley="' + esc(y.boletin) + '">Investigar esta también</button>' : '') + '</li>'; }).join('') + '</ul><p class="pe-sub">Tratan del mismo tema. El registro no dice si uno reemplazó al otro.</p>' : '') + '</section>';
  }
  // Se abre como otra investigación: la que tenía queda guardada.
  function otraLey(b) {
    var y = (R.E.rumbo.otros || []).filter(function (z) { return z.boletin === b; })[0]; if (!y) return; guardar(); var q = limpia('Boletín ' + b + ': ' + X.corta(y.titulo, 200)), n = nueva(q);
    n.casos = []; n.caso = { nombre: X.corta(y.titulo, 85), empresas: [] }; n.objetivo = limpia(y.titulo).slice(0, 200); n.tipo = 'ley'; n.ley = { boletin: b, titulo: y.titulo }; limpiarDe(n); R = n; vivo = turnoDe = null; usarLibre(); guardar(); c.go(ruta());
  }
  function limpiarDe(n) { ['sosp', 'mas', 'juicio', 'resp', 'miradas', 'ab', 'vistas', 'de'].forEach(function (k) { n[k] = {}; }); }
  function pintarNoticias() {
    if (!vivo) trabajar(); reparte();
    root.innerHTML = '<div class="ca pe">' + Ps.etapas(2) + '<h1>Más noticias</h1><div id="peN"></div><div id="peH" class="pe-barra cp-barra" role="region" aria-label="Tu puzzle"></div></div>'; pintado = {}; grupos();
  }
  // El dato propio del tema que Clío todavía no puede traer sola: se dice cuál es y dónde está.
  function faltaDato() {
    var l = R.E.temas.map(M.tema).filter(function (t) { return t && t.falta; }); if (!R.E.fin || !l.length || R.ley) return '';
    return '<details class="pe-sin"><summary>Datos que tendrías que mirar tú</summary>' + l.map(function (t) { return '<p><span>' + t.falta[0] + '</span> <a href="' + t.falta[1] + '" target="_blank" rel="noopener">Abrir la página oficial ↗</a></p>'; }).join('') + '</details>';
  }
  function corrige() {
    var E = R.E, C = E.claves, t = E.temas;
    function campo(id, n, v) { return '<label class="ca-lab" for="' + id + '">' + n + '</label><input type="text" id="' + id + '" maxlength="60" value="' + esc(v || '') + '">'; }
    function lista(id, n, v, vacio) { return '<label class="ca-lab" for="' + id + '">' + n + '</label><select id="' + id + '">' + (vacio ? '<option value="">Ninguno</option>' : '') + M.LISTA.map(function (x) { return '<option value="' + x.id + '"' + (x.id === v ? ' selected' : '') + '>' + x.nombre + '</option>'; }).join('') + '</select>'; }
    return '<form id="peCorrF" class="pe-bordes"><h2>Ajusta lo que entendí</h2>' + lista('coT1', 'Tema', t[0]) + lista('coT2', 'Segundo tema, si toca dos', t[1], true) + campo('coE', R.tipo === 'dinero' ? 'Empresa o institución' : 'Parte señalada', E.empresas[0]) + campo('coO', R.tipo === 'dinero' ? 'Organismo público' : 'Quién está a cargo', C.organismo) + campo('coL', 'Dónde', C.lugar) + '<p class="pe-sub">Clío volverá a buscar con estos datos. Las piezas de tu puzzle se pierden.</p><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="submit">Buscar de nuevo</button><button class="clio-btn" type="button" data-pe-a="nocorregir">Dejarlo así</button></div></form>';
  }
  // Lo que Clío entendió del caso y dónde buscó: lo primero que se arma. Dónde y cuándo empezó, quiénes están y dónde se buscó.
  function bordes() {
    var E = R.E, C = E.claves, ks = Object.keys(E.sitios), con = ks.filter(function (k) { return E.sitios[k]; }), sin = ks.filter(function (k) { return !E.sitios[k]; });
    function fila(t, v) { return '<div><dt>' + t + '</dt><dd>' + v + '</dd></div>'; }
    if (R.corrige) return corrige();
    return '<details class="pe-bordes"' + (E.fin ? '' : ' open') + '><summary>' + (E.fin ? 'Lo que entendí de tu caso' : 'Así voy a investigar tu caso') + '</summary><p class="pe-voz">Clío usa estos datos para decidir en qué fuentes buscar. Si algo está mal, ajústalo y vuelvo a buscar.</p><dl>' + (E.temas.length ? fila('Tema', E.temas.map(function (t) { return '<span>' + M.tema(t).nombre + '</span>'; }).join(' + ')) : '') + (R.ley ? fila('Proyecto', '<span>Boletín</span> <span data-no-i18n>' + esc(R.ley.boletin) + '</span>') : R.tipo === 'dinero' ? '' : fila('Cuándo empezó, según las fuentes', E.comienzo ? c.fecha(E.comienzo) : E.fin ? '<span>No encontré una fecha</span>' : '<span>Todavía no lo sé</span>')) +
      (E.ley ? (E.ultimoPaso ? fila('Último paso registrado', c.fecha(E.ultimoPaso)) : '') : (E.empresas.length ? fila(R.tipo === 'dinero' ? 'Empresa o institución' : 'Parte señalada', '<span data-no-i18n>' + esc(E.empresas.join(', ')) + '</span>') : '') + (C.organismo ? fila(R.tipo === 'dinero' ? 'Organismo público' : 'Quién está a cargo', '<span data-no-i18n>' + esc(C.organismo) + '</span>') : '') + (C.lugar || C.faena ? fila('Dónde', '<span data-no-i18n>' + esc([C.faena, C.lugar].filter(Boolean).join(', ')) + '</span>') : '')) +
      '</dl>' + (ks.length ? '<details class="pe-sin"><summary>' + (E.fin ? 'Dónde busqué' : 'Dónde estoy buscando') + '</summary>' + (con.length ? '<p><span>Con piezas:</span> <span data-no-i18n>' + con.map(function (k) { return esc(k) + ' (' + E.sitios[k] + ')'; }).join(', ') + '</span></p>' : '') + (E.fin && sin.length ? '<p><span>También busqué aquí y no encontré nada útil:</span> <span data-no-i18n>' + esc(sin.join(', ')) + '</span></p>' : '') + '</details>' : '') + (E.ley && E.ultimoPaso && !E.esLey && (Date.parse(c.hoy(0)) - Date.parse(E.ultimoPaso)) / 864e5 > 180 ? '<p class="pe-nota">El registro abierto no trae pasos posteriores. No significa que el proyecto esté detenido: puede haber avances que esta fuente no tiene.</p>' : '') + (E.lobbyAtrasado ? '<p class="pe-nota">El registro abierto de lobby llega con semanas de retraso: todavía no trae reuniones posteriores al comienzo del problema. Puede haberlas.</p>' : '') + (E.sinIA ? '<p class="pe-nota">La IA no respondió, así que repartí las noticias por palabras y por fecha. Puede haber alguna en una pregunta que no es.</p>' : '') + faltaDato() + (E.sinBusquedas ? '<p class="pe-nota" data-no-i18n>' + esc(E.sinBusquedas) + '</p>' : '') + (R.ley || !E.temas.length && !E.fin ? '' : '<div class="ca-actions"><button type="button" class="clio-btn" data-pe-a="corregir">Ajustar estos datos</button></div>') + '</details>';
  }
  // Cada pregunta es una pieza con su color; las sin responder son huecos. La última es la conclusión: sin ella no se ve ninguna imagen.
  function tablero() {
    var listo = R.veo.trim().length > 9;
    return '<ul class="pe-tablero" data-pz="14" aria-label="Tu puzzle">' + preguntas().map(function (k, i) { var n = elegidas(k).length, t = R.resp[k] && R.resp[k].texto; return '<li class="' + color(k) + ' ' + (n || t ? 'si' : 'no') + '"><button type="button" data-pe-ver="' + (i + 1) + '"><span>' + Pre(k)[1] + '</span><b>' + (n ? '<span class="pe-n" data-no-i18n>' + n + '</span> <span>' + (n === 1 ? 'pieza' : 'piezas') + '</span>' : t ? 'Lo dices tú' : 'Sin responder') + '</b></button></li>'; }).join('') +
      '<li class="pq-tu ' + (listo ? 'si' : 'no') + '"><button type="button" data-pe-a="aconcluir"><span>Tu conclusión</span><b>' + (listo ? '<span data-no-i18n>«' + esc(X.corta(R.veo, 90)) + '»</span>' : R.hilo.length > 1 ? 'Esta pieza la pones tú' : 'Se escribe cuando tengas dos piezas') + '</b></button></li></ul>';
  }
  var pintado = {};
  function pon(id, h) { var s = document.getElementById(id); if (!s || pintado[id] === h || id === 'peB' && R.corrige && document.getElementById('peCorrF')) return; pintado[id] = h; s.innerHTML = h; }
  // Vuelve a escribir solo lo que cambió de la pantalla en que está la persona.
  function grupos() { if (!R.E) return; if (document.getElementById('peQ')) return opciones(); if (document.getElementById('peB')) { pon('peS', entrada()); pon('peB', bordes()); } if (document.getElementById('peN')) { pon('peN', bandeja()); pieDe(''); } }
  function refrescar() { if (R.caso && document.querySelector('#peB, #peQ, #peN') && (enRuta() || enRuta('noticias') || enRuta('p' + R.n))) grupos(); }
  function irA(id) { var s = document.getElementById(id); if (!s) return; Ps.ir(id); s.scrollIntoView({ block: 'start' }); var h = s.querySelector('h2, h3'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }

  /* ---------- 3. el hilo: aquí trabaja la persona ---------- */
  var TOBS = { sospecha: 'Para comprobar tu sospecha', fecha: 'Esta fecha no calza', lados: 'Aquí hay un hueco', logica: 'Aquí puede haber una pieza forzada', salto: 'Aquí hay un salto', sesgo: 'Dejaste esto fuera', error: 'Compara esto con su fuente', palabra: 'Cuida esta palabra', cifra: 'Revisa este número', tiempo: 'Mira el tiempo que pasó', publico: 'Piensa en quien te escucha', contradiccion: 'Estas piezas no calzan', falta: 'Esta pieza quedó sin elegir', fuerte: 'Esto está bien logrado' };
  var ARMAR = {
    1: function (n) {
      return '<h1>Así va tu puzzle</h1><p class="ca-lead">' + (n > 1 ? 'El número dice cuántas fuentes elegiste para cada pregunta. Falta la pieza más importante: tu conclusión.' : 'Cada pregunta es una pieza. Necesitas elegir al menos dos fuentes para ver una imagen.') + '</p>' + tablero() + '<p class="pe-sub">Toca una pieza para volver a su pregunta.</p>' +
        (propias().length ? '<details class="pe-sin"><summary>Lo que dices tú, sin fuente</summary>' + propias().map(function (x) { return '<p class="pe-huele"><b>' + x.p + '</b> <span data-no-i18n>' + esc(x.t) + '</span></p>'; }).join('') + '</details>' : '') + '<p class="pe-otras"><a href="' + ruta('mapa') + '">Ver el mapa del caso</a></p>' +
        Ps.barra(ruta('p' + (R.n || 1)), '', n > 1 ? sig('armar2', 'Unir mis piezas') : '');
    },
    2: function (n) {
      return '<h1>Une tus piezas</h1><p class="ca-lead">Van de izquierda a derecha, como las vas a contar. Decide el orden y cómo se une cada una con la anterior.</p>' +
        Ps.carril('hilo', R.hilo.map(function (x, i) {
          var e = ev(x.id), kq = deQue(x.id);
          return '<li class="' + color(kq) + ' si" id="h-' + x.id + '"><div class="cp-pieza">' + (kq ? '<p class="pe-deq">' + Pre(kq)[1] + '</p>' : '') + '<p class="pe-sub"><b data-no-i18n>' + (i + 1) + '.</b> ' + cuando(e) + ' · <span data-no-i18n>' + esc(e.medio) + '</span></p><p class="pe-idea" data-no-i18n lang="es">' + esc(dicho(e)) + '</p>' + original(e) + (R.sosp[x.id] ? '<p class="pe-huele"><b>Me huele raro:</b> <span data-no-i18n>' + esc(R.sosp[x.id]) + '</span></p>' : '') +
            (i ? '<div class="pe-unec"><p class="pe-sub"><b>¿Cómo se une con la anterior?</b></p><div class="pe-une" role="group" aria-label="Cómo se une con la anterior">' + UNE.map(function (u) { return '<button type="button" class="ca-chip" data-pe-une="' + u[0] + '" data-pe-i="' + i + '" aria-pressed="' + (x.une === u[0]) + '">' + u[1] + '</button>'; }).join('') + '</div><p class="pe-unex" aria-live="polite">' + (queUne(x.une) || 'Toca una y te digo qué significa.') + '</p></div>' : '<p class="pe-sub">Aquí empieza tu historia.</p>') +
            '<div class="pe-mueve">' + (i ? '<button type="button" class="ca-more" data-pe-sube="' + i + '">← Contarla antes</button>' : '') + (i < n - 1 ? '<button type="button" class="ca-more" data-pe-sube="' + (i + 1) + '" data-pe-de="' + i + '">Contarla después →</button>' : '') + '<button type="button" class="ca-more" data-pe-ir="' + x.id + '">Volver a su pregunta</button><button type="button" class="ca-more" data-pe-saca="' + x.id + '">Quitar</button></div></div></li>';
        }), 'Pieza', 'cp-parejo cp-hilo') + Ps.barra(ruta('armar'), '', sig('armar3', 'Escribir mi conclusión'));
    },
    3: function () {
      return '<h1>Ahora te toca a ti: escribe tu conclusión</h1>' + ClioEquipo.turno('tu', 'Es la pieza que falta. Con ella y tus fuentes, Clío arma el texto que después vas a poder publicar.') +
        '<div class="cp-concluye"><label class="ca-lab" for="peVeo">Al mirar mis piezas juntas, veo que…</label><textarea id="peVeo" rows="6" maxlength="700">' + esc(R.veo) + '</textarea><p class="pe-sub" id="peVeoN"></p></div><details class="pe-sin"><summary>Ver mis piezas mientras escribo</summary><ol class="cp-recuerda">' + R.hilo.map(function (x) { var e = ev(x.id); return '<li><span data-no-i18n lang="es">' + esc(X.corta(dicho(e), 150)) + '</span> <span class="pe-sub">(<span data-no-i18n>' + esc(e.medio) + '</span>, ' + cuando(e) + ')</span></li>'; }).join('') + '</ol></details>' +
        '<p class="ca-lab" id="peQuien">¿A quién se lo vas a contar?</p><div class="ca-ex" role="group" aria-labelledby="peQuien">' + PUBLICO.map(function (p) { return '<button type="button" class="ca-chip" data-pe-pub="' + p[0] + '" aria-pressed="' + (R.publico === p[0]) + '">' + p[1] + '</button>'; }).join('') + '</div><p class="pe-sub" id="pePubQ" aria-live="polite">' + pubQue(R.publico) + '</p><p class="pe-nota" id="peVeoM" role="alert"></p>' +
        Ps.barra(ruta('armar2'), '', '<button type="button" class="clio-btn clio-btn--primary" data-pe-a="concluir">' + (R.txt && R.txt.txt ? 'Ver mi texto →' : 'Crear mi texto →') + '</button>');
    },
    4: function () { return pasoTexto() + Ps.barra(ruta('armar3'), '', R.txt && R.txt.estado === 'espera' ? '' : sig('balance', 'Ver qué tan firme quedó')); }
  };
  function pintarHilo() {
    if (!vivo) trabajar(); R.hilo = R.hilo.filter(function (x) { return ev(x.id); }); acomodar(); var n = R.hilo.length; if (lam > 1 && n < 2) { return c.go(ruta('armar')); }
    root.innerHTML = '<div class="ca pe">' + Ps.etapas(lam < 3 ? 3 : 4) + ARMAR[lam](n) + '</div>'; if (lam === 3) cuentaVeo();
  }
  // Antes de avanzar se ve si ya alcanza: nadie tiene que adivinar por qué el botón no hace nada.
  function cuentaVeo() { var d = document.getElementById('peVeoN'), t = R.veo.trim().length; if (d) d.textContent = window.LDI18N ? LDI18N.t(t > 9 ? 'Se guarda sola. La puedes cambiar cuando quieras.' : 'Con una frase basta. Dila como se la contarías a un vecino.') : t > 9 ? 'Se guarda sola. La puedes cambiar cuando quieras.' : 'Con una frase basta. Dila como se la contarías a un vecino.'; }
  function acomodarUna(q, i) { q.con = R.hilo[i - 1].id; R.unes = R.unes || {}; if (q.une) R.unes[q.con + '>' + q.id] = q.une; else delete R.unes[q.con + '>' + q.id]; }
  function llaveH() { return R.hilo.map(function (x) { return x.id + (x.une || ''); }).join(); }
  // Si cambió el orden o una unión después de escribir el texto, se le avisa: el texto cuenta la versión anterior.
  function viejo() { return R.txt && R.txt.txt && R.txt.llave && R.txt.llave !== llaveH(); }
  // Cambió a quién se lo cuenta. Si no tocó el texto, se escribe de nuevo solo; si lo corrigió a mano, se le avisa y no se pierde nada.
  function otroPublico() { return !!(R.txt && R.txt.txt && R.txt.pub && R.txt.pub !== (R.publico || 'familia')); }
  // Dos momentos de la IA, separados: primero ordena lo que armó la persona; después, sin saber quién lo escribió, lo evalúa.
  function textoDe(T) { return T.parrafos.map(function (p) { return p.texto; }).join('\n\n'); }
  function pasoTexto() {
    var T = R.txt;
    return '<h1>Tu texto</h1><p class="ca-lead">Clío une tus piezas en el orden que elegiste. No agrega datos ni opina: tu conclusión va aparte, con tus palabras.</p><section id="peT">' + (viejo() ? '<p class="pe-nota" id="peViejo">Cambiaste el orden o una unión después de escribir este texto. Toca «Escribirlo de nuevo» para que los respete.</p>' : otroPublico() ? '<p class="pe-nota">Cambiaste a quién se lo vas a contar, y tú ya corregiste este texto. Toca «Escribirlo de nuevo» si quieres otra versión: reemplaza lo que corregiste.</p>' : '') +
      (T && T.estado === 'espera' ? buscandoHtml('Ordenando tus piezas…') : T && T.estado === 'falla' ? '<p class="pe-nota">La IA no pudo escribirlo ahora. Puedes escribirlo tú aquí abajo, o intentar en un rato.</p>' : '') +
      (T && T.estado !== 'espera' ? '<label class="ca-lab" for="peTexto">Corrígelo como quieras. Es tuyo.</label><textarea id="peTexto" rows="10" maxlength="4000" data-no-i18n>' + esc(T.txt || '') + '</textarea>' + (T.literal ? '<p class="pe-sub">Algunos párrafos van copiados de la fuente, porque lo que escribió la IA no pasó la revisión.</p>' : '') + (T.txt ? mal('texto', T.txt) : '') : '') +
      '<div class="cp-tuya"><p class="pe-sub">Y debajo, tu conclusión:</p><p data-no-i18n>' + esc(R.veo) + '</p><a class="ca-more" href="' + ruta('armar3') + '">Cambiarla</a></div>' +
      (T && T.estado === 'espera' ? '' : '<details class="pe-sin"' + (T ? '' : ' open') + '><summary>' + (T && T.txt ? '¿Lo quieres distinto?' : 'Pedirle el texto a Clío') + '</summary><label class="ca-lab" for="pePideT">Indicaciones, si quieres</label><input type="text" id="pePideT" maxlength="300" value="' + esc(R.pide || '') + '" placeholder="' + esc(window.LDI18N ? LDI18N.t('Más corto, o parte por el informe') : 'Más corto, o parte por el informe') + '"><div class="ca-actions"><button class="clio-btn" type="button" data-pe-a="redactar">' + (T && T.txt ? 'Escribirlo de nuevo' : 'Ordenar en un texto') + '</button></div></details>') +
      (R.hilo.some(function (x) { return x.une === 'poreso'; }) && T && T.txt ? '<p class="pe-nota">Uniste piezas con «Por eso». El texto las cuenta en ese orden, pero no afirma que una causó la otra: eso lo dices tú.</p>' : '') + '</section>';
  }
  function esOpinion(e) { return /\/(opinion|columnas?|cartas|editorial|blogs?)\//i.test(doc(e).url || ''); }
  function paraIA(e, une) { var x = { une: une || '' }; if (esOpinion(e)) x.op = 1; ['id', 'n', 'cita', 'que', 'quien', 'tipo', 'ini', 'fin', 'anio', 'mes', 'publicada', 'clase', 'medio'].forEach(function (k) { if (e[k] !== undefined) x[k] = e[k]; }); return x; }
  function hiloIA() { return R.hilo.map(function (x) { var y = paraIA(ev(x.id), x.une); y.sospecha = R.sosp[x.id] || ''; return y; }); }
  function redactar() {
    var pd = document.getElementById('pePideT'), mia = R, T = R.txt = { estado: 'espera', txt: '', llave: llaveH(), pub: R.publico || 'familia' }; if (pd) R.pide = limpia(pd.value); guardar(); if (lam === 4 && enRuta('armar')) pintarHilo();
    P.conPaciencia(api, '/periodista/paso', { method: 'POST', body: { paso: 'redactar', pregunta: meta(), caso: R.caso.nombre, veo: veoTodo(), pide: R.pide, publico: R.publico, hilo: hiloIA() } }).then(function (r) { T.txt = T.ia = textoDe(r); T.literal = r.parrafos.some(function (p) { return p.literal; }); T.estado = 'listo'; }, function () { T.estado = 'falla'; }).then(function () { if (R !== mia || R.txt !== T) return; guardar(); if (enRuta('armar') && lam === 4) pintarHilo(); });
  }
  function plano(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  // El tutor ve lo mismo que la persona, y conversa sobre un aviso concreto. No escribe la conclusión por ella.
  function rey(t) { return '<button type="button" class="ca-more rf-pide" data-rf-pide="' + esc(t) + '">Conversarlo con el Rey Filósofo</button>'; }
  // Lo que recibe el tutor cuando la persona está en la rápida: sus piezas, cómo las unió, lo que concluye y lo que Clío le avisó.
  window.ClioAhora = function () {
    if (!R || !/^#(investigar|caminos|rapida)\//.test(location.hash)) return ''; var U = {}, l = ['Pantalla: Investigación rápida' + (enRuta('balance') ? ', balance' : enRuta('armar') ? ', armando el puzzle' : ''), 'Tema: ' + (R.caso && R.caso.nombre || R.q)]; UNE.forEach(function (u) { U[u[0]] = u[1]; });
    if (R.E && R.hilo.length) { l.push('Piezas de su puzzle, en su orden:'); R.hilo.forEach(function (x, i) { var e = ev(x.id); if (e) l.push('- ' + (i && x.une ? '(unida con «' + (U[x.une] || x.une) + '») ' : '') + '[' + (e.anio ? e.ini.slice(0, 4) : e.ini) + '; ' + e.medio + '] ' + dicho(e).slice(0, 320) + (R.sosp[x.id] ? ' · Sospecha que anotó: ' + R.sosp[x.id] : '')); }); } else l.push('Todavía no pone piezas en su puzzle.');
    if (R.E) { var f = preguntas().filter(function (k) { return !contesto(k); }).map(function (k) { return Pre(k)[1]; }); if (f.length) l.push('Preguntas sin responder: ' + f.join(' ')); var n = dejoFuera(12).map(function (i) { var e = ev(i); return '- [' + (e.anio ? e.ini.slice(0, 4) : e.ini) + '; ' + e.medio + '] ' + (dicho(e) + (e.que && e.cita && e.cita !== e.que ? ' «' + e.cita + '»' : '')).slice(0, 260); }); if (n.length && R.hilo.length) l.push('Piezas que vio y dejó fuera:\n' + n.join('\n')); }
    l.push('Lo que concluye: ' + (veoTodo().trim() || 'todavía no lo escribe'));
    if (cruces().length) l.push('Cruces que propuso la inteligencia artificial (noticia, base de datos, lo que aparece y la pregunta):\n' + cruces().map(function (g) { return '- ' + g.noticia.t + ' (' + fuenteDe({ ficha: g.noticia.ficha }) + ') + ' + g.base.t + ' (' + fuenteDe({ ficha: g.base.ficha }) + '). ' + g.cruce + ' ' + (g.mia || g.pregunta); }).join('\n'));
    if (R.obs && R.obs.l.length) l.push('Lo que Clío le observó:\n' + R.obs.l.slice(0, 6).map(function (o) { return '- ' + String(o.t).replace(/<[^>]+>/g, '') + (o.v ? ' «' + o.v + '»' : ''); }).join('\n'));
    if (R.obs && R.obs.luces && R.obs.luces.length) l.push('Luces que Clío puso a cada frase de su conclusión (verde: una pieza lo dice; amarilla: hay que mirar; gris: ninguna pieza lo dice):\n' + R.obs.luces.map(function (x) { return '- ' + ClioLuces.paraRey(x); }).join('\n'));
    var b = R.bal && R.bal.ia; if (b) l.push('Balance: ' + (b.resumen || '') + ['debilidades', 'oportunidades', 'riesgos'].map(function (k) { return (b[k] || []).map(function (o) { return '\n- ' + k + ': ' + o.texto; }).join(''); }).join(''));
    return l.join('\n').slice(0, 11000);
  };
  // «Esto está mal», con la pieza de la que salió la frase.
  function mal(lugar, texto, ficha) { var e = ficha && ev(ficha); return ClioOpinion.boton(lugar, texto, e ? e.medio + ', ' + e.ini + ': ' + X.corta(dicho(e), 180) : ''); }
  // Lo que notaron las reglas fijas, aparte de las luces. Va hacia el lado, junto con las dudas de la IA.
  function otrasObs(O) {
    var l = O.l.filter(function (o) { return !R.vistas[o.k]; }); if (!l.length) return '';
    return '<h2 class="pe-h2">Además, mira esto</h2>' + Ps.carril('obs', l.map(function (o) {
      var e = o.ficha && ev(o.ficha);
      return '<li><article class="pe-o pe-o--' + o.tipo + '"><h3>' + TOBS[o.tipo] + '</h3><p>' + (o.ia ? '<span data-no-i18n>' + esc(o.t) + '</span>' : '<span>' + o.t + '</span>') + (o.v ? ' <b data-no-i18n>«' + esc(o.v) + '»</b>' : '') + '</p>' + (e ? '<p class="pe-ref"><span data-no-i18n lang="es">' + esc(X.corta(dicho(e), 150)) + '</span> <span class="pe-sub">(<span data-no-i18n>' + esc(e.medio) + '</span>, ' + cuando(e) + ')</span></p>' : '') +
        '<div class="pe-pie">' + (e && !enHilo(e.id) ? '<button type="button" class="clio-btn" data-pe-h="' + e.id + '">+ Poner en mi puzzle</button>' : '') + (e ? '<button type="button" class="ca-more" data-pe-ir="' + e.id + '">Ver la pieza</button>' : '') + '<button type="button" class="ca-more" data-pe-visto="' + esc(o.k) + '">Ya lo pensé</button>' + rey(o.t.replace(/<[^>]+>/g, '') + (o.v ? ' «' + o.v + '»' : '')) + '</div>' + (o.ia && !o.fija ? mal('observacion', o.t, o.ficha) : '') + '</article></li>';
    }), 'Aviso');
  }
  function botonLuz(x) { var id = x.ademas ? x.ademas.ficha : x.ficha, e = id && ev(id); return e ? (enHilo(id) ? '' : '<button type="button" class="clio-btn" data-pe-h="' + id + '">+ Poner en mi puzzle</button>') + '<button type="button" class="ca-more" data-pe-ir="' + id + '">Ver la pieza</button>' : ''; }
  // Lo que vio y dejó fuera: primero lo descartado, después lo dudoso, lo que se le ofreció y lo que ni miró.
  function dejoFuera(n) { var de = function (v) { return Object.keys(R.juicio).filter(function (k) { return R.juicio[k] === v && ev(k) && !enHilo(k); }); }; return de('no').concat(de('duda'), P.gruposDe(R.E).reduce(function (l, k) { return l.concat(R.E.grupos[k].fichas); }, []), libres()).filter(function (i, m, z) { return z.indexOf(i) === m && !enHilo(i) && ev(i); }).slice(0, n); }
  function pedirRevision() {
    function llave(o) { return o.tipo + '|' + o.ficha + '|' + (o.v || o.t.slice(0, 40)); }
    var g = miGancho(), H = { hilo: R.hilo.map(function (x) { return { id: x.id, une: x.une, sospecha: R.sosp[x.id] || '' }; }), veo: R.veo, publico: R.publico }, O = R.obs = { estado: 'espera', viva: 1, llaveR: llaveR(), l: P.revisar(R.E, H).map(function (o) { o.k = llave(o); return o; }) }, mia = R;
    var no = Object.keys(R.juicio).filter(function (k) { return R.juicio[k] === 'no' && ev(k) && !enHilo(k); }), fuera = dejoFuera(18), b = { paso: 'evaluar', pregunta: meta(), caso: R.caso.nombre, veo: R.veo, cruce: g ? g.cruce : '', pregunta_final: g ? g.mia || g.pregunta : '', hilo: hiloIA(), fuera: fuera.map(function (i) { return paraIA(ev(i)); }), descartadas: no };
    guardar(); Ps.olvida('luces'); if (enRuta('revisar') && lam === 2) pintarRevisar(); else c.go(ruta('revisar2'));
    P.conPaciencia(api, '/periodista/paso', { method: 'POST', body: b })
      // Si la IA no responde, el motor revisa solo: nadie se queda sin poder publicar por eso.
      .catch(function () { O.sinIA = 1; return api('/periodista/repaso', { method: 'POST', body: Object.assign({ luces: 1 }, b) }); }).then(function (r) {
      var ia = r.observaciones.filter(function (o) { return o.fija; }).map(function (o) { o = { tipo: o.tipo, ficha: o.ficha, t: o.texto, ia: true, fija: o.fija }; o.k = llave(o); return o; }); O.luces = r.semaforo; O.dudas = r.dudas; O.segunda = r.segunda; O.pregunta = r.pregunta_acusa || []; O.culpa = r.culpa_ia || [];
      // Las palabras y los números ya los dicen las luces: no se repiten.
      O.l = ia.concat(O.l.filter(function (y) { return !(O.luces.length && /^(palabra|cifra)$/.test(y.tipo)); })); O.estado = 'listo';
    }, function () { O.estado = 'falla'; }).then(function () { delete O.viva; if (R !== mia || R.obs !== O) return; repinta(); });
  }

  /* ---------- antes de publicar: nada sale sin pasar por aquí ----------
     verde pasa · amarilla se resuelve (cambiarla, agregar la pieza o confirmar que la miró) · gris pasa como opinión · roja no pasa
     La IA puede levantar dudas, nunca dar el visto bueno: por eso su lectura no cuenta entre los pendientes. */
  function miGancho() { return cruces()[R.gancho || 0] || null; }
  function llaveR() { var g = miGancho(); return [R.veo, g ? g.cruce : '', g ? g.mia || g.pregunta : '', R.hilo.map(function (x) { return x.id; }).join()].join('|'); }
  function clave(t) { return plano(t).replace(/^(?:yo )?creo que /, '').replace(/[^a-z0-9ñ]+/g, ' ').trim(); }
  function marca(x) { return (R.marca || {})[clave(x.dice)]; }
  // Ninguna luz pasa sola, tampoco la verde: el motor propone y la persona compara con la cita a la vista (lo pidió Rodrigo: la última decisión es de quien publica).
  function resuelta(x) { return x.alguien ? false : marca(x) === 'opinion' || (x.luz === 'verde' ? marca(x) === 'igual' : x.luz === 'gris' ? marca(x) === 'opinion' : x.luz === 'roja' ? false : marca(x) === 'vista'); }
  function pendientes() { var O = R.obs; return !O || !O.luces ? [] : O.luces.filter(function (x) { return !resuelta(x); }); }
  // Lo último lo responde la persona, porque el motor y la IA pueden no ver una acusación.
  function culpaDicha() { return !!R.culpa && R.culpa.de === llaveR() && /^(no|fuente)$/.test(R.culpa.r); }
  function lista_() { var O = R.obs; return culpaDicha() && !!O && O.estado === 'listo' && !!O.luces && O.llaveR === llaveR() && !pendientes().length && !(O.pregunta || []).length; }
  function cuentaHtml() {
    var l = R.obs && R.obs.luces || [], n = function (f) { return l.filter(f).length; }, uno = function (k, a, b) { return '<b data-no-i18n>' + k + '</b> <span>' + (k === 1 ? a : b) + '</span>'; }, op = n(function (x) { return marca(x) === 'opinion'; }) + (R.obs && R.obs.dudas || 0);
    return [uno(n(function (x) { return x.luz === 'verde' && marca(x) === 'igual'; }), 'frase que comparaste con su fuente', 'frases que comparaste con su fuente'), uno(n(function (x) { return x.luz !== 'gris' && marca(x) === 'vista'; }), 'que miraste y mantienes', 'que miraste y mantienes'), uno(op, 'opinión o duda tuya', 'opiniones o dudas tuyas'), uno(pendientes().length, 'pendiente', 'pendientes')].filter(function (t, i) { return i === 0 || i === 3 || t.indexOf('>0<') < 0; }).join(' · ');
  }
  function botonRev(x) {
    var b = function (a, t, p) { return '<button type="button" class="clio-btn' + (p ? ' clio-btn--primary' : '') + '" data-pe-rev="' + a + '" data-dice="' + esc(x.dice) + '">' + t + '</button>'; };
    if (resuelta(x)) return '<p class="cz-lista"><b>' + (marca(x) === 'opinion' ? 'Va como opinión tuya.' : marca(x) === 'igual' ? '✓ La comparaste: dice lo mismo.' : 'La miraste y la mantienes.') + '</b> <button type="button" class="ca-more" data-pe-rev="deshace" data-dice="' + esc(x.dice) + '">Deshacer</button></p>';
    var eo = x.ficha && ev(x.ficha), abre = eo ? original(eo) : '';
    if (x.alguien) return botonLuz(x) + abre + b('cambia', 'Cambiarla', 1) + '<a class="clio-btn" href="' + ruta('noticias') + '">Buscar una fuente</a>' + b('quita', 'Quitarla') + '<p class="cz-pide"><span>Si es lo que quieres averiguar, pregúntalo sin nombrar a un culpable: «¿Quién revisó las cuentas de la junta?». Si tu pieza sí lo dice, usa sus mismas palabras.</span></p>';
    if (x.luz === 'verde' && marca(x) !== 'distinta') return abre + '<p class="cz-pide"><b>¿Tu fuente dice esto mismo?</b> <span>Fíjate en quién, cuánto, cuándo y si ya ocurrió.</span></p>' + b('igual', 'Sí, dice lo mismo', 1) + b('distinta', 'No exactamente');
    if (x.luz === 'verde') return '<p class="cz-pide"><b>Bien visto.</b> <span>' + (x.hace ? 'Cámbiala para que diga lo que dice tu fuente.' : 'Cámbiala para que diga lo que dice tu fuente, o déjala como opinión tuya.') + '</span></p>' + b('cambia', 'Cambiarla', 1) + (x.hace ? '' : b('opinion', 'Dejarla como opinión mía')) + b('deshace', 'Volver a compararla');
    return botonLuz(x) + abre + b('cambia', 'Cambiarla', x.luz === 'roja') + (x.luz === 'gris' ? b('opinion', 'Dejarla como opinión mía', 1) : x.luz === 'roja' ? '' : b('vista', 'La miré y la mantengo'));
  }
  function segundaHtml(O) { return ClioEquipo.turno('ia', 'Solo levanta dudas: nunca te dirá que algo está bien, porque puede equivocarse. Úsalas o ignóralas.') + ClioLuces.dudas(O.segunda, function (d, i) { return R.dejadas && R.dejadas[clave(d.dice)] ? '<p class="cz-lista"><b>Dejaste la tuya.</b></p>' : (d.sugiere ? '<button type="button" class="clio-btn" data-pe-duda2="usa|' + i + '">Usar esta versión</button>' : '') + '<button type="button" class="ca-more" data-pe-duda2="deja|' + i + '">Dejar la mía</button>'; }); }
  function pintarRevisar() {
    var O = R.obs, g = miGancho(), al = O && O.llaveR === llaveR(); if (O && O.estado === 'espera' && !O.viva) { O = R.obs = null; al = false; }   // quedó a medias en otra visita
    if (lam > 4 || lam > 1 && !al || lam > 2 && O.estado !== 'listo') return location.replace(ruta(lam > 2 && al ? 'revisar2' : 'revisar'));
    var falta = al && O.estado === 'listo' ? pendientes().length + (O.pregunta || []).length : 0, cul = culpaDicha(), h;
    if (lam === 1) h = '<h1>Antes de publicar</h1><p class="ca-lead">Esto es lo que vas a firmar. Léelo y cámbialo si quieres. Después lo revisa el equipo completo.</p><label class="ca-lab" for="peRevVeo">Tu conclusión</label><textarea id="peRevVeo" rows="5" maxlength="700" data-no-i18n>' + esc(R.veo) + '</textarea>' + (g ? '<label class="ca-lab" for="peRevCru">Lo que viste al cruzar</label><textarea id="peRevCru" rows="3" maxlength="280" data-no-i18n>' + esc(g.cruce) + '</textarea><label class="ca-lab" for="peRevPre">Tu pregunta</label><textarea id="peRevPre" rows="2" maxlength="220" data-no-i18n>' + esc(g.mia || g.pregunta) + '</textarea>' : '<p class="pe-nota"><span>Todavía no tienes un cruce. Puedes publicar igual, o</span> <a href="' + ruta('balance2') + '">escribir uno</a>.</p>') +
      '<p class="pe-nota" id="peRevAv" role="status">' + (O && O.luces && !al ? 'Cambiaste algo después de la última revisión. Toca «Revisar de nuevo».' : '') + '</p>' + Ps.barra(ruta(g ? 'balance3' : 'balance2'), '', '<span class="cp-dos"><button type="button" class="clio-btn clio-btn--primary" id="peRevBt" data-pe-a="revisa2"' + (al && O.estado !== 'falla' ? ' hidden' : '') + '>' + (O && O.luces ? 'Revisar de nuevo →' : 'Revisar mi texto →') + '</button>' + (al && O.estado !== 'falla' ? '<span class="pe-fin">' + sig('revisar2', 'Ver la revisión') + '</span>' : '') + '</span>');
    else if (lam === 2) h = '<h1>Frase por frase</h1><div id="peObs" aria-live="polite">' + (O.estado === 'espera' ? buscandoHtml('El motor compara cada frase y después la inteligencia artificial la lee por segunda vez…') : O.estado === 'falla' ? '<p class="pe-nota">No pude revisar ahora. Tu texto está guardado: prueba de nuevo en un minuto.</p><button type="button" class="clio-btn" data-pe-a="revisa2">Revisar de nuevo</button>' :
        '<p class="pe-cuenta">' + cuentaHtml() + '</p>' + (O.sinIA ? '<p class="pe-nota">La inteligencia artificial no respondió, así que el motor revisó solo. Las frases «sin revisar» te toca compararlas a ti.</p>' : '') + ((O.pregunta || []).length ? '<p class="ca-note ca-note--warn"><span>Tu pregunta acusa a alguien, y ninguna de tus piezas lo dice:</span> <b data-no-i18n>«' + O.pregunta.map(esc).join('», «') + '»</b>. <a href="' + ruta('revisar') + '">Cambiarla</a></p>' : '') +
        ClioLuces.lista(O.luces.map(function (x) { return resuelta(x) ? Object.assign({ resuelta: 1 }, x) : x; }), O.dudas, botonRev, function (l) { return Ps.carril('luces', l, 'Frase'); }) + ClioEquipo.turno('tu', 'Leer cada luz y decidir. El motor solo sabe si tus palabras se parecen a tus piezas. Si dicen lo mismo, lo decides tú.')) + '</div>' + Ps.barra(ruta('revisar'), '', O.estado === 'listo' ? sig('revisar3', 'La segunda lectura') : '');
    else if (lam === 3) h = '<h1>La segunda lectura</h1>' + segundaHtml(O) + otrasObs(O) + Ps.barra(ruta('revisar2'), '', sig('revisar4', 'Lo último'));
    else h = '<h1>Lo último lo respondes tú</h1>' + cierreHtml(O) + '<div class="pe-fin">' + (falta ? '<p class="pe-nota"><b data-no-i18n>' + falta + '</b> <span>' + (falta === 1 ? 'cosa por resolver antes de publicar.' : 'cosas por resolver antes de publicar.') + '</span></p>' : '') + '</div>' + Ps.barra(ruta('revisar3'), '', falta ? '<a class="clio-btn clio-btn--primary" href="' + ruta((O.pregunta || []).length && !pendientes().length ? 'revisar' : 'revisar2') + '">← Resolver lo que falta</a>' : cul ? sig('compartir', 'Crear mi contenido') : '<span class="cp-espera">Responde la pregunta para seguir</span>');
    root.innerHTML = '<div class="ca pe">' + Ps.etapas(4) + h + '</div>';
  }
  // Lo que Clío no puede saber se dice, y la pregunta que más importa la responde quien firma.
  function cierreHtml(O) {
    var r = R.culpa && R.culpa.de === llaveR() ? R.culpa.r : '', b = function (v, t) { return '<button type="button" class="clio-btn" data-pe-culpa="' + v + '" aria-pressed="' + (r === v) + '">' + t + '</button>'; };
    return '<section class="cp-concluye cp-cierre">' + ((O.culpa || []).length ? '<p><span>A la inteligencia artificial le parece que esto culpa a alguien:</span> <b data-no-i18n>«' + O.culpa.map(esc).join('», «') + '»</b></p>' : '') + '<p><b>¿Lo que escribiste culpa a alguien de algo?</b> <span>De un delito, un engaño, un abuso o un favor.</span></p><div class="ca-actions" role="group" aria-label="¿Lo que escribiste culpa a alguien de algo?">' + b('no', 'No') + b('fuente', 'Sí, y mi fuente lo dice') + b('cambia', 'Sí, y no tengo fuente') + '</div>' +
      (r === 'fuente' ? '<p class="pe-nota">Usa las mismas palabras que tu fuente y nómbrala. «Investigan a» no es «culpable de».</p>' : '') + '</section><h2 class="pe-h2">Lo que Clío no puede saber</h2><ul class="cp-nosabe"><li>Si tu fuente miente o se equivocó.</li><li>Si existe una noticia o un documento que nadie encontró.</li><li>Si se le pasó una acusación escrita de otra manera.</li><li>Si tu conclusión es justa con las personas que nombras.</li></ul>';
  }
  function repinta() { guardar(); if (enRuta('revisar')) { var y = window.scrollY; pintarRevisar(); window.scrollTo(0, y); } }
  // Cambia una frase dentro de donde esté escrita: la conclusión o el cruce.
  function cambiaFrase(dice, nueva) { var g = miGancho(), en = function (t) { return t.indexOf(dice) >= 0; }, pon = function (t) { return t.replace(dice, function () { return nueva; }); }; if (en(R.veo)) { R.veo = pon(R.veo).slice(0, 700); return true; } if (g && en(g.cruce)) { g.cruce = pon(g.cruce).slice(0, 280); return true; } return false; }
  var MINUS = /^(?:El|La|Los|Las|Lo|Un|Una|Unos|Unas|Hay|No|Se|Es|Son|Tod[oa]s?|Nadie|Est[eao]s?|Es[eao]s?|Much[oa]s|Hubo|En|Con|Por|Para|Sus?|Ya|Al|Del|Cuando|Aunque|A|De|Desde|Hasta|Hace|Cada|Mientras|Sin|Sobre|Entre|Según|Falta|Faltan|Mi|Mis|Nuestr[oa]s?|Algun[oa]s?|Ningun[oa])(?= )/;
  function comoOpinion(x) { var t = x.dice, sola = R.veo + ' ' + (miGancho() || { cruce: '' }).cruce, i = sola.indexOf(t), inicio = i <= 0 || /[.!?]\s*$/.test(sola.slice(0, i)); return (inicio ? 'Yo creo que ' : 'yo creo que ') + t.replace(MINUS, function (w) { return w.toLowerCase(); }); }

  /* ---------- 4. el balance: qué tan firme quedó la investigación, y qué mostrar de ella ---------- */
  var FODA = [['fortalezas', 'Lo que está firme', 3], ['debilidades', 'Lo que está débil', 2], ['oportunidades', 'Lo que puedes averiguar', 1], ['riesgos', 'Lo que te pueden rebatir', 0]];
  function llaveB() { return 'z|' + R.hilo.map(function (x) { return x.id + x.une; }).join() + '|' + R.veo + '|' + Object.keys(R.sosp).length; }
  // La base la pone el programa con reglas fijas; la IA agrega su lectura. Sin IA igual hay balance.
  function reglas() {
    var l = R.hilo.map(function (x) { return ev(x.id); }).filter(Boolean), cat = {}, med = {}, f = { fortalezas: [], debilidades: [], oportunidades: [], riesgos: [] }, faltan = preguntas().filter(function (k) { return !contesto(k); }), sos = Object.keys(R.sosp).filter(enHilo).length;
    l.forEach(function (e) { cat[En.categoria(doc(e).clase)] = 1; med[e.medio] = 1; });
    if (cat.oficial) f.fortalezas.push(['Usas al menos una fuente oficial: es la base más difícil de rebatir.']); if (cat.investigacion) f.fortalezas.push(['Incluyes un estudio, no solo noticias.']); if (Object.keys(med).length > 2) f.fortalezas.push(['Tus piezas vienen de fuentes distintas:', String(Object.keys(med).length)]); if (l.some(function (e) { return e.tipo === 'version'; })) f.fortalezas.push(['Escuchaste también a la parte señalada.']);
    if (!cat.oficial) f.debilidades.push(['No hay ninguna fuente oficial en tu puzzle.']); if (!cat.investigacion) f.debilidades.push(['No hay ningún estudio que respalde tu explicación.']); if (faltan.length) f.debilidades.push(['Preguntas sin responder:', String(faltan.length)]); if (R.hilo.some(function (x) { return x.une === 'poreso'; })) f.debilidades.push(['Uniste piezas con «por eso»: necesitas una fuente que diga que una causó la otra.']);
    if (sos) f.oportunidades.push(['Sospechas que anotaste y puedes comprobar:', String(sos)]); if (R.E.rumbo && R.E.rumbo.quieto && R.E.rumbo.otros.some(function (y) { return y.votado; })) f.oportunidades.push(['Hay otro proyecto sobre lo mismo que sí avanzó. Seguirlo puede completar tu historia.']); f.oportunidades.push(['Lo que no está publicado se puede pedir por ' + pedirDato().ley + '. Te dejo una solicitud lista al compartir.']);
    P.revisar(R.E, { hilo: R.hilo.map(function (x) { return { id: x.id, une: x.une, sospecha: '' }; }), veo: R.veo, publico: R.publico }).filter(function (o) { return (R.bal && R.bal.ia ? /lados/ : /palabra|cifra|lados/).test(o.tipo); }).slice(0, 3).forEach(function (o) { f.riesgos.push([o.t, o.v]); });
    if (propias().length) f.riesgos.push(['Parte de lo que dices no tiene fuente. Muéstralo como opinión tuya.']); f.riesgos.push(['Nadie más ha revisado esta investigación. Pídele a alguien que piense distinto que la lea.']);
    return f;
  }
  function pintarBalance() {
    if (!R.bal || R.bal.llave !== llaveB()) pedirBalance(); var B = R.bal, D = R.des, f = reglas();
    var y = cruces()[0], mio = !y && D && D.tuyo && fichasDe(D.tuyo).every(ev) ? D.tuyo : null, h; if (lam > 3 || lam === 3 && !y && !(mio && String(mio.ve || '').trim().length > 14)) return location.replace(ruta('balance2'));
    if (lam === 1) h = '<h1>Qué tan firme quedó</h1><p class="ca-lead">Evalúa tu trabajo, no a las personas del caso. Úsalo para mejorarlo antes de compartir.</p>' +
      (B.estado === 'espera' ? buscandoHtml('Leyendo tu investigación completa…') : B.ia && B.ia.resumen ? '<p class="pe-resumen" data-no-i18n>' + esc(B.ia.resumen) + '</p>' + rey('') + (B.ia.resumen_fijo ? '' : mal('resumen', B.ia.resumen)) : B.estado === 'falla' ? '<p class="pe-nota">No pude comparar tu conclusión con tus piezas ahora. Este balance sale solo de reglas fijas.</p>' : '') +
      Ps.carril('foda', FODA.map(function (q) { var ia = (B.ia && B.ia[q[0]] || []).filter(function (o) { return !o.fija || q[0] === 'debilidades'; }), fijas = f[q[0]].slice(0, Math.max(1, 4 - ia.length)); return '<li><section class="pq-' + q[2] + '"><h2>' + q[1] + '</h2><ul>' + ia.map(function (o) { return '<li><span data-no-i18n>' + esc(o.texto) + '</span>' + (o.ficha && ev(o.ficha) ? '<button type="button" data-pe-ir="' + o.ficha + '">Ver la pieza</button>' : '') + (o.fija ? '' : mal('balance', o.texto, o.ficha)) + '</li>'; }).join('') + fijas.map(function (o) { return '<li><span>' + o[0] + '</span>' + (o[1] ? ' <b data-no-i18n>' + esc(o[1]) + '</b>' : '') + '</li>'; }).join('') + '</ul></section></li>'; }), 'Parte', 'pe-foda cp-parejo') + Ps.barra(ruta('armar4'), '', sig('balance2', 'Buscar el cruce'));
    else if (lam === 2) h = '<h1>El cruce</h1><div id="peDes"><p class="ca-lead">Una noticia junto a un dato oficial puede mostrar algo que ninguna dice sola.</p>' + mesaHtml(D) + crucesHtml(D) + '</div>' + Ps.barra(ruta('balance'), '', y ? sig('balance3', 'Mi pregunta') : mio ? '<button type="button" class="clio-btn clio-btn--primary" data-pe-a="apregunta">Elegir mi pregunta →</button>' : D && D.estado === 'espera' ? '' : sig('revisar', 'Seguir sin cruce'));
    else h = '<h1>¿Qué pregunta deja?</h1><p class="ca-lead">Tu publicación parte con ella. Tiene que poder responderse con un documento, un dato o una persona.</p><div id="peDes">' + preguntaHtml(y || mio, !!y) + '</div>' + Ps.barra(ruta('balance2'), '', y ? '<button type="button" class="clio-btn clio-btn--primary" data-pe-gancho="0">Revisar antes de publicar →</button>' : '<button type="button" class="clio-btn clio-btn--primary" data-pe-micruce="1">Usar mi cruce →</button>');
    root.innerHTML = '<div class="ca pe">' + Ps.etapas(4) + h + '</div>';
  }
  // Sin IA, los titulares y frases de las primeras piezas, tal cual.
  function fichasDe(g) { return g.fichas || [g.ficha]; }
  function fuenteDe(g) { return fichasDe(g).map(function (i) { var e = ev(i); return e.medio + ', ' + (e.anio ? e.ini.slice(0, 4) : c.fechaEs(e.ini)); }).join(' · '); }
  function cruces() { return (R.des && R.des.l || []).filter(function (g) { return g.cruce && fichasDe(g).every(ev); }); }
  // Sin cruce, quedan las frases de las primeras piezas, tal cual, y la pantalla dice que falta la otra mitad.
  function ganchos() { var l = cruces(); return l.length ? l.map(function (g) { return { fichas: fichasDe(g), gancho: g.mia || g.pregunta, x: g }; }) : R.hilo.map(function (x) { return ev(x.id); }).filter(Boolean).slice(0, 3).map(function (e) { return { ficha: e.id, gancho: X.corta(e.que || e.cita, 130), porque: '' }; }); }
  function parteDe(p) { return { t: p.t, f: fuenteDe({ ficha: p.ficha }), u: doc(ev(p.ficha)).url }; }
  function paraRedes(g) { var x = g.x; return { t: g.gancho, f: fuenteDe(g), u: fichasDe(g).map(function (i) { return doc(ev(i)).url; }), dos: g.fichas ? 1 : 0, cruce: x ? { noticia: parteDe(x.noticia), base: parteDe(x.base), junta: x.cruce, cuando: x.cuando || '', pregunta: g.gancho, quien: x.quien || '' } : null }; }
  // 1. Lo que vio el motor antes de llamar a la IA.
  function mesaHtml(D) {
    var m = D && D.mesa; if (!m) return ''; var l = [['falta', 'Falta', m.falta], ['sobra', 'Sobra', m.sobra], ['mal', 'No cuadra', m.mal]].filter(function (x) { return x[2].length; });
    return '<details class="pe-mesa"' + (l.length ? ' open' : '') + '><summary><small>El motor</small> Revisó tu mesa</summary><p><span>Noticias:</span> <b data-no-i18n>' + m.noticias + '</b> · <span>Datos de bases oficiales:</span> <b data-no-i18n>' + m.bases + '</b></p>' + (l.length ? '<ul>' + l.map(function (x) { return x[2].slice(0, 4).map(function (o) { var id = o.fichas[0]; return '<li><b>' + x[1] + ':</b> <span data-no-i18n>' + esc(o.texto) + '</span>' + (o.sugiere && id && ev(id) && !enHilo(id) ? ' <button type="button" class="ca-more" data-pe-suma="' + id + '">Agregarla a mi puzzle</button>' : x[0] === 'sobra' && id && enHilo(id) ? ' <button type="button" class="ca-more" data-pe-saca="' + id + '">Sacarla de mi puzzle</button>' : '') + '</li>'; }).join(''); }).join('') + '</ul>' : '<p>No falta nada, no sobra nada y no encontró datos que choquen.</p>') + (m.choque ? '<p class="pe-choque"><span>Encontró algo que mirar:</span> <b>' + esc(m.choque.titulo) + '</b></p>' : '') + '</details>';
  }
  // Las piezas de un cruce, iguales para el que está por escribir y para el ya escrito.
  function mitad(rot, p) { return '<div class="pe-mitad"><small>' + rot + '</small><p data-no-i18n lang="es">' + esc(p.t) + '</p><p class="pe-de" data-no-i18n>' + esc(fuenteDe({ ficha: p.ficha })) + '</p>' + original(ev(p.ficha)) + (enHilo(p.ficha) ? '' : '<p class="pe-nota"><span>Esta pieza no estaba en tu puzzle.</span> <button type="button" class="ca-more" data-pe-suma="' + p.ficha + '">Agregarla a mi puzzle</button></p>') + '</div>'; }
  function tipoHtml(g) { return g.titulo && g.tipo !== 'tuya' ? '<p class="pe-tipo"><small>Lo que encontró el motor</small> <b>' + esc(g.titulo) + '</b></p>' : ''; }
  // Tres preguntas para elegir. La elegida pasa a la caja, donde se puede cambiar.
  function elegirHtml(g, n, va) { return g.preguntas && g.preguntas.length ? '<fieldset class="pe-elige"><legend><small>' + (g.como === 'motor' ? 'El motor propone' : 'La inteligencia artificial propone') + '</small> <span>Elige la pregunta que más te interesa.</span></legend>' + g.preguntas.map(function (p, k) { return '<button type="button" data-pe-elige="' + n + '|' + k + '" aria-pressed="' + (p === va) + '" data-no-i18n lang="es">' + esc(p) + '</button>'; }).join('') + '</fieldset>' : ''; }
  // El cruce lo escribe la persona. El motor marca los dos detalles, con su fecha, y la IA solo pregunta.
  // Las dos mitades se ven como dos piezas que calzan, una al lado de la otra.
  function pareja(g) { return tipoHtml(g) + '<ul class="cp-pareja" data-pz="11"><li class="pq-1 si">' + mitad('La noticia', g.noticia) + '</li><li class="pq-0 si">' + mitad('La base de datos', g.base) + '</li></ul>' + (g.cuando ? '<p class="pe-nota" data-no-i18n>' + esc(g.cuando) + '</p>' : ''); }
  function miCruce(m) {
    var suyas = m.tipo === 'tuya'; return '<h2 class="pe-h2">' + (suyas ? 'El motor no sabe qué une a estas dos. Tú las pusiste juntas: ¿qué ves?' : 'Estos dos detalles llaman la atención. ¿Qué ves tú?') + '</h2>' + pareja(m) + ClioEquipo.turno('tu', suyas ? 'Puede que tengan relación o puede que no. Si solo están cerca en el tiempo, dilo así.' : 'El motor los puso juntos, pero no sabe si importan ni qué significan. Escríbelo como se lo contarías a un vecino.') +
      '<div class="cp-concluye"><label class="ca-lab" for="peMiVe">Lo que veo al juntarlas</label><textarea id="peMiVe" rows="3" maxlength="280" data-no-i18n>' + esc(m.ve || '') + '</textarea></div><p class="pe-sub">Son dos hechos con su fecha. Que estén cerca no prueba que uno causó el otro.</p><p class="pe-nota" id="peMiAv" role="alert"></p><p><button type="button" class="ca-more" data-pe-recruza="1">Buscar otros dos detalles</button> <a class="ca-more" href="' + ruta('revisar') + '">Seguir sin cruce</a></p>';
  }
  function preguntaHtml(g, hecho) {
    return elegirHtml(g, hecho ? '0' : 'm', hecho ? g.mia || g.pregunta : g.pr) + '<div class="cp-concluye"><label class="ca-lab" for="' + (hecho ? 'pePre0' : 'peMiPr') + '">Mi pregunta</label><textarea id="' + (hecho ? 'pePre0" data-pe-preg="0' : 'peMiPr') + '" rows="3" maxlength="220" data-no-i18n>' + esc(hecho ? g.mia || g.pregunta : g.pr || '') + '</textarea></div>' + (g.quien ? '<p><span>Podría responderla:</span> <b data-no-i18n>' + esc(g.quien) + '</b></p>' : '') + '<p class="pe-nota" id="peMiAv" role="alert"></p>';
  }
  // 2 y 3. Lo que marcó el motor, y lo que escribió la persona.
  function crucesHtml(D) {
    if (D && D.estado === 'espera' && !cruces().length) return buscandoHtml('El motor busca dos detalles que llamen la atención, y la inteligencia artificial prepara preguntas…'); var l = cruces(), m = D && D.tuyo, sin = D && D.sin;
    if (!l.length) {
      if (m && fichasDe(m).every(ev)) return miCruce(m);
      var otra = '<div class="ca-actions"><button type="button" class="clio-btn" data-pe-recruza="1">Buscar el cruce otra vez</button><a class="clio-btn" href="' + ruta('mapa') + '">Buscar la pieza que falta</a></div>';
      return '<div class="pe-mesa"><h3>Todavía no hay un cruce</h3><p>' + (D && D.estado === 'falla' ? 'Clío no respondió ahora. Tus piezas están guardadas.' : sin === 'base' ? 'Tienes noticias, pero falta un dato de una base oficial: un pago, una reunión, una sanción, una ley o una estadística.' : sin === 'noticia' ? 'Tienes datos oficiales, pero falta una noticia que muestre por qué importan hoy.' : 'Tus piezas no se tocan lo suficiente como para mostrar algo nuevo. Prueba con otra pieza.') + '</p>' + otra + '</div>';
    }
    var g = l[0]; return '<h2 class="pe-h2">Este cruce es tuyo</h2>' + pareja(g) + '<div class="cp-tuya"><p class="pe-sub">Lo que ves al juntarlas</p><p data-no-i18n lang="es">' + esc(g.cruce) + '</p><button type="button" class="ca-more" data-pe-reescribe="0">Cambiar lo que escribí</button></div>' + (D.estado === 'espera' ? buscandoHtml('Buscando otro cruce…') : '<p>' + (sin ? '<span>No encontré otro cruce que se sostenga con tus piezas.</span> ' : '') + (sin === 'nomas' ? '' : '<button type="button" class="ca-more" data-pe-recruza="1">Buscar otros dos detalles</button>') + '</p>');
  }
  // Para cruzar, el motor recibe también lo que quedó fuera. Primero lo que viene de una base de datos.
  function paraCruzar() { var peso = { registro: 0, oficial: 1, estudio: 2 }; return dejoFuera(200).map(function (i) { return paraIA(ev(i)); }).map(function (e, i) { return { e: e, i: i, p: peso[e.clase] === undefined ? 3 : peso[e.clase] }; }).sort(function (a, b) { return a.p - b.p || a.i - b.i; }).reduce(function (l, x) { var n = l.filter(function (y) { return y.p === x.p; }).length; if (n < (x.p === 0 ? 14 : 6)) l.push(x); return l; }, []).map(function (x) { return x.e; }).slice(0, 30); }
  // Primero el motor, que responde al instante y no usa IA. Después la IA.
  // Los que ya vio se guardan y no se repiten. Si la IA quedó a medias, sigue sola desde los motivos por los que se rechazó lo anterior.
  function cruza(otro) {
    var mia = R, viejo = otro && R.des || {}, D = R.des = { estado: 'espera', l: viejo.l || [], mesa: viejo.mesa }, b = { pregunta: meta(), caso: R.caso.nombre, veo: R.veo, publico: R.publico, hilo: hiloIA(), fuera: paraCruzar() }, pinta = function () { if (R !== mia || R.des !== D) return; guardar(); if (enRuta('balance')) { var y = window.scrollY; pintarBalance(); window.scrollTo(0, y); } }, vez = 0; if (!otro) R.gancho = 0;
    b.evita = D.vio = (viejo.vio || []).concat((viejo.l || []).concat(viejo.tuyo || []).map(function (g) { return g.noticia.ficha + '+' + g.base.ficha; }));
    function pide() { b.paso = 'cruzar'; return P.conPaciencia(api, '/periodista/paso', { method: 'POST', body: b }).then(function (r) { if (r.sin === 'espera' && vez++ < 1 && R === mia) { b.antes = r.rechazos; return new Promise(function (ok) { setTimeout(ok, 20000); }).then(pide); } return r; }); }
    return api('/periodista/mesa', { method: 'POST', body: b }).then(function (m) { D.mesa = m; pinta(); }, function () {}).then(pide).then(function (r) { D.mesa = r.mesa; D.sin = r.sin; D.tuyo = r.tuyo || null; if (otro && r.tuyo) { D.l = []; } D.estado = 'listo'; }, function () { D.estado = 'falla'; }).then(pinta);
  }
  function pedirBalance() {
    var mia = R, B = R.bal = { llave: llaveB(), estado: 'espera', ia: null }, base = { pregunta: meta(), caso: R.caso.nombre, veo: R.veo, publico: R.publico, hilo: hiloIA() }; R.des = { estado: 'espera', l: [] }; guardar();
    function pinta() { if (R !== mia || R.bal !== B) return; guardar(); if (enRuta('balance')) { var y = window.scrollY; pintarBalance(); window.scrollTo(0, y); } }
    function pide(paso, extra) { var b = { paso: paso }; [base, extra || {}].forEach(function (o) { Object.keys(o).forEach(function (k) { b[k] = o[k]; }); }); return P.conPaciencia(api, '/periodista/paso', { method: 'POST', body: b }); }
    pide('balance', { fuera: dejoFuera(18).map(function (i) { return paraIA(ev(i)); }), huecos: preguntas().filter(function (k) { return !contesto(k); }).map(function (k) { return Pre(k)[1]; }) }).then(function (r) { B.ia = r; B.estado = 'listo'; if (window.LDInsignias) { LDInsignias.otorgar('clio-primera'); LDInsignias.revisar(); } }, function () { B.estado = 'falla'; }).then(pinta)
      // Una después de la otra: las dos juntas chocaban con el tope por minuto de la IA y fallaban ambas.
      .then(function () { if (R === mia && R.bal === B) return cruza(); });
  }

  /* ---------- 4. el mapa de la mesa ---------- */
  function pintarMapa() {
    if (!vivo) trabajar(); var U = {}; UNE.forEach(function (u) { U[u[0]] = u[1]; });
    root.innerHTML = '<div class="ca pe"><a class="ca-back" href="' + ruta('armar') + '">← Volver a tu puzzle</a>' + Ps.etapas(3) + '<h1>Mapa del caso</h1><p class="ca-lead">Las piezas de cada pregunta. Las de tu puzzle llevan su número. Toca una para ver su ficha.</p>' + (R.E.fin ? '' : '<p class="ca-help">Todavía estoy buscando: el mapa va a crecer.</p>') +
      '<div class="cx-mapa pe-mapa"><p class="cx-raiz" data-no-i18n>' + esc(R.caso.nombre || R.q) + '</p>' + P.gruposDe(R.E).map(function (k) {
        var l = R.E.grupos[k].fichas.concat(R.E.grupos[k].mas.filter(enHilo)).map(ev).filter(Boolean).sort(function (a, b) { return a.ini.localeCompare(b.ini); }); if (!l.length) return '';
        return '<section class="pe-rama"><h2>' + Pre(k)[1] + '</h2><ul class="cx-ramas">' + l.map(function (e) {
          var h = enHilo(e.id), s = h && R.hilo[h], x = s && ev(s.id);
          return '<li class="pe-nodo pe-f--' + claseDe(e) + '"><button type="button" data-pe-ir="' + e.id + '"><span class="pe-sub">' + (h ? '<b class="pe-num" data-no-i18n>' + h + '</b> ' : '') + cuando(e) + ' · <span data-no-i18n>' + esc(e.medio) + '</span></span><b data-no-i18n lang="es">' + esc(X.corta(dicho(e), 130)) + '</b></button>' + (x ? '<p class="pe-rel"><span>' + (U[s.une] || 'Sigue con') + '</span> <button type="button" class="ca-more" data-pe-ir="' + s.id + '" data-no-i18n>' + (h + 1) + '. ' + esc(X.corta(dicho(x), 80)) + '</button></p>' : '') + '</li>';
        }).join('') + '</ul></section>';
      }).join('') + '</div>' + (R.hilo.length > 1 ? '<div class="ca-actions"><a class="clio-btn clio-btn--primary" href="' + ruta('armar') + '">Armar mi puzzle</a></div>' : '') + '</div>';
  }
  function irFicha(id) {
    var l = preguntas(), n = 0; l.forEach(function (k, i) { var G = R.E.grupos[k], ped = R.E.pedidos.some(function (p) { return p.k === k && p.fichas.indexOf(id) >= 0; }); if (!n && (G.fichas.indexOf(id) >= 0 || G.mas.indexOf(id) >= 0 || ped)) { n = i + 1; if (G.mas.indexOf(id) >= 0) R.mas[k] = 1; } });
    if (!n) return void window.open(doc(ev(id)).url, '_blank', 'noopener');
    R.ir = 'f-' + id; guardar(); c.go(ruta('p' + n));
  }

  /* ---------- 5. compartir ---------- */
  function conArticulo(o) { return (/^(superint|direcci|contralor|comisi|subsecret|municipal|seremi|fiscal|c[áa]mara|biblioteca|SMA|DGA|CNE|SEC|SISS|CMF|FNE)/i.test(o) ? 'la ' : /^(ministerio|servicio|instituto|consejo|tribunal|gobierno|senado|hospital)/i.test(o) ? 'el ' : '') + o; }
  function solicitud() {
    var l = R.hilo.map(function (x) { return ev(x.id); }).filter(Boolean).sort(function (a, b) { return a.ini.localeCompare(b.ini); }), a = l[0], b = l[l.length - 1], org = R.E.claves.organismo, f = function (e) { return e.anio ? 'el año ' + e.ini.slice(0, 4) : 'el ' + c.fechaEs(e.ini); };
    return 'Solicito copia de los documentos que muestren qué hizo ' + (org ? conArticulo(org) : 'este organismo') + ' entre ' + f(a) + ' y ' + f(b) + ' respecto de este caso: ' + (R.caso.nombre || R.q) + '.\n\nEn particular:\n1. La fecha en que conoció el siguiente antecedente, y quién se lo informó: «' + X.corta(a.cita, 260) + '» (' + a.medio + ').\n2. Las inspecciones, medidas o respuestas que dio desde entonces.\n3. Si no hizo ninguna, la razón que quedó escrita.';
  }
  var FIRMA = 'La pregunta y la conclusión son mías, y comparé con sus fuentes lo que afirmo. Un motor de reglas comparó los datos y una IA me ayudó a buscar y a dudar. Hecho con Clío, LogoDemocracy. Nadie más lo ha revisado. www.logodemocracy.tech';
  function selloTxt() {
    var S = P.sello(R.E, R.hilo.map(function (x) { return x.id; }), vistasTodas()), f = function (x) { return x.slice(0, 4); };
    return 'Revisé ' + S.revisadas + (S.revisadas === 1 ? ' pieza' : ' piezas') + ' de ' + S.medios + (S.medios === 1 ? ' fuente' : ' fuentes') + (S.desde ? f(S.desde) === f(S.hasta) ? ', de ' + f(S.desde) : ', de ' + f(S.desde) + ' a ' + f(S.hasta) : '') + ', y usé ' + S.usadas + '.';
  }
  function largo() { var u = R.hilo.map(function (x) { var e = ev(x.id); return '• ' + e.medio + ': ' + doc(e).url; }); return (R.caso.nombre || R.q) + '\n\n' + R.txt.txt + '\n\nLo que veo yo: ' + R.veo + propias().map(function (x) { return '\n' + x.p + ' Lo digo yo, sin fuente: ' + x.t; }).join('') + '\n\n' + selloTxt() + ' ' + X.FALTA + '\n\nFuentes:\n' + u.join('\n') + '\n\n' + FIRMA + '\n'; }
  function datos() {
    var U = { despues: 'Después: ', ala: 'Al mismo tiempo: ', pero: 'Pero: ', poreso: 'Creo que por eso: ' }, sinV = !R.hilo.some(function (x) { var e = ev(x.id); return e && e.tipo === 'version'; });
    var G = ganchos()[R.gancho || 0]; return { tema: R.caso.nombre || R.q, gancho: G ? paraRedes(G) : null, rotulo: 'Lo que veo', hip: R.veo, decision: '', firma: FIRMA, hallazgos: R.hilo.map(function (x, i) { var e = ev(x.id), f = e.anio ? e.ini.slice(0, 4) : c.fechaEs(e.ini); return { t: (i ? U[x.une] || '' : '') + dicho(e).replace(/[.\s]*$/, '') + ' (' + e.medio + ', ' + f + ')', s: 'contexto', u: [doc(e).url], f: e.medio }; }),
      falta: [selloTxt(), sinV ? 'Aquí falta lo que responde la parte señalada.' : ''].concat(R.hilo.filter(function (x) { return R.sosp[x.id]; }).slice(0, 2).map(function (x) { return 'Me huele raro, y no lo he comprobado: ' + R.sosp[x.id]; }), propias().slice(0, 2).map(function (x) { return 'Lo digo yo, sin fuente: ' + x.t; }), [X.FALTA]).filter(Boolean) };
  }
  // Lo que se cambia a mano en el borrador también se mira, sin IA: si queda una acusación sin pieza, no se copia ni se comparte.
  var reloj = 0;
  function repasar() {
    var tx = document.getElementById('peTxt'), b = [].slice.call(root.querySelectorAll('[data-pe-a="copiar"],[data-pe-a="enviar"]')), d = document.getElementById('peRojo'); clearTimeout(reloj); b.forEach(function (y) { y.disabled = true; });
    reloj = setTimeout(function () { var v = tx.value, abre = function () { b.forEach(function (y) { y.disabled = false; }); }; api('/periodista/repaso', { method: 'POST', body: { texto: v, hilo: hiloIA(), fuera: paraCruzar() } }).then(function (r) { if (!document.contains(tx) || tx.value !== v) return; d.innerHTML = r.acusa.length ? '<div class="ca-note ca-note--warn"><p>Esto acusa a alguien, y ninguna de tus piezas lo dice. Cámbialo para poder copiarlo.</p>' + r.acusa.map(function (y) { return '<p data-no-i18n>«' + esc(y.frase) + '»</p>'; }).join('') + '</div>' : ''; if (!r.acusa.length) abre(); }, abre); }, 700);
  }
  function compartir() {
    if (!lista_()) return location.replace(ruta('revisar'));
    var d = datos(), hay = R.txt && R.txt.txt && R.txt.txt.length > 40; if (R.formato === 'texto' && !hay) R.formato = 'breve'; if (hay && !R.eligioFormato) R.formato = 'texto';
    if (lam > 4) return location.replace(ruta('compartir')); var h, video = LDHistoria.html('crHis'); if (lam === 3 && !video) return location.replace(ruta('compartir4'));
    if (lam === 1) h = '<h1>Tu contenido está listo</h1><p class="pe-cuenta">' + cuentaHtml() + '</p>' + ClioEquipo.turno('tu', 'Va con tu nombre. Abre cada fuente una última vez: es lo que nadie puede hacer por ti.') + (cruces().length ? '' : '<p class="pe-nota"><span>Todavía no es un cruce: falta juntar una noticia con un dato de una base oficial.</span> <a href="' + ruta('balance2') + '">Buscar el cruce</a></p>') +
      '<div class="ca-ex" role="group" aria-label="Formato">' + (hay ? [['texto', 'Tu texto']] : []).concat([['breve', 'Publicación breve'], ['hilo', 'Hilo'], ['video', 'Guion de video']]).map(function (f) { return '<button class="ca-chip" type="button" data-pe-formato="' + f[0] + '" aria-pressed="' + (R.formato === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      '<label class="ca-lab" for="peTxt">Tu borrador</label><textarea id="peTxt" class="ca-cont-txt" data-no-i18n>' + esc(R.formato === 'texto' ? largo() : X.texto(R.formato, d)) + '</textarea><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-pe-a="copiar">Copiar el texto</button>' + (navigator.share ? '<button class="clio-btn" type="button" data-pe-a="enviar">Compartir</button>' : '') + '</div><p class="ca-save" id="peTxtM" aria-live="polite" style="text-align:start"></p><div id="peRojo" role="alert"></div>' + Ps.barra(ruta('revisar4'), '', sig('compartir2', 'La imagen'));
    else if (lam === 2) h = '<h1>Tu imagen</h1>' + LDLamina.html('crLam') + Ps.barra(ruta('compartir'), '', video ? sig('compartir3', 'El video') : sig('compartir4', 'Terminar'));
    else if (lam === 3) h = '<h1>Tu video</h1>' + video + Ps.barra(ruta('compartir2'), '', sig('compartir4', 'Terminar'));
    else h = '<h1>Lo lograste</h1><p class="ca-lead">Tú sacaste la conclusión. Ahora ayúdanos a mejorar Clío.</p><p><a class="clio-btn clio-btn--primary" href="' + ruta('como') + '">Mira cómo se hizo</a></p><section id="crOp"></section><details class="pe-sin"><summary>¿Te falta un dato que no está publicado?</summary><p>Puedes preguntarlo por ' + pedirDato().ley + ': ' + pedirDato().plazo + '.</p>' + (ClioPaquetes.de(ClioPaquetes.enTexto(R.q || '')) && ClioPaquetes.de(ClioPaquetes.enTexto(R.q || '')).desdeFuera ? '<p>La solicitud lleva tu nombre. Antes de enviarla, piensa si eso te expone a ti o a tu familia.</p>' : '') + '<div class="ca-actions"><button class="clio-btn" type="button" data-pe-a="solicitud">Copiar una solicitud lista</button><a class="clio-btn" href="' + pedirDato().sitio + '" target="_blank" rel="noopener">' + pedirDato().nombre + ' ↗</a></div><p class="ca-save" id="peSolM" aria-live="polite" style="text-align:start"></p></details>' + aFondo() + Ps.barra(ruta(video ? 'compartir3' : 'compartir2'), '', '<a class="clio-btn" href="#">Volver a Clío</a>');
    root.innerHTML = '<div class="ca pe">' + Ps.etapas(5) + h + '</div>';
    var dl = { titulo: X.corta(d.tema, 160), sub: X.corta(d.hip, 160), puntos: d.hallazgos.slice(0, 8).map(function (x) { return { t: X.corta(x.t, 420), f: x.f }; }), cruce: '', falta: 'Lo que no se sabe: ' + d.falta[1], pie: 'Armado por una persona, piezas reunidas con IA · Clío, LogoDemocracy · Sin revisión',
      ganchos: ganchos().map(paraRedes), elegido: R.gancho || 0, veo: X.corta(R.veo, 170) };
    if (lam === 2) LDLamina.montar(root, 'crLam', dl); if (lam === 3) LDHistoria.montar(root, 'crHis', dl); if (lam === 4) c.opinion();
  }

  /* ---------- «Mira cómo se hizo» ---------- */
  function pintarComo() {
    var H = R.E.hechas || [], ya = {}; H.forEach(function (x) { (x.sitios || []).forEach(function (s) { ya[s] = 1; }); });
    root.innerHTML = '<div class="ca pe tl">' + ClioTaller.como(H, Object.keys(R.E.sitios || {}).filter(function (s) { return !ya[s] && /lobby|presupuesto|c[aá]mara|biblioteca|desempleo|estad[ií]stic|sanciones/i.test(s); }), Ps) + Ps.barra(ruta(R.n ? 'p' + R.n : 'p1'), '', '<a class="clio-btn" href="#taller">Mis sugerencias</a>') + '</div>';
  }
  // Lo que acompaña a una sugerencia, si la persona quiere: su pregunta y los títulos.
  function contexto() { if (!R || !R.E || !/^#investigar/.test(location.hash)) return null; var H = R.E.hechas || [], f = []; H.forEach(function (x) { (x.fuera || []).forEach(function (y) { f.push({ t: y.t, r: y.r }); }); }); return { pais: ClioPaquetes.enTexto(R.q || '') || 'CL', pregunta: R.q, mostro: R.E.docs.slice(0, 14).map(function (d) { return d.titulo; }), descarto: f.slice(0, 14) }; }

  /* ---------- acciones ---------- */
  // Al elegir piezas, el hilo parte ordenado por fecha: moverlas es decisión de la persona.
  // Al elegir desde dónde parte la historia, la anterior se suelta: es una sola.
  function elige(id) {
    var q = document.getElementById('peQ'), k = q && q.getAttribute('data-k'); if (k === 'paso' && R.tipo === 'control') { var v = R.resp.paso && R.resp.paso.id; if (v && v !== id && enHilo(v)) alHilo(v); R.resp.paso = R.resp.paso || {}; R.resp.paso.id = enHilo(id) ? '' : id; }
    else if (R.resp.paso && R.resp.paso.id === id && enHilo(id)) R.resp.paso.id = ''; alHilo(id); if (k) { R.de = R.de || {}; if (enHilo(id)) R.de[id] = k; else delete R.de[id]; } reparte();
  }
  function trasCarta() { grupos(); var b = document.querySelector('#g-mas .pe-carta h3'); if (b) { b.setAttribute('tabindex', '-1'); b.focus({ preventScroll: true }); } }
  // Una unión es de DOS piezas: si cambia la de arriba, ya no vale. Se recuerda por pareja, así que al volver a juntarlas reaparece.
  function acomodar() {
    R.unes = R.unes || {}; R.hilo.forEach(function (x, i) { var a = i ? R.hilo[i - 1].id : ''; if (x.con === undefined && x.une && a) R.unes[a + '>' + x.id] = x.une; x.con = a; x.une = a && R.unes[a + '>' + x.id] || ''; });
  }
  function alHilo(id) { mueveHilo(id); acomodar(); }
  function mueveHilo(id) {
    var k = enHilo(id); if (k) { R.hilo.splice(k - 1, 1); return; }
    var e = ev(id), i = 0; if (R.obs) i = R.hilo.length; else while (i < R.hilo.length && ev(R.hilo[i].id).ini <= e.ini) i++; R.hilo.splice(i, 0, { id: id, une: '' });
  }
  root.addEventListener('submit', function (x) {
    if (x.target.id === 'peObjF') { x.preventDefault(); var ob = limpia(document.getElementById('peObj').value).slice(0, 200); if (ob.length < 8) return; if (ob !== (R.caso.nombre || R.q)) R.caso = { nombre: ob.slice(0, 90), empresas: [] }; R.objetivo = ob; guardar(); pintarTipos(); Ps.entra(root, 1); return window.scrollTo(0, 0); }
    if (x.target.id === 'peCasoF') { x.preventDefault(); var n = limpia(document.getElementById('peCaso').value).slice(0, 90); if (n.length > 7) empezar({ nombre: n, empresas: [] }, n); }
    if (x.target.id === 'peLeyF') { x.preventDefault(); var ql = limpia(document.getElementById('peLey').value).slice(0, 90); if (ql.length > 2) { root.querySelector('#peLeyF button').disabled = true; buscarLeyes(ql); } }
    if (x.target.id === 'peMesF') { x.preventDefault(); var mes = document.getElementById('peMes').value; if (/^\d{4}-\d\d$/.test(mes)) viajar(mes); }
    if (x.target.id === 'peCorrF') {
      x.preventDefault(); var v = function (i) { return limpia(document.getElementById(i).value).slice(0, 60); }, F = { temas: [v('coT1'), v('coT2')].filter(function (t, n, z) { return t && z.indexOf(t) === n; }), empresa: v('coE'), organismo: v('coO'), lugar: v('coL') };
      limpiar(); R.ficha = F; guardar(); window.scrollTo(0, 0); return pintar();
    }
    if (x.target.id === 'peEscF') { x.preventDefault(); escribir(document.getElementById('peQ').getAttribute('data-k'), limpia(document.getElementById('peEsc').value).slice(0, 300)); }
  });
  root.addEventListener('input', function (x) { if (!R) return; if (x.target.hasAttribute('data-pe-preg')) { var gm = cruces()[+x.target.getAttribute('data-pe-preg')]; if (gm) { gm.mia = x.target.value.replace(/\s+/g, ' ').trim().slice(0, 220); guardar(); } } if ((x.target.id === 'peMiVe' || x.target.id === 'peMiPr') && R.des && R.des.tuyo) { R.des.tuyo[x.target.id === 'peMiVe' ? 've' : 'pr'] = x.target.value.replace(/\s+/g, ' ').slice(0, 280); guardar(); } if (/^peRev(Veo|Cru|Pre)$/.test(x.target.id)) { var gx = miGancho(), vx = x.target.value.replace(/\s+/g, ' '); if (x.target.id === 'peRevVeo') R.veo = x.target.value.slice(0, 700); else if (gx) gx[x.target.id === 'peRevCru' ? 'cruce' : 'mia'] = vx.trim(); guardar(); if (R.obs && R.obs.luces && R.obs.llaveR !== llaveR()) { document.getElementById('peRevAv').textContent = window.LDI18N ? LDI18N.t('Cambiaste algo después de la última revisión. Toca «Revisar de nuevo».') : 'Cambiaste algo después de la última revisión. Toca «Revisar de nuevo».'; document.getElementById('peRevBt').hidden = false; [].forEach.call(root.querySelectorAll('.pe-fin'), function (y) { y.hidden = true; }); } } if (x.target.id === 'peTxt') repasar(); if (x.target.id === 'peVeo') { R.veo = x.target.value.slice(0, 700); document.getElementById('peVeoM').textContent = ''; cuentaVeo(); guardar(); } if (x.target.id === 'peTexto' && R.txt) { R.txt.txt = x.target.value.slice(0, 4000); guardar(); } if (x.target.id === 'pePideT') { R.pide = x.target.value.slice(0, 300); guardar(); }
    // Lo que está escribiendo y todavía no envía también se guarda.
    var bq = x.target.id === 'peEsc' ? document.getElementById('peQ').getAttribute('data-k') : /^so-/.test(x.target.id) ? x.target.id : ''; if (bq) { R.borr = R.borr || {}; R.borr[bq] = x.target.value.slice(0, 300); guardar(); } });
  root.addEventListener('click', function (x) {
    var t = x.target.closest('button'); if (!t) return; var id;
    // Borrar pide confirmar con un segundo toque.
    if (t.hasAttribute('data-pe-olvida')) { if (!t.hasAttribute('data-seguro')) { t.setAttribute('data-seguro', '1'); t.textContent = window.LDI18N ? LDI18N.t('¿Borrar para siempre?') : '¿Borrar para siempre?'; return; } id = t.getAttribute('data-pe-olvida'); G0.borrar(id); if (R && !G0.leer(R.q)) { R = null; vivo = turnoDe = null; } return sigue(); }
    if (!R) return;
    if (t.hasAttribute('data-pe-caso')) { var k = t.getAttribute('data-pe-caso'); return empezar(k === 'general' ? { nombre: '', empresas: [] } : { nombre: R.casos[+k].nombre, empresas: R.casos[+k].empresas }, k === 'general' ? R.q : ''); }
    if (t.hasAttribute('data-pe-cerca')) { id = t.getAttribute('data-pe-cerca'); R.cerca = R.cerca || {}; var ya = t.getAttribute('aria-expanded') === 'true'; if (ya) { delete R.cerca[id]; if (LUPA.some(function (b) { return b[0] === R.ab[id]; })) R.ab[id] = ''; } else R.cerca[id] = 1; guardar(); grupos(); var zc = root.querySelector('[data-pe-cerca="' + id + '"]'); if (zc) zc.focus({ preventScroll: true }); return; }
    if (t.hasAttribute('data-pe-b')) {
      id = t.getAttribute('data-pe-f'); var b = t.getAttribute('data-pe-b'); R.ab[id] = R.ab[id] === b ? '' : b;
      guardar(); grupos(); var z = root.querySelector('[data-pe-f="' + id + '"][data-pe-b="' + b + '"]'); if (z) z.focus({ preventScroll: true }); return;
    }
    if (t.hasAttribute('data-pe-usa')) { id = t.getAttribute('data-pe-usa'); delete R.juicio[id]; if (!enHilo(id)) alHilo(id); guardar(); return trasCarta(); }
    if (t.hasAttribute('data-pe-duda') || t.hasAttribute('data-pe-no')) { var ju = t.hasAttribute('data-pe-no') ? 'no' : 'duda'; id = t.getAttribute('data-pe-' + ju); if (R.juicio[id] === ju) delete R.juicio[id]; else R.juicio[id] = ju; guardar(); return trasCarta(); }
    if (t.hasAttribute('data-pe-tipo')) { R.tipo = t.getAttribute('data-pe-tipo'); limpiar(); window.scrollTo(0, 0); if (R.tipo === 'ley') pintarLeyes(); else pintar(); return Ps.entra(root, 1); }
    if (t.hasAttribute('data-pe-ley')) { var le = R.leyes[+t.getAttribute('data-pe-ley')]; R.ley = { boletin: le.boletin, titulo: le.titulo }; guardar(); window.scrollTo(0, 0); pintar(); return Ps.entra(root, 1); }
    if (t.hasAttribute('data-pe-sosp')) { id = t.getAttribute('data-pe-sosp'); var so = document.getElementById('so-' + id).value.trim().slice(0, 240); if (R.borr) delete R.borr['so-' + id]; if (so) R.sosp[id] = so; else delete R.sosp[id]; if (so && !enHilo(id)) elige(id); R.ab[id] = ''; guardar(); grupos(); return irA('f-' + id); }
    if (t.hasAttribute('data-pe-otraley')) return otraLey(t.getAttribute('data-pe-otraley'));
    // Agregar o sacar una pieza desde el balance cambia el puzzle, pero no obliga a pedir todo de nuevo: los cruces ya encontrados siguen valiendo.
    if (t.hasAttribute('data-pe-suma') || t.hasAttribute('data-pe-saca')) { id = t.getAttribute('data-pe-suma') || t.getAttribute('data-pe-saca'); if (!!enHilo(id) === t.hasAttribute('data-pe-saca')) alHilo(id); if (R.bal) R.bal.llave = llaveB(); if (R.des) { var hay = cruces().length; R.txt = null; if (hay && t.hasAttribute('data-pe-suma')) { guardar(); pintarBalance(); return irA('peDes'); } cruza(); } guardar(); pintarBalance(); return irA('peDes'); }
    if (t.hasAttribute('data-pe-recruza')) { cruza(true); pintarBalance(); return irA('peDes'); }
    if (t.hasAttribute('data-pe-elige')) {
      var par = t.getAttribute('data-pe-elige').split('|'), gq = par[0] === 'm' ? R.des && R.des.tuyo : cruces()[+par[0]], caja = document.getElementById(par[0] === 'm' ? 'peMiPr' : 'pePre' + par[0]); if (!gq || !caja) return;
      gq[par[0] === 'm' ? 'pr' : 'mia'] = caja.value = gq.preguntas[+par[1]]; R.txt = null; guardar(); [].forEach.call(t.parentNode.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b === t); }); return;
    }
    if (t.hasAttribute('data-pe-micruce')) {
      var mio = R.des && R.des.tuyo, ve = String(mio && mio.ve || '').trim(), pr = String(mio && mio.pr || '').trim(); if (!mio) return; if (pr) pr = '¿' + pr.replace(/^¿\s*/, '').replace(/^./, function (x) { return x.toUpperCase(); }); if (pr && !/\?$/.test(pr)) pr += '?';
      if (ve.length < 15 || pr.length < 12) { document.getElementById('peMiAv').textContent = 'Escribe qué ves y una pregunta, con al menos unas palabras cada una.'; return; }
      R.des.l = [{ preguntas: mio.preguntas, noticia: mio.noticia, base: mio.base, fichas: mio.fichas, cruce: ve, pregunta: pr, quien: mio.quien || '', cuando: mio.cuando, titulo: mio.titulo || '', como: 'persona' }]; R.des.sin = ''; R.gancho = 0; R.txt = null; guardar(); return c.go(ruta('revisar'));
    }
    if (t.hasAttribute('data-pe-reescribe')) { var gr = cruces()[+t.getAttribute('data-pe-reescribe')]; if (!gr) return; gr.ve = gr.cruce; gr.pr = gr.mia || gr.pregunta; gr.preguntas = gr.preguntas || []; R.des.tuyo = gr; R.des.l = []; guardar(); pintarBalance(); irA('peDes'); var cv = document.getElementById('peMiVe'); if (cv) cv.focus({ preventScroll: true }); return; }
    if (t.hasAttribute('data-pe-rev')) {
      var ac = t.getAttribute('data-pe-rev'), di = t.getAttribute('data-dice'), xl = (R.obs && R.obs.luces || []).filter(function (y) { return y.dice === di; })[0]; if (!xl) return; R.marca = R.marca || {};
      if (ac === 'cambia') { R.busca = di; return c.go(ruta('revisar')); }
      if (ac === 'quita') { cambiaFrase(di, ''); var lim = function (z) { return z.replace(/\s+/g, ' ').replace(/(^|[.!?] )(?:yo )?(?:creo|pienso|veo|opino|siento|sospecho|me parece) que ?(?=[.,;]|$)/gi, '$1').replace(/(^|[.!?]) ?[.,;]+/g, '$1').replace(/ ([.,;])/g, '$1').replace(/[,;] ?(?:y|pero|aunque|mientras)?\s*(?=\.|$)/g, '').replace(/^[\s.,;]+|[\s,;]+$/g, ''); }; R.veo = lim(R.veo); var gq = miGancho(); if (gq) gq.cruce = lim(gq.cruce); guardar(); return c.go(ruta('revisar')); }
      if (ac === 'deshace') { if (marca(xl) === 'opinion') { var sin = di.replace(/^[Yy]o creo que (.)/, function (z, a) { return a.toUpperCase(); }); if (cambiaFrase(di, sin)) xl.dice = sin; } delete R.marca[clave(di)]; }
      if (/^(vista|igual|distinta)$/.test(ac)) R.marca[clave(di)] = ac;
      if (ac === 'opinion') { var op = /^yo creo que /i.test(di) || !/\p{L}/u.test(di) ? di : comoOpinion(xl); R.marca[clave(di)] = 'opinion'; if (op !== di && cambiaFrase(di, op)) xl.dice = op; }
      if (!/^(deshace|distinta)$/.test(ac)) Ps.avanza('luces'); R.obs.llaveR = llaveR(); return repinta();
    }
    if (t.hasAttribute('data-pe-culpa')) { var rc = t.getAttribute('data-pe-culpa'); if (rc === 'cambia') { R.culpa = null; R.busca = (R.obs && R.obs.culpa || [])[0] || ''; guardar(); return c.go(ruta('revisar')); } R.culpa = { r: rc, de: llaveR() }; return repinta(); }
    if (t.hasAttribute('data-pe-duda2')) { var pd = t.getAttribute('data-pe-duda2').split('|'), du = R.obs && R.obs.segunda && R.obs.segunda[+pd[1]]; if (!du) return; if (pd[0] === 'usa' && cambiaFrase(du.dice, du.sugiere)) { guardar(); return pedirRevision(); } R.dejadas = R.dejadas || {}; R.dejadas[clave(du.dice)] = 1; return repinta(); }
    if (t.hasAttribute('data-pe-gancho')) { R.gancho = +t.getAttribute('data-pe-gancho'); guardar(); return c.go(ruta('revisar')); }
    if (t.hasAttribute('data-pe-ver')) return c.go(ruta('p' + t.getAttribute('data-pe-ver')));
    if (t.hasAttribute('data-pe-esc')) { R.escribe = t.getAttribute('data-pe-esc'); grupos(); var te = document.getElementById('peEsc'); if (te) te.focus(); return; }
    if (t.hasAttribute('data-pe-epoca')) { viajar(t.getAttribute('data-pe-epoca')); return c.go(ruta('noticias')); }
    if (t.hasAttribute('data-pe-h')) { id = t.getAttribute('data-pe-h'); elige(id); guardar(); if (enRuta('revisar')) return pedirRevision(); grupos(); var y = root.querySelector('[data-pe-h="' + id + '"]'); if (y) y.focus({ preventScroll: true }); return; }
    if (t.hasAttribute('data-pe-saca')) { alHilo(t.getAttribute('data-pe-saca')); guardar(); return pintarHilo(); }
    if (t.hasAttribute('data-pe-sube')) { var n = +t.getAttribute('data-pe-sube'), f = R.hilo.splice(n, 1)[0]; R.hilo.splice(n - 1, 0, f); acomodar(); guardar(); pintarHilo(); irA('h-' + f.id); var fb = document.querySelector('#h-' + f.id + ' .pe-mueve button'); if (fb) fb.focus({ preventScroll: true }); return; }
    if (t.hasAttribute('data-pe-une')) { var q = R.hilo[+t.getAttribute('data-pe-i')], v = t.getAttribute('data-pe-une'); q.une = q.une === v ? '' : v; acomodarUna(q, +t.getAttribute('data-pe-i')); guardar(); [].forEach.call(t.parentNode.children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-pe-une') === q.une)); }); t.parentNode.nextElementSibling.textContent = window.LDI18N && q.une ? LDI18N.t(queUne(q.une)) : queUne(q.une) || 'Toca una y te digo qué significa.'; return; }
    if (t.hasAttribute('data-pe-pub')) { R.publico = t.getAttribute('data-pe-pub'); guardar(); [].forEach.call(t.parentNode.children, function (b) { b.setAttribute('aria-pressed', String(b === t)); }); var pq = document.getElementById('pePubQ'); if (pq) pq.textContent = window.LDI18N ? LDI18N.t(pubQue(R.publico)) : pubQue(R.publico); return; }
    if (t.hasAttribute('data-pe-visto')) { R.vistas[t.getAttribute('data-pe-visto')] = 1; return repinta(); }
    if (t.hasAttribute('data-pe-mas')) { R.mas[t.getAttribute('data-pe-mas')] = 1; guardar(); return grupos(); }
    if (t.hasAttribute('data-pe-ir')) return irFicha(t.getAttribute('data-pe-ir'));
    if (t.hasAttribute('data-pe-formato')) { R.formato = t.getAttribute('data-pe-formato'); R.eligioFormato = true; guardar(); return compartir(); }
    var a = t.getAttribute('data-pe-a'), tx = document.getElementById('peTxt'), m = document.getElementById('peTxtM');
    if (a === 'caso') { R.caso = null; R.objetivo = ''; R.E = null; vivo = turnoDe = null; R.hilo = []; R.juicio = {}; R.txt = null; R.obs = null; guardar(); pintarCasos(); if (!R.casos) buscarCasos(); return window.scrollTo(0, 0); }
    if (a === 'tipo') { R.tipo = ''; limpiar(); pintarTipos(); return window.scrollTo(0, 0); }
    if (a === 'corregir' || a === 'nocorregir') { R.corrige = a === 'corregir'; pintado.peB = ''; var pb = document.getElementById('peB'); pb.innerHTML = bordes(); return void pb.scrollIntoView({ block: 'start' }); }
    if (a === 'atras' || a === 'adelante') return viajar(a);
    if (a === 'otras') { R.desde = (R.desde || 0) + P.TANDA; if (R.desde >= libres().length) R.desde = 0; grupos(); return irA('g-mas'); }
    if (a === 'redactar') return redactar();
    if (a === 'otra') { R.falla = ''; return pintar(); }
    if (a === 'aconcluir') return c.go(ruta(R.hilo.length > 1 ? 'armar3' : 'p' + (R.n || 1)));
    if (a === 'concluir') {
      var cv3 = document.getElementById('peVeo'); R.veo = cv3.value.trim().slice(0, 700); if (R.veo.length < 10) { document.getElementById('peVeoM').textContent = window.LDI18N ? LDI18N.t('Falta tu conclusión. Escribe qué ves al mirar tus piezas juntas: sin eso no hay nada que contar.') : 'Falta tu conclusión. Escribe qué ves al mirar tus piezas juntas: sin eso no hay nada que contar.'; return cv3.focus(); }
      guardar(); if (!R.txt || !R.txt.txt && R.txt.estado !== 'espera' || otroPublico() && R.txt.txt === R.txt.ia) redactar(); return c.go(ruta('armar4'));
    }
    if (a === 'apregunta') { var tu = R.des && R.des.tuyo; if (!tu || String(tu.ve || '').trim().length < 15) { document.getElementById('peMiAv').textContent = window.LDI18N ? LDI18N.t('Escribe primero qué ves al juntarlas.') : 'Escribe primero qué ves al juntarlas.'; return document.getElementById('peMiVe').focus(); } return c.go(ruta('balance3')); }
    if (a === 'revisa2') { if (R.veo.trim().length < 10) { document.getElementById('peRevAv').textContent = 'Escribe primero tu conclusión.'; return; } return pedirRevision(); }
    if (a === 'fondo') return void profundizar();
    if (a === 'solicitud') { var so = document.getElementById('peSolM'); return void navigator.clipboard.writeText(solicitud()).then(function () { so.textContent = 'Solicitud copiada. Léela antes de enviarla.'; }, function () { so.textContent = solicitud(); }); }
    if (a === 'copiar') return void navigator.clipboard.writeText(tx.value).then(function () { m.textContent = 'Texto copiado.'; }, function () { tx.select(); m.textContent = 'No se pudo copiar. El texto quedó seleccionado: cópialo con el teclado.'; });
    if (a === 'enviar') return void navigator.share({ title: R.caso.nombre || R.q, text: tx.value }).catch(function () {});
  });
  window.addEventListener('hashchange', function () { if (R && R.ir) setTimeout(function () { if (R && R.ir && document.getElementById(R.ir)) irA(R.ir); if (R) R.ir = ''; }, 60); else if (R && R.busca && enRuta('revisar')) setTimeout(function () { var di = R.busca, ca = ['peRevVeo', 'peRevCru'].map(function (i) { return document.getElementById(i); }).filter(function (y) { return y && y.value.indexOf(di) >= 0; })[0], po = ca ? ca.value.indexOf(di) : 0; R.busca = ''; if (ca) { ca.focus(); ca.setSelectionRange(po, po + di.length); ca.scrollIntoView({ block: 'center' }); } }, 60); else if (R && /\/~p\d+$/.test(location.hash)) setTimeout(function () { var h = root.querySelector('.pe-preg'); if (h) h.focus({ preventScroll: true }); }, 60); });
  /* ---------- cómo funciona Clío: las recetas del código, dichas en simple ---------- */
  // Las bases que Clío consulta sola, en vivo. Aquí solo va lo que de verdad está conectado; lo demás son sitios donde busca.
  var BASES = [
    ['Reuniones con autoridades', 'Quién se reunió con quién, cuándo y para qué.', 'Registro de lobby (InfoLobby)', 'https://www.infolobby.cl'],
    ['Pagos del Estado', 'Qué empresas e instituciones reciben plata pública, y cuánta.', 'Presupuesto Abierto, Dirección de Presupuestos', 'https://presupuestoabierto.gob.cl'],
    ['Leyes y votaciones', 'Los trámites de cada proyecto y cómo votó cada parlamentario.', 'Cámara, Senado y Biblioteca del Congreso', 'https://www.bcn.cl'],
    ['Campamentos', 'Cuántos hay en cada comuna y si aumentaron desde el catastro anterior.', 'Catastro de Campamentos, Ministerio de Vivienda', 'https://www.minvu.gob.cl'],
    ['Desempleo', 'La tasa de cada mes, cómo cambió y cuánto afecta a los jóvenes.', 'Banco Central, a través de mindicador.cl', 'https://mindicador.cl'],
    ['Estadísticas oficiales', 'Empleo, precios, población y seguridad, desde los boletines más recientes.', 'Instituto Nacional de Estadísticas', 'https://www.ine.gob.cl'],
    ['Sanciones ambientales', 'Las multas firmes de cada empresa.', 'Superintendencia del Medio Ambiente', 'https://snifa.sma.gob.cl', 'clio-sanciones']];
  function unicos(i) { var l = []; Object.keys(NOMBRES).forEach(function (t) { (NOMBRES[t][i] || '').split(', ').forEach(function (n) { if (n && l.indexOf(n) < 0) l.push(n); }); }); return l; }
  function como() {
    var abiertos = Z.LISTA.filter(function (t) { return !t.pronto; }), of = unicos(0), inv = unicos(1), med = MEDIOS, bases = BASES.filter(function (b) { return !b[4] || LDModulos.activo(b[4]); });
    function lista(n, l, i) { return l.length ? '<details class="cm-lista"><summary><b data-no-i18n>' + l.length + '</b> <span>' + n + '</span></summary><p data-no-i18n>' + esc(l.join(' · ')) + '</p></details>' : ''; }
    function pasos(l) { return '<ol class="cm-pasos">' + l.map(function (p, i) { return '<li class="pq-' + i + '"><small>' + p[0] + '</small><b>' + p[1] + '</b><span>' + p[2] + '</span></li>'; }).join('') + '</ol>'; }
    root.innerHTML = '<header class="cl-cab"><div class="cl-w"><a class="cm-volver" href="#">← Clío</a><h1>Cómo funciona Clío</h1><p class="ca-lead"><strong>Tú tienes la pregunta. Clío va a buscar las piezas.</strong> <span>En un par de minutos revisa documentos oficiales, registros públicos, estudios y prensa que hoy están repartidos en decenas de sitios.</span></p><p>Está en beta en todos los países, también en Chile. Puede equivocarse o dejar algo fuera: abre la fuente antes de publicar.</p><p class="cl-como"><a class="clio-btn clio-btn--primary" href="#">Empezar una investigación</a></p></div></header>' +
      '<section class="cf"><div class="cl-w"><h2>Eres parte de un equipo de tres</h2><p>Tú propones. El motor comprueba. La inteligencia artificial te hace dudar a tiempo. Cada uno cubre lo que a los otros se les escapa, y por eso tu parte es tan importante.</p>' + ClioEquipo.tres() + '</div></section>' +
      '<section class="cf cf--azul"><div class="cl-w"><h2>En Chile, conectada a estas bases públicas</h2><p>Es el país donde Clío más alcanza. Las consulta sola mientras tú esperas.</p>' + '<ul class="cm-bases">' + bases.map(function (b) { return '<li><b>' + b[0] + '</b><span>' + b[1] + '</span><a href="' + b[3] + '" target="_blank" rel="noopener" data-no-i18n>' + b[2] + ' ↗</a></li>'; }).join('') + '</ul></div></section>' +
      '<section class="cf cf--naranja"><div class="cl-w"><h2><span data-no-i18n>' + ClioCuantas.total.toLocaleString(window.LDI18N && LDI18N.current() === 'en' ? 'en' : 'es-CL') + '</span> <span>fuentes, país por país</span></h2><p>Cada país tiene sus propios sitios oficiales, universidades, organizaciones y medios. Una investigación mira un solo país a la vez, el que elijas.</p>' + LDPaises.LUGARES.map(function (z) { return z[2].map(function (r) { return '<h3>' + r[1] + '</h3><ul class="cm-paises">' + r[2].map(function (p) { return '<li><a href="/pages/clio-fuentes.html#f-' + p.toLowerCase() + '"><span data-no-i18n>' + esc(c.pais.nombre(p)) + '</span> <b data-no-i18n>' + ClioCuantas.paises[p] + '</b></a></li>'; }).join('') + '</ul>'; }).join(''); }).join('') + '<p><a class="clio-btn" href="/pages/clio-fuentes.html">Ver la lista completa</a></p></div></section>' +
      '<section class="cf"><div class="cl-w"><h2>Qué alcanza en cada país</h2><p>Las reglas son las mismas en todos: las luces, las citas, las fechas y la revisión. Lo que cambia es qué registros puede consultar. Toca un país para verlo.</p>' + LDPaises.LUGARES.map(function (z) { return z[2].map(function (r) { return r[2].map(function (p) { return '<details class="cm-lista"><summary><b data-no-i18n>' + esc(c.pais.nombre(p)) + '</b></summary>' + ClioAlcance.html(p) + '</details>'; }).join(''); }).join(''); }).join('') + '<p class="cm-nota">Puedes escribir tu pregunta en español, portugués, inglés o francés. En otros idiomas las luces todavía fallan más.</p></div></section>' +
      '<section class="cf cf--amarillo"><div class="cl-w"><h2>Los sitios donde busca en Chile</h2><p>Primero en las fuentes oficiales, después en la investigación y al final en las noticias. Toca cada una para ver la lista.</p>' + (of.length ? lista('organismos públicos', of) + lista('universidades, centros de estudio y organizaciones', inv) + lista('medios de comunicación', med) + '<p class="cm-nota"><span>Temas que cubre:</span> <span data-no-i18n>' + M.LISTA.length + '</span>. <span>Cada tema tiene sus propias fuentes.</span></p>' : '<p>Cargando la lista de fuentes…</p>') + '</div></section>' +
      '<section class="cf"><div class="cl-w"><h2>Investigación rápida, paso a paso</h2><p>Unos cinco minutos. Clío busca, tú decides.</p>' + pasos([['Clío', 'Entiende tu inquietud', 'La inteligencia artificial reconoce el tema y los nombres. Puedes ajustarlo.'], ['Clío', 'Busca y comprueba', 'Un programa revisa la fecha en la propia página y copia las frases tal cual.'], ['Clío', 'Te entrevista', 'Te hace unas seis preguntas, con hasta cuatro alternativas en cada una.'], ['Tú', 'Respondes y sospechas', 'Eliges, dudas o lo escribes con tus palabras. Nadie decide por ti.'], ['Tú', 'Armas tu puzzle', 'Ordenas las piezas, las unes y dices qué imagen ves.'], ['Clío', 'Le pone una luz a cada frase', 'Compara lo que concluyes con tus piezas, te muestra la cita y te hace dudar donde conviene. Tú decides qué cambiar.']]) + '</div></section>' +
      '<section class="cf cf--celeste"><div class="cl-w"><h2>Cada puzzle hace sus propias preguntas</h2>' + abiertos.map(function (t) { return '<details class="cm-lista"><summary><b>' + t.nombre + '</b> <span>' + t.frase + '</span></summary><ul>' + t.grupos.map(function (x) { return '<li>' + x[1] + '</li>'; }).join('') + '</ul></details>'; }).join('') + '<p class="cm-nota">La pregunta sobre estudios aparece solo si encontré alguno.</p></div></section>' +
      '<section class="cf"><div class="cl-w"><h2>Cuatro maneras de unir tus piezas</h2><p>En el puzzle eliges cómo se relaciona cada pieza con la anterior. Clío escribe el texto respetando tu orden y tus uniones.</p><ul class="cm-reglas">' + UNE.map(function (u) { return '<li><b>' + u[1] + ':</b> <span>' + u[2] + '</span></li>'; }).join('') + '</ul><p class="cm-nota">Si una unión no calza con las fechas, Clío te avisa. Y nunca escribe que una cosa causó la otra: eso lo dices tú.</p></div></section>' +
      '<section class="cf cf--azul"><div class="cl-w"><h2>Investigación a fondo, a tu ritmo</h2><p>Puedes empezar aquí o pasar desde una rápida, sin perder tus piezas.</p><ul class="cm-reglas"><li><b>Tus preguntas.</b> <span>Clío propone cinco o seis y en qué fuentes buscar cada una. Puedes cambiarlas o escribir las tuyas.</span></li><li><b>Tus búsquedas.</b> <span>Eliges la fuente y las palabras. Clío busca sola en las leyes, los organismos de control, las cifras, los estudios y la prensa del país que elegiste. Cada resultado trae su fecha, su enlace y su límite.</span></li><li><b>Tu cuaderno.</b> <span>Separa los hechos con fuente, tus hipótesis y las preguntas abiertas.</span></li><li><b>Cómo comprobarla.</b> <span>Por cada hipótesis, qué dato la respaldaría y cuál mostraría que está equivocada.</span></li><li><b>El análisis.</b> <span>Una luz para cada frase de tu conclusión, con el hecho que la respalda, y las preguntas que todavía no respondes.</span></li><li><b>Tus titulares.</b> <span>Solo con lo que dicen tus hechos. Si un dato es antiguo o de otro lugar, lo aclara.</span></li></ul></div></section>' +
      '<section class="cf cf--celeste"><div class="cl-w"><h2>Tres cosas que te acompañan</h2><ul class="cm-reglas"><li><b>El Rey Filósofo, tu tutor.</b> <span>Ve tus piezas, tu conclusión y lo que Clío te avisó. Primero te responde y después, si sirve, te hace una pregunta. Puedes pedirle un ejemplo, una comparación, la idea general o el paso a paso. La conclusión la escribes tú. No recibe tus documentos.</span></li><li><b>Un cuaderno para lo que encuentres por tu cuenta.</b> <span>Pegas el texto, dices si es una cita o son tus palabras, y Clío reconoce la fuente por el enlace. Lo que escribas no se pierde si cambias de página.</span></li><li><b>Insignias por investigar bien.</b> <span>Usar documentos oficiales, incluir la otra versión, corregir tu conclusión o decir lo que no sabes. Se premia el rigor, no la cantidad.</span></li></ul></div></section>' +
      '<section class="cf"><div class="cl-w"><h2>Una luz para cada frase de tu conclusión</h2><p>Escribes lo que concluyes y Clío lo compara con tus piezas, frase por frase. Así se ve:</p><ul class="cz-l">' + [
        ['verde', 'Verde', '«La autoridad ordenó medidas urgentes»', 'Una de tus piezas lo dice. No prueba que sea verdad: prueba que tienes de dónde sacarlo.'],
        ['amarilla', 'Amarilla', '«La empresa vertió solución ácida»', 'Mira esto: tu pieza dice «solución tratada». También sale cuando lo dice una pieza que dejaste fuera.'],
        ['gris', 'Gris', '«Todos lo sabían y callaron»', 'No encontré ninguna pieza que lo diga. No significa que sea falso: busca de dónde sacarlo o dilo como opinión tuya.'],
        ['roja', 'Roja', '«El alcalde se robó la plata»', 'Acusa a alguien y ninguna pieza lo dice. Así no se puede publicar desde Clío.']
      ].map(function (x) { return '<li class="cz cz--' + x[0] + '"><p class="cz-tu">' + x[2] + '</p><p class="cz-luz"><b>' + x[1] + '</b> <span>' + x[3] + '</span></p></li>'; }).join('') + '</ul><h3>Quién hace qué</h3><ul class="cm-reglas"><li><b>El programa</b> <span>compara cifras, fechas, nombres y palabras, y copia la cita de tu pieza.</span></li><li><b>La inteligencia artificial</b> <span>apunta qué pieza podría decir lo mismo con otras palabras y hace una segunda lectura: puede levantar dudas, nunca dar el visto bueno. El programa comprueba que cada duda traiga una cita verdadera.</span></li><li><b>Tú</b> <span>decides si importa, qué significa y qué cambias.</span></li></ul><p class="cm-nota">Lo que planteas como duda no lleva luz. Decir «falta saber esto» también es investigar bien.</p></div></section>' +
      '<section class="cf"><div class="cl-w"><h2>Al final, un balance de tu investigación</h2><p>Evalúa tu trabajo, no a las personas del caso. Son cuatro cuadros:</p><div class="pe-foda cm-foda">' + FODA.map(function (q) { return '<section class="pq-' + q[2] + '"><h3>' + q[1] + '</h3><p>' + EXPLICA[q[0]] + '</p></section>'; }).join('') + '</div><p>Lo hace el programa, contando tus piezas, tus luces y tus preguntas sin responder. La inteligencia artificial no opina sobre tu trabajo.</p></div></section>' +
      '<section class="cf cf--celeste"><div class="cl-w"><h2>El cruce: tres que trabajan en equipo</h2><p>Una noticia sola ya la publicó el diario. Clío la junta con las bases de datos públicas para mostrar algo que ninguna decía por separado, y la pregunta que deja.</p>' + pasos([['El motor', 'Revisa la mesa', 'Un programa mira si falta una noticia o un dato oficial, si sobra una pieza y si hay cifras que no cuadran.'], ['El motor', 'Busca el choque', 'Encuentra los dos detalles que llaman la atención al ponerlos juntos: una meta y su resultado, un pago y lo que se hizo, lo que alguien dijo y lo que quedó anotado.'], ['La inteligencia artificial', 'Propone preguntas', 'Las aterriza en tu caso. No escribe lo que significa: eso no le toca.'], ['Tú', 'Escribes qué ves', 'Con tus palabras, y eliges tu pregunta. Solo tú sabes por qué importa.'], ['Los tres', 'Revisan antes de publicar', 'El motor pone una luz a cada frase, la inteligencia artificial te muestra sus dudas y tú resuelves.']]) + '<p class="cm-nota">Lo que afirmas como un hecho necesita una pieza. Lo que piensas se publica como opinión. Una acusación sin fuente no se publica.</p></div></section>' +
      '<section class="cf cf--amarillo"><div class="cl-w"><h2>Lo que te llevas</h2><ul class="cm-reglas"><li><b>Tu texto,</b> <span>listo para corregir, con todas sus fuentes.</span></li><li><b>El cruce,</b> <span>una noticia junto a un dato de una base oficial, lo que aparece al ponerlos juntos y la pregunta que deja. Es lo que cuentan tu publicación, tu hilo, tu guion y tu imagen.</span></li><li><b>Una imagen con el logo,</b> <span>vertical o cuadrada, para compartir.</span></li><li><b>Una publicación breve, un hilo o un guion de video,</b> <span>según dónde lo quieras contar.</span></li><li><b>Una solicitud de Transparencia,</b> <span>ya redactada, para pedir lo que no está publicado.</span></li><li><b>Tu investigación publicada,</b> <span>si es a fondo y pasa la revisión. Otras personas podrán leerla.</span></li></ul></div></section>' +
      '<section class="cf"><div class="cl-w"><h2>Reglas iguales para todos</h2><p>Alguien tiene que decidir qué ves primero. En Clío son reglas fijas, no la opinión de nadie:</p><ul class="cm-reglas"><li>Primero los registros y las cifras oficiales, después los estudios y al final las noticias. Si hay de más de una clase, ves al menos una de cada una.</li><li>Los titulares van tal como se publicaron, con su fecha y el enlace para leerlos completos.</li><li>En Chile, las reuniones cercanas al comienzo aparecen siempre, aunque el registro no mencione el problema.</li><li>Ninguna pieza lleva marca de favorita. Lo demás está en «Ver más opciones» y en «Más noticias».</li><li>Dónde parte tu historia cambia lo que se te ofrece después.</li></ul></div></section>' +
      '<section class="cf cf--celeste"><div class="cl-w"><h2>Tu cuenta y tus investigaciones</h2><ul class="cm-reglas"><li>La primera investigación rápida se puede hacer sin cuenta.</li><li>Todo se guarda solo. Con tu cuenta, puedes seguir en otro equipo, y Clío no borra tus investigaciones con el tiempo.</li><li>Puedes borrar cualquiera de tus investigaciones, también las publicadas, desde la portada o desde «Mis investigaciones».</li><li>Con tu propia clave gratuita de Groq usas tu crédito. La clave no se muestra ni se comparte.</li><li>Clío está en beta en todos los países.</li></ul></div></section><section class="cf"><div class="cl-w"><h2>Tú puedes mejorar Clío</h2><ul class="cm-reglas"><li>Al terminar, toca «Mira cómo se hizo»: verás qué buscó Clío, qué dejó fuera y por qué.</li><li>En cada pieza puedes tocar «Esto está mal» o «Falta una fuente». Necesitas tu cuenta, que es gratis.</li><li>La inteligencia artificial ordena los antecedentes, pero no decide. Decide una persona, y te contamos por qué.</li><li>Todo lo decidido queda a la vista, también lo que no se aceptó, sin decir quién lo propuso.</li></ul><p><a class="clio-btn" href="/pages/clio-mejoras.html">Cómo mejora Clío</a></p></div></section>' +
      '<section class="cf cf--naranja"><div class="cl-w"><h2>Lo que Clío no puede hacer</h2><ul class="cm-reglas"><li>No tiene todas las noticias antiguas. Si no encuentra algo, no significa que no pasó.</li><li>No alcanza lo mismo en todos los países. Mira arriba qué consulta en el tuyo.</li><li>En Chile, el registro de lobby llega con semanas de retraso.</li><li>Solo evalúa lo que tú viste. No sabe si falta algo que nadie encontró.</li><li>No dice quién es culpable. Una denuncia no es una condena.</li><li>Una luz puede equivocarse. Por eso trae la cita: abre la fuente antes de decidir.</li></ul><details class="cm-lista"><summary><b>En Chile, datos que todavía tienes que mirar tú</b></summary>' + M.LISTA.map(function (t) { return '<p><b>' + t.nombre + ':</b> <span>' + t.falta[0] + '</span> <a href="' + t.falta[1] + '" target="_blank" rel="noopener">Abrir la página oficial ↗</a></p>'; }).join('') + '</details></div></section>' +
      '<section class="cf cf--verde"><div class="cl-w"><h2>Clío te pasa las piezas. El rompecabezas lo armas tú.</h2><p class="cl-como"><a class="clio-btn clio-btn--primary" href="#">Empezar una investigación</a></p></div></section>';
    if (!MEDIOS.length && !pidio) { pidio = 1; api('/periodista/temas').then(function (x) { NOMBRES = x.nombres; MEDIOS = x.medios || []; if (location.hash === '#como') como(); }, function () { pidio = 0; }); }
  }
  var EXPLICA = { fortalezas: 'Lo que tiene una fuente que cualquiera puede abrir.', debilidades: 'Lo que no está probado, falta o depende de una sola fuente.', oportunidades: 'Qué puedes buscar ahora y dónde está.', riesgos: 'Qué te podrían discutir, o qué se podría entender mal al publicarlo.' };
  var MEDIOS = [], pidio = 0;
  var NOMBRES = {};
  return { ver: ver, como: como, sigue: sigue, olvidaLarga: olvidaLarga, contexto: contexto };
};

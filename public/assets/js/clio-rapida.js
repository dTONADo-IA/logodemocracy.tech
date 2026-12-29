/* =========================================================
   Clío · Investigación rápida (función «clio-rapida»)
     #rapida            elegir una pregunta preparada o escribir otra
     #caminos/<pregunta> elegir o escribir la hipótesis; desde aquí también se va a la investigación completa
     #rapida/<pregunta>  seis enfoques: cada clic cruza varias fuentes y dice qué aporta a la hipótesis. Todo se acumula.
     #opiniones         respuestas de quienes la usaron, solo para el equipo de revisión
   La IA propone hipótesis y redacta conclusiones en el servidor (services/clio/rapida.js), siempre citando lo que trajeron
   las fuentes. Si no responde, se ve lo encontrado y se puede reintentar. No guarda ni publica nada sola.
   Cada fuente se consulta una vez por investigación y la comparten los seis enfoques: la prensa gasta créditos.
   clio-app.js la crea con sus utilidades: ClioRapida(c).
   ========================================================= */
window.ClioRapida = function (c) {
  'use strict';
  var esc = c.esc, api = c.api, root = c.root, X = window.LDCruces, CLAVE = 'clio-guiada', LIBRE = 'clio-rapida-libre';
  var R = null, vivos = {};   // R: la investigación en curso; vivos: consultas en marcha
  var NOMBRES = { prensa: 'Prensa chilena', leyes: 'Proyectos de ley', lobby: 'Reuniones de lobby', disc: 'Discusiones del Congreso', votos: 'Votaciones del Senado', plazos: 'Plazos de cada proyecto', snifa: 'Sanciones ambientales' };
  var CUPO = { prensa: 8, leyes: 5, lobby: 5, disc: 3, votos: 3, plazos: 3, snifa: 3 }, MODULO = { votos: 'clio-votaciones', snifa: 'clio-sanciones' }, ESPERA = 27000;
  // Preguntas preparadas: la frase a la vista y las palabras que dan resultados precisos si la IA no responde.
  var TEMAS = [['¿Por qué falta el agua?', 'derechos de agua, derecho al agua, sequía, escasez hídrica'], ['¿Por qué hay que esperar tanto para atenderse en un hospital?', 'listas de espera salud, listas de espera hospital, listas de espera pacientes'], ['¿Quién responde por la basura y la contaminación?', 'reciclaje, residuos, basura'],
    ['¿Por qué es tan difícil tener una vivienda?', 'viviendas sociales, campamentos, déficit habitacional'], ['¿Por qué crece el crimen organizado?', 'crimen organizado'], ['¿Quién gana con mis cotizaciones para la pensión?', 'reforma de pensiones, sistema de pensiones, fondos de pensiones, pensión garantizada']];
  // Sirven para cualquier pregunta: se usan cuando la IA no responde.
  var GENERALES = ['Alguien gana dinero con que esto siga igual.', 'Quien debía controlarlo no actuó a tiempo.', 'La ley lo permite o tiene un vacío que nadie ha corregido.'];
  var plano = X.plano, T = function (s) { return window.LDI18N ? LDI18N.t(s) : s; };
  function enfoque(id) { return X.ENFOQUES.filter(function (e) { return e.id === id; })[0]; }
  function fuentesDe(id) { return enfoque(id).fuentes.filter(function (f) { return !MODULO[f] || LDModulos.activo(MODULO[f]); }); }
  function guardarR() { try { sessionStorage.setItem(CLAVE, JSON.stringify(R)); } catch (e) {} }
  function limpia(q) { return String(q || '').replace(/\s+/g, ' ').trim().slice(0, 400); }
  function nueva(q) { return { q: q, hip: '', hips: null, origen: '', palabras: '', meses: '240', res: {}, enf: {}, orden: [], abierto: '', marcas: {}, decision: '', vista: '', formato: 'breve', guardada: null, opino: false }; }
  function traer(q) {
    if (R && R.q === q) return true;
    try { R = JSON.parse(sessionStorage.getItem(CLAVE)); } catch (e) { R = null; }
    if (!R || R.q !== q || !R.enf) { R = null; return false; }
    // Lo que quedó a medias al recargar no se retoma solo.
    Object.keys(R.enf).forEach(function (k) { if (R.enf[k].estado !== 'listo') delete R.enf[k]; }); vivos = {}; return true;
  }
  function palabras() { return R.palabras.split(/[,;]/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 5); }
  // En las discusiones, una palabra suelta y común («espera») agota el tiempo de la BCN: las palabras sueltas se buscan juntas.
  function temaDisc() { var l = R.palabras.split(/[,;]/).map(function (x) { return x.trim(); }).filter(Boolean); return l.some(function (x) { return /\s/.test(x); }) ? palabras().join(', ') : l.slice(0, 3).join(' '); }
  // La primera investigación es sin cuenta. Desde la segunda se pide sesión; el servidor tiene además su propio tope.
  function libre(q) { if (c.token()) return true; try { var u = localStorage.getItem(LIBRE); return !u || u === q; } catch (e) { return true; } }
  function usarLibre() { if (!c.token()) try { localStorage.setItem(LIBRE, R.q); } catch (e) {} }

  /* ---------- 1. La pregunta ---------- */
  function elegir() {
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>¿Qué quieres saber?</h1><p class="ca-lead">Elige una pregunta o escribe la tuya, con tus palabras.</p>' +
      '<form id="crOtro"><label class="ca-lab" for="crTema">Tu pregunta</label><textarea id="crTema" class="ca-cont-corto" rows="2" minlength="5" maxlength="400" required></textarea><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="submit">Continuar</button></div></form>' +
      '<div class="cr-temas">' + TEMAS.map(function (t, k) { return '<button class="clio-btn" type="button" data-cr-tema="' + k + '">' + t[0] + '</button>'; }).join('') + '</div></div>';
  }

  /* ---------- 2. La hipótesis ---------- */
  function caminos(q) {
    q = limpia(q); if (q.length < 5) return c.go('#');
    if (!LDModulos.activo('clio-rapida') || c.pais.actual() !== LDPaises.BASE) return location.replace('#tema/' + encodeURIComponent(q));
    if (!libre(q)) return pedirCuenta(q);
    if (traer(q) && R.hips) return pintarHipotesis();
    R = nueva(q); var mia = R, listo = TEMAS.filter(function (t) { return t[0] === q || T(t[0]) === q; })[0];
    c.cargando('Pensando en posibles respuestas a tu pregunta…');
    api('/rapida/partir', { method: 'POST', body: { pregunta: q } }).then(function (r) { mia.hips = r.hipotesis; mia.palabras = r.frases.join(', '); mia.origen = 'ia'; }, function (e) {
      mia.hips = GENERALES.map(T); mia.palabras = listo ? listo[1] : c.claves(q).join(' '); mia.origen = 'base'; mia.motivo = e.status === 429 ? LDEspera.texto(e) : '';
    }).then(function () { if (R !== mia) return; guardarR(); if (/^#caminos/.test(location.hash)) pintarHipotesis(); });
  }
  function pedirCuenta(q) {
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Ya hiciste tu primera investigación</h1><div class="ca-read-q" data-no-i18n>' + esc(q) + '</div>' +
      '<p class="ca-lead">Para empezar otra, inicia sesión. Es gratis, y así puedes guardar lo que encuentres.</p><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-act="login">Iniciar sesión</button></div></div>';
  }
  function pintarHipotesis() {
    var propia = R.hip && R.hips.indexOf(R.hip) < 0 ? R.hip : '';
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>¿Qué crees que está pasando?</h1><div class="ca-read-q" data-no-i18n>' + esc(R.q) + '</div>' +
      '<p class="ca-lead">Elige la respuesta que te haga más sentido. Es tu hipótesis: vamos a ponerla a prueba, también a descartarla.</p>' +
      (R.origen === 'base' ? '<div class="ca-note"><p>La IA no respondió, así que estas respuestas sirven para cualquier tema. Escribe la tuya si quieres algo más preciso.</p>' + (R.motivo ? '<p>' + esc(R.motivo) + '</p>' : '') + '</div>' : '') +
      '<div class="cr-temas cr-an">' + R.hips.map(function (h, k) { return '<button class="clio-btn" type="button" data-cr-hip="' + k + '"><span data-no-i18n>' + esc(h) + '</span></button>'; }).join('') + '</div>' +
      '<form id="crHipF"><label class="ca-lab" for="crHip">O escribe la tuya</label><textarea id="crHip" class="ca-cont-corto" rows="2" minlength="10" maxlength="600" required>' + esc(propia) + '</textarea>' +
      '<details class="cr-ajustes"><summary>Palabras con que voy a buscar</summary><label class="ca-lab" for="crPal">Sepáralas con comas</label><input type="text" id="crPal" maxlength="200" value="' + esc(R.palabras) + '"></details>' +
      '<div class="ca-actions"><button class="clio-btn clio-btn--primary" type="submit">Poner a prueba mi hipótesis</button></div></form>' +
      '<p class="ca-help"><span>¿Tienes una hora o más?</span> <a href="#tema/' + encodeURIComponent(R.q) + '">Investigar paso a paso</a></p></div>';
  }
  function conHipotesis(h) {
    h = String(h || '').replace(/\s+/g, ' ').trim(); var el = document.getElementById('crHip'), p = document.getElementById('crPal');
    if (h.length < 10) { if (el) el.focus(); return; }
    var pal = p && p.value.trim() || R.palabras;
    // Otra hipótesis u otras palabras cambian el sentido de lo concluido: se vuelve a mirar. Lo ya consultado con las mismas palabras se conserva.
    if (pal !== R.palabras) { R.res = {}; vivos = {}; R.palabras = pal; R.enf = {}; R.orden = []; }
    if (h !== R.hip) { R.enf = {}; R.orden = []; }
    if (!R.orden.length) { R.marcas = {}; R.abierto = ''; R.decision = ''; R.guardada = R.creada = null; R.vista = ''; }
    R.hip = h; guardarR(); c.go('#rapida/' + encodeURIComponent(R.q));
  }

  /* ---------- 3. Las fuentes: cada una se consulta una vez ---------- */
  function pedir(f) {
    var mia = R, ya = R.res[f]; if (ya && (!ya.error || Date.now() - ya.t < 90000)) return Promise.resolve();   // una fuente que falló no se vuelve a pedir en cada clic
    if (vivos[f]) return vivos[f];
    var p = (f === 'votos' ? votos() : f === 'plazos' ? plazos() : consultar(f)).then(function (r) { mia.res[f] = r; }, function (e) { mia.res[f] = { error: LDEspera.texto(e), t: Date.now() }; }).then(function () { if (vivos[f] === p) delete vivos[f]; if (R === mia) { guardarR(); pintarEstado(); } });
    return vivos[f] = p;
  }
  function consultar(f) {
    var p = palabras(), dias = +R.meses / 2, d = c.hoy(dias), q = encodeURIComponent(p.join(', '));
    var ruta = f === 'leyes' ? '/buscar?q=' + encodeURIComponent(p.join(' ').slice(0, 200)) + '&frases=' + q : f === 'disc' ? '/discusiones?q=' + encodeURIComponent(temaDisc()) : (f === 'prensa' ? '/prensa?fecha=' + d + '&dias=' + dias + '&q=' : f === 'snifa' ? '/sanciones?temas=' : '/lobby?fecha=' + d + '&dias=' + dias + '&temas=') + q;
    return api(ruta).then(function (r) {
      if (r.temas && r.temas.error) throw new Error('InfoLobby no respondió. Intenta de nuevo en un rato.');
      var l = f === 'disc' ? c.discItems(r) : c.aItems(f, r).slice(0, 20), avisos = [];
      if (f === 'prensa') { l = primero(l, function (x) { return calza(x.titulo); }); if (r.sin_fecha && r.sin_fecha.length) avisos.push('Hay noticias sin fecha comprobable, que no usé: ' + r.sin_fecha.length); }
      if (f === 'leyes') l = l.filter(function (x) { return x.exacta || !x.parte; });
      if (f === 'lobby' && r.temas && r.temas.hay_mas) avisos.push('Hay más audiencias de las que revisé.');
      if (f === 'snifa') { avisos.push('Copia del registro oficial hecha el ' + c.fecha(r.copiado)); if (r.hay_mas) avisos.push('Hay más sanciones de las que revisé.'); }
      return { items: l, avisos: avisos };
    });
  }
  function primero(l, si) { return l.filter(si).concat(l.filter(function (x) { return !si(x); })); }
  // El texto nombra el tema si trae todas las palabras de una de las frases.
  function calza(t) { t = plano(t); return palabras().some(function (p) { var w = plano(p).split(/\s+/).filter(function (x) { return x.length > 2 && !/^(del|las|los|para|por|con)$/.test(x); }); return w.length && w.every(function (x) { return t.indexOf(x.replace(/(es|s)$/, '')) >= 0; }); }); }
  function leyes() { return pedir('leyes').then(function () { var L = R.res.leyes; if (!L || L.error) throw new Error('El Congreso no respondió. Intenta de nuevo en un rato.'); return L.items.filter(function (x) { return x.exacta; }); }); }
  // El servidor dice cuáles proyectos tienen votaciones. Se piden las de la más reciente; la segunda, solo si esa falla.
  function votos() {
    return leyes().then(function (l) {
      l = l.filter(function (x) { return x.votado; }).sort(function (a, b) { return b.votado.localeCompare(a.votado); }).slice(0, 2);
      var probar = function (n) {
        var x = l[n]; if (!x) return { items: [] };
        return api('/votaciones-senado/' + encodeURIComponent(x.boletin)).then(function (r) {
          if (!r.votaciones.length && l[n + 1]) return probar(n + 1);
          return { avisos: ['La BCN no publica todas las votaciones del Senado, y las más recientes pueden faltar.'], cruces: X.votos(r.votaciones, x.titulo, c.fechaEs), items: r.votaciones.slice().reverse().slice(0, 12).map(function (v) {
            var cuenta = v.si + ' a favor, ' + v.no + ' en contra y ' + v.abst + ' abstenciones', tema = v.tema || x.titulo;
            var quienes = function (voto, t) { var g = (v.nominal || []).filter(function (n) { return n.voto === voto; }).map(function (n) { return n.nombre; }); return g.length && g.length <= 12 ? '. ' + t + ': ' + g.join(', ') : ''; };
            return { titulo: tema, sub: cuenta, fecha: v.fecha, url: r.url, boletin: x.boletin, nota: { texto: 'El Senado votó «' + tema + '» (boletín ' + x.boletin + '): ' + cuenta + quienes('No', 'Votaron en contra') + quienes('Abstención', 'Se abstuvieron'), fuente: 'Biblioteca del Congreso Nacional' } };
          }) };
        });
      };
      return probar(0);
    });
  }
  // Los expedientes se piden de a uno, por las pausas que pide la BCN.
  function plazos() {
    var mia = R;
    return leyes().then(function (l) {
      var items = [], fallas = 0; l = X.paraPlazos(l);
      return l.reduce(function (p, x) { return p.then(function () { return R !== mia ? null : api('/expediente/' + encodeURIComponent(x.boletin)).then(function (e) { var y = X.plazos(e, c.hoy(), c.fechaEs); if (y && !(y.ley && items.some(function (z) { return z.ley === y.ley; }))) items.push(y); }, function () { fallas++; }); }); }, Promise.resolve()).then(function () {
        if (!items.length && fallas) throw new Error('El Congreso no respondió. Intenta de nuevo en un rato.');
        return { items: items, avisos: ['Las fechas vienen de la Cámara y de la Biblioteca del Congreso. Puede faltar algún trámite.'] };
      });
    });
  }

  /* ---------- 4. Un enfoque: reunir, relacionar y concluir ---------- */
  function dato(k) { var p = k.split(':'), r = R.res[p[0]]; return r && r.items && r.items[+p[1]]; }
  // Lo que recibe la IA de cada dato. De una audiencia van la autoridad y las organizaciones, no quienes asistieron.
  function paraIA(f, x) {
    var t = x.nota.texto, org = f === 'lobby' && X.ORG.test(plano(x.rep)) ? x.rep : '';
    if (f === 'prensa') t = 'Noticia: «' + x.titulo + '»' + (x.resumen ? '. Resumen: ' + x.resumen : '');
    if (f === 'lobby') t = 'Audiencia de lobby con ' + x.titulo + (org ? '. En representación de: ' + org : '') + (x.resumen ? '. Materia: ' + x.resumen : '');
    if (f === 'plazos' && x.cruce) t += '. ' + x.cruce;
    return { texto: t, fecha: x.fecha || null, fuente: f === 'prensa' ? x.sub : x.nota.fuente };
  }
  function reunir(id) {
    var l = []; fuentesDe(id).forEach(function (f) { var r = R.res[f]; (r && r.items || []).slice(0, CUPO[f]).forEach(function (x, k) { l.push(f + ':' + k); }); });
    return l.slice(0, 24);
  }
  // Sin IA solo se usa lo que nombra el tema tal cual en su título.
  function seguro(k) { var f = k.split(':')[0], x = dato(k); return f === 'leyes' ? !!x.exacta && calza(x.titulo) : f === 'prensa' ? !!x.fecha && calza(x.titulo) : f === 'votos' || f === 'plazos' ? true : f === 'lobby' ? calza(x.resumen) : false; }
  function mirar(id) {
    var mia = R, E = R.enf[id] = { estado: 'buscando' }; R.abierto = id; R.vista = ''; usarLibre(); pintar(); alEnfoque();
    var fs = fuentesDe(id), vence = new Promise(function (ok) { setTimeout(ok, ESPERA); });
    Promise.all(fs.map(function (f) { return Promise.race([pedir(f), vence]); })).then(function () {
      if (R !== mia || R.enf[id] !== E) return null;
      E.claves = reunir(id); E.tarde = fs.filter(function (f) { return !R.res[f]; });
      if (!E.claves.length) return { vacio: true };
      E.estado = 'pensando'; pintarEstado();
      return api('/rapida/enfoque', { method: 'POST', body: { enfoque: id, pregunta: R.q, hipotesis: R.hip, hechos_enfoques: R.orden.filter(function (x) { return x !== id; }), hechos: E.claves.map(function (k) { return paraIA(k.split(':')[0], dato(k)); }) } })
        .catch(function (e) { return { fallo: LDEspera.texto(e) }; });
    }).then(function (r) {
      if (!r || R !== mia || R.enf[id] !== E) return;
      E.estado = 'listo'; E.concl = []; E.usa = [];
      if (r.fallo) { E.fallo = r.fallo; E.usa = E.claves.filter(seguro); }
      else if (r.vacio) E.vacio = true;
      else {
        E.usa = r.pertinentes.map(function (n) { return E.claves[n]; }).filter(Boolean); E.lectura = r.lectura; E.falta = r.falta; E.pregunta = r.pregunta; E.siguiente = r.siguiente;
        E.concl = r.conclusiones.map(function (x) { return { t: x.texto, s: x.sentido, k: x.hechos.map(function (n) { return E.claves[n]; }) }; });
      }
      E.usa.forEach(function (k) { if (R.marcas[k] === undefined) R.marcas[k] = true; });
      if (R.orden.indexOf(id) < 0) R.orden.push(id);
      guardarR(); if (enTablero()) { pintar(); if (R.abierto === id) alEnfoque(); }
    });
  }
  function enTablero() { return /^#rapida\//.test(location.hash) && R.vista !== 'resultado'; }
  function alEnfoque() { var s = document.getElementById('crEnf'); if (!s) return; s.scrollIntoView({ block: 'start' }); var h = s.querySelector('h2'); if (h) h.focus({ preventScroll: true }); }
  // Al quitar un dato se van también las conclusiones que se apoyaban en él.
  function vivas(E) { return (E && E.concl || []).filter(function (x) { return x.k.every(function (k) { return R.marcas[k]; }); }); }
  function todas() { var l = []; R.orden.forEach(function (id) { vivas(R.enf[id]).forEach(function (x) { l.push(x); }); }); return l; }
  function usados() { var v = {}, l = []; R.orden.forEach(function (id) { R.enf[id].usa.forEach(function (k) { if (R.marcas[k] && !v[k]) { v[k] = 1; l.push(k); } }); }); return l; }
  function cruces(id) { return X.cruzar(fuentesDe(id), R.res, R.enf[id].usa.filter(function (k) { return R.marcas[k]; }).map(dato), c.fechaEs); }

  /* ---------- 5. El tablero ---------- */
  function ver(q) {
    q = limpia(q);
    if (!LDModulos.activo('clio-rapida')) return c.go(q ? '#tema/' + encodeURIComponent(q) : '#');
    if (q.length < 5) return elegir();
    if (!traer(q) || !R.hip) return location.replace('#caminos/' + encodeURIComponent(q));
    pintar();
  }
  function pintar() {
    if (R.vista === 'resultado' && R.orden.length) return resultado();
    var l = todas(), de = function (s) { return l.filter(function (x) { return x.s === s; }).length; }, n = R.orden.length;
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#caminos/' + encodeURIComponent(R.q) + '">← Cambiar la hipótesis</a><h1 class="cr-q" data-no-i18n>' + esc(R.q) + '</h1>' +
      '<section class="ci-banda" aria-label="Tu hipótesis"><p class="ci-k">Tu hipótesis, todavía no probada</p><p class="ci-h" data-no-i18n>' + esc(R.hip) + '</p>' +
      (n ? '<p class="cr-saldo"><span class="cr-s cr-s--favor">A favor: ' + de('favor') + '</span> <span class="cr-s cr-s--contra">En contra: ' + de('contra') + '</span> <span class="ca-muted">Enfoques revisados: ' + n + ' de ' + X.ENFOQUES.length + '</span></p>' : '') + '</section>' +
      (R.abierto && R.enf[R.abierto] ? '<section class="ct-p cr-enf" id="crEnf" aria-live="polite">' + htmlEnfoque(R.abierto) + '</section>' : '') +
      '<h2>' + (n ? 'Mira tu hipótesis desde otro lado' : '¿Por dónde quieres partir?') + '</h2>' + (n ? '' : '<p class="ca-help">Cada enfoque cruza varias fuentes públicas y te dice qué aporta a tu hipótesis.</p>') +
      '<div class="cr-temas cr-an">' + X.ENFOQUES.map(function (e) { var E = R.enf[e.id], ya = E && E.estado === 'listo'; return '<button class="clio-btn' + (ya ? ' cr-ya' : '') + '" type="button" data-cr-enf="' + e.id + '"' + (E && !ya ? ' disabled' : '') + (R.abierto === e.id ? ' aria-current="true"' : '') + '><span><b>' + e.nombre + '</b> <span class="cr-frase">' + e.frase + '</span>' + (ya ? '<span class="cr-rev">Revisado</span>' : '') + '</span></button>'; }).join('') + '</div>' +
      (n ? '<section class="ct-p" id="crFin"><h2>¿Cómo ves ahora tu hipótesis?</h2><div class="ca-ex" role="group" aria-label="Tu decisión">' + [['sostiene', 'Se sostiene'], ['cae', 'No se sostiene'], ['falta', 'Todavía no lo sé']].map(function (o) { return '<button class="ca-chip" type="button" data-cr-dec="' + o[0] + '" aria-pressed="' + (R.decision === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>' +
        '<div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-cr-a="armar"' + (hallazgos().length ? '' : ' disabled') + '>Armar mi resultado para compartir</button></div></section>' : '') + '</div>';
  }
  var ESTADO = { listo: 'lista', error: 'no respondió', espera: 'consultando…' };
  function htmlFuentes(id) {
    return '<ul class="cr-fu">' + fuentesDe(id).map(function (f) { var r = R.res[f], e = !r ? 'espera' : r.error ? 'error' : 'listo'; return '<li class="cr-fu--' + e + '"><span>' + NOMBRES[f] + '</span>: ' + (e === 'listo' ? '<b data-no-i18n>' + Math.min(r.items.length, CUPO[f]) + '</b>' : '<span>' + ESTADO[e] + '</span>') + '</li>'; }).join('') + '</ul>';
  }
  function pintarEstado() {
    var s = document.getElementById('crEspera'), E = R && R.enf[R.abierto]; if (!s || !E || E.estado === 'listo') return;
    document.getElementById('crFu').innerHTML = htmlFuentes(R.abierto);
    if (E.estado === 'pensando' && !s.getAttribute('data-ia')) { s.setAttribute('data-ia', '1'); s.innerHTML = LDEspera.html('comparar', 'Relacionando lo que dicen las fuentes…', 'Clío comprueba que cada conclusión cite sus datos.'); }
  }
  var LECTURA = { apoya: 'Lo encontrado va a favor de tu hipótesis, pero no la prueba.', debilita: 'Lo encontrado va en contra de tu hipótesis.', mixto: 'Hay datos a favor y en contra.', no_alcanza: 'Lo encontrado ayuda a entender el tema, pero no inclina la balanza.' };
  function enlaces(ks) { var v = {}; return ks.map(function (k) { var x = dato(k); if (!x || v[x.url]) return ''; v[x.url] = 1; return '<a href="' + esc(x.url) + '" target="_blank" rel="noopener" data-no-i18n>' + esc(k.indexOf('prensa') === 0 ? x.sub : x.nota.fuente) + ' ↗</a>'; }).join(' '); }
  function etiqueta(s) { return s === 'favor' || s === 'contra' ? '<span class="cr-s cr-s--' + s + '">' + X.SENTIDO[s] + '</span> ' : ''; }
  function siguiente(E) { var q = X.ENFOQUES.filter(function (e) { return !R.enf[e.id]; }); return q.filter(function (e) { return e.id === E.siguiente; })[0] || q[0]; }
  function htmlEnfoque(id) {
    var e = enfoque(id), E = R.enf[id], h = '<h2 tabindex="-1">' + e.nombre + '</h2>';
    if (E.estado !== 'listo') return h + '<div id="crEspera">' + LDEspera.html('buscar', 'Consultando las fuentes…', 'Unas responden antes que otras. No espero a la más lenta.') + '</div><div id="crFu">' + htmlFuentes(id) + '</div>';
    var l = vivas(E), sig = siguiente(E), co;
    if (E.vacio) h += '<p>Las fuentes no trajeron datos con esas palabras. Eso no prueba que no exista: prueba con otras palabras o con otro enfoque.</p>';
    else if (E.fallo) {
      co = cruces(id);
      h += '<div class="ca-note ca-note--warn"><p>' + esc(E.fallo) + '</p><p>Esto es lo que encontraron las fuentes, sin conclusiones.</p></div><div class="ca-actions"><button class="clio-btn" type="button" data-cr-otra="' + id + '">Volver a intentar</button></div>' +
        (co.length ? '<ul class="cr-co">' + co.map(function (o) { return '<li><p data-no-i18n lang="es">' + esc(o.t) + '</p></li>'; }).join('') + '</ul>' : '');
    } else if (!E.usa.length) h += '<p>Revisé lo que trajeron las fuentes y nada trata de verdad de tu pregunta. Eso también es un resultado: no hay información pública a mano, o está con otras palabras.</p>';
    else {
      h += l.length ? '<p class="cr-lec">' + LECTURA[l.length === E.concl.length ? E.lectura : lectura(l)] + '</p><ul class="cr-co">' + l.map(function (x) { return '<li><p>' + etiqueta(x.s) + '<span data-no-i18n>' + esc(x.t) + '</span></p><p class="cr-enl">' + enlaces(x.k) + '</p></li>'; }).join('') + '</ul>'
        : '<p>Encontré datos sobre tu tema, pero no alcanzan para sacar una conclusión con respaldo. Míralos abajo.</p>';
    }
    if (E.falta) h += '<p class="ca-help"><b>Lo que falta saber:</b> <span data-no-i18n>' + esc(E.falta) + '</span></p>';
    h += '<blockquote class="cr-tutor">' + (E.pregunta ? '<p data-no-i18n>' + esc(E.pregunta) + '</p>' : '<p>' + e.tutor + '</p>') + '</blockquote>';
    if (sig) h += '<div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-cr-enf="' + sig.id + '"><span class="cr-sig"><span>Seguir con:</span> <span>' + sig.nombre + '</span></span></button></div>';
    return h + htmlDatos(id, E);
  }
  function lectura(l) { var f = l.some(function (x) { return x.s === 'favor'; }), k = l.some(function (x) { return x.s === 'contra'; }); return f && k ? 'mixto' : f ? 'apoya' : k ? 'debilita' : 'no_alcanza'; }
  function fila(k, id) {
    var x = dato(k), n = 'cr-' + id + '-' + k.replace(':', '-');
    return '<div class="ca-row cr-row"><input type="checkbox" id="' + n + '" data-cr="' + k + '"' + (R.marcas[k] ? ' checked' : '') + (R.guardada ? ' disabled' : '') + '><div class="ca-row-main"><div class="ca-date">' + (x.fecha ? c.fecha(x.fecha) : 'sin fecha') + ' · <span>' + NOMBRES[k.split(':')[0]] + '</span></div>' +
      '<label for="' + n + '" data-no-i18n lang="es">' + esc(x.titulo) + '</label>' + (x.sub ? '<p data-no-i18n lang="es">' + esc(x.sub) + '</p>' : '') + (x.resumen ? '<p data-no-i18n lang="es">' + esc(X.corta(x.resumen, 260)) + '</p>' : '') + '<p><a href="' + esc(x.url) + '" target="_blank" rel="noopener">Abrir la fuente ↗</a></p></div></div>';
  }
  function htmlDatos(id, E) {
    var otros = (E.claves || []).filter(function (k) { return E.usa.indexOf(k) < 0; }), av = [];
    fuentesDe(id).forEach(function (f) { ((R.res[f] || {}).avisos || []).forEach(function (a) { av.push(a); }); });
    return '<details class="cr-ajustes" data-cr-det="datos"' + (R.det ? ' open' : '') + '><summary>Ver los datos y las fuentes</summary>' + htmlFuentes(id) + (av.length ? '<ul class="cr-av">' + av.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>' : '') +
      (E.usa.length ? '<p class="ca-help">Abre cada fuente antes de compartir. Si un dato no corresponde, quítale la marca: se van también las conclusiones que lo usan.</p>' + E.usa.map(function (k) { return fila(k, id); }).join('') : '') +
      (otros.length ? '<details class="cr-ajustes"><summary>Lo que dejé fuera porque no trata claramente del tema</summary><ul class="ct-hechos">' + otros.map(function (k) { var x = dato(k); return '<li><a href="' + esc(x.url) + '" target="_blank" rel="noopener" data-no-i18n lang="es">' + esc(x.titulo) + ' ↗</a></li>'; }).join('') + '</ul></details>' : '') + '</details>';
  }

  /* ---------- 6. El resultado ---------- */
  function urls(ks) { return ks.map(dato).filter(Boolean).map(function (x) { return x.url; }).filter(function (u, k, l) { return l.indexOf(u) === k; }); }
  // Con conclusiones van las conclusiones; si la IA no respondió, los datos que nombran el tema.
  function hallazgos() {
    var l = todas(), orden = { favor: 0, contra: 0, contexto: 1 };
    if (l.length) return l.map(function (x) { return { t: x.t, s: x.s, u: urls(x.k), f: x.k.map(function (k) { return k.indexOf('prensa') === 0 ? dato(k).sub : dato(k).nota.fuente; }).filter(function (f, k, a) { return a.indexOf(f) === k; }).join(', ') }; }).sort(function (a, b) { return orden[a.s] - orden[b.s]; });
    return usados().slice(0, 8).map(function (k) { var x = dato(k), h = paraIA(k.split(':')[0], x), t = k.indexOf('prensa') === 0 ? x.nota.texto : h.texto; return { t: (x.fecha && t.indexOf(c.fechaEs(x.fecha)) < 0 ? c.fechaEs(x.fecha) + ': ' : '') + X.corta(t, 420), s: 'contexto', u: [x.url], f: h.fuente }; });
  }
  function datos() {
    var f = R.orden.map(function (id) { return R.enf[id].falta; }).filter(Boolean).filter(function (x, k, l) { return l.indexOf(x) === k; }).slice(-2);
    return { tema: R.q, hip: R.hip, decision: R.decision, ia: !!todas().length, hallazgos: hallazgos(), falta: f.concat(X.FALTA) };
  }
  function resultado() {
    var d = datos();
    root.innerHTML = '<div class="ca"><button class="ca-back ca-more" type="button" data-cr-a="volver">← Volver a tu investigación</button><h1>Tu resultado para compartir</h1>' +
      '<div class="ca-note ca-note--warn">Nadie del equipo lo revisó. Abre cada fuente y corrige el texto antes de publicarlo con tu nombre.</div>' +
      '<div class="ca-ex" role="group" aria-label="Formato">' + [['breve', 'Publicación breve'], ['hilo', 'Hilo'], ['video', 'Guion de video']].map(function (f) { return '<button class="ca-chip" type="button" data-cr-formato="' + f[0] + '" aria-pressed="' + (R.formato === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      '<label class="ca-lab" for="crTxt">Tu borrador</label><textarea id="crTxt" class="ca-cont-txt" data-no-i18n>' + esc(X.texto(R.formato, d)) + '</textarea>' +
      '<div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-cr-a="copiar">Copiar el texto</button>' + (navigator.share ? '<button class="clio-btn" type="button" data-cr-a="compartir">Compartir</button>' : '') +
      '</div><p class="ca-save" id="crTxtM" aria-live="polite" style="text-align:left"></p>' + LDLamina.html('crLam') + LDHistoria.html('crHis') +
      '<section class="ct-p"><h2>¿Quieres llegar más lejos?</h2><p>Sigue con una investigación completa. Se guardan tu pregunta, tu hipótesis, los enfoques que miraste y cada dato con su enlace.</p><div class="ca-actions" id="crSigue">' + sigue() + '</div><p class="ca-save" id="crMsg" aria-live="polite" style="text-align:left"></p></section><section class="ct-p" id="crOp"></section></div>';
    var dl = { titulo: X.corta(d.tema, 160), sub: 'Mi hipótesis: ' + X.corta(d.hip, 160), puntos: d.hallazgos.map(function (x) { return { t: (X.SENTIDO[x.s] ? X.SENTIDO[x.s] + ': ' : '') + X.corta(x.t, 420), f: x.f }; }), cruce: X.DECISION[d.decision] || '', falta: 'Lo que no se sabe: ' + d.falta[0], pie: d.ia ? 'Con IA y fuentes públicas · Clío, LogoDemocracy · Sin revisión' : X.FIRMA };
    LDLamina.montar(root, 'crLam', dl); LDHistoria.montar(root, 'crHis', dl); pintarOpinion();
  }
  function sigue() {
    return R.guardada ? '<a class="clio-btn clio-btn--primary" href="#inv/' + esc(R.guardada) + '">Abrir la investigación</a>'
      : c.token() ? '<button class="clio-btn" type="button" data-cr-a="guardar"' + (usados().length ? '' : ' disabled') + '>Seguir investigando con estos datos</button>'
      : '<button class="clio-btn" type="button" data-act="login">Iniciar sesión para guardar</button>';
  }
  // Pasa todo a la investigación completa: una pregunta por enfoque, la hipótesis, y cada hecho a favor o en contra.
  function guardarTodo(bt) {
    var mia = R, m = document.getElementById('crMsg'), creada, GUIA = { disc: 'leyes', votos: 'leyes', plazos: 'leyes' }, sello = Date.now().toString(36);
    var postura = {}, dueno = {}; R.orden.forEach(function (id, n) { vivas(R.enf[id]).forEach(function (x) { x.k.forEach(function (k) { if (x.s !== 'contexto') postura[k] = postura[k] && postura[k] !== x.s ? 'mixta' : x.s; }); }); R.enf[id].usa.forEach(function (k) { if (dueno[k] === undefined) dueno[k] = n; }); });
    bt.disabled = true; m.textContent = 'Guardando…';
    // Si el segundo paso falló antes, se completa la misma investigación en vez de crear otra.
    (R.creada ? Promise.resolve(R.creada) : api('/investigaciones', { method: 'POST', body: { hipotesis: R.hip, guia: { inquietud: R.q, terminos: palabras(), preguntas: R.orden.map(function (id, n) { var e = enfoque(id); return { id: 'q' + (n + 1), texto: e.nombre + ': ' + e.frase, fuentes: fuentesDe(id).map(function (f) { return GUIA[f] || f; }) }; }) } } })
      .then(function (i) { return { id: i.id, p: i.guia.preguntas.map(function (p) { return p.id; }), hip: i.notas }; })).then(function (x) {
      creada = mia.creada = x; guardarR(); var concl = todas();
      return api('/investigaciones/' + x.id, { method: 'PUT', body: { notas: x.hip.concat(usados().map(function (k, n) {
        var y = dato(k); return { id: 'r' + n + sello, capa: 'HECHO', texto: y.nota.texto, url: y.url, fuente: y.nota.fuente, fecha_fuente: y.fecha || null, tipo_fecha: y.nota.tipo_fecha || null, contraste: '', pregunta_id: x.p[dueno[k]] || x.p[0], postura: /^(favor|contra)$/.test(postura[k]) ? postura[k] : null };
      })), conclusion: concl.length ? ('Borrador escrito con IA a partir de estos hechos. Corrígelo antes de usarlo.\n\n' + concl.map(function (y) { return '• ' + (X.SENTIDO[y.s] ? X.SENTIDO[y.s] + ': ' : '') + y.t; }).join('\n') + (X.DECISION[mia.decision] ? '\n\n' + X.DECISION[mia.decision] : '')).slice(0, 4000) : '' } });
    }).then(function () {
      mia.guardada = creada.id; if (R !== mia) return; guardarR(); if (document.body.contains(m)) c.go('#inv/' + creada.id);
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
    if (ev.target.id === 'crOtro') { ev.preventDefault(); return c.go('#caminos/' + encodeURIComponent(document.getElementById('crTema').value.trim())); }
    if (ev.target.id === 'crHipF') { ev.preventDefault(); return conHipotesis(document.getElementById('crHip').value); }
    if (ev.target.id === 'crOpF') {
      ev.preventDefault();
      var f = ev.target, b = f.querySelector('[type=submit]'), m = document.getElementById('crOpM'); b.disabled = true;
      api('/opiniones', { method: 'POST', body: { encontro: f.elements.encontro.value, confia: f.elements.confia.value, costo: document.getElementById('crCosto').value } })
        .then(function () { R.opino = true; guardarR(); pintarOpinion(); }).catch(function (e) { b.disabled = false; m.textContent = LDEspera.texto(e); });
    }
  });
  function sinMover(fn, sel) { var y = window.scrollY; fn(); window.scrollTo(0, y); var x = sel && root.querySelector(sel); if (x) x.focus({ preventScroll: true }); }
  root.addEventListener('change', function (ev) {
    var k = ev.target.getAttribute('data-cr'); if (!k) return;
    R.marcas[k] = ev.target.checked; R.det = true; guardarR(); sinMover(pintar, '[data-cr="' + k + '"]');
  });
  root.addEventListener('toggle', function (ev) { if (R && ev.target.getAttribute && ev.target.getAttribute('data-cr-det')) R.det = ev.target.open; }, true);
  root.addEventListener('click', function (ev) {
    var t = ev.target.closest('button'); if (!t) return;
    if (t.hasAttribute('data-cr-tema')) return c.go('#caminos/' + encodeURIComponent(T(TEMAS[+t.getAttribute('data-cr-tema')][0])));
    if (!R) return;
    if (t.hasAttribute('data-cr-hip')) return conHipotesis(R.hips[+t.getAttribute('data-cr-hip')]);
    if (t.hasAttribute('data-cr-enf')) { var id = t.getAttribute('data-cr-enf'), E = R.enf[id]; if (!E) return mirar(id); R.abierto = id; guardarR(); pintar(); return alEnfoque(); }
    if (t.hasAttribute('data-cr-otra')) return mirar(t.getAttribute('data-cr-otra'));
    if (t.hasAttribute('data-cr-dec')) { R.decision = t.getAttribute('data-cr-dec'); guardarR(); return sinMover(pintar, '[data-cr-dec="' + R.decision + '"]'); }
    var a = t.getAttribute('data-cr-a'), m = document.getElementById('crTxtM'), tx = document.getElementById('crTxt');
    if (a === 'armar' || a === 'volver') { R.vista = a === 'armar' ? 'resultado' : ''; guardarR(); pintar(); return window.scrollTo(0, 0); }
    if (t.hasAttribute('data-cr-formato')) { R.formato = t.getAttribute('data-cr-formato'); guardarR(); return sinMover(resultado, '[data-cr-formato="' + R.formato + '"]'); }
    if (a === 'copiar') { return void navigator.clipboard.writeText(tx.value).then(function () { m.textContent = 'Texto copiado.'; }, function () { tx.select(); m.textContent = 'No se pudo copiar. El texto quedó seleccionado: cópialo con el teclado.'; }); }
    if (a === 'compartir') { return void navigator.share({ title: R.q, text: tx.value }).catch(function () {}); }
    if (a === 'guardar') guardarTodo(t);
  });
  return { ver: ver, caminos: caminos, opiniones: opiniones };
};

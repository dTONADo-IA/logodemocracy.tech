/* =========================================================
   Clío · Investigación rápida (función «clio-rapida»)
     #rapida            elegir una pregunta preparada o escribir otra
     #caminos/<pregunta> elegir o escribir la hipótesis; desde aquí también se va a la investigación completa
     #rapida/<pregunta>  primero el hallazgo: lee las noticias, sigue los nombres en el lobby y muestra lo que aparece al juntarlos.
                        Más abajo, para quien quiera seguir: tres comprobaciones, lo que tendría que pasar para que la hipótesis sea cierta, y seis enfoques para
                        quien quiera mirar más. Cada clic sigue el hilo: saca de las noticias empresas, leyes y una fecha, las busca
                        en los registros públicos y dice qué encontró. Todo se acumula.
     #opiniones         respuestas de quienes la usaron, solo para el equipo de revisión
   La IA propone hipótesis y redacta conclusiones en el servidor (services/clio/rapida.js), siempre citando lo que trajeron
   las fuentes. Si no responde, se ve lo encontrado y se puede reintentar. No guarda ni publica nada sola.
   Cada fuente se consulta una vez por investigación y la comparten los seis enfoques: la prensa gasta créditos.
   clio-app.js la crea con sus utilidades: ClioRapida(c).
   ========================================================= */
window.ClioRapida = function (c) {
  'use strict';
  var esc = c.esc, api = c.api, root = c.root, X = window.LDCruces, CLAVE = 'clio-hilo', LIBRE = 'clio-rapida-libre';
  var R = null, planeando = null, vivos = {};   // R: la investigación en curso; vivos: consultas en marcha
  var NOMBRES = { prensa: 'Prensa chilena', leyes: 'Proyectos de ley', lobby: 'Reuniones de lobby', disc: 'Discusiones del Congreso', votos: 'Votaciones del Senado', plazos: 'Plazos de cada proyecto', snifa: 'Sanciones ambientales' };
  // Una consulta puede ser de una fuente común («lobby») o de un hilo: pc1 = noticias de la comprobación c1;
  // hl0, hs0 = lobby y sanciones de la empresa 0; hy0 = proyectos de la ley 0.
  function clase(f) { return /^pc\d/.test(f) ? 'prensa' : /^hl\d/.test(f) ? 'lobby' : /^hs\d/.test(f) ? 'snifa' : /^hy\d/.test(f) ? 'leyes' : f; }
  var TIPO = { prensa: 'prensa', lobby: 'lobby', snifa: 'sanciones', leyes: 'congreso', disc: 'congreso', votos: 'congreso', plazos: 'congreso' };
  var CUPO = { prensa: 7, leyes: 4, lobby: 4, disc: 2, votos: 3, plazos: 3, snifa: 2 }, MODULO = { votos: 'clio-votaciones', snifa: 'clio-sanciones' }, ESPERA = 27000;
  // Preguntas preparadas: la frase a la vista y las palabras que dan resultados precisos si la IA no responde.
  var TEMAS = [['¿Por qué falta el agua?', 'derechos de agua, derecho al agua, sequía, escasez hídrica'], ['¿Por qué hay que esperar tanto para atenderse en un hospital?', 'listas de espera salud, listas de espera hospital, listas de espera pacientes'], ['¿Quién responde por la basura y la contaminación?', 'reciclaje, residuos, basura'],
    ['¿Por qué es tan difícil tener una vivienda?', 'viviendas sociales, campamentos, déficit habitacional'], ['¿Por qué crece el crimen organizado?', 'crimen organizado'], ['¿Quién gana con mis cotizaciones para la pensión?', 'reforma de pensiones, sistema de pensiones, fondos de pensiones, pensión garantizada']];
  // Sirven para cualquier pregunta: se usan cuando la IA no responde.
  var GENERALES = ['Alguien gana dinero con que esto siga igual.', 'Quien debía controlarlo no actuó a tiempo.', 'La ley lo permite o tiene un vacío que nadie ha corregido.'];
  var plano = X.plano, T = function (s) { return window.LDI18N ? LDI18N.t(s) : s; };
  function comp(id) { return (R.comp || []).filter(function (x) { return x.id === id; })[0]; }
  function enfoque(id) { var k = comp(id); return k ? { id: id, comp: true, nombre: k.texto, frase: '', fuentes: ['prensa', 'p' + id].concat(k.fuentes, k.fuentes.indexOf('lobby') < 0 ? 'lobby' : []) } : X.ENFOQUES.filter(function (e) { return e.id === id; })[0]; }
  function hiloDe() { var l = []; R.hilo.empresas.forEach(function (x, n) { l.push('hl' + n); if (LDModulos.activo(MODULO.snifa)) l.push('hs' + n); }); R.hilo.leyes.forEach(function (x, n) { l.push('hy' + n); }); return l; }
  function todasDe(id) { var E = R.enf[id]; return fuentesDe(id).concat(E && E.hilo || []); }
  function fuentesDe(id) { return enfoque(id).fuentes.filter(function (f) { return !MODULO[f] || LDModulos.activo(MODULO[f]); }); }
  function guardarR() { try { sessionStorage.setItem(CLAVE, JSON.stringify(R)); } catch (e) {} }
  function limpia(q) { return String(q || '').replace(/\s+/g, ' ').trim().slice(0, 400); }
  function sinHilo() { return { empresas: [], leyes: [], fecha: '', hecho: '', leidas: [] }; }
  function nueva(q) { return { q: q, hip: '', hips: null, origen: '', palabras: '', meses: '240', res: {}, comp: null, hz: null, hilo: sinHilo(), enf: {}, orden: [], abierto: '', marcas: {}, decision: '', vista: '', formato: 'breve', guardada: null, opino: false }; }
  function traer(q) {
    if (R && R.q === q) return true;
    try { R = JSON.parse(sessionStorage.getItem(CLAVE)); } catch (e) { R = null; }
    if (!R || R.q !== q || !R.enf || !R.hilo) { R = null; return false; }
    // Lo que quedó a medias al recargar no se retoma solo.
    Object.keys(R.enf).forEach(function (k) { if (R.enf[k].estado !== 'listo') delete R.enf[k]; }); if (R.hz && R.hz.estado !== 'listo') R.hz = null; vivos = {}; return true;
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
    if (pal !== R.palabras) { R.res = {}; vivos = {}; R.palabras = pal; R.enf = {}; R.orden = []; R.hilo = sinHilo(); }
    if (h !== R.hip || !Object.keys(R.res).length) R.hz = null;
    if (h !== R.hip) { R.enf = {}; R.orden = []; R.comp = null; R.hilo.leidas = R.hilo.leidas.filter(function (f) { return !/^pc/.test(f); }); Object.keys(R.res).forEach(function (f) { if (/^pc/.test(f)) delete R.res[f]; }); }
    if (!R.orden.length) { R.marcas = {}; R.abierto = ''; R.decision = ''; R.guardada = R.creada = null; R.vista = ''; }
    R.hip = h; guardarR(); c.go('#rapida/' + encodeURIComponent(R.q));
  }

  /* ---------- 3. Las fuentes: cada una se consulta una vez ---------- */
  function pedir(f) {
    var mia = R, ya = R.res[f]; if (ya && (!ya.error || Date.now() - ya.t < 90000)) return Promise.resolve();   // una fuente que falló no se vuelve a pedir en cada clic
    if (vivos[f]) return vivos[f];
    var p = (f === 'votos' ? votos() : f === 'plazos' ? plazos() : /^h[lsy]\d/.test(f) ? seguir(f) : consultar(f)).then(function (r) { mia.res[f] = r; }, function (e) { mia.res[f] = { error: LDEspera.texto(e), t: Date.now() }; }).then(function () { if (vivos[f] === p) delete vivos[f]; if (R === mia) { guardarR(); pintarEstado(); } });
    return vivos[f] = p;
  }
  // El hilo: un nombre que apareció en las noticias o en el lobby se busca en otro registro.
  function junta(t) { return String(t || '').replace(/\s+/g, ' ').trim(); }
  function nucleo(n) { return junta(String(n).replace(/(^|\s)(s\.?\s?a\.?|spa|s\.p\.a\.?|ltda\.?|limitada|e\.?i\.?r\.?l\.?|chile)(?=\s|$|[,;])/gi, ' ').replace(/[.,;]+/g, ' ')); }
  function seguir(f) {
    var n = +f.slice(2), nom = /^hy/.test(f) ? R.hilo.leyes[n] : R.hilo.empresas[n], q = encodeURIComponent(nom), hito = R.hilo.fecha;
    if (/^hy/.test(f)) return api('/buscar?q=' + q + '&frases=' + q).then(function (r) { return { items: c.aItems('leyes', r).filter(function (x) { return x.exacta || !x.parte; }) }; });
    if (/^hs/.test(f)) return api('/sanciones?temas=' + q).then(function (r) {
      // El nombre tiene que ser el del titular o el de la instalación, no una mención de pasada.
      var w = plano(nom).split(/\s+/), es = function (x) { var t = ' ' + plano(x.sancion.titulares.join(' ') + ' ' + x.titulo).replace(/[^a-z0-9ñ]+/g, ' ') + ' '; return w.every(function (y) { return t.indexOf(' ' + y + ' ') >= 0; }); };
      return { items: c.aItems('snifa', r).filter(es), avisos: ['Copia del registro oficial hecha el ' + c.fecha(r.copiado)] };
    });
    // Seis meses antes de la decisión y un mes después; sin fecha conocida, los últimos meses.
    var d = hito ? new Date(hito + 'T12:00:00Z') : null; if (d) d.setUTCDate(d.getUTCDate() - 75);
    return api('/lobby/empresa?nombre=' + q + '&fecha=' + (d ? d.toISOString().slice(0, 10) : c.hoy(120)) + '&dias=' + (d ? 105 : 120)).then(function (r) {
      var l = c.aItems('lobby', { temas: { audiencias: r.audiencias } }).map(function (x) { x.empresa = nom; return x; }), av = r.hay_mas ? ['Hay más audiencias de las que revisé.'] : [];
      l = primero(l, function (x) { return calza(x.resumen); });   // primero las que hablan del tema
      if (l.length > 1) {   // el resumen solo cuenta
        var ult = hito ? l.filter(function (x) { return x.fecha <= hito; }).sort(function (a, b) { return b.fecha.localeCompare(a.fecha); })[0] : null;
        var t = '«' + nom + '» figura en ' + (r.hay_mas ? 'al menos ' : '') + (r.total || l.length) + ' audiencias de lobby entre el ' + c.fechaEs(r.desde) + ' y el ' + c.fechaEs(r.hasta) + (ult ? '. La última hasta el ' + c.fechaEs(hito) + ' fue el ' + c.fechaEs(ult.fecha) + ', con ' + ult.titulo : '');
        l.unshift({ titulo: t, sub: '', resumen: '', fecha: (ult || l[0]).fecha, url: (ult || l[0]).url, empresa: nom, cuenta: true, nota: { texto: t, fuente: 'InfoLobby' } });
      }
      return { items: l, avisos: av };
    });
  }
  // La organización que más aparece en las reuniones sobre el tema también es hilo, sin gastar IA.
  function deLobby() {
    var por = {};
    ((R.res.lobby || {}).items || []).forEach(function (x) { String(x.rep || '').split(/\s-\s|[;|]/).forEach(function (o) { var p = plano(o), k = plano(nucleo(o)); if (k.length < 3 || !X.ORG.test(p) || /ministerio|municipalidad|subsecretaria|junta de vecinos|comite/.test(p)) return; (por[k] = por[k] || { n: nucleo(o), v: 0 }).v++; }); });
    return Object.keys(por).map(function (k) { return por[k]; }).filter(function (o) { return o.v > 1; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 1).map(function (o) { return o.n; });
  }
  function sumarHilo(l, campo, tope) { (l || []).forEach(function (n) { n = campo === 'empresas' ? nucleo(n) : junta(n); var k = plano(n); if (k.length > 2 && R.hilo[campo].length < tope && !R.hilo[campo].some(function (x) { x = plano(x); return (' ' + x + ' ').indexOf(' ' + k + ' ') >= 0 || (' ' + k + ' ').indexOf(' ' + x + ' ') >= 0; })) R.hilo[campo].push(n); }); }
  function tirarHilo(id) {
    var mia = R, fs = ['prensa', 'p' + id].filter(function (f) { return R.res[f] && (R.res[f].items || []).length && R.hilo.leidas.indexOf(f) < 0; }), n = [];
    fs.forEach(function (f) { R.res[f].items.slice(0, fs.length > 1 ? 6 : 10).forEach(function (x) { n.push(paraIA(f, x)); }); });
    if (!n.length) { sumarHilo(deLobby(), 'empresas', 4); return Promise.resolve(); }
    return api('/rapida/pistas', { method: 'POST', body: { pregunta: R.q, hipotesis: R.hip, comprobacion: comp(id) ? enfoque(id).nombre : '', noticias: n } }).then(function (p) {
      if (R !== mia) return; R.hilo.leidas = R.hilo.leidas.concat(fs);
      if (p.fecha && !R.hilo.fecha) { R.hilo.fecha = p.fecha; R.hilo.hecho = p.hecho; }
      sumarHilo(p.empresas, 'empresas', 4); sumarHilo(p.leyes, 'leyes', 2);
    }, function () {}).then(function () { if (R === mia) sumarHilo(deLobby(), 'empresas', 4); });   // sin pistas se sigue con lo que hay
  }
  function consultar(f) {
    var propia = /^pc/.test(f) && comp(f.slice(1)); if (propia) f = 'prensa';
    var p = propia ? [propia.frase] : palabras(), dias = +R.meses / 2, d = c.hoy(dias), q = encodeURIComponent(p.join(', '));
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
    f = clase(f); var t = x.nota.texto, org = f === 'lobby' && X.ORG.test(plano(x.rep)) ? x.rep : '';
    if (f === 'prensa') t = 'Noticia: «' + x.titulo + '»' + (x.resumen ? '. Resumen: ' + x.resumen : '');
    if (f === 'lobby' && !x.cuenta) t = 'Audiencia de lobby con ' + x.titulo + (org ? '. En representación de: ' + org : x.empresa ? '. Figura: ' + x.empresa : '') + (x.resumen ? '. Materia: ' + x.resumen : '');
    if (f === 'plazos' && x.cruce) t += '. ' + x.cruce;
    return { texto: t, fecha: x.fecha || null, fuente: f === 'prensa' ? x.sub : x.nota.fuente, tipo: TIPO[f] };
  }
  // Cada fuente aporta por turnos, para que una sola no llene la lista. Lo que trajo el hilo va primero.
  function reunir(id) {
    var fs = todasDe(id), l = [], v = {}, n, hay = true; fs = fs.filter(function (f) { return /^h/.test(f); }).concat(fs.filter(function (f) { return !/^h/.test(f); }));
    for (n = 0; hay && l.length < 20; n++) {
      hay = false;
      fs.forEach(function (f) { var x = ((R.res[f] || {}).items || [])[n]; if (!x || n >= CUPO[clase(f)]) return; hay = true; var k = clase(f) + (x.cuenta ? '=' : ':') + x.url; if (!v[k] && l.length < 20) { v[k] = 1; l.push(f + ':' + n); } });
    }
    return l;
  }
  // Sin IA solo se usa lo que nombra el tema tal cual en su título.
  function seguro(k) { var f = clase(k.split(':')[0]), x = dato(k); return !!x.cuenta || f === 'leyes' ? !!x.exacta && calza(x.titulo) : f === 'prensa' ? !!x.fecha && calza(x.titulo) : f === 'votos' || f === 'plazos' ? true : f === 'lobby' ? calza(x.resumen) : false; }
  function mirar(id) {
    var mia = R, E = R.enf[id] = { estado: 'buscando' }; R.abierto = id; R.vista = ''; usarLibre(); pintar(); alEnfoque();
    var plazo = function (l, ms) { return Promise.race([Promise.all(l.map(pedir)), new Promise(function (ok) { setTimeout(ok, ms); })]); }, sigue = function () { return R === mia && R.enf[id] === E; };
    var base = fuentesDe(id), prisa = base.filter(function (f) { return /^(prensa|pc\d|lobby|leyes)$/.test(f); }), resto = base.filter(function (f) { return prisa.indexOf(f) < 0; });
    resto.forEach(pedir);   // las lentas parten de inmediato, mientras se busca el hilo
    plazo(prisa, ESPERA).then(function () { if (!sigue()) return; E.estado = 'hilo'; pintarEstado(); return tirarHilo(id); }).then(function () {
      if (!sigue()) return; E.hilo = hiloDe(); pintarEstado(); return plazo(E.hilo.concat(resto), 20000);
    }).then(function () {
      if (!sigue()) return null;
      E.claves = reunir(id);
      if (!E.claves.length) return { vacio: true };
      E.estado = 'pensando'; pintarEstado();
      return api('/rapida/enfoque', { method: 'POST', body: { enfoque: comp(id) ? '' : id, comprobacion: comp(id) ? enfoque(id).nombre : '', pregunta: R.q, hipotesis: R.hip, temas: palabras(), empresas: R.hilo.empresas, hechos_enfoques: R.orden.filter(function (x) { return x !== id; }), hechos: E.claves.map(function (k) { return paraIA(k.split(':')[0], dato(k)); }) } })
        .catch(function (e) { return { fallo: LDEspera.texto(e) }; });
    }).then(function (r) {
      if (!r || R !== mia || R.enf[id] !== E) return;
      E.estado = 'listo'; E.concl = []; E.usa = [];
      if (r.fallo) { E.fallo = r.fallo; E.usa = E.claves.filter(seguro); }
      else if (r.vacio) E.vacio = true;
      else {
        E.usa = r.pertinentes.map(function (n) { return E.claves[n]; }).filter(Boolean); E.lectura = r.lectura; E.veredicto = r.estado || ''; E.cruce = !!r.cruce; E.falta = r.falta; E.pregunta = r.pregunta; E.siguiente = r.siguiente;
        E.concl = r.conclusiones.map(function (x) { return { t: x.texto, s: x.sentido, r: !!x.regla, k: x.hechos.map(function (n) { return E.claves[n]; }) }; });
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
  function cruces(id) { return X.cruzar(fuentesDe(id).filter(function (f) { return !/^pc/.test(f); }), R.res, R.enf[id].usa.filter(function (k) { return R.marcas[k]; }).map(dato), c.fechaEs); }

  /* ---------- El hallazgo: lo que aparece al juntar las fuentes ----------
     Los hechos y los cruces vienen del servidor (services/clio/hallazgo.js). Aquí se reúne, se muestra el camino y quedan las fuentes a la vista. */
  var SIGUE = { demora: 'control', reunion: 'responsables', lobby: 'dinero', dicho: 'responsables', cifras: 'dinero' };
  // Lo que se lee mientras Clío trabaja: ideas para investigar que sirven después. Los plazos y registros están en las leyes 20.285 y 20.730.
  var MIENTRAS = ['Buscar lo que contradice tu hipótesis es lo que más la fortalece. Si sobrevive, vale el doble.', 'Que dos cosas pasen cerca no prueba que una causó la otra. Es una buena pregunta, no una respuesta.', 'Una noticia prueba que un medio lo publicó, no que sea cierto. Por eso conviene mirar más de una.',
    'Reunirse con una autoridad es legal. La Ley del Lobby pide que quede registrado con quién se reunió y de qué hablaron.', 'Las autoridades también deben registrar sus viajes y los regalos que reciben. Se pueden revisar en InfoLobby.', 'Puedes pedirle información a un organismo público por Ley de Transparencia. Tiene 20 días hábiles para responder, y puede sumar 10 más.', 'Si un organismo no te responde o te niega información, puedes reclamar ante el Consejo para la Transparencia.',
    'Un buen truco de periodista: anota quién dijo qué y en qué fecha. Muchas historias aparecen solo al ordenarlas en el tiempo.', 'Que Clío no encuentre algo no significa que no exista. Puede estar en papel, en otra palabra o en la memoria de tu barrio.', 'Antes de compartir, abre la fuente. Un minuto de lectura evita repetir un error.'];
  var ventana = null;
  function hallar() {
    var mia = R, Z = R.hz = { estado: 'mirando' }, corta = false, vale = function () { return R === mia && R.hz === Z; }; usarLibre();
    if (ventana) ventana.cerrar(false);
    var v = ventana = LDEspera.abrir({ id: 'clio-hallazgo', tipo: 'buscar', titulo: 'Siguiendo el hilo', demora: 'Puede tardar entre uno y cuatro minutos. Si cancelas, conservas lo encontrado.', pasos: ClioMesa.PASOS.map(function (p) { return p[1]; }), datos: MIENTRAS, cancelar: function () { corta = true; ventana = null; Z.corta && Z.corta(); } });
    pintarHz();
    var fin = function (ok) { if (ventana === v) { v.cerrar(ok); ventana = null; } }, cancelo = new Promise(function (ok) { Z.corta = function () { ok('cancelo'); }; }), parcial = null;
    var trabajo = pedir('prensa').then(function () {
      if (!vale() || corta) return null;
      var r = R.res.prensa || {}, l = (r.items || []).filter(function (x) { return x.fecha; }); if (r.error) throw new Error(r.error);
      if (!l.length) return { vacio: true };
      return ClioMesa.trabajar({ api: api, pregunta: R.q, hipotesis: R.hip, palabras: palabras(), hoy: c.hoy, sigue: function () { return vale() && !corta && /^#rapida\//.test(location.hash); }, aviso: function (p, E) { parcial = E; if (ventana === v) v.pasos(p); },
        noticias: l.map(function (x) { return { titulo: x.titulo, texto: x.extracto || x.resumen || '', medio: x.sub, fecha: x.fecha, url: x.url, orden: x.orden }; }) });
    });
    Promise.race([trabajo, cancelo]).then(function (E) {
      if (!vale()) return fin(false);
      // Al cancelar se muestra lo que ya se había encontrado.
      if (E === 'cancelo') { E = parcial && parcial.eventos.length ? { noticias: parcial.noticias.map(function (n) { return { titulo: n.titulo, medio: n.medio, fecha: n.fecha, url: n.url }; }), eventos: parcial.eventos, caso: parcial.caso, empresas: parcial.empresas, cuenta: [], tratan: [], reu: [], otros: [], h: null, pista: parcial.eventos[parcial.eventos.length - 1].id } : { nada: true }; E.cortado = true; }
      if (!E) { R.hz = null; return fin(false); }
      E.estado = 'listo'; R.hz = E;
      (E.empresas || []).forEach(function (n) { sumarHilo([n], 'empresas', 4); }); if (R.hilo.leidas.indexOf('prensa') < 0) R.hilo.leidas.push('prensa');
      var ac = (E.eventos || []).filter(function (e) { return e.tipo === 'accion' && !e.anio; }).pop(); if (ac && !R.hilo.fecha) R.hilo.fecha = ac.ini;
      guardarR(); fin(!E.cortado); if (enTablero()) pintar();
    }).catch(function (e) { fin(false); if (!vale()) return; R.hz = { estado: 'listo', fallo: LDEspera.texto(e) }; guardarR(); if (enTablero()) pintar(); });
  }
  function pintarHz() { var s = document.getElementById('crHz'); if (s && R.hz) s.innerHTML = htmlHz(); }
  function ev(id) { return (R.hz.eventos || []).filter(function (e) { return e.id === id; })[0]; }
  function cuandoFue(e) { return e.anio ? '<span data-no-i18n>' + e.ini.slice(0, 4) + '</span>' : (e.publicada ? '<span>Publicado el</span> ' : '') + (e.mes ? '<span data-no-i18n>' + e.ini.slice(5, 7) + '/' + e.ini.slice(0, 4) + '</span>' : c.fecha(e.ini)); }
  function punto(e) { var n = R.hz.noticias[e.n]; return { f: e.ini, h: '<li class="ct-pt ct-pt--prensa"><div class="ct-pt-m"><span class="ct-tipo">' + cuandoFue(e) + '</span></div><p data-no-i18n lang="es">«' + esc(e.cita) + '»</p><a href="' + esc(n.url) + '" target="_blank" rel="noopener" data-no-i18n>' + esc(n.medio) + ' ↗</a></li>' }; }
  function reunion(x) { return { f: x.fecha, h: '<li class="ct-pt ct-pt--lobby"><div class="ct-pt-m"><span class="ct-tipo">' + c.fecha(x.fecha) + '</span> <span>Reunión de lobby</span></div><p data-no-i18n lang="es">' + esc(x.e) + ' · ' + esc(X.corta(x.con, 160)) + (x.materia ? '. «' + esc(X.corta(x.materia, 180)) + '»' : '') + '</p><a href="https://www.infolobby.cl/Ficha/Audiencia/' + esc(x.id) + '" target="_blank" rel="noopener">InfoLobby ↗</a></li>' }; }
  // Las reuniones que hubo entre el aviso y la acción van en su lugar de la línea.
  function linea(ids, reus, entre) {
    var l = (entre ? [{ f: entre.hasta + '-', h: '<li class="ct-pt ct-pt--lobby"><div class="ct-pt-m"><span class="ct-tipo">Entre medio</span></div><p><span data-no-i18n>' + esc(entre.empresa) + '</span>. <span>Reuniones de lobby con autoridades:</span> <b data-no-i18n>' + (entre.mas ? '+' : '') + entre.n + '</b></p><a href="https://www.infolobby.cl/" target="_blank" rel="noopener">InfoLobby ↗</a></li>' }] : []).concat(ids.map(ev).filter(Boolean).map(punto)).concat((R.hz.reu || []).filter(function (x) { return reus.indexOf(x.id) >= 0; }).map(reunion)); l.sort(function (a, b) { return a.f.slice(0, 10).localeCompare(b.f.slice(0, 10)) || b.f.length - a.f.length; });
    return l.length ? '<ul class="ct-tiempo">' + l.map(function (x) { return x.h; }).join('') + '</ul>' : '';
  }
  function num(n) { return '<b data-no-i18n>' + n + '</b>'; }
  // El camino, paso a paso: lo que hizo Clío, con sus cuentas.
  function camino() {
    var Z = R.hz, l = [], t = (Z.cuenta || []).filter(function (x) { return x.n; });
    if (Z.noticias && Z.noticias.length) l.push('<span>Leí las noticias de tu tema:</span> ' + num(Z.noticias.length));
    if (Z.caso) l.push('<span>Varias hablaban de un mismo caso:</span> <b data-no-i18n>' + esc(Z.caso) + '</b>');
    if ((Z.eventos || []).length) l.push('<span>Saqué los hechos con su fecha:</span> ' + num(Z.eventos.length));
    if (Z.antes) l.push('<span>Busqué si venía de antes. Hechos anteriores:</span> ' + num(Z.antes));
    if (Z.empresas && Z.empresas.length) l.push('<span>Ahí aparecía este nombre:</span> <b data-no-i18n>' + Z.empresas.map(esc).join(', ') + '</b>');
    t.forEach(function (x) { l.push('<span>Lo busqué en el registro de lobby. Reuniones de</span> <span data-no-i18n>' + esc(x.e) + ': <b>' + (x.mas ? '+' : '') + x.n + '</b> (' + c.fecha(x.desde) + ' – ' + c.fecha(x.hasta) + ')</span>'); });
    if (Z.miradas) l.push('<span>Leí el motivo de las más cercanas al caso:</span> ' + num(Z.miradas) + '. <span>Tratan de este tema:</span> ' + num((Z.tratan || []).length));
    if (Z.empresas && Z.empresas.length && !t.length && !Z.cortado) l.push(Z.sinLobby ? 'El registro de lobby no respondió.' : 'Lo busqué en el registro de lobby y no aparece.');
    return l.length ? '<ol class="cr-camino-l">' + l.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>' : '';
  }
  function htmlHz() {
    var Z = R.hz, k = '<p class="ci-k">Lo que aparece al juntar las fuentes</p>', h = Z && Z.h; if (!Z) return '';
    if (Z.estado !== 'listo') return k + '<p>Clío está trabajando…</p>';
    if (Z.nada) return k + '<h2>Detuviste la investigación</h2><p>Todavía no había nada que mostrar.</p><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-cr-a="hallar">Empezar de nuevo</button></div>';
    if (Z.fallo) return k + '<div class="ca-note ca-note--warn"><p>' + esc(Z.fallo) + '</p></div><div class="ca-actions"><button class="clio-btn" type="button" data-cr-a="hallar">Volver a intentar</button></div>' + camino();
    if (Z.vacio) return k + '<h2>No encontré noticias con fecha sobre esto</h2><p>Eso no prueba que no pase. Puede ser algo de tu barrio o de tu comuna que la prensa no ha contado. Cambia las palabras o ponla a prueba más abajo.</p>';
    var s;
    if (h) {
      s = k + '<h2 class="cr-hz" data-no-i18n tabindex="-1">' + esc(h.titular) + '</h2>' + (h.importa ? '<p data-no-i18n>' + esc(h.importa) + '</p>' : '') + linea(h.eventos, h.reuniones, h.entre) +
        '<details class="cr-ajustes"><summary>Cómo lo calculé</summary><p data-no-i18n lang="es">' + esc(h.texto) + '</p></details>' +
        '<p class="ca-help">' + (h.reuniones.length || h.entre ? '<span>Reunirse con una autoridad es legal.</span> ' : '') + '<span>Que dos cosas pasen cerca no prueba que una causó la otra.</span></p>' +
        '<blockquote class="cr-tutor"><p data-no-i18n>' + esc(h.pregunta) + '</p></blockquote>';
    } else if (Z.cortado) {
      s = k + '<h2>Detuviste la investigación</h2><p>Esto es lo que ya había encontrado. Todavía no lo comparé ni lo comprobé.</p>' + linea(Z.eventos.map(function (e) { return e.id; }), []) + '<div class="ca-actions"><button class="clio-btn" type="button" data-cr-a="hallar">Empezar de nuevo</button></div>';
    } else {
      s = k + '<h2>No encontré un cruce que valga la pena</h2><p><span>Prefiero decírtelo antes que forzar uno.</span>' + (Z.pista ? ' <span>Esta es la mejor pista que vi:</span>' : '') + '</p>' + (Z.pista ? linea([Z.pista], []) : '');
    }
    var sg = enfoque(SIGUE[h ? h.tipo : 'demora']); if (!R.enf[sg.id]) s += '<div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-cr-enf="' + sg.id + '"><span class="cr-sig"><span>Seguir el hilo:</span> <span>' + sg.nombre + '</span></span></button></div>';
    s += '<h3>El hilo que seguí</h3>' + camino();
    if ((Z.otros || []).length) s += '<h3>También apareció esto</h3><ul class="cr-co">' + Z.otros.map(function (o) { return '<li><p data-no-i18n lang="es">' + esc(o.corto) + '</p><p class="cr-det" data-no-i18n lang="es">' + esc(o.texto) + '</p><p class="cr-enl">' + enlacesHz(o).map(function (x) { return '<a href="' + esc(x.u) + '" target="_blank" rel="noopener" data-no-i18n>' + esc(x.f) + ' ↗</a>'; }).join(' ') + '</p></li>'; }).join('') + '</ul>';
    if ((Z.eventos || []).length > 1 && !Z.cortado) s += '<details class="cr-ajustes"><summary>Ver la línea de tiempo completa</summary>' + linea(Z.eventos.map(function (e) { return e.id; }), (Z.reu || []).map(function (x) { return x.id; })) + '</details>';
    return s + '<details class="cr-ajustes" data-cr-det="leidas"' + (R.leidas ? ' open' : '') + '><summary>Las noticias que leí</summary><ul class="ct-hechos">' + Z.noticias.map(function (n) { return '<li><span class="ca-date">' + c.fecha(n.fecha) + '</span> <a href="' + esc(n.url) + '" target="_blank" rel="noopener" data-no-i18n lang="es">' + esc(n.titulo) + ' · ' + esc(n.medio) + ' ↗</a></li>'; }).join('') + '</ul></details>';
  }
  function enlacesHz(o) { var v = {}; return o.eventos.map(ev).filter(Boolean).map(function (e) { var n = R.hz.noticias[e.n]; return { u: n.url, f: n.medio }; }).concat(o.reuniones.map(function (i) { return { u: 'https://www.infolobby.cl/Ficha/Audiencia/' + i, f: 'InfoLobby' }; })).filter(function (x) { return !v[x.u] && (v[x.u] = 1); }); }

  /* ---------- 5. El tablero ---------- */
  function ver(q) {
    q = limpia(q);
    if (!LDModulos.activo('clio-rapida')) return c.go(q ? '#tema/' + encodeURIComponent(q) : '#');
    if (q.length < 5) return elegir();
    if (!traer(q) || !R.hip) return location.replace('#caminos/' + encodeURIComponent(q));
    pintar(); if (!R.hz) hallar();
  }
  function pintar() {
    if (R.vista === 'resultado' && hallazgos().length) return resultado();
    var l = todas(), de = function (s) { return l.filter(function (x) { return x.s === s; }).length; }, n = R.orden.length;
    var tablon = R.abierto && R.enf[R.abierto] ? '<section class="ct-p cr-enf" id="crEnf" aria-live="polite">' + htmlEnfoque(R.abierto) + '</section>' : '';
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#caminos/' + encodeURIComponent(R.q) + '">← Cambiar la hipótesis</a><h1 class="cr-q" data-no-i18n>' + esc(R.q) + '</h1>' +
      '<section class="ci-banda" aria-label="Tu hipótesis"><p class="ci-k">Tu hipótesis, todavía no probada</p><p class="ci-h" data-no-i18n>' + esc(R.hip) + '</p>' +
      (n ? '<p class="cr-saldo"><span class="cr-s cr-s--favor">A favor: ' + de('favor') + '</span> <span class="cr-s cr-s--contra">En contra: ' + de('contra') + '</span>' + ((R.comp || []).length ? ' <span class="ca-muted">Comprobaciones hechas: ' + R.comp.filter(function (x) { return R.orden.indexOf(x.id) >= 0; }).length + ' de ' + R.comp.length + '</span>' : '') + '</p>' : '') + '</section>' +
      '<section class="ct-p cr-enf" id="crHz" aria-live="polite">' + htmlHz() + '</section>' + tablon +
      '<details class="cr-ajustes cr-mas" data-cr-det="plan"' + (R.plan ? ' open' : '') + '><summary>Seguir investigando tu hipótesis</summary><section id="crPlan">' + htmlPlan() + '</section></details>' +
      (n || R.hz && R.hz.h ? '<section class="ct-p" id="crFin"><h2>¿Cómo ves ahora tu hipótesis?</h2><div class="ca-ex" role="group" aria-label="Tu decisión">' + [['sostiene', 'Se sostiene'], ['cae', 'No se sostiene'], ['falta', 'Todavía no lo sé']].map(function (o) { return '<button class="ca-chip" type="button" data-cr-dec="' + o[0] + '" aria-pressed="' + (R.decision === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>' +
        '<div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-cr-a="armar"' + (hallazgos().length ? '' : ' disabled') + '>Armar mi resultado para compartir</button></div></section>' : '') + '</div>';
  }
  /* Lo que tendría que pasar para que la hipótesis sea cierta. Los seis enfoques quedan para quien quiera mirar más. */
  var VEREDICTO = { cumple: 'Se cumple', no_cumple: 'No se cumple', cumple_una: 'Parece que sí, pero lo dice un solo tipo de fuente', no_cumple_una: 'Parece que no, pero lo dice un solo tipo de fuente', dividido: 'Hay datos en los dos sentidos', sin_info: 'No encontré información pública que lo responda' };
  // Si se quitó un dato, el veredicto se recalcula con lo que queda.
  function veredicto(E) {
    var l = vivas(E), le = lectura(l), t = {}; if (E.veredicto && l.length === E.concl.length) return E.veredicto;
    l.forEach(function (x) { if (x.s !== 'contexto') x.k.forEach(function (k) { t[TIPO[clase(k.split(':')[0])]] = 1; }); });
    return le === 'no_alcanza' ? 'sin_info' : le === 'mixto' ? 'dividido' : (le === 'apoya' ? 'cumple' : 'no_cumple') + (Object.keys(t).length < 2 ? '_una' : '');
  }
  function boton(e) {
    var E = R.enf[e.id], ya = E && E.estado === 'listo';
    return '<button class="clio-btn' + (ya ? ' cr-ya' : '') + '" type="button" data-cr-enf="' + e.id + '"' + (E && !ya ? ' disabled' : '') + (R.abierto === e.id ? ' aria-current="true"' : '') + '><span>' + (e.comp ? '<b data-no-i18n>' + esc(e.nombre) + '</b>' : '<b>' + e.nombre + '</b> <span class="cr-frase">' + e.frase + '</span>') +
      (ya ? '<span class="cr-rev">' + (!e.comp ? 'Revisado' : E.fallo ? 'Sin conclusión' : VEREDICTO[veredicto(E)]) + '</span>' : '') + '</span></button>';
  }
  function htmlPlan() {
    if (!R.comp) return LDEspera.html('examinar', 'Pensando cómo ponerla a prueba…', 'Clío busca qué tendría que haber pasado para que sea cierta.');
    var l = R.comp, falta = l.some(function (x) { return !R.enf[x.id]; });
    return (l.length ? '<h2>Si tu hipótesis es cierta, esto tendría que haber pasado</h2><p class="ca-help">Toca una. Clío sigue el hilo en las noticias y en los registros públicos, y te dice si pasó.</p><div class="cr-temas cr-comp">' + l.map(function (x) { return boton(enfoque(x.id)); }).join('') + '</div>' : '') +
      '<details class="cr-ajustes" data-cr-det="mas"' + (R.mas || !falta ? ' open' : '') + '><summary>Mirar tu hipótesis desde otro lado</summary><div class="cr-temas cr-an">' + X.ENFOQUES.map(boton).join('') + '</div></details>';
  }
  function planear() {
    var mia = R, hip = R.hip; if (R.comp || planeando === hip) return; planeando = hip;
    api('/rapida/plan', { method: 'POST', body: { pregunta: R.q, hipotesis: R.hip, frases: palabras() } }).then(function (r) { return r.comprobaciones; }, function () { return []; }).then(function (l) {
      if (planeando === hip) planeando = null; if (R !== mia || R.hip !== hip) return;
      R.comp = l; guardarR(); var s = document.getElementById('crPlan'); if (s) s.innerHTML = htmlPlan();
    });
  }
  var ESTADO = { listo: 'lista', error: 'no respondió', espera: 'consultando…' };
  function htmlFuentes(id) {
    var v = {}, l = []; todasDe(id).forEach(function (f) { var n = /^h/.test(f) ? f : clase(f); if (v[n]) v[n].push(f); else { v[n] = [f]; l.push(n); } });
    return htmlHilo(id) + '<ul class="cr-fu">' + l.map(function (n) {
      var rs = v[n].map(function (f) { return R.res[f]; }), e = rs.some(function (r) { return !r; }) ? 'espera' : rs.every(function (r) { return r.error; }) ? 'error' : 'listo', t = rs.reduce(function (a, r) { return a + (r && r.items ? r.items.filter(function (x) { return !x.cuenta; }).length : 0); }, 0);
      return '<li class="cr-fu--' + e + '"><span>' + NOMBRES[clase(n)] + '</span>' + (/^h/.test(n) ? ' · <span data-no-i18n>' + esc((/^hy/.test(n) ? R.hilo.leyes : R.hilo.empresas)[+n.slice(2)]) + '</span>' : '') + ': ' + (e === 'listo' ? '<b data-no-i18n>' + t + '</b>' : '<span>' + ESTADO[e] + '</span>') + '</li>';
    }).join('') + '</ul>';
  }
  function htmlHilo(id) {
    var H = R.hilo, E = R.enf[id], l = H.empresas.concat(H.leyes); if (!E || !E.hilo) return '';
    if (!l.length) return '<p class="cr-hilo">Las noticias no nombran empresas ni leyes que seguir.</p>';
    return '<p class="cr-hilo"><b>El hilo que seguí:</b> <span data-no-i18n>' + l.map(esc).join(' · ') + (H.fecha ? ' · ' + (H.hecho ? esc(H.hecho) + ', ' : '') + c.fecha(H.fecha) : '') + '</span></p>';
  }
  function pintarEstado() {
    var s = document.getElementById('crEspera'), E = R && R.enf[R.abierto]; if (!s || !E || E.estado === 'listo') return;
    document.getElementById('crFu').innerHTML = htmlFuentes(R.abierto);
    if (E.estado === 'hilo' && !s.getAttribute('data-hilo')) { s.setAttribute('data-hilo', '1'); s.innerHTML = LDEspera.html('buscar', 'Siguiendo el hilo…', 'Busco en los registros públicos los nombres que aparecen en las noticias.'); }
    if (E.estado === 'pensando' && !s.getAttribute('data-ia')) { s.setAttribute('data-ia', '1'); s.innerHTML = LDEspera.html('comparar', 'Relacionando lo que dicen las fuentes…', 'Clío comprueba que cada conclusión cite sus datos.'); }
  }
  var LECTURA = { apoya: 'Lo encontrado va a favor de tu hipótesis, pero no la prueba.', debilita: 'Lo encontrado va en contra de tu hipótesis.', mixto: 'Hay datos a favor y en contra.', no_alcanza: 'Lo encontrado ayuda a entender el tema, pero no inclina la balanza.' };
  function enlaces(ks) { var v = {}; return ks.map(function (k) { var x = dato(k); if (!x || v[x.url]) return ''; v[x.url] = 1; return '<a href="' + esc(x.url) + '" target="_blank" rel="noopener" data-no-i18n>' + esc(clase(k.split(':')[0]) === 'prensa' ? x.sub : x.nota.fuente) + ' ↗</a>'; }).join(' '); }
  function etiqueta(s) { return s === 'favor' || s === 'contra' ? '<span class="cr-s cr-s--' + s + '">' + X.SENTIDO[s] + '</span> ' : ''; }
  function siguiente(E) { var k = (R.comp || []).filter(function (x) { return !R.enf[x.id]; })[0]; if (k) return enfoque(k.id); var q = X.ENFOQUES.filter(function (e) { return !R.enf[e.id]; }); return q.filter(function (e) { return e.id === E.siguiente; })[0] || q[0]; }
  function htmlEnfoque(id) {
    var e = enfoque(id), E = R.enf[id], h = e.comp ? '<p class="ci-k">¿Pasó esto?</p><h2 tabindex="-1" data-no-i18n>' + esc(e.nombre) + '</h2>' : '<h2 tabindex="-1">' + e.nombre + '</h2>';
    if (E.estado !== 'listo') return h + '<div id="crEspera">' + LDEspera.html('buscar', 'Consultando las fuentes…', 'Unas responden antes que otras. No espero a la más lenta.') + '</div><div id="crFu">' + htmlFuentes(id) + '</div>';
    var l = vivas(E), sig = siguiente(E), co;
    if (E.vacio) h += '<p>Las fuentes no trajeron datos con esas palabras. Eso no prueba que no exista: prueba con otras palabras o con otro enfoque.</p>';
    else if (E.fallo) {
      co = cruces(id);
      h += '<div class="ca-note ca-note--warn"><p>' + esc(E.fallo) + '</p><p>Esto es lo que encontraron las fuentes, sin conclusiones.</p></div><div class="ca-actions"><button class="clio-btn" type="button" data-cr-otra="' + id + '">Volver a intentar</button></div>' +
        (co.length ? '<ul class="cr-co">' + co.map(function (o) { return '<li><p data-no-i18n lang="es">' + esc(o.t) + '</p></li>'; }).join('') + '</ul>' : '');
    } else if (!E.usa.length) h += '<p>Revisé lo que trajeron las fuentes y nada trata de verdad de tu pregunta. Eso también es un resultado: no hay información pública a mano, o está con otras palabras.</p>';
    else {
      h += l.length ? '<p class="cr-lec">' + (e.comp ? VEREDICTO[veredicto(E)] : LECTURA[l.length === E.concl.length ? E.lectura : lectura(l)]) + '</p><ul class="cr-co">' + l.map(function (x) { return '<li><p>' + (x.r ? '<span class="cr-s cr-s--regla">Coincidencia</span> ' : etiqueta(x.s)) + '<span data-no-i18n>' + esc(x.t) + '</span></p><p class="cr-enl">' + enlaces(x.k) + '</p></li>'; }).join('') + '</ul>'
        : (e.comp ? '<p class="cr-lec">' + VEREDICTO.sin_info + '</p>' : '') + '<p>Encontré datos sobre tu tema, pero no alcanzan para sacar una conclusión con respaldo. Míralos abajo.</p>';
      if (l.some(function (x) { return x.r; })) h += '<p class="ca-help">Una coincidencia dice que dos registros hablan de lo mismo por esos días. No prueba que una cosa haya causado la otra.</p>';
      if (l.length && !E.cruce) h += '<p class="ca-help">No encontré una relación entre fuentes de distinto tipo. Tenlo en cuenta al decidir.</p>';
    }
    if (!E.vacio && !E.fallo) h += htmlHilo(id);
    if (E.falta) h += '<p class="ca-help"><b>Lo que falta saber:</b> <span data-no-i18n>' + esc(E.falta) + '</span></p>';
    h += '<blockquote class="cr-tutor">' + (E.pregunta ? '<p data-no-i18n>' + esc(E.pregunta) + '</p>' : '<p>' + (e.tutor || 'Con lo que viste, ¿estás más seguro o menos seguro que antes?') + '</p>') + '</blockquote>';
    if (sig) h += '<div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-cr-enf="' + sig.id + '"><span class="cr-sig"><span>Seguir con:</span> ' + (sig.comp ? '<span data-no-i18n>' + esc(sig.nombre) : '<span>' + sig.nombre) + '</span></span></button></div>';
    return h + htmlDatos(id, E);
  }
  function lectura(l) { var f = l.some(function (x) { return x.s === 'favor'; }), k = l.some(function (x) { return x.s === 'contra'; }); return f && k ? 'mixto' : f ? 'apoya' : k ? 'debilita' : 'no_alcanza'; }
  function fila(k, id) {
    var x = dato(k), n = 'cr-' + id + '-' + k.replace(':', '-');
    return '<div class="ca-row cr-row"><input type="checkbox" id="' + n + '" data-cr="' + k + '"' + (R.marcas[k] ? ' checked' : '') + (R.guardada ? ' disabled' : '') + '><div class="ca-row-main"><div class="ca-date">' + (x.fecha ? c.fecha(x.fecha) : 'sin fecha') + ' · <span>' + NOMBRES[clase(k.split(':')[0])] + '</span></div>' +
      '<label for="' + n + '" data-no-i18n lang="es">' + esc(x.titulo) + '</label>' + (x.sub ? '<p data-no-i18n lang="es">' + esc(x.sub) + '</p>' : '') + (x.resumen ? '<p data-no-i18n lang="es">' + esc(X.corta(x.resumen, 260)) + '</p>' : '') + '<p><a href="' + esc(x.url) + '" target="_blank" rel="noopener">Abrir la fuente ↗</a></p></div></div>';
  }
  function htmlDatos(id, E) {
    var otros = (E.claves || []).filter(function (k) { return E.usa.indexOf(k) < 0; }), av = [];
    todasDe(id).forEach(function (f) { ((R.res[f] || {}).avisos || []).forEach(function (a) { if (av.indexOf(a) < 0) av.push(a); }); });
    return '<details class="cr-ajustes" data-cr-det="datos"' + (R.det ? ' open' : '') + '><summary>Ver los datos y las fuentes</summary>' + htmlFuentes(id).replace(/^<p class="cr-hilo">.*?<\/p>/, '') + (av.length ? '<ul class="cr-av">' + av.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>' : '') +
      (E.usa.length ? '<p class="ca-help">Abre cada fuente antes de compartir. Si un dato no corresponde, quítale la marca: se van también las conclusiones que lo usan.</p>' + E.usa.map(function (k) { return fila(k, id); }).join('') : '') +
      (otros.length ? '<details class="cr-ajustes"><summary>Lo que dejé fuera porque no trata claramente del tema</summary><ul class="ct-hechos">' + otros.map(function (k) { var x = dato(k); return '<li><a href="' + esc(x.url) + '" target="_blank" rel="noopener" data-no-i18n lang="es">' + esc(x.titulo) + ' ↗</a></li>'; }).join('') + '</ul></details>' : '') + '</details>';
  }

  /* ---------- 6. El resultado ---------- */
  function urls(ks) { return ks.map(dato).filter(Boolean).map(function (x) { return x.url; }).filter(function (u, k, l) { return l.indexOf(u) === k; }); }
  // Con conclusiones van las conclusiones; si la IA no respondió, los datos que nombran el tema.
  function hallazgos() {
    var l = todas(), orden = { favor: 0, contra: 0, contexto: 1 }, z = R.hz && R.hz.h, e = z ? enlacesHz(z) : [], ha = z ? [{ t: z.titular.replace(/[.\s]*$/, '. ') + X.corta(z.texto, 520), s: 'contexto', u: e.map(function (x) { return x.u; }), f: e.map(function (x) { return x.f; }).filter(function (f, k, a) { return a.indexOf(f) === k; }).join(', ') }] : [];
    if (l.length) return ha.concat(l.map(function (x) { return { t: (x.r ? 'Coincidencia: ' : '') + x.t, s: x.s, u: urls(x.k), f: x.k.map(function (k) { return clase(k.split(':')[0]) === 'prensa' ? dato(k).sub : dato(k).nota.fuente; }).filter(function (f, k, a) { return a.indexOf(f) === k; }).join(', ') }; }).sort(function (a, b) { return orden[a.s] - orden[b.s]; }));
    if (ha.length) return ha;
    return usados().slice(0, 8).map(function (k) { var x = dato(k), h = paraIA(k.split(':')[0], x), t = clase(k.split(':')[0]) === 'prensa' ? x.nota.texto : h.texto; return { t: (x.fecha && t.indexOf(c.fechaEs(x.fecha)) < 0 ? c.fechaEs(x.fecha) + ': ' : '') + X.corta(t, 420), s: 'contexto', u: [x.url], f: h.fuente }; });
  }
  function datos() {
    var f = R.orden.map(function (id) { return R.enf[id].falta; }).filter(Boolean).filter(function (x, k, l) { return l.indexOf(x) === k; }).slice(-2);
    return { tema: R.q, hip: R.hip, decision: R.decision, ia: !!todas().length || !!(R.hz && R.hz.h && R.hz.h.ia), comp: (R.comp || []).filter(function (x) { var E = R.enf[x.id]; return E && E.estado === 'listo' && !E.fallo; }).map(function (x) { return { t: x.texto, v: VEREDICTO[veredicto(R.enf[x.id])] }; }), hallazgos: hallazgos(), falta: f.concat(X.FALTA) };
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
      : c.token() ? '<button class="clio-btn" type="button" data-cr-a="guardar"' + (usados().length ? '' : ' disabled') + '>Seguir investigando con estos datos</button>' + (usados().length ? '' : '<p class="ca-help">Para guardarla, vuelve y pon a prueba tu hipótesis al menos una vez.</p>')
      : '<button class="clio-btn" type="button" data-act="login">Iniciar sesión para guardar</button>';
  }
  // Pasa todo a la investigación completa: una pregunta por enfoque, la hipótesis, y cada hecho a favor o en contra.
  function guardarTodo(bt) {
    var mia = R, m = document.getElementById('crMsg'), creada, GUIA = { disc: 'leyes', votos: 'leyes', plazos: 'leyes' }, sello = Date.now().toString(36);
    var postura = {}, dueno = {}; R.orden.forEach(function (id, n) { vivas(R.enf[id]).forEach(function (x) { x.k.forEach(function (k) { if (x.s !== 'contexto') postura[k] = postura[k] && postura[k] !== x.s ? 'mixta' : x.s; }); }); R.enf[id].usa.forEach(function (k) { if (dueno[k] === undefined) dueno[k] = n; }); });
    bt.disabled = true; m.textContent = 'Guardando…';
    // Si el segundo paso falló antes, se completa la misma investigación en vez de crear otra.
    (R.creada ? Promise.resolve(R.creada) : api('/investigaciones', { method: 'POST', body: { hipotesis: R.hip, guia: { inquietud: R.q, terminos: palabras(), preguntas: R.orden.map(function (id, n) { var e = enfoque(id); return { id: 'q' + (n + 1), texto: e.comp ? e.nombre : e.nombre + ': ' + e.frase, fuentes: fuentesDe(id).map(function (f) { f = clase(f); return GUIA[f] || f; }).filter(function (f, k, l) { return l.indexOf(f) === k; }) }; }) } } })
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
  root.addEventListener('toggle', function (ev) { var d = R && ev.target.getAttribute && ev.target.getAttribute('data-cr-det'); if (d) R[{ mas: 'mas', plan: 'plan', leidas: 'leidas' }[d] || 'det'] = ev.target.open; if (d === 'plan' && ev.target.open) planear(); }, true);
  root.addEventListener('click', function (ev) {
    var t = ev.target.closest('button'); if (!t) return;
    if (t.hasAttribute('data-cr-tema')) return c.go('#caminos/' + encodeURIComponent(T(TEMAS[+t.getAttribute('data-cr-tema')][0])));
    if (!R) return;
    if (t.hasAttribute('data-cr-hip')) return conHipotesis(R.hips[+t.getAttribute('data-cr-hip')]);
    if (t.hasAttribute('data-cr-enf')) { var id = t.getAttribute('data-cr-enf'), E = R.enf[id]; if (!E) return mirar(id); R.abierto = id; guardarR(); pintar(); return alEnfoque(); }
    if (t.hasAttribute('data-cr-otra')) return mirar(t.getAttribute('data-cr-otra'));
    if (t.hasAttribute('data-cr-dec')) { R.decision = t.getAttribute('data-cr-dec'); guardarR(); return sinMover(pintar, '[data-cr-dec="' + R.decision + '"]'); }
    var a = t.getAttribute('data-cr-a'), m = document.getElementById('crTxtM'), tx = document.getElementById('crTxt');
    if (a === 'hallar') { if ((R.res.prensa || {}).error) delete R.res.prensa; return hallar(); }
    if (a === 'armar' || a === 'volver') { R.vista = a === 'armar' ? 'resultado' : ''; guardarR(); pintar(); return window.scrollTo(0, 0); }
    if (t.hasAttribute('data-cr-formato')) { R.formato = t.getAttribute('data-cr-formato'); guardarR(); return sinMover(resultado, '[data-cr-formato="' + R.formato + '"]'); }
    if (a === 'copiar') { return void navigator.clipboard.writeText(tx.value).then(function () { m.textContent = 'Texto copiado.'; }, function () { tx.select(); m.textContent = 'No se pudo copiar. El texto quedó seleccionado: cópialo con el teclado.'; }); }
    if (a === 'compartir') { return void navigator.share({ title: R.q, text: tx.value }).catch(function () {}); }
    if (a === 'guardar') guardarTodo(t);
  });
  return { ver: ver, caminos: caminos, opiniones: opiniones };
};

/* =========================================================
   Clío · Piloto automático (función «clio-rapida», nace apagada)
     #rapida          elegir un tema preparado o escribir otro
     #caminos/<tema>  elegir entre cinco análisis rápidos y la investigación completa: ese clic ya busca
     #rapida/<tema>   Clío cruza las fuentes del análisis, la persona corrige y arma un resultado para compartir
     #opiniones       respuestas de quienes la usaron, solo para el equipo de revisión
   No usa IA, no guarda ni publica nada sola. Las reuniones de lobby nunca se marcan solas: nombran a personas. Coincidir en dos fuentes no prueba nada: solo dice que es el mismo proyecto.
   clio-app.js la crea con sus utilidades: ClioRapida(c).
   ========================================================= */
window.ClioRapida = function (c) {
  'use strict';
  var esc = c.esc, api = c.api, root = c.root, R = null, TEMA = '', VISTOS = 5, X = window.LDCruces;
  var FUENTES = [['prensa', 'Prensa chilena'], ['leyes', 'Proyectos de ley'], ['lobby', 'Reuniones de lobby'], ['disc', 'Discusiones del Congreso'], ['votos', 'Votaciones del Senado'], ['plazos', 'Plazos de cada proyecto'], ['snifa', 'Sanciones ambientales']], NOMBRES = {};
  FUENTES.forEach(function (f) { NOMBRES[f[0]] = f[1]; });
  function analisis(id) { return X.ANALISIS.filter(function (a) { return a.id === id; })[0]; }
  function disponibles() { return X.ANALISIS.filter(function (a) { return !a.modulo || LDModulos.activo(a.modulo); }); }
  function usadas() { var u = analisis(R.analisis).fuentes; return FUENTES.filter(function (f) { return u.indexOf(f[0]) >= 0; }); }
  function cruce() { return X.cruzar(R.analisis, R.res, marcados(), NOMBRES, c.fechaEs); }
  // Temas preparados: nombre a la vista y palabras que dan resultados precisos.
  var TEMAS = [['Agua y sequía', 'derechos de agua, derecho al agua, sequía, escasez hídrica'], ['Listas de espera en salud', 'listas de espera salud, listas de espera hospital, listas de espera pacientes'], ['Basura y contaminación', 'reciclaje, residuos, basura'],
    ['Vivienda y campamentos', 'viviendas sociales, campamentos, déficit habitacional'], ['Crimen organizado', 'crimen organizado'], ['Pensiones', 'reforma de pensiones, sistema de pensiones, fondos de pensiones, pensión garantizada']];
  var plano = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  var LIMITE = { plazos: 'Las fechas vienen de la Cámara y de la Biblioteca del Congreso. Puede faltar algún trámite.', votos: 'La BCN no publica todas las votaciones del Senado, y las más recientes pueden faltar.', disc: 'Que se haya mencionado al tratar un proyecto no significa que el proyecto trate de eso.' };

  function guardarR() { try { sessionStorage.setItem('clio-rapida', JSON.stringify(R)); } catch (e) {} }
  function palabras() { return (R.palabras + ',' + R.foco).split(/[,;]/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 5); }
  // En las discusiones, una palabra suelta y común («espera») agota el tiempo de la BCN: las palabras sueltas se buscan juntas.
  function temaDisc() { var l = R.palabras.split(/[,;]/).map(function (x) { return x.trim(); }).filter(Boolean); return l.some(function (x) { return /\s/.test(x); }) ? palabras().join(', ') : l.slice(0, 3).join(' '); }
  function marcados() { return Object.keys(R.marcas).filter(function (k) { return R.marcas[k]; }).map(function (k) { var p = k.split(':'); return R.res[p[0]].items[+p[1]]; }); }

  function ver(tema) {
    tema = String(tema || '').replace(/\s+/g, ' ').trim().slice(0, 400);
    if (!LDModulos.activo('clio-rapida')) return c.go(tema ? '#tema/' + encodeURIComponent(tema) : '#');
    if (tema.length < 5) return elegir();
    if (R && !analisis(R.analisis)) R = null;
    if (!R || R.tema !== tema) {
      try { R = JSON.parse(sessionStorage.getItem('clio-rapida')); } catch (e) { R = null; }
      if (!R || R.tema !== tema || !analisis(R.analisis)) { R = null; return caminos(tema); }
      // Una búsqueda que quedó a medias al recargar no se retoma sola.
      Object.keys(R.res).forEach(function (f) { if (R.res[f].buscando) delete R.res[f]; });
    }
    pintar();
  }

  function nueva(tema, pal, an) { return { tema: tema, analisis: an, palabras: pal || c.claves(tema).join(', '), foco: '', meses: '240', res: {}, marcas: {}, guardada: null, opino: false, vista: '', formato: 'breve' }; }
  function elegir() {
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Resultado rápido</h1><p class="ca-lead">Elige un tema o escribe el tuyo. Después eliges qué análisis quieres.</p>' +
      '<div class="cr-temas">' + TEMAS.map(function (t, k) { return '<button class="clio-btn" type="button" data-cr-tema="' + k + '">' + t[0] + '</button>'; }).join('') + '</div>' +
      '<form id="crOtro"><label class="ca-lab" for="crTema">Otro tema</label><input type="text" id="crTema" minlength="5" maxlength="200" required><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="submit">Continuar</button></div></form></div>';
  }
  function botones(l) { return '<div class="cr-temas cr-an">' + l.map(function (a) { return '<button class="clio-btn" type="button" data-cr-an="' + a.id + '"><span><b>' + a.nombre + '</b> <span class="cr-frase">' + a.frase + '</span></span></button>'; }).join('') + '</div>'; }
  // Dos caminos antes de las preguntas. Con el camino rápido apagado se pasa directo a ellas.
  function caminos(tema) {
    tema = String(tema || '').replace(/\s+/g, ' ').trim().slice(0, 400);
    if (tema.length < 5) return c.go('#');
    if (!LDModulos.activo('clio-rapida') || c.pais.actual() !== LDPaises.BASE) return location.replace('#tema/' + encodeURIComponent(tema));
    TEMA = tema;
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>¿Cómo quieres investigarlo?</h1><div class="ca-read-q" data-no-i18n>' + esc(tema) + '</div>' +
      '<section class="cr-camino"><h2>Un resultado rápido</h2><p>En unos cinco minutos tienes un texto y una imagen para compartir. Elige qué quieres saber:</p>' + botones(disponibles()) + '</section>' +
      '<section class="cr-camino"><h2>Una investigación completa</h2><p>Con preguntas, tus propias fuentes y un cuaderno. Reserva una hora o más; puedes hacerla por partes.</p><a class="clio-btn" href="#tema/' + encodeURIComponent(tema) + '">Investigar paso a paso</a></section></div>';
  }
  // El clic en el análisis ya es la búsqueda. Abrir un enlace o recargar no busca: la prensa gasta créditos.
  function partir(tema, an) {
    tema = String(tema || '').replace(/\s+/g, ' ').trim().slice(0, 400); if (tema.length < 5) return c.go('#rapida');
    var listo = TEMAS.filter(function (t) { return t[0] === tema; })[0];
    R = nueva(tema, listo && listo[1], an); if (R.palabras) buscarTodo();
    guardarR(); var h = '#rapida/' + encodeURIComponent(tema);
    if (location.hash === h) pintar(); else c.go(h);
  }
  // Las votaciones y los plazos salen de los proyectos: se piden cuando estos llegan.
  function buscarTodo() { R.res = {}; R.marcas = {}; usadas().forEach(function (f) { if (f[0] !== 'votos' && f[0] !== 'plazos') consultar(f[0]); }); }
  // El texto nombra el tema si trae todas las palabras de una de las frases.
  function calza(t) { t = plano(t); return palabras().some(function (p) { var w = plano(p).split(/\s+/).filter(function (x) { return x.length > 3; }); return w.length && w.every(function (x) { return t.indexOf(x.replace(/(es|s)$/, '')) >= 0; }); }); }
  // En las leyes lo decide el servidor (buscarFrases): el título nombra la frase tal cual, sin sinónimos.
  var esLey = function (x) { return !!x.exacta; };
  // Propuesta inicial, con reglas fijas: leyes, las más nuevas que nombran el tema; noticias, solo si lo nombra el título
  // (una mención de pasada en el resumen proponía notas de otra cosa). La persona la corrige.
  function proponer(f) {
    var tope = { prensa: 3, leyes: 2, votos: 3, plazos: 3, snifa: 2 }[f] || 0;
    // En plazos y votaciones el dato es el plazo o el voto: repetir el proyecto no suma.
    if (f === 'leyes' && /^(tiempo|votos)$/.test(R.analisis)) return;
    var l = (R.res[f].items || []).slice(0, VISTOS).map(function (x, k) { return { x: x, k: k }; }).filter(function (o) { return f === 'votos' || f === 'plazos' || f === 'snifa' || (f === 'leyes' ? esLey(o.x) : o.x.fecha && calza(o.x.titulo)); });
    if (f === 'leyes') l.sort(function (a, b) { return String(b.x.fecha || '').localeCompare(String(a.x.fecha || '')); });
    l.slice(0, tope).forEach(function (o) { R.marcas[f + ':' + o.k] = true; });
  }
  function votos() {
    var L = R.res.leyes, mia = R;
    if (R.res.votos || analisis(R.analisis).fuentes.indexOf('votos') < 0 || !L || L.buscando) return;
    var leyes = (L.items || []).filter(esLey);
    // El servidor dice cuáles tienen votaciones. Se piden las de la votación más reciente; la segunda, solo si esa falla.
    leyes = leyes.filter(function (x) { return x.votado; }).sort(function (a, b) { return b.votado.localeCompare(a.votado); }).slice(0, 2);
    if (!leyes.length) { R.res.votos = { items: [] }; return pintarFuente('votos'); }
    R.res.votos = { buscando: true }; pintarFuente('votos');
    var probar = function (n) {
      var x = leyes[n];
      return api('/votaciones-senado/' + encodeURIComponent(x.boletin)).then(function (r) {
        if (!r.votaciones.length && leyes[n + 1] && R === mia) return probar(n + 1);
        mia.res.votos = { buscado: x.titulo, cruces: X.votos(r.votaciones, x.titulo, c.fechaEs), items: r.votaciones.slice().reverse().map(function (v) {
          var cuenta = v.si + ' a favor, ' + v.no + ' en contra y ' + v.abst + ' abstenciones', tema = v.tema || x.titulo;
          return { titulo: tema, sub: cuenta, fecha: v.fecha, url: r.url, boletin: x.boletin, nota: { texto: 'El Senado votó «' + tema + '» (boletín ' + x.boletin + '): ' + cuenta, fuente: 'Biblioteca del Congreso Nacional' } };
        }) };
      });
    };
    probar(0).catch(function (e) { mia.res.votos = { error: LDEspera.texto(e) }; }).then(function () { if (R !== mia) return; if (R.res.votos.items && R.vista !== 'resultado') proponer('votos'); guardarR(); if (!document.getElementById('crRes')) return; pintarFuente('votos'); pintarFin(); });
  }
  // Los expedientes se piden de a uno, por las pausas que pide la BCN.
  function plazos() {
    var L = R.res.leyes, mia = R;
    if (R.res.plazos || analisis(R.analisis).fuentes.indexOf('plazos') < 0 || !L || L.buscando) return;
    var leyes = X.paraPlazos((L.items || []).filter(esLey)), items = [], fallas = 0; if (!leyes.length) { R.res.plazos = { items: [] }; return pintarFuente('plazos'); }
    R.res.plazos = { buscando: true }; pintarFuente('plazos');
    leyes.reduce(function (p, x) { return p.then(function () { return R !== mia ? null : api('/expediente/' + encodeURIComponent(x.boletin)).then(function (e) { var y = X.plazos(e, c.hoy(), c.fechaEs); if (y && !(y.ley && items.some(function (z) { return z.ley === y.ley; }))) items.push(y); }, function () { fallas++; }); }); }, Promise.resolve()).then(function () {
      mia.res.plazos = !items.length && fallas ? { error: 'El Congreso no respondió. Intenta de nuevo en un rato.' } : { items: items };
      if (R !== mia) return; if (items.length && R.vista !== 'resultado') proponer('plazos'); guardarR(); if (!document.getElementById('crRes')) return; pintarFuente('plazos'); pintarFin();
    });
  }
  /* ---------- Resultado para compartir: se arma sin IA y no se publica solo. ---------- */
  function datos() { var x = cruce(); return { tema: R.tema, nombre: analisis(R.analisis).nombre, consta: x.consta, coincide: x.coincide, falta: x.falta }; }
  function texto() { return X.texto(R.formato, datos()); }
  function resultado() {
    root.innerHTML = '<div class="ca"><button class="ca-back ca-more" type="button" data-cr-a="volver">← Volver a los datos</button><h1>Tu resultado para compartir</h1>' +
      '<div class="ca-note ca-note--warn">Nadie del equipo lo revisó. Abre cada fuente y corrige el texto antes de publicarlo con tu nombre.</div>' +
      '<div class="ca-ex" role="group" aria-label="Formato">' + [['breve', 'Publicación breve'], ['hilo', 'Hilo'], ['video', 'Guion de video']].map(function (f) { return '<button class="ca-chip" type="button" data-cr-formato="' + f[0] + '" aria-pressed="' + (R.formato === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      '<label class="ca-lab" for="crTxt">Tu borrador</label><textarea id="crTxt" class="ca-cont-txt" lang="es" dir="ltr">' + esc(texto()) + '</textarea>' +
      '<div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-cr-a="copiar">Copiar el texto</button>' + (navigator.share ? '<button class="clio-btn" type="button" data-cr-a="compartir">Compartir</button>' : '') +
      '</div><p class="ca-save" id="crTxtM" aria-live="polite" style="text-align:left"></p>' + LDLamina.html('crLam') + LDHistoria.html('crHis') +
      '<section class="ct-p"><h2>¿Quieres llegar más lejos?</h2><p>Sigue con una investigación completa. Lo que marcaste queda guardado con su enlace y su fecha.</p><div class="ca-actions" id="crSigue">' + sigue() + '</div><p class="ca-save" id="crMsg" aria-live="polite" style="text-align:left"></p></section></div>';
    var d = datos();
    var dl = { titulo: d.tema, sub: d.nombre, puntos: d.consta.map(function (x) { return { t: X.corta(x.t, 420), f: x.fuente }; }), cruce: d.coincide[0] ? d.coincide[0].t : '', falta: d.falta[d.falta.length - 1], pie: X.FIRMA };
    LDLamina.montar(root, 'crLam', dl); LDHistoria.montar(root, 'crHis', dl);
    window.scrollTo(0, 0);
  }
  function sigue() {
    return R.guardada ? '<a class="clio-btn clio-btn--primary" href="#inv/' + esc(R.guardada) + '">Abrir la investigación</a>'
      : c.token() ? '<button class="clio-btn" type="button" data-cr-a="guardar"' + (marcados().length ? '' : ' disabled') + '>Seguir investigando con estos datos</button>'
      : '<button class="clio-btn" type="button" data-act="login">Iniciar sesión para guardar</button>';
  }

  function pintar() {
    if (R.vista === 'resultado' && hayAlgo()) return resultado();
    var hay = Object.keys(R.res).length, an = analisis(R.analisis);
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#caminos/' + encodeURIComponent(R.tema) + '">← Elegir otro análisis</a><h1>' + an.nombre + '</h1><div class="ca-read-q" data-no-i18n>' + esc(R.tema) + '</div>' +
      '<p class="ca-lead">' + an.frase + '</p>' +
      '<details class="cr-ajustes"' + (hay ? '' : ' open') + '><summary>Cambiar las palabras o el período</summary><form id="crForm"><label class="ca-lab" for="crPal">Palabras para buscar (separadas por comas)</label><input type="text" id="crPal" maxlength="120" required value="' + esc(R.palabras) + '">' +
      '<label class="ca-lab" for="crFoco">Enfocar en una comuna, empresa o institución (opcional)</label><input type="text" id="crFoco" maxlength="60" value="' + esc(R.foco) + '">' +
      '<label class="ca-lab" for="crMes">Período</label><select id="crMes"><option value="90"' + (R.meses === '90' ? ' selected' : '') + '>Los últimos 3 meses</option><option value="240"' + (R.meses === '240' ? ' selected' : '') + '>Los últimos 8 meses</option></select>' +
      '<p class="ca-help">El período se aplica a la prensa y al lobby.</p>' +
      '<div class="ca-actions"><button class="clio-btn clio-btn--primary" type="submit">Buscar de nuevo</button><a class="clio-btn clio-btn--ghost" href="#tema/' + encodeURIComponent(R.tema) + '">Investigar paso a paso</a></div></form></details>' +
      (hay ? '<p class="ca-help"><span>Clío marcó lo que más coincide con tus palabras. Quita lo que no sirva y abre las fuentes antes de compartir.</span> <span>Las reuniones de lobby no se marcan solas, porque nombran a personas.</span></p>' : '') +
      '<div id="crRes">' + (hay ? '<section class="ct-p cr-cruce" id="crCruce" aria-live="polite"></section>' + usadas().map(function (f) { return '<section class="ct-p" id="cr-' + f[0] + '"></section>'; }).join('') + '<div class="cr-fin" id="crFin"></div><section class="ct-p" id="crOp"></section>' : '') + '</div></div>';
    if (hay) { usadas().forEach(function (f) { pintarFuente(f[0]); }); pintarFin(); pintarOpinion(); }
  }
  function hayAlgo() { var x = cruce(); return !!(x.consta.length || x.coincide.length); }
  function esperando() { return usadas().some(function (f) { var x = R.res[f[0]]; return x && x.buscando; }); }
  // Lo que sale de juntar las fuentes va primero. Sin datos, lo dice y propone otro análisis.
  function pintarCruce() {
    var s = document.getElementById('crCruce'); if (!s) return; var x = cruce(), espera = esperando(), h = '<h2>Al cruzar los datos</h2>';
    if (x.coincide.length) h += '<ul class="cr-co">' + x.coincide.map(function (o) { return '<li><p data-no-i18n lang="es">' + esc(o.t) + '</p><p class="cr-enl">' + o.u.map(function (u, k) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener"><span>Abrir la fuente ↗</span>' + (o.u.length > 1 ? ' <span data-no-i18n>(' + (k + 1) + ')</span>' : '') + '</a>'; }).join(' ') + '</p></li>'; }).join('') + '</ul>';
    else if (espera) h += '<p>Clío está reuniendo los datos para cruzarlos.</p>';
    else if (hayAlgo()) h += '<p>Las fuentes no muestran coincidencias entre sí. Eso también es un resultado.</p>';
    else h += '<p>No hay datos suficientes para este análisis. Prueba con otro:</p>' + botones(disponibles().filter(function (a) { return a.id !== R.analisis; }));
    if (!espera || x.coincide.length) h += '<p class="ca-help"><b>Lo que no se sabe</b></p><p class="ca-help" data-no-i18n lang="es">' + esc(x.falta[x.falta.length - 1]) + '</p>';
    s.innerHTML = h;
  }
  function enOtra(x, f) {
    var otra = f === 'leyes' ? 'disc' : f === 'disc' ? 'leyes' : null, r = otra && R.res[otra];
    return !!(x.boletin && r && r.items && r.items.some(function (y) { return y.boletin === x.boletin; }));
  }
  function pintarFuente(f) {
    var s = document.getElementById('cr-' + f), r = R.res[f]; if (s) s.hidden = !r; if (!s || !r) return;
    var h = '<h2>' + FUENTES.filter(function (x) { return x[0] === f; })[0][1] + '</h2>';
    if (r.buscando) { s.innerHTML = h + '<div></div>'; LDEspera.en(s.lastChild, 'buscar', f === 'prensa' ? 'Buscando en el archivo de noticias (puede tardar hasta un minuto)…' : f === 'lobby' ? 'Consultando el registro de lobby…' : f === 'disc' ? 'Buscando en las discusiones del Congreso (puede tardar hasta un minuto)…' : f === 'snifa' ? 'Buscando en el registro de sanciones…' : 'Consultando al Congreso…'); return; }
    if (r.error) h += '<div class="ca-note ca-note--warn">' + esc(r.error) + '</div><button class="clio-btn" type="button" data-cr-otra="' + f + '">Volver a intentar</button>';
    else if (!r.items.length && f === 'votos') h += '<p>La BCN no tiene votaciones del Senado para los proyectos que más coinciden. Eso no significa que no se hayan votado.</p>';
    else if (!r.items.length) h += '<p>No encontré nada con esas palabras. Eso no prueba que no exista: prueba con otras palabras o con otro período.</p>';
    else {
      h += '<p class="ca-help">' + (LIMITE[f] || c.LIMITE[f]) + '</p>';
      if (r.buscado) h += '<p class="ca-help">Busqué: <b data-no-i18n>' + esc(r.buscado) + '</b></p>';
      r.items.slice(0, r.todos ? 99 : VISTOS).forEach(function (x, k) {
        var id = 'cr-' + f + '-' + k;
        h += '<div class="ca-row cr-row"><input type="checkbox" id="' + id + '" data-cr="' + f + ':' + k + '"' + (R.marcas[f + ':' + k] ? ' checked' : '') + (R.guardada ? ' disabled' : '') + '><div class="ca-row-main"><div class="ca-date">' + (x.fecha ? c.fecha(x.fecha) : 'sin fecha') + '</div>' +
          '<label for="' + id + '" data-no-i18n lang="es">' + esc(x.titulo) + '</label>' + (x.sub ? '<p data-no-i18n lang="es">' + esc(x.sub) + '</p>' : '') +
          (x.menciona && x.menciona.length ? '<p>Menciona: <b data-no-i18n>' + esc(x.menciona.join(', ')) + '</b></p>' : '') +
          (x.falta && x.falta.length ? '<p>El título no menciona: <b data-no-i18n>' + esc(x.falta.join(', ')) + '</b></p>' : '') +
          (enOtra(x, f) ? '<p><strong>Aparece en 2 fuentes: proyectos de ley y discusiones.</strong></p>' : '') +
          '<p><a href="' + esc(x.url) + '" target="_blank" rel="noopener">Abrir la fuente ↗</a></p></div></div>';
      });
      if (r.items.length > VISTOS && !r.todos) h += '<button class="clio-btn" type="button" data-cr-todos="' + f + '">Mostrar los demás</button>';
    }
    s.innerHTML = h;
  }
  function pintarFin() {
    var d = document.getElementById('crFin'); if (!d) return; pintarCruce();
    var n = marcados().length, buscando = usadas().some(function (f) { var x = R.res[f[0]]; return f[0] !== 'disc' && x && x.buscando; });
    if (R.guardada) { d.innerHTML = '<div class="ca-note"><p><strong>Lo que marcaste quedó guardado en tu cuenta.</strong></p><p>Abre cada fuente antes de usar un dato: Clío lo encontró, pero no lo comprobó.</p><a class="clio-btn clio-btn--primary" href="#inv/' + esc(R.guardada) + '">Abrir la investigación</a></div>'; return; }
    d.innerHTML = '<p role="status">Marcados: <b data-no-i18n>' + n + '</b></p><button class="clio-btn clio-btn--primary" type="button" data-cr-a="armar"' + (hayAlgo() && !buscando ? '' : ' disabled') + '>Armar el resultado</button><p class="ca-save" id="crMsg" aria-live="polite"></p>';
  }

  function consultar(f) {
    var mia = R, p = palabras(), dias = +R.meses / 2, d = c.hoy(dias), q = encodeURIComponent(p.join(', '));
    R.res[f] = { buscando: true };
    Object.keys(R.marcas).forEach(function (k) { if (k.indexOf(f + ':') === 0) delete R.marcas[k]; });
    var ruta = f === 'leyes' ? '/buscar?q=' + encodeURIComponent(p.join(' ').slice(0, 200)) + '&frases=' + q : f === 'disc' ? '/discusiones?q=' + encodeURIComponent(temaDisc()) : (f === 'prensa' ? '/prensa?fecha=' + d + '&dias=' + dias + '&q=' : f === 'snifa' ? '/sanciones?temas=' : '/lobby?fecha=' + d + '&dias=' + dias + '&temas=') + q;
    api(ruta).then(function (r) {
      if (r.temas && r.temas.error) throw new Error('InfoLobby no respondió. Intenta de nuevo en un rato.');
      mia.res[f] = f === 'disc' ? { items: c.discItems(r), buscado: r.buscado } : { items: c.aItems(f, r).slice(0, 20) };
      // Las noticias que nombran el tema en el título van primero; entre ellas se mantiene el orden.
      if (f === 'prensa') mia.res[f].items = mia.res[f].items.filter(function (x) { return calza(x.titulo); }).concat(mia.res[f].items.filter(function (x) { return !calza(x.titulo); }));
    }).catch(function (e) { mia.res[f] = { error: LDEspera.texto(e) }; }).then(function () {
      if (R !== mia) return;
      if (R.res[f].items) proponer(f);
      guardarR(); votos(); plazos(); if (!document.getElementById('crRes')) return;
      pintarFuente(f); if (f === 'disc' && R.res.leyes && !R.res.leyes.buscando) pintarFuente('leyes'); if (f === 'leyes' && R.res.disc && !R.res.disc.buscando) pintarFuente('disc');
      pintarFin();
    });
  }
  function guardarTodo(bt) {
    var mia = R, l = marcados(), m = document.getElementById('crMsg'), usa = {}, creada;
    bt.disabled = true; m.textContent = 'Guardando…';
    Object.keys(R.marcas).forEach(function (k) { if (R.marcas[k]) var o = k.split(':')[0]; usa[o === 'disc' || o === 'votos' || o === 'plazos' ? 'leyes' : o] = 1; });
    // Si el segundo paso falló antes, se completa la misma investigación en vez de crear otra.
    (R.creada ? Promise.resolve(R.creada) : api('/investigaciones', { method: 'POST', body: { guia: { inquietud: R.tema, terminos: palabras(), preguntas: [{ id: 'q1', texto: R.tema.slice(0, 240), fuentes: Object.keys(usa) }] } } })
      .then(function (i) { return { id: i.id, p: i.guia.preguntas[0].id }; })).then(function (x) {
      creada = mia.creada = x; guardarR();
      return api('/investigaciones/' + x.id, { method: 'PUT', body: { notas: l.map(function (y, k) {
        return { id: 'r' + k + Date.now().toString(36), capa: 'HECHO', texto: y.nota.texto, url: y.url, fuente: y.nota.fuente, fecha_fuente: y.fecha || null, tipo_fecha: y.nota.tipo_fecha || null, contraste: '', pregunta_id: x.p };
      }) } });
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
    if (ev.target.id === 'crForm') {
      ev.preventDefault();
      var v = function (id) { return document.getElementById(id).value.trim(); }; if (!v('crPal')) return;
      R.palabras = v('crPal'); R.foco = v('crFoco'); R.meses = v('crMes'); R.guardada = R.creada = null; R.opino = false;
      R.vista = ''; buscarTodo(); pintar(); document.getElementById('crRes').scrollIntoView({ block: 'start' });
    } else if (ev.target.id === 'crOpF') {
      ev.preventDefault();
      var f = ev.target, b = f.querySelector('[type=submit]'), m = document.getElementById('crOpM'); b.disabled = true;
      api('/opiniones', { method: 'POST', body: { encontro: f.elements.encontro.value, confia: f.elements.confia.value, costo: document.getElementById('crCosto').value } })
        .then(function () { R.opino = true; guardarR(); pintarOpinion(); }).catch(function (e) { b.disabled = false; m.textContent = LDEspera.texto(e); });
    }
  });
  root.addEventListener('change', function (ev) {
    var k = ev.target.getAttribute('data-cr'); if (!k) return;
    R.marcas[k] = ev.target.checked; guardarR(); pintarFin();
  });
  root.addEventListener('click', function (ev) {
    var t = ev.target.closest('button'); if (!t) return;
    if (t.hasAttribute('data-cr-tema')) return c.go('#caminos/' + encodeURIComponent(TEMAS[+t.getAttribute('data-cr-tema')][0]));
    if (t.hasAttribute('data-cr-an')) return partir(/^#rapida/.test(location.hash) && R ? R.tema : TEMA, t.getAttribute('data-cr-an'));
    if (!R) return;
    var a = t.getAttribute('data-cr-a'), m = document.getElementById('crTxtM'), tx = document.getElementById('crTxt');
    if (a === 'armar' || a === 'volver') { R.vista = a === 'armar' ? 'resultado' : ''; guardarR(); return pintar(); }
    if (t.hasAttribute('data-cr-formato')) { R.formato = t.getAttribute('data-cr-formato'); guardarR(); return resultado(); }
    if (a === 'copiar') { return void navigator.clipboard.writeText(tx.value).then(function () { m.textContent = 'Texto copiado.'; }, function () { tx.select(); m.textContent = 'No se pudo copiar. El texto quedó seleccionado: cópialo con el teclado.'; }); }
    if (a === 'compartir') { return void navigator.share({ title: R.tema, text: tx.value }).catch(function () {}); }
    if (t.hasAttribute('data-cr-otra')) { var f = t.getAttribute('data-cr-otra'); if (f === 'plazos' || f === 'votos') { delete R.res[f]; f === 'votos' ? votos() : plazos(); } else consultar(f); pintarFuente(f); pintarFin(); }
    else if (t.hasAttribute('data-cr-todos')) { var g = t.getAttribute('data-cr-todos'); R.res[g].todos = true; pintarFuente(g); var s = document.getElementById('cr-' + g + '-' + VISTOS); if (s) s.focus({ preventScroll: true }); }
    else if (t.getAttribute('data-cr-a') === 'guardar') guardarTodo(t);
  });
  return { ver: ver, caminos: caminos, opiniones: opiniones };
};

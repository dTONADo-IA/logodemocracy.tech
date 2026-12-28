/* =========================================================
   Clío · Piloto automático (función «clio-rapida», nace apagada)
     #rapida          elegir un tema preparado o escribir otro: ese clic ya busca
     #rapida/<tema>   Clío propone qué datos usar, la persona corrige y arma un texto para compartir
     #opiniones       respuestas de quienes la usaron, solo para el equipo de revisión
   No usa IA, no guarda ni publica nada sola. Las reuniones de lobby nunca se marcan solas: nombran a personas. Coincidir en dos fuentes no prueba nada: solo dice que es el mismo proyecto.
   clio-app.js la crea con sus utilidades: ClioRapida(c).
   ========================================================= */
window.ClioRapida = function (c) {
  'use strict';
  var esc = c.esc, api = c.api, root = c.root, R = null, VISTOS = 5;
  var FUENTES = [['prensa', 'Prensa chilena'], ['leyes', 'Proyectos de ley'], ['lobby', 'Reuniones de lobby'], ['disc', 'Discusiones del Congreso']];
  // Temas preparados: nombre a la vista y palabras que dan resultados precisos.
  var TEMAS = [['Agua y sequía', 'derechos de agua, derecho al agua, sequía, escasez hídrica'], ['Listas de espera en salud', 'listas de espera salud, listas de espera hospital, listas de espera pacientes'], ['Basura y contaminación', 'reciclaje, residuos, basura'],
    ['Vivienda y campamentos', 'viviendas sociales, campamentos, déficit habitacional'], ['Crimen organizado', 'crimen organizado'], ['Pensiones', 'reforma de pensiones, sistema de pensiones, fondos de pensiones, pensión garantizada']];
  var plano = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  if (window.LDModulos) LDModulos.listo.then(function () { if (LDModulos.activo('clio-votaciones')) FUENTES.push(['votos', 'Votaciones del Senado']); });
  var LIMITE = { votos: 'La BCN no publica todas las votaciones del Senado, y las más recientes pueden faltar.', disc: 'Que se haya mencionado al tratar un proyecto no significa que el proyecto trate de eso.' };

  function guardarR() { try { sessionStorage.setItem('clio-rapida', JSON.stringify(R)); } catch (e) {} }
  function palabras() { return (R.palabras + ',' + R.foco).split(/[,;]/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 5); }
  // En las discusiones, una palabra suelta y común («espera») agota el tiempo de la BCN: las palabras sueltas se buscan juntas.
  function temaDisc() { var l = R.palabras.split(/[,;]/).map(function (x) { return x.trim(); }).filter(Boolean); return l.some(function (x) { return /\s/.test(x); }) ? palabras().join(', ') : l.slice(0, 3).join(' '); }
  function marcados() { return Object.keys(R.marcas).filter(function (k) { return R.marcas[k]; }).map(function (k) { var p = k.split(':'); return R.res[p[0]].items[+p[1]]; }); }

  function ver(tema) {
    tema = String(tema || '').replace(/\s+/g, ' ').trim().slice(0, 400);
    if (!LDModulos.activo('clio-rapida')) return c.go(tema ? '#tema/' + encodeURIComponent(tema) : '#');
    if (tema.length < 5) return elegir();
    if (!R || R.tema !== tema) {
      try { R = JSON.parse(sessionStorage.getItem('clio-rapida')); } catch (e) { R = null; }
      if (!R || R.tema !== tema) R = nueva(tema);
      // Una búsqueda que quedó a medias al recargar no se retoma sola.
      Object.keys(R.res).forEach(function (f) { if (R.res[f].buscando) delete R.res[f]; });
    }
    pintar();
  }

  function nueva(tema, pal) { return { tema: tema, palabras: pal || c.claves(tema).join(', '), foco: '', meses: '240', res: {}, marcas: {}, guardada: null, opino: false, vista: '', formato: 'breve' }; }
  function elegir() {
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Piloto automático</h1><p class="ca-lead">Elige un tema o escribe el tuyo. Clío busca, propone los datos y arma un texto para compartir.</p>' +
      '<div class="cr-temas">' + TEMAS.map(function (t, k) { return '<button class="clio-btn" type="button" data-cr-tema="' + k + '">' + t[0] + '</button>'; }).join('') + '</div>' +
      '<form id="crOtro"><label class="ca-lab" for="crTema">Otro tema</label><input type="text" id="crTema" minlength="5" maxlength="200" required><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="submit">Buscar</button></div></form></div>';
  }
  // El clic en el tema ya es la búsqueda. Abrir un enlace o recargar no busca: la prensa gasta créditos.
  function partir(tema, pal) {
    tema = String(tema || '').replace(/\s+/g, ' ').trim().slice(0, 400); if (tema.length < 5) return c.go('#rapida');
    R = nueva(tema, pal); if (R.palabras) buscarTodo();
    guardarR(); var h = '#rapida/' + encodeURIComponent(tema);
    if (location.hash === h) pintar(); else c.go(h);
  }
  function buscarTodo() { delete R.res.votos; delete R.marcas['votos:0']; ['prensa', 'leyes', 'lobby', 'disc'].forEach(function (f) { consultar(f); }); }
  // El texto nombra el tema si trae todas las palabras de una de las frases.
  function calza(t) { t = plano(t); return palabras().some(function (p) { var w = plano(p).split(/\s+/).filter(function (x) { return x.length > 3; }); return w.length && w.every(function (x) { return t.indexOf(x.replace(/(es|s)$/, '')) >= 0; }); }); }
  // En las leyes lo decide el servidor (buscarFrases): el título nombra la frase tal cual, sin sinónimos.
  var esLey = function (x) { return !!x.exacta; };
  // Propuesta inicial, con reglas fijas: leyes, las más nuevas que nombran el tema; noticias, solo si lo nombra el título
  // (una mención de pasada en el resumen proponía notas de otra cosa). La persona la corrige.
  function proponer(f) {
    var tope = { prensa: 3, leyes: 2, votos: 1 }[f] || 0;
    var l = (R.res[f].items || []).slice(0, VISTOS).map(function (x, k) { return { x: x, k: k }; }).filter(function (o) { return f === 'votos' || (f === 'leyes' ? esLey(o.x) : o.x.fecha && calza(o.x.titulo)); });
    if (f === 'leyes') l.sort(function (a, b) { return String(b.x.fecha || '').localeCompare(String(a.x.fecha || '')); });
    l.slice(0, tope).forEach(function (o) { R.marcas[f + ':' + o.k] = true; });
  }
  function votos() {
    var L = R.res.leyes, mia = R;
    if (R.res.votos || !FUENTES[4] || !L || L.buscando) return;
    var leyes = (L.items || []).filter(esLey); if (!leyes.length) return;
    // El servidor dice cuáles tienen votaciones. Se piden las de la votación más reciente; la segunda, solo si esa falla.
    leyes = leyes.filter(function (x) { return x.votado; }).sort(function (a, b) { return b.votado.localeCompare(a.votado); }).slice(0, 2);
    if (!leyes.length) { R.res.votos = { items: [] }; return pintarFuente('votos'); }
    R.res.votos = { buscando: true }; pintarFuente('votos');
    var probar = function (n) {
      var x = leyes[n];
      return api('/votaciones-senado/' + encodeURIComponent(x.boletin)).then(function (r) {
        if (!r.votaciones.length && leyes[n + 1] && R === mia) return probar(n + 1);
        mia.res.votos = { buscado: x.titulo, items: r.votaciones.slice().reverse().map(function (v) {
          var cuenta = v.si + ' a favor, ' + v.no + ' en contra y ' + v.abst + ' abstenciones', tema = v.tema || x.titulo;
          return { titulo: tema, sub: cuenta, fecha: v.fecha, url: r.url, boletin: x.boletin, nota: { texto: 'El Senado votó «' + tema + '» (boletín ' + x.boletin + '): ' + cuenta, fuente: 'Biblioteca del Congreso Nacional' } };
        }) };
      });
    };
    probar(0).catch(function (e) { mia.res.votos = { error: LDEspera.texto(e) }; }).then(function () { if (R !== mia) return; if (R.res.votos.items && R.vista !== 'resultado') proponer('votos'); guardarR(); if (!document.getElementById('crRes')) return; pintarFuente('votos'); pintarFin(); });
  }
  /* ---------- Resultado para compartir: se arma sin IA y no se publica solo. ---------- */
  function texto() {
    var l = marcados(), t = c.redactar({ pistas: [], notas: l.map(function (x) { return { capa: 'HECHO', texto: x.nota.texto, url: x.url, fuente: x.nota.fuente, fecha_fuente: x.fecha || null }; }), titulo: R.tema, pregunta: R.tema, estado: 'borrador' }, R.formato);
    // La publicación breve muestra tres datos sin enlace: aquí van sus fuentes.
    if (R.formato === 'breve') t = t.trim() + '\n\nFuentes:\n' + orden(l).slice(0, 3).map(function (x) { return x.url; }).join('\n') + '\n';
    return t;
  }
  function orden(l) { return l.slice().sort(function (a, b) { return String(a.fecha || '9').localeCompare(String(b.fecha || '9')); }); }
  function resultado() {
    root.innerHTML = '<div class="ca"><button class="ca-back ca-more" type="button" data-cr-a="volver">← Volver a los datos</button><h1>Tu resultado para compartir</h1>' +
      '<div class="ca-note ca-note--warn">Nadie del equipo lo revisó. Abre cada fuente y corrige el texto antes de publicarlo con tu nombre.</div>' +
      '<div class="ca-ex" role="group" aria-label="Formato">' + [['breve', 'Publicación breve'], ['hilo', 'Hilo'], ['video', 'Guion de video']].map(function (f) { return '<button class="ca-chip" type="button" data-cr-formato="' + f[0] + '" aria-pressed="' + (R.formato === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      '<label class="ca-lab" for="crTxt">Tu borrador</label><textarea id="crTxt" class="ca-cont-txt" lang="es">' + esc(texto()) + '</textarea>' +
      '<div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-cr-a="copiar">Copiar el texto</button>' + (navigator.share ? '<button class="clio-btn" type="button" data-cr-a="compartir">Compartir</button>' : '') +
      '<button class="clio-btn" type="button" data-cr-a="imagen">Descargar como imagen</button></div><p class="ca-save" id="crTxtM" aria-live="polite" style="text-align:left"></p></div>';
    window.scrollTo(0, 0);
  }
  function lienzo() {
    var cv = document.createElement('canvas'), g = cv.getContext('2d'), W = 1080, M = 80, y = 150; cv.width = W; cv.height = 1350;
    var letra = getComputedStyle(document.body).fontFamily || 'sans-serif';
    function parrafo(t, tam, peso, max) {
      g.font = peso + ' ' + tam + 'px ' + letra; var ls = [], ln = '';
      t.split(' ').forEach(function (w) { if (ln && g.measureText(ln + ' ' + w).width > W - 2 * M) { ls.push(ln); ln = w; } else ln = ln ? ln + ' ' + w : w; }); ls.push(ln);
      if (ls.length > max) { ls = ls.slice(0, max); ls[max - 1] = ls[max - 1].replace(/\s+\S*$/, '') + '…'; }
      ls.forEach(function (x) { g.fillText(x, M, y); y += tam * 1.3; });
    }
    g.fillStyle = '#bde3f5'; g.fillRect(0, 0, W, 1350); g.fillStyle = '#15161b';
    parrafo(R.tema, 72, 800, 3); y += 30;
    orden(marcados()).slice(0, 3).forEach(function (x) { parrafo((x.fecha ? c.fechaEs(x.fecha) + '. ' : '') + x.nota.texto, 34, 500, 5); y += 4; parrafo('Fuente: ' + x.nota.fuente, 26, 400, 1); y += 28; });
    y = 1250; parrafo('Hecho con Clío, LogoDemocracy. No ha pasado por revisión.', 28, 600, 2);
    return cv;
  }

  function pintar() {
    if (R.vista === 'resultado' && marcados().length) return resultado();
    var hay = Object.keys(R.res).length;
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Piloto automático</h1><div class="ca-read-q" data-no-i18n>' + esc(R.tema) + '</div>' +
      '<p class="ca-lead">Clío busca en cuatro fuentes a la vez. Tú marcas lo que sirve y lo guardas con su enlace y su fecha.</p>' +
      '<details class="cr-ajustes"' + (hay ? '' : ' open') + '><summary>Cambiar las palabras o el período</summary><form id="crForm"><label class="ca-lab" for="crPal">Palabras para buscar (separadas por comas)</label><input type="text" id="crPal" maxlength="120" required value="' + esc(R.palabras) + '">' +
      '<label class="ca-lab" for="crFoco">Enfocar en una comuna, empresa o institución (opcional)</label><input type="text" id="crFoco" maxlength="60" value="' + esc(R.foco) + '">' +
      '<label class="ca-lab" for="crMes">Período</label><select id="crMes"><option value="90"' + (R.meses === '90' ? ' selected' : '') + '>Los últimos 3 meses</option><option value="240"' + (R.meses === '240' ? ' selected' : '') + '>Los últimos 8 meses</option></select>' +
      '<p class="ca-help">El período se aplica a la prensa y al lobby.</p>' +
      '<div class="ca-actions"><button class="clio-btn clio-btn--primary" type="submit">Buscar en las cuatro fuentes</button><a class="clio-btn clio-btn--ghost" href="#tema/' + encodeURIComponent(R.tema) + '">Investigar paso a paso</a></div></form></details>' +
      (hay ? '<p class="ca-help"><span>Clío marcó lo que más coincide con tus palabras. Quita lo que no sirva y abre las fuentes antes de compartir.</span> <span>Las reuniones de lobby no se marcan solas, porque nombran a personas.</span></p>' : '') +
      '<div id="crRes">' + (hay ? FUENTES.map(function (f) { return '<section class="ct-p" id="cr-' + f[0] + '"></section>'; }).join('') + '<div class="cr-fin" id="crFin"></div><section class="ct-p" id="crOp"></section>' : '') + '</div></div>';
    if (hay) { FUENTES.forEach(function (f) { pintarFuente(f[0]); }); pintarFin(); pintarOpinion(); }
  }
  function enOtra(x, f) {
    var otra = f === 'leyes' ? 'disc' : f === 'disc' ? 'leyes' : null, r = otra && R.res[otra];
    return !!(x.boletin && r && r.items && r.items.some(function (y) { return y.boletin === x.boletin; }));
  }
  function pintarFuente(f) {
    var s = document.getElementById('cr-' + f), r = R.res[f]; if (s) s.hidden = !r; if (!s || !r) return;
    var h = '<h2>' + FUENTES.filter(function (x) { return x[0] === f; })[0][1] + '</h2>';
    if (r.buscando) { s.innerHTML = h + '<div></div>'; LDEspera.en(s.lastChild, 'buscar', f === 'prensa' ? 'Buscando en el archivo de noticias (puede tardar hasta un minuto)…' : f === 'lobby' ? 'Consultando el registro de lobby…' : f === 'disc' ? 'Buscando en las discusiones del Congreso (puede tardar hasta un minuto)…' : 'Consultando al Congreso…'); return; }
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
    var d = document.getElementById('crFin'); if (!d) return;
    var n = marcados().length, buscando = Object.keys(R.res).some(function (f) { return f !== 'votos' && f !== 'disc' && R.res[f].buscando; });
    if (R.guardada) { d.innerHTML = '<div class="ca-note"><p><strong>Lo que marcaste quedó guardado en tu cuenta.</strong></p><p>Abre cada fuente antes de usar un dato: Clío lo encontró, pero no lo comprobó.</p><a class="clio-btn clio-btn--primary" href="#inv/' + esc(R.guardada) + '">Abrir la investigación</a></div>'; return; }
    d.innerHTML = '<p role="status">Marcados: <b data-no-i18n>' + n + '</b></p><button class="clio-btn clio-btn--primary" type="button" data-cr-a="armar"' + (n && !buscando ? '' : ' disabled') + '>Armar el resultado</button>' + (c.token()
      ? '<button class="clio-btn" type="button" data-cr-a="guardar"' + (n && !buscando ? '' : ' disabled') + '>Guardar lo marcado</button>'
      : '<button class="clio-btn" type="button" data-act="login">Iniciar sesión para guardar</button>') + '<p class="ca-save" id="crMsg" aria-live="polite"></p>';
  }

  function consultar(f) {
    var mia = R, p = palabras(), dias = +R.meses / 2, d = c.hoy(dias), q = encodeURIComponent(p.join(', '));
    R.res[f] = { buscando: true };
    Object.keys(R.marcas).forEach(function (k) { if (k.indexOf(f + ':') === 0) delete R.marcas[k]; });
    var ruta = f === 'leyes' ? '/buscar?q=' + encodeURIComponent(p.join(' ').slice(0, 200)) + '&frases=' + q : f === 'disc' ? '/discusiones?q=' + encodeURIComponent(temaDisc()) : (f === 'prensa' ? '/prensa?fecha=' + d + '&dias=' + dias + '&q=' : '/lobby?fecha=' + d + '&dias=' + dias + '&temas=') + q;
    api(ruta).then(function (r) {
      if (r.temas && r.temas.error) throw new Error('InfoLobby no respondió. Intenta de nuevo en un rato.');
      mia.res[f] = f === 'disc' ? { items: c.discItems(r), buscado: r.buscado } : { items: c.aItems(f, r).slice(0, 20) };
      // Las noticias que nombran el tema en el título van primero; entre ellas se mantiene el orden.
      if (f === 'prensa') mia.res[f].items = mia.res[f].items.filter(function (x) { return calza(x.titulo); }).concat(mia.res[f].items.filter(function (x) { return !calza(x.titulo); }));
    }).catch(function (e) { mia.res[f] = { error: LDEspera.texto(e) }; }).then(function () {
      if (R !== mia) return;
      if (R.res[f].items) proponer(f);
      guardarR(); votos(); if (!document.getElementById('crRes')) return;
      pintarFuente(f); if (f === 'disc' && R.res.leyes && !R.res.leyes.buscando) pintarFuente('leyes'); if (f === 'leyes' && R.res.disc && !R.res.disc.buscando) pintarFuente('disc');
      pintarFin();
    });
  }
  function guardarTodo(bt) {
    var mia = R, l = marcados(), m = document.getElementById('crMsg'), usa = {}, creada;
    bt.disabled = true; m.textContent = 'Guardando…';
    Object.keys(R.marcas).forEach(function (k) { if (R.marcas[k]) var o = k.split(':')[0]; usa[o === 'disc' || o === 'votos' ? 'leyes' : o] = 1; });
    // Si el segundo paso falló antes, se completa la misma investigación en vez de crear otra.
    (R.creada ? Promise.resolve(R.creada) : api('/investigaciones', { method: 'POST', body: { guia: { inquietud: R.tema, terminos: palabras(), preguntas: [{ id: 'q1', texto: R.tema.slice(0, 240), fuentes: Object.keys(usa) }] } } })
      .then(function (i) { return { id: i.id, p: i.guia.preguntas[0].id }; })).then(function (x) {
      creada = mia.creada = x; guardarR();
      return api('/investigaciones/' + x.id, { method: 'PUT', body: { notas: l.map(function (y, k) {
        return { id: 'r' + k + Date.now().toString(36), capa: 'HECHO', texto: y.nota.texto, url: y.url, fuente: y.nota.fuente, fecha_fuente: y.fecha || null, tipo_fecha: y.nota.tipo_fecha || null, contraste: '', pregunta_id: x.p };
      }) } });
    }).then(function () {
      mia.guardada = creada.id; if (R !== mia) return; guardarR(); if (!document.getElementById('crRes')) return;
      root.querySelectorAll('[data-cr]').forEach(function (x) { x.disabled = true; }); pintarFin();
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
    if (ev.target.id === 'crOtro') { ev.preventDefault(); return partir(document.getElementById('crTema').value); }
    if (ev.target.id === 'crForm') {
      ev.preventDefault();
      var v = function (id) { return document.getElementById(id).value.trim(); }; if (!v('crPal')) return;
      R.palabras = v('crPal'); R.foco = v('crFoco'); R.meses = v('crMes'); R.res = {}; R.marcas = {}; R.guardada = R.creada = null; R.opino = false;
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
    if (t.hasAttribute('data-cr-tema')) { var tm = TEMAS[+t.getAttribute('data-cr-tema')]; return partir(tm[0], tm[1]); }
    if (!R) return;
    var a = t.getAttribute('data-cr-a'), m = document.getElementById('crTxtM'), tx = document.getElementById('crTxt');
    if (a === 'armar' || a === 'volver') { R.vista = a === 'armar' ? 'resultado' : ''; guardarR(); return pintar(); }
    if (t.hasAttribute('data-cr-formato')) { R.formato = t.getAttribute('data-cr-formato'); guardarR(); return resultado(); }
    if (a === 'copiar') { return void navigator.clipboard.writeText(tx.value).then(function () { m.textContent = 'Texto copiado.'; }, function () { tx.select(); m.textContent = 'No se pudo copiar. El texto quedó seleccionado: cópialo con el teclado.'; }); }
    if (a === 'compartir') { return void navigator.share({ title: R.tema, text: tx.value }).catch(function () {}); }
    if (a === 'imagen') { var en = document.createElement('a'); en.href = lienzo().toDataURL('image/png'); en.download = 'clio-resultado.png'; return en.click(); }
    if (t.hasAttribute('data-cr-otra')) { var f = t.getAttribute('data-cr-otra'); consultar(f); pintarFuente(f); pintarFin(); }
    else if (t.hasAttribute('data-cr-todos')) { var g = t.getAttribute('data-cr-todos'); R.res[g].todos = true; pintarFuente(g); var s = document.getElementById('cr-' + g + '-' + VISTOS); if (s) s.focus({ preventScroll: true }); }
    else if (t.getAttribute('data-cr-a') === 'guardar') guardarTodo(t);
  });
  return { ver: ver, partir: partir, opiniones: opiniones };
};

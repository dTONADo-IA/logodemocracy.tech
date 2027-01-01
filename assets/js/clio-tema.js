/* =========================================================
   Clío · Investigar un tema desde una pregunta (sin partir de una ley)
     #tema/<inquietud>  elegir las preguntas, antes de guardar
     #inv/<id>          mesa de trabajo cuando la investigación no tiene boletín
   clio-app.js la crea con sus utilidades: ClioTema(c).
   Lo que escribe la persona o propone la IA va con data-no-i18n: no pasa por el traductor.
   ========================================================= */
window.ClioTema = function (c) {
  'use strict';
  var S = c.S, api = c.api, esc = c.esc, root = c.root;
  var T = function (s) { return window.LDI18N ? LDI18N.t(s) : s; };
  var fuentes = null, borrador = null, panel = null;   // panel: { p: id de la pregunta, f: id de la fuente, ... }
  var VACIAS = ' que qué como cómo cual cuál cuales cuáles quien quién quienes quiénes cuando cuándo donde dónde por porque para con sin los las del una uno unos unas esta está este esto estan están son ser hay tiene tienen sobre entre desde hasta muy mas más pero sus mis nos les the and chile gente persona personas quiero saber entender explicar porqué tan tanto tanta cuánto cuanto cuánta cuanta cuántos cuantos cuántas cuantas eso esos esas ese esa estoy están estamos era eran fue han has hace hacen haber sido sube suben subió baja bajan bajó lleva llevan gana ganan paga pagan pasa pasando pasan ocurre detrás verdad realmente siempre nunca todo todos toda todas nada algo alguien nadie otro otra otros otras cada sin ser está cómo robando roban robar estafan estafando ley leyes mucho mucha muchos poco ahora aún solo sólo también nuestro nuestra porque según ellos ellas nosotros ustedes usted hay ';

  // Cada país conectado trae del servidor sus propias fuentes, donde Clío busca sola. En los demás quedan solo sitios internacionales que se abren a mano.
  var mundo = [], paises = {}, P = window.LDPaises;
  function suyas(pais) { return (paises[pais] && paises[pais].fuentes) || []; }
  function paisDe() { return S.inv ? S.inv.pais : borrador ? borrador.pais : ''; }
  function esChile(pais) { return !pais || pais === P.BASE; }
  function lista(pais) { return esChile(pais) ? fuentes : suyas(pais).concat(mundo.filter(function (f) { return (f.sin || []).indexOf(pais) < 0; })); }
  function porDefecto(pais) { return esChile(pais) ? ['prensa', 'oficiales', 'leyes'] : suyas(pais).length ? ['oficiales', 'prensa'] : ['w_noticias', 'w_oficial']; }
  // Lo que viene de una investigación rápida nombra fuentes de Chile: cada una tiene su equivalente en los demás países.
  var IGUAL = { leyes: 'x_normas', leychile: 'x_normas', contraloria: 'x_control', compras: 'registros', pagos: 'registros', presupuesto: 'x_gasto', estadisticas: 'x_cifras' };
  function traducidas(l, pais) { var hay = suyas(pais).map(function (f) { return f.id; }), r = []; (l || []).forEach(function (id) { var x = hay.indexOf(id) >= 0 ? id : IGUAL[id]; if (x && hay.indexOf(x) >= 0 && r.indexOf(x) < 0) r.push(x); }); return r.length ? r.sort(function (a, b) { return hay.indexOf(a) - hay.indexOf(b); }) : porDefecto(pais); }
  function avisoPais(pais) {
    if (suyas(pais).length) return '<div class="ca-note cp-aviso"><span>País:</span> <b data-no-i18n>' + esc(c.pais.nombre(pais)) + '</b><p>Clío busca sola en las fuentes de este país. No verás datos de Chile.</p></div>';
    return esChile(pais) ? '' : '<div class="ca-note cp-aviso"><span>País:</span> <b data-no-i18n>' + esc(c.pais.nombre(pais)) + '</b><p>Clío todavía no busca sola en este país. Te lleva a sitios internacionales y tú guardas lo que encuentres. No verás datos de Chile.</p></div>';
  }
  function direccion(f, pal) { return f.url.replace('{iso}', S.inv.pais || P.BASE).replace('{pais}', encodeURIComponent(c.pais.nombre(S.inv.pais))).replace('{q}', encodeURIComponent(String(pal || '').replace(/[,;]+/g, ' ').trim())); }
  function fuente(id) { if (id === 'pegar') return PEGAR; var p = paisDe(); return (esChile(p) ? [] : suyas(p)).concat(fuentes || [], mundo).filter(function (f) { return f.id === id; })[0] || null; }
  // Las sanciones se buscan solas si esa función está activa en el panel de control; si no, se abre el sitio oficial.
  function cargarFuentes() {
    if (fuentes) return Promise.resolve();
    return Promise.all([api('/guia'), window.LDModulos ? LDModulos.listo : null]).then(function (r) {
      fuentes = r[0].fuentes; mundo = r[0].mundo || []; paises = r[0].paises || {};
      // Estas cuelgan de la investigación rápida: con ella en pausa, las que tienen sitio se abren a mano y las demás no se ofrecen.
      if (window.LDModulos && !LDModulos.activo('clio-rapida')) { fuentes.forEach(function (f) { if (ANTES.indexOf(f.id) < 0) f.auto = false; }); fuentes = fuentes.filter(function (f) { return f.auto || f.url; }); Object.keys(paises).forEach(function (p) { paises[p].fuentes = paises[p].fuentes.filter(function (f) { return f.id === 'prensa' || !f.auto; }); }); }
      fuentes.forEach(function (f) { if (f.id === 'snifa' && window.LDModulos && !LDModulos.activo('clio-sanciones')) f.auto = false; });
      return r[0];
    });
  }
  var ANTES = ['prensa', 'leyes', 'lobby', 'snifa'], SITIO = ['contraloria', 'compras', 'leychile', 'estadisticas', 'seia', 'aguas', 'consumo', 'salud', 'educacion', 'energia', 'finanzas', 'trabajo', 'presupuesto'];
  // Las fuentes duras van adelante; la prensa, al final. El orden lo manda el servidor (guia.js).
  function deDocs(f) { return f === 'oficiales' || f === 'estudios' || f === 'registros' || /^x_/.test(f) || SITIO.indexOf(f) >= 0; }
  function claves(txt) {
    var v = {};
    return String(txt || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/)
      .filter(function (w) { return w.length > 2 && VACIAS.indexOf(' ' + w + ' ') < 0 && !v[w] && (v[w] = 1); }).slice(0, 3);
  }
  function editable() { return S.inv && (S.inv.estado === 'borrador' || S.inv.estado === 'devuelta'); }
  function hechosDe(i, id) { return i.notas.filter(function (n) { return n.capa === 'HECHO' && n.pregunta_id === id; }); }
  function ajustar() { root.querySelectorAll('.ct-libre').forEach(c.crecer); }
  root.addEventListener('input', function (ev) { if (ev.target.classList.contains('ct-libre')) c.crecer(ev.target); });

  /* ---------- 1. Elegir las preguntas ---------- */
  // Lo que viene de una investigación rápida: se guarda en la pestaña hasta que la persona empieza, también si antes tiene que iniciar sesión.
  function recibir(t) { borrador = null; try { sessionStorage.removeItem('clio-guia'); sessionStorage.setItem('clio-traspaso', JSON.stringify(t)); } catch (e) { /* sin espacio: se parte solo con el tema */ } c.go('#tema/' + encodeURIComponent(t.q)); }
  function guardarBorrador() { try { sessionStorage.setItem('clio-guia', JSON.stringify(borrador)); } catch (e) {} }
  function vTema(q) { var aqui = location.hash; return LDModulos.listo.then(function () { if (location.hash === aqui) elegirTema(q); }); }
  function elegirTema(q) {
    var pais = c.pais.actual();
    q = String(q || '').replace(/\s+/g, ' ').trim().slice(0, 400);
    if (!q) return c.go('#');
    var previo = null, viene = null; try { previo = JSON.parse(sessionStorage.getItem('clio-guia')); viene = JSON.parse(sessionStorage.getItem('clio-traspaso')); } catch (e) {}
    if (viene && viene.q === q && (esChile(pais) || !!window.ClioPaquetes.de(pais)) && !(previo && previo.inquietud === q && previo.trae)) {
      borrador = { inquietud: q, pais: pais, origen: 'rapida', terminos: viene.terminos && viene.terminos.length ? viene.terminos : claves(q), trae: viene, preguntas: viene.preguntas.map(function (p) { return { id: p.id, base: null, texto: p.texto, fuentes: esChile(pais) ? p.fuentes : traducidas(p.fuentes, pais), si: true }; }) };
      guardarBorrador(); return cargarFuentes().then(function () { if (!esChile(pais)) borrador.preguntas.forEach(function (p, i) { p.fuentes = traducidas(viene.preguntas[i].fuentes, pais); }); guardarBorrador(); pintarElegir(); }).catch(function (e) { c.fallo(e, '#'); });
    }
    if (borrador && borrador.inquietud === q) previo = borrador;
    if (previo && (previo.pais || P.BASE) !== pais) previo = null;
    // Con sesión recién iniciada se vuelve a proponer, salvo que la persona ya haya cambiado algo.
    if (previo && previo.inquietud === q && (previo.origen === 'ia' || previo.trae || previo.tocado || !c.token())) { borrador = previo; return cargarFuentes().then(pintarElegir).catch(function (e) { c.fallo(e, '#'); }); }
    c.cargando('Pensando por dónde empezar…');
    var aqui = location.hash;
    Promise.all([cargarFuentes(), c.token() ? api('/guia', { method: 'POST', body: { inquietud: q, pais: pais } }).catch(function (e) { if (e.status === 400) throw e; return null; }) : null]).then(function (r) {
      return r[1] || api('/guia').then(function (d) { return { origen: 'base', motivo: c.token() ? 'ia' : 'cuenta', preguntas: esChile(pais) ? d.preguntas : ((d.paises && d.paises[pais] && d.paises[pais].preguntas) || d.preguntas_mundo || []).map(function (p) { return { id: p.id, texto: p.texto, fuentes: p.fuentes.filter(function (id) { return lista(pais).some(function (f) { return f.id === id; }); }) }; }), terminos: [] }; });
    }).then(function (d) {
      if (location.hash !== aqui) return;
      borrador = { inquietud: q, pais: pais, origen: d.origen, motivo: d.motivo || null, terminos: d.terminos.length ? d.terminos : claves(q),
        preguntas: d.preguntas.map(function (p) { return { id: p.id, base: d.origen === 'base' ? p.texto : null, texto: d.origen === 'base' ? T(p.texto) : p.texto, fuentes: p.fuentes, si: true }; }) };
      guardarBorrador(); pintarElegir();
    }).catch(function (e) { c.fallo(e, '#'); });
  }
  var MOTIVO = {
    cuenta: 'Estas preguntas sirven para cualquier tema. Si inicias sesión, Clío propone otras pensadas para el tuyo.',
    ia: 'La IA no respondió, así que estas preguntas sirven para cualquier tema. Puedes corregirlas a tu gusto.',
    limite: 'Llegaste al límite diario de propuestas con IA. Estas preguntas sirven para cualquier tema.'
  };
  function pintarElegir() {
    var b = borrador, n = b.preguntas.filter(function (p) { return p.si && p.texto.trim(); }).length;
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>¿Qué quieres averiguar?</h1>' +
      '<div class="ca-read-q" data-no-i18n>' + esc(b.inquietud) + '</div>' + avisoPais(b.pais) +
      (b.trae ? '<div class="ca-note ct-trae"><p><b>Te llevas lo que ya hiciste.</b> <span>Todo queda en tu cuaderno, con su fuente y su fecha.</span></p><ul>' + [['Piezas de tu puzzle:', cuantas(b.trae, 'HECHO')], ['Sospechas y respuestas tuyas:', cuantas(b.trae, 'PREGUNTA')], ['Lo que concluiste:', b.trae.conclusion ? 1 : 0]].filter(function (x) { return x[1]; }).map(function (x) { return '<li><span>' + x[0] + '</span> <b data-no-i18n>' + x[1] + '</b></li>'; }).join('') + '</ul></div>' : '') +
      (c.conIA() ? '<div class="ci-parte"><label class="ci-k" for="ctHip">¿Qué crees que está pasando? (opcional)</label><p class="ca-help">Es tu hipótesis: una explicación posible, no probada. Clío te ayudará a ponerla a prueba, también a descartarla.</p><textarea class="ct-libre" id="ctHip" rows="2" maxlength="600">' + esc(b.hipotesis || '') + '</textarea></div>' : '') +
      '<p class="ca-lead">' + (b.trae ? 'Estas son las preguntas de tu investigación rápida. Quita las que ya no te sirvan y agrega las que quieras profundizar.' : 'Estas preguntas son un punto de partida. Quita las que no te sirvan, corrígelas o agrega las tuyas. Clío todavía no ha buscado las respuestas.') + '</p>' +
      (b.origen === 'base' ? '<div class="ca-note">' + MOTIVO[b.motivo || 'ia'] + '</div>' : '') +
      '<ul class="ct-elegir">' + b.preguntas.map(function (p, k) {
        return '<li class="' + (p.si ? '' : 'is-no') + '"><input type="checkbox" id="ctSi' + k + '" data-ct-si="' + k + '"' + (p.si ? ' checked' : '') + ' aria-label="Incluir esta pregunta">' +
          '<div><textarea class="ct-libre" rows="1" maxlength="240" data-ct-q="' + k + '" aria-label="Pregunta">' + esc(p.texto) + '</textarea>' +
          '<p class="ca-help"><span>Dónde buscar:</span> ' + p.fuentes.map(function (id) { var f = fuente(id); return f ? '<span>' + esc(f.nombre) + '</span>' : ''; }).filter(Boolean).join(', ') + '</p></div></li>';
      }).join('') + '</ul>' +
      '<div class="ca-actions"><button class="clio-btn" data-ct="agregar">+ Agregar una pregunta</button></div>' +
      '<div class="ca-actions ct-fin">' + (c.token()
        ? '<button class="clio-btn clio-btn--primary" data-ct="empezar"' + (n ? '' : ' disabled') + '>Empezar la investigación</button>'
        : '<button class="clio-btn clio-btn--primary" data-act="login">Iniciar sesión para empezar</button>') +
      '</div>' +
      '<p class="ca-help">' + (c.token() ? 'Se guardará en tu cuenta. Solo tú podrás verla mientras no la envíes a revisión.' : 'La investigación se guarda en tu cuenta. Tus preguntas quedan aquí mientras tanto.') + '</p><p class="ca-save" id="ctMsg" aria-live="polite"></p></div>';
    ajustar();
  }

  function cuantas(t, capa) { return t.notas.filter(function (n) { return n.capa === capa; }).length; }
  // El traductor no entra en los campos de texto: al cambiar el idioma se reescriben las preguntas de siempre que nadie tocó.
  function idioma() {
    if (!borrador || borrador.tocado || !root.querySelector('.ct-elegir')) return;
    borrador.preguntas.forEach(function (p) { if (p.base) p.texto = T(p.base); }); guardarBorrador(); pintarElegir();
  }

  /* ---------- 2. Mesa de trabajo ---------- */
  function mesa() {
    var i = S.inv, M = c.material(), tab = S.tab === 'nb' || S.tab === 'vista' || (S.tab === 'mapa' && M.activa()) ? S.tab : 'exp', n = i.notas.length;
    function b(id, txt) { return '<button role="tab" data-tab="' + id + '" aria-selected="' + (tab === id) + '">' + txt + '</button>'; }
    root.innerHTML = '<div class="ca"><a class="ca-back" href="#mis">← Mis investigaciones</a>' +
      '<p class="ca-kicker"><span>Investigación desde una pregunta</span> · ' + (esChile(i.pais) ? '' : '<b data-no-i18n>' + esc(c.pais.nombre(i.pais)) + '</b> · ') + '<span class="ca-estado ca-estado--' + i.estado + '">' + c.ESTADOS[i.estado] + '</span></p>' +
      '<h1 data-no-i18n>' + esc(i.titulo || i.pregunta || i.guia.inquietud) + '</h1>' +
      '<div class="ca-fin"><a class="clio-btn" href="#contenido/inv/' + esc(i.id) + '">Crear contenido para redes</a>' + (editable() ? '<button class="clio-btn clio-btn--ghost" data-act="cerrar">Cerrar investigación</button>' : i.estado === 'cerrada' ? '<button class="clio-btn" data-act="reabrir">Reabrir para editar</button>' : '') + '</div>' + c.htmlParecidas() +
      '<div class="ca-tabs" role="tablist">' + b('exp', 'Preguntas') + b('vista', 'Panorama') + (M.activa() ? b('mapa', 'Mapa') : '') + b('nb', 'Cuaderno' + (n ? '<small>' + n + '</small>' : '')) + '</div>' + c.banda() + (tab === 'exp' || tab === 'nb' ? M.traer() : '') +
      '<div id="caPanel">' + (tab === 'nb' ? c.htmlCuaderno() : tab === 'vista' ? htmlPanorama(i) : tab === 'mapa' ? M.mapa(i) : htmlPreguntas(i)) + '</div>' + (tab === 'nb' ? '' : '<p class="ca-save" id="caSave" aria-live="polite"></p>') + '</div>';
    ajustar(); Pega.avisar();
  }
  function hechoHtml(n, quitar) {
    return '<li><span class="ca-date">' + (n.fecha_fuente ? c.fecha(n.fecha_fuente) : 'sin fecha') + '</span><span data-no-i18n>' + esc(n.texto || '—') + '</span>' +
      (n.url ? ' <a href="' + esc(/^https?:\/\//i.test(n.url) ? n.url : '#') + '" target="_blank" rel="noopener" data-no-i18n>' + esc(n.fuente || 'Fuente') + ' ↗</a>' : n.origen === 'documento' ? ' <strong>De un documento tuyo</strong>' : ' <span data-no-i18n>' + esc(n.fuente || '') + '</span> <strong>Por respaldar: falta el enlace</strong>') +
      (quitar && editable() ? ' <button class="ca-more" data-ct-quitar="' + esc(n.id) + '" aria-label="Quitar este hecho">Quitar</button>' : '') + '</li>';
  }
  var abiertos = {};   // preguntas cuyos hechos guardados están a la vista
  function htmlPreguntas(i) {
    var con = i.guia.preguntas.filter(function (p) { return hechosDe(i, p.id).length; }).length, ed = editable(), disp = lista(i.pais);
    var h = avisoPais(i.pais) + '<p class="ca-lead">Elige una pregunta y abre una fuente. Guarda solo lo que ayude a responderla: cada hecho queda con su enlace y su fecha.</p>' +
      '<p class="ca-muted">Preguntas con algún hecho guardado: ' + con + ' de ' + i.guia.preguntas.length + '</p>';
    i.guia.preguntas.forEach(function (p, k) {
      var hs = hechosDe(i, p.id), ab = panel && panel.p === p.id ? panel.f : null, otras = disp.filter(function (f) { return p.fuentes.indexOf(f.id) < 0; });
      var chip = function (f) { return f ? '<button class="ca-chip" data-ct-fuente="' + esc(p.id + ':' + f.id) + '" aria-expanded="' + (ab === f.id) + '" aria-pressed="' + (ab === f.id) + '">' + esc(f.nombre) + '</button>' : ''; };
      h += '<section class="ct-p" id="ct-' + esc(p.id) + '">' + (panel && panel.editar === p.id
        ? '<textarea class="ct-libre" rows="1" maxlength="240" data-ct-gq="' + k + '" aria-label="Pregunta">' + esc(p.texto) + '</textarea><div class="ca-actions"><button class="clio-btn" data-ct="listo">Listo</button>' + (i.guia.preguntas.length > 1 ? '<button class="clio-btn clio-btn--ghost" data-ct-borrar="' + esc(p.id) + '">Quitar la pregunta</button>' : '') + '</div>'
        : '<div class="ct-p-t"><h2 data-no-i18n>' + esc(p.texto) + '</h2>' + (ed ? '<button class="ca-more" data-ct-editar="' + esc(p.id) + '">Corregir</button>' : '') + '</div>') +
        (hs.length ? '<details class="ct-guardados" data-ct-g="' + esc(p.id) + '"' + (abiertos[p.id] ? ' open' : '') + '><summary class="ca-more">Guardados en tu cuaderno: ' + hs.length + '</summary><ul class="ct-hechos">' + hs.map(function (n) { return hechoHtml(n, true); }).join('') + '</ul></details>' : '<p class="ca-muted">Todavía sin hechos guardados.</p>');
      if (ed) h += '<p class="ct-pego"><button class="clio-btn" type="button" data-ct-fuente="' + esc(p.id) + ':pegar" aria-expanded="' + (ab === 'pegar') + '">Pegar lo que encontré</button></p>' + (ab === 'pegar' ? htmlPanel(p) : '');
      if (ed) h += c.material().activa() ? c.material().chips(p, disp, chip, ab) + (ab && ab !== 'pegar' ? htmlPanel(p) : '') : '<div class="ca-ex" role="group" aria-label="Dónde buscar">' + p.fuentes.map(function (id) { return chip(fuente(id)); }).join('') + '</div>' +
        '<details class="ct-mas"' + (ab && ab !== 'pegar' && p.fuentes.indexOf(ab) < 0 ? ' open' : '') + '><summary class="ca-more">Buscar en otra fuente</summary><div class="ca-ex">' + otras.map(chip).join('') + '</div></details>' +
        (ab && ab !== 'pegar' ? htmlPanel(p) : '');
      h += '</section>';
    });
    if (ed && i.guia.preguntas.length < 12) h += '<div class="ca-actions"><button class="clio-btn" data-ct="mas-pregunta">+ Agregar una pregunta</button></div>';
    return h;
  }
  var PERIODOS = [['90', 'Los últimos 3 meses'], ['240', 'Los últimos 8 meses'], ['fecha', 'Cerca de una fecha']];
  // Lo que la persona trae a mano (clio-pegar.js): el camino cuando Clío no puede consultar la fuente sola, y una segunda vía cuando sí puede.
  var PEGAR = { id: 'pegar', nombre: 'Pegar lo que encontré', para: 'De cualquier página, documento o registro.' };
  var Pega = window.ClioPegar({ esc: esc, root: root, inv: function () { return S.inv; }, panel: function () { return panel && panel.f ? panel : null; }, esChile: function () { return esChile(S.inv.pais); }, direccion: function (f) { return direccion(f, panel.palabras); }, fuentes: function () { return esChile(S.inv.pais) ? (fuentes || []).concat(mundo) : lista(S.inv.pais); }, fuente: fuente,
    cerrar: function () { panel = null; repintar(); }, guardar: function (l) { var p = panel.p; l.forEach(sumarHecho); panel = null; abiertos[p] = true; repintar(); var d = document.getElementById('ct-' + p); if (d) d.scrollIntoView({ block: 'start' }); } });
  function aMano(f) { return Pega.html(panel, f); }
  function htmlPanel(p) {
    var f = fuente(panel.f), h = '<div class="ca-nb-block" id="ctPanel"><h3>' + esc(f.nombre) + '</h3><p class="ca-muted">' + esc(f.para) + '</p>';
    if (!f.auto) {
      return h + aMano(f) + '</div>';
    }
    var libre = f.id === 'cifras', sinLugar = libre && !esChile(S.inv.pais);
    h += '<form id="ctBuscar">' + (sinLugar ? '<input type="hidden" id="ctPal" value="">' : '<label class="ca-lab" for="ctPal">' + (f.id === 'pagos' ? 'Empresas u organismos (hasta dos, separados por comas)' : libre ? 'Tu comuna (opcional)' : 'Palabras para buscar (separadas por comas)') + '</label><input type="text" id="ctPal" maxlength="200"' + (libre ? '' : ' required') + (f.id === 'pagos' ? ' placeholder="' + esc(T('Por ejemplo: Cenabast')) + '"' : '') + ' value="' + esc(panel.palabras) + '">');
    if (conPeriodo(f.id)) h += '<label class="ca-lab" for="ctPer">Período</label><select id="ctPer">' + PERIODOS.map(function (o) { return '<option value="' + o[0] + '"' + (panel.periodo === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
      '<div id="ctFechaC"' + (panel.periodo === 'fecha' ? '' : ' hidden') + '><label class="ca-lab" for="ctFecha">Fecha</label><input type="date" id="ctFecha" value="' + esc(panel.fecha || '') + '"><p class="ca-help">Se busca un mes y medio antes y después.</p></div>';
    h += '<div class="ca-actions"><button class="clio-btn clio-btn--primary" type="submit">Buscar</button><button class="clio-btn clio-btn--ghost" type="button" data-ct="cerrar-panel">Cerrar</button></div></form><div id="ctRes" aria-live="polite">' + htmlRes(p) + '</div>' + (f.url && f.id !== 'snifa' ? '<details class="ct-mas"><summary class="ca-more">Buscar a mano en el sitio oficial</summary>' + aMano(f) + '</details>' : '') + '</div>';
    return h;
  }
  function conPeriodo(id) { return id === 'prensa' || id === 'lobby'; }
  function uta(n) { return Number(n).toLocaleString('es-CL', { maximumFractionDigits: 1 }) + ' UTA'; }
  /* Resultados de las fuentes automáticas, llevados a una misma forma: qué guardar y qué mostrar. */
  function aItems(f, r) {
    if (f === 'prensa') return (r.articulos || []).map(function (a) {
      return { titulo: a.titulo, sub: a.medio, resumen: a.resumen, extracto: a.extracto, orden: a.orden, fecha: a.fecha, url: a.url, nota: { texto: 'Noticia: «' + a.titulo + '»', fuente: a.medio, tipo_fecha: a.tipo_fecha || null } };
    });
    if (f === 'lobby') return ((r.temas && r.temas.audiencias) || []).map(function (a) {
      return { menciona: a.menciona, rep: a.representados || '', titulo: a.autoridad, sub: a.asistentes, resumen: a.materia, fecha: a.fecha, url: a.url, nota: { texto: c.textoAudiencia(a), fuente: 'InfoLobby' } };
    });
    if (f === 'snifa') return (r.sanciones || []).map(function (a) {
      var h = a.hecho.length > 300 ? a.hecho.slice(0, 299) + '…' : a.hecho.replace(/\.$/, '');
      return { menciona: a.menciona, titulo: a.unidad, sub: a.titulares.concat(a.comunas, a.region || []).join(' · '), resumen: a.hecho, fecha: a.fecha, url: a.url, sancion: a,
        nota: { texto: 'Sanción ambiental firme a «' + a.unidad + '» (expediente ' + a.expediente + '), por: «' + h + '»' + (a.multa_uta ? '. Multa total del expediente: ' + uta(a.multa_uta) : ''), fuente: 'Superintendencia del Medio Ambiente' } };
    });
    if (deDocs(f)) return (r.docs || []).map(function (x) {
      return { titulo: x.titulo, sub: x.medio, resumen: (x.frase || '') + (x.aclara ? ' ' + x.aclara : ''), anio: x.anio, porque: x.porque, fecha: x.fecha, url: x.url, nota: { texto: (x.clase === 'estudio' ? 'Estudio' : 'Documento') + ': «' + x.titulo + '»' + (x.frase && x.frase !== x.titulo ? '. Dice: «' + x.frase.replace(/\.$/, '') + '»' : '') + (x.aclara ? '. ' + x.aclara : '') + (x.anio ? ' (' + x.fecha.slice(0, 4) + ')' : ''), fuente: x.medio } };
    });
    if (f === 'pagos') return ClioPeriodista.piezasPagos(r).map(function (p) { return { titulo: p.que, sub: p.cita, resumen: p.dice, pagos: p.pagos, fecha: p.f, url: p.url || r.url, nota: { texto: p.que + '. ' + p.cita, fuente: p.medio || 'Presupuesto Abierto' } }; });
    if (f === 'cifras') return (r.datos || []).map(function (x) { return { titulo: x.que, sub: x.cita, resumen: x.porque + ' ' + x.dice, anio: x.anio, fecha: x.fecha, url: x.url, nota: { texto: x.que + '. ' + x.cita, fuente: x.medio } }; });
    return (r.resultados || []).slice(0, 15).map(function (x) {
      return { titulo: x.titulo, sub: x.estado, parte: x.cobertura === 'parte', falta: x.no_menciona, exacta: x.exacta, votado: x.votado, fecha: x.fecha_ingreso, boletin: x.boletin, url: location.origin + '/api/clio/ley/' + encodeURIComponent(x.boletin),
        nota: { texto: 'Proyecto de ley «' + x.titulo + '» (boletín ' + x.boletin + ')', fuente: 'Cámara de Diputadas y Diputados' } };
    });
  }
  function discItems(r) {
    return (r.resultados || []).map(function (x) {
      return { disc: true, titulo: x.titulo, fecha: x.fecha, url: x.url, boletin: x.boletin,
        nota: { texto: 'Se mencionó «' + r.buscado + '» al tratar el proyecto «' + x.titulo + '» (boletín ' + x.boletin + ')', fuente: 'Biblioteca del Congreso Nacional' } };
    });
  }
  // Solo las cifras de lo que se investiga: el catastro de campamentos no responde por la cesantía.
  function queCifras(t, fuera) { if (fuera) return /j[oó]ven|juvenil|juventud/i.test(t) ? ['desempleo_juvenil', 'desempleo'] : ['desempleo']; var j = /desemple|cesant|desocup|empleo|sin trabajo/i.test(t), l = (j ? (/j[oó]ven|juvenil|juventud/i.test(t) ? ['desempleo_juvenil', 'desempleo'] : ['desempleo']) : []).concat(/campament|toma de terreno|vivienda/i.test(t) ? ['campamentos'] : []); return l.length ? l : ['campamentos', 'desempleo']; }
  // A dónde se pregunta en cada fuente. Aparte de la pantalla, porque la prueba de punta a punta usa esto mismo.
  function consulta(f, pal, tema, fe, dias, pais) { var q = consultaDe(f, pal, tema, fe, dias, !esChile(pais)); if (!esChile(pais)) { q.op = q.op || {}; q.op.pais = pais; if (!q.op.method) q.ruta += '&pais=' + pais; } return q; }
  function consultaDe(f, pal, tema, fe, dias, fuera) {
    var q = encodeURIComponent(pal), suelto = pal.replace(/[,;]/g, ' ');
    if (deDocs(f)) return { ruta: '/periodista/buscar', op: { method: 'POST', body: { tipo: f === 'oficiales' ? 'base' : f === 'estudios' ? 'estudio' : f === 'registros' ? 'registros' : 'sitio', sitio: f, puzzle: 'control', aFondo: true, pregunta: tema, caso: suelto } } };
    if (f === 'pagos') return { ruta: '/periodista/dinero', op: { method: 'POST', body: { empresas: pal.split(/[,;]/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 2), organismo: '' } } };
    if (f === 'cifras') return { ruta: '/periodista/datos', op: { method: 'POST', body: { datos: queCifras(tema + ' ' + pal, fuera), lugar: pal } } };
    return { ruta: f === 'leyes' ? '/buscar?q=' + encodeURIComponent(suelto) : f === 'prensa' ? '/prensa?fecha=' + fe + '&dias=' + dias + '&q=' + q : f === 'snifa' ? '/sanciones?temas=' + q : '/lobby?fecha=' + fe + '&dias=' + dias + '&temas=' + q };
  }
  var LIMITE = {
    oficiales: 'Un documento oficial dice lo que ese organismo afirma. Mira su fecha y si después cambió.',
    estudios: 'Un estudio mide lo que midió, en su lugar y su año. No siempre se puede aplicar a tu caso.',
    pagos: 'Recibir plata del Estado es legal. El registro dice cuánto y por qué, no si estuvo bien.',
    cifras: 'Una cifra del país o de una comuna no dice qué pasa en un caso concreto.',
    registros: 'Un registro dice qué se contrató o qué se propuso, no si estuvo bien. Abre la ficha para ver los detalles.',
    grupo: 'Clío buscó solo en estos sitios. Que no aparezca algo no significa que no exista.',
    sitio: 'Clío buscó solo en este organismo. Que no aparezca algo no significa que no exista.',
    prensa: 'Una noticia prueba que un medio publicó algo, no que lo publicado sea cierto.',
    lobby: 'Una reunión registrada es una coincidencia que vale la pena mirar, no una prueba de influencia.',
    snifa: 'Una sanción firme prueba el incumplimiento que describe, no que esa instalación sea la causa de todo el problema.',
    leyes: 'Que exista un proyecto no significa que sea ley. Abre su expediente para ver en qué quedó.'
  };
  function htmlSancion(a) {
    return '<p>' + (a.multa_uta ? '<span>Multa total del expediente:</span> <b data-no-i18n>' + uta(a.multa_uta) + '</b>' : '<span>Sin multa en dinero.</span>') +
      (a.multa_uta && /^pendiente/i.test(a.pago) ? ' <span>Figura como no pagada.</span>' : '') + '</p>' +
      (a.otros_hechos ? '<p><span>Otros hechos sancionados en la misma ficha:</span> <b data-no-i18n>' + a.otros_hechos + '</b></p>' : '') +
      (!a.titulares.length && a.personas ? '<p>No se muestra quién es el titular, porque puede ser una persona.</p>' : '');
  }
  // Segunda búsqueda, a pedido: dentro de lo que se discutió, no solo en los títulos.
  function htmlDisc() {
    var d = panel.disc, h = '<h4>En lo que se discutió en el Congreso</h4>';
    if (!d) return h + '<p class="ca-help">La búsqueda anterior solo revisa títulos. Esta busca dentro de las sesiones e informes de cada proyecto y puede tardar hasta un minuto.</p><button class="clio-btn" type="button" data-ct="discusiones">Buscar en las discusiones</button><div id="ctDisc" aria-live="polite">' + (panel.discError ? '<div class="ca-note ca-note--warn">' + esc(panel.discError) + '</div>' : '') + '</div>';
    h += '<p class="ca-help">Busqué: <b data-no-i18n>' + esc(d.buscado) + '</b></p>';
    if (!d.resultados.length) return h + '<p>No encontré menciones. Escribe las palabras con sus tildes o prueba con otras.</p>';
    return h + '<p class="ca-help">Que se haya mencionado al tratar un proyecto no significa que el proyecto trate de eso. Abre el documento para leer el contexto.</p>';
  }
  function htmlRes(p) {
    if (panel.error) return '<div class="ca-note ca-note--warn">' + esc(panel.error) + '</div>';
    if (!panel.items) return '';
    var r = panel.res, h = '<p class="ca-help">' + (LIMITE[panel.f] || (/^x_/.test(panel.f) ? LIMITE.grupo : LIMITE.sitio)) + '</p>';
    if (r.sitios && r.sitios.length) h += '<p class="ca-help"><span>Busqué en:</span> <span data-no-i18n>' + esc(r.sitios.join(', ')) + '</span></p>';
    if (r.sin && r.sin.length && !panel.items.length) h += '<div class="ca-note"><span>No aparece entre los mayores proveedores ni entre los organismos del gobierno central:</span> <b data-no-i18n>' + esc(r.sin.join(', ')) + '</b>. <span>Prueba con su nombre legal.</span></div>';
    if (r.fallas && r.fallas.length) h += '<div class="ca-note ca-note--warn">Una de las cifras no respondió. Intenta de nuevo en un rato.</div>';
    if (r.aviso) h += '<div class="ca-note">' + esc(r.aviso) + '</div>';
    if (r.en_ninguno && r.en_ninguno.length && panel.items.length) h += '<div class="ca-note">Ningún título de proyecto de ley menciona: <b data-no-i18n>' + esc(r.en_ninguno.join(', ')) + '</b></div>';
    if (r.copia) h += '<div class="ca-note ca-note--warn"><span>El registro de lobby no respondió ahora. Muestro la copia que Clío guardó el</span> <span data-no-i18n>' + c.fecha(r.copia) + '</span>.</div>';
    if (r.temas && r.temas.hay_mas) h += '<div class="ca-note">Muestro las más recientes. Hay más: acorta el período o usa palabras más precisas.</div>';
    if (panel.f === 'snifa') h += '<p class="ca-help"><span>Copia del registro oficial hecha el</span> <span data-no-i18n>' + c.fecha(r.copiado) + '</span>. <span>No incluye procedimientos en curso ni cargos absueltos.</span> <a href="https://snifa.sma.gob.cl/Sancionatorio" target="_blank" rel="noopener">Ver procedimientos en el sitio oficial ↗</a></p><p class="ca-help">UTA es la unidad tributaria anual, la medida con que se fijan estas multas.</p>' +
      (r.hay_mas ? '<div class="ca-note ca-note--warn">Hay más sanciones de las que muestro. Usa palabras más precisas.</div>' : '');
    if (!panel.items.length) h += panel.res && panel.res.estado === 'no_respondio' ? '<p>El registro público no respondió. No significa que no haya nada: intenta de nuevo en un rato.</p>' : panel.f === 'cifras' && !esChile(S.inv.pais) ? '<p>La cifra no llegó. Intenta de nuevo en un rato.</p>' : '<p>No encontré nada con esas palabras. Eso no prueba que no exista: prueba con otras palabras o con otro período.</p>';
    // Este registro se ordena por empresa y faena: los nombres ya están en lo que la persona guardó.
    if (!panel.items.length && panel.f === 'snifa') { var nom = nombresDe(S.inv).filter(function (x) { return x !== panel.palabras; }); h += '<p>Este registro se busca por el nombre de la empresa o de la faena, no por el río o la comuna.</p>' + (nom.length ? '<div class="ca-ex" role="group" aria-label="Nombres de tu cuaderno">' + nom.map(function (x) { return '<button type="button" class="ca-chip" data-ct-nombre="' + esc(x) + '" data-no-i18n>' + esc(x) + '</button>'; }).join('') + '</div>' : ''); }
    // Lo guardado sale de la lista: queda solo lo que todavía se puede agregar.
    var urls = {}; hechosDe(S.inv, p.id).forEach(function (n) { if (n.url) urls[n.url] = 1; });
    var ya = panel.items.filter(function (x) { return urls[x.url]; }).length;
    if (panel.items.length) h += '<p class="ca-help">Toca + para guardar en tu cuaderno lo que ayude a responder. Lo guardado sale de esta lista.</p>';
    if (ya) h += '<p class="ct-ya" role="status"><span>Guardaste de esta búsqueda: ' + ya + '</span> <button class="ca-more" type="button" data-tab="nb">Ver el cuaderno</button></p>';
    if (ya && ya === panel.items.length) h += '<p>Ya guardaste todo lo que encontré con esas palabras.</p>';
    panel.items.forEach(function (x, k) {
      if (x.disc && !(panel.items[k - 1] || {}).disc) h += htmlDisc();
      if (urls[x.url]) return;
      h += '<div class="ca-row"><div class="ca-row-main"><div class="ca-date">' + (x.anio ? esc(x.fecha.slice(0, 4)) : x.fecha ? c.fecha(x.fecha) : 'sin fecha') + '</div><a href="' + esc(x.url) + '" target="_blank" rel="noopener" data-no-i18n lang="es">' + esc(x.titulo) + ' ↗</a>' +
        (x.parte ? '<p>' + (x.falta && x.falta.length ? 'El título no menciona: <b data-no-i18n>' + esc(x.falta.join(', ')) + '</b>' : 'Coincide solo con una parte de tus palabras.') + '</p>' : '') +
        (x.menciona && x.menciona.length ? '<p>Menciona: <b data-no-i18n>' + esc(x.menciona.join(', ')) + '</b></p>' : '') + (x.sub ? '<p data-no-i18n lang="es">' + esc(x.sub) + '</p>' : '') + (x.resumen ? '<p data-no-i18n lang="es">' + esc(x.resumen) + '</p>' : '') + (x.sancion ? htmlSancion(x.sancion) : '') + (x.pagos && x.pagos.length ? '<details><summary class="ca-more">Ver los montos</summary><ul class="ct-hechos" data-no-i18n>' + x.pagos.map(function (y) { return '<li>' + esc(y[0]) + ': <b>' + esc(y[1]) + '</b></li>'; }).join('') + '</ul></details>' : '') +
        (x.boletin ? '<p><a href="#exp/' + encodeURIComponent(x.boletin) + '">Abrir su expediente en Clío</a></p>' : '') + (window.ClioTaller && x.url ? ClioTaller.boton({ tipo: 'pieza', pieza: { titulo: x.titulo, url: x.url, medio: x.nota && x.nota.fuente || '', fecha: x.fecha && !x.anio ? x.fecha : '' } }) : '') + '</div>' +
        '<button class="ca-pin" data-ct-guardar="' + k + '" aria-label="Guardar como hecho">+</button></div>';
    });
    if (window.ClioTaller && (r.q || r.descartadas)) h += '<details class="cp-det tl"><summary>Mira cómo se hizo esta búsqueda</summary><p><span>Buscó estas palabras:</span> <b data-no-i18n>' + esc(r.q || panel.palabras || '') + '</b></p>' + (r.sitios && r.sitios.length ? '<p><span>En estos sitios:</span> <span data-no-i18n>' + esc(r.sitios.join(', ')) + '</span></p>' : '') + (r.descartadas ? '<p><b>Lo que dejó fuera</b></p>' + ClioTaller.descartadas(r.descartadas) : '') + '<p>' + ClioTaller.boton({ tipo: 'falta' }) + '</p></details>';
    if (panel.f === 'leyes' && !panel.items.some(function (x) { return x.disc; })) h += htmlDisc();
    if (r.sin_fecha && r.sin_fecha.length) h += '<details><summary class="ca-more">Noticias sin fecha verificable</summary><ul class="ct-hechos">' + r.sin_fecha.map(function (a) { return '<li><a href="' + esc(a.url) + '" target="_blank" rel="noopener" data-no-i18n>' + esc(a.titulo) + ' ↗</a></li>'; }).join('') + '</ul></details>';
    if (r.guiadas && !panel.items.length) h += '<p class="ca-help">También puedes buscar a mano:</p><div class="ca-ex">' + r.guiadas.map(function (g) { return '<a class="ca-chip" href="' + esc(g.url) + '" target="_blank" rel="noopener">' + esc(g.nombre) + ' ↗</a>'; }).join('') + '</div>';
    return h;
  }

  /* ---------- Panorama: lo que falta primero y después lo reunido, en una línea de tiempo ---------- */
  var TIPOS = { prensa: 'Prensa', oficial: 'Organismo público', estudio: 'Estudio', pago: 'Pagos del Estado', congreso: 'Congreso', lobby: 'Lobby', sancion: 'Sanción', documento: 'Tu documento', otra: 'Otra fuente' };
  function esOficial(u) { var x = S.inv && !esChile(S.inv.pais) && window.ClioPaquetes.de(S.inv.pais), h = (u.match(/^https?:\/\/([^\/]+)/) || [])[1]; return !!(x && h && Object.keys(x.oficiales).some(function (d) { return h === d || h.slice(-d.length - 1) === '.' + d; })); }
  function tipoDe(n) {
    var u = String(n.url || '');
    return n.origen === 'documento' ? 'documento' : /infolobby|leylobby/i.test(u) || n.fuente === 'InfoLobby' ? 'lobby' : /snifa\.sma/i.test(u) ? 'sancion' : /bcn\.cl|camara\.cl|senado\.cl|\/api\/clio\/ley\//i.test(u) ? 'congreso' : /presupuestoabierto|mercadopublico/i.test(u) ? 'pago' : /\.gob\.cl|contraloria\.cl|sec\.cl|cne\.cl|sernac\.cl|cmfchile\.cl|fonasa\.cl|supereduc\.cl|mineduc\.cl|chilecompra\.cl/i.test(u) ? 'oficial' : /^Estudio: /.test(n.texto) ? 'estudio' : !n.tipo_fecha && esOficial(u) ? 'oficial' : n.tipo_fecha ? 'prensa' : 'otra';
  }
  function puntoHtml(n) {
    var t = tipoDe(n), tx = String(n.texto || '—'), largo = tx.length > 150;
    return '<li class="ct-pt ct-pt--' + t + '"><p class="ct-pt-m"><span>' + (n.fecha_fuente ? c.fecha(n.fecha_fuente) : 'sin fecha') + '</span> <span class="ct-tipo">' + TIPOS[t] + '</span></p>' +
      (largo ? '<details><summary data-no-i18n>' + esc(tx.slice(0, 140).replace(/\s+\S*$/, '')) + '…</summary><p data-no-i18n>' + esc(tx) + '</p></details>' : '<p data-no-i18n>' + esc(tx) + '</p>') +
      (n.url ? '<a href="' + esc(/^https?:\/\//i.test(n.url) ? n.url : '#') + '" target="_blank" rel="noopener" data-no-i18n>' + esc(n.fuente || 'Fuente') + ' ↗</a>' : n.origen === 'documento' ? '<strong>De un documento tuyo</strong>' : '<strong>Falta el enlace</strong>') + '</li>';
  }
  function htmlPanorama(i) {
    var hs = i.notas.filter(function (n) { return n.capa === 'HECHO'; }), con = hs.filter(function (n) { return n.fecha_fuente; }).sort(function (a, b) { return a.fecha_fuente.localeCompare(b.fecha_fuente); });
    var sin = hs.filter(function (n) { return !n.fecha_fuente; }), hip = i.notas.filter(function (n) { return n.capa === 'HIPOTESIS'; });
    var faltan = i.guia.preguntas.filter(function (p) { return !hechosDe(i, p.id).length; }), h = '', anio = null;
    if (!hs.length) h += '<p class="ca-lead">Aquí verás en orden lo que vayas guardando, y qué falta por responder.</p>';
    if (hip.length > (c.conIA() ? 1 : 0)) h += '<h2>Hipótesis (no probadas)</h2>' + hip.map(function (n) { return '<div class="ca-nota ca-nota--HIPOTESIS" data-no-i18n>' + esc(n.texto) + '</div>'; }).join('');
    if (faltan.length) h += '<details class="ct-falta"' + (hs.length ? '' : ' open') + '><summary>Preguntas sin responder: ' + faltan.length + '</summary><ul class="ct-faltan">' + faltan.map(function (p) { return '<li><a href="#" data-ct-ir="' + esc(p.id) + '" data-no-i18n>' + esc(p.texto) + '</a></li>'; }).join('') + '</ul></details>';
    if (hs.length) h += '<h2>Lo que consta, en orden</h2><p class="ca-muted">Que algo haya pasado antes no prueba que causó lo que vino después.</p>';
    con.forEach(function (n) {
      var a = n.fecha_fuente.slice(0, 4);
      if (a !== anio) { h += (anio ? '</ul>' : '') + '<h3 class="ct-anio" data-no-i18n>' + a + '</h3><ul class="ct-tiempo">'; anio = a; }
      h += puntoHtml(n);
    });
    if (anio) h += '</ul>';
    if (sin.length) h += '<h2>Hechos sin fecha</h2><ul class="ct-tiempo">' + sin.map(puntoHtml).join('') + '</ul>';
    if (hs.length && !hip.length && !c.conIA()) h += '<p class="ca-help">Si tienes una explicación posible, anótala como hipótesis en el cuaderno. Así no se mezcla con los hechos.</p>';
    return h;
  }
  // Campos que solo tiene un hecho de esta clase de investigación, dentro del cuaderno.
  function camposNota(n, k, dis) {
    if (n.capa !== 'HECHO') return '';
    return '<label class="ca-lab" for="ctNf' + k + '">Fecha del documento (si la tiene)</label><input type="date" id="ctNf' + k + '" data-nf="fecha_fuente" data-n="' + k + '" value="' + esc(n.fecha_fuente || '') + '"' + dis + '>' +
      '<label class="ca-lab" for="ctNp' + k + '">Ayuda a responder</label><select id="ctNp' + k + '" data-nf="pregunta_id" data-n="' + k + '"' + dis + '><option value="">Ninguna pregunta en particular</option>' +
      S.inv.guia.preguntas.map(function (p) { return '<option data-no-i18n value="' + esc(p.id) + '"' + (n.pregunta_id === p.id ? ' selected' : '') + '>' + esc(p.texto) + '</option>'; }).join('') + '</select>';
  }
  /* Lectura: los hechos bajo la pregunta que ayudan a responder. */
  function lectura(i) {
    var g = i.guia || { preguntas: [] }, ids = g.preguntas.map(function (p) { return p.id; }), h = '<h2>Lo que se encontró</h2>';
    g.preguntas.forEach(function (p) {
      var hs = hechosDe(i, p.id);
      h += '<h3 data-no-i18n>' + esc(p.texto) + '</h3>' + (hs.length ? '<ul class="ct-hechos">' + hs.map(function (n) { return hechoHtml(n); }).join('') + '</ul>' : '<p class="ca-muted">Quedó sin respuesta.</p>');
    });
    var otros = i.notas.filter(function (n) { return n.capa === 'HECHO' && ids.indexOf(n.pregunta_id) < 0; });
    if (otros.length) h += '<h3>Otros hechos encontrados</h3><ul class="ct-hechos">' + otros.map(function (n) { return hechoHtml(n); }).join('') + '</ul>';
    return h;
  }

  /* ---------- acciones ---------- */
  function repintar() { var y = window.scrollY; mesa(); c.verParecidas(); window.scrollTo(0, y); }
  function hoy(menos) { var d = new Date(); d.setDate(d.getDate() - (menos || 0)); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  // Nombres propios de dos palabras que se repiten en el cuaderno: casi siempre la empresa o la faena.
  function nombresDe(i) {
    var n = {}; (i && i.notas || []).filter(function (x) { return x.capa === 'HECHO'; }).forEach(function (x) { var v = {}; (String(x.texto).match(/[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,} [A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}/g) || []).forEach(function (y) { if (!v[y] && !/^(Superint|Direcci|Ministeri|Contralor|Subsecret|Municipal|Universidad|Biblioteca|Comisi|Servicio|Registro|Viña|San |Santa |Lo |La |El |Los |Las |Un |Una )/.test(y + ' ')) { v[y] = 1; n[y] = (n[y] || 0) + 1; } }); });
    var l = Object.keys(n).sort(function (a, b) { return n[b] - n[a]; }); return l.filter(function (x) { return n[x] > 1; }).concat(l.filter(function (x) { return n[x] === 1; })).slice(0, 3);
  }
  function idNuevo(pre) { return pre + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  function notaDe(x) { return { texto: x.nota.texto, url: x.url, fuente: x.nota.fuente, fecha: x.anio ? null : x.fecha, tipo_fecha: x.nota.tipo_fecha }; }
  function sumarHecho(o) {
    S.inv.notas.push({ id: idNuevo('n'), capa: 'HECHO', texto: o.texto, url: o.url, fuente: o.fuente, fecha_fuente: o.fecha || null, tipo_fecha: o.tipo_fecha || null, contraste: '', pregunta_id: panel.p });
    c.guardar(true);
  }
  function guardarGuia() {
    var s = document.getElementById('caSave'), i = S.inv; if (s) s.textContent = 'Guardando…';
    return api('/investigaciones/' + i.id, { method: 'PUT', body: { guia: i.guia } })
      .then(function () { var s2 = document.getElementById('caSave'); if (s2) s2.textContent = 'Guardado en tu cuenta'; })
      .catch(function (e) { var s3 = document.getElementById('caSave'); if (s3) s3.textContent = 'No se pudo guardar: ' + LDEspera.texto(e); });
  }
  root.addEventListener('input', function (ev) {
    var t = ev.target;
    if (t.hasAttribute('data-ct-q')) { borrador.preguntas[+t.getAttribute('data-ct-q')].texto = t.value; borrador.tocado = true; guardarBorrador(); }
    else if (t.id === 'ctHip') { borrador.hipotesis = t.value; borrador.tocado = true; guardarBorrador(); }
    else if (t.hasAttribute('data-ct-gq')) S.inv.guia.preguntas[+t.getAttribute('data-ct-gq')].texto = t.value;
    else if (t.id === 'ctPer') { panel.periodo = t.value; document.getElementById('ctFechaC').hidden = t.value !== 'fecha'; }
  });
  root.addEventListener('toggle', function (ev) { var d = ev.target; if (d.matches && d.matches('details[data-ct-g]')) abiertos[d.getAttribute('data-ct-g')] = d.open; }, true);
  root.addEventListener('change', function (ev) {
    var t = ev.target; if (!t.hasAttribute('data-ct-si')) return;
    borrador.preguntas[+t.getAttribute('data-ct-si')].si = t.checked; borrador.tocado = true; guardarBorrador();
    t.closest('li').classList.toggle('is-no', !t.checked);
    var b = root.querySelector('[data-ct=empezar]'); if (b) b.disabled = !borrador.preguntas.some(function (p) { return p.si && p.texto.trim(); });
  });
  root.addEventListener('click', function (ev) { var t = ev.target.closest('[data-ct-nombre]'), i = document.getElementById('ctPal'); if (!t || !i) return; i.value = t.getAttribute('data-ct-nombre'); i.form.querySelector('[type=submit]').click(); });
  root.addEventListener('submit', function (ev) {
    if (ev.target.id !== 'ctBuscar') return;
    ev.preventDefault();
    var p = panel, pal = document.getElementById('ctPal').value.trim(), fe = '', dias = 45; if (!pal && p.f !== 'cifras') return;
    p.palabras = pal; p.items = p.error = p.res = p.disc = p.discError = null;
    if (conPeriodo(p.f)) {
      p.periodo = document.getElementById('ctPer').value; p.fecha = document.getElementById('ctFecha').value;
      if (p.periodo === 'fecha') { fe = p.fecha; if (!fe) { document.getElementById('ctFecha').focus(); return; } } else { dias = +p.periodo / 2; fe = hoy(dias); }
    }
    var q = consulta(p.f, pal, S.inv.guia.inquietud, fe, dias, S.inv.pais), cu = deDocs(p.f);
    ev.target.querySelector('[type=submit]').disabled = true;
    LDEspera.en(document.getElementById('ctRes'), 'buscar', p.f === 'registros' ? 'Consultando los registros públicos…' : p.f === 'prensa' ? 'Buscando en el archivo de noticias (puede tardar hasta un minuto)…' : p.f === 'lobby' ? 'Consultando el registro de lobby…' : p.f === 'snifa' ? 'Buscando en las sanciones ambientales…' : cu ? 'Buscando y abriendo cada documento para comprobar su fecha…' : p.f === 'pagos' ? 'Revisando los pagos que registra el Estado (puede tardar hasta un minuto)…' : p.f === 'cifras' ? 'Pidiendo las cifras oficiales…' : 'Consultando al Congreso…');
    api(q.ruta, q.op).then(function (r) { if (r.temas && r.temas.error) throw new Error('InfoLobby no respondió. Intenta de nuevo en un rato.'); p.res = r; p.items = aItems(p.f, r); }).catch(function (e) { p.error = LDEspera.texto(e); })
      .then(function () { if (panel === p && S.inv && S.tab === 'exp' && document.getElementById('ctPanel')) repintar(); });
  });
  root.addEventListener('click', function (ev) {
    var ir = ev.target.closest('[data-ct-ir]');
    if (ir) { ev.preventDefault(); S.tab = 'exp'; mesa(); var d = document.getElementById('ct-' + ir.getAttribute('data-ct-ir')); if (d) d.scrollIntoView({ block: 'start' }); return; }
    var t = ev.target.closest('button'); if (!t || !root.contains(t)) return;
    var a = t.getAttribute('data-ct');
    if (a === 'agregar') { borrador.preguntas.push({ id: idNuevo('q'), texto: '', fuentes: porDefecto(borrador.pais), si: true }); borrador.tocado = true; pintarElegir(); var l = root.querySelectorAll('[data-ct-q]'); l[l.length - 1].focus(); return; }
    if (a === 'empezar') {
      t.disabled = true; var m = document.getElementById('ctMsg');
      api('/investigaciones', { method: 'POST', body: { hipotesis: borrador.hipotesis || '', notas: borrador.trae ? borrador.trae.notas : [], conclusion: borrador.trae ? borrador.trae.conclusion : '', pais: borrador.pais || P.BASE, guia: { inquietud: borrador.inquietud, terminos: borrador.terminos, preguntas: borrador.preguntas.filter(function (p) { return p.si && p.texto.trim(); }) } } })
        .then(function (inv) { borrador = null; panel = null; try { sessionStorage.removeItem('clio-guia'); sessionStorage.removeItem('clio-traspaso'); } catch (e) {} S.tab = 'exp'; location.replace('#inv/' + inv.id); })
        .catch(function (e) { t.disabled = false; m.textContent = LDEspera.texto(e); });
      return;
    }
    if (!S.inv || !S.inv.guia) return;
    if (t.hasAttribute('data-ct-fuente')) {
      var x = t.getAttribute('data-ct-fuente').split(':');
      if (panel && panel.p === x[0] && panel.f === x[1]) panel = null;
      else panel = { p: x[0], f: x[1], palabras: x[1] === 'pagos' || x[1] === 'cifras' ? '' : (S.inv.guia.terminos.length ? S.inv.guia.terminos : claves(S.inv.guia.inquietud)).join(', '), periodo: '240', fecha: '' };
      repintar(); var pn = document.getElementById('ctPanel'); if (pn) pn.scrollIntoView({ block: 'nearest' }); return;
    }
    if (a === 'cerrar-panel') { panel = null; repintar(); return; }
    if (a === 'discusiones') {
      var pd = panel; t.disabled = true; pd.discError = null;
      LDEspera.en(document.getElementById('ctDisc'), 'buscar', 'Buscando en las discusiones del Congreso (puede tardar hasta un minuto)…');
      api('/discusiones?q=' + encodeURIComponent(pd.palabras)).then(function (r) {
        pd.disc = r;
        pd.items = pd.items.concat(discItems(r));
      }).catch(function (e) { pd.discError = LDEspera.texto(e); })
        .then(function () { if (panel === pd && S.inv && S.tab === 'exp' && document.getElementById('ctPanel')) repintar(); });
      return;
    }
    if (!editable()) return;
    if (t.hasAttribute('data-ct-guardar')) { sumarHecho(notaDe(panel.items[+t.getAttribute('data-ct-guardar')])); repintar(); }
    else if (t.hasAttribute('data-ct-quitar')) { var id = t.getAttribute('data-ct-quitar'); if (!confirm(T('¿Quitar este hecho?'))) return; S.inv.notas = S.inv.notas.filter(function (n) { return n.id !== id; }); repintar(); c.guardar(true); }
    else if (t.hasAttribute('data-ct-editar')) { panel = { editar: t.getAttribute('data-ct-editar') }; repintar(); var ed = root.querySelector('[data-ct-gq]'); if (ed) ed.focus(); }
    else if (a === 'mas-pregunta') { var q = { id: idNuevo('q'), texto: '', fuentes: porDefecto(S.inv.pais) }; S.inv.guia.preguntas.push(q); panel = { editar: q.id }; repintar(); var e2 = root.querySelector('[data-ct-gq]'); if (e2) e2.focus(); }
    else if (a === 'listo' || t.hasAttribute('data-ct-borrar')) {
      var bo = t.getAttribute('data-ct-borrar'), g = S.inv.guia;
      if (bo && hechosDe(S.inv, bo).length && !confirm(T('Sus hechos seguirán en el cuaderno. ¿Quitar la pregunta?'))) return;
      g.preguntas = g.preguntas.filter(function (p) { return p.id !== bo && p.texto.trim().length >= 5; });
      if (!g.preguntas.length) { g.preguntas = [{ id: idNuevo('q'), texto: g.inquietud.slice(0, 240), fuentes: porDefecto(S.inv.pais) }]; }
      panel = null; repintar(); guardarGuia();
    }
  });

  // Lo que acompaña a una sugerencia, si la persona quiere: su pregunta y los títulos de la última búsqueda.
  function contexto() {
    if (!S.inv || !S.inv.guia) return null; var r = panel && panel.res || {};
    return { pais: S.inv.pais || 'CL', pregunta: S.inv.guia.inquietud, mostro: (panel && panel.items || []).slice(0, 14).map(function (x) { return x.titulo; }), descarto: (r.descartadas || []).slice(0, 14).map(function (x) { return { t: x.t, r: x.r }; }) };
  }
  return { contexto: contexto, fuente: fuente, claves: claves, hoy: hoy, aItems: aItems, consulta: consulta, notaDe: notaDe, discItems: discItems, LIMITE: LIMITE, vTema: vTema, recibir: recibir, idioma: idioma, mesa: mesa, camposNota: camposNota, lectura: lectura, preparar: function () { panel = null; return cargarFuentes().then(function () { var x = editable() && S.inv.guia && Pega.pendiente(); if (x && S.inv.guia.preguntas.some(function (p) { return p.id === x.p; }) && fuente(x.f)) panel = { p: x.p, f: x.f, palabras: x.f === 'pagos' || x.f === 'cifras' ? '' : claves(S.inv.guia.inquietud).join(', '), periodo: '240', fecha: '' }; }); } };
};

/* =========================================================
   Clío v0.1 · Investigación pública de la trazabilidad de las leyes
   Contrato: docs/clio/CONTRATO_CLIO_v0.md
   Principios: una pista a la vez, empezar por una pregunta,
   cada pista termina en un desafío, lo oscuro también se muestra.
   ========================================================= */
(function () {
  'use strict';

  // Sin «id», el caso del agua; con «id», una investigación publicada por una persona. La presentación es la misma (clio-publicada.js).
  var EXPEDIENTE_URL = '/assets/data/clio/cl-7543-12.json', Pub = window.ClioPublicada, ID = (location.search.match(/[?&]id=([a-f0-9]{24})(?:&|$)/) || [])[1] || '';
  var root = document.getElementById('clio');
  var sheet = document.getElementById('clioSheet');
  var E = null;               // expediente cargado
  var byId = {};              // índice de hitos y votaciones
  var state = { view: 'portada', i: 0, tab: 'hipotesis' };
  var NB_KEY = 'clio.cuaderno.';
  var nb = { pistas: {}, hipotesis: null, notaHipotesis: '' };

  /* ---------- utilidades ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function fecha(iso, precision) {
    if (!iso) return 'sin fecha';
    var p = iso.split('-');
    if (precision === 'anio') return p[0];
    if (precision === 'mes') return MESES[+p[1] - 1] + ' de ' + p[0];
    return (+p[2]) + ' de ' + MESES[+p[1] - 1] + ' de ' + p[0];
  }
  function t(iso) { return new Date(iso + 'T12:00:00Z').getTime(); }
  function meses(a, b) { return Math.round((t(b) - t(a)) / (1000 * 60 * 60 * 24 * 30.4375)); }
  function pct(v) { var tot = v.a_favor + v.en_contra + (v.abstencion || 0); return Math.round(100 * v.a_favor / tot); }
  var CAPA_TXT = { HECHO: 'Hecho', PATRON: 'Patrón', HIPOTESIS: 'Hipótesis', OPACIDAD: 'Zona oscura' };
  function capa(c) { return '<span class="capa capa--' + c + '">' + CAPA_TXT[c] + '</span>'; }

  /* ---------- cuaderno (persistencia ligera por visitante) ---------- */
  function nbLoad() {
    try { var raw = localStorage.getItem(NB_KEY + E.meta.id); if (raw) nb = JSON.parse(raw); } catch (e) { /* sin almacenamiento: queda en memoria */ }
    nb.pistas = nb.pistas || {};
  }
  function nbSave() {
    try { localStorage.setItem(NB_KEY + E.meta.id, JSON.stringify(nb)); } catch (e) { /* ignorar */ }
    updateFab();
  }
  function nbCount() { return Object.keys(nb.pistas).length + (nb.hipotesis ? 1 : 0); }

  /* ---------- glosario a un toque ---------- */
  function conGlosario(texto) {
    var html = esc(texto);
    var tokens = [];
    var pares = [];
    (E.glosario || []).forEach(function (g) {
      (g.buscar || [g.termino]).forEach(function (a) { pares.push({ alias: a, termino: g.termino }); });
    });
    pares.sort(function (a, b) { return b.alias.length - a.alias.length; });
    var usados = {};
    pares.forEach(function (p) {
      if (usados[p.termino]) return;
      var rx = new RegExp('(^|[^\\wáéíóúñÁÉÍÓÚÑ])(' + p.alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![\\wáéíóúñ])', 'i');
      var m = html.match(rx);
      if (!m) return;
      usados[p.termino] = true;
      var n = tokens.length;
      tokens.push('<button type="button" class="clio-term" data-term="' + esc(p.termino) + '">' + m[2] + '</button>');
      html = html.replace(rx, m[1] + '\u0000' + n + '\u0000');
    });
    return html.replace(/\u0000(\d+)\u0000/g, function (_, n) { return tokens[+n]; });
  }

  /* ---------- hoja inferior ---------- */
  var sheetOpener = null;
  function openSheet(titulo, cuerpoHtml, opener) {
    document.getElementById('clioSheetTitle').textContent = titulo;
    document.getElementById('clioSheetBody').innerHTML = cuerpoHtml;
    sheet.hidden = false;
    sheetOpener = opener || null;
    document.getElementById('clioSheetClose').focus();
  }
  function closeSheet() {
    if (sheet.hidden) return;
    sheet.hidden = true;
    if (sheetOpener && document.body.contains(sheetOpener)) sheetOpener.focus();
  }

  /* ---------- piezas visuales ---------- */
  function voteBar(v) {
    if (v.unanimidad && v.a_favor == null) {
      return '<p class="clio-people">Aprobado por unanimidad. El total de votos no consta en las fuentes revisadas.</p>';
    }
    function cuadros(n, clase) { return new Array((n || 0) + 1).join('<i class="' + clase + '"></i>'); }
    return '<div class="clio-cuadros" role="img" aria-label="' + v.a_favor + ' a favor, ' + v.en_contra + ' en contra, ' + (v.abstencion || 0) + ' abstenciones">' +
      cuadros(v.a_favor, 'vf') + cuadros(v.en_contra, 'vc') + cuadros(v.abstencion, 'va') + '</div>' +
      '<div class="clio-votelegend"><span><i style="background:var(--c-favor)"></i>' + v.a_favor + ' a favor</span>' +
      '<span><i style="background:var(--c-contra)"></i>' + v.en_contra + ' en contra</span>' +
      '<span><i style="background:var(--c-abst)"></i>' + (v.abstencion || 0) + ' abstenciones</span></div>';
  }

  // Una casilla por pista. Las que caen en una zona oscura van achuradas.
  function timeline(actual) {
    var casillas = E.hitos.map(function (h, i) {
      var zonas = (E.opacidad || []).filter(function (o) { return t(h.fecha) >= t(o.desde) && t(h.fecha) < t(o.hasta); });
      var cls = 'clio-dot' + (h.capa === 'OPACIDAD' || zonas.length ? ' is-zona' : '') + (i === actual ? ' is-current' : (i < actual ? ' is-seen' : '')) + (nb.pistas[h.id] ? ' is-saved' : '');
      return '<button type="button" class="' + cls + '" data-go="' + i + '" aria-label="Pista ' + (i + 1) + ': ' + esc(h.titulo) + '"' + (zonas.length ? ' title="' + esc(zonas[0].titulo) + '"' : '') + (i === actual ? ' aria-current="step"' : '') + '></button>';
    }).join('');
    return '<div class="clio-timeline" style="--n:' + E.hitos.length + '">' + casillas + '</div>';
  }
  function anio(h) { return '<span class="clio-anio" data-no-i18n>' + (h.fecha || '').slice(0, 4) + '</span>'; }
  function nivel(n) { return '<span class="cl-nivel cl-nivel--' + n + '">' + Pub.NIVEL[n] + '</span>'; }
  function cabecera(dentro, clase) { return '<header class="cl-cab' + (clase ? ' ' + clase : '') + '"><div class="cl-w">' + dentro + '</div></header>'; }
  function leyenda() {
    return '<ul class="cl-leyenda"><li>' + capa('HECHO') + ' Consta en una fuente que puedes abrir.</li><li>' + capa('PATRON') + ' Un cálculo con esos hechos. Siempre da lo mismo.</li>' +
      '<li>' + capa('HIPOTESIS') + ' Una explicación posible. No está probada.</li><li>' + capa('OPACIDAD') + ' Información que no existe o no es pública.</li></ul>';
  }
  function tablaVotaciones(actual) {
    function n(x) { return x == null ? '<td class="n">s/d</td>' : '<td class="n" data-no-i18n>' + x + '</td>'; }
    return '<section class="cl-vot"><h2>Las cinco votaciones</h2><table><thead><tr><th scope="col" class="cl-pc">Fecha</th><th scope="col">Dónde</th><th scope="col" class="cl-pc">Qué se votó</th>' +
      '<th scope="col" class="n">A favor</th><th scope="col" class="n">En contra</th><th scope="col" class="n">Abst.</th><th scope="col" class="n">Apoyo</th></tr></thead><tbody>' +
      E.votaciones.map(function (v) {
        var f = '<span data-no-i18n>' + v.fecha.split('-').reverse().join('-') + '</span>';
        return '<tr' + (v.id === actual ? ' class="is-on" aria-current="true"' : '') + '><td class="cl-pc">' + f + '</td><td><span>' + esc(v.instancia) + '</span><small class="cl-tel">' + f + '</small></td><td class="cl-pc">' + esc(v.objeto) + '</td>' +
          n(v.a_favor) + n(v.en_contra) + n(v.abstencion) + (v.a_favor == null ? '<td class="n es-total">Unanimidad</td>' : '<td class="n es-total" data-no-i18n>' + pct(v) + '%</td>') + '</tr>';
      }).join('') + '</tbody></table></section>';
  }

  function fuentesHtml(ids) {
    if (!ids || !ids.length) return '';
    var items = ids.map(function (f) {
      var s = E.fuentes[f];
      if (!s) return '';
      return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.titulo) + '</a> · ' + esc(s.medio) + (s.oficial ? '<span class="clio-official">OFICIAL</span>' : '') + '</li>';
    }).join('');
    return '<details class="clio-sources" open><summary>Fuentes (' + ids.length + ')</summary><ul>' + items + '</ul></details>';
  }

  function zonasDe(h) {
    return (E.opacidad || []).filter(function (o) {
      if (o.tipo === 'deliberacion') return false;
      var dentro = t(h.fecha) >= t(o.desde) && t(h.fecha) < t(o.hasta);
      if (!dentro) return false;
      return o.tipo === 'lobby' || !!h.votacion;
    });
  }

  /* ---------- patrones (deterministas, calculados aquí desde los hechos) ---------- */
  function patronConsenso() {
    var a = byId.v02, b = byId.v04;
    return { a: pct(a), b: pct(b), votantesA: a.a_favor + a.en_contra + a.abstencion, votantesB: b.a_favor + b.en_contra + b.abstencion };
  }
  function patronEtapas() {
    return [
      { n: 'Cámara', m: meses(byId.h02.fecha, byId.h07.fecha), c: 's1' },
      { n: 'Senado', m: meses(byId.h07.fecha, byId.h10.fecha), c: 's2' },
      { n: 'Acuerdo', m: meses(byId.h10.fecha, byId.h12.fecha), c: 's3' }
    ];
  }
  function patronAjustes() {
    var pub = byId.h13.fecha;
    var mods = E.hitos.filter(function (h) { return h.tipo === 'modificacion' && t(h.fecha) > t(pub); });
    var ultimo = mods[mods.length - 1].fecha;
    return { n: mods.length, anios: (meses(pub, ultimo) / 12).toFixed(1).replace('.', ',') };
  }
  function patronInset(h) {
    if (h.id === 'h11') {
      var p = patronConsenso();
      return '<div class="clio-inset clio-inset--PATRON">' + capa('PATRON') +
        '<h3>De ' + p.a + '% a ' + p.b + '% de apoyo</h3>' +
        '<p>En 2016 votaron ' + p.votantesA + ' diputados; en 2022, ' + p.votantesB + '. El apoyo pasó de ' + p.a + '% a ' + p.b + '% de quienes votaron.</p>' +
        '<button type="button" class="clio-linkbtn" data-formula="p01">¿Cómo se calculó?</button></div>';
    }
    if (h.id === 'h12') {
      var et = patronEtapas();
      var tot = et.reduce(function (s, e) { return s + e.m; }, 0);
      return '<div class="clio-inset clio-inset--PATRON">' + capa('PATRON') +
        '<h3>' + Math.round(tot / 12) + ' años, repartidos así</h3>' +
        '<div class="clio-stages" role="img" aria-label="' + et.map(function (e) { return e.n + ' ' + e.m + ' meses'; }).join(', ') + '">' +
        et.map(function (e) { return '<span class="' + e.c + '" style="width:' + (100 * e.m / tot) + '%">' + (e.m > 12 ? e.n + ' · ' + e.m + ' m' : e.m + ' m') + '</span>'; }).join('') +
        '</div><p>Meses entre la moción, la votación de la Cámara, el regreso desde el Senado y el despacho final.</p>' +
        '<button type="button" class="clio-linkbtn" data-formula="p02">¿Cómo se calculó?</button></div>';
    }
    if (h.id === 'h16') {
      var aj = patronAjustes();
      return '<div class="clio-inset clio-inset--PATRON">' + capa('PATRON') +
        '<h3>' + aj.n + ' leyes de ajuste en ' + aj.anios + ' años</h3>' +
        '<p>Contadas desde la publicación de la Ley 21.435 hasta el último ajuste registrado.</p>' +
        '<button type="button" class="clio-linkbtn" data-formula="p03">¿Cómo se calculó?</button></div>';
    }
    return '';
  }

  /* ---------- vistas ---------- */
  function cuentaFuentes() {
    var n = Pub.niveles(E); return '<ul class="cl-niveles">' + ['oficial', 'investigacion', 'noticia'].map(function (k) { return '<li>' + nivel(k) + ' <b data-no-i18n>' + n[k] + '</b></li>'; }).join('') + '</ul>';
  }
  function listaPreguntas(corta) {
    return '<section class="cl-preg"><h2>Las preguntas de esta investigación</h2><ol>' + E.guia.preguntas.map(function (p) { var i = p.hitos.length ? E.hitos.indexOf(byId[p.hitos[0]]) : -1; return '<li>' + (i < 0 ? '<span class="cl-preg-t">' + esc(p.texto) + '</span> <small>Sin respuesta todavía</small>' : '<button type="button" data-go="' + i + '"><span class="cl-preg-t">' + esc(p.texto) + '</span> <small>' + p.hitos.length + (p.hitos.length === 1 ? ' pista' : ' pistas') + '</small></button>') + '</li>'; }).join('') + '</ol></section>';
  }
  function invita() { return '<section class="cl-invita"><h2>¿Este tema te apasiona? Profundiza</h2><p>Clío te pasa las piezas. El rompecabezas lo armas tú.</p><div class="clio-actions"><a class="clio-btn clio-btn--primary" href="/pages/clio.html#investigar/' + encodeURIComponent(E.caso.inquietud) + '">Investigar este tema</a>' + (ID ? '<a class="clio-btn" href="/pages/clio.html#contenido/pub/' + ID + '">Crear contenido con esta investigación</a>' : '') + '</div></section>'; }
  // El rompecabezas completo: cada pregunta con sus piezas, lo que se concluye, el balance y lo que falta.
  var CUADROS = [['fortalezas', 'Lo que está firme', 3], ['debilidades', 'Lo que está débil', 2], ['oportunidades', 'Lo que se puede averiguar', 1], ['riesgos', 'Lo que se puede rebatir', 0]];
  function vArmado() {
    var G = E.guia, B = G.balance;
    return '<section class="clio-deep">' + cabecera('<h1>El rompecabezas armado</h1><p class="clio-hook">' + esc(E.caso.gancho) + '</p>') + '<div class="cl-w">' + G.preguntas.map(function (p) {
      return '<section class="cl-arma"><h2>' + esc(p.texto) + '</h2>' + (p.hitos.length ? '<ol>' + p.hitos.map(function (id) { var h = byId[id], i = E.hitos.indexOf(h); return '<li><button type="button" data-go="' + i + '"><span class="clio-date">' + fecha(h.fecha, h.fecha_precision) + '</span><b>' + esc(h.titulo) + '</b></button>' + nivel(h.nivel) + '</li>'; }).join('') + '</ol>' : '') + (p.falta || !p.hitos.length ? '<p class="cl-hueco"><b>Falta:</b> ' + esc(p.falta || 'nadie encontró todavía una respuesta con fuente.') + '</p>' : '') + '</section>';
    }).join('') + (G.conclusion ? '<section class="cl-concluye"><h2>' + (E.generico ? 'Lo que concluye quien investigó' : 'Lo que se puede concluir') + '</h2><p>' + esc(G.conclusion).replace(/\n+/g, '</p><p>') + '</p></section>' : '') +
      '<section><h2>El balance</h2><div class="cl-foda">' + CUADROS.map(function (q) { return '<section class="pq-' + q[2] + '"><h3>' + q[1] + '</h3><ul>' + B[q[0]].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></section>'; }).join('') + '</div></section>' +
      '<div class="clio-nav"><button type="button" class="clio-btn" data-nav="pista-' + E.hitos.length + '">← Volver a las pistas</button><button type="button" class="clio-btn clio-btn--primary" data-nav="profundizar">Ahora tú: ponla a prueba →</button></div>' + invita() + '</div></section>';
  }
  function vPortadaPub() {
    return '<section class="clio-cover">' + cabecera('<h1>' + esc(E.caso.titulo) + '</h1><p class="clio-hook">' + esc(E.caso.gancho) + '</p><div class="clio-actions"><button type="button" class="clio-btn clio-btn--primary" data-nav="pista-1">Empezar a leer →</button><button type="button" class="clio-btn" data-nav="armado">Ver el rompecabezas armado</button></div>') + '<div class="cl-w">' +
      '<p class="clio-kicker">Por ' + esc(E.caso.autor || 'una persona') + (E.caso.publicada ? ' · publicada el ' + fecha(E.caso.publicada) : '') + (E.meta.boletin ? ' · Boletín ' + esc(E.meta.boletin) : '') + '</p>' + cuentaFuentes() + listaPreguntas() + leyenda() + '</div></section>';
  }
  function vPortada() {
    if (E.generico) return vPortadaPub();
    var p = patronConsenso();
    var a = byId.v02, b = byId.v04;
    return '<section class="clio-cover">' + cabecera(
      '<h1>' + esc(E.caso.titulo) + '</h1><p class="clio-hook">' + esc(E.caso.gancho) + '</p>' +
      '<div class="clio-actions">' +
        '<button type="button" class="clio-btn clio-btn--primary" data-nav="pista-1">Empezar a investigar →</button>' +
        '<button type="button" class="clio-btn" data-nav="armado">Ver el rompecabezas armado</button>' +
        '<button type="button" class="clio-btn" data-nav="como-leer">Cómo leer Clío</button>' +
      '</div>') + '<div class="cl-w">' +
      '<div class="clio-compare">' +
        '<div class="clio-compare-item"><div class="clio-compare-year">2016 · Cámara</div><div class="clio-compare-num" data-no-i18n>' + a.a_favor + '–' + a.en_contra + '</div>' + voteBar(a) + '<div class="clio-compare-sub">' + p.a + '% a favor</div></div>' +
        '<div class="clio-compare-item"><div class="clio-compare-year">2022 · Cámara</div><div class="clio-compare-num" data-no-i18n>' + b.a_favor + '–' + b.en_contra + '</div>' + voteBar(b) + '<div class="clio-compare-sub">' + p.b + '% a favor</div></div>' +
      '</div>' +
      '<p class="clio-summary">' + conGlosario(E.caso.resumen) + '</p>' +
      '<p class="clio-kicker">Caso abierto · Boletín ' + esc(E.meta.boletin) + ' · Ley ' + esc(E.meta.ley) + '</p>' + cuentaFuentes() + listaPreguntas() + leyenda() + '</div></section>';
  }

  function vPista(i) {
    var h = E.hitos[i];
    var v = h.votacion ? byId[h.votacion] : null;
    var guardada = !!nb.pistas[h.id];
    var zonas = zonasDe(h).map(function (o) {
      return '<div class="clio-inset clio-inset--OPACIDAD">' + capa('OPACIDAD') + '<h3>' + esc(o.titulo) + '</h3><p>' + esc(o.relato) + '</p></div>';
    }).join('');
    var personas = h.personas ? '<p class="clio-people">' + (h.tipo === 'mocion' ? 'Firmantes: ' : 'Integrantes: ') + esc(h.personas.join(', ')) + '</p>' : '';
    var caminos = (h.caminos || []).map(function (c) {
      return '<li><a href="' + esc(c.url) + '" target="_blank" rel="noopener">' + esc(c.texto) + '</a></li>';
    }).join('');
    var ultimo = i === E.hitos.length - 1, preg = Pub.preguntaDe(E, h.id);
    var lado = (v ? '<div class="cl-voto"><p class="clio-kicker">' + esc(v.instancia) + ' · ' + esc(v.objeto) + '</p>' + voteBar(v) + '</div>' : '') + patronInset(h) + zonas;
    return cabecera('<h1>' + esc(E.caso.titulo) + '</h1><p class="clio-hook">' + esc(E.caso.gancho) + '</p>' + timeline(i) +
        '<div class="cl-eje">' + anio(E.hitos[0]) + '<div class="clio-progress"><span>Pista ' + (i + 1) + ' de ' + E.hitos.length + '</span><span>' + esc(h.tramite || '') + (h.camara ? ' · ' + esc(h.camara) : '') + '</span></div>' + anio(E.hitos[E.hitos.length - 1]) + '</div>', 'cl-cab--pista') +
      '<div class="cl-w"><div class="cl-pista' + (lado ? ' cl-pista--2' : '') + '"><article class="clio-card" aria-labelledby="pistaTitulo">' +
        (preg ? '<p class="cl-responde"><span>Responde a:</span> <b>' + esc(preg.texto) + '</b></p>' : '') + '<p class="clio-date">' + fecha(h.fecha, h.fecha_precision) + '</p>' +
        '<h2 id="pistaTitulo" tabindex="-1">' + esc(h.titulo) + '</h2>' +
        '<p class="clio-relato">' + conGlosario(h.relato) + '</p>' + personas +
        '<div class="cl-fuente">' + capa(h.capa) + ' ' + nivel(h.nivel) + fuentesHtml(h.fuentes) + '</div>' +
        '<div class="clio-nav">' +
          '<button type="button" class="clio-btn clio-btn--primary' + (guardada ? ' is-saved' : '') + '" data-save="' + h.id + '" aria-pressed="' + guardada + '">' + (guardada ? '✓ En tu cuaderno' : 'Guardar esta pista') + '</button>' +
          '<button type="button" class="clio-btn" data-nav="' + (i === 0 ? 'portada' : 'pista-' + i) + '">← ' + (i === 0 ? 'Inicio' : 'Anterior') + '</button>' +
          '<button type="button" class="clio-btn" data-nav="' + (ultimo ? 'armado' : 'pista-' + (i + 2)) + '">' + (ultimo ? 'Ver el rompecabezas armado →' : 'Siguiente →') + '</button>' +
        '</div>' +
      '</article>' + (lado ? '<div class="cl-lado">' + lado + '</div>' : '') + '</div>' +
      '<section class="clio-challenge" aria-label="Tu desafío"><div>' +
        '<p class="clio-kicker">Tu desafío</p>' +
        '<p class="clio-challenge-q">' + esc(h.pregunta) + '</p></div>' +
        (caminos ? '<ul class="clio-paths">' + caminos + '</ul>' : '') +
      '</section>' + (v ? tablaVotaciones(v.id) : '') + leyenda() + '</div>';
  }

  function faltaPub() {
    var s = E.guia.preguntas.filter(function (p) { return !p.hitos.length; }).map(function (p) { return p.texto; }).concat(E.guia.abiertas || []);
    return s.length ? '<p>Estas preguntas quedaron abiertas. Si tienes una fuente que las responda, puedes seguir desde aquí.</p><ul class="cl-abiertas">' + s.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' + invita() : '<p>Quien investigó respondió todas sus preguntas. ¿Cuál harías tú?</p>' + invita();
  }
  function vProfundizar() {
    var tabs = E.generico ? [['hipotesis', 'La explicación'], ['falta', 'Lo que falta']] : [['hipotesis', '¿Qué cambió?'], ['discrepancias', 'Fuentes en tensión'], ['falta', 'Lo que falta']];
    var head = cabecera('<h1>Ahora te toca a ti</h1><p class="clio-hook">' + esc(E.caso.gancho) + '</p><p class="clio-kicker">Recorriste las ' + E.hitos.length + ' pistas</p>') + '<div class="cl-w">' +
      '<div class="clio-tabs" role="tablist">' + tabs.map(function (tb) {
        return '<button type="button" role="tab" id="tab-' + tb[0] + '" aria-controls="panel-' + tb[0] + '" aria-selected="' + (state.tab === tb[0]) + '" data-tab="' + tb[0] + '">' + tb[1] + '</button>';
      }).join('') + '</div>';
    var body = '';
    if (E.generico) body = state.tab === 'falta' ? faltaPub() : '<p>' + (E.hipotesis.length ? 'Esto cree quien investigó. No está probado. ¿Te convence? Anota por qué: quedará en tu cuaderno.' : 'Quien investigó no dejó una explicación escrita. ¿Cuál es la tuya?') + '</p><div class="clio-hypos">' + E.hipotesis.map(function (y) { return '<div class="clio-hypo">' + capa('HIPOTESIS') + '<h3>' + esc(y.titulo) + '</h3>' + (y.relato ? '<p>' + esc(y.relato) + '</p>' : '') + (y.contraste ? '<p class="clio-test"><strong>Cómo contrastarla:</strong> ' + esc(y.contraste) + '</p>' : '') + '</div>'; }).join('') + '</div><label for="notaHipo" class="clio-kicker" style="display:block;margin-top:16px">Tu razonamiento</label><textarea id="notaHipo" class="clio-note">' + esc(nb.notaHipotesis || '') + '</textarea>';
    else if (state.tab === 'hipotesis') {
      body = '<p>Estas son cuatro explicaciones posibles. Ninguna está probada. Elige la que te parezca más plausible y anota por qué: quedará en tu cuaderno.</p>' +
        '<div class="clio-hypos" role="radiogroup" aria-label="Hipótesis">' + E.hipotesis.map(function (y) {
          return '<label class="clio-hypo"><input type="radio" name="hipo" value="' + y.id + '"' + (nb.hipotesis === y.id ? ' checked' : '') + '>' + capa('HIPOTESIS') +
            '<h3>' + esc(y.titulo) + '</h3><p>' + esc(y.relato) + '</p><p class="clio-test"><strong>Cómo contrastarla:</strong> ' + esc(y.contraste) + '</p></label>';
        }).join('') + '</div>' +
        '<label for="notaHipo" class="clio-kicker" style="display:block;margin-top:16px">Tu razonamiento</label>' +
        '<textarea id="notaHipo" class="clio-note" placeholder="¿Qué te hace pensar eso? ¿Qué dato te falta para estar seguro?">' + esc(nb.notaHipotesis || '') + '</textarea>';
    } else if (state.tab === 'discrepancias') {
      body = '<p>Cuando dos fuentes no coinciden, Clío no elige por ti. La diferencia es en sí misma una pista.</p>' +
        E.discrepancias.map(function (d) {
          return '<div class="clio-disc"><h3>' + esc(d.tema) + '</h3><ul>' + d.versiones.map(function (v) {
            var s = E.fuentes[v.fuente];
            return '<li><span><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.medio) + '</a>' + (v.oficial ? '<span class="clio-official">OFICIAL</span>' : '') + '</span><strong>' + esc(v.dice) + '</strong></li>';
          }).join('') + '</ul><p class="clio-challenge-q">' + esc(d.pregunta) + '</p></div>';
        }).join('');
    } else {
      var inf = E.influencia, imp = E.impacto;
      body = '<div class="clio-gap">' + capa('OPACIDAD') + '<h3>Lobby y financiamiento</h3><p>' + esc(inf.relato) + '</p>' +
        '<ul>' + inf.hechos.map(function (hh) { return '<li>' + esc(hh.texto) + ' ' + capa('HECHO') + '</li>'; }).join('') + '</ul>' +
        '<ul class="clio-paths" style="margin-top:10px">' + inf.caminos.map(function (c) { return '<li><a href="' + esc(c.url) + '" target="_blank" rel="noopener">' + esc(c.texto) + '</a></li>'; }).join('') + '</ul>' +
        '<p>Regla de Clío: un cruce entre una reunión y una votación se llama <em>coincidencia temporal</em>, nunca influencia.</p></div>' +
        '<div class="clio-gap">' + capa('OPACIDAD') + '<h3>Impacto</h3><p>' + esc(imp.advertencia) + '</p>' +
        '<ul>' + imp.estudios.map(function (s) { return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.titulo) + '</a> — ' + esc(s.autoria) + ' (' + s.anio + '). ' + esc(s.nota) + '</li>'; }).join('') +
        '<li>Evaluación ex post del Congreso: <a href="' + esc(imp.evaluacion_ex_post.url) + '" target="_blank" rel="noopener">por verificar</a>.</li>' +
        imp.indicadores_pendientes.map(function (x) { return '<li>Serie pendiente: ' + esc(x.nombre) + ' (' + esc(x.fuente) + ').</li>'; }).join('') + '</ul></div>';
    }
    return '<section class="clio-deep">' + head + '<div role="tabpanel" id="panel-' + state.tab + '" aria-labelledby="tab-' + state.tab + '">' + body + '</div>' +
      '<div class="clio-nav"><button type="button" class="clio-btn" data-nav="pista-' + E.hitos.length + '">← Volver a las pistas</button>' +
      '<button type="button" class="clio-btn clio-btn--primary" data-nav="cuaderno">Ver mi cuaderno</button></div></div></section>';
  }

  function vCuaderno() {
    var items = E.hitos.filter(function (h) { return nb.pistas[h.id]; }).map(function (h) {
      return '<div class="clio-nb-item"><span class="clio-date">' + fecha(h.fecha, h.fecha_precision) + '</span><h3>' + esc(h.titulo) + '</h3>' +
        '<p class="clio-people" style="margin:0">' + esc(h.pregunta) + '</p>' +
        '<label class="clio-kicker" for="nota-' + h.id + '" style="display:block;margin-top:10px">Mi nota</label>' +
        '<textarea class="clio-note" id="nota-' + h.id + '" data-nota="' + h.id + '" placeholder="Lo que encontré, lo que me falta…">' + esc(nb.pistas[h.id].nota || '') + '</textarea>' +
        '<button type="button" class="clio-linkbtn" data-unsave="' + h.id + '">Quitar del cuaderno</button></div>';
    }).join('');
    var hipo = nb.hipotesis ? E.hipotesis.filter(function (y) { return y.id === nb.hipotesis; })[0] : null;
    return '<section class="clio-deep">' + cabecera('<h1>Mi cuaderno</h1><p class="clio-kicker">Tu investigación · se guarda solo en este navegador</p>') + '<div class="cl-w">' +
      (hipo ? '<div class="clio-nb-item">' + capa('HIPOTESIS') + '<h3>Mi hipótesis: ' + esc(hipo.titulo) + '</h3><p class="clio-people" style="margin:0">' + esc(nb.notaHipotesis || 'Sin razonamiento anotado todavía.') + '</p></div>' : '') +
      (items || (!hipo ? '<p class="clio-empty">Todavía no guardas pistas. Toca «Guardar esta pista» en las que quieras seguir investigando.</p>' : '')) +
      '<div class="clio-actions">' +
        '<button type="button" class="clio-btn clio-btn--primary" data-export="1"' + (nbCount() ? '' : ' disabled') + '>Descargar con fuentes (.md)</button>' +
        '<button type="button" class="clio-btn" data-nav="' + (state.prev || 'portada') + '">← Volver</button>' +
      '</div></div></section>';
  }

  /* ---------- exportación con citas y hash ---------- */
  function exportar() {
    var L = [];
    L.push('# Cuaderno Clío — ' + E.caso.titulo, '');
    if (E.generico) L.push('Por ' + E.caso.autor + ' · ' + location.href.split('#')[0], ''); else L.push('Boletín ' + E.meta.boletin + ' · Ley ' + E.meta.ley + ' · datos v' + E.meta.version_datos + ' · sha256 ' + E.meta.hash, '');
    L.push('> ' + E.caso.gancho, '');
    if (nb.hipotesis) {
      var y = E.hipotesis.filter(function (x) { return x.id === nb.hipotesis; })[0];
      L.push('## Mi hipótesis (no probada): ' + y.titulo, '', y.relato, '', '**Cómo contrastarla:** ' + y.contraste, '');
      if (nb.notaHipotesis) L.push('**Mi razonamiento:** ' + nb.notaHipotesis, '');
    }
    L.push('## Pistas guardadas', '');
    E.hitos.forEach(function (h) {
      if (!nb.pistas[h.id]) return;
      L.push('### ' + fecha(h.fecha, h.fecha_precision) + ' — ' + h.titulo + ' [' + CAPA_TXT[h.capa] + ']', '', h.relato, '');
      L.push('**Desafío:** ' + h.pregunta, '');
      if (nb.pistas[h.id].nota) L.push('**Mi nota:** ' + nb.pistas[h.id].nota, '');
      L.push('Fuentes:');
      h.fuentes.forEach(function (f) { var s = E.fuentes[f]; L.push('- ' + s.titulo + ' (' + s.medio + (s.oficial ? ', oficial' : '') + '): ' + s.url); });
      L.push('');
    });
    L.push('---', 'Generado con Clío · LogoDemocracy · ' + new Date().toISOString().slice(0, 10));
    var blob = new Blob([L.join('\n')], { type: 'text/markdown;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'cuaderno-clio-' + (E.meta.boletin || E.meta.id) + '.md';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  /* ---------- botón flotante del cuaderno ---------- */
  var fab = null;
  function updateFab() {
    if (!fab) {
      fab = document.createElement('button');
      fab.type = 'button';
      fab.className = 'clio-fab';
      fab.setAttribute('data-nav', 'cuaderno');
      document.body.appendChild(fab);
    }
    var n = nbCount();
    fab.innerHTML = '<span>Cuaderno</span>' + (n ? ' <b data-no-i18n>' + n + '</b>' : '');
    fab.setAttribute('aria-label', 'Mi cuaderno, ' + n + ' elementos');
    fab.hidden = state.view === 'cuaderno' || state.view === 'portada';
  }

  /* ---------- enrutamiento por hash (permite volver atrás y compartir) ---------- */
  function parse(hash) {
    var h = (hash || '').replace('#', '');
    var m = h.match(/^pista-(\d+)$/);
    if (m) return { view: 'pista', i: Math.min(Math.max(+m[1] - 1, 0), E.hitos.length - 1) };
    if (h === 'profundizar' || h === 'cuaderno' || h === 'armado') return { view: h };
    return { view: 'portada' };
  }
  function go(dest) {
    if (dest === 'como-leer') {
      openSheet('Cómo leer Clío', '<p>Cada dato lleva una etiqueta que dice qué tan seguro es:</p>' +
        '<p>' + capa('HECHO') + ' consta en una fuente que puedes abrir.</p><p>' + capa('PATRON') + ' es un cálculo con esos hechos; siempre da el mismo resultado.</p>' +
        '<p>' + capa('HIPOTESIS') + ' es una explicación posible; nunca está probada.</p><p>' + capa('OPACIDAD') + ' marca lo que no se puede saber: información que no existía o no es pública.</p>' +
        '<p>Las palabras subrayadas con puntos se explican al tocarlas.</p>');
      return;
    }
    if (dest === 'cuaderno' && state.view !== 'cuaderno') state.prev = location.hash.replace('#', '') || 'portada';
    var target = dest === 'portada' ? ' ' : '#' + dest;
    if (location.hash === target || (dest === 'portada' && !location.hash)) { render(); return; }
    if (dest === 'portada') { history.pushState(null, '', location.pathname); render(); return; }
    location.hash = dest;
  }
  function render() {
    var r = parse(location.hash);
    state.view = r.view;
    if (r.view === 'pista') state.i = r.i;
    var html = r.view === 'pista' ? vPista(state.i) : r.view === 'profundizar' ? vProfundizar() : r.view === 'cuaderno' ? vCuaderno() : r.view === 'armado' ? vArmado() : vPortada();
    root.innerHTML = html;
    updateFab();
    closeSheet();
    var foco = document.getElementById('pistaTitulo') || root.querySelector('h1');
    if (foco && r.view !== 'portada') { foco.setAttribute('tabindex', '-1'); foco.focus({ preventScroll: true }); }
    window.scrollTo(0, 0);
  }

  /* ---------- eventos ---------- */
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-nav],[data-go],[data-save],[data-unsave],[data-term],[data-formula],[data-tab],[data-export]');
    if (!el) {
      if (!sheet.hidden && !ev.target.closest('.clio-sheet-inner')) closeSheet();
      return;
    }
    if (el.hasAttribute('data-nav')) return go(el.getAttribute('data-nav'));
    if (el.hasAttribute('data-go')) return go('pista-' + (+el.getAttribute('data-go') + 1));
    if (el.hasAttribute('data-save')) {
      var id = el.getAttribute('data-save');
      if (nb.pistas[id]) delete nb.pistas[id]; else nb.pistas[id] = { nota: '', guardada: new Date().toISOString() };
      nbSave(); render(); return;
    }
    if (el.hasAttribute('data-unsave')) { delete nb.pistas[el.getAttribute('data-unsave')]; nbSave(); render(); return; }
    if (el.hasAttribute('data-term')) {
      var term = el.getAttribute('data-term');
      var g = E.glosario.filter(function (x) { return x.termino === term; })[0];
      openSheet(g.termino, '<p>' + esc(g.def) + '</p>', el); return;
    }
    if (el.hasAttribute('data-formula')) {
      var p = E.patrones.filter(function (x) { return x.id === el.getAttribute('data-formula'); })[0];
      openSheet(p.titulo, capa('PATRON') + '<p style="margin-top:10px">Se calcula así, siempre igual:</p><p class="clio-formula">' + esc(p.formula) + '</p>' +
        '<p>Usa estos hechos del expediente: ' + p.entradas.map(function (e) { var x = byId[e]; return esc(x.titulo || x.instancia + ' ' + x.fecha); }).join(' · ') + '.</p>', el);
      return;
    }
    if (el.hasAttribute('data-tab')) { state.tab = el.getAttribute('data-tab'); render(); return; }
    if (el.hasAttribute('data-export')) exportar();
  });
  document.addEventListener('change', function (ev) {
    if (ev.target.name === 'hipo') { nb.hipotesis = ev.target.value; nbSave(); }
  });
  document.addEventListener('input', function (ev) {
    if (ev.target.id === 'notaHipo') { nb.notaHipotesis = ev.target.value; nbSave(); }
    var nid = ev.target.getAttribute && ev.target.getAttribute('data-nota');
    if (nid && nb.pistas[nid]) { nb.pistas[nid].nota = ev.target.value; nbSave(); }
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') closeSheet();
    if (state.view !== 'pista' || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (ev.key === 'ArrowRight' && state.i < E.hitos.length - 1) go('pista-' + (state.i + 2));
    if (ev.key === 'ArrowLeft' && state.i > 0) go('pista-' + state.i);
  });
  document.getElementById('clioSheetClose').addEventListener('click', closeSheet);
  window.addEventListener('hashchange', render);
  window.addEventListener('popstate', render);

  /* ---------- arranque ---------- */
  function bajar(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); }
  (ID ? bajar('/api/clio/publicadas/' + ID).then(Pub.aExpediente) : Promise.all([bajar(EXPEDIENTE_URL), bajar(EXPEDIENTE_URL.replace('.json', '.guia.json'))]).then(function (x) { return Pub.conGuia(x[0], x[1]); }))
    .then(function (data) {
      E = data; if (ID) document.title = E.caso.titulo + ' · Clío — LogoDemocracy';
      E.hitos.forEach(function (h) { byId[h.id] = h; });
      E.votaciones.forEach(function (v) { byId[v.id] = v; });
      nbLoad();
      document.getElementById('sideCase').textContent = E.caso.titulo;
      document.getElementById('sideMeta').textContent = E.generico ? 'Revisada y publicada · ' + E.hitos.length + ' pistas' + (E.meta.hash ? ' · sha256 ' + E.meta.hash.slice(0, 12) + '…' : '') : 'Boletín ' + E.meta.boletin + ' · datos v' + E.meta.version_datos + ' · ' + E.hitos.length + ' pistas · sha256 ' + E.meta.hash.slice(0, 12) + '…';
      render();
    })
    .catch(function (err) {
      root.innerHTML = '<p class="clio-empty">No se pudo abrir el expediente (' + esc(err.message) + '). Intenta recargar la página.</p>';
    });
})();

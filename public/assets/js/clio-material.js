/* =========================================================
   Clío · Enlaces, documentos propios, mapa de ideas y contexto para el tutor (función nueva `clio-material`)
   clio-app.js la crea con sus utilidades: ClioMaterial(c). Apagada, no dibuja nada.
   Un documento se abre en el equipo de la persona y no se sube: al cuaderno solo pasan las citas que elige.
   No usa IA. Lo que viene de la página, del documento o de la persona va con data-no-i18n.
   ========================================================= */
window.ClioMaterial = function (c) {
  'use strict';
  var S = c.S, api = c.api, esc = c.esc, root = c.root, MB = 15, PAGINAS = 300, VER = 6;
  var T = function (s) { return window.LDI18N ? LDI18N.t(s) : s; };
  var m = { ab: false, url: '' };   // lo abierto: { trozos, titulo, fuente, fecha, url, doc, sel, busca, ver, pregunta }
  function activa() { return !!(window.LDModulos && LDModulos.activo('clio-material')); }
  function editable() { return S.inv && (S.inv.estado === 'borrador' || S.inv.estado === 'devuelta'); }
  function pintar() { var y = window.scrollY; c.pintarMesa(); window.scrollTo(0, y); }
  function plano(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

  /* ---------- trozos para citar: frases completas, de hasta unas 400 letras ---------- */
  function trozar(parrafos) {
    var l = [];
    parrafos.forEach(function (p) {
      var t = typeof p === 'string' ? p : p.t, pag = p.pag || null, buf = '';
      if (t.length <= 420) { l.push({ t: t, pag: pag }); return; }
      (t.match(/[^.!?…]+(?:[.!?…]+["»”)]*\s*|$)/g) || [t]).forEach(function (f) {
        while (f.length > 420) { if (buf) { l.push({ t: buf.trim(), pag: pag }); buf = ''; } var k = f.lastIndexOf(' ', 400); if (k < 200) k = 400; l.push({ t: f.slice(0, k).trim() + '…', pag: pag }); f = '…' + f.slice(k).trim(); }
        if (buf && buf.length + f.length > 420) { l.push({ t: buf.trim(), pag: pag }); buf = ''; }
        buf += f;
      });
      if (buf.trim()) l.push({ t: buf.trim(), pag: pag });
    });
    return l.filter(function (x) { return x.t.length >= 20; });
  }
  // Primero los que tienen más palabras distintas de la búsqueda; sin búsqueda, en el orden del texto.
  function hallar(trozos, busca) {
    var w = plano(busca).split(/[^a-z0-9ñ]+/).filter(function (x) { return x.length > 2; }).map(function (x) { return x.length > 4 ? x.replace(/e?s$/, '') : x; });
    if (!w.length) return trozos.map(function (x, k) { return k; });
    return trozos.map(function (x, k) { var t = ' ' + plano(x.t).replace(/[^a-z0-9ñ]+/g, ' '); return { k: k, n: w.filter(function (y) { return t.indexOf(' ' + y) >= 0; }).length }; })
      .filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n || a.k - b.k; }).map(function (x) { return x.k; });
  }

  /* ---------- abrir un documento sin subirlo ---------- */
  function aviso(t) { return Object.assign(new Error(t), { status: 422, propio: true }); }
  function cargarPdf() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    return new Promise(function (ok, mal) {
      var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js';
      s.integrity = 'sha384-uLiAv4VcjM5H2Jsqzl8EajEaxPugj1CIzQaCjQ8c5//vC+elhxO5pZfXGxoLQi1W'; s.crossOrigin = 'anonymous';
      s.onload = function () { pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js'; ok(pdfjsLib); };
      s.onerror = function () { mal(aviso('No se pudo cargar el lector de PDF. Revisa tu conexión e intenta de nuevo.')); }; document.head.appendChild(s);
    });
  }
  function leerPdf(b) {
    return cargarPdf().then(function (L) { return L.getDocument({ data: new Uint8Array(b), isEvalSupported: false }).promise; })
      .catch(function (e) { throw e.propio ? e : aviso(e.name === 'PasswordException' ? 'Ese PDF tiene clave. Guarda una copia sin clave y ábrela aquí.' : 'No se pudo abrir ese PDF. Puede estar dañado.'); })
      .then(function (d) {
        var l = [], total = Math.min(d.numPages, PAGINAS), k = 0;
        function sigue() {
          if (++k > total) { d.destroy(); return { parrafos: l, cortado: d.numPages > total }; }
          return d.getPage(k).then(function (p) { return p.getTextContent(); }).then(function (t) {
            // Las líneas de una página se juntan; un espacio vertical grande separa párrafos.
            var buf = '', y = null, alto = 0, cierra = function () { var x = buf.replace(/(\p{L})- (?=\p{Ll})/gu, '$1').replace(/\s+/g, ' ').trim(); if (x) l.push({ t: x, pag: k }); buf = ''; };
            t.items.forEach(function (i) { var yy = i.transform[5]; if (y !== null && Math.abs(yy - y) > 1) { if (Math.abs(yy - y) > 1.9 * (i.height || alto || 12)) cierra(); else buf += ' '; } buf += i.str; if (i.hasEOL) buf += ' '; y = yy; alto = i.height || alto; }); cierra();
          }).then(sigue);
        }
        return sigue();
      });
  }
  // Un .docx es un archivo comprimido: se busca word/document.xml y se lee su texto.
  function leerDocx(b) {
    var v = new DataView(b), n = b.byteLength, fin = -1, malo = aviso('No se pudo abrir ese documento de Word. Guárdalo como PDF y prueba de nuevo.');
    for (var i = n - 22; i >= 0 && i > n - 66000; i--) if (v.getUint32(i, true) === 0x06054b50) { fin = i; break; }
    if (fin < 0 || typeof DecompressionStream === 'undefined') return Promise.reject(malo);
    try {
      var p = v.getUint32(fin + 16, true), cuantos = v.getUint16(fin + 10, true), d = new TextDecoder();
      while (cuantos-- && v.getUint32(p, true) === 0x02014b50) {
        var ln = v.getUint16(p + 28, true), nombre = d.decode(new Uint8Array(b, p + 46, ln));
        if (nombre === 'word/document.xml') {
          var o = v.getUint32(p + 42, true), tam = v.getUint32(p + 20, true), met = v.getUint16(p + 10, true), ini = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true), datos = new Blob([new Uint8Array(b, ini, tam)]);
          return (met ? hastaTope(datos.stream().pipeThrough(new DecompressionStream('deflate-raw'))) : datos.text()).then(function (x) {
            var X = new DOMParser().parseFromString(x, 'application/xml'), W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', l = [];
            Array.prototype.forEach.call(X.getElementsByTagNameNS(W, 'p'), function (e) { var t = Array.prototype.map.call(e.getElementsByTagNameNS(W, 't'), function (z) { return z.textContent; }).join('').replace(/\s+/g, ' ').trim(); if (t) l.push(t); });
            return { parrafos: l };
          }).catch(function () { throw malo; });
        }
        p += 46 + ln + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
      }
    } catch (e) { /* archivo dañado */ }
    return Promise.reject(malo);
  }
  function hastaTope(s) {
    var r = s.getReader(), d = new TextDecoder(), t = '';
    return (function sigue() { return r.read().then(function (x) { if (x.done) return t + d.decode(); t += d.decode(x.value, { stream: true }); if (t.length > 40e6) { r.cancel(); throw new Error('grande'); } return sigue(); }); })();
  }
  function leerArchivo(f) {
    var ext = (f.name.match(/\.([a-z0-9]+)$/i) || [])[1]; ext = String(ext || '').toLowerCase();
    if (f.size > MB * 1048576) return Promise.reject(aviso('Ese archivo pesa más de 15 MB. Divídelo o guarda solo las páginas que necesitas.'));
    if (['pdf', 'docx', 'txt'].indexOf(ext) < 0) return Promise.reject(aviso('Clío abre PDF, Word (.docx) y texto (.txt). Guarda tu documento en uno de esos formatos.'));
    return f.arrayBuffer().then(function (b) {
      if (ext === 'pdf') return leerPdf(b); if (ext === 'docx') return leerDocx(b);
      var t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { t = new TextDecoder('windows-1252').decode(b); }
      return { parrafos: t.split(/\r?\n\s*\r?\n/).map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(Boolean) };
    }).then(function (r) {
      var l = trozar(r.parrafos); if (!l.length) throw aviso('Ese documento no tiene texto que se pueda leer. Si es una foto o un escaneo, anota lo que dice con tus palabras.');
      return { doc: true, titulo: f.name, trozos: l, cortado: r.cortado };
    });
  }

  /* ---------- pantalla para traer material ---------- */
  function terminos() { var g = S.inv.guia; return g && g.terminos && g.terminos.length ? g.terminos.join(', ') : ''; }
  function traer() {
    if (!activa() || !editable()) return '';
    var h = '<details class="cx-traer" id="cxTraer"' + (m.ab ? ' open' : '') + '><summary>Agregar un enlace o un documento</summary><div class="cx-in">';
    if (m.ok) h += '<div class="ca-note ca-note--ok" role="status"><span>Guardado en tu cuaderno.</span> <span>Puedes agregar otro.</span></div>';
    if (!m.res) h += '<form id="cxUrlF"><label class="ca-lab" for="cxUrl">Pega el enlace de una página pública</label><input type="url" id="cxUrl" maxlength="600" placeholder="https://…" required value="' + esc(m.url) + '"><p class="ca-help">Clío lee la página y te muestra su texto. Tú eliges qué citar.</p>' +
      '<div class="ca-actions"><button class="clio-btn clio-btn--primary" type="submit">Leer la página</button></div></form>' +
      '<div class="cx-doc"><label class="ca-lab" for="cxDoc">O abre un documento tuyo</label><input type="file" id="cxDoc" accept=".pdf,.docx,.txt" aria-describedby="cxDocA"><p class="ca-help" id="cxDocA">PDF, Word (.docx) o texto (.txt), de hasta 15 MB. Se abre en tu equipo y no se sube: solo se guardan las citas que elijas.</p></div>';
    return h + '<div id="cxMsg" aria-live="polite">' + (m.error ? '<div class="ca-note ca-note--warn">' + esc(m.error) + '</div>' : '') + '</div>' + (m.res ? resultado(m.res) : '') + '</div></details>';
  }
  function resultado(r) {
    var g = S.inv.guia;
    return '<section aria-label="Lo que leyó Clío" id="cxRes"><h3 tabindex="-1" data-no-i18n>' + esc(r.titulo) + '</h3>' +
      (r.doc ? '<p class="ca-help">Es un documento tuyo, no una fuente oficial. Para publicar la investigación, cada hecho necesita además un enlace público.</p>'
        : '<p class="ca-help"><a href="' + esc(r.url) + '" target="_blank" rel="noopener"><span data-no-i18n>' + esc(r.fuente) + '</span> ↗</a></p>' + (r.descripcion ? '<p data-no-i18n>' + esc(r.descripcion) + '</p>' : '') +
          '<label class="ca-lab" for="cxFe">Fecha de la página</label><input type="date" id="cxFe" value="' + esc(r.fecha || '') + '"><p class="ca-help">' + (r.fecha ? 'La tomé de la propia página. Corrígela si no corresponde.' : 'La página no dice su fecha. Escríbela si la conoces.') + '</p>') +
      (r.cortado ? '<div class="ca-note">El documento es largo: Clío leyó las primeras 300 páginas.</div>' : '') +
      '<label class="ca-lab" for="cxBu">Buscar dentro del texto</label><input type="search" id="cxBu" maxlength="120" value="' + esc(r.busca) + '">' +
      '<div id="cxLista">' + lista(r) + '</div>' +
      (g ? '<label class="ca-lab" for="cxP">Ayuda a responder</label><select id="cxP"><option value="">Ninguna pregunta en particular</option>' + g.preguntas.map(function (p) { return '<option data-no-i18n value="' + esc(p.id) + '"' + (r.pregunta === p.id ? ' selected' : '') + '>' + esc(p.texto) + '</option>'; }).join('') + '</select>' : '') +
      '<div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-cx="guardar"' + (r.doc && !r.sel.length ? ' disabled' : '') + '>' + boton(r) + '</button><button class="clio-btn clio-btn--ghost" type="button" data-cx="cancelar">Cancelar</button></div></section>';
  }
  function boton(r) { return r.sel.length || r.doc ? 'Guardar las citas elegidas: ' + r.sel.length : 'Guardar solo la página'; }
  function lista(r) {
    var l = hallar(r.trozos, r.busca), elegidos = r.sel.filter(function (k) { return l.indexOf(k) < 0; }), ver = l.slice(0, r.ver);
    if (!l.length && !elegidos.length) return '<p class="ca-muted">El texto no tiene esas palabras. Prueba con otras o borra la búsqueda para verlo entero.</p>';
    return '<fieldset class="cx-citas"><legend>Elige las partes que quieres citar</legend>' + elegidos.concat(ver).map(function (k) {
      var x = r.trozos[k];
      return '<label class="cx-cita"><input type="checkbox" data-cx-k="' + k + '"' + (r.sel.indexOf(k) >= 0 ? ' checked' : '') + '><span>' + (x.pag ? '<span class="ca-date">Página ' + x.pag + '</span> ' : '') + '<span data-no-i18n>' + esc(x.t) + '</span></span></label>';
    }).join('') + '</fieldset>' + (l.length > ver.length ? '<button class="ca-more" type="button" data-cx="mas">Ver más partes del texto</button>' : '');
  }
  function mostrar(r) {
    r.sel = []; r.ver = VER; r.busca = r.doc || r.trozos.length > VER ? terminos() : ''; r.pregunta = '';
    if (r.busca && !hallar(r.trozos, r.busca).length) r.busca = '';
    m.res = r; m.error = null; m.ok = false;
  }
  // La respuesta puede llegar cuando la persona ya cambió de investigación: entonces se descarta.
  function esperar(tipo, texto, promesa) {
    var i = S.inv, yo = m; m.error = null; m.ok = false; LDEspera.en(document.getElementById('cxMsg'), tipo, texto);
    root.querySelectorAll('#cxTraer button, #cxTraer input').forEach(function (b) { b.disabled = true; });
    promesa.then(mostrar).catch(function (e) { yo.error = e.propio ? T(e.message) : LDEspera.texto(e); }).then(function () {
      if (S.inv !== i || m !== yo) return; pintar(); var t = document.querySelector('#cxRes h3') || document.getElementById('cxUrl'); if (t) t.focus();
    });
  }
  function guardar() {
    var r = m.res, i = S.inv, base = Date.now().toString(36), fe = document.getElementById('cxFe'), p = document.getElementById('cxP'), n = [];
    var pon = function (texto, extra) { n.push(Object.assign({ id: 'n' + base + n.length, capa: 'HECHO', texto: texto.slice(0, 2000), contraste: '', pregunta_id: (p && p.value) || null }, extra)); };
    r.sel.slice().sort(function (a, b) { return a - b; }).forEach(function (k) {
      var x = r.trozos[k];
      if (r.doc) pon('«' + x.t + '»', { url: '', fuente: ('Documento propio: ' + r.titulo).slice(0, 170) + (x.pag ? ', página ' + x.pag : ''), origen: 'documento' });
      else pon('«' + x.t + '» (' + r.titulo + ')', { url: r.url, fuente: r.fuente, fecha_fuente: fe.value || null });
    });
    if (!n.length && !r.doc) pon('Página: «' + r.titulo + '»', { url: r.url, fuente: r.fuente, fecha_fuente: fe.value || null });
    if (!n.length) return;
    i.notas = i.notas.concat(n); m = { ab: true, url: '', ok: true }; pintar(); c.guardar(true);
    var u = document.getElementById('cxUrl'); if (u) u.focus({ preventScroll: true });
  }

  /* ---------- mapa de ideas: cada pregunta e hipótesis, con lo que la respalda ---------- */
  function hechoHtml(n) {
    return '<li><span class="ca-date">' + (n.fecha_fuente ? c.fecha(n.fecha_fuente) : 'sin fecha') + '</span> <span data-no-i18n>' + esc(n.texto) + '</span> ' +
      (/^https?:\/\//i.test(n.url || '') ? '<a href="' + esc(n.url) + '" target="_blank" rel="noopener" data-no-i18n>' + esc(n.fuente || 'Fuente') + ' ↗</a>' : n.origen === 'documento' ? '<strong>De un documento tuyo</strong>' : '<strong>Falta el enlace</strong>') + '</li>';
  }
  // Varias noticias del mismo medio cuentan como una sola fuente; lo que no tiene enlace público no cuenta.
  function fuentesDe(hs) { var v = {}; hs.forEach(function (n) { var x = String(n.url || '').match(/^https?:\/\/(?:www\.)?([^/?#]+)/i); if (x) v[x[1].toLowerCase()] = 1; }); return Object.keys(v).length; }
  function nivel(hs) { var f = fuentesDe(hs); return !hs.length ? 'nada' : f < 2 ? 'poco' : 'bien'; }
  var ESTADO = { nada: 'Sin hechos todavía', poco: 'Falta otra fuente', bien: 'Con más de una fuente' };
  function idea(titulo, hs, clase, pie) {
    var n = nivel(hs);
    return '<li class="cx-idea cx-' + n + '"><details><summary><span class="cx-t">' + (clase ? '<span class="cx-c">' + clase + '</span> ' : '') + titulo + '</span><span class="cx-e">' + ESTADO[n] + '</span></summary><div class="cx-det">' +
      (hs.length ? '<ul class="ct-hechos">' + hs.map(hechoHtml).join('') + '</ul>' : '') + (pie || '') + '</div></details></li>';
  }
  function mapa(i) {
    var H = i.notas.filter(function (n) { return n.capa === 'HECHO' && String(n.texto || '').trim(); }), P = i.guia.preguntas, ids = P.map(function (p) { return p.id; });
    var hip = i.notas.filter(function (n) { return n.capa === 'HIPOTESIS' && String(n.texto || '').trim(); }), sueltos = H.filter(function (n) { return ids.indexOf(n.pregunta_id) < 0; });
    var de = function (id) { return H.filter(function (n) { return n.pregunta_id === id; }); }, flojas = P.filter(function (p) { return nivel(de(p.id)) !== 'bien'; }).length;
    var h = '<p class="ca-lead">Tus ideas y lo que las respalda. Abre una para ver sus hechos y sus fuentes.</p><p class="ca-muted">Tener varias fuentes no prueba que algo sea cierto, pero permite contrastarlo.</p>' +
      '<div class="cx-mapa"><p class="cx-raiz" data-no-i18n>' + esc(i.guia.inquietud) + '</p><ul class="cx-ramas">';
    hip.forEach(function (x, k) {
      var hs = k ? [] : H.filter(function (n) { return n.postura === 'favor'; }), con = k ? [] : H.filter(function (n) { return n.postura === 'contra'; });
      h += idea('<span data-no-i18n>' + esc(x.texto) + '</span>', hs, 'Hipótesis', (con.length ? '<h4>En contra</h4><ul class="ct-hechos">' + con.map(hechoHtml).join('') + '</ul>' : '') +
        (c.conIA() && !k ? '<p class="ca-help">Aquí aparecen los hechos que marcaste a favor o en contra en el cuaderno.</p>' : ''));
    });
    P.forEach(function (p) {
      var hs = de(p.id), sug = nivel(hs) === 'bien' ? [] : p.fuentes.map(c.fuente).filter(Boolean).slice(0, 3);
      h += idea('<span data-no-i18n>' + esc(p.texto) + '</span>', hs, '', (sug.length ? '<p class="ca-help"><span>Dónde seguir buscando:</span> ' + sug.map(function (f) { return '<span>' + esc(f.nombre) + '</span>'; }).join(', ') + '</p>' : '') + (editable() ? '<p><a href="#" data-ct-ir="' + esc(p.id) + '">Ir a esta pregunta</a></p>' : ''));
    });
    if (sueltos.length) h += idea('Hechos sin pregunta', sueltos, '', '<p class="ca-help">En el cuaderno puedes unir cada hecho a una pregunta.</p>');
    h += '</ul></div><h2>Qué falta investigar</h2>' + (flojas ? '<p>Preguntas que necesitan más respaldo: ' + flojas + '</p>' : '<p>Todas tus preguntas tienen más de una fuente.</p>');
    var a = i.analisis;
    if (a && c.conIA() && a.pasos && a.pasos.length) h += '<p class="ca-help">El último análisis de la IA sugiere:</p><ul class="ci-lista">' + a.pasos.map(function (x) { return '<li><p data-no-i18n>' + esc(x.texto) + '</p></li>'; }).join('') + '</ul>';
    return h;
  }

  /* ---------- fuentes: primero las que Clío consulta; las demás, cuando se piden ---------- */
  function chips(p, fuentes, chip, ab) {
    var suyas = p.fuentes.map(c.fuente).filter(Boolean), auto = suyas.filter(function (f) { return f.auto; }), otrasAuto = fuentes.filter(function (f) { return f.auto && auto.indexOf(f) < 0; });
    var mano = suyas.filter(function (f) { return !f.auto; }).concat(fuentes.filter(function (f) { return !f.auto && suyas.indexOf(f) < 0; })), en = function (l) { return l.some(function (f) { return f.id === ab; }); };
    return (auto.length ? '<p class="ca-help cx-k">Clío busca por ti en:</p><div class="ca-ex" role="group" aria-label="Dónde buscar">' + auto.map(chip).join('') + '</div>' : '') +
      (otrasAuto.length ? '<details class="ct-mas"' + (en(otrasAuto) || !auto.length ? ' open' : '') + '><summary class="ca-more"><span>Más fuentes que Clío consulta sola</span>&nbsp;<span data-no-i18n>(' + otrasAuto.length + ')</span></summary><div class="ca-ex">' + otrasAuto.map(chip).join('') + '</div></details>' : '') +
      '<details class="ct-mas"' + (en(mano) || !auto.length && !otrasAuto.length ? ' open' : '') + '><summary class="ca-more">Fuentes que se abren a mano</summary><p class="ca-help">Las primeras son las sugeridas para esta pregunta.</p><div class="ca-ex">' + mano.map(chip).join('') + '</div></details>';
  }

  /* ---------- lo que recibe el tutor: pantalla, hipótesis y hechos; nunca los documentos propios ---------- */
  var PANTALLA = { '': 'Inicio de Clío', buscar: 'Buscador de proyectos de ley', tema: 'Elegir las preguntas de una investigación nueva', caminos: 'Elegir entre un resultado rápido y una investigación completa', rapida: 'Resultado rápido', exp: 'Expediente de un proyecto de ley', mis: 'Lista de sus investigaciones', contenido: 'Crear contenido para redes', leer: 'Lectura de una investigación publicada', revision: 'Revisión del equipo' };
  var PESTANA = { exp: 'Preguntas y fuentes', nb: 'Cuaderno', vista: 'Panorama', mapa: 'Mapa de ideas', ia: 'Asistente' };
  function contexto() {
    if (!S.inv && window.ClioAhora) { var ahora = ClioAhora(); if (ahora) return ahora; }
    var i = S.inv, r = location.hash.replace(/^#/, '').split('/')[0], l = ['Pantalla: ' + (i ? 'Mesa de trabajo, pestaña ' + (i.boletin && S.tab === 'exp' ? 'Expediente' : PESTANA[S.tab] || 'Preguntas y fuentes') : PANTALLA[r] || 'Clío')];
    if (!i) return l.join('\n');
    l.push('Tema: ' + ((i.guia && i.guia.inquietud) || i.tituloProyecto || i.pregunta || '')); if (i.boletin) l.push('Boletín: ' + i.boletin);
    if (i.pais && i.pais !== 'CL') l.push('País que investiga: ' + LDPaises.nombre(i.pais));
    var de = function (k) { return i.notas.filter(function (n) { return n.capa === k && String(n.texto || '').trim(); }); }, hs = de('HECHO'), propios = hs.filter(function (n) { return n.origen === 'documento'; }).length;
    de('HIPOTESIS').forEach(function (n) { l.push('Hipótesis no probada: ' + n.texto); });
    if (i.guia) l.push('Preguntas:\n' + i.guia.preguntas.map(function (p) { return '- ' + p.texto; }).join('\n'));
    l.push('Hechos guardados:'); hs.filter(function (n) { return n.origen !== 'documento'; }).forEach(function (n) { l.push('- [' + (n.fecha_fuente || 'sin fecha') + '; ' + (n.fuente || 'sin nombre de fuente') + (n.url ? '' : '; por respaldar, sin enlace') + '] ' + String(n.texto).slice(0, 400)); });
    i.pistas.forEach(function (p) { l.push('- [' + (p.fecha || 'sin fecha') + '; expediente] ' + p.titulo); });
    if (hs.length - propios + i.pistas.length === 0) l.push('- ninguno');
    l.push('Lo que concluye: ' + (String(i.conclusion || '').trim() || 'todavía no lo escribe'));
    var a = i.analisis; if (a) l.push('Lo que Clío le observó' + (a.al_dia === false ? ' (antes de sus últimos cambios)' : '') + ':' + [a.hipotesis && 'sobre su hipótesis: ' + a.hipotesis.texto, a.conclusion && 'sobre su conclusión: ' + a.conclusion.texto].concat((a.contradicciones || []).map(function (x) { return 'se contradice: ' + x.texto; }), (a.vacios || []).map(function (x) { return 'falta: ' + x.texto; }), (a.pasos || []).map(function (x) { return 'buscar: ' + x.texto; })).filter(Boolean).map(function (x) { return '\n- ' + x; }).join(''));
    if (propios) l.push('Además hay ' + propios + ' citas de documentos propios. No se incluyen aquí por privacidad.');
    return l.join('\n').slice(0, 12000);
  }
  window.LDClio = { activo: function () { return S.inv || activa() || window.ClioAhora && ClioAhora() ? { title: 'Clío', module: 'clio', page: location.pathname, get content() { return contexto(); } } : null; } };

  /* ---------- acciones ---------- */
  root.addEventListener('toggle', function (ev) { if (ev.target.id === 'cxTraer') m.ab = ev.target.open; }, true);
  root.addEventListener('submit', function (ev) {
    if (ev.target.id !== 'cxUrlF') return; ev.preventDefault();
    var u = document.getElementById('cxUrl').value.trim(); if (!u) return; m.url = u;
    esperar('buscar', 'Leyendo la página…', api('/material/enlace', { method: 'POST', body: { url: u } }).then(function (r) { r.trozos = trozar(r.parrafos); if (!r.trozos.length) r.trozos = [{ t: r.titulo }]; return r; }));
  });
  root.addEventListener('input', function (ev) {
    var t = ev.target; if (t.id === 'cxUrl') m.url = t.value;
    else if (t.id === 'cxBu' && m.res) { m.res.busca = t.value; m.res.ver = VER; document.getElementById('cxLista').innerHTML = lista(m.res); }
    else if (t.id === 'cxFe' && m.res) m.res.fecha = t.value;
  });
  root.addEventListener('change', function (ev) {
    var t = ev.target;
    if (t.id === 'cxDoc' && t.files[0]) esperar('leer', 'Abriendo tu documento…', leerArchivo(t.files[0]));
    else if (t.id === 'cxP' && m.res) m.res.pregunta = t.value;
    else if (t.hasAttribute('data-cx-k') && m.res) {
      var k = +t.getAttribute('data-cx-k'), l = m.res.sel, b = root.querySelector('[data-cx=guardar]');
      if (t.checked) l.push(k); else l.splice(l.indexOf(k), 1); b.textContent = boton(m.res); b.disabled = m.res.doc && !l.length;
    }
  });
  root.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-cx]'); if (!t || !m.res) return; var a = t.getAttribute('data-cx');
    if (a === 'guardar') guardar();
    else if (a === 'cancelar') { m = { ab: true, url: '' }; pintar(); var u = document.getElementById('cxUrl'); if (u) u.focus({ preventScroll: true }); }
    else if (a === 'mas') { var v = m.res.ver; m.res.ver += 10; document.getElementById('cxLista').innerHTML = lista(m.res); var n = root.querySelectorAll('[data-cx-k]')[v]; if (n) n.focus(); }
  });
  return { activa: activa, traer: traer, mapa: mapa, chips: chips, limpiar: function () { m = { ab: false, url: '' }; }, _trozar: trozar, _hallar: hallar };
};

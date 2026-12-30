/* =========================================================
   Clío · «Pega aquí lo que encontraste»
   Un solo cuadro para lo que la persona trae a mano: de una fuente que Clío no puede leer sola, o de cualquier página, documento o registro.
   Nació de usar el cuaderno en un teléfono el 29 de diciembre de 2026: al volver del sitio se perdía lo escrito, un texto largo se cortaba
   sin aviso, sin enlace no se podía guardar y la fuente llevaba el nombre del botón, no el del enlace.
     - el borrador se guarda en este equipo a cada letra, por investigación y pregunta
     - un texto largo se reparte en varios hechos, sin cortar frases
     - sin enlace queda «por respaldar»: sirve para no olvidarlo, pero no cuenta para analizar ni para publicar
   No usa IA y no sale del equipo hasta que la persona lo guarda. clio-tema.js lo dibuja: ClioPegar(c).
   ========================================================= */
(function (g) {
  'use strict';
  var TROZO = 1750, PARTES = 6, LLAVE = 'clio-pega', DIAS = 30;
  function limpio(t) { return String(t || '').replace(/\r/g, '').replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim(); }
  // Frases enteras hasta llenar cada parte. Solo una frase sin puntos, más larga que una parte, se corta entre dos palabras.
  function partir(t) {
    t = limpio(t); if (t.length <= TROZO) return t ? [t] : [];
    var l = [], buf = ''; (t.match(/[^.!?\n]+(?:[.!?]+["»”)]*|\n|$)\s*|\n+/g) || [t]).forEach(function (f) {
      while (f.length > TROZO) { if (buf.trim()) { l.push(buf.trim()); buf = ''; } var k = f.lastIndexOf(' ', TROZO); if (k < 200) k = TROZO; l.push(f.slice(0, k).trim()); f = f.slice(k).trim(); }
      if (buf.length + f.length > TROZO && buf.trim()) { l.push(buf.trim()); buf = ''; } buf += f;
    }); if (buf.trim()) l.push(buf.trim()); return l;
  }
  function sitio(u) { var m = String(u || '').trim().match(/^https?:\/\/(?:www\.)?([^\/?#:]+\.[^\/?#:]{2,})/i); return m ? m[1].toLowerCase() : ''; }
  // El nombre sale del enlace, no del botón que se tocó. Entre dos que calzan, el dominio más preciso.
  var CONOCIDOS = { 'infolobby.cl': 'Registro de lobby', 'leylobby.gob.cl': 'Registro de lobby', 'camara.cl': 'Cámara de Diputadas y Diputados', 'senado.cl': 'Senado', 'bcn.cl': 'Biblioteca del Congreso', 'sma.gob.cl': 'Superintendencia del Medio Ambiente', 'minsal.cl': 'Ministerio de Salud', 'mineduc.cl': 'Ministerio de Educación', 'minvu.gob.cl': 'Ministerio de Vivienda', 'diariooficial.interior.gob.cl': 'Diario Oficial', 'presupuestoabierto.gob.cl': 'Presupuesto Abierto', 'tdlc.cl': 'Tribunal de la Libre Competencia', 'tribunalambiental.cl': 'Tribunal Ambiental' };
  function nombreDe(u, fuentes) {
    var s = sitio(u); if (!s) return ''; var l = Object.keys(CONOCIDOS).map(function (k) { return [k, CONOCIDOS[k]]; }).concat((fuentes || []).filter(function (f) { return f.url && !/^w_|^prensa$/.test(f.id); }).map(function (f) { return [sitio(f.url), f.nombre]; }));
    var c = l.filter(function (x) { return x[0] && (s === x[0] || s.slice(-x[0].length - 1) === '.' + x[0]); }).sort(function (a, b) { return b[0].length - a[0].length; })[0]; return c ? c[1] : s;
  }
  // Si pegó el enlace junto con el texto, se separa solo.
  function separar(t) { var m = String(t || '').match(/https?:\/\/[^\s<>"«»]+[^\s<>"«».,;:)]/i); return m ? { url: m[0], texto: limpio(String(t).replace(m[0], ' ')) } : { url: '', texto: limpio(t) }; }
  // De lo escrito a los hechos del cuaderno.
  function aHechos(d, fuentes, nombreFuente) {
    var l = partir(d.tx).slice(0, PARTES), url = sitio(d.url) ? d.url.trim() : '', ref = limpio(d.ref).slice(0, 120), n = url ? nombreDe(url, fuentes) : [nombreFuente, ref].filter(Boolean).join(', ');
    return l.map(function (t, i) { t = t.replace(/\n+/g, ' '); if (d.modo === 'cita') t = '«' + t.replace(/^[«"“]+|[»"”]+$/g, '') + '»'; return { texto: t + (l.length > 1 ? ' (parte ' + (i + 1) + ' de ' + l.length + ')' : ''), url: url, fuente: n.slice(0, 190), fecha: d.fe || null }; });
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { partir: partir, nombreDe: nombreDe, separar: separar, aHechos: aHechos, TROZO: TROZO, PARTES: PARTES }; return; }

  g.ClioPegar = function (c) {
    var esc = c.esc, root = c.root, T = function (s) { return g.LDI18N ? LDI18N.t(s) : s; };
    function leer() { try { var x = JSON.parse(localStorage.getItem(LLAVE) || '{}') || {}, v = Date.now() - DIAS * 864e5; Object.keys(x).forEach(function (k) { if (!(x[k].t > v)) delete x[k]; }); return x; } catch (e) { return {}; } }
    function escribir(x) { try { localStorage.setItem(LLAVE, JSON.stringify(x)); } catch (e) { /* sin espacio: queda en la pantalla */ } }
    function llave(p) { return c.inv().id + '|' + p.p; }
    function borrador(p) { return leer()[llave(p)] || null; }
    function olvidar(p) { var x = leer(); delete x[llave(p)]; escribir(x); }
    // Al volver a la página, el cuadro se abre solo donde se quedó.
    function pendiente() { var x = leer(), i = c.inv(), l = Object.keys(x).filter(function (k) { return k.indexOf(i.id + '|') === 0 && (x[k].tx || x[k].url); }).sort(function (a, b) { return x[b].t - x[a].t; })[0]; return l ? { p: l.slice(i.id.length + 1), f: x[l].f } : null; }
    var val = function (id) { var e = document.getElementById(id); return e ? e.value : ''; };
    function ahora() { var r = root.querySelector('[name=ctModo]:checked'); return { tx: val('ctTx'), url: val('ctUrl').trim(), ref: val('ctRef').trim(), fe: val('ctFe'), modo: r ? r.value : 'cita' }; }
    function html(p, f) {
      var d = borrador(p) || {}, volvio = !!(d.tx || d.url), pegar = !!(navigator.clipboard && navigator.clipboard.readText);
      return (f.url && f.id !== 'pegar' ? '<ol class="ct-pasos"><li><a class="clio-btn" href="' + esc(c.direccion(f)) + '" target="_blank" rel="noopener">' + (c.esChile() ? 'Abrir el sitio oficial ↗' : 'Abrir el sitio ↗') + '</a></li><li>Copia la parte que responde tu pregunta y, si puedes, el enlace.</li><li>Vuelve y pégalo aquí. Lo que escribas no se pierde.</li></ol>' : '') +
        (volvio ? '<div class="ca-note ca-note--ok" role="status">Recuperé lo que estabas anotando.</div>' : '') +
        '<form id="ctAnotar" class="ct-pega" novalidate><label class="ca-lab" for="ctTx">Pega aquí lo que encontraste</label>' + (pegar ? '<button class="clio-btn" type="button" data-ct-pegar>Pegar lo que copié</button>' : '') +
        '<textarea id="ctTx" rows="6">' + esc(d.tx || '') + '</textarea><p class="ca-help" id="ctLargo" aria-live="polite"></p>' +
        '<fieldset class="ct-modo"><legend>¿De quién son esas palabras?</legend><label><input type="radio" name="ctModo" value="cita"' + (d.modo === 'mias' ? '' : ' checked') + '><span>Es una cita textual de la fuente</span></label><label><input type="radio" name="ctModo" value="mias"' + (d.modo === 'mias' ? ' checked' : '') + '><span>Lo escribí con mis palabras</span></label></fieldset>' +
        '<label class="ca-lab" for="ctUrl">Enlace a la página o al documento</label><input type="url" id="ctUrl" maxlength="600" placeholder="https://…" value="' + esc(d.url || '') + '"><p class="ca-help" id="ctFuente" aria-live="polite"></p>' +
        '<div id="ctRefC"><label class="ca-lab" for="ctRef">¿No tiene enlace? Escribe cómo encontrarlo</label><input type="text" id="ctRef" maxlength="120" placeholder="' + esc(T('Rol, número o nombre del documento')) + '" value="' + esc(d.ref || '') + '"></div>' +
        '<label class="ca-lab" for="ctFe">Fecha del documento (si la tiene)</label><input type="date" id="ctFe" value="' + esc(d.fe || '') + '">' +
        '<p class="ca-save" id="ctPegaM" role="status"></p><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="submit">Guardar en mi cuaderno</button><button class="clio-btn clio-btn--ghost" type="button" data-ct-descartar>Cancelar</button></div></form>';
    }
    // Lo que cambia mientras escribe: en cuántas partes queda, de quién es el enlace y si va a quedar por respaldar.
    function avisar() {
      var d = ahora(), l = document.getElementById('ctLargo'), f = document.getElementById('ctFuente'), r = document.getElementById('ctRefC'); if (!l) return; var n = partir(d.tx).length, si = sitio(d.url);
      document.getElementById('ctPegaM').textContent = ''; l.textContent = n > PARTES ? T('Es muy largo. Deja solo la parte que responde tu pregunta.') : n > 1 ? T('Es largo: se guardará en varias partes, sin cortar frases. Partes: {0}').replace('{0}', n) : '';
      f.textContent = si ? T('Fuente: {0}').replace('{0}', T(nombreDe(d.url, c.fuentes()))) : d.url ? T('Ese enlace no está completo: tiene que empezar con https://') : T('Sin enlace queda «por respaldar»: no cuenta para analizar ni para publicar hasta que lo agregues.'); r.hidden = !!si;
    }
    function anotar() { var p = c.panel(), d = ahora(), x; if (!p) return; if (!d.tx.trim() && !d.url && !d.ref) return olvidar(p); x = leer(); d.f = p.f; d.t = Date.now(); x[llave(p)] = d; escribir(x); }
    function recibir(t) {
      var a = document.getElementById('ctTx'), u = document.getElementById('ctUrl'), s = separar(t); if (!a) return; if (s.url && !u.value) u.value = s.url; else s.texto = limpio(t);
      if (s.texto) { a.value = (a.value.trim() ? a.value.trim() + '\n\n' : '') + s.texto; var r = root.querySelector('[name=ctModo][value=cita]'); if (r) r.checked = true; } avisar(); anotar();
    }
    root.addEventListener('input', function (ev) { if (ev.target.closest('#ctAnotar')) { avisar(); anotar(); } });
    root.addEventListener('change', function (ev) { if (ev.target.closest('#ctAnotar')) anotar(); });
    root.addEventListener('paste', function (ev) { if (ev.target.id !== 'ctTx' || ev.target.value.trim()) return; var t = ev.clipboardData && ev.clipboardData.getData('text'); if (t) { ev.preventDefault(); recibir(t); } });
    root.addEventListener('click', function (ev) {
      var t = ev.target.closest('button'), p = c.panel(); if (!t || !p) return;
      if (t.hasAttribute('data-ct-pegar')) navigator.clipboard.readText().then(function (x) { var m = document.getElementById('ctPegaM'); if (x.trim()) recibir(x); else m.textContent = T('No hay nada copiado todavía.'); }, function () { var a = document.getElementById('ctTx'); document.getElementById('ctPegaM').textContent = T('El navegador no dejó pegar con el botón. Mantén el dedo apretado en el cuadro y elige «Pegar».'); a.focus(); });
      if (t.hasAttribute('data-ct-descartar')) { var d = ahora(); if (d.tx.trim() && !confirm(T('¿Descartar lo que escribiste?'))) return; olvidar(p); c.cerrar(); }
    });
    root.addEventListener('submit', function (ev) {
      if (ev.target.id !== 'ctAnotar') return; ev.preventDefault(); var p = c.panel(), d = ahora(), m = document.getElementById('ctPegaM'), n = partir(d.tx).length;
      if (!n) { m.textContent = T('Falta pegar o escribir lo que encontraste.'); return document.getElementById('ctTx').focus(); }
      if (n > PARTES) { m.textContent = T('Es muy largo. Deja solo la parte que responde tu pregunta.'); return document.getElementById('ctTx').focus(); }
      if (d.url && !sitio(d.url)) { m.textContent = T('Ese enlace no está completo: tiene que empezar con https://'); return document.getElementById('ctUrl').focus(); }
      var h = aHechos(d, c.fuentes(), p.f === 'pegar' ? '' : c.fuente(p.f).nombre); olvidar(p); c.guardar(h);
    });
    return { html: html, avisar: avisar, pendiente: pendiente };
  };
})(typeof window !== 'undefined' ? window : this);

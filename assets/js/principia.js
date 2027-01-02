/* =========================================================
   Principia Matemática · prótesis cognitiva de LogoDemocracy
   La matemática como lenguaje: leer, traducir y calcular,
   desde la primera ecuación hasta el teorema fundamental del cálculo.

   Principios (benchmarking): aprender haciendo (Brilliant, Mathigon),
   predecir antes de ver (Desmos), retroalimentación que interpreta el
   error (Desmos), de lo concreto a lo simbólico (DragonBox), niveles de
   dominio (Khan Academy), práctica intercalada (Rohrer), historia como
   relato (Mathigon) y gamificación moderada, sin castigo.
   ========================================================= */
(function () {
  'use strict';

  var CLAVE = 'ld_principia_v1';
  var NIVELES = ['sin-empezar', 'intentado', 'familiar', 'competente', 'dominado'];
  var NIVEL_TXT = {
    'sin-empezar': 'Sin empezar', intentado: 'Intentado', familiar: 'Familiar',
    competente: 'Competente', dominado: 'Dominado'
  };
  var EJ_POR_RONDA = 5;
  var redibujos = [];

  /* ---------------- utilidades ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* Traducción (assets/js/i18n.js): el texto en español es la clave. Si no hay catálogo
   * o traducción, devuelve el español tal cual. Las plantillas usan {0}, {1}… */
  function tx(s, vals) {
    var L = window.LDI18N, r = (L && typeof L.t === 'function') ? L.t(s, s) : s;
    return vals ? String(r).replace(/\{(\d+)\}/g, function (m, n) { return n in vals ? String(vals[n]) : m; }) : r;
  }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function fmt(n, dec) {
    if (!isFinite(n)) return String(n);
    if (dec == null) dec = 4;
    var r = Math.round(n * Math.pow(10, dec)) / Math.pow(10, dec);
    return String(r).replace('.', ',');
  }
  function fmtTex(n, dec) { return fmt(n, dec).replace(',', '{,}'); }
  function parseNum(s) {
    s = String(s || '').trim().replace(/\u2212/g, '-').replace(/\s+/g, '').replace(/^\$/, '');
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, ''); /* 6.000 = seis mil (es-CL) */
    s = s.replace(',', '.');
    if (!s) return NaN;
    var m = s.match(/^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/);
    if (m) { var d = parseFloat(m[2]); return d === 0 ? NaN : parseFloat(m[1]) / d; }
    if (!/^-?\d*\.?\d+$/.test(s)) return NaN;
    return parseFloat(s);
  }
  /* Teclado propio para responder: en el teléfono el teclado del sistema a veces no trae
   * la barra de fracción ni el signo menos, o tapa el ejercicio. En pantallas táctiles el
   * campo no abre el teclado del sistema (inputmode="none"); con teclado físico se escribe igual. */
  function teclado(form) {
    var inp = form.querySelector('input'); if (!inp) return;
    var tactil = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (tactil) inp.setAttribute('inputmode', 'none');
    var teclas = ['7', '8', '9', 'borrar', '4', '5', '6', '/', '1', '2', '3', '-', '0', ',', 'limpiar', 'ok'];
    var rot = { borrar: '⌫', '/': '<span class="pm-k-frac">a/b</span>', '-': '−', limpiar: 'C', ok: tx('Comprobar') };
    var aria = { borrar: tx('Borrar'), '/': tx('Fracción'), '-': tx('Menos'), ',': tx('Coma decimal'), limpiar: tx('Borrar todo'), ok: tx('Comprobar') };
    var pad = document.createElement('div');
    pad.className = 'pm-keypad'; pad.setAttribute('role', 'group'); pad.setAttribute('aria-label', tx('Teclado numérico'));
    pad.innerHTML = teclas.map(function (t) {
      return '<button type="button" class="pm-key' + (t === 'ok' ? ' pm-key-ok' : /^\d$/.test(t) ? '' : ' pm-key-op') + '" data-k="' + t + '" aria-label="' + esc(aria[t] || t) + '">' + (rot[t] || t) + '</button>';
    }).join('');
    form.appendChild(pad);
    form.classList.add('pm-con-teclado');
    var envio = form.querySelector('button[type="submit"]'); if (envio) envio.classList.add('pm-envio-oculto');
    pad.addEventListener('pointerdown', function (ev) { if (ev.target.closest('.pm-key')) ev.preventDefault(); });
    pad.addEventListener('click', function (ev) {
      var b = ev.target.closest('.pm-key'); if (!b || inp.disabled) return;
      var k = b.getAttribute('data-k'), v = inp.value;
      var a = inp.selectionStart == null ? v.length : inp.selectionStart, z = inp.selectionEnd == null ? v.length : inp.selectionEnd;
      if (document.activeElement !== inp) { a = z = v.length; }
      if (k === 'ok') { if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { cancelable: true })); return; }
      if (k === 'limpiar') { v = ''; a = 0; }
      else if (k === 'borrar') { if (a === z && a > 0) a--; v = v.slice(0, a) + v.slice(z); }
      else if (k === '-') {
        /* el menos va al inicio o justo después de la barra de fracción; si ya está, se quita */
        var corte = v.lastIndexOf('/', a - 1) + 1;
        if (v.charAt(corte) === '-') { v = v.slice(0, corte) + v.slice(corte + 1); a = Math.max(corte, a - 1); }
        else { v = v.slice(0, corte) + '-' + v.slice(corte); a++; }
      }
      else { v = v.slice(0, a) + k + v.slice(z); a += k.length; }
      inp.value = v;
      try { inp.focus({ preventScroll: true }); inp.setSelectionRange(a, a); } catch (x) { /* nada */ }
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    });
    var obs = new MutationObserver(function () { pad.querySelectorAll('button').forEach(function (b) { b.disabled = inp.disabled; }); });
    obs.observe(inp, { attributes: true, attributeFilter: ['disabled'] });
  }
  function igual(a, b) { return Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)); }
  function hoy() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function diasEntre(a, b) {
    var pa = a.split('-'), pb = b.split('-');
    var da = Date.UTC(+pa[0], +pa[1] - 1, +pa[2]), db = Date.UTC(+pb[0], +pb[1] - 1, +pb[2]);
    return Math.round((db - da) / 86400000);
  }

  /* KaTeX: si no carga, se muestra el texto plano. */
  function T(s, display) {
    if (window.katex && typeof window.katex.renderToString === 'function') {
      try {
        return window.katex.renderToString(display ? s : s.replace(/\\frac\{/g, '\\dfrac{'), { throwOnError: false, displayMode: !!display, strict: false });
      } catch (e) { /* cae al texto */ }
    }
    return '<code>' + esc(s) + '</code>';
  }
  /* Polinomio en tex: términos [[coef, 'x^2'], [coef, 'x'], [coef, '']] */
  function poly(terms) {
    var out = '';
    terms.forEach(function (t) {
      var c = t[0], v = t[1];
      if (c === 0) return;
      var abs = Math.abs(c);
      var cuerpo = v ? ((abs === 1 ? '' : abs) + v) : String(abs);
      if (!out) out = (c < 0 ? '-' : '') + cuerpo;
      else out += (c < 0 ? ' - ' : ' + ') + cuerpo;
    });
    return out || '0';
  }
  function par(n) { return n < 0 ? '(' + n + ')' : String(n); }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a || 1; }

  /* ---------------- estado (localStorage protegido) ---------------- */
  var S = cargar();
  function base() {
    return { xp: 0, racha: { ultimo: null, dias: 0 }, caps: {}, sellos: {}, dict: {}, evidencias: [], predicciones: [], prefs: { escala: 1, gramatica: true }, objetivos: [], diag: null, pendientes: [], hipServidor: null, vioBienvenida: false };
  }
  function cargar() {
    try {
      var raw = localStorage.getItem(CLAVE);
      if (raw) {
        var d = JSON.parse(raw), b = base();
        for (var k in b) if (!(k in d)) d[k] = b[k];
        return d;
      }
    } catch (e) { /* almacenamiento no disponible */ }
    return base();
  }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(S)); } catch (e) { /* sin persistencia */ } }
  function cap(id) {
    if (!S.caps[id]) S.caps[id] = { nivel: 'sin-empezar', rondas: 0, mejor: 0, repasoOk: 0, historia: false, explorado: false };
    return S.caps[id];
  }
  function subirNivel(id, nuevo) {
    var c = cap(id);
    if (NIVELES.indexOf(nuevo) > NIVELES.indexOf(c.nivel)) c.nivel = nuevo;
  }
  function marcarRacha() {
    var h = hoy(), r = S.racha;
    if (r.ultimo === h) return;
    r.dias = (r.ultimo && diasEntre(r.ultimo, h) === 1) ? r.dias + 1 : 1;
    r.ultimo = h;
  }
  /* Evidencia de aprendizaje: queda local y se anuncia en el EventBus
     para que Rey Filósofo pueda sumarla a la hipótesis de aprendizaje. */
  function evidencia(tipo, datos) {
    var ev = { modulo: 'principia', tipo: tipo, ts: new Date().toISOString() };
    for (var k in datos) ev[k] = datos[k];
    S.evidencias.push(ev);
    if (S.evidencias.length > 300) S.evidencias = S.evidencias.slice(-300);
    guardar();
    try { if (window.EventBus && typeof window.EventBus.emit === 'function') window.EventBus.emit('principia:evidencia', ev); } catch (e) { /* opcional */ }
  }

  /* ---------------- gráficos en canvas ---------------- */
  function colores() {
    var cs = getComputedStyle(document.body);
    function v(n, d) { return (cs.getPropertyValue(n) || '').trim() || d; }
    return {
      tinta: v('--ld-text', '#1f2328'), suave: v('--ld-muted', '#57534a'), borde: v('--ld-border', '#d3ccbb'),
      acento: v('--ld-accent', '#1a7f37'), var: v('--pm-var', '#0969da'), op: v('--pm-op', '#8250df'),
      big: v('--pm-big', '#bc4c00'), oro: v('--pm-gold', '#9a6700'), fondo: v('--ld-bg', '#f6f3ec')
    };
  }
  function lienzo(host, proporcion) {
    var c = document.createElement('canvas');
    c.className = 'pm-canvas';
    host.appendChild(c);
    var api = { canvas: c, w: 0, h: 0, ctx: null, v: null, col: null };
    api.ajustar = function () {
      var w = Math.max(260, Math.min(680, host.clientWidth || 320));
      var h = Math.round(w * (proporcion || 0.62));
      var dpr = window.devicePixelRatio || 1;
      c.width = w * dpr; c.height = h * dpr; c.style.height = h + 'px';
      api.w = w; api.h = h; api.ctx = c.getContext('2d');
      api.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      api.col = colores();
      api.ctx.clearRect(0, 0, w, h);
    };
    api.vista = function (v) { api.v = v; };
    api.X = function (x) { var v = api.v, p = 30; return p + (x - v.x0) / (v.x1 - v.x0) * (api.w - 2 * p); };
    api.Y = function (y) { var v = api.v, p = 24; return api.h - p - (y - v.y0) / (v.y1 - v.y0) * (api.h - 2 * p); };
    api.ejes = function (pasoX, pasoY) {
      var g = api.ctx, v = api.v, col = api.col;
      g.lineWidth = 1; g.strokeStyle = col.borde; g.globalAlpha = 0.5;
      for (var x = Math.ceil(v.x0 / pasoX) * pasoX; x <= v.x1; x += pasoX) { g.beginPath(); g.moveTo(api.X(x), api.Y(v.y0)); g.lineTo(api.X(x), api.Y(v.y1)); g.stroke(); }
      for (var y = Math.ceil(v.y0 / pasoY) * pasoY; y <= v.y1; y += pasoY) { g.beginPath(); g.moveTo(api.X(v.x0), api.Y(y)); g.lineTo(api.X(v.x1), api.Y(y)); g.stroke(); }
      g.globalAlpha = 1; g.strokeStyle = col.suave; g.lineWidth = 1.5;
      if (v.y0 <= 0 && v.y1 >= 0) { g.beginPath(); g.moveTo(api.X(v.x0), api.Y(0)); g.lineTo(api.X(v.x1), api.Y(0)); g.stroke(); }
      if (v.x0 <= 0 && v.x1 >= 0) { g.beginPath(); g.moveTo(api.X(0), api.Y(v.y0)); g.lineTo(api.X(0), api.Y(v.y1)); g.stroke(); }
      g.fillStyle = col.suave; g.font = '11px "IBM Plex Mono", monospace';
      for (x = Math.ceil(v.x0 / pasoX) * pasoX; x <= v.x1; x += pasoX) if (Math.abs(x) > 1e-9) g.fillText(fmt(x, 2), api.X(x) - 4, api.Y(Math.max(v.y0, Math.min(0, v.y1))) + 14);
      for (y = Math.ceil(v.y0 / pasoY) * pasoY; y <= v.y1; y += pasoY) if (Math.abs(y) > 1e-9) g.fillText(fmt(y, 2), api.X(Math.max(v.x0, Math.min(0, v.x1))) + 4, api.Y(y) - 3);
    };
    api.curva = function (f, color, ancho, desde, hasta) {
      var g = api.ctx, v = api.v, a = desde == null ? v.x0 : desde, b = hasta == null ? v.x1 : hasta, n = 240, ini = false;
      g.strokeStyle = color; g.lineWidth = ancho || 2.5; g.beginPath();
      for (var i = 0; i <= n; i++) {
        var x = a + (b - a) * i / n, y = f(x);
        if (!isFinite(y) || y < v.y0 - 50 || y > v.y1 + 50) { ini = false; continue; }
        if (!ini) { g.moveTo(api.X(x), api.Y(y)); ini = true; } else g.lineTo(api.X(x), api.Y(y));
      }
      g.stroke();
    };
    api.punto = function (x, y, color, r) {
      var g = api.ctx; g.fillStyle = color; g.beginPath(); g.arc(api.X(x), api.Y(y), r || 6, 0, Math.PI * 2); g.fill();
    };
    api.linea = function (x0, y0, x1, y1, color, ancho, guion) {
      var g = api.ctx; g.strokeStyle = color; g.lineWidth = ancho || 2; g.setLineDash(guion ? [6, 5] : []);
      g.beginPath(); g.moveTo(api.X(x0), api.Y(y0)); g.lineTo(api.X(x1), api.Y(y1)); g.stroke(); g.setLineDash([]);
    };
    api.texto = function (s, x, y, color) {
      var g = api.ctx; g.fillStyle = color || api.col.tinta; g.font = '600 13px "IBM Plex Sans", sans-serif'; g.fillText(s, api.X(x), api.Y(y));
    };
    api.ajustar();
    return api;
  }
  function redibujarTodo() { redibujos = redibujos.filter(function (f) { return f() !== false; }); }
  var tResize;
  window.addEventListener('resize', function () { clearTimeout(tResize); tResize = setTimeout(redibujarTodo, 150); });
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-theme-cycle],[data-theme-set]')) setTimeout(redibujarTodo, 60);
  });

  function deslizador(host, o, alCambiar) {
    var w = document.createElement('div');
    w.className = 'pm-slider';
    var id = 'pms' + Math.random().toString(36).slice(2, 8);
    w.innerHTML = '<label for="' + id + '"><span>' + o.etiqueta + '</span><output></output></label>' +
      '<input type="range" id="' + id + '" min="' + o.min + '" max="' + o.max + '" step="' + o.paso + '" value="' + o.valor + '">';
    host.appendChild(w);
    var inp = w.querySelector('input'), out = w.querySelector('output');
    function upd() { var v = parseFloat(inp.value); out.textContent = o.mostrar ? o.mostrar(v) : fmt(v); alCambiar(v); }
    inp.addEventListener('input', upd);
    setTimeout(upd, 0);
    return inp;
  }

  /* ---------------- laboratorios (predecir → explorar → comparar) ---------------- */
  function laboratorio(host, cfg, alTerminar) {
    var card = document.createElement('div');
    card.className = 'pm-card';
    card.innerHTML = '<p class="pm-kicker">' + tx('Primero, predice') + '</p><p class="pm-predict-q">' + tx(cfg.pregunta) + '</p>' +
      '<div class="pm-opts" role="group" aria-label="' + esc(tx('Tu predicción')) + '"></div>' +
      '<p class="pm-muted" data-aviso>' + tx('Elige una opción: el laboratorio se abre cuando te comprometes con una predicción.') + '</p>';
    host.appendChild(card);
    var opts = card.querySelector('.pm-opts');
    var lab = document.createElement('div');
    lab.className = 'pm-card pm-lab';
    lab.setAttribute('aria-disabled', 'true');
    host.appendChild(lab);
    var eleccion = null;
    cfg.opciones.forEach(function (o, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'pm-opt'; b.innerHTML = tx(o);
      b.addEventListener('click', function () {
        if (eleccion !== null) return;
        eleccion = i;
        enCurso = true; /* una predicción hecha no se pierde al cambiar de idioma */
        opts.querySelectorAll('.pm-opt').forEach(function (x, j) { x.disabled = true; x.setAttribute('aria-pressed', String(j === i)); });
        card.querySelector('[data-aviso]').textContent = tx('Anotado. Ahora explora y compruébalo tú.');
        lab.classList.add('on'); lab.removeAttribute('aria-disabled');
        var fin = document.createElement('div');
        fin.className = 'pm-row';
        fin.innerHTML = '<button type="button" class="pm-btn">' + tx('Comparar con mi predicción') + '</button>';
        lab.appendChild(fin);
        fin.querySelector('button').addEventListener('click', function () {
          fin.remove();
          var acierto = i === cfg.correcta;
          var r = document.createElement('div');
          r.className = 'pm-reveal';
          r.innerHTML = '<p><b>' + (acierto ? tx('Tu intuición acertó.') : tx('Tu intuición dijo otra cosa, y eso es valioso: ahora sabes dónde mirar.')) + '</b></p>' +
            '<p>' + tx('Predijiste {0}. Respuesta: {1}.', [tx(cfg.opciones[i]), tx(cfg.opciones[cfg.correcta])]) + '</p><p>' + tx(cfg.explicacion) + '</p>';
          lab.appendChild(r);
          S.predicciones.push({ cap: cfg.cap, acierto: acierto, ts: new Date().toISOString() });
          evidencia('prediccion', { cap: cfg.cap, acierto: acierto });
          alTerminar();
        });
      });
      opts.appendChild(b);
    });
    cfg.montar(lab);
  }

  /* ---------------- generadores de ejercicios ---------------- */
  /* Cada generador devuelve:
     { enunciado, formula?, tipo: 'num'|'opcion', respuesta, opciones?,
       errores: [{v, msg}], pistas: [2], solucion }
     Los textos pasan por tx() al generarse: el español es la clave del catálogo. */
  var PALABRAS = { 2: 'El doble', 3: 'El triple', 4: 'El cuádruple', 5: 'El quíntuple' };

  function opcion(enunciado, formula, correcta, incorrectas, pistas, solucion, msgs) {
    var todas = shuffle([{ h: correcta, ok: true }].concat(incorrectas.map(function (h, i) { return { h: h, ok: false, msg: (msgs || [])[i] }; })));
    var idx = 0, errores = [];
    todas.forEach(function (o, i) { if (o.ok) idx = i; else if (o.msg) errores.push({ v: i, msg: o.msg }); });
    return { enunciado: enunciado, formula: formula, tipo: 'opcion', respuesta: idx, opciones: todas.map(function (o) { return o.h; }), errores: errores, pistas: pistas, solucion: solucion };
  }

  var GEN = {
    numeros: [
      function () {
        var a = rnd(-9, 9) || 4, b = rnd(2, 5), c = pick([-6, -5, -4, -3, -2, 2, 3, 4]), r = a + b * c;
        return {
          enunciado: tx('Calcula respetando el orden de las operaciones.'), formula: a + ' + ' + b + '\\cdot(' + c + ')', tipo: 'num', respuesta: r,
          errores: [{ v: (a + b) * c, msg: tx('Sumaste primero. La multiplicación va antes que la suma.') },
            { v: a - b * c, msg: c < 0 ? tx('Revisa el signo: más por menos da menos.') : tx('Revisa el signo: más por más da más.') }],
          pistas: [tx('Primero la multiplicación: {0}.', [T(b + '\\cdot(' + c + ')')]), tx('{0}. Ahora súmale {1}.', [T(b + '\\cdot(' + c + ') = ' + b * c), par(a)])],
          solucion: T(a + ' + ' + par(b * c) + ' = ' + r)
        };
      },
      function () {
        var q = pick([2, 3, 4, 5, 6]), s = pick([2, 3, 4, 6]), p = rnd(1, q - 1), r2 = rnd(1, s - 1);
        var den = q * s / gcd(q, s), num = p * den / q + r2 * den / s, g = gcd(num, den);
        return {
          enunciado: tx('Suma las fracciones. Puedes responder con fracción (ej.: 5/6) o con decimal.'), formula: '\\frac{' + p + '}{' + q + '} + \\frac{' + r2 + '}{' + s + '}', tipo: 'num', respuesta: num / den,
          errores: [{ v: (p + r2) / (q + s), msg: tx('Sumaste numeradores y denominadores por separado. Media pizza más media pizza no es 2/4: es una pizza entera.') }],
          pistas: [tx('Solo se pueden sumar trozos del mismo tamaño: busca un denominador común.'), tx('Usa {0} como denominador común: {1}.', [den, T('\\frac{' + p * den / q + '}{' + den + '} + \\frac{' + r2 * den / s + '}{' + den + '}')])],
          solucion: T('\\frac{' + p * den / q + '}{' + den + '} + \\frac{' + r2 * den / s + '}{' + den + '} = \\frac{' + num + '}{' + den + '}' + (g > 1 ? ' = \\frac{' + num / g + '}{' + den / g + '}' : ''))
        };
      },
      function () {
        var d = pick([3, 4, 5]), n = pick([1, d - 1]), total = d * rnd(3, 30) * 100, r = total / d * n, miles = function (x) { return String(x).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
        return {
          enunciado: n === 1 ? tx('Una tienda descuenta un {0}/{1} del precio de un producto de ${2}. ¿De cuántos pesos es el descuento?', [n, d, miles(total)]) : tx('Una tienda descuenta los {0}/{1} del precio de un producto de ${2}. ¿De cuántos pesos es el descuento?', [n, d, miles(total)]), formula: '\\frac{' + n + '}{' + d + '}\\ \\text{de}\\ ' + total, tipo: 'num', respuesta: r,
          errores: [{ v: total * d / n, msg: tx('Lo hiciste al revés: «{0}/{1} de» significa dividir en {1} partes y tomar {0}.', [n, d]) },
            { v: total - r, msg: tx('Ese es el precio final. La pregunta es cuánto es el descuento.') }],
          pistas: [tx('Divide el total en {0} partes iguales.', [d]), tx('Cada parte vale {0}. Toma {1} de esas partes.', [total / d, n])],
          solucion: T(total + ' \\div ' + d + ' = ' + total / d + ',\\quad ' + total / d + '\\cdot ' + n + ' = ' + r)
        };
      }
    ],
    potencias: [
      function () {
        var a = rnd(2, 5), n = a === 5 ? rnd(2, 3) : rnd(2, 4), r = Math.pow(a, n);
        return {
          enunciado: tx('¿Cuánto vale esta potencia?'), formula: a + '^{' + n + '}', tipo: 'num', respuesta: r,
          errores: [{ v: a * n, msg: tx('Multiplicaste la base por el exponente. El exponente dice cuántas veces se multiplica {0} por sí mismo.', [a]) }],
          pistas: [tx('{0} significa multiplicar {1} por sí mismo {2} veces.', [T(a + '^{' + n + '}'), a, n]), T(Array(n + 1).join(a + '\\cdot').slice(0, -5)) + '.'],
          solucion: T(Array(n + 1).join(a + '\\cdot').slice(0, -5) + ' = ' + r)
        };
      },
      function () {
        var a = rnd(1, 9), b = rnd(2, 5), c = rnd(2, 4), r = a + b * c * c;
        return {
          enunciado: tx('Calcula respetando el orden de las operaciones.'), formula: a + ' + ' + b + '\\cdot ' + c + '^2', tipo: 'num', respuesta: r,
          errores: [{ v: (a + b) * c * c, msg: tx('Sumaste antes de multiplicar. El orden es: potencias, luego multiplicaciones, al final sumas.') },
            { v: a + (b * c) * (b * c), msg: tx('El cuadrado afecta solo al {0}, no a {1}.', [c, T(b + '\\cdot ' + c)]) }],
          pistas: [tx('Orden: primero potencias, después multiplicación, al final la suma.'), tx('{0}; luego {1}.', [T(c + '^2 = ' + c * c), T(b + '\\cdot ' + c * c)])],
          solucion: T(a + ' + ' + b + '\\cdot ' + c * c + ' = ' + a + ' + ' + b * c * c + ' = ' + r)
        };
      },
      function () {
        var k = rnd(2, 6), conPar = Math.random() < 0.5;
        return {
          enunciado: tx('Ojo con el paréntesis: ¿cuánto vale?'), formula: conPar ? '(-' + k + ')^2' : '-' + k + '^2', tipo: 'num', respuesta: conPar ? k * k : -k * k,
          errores: [{ v: conPar ? -k * k : k * k, msg: conPar ? tx('Con paréntesis, lo que se eleva es el {0} completo: menos por menos da más.', [T('-' + k)]) : tx('Sin paréntesis, el exponente afecta solo al {0}; el signo menos se aplica después.', [k]) }],
          pistas: [tx('El exponente afecta solo a lo que tiene inmediatamente a su izquierda.'), conPar ? T('(-' + k + ')\\cdot(-' + k + ')') : T('-(' + k + '\\cdot ' + k + ')')],
          solucion: conPar ? T('(-' + k + ')^2 = (-' + k + ')\\cdot(-' + k + ') = ' + k * k) : T('-' + k + '^2 = -(' + k + '\\cdot ' + k + ') = ' + (-k * k))
        };
      }
    ],
    lenguaje: [
      function () {
        var k = rnd(2, 5), x = rnd(3, 9), b = rnd(1, Math.min(9, k * x - 1)), c = k * x - b;
        return opcion(
          tx('«{0} de un número, menos {1}, es {2}». ¿Qué ecuación dice exactamente eso?', [tx(PALABRAS[k]), b, c]), null,
          T(k + 'x - ' + b + ' = ' + c),
          [T(k + '(x - ' + b + ') = ' + c), T('x^{' + k + '} - ' + b + ' = ' + c)],
          [tx('«{0} de un número» es {1} veces x, no x elevado a {1}.', [tx(PALABRAS[k]), k]), tx('Primero se multiplica x y después se resta: el orden de la frase es el orden de las operaciones.')],
          tx('La frase multiplica primero ({0}) y después resta {1}: {2}.', [T(k + 'x'), b, T(k + 'x - ' + b + ' = ' + c)]),
          [tx('Los paréntesis harían que restaras antes de multiplicar: dirían «{0} de (un número menos {1})».', [tx(PALABRAS[k].toLowerCase()), b]),
            tx('Un exponente dice «multiplicar x por sí mismo», no «multiplicar por {0}».', [k])]
        );
      },
      function () {
        var a = rnd(2, 6), x = rnd(1, 9), b = rnd(1, 9), c = a * x + b;
        return {
          enunciado: tx('Resuelve: ¿qué número es x?'), formula: a + 'x + ' + b + ' = ' + c, tipo: 'num', respuesta: x,
          errores: [{ v: (c + b) / a, msg: tx('Sumaste {0} en vez de restarlo. Para «deshacer» un +{0} se resta {0} a ambos lados.', [b]) },
            { v: c - b, msg: tx('Vas bien: quitaste el {0}. Falta «deshacer» la multiplicación por {1}.', [b, a]) }],
          pistas: [tx('Una ecuación es una balanza: lo que hagas a un lado, hazlo al otro.'), tx('Resta {0} a ambos lados y luego divide por {1}.', [b, a])],
          solucion: tx('{0}, entonces {1}.', [T(a + 'x = ' + c + ' - ' + b + ' = ' + (c - b)), T('x = ' + (c - b) + ' \\div ' + a + ' = ' + x)])
        };
      },
      function () {
        var v = pick([
          { f: 'A = \\pi r^2', q: tx('En la fórmula del área del círculo, ¿qué letra es la que tú puedes elegir libremente?'), ok: tx('{0} (el radio)', [T('r')]), mal: [T('\\pi'), T('A')], ms: [tx('π es una constante: siempre vale lo mismo (≈ 3,1416).'), tx('A no se elige: es lo que resulta después de elegir r.')] },
          { f: 'd = v \\cdot t', q: tx('Si viajas siempre a la misma velocidad, ¿de qué depende la distancia recorrida?'), ok: tx('Del tiempo, {0}', [T('t')]), mal: [tx('De la distancia, {0}', [T('d')]), tx('De nada: es constante')], ms: [tx('d es el resultado, no aquello de lo que depende.'), tx('Si v es fija pero t crece, d también crece.')] }
        ]);
        return opcion(v.q, v.f, v.ok, v.mal,
          [tx('En una fórmula hay letras que eliges (entrada), letras fijas (constantes) y una letra que resulta (salida).'), tx('Pregúntate: ¿cuál de estas letras cambia si yo decido cambiarla?')],
          tx('Las fórmulas son oraciones: tienen un sujeto que resulta y palabras que tú eliges. Aquí la entrada es {0}.', [v.ok]), v.ms);
      }
    ],
    funciones: [
      function () {
        var a = rnd(2, 5) * pick([1, -1]), b = rnd(-6, 6), k = rnd(-4, 5), r = a * k + b;
        var f = poly([[a, 'x'], [b, '']]);
        return {
          enunciado: tx('La máquina f recibe un número y lo transforma. ¿Cuánto entrega si le das {0}?', [k]), formula: 'f(x) = ' + f + ',\\quad f(' + k + ') = \\, ?',
          tipo: 'num', respuesta: r,
          errores: [{ v: a * k, msg: tx('Multiplicaste bien, pero olvidaste el último paso de la máquina: sumar {0}.', [b]) },
            { v: a + k + b, msg: tx('Sumaste {0} y {1}; pero {2} significa {0} por x.', [a, k, T(a + 'x')]) }],
          pistas: [tx('Reemplaza cada x por {0}.', [par(k)]), tx('Calcula {0} y luego suma {1}.', [T(a + '\\cdot ' + par(k)), par(b)])],
          solucion: T('f(' + k + ') = ' + a + '\\cdot ' + par(k) + (b < 0 ? ' - ' + (-b) : ' + ' + b) + ' = ' + r)
        };
      },
      function () {
        var c = rnd(1, 9), k = pick([-3, -2, 2, 3, 4, 5]), r = k * k - c;
        return {
          enunciado: tx('¿Cuánto entrega esta máquina si le das {0}?', [k]), formula: 'f(x) = x^2 - ' + c + ',\\quad f(' + k + ') = \\, ?', tipo: 'num', respuesta: r,
          errores: [{ v: 2 * k - c, msg: tx('Elevar al cuadrado no es multiplicar por 2: {0}.', [T('x^2 = x \\cdot x')]) },
            { v: -k * k - c, msg: tx('Cuidado con el signo: {0} es positivo.', [T('(' + k + ')^2 = ' + par(k) + '\\cdot' + par(k))]) }],
          pistas: [tx('Reemplaza x por {0} y respeta el paréntesis.', [par(k)]), tx('Primero {0}, después resta {1}.', [T(par(k) + '^2 = ' + k * k), c])],
          solucion: T('f(' + k + ') = ' + par(k) + '^2 - ' + c + ' = ' + k * k + ' - ' + c + ' = ' + r)
        };
      },
      function () {
        var a = rnd(2, 5), b = rnd(1, 9), x = rnd(1, 8), y = a * x + b;
        return {
          enunciado: tx('Ahora al revés: la máquina entregó {0}. ¿Qué número le dieron?', [y]), formula: 'f(x) = ' + a + 'x + ' + b + ',\\quad f(x) = ' + y, tipo: 'num', respuesta: x,
          errores: [{ v: a * y + b, msg: tx('Calculaste f({0}): eso es usar la máquina hacia adelante. Aquí hay que deshacerla.', [y]) }],
          pistas: [tx('Plantea la ecuación {0}.', [T(a + 'x + ' + b + ' = ' + y)]), tx('Deshaz en orden inverso: primero resta {0}, después divide por {1}.', [b, a])],
          solucion: T(a + 'x + ' + b + ' = ' + y + '\\;\\Rightarrow\\; x = \\frac{' + y + ' - ' + b + '}{' + a + '} = ' + x)
        };
      }
    ],
    pendiente: [
      function () {
        var m = pick([-4, -3, -2, -1, 1, 2, 3, 4]), x1 = rnd(-3, 3), dx = rnd(1, 4), y1 = rnd(-5, 5), x2 = x1 + dx, y2 = y1 + m * dx;
        return {
          enunciado: tx('¿Cuál es la pendiente de la recta que pasa por estos dos puntos?'), formula: '(' + x1 + ',\\ ' + y1 + ')\\quad\\text{y}\\quad(' + x2 + ',\\ ' + y2 + ')', tipo: 'num', respuesta: m,
          errores: [{ v: -m, msg: tx('El signo quedó al revés: resta en el mismo orden arriba y abajo (segundo menos primero).') },
            { v: 1 / m, msg: tx('Lo pusiste de cabeza: la pendiente es cuánto sube y por cada paso en x, es decir Δy sobre Δx.') }],
          pistas: [tx('Pendiente = {0}: cuánto cambia y dividido por cuánto cambia x.', [T('\\frac{\\Delta y}{\\Delta x}')]), tx('{0} y {1}.', [T('\\Delta y = ' + y2 + ' - ' + par(y1)), T('\\Delta x = ' + x2 + ' - ' + par(x1))])],
          solucion: T('m = \\frac{' + y2 + ' - ' + par(y1) + '}{' + x2 + ' - ' + par(x1) + '} = \\frac{' + (y2 - y1) + '}{' + dx + '} = ' + m)
        };
      },
      function () {
        var k = rnd(1, 3), t1 = rnd(0, 2), t2 = t1 + rnd(1, 3), r = k * (t1 + t2);
        var s = (k === 1 ? '' : k) + 't^2';
        return {
          enunciado: tx('Una pelota rueda cuesta abajo; su posición (en metros) es s(t). ¿Cuál es su velocidad media entre t = {0} s y t = {1} s?', [t1, t2]), formula: 's(t) = ' + s,
          tipo: 'num', respuesta: r,
          errores: [{ v: k * t2 * t2 / t2, msg: tx('Dividiste toda la posición final por el tiempo final: falta restar dónde estaba al inicio.') },
            { v: k * (t2 * t2 - t1 * t1), msg: tx('Ese es el cambio de posición. La velocidad media divide además por el tiempo transcurrido.') }],
          pistas: [tx('Velocidad media = (posición final − posición inicial) ÷ (tiempo final − tiempo inicial).'), tx('{0} y {1}.', [T('s(' + t2 + ') = ' + k * t2 * t2), T('s(' + t1 + ') = ' + k * t1 * t1)])],
          solucion: T('\\bar v = \\frac{s(' + t2 + ') - s(' + t1 + ')}{' + t2 + ' - ' + t1 + '} = \\frac{' + k * t2 * t2 + ' - ' + k * t1 * t1 + '}{' + (t2 - t1) + '} = ' + r) + ' m/s'
        };
      },
      function () {
        return opcion(tx('En un gráfico de altura (eje vertical) versus tiempo (eje horizontal), un tramo con pendiente negativa significa que…'), null,
          tx('la altura está disminuyendo'), [tx('la altura está aumentando'), tx('el objeto está detenido')],
          [tx('La pendiente dice cuánto cambia la altura por cada segundo.'), tx('Negativo = el cambio es una pérdida.')],
          tx('Pendiente negativa: por cada segundo que pasa, la altura cambia en una cantidad negativa, o sea, baja.'),
          [tx('Eso sería una pendiente positiva.'), tx('Detenido corresponde a pendiente cero (tramo horizontal).')]);
      }
    ],
    limites: [
      function () {
        var a = pick([-3, -2, 1, 2, 3, 4, 5]);
        return {
          enunciado: tx('Si reemplazas directamente obtienes 0/0. Aun así, el límite existe. ¿Cuánto vale?'), formula: '\\lim_{x \\to ' + a + '} \\frac{x^2 - ' + a * a + '}{x ' + (a < 0 ? '+ ' + (-a) : '- ' + a) + '}',
          tipo: 'num', respuesta: 2 * a,
          errores: [{ v: 0, msg: tx('0/0 no vale 0: es una señal de que hay que mirar más de cerca, no un resultado.') },
            { v: a, msg: tx('Casi: simplificaste y te quedó {0}, pero olvidaste sumar las dos partes al reemplazar.', [T('x + ' + par(a))]) }],
          pistas: [tx('Diferencia de cuadrados: {0}.', [T('x^2 - a^2 = (x - a)(x + a)')]), tx('Simplifica el factor que se repite arriba y abajo, y luego reemplaza x = {0}.', [a])],
          solucion: T('\\frac{(x - ' + par(a) + ')(x + ' + par(a) + ')}{x - ' + par(a) + '} = x + ' + par(a) + '\\;\\to\\; ' + a + ' + ' + par(a) + ' = ' + 2 * a)
        };
      },
      function () {
        var b = rnd(2, 6) * pick([1, -1]), c = rnd(-7, 7), a = rnd(-3, 4), r = b * a + c;
        return {
          enunciado: tx('Cuando la expresión no tiene «trampa», acercarse es lo mismo que llegar. ¿Cuánto vale?'), formula: '\\lim_{x \\to ' + a + '} \\left(' + poly([[b, 'x'], [c, '']]) + '\\right)', tipo: 'num', respuesta: r,
          errores: [{ v: b * a, msg: tx('Olvidaste el término {0}.', [par(c)]) }],
          pistas: [tx('Esta función no tiene saltos ni divisiones por cero.'), tx('Basta con reemplazar x por {0}.', [par(a)])],
          solucion: T(b + '\\cdot ' + par(a) + (c < 0 ? ' - ' + (-c) : ' + ' + c) + ' = ' + r)
        };
      },
      function () {
        var a = rnd(2, 7), b = rnd(1, 9);
        return {
          enunciado: tx('Cuando x crece sin tope, ¿a qué número se acerca esta expresión?'), formula: '\\lim_{x \\to \\infty} \\frac{' + a + 'x + ' + b + '}{x}', tipo: 'num', respuesta: a,
          errores: [{ v: a + b, msg: tx('Separa la fracción: {0}. El segundo término se hace diminuto.', [T('\\frac{' + a + 'x}{x} + \\frac{' + b + '}{x}')]) },
            { v: b, msg: tx('El {0} queda dividido por un x enorme: se desvanece. Lo que sobrevive es otra cosa.', [b]) }],
          pistas: [tx('Prueba con x = 1000 y x = 1 000 000. ¿Qué observas?'), tx('{0}, y {1}.', [T('\\frac{' + a + 'x + ' + b + '}{x} = ' + a + ' + \\frac{' + b + '}{x}'), T('\\frac{' + b + '}{x} \\to 0')])],
          solucion: T(a + ' + \\frac{' + b + '}{x} \\;\\to\\; ' + a + ' + 0 = ' + a)
        };
      }
    ],
    derivada: [
      function () {
        var n = rnd(2, 4), a = pick([-2, -1, 1, 2, 3]), r = n * Math.pow(a, n - 1);
        return {
          enunciado: tx('¿Cuál es la pendiente de la curva justo en x = {0}?', [a]), formula: 'f(x) = x^{' + n + '},\\quad f\'(' + a + ') = \\, ?', tipo: 'num', respuesta: r,
          errores: [{ v: n * Math.pow(a, n), msg: tx('Bajaste el exponente, pero no le restaste uno: {0}.', [T('x^' + n + '\\to ' + n + 'x^{' + (n - 1) + '}')]) },
            { v: Math.pow(a, n), msg: tx('Ese es el valor de la función (la altura), no su pendiente.') }],
          pistas: [tx('Regla de la potencia: {0}.', [T('(x^n)\' = n\\,x^{n-1}')]), tx('{0}; ahora reemplaza x = {1}.', [T('f\'(x) = ' + n + 'x^{' + (n - 1) + '}'), par(a)])],
          solucion: T('f\'(x) = ' + n + 'x^{' + (n - 1) + '}\\;\\Rightarrow\\; f\'(' + a + ') = ' + n + '\\cdot ' + par(a) + '^{' + (n - 1) + '} = ' + r)
        };
      },
      function () {
        var c = rnd(2, 5), k = rnd(-3, 4), r = 2 * c * k;
        return {
          enunciado: tx('¿Qué tan empinada es esta parábola en x = {0}?', [k]), formula: 'f(x) = ' + c + 'x^2,\\quad f\'(' + k + ') = \\, ?', tipo: 'num', respuesta: r,
          errores: [{ v: c * k * k, msg: tx('Calculaste la altura {0}. La derivada mide la inclinación.', [T('f(' + k + ')')]) },
            { v: 2 * k, msg: tx('Olvidaste el {0} que multiplica: las constantes se quedan.', [c]) }],
          pistas: [tx('La derivada de {0} es {1}. Un número que multiplica se mantiene.', [T('x^2'), T('2x')]), T('f\'(x) = ' + 2 * c + 'x') + '.'],
          solucion: T('f\'(x) = ' + c + '\\cdot 2x = ' + 2 * c + 'x\\;\\Rightarrow\\; f\'(' + k + ') = ' + r)
        };
      },
      function () {
        var t = rnd(2, 9), v = rnd(3, 20);
        return opcion(tx('s(t) es la posición de un ciclista (en metros) y t el tiempo (en segundos). Si {0}, eso significa que…', [T('s\'(' + t + ') = ' + v)]), null,
          tx('en el instante t = {0} s va a {1} m/s', [t, v]),
          [tx('a los {0} s está a {1} m del inicio', [t, v]), tx('en promedio, recorrió {0} m cada segundo durante los primeros {1} s', [v, t])],
          [tx('La derivada no es una posición: es un ritmo de cambio.'), tx('Es la pendiente en un instante, no un promedio sobre un intervalo.')],
          tx('La derivada de la posición es la velocidad instantánea: lo que marcaría el velocímetro justo en t = {0}.', [t]),
          [tx('Eso sería s({0}) = {1}, la posición.', [t, v]), tx('Eso es la velocidad media; la derivada es el límite de esas medias cuando el intervalo se encoge.')]);
      }
    ],
    reglas: [
      function () {
        var a = rnd(1, 4), b = rnd(-5, 5) || 2, c = rnd(-6, 6) || 1, d = rnd(1, 9);
        var f = poly([[a, 'x^3'], [b, 'x^2'], [c, 'x'], [d, '']]);
        var ok = poly([[3 * a, 'x^2'], [2 * b, 'x'], [c, '']]);
        return opcion(tx('¿Cuál es la derivada?'), 'f(x) = ' + f, T('f\'(x) = ' + ok),
          [T('f\'(x) = ' + poly([[3 * a, 'x^2'], [2 * b, 'x'], [c + d, '']])), T('f\'(x) = ' + poly([[a, 'x^2'], [b, 'x'], [c, '']])), T('f\'(x) = ' + poly([[3 * a, 'x^3'], [2 * b, 'x^2'], [c, 'x']]))],
          [tx('Deriva cada término por separado: la derivada de una suma es la suma de las derivadas.'), tx('Un número solo ({0}) no cambia nunca: su derivada es 0.', [d])],
          tx('Término a término: {0}, {1}, {2} y {3}.', [T('(' + a + 'x^3)\' = ' + 3 * a + 'x^2'), T('(' + b + 'x^2)\' = ' + 2 * b + 'x'), T('(' + c + 'x)\' = ' + c), T('(' + d + ')\' = 0')]),
          [tx('La constante {0} desaparece al derivar: no cambia, así que su ritmo de cambio es 0.', [d]), tx('Faltó bajar el exponente como factor.'), tx('Faltó restar 1 a cada exponente.')]);
      },
      function () {
        var a = rnd(1, 5) * pick([1, -1]), b = rnd(-6, 6), c = rnd(-9, 9), k = rnd(-3, 3), r = 2 * a * k + b;
        return {
          enunciado: tx('Calcula la pendiente en x = {0}.', [k]), formula: 'f(x) = ' + poly([[a, 'x^2'], [b, 'x'], [c, '']]) + ',\\quad f\'(' + k + ') = \\, ?', tipo: 'num', respuesta: r,
          errores: [{ v: a * k * k + b * k + c, msg: tx('Ese es f({0}): evaluaste la función original, no su derivada.', [k]) },
            { v: 2 * a * k + b + c, msg: tx('La constante {0} no sobrevive a la derivada.', [par(c)]) }],
          pistas: [T('f\'(x) = ' + poly([[2 * a, 'x'], [b, '']])) + '.', tx('Reemplaza x = {0} en la derivada.', [par(k)])],
          solucion: T('f\'(' + k + ') = ' + 2 * a + '\\cdot ' + par(k) + (b < 0 ? ' - ' + (-b) : ' + ' + b) + ' = ' + r)
        };
      },
      function () {
        var c = rnd(2, 99);
        return {
          enunciado: tx('Una función que vale siempre lo mismo. ¿Cuál es su derivada?'), formula: 'f(x) = ' + c + ',\\quad f\'(x) = \\, ?', tipo: 'num', respuesta: 0,
          errores: [{ v: c, msg: tx('La derivada no pregunta cuánto vale, sino cuánto cambia. Y {0} nunca cambia.', [c]) }, { v: 1, msg: tx('Una recta horizontal no sube nada: su pendiente es 0.') }],
          pistas: [tx('Dibuja f: es una recta horizontal.'), tx('¿Cuánto sube una recta horizontal?')],
          solucion: tx('Una constante no cambia: {0}.', [T('f\'(x) = 0')])
        };
      }
    ],
    optimizar: [
      function () {
        var v = pick([10, 20, 30, 40]), t = v / 10, h = v * t - 5 * t * t;
        return {
          enunciado: tx('Lanzas una pelota hacia arriba; su altura (en metros) a los t segundos es h(t). ¿En qué instante llega a lo más alto?'), formula: 'h(t) = ' + v + 't - 5t^2',
          tipo: 'num', respuesta: t,
          errores: [{ v: v / 5, msg: tx('Ese es el instante en que vuelve al suelo (h = 0). Lo más alto ocurre cuando deja de subir.') },
            { v: h, msg: tx('Esa es la altura máxima. La pregunta es en qué instante ocurre.') }],
          pistas: [tx('En lo más alto, la pelota ni sube ni baja: la pendiente es cero.'), tx('{0}. Iguálala a 0.', [T('h\'(t) = ' + v + ' - 10t')])],
          solucion: tx('{0} s (y allí la altura es {1} m).', [T('h\'(t) = ' + v + ' - 10t = 0 \\;\\Rightarrow\\; t = ' + t), h])
        };
      },
      function () {
        var b = pick([2, 4, 6, 8, 10]) * pick([1, -1]), c = rnd(-5, 9), x = b / 2;
        return {
          enunciado: tx('¿En qué x alcanza su punto más alto esta parábola?'), formula: 'f(x) = ' + poly([[-1, 'x^2'], [b, 'x'], [c, '']]), tipo: 'num', respuesta: x,
          errores: [{ v: b, msg: tx('Al despejar, {0} da x = {1} ÷ 2.', [T('-2x + ' + par(b) + ' = 0'), par(b)]) },
            { v: -x, msg: tx('Revisa el signo al despejar.') }],
          pistas: [tx('La cima es donde {0}.', [T('f\'(x) = 0')]), T('f\'(x) = ' + poly([[-2, 'x'], [b, '']])) + '.'],
          solucion: T('f\'(x) = ' + poly([[-2, 'x'], [b, '']]) + ' = 0 \\;\\Rightarrow\\; x = ' + x)
        };
      },
      function () {
        var L = pick([6, 12, 18, 24]), x = L / 6;
        return {
          enunciado: tx('Con una lámina cuadrada de {0} cm de lado haces una caja sin tapa: cortas un cuadradito de lado x en cada esquina y doblas. ¿Qué x da el mayor volumen?', [L]),
          formula: 'V(x) = x\\,(' + L + ' - 2x)^2', tipo: 'num', respuesta: x,
          errores: [{ v: L / 2, msg: tx('Con x = {0} la base desaparece: volumen cero. Ese es el extremo malo.', [L / 2]) },
            { v: L / 4, msg: tx('Cerca, pero no es el máximo. Comprueba dónde se anula {0}.', [T('V\'(x)')]) }],
          pistas: [tx('{0} (lo puedes comprobar derivando).', [T('V\'(x) = (' + L + ' - 2x)(' + L + ' - 6x)')]), tx('Hay dos x que anulan la derivada; una deja la caja sin base.')],
          solucion: tx('{0}, con un volumen de {1} cm³.', [T('V\'(x) = 0 \\Rightarrow x = ' + L / 2 + '\\ \\text{(sin base)}\\ \\text{o}\\ x = ' + x), x * (L - 2 * x) * (L - 2 * x)])
        };
      }
    ],
    integral: [
      function () {
        var k = rnd(1, 4), a = 2 * rnd(1, 3), r = k * a * a / 2;
        return {
          enunciado: tx('¿Cuál es el área bajo la recta entre 0 y {0}?', [a]), formula: '\\int_0^{' + a + '} ' + (k === 1 ? '' : k) + 'x\\,dx', tipo: 'num', respuesta: r,
          errores: [{ v: k * a * a, msg: tx('Esa área es un triángulo, no un rectángulo: falta dividir por 2.') }],
          pistas: [tx('Dibuja la recta: el área bajo ella forma un triángulo.'), tx('Base {0}, altura {1}. Área de un triángulo = base × altura ÷ 2.', [a, k * a])],
          solucion: T('\\frac{' + a + '\\cdot ' + k * a + '}{2} = ' + r)
        };
      },
      function () {
        var a = pick([3, 6]), r = a * a * a / 3;
        return {
          enunciado: tx('Área bajo la parábola entre 0 y {0}.', [a]), formula: '\\int_0^{' + a + '} x^2\\,dx', tipo: 'num', respuesta: r,
          errores: [{ v: a * a * a, msg: tx('Subiste el exponente, pero falta dividir por el nuevo exponente (3).') },
            { v: 2 * a, msg: tx('Eso es derivar. Integrar es el camino inverso.') }],
          pistas: [tx('Busca una función cuya derivada sea {0}: {1}.', [T('x^2'), T('\\frac{x^3}{3}')]), tx('Evalúa {0} en {1} y réstale su valor en 0.', [T('\\frac{x^3}{3}'), a])],
          solucion: T('\\left[\\frac{x^3}{3}\\right]_0^{' + a + '} = \\frac{' + a * a * a + '}{3} - 0 = ' + r)
        };
      },
      function () {
        var c = rnd(2, 9), a = rnd(0, 4), b = a + rnd(1, 5), r = c * (b - a);
        return {
          enunciado: tx('Un grifo entrega {0} litros por minuto, constantes. ¿Cuántos litros salen entre el minuto {1} y el {2}?', [c, a, b]), formula: '\\int_{' + a + '}^{' + b + '} ' + c + '\\,dt',
          tipo: 'num', respuesta: r,
          errores: [{ v: c * b, msg: tx('Contaste desde el minuto 0. El intervalo empieza en {0}.', [a]) }],
          pistas: [tx('Con ritmo constante, el área es un rectángulo.'), tx('Ancho = {0} − {1}, alto = {2}.', [b, a, c])],
          solucion: tx('{0} litros.', [T(c + '\\cdot(' + b + ' - ' + a + ') = ' + r)])
        };
      }
    ],
    fundamental: [
      function () {
        var a = rnd(0, 3), b = a + rnd(1, 4), r = b * b - a * a;
        return {
          enunciado: tx('Usa el teorema fundamental: busca F con F\' = f y calcula F(b) − F(a).'), formula: '\\int_{' + a + '}^{' + b + '} 2x\\,dx', tipo: 'num', respuesta: r,
          errores: [{ v: (b - a) * (b - a), msg: tx('{0} no es lo mismo que {1}.', [T('b^2 - a^2'), T('(b-a)^2')]) },
            { v: 2 * b - 2 * a, msg: tx('Evaluaste f, no F. Necesitas una función cuya derivada sea 2x.') }],
          pistas: [tx('¿Qué función tiene derivada {0}? Pista: es una de las primeras que derivaste.', [T('2x')]), tx('{0}. Calcula {1}.', [T('F(x) = x^2'), T('F(' + b + ') - F(' + a + ')')])],
          solucion: T('[x^2]_{' + a + '}^{' + b + '} = ' + b * b + ' - ' + a * a + ' = ' + r)
        };
      },
      function () {
        var b = rnd(1, 4), r = b * b * b;
        return {
          enunciado: tx('Acumula el cambio de 0 a {0}.', [b]), formula: '\\int_0^{' + b + '} 3x^2\\,dx', tipo: 'num', respuesta: r,
          errores: [{ v: 3 * b * b, msg: tx('Evaluaste el integrando. Busca F tal que F\'(x) = 3x².') }, { v: 6 * b, msg: tx('Eso es derivar 3x². Integrar va en sentido contrario.') }],
          pistas: [tx('¿Qué función, al derivarla, da {0}?', [T('3x^2')]), T('F(x) = x^3') + '.'],
          solucion: T('[x^3]_0^{' + b + '} = ' + r)
        };
      },
      function () {
        return opcion(tx('Si F es una función tal que {0}, entonces el área bajo f entre a y b es…', [T("F'(x) = f(x)")]), null,
          T('F(b) - F(a)'), [T('F(a) - F(b)'), T('f(b) - f(a)')],
          [tx('Piensa en F como un «acumulador» de área.'), tx('Lo acumulado hasta b, menos lo acumulado hasta a.')],
          tx('El teorema fundamental: {0}. Acumular (integrar) y cambiar (derivar) son operaciones inversas.', [T('\\int_a^b f(x)\\,dx = F(b) - F(a)')]),
          [tx('El orden importa: así obtendrías el área con signo opuesto.'), tx('f es el ritmo de cambio; lo que se acumula se lee en F.')]);
      }
    ]
  };

  /* ---------------- capítulos ---------------- */
  var CAPS = [
    {
      id: 'numeros', titulo: 'Números con signo y fracciones', sub: 'Deudas, partes y repartos', sim: '\\tfrac{a}{b}', sello: 'Insignia de Brahmagupta',
      ejemplo: '¿Cuánto descuentan si rebajan 3/4 de un precio? ¿Cuál es tu saldo si debías y pagaste?',
      palabras: [{ t: '-a', lee: '«menos a»: el opuesto de a; en la vida diaria, una deuda' }, { t: '\\frac{a}{b}', lee: '«a partido por b»: un entero dividido en b partes iguales, de las que tomas a' }],
      historia: {
        epoca: 'c. 1650 a. C. · Egipto   ·   628 · India', titulo: 'El papiro de Rhind y Brahmagupta',
        texto: 'El escriba egipcio Ahmes copió en un papiro decenas de problemas para repartir pan y cerveza: usaban fracciones como 1/2, 1/3 o 1/7 para que nadie recibiera de menos. Siglos después, en la India, Brahmagupta escribió reglas para operar con el cero y con los números negativos, a los que llamó «deudas» frente a las «fortunas». Europa tardó casi mil años en aceptar que un número pudiera ser menos que nada.',
        impacto: 'El saldo de una cuenta, la temperatura bajo cero, una receta para la mitad de personas o un descuento del 25 %: todo es esta aritmética.'
      },
      lab: {
        pregunta: 'Debes $3 y pides prestados $5 más. ¿Cuál es tu saldo?',
        opciones: ['−8 (debes 8)', '−2 (debes 2)', '+2 (tienes 2)'], correcta: 0,
        explicacion: 'Una deuda que crece te aleja más del cero: −3 + (−5) = −8. En la recta numérica, sumar un negativo es caminar hacia la izquierda.',
        montar: function (lab) {
          var cv = lienzo(lab, 0.42), out = document.createElement('div'), a = -3, b = -5;
          out.className = 'pm-readout'; lab.appendChild(out);
          function dib() {
            if (!document.body.contains(cv.canvas)) return false;
            cv.ajustar(); cv.vista({ x0: -11, x1: 11, y0: -1, y1: 3 }); cv.ejes(1, 10);
            cv.linea(0, 1, a, 1, cv.col.var, 3); cv.punto(a, 1, cv.col.var, 5);
            cv.linea(a, 2, a + b, 2, cv.col.op, 3); cv.punto(a + b, 2, cv.col.op, 6);
            cv.linea(a + b, 0, a + b, 2, cv.col.suave, 1, true);
          }
          redibujos.push(dib);
          deslizador(lab, { etiqueta: tx('Saldo inicial a'), min: -5, max: 5, paso: 1, valor: -3 }, function (v) { a = v; dib(); upd(); });
          deslizador(lab, { etiqueta: tx('Lo que sumas b'), min: -6, max: 6, paso: 1, valor: -5 }, function (v) { b = v; dib(); upd(); });
          function upd() { out.innerHTML = T(par(a) + ' + ' + par(b) + ' = ' + (a + b), true); }
        }
      }
    },
    {
      id: 'potencias', titulo: 'Potencias y orden', sub: 'Multiplicar muchas veces y en qué orden', sim: 'a^n', sello: 'Insignia del Contador de Arena',
      ejemplo: 'Si una noticia la reenvían dos personas cada hora, ¿cuántas la habrán recibido en 10 horas?',
      palabras: [{ t: 'a^n', lee: '«a elevado a n»: a multiplicado por sí mismo n veces' }, { t: '(\\;)', lee: 'paréntesis: «haz esto primero»' }],
      historia: {
        epoca: 'c. 250 a. C. · Siracusa   ·   1637 · Leiden', titulo: 'Arquímedes y René Descartes',
        texto: 'En <i>El contador de arena</i>, Arquímedes se propuso calcular cuántos granos de arena cabrían en todo el universo. Los números de su época no alcanzaban, así que inventó una manera de nombrar cantidades gigantescas agrupándolas por potencias. Casi dos mil años después, Descartes popularizó la forma de escribirlas que usamos hoy: un número pequeño arriba, como en <b>x³</b>.',
        impacto: 'La distancia a las estrellas, el tamaño de un virus, el interés compuesto de un crédito y la velocidad de contagio de una epidemia se escriben con potencias.'
      },
      lab: {
        pregunta: 'Doblas una hoja por la mitad, y otra vez, y otra… 10 veces. ¿Cuántas capas de papel tienes?',
        opciones: ['20', '100', '1024'], correcta: 2,
        explicacion: 'Cada doblez duplica las capas: 2 · 2 · 2 … diez veces = 2¹⁰ = 1024. Las potencias crecen mucho más rápido de lo que la intuición espera.',
        montar: function (lab) {
          var cv = lienzo(lab, 0.62), out = document.createElement('div'), n = 4;
          out.className = 'pm-readout'; lab.appendChild(out);
          function dib() {
            if (!document.body.contains(cv.canvas)) return false;
            cv.ajustar(); cv.vista({ x0: -0.8, x1: 10.8, y0: 0, y1: 1100 }); cv.ejes(1, 200);
            var g = cv.ctx;
            for (var k = 0; k <= n; k++) {
              var h = Math.pow(2, k);
              g.fillStyle = k === n ? cv.col.op : cv.col.var; g.globalAlpha = k === n ? 0.9 : 0.35;
              g.fillRect(cv.X(k - 0.35), cv.Y(h), cv.X(k + 0.35) - cv.X(k - 0.35), cv.Y(0) - cv.Y(h));
            }
            g.globalAlpha = 1;
          }
          redibujos.push(dib);
          deslizador(lab, { etiqueta: tx('Dobleces'), min: 0, max: 10, paso: 1, valor: 4 }, function (v) {
            n = v; dib();
            out.innerHTML = T('2^{' + n + '} = ' + (n ? Array(n + 1).join('2\\cdot').slice(0, -5) : '1') + (n > 1 ? ' = ' + Math.pow(2, n) : ''), true);
          });
        }
      }
    },
    {
      id: 'lenguaje', ejemplo: 'Un taxi cobra $500 de bajada y $300 por kilómetro. Si pagaste $3.200, ¿cuántos kilómetros recorriste?', titulo: 'El lenguaje', sub: 'Leer una fórmula como una oración', sim: 'x',
      sello: 'Insignia de Recorde',
      palabras: [{ t: '=', lee: '«es igual a»: lo de la izquierda y lo de la derecha nombran la misma cantidad' }, { t: 'x', lee: 'un número que todavía no conocemos (una incógnita)' }],
      historia: {
        epoca: 'c. 820 · Bagdad   ·   1557 · Gales', titulo: 'Al-Juarismi y Robert Recorde',
        texto: 'Al-Juarismi escribió en Bagdad un libro sobre cómo «restaurar» y «equilibrar» ecuaciones. De su título (<i>al-jabr</i>) viene la palabra <b>álgebra</b>, y de su nombre, <b>algoritmo</b>. Pero todo lo escribió con palabras, sin un solo símbolo. En 1557, Robert Recorde se cansó de escribir «es igual a» y dibujó dos rayas paralelas, «porque no hay dos cosas más iguales». En 1591, François Viète empezó a usar letras para las cantidades desconocidas. Así nació la gramática que todavía usamos.',
        impacto: 'Una ecuación escrita en Santiago se lee igual en Tokio o en Nairobi: es el idioma más universal que ha creado la humanidad.'
      },
      lab: {
        pregunta: 'El área de un círculo es ' + '<span data-tex="A = \\pi r^2"></span>' + '. Si duplicas el radio, el área…',
        opciones: ['se duplica (×2)', 'se cuadruplica (×4)', 'se multiplica por 8'], correcta: 1,
        explicacion: 'r aparece elevado al cuadrado: al duplicar r, el área se multiplica por 2 × 2 = 4. La fórmula lo «dice» si sabes leerla.',
        montar: function (lab) {
          lab.innerHTML = '<div class="pm-readout pm-gramatica" data-f></div>';
          lab.querySelector('[data-f]').innerHTML = T('\\underbrace{A}_{\\text{resultado}} \\;=\\; \\underbrace{\\pi}_{\\text{constante}} \\cdot \\underbrace{r^2}_{\\text{tú eliges } r}', true);
          var cv = lienzo(lab, 0.62), out = document.createElement('div');
          out.className = 'pm-readout'; lab.appendChild(out);
          var r = 2;
          function dib() {
            if (!document.body.contains(cv.canvas)) return false;
            cv.ajustar();
            var g = cv.ctx, cx = cv.w / 2, cy = cv.h / 2, esc = Math.min(cv.w, cv.h) / 2 / 5.4;
            g.fillStyle = cv.col.acento; g.globalAlpha = 0.18; g.beginPath(); g.arc(cx, cy, r * esc, 0, 7); g.fill(); g.globalAlpha = 1;
            g.strokeStyle = cv.col.acento; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, r * esc, 0, 7); g.stroke();
            g.setLineDash([5, 5]); g.strokeStyle = cv.col.suave; g.beginPath(); g.arc(cx, cy, r / 2 * esc, 0, 7); g.stroke(); g.setLineDash([]);
            g.strokeStyle = cv.col.var; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + r * esc, cy); g.stroke();
            g.fillStyle = cv.col.var; g.font = '600 14px "IBM Plex Sans", sans-serif'; g.fillText('r', cx + r * esc / 2 - 4, cy - 6);
          }
          redibujos.push(dib);
          deslizador(lab, { etiqueta: tx('Radio r'), min: 1, max: 5, paso: 0.5, valor: 2 }, function (v) {
            r = v; dib();
            out.innerHTML = T('A = \\pi\\cdot ' + fmtTex(r) + '^2 \\approx ' + fmtTex(Math.PI * r * r, 2)) + '<br><span class="pm-muted">' + tx('El círculo punteado tiene la mitad del radio y {0} del área: {1}', [T('\\tfrac14'), T('\\approx ' + fmtTex(Math.PI * r * r / 4, 2))]) + '</span>';
          });
        }
      }
    },
    {
      id: 'funciones', ejemplo: '¿Cuánto pagarás de luz según los kWh que consumas? Una cuenta es una función.', titulo: 'Funciones', sub: 'Máquinas que transforman números', sim: 'f(x)', sello: 'Insignia de Descartes',
      palabras: [{ t: 'f(x)', lee: '«f de x»: lo que la máquina f entrega cuando le das x' }],
      historia: {
        epoca: '1637 · Leiden   ·   1734 · San Petersburgo', titulo: 'René Descartes y Leonhard Euler',
        texto: 'En <i>La Géométrie</i>, Descartes unió dos mundos que vivían separados: el álgebra y la geometría. Desde entonces, cada ecuación es una curva y cada curva es una ecuación. Un siglo después, Euler propuso escribir <b>f(x)</b> para decir «la cantidad que depende de x». Con esa notación, una relación entre dos cosas se volvió un objeto que se puede nombrar, dibujar y estudiar.',
        impacto: 'Cada gráfico que ves —el precio del dólar, la temperatura de la semana, el pulso en un monitor de hospital— es una función dibujada en el plano de Descartes.'
      },
      lab: {
        pregunta: 'La máquina hace esto: <span data-tex="f(x) = x^2 - 1"></span>. ¿Cuánto entrega si le das 3?',
        opciones: ['5', '8', '9'], correcta: 1,
        explicacion: 'Primero eleva al cuadrado (3 × 3 = 9) y después resta 1: f(3) = 8. El orden de la oración es el orden de las operaciones.',
        montar: function (lab) {
          lab.innerHTML = '<div class="pm-readout" data-maq></div>';
          var maq = lab.querySelector('[data-maq]');
          var cv = lienzo(lab, 0.66), x = 0;
          var f = function (t) { return t * t - 1; };
          function dib() {
            if (!document.body.contains(cv.canvas)) return false;
            cv.ajustar(); cv.vista({ x0: -3.5, x1: 3.5, y0: -2, y1: 10 }); cv.ejes(1, 2);
            cv.curva(f, cv.col.acento);
            cv.linea(x, 0, x, f(x), cv.col.var, 2, true);
            cv.punto(x, f(x), cv.col.op);
          }
          redibujos.push(dib);
          deslizador(lab, { etiqueta: tx('Entrada x'), min: -3, max: 3, paso: 0.5, valor: 0 }, function (v) {
            x = v; dib();
            maq.innerHTML = T(fmtTex(x) + '\\;\\xrightarrow{\\;(\\cdot)^2\\;}\\;' + fmtTex(x * x) + '\\;\\xrightarrow{\\;-1\\;}\\;' + fmtTex(f(x)), true);
          });
        }
      }
    },
    {
      id: 'pendiente', ejemplo: '¿A qué velocidad media fuiste si recorriste 120 km entre las 10:00 y las 11:30?', titulo: 'Razón de cambio', sub: 'Cuánto cambia algo por cada paso', sim: '\\Delta', sello: 'Insignia de Oresme',
      palabras: [{ t: '\\Delta', lee: '«delta»: cuánto cambió algo (final menos inicial)' }, { t: '\\frac{\\Delta y}{\\Delta x}', lee: 'pendiente: cuánto cambia y por cada unidad que avanza x' }],
      historia: {
        epoca: 'c. 1350 · París', titulo: 'Nicole Oresme',
        texto: 'Siglos antes de que existieran los gráficos como los conocemos, Oresme dibujó la velocidad como la altura de una línea sobre el tiempo. Se dio cuenta de que la inclinación de esa línea decía qué tan rápido cambiaban las cosas, y de que el área bajo ella daba la distancia recorrida. Sin saberlo, había dejado anotadas las dos grandes preguntas del cálculo.',
        impacto: 'Velocímetros, la tasa de inflación, la velocidad de contagio de una epidemia: todas son «cuánto cambia algo por unidad de tiempo».'
      },
      lab: {
        pregunta: 'Una pelota rueda: su posición es <span data-tex="s(t) = t^2"></span> metros. ¿Cuál es su velocidad media entre t = 1 s y t = 3 s?',
        opciones: ['2 m/s', '4 m/s', '8 m/s'], correcta: 1,
        explicacion: 'Recorrió s(3) − s(1) = 9 − 1 = 8 metros en 2 segundos: 8 ÷ 2 = 4 m/s. Es la pendiente de la recta que une los dos puntos.',
        montar: function (lab) {
          var cv = lienzo(lab, 0.66), out = document.createElement('div'), b = 3;
          out.className = 'pm-readout'; lab.appendChild(out);
          var s = function (t) { return t * t; };
          function dib() {
            if (!document.body.contains(cv.canvas)) return false;
            cv.ajustar(); cv.vista({ x0: 0, x1: 4.3, y0: 0, y1: 17 }); cv.ejes(1, 2);
            cv.curva(s, cv.col.acento, 2.5, 0, 4.3);
            cv.linea(1, 1, b, 1, cv.col.var, 2, true); cv.linea(b, 1, b, s(b), cv.col.op, 2, true);
            var m = (s(b) - 1) / (b - 1);
            cv.linea(0, 1 - m, 4.3, 1 + m * 3.3, cv.col.big, 2);
            cv.punto(1, 1, cv.col.tinta, 5); cv.punto(b, s(b), cv.col.tinta, 5);
            cv.texto('Δt', (1 + b) / 2, 0.4, cv.col.var); cv.texto('Δs', b + 0.08, (1 + s(b)) / 2, cv.col.op);
          }
          redibujos.push(dib);
          deslizador(lab, { etiqueta: tx('Segundo instante t'), min: 1.5, max: 4, paso: 0.5, valor: 3, mostrar: function (v) { return fmt(v) + ' s'; } }, function (v) {
            b = v; dib();
            out.innerHTML = T('\\bar v = \\frac{\\Delta s}{\\Delta t} = \\frac{' + fmtTex(b * b) + ' - 1}{' + fmtTex(b) + ' - 1} = ' + fmtTex(b + 1) + '\\ \\text{m/s}', true);
          });
        }
      }
    },
    {
      id: 'limites', ejemplo: '¿Por qué π vale 3,14159…? Lo vas a calcular como Arquímedes, con polígonos.', titulo: 'Límites', sub: 'Acercarse tanto como se quiera', sim: '\\lim', sello: 'Insignia de Arquímedes',
      palabras: [{ t: '\\lim_{x\\to a}', lee: '«límite cuando x tiende a a»: hacia dónde se acerca algo, aunque nunca llegue' }, { t: '\\infty', lee: '«infinito»: crecer sin tope' }],
      historia: {
        epoca: 'c. 450 a. C. · Elea   ·   c. 250 a. C. · Siracusa', titulo: 'Zenón y Arquímedes',
        texto: 'Zenón planteó que el veloz Aquiles nunca alcanzaría a una tortuga, porque siempre le quedaría la mitad del camino por recorrer. Dos siglos después, Arquímedes encerró el círculo entre polígonos de hasta 96 lados y demostró que π está entre 3 + 10/71 y 3 + 1/7. La idea de «acercarse tanto como se quiera» recién se volvió rigurosa en el siglo XIX, con Cauchy y Weierstrass.',
        impacto: 'Tu calculadora no «sabe» cuánto es π: lo aproxima, con el mismo espíritu que Arquímedes, tanto como haga falta.'
      },
      lab: {
        pregunta: 'Dibujas polígonos dentro de un círculo, cada vez con más lados. El perímetro dividido por el diámetro se acerca a…',
        opciones: ['3', '3,14159… (el número π)', '4'], correcta: 1,
        explicacion: 'Con más lados, el polígono se confunde con el círculo. Nunca llega a ser el círculo, pero se acerca tanto como quieras a π: eso es un límite.',
        montar: function (lab) {
          var LADOS = [3, 4, 5, 6, 8, 10, 12, 16, 24, 32, 48, 64, 96];
          var cv = lienzo(lab, 0.7), out = document.createElement('div'), n = 6;
          out.className = 'pm-readout'; lab.appendChild(out);
          function dib() {
            if (!document.body.contains(cv.canvas)) return false;
            cv.ajustar();
            var g = cv.ctx, cx = cv.w / 2, cy = cv.h / 2, R = Math.min(cv.w, cv.h) * 0.42;
            g.strokeStyle = cv.col.suave; g.lineWidth = 1.5; g.setLineDash([4, 4]); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); g.setLineDash([]);
            g.fillStyle = cv.col.acento; g.globalAlpha = 0.15; g.strokeStyle = cv.col.acento; g.lineWidth = 2.5; g.beginPath();
            for (var i = 0; i <= n; i++) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; var px = cx + R * Math.cos(a), py = cy + R * Math.sin(a); if (i) g.lineTo(px, py); else g.moveTo(px, py); }
            g.fill(); g.globalAlpha = 1; g.stroke();
          }
          redibujos.push(dib);
          deslizador(lab, { etiqueta: tx('Número de lados'), min: 0, max: LADOS.length - 1, paso: 1, valor: 3, mostrar: function (v) { return String(LADOS[v]); } }, function (v) {
            n = LADOS[v]; dib();
            var val = n * Math.sin(Math.PI / n);
            out.innerHTML = T('\\frac{\\text{perímetro}}{\\text{diámetro}} = ' + n + '\\,\\sin\\!\\left(\\tfrac{\\pi}{' + n + '}\\right) \\approx ' + fmtTex(val, 6), true) +
              '<span class="pm-muted">' + tx('π ≈ 3,141593 · diferencia: {0}', [fmt(Math.PI - val, 6)]) + '</span>';
          });
        }
      }
    },
    {
      id: 'derivada', ejemplo: '¿Qué marca el velocímetro en un instante exacto, y no en promedio?', titulo: 'La derivada', sub: 'La pendiente en un instante', sim: 'f\'', sello: 'Insignia de Leibniz',
      palabras: [{ t: 'f\'(x)', lee: '«f prima de x»: la pendiente de f justo en el punto x' }, { t: '\\frac{dy}{dx}', lee: 'notación de Leibniz: un cambio infinitamente pequeño de y sobre uno de x' }],
      historia: {
        epoca: '1666 · Woolsthorpe   ·   1684 · Leipzig', titulo: 'Isaac Newton y Gottfried Leibniz',
        texto: 'Encerrado en el campo por la peste, el joven Newton inventó su «método de fluxiones» para describir el movimiento. Leibniz, por su cuenta, publicó en 1684 un método equivalente con una notación brillante: <b>dy/dx</b>. Durante años se acusaron mutuamente de plagio. La historia dio la razón a ambos en el fondo, pero el lenguaje lo ganó Leibniz: su notación es la que todavía usamos, porque se lee casi como una oración.',
        impacto: 'Las leyes del movimiento, la ingeniería de puentes y la economía moderna están escritas con derivadas.'
      },
      lab: {
        pregunta: 'Tomas la curva <span data-tex="f(x) = x^2"></span> y trazas rectas que la cortan en x = 1 y en otro punto cada vez más cercano. Las pendientes de esas rectas se acercan a…',
        opciones: ['1', '2', '3'], correcta: 1,
        explicacion: 'La pendiente de la recta secante es exactamente 2 + h. Cuando h se hace diminuto, se acerca a 2: esa es la derivada de x² en x = 1, la pendiente de la tangente.',
        montar: function (lab) {
          var cv = lienzo(lab, 0.66), out = document.createElement('div'), h = 1;
          out.className = 'pm-readout'; lab.appendChild(out);
          var f = function (t) { return t * t; };
          function dib() {
            if (!document.body.contains(cv.canvas)) return false;
            cv.ajustar(); cv.vista({ x0: -0.5, x1: 3.2, y0: -1, y1: 9 }); cv.ejes(1, 2);
            cv.curva(f, cv.col.acento);
            var m = (f(1 + h) - 1) / h;
            cv.linea(-0.5, 1 + m * (-1.5), 3.2, 1 + m * 2.2, cv.col.big, 2);
            cv.punto(1, 1, cv.col.tinta, 5); cv.punto(1 + h, f(1 + h), cv.col.op, 5);
          }
          redibujos.push(dib);
          deslizador(lab, { etiqueta: tx('Acercar el segundo punto'), min: 0, max: 100, paso: 1, valor: 10, mostrar: function (v) { return 'h = ' + fmt(2 * Math.pow(10, -3 * v / 100), 4); } }, function (v) {
            h = 2 * Math.pow(10, -3 * v / 100); dib();
            out.innerHTML = T('\\frac{f(1+h) - f(1)}{h} = ' + fmtTex(2 + h, 4) + '\\quad\\xrightarrow{\\;h\\,\\to\\,0\\;}\\quad 2', true);
          });
        }
      }
    },
    {
      id: 'reglas', ejemplo: 'Derivar cualquier polinomio en segundos, como lo hace un computador.', titulo: 'Reglas para derivar', sub: 'El cálculo se vuelve algoritmo', sim: 'x^n', sello: 'Insignia de L\'Hôpital',
      palabras: [{ t: '(x^n)\' = n\\,x^{n-1}', lee: 'regla de la potencia: el exponente baja como factor y se le resta uno' }, { t: '(c)\' = 0', lee: 'lo que no cambia tiene derivada cero' }],
      historia: {
        epoca: '1684 · Leipzig   ·   1696 · París', titulo: 'Leibniz, Bernoulli y L\'Hôpital',
        texto: 'Leibniz ya había dado reglas para derivar sumas, productos y cocientes. En 1696, el marqués de L\'Hôpital publicó el primer libro de texto de cálculo, con lo que había aprendido de su profesor Johann Bernoulli. Con esas reglas, derivar dejó de ser un arte reservado a genios y se volvió un procedimiento que cualquiera puede ejecutar paso a paso: un algoritmo.',
        impacto: 'Hoy un computador deriva millones de fórmulas por segundo. Así se entrenan las inteligencias artificiales: ajustando sus parámetros en la dirección que indica la derivada («descenso por el gradiente»).'
      },
      lab: {
        pregunta: 'Para <span data-tex="f(x) = x^3"></span>, ¿cuánto vale la pendiente en x = 2?',
        opciones: ['6', '8', '12'], correcta: 2,
        explicacion: 'Con la regla de la potencia, f\'(x) = 3x², y f\'(2) = 3 · 4 = 12. El laboratorio lo confirma midiendo la recta tangente.',
        montar: function (lab) {
          var cv = lienzo(lab, 0.66), out = document.createElement('div'), n = 3, x = 1;
          out.className = 'pm-readout'; lab.appendChild(out);
          function dib() {
            if (!document.body.contains(cv.canvas)) return false;
            var f = function (t) { return Math.pow(t, n); }, m = n * Math.pow(x, n - 1);
            cv.ajustar(); cv.vista({ x0: -0.5, x1: 2.4, y0: -1, y1: 17 }); cv.ejes(0.5, 2);
            cv.curva(f, cv.col.acento);
            cv.linea(x - 1.2, f(x) - 1.2 * m, x + 1.2, f(x) + 1.2 * m, cv.col.big, 2);
            cv.punto(x, f(x), cv.col.op);
            out.innerHTML = T('f(x) = x^{' + n + '} \\;\\Rightarrow\\; f\'(x) = ' + (n === 1 ? '1' : n + 'x^{' + (n - 1) + '}') + ',\\qquad f\'(' + fmtTex(x) + ') = ' + fmtTex(m, 3), true);
          }
          redibujos.push(dib);
          deslizador(lab, { etiqueta: tx('Exponente n'), min: 1, max: 4, paso: 1, valor: 3 }, function (v) { n = v; dib(); });
          deslizador(lab, { etiqueta: tx('Punto x'), min: 0, max: 2, paso: 0.25, valor: 1 }, function (v) { x = v; dib(); });
        }
      }
    },
    {
      id: 'optimizar', ejemplo: '¿Qué corte de una lámina de cartón da la caja que guarda más?', titulo: 'Optimizar', sub: 'Encontrar lo mejor posible', sim: '\\max', sello: 'Insignia de Kepler',
      palabras: [{ t: 'f\'(x) = 0', lee: 'en una cima o en un valle la pendiente es cero: ahí se busca lo óptimo' }],
      historia: {
        epoca: '1615 · Linz   ·   c. 1636 · Toulouse', titulo: 'Johannes Kepler y Pierre de Fermat',
        texto: 'Al comprar vino para su boda, Kepler desconfió de cómo los comerciantes medían los barriles y terminó escribiendo un libro sobre su volumen. Notó algo curioso: cerca de la forma óptima, cambiar un poco las medidas casi no cambia el volumen. Fermat convirtió esa intuición en un método: en un máximo o en un mínimo, la curva se aplana y su pendiente es cero.',
        impacto: 'Rutas de reparto, dosis de medicamentos, diseño de envases, horarios del transporte público: optimizar es buscar dónde se anula la derivada.'
      },
      lab: {
        pregunta: 'Con una lámina de 12 × 12 cm haces una caja sin tapa: cortas un cuadrado de lado x en cada esquina y doblas. ¿Qué corte da el mayor volumen?',
        opciones: ['x = 1 cm', 'x = 2 cm', 'x = 3 cm', 'x = 4 cm'], correcta: 1,
        explicacion: 'V(x) = x(12 − 2x)². Su derivada se anula en x = 2, donde el volumen llega a 128 cm³. Fíjate en la curva: arriba, en la cima, es plana.',
        montar: function (lab) {
          var hoja = lienzo(lab, 0.5), cv = lienzo(lab, 0.6), out = document.createElement('div'), x = 1;
          out.className = 'pm-readout'; lab.appendChild(out);
          var V = function (t) { return t * (12 - 2 * t) * (12 - 2 * t); };
          function dib() {
            if (!document.body.contains(cv.canvas)) return false;
            hoja.ajustar();
            var g = hoja.ctx, lado = Math.min(hoja.w, hoja.h) * 0.86, ox = (hoja.w - lado) / 2, oy = (hoja.h - lado) / 2, u = lado / 12;
            g.fillStyle = hoja.col.acento; g.globalAlpha = 0.15; g.fillRect(ox, oy, lado, lado); g.globalAlpha = 1;
            g.strokeStyle = hoja.col.acento; g.lineWidth = 2; g.strokeRect(ox, oy, lado, lado);
            g.fillStyle = hoja.col.fondo;
            [[0, 0], [12 - x, 0], [0, 12 - x], [12 - x, 12 - x]].forEach(function (p) { g.fillRect(ox + p[0] * u, oy + p[1] * u, x * u, x * u); g.strokeStyle = hoja.col.big; g.strokeRect(ox + p[0] * u, oy + p[1] * u, x * u, x * u); });
            g.setLineDash([5, 4]); g.strokeStyle = hoja.col.suave; g.strokeRect(ox + x * u, oy + x * u, (12 - 2 * x) * u, (12 - 2 * x) * u); g.setLineDash([]);
            cv.ajustar(); cv.vista({ x0: 0, x1: 6, y0: 0, y1: 140 }); cv.ejes(1, 20);
            cv.curva(V, cv.col.acento, 2.5, 0, 6); cv.punto(x, V(x), cv.col.op);
          }
          redibujos.push(dib);
          deslizador(lab, { etiqueta: tx('Corte x'), min: 0.5, max: 5.5, paso: 0.5, valor: 1, mostrar: function (v) { return fmt(v) + ' cm'; } }, function (v) {
            x = v; dib();
            out.innerHTML = T('V(' + fmtTex(x) + ') = ' + fmtTex(x) + '\\cdot(12 - ' + fmtTex(2 * x) + ')^2 = ' + fmtTex(V(x)) + '\\ \\text{cm}^3', true);
          });
        }
      }
    },
    {
      id: 'integral', ejemplo: '¿Cuánta agua salió de un grifo si conoces su caudal minuto a minuto?', titulo: 'La integral', sub: 'Sumar infinitas franjas', sim: '\\int', sello: 'Insignia de Riemann',
      palabras: [{ t: '\\int_a^b f(x)\\,dx', lee: '«integral de a a b»: la suma de infinitas franjas finísimas, es decir, el área bajo f' }],
      historia: {
        epoca: 'c. 250 a. C. · Siracusa   ·   1854 · Gotinga', titulo: 'Arquímedes y Bernhard Riemann',
        texto: 'Arquímedes calculó el área de un trozo de parábola llenándolo con triángulos cada vez más pequeños, una suma que se acercaba a un valor exacto. Más de dos mil años después, Riemann definió la integral tal como la verás en el laboratorio: sumar rectángulos cada vez más delgados y ver hacia dónde se acerca esa suma. La <b>∫</b> que usamos es una S alargada: la de «suma», propuesta por Leibniz.',
        impacto: 'Un escáner de tomografía computarizada reconstruye el interior del cuerpo a partir de integrales tomadas desde muchos ángulos.'
      },
      lab: {
        pregunta: '¿Cuál es el área exacta bajo <span data-tex="f(x) = x^2"></span> entre 0 y 3?',
        opciones: ['6', '9', '27'], correcta: 1,
        explicacion: 'Con pocos rectángulos la suma se pasa; con más, se acerca a 9. Ese valor al que se acerca es la integral: ∫₀³ x² dx = 3³/3 = 9.',
        montar: function (lab) {
          var cv = lienzo(lab, 0.66), out = document.createElement('div'), n = 4;
          out.className = 'pm-readout'; lab.appendChild(out);
          var f = function (t) { return t * t; };
          function dib() {
            if (!document.body.contains(cv.canvas)) return false;
            cv.ajustar(); cv.vista({ x0: -0.2, x1: 3.3, y0: -0.5, y1: 9.8 }); cv.ejes(1, 2);
            var g = cv.ctx, w = 3 / n;
            for (var i = 1; i <= n; i++) {
              var xa = (i - 1) * w, xb = i * w, hh = f(xb);
              g.fillStyle = cv.col.var; g.globalAlpha = 0.18; g.fillRect(cv.X(xa), cv.Y(hh), cv.X(xb) - cv.X(xa), cv.Y(0) - cv.Y(hh));
              g.globalAlpha = 0.7; g.strokeStyle = cv.col.var; g.lineWidth = 1; g.strokeRect(cv.X(xa), cv.Y(hh), cv.X(xb) - cv.X(xa), cv.Y(0) - cv.Y(hh));
            }
            g.globalAlpha = 1; cv.curva(f, cv.col.acento, 2.5, 0, 3.15);
          }
          redibujos.push(dib);
          deslizador(lab, { etiqueta: tx('Número de rectángulos'), min: 1, max: 60, paso: 1, valor: 4 }, function (v) {
            n = v; dib();
            var suma = 9 * (n + 1) * (2 * n + 1) / (2 * n * n);
            out.innerHTML = T('\\sum_{i=1}^{' + n + '} f(x_i)\\,\\Delta x = ' + fmtTex(suma, 4) + '\\quad\\longrightarrow\\quad 9', true);
          });
        }
      }
    },
    {
      id: 'fundamental', ejemplo: 'Calcular un área curva exacta sin dibujar un solo rectángulo.', titulo: 'El teorema fundamental', sub: 'Cambiar y acumular son inversos', sim: '\\int\\!d', sello: 'Insignia de Newton y Leibniz',
      palabras: [{ t: '\\int_a^b f(x)\\,dx = F(b) - F(a)', lee: 'si F\' = f, el área bajo f es lo que F acumuló entre a y b' }],
      historia: {
        epoca: '1670 · Cambridge   ·   1666-1686', titulo: 'Isaac Barrow, Newton y Leibniz',
        texto: 'Isaac Barrow, profesor de Newton, intuyó con dibujos geométricos que calcular tangentes y calcular áreas eran problemas inversos. Newton y Leibniz lo convirtieron en una herramienta: para sumar infinitas franjas basta con encontrar una función cuya derivada sea la que tienes. Dos problemas milenarios —el de Oresme sobre la pendiente y el de Arquímedes sobre el área— resultaron ser uno solo.',
        impacto: 'Así se calculan trayectorias, desde la órbita de un satélite hasta el consumo acumulado de energía de una ciudad.'
      },
      lab: {
        pregunta: 'Llamemos A(t) al área bajo <span data-tex="f(x) = 2x"></span> entre 0 y t. ¿Qué es la pendiente de A en t, es decir A\'(t)?',
        opciones: ['2t (o sea, f(t))', 't²', '2'], correcta: 0,
        explicacion: 'El área es A(t) = t², y su derivada es 2t = f(t). Lo que acumulas crece, en cada instante, al ritmo de la función original: ese es el teorema fundamental.',
        montar: function (lab) {
          var arriba = lienzo(lab, 0.55), abajo = lienzo(lab, 0.55), out = document.createElement('div'), t = 2;
          out.className = 'pm-readout'; lab.appendChild(out);
          function dib() {
            if (!document.body.contains(arriba.canvas)) return false;
            arriba.ajustar(); arriba.vista({ x0: -0.2, x1: 4.3, y0: -0.5, y1: 9 }); arriba.ejes(1, 2);
            var g = arriba.ctx;
            g.fillStyle = arriba.col.var; g.globalAlpha = 0.22; g.beginPath(); g.moveTo(arriba.X(0), arriba.Y(0)); g.lineTo(arriba.X(t), arriba.Y(2 * t)); g.lineTo(arriba.X(t), arriba.Y(0)); g.closePath(); g.fill(); g.globalAlpha = 1;
            arriba.curva(function (x) { return 2 * x; }, arriba.col.acento, 2.5, 0, 4.3);
            arriba.texto('f(x) = 2x', 0.2, 8.2, arriba.col.acento);
            abajo.ajustar(); abajo.vista({ x0: -0.2, x1: 4.3, y0: -1, y1: 17 }); abajo.ejes(1, 4);
            abajo.curva(function (x) { return x * x; }, abajo.col.op, 2.5, 0, 4.3);
            abajo.linea(t - 1, t * t - 2 * t, t + 1, t * t + 2 * t, abajo.col.big, 2);
            abajo.punto(t, t * t, abajo.col.op);
            abajo.texto(tx('A(t) = área acumulada'), 0.2, 15.5, abajo.col.op);
          }
          redibujos.push(dib);
          deslizador(lab, { etiqueta: tx('Hasta t'), min: 0, max: 4, paso: 0.25, valor: 2 }, function (v) {
            t = v; dib();
            out.innerHTML = T('A(' + fmtTex(t) + ') = ' + fmtTex(t * t) + ',\\qquad A\'(' + fmtTex(t) + ') = ' + fmtTex(2 * t) + ' = f(' + fmtTex(t) + ')', true);
          });
        }
      }
    }
  ];
  function capPorId(id) { for (var i = 0; i < CAPS.length; i++) if (CAPS[i].id === id) return CAPS[i]; return null; }
  function idx(id) { for (var i = 0; i < CAPS.length; i++) if (CAPS[i].id === id) return i; return -1; }

  /* ---------------- interfaz ---------------- */
  var app, vistaActual = 'portada';
  /* vistaFn: la última vista, para volver a pintarla al cambiar de idioma.
     enCurso: hay un ejercicio o una predicción abiertos; no se repinta para no perder el avance. */
  var vistaFn = null, enCurso = false;

  function pintarTex(root) {
    root.querySelectorAll('[data-tex]').forEach(function (n) { n.innerHTML = T(n.getAttribute('data-tex')); n.removeAttribute('data-tex'); });
  }
  function irA(fn, quieto) {
    redibujos = [];
    vistaFn = fn; enCurso = false;
    app.innerHTML = '';
    var cont = document.createElement('div');
    cont.className = 'pm' + (S.prefs.gramatica ? ' pm-gramatica' : '');
    app.appendChild(cont);
    fn(cont);
    pintarTex(cont);
    actualizarLateral();
    if (quieto) return;
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    var h = cont.querySelector('h1, h2');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }

  /* ---------------- punto de partida y zona de desarrollo próximo ---------------- */
  var OBJETIVOS = [
    { id: 'entender', t: 'Entender para qué sirve la matemática', r: 'Cada capítulo parte con la historia de para qué se inventó esa idea y qué cambió en el mundo.' },
    { id: 'universidad', t: 'Prepararme para Cálculo en la universidad', r: 'La ruta termina en el teorema fundamental del cálculo: el corazón de Cálculo 1.' },
    { id: 'recuperar', t: 'Recuperar lo que olvidé del colegio', r: 'Empiezas en tu punto, no desde cero: lo que ya sabes queda marcado y puedes repasarlo cuando quieras.' },
    { id: 'acompanar', t: 'Acompañar a alguien con sus tareas', r: 'Las pistas y las soluciones paso a paso sirven también para explicarle a otra persona.' },
    { id: 'disfrutar', t: 'Por curiosidad y por el gusto de resolver', r: 'Laboratorios, rachas e insignias: resolver por el gusto de hacerlo.' }
  ];
  /* Ejercicio de cada capítulo que se usa en el diagnóstico. */
  var DIAG = { numeros: 0, potencias: 1, lenguaje: 1, funciones: 1, pendiente: 0, limites: 0, derivada: 0, reglas: 1, optimizar: 0, integral: 1, fundamental: 0 };
  var RONDAS_DIAG = 5;

  /* El nivel más alto resuelto sin fallar uno más fácil (misma regla que el servidor). */
  function baseDe(intentos) {
    var ultimo = {};
    intentos.forEach(function (a) { ultimo[idx(a.cap)] = !!a.ok; });
    var base = -1;
    Object.keys(ultimo).forEach(function (k) {
      var i = +k;
      if (!ultimo[i]) return;
      var falla = Object.keys(ultimo).some(function (j) { return !ultimo[j] && +j <= i; });
      if (!falla && i > base) base = i;
    });
    return base;
  }
  function inicioRuta() { return S.diag ? S.diag.base + 1 : 0; }
  /* ZDP local: los dos primeros capítulos desde el punto de partida que aún no son competentes.
     Si la hipótesis del servidor indica otro capítulo, se parte desde ese. */
  function capsZdp() {
    var desde = inicioRuta();
    if (S.hipServidor && S.hipServidor.capitulo && idx(S.hipServidor.capitulo) >= 0 && S.hipServidor.estado !== 'cuestionada') desde = idx(S.hipServidor.capitulo);
    var out = [];
    for (var i = desde; i < CAPS.length && out.length < 2; i++) if (NIVELES.indexOf(cap(CAPS[i].id).nivel) < 3) out.push(CAPS[i]);
    return out;
  }

  /* ---------------- sincronización con la hipótesis de aprendizaje ---------------- */
  var enviandoP = null;
  function sid() {
    try { if (window.LDIdentityProvider && typeof LDIdentityProvider.getSessionId === 'function') return LDIdentityProvider.getSessionId(); } catch (e) { /* sin sesión */ }
    return null;
  }
  function token() {
    try { if (window.LDIdentityProvider && typeof LDIdentityProvider.getToken === 'function') return LDIdentityProvider.getToken(); } catch (e) { /* invitado */ }
    return null;
  }
  function enviar(body) {
    body.cid = 'pm-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    S.pendientes = S.pendientes || [];
    S.pendientes.push(body);
    if (S.pendientes.length > 150) S.pendientes = S.pendientes.slice(-150);
    guardar();
    return vaciar();
  }
  /* Envía la cola en orden. keepalive: la petición termina aunque la persona cambie de página.
     Solo se descarta una evidencia si el servidor la rechaza (400); si falla la red, se reintenta después. */
  function vaciar() {
    if (enviandoP) return enviandoP;
    if (!S.pendientes || !S.pendientes.length || typeof fetch !== 'function') return Promise.resolve();
    var b = S.pendientes[0], s = sid(), t = token();
    var headers = { 'Content-Type': 'application/json', 'Accept': 'application/json' };
    if (t) headers.Authorization = 'Bearer ' + t;
    var cuerpo = {}; for (var k in b) if (k !== '_fallos') cuerpo[k] = b[k];
    if (s) cuerpo.sessionId = s;
    enviandoP = fetch('/api/reyfilosofo/aprendizaje/principia', { method: 'POST', headers: headers, body: JSON.stringify(cuerpo), keepalive: true })
      .then(function (r) {
        if (r.ok || r.status === 400) { S.pendientes.shift(); guardar(); enviandoP = null; return vaciar(); }
        throw new Error('HTTP ' + r.status);
      })
      .catch(function () { enviandoP = null; });
    return enviandoP;
  }
  function cargarHipotesis() {
    if (!window.ApiClient || typeof ApiClient.request !== 'function') return Promise.resolve(null);
    var s = sid();
    return vaciar().then(function () { return vaciar(); }).then(function () {
      return ApiClient.request({ service: 'reyfilosofo', endpoint: '/aprendizaje/hipotesis', method: 'GET', query: s ? { sessionId: s } : null });
    }).then(function (d) {
      var hs = (d && d.hipotesis || []).filter(function (h) { return h.ambito === 'matematica'; });
      var g = hs.filter(function (h) { return h.key === 'zdp:matematica'; })[0] || null;
      S.hipServidor = g ? { capitulo: g.capitulo || null, estado: g.estado } : null;
      guardar();
      return { global: g, todas: hs };
    }).catch(function () { return null; });
  }
  var ESTADO_TXT = { inicial: 'Inicial', sostenida: 'Sostenida', en_revision: 'En revisión', cuestionada: 'Cuestionada por ti' };
  function tarjetaHipotesis(host) {
    var box = document.createElement('div');
    box.className = 'pm-card pm-hip';
    box.innerHTML = '<p class="pm-kicker">' + tx('Tu hipótesis de aprendizaje') + '</p><p class="pm-muted">' + tx('Consultando a Rey Filósofo…') + '</p>';
    host.appendChild(box);
    cargarHipotesis().then(function (r) {
      if (!document.body.contains(box)) return;
      if (!r || !r.global) {
        box.innerHTML = '<p class="pm-kicker">' + tx('Tu hipótesis de aprendizaje') + '</p><p class="pm-muted">' + (r ? tx('Todavía no hay una hipótesis guardada en tu perfil.') : tx('Todavía no hay una hipótesis guardada en tu perfil (no pudimos conectarnos ahora; tu avance queda guardado y se enviará después).')) + '</p>';
        return;
      }
      var g = r.global;
      box.innerHTML = '<p class="pm-kicker">' + tx('Tu hipótesis de aprendizaje · Rey Filósofo') + '</p>' +
        '<p><span class="pm-nivel n-competente">' + esc(g.zona_nombre || '') + '</span> <span class="pm-nivel">' + esc(ESTADO_TXT[g.estado] ? tx(ESTADO_TXT[g.estado]) : g.estado) + '</span></p>' +
        '<p>' + esc(g.afirmacion) + '</p>' +
        '<details><summary>' + tx('¿Por qué lo creemos?') + '</summary><ul>' + (g.porque || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></details>' +
        '<p class="pm-muted" style="font-size:14px;margin-top:10px">' + tx('Es una hipótesis, no una nota: cambia con cada ejercicio. Si no te representa, puedes <a href="/pages/rey-filosofo.html">revisarla o cuestionarla en Rey Filósofo</a>.') + '</p>';
      actualizarLateral();
    });
  }

  /* ---------------- bienvenida: objetivos + ejemplos ---------------- */
  function bienvenida(c) {
    vistaActual = 'bienvenida';
    var sel = (S.objetivos || []).slice();
    c.innerHTML =
      '<section class="pm-hero"><p class="pm-kicker">' + tx('Prótesis cognitiva · beta') + '</p><h1>' + tx('Principia Matemática') + '</h1>' +
      '<p>' + tx('En el colegio aprendimos a resolver ejercicios, pero pocas veces nos dijeron para qué. La matemática es un <b>lenguaje</b>: tiene sustantivos, verbos y oraciones, y con él la humanidad aprendió a medir lo que cambia y a calcular lo que nadie puede ver.') + '</p>' +
      '<div class="pm-hero-formula pm-gramatica"><div data-f></div><p class="pm-hero-trad">' + tx('«La distancia recorrida es la suma de todas las velocidades por cada instante.»') + '</p></div></section>' +
      '<h2>' + tx('1 · ¿Qué te gustaría lograr?') + '</h2><p class="pm-muted">' + tx('Elige uno o varios. Con esto armamos tu propuesta.') + '</p><div class="pm-opts" data-obj></div>' +
      '<h2>' + tx('2 · Lo que vas a poder resolver') + '</h2><ul class="pm-ejemplos" data-ej></ul>' +
      '<h2>' + tx('3 · Tu punto de partida') + '</h2>' +
      '<p>' + tx('Para proponerte ejercicios a tu medida —ni tan fáciles que aburran, ni tan difíciles que frustren— necesitamos saber desde dónde partes. Son <b>{0} rondas</b>: en cada una ves varios ejercicios de distinta dificultad y eliges <b>el más difícil que creas poder resolver</b>. Equivocarse también sirve: nos dice dónde está tu próximo paso. Toma unos 5 minutos.', [RONDAS_DIAG]) + '</p>' +
      '<div class="pm-row"><button type="button" class="pm-btn" data-diag>' + tx('Encontrar mi punto de partida') + '</button><button type="button" class="pm-btn sec" data-saltar>' + tx('Prefiero ver la ruta completa') + '</button></div>';
    c.querySelector('[data-f]').innerHTML = T('d = \\int_{t_0}^{t_1} v(t)\\,dt', true);
    var box = c.querySelector('[data-obj]');
    OBJETIVOS.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'pm-opt'; b.textContent = tx(o.t);
      b.setAttribute('aria-pressed', String(sel.indexOf(o.id) !== -1));
      b.addEventListener('click', function () {
        var i = sel.indexOf(o.id);
        if (i === -1) sel.push(o.id); else sel.splice(i, 1);
        b.setAttribute('aria-pressed', String(i === -1));
        S.objetivos = sel.slice(); guardar();
      });
      box.appendChild(b);
    });
    var ej = c.querySelector('[data-ej]');
    ['potencias', 'lenguaje', 'pendiente', 'limites', 'optimizar', 'integral'].forEach(function (id) {
      var k = capPorId(id);
      ej.insertAdjacentHTML('beforeend', '<li><span class="pm-cap-sym pm-mini">' + T(k.sim) + '</span><span>' + tx(k.ejemplo) + ' <small class="pm-muted">· ' + tx(k.titulo) + '</small></span></li>');
    });
    c.querySelector('[data-diag]').addEventListener('click', function () { irA(diagnostico); });
    c.querySelector('[data-saltar]').addEventListener('click', function () { S.vioBienvenida = true; guardar(); irA(portada); });
  }

  /* ---------------- diagnóstico: «resuelve el más difícil que puedas» ---------------- */
  function opcionesRonda(r, intentos) {
    if (r === 0) return [1, 3, 6, 9];
    var f = baseDe(intentos) + 1;
    var s = Math.max(0, Math.min(CAPS.length - 4, f - 1));
    return [s, s + 1, s + 2, s + 3];
  }
  function diagnostico(c) {
    vistaActual = 'diagnostico';
    enCurso = true;
    var intentos = [], ronda = 0;
    c.innerHTML = '<div class="pm-row" style="margin-top:0"><button type="button" class="pm-btn sec" data-volver>' + tx('← Volver') + '</button></div>' +
      '<p class="pm-kicker">' + tx('Tu punto de partida') + '</p><h1>' + tx('Diagnóstico') + '</h1><div class="pm-steps" data-steps aria-hidden="true"></div><div data-d></div>';
    c.querySelector('[data-volver]').addEventListener('click', function () { irA(S.diag ? portada : bienvenida); });
    var host = c.querySelector('[data-d]'), steps = c.querySelector('[data-steps]');
    function pintarPasos() {
      var h = '';
      for (var i = 0; i < RONDAS_DIAG; i++) h += '<span class="' + (i < ronda ? 'on' : '') + '"></span>';
      steps.innerHTML = h;
    }
    function elegir() {
      pintarPasos();
      if (ronda >= RONDAS_DIAG) { terminar(); return; }
      var niveles = opcionesRonda(ronda, intentos);
      var items = niveles.map(function (n) { var k = CAPS[n]; return { k: k, n: n, e: GEN[k.id][DIAG[k.id]]() }; });
      host.innerHTML = '<p>' + tx('<b>Ronda {0} de {1}.</b> Elige el ejercicio <b>más difícil</b> que creas poder resolver.', [ronda + 1, RONDAS_DIAG]) + '</p>' +
        '<p class="pm-muted" style="font-size:14px">' + tx('Aquí no hay pistas ni puntos: solo queremos ver desde dónde partes.') + '</p><div class="pm-ladder pm-gramatica"></div>' +
        '<div class="pm-row"><button type="button" class="pm-btn sec" data-ninguno>' + tx('No sé resolver ninguno') + '</button></div>';
      var lad = host.querySelector('.pm-ladder');
      items.slice().reverse().forEach(function (it) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'pm-step';
        b.innerHTML = '<span class="pm-step-lvl" aria-label="' + esc(tx('Nivel {0} de {1}', [it.n + 1, CAPS.length])) + '"><b>' + (it.n + 1) + '</b><i>/' + CAPS.length + '</i></span>' +
          '<span class="pm-step-f">' + T(it.e.formula) + '</span><small>' + tx(it.k.titulo) + ' · ' + it.e.enunciado + '</small>';
        b.addEventListener('click', function () { resolver(it); });
        lad.appendChild(b);
      });
      host.querySelector('[data-ninguno]').addEventListener('click', function () {
        intentos.push({ cap: items[0].k.id, ok: false, nose: true });
        ronda++; elegir();
      });
      pintarTex(host);
    }
    function resolver(it) {
      var e = it.e;
      if (window.Principia) window.Principia._actual = e; /* para pruebas automáticas */
      host.innerHTML = '<div class="pm-card pm-ex"><p class="pm-kicker">' + tx(it.k.titulo) + '</p><p>' + e.enunciado + '</p>' +
        '<div class="pm-ex-formula">' + T(e.formula, true) + '</div>' +
        '<form class="pm-answer" novalidate><input class="pm-input" inputmode="decimal" autocomplete="off" aria-label="' + esc(tx('Tu respuesta')) + '" placeholder="' + esc(tx('Tu respuesta')) + '"><button type="submit" class="pm-btn">' + tx('Responder') + '</button></form>' +
        '<div class="pm-row"><button type="button" class="pm-btn sec" data-nose>' + tx('No sé') + '</button><button type="button" class="pm-hint-btn" data-otro>' + tx('Elegir otro ejercicio') + '</button></div><div data-fb aria-live="polite"></div></div>';
      var form = host.querySelector('form'), inp = form.querySelector('input'), fb = host.querySelector('[data-fb]');
      teclado(form);
      setTimeout(function () { try { inp.focus({ preventScroll: true }); } catch (x) { inp.focus(); } }, 50);
      var valor = null;
      function cerrar(ok, nose) {
        intentos.push({ cap: it.k.id, ok: ok, nose: !!nose });
        host.querySelectorAll('input,button').forEach(function (x) { x.disabled = true; });
        var pista = '';
        if (!ok && !nose && valor !== null) (e.errores || []).forEach(function (er) { if (!pista && igual(valor, er.v)) pista = er.msg + ' '; });
        fb.innerHTML = '<div class="pm-fb ' + (ok ? 'ok' : 'info') + '">' + (ok ? tx('<b>Resuelto.</b> Anotado.') : tx('<b>Anotado.</b>') + ' ' + pista + tx('Así se resolvía:') + '<div class="pm-sol">' + e.solucion + '</div>') + '</div>' +
          '<div class="pm-row"><button type="button" class="pm-btn" data-sig>' + (ronda + 1 < RONDAS_DIAG ? tx('Siguiente ronda →') : tx('Ver mi propuesta')) + '</button></div>';
        var nb = fb.querySelector('[data-sig]'); nb.disabled = false; nb.focus();
        nb.addEventListener('click', function () { ronda++; elegir(); });
      }
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var v = parseNum(inp.value);
        if (isNaN(v)) { fb.innerHTML = '<div class="pm-fb info">' + tx('Escribe un número (puede ser con coma o una fracción como 7/2), o toca «No sé».') + '</div>'; return; }
        valor = v;
        cerrar(igual(v, e.respuesta), false);
      });
      host.querySelector('[data-nose]').addEventListener('click', function () { cerrar(false, true); });
      host.querySelector('[data-otro]').addEventListener('click', function () { elegir(); });
    }
    function terminar() {
      var base = baseDe(intentos);
      S.diag = { fecha: new Date().toISOString(), intentos: intentos, base: base };
      S.vioBienvenida = true;
      guardar();
      evidencia('diagnostico', { base: base, intentos: intentos.length });
      enviar({ tipo: 'diagnostico', intentos: intentos.map(function (a) { return { cap: a.cap, ok: a.ok }; }), objetivos: S.objetivos || [] });
      irA(propuesta);
    }
    elegir();
  }

  /* ---------------- propuesta a la medida (ZDP) ---------------- */
  function propuesta(c) {
    vistaActual = 'propuesta';
    var d = S.diag, base = d.base, zdp = capsZdp();
    var sabe = CAPS.slice(0, base + 1), viene = CAPS.slice(idx((zdp[zdp.length - 1] || CAPS[CAPS.length - 1]).id) + 1);
    var obj = OBJETIVOS.filter(function (o) { return (S.objetivos || []).indexOf(o.id) !== -1; });
    c.innerHTML =
      '<p class="pm-kicker">' + tx('Tu propuesta') + '</p><h1>' + tx('Tu punto de partida') + '</h1>' +
      '<p>' + tx('Lo explicamos con peras y manzanas: hay cosas que ya resuelves solo, cosas que todavía no, y entremedio una franja donde, con un poco de ayuda, <b>sí lo logras</b>. El psicólogo Lev Vygotsky la llamó <b>zona de desarrollo próximo</b>: ahí es donde más se aprende. Tu ruta parte exactamente ahí.') + '</p>' +
      '<div class="pm-zonas">' +
      '<div class="pm-zona z-sabe"><b>' + tx('Ya lo resuelves') + '</b>' + (sabe.length ? '<ul>' + sabe.map(function (k) { return '<li>' + tx(k.titulo) + '</li>'; }).join('') + '</ul>' : '<p class="pm-muted">' + tx('Partimos desde el principio, sin apuro.') + '</p>') + '</div>' +
      '<div class="pm-zona z-zdp"><b>' + tx('Tu zona de desarrollo próximo') + '</b>' + (zdp.length ? '<ul>' + zdp.map(function (k) { return '<li>' + tx(k.titulo) + '</li>'; }).join('') + '</ul>' : '<p>' + tx('¡Resolviste toda la ruta! Te queda el repaso mezclado para dominarla.') + '</p>') + '</div>' +
      '<div class="pm-zona z-viene"><b>' + tx('Lo que viene después') + '</b>' + (viene.length ? '<ul>' + viene.map(function (k) { return '<li>' + tx(k.titulo) + '</li>'; }).join('') + '</ul>' : '<p class="pm-muted">' + tx('La meta: Cálculo 1.') + '</p>') + '</div></div>' +
      (zdp.length ? '<h2>' + tx('Tu próximo paso') + '</h2>' + zdp.map(function (k, i) {
        return '<div class="pm-card"><p class="pm-kicker">' + (i === 0 ? tx('Empieza aquí') : tx('Y después')) + '</p><h3>' + tx(k.titulo) + '</h3><p>' + tx('{0}. Al terminar podrás responder: <i>{1}</i>', [tx(k.sub), tx(k.ejemplo)]) + '</p>' +
          (i === 0 ? '<button type="button" class="pm-btn" data-empezar="' + k.id + '">' + tx('Empezar con {0} →', [tx(k.titulo)]) + '</button>' : '') + '</div>';
      }).join('') : '') +
      (obj.length ? '<h2>' + tx('Cómo te ayuda con lo que quieres lograr') + '</h2><ul class="pm-legend">' + obj.map(function (o) { return '<li><b>' + tx(o.t) + '.</b> ' + tx(o.r) + '</li>'; }).join('') + '</ul>' : '') +
      '<details class="pm-card"><summary>' + tx('¿Cómo llegamos a esto?') + '</summary><ul>' + d.intentos.map(function (a) {
        return '<li>' + tx(capPorId(a.cap).titulo) + ': ' + (a.ok ? tx('resuelto ✓') : (a.nose ? tx('dijiste que no sabías') : tx('no salió'))) + '</li>';
      }).join('') + '</ul><p class="pm-muted" style="font-size:14px">' + tx('Tu punto de partida es el ejercicio más difícil que resolviste sin fallar uno más fácil. Es una regla prudente: preferimos empezar un paso antes que dejarte un vacío.') + '</p></details>' +
      '<div data-hip></div>' +
      '<div class="pm-row"><button type="button" class="pm-btn sec" data-ruta>' + tx('Ver toda la ruta') + '</button><button type="button" class="pm-btn sec" data-rehacer>' + tx('Rehacer el diagnóstico') + '</button></div>';
    var b = c.querySelector('[data-empezar]');
    if (b) b.addEventListener('click', function () { var k = capPorId(b.getAttribute('data-empezar')); irA(function (x) { capitulo(x, k, cap(k.id).historia ? 'explorar' : 'historia'); }); });
    c.querySelector('[data-ruta]').addEventListener('click', function () { irA(portada); });
    c.querySelector('[data-rehacer]').addEventListener('click', function () { irA(diagnostico); });
    tarjetaHipotesis(c.querySelector('[data-hip]'));
  }

  function portada(c) {
    vistaActual = 'portada';
    if (!S.diag && !S.vioBienvenida) { bienvenida(c); return; }
    var zdp = capsZdp(), zdpIds = zdp.map(function (k) { return k.id; }), base = S.diag ? S.diag.base : -1;
    var sig = zdp[0];
    c.innerHTML =
      '<section class="pm-hero"><p class="pm-kicker">' + tx('Prótesis cognitiva · beta') + '</p><h1>' + tx('Principia Matemática') + '</h1>' +
      '<p>' + tx('La matemática es un lenguaje. Aquí aprendes a leerlo y a hablarlo, desde la aritmética hasta el teorema fundamental del cálculo, siempre desde tu zona de desarrollo próximo.') + '</p>' +
      (sig ? '<div class="pm-card"><p class="pm-kicker">' + tx('Tu próximo paso') + '</p><h3>' + tx(sig.titulo) + '</h3><p class="pm-muted">' + tx(sig.ejemplo) + '</p>' +
        '<div class="pm-row"><button type="button" class="pm-btn" data-go>' + tx('Seguir con {0} →', [tx(sig.titulo)]) + '</button>' +
        (puedeRepasar() ? '<button type="button" class="pm-btn sec" data-rep>' + tx('Repaso mezclado') + '</button>' : '') + '</div></div>' : '') +
      (S.diag ? '<p><button type="button" class="pm-hint-btn" data-prop>' + tx('Ver mi propuesta y mi punto de partida') + '</button></p>'
        : '<div class="pm-card"><p>' + tx('Todavía no sabemos desde dónde partes. <b>Haz el diagnóstico</b> (5 rondas) para que la ruta se ajuste a tu nivel.') + '</p><button type="button" class="pm-btn" data-diag>' + tx('Encontrar mi punto de partida') + '</button></div>') +
      '</section><div data-hip></div>' +
      '<h2>' + tx('Tu ruta hacia Cálculo 1') + '</h2><ol class="pm-map" data-map></ol>' +
      '<div class="pm-meta">' + tx('Meta: cuando seas competente en el último capítulo, sabrás leer, escribir y usar las dos ideas centrales del cálculo —la derivada y la integral— y entenderás por qué cambiaron la historia.') + '</div>' +
      '<h2>' + tx('Insignias') + '</h2><div class="pm-sellos" data-sellos></div>' +
      '<p class="pm-muted" style="margin-top:18px;font-size:13px">' + tx('Cada ejercicio se suma a tu hipótesis de aprendizaje en Rey Filósofo, donde puedes verla, cuestionarla o borrarla.') + '</p>';
    var map = c.querySelector('[data-map]');
    CAPS.forEach(function (k, i) {
      var st = cap(k.id), grupo = null;
      if (S.diag) {
        if (i === 0 && base >= 0) grupo = tx('Ya lo resuelves · repásalo cuando quieras');
        if (zdpIds[0] === k.id) grupo = tx('Tu zona de desarrollo próximo');
        if (zdp.length && i === idx(zdp[zdp.length - 1].id) + 1) grupo = tx('Lo que viene');
      }
      if (grupo) map.insertAdjacentHTML('beforeend', '<li class="pm-map-grupo">' + grupo + '</li>');
      var sabe = S.diag && i <= base && st.nivel === 'sin-empezar';
      var enZdp = zdpIds.indexOf(k.id) !== -1;
      var etiqueta = sabe ? tx('Ya lo sabes') : tx(NIVEL_TXT[st.nivel]);
      var li = document.createElement('li');
      li.innerHTML = '<button type="button" class="pm-cap' + (enZdp ? ' pm-en-zdp' : '') + (sabe ? ' pm-sabe' : '') + '" data-nivel="' + st.nivel + '">' +
        '<span class="pm-cap-sym">' + T(k.sim) + '</span>' +
        '<span class="pm-cap-txt"><b>' + (i + 1) + ' · ' + tx(k.titulo) + '</b><small>' + tx(k.sub) + '</small></span>' +
        '<span class="pm-nivel n-' + (sabe ? 'familiar' : st.nivel) + '">' + etiqueta + '</span></button>';
      li.querySelector('button').addEventListener('click', function () { irA(function (cc) { capitulo(cc, k, 'historia'); }); });
      map.appendChild(li);
    });
    var sel = c.querySelector('[data-sellos]');
    CAPS.forEach(function (k) { sel.insertAdjacentHTML('beforeend', '<span class="' + (S.sellos[k.id] ? 'on' : '') + '">' + tx(k.sello) + '</span>'); });
    sel.insertAdjacentHTML('beforeend', '<span class="' + (S.sellos.aquiles ? 'on' : '') + '">' + tx('Insignia de Aquiles (5 seguidas)') + '</span>');
    var go = c.querySelector('[data-go]');
    if (go) go.addEventListener('click', function () {
      var st = cap(sig.id);
      irA(function (cc) { capitulo(cc, sig, st.historia ? (st.explorado ? 'practica' : 'explorar') : 'historia'); });
    });
    var rep = c.querySelector('[data-rep]'); if (rep) rep.addEventListener('click', function () { irA(repaso); });
    var pr = c.querySelector('[data-prop]'); if (pr) pr.addEventListener('click', function () { irA(propuesta); });
    var dg = c.querySelector('[data-diag]'); if (dg) dg.addEventListener('click', function () { irA(bienvenida); });
    if (S.diag) tarjetaHipotesis(c.querySelector('[data-hip]'));
  }

  function encabezado(c, k, paso) {
    var conTaller = !!(window.PrincipiaTaller && window.PrincipiaTaller.tiene(k.id));
    var pasos = conTaller ? ['historia', 'explorar', 'practica', 'taller'] : ['historia', 'explorar', 'practica'];
    var h = document.createElement('div');
    h.innerHTML = '<div class="pm-row" style="margin-top:0"><button type="button" class="pm-btn sec" data-volver>' + tx('← Ruta') + '</button>' +
      (conTaller && paso !== 'taller' ? '<button type="button" class="pm-btn sec" data-taller>' + tx('Taller de ejercicios') + '</button>' : '') + '</div>' +
      '<p class="pm-kicker">' + tx('Capítulo {0} · {1}', [idx(k.id) + 1, [tx('Historia'), tx('Laboratorio'), tx('Práctica'), tx('Taller de ejercicios')][pasos.indexOf(paso)]]) + '</p>' +
      '<h1>' + tx(k.titulo) + '</h1><div class="pm-steps" aria-hidden="true">' + pasos.map(function (p, i) { return '<span class="' + (i <= pasos.indexOf(paso) ? 'on' : '') + '"></span>'; }).join('') + '</div>';
    c.appendChild(h);
    h.querySelector('[data-volver]').addEventListener('click', function () { irA(portada); });
    var bt = h.querySelector('[data-taller]');
    if (bt) bt.addEventListener('click', function () { irA(function (cc) { capitulo(cc, k, 'taller'); }); });
  }

  function capitulo(c, k, paso) {
    vistaActual = k.id;
    encabezado(c, k, paso);
    var cuerpo = document.createElement('div');
    c.appendChild(cuerpo);
    if (paso === 'historia') {
      cuerpo.innerHTML = '<article class="pm-hist"><p class="pm-hist-epoca">' + esc(tx(k.historia.epoca)) + '</p><h2>' + esc(tx(k.historia.titulo)) + '</h2>' +
        '<p>' + tx(k.historia.texto) + '</p><p class="pm-hist-impacto"><b>' + tx('Por qué importa hoy.') + '</b> ' + tx(k.historia.impacto) + '</p></article>' +
        '<div class="pm-card"><p class="pm-kicker">' + tx('Al terminar este capítulo podrás responder') + '</p><p style="margin:0">' + tx(k.ejemplo) + '</p></div>' +
        '<h2>' + tx('Palabras nuevas para tu diccionario') + '</h2><div class="pm-palabra pm-gramatica">' +
        k.palabras.map(function (p) { return '<div><span class="pm-palabra-sym">' + T(p.t) + '</span><span>' + tx(p.lee) + '</span></div>'; }).join('') + '</div>' +
        '<div class="pm-row"><button type="button" class="pm-btn" data-sig>' + tx('Ir al laboratorio →') + '</button></div>';
      cap(k.id).historia = true;
      k.palabras.forEach(function (p) { S.dict[p.t] = p.lee; });
      guardar();
      cuerpo.querySelector('[data-sig]').addEventListener('click', function () { irA(function (cc) { capitulo(cc, k, 'explorar'); }); });
    } else if (paso === 'explorar') {
      var cfg = {}; for (var key in k.lab) cfg[key] = k.lab[key];
      cfg.cap = k.id;
      var fin = document.createElement('div');
      fin.className = 'pm-row';
      fin.innerHTML = '<button type="button" class="pm-btn" data-sig disabled>' + tx('A practicar →') + '</button><button type="button" class="pm-btn sec" data-saltar>' + tx('Saltar el laboratorio') + '</button>';
      laboratorio(cuerpo, cfg, function () {
        cap(k.id).explorado = true; guardar();
        fin.querySelector('[data-sig]').disabled = false;
        fin.querySelector('[data-saltar]').remove();
      });
      cuerpo.appendChild(fin);
      fin.querySelector('[data-sig]').addEventListener('click', function () { irA(function (cc) { capitulo(cc, k, 'practica'); }); });
      fin.querySelector('[data-saltar]').addEventListener('click', function () { irA(function (cc) { capitulo(cc, k, 'practica'); }); });
    } else if (paso === 'taller' && window.PrincipiaTaller && window.PrincipiaTaller.tiene(k.id)) {
      window.PrincipiaTaller.abrir(cuerpo, k);
    } else {
      var lista = [], gens = GEN[k.id];
      for (var i = 0; i < EJ_POR_RONDA; i++) lista.push({ cap: k.id, gen: gens[i % gens.length] });
      ronda(cuerpo, shuffle(lista), function (res) { cerrarRonda(c, k, res); });
    }
  }

  /* Una ronda de ejercicios (capítulo o repaso). */
  function ronda(host, items, alTerminar) {
    var i = 0, combo = 0, res = [];
    function siguiente() {
      if (i >= items.length) { enCurso = false; alTerminar(res); return; }
      enCurso = true;
      var it = items[i], e = it.gen(); if (window.Principia) window.Principia._actual = e; var intentos = 0, pistas = 0, cerrado = false, t0 = Date.now();
      host.innerHTML =
        '<div class="pm-top"><span>' + tx('Ejercicio {0} de {1}', [i + 1, items.length]) + ((it.rotulo || it.etiqueta) ? ' · ' + (it.rotulo || tx(it.etiqueta)) : '') + '</span><span class="pm-combo" aria-live="polite">' + (combo >= 2 ? tx('Racha ×{0}', [combo]) : '') + '</span></div>' +
        '<div class="pm-card pm-ex' + (combo >= 5 ? ' pm-combo-5' : combo >= 3 ? ' pm-combo-3' : '') + '"><div class="pm-burst" aria-hidden="true"></div>' +
        '<p>' + e.enunciado + '</p>' + (e.formula ? '<div class="pm-ex-formula">' + T(e.formula, true) + '</div>' : '') +
        '<div data-resp></div><div data-fb aria-live="polite"></div>' +
        '<div class="pm-row pm-conf" data-conf role="group" aria-label="' + esc(tx('¿Qué tan seguro estás? (opcional)')) + '"><span class="pm-muted">' + tx('¿Qué tan seguro estás? (opcional)') + '</span>' + [tx('Adivino'), tx('Creo que sí'), tx('Lo sé')].map(function (t, n) { return '<button type="button" class="pm-btn sec" data-c="' + n + '" aria-pressed="false">' + t + '</button>'; }).join('') + '</div>' +
        '<button type="button" class="pm-hint-btn" data-pista>' + tx('¿Una pista?') + '</button><div data-pistas></div>' +
        '<div class="pm-row" data-acc></div></div>';
      var confianza = null, conf = host.querySelector('[data-conf]');
      conf.addEventListener('click', function (ev) { var b = ev.target.closest('[data-c]'); if (!b) return; confianza = +b.dataset.c; conf.querySelectorAll('[data-c]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); });
      var resp = host.querySelector('[data-resp]'), fb = host.querySelector('[data-fb]'), acc = host.querySelector('[data-acc]');
      var pistaBtn = host.querySelector('[data-pista]'), pistasBox = host.querySelector('[data-pistas]');
      var comprobar;

      function feedback(clase, html) { fb.innerHTML = '<div class="pm-fb ' + clase + '">' + html + '</div>'; }
      function terminar(ok) {
        cerrado = true;
        if (ok) {
          combo++;
          var xp = intentos === 1 ? 10 : 6; if (pistas) xp = Math.max(3, xp - 2 * pistas);
          if (combo >= 3) xp += 2;
          S.xp += xp;
          if (combo >= 5) { S.sellos.aquiles = true; if (window.LDInsignias) LDInsignias.otorgar('principia-cap-aquiles'); }
          celebrar(host, combo);
          feedback('ok', tx('<b>{0}</b> +{1} puntos.', [pick([tx('¡Exacto!'), tx('Bien leído.'), tx('Así se habla este idioma.'), tx('Correcto.')]), xp]) + (intentos > 1 ? ' ' + tx('Corregir es parte del método.') : ''));
        } else {
          combo = 0;
          feedback('info', tx('Mira cómo se resuelve, paso a paso:') + '<div class="pm-sol">' + e.solucion + '</div>');
        }
        res.push({ cap: it.cap, ok: ok, intentos: intentos, pistas: pistas });
        if (typeof it.alResolver === 'function') { try { it.alResolver(ok, intentos, pistas); } catch (x) { /* el taller no debe romper la ronda */ } }
        evidencia('ejercicio', { cap: it.cap, ok: ok, intentos: intentos, pistas: pistas, ms: Date.now() - t0, repaso: !!it.etiqueta });
        enviar({ tipo: 'ejercicio', cap: it.cap, ok: ok, intentos: intentos, pistas: pistas, repaso: !!it.etiqueta, confianza: confianza });
        pistaBtn.remove();
        resp.querySelectorAll('input,button').forEach(function (x) { x.disabled = true; });
        acc.innerHTML = '<button type="button" class="pm-btn" data-next>' + (i + 1 < items.length ? tx('Siguiente →') : tx('Ver resultado')) + '</button>';
        if (!ok && e.solucion) { /* ya mostrada */ }
        var nb = acc.querySelector('[data-next]'); nb.focus();
        nb.addEventListener('click', function () { i++; siguiente(); });
        actualizarLateral();
      }
      function evaluar(valor, esOpcion) {
        if (cerrado) return;
        intentos++; if (conf.parentNode) conf.remove();   // después de responder ya no vale
        var ok = esOpcion ? valor === e.respuesta : igual(valor, e.respuesta);
        if (ok) { terminar(true); return; }
        var msg = null;
        (e.errores || []).forEach(function (er) { if (msg) return; if (esOpcion ? er.v === valor : igual(valor, er.v)) msg = er.msg; });
        if (intentos >= 3) { terminar(false); return; }
        feedback('mal', (msg ? msg : tx('Todavía no. Revisa el paso a paso o pide una pista.')) + ' <span class="pm-muted">' + tx('(Intento {0} de 3)', [intentos]) + '</span>');
      }
      if (e.tipo === 'opcion') {
        resp.innerHTML = '<div class="pm-opts" role="group" aria-label="' + esc(tx('Opciones')) + '"></div>';
        var g = resp.firstChild;
        e.opciones.forEach(function (o, j) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'pm-opt'; b.innerHTML = o;
          b.addEventListener('click', function () {
            if (cerrado) return;
            if (j === e.respuesta) { b.classList.add('ok'); } else { b.classList.add('mal'); b.disabled = true; }
            evaluar(j, true);
          });
          g.appendChild(b);
        });
      } else {
        resp.innerHTML = '<form class="pm-answer" novalidate><input class="pm-input" inputmode="decimal" autocomplete="off" aria-label="' + esc(tx('Tu respuesta')) + '" placeholder="' + esc(tx('Ej.: 4 · -2 · 3,5 · 7/2')) + '"><button type="submit" class="pm-btn">' + tx('Comprobar') + '</button></form>';
        var form = resp.firstChild, inp = form.querySelector('input');
        teclado(form);
        comprobar = function (ev) {
          ev.preventDefault();
          var v = parseNum(inp.value);
          if (isNaN(v)) { feedback('info', tx('Escribe un número. Puedes usar coma decimal (3,5) o una fracción (7/2).')); return; }
          evaluar(v, false);
          if (!cerrado) { inp.select(); }
        };
        form.addEventListener('submit', comprobar);
        setTimeout(function () { try { inp.focus({ preventScroll: true }); } catch (x) { inp.focus(); } }, 50);
      }
      pistaBtn.addEventListener('click', function () {
        if (pistas >= e.pistas.length) return;
        pistasBox.insertAdjacentHTML('beforeend', '<div class="pm-fb info">' + tx('Pista {0}: {1}', [pistas + 1, e.pistas[pistas]]) + '</div>');
        pistas++;
        if (pistas >= e.pistas.length) pistaBtn.remove(); else pistaBtn.textContent = tx('Otra pista');
      });
    }
    siguiente();
  }

  function celebrar(host, combo) {
    var f = host.querySelector('.pm-ex-formula'), b = host.querySelector('.pm-burst');
    if (f) { f.classList.add('pulse'); setTimeout(function () { f.classList.remove('pulse'); }, 380); }
    if (!b) return;
    var simbolos = ['π', '∫', 'Δ', '∞', '√', 'Σ', 'x', '='], n = Math.min(14, 6 + combo * 2);
    for (var k = 0; k < n; k++) {
      var s = document.createElement('span');
      s.textContent = pick(simbolos);
      s.style.setProperty('--dx', (Math.random() * 260 - 130) + 'px');
      s.style.setProperty('--dy', (-Math.random() * 140 - 20) + 'px');
      s.style.setProperty('--rot', (Math.random() * 120 - 60) + 'deg');
      b.appendChild(s);
    }
    setTimeout(function () { b.innerHTML = ''; }, 950);
  }

  function cerrarRonda(c, k, res) {
    var aciertos = res.filter(function (r) { return r.ok && r.intentos <= 2; }).length;
    var pct = Math.round(100 * aciertos / res.length), st = cap(k.id), antes = st.nivel;
    st.rondas++; st.mejor = Math.max(st.mejor, pct);
    subirNivel(k.id, pct === 100 ? 'competente' : pct >= 60 ? 'familiar' : 'intentado');
    var selloNuevo = false;
    if (NIVELES.indexOf(st.nivel) >= 3 && !S.sellos[k.id]) { S.sellos[k.id] = true; selloNuevo = true; if (window.LDInsignias) LDInsignias.otorgar('principia-cap-' + k.id, true); }
    marcarRacha(); guardar();
    evidencia('ronda', { cap: k.id, pct: pct, nivelAntes: antes, nivel: st.nivel });
    var sig = capsZdp().filter(function (x) { return x.id !== k.id; })[0] || CAPS[idx(k.id) + 1];
    irA(function (cc) {
      vistaActual = k.id;
      cc.innerHTML = '<section class="pm-summary"><p class="pm-kicker">' + tx('Capítulo {0} · {1}', [idx(k.id) + 1, tx(k.titulo)]) + '</p><h1>' + tx('Ronda terminada') + '</h1>' +
        '<div class="pm-big-num">' + aciertos + ' / ' + res.length + '</div><p class="pm-muted">' + tx('resueltos en máximo dos intentos') + '</p>' +
        '<p>' + tx('Nivel: {0}', ['<span class="pm-nivel n-' + st.nivel + '">' + tx(NIVEL_TXT[st.nivel]) + '</span>']) + '</p>' +
        (selloNuevo ? '<div class="pm-sello">' + tx('✦ Ganaste la {0}', [tx(k.sello)]) + '</div>' : '') +
        (st.nivel === 'competente' ? '<p class="pm-muted">' + tx('Para llegar a «Dominado», acierta ejercicios de este capítulo en el <b>repaso mezclado</b>: mezclar temas es lo que más fija lo aprendido.') + '</p>' : '') +
        (pct < 60 ? '<p class="pm-muted">' + tx('Sin apuro: vuelve a mirar el laboratorio o intenta otra ronda. Los ejercicios cambian cada vez.') + '</p>' : '') +
        '</section>' +
        '<div class="pm-card"><p class="pm-predict-q">' + tx('Para cerrar (opcional): explica con tus palabras qué dice {0}.', [T(k.palabras[0].t)]) + '</p>' +
        '<textarea class="pm-reflect" maxlength="600" placeholder="' + esc(tx('Como si se lo contaras a alguien que nunca lo ha visto')) + '"></textarea>' +
        '<div class="pm-row"><button type="button" class="pm-btn sec" data-guardar>' + tx('Guardar mi explicación') + '</button><span class="pm-muted" data-ok></span></div></div>' +
        '<div class="pm-row">' + (window.PrincipiaTaller && window.PrincipiaTaller.tiene(k.id) ? '<button type="button" class="pm-btn" data-taller2>' + tx('Seguir practicando en el taller') + '</button>' : '') + '<button type="button" class="pm-btn' + (window.PrincipiaTaller && window.PrincipiaTaller.tiene(k.id) ? ' sec' : '') + '" data-otra>' + tx('Otra ronda') + '</button>' +
        (sig ? '<button type="button" class="pm-btn sec" data-sig>' + tx('Tu siguiente paso: {0}', [tx(sig.titulo)]) + '</button>' : '') +
        (puedeRepasar() ? '<button type="button" class="pm-btn sec" data-rep>' + tx('Repaso mezclado') + '</button>' : '') +
        '<button type="button" class="pm-btn sec" data-ruta>' + tx('Ruta') + '</button></div>';
      cc.querySelector('[data-guardar]').addEventListener('click', function () {
        var txt = cc.querySelector('.pm-reflect').value.trim();
        if (!txt) return;
        evidencia('autoexplicacion', { cap: k.id, texto: txt });
        enviar({ tipo: 'autoexplicacion', cap: k.id, texto: txt });
        cc.querySelector('[data-ok]').textContent = tx('Guardada. Rey Filósofo la tendrá en cuenta.');
      });
      cc.querySelector('[data-otra]').addEventListener('click', function () { irA(function (x) { capitulo(x, k, 'practica'); }); });
      var bt2 = cc.querySelector('[data-taller2]');
      if (bt2) bt2.addEventListener('click', function () { irA(function (x) { capitulo(x, k, 'taller'); }); });
      cc.querySelector('[data-ruta]').addEventListener('click', function () { irA(portada); });
      var bs = cc.querySelector('[data-sig]');
      if (bs) bs.addEventListener('click', function () { irA(function (x) { capitulo(x, sig, 'historia'); }); });
      var br = cc.querySelector('[data-rep]');
      if (br) br.addEventListener('click', function () { irA(repaso); });
    });
  }

  /* Repaso mezclado (práctica intercalada) con los capítulos ya trabajados. */
  function capsRepasables() { return CAPS.filter(function (k) { return NIVELES.indexOf(cap(k.id).nivel) >= 2; }); }
  function puedeRepasar() { return capsRepasables().length >= 2; }
  function repaso(c) {
    vistaActual = 'repaso';
    var cs = capsRepasables();
    c.innerHTML = '<div class="pm-row" style="margin-top:0"><button type="button" class="pm-btn sec" data-volver>' + tx('← Ruta') + '</button></div>' +
      '<p class="pm-kicker">' + tx('Repaso mezclado') + '</p><h1>' + tx('Temas intercalados') + '</h1>' +
      '<p class="pm-muted">' + tx('Aquí no se avisa de qué capítulo es cada ejercicio: elegir la herramienta correcta es la mitad del aprendizaje. En estudios con escolares, mezclar tipos de problemas casi duplicó los resultados en una prueba posterior.') + '</p><div data-r></div>';
    c.querySelector('[data-volver]').addEventListener('click', function () { irA(portada); });
    var items = [];
    for (var i = 0; i < 6; i++) { var k = cs[i % cs.length]; items.push({ cap: k.id, gen: pick(GEN[k.id]), etiqueta: 'repaso' }); }
    var r = c.querySelector('[data-r]');
    ronda(r, shuffle(items), function (res) {
      var resumen = {};
      res.forEach(function (x) {
        var st = cap(x.cap);
        if (x.ok && x.intentos <= 2) {
          if (st.nivel === 'competente') { st.repasoOk++; if (st.repasoOk >= 2) st.nivel = 'dominado'; }
        } else if (st.nivel === 'dominado') { st.nivel = 'competente'; st.repasoOk = 0; }
        resumen[x.cap] = st.nivel;
      });
      marcarRacha(); guardar();
      evidencia('repaso', { ok: res.filter(function (x) { return x.ok; }).length, total: res.length });
      irA(function (cc) {
        cc.innerHTML = '<section class="pm-summary"><p class="pm-kicker">' + tx('Repaso mezclado') + '</p><h1>' + tx('Repaso terminado') + '</h1>' +
          '<div class="pm-big-num">' + res.filter(function (x) { return x.ok && x.intentos <= 2; }).length + ' / ' + res.length + '</div></section>' +
          '<ul class="pm-legend" style="margin:18px 0">' + Object.keys(resumen).map(function (id) { return '<li>' + tx(capPorId(id).titulo) + ': <span class="pm-nivel n-' + resumen[id] + '">' + tx(NIVEL_TXT[resumen[id]]) + '</span></li>'; }).join('') + '</ul>' +
          '<div class="pm-row"><button type="button" class="pm-btn" data-otra>' + tx('Otro repaso') + '</button><button type="button" class="pm-btn sec" data-ruta>' + tx('Ruta') + '</button></div>';
        cc.querySelector('[data-otra]').addEventListener('click', function () { irA(repaso); });
        cc.querySelector('[data-ruta]').addEventListener('click', function () { irA(portada); });
      });
    });
  }

  /* ---------------- barra lateral ---------------- */
  function actualizarLateral() {
    var side = document.getElementById('pmSide');
    if (!side) return;
    var dominados = CAPS.filter(function (k) { return NIVELES.indexOf(cap(k.id).nivel) >= 3; }).length;
    var dict = Object.keys(S.dict);
    var PH = window.PrincipiaHistoria;
    side.innerHTML =
      (PH ? '<section class="pm-side-block"><button type="button" class="pm-historia-btn pm-nav-item" data-historia>' + tx('Historia de los números') + '<small>' + PH.completas() + '/' + PH.total + '</small></button></section>' : '') +
      '<section class="pm-side-block"><h2 class="pm-side-title">' + tx('Tu avance') + '</h2><div class="pm-stats">' +
      '<div class="pm-stat"><b>' + S.xp + '</b><span>' + tx('puntos') + '</span></div>' +
      '<div class="pm-stat"><b>' + (S.racha.dias || 0) + '</b><span>' + (S.racha.dias === 1 ? tx('día seguido') : tx('días seguidos')) + '</span></div>' +
      '<div class="pm-stat"><b>' + dominados + '/' + CAPS.length + '</b><span>' + tx('capítulos competentes') + '</span></div>' +
      (capsZdp()[0] ? '<div class="pm-stat" style="grid-column:1/-1"><b style="font-size:16px">' + tx(capsZdp()[0].titulo) + '</b><span>' + (S.diag ? tx('tu zona de desarrollo próximo') : tx('tu zona de desarrollo próximo (haz el diagnóstico para ajustarla)')) + '</span></div>' : '') +
      '<div class="pm-stat"><b>' + dict.length + '</b><span>' + tx('palabras en tu diccionario') + '</span></div></div>' +
      '<p class="pm-muted" style="font-size:12px;margin:8px 0 0">' + tx('La racha mide constancia, no talento. Un día sin practicar no borra lo aprendido.') + '</p></section>' +
      '<section class="pm-side-block"><h2 class="pm-side-title">' + tx('Cómo se ve') + '</h2><div class="pm-tools">' +
      '<button type="button" class="pm-tool" data-esc="-1" aria-label="' + esc(tx('Achicar letra')) + '">A−</button>' +
      '<button type="button" class="pm-tool" data-esc="1" aria-label="' + esc(tx('Agrandar letra')) + '">A+</button>' +
      '<button type="button" class="pm-tool" data-gram aria-pressed="' + (S.prefs.gramatica ? 'true' : 'false') + '">' + tx('Colores de gramática') + '</button></div></section>' +
      '<section class="pm-side-block"><h2 class="pm-side-title">' + tx('Gramática de una fórmula') + '</h2><ul class="pm-legend">' +
      '<li><i class="l-var">x, t, r</i> · ' + tx('sustantivos: las cantidades') + '</li>' +
      '<li><i class="l-op">+ − ·</i> · ' + tx('verbos: lo que se hace con ellas') + '</li>' +
      '<li><i class="l-rel">= &lt;</i> · ' + tx('«es»: la relación entre ambos lados') + '</li>' +
      '<li><i class="l-big">lim ∫ Σ</i> · ' + tx('instrucciones de largo alcance') + '</li></ul></section>' +
      '<section class="pm-side-block"><h2 class="pm-side-title">' + tx('Tu diccionario') + '</h2>' +
      (dict.length ? '<ul class="pm-dict' + (S.prefs.gramatica ? ' pm-gramatica' : '') + '">' + dict.map(function (t) { return '<li><span class="pm-dict-sym">' + T(t) + '</span><span>' + tx(S.dict[t]) + '</span></li>'; }).join('') + '</ul>'
        : '<p class="pm-dict-empty">' + tx('Cada capítulo te regala palabras nuevas de este idioma. Aparecerán aquí.') + '</p>') + '</section>';
    var bh = side.querySelector('[data-historia]');
    if (bh) bh.addEventListener('click', function () { irA(PH.abrir); });
    side.querySelectorAll('[data-esc]').forEach(function (b) {
      b.addEventListener('click', function () {
        var e = Math.round((S.prefs.escala + 0.1 * +b.getAttribute('data-esc')) * 10) / 10;
        S.prefs.escala = Math.max(0.8, Math.min(1.6, e)); aplicarPrefs(); guardar(); redibujarTodo();
      });
    });
    side.querySelector('[data-gram]').addEventListener('click', function () {
      S.prefs.gramatica = !S.prefs.gramatica; aplicarPrefs(); guardar(); actualizarLateral();
    });
  }
  function aplicarPrefs() {
    document.body.style.setProperty('--pm-escala', S.prefs.escala);
    document.querySelectorAll('.pm').forEach(function (n) { n.classList.toggle('pm-gramatica', !!S.prefs.gramatica); });
  }

  /* Al cambiar de idioma (o al terminar de cargar el catálogo) se vuelve a pintar la vista
     actual. Si hay un ejercicio abierto, solo la barra lateral: el siguiente ya sale en el nuevo idioma. */
  function alCambiarIdioma() {
    if (!app) return;
    if (enCurso || !vistaFn) { actualizarLateral(); return; }
    irA(vistaFn, true);
  }
  document.addEventListener('ld:langchange', alCambiarIdioma);

  function iniciar() {
    app = document.getElementById('pmApp');
    if (!app) return;
    aplicarPrefs();
    if (window.PrincipiaHistoria) window.PrincipiaHistoria.informar();
    irA(location.hash === '#historia' && window.PrincipiaHistoria ? window.PrincipiaHistoria.abrir : portada);
    vaciar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();

  /* Expuesto para pruebas y para la futura integración con Rey Filósofo. */
  window.Principia = {
    version: '1.0.0',
    _gen: GEN, _caps: CAPS, _parseNum: parseNum,
    _kit: { rnd: rnd, pick: pick, shuffle: shuffle, T: T, tx: tx, par: par, gcd: gcd, opcion: opcion, PALABRAS: PALABRAS, esc: esc, fmtTex: fmtTex, fmt: fmt, poly: poly, igual: igual,
      S: S, guardar: guardar, ronda: ronda, irA: irA, capitulo: capitulo, subirNivel: subirNivel, marcarRacha: marcarRacha, CAPS: CAPS, portada: portada, evidencia: evidencia, enviar: enviar, actualizarLateral: actualizarLateral },
    evidencias: function () { return S.evidencias.slice(); },
    estado: function () { return JSON.parse(JSON.stringify(S)); }
  };
})();

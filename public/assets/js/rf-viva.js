/* Rey Filósofo: «Tu mapa vivo». Une en una sola figura lo que la persona hace en cada módulo.
   Cada pétalo es una habilidad y crece con lo que se sabe de ella; cada insignia es una pieza de ese pétalo.
   Aquí no se calcula nada: la hipótesis y sus cambios vienen del servidor (zona.js, cambios.js) y las piezas de insignias.js. */
(function () {
  'use strict';
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  // Qué módulos alimentan cada pétalo, y qué aprende de ahí la hipótesis.
  var RAMAS = [
    { id: 'examinar', corto: 'Examinar', modulos: [], ensena: 'Crece cuando juegas: muestra si miras debajo de lo que te dicen.' },
    { id: 'estructurar', corto: 'Armar', modulos: [], ensena: 'Crece cuando juegas: muestra si ves para qué sirve cada parte.' },
    { id: 'causas', corto: 'Causas', modulos: ['clio', 'cefiro'], ensena: 'Crece cuando juegas e investigas: muestra si encuentras la causa y si buscas lo que va en contra de tu idea.' },
    { id: 'perspectiva', corto: 'El otro', modulos: ['agora'], ensena: 'Crece cuando juegas y cuando conversas en Ágora: muestra si entiendes a quien piensa distinto.' },
    { id: 'leer', corto: 'Leer', modulos: ['academia', 'conversar'], ensena: 'Crece cuando explicas una idea con tus palabras: muestra con cuánta ayuda la comprendes.' },
    { id: 'comparar', corto: 'Comparar', modulos: ['parecido'], ensena: 'Crece cuando comparas: muestra si llegas a lo que conecta dos cosas.' },
    { id: 'matematica', corto: 'Números', modulos: ['principia'], ensena: 'Crece con cada ejercicio: muestra qué resuelves y qué viene después.' },
    { id: 'dialogar', corto: 'Dialogar', modulos: ['dialogo', 'sophia', 'logos'], ensena: 'Crece cuando conversas un resultado con el Rey Filósofo: muestra qué haces con lo que te entrega una IA.' }
  ];
  // Insignias que ya no se pueden ganar (eran de los microtests): las ve solo quien las tiene.
  var ANTIGUAS = ['perfil-intuicion', 'conversa-segunda-vuelta'];
  var H2 = function (t) { return '<h2 class="rf-hip-h2">' + t + '</h2>'; };
  var frases = function (t) { return window.ReyFilosofoHipotesis.frases(t); };

  function piezas(rama, d) {
    var I = window.LDInsignias, L = [];
    (d.historias || []).forEach(function (v) {
      if (v.habilidad === rama.id) L.push({ nombre: v.titulo, como: 'Terminar esta historia.', on: v.terminado, van: v.terminado ? 0 : v.hechos, meta: v.total, url: '/pages/viaje.html?viaje=' + encodeURIComponent(v.id) });
    });
    if (I) I.catalogo.forEach(function (m) {
      if (rama.modulos.indexOf(m.id) < 0) return;
      m.insignias.forEach(function (i) {
        var f = d.ganadas[i.id]; if (!f && ANTIGUAS.indexOf(i.id) >= 0) return;
        var a = f ? null : d.avances[i.id] || I.avance(i.id);
        L.push({ nombre: i.nombre, como: i.como, on: !!f, fecha: f, van: a ? a.van : 0, meta: a ? a.meta : 0, url: m.url, modulo: rama.modulos.length > 1 ? m.nombre : '' });
      });
    });
    return L;
  }
  var habilidad = function (rama, d) { return (d.retrato.habilidades || []).filter(function (h) { return h.id === rama.id; })[0] || {}; };
  // 0: sin información · 1: primera señal o en revisión · 2: confirmado.
  function brillo(rama, d, L) {
    var h = habilidad(rama, d);
    return !h.estado ? 0 : h.firmeza === 'sostenida' ? 2 : 1;
  }
  var ESTADO = ['Todavía no tenemos información', 'Primera señal', 'Confirmado con varias evidencias'];

  function figura(d) {
    var n = 0, total = 0, botones = RAMAS.map(function (r, i) {
      var L = piezas(r, d), on = L.filter(function (p) { return p.on; }).length, b = brillo(r, d, L), a = (i * 45 - 90) * Math.PI / 180; n += on; total += L.length;
      return '<button type="button" class="rf-pet rf-pet--' + r.id + ' b' + b + '" data-rf-rama="' + r.id + '" style="left:' + (50 + 36 * Math.cos(a)).toFixed(1) + '%;top:' + (50 + 36 * Math.sin(a)).toFixed(1) + '%;animation-delay:-' + i * 1.1 + 's">' +
        '<b>' + r.corto + '</b><span data-no-i18n>' + on + '/' + L.length + '</span></button>';
    }).join('');
    var tallos = RAMAS.map(function (r, i) { var a = (i * 45 - 90) * Math.PI / 180; return '<line x1="50" y1="50" x2="' + (50 + 35 * Math.cos(a)).toFixed(1) + '" y2="' + (50 + 35 * Math.sin(a)).toFixed(1) + '"/>'; }).join('');
    return H2('Tu mapa vivo') + '<p>Cada pétalo crece con lo que haces. Toca uno.</p>' +
      '<div class="rf-org"><svg viewBox="0 0 100 100" aria-hidden="true">' + tallos + '</svg>' + botones +
      '<button type="button" class="rf-nuc" data-rf-rama="nucleo"><b>Tú</b><span data-no-i18n>' + n + '/' + total + '</span></button></div>' +
      '<ul class="rf-org-l"><li class="b0">Sin información</li><li class="b1">Primera señal</li><li class="b2">Confirmado</li></ul>';
  }

  var barra = function (p) { return p.van && p.meta ? '<span class="rf-barra"><i style="width:' + Math.round(100 * Math.min(1, p.van / p.meta)) + '%"></i></span><small data-i18n-partes>Llevas ' + p.van + ' de ' + p.meta + '</small>' : ''; };
  var medalla = function (p, id) { return window.LDInsignias ? LDInsignias.medalla(p.on, id) : ''; };
  // La más avanzada primero; si no hay ninguna empezada, la primera que falta.
  function proxima(L) {
    return L.filter(function (p) { return !p.on; }).sort(function (a, b) { return (b.meta ? b.van / b.meta : 0) - (a.meta ? a.van / a.meta : 0); })[0];
  }

  function rama(id, d) {
    var r = RAMAS.filter(function (x) { return x.id === id; })[0], h = habilidad(r, d), L = piezas(r, d), s = proxima(L), b = brillo(r, d, L), P = [];
    P.push(H2(esc(h.nombre || r.nombre)) + ('<p class="rf-est b' + b + ' rf-pet--' + r.id + '">' + (h.firmeza === 'en_revision' ? 'En revisión: lo nuevo no coincide' : ESTADO[b]) + '</p>') + '<p data-i18n-partes>' + frases(r.ensena) + '</p>' +
      (s ? '<div class="rf-prox" data-i18n-partes><p class="rf-step-label">Tu próxima pieza</p><div class="rf-prox-c">' + medalla(s, r.id) + '<div><strong>' + esc(s.nombre) + '</strong><p>' + esc(s.como) + '</p>' + barra(s) + '</div></div>' +
        '<a class="rf2-btn rf2-btn--primary" href="' + esc(s.url) + '">Ir por ella</a></div>' : '<p class="rf-pan-g">Tienes todas las piezas de este pétalo.</p>' + (L.length === 1 ? '<div class="rf-prox-c">' + medalla(L[0], r.id) + '<strong>' + esc(L[0].nombre) + '</strong></div>' : '')));
    for (var i = 0; L.length > 1 && i < L.length; i += 6) P.push(H2('Sus piezas') + '<ul class="rf-pzs" data-i18n-partes>' + L.slice(i, i + 6).map(function (p, k) {
      return '<li><button type="button" data-rf-pieza="' + (i + k) + '"' + (p.on ? ' class="is-on"' : '') + '>' + medalla(p, r.id) + '<span>' + esc(p.nombre) + '</span></button></li>';
    }).join('') + '</ul><div class="rf-pz-d" role="status" data-i18n-partes><p>Toca una pieza para ver cómo se gana.</p></div>');
    return { pantallas: P, piezas: L };
  }

  var fecha = function (f) { return esc(String(f).slice(0, 10).split('-').reverse().join('-')); };
  function cambios(d) {
    var L = d.cambios || [];
    return H2('Cómo ha ido cambiando') + (L.length ? '<ol class="rf-cam" data-i18n-partes>' + L.map(function (c) {
      return '<li class="rf-pet--' + esc(c.id) + '"><small data-no-i18n>' + fecha(c.fecha) + '</small><strong>' + esc(c.nombre) + '</strong><span class="rf-cam-q">' +
        (c.tipo === 'nueva' ? 'Primera información:' : c.tipo === 'cambia' ? 'Ahora:' : c.tipo === 'confirma' ? 'Se confirmó:' : 'En revisión, porque lo nuevo no coincide:') + '</span> <span class="rf-cam-a">' + esc(c.a) + '</span></li>';
    }).join('') + '</ol><p class="rf-hip-small">Con cada cosa que haces se vuelve a calcular. Por eso puede cambiar.</p>'
      : '<p class="rf-pan-g">Todavía no hay cambios que mostrar. Aparecen cuando juegas, lees, comparas o resuelves.</p>');
  }

  // Abre un pétalo (o el centro) en el lugar de la figura, con un botón para volver.
  function abrir(raiz, id, d, volver) {
    var x = id === 'nucleo' ? { pantallas: [cambios(d)], piezas: [] } : rama(id, d);
    raiz.innerHTML = '<button type="button" class="rf-volver" data-rf-viva data-i18n-partes>← <span>Tu mapa vivo</span></button><div></div>';
    RFPantallas.olvidar('rama'); RFPantallas.montar(raiz.lastChild, x.pantallas, 'rama');
    raiz.querySelector('[data-rf-viva]').onclick = volver;
    raiz.lastChild.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-rf-pieza]'); if (!b) return;
      var p = x.piezas[+b.dataset.rfPieza];
      raiz.querySelectorAll('[data-rf-pieza]').forEach(function (q) { q.setAttribute('aria-pressed', q === b); });
      raiz.querySelector('.rf-pz-d').innerHTML = '<p><strong>' + esc(p.nombre) + '</strong><span>' + esc(p.como) + '</span>' + (p.on && p.fecha ? '<small>Lograda el ' + fecha(p.fecha) + '</small>' : barra(p)) + '</p>';
    });
  }
  window.RFViva = { figura: figura, abrir: abrir, cambios: cambios };
})();

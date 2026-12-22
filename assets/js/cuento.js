/* LogoDemocracy · Academia · Leer con tus hijos: lector de cuentos ilustrados
 * Los cuentos son de StoryWeaver (Pratham Books), con licencia CC BY 4.0.
 * Portada → páginas (dibujo grande + texto grande para leer en voz alta) → final con
 * preguntas para conversar con el niño y los créditos completos.
 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var stage = $('ctStage');
  var cuento = null, i = 0, total = 0, inicio = 0, enviado = false;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function en() { return cuento && cuento.lengua === 'en'; }
  function T(es, ing) { return en() ? ing : es; }

  var CONSEJOS = [
    ['Antes de dar vuelta la página, pregúntale: ¿qué crees que va a pasar?', 'Before turning the page, ask: what do you think will happen?'],
    ['Señala el dibujo y pregúntale qué ve.', 'Point at the picture and ask what they see.'],
    ['Lee despacio y cambia la voz para cada personaje.', 'Read slowly and use a different voice for each character.'],
    ['Pregúntale cómo se siente el personaje.', 'Ask how the character feels.']
  ];

  function creditos() {
    var c = cuento, p = [];
    if (c.autores.length) p.push(T('Texto: ', 'Text: ') + c.autores.join(', '));
    if (c.ilustradores.length) p.push(T('Ilustración: ', 'Illustration: ') + c.ilustradores.join(', '));
    if (c.traductores && c.traductores.length) p.push(T('Traducción: ', 'Translation: ') + c.traductores.join(', '));
    if (c.historiaOriginal && c.historiaOriginal.length && c.historiaOriginal.join() !== c.autores.join()) p.push(T('Historia original: ', 'Original story: ') + c.historiaOriginal.join(', '));
    if (c.editorial) p.push(T('Editorial: ', 'Publisher: ') + c.editorial);
    return p;
  }

  function portada() {
    return '<section class="ct-page ct-cover">' +
      (cuento.portada ? '<img class="ct-img" src="' + esc(cuento.portada) + '" alt="">' : '') +
      '<h1 class="ct-h" data-no-i18n>' + esc(cuento.titulo) + '</h1>' +
      '<p class="ct-credits" data-no-i18n>' + esc(creditos().join(' · ')) + '</p>' +
      '<p class="ct-tip">' + esc(T('Siéntense juntos, con el teléfono o la pantalla donde los dos vean bien los dibujos. Tú lees en voz alta; tu hijo mira, señala y pregunta.',
        'Sit together where you can both see the pictures. You read aloud; your child looks, points and asks.')) + '</p>' +
      '<button type="button" class="ct-btn ct-start" data-ir="1">' + esc(T('Empezar a leer', 'Start reading')) + '</button>' +
    '</section>';
  }

  function pagina(n) {
    var p = cuento.paginas[n - 1];
    var consejo = n % 3 === 0 ? CONSEJOS[(n / 3 - 1) % CONSEJOS.length] : null;
    return '<section class="ct-page">' +
      (p.img ? '<img class="ct-img" src="' + esc(p.img) + '" alt="" loading="eager">' : '') +
      (p.texto ? '<p class="ct-text" data-no-i18n lang="' + esc(cuento.lengua) + '">' + esc(p.texto).replace(/\n/g, '<br>') + '</p>' : '') +
      (consejo ? '<p class="ct-tip ct-tip--mini">' + esc(en() ? consejo[1] : consejo[0]) + '</p>' : '') +
    '</section>';
  }

  function final() {
    return '<section class="ct-page ct-end">' +
      '<p class="ct-fin" data-no-i18n>' + esc(T('Fin', 'The end')) + '</p>' +
      '<div class="ct-talk"><strong>' + esc(T('Ahora conversen un poco', 'Now talk about it')) + '</strong><ul>' +
        '<li>' + esc(T('¿Qué fue lo que más te gustó?', 'What did you like the most?')) + '</li>' +
        '<li>' + esc(T('¿Qué crees que pasó después?', 'What do you think happened next?')) + '</li>' +
        '<li>' + esc(T('¿Te ha pasado algo parecido?', 'Has something like this ever happened to you?')) + '</li>' +
      '</ul></div>' +
      '<p class="ct-credits" data-no-i18n>«' + esc(cuento.titulo) + '». ' + esc(creditos().join(' · ')) + '.</p>' +
      '<p class="ct-credits">' + esc(T('Cuento de StoryWeaver (Pratham Books), con licencia ', 'Story from StoryWeaver (Pratham Books), licensed ')) +
        '<a href="https://creativecommons.org/licenses/by/4.0/' + (en() ? '' : 'deed.es') + '" target="_blank" rel="noopener">CC BY 4.0</a>. ' +
        '<a href="' + esc(cuento.fuente) + '" target="_blank" rel="noopener">' + esc(T('Ver el original', 'See the original')) + '</a>.</p>' +
      '<div class="ct-acc"><button type="button" class="ct-btn ct-btn--sec" data-ir="0">' + esc(T('Leerlo otra vez', 'Read it again')) + '</button>' +
      '<a class="ct-btn" href="/pages/archive-template.html#espacio=ninos">' + esc(T('Elegir otro cuento', 'Choose another story')) + '</a></div>' +
    '</section>';
  }

  function mostrar(n) {
    i = Math.max(0, Math.min(total + 1, n));
    stage.innerHTML = i === 0 ? portada() : (i <= total ? pagina(i) : final());
    stage.scrollTop = 0;
    $('ctPrev').disabled = i === 0;
    $('ctNext').hidden = i > total;
    $('ctNext').textContent = i === 0 ? T('Empezar ›', 'Start ›') : (i === total ? T('Terminar ›', 'Finish ›') : T('Seguir ›', 'Next ›'));
    $('ctPrev').textContent = T('‹ Atrás', '‹ Back');
    $('ctCuenta').textContent = i > 0 && i <= total ? i + ' / ' + total : '';
    $('ctPuntos').innerHTML = total <= 24 ? Array.apply(null, Array(total)).map(function (_, k) { return '<span class="' + (k + 1 === i ? 'on' : (k + 1 < i ? 'leido' : '')) + '"></span>'; }).join('') : '';
    // precarga del dibujo siguiente
    var sig = cuento.paginas[i];
    if (sig && sig.img) { var im = new Image(); im.src = sig.img; }
    if (i === 1 && !inicio) inicio = Date.now();
    if (i > total && !enviado) {
      enviado = true;
      if (window.LDLectura) window.LDLectura.registrar({
        tipo: 'sesion', fuente: 'storyweaver', obraId: String(cuento.id), titulo: cuento.titulo,
        minutos: inicio ? Math.round((Date.now() - inicio) / 60000) : 0
      });
    }
  }

  function error(msg) {
    stage.innerHTML = '<div class="ct-state"><p>' + esc(msg) + '</p><a class="ct-btn" href="/pages/archive-template.html#espacio=ninos">Volver a Leer con tus hijos</a></div>';
  }

  var qs = new URLSearchParams(location.search);
  var id = parseInt(qs.get('id'), 10);
  var sw = qs.get('sw');
  // Cuento abierto con el lector oficial de StoryWeaver para insertar en otros sitios.
  if (!id && sw && /^[a-z0-9-]+$/i.test(sw)) {
    var tit = qs.get('t') || 'Cuento';
    var lng = qs.get('l') === 'en' ? 'en' : 'es';
    var sid = (sw.match(/^\d+/) || [sw])[0];
    var t0 = Date.now(), listo = false;
    document.title = tit + ' — LogoDemocracy';
    $('ctTitulo').textContent = tit;
    document.body.classList.add('ct-embed');
    stage.innerHTML = '<iframe class="ct-frame" src="https://storyweaver.org.in/' + lng + '/stories/embed/reader/' + encodeURIComponent(sw) + '" title="' + esc(tit) + '" allow="fullscreen; autoplay" allowfullscreen></iframe>';
    $('ctPrev').hidden = true;
    $('ctPuntos').innerHTML = '<span class="ct-embed-note">' + (lng === 'en' ? 'Story from StoryWeaver (Pratham Books) · CC BY 4.0' : 'Cuento de StoryWeaver (Pratham Books) · CC BY 4.0') + '</span>';
    $('ctNext').textContent = lng === 'en' ? 'We finished ✓' : 'Terminamos ✓';
    $('ctNext').onclick = function () {
      if (!listo && window.LDLectura) { listo = true; window.LDLectura.registrar({ tipo: 'sesion', fuente: 'storyweaver', obraId: sid, titulo: tit, minutos: Math.round((Date.now() - t0) / 60000) }); }
      location.href = '/pages/archive-template.html#espacio=ninos';
    };
    return;
  }
  if (!id) { error('No se indicó qué cuento abrir.'); return; }
  if (window.LDEspera && $('ctEstado')) $('ctEstado').innerHTML = LDEspera.html('leer', 'Abriendo el cuento…');
  fetch('/datos/cuentos/' + id + '.json').then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).then(function (c) {
    cuento = c; total = c.paginas.length;
    document.title = c.titulo + ' — LogoDemocracy';
    document.documentElement.lang = c.lengua || 'es';
    $('ctTitulo').textContent = c.titulo;
    mostrar(0);
  }).catch(function () { error('No encontramos ese cuento.'); });

  $('ctPrev').onclick = function () { mostrar(i - 1); };
  $('ctNext').onclick = function () { mostrar(i + 1); };
  stage.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ir]');
    if (!b) return;
    if (b.getAttribute('data-ir') === '0') { enviado = false; inicio = 0; }
    mostrar(parseInt(b.getAttribute('data-ir'), 10));
  });
  document.addEventListener('keydown', function (e) {
    if (!cuento) return;
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); if (i <= total) mostrar(i + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); mostrar(i - 1); }
  });
  var x0 = null;
  stage.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) mostrar(i + (dx < 0 ? 1 : -1));
  });
})();

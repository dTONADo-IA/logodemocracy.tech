/* Publica tu libro · La persona elige su archivo, ve cómo quedó, completa los datos y publica.
   El archivo se lee en su equipo: al servidor solo llegan el texto, la portada y los datos. No se guarda nada en el navegador. */
(function () {
  'use strict';
  var caja = document.getElementById('autores'), partes = null, portada = '', datos = null;
  var token = (function () { try { return localStorage.getItem('platform_token'); } catch (e) { return null; } })();
  var GENEROS = [['novela', 'Novela'], ['cuento', 'Cuentos'], ['poesia', 'Poesía'], ['ensayo', 'Ensayo o no ficción'], ['cronica', 'Crónica, memoria o biografía'], ['teatro', 'Teatro'], ['infantil', 'Infantil'], ['otro', 'Otro']];
  var LENGUAS = [['es', 'Español'], ['en', 'English'], ['fr', 'Français'], ['pt', 'Português'], ['it', 'Italiano'], ['de', 'Deutsch']];
  var MOTIVOS = [['autoria', 'La obra es mía o de otra persona'], ['menores', 'Sexualiza a menores de edad'], ['delito', 'Enseña o promueve un delito'], ['odio', 'Promueve odio o violencia'], ['porno', 'Es pornografía'], ['publicidad', 'Es publicidad o propaganda electoral'], ['datos', 'Publica mis datos privados'], ['otro', 'Otro motivo']];
  var $ = function (id) { return document.getElementById(id); };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function num(n) { return Number(n || 0).toLocaleString('es-CL'); }
  function pedir(ruta, metodo, cuerpo) {
    var h = { 'Content-Type': 'application/json' }; if (token) h.Authorization = 'Bearer ' + token;
    return fetch('/api/autores' + ruta, { method: metodo || 'GET', headers: h, body: cuerpo ? JSON.stringify(cuerpo) : undefined }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw Object.assign(new Error(j.error || (r.status === 413 ? 'El libro es demasiado largo para subirlo de una vez. Divídelo en tomos.' : r.status === 504 ? 'La revisión tardó demasiado. Mira «Mis libros»: desde ahí puedes pedirla de nuevo.' : 'No se pudo completar. Intenta de nuevo.')), { codigo: r.status });
        return j;
      });
    });
  }
  function opciones(l, v) { return l.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === v ? ' selected' : '') + '>' + x[1] + '</option>'; }).join(''); }

  /* ── Denunciar ── */
  function denuncia(id) {
    document.title = 'Denunciar un libro — LogoDemocracy';
    caja.innerHTML = '<h1>Denunciar un libro</h1><p id="auCual">Cuéntanos qué pasa. No hace falta tener una cuenta.</p><form id="auDen">' +
      '<div class="au-campo"><label for="auMot">Motivo</label><select id="auMot" required><option value="">Elige uno</option>' + opciones(MOTIVOS) + '</select></div>' +
      '<div class="au-campo"><label for="auTxt">¿Dónde está y qué dice? (opcional)</label><textarea id="auTxt" rows="4" maxlength="800"></textarea></div>' +
      '<div class="au-campo"><label for="auCon">Tu correo <span id="auConN">(opcional)</span></label><input id="auCon" type="email" maxlength="120" autocomplete="email"><p class="ct-ayuda">Solo lo ve el equipo, para responderte.</p></div>' +
      '<button class="ct-btn">Enviar denuncia</button><p class="au-msg" id="auMsg" role="status"></p></form>';
    fetch('/api/autores/libros/' + encodeURIComponent(id.replace(/^au-/, ''))).then(function (r) { return r.json(); }).then(function (j) { if (j.ok) $('auCual').textContent = '«' + j.meta.title + '», de ' + j.meta.authors[0] + '. No hace falta tener una cuenta.'; }).catch(function () {});
    $('auMot').onchange = function () { var a = this.value === 'autoria'; $('auCon').required = a; $('auConN').textContent = a ? '(necesario para reclamar la autoría)' : '(opcional)'; };
    $('auDen').onsubmit = function (e) {
      e.preventDefault(); var b = this.querySelector('button'); b.disabled = true; $('auMsg').textContent = 'Enviando…';
      pedir('/denuncias', 'POST', { libro: id, motivo: $('auMot').value, texto: $('auTxt').value, contacto: $('auCon').value }).then(function (j) {
        caja.innerHTML = '<h1>Gracias por avisar</h1><p>' + (j.oculta ? 'Ocultamos el libro mientras una persona del equipo lo revisa.' : 'Una persona del equipo lo va a revisar.') + '</p><p><a class="ct-btn" href="/pages/archive-template.html#espacio=independientes">Volver a los libros independientes</a></p>';
      }).catch(function (x) { b.disabled = false; $('auMsg').textContent = x.message; });
    };
  }

  /* ── Publicar ── */
  var REGLAS = '<h2>Qué se publica y qué no</h2><p>Novelas, cuentos, poesía, ensayos, memorias, teatro: cualquier libro tuyo, con las ideas que sean. Un ensayo político con postura es bienvenido.</p>' +
    '<p>No publicamos:</p><ul class="au-l"><li>Obras de otra persona.</li><li>Publicidad o propaganda electoral.</li><li>Pornografía, y en ningún caso contenido sexual con menores de edad.</li><li>Textos que enseñen o promuevan delitos, odio o daño a uno mismo. Contarlos en una historia sí se puede.</li><li>Datos privados de otras personas.</li></ul>' +
    '<h2>Cómo se revisa</h2><p>Un programa recorre el libro completo y una inteligencia artificial lee algunos trozos y mira la portada. Si todo está bien, se publica en minutos. Si hay dudas, decide una persona. Esos trozos se envían al servicio de IA que usamos (Groq).</p>' +
    '<h2>Tus derechos</h2><p>El libro sigue siendo tuyo. Solo nos autorizas a mostrarlo gratis en LogoDemocracy, y puedes retirarlo cuando quieras. Se lee aquí mismo; no se descarga el archivo.</p>';
  function inicio() {
    caja.innerHTML = '<h1>Publica tu libro</h1><p>Compártelo gratis en los Libros independientes de la Academia, abiertos a todo el mundo. Se lee bien en el teléfono y, si quieres, cada persona puede conversarlo con el Rey Filósofo.</p>' +
      (token ? '<div id="auMios"></div><div id="auForm"></div>' : '<p><a class="ct-btn" href="/pages/rey-filosofo.html#usuario">Entrar o crear mi cuenta</a></p><p class="ct-ayuda">Necesitas una cuenta gratuita. Después vuelve a esta página.</p>') + REGLAS;
    if (token) { formulario(); cargar(); }
  }
  var ESTADOS = { publicado: 'Publicado', espera: 'En espera', rechazado: 'No se publicó', oculto: 'Oculto mientras se revisa', revisando: 'En revisión' };
  function cargar() {
    return pedir('/mios').then(function (j) { datos = j; pintarMios(); }).catch(function (e) {
      if (e.codigo === 401) { token = null; inicio(); return; }
      $('auMios').innerHTML = '<p>' + esc(e.message) + '</p>';
    });
  }
  function pintarMios() {
    var l = datos.libros;
    if (datos.menor) $('auForm').innerHTML = '<p>Por ahora solo pueden publicar personas mayores de 18 años.</p>';
    $('auMios').innerHTML = (datos.correo ? '' : '<h2>Confirma tu correo</h2><p>Puedes subir tu libro ahora. Se publicará solo cuando confirmes tu correo o cuando una persona del equipo lo apruebe.</p><p><button type="button" class="ct-btn au-2" id="auCorreo">Enviarme el enlace</button></p><p class="au-msg" id="auCorreoM" role="status"></p>') +
      (l.length ? '<h2>Mis libros</h2><ul class="au-mios">' + l.map(function (x) {
        return '<li data-id="' + esc(x.id.slice(3)) + '"><b>' + esc(x.titulo) + '</b> <span class="ct-ayuda">' + esc(x.autor) + ', ' + num(x.palabras) + ' palabras</span><p class="au-estado">' + ESTADOS[x.estado] + '</p>' +
          (x.texto ? '<p>' + esc(x.texto) + '</p>' : x.estado === 'espera' ? '<p>Lo va a revisar una persona del equipo.</p>' : '') + (x.nota ? '<p class="au-cita">' + esc(x.nota) + '</p>' : '') +
          (x.portada === 'espera' ? '<p class="ct-ayuda">Tu portada está en revisión. Mientras tanto mostramos una nuestra.</p>' : x.portada === 'rechazada' ? '<p class="ct-ayuda">Tu portada no cumple las reglas. Mostramos una nuestra.</p>' : '') +
          '<div class="au-acc">' + (x.estado !== 'rechazado' ? '<a class="ct-btn" href="/pages/lector-libros.html?libro=' + esc(x.id) + '">' + (x.estado === 'publicado' ? 'Abrir' : 'Ver cómo quedó') + '</a>' : '') +
          (x.puedeRepetir ? '<button type="button" class="ct-btn" data-a="revisar">Revisar de nuevo</button>' : '') + (x.puedeApelar ? '<button type="button" class="ct-btn" data-a="apelar">Pedir que lo vea una persona</button>' : '') +
          '<button type="button" class="ct-btn au-2" data-a="retirar">Retirar</button></div></li>';
      }).join('') + '</ul>' : '');
    var c = $('auCorreo'); if (c) c.onclick = function () {
      c.disabled = true; $('auCorreoM').textContent = 'Enviando…';
      fetch('/auth/resend-verification', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token } }).then(function (r) { if (!r.ok) throw 0; $('auCorreoM').textContent = 'Listo. Revisa tu correo, también en spam. El enlace vale por 48 horas.'; })
        .catch(function () { $('auCorreoM').textContent = 'Por ahora no podemos enviar el enlace. Sube tu libro igual: lo aprobará una persona del equipo.'; });
    };
  }
  caja.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return;
    var a = b.getAttribute('data-a'), li = b.closest('li'), id = li.getAttribute('data-id');
    if (a === 'retirar' && !confirm('¿Retirar este libro? Se borrará su texto y dejará de verse. No se puede deshacer.')) return;
    b.disabled = true; if (a === 'revisar') b.textContent = 'Revisando…';
    pedir('/mios/' + id + (a === 'retirar' ? '' : '/' + a), a === 'retirar' ? 'DELETE' : 'POST').then(cargar).catch(function (x) { alert(x.message); cargar(); });
  });
  function formulario() {
    partes = null; portada = '';
    $('auForm').innerHTML = '<form id="auF"><h2>1. Elige tu libro</h2><div class="au-campo"><label for="auArch">Archivo</label><input type="file" id="auArch" accept=".pdf,.docx,.epub,.txt" aria-describedby="auArchA">' +
      '<p class="ct-ayuda" id="auArchA">PDF, Word (.docx), EPUB o texto, de hasta 40 MB. Word y EPUB suelen quedar mejor. Las imágenes del interior no se incluyen.</p></div><div id="auLee" aria-live="polite"></div>' +
      '<div id="auResto" hidden><h2>2. Mira cómo quedó</h2><p id="auRes"></p><div class="au-vista" id="auVista" tabindex="0" aria-label="Vista previa del libro"></div>' +
      '<p class="ct-ayuda">Si falta texto o los capítulos están mezclados, prueba con otro formato.</p>' +
      '<h2>3. Cuéntanos de tu libro</h2><div class="au-campo"><label for="auTit">Título</label><input id="auTit" maxlength="160" required></div>' +
      '<div class="au-campo"><label for="auAut">Nombre con que firmas</label><input id="auAut" maxlength="100" required><p class="ct-ayuda">Puede ser un seudónimo. Es lo único tuyo que se muestra.</p></div>' +
      '<div class="au-campo"><label for="auRese">¿De qué trata?</label><textarea id="auRese" rows="5" minlength="40" maxlength="900" required></textarea></div>' +
      '<div class="au-par"><div class="au-campo"><label for="auGen">Género</label><select id="auGen">' + opciones(GENEROS, 'novela') + '</select></div><div class="au-campo"><label for="auLen">Idioma del libro</label><select id="auLen">' + opciones(LENGUAS, 'es') + '</select></div></div>' +
      '<div class="au-campo"><label for="auPor">Portada (opcional)</label><input type="file" id="auPor" accept="image/jpeg,image/png,image/webp"><p class="ct-ayuda">Mejor vertical. Sin portada, hacemos una con el título y tu nombre.</p><div id="auPorV"></div></div>' +
      '<label class="au-check"><input type="checkbox" id="auTutor" checked><span>Permito que el Rey Filósofo, el tutor con IA, converse sobre mi libro con quien lo lee. Para responder, recibe la parte que esa persona tiene abierta.</span></label>' +
      '<label class="au-check"><input type="checkbox" id="auFuerte"><span>Mi libro trata temas fuertes (violencia, sexo, suicidio). Se avisará antes de leer.</span></label>' +
      '<h2>4. Publica</h2><label class="au-check"><input type="checkbox" id="auMio" required><span>Soy autor o autora de esta obra, o tengo todos los derechos para publicarla.</span></label>' +
      '<label class="au-check"><input type="checkbox" id="auMay" required><span>Tengo 18 años o más.</span></label>' +
      '<label class="au-check"><input type="checkbox" id="auOk" required><span>Autorizo a LogoDemocracy a mostrar la obra gratis, sin exclusividad, hasta que yo la retire. Conservo todos mis derechos y acepto las reglas de esta página.</span></label>' +
      '<button class="ct-btn" id="auPub">Publicar mi libro</button><div id="auMsg" class="au-msg" role="status"></div></div></form>';
    $('auArch').onchange = function () { if (this.files[0]) abrir(this.files[0]); };
    $('auPor').onchange = function () {
      portada = ''; $('auPorV').innerHTML = ''; if (!this.files[0]) return;
      LDLeerLibro.portada(this.files[0]).then(function (d) { portada = d; $('auPorV').innerHTML = '<img class="au-portada" alt="Tu portada" src="' + d + '">'; }).catch(function (e) { $('auPor').value = ''; $('auPorV').textContent = e.message; });
    };
    $('auF').onsubmit = enviar;
  }
  function abrir(f) {
    $('auResto').hidden = true; partes = null;
    $('auLee').innerHTML = '<p role="status" id="auAv">Leyendo tu libro…</p>';
    LDLeerLibro.leer(f, function (k, n) { if (k % 10 === 0 || k === n) $('auAv').textContent = 'Leyendo la página ' + k + ' de ' + n + '…'; }).then(function (p) {
      if (!p.length) throw Object.assign(new Error('No encontramos texto en ese archivo.'), { propio: true });
      partes = p; var pal = p.map(function (s) { return (s.p.join(' ').match(/\S+/g) || []).length; }), t = pal.reduce(function (a, b) { return a + b; }, 0);
      $('auLee').innerHTML = ''; $('auRes').textContent = num(t) + ' palabras en ' + num(p.length) + (p.length === 1 ? ' parte' : ' partes') + '. Abre algunas y comprueba que se lean bien.';
      $('auVista').innerHTML = p.slice(0, 120).map(function (s, i) { return '<details' + (i ? '' : ' open') + '><summary>' + esc(s.t) + ' <small>' + num(pal[i]) + ' palabras</small></summary>' + s.p.slice(0, 6).map(function (x) { return '<p>' + esc(x.slice(0, 900)) + '</p>'; }).join('') + (s.p.length > 6 ? '<p class="ct-ayuda">…</p>' : '') + '</details>'; }).join('');
      if (!$('auTit').value) $('auTit').value = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 160);
      $('auResto').hidden = false;
    }).catch(function (e) { $('auArch').value = ''; $('auLee').innerHTML = '<p class="au-msg">' + esc(e.propio ? e.message : 'No se pudo leer ese archivo. Prueba con otro formato.') + '</p>'; });
  }
  function enviar(e) {
    e.preventDefault(); if (!partes) return;
    var b = $('auPub'), m = $('auMsg');
    b.disabled = true; m.innerHTML = LDEspera.html('leer', 'Revisando tu libro…', 'Puede tardar cerca de un minuto. No cierres esta página.');
    pedir('/mios', 'POST', { partes: partes, portada: portada, titulo: $('auTit').value, autor: $('auAut').value, resena: $('auRese').value, genero: $('auGen').value, lang: $('auLen').value, tutor: $('auTutor').checked, fuerte: $('auFuerte').checked, esMio: $('auMio').checked, esMayor: $('auMay').checked, autoriza: $('auOk').checked })
      .then(function (j) { formulario(); return cargar().then(function () {
        var t = { publicado: '¡Tu libro ya está publicado!', espera: 'Recibimos tu libro. Queda en espera.', rechazado: 'Tu libro no se publicó.' }[j.libro.estado] || 'Recibimos tu libro.', h = document.createElement('p');
        h.className = 'au-msg'; h.setAttribute('role', 'status'); h.tabIndex = -1; h.textContent = t; $('auMios').prepend(h); h.focus(); h.scrollIntoView({ block: 'center' });
      }); })
      .catch(function (x) { b.disabled = false; m.textContent = x.message; if (x.codigo === 504 || !x.codigo) cargar(); });
  }
  function ruta() { var m = /^#denunciar=(au-[a-f0-9]{24})$/.exec(location.hash); if (m) denuncia(m[1]); else inicio(); }
  window.addEventListener('hashchange', ruta); ruta();
})();

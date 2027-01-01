/* Clío · Mis fuentes (1 de enero de 2027)
   #mis-fuentes   los sitios que agrega la persona, por país; proponerlos para todos; y su clave de búsqueda
   #propuestas    para quien revisa: aprobar o rechazar, con las reglas a la vista
   Las reglas son públicas y las mismas para todos. La prensa se agrega, pero no se propone: cada persona elige la suya. */
(function () {
  'use strict';
  var TIPOS = [['oficial', 'Oficial', 'Gobierno, Congreso, tribunales, estadísticas, archivos públicos.'], ['estudio', 'Universidad o centro de estudios', 'Investiga con método y publica cómo lo hizo.'], ['ong', 'Fundación u organización', 'Estudia un tema y a veces defiende una causa.'], ['prensa', 'Medio de prensa', 'Queda solo en tu lista.']];
  var REGLAS = ['Se sabe quién está detrás: tiene nombre, responsables y forma de contacto.', 'Muestra de dónde saca sus datos.', 'Corrige sus errores, o dice cómo pedir una corrección.', 'Se puede leer sin pagar ni crear una cuenta.', 'Sirve para investigar a cualquier sector, no para atacar a uno solo.'];
  var ESTADO = { pendiente: 'Propuesta, esperando revisión', aprobada: 'Aprobada: ahora es de todos', rechazada: 'No se sumó para todos' };
  window.ClioMias = function (c) {
    var esc = c.esc, root = c.root, D = null, clave = null, pais = '', msg = '', abre = '', TAV = 'https://app.tavily.com/home';
    function tipo(k) { return (TIPOS.filter(function (t) { return t[0] === k; })[0] || TIPOS[0])[1]; }
    function miClave(metodo, cuerpo) { return fetch('/api/mi-clave/tavily', { method: metodo, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.token() }, body: cuerpo ? JSON.stringify(cuerpo) : undefined }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'No se pudo completar. Intenta de nuevo.'); return j; }); }); }
    function sinCuenta() {
      root.innerHTML = '<div class="ca"><a class="ca-back" href="#">← Clío</a><h1>Mis fuentes</h1><p class="ca-lead">Agrega los sitios que usas para investigar, y Clío buscará también ahí. Se guardan en tu cuenta, que es gratis.</p><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" id="mfEntrar">Iniciar sesión</button></div></div>';
      document.getElementById('mfEntrar').addEventListener('click', c.pedirSesion);
    }
    function ver() {
      if (!c.token()) return sinCuenta(); if (!pais) pais = c.pais(); if (D) return pinta();
      c.cargando(); Promise.all([c.api('/fuentes'), miClave('GET').catch(function () { return { disponible: false }; })]).then(function (r) { D = r[0]; clave = r[1]; if (/^#mis-fuentes/.test(location.hash)) pinta(); }).catch(function (e) { c.fallo(e, '#'); });
    }
    function item(f) {
      var p = f.propuesta, puede = f.clase !== 'prensa' && (!p || p.estado === 'rechazada');
      return '<li class="mf-i"><p class="mf-t"><b data-no-i18n>' + esc(f.nombre) + '</b> <small data-no-i18n>' + esc(f.dominio) + '</small></p><p class="mf-s"><span>' + tipo(f.clase) + '</span>' + (f.lee === 'no' ? ' · <span>Clío no pudo abrir su portada. Puede traer poco o nada.</span>' : '') + '</p>' +
        (p ? '<p class="mf-e mf-e--' + p.estado + '"><strong>' + ESTADO[p.estado] + '</strong>' + (p.respuesta ? ' <span data-no-i18n>' + esc(p.respuesta) + '</span>' : '') + '</p>' : '') +
        (abre === f.id ? '<form class="mf-p" data-mf-prop="' + f.id + '"><label for="mfPor">¿Quién está detrás y por qué le sirve a cualquier persona?</label><textarea id="mfPor" rows="3" maxlength="400" required></textarea><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="submit">Enviar la propuesta</button><button class="clio-btn" type="button" data-mf="cerrar">Cancelar</button></div></form>'
          : '<div class="ca-actions">' + (puede ? '<button class="clio-btn" type="button" data-mf="proponer" data-id="' + f.id + '">Proponer para todos</button>' : '') + (p && p.estado === 'aprobada' ? '' : '<button class="clio-btn" type="button" data-mf="quitar" data-id="' + f.id + '">Quitar</button>') + '</div>') + '</li>';
    }
    function cajaClave() {
      if (!clave || !clave.disponible) return '';
      return '<section class="mf-clave"><h1>Tu propia clave de búsqueda</h1>' + (clave.configured ? '<p><span>Está guardada. Termina en</span> <b data-no-i18n>' + esc(clave.lastFour) + '</b>. <span>Tus búsquedas usan tu cuenta de Tavily.</span></p><div class="ca-actions"><button class="clio-btn" type="button" data-mf="borrarclave">Quitar mi clave</button></div>'
        : '<p>Es opcional. Clío busca con un servicio llamado Tavily. Con tu propia clave gratuita no compartes las búsquedas con nadie.</p><ol class="mf-pasos"><li><a href="' + TAV + '" target="_blank" rel="noopener">Crea tu cuenta en Tavily ↗</a>. <span>Es gratis y no pide tarjeta.</span></li><li>Copia la clave que aparece en la primera pantalla. Empieza con tvly-.</li><li>Pégala aquí.</li></ol><form id="mfClave"><label for="mfK">Tu clave de Tavily</label><input class="mf-in" id="mfK" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="tvly-…" data-no-i18n><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="submit">Guardar mi clave</button></div></form><p class="ca-muted">Se guarda cifrada. No se muestra ni se comparte, y puedes quitarla cuando quieras.</p>') + '</section>';
    }
    function formulario(llena) {
      if (llena) return '<p class="ca-muted">Llegaste a 10 en este país. Quita alguna para agregar otra.</p>';
      return '<form id="mfForm" class="mf-f"><label for="mfSitio">Dirección del sitio</label><input class="mf-in" id="mfSitio" inputmode="url" autocapitalize="off" autocomplete="off" maxlength="200" placeholder="www.ejemplo.org" required data-no-i18n><label for="mfNombre">Nombre</label><input class="mf-in" id="mfNombre" maxlength="80" autocomplete="off"><fieldset><legend>¿Qué es?</legend>' + TIPOS.map(function (t, i) { return '<label class="mf-r"><input type="radio" name="mfC" value="' + t[0] + '"' + (i ? '' : ' checked') + '> <span><b>' + t[1] + '</b> <small>' + t[2] + '</small></span></label>'; }).join('') + '</fieldset><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="submit">Agregar</button></div></form>' +
        '<div class="pp-cuida"><p><strong>Aquí van sitios, nunca personas</strong></p><p>Si alguien te cuenta algo en reserva, no escribas su nombre ni sus datos en Clío. Un documento que te dieron se abre en tu equipo desde la investigación a fondo, y no se sube.</p></div>';
    }
    // Tres pantallas cortas: la lista, agregar y la clave.
    function pinta(foco) {
      var l = D.fuentes.filter(function (f) { return f.pais === pais; }), v = (location.hash.split('/')[1] || ''), atras = '<a class="ca-back" href="#mis-fuentes">← Mis fuentes</a>', aviso = '<p class="mf-msg" role="status" id="mfMsg">' + esc(msg) + '</p>';
      var elige = '<div class="cp-pais"><label for="mfPais">País</label><select id="mfPais">' + c.porRegion(pais) + '</select></div>';
      if (v === 'agregar') root.innerHTML = '<div class="ca mf">' + atras + '<h1>Agregar una fuente</h1>' + elige + aviso + formulario(l.length >= D.tope) + '</div>';
      else if (v === 'clave' && clave && clave.disponible) root.innerHTML = '<div class="ca mf">' + atras + cajaClave() + aviso + '</div>';
      else root.innerHTML = '<div class="ca mf"><a class="ca-back" href="#">← Clío</a><h1>Mis fuentes</h1><p class="ca-lead">Agrega los sitios que usas para investigar, y Clío buscará también ahí, en la investigación rápida y en la de a fondo.</p>' + elige + aviso +
        (l.length ? '<ul class="mf-l">' + l.map(item).join('') + '</ul>' : '<p>Todavía no agregas fuentes en este país.</p>') +
        '<div class="ca-actions"><a class="clio-btn clio-btn--primary" href="#mis-fuentes/agregar">Agregar una fuente</a>' + (clave && clave.disponible ? '<a class="clio-btn" href="#mis-fuentes/clave">Tu propia clave de búsqueda</a>' : '') + '</div>' +
        '<details class="cp-det"><summary>Cómo aparecen en tu investigación</summary><p>Cada pieza lleva la marca «fuente agregada por la persona», también cuando la publicas. No pasan como oficiales, porque nadie más las ha revisado.</p></details>' +
        '<details class="cp-det"><summary>Cómo se suma una fuente para todos</summary><p>Propones una fuente oficial o de investigación. Una persona del equipo la revisa con estas reglas:</p><ul>' + REGLAS.map(function (r) { return '<li>' + r + '</li>'; }).join('') + '</ul><p>No se decide por cantidad de votos, para que un grupo organizado no pueda sumar propaganda. La prensa queda en la lista de cada persona.</p></details></div>';
      msg = ''; if (foco) { var x = document.getElementById(foco); if (x) x.focus(); }
    }
    function di(t, foco) { msg = t; pinta(foco); var m = document.getElementById('mfMsg'); if (m) m.scrollIntoView({ block: 'center' }); }
    root.addEventListener('change', function (e) { if (e.target.id === 'mfPais') { pais = e.target.value; abre = ''; pinta('mfPais'); } });
    root.addEventListener('submit', function (e) {
      var f = e.target, b = f.querySelector('[type=submit]');
      if (f.id === 'mfForm') {
        e.preventDefault(); b.disabled = true; b.textContent = c.tr('Comprobando…');
        c.api('/fuentes', { method: 'POST', body: { pais: pais, sitio: f.querySelector('#mfSitio').value, nombre: f.querySelector('#mfNombre').value, clase: f.querySelector('[name=mfC]:checked').value } }).then(function (x) { D.fuentes.push(x); if (location.hash !== '#mis-fuentes') { history.replaceState(null, '', '#mis-fuentes'); } di(c.tr(x.lee === 'no' ? 'Quedó agregada, pero no pude abrir su portada. Puede traer poco o nada.' : 'Lista. Desde tu próxima búsqueda, Clío mira también ahí.')); }, function (er) { b.disabled = false; b.textContent = c.tr('Agregar'); var m = document.getElementById('mfMsg'); m.textContent = c.tr(er.message); m.scrollIntoView({ block: 'center' }); });
      } else if (f.hasAttribute('data-mf-prop')) {
        e.preventDefault(); b.disabled = true; c.api('/fuentes/' + f.getAttribute('data-mf-prop') + '/proponer', { method: 'POST', body: { porque: f.querySelector('textarea').value } }).then(function (x) { D.fuentes = D.fuentes.map(function (y) { return y.id === x.id ? x : y; }); abre = ''; di(c.tr('Gracias. La revisamos y verás la respuesta aquí.')); }, function (er) { b.disabled = false; document.getElementById('mfMsg').textContent = c.tr(er.message); alert(c.tr(er.message)); });
      } else if (f.id === 'mfClave') {
        e.preventDefault(); var k = f.querySelector('input').value.trim(); if (!k) return f.querySelector('input').focus(); b.disabled = true; b.textContent = c.tr('Comprobando…');
        miClave('PUT', { clave: k }).then(function (j) { clave = { disponible: true, configured: true, lastFour: j.lastFour }; di(c.tr('Tu clave de búsqueda quedó guardada.')); }, function (er) { b.disabled = false; b.textContent = c.tr('Guardar mi clave'); alert(c.tr(er.message)); });
      }
    });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-mf]'); if (!b) return; var a = b.getAttribute('data-mf'), id = b.getAttribute('data-id');
      if (a === 'proponer') { abre = id; pinta('mfPor'); } else if (a === 'cerrar') { abre = ''; pinta(); }
      else if (a === 'quitar') { if (!confirm(c.tr('¿Quitar esta fuente de tu lista?'))) return; b.disabled = true; c.api('/fuentes/' + id, { method: 'DELETE' }).then(function () { D.fuentes = D.fuentes.filter(function (f) { return f.id !== id; }); di(c.tr('La quité de tu lista.')); }, function (er) { b.disabled = false; alert(c.tr(er.message)); }); }
      else if (a === 'borrarclave') { b.disabled = true; miClave('DELETE').then(function () { clave = { disponible: true, configured: false }; di(c.tr('Quité tu clave. Tus búsquedas vuelven a usar las de la plataforma.')); }, function (er) { b.disabled = false; alert(c.tr(er.message)); }); }
      else if (a === 'aprobar' || a === 'rechazar') {
        var li = b.closest('li'), r = li.querySelector('textarea').value.trim(), cl = li.querySelector('select').value; if (a === 'rechazar' && r.length < 10) { li.querySelector('textarea').focus(); return alert('Explica por qué no, en una frase.'); }
        b.disabled = true; c.api('/propuestas/' + id, { method: 'POST', body: { decision: a, respuesta: r, clase: cl } }).then(revisar, function (er) { b.disabled = false; alert(er.message); });
      }
    });
    function revisar() {
      c.cargando(); c.api('/propuestas').then(function (l) {
        if (location.hash !== '#propuestas') return;
        root.innerHTML = '<div class="ca mf"><a class="ca-back" href="#revision">← Revisión</a><h1>Fuentes propuestas</h1><p class="ca-lead">Abre cada sitio antes de decidir. Las mismas reglas para todos:</p><ul>' + REGLAS.map(function (r) { return '<li>' + r + '</li>'; }).join('') + '</ul>' + (l.length ? '<ul class="mf-l">' + l.map(function (f) {
          return '<li class="mf-i"><p class="mf-t"><b data-no-i18n>' + esc(f.nombre) + '</b> <a href="https://' + esc(f.dominio) + '" target="_blank" rel="noopener nofollow" data-no-i18n>' + esc(f.dominio) + ' ↗</a></p><p class="mf-s"><span data-no-i18n>' + esc(c.nombre(f.pais)) + '</span></p><p data-no-i18n>' + esc(f.propuesta.porque) + '</p><label>Tipo <select>' + TIPOS.slice(0, 3).map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === f.clase ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></label><label>Respuesta para quien la propuso<textarea rows="2" maxlength="400"></textarea></label><div class="ca-actions"><button class="clio-btn clio-btn--primary" type="button" data-mf="aprobar" data-id="' + f.id + '">Sumarla para todos</button><button class="clio-btn" type="button" data-mf="rechazar" data-id="' + f.id + '">No sumarla</button></div></li>';
        }).join('') + '</ul>' : '<p>No hay propuestas pendientes.</p>') + '</div>';
      }).catch(function (e) { c.fallo(e, '#'); });
    }
    return { ver: ver, revisar: revisar, olvida: function () { D = null; clave = null; } };
  };
  window.ClioMias.REGLAS = REGLAS;
})();

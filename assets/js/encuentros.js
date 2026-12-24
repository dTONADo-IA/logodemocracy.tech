/* Encuentros: recorrido de demostración con un caso ficticio. No guarda nada, no usa IA y no se conecta con nadie:
   todo vive en esta página y se borra al cerrarla. Las reglas están en encuentros-reglas.js. */
(function () {
  'use strict';
  var R = window.LDEncuentros, caja = document.getElementById('encuentro'), e, rol, error = '', aviso = '';
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function dia(mas) { var d = new Date(Date.now() + (mas || 0) * 864e5); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
  function fecha(f) { return new Date(f + 'T12:00:00').toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' }); }

  var CASO = {
    titulo: 'Un cruce seguro frente a la escuela', paga: 'Municipalidad de Valle Quieto (ficticia)',
    comunidad: { nombre: 'Familias de la escuela Los Aromos', personas: 64 },
    autoridad: 'Alcaldía de Valle Quieto', representante: 'Vocera de las familias',
    mandato: { favor: 41, contra: 6 },
    aportes: [
      { id: 'a1', texto: 'A la salida de clases los autos no paran. Mi hija espera varios minutos para cruzar.' },
      { id: 'a2', texto: 'Un semáforo sería lo mejor, aunque se demore.' },
      { id: 'a3', texto: 'Prefiero un paso elevado ahora. El semáforo puede tardar años.' },
      { id: 'a4', texto: 'De noche el cruce está oscuro y no se ve a quien camina.' },
      { id: 'a5', texto: 'Mientras tanto, alguien podría ayudar a cruzar en la mañana y en la tarde.' },
      { id: 'a6', texto: 'Quiero saber si midieron cuántos autos pasan y a qué velocidad.' },
      { id: 'a7', texto: 'Cerraría la calle completa durante todo el día.' }
    ],
    puntos: [
      { id: 'p1', tipo: 'Acuerdo', texto: 'El cruce frente a la escuela necesita una medida de seguridad este semestre.', aportes: ['a1', 'a4', 'a5'], favor: 48, contra: 3 },
      { id: 'p2', tipo: 'Diferencia', texto: 'Unas familias prefieren un semáforo y otras un paso elevado, porque se instala antes.', aportes: ['a2', 'a3'], favor: 37, contra: 9 },
      { id: 'p3', tipo: 'Pregunta', texto: 'Falta saber cuántos autos pasan y a qué velocidad.', aportes: ['a6'], favor: 44, contra: 2 },
      { id: 'p4', tipo: 'Diferencia', texto: 'Cerrar la calle durante todo el día.', aportes: ['a7'], favor: 8, contra: 39 }
    ]
  };
  var EJEMPLOS = [
    { texto: 'Las familias pedimos una medida de seguridad en el cruce este semestre. No tenemos una sola postura: hay quienes prefieren un semáforo y quienes prefieren un paso elevado, porque llega antes. ¿Tienen una medición del tránsito?' },
    { entiendo: 'Piden que el cruce sea más seguro este semestre. Aún no hay una sola solución entre ustedes y quieren ver datos.', texto: 'No tenemos una medición reciente. Podemos hacerla en marzo. El semáforo depende de otro organismo, así que no puedo prometer una fecha para eso.' },
    { entiendo: 'Van a medir en marzo, y el semáforo no depende solo de ustedes.', texto: 'Mientras tanto, necesitamos a alguien que ayude a cruzar en la entrada y en la salida.' },
    { entiendo: 'Quieren una ayuda para cruzar en los dos horarios, sin esperar la medición.', texto: 'Eso sí depende del municipio. Podemos comprometernos.' }
  ];
  var COMPROMISO = { texto: 'Poner a una persona que ayude a cruzar en la entrada y en la salida de clases.', cumple: 'autoridad' };
  var ROLES = { comunidad: 'Una persona de la comunidad', representante: 'Quien la representa', autoridad: 'La autoridad' };
  var PARTE = { representante: 'Comunidad', autoridad: 'Autoridad' };
  var ETAPAS = { antes: 'Antes', durante: 'Durante', despues: 'Después' };
  var MARCAS = { acuerdo: 'De acuerdo', desacuerdo: 'En desacuerdo', pendiente: 'Pendiente' };

  function boton(act, texto, extra, clase) { return '<button type="button" class="' + (clase || 'en-b2') + '" data-act="' + act + '"' + (extra || '') + '>' + texto + '</button>'; }
  function cabecera() {
    return '<p class="en-aviso"><b>Demostración con un caso ficticio.</b> La comuna, las personas y las cifras son inventadas. Nada se guarda ni se envía, y no participa ninguna IA.</p>' +
      '<p>Una comunidad unida por una causa conversa en vivo con una autoridad, a través de alguien que la representa.</p>' +
      '<ol class="en-etapas">' + Object.keys(ETAPAS).map(function (k) { return '<li' + (k === e.etapa ? ' aria-current="step"' : '') + '>' + ETAPAS[k] + '</li>'; }).join('') + '</ol>' +
      '<fieldset class="en-lugar"><legend>Míralo desde el lugar de:</legend><div class="en-fila">' + Object.keys(ROLES).map(function (r) {
        return '<label><input type="radio" name="rol" value="' + r + '"' + (r === rol ? ' checked' : '') + '>' + ROLES[r] + '</label>';
      }).join('') + '</div></fieldset>' +
      '<h2>' + esc(e.titulo) + '</h2><p class="en-nota">' + esc(e.comunidad.nombre) + ', ' + e.comunidad.personas + ' personas, con ' + esc(e.autoridad) + '. Paga: ' + esc(e.paga) + '.</p>';
  }
  function votos(v) { return '<p class="en-nota">A favor ' + v.favor + ', en contra ' + v.contra + '. ' + (R.aprobado(e, v) ? 'Aprobado.' : 'No aprobado.') + '</p>'; }
  function siNo(act, id, mio) {
    return '<div class="en-fila">' + boton(act, 'A favor', ' data-id="' + id + '" data-v="1" aria-pressed="' + (mio === true) + '"') + boton(act, 'En contra', ' data-id="' + id + '" data-v="" aria-pressed="' + (mio === false) + '"') + '</div>';
  }
  function antes() {
    var com = rol === 'comunidad', f = R.faltantes(e);
    var h = '<h3>Lo que la comunidad quiere llevar</h3><p class="en-nota">En el producto, Logos ordenará los aportes. Aquí el orden es un ejemplo escrito a mano. Cada punto enlaza los textos originales.</p><ul class="en-puntos">' +
      e.puntos.map(function (p) {
        return '<li><p><b>' + p.tipo + '.</b> ' + esc(p.texto) + '</p><details data-k="' + p.id + '"><summary>Leer los aportes originales (' + p.aportes.length + ')</summary><ul>' +
          e.aportes.filter(function (a) { return p.aportes.indexOf(a.id) >= 0; }).map(function (a) { return '<li>' + esc(a.texto) + '</li>'; }).join('') + '</ul></details>' + votos(p) + (com ? siNo('votar', p.id, p.mio) : '') + '</li>';
      }).join('') + '</ul>';
    var nuevos = e.aportes.filter(function (a) { return a.propio; });
    if (nuevos.length) h += '<h3>Aportes que todavía no están en un punto</h3><ul>' + nuevos.map(function (a) { return '<li>' + esc(a.texto) + '</li>'; }).join('') + '</ul>';
    if (com) h += '<h3>Sumar un aporte</h3><label for="enAporte">¿Qué necesitas que se converse?</label><textarea id="enAporte" maxlength="600"></textarea>' + boton('aportar', 'Sumar mi aporte');
    h += '<h3>Quién representa a la comunidad</h3><p>' + esc(e.representante) + '</p>' + votos(e.mandato) + (com ? siNo('mandatar', '', e.mandato.mio) : '');
    h += '<h3>Reglas para las dos partes</h3><ul><li>Hablan por turnos durante 40 minutos.</li><li>Antes de responder, cada parte cuenta qué entendió.</li><li>Quien paga no elige, edita ni retira lo que plantea la comunidad.</li><li>Las dos partes y la comunidad reciben la misma acta, al mismo tiempo.</li></ul>';
    if (rol === 'autoridad') h += e.aceptado ? '<p><b>Aceptaste las reglas.</b></p>' : '<p>Puedes leer los puntos, pero no cambiarlos.</p>' + boton('aceptar', 'Aceptar las reglas', '', 'ct-btn');
    if (f.length) h += '<h3>Falta para comenzar</h3><ul>' + f.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    else if (rol === 'representante') h += '<h3>Todo listo</h3><p>Llevas ' + R.llevados(e).length + ' puntos aprobados por la comunidad.</p>' + boton('iniciar', 'Comenzar el encuentro', '', 'ct-btn');
    else h += '<h3>Todo listo</h3><p>Comienza quien representa a la comunidad.</p>';
    return h;
  }
  function durante() {
    var t = R.turno(e), hablo = rol !== 'comunidad', queda = R.restante(e, Date.now());
    var h = '<p><b id="enReloj"></b></p>' + (hablo ? '' : '<p class="en-nota">La comunidad sigue la conversación, sin intervenir.</p>') + '<h3>Conversación</h3><div>' + (e.mensajes.map(function (m) {
      return '<article class="en-m ' + m.de + '"><b>' + PARTE[m.de] + '</b>' + (m.entiendo ? '<blockquote><span class="en-nota">Lo que entendió</span><br>' + esc(m.entiendo) + '</blockquote>' : '') + '<p>' + esc(m.texto) + '</p>' +
        (m.estado === 'confirmado' ? '<p class="en-nota">La otra parte confirmó que entendió bien.</p>' : m.estado === 'precisado' ? '<p class="en-nota">La otra parte dijo que no era eso.</p>' :
          m.estado === 'pendiente' && hablo && m.de !== rol ? '<p>¿Entendió lo que quisiste decir?</p><div class="en-fila">' + boton('confirmar', 'Sí, es eso', ' data-n="' + m.n + '" data-v="1"') + boton('confirmar', 'No es eso', ' data-n="' + m.n + '" data-v=""') + '</div>' : '') + '</article>';
    }).join('') || '<p class="en-nota">Todavía no hay mensajes.</p>') + '</div>';
    if (!queda) h += '<p><b>Se cumplieron los 40 minutos.</b> Marquen cómo quedó cada punto y cierren.</p>';
    else if (hablo && t === rol) {
      h += (e.mensajes.length ? '<label for="enEnt">Lo que entendí</label><textarea id="enEnt" maxlength="800"></textarea>' : '') + '<label for="enTxt">Mi mensaje</label><textarea id="enTxt" maxlength="1500"></textarea><div class="en-fila">' +
        boton('decir', 'Enviar', '', 'ct-btn') + (EJEMPLOS[e.mensajes.length] ? boton('ejemplo', 'Usar el texto de ejemplo') : '') + '</div>';
    } else h += '<p>Es el turno de la ' + PARTE[t].toLowerCase() + '.</p>' + (hablo ? boton('lugar', 'Pasar a su lugar', ' data-v="' + t + '"') : '');
    h += '<h3>Compromisos</h3>' + (e.compromisos.length ? '<ul class="en-puntos">' + e.compromisos.map(function (c) {
      return '<li><p>' + esc(c.texto) + '</p><p class="en-nota">Cumple: ' + PARTE[c.cumple] + '. Fecha: ' + fecha(c.fecha) + '. ' + ({ propuesto: 'Espera la respuesta de la otra parte.', aceptado: 'Aceptado por las dos partes.', rechazado: 'No aceptado.' })[c.estado] + '</p>' +
        (c.estado === 'propuesto' && hablo && c.propone !== rol ? '<div class="en-fila">' + boton('responder', 'Aceptar', ' data-n="' + c.n + '" data-v="1"') + boton('responder', 'No aceptar', ' data-n="' + c.n + '" data-v=""') + '</div>' : '') + '</li>';
    }).join('') + '</ul>' : '<p class="en-nota">Un compromiso dice quién lo cumple y cuándo. Vale solo si la otra parte lo acepta.</p>');
    if (hablo) {
      h += '<details data-k="comp"><summary>Proponer un compromiso</summary><label for="enComp">Qué se hará</label><textarea id="enComp" maxlength="400"></textarea><label for="enQuien">Quién lo cumple</label><select id="enQuien"><option value="autoridad">Autoridad</option><option value="representante">Comunidad</option></select><label for="enFecha">Hasta cuándo</label><input type="date" id="enFecha" min="' + dia(1) + '"><div class="en-fila">' + boton('proponer', 'Proponer', '', 'ct-btn') + boton('ejcomp', 'Usar el ejemplo') + '</div></details>' +
        '<h3>Cómo quedó cada punto</h3><p class="en-nota">Cada parte marca por separado. Hay acuerdo solo si las dos marcan lo mismo.</p><ul class="en-puntos">' + R.llevados(e).map(function (p) {
          return '<li><p>' + esc(p.texto) + '</p><div class="en-fila">' + Object.keys(MARCAS).map(function (m) { return boton('marcar', MARCAS[m], ' data-id="' + p.id + '" data-v="' + m + '" aria-pressed="' + (p.marcas[rol] === m) + '"'); }).join('') + '</div><p class="en-nota">' + (p.marcas[rol === 'autoridad' ? 'representante' : 'autoridad'] ? 'La otra parte ya marcó.' : 'La otra parte todavía no marca.') + '</p></li>';
        }).join('') + '</ul>' + boton('terminar', 'Terminar y ver el acta', '', 'ct-btn');
    }
    return h;
  }
  function despues() {
    var a = e.acta;
    function sec(t, l, f) { return '<h3>' + t + '</h3>' + (l.length ? '<ul>' + l.map(function (x) { return '<li>' + (f ? f(x) : esc(x)) + '</li>'; }).join('') + '</ul>' : '<p class="en-nota">Nada en esta parte.</p>'); }
    return '<section class="en-acta"><h2>Acta del encuentro</h2><p>' + esc(e.titulo) + '. ' + esc(e.comunidad.nombre) + ' y ' + esc(e.autoridad) + ', ' + fecha(dia()) + '. Caso ficticio.</p>' +
      sec('En qué hubo acuerdo', a.acuerdos) + sec('En qué no', a.desacuerdos) + sec('Qué quedó pendiente', a.pendientes) +
      sec('Dónde las partes no vieron lo mismo', a.distintos, function (x) { return esc(x.texto) + ' <span class="en-nota">Comunidad: ' + MARCAS[x.representante].toLowerCase() + '. Autoridad: ' + MARCAS[x.autoridad].toLowerCase() + '.</span>'; }) +
      sec('Compromisos', a.compromisos, function (c) { return esc(c.texto) + ' <b>' + PARTE[c.cumple] + ', hasta el ' + fecha(c.fecha) + '.</b>'; }) +
      (a.sinAceptar.length ? sec('Propuestas que no se aceptaron', a.sinAceptar) : '') + (a.noLlevados.length ? sec('Lo que la comunidad decidió no llevar', a.noLlevados) : '') +
      '<h3>Cómo leer esta acta</h3><p>Resume lo que marcaron las partes, no dice quién tiene razón. ' + (a.malentendidos ? 'Durante la conversación, ' + (a.malentendidos === 1 ? 'una vez una parte dijo' : a.malentendidos + ' veces una parte dijo') + ' que la otra no le había entendido. ' : '') + 'Participó una comunidad de ' + a.personas + ' personas unidas por una causa: no es una encuesta ni representa a toda la comuna. El encuentro lo paga ' + esc(a.paga) + ', que no puede cambiar este texto.</p></section>' +
      '<p class="en-fila en-acciones">' + boton('imprimir', 'Imprimir el acta', '', 'ct-btn') + boton('reiniciar', 'Empezar de nuevo') + '</p>';
  }
  function reloj() {
    var x = document.getElementById('enReloj'); if (!x || !e.inicio) return;
    var s = Math.ceil(R.restante(e, Date.now()) / 1000); x.textContent = 'Quedan ' + Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
  }
  // Al volver a dibujar se conserva lo escrito y lo que estaba abierto.
  function pintar(borrar) {
    var v = {}, abiertos = [];
    caja.querySelectorAll('textarea,select,input[type=date]').forEach(function (x) { v[x.id] = x.value; });
    caja.querySelectorAll('details[open]').forEach(function (x) { abiertos.push(x.dataset.k); });
    caja.innerHTML = cabecera() + (e.etapa === 'antes' ? antes() : e.etapa === 'durante' ? durante() : despues()) + '<p class="ct-estado" role="status">' + esc(error || aviso) + '</p>';
    (borrar || []).forEach(function (k) { delete v[k]; });
    Object.keys(v).forEach(function (k) { var x = document.getElementById(k); if (x) x.value = v[k]; });
    caja.querySelectorAll('details').forEach(function (x) { if (abiertos.indexOf(x.dataset.k) >= 0) x.open = true; });
    reloj();
  }
  function val(id) { var x = document.getElementById(id); return x ? x.value : ''; }
  function poner(id, t) { var x = document.getElementById(id); if (x) x.value = t; }
  var ACC = {
    votar: function (d) { R.votar(e, rol, d.id, !!d.v); }, mandatar: function (d) { R.mandatar(e, rol, !!d.v); },
    aportar: function () { R.aportar(e, rol, val('enAporte')); aviso = 'Tu aporte quedó en la lista.'; return ['enAporte']; },
    aceptar: function () { R.aceptar(e, rol); }, iniciar: function () { R.iniciar(e, rol, Date.now()); },
    decir: function () { R.decir(e, rol, { entiendo: val('enEnt'), texto: val('enTxt') }, Date.now()); return ['enEnt', 'enTxt']; },
    confirmar: function (d) { R.confirmar(e, rol, +d.n, !!d.v); },
    proponer: function () { R.proponer(e, rol, { texto: val('enComp'), cumple: val('enQuien'), fecha: val('enFecha') }, dia()); aviso = 'La otra parte debe aceptarlo.'; return ['enComp', 'enFecha']; },
    responder: function (d) { R.responder(e, rol, +d.n, !!d.v); }, marcar: function (d) { R.marcar(e, rol, d.id, d.v); },
    terminar: function () { R.terminar(e, rol); }, lugar: function (d) { rol = d.v; return ['enEnt', 'enTxt']; },
    reiniciar: function () { e = R.crear(CASO); rol = 'comunidad'; }
  };
  caja.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]'); if (!b) return;
    var d = b.dataset, etapa = e.etapa, borrar;
    if (d.act === 'imprimir') return window.print();
    if (d.act === 'ejemplo') { var x = EJEMPLOS[e.mensajes.length]; poner('enEnt', x.entiendo || ''); return poner('enTxt', x.texto); }
    if (d.act === 'ejcomp') { poner('enComp', COMPROMISO.texto); poner('enQuien', COMPROMISO.cumple); return poner('enFecha', dia(75)); }
    error = aviso = '';
    try { borrar = ACC[d.act](d); } catch (x) { if (!x.regla) throw x; error = x.message; }
    pintar(borrar);
    var sel = '[data-act="' + d.act + '"]' + ['id', 'n', 'v'].map(function (k) { return d[k] == null ? '' : '[data-' + k + '="' + d[k] + '"]'; }).join(''), igual = caja.querySelector(sel);
    if (e.etapa !== etapa) { var t = caja.querySelector('.en-acta h2,h2'); t.tabIndex = -1; t.focus(); t.scrollIntoView(); } else if (igual) igual.focus({ preventScroll: true });
  });
  caja.addEventListener('change', function (ev) {
    if (ev.target.name !== 'rol') return;
    rol = ev.target.value; error = aviso = ''; pintar(['enEnt', 'enTxt', 'enComp', 'enFecha']);
    caja.querySelector('input[name=rol]:checked').focus({ preventScroll: true });
  });
  // Función nueva: apagada, solo la abren las cuentas administradoras.
  LDModulos.listo.then(function () {
    if (!LDModulos.activo('encuentros')) { caja.innerHTML = '<p>Esta función todavía no está disponible.</p>'; return; }
    ACC.reiniciar(); pintar(); setInterval(reloj, 1000);
  });
})();

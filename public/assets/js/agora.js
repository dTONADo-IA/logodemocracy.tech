/* Ágora — conversaciones uno a uno entre personas según sus valores (LogoDemocracy).
   Esto es para conversar, no para debatir. Regla central: antes de responder,
   cada persona cuenta con sus palabras lo que entendió de la otra.
   La interfaz refleja reglas; todas se vuelven a comprobar en el servidor. */
(function () {
  'use strict';

  var BASE = '/api/agora';
  var POLL_MS = 2500, POLL_OCULTA_MS = 8000;
  var root = null, titulo = null, timer = null;
  var S = { yo: null, estado: null, prep: null, chat: null };

  /* ---------- utilidades ---------- */
  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function $(id) { return document.getElementById(id); }
  function val(id) { var e = $(id); return e ? String(e.value || '').trim() : ''; }
  function token() { try { return window.LDIdentityProvider && LDIdentityProvider.getToken ? LDIdentityProvider.getToken() : null; } catch (e) { return null; } }
  function sesion() { return !!token(); }
  function api(metodo, ruta, cuerpo) {
    var h = { 'Content-Type': 'application/json' }, t = token();
    if (t) h.Authorization = 'Bearer ' + t;
    return fetch(BASE + ruta, { method: metodo, headers: h, body: cuerpo ? JSON.stringify(cuerpo) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) { var e = new Error(j.error || ('Error ' + r.status)); e.status = r.status; e.codigo = j.codigo; throw e; }
          return j;
        });
      }, function () { var e = new Error('No hay conexión con el servidor. Revisa tu internet.'); e.red = true; throw e; });
  }
  function pedirSesion() {
    var b = document.querySelector('#ld-header-auth button, #ld-header-auth a');
    if (b) b.click(); else alert('Inicia sesión desde el botón de arriba a la derecha.');
  }
  function mensaje(id, texto, tipo) { var e = $(id); if (e) { e.textContent = texto || ''; e.className = 'msg ' + (tipo || ''); } }
  function ocupado(btn, si, texto) {
    if (!btn) return;
    if (si) { btn.dataset.txt = btn.textContent; btn.disabled = true; btn.textContent = texto || 'Un momento…'; }
    else { btn.disabled = false; if (btn.dataset.txt) btn.textContent = btn.dataset.txt; }
  }
  function accion(btn, msgId, fn, texto) {
    ocupado(btn, true, texto);
    mensaje(msgId, '');
    return Promise.resolve().then(fn).catch(function (e) {
      if (e.status === 401) { mensaje(msgId, 'Inicia sesión para continuar.', 'err'); pedirSesion(); }
      else mensaje(msgId, e.message, 'err');
      if (e.codigo === 'apoyo' && $('reporte')) { mensaje(msgId, 'Tu mensaje no se envió. Avisamos al equipo de cuidado, pero no atiende emergencias.', 'err'); $('reporte').innerHTML = ayudaHtml(); $('reporte').scrollIntoView({ block: 'center' }); }
    }).then(function () { ocupado(btn, false); });
  }
  function ir(hash) { if (location.hash === hash) render(); else location.hash = hash; }
  function parar() { if (timer) { clearTimeout(timer); timer = null; } }
  function cada(fn, ms) {
    parar();
    var vuelta = function () {
      timer = setTimeout(function () {
        Promise.resolve().then(fn).catch(function () {}).then(function () { if (timer) vuelta(); });
      }, document.visibilityState === 'hidden' ? POLL_OCULTA_MS : (ms || POLL_MS));
    };
    vuelta();
  }
  function pintar(t, html) { if (titulo) titulo.textContent = 'Ágora'; root.innerHTML = '<div class="ag">' + html + '</div>'; window.scrollTo(0, 0); }
  function cargando(t) { pintar(t, LDEspera.html('cargar')); }
  function falla(t, e) {
    pintar(t, '<div class="panel warn"><h3>No se pudo cargar</h3><p>' + esc(e.message) + '</p><button class="btn" data-act="recargar">Intentar de nuevo</button> <a class="btn link" href="#/">Volver al inicio</a></div>');
  }
  function horaLocal(d) { try { return new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  function diaLocal(d) { try { return new Date(d).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return ''; } }
  function mmss(ms) { ms = Math.max(0, ms); var m = Math.floor(ms / 60000), s = Math.floor(ms % 60000 / 1000); return m + ':' + (s < 10 ? '0' : '') + s; }

  /* ---------- vocabulario ---------- */
  var PAISES = { ARG: 'Argentina', BOL: 'Bolivia', BRA: 'Brasil', CAN: 'Canadá', CHL: 'Chile', COL: 'Colombia', CRI: 'Costa Rica', CUB: 'Cuba', DOM: 'República Dominicana',
    ECU: 'Ecuador', SLV: 'El Salvador', ESP: 'España', USA: 'Estados Unidos', FRA: 'Francia', GTM: 'Guatemala', HND: 'Honduras', ITA: 'Italia', MEX: 'México', NIC: 'Nicaragua',
    PAN: 'Panamá', PRY: 'Paraguay', PER: 'Perú', PRT: 'Portugal', PRI: 'Puerto Rico', GBR: 'Reino Unido', DEU: 'Alemania', URY: 'Uruguay', VEN: 'Venezuela' };
  function pais(c) { return PAISES[c] || c || 'otro país'; }
  var VALORES = { autodireccion: 'Autonomía', estimulacion: 'Novedad', hedonismo: 'Disfrute', logro: 'Logro', poder: 'Influencia', seguridad: 'Seguridad', conformidad: 'Normas', tradicion: 'Tradición', benevolencia: 'Cuidado de los cercanos', universalismo: 'Igualdad y naturaleza' };
  var DIMS = { apertura: 'Apertura al cambio', conservacion: 'Conservación', autotrascendencia: 'Cuidado de los demás y del mundo', autopromocion: 'Logro e influencia personal' };
  var MODOS = [
    { id: 'afin', t: 'Alguien afín', d: 'Valores parecidos a los tuyos. Para profundizar con alguien que mira el mundo de forma cercana.' },
    { id: 'distinto', t: 'Alguien distinto', d: 'Valores distintos a los tuyos. Para entender otra mirada y que entiendan la tuya.' },
    { id: 'sorpresa', t: 'Sorpréndeme', d: 'Cualquiera de las dos. Te contamos al empezar si sus valores son cercanos o distintos.' }
  ];
  var ACUERDOS = ['Converso para entender, no para ganar.', 'Antes de responder, cuento con mis palabras lo que dijo la otra persona.', 'No comparto datos de contacto ni pido los de la otra persona.'];
  var MOTIVOS = { incomodo: 'Me hizo sentir incómodo/a', sexual: 'Contenido sexual', contacto: 'Pidió o dio datos de contacto', acoso: 'Acoso o amenazas', odio: 'Discriminación u odio', menor: 'Creo que no tiene la edad del grupo', otro: 'Otro motivo' };
  function relTag(r) { return r === 'afin' ? '<span class="tag on">Valores cercanos a los tuyos</span>' : '<span class="tag otro">Valores distintos a los tuyos</span>'; }
  var TERM = '¿Qué tan cercano o lejano te sientes de las personas que piensan distinto a ti sobre este tema? (0 = muy lejano, 10 = muy cercano)';

  /* ---------- sidebar ---------- */
  function marcarSidebar(vista) {
    [].forEach.call(document.querySelectorAll('.snav-item[data-view]'), function (b) { b.classList.toggle('active', b.dataset.view === vista); });
    var eq = document.querySelector('[data-view="equipo"]'); if (eq) eq.hidden = !(S.yo && S.yo.moderador);
  }

  /* ---------- datos de la persona ---------- */
  function cargarYo() { return api('GET', '/yo').then(function (y) { S.yo = y; return y; }); }
  function pasoPendiente(y) {
    if (!y) return 'verificar';
    if (y.suspendida) return 'suspendida';
    if (!y.habilitada) return y.siguientePaso || 'verificar';
    return null;
  }

  /* ---------- inicio ---------- */
  function vInicio() {
    var y = S.yo, falta = pasoPendiente(y);
    var pasos = [
      { t: '<b>Confirma tu edad.</b> Si tienes 18 años o más, lo declaras. Si eres estudiante de 14 a 17 años, entras con el código que te da tu colegio.', hecho: y && y.verificacion && y.verificacion.estado === 'aprobada' },
      { t: '<b>Conoce tus valores.</b> Un cuestionario corto y validado (21 preguntas).', hecho: y && !!y.perfil },
      { t: '<b>Elige con quién.</b> Alguien afín, alguien distinto o sorpréndeme. De tu país o de otro.' },
      { t: '<b>Conversen para entenderse.</b> LOGOS ayuda a reformular y a encontrar lo mejor de lo que dice la otra persona.' }
    ];
    var cta;
    if (!sesion()) cta = '<button class="btn pri full" data-act="login">Iniciar sesión para empezar</button>';
    else if (falta === 'suspendida') cta = '<div class="panel warn">Tu participación en Ágora está en pausa mientras el equipo de cuidado revisa un reporte.</div>';
    else if (falta === 'verificar') cta = '<a class="btn pri full" href="#/verificar">Empezar: confirmar mi edad</a>';
    else if (falta === 'valores') cta = '<a class="btn pri full" href="#/valores">Seguir: mis valores</a>';
    else cta = '<a class="btn pri full" href="#/conversar">Ir a conversar</a>';
    pintar('Ágora', '<h1>Conversar con quien piensa distinto (o parecido)</h1>' +
      '<p class="lead">Te emparejamos con otra persona según sus valores y los tuyos. Conversan por escrito, uno a uno, con una regla simple: antes de responder, cada uno muestra que entendió al otro.</p>' +
      '<ol class="pasos">' + pasos.map(function (p, i) { return '<li class="' + (p.hecho ? 'hecho' : '') + '"><b class="n">' + (p.hecho ? '✓' : i + 1) + '</b><div>' + p.t + '</div></li>'; }).join('') + '</ol>' +
      cta +
      '<p class="hint center">Esto es para conversar, no para debatir. Cada conversación es única y anónima: no se comparten nombres ni datos de contacto.</p>' +
      (y && y.colegioResponsable ? '<div class="card"><b>' + esc(y.colegioResponsable.nombre) + '</b><p class="small muted">Eres responsable de este colegio en Ágora.</p><a class="btn sm" href="#/colegio">Ver códigos del colegio</a></div>' : '') +
      '<p class="center"><a class="btn link" href="#/como">Cómo funciona y cómo te cuidamos</a> · <a class="btn link" href="#/colegio">Para colegios</a></p>');
  }

  function vComo() {
    pintar('Cómo funciona', '<h1>Cómo funciona Ágora</h1>' +
      '<h2>La idea</h2><p>Ágora se inspira en experiencias como <i>Deutschland spricht</i> y <i>My Country Talks</i>: juntar a dos personas que no se conocen para que conversen con calma. La diferencia es que aquí se emparejan por sus <b>valores</b> —lo que cada una considera importante en la vida— y que LOGOS ayuda a que se entiendan.</p>' +
      '<h2>La regla de la conversación</h2><p>Antes de responder a la otra persona, cuentas con tus palabras lo que entendiste. Ella confirma («sí, es eso») o precisa. Recién entonces respondes. Al final, cada uno escribe lo mejor de lo que dijo el otro.</p>' +
      '<h2>Tus valores</h2><p>Usamos el Cuestionario de Valores Humanos de 21 preguntas de Shalom Schwartz, el mismo que aplica la Encuesta Social Europea en más de 30 países desde 2002. A la otra persona solo le decimos si sus valores son cercanos o distintos a los tuyos, nunca tus respuestas.</p>' +
      '<h2>Cómo te cuidamos</h2><ul>' +
      '<li>No pedimos cédula ni ningún documento. Las personas adultas declaran tener 18 años o más; mentir es causa de expulsión.</li>' +
      '<li>Las y los estudiantes de 14 a 17 años entran solo con un código de su colegio. Cada colegio se inscribe, el equipo lo aprueba y el colegio entrega códigos por curso, con usos y fecha de vencimiento.</li>' +
      '<li>Las personas de 14 a 17 años conversan <b>solo</b> con personas de 14 a 17 años, en su propio horario.</li>' +
      '<li>Cada conversación es única y anónima: alias distinto cada vez, sin fotos, sin perfiles y sin forma de volver a contactarse.</li>' +
      '<li>No se pueden enviar correos, teléfonos, enlaces ni cuentas de redes sociales; tampoco contenido sexual.</li>' +
      '<li>La IA revisa el patrón de la conversación y puede pausarla y avisar al equipo humano de cuidado.</li>' +
      '<li>En cualquier momento puedes tocar <b>Reportar y salir</b>: la conversación termina y el equipo la revisa.</li>' +
      '<li>Los mensajes se borran solos a los 30 días, salvo los de conversaciones reportadas, que el equipo conserva para revisarlas.</li>' +
      '<li>Una cuenta de estudiante no puede pasar al espacio de personas adultas antes de cumplir 18 años, ni una cuenta adulta entrar al de estudiantes.</li>' +
      '<li>Entre estudiantes, un reporte por contenido sexual, acoso, datos de contacto o edad falsa suspende de inmediato a la persona señalada hasta que el equipo lo revise.</li></ul>' + ayudaHtml() +
      '<h2>Encuentros diarios</h2><p>Todos los días hay un encuentro a las 20:00 (hora de Chile) y uno para adolescentes a las 17:00: dos conversaciones de 20 minutos. También puedes conversar ahora, cuando haya alguien.</p>' +
      '<h2>El tema de la semana</h2><p>Cada lunes proponemos entre 3 y 5 preguntas de actualidad. La comunidad elige con votación cuadrática: tienes 9 créditos y cada voto extra a una misma pregunta cuesta más (1 voto = 1 crédito, 2 votos = 4, 3 votos = 9). La ganadora es el tema de la semana siguiente.</p>' +
      '<p><a class="btn" href="#/">Volver</a></p>');
  }

  /* ---------- verificación ---------- */
  function opcionesPais(sel) {
    return Object.keys(PAISES).sort(function (a, b) { return PAISES[a].localeCompare(PAISES[b]); })
      .map(function (k) { return '<option value="' + k + '"' + (sel === k ? ' selected' : '') + '>' + esc(PAISES[k]) + '</option>'; }).join('');
  }
  function vVerificar() {
    var y = S.yo, v = y.verificacion;
    if (v.estado === 'aprobada' && !(v.vence && new Date(v.vence) < new Date())) {
      return pintar('Ágora', '<h1>Tu edad está confirmada</h1><div class="panel ok">Espacio: <b>' + (v.grupo === 'adolescente' ? 'estudiantes de 14 a 17 años' : 'personas adultas') + '</b> · País: <b>' + esc(pais(v.pais)) + '</b>' + (v.modo === 'prueba' ? ' · <span class="tag warn">cuenta de prueba</span>' : '') + '</div>' +
        '<a class="btn pri full" href="' + (y.perfil ? '#/conversar' : '#/valores') + '">Continuar</a>' +
        (v.grupo === 'adulto' ? '<p class="center"><a class="btn link" href="#/colegio">¿Trabajas en un colegio? Inscríbelo</a></p>' : ''));
    }
    var html = '<h1>Confirma tu edad</h1><p>Ágora tiene dos espacios separados: uno para personas adultas y otro para estudiantes de 14 a 17 años. No pedimos cédula ni ningún documento.</p>';
    if (v.motivo) html += '<div class="panel warn">' + esc(v.motivo) + '</div>';
    html += '<div class="card hero"><h3>Tengo 18 años o más</h3>' +
      '<label class="f" for="vPais">¿En qué país vives?</label><select id="vPais"><option value="">Elige tu país</option>' + opcionesPais(v.pais || 'CHL') + '</select>' +
      '<label class="check"><input type="checkbox" id="vDecl"> <span>Declaro bajo mi responsabilidad que tengo 18 años o más. Entiendo que Ágora tiene un espacio separado para adolescentes y que mentir sobre mi edad es causa de expulsión.</span></label>' +
      '<button class="btn pri full" data-act="declarar">Confirmar</button><p class="msg" id="vMsgA"></p></div>' +
      '<div class="card"><h3>Soy estudiante (14 a 17 años)</h3><p class="muted">Pide el código de Ágora a tu profesor o profesora. Tiene esta forma: AGORA-XXXX-XXXX.</p>' +
      '<label class="f" for="vCodigo">Código de tu colegio</label><input type="text" id="vCodigo" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="AGORA-XXXX-XXXX">' +
      '<div class="row"><div class="sp"><label class="f" for="vMes">Mes en que naciste</label><select id="vMes"><option value="">Mes</option>' + MESES.map(function (x, i) { return '<option value="' + (i < 9 ? '0' : '') + (i + 1) + '">' + x + '</option>'; }).join('') + '</select></div>' +
      '<div class="sp"><label class="f" for="vAnio">Año en que naciste</label><select id="vAnio"><option value="">Año</option>' + opcionesAnio() + '</select></div></div>' +
      '<p class="hint">No guardamos tu fecha de nacimiento: solo hasta cuándo puedes usar este espacio y desde cuándo el de personas adultas.</p>' +
      '<div id="vAutCaja" hidden><label class="check"><input type="checkbox" id="vAut"> <span>Mi mamá, papá o tutor autorizó por escrito al colegio para que yo participe en Ágora.</span></label></div>' +
      '<label class="check"><input type="checkbox" id="vTeen"> <span>Confirmo que tengo entre 14 y 17 años.</span></label>' +
      '<button class="btn full" data-act="codigo">Entrar con el código</button><p class="msg" id="vMsgC"></p>' +
      '<p class="hint">¿Tu colegio no tiene código? Muéstrale a tu profesor o profesora esta página: <b>logodemocracy.tech/pages/agora.html#/colegio</b></p></div>';
    if (y.probador) html += '<h2>Modo de prueba (solo equipo)</h2><p class="muted">Las cuentas de prueba conversan solo con otras cuentas de prueba.</p><div class="row"><button class="btn" data-act="prueba" data-grupo="adulto">Probar como adulto</button><button class="btn" data-act="prueba" data-grupo="adolescente">Probar como adolescente</button></div><p class="msg" id="vMsg"></p>';
    pintar('Ágora', html);
  }

  // Mes y año de nacimiento: el servidor decide y no guarda el dato.
  var MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  function opcionesAnio() {
    var h = '', a = new Date().getFullYear();
    for (var n = a - 10; n >= a - 25; n--) h += '<option value="' + n + '">' + n + '</option>';
    return h;
  }
  function nacimiento() { var m = val('vMes'), a = val('vAnio'); return m && a ? a + '-' + m : ''; }
  function menorDe16() {
    var m = Number(val('vMes')), a = Number(val('vAnio'));
    return !!(m && a) && Date.now() < Date.UTC(a + 16, m, 1); // mismo criterio que services/agora/edad.js
  }
  function verAutorizacion() { var c = $('vAutCaja'); if (c) c.hidden = !menorDe16(); }

  /* Dónde pedir ayuda. *4141: línea del Ministerio de Salud de Chile, gratuita y a toda hora. */
  function ayudaHtml() {
    return '<div class="panel"><h3>Si necesitas ayuda ahora</h3><ul>' +
      '<li>Habla con una persona adulta de confianza: alguien de tu familia o de tu colegio.</li>' +
      '<li>En Chile, si piensas en hacerte daño, llama gratis al <b>*4141</b>, a cualquier hora.</li>' +
      '<li>En otro país, busca una línea de ayuda en <a href="https://findahelpline.com" target="_blank" rel="noopener">findahelpline.com</a>.</li>' +
      '<li>Si hay peligro inmediato, llama a los servicios de emergencia. El equipo de cuidado no atiende emergencias.</li></ul><a class="btn" href="tel:*4141">Llamar al *4141</a></div>';
  }

  /* ---------- colegios ---------- */
  function vColegio() {
    cargando('Ágora');
    api('GET', '/colegios/mio').then(function (r) {
      var c = r.colegio, y = S.yo;
      var html = '<h1>Ágora para colegios</h1>';
      if (!c) {
        html += '<p>Las y los estudiantes de 14 a 17 años solo pueden entrar a Ágora con un código de su colegio. Así nos aseguramos de que en su espacio conversen solo estudiantes.</p>' +
          '<ol class="pasos"><li><b class="n">1</b><div>Inscribes a tu colegio con tus datos de contacto.</div></li><li><b class="n">2</b><div>El equipo de LogoDemocracy revisa y aprueba la inscripción.</div></li><li><b class="n">3</b><div>Creas un código por curso y se lo das a tus estudiantes. Cada código tiene un número de usos y vence.</div></li></ol>';
        if (!(y.verificacion.estado === 'aprobada' && y.verificacion.grupo === 'adulto')) {
          html += '<div class="panel warn">Primero confirma que tienes 18 años o más.</div><a class="btn pri full" href="#/verificar">Confirmar mi edad</a>';
          return pintar('Ágora', html);
        }
        html += '<div class="card"><label class="f" for="cNombre">Nombre del colegio</label><input type="text" id="cNombre" maxlength="160">' +
          '<label class="f" for="cPais">País</label><select id="cPais">' + opcionesPais('CHL') + '</select>' +
          '<label class="f" for="cRbd">RBD<small>Código del Mineduc (en Chile). Opcional, pero ayuda a aprobar más rápido.</small></label><input type="text" id="cRbd" maxlength="20" inputmode="numeric">' +
          '<label class="f" for="cCiudad">Ciudad</label><input type="text" id="cCiudad" maxlength="80">' +
          '<label class="f" for="cEst">Número aproximado de estudiantes que participarían</label><input type="text" id="cEst" inputmode="numeric" maxlength="5">' +
          '<h3>Tus datos (responsable)</h3><label class="f" for="cRNom">Nombre completo</label><input type="text" id="cRNom" maxlength="120">' +
          '<label class="f" for="cRCargo">Cargo</label><input type="text" id="cRCargo" maxlength="120" placeholder="Ej.: profesora de Historia, director">' +
          '<label class="f" for="cRMail">Correo institucional</label><input type="text" id="cRMail" maxlength="160" inputmode="email" autocomplete="email">' +
          '<h3>Compromisos del colegio</h3><ul>' + r.compromisos.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
          '<label class="check"><input type="checkbox" id="cAcepto"> <span>Acepto estos compromisos en nombre del colegio.</span></label>' +
          '<button class="btn pri full" data-act="inscribirColegio">Enviar inscripción</button><p class="msg" id="colMsg"></p></div>';
        return pintar('Ágora', html);
      }
      html += '<div class="card hero"><h3>' + esc(c.nombre) + '</h3><p class="muted">' + esc([c.ciudad, pais(c.pais), c.rbd ? 'RBD ' + c.rbd : ''].filter(Boolean).join(' · ')) + '</p>' +
        '<span class="tag ' + (c.estado === 'aprobado' ? 'on' : 'warn') + '">' + esc({ pendiente: 'En revisión', aprobado: 'Aprobado', rechazado: 'No aprobado', suspendido: 'Suspendido' }[c.estado]) + '</span>' +
        (c.nota ? '<p class="small" style="margin-top:8px">' + esc(c.nota) + '</p>' : '') + '</div>';
      if (c.estado === 'pendiente') html += '<p>Recibimos la inscripción. Te avisaremos aquí cuando esté aprobada; normalmente toma uno o dos días hábiles.</p>';
      if (c.estado === 'aprobado') {
        html += '<p>' + r.estudiantes + ' estudiante' + (r.estudiantes === 1 ? '' : 's') + ' de tu colegio en Ágora.</p>' +
          '<h2>Crear un código para un curso</h2><div class="card"><label class="f" for="kEt">Curso</label><input type="text" id="kEt" maxlength="60" placeholder="Ej.: 3° medio B">' +
          '<div class="row"><div class="sp"><label class="f" for="kUsos">Estudiantes</label><input type="text" id="kUsos" inputmode="numeric" value="40"></div><div class="sp"><label class="f" for="kDias">Días de vigencia</label><input type="text" id="kDias" inputmode="numeric" value="14"></div></div>' +
          '<button class="btn pri full" data-act="crearCodigo" style="margin-top:12px">Crear código</button><p class="msg" id="kMsg"></p><div id="kNuevo"></div></div>' +
          '<h2>Códigos</h2>' + (r.codigos.length ? r.codigos.map(function (k) {
            return '<div class="card"><div class="row"><b>' + esc(k.etiqueta) + '</b><span class="muted small">…' + esc(k.pista) + '</span><span class="sp"></span>' +
              (k.vigente ? '<span class="tag on">Vigente</span>' : '<span class="tag">' + (k.activo ? 'Vencido o completo' : 'Desactivado') + '</span>') + '</div>' +
              '<p class="small muted" style="margin:6px 0 0">' + k.usos + ' de ' + k.maxUsos + ' usos · vence ' + esc(diaLocal(k.vence)) + '</p>' +
              (k.vigente ? '<button class="btn sm link" data-act="desactivarCodigo" data-id="' + esc(k.id) + '">Desactivar</button>' : '') +
              (k.usos ? '<button class="btn sm link" data-act="anularCodigo" data-id="' + esc(k.id) + '">Anular y sacar a quienes entraron</button>' : '') + '</div>';
          }).join('') : '<div class="empty">Aún no has creado códigos.</div>');
      }
      pintar('Ágora', html);
    }).catch(function (e) { falla('Ágora', e); });
  }

  /* ---------- valores ---------- */
  var cuestionario = null;
  function vValores() {
    var pinta = function (q) {
      cuestionario = q;
      var resp = (S.yo.respuestas || []).slice();
      S.resp = resp.length === q.items.length ? resp : q.items.map(function () { return 0; });
      var html = '<h1>Tus valores</h1><p>Te describimos brevemente a distintas personas. Para cada una, indica <b>cuánto se parece a ti</b>. No hay respuestas buenas ni malas.</p>' +
        '<p class="muted">6 = se parece muchísimo a mí · 1 = no se parece nada a mí</p>' +
        '<div class="progreso"><div class="barra"><i id="vProg" style="width:0%"></i></div><div class="hint" id="vProgT"></div></div>' +
        q.items.map(function (it, i) {
          return '<div class="item" id="it' + i + '"><div class="num">' + (i + 1) + ' de ' + q.items.length + '</div><p>' + esc(it.texto) + '</p><div class="likert" role="group" aria-label="Cuánto se parece a ti">' +
            [6, 5, 4, 3, 2, 1].map(function (v) { return '<button type="button" data-act="likert" data-i="' + i + '" data-v="' + v + '" aria-pressed="' + (S.resp[i] === v) + '" aria-label="' + esc(q.escala.filter(function (e) { return e.v === v; })[0].t) + '">' + v + '</button>'; }).join('') +
            '</div><div class="escala"><span>Muchísimo</span><span>Nada</span></div></div>';
        }).join('') +
        '<button class="btn pri full" data-act="guardarValores">Ver mi perfil de valores</button><p class="msg" id="valMsg"></p>' +
        '<p class="hint">' + esc(q.fuente) + '</p>';
      pintar('Tus valores', html);
      progreso();
    };
    if (cuestionario) return pinta(cuestionario);
    cargando('Tus valores');
    api('GET', '/valores/cuestionario').then(pinta).catch(function (e) { falla('Tus valores', e); });
  }
  function progreso() {
    var n = S.resp.filter(Boolean).length, t = S.resp.length;
    var p = $('vProg'), pt = $('vProgT');
    if (p) p.style.width = Math.round(n / t * 100) + '%';
    if (pt) pt.textContent = n + ' de ' + t + ' respondidas';
  }

  function vPerfil() {
    var p = S.yo.perfil;
    if (!p) return ir('#/valores');
    var vals = Object.keys(p.valores).sort(function (a, b) { return p.valores[b] - p.valores[a]; });
    var min = Math.min.apply(null, vals.map(function (k) { return p.valores[k]; })), max = Math.max.apply(null, vals.map(function (k) { return p.valores[k]; }));
    var w = function (x) { return max === min ? 50 : Math.round(8 + (x - min) / (max - min) * 92); };
    pintar('Tu perfil', '<h1>Tu perfil de valores</h1><p class="lead">' + esc(p.frase) + '</p>' +
      '<div class="card">' + vals.map(function (k) { return '<div class="valor"><span>' + esc(VALORES[k] || k) + '</span><div class="barra"><i style="width:' + w(p.valores[k]) + '%"></i></div></div>'; }).join('') + '</div>' +
      '<p class="muted">Las barras muestran la importancia relativa de cada valor para ti, comparada con tus otros valores. Solo tú ves este detalle: a la otra persona solo le diremos si sus valores son cercanos o distintos a los tuyos.</p>' +
      '<a class="btn pri full" href="#/conversar">Ir a conversar</a> <p class="center"><a class="btn link" href="#/valores">Quiero ajustar mis respuestas</a></p>');
  }

  /* ---------- conversar (centro) ---------- */
  function vConversar() {
    cargando('Conversar');
    Promise.all([api('GET', '/encuentro'), api('GET', '/temas'), S.yo.verificacion.grupo === 'adulto' ? api('GET', '/mesas') : Promise.resolve({ mesas: [] }), api('GET', '/conversaciones/actual')])
      .then(function (r) {
        var e = r[0], t = r[1], mesas = r[2].mesas, act = r[3];
        if (act.conversacionId) return ir('#/c/' + act.conversacionId);
        var adolescente = S.yo.verificacion.grupo === 'adolescente';
        var html = '<h1>Conversar</h1>';
        if (S.yo.verificacion.modo === 'prueba') html += '<div class="panel warn">Cuenta de prueba: solo conversas con otras cuentas de prueba.</div>';
        // Encuentro del día
        html += '<div class="card hero"><h3>' + (adolescente ? 'Encuentro de adolescentes' : 'Encuentro de hoy') + '</h3>';
        var horaChile = e.hora + ' en Chile';
        html += '<p><b>' + esc(diaLocal(e.marcas.inicio)) + ', ' + esc(horaLocal(e.marcas.inicio)) + '</b> <span class="muted">(' + esc(horaChile) + ')</span></p>';
        html += '<p class="muted">Dos conversaciones de 20 minutos sobre: <b>' + esc(e.tema) + '</b></p>';
        if (e.abierto) {
          html += '<div class="panel ok">' + (e.fase === 'sala' ? 'La sala está abierta.' : e.fase === 'pausa' ? 'Pausa entre rondas: entra para la ronda 2.' : 'El encuentro está en curso (ronda ' + e.ronda + ').') +
            ' Hay ' + e.enSala + ' persona' + (e.enSala === 1 ? '' : 's') + ' en la sala.</div>';
          html += '<button class="btn pri full" data-act="prepEncuentro" data-sug="' + esc(e.sugerenciaRonda2 || (e.modoInscrito || '')) + '">Entrar al encuentro</button>';
          if (e.sugerenciaRonda2) html += '<p class="hint">En la ronda 1 conversaste con alguien de valores ' + (e.rondaUno.relacion === 'afin' ? 'cercanos' : 'distintos') + '. Te proponemos ahora alguien ' + (e.sugerenciaRonda2 === 'afin' ? 'afín' : 'distinto') + '.</p>';
        } else {
          html += '<p class="muted">' + e.inscritos + ' persona' + (e.inscritos === 1 ? '' : 's') + ' anotada' + (e.inscritos === 1 ? '' : 's') + '. La sala abre 5 minutos antes.</p>';
          html += e.inscrito
            ? '<div class="row"><span class="tag on">Estás anotado/a</span><button class="btn sm link" data-act="desinscribir">Ya no podré</button></div>'
            : '<div class="row">' + MODOS.map(function (m) { return '<button class="btn sm" data-act="inscribir" data-modo="' + m.id + '">Me anoto · ' + esc(m.t.toLowerCase()) + '</button>'; }).join('') + '</div>';
        }
        html += '<p><a class="btn sm link" href="' + BASE + '/encuentros/' + esc(e.id) + '/ics">Agregar a mi calendario</a></p><p class="msg" id="encMsg"></p></div>';
        // Conversar ahora
        html += '<h2>Conversar ahora</h2><div class="card"><p>Tema de la semana: <b>' + esc(t.vigente.texto) + '</b></p><button class="btn pri full" data-act="prepSemana">Conversar sobre este tema</button>';
        if (!adolescente) html += '<p class="hint">¿Otro tema? Propón el tuyo y espera a que alguien se sume.</p><button class="btn full" data-act="prepPropio">Proponer mi tema</button>';
        html += '</div>' + (adolescente ? '' : '<div id="agGrupos"></div>');
        if (mesas.length) {
          html += '<h3>Personas esperando conversar sobre su tema</h3>' + mesas.map(function (m) {
            return '<div class="card"><p><b>' + esc(m.tema) + '</b></p><div class="row">' + relTag(m.relacion) + '<span class="tag">' + esc(pais(m.pais)) + '</span><span class="sp"></span><button class="btn sm pri" data-act="prepMesa" data-id="' + esc(m.id) + '" data-tema="' + esc(m.tema) + '">Conversar</button></div></div>';
          }).join('');
        }
        // Votación del tema
        if (t.votacion && t.votacion.estado === 'abierta') {
          html += '<h2>Elige el tema de la próxima semana</h2><div class="card"><p>' + t.votacion.candidatos.length + ' preguntas · cierra ' + esc(diaLocal(t.votacion.cierra)) + '</p>' +
            (t.votacion.yaVotaste ? '<span class="tag on">Ya votaste</span>' : '<a class="btn full" href="#/tema">Votar</a>') + '</div>';
        }
        html += '<p class="center"><a class="btn link" href="#/resumen">Mi mes en Ágora</a> · <a class="btn link" href="#/perfil">Mis valores</a></p>';
        pintar('Conversar', html);
        if (window.LDAgoraGrupos) LDAgoraGrupos.tarjeta($('agGrupos'));
        S.temaSemana = t.vigente.texto;
      }).catch(function (e) { falla('Conversar', e); });
  }

  /* ---------- preparar: postura, LOGOS, con quién ---------- */
  function vPreparar() {
    var p = S.prep;
    if (!p) return ir('#/conversar');
    var html = '<a class="back" href="#/conversar">← Volver</a><h1>Antes de conversar</h1>';
    if (p.tipo === 'propio') {
      html += '<label class="f" for="pTema">¿Sobre qué quieres conversar?<small>Escríbelo como una pregunta abierta.</small></label><input type="text" id="pTema" maxlength="200" value="' + esc(p.tema || '') + '" placeholder="Por ejemplo: ¿Debería ser obligatorio votar?">';
    } else {
      html += '<p>Tema: <b>' + esc(p.tema) + '</b></p>';
    }
    html += '<label class="f" for="pPostura">¿Qué piensas tú y por qué?<small>Unas pocas frases bastan. Puedes dictar con el micrófono de tu teclado.</small></label>' +
      '<textarea id="pPostura" maxlength="1500" placeholder="Yo creo que…">' + esc(p.postura || '') + '</textarea>' +
      '<button class="btn full" data-act="reconstruir">LOGOS: ¿entendí bien lo que piensas?</button><p class="msg" id="recMsg"></p><div id="recOut">' + reconHtml(p.recon) + '</div>';
    if (p.tipo !== 'mesa') {
      html += '<h2>¿Con quién quieres conversar?</h2><div class="opciones">' + MODOS.map(function (m) {
        return '<button type="button" class="opcion" data-act="modo" data-modo="' + m.id + '" aria-pressed="' + (p.modo === m.id) + '"><b>' + esc(m.t) + '</b><span>' + esc(m.d) + '</span></button>';
      }).join('') + '</div>';
      html += '<label class="f" for="pPais">¿De qué país?<small>Es una preferencia: si no hay nadie de ahí, te ofreceremos ampliar.</small></label><select id="pPais"><option value="">Cualquier país</option>' +
        Object.keys(PAISES).sort(function (a, b) { return PAISES[a].localeCompare(PAISES[b]); }).map(function (k) { return '<option value="' + k + '"' + (p.paisPref === k ? ' selected' : '') + '>' + esc(PAISES[k]) + (k === S.yo.verificacion.pais ? ' (tu país)' : '') + '</option>'; }).join('') + '</select>';
    }
    html += '<label class="f" for="pTerm">Una pregunta antes de empezar<small>' + esc(TERM) + '</small></label><input type="range" id="pTerm" min="0" max="10" step="1" value="' + (p.termAntes == null ? 5 : p.termAntes) + '"><div class="escala"><span>0</span><span id="pTermV">' + (p.termAntes == null ? 5 : p.termAntes) + '</span><span>10</span></div>';
    html += '<button class="btn pri full" data-act="entrarSala" style="margin-top:16px">Buscar a alguien</button><p class="msg" id="prepMsg"></p>';
    pintar('Antes de conversar', html);
  }
  function reconHtml(r) {
    if (!r) return '';
    return '<div class="panel"><b>' + esc(r.afirmacion) + '</b>' + (r.razones && r.razones.length ? '<ul>' + r.razones.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      (r.importa ? '<p class="muted">Lo que parece importarte: ' + esc(r.importa) + '</p>' : '') +
      (r.confirmada ? '<span class="tag on">Confirmaste que es lo que piensas</span>' : '<div class="row"><button class="btn sm pri" data-act="reconOk">Sí, es lo que pienso</button><button class="btn sm" data-act="reconNo">No del todo: lo precisaré</button></div>') + '</div>';
  }
  function guardarPrep() {
    var p = S.prep; if (!p) return;
    if ($('pTema')) p.tema = val('pTema');
    if ($('pPostura')) p.postura = val('pPostura');
    if ($('pPais')) p.paisPref = val('pPais') || null;
    if ($('pTerm')) p.termAntes = Number($('pTerm').value);
  }

  /* ---------- sala de espera ---------- */
  function vSala() {
    pintar('Buscando', '<div class="center">' + LDEspera.icono('encontrar') + '<h1>Buscando a alguien</h1><p id="salaTema" class="muted"></p><p id="salaInfo">Conectando…</p><div class="paises" id="salaPaises"></div>' +
      '<div id="salaExtra"></div><button class="btn link" data-act="salirSala">Salir de la sala</button></div>');
    var tic = function () {
      return api('GET', '/espera').then(function (r) {
        if (r.estado === 'emparejada') { parar(); return ir('#/c/' + r.conversacionId); }
        if (r.estado === 'fuera') { parar(); return ir('#/conversar'); }
        var t = $('salaTema'); if (t) t.textContent = 'Tema: ' + r.tema;
        var i = $('salaInfo');
        if (i) i.textContent = r.mismoTema > 0 ? 'Hay ' + r.mismoTema + ' persona' + (r.mismoTema === 1 ? '' : 's') + ' más sobre este tema. Buscando a alguien que calce con lo que pediste…' : (r.enSala > 1 ? 'Hay ' + r.enSala + ' personas en la sala. Esperando a alguien para este tema…' : 'Por ahora no hay nadie más. Te avisaremos aquí apenas llegue alguien.');
        var ps = $('salaPaises'); if (ps) ps.innerHTML = Object.keys(r.paises || {}).map(function (k) { return '<span class="tag">' + esc(pais(k)) + ' · ' + r.paises[k] + '</span>'; }).join('');
        var x = $('salaExtra'), h = '';
        if (r.sugerirAmpliarPais) h += '<div class="panel warn">No hay nadie de ' + esc(pais(r.paisPref)) + ' en este momento.<div class="row" style="margin-top:8px"><button class="btn sm pri" data-act="ampliar">Cualquier país</button></div></div>';
        if (r.modo !== 'sorpresa' && r.sugerirAmpliarPais === false && r.sugerirPractica) h += '<div class="panel">¿Abrir la búsqueda? <button class="btn sm" data-act="modoSorpresa">Sorpréndeme</button></div>';
        if (r.sugerirPractica) h += '<div class="panel"><b>Mientras esperas</b><p class="small">Puedes practicar con LOGOS. Es una <b>inteligencia artificial</b>, no una persona.</p><a class="btn sm" href="/pages/logos.html" target="_blank" rel="noopener">Practicar con LOGOS (IA)</a></div>';
        if (x && x.dataset.h !== h) { x.innerHTML = h; x.dataset.h = h; }
      });
    };
    tic().catch(function (e) { var i = $('salaInfo'); if (i) i.textContent = e.message; });
    cada(tic);
  }

  /* ---------- conversación ---------- */
  function vChat(id) {
    if (!S.chat || S.chat.id !== id) S.chat = { id: id, desde: -1, msgs: [], v: null, firma: '' };
    cargando('Conversación');
    var primero = true;
    var tic = function () {
      return api('GET', '/conversaciones/' + id + '?desde=' + S.chat.desde).then(function (v) {
        var C = S.chat; if (!C || C.id !== id) return;
        v.mensajes.forEach(function (m) { C.msgs.push(m); C.desde = Math.max(C.desde, m.seq); });
        // Estados de mensajes que cambian (confirmada/precisada) llegan en la siguiente vista completa.
        var etapa = v.estado === 'activa' || v.estado === 'pausada' ? 'chat' : v.estado;
        if (primero || etapa !== C.etapa) { C.etapa = etapa; C.v = v; primero = false; return pintarEtapa(v); }
        C.v = v;
        if (etapa === 'chat') actualizarChat(v);
        if (etapa === 'acuerdos') actualizarAcuerdos(v);
        if (etapa === 'cierre' || etapa === 'terminada') actualizarCierre(v);
      });
    };
    tic().catch(function (e) { falla('Conversación', e); parar(); });
    cada(tic);
  }
  function refrescarEstados() {
    // Vuelve a pedir todo para actualizar confirmaciones de reformulaciones.
    var C = S.chat; if (!C) return Promise.resolve();
    return api('GET', '/conversaciones/' + C.id + '?desde=-1').then(function (v) {
      C.msgs = v.mensajes; C.desde = v.mensajes.reduce(function (a, m) { return Math.max(a, m.seq); }, -1); C.v = v;
      if (C.etapa === 'chat') { var b = $('burbujas'); if (b) { b.innerHTML = ''; b.dataset.n = '0'; } actualizarChat(v); }
    });
  }
  function pintarEtapa(v) {
    if (v.estado === 'cancelada') {
      parar(); S.chat = null;
      return pintar('Conversación', '<h1>La conversación no empezó</h1><p>La otra persona no llegó o decidió no conversar. Si estabas en la sala, volviste a ella con tu mismo lugar.</p><a class="btn pri full" href="#/sala">Buscar a otra persona</a><p class="center"><a class="btn link" data-act="salirSala" href="#/conversar">Salir</a></p>');
    }
    if (v.estado === 'acuerdos') return pintarAcuerdos(v);
    if (v.estado === 'activa' || v.estado === 'pausada') return pintarChat(v);
    return pintarCierre(v);
  }

  function pintarAcuerdos(v) {
    pintar('Encontramos a alguien', '<h1>Encontramos a alguien</h1><div class="card"><div class="row"><span class="quien"><b>' + esc(v.otro.alias) + '</b></span><span class="tag">' + esc(pais(v.otro.pais)) + '</span></div><div style="margin-top:8px">' + relTag(v.relacion) + '</div>' +
      '<p class="muted" style="margin-top:10px">Tema: <b>' + esc(v.tema) + '</b></p>' + (v.otro.postura ? '<div class="postura-otro"><b>Lo que piensa:</b> ' + esc(v.otro.postura) + '</div>' : '') + '</div>' +
      '<h3>Antes de empezar, los acuerdos</h3>' + ACUERDOS.map(function (a, i) { return '<label class="check"><input type="checkbox" class="acu" id="acu' + i + '"> <span>' + esc(a) + '</span></label>'; }).join('') +
      '<button class="btn pri full" data-act="aceptar" disabled id="btnAceptar">Empezar la conversación</button><p class="msg" id="acuMsg"></p><p class="hint center" id="acuEstado"></p>' +
      '<p class="center"><button class="btn link" data-act="cancelarConv">No quiero conversar ahora</button></p>');
    actualizarAcuerdos(v);
  }
  function actualizarAcuerdos(v) {
    var e = $('acuEstado'); if (!e) return;
    e.textContent = v.yo.acepto ? (v.otro.acepto ? 'Empezando…' : 'Aceptaste. Esperando a ' + v.otro.alias + '…') : (v.otro.acepto ? v.otro.alias + ' ya aceptó.' : (v.otro.presente ? v.otro.alias + ' está leyendo los acuerdos.' : 'Esperando que ' + v.otro.alias + ' se conecte.'));
    if (v.yo.acepto) { var b = $('btnAceptar'); if (b) { b.disabled = true; b.textContent = 'Aceptaste los acuerdos'; } }
  }

  function pintarChat(v) {
    var html = '<div class="chat-top"><div class="sp"><div class="quien">' + esc(v.otro.alias) + ' · <span class="muted">' + esc(pais(v.otro.pais)) + '</span></div>' + relTag(v.relacion) + '</div><span class="reloj" id="reloj">--:--</span><button class="btn sm bad" data-act="reportar">Reportar</button></div>' +
      '<div id="reporte"></div><p class="muted small" style="margin:8px 0 0">Tema: <b>' + esc(v.tema) + '</b></p>' +
      (v.otro.postura ? '<details class="postura-otro"><summary>Lo que piensa ' + esc(v.otro.alias) + '</summary>' + esc(v.otro.postura) + '</details>' : '') +
      '<div class="burbujas" id="burbujas" aria-live="polite" data-n="0"></div><div id="revision"></div>' +
      '<div class="compositor"><div id="compEstado"></div><textarea id="txt" maxlength="1500" placeholder="Escribe aquí. Puedes dictar con el micrófono del teclado."></textarea>' +
      '<div id="compBotones"></div><p class="msg" id="chatMsg"></p>' +
      '<div class="row"><button class="btn sm link" data-act="terminar">Terminar y pasar al cierre</button></div></div>';
    pintar('Conversación', html);
    actualizarChat(v);
  }
  function burbuja(m, v) {
    if (m.tipo === 'sistema') return '<div class="b sistema">' + esc(m.texto) + '</div>';
    var c = 'b ' + (m.de === 'yo' ? 'yo' : 'otro') + (m.tipo === 'reformulacion' ? ' reform' : '') + (m.tipo === 'precision' ? ' precision' : '');
    var et = '';
    if (m.tipo === 'reformulacion') et = (m.de === 'yo' ? 'Lo que entendiste' : 'Lo que entendió ' + v.otro.alias) + (m.estado === 'confirmada' ? ' · confirmado ✓' : m.estado === 'precisada' ? ' · precisado' : '');
    if (m.tipo === 'precision') et = m.de === 'yo' ? 'Precisaste' : v.otro.alias + ' precisó';
    return '<div class="' + c + '">' + (et ? '<span class="et">' + esc(et) + '</span>' : '') + esc(m.texto) + '</div>';
  }
  /* Revisar antes de enviar: función nueva, se enciende en el panel de control. */
  var REVISION = {
    persona: 'Habla de la persona, no de su idea.',
    grupo: 'Atribuye lo mismo a todo un grupo.',
    intencion: 'Da por hecha una intención. Puedes preguntarla.',
    dato: 'Es un dato que se puede comprobar. Si tienes la fuente, nómbrala.'
  };
  function conRevision() { return !!(window.LDModulos && LDModulos.activo && LDModulos.activo('agora-revisar')); }
  if (window.LDModulos && LDModulos.listo) LDModulos.listo.then(function () { if (S.chat) S.chat.firma = ''; });
  function quitarRevision() { var e = $('revision'); if (e) e.innerHTML = ''; if (S.chat) S.chat.rev = null; }
  function pintarRevision(texto, r) {
    var e = $('revision'); if (!e) return;
    S.chat.rev = { original: texto, propuesta: r.propuesta };
    var obs = r.observaciones || [], h = '<div class="panel revision"><h3 tabindex="-1" id="revTit">' + (obs.length ? 'Antes de enviar' : 'No encontramos nada que revisar') + '</h3>';
    if (!obs.length) h += '<p>Puedes enviarlo tal como está.</p><button class="btn sm link" data-act="revCerrar">Cerrar</button>';
    else {
      h += '<p class="small muted">La otra persona no ve esta revisión. Tú decides qué enviar.</p>' +
        '<h4>Tu mensaje</h4><blockquote data-no-i18n>' + esc(texto) + '</blockquote>' +
        '<ul>' + obs.map(function (o) { return '<li><q data-no-i18n>' + esc(o.fragmento) + '</q><span>' + esc(REVISION[o.tipo] || '') + '</span></li>'; }).join('') + '</ul>' +
        (r.propuesta ? '<h4>Propuesta de LOGOS</h4><blockquote class="prop" data-no-i18n>' + esc(r.propuesta) + '</blockquote>' : '') +
        '<div class="row">' + (r.propuesta ? '<button class="btn sm pri" data-act="revUsar">Usar la propuesta</button>' : '') + '<button class="btn sm" data-act="revCerrar">Dejar mi mensaje</button></div>';
    }
    e.innerHTML = h + '</div>';
    e.firstChild.scrollIntoView({ block: 'start' });
    $('revTit').focus({ preventScroll: true });
  }
  function actualizarChat(v) {
    var C = S.chat, b = $('burbujas'); if (!b) return;
    var n = Number(b.dataset.n || 0);
    if (C.msgs.length > n) {
      var abajo = window.innerHeight + window.scrollY >= document.body.scrollHeight - 160;
      b.insertAdjacentHTML('beforeend', C.msgs.slice(n).map(function (m) { return burbuja(m, v); }).join(''));
      b.dataset.n = String(C.msgs.length);
      if (abajo || n === 0) window.scrollTo(0, document.body.scrollHeight);
    }
    // Reloj
    var r = $('reloj');
    if (r && v.termina) {
      var desfase = Date.now() - new Date(v.ahora).getTime();
      var resta = new Date(v.termina).getTime() - (Date.now() - desfase);
      r.textContent = mmss(resta); r.classList.toggle('poco', resta < 3 * 60000);
    }
    // Estado del compositor: solo se repinta si cambió (para no perder lo que se escribe).
    var t = v.turno || {};
    var firma = [v.estado, t.puedeResponder, t.debeReformular, t.esperandoConfirmacion, (v.porConfirmar || []).join(','), v.otro.presente, v.otro.salio].join('|');
    if (firma === C.firma) return;
    C.firma = firma;
    var est = '', bot = '';
    if (v.estado === 'pausada') {
      est = '<div class="panel warn">' + esc(v.pausa.mensaje) + '</div>' + (v.pausa.apoyo ? ayudaHtml() : '');
    } else {
      (v.porConfirmar || []).forEach(function (seq) {
        var m = C.msgs.filter(function (x) { return x.seq === seq; })[0];
        est += '<div class="confirmar"><b>' + esc(v.otro.alias) + ' resumió lo que dijiste:</b> «' + esc(m ? m.texto : '') + '»<div class="row" style="margin-top:8px"><button class="btn sm pri" data-act="confirmar" data-seq="' + seq + '">Sí, es eso</button><button class="btn sm" data-act="precisar" data-seq="' + seq + '">Quiero precisar</button></div></div>';
      });
      if (t.debeReformular) {
        est += '<div class="gate">Antes de responder, cuenta con tus palabras lo que entendiste de lo último que dijo ' + esc(v.otro.alias) + '.</div>';
        bot = '<div class="row"><button class="btn pri" data-act="enviar" data-tipo="reformulacion">Enviar lo que entendí</button><button class="btn sm" data-act="ayudaReform">Ayúdame a reformular</button></div>';
      } else if (t.esperandoConfirmacion) {
        est += '<div class="gate">Esperando que ' + esc(v.otro.alias) + ' confirme si lo entendiste bien…</div>';
        bot = '<div class="row"><button class="btn pri" disabled>Enviar</button></div>';
      } else {
        bot = '<div class="row"><button class="btn pri" data-act="enviar" data-tipo="mensaje">Enviar</button><button class="btn sm" data-act="ayudaValores">Decirlo desde lo que le importa</button>' + (conRevision() ? '<button class="btn sm" data-act="revisar">Revisar antes de enviar</button>' : '') + '</div>';
      }
      if (!v.otro.presente) est += '<div class="escribiendo">' + esc(v.otro.alias) + ' no está conectado/a en este momento.</div>';
    }
    var ce = $('compEstado'), cb = $('compBotones');
    if (v.estado === 'pausada' || t.debeReformular || t.esperandoConfirmacion) quitarRevision();
    if (ce) ce.innerHTML = est; if (cb) cb.innerHTML = bot;
    var tx = $('txt'); if (tx) tx.disabled = v.estado === 'pausada';
  }

  function pintarCierre(v) {
    if (v.yo.cierreHecho) return actualizarCierre(v, true);
    if (v.otro.salio) { parar(); return pintar('Conversación', '<h1>La conversación terminó</h1><p>La otra persona salió de la conversación.</p><a class="btn pri full" href="#/conversar">Volver</a>'); }
    var html = '<h1>Cierre</h1><p>La conversación con <b>' + esc(v.otro.alias) + '</b> terminó. Para cerrar, una sola pregunta importante:</p>' +
      '<label class="f" for="steel">¿Qué es lo mejor de lo que dijo ' + esc(v.otro.alias) + '?<small>Escríbelo como lo diría alguien que está de acuerdo con esa postura. ' + esc(v.otro.alias) + ' podrá decir si fue fiel.</small></label>' +
      '<textarea id="steel" maxlength="1200" placeholder="Lo más valioso de su postura es…"></textarea>' +
      '<label class="check"><input type="checkbox" id="pensar"> <span>Esta conversación me hizo pensar.</span></label>' +
      '<label class="f" for="term2">Y la misma pregunta del inicio<small>' + esc(TERM) + '</small></label><input type="range" id="term2" min="0" max="10" step="1" value="5"><div class="escala"><span>0</span><span id="term2V">5</span><span>10</span></div>' +
      '<button class="btn pri full" data-act="cerrar">Terminar</button><p class="msg" id="cieMsg"></p>';
    pintar('Cierre', html);
  }
  function actualizarCierre(v, forzar) {
    var cont = $('cierreFin');
    if (!v.yo.cierreHecho) return;
    var html = '<h1>Gracias por conversar</h1>';
    if (v.otro.steelmanSobreTi && !v.yo.fidelidadDada) {
      html += '<div class="card"><p><b>' + esc(v.otro.alias) + ' escribió lo mejor de lo que dijiste:</b></p><p>«' + esc(v.otro.steelmanSobreTi) + '»</p><p>¿Qué tan fiel es a lo que piensas?</p><div class="likert" style="grid-template-columns:repeat(5,1fr)">' +
        [1, 2, 3, 4, 5].map(function (n) { return '<button data-act="fidelidad" data-v="' + n + '">' + n + '</button>'; }).join('') + '</div><div class="escala"><span>Nada fiel</span><span>Muy fiel</span></div></div>';
    } else if (v.yo.fidelidadDada) {
      html += '<div class="panel ok">Gracias. Le contaremos a ' + esc(v.otro.alias) + ' cuán fiel fue su resumen solo en su resumen mensual, sin detalles.</div>';
    } else if (!v.otro.salio) {
      html += '<p class="muted">Cuando ' + esc(v.otro.alias) + ' termine su cierre, podrás ver lo que escribió sobre tu postura.</p>';
    }
    html += '<p>Esta conversación fue única: no podrán volver a coincidir.</p><a class="btn pri full" href="#/conversar">Volver</a><p class="center"><a class="btn link" href="#/resumen">Mi mes en Ágora</a></p>';
    if (v.estado === 'terminada') parar(); // ya no cambiará nada más
    if (!cont || forzar) { pintar('Cierre', '<div id="cierreFin">' + html + '</div>'); return; }
    if (cont.dataset.h !== html) { cont.innerHTML = html; cont.dataset.h = html; }
  }

  /* ---------- tema de la semana (votación cuadrática) ---------- */
  function vTema() {
    cargando('Tema de la semana');
    api('GET', '/temas').then(function (t) {
      var v = t.votacion;
      if (!v) return pintar('Tema de la semana', '<h1>Tema de la semana</h1><p>Esta semana se conversa sobre: <b>' + esc(t.vigente.texto) + '</b></p><p class="muted">Aún no hay preguntas para votar el tema de la próxima semana.</p><a class="btn" href="#/conversar">Volver</a>');
      S.voto = S.voto && S.voto.id === v.id ? S.voto : { id: v.id, votos: {} };
      var html = '<a class="back" href="#/conversar">← Volver</a><h1>Elige el tema de la próxima semana</h1>';
      if (v.estado === 'cerrada') {
        html += '<div class="panel ok">Ganó: <b>' + esc(v.ganador) + '</b></div>' + (v.resultado ? v.resultado.opciones.map(function (o) { return '<div class="cand"><span>' + esc(o.texto) + '</span><b>' + o.votos + '</b></div>'; }).join('') + '<p class="hint">Participaron ' + v.resultado.participantes + ' personas. Huella del conteo: ' + esc(v.resultado.huella.slice(0, 16)) + '…</p>' : '');
      } else if (v.yaVotaste) {
        html += '<div class="panel ok">Ya votaste. El resultado se conoce el domingo a medianoche (hora de Chile).</div>';
      } else {
        html += '<p>Tienes <b>' + v.creditos + ' créditos</b>. Un voto cuesta 1, dos votos a la misma pregunta cuestan 4 y tres cuestan 9. Así puedes mostrar cuánto te importa algo, sin que nadie acapare.</p>' +
          '<div class="card"><div id="cands"></div><p style="margin-top:12px">Créditos usados: <b id="usados">0</b> de ' + v.creditos + '</p><div class="barra"><i id="usadosB" style="width:0%"></i></div></div>' +
          '<button class="btn pri full" data-act="votar">Votar</button><p class="msg" id="votoMsg"></p>';
      }
      pintar('Tema de la semana', html);
      S.votacion = v;
      if (v.estado === 'abierta' && !v.yaVotaste) pintarCands();
    }).catch(function (e) { falla('Tema de la semana', e); });
  }
  function pintarCands() {
    var v = S.votacion, c = $('cands'); if (!c) return;
    var usados = 0;
    c.innerHTML = v.candidatos.map(function (o) {
      var n = S.voto.votos[o.id] || 0; usados += n * n;
      return '<div class="cand"><span>' + esc(o.texto) + '</span><div class="stepper"><button data-act="menos" data-id="' + esc(o.id) + '" aria-label="Quitar un voto">−</button><b>' + n + '</b><button data-act="mas" data-id="' + esc(o.id) + '" aria-label="Agregar un voto">+</button></div></div>';
    }).join('');
    $('usados').textContent = usados;
    $('usadosB').style.width = Math.min(100, usados / v.creditos * 100) + '%';
  }

  /* ---------- resumen mensual ---------- */
  function vResumen() {
    cargando('Mi mes');
    api('GET', '/resumen').then(function (r) {
      var html = '<a class="back" href="#/conversar">← Volver</a><h1>Tu mes en Ágora</h1>';
      if (!r.conversaciones) html += '<div class="empty">Este mes aún no has conversado. Cuando lo hagas, aquí verás lo que pasó en tus conversaciones.</div>';
      else {
        html += '<div class="cifras">' +
          '<div class="cifra"><b>' + r.conversaciones + '</b><span>conversaciones</span></div>' +
          '<div class="cifra"><b>' + r.distintas + '</b><span>con valores distintos a los tuyos</span></div>' +
          '<div class="cifra"><b>' + r.paises.length + '</b><span>' + (r.paises.length === 1 ? 'país' : 'países') + (r.paises.length ? ': ' + esc(r.paises.map(pais).join(', ')) : '') + '</span></div>' +
          (r.fidelidadRecibida != null ? '<div class="cifra"><b>' + r.fidelidadRecibida + ' / 5</b><span>qué tan fiel fue tu resumen de la otra postura, según la otra persona</span></div>' : '') +
          '<div class="cifra"><b>' + r.hicistePensar + '</b><span>personas dijeron que las hiciste pensar</span></div>' +
          (r.termometro != null ? '<div class="cifra"><b>' + (r.termometro > 0 ? '+' : '') + r.termometro + '</b><span>cambio en cuán cercano/a te sientes de quienes piensan distinto</span></div>' : '') + '</div>';
      }
      html += '<p class="hint">Sin rachas ni puntos: esto es solo para ti.</p>';
      pintar('Mi mes', html);
    }).catch(function (e) { falla('Mi mes', e); });
  }

  /* ---------- equipo de cuidado ---------- */
  function vEquipo() {
    if (!S.yo.moderador) return ir('#/');
    cargando('Equipo');
    Promise.all([api('GET', '/equipo/alertas'), api('GET', '/equipo/temas'), api('GET', '/equipo/colegios')]).then(function (r) {
      var al = r[0], te = r[1], co = r[2];
      var html = '<h1>Equipo de cuidado</h1>';
      html += '<h2>Colegios (' + co.pendientes + ' por revisar)</h2>' + (co.colegios.length ? co.colegios.map(function (c) {
        var acc = c.estado === 'pendiente' ? ['aprobar', 'rechazar'] : c.estado === 'aprobado' ? ['suspender'] : ['reactivar'];
        return '<div class="card"><div class="row"><b>' + esc(c.nombre) + '</b><span class="sp"></span><span class="tag ' + (c.estado === 'aprobado' ? 'on' : 'warn') + '">' + esc(c.estado) + '</span></div>' +
          '<p class="small muted" style="margin:6px 0">' + esc([c.ciudad, pais(c.pais), c.rbd ? 'RBD ' + c.rbd : 'sin RBD', c.estudiantesEstimados ? c.estudiantesEstimados + ' estudiantes' : ''].filter(Boolean).join(' · ')) + '</p>' +
          '<p class="small">' + esc(c.responsable.nombre) + ' · ' + esc(c.responsable.cargo) + ' · ' + esc(c.responsable.correo) + '</p>' +
          '<div class="row">' + acc.map(function (x) { return '<button class="btn sm' + (x === 'suspender' || x === 'rechazar' ? ' bad' : ' pri') + '" data-act="resolverColegio" data-id="' + esc(c.id) + '" data-accion="' + x + '">' + x[0].toUpperCase() + x.slice(1) + '</button>'; }).join('') + '</div></div>';
      }).join('') : '<div class="empty">Aún no hay colegios inscritos.</div>');
      html += '<h2>Alertas abiertas (' + al.abiertas + ')</h2>';
      html += al.alertas.length ? al.alertas.map(function (a) {
        return '<div class="card"><div class="row"><span class="tag ' + (a.tipo === 'reporte' ? 'warn' : '') + '">' + esc(a.tipo) + '</span><span class="tag">' + esc(a.categoria) + '</span><span class="tag">' + esc(a.grupo === 'adolescente' ? 'adolescentes' : 'adultos') + '</span>' + (a.conversacion && a.conversacion.prueba ? '<span class="tag warn">prueba</span>' : '') + (a.urgente ? '<span class="tag warn">urgente</span>' : '') + '<span class="sp"></span><span class="small muted">' + esc(new Date(a.fecha).toLocaleString()) + '</span></div>' +
          '<p style="margin-top:8px">' + esc(a.explicacion || '(sin detalle)') + '</p><p class="small muted">Tema: ' + esc(a.conversacion ? a.conversacion.tema : '') + ' · Señalado: ' + esc(a.señalado || '—') + ' · Conversación: ' + esc(a.conversacion ? a.conversacion.estado : '') + '</p>' +
          '<div class="row"><button class="btn sm" data-act="verConv" data-id="' + esc(a.conversacionId) + '">Leer conversación</button>' +
          ['reanudar', 'cerrar', 'suspender', 'descartar'].map(function (x) { return '<button class="btn sm' + (x === 'suspender' ? ' bad' : '') + '" data-act="resolver" data-id="' + esc(a.id) + '" data-accion="' + x + '">' + x[0].toUpperCase() + x.slice(1) + '</button>'; }).join('') + '</div><div id="conv-' + esc(a.conversacionId) + '"></div></div>';
      }).join('') : '<div class="empty">No hay alertas abiertas.</div>';
      html += '<p class="msg" id="eqMsg"></p><h2>Temas de la semana</h2><p class="muted">Propón entre 3 y 5 preguntas abiertas y neutrales, una por línea. Lo que se vota en una semana es el tema de la semana siguiente.</p>';
      html += te.temas.map(function (x) {
        var k = x.semana + '-' + x.grupo;
        return '<div class="card"><h3>' + esc(x.semana) + (x.semana === te.semanaActual ? ' (esta semana)' : '') + ' · ' + (x.grupo === 'adolescente' ? 'adolescentes' : 'adultos') + '</h3>' +
          (x.votacion ? '<p class="small">' + esc(x.votacion.estado) + (x.votacion.ganador ? ' · ganó: ' + esc(x.votacion.ganador) : '') + '</p><ul>' + x.votacion.candidatos.map(function (c) { return '<li>' + esc(c.texto) + '</li>'; }).join('') + '</ul>' : '<p class="muted small">Sin preguntas.</p>') +
          (x.semana >= te.semanaActual && (!x.votacion || x.votacion.estado === 'abierta') ? '<textarea id="tm-' + esc(k) + '" placeholder="Una pregunta por línea">' + esc(x.votacion ? x.votacion.candidatos.map(function (c) { return c.texto; }).join('\n') : '') + '</textarea><button class="btn sm" data-act="proponer" data-semana="' + esc(x.semana) + '" data-grupo="' + esc(x.grupo) + '">Guardar preguntas</button><p class="msg" id="tmm-' + esc(k) + '"></p>' : '') + '</div>';
      }).join('');
      pintar('Equipo', html);
    }).catch(function (e) { falla('Equipo', e); });
  }

  /* ---------- acciones ---------- */
  function alClic(ev) {
    var b = ev.target.closest('[data-act]'); if (!b || !root.contains(b)) return;
    var a = b.dataset.act;
    if (b.tagName === 'A' && a !== 'salirSala') return;
    ev.preventDefault();
    var C = S.chat;
    switch (a) {
      case 'recargar': render(); break;
      case 'login': pedirSesion(); break;
      case 'declarar': {
        if (!val('vPais')) { mensaje('vMsgA', 'Elige tu país.', 'err'); break; }
        if (!$('vDecl').checked) { mensaje('vMsgA', 'Marca la declaración para continuar.', 'err'); break; }
        accion(b, 'vMsgA', function () { return api('POST', '/verificacion/adulto', { acepto: true, pais: val('vPais') }).then(function (y) { S.yo = y; ir(y.perfil ? '#/conversar' : '#/valores'); }); });
        break;
      }
      case 'codigo': {
        if (!val('vCodigo')) { mensaje('vMsgC', 'Escribe el código de tu colegio.', 'err'); break; }
        if (!$('vTeen').checked) { mensaje('vMsgC', 'Confirma que tienes entre 14 y 17 años.', 'err'); break; }
        if (!nacimiento()) { mensaje('vMsgC', 'Elige el mes y el año en que naciste.', 'err'); break; }
        if (menorDe16() && !$('vAut').checked) { mensaje('vMsgC', 'Si tienes menos de 16 años, necesitas la autorización de tu mamá, papá o tutor.', 'err'); break; }
        accion(b, 'vMsgC', function () { return api('POST', '/verificacion/codigo', { codigo: val('vCodigo'), nacimiento: nacimiento(), autorizacion: menorDe16() && $('vAut').checked, acepto: true }).then(function (y) { S.yo = y; ir(y.perfil ? '#/conversar' : '#/valores'); }); });
        break;
      }
      case 'inscribirColegio': {
        if (!$('cAcepto').checked) { mensaje('colMsg', 'Para enviar la inscripción, acepta los compromisos.', 'err'); break; }
        accion(b, 'colMsg', function () {
          return api('POST', '/colegios', { nombre: val('cNombre'), pais: val('cPais'), rbd: val('cRbd'), ciudad: val('cCiudad'), estudiantes: Number(val('cEst')) || null, acepto: true,
            responsable: { nombre: val('cRNom'), cargo: val('cRCargo'), correo: val('cRMail') } }).then(function () { S.yo = null; vColegio(); });
        }, 'Enviando…');
        break;
      }
      case 'crearCodigo': accion(b, 'kMsg', function () {
        return api('POST', '/colegios/codigos', { etiqueta: val('kEt'), usos: Number(val('kUsos')) || 40, dias: Number(val('kDias')) || 14 }).then(function (r) {
          vColegio();
          setTimeout(function () {
            var n = $('kNuevo'); if (!n) return;
            n.innerHTML = '<div class="panel ok"><p>Código para <b>' + esc(r.detalle.etiqueta) + '</b>:</p><p class="big" style="font-size:26px;letter-spacing:1px">' + esc(r.codigo) + '</p>' +
              '<p class="small">Cópialo ahora: por seguridad no lo volveremos a mostrar. Sirve para ' + r.detalle.maxUsos + ' estudiantes hasta el ' + esc(diaLocal(r.detalle.vence)) + '.</p>' +
              '<button class="btn sm" data-act="copiar" data-txt="' + esc(r.codigo) + '">Copiar</button></div>';
            n.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 400);
        });
      }); break;
      case 'copiar': try { navigator.clipboard.writeText(b.dataset.txt); b.textContent = 'Copiado ✓'; } catch (e) { prompt('Copia el código:', b.dataset.txt); } break;
      case 'desactivarCodigo': if (confirm('¿Desactivar este código? Las y los estudiantes que ya entraron siguen en Ágora; nadie más podrá usarlo.')) api('DELETE', '/colegios/codigos/' + b.dataset.id).then(vColegio).catch(function (e) { alert(e.message); }); break;
      case 'anularCodigo': if (confirm('¿Anular este código? Todas las personas que entraron con él pierden el acceso y necesitarán uno nuevo. Úsalo si el código llegó a alguien que no corresponde.')) api('DELETE', '/colegios/codigos/' + b.dataset.id + '?sacar=1').then(vColegio).catch(function (e) { alert(e.message); }); break;
      case 'resolverColegio': {
        var nt = b.dataset.accion === 'aprobar' ? '' : (prompt('Nota para el colegio (opcional):') || '');
        if (b.dataset.accion === 'suspender' && !confirm('Suspender desactiva todos sus códigos y saca a sus estudiantes de Ágora. ¿Continuar?')) break;
        accion(b, 'eqMsg', function () { return api('POST', '/equipo/colegios/' + b.dataset.id, { accion: b.dataset.accion, nota: nt }).then(vEquipo); });
        break;
      }
      case 'prueba': accion(b, 'vMsg', function () { return api('POST', '/verificacion/prueba', { grupo: b.dataset.grupo }).then(function (y) { S.yo = y; ir(y.perfil ? '#/conversar' : '#/valores'); }); }); break;
      case 'likert': {
        var i = Number(b.dataset.i); S.resp[i] = Number(b.dataset.v);
        [].forEach.call(b.parentNode.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        var it = $('it' + i); if (it) it.classList.remove('falta');
        progreso();
        var sig = $('it' + (i + 1)); if (sig && !S.resp[i + 1]) sig.scrollIntoView({ behavior: 'smooth', block: 'center' });
        break;
      }
      case 'guardarValores': {
        var f = S.resp.indexOf(0);
        if (f >= 0) { mensaje('valMsg', 'Falta responder la pregunta ' + (f + 1) + '.', 'err'); var it2 = $('it' + f); if (it2) { it2.classList.add('falta'); it2.scrollIntoView({ behavior: 'smooth', block: 'center' }); } break; }
        accion(b, 'valMsg', function () { return api('POST', '/valores', { respuestas: S.resp }).then(function (y) { S.yo = y; ir('#/perfil'); }); }, 'Calculando…');
        break;
      }
      case 'inscribir': accion(b, 'encMsg', function () { return api('POST', '/encuentro/inscripcion', { modo: b.dataset.modo }).then(vConversar); }); break;
      case 'desinscribir': accion(b, 'encMsg', function () { return api('DELETE', '/encuentro/inscripcion').then(vConversar); }); break;
      case 'prepEncuentro': S.prep = { tipo: 'encuentro', tema: S.temaSemana, modo: b.dataset.sug || 'sorpresa' }; ir('#/preparar'); break;
      case 'prepSemana': S.prep = { tipo: 'semana', tema: S.temaSemana, modo: null }; ir('#/preparar'); break;
      case 'prepPropio': S.prep = { tipo: 'propio', tema: '', modo: null }; ir('#/preparar'); break;
      case 'prepMesa': S.prep = { tipo: 'mesa', tema: b.dataset.tema, mesaId: b.dataset.id, modo: 'sorpresa' }; ir('#/preparar'); break;
      case 'modo': guardarPrep(); S.prep.modo = b.dataset.modo; [].forEach.call(document.querySelectorAll('.opcion'), function (x) { x.setAttribute('aria-pressed', String(x === b)); }); break;
      case 'reconstruir': {
        guardarPrep();
        accion(b, 'recMsg', function () {
          return api('POST', '/postura/reconstruir', { tema: S.prep.tema, postura: S.prep.postura }).then(function (r) { S.prep.recon = r; $('recOut').innerHTML = reconHtml(r); });
        }, 'LOGOS está leyendo…');
        break;
      }
      case 'reconOk': S.prep.recon.confirmada = true; $('recOut').innerHTML = reconHtml(S.prep.recon); break;
      case 'reconNo': S.prep.recon = null; $('recOut').innerHTML = ''; var pp = $('pPostura'); if (pp) pp.focus(); mensaje('recMsg', 'Precisa lo que piensas y vuelve a pedirle a LOGOS que lo resuma.', 'ok'); break;
      case 'entrarSala': {
        guardarPrep();
        var p = S.prep;
        if (!p.modo) { mensaje('prepMsg', 'Elige con quién quieres conversar.', 'err'); break; }
        if (p.tipo === 'propio' && p.tema.length < 6) { mensaje('prepMsg', 'Escribe el tema sobre el que quieres conversar.', 'err'); break; }
        accion(b, 'prepMsg', function () {
          return api('POST', '/espera', { tipoTema: p.tipo, tema: p.tema, mesaId: p.mesaId, modo: p.modo, paisPref: p.paisPref, postura: p.postura, reconstruccion: p.recon && p.recon.confirmada ? p.recon : null, termAntes: p.termAntes })
            .then(function (r) { ir(r.estado === 'emparejada' ? '#/c/' + r.conversacionId : '#/sala'); });
        }, 'Entrando…');
        break;
      }
      case 'ampliar': api('PATCH', '/espera', { paisPref: null }).catch(function () {}); break;
      case 'modoSorpresa': api('PATCH', '/espera', { modo: 'sorpresa' }).catch(function () {}); break;
      case 'salirSala': parar(); api('DELETE', '/espera').catch(function () {}).then(function () { ir('#/conversar'); }); break;
      case 'aceptar': accion(b, 'acuMsg', function () { return api('POST', '/conversaciones/' + C.id + '/acuerdos'); }); break;
      case 'cancelarConv': parar(); api('POST', '/conversaciones/' + C.id + '/terminar').catch(function () {}).then(function () { S.chat = null; ir('#/conversar'); }); break;
      case 'enviar': {
        var tx = val('txt');
        if (tx.length < 2) { mensaje('chatMsg', 'Escribe algo antes de enviar.', 'err'); break; }
        accion(b, 'chatMsg', function () {
          return api('POST', '/conversaciones/' + C.id + '/mensajes', { tipo: b.dataset.tipo, texto: tx }).then(function () { $('txt').value = ''; quitarRevision(); C.firma = ''; return refrescarEstados(); });
        }, 'Enviando…');
        break;
      }
      case 'confirmar': accion(b, 'chatMsg', function () { return api('POST', '/conversaciones/' + C.id + '/confirmar', { seq: Number(b.dataset.seq), ok: true }).then(function () { C.firma = ''; return refrescarEstados(); }); }); break;
      case 'precisar': {
        var pr = prompt('¿Qué quieres precisar? Escribe lo que faltó o lo que no era así.');
        if (!pr) break;
        accion(b, 'chatMsg', function () { return api('POST', '/conversaciones/' + C.id + '/confirmar', { seq: Number(b.dataset.seq), ok: false, precision: pr }).then(function () { C.firma = ''; return refrescarEstados(); }); });
        break;
      }
      case 'ayudaReform': accion(b, 'chatMsg', function () { return api('POST', '/conversaciones/' + C.id + '/ayuda', { tipo: 'reformular' }).then(function (r) { if (r.borrador) $('txt').value = r.borrador; mensaje('chatMsg', 'LOGOS propuso un borrador. Ajústalo con tus palabras antes de enviarlo.', 'ok'); }); }, 'LOGOS…'); break;
      case 'ayudaValores': {
        var bo = val('txt');
        if (bo.length < 5) { mensaje('chatMsg', 'Escribe primero lo que quieres decir; LOGOS te ayudará a decirlo desde lo que le importa a la otra persona.', 'err'); break; }
        accion(b, 'chatMsg', function () { return api('POST', '/conversaciones/' + C.id + '/ayuda', { tipo: 'valores', texto: bo }).then(function (r) { if (r.propuesta) { $('txt').value = r.propuesta; mensaje('chatMsg', 'Esta es una propuesta de LOGOS. Revísala: tiene que seguir diciendo lo que tú piensas.', 'ok'); } }); }, 'LOGOS…');
        break;
      }
      case 'revisar': {
        var mio = val('txt');
        if (mio.length < 5) { mensaje('chatMsg', 'Escribe primero lo que quieres decir.', 'err'); break; }
        quitarRevision();
        accion(b, 'chatMsg', function () { return api('POST', '/revisar/' + C.id, { texto: mio }).then(function (r) { if (S.chat === C) pintarRevision(mio, r); }); }, 'Revisando…');
        break;
      }
      case 'revUsar': {
        if (!C.rev) break;
        var antes = $('txt').value; $('txt').value = C.rev.propuesta; quitarRevision(); C.rev = { original: antes };
        $('revision').innerHTML = '<div class="panel revision"><p>La propuesta está en tu mensaje. Ajústala con tus palabras antes de enviarla.</p><button class="btn sm" data-act="revVolver">Volver a mi mensaje</button></div>';
        $('txt').focus();
        break;
      }
      case 'revVolver': if (C.rev) $('txt').value = C.rev.original; quitarRevision(); $('txt').focus(); break;
      case 'revCerrar': quitarRevision(); $('txt').focus(); break;
      case 'terminar': if (confirm('¿Terminar la conversación y pasar al cierre?')) api('POST', '/conversaciones/' + C.id + '/terminar').catch(function () {}); break;
      case 'reportar': {
        var rp = $('reporte'); if (!rp) break;
        rp.innerHTML = '<div class="panel bad"><h3>Reportar y salir</h3><p class="small">La conversación termina de inmediato y el equipo de cuidado la revisa. La otra persona no podrá volver a contactarte.</p>' +
          Object.keys(MOTIVOS).map(function (k, i) { return '<label class="check"><input type="radio" name="motivo" value="' + k + '"' + (i === 0 ? ' checked' : '') + '> <span>' + esc(MOTIVOS[k]) + '</span></label>'; }).join('') +
          '<label class="f" for="repDet">Si quieres, cuéntanos qué pasó<small>Opcional</small></label><textarea id="repDet" maxlength="600"></textarea>' +
          '<div class="row" style="margin-top:8px"><button class="btn bad" data-act="reportarOk">Reportar y salir</button><button class="btn link" data-act="reportarNo">Cancelar</button></div></div>';
        rp.scrollIntoView({ behavior: 'smooth', block: 'center' });
        break;
      }
      case 'reportarNo': { var rp2 = $('reporte'); if (rp2) rp2.innerHTML = ''; break; }
      case 'reportarOk': {
        var sel = document.querySelector('input[name="motivo"]:checked');
        var motivo = sel ? sel.value : 'otro', det = val('repDet');
        parar();
        accion(b, 'chatMsg', function () {
          return api('POST', '/conversaciones/' + C.id + '/reportar', { motivo: motivo, texto: det }).then(function () {
            S.chat = null;
            pintar('Gracias', '<h1>Saliste de la conversación</h1><div class="panel ok">Gracias por avisarnos. El equipo de cuidado revisará la conversación. La otra persona no puede volver a contactarte.</div>' + ayudaHtml() + '<a class="btn pri full" href="#/conversar">Volver</a>');
          });
        }, 'Saliendo…');
        break;
      }
      case 'cerrar': {
        var st = val('steel');
        if (st.length < 10) { mensaje('cieMsg', 'Escribe al menos una frase con lo mejor de lo que dijo la otra persona.', 'err'); break; }
        accion(b, 'cieMsg', function () {
          return api('POST', '/conversaciones/' + C.id + '/cierre', { steelman: st, meHizoPensar: $('pensar').checked, termDespues: Number($('term2').value) }).then(function () { C.v.yo.cierreHecho = true; actualizarCierre(C.v, true); });
        }, 'Guardando…');
        break;
      }
      case 'fidelidad': api('POST', '/conversaciones/' + C.id + '/fidelidad', { valor: Number(b.dataset.v) }).then(function () { C.v.yo.fidelidadDada = true; actualizarCierre(C.v, true); }).catch(function (e) { alert(e.message); }); break;
      case 'mas': case 'menos': {
        var id = b.dataset.id, v = S.votacion, n = S.voto.votos[id] || 0;
        n = a === 'mas' ? n + 1 : Math.max(0, n - 1);
        if (n > v.maxVotosPorOpcion) n = v.maxVotosPorOpcion;
        var prueba = Object.assign({}, S.voto.votos); prueba[id] = n;
        var costo = Object.keys(prueba).reduce(function (s, k) { return s + prueba[k] * prueba[k]; }, 0);
        if (costo > v.creditos) { mensaje('votoMsg', 'No te alcanzan los créditos: quita votos de otra pregunta.', 'err'); break; }
        mensaje('votoMsg', '');
        S.voto.votos = prueba; pintarCands();
        break;
      }
      case 'votar': {
        var asig = Object.keys(S.voto.votos).filter(function (k) { return S.voto.votos[k] > 0; }).map(function (k) { return { opcionId: k, votos: S.voto.votos[k] }; });
        if (!asig.length) { mensaje('votoMsg', 'Pon al menos un voto.', 'err'); break; }
        accion(b, 'votoMsg', function () { return api('POST', '/temas/' + S.votacion.id + '/votar', { asignacion: asig }).then(function (r) { pintar('Tema de la semana', '<h1>¡Listo!</h1><div class="panel ok">Tu voto quedó registrado de forma anónima.</div><p>Tu comprobante: <b>' + esc(r.recibo) + '</b></p><p class="muted">Guárdalo si quieres verificar después que tu voto se contó.</p><a class="btn pri full" href="#/conversar">Volver</a>'); }); });
        break;
      }
      case 'verConv': api('GET', '/equipo/conversaciones/' + b.dataset.id).then(function (c) {
        var d = $('conv-' + b.dataset.id); if (!d) return;
        d.innerHTML = '<div class="panel" style="max-height:360px;overflow:auto">' + c.mensajes.map(function (m) { return '<p class="small"><b>' + esc(m.de) + '</b> <span class="muted">(' + esc(m.tipo) + ')</span>: ' + esc(m.texto) + '</p>'; }).join('') + '</div>';
      }).catch(function (e) { mensaje('eqMsg', e.message, 'err'); }); break;
      case 'resolver': {
        if (b.dataset.accion === 'suspender' && !confirm('¿Suspender la participación de la persona señalada?')) break;
        var nota = prompt('Nota para el registro (opcional):') || '';
        accion(b, 'eqMsg', function () { return api('POST', '/equipo/alertas/' + b.dataset.id, { accion: b.dataset.accion, nota: nota }).then(vEquipo); });
        break;
      }
      case 'proponer': {
        var key = b.dataset.semana + '-' + b.dataset.grupo;
        accion(b, 'tmm-' + key, function () { return api('POST', '/equipo/temas', { semana: b.dataset.semana, grupo: b.dataset.grupo, candidatos: val('tm-' + key).split('\n') }).then(function () { mensaje('tmm-' + key, 'Guardado.', 'ok'); }); });
        break;
      }
    }
  }
  function alCambiar(ev) {
    if (ev.target.id === 'vMes' || ev.target.id === 'vAnio') verAutorizacion();
    var t = ev.target;
    if (t.classList && t.classList.contains('acu')) { var bt = $('btnAceptar'); if (bt && !(S.chat && S.chat.v && S.chat.v.yo.acepto)) bt.disabled = [].some.call(document.querySelectorAll('.acu'), function (x) { return !x.checked; }); }
    if (t.id === 'pTerm') $('pTermV').textContent = t.value;
    if (t.id === 'term2') $('term2V').textContent = t.value;
  }

  /* ---------- enrutador ---------- */
  function render() {
    parar();
    var h = (location.hash || '#/').replace(/^#\/?/, '');
    var partes = h.split('/'), vista = partes[0] || 'inicio';
    marcarSidebar(vista === 'c' || vista === 'g' || vista === 'sala' || vista === 'preparar' ? 'conversar' : vista);
    if (vista === 'como') return vComo();
    if (vista === 'colegio' && !sesion()) return pintar('Ágora', '<h1>Ágora para colegios</h1><p>Para inscribir a tu colegio, inicia sesión con tu cuenta.</p><button class="btn pri full" data-act="login">Iniciar sesión</button>');
    if (!sesion()) { S.yo = null; return vInicio(); }
    cargando('Ágora');
    (S.yo ? Promise.resolve(S.yo) : cargarYo()).then(function (y) {
      marcarSidebar(vista === 'c' || vista === 'g' || vista === 'sala' || vista === 'preparar' ? 'conversar' : vista);
      var falta = pasoPendiente(y);
      if (vista === 'inicio') return vInicio();
      if (vista === 'verificar') return vVerificar();
      if (vista === 'colegio') return vColegio();
      if (vista === 'equipo') return vEquipo();
      if (falta === 'verificar' || falta === 'suspendida') return vista === 'inicio' ? vInicio() : ir(falta === 'verificar' ? '#/verificar' : '#/');
      if (vista === 'valores') return vValores();
      if (falta === 'valores') return ir('#/valores');
      if (vista === 'perfil') return vPerfil();
      if (vista === 'conversar') return vConversar();
      if (vista === 'preparar') return vPreparar();
      if (vista === 'sala') return vSala();
      if (vista === 'c' && partes[1]) return vChat(partes[1]);
      if (vista === 'g' && window.LDAgoraGrupos) return LDModulos.listo.then(function () {
        if (!LDAgoraGrupos.activa() || y.verificacion.grupo !== 'adulto') return ir('#/conversar');
        return partes[1] ? LDAgoraGrupos.ver(partes[1]) : LDAgoraGrupos.preparar();
      });
      if (vista === 'tema') return vTema();
      if (vista === 'resumen') return vResumen();
      return vInicio();
    }).catch(function (e) {
      if (e.status === 401) { S.yo = null; return vInicio(); }
      falla('Ágora', e);
    });
  }

  function iniciar() {
    root = $('viewContent'); titulo = $('viewTitle');
    if (!root) return;
    root.addEventListener('click', alClic);
    root.addEventListener('change', alCambiar);
    root.addEventListener('input', alCambiar);
    [].forEach.call(document.querySelectorAll('.snav-item[data-view]'), function (b) {
      b.addEventListener('click', function () { ir('#/' + (b.dataset.view === 'inicio' ? '' : b.dataset.view)); });
    });
    window.addEventListener('hashchange', render);
    try { if (window.EventBus && EventBus.on) EventBus.on('identity:changed', function () { S.yo = null; render(); }); } catch (e) {}
    api('GET', '/estado').then(function (e) { S.estado = e; }).catch(function () {});
    render();
  }
  // Lo que usa agora-grupos.js.
  window.LDAgora = { api: api, esc: esc, $: $, val: val, pintar: pintar, cargando: cargando, falla: falla, accion: accion, ir: ir, parar: parar, cada: cada, mmss: mmss, ayudaHtml: ayudaHtml, mensaje: mensaje, MOTIVOS: MOTIVOS };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();

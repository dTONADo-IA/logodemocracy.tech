/* Ágora — participación democrática y construcción colectiva (LogoDemocracy).
   Ciclo: PROBLEMA → CONVERSACIÓN → DEBATE → PROPUESTAS → PARTICIPACIÓN → SEGUIMIENTO.
   La interfaz refleja permisos; cada acción se vuelve a autorizar en el servidor. */
(function () {
  'use strict';

  var BASE = '/api/agora';
  var root = null, titulo = null;
  var S = { espacioId: lsGet('agora.espacio'), voto: null, tabs: {} };

  /* ---------- utilidades ---------- */
  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function $(id) { return document.getElementById(id); }
  function val(id) { var e = $(id); return e ? String(e.value || '').trim() : ''; }
  function fecha(d) { if (!d) return ''; try { return new Date(d).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } }
  function fechaHora(d) { if (!d) return ''; try { return new Date(d).toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  function hace(d) {
    var s = (Date.now() - new Date(d).getTime()) / 1000;
    if (s < 60) return 'recién'; if (s < 3600) return 'hace ' + Math.floor(s / 60) + ' min';
    if (s < 86400) return 'hace ' + Math.floor(s / 3600) + ' h'; if (s < 86400 * 30) return 'hace ' + Math.floor(s / 86400) + ' d';
    return fecha(d);
  }
  function plural(n, uno, varios) { n = n || 0; return n + ' ' + (n === 1 ? uno : varios); }
  function parrafos(t) { return esc(t).replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>'); }
  function token() { try { return window.LDIdentityProvider && LDIdentityProvider.getToken ? LDIdentityProvider.getToken() : null; } catch (e) { return null; } }
  function sesion() { return !!token(); }

  function api(metodo, ruta, cuerpo) {
    var h = { 'Content-Type': 'application/json' }, t = token();
    if (t) h.Authorization = 'Bearer ' + t;
    return fetch(BASE + ruta, { method: metodo, headers: h, body: cuerpo ? JSON.stringify(cuerpo) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) { var e = new Error(j.error || ('Error ' + r.status)); e.status = r.status; throw e; }
          return j;
        });
      }, function () { throw new Error('No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.'); });
  }
  function pedirSesion() {
    var b = document.querySelector('#ld-header-auth button, #ld-header-auth a');
    if (b) b.click(); else alert('Inicia sesión desde el botón de arriba a la derecha.');
  }
  function mensaje(id, texto, tipo) { var e = $(id); if (e) { e.textContent = texto || ''; e.className = 'msg ' + (tipo || ''); } }
  function ocupado(btn, si, texto) {
    if (!btn) return;
    if (si) { btn.dataset.txt = btn.textContent; btn.disabled = true; btn.textContent = texto || 'Guardando…'; }
    else { btn.disabled = false; if (btn.dataset.txt) btn.textContent = btn.dataset.txt; }
  }
  // Ejecuta una acción con botón ocupado y mensaje de error en el lugar indicado.
  function accion(btn, msgId, fn) {
    ocupado(btn, true);
    mensaje(msgId, '');
    return Promise.resolve().then(fn).catch(function (e) {
      if (e.status === 401) { mensaje(msgId, 'Inicia sesión para continuar.', 'err'); pedirSesion(); }
      else mensaje(msgId, e.message, 'err');
    }).then(function () { ocupado(btn, false); });
  }
  function ir(hash) { if (location.hash === hash) render(); else location.hash = hash; }
  function pintar(t, html) { if (titulo) titulo.textContent = t; root.innerHTML = '<div class="ag">' + html + '</div>'; window.scrollTo(0, 0); }
  function cargando(t) { pintar(t, '<div class="cargando">Cargando…</div>'); }
  function falla(t, e) {
    pintar(t, '<div class="panel warn"><h3>No se pudo cargar</h3><p>' + esc(e.message) + '</p><button class="btn" data-act="recargar">Intentar de nuevo</button> <a class="btn link" href="#/">Volver al inicio</a></div>');
  }

  /* ---------- vocabulario ---------- */
  var ETAPAS = [
    { id: 'conversacion', corto: 'Conversación', ic: '💬' },
    { id: 'debate', corto: 'Debate', ic: '⚖️' },
    { id: 'propuestas', corto: 'Propuestas', ic: '📝' },
    { id: 'participacion', corto: 'Participación', ic: '🗳️' },
    { id: 'seguimiento', corto: 'Seguimiento', ic: '📌' },
    { id: 'cerrado', corto: 'Cerrado', ic: '✔' }
  ];
  var NOMBRE_ETAPA = { conversacion: 'En conversación', debate: 'En debate', propuestas: 'En propuestas', participacion: 'En participación', seguimiento: 'En seguimiento', cerrado: 'Cerrado' };
  var TIPOS = {
    opinion: { t: 'Opinión', c: '' }, pregunta: { t: 'Pregunta', c: '' }, experiencia: { t: 'Experiencia', c: '' },
    argumento_favor: { t: 'A favor', c: 'on' }, argumento_contra: { t: 'En contra', c: 'bad' }, evidencia: { t: 'Evidencia', c: 'warn' },
    respuesta: { t: 'Respuesta', c: '' }, respuesta_institucional: { t: 'Respuesta institucional', c: 'inst' }
  };
  var CATEGORIAS = { seguridad: 'Seguridad', espacio_publico: 'Espacio público', transporte: 'Transporte', medioambiente: 'Medioambiente', educacion: 'Educación', salud: 'Salud comunitaria', presupuesto: 'Presupuesto', cultura: 'Cultura', infraestructura: 'Infraestructura y servicios', otro: 'Otro' };
  var ESTADO_PROP = { borrador: 'Borrador', abierta: 'Abierta a mejoras', congelada: 'Texto fijado para votar', presentada: 'Presentada', retirada: 'Retirada' };
  var ESTADO_VOT = { programada: 'Programada', abierta: 'Abierta', por_cerrar: 'Contando votos', cerrada: 'Cerrada', anulada: 'Anulada' };
  var ESTADO_COMP = { anunciado: 'Anunciado', en_curso: 'En curso', cumplido: 'Cumplido', parcial: 'Cumplido en parte', incumplido: 'Incumplido', reformulado: 'Reformulado' };
  var MOTIVOS = { acoso: 'Acoso', amenaza: 'Amenaza', suplantacion: 'Suplantación', spam: 'Spam', datos_personales: 'Expone datos personales', discriminacion: 'Discriminación', ilegal: 'Contenido ilegal', otro: 'Otro' };

  function etapaTag(e) { return '<span class="tag' + (e === 'cerrado' ? '' : ' on') + '">' + esc(NOMBRE_ETAPA[e] || e) + '</span>'; }
  function autor(a) {
    if (!a) return '';
    var s = '<span class="quien">' + esc(a.organizacion ? a.organizacion.nombre : a.nombre) + '</span>';
    if (a.organizacion) s += ' <span class="tag inst">Institución</span> <span class="small">publicado por ' + esc(a.nombre) + '</span>';
    if (a.esMio) s += ' <span class="tag">tú</span>';
    return s;
  }
  function ciclo(actual) {
    var i = ETAPAS.findIndex(function (e) { return e.id === actual; });
    return '<div class="ciclo" aria-label="Etapas del asunto">' + ETAPAS.map(function (e, j) {
      var c = j === i ? ' actual' : (j < i ? ' hecho' : '');
      return '<div class="paso' + c + '"' + (j === i ? ' aria-current="step"' : '') + '><b aria-hidden="true">' + e.ic + '</b>' + e.corto + '</div>';
    }).join('') + '</div>';
  }
  function fuentesLista(f) {
    if (!f || !f.length) return '';
    return '<ul class="fuentes-l">' + f.map(function (x) {
      return '<li>' + (x.url ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener nofollow">' + esc(x.titulo || x.url) + '</a>' : esc(x.titulo)) + '</li>';
    }).join('') + '</ul>';
  }
  function fuentesInputs(p, n) {
    var s = '<div class="fuentes">';
    for (var i = 0; i < (n || 2); i++) s += '<div class="fu"><input type="text" id="' + p + 'ft' + i + '" placeholder="Fuente (título o referencia)" maxlength="200"><input type="url" id="' + p + 'fu' + i + '" placeholder="https://… (opcional)" maxlength="600"></div>';
    return s + '</div>';
  }
  function leerFuentes(p, n) {
    var out = [];
    for (var i = 0; i < (n || 2); i++) { var t = val(p + 'ft' + i), u = val(p + 'fu' + i); if (t || u) out.push({ titulo: t, url: u }); }
    return out;
  }
  // «Publicar como»: la persona o una organización en la que tiene ese permiso.
  function comoSelect(id, orgs, permiso, soloOrg) {
    var o = (orgs || []).filter(function (x) { return (x.permisos || []).indexOf(permiso) >= 0; });
    if (!o.length) return '';
    var ops = (soloOrg ? '' : '<option value="">Yo, como vecina o vecino</option>') + o.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.nombre) + ' (institucional)</option>'; }).join('');
    return '<label class="f" for="' + id + '">Publicar como</label><select id="' + id + '">' + ops + '</select>';
  }
  function reporteBtn(tipo, id) { return sesion() ? '<button class="btn link sm" data-act="reportar" data-tipo="' + tipo + '" data-id="' + esc(id) + '">Reportar</button>' : ''; }

  /* ---------- sidebar ---------- */
  function marcarSidebar(vista) {
    [].forEach.call(document.querySelectorAll('.snav-item[data-view]'), function (b) { b.classList.toggle('active', b.dataset.view === vista); });
  }
  function mostrarSidebar(permisos) {
    var mod = document.querySelector('[data-view="moderacion"]'), pla = document.querySelector('[data-view="plataforma"]');
    if (!permisos) return;
    if (mod && 'moderar' in permisos) mod.hidden = !permisos.moderar;
    if (pla && 'operador' in permisos) pla.hidden = !permisos.operador;
  }

  /* =========================================================
     VISTAS
     ========================================================= */

  /* ---------- inicio: espacios ---------- */
  function vInicio() {
    marcarSidebar('inicio');
    cargando('Ágora');
    api('GET', '/espacios').then(function (d) {
      var html = '<h1>Ágora</h1><p class="lead">El espacio donde una comunidad convierte preocupaciones en asuntos comunes, los conversa, los debate, construye propuestas, decide y les hace seguimiento.</p>' +
        ciclo('') +
        '<p class="muted">La comunidad no participa en una plataforma del municipio: la municipalidad participa en el espacio de la comunidad.</p>' +
        '<h2>Espacios comunitarios</h2>';
      if (d.operador) mostrarSidebar({ operador: true });
      if (!d.espacios.length) html += '<div class="empty">Todavía no hay espacios abiertos. Cuando el equipo de LogoDemocracy abra el primero con una comunidad, aparecerá aquí.' + (d.operador ? '<div style="margin-top:12px"><a class="btn pri" href="#/plataforma">Abrir el primer espacio</a></div>' : '') + '</div>';
      html += d.espacios.map(function (e) {
        return '<div class="card link" tabindex="0" role="link" data-act="ir" data-href="#/espacio/' + esc(e.id) + '"><h3>' + esc(e.nombre) + '</h3>' +
          (e.territorio ? '<div class="muted">' + esc(e.territorio) + '</div>' : '') +
          (e.descripcion ? '<p class="small" style="margin:6px 0 0">' + esc(e.descripcion) + '</p>' : '') +
          '<div class="meta">' + (e.miRol ? '<span class="tag on">Eres ' + esc(e.miRol) + '</span>' : '<span>Puedes leer sin unirte</span>') + '</div></div>';
      }).join('');
      html += '<div class="row" style="margin-top:18px"><a class="btn" href="#/que-es">¿Qué es Ágora?</a><a class="btn" href="#/cuadratica">Cómo funciona la votación cuadrática</a></div>';
      pintar('Ágora', html);
      if (d.espacios.length === 1 && !S.espacioId) S.espacioId = d.espacios[0].id;
    }).catch(function (e) { falla('Ágora', e); });
  }

  /* ---------- espacio: asuntos ---------- */
  function vEspacio(id, filtro) {
    S.espacioId = id; lsSet('agora.espacio', id);
    marcarSidebar('espacio');
    cargando('Ágora');
    filtro = filtro || S.filtro || {};
    var q = '?'; if (filtro.etapa) q += 'etapa=' + encodeURIComponent(filtro.etapa) + '&'; if (filtro.q) q += 'q=' + encodeURIComponent(filtro.q);
    Promise.all([api('GET', '/espacios/' + id), api('GET', '/espacios/' + id + '/asuntos' + q), api('GET', '/espacios/' + id + '/votaciones')])
      .then(function (r) {
        var d = r[0], l = r[1], vs = r[2].votaciones, p = d.permisos, e = d.espacio;
        S.espacio = d; mostrarSidebar(p);
        var html = '<a class="back" href="#/">← Todos los espacios</a><h1>' + esc(e.nombre) + '</h1>' +
          (e.territorio ? '<div class="muted">' + esc(e.territorio) + '</div>' : '') + (e.descripcion ? '<p style="margin-top:8px">' + esc(e.descripcion) + '</p>' : '');

        // Unirse / estado de la persona
        if (!p.sesion) html += '<div class="panel"><p style="margin:0 0 10px">Puedes leer todo sin cuenta. Para participar, inicia sesión y únete al espacio.</p><button class="btn pri" data-act="login">Iniciar sesión</button></div>';
        else if (!p.miembro) html += '<div class="panel"><h3>Únete a ' + esc(e.nombre) + '</h3><p class="muted">Antes de participar, lee las reglas de convivencia del espacio.</p>' +
          '<div class="reglas">' + esc(e.reglas || 'Este espacio aún no publicó reglas propias. Rigen las reglas generales: respeto, nada de amenazas, acoso, suplantación ni datos personales de terceros.') + '</div>' +
          '<label class="check"><input type="checkbox" id="agAcepto"> Leí y acepto las reglas de convivencia.</label><button class="btn pri" data-act="unirse">Unirme al espacio</button><p class="msg" id="agMsgUnirse"></p></div>';
        else if (!p.participar) html += '<div class="panel warn"><p style="margin:0">' + esc(p.motivoNoParticipar) + '</p></div>';

        var abiertas = vs.filter(function (v) { return v.estado === 'abierta'; });
        if (abiertas.length) html += '<div class="panel coord"><h3>Votaciones abiertas</h3>' + abiertas.map(function (v) {
          return '<div class="row" style="margin-bottom:6px"><a href="#/votacion/' + esc(v.id) + '"><b>' + esc(v.titulo) + '</b></a><span class="muted small">cierra ' + fechaHora(v.cierra) + '</span></div>';
        }).join('') + '</div>';

        html += '<div class="row" style="margin-top:18px"><h2 style="margin:0">Asuntos</h2><span class="sp"></span>' +
          (p.participar || p.organizaciones.some(function (o) { return o.permisos.indexOf('publicar') >= 0; }) ? '<button class="btn pri" data-act="nuevoAsunto">Plantear un asunto</button>' : '') + '</div>' +
          '<div id="agNuevoAsunto"></div>' +
          '<div class="row" style="margin:12px 0"><input type="text" id="agBuscar" placeholder="Buscar asuntos…" value="' + esc(filtro.q || '') + '" style="flex:1;min-width:180px"><button class="btn sm" data-act="buscar">Buscar</button></div>' +
          '<div class="row" style="margin-bottom:12px">' + [{ id: '', corto: 'Todos' }].concat(ETAPAS).map(function (x) {
            return '<button class="btn sm' + ((filtro.etapa || '') === x.id ? ' pri' : '') + '" data-act="filtrar" data-etapa="' + x.id + '">' + esc(x.corto) + '</button>';
          }).join('') + '</div>';

        html += l.asuntos.length ? l.asuntos.map(tarjetaAsunto).join('') : '<div class="empty">' + (filtro.etapa || filtro.q ? 'No hay asuntos con ese filtro.' : 'Aún no hay asuntos. ¿Qué preocupa a esta comunidad?') + '</div>';

        // Transparencia del poder en el espacio
        html += '<h2>Quién coordina este espacio</h2>' + (d.coordinacion.length ? '<ul>' + d.coordinacion.map(function (c) {
          return '<li><b>' + esc(c.nombre) + '</b> · ' + esc(c.rol) + ' <span class="muted small">(' + esc(c.origen) + ')</span></li>';
        }).join('') + '</ul>' : '<p class="muted">Todavía no hay coordinación nombrada.</p>') +
          (d.organizaciones.length ? '<h3>Instituciones que participan</h3><p>' + d.organizaciones.map(function (o) { return '<span class="tag inst">' + esc(o.nombre) + '</span>'; }).join(' ') + '</p><p class="muted small">Pueden informar, responder y registrar compromisos. No moderan ni coordinan el espacio.</p>' : '') +
          '<p><a href="#/registro/' + esc(id) + '">Ver el registro público de acciones de este espacio</a></p>';

        if (p.coordinar || p.asignarRoles) html += panelCoordEspacio(d);
        if (p.sesion && p.miembro && p.rol === 'miembro') html += '<p><button class="btn link sm" data-act="salir">Salir de este espacio</button></p>';
        pintar(e.nombre + ' · Ágora', html);
      }).catch(function (e) { falla('Ágora', e); });
  }

  function tarjetaAsunto(a) {
    return '<div class="card link" tabindex="0" role="link" data-act="ir" data-href="#/asunto/' + esc(a.id) + '">' +
      '<div class="row" style="margin-bottom:4px">' + etapaTag(a.etapa) + '<span class="tag">' + esc(CATEGORIAS[a.categoria] || a.categoria) + '</span>' + (a.autor && a.autor.organizacion ? '<span class="tag inst">Institucional</span>' : '') + (a.oculta ? '<span class="tag bad">Oculto por moderación</span>' : '') + '</div>' +
      '<h3>' + esc(a.titulo) + '</h3>' +
      (a.descripcion ? '<p class="small" style="margin:0;color:var(--ag-muted)">' + esc(a.descripcion.slice(0, 180)) + (a.descripcion.length > 180 ? '…' : '') + '</p>' : '') +
      '<div class="meta"><span>' + plural(a.contadores.intervenciones, 'intervención', 'intervenciones') + '</span><span>' + plural(a.contadores.propuestas, 'propuesta', 'propuestas') + '</span><span>' + plural(a.contadores.seguidores, 'persona sigue', 'personas siguen') + '</span><span>' + hace(a.actividad) + '</span></div></div>';
  }

  function panelCoordEspacio(d) {
    var s = '<div class="panel coord"><h3>Coordinación del espacio</h3>';
    if (d.permisos.asignarRoles) s += '<h3>Nombrar moderación o coordinación</h3><p class="muted small">El motivo queda público (por ejemplo: «elegida en la asamblea del 3 de marzo»).</p>' +
      '<div class="grid2"><div><label class="f" for="agRolEmail">Correo de la persona</label><input type="email" id="agRolEmail" autocomplete="off"></div>' +
      '<div><label class="f" for="agRolRol">Rol</label><select id="agRolRol"><option value="moderador">Moderación</option><option value="coordinador">Coordinación</option><option value="miembro">Quitar rol (vuelve a miembro)</option></select></div></div>' +
      '<label class="f" for="agRolMotivo">Motivo público</label><input type="text" id="agRolMotivo" maxlength="200"><div class="row" style="margin-top:10px"><button class="btn pri" data-act="asignarRol">Guardar rol</button></div><p class="msg" id="agMsgRol"></p>';
    if (d.permisos.coordinar) s += '<h3>Reglas de convivencia</h3><textarea id="agReglas" maxlength="6000">' + esc(d.espacio.reglas) + '</textarea><div class="row" style="margin-top:8px"><button class="btn" data-act="guardarReglas">Guardar reglas</button></div><p class="msg" id="agMsgReglas"></p>' +
      '<h3>Votación general del espacio</h3><p class="muted small">Para votar propuestas de un asunto, créala desde el asunto.</p><button class="btn" data-act="formVotacion" data-asunto="">Convocar una votación</button><div id="agFormVot"></div>';
    return s + '</div>';
  }

  function formNuevoAsunto() {
    var p = S.espacio.permisos;
    var cats = Object.keys(CATEGORIAS).map(function (k) { return '<option value="' + k + '">' + esc(CATEGORIAS[k]) + '</option>'; }).join('');
    $('agNuevoAsunto').innerHTML = '<div class="panel"><h3>Plantear un asunto</h3><p class="muted small">Un asunto es un problema o tema que afecta a la comunidad. Descríbelo con hechos; las soluciones vendrán después.</p>' +
      '<label class="f" for="agAT">Título <small>Ej.: «Luminarias apagadas en el pasaje 4»</small></label><input type="text" id="agAT" maxlength="160">' +
      '<label class="f" for="agAD">¿Cuál es el problema? <small>Qué pasa, dónde, desde cuándo, a quién afecta.</small></label><textarea id="agAD" maxlength="4000"></textarea>' +
      '<label class="f" for="agAC">Tema</label><select id="agAC">' + cats + '</select>' +
      '<details class="more"><summary>Agregar contexto y fuentes (opcional)</summary><label class="f" for="agACtx">Contexto o antecedentes</label><textarea id="agACtx" maxlength="4000"></textarea><label class="f">Fuentes</label>' + fuentesInputs('agA', 2) + '</details>' +
      comoSelect('agAComo', p.organizaciones, 'publicar', !p.participar) +
      '<div class="row" style="margin-top:12px"><button class="btn pri" data-act="crearAsunto">Publicar asunto</button><button class="btn link" data-act="cerrarForm" data-id="agNuevoAsunto">Cancelar</button></div><p class="msg" id="agMsgAsunto"></p></div>';
    $('agAT').focus();
  }

  /* ---------- asunto ---------- */
  function vAsunto(id, tab) {
    marcarSidebar('espacio');
    cargando('Asunto · Ágora');
    api('GET', '/asuntos/' + id).then(function (d) {
      var a = d.asunto, p = d.permisos;
      S.asunto = d; S.espacioId = a.espacioId; lsSet('agora.espacio', a.espacioId); mostrarSidebar(p);
      tab = tab || S.tabs[id] || (a.etapa === 'debate' ? 'debate' : a.etapa === 'propuestas' ? 'propuestas' : a.etapa === 'participacion' ? 'votacion' : a.etapa === 'seguimiento' || a.etapa === 'cerrado' ? 'seguimiento' : 'conversacion');
      S.tabs[id] = tab;
      var html = '<a class="back" href="#/espacio/' + esc(a.espacioId) + '">← ' + esc(d.espacio.nombre) + '</a>' +
        '<div class="row">' + etapaTag(a.etapa) + '<span class="tag">' + esc(CATEGORIAS[a.categoria] || a.categoria) + '</span>' + (a.oculta ? '<span class="tag bad">Oculto por moderación</span>' : '') + '</div>' +
        '<h1>' + esc(a.titulo) + '</h1>' +
        '<div class="muted small">Planteado por ' + autor(a.autor) + ' · ' + fecha(a.creado) + '</div>' +
        ciclo(a.etapa);
      if (a.oculta) html += '<div class="panel warn"><b>Oculto por moderación.</b> Regla: ' + esc(a.moderacion.regla) + '. Motivo: ' + esc(a.moderacion.motivo) + '</div>';
      html += (a.descripcion ? '<p style="margin-top:12px">' + parrafos(a.descripcion) + '</p>' : '') +
        (a.contexto ? '<details class="more"><summary>Contexto y antecedentes</summary><p>' + parrafos(a.contexto) + '</p></details>' : '') + fuentesLista(a.fuentes) +
        '<div class="row" style="margin-top:12px">' +
        (p.sesion ? '<button class="btn sm" data-act="seguir" data-on="' + (d.siguiendo ? '1' : '') + '">' + (d.siguiendo ? '✓ Siguiendo' : 'Seguir este asunto') + '</button>' : '') +
        reporteBtn('asunto', a.id) + '</div>';

      if (p.coordinar) html += panelCoordAsunto(d);

      var tabs = [['conversacion', 'Conversación', a.contadores.intervenciones], ['debate', 'Debate'], ['propuestas', 'Propuestas', a.contadores.propuestas], ['votacion', 'Votación'], ['seguimiento', 'Seguimiento'], ['historia', 'Historia']];
      html += '<div class="tabs" role="tablist">' + tabs.map(function (t) {
        return '<button role="tab" aria-selected="' + (t[0] === tab) + '" data-act="tab" data-tab="' + t[0] + '">' + t[1] + (t[2] ? '<span class="n">' + t[2] + '</span>' : '') + '</button>';
      }).join('') + '</div><div id="agTab"><div class="cargando">Cargando…</div></div>';
      pintar(a.titulo + ' · Ágora', html);
      cargarTab(tab);
    }).catch(function (e) { falla('Asunto · Ágora', e); });
  }

  function panelCoordAsunto(d) {
    var a = d.asunto;
    var ops = ETAPAS.filter(function (e) { return e.id !== a.etapa; }).map(function (e) { return '<option value="' + e.id + '">' + esc(NOMBRE_ETAPA[e.id]) + '</option>'; }).join('');
    return '<details class="panel coord"><summary style="cursor:pointer;font-weight:600;min-height:40px;display:flex;align-items:center">Herramientas de coordinación</summary>' +
      '<h3>Cambiar de etapa</h3><p class="muted small">Se permite avanzar, retroceder una etapa, cerrar o reabrir. El motivo queda público en la historia del asunto.</p>' +
      '<div class="grid2"><div><label class="f" for="agEtapa">Nueva etapa</label><select id="agEtapa">' + ops + '</select></div><div><label class="f" for="agEtapaMotivo">Motivo</label><input type="text" id="agEtapaMotivo" maxlength="400"></div></div>' +
      '<div class="row" style="margin-top:10px"><button class="btn pri" data-act="cambiarEtapa">Cambiar etapa</button></div><p class="msg" id="agMsgEtapa"></p>' +
      '<h3>Síntesis del debate</h3><p class="muted small">Resume acuerdos y desacuerdos sin declarar consensos que nadie expresó. Puedes partir de un borrador con IA y corregirlo.</p>' +
      '<div class="row"><button class="btn" data-act="formSintesis">Escribir síntesis</button><button class="btn" data-act="borradorIA">Borrador con IA</button></div><div id="agFormSint"></div>' +
      '<h3>Votación</h3><button class="btn" data-act="formVotacion" data-asunto="' + esc(a.id) + '">Convocar votación de este asunto</button><div id="agFormVot"></div></details>';
  }

  function cargarTab(tab) {
    var d = S.asunto, id = d.asunto.id, box = $('agTab');
    if (!box) return;
    box.innerHTML = '<div class="cargando">Cargando…</div>';
    var f = { conversacion: tabConversacion, debate: tabDebate, propuestas: tabPropuestas, votacion: tabVotacion, seguimiento: tabSeguimiento, historia: tabHistoria }[tab];
    f(d, box).catch(function (e) { box.innerHTML = '<div class="panel warn">' + esc(e.message) + '</div>'; });
  }

  function arbol(lista) {
    var porId = {}, raices = [];
    lista.forEach(function (i) { i.hijos = []; porId[i.id] = i; });
    lista.forEach(function (i) { if (i.respondeA && porId[i.respondeA]) porId[i.respondeA].hijos.push(i); else raices.push(i); });
    return raices;
  }
  function intervencion(i, puedeResponder) {
    var t = TIPOS[i.tipo] || { t: i.tipo, c: '' };
    var s = '<div class="iv' + (i.tipo === 'respuesta_institucional' ? ' inst' : '') + (i.oculta ? ' oculta' : '') + '" id="iv-' + esc(i.id) + '">' +
      '<div class="cab"><span class="tag ' + t.c + '">' + esc(t.t) + '</span>' + autor(i.autor) + '<span>· ' + hace(i.creada) + (i.editada ? ' · editada' : '') + '</span></div>';
    if (i.posicion) s += '<div class="pos">Sobre: «' + esc(i.posicion) + '»</div>';
    if (i.oculta) s += '<div class="small" style="color:var(--ag-bad)">Oculta por moderación · Regla: ' + esc(i.moderacion.regla) + ' · ' + esc(i.moderacion.motivo) + '</div>';
    if (i.texto) s += '<div class="txt">' + esc(i.texto) + '</div>';
    s += fuentesLista(i.fuentes);
    s += '<div class="acc">' + (puedeResponder && !i.oculta ? '<button class="btn link sm" data-act="responder" data-id="' + esc(i.id) + '">Responder</button>' : '') +
      (!i.autor.esMio ? reporteBtn('intervencion', i.id) : '') +
      (i.oculta && i.autor.esMio ? '<button class="btn link sm" data-act="apelar" data-tipo="intervencion" data-id="' + esc(i.id) + '">Apelar</button>' : '') + '</div>';
    s += '<div id="resp-' + esc(i.id) + '"></div>';
    if (i.hijos && i.hijos.length) s += '<div class="hijos">' + i.hijos.map(function (h) { return intervencion(h, puedeResponder); }).join('') + '</div>';
    return s + '</div>';
  }
  function puedeEscribir(p) { return p.participar || p.organizaciones.length > 0; }
  function compositor(espacio, p, tipos) {
    var ops = tipos.filter(function (t) { return t !== 'respuesta_institucional' && t !== 'respuesta'; }).map(function (t) { return '<option value="' + t + '">' + esc(TIPOS[t].t) + '</option>'; }).join('');
    var inst = p.organizaciones.filter(function (o) { return o.permisos.indexOf('responder') >= 0; });
    var s = '<div class="panel" id="agComp"><h3>' + (espacio === 'debate' ? 'Aportar al debate' : 'Participar en la conversación') + '</h3>';
    if (p.participar) s += '<label class="f" for="agIvTipo">Tipo de aporte</label><select id="agIvTipo">' + ops + '</select>';
    if (espacio === 'debate') s += '<label class="f" for="agIvPos">¿Sobre qué posición o propuesta? <small>Opcional. Ej.: «Instalar luminarias LED».</small></label><input type="text" id="agIvPos" maxlength="160">';
    s += '<label class="f" for="agIvTxt">Tu aporte</label><textarea id="agIvTxt" maxlength="3000"></textarea>';
    if (espacio === 'debate') s += '<details class="more"' + '><summary>Fuentes (obligatorias para una evidencia)</summary>' + fuentesInputs('agIv', 2) + '</details>';
    if (inst.length || p.organizaciones.some(function (o) { return o.permisos.indexOf('publicar') >= 0; })) {
      s += '<label class="f" for="agIvComo">Publicar como</label><select id="agIvComo">' + (p.participar ? '<option value="">Yo, como vecina o vecino</option>' : '') +
        p.organizaciones.map(function (o) { return '<option value="' + esc(o.id) + '">' + esc(o.nombre) + (o.permisos.indexOf('responder') >= 0 ? ' — respuesta institucional' : '') + '</option>'; }).join('') + '</select>';
    }
    return s + '<div class="row" style="margin-top:12px"><button class="btn pri" data-act="intervenir" data-espacio="' + espacio + '">Publicar</button></div><p class="msg" id="agMsgIv"></p></div>';
  }

  function tabConversacion(d, box) {
    return api('GET', '/asuntos/' + d.asunto.id + '/intervenciones?espacio=conversacion').then(function (r) {
      var p = d.permisos;
      var html = '<p class="muted">Espacio libre para compartir experiencias, preguntas y opiniones sobre el asunto.</p>';
      if (p.conversar && puedeEscribir(p)) html += compositor('conversacion', p, ['opinion', 'pregunta', 'experiencia']);
      else if (!p.conversar) html += '<p class="muted small">En esta etapa ya no se reciben aportes nuevos en la conversación.</p>';
      else if (!p.sesion) html += '<p><button class="btn" data-act="login">Inicia sesión para participar</button></p>';
      html += r.intervenciones.length ? arbol(r.intervenciones).map(function (i) { return intervencion(i, p.conversar && puedeEscribir(p)); }).join('') : '<div class="empty">Todavía nadie ha escrito. ¿Qué sabes de este asunto?</div>';
      box.innerHTML = html;
    });
  }

  function tabDebate(d, box) {
    return Promise.all([api('GET', '/asuntos/' + d.asunto.id + '/intervenciones?espacio=debate'), api('GET', '/asuntos/' + d.asunto.id + '/sintesis')]).then(function (r) {
      var p = d.permisos, lista = r[0].intervenciones, sint = r[1].sintesis;
      var html = '<p class="muted">El debate distingue argumentos a favor, en contra, evidencias y preguntas. No todas las intervenciones valen lo mismo: una evidencia necesita una fuente.</p>';
      var pub = sint.filter(function (s) { return s.estado === 'publicada'; })[0];
      if (pub) html += sintesisHTML(pub, p);
      var borr = sint.filter(function (s) { return s.estado === 'borrador'; });
      if (borr.length && p.coordinar) html += '<div class="panel coord"><h3>Borradores de síntesis (solo coordinación)</h3>' + borr.map(function (s) {
        return '<div class="row"><span>Síntesis n.º ' + s.numero + (s.origen === 'ia_revisada' ? ' <span class="tag ia">Con IA</span>' : '') + '</span><button class="btn sm" data-act="publicarSintesis" data-id="' + esc(s.id) + '">Publicar</button></div>';
      }).join('') + '<p class="msg" id="agMsgPubS"></p></div>';
      if (p.debatir && puedeEscribir(p)) html += compositor('debate', p, ['argumento_favor', 'argumento_contra', 'evidencia', 'pregunta']);
      else if (!p.debatir) html += '<div class="panel"><p style="margin:0">' + (d.asunto.etapa === 'conversacion' ? 'El debate estructurado se abre cuando la coordinación pasa el asunto a la etapa de debate.' : 'El debate ya cerró en esta etapa del asunto. Queda como registro de lo discutido.') + '</p></div>';
      else if (!p.sesion) html += '<p><button class="btn" data-act="login">Inicia sesión para participar</button></p>';
      var grupos = [
        { k: ['argumento_favor'], t: 'A favor', c: 'var(--ag-accent)' }, { k: ['argumento_contra'], t: 'En contra', c: 'var(--ag-bad)' },
        { k: ['evidencia'], t: 'Evidencias', c: 'var(--ag-warn)' }, { k: ['pregunta', 'respuesta', 'respuesta_institucional'], t: 'Preguntas y respuestas', c: 'var(--ag-inst)' }
      ];
      var raices = arbol(lista);
      if (!lista.length) html += '<div class="empty">El debate aún no tiene intervenciones.</div>';
      else grupos.forEach(function (g) {
        var items = raices.filter(function (i) { return g.k.indexOf(i.tipo) >= 0; });
        if (items.length) html += '<div class="col"><h3><span class="dot" style="background:' + g.c + '"></span>' + g.t + ' <span class="muted small">(' + items.length + ')</span></h3>' + items.map(function (i) { return intervencion(i, p.debatir && puedeEscribir(p)); }).join('') + '</div>';
      });
      box.innerHTML = html;
    });
  }

  function sintesisHTML(s, p) {
    var l = function (t, xs) { return xs && xs.length ? '<h3>' + t + '</h3><ul>' + xs.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : ''; };
    return '<div class="sintesis"><div class="row"><b>Síntesis del debate</b><span class="tag">n.º ' + s.numero + '</span>' + (s.origen === 'ia_revisada' ? '<span class="tag ia">Borrador de IA revisado por una persona</span>' : '') + '</div>' +
      (s.texto ? '<p style="margin-top:8px">' + parrafos(s.texto) + '</p>' : '') + l('Puntos de acuerdo', s.acuerdos) + l('Puntos de desacuerdo', s.desacuerdos) + l('Preguntas abiertas', s.preguntasAbiertas) +
      '<p class="small muted">Escrita por ' + esc(s.autor.nombre) + ' · ' + fecha(s.fecha) + '. Una síntesis se puede cuestionar.</p>' +
      (s.correcciones.length ? '<details class="more"><summary>Observaciones de participantes (' + s.correcciones.length + ')</summary><ul>' + s.correcciones.map(function (c) { return '<li>' + esc(c.texto) + ' <span class="small muted">— ' + esc(c.autor.nombre) + '</span></li>'; }).join('') + '</ul></details>' : '') +
      (p.participar ? '<details class="more"><summary>Sugerir una corrección</summary><textarea id="agCorr" maxlength="1000" placeholder="¿Qué falta o qué está mal resumido?"></textarea><div class="row" style="margin-top:8px"><button class="btn sm" data-act="corregir" data-id="' + esc(s.id) + '">Enviar observación</button></div><p class="msg" id="agMsgCorr"></p></details>' : '') + '</div>';
  }

  function tabPropuestas(d, box) {
    return api('GET', '/asuntos/' + d.asunto.id + '/propuestas').then(function (r) {
      var p = d.permisos;
      var html = '<p class="muted">Propuestas concretas para abordar el problema. Se pueden mejorar entre varias personas; cada cambio queda en el historial.</p>';
      if (p.proponer && puedeEscribir(p)) html += '<div class="row"><button class="btn pri" data-act="formPropuesta">Escribir una propuesta</button></div><div id="agFormProp"></div>';
      else if (!p.proponer) html += '<p class="muted small">Las propuestas se reciben durante el debate y la etapa de propuestas.</p>';
      html += r.propuestas.length ? r.propuestas.map(function (x) {
        return '<div class="card link" tabindex="0" role="link" data-act="ir" data-href="#/propuesta/' + esc(x.id) + '"><div class="row"><span class="tag' + (x.estado === 'abierta' ? ' on' : '') + '">' + esc(ESTADO_PROP[x.estado]) + '</span><span class="tag">v' + x.version + '</span>' + (x.autor.organizacion ? '<span class="tag inst">Institucional</span>' : '') + '</div>' +
          '<h3 style="margin-top:6px">' + esc(x.titulo) + '</h3><p class="small" style="margin:0;color:var(--ag-muted)">' + esc(x.texto.slice(0, 200)) + (x.texto.length > 200 ? '…' : '') + '</p>' +
          '<div class="meta"><span>' + plural(x.apoyos, 'apoyo', 'apoyos') + (x.apoyada ? ' (incluye el tuyo)' : '') + '</span><span>' + esc(x.autor.organizacion ? x.autor.organizacion.nombre : x.autor.nombre) + (x.coautores.length > 1 ? ' y ' + (x.coautores.length - 1) + ' más' : '') + '</span></div></div>';
      }).join('') : '<div class="empty">Todavía no hay propuestas.</div>';
      box.innerHTML = html;
    });
  }

  function tabVotacion(d, box) {
    return api('GET', '/asuntos/' + d.asunto.id + '/votaciones').then(function (r) {
      var html = '<p class="muted">Las votaciones de Ágora expresan preferencias de la comunidad. No reemplazan las competencias legales de la municipalidad ni de otros órganos públicos.</p>';
      html += r.votaciones.length ? r.votaciones.map(tarjetaVotacion).join('') : '<div class="empty">Este asunto no tiene votaciones. No todos los asuntos terminan en una votación: también pueden cerrar con una síntesis o una propuesta presentada a una institución.</div>';
      box.innerHTML = html;
    });
  }
  function tarjetaVotacion(v) {
    return '<div class="card link" tabindex="0" role="link" data-act="ir" data-href="#/votacion/' + esc(v.id) + '"><div class="row"><span class="tag' + (v.estado === 'abierta' ? ' on' : v.estado === 'anulada' ? ' bad' : '') + '">' + esc(ESTADO_VOT[v.estado]) + '</span><span class="tag">' + (v.metodo === 'cuadratica' ? 'Cuadrática' : 'Simple') + '</span></div>' +
      '<h3 style="margin-top:6px">' + esc(v.titulo) + '</h3><div class="meta"><span>Abre ' + fechaHora(v.abre) + '</span><span>Cierra ' + fechaHora(v.cierra) + '</span><span>' + v.participantes + ' participantes</span></div></div>';
  }

  function tabSeguimiento(d, box) {
    return api('GET', '/asuntos/' + d.asunto.id + '/compromisos').then(function (r) {
      var p = d.permisos;
      var orgsComp = p.organizaciones.filter(function (o) { return o.permisos.indexOf('comprometer') >= 0; });
      var html = '<p class="muted">Lo que pasó después: compromisos de las instituciones, su avance y lo que observa la comunidad. La participación no termina con una votación.</p>';
      if (orgsComp.length && p.comprometer) html += '<div class="row"><button class="btn inst" data-act="formCompromiso">Registrar un compromiso institucional</button></div><div id="agFormComp"></div>';
      html += r.compromisos.length ? r.compromisos.map(function (c) { return compromisoHTML(c, p); }).join('') : '<div class="empty">Aún no hay compromisos registrados.</div>';
      box.innerHTML = html;
    });
  }
  function compromisoHTML(c, p) {
    var puedeOrg = p.organizaciones.some(function (o) { return o.id === c.organizacion.id && o.permisos.indexOf('comprometer') >= 0; });
    var est = Object.keys(ESTADO_COMP).map(function (k) { return '<option value="' + k + '"' + (k === c.estado ? ' selected' : '') + '>' + esc(ESTADO_COMP[k]) + '</option>'; }).join('');
    return '<div class="panel inst"><div class="row"><span class="tag inst">' + esc(c.organizacion.nombre) + '</span><span class="tag' + (c.estado === 'cumplido' ? ' on' : c.estado === 'incumplido' ? ' bad' : '') + '">' + esc(ESTADO_COMP[c.estado]) + '</span>' + (c.vencido ? '<span class="tag warn">Plazo vencido</span>' : '') + '</div>' +
      '<p style="margin-top:8px"><b>' + esc(c.descripcion) + '</b></p><div class="muted small">' + (c.responsable ? 'Responsable: ' + esc(c.responsable) + ' · ' : '') + (c.fechaComprometida ? 'Fecha comprometida: ' + fecha(c.fechaComprometida) + ' · ' : '') + 'Registrado por ' + esc(c.autor.nombre) + ' el ' + fecha(c.creado) + '</div>' +
      (c.actualizaciones.length ? '<ul class="linea">' + c.actualizaciones.map(function (a) {
        return '<li class="' + a.origen + '"><span class="small muted">' + fecha(a.fecha) + ' · ' + (a.origen === 'institucional' ? 'Informe de ' + esc(a.autor.organizacion ? a.autor.organizacion.nombre : a.autor.nombre) : 'Observación de ' + esc(a.autor.nombre)) + (a.estado ? ' · estado: ' + esc(ESTADO_COMP[a.estado]) : '') + '</span><br>' + esc(a.texto) + fuentesLista(a.evidencias) + '</li>';
      }).join('') + '</ul>' : '') +
      ((p.participar || puedeOrg) ? '<details class="more"><summary>' + (puedeOrg ? 'Informar avance' : 'Agregar una observación de la comunidad') + '</summary>' +
        (puedeOrg ? '<label class="check"><input type="checkbox" id="agCompOrg-' + esc(c.id) + '" checked> Informar en nombre de ' + esc(c.organizacion.nombre) + '</label><label class="f" for="agCompEst-' + esc(c.id) + '">Estado</label><select id="agCompEst-' + esc(c.id) + '">' + est + '</select>' : '') +
        '<label class="f" for="agCompTxt-' + esc(c.id) + '">' + (puedeOrg ? 'Avance' : 'Lo que observas') + '</label><textarea id="agCompTxt-' + esc(c.id) + '" maxlength="2000"></textarea><label class="f">Evidencias (fotos publicadas, documentos, enlaces)</label>' + fuentesInputs('agCe' + c.id, 2) +
        '<div class="row" style="margin-top:8px"><button class="btn" data-act="actualizarCompromiso" data-id="' + esc(c.id) + '" data-org="' + (puedeOrg ? esc(c.organizacion.id) : '') + '">Guardar</button></div><p class="msg" id="agMsgComp-' + esc(c.id) + '"></p></details>' : '') + '</div>';
  }

  function tabHistoria(d, box) {
    var a = d.asunto;
    box.innerHTML = '<p class="muted">Cada cambio de etapa queda registrado, con quién lo hizo y por qué.</p><ul class="linea">' + a.historialEtapas.slice().reverse().map(function (h) {
      return '<li class="comunitaria"><span class="small muted">' + fechaHora(h.fecha) + ' · ' + esc(h.por || '') + '</span><br>' + (h.de ? esc(NOMBRE_ETAPA[h.de] || h.de) + ' → ' : '') + '<b>' + esc(NOMBRE_ETAPA[h.a] || h.a) + '</b>' + (h.motivo ? ' — ' + esc(h.motivo) : '') + '</li>';
    }).join('') + '</ul>';
    return Promise.resolve();
  }

  /* ---------- propuesta ---------- */
  function vPropuesta(id) {
    marcarSidebar('espacio');
    cargando('Propuesta · Ágora');
    api('GET', '/propuestas/' + id).then(function (d) {
      var x = d.propuesta, p = d.permisos;
      S.propuesta = d;
      var html = '<a class="back" href="#/asunto/' + esc(x.asuntoId) + '">← Volver al asunto</a>' +
        '<div class="row"><span class="tag' + (x.estado === 'abierta' ? ' on' : '') + '">' + esc(ESTADO_PROP[x.estado]) + '</span><span class="tag">Versión ' + x.version + '</span>' + (x.oculta ? '<span class="tag bad">Oculta por moderación</span>' : '') + '</div>' +
        '<h1>' + esc(x.titulo) + '</h1><div class="muted small">Propuesta de ' + autor(x.autor) + (x.coautores.length > 1 ? ' · Coautoría: ' + x.coautores.map(function (c) { return esc(c.nombre); }).join(', ') : '') + '</div>' +
        (x.presentadaA ? '<div class="panel inst" style="margin-top:10px">Presentada a: <b>' + esc(x.presentadaA) + '</b></div>' : '') +
        '<div class="prop-txt" style="margin-top:14px" id="agPropTxt">' + esc(x.texto) + '</div>' +
        '<div class="row" style="margin-top:12px">' + (p.apoyar ? '<button class="btn' + (x.apoyada ? '' : ' pri') + '" data-act="apoyar" data-on="' + (x.apoyada ? '1' : '') + '">' + (x.apoyada ? '✓ Apoyas esta propuesta' : 'Apoyar esta propuesta') + '</button>' : '') +
        '<span class="muted" id="agApoyos">' + plural(x.apoyos, 'apoyo', 'apoyos') + '</span><span class="sp"></span>' + (!x.soyCoautor ? reporteBtn('propuesta', x.id) : '') + '</div><p class="msg" id="agMsgApoyo"></p>';
      if (p.editar) html += '<details class="panel"><summary style="cursor:pointer;font-weight:600;min-height:40px;display:flex;align-items:center">Mejorar el texto (crea una versión nueva)</summary>' +
        '<label class="f" for="agPEt">Título</label><input type="text" id="agPEt" maxlength="160" value="' + esc(x.titulo) + '"><label class="f" for="agPEx">Texto</label><textarea id="agPEx" maxlength="8000" style="min-height:220px">' + esc(x.texto) + '</textarea>' +
        '<label class="f" for="agPEr">¿Qué cambiaste y por qué? <small>Queda en el historial.</small></label><input type="text" id="agPEr" maxlength="400"><div class="row" style="margin-top:10px"><button class="btn pri" data-act="guardarVersion">Guardar versión ' + (x.version + 1) + '</button></div><p class="msg" id="agMsgVer"></p></details>';
      if (p.gestionar || p.coordinar) {
        html += '<div class="panel"><h3>Gestionar la propuesta</h3><div class="row">';
        if (p.gestionar && x.estado === 'borrador') html += '<button class="btn" data-act="estadoProp" data-estado="abierta">Publicar (abrir a mejoras)</button>';
        if (p.gestionar && ['abierta', 'congelada'].indexOf(x.estado) >= 0) html += '<button class="btn" data-act="presentar">Presentar a una institución</button>';
        if (p.gestionar && ['borrador', 'abierta'].indexOf(x.estado) >= 0) html += '<button class="btn bad" data-act="estadoProp" data-estado="retirada">Retirar</button>';
        if (p.gestionar && ['retirada', 'presentada'].indexOf(x.estado) >= 0) html += '<button class="btn" data-act="estadoProp" data-estado="abierta">Reabrir</button>';
        if (p.coordinar && x.estado === 'abierta') html += '<button class="btn" data-act="estadoProp" data-estado="congelada">Fijar texto para votar</button>';
        if (p.coordinar && x.estado === 'congelada') html += '<button class="btn" data-act="estadoProp" data-estado="abierta">Descongelar</button>';
        html += '</div><div id="agPresentar"></div>';
        if (p.gestionar && x.autor.esMio) html += '<h3>Sumar coautoría</h3><div class="row"><input type="email" id="agCoEmail" placeholder="correo de una persona del espacio" style="flex:1;min-width:200px"><button class="btn" data-act="coautor">Sumar</button></div>';
        html += '<p class="msg" id="agMsgGest"></p></div>';
      }
      html += '<h2>Historial de versiones</h2><ul class="vers">' + d.versiones.map(function (v) {
        return '<li><b>v' + v.numero + '</b><div style="flex:1"><div>' + esc(v.resumenCambio || '—') + '</div><div class="muted small">' + esc(v.autor.nombre) + ' · ' + fechaHora(v.fecha) + '</div></div>' +
          (v.numero > 1 ? '<button class="btn sm" data-act="verDiff" data-n="' + v.numero + '">Ver cambios</button>' : '') + '</li>';
      }).join('') + '</ul><div id="agDiff"></div>';
      pintar(x.titulo + ' · Ágora', html);
    }).catch(function (e) { falla('Propuesta · Ágora', e); });
  }

  // Diferencias palabra por palabra entre dos versiones.
  function diffPalabras(a, b) {
    var A = a.split(/(\s+)/), B = b.split(/(\s+)/);
    if (A.length * B.length > 4000000) return '<p class="muted">El texto es demasiado largo para comparar palabra por palabra.</p>';
    var n = A.length, m = B.length, L = [];
    for (var i = 0; i <= n; i++) { L.push(new Uint16Array(m + 1)); }
    for (i = n - 1; i >= 0; i--) for (var j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    var out = '', x = 0, y = 0;
    while (x < n && y < m) {
      if (A[x] === B[y]) { out += esc(A[x]); x++; y++; }
      else if (L[x + 1][y] >= L[x][y + 1]) { out += '<del>' + esc(A[x]) + '</del>'; x++; }
      else { out += '<ins>' + esc(B[y]) + '</ins>'; y++; }
    }
    while (x < n) out += '<del>' + esc(A[x++]) + '</del>';
    while (y < m) out += '<ins>' + esc(B[y++]) + '</ins>';
    return '<div class="prop-txt diff">' + out + '</div>';
  }

  /* ---------- votación ---------- */
  function vVotacion(id) {
    marcarSidebar('espacio');
    cargando('Votación · Ágora');
    api('GET', '/votaciones/' + id).then(function (d) {
      var v = d.votacion; S.votacion = v;
      var html = '<a class="back" href="' + (v.asuntoId ? '#/asunto/' + esc(v.asuntoId) : '#/espacio/' + esc(v.espacioId)) + '">← Volver</a>' +
        '<div class="row"><span class="tag' + (v.estado === 'abierta' ? ' on' : v.estado === 'anulada' ? ' bad' : '') + '">' + esc(ESTADO_VOT[v.estado]) + '</span><span class="tag">' + (v.metodo === 'cuadratica' ? 'Votación cuadrática' : 'Votación simple') + '</span></div>' +
        '<h1>' + esc(v.titulo) + '</h1><p class="lead">' + esc(v.pregunta) + '</p>' +
        '<div class="muted small">Abre ' + fechaHora(v.abre) + ' · cierra ' + fechaHora(v.cierra) + ' · ' + plural(v.participantes, 'participante', 'participantes') + ' · convocada por ' + esc(v.creadaPor || '') + '</div>' +
        '<div class="alcance">' + esc(v.alcance) + '</div>' + (v.reglasTexto ? '<details class="more"><summary>Reglas de esta votación</summary><p>' + parrafos(v.reglasTexto) + '</p></details>' : '');
      if (v.estado === 'anulada') html += '<div class="panel warn"><b>Votación anulada.</b> ' + esc(v.anulacion.motivo) + ' <span class="small">— ' + esc(v.anulacion.por || '') + ', ' + fecha(v.anulacion.fecha) + '</span></div>';
      if (v.estado === 'cerrada') html += resultadosHTML(v);
      else if (v.estado === 'abierta' && v.puedoVotar) html += '<div id="agVoto">' + compuertaHTML(v) + '</div>';
      else if (v.estado === 'abierta') html += '<div class="panel">' + (v.motivoNoVotar ? esc(v.motivoNoVotar) : 'Inicia sesión y únete al espacio para votar.') + (!sesion() ? ' <button class="btn sm" data-act="login">Iniciar sesión</button>' : '') + '</div>';
      else if (v.estado === 'programada') html += '<div class="panel">La votación todavía no abre. Mientras tanto, revisa las opciones y <a href="#/cuadratica">cómo funciona</a>.</div>' + opcionesLista(v);
      if (v.estado !== 'cerrada' && v.estado !== 'anulada') html += '<details class="more"><summary>¿Ya votaste? Verifica tu comprobante</summary>' + verificarHTML() + '</details>';
      if (v.puedoAnular) html += '<details class="panel coord"><summary style="cursor:pointer;font-weight:600;min-height:40px;display:flex;align-items:center">Anular la votación (coordinación)</summary><p class="muted small">Solo si hay un error grave. El motivo queda público y en el registro.</p><textarea id="agAnular" maxlength="600"></textarea><div class="row" style="margin-top:8px"><button class="btn bad" data-act="anular">Anular votación</button></div><p class="msg" id="agMsgAnular"></p></details>';
      pintar(v.titulo + ' · Ágora', html);
    }).catch(function (e) { falla('Votación · Ágora', e); });
  }
  function opcionesLista(v) { return '<ul>' + v.opciones.map(function (o) { return '<li>' + esc(o.texto) + (o.propuestaId ? ' <a href="#/propuesta/' + esc(o.propuestaId) + '" class="small">ver propuesta</a>' : '') + '</li>'; }).join('') + '</ul>'; }
  function verificarHTML() {
    return '<label class="f" for="agRecibo">Comprobante</label><div class="row"><input type="text" id="agRecibo" placeholder="XXXXXX-XXXXXX-XXXXXX" style="flex:1;min-width:200px;text-transform:uppercase"><button class="btn" data-act="verificarRecibo">Verificar</button></div><p class="msg" id="agMsgRecibo"></p>';
  }
  // Antes de votar: explicación obligatoria del mecanismo.
  function compuertaHTML(v) {
    var s = '<div class="panel"><h3>Antes de votar</h3>';
    if (v.metodo === 'cuadratica') {
      s += '<p>Tienes <b>' + v.creditos + ' créditos</b> para repartir entre las opciones. Cada voto extra en una misma opción cuesta más:</p>' + tablaCostos(Math.min(v.maxVotosPorOpcion, 6)) +
        '<p>Así puedes mostrar no solo qué prefieres, sino <b>cuánto te importa</b>. Poner todo en una opción es caro; repartir es más barato.</p>' +
        '<p class="small muted">Máximo ' + v.maxVotosPorOpcion + ' votos por opción.' + (v.permiteEnContra ? ' También puedes poner votos en contra (cuestan igual).' : '') + ' No tienes que gastar todos tus créditos.</p>';
    } else s += '<p>Eliges <b>una sola</b> opción.</p>';
    s += '<p class="small muted">Tu voto es secreto: el sistema registra que votaste (para que nadie vote dos veces) por separado de lo que votaste. Al terminar recibirás un comprobante sin tu nombre. Una vez enviado, el voto no se puede cambiar.</p>' +
      '<label class="check"><input type="checkbox" id="agEntiendo"> Entendí cómo funciona esta votación.</label><button class="btn pri" data-act="empezarVoto">Ir a votar</button><p class="msg" id="agMsgEnt"></p></div>';
    return s;
  }
  function tablaCostos(n) {
    var s = '<table class="costos"><tr><th>Votos en una opción</th>';
    for (var i = 1; i <= n; i++) s += '<td>' + i + '</td>';
    s += '</tr><tr><th>Créditos que cuesta</th>';
    for (i = 1; i <= n; i++) s += '<td>' + i * i + '</td>';
    return '<div class="scroll-x">' + s + '</tr></table></div>';
  }
  function boletaHTML(v) {
    var s = '';
    if (v.metodo === 'cuadratica') s += '<div class="creditos" id="agCred"></div>';
    s += v.opciones.map(function (o) {
      var link = o.propuestaId ? ' <a href="#/propuesta/' + esc(o.propuestaId) + '" target="_blank" class="small">ver propuesta</a>' : '';
      if (v.metodo === 'simple') return '<label class="opt" for="agOp-' + esc(o.id) + '"><div><div class="ot">' + esc(o.texto) + link + '</div></div><input type="radio" name="agOp" id="agOp-' + esc(o.id) + '" value="' + esc(o.id) + '"></label>';
      return '<div class="opt" id="agOpt-' + esc(o.id) + '"><div><div class="ot">' + esc(o.texto) + link + '</div><div class="oc" id="agOc-' + esc(o.id) + '">0 créditos</div></div>' +
        '<div class="stepper"><button type="button" data-act="paso" data-op="' + esc(o.id) + '" data-d="-1" aria-label="Quitar un voto a ' + esc(o.texto) + '">−</button><output id="agOv-' + esc(o.id) + '" aria-live="polite">0</output><button type="button" data-act="paso" data-op="' + esc(o.id) + '" data-d="1" aria-label="Agregar un voto a ' + esc(o.texto) + '">+</button></div></div>';
    }).join('');
    return '<div class="panel"><h3>Tu voto</h3>' + s + '<div class="row" style="margin-top:12px"><button class="btn pri" data-act="enviarVoto">Enviar mi voto</button></div><p class="msg" id="agMsgVoto"></p></div>';
  }
  function costoTotal() { var t = 0; Object.keys(S.voto).forEach(function (k) { t += S.voto[k] * S.voto[k]; }); return t; }
  function pintarCreditos() {
    var v = S.votacion, t = costoTotal(), q = v.creditos - t, box = $('agCred');
    if (!box) return;
    box.innerHTML = '<div class="row"><b>Créditos: ' + t + ' de ' + v.creditos + '</b><span class="sp"></span><span class="' + (q < 0 ? 'tag bad' : 'muted small') + '">' + (q < 0 ? 'Te pasaste por ' + (-q) : 'Te quedan ' + q) + '</span></div><div class="barra' + (q < 0 ? ' over' : '') + '"><i style="width:' + Math.min(100, (t / v.creditos) * 100) + '%"></i></div>';
    v.opciones.forEach(function (o) {
      var n = S.voto[o.id] || 0;
      $('agOv-' + o.id).textContent = n;
      $('agOc-' + o.id).textContent = (n ? n * n + ' créditos' : '0 créditos') + (n < 0 ? ' (en contra)' : '');
      $('agOpt-' + o.id).classList.toggle('sel', n !== 0);
    });
  }
  function resultadosHTML(v) {
    var r = v.resultado; if (!r) return '<div class="panel">Contando votos… recarga en un momento.</div>';
    var max = Math.max.apply(null, r.opciones.map(function (o) { return Math.abs(o.votos); }).concat([1]));
    var s = '<h2>Resultados</h2><p class="muted small">' + plural(r.participantes, 'persona votó', 'personas votaron') + (r.metodo === 'cuadratica' ? ' · usaron ' + r.creditosUsados + ' de ' + r.creditosDisponibles + ' créditos disponibles' : '') + '.</p>';
    if (r.empate) s += '<div class="panel warn">Hay un empate en el primer lugar. Las reglas del espacio deben decidir cómo seguir.</div>';
    s += r.opciones.map(function (o) {
      return '<div class="res"><div class="rl"><span>' + esc(o.texto) + '</span><b>' + plural(o.votos, 'voto', 'votos') + '</b></div><div class="barra"><i style="width:' + (Math.max(0, o.votos) / max * 100) + '%"></i></div>' +
        '<div class="small muted">' + plural(o.personas, 'persona le puso votos', 'personas le pusieron votos') + (r.metodo === 'cuadratica' ? ' · ' + o.creditos + ' créditos' + (o.enContra ? ' · ' + o.aFavor + ' a favor y ' + o.enContra + ' en contra' : '') : '') + '</div></div>';
    }).join('');
    s += '<div class="panel"><h3>Comprueba el resultado tú mismo</h3><p class="small">Todas las papeletas se publican sin nombres. Tu navegador puede descargarlas, volver a contar y comparar con la huella publicada.</p>' +
      '<div class="hash">Huella publicada: ' + esc(r.huella) + '</div><div class="row" style="margin-top:10px"><button class="btn" data-act="recontar">Recontar en mi navegador</button></div><div id="agRecuento"></div>' +
      '<h3>Verifica tu comprobante</h3>' + verificarHTML() + '</div>';
    return s;
  }

  // Recuento independiente: mismo cálculo que el servidor, hecho en el navegador.
  function canonico(x) {
    if (Array.isArray(x)) return '[' + x.map(canonico).join(',') + ']';
    if (x && typeof x === 'object') return '{' + Object.keys(x).sort().map(function (k) { return JSON.stringify(k) + ':' + canonico(x[k]); }).join(',') + '}';
    return JSON.stringify(x === undefined ? null : x);
  }
  function sha256(texto) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  }
  function recontar(btn) {
    var v = S.votacion;
    ocupado(btn, true, 'Recontando…');
    api('GET', '/votaciones/' + v.id + '/papeletas').then(function (d) {
      var tot = {}; d.votacion.opciones.forEach(function (o) { tot[o.id] = 0; });
      d.papeletas.forEach(function (p) { p.asignacion.forEach(function (a) { if (a.opcionId in tot) tot[a.opcionId] += a.votos; }); });
      var obj = { votacion: v.id, metodo: d.votacion.metodo, opciones: d.votacion.opciones.map(function (o) { return o.id; }),
        papeletas: d.papeletas.map(function (p) { return [p.reciboHash, p.asignacion.map(function (a) { return [a.opcionId, a.votos]; })]; }) };
      return sha256(canonico(obj)).then(function (h) {
        var okH = h === v.resultado.huella;
        var okT = v.resultado.opciones.every(function (o) { return tot[o.id] === o.votos; });
        $('agRecuento').innerHTML = '<div class="panel ' + (okH && okT ? '' : 'warn') + '" style="margin-top:10px"><b>' + (okH && okT ? '✓ Tu recuento coincide con el resultado publicado.' : '✗ Tu recuento NO coincide con el resultado publicado.') + '</b>' +
          '<p class="small" style="margin:6px 0 0">' + d.papeletas.length + ' papeletas descargadas. ' + d.votacion.opciones.map(function (o) { return esc(o.texto) + ': ' + tot[o.id]; }).join(' · ') + '</p><div class="hash">Huella calculada: ' + esc(h) + '</div></div>';
      });
    }).catch(function (e) { $('agRecuento').innerHTML = '<p class="msg err">' + esc(e.message) + '</p>'; }).then(function () { ocupado(btn, false); });
  }

  /* ---------- formularios de coordinación ---------- */
  function formVotacion(asuntoId) {
    var box = $('agFormVot'); if (!box) return;
    var props = asuntoId ? api('GET', '/asuntos/' + asuntoId + '/propuestas') : Promise.resolve({ propuestas: [] });
    props.then(function (r) {
      var ps = r.propuestas.filter(function (p) { return p.estado === 'abierta' || p.estado === 'congelada'; });
      var manana = new Date(Date.now() + 7 * 86400000); manana.setMinutes(0, 0, 0);
      var local = new Date(manana.getTime() - manana.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      box.innerHTML = '<div class="panel" style="margin-top:10px"><label class="f" for="agVT">Título</label><input type="text" id="agVT" maxlength="160">' +
        '<label class="f" for="agVP">Pregunta <small>Clara y neutral.</small></label><input type="text" id="agVP" maxlength="600">' +
        '<label class="f" for="agVM">Método</label><select id="agVM"><option value="cuadratica">Cuadrática (expresar prioridades e intensidad)</option><option value="simple">Simple (una opción por persona)</option></select>' +
        (ps.length ? '<label class="f">Propuestas que se votan <small>Su texto quedará fijado mientras dure la votación.</small></label>' + ps.map(function (p) { return '<label class="check"><input type="checkbox" class="agVProp" value="' + esc(p.id) + '"> ' + esc(p.titulo) + ' (v' + p.version + ')</label>'; }).join('') : '') +
        '<label class="f" for="agVO">Otras opciones <small>Una por línea. Ej.: «Ninguna por ahora».</small></label><textarea id="agVO" style="min-height:80px"></textarea>' +
        '<div class="grid2"><div><label class="f" for="agVC">Créditos por persona</label><input type="number" id="agVC" value="100" min="4" max="10000"></div><div><label class="f" for="agVCi">Cierra</label><input type="datetime-local" id="agVCi" value="' + local + '"></div></div>' +
        '<label class="check"><input type="checkbox" id="agVEC"> Permitir votos en contra (solo cuadrática)</label>' +
        '<label class="check"><input type="checkbox" id="agVMP" checked> Solo pueden votar quienes ya eran parte del espacio al abrir</label>' +
        '<label class="f" for="agVR">Reglas (opcional) <small>Qué pasa con el resultado, cómo se resuelve un empate, etc.</small></label><textarea id="agVR" maxlength="3000" style="min-height:80px"></textarea>' +
        '<div class="row" style="margin-top:10px"><button class="btn pri" data-act="crearVotacion" data-asunto="' + esc(asuntoId || '') + '">Abrir votación ahora</button></div><p class="msg" id="agMsgVot"></p></div>';
    }).catch(function (e) { box.innerHTML = '<p class="msg err">' + esc(e.message) + '</p>'; });
  }
  function formSintesis(datos, modelo) {
    var b = datos || {};
    var lineas = function (x) { return esc((x || []).join('\n')); };
    $('agFormSint').innerHTML = '<div class="panel" style="margin-top:10px">' + (modelo ? '<p class="tag ia">Borrador generado con IA (' + esc(modelo) + '). Revísalo y corrígelo antes de publicar.</p>' : '') +
      '<label class="f" for="agSA">Puntos de acuerdo <small>Uno por línea. Solo coincidencias que varias personas expresaron.</small></label><textarea id="agSA">' + lineas(b.acuerdos) + '</textarea>' +
      '<label class="f" for="agSD">Puntos de desacuerdo <small>Uno por línea.</small></label><textarea id="agSD">' + lineas(b.desacuerdos) + '</textarea>' +
      '<label class="f" for="agSQ">Preguntas abiertas</label><textarea id="agSQ" style="min-height:70px">' + lineas(b.preguntasAbiertas) + '</textarea>' +
      '<label class="f" for="agST">Resumen breve</label><textarea id="agST">' + esc(b.texto || '') + '</textarea>' +
      '<div class="row" style="margin-top:10px"><button class="btn pri" data-act="guardarSintesis" data-publicar="1" data-ia="' + (modelo ? esc(modelo) : '') + '">Publicar síntesis</button><button class="btn" data-act="guardarSintesis" data-publicar="" data-ia="' + (modelo ? esc(modelo) : '') + '">Guardar borrador</button></div><p class="msg" id="agMsgSint"></p></div>';
  }

  /* ---------- otras vistas ---------- */
  function vMisAsuntos() {
    marcarSidebar('mis-asuntos');
    if (!sesion()) return pintar('Mis asuntos · Ágora', '<h1>Mis asuntos</h1><p>Inicia sesión para ver los asuntos que sigues.</p><button class="btn pri" data-act="login">Iniciar sesión</button>');
    cargando('Mis asuntos · Ágora');
    api('GET', '/yo/asuntos').then(function (d) {
      pintar('Mis asuntos · Ágora', '<h1>Asuntos que sigues</h1>' + (d.asuntos.length ? d.asuntos.map(function (a) {
        return tarjetaAsunto(a).replace('<h3>', '<div class="muted small">' + esc(a.espacioNombre) + '</div><h3>');
      }).join('') : '<div class="empty">Todavía no sigues asuntos. Abre uno y toca «Seguir este asunto».</div>'));
    }).catch(function (e) { falla('Mis asuntos · Ágora', e); });
  }

  function vRegistro(id) {
    marcarSidebar('espacio');
    cargando('Registro público · Ágora');
    Promise.all([api('GET', '/espacios/' + id + '/auditoria'), api('GET', '/auditoria/verificar')]).then(function (r) {
      var lista = r[0].entradas, ver = r[1];
      var NOM = { espacio_creado: 'Espacio creado', espacio_editado: 'Espacio editado', rol_asignado: 'Rol asignado', suspension: 'Suspensión', asunto_creado: 'Asunto planteado', asunto_institucional: 'Asunto institucional', etapa_cambiada: 'Cambio de etapa', respuesta_institucional: 'Respuesta institucional', intervencion_institucional: 'Intervención institucional', sintesis_publicada: 'Síntesis publicada', propuesta_creada: 'Propuesta creada', propuesta_version: 'Nueva versión de propuesta', propuesta_estado: 'Estado de propuesta', votacion_creada: 'Votación convocada', voto: 'Voto emitido (anónimo)', votacion_cerrada: 'Votación cerrada', votacion_anulada: 'Votación anulada', compromiso_registrado: 'Compromiso registrado', compromiso_actualizado: 'Avance de compromiso', moderacion: 'Decisión de moderación', apelacion_resuelta: 'Apelación resuelta' };
      pintar('Registro público · Ágora', '<a class="back" href="#/espacio/' + esc(id) + '">← Volver al espacio</a><h1>Registro público</h1>' +
        '<p class="lead">Las acciones con efecto institucional o comunitario quedan aquí. Cada entrada está encadenada a la anterior con una huella digital: si alguien alterara una entrada antigua, la cadena dejaría de cuadrar.</p>' +
        '<div class="panel ' + (ver.ok ? '' : 'warn') + '"><b>' + (ver.ok ? '✓ La cadena está íntegra' : '✗ La cadena no cuadra en la entrada ' + esc(ver.rotaEn) + ' (' + esc(ver.motivo) + ')') + '</b><div class="small muted">' + ver.revisadas + ' entradas revisadas en toda la plataforma.</div></div>' +
        (lista.length ? '<ul class="linea">' + lista.map(function (e) {
          var d = e.datos || {}, det = d.motivo || d.titulo || d.nombre || d.persona || (d.de ? (NOMBRE_ETAPA[d.de] || d.de) + ' → ' + (NOMBRE_ETAPA[d.a] || d.a) : '') || '';
          return '<li class="' + (/institucional|compromiso|organizacion|credencial/.test(e.tipo) ? 'institucional' : 'comunitaria') + '"><span class="small muted">#' + e.seq + ' · ' + esc(String(e.fecha).slice(0, 16).replace('T', ' ')) + '</span><br><b>' + esc(NOM[e.tipo] || e.tipo) + '</b>' + (det ? ' — ' + esc(det) : '') + '<div class="hash">' + esc(e.hash.slice(0, 24)) + '…</div></li>';
        }).join('') + '</ul>' : '<div class="empty">Sin entradas todavía.</div>'));
    }).catch(function (e) { falla('Registro público · Ágora', e); });
  }

  function vModeracion() {
    marcarSidebar('moderacion');
    if (!S.espacioId) return pintar('Moderación · Ágora', '<h1>Moderación</h1><p>Primero entra a un espacio.</p><a class="btn" href="#/">Ver espacios</a>');
    cargando('Moderación · Ágora');
    api('GET', '/espacios/' + S.espacioId + '/reportes').then(function (d) {
      var html = '<a class="back" href="#/espacio/' + esc(S.espacioId) + '">← Volver al espacio</a><h1>Moderación</h1>' +
        '<p class="lead">Decide según las reglas publicadas del espacio. Ocultar no es borrar: el contenido queda guardado, el motivo es visible y la decisión es apelable ante otra persona.</p>' +
        '<p class="muted small">No moderes contenido propio. La crítica legítima y el desacuerdo político no son motivo para ocultar.</p>';
      html += d.reportes.length ? d.reportes.map(function (r) {
        var apel = r.apelacion;
        return '<div class="panel"><div class="row"><span class="tag warn">' + esc(MOTIVOS[r.motivo] || r.motivo) + '</span><span class="tag">' + esc(r.objetoTipo) + '</span>' + (apel ? '<span class="tag inst">Apelación pendiente</span>' : '') + '<span class="muted small">' + fecha(r.fecha) + '</span></div>' +
          '<blockquote style="margin:10px 0;padding:8px 12px;border-left:3px solid var(--ag-border)">' + esc(r.contenido) + '<div class="small muted">— ' + esc(r.autorContenido) + '</div></blockquote>' +
          (r.detalle ? '<p class="small">Detalle del reporte: ' + esc(r.detalle) + '</p>' : '') +
          (apel ? '<p class="small"><b>Decisión:</b> ' + esc(r.decision.accion) + ' · ' + esc(r.decision.regla || '') + ' · ' + esc(r.decision.motivo) + ' (' + esc(r.decision.por) + ')</p><p class="small"><b>Apelación:</b> ' + esc(apel.texto) + '</p>' +
            '<label class="f" for="agApM-' + esc(r.id) + '">Motivo de tu resolución</label><input type="text" id="agApM-' + esc(r.id) + '" maxlength="600"><div class="row" style="margin-top:8px"><button class="btn" data-act="resolverApel" data-id="' + esc(r.id) + '" data-res="mantenida">Mantener</button><button class="btn pri" data-act="resolverApel" data-id="' + esc(r.id) + '" data-res="revertida">Revertir (volver a mostrar)</button></div>'
            : '<div class="grid2"><div><label class="f" for="agMA-' + esc(r.id) + '">Decisión</label><select id="agMA-' + esc(r.id) + '"><option value="ninguna">No infringe las reglas</option><option value="advertir">Advertir, sin ocultar</option><option value="ocultar">Ocultar</option></select></div><div><label class="f" for="agMR-' + esc(r.id) + '">Regla aplicada</label><input type="text" id="agMR-' + esc(r.id) + '" maxlength="200" placeholder="Ej.: Sin datos personales"></div></div>' +
            '<label class="f" for="agMM-' + esc(r.id) + '">Motivo (visible)</label><input type="text" id="agMM-' + esc(r.id) + '" maxlength="600"><div class="row" style="margin-top:8px"><button class="btn pri" data-act="decidir" data-id="' + esc(r.id) + '">Guardar decisión</button></div>') +
          '<p class="msg" id="agMsgMod-' + esc(r.id) + '"></p></div>';
      }).join('') : '<div class="empty">No hay reportes pendientes.</div>';
      pintar('Moderación · Ágora', html);
    }).catch(function (e) { falla('Moderación · Ágora', e); });
  }

  function vPlataforma() {
    marcarSidebar('plataforma');
    cargando('Operación · Ágora');
    Promise.all([api('GET', '/espacios'), api('GET', '/organizaciones')]).then(function (r) {
      var es = r[0].espacios, os = r[1].organizaciones;
      var opE = es.map(function (e) { return '<option value="' + esc(e.id) + '">' + esc(e.nombre) + '</option>'; }).join('');
      var html = '<h1>Operación de la plataforma</h1><p class="lead">Herramientas del equipo de LogoDemocracy: abrir espacios, verificar instituciones y otorgar credenciales. No sirven para gobernar los debates: eso corresponde a cada comunidad.</p>' +
        '<div class="panel"><h3>Abrir un espacio comunitario</h3><label class="f" for="agPN">Nombre</label><input type="text" id="agPN" maxlength="120"><label class="f" for="agPS">Identificador corto <small>Se usa en enlaces. Si lo dejas vacío, se genera del nombre.</small></label><input type="text" id="agPS" maxlength="80">' +
        '<label class="f" for="agPT">Territorio</label><input type="text" id="agPT" maxlength="160"><label class="f" for="agPD">Descripción</label><textarea id="agPD" maxlength="1200" style="min-height:70px"></textarea><label class="f" for="agPR">Reglas de convivencia iniciales</label><textarea id="agPR" maxlength="6000"></textarea>' +
        '<div class="row" style="margin-top:10px"><button class="btn pri" data-act="crearEspacio">Abrir espacio</button></div><p class="msg" id="agMsgPE"></p></div>' +
        '<div class="panel"><h3>Nombrar la primera coordinación de un espacio</h3><p class="muted small">Idealmente, la persona elegida por la comunidad. Después, la coordinación nombra a los demás.</p><label class="f" for="agPCE">Espacio</label><select id="agPCE">' + opE + '</select><label class="f" for="agPCM">Correo</label><input type="email" id="agPCM"><label class="f" for="agPCO">Motivo público</label><input type="text" id="agPCO" maxlength="200" placeholder="Ej.: elegida en asamblea vecinal del 5 de abril">' +
        '<div class="row" style="margin-top:10px"><button class="btn" data-act="primeraCoord">Nombrar coordinación</button></div><p class="msg" id="agMsgPC"></p></div>' +
        '<div class="panel inst"><h3>Verificar una institución</h3><label class="f" for="agPON">Nombre</label><input type="text" id="agPON" maxlength="160"><label class="f" for="agPOT">Tipo</label><select id="agPOT"><option value="municipalidad">Municipalidad</option><option value="publica">Otra institución pública</option><option value="comunitaria">Organización comunitaria</option><option value="fundacion">Fundación</option><option value="empresa">Empresa</option><option value="otra">Otra</option></select>' +
        '<label class="f">Espacios donde puede actuar</label>' + (es.map(function (e) { return '<label class="check"><input type="checkbox" class="agPOE" value="' + esc(e.id) + '"> ' + esc(e.nombre) + '</label>'; }).join('') || '<p class="muted small">Primero abre un espacio.</p>') +
        '<label class="f" for="agPONota">Cómo se verificó</label><input type="text" id="agPONota" maxlength="600"><div class="row" style="margin-top:10px"><button class="btn inst" data-act="crearOrg">Verificar institución</button></div><p class="msg" id="agMsgPO"></p></div>';
      html += '<h2>Instituciones y credenciales</h2>' + (os.length ? os.map(function (o) {
        return '<div class="panel inst"><div class="row"><b>' + esc(o.nombre) + '</b><span class="tag inst">' + esc(o.tipo) + '</span>' + (o.verificada ? '<span class="tag on">verificada</span>' : '') + '<span class="sp"></span><button class="btn sm" data-act="verCreds" data-id="' + esc(o.id) + '">Ver credenciales</button></div><div id="agCreds-' + esc(o.id) + '"></div>' +
          '<details class="more"><summary>Otorgar una credencial</summary><label class="f" for="agCM-' + esc(o.id) + '">Correo de la persona</label><input type="email" id="agCM-' + esc(o.id) + '"><label class="f" for="agCC-' + esc(o.id) + '">Cargo</label><input type="text" id="agCC-' + esc(o.id) + '" maxlength="120">' +
          '<label class="check"><input type="checkbox" class="agCP-' + esc(o.id) + '" value="publicar"> Publicar información</label><label class="check"><input type="checkbox" class="agCP-' + esc(o.id) + '" value="responder" checked> Responder oficialmente</label><label class="check"><input type="checkbox" class="agCP-' + esc(o.id) + '" value="comprometer"> Registrar compromisos</label>' +
          '<label class="f" for="agCV-' + esc(o.id) + '">Vigente hasta (opcional)</label><input type="date" id="agCV-' + esc(o.id) + '"><div class="row" style="margin-top:8px"><button class="btn inst" data-act="otorgar" data-id="' + esc(o.id) + '">Otorgar</button></div><p class="msg" id="agMsgCr-' + esc(o.id) + '"></p></details></div>';
      }).join('') : '<p class="muted">Aún no hay instituciones verificadas.</p>');
      pintar('Operación · Ágora', html);
    }).catch(function (e) { falla('Operación · Ágora', e); });
  }

  function vQueEs() {
    marcarSidebar('que-es');
    pintar('¿Qué es Ágora?', '<h1>¿Qué es Ágora?</h1>' +
      '<p class="lead">Ágora es el espacio de participación democrática de LogoDemocracy. Sirve para que una comunidad transforme preocupaciones individuales en problemas colectivos, los discuta, construya propuestas y les haga seguimiento.</p>' + ciclo('') +
      '<h2>El recorrido de un asunto</h2><ol>' +
      '<li><b>Problema.</b> Alguien plantea un asunto: qué pasa, dónde y a quién afecta.</li>' +
      '<li><b>Conversación.</b> Se comparten experiencias, preguntas y opiniones.</li>' +
      '<li><b>Debate.</b> Se ordenan argumentos a favor y en contra, evidencias con fuentes y preguntas. La coordinación escribe una síntesis que cualquiera puede cuestionar.</li>' +
      '<li><b>Propuestas.</b> Se escriben soluciones concretas, que varias personas pueden mejorar. Cada versión queda guardada.</li>' +
      '<li><b>Participación.</b> Si la comunidad lo decide, se vota. También se puede cerrar con una síntesis o presentar una propuesta a una institución.</li>' +
      '<li><b>Seguimiento.</b> Las instituciones registran compromisos y avances; la comunidad observa y aporta evidencias.</li></ol>' +
      '<h2>Quién puede hacer qué</h2><div class="scroll-x"><table class="tabla"><tr><th>Acción</th><th>Miembro</th><th>Moderación</th><th>Coordinación</th><th>Institución</th></tr>' +
      '<tr><td>Plantear asuntos, conversar, debatir, proponer, apoyar</td><td>Sí</td><td>Sí</td><td>Sí</td><td>Publica y responde en nombre de su institución</td></tr>' +
      '<tr><td>Votar</td><td>Sí</td><td>Sí</td><td>Sí</td><td>No por ser institución</td></tr>' +
      '<tr><td>Ocultar contenido que rompe las reglas (con motivo, apelable)</td><td>No</td><td>Sí</td><td>Sí</td><td><b>Nunca</b></td></tr>' +
      '<tr><td>Cambiar etapas, escribir la síntesis, convocar votaciones</td><td>No</td><td>No</td><td>Sí</td><td><b>Nunca</b></td></tr>' +
      '<tr><td>Registrar compromisos institucionales</td><td>No</td><td>No</td><td>No</td><td>Sí, con credencial</td></tr>' +
      '<tr><td>Alterar resultados de votación</td><td colspan="4">Nadie</td></tr></table></div>' +
      '<h2>Principios</h2><ul>' +
      '<li><b>La comunidad es la dueña del espacio.</b> La municipalidad participa como actor institucional: informa, responde y se compromete, pero no modera ni controla las conversaciones.</li>' +
      '<li><b>Transparencia.</b> Quién coordina y por qué es público. Las acciones relevantes quedan en un registro encadenado que cualquiera puede verificar.</li>' +
      '<li><b>Voto secreto y auditable.</b> El sistema separa quién votó de qué votó. Al cerrar, todas las papeletas se publican sin nombres para que cualquiera recuente.</li>' +
      '<li><b>Privacidad.</b> Ágora no usa tus datos de aprendizaje de los otros módulos ni los comparte con instituciones.</li>' +
      '<li><b>La IA ayuda, no decide.</b> Puede proponer un borrador de síntesis a la coordinación, siempre marcado y revisado por una persona.</li>' +
      '<li><b>Menores de 18 años.</b> Durante el piloto pueden leer, pero no escribir ni votar.</li></ul>' +
      '<div class="alcance">Una votación de Ágora expresa una preferencia de la comunidad. No reemplaza las decisiones ni las competencias legales de la municipalidad, el concejo u otros órganos públicos.</div>');
  }

  function vCuadratica() {
    marcarSidebar('cuadratica');
    pintar('Votación cuadrática · Ágora', '<h1>¿Cómo funciona la votación cuadrática?</h1>' +
      '<p class="lead">En una votación común, cada persona marca una opción y todos los votos pesan igual. La votación cuadrática permite además decir <b>cuánto te importa</b> cada cosa.</p>' +
      '<h2>Con peras y manzanas</h2><p>Imagina que recibes 100 fichas para repartir entre varias ideas para tu barrio. Poner un voto en una idea cuesta 1 ficha. Pero cada voto extra en la <b>misma</b> idea cuesta más:</p>' + tablaCostos(10) +
      '<p>El costo es el número de votos multiplicado por sí mismo. Por eso conviene repartir: 5 votos en una idea cuestan 25 fichas, pero 5 votos en cinco ideas distintas cuestan solo 5.</p>' +
      '<div class="panel"><h3>Pruébalo</h3><div class="calc"><label for="agCalc">Votos en una opción: <b id="agCalcV">3</b></label><input type="range" id="agCalc" min="0" max="10" value="3" data-calc="1"><div><span class="big" id="agCalcC">9</span> <span class="muted">créditos de 100</span></div><div class="barra"><i id="agCalcB" style="width:9%"></i></div></div></div>' +
      '<h2>¿Para qué sirve?</h2><p>Si a la mayoría le da un poco lo mismo y a un grupo le importa muchísimo, la votación común no lo muestra. La cuadrática sí: quien siente algo con fuerza puede concentrar votos, pero le sale caro, así que tiene que elegir qué es lo que más le importa.</p>' +
      '<h2>Lo que no hace</h2><ul><li>No garantiza por sí sola una decisión más democrática: depende de quién puede votar, de reglas claras y de que no haya trampas.</li><li>No reemplaza las competencias legales de autoridades y órganos públicos.</li><li>En Ágora se usa en pilotos, con reglas publicadas antes de votar y resultados que cualquiera puede recontar.</li></ul>' +
      '<h2>Cómo cuida Ágora la votación</h2><ul><li>Solo vota quien es parte del espacio (y, si así se configura, quien ya lo era cuando abrió la votación).</li><li>El sistema impide votar dos veces.</li><li>Tu voto es secreto: lo que votaste se guarda sin tu nombre.</li><li>Recibes un comprobante para verificar que tu voto está en el conteo.</li><li>Al cerrar, se publican todas las papeletas anónimas y tu navegador puede recontar.</li></ul>');
  }

  /* =========================================================
     ACCIONES (delegación de eventos)
     ========================================================= */
  var ACT = {
    ir: function (el) { ir(el.dataset.href); },
    recargar: function () { render(); },
    login: function () { pedirSesion(); },
    tab: function (el) { S.tabs[S.asunto.asunto.id] = el.dataset.tab; [].forEach.call(document.querySelectorAll('.ag .tabs button'), function (b) { b.setAttribute('aria-selected', String(b === el)); }); cargarTab(el.dataset.tab); },
    cerrarForm: function (el) { $(el.dataset.id).innerHTML = ''; },
    filtrar: function (el) { S.filtro = { etapa: el.dataset.etapa, q: val('agBuscar') }; vEspacio(S.espacioId, S.filtro); },
    buscar: function () { S.filtro = { etapa: (S.filtro || {}).etapa || '', q: val('agBuscar') }; vEspacio(S.espacioId, S.filtro); },
    unirse: function (el) {
      if (!$('agAcepto').checked) return mensaje('agMsgUnirse', 'Marca la casilla para aceptar las reglas.', 'err');
      accion(el, 'agMsgUnirse', function () { return api('POST', '/espacios/' + S.espacioId + '/unirse', { aceptoReglas: true }).then(function () { vEspacio(S.espacioId); }); });
    },
    salir: function (el) { if (confirm('¿Salir de este espacio? Podrás volver cuando quieras.')) accion(el, null, function () { return api('POST', '/espacios/' + S.espacioId + '/salir').then(function () { vEspacio(S.espacioId); }); }); },
    nuevoAsunto: function () { formNuevoAsunto(); },
    crearAsunto: function (el) {
      accion(el, 'agMsgAsunto', function () {
        return api('POST', '/espacios/' + S.espacioId + '/asuntos', { titulo: val('agAT'), descripcion: val('agAD'), categoria: val('agAC'), contexto: val('agACtx'), fuentes: leerFuentes('agA', 2), comoOrganizacion: val('agAComo') || undefined })
          .then(function (d) { ir('#/asunto/' + d.asunto.id); });
      });
    },
    asignarRol: function (el) {
      accion(el, 'agMsgRol', function () { return api('POST', '/espacios/' + S.espacioId + '/roles', { email: val('agRolEmail'), rol: val('agRolRol'), motivo: val('agRolMotivo') }).then(function (d) { mensaje('agMsgRol', 'Listo: ' + d.nombre + ' ahora es ' + d.rol + '.', 'ok'); }); });
    },
    guardarReglas: function (el) { accion(el, 'agMsgReglas', function () { return api('PUT', '/espacios/' + S.espacioId, { reglas: val('agReglas') }).then(function () { mensaje('agMsgReglas', 'Reglas guardadas.', 'ok'); }); }); },
    seguir: function (el) {
      var on = !!el.dataset.on, id = S.asunto.asunto.id;
      accion(el, null, function () { return api(on ? 'DELETE' : 'POST', '/asuntos/' + id + '/seguir').then(function (d) { el.dataset.on = d.siguiendo ? '1' : ''; el.dataset.txt = d.siguiendo ? '✓ Siguiendo' : 'Seguir este asunto'; }); });
    },
    intervenir: function (el) {
      var esp = el.dataset.espacio, como = val('agIvComo');
      var tipo = val('agIvTipo') || (esp === 'debate' ? 'pregunta' : 'opinion');
      var org = como && S.asunto.permisos.organizaciones.filter(function (o) { return o.id === como; })[0];
      if (org && org.permisos.indexOf('responder') >= 0) tipo = 'respuesta_institucional';
      var cuerpo = { espacio: esp, tipo: tipo, texto: val('agIvTxt'), posicion: val('agIvPos'), fuentes: esp === 'debate' ? leerFuentes('agIv', 2) : [], comoOrganizacion: como || undefined };
      accion(el, 'agMsgIv', function () { return api('POST', '/asuntos/' + S.asunto.asunto.id + '/intervenciones', cuerpo).then(function () { cargarTab(esp); }); });
    },
    responder: function (el) {
      var id = el.dataset.id, box = $('resp-' + id), p = S.asunto.permisos;
      if (box.innerHTML) { box.innerHTML = ''; return; }
      var orgs = p.organizaciones.filter(function (o) { return o.permisos.indexOf('responder') >= 0; });
      box.innerHTML = '<div style="margin-top:8px"><textarea id="agR-' + esc(id) + '" maxlength="3000" placeholder="Tu respuesta" style="min-height:80px"></textarea>' +
        (orgs.length ? '<select id="agRC-' + esc(id) + '" style="margin-top:6px">' + (p.participar ? '<option value="">Responder como yo</option>' : '') + orgs.map(function (o) { return '<option value="' + esc(o.id) + '">' + esc(o.nombre) + ' — respuesta institucional</option>'; }).join('') + '</select>' : '') +
        '<div class="row" style="margin-top:6px"><button class="btn sm pri" data-act="enviarRespuesta" data-id="' + esc(id) + '">Responder</button></div><p class="msg" id="agRM-' + esc(id) + '"></p></div>';
      $('agR-' + id).focus();
    },
    enviarRespuesta: function (el) {
      var id = el.dataset.id, como = val('agRC-' + id), tab = S.tabs[S.asunto.asunto.id];
      var espacio = tab === 'debate' ? 'debate' : 'conversacion';
      accion(el, 'agRM-' + id, function () {
        return api('POST', '/asuntos/' + S.asunto.asunto.id + '/intervenciones', { espacio: espacio, tipo: como ? 'respuesta_institucional' : 'respuesta', texto: val('agR-' + id), respondeA: id, comoOrganizacion: como || undefined })
          .then(function () { cargarTab(espacio); });
      });
    },
    reportar: function (el) {
      if (!sesion()) return pedirSesion();
      var motivos = Object.keys(MOTIVOS);
      var pick = prompt('¿Por qué reportas este contenido? Escribe el número:\n' + motivos.map(function (k, i) { return (i + 1) + '. ' + MOTIVOS[k]; }).join('\n') + '\n\nLa crítica y el desacuerdo no son motivo de reporte.');
      var i = parseInt(pick, 10) - 1; if (!(i >= 0 && i < motivos.length)) return;
      var detalle = prompt('Detalle (opcional):') || '';
      api('POST', '/reportes', { objetoTipo: el.dataset.tipo, objetoId: el.dataset.id, motivo: motivos[i], detalle: detalle })
        .then(function (d) { alert(d.yaReportado ? 'Ya habías reportado este contenido.' : d.mensaje); }).catch(function (e) { alert(e.message); });
    },
    apelar: function (el) {
      var t = prompt('Explica por qué crees que la decisión es incorrecta (mínimo 20 caracteres). La revisará una persona distinta de quien decidió.');
      if (!t) return;
      api('POST', '/apelaciones', { objetoTipo: el.dataset.tipo, objetoId: el.dataset.id, texto: t }).then(function (d) { alert(d.mensaje); }).catch(function (e) { alert(e.message); });
    },
    cambiarEtapa: function (el) {
      accion(el, 'agMsgEtapa', function () { return api('POST', '/asuntos/' + S.asunto.asunto.id + '/etapa', { etapa: val('agEtapa'), motivo: val('agEtapaMotivo') }).then(function () { S.tabs[S.asunto.asunto.id] = null; vAsunto(S.asunto.asunto.id); }); });
    },
    formSintesis: function () { formSintesis(); },
    borradorIA: function (el) {
      accion(el, null, function () {
        return api('POST', '/asuntos/' + S.asunto.asunto.id + '/sintesis/borrador-ia').then(function (d) { formSintesis(d.borrador, d.borrador.modelo || 'IA'); })
          .catch(function (e) { $('agFormSint').innerHTML = '<p class="msg err">' + esc(e.message) + '</p>'; });
      });
    },
    guardarSintesis: function (el) {
      var cuerpo = { acuerdos: val('agSA'), desacuerdos: val('agSD'), preguntasAbiertas: val('agSQ'), texto: val('agST'), publicar: !!el.dataset.publicar, origen: el.dataset.ia ? 'ia_revisada' : 'humana', modeloIA: el.dataset.ia || undefined };
      accion(el, 'agMsgSint', function () { return api('POST', '/asuntos/' + S.asunto.asunto.id + '/sintesis', cuerpo).then(function () { mensaje('agMsgSint', cuerpo.publicar ? 'Síntesis publicada en el debate.' : 'Borrador guardado.', 'ok'); if (S.tabs[S.asunto.asunto.id] === 'debate') cargarTab('debate'); }); });
    },
    publicarSintesis: function (el) { accion(el, 'agMsgPubS', function () { return api('POST', '/sintesis/' + el.dataset.id + '/publicar').then(function () { cargarTab('debate'); }); }); },
    corregir: function (el) { accion(el, 'agMsgCorr', function () { return api('POST', '/sintesis/' + el.dataset.id + '/correcciones', { texto: val('agCorr') }).then(function () { cargarTab('debate'); }); }); },
    formPropuesta: function () {
      var p = S.asunto.permisos;
      $('agFormProp').innerHTML = '<div class="panel" style="margin-top:10px"><label class="f" for="agNPt">Título <small>Qué propones, en una línea.</small></label><input type="text" id="agNPt" maxlength="160">' +
        '<label class="f" for="agNPx">Propuesta <small>Qué se haría, quién, cuándo, con qué recursos. Concreta y comprensible.</small></label><textarea id="agNPx" maxlength="8000" style="min-height:180px"></textarea>' +
        comoSelect('agNPc', p.organizaciones, 'publicar', !p.participar) +
        '<label class="check"><input type="checkbox" id="agNPb"> Guardar como borrador (solo lo verás tú y tus coautores)</label>' +
        '<div class="row" style="margin-top:10px"><button class="btn pri" data-act="crearPropuesta">Publicar propuesta</button><button class="btn link" data-act="cerrarForm" data-id="agFormProp">Cancelar</button></div><p class="msg" id="agMsgNP"></p></div>';
    },
    crearPropuesta: function (el) {
      accion(el, 'agMsgNP', function () {
        return api('POST', '/asuntos/' + S.asunto.asunto.id + '/propuestas', { titulo: val('agNPt'), texto: val('agNPx'), estado: $('agNPb').checked ? 'borrador' : 'abierta', comoOrganizacion: val('agNPc') || undefined })
          .then(function (d) { ir('#/propuesta/' + d.propuesta.id); });
      });
    },
    apoyar: function (el) {
      var on = !!el.dataset.on, id = S.propuesta.propuesta.id;
      accion(el, 'agMsgApoyo', function () {
        return api(on ? 'DELETE' : 'POST', '/propuestas/' + id + '/apoyo').then(function (d) {
          el.dataset.on = d.apoyada ? '1' : ''; el.dataset.txt = d.apoyada ? '✓ Apoyas esta propuesta' : 'Apoyar esta propuesta';
          el.classList.toggle('pri', !d.apoyada); $('agApoyos').textContent = plural(d.apoyos, 'apoyo', 'apoyos');
        });
      });
    },
    guardarVersion: function (el) {
      var x = S.propuesta.propuesta;
      accion(el, 'agMsgVer', function () { return api('PUT', '/propuestas/' + x.id, { titulo: val('agPEt'), texto: val('agPEx'), resumenCambio: val('agPEr'), versionBase: x.version }).then(function () { vPropuesta(x.id); }); });
    },
    verDiff: function (el) {
      var n = parseInt(el.dataset.n, 10), id = S.propuesta.propuesta.id, box = $('agDiff');
      box.innerHTML = '<div class="cargando">Comparando…</div>';
      Promise.all([api('GET', '/propuestas/' + id + '/versiones/' + (n - 1)), api('GET', '/propuestas/' + id + '/versiones/' + n)]).then(function (r) {
        var a = r[0].version, b = r[1].version;
        box.innerHTML = '<h3>Cambios de la versión ' + (n - 1) + ' a la ' + n + '</h3><p class="muted small">' + esc(b.resumenCambio) + ' — ' + esc(b.autor.nombre) + '. <ins style="text-decoration:none">Verde</ins>: agregado; <del>rojo</del>: quitado.</p>' +
          (a.titulo !== b.titulo ? '<p><b>Título:</b> <del>' + esc(a.titulo) + '</del> → <ins>' + esc(b.titulo) + '</ins></p>' : '') + diffPalabras(a.texto, b.texto);
        box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }).catch(function (e) { box.innerHTML = '<p class="msg err">' + esc(e.message) + '</p>'; });
    },
    estadoProp: function (el) {
      var id = S.propuesta.propuesta.id, est = el.dataset.estado;
      if (est === 'retirada' && !confirm('¿Retirar la propuesta? Podrás reabrirla después.')) return;
      accion(el, 'agMsgGest', function () { return api('POST', '/propuestas/' + id + '/estado', { estado: est }).then(function () { vPropuesta(id); }); });
    },
    presentar: function () {
      $('agPresentar').innerHTML = '<label class="f" for="agPA">¿A quién se presenta? <small>Ej.: «Concejo Municipal, sesión del 12 de mayo».</small></label><input type="text" id="agPA" maxlength="200"><div class="row" style="margin-top:8px"><button class="btn pri" data-act="confirmarPresentar">Marcar como presentada</button></div>';
    },
    confirmarPresentar: function (el) {
      var id = S.propuesta.propuesta.id;
      accion(el, 'agMsgGest', function () { return api('POST', '/propuestas/' + id + '/estado', { estado: 'presentada', presentadaA: val('agPA') }).then(function () { vPropuesta(id); }); });
    },
    coautor: function (el) {
      var id = S.propuesta.propuesta.id;
      accion(el, 'agMsgGest', function () { return api('POST', '/propuestas/' + id + '/coautores', { email: val('agCoEmail') }).then(function () { vPropuesta(id); }); });
    },
    formVotacion: function (el) { formVotacion(el.dataset.asunto); },
    crearVotacion: function (el) {
      var props = [].map.call(document.querySelectorAll('.agVProp:checked'), function (c) { return c.value; });
      var ci = val('agVCi');
      var cuerpo = {
        asuntoId: el.dataset.asunto || undefined, titulo: val('agVT'), pregunta: val('agVP'), metodo: val('agVM'),
        propuestaIds: props, opciones: val('agVO').split('\n').map(function (s) { return s.trim(); }).filter(Boolean),
        creditos: parseInt(val('agVC'), 10) || 100, permiteEnContra: $('agVEC').checked, requiereMembresiaPrevia: $('agVMP').checked,
        cierra: ci ? new Date(ci).toISOString() : '', reglasTexto: val('agVR')
      };
      accion(el, 'agMsgVot', function () { return api('POST', '/espacios/' + S.espacioId + '/votaciones', cuerpo).then(function (d) { ir('#/votacion/' + d.votacion.id); }); });
    },
    empezarVoto: function () {
      if (!$('agEntiendo').checked) return mensaje('agMsgEnt', 'Marca la casilla para confirmar que leíste cómo funciona.', 'err');
      S.voto = {}; $('agVoto').innerHTML = boletaHTML(S.votacion); pintarCreditos();
    },
    paso: function (el) {
      var v = S.votacion, id = el.dataset.op, d = parseInt(el.dataset.d, 10);
      var n = (S.voto[id] || 0) + d, min = v.permiteEnContra ? -v.maxVotosPorOpcion : 0;
      if (n > v.maxVotosPorOpcion || n < min) return;
      S.voto[id] = n; pintarCreditos();
    },
    enviarVoto: function (el) {
      var v = S.votacion, asig;
      if (v.metodo === 'simple') { var r = document.querySelector('input[name="agOp"]:checked'); if (!r) return mensaje('agMsgVoto', 'Elige una opción.', 'err'); asig = [{ opcionId: r.value, votos: 1 }]; }
      else {
        asig = Object.keys(S.voto).filter(function (k) { return S.voto[k]; }).map(function (k) { return { opcionId: k, votos: S.voto[k] }; });
        if (!asig.length) return mensaje('agMsgVoto', 'Pon al menos un voto.', 'err');
        if (costoTotal() > v.creditos) return mensaje('agMsgVoto', 'Usaste más créditos de los que tienes.', 'err');
      }
      var resumen = asig.map(function (a) { var o = v.opciones.filter(function (x) { return x.id === a.opcionId; })[0]; return '• ' + o.texto + (v.metodo === 'cuadratica' ? ': ' + a.votos + ' votos' : ''); }).join('\n');
      if (!confirm('Vas a enviar este voto (no se puede cambiar):\n\n' + resumen)) return;
      accion(el, 'agMsgVoto', function () {
        return api('POST', '/votaciones/' + v.id + '/votar', { asignacion: asig, entiendo: true }).then(function (d) {
          $('agVoto').innerHTML = '<div class="panel"><h3>✓ Tu voto quedó registrado</h3><p>' + esc(d.mensaje) + '</p><div class="recibo" id="agReciboTxt">' + esc(d.recibo) + '</div>' +
            '<div class="row"><button class="btn" data-act="copiar">Copiar comprobante</button></div><p class="small muted">Si pierdes el comprobante, tu voto igual cuenta; solo no podrás verificarlo.</p></div>';
        });
      });
    },
    copiar: function (el) {
      var t = $('agReciboTxt').textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { el.textContent = '✓ Copiado'; }, function () { prompt('Copia tu comprobante:', t); });
    },
    verificarRecibo: function (el) {
      accion(el, 'agMsgRecibo', function () {
        return api('POST', '/votaciones/' + S.votacion.id + '/verificar', { recibo: val('agRecibo') }).then(function (d) {
          mensaje('agMsgRecibo', d.incluido ? '✓ Tu voto está registrado' + (d.cerrada ? ' y fue contado.' : '. Se contará al cierre.') : 'Ese comprobante no corresponde a ningún voto de esta votación.', d.incluido ? 'ok' : 'err');
        });
      });
    },
    recontar: function (el) { recontar(el); },
    anular: function (el) {
      if (!confirm('¿Anular esta votación? Es irreversible y queda en el registro público.')) return;
      accion(el, 'agMsgAnular', function () { return api('POST', '/votaciones/' + S.votacion.id + '/anular', { motivo: val('agAnular') }).then(function () { vVotacion(S.votacion.id); }); });
    },
    formCompromiso: function () {
      var orgs = S.asunto.permisos.organizaciones.filter(function (o) { return o.permisos.indexOf('comprometer') >= 0; });
      $('agFormComp').innerHTML = '<div class="panel inst" style="margin-top:10px"><label class="f" for="agCOrg">Institución</label><select id="agCOrg">' + orgs.map(function (o) { return '<option value="' + esc(o.id) + '">' + esc(o.nombre) + '</option>'; }).join('') + '</select>' +
        '<label class="f" for="agCD">Compromiso <small>Qué se hará, de forma verificable.</small></label><textarea id="agCD" maxlength="2000"></textarea>' +
        '<div class="grid2"><div><label class="f" for="agCR">Unidad responsable</label><input type="text" id="agCR" maxlength="160"></div><div><label class="f" for="agCF">Fecha comprometida</label><input type="date" id="agCF"></div></div>' +
        '<div class="row" style="margin-top:10px"><button class="btn inst" data-act="crearCompromiso">Registrar compromiso</button></div><p class="msg" id="agMsgCN"></p></div>';
    },
    crearCompromiso: function (el) {
      accion(el, 'agMsgCN', function () {
        return api('POST', '/asuntos/' + S.asunto.asunto.id + '/compromisos', { comoOrganizacion: val('agCOrg'), descripcion: val('agCD'), responsable: val('agCR'), fechaComprometida: val('agCF') || undefined })
          .then(function () { cargarTab('seguimiento'); });
      });
    },
    actualizarCompromiso: function (el) {
      var id = el.dataset.id, comoOrg = el.dataset.org && $('agCompOrg-' + id) && $('agCompOrg-' + id).checked;
      var cuerpo = { texto: val('agCompTxt-' + id), evidencias: leerFuentes('agCe' + id, 2) };
      if (comoOrg) { cuerpo.comoOrganizacion = el.dataset.org; cuerpo.estado = val('agCompEst-' + id); }
      accion(el, 'agMsgComp-' + id, function () { return api('POST', '/compromisos/' + id + '/actualizaciones', cuerpo).then(function () { cargarTab('seguimiento'); }); });
    },
    decidir: function (el) {
      var id = el.dataset.id;
      accion(el, 'agMsgMod-' + id, function () { return api('POST', '/reportes/' + id + '/decision', { accion: val('agMA-' + id), regla: val('agMR-' + id), motivo: val('agMM-' + id) }).then(function () { vModeracion(); }); });
    },
    resolverApel: function (el) {
      var id = el.dataset.id;
      accion(el, 'agMsgMod-' + id, function () { return api('POST', '/reportes/' + id + '/apelacion', { resultado: el.dataset.res, motivo: val('agApM-' + id) }).then(function () { vModeracion(); }); });
    },
    crearEspacio: function (el) {
      accion(el, 'agMsgPE', function () {
        return api('POST', '/espacios', { nombre: val('agPN'), slug: val('agPS') || undefined, territorio: val('agPT'), descripcion: val('agPD'), reglas: val('agPR') })
          .then(function (d) { mensaje('agMsgPE', 'Espacio «' + d.espacio.nombre + '» abierto.', 'ok'); setTimeout(vPlataforma, 900); });
      });
    },
    primeraCoord: function (el) {
      accion(el, 'agMsgPC', function () { return api('POST', '/espacios/' + val('agPCE') + '/roles', { email: val('agPCM'), rol: 'coordinador', motivo: val('agPCO') }).then(function (d) { mensaje('agMsgPC', d.nombre + ' ahora coordina el espacio.', 'ok'); }); });
    },
    crearOrg: function (el) {
      var es = [].map.call(document.querySelectorAll('.agPOE:checked'), function (c) { return c.value; });
      accion(el, 'agMsgPO', function () { return api('POST', '/organizaciones', { nombre: val('agPON'), tipo: val('agPOT'), espacios: es, nota: val('agPONota') }).then(function () { vPlataforma(); }); });
    },
    verCreds: function (el) {
      var id = el.dataset.id, box = $('agCreds-' + id);
      api('GET', '/organizaciones/' + id + '/credenciales').then(function (d) {
        box.innerHTML = d.credenciales.length ? '<ul>' + d.credenciales.map(function (c) {
          return '<li>' + esc(c.nombre) + ' &lt;' + esc(c.email) + '&gt; · ' + esc(c.cargo || '') + ' · ' + esc((c.permisos || []).join(', ')) + (c.revocada ? ' <span class="tag bad">revocada</span>' : ' <button class="btn link sm" data-act="revocar" data-id="' + esc(c.id) + '" data-org="' + esc(id) + '">Revocar</button>') + '</li>';
        }).join('') + '</ul>' : '<p class="muted small">Sin credenciales.</p>';
      }).catch(function (e) { box.innerHTML = '<p class="msg err">' + esc(e.message) + '</p>'; });
    },
    otorgar: function (el) {
      var id = el.dataset.id, perms = [].map.call(document.querySelectorAll('.agCP-' + id + ':checked'), function (c) { return c.value; });
      accion(el, 'agMsgCr-' + id, function () {
        return api('POST', '/organizaciones/' + id + '/credenciales', { email: val('agCM-' + id), cargo: val('agCC-' + id), permisos: perms, vigenteHasta: val('agCV-' + id) || undefined })
          .then(function () { mensaje('agMsgCr-' + id, 'Credencial otorgada.', 'ok'); ACT.verCreds({ dataset: { id: id } }); });
      });
    },
    revocar: function (el) {
      var motivo = prompt('Motivo de la revocación (queda en el registro):'); if (!motivo) return;
      api('POST', '/credenciales/' + el.dataset.id + '/revocar', { motivo: motivo }).then(function () { ACT.verCreds({ dataset: { id: el.dataset.org } }); }).catch(function (e) { alert(e.message); });
    }
  };

  /* ---------- enrutador ---------- */
  function render() {
    var partes = location.hash.replace(/^#\/?/, '').split('/');
    var v = partes[0] || '', id = partes[1];
    if (v === 'espacio' && id) return vEspacio(id);
    if (v === 'asunto' && id) return vAsunto(id, partes[2]);
    if (v === 'propuesta' && id) return vPropuesta(id);
    if (v === 'votacion' && id) return vVotacion(id);
    if (v === 'registro' && id) return vRegistro(id);
    if (v === 'mis-asuntos') return vMisAsuntos();
    if (v === 'moderacion') return vModeracion();
    if (v === 'plataforma') return vPlataforma();
    if (v === 'que-es') return vQueEs();
    if (v === 'cuadratica') return vCuadratica();
    return vInicio();
  }

  var AGORA = {
    init: function () {
      root = $('viewContent'); titulo = $('viewTitle');
      if (!root) return;
      root.addEventListener('click', function (e) {
        var el = e.target.closest('[data-act]');
        if (!el || !root.contains(el)) return;
        var f = ACT[el.dataset.act]; if (!f) return;
        if (el.tagName === 'A' || el.dataset.act === 'ir') e.preventDefault();
        f(el, e);
      });
      root.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        var el = e.target.closest('[data-act="ir"]'); if (el) ir(el.dataset.href);
      });
      root.addEventListener('input', function (e) {
        if (!e.target.dataset || !e.target.dataset.calc) return;
        var n = parseInt(e.target.value, 10);
        $('agCalcV').textContent = n; $('agCalcC').textContent = n * n; $('agCalcB').style.width = Math.min(100, n * n) + '%';
      });
      [].forEach.call(document.querySelectorAll('.snav-item[data-view]'), function (b) {
        b.addEventListener('click', function () {
          var dv = b.dataset.view;
          ir(dv === 'inicio' ? '#/' : dv === 'espacio' ? (S.espacioId ? '#/espacio/' + S.espacioId : '#/') : '#/' + dv);
        });
      });
      window.addEventListener('hashchange', render);
      try { if (window.EventBus && EventBus.on) EventBus.on('identity:changed', function () { render(); }); } catch (e) {}
      // Mostrar «Operación» y «Moderación» si corresponde, aunque se entre por otra vista.
      if (S.espacioId && sesion()) api('GET', '/espacios/' + S.espacioId).then(function (d) { mostrarSidebar(d.permisos); }).catch(function () {});
      render();
    }
  };
  window.AGORA = AGORA;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { AGORA.init(); }); else AGORA.init();
})();

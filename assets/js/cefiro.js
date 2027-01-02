/* Céfiro · Entender qué trae la guerra para crear contenido de paz. Una idea por pantalla, hacia el lado.
   Lo que escribe la persona queda solo en su equipo: se guarda solo y no viaja salvo al pedir la mirada final. */
(function () {
  'use strict';
  var raiz = document.getElementById('cefiro'), D = null, INV = null, CIF = null, P = null, CLAVE = 'ld-cefiro', mirada = null, opinion = null, buscando = '', fallo = '', filtro = '';
  var SENTIDO = { trae: 'Pudo traerla', frena: 'La ha frenado', sin_ordenar: 'Sin ordenar' };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var $ = function (id) { return document.getElementById(id); }, plano = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  // El idioma de la página lo lleva i18n.js, que también se lo dice al servidor en cada pedido: la IA responde en ese idioma.
  var lengua = function () { return (window.LDI18N && LDI18N.current()) || 'es'; }, T = function (s) { return window.LDI18N ? LDI18N.t(s) : s; }, regional = function () { return lengua() === 'es' ? 'es-CL' : lengua(); };
  var ORIENTE = /[\u3040-\u30ff\u4e00-\u9fff]/, poco = function (s, n) { s = String(s || '').trim(); return s.length < (ORIENTE.test(s) ? Math.ceil(n / 2) : n); };
  var fecha = function (f) { if (!f) return ''; var s = String(f); return new Date(s.length === 10 ? s + 'T12:00:00' : s).toLocaleDateString(regional(), { day: 'numeric', month: 'long', year: 'numeric' }); };
  var fechaDe = function (p) { return !p.fecha ? '' : p.anio ? p.fecha.slice(0, 4) : p.mes ? new Date(p.fecha + 'T12:00:00').toLocaleDateString(regional(), { month: 'long', year: 'numeric' }) : fecha(p.fecha); };
  var seguro = function (u) { return /^https?:\/\//.test(u || '') ? u : ''; }, y = function (l) { try { return new Intl.ListFormat(regional(), { type: 'conjunction' }).format(l); } catch (e) { return l.join(', '); } };
  // ---- Lo guardado en este equipo ----
  var NUEVO = function () { return { v: 2, paises: [], causa: '', piezas: [], r: {}, idea: '', frase: '', firma: '' }; }, M = NUEVO();
  function abrir() { try { var x = JSON.parse(localStorage.getItem(CLAVE)); if (x && x.v === 2 && Array.isArray(x.piezas) && Array.isArray(x.paises)) M = Object.assign(M, x); } catch (e) {} }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(M)); } catch (e) {} }
  function admin() { try { return JSON.parse(localStorage.getItem('platform_user')).role === 'admin'; } catch (e) { return false; } }
  function api(u, cuerpo) {
    var t = null; try { t = localStorage.getItem('platform_token'); } catch (e) {}
    var h = t ? { Authorization: 'Bearer ' + t } : {}; if (cuerpo) h['Content-Type'] = 'application/json';
    return fetch('/api/cefiro' + u, { method: cuerpo ? 'POST' : 'GET', headers: h, body: cuerpo ? JSON.stringify(cuerpo) : undefined }).catch(function () { throw new Error('No hay conexión. Revisa tu internet e intenta de nuevo.'); })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || 'No se pudo responder. Intenta de nuevo.'); return d; }); });
  }
  var causa = function (id) { return D.causas.find(function (c) { return c.id === (id || M.causa); }); }, pais = function (id) { var n = ''; if (lengua() !== 'es') try { n = new Intl.DisplayNames([lengua()], { type: 'region' }).of(id); } catch (e) {} return n && n !== id ? n : (D.paises.find(function (p) { return p.id === id; }) || {}).nombre || id; };
  var donde = function (l) { l = l || M.paises; return l.length ? y(l.map(pais)) : T('El mundo'); }, clave = function () { return lengua() + ':' + M.causa + ':' + M.paises.join('-'); };
  // ---- Piezas ----
  function deCifras() { return ((CIF && CIF.lista) || []).map(function (d) { return { id: d.id, clase: 'dato', sentido: '', titulo: d.titulo, cita: d.lineas.join('. ') + '.', medio: d.medio, url: d.url, fecha: d.fecha, mes: d.mes, anio: d.anio, porque: d.mide, paises: M.paises }; }); }
  var fuente = function (p) { return [p.medio, fechaDe(p)].filter(Boolean).join(', '); };
  function pieza(p) { return '<li>' + (p.sentido ? '<span class="cf-m ' + p.sentido + '">' + SENTIDO[p.sentido] + '</span>' : '') + '<p><a href="' + esc(seguro(p.url)) + '" target="_blank" rel="noopener" data-no-i18n>' + esc(p.titulo) + '</a></p><p class="cf-d" data-no-i18n>' + esc(fuente(p)) + '</p>' + (p.original ? '<p class="cf-d">Traducción automática</p>' : '') + (p.cita && p.cita !== p.titulo ? '<p data-no-i18n>' + esc(p.cita) + '</p>' : '') + '<p class="cf-d">' + esc(p.porque) + '</p></li>'; }
  function cifra(d) { return '<li><p><b>' + esc(d.titulo) + '</b></p>' + d.lineas.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '<p class="cf-d">' + esc(d.mide) + '</p><p class="cf-d" data-no-i18n><a href="' + esc(seguro(d.url)) + '" target="_blank" rel="noopener">' + esc(d.medio) + '</a>, ' + esc(fechaDe(d)) + '</p></li>'; }
  // ---- Pantallas ----
  function poner(h, volver) { raiz.innerHTML = (volver ? '<p class="cf-volver"><a href="#' + volver[0] + '">← ' + volver[1] + '</a></p>' : '') + h; window.scrollTo(0, 0); var t = raiz.querySelector('h1'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } }
  var NADA = 'Que algo no aparezca no significa que no exista: solo que no lo encontramos en estas fuentes.';
  function inicio() {
    poner('<span class="cf-num">Céfiro, el viento que anuncia la primavera</span><h1>¿Qué trae la guerra?</h1><p class="cf-guia">Para evitar una guerra hay que entender de qué está hecha. Si muchas personas miramos sus causas, podemos verlas antes y hablar de paz con algo más que buenos deseos.</p>' +
      '<p>Céfiro es una prótesis cognitiva para quienes buscan la paz. Su objetivo es que puedas ver qué trae la guerra, con cifras, noticias y estudios de cualquier país, y crear tu propio contenido de paz.</p><div class="cf-acc"><a class="cf-b" href="#paises">Empezar</a><a class="cf-b2" href="#ejemplo">Ver un ejemplo</a>' + (M.piezas.length ? '<a class="cf-b2" href="#' + (M.idea ? 'idea' : 'piezas') + '">Seguir con lo mío</a>' : '') + '</div>' +
      '<p class="cf-volver"><a href="#como">Cómo trabaja y qué no puede hacer</a></p><p class="cf-volver"><a href="#fuentes">De dónde sale la información</a></p>' + (admin() ? '<p class="cf-volver"><a href="#permisos">Anotar permisos (equipo)</a></p>' : ''));
  }
  function como() {
    poner('<h1 class="cf-t">Cómo trabaja, y qué no puede hacer</h1><h2>Por qué mirar las causas</h2><p>Casi siempre hablamos de la guerra cuando ya empezó. Antes hubo una tierra en disputa, un negocio, un miedo, un acuerdo que no se cumplió. Son cosas que se pueden ver y nombrar. Mientras más personas las reconozcan, más difícil es que alguien decida una guerra sin que nadie pregunte por qué.</p>' +
      '<h2>Qué hace</h2><ol><li>Consulta cifras públicas sobre los países que elegiste.</li><li>Busca noticias y estudios en español, en inglés y, si la tenemos, en la prensa de esos países.</li><li>Una IA separa lo que pudo traer la guerra de lo que la ha frenado, y traduce a tu idioma lo que está en otro. Un programa comprueba que cada frase exista de verdad en la fuente.</li><li>Tú eliges, escribes y decides. La idea siempre es tuya.</li></ol>' +
      '<h2>Qué no puede hacer</h2><ul><li>No predice guerras ni las detiene.</li><li>No prueba que algo sea la causa. Muestra lo que pudo influir, según cada fuente.</li><li>No lo ve todo. Hay países con poca prensa libre y hechos que nadie registró.</li><li>La IA puede ordenar o traducir mal una noticia. Por eso cada pieza lleva su enlace: ábrelo antes de compartir.</li></ul><div class="cf-acc"><a class="cf-b" href="#paises">Empezar</a><a class="cf-b2" href="#fuentes">Ver todas las fuentes</a></div>', ['', 'Inicio']);
  }
  function opciones() { var q = plano(filtro).trim(), l = D.paises.filter(function (p) { return M.paises.indexOf(p.id) < 0 && (!q || plano(p.nombre).indexOf(q) >= 0 || plano(pais(p.id)).indexOf(q) >= 0); }); if (!q) return '<p class="cf-nota">Escribe las primeras letras.</p>'; return l.length ? '<ul class="cf-pa">' + l.slice(0, 8).map(function (p) { return '<li><button type="button" class="cf-b2" data-no-i18n data-mas="' + p.id + '">' + esc(pais(p.id)) + '</button></li>'; }).join('') + '</ul>' : '<p class="cf-nota">No encontramos ese país. Prueba con otro nombre.</p>'; }
  function elegirPaises() {
    poner('<h1 class="cf-t">¿Qué países quieres entender?</h1><p>Elige hasta ' + D.max + '. Puede ser el tuyo, otro, o varios que estén en conflicto.</p>' + (M.paises.length ? '<ul class="cf-pa">' + M.paises.map(function (p) { return '<li><button type="button" class="cf-b2" aria-pressed="true" data-no-i18n data-menos="' + p + '" aria-label="' + esc(T('Quitar') + ' ' + pais(p)) + '">' + esc(pais(p)) + ' ✕</button></li>'; }).join('') + '</ul>' : '') +
      (M.paises.length < D.max ? '<label for="cfP"><b>Busca un país</b></label><input id="cfP" type="text" autocomplete="off" value="' + esc(filtro) + '"><div id="cfO" aria-live="polite">' + opciones() + '</div>' : '') + '<div class="cf-acc">' + (M.paises.length ? '<a class="cf-b" href="#causa">Seguir</a>' : '<a class="cf-b2" href="#causa">Mirar el mundo entero</a>') + '</div>', ['', 'Inicio']);
  }
  function elegirCausa() {
    poner('<h1 class="cf-t">¿Por dónde quieres empezar?</h1><p><b data-no-i18n>' + esc(donde()) + '</b></p><p>Una guerra casi nunca tiene una sola causa: elige una para mirarla con calma. Después puedes volver por otra.</p><ul class="cf-lista">' + D.causas.map(function (c) { return '<li><a class="cf-s" href="#ver" data-causa="' + c.id + '"><b>' + esc(c.nombre) + '</b><span>' + esc(c.pregunta) + '</span></a></li>'; }).join('') + '</ul>', ['paises', 'Los países']);
  }
  function titulo() { return '<span class="cf-num" data-no-i18n>' + esc(donde()) + '</span><h1 class="cf-t">' + esc(causa().nombre) + '</h1>'; }
  function investigar() {
    var k = clave(); if (buscando === k) return; buscando = k; fallo = ''; INV = CIF = null; var b = { paises: M.paises, causa: M.causa }, mio = function () { return buscando === k; };
    api('/datos', b).catch(function () { return { lista: [], faltan: ['Las cifras'] }; }).then(function (d) { if (!mio()) return; CIF = d; if (location.hash === '#ver' && !INV) ver(); });
    api('/investigar', b).then(function (d) { if (!mio()) return; INV = d; }, function (e) { if (mio()) fallo = e.message; }).then(function () { if (mio() && location.hash === '#ver') ver(); });
  }
  function ver() {
    if (!causa()) return ir('causa'); if (buscando !== clave()) investigar(); var c = causa(), cif = CIF && CIF.lista.length ? '<h2>Las cifras</h2><ul class="cf-p">' + CIF.lista.map(cifra).join('') + '</ul>' : '';
    if (fallo) return poner(titulo() + '<p class="cf-aviso">' + esc(fallo) + '</p><div class="cf-acc"><button class="cf-b" type="button" data-ir="otra-vez">Intentar de nuevo</button></div>' + cif, ['causa', 'Las causas']);
    if (!INV) { poner(titulo() + '<p role="status">Estamos leyendo noticias y estudios de varios países. Demora cerca de un minuto.</p><p>Mientras tanto, piensa en esto: <b>' + esc(c.pregunta) + '</b></p><p>Buscamos ' + esc(c.trae) + '. Y también lo contrario: ' + esc(c.frena) + '.</p>' + cif, ['causa', 'Las causas']); return; }
    var de = function (s) { return INV.piezas.filter(function (p) { return p.sentido === s; }); }, grupo = function (s, t, n) { var l = de(s); return '<h2>' + t + '</h2>' + (l.length ? (n ? '<p class="cf-nota">' + (n === 1 ? 'Lo cuenta una sola fuente: tómalo con cuidado.' : 'Lo cuentan ' + n + ' fuentes distintas.') + '</p>' : '') + '<ul class="cf-p">' + l.map(pieza).join('') + '</ul>' : '<p class="cf-nota">No encontramos piezas.</p>'); }, sin = de('sin_ordenar');
    poner(titulo() + (INV.piezas.length ? '<p>Esto encontramos. Es lo que pudo influir, según cada fuente: no prueba que sea la causa.</p><div class="cf-acc"><a class="cf-b" href="#piezas">Crear con esto</a></div>' : '<p class="cf-aviso">No encontramos noticias ni estudios que traten de esto. Prueba con otra causa o con otro país.</p>') + (INV.avisos.length ? '<ul class="cf-av">' + INV.avisos.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>' : '') + cif +
      (CIF && CIF.faltan.length ? '<p class="cf-nota">No respondieron: ' + esc(CIF.faltan.join(', ')) + '.</p>' : '') + (sin.length ? '<h2>Lo que encontramos</h2><ul class="cf-p">' + sin.map(pieza).join('') + '</ul>' : INV.piezas.length ? grupo('trae', 'Lo que pudo traer la guerra', INV.fuentes.trae) + grupo('frena', 'Lo que la ha frenado', INV.fuentes.frena) : '') + '<p class="cf-nota">' + NADA + ' Revisado el ' + fecha(INV.hecha) + '.</p>', ['causa', 'Las causas']);
  }
  function mesa() { var l = INV ? INV.piezas : [], a = l.filter(function (p) { return p.sentido !== 'frena'; }), f = l.filter(function (p) { return p.sentido === 'frena'; }), out = [], i; for (i = 0; i < 9; i++) { if (f[i]) out.push(f[i]); if (a[i]) out.push(a[i]); } return out.slice(0, 9).concat(deCifras()); }
  function piezas() {
    var l = mesa(); M.piezas.forEach(function (p) { if (!l.some(function (q) { return q.id === p.id; })) l.unshift(p); }); if (l.length < 2) return ir(M.causa ? 'ver' : 'paises'); P = l;
    poner('<h1 class="cf-t">¿Con qué quieres hablar de paz?</h1><p>Elige al menos dos piezas. Las que frenaron una guerra valen tanto como las que la trajeron.</p><fieldset class="cf-op">' + l.map(function (p) { return '<label><input type="checkbox" data-pieza="' + esc(p.id) + '"' + (M.piezas.some(function (q) { return q.id === p.id; }) ? ' checked' : '') + '><span><span data-no-i18n>' + esc(p.titulo) + '</span><small>' + (p.sentido ? SENTIDO[p.sentido] : 'Cifra') + '</small><small data-no-i18n>' + esc(fuente(p)) + '</small></span></label>'; }).join('') + '</fieldset><p id="cfE" role="alert" class="cf-nota"></p><div class="cf-acc"><button class="cf-b" type="button" data-ir="piezas-ok">Seguir</button></div>', ['ver', 'Lo encontrado']);
  }
  function pregunta(i) {
    var q = D.preguntas[i]; if (!q) return ir('idea'); var v = M.r[q.id] || '', ops = q.opciones ? M.piezas.filter(function (p) { return p.sentido === q.opciones || p.sentido === 'sin_ordenar'; }) : [], val = ops.map(function (p) { return p.titulo + ' (' + fuente(p) + ')'; }), propia = v && v !== 'nose' && val.indexOf(v) < 0, yo = propia || !ops.length && !v;
    var op = function (x, t, c, ia) { return '<label' + (ia ? ' data-no-i18n' : '') + '><input type="radio" name="cfQ" value="' + esc(x) + '"' + (c ? ' checked' : '') + '><span>' + t + '</span></label>'; };
    poner('<span class="cf-num">Pregunta ' + (i + 1) + ' de ' + D.preguntas.length + '</span><h1 class="cf-t">' + esc(q.texto) + '</h1><fieldset class="cf-op">' + val.map(function (t) { return op(t, esc(t), v === t, true); }).join('') + op('_yo', 'Lo escribo yo', yo) + op('nose', 'Todavía no lo sé', v === 'nose') + '</fieldset><label id="cfYo"' + (yo ? '' : ' hidden') + '><b>Tu respuesta</b><textarea id="cfT" maxlength="600">' + (propia ? esc(v) : '') + '</textarea></label><p id="cfE" role="alert" class="cf-nota"></p><div class="cf-acc"><button class="cf-b" type="button" data-resp="' + i + '">Seguir</button></div>', i ? ['p/' + i, 'Pregunta anterior'] : ['piezas', 'Las piezas']);
  }
  function respuestas(r) { return D.preguntas.map(function (q) { var v = r[q.id]; return '<li><b>' + esc(q.texto) + '</b>' + (!v || v === 'nose' ? '<p>Todavía no lo sé.</p>' : '<p data-no-i18n>' + esc(v) + '</p>') + '</li>'; }).join(''); }
  function idea() {
    poner('<h1 class="cf-t">Tu idea de paz</h1><p>Con tus palabras: qué puede traer la guerra, y qué propones para que no llegue.</p><label for="cfI"><b>Tu idea</b></label><textarea id="cfI" maxlength="1500">' + esc(M.idea) + '</textarea><p class="cf-nota">Se guarda sola en este equipo.</p><p id="cfE" role="alert" class="cf-nota"></p><div class="cf-acc"><button class="cf-b" type="button" data-ir="idea-ok">Ver la mirada de Céfiro</button></div><details><summary>Lo que respondiste</summary><ul class="cf-p">' + respuestas(M.r) + '</ul></details>', ['p/' + D.preguntas.length, 'Las preguntas']);
  }
  var cuerpo = function () { return { paises: M.paises, causa: M.causa, piezas: M.piezas, respuestas: M.r, idea: M.idea }; }, verOpinion = function () { return '<h2>Opina la IA</h2><p data-no-i18n dir="auto">' + esc(opinion.observacion) + '</p><p data-no-i18n dir="auto"><b>' + esc(opinion.pregunta) + '</b></p><p class="cf-nota">Lo escribió una IA y puede equivocarse. Solo leyó tus piezas y lo que escribiste.</p>'; };
  function verMirada() {
    if (!mirada) { poner('<h1 class="cf-t">La mirada de Céfiro</h1><p role="status">Revisando tu idea…</p>'); return api('/mirada', cuerpo()).then(function (d) { mirada = d.avisos; if (location.hash === '#mirada') verMirada(); }).catch(function (e) { if (location.hash === '#mirada') poner('<h1 class="cf-t">La mirada de Céfiro</h1><p class="cf-aviso">' + esc(e.message) + '</p>', ['idea', 'Mi idea']); }); }
    var b = mirada.some(function (x) { return x.bloquea; });
    poner('<h1 class="cf-t">La mirada de Céfiro</h1><p>' + (mirada.length ? 'Son avisos, no correcciones. Tú decides si cambias algo.' : 'Las reglas no encontraron nada que avisar.') + '</p>' + (mirada.length ? '<ul class="cf-p">' + mirada.map(function (x) { return '<li>' + esc(x.texto) + '</li>'; }).join('') + '</ul>' : '') + (b ? '' : '<div id="cfIA">' + (opinion ? verOpinion() : '<div class="cf-acc"><button class="cf-b2" type="button" data-ir="ia">Pedir la opinión de la IA</button></div>') + '</div>') + '<div class="cf-acc">' + (b ? '' : '<a class="cf-b" href="#compartir">Mi idea está lista</a>') + '<a class="cf-b2" href="#idea">Cambiar mi idea</a></div>', ['idea', 'Mi idea']);
  }
  var firma = function () { return M.firma.trim() || T('Una persona que busca la paz'); };
  function texto() { return M.idea.trim() + '\n\n' + firma() + ', ' + fecha(new Date().toISOString()) + '\n' + donde() + '. ' + T(causa().nombre) + '.\n\n' + T('En qué me basé:') + '\n' + M.piezas.map(function (p) { return '• ' + p.titulo + ' (' + fuente(p) + ') ' + seguro(p.url); }).join('\n') + '\n\n' + T('Hecho con Céfiro, de LogoDemocracy.') + ' https://www.logodemocracy.tech'; }
  function primera() { var t = M.idea.trim(), f = (t.match(/^[^]*?(?:[.!?…؟।](?=\s|$)|[。！？])/) || [t])[0]; return f.length <= 180 ? f : f.slice(0, 177).replace(/\s+\S*$/, '') + '…'; }
  function compartir() {
    if (!mirada || mirada.some(function (x) { return x.bloquea; })) return ir('mirada'); if (!M.frase) M.frase = primera();
    poner('<h1 class="cf-t">Tu contenido de paz</h1><label for="cfFr"><b>La frase de tu imagen</b></label><textarea id="cfFr" class="cf-corta" maxlength="180">' + esc(M.frase) + '</textarea><label for="cfF"><b>¿Cómo quieres firmar?</b> Es opcional.</label><input id="cfF" type="text" maxlength="40" autocomplete="off" value="' + esc(M.firma) + '"><canvas id="cfC" class="cf-img" width="1080" height="1350" role="img" aria-label="Imagen con tu frase y tus fuentes"></canvas><div class="cf-acc"><button class="cf-b" type="button" data-ir="imagen">Compartir la imagen</button><button class="cf-b2" type="button" data-ir="enviar">Compartir el texto con sus fuentes</button></div><p id="cfE" role="status" class="cf-nota">Nada se publica solo. Tú eliges dónde y con quién.</p><h2>Tu idea completa</h2><p class="cf-idea" data-no-i18n dir="auto">' + esc(M.idea) + '</p><h2>En qué te basaste</h2><ul class="cf-p">' + M.piezas.map(pieza).join('') + '</ul><div class="cf-acc"><button class="cf-b2" type="button" data-ir="otra">Mirar otra causa</button><button class="cf-b2" type="button" data-ir="nueva">Empezar de nuevo</button></div>', ['mirada', 'La mirada de Céfiro']);
    dibujar();
  }
  // La imagen se dibuja en el equipo de la persona. El texto se achica hasta caber: nunca se corta.
  function dibujar() {
    var c = $('cfC'); if (!c) return; var g = c.getContext('2d'), W = 1080, H = 1350, X = 84, TI = '"Bricolage Grotesque",system-ui,sans-serif', UI = '"Instrument Sans",system-ui,sans-serif', alta = /[\u0600-\u06ff\u0900-\u097f\u3040-\u30ff\u4e00-\u9fff]/.test(M.frase) ? 1.35 : 1.12;
    // El árabe se escribe desde la derecha. El chino y el japonés no separan con espacios: se corta entre palabras con el segmentador del navegador.
    var poner1 = function (t, x, y) { var der = /^[^\p{L}]*[\u0590-\u08ff]/u.test(t); g.direction = der ? 'rtl' : 'ltr'; g.textAlign = der ? 'right' : 'left'; g.fillText(t, der ? W - x : x, y); };
    var trozos = function (t) { if (!ORIENTE.test(t)) return String(t).split(/(?<=\s)(?=\S)/); try { return Array.from(new Intl.Segmenter(lengua(), { granularity: 'word' }).segment(t), function (s) { return s.segment; }).reduce(function (a, s) { if (a.length && /^[\p{P}\s]+$/u.test(s)) a[a.length - 1] += s; else a.push(s); return a; }, []); } catch (e) { return Array.from(t); } };
    var renglones = function (t, f, w) { g.font = f; var out = [], a = ''; trozos(String(t).replace(/\s+/g, ' ').trim()).forEach(function (p) { if (a && g.measureText((a + p).trim()).width > w) { out.push(a.trim()); a = p; } else a += p; }); if (a.trim()) out.push(a.trim()); return out; };
    g.fillStyle = '#bfe3f5'; g.fillRect(0, 0, W, H); g.fillStyle = '#15161b'; g.textBaseline = 'alphabetic';
    var yy = 128; renglones(donde() + ': ' + (lengua() === 'es' ? causa().nombre.charAt(0).toLowerCase() + causa().nombre.slice(1) : T(causa().nombre)), '600 38px ' + UI, W - X * 2).slice(0, 2).forEach(function (l) { poner1(l, X, yy); yy += 50; }); g.fillRect(X, yy - 10, W - X * 2, 6);
    var t = 100, l, alto = 700; do { t -= 4; l = renglones(M.frase, '800 ' + t + 'px ' + TI, W - X * 2); } while (t > 40 && (l.length * t * alta > alto || l.some(function (r) { return g.measureText(r).width > W - X * 2; }))); yy += 40 + t; g.font = '800 ' + t + 'px ' + TI; l.forEach(function (r) { poner1(r, X, yy); yy += t * alta; });
    g.font = '600 36px ' + UI; poner1(firma(), X, 1090); var m = M.piezas.map(function (p) { return p.medio; }).filter(function (x, i, a) { return a.indexOf(x) === i; }); g.fillStyle = '#3a3d47'; renglones(T('Fuentes:') + ' ' + m.slice(0, 5).join(', ') + (m.length > 5 ? ' +' + (m.length - 5) : ''), '400 29px ' + UI, W - X * 2).slice(0, 3).forEach(function (r, i) { poner1(r, X, 1142 + i * 38); });
    g.fillStyle = '#15161b'; g.fillRect(0, H - 76, W, 76); g.fillStyle = '#fff'; g.font = '600 32px ' + UI; g.direction = 'ltr'; g.textAlign = 'left'; g.fillText('Céfiro · LogoDemocracy', X, H - 27); var s = 'logodemocracy.tech'; g.fillText(s, W - X - g.measureText(s).width, H - 27);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(dibujar);
  function ejemplo() {
    var e = D.ejemplo; poner('<span class="cf-num">Un ejemplo terminado, hecho por el equipo</span><h1 class="cf-t">' + esc(e.titulo) + '</h1><p>Así puede quedar lo que tú hagas, con los países y la causa que elijas.</p><h2>La idea</h2><p class="cf-idea">' + esc(e.idea) + '</p><h2>Las respuestas</h2><ul class="cf-p">' + respuestas(e.respuestas) + '</ul><h2>En qué se basa</h2><ul class="cf-p">' + e.piezas.map(pieza).join('') + '</ul><div class="cf-acc"><a class="cf-b" href="#paises">Hacer la mía</a></div>', ['', 'Inicio']);
  }
  function fuentes() {
    var g = [['uso', 'Las que Céfiro consulta hoy'], ['lista', 'Las que se pueden usar y vienen después'], ['espera', 'Las que necesitan permiso o una clave']];
    var est = function (b) { var q = b.estado === 'clave' ? 'la clave' : 'permiso'; return b.estado === 'permiso' || b.estado === 'clave' ? '<p class="cf-d">' + (b.respuesta ? 'Nos respondieron: ' + esc(b.respuesta) : b.enviado ? 'Pedimos ' + q + ' el ' + fecha(b.enviado) + ' y esperamos respuesta.' : 'Todavía no pedimos ' + q + '.') + '</p>' : ''; };
    poner('<h1 class="cf-t">De dónde sale la información</h1><p>Aquí están las fuentes que usamos, las que vienen y las que todavía no podemos usar.</p>' + g.map(function (x) { var l = D.bases.filter(function (b) { return x[0] === 'espera' ? b.estado === 'permiso' || b.estado === 'clave' : b.estado === x[0]; }); return '<h2>' + x[1] + ' (' + l.length + ')</h2><ul class="cf-p">' + l.map(function (b) { return '<li><b>' + (b.url ? '<a href="' + esc(seguro(b.url)) + '" target="_blank" rel="noopener">' + esc(b.nombre) + '</a>' : esc(b.nombre)) + '</b><p>' + esc(b.aporta) + '.</p>' + (b.nota ? '<p class="cf-d">' + esc(b.nota) + '</p>' : '') + est(b) + '</li>'; }).join('') + '</ul>'; }).join('') + '<p class="cf-nota">' + NADA + '</p>', ['', 'Inicio']);
  }
  var R = null;
  function permisos() {
    if (!R) { poner('<h1 class="cf-t">Permisos</h1><p role="status">Cargando…</p>'); return api('/permisos').then(function (d) { R = d; if (location.hash === '#permisos') permisos(); }).catch(function (e) { poner('<h1 class="cf-t">Permisos</h1><p class="cf-aviso">' + esc(e.message) + '</p>', ['', 'Inicio']); }); }
    poner('<h1 class="cf-t">Permisos</h1><p>Anota cuándo mandaste cada correo y qué respondieron. Se ve en la página de fuentes.</p><p id="cfE" role="alert" class="cf-nota"></p>' + R.permisos.map(function (p) { var a = R.anotados[p.n] || {}; return '<details><summary>' + p.n + '. ' + esc(p.bases.join(', ')) + (a.enviado ? ' (enviado)' : '') + '</summary><label>Fecha de envío<input type="date" id="cfD' + p.n + '" value="' + esc(a.enviado) + '"></label><label>Respuesta<input type="text" maxlength="300" id="cfR' + p.n + '" value="' + esc(a.respuesta) + '"></label><div class="cf-acc"><button class="cf-b2" type="button" data-permiso="' + p.n + '">Guardar</button></div></details>'; }).join(''), ['', 'Inicio']);
  }
  // ---- Navegación y acciones ----
  function decir(t) { var e = $('cfE'); if (e) { e.textContent = t; e.scrollIntoView({ block: 'nearest' }); } }
  function ir(h) { if (location.hash === '#' + h) pintar(); else location.hash = h; }
  function cambio() { mirada = null; opinion = null; guardar(); }
  function empezar(c) { M.piezas = []; M.r = {}; M.idea = ''; M.frase = ''; if (c !== undefined) M.causa = c; cambio(); }
  var PANTALLAS = { como: como, paises: elegirPaises, causa: elegirCausa, ver: ver, piezas: piezas, ejemplo: ejemplo, fuentes: fuentes, permisos: permisos };
  function pintar() {
    var h = location.hash.slice(1), x = h.split('/'); if (PANTALLAS[h]) return PANTALLAS[h](); if (!h) return inicio(); if (M.piezas.length < 2) return ir('piezas');
    if (x[0] === 'p') return pregunta(Number(x[1]) - 1); if (h === 'idea') return idea(); if (poco(M.idea, 20)) return ir('idea'); if (h === 'mirada') return verMirada(); if (h === 'compartir') return compartir(); inicio();
  }
  raiz.addEventListener('change', function (e) {
    var t = e.target; if (t.dataset.pieza) { M.piezas = M.piezas.filter(function (p) { return p.id !== t.dataset.pieza; }); if (t.checked) { if (M.piezas.length >= 9) { t.checked = false; return decir('Con nueve piezas es suficiente. Quita una para sumar otra.'); } M.piezas.push(P.find(function (p) { return p.id === t.dataset.pieza; })); } cambio(); }
    if (t.name === 'cfQ') { $('cfYo').hidden = t.value !== '_yo'; if (t.value === '_yo') $('cfT').focus(); }
  });
  raiz.addEventListener('input', function (e) { var t = e.target; if (t.id === 'cfI') { M.idea = t.value; M.frase = ''; cambio(); } if (t.id === 'cfFr') { M.frase = t.value; guardar(); dibujar(); } if (t.id === 'cfF') { M.firma = t.value; guardar(); dibujar(); } if (t.id === 'cfP') { filtro = t.value; $('cfO').innerHTML = opciones(); } });
  raiz.addEventListener('click', function (e) {
    var a = e.target.closest('[data-causa]'); if (a) { if (M.causa !== a.dataset.causa) empezar(a.dataset.causa); return; }
    var b = e.target.closest('button'); if (!b) return; var d = b.dataset;
    if (d.mas || d.menos) { empezar(''); M.paises = d.mas ? M.paises.concat(d.mas).slice(0, D.max) : M.paises.filter(function (p) { return p !== d.menos; }); filtro = ''; guardar(); elegirPaises(); return d.mas && $('cfP') && $('cfP').focus(); }
    if (d.resp) { var q = D.preguntas[+d.resp], s = raiz.querySelector('input[name=cfQ]:checked'), v = s ? s.value : ''; if (v === '_yo') v = $('cfT').value.trim(); if (!v) return decir('Escribe algo o elige «Todavía no lo sé».'); M.r[q.id] = v; cambio(); return ir(+d.resp + 1 < D.preguntas.length ? 'p/' + (+d.resp + 2) : 'idea'); }
    if (d.permiso) return api('/permisos', { n: +d.permiso, enviado: $('cfD' + d.permiso).value, respuesta: $('cfR' + d.permiso).value }).then(function (x) { R.anotados = x.anotados; b.textContent = 'Guardado'; return api('/inicio').then(function (l) { D.bases = l.bases; }); }).catch(function (x) { decir(x.message); });
    if (d.ir === 'otra-vez') { buscando = ''; return ver(); }
    if (d.ir === 'piezas-ok') return M.piezas.length < 2 ? decir('Elige al menos dos piezas para seguir.') : ir('p/1');
    if (d.ir === 'idea-ok') return poco(M.idea, 20) ? decir('Escribe tu idea con un poco más de detalle.') : ir('mirada');
    if (d.ir === 'ia') { b.disabled = true; b.textContent = 'La IA está leyendo…'; return api('/mirada/ia', cuerpo()).then(function (x) { if (x.aviso) { mirada = [x.aviso]; return location.hash === '#mirada' && verMirada(); } opinion = x; var c = $('cfIA'); if (c) c.innerHTML = verOpinion(); }).catch(function (x) { var c = $('cfIA'); if (c) c.innerHTML = '<p class="cf-aviso" role="status">' + esc(x.message) + '</p>'; }); }
    if (d.ir === 'otra') { empezar(''); return ir('causa'); } if (d.ir === 'nueva') { var f = M.firma; M = NUEVO(); M.firma = f; cambio(); return ir('paises'); }
    if (d.ir === 'enviar') { var t = texto(), copiar = function () { return navigator.clipboard.writeText(t).then(function () { decir('Copiado. Pégalo donde quieras.'); }, function () { decir('Tu navegador no dejó copiarlo.'); }); }; return navigator.share ? navigator.share({ text: t }).catch(function (x) { if (x.name !== 'AbortError') copiar(); }) : copiar(); }
    if (d.ir === 'imagen') return $('cfC').toBlob(function (bl) { var ar = new File([bl], 'cefiro.png', { type: 'image/png' }), bajar = function () { var l = document.createElement('a'); l.href = URL.createObjectURL(bl); l.download = 'cefiro.png'; l.click(); setTimeout(function () { URL.revokeObjectURL(l.href); }, 5000); decir('Imagen guardada en tus descargas.'); }; if (navigator.canShare && navigator.canShare({ files: [ar] })) navigator.share({ files: [ar] }).catch(function (x) { if (x.name !== 'AbortError') bajar(); }); else bajar(); }, 'image/png');
  });
  window.addEventListener('hashchange', pintar);
  abrir(); raiz.innerHTML = '<p role="status">Cargando…</p>';
  // Si la persona usa otro idioma, se espera a que la página lo sepa: así no se investiga primero en español y después otra vez.
  var otro = function () { var g = null; try { g = localStorage.getItem('ld-lang'); } catch (e) {} return new URLSearchParams(location.search).get('lang') || g || (navigator.languages || [navigator.language || 'es'])[0] || 'es'; };
  var listo = /^es/i.test(otro()) ? Promise.resolve() : new Promise(function (ok) { document.addEventListener('ld:langchange', ok, { once: true }); setTimeout(ok, 3000); });
  document.addEventListener('ld:langchange', function () { buscando = ''; INV = CIF = null; mirada = null; opinion = null; if (D && !/^#permisos/.test(location.hash)) pintar(); });
  Promise.all([api('/inicio'), listo]).then(function (x) { var d = D = x[0]; if (M.causa && !causa()) M.causa = ''; pintar(); }).catch(function (e) { raiz.innerHTML = '<h1>Céfiro</h1><p class="cf-aviso">' + esc(e.message) + '</p>'; });
})();

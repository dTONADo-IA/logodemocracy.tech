/* Clío · Una investigación publicada, contada pista por pista
   La misma presentación sirve para el caso del agua y para lo que hoy sale de la herramienta: preguntas, piezas con su fuente,
   lo que concluye la persona, el balance y lo que falta. Aquí no hay IA: todo se ordena con reglas fijas a partir de lo publicado. */
(function (g) {
  'use strict';
  function plano(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function web(u) { return /^https?:\/\//i.test(u || '') ? u : ''; }
  // Los tres niveles de fuente de Clío: primero lo oficial, después la investigación, al final las noticias.
  var NIVEL = { oficial: 'Fuente oficial', investigacion: 'Investigación', noticia: 'Noticia', propio: 'Documento propio' };
  function nivelDe(url, texto, medio) {
    var h = ''; try { h = new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return url ? 'noticia' : 'propio'; }
    if (/^(documento|registro|ley)\b/i.test(texto || '') && /gob\.cl$|bcn\.cl|contraloria\.cl/.test(h)) return 'oficial';
    if (/camara\.cl$/.test(h) && /\/cms\//.test(url)) return 'noticia';   // la sala de prensa de la Cámara cuenta, no certifica
    if (/\.gob\.cl$|^gob\.cl$|(^|\.)(bcn|camara|senado|contraloria|dipres|infolobby|leylobby|servel|infoprobidad|consejotransparencia|sernac|cmfchile|fonasa|sec|cne|supereduc|mineduc|chilecompra|mercadopublico|tribunalconstitucional|pjud|portaltransparencia|superdesalud|dga|sernageomin|ine)\.(cl|gob\.cl)$|presupuestoabierto|snifa|minvu|infolobby/.test(h)) return 'oficial';
    if (/^estudio\b/i.test(texto || '') || /(^|\.)(uc|udp|udec|usach|uai|unab|udd|uv|pucv|utalca|uach|scielo|cepal|lyd|cedeus|cr2|espaciopublico|techo|ciperchile\/academico)\.(cl|org)$|repositorio|scielo|(^|\.)uchile\.cl$/.test(h) && !/radio\.uchile/.test(h)) return 'investigacion';
    return 'noticia';
  }
  function corta(t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; }
  // «Noticia: «titular». Dice: «frase»» se separa en título y relato, para que se lea como una pista.
  function partir(t) {
    t = String(t || '').replace(/\s+/g, ' ').trim(); var m = t.match(/^(?:Noticia|Documento|Estudio|Registro|Ley): «(.+?)»\.?(?: Dice: («.+»)\.?)?$/); if (m) return [corta(m[1], 170), m[2] || ''];
    if (/^«.+»\.?$/.test(t) && t.length < 190) return [t, '']; if (t.length < 150) return [t, ''];
    var o = t.match(/^(.{40,150}?[.!?])\s+(.+)$/); return o ? [o[1], o[2]] : [corta(t, 130), t];
  }
  var DESAFIO = { oficial: '¿Qué dice este documento y qué deja sin decir?', investigacion: '¿Cuándo, dónde y con qué muestra se hizo este estudio?', noticia: '¿Qué documento oficial confirma lo que cuenta esta noticia?', propio: '¿Dónde podría comprobar esto otra persona?' };
  var LEE = { oficial: 'Abrir el documento', investigacion: 'Abrir el estudio', noticia: 'Abrir la noticia' };
  // De una investigación publicada al formato del lector.
  function aExpediente(i) {
    var notas = i.notas || [], pre = i.guia && i.guia.preguntas || [], fuentes = {}, hitos = [], n = 0;
    function fuente(url, titulo, medio, texto) { var id = 'f' + (++n), nv = nivelDe(url, texto, medio); fuentes[id] = { titulo: corta(titulo, 110), medio: medio || 'Fuente', url: url, oficial: nv === 'oficial', nivel: nv }; return id; }
    (i.pistas || []).forEach(function (p, k) { var u = web(p.url); hitos.push({ id: 'p' + k, fecha: p.fecha || '', tipo: p.tipo || 'pista', capa: p.capa, titulo: p.titulo, relato: [p.detalle, p.comentario].filter(Boolean).join(' '), fuentes: u ? [fuente(u, p.titulo, 'Expediente del Congreso', 'registro')] : [], nivel: 'oficial', pregunta_id: 'camino' }); });
    notas.filter(function (x) { return x.capa === 'HECHO' && x.texto; }).forEach(function (x, k) { var u = web(x.url), t = partir(x.texto), nv = nivelDe(u, x.texto, x.fuente); hitos.push({ id: 'n' + k, fecha: /^\d{4}-\d\d-\d\d$/.test(x.fecha_fuente || '') ? x.fecha_fuente : '', tipo: 'pieza', capa: 'HECHO', titulo: t[0], relato: t[1], fuentes: u ? [fuente(u, t[0], x.fuente, x.texto)] : [], nivel: nv, pregunta_id: x.pregunta_id || '' }); });
    hitos.sort(function (a, b) { return (a.fecha || '9').localeCompare(b.fecha || '9'); });
    hitos.forEach(function (h) { h.pregunta = DESAFIO[h.nivel]; h.caminos = h.fuentes.length && LEE[h.nivel] ? [{ texto: LEE[h.nivel], url: fuentes[h.fuentes[0]].url }] : []; });
    var preguntas = pre.map(function (p) { return { id: p.id, texto: p.texto, hitos: hitos.filter(function (h) { return h.pregunta_id === p.id; }).map(function (h) { return h.id; }) }; });
    if (i.boletin && (i.pistas || []).length) preguntas.unshift({ id: 'camino', texto: '¿Cómo pasó por el Congreso?', hitos: hitos.filter(function (h) { return h.pregunta_id === 'camino'; }).map(function (h) { return h.id; }) });
    var con = {}; preguntas.forEach(function (p) { p.hitos.forEach(function (x) { con[x] = 1; }); }); var sueltas = hitos.filter(function (h) { return !con[h.id]; }); if (sueltas.length) preguntas.push({ id: 'otros', texto: preguntas.length ? 'Otras piezas' : 'Las piezas', hitos: sueltas.map(function (h) { return h.id; }) });
    var hip = notas.filter(function (x) { return x.capa === 'HIPOTESIS' && x.texto; }).map(function (x, k) { return { id: 'y' + k, titulo: corta(x.texto, 120), relato: x.texto.length > 120 ? x.texto : '', contraste: x.contraste || '' }; });
    var E = { generico: true, meta: { id: 'pub-' + i.id, boletin: i.boletin || '', hash: i.hash || '', version_datos: '' }, caso: { titulo: i.titulo || i.pregunta, gancho: i.pregunta || '', resumen: '', autor: i.autorNombre || '', publicada: String(i.publicadaAt || '').slice(0, 10), inquietud: i.guia && i.guia.inquietud || i.pregunta || '' }, hitos: hitos, votaciones: [], opacidad: [], patrones: [], discrepancias: [], hipotesis: hip, glosario: [], fuentes: fuentes,
      guia: { tipo: '', preguntas: preguntas, conclusion: i.conclusion || '', abiertas: notas.filter(function (x) { return x.capa === 'PREGUNTA' && x.texto; }).map(function (x) { return x.texto; }) } };
    E.guia.balance = balance(E); return E;
  }
  // El caso del agua: las mismas pistas de siempre, repartidas en las preguntas de hoy.
  function conGuia(E, guia) {
    Object.keys(E.fuentes).forEach(function (k) { var f = E.fuentes[k]; f.nivel = f.oficial ? 'oficial' : nivelDe(f.url, '', f.medio); });
    E.hitos.forEach(function (h) { var l = (h.fuentes || []).map(function (f) { return E.fuentes[f] && E.fuentes[f].nivel; }); h.nivel = ['oficial', 'investigacion', 'noticia'].filter(function (x) { return l.indexOf(x) >= 0; })[0] || 'noticia'; });
    E.caso.inquietud = E.caso.inquietud || 'el agua en Chile'; E.guia = guia; return E;
  }
  function niveles(E) { var c = { oficial: 0, investigacion: 0, noticia: 0, propio: 0 }; Object.keys(E.fuentes).forEach(function (k) { c[E.fuentes[k].nivel || 'noticia']++; }); return c; }
  function balance(E) {
    var c = niveles(E), b = { fortalezas: [], debilidades: [], oportunidades: [], riesgos: [] }, sin = E.guia.preguntas.filter(function (p) { return !p.hitos.length; }), medios = {}; Object.keys(E.fuentes).forEach(function (k) { medios[plano(E.fuentes[k].medio)] = 1; });
    if (c.oficial) b.fortalezas.push('Usa fuentes oficiales, que son la base más difícil de rebatir.'); if (c.investigacion) b.fortalezas.push('Incluye al menos un estudio, no solo noticias.'); if (Object.keys(medios).length > 2) b.fortalezas.push('Las piezas vienen de fuentes distintas.');
    if (!c.oficial) b.debilidades.push('No tiene ninguna fuente oficial.'); if (!c.investigacion) b.debilidades.push('No tiene ningún estudio que respalde la explicación.'); if (sin.length) b.debilidades.push('Quedaron preguntas sin responder.'); if (!b.debilidades.length) b.debilidades.push('Muestra qué pasó. Falta comprobar por qué pasó.');
    b.oportunidades.push(sin.length ? 'Las preguntas sin respuesta son el mejor lugar para seguir.' : 'Lo que no está publicado se puede pedir por Ley de Transparencia.');
    b.riesgos.push(E.hipotesis.length ? 'La hipótesis todavía no está probada: léela como una explicación posible.' : 'Que dos cosas pasen cerca no prueba que una causó la otra.'); if (!b.fortalezas.length) b.fortalezas.push('Cada pieza tiene su enlace: cualquiera puede comprobarla.'); return b;
  }
  function preguntaDe(E, id) { return E.guia ? E.guia.preguntas.filter(function (p) { return p.hitos.indexOf(id) >= 0; })[0] || null : null; }
  var api = { NIVEL: NIVEL, nivelDe: nivelDe, aExpediente: aExpediente, conGuia: conGuia, niveles: niveles, balance: balance, preguntaDe: preguntaDe, partir: partir };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.ClioPublicada = api;
})(typeof window !== 'undefined' ? window : this);

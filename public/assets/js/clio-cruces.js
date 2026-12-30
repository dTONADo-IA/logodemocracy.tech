/* =========================================================
   Clío · Los seis enfoques de la investigación rápida (función «clio-rapida») y sus reglas fijas
   Cada enfoque dice qué fuentes mira. Las conclusiones las redacta la IA en el servidor (services/clio/rapida.js, que lee
   esta misma lista); aquí van las cuentas y comparaciones sin IA y los textos para compartir.
   Una coincidencia nunca se presenta como causa.
   ========================================================= */
(function (g) {
  'use strict';
  var ENFOQUES = [
    { id: 'dinero', nombre: 'Sigue el dinero', frase: '¿Quién gana, quién paga y cuánto?', tutor: 'Si alguien gana con esto, ¿quién tenía el poder de impedirlo?', fuentes: ['prensa', 'lobby', 'snifa', 'leyes', 'disc'] },
    { id: 'responsables', nombre: 'Quiénes son los responsables', frase: '¿Quién decidió y quién estaba a cargo?', tutor: '¿Quién pudo haber dicho que no, y no lo hizo?', fuentes: ['prensa', 'lobby', 'leyes', 'votos', 'disc'] },
    { id: 'ley', nombre: 'Qué dice la ley', frase: '¿Está permitido? ¿Qué se intentó cambiar?', tutor: 'Que la ley lo permita, ¿lo hace justo?', fuentes: ['leyes', 'plazos', 'disc', 'votos', 'prensa'] },
    { id: 'personas', nombre: 'Cómo afecta a las personas', frase: '¿A quiénes daña, dónde y cuánto?', tutor: '¿A quién le duele más esto, y quién casi no lo nota?', fuentes: ['prensa', 'disc', 'leyes', 'snifa'] },
    { id: 'tiempo', nombre: 'Desde cuándo pasa', frase: '¿Cuándo empezó y qué ha cambiado?', tutor: 'Si esto viene de antes, ¿por qué nadie lo arregló?', fuentes: ['prensa', 'plazos', 'leyes', 'disc', 'votos'] },
    { id: 'control', nombre: 'Quién debía controlarlo', frase: '¿Qué organismo debía actuar y qué hizo?', tutor: 'Y a quien debía vigilar, ¿quién lo vigila?', fuentes: ['snifa', 'lobby', 'prensa', 'disc', 'leyes'] }
  ];
  var DIA = 86400000, CERCA = 90, MES = 30;
  var ms = function (f) { return Date.parse(String(f).slice(0, 10) + 'T12:00:00Z'); };
  var dias = function (a, b) { return Math.round(Math.abs(ms(a) - ms(b)) / DIA); };
  var plano = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  function corta(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; }
  function cuantos(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }
  function lapso(a, b) {
    var x = new Date(ms(a)), y = new Date(ms(b)), m = (y.getUTCFullYear() - x.getUTCFullYear()) * 12 + y.getUTCMonth() - x.getUTCMonth() - (y.getUTCDate() < x.getUTCDate() ? 1 : 0);
    if (m < 1) return cuantos(dias(a, b), 'día', 'días');
    var t = []; if (m >= 12) t.push(cuantos(Math.floor(m / 12), 'año', 'años')); if (m % 12) t.push(cuantos(m % 12, 'mes', 'meses'));
    return t.join(' y ');
  }
  // Para medir plazos no sirven los proyectos recién ingresados: hasta dos que ya se votaron y el más antiguo.
  function paraPlazos(leyes) {
    var viejas = leyes.filter(function (x) { return x.fecha; }).sort(function (a, b) { return a.fecha.localeCompare(b.fecha); }), l = leyes.filter(function (x) { return x.votado; }).sort(function (a, b) { return b.votado.localeCompare(a.votado); }).slice(0, 2);
    viejas.forEach(function (x) { if (l.length < 3 && l.indexOf(x) < 0) l.push(x); }); return l;
  }
  // Plazos de un proyecto, desde su expediente. Con pocos trámites registrados no se habla de pausas.
  function plazos(e, hoy, fechaEs) {
    var f = e.ficha || {}; if (!f.fecha_ingreso) return null;
    var url = f.fuente && f.fuente.humano || 'https://www.camara.cl/legislacion/ProyectosDeLey/tramitacion.aspx?prmBOLETIN=' + encodeURIComponent(e.meta.boletin), nombre = '«' + corta(f.titulo, 140) + '» (boletín ' + e.meta.boletin + ')';
    var ley = f.fecha_publicacion && f.fecha_publicacion >= f.fecha_ingreso;
    var texto = ley ? 'El proyecto ' + nombre + ' ingresó el ' + fechaEs(f.fecha_ingreso) + ' y se publicó como ley' + (f.ley ? ' ' + f.ley : '') + ' el ' + fechaEs(f.fecha_publicacion) + ': tardó ' + lapso(f.fecha_ingreso, f.fecha_publicacion)
      : 'El proyecto ' + nombre + ' ingresó el ' + fechaEs(f.fecha_ingreso) + '. Han pasado ' + lapso(f.fecha_ingreso, hoy) + ' y no encontramos su publicación como ley';
    var h = (e.hitos || []).filter(function (x) { return /^\d{4}-\d\d-\d\d/.test(x.fecha || '') && (!ley || x.fecha <= f.fecha_publicacion); }).sort(function (a, b) { return a.fecha.localeCompare(b.fecha); }), pausa = null;
    if (h.length >= 5) for (var i = 1; i < h.length; i++) { var d = dias(h[i - 1].fecha, h[i].fecha); if (!pausa || d > pausa.d) pausa = { d: d, a: h[i - 1], b: h[i] }; }
    return { titulo: f.titulo, ley: ley ? f.ley : null, sub: ley ? 'Ley ' + (f.ley || '') : '', fecha: f.fecha_ingreso, boletin: e.meta.boletin, url: url, nota: { texto: texto, fuente: 'Cámara y Biblioteca del Congreso Nacional' },
      cruce: pausa && pausa.d >= 60 ? 'En el proyecto ' + nombre + ', el período más largo sin un trámite registrado fue de ' + lapso(pausa.a.fecha, pausa.b.fecha) + ', entre el ' + fechaEs(pausa.a.fecha) + ' y el ' + fechaEs(pausa.b.fecha) + '.' : null };
  }
  // Solo cuentas: quién votó distinto se ve en el expediente, con el asunto de cada votación al lado.
  function votos(l, titulo, fechaEs) {
    var out = [], por = {}; if (!l || l.length < 2) return out;
    l.forEach(function (v) { (v.nominal || []).forEach(function (n) { if (/^(Si|Sí|No|Abstención)$/.test(n.voto)) (por[n.id] = por[n.id] || []).push(n.voto); }); });
    var g = Object.keys(por).map(function (k) { return por[k]; }).filter(function (x) { return x.length > 1; }), igual = g.filter(function (x) { return x.every(function (y) { return y === x[0]; }); }).length;
    if (g.length >= 5) out.push('En las ' + l.length + ' votaciones del Senado que publica la BCN sobre «' + corta(titulo, 120) + '», ' + (igual === g.length ? 'las ' + g.length + ' personas que votaron en más de una votaron siempre lo mismo.' : igual ? 'de las ' + g.length + ' personas que votaron en más de una, ' + (g.length - igual) + (g.length - igual === 1 ? ' votó' : ' votaron') + ' distinto al menos una vez. Cada votación trató un asunto distinto.' : 'las ' + g.length + ' personas que votaron en más de una votaron distinto al menos una vez. Cada votación trató un asunto distinto.'));
    var x = l.filter(function (v) { return v.si + v.no > 9; }).sort(function (a, b) { return Math.abs(a.si - a.no) / (a.si + a.no) - Math.abs(b.si - b.no) / (b.si + b.no); })[0];
    if (x && x.no) out.push('La votación más dividida fue la del ' + fechaEs(x.fecha) + (x.tema ? ', sobre «' + corta(x.tema, 140) + '»' : '') + ': ' + x.si + ' a favor y ' + x.no + ' en contra.');
    return out;
  }
  var ORG = /\b(s\.?a\.?|spa|ltda|limitada|e\.?i\.?r\.?l|asociacion|agrupacion|comite|corporacion|fundacion|sindicato|federacion|confederacion|cooperativa|camara|colegio|universidad|instituto|empresas?|compania|municipalidad|junta|comunidad|consejo|gremio|sociedad|ong|centro|club|union|consultora|inmobiliaria|minera|agricola|banco|clinica|hospital)\b/;
  function reuniones(items) {
    var n = items.length, por = {};
    items.forEach(function (x) {
      var vistos = {};
      String(x.rep || '').split(/[;|]|,\s(?=[A-ZÁÉÍÓÚÑ]{3})/).forEach(function (o) { o = o.trim(); var k = plano(o).replace(/[^a-z0-9]+/g, ' ').trim(); if (k.length < 4 || vistos[k] || !ORG.test(plano(o))) return; vistos[k] = 1; (por[k] = por[k] || { nombre: o, l: [] }).l.push(x); });
    });
    return Object.keys(por).map(function (k) { return por[k]; }).filter(function (o) { return o.l.length > 1; }).sort(function (a, b) { return b.l.length - a.l.length; }).slice(0, 3)
      .map(function (o) { return { t: '«' + corta(o.nombre, 100) + '» figura como representada en ' + o.l.length + ' de las ' + n + ' audiencias de lobby que más coinciden con el tema.', u: [o.l[0].url, o.l[1].url] }; });
  }
  var FALTA = 'Que dos cosas coincidan no prueba que una haya causado la otra.';
  // Coincidencias con reglas fijas, sin IA y sin nombrar a personas. Son el respaldo cuando la IA no responde.
  // res: respuesta de cada fuente; marcados: lo que trata del tema; ids: fuentes del enfoque.
  function cruzar(ids, res, marcados, fechaEs) {
    var hay = function (f) { return ids.indexOf(f) >= 0; }, de = function (f) { return hay(f) && res[f] && res[f].items || []; }, co = [], leyes = de('leyes').filter(function (x) { return x.exacta && marcados.indexOf(x) >= 0; });
    leyes.forEach(function (x) { var d = de('disc').filter(function (y) { return y.boletin === x.boletin; })[0]; if (d && co.length < 2) co.push({ t: 'El proyecto «' + corta(x.titulo, 140) + '» nombra el tema en su título, y también se habló de eso en el Congreso al tratarlo.', u: [x.url, d.url] }); });
    marcados.filter(function (x) { return de('prensa').indexOf(x) >= 0 && x.fecha; }).forEach(function (n) { leyes.forEach(function (x) { if (x.fecha && dias(n.fecha, x.fecha) <= CERCA && co.length < 3) co.push({ t: 'La noticia «' + corta(n.titulo, 110) + '» y el ingreso del proyecto «' + corta(x.titulo, 110) + '» tienen ' + cuantos(dias(n.fecha, x.fecha), 'día', 'días') + ' de diferencia.', u: [n.url, x.url] }); }); });
    if (hay('plazos')) marcados.forEach(function (x) { if (x.cruce) co.push({ t: x.cruce, u: [x.url] }); });
    if (de('votos').length) (res.votos.cruces || []).forEach(function (t) { co.push({ t: t, u: [de('votos')[0].url] }); });
    if (de('lobby').length) co = co.concat(reuniones(de('lobby').filter(function (x) { return marcados.indexOf(x) >= 0; })));
    return co.slice(0, 4);
  }
  var FIRMA = 'Hecho con Clío, LogoDemocracy. No ha pasado por revisión.', FIRMA_IA = 'Conclusiones escritas con IA a partir de estas fuentes. ' + FIRMA;
  var SENTIDO = { favor: 'A favor', contra: 'En contra' }, DECISION = { sostiene: 'Con lo que encontré, mi hipótesis se sostiene por ahora.', cae: 'Con lo que encontré, mi hipótesis no se sostiene.', falta: 'Con lo que encontré, todavía no puedo decidir si mi hipótesis es correcta.' };
  function punto(s) { return /[.!?…]$/.test(s) ? s : s + '.'; }
  // Textos para compartir, en español. d: { tema, hip, decision, ia, hallazgos: [{ t, s, u: [] }], falta: [] }. Cada hallazgo lleva sus enlaces.
  // El cruce: abre la pregunta, siguen la noticia y la base de datos, y después lo que aparece al juntarlas. Lo mismo en los tres formatos.
  function conCruce(formato, d, K, firma, rot) {
    var sinPunto = function (t) { return String(t).replace(/[.\s]+$/, ''); }, N = sinPunto(K.noticia.t) + ' (' + K.noticia.f + ').', B = sinPunto(K.base.t) + ' (' + K.base.f + ').', p = String(K.pregunta || '').trim(), F = [], suma = function (u) { if (u && F.indexOf(u) < 0) F.push(u); }, junta = punto(K.junta) + (K.cuando ? ' ' + punto(K.cuando) : ''), quien = K.quien ? 'Podría responderla: ' + punto(K.quien) : '', hip = punto(d.hip), falta = d.falta.map(punto);
    [K.noticia.u, K.base.u].forEach(suma);
    if (formato === 'hilo') {
      var ps = [p + ' Abro hilo.', 'La noticia: ' + N + (K.noticia.u ? ' ' + K.noticia.u : ''), 'La base de datos: ' + B + (K.base.u ? ' ' + K.base.u : ''), 'Lo que aparece al juntarlas: ' + junta + ' ' + DOS, rot + ': ' + punto(corta(d.hip, 230)), 'Lo que no se sabe: ' + falta.join(' '), [p, quien].filter(Boolean).join(' '), firma];
      return ps.map(function (x, k) { return (k + 1) + '/' + ps.length + ' ' + x; }).join('\n\n') + '\n';
    }
    var L = formato === 'video'
      ? ['GUION: ' + d.tema, '', 'Duración aproximada: 1 minuto', '', '[0:00] Gancho', p, '', '[0:06] La noticia', N, '', '[0:18] La base de datos', B, '', '[0:30] Lo que aparece al juntarlas', junta, DOS, '', '[0:42] ' + rot, hip, '', '[0:52] Cierre', [p, quien].filter(Boolean).join(' ')]
      : [p, '', 'LA NOTICIA', N, '', 'LA BASE DE DATOS', B, '', 'LO QUE APARECE AL JUNTARLAS', junta, DOS, '', rot, hip].concat(quien ? ['', quien] : []);
    L.push('', 'Lo que no se sabe'); falta.forEach(function (x) { L.push('• ' + x); }); (d.hallazgos || []).forEach(function (x) { (x.u || []).forEach(suma); });
    return L.concat('', firma, '', 'Fuentes:', F).join('\n') + '\n';
  }
  var DOS = 'Son dos hechos con su fecha: que estén cerca no prueba que uno causó el otro.';
  // Lo primero que se lee es el hallazgo que eligió la persona, no el nombre del tema.
  function texto(formato, d) {
    var L = [], fuentes = [], suma = function (u) { u.forEach(function (x) { if (x && fuentes.indexOf(x) < 0) fuentes.push(x); }); };
    var firma = d.firma || (d.ia ? FIRMA_IA : FIRMA), rot = d.rotulo || 'Mi hipótesis', dec = DECISION[d.decision] || '', con = function (x) { return (SENTIDO[x.s] ? SENTIDO[x.s] + ': ' : '') + punto(x.t); };
    var K = d.gancho && d.gancho.cruce; if (K) return conCruce(formato, d, K, firma, rot);
    if (formato === 'hilo') {
      var ps = [d.gancho ? punto(d.gancho.t) + ' (Fuente: ' + d.gancho.f + ')' + (d.gancho.dos ? ' ' + DOS : '') + ' Abro hilo.' : punto(d.tema), rot + ': ' + punto(corta(d.hip, 230))];
      d.hallazgos.slice(0, 8).forEach(function (x) { ps.push(con({ t: corta(x.t, 240), s: x.s }) + ' ' + x.u.slice(0, 2).join(' ')); });
      if (dec) ps.push(dec);
      ps.push('Lo que no se sabe: ' + d.falta.map(punto).join(' ')); ps.push(firma);
      return ps.map(function (x, k) { return (k + 1) + '/' + ps.length + ' ' + x; }).join('\n\n') + '\n';
    }
    var guion = formato === 'video', l = d.hallazgos.slice(0, guion ? 4 : 5);
    L.push(guion ? 'GUION: ' + d.tema : d.tema, ''); if (guion) L.push('Duración aproximada: 1 minuto', '', '[0:00] Gancho', d.gancho ? punto(d.gancho.t) + ' (' + d.gancho.f + ')' : punto(d.tema), ''); else if (d.gancho) { L.shift(); L.shift(); L.push(punto(d.gancho.t), 'Fuente: ' + d.gancho.f, '', 'Tema: ' + d.tema, ''); } if (d.gancho && d.gancho.dos) L.push(DOS, ''); if (d.gancho) suma(d.gancho.u);
    L.push((guion ? '[0:08] ' : '') + rot, punto(d.hip), '');
    if (l.length) { L.push((guion ? '[0:15] ' : '') + 'Lo que encontré'); l.forEach(function (x) { L.push('• ' + con(x)); suma(x.u); }); L.push(''); }
    if ((d.comp || []).length && !guion) { L.push('Qué puse a prueba'); d.comp.forEach(function (x) { L.push('• ' + punto(x.t) + ' ' + punto(x.v)); }); L.push(''); }
    if (dec) L.push((guion ? '[0:45] ' : '') + dec, '');
    L.push((guion ? '[0:50] ' : '') + 'Lo que no se sabe'); d.falta.forEach(function (x) { L.push('• ' + punto(x)); });
    L.push('', firma, '', 'Fuentes:'); return L.concat(fuentes).join('\n') + '\n';
  }
  var api = { ENFOQUES: ENFOQUES, FALTA: FALTA, DECISION: DECISION, SENTIDO: SENTIDO, ORG: ORG, plano: plano, cruzar: cruzar, paraPlazos: paraPlazos, plazos: plazos, votos: votos, texto: texto, lapso: lapso, corta: corta, FIRMA: FIRMA, FIRMA_IA: FIRMA_IA };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.LDCruces = api;
})(typeof window !== 'undefined' ? window : this);

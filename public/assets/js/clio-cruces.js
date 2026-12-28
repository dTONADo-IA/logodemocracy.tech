/* =========================================================
   Clío · Los cinco análisis del camino rápido (función «clio-rapida»)
   Cada uno cruza dos o más fuentes con reglas fijas, sin IA: cuenta, compara fechas y dice qué falta.
   Una coincidencia nunca se presenta como causa, y no se nombra a personas en los cruces.
   ========================================================= */
(function (g) {
  'use strict';
  var ANALISIS = [
    { id: 'dicho', nombre: 'Qué se dijo y qué hizo el Congreso', frase: 'Cruza noticias, proyectos de ley y discusiones del Congreso.', fuentes: ['prensa', 'leyes', 'disc'] },
    { id: 'tiempo', nombre: 'Cuánto tarda en salir la ley', frase: 'Cruza los proyectos sobre el tema con las fechas de cada trámite.', fuentes: ['leyes', 'plazos'] },
    { id: 'votos', nombre: 'Cómo votó el Senado', frase: 'Cruza los proyectos sobre el tema con las votaciones del Senado.', fuentes: ['leyes', 'votos'], modulo: 'clio-votaciones' },
    { id: 'reuniones', nombre: 'Quién pidió reuniones', frase: 'Cruza las audiencias de lobby con los proyectos de ley.', fuentes: ['lobby', 'leyes'] },
    { id: 'sanciones', nombre: 'Qué se ha sancionado', frase: 'Cruza las sanciones ambientales firmes con las noticias.', fuentes: ['snifa', 'prensa'], modulo: 'clio-sanciones' }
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
    var url = 'https://www.camara.cl/legislacion/ProyectosDeLey/tramitacion.aspx?prmBOLETIN=' + encodeURIComponent(e.meta.boletin), nombre = '«' + corta(f.titulo, 140) + '» (boletín ' + e.meta.boletin + ')';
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
  var FALTA = {
    dicho: 'Que dos cosas ocurran en fechas cercanas no prueba que una haya causado la otra.',
    tiempo: 'Los registros muestran cuándo se movió cada proyecto, no por qué tardó.',
    votos: 'La BCN no publica todas las votaciones del Senado, y las más recientes pueden faltar.',
    reuniones: 'El registro de lobby no dice qué se acordó en cada reunión ni si influyó en algo.',
    sanciones: 'El registro solo incluye sanciones firmes: no muestra procedimientos en curso ni lo que nunca se fiscalizó.'
  };
  // res: respuesta de cada fuente; marcados: lo que la persona dejó marcado; nombres: cómo se llama cada fuente.
  function cruzar(id, res, marcados, nombres, fechaEs) {
    var de = function (f) { return (res[f] && res[f].items) || []; }, co = [], an = ANALISIS.filter(function (a) { return a.id === id; })[0] || ANALISIS[0], leyes = de('leyes').filter(function (x) { return x.exacta; });
    var consta = marcados.slice().sort(function (a, b) { return String(a.fecha || '9').localeCompare(String(b.fecha || '9')); }).map(function (x) {
      var conFecha = !x.fecha || x.nota.texto.indexOf(fechaEs(x.fecha)) >= 0; return { t: (conFecha ? '' : fechaEs(x.fecha) + ': ') + x.nota.texto, u: x.url, fuente: x.nota.fuente };
    });
    if (an.id === 'dicho') {
      leyes.forEach(function (x) { var d = de('disc').filter(function (y) { return y.boletin === x.boletin; })[0]; if (d && co.length < 2) co.push({ t: 'El proyecto «' + corta(x.titulo, 140) + '» nombra el tema en su título, y también se habló de eso en el Congreso al tratarlo.', u: [x.url, d.url] }); });
      marcados.filter(function (x) { return !x.boletin && x.fecha; }).forEach(function (n) { leyes.forEach(function (x) { if (x.fecha && dias(n.fecha, x.fecha) <= CERCA && co.length < 4) co.push({ t: 'La noticia «' + corta(n.titulo, 110) + '» y el ingreso del proyecto «' + corta(x.titulo, 110) + '» tienen ' + cuantos(dias(n.fecha, x.fecha), 'día', 'días') + ' de diferencia.', u: [n.url, x.url] }); }); });
    } else if (an.id === 'tiempo') marcados.forEach(function (x) { if (x.cruce) co.push({ t: x.cruce, u: [x.url] }); });
    else if (an.id === 'votos') ((res.votos && res.votos.cruces) || []).forEach(function (t) { co.push({ t: t, u: [de('votos')[0].url] }); });
    else if (an.id === 'reuniones') {
      co = reuniones(de('lobby'));
      // Solo el proyecto con más audiencias cerca: con plazos largos calzaría casi cualquiera.
      var n = de('lobby').length, j = leyes.map(function (x) { return { x: x, l: de('lobby').filter(function (y) { return y.fecha && x.fecha && dias(y.fecha, x.fecha) <= MES; }) }; }).filter(function (o) { return o.l.length > 1; }).sort(function (a, b) { return b.l.length - a.l.length; })[0];
      if (j) co.push({ t: j.l.length + ' de las ' + n + ' audiencias de lobby que más coinciden con el tema ocurrieron a ' + MES + ' días o menos del ingreso del proyecto «' + corta(j.x.titulo, 120) + '».', u: [j.x.url, j.l[0].url] });
    } else de('snifa').forEach(function (x) { var u = plano(x.titulo); if (u.length < 6) return; de('prensa').forEach(function (n) { if (co.length < 3 && plano(n.titulo + ' ' + (n.resumen || '')).indexOf(u) >= 0) co.push({ t: 'La noticia «' + corta(n.titulo, 110) + '» nombra a «' + corta(x.titulo, 90) + '», que tiene una sanción ambiental firme.', u: [n.url, x.url] }); }); });
    var faltan = an.fuentes.filter(function (f) { return !res[f] || res[f].error || res[f].buscando; }).filter(function (f) { return res[f] || f === 'prensa' || f === 'leyes' || f === 'lobby' || f === 'disc' || f === 'snifa'; });
    return { consta: consta, coincide: co, falta: (faltan.length ? ['No respondió a tiempo: ' + faltan.map(function (f) { return nombres[f]; }).join(', ') + '.'] : []).concat(FALTA[an.id]) };
  }
  var FIRMA = 'Hecho con Clío, LogoDemocracy. No ha pasado por revisión.';
  function punto(s) { return /[.!?…»]$/.test(s) && !/»$/.test(s) ? s : s + '.'; }
  // Textos para compartir, en español. Cada dato lleva su enlace.
  function texto(formato, d) {
    var L = [], fuentes = [], suma = function (u) { [].concat(u).forEach(function (x) { if (x && fuentes.indexOf(x) < 0) fuentes.push(x); }); };
    var n = formato === 'hilo' ? 6 : 3, consta = d.consta.slice(0, n), co = d.coincide.slice(0, formato === 'hilo' ? 4 : 2);
    if (formato === 'hilo') {
      var ps = [d.tema + '. ' + d.nombre + ', con datos públicos.'];
      consta.forEach(function (x) { ps.push(punto(corta(x.t, 230)) + ' ' + x.u); });
      co.forEach(function (x) { ps.push('Al cruzar los datos: ' + punto(corta(x.t, 240)) + ' ' + x.u.join(' ')); });
      ps.push('Lo que no se sabe: ' + d.falta.join(' ')); ps.push(FIRMA);
      return ps.map(function (x, k) { return (k + 1) + '/' + ps.length + ' ' + x; }).join('\n\n') + '\n';
    }
    var guion = formato === 'video';
    L.push(guion ? 'GUION: ' + d.tema : d.tema, guion ? 'Duración aproximada: 1 minuto' : d.nombre, '');
    if (guion) L.push('[0:00] Gancho', d.nombre + ': ' + d.tema + '.', '');
    if (consta.length) { L.push((guion ? '[0:10] ' : '') + 'Lo que consta'); consta.forEach(function (x) { L.push('• ' + punto(corta(x.t, 420))); suma(x.u); }); L.push(''); }
    if (co.length) { L.push((guion ? '[0:30] ' : '') + 'Al cruzar los datos'); co.forEach(function (x) { L.push('• ' + punto(x.t)); suma(x.u); }); L.push(''); }
    L.push((guion ? '[0:45] ' : '') + 'Lo que no se sabe'); d.falta.forEach(function (x) { L.push('• ' + x); });
    L.push('', FIRMA, '', 'Fuentes:'); return L.concat(fuentes).join('\n') + '\n';
  }
  var api = { ANALISIS: ANALISIS, cruzar: cruzar, paraPlazos: paraPlazos, plazos: plazos, votos: votos, texto: texto, lapso: lapso, corta: corta, FIRMA: FIRMA };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.LDCruces = api;
})(typeof window !== 'undefined' ? window : this);

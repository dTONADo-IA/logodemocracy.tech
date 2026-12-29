/* =========================================================
   Clío · La mesa de trabajo: en qué orden se investiga
   Cada petición a la IA tiene una sola tarea (services/clio/hallazgo.js). Este archivo elige qué noticias se leen, pide cada
   paso y va contando lo que encuentra. No usa la página: lo ocupan la pantalla y el examen del instalador.
     casos(o)              titulares → hasta tres casos concretos
     leer(o)               lee las noticias del caso, busca si venía de antes y clasifica los hechos
     hipotesis(o, E)       con esos hechos y el camino elegido, hipótesis para comprobar
     juntar(o, E)          compara cifras y dichos, mira el lobby y entrega el hallazgo
   o: { api, pregunta, hoy, sigue, aviso } y lo que pida cada una. Si un paso falla se sigue con los demás.
   Las noticias se leen una sola vez: la hipótesis nace de ellas y el hallazgo usa los mismos hechos.
   ========================================================= */
(function (g) {
  'use strict';
  var plano = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  var VACIAS = /^(del|las|los|por|para|con|una|uno|que|como|mas|esta|este|sobre|desde|hasta|entre|chile|tan|hay|sus)$/;
  function raices(t) { var v = {}; return plano(t).split(/[^a-z0-9ñ]+/).filter(function (w) { return w.length > 2 && !VACIAS.test(w); }).map(function (w) { return w.length > 5 ? w.slice(0, 5) : w; }).filter(function (w) { return !v[w] && (v[w] = 1); }); }
  function parecido(a, b) { var x = raices(a), y = raices(b), n = x.filter(function (w) { return y.indexOf(w) >= 0; }).length; return n / Math.max(1, Math.min(x.length, y.length)); }
  // La misma nota en dos medios. Se compara con el titular más largo: uno corto no puede tapar a otro que cuenta más.
  function igual(a, b) { var x = raices(a), y = raices(b); return x.filter(function (w) { return y.indexOf(w) >= 0; }).length / Math.max(1, x.length, y.length) > .7; }
  // Las más pertinentes, siempre las dos más nuevas y, además, el recorrido completo: así no se pierde ni cómo empezó ni lo último que pasó.
  function elegir(l, tema, n, urls) {
    var r = raices(tema), out = [];
    l = l.filter(function (x) { return x.fecha && x.titulo; }).map(function (x, k) { var w = raices(x.titulo + ' ' + (x.texto || '')), calza = r.filter(function (z) { return w.indexOf(z) >= 0; }).length / (r.length || 1); return { x: x, calza: calza, p: calza + (urls && urls.indexOf(x.url) >= 0 ? .6 : 0) - (x.orden === undefined ? k : x.orden) / 100 + (/\d\s*%/.test(x.titulo + ' ' + (x.texto || '')) ? .1 : 0) }; });
    l.sort(function (a, b) { return b.p - a.p; });
    function cabe(x) { return out.indexOf(x) < 0 && !out.some(function (y) { return igual(x.titulo, y.titulo); }); }
    function mete(o) { if (out.length < n && cabe(o.x)) out.push(o.x); }
    l.slice().sort(function (a, b) { return b.x.fecha.localeCompare(a.x.fecha); }).filter(function (o) { return o.calza >= .3 || urls && urls.indexOf(o.x.url) >= 0; }).slice(0, n > 4 ? 2 : 0).forEach(mete);
    l.forEach(function (o) { if (out.length < Math.ceil(n * .65)) mete(o); });
    var f = l.map(function (o) { return o.x; }).filter(cabe).sort(function (a, b) { return a.fecha.localeCompare(b.fecha); }), faltan = Math.min(n - out.length, f.length);
    for (var i = 0; i < faltan; i++) { var k = faltan === 1 ? 0 : Math.round(i * (f.length - 1) / (faltan - 1)); if (cabe(f[k])) out.push(f[k]); }
    return out.sort(function (a, b) { return a.fecha.localeCompare(b.fecha); });
  }
  function dePrensa(r) { return ((r && r.articulos) || []).map(function (a) { return { titulo: a.titulo, texto: a.extracto || a.resumen || '', medio: a.medio, fecha: a.fecha, url: a.url, orden: a.orden }; }); }
  var LEER = [['leer', 'Leer qué pasó y cuándo'], ['antes', 'Ver si venía de antes'], ['tipos', 'Ordenar los hechos']];
  var JUNTAR = [['cifras', 'Comparar cifras'], ['dichos', 'Comparar lo dicho con lo que pasó'], ['lobby', 'Revisar reuniones de lobby'], ['juntar', 'Juntar las piezas y comprobarlas']];

  function mesa(o, E, lista) {
    var est = lista.map(function (p) { return { id: p[0], t: p[1], s: 'luego', d: '' }; }), M = { ultimo: null };
    M.marca = function (id, s, d) { est.forEach(function (p) { if (p.id === id) { p.s = s; if (d !== undefined) p.d = d; } }); if (o.aviso) o.aviso(est, E); };
    M.sigue = function () { return !o.sigue || o.sigue(); };
    M.paso = function (p, extra) {
      if (!M.sigue()) return Promise.resolve(null); E.llamadas = (E.llamadas || 0) + 1;
      var c = { paso: p, pregunta: o.pregunta, hipotesis: o.hipotesis || '', caso: E.caso || '' }; for (var k in extra) c[k] = extra[k];
      return o.api('/rapida/mesa', { method: 'POST', body: c }).then(function (r) { return r; }, function (e) {
        E.fallas = (E.fallas || 0) + 1; M.ultimo = e;
        // Un límite de uso detiene la investigación, salvo que ya haya algo que contar.
        if (e && (e.status === 429 || e.status === 400) || E.fallas > 1 && !(E.eventos || []).length) throw e; return null;
      });
    };
    M.cadena = function (fs) { return fs.reduce(function (p, f) { return p.then(function () { return M.sigue() ? f() : null; }); }, Promise.resolve()); };
    return M;
  }

  function casos(o) {
    var l = o.noticias.slice().sort(function (a, b) { return b.fecha.localeCompare(a.fecha); }).slice(0, 20);
    if (!l.length) return Promise.resolve([]);
    return o.api('/rapida/mesa', { method: 'POST', body: { paso: 'casos', pregunta: o.pregunta, noticias: l.map(function (n) { return { titulo: n.titulo, medio: n.medio, fecha: n.fecha, texto: '' }; }) } }).then(function (r) {
      return r.casos.map(function (c) { var ns = c.noticias.map(function (k) { return l[k]; }).filter(Boolean); return { nombre: c.nombre, empresas: c.empresas, urls: ns.map(function (n) { return n.url; }), n: ns.length, nueva: ns[0] && { titulo: ns[0].titulo, medio: ns[0].medio, fecha: ns[0].fecha, url: ns[0].url } }; });
    });
  }

  // o: + noticias, caso: { nombre, urls, empresas, escrito } o null si es el tema en general
  function leer(o) {
    var C = o.caso || {}, E = { noticias: [], eventos: [], caso: C.nombre || '', empresas: C.empresas || [], fallas: 0, llamadas: 0 }, M = mesa(o, E, LEER), tema = o.pregunta + ' ' + E.caso, todas = o.noticias.slice();
    function buscar(q, fecha, dias) { return o.api('/prensa?fecha=' + fecha + '&dias=' + dias + '&q=' + encodeURIComponent(q.replace(/[,;¿?«»"]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 58))).then(dePrensa, function () { return []; }); }
    function lectura(l, id) {
      var de = E.noticias.length, grupos = []; E.noticias = E.noticias.concat(l); for (var i = 0; i < l.length; i += 3) grupos.push(i);
      return M.cadena(grupos.map(function (i) { return function () {
        return M.paso('leer', { noticias: l.slice(i, i + 3) }).then(function (r) {
          ((r && r.eventos) || []).forEach(function (e) { if (E.eventos.length >= 24 || E.eventos.some(function (y) { return parecido(y.cita, e.cita) > .8; })) return; e.n += de + i; e.id = 'E' + (E.eventos.length + 1); E.eventos.push(e); });
          M.marca(id, 'va', E.eventos.length + (E.eventos.length === 1 ? ' hecho' : ' hechos'));
        });
      }; }));
    }
    M.marca('leer', 'va');
    // Un caso escrito por la persona, o con pocas noticias, merece su propia búsqueda.
    var antes = E.caso && (C.escrito || (C.urls || []).length < 4) ? buscar(E.caso, o.hoy(120), 120).then(function (l) { var ya = todas.map(function (n) { return n.url; }); l = l.filter(function (n) { return n.fecha && ya.indexOf(n.url) < 0; }); if (C.escrito && l.length > 3) todas = l; else todas = l.concat(todas); C.urls = (C.urls || []).concat(l.map(function (n) { return n.url; })); }) : Promise.resolve();
    return antes.then(function () { return M.cadena([
      function () { return lectura(elegir(todas, tema, 9, C.urls), 'leer').then(function () { M.marca('leer', 'listo'); }); },
      function () {
        if (!E.noticias.length) return null; M.marca('antes', 'va', '');
        var primera = E.noticias[0].fecha, centro = new Date(Date.parse(primera + 'T12:00:00Z') - 366 * 864e5).toISOString().slice(0, 10);
        return buscar((E.empresas[0] || '') + ' ' + (E.caso || o.palabras && o.palabras[0] || o.pregunta) + ' informe', centro, 360).then(function (l) {
          var ya = E.noticias.map(function (n) { return n.url; }), t = tema + ' ' + E.empresas.join(' '), rs = raices(t);
          l = l.filter(function (n) { var w = raices(n.titulo + ' ' + n.texto); return n.fecha && n.fecha < primera && ya.indexOf(n.url) < 0 && rs.filter(function (z) { return w.indexOf(z) >= 0; }).length >= Math.min(2, rs.length); });
          l = elegir(l, t, 3); if (!l.length) return null; var n = E.eventos.length;
          return lectura(l, 'antes').then(function () { E.antes = E.eventos.length - n; });
        }).then(function () { M.marca('antes', 'listo', E.antes ? String(E.antes) + (E.antes === 1 ? ' hecho anterior' : ' hechos anteriores') : ''); });
      },
      function () { M.marca('tipos', 'va'); return (E.eventos.length ? M.paso('tipos', { eventos: E.eventos }) : Promise.resolve(null)).then(function (r) { if (r) E.eventos.forEach(function (e) { e.tipo = r.tipos[e.id] || 'hecho'; }); E.eventos = E.eventos.filter(function (e) { return e.tipo !== 'ajeno'; }); M.marca('tipos', 'listo'); }); }
    ]); }).catch(function (e) { if (!E.eventos.length) throw e; }).then(function () {
      if (!E.eventos.length && E.fallas && M.sigue()) throw M.ultimo || new Error('La IA no pudo responder ahora.');
      E.cortado = !M.sigue(); E.noticias = E.noticias.map(function (n) { return { titulo: n.titulo, medio: n.medio, fecha: n.fecha, url: n.url }; }); return E;
    });
  }

  function hipotesis(o, E) { return E.eventos.length ? mesa(o, E, []).paso('hipotesis', { eventos: E.eventos, camino: o.camino || '' }).then(function (r) { return (r && r.hipotesis) || []; }) : Promise.resolve([]); }

  // Recibe lo leído y la hipótesis; devuelve una copia con el resultado. Lo leído no se toca: sirve para otra hipótesis.
  function juntar(o, leido) {
    var E = {}, lobby = [], cifras = [], dichos = [], k, M; for (k in leido) E[k] = leido[k];
    E.cuenta = []; E.tratan = []; E.h = null; E.otros = []; E.pista = null; E.fallas = 0; E.miradas = 0; E.reu = []; M = mesa(o, E, JUNTAR);
    // El registro de lobby puede tardar: se pide desde el comienzo.
    var pedido = Promise.all(E.empresas.map(function (n) { return o.api('/lobby/empresa?nombre=' + encodeURIComponent(n) + '&fecha=' + o.hoy(180) + '&dias=180').then(function (x) { lobby.push({ empresa: n, desde: x.desde, hasta: x.hasta < o.hoy(0) ? x.hasta : o.hoy(0), hay_mas: (x.total || 0) >= 200, reuniones: x.reuniones || [] }); }, function () { E.sinLobby = true; }); }));
    return M.cadena([
      function () { M.marca('cifras', 'va'); return (E.eventos.length > 1 ? M.paso('cifras', { eventos: E.eventos }) : Promise.resolve(null)).then(function (r) { cifras = r && r.cifras || []; M.marca('cifras', 'listo', cifras.length ? cifras[0].puntos.map(function (p) { return p.cifra; }).join(' → ') : ''); }); },
      function () { M.marca('dichos', 'va'); return (E.eventos.some(function (e) { return e.tipo === 'dicho'; }) ? M.paso('dichos', { eventos: E.eventos }) : Promise.resolve(null)).then(function (r) { dichos = r && r.dichos || []; M.marca('dichos', 'listo', dichos.length ? String(dichos.length) : ''); }); },
      function () {
        M.marca('lobby', 'va');
        return Promise.race([pedido, new Promise(function (ok) { setTimeout(ok, 25000); })]).then(function () {
          lobby = lobby.slice(); E.cuenta = lobby.map(function (x) { return { e: x.empresa, n: x.reuniones.length, mas: x.hay_mas, desde: x.desde, hasta: x.hasta }; });
          if (!lobby.some(function (x) { return x.reuniones.length; }) || !E.eventos.length) return null;
          return M.paso('lobby', { eventos: E.eventos, lobby: lobby }).then(function (r) { if (r) { E.tratan = r.tratan; E.miradas = r.miradas; } });
        }).then(function () { M.marca('lobby', 'listo', E.miradas ? E.tratan.length + ' / ' + E.miradas : ''); });
      },
      function () {
        M.marca('juntar', 'va'); if (!E.eventos.length) return null;
        var d = { eventos: E.eventos, cifras: cifras, dichos: dichos, lobby: lobby.map(function (x) { return { empresa: x.empresa, desde: x.desde, hasta: x.hasta, reuniones: x.reuniones.filter(function (r) { return E.tratan.indexOf(r.id) >= 0; }) }; }), tratan: E.tratan };
        return M.paso('cruzar', d).then(function (r) { if (!M.sigue()) return null; d.pasan = (r && r.cruces || []).map(function (c) { return c.id; }); E.sinRevision = !r; return M.paso('contar', d); }).then(function (r) { if (r) { E.h = r.hallazgo; E.otros = r.otros; E.pista = r.pista; } M.marca('juntar', 'listo'); });
      }
    ]).catch(function (e) { E.aviso = e; }).then(function () {
      E.cortado = !M.sigue(); if (!E.h && !E.pista && E.eventos.length) E.pista = E.eventos[E.eventos.length - 1].id;
      E.reu = [].concat.apply([], lobby.map(function (x) { return x.reuniones.filter(function (r) { return E.tratan.indexOf(r.id) >= 0; }).map(function (r) { return { id: r.id, fecha: r.fecha, con: r.con, materia: r.materia, e: x.empresa }; }); }));
      if (E.aviso && !E.h) throw E.aviso; delete E.aviso; return E;
    });
  }
  var api = { igual: igual, casos: casos, leer: leer, hipotesis: hipotesis, juntar: juntar, elegir: elegir, dePrensa: dePrensa, LEER: LEER, JUNTAR: JUNTAR };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.ClioMesa = api;
})(typeof window !== 'undefined' ? window : this);

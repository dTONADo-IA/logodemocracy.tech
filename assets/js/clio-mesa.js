/* =========================================================
   Clío · La mesa de trabajo: en qué orden se busca el hallazgo
   Cada petición a la IA tiene una sola tarea (services/clio/hallazgo.js). Este archivo elige qué noticias se leen, pide cada
   paso, busca los antecedentes y va contando lo que encuentra. No usa la página: lo ocupan la pantalla y la prueba del instalador.
     trabajar({ api, pregunta, hipotesis, noticias, hoy, aviso, sigue }) → promesa con lo encontrado
   Si un paso falla se sigue con los demás. Si la persona cancela, se entrega lo que ya había.
   ========================================================= */
(function (g) {
  'use strict';
  var plano = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  var VACIAS = /^(del|las|los|por|para|con|una|uno|que|como|mas|esta|este|sobre|desde|hasta|entre|chile|tan|hay|sus)$/;
  function raices(t) { var v = {}; return plano(t).split(/[^a-z0-9ñ]+/).filter(function (w) { return w.length > 2 && !VACIAS.test(w); }).map(function (w) { return w.length > 5 ? w.slice(0, 5) : w; }).filter(function (w) { return !v[w] && (v[w] = 1); }); }
  function parecido(a, b) { var x = raices(a), y = raices(b), n = x.filter(function (w) { return y.indexOf(w) >= 0; }).length; return n / Math.max(1, Math.min(x.length, y.length)); }
  // Las más pertinentes y, además, el recorrido completo: si solo se leen las últimas, se pierde cómo empezó.
  function elegir(l, tema, n) {
    var r = raices(tema), out = [];
    l = l.filter(function (x) { return x.fecha && x.titulo; }).map(function (x, k) { var w = raices(x.titulo + ' ' + (x.texto || '')); return { x: x, p: r.filter(function (z) { return w.indexOf(z) >= 0; }).length / (r.length || 1) - (x.orden === undefined ? k : x.orden) / 100 + (/\d/.test(x.texto || '') ? .05 : 0) }; });
    l.sort(function (a, b) { return b.p - a.p; });
    function cabe(x) { return !out.some(function (y) { return parecido(x.titulo, y.titulo) > .7; }); }
    l.forEach(function (o) { if (out.length < Math.ceil(n / 2) && cabe(o.x)) out.push(o.x); });
    var resto = l.filter(function (o) { return out.indexOf(o.x) < 0 && cabe(o.x); }), f = resto.map(function (o) { return o.x; }).sort(function (a, b) { return a.fecha.localeCompare(b.fecha); }), faltan = Math.min(n - out.length, f.length);
    for (var i = 0; i < faltan; i++) { var k = faltan === 1 ? 0 : Math.round(i * (f.length - 1) / (faltan - 1)); if (out.indexOf(f[k]) < 0) out.push(f[k]); }
    return out.sort(function (a, b) { return a.fecha.localeCompare(b.fecha); });
  }
  function dePrensa(r) { return ((r && r.articulos) || []).map(function (a) { return { titulo: a.titulo, texto: a.extracto || a.resumen || '', medio: a.medio, fecha: a.fecha, url: a.url, orden: a.orden }; }); }
  var PASOS = [['caso', 'Buscar el caso en las noticias'], ['leer', 'Leer qué pasó y cuándo'], ['antes', 'Ver si venía de antes'], ['cifras', 'Comparar cifras'], ['dichos', 'Comparar lo dicho con lo que pasó'], ['lobby', 'Revisar reuniones de lobby'], ['juntar', 'Juntar las piezas y comprobarlas']];
  function trabajar(o) {
    var E = { noticias: [], eventos: [], caso: '', empresas: [], cuenta: [], tratan: [], cruces: [], h: null, otros: [], pista: null, fallas: 0, llamadas: 0 }, lobby = [], cifras = [], dichos = [], ultimo = null;
    var est = PASOS.map(function (p) { return { id: p[0], t: p[1], s: 'luego', d: '' }; });
    function marca(id, s, d) { est.forEach(function (p) { if (p.id === id) { p.s = s; if (d !== undefined) p.d = d; } }); if (o.aviso) o.aviso(est, E); }
    function sigue() { return !o.sigue || o.sigue(); }
    function paso(p, extra) {
      if (!sigue()) return Promise.resolve(null); E.llamadas++;
      var c = { paso: p, pregunta: o.pregunta, hipotesis: o.hipotesis, caso: E.caso }; for (var k in extra) c[k] = extra[k];
      return o.api('/rapida/mesa', { method: 'POST', body: c }).then(function (r) { return r; }, function (e) { E.fallas++; ultimo = e; if (e && (e.status === 429 || e.status === 400) || E.fallas > 1 && !E.eventos.length) throw e; return null; });
    }
    // Un límite de uso detiene la investigación, salvo que ya haya algo que contar.
    function cadena(fs) { return fs.reduce(function (p, f) { return p.then(function () { return sigue() ? f() : null; }); }, Promise.resolve()); }
    function leer(l) {
      var de = E.noticias.length; E.noticias = E.noticias.concat(l); var grupos = []; for (var i = 0; i < l.length; i += 3) grupos.push(i);
      return cadena(grupos.map(function (i) { return function () {
        return paso('leer', { noticias: l.slice(i, i + 3) }).then(function (r) {
          ((r && r.eventos) || []).forEach(function (e) { if (E.eventos.length >= 24 || E.eventos.some(function (y) { return parecido(y.cita, e.cita) > .8; })) return; e.n += de + i; e.id = 'E' + (E.eventos.length + 1); E.eventos.push(e); });
          marca(de ? 'antes' : 'leer', 'va', E.eventos.length + (E.eventos.length === 1 ? ' hecho' : ' hechos'));
        });
      }; }));
    }
    var tema = function () { return o.pregunta + ' ' + E.caso; };
    marca('caso', 'va');
    return cadena([
      function () { return paso('caso', { noticias: o.noticias.slice().sort(function (a, b) { return (a.orden || 0) - (b.orden || 0); }).slice(0, 20).map(function (n) { return { titulo: n.titulo, medio: n.medio, fecha: n.fecha, texto: '' }; }) }).then(function (r) { if (r) { E.caso = r.caso; E.empresas = r.empresas; } marca('caso', 'listo', E.caso || ''); }); },
      // El registro de lobby puede tardar: se pide mientras se leen las noticias.
      function () { E.pedido = Promise.all(E.empresas.map(function (n) { return o.api('/lobby/empresa?nombre=' + encodeURIComponent(n) + '&fecha=' + o.hoy(180) + '&dias=180').then(function (x) { lobby.push({ empresa: n, desde: x.desde, hasta: x.hasta < o.hoy(0) ? x.hasta : o.hoy(0), hay_mas: (x.total || 0) >= 200, reuniones: x.reuniones || [] }); }, function () { E.sinLobby = true; }); })); marca('leer', 'va'); return leer(elegir(o.noticias, tema(), 9)).then(function () { marca('leer', 'listo'); }); },
      function () {
        marca('antes', 'va', '');
        var q = (E.empresas[0] || '') + ' ' + (E.caso || o.palabras && o.palabras[0] || o.pregunta) + ' informe advirtió'; q = q.replace(/[,;¿?]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 58);
        var primera = E.noticias.length ? E.noticias[0].fecha : o.hoy(0), centro = new Date(Date.parse(primera + 'T12:00:00Z') - 366 * 864e5).toISOString().slice(0, 10);
        return o.api('/prensa?fecha=' + centro + '&dias=360&q=' + encodeURIComponent(q)).then(dePrensa, function () { return []; }).then(function (l) {
          var ya = E.noticias.map(function (n) { return n.url; }), t = tema() + ' ' + E.empresas.join(' '), rs = raices(t);
          l = l.filter(function (n) { var w = raices(n.titulo + ' ' + n.texto); return n.fecha && n.fecha < primera && ya.indexOf(n.url) < 0 && rs.filter(function (z) { return w.indexOf(z) >= 0; }).length >= Math.min(2, rs.length); });
          l = elegir(l, t, 3); if (!l.length) return null; var antes = E.eventos.length;
          return leer(l).then(function () { E.antes = E.eventos.length - antes; });
        }).then(function () { marca('antes', 'listo', E.antes ? String(E.antes) + (E.antes === 1 ? ' hecho anterior' : ' hechos anteriores') : ''); });
      },
      function () { if (!E.eventos.length) return null; return paso('tipos', { eventos: E.eventos }).then(function (r) { if (r) E.eventos.forEach(function (e) { e.tipo = r.tipos[e.id] || 'hecho'; }); E.eventos = E.eventos.filter(function (e) { return e.tipo !== 'ajeno'; }); }); },
      function () { marca('cifras', 'va'); return (E.eventos.length > 1 ? paso('cifras', { eventos: E.eventos }) : Promise.resolve(null)).then(function (r) { cifras = r && r.cifras || []; marca('cifras', 'listo', cifras.length ? cifras[0].ca + ' → ' + cifras[0].cb : ''); }); },
      function () { marca('dichos', 'va'); return (E.eventos.some(function (e) { return e.tipo === 'dicho'; }) ? paso('dichos', { eventos: E.eventos }) : Promise.resolve(null)).then(function (r) { dichos = r && r.dichos || []; marca('dichos', 'listo', dichos.length ? String(dichos.length) : ''); }); },
      function () {
        marca('lobby', 'va');
        return Promise.race([E.pedido, new Promise(function (ok) { setTimeout(ok, 25000); })]).then(function () {
          lobby = lobby.slice(); E.cuenta = lobby.map(function (x) { return { e: x.empresa, n: x.reuniones.length, mas: x.hay_mas, desde: x.desde, hasta: x.hasta }; });
          if (!lobby.some(function (x) { return x.reuniones.length; }) || !E.eventos.length) return null;
          return paso('lobby', { eventos: E.eventos, lobby: lobby }).then(function (r) { if (r) { E.tratan = r.tratan; E.miradas = r.miradas; } });
        }).then(function () { marca('lobby', 'listo', E.miradas ? E.tratan.length + ' / ' + E.miradas : ''); });
      },
      function () {
        marca('juntar', 'va'); if (!E.eventos.length) return null;
        var d = { eventos: E.eventos, cifras: cifras, dichos: dichos, lobby: lobby.map(function (x) { return { empresa: x.empresa, desde: x.desde, hasta: x.hasta, reuniones: x.reuniones.filter(function (r) { return E.tratan.indexOf(r.id) >= 0; }) }; }), tratan: E.tratan };
        return paso('cruzar', d).then(function (r) { if (!sigue()) return null; d.pasan = (r && r.cruces || []).map(function (c) { return c.id; }); E.sinRevision = !r; return paso('contar', d); }).then(function (r) { if (r) { E.h = r.hallazgo; E.otros = r.otros; E.pista = r.pista; } marca('juntar', 'listo'); });
      }
    ]).catch(function (e) { if (!E.eventos.length) throw e; ultimo = e; }).then(function () {
      if (!E.eventos.length && E.fallas && sigue()) throw ultimo || new Error('La IA no pudo responder ahora.');
      delete E.pedido; E.cortado = !sigue(); if (E.cortado && !E.h && E.eventos.length) E.pista = E.pista || E.eventos[E.eventos.length - 1].id;
      E.reu = [].concat.apply([], lobby.map(function (x) { return x.reuniones.filter(function (r) { return E.tratan.indexOf(r.id) >= 0; }).map(function (r) { return { id: r.id, fecha: r.fecha, con: r.con, materia: r.materia, e: x.empresa }; }); }));
      E.noticias = E.noticias.map(function (n) { return { titulo: n.titulo, medio: n.medio, fecha: n.fecha, url: n.url }; }); delete E.cruces; return E;
    });
  }
  var api = { trabajar: trabajar, elegir: elegir, dePrensa: dePrensa, PASOS: PASOS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.ClioMesa = api;
})(typeof window !== 'undefined' ? window : this);

/* =========================================================
   Clío · El periodista «Quién debía controlarlo»: en qué orden investiga
   Busca varias cosas a la vez y va entregando grupos de fichas. La persona lee el primero mientras por detrás se arma el siguiente.
     ahora      qué está pasando, según la prensa
     aviso      si alguien lo advirtió antes
     control    qué hizo quien debía controlar: documentos oficiales, sanciones y reuniones de lobby
     version    qué responde la parte señalada, y qué dicen los estudios
     turno      dos datos juntos, para que la persona diga qué ve
     explica    explicaciones que compiten, y qué falta saber
   No usa la página: lo ocupan la pantalla (clio-fichas.js), las pruebas y el examen del instalador.
   La IA y las búsquedas están en el servidor (services/clio/periodista.js). Si algo falla se sigue con lo demás y se dice.
   ========================================================= */
(function (g) {
  'use strict';
  var Mesa = typeof module !== 'undefined' && module.exports ? require('./clio-mesa.js') : g.ClioMesa;
  var GRUPOS = ['ahora', 'aviso', 'control', 'version', 'turno', 'explica'], MAX_EVENTOS = 24;
  var dia = function (f) { return Date.parse(f + 'T12:00:00Z'); }, dias = function (a, b) { return Math.round((dia(b) - dia(a)) / 864e5); };
  // «casi 14 meses», «más de 3 años»: sin prometer más precisión que la que dan las fechas.
  function lapso(a, b, aprox) {
    var d = Math.abs(dias(a, b)), u = d < 60 ? [d, 'día', 'días'] : d < 720 ? [d / 30.44, 'mes', 'meses'] : [d / 365.25, 'año', 'años'], n = Math.floor(u[0]), r = u[0] - n, pre = '';
    if (d >= 60) { if (r > .85) { n++; pre = 'casi '; } else if (r > .1) pre = 'más de '; } if (aprox) pre = 'cerca de ';
    return pre + n + ' ' + (n === 1 ? u[1] : u[2]);
  }
  function corto(p, ms) { return Promise.race([p, new Promise(function (ok) { setTimeout(function () { ok(null); }, ms); })]); }

  // o: { api, pregunta, caso: { nombre, empresas }, hoy(n), aviso(E), sigue(), sanciones }
  function investigar(o) {
    var E = { caso: o.caso && o.caso.nombre || '', empresas: o.caso && o.caso.empresas || [], docs: [], eventos: [], grupos: {}, botones: {}, pedidos: [], turno: null, expl: null, busquedas: 0, consultas: 0, noPude: [], fin: false };
    GRUPOS.forEach(function (k) { E.grupos[k] = { estado: 'espera', fichas: [] }; });
    if (o.previo) E = o.previo;   // al recargar se retoma lo encontrado, sin gastar de nuevo
    var tope = Math.max(MAX_EVENTOS, E.eventos.length), corte = null, enCurso = 0, cola = [], ids = E.eventos.reduce(function (n, e) { return Math.max(n, +e.id.slice(1)); }, 0);
    function sigue() { return !corte && (!o.sigue || o.sigue()); }
    function di() { if (o.aviso) o.aviso(E); }
    // «No encontré» solo se dice si de verdad se buscó y se leyó.
    function grupo(k, fichas, estado) { E.grupos[k] = { estado: estado || (fichas.length ? 'listo' : E.sinLeer ? 'falla' : 'nada'), fichas: fichas.map(function (e) { return e.id; }) }; di(); }
    function ev(id) { return E.eventos.filter(function (e) { return e.id === id; })[0]; }
    function doc(e) { return E.docs[e.n] || {}; }

    /* ---------- pedir: dos consultas a la IA a la vez, como máximo ---------- */
    function turno(fn) { return new Promise(function (ok, no) { cola.push([fn, ok, no]); anda(); }); }
    function anda() { while (enCurso < 2 && cola.length) { enCurso++; (function (t) { Promise.resolve().then(t[0]).then(t[1], t[2]).then(function () { enCurso--; anda(); }); })(cola.shift()); } }
    function paso(p, extra) {
      if (!sigue()) return Promise.resolve(null);
      return turno(function () {
        if (!sigue()) return null; E.consultas++;
        var c = { paso: p, pregunta: o.pregunta, caso: E.caso }; for (var k in extra) c[k] = extra[k];
        if (c.eventos) c.eventos = c.eventos.map(function (e) { var x = {}; ['id', 'n', 'cita', 'que', 'quien', 'tipo', 'ini', 'fin', 'anio', 'mes', 'publicada', 'clase', 'medio'].forEach(function (k) { if (e[k] !== undefined) x[k] = e[k]; }); return x; });
        return o.api('/periodista/paso', { method: 'POST', body: c });
      }).catch(function (e) { if (e && e.status === 429) corte = e; E.ultimo = e; return null; });
    }
    function buscar(tipo, extra) {
      if (!sigue()) return Promise.resolve([]); E.busquedas++;
      var c = { tipo: tipo, pregunta: o.pregunta, caso: E.caso, empresas: E.empresas }; for (var k in extra) c[k] = extra[k];
      return o.api('/periodista/buscar', { method: 'POST', body: c }).then(function (r) {
        var ya = E.docs.map(function (d) { return d.url; }), l = (r.docs || []).filter(function (d) { return ya.indexOf(d.url) < 0; });
        l.forEach(function (d) { d.n = E.docs.length; d.de = tipo; E.docs.push(d); }); l.ya = (r.docs || []).map(function (d) { return E.docs.filter(function (y) { return y.url === d.url; })[0]; }).filter(function (d) { return d && l.indexOf(d) < 0; }); return l;
      }, function (e) { E.noPude.push(tipo); if (tipo !== 'pedido' && tipo !== 'estudio') E.sinLeer = true; E.ultimo = e; return []; });
    }
    function sumar(e) { if (E.eventos.length >= tope) return null; ids++; e.id = 'E' + ids; var d = doc(e); e.clase = d.clase; e.medio = d.medio; E.eventos.push(e); return e; }
    function palabras(t) { return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z0-9]{5,}/g) || []; }
    // Lee de a tres textos y clasifica lo nuevo.
    function leer(l) {
      var grupos = [], nuevos = []; for (var i = 0; i < l.length; i += 3) grupos.push(l.slice(i, i + 3));
      return Promise.all(grupos.map(function (t) {
        return paso('leer', { docs: t.map(function (d) { return { titulo: d.titulo, texto: d.texto, medio: d.medio, fecha: d.fecha }; }) }).then(function (r) {
          if (!r) E.sinLeer = true;
          ((r && r.eventos) || []).forEach(function (e) {
            if (E.eventos.some(function (y) { return Mesa.igual(y.cita, e.cita); })) return; e.n = t[e.n] ? t[e.n].n : -1; if (e.n < 0) return;
            // Un documento del que solo se sabe el año no puede fechar al día.
            if (e.publicada && doc(e).anio) { e.publicada = false; e.anio = true; e.fin = e.ini.slice(0, 4) + '-12-31'; }
            if (sumar(e)) nuevos.push(e);
          });
        });
      })).then(function () { return nuevos.length ? paso('tipos', { eventos: nuevos }) : null; }).then(function (r) {
        nuevos.forEach(function (e) { e.tipo = r && r.tipos[e.id] || 'hecho'; }); E.eventos = E.eventos.filter(function (e) { return e.tipo !== 'ajeno'; });
        return nuevos.filter(function (e) { return e.tipo !== 'ajeno'; });
      });
    }
    // La frase simple se muestra solo si una segunda lectura confirma que dice lo mismo que la cita.
    function revisar(l) {
      var v = l.filter(function (e) { return e && e.que && !e.visto; }); if (!v.length) return Promise.resolve(l);
      return paso('revisar', { eventos: v }).then(function (r) { v.forEach(function (e) { e.visto = true; if (!r || r.bien.indexOf(e.id) < 0) e.que = ''; }); return l; });
    }

    /* ---------- elegir qué se muestra ---------- */
    function firme(e) { var d = doc(e); return !e.publicada || d.confirmada; }   // con una fecha dudosa no se dice «esto fue antes»
    function pesa(e) { var d = doc(e); return (d.clase === 'oficial' ? 2 : d.clase === 'registro' ? 1.5 : 0) + (firme(e) ? 1 : 0) + (e.quien ? .5 : 0) - (d.orden || 0) / 20; }
    function porPeso(a, b) { return pesa(b) - pesa(a); }
    function usadas() { var u = {}; GRUPOS.forEach(function (k) { E.grupos[k].fichas.forEach(function (i) { u[i] = 1; }); }); return u; }
    function libres(tipo) { var u = usadas(); return E.eventos.filter(function (e) { return !u[e.id] && (!tipo || e.tipo === tipo); }); }
    function elegirAhora() {
      var l = E.eventos.filter(function (e) { return e.tipo === 'accion' || e.tipo === 'hecho'; }).sort(function (a, b) { return b.ini.localeCompare(a.ini) || porPeso(a, b); }), acc = l.filter(function (e) { return e.tipo === 'accion'; }), u = acc[0] || l[0]; if (!u) return [];
      // El comienzo: el hecho con fecha escrita más antiguo de los últimos cuatro meses.
      var ini = l.filter(function (e) { return e !== u && e.tipo === 'hecho' && !e.publicada && !e.anio && dias(e.ini, u.ini) >= 3 && dias(e.ini, u.ini) < 120; }).pop();
      return ini ? [ini, u] : [u];
    }
    function comienzo() { var g1 = E.grupos.ahora.fichas.map(ev).filter(Boolean); return g1.length ? g1[0].ini : o.hoy(0); }
    function elegirAvisos() { var c = comienzo(); return libres('aviso').filter(function (e) { return firme(e) && dias(e.fin || e.ini, c) >= 30; }).sort(porPeso).slice(0, 2).sort(function (a, b) { return a.ini.localeCompare(b.ini); }); }
    function elegirControl() {
      var l = libres('accion').sort(porPeso), r = [], a = l.filter(function (e) { return doc(e).clase !== 'registro'; })[0]; if (a) r.push(a);
      l.concat(libres().filter(function (e) { return e.lobby; })).forEach(function (e) { if (r.length < 3 && r.indexOf(e) < 0 && !r.some(function (x) { return x.n === e.n; })) r.push(e); });
      return r.sort(function (x, y) { return x.ini.localeCompare(y.ini); });
    }

    /* ---------- registros que no gastan IA (o casi) ---------- */
    function sanciones() {
      if (!E.empresas.length || o.sanciones === false) return Promise.resolve();
      return o.api('/periodista/registros', { method: 'POST', body: { empresas: E.empresas } }).then(function (r) {
        (r.sanciones || []).slice(0, 1).forEach(function (s) {
          var n = E.docs.push({ titulo: s.unidad, url: s.url, medio: 'Registro de sanciones ambientales', clase: 'registro', porque: 'Guarda las sanciones ambientales que quedaron firmes. Dice si hubo problemas antes.', fecha: s.fecha, confirmada: true, orden: 0 }) - 1; E.docs[n].n = n;
          sumar({ n: n, cita: s.hecho, que: s.empresa + ' ya tenía una sanción ambiental firme' + (s.multa_uta ? ' de ' + String(s.multa_uta).replace('.', ',') + ' UTA' : ''), visto: true, quien: 'Superintendencia del Medio Ambiente', tipo: 'accion', ini: s.fecha, fin: s.fecha });
        });
      }, function () { E.noPude.push('sanciones'); });
    }
    function lobby() {
      return Promise.all(E.empresas.slice(0, 2).map(function (n) {
        return corto(o.api('/lobby/empresa?nombre=' + encodeURIComponent(n) + '&fecha=' + o.hoy(180) + '&dias=180').then(function (x) { return { empresa: n, desde: x.desde, hasta: x.hasta < o.hoy(0) ? x.hasta : o.hoy(0), hay_mas: (x.total || 0) >= 200, reuniones: x.reuniones || [] }; }), 30000).catch(function () { return null; });
      })).then(function (l) { l = l.filter(function (x) { return x && x.reuniones.length; }); if (!l.length && E.empresas.length) E.sinLobby = true; return l; });
    }
    function reuniones(l) {
      if (!l.length || !E.eventos.length || !sigue()) return Promise.resolve();
      E.consultas++;
      return turno(function () { return o.api('/rapida/mesa', { method: 'POST', body: { paso: 'lobby', pregunta: o.pregunta, caso: E.caso, hipotesis: 'Quién debía controlar este problema y qué hizo', eventos: E.eventos.filter(function (e) { return e.n < 15; }), lobby: l } }); }).then(function (r) {
        l.forEach(function (x) {
          var t = x.reuniones.filter(function (y) { return r.tratan.indexOf(y.id) >= 0; }).sort(function (a, b) { return b.fecha.localeCompare(a.fecha); }); if (!t.length) return;
          var n = E.docs.push({ titulo: 'Reuniones de ' + x.empresa, url: 'https://www.infolobby.cl/Ficha/Audiencia/' + t[0].id, medio: 'Registro de lobby', clase: 'registro', porque: 'Las autoridades deben anotar con quién se reúnen y de qué hablan. Reunirse es legal.', fecha: t[0].fecha, confirmada: true, orden: 1 }) - 1; E.docs[n].n = n;
          sumar({ n: n, cita: t[0].materia || 'Sin motivo escrito en el registro', que: x.empresa + ' registra ' + t.length + (t.length === 1 ? ' reunión' : ' reuniones') + ' de lobby sobre este tema en un año', visto: true, quien: '', tipo: 'hecho', lobby: t.slice(0, 6), ini: t[0].fecha, fin: t[0].fecha });
        });
      }, function () {});
    }

    /* ---------- los botones: se preparan mientras la persona lee ---------- */
    function contraste(id) {
      var b = E.botones[id]; if (b) return b.p || Promise.resolve(b);
      b = E.botones[id] = { estado: 'espera' };
      b.p = paso('contraste', { id: id, eventos: paraIA(id) }).then(function (r) { delete b.p; if (!r) { b.estado = 'falla'; } else { b.estado = 'listo'; b.comprueba = r.comprueba; b.contrario = r.contrario; } di(); return b; });
      return b.p;
    }
    // Lo que se muestra va primero; después, lo de más peso.
    function paraIA(id) { var u = usadas(); return E.eventos.slice().sort(function (a, b) { return (a.id === id ? -9 : 0) - (b.id === id ? -9 : 0) || (u[b.id] ? 1 : 0) - (u[a.id] ? 1 : 0) || pesa(b) - pesa(a); }).slice(0, 14); }
    function preparar(l) { l.filter(function (e) { return e && e.tipo === 'version'; }).forEach(function (e) { contraste(e.id); }); }

    /* ---------- el turno de la persona ---------- */
    function armarTurno() {
      var a = E.grupos.aviso.fichas.map(ev).filter(Boolean)[0], b;
      if (a) {
        b = E.eventos.filter(function (e) { return e.tipo === 'accion' && firme(e) && !e.anio && dias(a.fin || a.ini, e.ini) >= 30; }).sort(function (x, y) { return x.ini.localeCompare(y.ini); })[0];
        var h = E.grupos.ahora.fichas.map(ev).filter(Boolean)[0]; if (h && (!b || dias(h.ini, b.ini) > 0)) b = h;   // si el problema estalló antes que la acción, eso es lo que hay que mirar
        if (b && b !== a) return { tipo: 'tiempo', a: a.id, b: b.id, lapso: lapso(a.ini, b.ini, a.anio || a.mes || b.mes) };
      }
      var v = E.eventos.filter(function (e) { var x = E.botones[e.id]; return x && x.estado === 'listo' && x.contrario && ev(x.contrario); })[0];
      return v ? { tipo: 'versiones', a: v.id, b: E.botones[v.id].contrario } : null;
    }

    /* ---------- el recorrido ---------- */
    if (o.previo) return { E: E, listo: Promise.resolve(E), contraste: contraste, pedido: pedido };
    var t0 = Date.now(), pPrensa = buscar('prensa'), pOficial = buscar('oficial'), pEstudio = buscar('estudio'), pLobby = lobby(), pSanc = sanciones();
    var listo = pPrensa.then(function (l) {
      if (!l.length && !E.docs.length) return pOficial.then(function (x) { return x.length || pEstudio; });
      var viejas = l.filter(function (d) { return d.confirmada; }).map(function (d) { return d.fecha; }).sort(), pAntes = buscar('antes', { hasta: viejas[0] || o.hoy(45) });
      var primeras = Mesa.elegir(l, o.pregunta + ' ' + E.caso, 6), resto = l.filter(function (d) { return primeras.indexOf(d) < 0; }).slice(0, 3);
      return leer(primeras).then(function () { return revisar(elegirAhora()); }).then(function (f) {
        grupo('ahora', f);
        var pAviso = corto(pAntes, 40000).then(function (x) { return leer(Mesa.elegir(x || [], o.pregunta + ' ' + E.caso + ' informe denuncia', 3)); }).then(function () { return revisar(elegirAvisos()); }).then(function (a) { grupo('aviso', a); });
        var pControl = Promise.all([corto(pOficial, 45000).then(function (x) { return leer((x || []).slice(0, 6)); }), pSanc, corto(pLobby.then(reuniones), 40000)]).then(function () { return revisar(elegirControl()); });
        var pVersion = corto(pEstudio, 45000).then(function (x) { return leer((x || []).slice(0, 3)); });
        return Promise.all([pAviso, pControl.then(function (c) { grupo('control', c); }), pVersion]).then(function () {
          // Si todavía nadie responde por la parte señalada, se leen las noticias que quedaban.
          return libres('version').length ? null : leer(resto);
        });
      });
    }).then(function () {
      if (!sigue()) return null;
      var v = libres('version').sort(porPeso)[0], es = libres().filter(function (e) { return doc(e).clase === 'estudio'; }).sort(porPeso)[0], l = [v, es].filter(Boolean);
      return revisar(l).then(function () { grupo('version', l); preparar(l); return v ? contraste(v.id) : null; });
    }).then(function () {
      if (!E.eventos.length) { if (corte || E.ultimo) throw corte || E.ultimo; GRUPOS.forEach(function (k) { grupo(k, [], 'nada'); }); return null; }
      E.turno = armarTurno(); E.grupos.turno = { estado: E.turno ? 'listo' : 'nada', fichas: [] }; di();
      if (!sigue()) return null;
      return paso('explicar', { eventos: paraIA() });
    }).then(function (r) {
      if (r && r.explicaciones.length) { E.expl = r; E.grupos.explica = { estado: 'listo', fichas: [] }; } else if (E.eventos.length) E.grupos.explica = { estado: r ? 'nada' : 'falla', fichas: [] };
      GRUPOS.forEach(function (k) { if (E.grupos[k].estado === 'espera') E.grupos[k].estado = 'nada'; });
      E.segundos = Math.round((Date.now() - t0) / 1000); E.fin = true; if (corte) E.limite = true; di(); return E;
    });

    // Lo que pide la persona con sus palabras, o al tirar el hilo de una ficha.
    function pedido(texto) {
      var p = { texto: texto, estado: 'espera', fichas: [] }; E.pedidos.push(p); di();
      return buscar('pedido', { pedido: texto }).then(function (l) {
        // Lo ya encontrado que nadie había leído también sirve. Y lo ya leído, si habla de lo que la persona pide y todavía no se muestra.
        var leidos = {}, viejos = l.ya || []; E.eventos.forEach(function (e) { leidos[e.n] = 1; });
        tope += 12; return leer(l.concat(viejos.filter(function (d) { return !leidos[d.n]; })).slice(0, 3)).then(function (n) {
          var u = usadas(), pal = palabras(texto); E.pedidos.forEach(function (y) { y.fichas.forEach(function (f) { u[f] = 1; }); });
          return n.concat(E.eventos.filter(function (e) { return n.indexOf(e) < 0 && !u[e.id] && viejos.some(function (d) { return d.n === e.n; }) && palabras(e.cita).some(function (w) { return pal.indexOf(w) >= 0; }); }));
        });
      }).then(function (n) { return revisar(n.sort(porPeso).slice(0, 2)); }).then(function (n) {
        p.fichas = n.map(function (e) { return e.id; }); p.estado = n.length ? 'listo' : corte || E.noPude.indexOf('pedido') >= 0 ? 'falla' : 'nada'; E.noPude = E.noPude.filter(function (x) { return x !== 'pedido'; }); preparar(n); di(); return p;
      });
    }
    return { E: E, listo: listo, contraste: contraste, pedido: pedido };
  }

  /* ---------- El mapa: qué apoya, qué contradice y qué vino antes. Solo usa relaciones ya comprobadas ---------- */
  function mapa(E) {
    var l = [], v = {}, ev = function (id) { return E.eventos.filter(function (e) { return e.id === id; })[0]; };
    function une(a, tipo, b) { var k = a + tipo + b; if (a !== b && ev(a) && ev(b) && !v[k]) { v[k] = 1; l.push({ a: a, tipo: tipo, b: b }); } }
    Object.keys(E.botones).forEach(function (id) { var x = E.botones[id]; if (x.estado !== 'listo') return; if (x.contrario) une(x.contrario, 'contradice', id); (x.comprueba.base || []).forEach(function (b) { une(b, x.comprueba.respuesta === 'si' ? 'apoya' : 'prueba', id); }); });
    if (E.turno && E.turno.tipo === 'tiempo') une(E.turno.a, 'antes', E.turno.b);
    return l;
  }
  var api = { investigar: investigar, mapa: mapa, lapso: lapso, GRUPOS: GRUPOS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.ClioPeriodista = api;
})(typeof window !== 'undefined' ? window : this);

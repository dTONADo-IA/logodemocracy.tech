/* =========================================================
   Clío · El periodista «Quién debía controlarlo»: en qué orden investiga
   Trabaja en dos rondas. La primera lee la prensa y saca los nombres: la empresa, el lugar, quién fiscaliza. Con esos nombres, la segunda
   sale a buscar a quien falta: quién avisó, qué hizo la autoridad, qué responde la empresa, quién vigila y qué midió un estudio.
   Va entregando grupos de fichas: la persona lee uno mientras por detrás se arma el siguiente.
     ahora      qué está pasando, según la prensa
     aviso      si alguien lo advirtió antes
     control    qué hizo quien debía controlar: documentos oficiales, sanciones y reuniones de lobby
     version    qué responde la parte señalada, y qué dicen los estudios
     turno      dos datos juntos, para que la persona diga qué ve
     explica    la pregunta más fuerte que dejan los datos (la arma el código, no la IA) y las explicaciones que compiten
   No usa la página: lo ocupan la pantalla (clio-fichas.js), las pruebas y el examen del instalador.
   La IA y las búsquedas están en el servidor (services/clio/periodista.js). Si algo falla se sigue con lo demás y se dice.
   ========================================================= */
(function (g) {
  'use strict';
  var Mesa = typeof module !== 'undefined' && module.exports ? require('./clio-mesa.js') : g.ClioMesa;
  var GRUPOS = ['ahora', 'aviso', 'control', 'version', 'turno', 'explica'], MAX_EVENTOS = 36;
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
    var E = { caso: o.caso && o.caso.nombre || '', empresas: o.caso && o.caso.empresas || [], docs: [], eventos: [], grupos: {}, claves: {}, botones: {}, pedidos: [], cierre: null, turno: null, expl: null, busquedas: 0, consultas: 0, noPude: [], fin: false };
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
      var c = { tipo: tipo, pregunta: o.pregunta, caso: E.caso, empresas: E.empresas, claves: E.claves }; for (var k in extra) c[k] = extra[k];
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
      })).then(function () { return nuevos.length ? paso('tipos', { eventos: nuevos.slice(0, 14), empresas: E.empresas }) : null; }).then(function (r) {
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
    var FUERTE = /formul|cargos|mult|sancion|orden|parali|inspec|fiscaliz|investig|clausur|revoc|suspend|derivar/i, FLOJA = /se re[uú]ne|reuni[oó]n|anunci|particip|visit|encuentro|mesa de trabajo/i, MUESTRA = /informe|detect|midi|medici|muestr|denunci|advirt|alert|inspecci/i;
    function firme(e) { var d = doc(e); return !e.publicada || d.confirmada; }   // con una fecha dudosa no se dice «esto fue antes»
    function pesa(e) {
      var d = doc(e), t = e.cita;
      return (d.clase === 'oficial' ? 1.5 : d.clase === 'registro' ? 1.5 : 0) + (firme(e) ? 1 : 0) + (e.publicada ? 0 : .6) + (e.quien ? .5 : 0) + (FUERTE.test(t) ? 1 : 0) - (FLOJA.test(t) && !FUERTE.test(t) ? 2 : 0) - (d.orden || 0) / 20;
    }
    function porPeso(a, b) { return pesa(b) - pesa(a); }
    function usadas() { var u = {}; GRUPOS.forEach(function (k) { E.grupos[k].fichas.forEach(function (i) { u[i] = 1; }); }); return u; }
    function libres(tipo) { var u = usadas(); return E.eventos.filter(function (e) { return !u[e.id] && (!tipo || e.tipo === tipo); }); }
    // Cuándo empezó lo de ahora: un hecho con su fecha escrita, de los últimos cinco meses.
    function inicio() { return E.eventos.filter(function (e) { return e.tipo === 'inicio' && !e.publicada && !e.anio && dias(e.ini, o.hoy(0)) < 150; }).sort(function (a, b) { return (a.mes ? 1 : 0) - (b.mes ? 1 : 0) || a.ini.localeCompare(b.ini); })[0]; }
    function elegirAhora() {
      var l = E.eventos.filter(function (e) { return e.tipo === 'accion' || e.tipo === 'hecho' || e.tipo === 'inicio'; }), nuevo = l.map(function (e) { return e.ini; }).sort().pop(); if (!nuevo) return [];
      // Lo de hace meses no es «lo que está pasando»: puede ser justamente el aviso.
      l = l.filter(function (e) { return dias(e.ini, nuevo) <= 60; }).sort(function (a, b) { return b.ini.localeCompare(a.ini) || porPeso(a, b); });
      var i = inicio(), acc = l.filter(function (e) { return e.tipo === 'accion' && e !== i && !FLOJA.test(e.cita); }), u = acc[0] || l.filter(function (e) { return e !== i; })[0];
      if (!i) i = l.filter(function (e) { return e !== u && e.tipo === 'hecho' && !e.publicada && !e.anio && u && dias(e.ini, u.ini) >= 3; }).pop();
      return [i, u].filter(Boolean);
    }
    function comienzo() { var i = inicio(), g1 = E.grupos.ahora.fichas.map(ev).filter(Boolean); return i ? i.ini : g1.length ? g1[0].ini : o.hoy(0); }
    // Un aviso es lo que alguien mostró al menos un mes antes, aunque lo haya mostrado una autoridad. Vale más el medido y con su fecha escrita.
    function elegirAvisos() {
      var c = comienzo(), l = libres().filter(function (e) { return (e.tipo === 'aviso' || (e.tipo === 'accion' || e.tipo === 'hecho') && MUESTRA.test(e.cita) && doc(e).clase !== 'registro' && doc(e).clase !== 'estudio') && firme(e) && dias(e.fin || e.ini, c) >= 30; });
      l.sort(function (a, b) { var x = function (e) { return (/informe|detect|midi|medici|muestr/i.test(e.cita) ? 1 : 0) + (e.tipo === 'aviso' ? .5 : 0) + (e.publicada ? 0 : e.anio || e.mes ? .4 : 1) + (e.quien ? .4 : 0) - (doc(e).orden || 0) / 20; }; return x(b) - x(a); });
      E.avisoFuerte = l[0] ? l[0].id : ''; var r = l.slice(0, 1), otro = l.slice(1).filter(function (e) { return e.n !== r[0].n && Math.abs(dias(e.ini, r[0].ini)) > 20; })[0]; if (otro) r.push(otro);
      return r.sort(function (a, b) { return a.ini.localeCompare(b.ini); });
    }
    function elegirControl() {
      var r = [], quien = {}; function k(e) { return String(e.quien || e.medio).toLowerCase(); }
      function mete(e) { if (e && r.length < 3 && r.indexOf(e) < 0 && !r.some(function (x) { return x.n === e.n; })) { r.push(e); quien[k(e)] = 1; } }
      var l = libres('accion').filter(function (e) { return pesa(e) > .8; }).sort(porPeso);
      mete(l.filter(function (e) { return doc(e).clase !== 'registro'; })[0]);          // qué hizo quien fiscaliza
      mete(l.filter(function (e) { return doc(e).clase === 'registro'; })[0]);          // si ya hubo sanciones
      mete(l.filter(function (e) { return !quien[k(e)] && r.indexOf(e) < 0; })[0]);      // otro organismo: quién vigila al que vigila
      l.concat(libres().filter(function (e) { return e.lobby; })).forEach(mete);
      return r.sort(function (x, y) { return x.ini.localeCompare(y.ini); });
    }

    /* ---------- registros que no gastan IA (o casi) ---------- */
    function miles(n) { var p = String(n).split('.'); return p[0].replace(/\B(?=(\d{3})+$)/g, '.') + (p[1] ? ',' + p[1] : ''); }
    function sanciones() {
      if (!E.empresas.length || o.sanciones === false) return Promise.resolve();
      return o.api('/periodista/registros', { method: 'POST', body: { empresas: E.empresas, faena: E.claves.faena || '' } }).then(function (r) {
        (r.sanciones || []).slice(0, 1).forEach(function (s) {
          var n = E.docs.push({ titulo: s.unidad, url: s.url, medio: 'Registro de sanciones ambientales', clase: 'registro', porque: 'Guarda las sanciones ambientales que quedaron firmes. Dice si hubo problemas antes.', fecha: s.fecha, confirmada: true, orden: 0 }) - 1; E.docs[n].n = n;
          sumar({ n: n, cita: s.hecho, que: s.empresa + (s.cuantas > 1 ? ' ya tenía ' + s.cuantas + ' sanciones ambientales firmes' : ' ya tenía una sanción ambiental firme') + (s.multa_uta ? (s.cuantas > 1 ? ' por ' : ' de ') + miles(s.multa_uta) + ' UTA' : '') + (s.misma ? ', en la misma faena' : ''), visto: true, quien: 'Superintendencia del Medio Ambiente', tipo: 'accion', ini: s.fecha, fin: s.fecha });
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
      var av = E.grupos.aviso.fichas.map(ev).filter(Boolean), a = av.filter(function (e) { return e.id === E.avisoFuerte; })[0] || av[0], b = inicio();
      if (a) {
        if (!b) { b = E.eventos.filter(function (e) { return e.tipo === 'accion' && firme(e) && !e.anio && doc(e).clase !== 'registro' && FUERTE.test(e.cita) && dias(a.fin || a.ini, e.ini) >= 30; }).sort(function (x, y) { return x.ini.localeCompare(y.ini); })[0]; var h = E.grupos.ahora.fichas.map(ev).filter(Boolean)[0]; if (h && h !== a && (!b || dias(h.ini, b.ini) > 0)) b = h; }
        if (b && b !== a && dias(a.fin || a.ini, b.ini) >= 30) return { tipo: 'tiempo', a: a.id, b: b.id, lapso: lapso(a.ini, b.ini, a.anio || a.mes || b.mes) };
      }
      var v = E.eventos.filter(function (e) { var x = E.botones[e.id]; return x && x.estado === 'listo' && x.contrario && ev(x.contrario); })[0];
      return v ? { tipo: 'versiones', a: v.id, b: E.botones[v.id].contrario } : null;
    }
    // La pregunta más fuerte que dejan los datos. No la escribe la IA: sale de las fechas, así que siempre se puede comprobar.
    function armarCierre() {
      var T = E.turno; if (!T || T.tipo !== 'tiempo') return null; var a = ev(T.a), b = ev(T.b);
      // Qué se encontró de la autoridad entre el aviso y el comienzo del problema.
      var medio = E.eventos.filter(function (e) { return e.tipo === 'accion' && e !== a && e !== b && firme(e) && !e.anio && doc(e).clase !== 'registro' && FUERTE.test(e.cita) && e.ini > (a.fin || a.ini) && e.ini < b.ini; }).sort(porPeso).slice(0, 3).sort(function (x, y) { return x.ini.localeCompare(y.ini); });
      return { org: E.claves.organismo || '', lapso: T.lapso, a: a.id, b: b.id, medio: medio.map(function (e) { return e.id; }) };
    }

    /* ---------- el recorrido ---------- */
    if (o.previo) return { E: E, listo: Promise.resolve(E), contraste: contraste, pedido: pedido };
    var t0 = Date.now(), tema = o.pregunta + ' ' + E.caso, pSanc, pLobby;
    function registros() { if (!E.empresas.length || pSanc) return; pSanc = sanciones(); pLobby = lobby(); }
    function claves(l) {
      return paso('claves', { docs: l.map(function (d) { return { titulo: d.titulo, texto: d.texto, medio: d.medio, fecha: d.fecha }; }), eventos: E.eventos.slice(0, 14) }).then(function (r) { E.claves = r && r.claves || {}; if (E.claves.empresa && !E.empresas.length) E.empresas = [E.claves.empresa]; });
    }
    // Una búsqueda de la segunda ronda: se leen los textos que más calzan.
    function ronda(tipo, n, extra) { return corto(buscar(tipo, extra), 40000).then(function (l) { if (!l) { E.sinLeer = true; return []; } return leer(l.slice(0, n)); }); }
    var listo = buscar('prensa').then(function (l) {
      var primeras = Mesa.elegir(l, tema, 6), viejas = l.filter(function (d) { return d.confirmada; }).map(function (d) { return d.fecha; }).sort();
      return leer(primeras).then(function () {
        // Mientras se revisan las primeras fichas, se sacan los nombres para la segunda ronda.
        return Promise.all([claves(primeras).then(registros), revisar(elegirAhora()).then(function (f) { grupo('ahora', f); })]);
      }).then(function () {
        if (!sigue()) return null;
        var hasta = inicio() ? inicio().ini : viejas[0] || o.hoy(45), pInicio = E.eventos.length;
        // Las búsquedas salen juntas; las lecturas hacen fila en ese orden.
        var pAntes = ronda('antes', 3, { hasta: hasta }), pControl = ronda('control', 3), pVigila = ronda('vigila', 2);
        var pResponde = libres('version').length ? Promise.resolve() : ronda('responde', 3), pEstudio = ronda('estudio', 2);
        var pReu = pLobby ? corto(pLobby.then(reuniones), 40000) : Promise.resolve();
        return pAntes.then(function () { return revisar(elegirAvisos()); }).then(function (a) { grupo('aviso', a); return Promise.all([pControl, pVigila, pSanc, pReu]); })
          .then(function () { return revisar(elegirControl()); }).then(function (c) { grupo('control', c); return Promise.all([pResponde, pEstudio]); })
          .then(function () {
            // Al leer más puede aparecer un aviso más claro o el comienzo que faltaba.
            if (E.eventos.length === pInicio) return null; var i = inicio();
            if (i && E.grupos.ahora.fichas.indexOf(i.id) < 0 && !usadas()[i.id]) return revisar([i]).then(function () { var g1 = E.grupos.ahora.fichas.map(ev).filter(Boolean).filter(function (e) { return e.tipo === 'accion'; }).slice(0, 1); grupo('ahora', [i].concat(g1)); }).then(otraVezAvisos);
            return otraVezAvisos();
          });
      });
    }).then(function () {
      if (!sigue()) return null;
      var v = libres('version').sort(porPeso)[0], es = libres('estudio').sort(porPeso)[0], l = [v, es].filter(Boolean);
      E.sinVersion = !v; E.sinEstudio = !es;
      return revisar(l).then(function () { grupo('version', l); preparar(l); return v ? contraste(v.id) : null; });
    }).then(function () {
      if (!E.eventos.length) { if (corte || E.ultimo) throw corte || E.ultimo; GRUPOS.forEach(function (k) { grupo(k, [], 'nada'); }); return null; }
      E.turno = armarTurno(); E.grupos.turno = { estado: E.turno ? 'listo' : 'nada', fichas: [] }; di();
      if (!sigue()) { E.cierre = armarCierre(); return null; }
      var T = E.turno, tiempo = T && T.tipo === 'tiempo', fallas = E.noPude.length;
      return (tiempo ? ronda('entre', 3, { desde: ev(T.a).fin || ev(T.a).ini, hasta: ev(T.b).ini }) : Promise.resolve()).then(function () { E.cierre = armarCierre(); if (E.cierre) E.cierre.busco = E.noPude.length === fallas; return revisar((E.cierre ? E.cierre.medio : []).concat(E.turno ? [E.turno.a, E.turno.b] : []).map(ev)).then(function () { return paso('explicar', { eventos: paraIA() }); }); });
    }).then(function (r) {
      if (r && r.explicaciones.length) { E.expl = r; E.grupos.explica = { estado: 'listo', fichas: [] }; } else if (E.eventos.length) { E.falta = r && r.falta || ''; E.grupos.explica = { estado: r ? 'nada' : 'falla', fichas: [] }; }
      GRUPOS.forEach(function (k) { if (E.grupos[k].estado === 'espera') E.grupos[k].estado = 'nada'; });
      E.segundos = Math.round((Date.now() - t0) / 1000); E.fin = true; if (corte) E.limite = true; di(); return E;
    });
    // Si el grupo de avisos quedó vacío, lo leído después puede llenarlo. No se cambia lo que la persona ya leyó.
    function otraVezAvisos() { if (E.grupos.aviso.fichas.length) return null; return revisar(elegirAvisos()).then(function (a) { if (a.length) grupo('aviso', a); }); }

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

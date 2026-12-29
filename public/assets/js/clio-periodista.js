/* =========================================================
   Clío · La mesa de ingredientes y la revisión del hilo
   investigar(o)   la IA busca, lee y resume. Trabaja en dos rondas: la prensa da los nombres (empresa, lugar, quién fiscaliza) y con ellos
                   sale a buscar a quien falta. Deja las fichas en la mesa, agrupadas por preguntas:
                     paso · aviso · control · responde · estudio
   revisar(E, H)   cuando la persona ya armó su hilo, el código revisa lo que se puede comprobar sin IA: fechas, lados, palabras y cifras.
   La persona elige, ordena y concluye. Aquí no se arma ningún hilo ni se entrega una conclusión.
   No usa la página: lo ocupan la pantalla (clio-fichas.js), las pruebas y el examen del instalador.
   La IA y las búsquedas están en el servidor (services/clio/periodista.js). Si algo falla se sigue con lo demás y se dice.
   ========================================================= */
(function (g) {
  'use strict';
  var Mesa = typeof module !== 'undefined' && module.exports ? require('./clio-mesa.js') : g.ClioMesa;
  var GRUPOS = ['paso', 'aviso', 'control', 'responde', 'estudio'], POR_GRUPO = 7, MAX_EVENTOS = 36;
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
    var E = { caso: o.caso && o.caso.nombre || '', empresas: o.caso && o.caso.empresas || [], docs: [], eventos: [], grupos: {}, claves: {}, pedidos: [], busquedas: 0, consultas: 0, noPude: [], fin: false };
    GRUPOS.forEach(function (k) { E.grupos[k] = { estado: 'espera', fichas: [] }; });
    if (o.previo) E = o.previo;   // al recargar se retoma lo encontrado, sin gastar de nuevo
    var tope = Math.max(MAX_EVENTOS, E.eventos.length), corte = null, enCurso = 0, cola = [], ids = E.eventos.reduce(function (n, e) { return Math.max(n, +e.id.slice(1)); }, 0);
    function sigue() { return !corte && (!o.sigue || o.sigue()); }
    function di() { if (o.aviso) o.aviso(E); }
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

    /* ---------- poner en la mesa ---------- */
    var FUERTE = /formul|cargos|mult|sancion|orden|dicta|parali|inspec|fiscaliz|investig|indaga|clausur|revoc|suspend|decret/i, FLOJA = /se re[uú]ne|reuni[oó]n|particip|visit|encuentro|mesa de trabajo|homenaje/i;
    var MUESTRA = /informe|detect|midi|medici|muestr|denunci|advirt|alert|inspecci|fiscaliz/i, CASTIGO = /cargos|mult[aó]|sancion|clausur/i;
    function firme(e) { var d = doc(e); return !e.publicada || d.confirmada; }
    function pesa(e) {
      var d = doc(e), t = e.cita;
      return (d.clase === 'oficial' || d.clase === 'registro' ? 1.5 : 0) + (firme(e) ? 1 : 0) + (e.publicada ? 0 : .6) + (e.quien ? .5 : 0) + (FUERTE.test(t) ? 1 : 0) - (FLOJA.test(t) && !FUERTE.test(t) ? 4 : 0) - (d.orden || 0) / 20;
    }
    function porPeso(a, b) { return pesa(b) - pesa(a); }
    // Cuándo empezó lo de ahora: un hecho con su fecha escrita, de los últimos cinco meses.
    function inicio() { return E.eventos.filter(function (e) { return e.tipo === 'inicio' && !e.publicada && !e.anio && dias(e.ini, o.hoy(0)) < 150; }).sort(function (a, b) { return (a.mes ? 1 : 0) - (b.mes ? 1 : 0) || a.ini.localeCompare(b.ini); })[0]; }
    // En qué pregunta va cada ficha. Si queda en una que no es, la persona lo ve y la usa igual: nada depende de este orden.
    function grupoDe(e) {
      var i = inicio(), c = i ? i.ini : o.hoy(45), antes = dias(e.fin || e.ini, c) >= 30;
      if (e.lobby || doc(e).clase === 'registro') return 'control'; if (e.tipo === 'version') return 'responde'; if (e.tipo === 'estudio') return 'estudio';
      if (antes && (e.tipo === 'aviso' || MUESTRA.test(e.cita) && !CASTIGO.test(e.cita))) return 'aviso';
      return e.tipo === 'accion' ? 'control' : 'paso';
    }
    function enMesa(e) { return GRUPOS.some(function (k) { return E.grupos[k].fichas.indexOf(e.id) >= 0; }) || E.pedidos.some(function (p) { return p.fichas.indexOf(e.id) >= 0; }); }
    // La misma noticia en cinco medios es un solo ingrediente: se queda la de más peso.
    function repetida(e) { return E.eventos.some(function (y) { return y !== e && enMesa(y) && (Mesa.igual(y.cita, e.cita) || y.que && e.que && Mesa.igual(y.que, e.que) && Math.abs(dias(y.ini, e.ini)) < 4); }); }
    function ideas(l) {
      l = l.filter(function (e) { return !e.visto; }); if (!l.length) return Promise.resolve();
      return paso('ideas', { eventos: l }).then(function (r) { l.forEach(function (e) { e.visto = true; e.que = r && r.ideas[e.id] || ''; }); });
    }
    function poner(l) {
      l = l.filter(function (e) { return !enMesa(e) && !repetida(e) && pesa(e) > -.5; }).sort(porPeso);
      var n = {}; l = l.filter(function (e) { var k = grupoDe(e); n[k] = (n[k] || 0) + 1; return E.grupos[k].fichas.length + n[k] <= POR_GRUPO; }).slice(0, 10);
      return ideas(l).then(function () {
        l.slice().sort(function (a, b) { return a.ini.localeCompare(b.ini); }).forEach(function (e) { if (repetida(e)) return; var g = E.grupos[grupoDe(e)]; g.fichas.push(e.id); g.estado = g.estado === 'espera' ? 'va' : g.estado; }); di();
      });
    }
    // Lo que se abrió y no dio ninguna frase no se pierde: si el titular habla del caso, el titular es la ficha.
    function titulares(l) {
      return l.filter(function (d) { return d.nombra && d.titulo.length > 25 && !/https?:|\.pdf/i.test(d.titulo) && !E.eventos.some(function (e) { return e.n === d.n; }); }).map(function (d) {
        var t = d.titulo, emp = E.empresas[0] || '', tipo = FUERTE.test(t) ? 'accion' : MUESTRA.test(t) ? 'aviso' : 'hecho';
        return sumar({ n: d.n, cita: t, que: '', visto: true, titular: true, quien: '', tipo: tipo, ini: d.fecha, fin: d.anio ? d.fecha.slice(0, 4) + '-12-31' : d.fecha, publicada: !d.anio, anio: !!d.anio });
      }).filter(Boolean);
    }
    function cierra(ks) { ks.forEach(function (k) { var g = E.grupos[k]; g.estado = g.fichas.length ? 'listo' : E.sinLeer ? 'falla' : 'nada'; }); di(); }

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

    /* ---------- el recorrido ---------- */
    if (o.previo) return { E: E, listo: Promise.resolve(E), pedido: pedido };
    var t0 = Date.now(), tema = o.pregunta + ' ' + E.caso, pSanc, pLobby;
    function registros() { if (!E.empresas.length || pSanc) return; pSanc = sanciones(); pLobby = lobby(); }
    function claves(l) {
      return paso('claves', { docs: l.map(function (d) { return { titulo: d.titulo, texto: d.texto, medio: d.medio, fecha: d.fecha }; }), eventos: E.eventos.slice(0, 14) }).then(function (r) { E.claves = r && r.claves || {}; if (E.claves.empresa && !E.empresas.length) E.empresas = [E.claves.empresa]; });
    }
    // Una búsqueda de la segunda ronda: se leen los textos que más calzan y de los demás queda el titular.
    function ronda(tipo, n, extra) { return corto(buscar(tipo, extra), 40000).then(function (l) { if (!l) { E.sinLeer = true; return null; } return leer(l.slice(0, n)).then(function (e) { return poner(e.concat(titulares(l))); }); }); }
    var listo = buscar('prensa').then(function (l) {
      var primeras = Mesa.elegir(l, tema, 6), viejas = l.filter(function (d) { return d.confirmada; }).map(function (d) { return d.fecha; }).sort();
      return leer(primeras).then(function (e) {
        // Mientras se escriben las primeras ideas, se sacan los nombres para la segunda ronda.
        return Promise.all([claves(primeras).then(registros), poner(e.concat(titulares(l)))]);
      }).then(function () {
        cierra(['paso']); if (!sigue()) return null;
        // Las búsquedas salen juntas; las lecturas hacen fila en ese orden.
        var pAntes = ronda('antes', 3, { hasta: inicio() ? inicio().ini : viejas[0] || o.hoy(45) }), pControl = ronda('control', 4), pResponde = ronda('responde', 3), pVigila = ronda('vigila', 2), pEstudio = ronda('estudio', 2);
        var pReg = Promise.all([pSanc, pLobby ? corto(pLobby.then(reuniones), 40000) : null]).then(function () { return poner(E.eventos.filter(function (e) { return doc(e).clase === 'registro'; })); });
        return Promise.all([pAntes, Promise.all([pControl, pVigila, pReg]).then(function () { cierra(['control']); }), pResponde, pEstudio]);
      });
    }).then(function () {
      if (!E.eventos.length && (corte || E.ultimo)) throw corte || E.ultimo;
      cierra(GRUPOS); E.segundos = Math.round((Date.now() - t0) / 1000); E.fin = true; if (corte) E.limite = true; di(); return E;
    });

    // Lo que pide la persona con sus palabras, o al tirar el hilo de una ficha.
    function pedido(texto) {
      var p = { texto: texto, estado: 'espera', fichas: [] }; E.pedidos.push(p); di();
      return buscar('pedido', { pedido: texto }).then(function (l) {
        // Lo ya encontrado que nadie había leído también sirve. Y lo ya leído, si habla de lo que la persona pide y todavía no se muestra.
        var leidos = {}, viejos = l.ya || []; E.eventos.forEach(function (e) { leidos[e.n] = 1; });
        tope += 12; return leer(l.concat(viejos.filter(function (d) { return !leidos[d.n]; })).slice(0, 3)).then(function (n) {
          var u = {}, pal = palabras(texto); GRUPOS.forEach(function (k) { E.grupos[k].fichas.forEach(function (f) { u[f] = 1; }); }); E.pedidos.forEach(function (y) { y.fichas.forEach(function (f) { u[f] = 1; }); });
          return n.concat(E.eventos.filter(function (e) { return n.indexOf(e) < 0 && !u[e.id] && viejos.some(function (d) { return d.n === e.n; }) && palabras(e.cita).some(function (w) { return pal.indexOf(w) >= 0; }); }));
        });
      }).then(function (n) { n = n.sort(porPeso).slice(0, 3); return ideas(n).then(function () { return n; }); }).then(function (n) {
        p.fichas = n.map(function (e) { return e.id; }); p.estado = n.length ? 'listo' : corte || E.noPude.indexOf('pedido') >= 0 ? 'falla' : 'nada'; E.noPude = E.noPude.filter(function (x) { return x !== 'pedido'; }); di(); return p;
      });
    }
    return { E: E, listo: listo, pedido: pedido };
  }

  /* ---------- La revisión que no necesita IA ----------
     H: { hilo: [{ id, une }], veo, publico }. Cada observación: { tipo, ficha, t: frase fija, v: dato que cambia }. Se puede ignorar. */
  var CERTEZA = /(^|[^\wáéíóúñ])(culpabl\w*|culpa|delit\w*|corrup\w*|ocult\w*|encubr\w*|minti\w*|mentir\w*|cómplice\w*|crimin\w*|envenen\w*|a propósito|sabían? y no|coludid\w*)/i, ABSOLUTO = /(^|[^\wáéíóúñ])(siempre|nunca|jamás|nadie|todos|todas|nada|ningun[oa]?|obviamente|claramente|está claro|sin duda)(?![\wáéíóúñ])/i;
  var CAUSA = /(^|[^\wáéíóúñ])(por eso|por culpa|causó|causaron|provocó|provocaron|debido a|gracias a|a causa de)(?![\wáéíóúñ])/i, DUDA = /presunt|supuest|habr[ií]a|podr[ií]a|preliminar|cargos/i;
  function revisar(E, H) {
    var out = [], h = H.hilo.map(function (x) { var e = E.eventos.filter(function (y) { return y.id === x.id; })[0]; return e && { e: e, une: x.une || '' }; }).filter(Boolean), veo = String(H.veo || ''), doc = function (e) { return E.docs[e.n] || {}; };
    function di(tipo, e, t, v) { out.push({ tipo: tipo, ficha: e ? e.id : '', t: t, v: v || '' }); }
    var enHilo = {}; h.forEach(function (x) { enHilo[x.e.id] = 1; });
    var mesa = GRUPOS.reduce(function (l, k) { return l.concat(E.grupos[k].fichas); }, []).filter(function (i) { return !enHilo[i]; }).map(function (i) { return E.eventos.filter(function (y) { return y.id === i; })[0]; }).filter(Boolean);
    // Fechas
    for (var i = 1; i < h.length; i++) {
      var a = h[i - 1].e, b = h[i].e, u = h[i].une;
      if ((u === 'despues' || u === 'poreso') && dia(b.fin || b.ini) < dia(a.ini)) di('fecha', b, u === 'poreso' ? 'Pusiste esto como consecuencia de la ficha anterior, pero pasó antes.' : 'Pusiste esto después de la ficha anterior, pero pasó antes. Revisa el orden.');
      else if (u === 'poreso') di('logica', b, 'Uniste estas dos fichas con «por eso». Que una venga después de la otra no prueba que la haya causado. ¿Qué ficha lo demuestra?');
    }
    h.forEach(function (x) { if (x.e.publicada && !doc(x.e).confirmada) di('fecha', x.e, 'No pude confirmar la fecha de esta ficha. Abre el original antes de usarla como «antes» o «después».'); });
    // Lados
    var ver = h.some(function (x) { return x.e.tipo === 'version'; }), otra = mesa.filter(function (e) { return e.tipo === 'version'; })[0];
    if (!ver) { if (otra) di('lados', otra, 'En tu hilo falta la respuesta de la parte señalada, y está en la mesa.'); else if (E.fin && E.grupos.responde.estado === 'nada') di('lados', null, 'No encontramos qué responde la parte señalada. Dilo cuando lo cuentes: falta escuchar un lado.'); }
    if (h.length > 1 && h.every(function (x) { return x.e.tipo === 'version'; })) di('lados', null, 'Todas tus fichas son la versión de una de las partes. Agrega una que la ponga a prueba.');
    var medios = {}; h.forEach(function (x) { medios[x.e.medio] = 1; }); if (h.length > 1 && Object.keys(medios).length === 1) di('lados', h[0].e, 'Todo tu hilo viene de una sola fuente. Busca otra que lo confirme.');
    else if (h.length > 1 && h.every(function (x) { return x.e.clase === 'prensa'; })) { var of = mesa.filter(function (e) { return e.clase === 'oficial' || e.clase === 'registro'; })[0]; if (of) di('lados', of, 'Tu hilo se apoya solo en la prensa. En la mesa hay un documento que podría confirmarlo.'); }
    // Palabras
    var m = veo.match(CERTEZA), citas = h.map(function (x) { return x.e.cita; }).join(' '); if (m && !new RegExp(m[2].slice(0, 6), 'i').test(citas)) di('palabra', (h.filter(function (x) { return DUDA.test(x.e.cita); })[0] || {}).e, 'Escribiste una palabra que tus fichas no dicen. Unos cargos o una denuncia no significan que alguien sea culpable.', m[2]);
    m = veo.match(CAUSA); if (m && !out.some(function (x) { return x.tipo === 'logica'; })) di('logica', null, 'Dices que una cosa causó la otra. ¿Cuál de tus fichas lo demuestra?', m[2]);
    m = veo.match(ABSOLUTO); if (m) di('palabra', null, 'Esta palabra no deja espacio a excepciones. ¿Tus fichas alcanzan para decirla?', m[2]);
    h.forEach(function (x) { if (DUDA.test(x.e.cita) && /presunt|habr[ií]a|podr[ií]a|supuest/i.test(x.e.cita) && !DUDA.test(veo) && !out.some(function (y) { return y.tipo === 'palabra'; })) di('palabra', x.e, 'Esta fuente no lo da por seguro: usa palabras como «presunto» o «habría». Cuida que se note cuando lo cuentes.'); });
    // Cifras que la persona escribió y no están en sus fichas. Los números chicos y los lapsos («13 meses») son cuentas suyas.
    var fuente = h.map(function (x) { return x.e.cita + ' ' + x.e.que + ' ' + x.e.ini.replace(/-/g, ' '); }).join(' ').replace(/(\d)\.(?=\d{3})/g, '$1');
    (veo.replace(/(\d)\.(?=\d{3})/g, '$1').match(/\d+(,\d+)?(?!\d)(?!\s*(día|mes|año|semana|ficha))/g) || []).filter(function (n) { return n.length > 1 && fuente.indexOf(n) < 0; }).slice(0, 1).forEach(function (n) { di('cifra', null, 'Este número no aparece en ninguna de tus fichas. ¿De dónde salió?', n); });
    // Para quién
    var gente = H.publico === 'familia' || H.publico === 'vecinos' || H.publico === 'redes', sig = (veo.match(/\b(SMA|DGA|CNE|SEC|SEA|CGR|UTA|UTM|RCA|INDH|SISS|MMA|MOP|FNE|CMF|PIB|IPC)\b/) || [])[0];
    if (gente && sig) di('publico', null, 'Quien te escuche puede no saber qué significa esta sigla. Dilo con palabras.', sig);
    if (h.length > 6 && gente) di('publico', null, 'Son muchas fichas para contarlo en una conversación. ¿Cuáles tres no pueden faltar?');
    if (h.length === 2) di('publico', null, 'Con dos fichas tienes una coincidencia. Una tercera puede convertirla en una historia: ¿qué pasó entre medio?');
    var f = h.map(function (x) { return x.e; }).filter(function (e) { return firme(e, doc); }).sort(function (a, b) { return a.ini.localeCompare(b.ini); }), p = f[0], q = f[f.length - 1];
    if (p && q && dias(p.fin || p.ini, q.ini) > 60 && !/\d+ (mes|año)|un año|(19|20)\d\d/.test(veo)) di('tiempo', null, 'No lo mencionaste y puede ser lo más importante. Entre tu primera y tu última ficha pasaron:', lapso(p.ini, q.ini, p.anio || p.mes || q.mes || q.anio));
    var orden = ['fecha', 'lados', 'logica', 'palabra', 'cifra', 'tiempo', 'publico'], n = {};
    return out.filter(function (x) { n[x.tipo] = (n[x.tipo] || 0) + 1; return n[x.tipo] <= 2; }).sort(function (a, b) { return orden.indexOf(a.tipo) - orden.indexOf(b.tipo); }).slice(0, 6);
  }
  function firme(e, doc) { return !e.publicada || doc(e).confirmada; }
  var api = { investigar: investigar, revisar: revisar, lapso: lapso, GRUPOS: GRUPOS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.ClioPeriodista = api;
})(typeof window !== 'undefined' ? window : this);

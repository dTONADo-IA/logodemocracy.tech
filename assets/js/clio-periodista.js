/* =========================================================
   Clío · El motor de la mesa
   investigar(o)   arma la mesa por turnos: el código busca, comprueba y copia; la IA entiende la pregunta y elige entre lo encontrado.
                     1 buscar la prensa   2 entender (IA)   3 registros y búsquedas propias del puzzle y del tema   4 elegir (IA)   5 armar
                   Quedan de 7 a 9 piezas, repartidas en las preguntas del puzzle. Lo demás no se pierde: va a la bandeja.
                   Hay piezas RESERVADAS por regla, que la IA no puede sacar: el comienzo, las reuniones de lobby cercanas al hecho (también
                   si su materia no lo menciona), las sanciones firmes y, en «Sigue el dinero», los pagos. Que algo NO mencione el problema
                   puede ser lo más interesante, y la IA lo descartaría por «no pertinente».
     .mas(hacia)   más noticias: 'atras', 'adelante' o un mes ('2025-09'). Aquí cada investigación toma su propio sello.
     .pedido(t)    lo que la persona pide con sus palabras
   revisar(E, H)   cuando la persona ya armó su puzzle, el código revisa lo que se puede comprobar sin IA: fechas, lados, palabras y cifras.
   sello(E, R)     cuántas noticias revisó, de cuántos medios, de qué fechas y cuántas usó
   No usa la página: lo ocupan la pantalla (clio-fichas.js), las pruebas y el examen del instalador.
   La IA y las búsquedas están en el servidor (services/clio/periodista.js). Si algo falla se sigue con lo demás y se dice.
   ========================================================= */
(function (g) {
  'use strict';
  var nodo = typeof module !== 'undefined' && module.exports, Mesa = nodo ? require('./clio-mesa.js') : g.ClioMesa, Puzzles = nodo ? require('./clio-puzzles.js') : g.ClioPuzzles, Temas = nodo ? require('./clio-temas.js') : g.ClioTemas;
  var MINIMO = 7, MAXIMO = 9, POR_GRUPO = 3, AMPLIACIONES = 12, TANDA = 5;
  var dia = function (f) { return Date.parse(f + 'T12:00:00Z'); }, dias = function (a, b) { return Math.round((dia(b) - dia(a)) / 864e5); }, masDias = function (f, n) { return new Date(dia(f) + n * 864e5).toISOString().slice(0, 10); };
  // «casi 14 meses», «más de 3 años»: sin prometer más precisión que la que dan las fechas.
  function lapso(a, b, aprox) {
    var d = Math.abs(dias(a, b)), u = d < 60 ? [d, 'día', 'días'] : d < 720 ? [d / 30.44, 'mes', 'meses'] : [d / 365.25, 'año', 'años'], n = Math.floor(u[0]), r = u[0] - n, pre = '';
    if (d >= 60) { if (r > .85) { n++; pre = 'casi '; } else if (r > .1) pre = 'más de '; } if (aprox) { n = Math.max(1, Math.round(u[0])); pre = 'cerca de '; }
    return pre + n + ' ' + (n === 1 ? u[1] : u[2]);
  }
  function corto(p, ms) { return new Promise(function (ok, no) { var t = setTimeout(function () { ok(null); }, ms); p.then(function (x) { clearTimeout(t); ok(x); }, function (e) { clearTimeout(t); no(e); }); }); }

  // o: { api, pregunta, caso: { nombre, empresas }, puzzle, ley, ficha, hoy(n), aviso(E), sigue(), sanciones, previo }
  function gruposDe(E) { return Puzzles.tipo(E.puzzle).grupos.map(function (x) { return x[0]; }); }
  function investigar(o) {
    var T = Puzzles.tipo(o.puzzle), GRUPOS = T.grupos.map(function (x) { return x[0]; }), F = o.ficha || {};
    var E = { puzzle: T.id, temas: [], sitios: {}, ley: o.ley || null, caso: o.puzzle === 'ley' && o.ley ? o.ley.titulo.replace(/[.\s]+$/, '').slice(0, 90) : o.caso && o.caso.nombre || '', empresas: o.puzzle === 'ley' ? [] : o.caso && o.caso.empresas || [], docs: [], eventos: [], grupos: {}, bandeja: [], claves: {}, pedidos: [], tramos: [], ampliaciones: 0, busquedas: 0, consultas: 0, vistas: 0, noPude: [], fin: false };
    GRUPOS.forEach(function (k) { E.grupos[k] = { estado: 'espera', fichas: [], mas: [] }; });
    if (o.previo) E = o.previo;   // al recargar se retoma lo encontrado, sin gastar de nuevo
    var corte = null, ids = E.eventos.reduce(function (n, e) { return Math.max(n, +e.id.slice(1)); }, 0);
    function sigue() { return !corte && (!o.sigue || o.sigue()); }
    function di() {
      Object.keys(E.sitios).forEach(function (k) { E.sitios[k] = 0; });
      E.eventos.forEach(function (e) { var d = doc(e); if (d.clase && d.clase !== 'prensa' && enMesa(e)) E.sitios[d.medio] = (E.sitios[d.medio] || 0) + 1; }); E.vistas = E.docs.length;
      if (o.aviso) o.aviso(E);
    }
    function ev(id) { return E.eventos.filter(function (e) { return e.id === id; })[0]; }
    function doc(e) { return E.docs[e.n] || {}; }
    function hay(k) { return GRUPOS.indexOf(k) >= 0 ? k : ''; }
    function enMesa(e) { return GRUPOS.some(function (k) { return E.grupos[k].fichas.indexOf(e.id) >= 0 || E.grupos[k].mas.indexOf(e.id) >= 0; }); }
    function deMesa() { return GRUPOS.reduce(function (l, k) { return l.concat(E.grupos[k].fichas); }, []); }

    /* ---------- pedir ---------- */
    function paso(p, extra) {
      if (!sigue()) return Promise.resolve(null); E.consultas++; var c = { paso: p, puzzle: T.id, pregunta: o.pregunta, caso: E.caso }; for (var k in extra) c[k] = extra[k];
      return o.api('/periodista/paso', { method: 'POST', body: c }).catch(function (e) { if (e && e.status === 429) E.sinCupo = true; E.ultimo = e; return null; });
    }
    function guardarDocs(l, de) {
      var ya = E.docs.map(function (d) { return d.url; }), nuevos = [], v = (l || []).map(function (d) {
        var k = ya.indexOf(d.url); if (k >= 0) return E.docs[k]; d.n = E.docs.length; d.de = de; ya.push(d.url); E.docs.push(d); nuevos.push(d); return d; });
      nuevos.todos = v; return nuevos;
    }
    function buscar(tipo, extra) {
      if (!sigue()) return Promise.resolve([]); E.busquedas++; var C = E.claves;
      var c = { tipo: tipo, puzzle: T.id, pregunta: o.pregunta, caso: E.caso, temas: E.temas, empresas: E.empresas, claves: { empresa: E.empresas[0] || '', faena: C.faena, lugar: C.lugar, organismo: C.organismo, materias: C.materias } }; if (!C.lugar && !C.organismo && !C.faena) delete c.claves; for (var k in extra) c[k] = extra[k];
      return corto(o.api('/periodista/buscar', { method: 'POST', body: c }), 45000).then(function (r) {
        if (!r) throw new Error('tarde'); (r.sitios || []).forEach(function (n) { if (!(n in E.sitios)) E.sitios[n] = 0; }); return guardarDocs(r.docs, tipo);
      }).catch(function (e) { E.noPude.push(tipo); if (e && e.status === 429) E.sinBusquedas = e.message; if (tipo !== 'pedido' && tipo !== 'estudio') E.sinLeer = true; E.ultimo = e; var v = []; v.todos = []; return v; });
    }
    function sumar(e) { if (E.eventos.length >= 380) return null; ids++; e.id = 'E' + ids; var d = doc(e); e.clase = d.clase; e.medio = d.medio; E.eventos.push(e); return e; }
    function plano(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
    function palabras(t) { return plano(t).match(/[a-z0-9]{5,}/g) || []; }
    // La parte señalada: la empresa o, si no hay, el organismo a cargo.
    function senalados() { return E.empresas.length ? E.empresas : E.claves.organismo ? [E.claves.organismo] : []; }

    /* ---------- de una página a una pieza: titular original, frase copiada y fecha. Sin IA ---------- */
    var FUERTE = /formul|cargos|mult|sancion|orden|dicta|parali|inspec|fiscaliz|investig|indaga|clausur|revoc|suspend|decret|adjudic|auditor/i, HABLA = /respond|responde|acata|asegur|disculp|aclar|reconoc|lament|afirm|nieg|neg[óo]|descart|defiend|desmient|explic|justific|se[ñn]al|sostien|atribuy|:|"|“|«/i;
    var MUESTRA = /informe|detect|midi|medici|muestr|denunci|advirt|alert|inspecci|fiscaliz/i, CASTIGO = /cargos|mult[aó]|sancion|clausur|conden/i;
    function pieza(d) {
      var t = d.titulo || '', s = senalados()[0] || '', i = inicio(), aut = d.clase === 'oficial' || /superintend|contralor|fiscal|ministeri|tribunal|corte|gobierno|municip|\b(SMA|DGA|CNE|SEC|CMF|FNE)\b/i.test(t);
      var p = s ? plano(t).indexOf(plano(s)) : -1, f = t.search(FUERTE), habla = p >= 0 && p < 45 && HABLA.test(t) && (f < 0 || p < f);
      var tipo = /estudio|ong/.test(d.clase) ? 'estudio' : habla ? 'version' : i && dias(d.fecha, i.ini) >= 30 && MUESTRA.test(t) && !CASTIGO.test(t) ? 'aviso' : aut && f >= 0 ? 'accion' : 'hecho';
      return sumar({ n: d.n, que: t, cita: d.frase || t, titular: !d.frase, visto: true, quien: tipo === 'version' ? s : '', tipo: tipo, etapa: d.etapa || '', ini: d.fecha, fin: d.anio ? d.fecha.slice(0, 4) + '-12-31' : d.fecha, publicada: !d.anio, anio: !!d.anio, dice: d.clase === 'prensa' && /no un estudio/.test(d.porque || '') ? d.porque : '' });
    }
    function piezas(l) { return l.filter(function (d) { return d.titulo && d.titulo.length > 20 && !/https?:|\.pdf/i.test(d.titulo) && !E.eventos.some(function (e) { return e.n === d.n && e.tipo !== 'inicio'; }); }).map(pieza).filter(Boolean); }

    /* ---------- dónde va y cuánto pesa ---------- */
    // Cuándo empezó: la frase que copió la IA y comprobó el servidor. Si no hay, la primera noticia reciente, y se dice que es eso.
    function inicio() {
      var i = E.claves.inicio; if (i) return i;
      var f = E.docs.filter(function (d) { return d.de === 'prensa' && d.clase === 'prensa' && d.confirmada && !d.anio && dias(d.fecha, o.hoy(0)) < 150; }).map(function (d) { return d.fecha; }).sort()[0]; return f ? { ini: f, fin: f, aprox: true } : null;
    }
    function pesa(e) {
      var d = doc(e), pal = palabras(o.pregunta + ' ' + E.caso + ' ' + (E.claves.lugar || '')), t = plano(e.que + ' ' + e.cita), n = pal.filter(function (w, i) { return pal.indexOf(w) === i && t.indexOf(w.slice(0, 7)) >= 0; }).length;
      return n * .7 + (d.clase === 'oficial' || d.clase === 'registro' ? 1.5 : /estudio|ong/.test(d.clase) ? 1 : 0) + (d.confirmada ? .6 : 0) + (FUERTE.test(e.que) ? .8 : 0) + (e.tipo === 'version' ? 1 : 0) + (d.nombra ? .5 : 0) - (/se re[uú]ne con|particip[óo] en|visit[óo]|homenaje|invita a/i.test(e.que) ? 3 : 0) - (d.orden || 0) / 12;
    }
    function porPeso(a, b) { return pesa(b) - pesa(a); }
    // Si queda en una pregunta que no es, la persona lo ve y la usa igual: nada depende de este orden.
    function grupoDe(e) {
      if (e.grupo && hay(e.grupo)) return e.grupo; var d = doc(e), i = inicio(), c = i ? i.ini : o.hoy(45), antes = dias(e.fin || e.ini, c) >= 30, t = e.que + ' ' + e.cita;
      if (e.tipo === 'estudio') return 'estudio'; if (e.tipo === 'version') return hay('responde') || hay('lados') || GRUPOS[0];
      if (hay('aviso') && antes && (e.tipo === 'aviso' || d.de === 'antes' && !CASTIGO.test(e.que))) return 'aviso';
      if (T.id === 'dinero') return /decret|resoluci[oó]n|licitaci[oó]n|trato directo|convenio|adjudic|aprob[oó]|decidi|contralor|auditor/i.test(t) && !/recib/i.test(e.que) ? 'decide' : /recib|proveedor|contrat|transfer|pag[oóa]|ganan|utilidad/i.test(t) && /\$|millon|mil |UF|%/i.test(t) ? 'recibe' : 'paso';
      if (T.id === 'control') return e.tipo === 'accion' || d.clase === 'oficial' ? 'control' : 'paso';
      return hay(T.va[d.de]) || hay('paso') || hay('lados') || GRUPOS[0];
    }
    // La misma noticia en cinco medios es una sola pieza.
    function repetida(e, l) { return l.some(function (y) { return y !== e && !(e.clase === 'registro' && y.clase === 'registro') && Math.abs(dias(y.ini, e.ini)) < 6 && Mesa.igual(y.que || y.cita, e.que || e.cita); }); }
    // Una noticia vieja solo sirve si es un aviso, una sanción o un estudio. En una ley, si habla de esa ley.
    function sirve(e) { var d = doc(e); return T.id === 'ley' ? d.clase === 'registro' || tratan(e) : !(dias(e.ini, o.hoy(0)) > 1100 && d.clase === 'prensa' && !(e.tipo === 'aviso' || CASTIGO.test(e.que))); }
    // Las piezas reservadas entran por regla, apenas llegan.
    function reservar(l, tope) {
      l.filter(Boolean).forEach(function (e, i) { e.reservada = true; var G = E.grupos[grupoDe(e)]; if (enMesa(e)) return; if (i < (tope === undefined ? 9 : tope) && deMesa().length < MAXIMO) { G.fichas.push(e.id); if (G.estado === 'espera') G.estado = 'va'; } else G.mas.push(e.id); }); di();
    }
    function ordena() { GRUPOS.forEach(function (k) { E.grupos[k].fichas.sort(function (a, b) { return ev(a).ini.localeCompare(ev(b).ini); }); }); }

    /* ---------- registros que no gastan IA (o casi) ---------- */
    function miles(n) { var p = String(n).split('.'); return p[0].replace(/\B(?=(\d{3})+$)/g, '.') + (p[1] ? ',' + p[1] : ''); }
    function sanciones() {
      if (!E.empresas.length || o.sanciones === false) return Promise.resolve();
      return o.api('/periodista/registros', { method: 'POST', body: { empresas: E.empresas, faena: E.claves.faena || '' } }).then(function (r) {
        (r.sanciones || []).slice(0, 1).forEach(function (s) {
          var n = E.docs.push({ titulo: s.unidad, url: s.url, medio: 'Registro de sanciones ambientales', clase: 'registro', porque: 'Guarda las sanciones ambientales que quedaron firmes. Dice si hubo problemas antes.', fecha: s.fecha, confirmada: true, orden: 0 }) - 1; E.docs[n].n = n;
          sumar({ n: n, cita: s.hecho, que: s.empresa + (s.cuantas > 1 ? ' ya tenía ' + s.cuantas + ' sanciones ambientales firmes' : ' ya tenía una sanción ambiental firme') + (s.multa_uta ? (s.cuantas > 1 ? ' por ' : ' de ') + miles(s.multa_uta) + ' UTA' : '') + (s.misma ? ', en la misma faena' : ''), visto: true, sancion: true, grupo: hay('control') || hay('decide') || GRUPOS[0], reservada: true, quien: 'Superintendencia del Medio Ambiente', tipo: 'accion', ini: s.fecha, fin: s.fecha });
        });
      }, function () { E.noPude.push('sanciones'); });
    }
    // Las reuniones no se filtran por «si tratan del tema»: una reunión cercana cuya acta no lo menciona es justo la que hay que mirar.
    function menciona(t) { var x = String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return palabras([E.caso, E.claves.lugar, E.claves.faena, (E.claves.materias || []).join(' ')].join(' ')).filter(function (w) { return !/^(contaminacion|crisis|chile|minera|empresa|emergencia|ambiental)$/.test(w); }).some(function (w) { return x.indexOf(w) >= 0; }); }
    function cuantos(i, b) { var d = dias(i.ini, b), que = i.aprox ? ['en que salió la primera noticia que encontré', 'de la primera noticia que encontré', 'de la primera noticia que encontré'] : ['en que empezó el problema', 'de que empezó el problema', 'de que empezara el problema']; return d === 0 ? 'el mismo día ' + que[0] : Math.abs(d) + (Math.abs(d) === 1 ? ' día ' : ' días ') + (d > 0 ? 'después ' + que[1] : 'antes ' + que[2]); }
    // El registro escribe todo en mayúsculas, y a veces una dirección web donde va el nombre de la organización.
    function bonito(t) { t = String(t || '').trim().replace(/(^|\s)S\.? A\.?$/i, '$1S.A.').replace(/ SOCIEDAD ANONIMA$/i, ' S.A.'); return /[a-záéíóúñ]{2}/.test(t) ? t : t.toLowerCase().replace(/[^\s\-()]+/g, function (w, i) { return i && /^(de|del|la|las|los|el|y|e|en|para)$/.test(w) ? w : /\./.test(w) || /^(spa|sa|ltda|cchc|sma|dga)$/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1); }); }
    function autoridad(t) { var x = String(t || '').split(':').map(function (y) { return y.trim(); }); if (x.length < 3) return persona(t); return x[0] + ' (' + (/^ministr/i.test(x[1]) ? 'ministra o ministro, ' : '') + bonito(x.slice(2).join(':')) + ')'; }
    function partes(t) { return String(t || '').split(/\s[-|]\s|;/).map(function (x) { return x.trim(); }).filter(function (x) { return x && !/https?:|www\.|\.cl\//i.test(x); }); }
    function quienes(z) { var l = partes(z.representados), org = l.length; if (!org) l = partes(z.asistentes); if (!l.length) return ['Una organización', false]; l = l.map(bonito).filter(function (x, i, y) { return y.indexOf(x) === i; }); return [l.slice(0, 2).join(' y ').slice(0, 120), l.length > 1]; }
    function persona(t) { return String(t || '').split(/\s[-|]\s|;/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 2).join(', ').slice(0, 110); }
    function docLobby(r, titulo) { var n = E.docs.push({ titulo: titulo, url: 'https://www.infolobby.cl/Ficha/Audiencia/' + r.id, medio: 'Registro de lobby', clase: 'registro', porque: 'Las autoridades deben anotar con quién se reúnen y de qué hablan. Reunirse es legal.', fecha: r.fecha, confirmada: true, abierta: true, orden: 0 }) - 1; E.docs[n].n = n; return n; }
    // Regla fija: si la parte señalada se reunió con una autoridad cerca del comienzo, la reunión va a la mesa. No la elige la IA.
    function lobby() {
      if (T.directas.indexOf('lobby') < 0 || T.id === 'ley') return Promise.resolve(); if (!('Registro de lobby' in E.sitios)) E.sitios['Registro de lobby'] = 0;
      return Promise.all(E.empresas.slice(0, 2).map(function (nom) {
        var i = inicio(), centro = i && !i.aprox && dias(i.ini, o.hoy(0)) > 170 ? i.ini : o.hoy(180);
        return corto(o.api('/lobby/empresa?nombre=' + encodeURIComponent(nom) + '&fecha=' + centro + '&dias=180'), 30000).catch(function () { return null; }).then(function (x) {
          if (!x) { E.noPude.push('lobby'); return []; } var l = (x.reuniones || []).filter(function (y) { return y.fecha <= o.hoy(0); }), out = [];
          function lejos(y) { return Math.abs(dias(i.ini, y.fecha)) + (dias(i.ini, y.fecha) < 0 ? 4 : 0); }   // a igual distancia, primero la posterior
          var cerca = i ? l.filter(function (y) { return Math.abs(dias(i.ini, y.fecha)) <= 21; }).sort(function (a, b) { return lejos(a) - lejos(b); }).slice(0, 3) : l.filter(function (y) { return menciona(y.materia); }).slice(-3);
          cerca.forEach(function (y) {
            var m = y.materia && menciona(y.materia);
            out.push(sumar({ n: docLobby(y, 'Reunión de ' + nom), grupo: hay('reuniones') || hay('raro') || 'control', visto: true, cita: y.materia || 'Sin motivo escrito en el registro', que: nom + ' se reunió con ' + autoridad(y.con) + (i ? ', ' + cuantos(i, y.fecha) : ''), quien: '', tipo: 'hecho', reunion: true, silencio: !m && !!i && dias(i.ini, y.fecha) >= 0, quienes: y.quienes || '', ini: y.fecha, fin: y.fecha }));
          });
          // El registro abierto llega con semanas de retraso: si no trae nada posterior al comienzo, se dice.
          if (i && dias(i.ini, o.hoy(0)) < 90 && !l.some(function (y) { return dias(i.ini, y.fecha) > 0; })) E.lobbyAtrasado = true;
          var resto = l.filter(function (y) { return cerca.indexOf(y) < 0; }), u = resto[resto.length - 1];
          if (u) out.resto = sumar({ n: docLobby(u, 'Reuniones de ' + nom), grupo: hay('reuniones') || hay('raro') || hay('control') || 'paso', visto: true, cita: u.materia || 'Sin motivo escrito en el registro', que: nom + ' registra ' + (l.length >= 200 ? 'más de 200' : l.length) + (l.length === 1 ? ' reunión' : ' reuniones') + ' de lobby en un año', quien: '', tipo: 'hecho', lobby: resto.slice(-8).reverse(), ini: u.fecha, fin: u.fecha });
          return out;
        });
      })).then(function (l) { var a = [].concat.apply([], l).filter(Boolean), r = l.map(function (x) { return x.resto; }).filter(Boolean); reservar(a, 2); r.forEach(function (e) { E.grupos[grupoDe(e)].mas.push(e.id); }); if (E.lobbyAtrasado) return enPrensa(); });
    }
    // El registro llega con semanas de atraso. Si la prensa ya contó una reunión entre la parte señalada y una autoridad, entra por la misma regla fija.
    var REUNE = /reuni[oó]|reunir|reuni[oó]n|audiencia de lobby|cita con/i, AUTORIDAD = /ministr|subsecretari|seremi|superintendent|alcald|gobernador|diputad|senador|president[ea] (de la rep|kast|boric)/i;
    function enPrensa() {
      return buscar('cerca').then(function (l) {
        var out = (l.todos || l).map(function (d) {
          var f = [d.titulo].concat(String(d.texto || '').replace(/([.!?])\s+(?=[A-ZÁÉÍÓÚÑ«"“])/g, '$1\n').split('\n')).filter(function (t) { return t && t.length < 420 && REUNE.test(t) && AUTORIDAD.test(t) && E.empresas.some(function (n) { return plano(t).indexOf(plano(n)) >= 0; }); })[0]; if (!f) return null;
          var e = E.eventos.filter(function (y) { return y.n === d.n && y.tipo !== 'inicio'; })[0] || pieza(d); if (!e || enMesa(e)) return null;
          e.grupo = hay('reuniones') || hay('raro') || GRUPOS[0]; e.tipo = 'hecho'; e.contada = true; e.titular = f === d.titulo; e.cita = f; e.dice = 'Lo cuenta la prensa. El registro oficial de lobby todavía no trae esos días.'; return e;
        }).filter(Boolean).sort(function (x, y) { return (REUNE.test(y.que) ? 1 : 0) - (REUNE.test(x.que) ? 1 : 0) || x.ini.localeCompare(y.ini); });
        reservar(out.slice(0, 1)); di();
      });
    }
    /* ---------- la plata del Estado, sin buscador ---------- */
    function plata(n) { return '$' + (n >= 1e7 ? miles(Math.round(n / 1e6)) + ' millones' : n >= 1e6 ? miles(Math.round(n / 1e5) / 10) + ' millones' : miles(Math.round(n))); }
    function finDe(y, m) { return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); }
    var POR_PLATA = 'La Dirección de Presupuestos publica cada pago que registra el gobierno central: quién paga, a quién y por qué. Recibir plata del Estado es legal.';
    function pagos() {
      if (T.directas.indexOf('pagos') < 0) return Promise.resolve(); E.sitios['Presupuesto Abierto'] = E.sitios['Presupuesto Abierto'] || 0;
      var org = E.claves.organismo && !/contralor|superint|fiscal|sernac|tribunal/i.test(E.claves.organismo) ? E.claves.organismo : ''; if (!E.empresas.length && !org) return Promise.resolve();
      return corto(o.api('/periodista/dinero', { method: 'POST', body: { empresas: E.empresas.slice(0, 2), organismo: org, otros: E.claves.otros || [] } }), 58000).then(function (x) {
        if (!x) throw new Error('tarde'); var out = [];
        function pago(p) { var n = E.docs.push({ titulo: p.que, url: p.url || x.url, medio: p.medio || 'Presupuesto Abierto', clase: 'registro', porque: p.porque || POR_PLATA, fecha: p.f, confirmada: true, abierta: true, orden: 0 }) - 1; E.docs[n].n = n; var e = sumar({ n: n, grupo: p.g, visto: true, que: p.que, cita: p.cita, dice: p.dice || '', pagos: p.pagos, quien: '', tipo: p.tipo || 'hecho', ini: p.f, fin: p.f }); if (e) out.push(e); }
        (x.empresas || []).forEach(function (h) {
          var nom = bonito(h.nombre), mes = h.hasta ? x.meses[h.hasta - 1] : '', f = h.hasta ? finDe(h.anio, h.hasta) : x.copiado, hasta = mes && h.hasta < 12 ? ', hasta ' + mes : '', b = h.antes[0], a = h.antes[1];
          pago({ g: 'recibe', f: f, que: 'El Estado registra ' + plata(h.total) + ' a favor de ' + nom + ' en ' + h.anio + hasta, cita: 'RUT ' + h.rut + (h.organismos.length ? '. Paga sobre todo: ' + h.organismos.slice(0, 3).map(function (y) { return bonito(y.nombre) + ' (' + plata(y.total) + ')'; }).join(', ') : ''), dice: h.relacionada ? 'Relacioné «' + h.buscada + '» con este nombre del registro. Comprueba el RUT antes de usarla.' : 'Comprueba el RUT: puede haber empresas con nombres parecidos.', pagos: h.organismos.map(function (y) { return [bonito(y.nombre), plata(y.total)]; }) });
          // Un año a medias solo se compara si ya superó al anterior completo.
          if (b && a && a.total > 0 && b.total > 0) {
            var de = h.total > b.total ? [a, { anio: h.anio, total: h.total, m: hasta }] : [a, b], cambio = de[1].total / de[0].total;
            if (cambio > 1.15 || cambio < .87) pago({ g: 'paso', f: de[1].anio === h.anio ? f : de[1].anio + '-12-31', que: 'Lo que el Estado registra para ' + nom + ' pasó de ' + plata(de[0].total) + ' en ' + de[0].anio + ' a ' + plata(de[1].total) + ' en ' + de[1].anio + (de[1].m || ''), cita: [a, b].map(function (y) { return y.anio + ': ' + plata(y.total); }).concat(h.anio + hasta + ': ' + plata(h.total)).join('. '), dice: 'Son montos de cada año, sin descontar el alza de los precios.' });
          }
          var m = h.mayores[0]; if (!m) return; var oc = m.compra || {};
          pago({ g: 'recibe', f: m.fecha, que: 'El pago más grande del año a ' + nom + ': ' + plata(m.monto) + ', de ' + bonito(m.organismo), cita: 'Por: ' + bonito(m.por) + (oc.codigo ? '. Orden de compra ' + oc.codigo + (oc.modo ? ' (' + oc.modo + ')' : '') : ''), url: oc.orden || oc.url, pagos: h.mayores.map(function (y) { return [y.fecha.split('-').reverse().join('-') + ' · ' + bonito(y.organismo) + ' · ' + bonito(y.por), plata(y.monto)]; }) });
          if (oc.licitacion) pago({ g: 'decide', f: m.fecha, medio: 'Mercado Público', url: oc.url, porque: 'Publica qué compra el Estado, a quién y a qué precio.', que: 'Ese contrato salió de una licitación' + (oc.ofertas === 1 ? ' a la que se presentó una sola empresa' : oc.ofertas ? ' a la que se presentaron ' + oc.ofertas + ' empresas' : ''), cita: (oc.nombre || oc.objeto || 'Licitación') + ' (' + oc.licitacion + ')', dice: oc.ofertas === 1 ? 'Que se presente una sola empresa es legal. Vale la pena preguntarse por qué.' : '' });
        });
        var g = x.organismo; if (g) pago({ g: 'recibe', f: g.hasta ? finDe(g.anio, g.hasta) : x.copiado, url: g.url, que: 'Quienes más recibieron de ' + bonito(g.nombre) + ' en ' + g.anio + (g.hasta && g.hasta < 12 ? ', hasta ' + x.meses[g.hasta - 1] : '') + ': ' + g.proveedores.slice(0, 3).map(function (y) { return bonito(y.nombre) + ' (' + plata(y.total) + ')'; }).join(', '), cita: 'Todo lo que gastó: ' + plata(g.total), pagos: g.proveedores.map(function (y) { return [bonito(y.nombre), plata(y.total)]; }) });
        if ((x.sin || []).length && !(x.empresas || []).length) E.sinPagos = x.sin.join(', ');
        reservar(out, 4);
      }).catch(function (e) { E.noPude.push('pagos'); });
    }
    /* ---------- cifras propias del tema ---------- */
    function datos() {
      var l = E.temas.reduce(function (a, t) { return a.concat((Temas.tema(t) || {}).datos || []); }, []).filter(function (x) { return x !== 'sanciones'; }); if (!l.length || T.id === 'ley') return Promise.resolve();
      return corto(o.api('/periodista/datos', { method: 'POST', body: { datos: l, lugar: E.claves.lugar || '' } }), 20000).then(function (r) {
        if (!r) throw new Error('tarde'); if ((r.fallas || []).length) E.noPude.push('datos');
        reservar((r.datos || []).map(function (x) { var n = E.docs.push({ titulo: x.que, url: x.url, medio: x.medio, clase: 'registro', porque: x.porque, fecha: x.fecha, confirmada: true, abierta: true, orden: 0 }) - 1; E.docs[n].n = n; return sumar({ n: n, grupo: 'paso', visto: true, que: x.que, cita: x.cita, dice: x.dice, quien: '', tipo: 'hecho', ini: x.fecha, fin: x.fecha }); }), 1);
      }).catch(function () { E.noPude.push('datos'); });
    }
    /* ---------- el Congreso, sin buscador ---------- */
    // De qué trata la ley, en pocas palabras propias. «Glaciares» a secas también trae paseos en barco: tiene que hablarse de una ley.
    function temaLey() { return palabras((E.ley && E.ley.titulo || '') + ' ' + (E.materias || []).join(' ')).filter(function (w, n, z) { return z.indexOf(w) === n && !/^(sobre|modifica|modificar|establece|proyecto|codigo|diversos|cuerpos|legales|materia|materias|normas|proteccion|protege|proteger|regula|nacional|chile|publico|publica|publicos|sistema|derecho|derechos|reforma|constitucional|crea|elimina|requisito|estar|general|nuevo|nueva|objeto|efecto|determinar|casos|indica)$/.test(w); }).slice(0, 4); }
    function delProyecto(t) { t = plano(t); return t.indexOf(E.ley.boletin) >= 0 || temaLey().some(function (w) { w = w.slice(0, 9); return new RegExp('(^|[^a-z])(ley|leyes|boletin|mocion|tramitacion|senado|camara de diputad[a-z]*)([^a-z]).{0,70}' + w + '|' + w + '.{0,50}[^a-z](ley|boletin|mocion|tramitacion|senado|camara de diputad[a-z]*)([^a-z]|$)').test(t); }); }
    function tratan(e) { var d = doc(e); if (!E.ley) return true; if (/estudio|ong/.test(d.clase)) return temaLey().some(function (w) { return plano(d.titulo).indexOf(w.slice(0, 8)) >= 0; }); return delProyecto(e.cita) || delProyecto(d.titulo); }
    // Los trámites, en palabras de todos los días.
    var DICE = [[/ingreso/i, 'Alguien presentó el proyecto.'], [/segundo informe/i, 'Una comisión lo revisó otra vez, con los cambios propuestos.'], [/comisi[oó]n mixta/i, 'La Cámara y el Senado no se pusieron de acuerdo y buscaron un texto común.'], [/informe/i, 'Un grupo de parlamentarios lo estudió y entregó su informe.'], [/urgencia/i, 'El Presidente pidió apurarlo.'], [/discusi[oó]n (general|[uú]nica)/i, 'Se debatió la idea completa del proyecto.'], [/discusi[oó]n particular/i, 'Se revisó artículo por artículo.'],
      [/promulgaci/i, 'El Presidente lo firmó como ley.'], [/publicaci/i, 'Se publicó: desde ahí es ley.'], [/veto|observaciones/i, 'El Presidente propuso cambios de última hora.'], [/oficio/i, 'Una cámara avisó lo que decidió.'], [/tribunal constitucional/i, 'Se revisó si respeta la Constitución.']];
    function congreso() {
      E.sitios['Cámara de Diputadas y Diputados'] = 0; E.sitios['Biblioteca del Congreso'] = 0; E.sitios['Registro de lobby'] = 0;
      function pieza(f, medio, url, grupo, que, cita, porque) { var n = E.docs.push({ titulo: que, url: url, medio: medio, clase: 'registro', porque: porque, fecha: f, confirmada: true, abierta: true, orden: 0 }) - 1; E.docs[n].n = n; return sumar({ n: n, grupo: grupo, visto: true, que: que, cita: cita || que, quien: '', tipo: 'hecho', ini: f, fin: f }); }
      return corto(o.api('/expediente/' + encodeURIComponent(E.ley.boletin)), 45000).then(function (x) {
        if (!x || !x.hitos) throw new Error('El Congreso no respondió.'); E.materias = x.ficha && x.ficha.materias || []; var origenC = /senado/i.test(x.ficha && x.ficha.camara_origen || '') ? 'Senado' : /c[aá]mara|diputad/i.test(x.ficha && x.ficha.camara_origen || '') ? 'Cámara' : '';
        // La etapa manda: en el primer trámite el proyecto está en la cámara donde nació, aunque la ficha de la sesión diga otra cosa.
        x.hitos.forEach(function (t) { if (!origenC) return; if (/primer tr[aá]mite/i.test(t.etapa || '')) t.camara = origenC; else if (/segundo tr[aá]mite/i.test(t.etapa || '')) t.camara = origenC === 'Senado' ? 'Cámara' : 'Senado'; });
        var u0 = x.hitos[x.hitos.length - 1]; if (u0) { E.ultimoPaso = u0.fecha; E.esLey = !!(x.ficha && x.ficha.ley) || /publicaci[oó]n de la ley/i.test(u0.titulo); }
        var h = x.hitos, P1 = 'Registra cada paso del proyecto en el Congreso.', l = [];
        function mete(t) { if (t && l.indexOf(t) < 0) l.push(t); }
        // Los bordes: cuándo entró y en qué terminó. Entre medio: la detención más larga, las urgencias y los rechazos.
        mete(h[0]); mete(h[h.length - 1]); var hueco = 0, k = 0; for (var i = 1; i < h.length; i++) { var d = dias(h[i - 1].fecha, h[i].fecha); if (d > hueco) { hueco = d; k = i; } }
        if (hueco > 90) { mete(h[k - 1]); mete(h[k]); } var urg = h.filter(function (t) { return /urgencia/i.test(t.titulo); }); mete(urg[0]); mete(urg[urg.length - 1]); h.filter(function (t) { return /rechaz|veto|comisi[oó]n mixta|tribunal constitucional/i.test(t.titulo); }).slice(0, 2).forEach(mete);
        l.sort(function (a, b) { return a.fecha.localeCompare(b.fecha); });
        var out = l.map(function (t) { var m = /^C[áa]mara/.test(t.origen) ? 'Cámara de Diputadas y Diputados' : /BCN/.test(t.origen) ? 'Biblioteca del Congreso' : 'Senado'; return pieza(t.fecha, m, t.fuente && t.fuente.humano || 'https://www.camara.cl', 'camino', t.titulo + (t.camara && !new RegExp(t.camara, 'i').test(t.titulo) ? ' (' + t.camara + ')' : ''), t.titulo, P1); }).filter(Boolean);
        out.forEach(function (e, n) { var d = DICE.filter(function (x) { return x[0].test(e.cita); })[0]; e.dice = d ? d[1] : ''; if (hueco > 90 && l[n] === h[k]) e.pausa = lapso(h[k - 1].fecha, h[k].fecha); });
        // Los que cuentan la historia: la pausa más larga, el comienzo y lo último. Los demás quedan en «Ver más».
        var pri = out.filter(function (e) { return e.pausa; }).concat(out[0], out[out.length - 1], out).filter(function (e, n, z) { return e && z.indexOf(e) === n; }); reservar(pri, 3);
        return corto(o.api('/votaciones-senado/' + encodeURIComponent(E.ley.boletin)), 45000).catch(function () { E.noPude.push('senado'); return null; }).then(function (sen) {
        var v = (x.votaciones || []).concat((sen && sen.votaciones || []).map(function (y) { y.fuente = { humano: sen.url }; return y; })), pct = function (y) { return y.pct_favor === null ? 100 : y.pct_favor; }, elegidas = v.filter(function (y) { return /rechaz/i.test(y.resultado || ''); }).slice(0, 2).concat(v.slice().sort(function (a, b) { return Math.abs(pct(a) - 50) - Math.abs(pct(b) - 50); }).slice(0, 2)).filter(function (y, n, z) { return z.indexOf(y) === n; }).slice(0, 4);
        if (!elegidas.length) elegidas = v.slice(0, 3);
        elegidas.sort(function (a, b) { return a.fecha.localeCompare(b.fecha); }).forEach(function (y) { var w = pieza(y.fecha, y.camara === 'Senado' ? 'Senado' : 'Cámara de Diputadas y Diputados', y.fuente && y.fuente.humano || 'https://www.camara.cl', 'votos', (y.camara || 'La Cámara') + ': ' + y.si + ' a favor, ' + y.no + ' en contra' + (y.abst ? ' y ' + y.abst + (y.abst === 1 ? ' abstención' : ' abstenciones') : '') + (y.resultado ? ' (' + String(y.resultado).toLowerCase() + ')' : ''), String(y.tema || y.tipo || 'Votación del proyecto').slice(0, 260), 'Registra cómo se votó en la sala.'); if (!w) return; w.distintos = (y.nominal || []).filter(function (z) { return z.voto !== (y.si >= y.no ? 'Si' : 'No'); }).slice(0, 20).map(function (z) { return z.nombre + ' (' + (z.voto === 'Si' ? 'a favor' : z.voto === 'No' ? 'en contra' : z.voto.toLowerCase()) + ')'; }); if (y.sin_atribuir) w.sinNombre = y.sin_atribuir; out.push(w); });
        reservar(out.filter(function (e) { return e && e.grupo === 'votos'; }), 2);
        var P2 = temaLey();
        // El registro se pregunta por un año: el del final y, si el proyecto es largo, el de su primera votación o el de su mitad.
        var u = h[h.length - 1].fecha, centros = [u > o.hoy(170) ? o.hoy(170) : u], otro = v.length ? v.map(function (y) { return y.fecha; }).sort()[0] : h[Math.floor(h.length / 2)].fecha; if (Math.abs(dias(otro, centros[0])) > 360) centros.push(otro);
        return Promise.all(centros.map(function (f) { return corto(o.api('/lobby?temas=' + encodeURIComponent([E.ley.boletin].concat(P2).join(',')) + '&fecha=' + f + '&dias=180'), 25000).catch(function () { return null; }); })).then(function (ys) {
          if (ys.every(function (y) { return !y; })) E.noPude.push('lobby');
          var veces = {}, a = [].concat.apply([], ys.map(function (y) { return y && y.temas && y.temas.audiencias || []; })).filter(function (z, i, y) { return delProyecto(z.materia || '') && y.map(function (w) { return w.id; }).indexOf(z.id) === i; });
          function cercania(z) { return Math.min.apply(null, h.map(function (t) { return Math.abs(dias(z.fecha, t.fecha)); })); }
          a = a.sort(function (p, q) { return cercania(p) - cercania(q); }).filter(function (z) { var k = z.representados || z.id; veces[k] = (veces[k] || 0) + 1; return veces[k] <= 2; });
          return reservar(a.slice(0, 5).map(function (z) {
            var c = h.slice().sort(function (p, q) { return Math.abs(dias(z.fecha, p.fecha)) - Math.abs(dias(z.fecha, q.fecha)); })[0], d = dias(z.fecha, c.fecha);
            return sumar({ n: docLobby(z, 'Reunión de lobby'), grupo: 'reuniones', visto: true, reunion: true, quienes: z.asistentes || '', cita: z.materia || 'Sin motivo escrito en el registro', que: (function (q) { return q[0] + (q[1] ? ' se reunieron con ' : ' se reunió con '); })(quienes(z)) + autoridad(z.autoridad) + (Math.abs(d) < 31 ? ', ' + (d === 0 ? 'el mismo día de un trámite' : Math.abs(d) + (Math.abs(d) === 1 ? ' día ' : ' días ') + (d > 0 ? 'antes' : 'después') + ' de un trámite') : ''), quien: '', tipo: 'hecho', ini: z.fecha, fin: z.fecha });
          }).filter(Boolean), 2);
        }); });
      }).catch(function (e) { E.noPude.push('congreso'); E.ultimo = E.ultimo || e; });
    }

    /* ---------- el recorrido ---------- */
    if (o.previo) return { E: E, listo: Promise.resolve(E), pedido: pedido, mas: mas };
    var t0 = Date.now(), tema = o.pregunta + ' ' + E.caso;
    function entender(l) {
      var de = Mesa.elegir(l, tema, T.id === 'ley' ? 4 : 7).map(function (d) { return { titulo: d.titulo, texto: d.texto || d.frase || '', medio: d.medio, fecha: d.fecha, n: d.n }; });
      return paso('entender', { docs: de.map(function (d) { return { titulo: d.titulo, texto: d.texto, medio: d.medio, fecha: d.fecha }; }) }).then(function (r) {
        var x = r && r.ficha || {}; if (!r) E.sinEntender = true; if (x.inicio) { x.inicio.n = de[x.inicio.n] ? de[x.inicio.n].n : -1; if (x.inicio.n < 0) delete x.inicio; }
        // Lo que corrigió la persona manda sobre lo que entendió la IA.
        ['empresa', 'organismo', 'lugar'].forEach(function (k) { if (F[k] !== undefined) x[k] = F[k]; }); E.temas = F.temas && F.temas.length ? F.temas : x.temas && x.temas.length ? x.temas : Temas.reconocer(tema);
        if (!x.organismo && F.organismo === undefined) x.organismo = Temas.organismo(E.temas, tema); E.claves = x; if (T.id === 'ley') return;
        if (F.empresa !== undefined) E.empresas = F.empresa ? [F.empresa] : []; else if (x.empresa && !E.empresas.length) E.empresas = [x.empresa];
        if (x.inicio) reservar([sumar({ n: x.inicio.n, grupo: 'paso', visto: true, que: '', cita: x.inicio.cita, quien: '', tipo: 'inicio', ini: x.inicio.ini, fin: x.inicio.fin, mes: x.inicio.mes })]); else di();
      });
    }
    function candidatas() { var v = []; return E.eventos.filter(function (e) { return !enMesa(e) && doc(e).clase !== 'registro' && sirve(e); }).sort(porPeso).filter(function (e) { if (repetida(e, v) || repetida(e, deMesa().map(ev))) return false; v.push(e); return true; }); }
    function limpio(e) { var x = {}; ['id', 'n', 'cita', 'que', 'quien', 'tipo', 'ini', 'fin', 'anio', 'mes', 'publicada', 'clase', 'medio'].forEach(function (k) { if (e[k] !== undefined) x[k] = e[k]; }); return x; }
    function armar() {
      var l = candidatas(), libres = MAXIMO - deMesa().length; if (!l.length || libres < 1) return Promise.resolve();
      return paso('elegir', { candidatas: l.slice(0, 34).map(limpio), senalados: senalados(), tope: Math.max(3, libres), grupos: T.grupos.map(function (x) { return { id: x[0], pregunta: x[1] }; }) }).then(function (r) {
        var elige = r && r.piezas || []; if (!r) E.sinIA = true;
        function cabe(e, tope) { var G = E.grupos[grupoDe(e)]; return e && !enMesa(e) && deMesa().length < MAXIMO && G.fichas.length < (tope || POR_GRUPO); }
        function mete(e, tope) { if (!cabe(e, tope)) return false; E.grupos[grupoDe(e)].fichas.push(e.id); return true; }
        // Primero, lo que no puede faltar si existe: un documento oficial, la respuesta de la parte señalada y quien lo estudió.
        [function (e) { return doc(e).clase === 'oficial'; }, function (e) { return e.tipo === 'version'; }, function (e) { return e.tipo === 'estudio'; }].forEach(function (f) {
          var suya = elige.map(function (p) { return ev(p.id); }).filter(function (e) { return e && f(e); })[0] || l.filter(f)[0], p = suya && elige.filter(function (y) { return y.id === suya.id; })[0]; if (!suya) return; if (p && p.grupo && !(suya.tipo === 'version')) suya.grupo = p.grupo; mete(suya);
        });
        elige.forEach(function (p) { var e = ev(p.id); if (!e || enMesa(e)) return; if (p.grupo && !(p.grupo === 'aviso' && inicio() && dias(e.ini, inicio().ini) < 30)) e.grupo = p.grupo; mete(e); });
        // Ninguna pregunta queda vacía si hay una pieza para ella. Y si la IA eligió pocas o no respondió, el código completa hasta el mínimo.
        l.forEach(function (e) { if (!E.grupos[grupoDe(e)].fichas.length) mete(e); }); l.forEach(function (e) { if (deMesa().length < MINIMO) mete(e, 4); });
      });
    }
    // Lo que no quedó en la mesa sigue a mano: la persona decide si vale.
    function aBandeja() { var v = E.bandeja.map(ev).filter(Boolean); candidatas().forEach(function (e) { if (E.bandeja.indexOf(e.id) < 0 && !repetida(e, v)) { v.push(e); E.bandeja.push(e.id); } }); }
    function cierra() { GRUPOS.forEach(function (k) { var G = E.grupos[k]; if (!G.fichas.length && G.mas.length) G.fichas.push(G.mas.shift()); G.estado = G.fichas.length ? 'listo' : (T.id === 'ley' && /camino|votos|reuniones/.test(k) ? E.noPude.indexOf('congreso') >= 0 : E.sinLeer) ? 'falla' : 'nada'; }); }
    var primero = T.id === 'ley' && E.ley ? congreso() : Promise.resolve();
    var listo = Promise.all([buscar('prensa'), primero]).then(function (x) {
      var l = x[0]; return entender(l).then(function () {
        piezas(l); di(); if (!sigue()) return null; var i = inicio(), viejas = l.map(function (d) { return d.fecha; }).sort();
        return Promise.all(T.busca.map(function (b) { return buscar(b, b === 'antes' ? { hasta: i ? i.ini : viejas[0] || o.hoy(45) } : null).then(function (d) { piezas(d); di(); }); }).concat([T.directas.indexOf('sanciones') >= 0 ? sanciones().then(function () { reservar(E.eventos.filter(function (e) { return e.sancion; })); }) : null, lobby(), pagos(), datos()]));
      });
    }).then(function () { return armar(); }).then(function () {
      if (!E.eventos.length && (corte || E.ultimo)) throw corte || E.ultimo;
      aBandeja(); ordena(); cierra(); var f = E.docs.filter(function (d) { return d.de === 'prensa' && d.clase === 'prensa' && !d.anio; }).map(function (d) { return d.fecha; }).sort(); E.tramos = [{ desde: f[0] || o.hoy(60), hasta: o.hoy(0) }]; E.tramo = 0;
      E.segundos = Math.round((Date.now() - t0) / 1000); E.fin = true; di(); return E;
    });

    /* ---------- más atrás, más adelante ---------- */
    function pedirNoticias(desde, hasta) { E.busquedas++; return o.api('/periodista/noticias', { method: 'POST', body: { pregunta: o.pregunta, caso: E.caso, claves: { empresa: E.empresas[0] || '', lugar: E.claves.lugar || '' }, desde: desde, hasta: hasta } }); }
    function mas(hacia) {
      var A = E.tramos[E.tramo] || { desde: o.hoy(60), hasta: o.hoy(0) }, hoy = o.hoy(0), a, b; if (E.ampliando) return Promise.resolve(null);
      if (E.ampliaciones >= AMPLIACIONES) return Promise.resolve({ tope: true });
      if (/^\d{4}-\d\d$/.test(hacia)) { a = hacia + '-01'; b = finDe(+hacia.slice(0, 4), +hacia.slice(5)); } else if (hacia === 'adelante') { a = masDias(A.hasta, 1); b = masDias(A.hasta, 90); } else { b = masDias(A.desde, -1); a = masDias(A.desde, -90); }
      if (b > hoy) b = hoy; if (a > hoy || a > b) return Promise.resolve({ fin: true }); E.ampliando = hacia; E.ampliaciones++; di();
      function llega(r, x, y) { var l = guardarDocs(r.docs, 'noticias'), n = piezas(l), v = E.bandeja.map(ev).concat(deMesa().map(ev)).filter(Boolean), sirven = n.filter(function (e) { if (repetida(e, v)) return false; v.push(e); return true; }); E.bandeja = sirven.map(function (e) { return e.id; }).concat(E.bandeja); return { n: sirven.length, desde: x, hasta: y, ids: sirven.map(function (e) { return e.id; }), aviso: r.aviso || '' }; }
      return pedirNoticias(a, b).then(function (r) { var z = llega(r, a, b); if (z.n || !/atras|adelante/.test(hacia)) return z;
        // En esos tres meses no hubo nada: se mira un año entero antes de decir que no se encontró.
        var c = hacia === 'atras' ? masDias(a, -275) : a, d = hacia === 'atras' ? a : masDias(b, 275); if (d > hoy) d = hoy; if (hacia === 'adelante' && d <= b) return z; return pedirNoticias(c, d).then(function (r2) { return llega(r2, hacia === 'atras' ? c : a, hacia === 'atras' ? b : d); });
      }).then(function (z) { E.tramos.push({ desde: z.desde, hasta: z.hasta, n: z.n }); E.tramo = E.tramos.length - 1; E.ampliando = ''; E.ultimaTanda = z; di(); return z; }, function (e) { E.ampliando = ''; E.ampliaciones--; di(); throw e; });
    }
    function pedido(texto) {
      var p = { texto: texto, estado: 'espera', fichas: [] }; E.pedidos.push(p); di();
      return buscar('pedido', { pedido: texto }).then(function (l) {
        piezas(l); var pal = palabras(texto), v = [], n = (l.todos || l).map(function (d) { return E.eventos.filter(function (e) { return e.n === d.n; })[0]; }).filter(function (e) { return e && !enMesa(e) && !repetida(e, v) && v.push(e); });
        function calza(e) { var t = plano(e.que + ' ' + e.cita); return pal.filter(function (w) { return t.indexOf(w.slice(0, 7)) >= 0; }).length; } n.sort(function (a, b) { return calza(b) - calza(a) || porPeso(a, b); });
        p.fichas = n.slice(0, 3).map(function (e) { return e.id; }); E.bandeja = E.bandeja.filter(function (i) { return p.fichas.indexOf(i) < 0; }); n.slice(3).forEach(function (e) { if (E.bandeja.indexOf(e.id) < 0) E.bandeja.push(e.id); });
        p.estado = p.fichas.length ? 'listo' : E.noPude.indexOf('pedido') >= 0 ? 'falla' : 'nada'; E.noPude = E.noPude.filter(function (x) { return x !== 'pedido'; }); di(); return p;
      });
    }
    return { E: E, listo: listo, pedido: pedido, mas: mas };
  }
  // El sello: qué revisó esta persona. usadas: ids de su puzzle; juicio: { id: 'duda' | 'no' }.
  function sello(E, usadas, juicio) {
    var l = E.eventos.filter(function (e) { return usadas.indexOf(e.id) >= 0 || juicio[e.id]; }), m = {}, f = []; l.forEach(function (e) { m[e.medio] = 1; f.push(e.ini); }); f.sort();
    return { revisadas: l.length, usadas: usadas.length, descartadas: l.filter(function (e) { return juicio[e.id] === 'no'; }).length, duda: l.filter(function (e) { return juicio[e.id] === 'duda'; }).length, medios: Object.keys(m).length, desde: f[0] || '', hasta: f[f.length - 1] || '' };
  }

  /* ---------- La revisión que no necesita IA ----------
     H: { hilo: [{ id, une }], veo, publico }. Cada observación: { tipo, ficha, t: frase fija, v: dato que cambia }. Se puede ignorar. */
  var CERTEZA = /(^|[^\wáéíóúñ])(culpabl\w*|culpa|delit\w*|corrup\w*|ocult\w*|encubr\w*|minti\w*|mentir\w*|cómplice\w*|crimin\w*|envenen\w*|a propósito|sabían? y no|coludid\w*)/i, ABSOLUTO = /(^|[^\wáéíóúñ])(siempre|nunca|jamás|nadie|todos|todas|nada|ningun[oa]?|obviamente|claramente|está claro|sin duda)(?![\wáéíóúñ])/i;
  var CAUSA = /(^|[^\wáéíóúñ])(por eso|por culpa|causó|causaron|provocó|provocaron|debido a|gracias a|a causa de)(?![\wáéíóúñ])/i, DUDA = /presunt|supuest|habr[ií]a|podr[ií]a|preliminar|cargos/i;
  function revisar(E, H) {
    var out = [], h = H.hilo.map(function (x) { var e = E.eventos.filter(function (y) { return y.id === x.id; })[0]; return e && { e: e, une: x.une || '' }; }).filter(Boolean), veo = String(H.veo || ''), doc = function (e) { return E.docs[e.n] || {}; };
    function di(tipo, e, t, v) { out.push({ tipo: tipo, ficha: e ? e.id : '', t: t, v: v || '' }); }
    var enHilo = {}; h.forEach(function (x) { enHilo[x.e.id] = 1; });
    var mesa = gruposDe(E).reduce(function (l, k) { return l.concat(E.grupos[k].fichas); }, []).concat(E.bandeja || []).filter(function (i) { return !enHilo[i]; }).map(function (i) { return E.eventos.filter(function (y) { return y.id === i; })[0]; }).filter(Boolean);
    // Sospechas: ni se confirman ni se descartan. Se dice cómo comprobarlas.
    H.hilo.forEach(function (x) { if (!x.sospecha) return; var e = E.eventos.filter(function (y) { return y.id === x.id; })[0]; if (e) di('sospecha', e, e.reunion || e.lobby ? '¿La reunión se pidió antes o después del problema?, ¿quiénes fueron y de qué se ocupan? Que el registro no lo mencione no prueba que lo hablaran, ni que no lo hablaran.' : 'Tu sospecha es una buena pregunta, todavía no una respuesta. ¿Qué explicación inocente habría, y qué dato la descartaría?', x.sospecha); });
    // Fechas
    for (var i = 1; i < h.length; i++) {
      var a = h[i - 1].e, b = h[i].e, u = h[i].une;
      if ((u === 'despues' || u === 'poreso') && dia(b.fin || b.ini) < dia(a.ini)) di('fecha', b, u === 'poreso' ? 'Pusiste esto como consecuencia de la pieza anterior, pero pasó antes.' : 'Pusiste esto después de la pieza anterior, pero pasó antes. Revisa el orden.');
      else if (u === 'poreso') di('logica', b, 'Uniste estas dos piezas con «por eso». Que una venga después de la otra no prueba que la haya causado. ¿Qué pieza lo demuestra?');
    }
    h.forEach(function (x) { if (x.e.publicada && !doc(x.e).confirmada) di('fecha', x.e, 'No pude confirmar la fecha de esta pieza. Abre el original antes de usarla como «antes» o «después».'); });
    // Lados
    var ver = h.some(function (x) { return x.e.tipo === 'version'; }), otra = mesa.filter(function (e) { return e.tipo === 'version'; })[0];
    if (!ver) { if (otra) di('lados', otra, 'En tu puzzle falta la respuesta de la parte señalada, y está en la mesa.'); else if (E.fin && E.grupos.responde && E.grupos.responde.estado === 'nada') di('lados', null, 'No encontramos qué responde la parte señalada. Dilo cuando lo cuentes: falta escuchar un lado.'); }
    if (h.length > 1 && h.every(function (x) { return x.e.tipo === 'version'; })) di('lados', null, 'Todas tus piezas son la versión de una de las partes. Agrega una que la ponga a prueba.');
    var medios = {}; h.forEach(function (x) { medios[x.e.medio] = 1; }); if (h.length > 1 && Object.keys(medios).length === 1) di('lados', h[0].e, 'Todo tu puzzle viene de una sola fuente. Busca otra que lo confirme.');
    else if (h.length > 1 && h.every(function (x) { return x.e.clase === 'prensa'; })) { var of = mesa.filter(function (e) { return e.clase === 'oficial' || e.clase === 'registro'; })[0]; if (of) di('lados', of, 'Tu puzzle se apoya solo en la prensa. En la mesa hay un documento que podría confirmarlo.'); }
    // Palabras
    var m = veo.match(CERTEZA), citas = h.map(function (x) { return x.e.cita; }).join(' '); if (m && !new RegExp(m[2].slice(0, 6), 'i').test(citas)) di('palabra', (h.filter(function (x) { return DUDA.test(x.e.cita); })[0] || {}).e, 'Escribiste una palabra que tus piezas no dicen. Unos cargos o una denuncia no significan que alguien sea culpable.', m[2]);
    m = veo.match(CAUSA); if (m && !out.some(function (x) { return x.tipo === 'logica'; })) di('logica', null, 'Dices que una cosa causó la otra. ¿Cuál de tus piezas lo demuestra?', m[2]);
    m = veo.match(ABSOLUTO); if (m) di('palabra', null, 'Esta palabra no deja espacio a excepciones. ¿Tus piezas alcanzan para decirla?', m[2]);
    h.forEach(function (x) { if (DUDA.test(x.e.cita) && /presunt|habr[ií]a|podr[ií]a|supuest/i.test(x.e.cita) && !DUDA.test(veo) && !out.some(function (y) { return y.tipo === 'palabra'; })) di('palabra', x.e, 'Esta fuente no lo da por seguro: usa palabras como «presunto» o «habría». Cuida que se note cuando lo cuentes.'); });
    // Cifras que la persona escribió y no están en sus piezas. Los números chicos y los lapsos («13 meses») son cuentas suyas.
    var fuente = h.map(function (x) { return x.e.cita + ' ' + x.e.que + ' ' + x.e.ini.replace(/-/g, ' '); }).join(' ').replace(/(\d)\.(?=\d{3})/g, '$1');
    (veo.replace(/(\d)\.(?=\d{3})/g, '$1').match(/\d+(,\d+)?(?!\d)(?!\s*(día|mes|año|semana|ficha))/g) || []).filter(function (n) { return n.length > 1 && fuente.indexOf(n) < 0; }).slice(0, 1).forEach(function (n) { di('cifra', null, 'Este número no aparece en ninguna de tus piezas. ¿De dónde salió?', n); });
    // Para quién
    var gente = H.publico === 'familia' || H.publico === 'vecinos' || H.publico === 'redes', sig = (veo.match(/\b(SMA|DGA|CNE|SEC|SEA|CGR|UTA|UTM|RCA|INDH|SISS|MMA|MOP|FNE|CMF|PIB|IPC)\b/) || [])[0];
    if (gente && sig) di('publico', null, 'Quien te escuche puede no saber qué significa esta sigla. Dilo con palabras.', sig);
    if (h.length > 6 && gente) di('publico', null, 'Son muchas piezas para contarlo en una conversación. ¿Cuáles tres no pueden faltar?');
    if (h.length === 2) di('publico', null, 'Con dos piezas tienes una coincidencia. Una tercera puede convertirla en una historia: ¿qué pasó entre medio?');
    var f = h.map(function (x) { return x.e; }).filter(function (e) { return firme(e, doc); }).sort(function (a, b) { return a.ini.localeCompare(b.ini); }), p = f[0], q = f[f.length - 1];
    if (p && q && dias(p.fin || p.ini, q.ini) > 60 && !/\d+ (mes|año)|un año|(19|20)\d\d/.test(veo)) di('tiempo', null, 'No lo mencionaste y puede ser lo más importante. Entre tu primera y tu última pieza pasaron:', lapso(p.ini, q.ini, p.anio || p.mes || q.mes || q.anio));
    var orden = ['sospecha', 'fecha', 'lados', 'logica', 'palabra', 'cifra', 'tiempo', 'publico'], n = {};
    return out.filter(function (x) { n[x.tipo] = (n[x.tipo] || 0) + 1; return n[x.tipo] <= 2; }).sort(function (a, b) { return orden.indexOf(a.tipo) - orden.indexOf(b.tipo); }).slice(0, 7);
  }
  function firme(e, doc) { return !e.publicada || doc(e).confirmada; }
  var api = { gruposDe: gruposDe, investigar: investigar, revisar: revisar, sello: sello, lapso: lapso, MINIMO: MINIMO, MAXIMO: MAXIMO, AMPLIACIONES: AMPLIACIONES, TANDA: TANDA };
  if (nodo) module.exports = api; else g.ClioPeriodista = api;
})(typeof window !== 'undefined' ? window : this);

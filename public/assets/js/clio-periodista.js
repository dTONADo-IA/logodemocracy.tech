/* =========================================================
   Clío · Las piezas del puzzle y su revisión
   investigar(o)   Clío pasa las piezas. o.puzzle dice qué tipo de investigación es y, con eso, qué fuentes se miran (clio-puzzles.js).
                   Trabaja en dos rondas: la prensa da los nombres y con ellos se va a las fuentes propias del tipo. Las piezas quedan
                   en la mesa, agrupadas por las preguntas del tipo. Nunca se esconde una porque «no trata del tema»: si pasó cerca en
                   el tiempo y es de las mismas personas, va en «Pasó en esos mismos días».
   revisar(E, H)   cuando la persona ya armó su puzzle, el código revisa lo que se puede comprobar sin IA: fechas, lados, palabras y cifras.
   La persona elige, arma, sospecha y concluye.
   No usa la página: lo ocupan la pantalla (clio-fichas.js), las pruebas y el examen del instalador.
   La IA y las búsquedas están en el servidor (services/clio/periodista.js). Si algo falla se sigue con lo demás y se dice.
   ========================================================= */
(function (g) {
  'use strict';
  var Mesa = typeof module !== 'undefined' && module.exports ? require('./clio-mesa.js') : g.ClioMesa;
  var Puzzles = typeof module !== 'undefined' && module.exports ? require('./clio-puzzles.js') : g.ClioPuzzles, POR_GRUPO = 6, MAX_EVENTOS = 60;
  var dia = function (f) { return Date.parse(f + 'T12:00:00Z'); }, dias = function (a, b) { return Math.round((dia(b) - dia(a)) / 864e5); };
  // «casi 14 meses», «más de 3 años»: sin prometer más precisión que la que dan las fechas.
  function lapso(a, b, aprox) {
    var d = Math.abs(dias(a, b)), u = d < 60 ? [d, 'día', 'días'] : d < 720 ? [d / 30.44, 'mes', 'meses'] : [d / 365.25, 'año', 'años'], n = Math.floor(u[0]), r = u[0] - n, pre = '';
    if (d >= 60) { if (r > .85) { n++; pre = 'casi '; } else if (r > .1) pre = 'más de '; } if (aprox) { n = Math.max(1, Math.round(u[0])); pre = 'cerca de '; }
    return pre + n + ' ' + (n === 1 ? u[1] : u[2]);
  }
  function corto(p, ms) { return new Promise(function (ok, no) { var t = setTimeout(function () { ok(null); }, ms); p.then(function (x) { clearTimeout(t); ok(x); }, function (e) { clearTimeout(t); no(e); }); }); }

  // o: { api, pregunta, caso: { nombre, empresas }, hoy(n), aviso(E), sigue(), sanciones }
  function gruposDe(E) { return Puzzles.tipo(E.puzzle).grupos.map(function (x) { return x[0]; }); }
  function investigar(o) {
    var T = Puzzles.tipo(o.puzzle), GRUPOS = T.grupos.map(function (x) { return x[0]; });
    var E = { puzzle: T.id, sitios: {}, ley: o.ley || null, caso: o.puzzle === 'ley' && o.ley ? o.ley.titulo.replace(/[.\s]+$/, '').slice(0, 90) : o.caso && o.caso.nombre || '', empresas: o.puzzle === 'ley' ? [] : o.caso && o.caso.empresas || [], docs: [], eventos: [], grupos: {}, claves: {}, pedidos: [], busquedas: 0, consultas: 0, noPude: [], fin: false };
    GRUPOS.forEach(function (k) { E.grupos[k] = { estado: 'espera', fichas: [] }; });
    if (o.previo) E = o.previo;   // al recargar se retoma lo encontrado, sin gastar de nuevo
    var tope = Math.max(MAX_EVENTOS, E.eventos.length), corte = null, enCurso = 0, cola = [], ids = E.eventos.reduce(function (n, e) { return Math.max(n, +e.id.slice(1)); }, 0);
    function sigue() { return !corte && (!o.sigue || o.sigue()); }
    // Se cuenta lo que quedó en la mesa, no lo que se leyó.
    function di() {
      Object.keys(E.sitios).forEach(function (k) { E.sitios[k] = 0; });
      GRUPOS.forEach(function (k) { E.grupos[k].fichas.forEach(function (i) { var e = ev(i), d = e && doc(e); if (d && d.clase !== 'prensa') E.sitios[d.medio] = (E.sitios[d.medio] || 0) + 1; }); });
      if (o.aviso) o.aviso(E);
    }
    function ev(id) { return E.eventos.filter(function (e) { return e.id === id; })[0]; }
    function doc(e) { return E.docs[e.n] || {}; }

    /* ---------- pedir: dos consultas a la IA a la vez, como máximo ---------- */
    function turno(fn) { return new Promise(function (ok, no) { cola.push([fn, ok, no]); anda(); }); }
    function anda() { while (enCurso < 2 && cola.length) { enCurso++; (function (t) { Promise.resolve().then(t[0]).then(t[1], t[2]).then(function () { enCurso--; anda(); }); })(cola.shift()); } }
    function paso(p, extra) {
      if (!sigue()) return Promise.resolve(null);
      return turno(function () {
        if (!sigue()) return null; E.consultas++;
        var c = { paso: p, puzzle: T.id, pregunta: o.pregunta, caso: E.caso }; for (var k in extra) c[k] = extra[k];
        if (c.eventos) c.eventos = c.eventos.map(function (e) { var x = {}; ['id', 'n', 'cita', 'que', 'quien', 'tipo', 'ini', 'fin', 'anio', 'mes', 'publicada', 'clase', 'medio'].forEach(function (k) { if (e[k] !== undefined) x[k] = e[k]; }); return x; });
        return o.api('/periodista/paso', { method: 'POST', body: c });
      }).catch(function (e) { if (e && e.status === 429) corte = e; E.ultimo = e; return null; });
    }
    function buscar(tipo, extra) {
      if (!sigue()) return Promise.resolve([]); E.busquedas++;
      var c = { tipo: tipo, puzzle: T.id, pregunta: o.pregunta, caso: E.caso, empresas: E.empresas, claves: E.claves }; for (var k in extra) c[k] = extra[k];
      return o.api('/periodista/buscar', { method: 'POST', body: c }).then(function (r) {
        (r.sitios || []).forEach(function (n) { if (!(n in E.sitios)) E.sitios[n] = 0; });
        var ya = E.docs.map(function (d) { return d.url; }), l = (r.docs || []).filter(function (d) { return ya.indexOf(d.url) < 0; });
        l.forEach(function (d) { d.n = E.docs.length; d.de = tipo; E.docs.push(d); }); l.ya = (r.docs || []).map(function (d) { return E.docs.filter(function (y) { return y.url === d.url; })[0]; }).filter(function (d) { return d && l.indexOf(d) < 0; }); return l;
      }, function (e) { E.noPude.push(tipo); if (e && e.status === 429) E.sinBusquedas = e.message; if (tipo !== 'pedido' && tipo !== 'estudio') E.sinLeer = true; E.ultimo = e; return []; });
    }
    function sumar(e) { if (E.eventos.length >= tope) return null; ids++; e.id = 'E' + ids; var d = doc(e); e.clase = d.clase; e.medio = d.medio; E.eventos.push(e); return e; }
    function palabras(t) { return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z0-9]{5,}/g) || []; }
    palabras.plano = function (t) { return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
    // Lee de a tres textos y clasifica lo nuevo.
    // La parte señalada: la empresa o, si no hay, el organismo a cargo.
    function senalados() { return E.empresas.length ? E.empresas : E.claves.organismo ? [E.claves.organismo] : []; }
    function leer(l, aparte) {
      var grupos = [], nuevos = []; for (var i = 0; i < l.length; i += 3) grupos.push(l.slice(i, i + 3));
      return Promise.all(grupos.map(function (t) {
        return paso('leer', { aparte: aparte || '', docs: t.map(function (d) { return { titulo: d.titulo, texto: d.texto, medio: d.medio, fecha: d.fecha }; }) }).then(function (r) {
          if (!r) E.sinLeer = true;
          ((r && r.eventos) || []).forEach(function (e) {
            if (E.eventos.some(function (y) { return Mesa.igual(y.cita, e.cita); })) return; e.n = t[e.n] ? t[e.n].n : -1; if (e.n < 0) return;
            // Un documento del que solo se sabe el año no puede fechar al día.
            if (e.publicada && doc(e).anio) { e.publicada = false; e.anio = true; e.fin = e.ini.slice(0, 4) + '-12-31'; }
            if (sumar(e)) nuevos.push(e);
          });
        });
      })).then(function () { return nuevos.length ? paso('tipos', { eventos: nuevos.slice(0, 14), empresas: senalados() }) : null; }).then(function (r) {
        nuevos.forEach(function (e) { e.tipo = r && r.tipos[e.id] || 'hecho'; if (aparte && e.tipo === 'ajeno') e.tipo = 'hecho'; if (e.tipo === 'version') alHablar(e); });
        function sirve(e) { return e.tipo !== 'ajeno' && e.tipo !== 'nada'; } E.eventos = E.eventos.filter(sirve); return nuevos.filter(sirve);
      });
    }

    // «Atribuyó la emergencia a una falla del 25 de noviembre»: esa es la fecha de la falla. La explicación se dio cuando se publicó.
    function alHablar(e) {
      var d = doc(e); if (e.publicada || !d.confirmada || dias(e.ini, d.fecha) < 2) return;
      var v = e.cita.search(/se[ñn]al|asegur|expli|atribu|sostuv|indic|afirm|neg[óo]|respond|inform|aclar|dijo|reconoc|admit|argument|aleg/i), f = e.cita.search(new RegExp('\\b' + (+e.ini.slice(8)) + ' de ', 'i'));
      if (v >= 0 && f - v > 25) { e.ini = e.fin = d.fecha; e.publicada = true; delete e.mes; delete e.anio; }
    }
    /* ---------- poner en la mesa ---------- */
    var FUERTE = /formul|cargos|mult|sancion|orden|dicta|parali|inspec|fiscaliz|investig|indaga|clausur|revoc|suspend|decret/i, FLOJA = /se re[uú]ne|reuni[oó]n|particip|visit|encuentro|mesa de trabajo|homenaje/i;
    var MUESTRA = /informe|detect|midi|medici|muestr|denunci|advirt|alert|inspecci|fiscaliz/i, CASTIGO = /cargos|mult[aó]|sancion|clausur/i, CENTRAL = /formul[^.]{0,30}cargos|querella|mult[oó]|sancion[oó]|clausur|paraliz/i;
    var ACTOS = [/cargos/i, /medidas? (urgentes?|provisional|cautelar)|(urgentes?|nuevas) (y transitorias )?medidas?/i, /paraliz/i, /querell/i, /mult[oó]|sancion[oó]/i, /contralor/i];
    function acto(e) { for (var i = 0; i < ACTOS.length; i++) if (ACTOS[i].test(e.cita)) return i; return -1; }
    function central(e) { return e.tipo === 'accion' && CENTRAL.test(e.cita); }
    function firme(e) { var d = doc(e); return !e.publicada || d.confirmada; }
    function pesa(e) {
      var d = doc(e), t = e.cita;
      return (d.clase === 'oficial' || d.clase === 'registro' ? 1.5 : 0) + (firme(e) ? 1 : 0) + (e.publicada ? 0 : .6) + (e.quien ? .5 : 0) + (FUERTE.test(t) ? 1 : 0) + (central(e) ? 1.2 : 0) + (e.respuesta ? 3 : 0) + (CASTIGO.test(t) && dias(e.ini, o.hoy(0)) > 200 && d.clase !== 'prensa' ? 1.5 : 0) - (FLOJA.test(t) && !FUERTE.test(t) && d.de !== 'cerca' ? 4 : 0) - (d.orden || 0) / 20;
    }
    function porPeso(a, b) { return pesa(b) - pesa(a); }
    // Cuándo empezó lo de ahora: un hecho con su fecha escrita, de los últimos cinco meses.
    function inicio() { return E.eventos.filter(function (e) { return e.tipo === 'inicio' && !e.publicada && !e.anio && dias(e.ini, o.hoy(0)) < 150; }).sort(function (a, b) { return (a.mes ? 1 : 0) - (b.mes ? 1 : 0) || a.ini.localeCompare(b.ini); })[0]; }
    // En qué pregunta va cada pieza. Si queda en una que no es, la persona lo ve y la usa igual: nada depende de este orden.
    function hay(k) { return GRUPOS.indexOf(k) >= 0 ? k : ''; }
    function grupoDe(e) {
      if (e.grupo && hay(e.grupo)) return e.grupo;
      var d = doc(e), i = inicio(), c = i ? i.ini : o.hoy(45), antes = dias(e.fin || e.ini, c) >= 30, propio = T.va[d.de];
      if (e.tipo === 'estudio') return 'estudio'; if (d.de === 'cerca') return hay('raro') || hay(T.va.cerca) || GRUPOS[0];
      if (e.tipo === 'version') return hay('responde') || hay('lados') || GRUPOS[0];
      if (hay('aviso') && antes && (e.tipo === 'aviso' || MUESTRA.test(e.cita) && !CASTIGO.test(e.cita))) return 'aviso';
      if (T.id === 'dinero') return e.tipo === 'accion' || /decret|resoluci[oó]n|licitaci[oó]n|trato directo|convenio|adjudic|aprob[oó]|decidi/i.test(e.cita) && !/recib/i.test(e.cita) ? 'decide' : /recib|adjudicatari|proveedor|contrat|transfer|pag[oóa]|ganan|utilidad/i.test(e.cita) && /\$|millon|mil |UF|%/i.test(e.cita) ? 'recibe' : 'paso';
      if (T.id === 'control') return e.tipo === 'accion' || e.tipo !== 'inicio' && /contralor[ií]a|superintendencia|fiscaliz|sumario|querell/i.test(e.quien + ' ' + e.cita) ? 'control' : 'paso';
      return hay(propio) || hay('paso') || hay('lados') || GRUPOS[0];
    }
    function enMesa(e) { return GRUPOS.some(function (k) { return E.grupos[k].fichas.indexOf(e.id) >= 0; }) || E.pedidos.some(function (p) { return p.fichas.indexOf(e.id) >= 0; }); }
    // La misma noticia en cinco medios es una sola pieza: se queda la de más peso.
    function raices(t) { return palabras(t).map(function (w) { return w.slice(0, 5); }); }
    function parecidas(a, b) { var x = raices(a), y = raices(b), n = x.filter(function (w, i) { return x.indexOf(w) === i && y.indexOf(w) >= 0; }).length; return n / Math.max(1, Math.min(x.length, y.length)); }
    // Dos medios que cuentan la misma orden de la autoridad, o tres titulares con la misma respuesta, también son una sola pieza.
    function mismoActo(a, b) { var d = Math.abs(dias(a.ini, b.ini)); return a.tipo === 'accion' && b.tipo === 'accion' && d <= 2 && acto(a) >= 0 && acto(a) === acto(b) || a.tipo === 'version' && b.tipo === 'version' && d <= 1 && !!(a.titular && b.titular) && !a.respuesta === !b.respuesta; }
    // Dos registros distintos nunca son lo mismo: el mismo día pueden ir dos gremios a hablar de la misma ley.
    function repetida(e) { return E.eventos.some(function (y) { return y !== e && enMesa(y) && mismoActo(y, e); }) || E.eventos.some(function (y) { return y !== e && enMesa(y) && !(e.clase === 'registro' && y.clase === 'registro') && Math.abs(dias(y.ini, e.ini)) < 5 && (Mesa.igual(y.cita, e.cita) || parecidas(y.cita + ' ' + y.que, e.cita + ' ' + e.que) > .62); }); }
    function ideas(l) {
      l = l.filter(function (e) { return !e.visto; }); if (!l.length) return Promise.resolve();
      return paso('ideas', { eventos: l }).then(function (r) { l.forEach(function (e) { e.visto = !!r; e.que = r && r.ideas[e.id] || ''; }); });
    }
    // Una noticia vieja solo sirve si es un aviso, una sanción o un estudio.
    function vieja(e) { return T.id !== 'ley' && dias(e.ini, o.hoy(0)) > 1100 && doc(e).clase === 'prensa' && !(e.tipo === 'aviso' || CASTIGO.test(e.cita)); }
    // De lo que pasó en esos días solo interesan reuniones, firmas y permisos, y dentro de esas fechas.
    function deEsosDias(e) { var i = inicio(), d = i && dias(i.ini, e.ini); return !!i && d >= -10 && d <= 30 && /reuni|lobby|acta|firm|autoriz|resoluci|permiso|tr[aá]mite|solicitud|nombr|santuario|audiencia/i.test(e.cita) && !/exig|querell|pide reuni/i.test(e.cita); }
    // Un hecho central (unos cargos, una multa) o la respuesta de alguien nombrado no se quedan fuera porque la pregunta ya está llena.
    function topeDe(e, n0) { return Math.max(POR_GRUPO, n0 || 0) + (central(e) || e.respuesta ? 2 : 0); }
    // De cada búsqueda llegan pocas piezas: las mejores. De un mismo texto, dos como máximo.
    function poner(l, n0, primera) {
      var por = {}; l = l.filter(function (e) { if (T.id === 'ley' && doc(e).clase !== 'registro' && !tratan(e)) return false; if (doc(e).de === 'cerca' && !e.grupo) { if (!deEsosDias(e)) return false; e.silencio = /no (se )?(consign|mencion|registr|incluy|abord)|sin (mencionar|consignar)|ninguna menci/i.test(e.cita); } return !vieja(e) && !enMesa(e) && !repetida(e) && pesa(e) > -.5; }).sort(porPeso);
      var n = {}; l = l.filter(function (e) { if (e.tipo !== 'version' && !e.grupo) { por[e.n] = (por[e.n] || 0) + 1; if (por[e.n] > 2) return false; } var k = grupoDe(e); n[k] = (n[k] || 0) + 1; return n[k] <= (n0 ? n0 : primera && k !== GRUPOS[0] ? 1 : 3) && E.grupos[k].fichas.length + n[k] <= topeDe(e, n0) || (central(e) || e.respuesta) && E.grupos[k].fichas.length < topeDe(e, n0); }).slice(0, n0 || 7);
      return ideas(l).then(function () {
        l.slice().sort(function (a, b) { return a.ini.localeCompare(b.ini); }).forEach(function (e) { if (repetida(e)) return; var g = E.grupos[grupoDe(e)]; if (g.fichas.length >= topeDe(e, n0)) return; g.fichas.push(e.id); g.estado = g.estado === 'espera' ? 'va' : g.estado; }); di();
      });
    }
    // Lo que se abrió y no dio ninguna frase no se pierde: si el titular habla del caso, el titular es la ficha.
    function titulares(l) {
      var S = E.empresas[0] && new RegExp('^(el |la |los |las )?((ceo|gerent|president|vocer|ejecutiv|dueñ|director)[^:,]{0,35} )?' + E.empresas[0].replace(/[^\wáéíóúñ ]/gi, '.'), 'i');
      return l.filter(function (d) { return d.nombra && d.titulo.length > 25 && !/https?:|\.pdf/i.test(d.titulo) && !E.eventos.some(function (e) { return e.n === d.n; }); }).map(function (d) {
        // «Anglo American acata la paralización» es de la empresa; «SMA formula cargos a Anglo American», de la autoridad.
        var t = d.titulo, emp = E.empresas[0] || '', f = t.search(FUERTE), p = emp ? t.toLowerCase().indexOf(emp.toLowerCase()) : -1, resp = d.de === 'cerca' && /defiend|respald|nieg|neg[óo]|aclar|asegur|afirma|respond|descart|desmient|explic|justific|[«“"]/i.test(t) && !/exig|cr[ií]tic|pide|querell/i.test(t), uni = d.de === 'estudio' && d.clase === 'prensa' && /universidad/i.test(d.porque || '') && /acad[eé]mic|investigador|expert|estudio/i.test(t), tipo = d.clase === 'estudio' ? 'estudio' : resp ? 'version' : p >= 0 && S.test(t) && (f < 0 || p < f) && /(respond|acata|asegur|disculp|aclar|reconoc|lament|afirm|:|"|“)/i.test(t) ? 'version' : f >= 0 ? 'accion' : MUESTRA.test(t) ? 'aviso' : 'hecho';
        return sumar({ n: d.n, cita: t, que: '', visto: true, titular: true, respuesta: resp, grupo: resp && hay('raro') || uni && 'estudio' || '', dice: resp ? 'Es la respuesta de la autoridad nombrada en estas piezas.' : uni ? 'Es una noticia de una universidad, no un estudio. Puede llevarte a quien investigó.' : '', quien: tipo === 'version' && !resp ? emp : '', tipo: tipo, ini: d.fecha, fin: d.anio ? d.fecha.slice(0, 4) + '-12-31' : d.fecha, publicada: !d.anio, anio: !!d.anio });
      }).filter(Boolean);
    }
    // Al terminar, las cuatro que se ven primero son las de más peso, en orden de fecha.
    function ordena(g) { if (g.fichas.length < 5) return; var l = g.fichas.map(ev).filter(Boolean), a = l.slice().sort(porPeso).slice(0, 4), f = function (x, y) { return x.ini.localeCompare(y.ini); }; g.fichas = a.sort(f).concat(l.filter(function (e) { return a.indexOf(e) < 0; }).sort(f)).map(function (e) { return e.id; }); }
    function cierra(ks) { ks.forEach(function (k) { var g = E.grupos[k]; g.estado = g.fichas.length ? 'listo' : (T.id === 'ley' && /camino|votos|reuniones/.test(k) ? E.noPude.indexOf('congreso') >= 0 : E.sinLeer) ? 'falla' : 'nada'; }); di(); }

    /* ---------- registros que no gastan IA (o casi) ---------- */
    function miles(n) { var p = String(n).split('.'); return p[0].replace(/\B(?=(\d{3})+$)/g, '.') + (p[1] ? ',' + p[1] : ''); }
    function sanciones() {
      if (!E.empresas.length || o.sanciones === false) return Promise.resolve();
      return o.api('/periodista/registros', { method: 'POST', body: { empresas: E.empresas, faena: E.claves.faena || '' } }).then(function (r) {
        (r.sanciones || []).slice(0, 1).forEach(function (s) {
          var n = E.docs.push({ titulo: s.unidad, url: s.url, medio: 'Registro de sanciones ambientales', clase: 'registro', porque: 'Guarda las sanciones ambientales que quedaron firmes. Dice si hubo problemas antes.', fecha: s.fecha, confirmada: true, orden: 0 }) - 1; E.docs[n].n = n;
          sumar({ n: n, cita: s.hecho, que: s.empresa + (s.cuantas > 1 ? ' ya tenía ' + s.cuantas + ' sanciones ambientales firmes' : ' ya tenía una sanción ambiental firme') + (s.multa_uta ? (s.cuantas > 1 ? ' por ' : ' de ') + miles(s.multa_uta) + ' UTA' : '') + (s.misma ? ', en la misma faena' : ''), visto: true, sancion: true, grupo: 'control', quien: 'Superintendencia del Medio Ambiente', tipo: 'accion', ini: s.fecha, fin: s.fecha });
        });
      }, function () { E.noPude.push('sanciones'); });
    }
    // Las reuniones no se filtran por «si tratan del tema»: una reunión cercana cuya acta no lo menciona es justo la que hay que mirar.
    function menciona(t) { var x = String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return palabras([E.caso, E.claves.lugar, E.claves.faena, (E.claves.materias || []).join(' ')].join(' ')).filter(function (w) { return !/^(contaminacion|crisis|chile|minera|empresa|emergencia|ambiental)$/.test(w); }).some(function (w) { return x.indexOf(w) >= 0; }); }
    function cuantos(a, b) { var d = dias(a, b); return d === 0 ? 'el mismo día en que empezó el problema' : Math.abs(d) + (Math.abs(d) === 1 ? ' día ' : ' días ') + (d > 0 ? 'después de que empezó el problema' : 'antes de que empezara el problema'); }
    // El registro escribe todo en mayúsculas, y a veces una dirección web donde va el nombre de la organización.
    function bonito(t) { t = String(t || '').trim().replace(/(^|\s)S\.? A\.?$/i, '$1S.A.').replace(/ SOCIEDAD ANONIMA$/i, ' S.A.'); return /[a-záéíóúñ]{2}/.test(t) ? t : t.toLowerCase().replace(/[^\s\-()]+/g, function (w, i) { return i && /^(de|del|la|las|los|el|y|e|en|para)$/.test(w) ? w : /\./.test(w) || /^(spa|sa|ltda|cchc|sma|dga)$/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1); }); }
    function autoridad(t) { var x = String(t || '').split(':').map(function (y) { return y.trim(); }); if (x.length < 3) return persona(t); return x[0] + ' (' + (/^ministr/i.test(x[1]) ? 'ministra o ministro, ' : '') + bonito(x.slice(2).join(':')) + ')'; }
    function partes(t) { return String(t || '').split(/\s[-|]\s|;/).map(function (x) { return x.trim(); }).filter(function (x) { return x && !/https?:|www\.|\.cl\//i.test(x); }); }
    function quienes(z) { var l = partes(z.representados), org = l.length; if (!org) l = partes(z.asistentes); if (!l.length) return ['Una organización', false]; l = l.map(bonito).filter(function (x, i, y) { return y.indexOf(x) === i; }); return [l.slice(0, 2).join(' y ').slice(0, 120), l.length > 1]; }
    function persona(t) { return String(t || '').split(/\s[-|]\s|;/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 2).join(', ').slice(0, 110); }
    function docLobby(r, titulo) { var n = E.docs.push({ titulo: titulo, url: 'https://www.infolobby.cl/Ficha/Audiencia/' + r.id, medio: 'Registro de lobby', clase: 'registro', porque: 'Las autoridades deben anotar con quién se reúnen y de qué hablan. Reunirse es legal.', fecha: r.fecha, confirmada: true, abierta: true, orden: 0 }) - 1; E.docs[n].n = n; return n; }
    var alFinal = [];   // el total del año dice menos que las piezas con fecha: va después
    function lobby() {
      if (T.directas.indexOf('lobby') < 0 || T.id === 'ley') return Promise.resolve(); if (!('Registro de lobby' in E.sitios)) E.sitios['Registro de lobby'] = 0;
      return Promise.all(E.empresas.slice(0, 2).map(function (nom) {
        return corto(o.api('/lobby/empresa?nombre=' + encodeURIComponent(nom) + '&fecha=' + o.hoy(180) + '&dias=180'), 30000).catch(function () { return null; }).then(function (x) {
          if (!x) { E.noPude.push('lobby'); return []; } var l = (x.reuniones || []).filter(function (y) { return y.fecha <= o.hoy(0); }), i = inicio(), out = [];
          var cerca = i ? l.filter(function (y) { return Math.abs(dias(i.ini, y.fecha)) <= 21; }).sort(function (a, b) { return Math.abs(dias(i.ini, a.fecha)) - Math.abs(dias(i.ini, b.fecha)); }).slice(0, 3) : l.filter(function (y) { return menciona(y.materia); }).slice(-3);
          cerca.forEach(function (y) {
            var m = y.materia && menciona(y.materia);
            out.push(sumar({ n: docLobby(y, 'Reunión de ' + nom), grupo: hay('reuniones') || hay('raro') || 'control', visto: true, cita: y.materia || 'Sin motivo escrito en el registro', que: nom + ' se reunió con ' + autoridad(y.con) + (i ? ', ' + cuantos(i.ini, y.fecha) : ''), quien: '', tipo: 'hecho', reunion: true, silencio: !m && !!i && dias(i.ini, y.fecha) >= 0, quienes: y.quienes || '', ini: y.fecha, fin: y.fecha }));
          });
          // El registro abierto llega con semanas de retraso: si no trae nada posterior al comienzo, se dice.
          if (i && !l.some(function (y) { return dias(i.ini, y.fecha) > 0; })) E.lobbyAtrasado = true;
          var resto = l.filter(function (y) { return cerca.indexOf(y) < 0; });
          if (resto.length) alFinal.push(sumar({ n: docLobby(resto[resto.length - 1], 'Reuniones de ' + nom), grupo: hay('reuniones') || hay('control') || hay('decide') || 'raro', visto: true, cita: resto[resto.length - 1].materia || 'Sin motivo escrito en el registro', que: nom + ' registra ' + (l.length >= 200 ? 'más de 200' : l.length) + (l.length === 1 ? ' reunión' : ' reuniones') + ' de lobby en un año', quien: '', tipo: 'hecho', lobby: resto.slice(-8).reverse(), ini: resto[resto.length - 1].fecha, fin: resto[resto.length - 1].fecha }));
          return out.filter(Boolean);
        });
      })).then(function (l) { return poner([].concat.apply([], l)); });
    }
    /* ---------- la plata del Estado, sin buscador ---------- */
    function plata(n) { return '$' + (n >= 1e7 ? miles(Math.round(n / 1e6)) + ' millones' : n >= 1e6 ? miles(Math.round(n / 1e5) / 10) + ' millones' : miles(Math.round(n))); }
    function finDe(y, m) { return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); }
    var POR_PLATA = 'La Dirección de Presupuestos publica cada pago que registra el gobierno central: quién paga, a quién y por qué. Recibir plata del Estado es legal.';
    function pagos() {
      if (T.directas.indexOf('pagos') < 0) return Promise.resolve(); E.sitios['Presupuesto Abierto'] = E.sitios['Presupuesto Abierto'] || 0;
      var org = E.claves.organismo && !/contralor|superint|fiscal|sernac|tribunal/i.test(E.claves.organismo) ? E.claves.organismo : ''; if (!E.empresas.length && !org) return Promise.resolve();
      return corto(o.api('/periodista/dinero', { method: 'POST', body: { empresas: E.empresas.slice(0, 2), organismo: org } }), 58000).then(function (x) {
        if (!x) throw new Error('tarde'); var out = [];
        function pieza(p) { var n = E.docs.push({ titulo: p.que, url: p.url || x.url, medio: p.medio || 'Presupuesto Abierto', clase: 'registro', porque: p.porque || POR_PLATA, fecha: p.f, confirmada: true, abierta: true, orden: 0 }) - 1; E.docs[n].n = n; var e = sumar({ n: n, grupo: p.g, visto: true, que: p.que, cita: p.cita, dice: p.dice || '', pagos: p.pagos, quien: '', tipo: p.tipo || 'hecho', ini: p.f, fin: p.f }); if (e) out.push(e); }
        (x.empresas || []).forEach(function (h) {
          var nom = bonito(h.nombre), mes = h.hasta ? x.meses[h.hasta - 1] : '', f = h.hasta ? finDe(h.anio, h.hasta) : x.copiado, hasta = mes && h.hasta < 12 ? ', hasta ' + mes : '', b = h.antes[0], a = h.antes[1];
          pieza({ g: 'recibe', f: f, que: 'El Estado registra ' + plata(h.total) + ' a favor de ' + nom + ' en ' + h.anio + hasta, cita: 'RUT ' + h.rut + (h.organismos.length ? '. Paga sobre todo: ' + h.organismos.slice(0, 3).map(function (y) { return bonito(y.nombre) + ' (' + plata(y.total) + ')'; }).join(', ') : ''), dice: 'Comprueba el RUT: puede haber empresas con nombres parecidos.', pagos: h.organismos.map(function (y) { return [bonito(y.nombre), plata(y.total)]; }) });
          // Un año a medias solo se compara si ya superó al anterior completo.
          if (b && a && a.total > 0 && b.total > 0) {
            var de = h.total > b.total ? [a, { anio: h.anio, total: h.total, m: hasta }] : [a, b], cambio = de[1].total / de[0].total;
            if (cambio > 1.15 || cambio < .87) pieza({ g: 'paso', f: de[1].anio === h.anio ? f : de[1].anio + '-12-31', que: 'Lo que el Estado registra para ' + nom + ' pasó de ' + plata(de[0].total) + ' en ' + de[0].anio + ' a ' + plata(de[1].total) + ' en ' + de[1].anio + (de[1].m || ''), cita: [a, b].map(function (y) { return y.anio + ': ' + plata(y.total); }).concat(h.anio + hasta + ': ' + plata(h.total)).join('. '), dice: 'Son montos de cada año, sin descontar el alza de los precios.' });
          }
          var m = h.mayores[0]; if (!m) return; var oc = m.compra || {};
          pieza({ g: 'recibe', f: m.fecha, que: 'El pago más grande del año a ' + nom + ': ' + plata(m.monto) + ', de ' + bonito(m.organismo), cita: 'Por: ' + bonito(m.por) + (oc.codigo ? '. Orden de compra ' + oc.codigo + (oc.modo ? ' (' + oc.modo + ')' : '') : ''), url: oc.orden || oc.url, pagos: h.mayores.map(function (y) { return [y.fecha.split('-').reverse().join('-') + ' · ' + bonito(y.organismo) + ' · ' + bonito(y.por), plata(y.monto)]; }) });
          if (oc.licitacion) pieza({ g: 'decide', f: m.fecha, medio: 'Mercado Público', url: oc.url, porque: 'Publica qué compra el Estado, a quién y a qué precio.', que: 'Ese contrato salió de una licitación' + (oc.ofertas === 1 ? ' a la que se presentó una sola empresa' : oc.ofertas ? ' a la que se presentaron ' + oc.ofertas + ' empresas' : ''), cita: (oc.nombre || oc.objeto || 'Licitación') + ' (' + oc.licitacion + ')', dice: oc.ofertas === 1 ? 'Que se presente una sola empresa es legal. Vale la pena preguntarse por qué.' : '' });
        });
        var g = x.organismo; if (g) pieza({ g: 'recibe', f: g.hasta ? finDe(g.anio, g.hasta) : x.copiado, url: g.url, que: 'Quienes más recibieron de ' + bonito(g.nombre) + ' en ' + g.anio + (g.hasta && g.hasta < 12 ? ', hasta ' + x.meses[g.hasta - 1] : '') + ': ' + g.proveedores.slice(0, 3).map(function (y) { return bonito(y.nombre) + ' (' + plata(y.total) + ')'; }).join(', '), cita: 'Todo lo que gastó: ' + plata(g.total), pagos: g.proveedores.map(function (y) { return [bonito(y.nombre), plata(y.total)]; }) });
        if ((x.sin || []).length && !(x.empresas || []).length) E.sinPagos = x.sin.join(', ');
        return poner(out, 7);
      }).catch(function (e) { E.noPude.push('pagos'); });
    }
    /* ---------- el Congreso, sin buscador ---------- */
    // De qué trata la ley, en pocas palabras propias. «Glaciares» a secas también trae paseos en barco: tiene que hablarse de una ley.
    function temaLey() { return palabras((E.ley && E.ley.titulo || '') + ' ' + (E.materias || []).join(' ')).filter(function (w, n, z) { return z.indexOf(w) === n && !/^(sobre|modifica|modificar|establece|proyecto|codigo|diversos|cuerpos|legales|materia|materias|normas|proteccion|protege|proteger|regula|nacional|chile|publico|publica|publicos|sistema|derecho|derechos|reforma|constitucional|crea|elimina|requisito|estar|general|nuevo|nueva|objeto|efecto|determinar|casos|indica)$/.test(w); }).slice(0, 4); }
    function delProyecto(t) { t = palabras.plano(t); return t.indexOf(E.ley.boletin) >= 0 || temaLey().some(function (w) { w = w.slice(0, 9); return new RegExp('(^|[^a-z])(ley|leyes|boletin|mocion|tramitacion|senado|camara de diputad[a-z]*)([^a-z]).{0,70}' + w + '|' + w + '.{0,50}[^a-z](ley|boletin|mocion|tramitacion|senado|camara de diputad[a-z]*)([^a-z]|$)').test(t); }); }
    function tratan(e) { var d = doc(e); if (!E.ley) return true; if (d.clase === 'estudio') return temaLey().some(function (w) { return palabras.plano(d.titulo).indexOf(w.slice(0, 8)) >= 0; }); return delProyecto(e.cita) || delProyecto(d.titulo); }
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
        poner(out.slice(0, 8), 8);
        return corto(o.api('/votaciones-senado/' + encodeURIComponent(E.ley.boletin)), 45000).catch(function () { E.noPude.push('senado'); return null; }).then(function (sen) {
        var v = (x.votaciones || []).concat((sen && sen.votaciones || []).map(function (y) { y.fuente = { humano: sen.url }; return y; })), pct = function (y) { return y.pct_favor === null ? 100 : y.pct_favor; }, elegidas = v.filter(function (y) { return /rechaz/i.test(y.resultado || ''); }).slice(0, 2).concat(v.slice().sort(function (a, b) { return Math.abs(pct(a) - 50) - Math.abs(pct(b) - 50); }).slice(0, 2)).filter(function (y, n, z) { return z.indexOf(y) === n; }).slice(0, 4);
        if (!elegidas.length) elegidas = v.slice(0, 3);
        elegidas.sort(function (a, b) { return a.fecha.localeCompare(b.fecha); }).forEach(function (y) { var w = pieza(y.fecha, y.camara === 'Senado' ? 'Senado' : 'Cámara de Diputadas y Diputados', y.fuente && y.fuente.humano || 'https://www.camara.cl', 'votos', (y.camara || 'La Cámara') + ': ' + y.si + ' a favor, ' + y.no + ' en contra' + (y.abst ? ' y ' + y.abst + (y.abst === 1 ? ' abstención' : ' abstenciones') : '') + (y.resultado ? ' (' + String(y.resultado).toLowerCase() + ')' : ''), String(y.tema || y.tipo || 'Votación del proyecto').slice(0, 260), 'Registra cómo se votó en la sala.'); if (!w) return; w.distintos = (y.nominal || []).filter(function (z) { return z.voto !== (y.si >= y.no ? 'Si' : 'No'); }).slice(0, 20).map(function (z) { return z.nombre + ' (' + (z.voto === 'Si' ? 'a favor' : z.voto === 'No' ? 'en contra' : z.voto.toLowerCase()) + ')'; }); if (y.sin_atribuir) w.sinNombre = y.sin_atribuir; out.push(w); });
        poner(out.filter(function (e) { return e && e.grupo === 'votos'; }), 4);
        var P2 = temaLey();
        // El registro se pregunta por un año: el del final y, si el proyecto es largo, el de su primera votación o el de su mitad.
        var u = h[h.length - 1].fecha, centros = [u > o.hoy(170) ? o.hoy(170) : u], otro = v.length ? v.map(function (y) { return y.fecha; }).sort()[0] : h[Math.floor(h.length / 2)].fecha; if (Math.abs(dias(otro, centros[0])) > 360) centros.push(otro);
        return Promise.all(centros.map(function (f) { return corto(o.api('/lobby?temas=' + encodeURIComponent([E.ley.boletin].concat(P2).join(',')) + '&fecha=' + f + '&dias=180'), 25000).catch(function () { return null; }); })).then(function (ys) {
          if (ys.every(function (y) { return !y; })) E.noPude.push('lobby');
          var veces = {}, a = [].concat.apply([], ys.map(function (y) { return y && y.temas && y.temas.audiencias || []; })).filter(function (z, i, y) { return delProyecto(z.materia || '') && y.map(function (w) { return w.id; }).indexOf(z.id) === i; });
          function cercania(z) { return Math.min.apply(null, h.map(function (t) { return Math.abs(dias(z.fecha, t.fecha)); })); }
          a = a.sort(function (p, q) { return cercania(p) - cercania(q); }).filter(function (z) { var k = z.representados || z.id; veces[k] = (veces[k] || 0) + 1; return veces[k] <= 2; });
          return poner(a.slice(0, 5).map(function (z) {
            var c = h.slice().sort(function (p, q) { return Math.abs(dias(z.fecha, p.fecha)) - Math.abs(dias(z.fecha, q.fecha)); })[0], d = dias(z.fecha, c.fecha);
            return sumar({ n: docLobby(z, 'Reunión de lobby'), grupo: 'reuniones', visto: true, reunion: true, quienes: z.asistentes || '', cita: z.materia || 'Sin motivo escrito en el registro', que: (function (q) { return q[0] + (q[1] ? ' se reunieron con ' : ' se reunió con '); })(quienes(z)) + autoridad(z.autoridad) + (Math.abs(d) < 31 ? ', ' + (d === 0 ? 'el mismo día de un trámite' : Math.abs(d) + (Math.abs(d) === 1 ? ' día ' : ' días ') + (d > 0 ? 'antes' : 'después') + ' de un trámite') : ''), quien: '', tipo: 'hecho', ini: z.fecha, fin: z.fecha });
          }).filter(Boolean), 5);
        }); });
      }).catch(function (e) { E.noPude.push('congreso'); E.ultimo = E.ultimo || e; });
    }

    /* ---------- el recorrido ---------- */
    if (o.previo) return { E: E, listo: Promise.resolve(E), pedido: pedido };
    var t0 = Date.now(), tema = o.pregunta + ' ' + E.caso, pSanc, pLobby, pPagos;
    function registros() { if (!pPagos) pPagos = pagos(); if (pSanc || !E.empresas.length) return; pSanc = T.directas.indexOf('sanciones') >= 0 ? sanciones().then(function () { return poner(E.eventos.filter(function (e) { return e.sancion; })); }) : Promise.resolve(); pLobby = lobby(); }
    function claves(l) {
      if (T.id === 'ley') return Promise.resolve();   // lo que se busca es la ley, no la empresa de la noticia
      return paso('claves', { docs: l.map(function (d) { return { titulo: d.titulo, texto: d.texto, medio: d.medio, fecha: d.fecha }; }), eventos: E.eventos.slice(0, 14) }).then(function (r) { E.claves = r && r.claves || {}; if (E.claves.empresa && !E.empresas.length) E.empresas = [E.claves.empresa]; });
    }
    // Una búsqueda de la segunda ronda: se leen los textos que más calzan y de los demás queda el titular.
    function ronda(tipo, n, extra) { return corto(buscar(tipo, extra), 40000).then(function (l) { if (!l) { E.sinLeer = true; return null; } return leer(l.slice(0, n), tipo === 'cerca' ? senalados()[0] || E.caso : '').then(function (e) { return poner(e.concat(titulares(l))); }); }); }
    function masDias(f, n) { return new Date(dia(f) + n * 864e5).toISOString().slice(0, 10); }
    function segunda(viejas) {
      var i = inicio(), N = { antes: 3, base: 4, base2: 3, responde: 3, cerca: 5, estudio: 2 }, prom = {};
      // Las búsquedas salen juntas; las lecturas hacen fila en ese orden.
      T.busca.forEach(function (b) {
        if (b === 'cerca' && !(i && senalados().length)) return;
        prom[b] = ronda(b, N[b], b === 'antes' ? { hasta: i ? i.ini : viejas[0] || o.hoy(45) } : b === 'cerca' ? { desde: i.ini, hasta: o.hoy(0) } : null);
      });
      return Promise.all(Object.keys(prom).map(function (b) { return prom[b]; }).concat([pSanc, pLobby, pPagos]));
    }
    // Si la IA no alcanzó a escribir algunas ideas, se intenta una vez más al final.
    function pendientes() { var l = E.eventos.filter(function (e) { return enMesa(e) && !e.visto; }).slice(0, 10); return l.length ? ideas(l) : null; }
    var primero = T.id === 'ley' && E.ley ? congreso().then(function () { return []; }) : Promise.resolve(null);
    var pPrensa = buscar('prensa'), listo = Promise.all([pPrensa, primero]).then(function (x) {
      var l = x[0], primeras = Mesa.elegir(l, tema, T.id === 'ley' ? 3 : 6), viejas = l.filter(function (d) { return d.confirmada; }).map(function (d) { return d.fecha; }).sort();
      return leer(primeras).then(function (e) {
        // Mientras se escriben las primeras ideas, se sacan los nombres para la segunda ronda.
        return Promise.all([claves(primeras).then(registros), poner(e.concat(titulares(l)), 0, true)]);
      }).then(function () { if (hay('paso')) cierra(['paso']); return sigue() ? segunda(viejas) : null; }).then(function () { return poner(alFinal.filter(Boolean)); }).then(pendientes);
    }).then(function () {
      if (!E.eventos.length && (corte || E.ultimo)) throw corte || E.ultimo;
      GRUPOS.forEach(function (k) { ordena(E.grupos[k]); }); var rr = E.grupos.raro; E.sinRespuesta = !!rr && rr.fichas.map(ev).some(function (e) { return e && doc(e).de === 'cerca'; }) && !rr.fichas.map(ev).some(function (e) { return e && e.respuesta; }); cierra(GRUPOS); E.segundos = Math.round((Date.now() - t0) / 1000); E.fin = true; if (corte) E.limite = true; di(); return E;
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
    var mesa = gruposDe(E).reduce(function (l, k) { return l.concat(E.grupos[k].fichas); }, []).filter(function (i) { return !enHilo[i]; }).map(function (i) { return E.eventos.filter(function (y) { return y.id === i; })[0]; }).filter(Boolean);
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
    // Si el puzzle nombra a una autoridad por algo que hizo esos días, su respuesta también va.
    var nombra = h.some(function (x) { return doc(x.e).de === 'cerca' && !x.e.respuesta; }), suya = mesa.filter(function (e) { return e.respuesta; })[0]; if (nombra && suya && !h.some(function (x) { return x.e.respuesta; })) di('lados', suya, 'Tu puzzle nombra a una autoridad y le falta su respuesta, que está en la mesa.');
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
  var api = { gruposDe: gruposDe, investigar: investigar, revisar: revisar, lapso: lapso };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.ClioPeriodista = api;
})(typeof window !== 'undefined' ? window : this);

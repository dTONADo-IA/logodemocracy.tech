/* =========================================================
   Clío · El motor que busca
   investigar(o)   reúne lo que hay sobre un caso: el código busca, comprueba y copia. La IA solo hace dos cosas, y se pueden corregir:
                     1 buscar la prensa   2 entender (IA: tema y nombres)   3 registros y búsquedas propias del puzzle y del tema
                     4 clasificar (IA: a qué pregunta responde cada titular)   5 leer los hechos y sus fechas (clio-entrevista.js)
                   No decide qué es importante. Lo que se ofrece en cada pregunta sale de reglas fijas y responde la persona.
                   Que algo NO mencione el problema puede ser lo más interesante: las reuniones de lobby cercanas se ofrecen siempre.
     .mas(hacia)   más noticias: 'atras', 'adelante' o un mes ('2025-09'). Aquí cada investigación toma su propio sello.
     .pedido(t)    lo que la persona pide con sus palabras
   revisar(E, H)   cuando la persona ya armó su puzzle, el código revisa lo que se puede comprobar sin IA: fechas, lados, palabras y cifras.
   sello(E, R)     cuántas noticias revisó, de cuántos medios, de qué fechas y cuántas usó
   No usa la página: lo ocupan la pantalla (clio-fichas.js), las pruebas y el examen del instalador.
   La IA y las búsquedas están en el servidor (services/clio/periodista.js). Si algo falla se sigue con lo demás y se dice.
   ========================================================= */
(function (g) {
  'use strict';
  var nodo = typeof module !== 'undefined' && module.exports, Mesa = nodo ? require('./clio-mesa.js') : g.ClioMesa, Puzzles = nodo ? require('./clio-puzzles.js') : g.ClioPuzzles, Temas = nodo ? require('./clio-temas.js') : g.ClioTemas, Ent = nodo ? require('./clio-entrevista.js') : g.ClioEntrevista;
  var AMPLIACIONES = 12, TANDA = 5;
  function miles(n) { var p = String(n).split('.'); return p[0].replace(/\B(?=(\d{3})+$)/g, '.') + (p[1] ? ',' + p[1] : ''); }
  function bonito(t) { t = String(t || '').trim().replace(/(^|\s)S\.? A\.?$/i, '$1S.A.').replace(/ SOCIEDAD ANONIMA$/i, ' S.A.'); return /[a-záéíóúñ]{2}/.test(t) ? t : t.toLowerCase().replace(/[^\s\-()]+/g, function (w, i) { return i && /^(de|del|la|las|los|el|y|e|en|para)$/.test(w) ? w : /\./.test(w) || /^(spa|sa|ltda|cchc|sma|dga)$/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1); }); }
  function plata(n) { return '$' + (n >= 1e7 ? miles(Math.round(n / 1e6)) + ' millones' : n >= 1e6 ? miles(Math.round(n / 1e5) / 10) + ' millones' : miles(Math.round(n))); }
  function finDe(y, m) { return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); }
  var POR_PLATA = 'La Dirección de Presupuestos publica cada pago que registra el gobierno central: quién paga, a quién y por qué. Recibir plata del Estado es legal.';
  // Lo que dice Presupuesto Abierto, en piezas con su fecha. Lo usan la investigación rápida y la investigación a fondo.
  function piezasPagos(x) {
    var l = []; function pago(p) { l.push(p); }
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
    return l;
  }
  var dia = function (f) { return Date.parse(f + 'T12:00:00Z'); }, dias = function (a, b) { return Math.round((dia(b) - dia(a)) / 864e5); }, masDias = function (f, n) { return new Date(dia(f) + n * 864e5).toISOString().slice(0, 10); };
  // «casi 14 meses», «más de 3 años»: sin prometer más precisión que la que dan las fechas.
  function lapso(a, b, aprox) {
    var d = Math.abs(dias(a, b)), u = d < 60 ? [d, 'día', 'días'] : d < 720 ? [d / 30.44, 'mes', 'meses'] : [d / 365.25, 'año', 'años'], n = Math.floor(u[0]), r = u[0] - n, pre = '';
    if (d >= 60) { if (r > .85) { n++; pre = 'casi '; } else if (r > .1) pre = 'más de '; } if (aprox) { n = Math.max(1, Math.round(u[0])); pre = 'cerca de '; }
    return pre + n + ' ' + (n === 1 ? u[1] : u[2]);
  }
  function corto(p, ms) { return new Promise(function (ok, no) { var t = setTimeout(function () { ok(null); }, ms); p.then(function (x) { clearTimeout(t); ok(x); }, function (e) { clearTimeout(t); no(e); }); }); }

  // Un tope por minuto de la IA o un tropiezo se arreglan esperando: la pantalla sigue diciendo que trabaja y se pide una vez más.
  function conPaciencia(api, ruta, op, espera) {
    var dormir = espera || function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
    return api(ruta, op).catch(function (e) { var d = e && (e.data || e) || {}, s = d.motivo === 'minuto' ? Math.min(65, d.segundos || 30) : e && (e.status === 500 || e.status === 502 || e.status === 504) && d.motivo !== 'cuota' ? 4 : 0; if (!s) throw e; return dormir(s * 1000).then(function () { return api(ruta, op); }); });
  }
  // o: { api, pregunta, caso: { nombre, empresas }, puzzle, ley, ficha, hoy(n), aviso(E), sigue(), sanciones, previo }
  function gruposDe(E) { return Puzzles.tipo(E.puzzle).grupos.map(function (x) { return x[0]; }); }
  function investigar(o) {
    var T = Puzzles.tipo(o.puzzle), PQ = o.pais && window.ClioPaquetes ? window.ClioPaquetes.de(o.pais) : null, DIRECTAS = PQ ? ['datos'] : T.directas, GRUPOS = T.grupos.map(function (x) { return x[0]; }), F = o.ficha || {};
    var E = { puzzle: T.id, temas: [], sitios: {}, ley: o.ley || null, caso: o.puzzle === 'ley' && o.ley ? o.ley.titulo.replace(/[.\s]+$/, '').slice(0, 90) : o.caso && o.caso.nombre || '', empresas: o.puzzle === 'ley' ? [] : o.caso && o.caso.empresas || [], docs: [], eventos: [], grupos: {}, bandeja: [], comienzo: '', claves: {}, pedidos: [], tramos: [], ampliaciones: 0, busquedas: 0, consultas: 0, vistas: 0, noPude: [], fin: false };
    GRUPOS.forEach(function (k) { E.grupos[k] = { estado: 'espera', fichas: [], mas: [] }; });
    if (o.previo) E = o.previo;   // al recargar se retoma lo encontrado, sin gastar de nuevo
    var corte = null, ids = E.eventos.reduce(function (n, e) { return Math.max(n, +e.id.slice(1)); }, 0);
    function sigue() { return !corte && (!o.sigue || o.sigue()); }
    function di() {
      Object.keys(E.sitios).forEach(function (k) { E.sitios[k] = 0; });
      E.eventos.forEach(function (e) { var d = doc(e); if (d.clase && d.clase !== 'prensa') E.sitios[d.medio] = (E.sitios[d.medio] || 0) + 1; }); E.vistas = E.docs.length;
      if (o.aviso) o.aviso(E);
    }
    function ev(id) { return E.eventos.filter(function (e) { return e.id === id; })[0]; }
    function doc(e) { return E.docs[e.n] || {}; }
    function hay(k) { return GRUPOS.indexOf(k) >= 0 ? k : ''; }

    /* ---------- pedir ---------- */
    function paso(p, extra) {
      if (!sigue()) return Promise.resolve(null); E.consultas++; var c = { paso: p, puzzle: T.id, pregunta: o.pregunta, caso: E.caso }; for (var k in extra) c[k] = extra[k];
      return conPaciencia(o.api, '/periodista/paso', { method: 'POST', body: c }).catch(function (e) { if (e && e.status === 429) E.sinCupo = true; E.ultimo = e; return null; });
    }
    function guardarDocs(l, de) {
      var ya = E.docs.map(function (d) { return d.url; }), nuevos = [], v = (l || []).map(function (d) {
        var k = ya.indexOf(d.url); if (k >= 0) return E.docs[k]; d.n = E.docs.length; d.de = de; ya.push(d.url); E.docs.push(d); nuevos.push(d); return d; });
      nuevos.todos = v; return nuevos;
    }
    function buscar(tipo, extra) {
      if (!sigue()) return Promise.resolve([]); E.busquedas++; var C = E.claves;
      var c = { tipo: tipo, puzzle: T.id, pregunta: o.pregunta, caso: E.busca || E.caso, temas: E.temas, empresas: E.empresas, claves: { empresa: E.empresas[0] || '', faena: C.faena, lugar: C.lugar, organismo: C.organismo, materias: C.materias } }; if (!C.lugar && !C.organismo && !C.faena) delete c.claves; for (var k in extra) c[k] = extra[k];
      return corto(o.api('/periodista/buscar', { method: 'POST', body: c }), 45000).then(function (r) {
        if (!r) throw new Error('tarde'); (r.sitios || []).forEach(function (n) { if (!(n in E.sitios)) E.sitios[n] = 0; });
        // Cada búsqueda queda anotada para «Mira cómo se hizo».
        E.hechas = E.hechas || []; if (E.hechas.length < 24) E.hechas.push({ tipo: tipo, q: r.q || '', sitios: (r.sitios || []).slice(0, 14), trajo: (r.docs || []).slice(0, 14).map(function (d) { return { t: String(d.titulo || '').slice(0, 140), u: d.url }; }), fuera: (r.descartadas || []).slice(0, 12) });
        return guardarDocs(r.docs, tipo);
      }).catch(function (e) { E.noPude.push(tipo); if (e && e.status === 429) E.sinBusquedas = e.message; if (!/^(pedido|estudio|afecta)$/.test(tipo)) E.sinLeer = true; E.ultimo = e; var v = []; v.todos = []; return v; });
    }
    function sumar(e) { if (E.eventos.length >= 380) return null; ids++; e.id = 'E' + ids; var d = doc(e); e.clase = d.clase; e.medio = d.medio; E.eventos.push(e); return e; }
    function plano(t) { if (typeof window !== 'undefined' && window.ClioPuente && ClioPuente.ambiente()) t = ClioPuente.es(t); return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
    function palabras(t) { return plano(t).match(/[a-z0-9]{5,}/g) || []; }
    // La parte señalada: la empresa o, si no hay, el organismo a cargo.
    function senalados() { return E.empresas.length ? E.empresas : E.claves.organismo ? [E.claves.organismo] : []; }

    /* ---------- de una página a una pieza: titular original, frase copiada y fecha. Sin IA ---------- */
    var FUERTE = /formul|cargos|mult|sancion|orden|dicta|parali|inspec|fiscaliz|investig|indaga|clausur|revoc|suspend|decret|adjudic|auditor/i, HABLA = /respond|responde|acata|asegur|disculp|aclar|reconoc|lament|afirm|nieg|neg[óo]|descart|defiend|desmient|explic|justific|se[ñn]al|sostien|atribuy|admit|pid[ei]|"|“|«/i;
    var MUESTRA = /informe|detect|midi|medici|muestr|denunci|advirt|alert|inspecci|fiscaliz/i, CASTIGO = /cargos|mult[aó]|sancion|clausur|conden/i;
    function pieza(d) {
      var t = String(d.titulo || '').replace(/\s+[|]\s+[^|]{2,40}$/, '').replace(/\s+[|]\s+[^|]{2,40}$/, '').replace(/\s+[-–]\s+(La Tercera|Meganoticias|CIPER Chile|El Mostrador|Fundación Terram)$/, ''), s = senalados()[0] || '', i = inicio(), aut = d.clase === 'oficial' || /superintend|contralor|fiscal|ministeri|tribunal|corte|gobierno|municip|\b(SMA|DGA|CNE|SEC|CMF|FNE)\b/i.test(t);
      // Por un ministerio habla su ministro; por una superintendencia, su superintendente.
      var voz = s.match(/^(ministerio|subsecretar[ií]a|superintendencia) (de.*)$/i), cargo = voz && plano(t).search(new RegExp('^(?:el |la )?(?:' + { m: 'ministr[oa]', s: /^super/i.test(voz[1]) ? 'superintendent[ea]' : 'subsecretari[oa]' }[voz[1][0].toLowerCase()] + ') ' + plano(voz[2]).replace(/[^a-z ]/g, '')));
      var p = s ? plano(t).indexOf(plano(s)) : -1; if (p < 0 && cargo === 0) p = 0; var f = t.search(FUERTE), habla = p >= 0 && p < 45 && HABLA.test(t) && (f < 0 || p < f) && !/:\s*(la |el )?(fiscal|sma|superint|contralor|tribunal|corte|gobierno)/i.test(t) && !/(^|\s)(a|al|contra|de|del|con|por|sobre|en|ante)\s+(la\s+|el\s+)?(minera\s+|empresa\s+)?$/.test(plano(t).slice(0, p));
      // «Gerente de Los Bronces vincula…», «CEO de Anglo American aclara…»: también habla la parte señalada.
      if (d.clase === 'ong') habla = false; else if (!habla && s && /^(el |la )?(gerent|ceo|presidente ejecutiv|vocer|ejecutiv|director[a]? ejecutiv)/i.test(t) && senalados().concat(E.claves.faena || []).some(function (x) { return x && plano(t).slice(0, 70).indexOf(plano(x)) >= 0; })) habla = true;
      var tipo = d.clase === 'estudio' ? 'estudio' : habla ? 'version' : i && dias(d.fecha, i.ini) >= 30 && MUESTRA.test(t) && !CASTIGO.test(t) ? 'aviso' : aut && f >= 0 ? 'accion' : 'hecho';
      return sumar({ n: d.n, que: t, cita: d.frase || t, titular: !d.frase, visto: true, quien: tipo === 'version' ? s : '', tipo: tipo, etapa: d.etapa || '', ini: d.fecha, fin: d.anio ? d.fecha.slice(0, 4) + '-12-31' : d.fecha, publicada: !d.anio, anio: !!d.anio, dice: d.clase === 'prensa' && /no un estudio/.test(d.porque || '') ? d.porque : '' });
    }
    function piezas(l) { return l.filter(function (d) { return d.titulo && d.titulo.length > 20 && !/https?:|\.pdf/i.test(d.titulo) && !E.eventos.some(function (e) { return e.n === d.n && e.tipo !== 'inicio'; }); }).map(pieza).filter(Boolean); }

    /* ---------- dónde va y cuánto pesa ---------- */
    // Cuándo empezó: la fecha que dan las fuentes (clio-entrevista.js). Si no hay, la primera noticia reciente, y se dice que es eso.
    function inicio() {
      if (E.comienzo) return { ini: E.comienzo, fin: E.comienzo };
      var f = E.docs.filter(function (d) { return d.de === 'prensa' && d.clase === 'prensa' && d.confirmada && !d.anio && dias(d.fecha, o.hoy(0)) < 150; }).map(function (d) { return d.fecha; }).sort()[0]; return f ? { ini: f, fin: f, aprox: true } : null;
    }
    function pesa(e) {
      var d = doc(e), pal = palabras(o.pregunta + ' ' + E.caso + ' ' + (E.claves.lugar || '')), t = plano(e.que + ' ' + e.cita), n = pal.filter(function (w, i) { return pal.indexOf(w) === i && t.indexOf(w.slice(0, 7)) >= 0; }).length;
      return Math.min(n, 4) * .6 + (d.clase === 'registro' ? 3 : d.clase === 'oficial' ? 2.5 : d.clase === 'estudio' ? 1.5 : d.clase === 'ong' ? .6 : 0) + (d.confirmada ? .6 : 0) + (FUERTE.test(e.que) ? .8 : 0) + (e.tipo === 'version' ? 1 : 0) + (d.nombra ? .5 : 0) - (/se re[uú]ne con|particip[óo] en|visit[óo]|homenaje|invita a/i.test(e.que) ? 3 : 0) - (d.orden || 0) / 12 - Math.min(2.5, Math.max(0, dias(e.ini, o.hoy(0)) / 365.25 - 3) * .5);
    }
    function porPeso(a, b) { return pesa(b) - pesa(a); }
    var JUNTA = /reuni[oó]|reuniones|audiencia|encuentro con/i, AUTORIDAD = /ministr|subsecretari|seremi|superintendent|alcald|gobernador|diputad|senador/i;
    // A qué pregunta responde. Primero reglas; si no alcanzan, lo que propuso la IA. Lo que no responde a ninguna queda en «Más noticias».
    function casaDe(e) {
      if (e.tema) return e.tema === 'reunion' ? hay('raro') || hay('reuniones') : e.tema === 'afecta' ? hay('afecta') : ''; if (e.grupo && hay(e.grupo)) return e.grupo;
      var d = doc(e), i = inicio(), c = i ? i.ini : o.hoy(45), antes = dias(e.fin || e.ini, c) >= 30, t = e.que + ' ' + e.cita, emp = E.empresas.some(function (n) { return plano(e.que).indexOf(plano(n)) >= 0; });
      if (e.tipo === 'estudio') return hay('estudio'); if (hay('raro') && emp && JUNTA.test(e.que) && AUTORIDAD.test(e.que)) return 'raro'; if (e.tipo === 'version') return hay('responde') || hay('lados');
      if (hay('aviso') && antes && (e.tipo === 'aviso' || d.de === 'antes' && !CASTIGO.test(e.que) && MUESTRA.test(e.que))) return 'aviso';
      if (T.id === 'control' && (e.tipo === 'accion' || d.clase === 'oficial')) return 'control';
      if (T.id === 'dinero' && /decret|resoluci[oó]n|licitaci[oó]n|trato directo|convenio|adjudic|aprob[oó]|decidi|contralor|auditor/i.test(t) && !/recib/i.test(e.que)) return 'decide';
      if (T.id === 'dinero' && /recib|proveedor|contrat|transfer|pag[oóa]|ganan|utilidad/i.test(t) && /\$|millon|mil |UF|%/i.test(t)) return 'recibe';
      // Los pasos, los votos y las reuniones de una ley salen de los registros, no de lo que la IA crea que calza.
      if (T.id === 'ley' && /camino|votos|reuniones/.test(e.propone || '') && d.clase !== 'registro') return hay('lados');
      if (e.propone && hay(e.propone) && !(e.propone === 'aviso' && !antes) && !(e.propone === 'responde' && dias(e.ini, o.hoy(0)) > 1100)) return e.propone;
      return d.clase === 'ong' ? '' : hay(T.va[d.de]) || hay('paso') || hay('lados');
    }
    // La misma noticia en cinco medios es una sola pieza.
    function repetida(e, l) { return l.some(function (y) { return y !== e && !(e.clase === 'registro' && y.clase === 'registro') && Math.abs(dias(y.ini, e.ini)) < 6 && Mesa.igual(y.que || y.cita, e.que || e.cita); }); }
    // Una noticia vieja solo sirve si es un aviso, una sanción o un estudio. En una ley, si habla de esa ley.
    // Lo que pasó hace mucho rara vez explica lo de hoy, y una noticia tiene que nombrar lo que se preguntó: con «Cenabast» llegaba un convenio de listas de espera, y con «la cuenta de la luz», un apunte de 2001.
    var CLAVE = (plano(o.pregunta).match(/[a-z0-9]{3,}/g) || []).filter(function (w) { return !/^(las|los|del|que|por|con|una|uno|para|como|cuenta|sobre|entre|desde|compra|compras|chile|pais|nuevo|nueva|caso|tema|problema|publico|publicos|publica|publicas)$/.test(plano(w)); }).map(function (w) { return plano(w).slice(0, 6); });
    function vigente(e) {
      var d = doc(e), a = dias(e.ini, o.hoy(0)) / 365.25; if (d.clase === 'registro' || e.reservada || e.sancion) return true;
      if (T.id === 'ley') return !(d.clase === 'estudio' && E.rumbo && E.rumbo.ingreso && dias(e.ini, E.rumbo.ingreso) / 365.25 > 10);
      return a <= (d.clase === 'estudio' ? 10 : T.id === 'dinero' ? 6 : 8);
    }
    function delAsunto(e) { var d = doc(e); if (d.clase !== 'prensa' || !CLAVE.length || T.id === 'ley') return true; var t = plano([e.que, e.cita, d.titulo].join(' ')), otros = palabras([E.caso, E.claves.lugar, E.claves.faena, E.claves.empresa].concat(E.empresas, E.claves.materias || []).join(' ')).map(function (w) { return plano(w).slice(0, 7); }); return CLAVE.concat(otros).some(function (w) { return new RegExp('(^|[^a-z0-9])' + w).test(t); }); }
    function sirve(e) { if (!vigente(e) || !delAsunto(e)) return false; var d = doc(e); return T.id === 'ley' ? d.clase === 'registro' || tratan(e) : !(dias(e.ini, o.hoy(0)) > 1100 && d.clase === 'prensa' && !(e.tipo === 'aviso' || CASTIGO.test(e.que))); }
    // Los registros oficiales y las reuniones cercanas se ofrecen por regla, antes que las noticias.
    function reservar(l, tope) { l.filter(Boolean).forEach(function (e, i) { if (i < (tope === undefined ? 9 : tope)) e.reservada = true; }); di(); }

    /* ---------- registros que no gastan IA (o casi) ---------- */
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
    // El registro escribe todo en mayúsculas, y a veces una dirección web donde va el nombre de la organización.
    function autoridad(t) { var x = String(t || '').split(':').map(function (y) { return y.trim(); }); if (x.length < 3) return persona(t); var org = bonito(x.slice(2).join(':')).replace(/^Subsecretaria /, 'Subsecretaría '); return x[0] + ' (' + (/^ministr/i.test(x[1]) ? 'ministra o ministro, ' : '') + org + ')'; }
    function partes(t) { return String(t || '').split(/\s[-|]\s|;/).map(function (x) { return x.trim(); }).filter(function (x) { return x && !/https?:|www\.|\.cl\//i.test(x) && !/^(n\/?a|no aplica|no informa|sin informaci[oó]n|ning[uú]n[oa]?|s\/?i|-+|\.+)$/i.test(x); }); }
    function quienes(z) { var l = partes(z.representados), org = l.length; if (!org) l = partes(z.asistentes); if (!l.length) return ['Una organización', false]; l = l.map(bonito).filter(function (x, i, y) { return y.indexOf(x) === i; }); return [l.slice(0, 2).join(' y ').slice(0, 120), l.length > 1]; }
    function persona(t) { return String(t || '').split(/\s[-|]\s|;/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 2).join(', ').slice(0, 110); }
    function docLobby(r, titulo) { var n = E.docs.push({ titulo: titulo, url: 'https://www.infolobby.cl/Ficha/Audiencia/' + r.id, medio: 'Registro de lobby', clase: 'registro', porque: 'Las autoridades deben anotar con quién se reúnen y de qué hablan. Reunirse es legal.', fecha: r.fecha, confirmada: true, abierta: true, orden: 0 }) - 1; E.docs[n].n = n; return n; }
    // Regla fija: si la parte señalada se reunió con una autoridad cerca del comienzo, la reunión se ofrece siempre. La IA no la ve ni la puede sacar.
    // Sin una empresa identificada, igual importa quién fue a hablar con el organismo: antes, con Cenabast, no se preguntaba nada.
    function lobbyDe(org) {
      var tem = palabras([o.pregunta, (E.claves.materias || []).join(' ')].join(' ')).filter(function (w, n, z) { return z.indexOf(w) === n && !/^(compra|compras|contaminacion|publico|publicos|publica|chile|problema)$/.test(w) && plano(org).indexOf(w) < 0; }).slice(0, 4);
      return corto(conPaciencia(o.api, '/lobby/empresa?organismo=1&nombre=' + encodeURIComponent(org) + '&temas=' + encodeURIComponent(tem.join(',')) + '&fecha=' + o.hoy(180) + '&dias=180'), 45000).catch(function () { return null; }).then(function (x) {
        if (!x) { E.noPude.push('lobby'); return; } if (x.copia) E.copiaLobby = x.copia; var v = {}, l = (x.audiencias || []).filter(function (y) { var k = y.representados || y.asistentes; if (y.fecha > o.hoy(0) || !k || v[k]) return false; v[k] = 1; return true; });
        reservar(l.slice(0, 3).map(function (y) { var q = quienes(y); return sumar({ n: docLobby(y, 'Reunión con ' + org), grupo: hay('raro') || hay('reuniones') || hay('decide') || GRUPOS[0], visto: true, reunion: true, cita: y.materia || 'Sin motivo escrito en el registro', que: q[0] + (q[1] ? ' se reunieron con ' : ' se reunió con ') + autoridad(y.autoridad), dice: x.sin_tema ? 'El motivo escrito no menciona tu tema.' : '', quienes: y.asistentes || '', quien: '', tipo: 'hecho', ini: y.fecha, fin: y.fecha }); }), 2);
      });
    }
    function lobby() {
      if (DIRECTAS.indexOf('lobby') < 0 || T.id === 'ley') return Promise.resolve(); if (!('Registro de lobby' in E.sitios)) E.sitios['Registro de lobby'] = 0;
      if (!E.empresas.length) return E.claves.organismo ? lobbyDe(E.claves.organismo) : Promise.resolve();
      return Promise.all(E.empresas.slice(0, 2).map(function (nom) {
        var i = inicio(), centro = i && !i.aprox && dias(i.ini, o.hoy(0)) > 170 ? i.ini : o.hoy(180);
        return corto(conPaciencia(o.api, '/lobby/empresa?nombre=' + encodeURIComponent(nom) + '&fecha=' + centro + '&dias=180'), 45000).catch(function () { return null; }).then(function (x) {
          if (!x) { E.noPude.push('lobby'); return []; } if (x.copia) E.copiaLobby = x.copia; var l = (x.reuniones || []).filter(function (y) { return y.fecha <= o.hoy(0); }), out = [];
          function lejos(y) { return Math.abs(dias(i.ini, y.fecha)) + (dias(i.ini, y.fecha) < 0 ? 4 : 0); }   // a igual distancia, primero la posterior
          var cerca = i ? l.filter(function (y) { return Math.abs(dias(i.ini, y.fecha)) <= 21; }).sort(function (a, b) { return lejos(a) - lejos(b); }).slice(0, 3) : l.filter(function (y) { return menciona(y.materia); }).slice(-3);
          cerca.forEach(function (y) {
            var m = y.materia && menciona(y.materia);
            out.push(sumar({ n: docLobby(y, 'Reunión de ' + nom), grupo: hay('reuniones') || hay('raro') || 'control', visto: true, cita: y.materia || 'Sin motivo escrito en el registro', que: nom + ' se reunió con ' + autoridad(y.con), quien: '', tipo: 'hecho', reunion: true, menciona: !!m, quienes: y.quienes || '', ini: y.fecha, fin: y.fecha }));
          });
          // El registro abierto llega con semanas de retraso: si no trae nada posterior al comienzo, se dice.
          if (i && dias(i.ini, o.hoy(0)) < 90 && !l.some(function (y) { return dias(i.ini, y.fecha) > 0; })) E.lobbyAtrasado = true;
          var resto = l.filter(function (y) { return cerca.indexOf(y) < 0; }), u = resto[resto.length - 1];
          if (u) out.resto = sumar({ n: docLobby(u, 'Reuniones de ' + nom), grupo: hay('reuniones') || hay('raro') || hay('control') || 'paso', visto: true, cita: u.materia || 'Sin motivo escrito en el registro', que: nom + ' registra ' + (l.length >= 200 ? 'más de 200' : l.length) + (l.length === 1 ? ' reunión' : ' reuniones') + ' de lobby en un año', quien: '', tipo: 'hecho', lobby: resto.slice(-8).reverse(), ini: u.fecha, fin: u.fecha });
          return out;
        });
      })).then(function (l) { var a = [].concat.apply([], l).filter(Boolean), r = l.map(function (x) { return x.resto; }).filter(Boolean); reservar(a, 3); r.forEach(function (e) { e.sobra = true; }); if (E.lobbyAtrasado) return buscar('cerca').then(function (d) { piezas(d); di(); }); });
    }
    /* ---------- la plata del Estado, sin buscador ---------- */
    function pagos() {
      if (DIRECTAS.indexOf('pagos') < 0) return Promise.resolve(); E.sitios['Presupuesto Abierto'] = E.sitios['Presupuesto Abierto'] || 0;
      var org = E.claves.organismo && !/contralor|superint|fiscal|sernac|tribunal/i.test(E.claves.organismo) ? E.claves.organismo : ''; if (!E.empresas.length && !org) return Promise.resolve();
      return corto(o.api('/periodista/dinero', { method: 'POST', body: { empresas: E.empresas.slice(0, 2), organismo: org, otros: E.claves.otros || [] } }), 58000).then(function (x) {
        if (!x) throw new Error('tarde'); var out = [];
        function pago(p) { var n = E.docs.push({ titulo: p.que, url: p.url || x.url, medio: p.medio || 'Presupuesto Abierto', clase: 'registro', porque: p.porque || POR_PLATA, fecha: p.f, confirmada: true, abierta: true, orden: 0 }) - 1; E.docs[n].n = n; var e = sumar({ n: n, grupo: p.g, visto: true, que: p.que, cita: p.cita, dice: p.dice || '', pagos: p.pagos, quien: '', tipo: p.tipo || 'hecho', ini: p.f, fin: p.f }); if (e) out.push(e); }
        piezasPagos(x).forEach(pago);
        if ((x.sin || []).length && !(x.empresas || []).length) E.sinPagos = x.sin.join(', ');
        if (x.organismo_estado) { E.pagosDe = { quien: x.organismo_buscado, falla: x.organismo_estado === 'no_respondio', url: (x.organismo_detalle || {}).url || '' }; if (E.pagosDe.falla) E.noPude.push('pagos'); }
        reservar(out, 4);
      }).catch(function (e) { E.noPude.push('pagos'); });
    }
    /* ---------- cifras propias del tema ---------- */
    function datos() {
      var l = E.temas.reduce(function (a, t) { return a.concat((PQ ? PQ.temas[t] : Temas.tema(t) || {}).datos || []); }, []).filter(function (x) { return x !== 'sanciones'; }); if (l.indexOf('desempleo') >= 0 && /j[oó]ven|juvenil|juventud/i.test(o.pregunta)) l.unshift('desempleo_juvenil'); if (!l.length || T.id === 'ley') return Promise.resolve();
      return corto(o.api('/periodista/datos', { method: 'POST', body: { datos: l, lugar: E.claves.lugar || '' } }), 20000).then(function (r) {
        if (!r) throw new Error('tarde'); if ((r.fallas || []).length) E.noPude.push('datos');
        reservar((r.datos || []).map(function (x) { var n = E.docs.push({ titulo: x.que, url: x.url, medio: x.medio, clase: 'registro', porque: x.porque, fecha: x.fecha, confirmada: true, abierta: true, orden: 0 }) - 1; E.docs[n].n = n; return sumar({ n: n, grupo: hay('afecta') || 'paso', visto: true, que: x.que, cita: x.cita, dice: x.dice, quien: '', tipo: 'hecho', anio: !!x.anio, ini: x.fecha, fin: x.anio ? x.fecha.slice(0, 4) + '-12-31' : x.fecha }); }), 1);
      }).catch(function () { E.noPude.push('datos'); });
    }
    /* ---------- el Congreso, sin buscador ---------- */
    // De qué trata la ley, en pocas palabras propias. «Glaciares» a secas también trae paseos en barco: tiene que hablarse de una ley.
    function temaLey() { return palabras((E.ley && E.ley.titulo || '') + ' ' + (E.materias || []).join(' ')).filter(function (w, n, z) { return z.indexOf(w) === n && !/^(sobre|modifica|modificar|establece|proyecto|codigo|diversos|cuerpos|legales|materia|materias|normas|proteccion|protege|proteger|regula|nacional|chile|publico|publica|publicos|sistema|derecho|derechos|reforma|constitucional|crea|elimina|requisito|estar|general|nuevo|nueva|objeto|efecto|determinar|casos|indica)$/.test(w); }).slice(0, 4); }
    // Con el tema que comparten los proyectos parecidos, un texto tiene que tocar dos palabras: «vehículos eléctricos» no es «tarifas eléctricas».
    function nucleo() { return (E.temaLey || []).map(function (w) { return plano(w).slice(0, 7).replace(/[aeios]+$/, ''); }).filter(function (w) { return w.length > 3; }); }
    function tocaTema(t) { t = plano(t); return nucleo().filter(function (w) { return t.indexOf(w) >= 0; }).length; }
    function delProyecto(t) { t = plano(t); if (nucleo().length > 2 && t.indexOf(E.ley.boletin) < 0) return tocaTema(t) >= 2 && /(^|[^a-z])(ley|leyes|boletin|mocion|proyecto|congreso|senado|senador|diputad|camara|gobierno|ministr|tarifa)/.test(t); return t.indexOf(E.ley.boletin) >= 0 || temaLey().some(function (w) { w = w.slice(0, 9); return new RegExp('(^|[^a-z])(ley|leyes|boletin|mocion|tramitacion|senado|camara de diputad[a-z]*)([^a-z]).{0,70}' + w + '|' + w + '.{0,50}[^a-z](ley|boletin|mocion|tramitacion|senado|camara de diputad[a-z]*)([^a-z]|$)').test(t); }); }
    function tratan(e) { var d = doc(e); if (!E.ley) return true; if (/estudio|ong/.test(d.clase)) return nucleo().length > 2 ? tocaTema(d.titulo + ' ' + (d.texto || '')) >= 2 : temaLey().some(function (w) { return plano(d.titulo).indexOf(w.slice(0, 8)) >= 0; }); return delProyecto(e.cita) || delProyecto(d.titulo); }
    // Los trámites, en palabras de todos los días.
    var DICE = [[/ingreso/i, 'Alguien presentó el proyecto.'], [/segundo informe/i, 'Una comisión lo revisó otra vez, con los cambios propuestos.'], [/comisi[oó]n mixta/i, 'La Cámara y el Senado no se pusieron de acuerdo y buscaron un texto común.'], [/informe/i, 'Un grupo de parlamentarios lo estudió y entregó su informe.'], [/urgencia/i, 'El Presidente pidió apurarlo.'], [/discusi[oó]n (general|[uú]nica)/i, 'Se debatió la idea completa del proyecto.'], [/discusi[oó]n particular/i, 'Se revisó artículo por artículo.'],
      [/promulgaci/i, 'El Presidente lo firmó como ley.'], [/publicaci/i, 'Se publicó: desde ahí es ley.'], [/veto|observaciones/i, 'El Presidente propuso cambios de última hora.'], [/oficio/i, 'Una cámara avisó lo que decidió.'], [/tribunal constitucional/i, 'Se revisó si respeta la Constitución.']];
    // Por qué no hay más: un proyecto que quedó en su ingreso no es el final. Se dice hasta dónde llegó y qué pasó con otros sobre lo mismo.
    function rumbo(x, h, v, sen) {
      var b = x.meta && x.meta.estado_fuentes && x.meta.estado_fuentes.bcn, u = h[h.length - 1], q = E.rumbo = { ley: x.ficha && x.ficha.ley || '', pasos: h.length, ingreso: h[0].fecha, ultimo: u.fecha, votos: v.length, quieto: !(x.ficha && x.ficha.ley) && !E.esLey && h.length < 3 && !v.length, bcn: b === 'error' ? 'falla' : '', senado: sen ? '' : 'falla', otros: E.otros || [] };
      var cam = x.meta && x.meta.estado_fuentes && x.meta.estado_fuentes.camara; q.copia = /^copia/.test(cam || ''); if (q.copia) { q.quieto = false; if (E.noPude.indexOf('camara') < 0) E.noPude.push('camara'); }
      if (!v.length) E.sinVotos = cam === 'copia_parcial' ? 'La Cámara no respondió ahora. Muestro la ficha guardada de este proyecto, que no incluye votaciones: vuelve a intentarlo más tarde para saber si se votó.' : !sen ? 'La Biblioteca del Congreso, que publica las votaciones del Senado, no respondió. La Cámara no registra ninguna. Vuelve a intentarlo más tarde: no puedo decirte que no haya.' : q.quieto ? 'No hay votaciones porque este proyecto no llegó a votarse en la sala. En los registros abiertos solo aparece su ingreso.' : h[0].fecha < '2004' ? 'La Cámara y la Biblioteca del Congreso no registran votaciones de este proyecto. Las del Senado están publicadas desde 2004, así que las anteriores pueden faltar.' : 'Pregunté a la Cámara y a la Biblioteca del Congreso, y ninguna registra una votación en la sala. Puede haber avanzado solo en comisión, o haberse votado junto con otro proyecto.';
    }
    // Los otros proyectos sobre lo mismo son piezas que la persona puede poner en su historia. Se dice que tratan del tema, no que uno reemplazó al otro.
    function hermanos() {
      var l = (E.otros || []).filter(function (y) { return y.votado; }).slice(0, 2); if (!l.length) return Promise.resolve();
      return Promise.all(l.map(function (y) { return corto(o.api('/expediente/' + encodeURIComponent(y.boletin)), 30000).catch(function () { return null; }).then(function (x) {
        var f = x && x.ficha || {}, n = Math.abs(y.dias), x0 = E.rumbo && E.rumbo.ingreso || y.ingreso, url = f.fuente && f.fuente.humano || 'https://www.camara.cl/legislacion/ProyectosDeLey/proyectos_ley.aspx'; y.ley = f.ley || ''; y.publicada = f.fecha_publicacion || ''; if (!sigue()) return;
        var d = E.docs.push({ titulo: y.titulo, url: url, medio: 'Cámara de Diputadas y Diputados', clase: 'registro', porque: 'Es otro proyecto sobre el mismo tema. El registro no dice si uno reemplazó al otro.', fecha: y.publicada || y.votado, confirmada: true, abierta: true, orden: 0 }) - 1; E.docs[d].n = d;
        var e = sumar({ n: d, grupo: 'camino', visto: true, hermano: y.boletin, que: 'Otro proyecto sobre lo mismo, el boletín ' + y.boletin + (y.ley ? ', terminó como la Ley ' + y.ley : ', sí llegó a votarse'), cita: y.titulo, dice: 'Entró ' + (n ? (n < 60 ? n + (n === 1 ? ' día ' : ' días ') : lapso(y.dias < 0 ? y.ingreso : x0, y.dias < 0 ? x0 : y.ingreso) + ' ') + (y.dias < 0 ? 'antes' : 'después') + ' que el tuyo.' : 'el mismo día que el tuyo.') + ' El registro no dice si el tema siguió por ahí: es una pregunta que puedes hacer.', quien: '', tipo: 'hecho', ini: y.publicada || y.votado, fin: y.publicada || y.votado }); if (E.rumbo && E.rumbo.quieto) reservar([e], 1);
      }); }));
    }
    function parecidas() { return corto(o.api('/periodista/ley/' + encodeURIComponent(E.ley.boletin)), 9000).catch(function () { return null; }).then(function (r) { E.otros = r && r.hermanas || []; E.temaLey = r && r.tema || []; if (E.temaLey.length > 2) E.busca = E.temaLey.slice(0, 5).join(' '); }); }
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
        elegidas.sort(function (a, b) { return a.fecha.localeCompare(b.fecha); }).forEach(function (y) { var w = pieza(y.fecha, y.camara === 'Senado' ? /bcn\.cl/.test(y.fuente && y.fuente.humano || '') ? 'Biblioteca del Congreso' : 'Senado' : 'Cámara de Diputadas y Diputados', y.fuente && y.fuente.humano || 'https://www.camara.cl', 'votos', (y.camara || 'La Cámara') + ': ' + y.si + ' a favor, ' + y.no + ' en contra' + (y.abst ? ' y ' + y.abst + (y.abst === 1 ? ' abstención' : ' abstenciones') : '') + (y.resultado ? ' (' + String(y.resultado).toLowerCase() + ')' : ''), String(y.tema || y.tipo || 'Votación del proyecto').slice(0, 260), y.camara === 'Senado' ? 'La Biblioteca del Congreso publica cómo votó cada senador en la sala.' : 'Registra cómo se votó en la sala.'); if (!w) return; w.distintos = (y.nominal || []).filter(function (z) { return z.voto !== (y.si >= y.no ? 'Si' : 'No'); }).slice(0, 20).map(function (z) { return z.nombre + ' (' + (z.voto === 'Si' ? 'a favor' : z.voto === 'No' ? 'en contra' : z.voto.toLowerCase()) + ')'; }); if (y.sin_atribuir) w.sinNombre = y.sin_atribuir; out.push(w); });
        reservar(out.filter(function (e) { return e && e.grupo === 'votos'; }), 2); rumbo(x, h, v, sen);
        var P2 = E.temaLey && E.temaLey.length > 2 ? E.temaLey.slice(0, 4) : temaLey();
        // El registro se pregunta por un año: el del final y, si el proyecto es largo, el de su primera votación o el de su mitad.
        var u = h[h.length - 1].fecha, centros = [u > o.hoy(170) ? o.hoy(170) : u], otro = v.length ? v.map(function (y) { return y.fecha; }).sort()[0] : h[Math.floor(h.length / 2)].fecha; if (Math.abs(dias(otro, centros[0])) > 360) centros.push(otro);
        return Promise.all(centros.map(function (f) { return corto(conPaciencia(o.api, '/lobby?temas=' + encodeURIComponent([E.ley.boletin].concat(P2).join(',')) + '&fecha=' + f + '&dias=180'), 45000).catch(function () { return null; }); })).then(function (ys) {
          if (ys.every(function (y) { return !y; })) E.noPude.push('lobby'); ys.forEach(function (y) { if (y && y.copia) E.copiaLobby = y.copia; });
          var veces = {}, a = [].concat.apply([], ys.map(function (y) { return y && y.temas && y.temas.audiencias || []; })).filter(function (z, i, y) { return cerca(z) && y.map(function (w) { return w.id; }).indexOf(z.id) === i; });
          function cerca(z) { var m = z.materia || ''; z.directa = plano(m).indexOf(E.ley.boletin) >= 0 || delProyecto(m) && /(^|[^a-z])(ley|boletin|proyecto de ley|mocion)/.test(plano(m)); if (z.directa) return true; if (nucleo().length < 3 || tocaTema(m) < 2) return false;
            // Que diga «energía» y «clientes» no basta: un vendedor de estufas también lo dice. Tiene que hablar de reglas o precios, con el Congreso o con el organismo del tema.
            var q = plano(z.autoridad), congreso = /diputad|senad|congreso/.test(q); return /(^|[^a-z])(ley|leyes|tarifa|precio|cobro|regulacion|normativa|reglamento|decreto|licitacion|mercado|costos? de)/.test(plano(m)) && (congreso || /ministeri|subsecretar|superintend|comision/.test(q) && nucleo().some(function (w) { return q.indexOf(w) >= 0; })); }
          function cercania(z) { return Math.min.apply(null, h.map(function (t) { return Math.abs(dias(z.fecha, t.fecha)); })); }
          a = a.sort(function (p, q) { return (q.directa ? 1 : 0) - (p.directa ? 1 : 0) || cercania(p) - cercania(q); }).filter(function (z) { var k = z.representados || z.id; veces[k] = (veces[k] || 0) + 1; return veces[k] <= 2; });
          return reservar(a.slice(0, 5).map(function (z) {
            var c = h.slice().sort(function (p, q) { return Math.abs(dias(z.fecha, p.fecha)) - Math.abs(dias(z.fecha, q.fecha)); })[0], d = dias(z.fecha, c.fecha);
            return sumar({ n: docLobby(z, 'Reunión de lobby'), grupo: 'reuniones', visto: true, reunion: true, quienes: z.asistentes || '', dice: z.directa ? '' : 'Trata del mismo tema, pero no nombra este proyecto. Es una pista, no una prueba.', cita: z.materia || 'Sin motivo escrito en el registro', que: (function (q) { return q[0] + (q[1] ? ' se reunieron con ' : ' se reunió con '); })(quienes(z)) + autoridad(z.autoridad) + (Math.abs(d) < 31 ? ', ' + (d === 0 ? 'el mismo día de un trámite' : Math.abs(d) + (Math.abs(d) === 1 ? ' día ' : ' días ') + (d > 0 ? 'antes' : 'después') + ' de un trámite') : ''), quien: '', tipo: 'hecho', ini: z.fecha, fin: z.fecha });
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
        var x = r && r.ficha || {}; if (!r) E.sinEntender = true;
        // Lo que corrigió la persona manda sobre lo que entendió la IA.
        ['empresa', 'organismo', 'lugar'].forEach(function (k) { if (F[k] !== undefined) x[k] = F[k]; }); E.temas = F.temas && F.temas.length ? F.temas : x.temas && x.temas.length ? x.temas : Temas.reconocer(tema);
        if (!x.organismo && F.organismo === undefined) x.organismo = PQ ? window.ClioPaquetes.organismo(PQ.id, E.temas, tema) : Temas.organismo(E.temas, tema); E.claves = x; if (T.id === 'ley') return;
        if (F.empresa !== undefined) E.empresas = F.empresa ? [F.empresa] : []; else if (x.empresa && !E.empresas.length) E.empresas = [x.empresa];
        var c = Ent.comienzos(E)[0]; E.comienzo = c ? c.x.f : ''; di();
      });
    }
    function candidatas() { var v = []; return E.eventos.filter(function (e) { return !e.hecho && doc(e).clase !== 'registro' && sirve(e); }).sort(porPeso).filter(function (e) { if (repetida(e, v)) return false; v.push(e); return true; }); }
    function limpio(e) { var x = {}; ['id', 'n', 'cita', 'que', 'quien', 'tipo', 'ini', 'fin', 'anio', 'mes', 'publicada', 'clase', 'medio'].forEach(function (k) { if (e[k] !== undefined) x[k] = e[k]; }); return x; }
    // La IA solo dice a qué pregunta responde cada titular. No ordena, no descarta y no ve los registros ni las reuniones.
    function clasificar() {
      var l = candidatas().slice(0, 34); if (!l.length) return Promise.resolve();
      return paso('clasificar', { candidatas: l.map(limpio), senalados: senalados(), grupos: T.grupos.map(function (x) { return { id: x[0], pregunta: x[1] }; }) }).then(function (r) { if (!r) { E.sinIA = true; return; } Object.keys(r.grupos || {}).forEach(function (id) { var e = ev(id); if (e) e.propone = r.grupos[id]; }); });
    }
    // Se leen los hechos, cada pieza va a su pregunta y todo lo publicado queda además en «Más noticias».
    function ubicar() {
      Ent.hechos(E, { sumar: sumar, hoy: o.hoy }); E.eventos.forEach(function (e) { e.peso = Math.round(pesa(e) * 100) / 100; e.casa = sirve(e) ? casaDe(e) : ''; });
      // Si una reunión ya está contada con su fecha, el titular de esa misma página no se ofrece otra vez.
      var yaR = E.eventos.filter(function (e) { return e.tema === 'reunion'; }).map(function (e) { return e.ini; }); E.eventos.forEach(function (e) { var d = doc(e); if (!e.hecho && e.casa === 'raro' && d.texto && Ent.fechas(d.texto, d.fecha).some(function (f) { return yaR.indexOf(f.f) >= 0; })) e.sobra = true; });
      var v = E.bandeja.map(ev).filter(Boolean); candidatas().forEach(function (e) { if (E.bandeja.indexOf(e.id) < 0 && !repetida(e, v)) { v.push(e); E.bandeja.push(e.id); } });
    }
    function cierra() { GRUPOS.forEach(function (k) { E.grupos[k].estado = (T.id === 'ley' && /camino|votos|reuniones/.test(k) ? E.noPude.indexOf('congreso') >= 0 : E.sinLeer) ? 'falla' : 'nada'; }); Ent.reparte(E, o.camino && o.camino()); }
    // De una ley se averigua primero su tema: con el título legal completo casi no se encuentra prensa.
    var antesLey = T.id === 'ley' && E.ley ? parecidas() : Promise.resolve();
    var listo = antesLey.then(function () { return Promise.all([buscar('prensa'), T.id === 'ley' && E.ley ? congreso().then(hermanos) : null]); }).then(function (x) {
      var l = x[0]; return entender(l).then(function () {
        piezas(l); di(); if (!sigue()) return null; var i = inicio(), viejas = l.map(function (d) { return d.fecha; }).sort();
        return Promise.all(T.busca.map(function (b) { return buscar(b, b === 'antes' ? { hasta: i ? i.ini : viejas[0] || o.hoy(45) } : null).then(function (d) { piezas(d); di(); }); }).concat([DIRECTAS.indexOf('sanciones') >= 0 ? sanciones() : null, lobby(), pagos(), datos()]));
      });
    }).then(function () {
      // «¿A quién le afecta?» también se responde con estudios. Si los que llegaron no lo dicen, se busca una vez más.
      if (!sigue() || !hay('afecta') || !E.docs.length || Ent.midieron(E)) return null; return buscar('afecta').then(function (d) { piezas(d); di(); });
    }).then(function () { return clasificar(); }).then(function () {
      if (!E.eventos.length && (corte || E.ultimo)) throw corte || E.ultimo;
      ubicar(); cierra(); var f = E.docs.filter(function (d) { return d.de === 'prensa' && d.clase === 'prensa' && !d.anio; }).map(function (d) { return d.fecha; }).sort(); // «Más atrás» tiene que retroceder de verdad: parte desde el comienzo, no desde la primera noticia leída.
      E.tramos = [{ desde: [f[0] || o.hoy(60), E.comienzo || o.hoy(0)].sort()[0], hasta: o.hoy(0) }]; E.tramo = 0;
      E.segundos = Math.round((Date.now() - t0) / 1000); E.fin = true; di(); return E;
    });

    /* ---------- más atrás, más adelante ---------- */
    function pedirNoticias(desde, hasta) { E.busquedas++; return o.api('/periodista/noticias', { method: 'POST', body: { pregunta: o.pregunta, puzzle: T.id, caso: E.busca || E.caso, claves: { empresa: E.empresas[0] || '', lugar: E.claves.lugar || '' }, desde: desde, hasta: hasta } }); }
    function mas(hacia) {
      var A = E.tramos[E.tramo] || { desde: o.hoy(60), hasta: o.hoy(0) }, hoy = o.hoy(0), a, b; if (E.ampliando) return Promise.resolve(null);
      if (E.ampliaciones >= AMPLIACIONES) return Promise.resolve({ tope: true });
      if (/^\d{4}-\d\d$/.test(hacia)) { a = hacia + '-01'; b = finDe(+hacia.slice(0, 4), +hacia.slice(5)); } else if (hacia === 'adelante') { a = masDias(A.hasta, 1); b = masDias(A.hasta, 90); } else { b = masDias(A.desde, -1); a = masDias(A.desde, -90); }
      if (b > hoy) b = hoy; if (a > hoy || a > b) return Promise.resolve({ fin: true }); E.ampliando = hacia; E.ampliaciones++; di();
      function llega(r, x, y) { var l = guardarDocs(r.docs, 'noticias'), n = piezas(l), v = E.eventos.filter(function (e) { return n.indexOf(e) < 0; }), sirven = n.filter(function (e) { if (repetida(e, v)) return false; v.push(e); return true; }); E.bandeja = sirven.map(function (e) { e.peso = pesa(e); e.casa = casaDe(e); return e.id; }).concat(E.bandeja); Ent.reparte(E, o.camino && o.camino()); return { n: sirven.length, desde: x, hasta: y, ids: sirven.map(function (e) { return e.id; }), aviso: r.aviso || '' }; }
      return pedirNoticias(a, b).then(function (r) { var z = llega(r, a, b); if (z.n || !/atras|adelante/.test(hacia)) return z;
        // En esos tres meses no hubo nada: se mira un año entero antes de decir que no se encontró.
        var c = hacia === 'atras' ? masDias(a, -275) : a, d = hacia === 'atras' ? a : masDias(b, 275); if (d > hoy) d = hoy; if (hacia === 'adelante' && d <= b) return z; return pedirNoticias(c, d).then(function (r2) { return llega(r2, hacia === 'atras' ? c : a, hacia === 'atras' ? b : d); });
      }).then(function (z) { E.tramos.push({ desde: z.desde, hasta: z.hasta, n: z.n }); E.tramo = E.tramos.length - 1; E.ampliando = ''; E.ultimaTanda = z; di(); return z; }, function (e) { E.ampliando = ''; E.ampliaciones--; di(); throw e; });
    }
    function pedido(texto) {
      var p = { texto: texto, estado: 'espera', fichas: [] }; E.pedidos.push(p); di();
      return buscar('pedido', { pedido: texto }).then(function (l) {
        piezas(l); var pal = palabras(texto), v = [], n = (l.todos || l).map(function (d) { return E.eventos.filter(function (e) { return e.n === d.n; })[0]; }).filter(function (e) { return e && !repetida(e, v) && v.push(e); }); n.forEach(function (e) { if (e.casa === undefined) { e.peso = pesa(e); e.casa = casaDe(e); } });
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
  function enMotor(t) { return typeof window !== 'undefined' && window.ClioPuente && ClioPuente.ambiente() ? ClioPuente.es(t) : String(t || ''); }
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
      else if (u === 'ala' && (dias(a.fin || a.ini, b.ini) > 45 || dias(b.fin || b.ini, a.ini) > 45)) di('fecha', b, 'Las uniste con «Al mismo tiempo», pero sus fechas están a más de un mes y medio de distancia. Quizás calza mejor «Después».');
      else if (u === 'poreso') di('logica', b, 'Uniste estas dos piezas con «por eso». Que una venga después de la otra no prueba que la haya causado. ¿Qué pieza lo demuestra?');
    }
    h.forEach(function (x) { if (x.e.publicada && !doc(x.e).confirmada) di('fecha', x.e, 'No pude confirmar la fecha de esta pieza. Abre el original antes de usarla como «antes» o «después».'); });
    // Lados
    var ver = h.some(function (x) { return x.e.tipo === 'version'; }), otra = mesa.filter(function (e) { return e.tipo === 'version'; })[0];
    if (!ver) { if (otra) di('lados', otra, 'En tu puzzle falta la respuesta de la parte señalada, y está entre las opciones que no elegiste.'); else if (E.fin && E.grupos.responde && E.grupos.responde.estado === 'nada') di('lados', null, 'No encontramos qué responde la parte señalada. Dilo cuando lo cuentes: falta escuchar un lado.'); }
    if (h.length > 1 && h.every(function (x) { return x.e.tipo === 'version'; })) di('lados', null, 'Todas tus piezas son la versión de una de las partes. Agrega una que la ponga a prueba.');
    var medios = {}; h.forEach(function (x) { medios[x.e.medio] = 1; }); if (h.length > 1 && Object.keys(medios).length === 1) di('lados', h[0].e, 'Todo tu puzzle viene de una sola fuente. Busca otra que lo confirme.');
    else if (h.length > 1 && h.every(function (x) { return x.e.clase === 'prensa'; })) { var of = mesa.filter(function (e) { return e.clase === 'oficial' || e.clase === 'registro'; })[0]; if (of) di('lados', of, 'Tu puzzle se apoya solo en la prensa. Entre las opciones que no elegiste hay un documento que podría confirmarlo.'); }
    // Palabras
    var m = enMotor(veo).match(CERTEZA), citas = h.map(function (x) { return enMotor(x.e.cita); }).join(' '); if (m && !new RegExp(m[2].slice(0, 6), 'i').test(citas)) di('palabra', (h.filter(function (x) { return DUDA.test(enMotor(x.e.cita)); })[0] || {}).e, 'Escribiste una palabra que tus piezas no dicen. Unos cargos o una denuncia no significan que alguien sea culpable.', m[2]);
    m = veo.match(CAUSA); if (m && !out.some(function (x) { return x.tipo === 'logica'; })) di('logica', null, 'Dices que una cosa causó la otra. ¿Cuál de tus piezas lo demuestra?', m[2]);
    m = veo.match(ABSOLUTO); if (m) di('palabra', null, 'Esta palabra no deja espacio a excepciones. ¿Tus piezas alcanzan para decirla?', m[2]);
    h.forEach(function (x) { if (DUDA.test(enMotor(x.e.cita)) && /presunt|habr[ií]a|podr[ií]a|supuest/i.test(enMotor(x.e.cita)) && !DUDA.test(enMotor(veo)) && !out.some(function (y) { return y.tipo === 'palabra'; })) di('palabra', x.e, 'Esta fuente no lo da por seguro: usa palabras como «presunto» o «habría». Cuida que se note cuando lo cuentes.'); });
    // Cifras que la persona escribió y no están en sus piezas. Los números chicos y los lapsos («13 meses») son cuentas suyas.
    var fuente = h.map(function (x) { return x.e.cita + ' ' + x.e.que + ' ' + x.e.ini.replace(/-/g, ' '); }).join(' ').replace(/(\d)\.(?=\d{3})/g, '$1');
    (veo.replace(/(\d)\.(?=\d{3})/g, '$1').match(/\d+(,\d+)?(?!\d)(?!\s*(día|mes|año|semana|ficha))/g) || []).filter(function (n) { return n.length > 1 && fuente.indexOf(n) < 0; }).slice(0, 1).forEach(function (n) { di('cifra', null, 'Este número no aparece en ninguna de tus piezas. ¿De dónde salió?', n); });
    // Para quién
    var gente = H.publico === 'familia' || H.publico === 'vecinos' || H.publico === 'redes', sig = (veo.match(/\b(SMA|DGA|CNE|SEC|SEA|CGR|UTA|UTM|RCA|INDH|SISS|MMA|MOP|FNE|CMF|PIB|IPC)\b/) || [])[0];
    if (gente && sig) di('publico', null, 'Quien te escuche puede no saber qué significa esta sigla. Dilo con palabras.', sig);
    if (h.length > 6 && gente) di('publico', null, 'Son muchas piezas para contarlo en una conversación. ¿Cuáles tres no pueden faltar?');
    if (h.length === 2) di('publico', null, 'Con dos piezas tienes una coincidencia. Una tercera puede convertirla en una historia: ¿qué pasó entre medio?');
    var f = h.map(function (x) { return x.e; }).filter(function (e) { return firme(e, doc) && e.tipo !== 'estudio'; }).sort(function (a, b) { return a.ini.localeCompare(b.ini); }), p = f[0], q = f[f.length - 1];
    if (p && q && dias(p.fin || p.ini, q.ini) > 60 && !/\d+ (mes|año)|un año|(19|20)\d\d/.test(veo)) di('tiempo', null, 'No lo mencionaste y puede ser lo más importante. Entre tu primera y tu última pieza pasaron:', lapso(p.ini, q.ini, p.anio || p.mes || q.mes || q.anio));
    var orden = ['sospecha', 'fecha', 'lados', 'logica', 'palabra', 'cifra', 'tiempo', 'publico'], n = {};
    return out.filter(function (x) { n[x.tipo] = (n[x.tipo] || 0) + 1; return n[x.tipo] <= 2; }).sort(function (a, b) { return orden.indexOf(a.tipo) - orden.indexOf(b.tipo); }).slice(0, 7);
  }
  function firme(e, doc) { return !e.publicada || doc(e).confirmada; }
  var api = { gruposDe: gruposDe, investigar: investigar, revisar: revisar, sello: sello, lapso: lapso, dias: dias, AMPLIACIONES: AMPLIACIONES, conPaciencia: conPaciencia, TANDA: TANDA, piezasPagos: piezasPagos, POR_PLATA: POR_PLATA };
  if (nodo) module.exports = api; else g.ClioPeriodista = api;
})(typeof window !== 'undefined' ? window : this);

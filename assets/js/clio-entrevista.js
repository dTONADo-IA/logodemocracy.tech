/* =========================================================
   Clío · La entrevista
   El motor hace las preguntas y ofrece alternativas sacadas de las fuentes; la persona responde; la IA no elige qué es importante.
     oraciones(t)          las frases de una página, sin menús ni avisos del sitio
     hechos(E, m, hoy)     busca en lo ya leído las frases que cuentan un hecho con su fecha: cuándo empezó, quién avisó, qué reunión hubo y a
                           quién afecta. Cada una queda como una pieza con la fecha DEL HECHO, no la de la noticia. No usa IA ni busca de nuevo.
     preguntas(E)          las preguntas de este puzzle. La de estudios aparece solo si se encontró uno.
     categoria(clase)      las tres clases de fuente: oficial, investigación y noticia
     alternativas(E, k, H) hasta cuatro, primero las oficiales y sin marcar una favorita, y las demás en «mas». H.desde: dónde parte la historia
                           de la persona; cambia lo que se ofrece después.
     reparte(E, H)         deja en E.grupos lo que se ofrece en cada pregunta
   Las reglas de aquí se cuentan en «Cómo funciona Clío» (#como): si cambian, hay que cambiarlas también allá.
   ========================================================= */
(function (g) {
  'use strict';
  var nodo = typeof module !== 'undefined' && module.exports, Mesa = nodo ? require('./clio-mesa.js') : g.ClioMesa, Puzzles = nodo ? require('./clio-puzzles.js') : g.ClioPuzzles, TOPE = 4;
  var MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], M = '(' + MES.join('|') + '|setiembre)';
  function plano(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function dia(f) { return Date.parse(f + 'T12:00:00Z'); }
  function dias(a, b) { return Math.round((dia(b) - dia(a)) / 864e5); }

  // Las tres clases de fuente. Toda investigación consulta las tres, y las oficiales se muestran primero.
  var CATEGORIAS = [['oficial', 'Fuentes oficiales'], ['investigacion', 'Investigación'], ['noticia', 'Noticias']];
  function categoria(clase) { return /oficial|registro/.test(clase) ? 'oficial' : clase === 'estudio' ? 'investigacion' : 'noticia'; }
  function balance(E) { var b = { oficial: 0, investigacion: 0, noticia: 0 }; E.docs.forEach(function (d) { b[categoria(d.clase)]++; }); return b; }

  /* ---------- frases y fechas ---------- */
  var MENU = /(lunes|martes|mi[ée]rcoles|jueves|viernes|s[áa]bado|domingo) \d{1,2} (de )?[a-z]+,? \d{4}|streaming|tu cuenta|\{\{|doctype|haga check|resumen generado|ver resumen|suscr[ií]b|newsletter|lee tambi[ée]n|te puede interesar|derechos reservados|# /i;
  function oraciones(t) {
    return String(t || '').replace(/([^A-ZÁÉÍÓÚÑ][.!?…]["”»)]?)\s+(?=[¿¡"“«(]?[A-ZÁÉÍÓÚÑ0-9])/g, '$1\n').split('\n').map(function (x) {
      // «…y Puchuncaví. general de la ENAP desde el 6 de agosto…» son dos trozos pegados: el segundo es el resto de otra frase, y su fecha también.
      var c = x.match(/^(.{45,}?[a-záéíóúñ]{4,}[.])\s+(?=[a-záéíóúñ]{4,}\s)/); return (c && !/(aprox|incl|ej)[.]$/i.test(c[1]) ? c[1] : x).trim();
    })
      .filter(function (x) { return x.length > 45 && x.length < 480 && /^[¿¡"“«(]?[A-ZÁÉÍÓÚÑ0-9]/.test(x) && /[.!?…"”»)]$/.test(x) && !/\.\.\.$/.test(x) && !MENU.test(x); });
  }
  // Las fechas escritas en una frase. Sin año, es la última vez que hubo ese día antes de publicarse.
  function fechas(t, publicada) {
    var futuro = /proxim[oa]s? |a partir del|(?:comenz|empez|inici|entr|permit|implement|realiz)ara|sera (?:el|en|a partir)|tendra|se aplicara|antes de(?:l)? /, out = [], x = plano(t), m, re = new RegExp('(\\d{1,2})(?: y (?:el )?\\d{1,2})? de ' + M + '(?:,? de[l]? (?:ano )?(\\d{4}))?|(?:^|[^a-z])' + M + ',? de[l]? (?:ano )?(\\d{4})', 'g');
    while ((m = re.exec(x))) {
      var mes = MES.indexOf((m[2] || m[4]).replace('setiembre', 'septiembre')) + 1, a = +(m[3] || m[5] || 0), d = m[1] ? +m[1] : 0, mm = (mes < 10 ? '0' : '') + mes, dd = (d < 10 ? '0' : '') + (d || 1); if (m[1] && (d < 1 || d > 31)) continue;
      // «El próximo 1 de septiembre», escrito en agosto, todavía no pasa: no es septiembre del año anterior.
      if (!a && (+publicada.slice(0, 4)) + '-' + mm + '-' + dd > publicada && futuro.test(x)) continue;
      if (!a) { a = +publicada.slice(0, 4); if (a + '-' + mm + '-' + dd > publicada) a--; } var f = a + '-' + mm + '-' + dd; if (f > publicada || a < 1990 || isNaN(dia(f))) continue;
      out.push({ f: f, mes: !d, i: m.index, j: re.lastIndex });
    }
    return out;
  }

  /* ---------- qué cuenta una frase ---------- */
  var EMPIEZA = /comenz|empez|(?:^|[^a-z])inici(?:o|ad[oa]s?|aron)(?![a-z])|se origin|estall|primer[oa]? (?:derrame|episodio|descarga|brote|caso|corte|falla|incidente|filtracion|alza|dia|emergencia|vertimiento)|(?:incident|derrame|emergencia|accidente|explosion|incendio|corte|vertimiento)[^.]{0,40}(?:registrad|ocurrid)|desde (?:el|la (?:madrugada|noche|manana) del) (?:pasado )?\d/g;
  // Empezar una investigación, una obra o una temporada no es el comienzo del problema.
  var OTRO = /investigacion|procedimiento|sancionatori|proceso|obras?|construccion|inspeccion|fiscalizacion|suspension|paralizacion|temporada|plazo|implement|iniciativa|programa|beneficio|cobertura|vigencia|operaciones|periodo de|querella|catastro|elabora/;
  var AVISA = /denunci|advirti|advert|alert|detect|observo|constat|tomo muestras|informe|reclam/, CASTIGA = /cargos|mult[ao]|sancion|clausur|conden/, REUNE = /reuni(?:o|on|eron)(?![a-z])|audiencia|encuentro|recibio (?:en|a)|se junt/g, AUTORIDAD = /ministr|subsecretari|seremi|superintendent|alcald|gobernador|diputad|senador|presidente de la republica/;
  // A quién le afecta: grupos de personas, no organismos ni empresas.
  var QUIENES = [['Agricultores y regantes', 'agricult|regantes|hortaliz|cultivos|campesin|cosechas'], ['Vecinos y comunas', 'vecin|habitantes|pobladores|santiaguin|barrios|comunas del|municipios de'], ['Usuarios de un servicio', 'usuari|agua potable|suministro|consumidor|clientes|cuentas de'], ['Pacientes', 'pacient|enferm[oa]s|listas? de espera'], ['Niños y estudiantes', 'ninos|ninas|escolares|estudiantes|alumn|apoderad'], ['Trabajadores', 'trabajador|empleos|despid|sindicat'], ['Familias', 'familias|hogares|jefas de hogar'], ['Personas mayores', 'adult[oa]s mayores|personas mayores|jubilad|pensionad'], ['Pequeños negocios', 'pymes|comerciantes|locatarios|feriantes'], ['Personas migrantes', 'migrantes'], ['Víctimas', 'victimas|fallecid|heridos'], ['Animales y naturaleza', 'peces|cisnes|patos|fauna|biodiversidad|humedal']].map(function (q) { return [q[0], new RegExp('(?:^|[^a-z])(?:' + q[1] + ')')]; });
  var DANO = /afect|en riesgo|riesgo para|riesgos? |sin agua|perd(?:id|er|ier)|danad|danos|dejaron de|perjudic|muer|esper(?:a|an|ando)(?![a-z])|paraliz|no (?:eran|son) aptas|amenaz|falta de|sin acceso|racionamiento|desalojad|sin techo|comprometer/g, LEGAL = /cargos|uta\b|sanci|tranque|procedimiento|querell|estabilidad|articulo|fiscaliz/;

  function doc(E, e) { return E.docs[e.n] || {}; }
  function ev(E, id) { return E.eventos.filter(function (e) { return e.id === id; })[0]; }
  function raices(E) { return plano([E.caso, E.claves.lugar, E.claves.faena, E.empresas.join(' ')].join(' ')).match(/[a-z0-9]{5,}/g) || []; }
  function toca(E, t) { var x = plano(t); return raices(E).some(function (w) { return x.indexOf(w.slice(0, 8)) >= 0; }) || /emergencia|crisis|contingencia|situacion|problema|conflicto|derrame/.test(x); }
  // La frase nombra el caso, o cuenta algo de un organismo en una página sobre el caso. Un pleito entre dos personas no es el comienzo de un problema público.
  function delCaso(E, t, d) { var x = plano(t); if (/(demand|denunci|querell)[^.]{0,30}(?:desalojo|contra un (?:ocupante|vecino|arrendatario)|restituir)/.test(x)) return false; return raices(E).some(function (w) { return x.indexOf(w.slice(0, 8)) >= 0; }) || toca(E, t + ' ' + d.titulo) && (FISCALIZA.test(x) || /emergencia|crisis|contingencia|situacion|conflicto|derrame/.test(x)); }
  // La fecha que va con la palabra: la que está más cerca, a no más de 90 letras.
  function junto(fs, i) { return fs.map(function (f) { return [f.i >= i ? f.i - i : (i - f.j) * 1.5, f]; }).filter(function (x) { return x[0] >= 0 && x[0] < 90; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; })[0]; }
  function busca(re, t) { var l = [], m; re.lastIndex = 0; while ((m = re.exec(t))) { l.push(m.index); if (re.lastIndex === m.index) re.lastIndex++; } return l; }
  // Varios medios cuentan el mismo hecho: queda la mejor fuente y se dice quién más lo cuenta.
  function agrupa(l, llave) {
    var g = {}; l.forEach(function (x) { var k = llave(x); (g[k] = g[k] || []).push(x); });
    return Object.keys(g).map(function (k) {
      var v = g[k].sort(function (a, b) { return b.p - a.p || a.t.length - b.t.length; }), medios = []; v.forEach(function (x) { if (medios.indexOf(x.d.medio) < 0) medios.push(x.d.medio); }); var of = v.filter(function (y) { return y.d.clase === 'oficial'; })[0]; if (of) medios = [of.d.medio].concat(medios.filter(function (y) { return y !== of.d.medio; }));
      return { x: v[0], n: v.map(function (y) { return y.d.n; }), medios: medios, p: medios.length + (v.some(function (y) { return y.d.clase === 'oficial'; }) ? 2 : 0) };
    }).sort(function (a, b) { return b.p - a.p || a.x.f.localeCompare(b.x.f); });
  }
  function peso(d, t) { return (d.clase === 'oficial' ? 1 : 0) + (/^(por|para|sin embargo|ademas|en este|en ese|dich|est[ae] |es[ae] |asimismo|cabe|tambien|segun indico|considerando|junto con)/.test(plano(t)) ? 0 : 1) + (t.length < 250 ? 2 : t.length < 330 ? 1 : 0) + (toca.E && raices(toca.E).some(function (w) { return plano(t).indexOf(w.slice(0, 8)) >= 0; }) ? 1 : 0); }

  /* ---------- los hechos que ya están en lo leído ---------- */
  function leidos(E, clases) { return E.docs.filter(function (d) { return d.texto && (!d.anio || d.clase === 'estudio' && clases) && d.fecha && (!clases || clases.test(d.clase)); }); }
  // Una frase larga se corta alrededor de su fecha, sin cambiar una palabra. Los puntos suspensivos dicen que sigue.
  function recorta(t, f) {
    if (t.length < 270) return t; var a = 0, b = t.length, cortes = busca(/, |; | tras | en el marco /g, t).filter(function (n) { return n < f.i - 38 && n > f.i - 190; }), n0 = cortes[cortes.length - 1]; if (f.j > 230 && n0 !== undefined) a = n0 + (/[,;]/.test(t[n0]) ? 2 : 1);
    if (b - a > 270) { var fin = t.slice(f.j).search(/[,;.]/); if (fin >= 0 && f.j + fin - a < 300) b = f.j + fin; } return (a ? '… ' : '') + t.slice(a, b).trim() + (b < t.length ? '…' : '');
  }
  // Cuándo empezó: todas las fechas que las fuentes dan como comienzo. No se vota la verdad: se ordena por documento oficial y por cuántos la dan.
  function comienzos(E) {
    var l = []; toca.E = E;
    leidos(E).forEach(function (d) {
      oraciones(d.texto).forEach(function (t) {
        var x = plano(t), fs = fechas(t, d.fecha); if (!fs.length || !delCaso(E, t, d)) return;
        var i = busca(EMPIEZA, x).filter(function (n) { return !OTRO.test(x.slice(Math.max(0, n - 34), n + 32)) && !/(despues|antes|dias) (de|del|desde) (la |el |lo )?(que )?$/.test(x.slice(Math.max(0, n - 24), n)); }).map(function (n) { return junto(fs, n); }).filter(function (f) { return f && !f.mes; })[0];
        if (i && dias(i.f, d.fecha) < 1100) l.push({ d: d, t: recorta(t, i), f: i.f, mes: false, p: peso(d, t) + (d.clase === 'oficial' ? 4 : 0) });
      });
    });
    return agrupa(l, function (x) { return x.f; });
  }
  function principal(E) { return E.comienzo || ''; }
  function avisos(E, antesDe) {
    var l = []; toca.E = E;
    leidos(E).forEach(function (d) {
      oraciones(d.texto).forEach(function (t) {
        var x = plano(t), i = x.search(AVISA), f = i >= 0 && junto(fechas(t, d.fecha), i); if (!f || CASTIGA.test(x) || !delCaso(E, t, d) || dias(f.f, antesDe) < 30 || dias(f.f, antesDe) > 1500) return;
        l.push({ d: d, t: t, f: f.f, mes: f.mes, p: peso(d, t) + (f.mes ? 0 : 1) });
      });
    });
    return agrupa(l, function (x) { return x.f.slice(0, 7); });
  }
  function reuniones(E) {
    var l = [], em = E.empresas.map(plano).filter(Boolean); if (!em.length) return []; toca.E = E;
    leidos(E, /prensa|oficial/).forEach(function (d) {
      if (!em.some(function (n) { return plano(d.titulo + ' ' + d.texto).indexOf(n) >= 0; })) return;
      oraciones(d.texto).forEach(function (t) {
        var x = plano(t); if (!AUTORIDAD.test(x) || !(em.some(function (n) { return x.indexOf(n) >= 0; }) || /representantes|ejecutivos/.test(x)) || /comision|sala del senado|sesion/.test(x)) return;
        var fs = fechas(t, d.fecha).filter(function (f) { return !f.mes; }), f = busca(REUNE, x).map(function (n) { return junto(fs, n); }).filter(Boolean)[0]; if (f) l.push({ d: d, t: t, f: f.f, p: peso(d, t) });
      });
    });
    return agrupa(l, function (x) { return x.f; });
  }
  function afectados(E) {
    var l = []; toca.E = E;
    leidos(E, /prensa|oficial|ong|estudio/).forEach(function (d) {
      if (d.clase === 'estudio' && dias(d.fecha, new Date().toISOString().slice(0, 10)) > 5500) return;   // un estudio de 2001 no dice a quién le afecta hoy
      if (d.clase !== 'estudio' && E.comienzo && dias(d.fecha, E.comienzo) > 30) return;
      oraciones(d.texto).forEach(function (t) {
        var x = plano(t), h = busca(DANO, x); if (!h.length || LEGAL.test(x)) return;
        QUIENES.forEach(function (q) { var n = x.search(q[1]); if (n < 0) return; var cerca = Math.min.apply(null, h.map(function (y) { return Math.abs(y - n); })); if (cerca > 130) return; l.push({ d: d, t: t, f: d.fecha, q: q[0], p: peso(d, t) + (/\d/.test(t) ? 1 : 0) + (cerca < 60 ? 2 : 0) + (/^[«"“]/.test(t) ? -1 : 0) + (toca(E, t) ? 1 : 0) }); });
      });
    });
    var usada = {}; return agrupa(l, function (x) { return x.q + (x.d.clase === 'estudio' ? '|e' : ''); }).filter(function (g) { if (usada[g.x.t]) return false; usada[g.x.t] = 1; return true; });
  }
  function midieron(E) { return afectados(E).some(function (g) { return g.x.d.clase === 'estudio'; }); }
  // m.sumar(pieza) agrega una pieza a E.eventos y le da su número.
  function hechos(E, m) {
    var ya = {}; E.eventos.forEach(function (e) { if (e.hecho) ya[e.tema + e.ini + (e.rotulo || '')] = e; });
    function pone(tema, tipo, g, extra) {
      var x = g.x, k = tema + x.f + (extra && extra.rotulo || ''), e = ya[k]; if (e) { e.tambien = g.medios.filter(function (y) { return y !== e.medio; }); e.apoyo = g.p; e.docsDe = g.n; return e; }
      e = { n: x.d.n, hecho: true, tema: tema, visto: true, que: '', cita: x.t, quien: '', tipo: tipo, ini: x.f, fin: x.f, apoyo: g.p, docsDe: g.n, tambien: g.medios.filter(function (y) { return y !== x.d.medio; }) }; if (x.mes) e.mes = true; if (x.d.anio) { e.anio = true; e.fin = x.f.slice(0, 4) + '-12-31'; }
      for (var j in extra) e[j] = extra[j]; return ya[k] = m.sumar(e);
    }
    function quienes() { afectados(E).slice(0, 7).forEach(function (g) { pone('afecta', 'hecho', g, { rotulo: g.x.q, publicada: true }); }); }
    if (E.puzzle === 'ley') { quienes(); return E; } var c = comienzos(E); E.comienzo = c[0] ? c[0].x.f : '';
    c.slice(0, 3).forEach(function (g) { pone('comienzo', 'inicio', g); });
    avisos(E, E.comienzo || m.hoy(45)).slice(0, 5).forEach(function (g) { pone('aviso', 'aviso', g); });
    reuniones(E).slice(0, 4).forEach(function (g) { pone('reunion', 'hecho', g, { reunion: true, contada: true }); });
    quienes(); return E;
  }

  /* ---------- las alternativas ---------- */
  function preguntas(E) { return Puzzles.tipo(E.puzzle).grupos.map(function (x) { return x[0]; }).filter(function (k) { return k !== 'estudio' || E.grupos.estudio && E.grupos.estudio.fichas.length; }); }
  var FAMILIA = [[/contralor/, 'contraloria'], [/cargos?(?![a-z])/, 'cargos'], [/clausur|paraliz|suspen/, 'detiene'], [/querell|fiscalia|ministerio publico|\bcde\b|defensa del estado/, 'justicia'], [/mult|sancion/, 'multa'], [/medidas|orden|dict/, 'medidas'], [/investig|indag/, 'investiga'], [/fiscaliz|inspec/, 'fiscaliza']];
  function familia(e) { var t = plano(e.que || e.cita); for (var i = 0; i < FAMILIA.length; i++) if (FAMILIA[i][0].test(t)) return FAMILIA[i][1]; return ''; }
  // Quien actúa va al principio del titular: «Contraloría amplía…» pesa más que «alcalde acude a Contraloría».
  var ACTUA = /^(?:la |el |los )?(?:sma|dga|seremi|superintend|contralor|direccion|ministeri|gobierno|fiscal|tribunal|corte|sernageomin|municip|consejo|camara|senado|comision|servicio|instituto|carabineros|pdi|ordenan|minsal|sernac)/;
  var FISCALIZA = /\b(?:dga|sma|direccion general|superintend|contralor|seremi|ministeri|municip|sernac|fiscal[ií]a)/;
  function distintas(l) { var v = []; return l.filter(function (e) { if (v.some(function (y) { return !(y.clase === 'registro' && e.clase === 'registro') && Math.abs(dias(y.ini, e.ini)) < 6 && Mesa.igual(y.que || y.cita, e.que || e.cita); })) return false; v.push(e); return true; }); }
  function enOrden(l) { return l.slice().sort(function (a, b) { return a.ini.localeCompare(b.ini); }); }
  // Dónde parte la historia para calcular distancias: lo que eligió la persona o, mientras no elija, el comienzo que dan las fuentes.
  function desde(E, H) { return H && H.desde || E.comienzo || ''; }
  function entremedio(E, H) { var a = H && H.desde, c = E.comienzo; if (!a || !c || dias(a, c) < 30) return []; var y = H.inicio && ev(E, H.inicio); return enOrden(E.eventos.filter(function (e) { return !(y && y.n === e.n) && e.ini >= a && e.ini < c && (e.casa === 'control' || (e.tema === 'aviso' || e.casa === 'aviso') && FISCALIZA.test(plano(e.que || e.cita))); })); }
  function alternativas(E, k, H) {
    var d0 = desde(E, H), c = E.comienzo, todos = E.eventos.filter(function (e) { return !e.pide && e.tipo !== undefined; }), l = todos.filter(function (e) { return e.casa === k; }), pri = [], P = function (e) { return (e.reservada ? 4 : 0) + (e.peso || 0); };
    function por(f) { return function (a, b) { return f(b) - f(a) || b.ini.localeCompare(a.ini); }; }
    if (k === 'paso' && E.puzzle === 'control') {
      var ini = todos.filter(function (e) { return e.tema === 'comienzo'; }).sort(por(function (e) { return e.apoyo; })), av = todos.filter(function (e) { return e.tema === 'aviso'; }).sort(por(function (e) { return e.apoyo; }));
      pri = ini.slice(0, 2).filter(function (e, n) { return !n || e.apoyo > 2; }).concat(av.slice(0, ini.length ? 2 : 3)); var viejas = enOrden(l.filter(function (e) { return !e.hecho && !e.anio; })); if (!ini.length) pri = pri.concat(distintas(viejas).slice(0, 2));
      l = ini.concat(av, viejas);
    } else if (k === 'aviso') {
      l = todos.filter(function (e) { return e.tema === 'aviso' || e.casa === 'aviso'; }).filter(function (e) { return e.id !== (H && H.inicio); });
      // El titular y la frase de una misma página son un solo aviso: queda la frase, que trae la fecha del hecho.
      l = l.filter(function (e) { return e.hecho || !todos.some(function (y) { return y.tema === 'aviso' && y.n === e.n && y.id !== e.id; }); });
      pri = distintas(l.slice().sort(por(function (e) { return (e.apoyo || 1) + (doc(E, e).clase === 'oficial' ? 2 : 0) + (e.hecho ? 0 : .5) + (e.peso || 0) / 10; })));
    } else if (k === 'control') {
      var en = l.filter(function (e) { return !d0 || e.ini >= d0; }), f = {}, V = function (e) { return (doc(E, e).clase === 'oficial' ? 3 : 0) + (ACTUA.test(plano(e.que)) ? 2 : 0); };
      enOrden(en).sort(function (a, b) { return V(b) - V(a); }).forEach(function (e) { var x = familia(e) || e.id; if (!f[x]) f[x] = e; });
      var PESO = { cargos: 9, detiene: 8, contraloria: 7, justicia: 6, multa: 6, medidas: 5, investiga: 3, fiscaliza: 3 }; pri = Object.keys(f).sort(function (a, b) { return (PESO[b] || 0) + V(f[b]) / 2 - (PESO[a] || 0) - V(f[a]) / 2 || P(f[b]) - P(f[a]); }).map(function (x) { return f[x]; });
      // Si la historia parte mucho antes del estallido, lo que se hizo (o no) entre medio es parte de la pregunta.
      var medio = entremedio(E, H); if (medio.length) { l = l.concat(medio); pri = medio.slice(0, 2).concat(pri.filter(function (e) { return medio.indexOf(e) < 0; })); }
      if (!pri.length) pri = l.slice().sort(por(P));
    } else if (k === 'raro' || k === 'reuniones' && E.puzzle !== 'ley') {
      var lejos = function (e) { if (!c) return 0; var n = dias(c, e.ini); return n < 0 ? -n * 1.5 + 6 : n; }; l = l.filter(function (e) { return !e.sobra; }).sort(function (a, b) { return lejos(a) - lejos(b); });
      var antes = 0; pri = l.filter(function (e) { return !e.lobby && (!c || dias(c, e.ini) >= 0 || antes++ < 1); }); if (!pri.length) pri = l;
    } else if (k === 'afecta') { pri = l.slice().sort(por(function (e) { return e.reservada ? 9 : e.apoyo || 0; }));
    } else pri = distintas(l.slice().sort(por(P)));
    var fila = pri.concat(l.filter(function (e) { return !e.sobra && !e.lobby && pri.indexOf(e) < 0; })); pri = pri.slice(0, TOPE); var C = function (e) { return categoria(doc(E, e).clase); };
    // Si hay fuentes de otra clase, al menos una se ofrece a la vista.
    if (k !== 'paso' || E.puzzle !== 'control') CATEGORIAS.forEach(function (c) {
      if (pri.some(function (e) { return C(e) === c[0]; })) return; var x = fila.filter(function (e) { return C(e) === c[0]; })[0]; if (!x) return; if (pri.length < TOPE) return void pri.push(x);
      for (var i = pri.length - 1; i >= 0; i--) if (pri.filter(function (e) { return C(e) === C(pri[i]); }).length > 1) { pri.splice(i, 1, x); return; }
    });
    // Primero lo oficial, después la investigación y al final las noticias; dentro de cada clase, por fecha. El comienzo va solo por fecha: es una línea de tiempo.
    var orden = enOrden(pri), ids = (k === 'paso' && E.puzzle === 'control' ? orden : CATEGORIAS.reduce(function (r, c) { return r.concat(orden.filter(function (e) { return C(e) === c[0]; })); }, [])).map(function (e) { return e.id; });
    return { ids: ids, mas: distintas(enOrden(l.concat(pri))).map(function (e) { return e.id; }).filter(function (i, n, z) { return ids.indexOf(i) < 0 && z.indexOf(i) === n; }).slice(-14) };
  }
  // «No encontré qué hizo la autoridad entre mayo de 2025 y noviembre de 2026»: solo cuando la historia de la persona parte antes.
  function hueco(E, k, H) { var a = H && H.desde, c = E.comienzo; return k === 'control' && a && c && dias(a, c) >= 30 && !entremedio(E, H).length ? { desde: a, hasta: c } : null; }
  function reparte(E, H) {
    Puzzles.tipo(E.puzzle).grupos.forEach(function (x) { var k = x[0], G = E.grupos[k], a = alternativas(E, k, H); G.fichas = a.ids; G.mas = a.mas; if (G.estado !== 'espera' && G.estado !== 'va') G.estado = a.ids.length ? 'listo' : G.estado === 'falla' ? 'falla' : 'nada'; });
    // Un acta «calla» el problema solo si la reunión fue después del comienzo.
    E.eventos.forEach(function (e) { if (e.reunion && !e.contada) e.silencio = !e.menciona && !!E.comienzo && e.ini >= E.comienzo; });
    return E;
  }
  var api = { CATEGORIAS: CATEGORIAS, categoria: categoria, balance: balance, oraciones: oraciones, fechas: fechas, comienzos: comienzos, hechos: hechos, midieron: midieron, preguntas: preguntas, alternativas: alternativas, hueco: hueco, reparte: reparte, desde: desde, TOPE: TOPE, QUIENES: QUIENES.map(function (q) { return q[0]; }) };
  if (nodo) module.exports = api; else g.ClioEntrevista = api;
})(typeof window !== 'undefined' ? window : this);

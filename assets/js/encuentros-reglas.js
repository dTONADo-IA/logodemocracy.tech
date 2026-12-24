/* Reglas de un encuentro entre una comunidad y una autoridad o empresa (función «encuentros»).
   Funciones puras, sin pantalla ni red: las mismas servirán en el servidor cuando haya cuentas reales.
   Los números son propuestas por confirmar con el primer cliente. */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica(); else raiz.LDEncuentros = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MIN_COMUNIDAD = 50, QUORUM = 0.5, DURACION_MS = 40 * 60000;
  var MARCAS = ['acuerdo', 'desacuerdo', 'pendiente'];
  // Quién puede hacer qué. Quien paga (la autoridad o empresa) no toca lo que plantea la comunidad.
  var PERMISOS = {
    aportar: ['comunidad'], votar: ['comunidad'], mandatar: ['comunidad'],
    aceptar: ['autoridad'], iniciar: ['representante'],
    decir: ['representante', 'autoridad'], confirmar: ['representante', 'autoridad'], proponer: ['representante', 'autoridad'],
    responder: ['representante', 'autoridad'], marcar: ['representante', 'autoridad'], terminar: ['representante', 'autoridad']
  };
  function fallo(texto) { var e = new Error(texto); e.regla = true; return e; }
  function exigir(e, accion, rol, etapa) {
    if (!PERMISOS[accion] || PERMISOS[accion].indexOf(rol) < 0) throw fallo('Quien ocupa este lugar no puede hacer eso.');
    if (e.etapa !== etapa) throw fallo('Eso no corresponde a esta etapa del encuentro.');
  }
  function texto(x, min, max, campo) {
    var t = String(x == null ? '' : x).trim();
    if (t.length < min) throw fallo(campo + ': escribe al menos ' + min + ' caracteres.');
    if (t.length > max) throw fallo(campo + ': máximo ' + max + ' caracteres.');
    return t;
  }
  function punto(e, id) { var p = e.puntos.filter(function (x) { return x.id === id; })[0]; if (!p) throw fallo('No encontramos ese punto.'); return p; }
  function otro(rol) { return rol === 'representante' ? 'autoridad' : 'representante'; }

  function crear(caso) {
    var e = JSON.parse(JSON.stringify(caso));
    e.etapa = 'antes'; e.mensajes = []; e.compromisos = []; e.aceptado = false; e.inicio = null; e.acta = null;
    e.puntos.forEach(function (p) {
      p.favor = p.favor || 0; p.contra = p.contra || 0; p.marcas = { representante: null, autoridad: null };
      if (!p.aportes || !p.aportes.length) throw fallo('Cada punto debe enlazar los aportes de donde sale.');
    });
    return e;
  }
  function aportar(e, rol, t) { exigir(e, 'aportar', rol, 'antes'); t = texto(t, 10, 600, 'Tu aporte'); e.aportes.push({ id: 'a' + (e.aportes.length + 1), texto: t, propio: true }); }
  // En la demostración, quien mira ocupa el lugar de una persona de la comunidad: un voto por punto, que puede cambiar.
  function votar(e, rol, id, favor) {
    exigir(e, 'votar', rol, 'antes'); var p = punto(e, id);
    if (p.mio != null) p[p.mio ? 'favor' : 'contra']--;
    p.mio = !!favor; p[favor ? 'favor' : 'contra']++;
  }
  function mandatar(e, rol, favor) {
    exigir(e, 'mandatar', rol, 'antes'); var m = e.mandato;
    if (m.mio != null) m[m.mio ? 'favor' : 'contra']--;
    m.mio = !!favor; m[favor ? 'favor' : 'contra']++;
  }
  function aprobado(e, v) { return v.favor + v.contra >= Math.ceil(e.comunidad.personas * QUORUM) && v.favor > v.contra; }
  function llevados(e) { return e.puntos.filter(function (p) { return aprobado(e, p); }); }
  function aceptar(e, rol) { exigir(e, 'aceptar', rol, 'antes'); e.aceptado = true; }
  function faltantes(e) {
    var f = [];
    if (e.comunidad.personas < MIN_COMUNIDAD) f.push('La comunidad debe tener al menos ' + MIN_COMUNIDAD + ' personas.');
    if (!aprobado(e, e.mandato)) f.push('La comunidad debe aprobar a quien la representa.');
    if (!llevados(e).length) f.push('La comunidad debe aprobar al menos un punto.');
    if (!e.aceptado) f.push('La autoridad debe aceptar las reglas.');
    return f;
  }
  function iniciar(e, rol, ahora) {
    exigir(e, 'iniciar', rol, 'antes'); var f = faltantes(e); if (f.length) throw fallo(f[0]);
    e.etapa = 'durante'; e.inicio = ahora;
  }
  function restante(e, ahora) { return Math.max(0, e.inicio + DURACION_MS - ahora); }

  // Hablan por turnos. Parte quien representa; desde ahí, cada parte cuenta qué entendió antes de responder.
  function turno(e) { var u = e.mensajes[e.mensajes.length - 1]; return u ? otro(u.de) : 'representante'; }
  function decir(e, rol, m, ahora) {
    exigir(e, 'decir', rol, 'durante');
    if (!restante(e, ahora)) throw fallo('Se cumplieron los 40 minutos. Pasen al cierre.');
    if (turno(e) !== rol) throw fallo('Es el turno de la otra parte.');
    var primero = !e.mensajes.length;
    var ent = primero ? null : texto(m.entiendo, 10, 800, 'Lo que entendiste'), t = texto(m.texto, 2, 1500, 'Tu mensaje');
    e.mensajes.push({ n: e.mensajes.length + 1, de: rol, entiendo: ent, texto: t, estado: primero ? null : 'pendiente' });
  }
  function confirmar(e, rol, n, ok) {
    exigir(e, 'confirmar', rol, 'durante'); var m = e.mensajes[n - 1];
    if (!m || m.de === rol || m.estado !== 'pendiente') throw fallo('No hay nada que confirmar.');
    m.estado = ok ? 'confirmado' : 'precisado';
  }
  function fechaValida(f, hoy) { return /^\d{4}-\d{2}-\d{2}$/.test(f || '') && !isNaN(Date.parse(f)) && new Date(f + 'T00:00:00Z').toISOString().slice(0, 10) === f && f > hoy; }
  // Un compromiso obliga a alguien y tiene fecha. Solo vale cuando la otra parte lo acepta.
  function proponer(e, rol, c, hoy) {
    exigir(e, 'proponer', rol, 'durante');
    var t = texto(c.texto, 10, 400, 'El compromiso');
    if (['representante', 'autoridad'].indexOf(c.cumple) < 0) throw fallo('Elige quién lo cumple.');
    if (!fechaValida(c.fecha, hoy)) throw fallo('Elige una fecha posterior a hoy.');
    e.compromisos.push({ n: e.compromisos.length + 1, texto: t, cumple: c.cumple, fecha: c.fecha, propone: rol, estado: 'propuesto' });
  }
  function responder(e, rol, n, ok) {
    exigir(e, 'responder', rol, 'durante'); var c = e.compromisos[n - 1];
    if (!c || c.propone === rol || c.estado !== 'propuesto') throw fallo('No hay un compromiso que responder.');
    c.estado = ok ? 'aceptado' : 'rechazado';
  }
  // Cada parte marca por separado cómo quedó cada punto. Hay acuerdo solo si ambas dicen lo mismo.
  function marcar(e, rol, id, marca) {
    exigir(e, 'marcar', rol, 'durante');
    if (MARCAS.indexOf(marca) < 0) throw fallo('Elige cómo quedó el punto.');
    if (llevados(e).indexOf(punto(e, id)) < 0) throw fallo('Ese punto no lo aprobó la comunidad.');
    punto(e, id).marcas[rol] = marca;
  }
  function resultado(p) {
    var r = p.marcas.representante, a = p.marcas.autoridad;
    if (!r || !a) return 'sin-marcar';
    return r === a ? r : 'distinto';
  }
  function terminar(e, rol) {
    exigir(e, 'terminar', rol, 'durante');
    if (llevados(e).some(function (p) { return resultado(p) === 'sin-marcar'; })) throw fallo('Antes de terminar, cada parte marca cómo quedó cada punto.');
    e.etapa = 'despues'; e.acta = acta(e);
  }
  // Una sola acta para las dos partes y la comunidad. También dice lo que no resultó.
  function acta(e) {
    var ps = llevados(e), de = function (r) { return ps.filter(function (p) { return resultado(p) === r; }).map(function (p) { return p.texto; }); };
    return {
      acuerdos: de('acuerdo'), desacuerdos: de('desacuerdo'), pendientes: de('pendiente'),
      distintos: ps.filter(function (p) { return resultado(p) === 'distinto'; }).map(function (p) { return { texto: p.texto, representante: p.marcas.representante, autoridad: p.marcas.autoridad }; }),
      noLlevados: e.puntos.filter(function (p) { return ps.indexOf(p) < 0; }).map(function (p) { return p.texto; }),
      compromisos: e.compromisos.filter(function (c) { return c.estado === 'aceptado'; }).map(function (c) { return { texto: c.texto, cumple: c.cumple, fecha: c.fecha }; }),
      sinAceptar: e.compromisos.filter(function (c) { return c.estado !== 'aceptado'; }).map(function (c) { return c.texto; }),
      malentendidos: e.mensajes.filter(function (m) { return m.estado === 'precisado'; }).length,
      paga: e.paga, personas: e.comunidad.personas
    };
  }
  return { MIN_COMUNIDAD: MIN_COMUNIDAD, QUORUM: QUORUM, DURACION_MS: DURACION_MS, PERMISOS: PERMISOS, crear: crear, aportar: aportar, votar: votar, mandatar: mandatar, aprobado: aprobado, llevados: llevados,
    aceptar: aceptar, faltantes: faltantes, iniciar: iniciar, restante: restante, turno: turno, decir: decir, confirmar: confirmar, proponer: proponer, responder: responder, marcar: marcar, resultado: resultado, terminar: terminar };
});

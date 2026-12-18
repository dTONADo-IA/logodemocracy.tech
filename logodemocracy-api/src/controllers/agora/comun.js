// Utilidades compartidas por los controladores de Ágora.
'use strict';
const { autorPublico } = require('../../services/agora/contexto');
const P = require('../../services/agora/permisos');

// Envuelve un controlador: cualquier error con status se responde con su mensaje;
// los errores inesperados se registran y se responden sin detalles internos.
function h(fn) {
  return async (req, res) => {
    try {
      await fn(req, res);
    } catch (e) {
      if (e && e.status && e.status < 500) return res.status(e.status).json({ error: e.message, codigo: e.codigo });
      if (e && e.name === 'CastError') return res.status(400).json({ error: 'Identificador inválido.' });
      if (e && e.code === 11000) return res.status(409).json({ error: 'Eso ya estaba registrado.' });
      console.error('[Ágora]', req.method, req.originalUrl, e);
      res.status(e && e.status ? e.status : 500).json({ error: e && e.status ? e.message : 'Ocurrió un error en Ágora. Intenta de nuevo.' });
    }
  };
}

// Corta la petición con el código que corresponda si una regla no se cumple.
function exigir(resultado, mensaje, codigo) {
  if (resultado === true || (resultado && resultado.ok)) return;
  const r = resultado && typeof resultado === 'object' ? resultado : {};
  throw Object.assign(new Error(r.error || mensaje || 'No tienes permiso para hacer esto.'), { status: r.codigo || codigo || 403 });
}

// Contenido oculto por moderación: se ve el motivo, no el texto (salvo para su autor y la moderación).
function aplicarVisibilidad(obj, puedeVerOculto, user) {
  const vis = obj.visibilidad || {};
  if (vis.estado !== 'oculta') return { oculta: false };
  const esAutor = !!(user && obj.autor && String(obj.autor.userId) === String(user._id));
  return { oculta: true, motivo: vis.motivo || '', regla: vis.regla || '', verTexto: puedeVerOculto || esAutor };
}

function vistaIntervencion(i, user, puedeVerOculto) {
  const vis = aplicarVisibilidad(i, puedeVerOculto, user);
  return {
    id: String(i._id), espacio: i.espacio, tipo: i.tipo, posicion: i.posicion || '',
    texto: vis.oculta && !vis.verTexto ? '' : i.texto,
    fuentes: vis.oculta && !vis.verTexto ? [] : (i.fuentes || []),
    respondeA: i.respondeA ? String(i.respondeA) : null,
    autor: autorPublico(i.autor, user), editada: !!i.editada,
    oculta: vis.oculta, moderacion: vis.oculta ? { motivo: vis.motivo, regla: vis.regla } : null,
    creada: i.createdAt
  };
}

function vistaAsunto(a, user, puedeVerOculto) {
  const vis = aplicarVisibilidad(a, puedeVerOculto, user);
  const tapar = vis.oculta && !vis.verTexto;
  return {
    id: String(a._id), espacioId: String(a.espacioId),
    titulo: tapar ? 'Asunto oculto por moderación' : a.titulo,
    descripcion: tapar ? '' : a.descripcion, contexto: tapar ? '' : (a.contexto || ''),
    categoria: a.categoria, etapa: a.etapa, fuentes: tapar ? [] : (a.fuentes || []),
    autor: autorPublico(a.autor, user), contadores: a.contadores || {},
    historialEtapas: (a.historialEtapas || []).map(x => ({ de: x.de, a: x.a, motivo: x.motivo, por: x.porNombre, fecha: x.fecha })),
    oculta: vis.oculta, moderacion: vis.oculta ? { motivo: vis.motivo, regla: vis.regla } : null,
    creado: a.createdAt, actividad: a.actividadAt
  };
}

function vistaPropuesta(p, user, puedeVerOculto) {
  const vis = aplicarVisibilidad(p, puedeVerOculto, user);
  const tapar = vis.oculta && !vis.verTexto;
  const uid = user ? String(user._id) : '';
  return {
    id: String(p._id), asuntoId: String(p.asuntoId), titulo: tapar ? 'Propuesta oculta por moderación' : p.titulo,
    texto: tapar ? '' : p.texto, version: p.version, estado: p.estado, apoyos: p.apoyos || 0,
    presentadaA: p.presentadaA || '', autor: autorPublico(p.autor, user),
    coautores: (p.coautores || []).map(c => ({ nombre: c.nombre, esMio: String(c.userId) === uid })),
    soyCoautor: !!uid && (String(p.autor.userId) === uid || (p.coautores || []).some(c => String(c.userId) === uid)),
    oculta: vis.oculta, moderacion: vis.oculta ? { motivo: vis.motivo, regla: vis.regla } : null,
    creada: p.createdAt, actualizada: p.updatedAt
  };
}

// Resumen de lo que esta persona puede hacer aquí (la interfaz solo lo refleja:
// cada acción se vuelve a verificar en el servidor).
function resumenPermisos(ctx) {
  const part = P.puedeParticipar(ctx);
  const orgs = (ctx.credenciales || [])
    .filter(c => P.credencialVigente(c, ctx) && c.organizacion && c.organizacion.verificada &&
      (c.organizacion.espacios || []).map(String).includes(String(ctx.espacio._id)))
    .map(c => ({ id: String(c.organizacionId), nombre: c.organizacion.nombre, tipo: c.organizacion.tipo, permisos: c.permisos }));
  return {
    sesion: !!ctx.user,
    miembro: !!(ctx.membresia && P.membresiaActiva(ctx)),
    rol: ctx.membresia && P.membresiaActiva(ctx) ? ctx.membresia.rol : null,
    participar: part.ok, motivoNoParticipar: part.ok ? null : part.error,
    moderar: P.puedeModerar(ctx), coordinar: P.puedeCoordinar(ctx),
    asignarRoles: P.puedeAsignarRoles(ctx), operador: P.esOperador(ctx.user),
    organizaciones: orgs
  };
}


// Decide en nombre de quién actúa la persona.
//   - Sin organización: debe poder participar (miembro activo y mayor de edad).
//   - Con organización: credencial vigente, organización verificada y habilitada
//     en el espacio, y el permiso concreto. No hace falta ser miembro.
// Devuelve la organización (o null) para firmar la acción.
function actuarComo(ctx, organizacionId, permiso) {
  if (!organizacionId) {
    exigir(P.puedeParticipar(ctx));
    return null;
  }
  if (!ctx.user) exigir({ ok: false, codigo: 401, error: 'Inicia sesión para participar.' });
  exigir(P.puedeActuarComo(ctx, organizacionId, permiso, ctx.espacio._id),
    'No tienes una credencial vigente para ' + ({ publicar: 'publicar', responder: 'responder', comprometer: 'registrar compromisos' }[permiso] || 'actuar') + ' en nombre de esa organización en este espacio.');
  const c = ctx.credenciales.find(x => String(x.organizacionId) === String(organizacionId));
  return c.organizacion;
}

module.exports = { actuarComo, resumenPermisos, h, exigir, vistaIntervencion, vistaAsunto, vistaPropuesta, aplicarVisibilidad };

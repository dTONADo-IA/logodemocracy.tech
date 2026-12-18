// Asuntos públicos, conversación, debate estructurado y síntesis.
'use strict';
const { Asunto, SeguidorAsunto, Intervencion, Sintesis, ETAPAS, TIPOS_INTERVENCION } = require('../../models/comunidad/agora');
const { Espacio } = require('../../models/comunidad/estructura');
const P = require('../../services/agora/permisos');
const E = require('../../services/agora/estados');
const v = require('../../services/agora/validacion');
const { cargarContexto, autorDe, autorPublico, nombreDe } = require('../../services/agora/contexto');
const { registrar } = require('../../services/agora/auditoria');
const sintesisIA = require('../../services/agora/sintesisIA');
const { h, exigir, actuarComo, resumenPermisos, vistaAsunto, vistaIntervencion } = require('./comun');

const CATEGORIAS = ['seguridad', 'espacio_publico', 'transporte', 'medioambiente', 'educacion', 'salud', 'presupuesto', 'cultura', 'infraestructura', 'otro'];

// Qué tipos de intervención admite cada espacio de un asunto.
const TIPOS_POR_ESPACIO = {
  conversacion: ['opinion', 'pregunta', 'experiencia', 'respuesta', 'respuesta_institucional'],
  debate: ['argumento_favor', 'argumento_contra', 'evidencia', 'pregunta', 'respuesta', 'respuesta_institucional']
};

const EDICION_MINUTOS = 15;

async function cargarAsunto(req, id) {
  const asunto = await Asunto.findById(v.id(id, 'El asunto'));
  if (!asunto) throw v.error('Ese asunto no existe.', 404);
  const ctx = await cargarContexto(req, asunto.espacioId);
  return { asunto, ctx };
}

function tocarActividad(asuntoId, inc) {
  const upd = { $set: { actividadAt: new Date() } };
  if (inc) upd.$inc = inc;
  return Asunto.updateOne({ _id: asuntoId }, upd);
}

/* ---------- asuntos ---------- */

exports.listar = h(async (req, res) => {
  const ctx = await cargarContexto(req, req.params.id);
  const filtro = { espacioId: ctx.espacio._id };
  if (req.query.etapa) filtro.etapa = v.opcion(req.query.etapa, ETAPAS, 'La etapa');
  if (req.query.categoria) filtro.categoria = v.opcion(req.query.categoria, CATEGORIAS, 'La categoría');
  if (req.query.antes) filtro.actividadAt = { $lt: v.fecha(req.query.antes, 'La fecha') };
  if (!P.puedeModerar(ctx)) filtro['visibilidad.estado'] = { $ne: 'oculta' };
  const q = String(req.query.q || '').trim().slice(0, 80);
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filtro.$or = [{ titulo: rx }, { descripcion: rx }];
  }
  const lista = await Asunto.find(filtro).sort({ actividadAt: -1 }).limit(21).lean();
  const hay = lista.length > 20;
  res.json({
    asuntos: lista.slice(0, 20).map(a => vistaAsunto(a, req.user, P.puedeModerar(ctx))),
    siguiente: hay ? lista[19].actividadAt : null,
    permisos: resumenPermisos(ctx)
  });
});

exports.crear = h(async (req, res) => {
  const ctx = await cargarContexto(req, req.params.id);
  if (ctx.espacio.estado !== 'activo') throw v.error('Este espacio está archivado.', 409);
  const org = actuarComo(ctx, req.body.comoOrganizacion, 'publicar');
  const a = await Asunto.create({
    espacioId: ctx.espacio._id,
    titulo: v.texto(req.body.titulo, { campo: 'El título', min: 8, max: 160 }),
    descripcion: v.texto(req.body.descripcion, { campo: 'La descripción del problema', min: 30, max: 4000 }),
    contexto: v.texto(req.body.contexto, { campo: 'El contexto', max: 4000, requerido: false }),
    categoria: req.body.categoria ? v.opcion(req.body.categoria, CATEGORIAS, 'La categoría') : 'otro',
    fuentes: v.fuentes(req.body.fuentes),
    autor: autorDe(req.user, org),
    historialEtapas: [{ de: '', a: 'conversacion', motivo: 'Asunto planteado', por: req.user._id, porNombre: nombreDe(req.user) }]
  });
  await registrar({ tipo: org ? 'asunto_institucional' : 'asunto_creado', espacioId: ctx.espacio._id, actor: req.user._id, objeto: a._id, datos: { titulo: a.titulo, organizacion: org ? org.nombre : null } });
  // Quien plantea un asunto lo sigue automáticamente.
  await SeguidorAsunto.updateOne({ asuntoId: a._id, userId: req.user._id }, { $setOnInsert: { asuntoId: a._id, userId: req.user._id } }, { upsert: true });
  await Asunto.updateOne({ _id: a._id }, { $set: { 'contadores.seguidores': 1 } });
  res.status(201).json({ asunto: vistaAsunto(a.toObject(), req.user, false) });
});

exports.ver = h(async (req, res) => {
  const { asunto, ctx } = await cargarAsunto(req, req.params.asuntoId);
  const puedeVer = P.puedeModerar(ctx);
  const [sintesis, siguiendo] = await Promise.all([
    Sintesis.findOne({ asuntoId: asunto._id, estado: 'publicada' }).sort({ numero: -1 }).lean(),
    req.user ? SeguidorAsunto.exists({ asuntoId: asunto._id, userId: req.user._id }) : null
  ]);
  res.json({
    asunto: vistaAsunto(asunto.toObject(), req.user, puedeVer),
    espacio: { id: String(ctx.espacio._id), nombre: ctx.espacio.nombre, reglas: ctx.espacio.reglas },
    permisos: Object.assign(resumenPermisos(ctx), {
      conversar: E.permiteEnEtapa(asunto.etapa, 'conversar'),
      debatir: E.permiteEnEtapa(asunto.etapa, 'debatir'),
      proponer: E.permiteEnEtapa(asunto.etapa, 'proponer'),
      votarEtapa: E.permiteEnEtapa(asunto.etapa, 'votar'),
      comprometer: E.permiteEnEtapa(asunto.etapa, 'comprometer'),
      editarAsunto: P.esAutor(ctx, asunto) && asunto.etapa === 'conversacion'
    }),
    siguiendo: !!siguiendo,
    sintesis: sintesis ? vistaSintesis(sintesis, req.user) : null,
    etapas: E.ETAPAS.map(e => ({ id: e, nombre: E.NOMBRE_ETAPA[e] }))
  });
});

exports.editar = h(async (req, res) => {
  const { asunto, ctx } = await cargarAsunto(req, req.params.asuntoId);
  exigir(P.esAutor(ctx, asunto), 'Solo quien planteó el asunto puede editarlo.');
  if (asunto.etapa !== 'conversacion') throw v.error('El asunto solo se edita mientras está en conversación.', 409);
  if (req.body.descripcion !== undefined) asunto.descripcion = v.texto(req.body.descripcion, { campo: 'La descripción', min: 30, max: 4000 });
  if (req.body.contexto !== undefined) asunto.contexto = v.texto(req.body.contexto, { campo: 'El contexto', max: 4000, requerido: false });
  if (req.body.fuentes !== undefined) asunto.fuentes = v.fuentes(req.body.fuentes);
  await asunto.save();
  res.json({ asunto: vistaAsunto(asunto.toObject(), req.user, false) });
});

// Cambiar de etapa es tarea de la coordinación comunitaria, con motivo visible.
exports.cambiarEtapa = h(async (req, res) => {
  const { asunto, ctx } = await cargarAsunto(req, req.params.asuntoId);
  exigir(P.puedeCoordinar(ctx), 'Solo la coordinación del espacio puede cambiar la etapa de un asunto.');
  const a = v.opcion(req.body.etapa, ETAPAS, 'La etapa');
  const motivo = v.texto(req.body.motivo, { campo: 'El motivo del cambio', min: 5, max: 400 });
  exigir(E.transicionAsunto(asunto.etapa, a), null, 409);
  const de = asunto.etapa;
  const r = await Asunto.updateOne({ _id: asunto._id, etapa: de }, {
    $set: { etapa: a, actividadAt: new Date() },
    $push: { historialEtapas: { de, a, motivo, por: req.user._id, porNombre: nombreDe(req.user) } }
  });
  if (!r.modifiedCount) throw v.error('Alguien cambió la etapa al mismo tiempo. Recarga e intenta de nuevo.', 409);
  await registrar({ tipo: 'etapa_cambiada', espacioId: ctx.espacio._id, actor: req.user._id, objeto: asunto._id, datos: { de, a, motivo } });
  res.json({ ok: true, etapa: a });
});

exports.seguir = h(async (req, res) => {
  const { asunto } = await cargarAsunto(req, req.params.asuntoId);
  const r = await SeguidorAsunto.updateOne({ asuntoId: asunto._id, userId: req.user._id }, { $setOnInsert: { asuntoId: asunto._id, userId: req.user._id } }, { upsert: true });
  if (r.upsertedCount) await Asunto.updateOne({ _id: asunto._id }, { $inc: { 'contadores.seguidores': 1 } });
  res.json({ siguiendo: true });
});

exports.dejarDeSeguir = h(async (req, res) => {
  const { asunto } = await cargarAsunto(req, req.params.asuntoId);
  const r = await SeguidorAsunto.deleteOne({ asuntoId: asunto._id, userId: req.user._id });
  if (r.deletedCount) await Asunto.updateOne({ _id: asunto._id }, { $inc: { 'contadores.seguidores': -1 } });
  res.json({ siguiendo: false });
});

// Los asuntos que la persona sigue, en todos sus espacios.
exports.misAsuntos = h(async (req, res) => {
  const seg = await SeguidorAsunto.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(100).lean();
  const asuntos = await Asunto.find({ _id: { $in: seg.map(s => s.asuntoId) }, 'visibilidad.estado': { $ne: 'oculta' } }).sort({ actividadAt: -1 }).lean();
  const espacios = await Espacio.find({ _id: { $in: [...new Set(asuntos.map(a => String(a.espacioId)))] } }).select('nombre').lean();
  const nom = new Map(espacios.map(e => [String(e._id), e.nombre]));
  res.json({ asuntos: asuntos.map(a => Object.assign(vistaAsunto(a, req.user, false), { espacioNombre: nom.get(String(a.espacioId)) || '' })) });
});

/* ---------- conversación y debate ---------- */

exports.listarIntervenciones = h(async (req, res) => {
  const { asunto, ctx } = await cargarAsunto(req, req.params.asuntoId);
  const espacio = v.opcion(req.query.espacio || 'conversacion', ['conversacion', 'debate'], 'El espacio');
  const lista = await Intervencion.find({ asuntoId: asunto._id, espacio }).sort({ createdAt: 1 }).limit(500).lean();
  const puedeVer = P.puedeModerar(ctx);
  res.json({ intervenciones: lista.map(i => vistaIntervencion(i, req.user, puedeVer)) });
});

exports.intervenir = h(async (req, res) => {
  const { asunto, ctx } = await cargarAsunto(req, req.params.asuntoId);
  const espacio = v.opcion(req.body.espacio, ['conversacion', 'debate'], 'El espacio');
  const tipo = v.opcion(req.body.tipo, TIPOS_INTERVENCION, 'El tipo de intervención');
  if (!TIPOS_POR_ESPACIO[espacio].includes(tipo)) throw v.error('Ese tipo de intervención no corresponde a este espacio.');
  if (asunto.visibilidad && asunto.visibilidad.estado === 'oculta') throw v.error('Este asunto está oculto por moderación.', 409);

  const institucional = tipo === 'respuesta_institucional';
  if (institucional && !req.body.comoOrganizacion) throw v.error('Una respuesta institucional se publica en nombre de una organización.');
  const org = actuarComo(ctx, req.body.comoOrganizacion, institucional ? 'responder' : 'publicar');

  if (institucional) {
    if (asunto.etapa === 'cerrado') throw v.error('El asunto está cerrado.', 409);
  } else if (!E.permiteEnEtapa(asunto.etapa, espacio === 'debate' ? 'debatir' : 'conversar')) {
    throw v.error(espacio === 'debate' ? 'El debate estructurado se abre cuando la coordinación pasa el asunto a la etapa de debate.' : 'En esta etapa ya no se reciben intervenciones en la conversación.', 409);
  }

  const fuentes = v.fuentes(req.body.fuentes);
  if (tipo === 'evidencia' && !fuentes.length) throw v.error('Una evidencia necesita al menos una fuente (un enlace o una referencia).');

  let respondeA = null;
  if (req.body.respondeA) {
    const padre = await Intervencion.findById(v.id(req.body.respondeA, 'La intervención a la que respondes')).select('asuntoId').lean();
    if (!padre || String(padre.asuntoId) !== String(asunto._id)) throw v.error('Solo puedes responder intervenciones de este mismo asunto.');
    respondeA = padre._id;
  }

  const i = await Intervencion.create({
    asuntoId: asunto._id, espacioId: asunto.espacioId, espacio, tipo,
    posicion: v.texto(req.body.posicion, { campo: 'La posición', max: 160, requerido: false }),
    texto: v.texto(req.body.texto, { campo: 'El texto', min: 3, max: 3000 }),
    fuentes, respondeA, autor: autorDe(req.user, org)
  });
  await tocarActividad(asunto._id, { 'contadores.intervenciones': 1 });
  if (org) await registrar({ tipo: institucional ? 'respuesta_institucional' : 'intervencion_institucional', espacioId: asunto.espacioId, actor: req.user._id, objeto: i._id, datos: { asunto: String(asunto._id), organizacion: org.nombre } });
  res.status(201).json({ intervencion: vistaIntervencion(i.toObject(), req.user, false) });
});

exports.editarIntervencion = h(async (req, res) => {
  const i = await Intervencion.findById(v.id(req.params.intervencionId, 'La intervención'));
  if (!i) throw v.error('Esa intervención no existe.', 404);
  if (!req.user || String(i.autor.userId) !== String(req.user._id)) throw v.error('Solo puedes editar tus propias intervenciones.', 403);
  if (i.visibilidad && i.visibilidad.estado === 'oculta') throw v.error('Una intervención oculta por moderación no se puede editar; puedes apelar la decisión.', 409);
  if (Date.now() - new Date(i.createdAt).getTime() > EDICION_MINUTOS * 60000) throw v.error(`Las intervenciones se pueden corregir durante ${EDICION_MINUTOS} minutos. Después, agrega una respuesta aclaratoria.`, 409);
  i.texto = v.texto(req.body.texto, { campo: 'El texto', min: 3, max: 3000 });
  if (req.body.fuentes !== undefined) i.fuentes = v.fuentes(req.body.fuentes);
  if (i.tipo === 'evidencia' && !i.fuentes.length) throw v.error('Una evidencia necesita al menos una fuente.');
  i.editada = true;
  await i.save();
  res.json({ intervencion: vistaIntervencion(i.toObject(), req.user, false) });
});

/* ---------- síntesis ---------- */

function vistaSintesis(s, user) {
  return {
    id: String(s._id), numero: s.numero, acuerdos: s.acuerdos, desacuerdos: s.desacuerdos,
    preguntasAbiertas: s.preguntasAbiertas, texto: s.texto, origen: s.origen, modeloIA: s.modeloIA || null,
    estado: s.estado, autor: autorPublico(s.autor, user), fecha: s.updatedAt,
    correcciones: (s.correcciones || []).map(c => ({ texto: c.texto, autor: autorPublico(c.autor, user), fecha: c.fecha }))
  };
}

exports.listarSintesis = h(async (req, res) => {
  const { asunto, ctx } = await cargarAsunto(req, req.params.asuntoId);
  const filtro = { asuntoId: asunto._id };
  if (!P.puedeCoordinar(ctx)) filtro.estado = 'publicada';
  const lista = await Sintesis.find(filtro).sort({ numero: -1 }).lean();
  res.json({ sintesis: lista.map(s => vistaSintesis(s, req.user)) });
});

exports.crearSintesis = h(async (req, res) => {
  const { asunto, ctx } = await cargarAsunto(req, req.params.asuntoId);
  exigir(P.puedeCoordinar(ctx), 'La síntesis la escribe la coordinación del espacio.');
  const datos = {
    acuerdos: v.lista(req.body.acuerdos, { campo: 'Puntos de acuerdo', max: 10 }),
    desacuerdos: v.lista(req.body.desacuerdos, { campo: 'Puntos de desacuerdo', max: 10 }),
    preguntasAbiertas: v.lista(req.body.preguntasAbiertas, { campo: 'Preguntas abiertas', max: 10 }),
    texto: v.texto(req.body.texto, { campo: 'El resumen', max: 4000, requerido: false })
  };
  if (!datos.acuerdos.length && !datos.desacuerdos.length && !datos.texto) throw v.error('La síntesis está vacía.');
  const deIA = req.body.origen === 'ia_revisada';
  const ultima = await Sintesis.findOne({ asuntoId: asunto._id }).sort({ numero: -1 }).select('numero').lean();
  const s = await Sintesis.create(Object.assign(datos, {
    asuntoId: asunto._id, numero: (ultima ? ultima.numero : 0) + 1,
    origen: deIA ? 'ia_revisada' : 'humana',
    modeloIA: deIA ? v.texto(req.body.modeloIA, { campo: 'El modelo', max: 80, requerido: false }) : undefined,
    estado: req.body.publicar === true ? 'publicada' : 'borrador',
    autor: autorDe(req.user)
  }));
  if (s.estado === 'publicada') await registrar({ tipo: 'sintesis_publicada', espacioId: asunto.espacioId, actor: req.user._id, objeto: s._id, datos: { asunto: String(asunto._id), numero: s.numero, origen: s.origen } });
  res.status(201).json({ sintesis: vistaSintesis(s.toObject(), req.user) });
});

exports.publicarSintesis = h(async (req, res) => {
  const s = await Sintesis.findById(v.id(req.params.sintesisId, 'La síntesis'));
  if (!s) throw v.error('Esa síntesis no existe.', 404);
  const { asunto, ctx } = await cargarAsunto(req, s.asuntoId);
  exigir(P.puedeCoordinar(ctx), 'Solo la coordinación publica síntesis.');
  if (s.estado === 'publicada') return res.json({ sintesis: vistaSintesis(s.toObject(), req.user) });
  s.estado = 'publicada';
  await s.save();
  await registrar({ tipo: 'sintesis_publicada', espacioId: asunto.espacioId, actor: req.user._id, objeto: s._id, datos: { asunto: String(asunto._id), numero: s.numero, origen: s.origen } });
  res.json({ sintesis: vistaSintesis(s.toObject(), req.user) });
});

// Cualquier participante puede cuestionar o corregir una síntesis publicada.
exports.corregirSintesis = h(async (req, res) => {
  const s = await Sintesis.findById(v.id(req.params.sintesisId, 'La síntesis'));
  if (!s || s.estado !== 'publicada') throw v.error('Esa síntesis no existe.', 404);
  const { ctx } = await cargarAsunto(req, s.asuntoId);
  exigir(P.puedeParticipar(ctx));
  if ((s.correcciones || []).length >= 200) throw v.error('Esta síntesis ya tiene demasiadas observaciones; pide a la coordinación una nueva versión.', 409);
  s.correcciones.push({ texto: v.texto(req.body.texto, { campo: 'Tu observación', min: 10, max: 1000 }), autor: autorDe(req.user) });
  await s.save();
  res.json({ sintesis: vistaSintesis(s.toObject(), req.user) });
});

exports.borradorIA = h(async (req, res) => {
  const { asunto, ctx } = await cargarAsunto(req, req.params.asuntoId);
  exigir(P.puedeCoordinar(ctx), 'El borrador con IA está disponible para la coordinación.');
  const lista = await Intervencion.find({ asuntoId: asunto._id, espacio: 'debate', 'visibilidad.estado': { $ne: 'oculta' } }).sort({ createdAt: 1 }).lean();
  const r = await sintesisIA.borrador(asunto, lista);
  res.json({ borrador: r, aviso: 'Borrador generado con IA. Revísalo, corrígelo y decide si lo publicas: no se publica solo.' });
});

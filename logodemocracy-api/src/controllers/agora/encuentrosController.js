// Sala de espera, emparejamiento y encuentros diarios.
// Todo funciona por consultas periódicas (cada 2-3 s): Vercel no mantiene conexiones abiertas.
'use strict';
const { Persona, Espera, Conversacion, Mensaje, Par, Inscripcion } = require('../../models/comunidad/conversa');
const E = require('../../services/agora/emparejamiento');
const horario = require('../../services/agora/horario');
const cuidado = require('../../services/agora/cuidado');
const V = require('../../services/agora/validacion');
const { h, fallo, idDe, exigirHabilitada, habilitada } = require('./comun');
const { temaVigente } = require('./temasController');

const VIVO_MS = 30 * 1000;          // una espera sin consultas por 30 s se considera abandonada
const AMPLIAR_PAIS_MS = 60 * 1000;  // tras 1 min sin nadie del país pedido, se sugiere ampliar
const PRACTICA_MS = 3 * 60 * 1000;  // tras 3 min sin nadie, se ofrece practicar con LOGOS
const MAX_CONVERSACION_MS = 20 * 60 * 1000;

const MODOS = ['afin', 'distinto', 'sorpresa'];
const pais = v => (/^[A-Z]{3}$/.test(String(v || '')) ? String(v) : null);

// --- entrar a la sala de espera ---
const entrar = h(async (req, res) => {
  const p = await exigirHabilitada(req);
  const uid = idDe(req), grupo = p.verif.grupo, b = req.body || {};
  // Quien elige una mesa ya eligió a la persona (vio si sus valores son cercanos o distintos).
  const modo = b.tipoTema === 'mesa' ? 'sorpresa' : V.opcion(b.modo, MODOS, 'Con quién quieres conversar');
  const enCurso = await Conversacion.findOne({ usuarios: uid, estado: { $in: ['acuerdos', 'activa', 'pausada'] } }).lean();
  if (enCurso) throw fallo('Ya tienes una conversación abierta.', 409, 'en_conversacion');

  // Tema: el de la semana, uno propio (solo adultos) o la mesa que abrió otra persona.
  let temaClave, temaTexto, propio = false, encuentroId = null, ronda = null;
  const tipo = V.opcion(b.tipoTema || 'semana', ['semana', 'propio', 'mesa', 'encuentro'], 'El tipo de tema');
  if (tipo === 'semana' || tipo === 'encuentro') {
    const t = await temaVigente(grupo);
    temaClave = t.id; temaTexto = t.texto;
    if (tipo === 'encuentro') {
      const e = horario.proximo(grupo);
      if (!e.abiertoParaEntrar) throw fallo('El encuentro de hoy todavía no abre. La sala abre 5 minutos antes de las ' + e.hora + '.', 409);
      if (e.fase === 'pausa' || e.fase === 'ronda2') ronda = 2; else ronda = 1;
      encuentroId = e.id; temaClave = 'encuentro:' + e.id + ':r' + ronda;
    }
  } else if (tipo === 'propio') {
    if (grupo !== 'adulto') throw fallo('En el espacio de adolescentes se conversa sobre los temas de la semana.', 403);
    temaTexto = V.texto(b.tema, { campo: 'El tema', min: 6, max: 200 });
    const c = cuidado.revisar(temaTexto, { grupo });
    if (!c.ok) throw fallo(c.motivo, 422);
    temaClave = 'propio:' + uid; propio = true;
  } else {
    const mesa = await Espera.findById(V.id(b.mesaId, 'La mesa')).lean();
    if (!mesa || !mesa.propio || mesa.estado !== 'esperando' || mesa.grupo !== grupo || !!mesa.prueba !== (p.verif.modo === 'prueba')) throw fallo('Esa conversación ya no está disponible.', 410);
    temaClave = mesa.temaClave; temaTexto = mesa.temaTexto;
  }
  const postura = V.texto(b.postura, { campo: 'Tu postura', min: 0, max: 1500, requerido: false });
  if (postura) { const c = cuidado.revisar(postura, { grupo }); if (!c.ok) throw fallo(c.motivo, 422); }
  const recon = b.reconstruccion && typeof b.reconstruccion === 'object' ? {
    afirmacion: V.texto(b.reconstruccion.afirmacion, { campo: 'La reconstrucción', max: 300, requerido: false }),
    importa: V.texto(b.reconstruccion.importa, { campo: 'La reconstrucción', max: 200, requerido: false })
  } : null;
  // La otra persona ve la reconstrucción, y llega desde el navegador: pasa por el mismo filtro.
  if (recon) { const c = cuidado.revisar(recon.afirmacion + '\n' + recon.importa, { grupo }); if (!c.ok) throw fallo(c.motivo, 422); }
  const termAntes = Number.isInteger(Number(b.termAntes)) && b.termAntes !== null && b.termAntes !== '' ? Math.max(0, Math.min(10, Number(b.termAntes))) : null;

  const datos = {
    userId: uid, grupo, prueba: p.verif.modo === 'prueba', pais: p.verif.pais, paisPref: pais(b.paisPref), modo,
    temaClave, temaTexto, propio, postura, reconstruccion: recon, perfil: p.perfil, termAntes, encuentroId, ronda,
    desde: new Date(), visto: new Date(), estado: 'esperando', conversacionId: null
  };
  // Si ya esperaba, se conserva su antigüedad (no pierde su lugar al cambiar detalles).
  const previa = await Espera.findOne({ userId: uid }).lean();
  if (previa && previa.estado === 'esperando' && previa.temaClave === temaClave) datos.desde = previa.desde;
  await Espera.updateOne({ userId: uid }, { $set: datos }, { upsert: true });
  res.json(await estadoEspera(uid));
});

// Ajustes sin perder el lugar: ampliar a cualquier país o cambiar el modo.
const ajustar = h(async (req, res) => {
  const uid = idDe(req), b = req.body || {};
  const set = {};
  if ('paisPref' in b) set.paisPref = pais(b.paisPref);
  if (b.modo) set.modo = V.opcion(b.modo, MODOS, 'Con quién quieres conversar');
  const r = await Espera.updateOne({ userId: uid, estado: 'esperando' }, { $set: set });
  if (!r.matchedCount) throw fallo('No estás en la sala de espera.', 404);
  res.json(await estadoEspera(uid));
});

const salir = h(async (req, res) => {
  await Espera.deleteOne({ userId: idDe(req), estado: 'esperando' });
  res.json({ ok: true });
});

// Consulta periódica: mantiene viva la espera e intenta emparejar.
const consultar = h(async (req, res) => { res.json(await estadoEspera(idDe(req), true)); });

// ¿Sigue habilitada en el grupo con que entró a la sala? Si no, sale de la espera.
async function puedeSeguir(espera) {
  const p = await Persona.findOne({ userId: espera.userId }).lean();
  if (habilitada(p).ok && p.verif.grupo === espera.grupo && (p.verif.modo === 'prueba') === !!espera.prueba) return true;
  await Espera.deleteOne({ _id: espera._id, estado: 'esperando' });
  return false;
}

async function estadoEspera(uid, intentar = true) {
  const ahora = new Date();
  let yo = await Espera.findOne({ userId: uid }).lean();
  if (!yo) return { estado: 'fuera' };
  if (yo.estado === 'emparejada') return { estado: 'emparejada', conversacionId: yo.conversacionId };
  if (!await puedeSeguir(yo)) return { estado: 'fuera' };
  await Espera.updateOne({ _id: yo._id }, { $set: { visto: ahora } });
  if (intentar) {
    const conv = await intentarEmparejar(yo, ahora);
    if (conv) return { estado: 'emparejada', conversacionId: String(conv._id) };
  }
  const vivos = await Espera.find({ estado: 'esperando', grupo: yo.grupo, prueba: yo.prueba, visto: { $gt: new Date(ahora - VIVO_MS) } }).lean();
  const mismoTema = vivos.filter(e => e.temaClave === yo.temaClave && e.userId !== uid);
  const paises = {};
  for (const e of vivos) if (e.pais) paises[e.pais] = (paises[e.pais] || 0) + 1;
  const espera = ahora - new Date(yo.desde);
  return {
    estado: 'esperando', desde: yo.desde, tema: yo.temaTexto, modo: yo.modo, paisPref: yo.paisPref,
    enSala: vivos.length, mismoTema: mismoTema.length, paises,
    sugerirAmpliarPais: !!yo.paisPref && espera > AMPLIAR_PAIS_MS,
    sugerirPractica: espera > PRACTICA_MS
  };
}

async function intentarEmparejar(yo, ahora) {
  const candidatos = await Espera.find({ estado: 'esperando', grupo: yo.grupo, prueba: yo.prueba, temaClave: yo.temaClave, visto: { $gt: new Date(ahora - VIVO_MS) } }).lean();
  if (candidatos.length < 2) return null;
  const pares = await Par.find({ $or: [{ a: yo.userId }, { b: yo.userId }] }).lean();
  const conocidos = new Set(pares.map(x => (x.a === yo.userId ? x.b : x.a)));
  const yaHablaron = (a, b) => (a === yo.userId ? conocidos.has(b) : conocidos.has(a));
  let pool = candidatos.filter(c => c.userId !== yo.userId);
  for (let intento = 0; intento < 3 && pool.length; intento++) {
    const elegido = E.elegir(yo, pool, yaHablaron);
    if (!elegido) return null;
    const otro = elegido.candidato;
    if (!await puedeSeguir(otro)) { pool = pool.filter(c => c.userId !== otro.userId); intento--; continue; }
    // Reserva atómica: primero yo, luego la otra persona. Si alguien se adelantó, se deshace.
    const mia = await Espera.findOneAndUpdate({ _id: yo._id, estado: 'esperando' }, { $set: { estado: 'emparejada' } }, { new: true, lean: true });
    if (!mia) return null;
    const suya = await Espera.findOneAndUpdate({ _id: otro._id, estado: 'esperando' }, { $set: { estado: 'emparejada' } }, { new: true, lean: true });
    if (!suya) {
      await Espera.updateOne({ _id: yo._id }, { $set: { estado: 'esperando' } });
      pool = pool.filter(c => c.userId !== otro.userId);
      continue;
    }
    try {
      await Par.create({ clave: E.clavePar(yo.userId, otro.userId), a: yo.userId, b: otro.userId });
    } catch (e) {
      await Espera.updateMany({ _id: { $in: [yo._id, otro._id] } }, { $set: { estado: 'esperando' } });
      if (e && e.code === 11000) { conocidos.add(otro.userId); pool = pool.filter(c => c.userId !== otro.userId); continue; }
      throw e;
    }
    const conv = await crearConversacion(otro, yo, elegido, ahora); // quien esperaba más va primero
    await Espera.updateMany({ _id: { $in: [yo._id, otro._id] } }, { $set: { conversacionId: String(conv._id) } });
    return conv;
  }
  return null;
}

async function crearConversacion(a, b, elegido, ahora) {
  const usado = new Set();
  const alias = () => { let x; do { x = E.alias(); } while (usado.has(x)); usado.add(x); return x; };
  const part = e => ({
    userId: e.userId, alias: alias(), pais: e.pais, postura: e.postura || '', reconstruccion: e.reconstruccion || null,
    valoresTop: (e.perfil && e.perfil.principales) || [], acepto: false, visto: null, termAntes: e.termAntes
  });
  let limiteRonda = null;
  if (a.encuentroId) {
    const id = horario.leerId(a.encuentroId);
    if (id) limiteRonda = horario.encuentro(id.dia, id.grupo, ahora).terminaRonda;
  }
  const tema = a.temaTexto;
  const conv = await Conversacion.create({
    usuarios: [a.userId, b.userId], participantes: [part(a), part(b)], grupo: a.grupo, prueba: !!a.prueba,
    tema, relacion: elegido.relacion, cercania: elegido.cercania, encuentroId: a.encuentroId || null, ronda: a.ronda || null,
    estado: 'acuerdos', creada: ahora, limiteRonda
  });
  await Mensaje.create({ conversacionId: String(conv._id), seq: 0, de: -1, tipo: 'sistema', texto: 'Conversación sobre «' + tema + '».' });
  return conv;
}

// Mesas abiertas: temas propios de adultos esperando a alguien (no aplica a adolescentes).
const mesas = h(async (req, res) => {
  const p = await exigirHabilitada(req);
  if (p.verif.grupo !== 'adulto') return res.json({ mesas: [] });
  const uid = idDe(req);
  const ahora = Date.now();
  const lista = await Espera.find({ estado: 'esperando', grupo: 'adulto', prueba: p.verif.modo === 'prueba', propio: true, visto: { $gt: new Date(ahora - VIVO_MS) } }).sort({ desde: 1 }).limit(40).lean();
  const pares = await Par.find({ $or: [{ a: uid }, { b: uid }] }).lean();
  const conocidos = new Set(pares.map(x => (x.a === uid ? x.b : x.a)));
  const { relacion } = require('../../services/agora/valores');
  const out = lista.filter(m => m.userId !== uid && !conocidos.has(m.userId) && (!m.paisPref || m.paisPref === p.verif.pais))
    .map(m => ({ id: String(m._id), tema: m.temaTexto, pais: m.pais, relacion: relacion(p.perfil, m.perfil), aceptaTuRelacion: E.aceptaModo(m.modo, relacion(p.perfil, m.perfil)), desde: m.desde }))
    .filter(m => m.aceptaTuRelacion);
  res.json({ mesas: out.slice(0, 20) });
});

// --- encuentros diarios ---
const verEncuentro = h(async (req, res) => {
  const p = await exigirHabilitada(req);
  const uid = idDe(req), grupo = p.verif.grupo;
  const e = horario.proximo(grupo);
  const insc = await Inscripcion.findOne({ encuentroId: e.id, userId: uid }).lean();
  const inscritos = await Inscripcion.countDocuments({ encuentroId: e.id });
  const enSala = await Espera.find({ encuentroId: e.id, visto: { $gt: new Date(Date.now() - VIVO_MS) } }).lean();
  const paises = {};
  for (const x of enSala) if (x.pais) paises[x.pais] = (paises[x.pais] || 0) + 1;
  // Si en la ronda 1 conversaste con alguien afín, para la ronda 2 se propone alguien distinto (y al revés).
  const r1 = await Conversacion.findOne({ usuarios: uid, encuentroId: e.id, ronda: 1, estado: { $ne: 'cancelada' } }).lean();
  const sugerenciaRonda2 = r1 ? (r1.relacion === 'afin' ? 'distinto' : 'afin') : null;
  const tema = await temaVigente(grupo);
  res.json({
    id: e.id, hora: e.hora, zona: e.zona, grupo, fase: e.fase, ronda: e.ronda, marcas: e.marcas, abierto: e.abiertoParaEntrar,
    tema: tema.texto, inscrito: !!insc, modoInscrito: insc ? insc.modo : null, inscritos, enSala: enSala.length, paises,
    rondaUno: r1 ? { relacion: r1.relacion } : null, sugerenciaRonda2,
    otroHorario: grupo === 'adulto' ? null : 'Este es el encuentro para adolescentes.'
  });
});

const inscribir = h(async (req, res) => {
  const p = await exigirHabilitada(req);
  const e = horario.proximo(p.verif.grupo);
  const modo = V.opcion((req.body && req.body.modo) || 'sorpresa', MODOS, 'Con quién quieres conversar');
  await Inscripcion.updateOne({ encuentroId: e.id, userId: idDe(req) }, { $set: { modo }, $setOnInsert: { fecha: new Date() } }, { upsert: true });
  res.json({ ok: true, encuentroId: e.id, modo });
});

const desinscribir = h(async (req, res) => {
  const p = await exigirHabilitada(req);
  await Inscripcion.deleteOne({ encuentroId: horario.proximo(p.verif.grupo).id, userId: idDe(req) });
  res.json({ ok: true });
});

// Recordatorio de calendario. Público: no revela nada de nadie.
const ics = h(async (req, res) => {
  const id = horario.leerId(req.params.id) || null;
  const grupo = id ? id.grupo : (req.query.grupo === 'adolescente' ? 'adolescente' : 'adulto');
  const e = id ? horario.encuentro(id.dia, id.grupo) : horario.proximo(grupo);
  const base = process.env.AGORA_URL_BASE || ('https://' + (req.headers['x-forwarded-host'] || req.headers.host || 'logodemocracy.tech'));
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="agora-' + e.id + '.ics"');
  res.status(200).send(horario.ics(e, base.replace(/\/+$/, '') + '/pages/agora.html'));
});

module.exports = { entrar, ajustar, salir, consultar, mesas, verEncuentro, inscribir, desinscribir, ics, estadoEspera, intentarEmparejar, VIVO_MS, MAX_CONVERSACION_MS };

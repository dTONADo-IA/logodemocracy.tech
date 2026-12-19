// Tema de la semana: la plataforma propone 3 a 5 preguntas abiertas cada lunes;
// la comunidad vota con votación cuadrática hasta el domingo; la ganadora es el tema
// de la semana siguiente. Adolescentes tienen su propia lista y su propia votación.
'use strict';
const crypto = require('crypto');
const { TemaSemana, PapeletaTema, ParticipacionTema } = require('../../models/comunidad/conversa');
const Q = require('../../services/agora/cuadratica');
const horario = require('../../services/agora/horario');
const V = require('../../services/agora/validacion');
const { registrar } = require('../../services/agora/auditoria');
const { h, fallo, idDe, esModerador, exigirHabilitada } = require('./comun');

// Temas de respaldo cuando aún no hay una votación cerrada (rotan por semana).
const RESPALDO = {
  adulto: [
    '¿Qué le debemos a las generaciones que vienen?',
    '¿Qué tendría que cambiar para que confiemos más en las instituciones?',
    '¿Hasta dónde debe llegar la libertad de expresión en internet?',
    '¿Qué hace que una ciudad sea buena para vivir?',
    '¿Cómo debería cambiar el trabajo con la inteligencia artificial?',
    '¿Qué significa para ti ser un buen vecino?'
  ],
  adolescente: [
    '¿Deberían prohibirse los celulares en clases?',
    '¿Qué cambiarías del colegio si pudieras?',
    '¿Las redes sociales nos acercan o nos alejan?',
    '¿Qué es lo más importante que debería enseñar un colegio?',
    '¿A qué edad una persona debería poder votar?',
    '¿Cómo te gustaría que fuera tu barrio en diez años?'
  ]
};

function respaldo(grupo, sem) {
  const l = RESPALDO[grupo] || RESPALDO.adulto;
  const n = Number(String(sem).slice(-2)) || 0;
  return { id: 'respaldo-' + (n % l.length), texto: l[n % l.length], respaldo: true };
}

// Cierra una votación vencida y calcula el ganador (se hace al leer; idempotente).
async function cerrarSiVencio(t, ahora = new Date()) {
  if (!t || t.estado === 'cerrada' || new Date(t.cierra) > ahora) return t;
  const papeletas = await PapeletaTema.find({ temaId: String(t._id) }).lean();
  const votacion = { _id: t._id, metodo: 'cuadratica', opciones: t.candidatos.map(c => ({ id: c.id, texto: c.texto })), creditos: t.creditos };
  const resultado = Q.calcularResultados(votacion, papeletas);
  const primero = resultado.opciones[0];
  // Empate o nadie votó: gana el candidato que se propuso primero entre los empatados.
  const ganador = primero && primero.votos > 0 ? t.candidatos.find(c => c.id === primero.id) : t.candidatos[0];
  const r = await TemaSemana.findOneAndUpdate({ _id: t._id, estado: 'abierta' }, { $set: { estado: 'cerrada', resultado, ganador } }, { new: true, lean: true });
  if (r) await registrar({ tipo: 'tema_cerrado', objeto: String(t._id), datos: { semana: t.semana, grupo: t.grupo, ganador: ganador && ganador.texto, huella: resultado.huella, participantes: resultado.participantes } });
  return r || await TemaSemana.findById(t._id).lean();
}

// El tema vigente de un grupo: el ganador de la votación de la semana anterior.
async function temaVigente(grupo, ahora = new Date()) {
  const sem = horario.semana(ahora);
  const previa = await cerrarSiVencio(await TemaSemana.findOne({ semana: horario.semanaAnterior(sem), grupo }).lean(), ahora);
  if (previa && previa.ganador) return { id: 'semana:' + sem, texto: previa.ganador.texto, semana: sem };
  const r = respaldo(grupo, sem);
  return { id: 'semana:' + sem, texto: r.texto, semana: sem, respaldo: true };
}

function vistaVotacion(t, yaVote) {
  return {
    id: String(t._id), semana: t.semana, grupo: t.grupo, estado: t.estado, cierra: t.cierra,
    creditos: t.creditos, maxVotosPorOpcion: t.maxVotosPorOpcion,
    candidatos: t.candidatos.map(c => ({ id: c.id, texto: c.texto })),
    yaVotaste: !!yaVote,
    resultado: t.estado === 'cerrada' && t.resultado ? { participantes: t.resultado.participantes, opciones: t.resultado.opciones.map(o => ({ id: o.id, texto: o.texto, votos: o.votos, personas: o.personas })), huella: t.resultado.huella } : null,
    ganador: t.ganador ? t.ganador.texto : null
  };
}

const ver = h(async (req, res) => {
  const p = await exigirHabilitada(req);
  const grupo = p.verif.grupo;
  const sem = horario.semana();
  const vigente = await temaVigente(grupo);
  const t = await cerrarSiVencio(await TemaSemana.findOne({ semana: sem, grupo }).lean());
  const yaVote = t ? await ParticipacionTema.exists({ temaId: String(t._id), userId: idDe(req) }) : null;
  res.json({ vigente, votacion: t ? vistaVotacion(t, yaVote) : null, proximaSemana: horario.semanaSiguiente(sem) });
});

const votar = h(async (req, res) => {
  const p = await exigirHabilitada(req);
  const t = await cerrarSiVencio(await TemaSemana.findById(V.id(req.params.id, 'La votación')).lean());
  if (!t) throw fallo('No encontramos esa votación.', 404);
  if (t.grupo !== p.verif.grupo) throw fallo('Esta votación es de otro grupo.', 403);
  if (t.estado !== 'abierta') throw fallo('La votación ya cerró.', 409);
  const votacion = { metodo: 'cuadratica', opciones: t.candidatos.map(c => ({ id: c.id })), creditos: t.creditos, maxVotosPorOpcion: t.maxVotosPorOpcion, permiteEnContra: false };
  const v = Q.validarAsignacion(votacion, req.body && req.body.asignacion);
  if (!v.ok) throw fallo(v.error || 'El voto no es válido.', 400);
  // Primero la constancia (impide votar dos veces); después la papeleta anónima.
  try { await ParticipacionTema.create({ temaId: String(t._id), userId: idDe(req) }); }
  catch (e) { if (e && e.code === 11000) throw fallo('Ya votaste en esta semana.', 409); throw e; }
  const { recibo, reciboHash } = Q.generarRecibo(String(t._id));
  await PapeletaTema.create({ temaId: String(t._id), reciboHash, asignacion: v.asignacion, costo: v.costo });
  await registrar({ tipo: 'voto_tema', actor: null, objeto: String(t._id), datos: { dia: new Date().toISOString().slice(0, 10) } });
  res.json({ ok: true, recibo, costo: v.costo });
});

// --- equipo: proponer los candidatos de una semana ---
const proponer = h(async (req, res) => {
  if (!esModerador(req.user)) throw fallo('Solo el equipo puede proponer los temas.', 403);
  const grupo = V.opcion(req.body && req.body.grupo, ['adulto', 'adolescente'], 'El grupo');
  const sem = /^\d{4}-W\d{2}$/.test(String(req.body && req.body.semana || '')) ? req.body.semana : horario.semana();
  const lista = V.lista(req.body && req.body.candidatos, { campo: 'Los temas', max: 5, maxLargo: 200 });
  if (lista.length < 3) throw fallo('Propón entre 3 y 5 temas, escritos como preguntas abiertas.', 400);
  const candidatos = lista.map((texto, i) => ({ id: 'c' + (i + 1) + '-' + crypto.randomBytes(3).toString('hex'), texto }));
  const existe = await TemaSemana.findOne({ semana: sem, grupo }).lean();
  if (existe && await PapeletaTema.exists({ temaId: String(existe._id) })) throw fallo('Esa votación ya recibió votos; no se pueden cambiar los temas.', 409);
  const t = existe
    ? await TemaSemana.findOneAndUpdate({ _id: existe._id }, { $set: { candidatos } }, { new: true, lean: true })
    : (await TemaSemana.create({ semana: sem, grupo, candidatos, cierra: horario.cierreVotacion(sem), creadoPor: idDe(req) })).toObject();
  await registrar({ tipo: 'temas_propuestos', actor: idDe(req), objeto: String(t._id), datos: { semana: sem, grupo, candidatos: lista } });
  res.json({ votacion: vistaVotacion(t, false) });
});

const listarEquipo = h(async (req, res) => {
  if (!esModerador(req.user)) throw fallo('Solo para el equipo.', 403);
  const sem = horario.semana();
  const semanas = [horario.semanaAnterior(sem), sem, horario.semanaSiguiente(sem)];
  const out = [];
  for (const s of semanas) for (const g of ['adulto', 'adolescente']) {
    const t = await cerrarSiVencio(await TemaSemana.findOne({ semana: s, grupo: g }).lean());
    out.push({ semana: s, grupo: g, votacion: t ? vistaVotacion(t, false) : null });
  }
  res.json({ semanaActual: sem, temas: out });
});

module.exports = { ver, votar, proponer, listarEquipo, temaVigente, cerrarSiVencio, respaldo };

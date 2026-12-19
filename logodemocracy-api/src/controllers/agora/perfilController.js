// Ágora: estado del módulo, verificación de edad, perfil de valores y resumen mensual.
'use strict';
const crypto = require('crypto');
const { Persona, Conversacion } = require('../../models/comunidad/conversa');
const didit = require('../../services/agora/didit');
const valores = require('../../services/agora/valores');
const logos = require('../../services/agora/logosIA');
const V = require('../../services/agora/validacion');
const { registrar } = require('../../services/agora/auditoria');
const { h, fallo, idDe, esModerador, esProbador, personaDe, habilitada } = require('./comun');

const VERSION = '2.0.0-conversaciones';
const DIA = 86400000;

function iaActiva() {
  try { const c = require('../../services/parecido/groq').configurados(); return Object.values(c).some(Boolean); } catch (e) { return false; }
}

const estado = h(async (req, res) => {
  res.json({ modulo: 'agora', version: VERSION, ia: iaActiva(), verificacion: didit.configurado() ? 'didit' : 'no_configurada', edadMinima: didit.EDAD_MINIMA() });
});

function vistaPersona(p, user) {
  const v = p.verif || {};
  const hab = habilitada(p);
  return {
    verificacion: { estado: v.estado || 'ninguna', grupo: v.grupo || null, pais: v.pais || null, modo: v.modo || null, vence: v.vence || null, motivo: v.motivo || null },
    perfil: p.perfil ? { valores: p.perfil.valores, dimensiones: p.perfil.dimensiones, principales: p.perfil.principales, frase: valores.describir(p.perfil) } : null,
    respuestas: p.respuestas && p.respuestas.length ? p.respuestas : null,
    suspendida: !!p.suspendida,
    habilitada: hab.ok, siguientePaso: hab.ok ? null : hab.paso,
    moderador: esModerador(user), probador: esProbador(user),
    verificacionDisponible: didit.configurado()
  };
}

const yo = h(async (req, res) => { res.json(vistaPersona(await personaDe(req), req.user)); });

function urlPagina(req) {
  const base = process.env.AGORA_URL_BASE || ('https://' + (req.headers['x-forwarded-host'] || req.headers.host || 'logodemocracy.tech'));
  return base.replace(/\/+$/, '') + '/pages/agora.html';
}

const iniciarVerificacion = h(async (req, res) => {
  const p = await personaDe(req);
  if (p.suspendida) throw fallo('Tu participación en Ágora está en pausa.', 403);
  if (p.verif && p.verif.estado === 'aprobada' && !(p.verif.vence && new Date(p.verif.vence) < new Date())) throw fallo('Tu edad ya está verificada.', 409);
  const referencia = crypto.randomBytes(16).toString('hex');
  const s = await didit.crearSesion({ referencia, volverA: urlPagina(req) + '?volver=verificacion' });
  await Persona.updateOne({ userId: idDe(req) }, { $set: { 'verif.estado': 'pendiente', 'verif.sesionId': s.sesionId, 'verif.referencia': referencia, 'verif.motivo': null } });
  res.json({ url: s.url });
});

// Aplica una decisión de Didit a la persona. Se usa tanto al volver de Didit como desde el webhook.
async function aplicarDecision(p, d) {
  const r = didit.interpretar(d, { referenciaEsperada: p.verif && p.verif.referencia, sal: process.env.AGORA_SAL || process.env.JWT_SECRET || '' });
  const set = { 'verif.estado': r.estado, 'verif.motivo': r.motivo || null };
  if (r.estado === 'aprobada') {
    if (r.huella && await Persona.exists({ 'verif.huella': r.huella, userId: { $ne: p.userId } })) {
      set['verif.estado'] = 'rechazada';
      set['verif.motivo'] = 'Este documento ya se usó para verificar otra cuenta de Ágora.';
    } else {
      Object.assign(set, {
        'verif.grupo': r.grupo, 'verif.pais': r.pais, 'verif.huella': r.huella, 'verif.modo': 'didit',
        'verif.fecha': new Date(), 'verif.vence': r.grupo === 'adolescente' ? new Date(Date.now() + 365 * DIA) : null
      });
    }
  }
  await Persona.updateOne({ userId: p.userId }, { $set: set });
  if (['aprobada', 'rechazada'].includes(set['verif.estado'])) {
    await registrar({ tipo: 'verificacion', actor: p.userId, datos: { estado: set['verif.estado'], grupo: set['verif.grupo'] || null, pais: set['verif.pais'] || null } });
  }
  return set['verif.estado'];
}

const comprobarVerificacion = h(async (req, res) => {
  const p = await personaDe(req);
  const sid = (p.verif && p.verif.sesionId) || null;
  if (!sid) throw fallo('No hay una verificación en curso.', 404);
  if (p.verif.estado === 'aprobada') return res.json(vistaPersona(p, req.user));
  await aplicarDecision(p, await didit.decision(sid));
  res.json(vistaPersona(await personaDe(req), req.user));
});

// Webhook de Didit. No confía en el cuerpo: vuelve a pedir el resultado con nuestra clave.
const webhook = h(async (req, res) => {
  if (process.env.DIDIT_WEBHOOK_SECRET && !didit.firmaValida(req.headers || {}, req.body || {}, req.rawBody)) {
    return res.status(401).json({ error: 'Firma inválida.' });
  }
  const sid = String((req.body && (req.body.session_id || req.body.sessionId)) || '');
  const p = sid ? await Persona.findOne({ 'verif.sesionId': sid }).lean() : null;
  if (p && p.verif.estado !== 'aprobada') {
    try { await aplicarDecision(p, await didit.decision(sid)); } catch (e) { console.error('[Ágora] webhook Didit:', e.message); }
  }
  res.json({ ok: true });
});

// Modo de prueba: solo para el equipo. Estas cuentas conversan únicamente entre sí.
const verificacionPrueba = h(async (req, res) => {
  if (!esProbador(req.user)) throw fallo('El modo de prueba es solo para el equipo de LogoDemocracy.', 403);
  const grupo = V.opcion(req.body && req.body.grupo, ['adulto', 'adolescente'], 'El grupo');
  const pais = /^[A-Z]{3}$/.test(String(req.body && req.body.pais || '')) ? req.body.pais : 'CHL';
  await personaDe(req);
  await Persona.updateOne({ userId: idDe(req) }, { $set: { 'verif.estado': 'aprobada', 'verif.grupo': grupo, 'verif.pais': pais, 'verif.modo': 'prueba', 'verif.fecha': new Date(), 'verif.vence': null, 'verif.motivo': null } });
  await registrar({ tipo: 'verificacion_prueba', actor: idDe(req), datos: { grupo, pais } });
  res.json(vistaPersona(await personaDe(req), req.user));
});

const cuestionario = h(async (req, res) => { res.json(valores.cuestionario()); });

const guardarValores = h(async (req, res) => {
  const p = await personaDe(req);
  const perfil = valores.calcularPerfil(req.body && req.body.respuestas);
  perfil.fecha = new Date().toISOString();
  await Persona.updateOne({ userId: p.userId }, { $set: { perfil, respuestas: req.body.respuestas.map(Number) } });
  res.json(vistaPersona(await personaDe(req), req.user));
});

// LOGOS reconstruye la postura para que la persona confirme que se entendió.
const reconstruir = h(async (req, res) => {
  const tema = V.texto(req.body && req.body.tema, { campo: 'El tema', min: 4, max: 300 });
  const postura = V.texto(req.body && req.body.postura, { campo: 'Tu postura', min: 15, max: 1500 });
  const cuidado = require('../../services/agora/cuidado').revisar(tema + '\n' + postura, { grupo: 'adolescente' });
  if (!cuidado.ok && cuidado.categoria !== 'riesgo') throw fallo(cuidado.motivo, 422);
  res.json(await logos.reconstruir({ tema, postura }));
});

// Resumen del mes: sin rachas ni puntos; solo lo que pasó en tus conversaciones.
const resumen = h(async (req, res) => {
  const uid = idDe(req);
  const ahora = new Date();
  const inicioMes = new Date(Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth(), 1));
  const lista = await Conversacion.find({ usuarios: uid, creada: { $gte: inicioMes }, estado: { $in: ['cierre', 'terminada'] } }).lean();
  const r = { mes: inicioMes.toISOString().slice(0, 7), conversaciones: lista.length, afines: 0, distintas: 0, paises: [], fidelidadRecibida: null, teHicieronPensar: 0, hicistePensar: 0, termometro: null };
  const paises = new Set(); const fid = []; const delta = [];
  for (const c of lista) {
    const i = c.usuarios.indexOf(uid), o = 1 - i;
    const yo = c.participantes[i] || {}, otro = c.participantes[o] || {};
    if (c.relacion === 'afin') r.afines++; else r.distintas++;
    if (otro.pais) paises.add(otro.pais);
    // Fidelidad que la otra persona dio al resumen que yo hice de su postura.
    if (Number.isFinite(otro.fidelidad)) fid.push(otro.fidelidad);
    if (yo.cierre && yo.cierre.meHizoPensar) r.teHicieronPensar++;
    if (otro.cierre && otro.cierre.meHizoPensar) r.hicistePensar++;
    if (yo.cierre && Number.isFinite(yo.cierre.termDespues) && Number.isFinite(yo.termAntes)) delta.push(yo.cierre.termDespues - yo.termAntes);
  }
  r.paises = [...paises];
  if (fid.length) r.fidelidadRecibida = Math.round(fid.reduce((a, b) => a + b, 0) / fid.length * 10) / 10;
  if (delta.length) r.termometro = Math.round(delta.reduce((a, b) => a + b, 0) / delta.length * 10) / 10;
  res.json(r);
});

module.exports = { estado, yo, iniciarVerificacion, comprobarVerificacion, webhook, verificacionPrueba, cuestionario, guardarValores, reconstruir, resumen, aplicarDecision, VERSION };

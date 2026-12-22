// Ágora: estado del módulo, verificación de edad, perfil de valores y resumen mensual.
'use strict';
const { Persona, Conversacion, Colegio, CodigoColegio, Espera } = require('../../models/comunidad/conversa');
const codigos = require('../../services/agora/codigos');
const valores = require('../../services/agora/valores');
const logos = require('../../services/agora/logosIA');
const V = require('../../services/agora/validacion');
const edad = require('../../services/agora/edad');
const { registrar } = require('../../services/agora/auditoria');
const { h, fallo, idDe, esModerador, esProbador, personaDe, habilitada } = require('./comun');

const VERSION = '2.2.0-proteccion-adolescentes';
const DIA = 86400000;

function iaActiva() {
  try { const c = require('../../services/parecido/groq').configurados(); return Object.values(c).some(Boolean); } catch (e) { return false; }
}

const estado = h(async (req, res) => {
  res.json({ modulo: 'agora', version: VERSION, ia: iaActiva(), verificacion: 'declaracion_y_colegios' });
});

function vistaPersona(p, user, extra) {
  const v = p.verif || {};
  const hab = habilitada(p);
  return Object.assign({
    verificacion: { estado: v.estado || 'ninguna', grupo: v.grupo || null, pais: v.pais || null, modo: v.modo || null, vence: v.vence || null, motivo: v.motivo || null },
    perfil: p.perfil ? { valores: p.perfil.valores, dimensiones: p.perfil.dimensiones, principales: p.perfil.principales, frase: valores.describir(p.perfil) } : null,
    respuestas: p.respuestas && p.respuestas.length ? p.respuestas : null,
    suspendida: !!p.suspendida,
    habilitada: hab.ok, siguientePaso: hab.ok ? null : hab.paso,
    moderador: esModerador(user), probador: esProbador(user)
  }, extra || {});
}

const yo = h(async (req, res) => {
  const colegio = await Colegio.findOne({ responsableUserId: idDe(req) }).lean();
  res.json(vistaPersona(await personaDe(req), req.user, { colegioResponsable: colegio ? { id: String(colegio._id), nombre: colegio.nombre, estado: colegio.estado } : null }));
});

// Texto exacto que acepta una persona adulta. Si cambia, se sube la versión.
const DECLARACION = 'Declaro bajo mi responsabilidad que tengo 18 años o más. Entiendo que Ágora tiene un espacio separado para adolescentes y que mentir sobre mi edad es causa de expulsión.';
const PAISES = /^[A-Z]{3}$/;

// Adultos: declaración de mayoría de edad. No se pide ni se lee ningún documento.
const declararAdulto = h(async (req, res) => {
  const p = await personaDe(req);
  if (p.suspendida) throw fallo('Tu participación en Ágora está en pausa.', 403);
  // Quien entró como estudiante no puede pasarse al espacio de adultos antes de cumplir 18.
  const previa = p.verif || {};
  if (previa.grupo === 'adolescente' && previa.modo === 'colegio' && !(previa.mayorDesde && new Date(previa.mayorDesde) <= new Date())) {
    await registrar({ tipo: 'adulto_rechazado', actor: p.userId, datos: { motivo: 'cuenta de estudiante' } });
    throw fallo('Esta cuenta entró como estudiante de 14 a 17 años. Podrá usar el espacio de personas adultas cuando cumplas 18.', 403);
  }
  if (!(req.body && req.body.acepto === true)) throw fallo('Para continuar debes declarar que tienes 18 años o más.', 400);
  const pais = String(req.body.pais || '');
  if (!PAISES.test(pais)) throw fallo('Elige tu país.', 400);
  await Persona.updateOne({ userId: p.userId }, { $set: {
    'verif.estado': 'aprobada', 'verif.grupo': 'adulto', 'verif.pais': pais, 'verif.modo': 'declaracion', 'verif.colegioId': null, 'verif.codigoId': null,
    'verif.textoDeclaracion': DECLARACION, 'verif.fecha': new Date(), 'verif.vence': null, 'verif.motivo': null, 'verif.adultoDesde': previa.adultoDesde || new Date(), 'verif.mayorDesde': null } });
  await Espera.deleteOne({ userId: p.userId, estado: 'esperando' });
  await registrar({ tipo: 'declaracion_adulto', actor: p.userId, datos: { pais } });
  res.json(vistaPersona(await personaDe(req), req.user));
});

// Adolescentes: código de curso entregado por un colegio aprobado.
const usarCodigo = h(async (req, res) => {
  const p = await personaDe(req);
  if (p.suspendida) throw fallo('Tu participación en Ágora está en pausa.', 403);
  // Quien ya declaró ser adulto no puede pasar al espacio de adolescentes.
  if (p.verif && (p.verif.adultoDesde || (p.verif.grupo === 'adulto' && p.verif.modo !== 'prueba'))) throw fallo('Esta cuenta está registrada como adulta. El espacio de adolescentes es solo para estudiantes de 14 a 17 años.', 403);
  if (await Colegio.exists({ responsableUserId: p.userId })) throw fallo('Las cuentas responsables de un colegio no pueden entrar al espacio de adolescentes.', 403);
  if (!(req.body && req.body.acepto === true)) throw fallo('Confirma que tienes entre 14 y 17 años.', 400);
  const e = edad.analizar(req.body.nacimiento);
  if (!e) throw fallo('Elige el mes y el año en que naciste.', 400);
  if (e.menorDe14 || e.mayorDe17) {
    await registrar({ tipo: 'edad_fuera_de_rango', actor: p.userId, datos: { caso: e.menorDe14 ? 'menor de 14' : 'mayor de 17' } });
    throw fallo('Este espacio es solo para estudiantes de 14 a 17 años.', 403);
  }
  if (e.menorDe16 && req.body.autorizacion !== true) throw fallo('Si tienes menos de 16 años, necesitas la autorización de tu mamá, papá o tutor.', 400, 'autorizacion');
  // La primera fecha declarada manda: no se puede cambiar para quedarse más tiempo ni para salir antes.
  const mayorDesde = p.verif && p.verif.mayorDesde ? new Date(p.verif.mayorDesde) : e.mayorDesde;
  if (mayorDesde <= new Date()) throw fallo('Este espacio es solo para estudiantes de 14 a 17 años.', 403);
  const codigo = codigos.normalizar(req.body && req.body.codigo);
  if (!codigo) throw fallo('El código tiene el formato AGORA-XXXX-XXXX. Revísalo con tu profesor o profesora.', 400);
  const c = await CodigoColegio.findOne({ huella: codigos.huella(codigo, salCodigos()) }).lean();
  const problema = codigos.vigente(c);
  if (problema) throw fallo(problema, 400);
  const col = await Colegio.findById(c.colegioId).lean();
  if (!col || col.estado !== 'aprobado') throw fallo('El colegio de este código no está habilitado en este momento.', 403);
  // Se descuenta un uso de forma atómica (evita pasarse del máximo si muchos lo usan a la vez).
  const usado = await CodigoColegio.findOneAndUpdate({ _id: c._id, activo: true, usos: { $lt: c.maxUsos } }, { $inc: { usos: 1 } }, { new: true, lean: true });
  if (!usado) throw fallo('Este código ya se usó todas las veces permitidas. Pide uno nuevo a tu colegio.', 400);
  await Persona.updateOne({ userId: p.userId }, { $set: {
    'verif.estado': 'aprobada', 'verif.grupo': 'adolescente', 'verif.pais': col.pais, 'verif.modo': 'colegio', 'verif.colegioId': String(col._id), 'verif.codigoId': String(c._id),
    'verif.textoDeclaracion': 'Confirmo que tengo entre 14 y 17 años.' + (e.menorDe16 ? ' Mi mamá, papá o tutor autorizó por escrito que participe.' : ''),
    'verif.fecha': new Date(), 'verif.vence': new Date(Math.min(Date.now() + 365 * DIA, e.salida.getTime(), mayorDesde.getTime())), 'verif.motivo': null, 'verif.mayorDesde': mayorDesde } });
  await Espera.deleteOne({ userId: p.userId, estado: 'esperando' });
  await registrar({ tipo: 'ingreso_estudiante', actor: p.userId, objeto: String(col._id), datos: { codigo: c.pista } });
  res.json(vistaPersona(await personaDe(req), req.user));
});

function salCodigos() { return process.env.AGORA_SAL || process.env.JWT_SECRET || ''; }

// Modo de prueba: solo para el equipo. Estas cuentas conversan únicamente entre sí.
const verificacionPrueba = h(async (req, res) => {
  if (!esProbador(req.user)) throw fallo('El modo de prueba es solo para el equipo de LogoDemocracy.', 403);
  const grupo = V.opcion(req.body && req.body.grupo, ['adulto', 'adolescente'], 'El grupo');
  const pais = /^[A-Z]{3}$/.test(String(req.body && req.body.pais || '')) ? req.body.pais : 'CHL';
  await personaDe(req);
  await Persona.updateOne({ userId: idDe(req) }, { $set: { 'verif.estado': 'aprobada', 'verif.grupo': grupo, 'verif.pais': pais, 'verif.modo': 'prueba', 'verif.fecha': new Date(), 'verif.vence': null, 'verif.motivo': null } });
  await Espera.deleteOne({ userId: idDe(req), estado: 'esperando' });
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

module.exports = { estado, yo, declararAdulto, usarCodigo, verificacionPrueba, cuestionario, guardarValores, reconstruir, resumen, salCodigos, DECLARACION, VERSION };

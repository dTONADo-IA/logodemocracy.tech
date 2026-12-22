// Colegios: inscripción, aprobación por el equipo y códigos de curso para estudiantes.
'use strict';
const { Persona, Colegio, CodigoColegio, Espera } = require('../../models/comunidad/conversa');
const codigos = require('../../services/agora/codigos');
const V = require('../../services/agora/validacion');
const { registrar } = require('../../services/agora/auditoria');
const { h, fallo, idDe, esModerador, personaDe } = require('./comun');
const { salCodigos } = require('./perfilController');

const DIA = 86400000;
const COMPROMISOS = [
  'Entregaré los códigos solo a estudiantes de 14 a 17 años de nuestro colegio.',
  'No compartiré los códigos en redes sociales ni en lugares públicos.',
  'Desactivaré un código si sé que llegó a personas que no corresponde.',
  'El colegio informará a las familias que sus estudiantes participan en Ágora.',
  'Antes de entregar un código a estudiantes menores de 16 años, el colegio tendrá la autorización escrita de su mamá, papá o tutor.'
];

function vistaColegio(c) {
  return { id: String(c._id), nombre: c.nombre, rbd: c.rbd, pais: c.pais, ciudad: c.ciudad, estado: c.estado, nota: c.nota, responsable: c.responsable, estudiantesEstimados: c.estudiantesEstimados, creado: c.createdAt };
}
function vistaCodigo(k, ahora = new Date()) {
  return { id: String(k._id), pista: k.pista, etiqueta: k.etiqueta, usos: k.usos, maxUsos: k.maxUsos, vence: k.vence, activo: k.activo, vigente: !codigos.vigente(k, ahora) };
}

// Saca del espacio a las y los estudiantes que cumplen el filtro (de un colegio o de un código).
async function sacarEstudiantes(filtro, motivo) {
  const f = Object.assign({ 'verif.grupo': 'adolescente', 'verif.estado': 'aprobada' }, filtro);
  const salen = await Persona.find(f).lean();
  if (!salen.length) return 0;
  await Persona.updateMany(f, { $set: { 'verif.estado': 'revocada', 'verif.motivo': motivo } });
  await Espera.deleteMany({ userId: { $in: salen.map(x => x.userId) } });
  return salen.length;
}

// Pedir la inscripción. Lo hace una persona adulta (que ya declaró su mayoría de edad).
const solicitar = h(async (req, res) => {
  const p = await personaDe(req);
  if (!(p.verif && p.verif.estado === 'aprobada' && p.verif.grupo === 'adulto')) throw fallo('Primero declara que tienes 18 años o más en «Verificar mi edad».', 403);
  if (await Colegio.exists({ responsableUserId: idDe(req), estado: { $in: ['pendiente', 'aprobado'] } })) throw fallo('Ya tienes un colegio inscrito o en revisión.', 409);
  const b = req.body || {};
  if (b.acepto !== true) throw fallo('Para inscribir al colegio debes aceptar los compromisos.', 400);
  const r = b.responsable || {};
  const datos = {
    nombre: V.texto(b.nombre, { campo: 'El nombre del colegio', min: 3, max: 160 }),
    rbd: V.texto(b.rbd, { campo: 'El RBD', max: 20, requerido: false }) || null,
    pais: /^[A-Z]{3}$/.test(String(b.pais || '')) ? b.pais : fallo2('Elige el país del colegio.'),
    ciudad: V.texto(b.ciudad, { campo: 'La ciudad', max: 80, requerido: false }) || null,
    responsableUserId: idDe(req),
    responsable: {
      nombre: V.texto(r.nombre, { campo: 'Tu nombre', min: 3, max: 120 }),
      cargo: V.texto(r.cargo, { campo: 'Tu cargo', min: 3, max: 120 }),
      correo: V.texto(r.correo, { campo: 'Tu correo institucional', min: 6, max: 160 })
    },
    estudiantesEstimados: Number.isInteger(Number(b.estudiantes)) && Number(b.estudiantes) > 0 ? Math.min(5000, Number(b.estudiantes)) : null,
    estado: 'pendiente', aceptoCompromisos: new Date()
  };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(datos.responsable.correo)) throw fallo('Escribe un correo válido.', 400);
  if (datos.pais === 'CHL' && datos.rbd && !/^\d{1,6}(-?\d)?$/.test(datos.rbd)) throw fallo('El RBD son solo números (por ejemplo 8485 o 8485-7).', 400);
  const c = await Colegio.create(datos);
  await registrar({ tipo: 'colegio_solicitud', actor: idDe(req), objeto: String(c._id), datos: { nombre: datos.nombre, pais: datos.pais } });
  res.json({ colegio: vistaColegio(c.toObject ? c.toObject() : c) });
});
function fallo2(m) { throw fallo(m, 400); }

async function miColegio(req) {
  const c = await Colegio.findOne({ responsableUserId: idDe(req) }).sort({ createdAt: -1 }).lean();
  if (!c) throw fallo('No tienes un colegio inscrito.', 404);
  return c;
}

const mio = h(async (req, res) => {
  const c = await Colegio.findOne({ responsableUserId: idDe(req) }).sort({ createdAt: -1 }).lean();
  if (!c) return res.json({ colegio: null, compromisos: COMPROMISOS });
  const lista = c.estado === 'aprobado' ? await CodigoColegio.find({ colegioId: String(c._id) }).sort({ creado: -1 }).limit(100).lean() : [];
  const estudiantes = await Persona.countDocuments({ 'verif.colegioId': String(c._id), 'verif.estado': 'aprobada' });
  res.json({ colegio: vistaColegio(c), codigos: lista.map(k => vistaCodigo(k)), estudiantes, compromisos: COMPROMISOS });
});

// Crear un código de curso. El código se muestra una sola vez; después solo sus últimos 4 caracteres.
const crearCodigo = h(async (req, res) => {
  const c = await miColegio(req);
  if (c.estado !== 'aprobado') throw fallo('El colegio aún no está aprobado.', 403);
  const b = req.body || {};
  const etiqueta = V.texto(b.etiqueta, { campo: 'El curso', min: 1, max: 60 });
  const maxUsos = Math.max(1, Math.min(60, Number.isInteger(Number(b.usos)) ? Number(b.usos) : 40));
  const dias = Math.max(1, Math.min(60, Number.isInteger(Number(b.dias)) ? Number(b.dias) : 14));
  const activos = await CodigoColegio.countDocuments({ colegioId: String(c._id), activo: true, vence: { $gt: new Date() } });
  if (activos >= 30) throw fallo('Tienes 30 códigos activos. Desactiva alguno antes de crear otro.', 409);
  let codigo, k;
  for (let i = 0; i < 4 && !k; i++) {
    codigo = codigos.generar();
    try {
      k = await CodigoColegio.create({ colegioId: String(c._id), huella: codigos.huella(codigo, salCodigos()), pista: codigo.slice(-4), etiqueta, maxUsos, vence: new Date(Date.now() + dias * DIA), creadoPor: idDe(req) });
    } catch (e) { if (!(e && e.code === 11000)) throw e; }
  }
  if (!k) throw fallo('No pudimos crear el código. Intenta de nuevo.', 500);
  await registrar({ tipo: 'codigo_creado', actor: idDe(req), objeto: String(c._id), datos: { pista: k.pista, maxUsos, dias } });
  res.json({ codigo, detalle: vistaCodigo(k.toObject ? k.toObject() : k) });
});

// Con ?sacar=1 también pierden el acceso quienes ya entraron con él (por si el código se filtró).
const desactivarCodigo = h(async (req, res) => {
  const c = await miColegio(req);
  const r = await CodigoColegio.findOneAndUpdate({ _id: V.id(req.params.codigoId, 'El código'), colegioId: String(c._id) }, { $set: { activo: false } }, { new: true, lean: true });
  if (!r) throw fallo('No encontramos ese código.', 404);
  const sacados = String(req.query && req.query.sacar) === '1' ? await sacarEstudiantes({ 'verif.codigoId': String(r._id) }, 'Tu colegio anuló el código con que entraste. Pide uno nuevo a tu profesor o profesora.') : 0;
  await registrar({ tipo: 'codigo_desactivado', actor: idDe(req), objeto: String(c._id), datos: { pista: r.pista, sacados } });
  res.json({ ok: true, sacados });
});

// --- equipo ---
const listarEquipo = h(async (req, res) => {
  if (!esModerador(req.user)) throw fallo('Solo para el equipo.', 403);
  const lista = await Colegio.find({}).sort({ createdAt: -1 }).limit(200).lean();
  const orden = { pendiente: 0, aprobado: 1, suspendido: 2, rechazado: 3 };
  lista.sort((a, b) => orden[a.estado] - orden[b.estado]);
  res.json({ colegios: lista.map(vistaColegio), pendientes: lista.filter(c => c.estado === 'pendiente').length });
});

// Aprobar, rechazar, suspender o reactivar. Suspender desactiva sus códigos y saca a sus estudiantes.
const resolver = h(async (req, res) => {
  if (!esModerador(req.user)) throw fallo('Solo para el equipo.', 403);
  const c = await Colegio.findById(V.id(req.params.id, 'El colegio')).lean();
  if (!c) throw fallo('No encontramos ese colegio.', 404);
  const accion = V.opcion(req.body && req.body.accion, ['aprobar', 'rechazar', 'suspender', 'reactivar'], 'La acción');
  const nota = V.texto(req.body && req.body.nota, { campo: 'La nota', max: 400, requerido: false }) || null;
  const estado = { aprobar: 'aprobado', rechazar: 'rechazado', suspender: 'suspendido', reactivar: 'aprobado' }[accion];
  await Colegio.updateOne({ _id: c._id }, { $set: { estado, nota, revisadoPor: idDe(req) } });
  if (accion === 'suspender' || accion === 'rechazar') {
    await CodigoColegio.updateMany({ colegioId: String(c._id) }, { $set: { activo: false } });
    await sacarEstudiantes({ 'verif.colegioId': String(c._id) }, 'Tu colegio ya no está habilitado en Ágora. Pide un código nuevo a tu colegio.');
  }
  await registrar({ tipo: 'colegio_' + accion, actor: idDe(req), objeto: String(c._id), datos: { nota } });
  res.json({ ok: true, estado });
});

module.exports = { solicitar, mio, crearCodigo, desactivarCodigo, listarEquipo, resolver, COMPROMISOS };

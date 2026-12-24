// Municipal (función nueva «municipal»). Tres lugares distintos:
//   vecinos    cuentan, preguntan y dicen si quedó resuelto
//   autoridad  lee, avisa que revisa y responde; no puede ocultar, editar ni borrar
//   equipo     LogoDemocracy: solo retira contenido ilegal, y queda a la vista el motivo
'use strict';
const { Comuna, Caso } = require('../models/comunidad/municipal');
const R = require('../services/municipal/reglas');
const V = require('../services/agora/validacion');
const cuidado = require('../services/agora/cuidado');
const { registrar } = require('../services/agora/auditoria');
const { fallo, idDe } = require('./agora/comun');

const ID = R.COMUNA.id;
const h = fn => async (req, res) => {
  try { res.set('Cache-Control', 'no-store'); await fn(req, res); } catch (e) {
    if (e && e.status && e.status < 500) return res.status(e.status).json({ error: e.message, codigo: e.codigo });
    console.error('[Municipal]', req.method, e && e.message);
    res.status(500).json({ error: 'No se pudo completar. Intenta de nuevo.' });
  }
};
const numero = req => { const n = Number(req.params.numero); if (!Number.isInteger(n) || n < 1) throw fallo('El número no es válido.', 400); return n; };
const esEquipo = u => !!u && u.role === 'admin';
async function esAutoridad(u) {
  if (esEquipo(u)) return true;                       // para mostrar el producto mientras no hay un municipio real
  const c = await Comuna.findById(ID).lean();
  return !!c && c.autoridades.includes(String(u._id));
}
async function siguiente(cuantos = 1) {
  const c = await Comuna.findOneAndUpdate({ _id: ID }, { $inc: { seq: cuantos } }, { upsert: true, new: true, lean: true });
  return c.seq - cuantos + 1;
}
const todos = () => Caso.find({ comuna: ID }).sort({ fecha: -1 }).limit(500).lean();
// Un aporte es público: se cuidan los datos de contacto y las señales de riesgo antes de guardarlo.
function cuidar(texto) {
  if (cuidado.autolesion(texto)) throw fallo(cuidado.APOYO, 422, 'apoyo');
  const c = cuidado.contacto(texto);
  if (c) throw fallo('Tu texto parece incluir ' + c + '. Lo leerán otras personas: quítalo antes de enviar.', 422, 'cuidado');
  if (cuidado.sexual(texto)) throw fallo('Tu texto incluye contenido sexual explícito, que no está permitido.', 422, 'cuidado');
}

const comuna = h(async (req, res) => {
  res.json(Object.assign({ autoridad: await esAutoridad(req.user), equipo: esEquipo(req.user), motivos: R.MOTIVOS }, R.COMUNA));
});
const casos = h(async (req, res) => { const uid = idDe(req); res.json({ casos: (await todos()).map(c => R.paraVecinos(c, uid)) }); });
const crear = h(async (req, res) => {
  const b = req.body || {}, clase = V.opcion(b.clase, ['problema', 'pregunta'], 'El tipo de aporte');
  const d = { comuna: ID, clase, autor: idDe(req) };
  if (clase === 'problema') { d.tema = V.opcion(b.tema, R.COMUNA.temas, 'El tema'); d.sector = V.opcion(b.sector, R.COMUNA.sectores, 'El sector'); }
  d.texto = V.texto(b.texto, { campo: 'El texto', min: 10, max: 1000 });
  cuidar(d.texto);
  // El nombre se guarda solo si la persona lo autorizó.
  if (b.autoriza === true) { d.nombre = V.texto(b.nombre, { campo: 'Tu nombre', min: 2, max: 80 }); cuidar(d.nombre); }
  d.numero = await siguiente();
  await Caso.create(d);
  res.status(201).json({ numero: d.numero });
});
// Solo quien contó el problema dice si quedó resuelto.
const evaluar = h(async (req, res) => {
  const ok = req.body && req.body.resuelto;
  if (typeof ok !== 'boolean') throw fallo('Di si quedó resuelto o sigue igual.', 400);
  const c = await Caso.findOneAndUpdate({ comuna: ID, numero: numero(req), autor: idDe(req), estado: 'respondido', retiro: null },
    { $set: ok ? { estado: 'resuelto' } : { estado: 'reabierto', desde: new Date() } }, { new: true, lean: true });
  if (!c) throw fallo('Solo puedes evaluar una respuesta a algo que tú enviaste.', 409);
  res.json({ ok: true });
});
const quitarNombre = h(async (req, res) => {
  const c = await Caso.findOneAndUpdate({ comuna: ID, numero: numero(req), autor: idDe(req) }, { $set: { nombre: null } }, { new: true, lean: true });
  if (!c) throw fallo('No encontramos ese aporte entre los tuyos.', 404);
  res.json({ ok: true });
});

const soloAutoridad = async (req, res, next) => {
  try { if (await esAutoridad(req.user)) return next(); res.status(403).json({ error: 'Este panel es solo para el equipo del municipio.' }); }
  catch (e) { res.status(503).json({ error: 'No se pudo comprobar tu permiso. Intenta de nuevo.' }); }
};
const soloEquipo = (req, res, next) => (esEquipo(req.user) ? next() : res.status(403).json({ error: 'Solo el equipo de LogoDemocracy puede hacer esto.' }));

const panel = h(async (req, res) => { res.json(R.paraAutoridad(await todos())); });
const responder = h(async (req, res) => {
  const n = numero(req), texto = V.texto(req.body && req.body.texto, { campo: 'La respuesta', min: 10, max: 1000 });
  const c = await Caso.findOneAndUpdate({ comuna: ID, numero: n, retiro: null }, { $push: { respuestas: { texto, fecha: new Date() } }, $set: { estado: 'respondido' } }, { new: true, lean: true });
  if (!c) throw fallo('No encontramos ese número.', 404);
  await registrar({ tipo: 'municipal_respuesta', actor: idDe(req), objeto: ID + ':' + n });
  res.json({ ok: true });
});
// «En revisión» sigue contando como sin respuesta.
const revisar = h(async (req, res) => {
  const c = await Caso.findOneAndUpdate({ comuna: ID, numero: numero(req), retiro: null, estado: { $in: ['recibido', 'reabierto'] } }, { $set: { estado: 'revision' } }, { new: true, lean: true });
  if (!c) throw fallo('Ese número no está esperando una respuesta.', 409);
  res.json({ ok: true });
});

const retirar = h(async (req, res) => {
  const n = numero(req), motivo = V.opcion(req.body && req.body.motivo, Object.keys(R.MOTIVOS), 'El motivo');
  const c = await Caso.findOneAndUpdate({ comuna: ID, numero: n, retiro: null }, { $set: { retiro: { motivo, fecha: new Date() } } }, { new: true, lean: true });
  if (!c) throw fallo('No encontramos ese número, o ya se retiró.', 404);
  await registrar({ tipo: 'municipal_retiro', actor: idDe(req), objeto: ID + ':' + n, datos: { motivo } });
  res.json({ ok: true });
});
// Vuelve a cargar los casos ficticios. No toca lo que escribieron las personas.
const ejemplo = h(async (req, res) => {
  const l = R.ejemplos();
  await Caso.deleteMany({ comuna: ID, ejemplo: true });
  let n = await siguiente(l.length);
  for (const c of l) await Caso.create(Object.assign(c, { numero: n++ }));
  res.json({ ok: true, casos: l.length });
});
module.exports = { comuna, casos, crear, evaluar, quitarNombre, soloAutoridad, soloEquipo, panel, responder, revisar, retirar, ejemplo };

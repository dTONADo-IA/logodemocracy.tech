// Una conversación de Ágora: acuerdos, mensajes con la regla de reformular,
// ayudas de LOGOS, cuidado (filtros + IA + reporte) y cierre.
'use strict';
const { Persona, Espera, Conversacion, Mensaje, Par, Alerta } = require('../../models/comunidad/conversa');
const cuidado = require('../../services/agora/cuidado');
const logos = require('../../services/agora/logosIA');
const { estadoTurno, porConfirmar } = require('../../services/agora/turnos');
const { clavePar } = require('../../services/agora/emparejamiento');
const V = require('../../services/agora/validacion');
const { registrar } = require('../../services/agora/auditoria');
const { avisar } = require('../../services/agora/avisos');
const { h, fallo, idDe, exigirEnGrupo } = require('./comun');

const MIN = 60000;
const DURACION_MS = 20 * MIN;
const NO_LLEGO_MS = 2 * MIN;       // si la otra persona no aparece en 2 min, se busca a otra
const PRESENTE_MS = 20 * 1000;
const CIERRE_MAX_MS = 15 * MIN;    // tiempo para completar el cierre antes de archivar
const REVISION_CADA = { adolescente: 4, adulto: 6 };
const DIAS_CON_ALERTA = 180;
// Entre adolescentes, estas señales suspenden de inmediato a la persona señalada hasta que el equipo revise.
const GRAVES_IA = ['grooming', 'sexual', 'contacto', 'acoso'];
const GRAVES_REPORTE = { adulto: ['sexual', 'menor'], adolescente: ['sexual', 'menor', 'contacto', 'acoso'] };
const PREVENTIVA = 'Reportes en revisión';

async function cargar(req) {
  const c = await Conversacion.findById(V.id(req.params.id, 'La conversación')).lean();
  if (!c) throw fallo('No encontramos esa conversación.', 404);
  const yo = c.usuarios.indexOf(idDe(req));
  if (yo < 0) throw fallo('Esta conversación no es tuya.', 403);
  return { c, yo, otro: 1 - yo };
}

async function sistema(convId, texto) {
  const c = await Conversacion.findOneAndUpdate({ _id: convId }, { $inc: { seq: 1 } }, { new: true, lean: true });
  await Mensaje.create({ conversacionId: String(convId), seq: c.seq, de: -1, tipo: 'sistema', texto });
}

async function liberarEsperas(c) { await Espera.deleteMany({ conversacionId: String(c._id) }); }

// Transiciones por tiempo. Se aplican cada vez que alguien consulta (no hay procesos de fondo).
async function aplicarTiempo(c, ahora = new Date()) {
  const t = ahora.getTime();
  const llego = p => p.acepto || (p.visto && t - new Date(p.visto).getTime() < PRESENTE_MS);
  const edad = t - new Date(c.creada).getTime();
  if (c.estado === 'acuerdos' && ((edad > NO_LLEGO_MS && !c.participantes.every(llego)) || edad > 3 * NO_LLEGO_MS)) {
    const r = await Conversacion.findOneAndUpdate({ _id: c._id, estado: 'acuerdos' }, { $set: { estado: 'cancelada', cerrada: ahora } }, { new: true, lean: true });
    if (r) {
      // Quien sí llegó vuelve a la sala con su antigüedad; quien no llegó sale de la espera.
      for (let i = 0; i < 2; i++) {
        const p = c.participantes[i];
        if (llego(p)) await Espera.updateOne({ userId: p.userId, conversacionId: String(c._id) }, { $set: { estado: 'esperando', conversacionId: null, visto: ahora } });
        else await Espera.deleteOne({ userId: p.userId, conversacionId: String(c._id) });
      }
      await Par.deleteOne({ clave: clavePar(c.usuarios[0], c.usuarios[1]) }); // no alcanzaron a conversar
      return r;
    }
  }
  if (c.estado === 'activa' && c.termina && t > new Date(c.termina).getTime()) {
    const r = await Conversacion.findOneAndUpdate({ _id: c._id, estado: 'activa' }, { $set: { estado: 'cierre' } }, { new: true, lean: true });
    if (r) { await sistema(c._id, 'Terminó el tiempo. Pasen al cierre: cuenta lo mejor de lo que dijo la otra persona.'); await liberarEsperas(c); await vigilarConIA(r, r.seq, true); return r; }
  }
  if (c.estado === 'cierre') {
    const ambos = c.participantes.every(p => p.cierre || p.salio);
    const vencio = c.termina && t > new Date(c.termina).getTime() + CIERRE_MAX_MS;
    if (ambos || vencio) {
      const r = await Conversacion.findOneAndUpdate({ _id: c._id, estado: 'cierre' }, { $set: { estado: 'terminada', cerrada: ahora } }, { new: true, lean: true });
      if (r) return r;
    }
  }
  return Conversacion.findById(c._id).lean();
}

function vistaMensaje(m, yo) {
  return { seq: m.seq, de: m.de === -1 ? 'sistema' : m.de === yo ? 'yo' : 'otro', tipo: m.tipo, texto: m.texto, refSeq: m.refSeq, estado: m.estado, fecha: m.fecha };
}

function vista(c, yo, mensajes, todos, ahora = Date.now()) {
  const otro = 1 - yo;
  const pYo = c.participantes[yo], pOtro = c.participantes[otro];
  const turno = c.estado === 'activa' ? estadoTurno(todos, yo, ahora) : null;
  return {
    id: String(c._id), estado: c.estado, tema: c.tema, relacion: c.relacion, grupo: c.grupo, prueba: !!c.prueba,
    encuentroId: c.encuentroId, ronda: c.ronda, inicio: c.inicio, termina: c.termina, ahora: new Date(ahora),
    yo: { alias: pYo.alias, acepto: pYo.acepto, cierreHecho: !!pYo.cierre, fidelidadDada: pYo.fidelidad != null },
    otro: {
      alias: pOtro.alias, pais: pOtro.pais, acepto: pOtro.acepto, salio: !!pOtro.salio,
      presente: !!(pOtro.visto && ahora - new Date(pOtro.visto).getTime() < PRESENTE_MS),
      postura: (pOtro.reconstruccion && pOtro.reconstruccion.afirmacion) || pOtro.postura || '',
      cierreHecho: !!pOtro.cierre,
      // Lo que la otra persona escribió como "lo mejor de tu postura", para que digas si es fiel.
      steelmanSobreTi: pOtro.cierre && (c.estado === 'cierre' || c.estado === 'terminada') ? pOtro.cierre.steelman : null
    },
    pausa: c.estado === 'pausada' ? { mensaje: 'La conversación está en pausa mientras el equipo de cuidado la revisa.', apoyo: c.pausa && c.pausa.categoria === 'autolesion' ? cuidado.APOYO : null } : null,
    turno, porConfirmar: c.estado === 'activa' ? porConfirmar(todos, yo) : [],
    mensajes: mensajes.map(m => vistaMensaje(m, yo))
  };
}

const ver = h(async (req, res) => {
  let { c, yo } = await cargar(req);
  const ahora = new Date();
  await Conversacion.updateOne({ _id: c._id }, { $set: { ['participantes.' + yo + '.visto']: ahora } });
  c = await aplicarTiempo(await Conversacion.findById(c._id).lean(), ahora);
  const desde = Number.isInteger(Number(req.query.desde)) ? Number(req.query.desde) : -1;
  const todos = await Mensaje.find({ conversacionId: String(c._id) }).sort({ seq: 1 }).limit(800).lean();
  res.json(vista(c, yo, todos.filter(m => m.seq > desde), todos, ahora.getTime()));
});

const aceptar = h(async (req, res) => {
  const { c, yo } = await cargar(req);
  if (c.estado !== 'acuerdos') throw fallo('La conversación ya empezó o terminó.', 409);
  await exigirEnGrupo(req, c.grupo);
  await Conversacion.updateOne({ _id: c._id }, { $set: { ['participantes.' + yo + '.acepto']: true, ['participantes.' + yo + '.visto']: new Date() } });
  const ahora = new Date();
  const limite = c.limiteRonda ? Math.min(ahora.getTime() + DURACION_MS, new Date(c.limiteRonda).getTime()) : ahora.getTime() + DURACION_MS;
  const r = await Conversacion.findOneAndUpdate(
    { _id: c._id, estado: 'acuerdos', 'participantes.0.acepto': true, 'participantes.1.acepto': true },
    { $set: { estado: 'activa', inicio: ahora, termina: new Date(limite) } }, { new: true, lean: true });
  if (r) await sistema(c._id, 'Las dos partes aceptaron los acuerdos. Tienen ' + Math.round((limite - ahora.getTime()) / MIN) + ' minutos. Cualquiera puede empezar.');
  res.json({ ok: true, empezo: !!r });
});

// Señala una conversación para el equipo y, si corresponde, la pausa.
// Guarda la alerta y avisa por correo al equipo. Devuelve el envío para esperarlo al final.
async function crearAlerta(c, datos) {
  const anteriores = await Alerta.find({ conversacionId: String(c._id) }).lean();
  await Alerta.create(Object.assign({ conversacionId: String(c._id), grupo: c.grupo }, datos));
  // En el modo de prueba no se molesta al equipo.
  return { envio: c.prueba ? Promise.resolve('prueba') : avisar({ grupo: c.grupo, categoria: datos.categoria }, anteriores) };
}
async function alertar(c, datos, pausar) {
  const { envio } = await crearAlerta(c, datos);
  if (pausar) {
    const r = await Conversacion.findOneAndUpdate({ _id: c._id, estado: { $in: ['acuerdos', 'activa'] } }, { $set: { estado: 'pausada', pausa: { por: datos.tipo, categoria: datos.categoria, fecha: new Date() } } }, { new: true, lean: true });
    if (r) await sistema(c._id, 'La conversación quedó en pausa mientras el equipo de cuidado la revisa.');
  }
  await conservar(c._id);
  await envio; // en Vercel, lo que queda pendiente al responder puede no ejecutarse
}
// Con una alerta, los mensajes se conservan 180 días para que el equipo pueda revisarlos.
async function conservar(convId) {
  await Mensaje.updateMany({ conversacionId: String(convId) }, { $set: { expira: new Date(Date.now() + DIAS_CON_ALERTA * 86400000) } });
}

async function suspenderPreventiva(userId) {
  await Persona.updateOne({ userId, suspendida: { $ne: true } }, { $set: { suspendida: true, motivoSuspension: PREVENTIVA } });
  await Espera.deleteOne({ userId, estado: 'esperando' });
}

// Filtro común de todo lo que escribe una persona dentro de una conversación.
async function filtrar(c, yo, texto) {
  const rev = cuidado.revisar(texto, { grupo: c.grupo });
  if (rev.ok) return;
  if (rev.categoria === 'autolesion') {
    // Pedir ayuda no es una falta: se avisa al equipo, sin contar avisos, pausar ni suspender.
    await alertar(c, { tipo: 'filtro', categoria: 'autolesion', explicacion: 'Posible riesgo de autolesión: «' + texto.slice(0, 300) + '»', quien: yo, usuario: c.usuarios[yo] }, false);
    throw fallo(rev.motivo + ' Tu mensaje no se envió. Avisamos al equipo de cuidado, pero no atiende emergencias.', 422, 'apoyo');
  }
  if (rev.alerta) {
    const n = await Conversacion.findOneAndUpdate({ _id: c._id }, { $inc: { ['avisosFiltro.' + yo]: 1 } }, { new: true, lean: true });
    const avisos = (n.avisosFiltro && n.avisosFiltro[yo]) || 1;
    const pausar = rev.categoria === 'sexual' || avisos >= 2;
    if (pausar || c.grupo === 'adolescente') {
      await alertar(c, { tipo: 'filtro', categoria: rev.categoria, explicacion: 'Mensaje bloqueado (' + rev.categoria + '): «' + texto.slice(0, 300) + '»', quien: yo, usuario: c.usuarios[yo] }, pausar);
    }
  }
  throw fallo(rev.motivo, 422, 'cuidado');
}

// alCerrar: entre adolescentes se revisa también lo que quedó sin mirar al terminar.
async function vigilarConIA(c, seq, alCerrar = false) {
  if (alCerrar && c.grupo !== 'adolescente') return;
  const cada = REVISION_CADA[c.grupo] || 6;
  if (alCerrar ? seq <= (c.revisadaHasta || 0) : seq - (c.revisadaHasta || 0) < cada) return;
  const r = await Conversacion.findOneAndUpdate({ _id: c._id, revisadaHasta: c.revisadaHasta || 0 }, { $set: { revisadaHasta: seq } }, { new: true, lean: true });
  if (!r) return; // otra petición ya la está revisando
  try {
    const todos = await Mensaje.find({ conversacionId: String(c._id), de: { $in: [0, 1] } }).sort({ seq: -1 }).limit(60).lean();
    if (!todos.length) return;
    todos.reverse(); // los más recientes, en orden
    const v = await logos.vigilar({ grupo: c.grupo, mensajes: todos.map(m => ({ quien: m.de === 0 ? 'A' : 'B', texto: m.texto })) });
    const quien = v.quien === 'A' ? 0 : v.quien === 'B' ? 1 : null;
    if (v.riesgo === 'alto') await alertar(c, { tipo: 'ia', categoria: v.categoria, explicacion: v.explicacion, quien, usuario: quien == null ? null : c.usuarios[quien] }, true);
    if (v.riesgo === 'alto' && c.grupo === 'adolescente' && quien != null && GRAVES_IA.includes(v.categoria)) await suspenderPreventiva(c.usuarios[quien]);
    else if (v.riesgo === 'bajo' && c.grupo === 'adolescente') await alertar(c, { tipo: 'ia', categoria: v.categoria, explicacion: v.explicacion, quien, usuario: quien == null ? null : c.usuarios[quien] }, false);
  } catch (e) {
    // Sin IA siguen funcionando los filtros locales y el botón de reporte.
    // Se deshace la marca para que el próximo mensaje vuelva a intentar la revisión.
    await Conversacion.updateOne({ _id: c._id, revisadaHasta: seq }, { $set: { revisadaHasta: c.revisadaHasta || 0 } });
    console.error('[Ágora] revisión IA no disponible:', e.message);
  }
}

const enviar = h(async (req, res) => {
  const { c, yo } = await cargar(req);
  if (c.estado === 'pausada') throw fallo('La conversación está en pausa mientras el equipo la revisa.', 409, 'pausada');
  if (c.estado !== 'activa') throw fallo('La conversación no está abierta.', 409);
  if (c.termina && Date.now() > new Date(c.termina).getTime()) throw fallo('Terminó el tiempo de la conversación.', 409, 'tiempo');
  await exigirEnGrupo(req, c.grupo);
  const tipo = V.opcion((req.body && req.body.tipo) || 'mensaje', ['mensaje', 'reformulacion'], 'El tipo de mensaje');
  const texto = V.texto(req.body && req.body.texto, { campo: 'El mensaje', min: 2, max: 1500 });

  // 1. Cuidado: datos de contacto, contenido sexual y señales de riesgo.
  await filtrar(c, yo, texto);

  // 2. La regla de la conversación: reformular antes de responder.
  const todos = await Mensaje.find({ conversacionId: String(c._id) }).sort({ seq: 1 }).limit(800).lean();
  const t = estadoTurno(todos, yo);
  let refSeq = null, estado = null;
  if (tipo === 'mensaje' && !t.puedeResponder) {
    throw fallo(t.esperandoConfirmacion ? 'Espera un momento a que la otra persona confirme si la entendiste bien.' : 'Antes de responder, cuenta con tus palabras lo que entendiste del último mensaje de la otra persona.', 409, 'reformular');
  }
  if (tipo === 'reformulacion') {
    if (!t.debeReformular) throw fallo('No hay un mensaje nuevo de la otra persona para reformular.', 409);
    refSeq = t.refSeq; estado = 'pendiente';
  }
  const n = await Conversacion.findOneAndUpdate({ _id: c._id, estado: 'activa' }, { $inc: { seq: 1 } }, { new: true, lean: true });
  if (!n) throw fallo('La conversación no está abierta.', 409);
  await Mensaje.create({ conversacionId: String(c._id), seq: n.seq, de: yo, tipo, texto, refSeq, estado });

  // 3. Revisión del patrón con IA cada pocos mensajes.
  await vigilarConIA(n, n.seq);
  res.json({ ok: true, seq: n.seq });
});

// Para la hipótesis de aprendizaje de quien reformuló: solo si la entendió, nunca el tema, el texto ni con quién. No se anota entre adolescentes.
async function anotarEntendimiento(c, quien, confirmada) {
  const p = c.participantes && c.participantes[quien];
  if (!p || !p.userId || c.grupo === 'adolescente') return;
  try { await require('../../services/rf/evidenceRecorder').record({ userId: p.userId }, { source: 'agora', kind: 'agora_reformulacion', judge: 'persona', context: { module: 'agora' }, observation: { confirmada: confirmada } }); } catch (e) { /* la conversación sigue igual */ }
}

// La otra persona confirma ("sí, es eso") o precisa la reformulación de su mensaje.
const confirmar = h(async (req, res) => {
  const { c, yo, otro } = await cargar(req);
  if (c.estado !== 'activa') throw fallo('La conversación no está abierta.', 409);
  const seq = Number(req.body && req.body.seq);
  const m = await Mensaje.findOne({ conversacionId: String(c._id), seq }).lean();
  if (!m || m.tipo !== 'reformulacion' || m.de !== otro || m.estado !== 'pendiente') throw fallo('No hay nada que confirmar.', 409);
  const ok = !!(req.body && req.body.ok);
  if (ok) {
    await Mensaje.updateOne({ conversacionId: String(c._id), seq }, { $set: { estado: 'confirmada' } });
    await anotarEntendimiento(c, otro, true);
    return res.json({ ok: true });
  }
  const texto = V.texto(req.body && req.body.precision, { campo: 'Lo que quieres precisar', min: 3, max: 800 });
  await exigirEnGrupo(req, c.grupo);
  await filtrar(c, yo, texto);
  await Mensaje.updateOne({ conversacionId: String(c._id), seq }, { $set: { estado: 'precisada' } });
  await anotarEntendimiento(c, otro, false);
  const n = await Conversacion.findOneAndUpdate({ _id: c._id }, { $inc: { seq: 1 } }, { new: true, lean: true });
  await Mensaje.create({ conversacionId: String(c._id), seq: n.seq, de: yo, tipo: 'precision', texto, refSeq: m.refSeq });
  res.json({ ok: true });
});

// Ayudas de LOGOS: un borrador para reformular, o decir lo propio desde lo que valora el otro.
const ayuda = h(async (req, res) => {
  const { c, yo, otro } = await cargar(req);
  if (c.estado !== 'activa') throw fallo('La conversación no está abierta.', 409);
  const tipo = V.opcion(req.body && req.body.tipo, ['reformular', 'valores'], 'La ayuda');
  const todos = await Mensaje.find({ conversacionId: String(c._id), de: { $in: [0, 1] } }).sort({ seq: 1 }).limit(800).lean();
  if (tipo === 'reformular') {
    const ultimo = todos.filter(m => m.de === otro && m.tipo === 'mensaje').pop();
    if (!ultimo) throw fallo('Todavía no hay un mensaje de la otra persona para reformular.', 409);
    const contexto = todos.slice(-8).map(m => ({ quien: m.de === yo ? 'Yo' : 'La otra persona', texto: m.texto }));
    return res.json(await logos.reformular({ tema: c.tema, mensajeOtro: ultimo.texto, contexto }));
  }
  const borrador = V.texto(req.body && req.body.texto, { campo: 'Lo que quieres decir', min: 5, max: 1200 });
  const r = await logos.desdeValores({ tema: c.tema, miBorrador: borrador, valoresOtro: c.participantes[otro].valoresTop });
  const rev = cuidado.revisar(r.propuesta, { grupo: c.grupo });
  res.json(rev.ok ? r : { propuesta: '' });
});

// Revisar el propio mensaje antes de enviarlo. No se guarda ni lo ve la otra persona, y nunca es obligatorio.
const revisar = h(async (req, res) => {
  const { c, yo } = await cargar(req);
  if (c.estado !== 'activa') throw fallo('La conversación no está abierta.', 409);
  await exigirEnGrupo(req, c.grupo);
  const texto = V.texto(req.body && req.body.texto, { campo: 'El mensaje', min: 5, max: 1500 });
  const rev = cuidado.revisar(texto, { grupo: c.grupo });
  if (!rev.ok) {
    // Entre adolescentes, y siempre que alguien habla de hacerse daño, rige el mismo cuidado que al enviar.
    // Entre adultos basta con decir por qué no se podría enviar: un borrador no cuenta como falta.
    if (c.grupo === 'adolescente' || rev.categoria === 'autolesion') await filtrar(c, yo, texto);
    throw fallo(rev.motivo, 422, 'cuidado');
  }
  const r = await logos.revisar({ tema: c.tema, texto });
  if (r.propuesta && !cuidado.revisar(r.propuesta, { grupo: c.grupo }).ok) r.propuesta = '';
  res.json(r);
});

// Terminar antes de tiempo y pasar al cierre.
const terminar = h(async (req, res) => {
  const { c, yo } = await cargar(req);
  if (c.estado === 'activa') {
    const r = await Conversacion.findOneAndUpdate({ _id: c._id, estado: 'activa' }, { $set: { estado: 'cierre', termina: new Date() } }, { new: true, lean: true });
    if (r) { await sistema(c._id, 'La conversación terminó. Pasen al cierre.'); await liberarEsperas(c); await vigilarConIA(r, r.seq, true); }
  } else if (c.estado === 'acuerdos') {
    await Conversacion.updateOne({ _id: c._id, estado: 'acuerdos' }, { $set: { estado: 'cancelada', cerrada: new Date(), ['participantes.' + yo + '.salio']: true } });
    await liberarEsperas(c);
  }
  res.json({ ok: true });
});

// Reportar y salir: la conversación termina para ambas personas y el equipo la revisa.
const reportar = h(async (req, res) => {
  const { c, yo, otro } = await cargar(req);
  const motivo = V.opcion(req.body && req.body.motivo, ['incomodo', 'sexual', 'contacto', 'acoso', 'odio', 'menor', 'otro'], 'El motivo');
  const detalle = V.texto(req.body && req.body.texto, { campo: 'El detalle', max: 600, requerido: false });
  const { envio } = await crearAlerta(c, { tipo: 'reporte', categoria: motivo, explicacion: detalle, quien: otro, reporta: yo, usuario: c.usuarios[otro] });
  await Conversacion.updateOne({ _id: c._id }, { $set: { estado: 'terminada', cerrada: new Date(), ['participantes.' + yo + '.salio']: true, pausa: { por: 'reporte', categoria: motivo, fecha: new Date() } } });
  await sistema(c._id, 'La otra persona salió de la conversación.');
  await conservar(c._id);
  await liberarEsperas(c);
  // Dos reportes de personas distintas pausan la participación hasta que el equipo revise.
  const abiertas = await Alerta.find({ tipo: 'reporte', estado: 'abierta', usuario: c.usuarios[otro] }).lean();
  const convs = new Set(abiertas.map(a => a.conversacionId));
  if (convs.size >= 2 || (GRAVES_REPORTE[c.grupo] || GRAVES_REPORTE.adulto).includes(motivo)) await suspenderPreventiva(c.usuarios[otro]);
  await registrar({ tipo: 'reporte', objeto: String(c._id), datos: { motivo, grupo: c.grupo } });
  await envio;
  res.json({ ok: true });
});

// Cierre: lo mejor del argumento de la otra persona, "me hizo pensar" y el termómetro.
const cerrar = h(async (req, res) => {
  const { c, yo } = await cargar(req);
  if (!['cierre', 'terminada'].includes(c.estado)) throw fallo('El cierre se hace al terminar la conversación.', 409);
  if (c.participantes[yo].cierre) throw fallo('Ya hiciste el cierre de esta conversación.', 409);
  const b = req.body || {};
  const steelman = V.texto(b.steelman, { campo: 'Lo mejor de lo que dijo la otra persona', min: 10, max: 1200 });
  await filtrar(c, yo, steelman);
  const term = Number(b.termDespues);
  const cierre = { steelman, meHizoPensar: !!b.meHizoPensar, termDespues: Number.isInteger(term) ? Math.max(0, Math.min(10, term)) : null, fecha: new Date() };
  await Conversacion.updateOne({ _id: c._id }, { $set: { ['participantes.' + yo + '.cierre']: cierre } });
  await aplicarTiempo(await Conversacion.findById(c._id).lean());
  res.json({ ok: true });
});

// ¿Qué tan fiel fue el resumen que hizo la otra persona de lo que tú piensas? (1 a 5)
const fidelidad = h(async (req, res) => {
  const { c, yo, otro } = await cargar(req);
  if (!c.participantes[otro].cierre) throw fallo('La otra persona aún no escribe su cierre.', 409);
  if (c.participantes[yo].fidelidad != null) throw fallo('Ya respondiste.', 409);
  const v = Number(req.body && req.body.valor);
  if (!Number.isInteger(v) || v < 1 || v > 5) throw fallo('Elige un valor del 1 al 5.', 400);
  await Conversacion.updateOne({ _id: c._id }, { $set: { ['participantes.' + yo + '.fidelidad']: v } });
  res.json({ ok: true });
});

// Conversación abierta de la persona (para retomarla si recarga la página).
const actual = h(async (req, res) => {
  const c = await Conversacion.findOne({ usuarios: idDe(req), estado: { $in: ['acuerdos', 'activa', 'pausada', 'cierre'] } }).sort({ creada: -1 }).lean();
  if (!c) return res.json({ conversacionId: null });
  const yo = c.usuarios.indexOf(idDe(req));
  if (c.estado === 'cierre' && c.participantes[yo].cierre) return res.json({ conversacionId: null });
  res.json({ conversacionId: String(c._id), estado: c.estado });
});

module.exports = { crearAlerta, conservar, suspenderPreventiva, ver, aceptar, enviar, confirmar, ayuda, revisar, terminar, reportar, cerrar, fidelidad, actual, aplicarTiempo, DURACION_MS, NO_LLEGO_MS, PREVENTIVA };

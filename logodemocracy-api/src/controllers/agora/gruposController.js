// Ágora en grupos: de 3 a 5 personas adultas conversan 40 minutos sobre el tema de la semana.
// Función nueva «agora-grupos». Usa los mismos filtros, alertas y equipo de cuidado que las
// conversaciones de a dos. No hay grupos para adolescentes.
'use strict';
const { Circulo, Conversacion, Mensaje, Par, Alerta } = require('../../models/comunidad/conversa');
const cuidado = require('../../services/agora/cuidado');
const logos = require('../../services/agora/logosIA');
const { palabra } = require('../../services/agora/turnosGrupo');
const { alias, clavePar } = require('../../services/agora/emparejamiento');
const V = require('../../services/agora/validacion');
const { registrar } = require('../../services/agora/auditoria');
const { h, fallo, idDe, exigirHabilitada, exigirEnGrupo } = require('./comun');
const { temaVigente } = require('./temasController');
const { crearAlerta, conservar, suspenderPreventiva } = require('./conversacionController');

const MIN = 60000, MINIMO = 3, MAXIMO = 5, MAX_ENTRADAS = 20;
const DURACION_MS = 40 * MIN, VIVO_MS = 30 * 1000, JUNTAR_MS = 45 * 1000, CIERRE_MS = 10 * MIN;
const REVISION_CADA = 6, MAPAS = 2, MAPA_DESDE = 6;
const GRAVES = ['sexual', 'menor'];
const ABIERTOS = ['reuniendo', 'activa', 'pausada', 'cierre'];
const LETRAS = 'ABCDEFGHIJKLMNOPQRST';

const p = (i, campo) => 'participantes.' + i + '.' + campo;
const activos = c => c.participantes.map((x, i) => (x.salio ? -1 : i)).filter(i => i >= 0);
const releer = id => Circulo.findById(id).lean();
const cambiar = (filtro, cambio) => Circulo.findOneAndUpdate(filtro, cambio, { new: true, lean: true });

async function adulta(req) {
  const persona = await exigirHabilitada(req);
  if (persona.verif.grupo !== 'adulto') throw fallo('Los grupos son solo para personas adultas.', 403);
  return persona;
}
async function cargar(req, { dentro = true } = {}) {
  const c = await releer(V.id(req.params.id, 'El grupo'));
  if (!c) throw fallo('No encontramos ese grupo.', 404);
  const yo = c.usuarios.indexOf(idDe(req));
  if (yo < 0) throw fallo('No eres parte de este grupo.', 403);
  if (dentro && c.participantes[yo].salio) throw fallo('Ya no estás en este grupo.', 409, 'fuera');
  return { c, yo };
}
async function sistema(id, texto) {
  const c = await cambiar({ _id: id }, { $inc: { seq: 1 } });
  await Mensaje.create({ conversacionId: String(id), seq: c.seq, de: -1, tipo: 'sistema', texto });
}

// Saca a una persona. El filtro evita descontarla dos veces si dos peticiones llegan juntas.
async function sacar(c, i, extra = {}) {
  const set = { [p(i, 'salio')]: true };
  for (const [k, v] of Object.entries(extra)) set[p(i, k)] = v;
  const n = await cambiar({ _id: c._id, [p(i, 'salio')]: false }, { $set: set, $inc: { activos: -1 } });
  if (!n) return releer(c._id);
  if (['activa', 'pausada'].includes(n.estado)) {
    await sistema(n._id, 'Una persona salió del grupo.');
    if (n.estado === 'activa' && n.activos < 2) return pasarAlCierre(n, 'Quedó muy poca gente para seguir. Pasen al cierre.');
  }
  return releer(n._id);
}
async function pasarAlCierre(c, texto) {
  const r = await cambiar({ _id: c._id, estado: 'activa' }, { $set: { estado: 'cierre', termina: new Date() } });
  if (r) { await sistema(c._id, texto); await vigilar(r, r.seq, true); }
  return releer(c._id);
}

// Transiciones por tiempo: se aplican cada vez que alguien consulta.
async function aplicarTiempo(c, ahora = new Date()) {
  const t = ahora.getTime();
  if (c.estado === 'reuniendo') {
    for (const i of activos(c)) {
      const visto = c.participantes[i].visto;
      if (t - new Date(visto).getTime() > VIVO_MS) c = await sacar(c, i);
    }
    if (c.activos < 1) return (await cambiar({ _id: c._id, estado: 'reuniendo', activos: { $lt: 1 } }, { $set: { estado: 'cancelada', cerrada: ahora } })) || releer(c._id);
    if (c.activos < MINIMO) { if (c.listoDesde) c = await cambiar({ _id: c._id }, { $set: { listoDesde: null } }); return c; }
    if (!c.listoDesde) c = await cambiar({ _id: c._id }, { $set: { listoDesde: ahora } });
    if (c.activos >= MAXIMO || t - new Date(c.listoDesde).getTime() >= JUNTAR_MS) {
      const r = await cambiar({ _id: c._id, estado: 'reuniendo', activos: { $gte: MINIMO } }, { $set: { estado: 'activa', inicio: ahora, termina: new Date(t + DURACION_MS) } });
      if (r) { await recordarPares(r); await sistema(r._id, 'Empezó el grupo. Tienen 40 minutos. Primero, cada persona cuenta su mirada.'); }
      return releer(c._id);
    }
    return c;
  }
  // Puede pasar si el equipo reanuda un grupo del que ya salió casi toda la gente.
  if (c.estado === 'activa' && c.activos < 2) return pasarAlCierre(c, 'Quedó muy poca gente para seguir. Pasen al cierre.');
  if (c.estado === 'activa' && t > new Date(c.termina).getTime()) return pasarAlCierre(c, 'Terminó el tiempo. Pasen al cierre.');
  if (c.estado === 'cierre' && (activos(c).every(i => c.participantes[i].cierre) || t > new Date(c.termina).getTime() + CIERRE_MS)) {
    return (await cambiar({ _id: c._id, estado: 'cierre' }, { $set: { estado: 'terminada', cerrada: ahora } })) || releer(c._id);
  }
  return c;
}
// Quienes compartieron un grupo tampoco vuelven a coincidir, igual que en las conversaciones de a dos.
async function recordarPares(c) {
  const us = activos(c).map(i => c.usuarios[i]);
  for (let i = 0; i < us.length; i++) for (let j = i + 1; j < us.length; j++) {
    try { await Par.create({ clave: clavePar(us[i], us[j]), a: us[i], b: us[j] }); } catch (e) { if (!e || e.code !== 11000) throw e; }
  }
}

function vista(c, yo, todos, desde, ahora = Date.now()) {
  const nombre = i => c.participantes[i].alias;
  const enCierre = ['cierre', 'terminada'].includes(c.estado);
  return {
    id: String(c._id), estado: c.estado, tema: c.tema, prueba: !!c.prueba, minimo: MINIMO, maximo: MAXIMO, activos: c.activos,
    empiezaEn: c.estado === 'reuniendo' && c.listoDesde ? Math.max(0, JUNTAR_MS - (ahora - new Date(c.listoDesde).getTime())) : null,
    termina: c.termina, ahora: new Date(ahora), yo,
    personas: c.participantes.map((x, i) => ({ n: i, alias: x.alias, pais: x.pais, salio: !!x.salio, yo: i === yo })).filter(x => !x.salio || todos.some(m => m.de === x.n)),
    palabra: c.estado === 'activa' ? palabra(todos, yo, activos(c), c.inicio, ahora) : null,
    pausa: c.estado === 'pausada' ? { apoyo: c.pausa && c.pausa.categoria === 'autolesion' ? cuidado.APOYO : null } : null,
    mapa: c.mapa || null, puedeMapa: c.estado === 'activa' && (c.mapas || 0) < MAPAS && todos.filter(m => m.de >= 0).length >= MAPA_DESDE,
    cierreHecho: !!c.participantes[yo].cierre,
    cierres: enCierre ? c.participantes.filter(x => x.cierre).map(x => ({ alias: x.alias, texto: x.cierre.texto })) : [],
    mensajes: todos.filter(m => m.seq > desde).map(m => ({ seq: m.seq, de: m.de, alias: m.de >= 0 ? nombre(m.de) : null, texto: m.texto, entiendo: m.entiendo || null, refSeq: m.refSeq, estado: m.estado }))
  };
}
const mensajesDe = id => Mensaje.find({ conversacionId: String(id) }).sort({ seq: 1 }).limit(800).lean();

const entrar = h(async (req, res) => {
  const persona = await adulta(req), uid = idDe(req), ahora = new Date();
  if (!(req.body && req.body.acepto === true)) throw fallo('Para entrar, acepta los acuerdos del grupo.', 400);
  if (await Conversacion.exists({ usuarios: uid, estado: { $in: ['acuerdos', 'activa', 'pausada'] } })) throw fallo('Ya tienes una conversación abierta.', 409, 'en_conversacion');
  const abierto = await miGrupo(uid);
  if (abierto) return res.json({ id: String(abierto._id) });

  const tema = await temaVigente('adulto'), prueba = persona.verif.modo === 'prueba';
  const pares = await Par.find({ $or: [{ a: uid }, { b: uid }] }).lean();
  const conocidos = new Set(pares.map(x => (x.a === uid ? x.b : x.a)));
  const candidatos = await Circulo.find({ estado: 'reuniendo', temaClave: String(tema.id), prueba, activos: { $lt: MAXIMO } }).sort({ creada: 1 }).limit(30).lean();
  const nueva = usados => {
    let a; do { a = alias(); } while (usados.includes(a));
    return { userId: uid, alias: a, pais: persona.verif.pais, visto: ahora, salio: false, avisos: 0, cierre: null };
  };
  for (let c of candidatos) {
    c = await aplicarTiempo(c, ahora);
    if (c.estado !== 'reuniendo' || activos(c).some(i => conocidos.has(c.usuarios[i]))) continue;
    const antes = c.usuarios.indexOf(uid);
    if (antes < 0 && c.usuarios.length >= MAX_ENTRADAS) continue;
    const r = antes >= 0
      ? await cambiar({ _id: c._id, estado: 'reuniendo', activos: { $lt: MAXIMO }, [p(antes, 'salio')]: true }, { $set: { [p(antes, 'salio')]: false, [p(antes, 'visto')]: ahora }, $inc: { activos: 1 } })
      : await cambiar({ _id: c._id, estado: 'reuniendo', activos: { $lt: MAXIMO }, usuarios: { $ne: uid } }, { $push: { usuarios: uid, participantes: nueva(c.participantes.map(x => x.alias)) }, $inc: { activos: 1 } });
    if (r) return res.json({ id: String(r._id) });
  }
  const c = await Circulo.create({ usuarios: [uid], participantes: [nueva([])], activos: 1, prueba, tema: tema.texto, temaClave: String(tema.id), creada: ahora });
  res.json({ id: String(c._id) });
});

// El grupo abierto en el que la persona sigue estando.
async function miGrupo(uid) {
  const l = await Circulo.find({ usuarios: uid, estado: { $in: ABIERTOS } }).sort({ creada: -1 }).limit(10).lean();
  for (const x of l) {
    const c = await aplicarTiempo(x), i = c.usuarios.indexOf(uid);
    if (ABIERTOS.includes(c.estado) && !c.participantes[i].salio && !(c.estado === 'cierre' && c.participantes[i].cierre)) return c;
  }
  return null;
}
const actual = h(async (req, res) => { const c = await miGrupo(idDe(req)); res.json({ id: c ? String(c._id) : null }); });

const ver = h(async (req, res) => {
  let { c, yo } = await cargar(req);
  const ahora = new Date();
  await Circulo.updateOne({ _id: c._id }, { $set: { [p(yo, 'visto')]: ahora } });
  c = await aplicarTiempo(await releer(c._id), ahora);
  const desde = Number(req.query.desde);
  res.json(vista(c, yo, await mensajesDe(c._id), Number.isInteger(desde) ? desde : -1, ahora.getTime()));
});

async function pausar(c, datos) {
  const r = await cambiar({ _id: c._id, estado: 'activa' }, { $set: { estado: 'pausada', pausa: { por: datos.tipo, categoria: datos.categoria, fecha: new Date() } } });
  if (r) await sistema(c._id, 'El grupo quedó en pausa mientras el equipo de cuidado lo revisa.');
}
async function alertar(c, datos, conPausa) {
  const { envio } = await crearAlerta(c, datos);
  if (conPausa) await pausar(c, datos);
  await conservar(c._id);
  await envio;
}
// Todo lo que una persona escribe para el grupo pasa por aquí.
async function filtrar(c, yo, texto) {
  const rev = cuidado.revisar(texto, { grupo: 'adulto' });
  if (rev.ok) return;
  const datos = { tipo: 'filtro', categoria: rev.categoria, quien: yo, usuario: c.usuarios[yo] };
  if (rev.categoria === 'autolesion') {
    await alertar(c, Object.assign(datos, { explicacion: 'Posible riesgo de autolesión: «' + texto.slice(0, 300) + '»' }), false);
    throw fallo(rev.motivo + ' Tu mensaje no se envió. Avisamos al equipo de cuidado, pero no atiende emergencias.', 422, 'apoyo');
  }
  if (rev.alerta) {
    // En un grupo, una falta de una persona no detiene a las demás: a la segunda, sale quien la comete.
    const n = await cambiar({ _id: c._id }, { $inc: { [p(yo, 'avisos')]: 1 } });
    await alertar(c, Object.assign(datos, { explicacion: 'Mensaje bloqueado (' + rev.categoria + '): «' + texto.slice(0, 300) + '»' }), false);
    if (n.participantes[yo].avisos >= 2) { await sacar(n, yo, { expulsado: true }); throw fallo('Saliste del grupo porque escribiste más de una vez algo que Ágora no permite. El equipo de cuidado lo revisará.', 409, 'fuera'); }
  }
  throw fallo(rev.motivo, 422, 'cuidado');
}

async function vigilar(c, seq, alCerrar = false) {
  const antes = c.revisadaHasta || 0;
  if (alCerrar ? seq - antes < 2 : seq - antes < REVISION_CADA) return;
  if (!await cambiar({ _id: c._id, revisadaHasta: antes }, { $set: { revisadaHasta: seq } })) return;
  try {
    const l = (await mensajesDe(c._id)).filter(m => m.de >= 0).slice(-60);
    if (!l.length) return;
    const v = await logos.vigilar({ grupo: 'adulto', personas: c.participantes.length, mensajes: l.map(m => ({ quien: LETRAS[m.de], texto: (m.entiendo ? m.entiendo + ' / ' : '') + m.texto })) });
    if (v.riesgo !== 'alto') return;
    const i = v.quien.length === 1 ? LETRAS.indexOf(v.quien) : -1, quien = i >= 0 && i < c.participantes.length ? i : null;
    await alertar(c, { tipo: 'ia', categoria: v.categoria, explicacion: v.explicacion, quien, usuario: quien == null ? null : c.usuarios[quien] }, true);
  } catch (e) {
    // Sin IA siguen los filtros locales y los reportes; el próximo mensaje vuelve a intentarlo.
    await Circulo.updateOne({ _id: c._id, revisadaHasta: seq }, { $set: { revisadaHasta: antes } });
    console.error('[Ágora] revisión IA del grupo no disponible:', e.message);
  }
}

function exigirActiva(c) {
  if (c.estado === 'pausada') throw fallo('El grupo está en pausa mientras el equipo lo revisa.', 409, 'pausada');
  if (c.estado !== 'activa' || Date.now() > new Date(c.termina).getTime()) throw fallo('El grupo no está abierto.', 409);
}
const enviar = h(async (req, res) => {
  const { c, yo } = await cargar(req), b = req.body || {};
  exigirActiva(c);
  await exigirEnGrupo(req, 'adulto');
  const texto = V.texto(b.texto, { campo: 'El mensaje', min: 2, max: 1500 });
  const todos = await mensajesDe(c._id), t = palabra(todos, yo, activos(c), c.inicio);
  if (!t.puede) throw fallo(t.motivo === 'primera' ? 'Ya diste tu mirada. Espera a que hable el resto.' : 'Acabas de hablar. Deja que otra persona siga.', 409, 'turno');
  let entiendo = null, refSeq = null;
  if (t.responde) {
    refSeq = Number(b.refSeq);
    const ref = todos.find(m => m.seq === refSeq);
    if (!ref || ref.tipo !== 'mensaje' || ref.de < 0 || ref.de === yo) throw fallo('Elige a qué mensaje de otra persona respondes.', 409, 'responder');
    entiendo = V.texto(b.entiendo, { campo: 'Lo que entendiste', min: 10, max: 800 });
  }
  await filtrar(c, yo, entiendo ? entiendo + '\n' + texto : texto);
  // Compara seq: si otra persona habló en este instante, se vuelve a mirar antes de publicar.
  const n = await cambiar({ _id: c._id, estado: 'activa', seq: c.seq }, { $inc: { seq: 1 } });
  if (!n) throw fallo('Alguien habló justo antes. Mira su mensaje y vuelve a enviar.', 409, 'cambio');
  await Mensaje.create(Object.assign({ conversacionId: String(c._id), seq: n.seq, de: yo, tipo: 'mensaje', texto, refSeq, estado: refSeq == null ? null : 'pendiente' }, entiendo ? { entiendo } : {}));
  await vigilar(n, n.seq);
  res.json({ ok: true, seq: n.seq });
});

// Solo quien escribió el mensaje original dice si le entendieron bien.
const confirmar = h(async (req, res) => {
  const { c, yo } = await cargar(req), seq = Number(req.body && req.body.seq);
  if (!['activa', 'cierre'].includes(c.estado)) throw fallo('El grupo no está abierto.', 409);
  const id = String(c._id), m = Number.isInteger(seq) ? await Mensaje.findOne({ conversacionId: id, seq }).lean() : null;
  const ref = m && m.refSeq != null ? await Mensaje.findOne({ conversacionId: id, seq: m.refSeq }).lean() : null;
  if (!ref || ref.de !== yo || m.estado !== 'pendiente') throw fallo('No hay nada que confirmar.', 409);
  await Mensaje.updateOne({ conversacionId: id, seq }, { $set: { estado: req.body.ok === true ? 'confirmada' : 'precisada' } });
  res.json({ ok: true });
});

// LOGOS ordena lo dicho: en qué coinciden, en qué no y qué falta preguntar. Lo ve todo el grupo.
const mapa = h(async (req, res) => {
  const { c } = await cargar(req);
  exigirActiva(c);
  await exigirEnGrupo(req, 'adulto');
  const l = (await mensajesDe(c._id)).filter(m => m.de >= 0);
  if (l.length < MAPA_DESDE) throw fallo('Todavía hay pocos mensajes para ordenar lo dicho.', 409);
  const usados = c.mapas || 0;
  if (usados >= MAPAS || !await cambiar({ _id: c._id, mapas: usados }, { $inc: { mapas: 1 } })) throw fallo('El grupo ya usó los resúmenes de LOGOS.', 409);
  try {
    const r = await logos.mapa({ tema: c.tema, mensajes: l.map(m => m.texto) });
    const limpio = {};
    for (const k of ['acuerdos', 'desacuerdos', 'preguntas']) limpio[k] = r[k].filter(x => cuidado.revisar(x, { grupo: 'adulto' }).ok);
    if (!Object.values(limpio).some(x => x.length)) throw fallo('LOGOS no pudo ordenar lo dicho. Intenta más adelante.', 502);
    await Circulo.updateOne({ _id: c._id }, { $set: { mapa: Object.assign(limpio, { fecha: new Date() }) } });
  } catch (e) { await Circulo.updateOne({ _id: c._id }, { $inc: { mapas: -1 } }); throw e; }
  res.json({ ok: true });
});

const salir = h(async (req, res) => {
  const { c, yo } = await cargar(req);
  if (ABIERTOS.includes(c.estado)) await aplicarTiempo(await sacar(c, yo));
  res.json({ ok: true });
});

// Reportar a una persona y salir. El grupo sigue, salvo que el motivo sea grave.
const reportar = h(async (req, res) => {
  const { c, yo } = await cargar(req), b = req.body || {}, otro = Number(b.persona);
  if (!Number.isInteger(otro) || otro === yo || !c.participantes[otro]) throw fallo('Elige a quién reportas.', 400);
  const motivo = V.opcion(b.motivo, ['incomodo', 'sexual', 'contacto', 'acoso', 'odio', 'menor', 'otro'], 'El motivo');
  const detalle = V.texto(b.texto, { campo: 'El detalle', max: 600, requerido: false });
  const usuario = c.usuarios[otro], grave = GRAVES.includes(motivo);
  await alertar(c, { tipo: 'reporte', categoria: motivo, explicacion: detalle, quien: otro, reporta: yo, usuario }, grave);
  await sacar(c, yo);
  const reportes = await Alerta.find({ tipo: 'reporte', estado: 'abierta', usuario }).lean();
  const aqui = new Set(reportes.filter(a => a.conversacionId === String(c._id)).map(a => a.reporta));
  if (grave || aqui.size >= 2) await sacar(await releer(c._id), otro, { expulsado: true });
  if (grave || new Set(reportes.map(a => a.conversacionId)).size >= 2) await suspenderPreventiva(usuario);
  await registrar({ tipo: 'reporte', objeto: String(c._id), datos: { motivo, grupo: 'adulto' } });
  res.json({ ok: true });
});

const cerrar = h(async (req, res) => {
  const { c, yo } = await cargar(req);
  if (!['cierre', 'terminada'].includes(c.estado)) throw fallo('El cierre se hace al terminar.', 409);
  if (c.participantes[yo].cierre) throw fallo('Ya hiciste tu cierre.', 409);
  const texto = V.texto(req.body && req.body.texto, { campo: 'La idea que te llevas', min: 10, max: 800 });
  await filtrar(c, yo, texto);
  await Circulo.updateOne({ _id: c._id }, { $set: { [p(yo, 'cierre')]: { texto, fecha: new Date() } } });
  await aplicarTiempo(await releer(c._id));
  res.json({ ok: true });
});

module.exports = { entrar, actual, ver, enviar, confirmar, mapa, salir, reportar, cerrar, JUNTAR_MS, DURACION_MS };

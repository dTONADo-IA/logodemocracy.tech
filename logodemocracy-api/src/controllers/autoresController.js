// Autores independientes · Publicar, leer, denunciar y decidir.
'use strict';
const zlib = require('zlib');
const Libro = require('../models/LibroAutor');
const User = require('../models/User');
const R = require('../services/autores/reglas');
const ia = require('../services/autores/revisorIA');
const { partir } = require('../services/lectura/gutenberg');

const AL_MES = 3, MES = 30 * 86400000, TRABADO = 3 * 60000;
const DENUNCIAS = { autoria: 'La obra es mía o de otra persona', menores: 'Sexualiza a menores de edad', delito: 'Enseña o promueve un delito', odio: 'Promueve odio o violencia', porno: 'Es pornografía', publicidad: 'Es publicidad o propaganda electoral', datos: 'Publica mis datos privados', otro: 'Otro motivo' };
const GRAVES = ['autoria', 'menores', 'delito', 'datos'];
const bytes = b => (b == null ? null : Buffer.isBuffer(b) ? b : b instanceof Uint8Array ? Buffer.from(b.buffer, b.byteOffset, b.byteLength) : Buffer.from(b.buffer || b));
const guardar = partes => zlib.gzipSync(Buffer.from(JSON.stringify(partes)));
const abrir = b => JSON.parse(zlib.gunzipSync(bytes(b), { maxOutputLength: 20e6 }).toString());
const esId = v => /^[a-f0-9]{24}$/.test(String(v || ''));
const admin = req => !!req.user && req.user.role === 'admin';
const seguro = f => (req, res, next) => Promise.resolve(f(req, res, next)).catch(e => {
  if (!e.status) console.error('[AUTORES]', e.message);
  res.set('Cache-Control', 'no-store'); res.status(e.status || 500).json({ ok: false, error: e.status ? e.message : 'No se pudo completar. Intenta de nuevo en un momento.' });
});
const nunca = res => res.set('Cache-Control', 'no-store');
const LIVIANO = '-texto -portada -firmas -huella -denuncias';

function tarjeta(l) {
  return { id: 'au-' + l._id, title: l.titulo, authors: [l.autor], lang: l.lang, cover: l.portadaEstado === 'aprobada' ? '/api/autores/portada/' + l._id : null,
    nota: l.fuerte ? 'Trata temas fuertes' : null, genero: l.genero, resena: l.resena };
}
// Lo que ve su autor. De la IA solo el motivo y la frase citada; las denuncias no dicen quién las hizo.
function propio(l) {
  const trabado = l.estado === 'revisando' && Date.now() - new Date(l.creado).getTime() > TRABADO;
  const motivo = trabado ? 'sin_ia' : l.motivo;
  return { id: 'au-' + l._id, titulo: l.titulo, autor: l.autor, genero: l.genero, palabras: l.palabras, estado: trabado ? 'espera' : l.estado, motivo, texto: R.MOTIVOS[motivo] || '', nota: l.nota || '',
    portada: l.portadaEstado, creado: l.creado, puedeRepetir: motivo === 'sin_ia', puedeApelar: l.estado === 'rechazado' && !l.porPersona && motivo !== 'menores' };
}

/* ───── Publicar ───── */
async function revisar(l, partes, usuario) {
  const d = R.pistas(partes), fragmentos = R.trozos(partes, d.sitios), img = l.portadaEstado === 'espera' && l.portada ? { tipo: l.portadaTipo, datos: bytes(l.portada) } : null;
  const [t, p] = await Promise.all([ia.revisarTexto(l, fragmentos).catch(() => null), img ? ia.revisarPortada(img).catch(() => null) : null]);
  const r = R.decidir({ retener: d.retener, ia: t, fragmentos });
  // El mismo texto ya publicado: no se publica dos veces. Si es de otra cuenta, lo mira una persona.
  if (r.estado !== 'rechazado') {
    const otros = l.firmas.length ? await Libro.find({ firmas: { $in: l.firmas }, estado: { $in: ['publicado', 'espera', 'oculto'] }, _id: { $ne: l._id } }).select('firmas titulo').limit(40).lean() : [];
    const igual = otros.find(o => R.parecido(l.firmas, o.firmas) >= 0.4);
    if (igual) { r.estado = 'espera'; r.motivo = 'repetido'; r.nota = igual.titulo; }
  }
  // Sin correo confirmado nada se publica solo: la revisión queda hecha y falta ese paso.
  if (r.estado === 'publicado' && !usuario.emailVerifiedAt) { r.estado = 'espera'; r.motivo = 'correo'; }
  const cambio = { estado: r.estado, motivo: r.motivo, nota: r.nota, hallazgos: r.hallazgos, fuerte: l.fuerte || r.fuerte, revisado: new Date(), porMirar: r.estado === 'espera' && !['correo', 'sin_ia'].includes(r.motivo) ? 1 : 0 };
  if (r.estado === 'publicado') cambio.publicado = new Date();
  if (img) { cambio.portadaEstado = !p || p.apta === 'duda' ? 'espera' : p.apta === 'si' ? 'aprobada' : 'rechazada'; if (cambio.portadaEstado === 'rechazada') cambio.portada = null; }
  if (r.motivo === 'menores' && r.estado === 'rechazado') { cambio.texto = null; cambio.portada = null; cambio.portadaEstado = 'ninguna'; }
  await Libro.updateOne({ _id: l._id }, { $set: cambio });
  return Object.assign({}, l, cambio);
}

const enviar = seguro(async function (req, res) {
  nunca(res);
  if (req.user.age_range === 'menos_18') throw R.mal('Por ahora solo pueden publicar personas mayores de 18 años.', 403);
  const e = R.leerEnvio(req.body), portada = R.leerPortada(req.body.portada), libro = R.esLibro(e.partes, e.genero);
  if (!libro.ok) throw R.mal(libro.texto, 422);
  const mios = await Libro.countDocuments({ userId: req.user._id, estado: { $ne: 'rechazado' }, creado: { $gt: new Date(Date.now() - MES) } });
  if (mios >= AL_MES && !admin(req)) throw R.mal('Puedes publicar hasta ' + AL_MES + ' libros al mes. Vuelve a intentarlo más adelante.', 429);
  const f = R.firmar(e.partes);
  if (await Libro.exists({ userId: req.user._id, huella: f.huella, estado: { $in: ['publicado', 'espera', 'oculto', 'revisando'] } })) throw R.mal('Ya subiste este mismo texto. Míralo en «Mis libros».', 409);
  const partes = partir(e.partes), ahora = new Date();
  const l = await Libro.create({ userId: req.user._id, titulo: e.titulo, autor: e.autor, resena: e.resena, genero: e.genero, lang: e.lang, tutor: e.tutor, fuerte: e.fuerte, palabras: libro.palabras, partes: partes.length,
    buscar: R.plano(e.titulo + ' ' + e.autor), texto: guardar(partes), huella: f.huella, firmas: f.firmas, portada: portada && portada.datos, portadaTipo: portada ? portada.tipo : '', portadaEstado: portada ? 'espera' : 'ninguna',
    declaro: { version: R.DECLARACION, fecha: ahora }, creado: ahora });
  const plano = l.toObject ? l.toObject() : l;
  if (portada) plano.portada = portada.datos;
  res.json({ ok: true, libro: propio(await revisar(plano, partes, req.user)) });
});

async function suyo(req) {
  if (!esId(req.params.id)) throw R.mal('No encontramos ese libro.', 404);
  const l = await Libro.findOne({ _id: req.params.id, userId: req.user._id }).lean(); if (!l) throw R.mal('No encontramos ese libro.', 404); return l;
}
const mios = seguro(async function (req, res) {
  nunca(res);
  // Al confirmar el correo, lo que ya estaba revisado se publica solo.
  if (req.user.emailVerifiedAt) await Libro.updateMany({ userId: req.user._id, estado: 'espera', motivo: 'correo' }, { $set: { estado: 'publicado', motivo: '', publicado: new Date() } });
  const l = await Libro.find({ userId: req.user._id, estado: { $ne: 'retirado' } }).select(LIVIANO).sort({ creado: -1 }).limit(60).lean();
  res.json({ ok: true, libros: l.map(propio), correo: !!req.user.emailVerifiedAt, menor: req.user.age_range === 'menos_18', alMes: AL_MES });
});
const repetir = seguro(async function (req, res) {
  nunca(res); const l = await suyo(req);
  if (!propio(l).puedeRepetir || !l.texto) throw R.mal('Ese libro no está esperando otra revisión.', 409);
  res.json({ ok: true, libro: propio(await revisar(l, abrir(l.texto), req.user)) });
});
const apelar = seguro(async function (req, res) {
  nunca(res); const l = await suyo(req);
  if (!propio(l).puedeApelar) throw R.mal('Ese libro no se puede enviar a revisión.', 409);
  await Libro.updateOne({ _id: l._id }, { $set: { estado: 'espera', porMirar: 1 } });
  res.json({ ok: true, libro: propio(Object.assign(l, { estado: 'espera' })) });
});
// Retirar borra el texto y la portada. Queda la ficha, para no saltarse el tope mensual.
const retirar = seguro(async function (req, res) {
  nunca(res); const l = await suyo(req);
  await Libro.updateOne({ _id: l._id }, { $set: { estado: 'retirado', texto: null, portada: null, portadaEstado: 'ninguna', firmas: [], hallazgos: [], nota: '', resena: '', porMirar: 0 } });
  res.json({ ok: true });
});

/* ───── Leer ───── */
const catalogo = seguro(async function (req, res) {
  const q = R.plano(R.linea(req.query.q, 80)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), lang = R.LENGUAS.includes(req.query.lang) ? req.query.lang : null, pag = Math.max(1, Math.min(200, parseInt(req.query.page, 10) || 1)), N = 60;
  const f = { estado: 'publicado' }; if (lang) f.lang = lang; if (q) f.buscar = new RegExp(q);
  const l = await Libro.find(f).select(LIVIANO).sort({ publicado: -1 }).limit(pag * N + 1).lean(), desde = (pag - 1) * N;
  res.set('Cache-Control', 'public, max-age=30, s-maxage=60');
  res.json({ ok: true, libros: l.slice(desde, desde + N).map(tarjeta), hayMas: l.length > desde + N });
});
const leer = seguro(async function (req, res) {
  const l = esId(req.params.id) ? await Libro.findById(req.params.id).select('-portada -firmas').lean() : null, mio = l && req.user && String(l.userId) === String(req.user._id);
  if (!l || !l.texto || (l.estado !== 'publicado' && !mio && !admin(req))) throw R.mal('Este libro no está disponible.', 404);
  // Un libro retirado u oculto debe dejar de verse pronto: se guarda solo un minuto.
  if (l.estado === 'publicado' && !req.headers.authorization) res.set('Cache-Control', 'public, max-age=30, s-maxage=60'); else nunca(res);
  res.json({ ok: true, meta: { id: 'au-' + l._id, title: l.titulo, authors: [l.autor], lang: l.lang, cover: l.portadaEstado === 'aprobada' ? '/api/autores/portada/' + l._id : null, biblioteca: 'Autores independientes', independiente: true, original: true,
    palabras: l.palabras, resena: l.resena, fuerte: l.fuerte, tutor: l.tutor, estado: l.estado }, secciones: abrir(l.texto) });
});
const portada = seguro(async function (req, res) {
  const l = esId(req.params.id) ? await Libro.findOne({ _id: req.params.id, estado: 'publicado', portadaEstado: 'aprobada' }).select('portada portadaTipo').lean() : null;
  if (!l || !l.portada) { nunca(res); return res.sendStatus(404); }
  res.set('Cache-Control', 'public, max-age=300, s-maxage=300'); res.type(l.portadaTipo).send(bytes(l.portada));
});

/* ───── Denunciar ───── */
const denunciar = seguro(async function (req, res) {
  nunca(res); const b = req.body || {}, id = String(b.libro || '').replace(/^au-/, '');
  const l = esId(id) ? await Libro.findById(id).select(LIVIANO).lean() : null;
  if (!l || l.estado !== 'publicado') throw R.mal('Ese libro ya no está publicado.', 404);
  if (!DENUNCIAS[b.motivo]) throw R.mal('Elige un motivo.');
  const d = { motivo: b.motivo, texto: R.linea(b.texto, 800), contacto: R.linea(b.contacto, 120), fecha: new Date() };
  if (b.motivo === 'autoria' && !/^\S+@\S+\.\S+$/.test(d.contacto)) throw R.mal('Para reclamar la autoría necesitamos un correo donde responderte.');
  // Lo grave se oculta de inmediato, salvo que una persona del equipo ya haya mirado el libro.
  const oculta = GRAVES.includes(b.motivo) && !l.porPersona;
  await Libro.updateOne({ _id: l._id }, { $push: { denuncias: { $each: [d], $slice: -50 } }, $inc: { porMirar: 1 }, ...(oculta ? { $set: { estado: 'oculto', motivo: 'denuncia' } } : {}) });
  res.json({ ok: true, oculta });
});

/* ───── Equipo ───── */
const soloEquipo = (req, res, next) => (admin(req) ? next() : res.status(403).json({ ok: false, error: 'Solo para cuentas administradoras.' }));
const cola = seguro(async function (req, res) {
  nunca(res);
  const [l, publicados, ult] = await Promise.all([
    Libro.find({ $or: [{ porMirar: { $gt: 0 } }, { portadaEstado: 'espera', estado: 'publicado' }, { estado: 'espera', motivo: 'sin_ia' }, { estado: 'espera', motivo: 'correo' }] }).select('-texto -firmas').sort({ creado: -1 }).limit(40).lean(),
    Libro.countDocuments({ estado: 'publicado' }),
    Libro.find({ estado: 'publicado' }).select('titulo autor userId').sort({ publicado: -1 }).limit(30).lean()]);
  // El correo de cada autor sale solo por aquí, para que el equipo le escriba desde el CRM.
  const cuentas = await User.find({ _id: { $in: [...l, ...ult].map(x => x.userId) } }).select('email').lean(), de = x => (cuentas.find(c => String(c._id) === String(x.userId)) || {}).email || '';
  res.json({ ok: true, publicados, ultimos: ult.map(x => ({ titulo: x.titulo, autor: x.autor, correo: de(x) })), libros: l.map(x => ({ id: String(x._id), correo: de(x), titulo: x.titulo, autor: x.autor, resena: x.resena, palabras: x.palabras, estado: x.estado, motivo: R.MOTIVOS[x.motivo] || '', nota: x.nota || '', creado: x.creado,
    hallazgos: (x.hallazgos || []).map(h => ({ texto: R.MOTIVOS[h.codigo] || h.codigo, cita: h.cita, porque: h.porque })),
    denuncias: (x.denuncias || []).slice(-10).map(d => ({ motivo: DENUNCIAS[d.motivo] || d.motivo, texto: d.texto, contacto: d.contacto, fecha: d.fecha })),
    portada: x.portadaEstado === 'espera' && x.portada ? 'data:' + x.portadaTipo + ';base64,' + bytes(x.portada).toString('base64') : null })) });
});
const resolver = seguro(async function (req, res) {
  nunca(res); const a = (req.body || {}).accion, l = esId(req.params.id) ? await Libro.findById(req.params.id).select('-portada').lean() : null;
  if (!l || l.estado === 'retirado') throw R.mal('Ese libro ya no existe.', 404);
  if (a === 'publicar') {
    if (!l.texto) throw R.mal('Ese libro ya no tiene texto: no se puede publicar.', 409);
    await Libro.updateOne({ _id: l._id }, { $set: { estado: 'publicado', motivo: '', nota: '', porMirar: 0, porPersona: true, publicado: l.publicado || new Date() } });
  } else if (a === 'rechazar') await Libro.updateOne({ _id: l._id }, { $set: { estado: 'rechazado', motivo: l.motivo && !['correo', 'sin_ia', 'denuncia'].includes(l.motivo) ? l.motivo : 'equipo', nota: R.linea(req.body.nota, 400), porMirar: 0, porPersona: true } });
  else if (a === 'portada_si' || a === 'portada_no') await Libro.updateOne({ _id: l._id, portadaEstado: 'espera' }, { $set: a === 'portada_si' ? { portadaEstado: 'aprobada' } : { portadaEstado: 'rechazada', portada: null } });
  else throw R.mal('Esa acción no existe.');
  res.json({ ok: true });
});
module.exports = { enviar, mios, repetir, apelar, retirar, catalogo, leer, portada, denunciar, soloEquipo, cola, resolver, DENUNCIAS };

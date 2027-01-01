// Clío · Investigar: búsqueda, expediente en vivo, cuaderno y revisión.
'use strict';
const express = require('express');
const crypto = require('crypto');
const router = express.Router();
router.use((req, res, next) => require('../services/clio/pais').medio(req, res, next));
const { requireAuth, optionalAuth } = require('../middlewares/auth');
const { enLista } = require('../utils/correoConfirmado');
const { mongooseServerless } = require('../config/mongooseServerless');
const fuentes = require('../services/clio/fuentesVivas');
const { revisar, esUrl } = require('../services/clio/rigor');
const Inv = require('../models/ClioInvestigacion');
const estante = require('../services/clio/estante');
const asistente = require('../services/clio/asistente');
const guia = require('../services/clio/guia');
const analisis = require('../services/clio/analisis');
const { ClioUsoIA, ClioPedido } = require('../models/ClioUsoIA');
const { buscarLobby } = require('../services/clio/lobby');
const { limitar, clientIp, num } = require('../middlewares/rateLimit');
const LIMITE_DIARIO_IA = parseInt(process.env.CLIO_LIMITE_IA || '150', 10);
const clavePropia = require('../../../modules/clavePropia');
const Pais = require('../services/clio/pais');
const Paquetes = require('../../../assets/js/clio-paquetes');
const hoyChile = () => (Pais.actual() ? Pais.hoy() : new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10));

const db = [mongooseServerless, requireAuth];
const err = (res, e) => res.status(e.status || 500).json({ error: e.message || 'Error interno', ...(e.code ? { code: e.code } : {}), ...(e.motivo ? { motivo: e.motivo } : {}), ...(e.segundos ? { segundos: e.segundos } : {}) });
// Cupo diario de IA en Clío. Con clave de Groq guardada no descuenta, salvo que esa cuenta no pueda y siga el crédito común.
const sumarUso = id => ClioUsoIA.findOneAndUpdate({ userId: id, dia: hoyChile() }, { $inc: { n: 1 } }, { upsert: true, new: true });
const contarUso = async req => (clavePropia.guardada() ? { n: 0, _id: null } : sumarUso(req.user._id));
const conClave = require('../middlewares/cupoIA').conClaveO(null, async req => (await sumarUso(req.user._id)).n <= LIMITE_DIARIO_IA);
const logros = { rapida: (...a) => require('../services/clio/logros').rapida(...a), fondo: (...a) => require('../services/clio/logros').fondo(...a) };
const corto = (s, n) => String(s == null ? '' : s).slice(0, n);
function limpiarSenado(x) {
  if (!x || typeof x !== 'object') return null;
  const f = v => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : null);
  const n = v => (Number.isFinite(+v) && v !== null && v !== '' ? Math.max(0, Math.min(999, Math.round(+v))) : null);
  const tramites = (Array.isArray(x.tramites) ? x.tramites : []).slice(0, 400).map((t, i) => ({ i, fecha: f(t.fecha), descripcion: corto(t.descripcion, 300), etapa: corto(t.etapa, 120), camara: corto(t.camara, 60), sesion: corto(t.sesion, 40) })).filter(t => t.fecha && t.descripcion);
  const votaciones = (Array.isArray(x.votaciones) ? x.votaciones : []).slice(0, 200).map((v, i) => ({ id: 'VS' + (i + 1), camara: 'Senado', fecha: f(v.fecha), tema: corto(v.tema, 400), etapa: corto(v.etapa, 120), tipo: corto(v.tipo, 80), quorum: corto(v.quorum, 80), si: n(v.si), no: n(v.no), abst: n(v.abst), pareo: n(v.pareo),
    nominal: (Array.isArray(v.nominal) ? v.nominal : []).slice(0, 60).map(z => ({ nombre: corto(z.nombre, 120), voto: corto(z.voto, 30) })) })).filter(v => v.fecha && v.si != null);
  if (!tramites.length && !votaciones.length) return null;
  return { formato: x.formato === 'xml' ? 'xml' : 'texto', incompleto: !!x.incompleto, boletin: corto(x.boletin, 20), titulo: corto(x.titulo, 600), fecha_ingreso: f(x.fecha_ingreso), iniciativa: corto(x.iniciativa, 60), camara_origen: corto(x.camara_origen, 60),
    etapa: corto(x.etapa, 200), subetapa: corto(x.subetapa, 200), estado: corto(x.estado, 120), ley: corto(x.ley, 20), fecha_publicacion: f(x.fecha_publicacion), urgencia: corto(x.urgencia, 80), link_mocion: /^https?:\/\//.test(x.link_mocion || '') ? corto(x.link_mocion, 400) : null,
    autores: (Array.isArray(x.autores) ? x.autores : []).slice(0, 40).map(a => corto(a, 120)), tramites, votaciones, pegadoAt: x.pegadoAt ? corto(x.pegadoAt, 30) : new Date().toISOString() };
}

function esRevisor(user) {
  return !!user && (user.role === 'admin' || enLista('CLIO_REVISORES', user));
}
function vista(inv, conSnapshot) {
  const o = inv.toObject ? inv.toObject() : inv;
  const out = { ...o, id: String(o._id), checklist: revisar(o), config: estante.validarConfig(o.config || estante.configPorDefecto()) };
  delete out._id; delete out.__v;
  if (o.pais) out.autorNombre = Pais.firma(o.pais, o.autorNombre);
  if (!conSnapshot) delete out.snapshot;
  if (out.analisis) out.analisis = { ...out.analisis, al_dia: out.analisis.huella === analisis.huella(o, !!out.analisis.con_documentos) };
  return out;
}
function publica(inv) {
  const o = vista(inv, true);
  delete o.userId; delete o.revision; delete o.checklist; delete o.chat; delete o.analisis;
  return o;
}

/* ---------- Estante (herramientas y recetas) ---------- */
router.get('/estante', (req, res) => { res.set('Cache-Control', 'public, max-age=300'); res.json({ herramientas: estante.HERRAMIENTAS, recetas: estante.RECETAS }); });

/* ---------- Investigar desde una pregunta ----------
   GET: las fuentes y las preguntas de siempre, sin IA ni cuenta. POST: preguntas propuestas por la IA para esa inquietud. */
router.get('/guia', (req, res) => { res.set('Cache-Control', 'public, max-age=300'); res.json({ fuentes: guia.FUENTES, preguntas: guia.preguntasBase(), mundo: guia.FUENTES_MUNDO, preguntas_mundo: guia.preguntasBase('JP'), paises: Object.fromEntries(Paquetes.IDS.map(p => [p, { fuentes: guia.fuentesDelPais(p), preguntas: guia.preguntasBase(p) }])) }); });
router.post('/guia', db, conClave, async (req, res) => {
  try {
    const inquietud = guia.limpio(req.body && req.body.inquietud, 400), pais = guia.PAISES.de(req.body && req.body.pais);
    if (inquietud.length < 10) return res.status(400).json({ error: 'Cuéntame un poco más: escribe al menos una frase.' });
    const u = await contarUso(req);
    if (u.n > LIMITE_DIARIO_IA) return res.json({ origen: 'base', motivo: 'limite', preguntas: guia.baseDe(inquietud, pais), terminos: [] });
    try { res.json({ origen: 'ia', ...(await guia.proponer(inquietud, pais)) }); }
    catch (e) {
      await ClioUsoIA.updateOne({ _id: u._id }, { $inc: { n: -1 } });
      res.json({ origen: 'base', motivo: 'ia', preguntas: guia.baseDe(inquietud, pais), terminos: [] });   // sin IA se puede investigar igual
    }
  } catch (e) { err(res, e); }
});

/* ---------- Salud (sí o no, y cuánto espacio queda; nunca muestra claves) ---------- */
router.get('/salud', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ rapida: 6, version: 52, clave: clavePropia.disponible(), groq: !!process.env.GROQ_API_KEY, tavily: !!process.env.TAVILY_API_KEY, mongo: !!(process.env.MONGODB_URI || process.env.MONGO_URI), indice: (() => { try { return require('../services/clio/data/indice-proyectos.json').proyectos.length; } catch (e) { return 0; } })(), espacio: await require('../services/clio/espacio').espacio() });
});

/* ---------- Fuentes en vivo (sin base de datos) ---------- */
router.get('/buscar', async (req, res) => {
  try {
    const r = await fuentes.buscar(req.query.q), frases = lista(req.query.frases, 5);
    // El piloto automático manda sus frases: primero van los proyectos que las nombran tal cual, los más nuevos arriba.
    if (r.tipo === 'tema' && frases.length) {
      const e = require('../services/clio/buscador').buscarFrases(frases), ya = new Set(e.map(x => x.boletin));
      r.resultados = e.concat(r.resultados.filter(x => !ya.has(x.boletin))).slice(0, 20); if (e.length) r.avisos = [];
    }
    res.json(r);
  } catch (e) { err(res, e); }
});
// La base de datos es opcional aquí: si está, guarda la respuesta de la BCN para no repetir consultas.
const dbOpcional = (req, res, next) => { require('../config/mongooseServerless').connectMongoServerless().then(() => next(), () => next()); };
router.get('/expediente/:boletin', dbOpcional, async (req, res) => {
  try {
    const e = await fuentes.armarExpediente(req.params.boletin);
    // Un expediente completo se guarda 6 horas en la CDN; uno al que le faltó la BCN, solo 1 minuto, y uno con copia, 10.
    const falto = /^copia/.test(e.meta.estado_fuentes.camara) ? 'error' : e.meta.estado_fuentes.bcn;
    res.set('Cache-Control', falto === 'error' ? 'public, s-maxage=60' : falto === 'copia_guardada' ? 'public, s-maxage=600' : 'public, s-maxage=21600, stale-while-revalidate=86400');
    res.json(e);
  } catch (e) { err(res, e); }
});
// Con los datos del Senado que una persona copió y pegó (ver /senado/leer)
router.post('/expediente/:boletin', dbOpcional, async (req, res) => {
  try { res.json(await fuentes.armarExpediente(req.params.boletin, limpiarSenado(req.body && req.body.senado))); } catch (e) { err(res, e); }
});
// La persona abre el Senado (verificación humana), copia y pega; Clío lo lee.
router.post('/senado/leer', (req, res) => {
  try {
    const texto = String((req.body && req.body.texto) || '');
    if (texto.trim().length < 20) return res.status(400).json({ error: 'Pega el contenido completo de la página del Senado.' });
    const r = fuentes.leerSenadoPegado(texto);
    const bol = String((req.body && req.body.boletin) || '');
    if (!fuentes.normalizarBoletin(bol)) return res.status(400).json({ error: 'Falta el boletín del proyecto que estás investigando.' });
    // Integridad: el texto pegado tiene que decir de qué boletín es, y tiene que ser este.
    if (!r.boletin) return res.status(400).json({ error: 'No encuentro el número de boletín en lo que pegaste, así que no puedo comprobar que sea este proyecto. Copia la página completa, incluido el encabezado.' });
    if (!fuentes.mismoBoletin(r.boletin, bol)) return res.status(400).json({ error: `Lo que pegaste corresponde al boletín ${r.boletin}, no al ${bol}.` });
    if (!r.tramites.length && !r.votaciones.length) return res.status(400).json({ error: r.incompleto ? `La copia está cortada${r.titulo ? ' («' + r.titulo.slice(0, 80) + '»)' : ''}: trae el encabezado pero ningún trámite. Vuelve a copiar la página completa, hasta el final.` : 'No encontré trámites con fecha en lo que pegaste. Copia toda la página, desde el principio hasta el final.', incompleto: !!r.incompleto, titulo: r.titulo || null });
    const limpio = limpiarSenado({ ...r, pegadoAt: new Date().toISOString() });
    if (!limpio) return res.status(400).json({ error: 'No encontré trámites con fecha en lo que pegaste. Copia toda la página, desde el principio hasta el final.' });
    res.json({ ...limpio, incompleto: !!r.incompleto });
  } catch (e) { err(res, e); }
});
const LIM_PRENSA_IP_DIA = parseInt(process.env.CLIO_PRENSA_IP_DIA || '40', 10);       // búsquedas nuevas por persona (IP) al día
const LIM_TAVILY_MES = parseInt(process.env.CLIO_TAVILY_MES || '900', 10);            // tope mensual de consultas a Tavily (el plan gratis trae 1.000)
// Sin base de datos la prensa sigue funcionando: solo se pierden los contadores de uso de ese momento.
// Tope mensual de búsquedas, compartido por toda la plataforma.
async function permitirTavily() {
  if (require('mongoose').connection.readyState !== 1) return true;
  const g = await ClioUsoIA.findOneAndUpdate({ userId: null, dia: 'tavily:' + hoyChile().slice(0, 7) }, { $inc: { n: 1 } }, { upsert: true, new: true }).catch(() => null);
  return !g || g.n <= LIM_TAVILY_MES;
}
router.get('/prensa', dbOpcional, optionalAuth, (req, res, next) => conFuentes(req, res, next), async (req, res) => {
  try {
    const q = String(req.query.q || '');
    if (q.length > 200) return res.status(400).json({ error: 'Demasiadas palabras: usa como máximo 200 caracteres.' });
    // En otro país se busca con las palabras de sus fuentes, aunque la persona las escriba en español.
    const fuera = Pais.actual(), suyas = fuera ? require('../services/clio/periodista')._enSuLengua([q.replace(/[,;]+/g, ' ')], 12) : '', terminos = fuera ? [suyas].filter(Boolean) : q.split(/[,;]/).map(x => x.trim().slice(0, 60)).filter(Boolean).slice(0, 5);
    const fecha = String(req.query.fecha || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !fuentes.fechaValida(...fecha.split('-'))) return res.status(400).json({ error: 'Fecha no válida' });
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    const dia = hoyChile();
    const quien = crypto.createHash('sha256').update(ip + '|' + dia).digest('hex').slice(0, 24);   // la IP no se guarda
    const mongoListo = require('mongoose').connection.readyState === 1;
    const u = !mongoListo ? null : await ClioUsoIA.findOneAndUpdate({ userId: null, dia: 'prensa:' + quien + ':' + dia }, { $inc: { n: 1 } }, { upsert: true, new: true }).catch(() => null);
    if (u && u.n > LIM_PRENSA_IP_DIA) return res.status(429).json({ error: `Llegaste al límite de ${LIM_PRENSA_IP_DIA} búsquedas de prensa por hoy. Mañana se renueva.` });
    res.set('Cache-Control', 'public, s-maxage=604800'); // las noticias pasadas no cambian: 7 días en la CDN ahorra créditos
    const Pr = require('../services/clio/prensa'); res.json(Pr.soloDelTema(await Pr.buscarPrensa({ terminos, fecha, dias: req.query.dias, permitirTavily }), fuera ? suyas : q, fuera ? '' : require('../services/clio/periodista')._comunaDe(q)));
  } catch (e) { res.status(e.status || 500).json({ error: e.message, guiadas: e.guiadas || null }); }
});
// Audiencias de InfoLobby. El registro es público: la respuesta se guarda un día en la CDN para no repetir consultas.
const cupoLobby = limitar([{ nombre: 'clio_lobby_ip', ventanaSeg: 3600, max: num(process.env.CLIO_LOBBY_IP_HORA, 60), clave: req => clientIp(req) }], 'Demasiadas búsquedas seguidas. Espera unos minutos.');
const lista = (v, n) => String(v || '').slice(0, 900).split(/[,;]/).map(x => x.trim().slice(0, 80)).filter(Boolean).slice(0, n);
router.get('/lobby', dbOpcional, cupoLobby, async (req, res) => {
  try {
    const fecha = String(req.query.fecha || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !fuentes.fechaValida(...fecha.split('-'))) return res.status(400).json({ error: 'Fecha no válida' });
    const r = await buscarLobby({ personas: lista(req.query.personas, 12), temas: lista(req.query.temas, 5), fecha, dias: req.query.dias });
    const parcial = r.copia || [r.personas, r.temas].some(x => x && x.error);
    res.set('Cache-Control', parcial ? 'no-store' : 'public, s-maxage=86400');
    res.json(r);
  } catch (e) { err(res, e); }
});
// Audiencias de una empresa o gremio en un período: el hilo que sigue la investigación rápida.
router.get('/lobby/empresa', dbOpcional, cupoLobby, async (req, res) => {
  try {
    const fecha = String(req.query.fecha || ''), nombre = guia.limpio(req.query.nombre, 80);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !fuentes.fechaValida(...fecha.split('-'))) return res.status(400).json({ error: 'Fecha no válida' });
    if (nombre.length < 3) return res.status(400).json({ error: 'Escribe el nombre de la organización.' });
    const Lb = require('../services/clio/lobby'), r = req.query.organismo ? await Lb.buscarLobbyOrganismo({ nombre, temas: lista(req.query.temas, 5), fecha, dias: req.query.dias }) : await Lb.buscarLobbyEmpresa({ nombre, fecha, dias: req.query.dias });
    res.set('Cache-Control', r.copia ? 'no-store' : 'public, s-maxage=86400'); res.json(r);
  } catch (e) { res.set('Cache-Control', 'no-store'); err(res, e); }
});
// Sanciones ambientales firmes: busca en una copia con fecha del registro público, sin consultar su sitio.
const cupoSanciones = limitar([{ nombre: 'clio_sanciones_ip', ventanaSeg: 3600, max: num(process.env.CLIO_SANCIONES_IP_HORA, 120), clave: req => clientIp(req) }], 'Demasiadas búsquedas seguidas. Espera unos minutos.');
router.get('/sanciones', dbOpcional, cupoSanciones, (req, res) => {
  try {
    const r = require('../services/clio/sanciones').buscarSanciones(lista(req.query.temas, 5));
    res.set('Cache-Control', 'public, s-maxage=86400');
    res.json(r);
  } catch (e) { res.set('Cache-Control', 'no-store'); err(res, e); }
});
// Menciones dentro de lo discutido en el Congreso. La BCN es lenta (hasta 40 s) y pide pausas: la respuesta se guarda.
const cupoDiscusion = limitar([{ nombre: 'clio_discusion_ip', ventanaSeg: 3600, max: num(process.env.CLIO_DISCUSION_IP_HORA, 20), clave: req => clientIp(req) }], 'Demasiadas búsquedas seguidas. Espera unos minutos.');
router.get('/discusiones', dbOpcional, cupoDiscusion, async (req, res) => {
  try {
    const r = await require('../services/clio/discusiones').buscarDiscusiones(req.query.q);
    res.set('Cache-Control', 'public, s-maxage=604800');
    res.json(r);
  } catch (e) { res.set('Cache-Control', 'no-store'); err(res, e); }
});
// Votaciones del Senado según la BCN, a pedido: el expediente ya le hizo una consulta y ella pide 10 segundos entre cada una.
const cupoVotaciones = limitar([{ nombre: 'clio_votaciones_ip', ventanaSeg: 3600, max: num(process.env.CLIO_VOTACIONES_IP_HORA, 30), clave: req => clientIp(req) }], 'Demasiadas búsquedas seguidas. Espera unos minutos.');
router.get('/votaciones-senado/:boletin', dbOpcional, cupoVotaciones, async (req, res) => {
  try {
    const b = fuentes.normalizarBoletin(req.params.boletin);
    if (!b || !b.sufijo) return res.status(400).json({ error: 'Número de boletín no válido' });
    const r = await require('../services/clio/votaciones').votacionesSenado(`${b.numero}-${b.sufijo}`);
    res.set('Cache-Control', 'private, max-age=3600');   // apagada, la respuesta no debe quedar en la CDN
    res.json(r);
  } catch (e) { res.set('Cache-Control', 'no-store'); err(res, e); }
});
// Texto inicial y final. Comparar exige hasta tres consultas a la BCN con pausa entre ellas: el resultado se guarda.
const cupoTextos = limitar([{ nombre: 'clio_textos_ip', ventanaSeg: 3600, max: num(process.env.CLIO_TEXTOS_IP_HORA, 30), clave: req => clientIp(req) }], 'Demasiadas comparaciones seguidas. Espera unos minutos.');
router.get('/textos/:boletin', dbOpcional, cupoTextos, async (req, res) => {
  try {
    const b = fuentes.normalizarBoletin(req.params.boletin);
    if (!b || !b.sufijo) return res.status(400).json({ error: 'Número de boletín no válido' });
    const r = await require('../services/clio/textos').textosDe(`${b.numero}-${b.sufijo}`);
    res.set('Cache-Control', 'public, s-maxage=86400');
    res.json(r);
  } catch (e) { res.set('Cache-Control', 'no-store'); err(res, e); }
});
router.get('/votacion/:id', async (req, res) => {
  try { res.set('Cache-Control', 'public, s-maxage=86400'); res.json(await fuentes.camaraVotacionDetalle(req.params.id)); } catch (e) { err(res, e); }
});

/* ---------- Investigaciones publicadas (lectura pública) ---------- */
const PAISES = require('../../../assets/js/clio-paises');
router.get('/desde/:pais', (req, res) => { res.set('Cache-Control', 'no-store'); const no = Pais.desdeAdentro(req, req.params.pais); res.json({ puede: !no, ...(no ? { aviso: Pais.AVISO } : {}) }); });
// Cuántas investigaciones publicadas hay de cada país.
router.get('/paises', mongooseServerless, async (req, res) => {
  try { const n = {}; for (const x of await Inv.aggregate([{ $match: { estado: 'publicada' } }, { $group: { _id: '$pais', n: { $sum: 1 } } }])) { const p = PAISES.de(x._id); n[p] = (n[p] || 0) + x.n; } res.json(n); } catch (e) { err(res, e); }
});
router.get('/publicadas', mongooseServerless, async (req, res) => {
  try {
    const pais = PAISES.valido(req.query.pais) ? req.query.pais : '';
    const l = await Inv.find({ estado: 'publicada', ...(pais ? { pais: pais === PAISES.BASE ? { $in: [pais, null] } : pais } : {}) }).sort({ publicadaAt: -1 }).limit(60)
      .select('titulo pregunta boletin pais guia.inquietud tituloProyecto autorNombre publicadaAt hash').lean();
    res.json(l.map(x => ({ ...x, autorNombre: Pais.firma(x.pais, x.autorNombre), id: String(x._id), _id: undefined })));
  } catch (e) { err(res, e); }
});
router.get('/publicadas/:id', mongooseServerless, async (req, res) => {
  try {
    const inv = await Inv.findOne({ _id: req.params.id, estado: 'publicada' });
    if (!inv) return res.status(404).json({ error: 'No encontrada' });
    res.json(publica(inv));
  } catch (e) { err(res, e); }
});

/* ---------- Autoguardado de las investigaciones en marcha ---------- */
const cupoGuardar = limitar([{ nombre: 'clio_guardar', ventanaSeg: 3600, max: num(process.env.CLIO_GUARDAR_HORA, 600), clave: req => String(req.user && req.user._id || clientIp(req)) }], 'Demasiados cambios seguidos. Tu investigación sigue guardada en este equipo.');
const guardado = f => async (req, res) => { try { res.set('Cache-Control', 'no-store'); res.json(await f(require('../services/clio/guardado'), req)); } catch (e) { err(res, e); } };
router.get('/puzzles', db, guardado((G, req) => G.lista(req.user._id)));
router.get('/puzzles/:k', db, guardado((G, req) => G.una(req.user._id, req.params.k)));
router.put('/puzzles/:k', db, cupoGuardar, guardado((G, req) => G.guardar(req.user._id, req.params.k, req.body || {})));
router.delete('/puzzles/:k', db, guardado((G, req) => G.borrar(req.user._id, req.params.k)));

/* ---------- Cuaderno de la persona ---------- */
router.get('/yo', db, async (req, res) => {
  const revisor = esRevisor(req.user), cuenta = q => Promise.resolve().then(() => require('../models/ClioSugerencia').countDocuments(q)).catch(() => 0), [novedades, porDecidir] = await Promise.all([cuenta({ userId: req.user._id, nueva: true }), revisor ? cuenta({ estado: 'pendiente' }) : 0]);
  res.json({ revisor, nombre: req.user.display_name || req.user.name, novedades, porDecidir });
});

router.get('/investigaciones', db, async (req, res) => {
  try {
    const l = await Inv.find({ userId: req.user._id }).sort({ updatedAt: -1 }).select('-snapshot -senado -chat');
    res.json(l.map(i => vista(i)));
  } catch (e) { err(res, e); }
});
// Lo que se acepta en un cuaderno, venga de guardar o de una investigación rápida que se profundiza.
const notasDe = l => l.slice(0, 120).filter(n => n && String(n.texto || '').trim()).map(n => ({
  id: corto(n.id, 40) || crypto.randomUUID(), capa: ['HECHO', 'HIPOTESIS', 'PREGUNTA'].includes(n.capa) ? n.capa : 'PREGUNTA',
  texto: corto(n.texto, 2000), url: n.url ? corto(n.url, 600) : null, fuente: n.fuente ? corto(n.fuente, 200) : null,
  fecha_fuente: n.fecha_fuente && fuentes.fechaISO(String(n.fecha_fuente)) || null, tipo_fecha: ['publicacion', 'registro_gdelt'].includes(n.tipo_fecha) ? n.tipo_fecha : null,
  contraste: n.contraste ? corto(n.contraste, 1000) : null, pregunta_id: n.pregunta_id ? corto(n.pregunta_id, 20) : null, postura: ['favor', 'contra'].includes(n.postura) ? n.postura : null, origen: n.origen === 'documento' ? 'documento' : null, creada: n.creada || new Date()
}));
router.post('/investigaciones', db, async (req, res) => {
  try {
    const pais = req.body.boletin ? 'CL' : guia.PAISES.de(req.body.pais);
    if (Pais.desdeAdentro(req, pais)) return res.status(403).json({ error: Pais.AVISO, adentro: true });
    const deTema = !req.body.boletin && req.body.guia ? guia.validarGuia(req.body.guia, pais) : null;
    if (!req.body.boletin && req.body.guia && !deTema) return res.status(400).json({ error: 'Elige o escribe al menos una pregunta.' });
    const b = deTema ? null : fuentes.normalizarBoletin(req.body.boletin);
    if (!deTema && (!b || !b.sufijo)) return res.status(400).json({ error: 'Boletín no válido (ej. 7543-12)' });
    const boletin = deTema ? null : corto(req.body.boletin, 20).trim();
    const n = await Inv.countDocuments({ userId: req.user._id, estado: { $nin: ['publicada', 'cerrada'] } });
    if (n >= 30) return res.status(400).json({ error: 'Tienes 30 investigaciones abiertas. Cierra o borra alguna antes de empezar otra.' });
    const hip = deTema ? guia.limpio(req.body.hipotesis, 600) : '';
    const notas = (hip ? [{ id: crypto.randomUUID(), capa: 'HIPOTESIS', texto: hip, contraste: '' }] : []).concat(deTema && Array.isArray(req.body.notas) ? notasDe(req.body.notas) : []);
    const inv = await Inv.create({ userId: req.user._id, autorNombre: Pais.firma(pais, req.user.display_name || req.user.name), boletin, pais, ...(deTema ? { guia: deTema, pregunta: deTema.inquietud, ...(notas.length ? { notas } : {}), ...(req.body.conclusion ? { conclusion: corto(req.body.conclusion, 4000) } : {}) } : { tituloProyecto: corto(req.body.tituloProyecto, 600) }) });
    res.status(201).json(vista(inv));
  } catch (e) { err(res, e); }
});
router.get('/investigaciones/:id', db, async (req, res) => {
  try {
    const inv = await Inv.findOne({ _id: req.params.id, userId: req.user._id });
    if (!inv) return res.status(404).json({ error: 'No encontrada' });
    res.json(vista(inv));
  } catch (e) { err(res, e); }
});
// Otras ya publicadas sobre la misma ley o el mismo tema. Parte de la investigación guardada de quien pregunta: su tema no viaja en la dirección.
router.get('/parecidas/:id', db, async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const inv = await Inv.findOne({ _id: req.params.id, userId: req.user._id }).select('boletin pais guia tituloProyecto titulo pregunta').lean();
    if (!inv) return res.status(404).json({ error: 'No encontrada' });
    const l = await Inv.find({ estado: 'publicada', userId: { $ne: req.user._id }, pais: !inv.pais || inv.pais === 'CL' ? { $in: ['CL', null] } : inv.pais }).sort({ publicadaAt: -1 }).limit(500)
      .select('titulo pregunta boletin guia.inquietud guia.terminos tituloProyecto autorNombre publicadaAt').lean();
    l.forEach(x => { x.autorNombre = Pais.firma(inv.pais, x.autorNombre); });
    res.json({ parecidas: require('../services/clio/parecidas').parecidas(inv, l) });
  } catch (e) { err(res, e); }
});
router.put('/investigaciones/:id', db, async (req, res) => {
  try {
    const inv = await Inv.findOne({ _id: req.params.id, userId: req.user._id });
    if (!inv) return res.status(404).json({ error: 'No encontrada' });
    if (!['borrador', 'devuelta'].includes(inv.estado)) return res.status(409).json({ error: inv.estado === 'cerrada' ? 'Esta investigación está cerrada. Reábrela para editarla.' : 'Esta investigación está en revisión o publicada. Retírala de revisión para editarla.' });
    const b = req.body || {};
    if ('titulo' in b) inv.titulo = corto(b.titulo, 160);
    if ('pregunta' in b) inv.pregunta = corto(b.pregunta, 400);
    if ('conclusion' in b) inv.conclusion = corto(b.conclusion, 4000);
    if ('guia' in b && !inv.boletin) {
      const g = guia.validarGuia(b.guia, inv.pais);
      if (!g) return res.status(400).json({ error: 'Elige o escribe al menos una pregunta.' });
      inv.guia = g; inv.markModified('guia');
    }
    if ('senado' in b && inv.boletin) {
      const sen = limpiarSenado(b.senado);
      if (sen && !fuentes.mismoBoletin(sen.boletin, inv.boletin)) return res.status(400).json({ error: 'Los datos del Senado no corresponden al boletín de esta investigación.' });
      inv.senado = sen; inv.markModified('senado');
    }
    if ('config' in b) { inv.config = estante.validarConfig(b.config); inv.markModified('config'); }
    if (Array.isArray(b.pistas)) inv.pistas = b.pistas.slice(0, 80).map(p => ({
      ref: corto(p.ref, 60), tipo: ['hito', 'votacion', 'patron', 'opacidad'].includes(p.tipo) ? p.tipo : 'hito',
      capa: ['HECHO', 'PATRON', 'OPACIDAD'].includes(p.capa) ? p.capa : 'HECHO',
      titulo: corto(p.titulo, 400), detalle: corto(p.detalle, 800), fecha: p.fecha ? corto(p.fecha, 10) : null,
      url: esUrl(p.url) ? corto(p.url, 600) : null, comentario: corto(p.comentario, 1500)
    }));
    if (Array.isArray(b.notas)) inv.notas = notasDe(b.notas);
    if (inv.estado === 'devuelta') inv.estado = 'borrador';
    await inv.save();
    res.json(vista(inv));
  } catch (e) { err(res, e); }
});
router.delete('/investigaciones/:id', db, async (req, res) => {
  try {
    // Cada persona puede borrar cualquiera de las suyas, también una publicada: es su trabajo. La pantalla avisa que deja de verse para todos.
    const r = await Inv.deleteOne({ _id: req.params.id, userId: req.user._id });
    if (!r.deletedCount) return res.status(404).json({ error: 'No encontrada' });
    res.status(204).end();
  } catch (e) { err(res, e); }
});
router.post('/investigaciones/:id/enviar', db, async (req, res) => {
  try {
    const inv = await Inv.findOne({ _id: req.params.id, userId: req.user._id });
    if (!inv) return res.status(404).json({ error: 'No encontrada' });
    if (!['borrador', 'devuelta'].includes(inv.estado)) return res.status(409).json({ error: 'Ya fue enviada.' });
    const c = revisar(inv.toObject());
    if (!c.listo) return res.status(400).json({ error: 'Faltan requisitos de rigor.', checklist: c });
    // Foto del expediente al momento de enviar: así la revisión y la publicación son reproducibles.
    let snap = null;
    if (!inv.boletin) snap = { meta: { consultado: new Date().toISOString(), sin_ley: true, fuentes: [] }, guia: inv.guia };   // sin ley no hay expediente que fijar: se fija la guía
    else try { snap = await fuentes.armarExpediente(inv.boletin, inv.senado, { estricto: true }); } catch (e) { return res.status(502).json({ error: 'No se pudo consultar el expediente oficial para fijarlo. Intenta de nuevo.' }); }
    inv.snapshot = snap;
    inv.estado = 'en_revision'; inv.enviadaAt = new Date();
    inv.revision = { revisorId: null, comentario: '', fecha: null };
    await inv.save();
    res.json(vista(inv));
  } catch (e) { err(res, e); }
});
router.post('/investigaciones/:id/retirar', db, async (req, res) => {
  try {
    const inv = await Inv.findOneAndUpdate({ _id: req.params.id, userId: req.user._id, estado: 'en_revision' }, { estado: 'borrador' }, { new: true });
    if (!inv) return res.status(409).json({ error: 'No está en revisión.' });
    res.json(vista(inv));
  } catch (e) { err(res, e); }
});

// Cerrar: la persona da por terminada su investigación sin publicarla. Queda guardada, solo de lectura, y se puede reabrir.
router.post('/investigaciones/:id/cerrar', db, async (req, res) => {
  try {
    const inv = await Inv.findOneAndUpdate({ _id: req.params.id, userId: req.user._id, estado: { $in: ['borrador', 'devuelta'] } }, { estado: 'cerrada', cerradaAt: new Date() }, { new: true });
    if (!inv) return res.status(409).json({ error: 'Solo se puede cerrar una investigación que estés editando.' });
    res.json(vista(inv));
  } catch (e) { err(res, e); }
});
router.post('/investigaciones/:id/reabrir', db, async (req, res) => {
  try {
    const inv = await Inv.findOneAndUpdate({ _id: req.params.id, userId: req.user._id, estado: 'cerrada' }, { estado: 'borrador', cerradaAt: null }, { new: true });
    if (!inv) return res.status(409).json({ error: 'Esta investigación no está cerrada.' });
    res.json(vista(inv));
  } catch (e) { err(res, e); }
});

/* ---------- Asistente configurador (solo con sesión, con límite diario) ---------- */
router.post('/investigaciones/:id/asistente', db, conClave, async (req, res) => {
  try {
    const mensaje = String((req.body && req.body.mensaje) || '').trim();
    if (mensaje.length < 2) return res.status(400).json({ error: 'Escribe tu mensaje.' });
    const inv = await Inv.findOne({ _id: req.params.id, userId: req.user._id });
    if (!inv) return res.status(404).json({ error: 'No encontrada' });
    if (!inv.boletin) return res.status(400).json({ error: 'El asistente ordena el expediente de una ley. Esta investigación parte de una pregunta.' });
    const dia = hoyChile();
    const u = await contarUso(req);
    if (u.n > LIMITE_DIARIO_IA) return res.status(429).json({ error: `Llegaste al límite de ${LIMITE_DIARIO_IA} mensajes de hoy con el asistente. Mañana se renueva. Mientras tanto puedes ordenar tus herramientas a mano.`, ia: true });
    const config = estante.validarConfig(inv.config || estante.configPorDefecto());
    const s = inv.snapshot || null;
    const contexto = `boletín ${inv.boletin}, «${inv.tituloProyecto || ''}»; investigación: «${inv.titulo || 'sin titular'}»; pregunta: «${inv.pregunta || 'sin definir'}»; ${inv.pistas.length} pistas guardadas; datos del Senado ${inv.senado ? 'incluidos' : 'aún no incluidos'}.` + (s ? '' : '');
    let r;
    try { r = await asistente.conversar({ mensaje, historial: inv.chat || [], contexto, config }); }
    catch (e) { await ClioUsoIA.updateOne({ _id: u._id }, { $inc: { n: -1 } }); throw e; }
    inv.chat = (inv.chat || []).concat([{ rol: 'persona', texto: mensaje.slice(0, 1500) }, { rol: 'ia', texto: r.respuesta, propuesta: r.propuesta }]).slice(-30);
    await inv.save();
    if (r.herramienta_faltante) ClioPedido.create({ userId: req.user._id, boletin: inv.boletin, texto: r.herramienta_faltante }).catch(() => {});
    res.json({ respuesta: r.respuesta, propuesta: r.propuesta, herramienta_faltante: r.herramienta_faltante, restantes: Math.max(0, LIMITE_DIARIO_IA - u.n) });
  } catch (e) { err(res, e); }
});

/* ---------- Leer una página pública por su enlace (función nueva `clio-material`) ---------- 
   Pide sesión y tiene tope: el servidor no debe servir para recorrer sitios. Los documentos propios nunca llegan aquí. */
const cupoEnlace = limitar([{ nombre: 'clio_enlace_ip', ventanaSeg: 3600, max: num(process.env.CLIO_ENLACE_IP_HORA, 40), clave: req => clientIp(req) }], 'Leíste muchas páginas seguidas. Espera unos minutos.');
router.post('/material/enlace', db, cupoEnlace, async (req, res) => {
  try { res.set('Cache-Control', 'no-store'); res.json(await require('../services/clio/enlace').leer(req.body && req.body.url)); } catch (e) { err(res, e); }
});

/* ---------- Ayuda de la IA sobre lo reunido (función nueva `clio-analisis`) ----------
   Usa el mismo cupo diario que las preguntas y el asistente; si la IA falla, no descuenta. */
const conIA = fn => [conClave, async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const inv = await Inv.findOne({ _id: req.params.id, userId: req.user._id });
    if (!inv) return res.status(404).json({ error: 'No encontrada' });
    const u = await contarUso(req);
    const devolver = () => ClioUsoIA.updateOne({ _id: u._id }, { $inc: { n: -1 } });
    if (u.n > LIMITE_DIARIO_IA) { await devolver(); return res.status(429).json({ error: 'Llegaste al límite diario de ayuda con IA en Clío. Mañana se renueva. Tu investigación sigue guardada y puedes continuar a mano.', ia: true }); }
    try { res.json(await fn(inv, req.body || {})); } catch (e) { await devolver(); throw e; }
  } catch (e) { err(res, e); }
}];
router.post('/ia/contraste/:id', db, ...conIA((inv, b) => {
  const t = guia.limpio(b.hipotesis, 600);
  if (t.length < 10) throw Object.assign(new Error('Escribe primero tu hipótesis, con al menos una frase.'), { status: 400 });
  return analisis.contraste(inv, t);
}));
router.post('/ia/analisis/:id', db, ...conIA(async (inv, b) => {
  if (!['borrador', 'devuelta'].includes(inv.estado)) throw Object.assign(new Error('Solo se puede analizar una investigación que estés editando.'), { status: 409 });
  const r = await analisis.analizar(inv.toObject(), b.documentos === true);
  // Se guarda aparte: si la persona siguió escribiendo mientras tanto, sus cambios no se pisan.
  await Inv.updateOne({ _id: inv._id, userId: inv.userId }, { $set: { analisis: r } }); await logros.fondo({ user: { _id: inv.userId } }, inv.toObject(), r);
  return { analisis: { ...r, al_dia: true } };
}));
router.post('/ia/titulares/:id', db, ...conIA(async (inv, b) => ({ titulares: await analisis.titulares(inv.toObject(), b.evitar) })));

/* ---------- Investigación rápida (función `clio-rapida`) ----------
   Con cuenta usa el cupo diario de siempre. Sin cuenta alcanza para una investigación completa por conexión y con holgura. */
/* ---------- Mis fuentes ----------
   Cada búsqueda lleva las de la persona y las que sumó la comunidad en ese país. Si la base no responde, Clío busca igual con las suyas. */
const Mias = require('../services/clio/mias');
const conFuentes = async (req, res, next) => {
  const pais = (Pais.actual() || {}).id || 'CL', x = { suyas: [], comunes: [], clave: null, comun: permitirTavily };
  if (require('mongoose').connection.readyState === 1) {
    const F = require('../models/ClioFuente'), r = await Promise.allSettled([Mias.comunes(pais, F), req.user ? F.find({ userId: req.user._id, pais }).select('dominio nombre clase').limit(Mias.TOPE).lean().maxTimeMS(2500) : [], req.user && clavePropia.disponible() ? require('../services/userTavilyKey').getForUser(req.user._id) : null]);
    x.comunes = r[0].value || []; x.suyas = (r[1].value || []).map(f => ({ dominio: f.dominio, nombre: f.nombre, clase: f.clase })); x.clave = r[2].value || null;
  }
  Mias.con(x, next);
};
const LIM_RAPIDA_INVITADO = num(process.env.CLIO_RAPIDA_INVITADO, 120);
const cupoInvitado = limitar([{ nombre: 'clio_rapida_ip', ventanaSeg: 86400, max: LIM_RAPIDA_INVITADO, clave: req => clientIp(req) }], 'Ya se usó la investigación sin cuenta desde esta conexión. Inicia sesión para seguir: es gratis.', () => ({ conCuenta: false, ia: true }));
const conCupo = fn => [dbOpcional, optionalAuth, conClave, (req, res, next) => (req.user ? next() : cupoInvitado(req, res, next)), async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    let devolver = async () => {};
    if (req.user) {
      const u = await contarUso(req);
      devolver = () => ClioUsoIA.updateOne({ _id: u._id }, { $inc: { n: -1 } });
      if (u.n > LIMITE_DIARIO_IA) { await devolver(); return res.status(429).json({ error: 'Llegaste al límite diario de ayuda con IA en Clío. Mañana se renueva.', limite: true, ia: true }); }
    }
    try { res.json(await fn(req.body || {}, req)); } catch (e) { await devolver(); throw e; }
  } catch (e) { err(res, e); }
}];
router.post('/rapida/partir', ...conCupo(b => require('../services/clio/rapida').partir(b.pregunta)));
router.post('/rapida/plan', ...conCupo(b => require('../services/clio/rapida').plan(b)));
router.post('/rapida/pistas', ...conCupo(b => require('../services/clio/rapida').pistas(b)));
router.post('/rapida/enfoque', ...conCupo(b => require('../services/clio/rapida').enfoque(b)));
// El periodista: el código busca, comprueba y copia; la IA entiende, elige, redacta y evalúa, con una sola tarea en cada petición.
// Con cuenta, el cupo es de la persona; sin cuenta, de la conexión. Así una redacción o un colegio no comparten uno solo.
const cupoPeriodista = limitar([{ nombre: 'clio_periodista_cuenta', ventanaSeg: 86400, max: num(process.env.CLIO_PERIODISTA_CUENTA_DIA, 100), clave: req => (req.user && !Mias.propia() ? String(req.user._id || req.user.id) : null) },   // con su propia clave de búsqueda no hay tope de la plataforma
  { nombre: 'clio_periodista_ip', ventanaSeg: 86400, max: num(process.env.CLIO_PERIODISTA_BUSQUEDAS_DIA, 60), clave: req => (req.user ? null : clientIp(req)) }],
req => (req.user ? 'Usaste todas tus búsquedas de Clío por hoy. No es tu crédito de inteligencia artificial: es un tope para que alcance para todos. Mañana se renueva.' : 'Desde esta conexión ya se usaron las búsquedas de hoy sin cuenta. Inicia sesión para seguir: es gratis.'), req => ({ conCuenta: !!req.user }));
// Los registros públicos se consultan directo y no gastan el buscador: llevan su propio tope, más amplio.
const cupoRegistros = limitar([{ nombre: 'clio_registros', ventanaSeg: 86400, max: num(process.env.CLIO_REGISTROS_DIA, 200), clave: req => (req.user ? String(req.user._id || req.user.id) : clientIp(req)) }], 'Consultaste muchas veces los registros públicos hoy. Mañana se renueva.');
router.post('/periodista/buscar', dbOpcional, optionalAuth, conFuentes, (req, res, next) => (req.body && req.body.tipo === 'registros' ? cupoRegistros : cupoPeriodista)(req, res, next), async (req, res) => { try { res.set('Cache-Control', 'no-store'); res.json(await require('../services/clio/periodista').buscar(req.body || {}, { permitir: permitirTavily, hoy: hoyChile() })); } catch (e) { err(res, e); } });
// Los nombres de las fuentes de cada tema, para «Cómo funciona Clío»: salen de las mismas listas que usa el buscador.
router.get('/periodista/temas', (req, res) => { const P = require('../services/clio/periodista'), T = require('../../../assets/js/clio-temas'); res.set('Cache-Control', 'public, max-age=3600'); res.json({ nombres: Object.fromEntries(T.LISTA.map(t => [t.id, [t.sitios.map(d => P.OFICIALES[d][0]).join(', '), t.saben.map(d => P.ESTUDIOS[d][0]).filter((x, i, z) => z.indexOf(x) === i).join(', ')]])), medios: require('../services/clio/prensa').MEDIOS_CL.filter(d => !/^(camara|senado)\.cl$|elpais/.test(d)) }); });
// Más atrás o más adelante en el tiempo. Usa el mismo cupo; si el buscador no responde, prensa.js sigue con el archivo abierto de GDELT.
router.post('/periodista/noticias', dbOpcional, optionalAuth, conFuentes, cupoPeriodista, async (req, res) => { try { res.set('Cache-Control', 'no-store'); res.json(await require('../services/clio/periodista').noticias(req.body || {}, { permitir: permitirTavily, hoy: hoyChile() })); } catch (e) { err(res, e); } });
// Otros proyectos sobre lo mismo: por qué uno no avanzó suele estar en otro boletín. Sale del índice de la Cámara, sin red ni IA.
router.get('/periodista/ley/:boletin', (req, res) => { try { if (!/^\d{1,6}-\d{2}$/.test(req.params.boletin)) return res.status(400).json({ error: 'Número de boletín no válido' }); res.set('Cache-Control', 'public, max-age=3600'); res.json(require('../services/clio/leyes').hermanas(req.params.boletin)); } catch (e) { err(res, e); } });
// La página de la Cámara necesita el número interno del proyecto: se averigua al momento y se lleva a la persona a la página oficial.
router.get('/ley/:boletin', cupoLobby, async (req, res) => { const b = fuentes.normalizarBoletin(req.params.boletin); if (!b || !b.sufijo) return res.redirect(302, 'https://www.camara.cl/legislacion/ProyectosDeLey/proyectos_ley.aspx'); const n = b.numero + '-' + b.sufijo, p = await fuentes.camaraProyecto(n).catch(() => null); res.set('Cache-Control', p ? 'public, max-age=86400' : 'no-store'); res.redirect(302, fuentes.urlCamaraHumano(n, p && p.id)); });
// Cifras propias de un tema (campamentos, desempleo): sin IA ni buscador.
router.post('/periodista/datos', dbOpcional, cupoLobby, async (req, res) => { try { res.json(await require('../services/clio/datosTema').datos(req.body || {}, { hoy: hoyChile() })); } catch (e) { err(res, e); } });
router.post('/periodista/registros', dbOpcional, cupoSanciones, (req, res) => { try { res.json(require('../services/clio/periodista').registros(req.body || {})); } catch (e) { err(res, e); } });
// La plata del Estado: Presupuesto Abierto y, con ticket, ChileCompra. No usa IA ni buscador.
router.post('/periodista/dinero', dbOpcional, cupoLobby, async (req, res) => { try { res.json(await require('../services/clio/dinero').dinero(req.body || {})); } catch (e) { if (!e.status) { e = Object.assign(new Error('Presupuesto Abierto no respondió. Intenta de nuevo en un rato.'), { status: 502 }); } err(res, e); } });
// El motor revisa la mesa sin IA: no gasta cupo.
router.post('/periodista/mesa', (req, res) => { try { res.json(require('../services/clio/periodista').mesa(req.body || {})); } catch (e) { res.status(e.status === 400 ? 400 : 500).json({ error: e.status === 400 ? e.message : 'No se pudo revisar.' }); } });
// Lo que se copia o comparte se mira una última vez, sin IA.
router.post('/periodista/repaso', async (req, res) => { try { res.json(await require('../services/clio/periodista').repaso(req.body || {})); } catch (e) { res.status(e.status === 400 ? 400 : 500).json({ error: e.status === 400 ? e.message : 'No se pudo revisar.' }); } });
router.post('/periodista/traducir', ...conCupo(b => require('../services/clio/periodista').traducir(b)));
router.post('/periodista/paso', ...conCupo(async (b, req) => { const r = await require('../services/clio/periodista').paso(b); if (b.paso === 'balance' && !b.prueba) await logros.rapida(req, b, r); return r; }));
// Prueba de punta a punta: una persona simulada y un juez de otro modelo. Tareas fijas, no un acceso libre a la IA, y solo con clave propia: nadie más la paga.
router.post('/ensayo', ...conCupo(b => { if (!clavePropia.guardada()) throw Object.assign(new Error('Esta prueba usa el crédito de tu propia clave de Groq. Guárdala en tu cuenta e intenta de nuevo.'), { status: 403, code: 'FALTA_CLAVE' }); return require('../services/clio/ensayo').tarea(b); }));
// El hallazgo: una mesa de trabajo, con una sola tarea para la IA en cada petición.
router.post('/rapida/mesa', ...conCupo(b => require('../services/clio/hallazgo').mesa(b)));

/* ---------- Revisión editorial ---------- */
// Cómo le fue a quien la usó, y las frases que alguien marcó como equivocadas. Sin cuenta ni conexión; el tema, solo con permiso.
const cupoOpinion = limitar([{ nombre: 'clio_opinion_ip', ventanaSeg: 3600, max: 10, clave: req => clientIp(req) }], 'Ya recibimos varias respuestas desde tu conexión. Intenta más tarde.');
router.post('/opiniones', mongooseServerless, cupoOpinion, async (req, res) => { try { await require('../models/ClioOpinion').create(require('../services/clio/opiniones').leerOpinion(req.body, hoyChile())); res.status(201).json({ ok: true }); } catch (e) { err(res, e); } });
// Desde el 1 de enero de 2027 los avisos entran al Taller, con cuenta: así se puede responder. Los anónimos de antes se siguen leyendo.
router.post('/reportes', (req, res) => res.status(401).json({ error: 'Para avisar de un error, recarga la página e inicia sesión. Así podemos contarte qué decidimos.' }));
router.get('/opiniones', db, soloRevisor, async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const [l, r] = await Promise.all([require('../models/ClioOpinion').find({}).sort({ _id: -1 }).limit(1000).lean(), require('../models/ClioReporte').find({}).sort({ _id: -1 }).limit(100).lean()]);
    res.json(require('../services/clio/opiniones').resumir(l, r));
  } catch (e) { err(res, e); }
});
function soloRevisor(req, res, next) { if (!esRevisor(req.user)) return res.status(403).json({ error: 'Solo para revisores de Clío.' }); next(); }
router.get('/revision', db, soloRevisor, async (req, res) => {
  try {
    const l = await Inv.find({ estado: 'en_revision' }).sort({ enviadaAt: 1 }).select('-snapshot -senado -chat');
    res.json(l.map(i => vista(i)));
  } catch (e) { err(res, e); }
});
router.get('/revision/:id', db, soloRevisor, async (req, res) => {
  try {
    const inv = await Inv.findOne({ _id: req.params.id, estado: 'en_revision' });
    if (!inv) return res.status(404).json({ error: 'No encontrada' });
    res.json(vista(inv, true));
  } catch (e) { err(res, e); }
});
router.post('/revision/:id', db, soloRevisor, async (req, res) => {
  try {
    const inv = await Inv.findOne({ _id: req.params.id, estado: 'en_revision' });
    if (!inv) return res.status(404).json({ error: 'No encontrada' });
    const decision = req.body && req.body.decision;
    const comentario = corto(req.body && req.body.comentario, 2000);
    if (decision === 'devolver' && comentario.trim().length < 10) return res.status(400).json({ error: 'Al devolver, explica qué falta (mínimo 10 caracteres).' });
    inv.revision = { revisorId: req.user._id, comentario, fecha: new Date() };
    if (decision === 'publicar') {
      inv.estado = 'publicada'; inv.publicadaAt = new Date();
      const canon = JSON.stringify({ titulo: inv.titulo, pregunta: inv.pregunta, conclusion: inv.conclusion, pistas: inv.pistas, notas: inv.notas, boletin: inv.boletin, snapshot: inv.snapshot, ...(inv.boletin ? {} : { guia: inv.guia }), ...(inv.pais && inv.pais !== 'CL' ? { pais: inv.pais } : {}) });
      inv.hash = crypto.createHash('sha256').update(canon).digest('hex');
    } else if (decision === 'devolver') {
      inv.estado = 'devuelta';
    } else return res.status(400).json({ error: 'Decisión no válida' });
    await inv.save();
    res.json(vista(inv));
  } catch (e) { err(res, e); }
});

// ---------- Mis fuentes: la lista de la persona ----------
const verFuente = f => ({ id: String(f._id), pais: f.pais, dominio: f.dominio, nombre: f.nombre, clase: f.clase, lee: f.lee || '', propuesta: f.propuesta && f.propuesta.estado !== 'no' ? { estado: f.propuesta.estado, porque: f.propuesta.porque || '', respuesta: f.propuesta.respuesta || '' } : null });
const Fte = () => require('../models/ClioFuente'), paisDe = v => (v === 'CL' || require('../../../assets/js/clio-paquetes').de(v) ? String(v) : ''), idValido = v => /^[a-f0-9]{24}$/.test(String(v));
const cupoFuentes = limitar([{ nombre: 'clio_fuentes', ventanaSeg: 3600, max: num(process.env.CLIO_FUENTES_HORA, 30), clave: req => String(req.user._id) }], 'Demasiados cambios seguidos. Intenta de nuevo en un rato.');
router.get('/fuentes/comunidad/:pais', dbOpcional, async (req, res) => { try { const p = paisDe(req.params.pais); res.set('Cache-Control', 'public, max-age=300'); res.json(p && require('mongoose').connection.readyState === 1 ? await Mias.comunes(p, Fte()) : []); } catch (e) { err(res, e); } });
router.get('/fuentes', db, async (req, res) => { try { res.set('Cache-Control', 'no-store'); res.json({ tope: Mias.TOPE, fuentes: (await Fte().find({ userId: req.user._id }).sort({ pais: 1, nombre: 1 }).limit(300).lean()).map(verFuente) }); } catch (e) { err(res, e); } });
router.post('/fuentes', db, cupoFuentes, async (req, res) => {
  try {
    const pais = paisDe(req.body && req.body.pais); if (!pais) return res.status(400).json({ error: 'Elige un país conectado a Clío.' });
    const f = Mias.revisar(req.body, pais), M = Fte(); if (await M.countDocuments({ userId: req.user._id, pais }) >= Mias.TOPE) return res.status(400).json({ error: 'Ya tienes 10 fuentes en este país. Quita alguna para agregar otra.' });
    if ((await Mias.comunes(pais, M).catch(() => [])).some(x => x.dominio === f.dominio)) return res.status(409).json({ error: 'Clío ya busca ahí: otra persona la propuso y fue aprobada.' });
    // Se abre la portada para avisar si Clío no puede leerla. Aunque no pueda, queda: el buscador a veces sí la conoce.
    let lee = 'no'; try { await require('../services/clio/enlace').leer('https://' + f.dominio); lee = 'si'; } catch (e) { if (['vacia', 'documento'].includes(e.codigo)) lee = 'si'; else { try { await require('../services/clio/enlace').leer('https://www.' + f.dominio); lee = 'si'; } catch (e2) { if (['vacia', 'documento'].includes(e2.codigo)) lee = 'si'; } } }
    try { res.status(201).json(verFuente(await M.create({ userId: req.user._id, pais, ...f, lee }))); } catch (e) { if (e.code === 11000) return res.status(409).json({ error: 'Ya la tienes en tu lista.' }); throw e; }
  } catch (e) { err(res, e); }
});
router.delete('/fuentes/:id', db, async (req, res) => {
  try {
    if (!idValido(req.params.id)) return res.status(404).json({ error: 'No encontrada' }); const M = Fte(), f = await M.findOne({ _id: req.params.id, userId: req.user._id }); if (!f) return res.status(404).json({ error: 'No encontrada' });
    if (f.propuesta && f.propuesta.estado === 'aprobada') return res.status(409).json({ error: 'Esta fuente ya es de todos, así que no se puede quitar desde aquí.' });
    await M.deleteOne({ _id: f._id }); res.json({ ok: true });
  } catch (e) { err(res, e); }
});
router.post('/fuentes/:id/proponer', db, cupoFuentes, async (req, res) => {
  try {
    if (!idValido(req.params.id)) return res.status(404).json({ error: 'No encontrada' }); const f = await Fte().findOne({ _id: req.params.id, userId: req.user._id }); if (!f) return res.status(404).json({ error: 'No encontrada' });
    if (!Mias.PROPONE.includes(f.clase)) return res.status(400).json({ error: 'Los medios de prensa quedan en tu lista: cada persona elige los suyos.' });
    if (['pendiente', 'aprobada'].includes(f.propuesta && f.propuesta.estado)) return res.status(409).json({ error: 'Ya la propusiste.' });
    const porque = Mias.limpio(req.body && req.body.porque, 400); if (porque.length < 20) return res.status(400).json({ error: 'Cuenta en una o dos frases quién está detrás y por qué sirve.' });
    f.propuesta = { estado: 'pendiente', porque, fecha: new Date() }; await f.save();
    await nuevaSugerencia(req.user._id, { pais: f.pais, tipo: 'sitio', motivo: 'falta', texto: Taller.limpio(porque, 600), sitio: { dominio: f.dominio, nombre: f.nombre, clase: f.clase }, dia: hoyChile(), version: Taller.VERSION }); res.json(verFuente(f));
  } catch (e) { err(res, e); }
});
// ---------- El Taller: mejorar Clío entre todos ----------
// Una persona propone, el programa comprueba, la IA prepara la carpeta y otra persona decide. Nunca por cantidad de votos: un grupo organizado podría sumar propaganda.
const Taller = require('../services/clio/taller'), Sug = () => require('../models/ClioSugerencia'), quienEs = u => u.display_name || u.name || 'Sin nombre';
const cupoTaller = limitar([{ nombre: 'clio_taller', ventanaSeg: 86400, max: num(process.env.CLIO_TALLER_DIA, 20), clave: req => String(req.user._id) }], 'Ya enviaste varias sugerencias hoy. Mañana puedes seguir.');
const paso = (que, x) => ({ que, cuando: new Date().toISOString(), ...x });
// El número es la identidad pública de la sugerencia. Si dos llegan a la vez, la segunda toma el siguiente.
async function nuevaSugerencia(userId, d) {
  const M = Sug(); for (let i = 0; i < 6; i++) { const u = await M.findOne({}).sort({ n: -1 }).select('n').lean(); try { return await M.create({ ...d, userId, n: ((u && u.n) || 0) + 1, pasos: [paso('llega', { porque: d.texto })] }); } catch (e) { if (e.code !== 11000) throw e; } }
  throw Object.assign(new Error('Llegaron muchas a la vez. Intenta de nuevo.'), { status: 503 });
}
// La fuente queda en la lista de la persona, y es «de todos» solo si alguien la aprueba.
async function guardaSitio(userId, pais, f, porque) {
  const M = Fte(), x = await M.findOne({ userId, pais, dominio: f.dominio }); if (x && x.propuesta && ['pendiente', 'aprobada'].includes(x.propuesta.estado)) throw Mias.mal('Ya la propusiste.', 409);
  if ((await Mias.comunes(pais, M).catch(() => [])).some(y => y.dominio === f.dominio)) throw Mias.mal('Clío ya busca ahí: otra persona la propuso y fue aprobada.', 409);
  const propuesta = { estado: 'pendiente', porque: porque.slice(0, 400), fecha: new Date() }; if (x) { x.propuesta = propuesta; return x.save(); } return M.create({ userId, pais, ...f, propuesta });
}
router.post('/taller', db, cupoTaller, async (req, res) => {
  try {
    const d = Taller.leer(req.body, hoyChile()); if (d.sitio) await guardaSitio(req.user._id, d.pais, d.sitio, d.texto);
    const s = await nuevaSugerencia(req.user._id, d); res.status(201).json({ n: s.n });
  } catch (e) { err(res, e); }
});
router.get('/taller/mias', db, async (req, res) => {
  try { res.set('Cache-Control', 'no-store'); const l = await Sug().find({ userId: req.user._id }).sort({ n: -1 }).limit(100).lean(); res.json(l.map(Taller.suya)); if (l.some(x => x.nueva)) await Sug().updateMany({ userId: req.user._id, nueva: true }, { $set: { nueva: false } }).catch(() => {}); } catch (e) { err(res, e); }
});
router.post('/taller/mias/:n/responder', db, cupoTaller, async (req, res) => {
  try {
    const texto = Taller.limpio(req.body && req.body.texto, 600); if (texto.length < 5) return res.status(400).json({ error: 'Escribe tu respuesta.' });
    const s = await Sug().findOneAndUpdate({ n: +req.params.n || 0, userId: req.user._id, estado: 'falta_saber' }, { $set: { estado: 'pendiente', nueva: false, ia: null }, $inc: { rev: 1 }, $push: { pasos: paso('responde', { porque: texto }) } }, { new: true }); if (!s) return res.status(404).json({ error: 'No encontrada' }); res.json({ ok: true });
  } catch (e) { err(res, e); }
});
// Lo que cualquiera puede leer: las ya decididas, también las rechazadas. De las pendientes, solo cuántas hay en cada país.
router.get('/taller/publicas', dbOpcional, async (req, res) => {
  try {
    if (require('mongoose').connection.readyState !== 1) return res.status(503).json({ error: 'Ahora no puedo leer las mejoras. Intenta de nuevo en un rato.' });
    const pais = Taller.esPais(String(req.query.pais || '')) ? String(req.query.pais) : '', antes = Math.max(0, Math.floor(+req.query.antes) || 0), M = Sug(), ya = { $in: ['pertinente', 'no_pertinente'] };
    const [l, pend] = await Promise.all([M.find({ estado: ya, ...(pais ? { pais } : {}), ...(antes ? { n: { $lt: antes } } : {}) }).sort({ n: -1 }).limit(21).lean(), M.aggregate([{ $group: { _id: { pais: '$pais', e: '$estado' }, c: { $sum: 1 } } }])]), cuentas = {};
    pend.forEach(x => { const k = cuentas[x._id.pais] = cuentas[x._id.pais] || { pendientes: 0, pertinente: 0, no_pertinente: 0 }; k[/^(pendiente|falta_saber)$/.test(x._id.e) ? 'pendientes' : x._id.e] += x.c; });
    res.set('Cache-Control', 'public, max-age=60'); res.json({ l: l.slice(0, 20).map(Taller.publica), mas: l.length > 20, cuentas });
  } catch (e) { err(res, e); }
});
// Las que se propusieron antes de que existiera el Taller entran con su número, una sola vez.
async function traeAntiguas() {
  const l = await Fte().find({ 'propuesta.estado': 'pendiente' }).sort({ 'propuesta.fecha': 1 }).limit(100).lean(); if (!l.length) return; const M = Sug(), hay = await M.find({ tipo: 'sitio' }).select('userId pais sitio').lean(), k = (u, p, d) => u + p + d, ya = new Set(hay.map(x => k(x.userId, x.pais, x.sitio.dominio)));
  for (const f of l) if (!ya.has(k(f.userId, f.pais, f.dominio))) await nuevaSugerencia(f.userId, { pais: f.pais, tipo: 'sitio', motivo: 'falta', texto: Taller.limpio(f.propuesta.porque, 600), sitio: { dominio: f.dominio, nombre: f.nombre, clase: f.clase }, dia: new Date(f.propuesta.fecha || Date.now()).toISOString().slice(0, 10), version: 0 });
}
router.get('/taller/bandeja', db, soloRevisor, async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store'); await traeAntiguas(); const ver = { pendientes: { estado: 'pendiente' }, esperan: { estado: 'falta_saber' }, construir: { tarea: 'por_hacer' }, decididas: { estado: { $in: ['pertinente', 'no_pertinente'] } } }, q = ver[req.query.ver] || ver.pendientes, M = Sug();
    const [l, ...c] = await Promise.all([M.find(q).sort({ n: req.query.ver === 'decididas' ? -1 : 1 }).limit(200).lean(), ...Object.values(ver).map(x => M.countDocuments(x))]);
    res.json({ l: l.map(s => ({ n: s.n, pais: s.pais, tipo: s.tipo, motivo: s.motivo, dia: s.dia, estado: s.estado, tarea: s.tarea, que: (s.ia && s.ia.resumen) || Taller._resumen(s).slice(0, 180) })), cuantas: Object.fromEntries(Object.keys(ver).map((k, i) => [k, c[i]])) });
  } catch (e) { err(res, e); }
});
const laDe = async (req, res) => { const s = await Sug().findOne({ n: +req.params.n || 0 }).lean(); if (!s) res.status(404).json({ error: 'No encontrada' }); return s; };
router.get('/taller/bandeja/:n', db, soloRevisor, async (req, res) => { try { res.set('Cache-Control', 'no-store'); const s = await laDe(req, res); if (s) res.json(Taller.interna(s)); } catch (e) { err(res, e); } });
// Prepara la carpeta. Primero los hechos; si la IA no puede, la sugerencia se ve igual.
router.post('/taller/bandeja/:n/preparar', db, soloRevisor, async (req, res) => {
  try {
    const s = await laDe(req, res); if (!s) return; if (!/^(pendiente|falta_saber)$/.test(s.estado)) return res.json(Taller.interna(s));
    const M = Sug(), otras = (await M.find({ pais: s.pais, n: { $ne: s.n } }).sort({ n: -1 }).limit(60).select('n pais texto pieza sitio frase estado').lean()), comprobado = await Taller.comprobar(s), iguales = Taller.parecidas(s, otras), resp = s.pasos.filter(p => p.que === 'responde').map(p => p.porque).join(' ');
    let ia = null, fallo = ''; try { ia = await Taller.carpeta({ ...s, texto: [s.texto, resp].filter(Boolean).join(' · Después agregó: ') }, comprobado, otras.slice(0, 15)); } catch (e) { fallo = 'La IA no pudo preparar el resumen ahora. Lo demás está completo.'; }
    comprobado.parecidas = [...new Set(iguales.concat(ia ? ia.parecidas : []))].sort((a, b) => a - b);
    const x = await M.findOneAndUpdate({ n: s.n, rev: s.rev }, { $set: { comprobado, ia }, $push: { pasos: paso('prepara', { con: ia ? 'programa e IA' : 'programa' }) }, $inc: { rev: 1 } }, { new: true }).lean(); res.json({ ...Taller.interna(x || await laDe(req, res)), fallo });
  } catch (e) { err(res, e); }
});
router.post('/taller/bandeja/:n/decidir', db, soloRevisor, async (req, res) => {
  try {
    const s = await laDe(req, res); if (!s) return; const d = Taller.leerDecision(req.body, s), M = Sug(), hoy = hoyChile();
    const visto = { comprobado: s.comprobado, ia: s.ia }, p = paso('decision', { estado: d.estado, porque: d.porque, quien: quienEs(req.user), quienId: String(req.user._id), visto });
    const set = { estado: d.estado, tarea: d.tarea, publico: d.publico, nueva: true, resultado: s.sitio && d.estado === 'pertinente' ? { dia: hoy, version: Taller.VERSION, texto: 'Clío ya busca también en este sitio.' } : null }; if (s.sitio) set.sitio = { ...s.sitio, clase: d.clase };
    // La revisión que vio quien decide tiene que ser la última: dos personas no se pisan.
    const x = await M.findOneAndUpdate({ n: s.n, rev: Number(req.body.rev) || 0 }, { $set: set, $push: { pasos: p }, $inc: { rev: 1 } }, { new: true }).lean(); if (!x) return res.status(409).json({ error: 'Alguien cambió esta sugerencia mientras la mirabas. Ábrela de nuevo.' });
    // Una fuente se suma o se quita al instante; lo demás va a la lista por construir.
    if (s.sitio && d.estado !== 'falta_saber') { await Fte().updateOne({ userId: s.userId, pais: s.pais, dominio: s.sitio.dominio }, { $set: { nombre: s.sitio.nombre, clase: d.clase, 'propuesta.estado': d.estado === 'pertinente' ? 'aprobada' : 'rechazada', 'propuesta.respuesta': d.porque, 'propuesta.porque': s.texto.slice(0, 400), 'propuesta.revisadaAt': new Date() } }, { upsert: true }); Mias.olvidar(); }
    res.json(Taller.interna(x));
  } catch (e) { err(res, e); }
});
router.post('/taller/bandeja/:n/hecha', db, soloRevisor, async (req, res) => {
  try {
    const texto = Taller.limpio(req.body && req.body.texto, 400); if (texto.length < 10) return res.status(400).json({ error: 'Escribe qué cambió en Clío.' }); const resultado = { dia: hoyChile(), version: Math.floor(+req.body.version) || Taller.VERSION, texto };
    const x = await Sug().findOneAndUpdate({ n: +req.params.n || 0, tarea: 'por_hacer' }, { $set: { tarea: 'hecha', resultado, nueva: true }, $push: { pasos: paso('hecha', { porque: texto, quien: quienEs(req.user), quienId: String(req.user._id) }) }, $inc: { rev: 1 } }, { new: true }).lean(); if (!x) return res.status(404).json({ error: 'No encontrada' }); res.json(Taller.interna(x));
  } catch (e) { err(res, e); }
});

router.get('/pedidos', db, soloRevisor, async (req, res) => {
  try {
    const l = await ClioPedido.find({}).sort({ createdAt: -1 }).limit(200).lean();
    res.json(l.map(p => ({ texto: p.texto, boletin: p.boletin, fecha: p.createdAt })));
  } catch (e) { err(res, e); }
});

module.exports = router;

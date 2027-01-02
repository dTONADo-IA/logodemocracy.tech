// Céfiro · ¿Qué hay detrás de la guerra? Un conflicto, una manera de mirarlo y las piezas para crear contenido de paz. Investigar es libre y no pasa por aprobación. Se pausa desde el panel de control (modulosSitio.js).
'use strict';
const router = require('express').Router(), { consumir, limitar, clientIp, num } = require('../middlewares/rateLimit'), { requireAuth, optionalAuth } = require('../middlewares/auth'), { mongooseServerless } = require('../config/mongooseServerless');
const C = require('../services/cefiro/config'), I = require('../services/cefiro/investigar'), Mirada = require('../services/cefiro/mirada'), En = require('../services/cefiro/entender'), K = require('../services/cefiro/conflictos'), Ma = require('../services/cefiro/maneras'), mal = (m, status = 400) => Object.assign(new Error(m), { status });
const hoyCL = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const responder = fn => async (req, res) => { res.set('Cache-Control', 'no-store'); try { res.json(await fn(req)); } catch (e) { if (!e.status || e.status >= 500) console.error('[CEFIRO]', e.message); res.status(e.status || (e.code === 'AI_DAILY_LIMIT_REACHED' ? 429 : 500)).json({ error: e.status ? e.message : 'Algo falló de nuestro lado. Intenta de nuevo en un momento.' }); } };
const quien = req => (req.user ? 'u' + (req.user._id || req.user.id) : 'i' + clientIp(req)), DIA = 86400, MES = num(process.env.CEFIRO_INVESTIGACIONES_MES, 40);
// La calibración desde Termux trae una clave que solo está en el teléfono del equipo; aquí vive su huella. Tiene su propio cupo del día y cuenta igual en el del mes.
const HUELLA = '464c10e54655488b49c780567024f5f7a62d92b68d3ff43a0345224efa78a0b7', esPrueba = req => { const k = String(req.get('x-cefiro-prueba') || ''); return HUELLA.length === 64 && k.length > 30 && require('crypto').createHash('sha256').update(k).digest('hex') === HUELLA; };
const permisos = async () => Object.fromEntries((await require('../models/CefiroPermiso').find({}).lean()).map(p => [p._id, p]));
const bases = async () => { const p = await permisos(); return C.BASES.map(({ correo, ...b }) => ({ ...b, ...(correo ? { enviado: (p[correo] || {}).enviado || '', respuesta: (p[correo] || {}).respuesta || '' } : {}) })); };
// Igual que Clío con Venezuela: el país de la conexión lo informa Vercel, se compara y se olvida.
function cuidar(req, paises) { const c = String(req.get('x-vercel-ip-country') || '').toUpperCase(); if (C.DESDE_FUERA.includes(c) && paises.includes(c)) throw mal('Este país solo se puede investigar desde fuera, para no exponer a nadie. Puedes investigar otros países.', 403); }

router.get('/inicio', mongooseServerless, responder(async () => { const lista = l => l.map(En.publico); return { recientes: lista(K.RECIENTES), historicos: lista(K.HISTORICOS), anio: K.ANIO, maneras: Ma.MANERAS.map(({ id, nombre, frase, imagen, preguntas }) => ({ id, nombre, frase, imagen, preguntas: preguntas.map(({ ia, ...q }) => q) })), uniones: Ma.UNIONES, nombres: Object.fromEntries(C.lista().map(p => [p.id, p.nombre])), bases: await bases(), ejemplo: require('../services/cefiro/ejemplo') }; }));
const cupoDatos = limitar([{ nombre: 'cefiro_datos', ventanaSeg: 3600, max: 60, clave: req => clientIp(req) }], 'Demasiadas consultas seguidas. Espera unos minutos.');
const cupoEntender = limitar([{ nombre: 'cefiro_entender', ventanaSeg: 3600, max: 20, clave: req => clientIp(req) }], 'Demasiadas consultas seguidas. Espera unos minutos.');
router.post('/entender', mongooseServerless, cupoEntender, responder(async req => { const r = await En.entender(req.body); cuidar(req, r.conflicto.partes); return r; }));
router.post('/datos', mongooseServerless, cupoDatos, responder(async req => { const p = I.pedido(req.body); cuidar(req, p.conflicto.partes); return require('../services/cefiro/datos').datos(p, hoyCL()); }));
router.post('/investigar', mongooseServerless, cupoDatos, optionalAuth, responder(async req => {
  const p = I.pedido(req.body); cuidar(req, p.conflicto.partes);
  // Solo descuenta cuando hay que buscar de nuevo. El cupo del mes cuida las búsquedas que Céfiro comparte con Clío.
  const gastar = async () => { let yo, todos; try { yo = await consumir({ nombre: 'cefiro_investiga', clave: esPrueba(req) ? 'prueba' : quien(req), max: esPrueba(req) ? 12 : req.user && req.user.role === 'admin' ? 30 : req.user ? num(process.env.CEFIRO_DIA_CUENTA, 5) : num(process.env.CEFIRO_DIA_INVITADO, 2), ventanaSeg: DIA }); if (yo.permitido) todos = await consumir({ nombre: 'cefiro_mes', clave: 'todas', max: MES, ventanaSeg: 30 * DIA }); } catch (e) { throw mal('No pudimos revisar el cupo. Intenta de nuevo en un momento.', 503); }
    if (!yo.permitido) throw mal(req.user ? 'Llegaste a tu límite de investigaciones nuevas por hoy. Mañana se renueva.' : 'Llegaste al límite sin cuenta por hoy. Entra a tu cuenta para seguir.', 429); if (!todos.permitido) throw mal('Se agotaron las investigaciones nuevas de este período. Las que ya se hicieron esta semana siguen disponibles.', 429); };
  return I.investigar(req.body, { hoy: hoyCL(), permitir: require('../services/clio/topeBusquedas').permitir, gastar });
}));
router.post('/mirada', mongooseServerless, cupoDatos, responder(async req => ({ avisos: Mirada.avisos(Mirada.entrada(req.body)) })));
const cupoMirada = limitar([{ nombre: 'cefiro_mirada', ventanaSeg: DIA, max: num(process.env.CEFIRO_MIRADA_DIA, 12), clave: quien }], 'Llegaste al límite de opiniones de la IA por hoy. Tu mensaje sigue aquí y lo puedes compartir igual.');
router.post('/mirada/ia', mongooseServerless, optionalAuth, (req, res, next) => require('../middlewares/cupoIA').conClaveO(cupoMirada)(req, res, next), responder(async req => { const e = Mirada.entrada(req.body), av = Mirada.avisos(e); if (av.some(x => x.bloquea)) throw mal(av[0].texto); try { return await Mirada.opinar(e); } catch (x) { if (x.code === 'AI_DAILY_LIMIT_REACHED' || x.status === 502) throw mal('La IA no está disponible ahora. Tu mensaje sigue aquí y lo puedes compartir igual.', 503); throw x; } }));

/* ---------- Equipo: cuándo se pidió cada permiso y qué respondieron ---------- */
const equipo = [mongooseServerless, requireAuth, (req, res, next) => (req.user.role === 'admin' ? next() : res.status(403).json({ error: 'Solo el equipo puede anotar los permisos.' }))];
router.get('/permisos', equipo, responder(async () => ({ permisos: C.CORREOS.map(n => ({ n, bases: C.BASES.filter(b => b.correo === n).map(b => b.nombre) })), anotados: await permisos() })));
router.post('/permisos', equipo, responder(async req => {
  const b = req.body || {}, n = Number(b.n), enviado = String(b.enviado || ''); if (!C.CORREOS.includes(n)) throw mal('Ese correo no existe.'); if (enviado && (!/^\d{4}-\d{2}-\d{2}$/.test(enviado) || Number.isNaN(Date.parse(enviado)) || enviado > hoyCL())) throw mal('Revisa la fecha de envío.'); const respuesta = String(b.respuesta || '').replace(/\s+/g, ' ').trim().slice(0, 300); if (respuesta && !enviado) throw mal('Anota primero la fecha de envío.');
  await require('../models/CefiroPermiso').updateOne({ _id: n }, { $set: { enviado, respuesta, quien: String(req.user.name || 'Equipo').slice(0, 80), actualizado: new Date() } }, { upsert: true }); return { anotados: await permisos() };
}));
module.exports = router;

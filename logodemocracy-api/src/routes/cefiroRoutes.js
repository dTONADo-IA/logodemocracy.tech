// Céfiro · Pensar la guerra antes de que ocurra. Nace apagado: modulosSitio.js cierra todo salvo /semana, que solo prepara el tablero y no muestra nada.
'use strict';
const router = require('express').Router(), { limitar, clientIp, num } = require('../middlewares/rateLimit'), { requireAuth, optionalAuth } = require('../middlewares/auth'), { mongooseServerless } = require('../config/mongooseServerless');
const C = require('../services/cefiro/config'), Semana = require('../services/cefiro/semana'), Mirada = require('../services/cefiro/mirada');
const PAR = 'CL-AR', mal = (m, status = 400) => Object.assign(new Error(m), { status });
const responder = fn => async (req, res) => { res.set('Cache-Control', 'no-store'); try { res.json(await fn(req)); } catch (e) { if (!e.status || e.status >= 500) console.error('[CEFIRO]', e.message); res.status(e.status || (e.code === 'AI_DAILY_LIMIT_REACHED' ? 429 : 500)).json({ error: e.status ? e.message : 'Algo falló de nuestro lado. Intenta de nuevo en un momento.' }); } };
const equipo = [mongooseServerless, requireAuth, (req, res, next) => (req.user.role === 'admin' ? next() : res.status(403).json({ error: 'Solo el equipo puede revisar el tablero.' }))], quien = req => ({ id: String(req.user._id || req.user.id), nombre: String(req.user.name || 'Equipo').slice(0, 80) });
const cupoSemana = limitar([{ nombre: 'cefiro_semana', ventanaSeg: 3600, max: 30, clave: () => 'todas' }], 'Demasiadas solicitudes. Espera un rato.');
const cupoMirada = limitar([{ nombre: 'cefiro_mirada', ventanaSeg: 86400, max: num(process.env.CEFIRO_MIRADA_DIA, 12), clave: req => (req.user ? String(req.user._id || req.user.id) : clientIp(req)) }], 'Llegaste al límite de opiniones de la IA por hoy. Tu idea sigue aquí y la puedes compartir igual.');

// La tarea diaria de Vercel (vercel.json). Cada señal se lee una vez por semana: llamarla de más no gasta ni muestra nada.
router.get('/semana', mongooseServerless, cupoSemana, responder(async () => { const r = await Semana.avanzar(PAR); return { ok: true, listo: !!r.listo }; }));

const permisos = async () => Object.fromEntries((await require('../models/CefiroPermiso').find({}).lean()).map(p => [p._id, p]));
const bases = async () => { const p = await permisos(); return C.BASES.map(({ correo, ...b }) => ({ ...b, ...(correo ? { enviado: (p[correo] || {}).enviado || '', respuesta: (p[correo] || {}).respuesta || '' } : {}) })); };
router.get('/leer', mongooseServerless, responder(async () => { const t = await Semana.vigente(PAR); return { tablero: t ? Semana.armar(t) : null, preguntas: C.PREGUNTAS, paises: Object.fromEntries(Object.values(C.PAISES).map(x => [x.id, x.nombre])), bases: await bases() }; }));

const loSuyo = async (req, paraEquipo) => { const id = String((req.body || {}).tablero || ''), t = await require('../models/CefiroTablero').findById(id).lean(); if (!t || t.estado !== 'publicado' && !paraEquipo) throw mal('Ese tablero ya no está disponible. Vuelve a cargar la página.', 404); const a = Semana.armar(t), e = Mirada.entrada(req.body), piezas = Mirada.piezasDe(a, req.body.piezas); if (piezas.length < 2) throw mal('Elige al menos dos piezas.'); return { a, e: { ...e, piezas } }; };
const esEquipo = req => !!req.user && req.user.role === 'admin';
router.post('/mirada', mongooseServerless, optionalAuth, responder(async req => { const { a, e } = await loSuyo(req, esEquipo(req)); return { avisos: Mirada.avisos(e, a.lados) }; }));
router.post('/mirada/ia', mongooseServerless, optionalAuth, (req, res, next) => require('../middlewares/cupoIA').conClaveO(cupoMirada)(req, res, next), responder(async req => { const { a, e } = await loSuyo(req, esEquipo(req)), av = Mirada.avisos(e, a.lados); if (av.some(x => x.bloquea)) throw mal(av[0].texto); try { return await Mirada.opinar(e); } catch (x) { if (x.code === 'AI_DAILY_LIMIT_REACHED' || x.status === 502) throw mal('La IA no está disponible ahora. Tu idea sigue aquí y la puedes compartir igual.', 503); throw x; } }));

/* ---------- Equipo ---------- */
router.get('/revision', equipo, responder(async () => { const t = await Semana.ultimo(PAR), v = await Semana.vigente(PAR); return { tablero: t ? Semana.armar(t, true) : null, publicado: v ? { id: v._id, semana: v.semana } : null, permisos: C.CORREOS.map(n => ({ n, bases: C.BASES.filter(b => b.correo === n).map(b => b.nombre) })), anotados: await permisos() }; }));
router.post('/revision/preparar', equipo, cupoSemana, responder(async () => Semana.pasoDe(PAR)));
router.post('/revision/pieza', equipo, responder(async req => Semana.armar(await Semana.cambiarPieza(req.body || {}, quien(req)), true)));
router.post('/revision/aprobar', equipo, responder(async req => Semana.armar(await Semana.aprobar(req.body || {}, quien(req)), true)));
router.post('/revision/permiso', equipo, responder(async req => {
  const b = req.body || {}, n = Number(b.n), enviado = String(b.enviado || ''), hoy = Semana.hoyCL(); if (!C.CORREOS.includes(n)) throw mal('Ese correo no existe.'); if (enviado && (!/^\d{4}-\d{2}-\d{2}$/.test(enviado) || Number.isNaN(Date.parse(enviado)) || enviado > hoy)) throw mal('Revisa la fecha de envío.'); const respuesta = String(b.respuesta || '').replace(/\s+/g, ' ').trim().slice(0, 300); if (respuesta && !enviado) throw mal('Anota primero la fecha de envío.');
  await require('../models/CefiroPermiso').updateOne({ _id: n }, { $set: { enviado, respuesta, quien: quien(req).nombre, actualizado: new Date() } }, { upsert: true }); return { anotados: await permisos() };
}));
module.exports = router;

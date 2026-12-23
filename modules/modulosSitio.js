/* Módulos del sitio y su interruptor. Esta es la única lista: la usan el servidor, el panel de control
   (pages/control.html) y cada página (assets/js/platform/modulos.js). Para sumar un módulo, agrega una línea aquí
   y marca sus partes de la portada con data-modulo="<id>".
   api: rutas que se cierran al pausarlo. Si dos calzan, vale la más larga. */
'use strict';
const MODULOS = [
  { id: 'academia', nombre: 'Academia', detalle: 'Lecturas, libros, cuentos y cursos propios.',
    paginas: ['archive-template', 'lector-libros', 'cuento', 'academy-intro'], api: ['/api/lectura', '/api/reyfilosofo/library', '/api/sophia/academy', '/api/sophia/analysis'] },
  { id: 'sophia', nombre: 'Sophia', detalle: 'Análisis de un argumento. Incluye la página Aletheia.', paginas: ['sophia', 'aletheia'], api: ['/api/sophia'] },
  { id: 'logos', nombre: 'Logos', detalle: 'Comparación de dos posiciones.', paginas: ['logos'], api: ['/api/logos'] },
  { id: 'clio', nombre: 'Clío', detalle: 'Investigaciones con fuentes públicas.', paginas: ['clio', 'clio-caso'], api: ['/api/clio'] },
  { id: 'principia', nombre: 'Principia Matemática', detalle: 'Lecciones de matemáticas.', paginas: ['principia'], api: [] },
  { id: 'parecido', nombre: '¿En qué se parece?', detalle: 'Comparación de dos cosas.', paginas: ['en-que-se-parece'], api: ['/api/parecido'] },
  { id: 'agora', nombre: 'Ágora', detalle: 'Conversaciones entre personas. En pausa, nadie puede conversar ni enviar reportes.', paginas: ['agora'], api: ['/api/agora'] },
  { id: 'tutor', nombre: 'Tutor', detalle: 'El botón redondo que conversa con IA en todas las páginas.', paginas: [], api: ['/api/reyfilosofo/process', '/api/reyfilosofo/message'] },
  // «Mi cuenta» vive en esta página: en pausa se cierra todo lo demás.
  { id: 'rey-filosofo', nombre: 'Rey Filósofo', detalle: 'Perfil, progreso y microtests. «Mi cuenta» sigue abierta.', paginas: ['rey-filosofo'], cuenta: true, api: ['/api/reyfilosofo/microtests'] }
];
const IDS = new Set(MODULOS.map(m => m.id));
const RUTAS = MODULOS.flatMap(m => m.api.map(r => ({ r, id: m.id }))).sort((a, b) => b.r.length - a.r.length);
const VIGENCIA_MS = 15000, ESPERA_MS = 2500;

// Express no distingue mayúsculas en las rutas: aquí tampoco.
function moduloDeRuta(ruta) {
  const p = String(ruta || '').toLowerCase();
  const m = RUTAS.find(x => p === x.r || p.startsWith(x.r + '/'));
  return m ? m.id : null;
}

let memoria = { pausados: new Set(), hasta: 0 }, leyendo = null;
async function leer() {
  const { connectMongoServerless } = require('../logodemocracy-api/src/config/mongooseServerless');
  await connectMongoServerless();
  const d = await require('../logodemocracy-api/src/models/SitioAjuste').findById('modulos').lean();
  return new Set(((d && d.pausados) || []).filter(id => IDS.has(id)));
}
// Si la base no responde, vale lo último que se supo: una falla no debe apagar el sitio completo.
async function pausados() {
  if (Date.now() < memoria.hasta) return memoria.pausados;
  if (!leyendo) {
    let reloj;
    leyendo = Promise.race([leer(), new Promise((_, no) => { reloj = setTimeout(() => no(new Error('tiempo agotado')), ESPERA_MS); })])
      .then(p => { memoria = { pausados: p, hasta: Date.now() + VIGENCIA_MS }; })
      .catch(() => { memoria.hasta = Date.now() + VIGENCIA_MS; })
      .finally(() => { clearTimeout(reloj); leyendo = null; });
  }
  await leyendo;
  return memoria.pausados;
}

async function esAdmin(req) {
  try {
    const { personaDelToken } = require('../logodemocracy-api/src/middlewares/auth');
    const u = await personaDelToken(req);
    return !!u && u.role === 'admin';
  } catch (e) { return false; }
}

// Cierra los servicios de un módulo en pausa. Las cuentas administradoras pasan, para poder revisarlo antes de abrirlo.
async function compuerta(req, res, next) {
  const id = moduloDeRuta(req.path);
  if (!id || !(await pausados()).has(id) || await esAdmin(req)) return next();
  res.set('Cache-Control', 'no-store');
  res.status(503).json({ codigo: 'modulo_en_pausa', modulo: id, error: 'Este módulo está en pausa. Vuelve más adelante.' });
}

async function estadoPublico(req, res) {
  const p = await pausados();
  res.set('Cache-Control', 'public, max-age=0, s-maxage=15');
  res.json({ modulos: MODULOS.map(m => ({ id: m.id, paginas: m.paginas, cuenta: !!m.cuenta, activo: !p.has(m.id) })) });
}

async function panel(req, res, next) {
  try {
    const Ajuste = require('../logodemocracy-api/src/models/SitioAjuste'), User = require('../logodemocracy-api/src/models/User');
    const [d, admins] = await Promise.all([Ajuste.findById('modulos').lean(), User.find({ role: 'admin' }).select('name email').lean()]);
    const p = new Set((d && d.pausados) || []);
    res.set('Cache-Control', 'no-store');
    res.json({
      modulos: MODULOS.map(({ id, nombre, detalle }) => ({ id, nombre, detalle, activo: !p.has(id) })),
      historial: ((d && d.historial) || []).slice(-15).reverse(),
      administradores: admins.map(a => ({ nombre: a.name, correo: a.email }))
    });
  } catch (e) { next(e); }
}

async function cambiar(req, res, next) {
  try {
    const { modulo, activo } = req.body || {};
    if (!IDS.has(modulo) || typeof activo !== 'boolean') return res.status(400).json({ error: 'El módulo no es válido.' });
    await require('../logodemocracy-api/src/models/SitioAjuste').updateOne({ _id: 'modulos' }, {
      [activo ? '$pull' : '$addToSet']: { pausados: modulo },
      $push: { historial: { $each: [{ modulo, activo, por: String(req.user.name || '').slice(0, 80), fecha: new Date() }], $slice: -50 } }
    }, { upsert: true });
    memoria.hasta = 0;
    await panel(req, res, next);
  } catch (e) { next(e); }
}
module.exports = { MODULOS, moduloDeRuta, pausados, compuerta, estadoPublico, panel, cambiar, _olvidar: () => { memoria = { pausados: new Set(), hasta: 0 }; } };

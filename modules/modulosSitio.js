/* Módulos del sitio y su interruptor. Esta es la única lista: la usan el servidor, el panel de control
   (pages/control.html) y cada página (assets/js/platform/modulos.js). Para sumar un módulo, agrega una línea aquí
   y marca sus partes de la portada con data-modulo="<id>".
   nueva: función recién publicada; nace apagada y solo la ven las cuentas administradoras hasta activarla.
   api: rutas que se cierran al pausarlo. Si dos calzan, vale la más larga. */
'use strict';
const MODULOS = [
  { id: 'academia', nombre: 'Academia', detalle: 'Lecturas, libros, cuentos y cursos propios.',
    paginas: ['archive-template', 'lector-libros', 'cuento', 'academy-intro'], api: ['/api/lectura', '/api/reyfilosofo/library', '/api/sophia/academy', '/api/sophia/analysis'] },
  { id: 'autores', nombre: 'Autores independientes', detalle: 'Cualquier persona con cuenta publica su libro gratis en la Biblioteca digital. Revisa una IA; lo dudoso y lo denunciado espera tu decisión en este panel. En pausa no se sube ni se lee ninguno. Gasta IA.', paginas: ['autores'], api: ['/api/autores'] },
  { id: 'sophia', nombre: 'Sophia', detalle: 'Análisis de un argumento. Incluye la página Aletheia.', paginas: ['sophia', 'aletheia'], api: ['/api/sophia'] },
  { id: 'logos', nombre: 'Logos', detalle: 'Comparación de dos posiciones.', paginas: ['logos'], api: ['/api/logos'] },
  { id: 'clio', nombre: 'Clío', detalle: 'Investigaciones con fuentes públicas.', paginas: ['clio', 'clio-caso'], api: ['/api/clio'] },
  { id: 'principia', nombre: 'Principia Matemática', detalle: 'Lecciones de matemáticas.', paginas: ['principia'], api: [] },
  { id: 'parecido', nombre: '¿En qué se parece?', detalle: 'Comparación de dos cosas.', paginas: ['en-que-se-parece'], api: ['/api/parecido'] },
  { id: 'agora', nombre: 'Ágora', detalle: 'Conversaciones entre personas. En pausa, nadie puede conversar ni enviar reportes.', paginas: ['agora'], api: ['/api/agora'] },
  { id: 'tutor', nombre: 'Tutor', detalle: 'El botón redondo que conversa con IA en todas las páginas.', paginas: [], api: ['/api/reyfilosofo/process', '/api/reyfilosofo/message'] },
  // «Mi cuenta» vive en esta página: en pausa se cierra todo lo demás.
  { id: 'rey-filosofo', nombre: 'Rey Filósofo', detalle: 'Perfil, progreso y microtests. «Mi cuenta» sigue abierta.', paginas: ['rey-filosofo'], cuenta: true, api: ['/api/reyfilosofo/microtests'] },
  { id: 'viaje', nombre: 'El rey sin reino', detalle: 'El juego con que el Rey Filósofo conoce a la persona: 25 problemas en 5 capítulos. Está solo en español. No usa IA.', paginas: ['viaje'], api: ['/api/reyfilosofo/aprendizaje/viaje'] },
  { id: 'clio-sanciones', nombre: 'Clío: sanciones ambientales', detalle: 'Busca sola en el registro de sanciones firmes. Apagada, Clío solo enlaza el sitio oficial.', paginas: [], api: ['/api/clio/sanciones', '/api/clio/periodista/registros'] },
  { id: 'clio-rapida', nueva: true, nombre: 'Clío: investigación rápida', detalle: 'Un periodista de IA sigue el hilo de una inquietud: busca en prensa, organismos públicos y estudios, y muestra cada dato con su fuente. Sin cuenta alcanza para una investigación. Gasta IA y créditos de prensa.', paginas: [], api: ['/api/clio/opiniones', '/api/clio/rapida', '/api/clio/periodista/buscar', '/api/clio/periodista/paso', '/api/clio/periodista/noticias', '/api/clio/periodista/datos', '/api/clio/periodista/ley'] },
  { id: 'clio-votaciones', nueva: true, nombre: 'Clío: votaciones del Senado', detalle: 'Trae desde la BCN las votaciones del Senado con el voto de cada persona y dice qué falta. No usa IA.', paginas: [], api: ['/api/clio/votaciones-senado'] },
  { id: 'clio-analisis', nueva: true, nombre: 'Clío: hipótesis, análisis y titulares', detalle: 'Se parte con una hipótesis; la IA propone cómo comprobarla, relaciona los hechos guardados y sugiere titulares. Todo cita sus hechos. Gasta IA.', paginas: [], api: ['/api/clio/ia'] },
  { id: 'clio-material', nueva: true, nombre: 'Clío: enlaces, documentos y mapa', detalle: 'Lee una página pública por su enlace, abre documentos sin subirlos, muestra un mapa de ideas y le cuenta al tutor lo que hay en pantalla. Solo el tutor gasta IA.', paginas: [], api: ['/api/clio/material'] },
  { id: 'clio-parecidas', nueva: true, nombre: 'Clío: investigaciones parecidas', detalle: 'Muestra investigaciones ya publicadas sobre la misma ley o el mismo tema. No permite contactar a sus autores.', paginas: [], api: ['/api/clio/parecidas'] },
  { id: 'clio-historia', nueva: true, nombre: 'Clío: historia animada', detalle: 'Un video vertical de 10 a 20 segundos con los mismos datos de la imagen. Se crea en el equipo de la persona, no se sube y no usa IA. Aparece junto a la imagen, así que necesita activa la investigación rápida.', paginas: [], api: [] },
  { id: 'clio-paises', nueva: true, nombre: 'Clío: países', detalle: 'La persona elige el país que investiga, con Chile por defecto, y filtra por país las investigaciones publicadas. Fuera de Chile no hay fuentes conectadas: Clío lo dice y enlaza sitios internacionales.', paginas: [], api: [] },
  { id: 'agora-revisar', nueva: true, nombre: 'Ágora: revisar antes de enviar', detalle: 'LOGOS señala partes del propio mensaje y propone otra forma de decirlo. La persona decide. Gasta IA.', paginas: [], api: ['/api/agora/revisar'] },
  { id: 'agora-grupos', nueva: true, nombre: 'Ágora: grupos', detalle: 'De 3 a 5 personas adultas conversan 40 minutos sobre el tema de la semana. LOGOS puede ordenar lo dicho. Gasta IA.', paginas: [], api: ['/api/agora/grupos'] },
  { id: 'encuentros', nueva: true, nombre: 'Encuentros: comunidad y autoridad', detalle: 'Demostración con un caso ficticio: una comunidad prepara sus puntos, conversa por turnos con una autoridad y recibe un acta. No guarda datos ni usa IA.', paginas: ['encuentros'], api: [] },
  { id: 'argos', nueva: true, nombre: 'Argos: asistencia y votos de la Cámara', detalle: 'Piloto con datos oficiales de cada integrante de la Cámara, sin nota ni comparaciones. No activar sin revisión legal.', paginas: ['argos'], api: ['/api/argos'] },
  { id: 'cefiro', nombre: 'Céfiro: ¿qué hay detrás de la guerra?', detalle: 'La persona explica qué conflicto quiere entender, o lo elige de una lista, y lo mira de una de tres maneras. Céfiro busca las piezas; ella las elige, las une y crea su mensaje de paz. Investigar no pasa por aprobación y nada se publica en la plataforma. La IA responde en el idioma de cada persona; los textos de la página todavía están en español. Gasta IA y búsquedas del mismo cupo de Clío.', paginas: ['cefiro'], api: ['/api/cefiro'] },
  { id: 'talento', nueva: true, nombre: 'Talento: pensar mejor con IA', detalle: 'Demostración con un caso ficticio: la persona lleva mensajes entre dos IA, comprueba el resultado y resuelve otro caso sin ayuda. No guarda datos ni usa IA.', paginas: ['talento'], api: [] },
  { id: 'municipal', nueva: true, nombre: 'Municipal: vecinos y municipio', detalle: 'Los vecinos cuentan problemas y hacen preguntas. El municipio responde, pero no puede borrarlas. Usa una comuna ficticia. No usa IA.', paginas: ['municipal'], api: ['/api/municipal'] },
  { id: 'apoya', nueva: true, nombre: 'Apoya LogoDemocracy', detalle: 'Página para personas y empresas que quieran apoyar. No recibe pagos ni guarda datos. Antes de activarla: aprobar la regla de independencia y hablar con el contador.', paginas: ['apoya'], api: [] },
  { id: 'sophia-auditor', nueva: true, nombre: 'Sophia: segunda lectura', detalle: 'Un modelo de IA distinto revisa las mismas señales y se comparan ambas lecturas. No cambia el conteo. Gasta IA.', paginas: [], api: ['/api/sophia/auditor'] },
  { id: 'correo-confirmado', nueva: true, nombre: 'Confirmación de correo', detalle: 'Envía un enlace al registrarse y exige el correo confirmado para los permisos del equipo. Antes de activarla, comprueba que el correo llegue.', paginas: [], api: ['/auth/resend-verification'] },
  { id: 'rf-crecimiento', nueva: true, nombre: 'Rey Filósofo: logros y segunda vuelta', detalle: 'Logros por conversar, «Antes y ahora» y microtests nuevos según lo que cada persona hace.', paginas: [], api: ['/api/reyfilosofo/aprendizaje/crecimiento'] }
];
const IDS = new Set(MODULOS.map(m => m.id));
const RUTAS = MODULOS.flatMap(m => m.api.map(r => ({ r, id: m.id }))).sort((a, b) => b.r.length - a.r.length);
// Al arrancar todavía no se sabe qué está activo y conectar con la base puede tardar varios segundos: se espera más,
// se reintenta pronto y esa respuesta no se guarda. Después basta una espera corta, porque ya hay un estado conocido.
const VIGENCIA_MS = 15000, ESPERA_MS = 2500, ESPERA_INICIAL_MS = 8000, REINTENTO_MS = 2000;

// Express no distingue mayúsculas en las rutas: aquí tampoco.
function moduloDeRuta(ruta) {
  const p = String(ruta || '').toLowerCase();
  const m = RUTAS.find(x => p === x.r || p.startsWith(x.r + '/'));
  return m ? m.id : null;
}

const NUEVAS = MODULOS.filter(m => m.nueva).map(m => m.id);
const alInicio = () => ({ pausados: new Set(NUEVAS), hasta: 0, conocido: false });
// Lo de siempre está activo salvo que se pause; lo nuevo está apagado salvo que se active.
const apagados = d => new Set(MODULOS.filter(m => (m.nueva ? !((d && d.activados) || []).includes(m.id) : ((d && d.pausados) || []).includes(m.id))).map(m => m.id));
let memoria = alInicio(), leyendo = null;
async function leer() {
  const { connectMongoServerless } = require('../logodemocracy-api/src/config/mongooseServerless');
  await connectMongoServerless();
  return apagados(await require('../logodemocracy-api/src/models/SitioAjuste').findById('modulos').lean());
}
// Si la base no responde, vale lo último que se supo: una falla no debe apagar el sitio completo.
async function pausados() {
  if (Date.now() < memoria.hasta) return memoria.pausados;
  if (!leyendo) {
    let reloj; const espera = memoria.conocido ? ESPERA_MS : ESPERA_INICIAL_MS;
    // La lectura anota su resultado aunque llegue después de la espera.
    const lectura = leer().then(p => { memoria = { pausados: p, hasta: Date.now() + VIGENCIA_MS, conocido: true }; });
    leyendo = Promise.race([lectura, new Promise((_, no) => { reloj = setTimeout(() => no(new Error('tiempo agotado')), espera); })])
      .catch(() => { memoria.hasta = Date.now() + (memoria.conocido ? VIGENCIA_MS : REINTENTO_MS); })
      .finally(() => { clearTimeout(reloj); leyendo = null; });
  }
  await leyendo;
  return memoria.pausados;
}

const activa = async id => !(await pausados()).has(id);
// Sin esperar, con lo último leído. Si nunca se pudo leer, responde lo más estricto: que sí rige.
const rige = id => !memoria.conocido || !memoria.pausados.has(id);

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
  // Sin haber leído el panel no se afirma nada: la página sigue con lo último que supo.
  if (!memoria.conocido) { res.set('Cache-Control', 'no-store'); return res.status(503).json({ error: 'Todavía no se pudo leer el estado de los módulos.' }); }
  res.set('Cache-Control', 'public, max-age=0, s-maxage=15');
  res.json({ modulos: MODULOS.map(m => ({ id: m.id, paginas: m.paginas, cuenta: !!m.cuenta, activo: !p.has(m.id) })) });
}

async function panel(req, res, next) {
  try {
    const Ajuste = require('../logodemocracy-api/src/models/SitioAjuste'), User = require('../logodemocracy-api/src/models/User');
    const [d, admins] = await Promise.all([Ajuste.findById('modulos').lean(), User.find({ role: 'admin' }).select('name email').lean()]);
    const p = apagados(d);
    res.set('Cache-Control', 'no-store');
    res.json({
      modulos: MODULOS.map(({ id, nombre, detalle, nueva, paginas }) => ({ id, nombre, detalle, nueva: !!nueva, pagina: nueva ? paginas[0] : undefined, activo: !p.has(id) })),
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
      $addToSet: { [activo ? 'activados' : 'pausados']: modulo },
      $pull: { [activo ? 'pausados' : 'activados']: modulo },
      $push: { historial: { $each: [{ modulo, activo, por: String(req.user.name || '').slice(0, 80), fecha: new Date() }], $slice: -50 } }
    }, { upsert: true });
    memoria.hasta = 0;
    await panel(req, res, next);
  } catch (e) { next(e); }
}
module.exports = { MODULOS, moduloDeRuta, pausados, activa, rige, compuerta, estadoPublico, panel, cambiar, _olvidar: () => { memoria = alInicio(); } };

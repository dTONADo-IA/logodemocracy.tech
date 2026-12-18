// Ágora · participación democrática y construcción colectiva.
// Montada en app.js como /api/agora. Cada acción se autoriza aquí, en el servidor:
// la interfaz solo refleja lo que estas reglas permiten.
'use strict';
const express = require('express');
const router = express.Router();
const { requireAuth, optionalAuth } = require('../middlewares/auth');
const { mongooseServerless } = require('../config/mongooseServerless');
const { limitar } = require('../services/agora/limites');
const espacios = require('../controllers/agora/espaciosController');
const asuntos = require('../controllers/agora/asuntosController');
const propuestas = require('../controllers/agora/propuestasController');
const votaciones = require('../controllers/agora/votacionesController');
const seguimiento = require('../controllers/agora/seguimientoController');
const moderacion = require('../controllers/agora/moderacionController');

const leer = [mongooseServerless, optionalAuth];
const yo = [mongooseServerless, requireAuth];
const con = accion => [mongooseServerless, requireAuth, limitar(accion)];

router.get('/estado', (req, res) => res.json({ modulo: 'agora', version: '1.0.0-piloto', ia: !!process.env.GROQ_API_KEY }));

/* espacios y membresías */
router.get('/espacios', leer, espacios.listar);
router.post('/espacios', con('admin'), espacios.crear);
router.get('/espacios/:id', leer, espacios.ver);
router.put('/espacios/:id', con('admin'), espacios.editar);
router.post('/espacios/:id/unirse', con('unirse'), espacios.unirse);
router.post('/espacios/:id/salir', yo, espacios.salir);
router.post('/espacios/:id/roles', con('admin'), espacios.asignarRol);
router.post('/espacios/:id/suspender', con('admin'), espacios.suspender);
router.get('/espacios/:id/auditoria', leer, espacios.auditoria);
router.get('/auditoria/verificar', leer, espacios.verificarCadena);

/* organizaciones y credenciales institucionales */
router.get('/organizaciones', leer, espacios.listarOrganizaciones);
router.post('/organizaciones', con('admin'), espacios.crearOrganizacion);
router.get('/organizaciones/:id/credenciales', yo, espacios.listarCredenciales);
router.post('/organizaciones/:id/credenciales', con('admin'), espacios.otorgarCredencial);
router.post('/credenciales/:id/revocar', con('admin'), espacios.revocarCredencial);

/* asuntos, conversación, debate y síntesis */
router.get('/espacios/:id/asuntos', leer, asuntos.listar);
router.post('/espacios/:id/asuntos', con('asunto'), asuntos.crear);
router.get('/yo/asuntos', yo, asuntos.misAsuntos);
router.get('/asuntos/:asuntoId', leer, asuntos.ver);
router.put('/asuntos/:asuntoId', con('asunto'), asuntos.editar);
router.post('/asuntos/:asuntoId/etapa', con('admin'), asuntos.cambiarEtapa);
router.post('/asuntos/:asuntoId/seguir', yo, asuntos.seguir);
router.delete('/asuntos/:asuntoId/seguir', yo, asuntos.dejarDeSeguir);
router.get('/asuntos/:asuntoId/intervenciones', leer, asuntos.listarIntervenciones);
router.post('/asuntos/:asuntoId/intervenciones', con('intervencion'), asuntos.intervenir);
router.put('/intervenciones/:intervencionId', con('intervencion'), asuntos.editarIntervencion);
router.get('/asuntos/:asuntoId/sintesis', leer, asuntos.listarSintesis);
router.post('/asuntos/:asuntoId/sintesis', con('admin'), asuntos.crearSintesis);
router.post('/asuntos/:asuntoId/sintesis/borrador-ia', con('ia'), asuntos.borradorIA);
router.post('/sintesis/:sintesisId/publicar', con('admin'), asuntos.publicarSintesis);
router.post('/sintesis/:sintesisId/correcciones', con('intervencion'), asuntos.corregirSintesis);

/* propuestas */
router.get('/asuntos/:asuntoId/propuestas', leer, propuestas.listar);
router.post('/asuntos/:asuntoId/propuestas', con('propuesta'), propuestas.crear);
router.get('/propuestas/:propuestaId', leer, propuestas.ver);
router.get('/propuestas/:propuestaId/versiones/:numero', leer, propuestas.verVersion);
router.put('/propuestas/:propuestaId', con('version'), propuestas.editar);
router.post('/propuestas/:propuestaId/coautores', con('version'), propuestas.agregarCoautor);
router.post('/propuestas/:propuestaId/estado', con('version'), propuestas.cambiarEstado);
router.post('/propuestas/:propuestaId/apoyo', con('apoyo'), propuestas.apoyar);
router.delete('/propuestas/:propuestaId/apoyo', con('apoyo'), propuestas.quitarApoyo);

/* votaciones */
router.get('/espacios/:id/votaciones', leer, votaciones.listarEspacio);
router.post('/espacios/:id/votaciones', con('admin'), votaciones.crear);
router.get('/asuntos/:asuntoId/votaciones', leer, votaciones.listarAsunto);
router.get('/votaciones/:votacionId', leer, votaciones.ver);
router.post('/votaciones/:votacionId/votar', con('voto'), votaciones.votar);
router.post('/votaciones/:votacionId/verificar', leer, votaciones.verificarRecibo);
router.get('/votaciones/:votacionId/papeletas', leer, votaciones.papeletas);
router.post('/votaciones/:votacionId/anular', con('admin'), votaciones.anular);

/* seguimiento */
router.get('/asuntos/:asuntoId/compromisos', leer, seguimiento.listar);
router.post('/asuntos/:asuntoId/compromisos', con('propuesta'), seguimiento.crear);
router.post('/compromisos/:compromisoId/actualizaciones', con('intervencion'), seguimiento.actualizar);

/* moderación */
router.post('/reportes', con('reporte'), moderacion.reportar);
router.get('/espacios/:id/reportes', yo, moderacion.pendientes);
router.post('/reportes/:reporteId/decision', con('admin'), moderacion.decidir);
router.post('/apelaciones', con('reporte'), moderacion.apelar);
router.post('/reportes/:reporteId/apelacion', con('admin'), moderacion.resolverApelacion);

router.use((req, res) => res.status(404).json({ error: 'Ruta de Ágora no encontrada.' }));

module.exports = router;

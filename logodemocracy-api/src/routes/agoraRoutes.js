// Ágora — conversaciones uno a uno entre personas filtradas por sus valores.
// Montado en /api/agora. Todo pasa por autenticación salvo el estado y el calendario.
'use strict';
const express = require('express');
const { requireAuth } = require('../middlewares/auth');
const { limitar } = require('../services/agora/limites');
const P = require('../controllers/agora/perfilController');
const T = require('../controllers/agora/temasController');
const E = require('../controllers/agora/encuentrosController');
const C = require('../controllers/agora/conversacionController');
const G = require('../controllers/agora/gruposController');
const M = require('../controllers/agora/moderacionController');
const K = require('../controllers/agora/colegiosController');

const r = express.Router();

r.get('/estado', P.estado);
r.get('/encuentros/:id/ics', E.ics);

r.use(requireAuth);
r.get('/yo', P.yo);
r.get('/resumen', P.resumen);
r.post('/verificacion/adulto', limitar('verificacion'), P.declararAdulto);
r.post('/verificacion/codigo', limitar('codigo'), P.usarCodigo);
r.post('/verificacion/prueba', limitar('verificacion'), P.verificacionPrueba);
r.get('/valores/cuestionario', P.cuestionario);
r.post('/valores', limitar('perfil'), P.guardarValores);
r.post('/postura/reconstruir', limitar('ia'), P.reconstruir);

r.get('/temas', T.ver);
r.post('/temas/:id/votar', limitar('voto'), T.votar);

r.get('/encuentro', E.verEncuentro);
r.post('/encuentro/inscripcion', limitar('perfil'), E.inscribir);
r.delete('/encuentro/inscripcion', E.desinscribir);
r.get('/mesas', E.mesas);
r.post('/espera', limitar('espera'), E.entrar);
r.patch('/espera', E.ajustar);
r.get('/espera', E.consultar);
r.delete('/espera', E.salir);

r.get('/conversaciones/actual', C.actual);
r.get('/conversaciones/:id', C.ver);
r.post('/conversaciones/:id/acuerdos', C.aceptar);
r.post('/conversaciones/:id/mensajes', limitar('mensaje'), C.enviar);
r.post('/conversaciones/:id/confirmar', limitar('mensaje'), C.confirmar);
r.post('/conversaciones/:id/ayuda', limitar('ia'), C.ayuda);
// Función nueva con su propio interruptor (agora-revisar): por eso el id va al final de la ruta.
r.post('/revisar/:id', limitar('ia'), C.revisar);
r.post('/conversaciones/:id/terminar', C.terminar);
r.post('/conversaciones/:id/reportar', limitar('reporte'), C.reportar);
r.post('/conversaciones/:id/cierre', C.cerrar);
r.post('/conversaciones/:id/fidelidad', C.fidelidad);

// Grupos de personas adultas: función nueva con su propio interruptor (agora-grupos).
r.post('/grupos/entrar', limitar('espera'), G.entrar);
r.get('/grupos/actual', G.actual);
r.get('/grupos/:id', G.ver);
r.post('/grupos/:id/mensajes', limitar('mensaje'), G.enviar);
r.post('/grupos/:id/confirmar', limitar('mensaje'), G.confirmar);
r.post('/grupos/:id/mapa', limitar('ia'), G.mapa);
r.post('/grupos/:id/salir', G.salir);
r.post('/grupos/:id/reportar', limitar('reporte'), G.reportar);
r.post('/grupos/:id/cierre', limitar('mensaje'), G.cerrar);

r.get('/colegios/mio', K.mio);
r.post('/colegios', limitar('perfil'), K.solicitar);
r.post('/colegios/codigos', limitar('admin'), K.crearCodigo);
r.delete('/colegios/codigos/:codigoId', K.desactivarCodigo);

r.get('/equipo/alertas', M.alertas);
r.get('/equipo/conversaciones/:id', M.conversacion);
r.post('/equipo/alertas/:id', limitar('admin'), M.resolver);
r.get('/equipo/temas', T.listarEquipo);
r.post('/equipo/temas', limitar('admin'), T.proponer);
r.get('/equipo/colegios', K.listarEquipo);
r.post('/equipo/colegios/:id', limitar('admin'), K.resolver);

module.exports = r;

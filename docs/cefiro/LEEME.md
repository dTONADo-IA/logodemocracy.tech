# Céfiro, versión 2: qué trae la guerra

**Objetivo:** que quienes buscan la paz tengan una herramienta para crear contenido de paz, a partir de las causas de la guerra, con datos y fuentes. Sirve para cualquier país. Nace apagado: las cuentas administradoras lo ven en `/pages/cefiro.html`.

- **Recorrido:** países (hasta 4, o el mundo), una de ocho causas, lo encontrado, piezas, cuatro preguntas, idea, mirada final, imagen y texto para compartir.
- **Sin aprobación:** investigar es libre. Nada se publica dentro de la plataforma; esa parte no existe todavía.
- **Cada causa tiene su contrario:** lo que trae la guerra y lo que la ha frenado. Se dice «pudo influir», nunca «esta es la causa».
- **Motor:** usa `periodista.buscar`, `topeBusquedas` y `iaClio.pedirJSON` de Clío, sin modificarlos. Las listas están en `logodemocracy-api/src/services/cefiro/config.js`.
- **Gasto:** de 5 a 7 búsquedas por investigación, con tope de 12. Lo encontrado se guarda 7 días en `ClioCache` (clave `cefiro2:`), sin datos de quien preguntó. Límites: 2 al día sin cuenta, 5 con cuenta y 50 nuevas cada 30 días (`CEFIRO_DIA_INVITADO`, `CEFIRO_DIA_CUENTA`, `CEFIRO_INVESTIGACIONES_MES`).
- **Cifras sin clave:** muertes en combate (UCDP, vía Banco Mundial), pronóstico (VIEWS), gasto militar (SIPRI, vía Banco Mundial) y recursos naturales (Banco Mundial).
- **Cuidado:** Venezuela, Rusia, China y Cuba no se investigan desde adentro. Ninguna base pendiente de permiso se consulta.
- **Privacidad:** la idea queda en el navegador (`ld-cefiro`) y viaja solo al pedir la mirada final.
- **Pruebas:** `node --test tests/auditoria/cefiro.test.js`.

Falta: bases históricas (disputas entre Estados, crisis, tratados), prensa local de más países, publicar en la plataforma, conexión con Rey Filósofo y otros idiomas.

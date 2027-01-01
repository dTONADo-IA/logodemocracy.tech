# Céfiro, bloque 1: la puerta «Una señal»

Nace apagado. Las cuentas administradoras lo ven en `/pages/cefiro.html`.

- **Motor:** usa `periodista.buscar` y `iaClio.pedirJSON` de Clío, sin modificarlos. Las listas de países, señales y fuentes están en `logodemocracy-api/src/services/cefiro/config.js`.
- **Tablero semanal:** `vercel.json` llama cuatro veces al día a `/api/cefiro/semana`. Cada señal se lee una vez por semana, con un tope de 45 búsquedas (`CEFIRO_BUSQUEDAS_SEMANA`). Se prepara aunque el módulo esté apagado.
- **Aprobación:** hacen falta dos cuentas administradoras distintas. Un cambio reinicia las aprobaciones. Lo publicado se muestra 30 días y se corrige con explicación visible.
- **Reglas:** «merece atención» exige dos fuentes independientes. Cada noticia cuenta en una sola señal. Un pronóstico lleva autor, fecha y qué mide. Ninguna base pendiente de permiso se consulta.
- **Privacidad:** la idea de la persona queda en su navegador (`ld-cefiro`). Viaja solo al pedir la mirada final y no se guarda.
- **Pruebas:** `node --test tests/auditoria/cefiro.test.js`.

Falta: las 12 bases listas para conectar, las demás puertas, la voz y su contador, la conexión con Rey Filósofo y los otros idiomas.

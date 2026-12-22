# LogoDemocracy: contexto del proyecto

Última actualización: 22 de diciembre de 2026.
El repositorio es público: aquí no van claves, datos personales ni detalles explotables de seguridad.

## Qué es

Plataforma en español (Chile), con interfaz en otros 12 idiomas, para examinar cómo se razona y se delibera. No dicta la verdad ni pone notas: muestra qué revisar y deja la decisión a la persona.

| Módulo | Qué hace |
|---|---|
| **Sophia** | Examina cómo está construido un argumento |
| **Logos** | Trabaja la estructura de un desacuerdo |
| **Rey Filósofo** | Tutor, lecturas, microtests y Principia (matemáticas) |
| **Clío** | Investiga cómo nacen, cambian y se aplican las leyes |
| **Ágora** | Conversación uno a uno entre personas con valores distintos o parecidos |
| **Academia** | Documentos analizados con Sophia |
| **Aletheia, En qué se parece, Lector** | Páginas complementarias |

## Cómo está organizado

- `app.js`: servidor Express, desplegado en Vercel (límite de 60 s por solicitud).
- `modules/`: Sophia, Logos, Academia y verificación de hechos.
- `logodemocracy-api/`: API de Rey Filósofo, Clío, Ágora y Parecido.
- `assets/` y `pages/`: código fuente de la interfaz, sin framework.
- `public/`: **copia que se publica**. Todo cambio en `assets/` o `pages/` debe copiarse a `public/`.
- `assets/i18n/<idioma>/`: interfaz en 12 idiomas además del español. El texto en español es la clave, incluidas sus etiquetas HTML internas: si cambias un texto, cambia su clave en los 12. `ready.json` dice cuáles muestra el selector.
- Documentos de la Academia: los 77 están en inglés y portugués (`pages/academy/content-i18n/<idioma>/`), a partir de `tools/i18n/state/docs-<idioma>.json`. En los otros 10 idiomas se ven en español, con un aviso. Si cambias un documento, su traducción no se actualiza sola.
- Contenido largo (ejemplos completos de Sophia y Logos, Aletheia y las lecciones de Principia): está en inglés y portugués; en los otros 10 idiomas se ve en español. Sus claves están en `tools/i18n/contenido-largo.json`, y la prueba de idiomas no las exige en los idiomas que aún no lo tienen. Principia traduce desde su propio código con `T()`/`tx()`, y sus claves están en `tools/i18n/fuentes/principia.json`.
- `documentos/` (reuniones, auditorías y reportes) está excluida de Git. Los respaldos y los instaladores de un solo uso se movieron fuera del repositorio el 21 de diciembre de 2026.
- `assets/js/platform/ui/Espera.js` y `assets/css/espera.css`: espera y errores comunes (`LDEspera`). Toda espera nueva usa este componente. No muestra un avance inventado: solo qué se hace, el tiempo transcurrido y lo que tardó antes en ese equipo. Sus textos están en `common.json`.
- `assets/js/platform/insignias.js` (`LDInsignias`): logros de todos los módulos. `avance(id)` devuelve lo registrado y la meta. La vista «Mi progreso» de Rey Filósofo no usa puntos, rachas ni comparaciones.
- `data-i18n-partes`: en un contenedor que mezcla rótulos y datos (expediente de Clío), el traductor traduce cada pieza y deja en español los datos oficiales. Los textos fijos del servidor de Clío necesitan su clave en `clio.json`.
- Ágora, edad: `logodemocracy-api/src/services/agora/edad.js`. El mes y año de nacimiento se piden, pero no se guardan. `verif.adultoDesde` y `verif.mayorDesde` no se deben borrar. Todo texto que una persona pueda mostrar a otra pasa por `cuidado.revisar` o `filtrar`.
- `modules/idiomaIA.js`: hace que la IA responda en el idioma elegido. Lo que se guarda para todas las personas se genera en español (`enEspanol`).
- Datos en MongoDB; IA de Gemini y Groq.

## Sophia

**Objetivo:** abrir la caja negra. Debe poder saberse desde dónde se analiza un razonamiento, integrando un diccionario de átomos (definiciones operacionales), un motor determinista y la extracción de hechos.

**Recorrido:**
1. `assets/js/sophiaEngineV4.js`: clasifica el texto, lo divide, detecta átomos y cuenta.
2. `modules/semanticReview.js`: la IA revisa cada señal.
3. `claimExtractor.js`, `claimNormalizer.js`, `evidencePipeline.js`: extraen y verifican hechos.
4. `modules/sophiaGeminiReview.js`: lectura final.
5. `modules/sophiaEvaluationPipeline.js`: coordina todo.
6. `assets/js/sophia-recorrido.js`: pantalla de resultados.

**Regla de diseño:** la IA nunca cambia el conteo del motor. Las dos lecturas se muestran por separado.

### Hecho en la rama `mejora/sophia-trazabilidad`

- Cada señal conserva palabra activadora, posición exacta, definición y peso (`id_senal`).
- El informe incluye `senales_descartadas` con su motivo y `atomos_no_evaluados`.
- La IA revisora recibe la definición del átomo; la lectura final recibe esa revisión.
- La pantalla muestra la palabra activadora y si la IA cree que es un falso positivo.
- El conteo no cambió: resultado idéntico al motor anterior en 379 textos.
- Correcciones de la auditoría A (`VERSION` 4.1; la caché `sophia_document_cache` también exige la versión del motor, así que hay que volver a correr la auditoría de la Academia): una pregunta conserva su signo al segmentarse; una propuesta exige un dato o causa sobre su mismo tema, y las propuestas negadas no cuentan; el normalizador ya no une «4 5»; la lectura final lee `estado_verificacion`. Cambian 69 de 379 textos (`tests/auditoria/sophia-correcciones.test.js`).

### Límites que siguen vigentes

- El motor busca palabras, no significado. No detecta contradicciones reales.
- Solo reconoce español: en otro idioma da casi cero señales. La pantalla lo advierte.
- Busca dentro de otras palabras: «es» se activa en «Nuestro».
- Algunas buenas prácticas, como citar una fuente, suman puntos de atención.
- Los textos informativos no tienen ninguna regla, y los normativos solo una.
- Los hechos no se conectan con las conclusiones que dependen de ellos.
- El código no implementa los estados del estándar (`assets/js/sophia/02-instrumento/ATOM_RESOLUTION.md`).

### Próximos pasos propuestos

1. Buscar palabras completas y separar virtudes de riesgos.
2. Implementar los estados: satisfecho, parcial, no satisfecho y no evaluable.
3. Crear un mapa del argumento: afirmación, razones, hechos y átomos.
4. Comparar los resultados con textos evaluados por especialistas.

## Pendientes de la auditoría (sin corregir, salvo lo que se indica)

- **Ágora:** la protección de adolescentes está en producción desde el 22 de diciembre de 2026. El aviso por correo al equipo (`services/agora/avisos.js`) también está en producción, pero necesita sus variables en Vercel: usa Brevo y los destinatarios de `AGORA_AVISOS_CORREO` (si falta, `AGORA_MODERADORES`), y nunca incluye mensajes ni datos de personas. Falta decidir la supervisión humana en su horario y la revisión legal.
- **Seguridad:** completar las medidas de la auditoría interna y actualizar dependencias.
- **IA:** el presupuesto diario (`AI_DAILY_LIMIT_USD`) cubre todos los módulos. Clío, Ágora y Parecido pasan por `modules/presupuestoIA.js`; el resto, por `vertexClient.js`. Groq se cuenta a costo 0 por su cuota gratuita (si se paga: `AI_GROQ_INPUT_USD_PER_1M` y `AI_GROQ_OUTPUT_USD_PER_1M`). La revisión de cuidado de Ágora registra su gasto, pero nunca se bloquea. El cupo diario por persona de Sophia, Logos y el tutor está en `middlewares/cupoIA.js`: por cuenta, o por conexión sin cuenta; se ajusta con `SOPHIA_IA_DIA_CUENTA`, `SOPHIA_IA_DIA_INVITADO` y sus equivalentes `LOGOS_` y `TUTOR_`. Falta un cupo para la creación de bibliotecas. Al llegar al límite, Sophia entrega un informe parcial.
- **Aletheia:** ya no entrega un veredicto fijo. Muestra preguntas de revisión y lleva el texto a Sophia; todavía no analiza textos por su cuenta.
- **Rey Filósofo:** el tutor recibe el texto de los documentos públicos de la Academia (`services/rf/documentText.js`). El de la biblioteca personal no se envía a la IA. El lector de libros todavía no le entrega el texto.
- **Clío:** revisar qué se puede publicar como hecho. En producción la BCN suele no responder (tiempo de espera o 429): se reintenta, se usa la última copia guardada con su fecha y se ofrece volver a pedirla; falta una solución de fondo.
  - `services/clio/lobby.js` consulta InfoLobby (`datosinfolobby.cplt.cl/sparql`; su índice distingue tildes). Se muestra lo que dice el registro: una audiencia es una coincidencia, no una prueba.
  - `prensa.js` toma la fecha del enlace o de los metadatos del medio. Solo abre medios de `MEDIOS_CL`, también al redirigir.
  - Una investigación `cerrada` es de solo lectura, no se publica y se puede reabrir. «Crear contenido» arma borradores en español sin IA.
- **Orden:** la raíz ya está limpia, pero no hay integración continua.

## Pruebas

- `npm test`: Sophia, Logos, límites, presupuesto y menú.
- `npm run test:rf`, `npm run test:clio`, `npm run test:agora`.
- `tests/sitio/menu-pc.test.js` compara cada página con la lista de `scripts/sincronizar_menu_pc.py`: si cambia un texto del menú, cambia también esa lista.
- Las pruebas no deben llamar a la IA real, a la base de datos ni a producción.

## Cuidados al trabajar

- Responder en español de Chile, de forma concisa y directa.
- No hacer commit, push ni despliegue sin que Rig lo pida.
- No usar `git add .`: en macOS, `ReyFilosofoChat.js`, `assets/css/Modules.css` y `public/assets/css/Modules.css` aparecen modificados por un choque de mayúsculas. No son cambios reales.
- Al cambiar un script o estilo, subir su `?v=` en la página.
- `scripts/sincronizar_menu_pc.py` reescribe páginas incluso con `--help`.
- Subir `VERSION` en el motor invalida la caché de Academia y vuelve a gastar IA.
- `.claude/agents/` contiene 11 agentes especializados del proyecto.

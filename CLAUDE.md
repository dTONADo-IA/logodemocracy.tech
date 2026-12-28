# LogoDemocracy: contexto del proyecto

Última actualización: 28 de diciembre de 2026.
El repositorio es público: aquí no van claves, datos personales ni detalles explotables de seguridad.

## Qué es

Plataforma en español (Chile), con interfaz en otros 12 idiomas, para examinar cómo se razona y se delibera. No dicta la verdad ni pone notas: muestra qué revisar y deja la decisión a la persona.

| Módulo | Qué hace |
|---|---|
| **Sophia** | Examina cómo está construido un argumento |
| **Logos** | Trabaja la estructura de un desacuerdo |
| **Rey Filósofo** | Tutor, lecturas, microtests y Principia (matemáticas) |
| **Clío** | Investiga un tema desde una pregunta o la historia de una ley, con fuentes públicas |
| **Ágora** | Conversación uno a uno entre personas con valores distintos o parecidos |
| **Academia** | Documentos analizados con Sophia |
| **Aletheia, En qué se parece, Lector** | Páginas complementarias |
| **Encuentros** (apagado) | Una comunidad conversa con una autoridad a través de quien la representa |
| **Municipal** (apagado) | Vecinos que cuentan problemas y un municipio que responde |
| **Argos** (apagado) | Muestra la asistencia y los votos de cada integrante de la Cámara, sin nota |
| **Talento** (apagado) | Una persona resuelve un caso de trabajo con el algoritmo del cartero |

## Estado al 28 de diciembre de 2026

Está publicado en `www.logodemocracy.tech` todo lo unido a `main` hasta el pull request 48:

| Pull request | Qué trajo |
|---|---|
| 3 | Esperas y errores comunes, idiomas, Sophia 4.1, «Mi progreso», Ágora con protección de adolescentes |
| 4 | Avisos de Ágora por correo, documento completo para el tutor, Aletheia sin veredicto fijo |
| 5 | Presupuesto diario de IA en todos los módulos |
| 6 | Cupo diario de IA por persona en Sophia, Logos y el tutor |
| 7 | Clío: cruce con lobby, fechas de prensa, cerrar investigación y crear contenido |
| 8 | Archivo de contexto |
| 9 | Clío: consulta única a la BCN y copia de respaldo; cupo de cursos, tutor en el lector, mejor versión en Logos y pruebas automáticas |
| 10 | Sophia y Logos: reintentos y tiempos de la IA |
| 11 | Respaldo con Groq cuando Gemini falla |
| 12 | Clío: texto inicial y final; Logos en 12 idiomas; auditoría de la Academia por tandas; librerías al día; opciones de IA apagadas |
| 13 | Clío: campo más grande para la pregunta y búsqueda más limpia |
| 14 | Portada nueva: cada herramienta desde una necesidad y cinco minutos de lectura |
| 15 | Clío investiga desde una pregunta, sin partir de una ley; sus fechas y números según el idioma |
| 16 | Clío: leyes y lobby ordenados por cuánto coinciden con el tema |
| 17 | Clío: búsqueda dentro de lo que se discutió en el Congreso |
| 18 | Medidas de seguridad en cuentas, entradas y cabeceras |
| 19 | Panel de control para activar o pausar módulos |
| 20 | Funciones nuevas que nacen apagadas: sanciones ambientales en Clío y confirmación de correo |
| 21 | Rey Filósofo: logros por conversar y segunda vuelta de microtests (apagado) |
| 22 | Perfil de Rey Filósofo completo en los 12 idiomas |
| 23 | Los cinco microtests iniciales en los 12 idiomas |
| 24 | Clío: investigaciones parecidas ya publicadas (apagado) |
| 25 | Ágora: revisar el propio mensaje antes de enviarlo (apagado) |
| 26 | Sophia 4.2 con palabras completas; gasto y proveedores de IA en el panel de control |
| 27 | Clío: buscar en las discusiones del Congreso desde el buscador de leyes |
| 28 | Cloudflare como proveedor de IA de respaldo, sin efecto hasta cargar su clave |
| 29 | Sophia: segunda lectura con otro modelo de IA (apagado) |
| 30 | Ágora en grupos de 3 a 5 personas adultas (apagado) |
| 31 | Encuentros entre una comunidad y una autoridad: demostración con un caso ficticio (apagado) |
| 32 | Municipal: vecinos y panel del municipio, con una comuna ficticia (apagado) |
| 33 | Talento: pensar mejor con IA, demostración con un caso ficticio (apagado) |
| 34 | Academia: los 77 documentos en francés, alemán e italiano |
| 35 | Academia: documento de Clío al día, erratas y ruta sobre el título |
| 36 | Rediseño «Nueve puertas» en todo el sitio, resultado de Sophia en los 12 idiomas y página «Apoya» (apagada) |
| 37 | Clío: investigación rápida y votaciones del Senado (apagadas); Argos, asistencia y votos de la Cámara (apagado) |
| 38 | Tres fallas de la prueba real: distritos en Argos, rol en el panel y discusiones en la investigación rápida |
| 39 y 40 | Clío: piloto automático de tres clics, con resultado para compartir (apagado) |
| 41 | Logos en 4 etapas: primero se confirman las posiciones y después se analiza |
| 42 | Clío, piloto automático: leyes recientes que nombran el tema y votaciones sin probar a ciegas (apagado) |
| 43 | Módulos: al arrancar el servidor, lo activo ya no aparece apagado |
| 44 | Clío: preguntas, panorama y cuaderno más cortos; guardar a la vista y requisitos que dicen qué falta |
| 45 | Clío: hipótesis, análisis de lo reunido y titulares (apagado) |
| 46 a 48 | Clío, análisis: correcciones tras probarlo con IA real (apagado) |

**Comprobado en producción:** la consulta única a la BCN, el cruce con lobby, las fechas de prensa, la lectura de la página real del Senado, ¿En qué se parece? con IA real (Groq, 4 s) y Clío con una cuenta: guardar una pista, cerrar, reabrir y crear contenido. También Clío desde una pregunta: la IA propuso seis preguntas en 5 s, prensa, leyes y lobby respondieron en menos de 3 s, y la investigación quedó guardada.
**Falla encontrada con IA real:** Logos respondió error 500 las dos veces. Sophia no respondió en 65 s la primera vez, y la segunda entregó un informe parcial en 48 s. Con la corrección publicada (pull request 10), Sophia entregó el informe completo en 19 s. Logos siguió fallando: primero por Gemini saturado y después por cuota agotada. Con el respaldo de Groq publicado (pull request 11), Logos entregó la comparación completa en 11 s, atendida por `openai/gpt-oss-120b`.
**Sin comprobar con servicios reales:** el tutor, los correos de alerta y una conversación completa en Ágora. Tampoco las funciones apagadas: se han probado con IA y base simuladas, y falta recorrerlas con una cuenta `admin` real. El asistente de Clío ya se probó: respondió en menos de 10 s con una propuesta de herramientas.

## Cómo está organizado

- `app.js`: servidor Express, desplegado en Vercel (límite de 60 s por solicitud).
- `modules/`: Sophia, Logos, Academia y verificación de hechos.
- `logodemocracy-api/`: API de Rey Filósofo, Clío, Ágora, Municipal y Parecido.
- `assets/` y `pages/`: código fuente de la interfaz, sin framework.
- `index.html`: portada. Sus textos están en `assets/i18n/<idioma>/index.json`. No debe prometer lo que un módulo todavía no hace (por ejemplo, grupos en Ágora).
- `public/`: **copia que se publica**. Todo cambio en `assets/` o `pages/` debe copiarse a `public/`.
- `assets/i18n/<idioma>/`: interfaz en 12 idiomas además del español. El texto en español es la clave, incluidas sus etiquetas HTML internas: si cambias un texto, cambia su clave en los 12. `ready.json` dice cuáles muestra el selector.
- Documentos de la Academia: los 77 están en inglés, portugués, francés, alemán e italiano (`pages/academy/content-i18n/<idioma>/`), a partir de `tools/i18n/state/docs-<idioma>.json`. En los otros 7 idiomas se ven en español, con un aviso. Si cambias un documento, su traducción no se actualiza sola. En `pages/archive-template.html`, el enlace y el título de la ruta van separados (`tests/sitio/academia-ruta.test.js`): juntos, el traductor los reemplaza y la ruta queda fija.
- Contenido largo (ejemplos completos de Sophia y Logos, Aletheia y las lecciones de Principia): está en inglés y portugués; en los otros 10 idiomas se ve en español. Sus claves están en `tools/i18n/contenido-largo.json`, y la prueba de idiomas no las exige en los idiomas que aún no lo tienen. Principia traduce desde su propio código con `T()`/`tx()`, y sus claves están en `tools/i18n/fuentes/principia.json`.
- `documentos/` (reuniones, auditorías y reportes) está excluida de Git. Los respaldos y los instaladores de un solo uso se movieron fuera del repositorio el 21 de diciembre de 2026.
- `assets/js/platform/ui/Espera.js` y `assets/css/espera.css`: espera y errores comunes (`LDEspera`). Toda espera nueva usa este componente. No muestra un avance inventado: solo qué se hace, el tiempo transcurrido y lo que tardó antes en ese equipo. Sus textos están en `common.json`.
- `assets/js/platform/insignias.js` (`LDInsignias`): logros de todos los módulos. `avance(id)` devuelve lo registrado y la meta. La vista «Mi progreso» de Rey Filósofo no usa puntos, rachas ni comparaciones.
- `i18n.js`, dentro de las frases con datos: traduce también cada dato que tenga clave, une las listas con la conjunción del idioma y escribe las fechas `dd-mm-aaaa` con el mes en palabras.
- `data-i18n-partes`: en un contenedor que mezcla rótulos y datos (expediente de Clío), el traductor traduce cada pieza y deja en español los datos oficiales. Los textos fijos del servidor de Clío necesitan su clave en `clio.json`.
- Ágora, edad: `logodemocracy-api/src/services/agora/edad.js`. El mes y año de nacimiento se piden, pero no se guardan. `verif.adultoDesde` y `verif.mayorDesde` no se deben borrar. Todo texto que una persona pueda mostrar a otra pasa por `cuidado.revisar` o `filtrar`.
- **Ágora, revisar antes de enviar** (`agora-revisar`, apagada; `revisar` en `services/agora/logosIA.js`, ruta `/api/agora/revisar/:id`): LOGOS marca partes del propio mensaje (`persona`, `grupo`, `intencion`, `dato`) y propone otra forma de decirlo. Es voluntaria, muestra el original junto a la propuesta y no se guarda. `comprobarRevision` descarta citas que la persona no escribió y propuestas con cifras nuevas. Criticar con dureza una idea no se marca. Antes de la IA pasa por `cuidado.revisar`: entre adolescentes, y siempre ante autolesión, rige lo mismo que al enviar (alerta incluida); entre adultos solo se explica el motivo. Gasta IA (límite `ia` de Ágora). Solo se ha probado con IA simulada.
- **Ágora en grupos** (`agora-grupos`, apagada; `controllers/agora/gruposController.js`, reglas de turno en `services/agora/turnosGrupo.js`, pantalla en `assets/js/agora-grupos.js`, rutas `/api/agora/grupos`): de 3 a 5 personas adultas, 40 minutos, sobre el tema de la semana. Nunca para adolescentes. Primero cada persona da su mirada; después, para hablar hay que elegir un mensaje ajeno y contar qué se entendió, sin hablar dos veces seguidas (a los 90 segundos de silencio se puede seguir). Usa los mismos filtros, alertas y panel de cuidado que las conversaciones de a dos: a la segunda falta grave sale quien la comete, y un reporte grave o dos reportes sacan a la persona señalada. Quienes ya coincidieron no vuelven a hacerlo. LOGOS ordena lo dicho hasta dos veces por grupo, sin decir quién tiene razón. No usa procesos de fondo: los cambios por tiempo se aplican al consultar. La portada no debe prometer grupos mientras esté apagada. Solo se ha probado con IA y base simuladas.
- **Encuentros** (`encuentros`, apagada; `pages/encuentros.html`, reglas en `assets/js/encuentros-reglas.js`, pantalla y caso ficticio en `assets/js/encuentros.js`): una comunidad de 50 personas o más prepara sus puntos, quien la representa conversa por turnos con una autoridad y las dos partes reciben la misma acta. Es una demostración en una sola pantalla: no usa servidor, IA ni cuentas, y no guarda nada. Quien paga no puede tocar lo que plantea la comunidad (`PERMISOS`), y hay acuerdo solo si ambas partes marcan lo mismo. El mínimo, el quórum y los 40 minutos son propuestas. Está solo en español. Antes de usarla con personas reales faltan cuentas, comprobar el mandato, los filtros de cuidado de Ágora y la revisión legal.
- **Talento** (`talento`, apagada; `pages/talento.html`, reglas en `assets/js/talento-reglas.js`, pantalla en `assets/js/talento.js`): separa lo que mejora la herramienta de lo que mejora la persona. Primero responde sin IA; después lleva un mensaje entre dos IA, dice qué espera que objeten, comprueba la cuenta, la explica con sus palabras (`copia` rechaza siete palabras seguidas de la IA) y resuelve otro caso sin ayuda. Al final compara sus dos respuestas, sin puntaje. Es una demostración: las respuestas de las IA están escritas a mano y dependen de los datos que la persona lleva; no usa servidor, IA ni cuentas, y no guarda nada. Está solo en español. Regla para empresas (`paraEmpresa`): solo conteos de grupos de 10 o más, nunca textos, nombres ni notas. No debe usarse para evaluar, contratar ni despedir.
- **Argos** (`argos`, apagada; `pages/argos.html`, `assets/js/argos.js`, `services/argos/camara.js`, rutas `/api/argos/personas` y `/api/argos/ficha/:id`): piloto con la asistencia a la Sala y las últimas 20 votaciones de cada integrante de la Cámara, desde `opendata.camara.cl`. Sin nota, porcentajes, orden ni comparaciones entre personas. El registro trae el motivo de cada ausencia, incluidas licencias médicas: no se lee, no se guarda y no se muestra; solo se cuenta si hay una justificación registrada. Cuenta solo las sesiones en que la persona figura, porque hay reemplazos. Dice qué falta: Senado, comisiones, distrito y proyectos. Las comunas que trae el registro son de los distritos antiguos (el 13 figura como Valparaíso): no se usan, y se busca por nombre, partido o número de distrito. No hay copia de estos datos en el repositorio: se consultan y se guardan en `ClioCache`. `DESDE` es el inicio del período. Está solo en español. Tope por conexión: `ARGOS_IP_HORA` (60). **No activar sin revisión legal.**
- **Municipal** (`municipal`, apagada; `controllers/municipalController.js`, reglas en `services/municipal/reglas.js`, rutas `/api/municipal`, pantalla en `assets/js/municipal.js`): los vecinos cuentan problemas y preguntan, en versión rápida o paso a paso; el municipio lee, avisa que revisa y responde. La autoridad no tiene ninguna ruta para ocultar, editar ni borrar, y el servidor nunca le entrega la cuenta, el canal de cada caso ni un nombre no autorizado. Solo quien contó el problema dice si quedó resuelto. El equipo de LogoDemocracy (rol `admin`) puede retirar contenido ilegal: el número y el motivo quedan a la vista. Hay una sola comuna, ficticia y fija en `COMUNA`; quienes responden por ella van en `MuniComuna.autoridades`, y las cuentas `admin` también entran al panel para mostrarlo. Los aportes sí se guardan. No usa IA y está solo en español. Faltan la votación (un voto por persona sin revelar identidad), las opiniones sobre propuestas, la edad mínima, varias comunas y la revisión legal.
- **Módulos y panel de control:** `modules/modulosSitio.js` es la única lista de módulos (páginas y rutas de cada uno). Las cuentas con rol `admin` los pausan en `pages/control.html`; el estado se guarda en `SitioAjuste` y tarda hasta un minuto en verse. `compuerta` cierra las rutas con 503 `modulo_en_pausa` y deja pasar a administración; `assets/js/platform/modulos.js` esconde sus entradas y muestra el aviso. Si la base no responde, vale lo último que se supo; al arrancar, sin haber leído nada, `/api/modulos` responde 503 y la página sigue con lo que ya sabía. «Mi cuenta» nunca se cierra. Al sumar un módulo: una línea en la lista, `data-modulo` en la portada y el script en sus páginas. El rol `admin` se asigna solo en la base de datos; al abrir el panel, el navegador lo pone al día (`anotarRol`).
- **Funciones nuevas:** se publican apagadas. Si la función tiene página propia (`paginas`), el panel de control muestra «Abrir» a su lado. Van en la misma lista con `nueva: true` y su ruta en `api`: solo las ven las cuentas `admin` hasta activarlas en el panel (`SitioAjuste.activados`), y si la base no responde siguen apagadas. En la página se consulta con `LDModulos.listo` y `LDModulos.activo('id')`; en el servidor, con `activa(id)`. Hoy son `clio-sanciones` (apagada, Clío enlaza el sitio oficial), `clio-votaciones` (activa), `clio-rapida`, `clio-analisis`, `clio-parecidas`, `agora-revisar`, `agora-grupos`, `encuentros`, `argos`, `talento`, `municipal`, `sophia-auditor`, `correo-confirmado` (no activar sin comprobar antes que Brevo envía) `apoya` y `rf-crecimiento` (Rey Filósofo).
- **Diseño «Nueve puertas»** (aprobado por Rig y publicado el 26 de diciembre de 2026): los colores, letras y radios salen de `assets/css/themes.css`, que tiene un color fijo por herramienta y cinco temas. `<body data-banda="sophia">` pinta la franja del título (`modulos-v2.css`). Sin tarjetas, mayúsculas ni emojis como íconos. Están listas todas las páginas, salvo `academy-intro.html`, una pantalla de arranque antigua que ningún enlace abre. Sophia y Logos comparten `vistas.css`; cada uno tiene su recorrido. Los cambios de Rey Filósofo están en `rf-puertas.css`, porque la Academia también usa `rey-filosofo-v2.css`. `control.css` es la base del panel, Encuentros, Talento y Municipal; `cuenta.css`, de las páginas de contraseña y correo. Principia no usa la clase `md-main` en su contenido: sus reglas de botones taparían los ejercicios. Los colores de su gramática (`--pm-*`) son contenido, no decoración. Al cambiar el marcado, no alterar el HTML interno de los textos: es la clave de su traducción.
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

**Segunda lectura** (`sophia-auditor`, apagada; `modules/auditorSophia.js`, ruta `/api/sophia/auditor`): a pedido, un modelo de otra familia juzga las mismas señales (hasta 12) sin conocer la primera lectura, y la pantalla muestra dónde coinciden. El servidor recalcula las señales con el motor; del navegador solo toma el texto y los modelos ya usados. `evitar` en `proveedores.js` compara familias de modelo, no empresas: Groq, Cerebras y Cloudflare pueden servir el mismo `gpt-oss`. Usa el cupo de Sophia. Solo se ha probado con IA simulada.

### Trazabilidad y correcciones

- Desde la versión 4.2 busca palabras completas (`donde` en el motor): admite plurales y verbos en plural («datos», «generan»), pero «general» ya no cuenta como «genera». En los 87 textos medidos, las señales bajaron de 572 a 372.
- Cada señal conserva palabra activadora, posición exacta, definición y peso (`id_senal`).
- El informe incluye `senales_descartadas` con su motivo y `atomos_no_evaluados`.
- La IA revisora recibe la definición del átomo; la lectura final recibe esa revisión.
- La pantalla muestra la palabra activadora y si la IA cree que es un falso positivo.
- La trazabilidad por sí sola no cambió el conteo; las correcciones siguientes sí.
- Correcciones de la auditoría A (`VERSION` 4.1; la caché `sophia_document_cache` también exige la versión del motor, así que hay que volver a correr la auditoría de la Academia): una pregunta conserva su signo al segmentarse; una propuesta exige un dato o causa sobre su mismo tema, y las propuestas negadas no cuentan; el normalizador ya no une «4 5»; la lectura final lee `estado_verificacion`. Cambian 69 de 379 textos (`tests/auditoria/sophia-correcciones.test.js`).

### Límites que siguen vigentes

- El motor busca palabras, no significado. No detecta contradicciones reales.
- Solo reconoce español: en otro idioma da casi cero señales. La pantalla lo advierte.
- Algunas buenas prácticas, como citar una fuente, suman puntos de atención.
- Los textos informativos no tienen ninguna regla, y los normativos solo una.
- Los hechos no se conectan con las conclusiones que dependen de ellos.
- El código no implementa los estados del estándar (`assets/js/sophia/02-instrumento/ATOM_RESOLUTION.md`).

### Próximos pasos propuestos

1. Separar virtudes de riesgos.
2. Implementar los estados: satisfecho, parcial, no satisfecho y no evaluable.
3. Crear un mapa del argumento: afirmación, razones, hechos y átomos.
4. Comparar los resultados con textos evaluados por especialistas.

## Clío

**Regla de diseño:** cada dato lleva su fuente, y lo que no se sabe también se muestra. Las capas son hecho, patrón, hipótesis, zona oscura y pregunta. La IA no agrega hechos.

- `services/clio/fuentesVivas.js` arma el expediente con la Cámara, la BCN y la copia del Senado.
- **Senado:** exige una persona. Se abre su página, se copia completa y se pega en Clío.
- **BCN** (`bcn.js`): su `robots.txt` pide 10 segundos entre consultas; si llegan seguidas, las demora unos 9 segundos o responde 429. Por eso todo se pide en una sola consulta. Si no responde, se usa la copia más reciente, con su fecha a la vista: la de la base de datos o la incluida en `data/bcn-copia.json` (10 proyectos). Se actualiza con `node scripts/clio/copiar-bcn.js`, sin boletines para renovar los ya copiados o con boletines para agregar. Comprobado en producción el 22 de diciembre de 2026: responde en unos 4 segundos.
- **Lobby** (`lobby.js`): consulta InfoLobby (`datosinfolobby.cplt.cl/sparql`), cuyo índice distingue tildes. Muestra lo que dice el registro: una audiencia es una coincidencia, no una prueba. Con varios temas trae hasta 400 audiencias y muestra las 40 que más coinciden: los temas poco frecuentes pesan más (`ordenar`). Tope por conexión: `CLIO_LOBBY_IP_HORA`.
- **Prensa** (`prensa.js`): toma la fecha del enlace o de los metadatos del medio. Solo abre medios de `MEDIOS_CL`, también al redirigir. Cada búsqueda nueva gasta créditos de Tavily.
- **Texto inicial y final** (`textos.js`, ruta `/api/clio/textos/:boletin`): compara, sin IA, el texto con que ingresó el proyecto y el último que aprobó el Congreso, párrafo contra párrafo. Lee los documentos abiertos de la BCN (`datos.bcn.cl/recurso/cl/documento/<id>.xml`), que vienen en dos formatos; algunos responden 500 y entonces se usa el otro documento de la misma fecha. Dice qué cambió, no por qué ni quién lo propuso. Renumerar no cuenta como cambio. Usa la copia incluida en `data/textos-copia.json` mientras los documentos sean los mismos; se actualiza con `node scripts/clio/copiar-textos.js`. Tope por conexión: `CLIO_TEXTOS_IP_HORA` (30). LeyChile rechaza las consultas automáticas: solo se enlaza.
- **Pregunta inicial** (`buscador.js`): `CHARLA` quita de la pregunta, no del índice, palabras que no dicen el tema («inquieta», «pasando»). Los campos `ca-libre` crecen con el texto; Enter envía. El buscador de leyes está en `#buscar`. Revisa título y materias, no el texto del proyecto; entre coincidencias parciales, primero van las que tienen más palabras escritas por la persona, y `en_ninguno` dice cuáles no aparecen en ningún proyecto.
- **Lo que se discutió** (`discusiones.js`, ruta `/api/clio/discusiones`): busca dentro de las secciones de documentos y sesiones que la BCN une a cada proyecto, a pedido y con una sola consulta (el tema más preciso). Tarda entre 4 y 15 segundos y se guarda 30 días. El índice de la BCN distingue tildes. Una mención no significa que el proyecto trate de eso. Tope por conexión: `CLIO_DISCUSION_IP_HORA` (20). También está en `#buscar`, que envía solo las palabras del tema, como se escribieron (`palabrasTema`).
- **Sanciones ambientales** (`sanciones.js`, ruta `/api/clio/sanciones`): busca en `data/sanciones.json`, una copia con fecha del Registro Público de Sanciones (SNIFA), sin consultar su sitio. Se actualiza con `node scripts/clio/copiar-sanciones.js` (lee solo las fichas nuevas y renueva el estado de pago; con pausas, la copia completa tarda unos 35 minutos). Solo incluye sanciones firmes: ni procedimientos en curso ni cargos absueltos. `sancionesLector.js` quita los nombres de personas naturales antes de guardar, porque el repositorio es público; ante la duda, trata al titular como persona. El registro repite filas: se juntan por ficha. Tope por conexión: `CLIO_SANCIONES_IP_HORA` (120).
- **Investigar desde una pregunta** (`services/clio/guia.js`, `assets/js/clio-tema.js`, `#tema/…`): es la entrada principal de Clío. Una investigación sin `boletin` lleva `guia` (inquietud, palabras para buscar y preguntas con sus fuentes) y cada hecho se une a una pregunta con `pregunta_id`. La IA solo propone preguntas y fuentes de una lista fija; el servidor descarta las que traen cifras, imputan conductas o nombran a alguien que la persona no nombró. Sin IA, sin cuenta o sin cupo se usan las preguntas de siempre (`BASE`). En alemán no rige el filtro de nombres, porque todo sustantivo lleva mayúscula: ahí depende de la instrucción a la IA. Las instituciones conservan su nombre oficial en español en todos los idiomas. Para agregar una fuente: una línea en `FUENTES` y su `para` traducido en `clio.json`. Prensa, leyes, lobby y sanciones ambientales se consultan solas; las demás fuentes se abren a mano y la persona anota lo que encontró. Usa el cupo diario del asistente (`CLIO_LIMITE_IA`). Para enviarla a revisión pide 3 hechos con enlace en vez de 3 pistas.
- **Piloto automático** (`clio-rapida`, apagada; `assets/js/clio-rapida.js`, `#rapida/…`): tres clics: abrir, elegir un tema de `TEMAS` (u otro) y armar el resultado. Consulta prensa, leyes, lobby y discusiones y, con `clio-votaciones` activa, las votaciones del Senado de la ley con la votación más reciente. Las leyes las elige `buscarFrases` (`buscador.js`, con el parámetro `frases`): su título nombra una frase tal cual, sin sinónimos, y van de la más nueva a la más antigua; `data/votados.json` dice cuáles tienen votaciones y se actualiza con `node scripts/clio/copiar-votados.js`. `proponer` marca esas leyes y las noticias que nombran el tema en el título (`calza`); nunca marca lobby ni discusiones. Sobre listas de espera no hay leyes que nombren el tema. El resultado se arma sin IA con `redactar` (publicación breve, hilo o guion) y se copia, comparte o descarga como imagen: lleva sus fuentes y dice que no pasó por revisión. Abrir un enlace o recargar no busca. No publica ni guarda sola; cada búsqueda de prensa gasta créditos. En las discusiones, las palabras sueltas se buscan juntas (`temaDisc`): una sola palabra común agota el tiempo de la BCN. «Aparece en 2 fuentes» solo compara boletines: no significa comprobado. Tres preguntas de opinión van a `ClioOpinion` (`/api/clio/opiniones`) sin cuenta, conexión ni tema; las lee el equipo de revisión en `#opiniones`. Solo se ha probado con datos simulados.
- **Cuaderno y preguntas** (historias de la reunión del 28 de diciembre de 2026, en `documentos/Propuestas/`): lo guardado sale de los resultados y queda plegado bajo su pregunta; en el cuaderno las hipótesis van primero y cada nota se pliega (`S.notaAb`), pero `data-n` conserva su lugar en la lista guardada. `rigor.js` dice cuántas letras faltan en cada requisito. `.ca-barra` deja libre la derecha para el botón del tutor, también en árabe. Clío no se salta verificaciones humanas ni usa Clave Única.
- **Hipótesis, análisis y titulares** (`clio-analisis`, apagada; `services/clio/analisis.js`, `assets/js/clio-ia.js`, rutas `/api/clio/ia/…`): la persona puede partir con una hipótesis, que queda a la vista en las tres pestañas, y marcar cada hecho a favor o en contra (`postura`). La IA propone cómo comprobarla y también cómo descartarla, relaciona los hechos guardados (mínimo 3) y propone cinco titulares, que no conocen la hipótesis. `sinInventos` descarta lo que trae cifras o nombres que no están en los hechos citados o imputa conductas; una segunda llamada (`revisarRelaciones`) comprueba que cada relación salga de sus hechos y hable del mismo asunto, porque la IA real unió una audiencia sobre el mar con el río Mapocho; los titulares pasan por una revisión parecida (`revisarTitulares`) y pueden ser menos de cinco; si no queda nada con respaldo, responde error y no descuenta cupo (`CLIO_LIMITE_IA`). El análisis se guarda en `analisis`, solo lo ve su autor, y `huella` dice si el cuaderno cambió después. Activa, «Enviar a revisión» pasa a llamarse «Pedir la publicación»: la revisión humana no cambia. Toda llamada a la IA de Clío, salvo el asistente, pasa por `iaClio.js`, que usa `gpt-oss-120b`, después `gpt-oss-20b` y al final Gemini. Groq retiró `llama-3.3-70b-versatile` el 16 de agosto de 2026; `asistente.js` todavía lo tiene como segundo modelo. Solo se ha probado con IA simulada.
- **Votaciones del Senado** (`clio-votaciones`, activa desde el 28 de diciembre de 2026; `votaciones.js`, ruta `/api/clio/votaciones-senado/:boletin`): trae a pedido, desde la BCN, las votaciones del Senado con el voto de cada persona. Medido el 27 de diciembre de 2026: 5.323 votaciones entre 2004 y el 2 de septiembre de 2025; ninguna de 2026. No están todas, y la pantalla lo dice siempre (`COBERTURA`; al volver a medir, actualizarla). A veces la BCN omite un nombre o el sentido de un voto: se cuenta en `sin_atribuir` y no se atribuye a nadie. No entran en los cálculos del expediente ni se mezclan con las que copió una persona. Las de la Cámara siguen viniendo de la Cámara. Tope por conexión: `CLIO_VOTACIONES_IP_HORA` (30).
- **Investigaciones parecidas** (`clio-parecidas`, apagada; `services/clio/parecidas.js`, ruta `/api/clio/parecidas/:id`): a quien investiga le muestra hasta 5 ya publicadas sobre la misma ley o el mismo tema, sin IA. Parte de la investigación guardada, con sesión, y nunca mira borradores ajenos ni permite contacto. Dice qué tienen en común y marca los sinónimos: «contaminación (basura)». Si el tema tiene varias palabras, una sola en común no basta. Compara en español; en otros idiomas solo reconoce palabras iguales o la misma ley. El caso del agua está fijo en `CASO`, porque no vive en la base de datos.
- **Fechas y números en Clío:** en pantalla van según el idioma (`fecha`); lo que se guarda o se redacta va en español (`fechaEs`).
- **Estados de una investigación:** borrador, en revisión, publicada, devuelta y cerrada. Una cerrada es de solo lectura, no se publica y se puede reabrir.
- **Crear contenido para redes:** arma borradores en español, sin IA, con fuentes e hipótesis señaladas (`redactar` en `assets/js/clio-app.js`).

## Pendientes

- **Ágora:** la protección de adolescentes está en producción desde el 22 de diciembre de 2026. El aviso por correo al equipo (`services/agora/avisos.js`) también está en producción, pero necesita sus variables en Vercel: usa Brevo y los destinatarios de `AGORA_AVISOS_CORREO` (si falta, `AGORA_MODERADORES`), y nunca incluye mensajes ni datos de personas. Falta decidir la supervisión humana en su horario y la revisión legal.
- **Seguridad:** toda entrada pasa por `middlewares/entradaSegura.js`; la sesión de invitado se lee siempre con `sesionInvitado` y sus consultas llevan `userId: null`. Las cuentas son solo las de `/auth`; el rol se lee de la base de datos (`authenticate` en `app.js`). Cambiar la contraseña cierra las sesiones anteriores. Las cabeceras están en `app.js` y `vercel.json` y deben coincidir (`tests/auditoria/seguridad.test.js`). El texto escrito por la IA se muestra con `limpiarHtml` (`archive.js`). Las librerías de CDN llevan versión fija y huella. Confirmar el correo (`/auth/resend-verification`, `/auth/verify-email`, `pages/confirmar-correo.html`) no se exige para usar el sitio, pero sí para los permisos que se dan por correo (`utils/correoConfirmado.js`); el enlace pide la sesión de la misma cuenta. Usa Brevo. Falta: una política de contenido completa para los scripts y una revisión externa. Las librerías se actualizaron el 22 de diciembre de 2026: de 15 avisos quedan 2 moderados, solo en `nodemon` (desarrollo). `mongodb` pasó de la versión 6 a la 7.9, la misma que usa `mongoose`. En producción ya se comprobó que lee y que guarda. Ahora se necesita Node 20.19 o superior.
- **IA:** el presupuesto diario cubre todos los módulos. El límite se cambia en el panel de control (`ai_ajustes`, tope `AI_DAILY_LIMIT_MAX_USD`, 50); sin ajuste rige `AI_DAILY_LIMIT_USD`. El panel (`modules/panelIA.js`, `/api/admin/ia`) muestra el gasto por día y por módulo, y qué proveedores tienen clave, sin mostrarlas; «Probar los proveedores» hace una consulta mínima a cada uno. Clío, Ágora y Parecido pasan por `modules/presupuestoIA.js`; el resto, por `vertexClient.js`. Groq se cuenta a costo 0 por su cuota gratuita (si se paga: `AI_GROQ_INPUT_USD_PER_1M` y `AI_GROQ_OUTPUT_USD_PER_1M`). La revisión de cuidado de Ágora registra su gasto, pero nunca se bloquea. El cupo diario por persona de Sophia, Logos y el tutor está en `middlewares/cupoIA.js`: por cuenta, o por conexión sin cuenta; se ajusta con `SOPHIA_IA_DIA_CUENTA`, `SOPHIA_IA_DIA_INVITADO` y sus equivalentes `LOGOS_` y `TUTOR_`. Crear cursos en Mi Biblioteca tiene su propio cupo por cuenta: `CURSOS_IA_DIA_CUENTA` (5) y `CURSOS_DOC_IA_DIA_CUENTA` (40). Al llegar al límite, Sophia entrega un informe parcial.
- **Tiempos de la IA** (`vertexClient.js`): Vercel corta a los 60 s. `timeoutMs` es el tiempo total de una llamada con sus reintentos; si Gemini falla atiende Groq (con `GROQ_API_KEY`) y después los otros modelos de Gemini; el límite diario no se salta. Tras una falla, Gemini descansa 60 s. `metadata.modelos_ia` dice qué modelo respondió (`modules/modelosIA.js`). Cerebras, Mistral y Cloudflare también pueden atender si se configuran `CEREBRAS_API_KEY`, `MISTRAL_API_KEY` o, para Cloudflare, `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID` (modelo fijo, `CLOUDFLARE_MODEL`; sin probar con el servicio real): al hacerlo, los textos de las personas, incluidos los de Ágora, pueden llegar a esos proveedores, y su gasto se cuenta con la tarifa de Gemini. La verificación con búsqueda usa solo Gemini. Gemini usa razonamiento bajo (`GEMINI_THINKING_LEVEL`). Sophia y Logos reparten el tiempo entre sus etapas. El motivo general de una falla (`cuota`, `tiempo`, `saturada`, `modelo`, `clave`) sale en `completitud.motivos_ia` de Sophia y en `motivo` de Logos.
- **Aletheia:** ya no entrega un veredicto fijo. Muestra preguntas de revisión y lleva el texto a Sophia; todavía no analiza textos por su cuenta.
- **Rey Filósofo, logros y segunda vuelta** (`rf-crecimiento`, apagada; `services/rf/crecimiento.js`, `assets/js/rf-crecimiento.js`): reglas deterministas, sin IA, puntos ni rachas. Suma logros por conversar con el tutor (`CONVERSACION` en `services/rf/insignias.js`; su catálogo está en `platform/insignias.js`), «Antes y ahora» en «Mi progreso» y tres preguntas nuevas de microtest solo cuando hay una razón: la persona cuestionó esa parte de su perfil, su práctica no coincide o sumó 12 interacciones. Los identificadores `repaso_*` no cuentan como los cinco microtests iniciales.
- **Rey Filósofo, perfil en 12 idiomas:** el servidor redacta el perfil y el expediente en español, con datos adentro (`hypothesisEngine.js`, `mathHypothesis.js`, `comparisonHypothesis.js`, `readingHypothesis.js`, `describe` en `evidenceRecorder.js`). La pantalla separa cada frase (`frases` en `rey-filosofo-hipotesis.js`) y el traductor la reconoce con claves como «El {0} leíste «{1}».» en `rey-filosofo.json`; las más específicas van primero. Si cambias una frase del servidor, cambia su clave en los 12: `tests/auditoria/perfil-idiomas.test.js` genera todas y falla si alguna queda en español. Los cinco microtests iniciales también están en los 12: la clave es el texto de `MICROTESTS` y `tests/auditoria/microtests-idiomas.test.js` falla si falta uno. Se guarda la letra de la respuesta, no su texto. En «Reconstrucción de función 1», la opción que nombra la señal debe citarla igual que la pregunta.
- **Rey Filósofo:** el tutor recibe el texto de los documentos públicos de la Academia (`services/rf/documentText.js`). El de la biblioteca personal no se envía a la IA. El lector de libros le entrega la parte que se está leyendo (`window.LDLector` en `lector-libros.js`), con un tope de 14.000 caracteres.
- **Plan aprobado el 26 de diciembre de 2026:** terminar y publicar el rediseño; sumar a Clío las votaciones de la BCN (hecho y activo: `clio-votaciones`); investigación rápida mínima, apagada, donde la persona elige qué guardar; y Argos (hecho el 27 de diciembre, apagado).
- **Clío:** revisión legal de qué se puede publicar como hecho; decidir si las personas que investigan algo parecido podrán contactarse (hoy solo ven lo publicado); traer sin pasos manuales los datos abiertos del Estado (`datos.gob.cl` pide en su `robots.txt` no usar su API con programas automáticos); probar el paso del Senado en un teléfono real.
- **Academia:** los análisis de Sophia no se ven hasta volver a correr su auditoría con el motor 4.2, que gasta IA. Se corre con `POST /api/admin/audit-all` (solo administradores), que analiza un documento por llamada y dice cuántos quedan (`modules/auditoriaAcademia.js`). Son 78. Un informe incompleto no se guarda y sigue pendiente.
- **Encuentros y Municipal:** decidir el primer cliente, cómo se comprueba que alguien representa a su comunidad y cómo se vota una sola vez sin revelar la identidad. Revisión legal: si un encuentro con una autoridad cuenta como audiencia de lobby, datos de opinión política y edad mínima. Regla de independencia: quien paga no puede retirar, ocultar, retrasar ni modificar lo que plantea la ciudadanía.
- **Vercel:** el proyecto está desde el 28 de diciembre de 2026 en la cuenta de Rig (equipo «Rig») y se publica solo al unir a `main`. Falta `BREVO_API_KEY`: sin ella no salen los correos.
- **Dominio:** `logodemocracy.tech`, sin `www`, no respondió en las pruebas del 22 de diciembre de 2026; con `www` funciona. Falta probarlo desde otra red.
- **Apoya** (`apoya`, apagada; `pages/apoya.html`): auspicio para empresas y donación de personas. No recibe pagos ni guarda datos. No activarla sin aprobar la regla de independencia y hablar con el contador.
- **Idiomas:** el resultado de Sophia (`sophia-recorrido.js`) está en los 12: sus textos están en `tools/i18n/fuentes/sophia-recorrido.json`, lo que escriben la persona y la IA va con `data-no-i18n`, y `tests/sitio/sophia-textos.test.js` falla si falta uno. El resultado de Logos (`assets/js/logos-recorrido.js`) está en los 12 idiomas. Sus textos están en `tools/i18n/fuentes/logos-recorrido.json`, y lo que escribe la IA va dentro de `ia()`, que lo deja fuera del traductor. Faltan los documentos de la Academia en 7 idiomas, el contenido largo en 10, y la revisión de personas nativas en todos.
- **Orden:** la raíz ya está limpia. `.github/workflows/pruebas.yml` corre las pruebas en cada pull request, sin claves ni instalación.
- **Logos en 4 etapas** (28 de diciembre de 2026; `modules/logosRutas.js`, `modules/logosFirma.js`, `assets/js/logos-recorrido.js`): `/api/logos/reconstruir` → la persona confirma o corrige cada posición → `/api/logos/analizar`. El servidor exige las dos confirmaciones y comprueba con una firma (24 horas, a partir de `JWT_SECRET` o `LOGOS_FIRMA_SECRET`) que las reconstrucciones sean las que entregó; no guarda textos. Corregir rehace solo ese lado y borra el análisis. Todo el recorrido descuenta un uso del cupo; los topes son 3 correcciones por posición (`LOGOS_CORRECCIONES`) y 2 reintentos del análisis (`LOGOS_REINTENTOS`). El avance queda en la pestaña (`sessionStorage`) y la reflexión en el navegador, ambos separados por cuenta. Las etapas se llaman igual en el menú, las explicaciones y el recorrido (`ETAPAS`), y nunca son más de cuatro. `/api/logos/compare` responde 410. Los textos nuevos van también en `tools/i18n/fuentes/logos-recorrido.json`. Comprobado en producción con IA real el 28 de diciembre de 2026: reconstruir 21 s, corregir 2 s y analizar 5 s, con `openai/gpt-oss-120b`. El documento de la Academia sobre Logos todavía describe el acceso provisional.
- **Funcionar sin Gemini:** `IA_SIN_GEMINI=1` lo apaga sin borrar su clave (`modules/geminiActivo.js`). La verificación de hechos pasa a Tavily solo si `SOPHIA_TAVILY_DIA` es mayor que 0 (`modules/busquedaRespaldo.js`); si no, queda sin verificar y el informe es parcial.
- **Clave personal de Groq:** apagada sin `USER_KEYS_SECRET` (64 caracteres hexadecimales; si cambia, las claves guardadas dejan de servir). Se guarda cifrada y solo se usa al agotar el cupo de Sophia, Logos, el tutor o los cursos: esa solicitud usa únicamente esa clave (`modules/clavePropia.js`, `routes/clavePropiaRoutes.js`, panel en «Mi cuenta»). El cifrado viene de la rama `feature/proveedores-ia-bloque1`, que sigue sin unirse.

## Pruebas

- `npm test`: Sophia, Logos, límites, presupuesto, cupos, cierre de Clío, Clío desde una pregunta, idiomas, esperas y menú.
- `npm run test:rf`, `npm run test:clio`, `npm run test:agora` (incluye Municipal).
- Al revisar en pantalla con un servidor simulado, una ruta que no existe debe responder 404, no 200: si no, un permiso roto parece funcionar.
- `tests/sitio/menu-pc.test.js` compara cada página con la lista de `scripts/sincronizar_menu_pc.py`: si cambia un texto del menú, cambia también esa lista.
- Al 25 de diciembre de 2026 pasan todas: 189 generales, 36 de Clío, 48 de Ágora y Municipal, y la del tutor.
- Las pruebas no deben llamar a la IA real, a la base de datos ni a producción.

## Cuidados al trabajar

- Responder en español de Chile, de forma concisa y directa.
- No hacer commit, push ni despliegue sin que Rig lo pida. Excepción acordada: las funciones nuevas que nacen apagadas se publican sin preguntar cada vez. Lo que cambie algo visible para las personas usuarias sí se pregunta.
- No usar `git add .`: en macOS, `ReyFilosofoChat.js`, `assets/css/Modules.css` y `public/assets/css/Modules.css` aparecen modificados por un choque de mayúsculas. No son cambios reales.
- Al cambiar un script o estilo, subir su `?v=` en la página.
- `scripts/sincronizar_menu_pc.py` reescribe páginas incluso con `--help`.
- Subir `VERSION` en el motor invalida la caché de Academia y vuelve a gastar IA.
- Unir a `main` publica el sitio de inmediato en Vercel. Trabajar en una rama y abrir un pull request.
- Los reportes van en `documentos/Reportes/`, con fecha en el nombre, y versión si hay más de uno en el día. Ahí queda solo el vigente; los demás, en `Anteriores/`.
- `.claude/agents/` contiene 11 agentes especializados del proyecto.

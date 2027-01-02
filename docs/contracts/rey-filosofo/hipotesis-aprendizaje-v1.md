# Contrato · Hipótesis de aprendizaje · Rey Filósofo

**Versión:** 1.0.0 (regla `hipotesis-1.0.0`)
**Fecha:** 2026-12-17
**Estado:** implementado (bloque 1). Pendiente: bloque 2 (historietas) y verificación por ideas clave.

## 1. Promesa

> Evidencia → mapa de aprendizaje → ZDP → adaptación. La adaptación debe poder explicarse y rastrearse.

Este contrato define qué significa cumplir esa promesa:

1. Los microtests **abren** la hipótesis; no la cierran.
2. Lo que la sostiene o la corrige es el **desempeño**: lo que la persona logra al leer textos reales con el tutor.
3. La ZDP se mide con **cuánta ayuda** necesita la persona para explicar una idea con sus palabras.
4. La hipótesis **llega de verdad** al tutor y cambia sus respuestas.
5. La persona **ve, cuestiona y borra** todo lo que se infiere sobre ella.

## 2. Unidad de evidencia

Toda observación se guarda como un documento `LearningEvidence`. Todos los módulos, presentes y futuros, escriben en este formato.

| Campo | Significado |
|---|---|
| `userId` / `sessionId` | Dueño: usuario autenticado o invitado. Nunca un userId tomado del cuerpo de la petición. |
| `source` | `microtest`, `tutor`, `persona` |
| `kind` | `microtest_resultado`, `tutor_interaccion`, `tutor_reformulacion`, `cuestionamiento`, `cuestionamiento_retirado` |
| `context` | `module`, `documentId`, `documentTitle`, `libraryId`, `fragment`, `episodeId` |
| `observation` | Lo observado (según `kind`, ver abajo) |
| `help_level` | 0–3, nivel de ayuda (§3) |
| `help_type` | `ejemplo`, `principio`, `analogia`, `secuencia` (los indicadores de la Brújula) |
| `judge` | Quién interpretó: `regla`, `ia` o `persona` |
| `rule_version` | Versión de la regla que interpretó |

`observation` por tipo:

- `microtest_resultado`: `testId`, `attemptId`, `firm_key`, `shape`, `counts`, `descripcion`. Nunca las respuestas crudas.
- `tutor_interaccion`: `mode`, `texto` (pregunta recortada a 300 caracteres).
- `tutor_reformulacion`: `verdict` (`logrado`, `parcial`, `no_logrado`), `texto` (recortado a 600).
- `cuestionamiento`: `hypothesisKey`, `motivo` (opcional, 300).

**La hipótesis no se guarda.** Se recalcula siempre desde la evidencia (`hypothesisEngine.build`). Si la persona borra evidencia, su hipótesis cambia.

## 3. Escalera de ayuda y episodio de comprensión

En la Academia, cada pregunta sobre un documento abre un **episodio**. El episodio se cierra cuando la persona explica la idea con sus palabras y el tutor juzga `logrado`.

| Modo | Lo que hace el tutor | Nivel |
|---|---|---|
| `reformulacion` sin ayuda previa | Compara la explicación con el texto | 0 |
| `pregunta` | Orienta y da una pista; no entrega la explicación completa | 1 |
| `pista` | Una pista más | 1 |
| `apoyo` + tipo | Ejemplo, analogía, idea general o paso a paso, sin resolverlo todo | 2 |
| `seguimiento` (texto libre dentro del episodio) | Responde la duda concreta | 2 |
| `explicacion` | Explicación completa | 3 |

- El **nivel del episodio** es la ayuda máxima recibida antes del primer `logrado`. Lo calcula el servidor desde su propio registro.
- La IA conversa y propone el veredicto (última línea `VEREDICTO: …`); el kernel lo extrae y no lo muestra como texto. Queda registrado con `judge: 'ia'` y así se indica a la persona.

## 4. Reglas de la hipótesis (`hipotesis-1.0.0`)

### 4.1 Hipótesis de forma (cómo abordas un contenido)

- Fuente inicial: último intento de cada microtest de la dimensión, sumando conteos.
- Afirmación: indicador(es) con más conteo; un empate se dice como «en la misma medida».
- Práctica (solo `entrada_al_contenido`): tipos de ayuda presentes en episodios que terminaron en `logrado`.
  - Menos de 3 → estado `inicial` (se informa que hay poca práctica).
  - 3 o más y coincide con el microtest → `sostenida`.
  - 3 o más y no coincide → `en_revision`, con alternativa. **El tutor sigue a la práctica, no al cuestionario.**

### 4.2 Hipótesis de ZDP

Zona de cada episodio cerrado:

| Resultado | Zona |
|---|---|
| `logrado` con nivel 0 | `autonomia` |
| `logrado` con nivel 1–2 | `zdp` |
| `logrado` con nivel 3 | `apoyo_alto` |
| No logrado después de nivel 3 | `fuera_de_alcance` |

- Por documento: últimos 3 resultados. 1 resultado → `inicial`; mayoría de 2 o más → `sostenida`; sin mayoría → `en_revision`.
- Lectura global: últimos 5 resultados. Menos de 3 → `inicial`; mayoría de 3 o más → `sostenida`; si no, `en_revision`.
- Empates: gana la zona del resultado más reciente.
- Un episodio sin reformulación no produce ZDP (se informa como «pregunta abierta»).

### 4.3 La persona tiene la última palabra

- `cuestionamiento` posterior a toda la evidencia → `cuestionada`. **El tutor no la usa.**
- Evidencia nueva después del cuestionamiento → `en_revision`.
- `cuestionamiento_retirado` posterior → vuelve el estado calculado.

### 4.4 Sin números inventados

Los estados son palabras (`inicial`, `sostenida`, `en_revision`, `cuestionada`). Cada hipótesis trae su «porqué» en lenguaje simple y los identificadores de la evidencia que la sostiene. El motor es una función pura: la misma evidencia produce siempre el mismo resultado (se prueba en `hypothesisEngine.test.js`).

### 4.5 Segunda vuelta de microtests (`hipotesis-1.2.0`)

Función nueva `rf-crecimiento`; reglas en `services/rf/crecimiento.js`. Son tres preguntas nuevas sobre una sola dimensión, y solo se proponen con una razón que la persona puede leer, en este orden:

1. `cuestionada`: dijo que esa parte de su perfil no la representa.
2. `practica`: su práctica en la Academia apunta a otra forma, y sumó al menos 3 interacciones desde el último microtest de esa dimensión.
3. `interaccion`: sumó al menos 12 interacciones desde ese microtest.

Se guarda como `microtest_resultado` con `testId` `repaso_*`, `vuelta`, `razon` y `counts`. El servidor calcula los indicadores y nunca los envía al navegador. Rutas: `GET` y `POST /aprendizaje/crecimiento`.

### 4.6 Curiosidad por el origen de las ideas (`hipotesis-1.4.0`)

Reglas en `services/rf/curiosityHypothesis.js`. Evidencia: `curiosidad_historia` (`source: principia`, `observation.etapa`), una por cada etapa completada de la Historia de los números.

- Es un signo de **interés, nunca de dominio**: no tiene zona, no entra en `zdp:matematica` y su texto lo dice.
- 1 o 2 etapas → `inicial` (solo se muestra). 3 o más → `sostenida`, y el tutor recibe `curiosidad_origen`: puede partir por el origen de una idea al explicarla.
- Se puede cuestionar y borrar como cualquier otra.

### 4.7 Cómo examina las ideas (`hipotesis-1.5.0`)

> Desde `hipotesis-1.7.0` esto vale para cualquier viaje y habilidad. Ver `viajes-v1.md`. La forma en que la persona pide la pista, y con cuál resuelve, alimenta «Cómo abordas un contenido».

Viene de «El rey sin reino» (`pages/viaje.html`): 25 problemas, 5 situaciones por 5 niveles (ver, separar, dudar, conectar, crear).

- **Evidencia:** `viaje_problema` (respuesta cruda del primer intento, pistas, apuesta, intentos) y `viaje_palabra` (si la persona se reconoce). El navegador manda lo que se respondió; el servidor decide si acertó. Cada problema cuenta una vez por viaje.
- **Regla:** `viajeHypothesis.js` rehace cada viaje con el mismo motor del juego y lo lee con `viaje/lectura.js`. El juego y el perfil dicen exactamente lo mismo. Sin IA.
- **Cuándo aparece:** solo al terminar el viaje y con 8 o más problemas respondidos. Ni el juego ni el perfil adelantan nada antes, para no alterar lo que falta por medir.
- **Estados:** nivel y confianza quedan `sostenida` desde 20 problemas, porque usan el viaje entero. Todo lo demás sale de unos cinco problemas y queda en `inicial` hasta que otro viaje lo confirme.
- **Palabra de la persona:** se guarda y se muestra, pero no modifica el nivel medido.
- **Uso:** el tutor recibe el nivel y la confianza solo si están sostenidos y no cuestionados.
- **Límites:** los niveles no se han calibrado con viajes reales y solo mide una habilidad. No es una prueba psicológica.

## 4 bis. La regla común: la menor ayuda que sirve (`zona.js`, `hipotesis-1.6.0`)

Toda la plataforma acompaña desde la zona de desarrollo próximo y busca autonomía. Una sola función pura decide, sin IA.

**Con cuánta ayuda se parte** (modo `pregunta`), según el último intento con ese documento o, si es nuevo, con los anteriores:

| Última vez | Ahora parte con |
|---|---|
| Sin datos | 1 · una pista |
| Necesitó la explicación completa, o no lo logró con ayuda | 2 · apoyo guiado |
| Lo logró con apoyo guiado | 1 · una pista |
| Lo logró con una pista, dos veces seguidas, o sin ayuda | 0 · lo intenta por su cuenta, **y se le dice** |
| Lo intentó por su cuenta y no salió | 1 · una pista |

- Pedir más ayuda siempre es posible y nunca se niega. El nivel registrado es el que de verdad se entregó.
- El apoyo que elige el sistema no se registra como preferencia de la persona.
- **Próximo desafío** (Inicio de Rey Filósofo): primero, repetir sin ayuda lo que se logró con ayuda hace dos días o más; si no hay, lo que sigue en matemática o al comparar.
- **En la IA:** el principio de autonomía va en todos los módulos con tutor. Principia recibe el capítulo que está en su zona; «¿En qué se parece?», el nivel que sigue; Clío, Sophia y Logos, cómo examina ideas. Ágora es conversación entre personas: ahí solo actúa el tutor si lo llaman.
- **Límites:** los umbrales (dos logros, dos días) son valores iniciales, sin calibrar. Si una explicación captó la idea lo juzga la IA.

## 5. Del perfil a la respuesta

`pedagogyFor(hipótesis, documento)` entrega al tutor solo hipótesis no cuestionadas:

- `entrada`: cómo prefiere entrar la persona (o la alternativa que indica la práctica).
- `zona_documento`: autonomía → respuestas breves; ZDP → no adelantarse; apoyo alto → lenguaje simple y conexión con lo que sabe.

Cada respuesta devuelve `rf.adaptacion`, una explicación determinista de «por qué te respondí así», visible en el chat.

## 6. API

Base: `/api/reyfilosofo/aprendizaje` (token opcional; invitado con `sessionId`).

| Método | Ruta | Uso |
|---|---|---|
| GET | `/hipotesis` | Hipótesis calculada, con zonas y episodios |
| GET | `/evidencia` | Expediente en lenguaje simple |
| POST | `/cuestionar` | `{ key, motivo? }` |
| POST | `/retirar-cuestionamiento` | `{ key }` |
| DELETE | `/evidencia/:id` | Borra una evidencia propia |
| POST | `/evidencia/borrar-todo` | `{ confirmar: true }` |

Si una persona autenticada todavía trae su `sessionId` de invitado, su evidencia de invitado pasa a su cuenta.

## 7. Privacidad

- Los logs del tutor ya no incluyen el mensaje de la persona ni el documento.
- Se recorta todo texto guardado (fragmento 400, pregunta 300, reformulación 600 caracteres).
- La persona puede borrar cualquier evidencia, o toda.

## 8. Cómo se conectan los módulos futuros

Un módulo nuevo (historietas, «En qué se parece», matemáticas) solo necesita:

1. Escribir evidencia con `evidenceRecorder.record(owner, {...})`, con su `context.module`.
2. Si mide comprensión, usar episodios con `help_level` y una reformulación con veredicto.
3. Si propone una dimensión nueva, agregarla al catálogo `DIMENSIONS` con su regla y sus pruebas, y subir la versión de la regla.

## 9. Pendiente

- **Verificación por ideas clave:** comprobar la reformulación también contra las ideas fuerza del documento con una regla fija (hoy decide la IA y se informa).
- **Bloque 2 · Historietas:** subida por autores independientes (formato, ficha, licencia abierta, crédito) e integración de bibliotecas abiertas (StoryWeaver), leídas en la Academia y conectadas a esta misma evidencia.
- **Formato como evidencia:** registrar si la persona comprende mejor con imagen o con texto.

## Dónde se ve cada cosa (enero de 2027)

Una pantalla con poca información y se avanza hacia el lado (`rf-pantallas.js`).

- **Inicio:** qué hacer ahora (`desafio`) y qué es el Rey Filósofo.
- **Juega a conocerte** (`viaje.html`): la lista de historias, en cualquier orden, y **Mi progreso**, que habla solo del juego.
- **Cómo funciona** (`rf-como-funciona.js`): la explicación y los créditos. Solo cuenta lo que ya existe.
- **Mi hipótesis de aprendizaje** (`#perfil-aprendizaje`; «Ver un ejemplo» en `#ejemplo`): solo lo que la persona mostró al usar la plataforma.
  - `retrato` (`zona.js`): una línea por habilidad. Sin evidencia no afirma nada: la pantalla dice «Todavía no tenemos información» y ofrece por dónde empezar. Con una sola evidencia dice «Es una primera señal» y no generaliza.
  - **Tu mapa vivo** (`rf-viva.js`): un pétalo por habilidad. Punteado: sin información. Rayado: primera señal o en revisión. Lleno: confirmado con varias evidencias. Las insignias son las piezas de cada pétalo.
  - **Cómo ha ido cambiando** (`cambios.js`, `GET /hipotesis?cambios=1`): no se guarda un historial. Se recalcula con la evidencia que había cada día, así que si la persona borra algo, su historia también cambia.

### Insignias

Premian una forma de pensar, nunca el tiempo ni las visitas. Sin puntos, sin ranking, sin rachas y sin nada que se pierda. Cada una dice cómo se gana y cuánto falta (`avances` en `GET /insignias`). Las de Sophia y Logos son piezas de «Dialogar»; las de Clío, de «Causas»; las de Ágora, de «El otro».

Desde `hipotesis-1.9.0`, conversar un resultado en cualquier módulo alimenta la hipótesis: ver `ciclo-v1.md`.

Desde `hipotesis-1.8.0`, comparar una sola vez deja la hipótesis en «inicial»: la intuición y la formulación de una misma comparación son una sola evidencia.

Los microtests ya no se ofrecen. Las respuestas guardadas siguen contando, y sus dos insignias las ve solo quien las ganó.

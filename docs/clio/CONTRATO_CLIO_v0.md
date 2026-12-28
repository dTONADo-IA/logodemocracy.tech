# CONTRATO CLÍO v0.1.0

**Módulo:** Clío — Investigación pública de la trazabilidad de las leyes
**Proyecto:** LogoDemocracy
**Estado:** Borrador normativo v0.1.0 (piloto: Ley 21.435, Reforma al Código de Aguas, boletín 7543-12)
**Fecha:** 2026-12-17
**Naturaleza:** Especificación normativa. No contiene implementación. Todo código de Clío debe poder auditarse contra este documento.

---

## 1. Propósito

Clío permite a periodistas y a cualquier ciudadano reconstruir **cómo nació una ley, qué prometía, cómo cambió durante su tramitación, quién la votó, quién intentó influir en ella y qué pasó después de publicada**, con el fin de producir conocimiento crítico y verificable sobre la calidad de la democracia.

Clío no emite veredictos. Clío entrega **pistas verificables** y deja a la persona el trabajo, y el placer, de seguir investigando.

## 2. Principio fundacional: separación de capas epistémicas

Heredado de Sophia 4.1: *la calidad del razonamiento y la veracidad de sus premisas son dimensiones distintas.* En Clío, toda pieza de información pertenece a **una y solo una** de cuatro capas, y la interfaz debe mostrar siempre a cuál pertenece.

| Capa | Nombre visible | Qué es | Quién la produce | Requisito |
|---|---|---|---|---|
| `HECHO` | **Hecho** | Algo que consta en una fuente | Ingesta determinista | Cita a la fuente (URL + fecha de consulta). Sin cita, no existe. |
| `PATRON` | **Patrón** | Un cálculo repetible sobre hechos | Motor determinista | Fórmula declarada + hechos de entrada. Misma entrada, mismo resultado. |
| `HIPOTESIS` | **Hipótesis** | Una explicación posible, no probada | IA o editor humano | Rotulada siempre como hipótesis + "cómo contrastarla". Nunca afirma causalidad. |
| `OPACIDAD` | **Zona oscura** | Información que no existe, no es pública o no se registraba | Motor determinista | Declara qué falta, desde cuándo y por qué (ley, ausencia de registro, reserva). |

**Reglas duras:**

- R1. Una `HIPOTESIS` nunca puede presentarse con el estilo visual de un `HECHO`.
- R2. Ningún texto generado por IA puede contener cifras que no provengan de un `HECHO` o `PATRON` referenciado por ID.
- R3. Un `PATRON` sin sus hechos de entrada no se muestra.
- R4. La ausencia de datos se muestra como `OPACIDAD`; nunca se oculta ni se rellena.

## 3. Unidad de análisis: el expediente

Un expediente corresponde a **un boletín** (proyecto de ley) y contiene:

```
expediente
├── meta            id, boletín, ley resultante, país, versión de datos, hash
├── caso            título humano, pregunta gancho, resumen en 3 líneas
├── hitos[]         línea de tiempo (ver §4)
├── votaciones[]    totales y, cuando exista, voto nominal
├── deriva[]        comparación promesa → texto final (ver §6)
├── influencia[]    lobby y financiamiento (ver §7)
├── impacto         series de indicadores + estudios (ver §8)
├── discrepancias[] cuando dos fuentes dicen cosas distintas (ver §5)
├── hipotesis[]     explicaciones posibles con su forma de contraste
└── glosario[]      términos técnicos en lenguaje simple
```

El formato interno se alinea con estándares abiertos para permitir otros congresos: **Akoma Ntoso** (textos legales) y **Popolo** (personas, organizaciones, votaciones). Cada país entra por un **adaptador** que traduce su fuente al esquema común.

## 4. Hitos

Cada hito tiene: `id`, `fecha` (ISO), `fecha_precision` (`dia|mes|anio`), `tramite`, `camara`, `tipo`, `titulo` (≤ 8 palabras), `relato` (≤ 60 palabras, lenguaje simple), `capa`, `fuentes[]`, `pregunta` (desafío para seguir), `caminos[]` (dónde seguir investigando, con enlace real).

## 5. Discrepancias entre fuentes

Cuando dos fuentes difieren (p. ej., el registro oficial de votación y la prensa), Clío **no elige**: muestra ambas, con su origen, y lo convierte en pregunta. La fuente oficial se marca como tal, pero la discrepancia es en sí misma una pista.

## 6. Deriva legislativa (intención → resultado)

La "intención" de una ley solo se hace observable como **intención declarada**: mensaje o moción, e indicaciones sustitutivas. La deriva se calcula artículo por artículo entre la versión declarada y la versión publicada (diff determinista). Clío distingue:

- **Deriva de texto:** qué cambió.
- **Deriva de autoría:** quién propuso cada cambio (indicación, comisión, mixta).

En v0 la deriva se describe en hitos; el diff automático es parte de v1.

## 7. Influencia: lobby y financiamiento

**Fuentes:** InfoLobby (Consejo para la Transparencia, datos abiertos; registros desde el 28-11-2014), registros de lobby de Cámara y Senado, y aportes de campaña del Servel.

**Reglas de cruce (deterministas):**

- I1. Solo se cruza por identidad registrada (nombre normalizado de la autoridad, RUT cuando exista) y **ventana temporal declarada** (por defecto ±30 días de un hito).
- I2. El resultado se nombra **coincidencia temporal**. Las palabras "influyó", "presionó", "compró" o equivalentes están prohibidas en la interfaz y en los textos generados.
- I3. Todo período de la tramitación **anterior al 28-11-2014** se marca como `OPACIDAD` de lobby.
- I4. Aportes de campaña reservados o anónimos (régimen previo a la reforma de 2016) se marcan como `OPACIDAD` de financiamiento, con el número de parlamentarios afectados cuando sea calculable.
- I5. Personas naturales que no son autoridades ni lobistas registrados no se exponen por nombre.

## 8. Impacto

Dos familias de fuentes, que nunca se mezclan:

- **A. Estudios** (Departamento de Evaluación de la Ley de la Cámara, OpenAlex, LA Referencia, Banco Mundial Documents & Reports, centros de estudio): única base admisible para una afirmación causal, siempre citada con autoría.
- **B. Indicadores** (Banco Central BDE, CEPALSTAT, Banco Mundial Indicators, DGA / Catastro Público de Aguas): se muestran como series con la fecha de la ley marcada. Capa `PATRON`. Leyenda obligatoria: *"Esto muestra qué pasó antes y después, no por qué pasó."*

Si existe una evaluación ex post del Departamento de Evaluación de la Ley, se muestra primero.

## 9. Principios de presentación (contrato de experiencia)

El desafío central de Clío no es acceder a la información sino **presentarla de forma asimilable, amigable, útil y desafiante, sin agobiar**. Estos principios son normativos:

- P1. **Una cosa a la vez.** La unidad de lectura es la *pista*: un hito con un máximo de 60 palabras de relato. Nunca una tabla completa en primera vista.
- P2. **Empezar por una pregunta, no por un dato.** Cada caso abre con una pregunta gancho basada en un contraste real (p. ej., dos votaciones muy distintas).
- P3. **Cada pista termina en un desafío.** Una pregunta abierta y caminos reales para seguir (enlaces a la fuente primaria).
- P4. **Las capas se ven, no se explican.** Etiqueta de color + palabra simple. La explicación larga está a un toque, no en pantalla.
- P5. **Lo que no se sabe también se muestra.** Las zonas oscuras se dibujan en la línea de tiempo.
- P6. **Lenguaje simple.** Términos técnicos (boletín, indicación sustitutiva, comisión mixta, quórum LOC) llevan glosario a un toque.
- P7. **El usuario construye.** Un *cuaderno de investigación* guarda pistas y notas propias, y se exporta con todas sus citas.
- P8. **Progreso visible.** "Pista 3 de 9". La investigación tiene un recorrido que se puede terminar.
- P9. **Nunca más de tres acciones visibles por pantalla.**
- P10. **Lectura de 5 minutos.** Un caso completo debe poder recorrerse en ese tiempo; profundizar es opcional.

## 10. Reproducibilidad

Cada expediente publicado lleva `version_datos` y `hash` (SHA-256 del JSON canónico). El cuaderno exportado incluye ambos, para que cualquier lector pueda verificar sobre qué datos se trabajó.

## 11. Fuentes y adaptadores (Chile)

| Fuente | Uso | Acceso | Estado v0 |
|---|---|---|---|
| BCN datos.bcn.cl (SPARQL, RDF) | Normas, proyectos, URIs | Abierto | Adaptador escrito, sin prueba en vivo |
| BCN Historia de la Ley | Documentos de tramitación | Abierto | Curado a mano en el piloto |
| Cámara opendata | Votaciones, diputados | Abierto | Adaptador escrito, sin prueba en vivo |
| Senado datos abiertos (XML) | Tramitación, votaciones | Abierto | Pendiente |
| InfoLobby | Audiencias (viajes y donativos, pendientes) | Abierto | Adaptador en uso (`lobby.js`) |
| Servel | Aportes de campaña | Descarga | Pendiente |
| Tavily | Prensa por hito (solo enlace, medio, fecha) | Clave gratuita | Adaptador escrito |
| OpenAlex | Estudios académicos | Clave gratuita | Adaptador escrito |
| Banco Central BDE | Series económicas | Cuenta + clave | Pendiente |

## 12. Prensa y derechos de autor

De cada nota de prensa se guarda: URL, medio, fecha, titular y un resumen propio de ≤ 25 palabras. Nunca el texto completo.

## 13. Fuera de alcance v0

Explorador de patrones entre leyes (se habilita con ≥ 30 expedientes), diff automático de deriva, otros países.

**Desde el 28 de diciembre de 2026** la investigación rápida sí propone hipótesis y redacta conclusiones con IA. Rigen §2 y §7: la hipótesis va siempre rotulada, cada conclusión cita sus hechos, no trae cifras ni nombres que no estén en ellos, no imputa conductas y la persona decide.

## 14. Versionado

Cambios que alteren §2, §7 o §9 requieren versión mayor. Este contrato se versiona junto al código en `docs/clio/`.

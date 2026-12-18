---
library: "Logodemocracia"
folder: "Plataforma Tecnológica"
title: "7. ¿En qué se parece? Comparar para comprender"
tags:
- en-que-se-parece
- bateson
- comparacion
- analogia
- pensamiento-critico
- prostesis-cognitiva
- academia
---
<div align="justify">

# ¿En qué se parece? Comparar para comprender

## Pregunta central

¿Puede compararse bien dos cosas distintas, y qué se aprende al hacerlo con cuidado?

## Idea central

«¿En qué se parece?» es una **prótesis cognitiva** de LogoDemocracy para ejercitar el razonamiento por comparación. Tú eliges dos cosas (seres vivos, objetos, ideas, autores, procesos), dices primero en qué crees que se parecen, y recién después ves un análisis con la mirada epistemológica de Gregory Bateson. Luego puedes conversar con una IA sobre lo que no entiendas.

El orden es lo importante: **primero tu intuición, después el análisis.** El módulo no te entrega una respuesta que te ahorre pensar; te muestra en qué nivel estaba tu intuición y cómo subir al siguiente.

---

## 1. Qué es hoy y qué es propuesta

**Funcionando hoy (beta).**

- Comparar dos cosas cualesquiera y recorrer el análisis en ocho pasos.
- Dos ejemplos guiados que funcionan sin IA: *cangrejo y langosta* (el clásico de Bateson) y *el espíritu en Hegel y el Dios de Spinoza*.
- Un chat con IA sobre la comparación: seis preguntas sin cuenta y treinta con cuenta.
- Una sección de fundamentos con la mirada de Bateson y los tres niveles del parecido.

**Propuesta, aún no implementada.**

- Que lo que haces aquí alimente tu hipótesis de aprendizaje del Rey Filósofo. Hoy no lo hace: el módulo no registra evidencia en tu perfil.
- Medir si comparar así mejora el razonamiento.

## 2. El problema que aborda

Comparar parece fácil y casi siempre se hace mal. Solemos quedarnos en lo visible («ambos tienen caparazón») y confundir parecido con identidad, o una metáfora con una demostración. En la deliberación pública esto pesa: muchas discusiones giran en torno a si una situación «es como» otra.

Bateson sostenía que lo valioso de un parecido no está en la apariencia sino en la **relación**: la trompa del elefante es su «nariz» por el lugar que ocupa entre los ojos, no por su material. Ejercitar esa mirada es lo que este módulo intenta [1].

## 3. Cómo se recorre una comparación

El análisis se presenta como un recorrido de ocho pasos, para que no abrume:

1. **Tu intuición:** en una frase, en qué crees que se parecen.
2. **Cada una en su contexto:** qué es cada cosa descrita por sus relaciones y su lugar, no solo por su sustancia.
3. **Diferencias:** solo las que importan, con lo que cambia por cada una.
4. **Tres niveles:** superficie, estructura y pauta (ver abajo).
5. **La pauta:** el principio general del que ambas serían variaciones.
6. **La metáfora:** el «silogismo de la hierba», que muestra cómo se puede identificar dos cosas por un rasgo compartido, y en qué punto deja de servir.
7. **Visión doble:** lo que aparece al mirar ambas juntas y no se ve mirando cada una por separado, como la profundidad al mirar con dos ojos.
8. **Tu turno:** reformulas, con tus palabras, qué las conecta.

## 4. Los tres niveles del parecido

- **Nivel 1, superficie:** apariencia, material, tamaño. «Los dos tienen tenazas.»
- **Nivel 2, estructura:** la misma organización de relaciones entre partes, aunque las partes cambien. El brazo humano y el ala del murciélago comparten estructura aunque no se parezcan.
- **Nivel 3, la pauta que conecta:** el principio más general del que ambas cosas son una variación. Es un parecido entre parecidos.

Ningún nivel es «malo». Pero subir de nivel es lo que entrena el pensamiento, y por eso al final se te indica en cuál estaba tu intuición. La *profundidad alcanzada* de la comparación es un recuento de hallazgos, no una nota. La idea del nivel 2 tiene un respaldo clásico en la psicología: según la teoría del mapeo de estructuras, una buena analogía se reconoce porque conserva las relaciones entre las partes, no los rasgos sueltos [2].

## 5. Reglas de honestidad

Un módulo que compara con IA puede inventar parecidos brillantes y falsos. Por eso tiene reglas, que el servidor aplica y no depende de la buena voluntad del modelo:

- **Cada afirmación lleva un estatus:** *dato* (conocimiento establecido), *interpretación* (lectura razonable pero discutible) o *metáfora* (parecido por rasgo compartido, útil para pensar, no para concluir).
- **Abstención antes que invención:** si no hay un parecido real en algún nivel, esa lista queda vacía. Si no hay pauta, se declara que no se encontró.
- **Tipos lógicos:** si las dos cosas son de distinto tipo (un perro y la idea de lealtad), se advierte. La comparación sigue siendo posible, pero cambia de sentido.
- **El mapa no es el territorio:** cada análisis dice qué deja fuera.
- **Sin ranking:** el módulo no decide cuál de las dos cosas es mejor.
- **Entre autores, sin atribuir de más:** si duda de que un autor sostuviera algo, lo marca como interpretación.

Un motor determinista recorta, valida y ordena lo que devuelve la IA. Lo que no cumple el formato se descarta; nunca se rellena con contenido inventado. Cada análisis lleva además una **traza**: una huella de la entrada, el modelo usado, la fecha y la versión de las reglas.

## 6. El chat

Debajo de la comparación hay un chat para preguntar lo que no quedó claro o pedir ayuda para «subir de nivel». Está planteado para acompañar el razonamiento y no para reemplazarlo. Tiene un máximo de preguntas por comparación, para acotar el gasto de IA. Una comparación nueva reinicia el conteo.

## 7. Límites que conviene conocer

- **Usa un modelo de un tercero.** El análisis y el chat se generan con modelos de lenguaje de Groq. Lo que escribes (las dos cosas, el contexto que aportes y tu intuición) se envía a ese servicio.
- **Puede equivocarse.** La traza permite ver con qué se generó, pero la misma entrada puede dar análisis distintos en momentos distintos. Por eso lleva el estatus en cada afirmación.
- **Es un mapa.** Comparar dos sistemas filosóficos enteros en pocas líneas simplifica. El módulo lo dice, pero no lo evita.

## Preguntas abiertas

- **¿Mejora el razonamiento?** Falta comprobar si ejercitar la comparación por niveles se traduce en razonar mejor fuera del módulo.
- **¿Quién valida los parecidos?** El estatus de «dato» lo asigna la IA. Falta un mecanismo de verificación independiente, sobre todo en comparaciones entre autores.
- **¿Conviene conectarlo al perfil?** Si lo que haces aquí alimentara la hipótesis de aprendizaje, el tutor podría usarlo. También sería un dato más sobre la persona.
- **¿Qué pasa con las cosas que no se dejan comparar?** A veces la advertencia de tipos lógicos debería bastar para cerrar la comparación, y no lo hace.

## Conexiones

- **La pauta que conecta:** la idea de Bateson en que se apoya el módulo.
- **La diferencia que hace una diferencia:** el criterio para elegir qué diferencias mostrar.
- **El mapa no es el territorio:** por qué cada análisis dice qué deja fuera.
- **Tipos lógicos y niveles de abstracción:** la base de la advertencia entre cosas de distinto tipo.
- **Pensar con IA sin dejar que la IA piense por ti:** la misma preocupación por no delegar el razonamiento.

## Para recordar

«¿En qué se parece?» enseña a comparar subiendo de nivel: de lo que se ve, a cómo se organiza, a qué principio lo explica. Primero piensas tú, después ves el análisis, y cada afirmación dice cuánto se puede confiar en ella.

> Un parecido valioso no está en la apariencia, sino en la relación.

## Referencias

1. Bateson, G. (1979). *Mind and Nature: A Necessary Unity*. E. P. Dutton.
2. Gentner, D. (1983). Structure-mapping: A theoretical framework for analogy. *Cognitive Science, 7*(2), 155-170. https://doi.org/10.1207/s15516709cog0702_3

</div>

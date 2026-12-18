---
library: "Logodemocracia"
folder: "Plataforma Tecnológica"
title: "6. Rey Filósofo: tutor cognitivo para el desarrollo del pensamiento crítico (1/2)"
tags:
  - rey-filosofo
  - pensamiento-critico
  - aprendizaje
  - metacognicion
  - zona-de-desarrollo-proximo
  - personalizacion
  - ciudadania
  - academia
  - inteligencia-artificial
---
<div align="justify">

# Rey Filósofo: tutor cognitivo para el desarrollo del pensamiento crítico

## Pregunta central

¿Cómo puede una inteligencia artificial ayudar a una persona a comprender mejor lo que lee, sin pensar por ella y sin guardar sobre ella cosas que ella no pueda ver ni discutir?

## Idea central

El Rey Filósofo es el **tutor cognitivo personalizado** de LogoDemocracy. Acompaña la comprensión de lectura: ayuda a entender un texto, a detectar lo que supone y a volver a él con una comprensión mejor. Se adapta a la persona a partir de la evidencia que ella misma produce al leer, y no a partir de etiquetas.

Su promesa está escrita en la propia interfaz:

> evidencia → mapa de aprendizaje → zona de desarrollo próximo → adaptación

y la adaptación debe poder **explicarse y rastrearse**. Todo lo que el sistema cree sobre ti se puede leer, discutir y borrar. No es una nota: es una hipótesis.

El nombre viene de Platón: en *La República*, las ciudades dejarán de sufrir sus males cuando los filósofos gobiernen, o cuando quienes gobiernan filosofen de verdad. LogoDemocracy explora otra posibilidad: que cualquier persona aprenda a pensar con ese cuidado. Por eso la pantalla de inicio dice «Rey Filósofo eres tú» y declara una intención: *no queremos capturar tu atención, queremos devolvértela*.

---

## 1. Qué es hoy y qué es propuesta

**Funcionando hoy (beta).**

- **El tutor**, disponible en la Academia (donde conoce el documento que lees), en la página del Rey Filósofo y desde SOPHIA y LOGOS.
- **Cinco microtests** opcionales que abren tu perfil.
- **La hipótesis de aprendizaje:** se calcula con la evidencia, se explica en palabras, se puede cuestionar y se puede borrar.
- **La Librería personal:** cursos de cinco documentos sobre lo que quieras aprender.
- **Cuatro pestañas:** Inicio, Mi perfil de aprendizaje, Mi biblioteca y Mi cuenta.
- **Evidencia de otros módulos:** la matemática de Principia ya se suma a tu hipótesis.

**Propuesta, aún no funcionando.**

- Verificar la comprensión contra las ideas clave de cada documento con una regla fija. Hoy decide la IA, y se informa así.
- Historietas: autores independientes y bibliotecas abiertas, leídas en la Academia y conectadas a esta misma evidencia.
- Registrar si comprendes mejor con imagen o con texto.
- Que «¿En qué se parece?» y los demás módulos aporten evidencia. Hoy no lo hacen.

## 2. Cómo conversa el tutor

Sigue un contrato de respuesta, que busca producir comprensión y no exhibir conocimiento:

- Explica con claridad, con ejemplos cuando ayudan, y no usa por defecto el método socrático: si la pregunta es directa, responde directo.
- Por defecto contesta en dos a cinco frases breves, y se extiende solo si hace falta.
- **No escribe código.** Si se lo piden, remite a otra herramienta, aunque puede ayudar a pensar el problema.
- Desde SOPHIA conoce los puntos de atención del análisis, pero no sus puntajes: el sistema elimina los campos de evaluación interna antes de dárselos. Desde LOGOS sabe que su tarea es ayudar a comprender un desacuerdo y no a decidir quién tiene razón.

Cada respuesta puede ir acompañada de una explicación de **por qué te respondió así**, calculada con reglas y no con IA.

## 3. La escalera de ayuda

En la Academia, cada pregunta sobre un documento abre un **episodio de comprensión**, que termina cuando explicas la idea con tus palabras. Mientras tanto puedes pedir ayuda por peldaños, de menos a más:

| Lo que pides | Lo que hace el tutor | Nivel de ayuda |
|---|---|---|
| Explicar con tus palabras | Compara tu explicación con el texto | 0 |
| Una pregunta o una pista | Orienta sin dar la explicación completa | 1 |
| Un ejemplo, una comparación, la idea general o paso a paso | Apoya sin resolverlo todo | 2 |
| «Explícamelo completo» | Da la explicación completa | 3 |

El nivel del episodio es la ayuda máxima que recibiste antes de lograr explicar la idea. Lo calcula el servidor desde su propio registro, no el navegador ni el modelo. Que el tutor decida si lograste explicar o no (*logrado, parcial, no logrado*) es una **inferencia de la IA**, y así se te indica.

Debajo de «Comprueba tu comprensión», al final de cada documento, puedes explicar la idea central con tus palabras y enviarla al tutor; ese resultado se suma a tu hipótesis.

## 4. La hipótesis de aprendizaje

Es la pieza central. Se arma con tres tipos de evidencia: los **microtests** (que la abren), lo que ocurre al **leer con el tutor** (que la sostiene o la corrige) y lo que **tú dices** sobre ella. La hipótesis no se guarda: se recalcula siempre desde la evidencia con un motor determinista. La misma evidencia produce siempre el mismo resultado, y si borras evidencia, la hipótesis cambia.

Hay dos tipos de hipótesis:

**De forma:** cómo abordas un contenido. Los microtests miden tres dimensiones: cómo entras a un contenido (ejemplo, principio, analogía o secuencia), cómo reconstruyes para qué sirve una parte y cómo detectas lo que un razonamiento da por supuesto. El microtest propone; la práctica decide. Si tus episodios exitosos de lectura apuntan a otra forma de entrada distinta de la que marcaste en el test, la hipótesis pasa a *en revisión*: **el tutor sigue a la práctica, no al cuestionario**.

**De zona de desarrollo próximo:** cuánta ayuda necesitas para explicar una idea. Cada episodio cerrado cae en una zona: *autonomía* (lograste sin ayuda), *zona de desarrollo próximo* (con ayuda de nivel 1 o 2), *apoyo alto* (con ayuda completa) o *fuera de alcance* (no lograste ni con ayuda completa). Se calcula por documento y de manera global, sobre los últimos resultados.

Los estados son palabras, nunca números: *inicial, sostenida, en revisión* y *cuestionada por ti*. Cada hipótesis trae su **porqué** en lenguaje simple, con la evidencia que la sostiene.

*Continúa en: «Rey Filósofo: tutor cognitivo para el desarrollo del pensamiento crítico (2/2)».*

</div>

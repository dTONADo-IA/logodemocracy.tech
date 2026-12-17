---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "7. Desarrollo con un equipo de inteligencias artificiales (1/4)"
tags:
- alfabetizacion-digital
- desarrollo
- inteligencia-artificial
- agentes
- roles
- arquitectura-de-colaboracion
- contratos
- auditoria
- humanidades-digitales
---
<div align="justify">

# Desarrollo con un equipo de inteligencias artificiales

## Pregunta central

¿Cómo podemos utilizar varias inteligencias artificiales para desarrollar software cuando nosotros mismos no poseemos todos los conocimientos técnicos necesarios?

## Idea central

Una de las mayores posibilidades que ofrece la inteligencia artificial para un humanista no consiste simplemente en pedirle que escriba código.

Consiste en poder construir un **sistema de colaboración entre diferentes inteligencias artificiales**, asignándoles funciones, responsabilidades y criterios distintos.

Una inteligencia artificial puede actuar como:

- jefe de proyecto;
- arquitecto;
- desarrollador;
- auditor;
- revisor;
- especialista;
- tester;
- documentador.

El humanista puede ocupar entonces una posición diferente.

No necesita saber realizar personalmente cada una de las tareas.

Necesita aprender a:

- definir qué quiere construir;
- dividir el problema;
- asignar responsabilidades;
- establecer acuerdos;
- entregar contexto;
- revisar resultados;
- detectar errores;
- decidir cuándo avanzar;
- decidir cuándo detenerse.

La inteligencia artificial puede compensar parte del déficit técnico del usuario.

Pero para que esa compensación funcione, necesitamos construir una **estructura de colaboración**.

La idea fundamental puede resumirse así:

> No necesitas que una sola inteligencia artificial sepa hacerlo todo. Necesitas aprender a organizar inteligencias artificiales diferentes alrededor de un problema.

## El problema del humanista frente al desarrollo

Una persona que proviene de las humanidades puede tener una idea perfectamente clara de lo que quiere construir.

Puede comprender:

- el problema;
- los usuarios;
- los objetivos;
- la experiencia que quiere producir;
- las preguntas que necesita resolver;
- las consecuencias que quiere generar.

Pero puede no conocer:

- la arquitectura necesaria;
- los lenguajes de programación;
- las APIs;
- las bases de datos;
- los protocolos;
- los servidores;
- los sistemas de autenticación;
- las herramientas de despliegue.

Tradicionalmente, esa diferencia obligaba a recurrir a un especialista.

La inteligencia artificial modifica parcialmente esta situación.

Ahora podemos decir:

> «Tengo esta idea y necesito convertirla en un sistema funcional. Ayúdame a descubrir qué conocimientos técnicos necesito.»

La IA puede transformar una intención humana en una serie de problemas técnicos.

Y después puede ayudarnos a resolverlos.

Esto no elimina la necesidad de aprender.

Cambia aquello que necesitamos aprender.

## El jefe de proyecto y el desarrollador

Una de las metodologías más útiles consiste en separar funciones.

Podemos pedirle a una inteligencia artificial que asuma el papel de **jefe de proyecto**.

A otra podemos asignarle el papel de **desarrollador**.

El proceso puede funcionar así:

```text
Humanista
    ↓
Define objetivo
    ↓
IA — Jefe de proyecto
    ↓
Diseña solución
    ↓
Produce instrucciones técnicas
    ↓
IA — Desarrollador
    ↓
Implementa código
    ↓
IA — Jefe de proyecto
    ↓
Revisa implementación
```

Esto resuelve un problema importante.

El humanista puede no saber escribir directamente:

> "Modifica este endpoint, cambia este middleware y agrega esta validación..."

Pero sí puede explicar:

> «Quiero que cuando el usuario pulse este botón, el documento que está viendo sea enviado automáticamente al tutor.»

El jefe de proyecto puede transformar esa intención en instrucciones técnicas.

Después, el desarrollador puede implementar esas instrucciones.

El usuario no necesita conocer previamente todos los detalles técnicos.

Necesita ser capaz de describir con claridad el resultado que quiere obtener y evaluar si el resultado efectivamente lo consigue.

## La separación de roles

La separación de roles tiene una ventaja fundamental.

Reduce el riesgo de que una misma inteligencia artificial:

- diseñe una solución;
- escriba el código;
- evalúe su propio código;
- declare que todo está correcto.

Una IA que revisa su propia solución puede tender a considerarla razonable: se ha observado que los modelos de lenguaje pueden preferir los textos que ellos mismos generan frente a los escritos por otros (Panickssery, Bowman y Feng, 2024).

Separar las funciones permite introducir una cierta distancia crítica.

Esa distancia tiene un límite. Si el jefe de proyecto, el desarrollador y el auditor son el mismo modelo con instrucciones distintas, comparten sus sesgos y sus puntos ciegos, y separar los roles no equivale a tener perspectivas independientes. Conviene variar el modelo o el contexto que recibe cada rol y, sobre todo, contrastar con pruebas que se ejecuten en el mundo real. Este principio se desarrolla en «El Algoritmo del Cartero».

Por ejemplo:

### IA 1 — Jefe de proyecto

Su responsabilidad es:

- comprender el objetivo;
- analizar el problema;
- definir la arquitectura;
- establecer qué archivos deben modificarse;
- producir instrucciones técnicas;
- revisar el resultado.

### IA 2 — Desarrollador

Su responsabilidad es:

- interpretar las instrucciones;
- modificar los archivos;
- producir código;
- explicar los cambios realizados;
- informar posibles problemas.

### IA 3 — Auditor

Su responsabilidad es diferente.

No debe intentar construir la solución.

Debe preguntar:

- ¿las instrucciones fueron correctamente interpretadas?
- ¿el código cumple el objetivo?
- ¿existen errores?
- ¿se rompió alguna funcionalidad existente?
- ¿se respetaron los contratos?
- ¿se introdujo complejidad innecesaria?
- ¿el resultado es suficientemente bueno para continuar?

## No todas las IA deben buscar la perfección

Aquí aparece una cuestión especialmente importante.

Una inteligencia artificial puede ser extremadamente exigente cuando revisa código.

Puede encontrar:

- pequeñas inconsistencias;
- mejoras posibles;
- refactorizaciones;
- alternativas arquitectónicas;
- problemas hipotéticos;
- casos extremos.

Todas esas observaciones pueden ser técnicamente interesantes.

Pero eso no significa que todas sean importantes.

Existe una diferencia entre:

> «El código podría mejorarse.»

y:

> «El código no cumple su función.»

En un proyecto real, buscar permanentemente la solución perfecta puede impedir avanzar.

Por eso puede ser útil incorporar una tercera inteligencia artificial cuya función sea precisamente evaluar el criterio de suficiencia.

Podemos preguntarle:

> «¿Este problema impide continuar o es simplemente una mejora posible?»

De esta manera tenemos tres perspectivas:

```text
Jefe de proyecto
      ↓
¿qué necesitamos construir?

Desarrollador
      ↓
¿cómo podemos implementarlo?

Auditor
      ↓
¿funciona y cumple lo necesario?

Evaluador de suficiencia
      ↓
¿necesitamos corregirlo ahora o podemos continuar?
```

La pregunta no siempre es:

> «¿Es perfecto?»

Puede ser:

> «¿Es suficientemente bueno para el siguiente paso?»

*Continúa en: «Desarrollo con un equipo de inteligencias artificiales (2/4)».*

</div>

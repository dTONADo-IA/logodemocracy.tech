---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "8. Crear tu primer proyecto con inteligencia artificial (1/4)"
tags:
- alfabetizacion-digital
- desarrollo
- inteligencia-artificial
- desarrollo-web
- html
- css
- javascript
- termux
- github
- render
- api
- google-cloud
- cli
- copiloto
- humanidades-digitales
---
<div align="justify">

# Crear tu primer proyecto con inteligencia artificial

### Idea central

No necesitas aprender primero todo lo necesario para desarrollar software.

Puedes comenzar con una idea y aprender, paso a paso, las herramientas que necesitas para convertirla en algo que funciona.

Este ejercicio propone hacer exactamente eso:

> **Construir y publicar un sitio web utilizando inteligencia artificial como copiloto.**

Durante el proceso aprenderás a utilizar una terminal, crear archivos, escribir código, utilizar Git, guardar versiones en GitHub, desplegar una aplicación en Render, conectarla con una API de inteligencia artificial y utilizar servicios de Google Cloud.

Pero esas herramientas no serán el objetivo principal.

El objetivo será **construir algo**.

La tecnología aparecerá en el camino porque la necesitas para avanzar.

---

## El desafío

Imagina que tienes una idea para una herramienta digital.

Puede ser algo muy sencillo:

- una herramienta educativa;
- una calculadora;
- un pequeño juego;
- un formulario;
- una herramienta para estudiar;
- un generador de textos;
- una aplicación para resolver un problema cotidiano;
- una herramienta para organizar información;
- una interfaz para conversar con una inteligencia artificial.

No importa demasiado cuál sea la idea.

Lo importante es que tenga una característica:

> **debe poder convertirse progresivamente en una aplicación que funcione.**

No vamos a comenzar aprendiendo programación.

Vamos a comenzar preguntándonos:

> **¿Qué quiero construir?**

Y luego iremos aprendiendo lo necesario para construirlo.

---

## Una oportunidad para experimentar

Desarrollar tecnología puede implicar costos.

Necesitamos servidores, almacenamiento, procesamiento, APIs y, cuando utilizamos inteligencia artificial, acceso a modelos que requieren infraestructura informática.

Google Cloud dispone de programas de crédito promocional para nuevos usuarios y proyectos elegibles. Cuando una cuenta dispone de créditos, estos pueden utilizarse para experimentar con determinados servicios de infraestructura y de inteligencia artificial sin tener que asumir inmediatamente todo el costo de utilización.

Las condiciones de estas promociones pueden cambiar y dependen de la cuenta y del programa vigente.

Por eso, antes de comenzar, revisa las condiciones actuales de tu cuenta.

La idea de este ejercicio es aprovechar esa oportunidad para hacer algo concreto:

> **utilizar infraestructura real para desarrollar y publicar tu primera aplicación con ayuda de inteligencia artificial.**

No se trata solamente de probar una IA.

Se trata de descubrir que puedes pasar de:

**una idea**

a

**un proyecto**

y finalmente a

**una aplicación accesible por Internet.**

---

## Cómo vamos a trabajar

Durante todo el ejercicio utilizaremos inteligencia artificial como copiloto.

Esto significa que no esperamos que la persona conozca previamente todas las herramientas.

Cuando aparezca algo que no comprendemos, podemos preguntar.

Cuando aparezca un error, podemos investigarlo.

Cuando necesitemos un comando, podemos solicitarlo.

Cuando necesitemos comprender un archivo, podemos pedir una explicación.

Cuando necesitemos implementar una función, podemos solicitar ayuda.

Pero existe una regla fundamental:

> **La inteligencia artificial puede ayudarnos a construir. Nosotros seguimos siendo responsables de comprender qué estamos construyendo.**

Por eso trabajaremos de manera progresiva.

Cada paso tendrá:

1. una meta;
2. acciones concretas;
3. un resultado observable;
4. un prompt para trabajar con inteligencia artificial.

---

## Paso 1 — Decide qué quieres construir

### Objetivo

Transformar una idea general en una primera descripción de una aplicación.

No necesitamos todavía saber cómo programarla.

Necesitamos saber qué queremos que haga.

### Acciones

1. Elige un problema sencillo que quieras resolver.
2. Imagina una aplicación que pueda ayudar a resolverlo.
3. Describe qué debería poder hacer.
4. Decide quién utilizaría esa aplicación.
5. Escribe una descripción breve de tu idea.

Por ejemplo:

> Quiero crear una página que permita a un estudiante ingresar un concepto y recibir una explicación sencilla acompañada de ejemplos.

Todavía no sabemos cómo hacerlo.

No importa.

Tenemos algo mucho más importante:

**una intención.**

### Prompt de aprendizaje

```text
Quiero desarrollar mi primer proyecto tecnológico utilizando inteligencia artificial como copiloto.

Mi idea es:

[ESCRIBE AQUÍ TU IDEA]

Actúa como jefe de proyecto y ayúdame a transformar esta idea en una especificación inicial muy sencilla.

No escribas código todavía.

Ayúdame a identificar:

1. cuál es el problema que quiero resolver;
2. quién utilizaría la aplicación;
3. qué debería poder hacer;
4. cuál sería la funcionalidad mínima que permitiría considerar que el proyecto funciona;
5. qué podríamos agregar posteriormente.

Estoy aprendiendo desarrollo tecnológico y no soy programador profesional.

Explícame los conceptos técnicos cuando aparezcan y evita asumir conocimientos que todavía no tengo.
```

### Resultado

Al terminar este paso deberías tener una descripción clara de tu proyecto.

Todavía no has programado.

Pero ya has comenzado a desarrollar.

---

## Paso 2 — Abre tu espacio de desarrollo con Termux

### Objetivo

Aprender a interactuar directamente con el sistema mediante una terminal.

No necesitas memorizar muchos comandos.

Necesitas comenzar a comprender qué estás haciendo.

### Acciones

Abre Termux y aprende a realizar algunas operaciones básicas. Si todavía no lo tienes, conviene instalarlo desde F-Droid o GitHub, que son las fuentes que recomienda el propio proyecto; la versión de Google Play tiene limitaciones y no puede mezclarse con la de F-Droid.

Las operaciones son:

- comprobar dónde estás;
- listar archivos;
- crear una carpeta;
- entrar en una carpeta;
- volver a la carpeta anterior;
- crear archivos;
- consultar información.

Por ejemplo:

```text
pwd
```

permite saber dónde estamos.

```text
ls
```

permite observar qué existe en el lugar actual.

```text
mkdir mi-proyecto
```

crea una carpeta.

```text
cd mi-proyecto
```

entra en ella.

La terminal deja de ser una pantalla misteriosa.

Comienza a convertirse en nuestro espacio de trabajo.

### Prompt de aprendizaje

```text
Quiero aprender a utilizar Termux como espacio de desarrollo.

Actúa como mi profesor de terminal.

Estoy comenzando desde cero y quiero aprender haciendo.

Necesito crear una carpeta para mi primer proyecto y aprender a:

1. saber dónde estoy;
2. listar archivos;
3. crear una carpeta;
4. entrar en una carpeta;
5. salir de una carpeta;
6. crear archivos;
7. consultar información básica.

Dame los comandos uno por uno.

Después de cada comando explícame brevemente:

· qué hace;
· qué debería aparecer;
· qué significa el resultado.

No me entregues todos los comandos de una sola vez. Quiero avanzar paso a paso y comprobar cada resultado antes de continuar.
```

### Resultado

Ahora tienes una carpeta que representa físicamente tu proyecto.

La idea comienza a tener una existencia concreta.

---

*Continúa en: «Crear tu primer proyecto con inteligencia artificial (2/4)».*

</div>

---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "5. Crear con IA: del texto al proyecto (1/4)"
tags:
- alfabetizacion-digital
- desarrollo
- inteligencia-artificial
- programacion
- codigo
- algoritmos
- proyectos
- colaboracion
- documentacion
- humanidades-digitales
---
<div align="justify">

# Crear con IA: del texto al proyecto

## Pregunta central

¿Cómo podemos transformar una idea expresada en lenguaje humano en un proyecto tecnológico real utilizando inteligencia artificial?

## Idea central

Crear con inteligencia artificial no consiste simplemente en pedirle a una IA que escriba código.

Entre una idea y una aplicación funcionando existe una cadena de transformaciones.

Una persona puede comenzar diciendo:

> «Quiero crear una herramienta que ayude a las personas a aprender.»

Pero una aplicación necesita algo mucho más concreto.

Necesita:

- objetivos;
- funcionalidades;
- datos;
- archivos;
- algoritmos;
- código;
- interfaces;
- servicios;
- pruebas;
- documentación;
- infraestructura.

La inteligencia artificial puede ayudarnos a recorrer ese camino.

Pero para hacerlo necesitamos aprender a transformar progresivamente una idea abstracta en instrucciones concretas, después en código y finalmente en un sistema que pueda ser ejecutado por un computador.

Podemos representar el proceso así:

```text
idea
  ↓
problema
  ↓
funcionalidades
  ↓
diseño
  ↓
algoritmos
  ↓
código
  ↓
prueba
  ↓
corrección
  ↓
integración
  ↓
aplicación
```

La idea fundamental es sencilla:

Crear con IA significa aprender a traducir progresivamente una intención humana en un sistema que una máquina pueda ejecutar.

## De la idea al problema

Una de las primeras dificultades al desarrollar es que normalmente comenzamos con una idea demasiado grande.

Por ejemplo:

> «Quiero crear una plataforma educativa con inteligencia artificial.»

Eso todavía no es una especificación técnica.

Necesitamos comenzar a preguntar:

- ¿Qué problema queremos resolver?
- ¿Para quién?
- ¿Qué debería poder hacer el usuario?
- ¿Qué debería ocurrir cuando el usuario realiza determinada acción?
- ¿Qué información necesita el sistema?
- ¿Qué resultado esperamos obtener?

La IA puede ayudarnos a transformar una idea general en preguntas más concretas.

Por ejemplo:

```text
Idea:
crear una plataforma educativa.

Problema:
los usuarios necesitan aprender conceptos
complejos de manera personalizada.

Función:
el usuario puede seleccionar un documento.

Acción:
el sistema analiza el documento.

Resultado:
el tutor genera una pregunta adaptada
al nivel del usuario.
```

La idea empieza a convertirse en comportamiento.

## Una aplicación es un conjunto de comportamientos

Cuando utilizamos una aplicación normalmente vemos una interfaz.

- Un botón.
- Una pantalla.
- Un formulario.
- Un menú.

Pero detrás de cada elemento existe algún comportamiento.

Si presionamos:

`[Enviar]`

pueden ocurrir muchas cosas.

El navegador puede:

- recoger los datos;
- transformarlos;
- enviarlos al servidor;
- esperar una respuesta;
- recibir información;
- procesarla;
- mostrarla al usuario.

Por eso una aplicación puede entenderse como un conjunto de comportamientos coordinados.

Podemos comenzar a pensar:

> «¿Qué debería ocurrir?»

antes de pensar:

> «¿Qué código necesito escribir?»

Esta diferencia es fundamental.

## ¿Qué es un algoritmo?

Antes del código aparece otro concepto importante:

el algoritmo.

Un algoritmo es una secuencia definida de pasos para resolver un problema o producir un resultado.

No necesitamos comenzar con matemáticas complejas.

Podemos pensar en una receta.

Por ejemplo:

1. Recibir un número.
2. Comprobar si es mayor que 10.
3. Si es mayor que 10, mostrar "alto".
4. Si no, mostrar "bajo".

Eso ya describe un algoritmo.

El algoritmo expresa la lógica.

El código expresa esa lógica en un lenguaje que el computador puede ejecutar.

Por eso podemos distinguir:

```text
problema
   ↓
algoritmo
   ↓
código
   ↓
ejecución
```

La inteligencia artificial puede ayudarnos a pasar de un nivel al siguiente.

## El algoritmo no es el código

Esta distinción es especialmente importante para un humanista.

Podemos explicar una solución sin saber programarla.

Por ejemplo:

> «Necesito que el sistema reciba una lista de documentos, los ordene por fecha y muestre primero los más recientes.»

Eso contiene una lógica.

La IA puede ayudarnos a convertirla en un algoritmo:

1. Recibir los documentos.
2. Obtener la fecha de cada documento.
3. Comparar las fechas.
4. Ordenar de mayor a menor.
5. Mostrar los documentos.

Después puede convertir ese algoritmo en código.

Por ejemplo:

```js
documents.sort((a, b) => b.date - a.date);
```

El código es la implementación concreta de una lógica.

Comprender esta diferencia permite conversar con una IA incluso antes de saber programar.

## El código es una forma de dar instrucciones

Podemos pensar el código como un lenguaje mediante el cual expresamos instrucciones que un computador puede ejecutar.

Por ejemplo:

```js
const nombre = "Ana";
console.log(nombre);
```

Aquí estamos diciendo, aproximadamente:

> «Guarda el texto "Ana" en una variable llamada nombre y después muéstralo.»

El código no es magia.

Es una forma estructurada de expresar operaciones.

Esta idea es importante porque permite cambiar nuestra relación psicológica con la programación.

No necesitamos comenzar pensando:

> «Tengo que aprender un idioma completamente desconocido.»

Podemos comenzar pensando:

> «Tengo que aprender cómo expresar determinadas instrucciones de manera que el computador pueda ejecutarlas.»

La inteligencia artificial puede ayudarnos con esa traducción.

## Hablar con la IA antes de escribir código

Una de las mejores prácticas para comenzar un desarrollo consiste en no pedir inmediatamente:

> «Escribe el código.»

Es preferible comenzar preguntando:

> «Ayúdame a diseñar la solución.»

Podemos pedirle a la IA que nos ayude a identificar:

- el problema;
- las funcionalidades;
- los componentes;
- los datos necesarios;
- los algoritmos;
- los archivos;
- las dependencias;
- las pruebas.

Esto permite construir primero un mapa.

Después podemos pedir:

> «Ahora transforma esta solución en instrucciones técnicas.»

Y solamente después:

> «Implementa estas instrucciones.»

El proceso se vuelve:

```text
idea
 ↓
conversación
 ↓
diseño
 ↓
instrucciones
 ↓
código
```

Esto reduce considerablemente la posibilidad de construir algo que no sabemos por qué existe.

## Del texto a los archivos

Una idea comienza siendo texto.

Pero un proyecto necesita estructura.

Por ejemplo:

```text
mi-proyecto/
├── index.html
├── styles.css
├── app.js
├── README.md
└── docs/
    ├── arquitectura.md
    └── contrato.md
```

Cada archivo cumple una función.

Podemos pedirle a una IA:

> «A partir de esta especificación, propón una estructura inicial de archivos.»

La IA puede ayudarnos a diseñar esa estructura.

Después podemos construir cada pieza progresivamente.

Esto es importante:

No necesitamos construir todo el proyecto de una sola vez.

Podemos construirlo por piezas.

*Continúa en: «Crear con IA: del texto al proyecto (2/4)».*

</div>

---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "5. Crear con IA: del texto al proyecto (3/4)"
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

# Crear con IA: del texto al proyecto — parte 3 de 4

*Viene de: «Crear con IA: del texto al proyecto (2/4)».*

## Probar antes de seguir

Un error común consiste en construir muchas cosas antes de comprobar si las primeras funcionan.

Es mejor utilizar ciclos cortos:

```text
construir
   ↓
probar
   ↓
observar
   ↓
corregir
   ↓
volver a probar
```

Por ejemplo:

> «Primero hagamos que el botón funcione.»

Después:

> «Ahora hagamos que envíe los datos.»

Después:

> «Ahora mostremos la respuesta.»

Después:

> «Ahora agreguemos manejo de errores.»

Cada etapa agrega complejidad de manera controlada.

## Los errores forman parte del desarrollo

Cuando aparece:

`404`

no significa simplemente:

> «Algo salió mal.»

Significa que tenemos información.

Podemos preguntar:

> «¿Qué significa este 404 en este contexto?»

Si aparece:

`500`

podemos preguntar:

> «¿Qué parte del servidor produjo este error?»

Si aparece:

`SyntaxError`

podemos preguntar:

> «¿Qué parte del código tiene un problema de sintaxis?»

La IA puede ayudarnos a interpretar estos mensajes.

Pero debemos aprender a entregar el contexto adecuado:

1. qué estábamos intentando hacer;
2. qué comando ejecutamos;
3. qué ocurrió;
4. qué error apareció;
5. qué código está relacionado.

La calidad de la ayuda depende en gran medida de la calidad del contexto.

## Pedir código a una IA de manera útil

Una petición vaga puede producir una respuesta vaga.

En lugar de:

> «Hazme una aplicación.»

podemos decir:

> «Quiero construir una aplicación web sencilla. El usuario debe poder cargar un documento, enviarlo a un backend y recibir una respuesta generada por un modelo de IA. Primero quiero definir la arquitectura. No escribas código todavía.»

Después:

> «Ahora propón la estructura de archivos.»

Después:

> «Ahora define el contrato entre frontend y backend.»

Después:

> «Ahora genera solamente el archivo app.js.»

Después:

> «Explícame qué hace cada bloque antes de continuar.»

La IA deja de ser solamente un generador.

Se convierte en una compañera de construcción.

## El prompt como instrucción de trabajo

En este punto podemos comprender mejor qué es un buen prompt.

No necesariamente es una frase ingeniosa.

Puede ser un documento de trabajo.

Por ejemplo:

```text
ROL:
Actúa como desarrollador frontend.

OBJETIVO:
Implementar el botón "Profundizar".

CONTEXTO:
El documento activo ya está cargado en la aplicación.

CONTRATO:
El backend recibe { text, userId }.

RESTRICCIONES:
No modificar el sistema de selección de archivos.

TAREA:
Modificar únicamente archive.js.

RESULTADO ESPERADO:
Al pulsar "Profundizar", utilizar automáticamente
el documento actualmente cargado.

ANTES DE ESCRIBIR:
Explica qué vas a modificar.
```

Este tipo de instrucción reduce la ambigüedad.

La IA recibe:

- rol;
- objetivo;
- contexto;
- contrato;
- restricciones;
- tarea;
- resultado esperado.

Eso se parece mucho más a una orden de trabajo que a una pregunta.

## Del proyecto grande al siguiente paso

Un proyecto puede ser enorme.

Pero la siguiente acción puede ser pequeña.

Podemos tener como objetivo:

> «Construir una plataforma educativa.»

Pero el siguiente paso puede ser:

> «Crear una página que muestre el título del curso.»

Después:

> «Agregar una lista de documentos.»

Después:

> «Permitir abrir un documento.»

Después:

> «Agregar el botón Profundizar.»

Después:

> «Conectar el botón con el backend.»

El desarrollo aparece como una secuencia de pequeños pasos.

Esto reduce la sensación de estar frente a una montaña imposible.

## La IA puede construir, pero nosotros debemos conducir

Una IA puede escribir cientos de líneas de código en segundos.

Eso no significa que debamos pedírselas.

A veces la mejor instrucción es:

> «No escribas todavía. Ayúdame a pensar.»

Después:

> «Ahora propón una solución.»

Después:

> «Ahora divídela en tareas.»

Después:

> «Implementemos solamente la primera.»

Este orden es importante.

La velocidad de generación de la IA puede ser mucho mayor que nuestra capacidad para comprender lo generado.

Por eso debemos controlar la velocidad del proceso.

## El tamaño de nuestra comprensión

Existe una regla pedagógica importante:

No deberíamos avanzar mucho más rápido de lo que podemos comprender.

Si una IA genera 2.000 líneas de código y nosotros no sabemos qué hacen, hemos producido código, pero no necesariamente hemos aprendido.

En cambio, si genera 50 líneas, las revisamos, las ejecutamos, comprendemos su función y después agregamos otras 50, nuestro conocimiento crece junto con el proyecto.

El objetivo no es solamente terminar.

Es aprender a construir.

## Una metodología práctica

Podemos resumir el proceso de creación con IA en diez pasos:

1. **Expresar.** Describe la idea en lenguaje humano.
2. **Delimitar.** Define qué problema concreto quieres resolver.
3. **Descomponer.** Divide el problema en funcionalidades pequeñas.
4. **Diseñar.** Pide a la IA que proponga una arquitectura.
5. **Contratar.** Define cómo se comunicarán los diferentes componentes.
6. **Documentar.** Registra arquitectura, decisiones e intenciones importantes.
7. **Implementar.** Construye una pieza pequeña.
8. **Probar.** Comprueba que realmente funciona.
9. **Auditar.** Pide a otra IA que revise el resultado.
10. **Integrar.** Incorpora la pieza al sistema y continúa.

Podemos representarlo así:

```text
idea
 ↓
problema
 ↓
funcionalidad
 ↓
arquitectura
 ↓
contrato
 ↓
documentación
 ↓
código
 ↓
prueba
 ↓
auditoría
 ↓
integración
 ↓
siguiente funcionalidad
```

## Un ejemplo completo

Imaginemos que queremos construir una pequeña aplicación que permita conversar con un documento.

Comenzamos con una idea:

> «Quiero poder hacer preguntas sobre un documento.»

La convertimos en funcionalidades:

1. cargar documento;
2. mostrar documento;
3. escribir pregunta;
4. enviar pregunta;
5. recibir respuesta;
6. mostrar respuesta.

Después definimos componentes:

```text
navegador
    ↓
frontend
    ↓
backend
    ↓
modelo de IA
```

Definimos un contrato:

```json
{
  "document": "...",
  "question": "..."
}
```

y una respuesta:

```json
{
  "answer": "..."
}
```

Después creamos la estructura:

```text
document-chat/
├── index.html
├── styles.css
├── app.js
├── server.js
└── docs/
    ├── arquitectura.md
    └── contrato.md
```

Construimos primero la interfaz.

La probamos.

Después construimos el backend.

Lo probamos.

Después conectamos ambos.

Lo probamos nuevamente.

Finalmente conectamos el modelo de IA.

Cada paso produce algo observable.

Así una idea termina convirtiéndose en un sistema.

*Continúa en: «Crear con IA: del texto al proyecto (4/4)».*

</div>

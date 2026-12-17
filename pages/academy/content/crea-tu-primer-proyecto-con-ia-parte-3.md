---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "8. Crear tu primer proyecto con inteligencia artificial (3/4)"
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

# Crear tu primer proyecto con inteligencia artificial — parte 3 de 4

*Viene de: «Crear tu primer proyecto con inteligencia artificial (2/4)».*

## Paso 8 — Conecta tu aplicación con una inteligencia artificial

### Objetivo

Ahora vamos a incorporar inteligencia artificial dentro del proyecto.

Hasta este momento utilizamos IA para ayudarnos a desarrollar.

Ahora la IA también será parte de la aplicación que estamos construyendo.

Esta diferencia es fundamental.

```text
IA como copiloto
↓
nos ayuda a construir

IA como componente
↓
forma parte de lo que construimos
```

### Acciones

Dependiendo del proyecto elegido, podremos:

- crear o utilizar un proyecto en Google Cloud;
- revisar los créditos disponibles;
- configurar la facturación necesaria;
- habilitar el servicio correspondiente;
- configurar la autenticación;
- obtener acceso a una API;
- realizar una primera solicitud;
- recibir una respuesta;
- mostrar esa respuesta dentro de nuestra aplicación.

En este paso aparecerán conceptos como:

- API;
- autenticación;
- credenciales;
- permisos;
- variables de entorno;
- cuotas;
- costos.

**Una advertencia importante sobre las claves.** Una clave de API nunca debe escribirse en el código que se ejecuta en el navegador (el HTML, el CSS o el JavaScript del sitio), porque cualquier persona puede verla al inspeccionar la página. Las llamadas a la API deben pasar por un servidor propio que guarde la clave en una variable de entorno. Si tu proyecto es solo un sitio estático, necesitarás agregar esa pieza intermedia. Pídele a la IA que te ayude a diseñarla.

No necesitamos aprenderlos todos de una vez.

Los iremos comprendiendo porque necesitamos utilizarlos.

### Prompt de aprendizaje

```text
Quiero conectar mi aplicación web con un servicio de inteligencia artificial mediante una API.

Estoy aprendiendo desarrollo y necesito que me guíes paso a paso.

Mi proyecto está actualmente:

· desarrollado localmente;
· versionado con Git;
· alojado en GitHub;
· desplegado en Render.

Quiero utilizar Google Cloud y los servicios de inteligencia artificial disponibles para mi cuenta.

Primero ayúdame a determinar:

1. qué servicio necesito;
2. qué debo configurar;
3. qué credenciales o permisos necesito;
4. qué información debe mantenerse privada;
5. cómo utilizar variables de entorno;
6. cómo realizar una primera solicitud a la API;
7. cómo recibir la respuesta;
8. cómo mostrarla en mi aplicación.

No inventes configuraciones.

Antes de cada paso, dime qué estamos intentando conseguir y por qué.

Cuando necesitemos utilizar la terminal o una CLI, dame el comando exacto y explícame qué hace.
```

### Resultado

Tu sitio comienza a comunicarse con una inteligencia artificial.

La aplicación ya no solamente presenta información.

Ahora puede procesar una solicitud y recibir una respuesta de un modelo de IA.

---

## Paso 9 — Desarrolla una funcionalidad propia con IA como copiloto

### Objetivo

Ahora comienza la parte más importante del ejercicio.

Hasta este momento hemos seguido un camino relativamente definido.

Ahora debes decidir qué quieres que haga tu aplicación.

La IA será tu copiloto.

Tú defines la intención.

La inteligencia artificial ayuda a traducir esa intención en decisiones técnicas y código.

### Acciones

1. Decide una nueva funcionalidad.
2. Explícala en lenguaje natural.
3. Pide a la IA que transforme tu idea en una especificación.
4. Pide que identifique los archivos que será necesario modificar.
5. Pide instrucciones técnicas.
6. Implementa los cambios.
7. Prueba la funcionalidad.
8. Lee los errores.
9. Corrige.
10. Guarda una nueva versión con Git.
11. Súbela a GitHub.
12. Despliega nuevamente.

Podemos representar el proceso así:

```text
idea
↓
especificación
↓
instrucciones
↓
código
↓
prueba
↓
error
↓
corrección
↓
Git
↓
GitHub
↓
Render
```

Este ciclo puede repetirse muchas veces.

Y precisamente ahí comienza el verdadero desarrollo.

### Prompt de aprendizaje

```text
Quiero desarrollar una nueva funcionalidad para mi aplicación.

La funcionalidad que quiero es:

[DESCRIBE AQUÍ TU IDEA]

Actúa como mi copiloto de desarrollo.

No quiero que simplemente escribas código.

Quiero que me ayudes a desarrollar la funcionalidad siguiendo este proceso:

1. comprender mi intención;
2. convertirla en una especificación técnica;
3. identificar qué archivos deben modificarse;
4. explicar qué debería cambiar en cada archivo;
5. proponer una implementación sencilla;
6. escribir únicamente el código necesario;
7. indicarme cómo probarlo;
8. ayudarme a interpretar los errores;
9. corregirlos si aparecen.

Mantén el código modular, corto y fácil de revisar.

No reescribas archivos completos si solamente necesitamos modificar una pequeña parte.

Incluye comentarios breves en los bloques importantes.

No agregues funcionalidades que no te haya solicitado.

Antes de modificar el código, explícame qué vamos a hacer y espera mi confirmación.
```

### Resultado

Ahora estás desarrollando una funcionalidad propia.

La inteligencia artificial ya no es solamente una herramienta que responde preguntas.

Se convierte en un copiloto dentro de un proceso de desarrollo.

---

## Paso 10 — Publica tu primera aplicación

### Objetivo

Cerrar el ciclo completo.

Ya no estamos aprendiendo herramientas aisladamente.

Estamos integrándolas.

### Acciones

Antes de publicar la versión final:

1. prueba la aplicación;
2. comprueba las funcionalidades principales;
3. revisa los errores;
4. verifica que no existan credenciales expuestas;
5. guarda una versión estable con Git;
6. sube la versión a GitHub;
7. despliega nuevamente en Render;
8. abre la URL pública;
9. prueba la aplicación desde otro dispositivo;
10. comparte el resultado con otra persona.

La secuencia completa es:

```text
IDEA
↓
TERMUX
↓
ARCHIVOS
↓
HTML + CSS + JAVASCRIPT
↓
GIT
↓
GITHUB
↓
RENDER
↓
API
↓
GOOGLE CLOUD
↓
INTELIGENCIA ARTIFICIAL
↓
APLICACIÓN
↓
USUARIO
```

Y detrás de todo esto existe un proceso mucho más importante:

```text
pregunta
↓
idea
↓
acción
↓
resultado
↓
error
↓
interpretación
↓
corrección
↓
aprendizaje
↓
nueva acción
```

---

## Lo que acabas de aprender

Es posible que al comenzar hayas pensado que este ejercicio consistía en aprender:

- Termux;
- Git;
- GitHub;
- Render;
- HTML;
- CSS;
- JavaScript;
- APIs;
- Google Cloud;
- inteligencia artificial.

Pero ese no era realmente el objetivo.

El objetivo era experimentar un proceso completo de desarrollo.

Ahora sabes que una aplicación puede comenzar con una idea expresada en lenguaje natural.

Esa idea puede transformarse en una especificación.

La especificación puede convertirse en código.

El código puede organizarse en archivos.

Los archivos pueden versionarse.

Las versiones pueden almacenarse en GitHub.

El proyecto puede desplegarse en un servidor.

El servidor puede comunicarse con una API.

La API puede conectarse con un modelo de inteligencia artificial.

Y todo ese sistema puede terminar convertido en una aplicación que otra persona puede utilizar.

---

*Continúa en: «Crear tu primer proyecto con inteligencia artificial (4/4)».*

</div>

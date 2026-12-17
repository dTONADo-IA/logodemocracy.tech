---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "5. Crear con IA: del texto al proyecto (2/4)"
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

# Crear con IA: del texto al proyecto — parte 2 de 4

*Viene de: «Crear con IA: del texto al proyecto (1/4)».*

## Los códigos conversan entre sí

Una aplicación rara vez consiste en un único archivo.

Normalmente existen diferentes componentes.

Por ejemplo:

```text
frontend
   ↓
API
   ↓
backend
   ↓
base de datos
```

Cada componente realiza una tarea.

Pero además necesita comunicarse con los demás.

El frontend puede enviar:

```json
{
  "text": "Hola"
}
```

El backend puede responder:

```json
{
  "response": "Hola. ¿En qué puedo ayudarte?"
}
```

Para que esto funcione, ambos componentes deben respetar determinadas reglas.

Aquí aparece un concepto que desarrollaremos a fondo en «Desarrollo con un equipo de inteligencias artificiales»: el contrato.

El contrato define cómo conversan las diferentes partes del sistema.

## El contrato como idioma común

Imaginemos que una IA desarrolla el frontend y otra desarrolla el backend.

Si no tienen un acuerdo, una puede construir:

`POST /api/message`

mientras la otra espera:

`POST /api/chat`

Una puede enviar:

```json
{
  "text": "..."
}
```

y la otra esperar:

```json
{
  "message": "..."
}
```

El código puede estar perfectamente escrito en ambos lados.

Pero el sistema no funcionará.

El problema es que no están hablando el mismo idioma.

Por eso debemos documentar:

- nombres;
- formatos;
- endpoints;
- parámetros;
- respuestas;
- errores;
- versiones.

El contrato permite que diferentes partes puedan desarrollarse de manera relativamente independiente y aun así conversar.

## Construir por bloques

Una recomendación fundamental cuando trabajamos con IA es evitar construir archivos gigantescos o bloques enormes de código sin necesidad.

Es preferible construir componentes relativamente pequeños.

Por ejemplo:

```text
autenticacion.js
usuarios.js
documentos.js
chat.js
api.js
```

en lugar de concentrar toda la lógica en un único archivo gigantesco.

Esto tiene varias ventajas.

Un bloque pequeño:

- es más fácil de comprender;
- es más fácil de probar;
- es más fácil de modificar;
- es más fácil de explicar;
- es más fácil de revisar por una IA;
- permite localizar errores con mayor precisión.

La modularidad no solamente beneficia al programador.

También beneficia a la inteligencia artificial que está colaborando con nosotros.

## La regla del cambio pequeño

Cuando estamos desarrollando con IA, una práctica especialmente útil consiste en realizar cambios pequeños.

En lugar de pedir:

> «Reescribe toda la aplicación y agrega autenticación, pagos, perfiles, inteligencia artificial y panel administrativo.»

podemos dividir:

1. Crear autenticación.
2. Probar autenticación.
3. Integrar perfiles.
4. Probar perfiles.
5. Crear panel.
6. Probar panel.

Cada modificación produce un nuevo estado del sistema.

Si algo deja de funcionar, sabemos aproximadamente dónde buscar.

Esto también permite utilizar Git para conservar la historia.

## Código corto y revisable

El código no debería ser innecesariamente largo.

Cuando un bloque contiene demasiadas responsabilidades, se vuelve difícil saber qué está haciendo.

Por ejemplo, una función que:

- consulta una base de datos;
- valida al usuario;
- transforma datos;
- genera una respuesta;
- registra errores;
- envía un correo;

puede funcionar.

Pero también puede resultar difícil de comprender y modificar.

Es preferible separar responsabilidades cuando tenga sentido:

```text
validarUsuario()
      ↓
obtenerDatos()
      ↓
transformarDatos()
      ↓
generarRespuesta()
```

Esto permite que cada pieza pueda ser revisada individualmente.

La pregunta no es:

> «¿Cuánto código puedo escribir?»

Sino:

> «¿Cómo puedo construir algo suficientemente pequeño para comprenderlo y mantenerlo?»

## Los comentarios explican el código

Los comentarios cumplen una función especialmente importante cuando trabajamos con IA.

Podemos escribir:

```js
// Verificamos que el usuario tenga una sesión activa
// antes de permitir el acceso al documento.
if (user.isAuthenticated) {
    openDocument();
}
```

El comentario no cambia el funcionamiento del programa.

Pero explica la intención.

Esto es especialmente útil cuando una IA vuelve a revisar el código semanas después.

Puede observar:

`if (user.isAuthenticated)`

y comprender qué hace.

Pero el comentario puede explicar:

por qué esa condición es necesaria.

Por eso es recomendable utilizar comentarios para explicar:

- intención;
- decisiones;
- restricciones;
- comportamientos no evidentes;
- razones para mantener determinada lógica.

No es necesario comentar cada línea.

Un buen comentario explica aquello que no resulta evidente solamente leyendo el código.

## Código que se puede leer

Una aplicación no solamente debe poder ejecutarse.

También debería poder ser comprendida.

Por eso importa:

- utilizar nombres claros;
- separar responsabilidades;
- evitar funciones innecesariamente largas;
- mantener estructuras coherentes;
- comentar decisiones importantes;
- documentar contratos.

Por ejemplo:

`const usuarioActual = obtenerUsuarioActual();`

es más comprensible que:

`const x = getData();`

El código se convierte así en una forma de comunicación entre personas y máquinas.

Y, en un proyecto asistido por IA, también entre diferentes inteligencias artificiales.

## La memoria externa del proyecto

Como vimos anteriormente, una IA puede perder contexto.

Por eso el proyecto necesita memoria fuera de la conversación.

Podemos utilizar:

```text
/docs
    arquitectura.md
    contrato.md
    decisiones.md
    instrucciones.md
    modulo-usuarios.md
```

Estos documentos permiten reconstruir el contexto.

Podemos decirle a una nueva IA:

> «Lee primero arquitectura.md y contrato.md. Después revisa modulo-usuarios.md. No modifiques nada todavía. Explícame cómo entiendes el sistema.»

Esto es muy diferente de comenzar una conversación desde cero.

La documentación se convierte en una especie de memoria externa compartida.

## Un documento por cada decisión importante

No todo necesita ser documentado.

Pero algunas decisiones deberían quedar registradas.

Por ejemplo:

```text
Decisión:

El frontend no accederá directamente a la base de datos.

Motivo:

Toda operación pasará por el backend para centralizar
autenticación y control de permisos.
```

Esto puede evitar que una IA posterior proponga una solución incompatible.

La documentación permite decir:

> «No estamos empezando de cero. Ya existe una decisión.»

## El proyecto como conversación acumulativa

Podemos pensar el desarrollo asistido por IA como una conversación que se acumula en diferentes soportes.

Una parte está en la conversación con la IA; otra en los archivos; otra en Git; otra en los contratos; otra en la documentación; otra en las pruebas.

No necesitamos confiar en una única conversación para conservar toda la historia.

La conversación puede cambiar.

La documentación permanece.

*Continúa en: «Crear con IA: del texto al proyecto (3/4)».*

</div>

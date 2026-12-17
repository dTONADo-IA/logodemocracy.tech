---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "7. Desarrollo con un equipo de inteligencias artificiales (2/4)"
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

# Desarrollo con un equipo de inteligencias artificiales — parte 2 de 4

*Viene de: «Desarrollo con un equipo de inteligencias artificiales (1/4)».*

## El contrato entre inteligencias

Cuando varias inteligencias artificiales trabajan sobre un mismo proyecto aparece un problema fundamental:

necesitan compartir ciertas reglas.

Una IA puede recibir una instrucción.

Otra puede recibir otra.

Una tercera puede interpretar el proyecto de manera diferente.

Si cada una entiende el sistema de una manera distinta, pueden comenzar a producir código incompatible.

Aquí aparece el concepto de contrato.

Un contrato es un conjunto de acuerdos que establece cómo deben comportarse las diferentes partes de un sistema.

Puede especificar:

- nombres;
- estructuras;
- formatos;
- entradas;
- salidas;
- responsabilidades;
- versiones;
- interfaces;
- reglas que no deben modificarse.

Por ejemplo:

El frontend enviará:

```json
{
  "text": "...",
  "userId": "..."
}
```

El backend responderá:

```json
{
  "summary": "...",
  "level": "low"
}
```

Mientras todas las partes respeten ese acuerdo, pueden comunicarse.

Si una inteligencia cambia:

`summary`

por:

`resumen`

sin actualizar el resto del sistema, otra parte puede dejar de funcionar.

El problema no necesariamente está en el código.

Está en que se rompió el contrato.

## El contrato permite que los códigos conversen

Podemos pensar el contrato como un idioma común.

Imaginemos dos personas que deben trabajar juntas pero cada una utiliza palabras diferentes para referirse a las mismas cosas.

La coordinación se vuelve difícil.

En software ocurre algo parecido.

Un módulo puede decir:

`userId`

y otro esperar:

`user_id`

Un módulo puede devolver:

`report`

y otro esperar:

`result`

Un contrato establece:

> «Así nos vamos a comunicar.»

Por eso, cuando trabajamos con varias inteligencias artificiales, el contrato no es solamente una cuestión técnica.

Es también una herramienta cognitiva.

Permite mantener una representación común del sistema.

## El contrato como memoria externa

Aquí aparece otra dificultad fundamental de la inteligencia artificial.

Las inteligencias artificiales tienen límites respecto del contexto que pueden mantener disponible durante una interacción.

Una conversación puede crecer.

Un proyecto puede contener cientos de archivos.

Una sesión puede terminar.

Una nueva IA puede comenzar a trabajar sin conocer las decisiones anteriores.

Cuando falta contexto aparece un riesgo:

la IA puede comenzar a rellenar los espacios vacíos con suposiciones.

Puede inventar:

- nombres de archivos;
- estructuras;
- funciones;
- endpoints;
- comportamientos;
- decisiones arquitectónicas.

No necesariamente porque esté intentando engañarnos.

Simplemente no dispone de la información necesaria.

Por eso podemos utilizar documentos externos como una forma de memoria del proyecto.

Entre ellos, el contrato ocupa un lugar central.

## La memoria de trabajo y el contexto

Podemos imaginar que una IA trabaja con una determinada cantidad de información disponible en cada momento.

Si le mostramos:

- el objetivo;
- la arquitectura;
- el contrato;
- los archivos relevantes;
- las decisiones anteriores;

su capacidad para trabajar coherentemente aumenta.

Si eliminamos ese contexto, aumenta la posibilidad de que tenga que inferir cosas que nosotros ya habíamos decidido.

Por eso, una regla práctica es:

Si una decisión es importante, no confíes en que la IA la recordará indefinidamente.

Escríbela.

Si una regla es importante:

conviértela en un documento.

Si una estructura debe mantenerse:

conviértela en un contrato.

Si una función tiene una intención específica:

documenta esa intención.

La documentación se convierte así en una especie de memoria externa del proyecto.

## Los documentos también son parte del sistema

Cuando desarrollamos un proyecto con inteligencia artificial, los documentos no son necesariamente accesorios.

Pueden convertirse en parte de la infraestructura cognitiva del desarrollo.

Podemos tener, por ejemplo:

```text
/docs
   ├── arquitectura.md
   ├── contrato.md
   ├── decisiones.md
   ├── modulos.md
   ├── api.md
   └── instrucciones.md
```

Cada documento puede responder una pregunta diferente.

- **Arquitectura:** ¿Cómo está construido el sistema?
- **Contrato:** ¿Cómo deben comunicarse sus componentes?
- **Decisiones:** ¿Por qué se tomó determinada decisión?
- **Módulos:** ¿Qué responsabilidad tiene cada parte?
- **API:** ¿Qué entradas y salidas existen?
- **Instrucciones:** ¿Qué debe hacer la siguiente persona o IA?

Esto permite que una inteligencia artificial nueva pueda incorporarse al proyecto sin tener que reconstruir toda su historia desde cero.

## Documentar la intención del código

Existe otra forma de documentación especialmente importante.

No solamente debemos explicar:

> «¿Qué hace este código?»

También debemos explicar:

> «¿Por qué existe este código?»

Estas dos preguntas no son iguales.

Por ejemplo:

```js
if (user.isAuthenticated) {
    ...
}
```

Podemos documentar que este código:

> «comprueba si el usuario está autenticado.»

Pero también puede ser importante documentar:

> «Esta validación existe porque determinadas funciones solamente deben estar disponibles para usuarios autenticados.»

La segunda explicación contiene la intención.

Esto es importante porque una IA puede observar el código y concluir que una parte parece innecesaria.

Puede entonces eliminarla.

Pero si conoce la intención, puede comprender que esa parte cumple una función deliberada.

## El código puede sobrevivir; la intención puede desaparecer

Los proyectos evolucionan.

Una persona escribe código.

Después otra persona lo modifica.

Después una IA lo revisa.

Después otra IA lo refactoriza.

Con el tiempo puede ocurrir algo peligroso:

el código permanece, pero nadie recuerda por qué fue diseñado de esa manera.

Por eso es útil conservar tres niveles:

```text
¿Qué hace?
      ↓
¿Cómo lo hace?
      ↓
¿Por qué lo hace?
```

El primer nivel describe el comportamiento.

El segundo explica la implementación.

El tercero conserva la intención.

Los tres son útiles para trabajar con inteligencia artificial.

## La documentación reduce las alucinaciones

Cuando una IA no conoce algo, puede intentar inferirlo.

Si nosotros le entregamos información explícita, reducimos la necesidad de inferencia.

Por ejemplo, en lugar de decir:

> «Modifica el sistema de autenticación.»

podemos entregarle:

```text
Contrato de autenticación v1.2

1. El usuario se identifica mediante userId.
2. El frontend nunca almacena la contraseña.
3. El backend valida la sesión.
4. El endpoint /api/auth devuelve...
5. No modificar estos nombres sin actualizar el contrato.
```

La IA tiene entonces menos espacio para inventar.

Esto no elimina completamente los errores.

Pero cambia las condiciones en las que trabaja.

La documentación funciona como una restricción sobre el espacio de posibles interpretaciones.

*Continúa en: «Desarrollo con un equipo de inteligencias artificiales (3/4)».*

</div>

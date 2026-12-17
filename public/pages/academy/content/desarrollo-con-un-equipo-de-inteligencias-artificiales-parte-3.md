---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "7. Desarrollo con un equipo de inteligencias artificiales (3/4)"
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

# Desarrollo con un equipo de inteligencias artificiales — parte 3 de 4

*Viene de: «Desarrollo con un equipo de inteligencias artificiales (2/4)».*

## La IA necesita contexto, pero el contexto debe estar organizado

No se trata simplemente de entregarle a la IA enormes cantidades de información.

Más contexto no siempre significa mejor contexto.

Un proyecto puede contener miles de líneas de código.

Entregar todo indiscriminadamente puede dificultar la tarea.

Necesitamos seleccionar:

- qué debe saber;
- qué no necesita saber;
- qué archivo debe modificar;
- qué contrato debe respetar;
- qué comportamiento no debe cambiar.

Por eso podemos pensar el contexto como una herramienta de diseño.

La pregunta no es:

> «¿Cómo le doy toda la información?»

Sino:

> «¿Cuál es la información mínima necesaria para que pueda tomar una buena decisión?»

## El protocolo de colaboración

Podemos convertir todo esto en un procedimiento.

1. **Definir el objetivo.** El humanista explica qué quiere conseguir.
2. **Consultar al jefe de proyecto.** La IA analiza el problema y propone una solución.
3. **Establecer o actualizar el contrato.** Se definen las reglas que las diferentes partes deberán respetar.
4. **Preparar el contexto.** Se entregan a la IA:
    - objetivo;
    - arquitectura relevante;
    - contrato;
    - archivos necesarios;
    - restricciones;
    - decisiones anteriores.
5. **Generar instrucciones técnicas.** El jefe de proyecto produce instrucciones concretas para el desarrollador.
6. **Implementar.** El desarrollador modifica el código.
7. **Auditar.** Otra IA revisa la implementación.
8. **Evaluar suficiencia.** Una IA independiente determina si las observaciones encontradas requieren acción inmediata.
9. **Probar.** El sistema se ejecuta.
10. **Documentar.** Las decisiones importantes se incorporan a los documentos del proyecto.
11. **Continuar.** El proyecto avanza hacia el siguiente problema.

Podemos representarlo así:

```text
intención humana
       ↓
jefe de proyecto
       ↓
contrato + instrucciones
       ↓
desarrollador
       ↓
código
       ↓
auditor
       ↓
evaluador de suficiencia
       ↓
prueba
       ↓
documentación
       ↓
nuevo contexto
       ↓
siguiente ciclo
```

## El humanista como director del sistema

Esta metodología cambia profundamente el papel del usuario.

El humanista no necesariamente se convierte en el programador principal.

Puede convertirse en el director del proceso de construcción.

Su responsabilidad consiste en mantener preguntas como:

- ¿Qué estamos intentando resolver?
- ¿Por qué lo estamos haciendo?
- ¿Qué parte del sistema estamos modificando?
- ¿Qué contrato debemos respetar?
- ¿Qué podría romperse?
- ¿Cómo sabemos que funciona?
- ¿Qué problema sigue después?

La IA aporta capacidades técnicas.

El humano aporta:

- propósito;
- criterio;
- contexto;
- prioridades;
- valores;
- decisiones.

La colaboración funciona cuando esas capacidades se complementan.

## Verificar no significa desconfiar de todo

Auditar una inteligencia artificial no significa asumir que todo lo que produce está mal.

Significa reconocer que puede equivocarse.

Una IA puede:

- interpretar mal una instrucción;
- inventar una función;
- utilizar una API incorrectamente;
- modificar un archivo equivocado;
- romper una dependencia;
- olvidar una restricción;
- asumir una decisión que nunca tomamos.

Por eso necesitamos verificación.

Pero tampoco debemos caer en el extremo contrario:

revisar infinitamente cada detalle hasta impedir que el proyecto avance.

La auditoría debe estar subordinada al objetivo.

## El criterio de suficiencia

Una pregunta especialmente útil durante el desarrollo es:

> «¿Qué necesitamos demostrar antes de continuar?»

Supongamos que estamos construyendo una función.

Podemos establecer:

Criterios para continuar:

- ✓ la función cumple el objetivo;
- ✓ no rompe las funciones existentes;
- ✓ respeta el contrato;
- ✓ pasa las pruebas;
- ✓ no introduce un problema de seguridad evidente.

Si esas condiciones se cumplen, podemos continuar.

Siempre será posible encontrar una mejora adicional.

Pero mejorar no es lo mismo que necesitar corregir.

El desarrollo requiere aprender a distinguir ambos casos.

## Diferentes inteligencias, diferentes perspectivas

Una de las ventajas de utilizar varias IA es que podemos pedirles que observen el mismo problema desde perspectivas diferentes.

Por ejemplo:

- **IA arquitecta:** «¿Esta solución es coherente con la arquitectura?»
- **IA desarrolladora:** «¿Cómo implementamos esta solución?»
- **IA auditora:** «¿Qué problemas tiene esta implementación?»
- **IA de seguridad:** «¿Qué vulnerabilidades podría introducir?»
- **IA de experiencia de usuario:** «¿Qué problemas podría encontrar el usuario?»
- **IA de suficiencia:** «¿Alguno de estos problemas impide continuar?»

No necesitamos utilizar todas siempre.

Lo importante es comprender el principio:

una misma solución puede ser evaluada desde diferentes criterios.

## La inteligencia artificial como equipo

Esto permite imaginar una nueva forma de desarrollo.

En lugar de:

humano → IA → código

podemos construir:

```text
                  ┌── IA arquitecta
                  │
humano → objetivo ├── IA desarrolladora
                  │
                  ├── IA auditora
                  │
                  └── IA evaluadora
```

El humanista coordina.

Las inteligencias artificiales cumplen diferentes funciones.

Los contratos mantienen la coherencia.

Los documentos mantienen la memoria.

Las pruebas permiten comprobar el resultado.

La combinación produce un sistema de trabajo.

## El error más peligroso: olvidar cómo se llegó hasta aquí

Cuando trabajamos de manera iterativa con IA puede aparecer un fenómeno extraño.

La IA modifica algo.

Después otra IA modifica otra cosa.

Después nosotros pedimos una nueva función.

Después aparece un error.

Y nadie recuerda exactamente por qué una determinada parte del sistema funciona de esa manera.

Por eso es importante conservar las decisiones relevantes.

Un documento de decisiones puede registrar:

```text
Decisión #07

Fecha:
2026-03-12

Problema:
La aplicación necesitaba saber qué documento enviar al asistente.

Decisión:
Usar por defecto el documento que el usuario tiene abierto.

Motivo:
Evitar que el usuario tenga que seleccionarlo otra vez.

No modificar:
La selección manual, que se mantiene para otros flujos.
```

Esto puede parecer burocrático.

Pero cuando el proyecto crece, se convierte en memoria.

## La documentación como puente entre inteligencias

Cuando una nueva IA entra al proyecto, no necesitamos contarle toda la historia de manera improvisada.

Podemos entregarle:

1. arquitectura.md
2. contrato.md
3. decisiones.md
4. módulo relevante
5. tarea actual

La documentación se convierte entonces en un puente entre diferentes agentes.

Una inteligencia artificial puede terminar una tarea.

Otra puede continuarla.

El proyecto mantiene continuidad aunque cambie el agente.

Esto es especialmente importante cuando trabajamos con servicios gratuitos o con sesiones que tienen límites de contexto.

*Continúa en: «Desarrollo con un equipo de inteligencias artificiales (4/4)».*

</div>

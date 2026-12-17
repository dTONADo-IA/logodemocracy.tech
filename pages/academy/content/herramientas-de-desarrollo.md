---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "6. Herramientas de Desarrollo (1/3)"
tags:
- alfabetizacion-digital
- desarrollo
- terminal
- termux
- github
- render
- cli
- herramientas
- humanidades-digitales
---
<div align="justify">

# Herramientas de Desarrollo

## Pregunta central

¿Qué herramientas necesita comprender un humanista para pasar de utilizar tecnología a construir con ella?

## Idea central

Desarrollar software no consiste solamente en aprender a programar.

Antes de escribir código necesitamos aprender a trabajar con las herramientas que permiten crear, modificar, probar, organizar y publicar ese código.

- Una terminal.
- Un editor de texto.
- Un repositorio.
- Un sistema de control de versiones.
- Un servidor.
- Una plataforma de despliegue.
- Un navegador.
- Una cuenta en la nube.
- Una interfaz de línea de comandos.

Al principio, estas herramientas pueden parecer desconectadas entre sí.

Pero forman un sistema.

Comprender ese sistema permite que una persona que no proviene de la ingeniería pueda comenzar a construir tecnología de manera progresiva.

La pregunta no es:

> «¿Sé programar?»

La pregunta inicial es:

> «¿Sé trabajar con las herramientas que permiten que una idea se convierta en algo que funciona?»

## El computador como herramienta de trabajo

Cuando utilizamos un computador normalmente pensamos en las aplicaciones que vemos.

- Un navegador.
- Un procesador de textos.
- Una aplicación de mensajería.
- Una plataforma de videos.

Pero debajo de esas interfaces existe otra capa.

- Archivos.
- Carpetas.
- Procesos.
- Programas.
- Servidores.
- Redes.
- Sistemas operativos.
- Configuraciones.

Durante mucho tiempo, estas capas estuvieron ocultas para el usuario.

Eso hizo que utilizar computadores fuera más sencillo.

Pero también produjo una consecuencia:

muchas personas aprendieron a usar tecnología sin aprender cómo funciona la tecnología que estaban utilizando.

La alfabetización digital para humanistas busca atravesar parcialmente esa capa.

No para convertir a todas las personas en ingenieros.

Sino para entregarles suficiente comprensión como para poder construir.

## La terminal

Una de las primeras herramientas que puede resultar extraña es la terminal.

En lugar de hacer clic sobre iconos, escribimos instrucciones.

Por ejemplo:

`pwd`

podemos pedirle al computador que nos diga dónde estamos.

Con:

`ls`

podemos observar qué archivos existen en ese lugar.

Con:

`cd proyecto`

podemos entrar en una carpeta.

La terminal parece menos amigable que una interfaz gráfica.

Pero tiene una característica poderosa:

permite conversar directamente con el sistema mediante instrucciones precisas.

### La terminal no es programación

Es importante distinguir ambas cosas.

Utilizar una terminal no significa necesariamente programar.

Podemos utilizar comandos para:

- movernos entre carpetas;
- crear archivos;
- copiarlos;
- eliminarlos;
- instalar herramientas;
- ejecutar programas;
- consultar información;
- iniciar servidores;
- conectarnos con servicios externos.

La terminal es, en cierto sentido, una interfaz de control.

Aprender a utilizarla permite comprender que el computador no es solamente una colección de ventanas.

Es un sistema que puede recibir instrucciones.

## Termux: llevar la terminal al teléfono

En Android existe una herramienta especialmente interesante para este aprendizaje:

Termux.

Termux permite utilizar un entorno de terminal directamente desde un dispositivo Android.

Una precaución práctica: conviene instalarlo desde F-Droid o desde GitHub, que son las fuentes que recomienda el propio proyecto. La versión de Google Play tiene limitaciones, y no puede mezclarse con la de F-Droid porque están firmadas con claves distintas.

Esto tiene una consecuencia pedagógica importante.

El desarrollo deja de estar necesariamente asociado a un computador tradicional.

Podemos comenzar a experimentar con:

- archivos;
- comandos;
- programas;
- servidores;
- Git;
- código;
- automatizaciones.

Incluso desde un teléfono o una tablet.

El objetivo no es convertir el dispositivo móvil en una estación profesional de ingeniería.

El objetivo es comprender algo más fundamental:

podemos interactuar directamente con el sistema que ejecuta nuestras herramientas.

## Los archivos son el material de construcción

Antes de pensar en grandes programas, necesitamos comprender algo mucho más sencillo:

un proyecto está compuesto por archivos.

Un archivo puede contener:

- texto;
- código;
- configuración;
- datos;
- instrucciones;
- documentación.

Una carpeta permite organizar esos archivos.

Por ejemplo:

```text
mi-proyecto/
├── index.html
├── styles.css
├── app.js
└── README.md
```

Esto puede parecer trivial.

Pero comprender esta estructura es fundamental.

Un proyecto de software no aparece mágicamente dentro de una aplicación.

Está compuesto por piezas que podemos observar, modificar y reorganizar.

## El editor de código

Necesitamos también una herramienta para trabajar con esos archivos.

- Puede ser un editor gráfico.
- Puede ser un editor dentro de la terminal.
- Puede ser una aplicación móvil.

Lo importante no es comenzar utilizando la herramienta más sofisticada.

Lo importante es poder hacer algo mucho más básico:

abrir un archivo, comprenderlo, modificarlo y guardarlo.

Cuando una persona comienza a hacer esto, ocurre un cambio importante.

El software deja de ser algo que solamente consume.

Comienza a convertirse en algo que puede modificar.

## Git: recordar los cambios

A medida que nuestros proyectos crecen aparece un problema.

¿Qué ocurre si modificamos algo y después deja de funcionar?

¿Qué ocurría antes?

¿Qué archivo cambiamos?

¿Qué parte eliminamos?

¿Cómo volvemos atrás?

Aquí aparece Git.

Git permite registrar la historia de un proyecto.

Podemos imaginarlo como una memoria del desarrollo.

En lugar de tener solamente:

`proyecto-final/`

podemos tener una historia de cómo llegamos hasta allí.

Esto permite experimentar con mayor seguridad.

Podemos cambiar. Probar. Equivocarnos. Volver atrás. Intentar nuevamente.

Git transforma el desarrollo en un proceso mucho más reversible.

## GitHub: guardar y compartir el proyecto

Git y GitHub no son exactamente lo mismo.

Git es una herramienta de control de versiones.

GitHub es una plataforma que permite alojar repositorios Git y colaborar alrededor de ellos.

Un proyecto puede encontrarse en nuestro dispositivo y también en un repositorio remoto.

Por ejemplo:

```text
dispositivo
     ↓
    Git
     ↓
  GitHub
```

Esto permite disponer de una copia remota del proyecto y facilita trabajar con otras personas o con diferentes dispositivos.

También cambia nuestra relación con el código.

El proyecto deja de ser simplemente una carpeta perdida en nuestro computador.

Puede convertirse en un objeto identificable, versionado y compartible.

*Continúa en: «Herramientas de Desarrollo (2/3)».*

</div>

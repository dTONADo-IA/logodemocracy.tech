---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "6. Herramientas de Desarrollo (2/3)"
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

# Herramientas de Desarrollo — parte 2 de 3

*Viene de: «Herramientas de Desarrollo (1/3)».*

## La nube no es magia

Cuando escuchamos expresiones como:

> «Está en la nube.»

parece que nuestros archivos simplemente desaparecieron hacia algún lugar abstracto.

Pero no.

La nube sigue siendo infraestructura informática.

Son computadores. Servidores. Redes. Sistemas de almacenamiento. Servicios.

La diferencia fundamental es que no necesariamente son computadores que nosotros poseemos físicamente.

Comprender esto ayuda a eliminar parte del misterio que rodea al desarrollo moderno.

## Render: convertir código en una aplicación accesible

Podemos tener un proyecto funcionando en nuestro dispositivo.

Pero eso no significa que otra persona pueda acceder a él desde Internet.

Para eso necesitamos desplegarlo.

Plataformas como Render o Vercel permiten conectar nuestro proyecto con infraestructura que puede ejecutar nuestra aplicación y hacerla accesible desde Internet.

Podemos imaginar el proceso:

```text
código
  ↓
GitHub
  ↓
Render
  ↓
servidor
  ↓
Internet
  ↓
usuario
```

Esto representa un salto conceptual importante.

Nuestro código deja de existir solamente en nuestro dispositivo.

Comienza a existir como un servicio que otras personas pueden utilizar.

## El servidor

Un servidor no es una especie de computador completamente diferente.

Es, fundamentalmente, un computador que está disponible para atender solicitudes.

Cuando alguien visita una página web, su dispositivo realiza una solicitud.

Un servidor recibe esa solicitud.

Procesa algo.

Y devuelve una respuesta.

Podemos simplificarlo así:

```text
usuario
   ↓
solicitud
   ↓
servidor
   ↓
procesamiento
   ↓
respuesta
   ↓
usuario
```

Comprender este ciclo es una de las primeras grandes puertas hacia el desarrollo web.

## CLI: hablar con los servicios

CLI significa Command Line Interface, o interfaz de línea de comandos.

Muchas plataformas tecnológicas proporcionan herramientas CLI.

### CLI como lenguaje de intermediación

Una de las consecuencias más importantes de las interfaces de línea de comandos es que permiten reducir la dependencia de interfaces gráficas complejas.

Una plataforma como Google Cloud puede contener cientos de opciones, menús y configuraciones. Una base de datos puede tener una interfaz propia. Un servicio puede requerir aprender una plataforma completa antes de poder utilizarlo.

La CLI permite otra estrategia.

Podemos preguntarle a una inteligencia artificial:

> «Quiero realizar X. Estoy utilizando este servicio. ¿Qué comando necesito ejecutar?»

La IA puede ayudarnos a transformar nuestra intención en una instrucción ejecutable.

De esta manera, la persona no necesita comenzar aprendiendo toda la interfaz de la plataforma. Puede comenzar por el problema que quiere resolver.

La IA funciona entonces como una capa de traducción entre el lenguaje humano y el lenguaje operativo de las herramientas digitales.

El proceso puede repetirse:

```text
intención → IA → comando → ejecución → resultado → interpretación → siguiente comando
```

Esto permite aprender mientras se construye.

Esto permite hacer desde la terminal cosas que también podríamos hacer mediante una interfaz gráfica.

Por ejemplo:

`gcloud ...`

permite interactuar con Google Cloud mediante comandos.

Esto puede utilizarse para:

- configurar proyectos;
- autenticar cuentas;
- administrar servicios;
- consultar recursos;
- desplegar aplicaciones;
- trabajar con APIs;
- configurar determinados servicios de inteligencia artificial.

La ventaja es que comenzamos a comprender que muchas de las acciones que parecen «mágicas» dentro de una plataforma web son simplemente instrucciones que podemos ejecutar de manera explícita.

## Google Cloud y las credenciales

Cuando trabajamos con inteligencia artificial mediante servicios en la nube aparece otro concepto fundamental:

las credenciales.

Un servicio necesita saber quién está realizando una determinada operación y qué permisos tiene.

Por eso podemos encontrarnos con:

- proyectos;
- cuentas;
- autenticación;
- permisos;
- claves;
- APIs;
- cuotas;
- facturación.

Por ejemplo, para utilizar determinados servicios de Google Cloud podemos necesitar configurar un proyecto y habilitar las APIs correspondientes.

La terminal permite realizar muchas de estas operaciones mediante herramientas CLI.

Esto puede parecer complejo al comienzo.

Pero detrás existe una idea sencilla:

un servicio necesita saber quién eres, qué quieres utilizar y si tienes autorización para hacerlo.

## El crédito y el costo

Trabajar con servicios de inteligencia artificial también introduce una dimensión que un humanista debe comprender:

la infraestructura tiene costos.

Una aplicación puede utilizar:

- procesamiento;
- almacenamiento;
- tráfico;
- modelos de inteligencia artificial;
- bases de datos;
- servidores.

Por eso es importante distinguir entre:

tener acceso a una herramienta y poder utilizarla indefinidamente sin costo.

Los créditos promocionales, cuotas gratuitas y planes sin costo pueden ser muy útiles para aprender y experimentar.

Pero forman parte de un sistema económico.

Comprenderlo es también alfabetización digital.

## Las variables de entorno

Cuando una aplicación necesita una contraseña, una clave de API o una credencial, no deberíamos escribirla directamente dentro del código.

Podemos utilizar variables de entorno.

Por ejemplo:

`API_KEY=...`

La idea fundamental es separar:

el código de los secretos necesarios para ejecutarlo.

Esto introduce una práctica esencial de seguridad.

Nunca debemos publicar accidentalmente credenciales privadas en un repositorio público.

Si una credencial llega a publicarse por error, borrar el archivo no basta: Git conserva la historia y la clave sigue ahí. Hay que **revocarla** en el servicio que la emitió y crear una nueva. Cuanto antes se haga, menor es el riesgo.

## El navegador como laboratorio

El navegador tampoco es solamente una herramienta para consumir contenido.

Puede convertirse en un laboratorio.

Podemos abrir las herramientas de desarrollador y observar:

- HTML;
- CSS;
- JavaScript;
- solicitudes de red;
- respuestas;
- errores;
- almacenamiento;
- consola.

Esto permite observar qué ocurre detrás de una página web.

Una página deja de ser una superficie completamente cerrada.

Comenzamos a observar sus componentes.

## Los errores son información

Uno de los cambios psicológicos más importantes al comenzar a desarrollar consiste en cambiar nuestra relación con los errores.

Un error no significa necesariamente:

> «No sé hacer esto.»

Puede significar:

> «El sistema acaba de entregarme información sobre lo que hice.»

Un mensaje como `SyntaxError` nos está diciendo que existe un problema de sintaxis.

Un error `404` indica que un recurso no fue encontrado.

Un error `500` indica que ocurrió un problema en el servidor.

Los errores son señales.

Aprender a leerlos es una habilidad fundamental.

*Continúa en: «Herramientas de Desarrollo (3/3)».*

</div>

---
library: "Alfabetización Digital para humanistas"
folder: "Construir con inteligencia artificial"
title: "8. Crear tu primer proyecto con inteligencia artificial (2/4)"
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

# Crear tu primer proyecto con inteligencia artificial — parte 2 de 4

*Viene de: «Crear tu primer proyecto con inteligencia artificial (1/4)».*

## Paso 3 — Crea la estructura de tu primera aplicación

### Objetivo

Crear los archivos básicos de un sitio web.

Utilizaremos tres tecnologías:

- HTML;
- CSS;
- JavaScript.

No necesitas aprenderlas completamente antes de utilizarlas.

Vamos a aprenderlas mientras construimos.

### Acciones

Dentro de la carpeta del proyecto crea:

```text
mi-proyecto/
├── index.html
├── style.css
└── script.js
```

Cada archivo tendrá una función diferente.

**HTML**

Define la estructura y los contenidos de la página.

**CSS**

Define cómo se presenta visualmente.

**JavaScript**

Permite incorporar comportamiento e interacción.

Podemos imaginarlo así:

```text
HTML
↓
estructura

CSS
↓
apariencia

JavaScript
↓
comportamiento
```

### Prompt de aprendizaje

```text
Estoy creando mi primer sitio web.

Quiero utilizar tres archivos:

index.html
style.css
script.js

Explícame qué función cumple cada uno y cómo se relacionan entre sí.

Después ayúdame a crear una versión mínima de cada archivo para que pueda abrir el sitio en un navegador.

Quiero que el código sea corto, claro y fácil de revisar.

Incluye comentarios breves en las partes importantes del código para explicar qué hace cada bloque.

No agregues funcionalidades innecesarias.

Quiero comprender qué estamos construyendo antes de continuar.
```

### Resultado

Ya tienes la estructura básica de una aplicación web.

Todavía es muy sencilla.

Eso es exactamente lo que queremos.

---

## Paso 4 — Haz que tu primera página funcione

### Objetivo

Ver cómo una idea escrita se convierte en algo visible.

Ahora vamos a transformar la estructura inicial en una página.

### Acciones

1. Abre `index.html`.
2. Agrega el contenido de tu proyecto.
3. Conecta `style.css`.
4. Conecta `script.js`.
5. Abre la página en un navegador.
6. Observa el resultado.
7. Cambia alguna parte.
8. Vuelve a abrirla.
9. Comprueba qué cambió.

En este momento ocurre algo importante.

El código deja de ser texto abstracto.

Comienza a producir un resultado.

Puedes cambiar una palabra y verla aparecer.

Puedes modificar un estilo y observar cómo cambia la página.

Puedes agregar una interacción y comprobar cómo responde.

### Prompt de aprendizaje

```text
Quiero convertir mi idea en una primera página web funcional.

Mi proyecto es:

[DESCRIPCIÓN DEL PROYECTO]

Ayúdame a implementar solamente una primera versión mínima.

Quiero trabajar con:

index.html
style.css
script.js

Dame el código necesario para cada archivo por separado.

El código debe ser:

· corto;
· sencillo;
· modular;
· fácil de leer;
· fácil de modificar;
· fácil de revisar por otra inteligencia artificial.

Incluye comentarios breves para explicar los bloques importantes.

No agregues funcionalidades que todavía no necesito.

Después explícame cómo probar la página y qué debería observar.
```

### Resultado

Tienes tu primera aplicación funcionando localmente.

Este es un momento importante:

ya no solamente estás utilizando tecnología. Estás construyendo con ella.

---

## Paso 5 — Guarda tu primera versión con Git

### Objetivo

Aprender a conservar la historia de nuestro proyecto.

A partir de ahora vamos a asumir que cualquier cambio puede producir un problema.

Por eso necesitamos poder volver atrás.

Git nos permite registrar versiones.

### Acciones

1. Inicializa Git en el proyecto.
2. Comprueba qué archivos reconoce.
3. Guarda la primera versión.
4. Modifica el proyecto.
5. Comprueba qué cambió.
6. Guarda una nueva versión.
7. Observa la diferencia entre ambas.

El principio es sencillo:

```text
cambio
↓
comprobación
↓
versión
↓
nuevo cambio
↓
nueva versión
```

Esto permite experimentar sin sentir que cada modificación destruye lo anterior.

### Prompt de aprendizaje

```text
Estoy trabajando en mi primer proyecto y quiero aprender Git desde cero.

Estoy utilizando Termux.

Quiero:

1. inicializar Git;
2. comprobar el estado del proyecto;
3. guardar mi primera versión;
4. modificar un archivo;
5. comprobar qué cambió;
6. guardar una segunda versión.

Dame los comandos uno por uno.

Explícame qué significa cada comando y qué debería observar después de ejecutarlo.

No quiero memorizar comandos.

Quiero comprender qué problema resuelve Git y por qué cada paso es necesario.
```

### Resultado

Ahora tu proyecto tiene memoria.

Puedes experimentar sabiendo que existe una historia de cambios.

---

## Paso 6 — Sube el proyecto a GitHub

### Objetivo

Guardar el proyecto en un repositorio remoto y aprender a trabajar con él.

Git y GitHub no son lo mismo.

Git registra la historia del proyecto.

GitHub permite alojar y compartir ese repositorio.

Podemos representarlo así:

```text
tu dispositivo
↓
Git
↓
GitHub
```

### Acciones

1. Crea un repositorio en GitHub.
2. Conecta tu proyecto local con ese repositorio.
3. Realiza el primer push.
4. Comprueba que los archivos aparecen en GitHub.
5. Haz una modificación local.
6. Guarda el cambio con Git.
7. Vuelve a subirlo.
8. Comprueba que GitHub refleja la nueva versión.

### Prompt de aprendizaje

```text
Quiero aprender a utilizar GitHub para guardar mi primer proyecto.

Tengo un proyecto local en Termux y ya lo estoy gestionando con Git.

Quiero aprender a:

1. crear un repositorio en GitHub;
2. conectarlo con mi proyecto local;
3. hacer el primer push;
4. comprobar que los archivos llegaron correctamente;
5. modificar el proyecto;
6. crear una nueva versión;
7. volver a subirla a GitHub.

Explícame cada paso de manera sencilla.

Cuando necesite utilizar la terminal, dame el comando exacto.

No supongas que conozco GitHub.

Si existe alguna diferencia entre Git y GitHub que sea importante para entender el proceso, explícala brevemente.
```

### Resultado

Tu proyecto ya tiene una copia remota y versionada.

Esto significa que puedes trabajar con mayor seguridad.

---

## Paso 7 — Publica tu sitio con Render

### Objetivo

Transformar el proyecto que funciona en nuestro dispositivo en un sitio accesible desde Internet.

Usaremos Render como ejemplo. Otras plataformas, como Vercel, funcionan con la misma lógica: conectan un repositorio de GitHub y publican lo que contiene.

Hasta ahora:

```text
idea
↓
código
↓
Git
↓
GitHub
```

Ahora agregamos:

```text
GitHub
↓
Render
↓
Internet
```

### Acciones

1. Crea o abre una cuenta en Render.
2. Conecta GitHub.
3. Selecciona el repositorio.
4. Configura el servicio necesario.
5. Realiza el primer despliegue.
6. Espera la construcción.
7. Abre la URL proporcionada por Render.
8. Comprueba que tu sitio funciona desde Internet.

Ahora existe una diferencia fundamental.

Ya no solamente tienes:

«una carpeta con archivos».

Tienes:

una aplicación que otras personas pueden visitar.

### Prompt de aprendizaje

```text
Quiero publicar mi primer sitio web utilizando GitHub y Render.

Mi proyecto actualmente:

· funciona localmente;
· está guardado con Git;
· está alojado en GitHub.

Quiero conectarlo con Render y obtener una URL pública.

Actúa como mi instructor de despliegue.

Explícame:

1. qué significa desplegar una aplicación;
2. qué relación existe entre GitHub y Render;
3. qué tipo de servicio necesito para mi proyecto;
4. qué configuración debo utilizar;
5. cómo comprobar si el despliegue funcionó;
6. cómo interpretar los errores si el despliegue falla.

Quiero avanzar paso a paso.

No me des instrucciones que dependan de configuraciones que todavía no hemos comprobado.
```

### Resultado

Tu primera aplicación está disponible en Internet.

Este es otro salto conceptual:

```text
código
↓
servidor
↓
Internet
↓
usuario
```

---

*Continúa en: «Crear tu primer proyecto con inteligencia artificial (3/4)».*

</div>

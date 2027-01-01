// assets/js/rey-filosofo.js
// Controlador principal del Rey Filósofo.
// Coordina ApiClient y ChatUI, gestiona la sesión y el flujo de mensajes.
// No contiene lógica de razonamiento, ZDP, Sophia, ni evaluación.

(function() {
  'use strict';

  // --- Estado ---
  var sessionId = null;
    var currentView = 'inicio';
    var mainContent;
    var navbarLinks;

  var isLoading = false;
  // Initialize window.currentUserId if it's not already set.
  // This aligns with CognitiveRuntime's usage.
  window.currentUserId = window.currentUserId || 'guest';
  
  // --- Hito 5.3: Contexto Cognitivo Centralizado ---
  function getCognitiveContext() {
    if (
      typeof CognitiveRuntime !== 'undefined' &&
      typeof CognitiveRuntime.getUserContext === 'function'
    ) {
      return CognitiveRuntime.getUserContext();
    }
    return null;
  }
  
  // --- Funciones de sesión ---

  function getOrCreateSessionId() {
    var stored = localStorage.getItem(CONFIG.SESSION_STORAGE_KEY);
    if (stored) {
      return stored;
    }
    var newId;
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      newId = crypto.randomUUID();
    } else {
      newId = 'session-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    }
    localStorage.setItem(CONFIG.SESSION_STORAGE_KEY, newId);
    return newId;
  }

  // --- Funciones para la gestión de Microtests ---

  /**
   * Simula la lógica de envío de resultados de microtests al servicio.
   * Esta función sería invocada por la UI o el motor de microtests
   * una vez que los resultados estén listos.
   * @param {Array<object>} results Los resultados de los microtests a guardar (array de objetos).
   */


  /**
   * Refresca la interfaz de usuario que muestra el estado cognitivo.
   * Invoca a `updateCognitiveInfo` que ya existe para actualizar los labels.
   */


  // --- Vistas SPA ---

  
// ================================================================
// MICROTESTS COGNITIVOS — INTEGRACIÓN REAL
// Fuente: rey-filosofo.backup.js
// Persistencia: MicrotestService
// Contexto pedagógico: LearningProfileService / CognitiveRuntime
// ================================================================

const MICROTESTS = [
  {
    id: "brujula",
    title: "Brújula",
    dimension: "entrada_al_contenido",
    indicators: ["ejemplo", "principio", "analogia", "secuencia"],
    questions: [
      {
        id: "brujula-Q1",
        questionId: "brujula-Q1",
        text: "Te invitan a jugar un juego de mesa moderno que tiene muchas piezas y un tablero complejo. ¿Cómo prefieres empezar a entenderlo?",
        question: "Te invitan a jugar un juego de mesa moderno que tiene muchas piezas y un tablero complejo. ¿Cómo prefieres empezar a entenderlo?",
        prompt: "Te invitan a jugar un juego de mesa moderno que tiene muchas piezas y un tablero complejo. ¿Cómo prefieres empezar a entenderlo?",
        options: [
          { value: "A", key: "A", id: "A", label: "Leer el manual desde la página uno, revisando la fase de preparación y luego la estructura del turno.", text: "Leer el manual desde la página uno, revisando la fase de preparación y luego la estructura del turno.", indicator: "secuencia" },
          { value: "B", key: "B", id: "B", label: "Pedir que jueguen una ronda de demostración para ver qué acciones se toman en un turno real.", text: "Pedir que jueguen una ronda de demostración para ver qué acciones se toman en un turno real.", indicator: "ejemplo" },
          { value: "C", key: "C", id: "C", label: "Preguntar inmediatamente cómo se ganan los puntos de victoria y cuál es el objetivo final.", text: "Preguntar inmediatamente cómo se ganan los puntos de victoria y cuál es el objetivo final.", indicator: "principio" },
          { value: "D", key: "D", id: "D", label: "Preguntar a qué otros juegos que ya conoces se parece en sus mecánicas.", text: "Preguntar a qué otros juegos que ya conoces se parece en sus mecánicas.", indicator: "analogia" }
        ]
      },
      {
        id: "brujula-Q2",
        questionId: "brujula-Q2",
        text: "Descargas una nueva aplicación de productividad para organizar tus proyectos. ¿Qué sueles hacer primero?",
        question: "Descargas una nueva aplicación de productividad para organizar tus proyectos. ¿Qué sueles hacer primero?",
        prompt: "Descargas una nueva aplicación de productividad para organizar tus proyectos. ¿Qué sueles hacer primero?",
        options: [
          { value: "A", key: "A", id: "A", label: "Revisar la propuesta de valor de la app para entender su lógica general de organización.", text: "Revisar la propuesta de valor de la app para entender su lógica general de organización.", indicator: "principio" },
          { value: "B", key: "B", id: "B", label: "Buscar un video donde alguien muestre cómo estructuró su propio proyecto específico en la app.", text: "Buscar un video donde alguien muestre cómo estructuró su propio proyecto específico en la app.", indicator: "ejemplo" },
          { value: "C", key: "C", id: "C", label: "Explorar la interfaz buscando similitudes con herramientas que usaste en el pasado (carpetas, etiquetas).", text: "Explorar la interfaz buscando similitudes con herramientas que usaste en el pasado (carpetas, etiquetas).", indicator: "analogia" },
          { value: "D", key: "D", id: "D", label: "Hacer clic en el recorrido guiado inicial y completar los pasos de configuración uno por uno.", text: "Hacer clic en el recorrido guiado inicial y completar los pasos de configuración uno por uno.", indicator: "secuencia" }
        ]
      },
      {
        id: "brujula-Q3",
        questionId: "brujula-Q3",
        text: "Tienes que armar un mueble de oficina que viene desarmado en una caja con muchas partes. ¿Cómo inicias el proceso?",
        question: "Tienes que armar un mueble de oficina que viene desarmado en una caja con muchas partes. ¿Cómo inicias el proceso?",
        prompt: "Tienes que armar un mueble de oficina que viene desarmado en una caja con muchas partes. ¿Cómo inicias el proceso?",
        options: [
          { value: "A", key: "A", id: "A", label: "Miras detenidamente la foto del mueble terminado en la caja para tener clara la imagen del resultado.", text: "Miras detenidamente la foto del mueble terminado en la caja para tener clara la imagen del resultado.", indicator: "ejemplo" },
          { value: "B", key: "B", id: "B", label: "Abres el manual de instrucciones y buscas el paso número uno antes de tocar las piezas.", text: "Abres el manual de instrucciones y buscas el paso número uno antes de tocar las piezas.", indicator: "secuencia" },
          { value: "C", key: "C", id: "C", label: "Agrupas todas las piezas (tornillos, tablas) para entender la lógica del sistema de ensamblaje primero.", text: "Agrupas todas las piezas (tornillos, tablas) para entender la lógica del sistema de ensamblaje primero.", indicator: "principio" },
          { value: "D", key: "D", id: "D", label: "Recuerdas cómo armaste una repisa similar hace unos años y aplicas esa misma intuición inicial.", text: "Recuerdas cómo armaste una repisa similar hace unos años y aplicas esa misma intuición inicial.", indicator: "analogia" }
        ]
      },
      {
        id: "brujula-Q4",
        questionId: "brujula-Q4",
        text: "Estás leyendo un artículo extenso sobre un fenómeno económico complejo que afecta a tu país. ¿En qué te enfocas para anclar tu comprensión?",
        question: "Estás leyendo un artículo extenso sobre un fenómeno económico complejo que afecta a tu país. ¿En qué te enfocas para anclar tu comprensión?",
        prompt: "Estás leyendo un artículo extenso sobre un fenómeno económico complejo que afecta a tu país. ¿En qué te enfocas para anclar tu comprensión?",
        options: [
          { value: "A", key: "A", id: "A", label: "Prestas atención a cuando el autor compara la economía del país con el presupuesto de una familia.", text: "Prestas atención a cuando el autor compara la economía del país con el presupuesto de una familia.", indicator: "analogia" },
          { value: "B", key: "B", id: "B", label: "Buscas el párrafo introductorio que define la ley macroeconómica central que explica el problema.", text: "Buscas el párrafo introductorio que define la ley macroeconómica central que explica el problema.", indicator: "principio" },
          { value: "C", key: "C", id: "C", label: "Lees primero la línea de tiempo de eventos para entender cómo se desencadenó la situación paso a paso.", text: "Lees primero la línea de tiempo de eventos para entender cómo se desencadenó la situación paso a paso.", indicator: "secuencia" },
          { value: "D", key: "D", id: "D", label: "Te centras en la historia de una persona o empresa real mencionada en el texto que sufre el fenómeno.", text: "Te centras en la historia de una persona o empresa real mencionada en el texto que sufre el fenómeno.", indicator: "ejemplo" }
        ]
      },
      {
        id: "brujula-Q5",
        questionId: "brujula-Q5",
        text: "Quieres preparar un plato tradicional de una cultura extranjera que nunca has cocinado. ¿Cómo abordas la preparación?",
        question: "Quieres preparar un plato tradicional de una cultura extranjera que nunca has cocinado. ¿Cómo abordas la preparación?",
        prompt: "Quieres preparar un plato tradicional de una cultura extranjera que nunca has cocinado. ¿Cómo abordas la preparación?",
        options: [
          { value: "A", key: "A", id: "A", label: "Sigues la receta al pie de la letra, pesando cada ingrediente y respetando el orden exacto.", text: "Sigues la receta al pie de la letra, pesando cada ingrediente y respetando el orden exacto.", indicator: "secuencia" },
          { value: "B", key: "B", id: "B", label: "Identificas qué guiso de tu propio país utiliza una base similar para guiarte por intuición.", text: "Identificas qué guiso de tu propio país utiliza una base similar para guiarte por intuición.", indicator: "analogia" },
          { value: "C", key: "C", id: "C", label: "Buscas una foto o video corto para ver exactamente el color y la textura que debería tener la salsa.", text: "Buscas una foto o video corto para ver exactamente el color y la textura que debería tener la salsa.", indicator: "ejemplo" },
          { value: "D", key: "D", id: "D", label: "Lees sobre el perfil de sabor de esa cultura (equilibrio entre ácido, dulce y picante) antes de empezar.", text: "Lees sobre el perfil de sabor de esa cultura (equilibrio entre ácido, dulce y picante) antes de empezar.", indicator: "principio" }
        ]
      }
    ]
  },
  {
    id: "reconstruccion_function_1",
    title: "Reconstrucción de función 1",
    dimension: "reconstruccion_de_funcion",
    indicators: ["marcador", "contenido", "posicion", "contraste"],
    questions: [
      {
        id: "reconstruccion_function_1-Q1",
        questionId: "reconstruccion_function_1-Q1",
        text: "En un blog de cocina, un párrafo comienza con la frase «Por lo tanto, para que el pan quede más esponjoso, hay que dejar reposar la masa dos horas más.» Aparece justo después del apartado donde se explican los ingredientes. ¿Cómo reconstruirías la función de ese párrafo dentro del blog?",
        question: "En un blog de cocina, un párrafo comienza con la frase «Por lo tanto, para que el pan quede más esponjoso, hay que dejar reposar la masa dos horas más.» Aparece justo después del apartado donde se explican los ingredientes. ¿Cómo reconstruirías la función de ese párrafo dentro del blog?",
        prompt: "En un blog de cocina, un párrafo comienza con la frase «Por lo tanto, para que el pan quede más esponjoso, hay que dejar reposar la masa dos horas más.» Aparece justo después del apartado donde se explican los ingredientes. ¿Cómo reconstruirías la función de ese párrafo dentro del blog?",
        options: [
          { value: "A", key: "A", id: "A", label: "Usar la expresión «Por lo tanto» como señal explícita de que el párrafo cierra una conclusión a partir de lo ya dicho.", text: "Usar la expresión «Por lo tanto» como señal explícita de que el párrafo cierra una conclusión a partir de lo ya dicho.", indicator: "marcador" },
          { value: "B", key: "B", id: "B", label: "Analizar qué indica específicamente el párrafo sobre el tiempo de reposo y cómo se relaciona con lo anterior.", text: "Analizar qué indica específicamente el párrafo sobre el tiempo de reposo y cómo se relaciona con lo anterior.", indicator: "contenido" },
          { value: "C", key: "C", id: "C", label: "Observar que el párrafo está ubicado después del apartado de ingredientes, cerrando ese bloque del texto.", text: "Observar que el párrafo está ubicado después del apartado de ingredientes, cerrando ese bloque del texto.", indicator: "posicion" },
          { value: "D", key: "D", id: "D", label: "Comparar este párrafo con otras partes del blog que solo describen pasos, para ver en qué se distingue.", text: "Comparar este párrafo con otras partes del blog que solo describen pasos, para ver en qué se distingue.", indicator: "contraste" }
        ]
      },
      {
        id: "reconstruccion_function_1-Q2",
        questionId: "reconstruccion_function_1-Q2",
        text: "En el envase de un producto de venta libre, hay una sección con el título «Precauciones» que aparece justo antes de las instrucciones de uso. ¿Cómo reconstruirías la función de esa sección dentro del envase?",
        question: "En el envase de un producto de venta libre, hay una sección con el título «Precauciones» que aparece justo antes de las instrucciones de uso. ¿Cómo reconstruirías la función de esa sección dentro del envase?",
        prompt: "En el envase de un producto de venta libre, hay una sección con el título «Precauciones» que aparece justo antes de las instrucciones de uso. ¿Cómo reconstruirías la función de esa sección dentro del envase?",
        options: [
          { value: "A", key: "A", id: "A", label: "Analizar qué precauciones menciona específicamente esa sección.", text: "Analizar qué precauciones menciona específicamente esa sección.", indicator: "contenido" },
          { value: "B", key: "B", id: "B", label: "Compararla con otras secciones del envase que no son advertencias.", text: "Compararla con otras secciones del envase que no son advertencias.", indicator: "contraste" },
          { value: "C", key: "C", id: "C", label: "Usar el título «Precauciones» como señal explícita que delimita su papel.", text: "Usar el título «Precauciones» como señal explícita que delimita su papel.", indicator: "marcador" },
          { value: "D", key: "D", id: "D", label: "Observar que la sección está ubicada justo antes de las instrucciones de uso.", text: "Observar que la sección está ubicada justo antes de las instrucciones de uso.", indicator: "posicion" }
        ]
      },
      {
        id: "reconstruccion_function_1-Q3",
        questionId: "reconstruccion_function_1-Q3",
        text: "En la reseña de una película publicada en un blog, hay un párrafo titulado «Mi recomendación» que aparece al final, después del resumen de la trama. ¿Cómo reconstruirías la función de ese párrafo dentro de la reseña?",
        question: "En la reseña de una película publicada en un blog, hay un párrafo titulado «Mi recomendación» que aparece al final, después del resumen de la trama. ¿Cómo reconstruirías la función de ese párrafo dentro de la reseña?",
        prompt: "En la reseña de una película publicada en un blog, hay un párrafo titulado «Mi recomendación» que aparece al final, después del resumen de la trama. ¿Cómo reconstruirías la función de ese párrafo dentro de la reseña?",
        options: [
          { value: "A", key: "A", id: "A", label: "Observar que está ubicado al final, después del resumen de la trama.", text: "Observar que está ubicado al final, después del resumen de la trama.", indicator: "posicion" },
          { value: "B", key: "B", id: "B", label: "Usar el título «Mi recomendación» como etiqueta explícita de su función.", text: "Usar el título «Mi recomendación» como etiqueta explícita de su función.", indicator: "marcador" },
          { value: "C", key: "C", id: "C", label: "Compararlo con las partes previas de la reseña que solo describen la trama.", text: "Compararlo con las partes previas de la reseña que solo describen la trama.", indicator: "contraste" },
          { value: "D", key: "D", id: "D", label: "Analizar qué recomienda específicamente y con qué argumentos lo justifica.", text: "Analizar qué recomienda específicamente y con qué argumentos lo justifica.", indicator: "contenido" }
        ]
      },
      {
        id: "reconstruccion_function_1-Q4",
        questionId: "reconstruccion_function_1-Q4",
        text: "En un mensaje extenso que un amigo te envía por chat contándote un problema, el último párrafo comienza con «En resumen, lo que quiero decirte es que...». Antes de él se describen varias cosas que le pasaron. ¿Cómo reconstruirías la función de ese párrafo dentro del mensaje?",
        question: "En un mensaje extenso que un amigo te envía por chat contándote un problema, el último párrafo comienza con «En resumen, lo que quiero decirte es que...». Antes de él se describen varias cosas que le pasaron. ¿Cómo reconstruirías la función de ese párrafo dentro del mensaje?",
        prompt: "En un mensaje extenso que un amigo te envía por chat contándote un problema, el último párrafo comienza con «En resumen, lo que quiero decirte es que...». Antes de él se describen varias cosas que le pasaron. ¿Cómo reconstruirías la función de ese párrafo dentro del mensaje?",
        options: [
          { value: "A", key: "A", id: "A", label: "Compararlo con los párrafos previos que describen lo que le pasó, para ver qué agrega.", text: "Compararlo con los párrafos previos que describen lo que le pasó, para ver qué agrega.", indicator: "contraste" },
          { value: "B", key: "B", id: "B", label: "Observar que está ubicado al final del mensaje, después de las descripciones.", text: "Observar que está ubicado al final del mensaje, después de las descripciones.", indicator: "posicion" },
          { value: "C", key: "C", id: "C", label: "Analizar qué quiere decirte concretamente en ese párrafo.", text: "Analizar qué quiere decirte concretamente en ese párrafo.", indicator: "contenido" },
          { value: "D", key: "D", id: "D", label: "Usar la expresión «En resumen, lo que quiero decirte es que» como señal explícita de que contiene el punto principal.", text: "Usar la expresión «En resumen, lo que quiero decirte es que» como señal explícita de que contiene el punto principal.", indicator: "marcador" }
        ]
      },
      {
        id: "reconstruccion_function_1-Q5",
        questionId: "reconstruccion_function_1-Q5",
        text: "En una publicación de blog personal, hay una sección titulada «Lo que no me funcionó» que aparece hacia el final, después de contar la experiencia principal. ¿Cómo reconstruirías la función de esa sección dentro de la publicación?",
        question: "En una publicación de blog personal, hay una sección titulada «Lo que no me funcionó» que aparece hacia el final, después de contar la experiencia principal. ¿Cómo reconstruirías la función de esa sección dentro de la publicación?",
        prompt: "En una publicación de blog personal, hay una sección titulada «Lo que no me funcionó» que aparece hacia el final, después de contar la experiencia principal. ¿Cómo reconstruirías la función de esa sección dentro de la publicación?",
        options: [
          { value: "A", key: "A", id: "A", label: "Usar el título «Lo que no me funcionó» como señal explícita que declara su función.", text: "Usar el título «Lo que no me funcionó» como señal explícita que declara su función.", indicator: "marcador" },
          { value: "B", key: "B", id: "B", label: "Observar que está ubicada al final, después de la experiencia principal.", text: "Observar que está ubicada al final, después de la experiencia principal.", indicator: "posicion" },
          { value: "C", key: "C", id: "C", label: "Compararla con la sección donde cuenta la experiencia para ver qué aporta cada una.", text: "Compararla con la sección donde cuenta la experiencia para ver qué aporta cada una.", indicator: "contraste" },
          { value: "D", key: "D", id: "D", label: "Analizar qué cosas específicas no le funcionaron y cómo lo describe.", text: "Analizar qué cosas específicas no le funcionaron y cómo lo describe.", indicator: "contenido" }
        ]
      }
    ]
  },
  {
    id: "reconstruccion_function_2",
    title: "Reconstrucción de función 2",
    dimension: "reconstruccion_de_funcion",
    indicators: ["marcador", "contenido", "posicion", "contraste"],
    questions: [
      {
        id: "reconstruccion_function_2-Q1",
        questionId: "reconstruccion_function_2-Q1",
        text: "En un blog de cocina, después del apartado donde se explican los ingredientes, hay un párrafo que dice: «Para que el pan quede más esponjoso, hay que dejar reposar la masa dos horas más.» ¿Cómo reconstruirías la función de ese párrafo dentro del blog?",
        question: "En un blog de cocina, después del apartado donde se explican los ingredientes, hay un párrafo que dice: «Para que el pan quede más esponjoso, hay que dejar reposar la masa dos horas más.» ¿Cómo reconstruirías la función de ese párrafo dentro del blog?",
        prompt: "En un blog de cocina, después del apartado donde se explican los ingredientes, hay un párrafo que dice: «Para que el pan quede más esponjoso, hay que dejar reposar la masa dos horas más.» ¿Cómo reconstruirías la función de ese párrafo dentro del blog?",
        options: [
          { value: "A", key: "A", id: "A", label: "Buscar en el párrafo o en su entorno alguna palabra o expresión, aunque no sea un conector explícito, que oriente sobre qué función cumple.", text: "Buscar en el párrafo o en su entorno alguna palabra o expresión, aunque no sea un conector explícito, que oriente sobre qué función cumple.", indicator: "marcador" },
          { value: "B", key: "B", id: "B", label: "Analizar qué indica específicamente el párrafo sobre el tiempo de reposo y qué información aporta al conjunto.", text: "Analizar qué indica específicamente el párrafo sobre el tiempo de reposo y qué información aporta al conjunto.", indicator: "contenido" },
          { value: "C", key: "C", id: "C", label: "Observar que el párrafo está ubicado después del apartado de ingredientes, cerrando ese bloque del texto.", text: "Observar que el párrafo está ubicado después del apartado de ingredientes, cerrando ese bloque del texto.", indicator: "posicion" },
          { value: "D", key: "D", id: "D", label: "Comparar este párrafo con otras partes del blog que solo describen pasos, para ver en qué se distingue.", text: "Comparar este párrafo con otras partes del blog que solo describen pasos, para ver en qué se distingue.", indicator: "contraste" }
        ]
      },
      {
        id: "reconstruccion_function_2-Q2",
        questionId: "reconstruccion_function_2-Q2",
        text: "En el envase de un producto de venta libre, justo antes de las instrucciones de uso, hay un bloque que dice: «No usar si está tomando anticoagulantes. Evitar el contacto con los ojos. No exceder la dosis indicada.» ¿Cómo reconstruirías la función de ese bloque dentro del envase?",
        question: "En el envase de un producto de venta libre, justo antes de las instrucciones de uso, hay un bloque que dice: «No usar si está tomando anticoagulantes. Evitar el contacto con los ojos. No exceder la dosis indicada.» ¿Cómo reconstruirías la función de ese bloque dentro del envase?",
        prompt: "En el envase de un producto de venta libre, justo antes de las instrucciones de uso, hay un bloque que dice: «No usar si está tomando anticoagulantes. Evitar el contacto con los ojos. No exceder la dosis indicada.» ¿Cómo reconstruirías la función de ese bloque dentro del envase?",
        options: [
          { value: "A", key: "A", id: "A", label: "Analizar qué menciona específicamente ese bloque sobre situaciones a evitar o contraindicaciones.", text: "Analizar qué menciona específicamente ese bloque sobre situaciones a evitar o contraindicaciones.", indicator: "contenido" },
          { value: "B", key: "B", id: "B", label: "Compararlo con otras secciones del envase que no mencionan advertencias.", text: "Compararlo con otras secciones del envase que no mencionan advertencias.", indicator: "contraste" },
          { value: "C", key: "C", id: "C", label: "Buscar en el bloque o en su entorno alguna palabra o expresión, aunque no sea un título explícito, que oriente sobre qué tipo de información contiene.", text: "Buscar en el bloque o en su entorno alguna palabra o expresión, aunque no sea un título explícito, que oriente sobre qué tipo de información contiene.", indicator: "marcador" },
          { value: "D", key: "D", id: "D", label: "Observar que el bloque está ubicado justo antes de las instrucciones de uso.", text: "Observar que el bloque está ubicado justo antes de las instrucciones de uso.", indicator: "posicion" }
        ]
      },
      {
        id: "reconstruccion_function_2-Q3",
        questionId: "reconstruccion_function_2-Q3",
        text: "En la reseña de una película publicada en un blog, después del resumen de la trama y al final del texto, hay un párrafo que dice: «Aunque la fotografía es excelente, el guion se siente forzado en el segundo acto. La recomiendo solo si te gustan las historias lentas.» ¿Cómo reconstruirías la función de ese párrafo dentro de la reseña?",
        question: "En la reseña de una película publicada en un blog, después del resumen de la trama y al final del texto, hay un párrafo que dice: «Aunque la fotografía es excelente, el guion se siente forzado en el segundo acto. La recomiendo solo si te gustan las historias lentas.» ¿Cómo reconstruirías la función de ese párrafo dentro de la reseña?",
        prompt: "En la reseña de una película publicada en un blog, después del resumen de la trama y al final del texto, hay un párrafo que dice: «Aunque la fotografía es excelente, el guion se siente forzado en el segundo acto. La recomiendo solo si te gustan las historias lentas.» ¿Cómo reconstruirías la función de ese párrafo dentro de la reseña?",
        options: [
          { value: "A", key: "A", id: "A", label: "Observar que está ubicado al final, después del resumen de la trama.", text: "Observar que está ubicado al final, después del resumen de la trama.", indicator: "posicion" },
          { value: "B", key: "B", id: "B", label: "Buscar en el párrafo o en su entorno alguna palabra o expresión, aunque no sea un título explícito, que oriente sobre qué función cumple.", text: "Buscar en el párrafo o en su entorno alguna palabra o expresión, aunque no sea un título explícito, que oriente sobre qué función cumple.", indicator: "marcador" },
          { value: "C", key: "C", id: "C", label: "Compararlo con las partes previas de la reseña que solo describen la trama.", text: "Compararlo con las partes previas de la reseña que solo describen la trama.", indicator: "contraste" },
          { value: "D", key: "D", id: "D", label: "Analizar qué opina específicamente el autor y con qué argumentos lo justifica.", text: "Analizar qué opina específicamente el autor y con qué argumentos lo justifica.", indicator: "contenido" }
        ]
      },
      {
        id: "reconstruccion_function_2-Q4",
        questionId: "reconstruccion_function_2-Q4",
        text: "En un mensaje extenso que un amigo te envía por chat contándote un problema, el último párrafo dice: «Lo que quiero decirte es que ya no sé qué hacer y necesito que me escuches.» Antes de él se describen varias cosas que le pasaron. ¿Cómo reconstruirías la función de ese párrafo dentro del mensaje?",
        question: "En un mensaje extenso que un amigo te envía por chat contándote un problema, el último párrafo dice: «Lo que quiero decirte es que ya no sé qué hacer y necesito que me escuches.» Antes de él se describen varias cosas que le pasaron. ¿Cómo reconstruirías la función de ese párrafo dentro del mensaje?",
        prompt: "En un mensaje extenso que un amigo te envía por chat contándote un problema, el último párrafo dice: «Lo que quiero decirte es que ya no sé qué hacer y necesito que me escuches.» Antes de él se describen varias cosas que le pasaron. ¿Cómo reconstruirías la función de ese párrafo dentro del mensaje?",
        options: [
          { value: "A", key: "A", id: "A", label: "Compararlo con los párrafos previos que describen lo que le pasó, para ver qué agrega.", text: "Compararlo con los párrafos previos que describen lo que le pasó, para ver qué agrega.", indicator: "contraste" },
          { value: "B", key: "B", id: "B", label: "Observar que está ubicado al final del mensaje, después de las descripciones.", text: "Observar que está ubicado al final del mensaje, después de las descripciones.", indicator: "posicion" },
          { value: "C", key: "C", id: "C", label: "Analizar qué intenta decirte concretamente en ese párrafo.", text: "Analizar qué intenta decirte concretamente en ese párrafo.", indicator: "contenido" },
          { value: "D", key: "D", id: "D", label: "Buscar en el párrafo alguna palabra o expresión, aunque no sea un conector explícito, que oriente sobre qué función cumple.", text: "Buscar en el párrafo alguna palabra o expresión, aunque no sea un conector explícito, que oriente sobre qué función cumple.", indicator: "marcador" }
        ]
      },
      {
        id: "reconstruccion_function_2-Q5",
        questionId: "reconstruccion_function_2-Q5",
        text: "En una publicación de blog personal, hacia el final, después de contar la experiencia principal, hay una sección que dice: «Lo que definitivamente no me sirvió fue levantarme a las cinco de la mañana. Tampoco me ayudó intentar meditar sin guía.» ¿Cómo reconstruirías la función de esa sección dentro de la publicación?",
        question: "En una publicación de blog personal, hacia el final, después de contar la experiencia principal, hay una sección que dice: «Lo que definitivamente no me sirvió fue levantarme a las cinco de la mañana. Tampoco me ayudó intentar meditar sin guía.» ¿Cómo reconstruirías la función de esa sección dentro de la publicación?",
        prompt: "En una publicación de blog personal, hacia el final, después de contar la experiencia principal, hay una sección que dice: «Lo que definitivamente no me sirvió fue levantarme a las cinco de la mañana. Tampoco me ayudó intentar meditar sin guía.» ¿Cómo reconstruirías la función de esa sección dentro de la publicación?",
        options: [
          { value: "A", key: "A", id: "A", label: "Buscar en la sección o en su entorno alguna palabra o expresión, aunque no sea un título explícito, que oriente sobre qué función cumple.", text: "Buscar en la sección o en su entorno alguna palabra o expresión, aunque no sea un título explícito, que oriente sobre qué función cumple.", indicator: "marcador" },
          { value: "B", key: "B", id: "B", label: "Observar que está ubicada al final, después de la experiencia principal.", text: "Observar que está ubicada al final, después de la experiencia principal.", indicator: "posicion" },
          { value: "C", key: "C", id: "C", label: "Compararla con la sección donde cuenta la experiencia para ver qué aporta cada una.", text: "Compararla con la sección donde cuenta la experiencia para ver qué aporta cada una.", indicator: "contraste" },
          { value: "D", key: "D", id: "D", label: "Analizar qué menciona específicamente la sección y cómo se relaciona con la experiencia principal.", text: "Analizar qué menciona específicamente la sección y cómo se relaciona con la experiencia principal.", indicator: "contenido" }
        ]
      }
    ]
  },
  {
    id: "premisa_oculta_1",
    title: "Premisa oculta 1",
    dimension: "deteccion_de_premisas_ocultas",
    indicators: ["vinculo", "contenido", "ejemplo", "contraste"],
    questions: [
      {
        id: "premisa_oculta_1-Q1",
        questionId: "premisa_oculta_1-Q1",
        text: "Considera este razonamiento: «Si llueve, la calle se moja. Hoy la calle está mojada. Por lo tanto, hoy llovió.» ¿Cómo identificarías qué debe suponerse para que el razonamiento se sostenga?",
        question: "Considera este razonamiento: «Si llueve, la calle se moja. Hoy la calle está mojada. Por lo tanto, hoy llovió.» ¿Cómo identificarías qué debe suponerse para que el razonamiento se sostenga?",
        prompt: "Considera este razonamiento: «Si llueve, la calle se moja. Hoy la calle está mojada. Por lo tanto, hoy llovió.» ¿Cómo identificarías qué debe suponerse para que el razonamiento se sostenga?",
        options: [
          { value: "A", key: "A", id: "A", label: "Buscar la relación que conecta lo que se afirma con lo que se concluye, para ver qué eslabón lógico falta entre las premisas y la conclusión.", text: "Buscar la relación que conecta lo que se afirma con lo que se concluye, para ver qué eslabón lógico falta entre las premisas y la conclusión.", indicator: "vinculo" },
          { value: "B", key: "B", id: "B", label: "Analizar qué dicen exactamente las afirmaciones sobre la lluvia y la calle, para ver qué información adicional haría falta para sostener la conclusión.", text: "Analizar qué dicen exactamente las afirmaciones sobre la lluvia y la calle, para ver qué información adicional haría falta para sostener la conclusión.", indicator: "contenido" },
          { value: "C", key: "C", id: "C", label: "Probar el razonamiento con un caso concreto —por ejemplo, pensando en una calle que se mojó sin llover— para ver si el razonamiento se sostiene.", text: "Probar el razonamiento con un caso concreto —por ejemplo, pensando en una calle que se mojó sin llover— para ver si el razonamiento se sostiene.", indicator: "ejemplo" },
          { value: "D", key: "D", id: "D", label: "Comparar qué supuestos alternativos podrían agregarse al razonamiento, para ver cuál es el que sostiene la conclusión y cuál no.", text: "Comparar qué supuestos alternativos podrían agregarse al razonamiento, para ver cuál es el que sostiene la conclusión y cuál no.", indicator: "contraste" }
        ]
      },
      {
        id: "premisa_oculta_1-Q2",
        questionId: "premisa_oculta_1-Q2",
        text: "Considera este razonamiento: «Esta planta creció sana durante años. Desde hace tres meses dejó de crecer. Por lo tanto, le falta agua.» ¿Cómo identificarías qué debe suponerse para que el razonamiento se sostenga?",
        question: "Considera este razonamiento: «Esta planta creció sana durante años. Desde hace tres meses dejó de crecer. Por lo tanto, le falta agua.» ¿Cómo identificarías qué debe suponerse para que el razonamiento se sostenga?",
        prompt: "Considera este razonamiento: «Esta planta creció sana durante años. Desde hace tres meses dejó de crecer. Por lo tanto, le falta agua.» ¿Cómo identificarías qué debe suponerse para que el razonamiento se sostenga?",
        options: [
          { value: "A", key: "A", id: "A", label: "Analizar qué dicen exactamente las afirmaciones sobre el crecimiento y el estado actual de la planta, para ver qué información adicional haría falta.", text: "Analizar qué dicen exactamente las afirmaciones sobre el crecimiento y el estado actual de la planta, para ver qué información adicional haría falta.", indicator: "contenido" },
          { value: "B", key: "B", id: "B", label: "Comparar supuestos alternativos —falta de luz, trasplante, enfermedad— para ver cuál es el que sostiene la conclusión del razonamiento.", text: "Comparar supuestos alternativos —falta de luz, trasplante, enfermedad— para ver cuál es el que sostiene la conclusión del razonamiento.", indicator: "contraste" },
          { value: "C", key: "C", id: "C", label: "Buscar la relación lógica que conecta lo que se afirma sobre el pasado de la planta con la conclusión sobre el agua, para ver qué eslabón falta.", text: "Buscar la relación lógica que conecta lo que se afirma sobre el pasado de la planta con la conclusión sobre el agua, para ver qué eslabón falta.", indicator: "vinculo" },
          { value: "D", key: "D", id: "D", label: "Probar el razonamiento con un caso concreto —imaginar una planta que dejó de crecer por otra causa— para ver si el razonamiento se sostiene.", text: "Probar el razonamiento con un caso concreto —imaginar una planta que dejó de crecer por otra causa— para ver si el razonamiento se sostiene.", indicator: "ejemplo" }
        ]
      },
      {
        id: "premisa_oculta_1-Q3",
        questionId: "premisa_oculta_1-Q3",
        text: "Considera este razonamiento: «Los últimos cinco veranos en esta ciudad fueron calurosos y secos. El próximo verano será igual.» ¿Cómo identificarías qué debe suponerse para que el razonamiento se sostenga?",
        question: "Considera este razonamiento: «Los últimos cinco veranos en esta ciudad fueron calurosos y secos. El próximo verano será igual.» ¿Cómo identificarías qué debe suponerse para que el razonamiento se sostenga?",
        prompt: "Considera este razonamiento: «Los últimos cinco veranos en esta ciudad fueron calurosos y secos. El próximo verano será igual.» ¿Cómo identificarías qué debe suponerse para que el razonamiento se sostenga?",
        options: [
          { value: "A", key: "A", id: "A", label: "Probar el razonamiento con un caso concreto —pensar en un verano pasado en que las condiciones fueron distintas— para ver si el razonamiento se sostiene.", text: "Probar el razonamiento con un caso concreto —pensar en un verano pasado en que las condiciones fueron distintas— para ver si el razonamiento se sostiene.", indicator: "ejemplo" },
          { value: "B", key: "B", id: "B", label: "Buscar la relación lógica que conecta lo observado en los veranos anteriores con la predicción sobre el próximo, para ver qué eslabón falta.", text: "Buscar la relación lógica que conecta lo observado en los veranos anteriores con la predicción sobre el próximo, para ver qué eslabón falta.", indicator: "vinculo" },
          { value: "C", key: "C", id: "C", label: "Comparar supuestos alternativos —que el patrón se mantenga, que haya un cambio de ciclo, que haya factores nuevos— para ver cuál sostiene la conclusión.", text: "Comparar supuestos alternativos —que el patrón se mantenga, que haya un cambio de ciclo, que haya factores nuevos— para ver cuál sostiene la conclusión.", indicator: "contraste" },
          { value: "D", key: "D", id: "D", label: "Analizar qué dicen exactamente las afirmaciones sobre los veranos anteriores, para ver qué información adicional haría falta para sostener la predicción.", text: "Analizar qué dicen exactamente las afirmaciones sobre los veranos anteriores, para ver qué información adicional haría falta para sostener la predicción.", indicator: "contenido" }
        ]
      },
      {
        id: "premisa_oculta_1-Q4",
        questionId: "premisa_oculta_1-Q4",
        text: "Considera este razonamiento: «Mi amigo llegó tarde a la reunión de hoy. Es una persona que siempre llega tarde. Por lo tanto, la próxima vez también llegará tarde.» ¿Cómo identificarías qué debe suponerse para que el razonamiento se sostenga?",
        question: "Considera este razonamiento: «Mi amigo llegó tarde a la reunión de hoy. Es una persona que siempre llega tarde. Por lo tanto, la próxima vez también llegará tarde.» ¿Cómo identificarías qué debe suponerse para que el razonamiento se sostenga?",
        prompt: "Considera este razonamiento: «Mi amigo llegó tarde a la reunión de hoy. Es una persona que siempre llega tarde. Por lo tanto, la próxima vez también llegará tarde.» ¿Cómo identificarías qué debe suponerse para que el razonamiento se sostenga?",
        options: [
          { value: "A", key: "A", id: "A", label: "Comparar supuestos alternativos —que hoy haya sido una excepción, que la puntualidad varíe por contexto, que siempre llegue tarde— para ver cuál sostiene la conclusión.", text: "Comparar supuestos alternativos —que hoy haya sido una excepción, que la puntualidad varíe por contexto, que siempre llegue tarde— para ver cuál sostiene la conclusión.", indicator: "contraste" },
          { value: "B", key: "B", id: "B", label: "Probar el razonamiento con un caso concreto —pensar en una situación donde el amigo llegó a tiempo— para ver si el razonamiento se sostiene.", text: "Probar el razonamiento con un caso concreto —pensar en una situación donde el amigo llegó a tiempo— para ver si el razonamiento se sostiene.", indicator: "ejemplo" },
          { value: "C", key: "C", id: "C", label: "Analizar qué dicen exactamente las afirmaciones sobre el comportamiento del amigo, para ver qué información adicional haría falta para sostener la predicción.", text: "Analizar qué dicen exactamente las afirmaciones sobre el comportamiento del amigo, para ver qué información adicional haría falta para sostener la predicción.", indicator: "contenido" },
          { value: "D", key: "D", id: "D", label: "Buscar la relación lógica que conecta lo observado hoy con la predicción sobre el futuro, para ver qué eslabón falta entre las premisas y la conclusión.", text: "Buscar la relación lógica que conecta lo observado hoy con la predicción sobre el futuro, para ver qué eslabón falta entre las premisas y la conclusión.", indicator: "vinculo" }
        ]
      },
      {
        id: "premisa_oculta_1-Q5",
        questionId: "premisa_oculta_1-Q5",
        text: "Considera este razonamiento: «El año pasado subió el precio del pan porque subió el trigo. Este año también subió el trigo. Por lo tanto, este año también subirá el precio del pan.» ¿Cómo identificarías qué debe suponerse para que el razonamiento se sostenga?",
        question: "Considera este razonamiento: «El año pasado subió el precio del pan porque subió el trigo. Este año también subió el trigo. Por lo tanto, este año también subirá el precio del pan.» ¿Cómo identificarías qué debe suponerse para que el razonamiento se sostenga?",
        prompt: "Considera este razonamiento: «El año pasado subió el precio del pan porque subió el trigo. Este año también subió el trigo. Por lo tanto, este año también subirá el precio del pan.» ¿Cómo identificarías qué debe suponerse para que el razonamiento se sostenga?",
        options: [
          { value: "A", key: "A", id: "A", label: "Buscar la relación lógica que conecta lo que se afirma sobre el trigo con lo que se concluye sobre el pan, para ver qué eslabón falta entre las premisas y la conclusión.", text: "Buscar la relación lógica que conecta lo que se afirma sobre el trigo con lo que se concluye sobre el pan, para ver qué eslabón falta entre las premisas y la conclusión.", indicator: "vinculo" },
          { value: "B", key: "B", id: "B", label: "Probar el razonamiento con un caso concreto —pensar en un año donde subió el trigo pero no el pan— para ver si el razonamiento se sostiene.", text: "Probar el razonamiento con un caso concreto —pensar en un año donde subió el trigo pero no el pan— para ver si el razonamiento se sostiene.", indicator: "ejemplo" },
          { value: "C", key: "C", id: "C", label: "Comparar supuestos alternativos —que el precio del pan siempre siga al del trigo, que haya subsidios, que el pan se importe— para ver cuál sostiene la conclusión.", text: "Comparar supuestos alternativos —que el precio del pan siempre siga al del trigo, que haya subsidios, que el pan se importe— para ver cuál sostiene la conclusión.", indicator: "contraste" },
          { value: "D", key: "D", id: "D", label: "Analizar qué dicen exactamente las afirmaciones sobre el trigo y el pan, para ver qué información adicional haría falta para sostener la predicción.", text: "Analizar qué dicen exactamente las afirmaciones sobre el trigo y el pan, para ver qué información adicional haría falta para sostener la predicción.", indicator: "contenido" }
        ]
      }
    ]
  },
  {
    id: "premisa_oculta_2",
    title: "Premisa oculta 2",
    dimension: "deteccion_de_premisas_ocultas",
    indicators: ["vinculo", "contenido", "ejemplo", "contraste"],
    questions: [
      {
        id: "premisa_oculta_2-Q1",
        questionId: "premisa_oculta_2-Q1",
        text: "Un negocio de barrio bajó sus ventas desde hace seis meses. Se formulan varias explicaciones posibles: que hay más competencia en la zona, que los clientes cambiaron sus hábitos de consumo, que el dueño subió los precios. Alguien concluye: «La caída se debe a la nueva competencia.» ¿Cómo identificarías cuál es la premisa estructuralmente necesaria para que esa conclusión se sostenga?",
        question: "Un negocio de barrio bajó sus ventas desde hace seis meses. Se formulan varias explicaciones posibles: que hay más competencia en la zona, que los clientes cambiaron sus hábitos de consumo, que el dueño subió los precios. Alguien concluye: «La caída se debe a la nueva competencia.» ¿Cómo identificarías cuál es la premisa estructuralmente necesaria para que esa conclusión se sostenga?",
        prompt: "Un negocio de barrio bajó sus ventas desde hace seis meses. Se formulan varias explicaciones posibles: que hay más competencia en la zona, que los clientes cambiaron sus hábitos de consumo, que el dueño subió los precios. Alguien concluye: «La caída se debe a la nueva competencia.» ¿Cómo identificarías cuál es la premisa estructuralmente necesaria para que esa conclusión se sostenga?",
        options: [
          { value: "A", key: "A", id: "A", label: "Buscar el eslabón lógico entre lo observado —caída de ventas y presencia de competencia— y la conclusión, para ver qué hace falta suponer.", text: "Buscar el eslabón lógico entre lo observado —caída de ventas y presencia de competencia— y la conclusión, para ver qué hace falta suponer.", indicator: "vinculo" },
          { value: "B", key: "B", id: "B", label: "Analizar qué afirma específicamente cada explicación, para ver cuál de ellas es la que efectivamente se necesita para sostener la conclusión.", text: "Analizar qué afirma específicamente cada explicación, para ver cuál de ellas es la que efectivamente se necesita para sostener la conclusión.", indicator: "contenido" },
          { value: "C", key: "C", id: "C", label: "Probar el razonamiento con un caso concreto —por ejemplo, comparar con un negocio similar que también perdió ventas sin competencia nueva— para ver si la conclusión se sostiene.", text: "Probar el razonamiento con un caso concreto —por ejemplo, comparar con un negocio similar que también perdió ventas sin competencia nueva— para ver si la conclusión se sostiene.", indicator: "ejemplo" },
          { value: "D", key: "D", id: "D", label: "Comparar las explicaciones entre sí, para ver cuál sostendría la conclusión y cuáles no serían necesarias.", text: "Comparar las explicaciones entre sí, para ver cuál sostendría la conclusión y cuáles no serían necesarias.", indicator: "contraste" }
        ]
      },
      {
        id: "premisa_oculta_2-Q2",
        questionId: "premisa_oculta_2-Q2",
        text: "Un amigo dejó de responder mensajes desde hace una semana. Se formulan varias explicaciones posibles: que está enojado por algo, que está muy ocupado, que se le rompió el teléfono. Alguien concluye: «Dejó de responder porque está enojado.» ¿Cómo identificarías cuál es la premisa estructuralmente necesaria para que esa conclusión se sostenga?",
        question: "Un amigo dejó de responder mensajes desde hace una semana. Se formulan varias explicaciones posibles: que está enojado por algo, que está muy ocupado, que se le rompió el teléfono. Alguien concluye: «Dejó de responder porque está enojado.» ¿Cómo identificarías cuál es la premisa estructuralmente necesaria para que esa conclusión se sostenga?",
        prompt: "Un amigo dejó de responder mensajes desde hace una semana. Se formulan varias explicaciones posibles: que está enojado por algo, que está muy ocupado, que se le rompió el teléfono. Alguien concluye: «Dejó de responder porque está enojado.» ¿Cómo identificarías cuál es la premisa estructuralmente necesaria para que esa conclusión se sostenga?",
        options: [
          { value: "A", key: "A", id: "A", label: "Analizar qué afirma específicamente cada explicación, para ver cuál de ellas es la que efectivamente se necesita para sostener la conclusión.", text: "Analizar qué afirma específicamente cada explicación, para ver cuál de ellas es la que efectivamente se necesita para sostener la conclusión.", indicator: "contenido" },
          { value: "B", key: "B", id: "B", label: "Comparar las explicaciones entre sí, para ver cuál sostendría la conclusión y cuáles no serían necesarias.", text: "Comparar las explicaciones entre sí, para ver cuál sostendría la conclusión y cuáles no serían necesarias.", indicator: "contraste" },
          { value: "C", key: "C", id: "C", label: "Buscar el eslabón lógico entre lo observado —dejar de responder— y la conclusión, para ver qué hace falta suponer.", text: "Buscar el eslabón lógico entre lo observado —dejar de responder— y la conclusión, para ver qué hace falta suponer.", indicator: "vinculo" },
          { value: "D", key: "D", id: "D", label: "Probar el razonamiento con un caso concreto —por ejemplo, recordar otra vez en que dejó de responder sin estar enojado— para ver si la conclusión se sostiene.", text: "Probar el razonamiento con un caso concreto —por ejemplo, recordar otra vez en que dejó de responder sin estar enojado— para ver si la conclusión se sostiene.", indicator: "ejemplo" }
        ]
      },
      {
        id: "premisa_oculta_2-Q3",
        questionId: "premisa_oculta_2-Q3",
        text: "Las plantas del jardín se marchitaron durante el verano. Se formulan varias explicaciones posibles: que faltó agua, que hubo exceso de sol, que apareció una plaga. Alguien concluye: «Se marchitaron por la plaga.» ¿Cómo identificarías cuál es la premisa estructuralmente necesaria para que esa conclusión se sostenga?",
        question: "Las plantas del jardín se marchitaron durante el verano. Se formulan varias explicaciones posibles: que faltó agua, que hubo exceso de sol, que apareció una plaga. Alguien concluye: «Se marchitaron por la plaga.» ¿Cómo identificarías cuál es la premisa estructuralmente necesaria para que esa conclusión se sostenga?",
        prompt: "Las plantas del jardín se marchitaron durante el verano. Se formulan varias explicaciones posibles: que faltó agua, que hubo exceso de sol, que apareció una plaga. Alguien concluye: «Se marchitaron por la plaga.» ¿Cómo identificarías cuál es la premisa estructuralmente necesaria para que esa conclusión se sostenga?",
        options: [
          { value: "A", key: "A", id: "A", label: "Probar el razonamiento con un caso concreto —por ejemplo, recordar otras plantas que se marchitaron por otras causas— para ver si la conclusión se sostiene.", text: "Probar el razonamiento con un caso concreto —por ejemplo, recordar otras plantas que se marchitaron por otras causas— para ver si la conclusión se sostiene.", indicator: "ejemplo" },
          { value: "B", key: "B", id: "B", label: "Buscar el eslabón lógico entre lo observado —plantas marchitas— y la conclusión, para ver qué hace falta suponer.", text: "Buscar el eslabón lógico entre lo observado —plantas marchitas— y la conclusión, para ver qué hace falta suponer.", indicator: "vinculo" },
          { value: "C", key: "C", id: "C", label: "Comparar las explicaciones entre sí, para ver cuál sostendría la conclusión y cuáles no serían necesarias.", text: "Comparar las explicaciones entre sí, para ver cuál sostendría la conclusión y cuáles no serían necesarias.", indicator: "contraste" },
          { value: "D", key: "D", id: "D", label: "Analizar qué afirma específicamente cada explicación, para ver cuál de ellas es la que efectivamente se necesita para sostener la conclusión.", text: "Analizar qué afirma específicamente cada explicación, para ver cuál de ellas es la que efectivamente se necesita para sostener la conclusión.", indicator: "contenido" }
        ]
      },
      {
        id: "premisa_oculta_2-Q4",
        questionId: "premisa_oculta_2-Q4",
        text: "Una persona rechazó una oferta de trabajo. Se formulan varias explicaciones posibles: el sueldo era bajo, la ubicación era lejos, el horario era incompatible con su vida familiar. Alguien concluye: «Rechazó la oferta porque el sueldo era bajo.» ¿Cómo identificarías cuál es la premisa estructuralmente necesaria para que esa conclusión se sostenga?",
        question: "Una persona rechazó una oferta de trabajo. Se formulan varias explicaciones posibles: el sueldo era bajo, la ubicación era lejos, el horario era incompatible con su vida familiar. Alguien concluye: «Rechazó la oferta porque el sueldo era bajo.» ¿Cómo identificarías cuál es la premisa estructuralmente necesaria para que esa conclusión se sostenga?",
        prompt: "Una persona rechazó una oferta de trabajo. Se formulan varias explicaciones posibles: el sueldo era bajo, la ubicación era lejos, el horario era incompatible con su vida familiar. Alguien concluye: «Rechazó la oferta porque el sueldo era bajo.» ¿Cómo identificarías cuál es la premisa estructuralmente necesaria para que esa conclusión se sostenga?",
        options: [
          { value: "A", key: "A", id: "A", label: "Comparar las explicaciones entre sí, para ver cuál sostendría la conclusión y cuáles no serían necesarias.", text: "Comparar las explicaciones entre sí, para ver cuál sostendría la conclusión y cuáles no serían necesarias.", indicator: "contraste" },
          { value: "B", key: "B", id: "B", label: "Probar el razonamiento con un caso concreto —por ejemplo, imaginar a alguien que rechazó una oferta por el mismo sueldo en otro caso— para ver si la conclusión se sostiene.", text: "Probar el razonamiento con un caso concreto —por ejemplo, imaginar a alguien que rechazó una oferta por el mismo sueldo en otro caso— para ver si la conclusión se sostiene.", indicator: "ejemplo" },
          { value: "C", key: "C", id: "C", label: "Analizar qué afirma específicamente cada explicación, para ver cuál de ellas es la que efectivamente se necesita para sostener la conclusión.", text: "Analizar qué afirma específicamente cada explicación, para ver cuál de ellas es la que efectivamente se necesita para sostener la conclusión.", indicator: "contenido" },
          { value: "D", key: "D", id: "D", label: "Buscar el eslabón lógico entre lo observado —el rechazo de la oferta— y la conclusión, para ver qué hace falta suponer.", text: "Buscar el eslabón lógico entre lo observado —el rechazo de la oferta— y la conclusión, para ver qué hace falta suponer.", indicator: "vinculo" }
        ]
      },
      {
        id: "premisa_oculta_2-Q5",
        questionId: "premisa_oculta_2-Q5",
        text: "En una ciudad, el patrón de consumo cambió en los últimos cinco años. Se formulan varias explicaciones posibles: la inflación, las nuevas costumbres de consumo, la llegada de migrantes con hábitos distintos. Alguien concluye: «El cambio se debió a la llegada de migrantes.» ¿Cómo identificarías cuál es la premisa estructuralmente necesaria para que esa conclusión se sostenga?",
        question: "En una ciudad, el patrón de consumo cambió en los últimos cinco años. Se formulan varias explicaciones posibles: la inflación, las nuevas costumbres de consumo, la llegada de migrantes con hábitos distintos. Alguien concluye: «El cambio se debió a la llegada de migrantes.» ¿Cómo identificarías cuál es la premisa estructuralmente necesaria para que esa conclusión se sostenga?",
        prompt: "En una ciudad, el patrón de consumo cambió en los últimos cinco años. Se formulan varias explicaciones posibles: la inflación, las nuevas costumbres de consumo, la llegada de migrantes con hábitos distintos. Alguien concluye: «El cambio se debió a la llegada de migrantes.» ¿Cómo identificarías cuál es la premisa estructuralmente necesaria para que esa conclusión se sostenga?",
        options: [
          { value: "A", key: "A", id: "A", label: "Buscar el eslabón lógico entre lo observado —el cambio en el consumo— y la conclusión, para ver qué hace falta suponer.", text: "Buscar el eslabón lógico entre lo observado —el cambio en el consumo— y la conclusión, para ver qué hace falta suponer.", indicator: "vinculo" },
          { value: "B", key: "B", id: "B", label: "Probar el razonamiento con un caso concreto —por ejemplo, comparar con otra ciudad que también cambió su consumo sin migración— para ver si la conclusión se sostiene.", text: "Probar el razonamiento con un caso concreto —por ejemplo, comparar con otra ciudad que también cambió su consumo sin migración— para ver si la conclusión se sostiene.", indicator: "ejemplo" },
          { value: "C", key: "C", id: "C", label: "Comparar las explicaciones entre sí, para ver cuál sostendría la conclusión y cuáles no serían necesarias.", text: "Comparar las explicaciones entre sí, para ver cuál sostendría la conclusión y cuáles no serían necesarias.", indicator: "contraste" },
          { value: "D", key: "D", id: "D", label: "Analizar qué afirma específicamente cada explicación, para ver cuál de ellas es la que efectivamente se necesita para sostener la conclusión.", text: "Analizar qué afirma específicamente cada explicación, para ver cuál de ellas es la que efectivamente se necesita para sostener la conclusión.", indicator: "contenido" }
        ]
      }
    ]
  }
];

/* Progreso: reúne los logros de todos los módulos. Solo muestra lo registrado; no inventa avances. */
const RFProgreso = (function () {
  const esc = x => String(x == null ? '' : x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const I = () => window.LDInsignias;
  const cuenta = (m, g) => m.insignias.filter(i => g[i.id]).length;
  const ORDEN = ['perfil', 'conversar', 'academia', 'sophia', 'logos', 'principia', 'parecido', 'clio', 'agora'];

  function con(ok, mal) {
    const listo = () => I().ganadas().then(ok).catch(() => ok({}));
    if (I()) return listo();
    const sc = document.createElement('script');
    sc.src = '/assets/js/platform/insignias.js?v=20261231h';
    sc.onload = listo; sc.onerror = () => mal && mal();
    document.head.appendChild(sc);
  }
  function anillo(n, m) {
    const largo = 2 * Math.PI * 20, hecho = largo * n / m;
    return '<svg class="rf-anillo" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/>' +
      (n ? '<circle class="on" cx="24" cy="24" r="20" stroke-dasharray="' + hecho.toFixed(1) + ' ' + largo.toFixed(1) + '" transform="rotate(-90 24 24)"/>' : '') +
      (n === m ? '<path class="on" d="M16 24.5l5.5 5.5L32 19"/>' : '') + '</svg>';
  }
  function recorrido(g, enlace) {
    return '<ul class="rf-rec">' + I().catalogo.map(m => {
      const n = cuenta(m, g), t = m.insignias.length;
      return '<li><a href="' + enlace(m) + '" class="rf-rec-a' + (n ? ' is-on' : '') + '"' + (enlace(m)[0] === '#' ? ' data-rf-mod="' + m.id + '"' : '') + '>' + anillo(n, t) +
        '<div><p class="rf-rec-n">' + esc(m.nombre) + '</p><p class="rf-rec-c">' + n + '/' + t + '</p></div></a></li>';
    }).join('') + '</ul>';
  }
  /* Primero los módulos ya empezados (el más avanzado antes) y después los que faltan por conocer. */
  function cercanas(g) {
    const pos = m => ORDEN.indexOf(m.id);
    return I().catalogo.filter(m => cuenta(m, g) < m.insignias.length)
      .sort((a, b) => (cuenta(b, g) > 0) - (cuenta(a, g) > 0) || cuenta(b, g) / b.insignias.length - cuenta(a, g) / a.insignias.length || pos(a) - pos(b))
      .slice(0, 3).map(m => ({ m: m, i: m.insignias.find(x => !g[x.id]) }));
  }
  function insignia(i, f, extra) {
    return '<li class="rf-ins' + (f ? ' is-on' : '') + '">' + I().medalla(!!f) + '<div><p class="rf-ins-n">' + esc(i.nombre) + '</p><p class="rf-ins-c">' + esc(i.como) + '</p>' +
      (f ? '<p class="rf-ins-date">Lograda el ' + esc(String(f).slice(0, 10).split('-').reverse().join('-')) + '</p>' : '') + (extra || '') + '</div></li>';
  }
  function resumen(g) {
    return '<div class="rf-ins-head"><h2 class="rf2-h2">Tu progreso</h2><button type="button" class="rf2-link" data-rf-nav="insignias">Ver mi progreso</button></div>' + recorrido(g, m => m.url);
  }
  function completo(g) {
    const cat = I().catalogo, total = cat.reduce((a, m) => a + m.insignias.length, 0), n = cat.reduce((a, m) => a + cuenta(m, g), 0);
    const ult = Object.keys(g).filter(id => I().porId[id]).sort((a, b) => String(g[b]).localeCompare(String(g[a]))).slice(0, 3);
    return '<p class="rf-ins-total">' + (n ? '<strong>' + n + '</strong> de ' + total + ' insignias logradas.' : 'Todavía no tienes insignias. Puedes empezar por cualquiera de las que aparecen más abajo.') + '</p>' +
      recorrido(g, m => '#rf-mod-' + m.id) + '<div id="rf-antes"></div>' +
      '<div class="rf-prog-2"><section><h2 class="rf-hip-h2">' + (n ? 'Lo que tienes más cerca' : 'Por dónde empezar') + '</h2><ul class="rf-ins-lista">' +
        cercanas(g).map(c => {
          const a = I().avance(c.i.id);
          return insignia(c.i, null, (a && a.van ? '<p class="rf-ins-c">Llevas ' + a.van + ' de ' + a.meta + '</p>' : '') + '<a class="rf-mod-link" href="' + c.m.url + '">Ir al módulo →</a>');
        }).join('') + '</ul></section>' +
      (ult.length ? '<section><h2 class="rf-hip-h2">Lo último que lograste</h2><ul class="rf-ins-lista">' + ult.map(id => insignia(I().porId[id], g[id])).join('') + '</ul></section>' : '') + '</div>' +
      '<h2 class="rf-hip-h2">Todas las insignias</h2>' +
      cat.map(m => '<details class="rf-ins-mod" id="rf-mod-' + m.id + '"' + (cuenta(m, g) ? ' open' : '') + '><summary><h3>' + esc(m.nombre) + '</h3><span class="rf-ins-count">' + cuenta(m, g) + '/' + m.insignias.length + '</span></summary>' +
        '<ul class="rf-ins-grid">' + m.insignias.map(i => insignia(i, g[i.id])).join('') + '</ul></details>').join('') +
      '<p class="rf-hip-small">Las insignias de Academia, Principia, ¿En qué se parece? y tu perfil salen de lo que queda registrado en tu cuenta. Las de Logos, Sophia, Clío y Ágora, y las de cada capítulo de Principia, por ahora se guardan en este dispositivo.</p>';
  }
  /* Los enlaces del recorrido abren su sección sin cambiar la ruta (#insignias). */
  document.addEventListener('click', ev => {
    const a = ev.target.closest && ev.target.closest('[data-rf-mod]'); if (!a) return;
    ev.preventDefault(); const d = document.getElementById('rf-mod-' + a.getAttribute('data-rf-mod')); if (!d) return;
    d.open = true; d.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    d.querySelector('summary').focus({ preventScroll: true });
  });
  return { con: con, resumen: resumen, completo: completo };
})();

const MT_FINAL_MESSAGE = `Gracias por dedicar este tiempo. Con esto se abre tu perfil de aprendizaje: una primera intuición sobre cómo prefieres aprender. Se irá ajustando con lo que hagas al leer en la Academia, y siempre podrás verlo y cuestionarlo.`;

const MT_DESCRIPTIONS = {
  brujula: 'Cómo prefieres entrar a un contenido nuevo.',
  reconstruccion_function: 'Reconocer qué función cumple una parte de un texto.',
  premisa_oculta: 'Descubrir lo que un razonamiento da por supuesto.'
};

window.RF_MICROTESTS = MICROTESTS.map(function (t) { return { id: t.id, title: t.title }; });

const MT_ENGINE = {
  profile: { completed: {}, variables: {} },
  activeId: null,
  stepIndex: 0,
  answers: {},
  showFinalMessage: false,

  getTest(id) { return MICROTESTS.find(t => t.id === id); },

  isCompleted(id) { return !!this.profile.completed[id]; },

  allCompleted() { return MICROTESTS.every(t => this.isCompleted(t.id)); },

  async hydrate() {
    try {
      if (
        typeof LearningProfileService === 'undefined' ||
        typeof LearningProfileService.getFullContext !== 'function'
      ) {
        throw new Error('LearningProfileService no está disponible.');
      }

      if (
        typeof LearningProfileService.refresh === 'function'
      ) {
        LearningProfileService.refresh();
      }

      const context =
        await LearningProfileService.getFullContext();

      const completed =
        context && Array.isArray(context.completedTests)
          ? context.completedTests
          : [];

      this.profile.completed = {};

      completed.forEach(function(testId) {
        this.profile.completed[testId] = true;
      }, this);

      this.profile.variables =
        context &&
        context.profile &&
        context.profile.raw_variables
          ? context.profile.raw_variables
          : {};

      this.refresh();

    } catch (error) {
      console.error(
        '[MT_ENGINE] Error cargando perfil de microtests:',
        error
      );

      const root = document.getElementById('mtRoot');

      if (root) {
        const panel = document.createElement('div');
        panel.className = 'mt-done-panel';

        const text = document.createElement('p');
        text.className = 'mt-done-text';
        text.textContent =
          'No fue posible cargar tu Perfil de Aprendizaje. ' +
          'Intenta nuevamente en unos instantes.';

        panel.appendChild(text);
        root.innerHTML = '';
        root.appendChild(panel);
      }
    }
  },

  openTest(id) {
    this.activeId = id;
    this.stepIndex = 0;
    this.answers = {};
    this.showFinalMessage = false;
    this.refresh();
  },

  backToList() {
    this.activeId = null;
    this.showFinalMessage = false;
    this.refresh();
  },

    toggleOption(qid, optId) {
      const test = this.getTest(this.activeId);
      if (!test) return;

      const q = test.questions[this.stepIndex];
      if (!q) return;

      this.answers[qid] = optId;
      this.refresh();
    },

    canContinue() {
      const test = this.getTest(this.activeId);
      if (!test) return false;

      const q = test.questions[this.stepIndex];
      if (!q) return false;

      const answer = this.answers[q.id];
      return answer !== undefined && answer !== null && answer !== "";
    },

  async nextStep() {
    const test = this.getTest(this.activeId);

    if (this.stepIndex < test.questions.length - 1) {
      this.stepIndex++;
      this.refresh();
    } else {
      await this.finishTest();
    }
  },
  async finishTest() {
    const test = this.getTest(this.activeId);
    const variables = (typeof test.compute === 'function' ? test.compute(this.answers) : {}) || {};
    const answers = JSON.parse(JSON.stringify(this.answers));

    // Cada realización del microtest constituye un intento independiente.
    // El fallback existe para navegadores donde randomUUID no esté disponible.
    const attemptId =
      (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
        ? crypto.randomUUID()
        : `mt-${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;

    const timestamp = new Date().toISOString();

    // Cada respuesta genera evidencia contextual.
    const evidence = test.questions.map((question) => {
      const answer = answers[question.id];
      const option = question.options.find(
        (item) =>
          item.value === answer ||
          item.key === answer ||
          item.id === answer
      );

      return {
        testId: test.id,
        version: 'beta-1.0',
        attemptId,
        questionId: question.id,
        indicator: option ? option.indicator : null,
        phase: question.phase || test.phase || test.dimension,
        domain: question.domain || null,
        answer: answer !== undefined ? answer : null,
        timestamp
      };
    });

    const attempt = {
      testId: test.id,
      version: 'beta-1.0',
      attemptId,
      timestamp,
      phase: test.phase || test.dimension,
      domain: null,
      answers,
      variables,
      evidence
    };

    try {
      if (
        typeof MicrotestService === 'undefined' ||
        typeof MicrotestService.save !== 'function'
      ) {
        throw new Error('MicrotestService no está disponible.');
      }

      // La persistencia real ocurre primero.
      // El microtest solo queda completado si el backend confirma el guardado.
      await MicrotestService.save(test.id, answers, variables, attempt);

      // Actualización local del estado del motor.
      this.profile.completed[test.id] = true;
      this.profile.variables = {
        ...this.profile.variables,
        ...variables
      };

      // Invalidar el contexto pedagógico para que la nueva evidencia
      // pueda modificar la estrategia cognitiva.
      if (
        typeof LearningProfileService !== 'undefined' &&
        typeof LearningProfileService.refresh === 'function'
      ) {
        LearningProfileService.refresh();
      }

      // Regenerar la estrategia cognitiva con la nueva evidencia.
      if (
        typeof CognitiveRuntime !== 'undefined' &&
        typeof CognitiveRuntime.refreshStrategy === 'function'
      ) {
        await CognitiveRuntime.refreshStrategy();
      }

      if (typeof updateCognitiveInfo === 'function') {
        updateCognitiveInfo();
      }

      if (this.allCompleted()) {
        this.activeId = null;
        this.showFinalMessage = true;
      } else {
        this.activeId = '__done__' + test.id;
      }

      this.refresh();

    } catch (error) {
      console.error(
        `Error guardando microtest '${test.id}':`,
        error
      );

      // Importante: si el backend no confirmó el guardado,
      // el microtest no se considera completado localmente.
      throw error;
    }
  },

  nextPendingTest() {
    return MICROTESTS.find(t => !this.isCompleted(t.id));
  },

  refresh() {
    const root = document.getElementById('mtRoot');
    if (!root) return;
    root.innerHTML = this.render();
    this.bind(root);
    if (window.RFCrecimiento) RFCrecimiento.vuelta(document.getElementById('rf-vuelta'));
  },

  render() {
    if (this.showFinalMessage) return this.renderFinal();
    if (this.activeId && this.activeId.startsWith('__done__')) return this.renderStepDone();
    if (this.activeId) return this.renderQuestion();
    return this.renderList();
  },

    renderList() {
      const cards = MICROTESTS.map((t, index) => {
        const done = this.isCompleted(t.id);

        return `
          <div class="mt-card ${done ? 'mt-card--done' : ''}" data-test-id="${t.id}" role="button" tabindex="0">
            <div class="mt-card-num">${index + 1}</div>
            <div class="mt-card-body">
              <div class="mt-card-title">${t.title}</div>
              <div class="mt-card-desc">${MT_DESCRIPTIONS[t.id.replace(/_\d+$/, '')] || ''}</div>
            </div>
            <div class="mt-card-status ${done ? 'mt-status--done' : ''}">
              ${done ? '✓ Hecho' : 'Pendiente'}
            </div>
          </div>`;
      }).join('');

      return `<div class="mt-list">${cards}</div><div id="rf-vuelta"></div>`;
    },

    renderQuestion() {
      const test = this.getTest(this.activeId);
      if (!test) return '';

      const q = test.questions[this.stepIndex];
      if (!q) return '';

      const selected = this.answers[q.id];

      const optionsHtml = q.options.map(opt => {
        const active = selected === opt.id;

        return `
          <button
            type="button"
            class="mt-option ${active ? 'mt-option--selected' : ''}"
            data-qid="${q.id}"
            data-opt="${opt.id}">
            <span>${opt.label}</span>
          </button>`;
      }).join('');

      return `
        <button
          type="button"
          class="mt-back"
          data-action="back-to-list">
          ← Volver a Perfil de Aprendizaje
        </button>

        <div class="mt-eyebrow">
          Microtest · ${test.title}
        </div>

        <div class="mt-progress">
          Pregunta ${this.stepIndex + 1} de ${test.questions.length}
        </div>

        <div class="mt-prompt">${q.prompt}</div>

        <div class="mt-options" data-i18n-partes>${optionsHtml}</div>

        <div class="mt-actions">
          <button
            type="button"
            class="mt-btn-continue"
            data-action="continue"
            ${this.canContinue() ? '' : 'disabled'}>
            ${this.stepIndex < test.questions.length - 1
              ? 'Continuar →'
              : 'Finalizar microtest →'}
          </button>
        </div>
      `;
    },

  renderStepDone() {
    const testId = this.activeId.replace('__done__', '');
    const test = this.getTest(testId);
    const next = this.nextPendingTest();
    return `
      <div class="mt-done-panel">
        <div class="mt-done-check">✓</div>
        <p class="mt-done-text">Listo. "${test.title}" quedó registrado — esto ayuda a que el Rey Filósofo afine tu acompañamiento.</p>
        <div class="mt-actions">
          <button type="button" class="mt-btn-continue" data-action="back-to-list">Volver a los microtests</button>
          ${next ? `<button type="button" class="mt-btn-secondary" data-action="open-test" data-test-id="${next.id}">Siguiente microtest →</button>` : ''}
        </div>
      </div>`;
  },

  renderFinal() {
    return `
      <div class="mt-done-panel">
        <div class="mt-done-check">✓</div>
        <p class="mt-done-text">${MT_FINAL_MESSAGE}</p>
        <div class="mt-actions">
          <button type="button" class="mt-btn-continue" data-rf-nav="perfil-aprendizaje">Ver mi perfil</button>
          <button type="button" class="mt-btn-secondary" data-action="back-to-list">Volver a los microtests</button>
        </div>
      </div>`;
  },

  bind(root) {
    root.querySelectorAll('.mt-card').forEach(card => {
      card.addEventListener('click', () => this.openTest(card.dataset.testId));
      card.addEventListener('keydown', ev => {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); this.openTest(card.dataset.testId); }
      });
    });
    root.querySelectorAll('.mt-option').forEach(btn => {
      btn.addEventListener('click', () => this.toggleOption(btn.dataset.qid, btn.dataset.opt));
    });
    const backBtn = root.querySelector('[data-action="back-to-list"]');
    if (backBtn) backBtn.addEventListener('click', () => this.backToList());
    const continueBtn = root.querySelector('[data-action="continue"]');
    if (continueBtn) continueBtn.addEventListener('click', () => this.nextStep());
    const nextTestBtn = root.querySelector('[data-action="open-test"]');
    if (nextTestBtn) nextTestBtn.addEventListener('click', () => this.openTest(nextTestBtn.dataset.testId));
  }
};


function setupAuthView() {
  const root = document.getElementById('viewContent') ||
               document.querySelector('.document-content');

  if (!root) return;

  const user =
    window.LDIdentityProvider &&
    typeof LDIdentityProvider.getUser === 'function'
      ? LDIdentityProvider.getUser()
      : null;

  if (user) {
    renderAuthenticatedUser(root, user);
  } else {
    renderLoginForm(root);
  }
}

function renderLoginForm(root) {
  root.innerHTML = `
    <div class="view rf2">
      <header class="rf2-head">
        <div class="view-eyebrow">Tu espacio</div>
        <h1 class="view-title">Mi cuenta</h1>
        <p class="rf2-lead">Puedes usar el Rey Filósofo como invitado. Con una cuenta, tu perfil de aprendizaje, tus documentos y tus insignias quedan guardados para que los retomes cuando quieras.</p>
      </header>

      <div class="rf2-panel rf2-auth">
        <form id="authForm" class="rf2-form" novalidate>
          <div id="authNameGroup" class="rf2-field" style="display:none;">
            <label for="authName">Nombre de usuario</label>
            <input id="authName" type="text" autocomplete="username">
          </div>

          <div class="rf2-field">
            <label for="authEmail">Correo electrónico</label>
            <input id="authEmail" type="email" autocomplete="email" required>
          </div>

          <div class="rf2-field">
            <label for="authPassword">Contraseña</label>
            <input id="authPassword" type="password" autocomplete="current-password" required>
          </div>

          <button type="submit" id="authSubmit" class="rf2-btn rf2-btn--primary rf2-btn--block">Iniciar sesión</button>
          <div id="authMessage" class="rf2-form-msg" role="status" aria-live="polite"></div>

          <div class="rf2-auth-alt">
            <button type="button" id="authToggle" class="rf2-link">¿No tienes cuenta? Crear cuenta</button>
            <button type="button" id="authGuest" class="rf2-link rf2-link--muted">Seguir como invitado</button>
          </div>
        </form>
      </div>

      <ul class="rf2-list rf2-list--small">
        <li>Tu perfil de aprendizaje se puede ver, cuestionar y borrar en cualquier momento.</li>
        <li>No mostramos tu perfil a otras personas ni lo usamos para compararte.</li>
      </ul>
    </div>
  `;

  const form = document.getElementById('authForm');
  const nameGroup = document.getElementById('authNameGroup');
  const nameInput = document.getElementById('authName');
  const submit = document.getElementById('authSubmit');
  const toggle = document.getElementById('authToggle');
  const guest = document.getElementById('authGuest');
  const message = document.getElementById('authMessage');

  let registerMode = false;

  toggle.addEventListener('click', () => {
    registerMode = !registerMode;

    nameGroup.style.display = registerMode ? 'block' : 'none';
    nameInput.required = registerMode;
    var pwd = document.getElementById('authPassword');
    if (pwd) pwd.setAttribute('autocomplete', registerMode ? 'new-password' : 'current-password');

    submit.textContent = registerMode
      ? 'Crear cuenta'
      : 'Iniciar sesión';

    toggle.textContent = registerMode
      ? '¿Ya tienes cuenta? Iniciar sesión'
      : '¿No tienes cuenta? Crear cuenta';

    message.textContent = '';
  });

  guest.addEventListener('click', () => {
    if (window.LDIdentityProvider &&
        typeof LDIdentityProvider.clear === 'function') {
      LDIdentityProvider.clear();
    }

    updateAuthStatusLabel();
    renderLoginForm(root);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    message.textContent = 'Procesando…';
    entrandoAqui = true;   // esta pantalla se actualiza sola al terminar
    submit.disabled = true;
    toggle.disabled = true;
    guest.disabled = true;

    try {
      if (!window.AuthService) {
        throw new Error('AuthService no está disponible.');
      }

      const email =
        document.getElementById('authEmail').value.trim();

      const password =
        document.getElementById('authPassword').value;

      let result;

      if (registerMode) {
        const name = nameInput.value.trim();

        if (!name) {
          throw new Error('Ingresa un usuario.');
        }

        const sessionId =
          window.LDIdentityProvider &&
          typeof LDIdentityProvider.getSessionId === 'function'
            ? LDIdentityProvider.getSessionId()
            : null;

        result = await AuthService.register(
          name,
          email,
          password,
          sessionId
        );
      } else {
        result = await AuthService.login(email, password);
      }

      const authenticatedUser =
        result && result.user
          ? result.user
          : (
              window.LDIdentityProvider &&
              typeof LDIdentityProvider.getUser === 'function'
                ? LDIdentityProvider.getUser()
                : null
            );

      updateAuthStatusLabel();
      renderAuthenticatedUser(root, authenticatedUser);

      if (window.CognitiveRuntime &&
          typeof CognitiveRuntime.refreshStrategy === 'function') {
        try {
          await CognitiveRuntime.refreshStrategy();
        } catch (error) {
          console.warn(
            'No se pudo refrescar la estrategia cognitiva:',
            error
          );
        }
      }

    } catch (error) {
      console.error('Error de autenticación:', error);

      message.textContent =
        error && error.message
          ? error.message
          : 'No fue posible completar la operación.';

      submit.disabled = false;
      toggle.disabled = false;
      guest.disabled = false;
    } finally {
      entrandoAqui = false;
    }
  });
}

var profileState = {
  authUser: null,
  data: {},
  root: null,
  pendingAvatar: null
};

var INTERESTS_OPTIONS = [
  'Filosofía','Política','Democracia','Historia','Ciencia','Tecnología',
  'Inteligencia artificial','Economía','Psicología','Sociología',
  'Antropología','Arte','Literatura','Música','Cine','Educación',
  'Derechos humanos','Ecología','Salud','Religión y espiritualidad'
];

var EDU_LABELS = {
  basica: 'Básica', media: 'Media', tecnica: 'Técnica',
  universitaria: 'Universitaria', posgrado: 'Posgrado',
  prefiero_no_decir: 'Prefiero no decir'
};

var AGE_LABELS = {
  menos_18: 'Menos de 18', '18_25': '18 a 25', '26_35': '26 a 35',
  '36_50': '36 a 50', '51_65': '51 a 65', mas_65: 'Más de 65',
  prefiero_no_decir: 'Prefiero no decir'
};

var PRONOUN_LABELS = {
  el: 'Él', ella: 'Ella', elle: 'Elle', prefiero_no_decir: 'Prefiero no decir'
};

// Galería de fotos (Unsplash, sin personas). Créditos en /assets/avatares/fotos/CREDITOS.md
var AVATARS = [
  { id: 'bosque', pid: 10, file: '/assets/avatares/fotos/bosque.jpg', label: 'Bosque' },
  { id: 'montana', pid: 29, file: '/assets/avatares/fotos/montana.jpg', label: 'Montaña' },
  { id: 'rio', pid: 28, file: '/assets/avatares/fotos/rio.jpg', label: 'Río' },
  { id: 'valle', pid: 62, file: '/assets/avatares/fotos/valle.jpg', label: 'Valle' },
  { id: 'colinas', pid: 46, file: '/assets/avatares/fotos/colinas.jpg', label: 'Colinas' },
  { id: 'costa', pid: 16, file: '/assets/avatares/fotos/costa.jpg', label: 'Costa' },
  { id: 'nube', pid: 38, file: '/assets/avatares/fotos/nube.jpg', label: 'Nube' },
  { id: 'gotas', pid: 41, file: '/assets/avatares/fotos/gotas.jpg', label: 'Gotas' },
  { id: 'cactus', pid: 35, file: '/assets/avatares/fotos/cactus.jpg', label: 'Cactus' },
  { id: 'pinas', pid: 80, file: '/assets/avatares/fotos/pinas.jpg', label: 'Piñas' },
  { id: 'flores', pid: 82, file: '/assets/avatares/fotos/flores.jpg', label: 'Flores' },
  { id: 'uvas', pid: 75, file: '/assets/avatares/fotos/uvas.jpg', label: 'Uvas' },
  { id: 'libro', pid: 24, file: '/assets/avatares/fotos/libro.jpg', label: 'Libro' },
  { id: 'faro', pid: 58, file: '/assets/avatares/fotos/faro.jpg', label: 'Faro' },
  { id: 'puerta', pid: 78, file: '/assets/avatares/fotos/puerta.jpg', label: 'Puerta' },
  { id: 'cafe', pid: 63, file: '/assets/avatares/fotos/cafe.jpg', label: 'Café' }
];

// Si la foto local aún no está en el servidor, se carga desde Picsum (misma foto de Unsplash).
function _photoFallback(a) {
  return a && a.pid ? ' onerror="this.onerror=null;this.src=\'https://picsum.photos/id/' + a.pid + '/256/256.jpg\'"' : '';
}

// Galería anterior: ya no se ofrece, pero se sigue mostrando a quien la eligió.
var LEGACY_GALLERY = ['fox','owl','cat','dog','wolf','bear','rabbit','turtle','octopus','whale','butterfly','leaf'];

function _normalize(str) {
  return String(str || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function _orDash(v) {
  if (v === null || v === undefined) return '—';
  var s = String(v).trim();
  return s.length ? s : '—';
}

function _avatarById(id) {
  for (var i = 0; i < AVATARS.length; i++) {
    if (AVATARS[i].id === id) return AVATARS[i];
  }
  return null;
}

function _avatarDisplayHtml(avatarValue, size, displayName) {
  var large = size === 'large';
  var cls = large ? 'profile-avatar-large' : 'profile-avatar-small';
  var value = avatarValue || 'initial';
  if (typeof value === 'string' && value.indexOf('upload:') === 0) {
    value = { kind: 'upload', value: value.slice(7) };
  }
  if (typeof value === 'object' && value) {
    if (value.kind === 'upload' && value.value) {
      var signedUrl = profileState.data && profileState.data.avatar &&
        profileState.data.avatar.kind === 'upload' &&
        profileState.data.avatar.value === value.value
        ? profileState.data.avatar_url
        : null;
      if (signedUrl) {
        return '<img src="' + escapeAuthHtml(signedUrl) + '" alt="" class="profile-avatar-img ' + cls + '">';
      }
      return '<div class="profile-avatar-badge ' + cls + '">' +
        escapeAuthHtml(String(displayName || 'U').trim().charAt(0).toUpperCase() || 'U') +
        '</div>';
    }
    if (value.kind === 'preset' && value.value) value = 'preset:' + value.value;
    else value = 'initial';
  }
  if (value.indexOf('legacy:') === 0) {
    var legacyId = value.slice(7);
    if (/^[a-z0-9_]+$/.test(legacyId)) {
      return '<img src="/assets/avatares/' + legacyId + '.svg" alt="" class="profile-avatar-img ' + cls + '">';
    }
  }
  if (value.indexOf('preset:') === 0) {
    var presetId = value.slice(7);
    var a = _avatarById(presetId);
    if (a) return '<img src="' + a.file + '"' + _photoFallback(a) + ' alt="" class="profile-avatar-img ' + cls + '">';
    if (LEGACY_GALLERY.indexOf(presetId) !== -1) {
      return '<img src="/assets/avatares/gallery/' + presetId + '.svg" alt="" class="profile-avatar-img ' + cls + '">';
    }
    // Mantener visibles los avatares antiguos hasta que la persona elija uno nuevo.
    if (/^[a-z0-9_]+$/.test(presetId)) {
      return '<img src="/assets/avatares/' + presetId + '.svg" alt="" class="profile-avatar-img ' + cls + '">';
    }
  }
  var initial = String(displayName || 'U').trim().charAt(0).toUpperCase() || 'U';
  return '<div class="profile-avatar-badge ' + cls + '">' + escapeAuthHtml(initial) + '</div>';
}

function _attachLogoutHandler(root) {
  var logout = document.getElementById('authLogout');
  if (!logout) return;
  logout.addEventListener('click', function () {
    if (window.AuthService && typeof AuthService.logout === 'function') {
      AuthService.logout();
    } else if (window.LDIdentityProvider && typeof LDIdentityProvider.clear === 'function') {
      LDIdentityProvider.clear();
    }
    updateAuthStatusLabel();
    renderLoginForm(root);
  });
}

function _setupCountryAutocomplete(inputId) {
  var input = document.getElementById(inputId);
  if (!input) return;

  var wrap = input.parentElement;
  var dropdown = wrap ? wrap.querySelector('.profile-autocomplete-dropdown') : null;
  if (!dropdown) return;

  var countries = (window.LD_COUNTRIES && Array.isArray(window.LD_COUNTRIES))
    ? window.LD_COUNTRIES
    : [];

  var normalized = countries.map(function (c) {
    return { label: c, norm: _normalize(c) };
  });

  function renderDropdown(query) {
    var q = _normalize(query).trim();
    if (q.length < 1) {
      dropdown.hidden = true;
      dropdown.innerHTML = '';
      return;
    }
    var matches = normalized.filter(function (c) {
      return c.norm.indexOf(q) === 0;
    }).slice(0, 8);

    if (!matches.length) {
      dropdown.hidden = true;
      dropdown.innerHTML = '';
      return;
    }

    dropdown.innerHTML = matches.map(function (c) {
      return '<div class="profile-autocomplete-item" data-value="' +
        escapeAuthHtml(c.label) + '">' + escapeAuthHtml(c.label) + '</div>';
    }).join('');

    dropdown.hidden = false;

    dropdown.querySelectorAll('.profile-autocomplete-item').forEach(function (item) {
      item.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        input.value = item.getAttribute('data-value');
        dropdown.hidden = true;
        dropdown.innerHTML = '';
      });
    });
  }

  input.addEventListener('input', function () {
    renderDropdown(input.value);
  });

  input.addEventListener('focus', function () {
    if (input.value) renderDropdown(input.value);
  });

  input.addEventListener('blur', function () {
    setTimeout(function () {
      dropdown.hidden = true;
    }, 200);
  });

  input.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      dropdown.hidden = true;
    }
  });
}

function renderAuthenticatedUser(root, user) {
  profileState.authUser = user || null;
  profileState.root = root;
  profileState.data = {};
  profileState.pendingAvatar = null;

  root.innerHTML = `
    <div class="view rf2">
      <div class="view-eyebrow">Tu espacio</div>
      <h1 class="view-title">Mi cuenta</h1>
      ${LDEspera.html('cargar', 'Cargando tu perfil…')}
    </div>
  `;

  if (window.ProfileService && typeof ProfileService.getUserInfo === 'function') {
    ProfileService.getUserInfo()
      .then(function (data) {
        profileState.data = data || {};
        renderProfileView(root);
      })
      .catch(function (err) {
        console.warn('[Usuario] No se pudo leer el perfil:', err.message);
        profileState.data = {};
        renderProfileView(root);
      });
  } else {
    renderProfileView(root);
  }
}

function renderProfileView(root) {
  var data = profileState.data || {};
  var authUser = profileState.authUser || {};

  var name = data.name || authUser.name || authUser.email || 'Usuario';
  var email = data.email || authUser.email || '';
  var displayName = _orDash(data.display_name);
  var bio = _orDash(data.bio);
  var eduLabel = EDU_LABELS[data.education_level] || '—';
  var ageLabel = AGE_LABELS[data.age_range] || '—';
  var pronounsLabel = PRONOUN_LABELS[data.pronouns] || '—';
  var nationality = _orDash(data.nationality);
  var country = _orDash(data.country);
  var interests = Array.isArray(data.interests) ? data.interests : [];

  var interestsHtml = interests.length
    ? '<div class="profile-interest-list">' +
        interests.map(function (i) {
          return '<span class="profile-interest-chip">' + escapeAuthHtml(i) + '</span>';
        }).join('') +
      '</div>'
    : '<span class="profile-empty">—</span>';

  var avatarValue = data.avatar && data.avatar.kind !== 'initial' ? data.avatar : (data.avatar_id ? { kind: 'preset', value: data.avatar_id } : 'initial');
  var avatarHtml = _avatarDisplayHtml(avatarValue, 'large', data.display_name || data.name);

  function row(label, value) {
    return '<div class="profile-view-row"><dt class="profile-view-label">' + label + '</dt><dd class="profile-view-value">' + value + '</dd></div>';
  }

  root.innerHTML = `
    <div class="view rf2">
      <div class="view-eyebrow">Tu espacio</div>
      <h1 class="view-title">Mi cuenta</h1>

      <section class="rf2-panel rf2-profile-head">
        <div class="profile-view-avatar">${avatarHtml}</div>
        <div class="rf2-profile-id">
          <div class="rf2-profile-name">${escapeAuthHtml(displayName !== '—' ? displayName : name)}</div>
          <div class="rf2-profile-mail">${escapeAuthHtml(email)}</div>
        </div>
        <button type="button" id="profileEdit" class="rf2-btn">Editar perfil</button>
      </section>

      <section class="rf2-panel">
        <h2 class="rf2-h2">Sobre ti</h2>
        <p class="profile-view-value--multiline">${escapeAuthHtml(bio)}</p>
        <dl class="rf2-dl">
          ${row('Pronombres', escapeAuthHtml(pronounsLabel))}
          ${row('Edad', escapeAuthHtml(ageLabel))}
          ${row('Nivel educacional', escapeAuthHtml(eduLabel))}
          ${row('Nacionalidad', escapeAuthHtml(nationality))}
          ${row('País de residencia', escapeAuthHtml(country))}
          ${row('Intereses', interestsHtml)}
        </dl>
        <p class="rf2-small">Estos datos son opcionales. Ayudan al tutor a elegir ejemplos cercanos; no se muestran a otras personas.</p>
      </section>

      <section class="rf2-panel">
        <h2 class="rf2-h2">Tu privacidad</h2>
        <p>Tu perfil de aprendizaje y la evidencia que lo sostiene son tuyos. No se muestran a otras personas ni se usan para compararte.</p>
        <button type="button" class="rf2-btn" data-rf-nav="expediente">Ver y borrar mi evidencia</button>
      </section>

      <section class="rf2-panel" id="rfCorreo" hidden></section>
      <section class="rf2-panel">
        <h2 class="rf2-h2">Tu clave de IA</h2>
        <p>Puedes usar la IA con tu propio cupo gratuito.</p>
        <button type="button" class="rf2-btn" data-rf-nav="mi-clave">Ver mi clave de IA</button>
      </section>

      <div id="profileMessage" class="profile-message"></div>

      <div class="rf2-session">
        <span class="profile-session-info">Sesión iniciada como <strong>${escapeAuthHtml(name)}</strong></span>
        <button type="button" id="authLogout" class="rf2-link rf2-link--muted">Cerrar sesión</button>
      </div>
    </div>
  `;

  if (window.LDCorreoConfirmado) LDCorreoConfirmado.montar(document.getElementById('rfCorreo'));

  var editBtn = document.getElementById('profileEdit');
  if (editBtn) {
    editBtn.addEventListener('click', function () {
      profileState.pendingAvatar = data.avatar && data.avatar.kind === 'preset' ? 'preset:' + data.avatar.value : (data.avatar && data.avatar.kind === 'upload' ? 'upload:' + data.avatar.value : (data.avatar_id ? 'legacy:' + data.avatar_id : 'initial'));
      renderProfileForm(root);
    });
  }

  _attachLogoutHandler(root);
  updateAuthStatusLabel();
}

function renderProfileForm(root) {
  var data = profileState.data || {};
  var authUser = profileState.authUser || {};

  var name = data.name || authUser.name || authUser.email || 'Usuario';
  var email = data.email || authUser.email || '';
  var displayName = data.display_name || '';
  var bio = data.bio || '';
  var edu = data.education_level || '';
  var age = data.age_range || '';
  var pronouns = data.pronouns || '';
  var nationality = data.nationality || '';
  var country = data.country || '';
  var interests = Array.isArray(data.interests) ? data.interests : [];
  var pendingAvatar = profileState.pendingAvatar;

  var interestsHtml = INTERESTS_OPTIONS.map(function (opt) {
    var selected = interests.indexOf(opt) !== -1 ? ' selected' : '';
    return '<button type="button" class="profile-interest-toggle' + selected +
      '" data-interest="' + escapeAuthHtml(opt) + '">' + escapeAuthHtml(opt) + '</button>';
  }).join('');

  var ageOptions = [
    { v: '', l: 'Prefiero no decir' },
    { v: 'menos_18', l: 'Menos de 18' },
    { v: '18_25', l: '18 a 25' },
    { v: '26_35', l: '26 a 35' },
    { v: '36_50', l: '36 a 50' },
    { v: '51_65', l: '51 a 65' },
    { v: 'mas_65', l: 'Más de 65' }
  ].map(function (o) {
    return '<option value="' + o.v + '"' + (age === o.v ? ' selected' : '') + '>' + o.l + '</option>';
  }).join('');

  var pronounOptions = [
    { v: '', l: 'Prefiero no decir' },
    { v: 'el', l: 'Él' },
    { v: 'ella', l: 'Ella' },
    { v: 'elle', l: 'Elle' }
  ].map(function (o) {
    return '<option value="' + o.v + '"' + (pronouns === o.v ? ' selected' : '') + '>' + o.l + '</option>';
  }).join('');

  var avatarHtml = _avatarDisplayHtml(pendingAvatar, 'small', displayName || name);

  var avatarGridHtml = '<button type="button" class="profile-avatar-option' +
    (pendingAvatar === 'initial' ? ' selected' : '') +
    '" data-avatar-id="initial"><span class="profile-avatar-initial-choice">' +
    escapeAuthHtml((displayName || name || 'U').trim().charAt(0).toUpperCase()) +
    '</span><small>Inicial</small></button>' + AVATARS.map(function (a) {
    var token = 'preset:' + a.id;
    var sel = pendingAvatar === token ? ' selected' : '';
    return '<button type="button" class="profile-avatar-option' + sel +
      '" data-avatar-id="' + token + '">' +
      '<img src="' + a.file + '"' + _photoFallback(a) + ' alt="" loading="lazy"><small>' + escapeAuthHtml(a.label) + '</small>' +
      '</button>';
  }).join('');

  root.innerHTML = `
    <div class="view rf2">
      <div class="view-eyebrow">Tu espacio</div>
      <h1 class="view-title">Editar perfil</h1>
      <div class="view-body rf2-panel">

        <div class="profile-avatar-block">
          ${avatarHtml}
          <div class="profile-avatar-actions">
            <button type="button" id="profileToggleAvatarGrid" class="profile-avatar-btn">Elegir de la galería</button>
            <label class="profile-avatar-btn profile-avatar-upload-label" for="profileAvatarUpload">Subir una foto</label>
            <input type="file" id="profileAvatarUpload" accept="image/jpeg,image/png,image/webp" hidden>
          </div>
          <div id="profileAvatarGrid" class="profile-avatar-grid" hidden>
            ${avatarGridHtml}
          </div>
        </div>

        <div class="profile-field">
          <label for="profileDisplayName">Nombre para mostrar</label>
          <input type="text" id="profileDisplayName" class="profile-input" maxlength="50" placeholder="${escapeAuthHtml(name)}" value="${escapeAuthHtml(displayName)}">
        </div>

        <div class="profile-field">
          <label for="profileBio">Sobre ti</label>
          <textarea id="profileBio" class="profile-input profile-textarea" maxlength="300" rows="4" placeholder="Si quieres, escribe una breve descripción.">${escapeAuthHtml(bio)}</textarea>
        </div>

        <div class="profile-field">
          <label for="profilePronouns">Pronombres</label>
          <select id="profilePronouns" class="profile-input">${pronounOptions}</select>
        </div>

        <div class="profile-field">
          <label for="profileAge">Edad</label>
          <select id="profileAge" class="profile-input">${ageOptions}</select>
        </div>

        <div class="profile-field">
          <label for="profileEdu">Nivel educacional</label>
          <select id="profileEdu" class="profile-input">
            <option value=""${edu === '' ? ' selected' : ''}>Prefiero no decir</option>
            <option value="basica"${edu === 'basica' ? ' selected' : ''}>Básica</option>
            <option value="media"${edu === 'media' ? ' selected' : ''}>Media</option>
            <option value="tecnica"${edu === 'tecnica' ? ' selected' : ''}>Técnica</option>
            <option value="universitaria"${edu === 'universitaria' ? ' selected' : ''}>Universitaria</option>
            <option value="posgrado"${edu === 'posgrado' ? ' selected' : ''}>Posgrado</option>
          </select>
        </div>

        <div class="profile-field">
          <label for="profileNationality">Nacionalidad</label>
          <div class="profile-autocomplete-wrap">
            <input type="text" id="profileNationality" class="profile-input" autocomplete="off" maxlength="60" placeholder="Empieza a escribir…" value="${escapeAuthHtml(nationality)}">
            <div class="profile-autocomplete-dropdown" hidden></div>
          </div>
        </div>

        <div class="profile-field">
          <label for="profileCountry">País de residencia</label>
          <div class="profile-autocomplete-wrap">
            <input type="text" id="profileCountry" class="profile-input" autocomplete="off" maxlength="60" placeholder="Empieza a escribir…" value="${escapeAuthHtml(country)}">
            <div class="profile-autocomplete-dropdown" hidden></div>
          </div>
        </div>

        <div class="profile-field">
          <label>Intereses</label>
          <div class="profile-interests-grid">${interestsHtml}</div>
        </div>

        <div class="profile-actions profile-actions--dual">
          <button type="button" id="profileSave" class="profile-save-btn">
            Guardar cambios
          </button>
          <button type="button" id="profileCancel" class="profile-cancel-btn">
            Cancelar
          </button>
        </div>

        <div id="profileMessage" class="profile-message"></div>
      </div>

      <div class="rf2-session">
        <span class="profile-session-info">Sesión iniciada como <strong>${escapeAuthHtml(name)}</strong></span>
        <button type="button" id="authLogout" class="rf2-link rf2-link--muted">Cerrar sesión</button>
      </div>
    </div>
  `;

  // Toggle del grid de avatares
  var toggleGrid = document.getElementById('profileToggleAvatarGrid');
  var grid = document.getElementById('profileAvatarGrid');
  if (toggleGrid && grid) {
    toggleGrid.addEventListener('click', function () {
      grid.hidden = !grid.hidden;
    });
  }

  // Selección de avatar
  root.querySelectorAll('.profile-avatar-option').forEach(function (btn) {
    btn.addEventListener('click', function () {
      profileState.pendingAvatar = btn.getAttribute('data-avatar-id');
      root.querySelectorAll('.profile-avatar-option').forEach(function (b) {
        b.classList.remove('selected');
      });
      btn.classList.add('selected');
      // Actualizar el badge/avatar grande
      var block = root.querySelector('.profile-avatar-block');
      var current = block.querySelector('.profile-avatar-img, .profile-avatar-badge');
      if (current) {
        var newHtml = _avatarDisplayHtml(profileState.pendingAvatar, 'small', displayName || name);
        var temp = document.createElement('div');
        temp.innerHTML = newHtml;
        block.replaceChild(temp.firstChild, current);
      }
    });
  });

  // Carga de foto: normaliza y comprime en el dispositivo antes de enviar.
  var uploadInput = document.getElementById('profileAvatarUpload');
  if (uploadInput) {
    uploadInput.addEventListener('change', async function () {
      var file = uploadInput.files && uploadInput.files[0];
      if (!file) return;
      if (['image/jpeg', 'image/png', 'image/webp'].indexOf(file.type) === -1) {
        alert('Selecciona una imagen JPG, PNG o WebP.');
        uploadInput.value = '';
        return;
      }
      if (file.size > 8 * 1024 * 1024) {
        alert('La imagen original no puede superar 8 MB.');
        uploadInput.value = '';
        return;
      }
      try {
        var image = await new Promise(function (resolve, reject) {
          var objectUrl = URL.createObjectURL(file);
          var img = new Image();
          img.onload = function () { URL.revokeObjectURL(objectUrl); resolve(img); };
          img.onerror = function () { URL.revokeObjectURL(objectUrl); reject(new Error('No se pudo leer la imagen.')); };
          img.src = objectUrl;
        });
        var canvas = document.createElement('canvas');
        var scale = Math.min(1, 512 / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        var ctx = canvas.getContext('2d');
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        var webp = canvas.toDataURL('image/webp', 0.82);
        if (!webp || webp.indexOf('data:image/webp;base64,') !== 0) {
          // Safari (iPhone) no siempre codifica WebP: se usa JPEG con fondo blanco.
          ctx.globalCompositeOperation = 'destination-over';
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          webp = canvas.toDataURL('image/jpeg', 0.85);
        }
        if (!webp || !/^data:image\/(webp|jpeg);base64,/.test(webp)) throw new Error('Este navegador no pudo procesar la imagen.');
        var encodedImage = webp.slice(webp.indexOf(',') + 1);
        if (Math.floor(encodedImage.length * 3 / 4) > 2 * 1024 * 1024) {
          throw new Error('La foto sigue siendo demasiado pesada. Prueba con otra imagen.');
        }
        var uploadButton = document.querySelector('.profile-avatar-upload-label');
        if (uploadButton) uploadButton.textContent = 'Subiendo…';
        var result = await ProfileService.uploadAvatar(webp);
        if (!result || !result.avatar || !result.avatar.value) throw new Error('El servidor no confirmó el almacenamiento de la foto.');
        profileState.pendingAvatar = 'upload:' + result.avatar.value;
        profileState.data = Object.assign({}, profileState.data, {
          avatar: result.avatar,
          avatar_url: result.avatar_url,
          avatar_id: null
        });
        window.dispatchEvent(new CustomEvent('profile:avatar-updated', { detail: profileState.data }));
        var avatarBlock = root.querySelector('.profile-avatar-block');
        var currentAvatar = avatarBlock && avatarBlock.querySelector('.profile-avatar-img, .profile-avatar-badge');
        if (currentAvatar) {
          var holder = document.createElement('div');
          holder.innerHTML = _avatarDisplayHtml({ kind: 'upload', value: result.avatar.value }, 'small', displayName || name);
          avatarBlock.replaceChild(holder.firstChild, currentAvatar);
        }
        root.querySelectorAll('.profile-avatar-option').forEach(function (button) { button.classList.remove('selected'); });
        var msg = document.getElementById('profileMessage');
        if (msg) { msg.textContent = 'Foto cargada y aplicada a tu perfil.'; msg.className = 'profile-message profile-message--ok'; }
      } catch (error) {
        alert('No se pudo subir la foto: ' + (error.message || 'error desconocido'));
      } finally {
        var uploadButton = document.querySelector('.profile-avatar-upload-label');
        if (uploadButton) uploadButton.textContent = 'Subir foto';
        uploadInput.value = '';
      }
    });
  }

  // Intereses
  root.querySelectorAll('.profile-interest-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      btn.classList.toggle('selected');
    });
  });

  // Autocomplete custom
  _setupCountryAutocomplete('profileNationality');
  _setupCountryAutocomplete('profileCountry');

  var saveBtn = document.getElementById('profileSave');
  var cancelBtn = document.getElementById('profileCancel');
  var message = document.getElementById('profileMessage');

  if (cancelBtn) {
    cancelBtn.addEventListener('click', function () {
      profileState.pendingAvatar = null;
      renderProfileView(root);
    });
  }

  if (saveBtn) {
    saveBtn.addEventListener('click', function () {
      message.textContent = 'Guardando…';
      message.className = 'profile-message';

      var selectedInterests = [];
      root.querySelectorAll('.profile-interest-toggle.selected').forEach(function (btn) {
        selectedInterests.push(btn.getAttribute('data-interest'));
      });

      var payload = {
        display_name: document.getElementById('profileDisplayName').value.trim() || null,
        bio: document.getElementById('profileBio').value.trim() || null,
        education_level: document.getElementById('profileEdu').value || null,
        age_range: document.getElementById('profileAge').value || null,
        pronouns: document.getElementById('profilePronouns').value || null,
        nationality: document.getElementById('profileNationality').value.trim() || null,
        country: document.getElementById('profileCountry').value.trim() || null,
        avatar: profileState.pendingAvatar && (profileState.pendingAvatar.indexOf('upload:') === 0 || profileState.pendingAvatar.indexOf('legacy:') === 0)
          ? undefined
          : (profileState.pendingAvatar === 'initial'
          ? { kind: 'initial', value: null }
          : (profileState.pendingAvatar && profileState.pendingAvatar.indexOf('preset:') === 0
            ? { kind: 'preset', value: profileState.pendingAvatar.slice(7) }
            : (profileState.pendingAvatar && profileState.pendingAvatar.indexOf('upload:') === 0
              ? { kind: 'upload', value: profileState.pendingAvatar.slice(7) }
              : { kind: 'initial', value: null }))),
        interests: selectedInterests
      };

      if (!window.ProfileService || typeof ProfileService.updateUserInfo !== 'function') {
        message.textContent = 'No se pudo guardar: servicio no disponible.';
        message.className = 'profile-message profile-message--error';
        return;
      }

      saveBtn.disabled = true;
      if (cancelBtn) cancelBtn.disabled = true;

      ProfileService.updateUserInfo(payload)
        .then(function (updated) {
          profileState.data = Object.assign({}, profileState.data, updated || payload);
          profileState.pendingAvatar = null;
          renderProfileView(root);
          window.dispatchEvent(new CustomEvent('profile:avatar-updated', { detail: profileState.data }));
          var msg = document.getElementById('profileMessage');
          if (msg) {
            msg.textContent = 'Cambios guardados.';
            msg.className = 'profile-message profile-message--ok';
            setTimeout(function () {
              var m2 = document.getElementById('profileMessage');
              if (m2) {
                m2.textContent = '';
                m2.className = 'profile-message';
              }
            }, 3000);
          }
        })
        .catch(function (err) {
          message.textContent = 'No se pudo guardar: ' + (err.message || 'error desconocido');
          message.className = 'profile-message profile-message--error';
          saveBtn.disabled = false;
          if (cancelBtn) cancelBtn.disabled = false;
        });
    });
  }

  _attachLogoutHandler(root);
  updateAuthStatusLabel();
}

function escapeAuthHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// La sesión también se abre desde la barra de arriba. Antes había que recargar para que «Mi cuenta» se enterara.
var entrandoAqui = false;
function aMedioResponder() {
  if (!mainContent || document.getElementById('authForm')) return false;
  return [].some.call(mainContent.querySelectorAll('textarea, input'), function (c) {
    return c.type === 'radio' || c.type === 'checkbox' ? c.checked !== c.defaultChecked : /^(text|search|email|url|)$/.test(c.type || '') || c.tagName === 'TEXTAREA' ? c.value.trim() !== (c.defaultValue || '').trim() : false;
  });
}
function alCambiarSesion() {
  if (entrandoAqui) return;
  sessionId = getOrCreateSessionId(); window.currentUserId = 'guest'; profileState.authUser = null; profileState.data = {};
  updateAuthStatusLabel();
  // Si la persona está contestando algo, no se le borra: verá su cuenta al cambiar de pestaña.
  if (!aMedioResponder()) navigateTo(currentView);
}

function updateAuthStatusLabel() {
  const label = document.getElementById('lblUserSync');

  if (!label) return;

  const authenticated =
    window.LDIdentityProvider &&
    typeof LDIdentityProvider.getMode === 'function' &&
    LDIdentityProvider.getMode() === 'authenticated';

  label.textContent = authenticated
    ? 'Usuario: Autenticado'
    : 'Usuario: Invitado (Local)';
}

function navigateTo(viewName) {
  // Crear documentos y la biblioteca viven ahora en la Academia.
  var mudadas = { biblioteca: 'crear', aprende: 'crear' };
  if (mudadas[viewName]) { window.location.href = '/pages/archive-template.html#espacio=' + mudadas[viewName]; return; }
  if (views[currentView] && views[currentView].onExit) {
    views[currentView].onExit();
  }

  currentView = viewName;
  renderView();

  if (views[currentView] && views[currentView].onEnter) {
    views[currentView].onEnter();
  }

  updateNavbarActiveState();
}

  function renderView() {
    var view = views[currentView];
    if (view) {
      document.title = view.title;

      var viewTitle = document.getElementById('viewTitle');
      if (viewTitle) {
        viewTitle.textContent = view.title;
      }

      mainContent.innerHTML = view.render();
      updateCognitiveInfo();
    } else {
      console.error('Vista no encontrada:', currentView);
      document.title = 'Rey Filósofo - Error';

      var errorTitle = document.getElementById('viewTitle');
      if (errorTitle) {
        errorTitle.textContent = 'Rey Filósofo - Error';
      }

      mainContent.innerHTML = '<p>Error: Vista no encontrada.</p>';
    }
  }

  function updateNavbarActiveState() {
    var parent = { microtests: 'perfil-aprendizaje', zdp: 'perfil-aprendizaje', expediente: 'perfil-aprendizaje', aprende: 'biblioteca', aprendizaje: 'inicio' }[currentView] || currentView;
    navbarLinks.forEach(link => {
      if (link.dataset.view === parent) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }

var views = {
    usuario: {
      title: 'Rey Filósofo — Mi cuenta',
      render: function() {
        return '<div class="view rf2"><div class="view-eyebrow">Tu espacio</div><h1 class="view-title">Mi cuenta</h1>' + LDEspera.html('cargar') + '</div>';
      },
      onEnter: function() {
        setupAuthView();
      }
    },

    'mi-clave': {
      title: 'Rey Filósofo — Mi clave de IA',
      render: function() {
        return '<div class="view rf2"><header class="rf2-head"><div class="view-eyebrow">Tu espacio</div><h1 class="view-title">Mi clave de IA</h1><p class="rf2-lead">LogoDemocracy comparte un crédito diario de IA entre todas las personas. Con tu propia clave gratuita de Groq, no dependes de él.</p></header><section id="rfMiClave"></section></div>';
      },
      onEnter: function() {
        if (window.LDClavePropia) LDClavePropia.montar(document.getElementById('rfMiClave'));
      }
    },

    inicio: {
      title: 'Rey Filósofo — Inicio',
      onEnter: function() {
        if (window.LDClavePropia) { LDClavePropia.sugerir(document.getElementById('rf-clave-sug')); LDClavePropia.credito(document.getElementById('rf-credito')); }
        var updateCta = function() {
          if (typeof CurrentUser === 'undefined') return;
          var cta = document.getElementById('rf-cta-crear-cuenta');
          if (cta) cta.style.display = CurrentUser.exists() ? 'none' : '';
        };
        updateCta();
        if (!window._rfCtaBound && typeof EventBus !== 'undefined' && EventBus.on) {
          window._rfCtaBound = true;
          EventBus.on('identity:changed', updateCta);
        }
        if (window.ReyFilosofoHipotesis && window.ReyFilosofoHipotesis.mountNext) {
          window.ReyFilosofoHipotesis.mountNext(document.getElementById('rf-next'));
        }
        RFProgreso.con(function (g) {
          var r = document.getElementById('rf-progreso');
          if (!r || !Object.keys(g).length) return;   // sin logros todavía, la portada no muestra anillos vacíos
          r.innerHTML = RFProgreso.resumen(g); r.hidden = false;
        });
      },
      render: function() {
        return `
          <div class="view rf2">
            <header class="rf2-head">
              <div class="view-eyebrow">Tu perfil y tu progreso · beta</div>
              <h1 class="view-title">Rey Filósofo eres tú</h1>
              <p class="rf2-lead">Aquí ves lo que vas aprendiendo en todos los módulos de LogoDemocracy. Y en cualquier módulo, el botón redondo con tu foto (abajo a la derecha) abre al Rey Filósofo como tutor: tu alter ego para pensar en voz alta.</p>
            </header>

            <section class="rf-next" id="rf-next" aria-live="polite"></section>

            <section class="rf2-section" data-modulo="viaje">
              <a class="rf-viaje" href="/pages/viaje.html">
                <img src="/assets/images/viaje/portada.webp" width="720" height="405" alt="" loading="lazy" decoding="async">
                <span><strong>El rey sin reino</strong><span>Un viaje de cinco capítulos en la nave Ulises. Mientras decides qué creer, el Rey Filósofo conoce cómo aprendes.</span><b>Empezar o seguir el viaje →</b></span>
              </a>
            </section>

            <section class="rf2-section" id="rf-credito" style="display:none"></section>

            <section class="rf2-section" id="rf-progreso" hidden></section>

            <section class="rf2-section">
              <h2 class="rf2-h2">Cómo funciona</h2>
              <ol class="rf-flow">
                <li><strong>Trabajas en cualquier módulo.</strong> Lees en la Academia, resuelves en Principia Matemática, comparas en «¿En qué se parece?». Cuando algo no se entiende, tocas el botón del Rey Filósofo y le preguntas.</li>
                <li><strong>Pides la ayuda que necesitas.</strong> Primero una pista; si hace falta, un ejemplo, una comparación o la explicación completa.</li>
                <li><strong>Lo dices con tus palabras.</strong> Al final explicas la idea a tu manera. Eso, y no una nota, es lo que cuenta.</li>
                <li><strong>Tu perfil se ajusta, y tú lo puedes discutir.</strong> Con lo que haces, el tutor arma una hipótesis sobre cómo aprendes. Siempre puedes verla, cuestionarla o borrarla.</li>
                <li><strong>La ayuda va bajando.</strong> Cuando el tutor cree que ya puedes, te da menos y te lo dice. Si la necesitas, la pides. La meta es que cada vez lo necesites menos.</li>
              </ol>
            </section>

            <details class="rf2-more">
              <summary>Saber más</summary>
              <p><strong>De dónde viene el nombre.</strong> En <em>La República</em>, Platón imaginó al filósofo-rey: alguien preparado para gobernar por su capacidad de examinar la realidad. LogoDemocracy invierte la idea: no hay un rey que gobierna a su pueblo, sino personas que aprenden a gobernar su propio entendimiento.</p>
              <p><strong>Lo que no hace.</strong> No te pone notas, no te compara con nadie y no intenta retenerte. En una red social un algoritmo decide qué ves; aquí decides tú qué quieres comprender.</p>
              <p><strong>Lo que todavía no hace.</strong> Por ahora, decidir si tu explicación captó la idea lo hace el tutor (una IA), y así se indica cada vez. El siguiente paso es comprobarlo también contra las ideas clave de cada documento, con una regla fija que se pueda repetir.</p>
            </details>

            <section class="rf2-cta" id="rf-clave-sug" style="display:none"></section>

            <section class="rf2-cta" id="rf-cta-crear-cuenta">
              <div>
                <div class="rf2-cta-title">Guarda tu recorrido</div>
                <p class="rf2-cta-text">Puedes usar el Rey Filósofo como invitado. Con una cuenta, tu perfil y tus documentos quedan guardados.</p>
              </div>
              <button type="button" class="rf2-btn rf2-btn--primary" data-rf-nav="usuario">Crear cuenta o iniciar sesión</button>
            </section>
          </div>
        `;
      }
    },

    // Vistas antiguas: hoy viven dentro de Inicio y de Mi perfil.
    aprendizaje: {
      title: 'Rey Filósofo — Inicio',
      render: function() { return ''; },
      onEnter: function() { setTimeout(function () { navigateTo('inicio'); }, 0); }
    },

    zdp: {
      title: 'Rey Filósofo — Mi perfil de aprendizaje',
      render: function() { return ''; },
      onEnter: function() { window._rfFocus = 'zdp'; setTimeout(function () { navigateTo('perfil-aprendizaje'); }, 0); }
    },

    expediente: {
      title: 'Rey Filósofo — Mi perfil de aprendizaje',
      render: function() { return ''; },
      onEnter: function() { window._rfFocus = 'expediente'; setTimeout(function () { navigateTo('perfil-aprendizaje'); }, 0); }
    },

        prueba: {
      title: 'Rey Filósofo — Ponte a prueba',
      render: function() {
        return `
          <div class="view">
            <div class="view-eyebrow">Aprendizaje activo</div>
            <h1 class="view-title">Ponte a prueba</h1>
            <div class="view-body">
              <p>
                Aquí podrás responder preguntas sobre los contenidos que
                has estudiado en la Academia.
              </p>
              <p>
                El objetivo no es obtener una nota ni competir con otras
                personas. Es descubrir qué comprendes y dónde todavía
                existen dificultades.
              </p>
              <p>
                Tus respuestas podrán aportar nueva evidencia al perfil
                de aprendizaje y a tu Zona de Desarrollo Próximo.
              </p>
              <p class="epistemic">
                <strong>Equivocarse también produce información.</strong>
              </p>
              <p>
                La selección de contenidos y preguntas se conectará
                posteriormente con los documentos reales de la Academia.
              </p>
            </div>
          </div>
        `;
      }
    },

    biblioteca: {
      title: 'Rey Filósofo — Mi biblioteca',
      render: function() {
        return `
          <div class="view rf2">
            <div class="view-eyebrow">Tu espacio</div>
            <h1 class="view-title">Mi biblioteca</h1>
            <p class="rf2-lead">Tres estantes: tus cursos de cinco documentos, libros completos de dominio público para leer en el teléfono e historias ilustradas con licencia abierta. Todo lo que lees aquí alimenta tu perfil de aprendizaje.</p>
            <nav class="rf-shelf-nav" aria-label="Estantes">
              <a href="#rf-estante-cursos">Mis cursos</a><a href="#rf-estante-libros">Libros completos</a><a href="#rf-estante-historias">Historias ilustradas</a>
            </nav>
            <h2 class="rf-shelf-title" id="rf-estante-cursos">Mis cursos</h2>
            <div class="rf2-actions rf2-actions--top"><button type="button" class="rf2-btn rf2-btn--primary" data-rf-nav="aprende">+ Crear un curso nuevo</button></div>
            <div id="rf-biblioteca-root"></div>
            <div id="rf-lecturas-root"></div>
          </div>
        `;
      },
      onEnter: function() {
        if (window.ReyFilosofoBiblioteca && typeof window.ReyFilosofoBiblioteca.mount === 'function') {
          window.ReyFilosofoBiblioteca.mount();
        } else {
          console.error('[RF] ReyFilosofoBiblioteca no está cargado.');
        }
        var lecturas = document.getElementById('rf-lecturas-root');
        if (lecturas && window.ReyFilosofoLecturas) window.ReyFilosofoLecturas.mount(lecturas);
      },
      onExit: function() {
        if (window.ReyFilosofoBiblioteca && typeof window.ReyFilosofoBiblioteca.unmount === 'function') {
          window.ReyFilosofoBiblioteca.unmount();
        }
      }
    },

    aprende: {
      title: 'Rey Filósofo — Aprende lo que tú quieras',
      render: function() {
        return `
          <div class="view">
            <div class="view-eyebrow">Aprendizaje autodirigido</div>
            <h1 class="view-title">Aprende lo que tú quieras</h1>
            <div id="rf-libreria-root"></div>
          </div>
        `;
      },
      onEnter: function() {
        if (window.ReyFilosofoLibreria && typeof window.ReyFilosofoLibreria.mount === 'function') {
          window.ReyFilosofoLibreria.mount();
        } else {
          console.error('[RF] ReyFilosofoLibreria no está cargado.');
        }
      },
      onExit: function() {
        if (window.ReyFilosofoLibreria && typeof window.ReyFilosofoLibreria.unmount === 'function') {
          window.ReyFilosofoLibreria.unmount();
        }
      }
    },

    pregunta: {
      title: 'Rey Filósofo — Pregunta del día',
      render: function() {
        return `
          <div class="view">
            <div class="view-eyebrow">Comunidad</div>
            <h1 class="view-title">Pregunta del día</h1>
            <div class="view-body">
              <p>
                Cada día LogoDemocracy podrá plantear una pregunta para
                abrir una conversación entre las personas que participan
                en la plataforma.
              </p>
              <p>
                Puedes responder si quieres. También podrás leer las
                respuestas de otras personas y participar comentándolas.
              </p>
              <p class="epistemic">
                <strong>No se trata de ganar una discusión. Se trata de
                pensar juntos.</strong>
              </p>
              <p>
                La primera versión será deliberadamente sencilla:
                una pregunta, respuestas y comentarios.
              </p>
            </div>
          </div>
        `;
      }
    },

    chat: {
      title: 'Rey Filósofo — Conversación',
      render: function() {
        return `
          <div class="view chat-view">
            <div class="view-eyebrow">Chat de Tutoría</div>
            <h1 class="view-title">Tu Conversación con el Rey Filósofo</h1>
            <div class="view-body chat-container">
              <div id="chat-messages" class="chat-messages">
                <!-- Mensajes del chat se insertarán aquí -->
              </div>
              <div class="chat-input-area">
                <input type="text" id="chat-input" placeholder="Escribe tu mensaje..." autocomplete="off">
                <button id="send-button" class="btn btn-primary">Enviar</button>
              </div>
            </div>
          </div>
        `;
      },
      onEnter: function() {
        document.getElementById('chat-input').focus();
        setupChatEventListeners();
      },
      onExit: function() {
        removeChatEventListeners();
      }
    },
    about: {
      title: 'Rey Filósofo — Acerca de',
      render: function() {
        return `
          <div class="view">
            <div class="view-eyebrow">Información Adicional</div>
            <h1 class="view-title">Acerca del Rey Filósofo</h1>
            <div class="view-body">
              <p>El Rey Filósofo es un sistema de tutoría cognitiva avanzada diseñado para mejorar la alfabetización epistemológica y el pensamiento crítico de los usuarios. Utiliza modelos inspirados en la psicología del desarrollo de Vygotsky y teorías de la argumentación para ofrecer una guía personalizada.</p>
              <p>Mediante el análisis de tus interacciones y tu progreso en microtests, el sistema adapta su estrategia pedagógica para ofrecer el soporte más adecuado a tu Zona de Desarrollo Próximo.</p>
              <p>Este proyecto es un esfuerzo continuo para democratizar el acceso a herramientas de pensamiento crítico y apoyar el aprendizaje autodirigido en temas complejos.</p>
            </div>
            <div class="view-actions">
              <button class="btn btn-secondary" onclick="window.ReyFilosofo.navigateTo('inicio')">Volver al Inicio</button>
            </div>
          </div>
        `;
      }
    },
  insignias: {
      title: 'Rey Filósofo — Mi progreso',
      render: function() {
        return '<div class="view rf2">' +
          '<h1 class="view-title">Mi progreso</h1>' +
          '<p class="rf2-lead">Lo que ya lograste en cada módulo y lo que tienes más cerca. No hay puntajes ni comparación con otras personas.</p>' +
          '<div id="rf-ins-root">' + LDEspera.html('cargar', 'Cargando tu progreso…') + '</div>' +
        '</div>';
      },
      onEnter: function() {
        var root = document.getElementById('rf-ins-root');
        RFProgreso.con(function (g) { root.innerHTML = RFProgreso.completo(g); if (window.RFCrecimiento) RFCrecimiento.progreso(document.getElementById('rf-antes')); }, function () { root.innerHTML = '<p class="rf-hip-small">No pudimos cargar tu progreso. Recarga la página.</p>'; });
      }
    },
  'perfil-aprendizaje': {
      title: 'Rey Filósofo — Mi perfil de aprendizaje',
      render: function() {
        return '<div class="view rf2">' +
          '<div class="view-eyebrow">Tu aprendizaje</div>' +
          '<h1 class="view-title">Mi perfil de aprendizaje</h1>' +
          '<div id="rf-hip-root"></div>' +
        '</div>';
      },
      onEnter: function() {
        // Contrato hipotesis-aprendizaje v1 (rey-filosofo-hipotesis.js)
        if (window.ReyFilosofoHipotesis && typeof window.ReyFilosofoHipotesis.mount === 'function') {
          var focus = window._rfFocus; window._rfFocus = null;
          window.ReyFilosofoHipotesis.mount('perfil-aprendizaje', document.getElementById('rf-hip-root'), { focus: focus });
        } else {
          console.error('[RF] ReyFilosofoHipotesis no está cargado.');
        }
      },
      onExit: function() {
        if (window.ReyFilosofoHipotesis && typeof window.ReyFilosofoHipotesis.unmount === 'function') {
          window.ReyFilosofoHipotesis.unmount();
        }
      }
    },

  microtests: {
    title: 'Rey Filósofo — Microtests',
    render: function() {
      return `
        <div class="view rf2">
          <header class="rf2-head">
            <button type="button" class="rf2-link rf2-back" data-rf-nav="perfil-aprendizaje">← Mi perfil de aprendizaje</button>
            <div class="view-eyebrow">Cómo empezamos</div>
            <h1 class="view-title">Microtests</h1>
            <p class="rf2-lead">Cinco actividades breves que abren tu hipótesis de aprendizaje. Preguntan cómo prefieres entrar a un contenido nuevo y cómo reconstruyes lo que dice un texto.</p>
            <ul class="rf2-tags" aria-label="Condiciones">
              <li>Opcionales</li><li>Sin puntajes</li><li>Sin comparaciones</li>
            </ul>
          </header>
          <div id="mtRoot"></div>
          <aside class="rf2-note">
            <strong>Un punto de partida, no un veredicto.</strong>
            Lo que una persona dice preferir no siempre es lo que mejor le funciona. Por eso tu hipótesis se pone a prueba después, cuando lees en la Academia y conversas con el tutor.
          </aside>
          <div class="rf2-actions">
            <button type="button" class="rf2-btn" data-rf-nav="perfil-aprendizaje">Volver a mi perfil</button>
          </div>
        </div>
      `;
    },
    onEnter: function() {
      var root = document.getElementById('mtRoot');

      if (root) {
        root.innerHTML =
          LDEspera.html('cargar', 'Cargando Microtests...');
      }

      MT_ENGINE.hydrate();
    },
    onExit: function() {
      // Los listeners del motor pertenecen al DOM de #mtRoot
      // y desaparecen al abandonar la vista.
    }
  },
  };


  var CONFIG = window.CONFIG || {
    SESSION_STORAGE_KEY: 'rey-filosofo-session-id',
    API_BASE_URL: 'http://localhost:3000' // Default if not provided
  };

// ChatUI Placeholder (debe existir en el entorno real)
  var ChatUI = window.ChatUI || {
    showLoading: function(isLoading) {
      console.log(`ChatUI: Loading state set to ${isLoading}`);
      const sendButton = document.getElementById('send-button');
      if (sendButton) {
        sendButton.disabled = isLoading;
        sendButton.textContent = isLoading ? 'Enviando...' : 'Enviar';
      }
      const chatInput = document.getElementById('chat-input');
      if (chatInput) {
        chatInput.disabled = isLoading;
      }
    }
  };

// --- Variables y Funciones del Chat ---
  var chatInput;
  var chatMessages;
  var sendButton;
  var ApiClient; // Asegúrate de que esto esté bien inicializado en `init`

  function setupChatEventListeners() {
    chatInput = document.getElementById('chat-input');
    chatMessages = document.getElementById('chat-messages');
    sendButton = document.getElementById('send-button');

    if (chatInput) {
      chatInput.addEventListener('keypress', handleChatInputKeypress);
    }
    if (sendButton) {
      sendButton.addEventListener('click', handleSendMessage);
    }
  }

  function removeChatEventListeners() {
    if (chatInput) {
      chatInput.removeEventListener('keypress', handleChatInputKeypress);
    }
    if (sendButton) {
      sendButton.removeEventListener('click', handleSendMessage);
    }
  }

  async function handleSendMessage() {
    var message = chatInput.value.trim();
    if (message === '') {
      return;
    }

    appendMessage('user', message);
    chatInput.value = '';
    isLoading = true;
    ChatUI.showLoading(true);

    try {
      // Hito 5.3: Adjuntar el contexto cognitivo actual a cada mensaje del usuario
      var context = getCognitiveContext();
      var response = await ApiClient.post('/api/chat', {
        sessionId: sessionId,
        message: message,
        cognitiveContext: context // Adjuntamos el contexto cognitivo
      });
      appendMessage('system', response.reply);
    } catch (error) {
      console.error('Error al enviar mensaje:', error);
      appendMessage('system', 'Lo siento, hubo un error al procesar tu solicitud.');
    } finally {
      isLoading = false;
      ChatUI.showLoading(false);
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }
  }

  function appendMessage(sender, text) {
    var messageElement = document.createElement('div');
    messageElement.classList.add('chat-message', sender);
    messageElement.textContent = text;
    chatMessages.appendChild(messageElement);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function handleChatInputKeypress(event) {
    if (event.key === 'Enter' && !isLoading) {
      handleSendMessage();
    }
  }

  function updateCognitiveInfo() {
    var lblZdp = document.getElementById('lbl-zdp-strategy');
    var lblSync = document.getElementById('lbl-sync-status');
    var userLabel = document.getElementById('user-label'); // Assuming user-label exists

    if (userLabel) {
        // Asignar currentUserId para que el contexto cognitivo pueda usarlo
        // Aquí se puede determinar si es un usuario autenticado o invitado
        // Para esta misión, si no hay un usuario logueado, lo tratamos como invitado.
        // `window.currentUserId` será utilizado por `CognitiveRuntime.getUserContext()`
        if (window.currentUserId === 'guest') { // Only modify if still default 'guest'
            window.currentUserId = userLabel.textContent.includes('Invitado') ? 'guest-' + sessionId.substring(0,8) : 'authenticated-user-id'; // Placeholder for real user ID
        }
    }


    if (userLabel && lblZdp) {
      var context = getCognitiveContext();
      if (context && context.currentStrategy) {
        lblZdp.textContent = 'ZPD: ' + (context.currentStrategy.name || context.currentStrategy);
      } else {
        lblZdp.textContent =
          'ZPD: Estrategia Vinculada';
      }

    } else if (userLabel && lblSync) {

      var isLoggedIn =
        !userLabel.textContent.includes('Invitado');

      lblSync.textContent = isLoggedIn
        ? 'Usuario: Autenticado (Local)'
        : 'Usuario: Invitado (Local)';
    }
  }


  // --- Inicialización ---

  function init() {
    // Inicializar ApiClient (asumiendo que está definido en otro lugar o globalmente)
    if (typeof window.ApiClient === 'undefined') {
        console.warn("ApiClient no está disponible globalmente. Usando un placeholder.");
        window.ApiClient = {
            post: async (path, data) => {
                console.log(`Placeholder ApiClient: POST ${path}`, data);
                // Simulate backend response
                return new Promise(resolve => setTimeout(() => {
                    resolve({ success: true, reply: 'Mensaje de respuesta simulado.' });
                }, 300));
            }
        };
    }
    ApiClient = window.ApiClient; // Make it accessible within this IIFE

    mainContent = document.getElementById('viewContent');
    navbarLinks = document.querySelectorAll('.pnav-item');

    navbarLinks.forEach(link => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        // closest(): el clic puede caer en el ícono dentro del botón.
        var item = event.target.closest('.pnav-item');
        if (item && item.dataset.view) navigateTo(item.dataset.view);
      });
    });

    // Enlaces internos del contenido: cualquier elemento con data-rf-nav="vista".
    if (mainContent && !mainContent._rfNavBound) {
      mainContent._rfNavBound = true;
      mainContent.addEventListener('click', function (event) {
        var target = event.target.closest('[data-rf-nav]');
        if (!target) return;
        event.preventDefault();
        navigateTo(target.getAttribute('data-rf-nav'));
        window.scrollTo(0, 0);
      });
    }

    sessionId = getOrCreateSessionId(); // Obtener o crear sessionId

    // Establecer la vista inicial (#biblioteca, #perfil-aprendizaje… abren esa pestaña)
    var rfHash = (location.hash || '').replace('#', '');
    navigateTo(['perfil-aprendizaje', 'insignias', 'usuario', 'mi-clave'].indexOf(rfHash) >= 0 ? rfHash : (rfHash === 'biblioteca' ? 'biblioteca' : 'inicio'));

    // Exponer funciones necesarias globalmente para interactuar desde el HTML u otros scripts
    window.ReyFilosofo = {
      navigateTo: navigateTo,
      // Puedes añadir más funciones aquí si son necesarias
    };

    if (typeof EventBus !== 'undefined' && EventBus.on) EventBus.on('auth:changed', function () { if (!entrandoAqui) setTimeout(alCambiarSesion, 0); });

    updateCognitiveInfo(); // Llamada inicial para establecer la info en la UI
  }

  // Ejecutar cuando el DOM esté listo
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();

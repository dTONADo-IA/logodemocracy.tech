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
    id: 'brujula',
    number: 1,
    title: 'Tu brújula explicativa',
    objective: 'Estilo explicativo preferente',
    intro: `<p>Cada persona entiende mejor cuando le explican las cosas de una manera particular. Esta actividad nos ayudará a descubrir qué tipo de explicación te resulta más clara e intuitiva.</p>`,
    questions: [
      {
        id: 'estilo',
        type: 'single',
        prompt: 'Imagina que estás empezando a aprender qué es el "efecto de arrastre" en el comportamiento social. ¿Cuál de estas explicaciones te ayudaría más a comprenderlo?',
        options: [
          { id: 'A', label: 'Es como cuando estás en un concierto y, aunque no sepas bien la canción, terminas aplaudiendo con los demás. El efecto de arrastre es esa tendencia a hacer lo que hace la mayoría.' },
          { id: 'B', label: 'Primero definamos el fenómeno: ocurre cuando una persona adopta una conducta o creencia solo porque muchos otros lo hacen. Después veremos cómo se ha estudiado en economía y psicología social, y terminaremos con ejemplos cotidianos.' },
          { id: 'C', label: 'Se trata de una forma de influencia social informativa y normativa en la que la persona utiliza las acciones de los demás como heurística para decidir, especialmente en situaciones ambiguas.' },
          { id: 'D', label: 'Te lo explicaré con pasos cortos: 1) Estás en una situación nueva. 2) No tienes claro qué hacer. 3) Observas a la gente a tu alrededor. 4) Haces lo mismo que ellos para no equivocarte o para encajar.' }
        ]
      }
    ],
    compute(a) {
      const map = { A: 'analogico', B: 'secuencial_estructurado', C: 'conceptual', D: 'paso_a_paso' };
      return { estilo_explicativo: map[a.estilo?.[0]] || null };
    }
  },
  {
    id: 'ejemplos',
    number: 2,
    title: 'El poder de los ejemplos',
    objective: 'Aprendizaje mediante ejemplos',
    intro: `<p>Un buen ejemplo puede iluminar una idea. Nos interesa conocer qué clase de situaciones te ayudan a conectar mejor con un concepto.</p>
            <p style="color:rgba(229,231,235,.55); font-size:.8rem;"><strong>Concepto: Sesgo de disponibilidad.</strong> Es la tendencia a sobrestimar la probabilidad de sucesos que recordamos con facilidad.</p>`,
    questions: [
      {
        id: 'ejemplos_elegidos',
        type: 'multi',
        min: 2, max: 2, ordered: false,
        prompt: 'De los siguientes ejemplos, escoge los dos que te resulten más ilustrativos.',
        options: [
          { id: '1', label: 'Después de ver muchas noticias sobre accidentes aéreos, una persona cree que volar es más peligroso que conducir, aunque las estadísticas muestran lo contrario.', tag: 'mediatico_social' },
          { id: '2', label: 'Como acabas de leer un libro sobre tiburones, al meterte al mar sientes más miedo del que realmente tiene sentido estadístico.', tag: 'cotidiano' },
          { id: '3', label: 'Un inversor sobrestima el éxito de una criptomoneda porque todos sus amigos hablan de ella en redes sociales, ignorando datos de mercado más amplios.', tag: 'mediatico_social' },
          { id: '4', label: 'Un médico, tras atender varios casos raros seguidos, empieza a diagnosticar esa enfermedad con más frecuencia de la real.', tag: 'profesional' }
        ]
      },
      {
        id: 'razon',
        type: 'single',
        prompt: '¿Qué hizo que esos ejemplos te resultaran más útiles?',
        options: [
          { id: 'A', label: 'Eran situaciones muy cotidianas en las que puedo imaginarme fácilmente.' },
          { id: 'B', label: 'Reflejaban contextos serios (salud, finanzas) que me interesan.' },
          { id: 'C', label: 'Mostraban cómo los medios o el entorno social influyen en el pensamiento.' }
        ]
      }
    ],
    compute(a) {
      const razonMap = { A: 'cercania', B: 'relevancia_tematica', C: 'impacto_social' };
      const tagById = { '1': 'mediatico_social', '2': 'cotidiano', '3': 'mediatico_social', '4': 'profesional' };
      const tags = [...new Set((a.ejemplos_elegidos || []).map(id => tagById[id]).filter(Boolean))];
      return {
        preferencia_ejemplos: (a.ejemplos_elegidos || []).length === 2 ? 'alta' : 'media',
        contexto_ejemplo: tags,
        razon_utilidad_ejemplo: razonMap[a.razon?.[0]] || null
      };
    }
  },
  {
    id: 'puentes',
    number: 3,
    title: 'Construyendo puentes',
    objective: 'Preferencia y tipo de analogías',
    intro: `<p>Las comparaciones inesperadas suelen ayudar a ver un tema desde otro ángulo. Queremos saber qué tipo de analogías te parecen más inspiradoras.</p>
            <p style="color:rgba(229,231,235,.55); font-size:.8rem;"><strong>Concepto: Democracia deliberativa.</strong> Un sistema donde las decisiones se toman mediante discusión razonada y abierta, no solo por votación.</p>`,
    questions: [
      {
        id: 'analogias',
        type: 'multi',
        min: 2, max: 2, ordered: true,
        prompt: 'Elige las dos analogías que creas que mejor representan la democracia deliberativa, en el orden en que las toques (1.ª la más potente).',
        options: [
          { id: 'taller', label: 'Es como un taller de cocina colectiva donde se discute la receta antes de cocinar.' },
          { id: 'ecosistema', label: 'Es como un ecosistema donde distintas especies (opiniones) interactúan y se regulan mutuamente.' },
          { id: 'jazz', label: 'Es como una partitura de jazz: hay estructura, pero cada músico improvisa escuchando a los demás.' },
          { id: 'andamio', label: 'Es como un andamio que se construye entre varias personas mientras lo usan para alcanzar un lugar más alto.' }
        ]
      },
      {
        id: 'razon_analogia',
        type: 'single',
        prompt: '¿Qué característica de la analogía que pusiste en primer lugar te resultó más reveladora?',
        options: [
          { id: 'A', label: 'La idea de construcción colectiva.' },
          { id: 'B', label: 'La noción de equilibrio o interdependencia.' },
          { id: 'C', label: 'La combinación de reglas y libertad.' },
          { id: 'D', label: 'La imagen de un proceso vivo y cambiante.' }
        ]
      }
    ],
    compute(a) {
      const domMap = { taller: 'colaborativa', ecosistema: 'sistemica', jazz: 'creativa', andamio: 'constructiva' };
      const razonMap = { A: 'construccion', B: 'equilibrio', C: 'armonia', D: 'proceso' };
      const primera = (a.analogias || [])[0];
      return {
        preferencia_analogias: 'alta',
        tipo_analogia_dominante: domMap[primera] || null,
        razon_analogica: razonMap[a.razon_analogia?.[0]] || null
      };
    }
  },
  {
    id: 'mapa_camino',
    number: 4,
    title: 'El mapa o el camino',
    objective: 'Orientación práctica vs. teórica',
    intro: `<p>Cuando te encuentras con un concepto nuevo, algunas personas se sienten atraídas por cómo aplicarlo, y otras prefieren explorar sus fundamentos. Esta actividad nos ayudará a ver cuál es tu inclinación natural.</p>
            <p style="color:rgba(229,231,235,.55); font-size:.8rem;">Acabas de leer: "El contrato social es la idea de que la legitimidad del Estado surge de un acuerdo hipotético entre los individuos para garantizar su seguridad y libertad."</p>`,
    questions: [
      {
        id: 'preguntas',
        type: 'multi',
        min: 2, max: 2, ordered: false,
        prompt: '¿Cuáles de estas preguntas te resultan más interesantes?',
        options: [
          { id: 'A', label: '¿Cómo se aplica esta idea en los debates actuales sobre impuestos y servicios públicos?' },
          { id: 'B', label: '¿Puede existir realmente un contrato social si nunca lo firmamos?' },
          { id: 'C', label: '¿Qué ejemplos históricos muestran la aplicación (o ruptura) de un contrato social?' },
          { id: 'D', label: '¿En qué se diferencia el contrato social de Hobbes, Locke y Rousseau?' }
        ]
      }
    ],
    compute(a) {
      const sel = a.preguntas || [];
      const practica = sel.filter(id => id === 'A' || id === 'C').length;
      const teorica = sel.filter(id => id === 'B' || id === 'D').length;
      let orientacion = 'mixta';
      if (practica > 0 && teorica === 0) orientacion = 'practica';
      if (teorica > 0 && practica === 0) orientacion = 'teorica';
      return { orientacion };
    }
  },
  {
    id: 'redes',
    number: 5,
    title: 'Tejiendo redes',
    objective: 'Pensamiento sistémico vs. lineal',
    intro: `<p>Muchos fenómenos sociales son como redes donde todo está conectado. Queremos conocer cómo percibes esas conexiones.</p>
            <p style="color:rgba(229,231,235,.55); font-size:.8rem;"><strong>Caso:</strong> En un país, la participación electoral ha caído diez puntos en una década. Se mencionan factores como desconfianza en políticos, falta de educación cívica, cobertura mediática negativa y diseño complicado del voto.</p>`,
    questions: [
      {
        id: 'modelo_causal',
        type: 'single',
        prompt: '¿Cuál de las siguientes imágenes causales se acerca más a tu forma de pensarlo?',
        options: [
          { id: 'A', label: 'La desconfianza es la causa principal; los demás factores son consecuencias de ella.' },
          { id: 'B', label: 'La falta de educación cívica y la desconfianza son causas independientes que suman su efecto.' },
          { id: 'C', label: 'La desconfianza, la educación cívica deficiente y la cobertura mediática se influyen mutuamente formando un ciclo que hace que la participación baje.' }
        ]
      },
      {
        id: 'retroalimentacion',
        type: 'single',
        prompt: '¿Crees que estos factores pueden reforzarse entre sí con el tiempo?',
        options: [
          { id: 'A', label: 'Sí, creo que se retroalimentan.' },
          { id: 'B', label: 'No necesariamente, cada uno actúa por su cuenta.' }
        ]
      }
    ],
    compute(a) {
      const modelo = a.modelo_causal?.[0];
      const refuerzo = a.retroalimentacion?.[0];
      let pensamiento_sistemico = 'bajo';
      if (modelo === 'C' && refuerzo === 'A') pensamiento_sistemico = 'alto';
      else if (modelo === 'C' && refuerzo === 'B') pensamiento_sistemico = 'medio';
      return { pensamiento_sistemico };
    }
  },
  {
    id: 'sentidos',
    number: 6,
    title: 'Los sentidos del aprendizaje',
    objective: 'Formato de presentación preferido',
    intro: `<p>La misma idea puede llegar por distintos canales. Queremos descubrir cuál te hace sentir más cómodo y atento.</p>
            <div style="display:grid; gap:10px; margin-top:12px;">
              <div style="background:var(--p-panel); border:1px solid var(--p-border); padding:10px; font-size:.78rem; color:rgba(229,231,235,.7);"><strong style="color:var(--accent);">Texto:</strong> "La posverdad describe situaciones donde las emociones y las creencias personales influyen más en la opinión pública que los hechos objetivos."</div>
              <div style="background:var(--p-panel); border:1px solid var(--p-border); padding:10px; font-size:.78rem; color:rgba(229,231,235,.7);"><strong style="color:var(--accent);">Visual:</strong> Imagina un gráfico con dos líneas: "hechos verificables" y "apelación emocional". En la posverdad, la línea emocional está muy por encima.</div>
              <div style="background:var(--p-panel); border:1px solid var(--p-border); padding:10px; font-size:.78rem; color:rgba(229,231,235,.7);"><strong style="color:var(--accent);">Conversacional:</strong> "—¿Has visto cómo a veces la gente comparte noticias falsas porque les hacen sentir indignación? —Sí, y aunque luego se desmientan, el daño ya está hecho. Eso es posverdad: ganan las emociones."</div>
            </div>`,
    questions: [
      {
        id: 'formato',
        type: 'single',
        prompt: '¿Con cuál de estos formatos te gustaría seguir explorando el tema?',
        options: [
          { id: 'A', label: 'Con el texto, leyendo más fragmentos similares.' },
          { id: 'B', label: 'Con el visual, mediante gráficos o esquemas.' },
          { id: 'C', label: 'Con la conversación, escuchando diálogos o debates.' }
        ]
      }
    ],
    compute(a) {
      const map = { A: 'textual', B: 'visual', C: 'auditivo_conversacional' };
      return { preferencia_formato: map[a.formato?.[0]] || null };
    }
  },
  {
    id: 'escalando',
    number: 7,
    title: 'Escalando conceptos',
    objective: 'Nivel de abstracción inicial',
    intro: `<p>Algunas personas prefieren empezar con lo concreto y cercano, otras con la idea general. Esta pequeña actividad nos ayuda a ver desde dónde te gusta arrancar.</p>`,
    questions: [
      {
        id: 'nivel',
        type: 'single',
        prompt: 'Aquí tienes tres formas de presentar el concepto de "libertad". ¿Cuál te resulta más clara?',
        options: [
          { id: 'A', label: 'Imagina que puedes decidir a qué hora volver a casa sin que nadie te lo imponga. Eso es libertad personal. Libertad política es poder elegir a tus gobernantes.' },
          { id: 'B', label: 'La libertad es la facultad de actuar según la propia voluntad, respetando la ley y los derechos de los demás. En política, se traduce en libertades civiles como expresión, reunión y voto.' },
          { id: 'C', label: 'La libertad negativa es la ausencia de coerción externa; la positiva es la capacidad de ser dueño de tu propio destino. Ambas se tensionan en las democracias modernas.' }
        ]
      },
      {
        id: 'secuencia',
        type: 'single',
        prompt: 'En general, ¿cómo prefieres empezar a aprender un concepto nuevo?',
        options: [
          { id: 'A', label: 'Con ejemplos concretos y luego ir hacia la definición.' },
          { id: 'B', label: 'Con una definición general y después ver ejemplos.' }
        ]
      }
    ],
    compute(a) {
      const nivelMap = { A: 'concreto', B: 'intermedio', C: 'abstracto' };
      const secMap = { A: 'ejemplos_primero', B: 'definicion_primero' };
      return {
        nivel_abstraccion_inicial: nivelMap[a.nivel?.[0]] || null,
        secuencia_preferida: secMap[a.secuencia?.[0]] || null
      };
    }
  },
  {
    id: 'andamio',
    number: 8,
    title: 'Tu andamio personal',
    objective: 'Necesidad y tipo de andamiaje',
    intro: `<p>Antes de sumergirnos en un tema, a veces viene bien tener ciertas ayudas. Esta actividad nos permite saber qué tipo de apoyo te facilita el aprendizaje.</p>
            <p style="color:rgba(229,231,235,.55); font-size:.8rem;">Vas a comenzar un módulo sobre <strong>criptografía básica</strong>.</p>`,
    questions: [
      {
        id: 'apoyos',
        type: 'multi',
        min: 2, max: 2, ordered: true,
        prompt: '¿Cuáles de estas herramientas introductorias te gustaría tener a mano? Elige dos y tócalas en orden de utilidad (primero la más útil).',
        options: [
          { id: 'resumen', label: 'Un resumen con las ideas principales y ejemplos cotidianos.' },
          { id: 'guia', label: 'Una guía paso a paso que construye los conceptos desde cero.' },
          { id: 'pregunta', label: 'Una pregunta intrigante que me haga pensar antes de leer.' },
          { id: 'analogia', label: 'Una analogía que relacione la criptografía con algo familiar, como los mensajes secretos entre amigos.' },
          { id: 'mapa', label: 'Un pequeño mapa conceptual visual con los temas que se van a tratar.' }
        ]
      }
    ],
    compute(a) {
      const sel = a.apoyos || [];
      const primero = sel[0];
      let necesidad_andamiaje = 'media';
      if (primero === 'guia') necesidad_andamiaje = 'alta';
      else if (primero === 'pregunta') necesidad_andamiaje = 'baja';
      else if (primero === 'resumen' || primero === 'mapa') necesidad_andamiaje = 'media';
      return { necesidad_andamiaje, tipo_andamiaje_preferido: sel };
    }
  },
  {
    id: 'reflexion',
    number: 9,
    title: 'Reflexionando sobre tu aprendizaje',
    objective: 'Estrategias metacognitivas',
    intro: `<p>Aprender no es solo recibir información, sino también cómo la procesas. Queremos saber qué estrategias usas de manera natural cuando quieres entender algo nuevo.</p>`,
    questions: [
      {
        id: 'estrategias',
        type: 'multi',
        min: 1, max: 3, ordered: false,
        prompt: 'Cuando te enfrentas a un tema que te interesa, ¿qué sueles hacer? (Selecciona hasta tres)',
        options: [
          { id: '1', label: 'Me pregunto qué sé ya sobre el tema antes de empezar.' },
          { id: '2', label: 'Busco ejemplos concretos para aterrizar las ideas.' },
          { id: '3', label: 'Intento explicármelo a mí mismo con mis propias palabras.' },
          { id: '4', label: 'Hago un pequeño esquema o resumen mental de lo que voy aprendiendo.' },
          { id: '5', label: 'Relaciono lo nuevo con experiencias personales o con otros temas que conozco.' },
          { id: '6', label: 'Me planteo preguntas mientras leo o escucho.' },
          { id: '7', label: 'Voy comprobando si realmente lo estoy entendiendo, y si no, vuelvo atrás.' },
          { id: '8', label: 'Imagino situaciones donde podría aplicar esa información.' }
        ]
      }
    ],
    compute(a) {
      const sel = a.estrategias || [];
      const groups = {
        planificacion: ['1'], elaboracion_ejemplos: ['2', '5', '8'],
        autoevaluacion: ['3', '7'], organizacion: ['4'], cuestionamiento: ['6']
      };
      const categorias = Object.keys(groups).filter(g => groups[g].some(id => sel.includes(id)));
      return { estrategias_metacognitivas: sel, categorias_metacognitivas: categorias };
    }
  },
  {
    id: 'navegando',
    number: 10,
    title: 'Navegando problemas',
    objective: 'Enfoque ante problemas complejos',
    intro: `<p>Cuando te encuentras con un problema social complejo, ¿por dónde te gusta empezar? Esta última actividad nos ayuda a entender tu manera de explorar soluciones.</p>
            <p style="color:rgba(229,231,235,.55); font-size:.8rem;"><strong>Dilema:</strong> En un país, menos del 30% de los jóvenes entre 18 y 25 años vota.</p>`,
    questions: [
      {
        id: 'enfoque',
        type: 'single',
        prompt: 'Como ciudadano interesado, ¿cómo te gustaría empezar a entender este problema?',
        options: [
          { id: 'A', label: 'Revisaría datos y estadísticas sobre participación por edades, nivel educativo y región, para identificar patrones.' },
          { id: 'B', label: 'Leería testimonios y entrevistas a jóvenes para comprender sus motivaciones y emociones.' },
          { id: 'C', label: 'Mapearía las causas interconectadas: desafección, falta de representación, dificultades logísticas, educación cívica, etc.' },
          { id: 'D', label: 'Imaginaría campañas o formatos nuevos que pudieran hacer más atractiva la participación, y después investigaría si algo así ya existe.' }
        ]
      }
    ],
    compute(a) {
      const map = { A: 'analitico', B: 'experiencial', C: 'sistemico', D: 'creativo' };
      return { enfoque_resolucion: map[a.enfoque?.[0]] || null };
    }
  }
];

const MT_FINAL_MESSAGE = `Gracias por dedicar este tiempo. Ahora Rey Filósofo conoce un poco mejor tu forma de aprender y podrá acompañarte con explicaciones, ejemplos y preguntas más afines a vos. Cada pequeño paso que diste aquí ayuda a que tu camino de formación cívica sea más personalizado. Podés continuar cuando quieras, retomar más adelante o simplemente dejarlo así; el tutor siempre estará listo para acompañarte.`;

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
    const q = test.questions[this.stepIndex];
    let current = this.answers[qid] || [];

    if (q.type === 'single') {
      current = [optId];
    } else {
      const idx = current.indexOf(optId);
      if (idx >= 0) {
        current.splice(idx, 1);
      } else {
        if (current.length >= q.max) return; // ya alcanzó el máximo
        current.push(optId);
      }
    }
    this.answers[qid] = current;
    this.refresh();
  },

  canContinue() {
    const test = this.getTest(this.activeId);
    const q = test.questions[this.stepIndex];
    const sel = this.answers[q.id] || [];
    if (q.type === 'single') return sel.length === 1;
    return sel.length >= q.min;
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
    const variables = test.compute(this.answers) || {};
    const answers = JSON.parse(JSON.stringify(this.answers));

    try {
      if (
        typeof MicrotestService === 'undefined' ||
        typeof MicrotestService.save !== 'function'
      ) {
        throw new Error('MicrotestService no está disponible.');
      }

      // La persistencia real ocurre primero.
      // El microtest solo queda completado si el backend confirma el guardado.
      await MicrotestService.save(test.id, answers, variables);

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
        '[MT_ENGINE] Error guardando microtest:',
        test.id,
        error
      );

      // Importante: no marcar como completado si el guardado falló.
      this.refresh();

      const root = document.getElementById('mtRoot');
      if (root) {
        const errorPanel = document.createElement('div');
        errorPanel.className = 'mt-error';
        errorPanel.textContent =
          'No fue posible registrar este microtest. ' +
          'Tus respuestas siguen disponibles; puedes intentarlo nuevamente.';
        root.insertBefore(errorPanel, root.firstChild);
      }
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
  },

  render() {
    if (this.showFinalMessage) return this.renderFinal();
    if (this.activeId && this.activeId.startsWith('__done__')) return this.renderStepDone();
    if (this.activeId) return this.renderQuestion();
    return this.renderList();
  },

  renderList() {
    const cards = MICROTESTS.map(t => {
      const done = this.isCompleted(t.id);
      return `
        <div class="mt-card ${done ? 'mt-card--done' : ''}" data-test-id="${t.id}">
          <div class="mt-card-num">${String(t.number).padStart(2, '0')}</div>
          <div class="mt-card-body">
            <div class="mt-card-title">${t.title}</div>
            <div class="mt-card-objective">${t.objective}</div>
          </div>
          <div class="mt-card-status ${done ? 'mt-status--done' : ''}">${done ? '✓ Completado' : 'Sin iniciar'}</div>
        </div>`;
    }).join('');

    return `
      <p class="mt-intro">Estas actividades cortas (4–5 minutos cada una) ayudan al Rey Filósofo a comprender cómo aprendés. Son completamente <strong>opcionales</strong>: podés hacer una, varias, todas, o ninguna. Nunca vas a ver puntuaciones ni comparaciones.</p>
      <div class="mt-list">${cards}</div>
    `;
  },

  renderQuestion() {
    const test = this.getTest(this.activeId);
    const q = test.questions[this.stepIndex];
    const sel = this.answers[q.id] || [];
    const isMulti = q.type === 'multi';

    const optionsHtml = q.options.map(opt => {
      const active = sel.includes(opt.id);
      const orderBadge = (isMulti && q.ordered && active) ? `<span class="mt-order-badge">${sel.indexOf(opt.id) + 1}</span>` : '';
      return `
        <button type="button" class="mt-option ${active ? 'mt-option--selected' : ''}" data-qid="${q.id}" data-opt="${opt.id}">
          ${orderBadge}<span>${opt.label}</span>
        </button>`;
    }).join('');

    const counterHint = isMulti
      ? (q.min === q.max
          ? `Selecciona ${q.min}${q.ordered ? ' (en orden de importancia)' : ''}.`
          : `Selecciona hasta ${q.max}.`)
      : '';

    return `
      <button type="button" class="mt-back" data-action="back-to-list">← Volver a Perfil de Aprendizaje</button>
      <div class="mt-eyebrow">Microtest ${String(test.number).padStart(2, '0')} · ${test.title}</div>
      ${this.stepIndex === 0 ? `<div class="mt-question-intro">${test.intro}</div>` : ''}
      <div class="mt-progress">Pregunta ${this.stepIndex + 1} de ${test.questions.length}</div>
      <div class="mt-prompt">${q.prompt}</div>
      ${counterHint ? `<div class="mt-hint">${counterHint}</div>` : ''}
      <div class="mt-options">${optionsHtml}</div>
      <div class="mt-actions">
        <button type="button" class="mt-btn-continue" data-action="continue" ${this.canContinue() ? '' : 'disabled'}>
          ${this.stepIndex < test.questions.length - 1 ? 'Continuar →' : 'Finalizar microtest →'}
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
          <button type="button" class="mt-btn-continue" data-action="back-to-list">Volver a Perfil de Aprendizaje</button>
          ${next ? `<button type="button" class="mt-btn-secondary" data-action="open-test" data-test-id="${next.id}">Siguiente microtest →</button>` : ''}
        </div>
      </div>`;
  },

  renderFinal() {
    return `
      <div class="mt-done-panel">
        <div class="mt-done-check">🏛</div>
        <p class="mt-done-text">${MT_FINAL_MESSAGE}</p>
        <div class="mt-actions">
          <button type="button" class="mt-btn-continue" data-action="back-to-list">Ver Perfil de Aprendizaje</button>
        </div>
      </div>`;
  },

  bind(root) {
    root.querySelectorAll('.mt-card').forEach(card => {
      card.addEventListener('click', () => this.openTest(card.dataset.testId));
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
    <div class="view">
      <div class="view-eyebrow">Cuenta</div>
      <h1 class="view-title">Usuario</h1>

      <div class="view-body" style="max-width:520px;">
        <form id="authForm" style="display:flex;flex-direction:column;gap:14px;">

          <div id="authNameGroup" style="display:none;">
            <label for="authName">Usuario</label>
            <input
              id="authName"
              type="text"
              autocomplete="name"
              style="width:100%;box-sizing:border-box;padding:10px;margin-top:5px;"
            >
          </div>

          <div>
            <label for="authEmail">Correo electrónico</label>
            <input
              id="authEmail"
              type="email"
              autocomplete="email"
              required
              style="width:100%;box-sizing:border-box;padding:10px;margin-top:5px;"
            >
          </div>

          <div>
            <label for="authPassword">Contraseña</label>
            <input
              id="authPassword"
              type="password"
              autocomplete="current-password"
              required
              style="width:100%;box-sizing:border-box;padding:10px;margin-top:5px;"
            >
          </div>

          <button type="submit" id="authSubmit">
            Iniciar sesión
          </button>

          <button type="button" id="authToggle" style="background:transparent; border:none; color:inherit; cursor:pointer;">
            ¿No tienes cuenta? Crear cuenta
          </button>

          <button type="button" id="authGuest" style="background:transparent; border:none; color:inherit; cursor:pointer;">
            Continuar como invitado
          </button>

          <div id="authMessage" style="min-height:24px;"></div>
        </form>
      </div>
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

    message.textContent = 'Procesando...';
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
    }
  });
}

function renderAuthenticatedUser(root, user) {
  const name =
    user && (user.name || user.username || user.email)
      ? (user.name || user.username || user.email)
      : 'Usuario';

  const email =
    user && user.email
      ? user.email
      : '';

  root.innerHTML = `
    <div class="view">
      <div class="view-eyebrow">Cuenta</div>
      <h1 class="view-title">Usuario</h1>

      <div class="view-body" style="max-width:520px;">
        <p><strong>Sesión iniciada.</strong></p>

        <p>
          Usuario:
          <strong>${escapeAuthHtml(name)}</strong>
        </p>

        ${email ? `
          <p>
            Correo electrónico:
            <strong>${escapeAuthHtml(email)}</strong>
          </p>
        ` : ''}

        <button type="button" id="authLogout">
          Cerrar sesión
        </button>
      </div>
    </div>
  `;

  const logout = document.getElementById('authLogout');

  if (logout) {
    logout.addEventListener('click', () => {
      if (window.AuthService &&
          typeof AuthService.logout === 'function') {
        AuthService.logout();
      } else if (
        window.LDIdentityProvider &&
        typeof LDIdentityProvider.clear === 'function'
      ) {
        LDIdentityProvider.clear();
      }

      updateAuthStatusLabel();
      renderLoginForm(root);
    });
  }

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
    navbarLinks.forEach(link => {
      if (link.dataset.view === currentView) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }

var views = {
    usuario: {
      title: 'Usuario',
      render: function() {
        return '<div class="view"><div class="view-eyebrow">Cuenta</div><h1 class="view-title">Usuario</h1><p>Cargando...</p></div>';
      },
      onEnter: function() {
        setupAuthView();
      }
    },

    inicio: {
      title: 'Rey Filósofo — Tú eres el Rey Filósofo',
      render: function() {
        return `
          <div class="view">
            <div class="view-eyebrow">Tu espacio de aprendizaje</div>
            <h1 class="view-title">Rey Filósofo eres tú</h1>
            <div class="view-body">
              <p>El nombre viene de <strong>Platón</strong>. En <em>La República</em>, Platón imaginó al filósofo-rey: una persona cuya preparación para gobernar no se basaba simplemente en tener poder, sino en haber desarrollado la capacidad de conocer, comprender y examinar la realidad.</p>
              <p>LogoDemocracy toma esta idea y la transforma. No se trata de que unos pocos gobiernen a los demás. Se trata de que <strong>cada persona pueda convertirse en protagonista de su propia formación</strong>.</p>
              <p>Por eso, en LogoDemocracy, <strong>Rey Filósofo eres tú</strong>.</p>
              <p>Este es tu espacio personal de aprendizaje. Rey Filósofo no es una autoridad que decide qué debes pensar ni una máquina que intenta mantenerte conectado el mayor tiempo posible.</p>
              <p class="epistemic"><strong>No queremos capturar tu atención. Queremos devolvértela.</strong></p>
              <p>En una red social convencional, un algoritmo decide constantemente qué contenido mostrarte para mantener tu atención. Aquí ocurre lo contrario: <strong>tú decides qué quieres comprender y en qué quieres invertir tu tiempo y tu atención</strong>.</p>
              <p>Si, por ejemplo, quieres aprender sobre Fórmula 1, puedes decírselo al Rey Filósofo. Pero aprender no significa recibir instantáneamente un resumen generado por una IA. Primero necesita conocerte mejor: qué sabes, qué quieres comprender, qué aspectos te interesan y qué profundidad buscas. A partir de ese diálogo podrá ayudarte a construir una ruta de aprendizaje utilizando una <strong>biblioteca personal dentro de la Academia</strong>.</p>
              <p>Los documentos de la Academia mantienen una estructura común y familiar, diseñada para facilitar la lectura y la comprensión. <strong>Leer es parte esencial del proceso.</strong> LogoDemocracy no busca reemplazar la lectura por respuestas instantáneas, sino recuperar la lectura como una herramienta para comprender y pensar.</p>
              <p>La lógica es sencilla: <strong>leer → comprender → preguntar → pensar → volver al texto → comprender mejor</strong>.</p>
              <p>Cada biblioteca que construyes, cada tema que eliges, cada documento que lees y cada conversación que tienes aporta nueva información sobre tus intereses y sobre tu manera de aprender. Así se construye progresivamente un <strong>mapa de intereses</strong> y un <strong>perfil de aprendizaje</strong> que permite que Rey Filósofo adapte su acompañamiento a ti.</p>
              <p>El objetivo no es que la inteligencia artificial piense por ti. Es ayudarte a desarrollar, progresivamente, <strong>tu propia capacidad para comprender y pensar</strong>.</p>
              <p><strong>Tú eliges aquello que merece tu atención. Nosotros te ayudamos a comprenderlo.</strong></p>
            </div>
          </div>
        `;
      }
    },
    aprendizaje: {
      title: 'Rey Filósofo — Aprendizaje personalizado',
      render: function() {
        return `
          <div class="view">
            <div class="view-eyebrow">Tu espacio de aprendizaje</div>
            <h1 class="view-title">Aprendizaje personalizado</h1>
            <div class="view-body">
              <p>
                Rey Filósofo construye progresivamente una comprensión de
                cómo aprendes a partir de la evidencia que produces.
              </p>
              <p>
                Esa evidencia puede provenir de tus <strong>Microtests</strong>,
                conversaciones con Rey Filósofo, textos que lees, errores,
                dificultades y progresos.
              </p>
              <p class="epistemic">
                <strong>La adaptación debe poder explicarse y rastrearse.</strong>
              </p>
              <p>
                La lógica es:
                <strong>evidencia → mapa de aprendizaje → ZDP → adaptación</strong>.
              </p>
              <p>
                Cuanto más clara y honestamente expreses lo que sabes,
                lo que no sabes y lo que quieres comprender, mejor podrá
                adaptarse el acompañamiento.
              </p>
              <p>
                Por ejemplo, si quieres aprender sobre Fórmula 1, Rey Filósofo
                puede comenzar preguntando qué sabes, qué te interesa, qué has
                leído o visto y qué quieres llegar a comprender.
              </p>
              <p>
                El objetivo no es etiquetarte. Es comprender dónde estás
                para ayudarte a avanzar desde ahí.
              </p>
            </div>
          </div>
        `;
      }
    },

    zdp: {
      title: 'Rey Filósofo — ZDP',
      render: function() {
        return `
          <div class="view">
            <div class="view-eyebrow">Perfil de aprendizaje</div>
            <h1 class="view-title">Zona de Desarrollo Próximo</h1>
            <div class="view-body">
              <p>
                La ZDP muestra la distancia entre aquello que puedes hacer
                autónomamente y aquello que puedes alcanzar con ayuda.
              </p>
              <p>
                No es una nota ni una clasificación. Es una representación
                dinámica del punto en que te encuentras y del tipo de
                acompañamiento que puede ayudarte a avanzar.
              </p>
              <div class="epistemic">
                <p><strong>Autónomo</strong><br>
                Lo que actualmente puedes comprender o realizar por ti mismo.</p>
                <p><strong>Con acompañamiento</strong><br>
                Lo que puedes alcanzar con preguntas, ejemplos o explicaciones.</p>
                <p><strong>En desarrollo</strong><br>
                Lo que todavía requiere aprendizaje y nueva evidencia.</p>
              </div>
              <p>
                Esta información se actualizará a medida que interactúes,
                leas, respondas y avances.
              </p>
            </div>
          </div>
        `;
      }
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

    aprende: {
      title: 'Rey Filósofo — Aprende lo que tú quieras',
      render: function() {
        return `
          <div class="view">
            <div class="view-eyebrow">Aprendizaje autodirigido</div>
            <h1 class="view-title">Aprende lo que tú quieras</h1>
            <div class="view-body">
              <p>
                Dile a Rey Filósofo qué quieres aprender.
              </p>
              <p>
                Puede ser Fórmula 1, historia, música, ajedrez, astronomía
                o cualquier otro tema que quieras comprender mejor.
              </p>
              <p>
                Rey Filósofo comenzará por conocerte: qué sabes, qué te
                interesa, qué has visto o leído y qué quieres conseguir.
              </p>
              <p>
                A partir de ese diálogo podrá construir una biblioteca
                personal dentro de la Academia.
              </p>
              <p>
                El proceso mantiene una lógica sencilla:
                <strong>leer → comprender → preguntar → pensar → volver al texto
                → comprender mejor</strong>.
              </p>
              <p class="epistemic">
                <strong>El objetivo es que aprendas a comprender, no que una IA
                piense por ti.</strong>
              </p>
            </div>
          </div>
        `;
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
  'perfil-aprendizaje': {
    title: 'Rey Filósofo — Perfil de aprendizaje',

    render: function() {
      return `
        <div class="view">
          <div class="view-eyebrow">Perfil de Aprendizaje</div>
          <h1 class="view-title">Mi perfil de aprendizaje</h1>

          <div class="view-body">
            <p>
              Este perfil se construye progresivamente a partir de evidencias
              sobre tu forma de aprender.
            </p>

            <p style="color:rgba(229,231,235,.68);">
              Los microtests son una primera fuente de evidencia. A medida que
              interactúas con Rey Filósofo, realizas actividades y desarrollas
              nuevos aprendizajes, este perfil puede cambiar.
            </p>

            <div id="learningProfileRoot">
              <p class="mt-hint">Cargando perfil de aprendizaje...</p>
            </div>
          </div>

          <div class="view-actions">
            <button
              class="btn btn-secondary"
              onclick="window.ReyFilosofo.navigateTo('microtests')"
            >
              Ver Microtests
            </button>
          </div>
        </div>
      `;
    },

    onEnter: async function() {
      var root = document.getElementById('learningProfileRoot');

      if (!root) {
        return;
      }

      root.innerHTML =
        '<p class="mt-hint">Cargando perfil de aprendizaje...</p>';

      try {
        if (
          typeof LearningProfileService === 'undefined' ||
          typeof LearningProfileService.getFullContext !== 'function'
        ) {
          throw new Error('LearningProfileService no está disponible.');
        }

        var context = await LearningProfileService.getFullContext();
        var profileResponse = context && context.profile
          ? context.profile
          : {};

        var profile =
          profileResponse.profile &&
          typeof profileResponse.profile === 'object'
            ? profileResponse.profile
            : profileResponse;

        var completedTests = Array.isArray(context.completedTests)
          ? context.completedTests
          : (
              Array.isArray(profile.completed_tests)
                ? profile.completed_tests
                : []
            );

        var labels = {
          estilo_explicativo: 'Forma de explicación',
          preferencia_ejemplos: 'Uso de ejemplos',
          contexto_ejemplo: 'Contexto de ejemplos',
          tipo_analogia_dominante: 'Tipo de analogías',
          orientacion: 'Orientación',
          pensamiento_sistemico: 'Pensamiento sistémico',
          preferencia_formato: 'Formato preferido',
          nivel_abstraccion_inicial: 'Nivel de abstracción inicial',
          secuencia_preferida: 'Secuencia de aprendizaje',
          necesidad_andamiaje: 'Necesidad de andamiaje',
          tipo_andamiaje_preferido: 'Tipo de andamiaje',
          estrategias_metacognitivas: 'Estrategias metacognitivas',
          enfoque_resolucion: 'Enfoque ante problemas'
        };

        var humanize = function(value) {
          if (Array.isArray(value)) {
            return value.map(humanize).join(', ');
          }

          if (value === null || value === undefined || value === '') {
            return 'Aún no hay evidencia suficiente';
          }

          return String(value)
            .replace(/_/g, ' ')
            .replace(/\b\w/g, function(letter) {
              return letter.toUpperCase();
            });
        };

        var fields = Object.keys(labels)
          .filter(function(key) {
            return profile[key] !== undefined &&
                   profile[key] !== null &&
                   profile[key] !== '' &&
                   (!Array.isArray(profile[key]) || profile[key].length > 0);
          });

        var dimensionsHtml = fields.length
          ? fields.map(function(key) {
              return `
                <div style="
                  border-top:1px solid rgba(255,255,255,.12);
                  padding:14px 0;
                ">
                  <div style="
                    font-family:var(--font-mono,monospace);
                    font-size:.72rem;
                    text-transform:uppercase;
                    letter-spacing:.08em;
                    color:rgba(229,231,235,.55);
                    margin-bottom:5px;
                  ">
                    ${labels[key]}
                  </div>
                  <div style="
                    font-family:var(--font-mono,monospace);
                    font-size:.95rem;
                    color:#f3f4f6;
                  ">
                    ${humanize(profile[key])}
                  </div>
                </div>
              `;
            }).join('')
          : `
            <div class="mt-done-panel">
              <p class="mt-done-text">
                Todavía no hay suficiente evidencia para construir un perfil.
                Puedes comenzar con los Microtests.
              </p>
            </div>
          `;

        root.innerHTML = `
          <div style="
            border:1px solid rgba(255,255,255,.14);
            padding:18px;
            margin:20px 0;
          ">
            <div style="
              font-family:var(--font-mono,monospace);
              font-size:.72rem;
              text-transform:uppercase;
              letter-spacing:.08em;
              color:rgba(229,231,235,.55);
              margin-bottom:8px;
            ">
              Evidencia inicial
            </div>

            <div style="
              font-family:var(--font-mono,monospace);
              font-size:1.15rem;
              color:#f3f4f6;
            ">
              Microtests completados: ${completedTests.length} / 10
            </div>
          </div>

          <h2 style="
            font-family:var(--font-serif,Georgia,serif);
            font-size:1.35rem;
            font-weight:400;
            margin:28px 0 4px;
            color:#f3f4f6;
          ">
            Lo que sabemos hasta ahora
          </h2>

          <p style="
            color:rgba(229,231,235,.62);
            margin:0 0 12px;
          ">
            Estas dimensiones provienen de la evidencia registrada por el
            sistema. No son etiquetas permanentes.
          </p>

          <div>
            ${dimensionsHtml}
          </div>

          <div style="
            border-top:1px solid rgba(255,255,255,.12);
            margin-top:22px;
            padding-top:16px;
            color:rgba(229,231,235,.55);
            font-size:.82rem;
            line-height:1.6;
          ">
            El perfil seguirá evolucionando con nuevas conversaciones,
            actividades y evidencias de aprendizaje.
          </div>
        `;

      } catch (error) {
        console.error(
          '[REY_FILOSOFO] Error cargando perfil de aprendizaje:',
          error
        );

        root.innerHTML = `
          <div class="mt-done-panel">
            <p class="mt-done-text">
              No fue posible cargar tu perfil de aprendizaje.
              Intenta nuevamente en unos instantes.
            </p>
          </div>
        `;
      }
    },

    onExit: function() {
      // No hay listeners persistentes propios de esta vista.
    }
  },

  microtests: {
    title: 'Rey Filósofo — Microtests',
    render: function() {
      return `
        <div class="view">
          <div class="view-eyebrow">Perfil de aprendizaje</div>
          <h1 class="view-title">Microtests</h1>
          <div class="view-body">
            <p>
              Estas actividades cortas ayudan al Rey Filósofo a comprender
              cómo aprendes y a adaptar progresivamente su acompañamiento.
            </p>
            <p>
              Son completamente opcionales: puedes hacer una, varias,
              todas o ninguna. No hay puntuaciones ni comparaciones.
            </p>
            <div id="mtRoot"></div>
          </div>
          <div class="view-actions">
            <button
              class="btn btn-secondary"
              onclick="window.ReyFilosofo.navigateTo('inicio')"
            >
              Volver al Inicio
            </button>
          </div>
        </div>
      `;
    },
    onEnter: function() {
      var root = document.getElementById('mtRoot');

      if (root) {
        root.innerHTML =
          '<p class="mt-hint">Cargando Microtests...</p>';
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
        navigateTo(event.target.dataset.view);
      });
    });

    sessionId = getOrCreateSessionId(); // Obtener o crear sessionId

    // Establecer la vista inicial
    navigateTo('inicio');

    // Exponer funciones necesarias globalmente para interactuar desde el HTML u otros scripts
    window.ReyFilosofo = {
      navigateTo: navigateTo,
      // Puedes añadir más funciones aquí si son necesarias
    };

    updateCognitiveInfo(); // Llamada inicial para establecer la info en la UI
  }

  // Ejecutar cuando el DOM esté listo
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();

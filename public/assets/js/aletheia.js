/* ═══════════════════════════════════════════════════════
   ALETHEIA.JS — Guía para revisar declaraciones públicas.
   No analiza textos ni entrega veredictos o puntajes: prepara la revisión y la deriva a Sophia.
   ═══════════════════════════════════════════════════════ */

const ALETHEIA_ENGINE = {
  // Reglas propuestas, todavía sin programar: se muestran solo como documentación.
  rules: {
    rule1: "VERIFY_ANCHORS: Cruzar declaraciones fácticas con la base histórica verificada de Sophia.",
    rule2: "HermeneuticInversion: Traducir eufemismos institucionales ('Ajuste transitorio' ➔ 'Crisis / Pérdida del 20% del poder adquisitivo').",
    rule3: "SUBESTIMATION_INDEX_CALC: Evaluar la brecha matemática entre la falsedad emitida y el mínimo grado de raciocinio cívico exigido para detectarla."
  }
};

const ALETHEIA_VIEWS = {
  ingenieria: {
    title: 'Ingeniería Inversa del Discurso Institucional',
    render: () => `
      <div class="view">
        <div class="view-eyebrow">Desmantelamiento del Eufemismo</div>
        <h1 class="view-title">Deconstrucción Hermenéutica</h1>
        <div class="view-body">
          <p>Una declaración oficial puede ser exacta, parcial o engañosa, y eso no se sabe solo leyéndola. Aletheia te ayuda a preparar la revisión: no analiza el texto ni decide si es verdadero.</p>
          
          <div class="aletheia-input-group" style="margin-top: 20px;">
            <label for="aletheiaInputText">Declaración Pública a Evaluar</label>
            <textarea id="aletheiaInputText" rows="5" aria-describedby="aletheiaAviso" placeholder="Inserte la declaración oficial o extracto de prensa aquí..."></textarea>
          </div>

          <button class="aletheia-btn" id="btnRunAletheia" type="button">Ver qué revisar</button>
          <p class="aletheia-aviso" id="aletheiaAviso" role="alert" hidden>Escribe o pega una declaración para continuar.</p>

          <div class="aletheia-output-box" id="aletheiaOutput">
            <h2 class="aletheia-sub" id="aletheiaSub" tabindex="-1">Qué revisar en esta declaración</h2>
            <p>Estas preguntas son las mismas para cualquier texto. No son un resultado ni un veredicto.</p>
            <ul class="aletheia-preguntas">
              <li>¿Qué afirma exactamente? Separa los hechos que se pueden comprobar de las opiniones y las promesas.</li>
              <li>¿Hay palabras que suavizan o esconden algo? Escribe la misma idea en lenguaje simple y compara.</li>
              <li>¿De dónde salen las cifras? Busca la fuente original, la fecha y qué se está comparando.</li>
              <li>¿Qué falta? Piensa en el dato o la voz que cambiaría la impresión que deja el texto.</li>
              <li>¿Qué diría una persona que apoya esta declaración? Busca su mejor argumento antes de concluir.</li>
            </ul>
            <button class="aletheia-btn" id="btnASophia" type="button">Llevar el texto a Sophia</button>
            <p class="aletheia-nota">Sophia examina cómo está construido el argumento. El texto queda escrito allá y tú decides si lo analizas.</p>
          </div>
        </div>
      </div>`
  },

  subestimacion: {
    title: 'Cálculo del Coeficiente de Subestimación Epistémica',
    render: () => `
      <div class="view">
        <div class="view-eyebrow">Métricas de Cinismo Autocrático</div>
        <h1 class="view-title">¿Qué tan estúpidos creen que somos?</h1>
        <div class="view-body">
          <p>El <strong>Coeficiente de Subestimación Epistémica (CSE)</strong> es una idea en discusión. No mediría la mentira en sí misma, sino la audacia del emisor al formularla.</p>
          <p>Hoy no se calcula. No existe una forma validada de medir sus términos, así que Aletheia no entrega ningún puntaje.</p>
          
          <div class="metric-display-card">
            <h4 style="margin:0 0 6px 0; color:var(--accent); font-size:0.8rem;">Fórmula de Desviación Epistémica</h4>
            <p style="margin:0; font-family:'IBM Plex Mono'; font-size:0.75rem; color:#fca5a5;">
              CSE = (Delta_Evidencia_Bruta / Complejidad_Ocultamiento) * Factor_Cinismo
            </p>
          </div>
        </div>
      </div>`
  },

  opensource: {
    title: 'Open Source Cognitivo — Código Lógico de Aletheia',
    render: () => `
      <div class="view">
        <div class="view-eyebrow">Transparencia Algorítmica</div>
        <h1 class="view-title">Especificación de Ingeniería Inversa</h1>
        <div class="view-body">
          <p>Estas son las reglas que Aletheia se propone seguir. Todavía no están programadas: se publican para que cualquier persona pueda discutirlas.</p>
          
          <div class="cognitive-codeblock-aletheia">
[Aletheia Core Rules Pipeline]
1. EXECUTE: ${ALETHEIA_ENGINE.rules.rule1}
2. TRANSLATE: ${ALETHEIA_ENGINE.rules.rule2}
3. COMPUTE: ${ALETHEIA_ENGINE.rules.rule3}
          </div>

          <h2 style="font-size:0.9rem; color:var(--accent); margin-top:20px;">Instrucciones de Descompresión del Discurso:</h2>
          <p><strong>Regla de contradicción:</strong> si una cifra declarada no calza con los registros públicos (por ejemplo, una inflación del 2% cuando los registros muestran 25%), se deben mostrar ambas cifras con sus fuentes antes de sacar conclusiones.</p>
        </div>
      </div>`
  },

  casos: {
    title: 'Archivo de Falacias Ocultas',
    render: () => `
      <div class="view">
        <div class="view-eyebrow">Repositorio del Cinismo</div>
        <h1 class="view-title">Casos Históricos Analizados</h1>
        <div class="view-body">
          <p>Aquí se reunirán declaraciones públicas revisadas, cada una con sus fuentes. Todavía no hay casos publicados.</p>
        </div>
      </div>`
  }
};

const ALETHEIA_ROUTER = {
  init() {
    document.querySelectorAll('.aletheia-nav-item[data-view]').forEach(btn => {
      btn.addEventListener('click', () => this.navigate(btn.dataset.view));
    });
    this.navigate('ingenieria');
  },

  navigate(viewId) {
    const view = ALETHEIA_VIEWS[viewId];
    if (!view) return;

    document.getElementById('viewTitle').textContent = view.title;
    const contentArea = document.getElementById('viewContent');
    contentArea.innerHTML = view.render();

    document.querySelectorAll('.aletheia-nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.view === viewId);
    });

    if (viewId === 'ingenieria') {
      this.bindEngine();
    }
    contentArea.scrollTop = 0;
  },

  bindEngine() {
    const btn = document.getElementById('btnRunAletheia');
    if (!btn) return;

    const campo = document.getElementById('aletheiaInputText');
    const aviso = document.getElementById('aletheiaAviso');
    const caja = document.getElementById('aletheiaOutput');

    // Devuelve el texto escrito, o avisa que falta.
    const leer = () => {
      const texto = campo.value.trim();
      aviso.hidden = !!texto;
      if (!texto) campo.focus();
      return texto;
    };

    btn.addEventListener('click', () => {
      const texto = leer();
      caja.classList.toggle('visible', !!texto);
      if (texto) document.getElementById('aletheiaSub').focus();
    });

    document.getElementById('btnASophia').addEventListener('click', () => {
      const texto = leer();
      if (!texto) return;
      try { sessionStorage.setItem('ld_texto_sophia', texto); } catch (e) { /* sin almacenamiento, Sophia abre vacía */ }
      location.href = '/pages/sophia.html';
    });
  }
};

document.addEventListener('DOMContentLoaded', () => ALETHEIA_ROUTER.init());

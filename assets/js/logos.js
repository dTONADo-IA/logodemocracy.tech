/* ═══════════════════════════════════════════════════════
   LOGOS.JS — Frontend del instrumento Logos v0.2.3
   Ecosistema LogoDemocracy

   Sigue el mismo patrón arquitectónico que sophia.js:
   - Un objeto VIEWS con render() por sección, renderizado dentro de
     #viewContent (mismo contenedor, mismas clases CSS que SOPHIA).
   - Un objeto LOGOS que expone navigate(), init() y la lógica de la
     herramienta de Comparar Posiciones.

   La comparación está en logos-recorrido.js: reconstruir, confirmar o
   corregir y, solo después, analizar.
   ═══════════════════════════════════════════════════════ */

(function () {
  'use strict';

  // ─── Contenido de referencia del protocolo (para las vistas explicativas) ──
  const SINTESIS_TIPOS = [
    { nombre: 'Síntesis descriptiva', pregunta: '¿Qué están diciendo realmente A y B?', detalle: 'Reconstrucción fiel de cada posición en sus propios términos. Es prerrequisito de las otras dos.' },
    { nombre: 'Síntesis relacional', pregunta: '¿Cómo se relacionan realmente A y B?', detalle: 'Mapa de acuerdos, desacuerdos, supuestos compartidos y diferencias clasificadas por tipo.' },
    { nombre: 'Síntesis generativa — de solución', pregunta: '¿Qué nueva propuesta responde a la pregunta tal como estaba formulada?', detalle: 'A + B → una propuesta nueva que ninguna posición contenía por separado.' },
    { nombre: 'Síntesis generativa — de problema', pregunta: '¿Estábamos formulando mal la pregunta?', detalle: 'A + B → se descubre que el problema tiene una dimensión que ninguna posición consideraba. Suele ser el resultado más valioso.' }
  ];

  const DESACUERDO_TIPOS = [
    { tipo: 'Factual', desc: 'Las posiciones discrepan respecto de hechos.' },
    { tipo: 'Causal', desc: 'Discrepan respecto de qué causa qué.' },
    { tipo: 'Conceptual', desc: 'Usan o entienden de manera diferente un mismo concepto.' },
    { tipo: 'Normativo', desc: 'Discrepan respecto de valores, principios o criterios de deseabilidad.' },
    { tipo: 'Metodológico', desc: 'Discrepan respecto de cómo debe conocerse o evaluarse el problema.' },
    { tipo: 'Estratégico', desc: 'Comparten objetivos, discrepan sobre el mecanismo para alcanzarlos.' }
  ];

  const FASES = [
    { id: 'fase1', nombre: '¿Te entendimos bien?', desc: 'Logos reconstruye cada posición por separado y te la muestra. Tú confirmas que es fiel o dices qué hay que corregir. Sin las dos confirmaciones no hay análisis.' },
    { id: 'fase2', nombre: 'En qué coinciden y en qué no', desc: 'Acuerdos y desacuerdos en una sola lista. Al tocar un desacuerdo ves de qué tipo es y una pregunta para examinarlo.' },
    { id: 'fase3', nombre: 'Dónde podrían encontrarse', desc: 'Puntos de encuentro, cómo se relacionan las posiciones y propuestas nuevas. Son propuestas para examinar, nunca conclusiones.' },
    { id: 'fase4', nombre: 'Tu turno', desc: 'Una o dos preguntas para seguir pensando, un espacio para tu reflexión y la opción de conversar con el Rey Filósofo.' }
  ];

  const INDICADORES = [
    { nombre: 'Comprensión de A / B', detalle: 'No es un puntaje calculado — es el resultado de la Prueba de Reconstrucción validada por la propia parte (confirmada / rechazada / precisada).' },
    { nombre: 'Simetría de comprensión', detalle: 'Si ambas posiciones fueron reconstruidas y validadas con igual profundidad.' },
    { nombre: 'Coincidencias y Desacuerdos', detalle: 'Cantidad y naturaleza de puntos de acuerdo y desacuerdo explícito.' },
    { nombre: 'Naturaleza de los desacuerdos', detalle: 'Distribución por tipo (factual, causal, conceptual, normativo, metodológico, estratégico). Categórico, no numérico.' },
    { nombre: 'Puntos de convergencia', detalle: 'Zonas donde una síntesis relacional o generativa parece más alcanzable.' },
    { nombre: 'Preguntas abiertas', detalle: 'Preguntas deliberativas generadas y todavía no resueltas.' }
  ];

  // ─── VISTAS ──────────────────────────────────────────
  const VIEWS = {

    comparar: {
  title: 'Comparar Posiciones',
  render: () => `
    <div class="view-eyebrow">Gimnasio deliberativo</div>

    <h1 class="view-title">Comprende mejor un desacuerdo</h1>

    <div class="view-body">
      <p>
        <strong>Logos te ayuda a entender qué hay realmente detrás de dos posiciones diferentes.</strong>
      </p>

      <p>
          Pega dos textos que representen posiciones diferentes sobre un mismo tema.
          Pueden ser argumentos, publicaciones, artículos, declaraciones o cualquier
          material que quieras comparar.
        </p>
    </div>

    <div class="lv-tool">
      <div class="lv-dos">
        <div class="lv-pos">
          <h2 id="lvPosA">
            Posición A
          </h2>

          <textarea id="logos-posicion-a" aria-labelledby="lvPosA" placeholder="Pega acá el primer texto o posición..."></textarea>
        </div>

        <div class="lv-pos">
          <h2 id="lvPosB">
            Posición B
          </h2>

          <textarea id="logos-posicion-b" aria-labelledby="lvPosB" placeholder="Pega acá el segundo texto o posición..."></textarea>
        </div>

      </div>

      <button class="btn-primary" id="logosCompareBtn">
          Haz que las ideas se encuentren →
      </button>
    </div>

    <div id="logos-output"></div>

    <div class="view-body sv-mas">
      <p>
        En lugar de decirte quién tiene razón, reconstruye los argumentos de cada lado,
        identifica en qué coinciden, en qué se diferencian y qué tipo de desacuerdo existe.
      </p>

      <p>
        También puede encontrar puntos de encuentro y explorar nuevas posibilidades
        que no aparecen cuando cada posición se defiende por separado.
      </p>

      <p>
        Logos no decide quién gana ni reemplaza tu juicio.
        <strong>Te entrega un mapa para que puedas pensar mejor el desacuerdo.</strong>
      </p>
    </div>
  `
},
  ejemplo: {
  title: 'Ejemplo',
  render: () => `
    <div class="view-eyebrow">Caso real · LOGOS en acción</div>

    <h1 class="view-title">
      Joy Behar, Vivek Ramaswamy y la riqueza de Elon Musk
    </h1>

    <div class="view-body">
      <p>
        <strong>
          Este es un ejemplo real de cómo LOGOS analiza un encuentro entre
          dos posiciones en desacuerdo.
        </strong>
      </p>

      <p>
        El objetivo no es determinar quién tiene razón, sino reconstruir
        cada posición, comprobar si fue comprendida correctamente, identificar
        acuerdos y desacuerdos, reconocer los supuestos compartidos y explorar
        posibles puntos de convergencia.
      </p>

      <p>
        El análisis que aparece a continuación conserva el nivel completo
        de detalle producido por LOGOS. Algunas personas podrán quedarse
        con la síntesis general; otras podrán profundizar en cada etapa
        de la reconstrucción y deliberación.
      </p>

      <p style="font-size:.78rem; color:rgba(229,231,235,.55);">
        Las afirmaciones fácticas presentes en el diálogo pertenecen al
        material analizado. Su aparición en este ejemplo no significa que
        hayan sido verificadas como verdaderas por LOGOS.
      </p>
    </div>

    <!-- TEXTO EVALUADO -->

    <div class="view-section">
      <div class="view-section-title">Texto evaluado</div>

      <div class="s-card">
        <div class="view-eyebrow">Diálogo analizado</div>

        <div style="margin-top:18px; font-size:.82rem; line-height:1.7; color:rgba(229,231,235,.82);">

          <p>
            <strong style="color:#e5e7eb;">Joy:</strong>
            ¿Qué está haciendo Elon Musk con su dinero? Está a punto de
            convertirse en trillonario. ¿Dónde está ese dinero? Con ese dinero
            podría salvar a algunos países. Las personas que tienen tanto
            dinero… ¿qué creen? ¿Que van a vivir para siempre, Elon?
          </p>

          <p>
            <strong style="color:#e5e7eb;">Vivek Ramaswamy:</strong>
            Sí, podría. ¿Lo va a hacer? No. Menos del 0,1 % del patrimonio neto
            total de Elon está realmente en efectivo depositado en el banco.
            Eso equivale, como máximo, a unos mil o dos mil millones de dólares.
            El resto, es decir, el 99,9 %, está compuesto básicamente por
            acciones y participaciones en sus empresas, como SpaceX, Tesla
            y otras.
          </p>

          <p>
            Esas empresas han creado más de 160.000 empleos directos, más de
            600.000 empleos indirectos a través de sus cadenas de suministro
            y más de 500.000 empleos adicionales derivados de una actividad
            económica más amplia.
          </p>

          <p>
            Así que, si hacemos los cálculos, al menos un millón de personas
            en todo el mundo pueden llevar el pan a su mesa gracias a los
            empleos que han creado las empresas de Elon.
          </p>

          <p>
            Ahora bien, por otro lado, tú, Joy, tienes un patrimonio de
            30 millones de dólares. Y, a diferencia de Elon, tú no has creado
            ningún empleo. No eres fundadora ni propietaria de una empresa
            escalable.
          </p>

          <p>
            Y, por lo tanto, la mayor parte —si no todo— de tus 30 millones
            de dólares es dinero real disponible para gastar.
          </p>

          <p>
            30 millones de dólares. Eso es riqueza generacional.
          </p>

          <p>
            Y como tú misma acabas de decir: ¿vas a vivir para siempre, Elon?
          </p>

          <p>
            ¿Vas a vivir para siempre, Joy?
          </p>

          <p>
            ¿Por qué no estás regalando tu dinero?
          </p>

          <p>
            Con solo, no sé, un tercio de tu patrimonio, probablemente
            podrías alimentar a 3.000 personas durante todo un año.
          </p>

          <p>
            Así que, Joy, 30 millones de dólares. ¿Cuándo empiezas a repartir
            tu dinero?
          </p>

        </div>
      </div>
    </div>

    <!-- RESULTADO -->

    <div class="view-section">
      <div class="s-card">
        <div class="view-eyebrow">Resultado de LOGOS</div>

        <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:12px; margin-top:18px;">

          <div class="s-card" style="margin:0;">
            <div class="view-eyebrow">Posiciones</div>
            <strong style="font-size:1.15rem;">2</strong>
            <div style="font-size:.65rem; color:rgba(229,231,235,.4);">
              Reconstruidas y validadas
            </div>
          </div>

          <div class="s-card" style="margin:0;">
            <div class="view-eyebrow">Desacuerdos</div>
            <strong style="font-size:1.15rem;">3</strong>
            <div style="font-size:.65rem; color:rgba(229,231,235,.4);">
              Combinaciones de naturaleza
            </div>
          </div>

          <div class="s-card" style="margin:0;">
            <div class="view-eyebrow">Convergencias</div>
            <strong style="font-size:1.15rem;">1 + 2</strong>
            <div style="font-size:.65rem; color:rgba(229,231,235,.4);">
              Encontrada + posibles
            </div>
          </div>

          <div class="s-card" style="margin:0;">
            <div class="view-eyebrow">Síntesis</div>
            <strong style="font-size:1.15rem;">Posible</strong>
            <div style="font-size:.65rem; color:rgba(229,231,235,.4);">
              Condiciones satisfechas
            </div>
          </div>

        </div>

        <div style="margin-top:24px;">
          <div class="view-eyebrow">¿Qué hizo LOGOS?</div>

          <ul>
            <li>Reconstruyó ambas posiciones.</li>
            <li>Diferenció lo explícito de las inferencias.</li>
            <li>Permitió validar ambas reconstrucciones.</li>
            <li>Analizó cómo cada posición comprende a la otra.</li>
            <li>Identificó acuerdos y supuestos compartidos.</li>
            <li>Clasificó la naturaleza de los desacuerdos.</li>
            <li>Diferenció convergencias encontradas de convergencias posibles.</li>
            <li>Exploró una síntesis relacional y una síntesis generativa.</li>
          </ul>
        </div>
      </div>
    </div>

    <!-- RECONSTRUCCIÓN -->

    <div class="view-section">
      <div class="view-section-title">1 · Reconstrucción</div>

      <div class="s-card">

        <p>
          LOGOS separa lo que aparece explícitamente en el material de las
          interpretaciones que infiere a partir de él.
        </p>

        <div style="margin-top:20px;">
          <div class="view-eyebrow">Posición A · Joy</div>

          <h2 class="view-subtitle">Resumen</h2>

          <p>
            Cuestiona qué está haciendo Elon Musk con su enorme riqueza,
            señalando que una cantidad de dinero de esa magnitud podría
            utilizarse para resolver problemas sociales de gran escala.
            También cuestiona la mentalidad de quienes acumulan fortunas
            extremas.
          </p>

          <div style="margin-top:18px;">
            <div style="font-size:.75rem; color:#22c55e; margin-bottom:8px;">
              Explícito en el material
            </div>

            <ul>
              <li>Musk está cerca de convertirse en trillionaire.</li>
              <li>El dinero de Musk podría salvar a algunos países.</li>
              <li>Se pregunta si las personas con tanto dinero creen que vivirán para siempre.</li>
            </ul>
          </div>

          <div style="margin-top:18px;">
            <div style="font-size:.75rem; color:#d97706; margin-bottom:8px;">
              Inferencias de LOGOS
            </div>

            <ul>
              <li>Existe una expectativa de que las grandes fortunas sean utilizadas para producir beneficio social.</li>
              <li>La posición cuestiona que la riqueza de Musk esté siendo utilizada de una manera suficientemente beneficiosa para la sociedad.</li>
              <li>La acumulación extrema de riqueza es presentada como problemática cuando existen necesidades sociales importantes.</li>
              <li>La posición sugiere una posible desconexión o egocentrismo asociado a la mentalidad de algunas personas extremadamente ricas.</li>
            </ul>
          </div>
        </div>

        <div style="margin-top:30px;">
          <div class="view-eyebrow">Posición B · Vivek Ramaswamy</div>

          <h2 class="view-subtitle">Resumen</h2>

          <p>
            Responde señalando que Joy posee una fortuna considerable y
            pregunta cuándo comenzará a distribuirla. Introduce además una
            distinción entre la riqueza personal disponible y la riqueza
            vinculada a empresas que generan actividad económica y empleo.
          </p>

          <div style="margin-top:18px;">
            <div style="font-size:.75rem; color:#22c55e; margin-bottom:8px;">
              Explícito en el material
            </div>

            <ul>
              <li>Joy tiene una riqueza estimada en 30 millones de dólares.</li>
              <li>Se presenta esa riqueza como dinero real disponible para gastar y como riqueza generacional.</li>
              <li>Joy no habría creado empleos de la misma manera que un fundador o propietario de una empresa escalable.</li>
              <li>Un tercio de la riqueza de Joy podría alimentar a 3.000 personas durante un año.</li>
              <li>La riqueza de Musk está mayoritariamente vinculada a acciones de empresas.</li>
              <li>Se afirma que las empresas asociadas a Musk han generado más de un millón de empleos directa e indirectamente.</li>
              <li>Se afirma que menos del 0,1 % de la riqueza de Musk estaría en efectivo, aproximadamente entre 1.000 y 2.000 millones de dólares.</li>
            </ul>
          </div>

          <div style="margin-top:18px;">
            <div style="font-size:.75rem; color:#d97706; margin-bottom:8px;">
              Inferencias de LOGOS
            </div>

            <ul>
              <li>La riqueza personal que no está asociada a creación de empleo es presentada como portadora de una mayor obligación de redistribución.</li>
              <li>La creación de empleo mediante empresas es considerada una forma socialmente valiosa de generar y mantener riqueza.</li>
              <li>La capacidad de alimentar a 3.000 personas con una parte de una fortuna es utilizada como argumento para considerar posible una redistribución directa.</li>
              <li>La riqueza vinculada a acciones empresariales no es presentada como equivalente a dinero líquido inmediatamente disponible para donar.</li>
            </ul>
          </div>
        </div>

      </div>
    </div>

    <!-- VALIDACIÓN -->

    <div class="view-section">
      <div class="view-section-title">2 · Prueba de Reconstrucción</div>

      <div class="s-card" style="border-left:3px solid #22c55e;">

        <div style="margin-bottom:16px;">
          <div class="view-eyebrow">Posición A</div>
          <strong>✓ La persona confirmó que LOGOS entendió correctamente su posición.</strong>
        </div>

        <div>
          <div class="view-eyebrow">Posición B</div>
          <strong>✓ La persona confirmó que LOGOS entendió correctamente su posición.</strong>
        </div>

        <p style="margin-top:18px;">
          Una reconstrucción que la propia persona no reconoce como fiel no
          debería convertirse sin más en la base del análisis posterior.
        </p>

      </div>
    </div>

    <!-- STEELMAN -->

    <div class="view-section">
      <div class="view-section-title">3 · Steelman dialéctico</div>

      <div class="s-card">

        <p>
          LOGOS intenta representar cada posición de una manera que preserve
          su lógica interna y presente su versión más sólida y caritativa.
        </p>

        <div style="margin-top:20px;">
          <div class="view-eyebrow">Steelman de A</div>

          <p>
            La preocupación central de A puede entenderse como una pregunta
            sobre la responsabilidad social asociada a la concentración
            extraordinaria de recursos. Desde esta perspectiva, el problema
            no es solamente cuánto dinero posee una persona, sino qué
            significa acumular una cantidad capaz de afectar de manera
            significativa el bienestar de otras personas.
          </p>
        </div>

        <div style="margin-top:24px;">
          <div class="view-eyebrow">Steelman de B</div>

          <p>
            La preocupación central de B puede entenderse como una objeción
            a tratar toda riqueza como si tuviera la misma naturaleza. Una
            parte importante de la riqueza de Musk está vinculada a
            participaciones empresariales y, según esta posición, esas
            empresas producen valor y empleo. Por lo tanto, la obligación
            social de redistribuir riqueza debería considerar también cómo
            fue generada y qué efectos produce.
          </p>
        </div>

      </div>
    </div>

    <!-- ACUERDOS -->

    <div class="view-section">
      <div class="view-section-title">4 · Acuerdos</div>

      <div class="s-card">
        <ul>
          <li>Musk es una persona con una riqueza extraordinariamente grande.</li>
          <li>La manera en que las personas extremadamente ricas utilizan o distribuyen su riqueza puede ser objeto de debate social.</li>
        </ul>
      </div>
    </div>

    <!-- SUPUESTOS COMPARTIDOS -->

    <div class="view-section">
      <div class="view-section-title">5 · Supuestos compartidos</div>

      <div class="s-card">
        <ul>
          <li>Las grandes fortunas individuales plantean preguntas sobre su utilización y su impacto social.</li>
          <li>Existe algún valor en utilizar la riqueza para producir beneficios sociales.</li>
          <li>Las decisiones económicas de personas extremadamente ricas pueden influir significativamente en el bienestar de otras personas.</li>
        </ul>
      </div>
    </div>

    <!-- DESACUERDOS -->

    <div class="view-section">
      <div class="view-section-title">6 · Naturaleza de los desacuerdos</div>

      <div class="s-card">

        <div style="margin-bottom:18px;">
          <div style="font-size:.75rem; color:var(--accent); margin-bottom:6px;">
            Factual + normativo
          </div>

          <p>
            El desacuerdo combina afirmaciones sobre la naturaleza y el
            origen de la riqueza de Musk con distintas implicaciones sobre
            qué obligación social debería derivarse de ella.
          </p>
        </div>

        <div style="margin-bottom:18px;">
          <div style="font-size:.75rem; color:var(--accent); margin-bottom:6px;">
            Conceptual + normativo
          </div>

          <p>
            Las posiciones utilizan criterios diferentes para determinar
            cuándo una persona extremadamente rica debería redistribuir
            parte de su riqueza.
          </p>
        </div>

        <div>
          <div style="font-size:.75rem; color:var(--accent); margin-bottom:6px;">
            Conceptual + estratégico
          </div>

          <p>
            Existe una diferencia respecto de qué tipo de riqueza debería
            considerarse especialmente problemática o estar sometida a
            mayor escrutinio social.
          </p>
        </div>

      </div>
    </div>

    <!-- CONVERGENCIAS -->

    <div class="view-section">
      <div class="view-section-title">7 · Convergencias</div>

      <div class="s-card">

        <div style="margin-bottom:20px;">
          <div style="font-size:.75rem; color:#22c55e; margin-bottom:6px;">
            Convergencia encontrada
          </div>

          <p>
            La magnitud de la riqueza individual es relevante para debatir
            cómo debería utilizarse y qué responsabilidad social puede
            asociarse a ella.
          </p>
        </div>

        <div style="margin-bottom:20px;">
          <div style="font-size:.75rem; color:var(--accent); margin-bottom:6px;">
            Convergencia posible
          </div>

          <p>
            Las grandes cantidades de riqueza podrían implicar algún grado
            de responsabilidad social, aunque las posiciones difieren sobre
            los criterios y las personas a las que debería aplicarse.
          </p>
        </div>

        <div>
          <div style="font-size:.75rem; color:var(--accent); margin-bottom:6px;">
            Convergencia posible
          </div>

          <p>
            La composición de una fortuna —por ejemplo, acciones de empresas
            frente a dinero líquido— puede ser relevante para evaluar sus
            posibilidades de redistribución directa y su impacto social.
          </p>
        </div>

      </div>
    </div>

    <!-- ELEGIBILIDAD -->

    <div class="view-section">
      <div class="view-section-title">8 · Condiciones para la síntesis</div>

      <div class="s-card">

        <p>
          LOGOS evalúa si existen condiciones suficientes para intentar una
          síntesis. En este caso, el motor considera satisfechas las
          condiciones necesarias.
        </p>

        <ul>
          <li><strong>Alineación con la pregunta:</strong> OK</li>
          <li><strong>Suficiencia de información:</strong> OK</li>
          <li><strong>Claridad conceptual:</strong> OK</li>
          <li><strong>Suficiencia de evidencia:</strong> OK</li>
        </ul>

      </div>
    </div>

    <!-- SÍNTESIS RELACIONAL -->

    <div class="view-section">
      <div class="view-section-title">9 · Síntesis relacional</div>

      <div class="s-card" style="border-left:3px solid var(--accent);">

        <p>
          Ambas posiciones abordan la responsabilidad asociada a la riqueza
          extrema, pero utilizan criterios diferentes.
        </p>

        <p>
          A cuestiona la magnitud de la fortuna de Musk y plantea una
          responsabilidad moral de utilizarla para producir beneficio
          social. B introduce una distinción entre riqueza personal
          disponible y riqueza vinculada a empresas, y sostiene que la
          actividad empresarial puede generar beneficios sociales de manera
          indirecta.
        </p>

        <p>
          El desacuerdo, por tanto, no se limita a cuánto dinero posee Musk.
          También involucra qué características de una fortuna deberían
          determinar la responsabilidad social asociada a ella.
        </p>

      </div>
    </div>

    <!-- SÍNTESIS GENERATIVA -->

    <div class="view-section">
      <div class="view-section-title">10 · Síntesis generativa · propuesta</div>

      <div class="s-card" style="border-left:3px solid var(--accent);">

        <div>
          <div class="view-eyebrow">Reformulación del problema</div>

          <p>
            La pregunta original puede estar planteada de manera demasiado
            amplia si trata toda riqueza como si fuera equivalente. El
            análisis sugiere distinguir entre tipos, formas y orígenes de
            riqueza antes de evaluar sus responsabilidades sociales.
          </p>
        </div>

        <div style="margin-top:22px;">
          <div class="view-eyebrow">Una posible propuesta</div>

          <p>
            Considerar un marco diferenciado que evalúe simultáneamente la
            posibilidad de donación directa de capital líquido y el impacto
            indirecto producido mediante la inversión y la actividad de las
            empresas.
          </p>
        </div>

        <div style="margin-top:20px; padding:12px 14px; background:rgba(255,255,255,.03);">
          <strong>Esto es una propuesta, no una conclusión.</strong>
          LOGOS no determina que esta síntesis sea correcta ni que las
          posiciones hayan llegado a un consenso.
        </div>

      </div>
    </div>

    <!-- PREGUNTAS ABIERTAS -->

    <div class="view-section">
      <div class="view-section-title">11 · Preguntas deliberativas abiertas</div>

      <div class="s-card">

        <ol>
          <li>
            ¿Cómo debería la creación de empleo o de valor económico
            modificar o redefinir una eventual obligación de donación directa?
          </li>

          <li>
            ¿Qué criterios éticos deberían utilizarse para diferenciar la
            responsabilidad social según el origen, la forma y el impacto
            indirecto de una fortuna?
          </li>

          <li>
            ¿Cómo podemos comparar el beneficio social de una donación
            directa con el beneficio social producido mediante una empresa
            o una inversión?
          </li>
        </ol>

      </div>
    </div>

    <!-- CIERRE -->

    <div class="view-section">
      <div class="s-card" style="border-left:3px solid var(--accent);">

        <div class="view-eyebrow">Lo que este ejemplo permite ver</div>

        <h2 class="view-subtitle">
          LOGOS no decide quién ganó la discusión
        </h2>

        <p>
          Tampoco convierte automáticamente las afirmaciones del diálogo
          en hechos verdaderos.
        </p>

        <p>
          Su función es hacer visible la estructura del encuentro:
          reconstruir las posiciones, distinguir lo explícito de lo
          inferido, comprobar si las personas reconocen su propia
          reconstrucción, mostrar cómo se comprenden mutuamente, identificar
          acuerdos, supuestos compartidos y desacuerdos, y explorar
          convergencias y nuevas formas de plantear el problema.
        </p>

        <p>
          <strong>
            El resultado no cierra la deliberación. La hace más visible
            para que las personas puedan continuarla con mayor claridad.
          </strong>
        </p>

      </div>
    </div>
  `
},
  inicio: {
  title: 'Pensamiento Colectivo',
  render: () => `
    <div class="view-eyebrow">Infraestructura dialéctica</div>
    <h1 class="view-title">¿Qué es Logos?</h1>
    <div class="view-body">
      <p><strong>Logos ayuda a las personas a comprender mejor sus desacuerdos y encontrar puntos de encuentro sin borrar sus diferencias.</strong></p>
      <p>Reconstruye cada posición, permite comprobar si fue comprendida correctamente y hace visibles los acuerdos, desacuerdos y supuestos que suelen quedar ocultos en una discusión.</p>
      <p>Esto permite pasar de discutir para vencer a <strong>deliberar para comprender</strong>: descubrir qué nos separa, qué compartimos y qué nuevas posibilidades aparecen cuando somos capaces de entender realmente la posición del otro.</p>
      <p style="font-size:.75rem; color:rgba(229,231,235,.45);"><strong>Logos no decide quién tiene razón ni fabrica consenso.</strong> Propone mapas y posibles síntesis que las personas pueden examinar, aceptar, rechazar o modificar.</p>
    </div>
    <div class="view-section">
      <div class="view-section-title">Un mejor diálogo produce mejores decisiones</div>
      <p style="font-size:.85rem; color:rgba(229,231,235,.75); line-height:1.6;">Cuando podemos comprender con mayor precisión por qué pensamos distinto, el desacuerdo deja de ser solamente un obstáculo. Puede convertirse en una fuente de aprendizaje, cooperación y nuevas soluciones.</p>
    </div>
  `
},

    sintesis: {
      title: 'Tipos de Síntesis',
      render: () => `
        <div class="view-eyebrow">Concepto central</div>
        <h1 class="view-title">Tipos de Síntesis</h1>
        <div class="view-body"><p>La síntesis no es un punto intermedio entre A y B. Logos distingue cuatro formas distintas:</p></div>
        <div class="card-grid">
          ${SINTESIS_TIPOS.map(s => `
            <div class="s-card">
              <div class="s-card-title">${s.nombre}</div>
              <div style="font-size:.78rem; color:var(--accent); margin-bottom:6px;">${s.pregunta}</div>
              <div class="s-card-body">${s.detalle}</div>
            </div>
          `).join('')}
        </div>
      `
    },

    desacuerdos: {
      title: 'Naturaleza del Desacuerdo',
      render: () => `
        <div class="view-eyebrow">Diagnóstico relacional</div>
        <h1 class="view-title">Naturaleza del Desacuerdo</h1>
        <div class="view-body"><p>Logos no se detiene en detectar que existe un desacuerdo — intenta determinar su naturaleza. Un mismo desacuerdo puede pertenecer a más de una categoría.</p></div>
        <div class="card-grid">
          ${DESACUERDO_TIPOS.map(d => `
            <div class="s-card">
              <div class="s-card-title">${d.tipo}</div>
              <div class="s-card-body">${d.desc}</div>
            </div>
          `).join('')}
        </div>
      `
    },

    indicadores: {
      title: 'Indicadores',
      render: () => `
        <div class="view-eyebrow">Propiedades del proceso, no veredictos</div>
        <h1 class="view-title">Indicadores</h1>
        <div class="view-body"><p>Ningún indicador de Logos dice quién "ganó". Todos describen propiedades del proceso deliberativo.</p></div>
        <div class="card-grid">
          ${INDICADORES.map(i => `
            <div class="s-card">
              <div class="s-card-title">${i.nombre}</div>
              <div class="s-card-body">${i.detalle}</div>
            </div>
          `).join('')}
        </div>
      `
    },

    relaciones: {
      title: 'Ecosistema Deliberativo',
      render: () => `
        <div class="view-eyebrow">Arquitectura conceptual</div>
        <h1 class="view-title">Ecosistema Deliberativo</h1>
        <div class="view-body">
          <p>Academia → infraestructura de conocimiento.</p>
          <p>Rey Filósofo → aprendizaje y transformación cognitiva individual.</p>
          <p>SOPHIA → evaluación y responsabilidad epistemológica de una posición.</p>
          <p><strong>Logos → encuentro dialéctico, deliberación y síntesis entre posiciones.</strong></p>
          <p>Aletheia → resistencia cognitiva frente a manipulación (próximamente).</p>
          <p>Ágora → experiencia institucional de ciudadanía deliberativa (próximamente).</p>
        </div>
      `
    }
  };

  // Vistas de fase, generadas a partir de FASES para no repetir markup
  FASES.forEach(f => {
    VIEWS[f.id] = {
      title: f.nombre,
      render: () => `
        <div class="view-eyebrow">Etapa ${f.id.slice(-1)} de 4</div>
        <h1 class="view-title">${f.nombre}</h1>
        <div class="view-body"><p>${f.desc}</p></div>
      `
    };
  });

  // La comparación, sus etapas y la conversación con el servidor están en logos-recorrido.js.
  // Frases de la pantalla de espera:
  const DATOS = [
    "¿Sabías que...? LOGOS no intenta decidir quién tiene razón. Reconstruye las posiciones para que podamos comprender mejor qué está realmente en juego.",
    "¿Sabías que...? Antes de comparar dos posiciones, LOGOS reconstruye cada una por separado. Comprender primero es una condición para deliberar después.",
    "¿Sabías que...? La Prueba de Reconstrucción permite que la propia persona confirme, rechace o precise la representación que LOGOS hizo de su posición.",
    "¿Sabías que...? Una reconstrucción que la persona no reconoce como fiel no debería convertirse en la base de todo el análisis posterior.",
    "¿Sabías que...? Comprender una posición contraria no significa estar de acuerdo con ella. Significa poder representarla de una manera que su propio autor pueda reconocer.",
    "¿Sabías que...? El steelman dialéctico busca presentar la versión más sólida y caritativa de una posición antes de evaluarla o compararla.",
    "¿Sabías que...? LOGOS distingue entre comprender lo que alguien dice y determinar si estamos de acuerdo con lo que dice. Son operaciones diferentes.",
    "¿Sabías que...? Dos personas pueden discrepar en una conclusión y, sin embargo, compartir algunos de los supuestos que utilizan para llegar a ella.",
    "¿Sabías que...? LOGOS distingue seis naturalezas posibles del desacuerdo: factual, causal, conceptual, normativo, metodológico y estratégico.",
    "¿Sabías que...? Un desacuerdo factual pregunta por los hechos; uno normativo pregunta por valores o criterios de deseabilidad. Confundirlos puede hacer que una discusión avance en círculos.",
    "¿Sabías que...? Un desacuerdo conceptual puede parecer factual cuando, en realidad, las personas están utilizando de manera diferente una misma palabra o concepto.",
    "¿Sabías que...? Encontrar un punto de acuerdo no significa que el desacuerdo haya desaparecido. El mapa relacional permite mostrar ambas cosas al mismo tiempo.",
    "¿Sabías que...? Una convergencia no siempre existe desde el principio. A veces aparece cuando comprendemos mejor qué condiciones permitirían acercar las dos posiciones.",
    "¿Sabías que...? La síntesis descriptiva pregunta qué están diciendo realmente A y B. No intenta conciliarlos: intenta representarlos fielmente.",
    "¿Sabías que...? La síntesis relacional pregunta cómo se relacionan las posiciones: qué comparten, dónde difieren y qué tipo de desacuerdo existe.",
    "¿Sabías que...? Una síntesis generativa de solución propone una alternativa que responde al problema incorporando elementos que ninguna de las posiciones contenía por separado.",
    "¿Sabías que...? Una síntesis generativa de problema puede revelar que la pregunta original estaba incompleta o planteada de una manera demasiado estrecha.",
    "¿Sabías que...? Una síntesis no tiene que ser un punto medio entre A y B. Puede ser una nueva forma de comprender el problema.",
    "¿Sabías que...? LOGOS no fabrica consenso. Una buena deliberación también puede terminar mostrando con mayor precisión por qué las personas siguen en desacuerdo.",
    "¿Sabías que...? El objetivo de LOGOS no es cerrar una discusión, sino hacer visible su estructura para que las personas puedan examinarla y encontrar nuevas posibilidades."
  ];

  // ─── SPA router (mismo patrón que SOPHIA) ──────────────
  const LOGOS = {
    current: 'comparar',
    _lastComparison: null,
    DATOS,

    getLastComparison() {
      return this._lastComparison;
    },

    openReyFilosofo() {
      const comparison = this.getLastComparison();
      if (!comparison) {
        alert('Primero termina una comparación en Logos, para que el Rey Filósofo tenga sobre qué conversar.');
        return;
      }
      if (typeof CognitiveSessionFactory === 'undefined' || typeof CognitiveSessionFactory.fromLogos !== 'function') {
        console.error('CognitiveSessionFactory.fromLogos() no está definida todavía — agregar siguiendo el mismo patrón que fromSophia()/fromAcademy().');
        return;
      }
      if (typeof ReyFilosofoChat === 'undefined' || typeof ReyFilosofoChat.open !== 'function') {
        console.error('ReyFilosofoChat no está disponible.');
        return;
      }
      ReyFilosofoChat.open(CognitiveSessionFactory.fromLogos(comparison));
    },

    navigate(viewId) {
      const contentArea = document.getElementById('viewContent');
      if (!contentArea) return;
      const view = VIEWS[viewId];
      if (!view) {
        contentArea.innerHTML = `<h1>404</h1><p>Vista no encontrada: ${viewId}</p>`;
        return;
      }
      const titleEl = document.getElementById('viewTitle');
      if (titleEl) titleEl.textContent = view.title;
      contentArea.innerHTML = view.render();

      document.querySelectorAll('.snav-item').forEach(btn => btn.classList.remove('active'));
      const activeBtn = document.querySelector(`.snav-item[data-view="${viewId}"]`);
      if (activeBtn) activeBtn.classList.add('active');

      if (viewId === 'comparar') this._bindCompareButton();
      this.current = viewId;
    },

    _bindCompareButton() {
      const btn = document.getElementById('logosCompareBtn');
      const inputA = document.getElementById('logos-posicion-a');
      const inputB = document.getElementById('logos-posicion-b');
      const out = document.getElementById('logos-output');
      if (!btn || !inputA || !inputB || !out) return;

      const aviso = texto => { out.innerHTML = LDEspera.error(texto); };
      btn.onclick = async () => {
        const a = inputA.value.trim(), b = inputB.value.trim();
        if (!a || !b) return aviso('Escribe las dos posiciones antes de comparar.');
        if (a.length > 5000 || b.length > 5000) {
          return aviso(a.length > 5000 && b.length > 5000 ? 'Ambas posiciones superan el límite de 5.000 caracteres.'
            : a.length > 5000 ? 'La Posición A supera el límite de 5.000 caracteres.' : 'La Posición B supera el límite de 5.000 caracteres.');
        }
        btn.disabled = true;
        try { await this.recorrido.comparar(a, b); } finally { btn.disabled = false; }
      };
      if (this.recorrido) this.recorrido.recuperar();
    },

    init() {
      // Inyectamos la clase en el body de manera determinista para asegurar que 
      // todo el marco del sistema (header, menú) absorba el color Logos.
      document.body.classList.add('logos-page');

      document.querySelectorAll('.snav-item[data-view]').forEach(btn => {
        btn.addEventListener('click', () => this.navigate(btn.dataset.view));
      });
      this.navigate('comparar');
    }
  };

  window.LOGOS = LOGOS;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => LOGOS.init());
  } else {
    LOGOS.init();
  }

})();

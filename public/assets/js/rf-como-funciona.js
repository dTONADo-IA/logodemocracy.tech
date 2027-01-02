/* Rey Filósofo: «Cómo funciona». Explica el sistema de aprendizaje y da crédito a quienes pensaron cada idea.
   Solo cuenta lo que ya existe. Si cambia el ciclo (docs/contracts/rey-filosofo/ciclo-v1.md), cambia aquí. */
(function () {
  'use strict';
  var H = function (t) { return '<h2 class="rf-hip-h2">' + t + '</h2>'; }, G = function (t) { return '<p class="rf-pan-g">' + t + '</p>'; };
  var credito = function (t) { return '<p class="rf-cf-c">' + t + '</p>'; };

  var ZONAS = [
    ['solo', 'Lo haces solo', 'Aquí el Rey Filósofo se hace a un lado. Si te ayudara, te quitaría la oportunidad.'],
    ['zona', 'Con un poco de ayuda', 'Tu zona de desarrollo próximo. Una pregunta o una pista bastan, y es donde más se aprende.'],
    ['lejos', 'Todavía lejos', 'Ni con ayuda, por ahora. Conviene un paso intermedio, no más esfuerzo.']
  ];
  function dibujo() {
    return '<div class="rf-cf-z" data-cf-zonas>' + [2, 1, 0].map(function (i) { return '<button type="button" class="z-' + ZONAS[i][0] + '" data-cf-z="' + i + '" aria-pressed="' + (i === 1) + '"><span>' + ZONAS[i][1] + '</span></button>'; }).join('') + '</div><div class="rf-cf-d" role="status"><p>' + ZONAS[1][2] + '</p></div>';
  }
  var PASOS = [['Anticipas', 'Antes de ver el resultado, dices qué piensas. Muestra lo que logras por tu cuenta.'], ['Recibes', 'La prótesis cognitiva te entrega su análisis. Puede equivocarse.'],
    ['Contrastas', 'Lo conversas con el Rey Filósofo: lo explicas, das tu razón, ves qué le falta o cambias tu idea. Muestra lo que logras con ayuda.'], ['Retomas', 'Días después vuelves a la idea, sin mirar. Si ahora puedes sin ayuda, tu zona se movió.']];
  var MODULOS = [['Juega a conocerte', '/pages/viaje.html', 'Examinar, ver estructuras, explicar causas y ponerte en el lugar de otro.'], ['Academia', '/pages/archive-template.html', 'Con cuánta ayuda comprendes lo que lees.'], ['Sophia', '/pages/sophia.html', 'Qué haces cuando alguien revisa tu razonamiento.'],
    ['Logos', '/pages/logos.html', 'Si ves lo que dos posturas dan por hecho.'], ['Clío', '/pages/clio.html', 'Si buscas también lo que contradice tu idea.'], ['Céfiro', '/pages/cefiro.html', 'Si miras lo que trae una guerra y también lo que la ha frenado.', 'cefiro'], ['¿En qué se parece?', '/pages/en-que-se-parece.html', 'Hasta dónde llega tu comparación.'],
    ['Principia', '/pages/principia.html', 'Qué resuelves, y cuánto confías en tu respuesta.'], ['Ágora', '/pages/agora.html', 'Si otra persona confirma que la entendiste.']];
  var FUENTES = [
    ['Zona de desarrollo próximo', 'Lev Vygotsky, «El desarrollo de los procesos psicológicos superiores» (edición de 1978).'],
    ['Andamiaje: ayuda que se retira', 'David Wood, Jerome Bruner y Gail Ross, 1976.'],
    ['Producir y dialogar', 'Michelene Chi y Ruth Wylie, modelo ICAP, 2014. Es una idea discutida: la usamos para diseñar, no para dar puntaje.'],
    ['Volver días después y ponerse a prueba', 'John Dunlosky, Katherine Rawson, Elizabeth Marsh, Mitchell Nathan y Daniel Willingham, 2013.'],
    ['Diálogo y pensamiento crítico', 'Philip Abrami y colegas, metaanálisis de 2015.'],
    ['Cada afirmación con su evidencia', 'Robert Mislevy, Linda Steinberg y Russell Almond, 2003.'],
    ['Un modelo que puedes ver y discutir', 'Susan Bull y Judy Kay, modelos abiertos del aprendiz.'],
    ['Por qué la IA no te da la respuesta', 'Hamsa Bastani y colegas, 2025; Yizhou Fan y colegas, 2024.'],
    ['La pauta que conecta', 'Gregory Bateson, en ¿En qué se parece?'],
    ['Decir la idea del otro hasta que él confirme', 'Anatol Rapoport, en Ágora.'],
    ['Piezas sin ranking ni castigo', 'Edward Deci y Richard Ryan, teoría de la autodeterminación.']];

  function pantallas() {
    var P = [
      '<div class="rf-step-label">La idea central</div>' + H('Aprender es poder solo lo que ayer necesitaba ayuda') + G('Por eso el Rey Filósofo tiene una meta rara: que cada vez lo necesites menos.'),
      H('Tu zona') + '<p>Toca cada parte. Tienes una distinta para cada habilidad.</p>' + dibujo(),
      H('De dónde viene') + G('El psicólogo Lev Vygotsky (1896-1934) propuso mirar no solo lo que alguien ya sabe, sino lo que puede lograr con ayuda. A esa distancia la llamó zona de desarrollo próximo.') + G('Pensaba que primero razonamos con otros, y después hacemos nuestra esa forma de pensar.') + credito('La ayuda que se retira cuando ya no hace falta se llama «andamiaje». La idea es de Wood, Bruner y Ross (1976).'),
      H('¿Y la inteligencia artificial?') + G('Cada prótesis cognitiva es una herramienta para pensar: examina, compara, investiga. El Rey Filósofo te acompaña a discutir lo que entrega.') + G('Vygotsky no habló de esto. Que una IA pueda ser esa ayuda es nuestra apuesta, y la estamos poniendo a prueba.') + credito('Hay estudios en que usar IA sin límites empeora lo que después logras sin ella. Por eso aquí primero piensas tú.'),
      H('El círculo') + '<ol class="rf-cf-p">' + PASOS.map(function (x) { return '<li><strong>' + x[0] + '</strong><span>' + x[1] + '</span></li>'; }).join('') + '</ol>'
    ];
    [[0, 4], [4, 9]].forEach(function (c) { P.push(H('Qué muestra cada módulo') + '<ul class="rf-hab">' + MODULOS.slice(c[0], c[1]).map(function (m) { return '<li' + (m[3] ? ' data-modulo="' + m[3] + '"' : '') + '><strong>' + m[0] + '</strong><a class="rf-llena" href="' + m[1] + '">Abrir</a><small>' + m[2] + '</small></li>'; }).join('') + '</ul>'); });
    P.push(H('Por qué es una hipótesis') + G('Lo que el Rey Filósofo cree de ti se calcula con reglas fijas, a partir de lo que hiciste. Con pocos datos dice que es una primera señal. Si no sabe, lo dice.') + G('Puede equivocarse. Puedes ver en qué se apoya, decir que no te representa o borrarlo.') +
        '<div class="rf2-actions"><button type="button" class="rf2-btn rf2-btn--primary" data-rf-nav="perfil-aprendizaje">Ver mi hipótesis</button></div>',
      H('Lo que todavía no sabemos') + G('Si los niveles calzan con los de la vida real: falta probarlos con más personas.') + G('Si lo que aprendes aquí lo usas después en situaciones muy distintas. Es lo más difícil de lograr, y de medir.') + G('Cuánto se equivoca la IA al reconocer qué hiciste en una conversación. Por eso guardamos tu frase: para que tú lo revises.'));
    for (var k = 0; k < FUENTES.length; k += 4) P.push(H('En quiénes nos apoyamos') + '<dl class="rf-cf-f">' + FUENTES.slice(k, k + 4).map(function (f) { return '<dt>' + f[0] + '</dt><dd>' + f[1] + '</dd>'; }).join('') + '</dl>');
    return P;
  }
  function mount(raiz) {
    RFPantallas.montar(raiz, pantallas(), 'como');
    raiz.onclick = function (ev) {
      var b = ev.target.closest('[data-cf-z]'); if (!b) return;
      raiz.querySelectorAll('[data-cf-z]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      raiz.querySelector('.rf-cf-d').innerHTML = '<p>' + ZONAS[+b.dataset.cfZ][2] + '</p>';
    };
  }
  window.RFComoFunciona = { mount: mount };
})();

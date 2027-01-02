/* =========================================================
   Principia Matemática · Historia de los números
   Del conteo al concepto, y del concepto al cálculo: seis etapas que avanzan
   hacia el lado, cada una con algo para tocar, y «Conoce cada número» (1 al 10).
   Usa window.Principia._kit (principia.js). El avance vive en S.historia, dentro de
   la misma casilla del módulo (ld_principia_v1). Es opcional: no bloquea la ruta.

   Regla de contenido: lo documentado, lo discutido y la leyenda se dicen por separado.
   Todo texto visible va dentro de _('…') o tx('…'): de ahí salen sus claves de traducción.
   ========================================================= */
(function () {
  'use strict';
  if (!window.Principia || !window.Principia._kit) return;
  var K = window.Principia._kit, T = K.T, esc = K.esc, S = K.S;
  function _(s) { return s; }
  /* Sin traduccion propia, el texto queda entero en espanol: una plantilla como «{0} y {1}.» lo traduciria a medias. */
  function tx(s, vals) {
    var L = window.LDI18N;
    if (!L || !L.tiene || L.tiene(s)) return K.tx(s, vals);
    return vals ? s.replace(/\{(\d+)\}/g, function (m, n) { return n in vals ? String(vals[n]) : m; }) : s;
  }

  function H() {
    if (!S.historia || typeof S.historia !== 'object') S.historia = { paso: 0, hechas: {} };
    if (!S.historia.hechas) S.historia.hechas = {};
    return S.historia;
  }

  /* ---------------- contenido ---------------- */
  /* Bibliografía. Una entrada sin dirección es un libro que no está libre en la red. */
  var REF = {
    derrico: ['F. d’Errico y otros, «From number sense to number symbols», Phil. Trans. R. Soc. B 373 (2018)', 'https://doi.org/10.1098/rstb.2016.0518'],
    fichas: ['D. Schmandt-Besserat, «Tokens and Writing», University of Texas', 'https://sites.utexas.edu/dsb/tokens/tokens-and-writing/'],
    metafisica: ['Aristóteles, Metafísica I, 5 (985b-986a)', 'https://classics.mit.edu/Aristotle/metaphysics.1.i.html'],
    cielo: ['Aristóteles, Sobre el cielo I, 1 (268a)', 'https://classics.mit.edu/Aristotle/heavens.1.i.html'],
    alejandro: ['Alejandro de Afrodisias, Comentario a la Metafísica 1, 38-41 (trad. W. E. Dooley, 1989)', ''],
    teologia: ['Teología de la aritmética, atribuida a Jámblico (trad. R. Waterfield, 1988)', ''],
    zhmud: ['L. Zhmud, «Greek Arithmology: Pythagoras or Plato?»', 'https://www.researchgate.net/publication/280878750_Greek_Arithmology_Pythagoras_or_Plato'],
    pitagorismo: ['C. Huffman, «Pythagoreanism», Stanford Encyclopedia of Philosophy', 'https://plato.stanford.edu/entries/pythagoreanism/'],
    pitagoras: ['C. Huffman, «Pythagoras», Stanford Encyclopedia of Philosophy', 'https://plato.stanford.edu/entries/pythagoras/'],
    tablilla: ['«Before Pythagoras», Institute for the Study of the Ancient World, NYU (tablilla YBC 7289)', 'https://isaw.nyu.edu/exhibitions/before-pythagoras/pamphlet.pdf'],
    becker: ['H. Becker, «An even earlier (1717) usage of the expression “golden section”», Historia Mathematica 49 (2019)', 'https://www.sciencedirect.com/science/article/pii/S0315086019300588'],
    markowsky: ['G. Markowsky, «Misconceptions about the Golden Ratio», College Mathematics Journal 23 (1992)', 'https://www.jstor.org/stable/2686193'],
    cero: ['J. J. O’Connor y E. F. Robertson, «A history of Zero», MacTutor, University of St Andrews', 'https://mathshistory.st-andrews.ac.uk/HistTopics/Zero/'],
    china: ['J. J. O’Connor y E. F. Robertson, «Chinese numerals», MacTutor, University of St Andrews', 'https://mathshistory.st-andrews.ac.uk/HistTopics/Chinese_numerals/'],
    cuenta: ['B. Rojo-Garibaldi y otros, «Non-Power Positional Number Representation Systems, Bijective Numeration, and the Mesoamerican Discovery of Zero», arXiv 2005.10207 (2020)', 'https://arxiv.org/abs/2005.10207'],
    florio: ['C. Florio y K. A. Overmann, «Inka Numbers, Khipu, and Yupana», Journal of Cognition and Culture 25 (2025)', 'https://doi.org/10.1163/15685373-12340204'],
    stevin: ['J. J. O’Connor y E. F. Robertson, «Simon Stevin», MacTutor, University of St Andrews', 'https://mathshistory.st-andrews.ac.uk/Biographies/Stevin/'],
    descartes: ['«Descartes’ Mathematics», Stanford Encyclopedia of Philosophy', 'https://plato.stanford.edu/entries/descartes-mathematics/'],
    calculo: ['J. J. O’Connor y E. F. Robertson, «A history of the calculus», MacTutor, University of St Andrews', 'https://mathshistory.st-andrews.ac.uk/HistTopics/The_rise_of_calculus/']
  };
  /* Qué tan firme es una afirmación. Siempre va escrito: el color solo acompaña. */
  var NIVEL = { doc: _('Documentado'), dis: _('Discutido'), ley: _('Leyenda'), tar: _('Tardío') };

  /* sab: [nivel, afirmación, referencias…] → «¿Cómo lo sabemos?» */
  var ETAPAS = [
    {
      id: 'contar', corto: _('Contar'), epoca: _('Hace unos 43.000 años · África   ·   c. 7500 a. C. · Oriente Próximo'),
      titulo: _('Contar sin tener números'),
      texto: [
        _('Hace decenas de miles de años ya había personas haciendo marcas en huesos. El de Lebombo, en el sur de África, tiene unos 43.000 años y una fila de muescas.'),
        _('Mucho después, los primeros agricultores de Oriente Próximo usaron <b>fichas de arcilla</b>. Según la interpretación más influyente, cada ficha valía por una cosa: una por cada medida de grano, otra distinta por cada jarra de aceite. No hacía falta escribir un número.')
      ],
      nota: _('<b>Lo que no sabemos:</b> un estudio de 2018 mostró que las muescas de Lebombo se hicieron en momentos distintos, y por eso propone que guardaban cantidades. Es posible. Pero qué se contaba, si es que se contaba algo, no lo sabe nadie.'),
      idea: _('Para contar no hace falta tener números: basta con emparejar.'),
      sab: [
        ['doc', _('El hueso tiene entre 42.000 y 44.000 años, y sus muescas se hicieron en momentos distintos.'), 'derrico'],
        ['dis', _('Que esas muescas sirvieran para guardar cantidades es una propuesta de los mismos autores.'), 'derrico'],
        ['dis', _('Que cada ficha representara una mercancía es la interpretación de Denise Schmandt-Besserat. Es muy influyente, pero no prueba que todas las fichas se usaran así.'), 'fichas']
      ]
    },
    {
      id: 'significar', corto: _('Significar'), epoca: _('Siglos VI a IV a. C. · Sur de Italia'),
      titulo: _('Los pitagóricos preguntan qué es un número'),
      texto: [
        _('Para contar ovejas basta con que el número funcione. Los pitagóricos hicieron otra pregunta: ¿qué <b>es</b>? Aristóteles cuenta que veían en los números el principio de todas las cosas.'),
        _('Tenían un motivo hermoso: la música. Si dos cuerdas son iguales en todo, pero una mide el doble, suenan a una <b>octava</b> de distancia: tan parecidas que les damos el mismo nombre de nota. La armonía, algo que se siente, cabía en 1, 2, 3 y 4. Y esos cuatro números suman <b>10</b>, que consideraban perfecto.')
      ],
      nota: _('<b>Lo que no sabemos:</b> Pitágoras no dejó nada escrito. Decimos «los pitagóricos», pero tampoco fueron un solo grupo: hubo varios, a lo largo de siglos, y mucho de lo que se les atribuye se escribió después.'),
      idea: _('El número deja de ser solo una marca y pasa también a ser una idea.'),
      sab: [
        ['doc', _('Aristóteles, en el siglo IV a. C., cuenta que los pitagóricos veían en los números el principio de las cosas, relacionaban con ellos la música y tenían al 10 por perfecto.'), 'metafisica'],
        ['dis', _('Cuánto de eso se remonta al propio Pitágoras. Los historiadores distinguen varias generaciones y corrientes.'), 'pitagoras', 'pitagorismo'],
        ['ley', _('La historia de que Pitágoras descubrió la armonía al oír los martillos de una herrería. Los martillos no suenan así.'), 'pitagoras']
      ]
    },
    {
      id: 'crisis', corto: _('La crisis'), epoca: _('c. 1800 a. C. · Babilonia   ·   Siglo V a. C. · Grecia'),
      titulo: _('El número que no se dejaba escribir'),
      texto: [
        _('¿Cuánto mide la diagonal de un cuadrado de lado 1? En Babilonia ya lo calculaban más de mil años antes de los pitagóricos, con cinco decimales correctos. Les bastaba una buena aproximación.'),
        _('En Grecia hicieron otra pregunta: ¿hay una fracción que la dé <b>exacta</b>? Y la respuesta fue no. La diagonal existe, la puedes dibujar, pero ninguna razón entre enteros la mide. Hoy la escribimos √2 y la llamamos <b>irracional</b>, que no significa «absurda», sino «sin razón», sin fracción.')
      ],
      nota: _('<b>Leyenda:</b> se cuenta que Hípaso murió ahogado por revelar este secreto. Pero en el relato antiguo el castigo es por divulgar una figura, el dodecaedro, y ningún autor antiguo dice que él descubriera los irracionales. Las dos historias se mezclaron después.'),
      idea: _('Una idea puede ser verdadera aunque rompa lo que creíamos.'),
      sab: [
        ['doc', _('La tablilla babilónica YBC 7289, de entre los siglos XIX y XVII a. C., muestra un cuadrado con su diagonal y una aproximación muy buena de √2.'), 'tablilla'],
        ['dis', _('Quién demostró primero que ninguna fracción la mide, y cuándo. No se conserva el texto original.'), 'pitagorismo'],
        ['ley', _('Que Hípaso muriera ahogado por revelar los irracionales.'), 'pitagorismo']
      ]
    },
    {
      id: 'aureo', corto: _('El áureo'), epoca: _('c. 300 a. C. · Alejandría   ·   1717 · Jena'),
      titulo: _('φ, el número áureo'),
      texto: [
        _('Corta un segmento en dos partes desiguales. Hay una sola proporción en que <b>el total es a la parte mayor como la mayor es a la menor</b>. Euclides la describió y la usó para construir el pentágono.'),
        _('Esa proporción vale 1,618… y también es irracional. Aparece de verdad en la geometría: en un pentágono regular, la diagonal dividida por el lado da exactamente φ.')
      ],
      nota: _('<b>Ojo con el nombre:</b> Euclides no la llamó «áurea», sino «extrema y media razón». El uso más antiguo que se conoce de «sección áurea» es de un manual alemán de 1717, que además se la atribuyó a los antiguos. El nombre se hizo popular en el siglo XIX, y con él crecieron muchos mitos.'),
      idea: _('Una proporción puede ser hermosa y exacta sin ser mágica.'),
      sab: [
        ['doc', _('Por mucho tiempo se creyó que el nombre aparecía en 1835. En 2019 se publicaron dos hallazgos anteriores: uno de 1789 y otro de 1717. Podría aparecer uno más antiguo.'), 'becker'],
        ['doc', _('No hay evidencia de que el Partenón se diseñara con φ.'), 'markowsky']
      ]
    },
    {
      id: 'cero', corto: _('El cero'), epoca: _('Babilonia · China · Mesoamérica · India'),
      titulo: _('El cero son tres inventos en uno'),
      texto: [
        _('Uno es <b>notar</b> que un lugar está vacío. Otro, tener un <b>signo</b> para decirlo. Y otro, tratarlo como un <b>número</b> con el que se puede operar. No los hizo la misma gente ni al mismo tiempo.'),
        _('Los babilonios primero dejaron un espacio y siglos después pusieron un signo. En China, el tablero de cálculo dejaba la casilla vacía. En Mesoamérica crearon un cero propio para su calendario: el más antiguo que se conserva escrito está en una ciudad maya, Uaxactún, y es del año 357.'),
        _('En la India dieron el tercer paso. En 628, Brahmagupta escribió reglas para sumar, restar y multiplicar con cero. Al-Juarismi explicó esas cifras en Bagdad, y Fibonacci las difundió en Europa desde 1202.')
      ],
      nota: _('<b>Un detalle humano:</b> Brahmagupta escribió que cero dividido por cero es cero. Hoy sabemos que esa división no está definida. Los grandes pasos también traen errores.'),
      debate: _('<b>Un debate abierto:</b> ¿tenían cero los incas? En los quipus, la lectura habitual lo ve en una posición sin nudos. En 2025, Cinzia Florio y Karenleigh Overmann propusieron otra lectura: los nudos se sumaban, sin depender de la posición, y entonces no hacía falta un cero. Todavía se discute.'),
      idea: _('Con el cero, el lugar que ocupa cada cifra se puede leer sin dudas, y calcular por escrito se vuelve mucho más fácil.'),
      sab: [
        ['doc', _('El signo babilónico para el lugar vacío, las reglas de Brahmagupta (628) y su error con cero dividido por cero.'), 'cero'],
        ['doc', _('La casilla vacía en los tableros de cálculo chinos.'), 'china'],
        ['dis', _('Si el cero mesoamericano fue una idea solo maya. El calendario que lo usaba aparece antes, desde el 36 a. C., en pueblos vecinos.'), 'cuenta'],
        ['dis', _('Si los quipus eran posicionales y tenían un cero.'), 'florio']
      ]
    },
    {
      id: 'puente', corto: _('El puente'), epoca: _('1585 · Leiden   ·   1637 · Leiden   ·   1666 · Inglaterra   ·   1675 · París'),
      titulo: _('Del número al cambio'),
      texto: [
        _('Stevin difundió en Europa los decimales, que ya se usaban en otras tradiciones, y así √2 y φ se pudieron aproximar tanto como hiciera falta. Descartes, y también Fermat, unieron el álgebra con las curvas: una forma se pudo describir con una ecuación.'),
        _('Quedaba una pregunta: ¿se puede calcular algo que está <b>cambiando</b>? Newton la resolvió hacia 1666, pero tardó décadas en publicarlo. Leibniz llegó por su cuenta hacia 1675 y lo publicó primero, en 1684. Los números que sirven para contar ovejas quietas sirvieron también para seguir a la Luna.')
      ],
      nota: _('<b>No hay una sola historia:</b> este es un camino entre varios. Mesopotamia, Egipto, China, la India, el mundo árabe y Mesoamérica inventaron sus propias maneras de representar cantidades, y algunas se encontraron. El cálculo tampoco es la meta de todas: es el lugar al que llega la ruta de Principia.'),
      idea: _('Contar, significar, calcular: tres maneras de usar la misma palabra.'),
      sab: [
        ['doc', _('Stevin publicó su librito sobre los decimales en 1585. No los inventó: los hizo fáciles de usar.'), 'stevin'],
        ['doc', _('En 1637, Descartes describió curvas con ecuaciones, pero con ejes inclinados: no es todavía el plano de coordenadas que usamos hoy.'), 'descartes'],
        ['doc', _('Newton escribió sobre el cálculo en 1666. Leibniz ya tenía su notación en 1675 y publicó en 1684.'), 'calculo']
      ]
    }
  ];

  /* o: [nivel de la atribución a los pitagóricos, quién lo dice y de qué época, referencias…] */
  var ALEJ = _('Alejandro de Afrodisias, hacia el año 200, a partir de un libro perdido de Aristóteles'), TEOL = _('La Teología de la aritmética, de época romana');
  var NUMEROS = [
    { f: [1], q: _('La unidad'), s: _('No lo contaban como un número más: era el origen de todos los demás.'), o: ['doc', _('Aristóteles, siglo IV a. C.'), 'metafisica'], m: _('Es el único número natural que divide a todos los demás. Y no es primo: un primo tiene exactamente dos divisores, y el 1 tiene uno solo.') },
    { f: [2], q: _('La opinión'), s: _('Donde hay dos, ya puede haber desacuerdo. Era además el primer par, y lo par se asociaba a lo ilimitado.'), o: ['dis', ALEJ, 'alejandro', 'zhmud'], m: _('Es el único número par que es primo. Todos los demás pares se dividen por él.') },
    { f: [1, 2], q: _('El todo'), s: _('Lo completo tiene tres partes: principio, medio y fin.'), o: ['doc', _('Aristóteles, siglo IV a. C.'), 'cielo'], m: _('El triángulo es la única figura de lados rectos que no se deforma si sus uniones giran. Por eso está en puentes, grúas y techos.') },
    { f: [2, 2], q: _('La justicia'), s: _('Es dos veces dos: lo igual devuelto por lo igual.'), o: ['doc', _('Aristóteles dice que la justicia era un número; que fuera el 4 lo precisa Alejandro de Afrodisias, hacia el año 200'), 'metafisica', 'alejandro'], m: _('Es un cuadrado: 2 × 2. Y bastan cuatro colores para pintar cualquier mapa plano sin que dos países vecinos se repitan.') },
    { f: [2, 1, 2], q: _('El matrimonio'), s: _('Une el primer par (2) con el primer impar (3). Al par lo llamaban femenino y al impar, masculino.'), o: ['dis', ALEJ, 'alejandro', 'zhmud'], m: _('Hay exactamente cinco sólidos regulares, como el cubo. Y el pentágono esconde el número áureo.') },
    { f: [1, 2, 3], q: _('Lo perfecto'), s: _('Lo admiraban porque se arma con sus propias partes.'), o: ['tar', TEOL, 'teologia'], m: _('Sus divisores menores que él suman justo 6: 1 + 2 + 3. A eso se le llama número perfecto. El siguiente es 28.') },
    { f: [2, 3, 2], q: _('El momento oportuno'), s: _('También lo comparaban con Atenea, la diosa sin madre: dentro de los diez primeros, ninguno lo produce y él no produce a ninguno.'), o: ['dis', ALEJ, 'alejandro', 'zhmud'], m: _('Es verdad: entre el 2 y el 10, es el único que no resulta de multiplicar otros dos ni sirve para obtener otro.') },
    { f: [4, 4], q: _('La armonía'), s: _('Es el primer cubo, igual por todos sus lados.'), o: ['tar', TEOL, 'teologia'], m: _('Es 2 × 2 × 2. Con ocho ceros o unos se forma un byte, la unidad con que se mide lo que guarda tu teléfono.') },
    { f: [3, 3, 3], q: _('También la justicia'), s: _('Algunos preferían el 9 al 4: es el primer impar multiplicado por sí mismo.'), o: ['dis', ALEJ, 'alejandro', 'zhmud'], m: _('Multiplica por 9 cualquier entero positivo y suma sus cifras hasta que quede una sola: siempre da 9.') },
    { f: [1, 2, 3, 4], q: _('La perfección'), s: _('Reunía 1, 2, 3 y 4 en un triángulo, la tetractis. Aristóteles cuenta que hasta supusieron un astro invisible, la «antitierra», para que los cuerpos del cielo fueran diez.'), o: ['doc', _('Aristóteles, siglo IV a. C.'), 'metafisica'], m: _('Contamos de diez en diez, muy probablemente, porque tenemos diez dedos. No es obligatorio: los mayas agrupaban de veinte en veinte.') }
  ];

  var MITOS = [
    { q: _('El Partenón se diseñó con el número áureo.'), r: false, e: _('No hay evidencia. La idea circula desde el siglo XIX, y las medidas calzan o no según dónde se elija poner la regla.') },
    { q: _('La concha del nautilus sigue la espiral áurea.'), r: false, e: _('Es una espiral de la misma familia, porque crece sin cambiar de forma, pero se abre a otro ritmo.') },
    { q: _('En un pentágono regular, diagonal dividida por lado es φ.'), r: true, e: _('Es exacto y se puede demostrar. Euclides lo usó para construirlo.') },
    { q: _('Los girasoles tienen relación con φ.'), r: true, e: _('Sus espirales suelen contarse en números de Fibonacci (34, 55, 89…), y al dividir uno por el anterior te acercas a φ. Ordenar así las semillas aprovecha mejor el espacio.') },
    { q: _('Un rostro es bello si cumple la proporción áurea.'), r: false, e: _('No hay una ley así. Con suficientes medidas posibles en un rostro, siempre aparece alguna cercana a 1,6.') }
  ];

  var LINEA = [
    [_('Muescas en huesos'), _('hace unos 43.000 años')], [_('Fichas de arcilla'), _('c. 7500 a. C.')], [_('Los pitagóricos y la música'), _('siglos VI a IV a. C.')],
    [_('Brahmagupta da reglas al cero'), '628'], [_('Fibonacci lleva las cifras a Europa'), '1202'], [_('Newton y Leibniz: el cálculo'), _('1666 y 1675; publicado desde 1684')]
  ];

  /* ---------------- piezas comunes ---------------- */
  function div(cls, html) { var d = document.createElement('div'); d.className = cls; d.innerHTML = html || ''; return d; }
  function al(el, fn) { if (el) el.addEventListener('click', fn); return el; }
  function puntos(filas) {
    return '<span class="pm-hn-fig" aria-hidden="true">' + filas.map(function (n) { return '<span>' + new Array(n + 1).join('<i></i>') + '</span>'; }).join('') + '</span>';
  }
  var OVEJA = '<svg viewBox="0 0 48 36" width="48" height="36" aria-hidden="true"><path d="M15 25v8M20 26v7M30 26v7M35 25v8" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M12 24a7 7 0 0 1-2-13 8 8 0 0 1 12-5 8 8 0 0 1 12 1 7 7 0 0 1 4 12 6 6 0 0 1-6 6z" fill="var(--ld-bg)" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><ellipse cx="40" cy="14" rx="5" ry="6.5" fill="currentColor"/></svg>';

  var refrescar = null; /* repinta los pasos al completar una actividad */
  function hecha(id) {
    var h = H();
    if (h.hechas[id]) return;
    h.hechas[id] = true;
    if (id === 'crisis') S.dict['\\sqrt{2}'] = PALABRAS.raiz;
    if (id === 'aureo') S.dict['\\varphi'] = PALABRAS.fi;
    if (id === 'cero') S.dict['0'] = PALABRAS.cero;
    K.guardar();
    K.evidencia('historia', { etapa: id });
    informar();
    premiar();
    if (refrescar) refrescar();
    K.actualizarLateral();
  }
  /* otorgar no repite una insignia ya ganada: se puede pedir cada vez que se abre la sección */
  /* Rey Filósofo lo anota como signo de curiosidad, nunca de dominio. Cada etapa se informa una vez;
     las que se completaron antes de existir este registro se informan al volver. */
  function informar() {
    var h = H(); h.enviadas = h.enviadas || {};
    ETAPAS.forEach(function (e) {
      if (!h.hechas[e.id] || h.enviadas[e.id]) return;
      h.enviadas[e.id] = true;
      K.enviar({ tipo: 'historia', etapa: e.id });
    });
  }
  function premiar() { if (completas() === ETAPAS.length && window.LDInsignias) window.LDInsignias.otorgar('principia-historia-numeros'); }
  var PALABRAS = {
    raiz: _('«raíz de dos»: el número que multiplicado por sí mismo da 2; mide la diagonal de un cuadrado de lado 1'),
    fi: _('«fi», el número áureo: 1,618…; el total es a la parte mayor como la mayor a la menor'),
    cero: _('«cero»: un número, y también la señal de que en ese lugar no hay nada')
  };
  function completas() { var h = H().hechas; return ETAPAS.filter(function (e) { return h[e.id]; }).length; }

  /* ---------------- actividades ---------------- */
  var ACT = {};

  /* 1 · Una piedra por oveja: contar por correspondencia, sin números. */
  ACT.contar = function (host) {
    var N = 7, falta = Math.floor(Math.random() * 3), saco = 0, quedan;
    host.innerHTML = '<h3>' + tx('Cuida el rebaño sin contar') + '</h3><p data-inst></p><div class="pm-hn-campo" data-campo></div>' +
      '<p class="pm-hn-rot">' + tx('Tu saco de piedras') + '</p><div class="pm-hn-saco" data-saco></div><div data-pie aria-live="polite"></div>';
    var campo = host.querySelector('[data-campo]'), pie = host.querySelector('[data-pie]'), inst = host.querySelector('[data-inst]');
    function pintarSaco() { host.querySelector('[data-saco]').innerHTML = new Array(saco + 1).join('<i></i>') || '<span>' + tx('vacío') + '</span>'; }
    function rebano(n, dir, alFinal) {
      campo.innerHTML = ''; quedan = n;
      for (var i = 0; i < n; i++) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'pm-hn-oveja'; b.innerHTML = OVEJA; b.setAttribute('aria-label', tx('Oveja'));
        b.addEventListener('click', function () {
          if (this.disabled) return;
          this.disabled = true; this.classList.add('ida'); saco += dir; pintarSaco();
          if (--quedan === 0) alFinal(); else { var s = campo.querySelector('button:not(:disabled)'); if (s) s.focus({ preventScroll: true }); }
        });
        campo.appendChild(b);
      }
    }
    pintarSaco();
    inst.textContent = tx('Es de mañana y las ovejas salen a pastar. Toca cada una cuando pase: guardarás una piedra en el saco.');
    rebano(N, 1, function () {
      pie.innerHTML = '<button type="button" class="pm-btn">' + tx('Cae la tarde: que vuelvan') + '</button>';
      var b = pie.querySelector('button'); b.focus({ preventScroll: true });
      al(b, function () {
        pie.innerHTML = '';
        inst.textContent = tx('Ahora entran al corral. Toca cada oveja que vuelve: sacarás una piedra.');
        rebano(N - falta, -1, function () {
          var ops = [tx('Sí, están todas'), tx('Falta una'), tx('Faltan dos')];
          pie.innerHTML = '<p class="pm-predict-q">' + tx('Mira el saco. ¿Volvieron todas?') + '</p><div class="pm-opts">' + ops.map(function (o, i) { return '<button type="button" class="pm-opt" data-i="' + i + '">' + o + '</button>'; }).join('') + '</div>';
          pie.querySelectorAll('.pm-opt').forEach(function (o) {
            al(o, function () {
              var ok = +o.getAttribute('data-i') === falta;
              if (!ok) { o.classList.add('mal'); o.disabled = true; return; }
              pie.querySelectorAll('.pm-opt').forEach(function (x) { x.disabled = true; });
              o.classList.add('ok');
              pie.appendChild(div('pm-reveal', '<p>' + tx('Eso es. Lo supiste comparando piedras con ovejas, sin necesitar la palabra «siete». Así se puede contar antes de tener números.') + '</p>'));
              hecha('contar');
            });
          });
        });
      });
    });
  };

  /* 2 · La tetractis y las razones de la música. */
  var audio = null;
  function sonar(razon) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      audio = audio || new AC(); if (audio.state === 'suspended') audio.resume();
      var t0 = audio.currentTime + 0.03, base = 220;
      var notas = razon === 1 ? [[base, 0]] : [[base, 0], [base / razon, 0.55], [base, 1.1], [base / razon, 1.1]];
      notas.forEach(function (n) {
        var o = audio.createOscillator(), g = audio.createGain();
        o.type = 'triangle'; o.frequency.value = n[0]; o.connect(g); g.connect(audio.destination);
        g.gain.setValueAtTime(0.0001, t0 + n[1]); g.gain.exponentialRampToValueAtTime(0.2, t0 + n[1] + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1] + 1.3);
        o.start(t0 + n[1]); o.stop(t0 + n[1] + 1.4);
      });
    } catch (e) { /* sin sonido: las barras muestran la proporción */ }
  }
  ACT.significar = function (host) {
    var n = 0;
    host.innerHTML = '<h3>' + tx('Arma el triángulo del 10') + '</h3><p>' + tx('Los pitagóricos pensaban con piedras. Pon diez, fila por fila.') + '</p>' +
      '<div class="pm-hn-tetra" data-t aria-hidden="true">' + [1, 2, 3, 4].map(function (f) { return '<span>' + new Array(f + 1).join('<i></i>') + '</span>'; }).join('') + '</div>' +
      '<p class="pm-readout" data-r aria-live="polite"></p><div class="pm-row"><button type="button" class="pm-btn" data-p>' + tx('Poner una piedra') + '</button></div><div data-fin></div>' +
      '<h3 class="pm-hn-sub">' + tx('Escucha los mismos cuatro números') + '</h3><p>' + tx('Es la misma cuerda, cada vez más corta. Primero suenan por separado y después juntas.') + '</p><div class="pm-hn-cuerdas" data-c></div>';
    var huecos = host.querySelectorAll('[data-t] i'), r = host.querySelector('[data-r]');
    function leer() {
      var f = [], q = n; for (var i = 1; i <= 4 && q > 0; i++) { f.push(Math.min(i, q)); q -= i; }
      r.innerHTML = T(f.length ? (f.length > 1 ? f.join(' + ') + ' = ' + n : String(n)) : '0');
    }
    leer();
    var bp = al(host.querySelector('[data-p]'), function () {
      if (n >= 10) return;
      huecos[n].className = 'on'; n++; leer();
      if (n === 10) {
        bp.disabled = true;
        host.querySelector('[data-fin]').appendChild(div('pm-reveal', '<p>' + tx('Es la <b>tetractis</b>: un punto, dos para una línea, tres para una superficie, cuatro para un cuerpo. Con diez piedras cabía, para ellos, el mundo entero.') + '</p>'));
        hecha('significar');
      }
    });
    [[1, '1', _('La cuerda entera')], [1 / 2, '1 : 2', _('Octava: el mismo nombre de nota, más aguda')], [2 / 3, '2 : 3', _('Quinta: la base de muchas canciones')], [3 / 4, '3 : 4', _('Cuarta: así parten muchos himnos')]].forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'pm-hn-cuerda';
      b.innerHTML = '<b>' + c[1] + '</b><span>' + tx(c[2]) + '</span><i style="width:' + (c[0] * 100) + '%"></i>';
      al(b, function () { sonar(c[0]); b.classList.remove('vibra'); void b.offsetWidth; b.classList.add('vibra'); });
      host.querySelector('[data-c]').appendChild(b);
    });
  };

  function deslizador(host, etiqueta, min, max, paso, valor, fn) {
    var id = 'pmh' + Math.random().toString(36).slice(2, 8);
    var w = div('pm-slider', '<label for="' + id + '"><span>' + etiqueta + '</span><output></output></label><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + paso + '" value="' + valor + '">');
    host.appendChild(w);
    var i = w.querySelector('input'), o = w.querySelector('output');
    function upd() { o.textContent = fn(parseFloat(i.value)); }
    i.addEventListener('input', upd); upd();
  }

  /* 3 · Buscar √2 entre las fracciones. */
  ACT.crisis = function (host) {
    host.innerHTML = '<h3>' + tx('Caza la fracción de la diagonal') + '</h3><p>' + tx('Si una fracción p/q midiera la diagonal, p × p sería exactamente el doble de q × q. Mueve el control: te mostramos la mejor fracción para cada q.') + '</p>' +
      '<svg class="pm-hn-svg" viewBox="0 0 140 130" role="img" aria-label="' + esc(tx('Cuadrado de lado 1 con su diagonal')) + '"><rect x="20" y="10" width="100" height="100" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M20 110L120 10" stroke="var(--pm-big)" stroke-width="4"/><text x="66" y="126">1</text><text x="6" y="64">1</text><text x="74" y="78">√2</text></svg>' +
      '<div data-s></div><p class="pm-readout" data-r></p><p class="pm-hn-centro" data-d aria-live="polite"></p>' +
      '<p class="pm-predict-q">' + tx('¿Habrá una exacta más adelante, con números más grandes?') + '</p><div class="pm-opts"><button type="button" class="pm-opt" data-v="0">' + tx('Sí, hay que seguir buscando') + '</button><button type="button" class="pm-opt" data-v="1">' + tx('No, nunca habrá una') + '</button></div><div data-fin aria-live="polite"></div>';
    deslizador(host.querySelector('[data-s]'), tx('Partes en que divides el lado (q)'), 1, 100, 1, 5, function (q) {
      var p = Math.round(q * Math.SQRT2), dif = p * p - 2 * q * q;
      host.querySelector('[data-r]').innerHTML = T('\\frac{' + p + '}{' + q + '} \\quad ' + p + '^2 = ' + p * p + ' \\quad 2\\cdot ' + q + '^2 = ' + 2 * q * q);
      host.querySelector('[data-d]').textContent = dif > 0 ? tx('Se pasa por {0}', [dif]) : tx('Le falta {0}', [-dif]);
      return String(q);
    });
    host.querySelectorAll('.pm-opt').forEach(function (o) {
      al(o, function () {
        var ok = o.getAttribute('data-v') === '1';
        host.querySelectorAll('.pm-opt').forEach(function (x) { x.disabled = true; if (x.getAttribute('data-v') === '1') x.classList.add('ok'); });
        host.querySelector('[data-fin]').appendChild(div('pm-reveal', '<p><b>' + (ok ? tx('Así es.') : tx('Es lo que cualquiera intentaría, y por eso fue una crisis.')) + '</b></p><p>' +
          tx('Probar muchas fracciones te da una intuición, pero no demuestra nada: la exacta podría ser la siguiente. Esto sí lo demuestra.') + '</p><p>' +
          tx('Supón que p/q ya está simplificada y que p × p es el doble de q × q. Entonces p es par. Pero si p es par, q también tiene que serlo, y la fracción todavía se podía simplificar. Es una contradicción: esa fracción no existe.') + '</p>'));
        hecha('crisis');
      });
    });
  };

  /* 4 · Encontrar el corte áureo y separar mito de realidad. */
  function pentagono() {
    var p = [], i; for (i = 0; i < 5; i++) { var a = -Math.PI / 2 + i * 2 * Math.PI / 5; p.push([(80 + 62 * Math.cos(a)).toFixed(1), (74 + 62 * Math.sin(a)).toFixed(1)]); }
    return '<svg class="pm-hn-svg" viewBox="0 0 160 142" role="img" aria-label="' + esc(tx('Pentágono regular con una diagonal y un lado destacados')) + '"><polygon points="' + p.join(' ') + '" fill="none" stroke="currentColor" stroke-width="2"/>' +
      '<polygon points="' + [p[0], p[2], p[4], p[1], p[3]].join(' ') + '" fill="none" stroke="currentColor" stroke-width="1" opacity=".45"/><path d="M' + p[4] + 'L' + p[1] + '" stroke="var(--pm-big)" stroke-width="4"/><path d="M' + p[3] + 'L' + p[2] + '" stroke="var(--pm-var)" stroke-width="4"/></svg>';
  }
  ACT.aureo = function (host) {
    host.innerHTML = '<h3>' + tx('Encuentra el corte') + '</h3><p>' + tx('Mueve el corte hasta que las dos divisiones den lo mismo.') + '</p>' +
      '<div class="pm-hn-seg" aria-hidden="true"><i data-a></i><i data-b></i></div><div data-s></div>' +
      '<div class="pm-hn-dos"><div><b data-x></b><span>' + tx('total ÷ mayor') + '</span></div><div><b data-y></b><span>' + tx('mayor ÷ menor') + '</span></div></div><div data-fin aria-live="polite"></div>' +
      '<h3 class="pm-hn-sub">' + tx('Dónde aparece de verdad') + '</h3><div class="pm-hn-pent">' + pentagono() + '<p>' + tx('Divide la diagonal por el lado: da φ, en cualquier pentágono regular, del tamaño que sea.') + '</p></div>' +
      '<h3 class="pm-hn-sub">' + tx('¿Mito o realidad?') + '</h3><ol class="pm-hn-mitos" data-m></ol>';
    var fin = false;
    deslizador(host.querySelector('[data-s]'), tx('Tamaño de la parte mayor'), 0.5, 0.9, 0.002, 0.8, function (c) {
      var x = 1 / c, y = c / (1 - c);
      host.querySelector('[data-a]').style.width = c * 100 + '%'; host.querySelector('[data-b]').style.width = (1 - c) * 100 + '%';
      host.querySelector('[data-x]').textContent = K.fmt(x, 2); host.querySelector('[data-y]').textContent = K.fmt(y, 2);
      var ok = Math.abs(x - y) < 0.02;
      host.querySelector('.pm-hn-dos').classList.toggle('ok', ok);
      if (ok && !fin) {
        fin = true;
        host.querySelector('[data-fin]').appendChild(div('pm-reveal', '<p>' + tx('Lo encontraste: {0}. Es el único punto donde ocurre.', [T('\\varphi = \\frac{1+\\sqrt{5}}{2} = 1{,}618\\ldots')]) + '</p>'));
        hecha('aureo');
      }
      return K.fmt(c * 100, 1) + ' %';
    });
    MITOS.forEach(function (m) {
      var li = document.createElement('li');
      li.innerHTML = '<p>' + tx(m.q) + '</p><div class="pm-row"><button type="button" class="pm-opt" data-v="0">' + tx('Mito') + '</button><button type="button" class="pm-opt" data-v="1">' + tx('Realidad') + '</button></div><div aria-live="polite"></div>';
      li.querySelectorAll('.pm-opt').forEach(function (b) {
        al(b, function () {
          var ok = (b.getAttribute('data-v') === '1') === m.r;
          li.querySelectorAll('.pm-opt').forEach(function (x) { x.disabled = true; if ((x.getAttribute('data-v') === '1') === m.r) x.classList.add('ok'); });
          li.lastChild.innerHTML = '<p class="pm-hn-exp"><b>' + (ok ? tx('Sí.') : tx('No tan rápido.')) + '</b> ' + tx(m.e) + '</p>';
        });
      });
      host.querySelector('[data-m]').appendChild(li);
    });
  };

  /* 5 · Valor de posición: qué pasa si se quita el cero. */
  ACT.cero = function (host) {
    var v = [0, 0, 0], sin = false, listo = false, nom = [tx('Centenas'), tx('Decenas'), tx('Unidades')];
    host.innerHTML = '<h3>' + tx('Quítale el cero a un número') + '</h3><p>' + tx('Forma el <b>206</b> con las tres columnas. Después, quita el cero.') + '</p>' +
      '<div class="pm-hn-abaco">' + nom.map(function (n, i) {
        return '<div><span>' + n + '</span><button type="button" class="pm-tool" data-i="' + i + '" data-d="1" aria-label="' + esc(tx('Sumar una ficha en {0}', [n])) + '">+</button><div class="pm-hn-col" data-col="' + i + '"></div><button type="button" class="pm-tool" data-i="' + i + '" data-d="-1" aria-label="' + esc(tx('Quitar una ficha en {0}', [n])) + '">−</button></div>';
      }).join('') + '</div><p class="pm-big-num pm-hn-num" data-n aria-live="polite"></p><div class="pm-row"><button type="button" class="pm-btn sec" data-z aria-pressed="false">' + tx('Quitar el cero') + '</button></div><div data-fin aria-live="polite"></div>';
    function pintar() {
      v.forEach(function (n, i) { host.querySelector('[data-col="' + i + '"]').innerHTML = new Array(n + 1).join('<i></i>'); });
      var s = v.join('');
      host.querySelector('[data-n]').textContent = sin ? (s.replace(/0/g, '') || '·') : (s.replace(/^0+(?=\d)/, ''));
      var z = host.querySelector('[data-z]'); z.setAttribute('aria-pressed', String(sin)); z.textContent = sin ? tx('Devolver el cero') : tx('Quitar el cero');
      if (sin && s === '206' && !listo) {
        listo = true;
        host.querySelector('[data-fin]').appendChild(div('pm-reveal', '<p>' + tx('Las fichas siguen en su lugar, pero lo escrito ahora dice 26. Sin un signo para «aquí no hay nada», el que lee no puede saber si eran 26, 206 o 260. Ese signo es el cero.') + '</p>'));
        hecha('cero');
      }
    }
    host.querySelectorAll('[data-d]').forEach(function (b) { al(b, function () { var i = +b.getAttribute('data-i'); v[i] = Math.max(0, Math.min(9, v[i] + +b.getAttribute('data-d'))); pintar(); }); });
    al(host.querySelector('[data-z]'), function () { sin = !sin; pintar(); });
    pintar();
  };

  /* 6 · Ordenar la historia completa. */
  ACT.puente = function (host) {
    var sig = 0;
    host.innerHTML = '<h3>' + tx('Ordena la historia') + '</h3><p>' + tx('Toca los momentos desde el más antiguo hasta el más reciente.') + '</p><ol class="pm-hn-linea" data-l></ol><div class="pm-opts" data-o></div><p class="pm-muted" data-a aria-live="polite"></p><div data-fin></div>';
    var o = host.querySelector('[data-o]'), a = host.querySelector('[data-a]');
    K.shuffle([0, 1, 2, 3, 4, 5]).forEach(function (i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'pm-opt'; b.textContent = tx(LINEA[i][0]);
      al(b, function () {
        if (i !== sig) { b.classList.add('mal'); setTimeout(function () { b.classList.remove('mal'); }, 700); a.textContent = tx('Todavía no: hay algo más antiguo.'); return; }
        a.textContent = ''; sig++; b.remove();
        host.querySelector('[data-l]').insertAdjacentHTML('beforeend', '<li><b>' + tx(LINEA[i][0]) + '</b><span>' + tx(LINEA[i][1]) + '</span></li>');
        if (sig === LINEA.length) {
          host.querySelector('[data-fin]').appendChild(div('pm-reveal', '<p>' + tx('Ese es el camino: contar, significar y calcular. Lo que sigue es aprender a hablar ese idioma.') + '</p>'));
          hecha('puente');
        } else { var s = o.querySelector('button'); if (s) s.focus({ preventScroll: true }); }
      });
      o.appendChild(b);
    });
  };

  /* ---------------- respaldo de lo que se afirma ---------------- */
  function nivel(n) { return '<b class="pm-hn-niv n-' + n + '">' + tx(NIVEL[n]) + '</b>'; }
  function cita(k) { var r = REF[k]; return r[1] ? '<a href="' + r[1] + '" target="_blank" rel="noopener noreferrer">' + esc(r[0]) + '</a>' : esc(r[0]); }
  function citas(ks) { return '<small>' + ks.map(cita).join('<br>') + '</small>'; }
  function comoLoSabemos(e) {
    return '<details class="pm-hn-sab"><summary>' + tx('¿Cómo lo sabemos?') + '</summary><ul>' +
      e.sab.map(function (x) { return '<li>' + nivel(x[0]) + ' ' + tx(x[1]) + citas(x.slice(2)) + '</li>'; }).join('') + '</ul></details>';
  }

  /* ---------------- vistas ---------------- */
  function cabecera(c, donde) {
    var d = div('pm-hn', '<div class="pm-row pm-hn-top"><button type="button" class="pm-btn sec" data-ruta>' + tx('← Ruta') + '</button></div><h1>' + tx('Historia de los números') + '</h1>' +
      '<p>' + tx('Cómo una marca para no perder una oveja llegó a ser una idea, y cómo esa idea volvió convertida en la herramienta con que hoy calculamos casi todo.') + '</p>' +
      '<div class="pm-hn-vistas" role="group" aria-label="' + esc(tx('Partes de esta sección')) + '"><button type="button" data-v="linea" aria-pressed="' + (donde === 'linea') + '">' + tx('Las seis etapas') + '</button><button type="button" data-v="numeros" aria-pressed="' + (donde === 'numeros') + '">' + tx('Conoce cada número') + '</button></div>');
    c.appendChild(d);
    al(d.querySelector('[data-ruta]'), function () { K.irA(K.portada); });
    d.querySelectorAll('[data-v]').forEach(function (b) { al(b, function () { if (b.getAttribute('aria-pressed') !== 'true') K.irA(b.getAttribute('data-v') === 'linea' ? abrir : numeros); }); });
  }
  function pieFuentes(c) {
    var d = document.createElement('details');
    d.className = 'pm-card pm-hn-fuentes';
    d.innerHTML = '<summary>' + tx('Bibliografía completa') + '</summary><ul>' + Object.keys(REF).map(function (k) { return '<li>' + cita(k) + '</li>'; }).join('') + '</ul>';
    c.appendChild(d);
  }

  function abrir(c) {
    cabecera(c, 'linea');
    var h = H(), pasos = document.createElement('ol'), caja = div('pm-hn-caja');
    pasos.className = 'pm-hn-pasos';
    c.appendChild(pasos); c.appendChild(caja); pieFuentes(c);
    function pintarPasos() {
      pasos.innerHTML = ETAPAS.map(function (e, i) {
        return '<li><button type="button" data-p="' + i + '"' + (i === h.paso ? ' aria-current="step"' : '') + ' class="' + (h.hechas[e.id] ? 'hecha' : '') + '"><b>' + (h.hechas[e.id] ? '✓' : i + 1) + '</b><span>' + tx(e.corto) + '</span>' + (h.hechas[e.id] ? '<span class="pm-hn-oculto">' + tx('Completada') + '</span>' : '') + '</button></li>';
      }).join('');
      pasos.querySelectorAll('button').forEach(function (b) { al(b, function () { ir(+b.getAttribute('data-p')); }); });
    }
    refrescar = function () { if (document.body.contains(pasos)) { pintarPasos(); final(); } };
    function final() {
      var f = caja.querySelector('[data-final]'); if (!f) return;
      var n = completas();
      f.innerHTML = n === ETAPAS.length
        ? '<div class="pm-sello">' + tx('Insignia «Del hueso al cálculo»') + '</div><p>' + tx('Recorriste las seis etapas. Ahora te toca hablar el idioma.') + '</p>'
        : '<p class="pm-muted">' + tx('Llevas {0} de 6 actividades. Al completarlas todas ganas la insignia «Del hueso al cálculo».', [n]) + '</p>';
    }
    function ir(i) {
      var atras = i < h.paso; h.paso = i; K.guardar();
      pintarPasos(); etapa(atras ? 'atras' : 'adelante');
      var t = caja.querySelector('h2'); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
      var y = pasos.getBoundingClientRect().top + window.pageYOffset - 130;
      try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
    }
    function etapa(dir) {
      var i = Math.max(0, Math.min(ETAPAS.length - 1, h.paso | 0)), e = ETAPAS[i], ult = i === ETAPAS.length - 1;
      h.paso = i;
      caja.innerHTML = '';
      var art = div('pm-hn-etapa' + (dir ? ' ' + dir : ''), '<p class="pm-hist-epoca">' + tx(e.epoca) + '</p><h2>' + tx(e.titulo) + '</h2>' + e.texto.map(function (p) { return '<p>' + tx(p) + '</p>'; }).join('') +
        '<p class="pm-hn-nota">' + tx(e.nota) + '</p>' + (e.debate ? '<p class="pm-hn-nota">' + tx(e.debate) + '</p>' : '') + comoLoSabemos(e) + '<section class="pm-hn-act"></section><p class="pm-hn-idea">' + tx(e.idea) + '</p>' + (ult ? '<div data-final></div>' : '') +
        '<div class="pm-row pm-hn-nav">' + (i ? '<button type="button" class="pm-btn sec" data-ant>' + tx('← Anterior') + '</button>' : '') +
        (ult ? '<button type="button" class="pm-btn" data-cap>' + tx('Ir al capítulo 1') + '</button><button type="button" class="pm-btn sec" data-num>' + tx('Conoce cada número') + '</button>'
          : '<button type="button" class="pm-btn" data-sig>' + tx('Siguiente: {0} →', [tx(ETAPAS[i + 1].corto)]) + '</button>') + '</div>');
      caja.appendChild(art);
      ACT[e.id](art.querySelector('.pm-hn-act'));
      al(art.querySelector('[data-ant]'), function () { ir(i - 1); });
      al(art.querySelector('[data-sig]'), function () { ir(i + 1); });
      al(art.querySelector('[data-cap]'), function () { K.irA(function (x) { K.capitulo(x, K.CAPS[0], 'historia'); }); });
      al(art.querySelector('[data-num]'), function () { K.irA(numeros); });
      final();
    }
    etapa(); pintarPasos(); premiar();
  }

  function numeros(c) {
    cabecera(c, 'numeros');
    var act = H().numero || 1, g = div('pm-hn-diez'), p = div('pm-hn-ficha');
    g.setAttribute('role', 'group'); g.setAttribute('aria-label', tx('Elige un número')); p.setAttribute('aria-live', 'polite');
    c.appendChild(div('', '<p>' + tx('Para los pitagóricos cada número tenía carácter. Elige uno: a un lado, lo que veían en él; al otro, lo que sabemos hoy.') + '</p>'));
    c.appendChild(g); c.appendChild(p);
    NUMEROS.forEach(function (n, i) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = i + 1;
      al(b, function () { act = i + 1; H().numero = act; K.guardar(); ver(); }); g.appendChild(b);
    });
    function ver() {
      var n = NUMEROS[act - 1];
      g.querySelectorAll('button').forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === act - 1)); });
      p.innerHTML = '<div class="pm-hn-cab"><span class="pm-big-num">' + act + '</span>' + puntos(n.f) + '</div><h2>' + tx(n.q) + '</h2>' +
        '<div class="pm-hn-par"><section><h3>' + tx('Lo que significaba') + '</h3><p>' + tx(n.s) + '</p><div class="pm-hn-de">' + nivel(n.o[0]) + ' ' + tx(n.o[1]) + citas(n.o.slice(2)) + '</div></section><section><h3>' + tx('Lo que sabemos hoy') + '</h3><p>' + tx(n.m) + '</p></section></div>';
    }
    ver();
    c.appendChild(div('pm-hn-nota', tx('<b>Significado no es lo mismo que propiedad.</b> Que el 4 sea «la justicia» fue una manera de pensar el mundo. Que 4 sea 2 × 2 es cierto aquí, en Grecia y en cualquier parte.')));
    c.appendChild(div('', '<details class="pm-hn-sab"><summary>' + tx('¿Qué tan seguro es cada significado?') + '</summary><ul><li>' + nivel('doc') + ' ' + tx('Lo cuenta Aristóteles, que escribió en la misma época que los últimos pitagóricos antiguos.') + '</li><li>' +
      nivel('dis') + ' ' + tx('Lo cuenta un autor muy posterior que dice seguir a Aristóteles. Algunos historiadores, como Leonid Zhmud, creen que buena parte de este simbolismo nació en la escuela de Platón.') + '</li><li>' +
      nivel('tar') + ' ' + tx('Solo aparece en textos escritos siglos después. No sabemos si los primeros pitagóricos lo pensaban.') + '</li></ul></details>'));
    pieFuentes(c);
  }

  window.PrincipiaHistoria = { abrir: abrir, numeros: numeros, informar: informar, completas: completas, total: ETAPAS.length, _etapas: ETAPAS, _numeros: NUMEROS, _mitos: MITOS, _ref: REF, _nivel: NIVEL };
})();

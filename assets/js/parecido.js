/* ¿En qué se parece? — comparar con la mirada de Gregory Bateson.
   Mismo patrón que Logos: vistas en el sidebar + recorrido en tarjetas
   (clases .lr de logos-recorrido.css) + conversación con la IA. */
(function () {
  'use strict';

  /* ---------- utilidades ---------- */
  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function reduced() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function rv(html, i) { return '<div class="lr-rv" style="--i:' + i + '">' + html + '</div>'; }
  function token() { try { return window.LDIdentityProvider && LDIdentityProvider.getToken ? LDIdentityProvider.getToken() : null; } catch (e) { return null; } }
  function sesionId() { try { return window.LDIdentityProvider && typeof LDIdentityProvider.getSessionId === 'function' ? LDIdentityProvider.getSessionId() : null; } catch (e) { return null; } }
  function api(ruta, cuerpo, senal) {
    var h = { 'Content-Type': 'application/json' }, t = token(); if (t) h.Authorization = 'Bearer ' + t;
    var sid = sesionId(); if (sid && cuerpo && !cuerpo.sessionId) cuerpo.sessionId = sid;
    return fetch('/api/parecido' + ruta, { method: 'POST', headers: h, body: JSON.stringify(cuerpo), signal: senal })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || ('El servidor respondió ' + r.status)); e.datos = j; throw e; } return j; }); });
  }
  function pedirSesion() {
    var b = document.querySelector('#ld-header-auth button, #ld-header-auth a');
    if (b) b.click(); else alert('Inicia sesión desde el botón de arriba a la derecha.');
  }

  function tituloPar(a, b) {
    var bb = String(b || '').replace(/^(El|La|Los|Las|Un|Una|Unos|Unas) /, function (m) { return m.toLowerCase(); });
    return esc(a) + ' <span class="pq-y">y</span> ' + esc(bb);
  }
  function md(t) { return esc(t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>').replace(/\n/g, '<br>'); }
  function dudar(tema, i) { return rv('<button type="button" class="pq-dudar" data-act="dudar" data-tema="' + esc(tema) + '">¿Algo no se entiende? Pregúntale al chat →</button>', i); }
  var RF_URL = '/pages/rey-filosofo.html';
  var EST = {
    DATO: { cls: 'exp', txt: 'Dato verificable' },
    INTERPRETACION: { cls: 'inf', txt: 'Interpretación' },
    METAFORA: { cls: 'met', txt: 'Metáfora' }
  };
  function chip(s) { var e = EST[s] || EST.INTERPRETACION; return '<span class="lr-b ' + e.cls + '">' + e.txt + '</span>'; }
  var NIVELES = [
    { n: 1, nombre: 'Superficie', que: 'Se parecen en cómo se ven o de qué están hechas.' },
    { n: 2, nombre: 'Estructura', que: 'Comparten la misma forma de relacionar sus partes.' },
    { n: 3, nombre: 'La pauta que conecta', que: 'Son variaciones de un mismo principio más general.' }
  ];
  var RUTA = ['Tu intuición', 'Cada una en su contexto', 'Diferencias', 'Tres niveles', 'La pauta', 'La metáfora', 'Visión doble', 'Tu turno'];

  var EJEMPLOS = [
    { a: 'Un cangrejo', b: 'Una langosta' },
    { a: 'Una mano', b: 'Una hoja de árbol' },
    { a: 'Un mapa', b: 'Una partitura' },
    { a: 'Un río', b: 'Una conversación' },
    { a: 'El espíritu en Hegel', b: 'El Dios de Spinoza' },
    { a: 'Una colmena', b: 'Una ciudad' }
  ];

  var DATOS_CURIOSOS = [
    '¿Sabías que…? Para Bateson, la información es «una diferencia que hace una diferencia».',
    '¿Sabías que…? Bateson pedía a sus estudiantes comparar un cangrejo con una langosta para descubrir «la pauta que conecta».',
    '¿Sabías que…? Con un solo ojo vemos plano; con dos, aparece la profundidad. Bateson llamó a eso «doble descripción».',
    '¿Sabías que…? «El mapa no es el territorio»: toda descripción deja algo fuera.',
    '¿Sabías que…? Bateson decía que la trompa del elefante es su nariz por su lugar entre los ojos, no por su material.',
    '¿Sabías que…? «Los hombres mueren; la hierba muere; los hombres son hierba»: así razona la metáfora, según Bateson.'
  ];


  /* ---------- ejemplo principal: el espíritu en Hegel y el Dios de Spinoza ---------- */
  var EJEMPLO_HEGEL = {
    version: 'ejemplo',
    entrada: { a: 'El espíritu en Hegel', b: 'El Dios de Spinoza', intuicion: 'Los dos hablan de algo divino que está en todas las cosas, no fuera del mundo.' },
    a: { tipo: 'idea', en_relacion: 'Para Hegel, lo absoluto es espíritu: una realidad que se desarrolla en la historia, sale de sí en la naturaleza y en la cultura (el arte, la religión, el Estado, la filosofía) y vuelve a sí al reconocerse en todo eso.' },
    b: { tipo: 'idea', en_relacion: 'Para Spinoza, Dios es la única sustancia: infinita, causa de sí misma e idéntica a la naturaleza («Dios o la Naturaleza»). Todo lo que existe es una manera de ser de Dios y se sigue de su naturaleza con necesidad.' },
    tipos_logicos: { mismo_nivel: true, advertencia: null },
    diferencias: [
      { texto: 'Hegel escribió que lo verdadero debe pensarse «no solo como sustancia, sino también como sujeto». Es una crítica directa a Spinoza.', por_que_importa: 'El Dios de Spinoza no tiene conciencia de sí ni propósito; el espíritu de Hegel llega a saberse a sí mismo. Cambia lo que significa que el todo «piense».' },
      { texto: 'Spinoza piensa lo absoluto en la eternidad, con un orden de razones parecido a la geometría; Hegel lo piensa en el tiempo, como historia.', por_que_importa: 'Para Spinoza el todo es; para Hegel el todo se hace. Esa diferencia decide si la historia humana es algo esencial o algo secundario.' },
      { texto: 'Los dos dan importancia a la negación, pero de distinto modo: Hegel atribuye a Spinoza la idea de que «toda determinación es negación», y la convierte en el motor del desarrollo.', por_que_importa: 'En Hegel lo que algo no es lo empuja a transformarse; en Spinoza la sustancia no se transforma.' }
    ],
    superficie: [
      { texto: 'Ambos son el nombre que cada filósofo da a lo absoluto: lo que abarca todo lo que existe.', estatus: 'DATO' },
      { texto: 'A ambos sistemas se les ha leído como panteísmo, una etiqueta discutida en los dos casos.', estatus: 'DATO' }
    ],
    estructura: [
      { texto: 'Inmanencia: lo infinito no está fuera del mundo creándolo desde afuera, sino que se expresa en las cosas finitas.', en_a: 'Las personas, los pueblos y las obras son momentos del desarrollo del espíritu.', en_b: 'Las cosas son modos de la sustancia: no hay nada fuera de Dios.', estatus: 'DATO' },
      { texto: 'La realidad es racional en su totalidad: todo puede comprenderse, nada ocurre por azar.', en_a: '«Lo racional es real y lo real es racional» (Filosofía del derecho).', en_b: 'Todo se sigue de la naturaleza de Dios con necesidad, como las propiedades de un triángulo se siguen de su definición.', estatus: 'DATO' },
      { texto: 'La libertad no es escapar de la necesidad, sino comprenderla desde dentro.', en_a: 'El espíritu es libre cuando se reconoce en su mundo y en su historia.', en_b: 'Es libre quien actúa por la necesidad de su propia naturaleza y entiende las cosas desde Dios (el «amor intelectual de Dios»).', estatus: 'INTERPRETACION' }
    ],
    pauta: { texto: 'Los dos piensan lo absoluto como una totalidad que se expresa en sus partes y que solo se comprende desde dentro: cuando entendemos el mundo, es el todo el que se entiende a través de nosotros. Spinoza lo piensa en la eternidad; Hegel, en la historia.', estatus: 'INTERPRETACION', otros_ejemplos: ['La idea de Bateson de una mente que es el sistema entero, no algo situado fuera de él', 'Un ecosistema entendido como un todo que se regula a sí mismo'] },
    silogismo_hierba: { premisa_a: 'El Dios de Spinoza es la totalidad de lo que existe.', premisa_b: 'El espíritu de Hegel es la totalidad de lo que existe.', conclusion: 'Por lo tanto, el espíritu de Hegel es el Dios de Spinoza.', donde_se_rompe: 'Hegel mismo lo rechazaría: para él la sustancia de Spinoza es rígida, le falta el movimiento de la negación y la conciencia de sí. Compartir el predicado «ser el todo» esconde la diferencia más importante: cómo es ese todo.' },
    vision_doble: 'Hegel dijo que, para empezar a filosofar, hay que ser primero spinozista; y a la vez, que hay que ir más allá de Spinoza. Mirarlos juntos muestra que la pregunta de fondo no es si Dios existe, sino si el todo puede cambiar y saberse a sí mismo: eternidad o historia.',
    mapa_territorio: 'Esta comparación simplifica dos sistemas enormes. Deja fuera la ética y la política de Spinoza, la lógica de Hegel y el debate de especialistas sobre si la lectura que Hegel hizo de Spinoza es justa.',
    tu_intuicion: { nivel: 2, comentario: 'Tu intuición ya apunta a la estructura: lo absoluto está dentro de las cosas, no fuera. Para subir al nivel 3, pregúntate qué cambia si ese todo tiene historia o no.' },
    preguntas: [
      '¿Puede un todo cambiar sin dejar de ser el todo?',
      'Si el mundo se comprende a sí mismo a través de nosotros, ¿qué papel tiene una persona que piensa?',
      '¿Qué se gana y qué se pierde al pasar de la eternidad a la historia?'
    ],
    motor: { profundidad: 3, conteo: { superficie: 2, estructura: 3, pauta: 1 }, metaforas: 0, abstencion_pauta: false },
    traza: { huella: 'ejemplo-hegel-spinoza', modelo: 'escrito a mano para la demostración', fecha: null, version: 'ejemplo' }
  };

  /* ---------- ejemplo clásico de Bateson ---------- */
  var EJEMPLO = {
    version: 'ejemplo',
    entrada: { a: 'Un cangrejo', b: 'Una langosta', intuicion: 'Los dos son animales de mar con caparazón y tenazas.' },
    a: { tipo: 'ser vivo', en_relacion: 'Un crustáceo que vive entre rocas y fondos marinos; su cuerpo se organiza en segmentos repetidos con patas y tenazas que le sirven para moverse, defenderse y comer.' },
    b: { tipo: 'ser vivo', en_relacion: 'Un crustáceo alargado del fondo marino; también organiza su cuerpo en segmentos que se repiten, cada uno con sus apéndices, pero los usa de otro modo: nadar hacia atrás, excavar, pelear.' },
    tipos_logicos: { mismo_nivel: true, advertencia: null },
    diferencias: [
      { texto: 'El cangrejo lleva el abdomen plegado bajo el cuerpo; la langosta lo tiene extendido como una cola.', por_que_importa: 'Cambia su manera de moverse: el cangrejo camina de lado, la langosta escapa nadando hacia atrás con la cola.' },
      { texto: 'El cangrejo es ancho y corto; la langosta es larga.', por_que_importa: 'La misma organización de partes produce dos formas de vida distintas: la diferencia está en las proporciones, no en el plan.' }
    ],
    superficie: [
      { texto: 'Ambos tienen caparazón duro, tenazas y viven en el mar.', estatus: 'DATO' }
    ],
    estructura: [
      { texto: 'Su cuerpo es una serie de segmentos que se repiten, cada uno con un par de apéndices.', en_a: 'Los segmentos están comprimidos y el abdomen, doblado hacia abajo.', en_b: 'Los segmentos se ven claramente a lo largo del cuerpo y de la cola.', estatus: 'DATO' },
      { texto: 'Cada pata, tenaza o antena ocupa el mismo lugar en el plan del cuerpo, aunque tenga otra forma o función (homología).', en_a: 'Las tenazas son patas transformadas para agarrar.', en_b: 'Las tenazas grandes ocupan el mismo lugar y vienen del mismo tipo de pata.', estatus: 'DATO' }
    ],
    pauta: { texto: 'Ambos son variaciones de un mismo plan corporal: partes que se repiten y se transforman según el lugar que ocupan. El parecido no está en las piezas, sino en las relaciones entre ellas.', estatus: 'INTERPRETACION', otros_ejemplos: ['El brazo humano, el ala del murciélago y la aleta de la ballena', 'Las variaciones de un tema musical'] },
    silogismo_hierba: { premisa_a: 'El cangrejo tiene un cuerpo hecho de segmentos que se repiten.', premisa_b: 'La langosta tiene un cuerpo hecho de segmentos que se repiten.', conclusion: 'Por lo tanto, el cangrejo es una langosta.', donde_se_rompe: 'Compartir un plan no las vuelve la misma cosa: el plan es igual, pero sus proporciones y su modo de vida son distintos. La metáfora sirve para ver el parentesco, no para borrar la diferencia.' },
    vision_doble: 'Mirando solo al cangrejo, sus tenazas parecen un invento suyo. Mirando ambos a la vez, aparece algo que ninguno muestra solo: un mismo plan que se dobla, se estira y se transforma. Es como ver en profundidad con dos ojos.',
    mapa_territorio: 'Esta comparación mira la forma del cuerpo. Deja fuera su historia evolutiva detallada, su conducta y el ecosistema que comparten.',
    tu_intuicion: { nivel: 1, comentario: 'Tu intuición nombra rasgos visibles (caparazón, tenazas, mar). Es un buen punto de partida: el siguiente paso es preguntarse cómo se ordenan esas partes.' },
    preguntas: [
      '¿Qué otra pareja de seres vivos comparte un plan aunque se vea muy distinta?',
      'Si una tenaza es una pata transformada, ¿qué define a una parte: su forma o su lugar?',
      '¿Puede una idea, como una canción, tener «segmentos que se repiten y se transforman»?'
    ],
    motor: { profundidad: 3, conteo: { superficie: 1, estructura: 2, pauta: 1 }, metaforas: 0, abstencion_pauta: false },
    traza: { huella: 'ejemplo-precargado', modelo: 'escrito a mano para la demostración', fecha: null, version: 'ejemplo' }
  };

  /* ---------- tarjetas ---------- */
  function card(key, label, html) { return '<article class="lr-card" data-key="' + key + '" data-label="' + esc(label) + '">' + html + '</article>'; }
  function tag(t) { return '<span class="lr-tag l1">' + esc(t) + '</span>'; }

  function cApertura(d) {
    var e = d.entrada || {};
    return card('apertura', 'Inicio',
      rv('<p class="lr-kicker">¿En qué se parece? · la mirada de Bateson</p>', 0) +
      rv('<h2>' + tituloPar(e.a, e.b) + '</h2>', 1) +
      rv('<p>Comparar no es poner etiquetas. Es buscar <b>qué relación</b> hay entre dos cosas: dónde se separan, en qué se parecen y si hay una <b>pauta</b> más profunda que las conecta.</p>', 2) +
      rv('<div class="lr-route">' + RUTA.map(function (f, i) { return (i ? '<span class="lr-arrow">→</span>' : '') + '<span class="lr-step"><b>' + (i + 1) + '</b> ' + esc(f) + '</span>'; }).join('') + '</div>', 3) +
      rv('<div class="lr-layers pq-layers3"><div class="lr-layer lr-l1"><b>Dato verificable</b><span>Conocimiento establecido. Se puede comprobar.</span></div>' +
        '<div class="lr-layer lr-l2"><b>Interpretación</b><span>Una lectura razonable, pero discutible.</span></div>' +
        '<div class="lr-layer pq-l3"><b>Metáfora</b><span>Un parecido que sirve para pensar, no para concluir.</span></div></div>', 4) +
      (d.registrado ? rv('<p class="pq-perfil">Esta comparación se suma a tu <a href="' + RF_URL + '">hipótesis de aprendizaje</a> en Rey Filósofo. Ahí puedes verla y cuestionarla.</p>', 5) : ''));
  }

  function cIntuicion(d) {
    var e = d.entrada || {};
    return card('intuicion', 'Tu intuición',
      rv(tag('Paso 1 · Tu intuición'), 0) +
      rv('<h2>Antes de mirar el análisis, esto pensabas tú</h2>', 1) +
      rv('<div class="lr-quote">' + esc(e.intuicion || '(sin intuición)') + '</div>', 2) +
      rv('<p class="lr-muted">Guárdala en mente. Al final del recorrido verás en qué nivel de parecido estaba y podrás reformularla.</p>', 3));
  }

  function cContexto(d) {
    var tl = d.tipos_logicos || {}, e = d.entrada || {};
    function lado(L, nombre, x) {
      return '<div class="pq-side"><span class="pq-sl">' + L + '</span><h3>' + esc(nombre) + ' <span class="lr-b na">' + esc((x && x.tipo) || 'otro') + '</span></h3><p>' + esc((x && x.en_relacion) || 'Sin descripción.') + '</p></div>';
    }
    return card('contexto', 'En su contexto',
      rv(tag('Paso 2 · Cada una en su contexto'), 0) +
      rv('<h2>Qué es cada una por sus relaciones</h2><p class="lr-muted">Bateson proponía describir las cosas por lo que hacen y con qué se conectan, no solo por su material. La trompa del elefante es su «nariz» porque está entre los ojos.</p>', 1) +
      rv('<div class="pq-two">' + lado('A', e.a, d.a) + lado('B', e.b, d.b) + '</div>', 2) +
      (tl.advertencia ? rv('<div class="pq-warn"><b>Ojo con los tipos lógicos.</b> ' + esc(tl.advertencia) + '</div>', 3)
        : rv('<p class="lr-note ok">✓ Son del mismo tipo lógico: la comparación es directa.</p>', 3)) + dudar('Cada una en su contexto', 4));
  }

  function cDiferencias(d) {
    var ds = arr(d.diferencias);
    return card('diferencias', 'Diferencias',
      rv(tag('Paso 3 · Diferencias que hacen una diferencia'), 0) +
      rv('<h2>' + (ds.length ? 'Lo que las separa, y por qué importa' : 'No aparecieron diferencias relevantes') + '</h2><p class="lr-muted">Para Bateson, la información es «una diferencia que hace una diferencia». No todas cuentan: solo las que cambian algo.</p>', 1) +
      (ds.length ? rv('<ul class="lr-pills">' + ds.map(function (x) { return '<li>' + esc(x.texto) + (x.por_que_importa ? '<span class="pq-why">→ ' + esc(x.por_que_importa) + '</span>' : '') + '</li>'; }).join('') + '</ul>', 2) : '') +
      rv('<div class="lr-ask"><small>Pregunta para pensar</small>¿Cuál de estas diferencias te parece la más decisiva? ¿Qué pasaría si desapareciera?</div>', 3) + dudar('Las diferencias', 4));
  }

  function cNiveles(d) {
    var m = d.motor || {}, c = m.conteo || {};
    var vals = [c.superficie || 0, c.estructura || 0, c.pauta || 0];
    var filas = NIVELES.map(function (n, i) {
      return rv('<button type="button" class="lr-dim" data-goto="n' + n.n + '"><span class="n">Nivel ' + n.n + ' · ' + esc(n.nombre) + '</span><span class="c">' + (vals[i] ? vals[i] + ' ' + (vals[i] === 1 ? 'hallazgo' : 'hallazgos') : 'sin hallazgos') + '</span><span class="d">' + esc(n.que) + '</span><span class="lr-bar"><i data-w="' + (vals[i] ? Math.max(30, Math.round(100 * vals[i] / 3)) : 0) + '"></i></span></button>', i + 2);
    }).join('');
    return card('niveles', 'Tres niveles',
      rv(tag('Paso 4 · Tres niveles de parecido'), 0) +
      rv('<h2>El parecido tiene profundidad</h2><p class="lr-muted">Se puede comparar en la superficie, en la estructura o en la pauta que conecta. Cuanto más hondo, menos se ve a simple vista y más se aprende.</p>', 1) +
      '<div class="lr-dims">' + filas + '</div>' +
      rv('<p class="lr-note">Profundidad alcanzada: <b>nivel ' + (m.profundidad || 0) + '</b>. Es un recuento de hallazgos, no una nota.</p>', 6));
  }

  function cSuperficie(d) {
    var s = arr(d.superficie);
    return card('n1', 'Nivel 1',
      rv(tag('Nivel 1 · Superficie'), 0) +
      rv('<h2>' + (s.length ? 'Lo que se ve a simple vista' : 'No se parecen en la superficie') + '</h2>', 1) +
      (s.length ? rv('<ul class="lr-pills">' + s.map(function (p) { return '<li>' + chip(p.estatus) + esc(p.texto) + '</li>'; }).join('') + '</ul>', 2)
        : rv('<p class="lr-muted">Que no se parezcan a simple vista no impide que compartan algo más hondo. A veces es justo al revés.</p>', 2)) +
      rv('<div class="lr-ask"><small>Pregunta para pensar</small>Si cambiaras el material de una de ellas, ¿seguiría pareciéndose a la otra?</div>', 3));
  }

  function cEstructura(d) {
    var s = arr(d.estructura), e = d.entrada || {};
    return card('n2', 'Nivel 2',
      rv(tag('Nivel 2 · Estructura'), 0) +
      rv('<h2>' + (s.length ? 'La misma forma de relacionar sus partes' : 'No apareció una estructura compartida') + '</h2><p class="lr-muted">Aquí el parecido no está en las piezas, sino en cómo se ordenan. Las partes pueden ser distintas y la relación, la misma.</p>', 1) +
      (s.length ? rv(s.map(function (p) {
        return '<div class="pq-rel"><p class="pq-rel-t">' + chip(p.estatus) + esc(p.texto) + '</p>' +
          ((p.en_a || p.en_b) ? '<div class="pq-two pq-two-sm"><div class="pq-side"><span class="pq-sl">A</span><b>' + esc(e.a) + '</b><p>' + esc(p.en_a || '—') + '</p></div><div class="pq-side"><span class="pq-sl">B</span><b>' + esc(e.b) + '</b><p>' + esc(p.en_b || '—') + '</p></div></div>' : '') + '</div>';
      }).join(''), 2) : rv('<p class="lr-muted">El motor prefirió no forzar una estructura común. Puedes preguntarle en la conversación por qué.</p>', 2)) +
      rv('<div class="lr-ask"><small>Pregunta para pensar</small>¿Podrías dibujar esta relación con flechas, sin dibujar las cosas?</div>', 3) + dudar('La estructura (nivel 2)', 4));
  }

  function cPauta(d) {
    var p = d.pauta;
    if (!p) {
      return card('n3', 'La pauta',
        rv(tag('Nivel 3 · La pauta que conecta'), 0) +
        rv('<h2>El motor no encontró una pauta</h2><p>No se identificó un principio general del que ambas sean una variación.</p>', 1) +
        rv('<p class="lr-muted">Esto no es un error: es el motor negándose a inventar una conexión que el material no sostiene. Tal vez tú la encuentres.</p>', 2) +
        rv('<div class="lr-ask"><small>Desafío</small>¿Se te ocurre un principio que valga para las dos?</div>', 3));
    }
    return card('n3', 'La pauta',
      rv(tag('Nivel 3 · La pauta que conecta'), 0) +
      rv('<h2>Un parecido entre parecidos</h2>', 1) +
      rv('<div class="pq-pauta">' + chip(p.estatus) + '<p>' + esc(p.texto) + '</p></div>', 2) +
      (arr(p.otros_ejemplos).length ? rv('<h3>Otras cosas que siguen esta misma pauta</h3><ul class="lr-pills">' + p.otros_ejemplos.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>', 3) : '') +
      rv('<p class="lr-muted">Si una pauta vale de verdad, debería aparecer también en otros casos. Esa es una forma de ponerla a prueba.</p>', 4) + dudar('La pauta que conecta', 5));
  }

  function cSilogismo(d) {
    var s = d.silogismo_hierba;
    if (!s) return '';
    return card('silogismo', 'La metáfora',
      rv(tag('Paso 6 · El silogismo de la hierba'), 0) +
      rv('<h2>Así razona la metáfora</h2><p class="lr-muted">Bateson recordaba un silogismo «incorrecto» para la lógica clásica: <i>los hombres mueren; la hierba muere; los hombres son hierba</i>. Es la lógica de la poesía y de lo vivo: une cosas por lo que comparten. Es creativa, pero puede engañar.</p>', 1) +
      rv('<ol class="pq-sil"><li>' + esc(s.premisa_a) + '</li><li>' + esc(s.premisa_b) + '</li><li class="pq-sil-c">' + esc(s.conclusion) + '</li></ol>', 2) +
      rv('<div class="lr-ask"><small>Antes de abrir</small>¿Dónde crees que se rompe esta metáfora?</div>', 3) +
      (s.donde_se_rompe ? rv('<details><summary>Ver dónde se rompe</summary><div class="lr-in"><p>' + esc(s.donde_se_rompe) + '</p></div></details>', 4) : '') + dudar('El silogismo de la hierba', 5));
  }

  function cVision(d) {
    if (!d.vision_doble && !d.mapa_territorio) return '';
    return card('vision', 'Visión doble',
      rv(tag('Paso 7 · Doble descripción'), 0) +
      rv('<h2>Lo que solo se ve mirando las dos</h2><p class="lr-muted">Con un ojo vemos plano; con dos aparece la profundidad. Comparar es mirar con dos ojos.</p>', 1) +
      (d.vision_doble ? rv('<div class="lr-quote">' + esc(d.vision_doble) + '</div>', 2) : '') +
      (d.mapa_territorio ? rv('<h3>El mapa no es el territorio</h3><p>' + esc(d.mapa_territorio) + '</p>', 3) : '') + dudar('La doble descripción', 4));
  }

  function cTuNivel(d) {
    var ti = d.tu_intuicion || {}, nv = ti.nivel || 0, e = d.entrada || {};
    var esc3 = NIVELES.map(function (n) {
      return '<div class="pq-esc' + (n.n === nv ? ' on' : '') + (n.n < nv ? ' done' : '') + '"><b>' + n.n + '</b><span>' + esc(n.nombre) + '</span>' + (n.n === nv ? '<em>tu intuición</em>' : '') + '</div>';
    }).reverse().join('');
    return card('tunivel', 'Tu intuición, revisada',
      rv(tag('Volver al inicio'), 0) +
      rv('<h2>¿Dónde estaba tu intuición?</h2>', 1) +
      rv('<div class="lr-quote">' + esc(e.intuicion) + '</div>', 2) +
      rv('<div class="pq-escalera">' + esc3 + '</div>' + (nv === 0 ? '<p class="lr-muted">El motor no pudo ubicarla en un nivel.</p>' : ''), 3) +
      (ti.comentario ? rv('<p>' + esc(ti.comentario) + '</p>', 4) : '') +
      rv('<p class="lr-muted">Ningún nivel es «malo»: todos son necesarios. Pero subir de nivel es lo que entrena el pensamiento.</p>', 5));
  }

  function cTurno(d, ctx) {
    var t = d.traza || {}, pr = arr(d.preguntas);
    var guardado = lsGet('ld-pq-turno:' + (t.huella || 'x')) || '';
    return card('cierre', 'Tu turno',
      rv(tag('Paso 8 · Tu turno'), 0) +
      rv('<h2>Ahora dilo tú</h2><p>Escribe con tus palabras qué conecta a <b>' + esc((d.entrada || {}).a) + '</b> y <b>' + esc((d.entrada || {}).b) + '</b>. No hace falta copiar al motor: puedes discrepar.</p>', 1) +
      rv('<textarea id="pqTurno" placeholder="Para mí, lo que las conecta es…">' + esc(guardado) + '</textarea>' +
        '<div class="lr-act"><button type="button" class="lr-btn pri" data-act="evaluar">Revisar mi formulación →</button>' +
        '<button type="button" class="lr-btn" data-act="revisar">Conversarla con la IA</button></div>' +
        '<div id="pqEval">' + evalHtml(ctx) + '</div>', 2) +
      (pr.length ? rv('<h3>Preguntas para seguir pensando</h3><div class="pq-sug">' + pr.map(function (q) { return '<button type="button" class="pq-q" data-preg="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div>', 3) : '') +
      rv('<div class="pq-chat" id="pqChat">' + chatHtml(ctx) + '</div>', 4) +
      rv('<details><summary>Cómo se produjo este análisis</summary><div class="lr-in"><dl>' +
        '<dt>Motor</dt><dd>Una IA (Groq) propone; un motor determinista valida el formato, los estatus y calcula la profundidad.</dd>' +
        '<dt>Modelo</dt><dd>' + esc(t.modelo || '—') + '</dd><dt>Versión</dt><dd>' + esc(t.version || d.version || '—') + '</dd>' +
        '<dt>Huella</dt><dd><code>' + esc(t.huella || '—') + '</code></dd>' + (t.fecha ? '<dt>Fecha</dt><dd>' + esc(new Date(t.fecha).toLocaleString('es-CL')) + '</dd>' : '') +
        '<dt>Metáforas</dt><dd>' + ((d.motor || {}).metaforas || 0) + ' hallazgo(s) marcados como metáfora</dd></dl></div></details>', 5) +
      rv('<div class="lr-act"><button type="button" class="lr-btn" data-act="otra">Comparar otras dos cosas</button></div>', 6));
  }

  /* ---------- formulación propia ---------- */
  function evalHtml(ctx) {
    if (ctx.evaluando) return '<p class="lr-note">Revisando tu formulación…</p>';
    if (ctx.evalError) return '<p class="lr-note warn">' + esc(ctx.evalError) + '</p>';
    var f = ctx.formulacion; if (!f) return '<p class="lr-note">Al revisarla, verás en qué nivel está. Si es tu comparación, se suma a tu hipótesis de aprendizaje.</p>';
    var e = (ctx.data && ctx.data.tu_intuicion) || {};
    var esc3 = NIVELES.map(function (n) {
      var marcas = (n.n === f.nivel ? '<em>tu formulación</em>' : '') + (n.n === e.nivel && n.n !== f.nivel ? '<em class="pq-ant">tu intuición</em>' : '');
      return '<div class="pq-esc' + (n.n === f.nivel ? ' on' : '') + '"><b>' + n.n + '</b><span>' + esc(n.nombre) + '</span>' + marcas + '</div>';
    }).reverse().join('');
    var sube = e.nivel && f.nivel > e.nivel;
    return '<div class="pq-evalbox">' +
      (sube ? '<p class="pq-sube">↑ Subiste del nivel ' + e.nivel + ' al nivel ' + f.nivel + '.</p>' : '') +
      '<div class="pq-escalera">' + esc3 + '</div>' +
      (f.lo_valioso ? '<p><b>Lo valioso:</b> ' + esc(f.lo_valioso) + '</p>' : '') +
      (f.para_afinar ? '<p><b>Para afinar:</b> ' + esc(f.para_afinar) + '</p>' : '') +
      (f.registrado ? '<p class="pq-perfil">Quedó en tu <a href="' + RF_URL + '">hipótesis de aprendizaje</a> («Razonamiento por comparación»).</p>'
        : (ctx.ejemplo ? '<p class="lr-note">Es un ejemplo: esta revisión no se guarda en tu perfil.</p>' : '')) +
      '</div>';
  }

  /* ---------- conversación ---------- */
  function chatHtml(ctx) {
    var h = ctx.chat || [];
    var msgs = h.map(function (m) {
      return '<div class="pq-msg ' + (m.rol === 'ia' ? 'ia' : 'yo') + '">' + (m.rol === 'ia' ? md(m.texto) : esc(m.texto).replace(/\n/g, '<br>')) + '</div>';
    }).join('');
    return '<h3>Conversa sobre esta comparación</h3>' +
      '<p class="lr-muted">Pregunta lo que no entiendas, o pídele que te ayude a subir de nivel. La IA te acompaña a razonar; no piensa por ti.</p>' +
      '<div class="pq-msgs" aria-live="polite">' + (msgs || '<p class="lr-muted pq-vacio">Aún no hay mensajes.</p>') + (ctx.pensando ? '<div class="pq-msg ia">' + LDEspera.mini('conversar', 'Pensando…', ctx.desde) + '</div>' : '') + '</div>' +
      (ctx.chatError ? '<p class="lr-note warn">' + esc(ctx.chatError) + (ctx.pedirLogin ? ' <button type="button" class="lr-btn" data-act="login">Iniciar sesión</button>' : '') + '</p>' : '') +
      '<div class="pq-in"><textarea id="pqPreg" rows="2" placeholder="Escribe tu pregunta…"' + (ctx.pensando ? ' disabled' : '') + '></textarea>' +
      '<button type="button" class="lr-btn pri" data-act="enviar"' + (ctx.pensando ? ' disabled' : '') + '>Enviar</button></div>' +
      (typeof ctx.quedan === 'number' ? '<p class="lr-note">Te quedan ' + ctx.quedan + ' pregunta(s) para esta comparación' + (ctx.conCuenta ? '.' : ' sin cuenta.') + '</p>' : '');
  }

  /* ---------- armar el recorrido ---------- */
  function build(d) {
    var cards = [cApertura(d), cIntuicion(d), cContexto(d), cDiferencias(d), cNiveles(d), cSuperficie(d), cEstructura(d), cPauta(d), cSilogismo(d), cVision(d), cTuNivel(d)].filter(Boolean);
    var mode = lsGet('ld-lr-mode') === 'all' ? 'all' : 'step';
    return '<div class="lr pq" data-mode="' + mode + '">' +
      '<div class="lr-top"><div class="lr-dots" role="tablist" aria-label="Pasos de la comparación"></div><span class="lr-count" aria-live="polite"></span>' +
      '<div class="lr-mode" role="group" aria-label="Modo de lectura"><button type="button" data-mode="step">Paso a paso</button><button type="button" data-mode="all">Ver todo</button></div></div>' +
      '<div class="lr-deck">' + cards.join('') + '<!--TURNO--></div>' +
      '<div class="lr-nav"><button type="button" class="lr-btn" data-nav="-1">← Atrás</button><button type="button" class="lr-btn pri" data-nav="1">Siguiente →</button></div>' +
      '<div class="lr-hint">Puedes usar las flechas del teclado o deslizar.</div></div>';
  }

  function montar(out, d, ctx) {
    ctx.data = d;
    out.innerHTML = build(d).replace('<!--TURNO-->', cTurno(d, ctx));
    wire(out.querySelector('.lr'), ctx);
  }

  function wire(root, ctx) {
    var cards = [].slice.call(root.querySelectorAll('.lr-card'));
    var dotsBox = root.querySelector('.lr-dots'), count = root.querySelector('.lr-count');
    var prev = root.querySelector('[data-nav="-1"]'), next = root.querySelector('[data-nav="1"]');
    var cur = 0;
    cards.forEach(function (c, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'lr-dot'; b.setAttribute('aria-label', 'Ir a: ' + (c.dataset.label || i + 1));
      b.addEventListener('click', function () { go(i); }); dotsBox.appendChild(b);
    });
    var dots = [].slice.call(dotsBox.children);
    function bars(card) { [].forEach.call(card.querySelectorAll('.lr-bar i'), function (b) { b.style.width = '0'; requestAnimationFrame(function () { requestAnimationFrame(function () { b.style.width = (b.dataset.w || 0) + '%'; }); }); }); }
    function go(i, scroll) {
      cur = Math.max(0, Math.min(cards.length - 1, i));
      cards.forEach(function (c, j) { c.classList.toggle('on', j === cur); });
      dots.forEach(function (d, j) { d.classList.toggle('on', j === cur); d.classList.toggle('done', j < cur); d.setAttribute('aria-current', j === cur ? 'step' : 'false'); });
      count.textContent = (cur + 1) + ' de ' + cards.length;
      prev.disabled = cur === 0; next.disabled = cur === cards.length - 1;
      next.textContent = cards[cur + 1] && cards[cur + 1].dataset.key === 'cierre' ? 'Tu turno →' : 'Siguiente →';
      bars(cards[cur]);
      if (scroll !== false) { try { root.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); } catch (e) {} }
    }
    function setMode(m) {
      root.dataset.mode = m; lsSet('ld-lr-mode', m);
      [].forEach.call(root.querySelectorAll('.lr-mode button'), function (b) { b.setAttribute('aria-pressed', b.dataset.mode === m ? 'true' : 'false'); });
      if (m === 'all') cards.forEach(bars); else go(cur, false);
    }
    function target(k) { for (var i = 0; i < cards.length; i++) if (cards[i].dataset.key === k) return i; return -1; }
    function repintarChat(foco) {
      var box = root.querySelector('#pqChat'); if (!box) return;
      var prevTxt = (root.querySelector('#pqPreg') || {}).value || '';
      box.innerHTML = chatHtml(ctx);
      var ta = root.querySelector('#pqPreg'); if (ta && prevTxt && !ctx.limpiar) ta.value = prevTxt; ctx.limpiar = false;
      var lista = box.querySelector('.pq-msgs'); if (lista) lista.scrollTop = lista.scrollHeight;
      if (foco && ta) ta.focus();
    }
    function pintarEval() { var b = root.querySelector('#pqEval'); if (b) b.innerHTML = evalHtml(ctx); }
    function enviar(texto) {
      if (ctx.pensando) return;
      texto = String(texto || '').trim();
      if (!texto) { ctx.chatError = 'Escribe tu pregunta antes de enviar.'; ctx.pedirLogin = false; return repintarChat(true); }
      var historial = (ctx.chat || []).slice();
      ctx.chat = historial.concat([{ rol: 'yo', texto: texto }]);
      ctx.pensando = true; ctx.desde = Date.now(); ctx.chatError = null; ctx.pedirLogin = false; ctx.limpiar = true;
      repintarChat();
      api('/conversar', { mensaje: texto, historial: historial, comparacion: ctx.data })
        .then(function (r) {
          ctx.chat.push({ rol: 'ia', texto: r.respuesta });
          ctx.quedan = r.quedan; ctx.conCuenta = r.conCuenta;
        })
        .catch(function (e) {
          ctx.chat.pop();
          ctx.chatError = LDEspera.texto(e);
          ctx.pedirLogin = !!(e.datos && e.datos.limite && !e.datos.conCuenta);
        })
        .then(function () { ctx.pensando = false; guardar(ctx); repintarChat(true); });
    }

    root.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target : null; if (!t) return;
      var m = t.closest('[data-mode]'); if (m && m.closest('.lr-mode')) return setMode(m.dataset.mode);
      var n = t.closest('[data-nav]'); if (n) return go(cur + Number(n.dataset.nav));
      var g = t.closest('[data-goto]'); if (g) { var i = target(g.dataset.goto); if (i >= 0) { if (root.dataset.mode === 'all') cards[i].scrollIntoView({ behavior: 'smooth', block: 'start' }); else go(i); } return; }
      var q = t.closest('[data-preg]'); if (q) { var ta = root.querySelector('#pqPreg'); if (ta) { ta.value = q.dataset.preg; ta.focus(); } return; }
      var a = t.closest('[data-act]'); if (!a || a.disabled) return;
      var k = a.dataset.act;
      if (k === 'enviar') enviar((root.querySelector('#pqPreg') || {}).value);
      else if (k === 'evaluar') {
        var txt = ((root.querySelector('#pqTurno') || {}).value || '').trim();
        if (txt.length < 12) { ctx.evalError = 'Escribe al menos una frase con lo que, para ti, conecta a las dos.'; pintarEval(); var t0 = root.querySelector('#pqTurno'); if (t0) t0.focus(); return; }
        ctx.evaluando = true; ctx.evalError = null; pintarEval(); a.disabled = true;
        var preguntas = (ctx.chat || []).filter(function (m) { return m.rol !== 'ia'; }).length;
        var cuerpoF = { texto: txt, comparacion: ctx.data, preguntas: preguntas };
        if (ctx.ejemplo) cuerpoF.ejemplo = true;
        api('/formulacion', cuerpoF)
          .then(function (r) { ctx.formulacion = r; if (ctx.ejemplo) ctx.formulacion.registrado = false; })
          .catch(function (er) { ctx.evalError = er.message || 'No se pudo revisar ahora.'; })
          .then(function () { ctx.evaluando = false; a.disabled = false; guardar(ctx); pintarEval(); });
      }
      else if (k === 'dudar') {
        var ia = target('cierre'); if (ia >= 0) { if (root.dataset.mode === 'all') cards[ia].scrollIntoView({ behavior: 'smooth', block: 'start' }); else go(ia); }
        var tp = root.querySelector('#pqPreg'); if (tp) { tp.value = 'No entendí bien la parte «' + a.dataset.tema + '». ¿Me la explicas con un ejemplo?'; setTimeout(function () { tp.focus(); }, 300); }
      }
      else if (k === 'revisar') {
        var mio = ((root.querySelector('#pqTurno') || {}).value || '').trim();
        if (!mio) { var tt = root.querySelector('#pqTurno'); if (tt) tt.focus(); return; }
        enviar('Esta es mi formulación de la pauta que conecta: «' + mio + '». ¿En qué nivel está y cómo podría afinarla?');
      } else if (k === 'otra') PARECIDO.navigate('comparar', { limpio: true });
      else if (k === 'login') pedirSesion();
    });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && e.target && e.target.id === 'pqPreg') { e.preventDefault(); enviar(e.target.value); }
    });
    document.addEventListener('keydown', function onKey(e) {
      if (!document.body.contains(root)) return document.removeEventListener('keydown', onKey);
      if (root.dataset.mode !== 'step' || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'ArrowRight') go(cur + 1); else if (e.key === 'ArrowLeft') go(cur - 1);
    });
    var x0 = null; root.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    root.addEventListener('touchend', function (e) {
      if (x0 === null || root.dataset.mode !== 'step') return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (/TEXTAREA|INPUT|BUTTON/.test((e.target || {}).tagName || '')) return;
      if (Math.abs(dx) > 60) go(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
    var tu = root.querySelector('#pqTurno'); if (tu) tu.addEventListener('input', function () { lsSet('ld-pq-turno:' + ((ctx.data.traza || {}).huella || 'x'), tu.value); });

    ctx.irA = function (k) { var i = target(k); if (i >= 0) { if (root.dataset.mode === 'all') cards[i].scrollIntoView({ behavior: 'smooth', block: 'start' }); else go(i); } };
    var start = ctx.inicio ? target(ctx.inicio) : -1; ctx.inicio = null;
    cur = start >= 0 ? start : 0;
    setMode(root.dataset.mode);
    go(cur, !!ctx.scroll);
  }

  function guardar(ctx) {
    if (ctx.ejemplo || !ctx.data) return;
    lsSet('ld-pq-ultima', JSON.stringify({ data: ctx.data, chat: (ctx.chat || []).slice(-20), quedan: ctx.quedan, conCuenta: ctx.conCuenta, formulacion: ctx.formulacion || null }));
  }
  function recuperar() { try { var j = JSON.parse(lsGet('ld-pq-ultima') || 'null'); return j && j.data && j.data.entrada ? j : null; } catch (e) { return null; } }

  /* ---------- carga ---------- */
  function esperar(cancelar) {
    return LDEspera.abrir({ id: 'parecido', tipo: 'comparar', titulo: 'Buscando la pauta que conecta', datos: DATOS_CURIOSOS, cancelar: cancelar });
  }

  /* ---------- vistas ---------- */
  var VIEWS = {
    comparar: {
      title: '¿En qué se parece?',
      render: function () {
        return '<div class="view-eyebrow">Prótesis cognitiva · comparar para comprender</div>' +
          '<h1 class="view-title">¿En qué se parece?</h1>' +
          '<div class="view-body"><p><strong>Elige dos cosas —seres, objetos, ideas, autores, lo que quieras— y descubre qué las conecta.</strong></p>' +
          '<p>Inspirado en Gregory Bateson, este módulo no se queda en el parecido obvio: busca las diferencias que importan, compara la estructura y, si existe, la <em>pauta que conecta</em>. Después puedes conversar con la IA para entender la comparación.</p></div>' +
          '<div class="pq-form">' +
            '<div class="pq-ej"><span class="lr-muted">Prueba con:</span>' + EJEMPLOS.map(function (x, i) { return '<button type="button" class="pq-q" data-ej="' + i + '">' + esc(x.a) + ' · ' + esc(x.b) + '</button>'; }).join('') + '</div>' +
            '<div class="pq-two">' +
              ['a', 'b'].map(function (l) {
                return '<div class="pq-side"><label class="pq-lbl" for="pq-' + l + '"><span class="pq-sl">' + l.toUpperCase() + '</span> Primera cosa'.replace('Primera', l === 'a' ? 'Primera' : 'Segunda') + '</label>' +
                  '<input id="pq-' + l + '" maxlength="120" autocomplete="off" placeholder="' + (l === 'a' ? 'Ej.: Un cangrejo' : 'Ej.: Una langosta') + '">' +
                  '<details class="pq-ctx"><summary>Agregar contexto (opcional)</summary><textarea id="pq-' + l + '-ctx" maxlength="2500" placeholder="Un texto, una cita o una descripción que ayude a precisar de qué hablas. Útil para comparar autores o ideas."></textarea></details></div>';
              }).join('') +
            '</div>' +
            '<div class="pq-gate"><label class="pq-lbl" for="pq-int">Antes de ver el análisis: ¿en qué crees tú que se parecen?</label>' +
              '<p class="lr-muted">Una frase basta. Pensar primero es parte del ejercicio: al final verás en qué nivel estaba tu intuición.</p>' +
              '<textarea id="pq-int" maxlength="600" placeholder="Yo creo que se parecen en…"></textarea></div>' +
            '<div class="lr-act"><button type="button" class="btn-primary" id="pqGo">Buscar la pauta que conecta →</button></div>' +
            '<div id="pq-msg" class="lr-note" aria-live="polite"></div>' +
          '</div>' +
          '<div id="pq-ultima"></div>';
      }
    },
    ejemplo: { title: 'Ejemplo: Hegel y Spinoza', render: function () { return '<div class="view-eyebrow">Ejemplo guiado · comparar dos ideas</div><h1 class="view-title">El espíritu en Hegel y el Dios de Spinoza</h1><div class="view-body"><p>Así se desarrolla una comparación completa en este módulo. Recórrela paso a paso: empieza con una intuición, separa las diferencias que importan, sube por los tres niveles de parecido y termina formulando tú la pauta que conecta. Al final puedes conversar con la IA sobre este ejemplo.</p><p class="lr-muted">Este recorrido está escrito a mano y revisado, para que sirva de modelo.</p></div><div id="pq-out"></div>'; } },
    'ejemplo-cangrejo': { title: 'Ejemplo: el cangrejo y la langosta', render: function () { return '<div class="view-eyebrow">El ejemplo clásico de Bateson</div><h1 class="view-title">Un cangrejo y una langosta</h1><div class="view-body"><p>Bateson pedía a sus estudiantes comparar estos dos animales. Este recorrido está escrito a mano para mostrar cómo funciona el módulo.</p></div><div id="pq-out"></div>'; } },
    'que-es': {
      title: '¿Qué es este módulo?',
      render: function () {
        return '<div class="view-eyebrow">Prótesis cognitiva</div><h1 class="view-title">¿Qué es «¿En qué se parece?»?</h1>' +
          '<div class="view-body"><p>Es un gimnasio para una habilidad básica del pensamiento: <strong>comparar</strong>. Casi todo lo que entendemos lo entendemos comparando, pero solemos quedarnos en el primer parecido que salta a la vista.</p>' +
          '<p>El módulo te propone un recorrido en ocho pasos: escribes tu intuición, miras cada cosa en su contexto, separas las diferencias que importan, recorres tres niveles de parecido, examinas la metáfora y, al final, formulas tú la pauta que conecta.</p>' +
          '<p>La IA propone un análisis y un <strong>motor determinista</strong> lo revisa: obliga a marcar cada afirmación como <em>dato</em>, <em>interpretación</em> o <em>metáfora</em>, calcula la profundidad alcanzada y prefiere abstenerse antes que inventar una conexión.</p>' +
          '<p>Cada comparación se suma a tu <strong>hipótesis de aprendizaje</strong> en Rey Filósofo: se compara el nivel al que llegas por tu cuenta (tu intuición) con el que alcanzas con apoyo (tu formulación final, después del análisis y del chat). Esa distancia es tu zona de desarrollo próximo, y puedes verla y cuestionarla.</p>' +
          '<p>No decide qué cosa es mejor ni reemplaza tu juicio. <strong>Te da un mapa para que pienses mejor la relación entre dos cosas.</strong></p></div>';
      }
    },
    bateson: {
      title: 'La mirada de Bateson',
      render: function () {
        var ideas = [
          ['Diferencia que hace una diferencia', 'La información no está en las cosas, sino en las diferencias que cambian algo. Por eso el módulo no lista todas las diferencias: solo las que importan.'],
          ['Describir por relaciones', 'Una cosa se entiende por lo que hace y con qué se conecta. La trompa del elefante es su nariz por su lugar entre los ojos, no por su material.'],
          ['La pauta que conecta', 'Bateson preguntaba qué conecta al cangrejo con la langosta, a la orquídea con la primavera y a todo eso con nosotros. Buscaba parecidos entre parecidos.'],
          ['Tipos lógicos', 'No es lo mismo un miembro que su clase, ni el nombre que la cosa. Comparar un perro con la lealtad es posible, pero es otra clase de comparación.'],
          ['El silogismo de la hierba', '«Los hombres mueren; la hierba muere; los hombres son hierba.» La metáfora une por lo que se comparte: es creativa y viva, pero hay que saber dónde se rompe.'],
          ['Doble descripción', 'Con dos ojos aparece la profundidad. Dos descripciones juntas muestran algo que ninguna muestra sola.'],
          ['El mapa no es el territorio', 'Toda comparación es un mapa: ilumina algo y deja fuera otra cosa. Saber qué deja fuera también es pensar.']
        ];
        return '<div class="view-eyebrow">Fundamentos</div><h1 class="view-title">La mirada de Gregory Bateson</h1>' +
          '<div class="view-body"><p>Gregory Bateson (1904–1980) fue antropólogo, biólogo y pensador de los sistemas. Le interesaba menos <em>qué son</em> las cosas que <em>cómo se relacionan</em>. Estas son las ideas que guían el módulo:</p></div>' +
          '<div class="pq-ideas">' + ideas.map(function (x, i) { return '<div class="pq-idea"><span class="pq-n">' + (i + 1) + '</span><h3>' + esc(x[0]) + '</h3><p>' + esc(x[1]) + '</p></div>'; }).join('') + '</div>';
      }
    },
    niveles: {
      title: 'Los tres niveles del parecido',
      render: function () {
        return '<div class="view-eyebrow">Cómo leer el resultado</div><h1 class="view-title">Los tres niveles del parecido</h1>' +
          '<div class="pq-ideas">' +
          '<div class="pq-idea"><span class="pq-n">1</span><h3>Superficie</h3><p>Apariencia, material, tamaño. <em>«Los dos tienen caparazón.»</em> Es el primer parecido que vemos y suele ser el menos informativo.</p></div>' +
          '<div class="pq-idea"><span class="pq-n">2</span><h3>Estructura</h3><p>La misma organización de relaciones entre partes, aunque las partes sean distintas. <em>«Ambos repiten segmentos con un par de patas cada uno.»</em></p></div>' +
          '<div class="pq-idea"><span class="pq-n">3</span><h3>La pauta que conecta</h3><p>El principio general del que ambas cosas son variaciones. <em>«Son versiones de un mismo plan que se transforma.»</em> Si es buena, aparece también en otros casos.</p></div>' +
          '</div><div class="view-body"><p>Cada hallazgo lleva además su estatus: <b>dato verificable</b>, <b>interpretación</b> o <b>metáfora</b>. Una metáfora no es un error: es una herramienta para pensar, siempre que sepamos dónde deja de valer.</p></div>';
      }
    }
  };

  var PARECIDO = {
    current: 'comparar',
    ctx: null,
    navigate: function (viewId, opts) {
      opts = opts || {};
      var area = document.getElementById('viewContent'), view = VIEWS[viewId];
      if (!area || !view) return;
      var tt = document.getElementById('viewTitle'); if (tt) tt.textContent = view.title;
      area.innerHTML = view.render();
      [].forEach.call(document.querySelectorAll('.snav-item'), function (b) { b.classList.toggle('active', b.dataset.view === viewId); });
      this.current = viewId;
      if (viewId === 'comparar') this._bindForm(opts);
      if (viewId === 'ejemplo') montar(document.getElementById('pq-out'), EJEMPLO_HEGEL, { ejemplo: true, chat: [] });
      if (viewId === 'ejemplo-cangrejo') montar(document.getElementById('pq-out'), EJEMPLO, { ejemplo: true, chat: [] });
      try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch (e) {}
    },
    conversar: function () {
      if (this.ctx && this.current === 'comparar' && this.ctx.irA) return this.ctx.irA('cierre');
      var u = recuperar();
      if (u) { this.navigate('comparar'); if (this.ctx && this.ctx.irA) this.ctx.irA('cierre'); }
      else { this.navigate('comparar'); var m = document.getElementById('pq-msg'); if (m) { m.textContent = 'Primero haz una comparación: después podrás conversar sobre ella.'; m.className = 'lr-note warn'; } }
    },
    _bindForm: function (opts) {
      var self = this;
      var $ = function (id) { return document.getElementById(id); };
      var go = $('pqGo'), msg = $('pq-msg'), out = $('pq-ultima');
      [].forEach.call(document.querySelectorAll('[data-ej]'), function (b) {
        b.addEventListener('click', function () { var x = EJEMPLOS[+b.dataset.ej]; $('pq-a').value = x.a; $('pq-b').value = x.b; $('pq-int').focus(); });
      });
      function aviso(t) { msg.textContent = t; msg.className = 'lr-note warn'; }
      go.addEventListener('click', function () {
        if (go.disabled) return;
        var cuerpo = {
          a: { nombre: $('pq-a').value.trim(), contexto: $('pq-a-ctx').value.trim() },
          b: { nombre: $('pq-b').value.trim(), contexto: $('pq-b-ctx').value.trim() },
          intuicion: $('pq-int').value.trim()
        };
        var largo = function (s) { return s.length + (s.match(/[\u3040-\u30ff\u3400-\u9fff]/g) || []).length; };
        if (largo(cuerpo.a.nombre) < 2 || largo(cuerpo.b.nombre) < 2) return aviso('Escribe las dos cosas que quieres comparar.');
        if (largo(cuerpo.intuicion) < 8) { $('pq-int').focus(); return aviso('Antes de ver el análisis, escribe en una frase en qué crees tú que se parecen.'); }
        msg.textContent = ''; go.disabled = true; var orig = go.textContent; go.textContent = 'Comparando…';
        var ctl = new AbortController(), cancelado = false, bien = false;
        var espera = esperar(function () { cancelado = true; ctl.abort(); });
        api('/analizar', cuerpo, ctl.signal)
          .then(function (d) {
            bien = true;
            self.ctx = { chat: [], scroll: true };
            montar(out, d, self.ctx); guardar(self.ctx);
          })
          .catch(function (e) { if (!cancelado) aviso(LDEspera.texto(e)); })
          .then(function () { espera.cerrar(bien); go.disabled = false; go.textContent = orig; });
      });
      var u = opts.limpio ? null : recuperar();
      if (u) {
        $('pq-a').value = u.data.entrada.a || ''; $('pq-b').value = u.data.entrada.b || '';
        out.innerHTML = '';
        this.ctx = { chat: u.chat || [], quedan: u.quedan, conCuenta: u.conCuenta, formulacion: u.formulacion || null };
        var aviso2 = document.createElement('p'); aviso2.className = 'lr-note'; aviso2.textContent = 'Tu última comparación:';
        montar(out, u.data, this.ctx); out.insertBefore(aviso2, out.firstChild);
      } else this.ctx = null;
    },
    init: function () {
      var self = this;
      [].forEach.call(document.querySelectorAll('.snav-item[data-view]'), function (b) {
        b.addEventListener('click', function () { self.navigate(b.dataset.view); });
      });
      this.navigate('comparar');
    }
  };
  window.PARECIDO = PARECIDO;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { PARECIDO.init(); }); else PARECIDO.init();
})();

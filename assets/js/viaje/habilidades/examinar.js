/* Habilidad: examinar lo que otros dan por hecho. Sirve para cualquier viaje que la entrene. */
(function (raiz) {
'use strict';
var C = typeof module !== 'undefined' && module.exports ? require('../contenido') : raiz.Contenido;
var H = C.habilidad({ id: 'examinar', nombre: 'Cómo examinas las ideas', al: 'Al examinar lo que otros dan por hecho', entrena: 'mirar debajo de lo que te dicen',
  nivel: ['', 'notar cuándo alguien da algo por supuesto', 'separar lo que sabes de lo que supones', 'elegir la pregunta que distingue dos explicaciones', 'ver qué cosas no pueden ser ciertas a la vez', 'armar un plan que cumple todas las condiciones'],
  pide: ['', 'Notar una suposición', 'Separar lo que sabes de lo que supones', 'Elegir la prueba que distingue', 'Ver qué no puede ser cierto a la vez', 'Crear un plan que cumpla todo'],
  noSe: 'Solo te vi examinar ideas ajenas, y en un solo viaje. No sé cómo aprendes otras cosas, ni cómo te va cuando el tema te importa de verdad.',
  /* La segunda ayuda: el mismo movimiento mental, en otro terreno. */
  formas: [null,
    { ejemplo: '«Tiene bata blanca, entonces es médico». Se calla una frase: «solo los médicos usan bata blanca». ¿Qué frase callada hay aquí?', analogia: 'Es como un puente al que le falta una tabla. Tienes las dos orillas. ¿Qué tabla falta para cruzar?', principio: 'Toda conclusión salta desde un dato. Lo que permite el salto, y nadie dice, es el supuesto.', secuencia: 'Uno: busca el dato. Dos: busca la conclusión. Tres: pregunta qué tendría que ser cierto para pasar del uno a la otra.' },
    { ejemplo: '«Llegó tarde» se comprueba con un reloj. «No le importa» lo agregamos nosotros. Mira cada frase así.', analogia: 'Piensa en una foto. Lo que sale en ella, lo sabes. La historia que le inventas, la supones.', principio: 'Sabes lo que se midió, se vio o se dijo. Supones lo que eso significa.', secuencia: 'Uno: lee una frase. Dos: pregunta qué instrumento o testigo la muestra. Tres: si no hay ninguno, la estás suponiendo.' },
    { ejemplo: 'Para saber si un huevo está cocido no sirve mirarlo: crudo se ve igual. Lo haces girar, porque giran distinto.', analogia: 'Es como una balanza: solo informa si se inclina. Una prueba que da lo mismo en los dos casos la deja quieta.', principio: 'Una buena prueba da un resultado si es una cosa, y otro distinto si es la otra.', secuencia: 'Uno: imagina que la primera explicación es cierta. ¿Qué pasaría? Dos: imagina la segunda. Tres: quédate con la prueba en que el resultado cambia.' },
    { ejemplo: 'Uno dice que llovió toda la noche. Otro, que el suelo del patio nunca se mojó. No sabes quién se equivoca, pero sí que no pueden tener razón los dos.', analogia: 'Es como un molde: si una pieza no entra, no es de ahí. Prueba las alternativas de a una y mira cuál entra sin forzar nada.', principio: 'Asegura solo lo que se cumple en todos los casos posibles. Si hay un caso en que falla, todavía no es seguro.', secuencia: 'Uno: toma una alternativa y supón que es cierta. Dos: compárala con cada dato. Tres: si choca con alguno, descártala. Cuatro: sigue con la próxima.' },
    { ejemplo: 'Para sentar a seis personas que no se llevan bien, parte por la que solo acepta una silla. Las demás se acomodan después.', analogia: 'Es como un rompecabezas: se empieza por los bordes, porque ahí hay menos opciones.', principio: 'La condición más exigente es la que más te ayuda, porque deja menos caminos.', secuencia: 'Uno: busca la condición que deja menos opciones. Dos: fija eso. Tres: mira qué queda permitido. Cuatro: repite hasta completar.' }],
  practica: {
    supone: 'Antes de repetir una noticia, di qué parte sabes y qué parte supones.',
    desconfia: 'Cuando dudes de todo, busca un dato que puedas comprobar en un minuto y apóyate en él.',
    misma: 'Antes de hacer una pregunta, imagina cómo respondería quien dice la verdad y cómo quien miente. Si la respuesta es la misma, cambia la pregunta.',
    demas: 'Cuando llegues a una conclusión, pregúntate qué otra cosa explicaría lo mismo.',
    n1: 'Toma un titular de hoy y escribe qué da por supuesto.', n2: 'De una conversación de hoy, anota dos cosas que sabes y dos que supones.',
    n3: 'Ante dos explicaciones de lo mismo, busca el dato que solo calza con una.', n4: 'Junta dos versiones de un mismo hecho y busca qué no puede ser cierto en ambas.',
    n5: 'En tu próxima decisión, anota las condiciones y parte por la que menos opciones deja.' },
  /* Lo propio de esta habilidad. u: herramientas de lectura.js */
  cartas: function (u) {
    var s = u.separa(), t = u.errores();
    if (s.a + s.b >= 8) {
      var pq = ['De ' + s.b + ' suposiciones, diste ' + s.bMal + ' por sabidas.' + (s.ejB ? ' Por ejemplo, «' + s.ejB + '».' : ''), 'De ' + s.a + ' hechos, tomaste ' + s.aMal + ' por suposiciones.' + (s.ejA ? ' Por ejemplo, «' + s.ejA + '».' : '')], T = 'Lo que sabes y lo que supones';
      if (s.bMal >= 2 && s.bMal > s.aMal) { u.carta('suposiciones', 'decides', T, 'A veces das por sabido algo que solo suponías. Suele pasar cuando la idea suena razonable.', pq); u.practica('supone'); }
      else if (s.aMal >= 2 && s.aMal > s.bMal) { u.carta('suposiciones', 'decides', T, 'A veces desconfías incluso de lo que sí está comprobado. Dudar sirve, hasta que te deja sin suelo.', pq); u.practica('desconfia'); }
      else if (s.aMal + s.bMal <= 2) u.carta('suposiciones', 'decides', T, 'Separas bien lo que sabes de lo que supones, aunque una idea suene razonable.', pq);
    }
    if (t.de[3] >= 2) {
      if ((t.misma || 0) >= 2) { u.carta('preguntas', 'decides', 'Cómo pones a prueba una idea', 'Al comprobar algo, a veces eliges una prueba que daría lo mismo en los dos casos. Tranquiliza, pero no aclara.', ['Te pasó ' + u.veces(t.misma) + ' en ' + t.de[3] + ' situaciones.']); u.practica('misma'); }
      else if (t.ok[3] / t.de[3] >= 0.75) u.carta('preguntas', 'decides', 'Cómo pones a prueba una idea', 'Encuentras la pregunta que de verdad separa dos explicaciones, en vez de la que solo tranquiliza.', ['La elegiste al primer intento ' + t.ok[3] + ' de ' + t.de[3] + '.']);
    }
    var de = (t.demas || 0) + (t.confirma || 0);
    if (t.de[4] >= 2 && de >= 2) { u.carta('conclusiones', 'decides', 'Hasta dónde llevas una conclusión', 'A veces concluyes un poco más de lo que los datos permiten. La respuesta suena bien, pero deja afuera otra explicación posible.', ['Te pasó ' + u.veces(de) + ' en ' + t.de[4] + ' situaciones.']); u.practica('demas'); }
    else if (t.de[4] >= 2 && t.ok[4] / t.de[4] >= 0.75) u.carta('conclusiones', 'decides', 'Hasta dónde llevas una conclusión', 'Cuando varios datos chocan, concluyes solo lo que se puede asegurar. No rellenas lo que falta.', ['Lo hiciste al primer intento ' + t.ok[4] + ' de ' + t.de[4] + '.']);
  } });
if (typeof module !== 'undefined' && module.exports) module.exports = H;
})(this);

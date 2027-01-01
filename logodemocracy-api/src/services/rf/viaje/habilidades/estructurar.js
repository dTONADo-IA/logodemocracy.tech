/* Habilidad: entender para qué sirve cada parte dentro de un todo. Sirve para máquinas, textos, grupos o costumbres. */
(function (raiz) {
'use strict';
var C = typeof module !== 'undefined' && module.exports ? require('../contenido') : raiz.Contenido;
var H = C.habilidad({ id: 'estructurar', nombre: 'Cómo entiendes para qué sirve cada parte', al: 'Al entender cómo está armado algo', entrena: 'entender para qué sirve cada parte',
  nivel: ['', 'notar qué trabajo hace una parte', 'separar cómo es una parte de lo que hace', 'elegir la prueba que muestra para qué sirve', 'deducir una parte a partir de las otras', 'armar un conjunto en que cada parte cumple su trabajo'],
  pide: ['', 'Notar el trabajo de una parte', 'Separar cómo es de lo que hace', 'Elegir la prueba que lo muestra', 'Deducir una parte desde las otras', 'Armar un conjunto que funcione'],
  noSe: 'Te vi entender cómo están armadas las cosas, en un viaje corto. No sé si te pasa lo mismo con un texto largo, ni con algo que te importa de verdad.',
  formas: [null,
    { ejemplo: 'El asa de una taza no guarda el café. Sin ella te quemas. Ese es su trabajo.', analogia: 'Piensa en un equipo: hay quien nunca hace goles, y sin esa persona nadie los hace. ¿Qué hace posible esta parte?', principio: 'Una parte se entiende por lo que cambia en el conjunto cuando ella actúa.', secuencia: 'Uno: mira cuándo actúa. Dos: mira qué cambia en ese momento. Tres: pregunta a quién le sirve ese cambio.' },
    { ejemplo: '«El cinturón es negro» cuenta cómo es. «El cinturón te sujeta» cuenta qué hace.', analogia: 'Es la diferencia entre la foto de una persona y su trabajo. Una muestra cómo se ve; lo otro, qué aporta.', principio: 'Cómo es se ve en la parte sola. Lo que hace se nota en otra cosa.', secuencia: 'Uno: lee la frase. Dos: pregunta si habla de la parte o de un efecto en algo más. Tres: si hay efecto, es su trabajo.' },
    { ejemplo: 'Para saber qué hace un interruptor no lo miras: lo mueves y ves qué se apaga.', analogia: 'Es como sacar una palabra de una frase: si sigue diciendo lo mismo, sobraba.', principio: 'El trabajo de una parte se nota cuando falta.', secuencia: 'Uno: imagina el conjunto sin esa parte. Dos: pregunta qué se perdería. Tres: elige la prueba que te deja ver esa pérdida.' },
    { ejemplo: 'Si no sale agua en la cocina ni en el baño, no revises las dos llaves: mira el caño que comparten.', analogia: 'Es como un grupo de amigos: lo que hacen dos te dice dónde está el tercero.', principio: 'Las partes se explican unas a otras. Lo que funciona te dice tanto como lo que falla.', secuencia: 'Uno: parte por lo que sabes con seguridad. Dos: mira qué otra parte depende de eso. Tres: sigue la cadena hasta la pregunta.' },
    { ejemplo: 'En una mochila pequeña, primero va lo que no puede faltar. Lo demás entra si queda espacio.', analogia: 'Es como cocinar: el orden y la medida importan tanto como los ingredientes.', principio: 'Un conjunto funciona cuando cada trabajo necesario tiene quien lo haga.', secuencia: 'Uno: anota qué trabajos hay que cubrir. Dos: pon primero la única parte que puede hacer uno de ellos. Tres: completa con lo que falta.' }],
  practica: {
    describe: 'Cuando algo te parezca un adorno, pregúntate qué pasaría si lo quitaran.',
    inventa: 'Antes de decir para qué sirve algo, di primero cómo es y qué hace, en ese orden.',
    misma: 'Para entender una parte, imagina el conjunto sin ella. Si nada cambia, busca otra prueba.',
    parte: 'Cuando algo falle, mira primero qué sigue funcionando. Ahí suele estar la respuesta.',
    n1: 'Elige un objeto de tu cocina y busca qué trabajo hace su parte más discreta.', n2: 'Describe una regla de tu trabajo en dos frases: cómo es y qué hace.',
    n3: 'Quita una frase de un mensaje antes de enviarlo. Si dice lo mismo, déjala fuera.', n4: 'La próxima vez que algo falle, anota tres cosas que sí funcionan y qué comparten.',
    n5: 'Antes de organizar algo, anota qué trabajos hay que cubrir y quién hace cada uno.' },
  cartas: function (u) {
    var s = u.separa(), t = u.errores();
    if (s.a + s.b >= 8) {
      var pq = ['De ' + s.a + ' frases que contaban cómo era algo, tomaste ' + s.aMal + ' por su trabajo.' + (s.ejA ? ' Por ejemplo, «' + s.ejA + '».' : ''), 'De ' + s.b + ' que contaban su trabajo, tomaste ' + s.bMal + ' por descripción.' + (s.ejB ? ' Por ejemplo, «' + s.ejB + '».' : '')], T = 'Cómo es y para qué está';
      if (s.bMal >= 2 && s.bMal > s.aMal) { u.carta('funcion', 'decides', T, 'A veces te quedas con la descripción y se te escapa el trabajo que esa parte está haciendo.', pq); u.practica('describe'); }
      else if (s.aMal >= 2 && s.aMal > s.bMal) { u.carta('funcion', 'decides', T, 'A veces le atribuyes un propósito a algo que solo es así. No todo está puesto por una razón.', pq); u.practica('inventa'); }
      else if (s.aMal + s.bMal <= 1) u.carta('funcion', 'decides', T, 'Distingues bien entre cómo es una parte y el trabajo que hace.', pq);
    }
    if (t.de[3] >= 2) {
      if ((t.misma || 0) >= 2) { u.carta('quitar', 'decides', 'Cómo descubres para qué sirve algo', 'A veces eliges una prueba que describe la parte, pero no muestra qué se perdería sin ella.', ['Te pasó ' + u.veces(t.misma) + ' en ' + t.de[3] + ' situaciones.']); u.practica('misma'); }
      else if (t.ok[3] === t.de[3]) u.carta('quitar', 'decides', 'Cómo descubres para qué sirve algo', 'Para entender una parte, piensas en el conjunto sin ella. Es la prueba que más muestra.', ['La elegiste al primer intento ' + t.ok[3] + ' de ' + t.de[3] + '.']);
    }
    if (t.de[4] >= 2 && (t.parte || 0) + (t.demas || 0) >= 2) { u.carta('relaciones', 'decides', 'Cómo usas unas partes para entender otras', (t.parte || 0) >= (t.demas || 0) ? 'A veces miras la parte sola, cuando la respuesta estaba en lo que la une con las otras.' : 'A veces agregas algo que las partes no dicen. La explicación suena bien, pero nadie la mostró.', ['Te pasó ' + u.veces((t.parte || 0) + (t.demas || 0)) + ' en ' + t.de[4] + ' situaciones.']); u.practica('parte'); }
  } });
if (typeof module !== 'undefined' && module.exports) module.exports = H;
})(this);

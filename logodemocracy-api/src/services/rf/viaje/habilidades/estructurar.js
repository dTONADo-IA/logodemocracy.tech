/* Habilidad: entender para qué sirve cada parte dentro de un todo. Sirve para máquinas, textos, grupos o costumbres. */
(function (raiz) {
'use strict';
var C = typeof module !== 'undefined' && module.exports ? require('../contenido') : raiz.Contenido;
var H = C.habilidad({ id: 'estructurar', nombre: 'Cómo entiendes para qué sirve cada parte', al: 'Al entender cómo está armado algo', entrena: 'entender para qué sirve cada parte',
  nivel: ['', 'notar para qué sirve una parte de algo', 'separar cómo es una cosa de para qué sirve', 'descubrir para qué sirve una parte imaginando que falta', 'entender una parte mirando cómo funcionan las demás', 'organizar algo para que cada parte cumpla su función'],
  pide: ['', 'Notar el trabajo de una parte', 'Separar cómo es de lo que hace', 'Elegir la prueba que lo muestra', 'Deducir una parte desde las otras', 'Armar un conjunto que funcione'],
  noSe: 'Te vi entender cómo están armadas las cosas dentro de una historia. No sé si te pasa lo mismo con un texto largo, ni con algo que te importa de verdad.',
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
      var pq = [u.cuenta(s.a, s.aMal, 'frases que decían cómo es algo', 'creíste que ~ decían para qué sirve', s.ejA), u.cuenta(s.b, s.bMal, 'frases que decían para qué sirve algo', 'creíste que ~ solo decían cómo es', s.ejB)], T = 'Cómo es algo y para qué sirve';
      if (s.bMal >= 2 && s.bMal > s.aMal) { u.carta('funcion', 'decides', T, 'A veces ves cómo es algo, pero se te escapa para qué sirve.', pq); u.practica('describe'); }
      else if (s.aMal >= 2 && s.aMal > s.bMal) { u.carta('funcion', 'decides', T, 'A veces le buscas una función a algo que no la tiene. No todo está puesto por una razón.', pq); u.practica('inventa'); }
      else if (s.aMal + s.bMal <= 2) u.carta('funcion', 'decides', T, 'Distingues bien entre cómo es algo y para qué sirve.', pq);
    }
    if (t.de[3] >= 2) {
      if ((t.misma || 0) >= 2) { u.carta('quitar', 'decides', 'Cómo descubres para qué sirve algo', 'Para saber para qué sirve algo, a veces miras cómo es. Te ayudaría más imaginar qué pasaría si no estuviera.', ['Te pasó ' + u.veces(t.misma) + ' en ' + t.de[3] + ' situaciones.']); u.practica('misma'); }
      else if (t.ok[3] / t.de[3] >= 0.75) u.carta('quitar', 'decides', 'Cómo descubres para qué sirve algo', 'Para saber para qué sirve algo, imaginas qué pasaría si no estuviera. Es una buena manera de descubrirlo.', ['Lo lograste al primer intento ' + t.ok[3] + ' de ' + t.de[3] + ' veces.']);
    }
    if (t.de[4] >= 2 && (t.parte || 0) + (t.demas || 0) >= 2) { u.carta('relaciones', 'decides', 'Cómo conectas unas partes con otras', (t.parte || 0) >= (t.demas || 0) ? 'A veces miras una parte sola, cuando la respuesta está en cómo se conecta con las demás.' : 'A veces agregas algo que los datos no dicen. La explicación suena bien, pero nada la confirma.', ['Te pasó ' + u.veces((t.parte || 0) + (t.demas || 0)) + ' en ' + t.de[4] + ' situaciones.']); u.practica('parte'); }
  } });
if (typeof module !== 'undefined' && module.exports) module.exports = H;
})(this);

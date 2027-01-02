/* Habilidad: explicar por qué pasa algo. Distinguir lo que coincide de lo que causa, y actuar sobre la causa. */
(function (raiz) {
'use strict';
var C = typeof module !== 'undefined' && module.exports ? require('../contenido') : raiz.Contenido;
var H = C.habilidad({ id: 'causas', nombre: 'Cómo explicas por qué pasa algo', al: 'Al buscar por qué pasa algo', entrena: 'encontrar la causa, y no al primer sospechoso',
  nivel: ['', 'notar qué fue distinto justo antes de un problema', 'distinguir una coincidencia de una causa', 'comprobar si algo es de verdad la causa de un problema', 'deducir la causa de un problema con los datos que tienes', 'resolver la causa de un problema sin crear otro'],
  pide: ['', 'Notar qué fue distinto', 'Separar lo que coincide de lo que explica', 'Elegir la prueba que muestra la causa', 'Deducir la causa desde los datos', 'Actuar sobre la causa'],
  noSe: 'Te vi buscar causas en una historia, donde siempre había una respuesta. Fuera de aquí casi todo tiene varias causas a la vez, y eso todavía no lo vi.',
  formas: [null,
    { ejemplo: 'Si un pan salió distinto, no revises lo que haces siempre. Revisa la harina nueva.', analogia: 'Es como esos dibujos en que hay que encontrar la diferencia: lo igual no cuenta.', principio: 'Lo que cambió se busca cerca de lo que fue distinto, no de lo que pasa siempre.', secuencia: 'Uno: anota lo que había. Dos: tacha lo que pasa siempre. Tres: mira lo que queda.' },
    { ejemplo: '«Canta el gallo y sale el sol» cuenta dos cosas juntas. «El calor evapora el agua» dice cómo una lleva a la otra.', analogia: 'Es la diferencia entre dos personas que viajan en el mismo bus y una que lleva a la otra de la mano.', principio: 'Coincidir es estar juntos. Explicar es mostrar el camino de una cosa a la otra.', secuencia: 'Uno: lee la frase. Dos: pregunta si dice cómo una cosa produce la otra. Tres: si no lo dice, solo coinciden.' },
    { ejemplo: 'Para saber si te cae mal la leche, no dejas de comer: dejas solo la leche unos días.', analogia: 'Es como probar llaves: cambias una a la vez, o nunca sabrás cuál abrió.', principio: 'Cambia una sola cosa y deja igual todo lo demás.', secuencia: 'Uno: imagina qué verías si es la causa. Dos: imagina qué verías si no lo es. Tres: elige la prueba en que esas dos cosas se ven distintas.' },
    { ejemplo: 'Si tose quien fuma y quien no, el cigarro no explica todas las toses.', analogia: 'Es como un detective: sirve tanto saber quién estaba como saber quién no estaba.', principio: 'Busca el caso en que una sospechosa estuvo sola. Ahí se decide.', secuencia: 'Uno: mira cada caso por separado. Dos: busca cuándo pasó sin una de las causas. Tres: descarta la que no hacía falta.' },
    { ejemplo: 'Poner un balde salva el piso. Arreglar la gotera evita el próximo balde.', analogia: 'Es como el agua en una casa: se corta en la llave de paso, no secando cada pieza.', principio: 'Actúa donde nace el problema y revisa a quién más toca el cambio.', secuencia: 'Uno: separa lo que arregla el efecto de lo que arregla la causa. Dos: mira quién depende de eso. Tres: elige lo que cumple todo.' }],
  practica: {
    antes: 'Cuando digas «fue por eso», pregunta si lo mismo habría pasado sin eso.', misma: 'Antes de probar algo, di qué verías si tienes razón y qué verías si no. Si es lo mismo, busca otra prueba.',
    una: 'Cuando dos cosas pasen siempre juntas, busca una tercera que pueda producir las dos.',
    n1: 'La próxima vez que algo falle en tu casa, pregunta qué fue distinto ese día.', n2: 'Busca en las noticias un «por culpa de» y mira si explican cómo una cosa llevó a la otra.', n3: 'Prueba un cambio en tu rutina de a uno por vez, para saber cuál sirvió.',
    n4: 'Piensa en algo que siempre explicas igual y busca un caso en que pasó sin esa causa.', n5: 'Antes de arreglar algo, pregúntate si estás secando el piso o cerrando la llave.' },
  cartas: function (u) {
    var s = u.separa(), t = u.errores();
    if (s.a + s.b >= 8) {
      var pq = [u.cuenta(s.a, s.aMal, 'coincidencias', 'tomaste ~ como causas', s.ejA), u.cuenta(s.b, s.bMal, 'causas', 'tomaste ~ como coincidencias', s.ejB)], T = 'Coincidencia o causa';
      if (s.aMal >= 2 && s.aMal > s.bMal) { u.carta('coincide', 'decides', T, 'A veces crees que una cosa causó la otra, cuando solo pasaron al mismo tiempo.', pq); u.practica('antes'); }
      else if (s.aMal + s.bMal <= 2) u.carta('coincide', 'decides', T, 'Distingues bien cuándo dos cosas solo pasan al mismo tiempo y cuándo una causa la otra.', pq);
    }
    if (t.de[3] >= 2) {
      if ((t.misma || 0) >= 2) { u.carta('prueba', 'decides', 'Cómo pones a prueba una causa', 'A veces, para comprobar algo, eliges una prueba que daría el mismo resultado si tienes razón o si no. Así no sales de la duda.', ['Te pasó ' + u.veces(t.misma) + ' en ' + t.de[3] + ' situaciones.']); u.practica('misma'); }
      else if (t.ok[3] / t.de[3] >= 0.75) u.carta('prueba', 'decides', 'Cómo pones a prueba una causa', 'Para saber qué causa algo, cambias una sola cosa y dejas igual lo demás. Es una buena manera de averiguarlo.', ['Lo lograste al primer intento ' + t.ok[3] + ' de ' + t.de[3] + ' veces.']);
    }
    if (t.de[4] >= 2 && (t.una || 0) >= 2) { u.carta('sola', 'decides', 'Cuántas causas buscas', 'A veces crees que una cosa causa la otra, cuando había una tercera que causaba las dos.', ['Te pasó ' + u.veces(t.una) + ' en ' + t.de[4] + ' situaciones.']); u.practica('una'); }
  } });
if (typeof module !== 'undefined' && module.exports) module.exports = H;
})(this);

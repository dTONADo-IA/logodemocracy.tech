/* Habilidad: ponerse en el lugar de otro. No es estar de acuerdo: es saber qué ve, qué sabe y qué busca la otra persona. */
(function (raiz) {
'use strict';
var C = typeof module !== 'undefined' && module.exports ? require('../contenido') : raiz.Contenido;
var H = C.habilidad({ id: 'perspectiva', nombre: 'Cómo te pones en el lugar de otro', al: 'Al ponerte en el lugar de otro', entrena: 'ver lo mismo desde el lugar de otro',
  nivel: ['', 'notar qué puede saber la otra persona y qué no', 'separar lo que alguien dijo de lo que tú oíste', 'elegir la pregunta que deja ver cómo lo mira el otro', 'deducir qué haría alguien desde lo que sabe', 'proponer algo que sirva a los dos'],
  pide: ['', 'Notar qué sabe el otro', 'Separar lo que dijo de lo que oíste', 'Elegir la pregunta que lo deja explicarse', 'Deducir qué haría desde lo que sabe', 'Proponer algo que sirva a los dos'],
  noSe: 'Te vi ponerte en el lugar de otros dentro de una historia. Hacerlo con alguien que te enoja de verdad es otra cosa, y eso todavía no lo vi.',
  formas: [null,
    { ejemplo: 'Le dices a un turista «dobla donde estaba la panadería». Para él, esa panadería nunca existió.', analogia: 'Es como mirar una casa desde la calle y desde el patio: es la misma, y no se ve lo mismo.', principio: 'La otra persona solo cuenta con lo que vio, oyó o le dijeron.', secuencia: 'Uno: olvida por un momento lo que tú sabes. Dos: anota lo que llegó al otro. Tres: lo que no está en la lista, no lo sabe.' },
    { ejemplo: '«Llegaste a las nueve» es lo que dijo. «Me está retando» es lo que oíste.', analogia: 'Es como una carta y la voz con que la lees: la voz la pones tú.', principio: 'Lo que dijo se puede repetir con sus mismas palabras. Lo demás lo agregaste tú.', secuencia: 'Uno: busca la frase en lo que dijo. Dos: si está, lo dijo. Tres: si no está, es tu lectura.' },
    { ejemplo: '«¿Por qué me odias?» ya trae la respuesta. «¿Qué te pasó ayer?» la deja abierta.', analogia: 'Es como tocar una puerta en vez de empujarla.', principio: 'Una buena pregunta no da por hecho lo que quieres averiguar.', secuencia: 'Uno: mira si la pregunta ya acusa. Dos: mira si cambiaría la respuesta en cada caso. Tres: elige la que le deja espacio.' },
    { ejemplo: 'Quien no sabe que cambiaste la clave la va a escribir mal, y no es por torpeza.', analogia: 'Es como jugar ajedrez: no mueves según tu plan, sino según lo que el otro alcanza a ver.', principio: 'La gente actúa según lo que sabe y lo que busca, no según lo que sabes tú.', secuencia: 'Uno: qué sabe. Dos: qué busca, o qué regla sigue. Tres: qué haría alguien con solo eso.' },
    { ejemplo: 'Uno quiere silencio y el otro música: unos audífonos sirven a los dos.', analogia: 'Es como armar un viaje entre dos: no gana el mapa de uno, se busca la ruta que pasa por los dos.', principio: 'Parte por lo que cada uno necesita, no por lo que cada uno pidió.', secuencia: 'Uno: anota qué necesita el otro. Dos: tacha lo que solo te sirve a ti. Tres: mira si lo que queda también te sirve.' }],
  practica: {
    tuya: 'Antes de explicar algo, pregúntate qué sabes tú que la otra persona no tiene cómo saber.', mala: 'Cuando pienses «lo hizo a propósito», busca otra razón posible antes de responder.',
    oido: 'En la próxima discusión, repite la frase del otro con sus palabras antes de contestar.',
    n1: 'Cuéntale a alguien algo de tu trabajo y mira qué palabra no tenía cómo entender.', n2: 'Relee un mensaje que te molestó y subraya solo lo que dice.', n3: 'Cambia un «¿por qué hiciste eso?» por un «¿qué estabas buscando?».',
    n4: 'Piensa en una decisión que no entiendes y anota qué sabía esa persona en ese momento.', n5: 'Antes de proponer algo, di en voz alta qué gana el otro.' },
  cartas: function (u) {
    var s = u.separa(), t = u.errores(), de = t.de[3] + t.de[4];
    if (s.a + s.b >= 8) {
      var pq = ['De ' + s.b + ' frases que nadie dijo, tomaste ' + s.bMal + ' por dichas.' + (s.ejB ? ' Por ejemplo, «' + s.ejB + '».' : ''), 'De ' + s.a + ' que sí se dijeron, tomaste ' + s.aMal + ' por lectura tuya.'], T = 'Lo que dijo y lo que oíste';
      if (s.bMal >= 2 && s.bMal > s.aMal) { u.carta('oido', 'decides', T, 'A veces escuchas una intención que la otra persona no dijo.', pq); u.practica('oido'); }
      else if (s.aMal + s.bMal <= 1) u.carta('oido', 'decides', T, 'Distingues bien entre lo que alguien dijo y lo que tú le agregaste.', pq);
    }
    if (de >= 4 && (t.mala || 0) >= 2) { u.carta('intencion', 'decides', 'Qué supones del otro', 'Cuando falta información, a veces supones mala intención. Es humano, y conviene notarlo.', ['Te pasó ' + u.veces(t.mala) + ' en ' + de + ' situaciones.']); u.practica('mala'); }
    else if (de >= 4 && (t.tuya || 0) >= 2) { u.carta('intencion', 'decides', 'Qué supones del otro', 'A veces esperas que la otra persona sepa lo que solo sabes tú.', ['Te pasó ' + u.veces(t.tuya) + ' en ' + de + ' situaciones.']); u.practica('tuya'); }
    else if (de >= 4 && t.ok[3] + t.ok[4] === de) u.carta('intencion', 'decides', 'Qué supones del otro', 'Partes por lo que la otra persona sabe y busca, y no por lo que tú harías.', ['Acertaste al primer intento ' + de + ' de ' + de + '.']);
  } });
if (typeof module !== 'undefined' && module.exports) module.exports = H;
})(this);

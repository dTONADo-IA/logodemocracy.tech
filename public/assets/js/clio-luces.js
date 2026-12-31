/* Clío · Las luces de la conclusión (30 de diciembre de 2026)
   Cada frase que escribió la persona lleva una luz, una razón corta y la cita de la pieza. La luz siempre va con su palabra: no depende del color.
   La usan la investigación rápida (clio-fichas.js) y la investigación a fondo (clio-ia.js). Las reglas están en services/clio/semaforo.js. */
window.ClioLuces = (function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var NOMBRE = { verde: 'Verde', amarilla: 'Amarilla', gris: 'Gris', roja: 'Roja', sin: 'Sin revisar' };
  var DICE = { cuenta: 'La cuenta sale con los números de tu pieza:', dice: 'Una de tus piezas parece decirlo. Compáralas.', fuera: 'Lo dice una pieza que dejaste fuera.', cifra: 'El número o el sentido no calza con tu pieza.', distinto: 'Tu pieza habla de esto, pero dice algo distinto.', parte: 'Una pieza tuya lo dice, salvo una parte.', quien: 'Revisa quién hizo qué: tu pieza lo cuenta al revés.', dicho: 'Tu pieza lo cuenta como algo que alguien dijo, denunció o propuso, no como un hecho.', otra: 'Dejaste fuera una pieza que habla de esto. Compárala.', mira: 'Una pieza habla de algo parecido. Compáralas.', nada: 'No encontré ninguna pieza que lo diga.', acusa: 'Ninguna de tus piezas dice esto:', culpa: 'Acusa a alguien, y ninguna de tus piezas lo dice:', sin: 'La IA no respondió. Prueba de nuevo en un minuto.' };
  function dato(x) { return x && x.copia ? '<p class="cz-cita"><small>Tu fuente dice</small> <span data-no-i18n lang="es">«' + esc(x.copia.replace(/[«»]/g, '')) + '»</span> <span class="cz-de" data-no-i18n>' + esc(x.medio + (x.fecha ? ', ' + x.fecha : '')) + '</span></p>' : ''; }
  // boton(x): lo que cada pantalla quiera poner bajo la luz (ver la pieza, ponerla en el puzzle).
  function una(x, boton) {
    var q = x.contra ? '<p><span>Tú escribes</span> <b data-no-i18n>«' + esc(x.contra.mia) + '»</b> <span>y la pieza dice</span> <b data-no-i18n>«' + esc(x.contra.suya) + '»</b>.</p>' : '';
    return '<li class="cz cz--' + x.luz + '"><p class="cz-tu"><small>Tú escribes</small> <span data-no-i18n>«' + esc(x.dice) + '»</span></p><p class="cz-luz"><b>' + NOMBRE[x.luz] + '</b> <span>' + DICE[x.tipo] + '</span>' + (x.cuenta ? ' <b data-no-i18n>' + esc(x.cuenta) + '</b>' : '') + (x.cuida && x.cuida.length ? ' <b data-no-i18n>«' + x.cuida.map(esc).join('», «') + '»</b>' : '') + '</p>' + (x.alguien ? '<p class="cz-pide"><b>Dices que alguien hizo algo, y ninguna de tus piezas lo dice.</b> <span>Así no puede ir, ni como opinión: escribir «yo creo que» no cambia lo que dices de esa persona o institución.</span></p>' : '') + dato(x) + q +
      (x.ademas ? '<p><b data-no-i18n>«' + esc(x.ademas.palabra) + '»</b> <span>está en una pieza que dejaste fuera:</span></p>' + dato(x.ademas) : '') +
      '<div class="pe-pie">' + (boton ? boton(x) : '') + (x.luz === 'verde' || x.resuelta ? '' : '<button type="button" class="ca-more rf-pide" data-rf-pide="' + esc(paraRey(x)) + '">Conversarlo con el Rey Filósofo</button>') + '</div></li>';
  }
  function paraRey(x) { return NOMBRE[x.luz] + ': «' + x.dice + '». ' + DICE[x.tipo] + (x.cuida && x.cuida.length ? ' «' + x.cuida.join('», «') + '».' : '') + (x.copia ? ' La pieza (' + x.medio + ') dice: «' + x.copia + '».' : ''); }
  // fila: cómo se muestran las frases. En la investigación rápida van hacia el lado; en la larga, una bajo otra.
  function lista(l, dudas, boton, fila) {
    return (l.length ? '<details class="cz-que"><summary>Qué significa cada luz</summary><p><b>Verde</b> <span>el motor encontró una pieza que parece decir lo mismo. Puede equivocarse, así que la comparas tú. Y aunque calce, no prueba que sea verdad: prueba que tienes de dónde sacarlo.</span></p><p><b>Amarilla</b> <span>mira esto: tu pieza dice algo distinto, o lo dice una que dejaste fuera.</span></p><p><b>Gris</b> <span>no encontré ninguna pieza que lo diga. No significa que sea falso: busca de dónde sacarlo o dilo como opinión tuya. Si dice que alguien hizo algo, necesita una fuente.</span></p><p><b>Roja</b> <span>acusa a alguien de un delito o de engañar, y ninguna pieza lo dice. Así no se puede publicar desde Clío.</span></p></details>' + (fila ? fila(l.map(function (x) { return una(x, boton).replace(/^<li class="([^"]+)">/, '<li><div class="$1">').replace(/<\/li>$/, '</div></li>'); })) : '<ul class="cz-l">' + l.map(function (x) { return una(x, boton); }).join('') + '</ul>') : '') +
      (dudas ? '<p class="pe-nota">Lo que planteas como duda o como algo que debería hacerse no lleva luz: eso es tuyo.</p>' : '');
  }
  /* ---------- la segunda lectura: la IA solo levanta dudas ---------- */
  function dudas(l, boton) {
    if (l === null || l === undefined) return '<p class="pe-nota">La inteligencia artificial no pudo hacer la segunda lectura ahora. Nadie más ha dudado de tu texto: léelo otra vez con calma.</p>';
    if (!l.length) return '<p class="pe-nota">La inteligencia artificial no encontró nada que preguntarte. Eso no significa que esté todo bien.</p>';
    return '<ul class="cz-dudas">' + l.map(function (d, i) { return '<li><p class="cz-tu" data-no-i18n>«' + esc(d.dice) + '»</p><p class="cz-duda" data-no-i18n lang="es">' + esc(d.duda) + '</p><p class="cz-cita"><span data-no-i18n lang="es">«' + esc(d.cita) + '»</span> <span class="cz-de" data-no-i18n>' + esc(d.medio) + '</span></p>' + (d.sugiere ? '<p><span>Podrías escribir:</span> <b data-no-i18n lang="es">«' + esc(d.sugiere) + '»</b></p>' : '') + '<div class="pe-pie">' + (boton ? boton(d, i) : '') + '</div></li>'; }).join('') + '</ul>';
  }
  return { dudas: dudas, lista: lista, paraRey: paraRey, DICE: DICE };
})();

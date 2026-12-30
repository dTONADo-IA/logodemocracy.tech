/* Clío · El equipo: un motor, una inteligencia artificial y tú (30 de diciembre de 2026)
   Rodrigo pidió contar siempre cómo se reparte el trabajo: quien entiende su parte la hace bien.
   Se cuenta en pedacitos: una vez completo, y después una línea en cada paso. Aquí no hay IA ni llamadas al servidor. */
window.ClioEquipo = (function () {
  'use strict';
  var VISTO = 'clio-equipo-visto';
  var TRES = [
    ['motor', 'El motor determinista', 'Es un programa de reglas fijas, como una calculadora: con los mismos datos, da siempre el mismo resultado.', 'Compara fechas, cifras, nombres y citas.', 'No entiende lo que lee.'],
    ['ia', 'La inteligencia artificial', 'Entiende el lenguaje, relaciona y sugiere.', 'Te hace preguntas y te muestra dudas.', 'Puede equivocarse con mucha seguridad.'],
    ['tu', 'Tú', 'Conoces el lugar y a la gente, y sabes por qué te importa.', 'Eliges, concluyes y decides qué publicar.', 'Es la parte que nadie más puede hacer.']];
  function tres() { return '<ul class="eq-tres">' + TRES.map(function (x) { return '<li class="eq--' + x[0] + '"><h3>' + x[1] + '</h3><p>' + x[2] + '</p><p><b>' + x[3] + '</b></p><p>' + x[4] + '</p></li>'; }).join('') + '</ul>'; }
  function visto() { try { return !!localStorage.getItem(VISTO); } catch (e) { return false; } }
  // La primera vez va abierto. Después queda a mano, cerrado.
  function intro() { return '<details class="eq"' + (visto() ? '' : ' open') + '><summary>Eres parte de un equipo de tres</summary><p>Tú propones. El motor comprueba. La inteligencia artificial te hace dudar a tiempo.</p>' + tres() + '</details>'; }
  var NOMBRE = { motor: 'El motor', ia: 'La inteligencia artificial', tu: 'Tu parte' };
  // Una línea por paso: qué hizo el equipo y por qué ahora hace falta la persona.
  function turno(quien, t) { return '<p class="eq-turno eq--' + quien + '"><b>' + NOMBRE[quien] + '</b> <span>' + t + '</span></p>'; }
  document.addEventListener('toggle', function (x) { if (x.target.classList && x.target.classList.contains('eq') && !x.target.open) try { localStorage.setItem(VISTO, '1'); } catch (e) {} }, true);
  return { intro: intro, turno: turno, tres: tres };
})();

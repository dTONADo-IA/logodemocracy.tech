/* Los viajes que existen, en el orden en que se juegan, y las habilidades que entrenan.
   Es la única lista que hay que tocar para sumar uno. */
(function (raiz) {
  var lista = { viajes: ['ulises', 'telar', 'segundos', 'frecuencia'], habilidades: ['examinar', 'estructurar', 'causas', 'perspectiva'] };
  if (typeof module !== 'undefined' && module.exports) module.exports = lista; else raiz.ViajesLista = lista;
})(this);

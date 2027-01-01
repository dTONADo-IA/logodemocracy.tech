/* =========================================================
   Clío · Países que se pueden investigar
   Los 193 Estados miembros de Naciones Unidas, sus dos Estados observadores, Kosovo y Taiwán (código ISO de dos letras).
   El nombre lo da el navegador o Node en el idioma pedido: aquí no se escribe ninguno.
   Lo usan la pantalla (window.LDPaises) y el servidor (require).
   ========================================================= */
(function (raiz, crear) { if (typeof module === 'object' && module.exports) module.exports = crear(); else raiz.LDPaises = crear(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var BASE = 'CL';
  var CODIGOS = ('AF AL DE AD AO AG SA DZ AR AM AU AT AZ BS BD BB BH BE BZ BJ BY BO BA BW BR BN BG BF BI BT CV KH CM CA QA TD CL CN CY CO KM KP KR CI CR HR CU DK DM EC EG SV AE ER SK SI ES US EE ET PH FI FJ FR ' +
    'GA GM GE GH GD GR GT GN GQ GW GY HT HN HU IN ID IQ IR IE IS MH SB IL IT JM JP JO KZ KE KG KI KW LA LS LV LB LR LY LI LT LU MK MG MY MW MV ML MT MA MU MR MX FM MD MC MN ME MZ MM NA NR NP NI NE NG NO NZ OM NL ' +
    'PK PW PA PG PY PE PL PT GB SY CF CZ CG CD DO RO RW RU WS KN SM VC LC ST SN RS SC SL SG SO LK ZA SD SS SE CH SR TH TZ TJ TL TG TO TT TN TM TR TV UA UG UY UZ VU VE VN YE DJ ZM ZW SZ VA PS XK TW').split(' ');
  // Los países conectados a Clío, por continente y región. Un país nuevo se agrega aquí y en su paquete de fuentes.
  var LUGARES = [['america', 'América', [['norte', 'América del Norte', ['US']], ['sur', 'América del Sur', ['AR', 'BR', 'CL', 'CO', 'EC', 'PY', 'PE', 'UY', 'VE']], ['caribe', 'Centroamérica y el Caribe', ['DO']]]], ['europa', 'Europa', [['euronorte', 'Europa del Norte', ['GB']], ['eurooeste', 'Europa Occidental', ['FR']], ['eurosur', 'Europa del Sur', ['ES']]]], ['oceania', 'Oceanía', [['anz', 'Australia y Nueva Zelanda', ['AU']]]]];
  function valido(p) { return CODIGOS.indexOf(p) >= 0; }
  function nombre(p, idioma) {
    try { return new Intl.DisplayNames([idioma || 'es', 'es'], { type: 'region' }).of(p) || p; } catch (e) { return p; }
  }
  function lista(idioma) {
    return CODIGOS.map(function (p) { return { id: p, nombre: nombre(p, idioma) }; }).sort(function (a, b) { return a.nombre.localeCompare(b.nombre, idioma || 'es'); });
  }
  return { BASE: BASE, LUGARES: LUGARES, CODIGOS: CODIGOS, valido: valido, nombre: nombre, lista: lista, de: function (p) { return valido(p) ? p : BASE; } };
});

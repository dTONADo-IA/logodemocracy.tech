/* Céfiro · Los conflictos que se ofrecen en la lista. Quien busca otro lo explica con sus palabras (entender.js).
   Recientes: los países donde más personas murieron en combate en 2024, según UCDP (Banco Mundial, VC.BTL.DETH, revisado el 1 de enero de 2027). Los ordena esa cifra, no el equipo.
   Históricos: propuestos para que el equipo los revise. Van de todas las regiones, e incluyen guerras que terminaron con un acuerdo y una que se evitó.
   anclas: con una basta para saber que un texto habla de este conflicto. «*» vale por cualquier final. Un texto también sirve si nombra a dos de las partes. */
'use strict';
const c = (id, nombre, partes, es, en, anclas = [], desde = 0, hasta = 0) => ({ id, nombre, partes: partes.split(' '), busca: { es, en }, anclas, desde, hasta });
const RECIENTES = [
  c('ucrania', 'Rusia y Ucrania', 'RU UA', 'guerra Rusia Ucrania', 'Russia Ukraine war', ['guerra de ucrania', 'guerra en ucrania', 'ukraine war', 'war in ukraine'], 2014),
  c('gaza', 'Israel y Palestina', 'IL PS', 'guerra Israel Palestina Gaza', 'Israel Palestine Gaza war', ['gaza', 'cisjordania', 'west bank', 'hamas', 'israeli palestinian', 'israeli palestino', 'palestino israeli'], 1948),
  c('sudan', 'Sudán', 'SD', 'guerra Sudán', 'Sudan war', ['darfur', 'jartum', 'khartoum'], 2023),
  c('libano', 'Israel y Líbano', 'IL LB', 'guerra Israel Líbano Hezbolá', 'Israel Lebanon Hezbollah war', ['hezbola*', 'hizbula'], 1978),
  c('etiopia', 'Etiopía', 'ET', 'guerra Etiopía Tigray Amhara', 'Ethiopia Tigray Amhara war', ['tigray', 'amhara'], 2020),
  c('siria', 'Siria', 'SY', 'guerra Siria', 'Syria war', ['damasco', 'damascus'], 2011),
  c('myanmar', 'Myanmar', 'MM', 'guerra civil Myanmar Birmania', 'Myanmar civil war', ['rohin*'], 2021),
  c('somalia', 'Somalia', 'SO', 'guerra Somalia', 'Somalia war Al-Shabaab', ['al shabaab', 'mogadis*'], 1991),
  c('sahel', 'El Sahel: Burkina Faso, Malí y Níger', 'BF ML NE', 'conflicto Sahel Burkina Faso Mali Níger', 'Sahel conflict Burkina Faso Mali Niger', ['sahel'], 2012),
  c('pakistan', 'Pakistán y Afganistán', 'PK AF', 'conflicto Pakistán Afganistán talibanes', 'Pakistan Afghanistan Taliban conflict', ['taliban*', 'khyber*', 'baluch*', 'baloch*'], 2007),
  c('nigeria', 'Nigeria', 'NG', 'conflicto Nigeria Boko Haram', 'Nigeria Boko Haram conflict', ['boko haram', 'iswap'], 2009),
  c('congo', 'El este del Congo', 'CD RW', 'guerra Congo M23 Ruanda', 'Congo M23 Rwanda war', ['m23', 'kivu', 'goma'], 1996),
  c('yemen', 'Yemen', 'YE', 'guerra Yemen', 'Yemen war Houthi', ['huti*', 'huthi*', 'houthi*'], 2014),
  c('cachemira', 'India y Pakistán, por Cachemira', 'IN PK', 'conflicto India Pakistán Cachemira', 'India Pakistan Kashmir conflict', ['cachemira', 'kashmir'], 1947)
];
const HISTORICOS = [
  c('pacifico', 'Guerra del Pacífico', 'CL PE BO', 'guerra del Pacífico Chile Perú Bolivia 1879', 'War of the Pacific Chile Peru Bolivia', ['guerra del pacifico', 'war of the pacific'], 1879, 1884),
  c('primera', 'Primera Guerra Mundial', 'DE AT HU TR FR GB RU IT RS US', 'Primera Guerra Mundial', 'First World War', ['primera guerra mundial', 'first world war', 'world war i', 'gran guerra', 'versalles', 'versailles'], 1914, 1918),
  c('chaco', 'Guerra del Chaco', 'BO PY', 'guerra del Chaco Bolivia Paraguay', 'Chaco War Bolivia Paraguay', ['guerra del chaco', 'chaco war'], 1932, 1935),
  c('espana', 'Guerra civil española', 'ES', 'guerra civil española', 'Spanish Civil War', ['guerra civil espanola', 'spanish civil war', 'franquis*'], 1936, 1939),
  c('segunda', 'Segunda Guerra Mundial', 'DE IT JP GB FR PL RU CN US', 'Segunda Guerra Mundial', 'Second World War', ['segunda guerra mundial', 'second world war', 'world war ii', 'holocaust*', 'nazi*'], 1939, 1945),
  c('egipto', 'Egipto e Israel', 'EG IL', 'Egipto Israel paz Camp David guerra', 'Egypt Israel peace Camp David war', ['camp david', 'yom kippur'], 1948, 1979),
  c('corea', 'Guerra de Corea', 'KP KR US CN', 'guerra de Corea', 'Korean War', ['guerra de corea', 'korean war', 'korean armistice'], 1950, 1953),
  c('argelia', 'Guerra de Argelia', 'DZ FR', 'guerra de Argelia Francia independencia', 'Algerian War France independence', ['guerra de argelia', 'algerian war'], 1954, 1962),
  c('vietnam', 'Guerra de Vietnam', 'VN US', 'guerra de Vietnam', 'Vietnam War', ['guerra de vietnam', 'vietnam war'], 1955, 1975),
  c('guatemala', 'Guatemala', 'GT', 'guerra civil Guatemala conflicto armado acuerdos de paz', 'Guatemala civil war peace accords', ['guatemal*'], 1960, 1996),
  c('farc', 'Colombia y las FARC', 'CO', 'conflicto armado Colombia FARC acuerdo de paz', 'Colombia FARC conflict peace agreement', ['farc'], 1964, 2016),
  c('irlanda', 'Irlanda del Norte', 'GB IE', 'conflicto Irlanda del Norte Viernes Santo', 'Northern Ireland Troubles Good Friday Agreement', ['irlanda del norte', 'northern ireland', 'viernes santo', 'good friday'], 1968, 1998),
  c('mozambique', 'Mozambique', 'MZ', 'guerra civil Mozambique acuerdo de Roma', 'Mozambique civil war Rome peace accord', ['renamo', 'frelimo'], 1977, 1992),
  c('beagle', 'Chile y Argentina, la guerra que no ocurrió', 'CL AR', 'conflicto del Beagle Chile Argentina mediación', 'Beagle conflict Chile Argentina mediation', ['beagle'], 1977, 1984),
  c('salvador', 'El Salvador', 'SV', 'guerra civil El Salvador acuerdos de Chapultepec', 'El Salvador civil war peace accords', ['chapultepec', 'fmln'], 1980, 1992),
  c('iranirak', 'Irán e Irak', 'IR IQ', 'guerra Irán Irak 1980', 'Iran Iraq War 1980', ['guerra iran irak', 'iran iraq war'], 1980, 1988),
  c('malvinas', 'Guerra de las Malvinas (Falklands)', 'AR GB', 'guerra de las Malvinas', 'Falklands War', ['malvinas', 'falkland*'], 1982, 1982),
  c('bosnia', 'Bosnia', 'BA RS HR', 'guerra de Bosnia Dayton', 'Bosnian War Dayton agreement', ['bosni*', 'dayton', 'srebrenica'], 1992, 1995),
  c('ruanda', 'Genocidio en Ruanda', 'RW', 'genocidio Ruanda 1994', 'Rwanda genocide 1994', ['tutsi*', 'hutu*'], 1994, 1994),
  c('cenepa', 'Ecuador y Perú', 'EC PE', 'guerra del Cenepa Ecuador Perú acuerdo de paz', 'Cenepa War Ecuador Peru peace agreement', ['cenepa'], 1941, 1998),
  c('irak', 'Guerra de Irak', 'IQ US GB', 'guerra de Irak 2003 invasión', 'Iraq War 2003 invasion', ['guerra de irak', 'iraq war', 'invasion de irak', 'invasion of iraq'], 2003, 2011)
];
// Lo que se explica junto al nombre, cuando el nombre ya es parte del conflicto (nombres.js).
const NOTAS = { malvinas: 'Estas islas tienen dos nombres. Cada uno guarda una historia, y usar uno puede doler a quien usa el otro. Por eso Céfiro pone los dos.' };
const TODOS = new Map([...RECIENTES, ...HISTORICOS].map(x => [x.id, x]));
module.exports = { NOTAS, RECIENTES, HISTORICOS, de: id => TODOS.get(String(id)) || null, ANIO: 2024 };

/* Céfiro · Los lados de un conflicto: quiénes se enfrentan, para buscar la voz de cada uno y avisar si falta alguno.
   Entre países, los lados son los países (hasta cuatro). Dentro de un país, se nombran aquí los grupos: [id, nombre, cómo buscarlo en inglés, palabras que lo nombran].
   Escuchar a un lado no es darle la razón. Donde hubo un genocidio, o donde un grupo armado ataca sobre todo a civiles, no se habla de lados: sería poner al mismo nivel a quien mata y a quien muere. Por eso Ruanda, Somalia, Nigeria y el Sahel no están. */
'use strict';
const C = require('./config'), { nombra } = require('./paises'), { plano } = require('./texto');
const DENTRO = {
  sudan: [['ejercito', 'el ejército de Sudán', 'Sudanese army Burhan', ['ejercito*', 'army', 'saf', 'burhan', 'fuerzas armadas', 'armed forces', 'gobierno', 'government']], ['rsf', 'las Fuerzas de Apoyo Rápido', 'Rapid Support Forces RSF Hemedti', ['rsf', 'apoyo rapido', 'rapid support', 'hemedti', 'dagalo', 'paramilitar*']]],
  myanmar: [['junta', 'la junta militar', 'Myanmar junta', ['junta', 'militar*', 'military', 'tatmadaw', 'min aung hlaing']], ['resistencia', 'la resistencia y los grupos étnicos', 'Myanmar resistance National Unity Government', ['resisten*', 'resistance', 'national unity', 'nug', 'etnic*', 'ethnic*', 'arakan', 'kachin', 'karen', 'rebel*']]],
  yemen: [['gobierno', 'el gobierno reconocido por la ONU', 'Yemen government Presidential Council', ['gobierno', 'government', 'presidential council', 'aden']], ['huties', 'los hutíes', 'Houthi', ['huti*', 'huthi*', 'houthi*', 'ansar allah']]],
  farc: [['gobierno', 'el gobierno de Colombia', 'Colombia government Santos', ['gobierno', 'government', 'santos', 'estado colombiano']], ['farc', 'las FARC', 'FARC leaders Timochenko', ['farc', 'timochenko', 'londono', 'guerriller*', 'rebel*']]],
  espana: [['republica', 'la República', 'Spanish Republicans', ['republican*', 'republica']], ['sublevados', 'los sublevados', 'Franco Nationalists', ['franco', 'franquis*', 'sublevad*', 'nationalist*', 'bando nacional']]],
  guatemala: [['estado', 'el Estado de Guatemala', 'Guatemala government army', ['estado', 'ejercito*', 'army', 'gobierno', 'government']], ['urng', 'la guerrilla (URNG)', 'URNG guerrilla', ['urng', 'guerriller*', 'guerrilla*']]],
  irlanda: [['unionistas', 'el gobierno británico y los unionistas', 'British government unionists', ['unionis*', 'lealist*', 'loyalis*', 'british', 'britanic*', 'blair', 'trimble', 'paisley', 'dup']], ['republicanos', 'los republicanos irlandeses', 'Sinn Fein IRA republicans', ['ira', 'sinn fein', 'adams', 'mcguinness', 'republican*', 'nacionalista*', 'nationalist*']]],
  mozambique: [['frelimo', 'el gobierno de FRELIMO', 'FRELIMO Chissano', ['frelimo', 'chissano', 'gobierno', 'government']], ['renamo', 'RENAMO', 'RENAMO Dhlakama', ['renamo', 'dhlakama']]],
  salvador: [['gobierno', 'el gobierno de El Salvador', 'El Salvador government Cristiani', ['gobierno', 'government', 'cristiani', 'ejercito*', 'army']], ['fmln', 'el FMLN', 'FMLN guerrilla', ['fmln', 'guerriller*', 'guerrilla*', 'handal']]]
};
const SIN = new Set(['ruanda', 'somalia', 'nigeria', 'sahel']);
const esta = (t, l) => { const x = ' ' + plano(t) + ' '; return l.some(a => (a.endsWith('*') ? x.includes(' ' + a.slice(0, -1)) : x.includes(' ' + a + ' '))); };
function de(c) {
  if (SIN.has(c.id)) return []; if (DENTRO[c.id]) return DENTRO[c.id].map(([id, nombre, en, l]) => ({ id, nombre, en, nombra: t => esta(t, l) }));
  return c.partes.length > 1 && c.partes.length < 5 ? c.partes.map(id => ({ id, pais: true, nombre: C.NOMBRE.es(id), en: C.NOMBRE.en(id) + ' government', nombra: t => nombra(t, id) || (C.VOZ[id] || []).some(v => t.includes(v.nombre)) })) : [];
}
// El nombre de un lado para la persona: los países, en su idioma; los grupos, en español, y la página los traduce.
const publico = c => de(c).map(l => ({ id: l.id, pais: !!l.pais, nombre: l.pais ? C.suNombre(l.id) : l.nombre }));
module.exports = { de, publico, NOMBRES: Object.values(DENTRO).flat().map(x => x[1]) };

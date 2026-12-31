/* Clío · Decir que alguien hizo algo (31 de diciembre de 2026)
   El examen de la v30 mostró que una lista de palabras de acusar no tiene fin: «el dirigente se quedó con las cuotas», «el laboratorio cambió los resultados».
   Aquí no se mira qué palabra acusa. Se mira la forma: una persona o una institución que HACE algo. Si ninguna pieza lo dice, no se publica, ni siquiera como opinión:
   «yo creo que el dirigente se quedó con las cuotas» lo culpa igual. Una frase sobre cosas («la obra está casi lista») sí puede ir como opinión. */
'use strict';
const plano = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// Oficios, cargos e instituciones. No es una lista de delitos: es quién puede hacer algo.
const QUIEN = new RegExp('^(?:' + ['alcald\\w+', 'concejal\\w*', 'conse?jer[oa]s?', 'ministr[oa]s?', 'subsecretari[oa]s?', 'gobernador\\w*', 'delegad[oa]s?', 'president[ea]s?', 'expresident[ea]s?', 'exalcald\\w+', 'exministr[oa]s?', 'senador\\w*', 'diputad[oa]s?', 'parlamentari[oa]s?', 'candidat[oa]s?', 'juez', 'jueza', 'juec\\w+', 'fiscal\\w*', 'notari[oa]s?', 'perit[oa]s?', 'abogad[oa]s?', 'carabiner[oa]s?', 'policias?', 'militar\\w*', 'gendarm\\w+',
  'director\\w*', 'subdirector\\w*', 'gerent\\w+', 'jef[ea]s?', 'due[nñ][oa]s?', 'dirigent\\w+', 'tesorer[oa]s?', 'secretari[oa]s?', 'encargad[oa]s?', 'administrador\\w*', 'supervisor\\w*', 'inspector\\w*', 'fiscalizador\\w*', 'funcionari[oa]s?', 'emplead[oa]s?', 'trabajador\\w*', 'contratist\\w+', 'proveedor\\w*', 'asesor\\w*', 'empresari[oa]s?', 'representant\\w+', 'vocer[oa]s?', 'lider\\w*', 'socio?s?', 'accionist\\w+',
  'medic[oa]s?', 'doctor\\w*', 'enfermer[oa]s?', 'psicolog[oa]s?', 'profesor\\w*', 'docent\\w+', 'maestr[oa]s?', 'rector\\w*', 'decan[oa]s?', 'cura', 'sacerdot\\w+', 'pastor\\w*', 'obispo\\w*', 'periodist\\w+', 'ingenier[oa]s?', 'arquitect[oa]s?', 'constructor[ea]?s?', 'chofer\\w*', 'conductor\\w*', 'agricultor\\w*', 'ganader[oa]s?', 'pescador\\w*', 'mineros?', 'comerciant\\w+', 'vendedor\\w*', 'corredor\\w*', 'vecin[oa]s?', 'apoderad[oa]s?', 'estudiant\\w+', 'alumn[oa]s?', 'entrenador\\w*', 'hombres?', 'mujer\\w*', 'senor\\w*', 'personas?', 'autoridad\\w*', 'familia\\w*',
  'gobierno', 'municipi\\w+', 'municipalidad\\w*', 'intendencia', 'ministerio', 'subsecretaria', 'seremi', 'superintendencia', 'servicio', 'congreso', 'senado', 'camara', 'concejo', 'tribunal\\w*', 'corte', 'contraloria', 'fiscalia', 'ejercito', 'armada', 'partido', 'empresas?', 'compan[iñ]\\w+', 'compania\\w*', 'minera', 'forestal', 'salmonera\\w*', 'inmobiliaria\\w*', 'constructora\\w*', 'consultora\\w*', 'concesionaria\\w*', 'sanitaria', 'electrica', 'pesquera\\w*', 'bancos?', 'isapres?', 'afps?', 'aseguradora\\w*', 'farmacia\\w*', 'supermercado\\w*', 'laboratorios?', 'clinicas?', 'hospital\\w*', 'consultorio\\w*', 'colegios?', 'liceos?', 'escuelas?', 'universidad\\w*', 'sindicatos?', 'gremios?', 'fundacion\\w*', 'corporacion\\w*', 'iglesias?', 'clubes', 'club', 'junta', 'asociacion\\w*', 'cooperativa\\w*', 'comite\\w*', 'prensa', 'canal'].join('|') + ')$');
const COMO_OPINA = /^(?:(?:yo )?(?:creo|pienso|supongo|sospecho|siento|imagino)(?: yo)?(?: que)?|(?:a mi )?me parece que|en mi opinion,?|para mi,?|seguro que|obvio que|tal vez|quizas?|a lo mejor|capaz que|parece que|se nota que|estoy segur[oa] de que|dicen que|se dice que|todos saben que)\s+/;
const PUENTE = /^(?:y|pero|ademas|entonces|tambien|asi|ahora|ayer|hoy|luego|despues|mientras|aunque|porque|que|segun)$/, DET = /^(?:el|la|los|las|un|una|unos|unas|al|su|sus|mi|mis|nuestr[oa]s?|est[ea]s?|es[ea]s?|est?os|esos|algun[oa]?s?|ciert[oa]s?|vari[oa]s|much[oa]s|tod[oa]s?|dos|tres)$/;
const IRREG = /^(?:hizo|hicieron|dijo|dijeron|puso|pusieron|dio|dieron|tuvo|tuvieron|trajo|trajeron|quiso|quisieron|supo|supieron|pudo|pudieron|vino|vinieron|fue|fueron|vio|vieron|anduvo|estuvo|estuvieron)$/, HA = /^(?:ha|han|habia|habian)$/;
const NOVERBO = /^(?:de|del|que|la|las|una|para|donde|ante|entre|sobre|e|cuyo|cuya|sin|con|en|y|o|a|al|por|como|cada|ese|este|esta|esa|desde|hacia|sea|durante|mediante|grande|importante|presidente|parte|comuna|region|ciudad|zona|cuenta|casa|agua)$/, DEBE = /^(?:debe|deben|deberia|deberian|tiene|tienen|puede|pueden|podria|podrian|es|son|era|eran|esta|estan|sera|seran|merece|merecen|necesita|necesitan|vive|viven|espera|esperan|quiere|quieren|sigue|siguen|existe|existen|falta|faltan)$/;
const PASADO = w => /(?:ó|aron|ieron|aba|aban)$/.test(w.toLowerCase()) && w.length > 3 || IRREG.test(plano(w)), NOES = /^(?:nadie|nada|algo|todo|esto|eso|aqui|alli|ayer|hoy|ahora|antes|despues|luego|siempre|nunca|tambien|ademas|asi|solo|cuanto|como|donde)$/;
/* Devuelve quién y qué verbo, o null. No juzga si es bueno o malo: solo dice que la frase cuenta un acto de alguien. */
function atribuye(frase) {
  const o = String(frase || '').replace(/[«»"“”]/g, '').trim(); if (/^¿|\?\s*$/.test(o)) return null;
  const W = (o.match(/[\p{L}\d]+/gu) || []), P = W.map(plano); let i = 0; { const m = plano(o).match(COMO_OPINA); if (m) i = (m[0].match(/[a-z0-9]+/g) || []).length; }
  if (/^(?:si|cuando|ojala|falta|faltan|queda|no se|quiero|quisiera|pido|exijo|hay|habria|me pregunto)(?: |$)/.test(P.slice(i, i + 3).join(' '))) return null;
  // El sujeto está al principio, quizá después de un complemento corto: «En marzo, el tesorero…».
  for (let k = i; k < Math.min(P.length, i + 9); k++) {
    const antes = P[k - 1] || '', cargo = QUIEN.test(P[k]) && (k === i || DET.test(antes) || PUENTE.test(antes)) && !/^(?:a|al|de|del|por|para|con|en|sin|contra)$/.test(P[k - 2] || '') && antes !== 'al', propio = !cargo && (k === 0 && /^\p{Lu}\p{L}{2,}$/u.test(W[0]) && !NOES.test(P[0]) && PASADO(W[1] || '') && !PASADO(W[0]) || /^\p{Lu}\p{L}+$/u.test(W[k]) && /^\p{Lu}\p{L}+$/u.test(W[k + 1] || '')) && !/^(?:a|al|de|del|por|para|con|en|sin|contra|la|las|los)$/.test(antes) && !DET.test(P[k]) && !/^(?:en|de|con|por|para|a|desde|hace|segun|segundo|region|ley)$/.test(P[k]); if (!cargo && !propio) continue;
    for (let v = k + 1; v < Math.min(P.length, k + 13); v++) {
      const w = W[v], q = P[v]; if (/^(?:que|quien|quienes|cuyo|donde)$/.test(q) && v > k + 1) break;
      if (PASADO(w) || HA.test(q)) return { quien: W.slice(k, v).join(' '), verbo: w, k };
      // En presente, solo pegado al sujeto o después de «le», «se»…: «la constructora le paga».
      const pega = v === k + 1 || /^(?:le|les|se|nos|lo|no|ya|siempre|nunca|tambien)$/.test(P[v - 1]) && v <= k + 4; if (pega && /^[a-zñ]{3,}(?:a|e|an|en)$/.test(q) && !NOVERBO.test(q) && !DEBE.test(q) && !QUIEN.test(q) && !/^\p{Lu}/u.test(w)) return { quien: W.slice(k, v).join(' '), verbo: w, k };
      if (DEBE.test(q)) break;
    }
    if (cargo) break;
  }
  return null;
}
/* ¿Alguna pieza dice que hizo eso? Se busca el verbo: con la misma raíz, o con un sinónimo que ya conoce el motor.
   Si la persona usó otra palabra, le basta escribir la de su fuente. Es un pequeño costo frente a publicar que alguien hizo algo sin prueba. */
function sinFuente(frase, piezas, tiene) {
  const a = atribuye(frase); if (!a) return null; const t = piezas.map(e => [e.que, e.cita, e.quien, e.texto].filter(Boolean).join(' . ')).join(' . '), v = plano(a.verbo);
  if (/^(?:ha|han|habia|habian|fue|fueron|hizo|hicieron|tuvo|tuvieron|dio|dieron|puso|pusieron)$/.test(v)) return { ...a, vago: true };   // verbos que no dicen nada solos
  if (/^(?:recibi|sufri)/.test(v) && /(?<![a-z])(?:multa|sancion|premio|denuncia)/.test(plano(frase)) && /(?<![a-z])(?:mult|sancion|premi|denunci)/.test(plano(t)) || /^(?:dij|dic|afirm|asegur|sostien|declar)/.test(v) && /(?<![a-z])(?:dij|dic|afirm|asegur|sostien|declar|promet|senal|anunci|explic)/.test(plano(t))) return null;
  return tiene(t, v) ? null : a;
}
// Si la investigación viene en portugués, entra y sale por el puente.
const { revisa } = require('./puente');
module.exports = { atribuye: revisa(atribuye), sinFuente, COMO_OPINA };

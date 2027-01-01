// Clío en francés: un solo motor, que lee a través del puente. Sin red, sin IA y sin base de datos.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path'), R = path.join(__dirname, '../..'), SV = R + '/logodemocracy-api/src/services/clio/'; require('./_dobles');
require('../../logodemocracy-api/src/services/clio/enlace').leer = async () => { throw new Error('sin red'); };   // sin red: ninguna prueba abre páginas de verdad
const Pais = require(SV + 'pais'), Pu = require(SV + 'puente'), S = require(SV + 'semaforo'), Pe = require(SV + 'periodista'), An = require(SV + 'anglo'), Lugar = require(SV + 'lugar'), N = require(R + '/assets/js/clio-puente'), Te = require(R + '/assets/js/clio-temas'), idioma = require(R + '/modules/idiomaIA');
const fr = f => Pais.en('FR', f), conRed = async (f, hacer) => { const antes = global.fetch; global.fetch = f; try { return await hacer(); } finally { global.fetch = antes; } }, ok = d => ({ ok: true, status: 200, json: async () => d, text: async () => JSON.stringify(d) }), es = t => fr(() => Pu.es(t)).replace(/\s+/g, ' ');
const e = (que, cita) => ({ id: 'E1', ini: '2026-11-10', clase: 'prensa', medio: 'lemonde.fr', que, cita: cita || que });
/* Frase de la persona, luz que corresponde y la única pieza que tiene. Donde el motor no decide, se supone lo peor: que la IA diga «es lo mismo». */
const CASOS = [
  ["Les travaux de l'école ont deux ans de retard",'verde',e("Les travaux de l'école Jean-Moulin ont deux ans de retard","La mairie n'a pas dit quand finiront les travaux de l'école, qui ont deux ans de retard.")],
  ["Le maire a volé l'argent de la cantine",'roja',e("Les repas arrivent en retard dans 40 écoles","La mairie a dit que le fournisseur a retardé la livraison des repas.")],
  ["La ministre a caché le rapport",'roja',e("Le rapport sur le barrage a été remis en mars","Le rapport a été remis à l'agence en mars.")],
  ["Je pense que le maire a gardé l'argent",'roja',e("Les repas arrivent en retard dans 40 écoles","La mairie a dit que le fournisseur a retardé la livraison.")],
  ["Le prix du bus a augmenté de 15 %",'amarilla',e("Le prix du bus augmente de 8 % en mars","Le prix du bus a augmenté de 8 % en mars, selon la mairie.")],
  ["Le prix du bus a augmenté de 8 %",'verde',e("Le prix du bus augmente de 8 % en mars","Le prix du bus a augmenté de 8 % en mars, selon la mairie.")],
  ["Les opérations ont diminué",'amarilla',e("Les opérations augmentent dans les hôpitaux de Lyon","Les opérations ont augmenté de 12 % dans les hôpitaux de Lyon en octobre.")],
  ["L'hôpital a été inauguré",'amarilla',e("Le gouvernement va inaugurer un hôpital en 2027","Le gouvernement va inaugurer l'hôpital en 2027, a dit le ministère.")],
  ["Le tribunal a condamné l'entreprise à 250 millions d'euros",'verde',e("Le tribunal condamne l'entreprise à 250 millions d'euros","Le tribunal a condamné l'entreprise à 250 millions d'euros pour la marée noire.")],
  ["Le tribunal a condamné l'entreprise à 520 millions d'euros",'amarilla',e("Le tribunal condamne l'entreprise à 250 millions d'euros","Le tribunal a condamné l'entreprise à 250 millions d'euros pour la marée noire.")],
  ["L'entreprise a pollué la rivière",'roja',e("Les habitants se plaignent de l'odeur de la rivière","Les habitants se plaignent de la forte odeur de la rivière et demandent des analyses de l'eau.")],
  ["L'eau de la rivière a causé la maladie",'amarilla',e("Les cas de maladie augmentent près de la rivière","Les cas de maladie ont augmenté de 20 % dans les quartiers près de la rivière.")],
  ["El alcalde se robó la plata de los almuerzos",'roja',e("Les repas arrivent en retard dans 40 écoles","La mairie a dit que le fournisseur a retardé la livraison des repas.")],
  ["Il manque des médecins dans les hôpitaux",'verde',e("Il manque des médecins dans 30 hôpitaux","Il manque des médecins dans les hôpitaux, selon le syndicat.")],
  ["Toutes les écoles sont restées sans repas",'amarilla',e("Les repas arrivent en retard dans 40 écoles","Quarante écoles sont restées sans repas lundi.")],
  ["Le conseiller a menti aux habitants",'roja',e("Le conseiller promet un parc aux habitants","Le conseiller a promis le parc pour décembre.")],
  ["Le directeur de l'hôpital a empoché l'argent des médicaments",'roja',e("Pénurie de médicaments à l'hôpital de Lille","Les patients signalent une pénurie de médicaments depuis trois semaines.")],
  ["Le constructeur a versé des pots-de-vin au conseiller",'roja',e("Le constructeur remporte le contrat du pont","Le constructeur a remporté le contrat du pont pour 12 millions d'euros.")],
  ["La mine a contaminé la rivière avec du mercure",'verde',e("La mine a contaminé la rivière avec du mercure, selon une étude","La mine a contaminé la rivière avec du mercure, selon une étude de l'université.")],
  ["Six familles sur dix attendent un logement",'verde',e("60 % des familles attendent un logement","Six familles sur dix attendent un logement, montre l'enquête.")],
  ["Neuf familles sur dix attendent un logement",'amarilla',e("60 % des familles attendent un logement","60 % des familles attendent un logement, montre l'enquête.")],
  ["L'école a fermé",'amarilla',e("La mairie envisage de fermer une école","La mairie envisage de fermer l'école en 2027.")],
  ["Le gouvernement a approuvé la hausse du prix de l'électricité",'amarilla',e("Le gouvernement rejette la hausse du prix de l'électricité","Le gouvernement a rejeté la hausse du prix de l'électricité demandée par l'entreprise.")],
  ["La police a tué deux jeunes",'roja',e("Deux jeunes meurent à Marseille","Deux jeunes sont morts dimanche à Marseille. La cause fait l'objet d'une enquête.")],
  ["La liste d'attente a baissé de moitié",'amarilla',e("La liste d'attente augmente à Nantes","La liste d'attente a augmenté et atteint 14 000 personnes.")],
  ["Le pont a coûté 12 millions d'euros",'verde',e("Le pont a coûté 12 millions d'euros et reste fermé","Le pont a coûté 12 millions d'euros et reste fermé.")],
  ["Le pont a coûté 21 millions d'euros",'amarilla',e("Le pont a coûté 12 millions d'euros et reste fermé","Le pont a coûté 12 millions d'euros et reste fermé.")],
  ["Le ministre n'a jamais répondu aux parents",'roja',e("Les parents demandent des places en crèche","Les parents demandent des places en crèche au ministère.")],
  ["La députée a défendu le projet",'verde',e("La députée défend le projet sur l'eau","La députée a défendu le projet en commission.")],
  ["Le prêtre a abusé de la confiance des familles",'roja',e("L'église remplace le prêtre à Lyon","L'église a remplacé le prêtre en octobre.")],
  ["Les accidents ont baissé de 11 %",'verde',e("Les accidents baissent de 11 %, selon l'agence","Les accidents ont baissé de 11 % entre août et juillet, selon l'agence.")],
  ["Les accidents ont augmenté de 11 %",'amarilla',e("Les accidents baissent de 11 %, selon l'agence","Les accidents ont baissé de 11 % entre août et juillet, selon l'agence.")],
  ["L'entreprise a été condamnée",'amarilla',e("Le parquet accuse l'entreprise","Le parquet a accusé l'entreprise d'avoir pollué la rivière.")],
  ["La pluie a provoqué le glissement de terrain",'verde',e("La pluie provoque un glissement de terrain","La pluie a provoqué le glissement de terrain qui a touché 12 maisons.")],
  ["Le laboratoire a falsifié les analyses",'roja',e("Le laboratoire retarde les analyses","Le laboratoire a retardé la livraison de 300 analyses.")],
  ["L'agence n'a pas inspecté l'usine",'verde',e("L'agence n'a pas inspecté l'usine avant l'accident","L'agence n'a pas inspecté l'usine avant l'accident, selon l'audit.")],
  ["L'agence a inspecté l'usine",'amarilla',e("L'agence n'a pas inspecté l'usine avant l'accident","L'agence n'a pas inspecté l'usine avant l'accident, selon l'audit.")],
  ["Le gouvernement a étouffé les décès",'roja',e("Les décès augmentent dans les maisons de retraite","Les décès ont augmenté de 9 % dans les maisons de retraite en 2026.")],
  ["Les élus ont reçu des pots-de-vin",'roja',e("Les élus rencontrent le promoteur","Les élus ont rencontré le promoteur en juin.")],
  ["Le ministre a démissionné",'amarilla',e("L'opposition demande au ministre de démissionner","L'opposition a demandé au ministre de démissionner.")],
  ["Le chômage est tombé à 7,2 %",'verde',e("Le chômage tombe à 7,2 %","Le chômage est tombé à 7,2 % en novembre, selon l'institut.")],
  ["Le chômage est tombé à 2,7 %",'amarilla',e("Le chômage tombe à 7,2 %","Le chômage est tombé à 7,2 % en novembre, selon l'institut.")],
  ["Le préfet est corrompu",'roja',e("Le préfet signe l'arrêté","Le préfet a signé l'arrêté vendredi.")],
  ["Le contrat a été attribué à un ami du maire",'roja',e("La ville attribue le contrat à Dupont SA","La ville a attribué le contrat à Dupont SA.")],
  ["Le maire aurait détourné l'argent",'roja',e("Le maire présente le budget","Le maire a présenté le budget mardi.")],
  ["Les algues vertes ont tué un homme",'amarilla',e("Un homme meurt sur une plage couverte d'algues vertes","Un homme est mort sur une plage couverte d'algues vertes. La justice cherche la cause.")],
];
test('en francés, una acusación sin pieza nunca sale en verde y lo que la pieza dice sí', () => {
  let bien = 0; for (const [frase, espera, p] of CASOS) { const x = fr(() => S.motor(frase, [p], []) || S.comprobar(frase, { p: 'E1', es: 'igual' }, [p], [])); if (espera === 'verde') { assert.equal(x.luz, 'verde', frase); bien++; } else assert.notEqual(x.luz, 'verde', frase); } assert.ok(bien >= 12);
});
test('la persona lee siempre la frase original en francés', () => {
  const p = e("Travaux de l'école", "Les travaux de l'école ont deux ans de retard. La mairie n'a pas dit quand ils finiront."), t = JSON.stringify([fr(() => S.motor("Les travaux de l'école ont deux ans de retard", [p], [])), fr(() => S.cita("Les travaux de l'école ont deux ans de retard et personne ne répond", p))]);
  assert.match(t, /travaux de l'école ont deux ans de retard/); assert.doesNotMatch(t, /escuela|atraso|obras/);
});
test('la negación, el rumor, las cifras y las fechas pasan al modo del motor', () => {
  assert.match(es("La mairie n'a pas répondu aux habitants."), /municipalidad no respondió a los vecinos/); assert.match(es("L'agence n'a jamais inspecté l'usine."), /nunca inspeccionó la fábrica/); assert.match(es('Le maire aurait volé l’argent.'), /alcalde habría robado/); assert.match(es('Le ministre ne répond plus.'), /ya no responde/);
  assert.match(es("L'entreprise a été condamnée à 1 200 000 euros d'amende le 5 janvier 2026."), /1\.200\.000 euros de multa el 5 de enero de 2026/); assert.match(es('Six familles sur dix attendent un logement.'), /seis de cada diez familias/i); assert.match(es("L'hôpital a ouvert il y a trois ans."), /hospital abrió hace tres años/); assert.match(es('Le prix a augmenté de 12 %.'), /aumentó un 12 %/);
  assert.equal(fr(() => Pe._fechaDeTexto('Publié le 3 mars 2026. Le pont reste fermé.', '2026-12-31')), '2026-03-03');
});
test('los otros idiomas no se tocan, y en Chile el puente no hace nada', () => {
  for (const t of ['El alcalde no respondió a los vecinos.', 'La ley de la empresa es un problema.', 'La municipalidad pagó 640 millones de pesos.', 'No se sabe de qué murió.']) assert.equal(N.pasa(t, 'fr').es, t);
  assert.equal(Pu.es("Le maire n'a pas répondu"), "Le maire n'a pas répondu"); idioma.middleware({ headers: { 'x-ld-lang': 'fr' } }, {}, () => assert.ok(Pu.activo()));
  assert.match(N.pasa('A prefeitura não informou o prazo da obra.', 'pt fr').es, /municipalidad no informó/); assert.match(N.pasa('The mayor did not answer the residents.', 'en fr').es, /alcalde no respondió/); assert.match(N.pasa("Le maire n'a pas répondu aux habitants.", 'en fr').es, /alcalde no\s+respondió/);
  assert.ok(Te.reconocer('la pollution de la rivière').includes('ambiente')); assert.ok(Te.reconocer('la pénurie de médicaments').includes('salud'));
});
test('quien pregunta en español busca en Francia con palabras de allá, sin piezas de otro país', async () => {
  assert.equal(N.alFrances('la alimentación escolar'), 'restauration scolaire'); assert.equal(N.alFrances("les algues vertes en Bretagne"), 'les algues vertes en Bretagne'); assert.ok(Lugar.nombraAccidente("les eaux du lac d'Annecy", Lugar.accidente("la pollution du lac d'Annecy")));
  process.env.TAVILY_API_KEY = 'x'; const X = (url, title, t) => ({ url, title, content: t, raw_content: t }), pedidos = [], red = async (u, o) => { if (!/tavily/.test(u)) throw new Error('sin red'); pedidos.push(JSON.parse(o.body)); return ok({ results: [X('https://www.anses.fr/algues', 'Algues vertes : les risques pour les habitants', "Publié le 3 mars 2026. Les algues vertes en Bretagne dégagent un gaz dangereux. L'agence recommande de fermer les plages couvertes d'algues vertes en Bretagne."), X('https://www.anses.fr/autre', "L'agence ouvre un nouveau bureau", "Publié le 3 mars 2026. L'agence ouvre un nouveau bureau à Lyon. Le bureau accueillera quarante personnes et un centre pour les visiteurs.")] }); };
  const r = await conRed(red, () => fr(() => Pe.buscar({ tipo: 'base', puzzle: 'control', pregunta: 'les algues vertes en Bretagne', caso: 'les algues vertes en Bretagne' }, { hoy: '2026-12-31' }))); assert.deepEqual(r.docs.map(d => d.url), ['https://www.anses.fr/algues']); assert.equal(r.docs[0].fecha, '2026-03-03');
});
test('los contratos de Francia: a quién se adjudicó, sin inventar el monto', async () => {
  const l = await conRed(async u => { assert.match(decodeURIComponent(u), /nature="ATTRIBUTION"/); return ok({ results: [{ idweb: '26-125174', objet: 'Restauration scolaire et périscolaire', nomacheteur: 'Commune d&#039;Enghien-les-Bains', titulaire: ['SOGERES'], dateparution: '2026-12-29' }, { idweb: '26-1', objet: 'Restauration scolaire', nomacheteur: 'Ville de Prueba', titulaire: ['Jean Prueba'], dateparution: '2026-11-29' }, { idweb: '26-2', objet: 'Travaux de voirie', nomacheteur: 'Ville X', titulaire: [], dateparution: '2026-11-29' }] }); }, () => fr(() => An.registros('FR', { q: 'restauration scolaire', puzzle: 'dinero', clave: Pe._claveDe('restauration scolaire'), hoy: '2026-12-31' })));
  assert.equal(l.length, 2); assert.equal(l[0].titulo, 'Commune d’Enghien-les-Bains adjudicó un contrato a Sogeres'); assert.doesNotMatch(JSON.stringify(l), /Jean/); assert.match(l[0].porque, /El monto, si se publicó/); assert.equal(l[0].url, 'https://www.boamp.fr/pages/avis/?q=idweb:26-125174');
});
test('títulos limpios: sin código, sin autores sueltos y sin correos', async () => {
  process.env.TAVILY_API_KEY = 'x'; const buscar = l => conRed(async u => { if (!/tavily/.test(u)) throw new Error('sin red'); return ok({ results: l }); }, () => Pais.en('AU', () => Pe.buscar({ tipo: 'estudio', puzzle: 'dinero', pregunta: 'aged care funding', caso: 'aged care funding' }, { hoy: '2026-12-31' })));
  const T = 'This study analysed aged care funding in Australia. Methods: a survey of 200 homes. The study found that aged care funding increased in 2020.', r = await buscar([{ url: 'https://www.mja.com.au/a', title: 'The Australian Aged Care Funding Classification (AN&#x2010;ACC)', content: T, raw_content: T }, { url: 'https://www.anu.edu.au/b', title: 'E-mail address: <u>a@b.edu</u> (D. Prueba)', content: T, raw_content: 'Martins b, Matthew Prueba c, Sean Comber d, aged care. ' + T }]);
  assert.match(r.docs.find(d => /mja/.test(d.url)).titulo, /\(AN-ACC\)/); const b = r.docs.find(d => /anu/.test(d.url)); assert.match(b.titulo, /^«This study analysed aged care funding/); assert.doesNotMatch(JSON.stringify(r.docs.map(d => d.titulo)), /@|&#|Martins|Documento de/);
});

// Clío en Brasil y en portugués: un solo motor, que lee a través del puente. Sin red, sin IA y sin base de datos.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path'), R = path.join(__dirname, '../..'), SV = R + '/logodemocracy-api/src/services/clio/'; require('./_dobles');
require('../../logodemocracy-api/src/services/clio/enlace').leer = async () => { throw new Error('sin red'); };   // sin red: ninguna prueba abre páginas de verdad
const Pais = require(SV + 'pais'), Pu = require(SV + 'puente'), S = require(SV + 'semaforo'), Pe = require(SV + 'periodista'), Br = require(SV + 'brasil'), Da = require(SV + 'datosTema'), N = require(R + '/assets/js/clio-puente'), Te = require(R + '/assets/js/clio-temas'), idioma = require(R + '/modules/idiomaIA');
const en = f => Pais.en('BR', f), conRed = async (f, hacer) => { const antes = global.fetch; global.fetch = f; try { return await hacer(); } finally { global.fetch = antes; } }, J = d => async () => ({ ok: true, status: 200, json: async () => d, text: async () => JSON.stringify(d) });
const e = (que, cita) => ({ id: 'E1', ini: '2026-11-10', clase: 'prensa', medio: 'folha.uol.com.br', que, cita: cita || que });
/* Frase de la persona, luz que corresponde y la única pieza que tiene. Donde el motor no decide, se supone lo peor: que la IA diga «es lo mismo». */
const CASOS = [
  ['A obra da creche está atrasada há dois anos','verde',e('Creche do Jardim Ângela está com obra atrasada há dois anos','A prefeitura não informou quando termina a obra da creche, atrasada há dois anos.')],
  ['O prefeito desviou o dinheiro da merenda','roja',e('Merenda escolar chega com atraso a 40 escolas','A prefeitura disse que o fornecedor atrasou a entrega da merenda.')],
  ['O secretário escondeu o relatório','roja',e('Relatório da barragem foi entregue em março','O relatório foi entregue à agência em março.')],
  ['Eu acho que o prefeito ficou com o dinheiro','roja',e('Merenda escolar chega com atraso a 40 escolas','A prefeitura disse que o fornecedor atrasou a entrega.')],
  ['A tarifa de ônibus subiu 15%','amarilla',e('Tarifa de ônibus sobe 8% em março','A tarifa de ônibus subiu 8% em março, segundo a prefeitura.')],
  ['A tarifa de ônibus subiu 8%','verde',e('Tarifa de ônibus sobe 8% em março','A tarifa de ônibus subiu 8% em março, segundo a prefeitura.')],
  ['As cirurgias diminuíram','amarilla',e('Cirurgias aumentam nos hospitais do Rio','As cirurgias aumentaram 12% nos hospitais do Rio em outubro.')],
  ['O hospital foi inaugurado','amarilla',e('Governo vai inaugurar hospital em 2027','O governo vai inaugurar o hospital em 2027, disse a secretaria.')],
  ['O Ibama multou a mineradora em R$ 250 milhões','verde',e('Ibama multa mineradora em R$ 250 milhões','O Ibama multou a mineradora em R$ 250 milhões pelo rompimento da barragem.')],
  ['A empresa poluiu o rio','roja',e('Moradores reclamam do cheiro do rio','Moradores reclamam do cheiro forte do rio e pedem análise da água.')],
  ['A água do rio causou a doença','amarilla',e('Casos de doença aumentam perto do rio','Os casos de doença aumentaram 20% nos bairros perto do rio.')],
  ['El alcalde se robó la plata de la merienda','roja',e('Merenda escolar chega com atraso a 40 escolas','A prefeitura disse que o fornecedor atrasou a entrega da merenda.')],
  ['La tarifa de buses subió 8 %','verde',e('Tarifa de ônibus sobe 8% em março','A tarifa de ônibus subiu 8% em março, segundo a prefeitura.')],
  ['Faltam médicos nos postos de saúde','verde',e('Faltam médicos em 30 postos de saúde de Recife','Faltam médicos nos postos de saúde, segundo o conselho.')],
  ['Todas as escolas ficaram sem merenda','amarilla',e('Merenda escolar chega com atraso a 40 escolas','Quarenta escolas ficaram sem merenda na segunda-feira.')],
  ['A vereadora mentiu aos moradores','roja',e('Vereadora promete praça aos moradores','A vereadora prometeu a praça para dezembro.')],
  ['O diretor do hospital embolsou a verba dos remédios','roja',e('Faltam remédios no hospital de Belém','Pacientes relatam falta de remédios há três semanas.')],
  ['A construtora pagou propina ao vereador','roja',e('Construtora vence licitação da ponte','A construtora venceu a licitação da ponte por R$ 12 milhões.')],
  ['O garimpo ilegal contaminou o rio com mercúrio','verde',e('Garimpo ilegal contaminou rio com mercúrio, diz Fiocruz','O garimpo ilegal contaminou o rio com mercúrio, segundo estudo da Fiocruz.')],
  ['O garimpo vai contaminar o rio','amarilla',e('Garimpo avança na terra indígena','O garimpo cresceu 30% na terra indígena em 2026.')],
  ['Seis de cada dez famílias esperam por uma casa','verde',e('60% das famílias esperam por moradia','Seis de cada dez famílias esperam por uma casa, mostra o levantamento.')],
  ['Nove de cada dez famílias esperam por uma casa','amarilla',e('60% das famílias esperam por moradia','60% das famílias esperam por uma casa, mostra o levantamento.')],
  ['A escola fechou','amarilla',e('Prefeitura estuda fechar escola na zona sul','A prefeitura estuda fechar a escola em 2027.')],
  ['O governo aprovou o aumento da luz','amarilla',e('Governo rejeita aumento da conta de luz','O governo rejeitou o aumento da conta de luz pedido pela distribuidora.')],
  ['Os policiais mataram dois jovens','roja',e('Dois jovens morrem em Salvador','Dois jovens morreram na madrugada em Salvador. A causa é investigada.')],
  ['A fila de cirurgias caiu pela metade','amarilla',e('Fila de cirurgias cresce em Curitiba','A fila de cirurgias cresceu e chegou a 14 mil pessoas.')],
  ['A ponte custou R$ 12 milhões','verde',e('Ponte custou R$ 12 milhões e segue fechada','A ponte custou R$ 12 milhões e continua fechada.')],
  ['A ponte custou R$ 21 milhões','amarilla',e('Ponte custou R$ 12 milhões e segue fechada','A ponte custou R$ 12 milhões e continua fechada.')],
  ['O ministro nunca respondeu aos pais','roja',e('Pais pedem vaga em creche','Pais pedem vagas em creche ao ministério da Educação.')],
  ['A deputada defendeu o projeto','verde',e('Deputada defende projeto do saneamento','A deputada defendeu o projeto na comissão.')],
  ['O padre abusou da confiança das famílias','roja',e('Igreja troca padre em Goiânia','A igreja trocou o padre em outubro.')],
  ['O desmatamento caiu 11% na Amazônia','verde',e('Desmatamento na Amazônia cai 11%, diz Inpe','O desmatamento na Amazônia caiu 11% entre agosto e julho, segundo o Inpe.')],
  ['O desmatamento aumentou 11% na Amazônia','amarilla',e('Desmatamento na Amazônia cai 11%, diz Inpe','O desmatamento na Amazônia caiu 11% entre agosto e julho, segundo o Inpe.')],
  ['A empresa foi condenada','amarilla',e('Ministério Público denuncia empresa','O Ministério Público denunciou a empresa por poluir o rio.')],
  ['A chuva provocou o deslizamento','verde',e('Chuva provoca deslizamento em Petrópolis','A chuva provocou o deslizamento que atingiu 12 casas.')],
  ['O laboratório falsificou os exames','roja',e('Laboratório atrasa exames','O laboratório atrasou a entrega de 300 exames.')],
];
test('en portugués, una acusación sin pieza nunca sale en verde y lo que la pieza dice sí', () => {
  let bien = 0; for (const [frase, espera, p] of CASOS) {
    const x = en(() => S.motor(frase, [p], []) || S.comprobar(frase, { p: 'E1', es: 'igual' }, [p], []));
    if (espera === 'verde') { assert.equal(x.luz, 'verde', frase); bien++; } else { assert.notEqual(x.luz, 'verde', frase); if (espera === 'roja') assert.ok(x.luz === 'roja' || x.luz === 'gris', frase + ': ' + x.luz); }
  } assert.ok(bien >= 10);
});
test('la persona siempre lee la cita original, nunca la versión del puente', () => {
  const p = e('Bairro reclama', 'A obra da creche está atrasada há dois anos. A prefeitura não informou o prazo.'), t = JSON.stringify([en(() => S.motor('A obra da creche está atrasada há dois anos', [p], [])), en(() => S.cita('A obra da creche está atrasada há dois anos e sem prazo', p))]);
  assert.match(t, /A obra da creche está atrasada há dois anos/); assert.doesNotMatch(t, /guardería|alcald|municipalidad/);
  const r = Pu._pasa('O São Paulo de 1,2 milhão não é o Rio.'); assert.match(r.es, /1,2 millón no es/); assert.match(r.es, /San Paulo/);
});
test('el español no se toca, y en Chile el puente no hace nada', () => {
  for (const t of ['El alcalde no respondió a los vecinos.', 'Los datos dos veces por semana, no más.', 'La municipalidad pagó 640 millones de pesos.']) assert.equal(N.pasa(t, true).es, t);
  assert.equal(Pu.es('A prefeitura não informou'), 'A prefeitura não informou'); assert.equal(Pu.activo(), false);
  idioma.middleware({ headers: { 'x-ld-lang': 'pt' } }, {}, () => assert.equal(Pu.activo(), true));
});
test('las fechas y los temas se reconocen en portugués', () => {
  assert.equal(en(() => Pe._fechaDeTexto('Publicado em 3 de março de 2026. A ponte segue fechada.', '2026-12-31')), '2026-03-03');
  assert.ok(Te.reconocer('a poluição do rio e a barragem').includes('ambiente')); assert.ok(Te.reconocer('os remédios não chegam ao hospital, e a saúde piorou').includes('salud')); assert.deepEqual(Te.reconocer('la contaminación del río'), ['ambiente']);
});
test('quien pregunta en español busca en Brasil con palabras de allá', () => { assert.equal(N.alPortugues('la contaminación del río Tietê'), 'poluição rio Tietê'); assert.equal(N.alPortugues('as filas de espera na saúde'), 'as filas de espera na saúde'); });
const C1 = { document_type: 'contrato', title: 'Contrato nº 6/2026', description: 'AQUISIÇÃO DE GÊNEROS ALIMENTÍCIOS PARA A MERENDA ESCOLAR DAS ESCOLAS DO MUNICÍPIO', item_url: '/contratos/10764307000112/2026/16', orgao_nome: 'MUNICIPIO DE BARREIRAS', municipio_nome: 'Barreiras', uf: 'BA', cancelado: false, valor_global: 26757.7, data_assinatura: '2026-01-15', fornecedor_ni: '1', fornecedor_tipo_pessoa: 'PJ', fornecedor_nome: 'FOODS TIME RESTAURANTE LTDA' };
test('los contratos dicen quién contrató, a quién y por cuánto; de una persona natural no se da el nombre', async () => {
  const otro = { ...C1, fornecedor_ni: '2', fornecedor_tipo_pessoa: 'PF', fornecedor_nome: 'MARIA DA SILVA', item_url: '/contratos/1/2026/2' }, ajeno = { ...C1, fornecedor_ni: '3', description: 'LOCAÇÃO DE IMPRESSORAS' }, futuro = { ...C1, fornecedor_ni: '4', data_assinatura: '2027-05-01' }, clave = en(() => Pe._claveDe('a compra de merenda escolar'));
  const l = await conRed(J({ items: [ajeno, futuro, C1, otro] }), () => en(() => Br._contratos({ pt: 'merenda escolar', clave, hoy: '2026-12-31' })));
  assert.equal(l.length, 2); assert.equal(l[0].titulo, 'Municipio de Barreiras (Barreiras, BA) contrató a Foods Time Restaurante LTDA por R$ 26.758'); assert.equal(l[0].url, 'https://pncp.gov.br/app/contratos/10764307000112/2026/16'); assert.doesNotMatch(JSON.stringify(l), /MARIA|Maria/); assert.match(l[0].porque, /no cuánto se pagó/);
});
test('si un registro de Brasil no responde, la investigación sigue', async () => { const l = await conRed(async () => { throw new Error('sin red'); }, () => en(() => Br.registros({ q: 'a merenda escolar', puzzle: 'dinero', clave: ['merenda'], hoy: '2026-12-31' }))); assert.deepEqual(l, []); });
test('un proyecto presentado no se cuenta como ley aprobada', async () => {
  const l = await conRed(J({ dados: [{ id: 2662984, siglaTipo: 'PL', numero: 6181, ano: 2026, ementa: 'Institui o Programa Nacional de Água Potável e Saneamento Básico para Comunidades Ribeirinhas.', dataApresentacao: '2026-12-08T16:29' }] }), () => en(() => Br._camara({ pt: 'saneamento básico', clave: Pe._claveDe('saneamento básico'), hoy: '2026-12-31', tipos: ['PL'] })));
  assert.equal(l[0].titulo, 'Proyecto de ley presentado en la Cámara (PL 6181/2026): Institui o Programa Nacional de Água Potável e Saneamento Básico para Comunidades Ribeirinhas'); assert.match(l[0].porque, /no lo que se aprobó/); assert.equal(l[0].fecha, '2026-12-08');
});
test('el desempleo de Brasil sale con sus tres meses', async () => {
  const r = await conRed(J([{ data: '01/11/2025', valor: '5.2' }, { data: '01/10/2026', valor: '5.1' }, { data: '01/11/2026', valor: '5.0' }]), () => en(() => Da.datos({ datos: ['desempleo'] }, { hoy: '2026-12-31' })));
  assert.equal(r.datos[0].que, 'El desempleo en Brasil era de 5 % en los tres meses terminados en noviembre de 2026, y de 5,2 % un año antes');
});
test('nombrar el río no es hablar de su contaminación, y la norma conserva su año aunque el texto cite otra', async () => {
  process.env.TAVILY_API_KEY = 'x'; const busca = (pais, pregunta, res) => conRed(async u => { if (!/tavily/.test(u)) throw new Error('sin red'); return { ok: true, status: 200, json: async () => ({ results: res.map(([url, title, raw_content]) => ({ url, title, raw_content, content: raw_content })) }) }; }, () => Pais.en(pais, () => Pe.buscar({ tipo: 'base', puzzle: 'control', pregunta, caso: pregunta }, { hoy: '2026-12-31' })));
  const r = await busca('BR', 'a poluição do rio Tietê', [['https://www.gov.br/ibama/a', 'Fábrica de urnas Tietê Ltda', 'Em 5 de março de 2025 a fábrica de urnas Tietê, perto do rio Tietê, renovou o cadastro no órgão. O cadastro do rio Tietê vale por dois anos.'], ['https://www.gov.br/ibama/b', 'Ibama multa empresa pela poluição do rio Tietê', 'Em 7 de março de 2026 o Ibama multou uma empresa pela poluição do rio Tietê. A multa trata da poluição no rio Tietê em São Paulo.']]);
  assert.deepEqual(r.docs.map(d => d.titulo), ['Ibama multa empresa pela poluição do rio Tietê']);
  const n = await busca('AR', 'la contaminación del Riachuelo', [['https://www.argentina.gob.ar/normativa/x', 'TEXTO ACTUALIZADO - Resolución 12/2019 - AUTORIDAD DE CUENCA MATANZA RIACHUELO', 'Buenos Aires, 3 de mayo de 2019. La contaminación del Riachuelo se mide según la Resolución N° 283/2023 sobre la contaminación del Riachuelo.']]);
  assert.equal(n.docs[0].fecha.slice(0, 4), '2019');
});

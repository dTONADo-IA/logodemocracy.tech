// SOPHIA: cada señal debe poder reconstruirse (palabra → átomo → definición →
// peso) y la IA debe recibir la definición con la que revisa. Sin red ni créditos.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { inyectar, cargar, silenciar } = require('./_dobles');

let prompts = [];
let revisionFalla = false;
inyectar('modules/vertexClient.js', {
  async askVertex(prompt, _m, _t, _c, etapa) {
    prompts.push({ etapa, prompt });
    if (etapa === 'claim_extraction') return '[]';
    if (etapa === 'semantic_review') {
      if (revisionFalla) throw new Error('Gemini caído');
      return JSON.stringify({ senales: Array.from({ length: 12 }, (_, i) => ({ n: i + 1, categoria: 'uso_legitimo', confianza: 0.95, explicacion: 'Razón de prueba.' })) });
    }
    return '{"interpretacion":"i","contexto":"c","observaciones":"o","preguntas_reflexivas":[]}';
  },
  async askVertexWithSearch() { throw new Error('no debe buscar'); }
});

const motor = cargar('assets/js/sophiaEngineV4.js');
const { evaluate } = cargar('modules/sophiaEvaluationPipeline.js');
const { selectAcademySemanticEvidence } = cargar('modules/sophiaAcademySelector.js');

const TEXTO = 'Nuestro gobierno cumple y el pueblo lo sabe. La participación subió según informe del Servel. ' +
  'Propongo mantener el voto obligatorio porque genera confianza en la patria.';

async function correr(texto) {
  prompts = [];
  const r = silenciar();
  try { return await evaluate({ text: texto }); } finally { r(); }
}

test('cada evidencia conserva palabra, posición, definición y peso', () => {
  const r = motor.evaluate(TEXTO);
  assert.ok(r.evidencias.length > 0);
  for (const e of r.evidencias) {
    assert.strictEqual(TEXTO.slice(e.posicion_indicador.inicio, e.posicion_indicador.fin).toLowerCase(), e.indicador_activado);
    assert.strictEqual(TEXTO.slice(e.posicion_segmento.inicio, e.posicion_segmento.fin), e.fragmento);
    assert.strictEqual(r.definiciones_aplicadas[e.atomo].definicion_base, motor.ATOM_DICTIONARY[e.atomo].definicion_base);
    assert.strictEqual(e.penalizacion, Math.round(e.severidad_base * e.relevancia * 100) / 100);
  }
  const ids = r.evidencias.map(e => e.id_senal);
  assert.strictEqual(new Set(ids).size, ids.length, 'cada señal tiene un identificador único');
});

test('segmentos repetidos se ubican en su propia posición', () => {
  const texto = 'Siempre llueve en nuestro gobierno. Siempre llueve en nuestro gobierno.';
  const ev = motor.evaluate(texto).evidencias.filter(e => e.atomo === 'ATOMO_GENERALIZACION');
  assert.strictEqual(ev.length, 2);
  assert.notStrictEqual(ev[0].posicion_segmento.inicio, ev[1].posicion_segmento.inicio);
});

test('las señales descartadas se informan con su motivo y no suman', () => {
  const casos = [
    ['El voto no genera cambios en nuestro gobierno.', 'ATOMO_CAUSALIDAD', 'negacion'],
    ['El ministro dijo que la ley causa pobreza en nuestro gobierno.', 'ATOMO_CAUSALIDAD', 'cita'],
    ['Tal vez la ley causa pobreza en nuestro gobierno.', 'ATOMO_CAUSALIDAD', 'hipotesis'],
    ['La ley causa pobreza en nuestro gobierno, entre otros factores.', 'ATOMO_CAUSALIDAD', 'contraindicador']
  ];
  for (const [texto, atomo, motivo] of casos) {
    const r = motor.evaluate(texto);
    assert.strictEqual(r.naturaleza_documental, 'POL');
    assert.ok(r.senales_descartadas.some(s => s.atomo === atomo && s.motivo === motivo), `${motivo}: ${texto}`);
    assert.ok(!r.evidencias.some(e => e.atomo === atomo), `no debe contar: ${texto}`);
  }
});

test('se declaran los átomos que no se pueden evaluar en ese tipo de texto', () => {
  const r = motor.evaluate('Me gusta el té, pero prefiero el café.');
  assert.strictEqual(r.naturaleza_documental, 'ARG');
  assert.deepStrictEqual(r.atomos_no_evaluados.map(a => a.atomo).sort(), ['ATOMO_CONTRADICCION', 'ATOMO_HECHO_VALOR', 'ATOMO_SIMETRIA_EPISTEMICA']);
});

test('la IA revisora recibe definición, indicador, fase y severidad', async () => {
  const inf = await correr(TEXTO);
  const revisiones = prompts.filter(p => p.etapa === 'semantic_review');
  const conAtomo = inf.local.evidencias;
  assert.strictEqual(revisiones.length, 1, 'todas las señales van en una sola consulta');
  conAtomo.forEach(e => {
    const p = revisiones[0].prompt;
    const d = motor.describeAtom(e.atomo, e.perfil);
    assert.ok(p.includes(d.definicion_base) && p.includes(d.definicion_contextual));
    assert.ok(p.includes(`Indicador activado: ${e.indicador_activado}`));
  });
});

test('la lectura final recibe las definiciones y la revisión; el conteo no cambia', async () => {
  const inf = await correr(TEXTO);
  const p = prompts.find(x => x.etapa === 'gemini_review').prompt;
  assert.ok(p.includes('uso_legitimo') && p.includes('Razón de prueba.'));
  assert.ok(p.includes(motor.ATOM_DICTIONARY[inf.local.evidencias[0].atomo].definicion_base));
  assert.ok(!p.includes('"senales_descartadas"'));
  assert.deepStrictEqual(inf.local, motor.evaluate(TEXTO));
});

test('si la revisión falla se declara, y no se presenta como dictamen', async () => {
  revisionFalla = true;
  try {
    const inf = await correr(TEXTO);
    assert.ok(inf.semantic_review.every(x => x.revision_semantica.error_tecnico === true));
    assert.strictEqual(inf.completitud.status, 'partial');
    const p = prompts.find(x => x.etapa === 'gemini_review').prompt;
    assert.ok(p.includes('no_disponible') && !p.includes('Gemini caído'));
  } finally { revisionFalla = false; }
});

test('Academia distingue señales de segmentos distintos', () => {
  const sel = selectAcademySemanticEvidence(motor.evaluate('Nuestro gobierno siempre cumple. La ley causa pobreza. Es una situación terrible. Esto resolverá el problema.').evidencias, 5);
  assert.ok(sel.length > 1 && sel.length <= 5);
  assert.strictEqual(new Set(sel.map(e => e.segmento_indice)).size, sel.length);
});

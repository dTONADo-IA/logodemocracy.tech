// Prueba aislada del RFKernel (sin base de datos ni IA).
// La IA se reemplaza por un doble que devuelve el prompt recibido,
// para verificar que la escalera de ayuda llega de verdad al modelo.
//
// Ejecutar: node logodemocracy-api/tests/rf.kernel.test.js

'use strict';

const assert = require('assert');
const path = require('path');

process.env.RF_UNIT_TEST = 'true';

// Doble de la base de datos: la prueba corre igual con o sin mongoose instalado.
require('../../tests/auditoria/_dobles').inyectarPaquete('mongoose', require('./agora/fakeMongoose'));

// Doble de la IA: se inyecta en la caché de require antes de cargar el kernel.
const vertexPath = require.resolve(path.join(__dirname, '../../modules/vertexClient'));
let lastPrompt = null;
let nextReply = null;
require.cache[vertexPath] = {
  id: vertexPath,
  filename: vertexPath,
  loaded: true,
  exports: {
    askVertex: async function (prompt) {
      lastPrompt = prompt;
      return nextReply || 'respuesta de prueba';
    }
  }
};

const RFKernel = require('../src/services/rf/RFKernel');

const academiaAsset = {
  source: 'Academia',
  objective: 'Acompañar en la comprensión del documento: Votación cuadrática',
  asset: { title: 'Votación cuadrática', file: '03-votacion-cuadratica.md', selectedFragment: 'el costo crece al cuadrado', userQuestion: '¿Por qué al cuadrado?' },
  metadata: { originModule: 'Academia' }
};

(async () => {
  console.log('=== RFKERNEL · escalera de ayuda ===');

  // 1. Sophia: sin escalera, sin modo.
  const r1 = await RFKernel.process({
    sessionId: 's1',
    provider_module: 'SophiaContextProvider',
    content: 'Habermas propone un discurso libre de dominación.',
    user_response: 'Creo que esto es parecido a una asamblea escolar.',
    metadata: {}
  });
  assert.strictEqual(typeof r1.content, 'string');
  assert.strictEqual(r1.rf, null, 'Fuera de la Academia no hay escalera.');
  assert.strictEqual(r1.transfer_detected, undefined, 'Ya no existe la transferencia inventada.');
  console.log('  ✓ fuera de la Academia responde sin escalera');

  // 2. Academia, primer mensaje: orientación (peldaño 1).
  const r2 = await RFKernel.process({
    sessionId: 's1',
    provider_module: 'academy',
    content: '¿Por qué al cuadrado?',
    metadata: { rf: { episode_id: 'ep-1', mode: 'pregunta' } },
    externalContext: academiaAsset
  });
  assert.strictEqual(r2.rf.mode, 'pregunta');
  assert.strictEqual(r2.rf.help_level, 1);
  assert.ok(/ORIENTACIÓN/.test(lastPrompt), 'El modo llega al prompt.');
  assert.ok(/No entregues todavía la explicación completa/.test(lastPrompt));
  console.log('  ✓ la orientación inicial llega al modelo');

  // 3. Apoyo guiado con analogía.
  await RFKernel.process({
    sessionId: 's1',
    provider_module: 'academy',
    content: 'Dame una analogía',
    metadata: { rf: { episode_id: 'ep-1', mode: 'apoyo', help_type: 'analogia' } },
    externalContext: academiaAsset
  });
  assert.ok(/APOYO GUIADO/.test(lastPrompt));
  assert.ok(/analogía con algo que la persona probablemente ya conoce/.test(lastPrompt));
  console.log('  ✓ el tipo de apoyo elegido llega al modelo');

  // 4. Un tipo de ayuda inválido se descarta.
  const r4 = await RFKernel.process({
    sessionId: 's1',
    provider_module: 'academy',
    content: 'x',
    metadata: { rf: { episode_id: 'ep-1', mode: 'apoyo', help_type: 'inventado' } },
    externalContext: academiaAsset
  });
  assert.strictEqual(r4.rf.help_level, 2);
  assert.ok(!/inventado/.test(lastPrompt));
  console.log('  ✓ un tipo de ayuda inválido no llega al modelo');

  // 5. Reformulación: el veredicto se extrae y no se muestra a la persona.
  nextReply = 'Captaste bien que el costo crece rápido.\nTe faltó explicar por qué eso protege a las minorías.\nVEREDICTO: parcial';
  const r5 = await RFKernel.process({
    sessionId: 's1',
    provider_module: 'academy',
    content: 'Cada voto extra cuesta más, así nadie compra todo.',
    metadata: { rf: { episode_id: 'ep-1', mode: 'reformulacion' } },
    externalContext: academiaAsset
  });
  assert.strictEqual(r5.rf.verdict, 'parcial');
  assert.ok(!/VEREDICTO/.test(r5.content), 'El veredicto técnico no se muestra.');
  assert.ok(/COMPROBACIÓN DE COMPRENSIÓN/.test(lastPrompt));
  console.log('  ✓ la reformulación devuelve veredicto y lo oculta del texto');

  // 6. Variantes de veredicto que puede escribir el modelo.
  assert.strictEqual(RFKernel._extractVerdict('ok\n**VEREDICTO: logrado**').verdict, 'logrado');
  assert.strictEqual(RFKernel._extractVerdict('ok\nVEREDICTO: no logrado').verdict, 'no_logrado');
  assert.strictEqual(RFKernel._extractVerdict('sin línea').verdict, null);
  console.log('  ✓ el veredicto se reconoce con o sin negritas');

  console.log('\n✅ RFKernel OK');
  process.exit(0);
})().catch(function (error) {
  console.error('\n❌ [FAIL]', error);
  process.exit(1);
});

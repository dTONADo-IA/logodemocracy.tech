// Verifica que el perfil de aprendizaje llega a las instrucciones del tutor
// y que sin evidencia no se inventa ninguna preferencia.
const assert = require('assert');
const Module = require('module');
// vertexClient no es necesario para esta prueba: se sustituye por un stub.
const orig = Module._load;
Module._load = function (req, ...a) {
  if (/vertexClient$/.test(req)) return { askVertex: async () => '' };
  return orig.call(this, req, ...a);
};
const { buildBlockPerfil } = require('../src/services/rf/RFResponseGenerator')._internal;

assert.strictEqual(buildBlockPerfil(null, 'AUTONOMO'), null, 'sin perfil no hay bloque');
assert.strictEqual(buildBlockPerfil({ estilo_explicativo: null }, 'AUTONOMO'), null, 'campos nulos no inventan nada');

const b = buildBlockPerfil({
  estilo_explicativo: 'analogico',
  nivel_abstraccion_inicial: 'concreto',
  necesidad_andamiaje: 'alta',
  microtest_evidence: [
    { testId: 'brujula', deterministic_profile: { interpretation: { descripcion: 'Entrada versátil.' } } }
  ]
}, 'FRICCION');
assert.ok(/analogías/.test(b) && /caso concreto/.test(b) && /confusión/.test(b) && /brujula: Entrada versátil/.test(b));
assert.ok(/no menciones este perfil/i.test(b));
console.log('OK rf.perfil-prompt');

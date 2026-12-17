const http = require('http');

const sessionId = 'test-rf-20260905';

function get(path) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path,
      method: 'GET',
      headers: { Accept: 'application/json' }
    }, res => {
      let body = '';

      res.on('data', chunk => {
        body += chunk;
      });

      res.on('end', () => {
        try {
          resolve({
            status: res.statusCode,
            data: JSON.parse(body)
          });
        } catch (error) {
          reject(new Error('Respuesta no JSON: ' + body));
        }
      });
    });

    req.on('error', reject);
    req.end();
  });
}

(async () => {
  console.log('========================================');
  console.log('PRUEBA COGNITIVA REY FILÓSOFO');
  console.log('Session:', sessionId);
  console.log('========================================');

  const profileResponse = await get(
    '/api/profile/profile?sessionId=' + encodeURIComponent(sessionId)
  );

  const mapResponse = await get(
    '/api/profile/learning-map?sessionId=' + encodeURIComponent(sessionId)
  );

  const testsResponse = await get(
    '/api/reyfilosofo/microtests/list?sessionId=' + encodeURIComponent(sessionId)
  );

  const profile = profileResponse.data.profile || {};
  const learningMap = mapResponse.data.learningMap || {};
  const completedTests = testsResponse.data.completed_tests || [];

  console.log('\n=== PERFIL ===');
  console.log(JSON.stringify(profile, null, 2));

  console.log('\n=== LEARNING MAP ===');
  console.log(JSON.stringify(learningMap, null, 2));

  console.log('\n=== MICROTESTS ===');
  console.log(JSON.stringify(completedTests, null, 2));

  console.log('\n=== CONTEXT ADAPTER ===');

  const prefs = {
    explanationStyle: profile.estilo_explicativo || null,
    abstractionLevel: profile.nivel_abstraccion_inicial || null,
    preferredFormat: profile.preferencia_formato || null,
    scaffoldingNeed: profile.necesidad_andamiaje || null,
    preferredScaffoldTypes: profile.tipo_andamiaje_preferido || [],
    orientation: profile.orientacion || null,
    analogyPreference: profile.tipo_analogia_dominante || null,
    examplePreference: profile.preferencia_ejemplos || null,
    sequencePreference: profile.secuencia_preferida || null
  };

  const competencies = learningMap.competencies || {};

  const cognitive = {};

  const mapping = {
    systemsThinking: 'systems_thinking',
    argumentation: 'argumentation',
    criticalReading: 'critical_reading',
    epistemology: 'epistemology',
    deliberation: 'deliberation',
    logic: 'logic',
    fallacyDetection: 'fallacy_detection',
    causalReasoning: 'causal_reasoning',
    normativeAnalysis: 'normative_analysis',
    evidenceAssessment: 'evidence_assessment'
  };

  for (const [name, key] of Object.entries(mapping)) {
    const competence = competencies[key];

    cognitive[name] =
      competence && typeof competence === 'object'
        ? (competence.autonomy ?? null)
        : null;
  }

  const normalizedContext = {
    learningPreferences: prefs,
    cognitiveProfile: cognitive,
    progress: {
      completedTests,
      testCount: completedTests.length,
      totalTests: 10,
      progressPercentage: Math.round(
        completedTests.length / 10 * 100
      )
    }
  };

  console.log(JSON.stringify(normalizedContext, null, 2));

  console.log('\n=== LEARNING STRATEGY ===');

  const strategy = {
    explanationStyle:
      prefs.explanationStyle === 'analogico'
        ? 'analogical'
        : 'balanced',

    abstractionLevel:
      prefs.abstractionLevel === 'concreto'
        ? 'concrete_first'
        : 'balanced',

    preferredFormat:
      prefs.preferredFormat === 'auditivo_conversacional'
        ? 'conversational'
        : 'textual',

    scaffolding:
      prefs.scaffoldingNeed === 'alta'
        ? 'high'
        : 'medium',

    systemsThinking:
      cognitive.systemsThinking || 'medio'
  };

  console.log(JSON.stringify(strategy, null, 2));

  console.log('\n=== RAW VARIABLES ===');
  console.log(JSON.stringify(profile.raw_variables || {}, null, 2));

  console.log('\n========================================');
  console.log('PRUEBA TERMINADA');
  console.log('========================================');
})().catch(error => {
  console.error('\nERROR:', error);
  process.exit(1);
});

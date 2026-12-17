console.log("=== TEST DB/AI GUARD ===");

const uri = process.env.MONGODB_URI;

console.log("MONGODB_URI:", uri ? "PRESENTE" : "AUSENTE");

if (uri) {
  console.log("URI length:", uri.length);
  console.log("URI starts mongodb://:", uri.startsWith("mongodb://"));
  console.log("URI starts mongodb+srv://:", uri.startsWith("mongodb+srv://"));
}

const db = require("./modules/database");
const guard = require("./modules/aiUsageGuard");

(async () => {
  try {
    console.log("1. Conectando a MongoDB...");
    await db.connect();
    console.log("2. MongoDB: OK");

    console.log("3. Consultando uso diario...");
    const before = await db.getDailyAIUsage();
    console.log("ANTES:", JSON.stringify(before));

    console.log("4. Guardando registro...");
    await db.saveAIUsage({
      module: "SYSTEM_TEST",
      stage: "daily_limit_test",
      model: "test",
      userId: null,
      sessionId: "daily-limit-test",
      promptTokens: 100,
      outputTokens: 50,
      thoughtsTokens: 0,
      totalTokens: 150,
      estimatedCostUsd: 0,
      durationMs: 1,
      success: true,
      error: null,
      timestamp: new Date()
    });

    console.log("5. Registro: OK");

    console.log("6. Consultando uso después...");
    const after = await db.getDailyAIUsage();
    console.log("DESPUES:", JSON.stringify(after));

    console.log("7. Consultando AI Usage Guard...");
    const status = await guard.getAIUsageStatus();
    console.log("GUARD:", JSON.stringify(status));

    console.log("8. Comprobando autorización...");
    const permission = await guard.canUseAI();
    console.log("CAN USE:", JSON.stringify(permission));

    if (after.calls < before.calls + 1) {
      throw new Error("El contador no aumento");
    }

    if (!permission.allowed) {
      throw new Error("La autorizacion fue rechazada inesperadamente");
    }

    console.log("=== PRUEBA SUPERADA ===");
    process.exit(0);

  } catch (e) {
    console.error("=== PRUEBA FALLIDA ===");
    console.error(e.stack || e);
    process.exit(1);
  }
})();

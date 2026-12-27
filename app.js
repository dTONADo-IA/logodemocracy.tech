const express = require("express");
const path = require("path");
const fs = require("fs");
const cors = require("cors");
require("dotenv").config();
const crypto = require("crypto");

// ─── Módulos propios ──────────────────────────────────
const { connect } = require("./modules/database");
const { evaluate } = require("./modules/sophiaEvaluationPipeline");
const microtestRoutes = require("./logodemocracy-api/src/routes/microtestRoutes");
const profileRoutes = require("./logodemocracy-api/src/routes/profileRoutes");
const authRoutes = require("./logodemocracy-api/src/routes/authRoutes");
const { getAcademyAnalysis } = require("./modules/sophiaAcademyPipeline");
const connectDB = require("./logodemocracy-api/src/config/db");
const { mongooseServerless } = require("./logodemocracy-api/src/config/mongooseServerless");
const { cupoIA, texto: hayTexto } = require("./logodemocracy-api/src/middlewares/cupoIA");
const { requireAuth } = require("./logodemocracy-api/src/middlewares/auth");
const { entradaSegura } = require("./logodemocracy-api/src/middlewares/entradaSegura");
const { limitar, clientIp: ipDe, num } = require("./logodemocracy-api/src/middlewares/rateLimit");

// El rol se lee siempre de la base de datos, nunca del token.
const authenticate = [mongooseServerless, requireAuth];

const PROTOCOL = {
  version: "4.0"
};

const app = express();
app.disable("x-powered-by");
app.set("query parser", "simple"); // ?a[b]=c no se convierte en un objeto
const PORT = process.env.PORT || 3000;

// IP del cliente detrás del proxy de Vercel (primera de x-forwarded-for).
function clientIp(req) {
  const xff = String(req.headers["x-forwarded-for"] || "");
  return (xff.split(",")[0] || "").trim() || req.socket?.remoteAddress || "desconocida";
}

// ─── LOGS de inicio ──────────────────────────────────
console.log("🚀 Iniciando servidor SOPHIA...");
console.log(`📁 Directorio actual: ${__dirname}`);
console.log(`📦 Protocolo cargado: ${PROTOCOL.version}`);

// Variables de control para ejecución única
let hasRunAudit = false;
let isAuditRunning = false;

// ─── ARRANQUE DEL SERVIDOR LOCAL ────────────────────────
async function startServer() {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(
        `🚀 Servidor SOPHIA ejecutándose y escuchando en el puerto ${PORT}`
      );

      // Auditoría automática al arrancar: SOLO si se pide explícitamente.
      // Llama a SOPHIA (consume créditos de IA) y escribe en MongoDB, así
      // que un "npm start" de prueba no debe dispararla por sorpresa.
      // Para activarla: SOPHIA_AUTO_AUDIT=1 npm start
      if (process.env.SOPHIA_AUTO_AUDIT === "1") {
        setTimeout(() => {
          runAutomaticAuditOnce();
        }, 3000);
      } else {
        console.log("ℹ️  Auditoría automática desactivada (SOPHIA_AUTO_AUDIT=1 para activarla).");
      }
    });
  } catch (error) {
    console.error(
      "[MongoDB Error] No se pudo iniciar la aplicación:",
      error
    );
    process.exit(1);
  }
}

// En local: npm start → arranca el servidor.
// En Vercel: require() → solamente obtiene la aplicación Express.
if (require.main === module) {
  startServer();
}

// ─── Middleware ────────────────────────────────────────
// CORS: el sitio llama a la API desde su mismo dominio (eso no necesita
// CORS). Solo se permite además a los orígenes propios conocidos; se
// pueden sumar otros con CORS_ORIGINS="https://a.cl,https://b.cl".
const CORS_ORIGINS = new Set(
  [
    "https://logodemocracy.tech",
    "https://www.logodemocracy.tech",
    "https://logodemocracia.tech",
    "https://www.logodemocracia.tech",
    "http://localhost:3000",
    "http://127.0.0.1:3000"
  ].concat(
    String(process.env.CORS_ORIGINS || "")
      .split(",")
      .map(o => o.trim())
      .filter(Boolean)
  )
);
app.use(cors({
  origin(origin, cb) {
    // Sin cabecera Origin (mismo sitio, curl, servidor a servidor): se permite.
    if (!origin || CORS_ORIGINS.has(origin)) return cb(null, true);
    return cb(null, false);
  }
}));

// Cabeceras de seguridad básicas (equivalente prudente a Helmet, sin
// política de contenido que pueda romper scripts existentes del sitio).
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  // Las páginas estáticas las sirve Vercel: sus cabeceras están en vercel.json y deben coincidir.
  res.setHeader("Content-Security-Policy", "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'");
  next();
});
app.use(express.json({ limit: "10mb" }));
app.use(entradaSegura);
app.use(require("./modules/idiomaIA").middleware);
// express.static(__dirname) servía también el código fuente y la configuración.
// Se bloquean antes de servir estáticos (los assets públicos siguen igual).
const BLOQUEADOS_RE = /^\/(app\.js|package(-lock)?\.json|vercel\.json|logodemocracy-api|modules|routes|scripts|tests|tools|docs|documentos|auditoria|cache|analytics|sql|metadata|node_modules|backup[^/]*|\.(?!well-known)[^/]+|[^/]+\.(md|csv))(\/|$)|\.(py|log|bak|jso)$/i;
app.use((req, res, next) => {
  let p = req.path;
  try { p = decodeURIComponent(p); } catch (e) { return res.sendStatus(400); }
  p = p.replace(/[\\/]+/g, "/"); // "//app.js" es lo mismo que "/app.js"
  if (BLOQUEADOS_RE.test(p)) return res.sendStatus(404);
  next();
});
app.use(express.static(__dirname));

// Depuración remota desde el navegador.
// Antes: público, sin límite y sin validar (cualquiera podía inundar los
// logs o escribir líneas falsas). Ahora:
//   - en producción está APAGADO salvo DEBUG_LOG_ENABLED=1,
//   - el mensaje se recorta y se le quitan saltos de línea,
//   - máximo DEBUG_LOG_MAX_PER_MIN mensajes por minuto por IP (por instancia).
const DEBUG_LOG_ENABLED =
  process.env.DEBUG_LOG_ENABLED === "1" ||
  (process.env.NODE_ENV !== "production" && !process.env.VERCEL);
const DEBUG_LOG_MAX_PER_MIN = Number(process.env.DEBUG_LOG_MAX_PER_MIN || "30");
const debugLogHits = new Map();

app.post("/api/debug-log", (req, res) => {
  if (!DEBUG_LOG_ENABLED) return res.sendStatus(204);

  const ip = clientIp(req);
  const minuto = Math.floor(Date.now() / 60000);
  const clave = ip + ":" + minuto;
  const n = (debugLogHits.get(clave) || 0) + 1;
  debugLogHits.set(clave, n);
  if (debugLogHits.size > 5000) debugLogHits.clear();
  if (n > DEBUG_LOG_MAX_PER_MIN) return res.sendStatus(429);

  const body = req.body || {};
  const level = ["log", "info", "warn", "error", "debug"].includes(body.level) ? body.level : "log";
  const message = String(body.message == null ? "" : body.message)
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .slice(0, 500);

  console.log(
    `📱 [REMOTE-${level.toUpperCase()}] ${new Date().toISOString()} — ${message}`
  );
  res.sendStatus(204);
});



// ─── LOG de cada petición con ID ÚNICO ────────────────
app.use((req, res, next) => {
  req.headers["x-request-id"] = crypto.randomUUID();

  // Solo la ruta, nunca la query: los avatares usan URLs firmadas con
  // ?token=... y el restablecimiento de clave usa reset_token. Ninguna
  // credencial debe quedar escrita en los logs.
  console.log(
    `📥 [${req.headers["x-request-id"]}] ${req.method} ${req.path}`
  );

  res.setHeader("X-Request-ID", req.headers["x-request-id"]);

  next();
});

// ─── Proxy Middleware ─────────────────────────────────


// ─── Rutas del Rey Filósofo (RESTORED) ────────────────
const rfRoutes = require("./logodemocracy-api/src/routes/rfRoutes");
const libraryRoutes = require("./logodemocracy-api/src/routes/libraryRoutes");
// Interruptor de módulos: va antes de las rutas que puede cerrar.
const modulosSitio = require("./modules/modulosSitio");
app.use(modulosSitio.compuerta);
app.get("/api/modulos", modulosSitio.estadoPublico);
app.use("/api/reyfilosofo/microtests", mongooseServerless, microtestRoutes);
app.use("/api/profile", mongooseServerless, profileRoutes);
app.use("/auth", mongooseServerless, authRoutes);
app.use("/api/mi-clave", mongooseServerless, require("./logodemocracy-api/src/routes/clavePropiaRoutes"));
app.use("/api/reyfilosofo/library", mongooseServerless, libraryRoutes);
// Hipótesis y evidencia de aprendizaje (contrato hipotesis-aprendizaje v1)
const learningRoutes = require("./logodemocracy-api/src/routes/learningRoutes");
app.use("/api/reyfilosofo/aprendizaje", mongooseServerless, learningRoutes);
app.use("/api/reyfilosofo", mongooseServerless, rfRoutes);
// Clío · Investigar (fuentes en vivo, cuaderno por cuenta y revisión editorial)
const clioRoutes = require("./logodemocracy-api/src/routes/clioRoutes");
app.use("/api/clio", clioRoutes);
app.use("/api/argos", require("./logodemocracy-api/src/routes/argosRoutes"));
// ¿En qué se parece? · comparar con la mirada de Bateson
const parecidoRoutes = require("./logodemocracy-api/src/routes/parecidoRoutes");
app.use("/api/parecido", parecidoRoutes);
// Ágora · participación democrática (base de datos comunitaria aparte: ld_comunidad)
const agoraRoutes = require("./logodemocracy-api/src/routes/agoraRoutes");
app.use("/api/agora", agoraRoutes);
// Municipal: problemas del barrio y preguntas al municipio (función nueva)
app.use("/api/municipal", require("./logodemocracy-api/src/routes/municipalRoutes"));

const lecturaRoutes = require("./logodemocracy-api/src/routes/lecturaRoutes");
app.use("/api/lectura", lecturaRoutes);

// ─── Utilidad para normalizar texto ───────────────────
function normalizeTextForHash(text) {
  return text.replace(/\r\n/g, "\n").trim();
}

// ═══════════════════════════════════════════════════════
// AUDITORÍA INTERNA DE DOCUMENTOS SOPHIA
// ═══════════════════════════════════════════════════════

/** Analiza el siguiente documento pendiente (ver modules/auditoriaAcademia.js). */
async function auditarSiguienteDocumento(opciones = {}) {
  const db = await connect();
  return require("./modules/auditoriaAcademia").auditarSiguiente({
    ...opciones,
    dir: path.join(__dirname, "pages/academy/content"),
    coleccion: db.collection("sophia_document_cache"),
    protocolo: PROTOCOL.version,
    motor: require("./assets/js/sophiaEngineV4.js").version,
    // Este análisis se guarda y lo ven todas las personas: siempre en español.
    evaluar: text => require("./modules/idiomaIA").enEspanol(() => evaluate({ text }))
  });
}

// ─── Ejecutor único automático ────────────────────────
async function runAutomaticAuditOnce() {
  if (hasRunAudit || isAuditRunning) {
    return;
  }

  isAuditRunning = true;

  try {
    console.log(
      "🤖 [Sophia Auto-Audit] Ejecutando proceso automático por única vez..."
    );

    const omitir = [];
    for (;;) {
      const r = await auditarSiguienteDocumento({ omitir });
      if (!r.documento) break;
      console.log(`📚 [Audit] ${r.documento}: ${r.estado}. Quedan ${r.pendientes}.`);
      if (r.estado === "incompleto") {
        omitir.push(r.documento);
        if (r.motivos.includes("cuota")) break; // sin cuota no tiene sentido seguir
      }
    }

    hasRunAudit = true;

    console.log(
      "✅ [Sophia Auto-Audit] Proceso completado y marcado como ejecutado."
    );
  } catch (err) {
    console.error(
      "❌ [Sophia Auto-Audit] Error en ejecución automática:",
      err
    );
  } finally {
    isAuditRunning = false;
  }
}

// ─── Ruta principal ────────────────────────────────────
app.get("/", (req, res) => {
  console.log("📄 Sirviendo index.html");
  res.sendFile(path.join(__dirname, "index.html"));
});

// ─── Health Check ─────────────────────────────────────
app.get("/api/health", (req, res) => {
  console.log("💚 Health check");

  res.json({
    status: "OK",
    version: "SOPHIA v4.0",
    protocol_version: PROTOCOL.version || "desconocida"
  });
});

// ─── Endpoint de Administración ───────────────────────
function soloAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ error: "Solo administradores" });
  }
  next();
}

app.get("/api/admin/modulos", authenticate, soloAdmin, modulosSitio.panel);
app.put("/api/admin/modulos", authenticate, soloAdmin, modulosSitio.cambiar);
const panelIA = require("./modules/panelIA");
app.get("/api/admin/ia", authenticate, soloAdmin, panelIA.ver);
app.put("/api/admin/ia", authenticate, soloAdmin, panelIA.cambiarLimite);
app.post("/api/admin/ia/probar", authenticate, soloAdmin, panelIA.probar);

// Analiza UN documento por llamada. Se repite hasta que "pendientes" llegue a 0.
// Cuerpo opcional: { omitir: ["a.md"], rehacer: "b.md" }
app.post("/api/admin/audit-all", authenticate, soloAdmin, async (req, res) => {
  try {
    const { omitir, rehacer } = req.body || {};
    res.json(await auditarSiguienteDocumento({
      omitir: Array.isArray(omitir) ? omitir.map(String).slice(0, 500) : [],
      rehacer: typeof rehacer === "string" ? rehacer : null
    }));
  } catch (error) {
    console.error("❌ Error en /api/admin/audit-all:", error);
    res.status(500).json({ error: "Error procesando la auditoría" });
  }
});

// ─── LECTURA PURA DE CACHÉ ─────────────────────────────
app.get(
  "/api/sophia/analysis/:docId",
  async (req, res) => {
    try {
      const docId = req.params.docId;

      const db = await connect();

      const cached = await db
        .collection("sophia_document_cache")
        .findOne({
          docId: docId,
          protocol_version: PROTOCOL.version,
          engine_version: require("./assets/js/sophiaEngineV4.js").version // si cambia el motor, el análisis guardado ya no sirve
        });

      if (cached) {
        console.log(
          `♻️ [Read-Only Cache HIT] Entregando análisis pre-calculado de ${docId}`
        );

        return res.json(cached.result);
      } else {
        console.log(
          `⚠️ [Read-Only Cache MISS] Análisis de ${docId} no encontrado en base de datos`
        );

        return res.status(404).json({
          error:
            "Análisis aún no disponible para este documento."
        });
      }
    } catch (error) {
      console.error(
        "❌ Error en /api/sophia/analysis/:docId:",
        error
      );

      res.status(500).json({
        error:
          "Error interno del servidor al buscar el análisis."
      });
    }
  }
);

// ─── LECTURA PURA DE CACHÉ SOPHIA — ACADEMIA ──────────
// READ-ONLY.
// Nunca ejecuta SophiaEngineV4.
// Nunca llama a Gemini.
// Nunca escribe en MongoDB.
// Solo devuelve un análisis previamente generado por
// auditAcademyDocuments.js.

app.get(
  "/api/sophia/academy/analysis/:docId",
  async (req, res) => {
    try {
      const docId = req.params.docId;

      const cached = await getAcademyAnalysis(docId);

      if (!cached) {
        return res.status(404).json({
          error: "Análisis de Academia aún no disponible"
        });
      }

      return res.json(cached.result);

    } catch (error) {
      console.error(
        "❌ Error en /api/sophia/academy/analysis/:docId:",
        error
      );

      return res.status(500).json({
        error: "Error interno"
      });
    }
  }
);

// ─── Evaluación SOPHIA con caché robusto ──────────────
// Solo administradores: gasta IA y guarda un análisis que leen todas las personas.
app.post(
  "/api/sophia/evaluate-cached",
  authenticate,
  soloAdmin,
  async (req, res) => {
    try {
      const {
        text,
        docId
      } = req.body;

      if (
        !text ||
        !text.trim() ||
        !docId
      ) {
        return res.status(400).json({
          error: "text y docId son requeridos"
        });
      }

      const db = await connect();

      const cached = await db
        .collection("sophia_document_cache")
        .findOne({
          docId,
          protocol_version: PROTOCOL.version,
          engine_version: require("./assets/js/sophiaEngineV4.js").version // si cambia el motor, el análisis guardado ya no sirve
        });

      if (cached) {
        console.log(
          `♻️ [Cache HIT Robusto] ${docId} — Entregando análisis central, 0 tokens gastados`
        );

        return res.json(cached.result);
      }

      console.log(
        `🧠 [Cache MISS] ${docId} no estaba en BD — forzando evaluación a Vertex`
      );

      const normalizedText =
        normalizeTextForHash(text);

      const contentHash = crypto
        .createHash("sha256")
        .update(normalizedText)
        .digest("hex");

      // Esta copia la leen todas las personas: se genera siempre en español.
      const report = await require("./modules/idiomaIA").enEspanol(() => evaluate({
        text: normalizedText
      }));

      // Un informe incompleto no se guarda: lo leerían todas las personas.
      if (!report.completitud || report.completitud.status !== "complete") {
        return res.json(report);
      }

      await db
        .collection("sophia_document_cache")
        .updateOne(
          { docId },
          {
            $set: {
              docId,
              content_hash: contentHash,
              protocol_version: PROTOCOL.version,
              engine_version: require("./assets/js/sophiaEngineV4.js").version,
              result: report,
              evaluated_at: new Date()
            }
          },
          { upsert: true }
        );

      console.log(
        `✅ [Cache SAVE Fallback] ${docId} analizado por acción del usuario y guardado`
      );

      res.json(report);
    } catch (error) {
      console.error(
        "❌ Error en /api/sophia/evaluate-cached:",
        error
      );

      res.status(500).json({
        error: "Error interno del servidor"
      });
    }
  }
);

// ─── Evaluación con SOPHIA (Sin Caché) ─────────────────
app.post(
  "/api/sophia/evaluate",
  cupoIA("sophia", req => hayTexto(req.body?.text) && req.body.text.trim().length <= 5000),
  async (req, res) => {
    try {
      const { text } = req.body;

      if (
        typeof text !== "string" ||
        text.trim().length === 0
      ) {
        return res.status(400).json({
          error: "Texto requerido"
        });
      }

      if (text.trim().length > 5000) {
        return res.status(400).json({
          ok: false,
          code: "SOPHIA_INPUT_TOO_LONG",
          error: "El texto supera el límite de 5.000 caracteres.",
          maxCharacters: 5000,
          receivedCharacters: text.trim().length
        });
      }

      const report = await evaluate({
        text
      });

      res.json(report);
    } catch (error) {
      console.error(
        "❌ Error en /api/sophia/evaluate:",
        error
      );

      res.status(500).json({
        error: "Error interno del servidor"
      });
    }
  }
);

// Segunda lectura, a pedido, con un modelo distinto del que revisó primero.
const auditorSophia = require("./modules/auditorSophia");
app.post("/api/sophia/auditor", cupoIA("sophia", auditorSophia.valida), auditorSophia.ruta);

// Los comentarios no exigen cuenta: se limita cuántos llegan por conexión y cuánto miden.
const cupoComentarios = [mongooseServerless, limitar([
  { nombre: "comentarios_ip", ventanaSeg: 3600, max: num(process.env.COMENTARIOS_IP_HORA, 30), clave: ipDe }
], "Demasiados comentarios seguidos. Espera unos minutos.")];
const textoCorto = (v, max) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const fechaValida = v => (typeof v === "string" && v.length <= 40 && !isNaN(Date.parse(v)) ? v : new Date().toISOString());

// ─── Feedback de usuarios sobre evaluaciones ───────────
app.post(
  "/api/sophia/feedback",
  cupoComentarios,
  async (req, res) => {
    try {
      const comentario = textoCorto(req.body.comentario, 4000);

      if (!comentario) {
        return res.status(400).json({
          error: "Comentario requerido"
        });
      }

      const db = await connect();

      await db
        .collection("feedback")
        .insertOne({
          comentario,
          texto_evaluado: textoCorto(req.body.texto_evaluado, 6000),
          timestamp: fechaValida(req.body.timestamp),
          created_at: new Date()
        });

      console.log(
        "📝 Feedback de SOPHIA guardado en MongoDB"
      );

      res.json({
        message:
          "Comentario recibido correctamente"
      });
    } catch (error) {
      console.error(
        "❌ Error en /api/sophia/feedback:",
        error
      );

      res.status(500).json({
        error: "Error interno del servidor"
      });
    }
  }
);

// ─── Comparación con LOGOS (Modalidad A: Comparar Posiciones) ────────
const {
  compare: compareWithLogos
} = require(
  "./modules/logosEvaluationPipeline"
);

// La página ya limita cada posición a 5.000 caracteres; el servidor también, porque cada texto gasta IA.
const posicionValida = v => hayTexto(v) && v.trim().length <= 5000;

app.post(
  "/api/logos/compare",
  cupoIA("logos", req => posicionValida(req.body?.posicionA) && posicionValida(req.body?.posicionB)),
  async (req, res) => {
    try {
      const {
        posicionA,
        posicionB
      } = req.body;

      if (
        !hayTexto(posicionA) ||
        !hayTexto(posicionB)
      ) {
        return res.status(400).json({
          error:
            "posicionA y posicionB son requeridos"
        });
      }

      if (!posicionValida(posicionA) || !posicionValida(posicionB)) {
        return res.status(400).json({
          ok: false,
          code: "LOGOS_INPUT_TOO_LONG",
          error: "Cada posición puede tener hasta 5.000 caracteres."
        });
      }

      const resultado =
        await compareWithLogos({
          posicionA,
          posicionB
        });

      res.json(resultado);
    } catch (error) {
      console.error(
        "❌ Error en /api/logos/compare:",
        error
      );

      if (
        error?.code === "AI_DAILY_LIMIT_REACHED"
      ) {
        return res.status(429).json({
          ok: false,
          code: "AI_DAILY_LIMIT_REACHED",
          resetAt: error.resetAt
        });
      }

      // La IA no respondió: se dice el motivo general, sin detalles internos.
      if (error?.motivo) {
        return res.status(503).json({
          ok: false,
          code: "AI_UNAVAILABLE",
          motivo: error.motivo,
          error: "La IA no pudo responder en este momento. Intenta de nuevo en unos minutos."
        });
      }

      if (error?.code === "LOGOS_INVALID_AI_RESPONSE") {
        return res.status(502).json({
          ok: false,
          code: error.code,
          error: error.message
        });
      }

      return res.status(500).json({
        error: "Error interno del servidor"
      });
    }
  }
);

// ─── Feedback de usuarios sobre comparaciones de Logos ─────────────────
app.post(
  "/api/logos/feedback",
  cupoComentarios,
  async (req, res) => {
    try {
      const comentario = textoCorto(req.body.comentario, 4000);

      if (!comentario) {
        return res.status(400).json({
          error: "Comentario requerido"
        });
      }

      const db = await connect();

      await db
        .collection("logos_feedback")
        .insertOne({
          comentario,
          timestamp: fechaValida(req.body.timestamp),
          created_at: new Date()
        });

      console.log(
        "📝 Feedback de Logos guardado en MongoDB"
      );

      res.json({
        message:
          "Comentario recibido correctamente"
      });
    } catch (error) {
      console.error(
        "❌ Error en /api/logos/feedback:",
        error
      );

      res.status(500).json({
        error: "Error interno del servidor"
      });
    }
  }
);

app.use(require("./logodemocracy-api/src/middlewares/errorHandler"));

module.exports = app;

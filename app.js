const express = require("express");
const path = require("path");
const fs = require("fs");
const cors = require("cors");
require("dotenv").config();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

// ─── Módulos propios ──────────────────────────────────
const { connect } = require("./modules/database");
const { evaluate } = require("./modules/sophiaEvaluationPipeline");
const { mergeGuestProfileIntoUser } = require("./modules/reyFilosofoService");
const microtestRoutes = require("./logodemocracy-api/src/routes/microtestRoutes");
const profileRoutes = require("./logodemocracy-api/src/routes/profileRoutes");
const authRoutes = require("./logodemocracy-api/src/routes/authRoutes");
const { getAcademyAnalysis } = require("./modules/sophiaAcademyPipeline");
const connectDB = require("./logodemocracy-api/src/config/db");
const { mongooseServerless } = require("./logodemocracy-api/src/config/mongooseServerless");
const { cupoIA, texto: hayTexto } = require("./logodemocracy-api/src/middlewares/cupoIA");

const PROTOCOL = {
  version: "4.0"
};

// JWT_SECRET es obligatorio: sin él no se firma ni se acepta ningún token.
function requireJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET no está configurada");
  }
  return secret;
}

const app = express();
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
  next();
});
app.use(express.json({ limit: "10mb" }));
app.use(require("./modules/idiomaIA").middleware);
// express.static(__dirname) servía también el código fuente y la configuración.
// Se bloquean antes de servir estáticos (los assets públicos siguen igual).
const BLOQUEADOS_RE = /^\/(app\.js|package(-lock)?\.json|vercel\.json|logodemocracy-api|modules|routes|scripts|tests|docs|cache|analytics|sql|metadata|backup[^/]*|\.(env[^/]*|git|vercel))(\/|$)|\.(py|log|bak|jso)$/i;
app.use((req, res, next) => {
  let p = req.path;
  try { p = decodeURIComponent(p); } catch (e) { return res.sendStatus(400); }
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
app.use("/api/reyfilosofo/microtests", mongooseServerless, microtestRoutes);
app.use("/api/profile", mongooseServerless, profileRoutes);
app.use("/auth", mongooseServerless, authRoutes);
app.use("/api/reyfilosofo/library", mongooseServerless, libraryRoutes);
// Hipótesis y evidencia de aprendizaje (contrato hipotesis-aprendizaje v1)
const learningRoutes = require("./logodemocracy-api/src/routes/learningRoutes");
app.use("/api/reyfilosofo/aprendizaje", mongooseServerless, learningRoutes);
app.use("/api/reyfilosofo", mongooseServerless, rfRoutes);
// Clío · Investigar (fuentes en vivo, cuaderno por cuenta y revisión editorial)
const clioRoutes = require("./logodemocracy-api/src/routes/clioRoutes");
app.use("/api/clio", clioRoutes);
// ¿En qué se parece? · comparar con la mirada de Bateson
const parecidoRoutes = require("./logodemocracy-api/src/routes/parecidoRoutes");
app.use("/api/parecido", parecidoRoutes);
// Ágora · participación democrática (base de datos comunitaria aparte: ld_comunidad)
const agoraRoutes = require("./logodemocracy-api/src/routes/agoraRoutes");
app.use("/api/agora", agoraRoutes);

const lecturaRoutes = require("./logodemocracy-api/src/routes/lecturaRoutes");
app.use("/api/lectura", lecturaRoutes);

// ─── Utilidad para normalizar texto ───────────────────
function normalizeTextForHash(text) {
  return text.replace(/\r\n/g, "\n").trim();
}

// ═══════════════════════════════════════════════════════
// AUDITORÍA INTERNA DE DOCUMENTOS SOPHIA
// ═══════════════════════════════════════════════════════

/**
 * Ejecuta la auditoría de todos los documentos de la Academia.
 *
 * force = false
 *   Respeta la caché existente.
 *
 * force = true
 *   Reevalúa todos los documentos aunque ya exista
 *   una entrada idéntica en sophia_document_cache.
 *
 * La auditoría forzada se utiliza desde:
 *
 *   POST /api/admin/audit-all
 *
 * Esto permite volver a evaluar los documentos después de
 * cambios en Gemini, SOPHIA o el pipeline cognitivo.
 */
async function runBackgroundAudit({ force = false } = {}) {
  console.log("🔍 [Audit] Iniciando auditoría de documentos...");

  if (force) {
    console.log(
      "🔥 [Audit] MODO FORZADO: se ignorará la caché existente."
    );
  }

  const contentDir = path.join(__dirname, "pages/academy/content");

  if (!fs.existsSync(contentDir)) {
    console.log(
      `⚠️ [Audit] Directorio de contenido no encontrado: ${contentDir}`
    );

    return {
      audited: 0,
      skipped: 0,
      errors: 0,
      forced: force
    };
  }

  const files = fs
    .readdirSync(contentDir)
    .filter((f) => f.endsWith(".md"));

  console.log(`📚 [Audit] Documentos Markdown encontrados: ${files.length}`);

  const db = await connect();

  const auditTasks = files.map(async (file) => {
    try {
      const filePath = path.join(contentDir, file);

      const rawText = fs.readFileSync(filePath, "utf8");
      const textContent = normalizeTextForHash(rawText);

      if (textContent.length < 50) {
        console.log(
          `⚠️ [Audit] Omitiendo ${file} (texto demasiado corto o vacío)`
        );

        return {
          file,
          status: "skipped"
        };
      }

      const contentHash = crypto
        .createHash("sha256")
        .update(textContent)
        .digest("hex");

      // ─────────────────────────────────────────────────
      // CACHE
      // ─────────────────────────────────────────────────

      if (!force) {
        const cached = await db
          .collection("sophia_document_cache")
          .findOne({
            docId: file,
            content_hash: contentHash,
            protocol_version: PROTOCOL.version,
            engine_version: require("./assets/js/sophiaEngineV4.js").version // si cambia el motor, el análisis guardado ya no sirve
          });

        if (cached) {
          console.log(`♻️ [Audit] Caché válida: ${file}`);

          return {
            file,
            status: "skipped"
          };
        }
      } else {
        console.log(
          `🔥 [Audit] Forzando reevaluación: ${file}`
        );
      }

      // ─────────────────────────────────────────────────
      // EVALUACIÓN SOPHIA
      // ─────────────────────────────────────────────────

      console.log(
        `⚡ [Audit] Evaluando contenido: ${file}...`
      );

      const startedAt = Date.now();

      // Esta evaluación se guarda y la ven todas las personas: siempre en español.
      const report = await require("./modules/idiomaIA").enEspanol(() => evaluate({
        text: textContent
      }));

      const duration = Date.now() - startedAt;

      console.log(
        `✅ [Audit] Evaluación completada: ${file} (${duration}ms)`
      );

      // ─────────────────────────────────────────────────
      // GUARDAR RESULTADO
      // ─────────────────────────────────────────────────

      await db
        .collection("sophia_document_cache")
        .updateOne(
          {
            docId: file
          },
          {
            $set: {
              docId: file,
              content_hash: contentHash,
              protocol_version: PROTOCOL.version,
              engine_version: require("./assets/js/sophiaEngineV4.js").version,
              result: report,
              evaluated_at: new Date(),
              audit_forced: force
            }
          },
          {
            upsert: true
          }
        );

      console.log(
        `💾 [Audit] Resultado guardado en caché: ${file}`
      );

      return {
        file,
        status: "audited"
      };
    } catch (err) {
      console.error(
        `❌ [Audit] Error en ${file}:`,
        err.message
      );

      return {
        file,
        status: "error",
        error: err.message
      };
    }
  });

  // Ejecutamos las auditorías en paralelo.
  const results = await Promise.all(auditTasks);

  const audited = results.filter(
    (r) => r.status === "audited"
  ).length;

  const skipped = results.filter(
    (r) => r.status === "skipped"
  ).length;

  const errors = results.filter(
    (r) => r.status === "error"
  ).length;

  console.log(
    `🎉 [Audit] Finalizada. Evaluados: ${audited}, ` +
    `En caché/Omitidos: ${skipped}, ` +
    `Errores: ${errors}`
  );

  return {
    audited,
    skipped,
    errors,
    forced: force
  };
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

    // La auditoría automática NO fuerza reevaluación.
    await runBackgroundAudit({
      force: false
    });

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

app.post("/api/admin/audit-all", authenticate, soloAdmin, async (req, res) => {
  try {
    console.log(
      "🔥 [Admin Audit] Solicitud de auditoría forzada recibida."
    );

    const result = await runBackgroundAudit({
      force: true
    });

    res.json({
      message: "Auditoría forzada completada",
      result
    });
  } catch (error) {
    console.error(
      "❌ Error en /api/admin/audit-all:",
      error
    );

    res.status(500).json({
      error: "Error procesando la auditoría"
    });
  }
});

// ─── Autenticación ────────────────────────────────────
app.post("/api/register", async (req, res) => {
  console.log("📝 Registro de usuario:", req.body.email);

  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: "Email y contraseña requeridos"
      });
    }

    const db = await connect();

    const existing = await db
      .collection("users")
      .findOne({ email });

    if (existing) {
      return res.status(400).json({
        error: "El usuario ya existe"
      });
    }

    const hashed = await bcrypt.hash(password, 10);

    await db.collection("users").insertOne({
      email,
      password: hashed,
      createdAt: new Date(),
      role: "citizen"
    });

    console.log("✅ Usuario registrado:", email);

    res.json({
      message: "Usuario registrado correctamente"
    });
  } catch (error) {
    console.error(
      "❌ Error en /api/register:",
      error
    );

    res.status(500).json({
      error: "Error interno del servidor"
    });
  }
});

app.post("/api/login", async (req, res) => {
  console.log("🔑 Intento de login:", req.body.email);

  try {
    const {
      email,
      password,
      sessionId
    } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: "Email y contraseña requeridos"
      });
    }

    const db = await connect();

    const user = await db
      .collection("users")
      .findOne({ email });

    if (
      !user ||
      !(await bcrypt.compare(password, user.password))
    ) {
      return res.status(401).json({
        error: "Credenciales inválidas"
      });
    }

    const token = jwt.sign(
      {
        userId: user._id,
        email: user.email,
        role: user.role || "citizen"
      },
      requireJwtSecret(),
      {
        expiresIn: "7d"
      }
    );

    console.log(
      "✅ Login exitoso:",
      email
    );

    if (sessionId) {
      try {
        await mergeGuestProfileIntoUser({
          userId: user._id.toString(),
          sessionId
        });
      } catch (mergeError) {
        console.error(
          "⚠️ No se pudo fusionar perfil invitado:",
          mergeError.message
        );
      }
    }

    res.json({
      token,
      userId: user._id,
      email: user.email,
      role: user.role || "citizen"
    });
  } catch (error) {
    console.error(
      "❌ Error en /api/login:",
      error
    );

    res.status(500).json({
      error: "Error interno del servidor"
    });
  }
});

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({
      error: "Token no proporcionado"
    });
  }

  try {
    req.user = jwt.verify(
      authHeader.split(" ")[1],
      requireJwtSecret()
    );

    next();
  } catch (error) {
    return res.status(401).json({
      error: "Token inválido o expirado"
    });
  }
}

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
      const {
        text,
        userId
      } = req.body;

      if (
        !text ||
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

      if (userId) {
        try {
          const db = await connect();

          const textHash = crypto
            .createHash("sha256")
            .update(text)
            .digest("hex");

          await db
            .collection("evaluations")
            .insertOne({
              userId,
              text_hash: textHash,
              text_preview: text.substring(0, 500),
              protocol_version: PROTOCOL.version,
              model_used: "gemini-2.5-flash",
              evaluated_at: new Date(),
              result: report
            });
        } catch (dbError) {
          console.error(
            "❌ Error al guardar en DB:",
            dbError
          );
        }
      }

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

// ─── Feedback de usuarios sobre evaluaciones ───────────
app.post(
  "/api/sophia/feedback",
  async (req, res) => {
    try {
      const {
        comentario,
        texto_evaluado,
        ird_global,
        userId,
        timestamp
      } = req.body;

      if (
        !comentario ||
        !comentario.trim()
      ) {
        return res.status(400).json({
          error: "Comentario requerido"
        });
      }

      const db = await connect();

      await db
        .collection("feedback")
        .insertOne({
          comentario,
          texto_evaluado:
            texto_evaluado || null,
          userId: userId || null,
          timestamp:
            timestamp ||
            new Date().toISOString(),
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

app.post(
  "/api/logos/compare",
  cupoIA("logos", req => hayTexto(req.body?.posicionA) && hayTexto(req.body?.posicionB)),
  async (req, res) => {
    try {
      const {
        posicionA,
        posicionB
      } = req.body;

      if (
        !posicionA ||
        !posicionA.trim() ||
        !posicionB ||
        !posicionB.trim()
      ) {
        return res.status(400).json({
          error:
            "posicionA y posicionB son requeridos"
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
  async (req, res) => {
    try {
      const {
        comentario,
        validacion,
        timestamp
      } = req.body;

      if (
        !comentario ||
        !comentario.trim()
      ) {
        return res.status(400).json({
          error: "Comentario requerido"
        });
      }

      const db = await connect();

      await db
        .collection("logos_feedback")
        .insertOne({
          comentario,
          validacion:
            validacion || null,
          timestamp:
            timestamp ||
            new Date().toISOString(),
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

// ─── Endpoint protegido ────────────────────────────────
app.get(
  "/api/profile",
  authenticate,
  (req, res) => {
    res.json({
      user: req.user
    });
  }
);
module.exports = app;

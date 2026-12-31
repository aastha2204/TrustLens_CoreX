import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import {
  connectDatabase,
  ensureDatabaseReady,
  getDatabaseStatus,
  closeDatabase,
  isDemoMode,
} from "./config/db.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";
import authRoutes from "./routes/authRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import investigationRoutes from "./routes/investigationRoutes.js";
import receiptRoutes from "./routes/receiptRoutes.js";
import { MAX_UPLOAD_BYTES } from "./services/mediaChecks.js";

const app = express();

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (env.clientOrigins.includes(origin)) return true;
  if (env.allowVercelPreviews && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) {
    return true;
  }
  return false;
}

app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin not allowed by CORS: ${origin}`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Ensure MongoDB or automatic Demo Mode is ready on every request (critical for Vercel serverless)
app.use(async (_req, _res, next) => {
  await ensureDatabaseReady();
  next();
});

app.get("/", (_req, res) => {
  const database = getDatabaseStatus();
  res.status(200).json({
    ok: true,
    service: "trustlens-api",
    demoMode: isDemoMode(),
    health: "/api/health",
    database: database.status,
  });
});

app.get("/api/health", (_req, res) => {
  const database = getDatabaseStatus();
  const demoMode = isDemoMode();
  res.status(database.connected || demoMode ? 200 : 503).json({
    ok: database.connected || demoMode,
    service: "trustlens-api",
    environment: env.nodeEnv,
    demoMode,
    timestamp: new Date().toISOString(),
    database,
    integrations: {
      geminiConfigured: env.hasGeminiKey,
      geminiModel: env.geminiModel,
      jwtConfigured: env.hasJwtSecret,
      maxUploadMb: Math.round(MAX_UPLOAD_BYTES / (1024 * 1024)),
    },
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/investigations", investigationRoutes);
app.use("/api/receipts", receiptRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

let server;

async function start() {
  const dbResult = await connectDatabase();
  if (!dbResult.connected) {
    console.warn(
      "[server] MongoDB unavailable — running in Demo Mode with temporary in-memory storage."
    );
  }

  server = app.listen(env.port, () => {
    console.log(`[server] TrustLens API listening on http://localhost:${env.port}`);
    console.log(
      `[server] Mode: ${isDemoMode() ? "DEMO MODE (in-memory)" : "LOCAL MONGODB"}`
    );
    console.log(
      `[server] Gemini API key: ${env.hasGeminiKey ? "configured" : "not set (add GEMINI_API_KEY)"}`
    );
  });
}

async function shutdown(signal) {
  console.log(`\n[server] Received ${signal}, shutting down...`);
  if (server) {
    server.close(async () => {
      await closeDatabase();
      process.exit(0);
    });
  } else {
    await closeDatabase();
    process.exit(0);
  }
}

// Only bind a listening port outside Vercel serverless runtime
if (!process.env.VERCEL) {
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  start();
}

export default app;

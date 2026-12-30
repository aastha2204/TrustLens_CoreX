import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import {
  connectDatabase,
  getDatabaseStatus,
  closeDatabase,
} from "./config/db.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";
import authRoutes from "./routes/authRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import investigationRoutes from "./routes/investigationRoutes.js";
import receiptRoutes from "./routes/receiptRoutes.js";
import { MAX_UPLOAD_BYTES } from "./services/mediaChecks.js";

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin / curl / health probes with no Origin header
      if (!origin || env.clientOrigins.includes(origin)) {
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

app.get("/api/health", (_req, res) => {
  const database = getDatabaseStatus();
  res.status(database.connected ? 200 : 503).json({
    ok: database.connected,
    service: "trustlens-api",
    environment: env.nodeEnv,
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
      "[server] Starting HTTP server in degraded mode (database disconnected). Check MONGODB_URI and local MongoDB service."
    );
  }

  server = app.listen(env.port, () => {
    console.log(`[server] TrustLens API listening on http://localhost:${env.port}`);
    console.log(
      `[server] Gemini API key: ${env.hasGeminiKey ? "configured" : "not set (add GEMINI_API_KEY to server/.env)"}`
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

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

start();

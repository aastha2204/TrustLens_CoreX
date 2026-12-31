import mongoose from "mongoose";
import { env } from "./env.js";

const READY_STATE_LABELS = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

let lastError = null;
let listenersAttached = false;
let demoModeActive = env.demoModeForced;
let demoModeReason = env.demoModeForced ? "DEMO_MODE=true is configured." : null;
let initPromise = null;

function attachListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on("connected", () => {
    lastError = null;
    demoModeActive = false;
    demoModeReason = null;
    console.log(`[db] MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  });

  mongoose.connection.on("error", (err) => {
    lastError = err.message;
    console.error(`[db] MongoDB error: ${err.message}`);
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("[db] MongoDB disconnected");
  });
}

export function isDemoMode() {
  return demoModeActive || mongoose.connection.readyState !== 1;
}

export function getDemoModeReason() {
  return demoModeReason || lastError || "MongoDB is not connected.";
}

export async function connectDatabase() {
  attachListeners();

  if (env.demoModeForced) {
    demoModeActive = true;
    demoModeReason = "DEMO_MODE=true is set in environment variables.";
    console.log(`[db] Running in Demo Mode (${demoModeReason})`);
    return { connected: false, demoMode: true, error: demoModeReason };
  }

  if (!env.mongodbUri) {
    lastError = "MONGODB_URI is not configured — automatically using Demo Mode.";
    demoModeActive = true;
    demoModeReason = lastError;
    console.warn(`[db] ${lastError}`);
    return { connected: false, demoMode: true, error: lastError };
  }

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 3500,
    });
    demoModeActive = false;
    demoModeReason = null;
    return {
      connected: mongoose.connection.readyState === 1,
      demoMode: false,
      host: mongoose.connection.host,
      database: mongoose.connection.name,
    };
  } catch (err) {
    lastError = err.message;
    demoModeActive = true;
    demoModeReason = `MongoDB unavailable (${err.message}) — automatically using Demo Mode.`;
    console.warn(`[db] ${demoModeReason}`);
    return { connected: false, demoMode: true, error: lastError };
  }
}

/**
 * Safe lazy initializer for Vercel serverless cold starts.
 * Connects once to MongoDB if configured; falls back gracefully to Demo Mode otherwise.
 */
export async function ensureDatabaseReady() {
  if (mongoose.connection.readyState === 1) {
    demoModeActive = false;
    return { connected: true, demoMode: false };
  }
  if (demoModeActive) {
    return { connected: false, demoMode: true, error: demoModeReason };
  }
  if (!initPromise) {
    initPromise = connectDatabase().finally(() => {
      initPromise = null;
    });
  }
  return initPromise;
}

export function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState;
  const connected = readyState === 1;
  return {
    status: connected ? "connected" : demoModeActive ? "demo_mode" : READY_STATE_LABELS[readyState] || "unknown",
    connected,
    demoMode: !connected && demoModeActive,
    demoReason: !connected && demoModeActive ? demoModeReason : null,
    database: connected ? mongoose.connection.name : null,
    host: connected ? mongoose.connection.host : null,
    error: connected ? null : lastError,
  };
}

export async function closeDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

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

function attachListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on("connected", () => {
    lastError = null;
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

export async function connectDatabase() {
  attachListeners();

  if (!env.mongodbUri) {
    lastError = "MONGODB_URI is not configured in server/.env";
    console.error(`[db] ${lastError}`);
    return { connected: false, error: lastError };
  }

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });
    return {
      connected: mongoose.connection.readyState === 1,
      host: mongoose.connection.host,
      database: mongoose.connection.name,
    };
  } catch (err) {
    lastError = err.message;
    console.error(`[db] Failed to connect to MongoDB: ${err.message}`);
    return { connected: false, error: lastError };
  }
}

export function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState;
  return {
    status: READY_STATE_LABELS[readyState] || "unknown",
    connected: readyState === 1,
    database: readyState === 1 ? mongoose.connection.name : null,
    host: readyState === 1 ? mongoose.connection.host : null,
    error: readyState === 1 ? null : lastError,
  };
}

export async function closeDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

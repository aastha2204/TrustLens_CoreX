import dotenv from "dotenv";

dotenv.config();

const clientOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  isProduction: process.env.NODE_ENV === "production",
  clientOrigins,
  mongodbUri: process.env.MONGODB_URI || "",
  demoModeForced: String(process.env.DEMO_MODE || "").toLowerCase() === "true",
  allowVercelPreviews: String(process.env.ALLOW_VERCEL_PREVIEWS || "true").toLowerCase() !== "false",
  jwtSecret: process.env.JWT_SECRET || "",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  get hasGeminiKey() {
    return Boolean(this.geminiApiKey && this.geminiApiKey.trim().length > 0);
  },
  get hasJwtSecret() {
    return Boolean(this.jwtSecret && this.jwtSecret.trim().length >= 16);
  },
};
